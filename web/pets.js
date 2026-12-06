// Galactic Hook pets tile: small cartoon scenes of Olive, Demi, Josie, Blackie and Mousse.
// A different scene is shown each day. Everything is drawn here as simple shapes.
(function () {
  "use strict";
  var INK = "#5a2a17", WALL = "#f8d5bf", FLOOR = "#f2b488", RUG = "#7fd4ca", WHITE = "#fffaf2";

  var CATS = {
    demi: { name: "Demi", fur: "#1d1d24", ear: "#4a3540", eye: "#b7d98a", nose: "#f29aa3", line: "#6b6b76", whisk: "#ffffff",
      bib: true, socks: true, blaze: true, chin: true },
    mousse: { name: "Mousse", fur: "#1d1d24", ear: "#3a3440", eye: "#f4d548", nose: "#4b4b58", line: "#9b9ba8", whisk: "#ffffff",
      big: true, slim: true },
    blackie: { name: "Blackie", fur: "#2a2523", ear: "#463b38", eyeL: "#4a4028", eyeR: "#d6ae3a", nose: "#544b47", line: "#a0968f", whisk: "#e9e2d8",
      lid: true, cloudy: true, lanky: true },
    josie: { name: "Josie", fur: "#7f838c", ear: "#c9a7ab", eye: "#cfd45c", nose: "#4b4d57", line: "#44464f", whisk: "#ffffff", bib: true }
  };
  var DOG = { name: "Olive", fur: "#70402d", dark: "#55301f", tan: "#b9794a", nose: "#8a5547", eye: "#2c1a12", line: "#4a2a1c", lip: "#7c4a39" };

  function catFace(p, hx, hy, o) {
    var out = "", ey = hy - 2;
    [-1, 1].forEach(function (s) {
      out += '<path d="M ' + (hx + s * 23) + " " + (hy - 6) + " L " + (hx + s * 19) + " " + (hy - 34) + " L " + (hx + s * 3) + " " + (hy - 17) + ' Z" fill="' + p.fur + '"/>';
      out += '<path d="M ' + (hx + s * 19.5) + " " + (hy - 11) + " L " + (hx + s * 17.5) + " " + (hy - 27) + " L " + (hx + s * 8.5) + " " + (hy - 17) + ' Z" fill="' + p.ear + '"/>';
    });
    out += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="24" ry="21" fill="' + p.fur + '"/>';
    if (p.blaze) {
      out += '<path d="M ' + hx + " " + (hy - 15) + " C " + (hx - 3) + " " + (hy - 4) + ", " + (hx - 14) + " " + (hy + 1) + ", " + (hx - 13) + " " + (hy + 10) +
        " C " + (hx - 11) + " " + (hy + 19) + ", " + (hx + 11) + " " + (hy + 19) + ", " + (hx + 13) + " " + (hy + 10) +
        " C " + (hx + 14) + " " + (hy + 1) + ", " + (hx + 3) + " " + (hy - 4) + ", " + hx + " " + (hy - 15) + ' Z" fill="' + WHITE + '"/>';
    }
    if (p.chin) out += '<ellipse cx="' + hx + '" cy="' + (hy + 16.5) + '" rx="5" ry="3" fill="' + p.fur + '"/>';
    [-1, 1].forEach(function (s) {
      var x = hx + s * 10, rx = p.big ? 7.2 : 5.6, ry = p.big ? 7.6 : 6;
      if (o.closed) {
        out += '<path d="M ' + (x - 5) + " " + ey + " Q " + x + " " + (ey + 5) + " " + (x + 5) + " " + ey + '" fill="none" stroke="' + p.line + '" stroke-width="2" stroke-linecap="round"/>';
        return;
      }
      var col = s < 0 ? (p.eyeL || p.eye) : (p.eyeR || p.eye);
      out += '<g class="pa-blink" style="animation-delay:' + (o.delay || 0) + 's">';
      out += '<ellipse cx="' + x + '" cy="' + ey + '" rx="' + rx + '" ry="' + ry + '" fill="' + col + '"/>';
      out += '<ellipse cx="' + x + '" cy="' + ey + '" rx="' + (p.big ? 3.6 : 2.1) + '" ry="' + (p.big ? 5.2 : 4.6) + '" fill="#141414"/>';
      if (p.cloudy) out += '<circle cx="' + (x - s * 2) + '" cy="' + (ey + 2) + '" r="' + (s < 0 ? 3.6 : 1.8) + '" fill="#2b2416" opacity=".75"/>';
      out += '<circle cx="' + (x + 1.6) + '" cy="' + (ey - 2.6) + '" r="1.3" fill="#fff"/>';
      if (p.lid || o.lid) out += '<path d="M ' + (x - rx - 1) + " " + (ey - 0.5) + " A " + (rx + 1) + " " + (ry + 1) + " 0 0 1 " + (x + rx + 1) + " " + (ey - 0.5) + ' Z" fill="' + p.fur + '"/>';
      out += "</g>";
    });
    out += '<path d="M ' + (hx - 3) + " " + (hy + 5) + " L " + (hx + 3) + " " + (hy + 5) + " L " + hx + " " + (hy + 8.5) + ' Z" fill="' + p.nose + '"/>';
    out += '<path d="M ' + (hx - 4) + " " + (hy + 11) + " Q " + (hx - 2) + " " + (hy + 13.5) + " " + hx + " " + (hy + 10.5) + " Q " + (hx + 2) + " " + (hy + 13.5) + " " + (hx + 4) + " " + (hy + 11) +
      '" fill="none" stroke="' + p.line + '" stroke-width="1.4" stroke-linecap="round"/>';
    [-1, 1].forEach(function (s) {
      [4, 11].forEach(function (dy) {
        out += '<line x1="' + (hx + s * 13) + '" y1="' + (hy + 8) + '" x2="' + (hx + s * 33) + '" y2="' + (hy + dy) + '" stroke="' + p.whisk + '" stroke-width="1" opacity=".75" stroke-linecap="round"/>';
      });
    });
    return out;
  }

  function cat(id, pose, o) {
    var p = CATS[id], out = ""; o = o || {};
    var rx = p.slim ? 20 : 25;
    if (pose === "loaf") {
      var lw = p.slim ? 33 : 38;
      out += '<g class="pa-breathe" style="animation-delay:' + (o.delay || 0) + 's">';
      out += '<ellipse cx="4" cy="-19" rx="' + lw + '" ry="19" fill="' + p.fur + '"/>';
      out += '<path d="M ' + (lw + 2) + " -10 C " + (lw - 8) + " 3, 0 4, -16 -3" + '" fill="none" stroke="' + p.fur + '" stroke-width="8" stroke-linecap="round"/>';
      if (p.bib) out += '<ellipse cx="-14" cy="-10" rx="13" ry="8" fill="' + WHITE + '"/>';
      if (p.socks) out += '<ellipse cx="-30" cy="-3" rx="6.5" ry="4" fill="' + WHITE + '"/><ellipse cx="-17" cy="-2" rx="6.5" ry="4" fill="' + WHITE + '"/>';
      out += catFace(p, -18, -32, o) + "</g>";
      return out;
    }
    var ry = p.lanky ? 35 : 30, hy = -(2 * ry) - 12;
    out += '<path class="pa-tail" style="animation-delay:' + (o.delay || 0) + 's" d="M ' + (rx - 4) + " -8 C " + (rx + 24) + " -6, " + (rx + 28) + " -42, " + (rx + 14) + ' -50" fill="none" stroke="' + p.fur + '" stroke-width="8.5" stroke-linecap="round"/>';
    out += '<ellipse cx="0" cy="' + -ry + '" rx="' + rx + '" ry="' + ry + '" fill="' + p.fur + '"/>';
    if (p.bib) out += '<ellipse cx="0" cy="' + (-ry - 6) + '" rx="13.5" ry="19" fill="' + WHITE + '"/>';
    var paw = p.socks ? WHITE : p.ear;
    out += '<ellipse cx="-9" cy="-3.5" rx="7" ry="4.6" fill="' + paw + '"/><ellipse cx="9" cy="-3.5" rx="7" ry="4.6" fill="' + paw + '"/>';
    out += catFace(p, 0, hy, o);
    return out;
  }

  function shape(d, fill) { return '<path d="' + d + '" fill="' + fill + '" stroke="' + fill + '" stroke-width="1.6" stroke-linejoin="round"/>'; }

  // Olive: small wedge-shaped head, ears that stick out sideways and tip over,
  // a neck ruff, a big round body and a wide white chest.
  function dogFace(hx, hy, o) {
    var d = DOG, out = "";
    [-1, 1].forEach(function (s) {
      function X(v) { return hx + s * v; }
      // Feathered fringe hanging under the ear.
      out += shape("M " + X(40) + " " + (hy - 17) + " Q " + X(46) + " " + (hy - 9) + " " + X(43) + " " + (hy - 1) + " Q " + X(40) + " " + (hy - 7) + " " + X(37) + " " + (hy - 9) +
        " Q " + X(39) + " " + (hy - 1) + " " + X(35) + " " + (hy + 6) + " Q " + X(32) + " " + (hy - 2) + " " + X(30) + " " + (hy - 5) +
        " Q " + X(30) + " " + (hy + 3) + " " + X(26) + " " + (hy + 7) + " Q " + X(24) + " " + (hy) + " " + X(20) + " " + (hy - 5) + " Z", d.dark);
      // Triangular ear held out to the side, with the tip folded over.
      out += shape("M " + X(12) + " " + (hy - 18) + " L " + X(32) + " " + (hy - 27) + " Q " + X(42) + " " + (hy - 25) + " " + X(41) + " " + (hy - 15) +
        " L " + X(33) + " " + (hy - 16) + " Q " + X(28) + " " + (hy - 6) + " " + X(21) + " " + (hy - 4) + " Z", d.dark);
      out += shape("M " + X(32) + " " + (hy - 27) + " Q " + X(42) + " " + (hy - 25) + " " + X(41) + " " + (hy - 15) + " L " + X(33) + " " + (hy - 16) + " Z", "#452617");
    });
    out += '<ellipse cx="' + hx + '" cy="' + hy + '" rx="26" ry="21" fill="' + d.fur + '"/>';
    [-1, 1].forEach(function (s) {
      out += '<ellipse cx="' + (hx + s * 11.5) + '" cy="' + (hy - 11) + '" rx="3.8" ry="2.2" fill="' + d.tan + '" transform="rotate(' + (s * -12) + " " + (hx + s * 11.5) + " " + (hy - 11) + ')"/>';
    });
    out += '<ellipse cx="' + hx + '" cy="' + (hy + 11) + '" rx="14.5" ry="11" fill="' + d.tan + '"/>';
    out += '<ellipse cx="' + hx + '" cy="' + (hy + 18) + '" rx="8" ry="5" fill="' + WHITE + '"/>';
    out += '<path d="M ' + hx + " " + (hy - 17) + " C " + (hx - 1.2) + " " + (hy - 8) + ", " + (hx - 2.6) + " " + (hy + 1) + ", " + (hx - 2.8) + " " + (hy + 8) + " L " + (hx + 2.8) + " " + (hy + 8) +
      " C " + (hx + 2.6) + " " + (hy + 1) + ", " + (hx + 1.2) + " " + (hy - 8) + ", " + hx + " " + (hy - 17) + ' Z" fill="' + WHITE + '"/>';
    [-1, 1].forEach(function (s) {
      var x = hx + s * 11.5, y = hy - 2;
      if (o.closed) out += '<path d="M ' + (x - 4.5) + " " + y + " Q " + x + " " + (y + 4.5) + " " + (x + 4.5) + " " + y + '" fill="none" stroke="' + d.eye + '" stroke-width="2" stroke-linecap="round"/>';
      else out += '<g class="pa-blink" style="animation-delay:' + (o.delay || 0) + 's"><circle cx="' + x + '" cy="' + y + '" r="5.6" fill="#6b3d22"/><circle cx="' + x + '" cy="' + y + '" r="3.9" fill="' + d.eye + '"/><circle cx="' + (x + 1.7) + '" cy="' + (y - 2) + '" r="1.6" fill="#fff"/></g>';
    });
    out += '<ellipse cx="' + hx + '" cy="' + (hy + 10) + '" rx="5.6" ry="4.2" fill="' + d.nose + '"/>';
    out += '<path d="M ' + (hx - 5) + " " + (hy + 16.5) + " Q " + hx + " " + (hy + 20) + " " + (hx + 5) + " " + (hy + 16.5) + '" fill="none" stroke="' + d.line + '" stroke-width="1.5" stroke-linecap="round"/>';
    return out;
  }

  function dog(pose, o) {
    var d = DOG, out = ""; o = o || {};
    if (pose === "loaf") {
      // Lying down with her front legs stretched out and chest forward.
      out += '<g class="pa-breathe" style="animation-delay:' + (o.delay || 0) + 's">';
      out += '<ellipse cx="12" cy="-23" rx="46" ry="23" fill="' + d.fur + '"/>';
      out += '<ellipse cx="-24" cy="-30" rx="25" ry="21" fill="' + d.fur + '"/>';
      out += '<rect x="-50" y="-11" width="24" height="10" rx="5" fill="' + d.tan + '"/><rect x="-28" y="-9" width="24" height="10" rx="5" fill="' + d.tan + '"/>';
      out += shape("M -36 -40 Q -46 -34 -45 -26 Q -42 -28 -40 -26 Q -45 -20 -42 -13 Q -39 -17 -36 -16 Q -37 -9 -32 -5 Q -30 -10 -27 -11 Q -25 -6 -21 -4 Q -19 -10 -17 -12 Q -13 -10 -10 -14 Q -11 -19 -12 -21 Q -6 -25 -8 -32 Q -12 -32 -13 -34 L -16 -40 Z", WHITE);
      out += '<ellipse cx="-50" cy="-6" rx="8" ry="5.5" fill="' + WHITE + '"/><ellipse cx="-27" cy="-4" rx="8" ry="5.5" fill="' + WHITE + '"/>';
      out += dogFace(-26, o.closed ? -46 : -54, o) + "</g>";
      return out;
    }
    // Big round body that narrows toward the neck.
    out += shape("M -37 -30 C -37 -60, -25 -82, 0 -82 C 25 -82, 37 -60, 37 -30 C 37 -8, 25 2, 0 2 C -25 2, -37 -8, -37 -30 Z", d.fur);
    out += '<ellipse cx="-14" cy="-11" rx="8" ry="8" fill="' + d.tan + '"/><ellipse cx="14" cy="-11" rx="8" ry="8" fill="' + d.tan + '"/>';
    out += shape("M -12 -76 C -24 -70, -27 -60, -25 -52 Q -31 -47 -30 -40 Q -27 -43 -24 -42 Q -29 -35 -27 -28 Q -24 -31 -21 -30 Q -24 -23 -21 -16 Q -18 -20 -15 -20 Q -13 -12 -9 -7 Q -7 -13 -5 -15 Q -3 -8 0 -3 " +
      "Q 3 -8 5 -15 Q 7 -13 9 -7 Q 13 -12 15 -20 Q 18 -20 21 -16 Q 24 -23 21 -30 Q 24 -31 27 -28 Q 29 -35 24 -42 Q 27 -43 30 -40 Q 31 -47 25 -52 C 27 -60, 24 -70, 12 -76 Z", WHITE);
    out += '<ellipse cx="-14" cy="-4.5" rx="10" ry="6" fill="' + WHITE + '"/><ellipse cx="14" cy="-4.5" rx="10" ry="6" fill="' + WHITE + '"/>';
    out += dogFace(0, -94, o);
    return out;
  }

  function put(x, y, s, inner, cls, delay) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><g class="' + (cls || "") + '" style="animation-delay:' + (delay || 0) + 's">' + inner + "</g></g>";
  }
  function label(x, name, y) {
    return '<text x="' + x + '" y="' + (y || 338) + '" text-anchor="middle" font-size="15" font-weight="700" fill="' + INK + '">' + name + "</text>";
  }
  function zzz(x, y, delay) {
    return '<text class="pa-zzz" style="animation-delay:' + delay + 's" x="' + x + '" y="' + y + '" font-size="20" font-weight="800" fill="' + INK + '" opacity="0">z</text>';
  }
  var G = 306; // floor line the pets sit on

  var SCENES = [
    { id: "nap", title: "Nap o'clock", draw: function (n) {
      var xs = { blackie: 72, josie: 182, olive: 305, mousse: 432, demi: 535 }, out = "";
      ["blackie", "josie", "mousse", "demi"].forEach(function (id, i) {
        out += put(xs[id], G, id === "josie" ? 1.05 : 1.2, cat(id, "loaf", { closed: true, delay: i * 0.7 }));
        out += zzz(xs[id] - 4, G - 78, i * 0.9) + (n ? label(xs[id], CATS[id].name) : "");
      });
      out += put(xs.olive, G, 1.15, dog("loaf", { closed: true, delay: 0.4 })) + zzz(xs.olive - 6, G - 92, 1.5) + (n ? label(xs.olive, "Olive") : "");
      return out;
    } },
    { id: "churu", title: "Churu o'clock", draw: function (n) {
      var out = '<g transform="translate(300 100) scale(1.5)"><g class="pa-wobble"><rect x="-46" y="-11" width="92" height="22" rx="11" fill="#f28c38"/><rect x="-46" y="-11" width="26" height="22" rx="11" fill="' + WHITE + '"/>' +
        '<text x="10" y="5" text-anchor="middle" font-size="11" font-weight="800" fill="' + WHITE + '">TREAT</text></g></g>';
      [["blackie", 70, 1.15], ["mousse", 178, 1.2], ["demi", 422, 1.2], ["josie", 532, 1.05]].forEach(function (c, i) {
        out += put(c[1], G, c[2], cat(c[0], "sit", { delay: i * 1.1 }), "pa-bob", i * 0.25) + (n ? label(c[1], CATS[c[0]].name) : "");
      });
      return out + put(300, G, 1.15, dog("sit", {}), "pa-bob", 0.1) + (n ? label(300, "Olive") : "");
    } },
    { id: "zoomies", title: "Zoomies!", draw: function (n) {
      // The cats watch from a shelf while Olive does laps.
      var out = '<rect x="40" y="' + (G - 78) + '" width="520" height="30" rx="8" fill="#e59a63"/><rect x="40" y="' + (G - 78) + '" width="520" height="7" rx="3.5" fill="#f0b98d"/>';
      [["blackie", 105], ["mousse", 235], ["demi", 365], ["josie", 495]].forEach(function (c, i) {
        out += put(c[1], G - 76, c[0] === "josie" ? 0.86 : 0.95, cat(c[0], "sit", { delay: i * 0.8, lid: c[0] === "mousse" })) + (n ? label(c[1], CATS[c[0]].name, G - 56) : "");
      });
      return out + '<g class="pa-run">' + put(300, G + 20, 0.92, dog("sit", {}), "pa-hop-fast") + "</g>" + (n ? label(300, "Olive", 348) : "");
    } },
    { id: "yarn", title: "The yarn heist", draw: function (n) {
      var out = put(62, G, 1.1, cat("blackie", "loaf", { closed: true })) + zzz(58, G - 74, 0) + (n ? label(62, "Blackie") : "");
      out += put(182, G, 1.15, cat("mousse", "sit", { delay: 1 }), "pa-hop", 0) + (n ? label(182, "Mousse") : "");
      out += '<g transform="translate(268 ' + (G - 17) + ')"><g class="pa-roll"><circle r="17" fill="#f28c38"/><path d="M -13 -6 Q 0 -14 13 -6 M -16 2 Q 0 -7 16 2 M -12 10 Q 0 2 12 10" fill="none" stroke="#c9631a" stroke-width="2" stroke-linecap="round"/></g></g>';
      out += put(352, G, 1.15, cat("demi", "sit", { delay: 2 }), "pa-hop", 0.6) + (n ? label(352, "Demi") : "");
      out += put(458, G, 1.0, dog("sit", {})) + (n ? label(458, "Olive") : "");
      return out + put(548, G, 0.95, cat("josie", "sit", { delay: 3 })) + (n ? label(548, "Josie") : "");
    } },
    { id: "meow", title: "Blackie has an announcement", draw: function (n) {
      var out = '<g transform="translate(300 100)"><g class="pa-pulse"><rect x="-58" y="-24" width="116" height="44" rx="22" fill="' + WHITE + '"/><path d="M -10 18 L 0 34 L 10 18 Z" fill="' + WHITE + '"/>' +
        '<text x="0" y="6" text-anchor="middle" font-size="22" font-weight="800" fill="' + INK + '">MEOW!</text></g></g>';
      out += put(82, G, 1.2, cat("mousse", "sit", { lid: true, delay: 2 })) + (n ? label(82, "Mousse") : "");
      out += put(188, G, 1.2, cat("demi", "sit", { delay: 1 })) + (n ? label(188, "Demi") : "");
      out += put(300, G, 1.2, cat("blackie", "sit", {}), "pa-wobble") + (n ? label(300, "Blackie") : "");
      out += put(420, G, 1.12, dog("sit", {}), "pa-tilt") + (n ? label(420, "Olive") : "");
      return out + put(530, G, 1.05, cat("josie", "sit", { delay: 3 })) + (n ? label(530, "Josie") : "");
    } },
    { id: "star", title: "Main character: Mousse", draw: function (n) {
      var out = '<path d="M 262 0 L 338 0 L 392 ' + G + " L 208 " + G + ' Z" fill="#fff3b8" opacity=".55"/>';
      [[150, 84, 0], [452, 70, 1.2], [520, 128, 0.6], [92, 140, 1.8]].forEach(function (s) {
        out += '<path class="pa-twinkle" style="animation-delay:' + s[2] + 's" d="M ' + s[0] + " " + (s[1] - 9) + " L " + (s[0] + 3) + " " + (s[1] - 3) + " L " + (s[0] + 9) + " " + s[1] + " L " + (s[0] + 3) + " " + (s[1] + 3) + " L " + s[0] + " " + (s[1] + 9) + " L " + (s[0] - 3) + " " + (s[1] + 3) + " L " + (s[0] - 9) + " " + s[1] + " L " + (s[0] - 3) + " " + (s[1] - 3) + ' Z" fill="#f28c38"/>';
      });
      out += '<ellipse cx="300" cy="' + (G - 4) + '" rx="62" ry="12" fill="#f28c38"/>';
      out += put(72, G, 1.1, cat("blackie", "sit", { delay: 2 })) + (n ? label(72, "Blackie") : "");
      out += put(178, G, 1.15, cat("demi", "sit", { delay: 1 })) + (n ? label(178, "Demi") : "");
      out += put(300, G - 12, 1.3, cat("mousse", "sit", {}), "pa-bob") + (n ? label(300, "Mousse") : "");
      out += put(425, G, 1.08, dog("sit", {})) + (n ? label(425, "Olive") : "");
      return out + put(532, G, 1.0, cat("josie", "sit", { delay: 3 })) + (n ? label(532, "Josie") : "");
    } }
  ];

  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

  function svg(settings) {
    var scene = SCENES.filter(function (s) { return s.id === settings.scene; })[0] || SCENES[today() % SCENES.length];
    var names = settings.names !== false;
    return '<svg class="pets-svg" viewBox="0 0 600 360" preserveAspectRatio="xMidYMax meet" overflow="visible" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="-3000" y="-3000" width="6600" height="' + (3000 + G - 6) + '" fill="' + WALL + '"/>' +
      '<rect x="-3000" y="' + (G - 6) + '" width="6600" height="3000" fill="' + FLOOR + '"/>' +
      '<ellipse cx="300" cy="' + (G + 4) + '" rx="285" ry="22" fill="' + RUG + '"/>' +
      scene.draw(names) +
      '<text x="22" y="40" font-size="23" font-weight="800" fill="' + INK + '">' + scene.title + "</text></svg>";
  }

  window.GHPets = {
    scenes: SCENES.map(function (s) { return { id: s.id, title: s.title }; }),
    today: today,
    render: function (tile, settings) { tile.innerHTML = svg(settings || {}); }
  };
})();
