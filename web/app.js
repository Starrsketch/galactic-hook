// Galactic Hook phone app: edits the settings the wall screen reads.
(function () {
  "use strict";
  var cfg = null, photos = [], selected = {}, saveTimer = null, dirty = false, picked = null;
  var $ = function (id) { return document.getElementById(id); };
  var status = function (t) { $("status").textContent = t; };

  var THEMES = {
    "Galactic": { background: "#0e2229", backgroundAccent: "#1d5560", text: "#f7efe2", muted: "#a8c8c5", accent: "#f28c38", accent2: "#7fd4ca",
      tile: "rgba(255, 255, 255, 0.06)", tileBorder: "rgba(127, 212, 202, 0.22)", stars: true },
    "Midnight": { background: "#120c2e", backgroundAccent: "#3b1f6b", text: "#f4efff", muted: "#b9a9e6", accent: "#ffd166", accent2: "#ffd166",
      tile: "rgba(255, 255, 255, 0.07)", tileBorder: "rgba(255, 255, 255, 0.14)", stars: true },
    "Retro cream": { background: "#f3ead8", backgroundAccent: "#f9d2a6", text: "#4a1f14", muted: "#8a5a48", accent: "#e9742b", accent2: "#23867f",
      tile: "rgba(255, 255, 255, 0.55)", tileBorder: "rgba(90, 40, 20, 0.18)", stars: false }
  };
  var FONTS = ["Poppins", "Fredoka", "DM Serif Display", "Caveat"];
  var LAYOUTS = [["photos-right", "Photos right"], ["photos-left", "Photos left"], ["photos-wide", "Photos on top"]];
  var NEW_TILES = {
    sticky: function () { return { type: "sticky", settings: { title: "Note", text: "" } }; },
    countdown: function () { return { type: "countdown", settings: { label: "", date: "" } }; },
    clock: function () { return { type: "clock", settings: { hour12: true } }; },
    reminders: function () { return { type: "reminders", settings: { list: "Reminders" } }; },
    notes: function () { return { type: "notes", settings: { name: "" } }; },
    pets: function () { return { type: "pets", settings: { scene: "", names: true } }; },
    photos: function () { return { type: "photos", settings: { seconds: 20, fit: "cover" } }; },
    weather: function () { return { type: "weather", settings: { place: "Wildwood, MO", lat: "38.64", lon: "-90.65", view: "both", units: "F" } }; }
  };
  var SIZE = { clock: [4, 3], sticky: [4, 3], countdown: [4, 3], reminders: [4, 5], notes: [4, 5], pets: [4, 4], photos: [6, 6], weather: [4, 5] };
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---------- grid helpers (the screen is 12 columns by 12 rows)
  function normalize() {
    cfg.tiles = cfg.tiles || [];
    if (!cfg.grid || cfg.grid.rows !== 12) {
      var old = (cfg.grid && cfg.grid.rows) || 6, k = 12 / old;
      cfg.tiles.forEach(function (t) { t.y = Math.round((t.y - 1) * k) + 1; t.h = Math.max(1, Math.round(t.h * k)); });
      cfg.grid = { columns: 12, rows: 12, gap: (cfg.grid && cfg.grid.gap) || 20 };
    }
  }
  function overlaps(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
  function fits(r, ignore) {
    return r.x >= 1 && r.y >= 1 && r.x + r.w <= 13 && r.y + r.h <= 13 &&
      !cfg.tiles.some(function (t) { return t !== ignore && overlaps(r, t); });
  }
  function findSpot(w, h) {
    for (var y = 1; y + h <= 13; y++) for (var x = 1; x + w <= 13; x++) if (fits({ x: x, y: y, w: w, h: h })) return { x: x, y: y, w: w, h: h };
    return null;
  }
  function presetOk() {
    var ph = cfg.tiles.filter(function (t) { return t.type === "photos"; }).length;
    return ph <= 1 && cfg.tiles.length - ph >= 1 && cfg.tiles.length - ph <= 4;
  }
  function isPreset() { return (cfg.layout || "photos-right") !== "custom"; }
  function addTile(kind) {
    var t = NEW_TILES[kind](); t.id = kind + "-" + Date.now();
    if (isPreset() && kind !== "photos" && presetOk() && cfg.tiles.filter(function (x) { return x.type !== "photos"; }).length < 4) {
      cfg.tiles.push(t); applyLayout();
    } else {
      var want = SIZE[kind] || [4, 3], spot = null;
      [[want[0], want[1]], [4, 3], [3, 3], [3, 2], [2, 2]].some(function (s) { spot = findSpot(s[0], s[1]); return spot; });
      if (!spot) { status("No room for another tile. Shrink or remove one first."); return; }
      t.x = spot.x; t.y = spot.y; t.w = spot.w; t.h = spot.h;
      cfg.tiles.push(t); cfg.layout = "custom";
    }
    picked = t; changed(); renderTiles();
  }
  function removeTile(tile) {
    cfg.tiles.splice(cfg.tiles.indexOf(tile), 1);
    if (picked === tile) picked = null;
    if (isPreset() && tile.type !== "photos" && presetOk()) applyLayout(); else cfg.layout = "custom";
    changed(); renderTiles();
  }

  // ---------- drag-and-drop layout editor
  function layoutEditor() {
    var box = el("div", { class: "editor" });
    function place(node, r) {
      node.style.left = (r.x - 1) / 12 * 100 + "%"; node.style.top = (r.y - 1) / 12 * 100 + "%";
      node.style.width = r.w / 12 * 100 + "%"; node.style.height = r.h / 12 * 100 + "%";
    }
    function grab(ev, t, node, grip, resize) {
      ev.preventDefault(); ev.stopPropagation();
      var b = box.getBoundingClientRect(), cw = b.width / 12, rh = b.height / 12;
      var sx = ev.clientX, sy = ev.clientY, start = { x: t.x, y: t.y, w: t.w, h: t.h }, cur = start, moved = false;
      try { grip.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ }
      node.classList.add("drag");
      function move(e) {
        var dx = Math.round((e.clientX - sx) / cw), dy = Math.round((e.clientY - sy) / rh);
        if (dx || dy) moved = true;
        cur = resize
          ? { x: start.x, y: start.y, w: clamp(start.w + dx, 2, 13 - start.x), h: clamp(start.h + dy, 2, 13 - start.y) }
          : { x: clamp(start.x + dx, 1, 13 - start.w), y: clamp(start.y + dy, 1, 13 - start.h), w: start.w, h: start.h };
        place(node, cur); node.classList.toggle("bad", !fits(cur, t));
      }
      function up(e) {
        grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up);
        var did = false;
        if (!moved) { if (!resize) picked = picked === t ? null : t; }
        else if (fits(cur, t)) { t.x = cur.x; t.y = cur.y; t.w = cur.w; t.h = cur.h; did = true; }
        else if (!resize) {
          // Dropped on another tile: the two trade places.
          var gx = Math.floor((e.clientX - b.left) / cw) + 1, gy = Math.floor((e.clientY - b.top) / rh) + 1;
          var other = cfg.tiles.filter(function (o) { return o !== t && gx >= o.x && gx < o.x + o.w && gy >= o.y && gy < o.y + o.h; })[0];
          if (other) {
            t.x = other.x; t.y = other.y; t.w = other.w; t.h = other.h;
            other.x = start.x; other.y = start.y; other.w = start.w; other.h = start.h; did = true;
          }
        }
        if (did) { cfg.layout = "custom"; picked = t; changed(); }
        renderTiles();
      }
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
    }
    cfg.tiles.forEach(function (t) {
      var handle = el("i", { class: "ehandle" });
      var node = el("div", { class: "etile" + (t === picked ? " sel" : "") }, [el("div", { class: "ebody", text: NAMES[t.type] || t.type }), handle]);
      place(node, t);
      node.addEventListener("pointerdown", function (ev) { grab(ev, t, node, node, false); });
      handle.addEventListener("pointerdown", function (ev) { grab(ev, t, node, handle, true); });
      box.appendChild(node);
    });
    return box;
  }
  var NAMES = { clock: "Clock", sticky: "Note", countdown: "Countdown", photos: "Photos", reminders: "Reminders", notes: "Apple Note", pets: "Pets", weather: "Weather" };
  var WEIGHT = { reminders: 2.5, notes: 2.5, pets: 2, weather: 2.5 };
  function share(tiles, total) {
    // Split rows or columns between tiles, giving list tiles twice the room.
    var w = tiles.map(function (t) { return WEIGHT[t.type] || 1; });
    var sum = w.reduce(function (a, b) { return a + b; }, 0) || 1;
    var out = w.map(function (x) { return Math.max(1, Math.floor(total * x / sum)); });
    var left = total - out.reduce(function (a, b) { return a + b; }, 0);
    var order = w.map(function (x, i) { return i; }).sort(function (a, b) {
      return (tiles[b].type === "clock") - (tiles[a].type === "clock") || w[a] - w[b] || a - b;
    });
    for (var i = 0; left > 0; i++, left--) out[order[i % order.length]]++;
    return out;
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (k === "class") n.className = attrs[k];
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function field(label, input) { return el("div", {}, [el("label", { text: label }), input]); }

  // ---------- saving
  function changed() {
    status("Saving…"); dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 350);
  }
  function save() {
    fetch("/api/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cfg) })
      .then(function (r) { if (r.ok) dirty = false; status(r.ok ? "Saved. The screen updates in a moment." : "Could not save. Try again."); })
      .catch(function () { status("Can't reach the screen. Are you on home Wi-Fi?"); });
  }

  // ---------- layout
  function applyLayout() {
    var L = cfg.layout || "photos-right";
    cfg.grid = { columns: 12, rows: 12, gap: (cfg.grid && cfg.grid.gap) || 20 };
    var side = cfg.tiles.filter(function (t) { return t.type !== "photos"; });
    var ph = cfg.tiles.filter(function (t) { return t.type === "photos"; })[0];
    var n = side.length || 1;
    if (L === "photos-wide") {
      if (ph) { ph.x = 1; ph.y = 1; ph.w = 12; ph.h = 8; }
      var ws = side.length === 4 ? [3, 3, 3, 3] : share(side, 12), x = 1;
      side.forEach(function (t, i) { t.x = x; t.y = 9; t.w = ws[i]; t.h = 4; x += ws[i]; });
    } else {
      var left = L === "photos-left";
      if (ph) { ph.x = left ? 1 : 5; ph.y = 1; ph.w = 8; ph.h = 12; }
      var hs = share(side, 12), y = 1;
      side.forEach(function (t, i) { t.x = left ? 9 : 1; t.w = 4; t.y = y; t.h = hs[i]; y += hs[i]; });
    }
  }

  // ---------- photos panel
  function shrink(file) {
    // Phone photos are huge; the screen only needs about 2400 pixels on the long side.
    return new Promise(function (resolve) {
      if (file.type === "image/gif") return resolve(file);
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { resolve(b ? new File([b], "photo.jpg", { type: "image/jpeg" }) : file); }, "image/jpeg", 0.88);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }
  function addPhotos(files) {
    var list = Array.prototype.slice.call(files), done = 0, failed = 0;
    function next() {
      if (!list.length) {
        status(failed ? "Added " + done + ". " + failed + " could not be read." : "Added " + done + (done === 1 ? " photo." : " photos."));
        return reload();
      }
      status("Adding photo " + (done + failed + 1) + " of " + (done + failed + list.length) + "…");
      shrink(list.shift()).then(function (f) {
        if (!f) { failed++; return next(); }
        var fd = new FormData(); fd.append("photos", f, f.name);
        return fetch("/api/photos", { method: "POST", body: fd }).then(function (r) { if (r.ok) done++; else failed++; next(); });
      }).catch(function () { failed++; next(); });
    }
    next();
  }
  function removeSelected() {
    var names = Object.keys(selected);
    status("Removing…");
    Promise.all(names.map(function (p) { return fetch("/api/photos/" + encodeURIComponent(p.split("/").pop()), { method: "DELETE" }); }))
      .then(function () { selected = {}; status("Removed " + names.length + (names.length === 1 ? " photo." : " photos.")); reload(); });
  }
  function renderPhotos() {
    var p = $("photos"); p.textContent = "";
    var input = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif", multiple: "", id: "pick",
      onchange: function (e) { addPhotos(e.target.files); e.target.value = ""; } });
    var count = Object.keys(selected).length;
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: photos.length ? photos.length + (photos.length === 1 ? " photo" : " photos") + " on the screen" : "No photos yet" }),
      input,
      el("div", { class: "row" }, [
        el("label", { class: "btn primary", for: "pick", text: "Add photos" }),
        count ? el("button", { class: "danger", text: "Remove " + count, onclick: removeSelected }) : null
      ]),
      photos.length ? el("p", { class: "hint", text: "Tap photos to select them for removal." }) : null,
      el("div", { class: "thumbs" }, photos.map(function (src) {
        return el("button", { class: "thumb" + (selected[src] ? " sel" : ""), "aria-label": "Select photo",
          onclick: function () { if (selected[src]) delete selected[src]; else selected[src] = 1; renderPhotos(); } },
          [el("img", { src: src, loading: "lazy", alt: "" })]);
      }))
    ]));
  }

  // ---------- tiles panel
  function text(tile, key, label, multi) {
    var i = el(multi ? "textarea" : "input", multi ? {} : { type: "text" });
    i.value = tile.settings[key] || "";
    i.addEventListener("input", function () { tile.settings[key] = i.value; changed(); });
    return field(label, i);
  }
  function tileCard(tile, sideCount) {
    var s = tile.settings = tile.settings || {}, body = [];
    if (tile.type === "clock") {
      var sel = el("select", { onchange: function () { s.hour12 = sel.value === "12"; changed(); } },
        [el("option", { value: "12", text: "12-hour (3:45 PM)" }), el("option", { value: "24", text: "24-hour (15:45)" })]);
      sel.value = s.hour12 === false ? "24" : "12";
      body.push(field("Time style", sel));
    } else if (tile.type === "sticky") {
      body.push(text(tile, "title", "Heading"), text(tile, "text", "Message", true));
    } else if (tile.type === "countdown") {
      var d = el("input", { type: "date" }); d.value = s.date || "";
      d.addEventListener("input", function () { s.date = d.value; changed(); });
      body.push(text(tile, "label", "Counting down to"), field("Date", d));
    } else if (tile.type === "reminders") {
      body.push(text(tile, "list", "Reminders list name on her iPhone"),
        el("p", { class: "hint", text: "Must match the list name the iPhone shortcut sends." }));
    } else if (tile.type === "notes") {
      body.push(text(tile, "name", "Note name the iPhone shortcut sends"));
    } else if (tile.type === "weather") {
      var wv = el("select", { onchange: function () { s.view = wv.value; changed(); } }, [
        el("option", { value: "both", text: "Right now, plus the days ahead" }),
        el("option", { value: "hours", text: "Right now, plus the next hours" }),
        el("option", { value: "now", text: "Right now only" }),
        el("option", { value: "forecast", text: "Five-day forecast only" })
      ]);
      wv.value = s.view || "both";
      var wu = el("select", { onchange: function () { s.units = wu.value; changed(); } },
        [el("option", { value: "F", text: "Fahrenheit" }), el("option", { value: "C", text: "Celsius" })]);
      wu.value = s.units || "F";
      body.push(field("Show", wv), field("Temperature", wu), text(tile, "place", "Heading"),
        el("div", { class: "row" }, [text(tile, "lat", "Latitude"), text(tile, "lon", "Longitude")]),
        el("p", { class: "hint", text: "Set for ZIP 63005. To change the place, search its latitude and longitude and enter them here." }));
    } else if (tile.type === "pets") {
      var sc = el("select", { onchange: function () { s.scene = sc.value; changed(); } },
        [el("option", { value: "", text: "A different scene each day" })].concat(window.GHPets.scenes.map(function (x) {
          return el("option", { value: x.id, text: x.title });
        })));
      sc.value = s.scene || "";
      var nm = el("input", { type: "checkbox" }); nm.checked = s.names !== false;
      nm.addEventListener("change", function () { s.names = nm.checked; changed(); });
      body.push(field("Scene", sc), el("div", { class: "switch" }, [el("span", { text: "Show their names" }), nm]));
    } else if (tile.type === "photos") {
      var sec = el("input", { type: "range", min: "5", max: "120", step: "5" }); sec.value = s.seconds || 20;
      var lab = el("label", { text: "Change photo every " + sec.value + " seconds" });
      sec.addEventListener("input", function () { s.seconds = +sec.value; lab.textContent = "Change photo every " + sec.value + " seconds"; changed(); });
      var fit = el("select", { onchange: function () { s.fit = fit.value; changed(); } },
        [el("option", { value: "cover", text: "Fill the tile (crops edges)" }), el("option", { value: "contain", text: "Show the whole photo" })]);
      fit.value = s.fit || "cover";
      body.push(el("div", {}, [lab, sec]), field("Photo fit", fit));
    }
    var canRemove = cfg.tiles.length > 1;
    return el("div", { class: "card" }, [
      el("h2", { text: NAMES[tile.type] || tile.type }, [canRemove ? el("button", { class: "danger", text: "Remove",
        onclick: function () { removeTile(tile); } }) : null])
    ].concat(body));
  }
  function renderTiles() {
    var p = $("tiles"); p.textContent = "";
    var side = cfg.tiles.filter(function (t) { return t.type !== "photos"; }).length;
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Layout" }),
      layoutEditor(),
      el("p", { class: "hint", text: "Drag a tile to move it. Drop it on another tile to swap them. Tap a tile, then drag its orange corner to resize." }),
      picked ? el("div", { class: "row" }, [
        el("button", { text: "Selected: " + (NAMES[picked.type] || picked.type), disabled: "" }),
        cfg.tiles.length > 1 ? el("button", { class: "danger", text: "Remove it", onclick: function () { removeTile(picked); } }) : null
      ]) : null,
      el("label", { text: "Or start from a ready-made layout" }),
      el("div", { class: "row" }, LAYOUTS.map(function (l) {
        return el("button", { class: (cfg.layout || "photos-right") === l[0] ? "on" : "", text: l[1], onclick: function () {
          if (!presetOk()) { status("Ready-made layouts need one Photos tile at most and one to four other tiles."); return; }
          cfg.layout = l[0]; applyLayout(); changed(); renderTiles();
        } });
      }))
    ]));
    cfg.tiles.forEach(function (t) { p.appendChild(tileCard(t, side)); });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Add a tile" }),
      el("div", { class: "row" }, Object.keys(NEW_TILES).map(function (k) {
        return el("button", { text: NAMES[k], onclick: function () { addTile(k); } });
      })),
      el("p", { class: "hint", text: "A new tile lands in the first open space. If the screen is full, shrink or remove a tile first." })
    ]));
  }

  // ---------- look panel
  function renderLook() {
    var p = $("look"), t = cfg.theme = cfg.theme || {}; p.textContent = "";
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Themes" }),
      el("div", { class: "row" }, Object.keys(THEMES).map(function (name) {
        return el("button", { text: name, onclick: function () {
          Object.assign(t, THEMES[name]); changed(); renderLook();
        } });
      }))
    ]));
    var colors = [["background", "Background"], ["backgroundAccent", "Glow"], ["accent", "Highlight"], ["accent2", "Headings"], ["text", "Text"], ["muted", "Soft text"]];
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Colors" }),
      el("div", { class: "colors" }, colors.map(function (c) {
        var i = el("input", { type: "color" }); i.value = /^#[0-9a-f]{6}$/i.test(t[c[0]] || "") ? t[c[0]] : "#888888";
        i.addEventListener("input", function () { t[c[0]] = i.value; changed(); });
        return el("label", {}, [i, document.createTextNode(c[1])]);
      }))
    ]));
    var font = el("select", { onchange: function () { t.font = font.value; changed(); } },
      FONTS.map(function (f) { return el("option", { value: f, text: f, style: "font-family:'" + f + "'" }); }));
    font.value = t.font || "Poppins";
    var rad = el("input", { type: "range", min: "0", max: "60", step: "2" }); rad.value = t.radius != null ? t.radius : 28;
    rad.addEventListener("input", function () { t.radius = +rad.value; changed(); });
    var fxc = cfg.fx = cfg.fx || { mode: "auto" };
    var fx = el("select", { onchange: function () { fxc.mode = fx.value; changed(); } }, [
      el("option", { value: "auto", text: "Automatic: only when it is raining or snowing" }),
      el("option", { value: "off", text: "Off" }),
      el("option", { value: "rain-light", text: "Preview: light rain" }),
      el("option", { value: "rain", text: "Preview: steady rain" }),
      el("option", { value: "rain-heavy", text: "Preview: heavy rain" }),
      el("option", { value: "storm", text: "Preview: thunderstorm" }),
      el("option", { value: "snow-light", text: "Preview: light snow" }),
      el("option", { value: "snow", text: "Preview: steady snow" }),
      el("option", { value: "snow-heavy", text: "Preview: heavy snow" })
    ]);
    fx.value = fxc.mode || "auto";
    var stars = el("input", { type: "checkbox" }); stars.checked = t.stars !== false;
    stars.addEventListener("change", function () { t.stars = stars.checked; changed(); });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Style" }),
      field("Lettering", font),
      field("Corner roundness", rad),
      el("div", { class: "switch" }, [el("span", { text: "Stars in the background" }), stars]),
      field("Rain and snow in the background", fx),
      el("p", { class: "hint", text: "Automatic follows the real weather for Wildwood, or for the Weather tile's location if there is one. The preview choices show each kind until you switch back to Automatic." })
    ]));
    var logoIn = el("input", { type: "file", accept: "image/jpeg,image/png,image/webp", id: "logoPick", onchange: function (e) {
      var f = e.target.files[0]; if (!f) return;
      var fd = new FormData(); fd.append("logo", f, f.name); status("Uploading logo…");
      fetch("/api/logo", { method: "POST", body: fd }).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (j) { cfg.logo = j.logo; status("Logo updated."); renderLook(); })
        .catch(function () { status("Could not upload that file."); });
    } });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Logo" }),
      el("p", { class: "hint", text: "Shown in the clock tile. A square image at least 500 pixels wide looks sharpest." }),
      logoIn, el("label", { class: "btn", for: "logoPick", text: "Choose a logo" })
    ]));
  }

  // ---------- scenes and quiet hours
  function timeInput(value, onset) {
    var i = el("input", { type: "time" }); i.value = value || "";
    i.addEventListener("change", function () { onset(i.value); });
    return i;
  }
  function renderScenes() {
    var p = $("scenes"); p.textContent = "";
    var scenes = cfg.scenes = cfg.scenes || [];
    function snapshot() { return { tiles: copy(cfg.tiles), layout: cfg.layout || "photos-right", grid: copy(cfg.grid), theme: copy(cfg.theme || {}) }; }
    var name = el("input", { type: "text", placeholder: "Name, such as Work day or Cozy evening" });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Save this screen as a scene" }),
      el("p", { class: "hint", text: "A scene remembers the tiles, where they sit, and the colors and lettering." }),
      name,
      el("div", { class: "row", style: "margin-top:12px" }, [el("button", { class: "primary", text: "Save scene", onclick: function () {
        var n = name.value.trim(); if (!n) { status("Give the scene a name first."); return; }
        var sc = snapshot(); sc.id = "scene-" + Date.now(); sc.name = n; sc.at = "";
        scenes.push(sc); cfg.activeScene = sc.id; changed(); renderScenes();
      } })])
    ]));
    p.appendChild(el("div", { class: "card" }, [el("h2", { text: scenes.length ? "Saved scenes" : "No saved scenes yet" })].concat(scenes.map(function (sc) {
      return el("div", { class: "scene" }, [
        el("b", { text: sc.name + (cfg.activeScene === sc.id ? "  (showing)" : "") }),
        el("div", { class: "row" }, [
          el("button", { class: "primary", text: "Show", onclick: function () {
            cfg.tiles = copy(sc.tiles); cfg.layout = sc.layout; cfg.grid = copy(sc.grid); cfg.theme = copy(sc.theme);
            cfg.activeScene = sc.id; picked = null; normalize(); changed(); renderTiles(); renderLook(); renderScenes();
          } }),
          el("button", { text: "Update", onclick: function () {
            var s = snapshot(); sc.tiles = s.tiles; sc.layout = s.layout; sc.grid = s.grid; sc.theme = s.theme;
            cfg.activeScene = sc.id; changed(); renderScenes(); status("Scene updated to match the screen.");
          } }),
          el("button", { class: "danger", text: "Delete", onclick: function () {
            scenes.splice(scenes.indexOf(sc), 1); if (cfg.activeScene === sc.id) cfg.activeScene = null; changed(); renderScenes();
          } })
        ]),
        field("Switch to this scene every day at (leave empty for never)", timeInput(sc.at, function (v) { sc.at = v; changed(); }))
      ]);
    }))));
    var q = cfg.quiet = cfg.quiet || { enabled: false, from: "22:30", to: "07:00", mode: "dim" };
    var on = el("input", { type: "checkbox" }); on.checked = !!q.enabled;
    on.addEventListener("change", function () { q.enabled = on.checked; changed(); });
    var mode = el("select", { onchange: function () { q.mode = mode.value; changed(); } }, [
      el("option", { value: "dim", text: "Dim the screen" }),
      el("option", { value: "clock", text: "Black with a faint clock" }),
      el("option", { value: "black", text: "Black screen" })
    ]);
    mode.value = q.mode || "dim";
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Quiet hours" }),
      el("div", { class: "switch", style: "margin-top:0" }, [el("span", { text: "Turn on quiet hours" }), on]),
      el("div", { class: "row", style: "margin-top:12px" }, [
        field("From", timeInput(q.from, function (v) { q.from = v; changed(); })),
        field("Until", timeInput(q.to, function (v) { q.to = v; changed(); }))
      ]),
      field("During quiet hours", mode),
      el("p", { class: "hint", text: "The preview above always shows the normal screen, so you can keep editing at night." })
    ]));
  }

  // ---------- shell
  function reload() {
    return fetch("/api/state", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (s) {
      photos = s.photos || []; if (!cfg) { cfg = s.config; normalize(); }
      Object.keys(selected).forEach(function (k) { if (photos.indexOf(k) < 0) delete selected[k]; });
      renderPhotos();
    });
  }
  function fitPreview() { $("preview").style.transform = "scale(" + $("previewWrap").clientWidth / 1920 + ")"; }

  document.querySelectorAll("#tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll("#tabs button, .panel").forEach(function (n) { n.classList.remove("on"); });
      b.classList.add("on"); $(b.dataset.tab).classList.add("on");
    });
  });
  window.addEventListener("resize", fitPreview); fitPreview();
  // "Tell the screen": send a typed or dictated request to the assistant on the Pi.
  $("ask").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var box = $("askText"), said = box.value.trim();
    if (!said) return;
    status("Thinking…");
    fetch("/api/command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: said }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        box.value = ""; status(j.reply || "Done.");
        if (j.changed) { cfg = null; picked = null; return reload().then(function () { renderTiles(); renderLook(); renderScenes(); status(j.reply); }); }
      })
      .catch(function () { status("Can't reach the screen. Are you on home Wi-Fi?"); });
  });

  // Coming back to the app later: pick up anything a scheduled scene changed.
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || dirty) return;
    cfg = null; picked = null;
    reload().then(function () { renderTiles(); renderLook(); renderScenes(); }).catch(function () {});
  });
  reload().then(function () { renderTiles(); renderLook(); renderScenes(); status("Connected to the screen."); })
    .catch(function () { status("Can't reach the screen. Are you on home Wi-Fi?"); });
})();
