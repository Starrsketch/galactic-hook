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

  // A banner that shows what the assistant heard and did, for a few seconds.
  var lastSaid = 0, saidTimer = null;
  function showSaid(v) {
    var mark = v && v.at ? v.at + "|" + v.reply : 0;
    if (!mark || mark === lastSaid) return;
    var fresh = lastSaid !== 0 || Date.now() / 1000 - v.at < 15;
    lastSaid = mark;
    if (!fresh || isPreview) return;
    var box = document.getElementById("said");
    box.firstChild.textContent = "\u201c" + (v.heard || "") + "\u201d";
    box.lastChild.textContent = v.reply || "";
    box.classList.add("on");
    clearTimeout(saidTimer); saidTimer = setTimeout(function () { box.classList.remove("on"); }, 9000);
  }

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

  // Rain or snow behind the tiles when it is actually raining or snowing outside.
  var fxKind = "", fxCfg = null, fxPlace = null;
  // kind: "rain", "snow" or "storm" (heavy rain with lightning). level: 1 light, 2 steady, 3 heavy.
  function drawFx(kind, level) {
    var box = document.getElementById("wxfx");
    var key = kind ? kind + level : "";
    if (key === fxKind) return;
    fxKind = key; box.textContent = "";
    box.className = !kind ? "" : (kind === "snow" ? "snow on" : "rain on" + (kind === "storm" ? " storm" : ""));
    if (!kind) return;
    if (kind === "storm") level = 3;
    var rain = kind !== "snow", seed = 11, n = (rain ? [0, 22, 42, 85] : [0, 24, 48, 95])[level];
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < n; i++) {
      var p = document.createElement("i"), s = "left:" + (rnd() * 125 - 2) + "%;";
      if (rain) {
        var fast = [0, 1.3, 0.95, 0.6][level];
        s += "opacity:" + ([0, 0.1, 0.13, 0.17][level] + rnd() * 0.2) + ";height:" + [0, 6, 9, 12][level] + "vh;animation-duration:" + (fast + rnd() * fast * 0.8) + "s;animation-delay:-" + rnd() * 2 + "s";
      } else {
        var d = [0, 2.5, 3, 3.5][level] + rnd() * [0, 4, 6, 8][level], slow = [0, 14, 9, 5.5][level];
        s += "width:" + d + "px;height:" + d + "px;opacity:" + (0.25 + rnd() * 0.4) + ";animation-duration:" + (slow + rnd() * slow) + "s;animation-delay:-" + rnd() * slow * 2 + "s";
      }
      p.style.cssText = s; box.appendChild(p);
    }
    if (kind === "storm") box.appendChild(document.createElement("b"));  // the lightning layer
  }
  var FX_PREVIEW = { rain: ["rain", 2], "rain-light": ["rain", 1], "rain-heavy": ["rain", 3], storm: ["storm", 3],
    snow: ["snow", 2], "snow-light": ["snow", 1], "snow-heavy": ["snow", 3] };
  function fxFromCode(c) {
    if (c >= 95) return ["storm", 3];
    if (c === 65 || c === 67 || c === 82) return ["rain", 3];
    if (c === 55 || c === 57 || c === 63 || c === 66 || c === 81) return ["rain", 2];
    if (c === 51 || c === 53 || c === 56 || c === 61 || c === 80) return ["rain", 1];
    if (c === 75 || c === 86) return ["snow", 3];
    if (c === 73) return ["snow", 2];
    if (c === 71 || c === 77 || c === 85) return ["snow", 1];
    return ["", 0];
  }
  function fxTick() {
    var mode = (fxCfg && fxCfg.mode) || "auto";
    if (mode === "off") return drawFx("", 0);
    if (FX_PREVIEW[mode]) return drawFx(FX_PREVIEW[mode][0], FX_PREVIEW[mode][1]);
    if (!fxPlace) return drawFx("", 0);
    fetch("/api/weather?lat=" + encodeURIComponent(fxPlace.lat) + "&lon=" + encodeURIComponent(fxPlace.lon), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (w) { var f = fxFromCode(w && w.current ? w.current.code : -1); drawFx(f[0], f[1]); })
      .catch(function () { /* keep whatever is showing */ });
  }
  setInterval(fxTick, 300000);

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

  var WX = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Cloudy", 45: "Fog", 48: "Freezing fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow",
    75: "Heavy snow", 77: "Snow grains", 80: "Light showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Heavy snow showers", 95: "Thunderstorm",
    96: "Thunderstorm with hail", 99: "Thunderstorm with hail" };
  function wxIcon(code, day) {
    var sun = '<g class="wx-sun"><circle cx="32" cy="32" r="11"/><path d="M32 8v7M32 49v7M8 32h7M49 32h7M15 15l5 5M44 44l5 5M49 15l-5 5M20 44l-5 5"/></g>';
    var moon = '<path class="wx-moon" d="M41 12a21 21 0 1 0 11 30a16 16 0 0 1-11-30z"/>';
    var cloud = '<g class="wx-cloud"><circle cx="23" cy="33" r="10"/><circle cx="36" cy="27" r="13"/><circle cx="47" cy="35" r="9"/><rect x="14" y="32" width="42" height="13" rx="6.5"/></g>';
    var small = day === 0 ? '<g transform="translate(-6 -8) scale(.62)">' + moon + "</g>" : '<g transform="translate(-4 -6) scale(.62)">' + sun + "</g>";
    var up = '<g transform="translate(0 -7)">' + cloud + "</g>", body;
    if (code === 0) body = day === 0 ? moon : sun;
    else if (code === 1 || code === 2) body = small + '<g transform="translate(6 8) scale(.86)">' + cloud + "</g>";
    else if (code === 3) body = cloud;
    else if (code === 45 || code === 48) body = '<path class="wx-fog" d="M12 22h40M8 32h48M12 42h40M18 52h28"/>';
    else if (code >= 95) body = up + '<path class="wx-bolt" d="M34 38l-9 13h7l-3 10 11-15h-7l4-8z"/>';
    else if ((code >= 71 && code <= 77) || code === 85 || code === 86) body = up + '<g class="wx-snow"><circle cx="22" cy="50" r="2.8"/><circle cx="33" cy="56" r="2.8"/><circle cx="44" cy="50" r="2.8"/></g>';
    else body = up + '<path class="wx-rain" d="M23 46l-3 9M34 46l-3 9M45 46l-3 9"/>';
    return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' + body + "</svg>";
  }

  var makers = {
    weather: function (tile, s) {
      var pad = el("div", "pad"), body = el("div", "wbody"), drawn = false;
      pad.appendChild(el("div", "kicker", s.place || "Weather"));
      body.appendChild(el("div", "hint", "Loading the weather…"));
      pad.appendChild(body); tile.appendChild(pad);
      var metric = s.units === "C";
      function T(f) { return f == null ? "–" : Math.round(metric ? (f - 32) * 5 / 9 : f) + "°"; }
      function item(label, code, day, main, pop) {
        var d = el("div"); d.appendChild(el("span", "", label));
        var i = el("i"); i.innerHTML = wxIcon(code, day); d.appendChild(i);
        d.appendChild(el("b", "", main));
        d.appendChild(el("small", "", pop != null && pop >= 30 ? Math.round(pop) + "%" : "\u00a0"));
        return d;
      }
      function draw(w) {
        drawn = true; body.textContent = "";
        var view = s.view || "both", c = w.current, today = w.days[0] || {};
        tile.classList.toggle("wx-forecast", view === "forecast");
        if (view !== "forecast") {
          var now = el("div", "wnow"), ic = el("i"), side = el("div", "wside");
          ic.innerHTML = wxIcon(c.code, c.day); now.appendChild(ic);
          now.appendChild(el("div", "wtemp", T(c.temp)));
          side.appendChild(el("b", "", WX[c.code] || "Weather"));
          side.appendChild(el("span", "", "Feels like " + T(c.feels)));
          side.appendChild(el("span", "", "High " + T(today.hi) + " · Low " + T(today.lo)));
          now.appendChild(side); body.appendChild(now);
        }
        if (view !== "now") {
          var strip = el("div", "wstrip");
          if (view === "hours") {
            w.hours.filter(function (h, i) { return i % 2 === 1; }).slice(0, 6).forEach(function (h) {
              var t = new Date(h.time);
              strip.appendChild(item(t.toLocaleTimeString("en-US", { hour: "numeric" }), h.code, h.day, T(h.temp), h.pop));
            });
          } else {
            w.days.slice(view === "forecast" ? 0 : 1, view === "forecast" ? 5 : 6).forEach(function (d, i) {
              var m = /^(\d+)-(\d+)-(\d+)/.exec(d.date), dt = new Date(+m[1], +m[2] - 1, +m[3]);
              var name = view === "forecast" && i === 0 ? "Today" : dt.toLocaleDateString("en-US", { weekday: "short" });
              strip.appendChild(item(name, d.code, 1, T(d.hi) + " / " + T(d.lo), d.pop));
            });
          }
          body.appendChild(strip);
        }
        body.appendChild(el("div", "foot", "Updated " + new Date(w.updated * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })));
      }
      function load() {
        if (s.lat == null || s.lon == null || s.lat === "" || s.lon === "") { body.textContent = ""; body.appendChild(el("div", "hint", "Set a location in the app.")); return; }
        fetch("/api/weather?lat=" + encodeURIComponent(s.lat) + "&lon=" + encodeURIComponent(s.lon), { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .then(function (w) { if (w.error || !w.current) throw new Error("none"); draw(w); })
          .catch(function () { if (!drawn) { body.textContent = ""; body.appendChild(el("div", "hint", "Weather is unavailable right now. It will try again.")); } });
      }
      load(); tickers.push(setInterval(load, 600000));
    },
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
    var wt = (cfg.tiles || []).filter(function (t) { return t.type === "weather" && t.settings && t.settings.lat && t.settings.lon; })[0];
    fxCfg = cfg.fx || null;
    fxPlace = wt ? { lat: wt.settings.lat, lon: wt.settings.lon } : { lat: (fxCfg && fxCfg.lat) || "38.64", lon: (fxCfg && fxCfg.lon) || "-90.65" };
    fxTick();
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
      var voice = (state.sync || {}).voice;
      showSaid(voice);
      if (state.sync) delete state.sync.voice;  // the banner should not redraw the tiles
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
  setInterval(refresh, 1000);
})();
