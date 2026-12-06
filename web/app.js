// Galactic Hook phone app: edits the settings the wall screen reads.
(function () {
  "use strict";
  var cfg = null, photos = [], selected = {}, saveTimer = null;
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
    pets: function () { return { type: "pets", settings: { scene: "", names: true } }; }
  };
  var NAMES = { clock: "Clock", sticky: "Note", countdown: "Countdown", photos: "Photos", reminders: "Reminders", notes: "Apple Note", pets: "Pets" };
  var WEIGHT = { reminders: 2.5, notes: 2.5, pets: 2 };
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
    status("Saving…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 350);
  }
  function save() {
    fetch("/api/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cfg) })
      .then(function (r) { status(r.ok ? "Saved. The screen updates in a moment." : "Could not save. Try again."); })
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
    var canRemove = tile.type !== "photos" && sideCount > 1;
    return el("div", { class: "card" }, [
      el("h2", { text: NAMES[tile.type] || tile.type }, [canRemove ? el("button", { class: "danger", text: "Remove",
        onclick: function () { cfg.tiles.splice(cfg.tiles.indexOf(tile), 1); applyLayout(); changed(); renderTiles(); } }) : null])
    ].concat(body));
  }
  function renderTiles() {
    var p = $("tiles"); p.textContent = "";
    var side = cfg.tiles.filter(function (t) { return t.type !== "photos"; }).length;
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Layout" }),
      el("div", { class: "row" }, LAYOUTS.map(function (l) {
        return el("button", { class: (cfg.layout || "photos-right") === l[0] ? "on" : "", text: l[1],
          onclick: function () { cfg.layout = l[0]; applyLayout(); changed(); renderTiles(); } });
      }))
    ]));
    cfg.tiles.forEach(function (t) { p.appendChild(tileCard(t, side)); });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Add a tile" }),
      el("div", { class: "row" }, Object.keys(NEW_TILES).map(function (k) {
        return el("button", { text: NAMES[k], disabled: side >= 4 ? "" : false, onclick: function () {
          var t = NEW_TILES[k](); t.id = k + "-" + Date.now(); cfg.tiles.push(t); applyLayout(); changed(); renderTiles();
        } });
      })),
      side >= 4 ? el("p", { class: "hint", text: "The screen holds four tiles beside the photos. Remove one to add another." }) : null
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
    var stars = el("input", { type: "checkbox" }); stars.checked = t.stars !== false;
    stars.addEventListener("change", function () { t.stars = stars.checked; changed(); });
    p.appendChild(el("div", { class: "card" }, [
      el("h2", { text: "Style" }),
      field("Lettering", font),
      field("Corner roundness", rad),
      el("div", { class: "switch" }, [el("span", { text: "Stars in the background" }), stars])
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

  // ---------- shell
  function reload() {
    return fetch("/api/state", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (s) {
      photos = s.photos || []; if (!cfg) cfg = s.config;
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
  reload().then(function () { renderTiles(); renderLook(); status("Connected to the screen."); })
    .catch(function () { status("Can't reach the screen. Are you on home Wi-Fi?"); });
})();
