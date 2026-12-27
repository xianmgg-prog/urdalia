/* El hilo de Urdalia: una maraña en 3D que se teje y acaba formando el logo.
   Canvas y matemáticas, sin librerías. El avance lo marca el desplazamiento. */
(function () {
  "use strict";
  var lienzo = document.getElementById("hilo"), escena = document.getElementById("inicio");
  if (!lienzo || !lienzo.getContext) return;
  var ctx = lienzo.getContext("2d");
  var quieto = document.documentElement.classList.contains("calma");
  var movil = innerWidth < 760;
  var HILOS = movil ? 20 : 30, PUNTOS = movil ? 64 : 96, BLANCOS = movil ? 5 : 7;
  var TAU = Math.PI * 2, total = HILOS * PUNTOS;
  var ancho, alto, dpr, cx, cy, escala;
  var semilla = 7;
  function azar() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
  function suave(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  // Datos fijos de cada hilo y las dos formas de destino: tejido y logo
  var ondas = [], tejido = new Float32Array(total * 3), logo = new Float32Array(total * 3);
  var dx = new Float32Array(total), dy = new Float32Array(total), vx = new Float32Array(total), vy = new Float32Array(total);
  var px = new Float32Array(total), py = new Float32Array(total), pz = new Float32Array(total);

  function puntoU(t, carril, k) {
    // Recorrido de la U: baja, gira y sube. "carril" separa los hilos en paralelo
    var r = .56, recto = .92, r2 = r + carril, largo = recto * 2 + Math.PI * r, s = t * largo;
    if (s < recto) { logo[k] = -r2; logo[k + 1] = -.78 + s; }
    else if (s < recto + Math.PI * r) { var a = (s - recto) / r; logo[k] = -Math.cos(a) * r2; logo[k + 1] = .14 + Math.sin(a) * r2; }
    else { logo[k] = r2; logo[k + 1] = .14 - (s - recto - Math.PI * r); }
    logo[k + 2] = 0;
  }
  function puntoOnda(t, carril, k) {
    // El hilo blanco: por detrás del brazo izquierdo y por delante del derecho
    var x = -1.2 + t * 2.45, y;
    if (x < 0) y = -.3 + .42 * suave(-1.1, 0, x); else y = .12 - .6 * suave(0, 1.1, x);
    logo[k] = x; logo[k + 1] = y + carril; logo[k + 2] = -.2 + .4 * suave(-.25, .3, x);
  }
  var i, j, k;
  for (i = 0; i < HILOS; i++) {
    var o = [];
    for (j = 0; j < 6; j++) o.push({ f: .5 + azar() * 1.5, p: azar() * TAU, v: (azar() - .5) * .5, a: .38 + azar() * .32 });
    ondas.push(o);
    var blanco = i < BLANCOS, vertical = i % 2 === 0, lado = Math.floor(i / 2) / (Math.ceil(HILOS / 2) - 1) * 2 - 1;
    for (j = 0; j < PUNTOS; j++) {
      var t = j / (PUNTOS - 1), u = t * 2 - 1; k = (i * PUNTOS + j) * 3;
      var cruce = Math.cos((u + 1) / 2 * (HILOS / 2 - 1) * Math.PI + Math.floor(i / 2) * Math.PI) * .045;
      tejido[k] = (vertical ? lado : u) * 1.15;
      tejido[k + 1] = (vertical ? u : lado) * 1.0;
      tejido[k + 2] = vertical ? cruce : -cruce;
      if (blanco) puntoOnda(t, (i / (BLANCOS - 1) - .5) * .19, k);
      else puntoU(t, ((i - BLANCOS) / (HILOS - BLANCOS - 1) - .5) * .4, k);
    }
  }

  function medir() {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    lienzo.width = ancho * dpr; lienzo.height = alto * dpr;
    var estrecho = ancho < 900;
    cx = estrecho ? ancho / 2 : ancho * .72;
    cy = estrecho ? alto * .77 : alto * .52;
    escala = estrecho ? Math.min(ancho * .27, alto * .165) : Math.min(ancho * .185, alto * .34);
  }

  // Puntero: aparta los hilos; al pulsar, los sacude
  var raton = { x: -9999, y: -9999, fx: 0, fy: 0 };
  escena.addEventListener("pointermove", function (e) {
    var r = lienzo.getBoundingClientRect(); raton.x = e.clientX - r.left; raton.y = e.clientY - r.top;
    raton.fx = raton.x / ancho - .5; raton.fy = raton.y / alto - .5;
  });
  escena.addEventListener("pointerleave", function () { raton.x = raton.y = -9999; });
  escena.addEventListener("pointerdown", function (e) {
    if (quieto || e.target.closest("a,button")) return;
    var r = lienzo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (var q = 0; q < total; q++) {
      var ax = px[q] - x, ay = py[q] - y, d = Math.sqrt(ax * ax + ay * ay) + 1, f = 2600 / (d + 60);
      vx[q] += ax / d * f; vy[q] += ay / d * f;
    }
  });

  var avance = 0, meta = 0;
  function leerAvance() {
    var r = escena.getBoundingClientRect(), recorrido = r.height - innerHeight;
    meta = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / recorrido)) : 0;
  }

  var palabras = Array.prototype.slice.call(document.querySelectorAll(".palabra"));
  var textos = Array.prototype.slice.call(document.querySelectorAll(".escena-texto"));
  var cortes = [[-1, .24], [.34, .62], [.74, 2]];
  function mostrarTextos() {
    textos.forEach(function (t, n) {
      var c = cortes[n], v = quieto ? (n ? 0 : 1) : Math.min(suave(c[0] - .06, c[0], avance), 1 - suave(c[1], c[1] + .07, avance));
      t.style.opacity = v; t.style.visibility = v < .02 ? "hidden" : "visible";
      t.style.transform = "translateY(" + ((1 - v) * (avance < c[0] ? 26 : -26)).toFixed(1) + "px)";
    });
  }

  var CASI = "rgba(15,23,42,1)";
  function pintar(trazo) { ctx.stroke(trazo); }
  function dibujar(seg, entrada) {
    var a = quieto ? 1 : avance;
    var giro = (Math.sin(seg * .25) * .35 + raton.fx * .7) * (1 - suave(.6, .85, a) * .8);
    var inclina = -.18 + raton.fy * .4 + suave(.2, .45, a) * .75 * (1 - suave(.55, .8, a));
    inclina *= 1 - suave(.65, .9, a);
    var cg = Math.cos(giro), sg = Math.sin(giro), ci = Math.cos(inclina), si = Math.sin(inclina);
    var i, j, n, k;
    for (i = 0; i < HILOS; i++) {
      var o = ondas[i], ret = (i / HILOS) * .08;
      var m1 = suave(.16 + ret, .4 + ret, a), m2 = suave(.55 + ret, .8 + ret, a), caos = 1 - m1;
      for (j = 0; j < PUNTOS; j++) {
        n = i * PUNTOS + j; k = n * 3;
        var t = j / (PUNTOS - 1) * TAU, x = 0, y = 0, z = 0;
        if (caos > 0) {
          x = Math.sin(t * o[0].f + o[0].p + seg * o[0].v) * o[0].a + Math.sin(t * o[1].f * 1.7 + o[1].p + seg * o[1].v) * o[1].a;
          y = Math.sin(t * o[2].f + o[2].p + seg * o[2].v) * o[2].a + Math.cos(t * o[3].f * 1.7 + o[3].p + seg * o[3].v) * o[3].a;
          z = Math.sin(t * o[4].f + o[4].p + seg * o[4].v) * .7;
        }
        var tz = tejido[k + 2] + Math.sin(tejido[k] * 2.4 + seg * 1.3) * .13 * (1 - m2) + Math.cos(tejido[k + 1] * 2 + seg) * .08;
        x = x * caos + tejido[k] * m1; y = y * caos + tejido[k + 1] * m1; z = z * caos + tz * m1;
        x += (logo[k] - x) * m2; y += (logo[k + 1] - y) * m2; z += (logo[k + 2] - z) * m2;
        var y1 = y * ci - z * si, z1 = y * si + z * ci, x1 = x * cg + z1 * sg; z1 = z1 * cg - x * sg;
        var f = 3.4 / (3.4 - z1), bx = cx + x1 * f * escala, by = cy + y1 * f * escala;
        if (!quieto) {
          var ax = bx + dx[n] - raton.x, ay = by + dy[n] - raton.y, d2 = ax * ax + ay * ay;
          if (d2 < 12100) { var d = Math.sqrt(d2) + .1, emp = (1 - d / 110) * 3.2 * (1 - m2 * .75); vx[n] += ax / d * emp; vy[n] += ay / d * emp; }
          vx[n] = (vx[n] - dx[n] * .045) * .86; vy[n] = (vy[n] - dy[n] * .045) * .86;
          dx[n] += vx[n]; dy[n] += vy[n];
        }
        px[n] = bx + dx[n]; py[n] = by + dy[n]; pz[n] = z1 + (z - z1) * m2;
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    ctx.lineCap = ctx.lineJoin = "round";
    var hasta = Math.floor((PUNTOS - 1) * entrada), base = escala / 200, logoYa = suave(.6, .85, a);
    // Tres capas de profundidad; la de delante lleva borde para que se vea quién pasa por encima
    [[-9, -.09, .38], [-.09, .05, .75], [.05, 9, 1]].forEach(function (capa, nivel) {
      [false, true].forEach(function (blanco) {
        var trazos = [];
        for (var i = blanco ? 0 : BLANCOS; i < (blanco ? BLANCOS : HILOS); i++) {
          var abierto = false, hilo = new Path2D(); trazos.push(hilo);
          for (var j = 0; j < hasta; j++) {
            var n = i * PUNTOS + j, z = (pz[n] + pz[n + 1]) / 2;
            if (z >= capa[0] && z < capa[1]) {
              if (!abierto) { hilo.moveTo(px[n], py[n]); abierto = true; }
              hilo.lineTo(px[n + 1], py[n + 1]);
            } else abierto = false;
          }
        }
        var grosor = (blanco ? 2.6 : 1.9) * base * (1 + nivel * .25 * (1 - logoYa)) + logoYa * base * (blanco ? 2.6 : 1.2);
        if (nivel === 2 || (nivel === 1 && logoYa > 0 && !blanco)) { ctx.globalAlpha = 1; ctx.strokeStyle = CASI; ctx.lineWidth = grosor + 5 * base; ctx.lineCap = "butt"; trazos.forEach(pintar); ctx.lineCap = "round"; }
        ctx.globalAlpha = capa[2] + (1 - capa[2]) * logoYa;
        ctx.strokeStyle = blanco ? "#f9faff" : "#93c5fd"; ctx.lineWidth = grosor; trazos.forEach(pintar);
      });
    });
    ctx.globalAlpha = 1;
    // Las tareas van enganchadas a la maraña y se sueltan al ordenarla
    var visible = quieto ? 0 : (1 - suave(.12, .26, a)) * suave(.6, 1, entrada);
    palabras.forEach(function (p, q) {
      var n = ((q * 4 + 1) % HILOS) * PUNTOS + Math.floor(PUNTOS * (.2 + q * .11));
      var x = Math.min(ancho - p.offsetWidth - 12, Math.max(12, px[n])), y = cy + (q / (palabras.length - 1) - .5) * 2.1 * escala + (py[n] - cy) * .12;
      p.style.opacity = visible; p.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
  }

  var visible = true, activo = false, inicio = 0, previo = 0, media = 16.7, cuadros = 0;
  function paso(ahora) {
    if (!visible || document.hidden) { activo = false; return; }
    if (!inicio) inicio = ahora;
    var ms = previo ? ahora - previo : 16.7; previo = ahora;
    if (ms < 200) { media += (ms - media) * .05; cuadros++; }
    if (cuadros === 90 && media > 30 && dpr > 1) { dpr = 1; lienzo.width = ancho; lienzo.height = alto; }
    avance += (meta - avance) * Math.min(1, ms / 110);
    mostrarTextos();
    dibujar((ahora - inicio) / 1000, suave(0, 1.7, (ahora - inicio) / 1000));
    window.urdaliaHilo = { puntos: total, fps: Math.round(1000 / media) };
    requestAnimationFrame(paso);
  }
  function arrancar() { if (!activo && !quieto) { activo = true; previo = 0; requestAnimationFrame(paso); } }

  document.documentElement.classList.add(quieto ? "sin-movimiento" : "con-hilo");
  medir(); leerAvance(); avance = meta; mostrarTextos();
  if (quieto) dibujar(0, 1); else arrancar();
  addEventListener("scroll", leerAvance, { passive: true });
  addEventListener("resize", function () { medir(); leerAvance(); if (quieto) dibujar(0, 1); });
  document.addEventListener("visibilitychange", arrancar);
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; arrancar(); }).observe(escena);
})();
