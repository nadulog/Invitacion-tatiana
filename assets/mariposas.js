// Tres mariposas, con la misma lógica que la invitación de Isabella:
// - al bajar con el scroll aparecen y vuelan hacia abajo, con la cabeza hacia abajo, cada una por su camino;
// - al subir se desvanecen, hasta que se vuelva a bajar;
// - cuando el scroll se detiene, cada una se posa sobre una letra distinta.
// Las letras de cada pieza están en data-letras="y:x,x,x y:x,x" (px de la imagen).
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var PIES = 0.75; // altura de la imagen donde se apoyan
  var TRES = [
    // camino: franja de la pantalla por la que baja | vaiven: ancho y ritmo del zigzag
    { color: "fucsia", tam: 60, camino: [0.02, 0.42], vaiven: 60, ritmo: 6.5, vel: 175, entra: 0, posa: 500 },
    { color: "lila", tam: 50, camino: [0.58, 0.98], vaiven: 95, ritmo: 4.3, vel: 150, entra: 260, posa: 850 },
    { color: "dorada", tam: 54, camino: [0.25, 0.75], vaiven: 130, ritmo: 3.1, vel: 130, entra: 560, posa: 1250 }
  ];
  var piezas = [].slice.call(document.querySelectorAll("[data-letras]")).map(function (el) {
    var im = el.querySelector("img"), W = +im.getAttribute("width"), H = +im.getAttribute("height"), puntos = [];
    el.dataset.letras.split(" ").forEach(function (r) {
      var yx = r.split(":");
      yx[1].split(",").forEach(function (x) { puntos.push([x / W, yx[0] / H]); });
    });
    return { el: el, puntos: puntos };
  });
  var velScroll = 0, ultimoY = window.scrollY, ultimoT = performance.now(), lista = false;

  // letras que están a la vista, en coordenadas de la página
  function letrasALaVista() {
    var vw = innerWidth, vh = innerHeight, out = [];
    function sumar(x, y) { if (y > vh * 0.12 && y < vh * 0.88 && x > 26 && x < vw - 26) out.push({ x: x + scrollX, y: y + scrollY }); }
    piezas.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      if (!r.height || r.bottom < 0 || r.top > vh) return;
      p.puntos.forEach(function (q) { sumar(r.left + q[0] * r.width, r.top + q[1] * r.height); });
    });
    document.querySelectorAll("#nombres-invitados, .cd").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width && el.textContent.trim()) sumar(r.left + r.width / 2, r.top + r.height * 0.2);
    });
    return out;
  }

  function Mariposa(c) {
    var el = document.createElement("div"), alto = c.tam * 170 / 256;
    el.className = "mariposa"; el.setAttribute("aria-hidden", "true"); el.style.width = c.tam + "px";
    el.innerHTML = '<img src="assets/mariposa-' + c.color + '.webp" alt="" draggable="false">';
    document.body.appendChild(el);
    var pos = { x: -80, y: 0 }, v = { x: 0, y: 0 }, ang = 180, t = Math.random() * 9;
    var estado = "oculta", destino = null, cambia = 0, corre = false, prev = 0;
    var tEntra = 0, tPosa = 0, tSalta = 0, tFuera = 0, yo = this;
    this.letra = null;

    function franja() {
      var m = document.querySelector("main").getBoundingClientRect();
      var a = Math.max(30, m.left + 30), b = Math.min(innerWidth - 30, m.right - 30);
      return [scrollX + a + (b - a) * c.camino[0], scrollX + a + (b - a) * c.camino[1]];
    }
    // siempre apunta más abajo en la página, dentro de su propio camino
    function masAbajo() {
      var f = franja();
      return { x: f[0] + Math.random() * (f[1] - f[0]), y: Math.max(pos.y + 120, scrollY + innerHeight * (0.5 + Math.random() * 0.35)) };
    }
    function dibujar() {
      el.style.transform = "translate3d(" + (pos.x - scrollX - c.tam / 2).toFixed(1) + "px," + (pos.y - scrollY - alto * PIES).toFixed(1) + "px,0) rotate(" + ang.toFixed(1) + "deg)";
    }
    function cuadro(ahora) {
      if (!corre) return;
      var dt = Math.min((ahora - prev) / 1000, 0.05), vh = innerHeight;
      prev = ahora; t += dt;
      var sy = pos.y - scrollY;
      if (sy < -vh * 0.4 && estado !== "yendose") { pos.y = scrollY - 40; v.y = Math.max(v.y, 0); } // quedó atrás: entra de nuevo por arriba
      if (estado !== "posandose") {
        cambia -= dt;
        if (!destino || cambia <= 0 || Math.hypot(destino.x - pos.x, destino.y - pos.y) < 50) { destino = masAbajo(); cambia = 1.1 + Math.random(); }
      }
      var dx = destino.x - pos.x, dy = destino.y - pos.y, d = Math.hypot(dx, dy) || 1, posando = estado === "posandose";
      var vel = posando ? Math.min(240, d * 2.6 + 12) : c.vel + Math.min(900, velScroll);
      if (estado === "yendose") vel *= 0.6;
      var w = posando ? Math.min(1, d / 80) : 1, zig = Math.sin(t * c.ritmo) * c.vaiven * w;
      var k = Math.min(1, dt * (posando ? 5 : 2.6));
      v.x += (dx / d * vel - dy / d * zig - v.x) * k;
      v.y += (dy / d * vel + dx / d * zig + Math.sin(t * 11) * 20 * w - v.y) * k;
      if (!posando) v.y = Math.max(v.y, 35); // nunca sube mientras se baja
      pos.x += v.x * dt; pos.y += v.y * dt;
      // la cabeza mira hacia donde vuela: hacia abajo
      var rap = Math.hypot(v.x, v.y), cerca = posando && d < 30;
      var quiere = cerca ? yo.giro : (rap > 20 ? Math.atan2(v.x, -v.y) * 180 / Math.PI : ang);
      ang += (((quiere - ang) % 360 + 540) % 360 - 180) * Math.min(1, dt * (cerca ? 8 : 4));
      if (posando && d < 2.5) {
        pos.x = destino.x; pos.y = destino.y; estado = "posada"; corre = false;
        el.classList.add("posada"); dibujar();
        clearTimeout(tSalta); tSalta = setTimeout(function () { if (estado === "posada") posarse(); }, 7000 + Math.random() * 6000);
        return;
      }
      dibujar(); requestAnimationFrame(cuadro);
    }
    function correr() { if (!corre) { corre = true; prev = performance.now(); requestAnimationFrame(cuadro); } }

    function posarse() {
      if (estado === "oculta" || estado === "yendose") return;
      var libres = letrasALaVista().filter(function (p) {
        return mariposas.every(function (m) { return !m.letra || Math.hypot(m.letra.x - p.x, m.letra.y - p.y) > 70; });
      });
      if (!libres.length) { if (estado !== "posada") { estado = "vuela"; correr(); } clearTimeout(tPosa); tPosa = setTimeout(posarse, 2500); return; }
      var f = franja(), mejor = null, min = Infinity;
      libres.forEach(function (p) {
        var s = Math.hypot(p.x - pos.x, p.y - pos.y) + Math.random() * 160 + (p.x < f[0] - 20 || p.x > f[1] + 20 ? 260 : 0);
        if (s < min) { min = s; mejor = p; }
      });
      yo.letra = destino = mejor; yo.giro = (Math.random() - 0.5) * 24;
      estado = "posandose"; el.classList.remove("posada"); correr();
    }
    function aparecer() {
      clearTimeout(tFuera);
      if (estado === "oculta") {
        var f = franja();
        pos = { x: f[0] + Math.random() * (f[1] - f[0]), y: scrollY - 40 }; v = { x: 0, y: 120 }; ang = 180;
      }
      el.classList.remove("se-va", "posada"); el.classList.add("visible");
      estado = "vuela"; destino = null; correr();
    }
    this.bajar = function () {
      clearTimeout(tSalta); clearTimeout(tPosa); yo.letra = null;
      if (estado === "oculta") { if (!tEntra) tEntra = setTimeout(function () { tEntra = 0; aparecer(); }, c.entra); }
      else if (estado !== "vuela") aparecer();
      tPosa = setTimeout(posarse, c.posa);
    };
    this.subir = function () {
      clearTimeout(tEntra); tEntra = 0; clearTimeout(tPosa); clearTimeout(tSalta); yo.letra = null;
      if (estado === "oculta" || estado === "yendose") return;
      estado = "yendose"; destino = null;
      el.classList.add("se-va"); el.classList.remove("posada"); correr();
      clearTimeout(tFuera);
      tFuera = setTimeout(function () { if (estado === "yendose") { estado = "oculta"; corre = false; el.classList.remove("visible", "se-va"); } }, 1400);
    };
  }
  var mariposas = TRES.map(function (c) { return new Mariposa(c); });

  setInterval(function () { velScroll *= 0.75; }, 80); // se calma si ya no se scrollea
  window.addEventListener("scroll", function () {
    var y = scrollY, ahora = performance.now(), d = y - ultimoY;
    if (Math.abs(d) < 4) return; // ignora temblores
    var dt = Math.max(16, ahora - ultimoT) / 1000;
    ultimoY = y; ultimoT = ahora;
    if (!lista) return;
    if (d > 0) { velScroll = velScroll * 0.6 + d / dt * 0.4; mariposas.forEach(function (m) { m.bajar(); }); }
    else { velScroll = 0; mariposas.forEach(function (m) { m.subir(); }); }
  }, { passive: true });

  // en la intro no hay mariposas: aparecen recién con el primer scroll hacia abajo
  new MutationObserver(function (_m, obs) {
    if (document.body.classList.contains("con-intro")) return;
    obs.disconnect();
    setTimeout(function () { lista = true; ultimoY = scrollY; }, 400);
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
