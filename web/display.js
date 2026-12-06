// Galactic Hook display: draws the tiles described by /api/state and keeps them fresh.
(function () {
  "use strict";
  var grid = document.getElementById("grid");
  var sky = document.getElementById("sky");
  var lastState = "";
  var firstVersion = null;
  var tickers = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function drawSky(on) {
    sky.textContent = "";
    if (!on) return;
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 110; i++) {
      var s = el("i", i % 9 === 0 ? "tw" : "");
      var size = 1 + rnd() * 2.2;
      s.style.cssText = "left:" + rnd() * 100 + "%;top:" + rnd() * 100 + "%;width:" + size +
        "px;height:" + size + "px;opacity:" + (0.25 + rnd() * 0.6) + ";animation-delay:" + rnd() * 6 + "s";
      sky.appendChild(s);
    }
  }

  function applyTheme(cfg) {
    var t = cfg.theme || {}, g = cfg.grid || {}, r = document.documentElement.style;
    var map = { "--bg": t.background, "--bg2": t.backgroundAccent, "--tile": t.tile,
      "--tile-border": t.tileBorder, "--text": t.text, "--muted": t.muted, "--accent": t.accent, "--accent2": t.accent2 || t.accent };
    Object.keys(map).forEach(function (k) { if (map[k]) r.setProperty(k, map[k]); });
    r.setProperty("--font", '"' + (t.font || "Poppins").replace(/"/g, "") + '"');
    if (t.radius != null) r.setProperty("--radius", t.radius + "px");
    if (g.gap != null) r.setProperty("--gap", g.gap + "px");
    r.setProperty("--cols", g.columns || 12);
    r.setProperty("--rows", g.rows || 6);
    drawSky(t.stars !== false);
  }

  var makers = {
    clock: function (tile, s, cfg) {
      var pad = el("div", "pad");
      pad.appendChild(el("div", "kicker", cfg.brand || "Galactic Hook"));
      var time = el("div", "time"), date = el("div", "date");
      pad.appendChild(time); pad.appendChild(date); tile.appendChild(pad);
      if (cfg.logo) {
        var logo = el("img", "logo"); logo.alt = ""; logo.src = cfg.logo;
        logo.onerror = function () { logo.remove(); tile.classList.add("nologo"); };
        tile.appendChild(logo);
      } else { tile.classList.add("nologo"); }
      function tick() {
        var now = new Date();
        var parts = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: s.hour12 !== false }).formatToParts(now);
        var main = "", ap = "";
        parts.forEach(function (p) { if (p.type === "dayPeriod") ap = p.value; else main += p.value; });
        time.textContent = main.trim();
        if (ap) time.appendChild(el("span", "", ap));
        date.textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
      }
      tick(); tickers.push(setInterval(tick, 1000));
    },
    sticky: function (tile, s) {
      var pad = el("div", "pad");
      pad.appendChild(el("div", "kicker", s.title || "Note"));
      pad.appendChild(el("div", "text", s.text || ""));
      tile.appendChild(pad);
    },
    countdown: function (tile, s) {
      var pad = el("div", "pad"), num = el("div", "num"), side = el("div");
      var unit = el("div", "small"), what = el("div", "what", s.label || "");
      side.appendChild(unit); side.appendChild(what);
      pad.appendChild(num); pad.appendChild(side); tile.appendChild(pad);
      function tick() {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.date || "");
        if (!m) { num.textContent = "?"; unit.textContent = "set a date"; return; }
        var target = new Date(+m[1], +m[2] - 1, +m[3]), now = new Date();
        var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        var days = Math.round((target - today) / 86400000);
        if (days > 0) { num.textContent = days; unit.textContent = days === 1 ? "day until" : "days until"; }
        else if (days === 0) { num.textContent = "0"; unit.textContent = "today is"; }
        else { num.textContent = -days; unit.textContent = (days === -1 ? "day" : "days") + " since"; }
      }
      tick(); tickers.push(setInterval(tick, 60000));
    },
    photos: function (tile, s, cfg, photos) {
      if (!photos.length) {
        var e = el("div", "empty");
        e.appendChild(el("div", "planet"));
        e.appendChild(el("b", "", "Your photos will live here"));
        e.appendChild(el("span", "", "Add them from your phone once the app is ready"));
        tile.appendChild(e); return;
      }
      if (s.fit === "contain") tile.classList.add("contain");
      var a = el("img"), b = el("img"), i = 0, front = a;
      tile.appendChild(a); tile.appendChild(b);
      function show() {
        var next = front === a ? b : a, cur = front;
        next.onload = function () { next.classList.add("on"); cur.classList.remove("on"); front = next; };
        next.src = photos[i % photos.length]; i++;
      }
      show();
      if (photos.length > 1) tickers.push(setInterval(show, Math.max(5, s.seconds || 20) * 1000));
    }
  };

  function render(state) {
    tickers.forEach(clearInterval); tickers = [];
    var cfg = state.config || {};
    applyTheme(cfg);
    grid.textContent = "";
    (cfg.tiles || []).forEach(function (t) {
      var make = makers[t.type];
      if (!make) return;
      var tile = el("section", "tile " + t.type);
      tile.style.gridColumn = t.x + " / span " + t.w;
      tile.style.gridRow = t.y + " / span " + t.h;
      make(tile, t.settings || {}, cfg, state.photos || []);
      grid.appendChild(tile);
    });
  }

  function refresh() {
    fetch("/api/state", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (state) {
      if (firstVersion === null) firstVersion = state.version;
      else if (state.version !== firstVersion) { location.reload(); return; }
      var key = JSON.stringify([state.config, state.photos]);
      if (key !== lastState) { lastState = key; render(state); }
    }).catch(function () { /* server restarting; try again next round */ });
  }

  refresh();
  setInterval(refresh, 2000);
})();
