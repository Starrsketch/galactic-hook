// Galactic Hook display: draws the tiles described by /api/state and keeps them fresh.
(function () {
  "use strict";
  var grid = document.getElementById("grid");
  var sky = document.getElementById("sky");
  var lastState = "";
  var firstVersion = null;
  var tickers = [];
  var quiet = null, hour12 = true;
  var isPreview = /[?&]preview=1/.test(location.search);

  function minutes(hhmm) { var m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ""); return m ? +m[1] * 60 + +m[2] : null; }
  function quietTick() {
    var night = document.getElementById("night"), now = new Date(), n = now.getHours() * 60 + now.getMinutes(), on = false;
    if (quiet && quiet.enabled && !isPreview) {
      var a = minutes(quiet.from), b = minutes(quiet.to);
      if (a !== null && b !== null && a !== b) on = a < b ? (n >= a && n < b) : (n >= a || n < b);
    }
    var mode = (quiet && quiet.mode) || "dim";
    night.className = on && mode === "clock" ? "clock" : "";
    night.style.opacity = on ? (mode === "dim" ? 0.8 : 1) : 0;
    night.firstChild.textContent = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: hour12 }).replace(/ ?[AP]M/i, "");
  }
  setInterval(quietTick, 15000);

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

  function ago(ts) {
    if (!ts) return "";
    var d = new Date(ts * 1000), now = new Date();
    var time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return "Synced today at " + time;
    return "Synced " + d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + " at " + time;
  }

  var makers = {
    reminders: function (tile, s, cfg, photos, sync) {
      tile.classList.add("list");
      var name = s.list || "Reminders", data = (sync.reminders || {})[name];
      var pad = el("div", "pad");
      pad.appendChild(el("div", "kicker", s.title || name));
      tile.appendChild(pad);
      if (!data) { pad.appendChild(el("div", "hint", "Waiting for the first sync from your iPhone.")); return; }
      if (!data.items.length) { pad.appendChild(el("div", "hint", "All caught up.")); pad.appendChild(el("div", "foot", ago(data.updated))); return; }
      var ul = el("ul");
      data.items.forEach(function (it) {
        var li = el("li", "", it.title);
        if (it.due) li.appendChild(el("small", "", it.due));
        ul.appendChild(li);
      });
      pad.appendChild(ul); pad.appendChild(el("div", "foot", ago(data.updated)));
      return function () {
        // Drop the items that do not fit and say how many are hidden.
        var hidden = 0, more = null;
        while (ul.scrollHeight > ul.clientHeight + 1 && ul.children.length > 1) {
          if (more) ul.removeChild(more);
          ul.removeChild(ul.lastElementChild); hidden++;
          more = el("li", "more", "+ " + hidden + " more"); ul.appendChild(more);
        }
      };
    },
    pets: function (tile, s) {
      var day = window.GHPets.today();
      window.GHPets.render(tile, s);
      // Swap to the next scene when the date changes.
      tickers.push(setInterval(function () {
        if (window.GHPets.today() !== day) { day = window.GHPets.today(); window.GHPets.render(tile, s); }
      }, 60000));
    },
    notes: function (tile, s, cfg, photos, sync) {
      tile.classList.add("list");
      var name = s.name || "Note", data = (sync.notes || {})[name];
      var pad = el("div", "pad");
      pad.appendChild(el("div", "kicker", s.title || name));
      if (!data) pad.appendChild(el("div", "hint", "Waiting for the first sync from your iPhone."));
      else { pad.appendChild(el("div", "body", data.text)); pad.appendChild(el("div", "foot", ago(data.updated))); }
      tile.appendChild(pad);
    },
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
    quiet = cfg.quiet || null;
    hour12 = !(cfg.tiles || []).some(function (t) { return t.type === "clock" && t.settings && t.settings.hour12 === false; });
    quietTick();
    applyTheme(cfg);
    grid.textContent = "";
    (cfg.tiles || []).forEach(function (t) {
      var make = makers[t.type];
      if (!make) return;
      var tile = el("section", "tile " + t.type);
      tile.style.gridColumn = t.x + " / span " + t.w;
      tile.style.gridRow = t.y + " / span " + t.h;
      var after = make(tile, t.settings || {}, cfg, state.photos || [], state.sync || {});
      grid.appendChild(tile);
      if (typeof after === "function") after();
    });
  }

  function refresh() {
    fetch("/api/state", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (state) {
      if (firstVersion === null) firstVersion = state.version;
      else if (state.version !== firstVersion) { location.reload(); return; }
      var key = JSON.stringify([state.config, state.photos, state.sync]);
      if (key !== lastState) {
        lastState = key;
        // Load the chosen lettering first so text is measured at its real size.
        var font = ((state.config || {}).theme || {}).font || "Poppins";
        var loads = [400, 600, 700, 800].map(function (w) { return document.fonts.load(w + ' 16px "' + font + '"'); });
        Promise.all(loads).catch(function () {}).then(function () { render(state); });
      }
    }).catch(function () { /* server restarting; try again next round */ });
  }

  refresh();
  setInterval(refresh, 2000);
})();
