// Raspadita del espejo: hasta descubrir la fecha no aparece el resto de la invitación (body.date-locked)
(function () {
  var caja = document.getElementById("espejo"), lienzo = caja.querySelector("canvas");
  var ctx = lienzo.getContext("2d", { willReadFrequently: true });
  var DESCUBRE = 0.42; // proporción raspada para descubrir todo
  var w = 0, h = 0, empezo = false, listo = false, raspando = false, ultimo = null, pasos = 0, total = 1;
  var textura = new Image();

  function pintar() {
    var r = caja.getBoundingClientRect();
    if (!r.width || empezo || !textura.naturalWidth) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(textura, 0, 0, w, h); // la textura ya trae la forma del vidrio
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,246,214,.9)"; ctx.shadowBlur = w * 0.02;
    ctx.fillStyle = "#3a3d10";
    ctx.font = "500 " + w * 0.095 + "px 'EB Garamond', Georgia, serif";
    if ("letterSpacing" in ctx) ctx.letterSpacing = w * 0.018 + "px";
    ctx.fillText("RASPÁ", w / 2, h * 0.36);
    ctx.fillText("EL ESPEJO", w / 2, h * 0.44);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    ctx.fillStyle = "#7a5410";
    ctx.font = w * 0.125 + "px 'Great Vibes', cursive";
    ctx.fillText("y descubrí la fecha", w / 2, h * 0.55);
    ctx.shadowBlur = 0;
    total = 1 - borrado(1);
  }
  // proporción de puntos ya transparentes; dividido por el área del vidrio
  function borrado(area) {
    var d = ctx.getImageData(0, 0, lienzo.width, lienzo.height).data, c = 0, n = 0;
    for (var i = 3; i < d.length; i += 92) { n++; if (d[i] < 40) c++; }
    return area === 1 ? c / n : (c / n - (1 - area)) / area;
  }
  function raspar(e) {
    var r = lienzo.getBoundingClientRect(), p = { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height };
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000"; ctx.lineCap = "round"; ctx.lineWidth = w * 0.19;
    ctx.beginPath(); ctx.moveTo(ultimo ? ultimo.x : p.x, ultimo ? ultimo.y : p.y); ctx.lineTo(p.x + 0.01, p.y); ctx.stroke();
    ultimo = p;
  }
  function descubrir() {
    if (listo) return;
    listo = true; raspando = false;
    caja.classList.add("descubierto");
    lienzo.tabIndex = -1; lienzo.setAttribute("aria-hidden", "true");
    document.body.classList.remove("date-locked");
  }
  function revisar() { if (borrado(total) > DESCUBRE) descubrir(); }

  lienzo.addEventListener("pointerdown", function (e) {
    if (listo || !w) return;
    empezo = raspando = true; ultimo = null;
    try { lienzo.setPointerCapture(e.pointerId); } catch (_e) {}
    raspar(e);
  });
  lienzo.addEventListener("pointermove", function (e) {
    if (!raspando) return;
    raspar(e);
    if (++pasos % 12 === 0) revisar();
  });
  function soltar() { if (raspando) { raspando = false; revisar(); } }
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);
  lienzo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); descubrir(); } });

  textura.onload = pintar;
  textura.onerror = descubrir; // si la textura no carga, que nadie quede trabado
  textura.src = "assets/05-espejo.webp";
  window.addEventListener("resize", pintar);
  if (document.fonts) Promise.all([document.fonts.load("500 20px 'EB Garamond'"), document.fonts.load("20px 'Great Vibes'")]).then(pintar, pintar);
})();
