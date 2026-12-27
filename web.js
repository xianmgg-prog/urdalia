(function () {
  "use strict";
  var CORREO = "urdalia71@gmail.com";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Menú en el móvil
  var boton = $(".menu-boton"), menu = $("#menu");
  function cerrar() { menu.classList.remove("abierto"); boton.setAttribute("aria-expanded", "false"); }
  boton.addEventListener("click", function () {
    boton.setAttribute("aria-expanded", String(menu.classList.toggle("abierto")));
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) cerrar(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrar(); boton.focus(); }
  });

  // Palitos: grupos de cinco, con el quinto cruzado
  function grupo(n) {
    var d = "", x, i;
    for (i = 0; i < Math.min(n, 4); i++) {
      x = 5 + i * 8;
      d += '<path d="M' + (x + (i % 2)) + " " + (3 + (i * 3) % 4) + "L" + (x - 1 + (i % 3)) + " " + (29 + (i * 2) % 3) + '"/>';
    }
    if (n === 5) d += '<path d="M1 23L34 9"/>';
    var ancho = n === 5 ? 36 : 6 + n * 8;
    return '<svg viewBox="0 0 ' + ancho + ' 32" width="' + ancho + '" height="32">' + d + "</svg>";
  }
  function pintar(caja, n) {
    var html = "";
    for (var i = n; i > 0; i -= 5) html += grupo(Math.min(i, 5));
    caja.innerHTML = html;
  }
  $$("[data-fijo]").forEach(function (c) { pintar(c, +c.dataset.fijo); });

  function copiar(texto, estado) {
    function bien() { estado.textContent = "Copiado"; setTimeout(function () { estado.textContent = ""; }, 2500); }
    function mal() { estado.textContent = "No se ha podido copiar. Selecciona el texto y pulsa Ctrl+C."; }
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(bien, mal); else mal();
  }

  // Hoja de la portada
  var hoja = $("#hoja"), mayor = null;
  if (hoja) {
    var filas = $$(".fila", hoja);
    var horas = function (h) { return h.toLocaleString("es-ES", { maximumFractionDigits: 1 }); };
    var calcular = function () {
      mayor = null;
      filas.forEach(function (f) {
        var veces = +f.dataset.veces, min = Math.max(0, +$(".min input", f).value || 0);
        var h = veces * min * 4 / 60;
        if (veces && min && (!mayor || h > mayor.h)) mayor = { nombre: $(".tarea", f).value.trim() || "Esa tarea", veces: veces, min: min, h: h };
      });
      $("#res-tarea").textContent = mayor ? "La que más tiempo ocupa: " + mayor.nombre.toLowerCase() : "Añade un palito para empezar.";
      $("#res-horas").textContent = mayor ? horas(mayor.h) + (horas(mayor.h) === "1" ? " hora" : " horas") + " al mes" : "";
    };
    filas.forEach(function (f) {
      pintar($(".palitos", f), +f.dataset.veces);
      var cambiar = function (paso) {
        var n = Math.min(60, Math.max(0, +f.dataset.veces + paso));
        f.dataset.veces = n;
        pintar($(".palitos", f), n);
        $$("path", f).slice(0, -1).forEach(function (p) { p.style.animation = "none"; });
        $(".cuenta", f).textContent = n + (n === 1 ? " vez" : " veces") + " por semana";
        calcular();
      };
      $(".mas", f).addEventListener("click", function () { cambiar(1); });
      $(".menos", f).addEventListener("click", function () { cambiar(-1); });
      f.addEventListener("input", calcular);
    });
    calcular();
    hoja.addEventListener("submit", function (e) {
      e.preventDefault();
      if (mayor) {
        $("#f-tarea").value = mayor.nombre + ". Tardo unos " + mayor.min + " minutos cada vez.";
        $("#f-veces").value = mayor.veces;
      }
      $("#contacto").scrollIntoView();
      $(mayor ? "#f-contacto" : "#f-tarea").focus({ preventScroll: true });
    });
  }

  // Demostración: documentos que faltan
  var lista = $("#documentos");
  if (lista) {
    var redactar = function () {
      var faltan = $$("input", lista).filter(function (i) { return !i.checked; }).map(function (i) { return i.value; });
      $("#falta").textContent = !faltan.length ? "está todo" : faltan.length === 1 ? "falta uno: aviso preparado" : "faltan " + faltan.length + ": aviso preparado";
      $("#correo").textContent = !faltan.length
        ? "A este cliente no le falta nada. No hace falta escribirle."
        : "Asunto: Documentos pendientes del 4.º trimestre\n\nHola:\n\nEstamos preparando la documentación de Taller Inventado y todavía nos falta:\n\n- " +
          faltan.join("\n- ") + "\n\n¿Nos lo puedes enviar antes del 11 de enero? Si algo no te corresponde o ya lo has mandado, dínoslo y lo revisamos.\n\nGracias y un saludo,\nMarta, Gestoría Ejemplo";
      $("#copiar-correo").hidden = !faltan.length;
    };
    lista.addEventListener("change", redactar);
    redactar();
    $("#copiar-correo").addEventListener("click", function () { copiar($("#correo").textContent, $(".correo .estado")); });
  }

  // Contacto: prepara un correo, no envía nada por su cuenta
  var form = $("#formulario");
  if (form) {
    var asunto = "Mi tarea más repetida", cuerpo = "";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = $("#f-tarea"), tarea = t.value.trim();
      $("#f-error").textContent = tarea ? "" : "Escribe qué tarea se repite, aunque sea en pocas palabras.";
      t.setAttribute("aria-invalid", String(!tarea));
      if (!tarea) { t.focus(); return; }
      cuerpo = "Hola:\n\nLa tarea que más se repite: " + tarea +
        "\nVeces por semana: " + ($("#f-veces").value.trim() || "no lo sé") +
        "\nPodéis contestarme en: " + ($("#f-contacto").value.trim() || "este mismo correo") + "\n";
      $("#gmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + CORREO + "&su=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo);
      $("#salida").hidden = false;
      location.href = "mailto:" + CORREO + "?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo.replace(/\n/g, "\r\n"));
    });
    $("#copiar-mensaje").addEventListener("click", function () {
      copiar("Para: " + CORREO + "\nAsunto: " + asunto + "\n\n" + cuerpo, $("#salida .estado"));
    });
  }
})();
