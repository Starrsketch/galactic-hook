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
    if (o.tailUp) {
      // Tail straight up, with the top half twitching.
      out += '<path d="M ' + (rx - 6) + " -9 Q " + (rx + 14) + " -9 " + (rx + 14) + ' -30 L ' + (rx + 14) + ' -64" fill="none" stroke="' + p.fur + '" stroke-width="8.5" stroke-linecap="round"/>';
      out += '<path class="pa-twitch" d="M ' + (rx + 14) + " -62 L " + (rx + 14) + ' -116" fill="none" stroke="' + p.fur + '" stroke-width="8.5" stroke-linecap="round"/>';
    } else out += '<path class="pa-tail" style="animation-delay:' + (o.delay || 0) + 's" d="M ' + (rx - 4) + " -8 C " + (rx + 24) + " -6, " + (rx + 28) + " -42, " + (rx + 14) + ' -50" fill="none" stroke="' + p.fur + '" stroke-width="8.5" stroke-linecap="round"/>';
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
    if (o.tongue) out += '<ellipse cx="' + hx + '" cy="' + (hy + 21.5) + '" rx="3.8" ry="5" fill="#f08a94"/>';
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
    if (pose === "back") {
      // On her back, belly up, paws in the air, looking at you upside down.
      var leg = function (x, y, ang, delay) {
        return '<g transform="translate(' + x + " " + y + ") rotate(" + ang + ')"><g class="pa-kick" style="animation-delay:' + delay + 's">' +
          '<rect x="-5.5" y="-22" width="11" height="26" rx="5.5" fill="' + d.tan + '"/><ellipse cx="0" cy="-24" rx="7.5" ry="6" fill="' + WHITE + '"/></g></g>';
      };
      out += '<g class="pa-wobble">';
      out += leg(-10, -36, -20, 0) + leg(42, -35, 24, 0.25);
      out += '<ellipse cx="12" cy="-22" rx="44" ry="21" fill="' + d.fur + '"/>';
      out += shape("M -22 -34 Q -16 -45 6 -44 Q 30 -44 40 -34 Q 36 -29 33 -30 Q 30 -23 25 -25 Q 20 -19 14 -23 Q 8 -17 2 -22 Q -4 -17 -9 -23 Q -14 -20 -17 -26 Q -22 -26 -22 -34 Z", WHITE);
      out += leg(4, -37, -6, 0.4) + leg(30, -37, 12, 0.6);
      out += '<g transform="rotate(166 -44 -25)">' + dogFace(-44, -25, { tongue: true }) + "</g></g>";
      return out;
    }
    // Big round body that narrows toward the neck.
    out += shape("M -37 -30 C -37 -60, -25 -82, 0 -82 C 25 -82, 37 -60, 37 -30 C 37 -8, 25 2, 0 2 C -25 2, -37 -8, -37 -30 Z", d.fur);
    out += '<ellipse cx="-14" cy="-11" rx="8" ry="8" fill="' + d.tan + '"/><ellipse cx="14" cy="-11" rx="8" ry="8" fill="' + d.tan + '"/>';
    out += shape("M -12 -76 C -24 -70, -27 -60, -25 -52 Q -31 -47 -30 -40 Q -27 -43 -24 -42 Q -29 -35 -27 -28 Q -24 -31 -21 -30 Q -24 -23 -21 -16 Q -18 -20 -15 -20 Q -13 -12 -9 -7 Q -7 -13 -5 -15 Q -3 -8 0 -3 " +
      "Q 3 -8 5 -15 Q 7 -13 9 -7 Q 13 -12 15 -20 Q 18 -20 21 -16 Q 24 -23 21 -30 Q 24 -31 27 -28 Q 29 -35 24 -42 Q 27 -43 30 -40 Q 31 -47 25 -52 C 27 -60, 24 -70, 12 -76 Z", WHITE);
    out += '<ellipse cx="-14" cy="-4.5" rx="10" ry="6" fill="' + WHITE + '"/><ellipse cx="14" cy="-4.5" rx="10" ry="6" fill="' + WHITE + '"/>';
    if (pose === "treat") {
      // Holding a treat up against her chest with both front paws.
      out += '<path d="M -27 -56 Q -24 -44 -14 -41 M 27 -56 Q 24 -44 14 -41" fill="none" stroke="' + d.tan + '" stroke-width="10" stroke-linecap="round"/>';
      out += '<g class="pa-wobble"><rect x="-19" y="-47" width="38" height="12" rx="6" fill="#b5533c"/><rect x="-14" y="-42.5" width="28" height="3" rx="1.5" fill="#e8a07c"/></g>';
      out += '<ellipse cx="-15" cy="-41" rx="8" ry="6.2" fill="' + WHITE + '"/><ellipse cx="15" cy="-41" rx="8" ry="6.2" fill="' + WHITE + '"/>';
    }
    out += dogFace(0, -94, o);
    return out;
  }

  // Demi with both front paws wrapped around a door post on her left.
  function demiHug() {
    var p = CATS.demi, out = "";
    out += '<path class="pa-tail" d="M 22 -8 C 50 -6, 54 -42, 40 -50" fill="none" stroke="' + p.fur + '" stroke-width="8.5" stroke-linecap="round"/>';
    out += '<g transform="rotate(-6 2 0)"><ellipse cx="2" cy="-30" rx="24" ry="30" fill="' + p.fur + '"/><ellipse cx="-1" cy="-36" rx="12.5" ry="18" fill="' + WHITE + '"/></g>';
    out += '<ellipse cx="-6" cy="-3.5" rx="7" ry="4.6" fill="' + WHITE + '"/><ellipse cx="13" cy="-3.5" rx="7" ry="4.6" fill="' + WHITE + '"/>';
    out += '<path d="M -6 -53 Q -20 -60 -30 -56 M -6 -40 Q -20 -41 -30 -38" fill="none" stroke="' + p.fur + '" stroke-width="9" stroke-linecap="round"/>';
    out += '<ellipse cx="-33" cy="-56" rx="7.5" ry="5.4" fill="' + WHITE + '"/><ellipse cx="-33" cy="-38" rx="7.5" ry="5.4" fill="' + WHITE + '"/>';
    out += '<g transform="rotate(-12 -4 -58)">' + catFace(p, -4, -75, { closed: true }) + "</g>";
    return out;
  }
  function heart(x, y, delay) {
    return '<path class="pa-zzz" style="animation-delay:' + delay + 's" opacity="0" d="M ' + x + " " + (y + 6) + " C " + (x - 13) + " " + (y - 6) + ", " + (x - 5) + " " + (y - 14) + ", " + x + " " + (y - 6) +
      " C " + (x + 5) + " " + (y - 14) + ", " + (x + 13) + " " + (y - 6) + ", " + x + " " + (y + 6) + ' Z" fill="#e8607a"/>';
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

  // A Santa hat. dx, dy move it from a sitting cat's head to wherever this pet's head is.
  function santaHat(dx, dy, size) {
    return '<g transform="translate(' + (dx || 0) + " " + (dy || 0) + ") rotate(-7 0 -90) scale(" + (size || 1) + ')" style="transform-origin:0 -90px">' +
      '<path d="M -12 -91 Q -6 -120 15 -113 Q 7 -105 12 -91 Z" fill="#d8413a"/>' +
      '<rect x="-15" y="-95" width="30" height="8.5" rx="4.25" fill="#fffaf2"/><circle cx="16" cy="-113" r="5" fill="#fffaf2"/></g>';
  }
  function gift(x, w, h, box, ribbon) {
    return '<g transform="translate(' + x + " " + G + ')"><rect x="' + (-w / 2) + '" y="' + (-h) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + box + '"/>' +
      '<rect x="-3.5" y="' + (-h) + '" width="7" height="' + h + '" fill="' + ribbon + '"/><rect x="' + (-w / 2) + '" y="' + (-h / 2 - 3) + '" width="' + w + '" height="6" fill="' + ribbon + '"/>' +
      '<path d="M 0 ' + (-h) + " q -12 -14 -15 -3 q 4 6 15 3 q 12 -14 15 -3 q -4 6 -15 3" + '" fill="' + ribbon + '"/></g>';
  }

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
    ,
    { id: "joyride", title: "Josie's joyride", draw: function (n) {
      var j = CATS.josie, pink = "#f48fb1", rose = "#e26d96", scarf = "#2fa69a", hx = 302, hy = 214, out = "", i;
      // Sky, sun, hills and road replace the living room.
      out += '<rect x="-3000" y="-3000" width="6600" height="' + (3000 + G - 18) + '" fill="#c9ece6"/>';
      out += '<circle cx="505" cy="92" r="34" fill="#f9c66b"/>';
      out += '<g class="pa-cloud">';
      [[380, 78], [820, 118], [1260, 70]].forEach(function (c) {
        out += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="42" ry="15" fill="#fff"/><ellipse cx="' + (c[0] - 20) + '" cy="' + (c[1] - 10) + '" rx="22" ry="14" fill="#fff"/><ellipse cx="' + (c[0] + 16) + '" cy="' + (c[1] - 13) + '" rx="26" ry="17" fill="#fff"/>';
      });
      out += "</g>";
      out += '<ellipse cx="110" cy="' + (G - 14) + '" rx="200" ry="54" fill="#8ed3c5"/><ellipse cx="480" cy="' + (G - 14) + '" rx="240" ry="40" fill="#a4dccf"/>';
      out += '<rect x="-3000" y="' + (G - 18) + '" width="6600" height="3000" fill="#5d5866"/>';
      out += '<g class="pa-road">';
      for (i = -3; i < 14; i++) out += '<rect x="' + (i * 80) + '" y="' + (G + 14) + '" width="44" height="6" rx="3" fill="#f7efe2"/>';
      out += "</g>";
      [[104, 236], [90, 252], [106, 268]].forEach(function (l, k) {
        out += '<rect class="pa-twinkle" style="animation-delay:' + (k * 0.3) + 's" x="' + (l[0] - 26) + '" y="' + l[1] + '" width="22" height="3.5" rx="1.75" fill="#fff"/>';
      });
      out += '<g transform="translate(300 309) scale(1.3) translate(-300 -309)"><g class="pa-drive">';
      out += '<rect x="262" y="220" width="22" height="32" rx="8" fill="' + rose + '"/>';
      out += '<ellipse cx="' + hx + '" cy="252" rx="22" ry="18" fill="' + j.fur + '"/>';
      // Scarf tails streaming behind her.
      out += '<g class="pa-flutter"><path d="M 292 235 Q 270 224 250 232 Q 236 237 224 228 L 221 240 Q 237 250 254 243 Q 272 237 291 246 Z" fill="' + scarf + '"/>' +
        '<path d="M 292 241 Q 272 246 254 258 L 261 265 Q 276 254 293 249 Z" fill="#48bdb0"/></g>';
      out += catFace(j, hx, hy, {});
      // Sunglasses.
      [-1, 1].forEach(function (s) {
        var x = hx + s * 10.5, y = hy - 2;
        out += '<path d="M ' + (x - 9) + " " + (y - 4) + " Q " + x + " " + (y - 8) + " " + (x + 9 + (s > 0 ? 3 : 0)) + " " + (y - 6 - (s > 0 ? 1 : 0)) + " Q " + (x + 10) + " " + (y + 6) + " " + x + " " + (y + 7) + " Q " + (x - 10 - (s < 0 ? 0 : 0)) + " " + (y + 6) + " " + (x - 9 - (s < 0 ? 3 : 0)) + " " + (y - 6 + (s < 0 ? -1 : 2)) + ' Z" fill="#2a2230" stroke="' + pink + '" stroke-width="1.8" stroke-linejoin="round"/>';
        out += '<path d="M ' + (x - 4) + " " + (y - 2) + " L " + (x + 1) + " " + (y - 4) + '" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>';
      });
      out += '<path d="M ' + (hx - 2.5) + " " + (hy - 4) + " Q " + hx + " " + (hy - 6.5) + " " + (hx + 2.5) + " " + (hy - 4) + '" fill="none" stroke="' + pink + '" stroke-width="1.8" stroke-linecap="round"/>';
      // Scarf around her neck, with a knot.
      out += '<ellipse cx="' + hx + '" cy="239" rx="17" ry="6.5" fill="' + scarf + '"/>';
      [-9, -1, 7].forEach(function (dx) { out += '<circle cx="' + (hx + dx) + '" cy="239" r="1.5" fill="#fff"/>'; });
      out += '<circle cx="290" cy="240" r="5" fill="#48bdb0"/>';
      // Steering wheel and paw.
      out += '<circle cx="336" cy="241" r="11" fill="none" stroke="#3a2e33" stroke-width="3.5"/><ellipse cx="327" cy="240" rx="6.5" ry="4.8" fill="' + j.fur + '"/>';
      // The convertible.
      out += '<path d="M 168 284 L 166 260 Q 168 248 184 246 L 258 244 Q 262 253 300 253 Q 340 253 348 244 L 392 246 Q 424 250 432 268 L 434 284 Z" fill="' + pink + '"/>';
      out += '<path d="M 262 254 L 262 281 M 340 254 L 340 281" stroke="' + rose + '" stroke-width="2"/><rect x="318" y="262" width="13" height="3.5" rx="1.75" fill="' + rose + '"/>';
      out += '<path d="M 184 258 L 250 256" stroke="#ffc1d6" stroke-width="3" stroke-linecap="round"/>';
      out += '<rect x="162" y="279" width="276" height="8" rx="4" fill="#fffaf2"/>';
      out += '<ellipse cx="430" cy="264" rx="5" ry="7" fill="#fff3b8"/><rect x="165" y="257" width="5" height="11" rx="2" fill="#e0483e"/>';
      out += '<path d="M 347 245 L 338 211 L 345 210 L 358 246 Z" fill="#e7f8ff" opacity=".8" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>';
      [214, 386].forEach(function (cx) {
        out += '<circle cx="' + cx + '" cy="286" r="23" fill="#2f2a33"/><g transform="translate(' + cx + ' 286)"><g class="pa-spin"><circle r="11.5" fill="#fffaf2"/>' +
          '<path d="M -11 0 L 11 0 M 0 -11 L 0 11" stroke="' + pink + '" stroke-width="3"/><circle r="3.5" fill="' + pink + '"/></g></g>';
      });
      out += "</g></g>";
      return out + (n ? '<text x="300" y="352" text-anchor="middle" font-size="15" font-weight="700" fill="#fffaf2">Josie</text>' : "");
    } }
    ,
    { id: "belly", title: "Belly rubs, please", draw: function (n) {
      var out = heart(210, 150, 0) + heart(300, 120, 1.2) + heart(390, 150, 2.4);
      out += put(292, G, 1.9, dog("back", {}));
      return out + (n ? label(300, "Olive") : "");
    } },
    { id: "treat", title: "Belly Bellies!", draw: function (n) {
      var out = "";
      [[196, 150, 0], [404, 138, 0.8], [176, 222, 1.6], [424, 214, 0.4]].forEach(function (s) {
        out += '<path class="pa-twinkle" style="animation-delay:' + s[2] + 's" d="M ' + s[0] + " " + (s[1] - 10) + " L " + (s[0] + 3) + " " + (s[1] - 3) + " L " + (s[0] + 10) + " " + s[1] + " L " + (s[0] + 3) + " " + (s[1] + 3) + " L " + s[0] + " " + (s[1] + 10) + " L " + (s[0] - 3) + " " + (s[1] + 3) + " L " + (s[0] - 10) + " " + s[1] + " L " + (s[0] - 3) + " " + (s[1] - 3) + ' Z" fill="#f28c38"/>';
      });
      // The treat bag.
      out += '<g transform="translate(470 ' + G + ')"><path d="M -32 0 L -28 -74 L -34 -86 L 34 -86 L 28 -74 L 32 0 Z" fill="#2fa69a"/><rect x="-34" y="-92" width="68" height="9" rx="3" fill="#23867f"/>' +
        '<rect x="-24" y="-60" width="48" height="36" rx="8" fill="#fffaf2"/>' +
        '<text x="0" y="-45" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + INK + '">BELLY</text><text x="0" y="-32" text-anchor="middle" font-size="10.5" font-weight="800" fill="' + INK + '">BELLIES</text></g>';
      out += put(290, G, 1.6, dog("treat", {}), "pa-bob");
      return out + (n ? label(290, "Olive") : "");
    } },
    { id: "corners", title: "Hugging corners", draw: function (n) {
      var out = "", cream = "#c98a5c", edge = "#a96d43";
      // A doorway: hallway beyond, then the frame.
      out += '<rect x="172" y="78" width="256" height="' + (G - 84) + '" fill="#efbf9c"/><rect x="172" y="' + (G - 40) + '" width="256" height="34" fill="#e3a678"/>';
      out += '<rect x="138" y="56" width="324" height="24" rx="4" fill="' + cream + '" stroke="' + edge + '" stroke-width="1.5"/>';
      out += '<rect x="150" y="78" width="22" height="' + (G - 78) + '" fill="' + cream + '" stroke="' + edge + '" stroke-width="1.5"/><rect x="428" y="78" width="22" height="' + (G - 78) + '" fill="' + cream + '" stroke="' + edge + '" stroke-width="1.5"/>';
      out += put(538, G, 1.15, cat("mousse", "sit", { lid: true, delay: 1 })) + (n ? label(538, "Mousse") : "");
      out += '<g transform="translate(198 ' + G + ')"><g class="pa-corners"><g transform="scale(1.2)">' + demiHug() + "</g></g></g>";
      return out + (n ? label(300, "Demi") : "");
    } }
    ,
    { id: "twitch", title: "Twitchy tail Mousse", draw: function (n) {
      var out = heart(424, 120, 0) + heart(456, 176, 1.3) + heart(246, 150, 2.2);
      out += put(178, G, 1.15, cat("demi", "sit", { delay: 1.5 })) + (n ? label(178, "Demi") : "");
      out += put(330, G, 1.75, cat("mousse", "sit", { tailUp: true }), "pa-bob") + (n ? label(330, "Mousse") : "");
      return out;
    } },
    { id: "princess", title: "Princess Josie", draw: function (n) {
      var j = CATS.josie, stone = "#cfc6d8", line = "#b3a7c2", pink = "#f48fb1", out = "", i;
      out += '<rect x="-3000" y="-3000" width="6600" height="6000" fill="#f9dfe8"/>';
      out += '<g class="pa-cloud">';
      [[300, 120], [760, 80], [1180, 140]].forEach(function (c) {
        out += '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="44" ry="15" fill="#fff"/><ellipse cx="' + (c[0] - 20) + '" cy="' + (c[1] - 10) + '" rx="22" ry="14" fill="#fff"/><ellipse cx="' + (c[0] + 16) + '" cy="' + (c[1] - 13) + '" rx="26" ry="17" fill="#fff"/>';
      });
      out += "</g>";
      out += '<ellipse cx="90" cy="' + (G + 2) + '" rx="220" ry="58" fill="#a9dccb"/><ellipse cx="520" cy="' + (G + 2) + '" rx="240" ry="44" fill="#bfe6d6"/>';
      // The tower, drawn large so her window is the star of the scene.
      out += '<g transform="translate(300 26) scale(1.45) translate(-300 -22)">';
      out += '<rect x="246" y="170" width="108" height="' + (G - 160) + '" fill="' + stone + '"/>';
      [[258, 200], [318, 218], [272, 240], [326, 262], [256, 276]].forEach(function (b) { out += '<rect x="' + b[0] + '" y="' + b[1] + '" width="22" height="9" rx="2" fill="' + line + '" opacity=".7"/>'; });
      out += '<path d="M 280 ' + G + " L 280 274 A 20 20 0 0 1 320 274 L 320 " + G + ' Z" fill="#8a5a44"/><circle cx="313" cy="286" r="2.4" fill="#f9c66b"/>';
      out += '<rect x="230" y="92" width="140" height="84" rx="4" fill="' + stone + '"/><rect x="226" y="170" width="148" height="10" rx="3" fill="' + line + '"/>';
      out += '<path d="M 218 94 L 300 22 L 382 94 Z" fill="' + pink + '"/><path d="M 300 22 L 300 4" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>';
      out += '<path class="pa-flutter" d="M 300 4 L 270 11 L 300 18 Z" fill="#2fa69a"/>';
      // Her window.
      out += '<path d="M 272 170 L 272 132 A 28 28 0 0 1 328 132 L 328 170 Z" fill="#4a3b52"/>';
      out += '<g class="pa-bob"><ellipse cx="300" cy="168" rx="11" ry="7" fill="' + WHITE + '"/><g transform="translate(300 146) scale(.84)">' + catFace(j, 0, 0, {}) +
        // Her crown.
        '<path d="M -13 -19 L -15 -33 L -7 -26 L 0 -36 L 7 -26 L 15 -33 L 13 -19 Z" fill="#f9c66b" stroke="#e0a63a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="0" cy="-25" r="2.6" fill="' + pink + '"/></g></g>';
      out += '<ellipse cx="287" cy="170" rx="7.5" ry="5" fill="' + j.fur + '"/><ellipse cx="313" cy="170" rx="7.5" ry="5" fill="' + j.fur + '"/>';
      out += '<rect x="266" y="168" width="68" height="7" rx="3" fill="' + line + '"/>';
      out += "</g>";
      [[150, 120, 0], [452, 150, 0.9], [440, 62, 1.6], [130, 214, 2.2]].forEach(function (st) {
        out += '<path class="pa-twinkle" style="animation-delay:' + st[2] + 's" d="M ' + st[0] + " " + (st[1] - 9) + " L " + (st[0] + 3) + " " + (st[1] - 3) + " L " + (st[0] + 9) + " " + st[1] + " L " + (st[0] + 3) + " " + (st[1] + 3) + " L " + st[0] + " " + (st[1] + 9) + " L " + (st[0] - 3) + " " + (st[1] + 3) + " L " + (st[0] - 9) + " " + st[1] + " L " + (st[0] - 3) + " " + (st[1] - 3) + ' Z" fill="#f9c66b"/>';
      });
      out += '<rect x="-3000" y="' + (G - 2) + '" width="6600" height="3000" fill="#8ed3c5"/>';
      return out + (n ? label(300, "Josie") : "");
    } }
    ,
    { id: "christmas", title: "Merry Christmas from the crew", draw: function (n) {
      var out = "", i, green = "#2f8f6b", green2 = "#3aa57d", tx = 462;
      // A window with snow falling outside.
      out += '<rect x="52" y="62" width="112" height="96" rx="6" fill="#2b3f63"/><clipPath id="xmas-win"><rect x="56" y="66" width="104" height="88" rx="3"/></clipPath><g clip-path="url(#xmas-win)">';
      for (i = 0; i < 12; i++) out += '<circle class="pa-fall" style="animation-delay:-' + (i * 0.55) + "s;animation-duration:" + (4.5 + (i % 4)) + 's" cx="' + (62 + (i * 37) % 96) + '" cy="58" r="' + (1.6 + (i % 3) * 0.7) + '" fill="#fff"/>';
      out += '</g><rect x="52" y="62" width="112" height="96" rx="6" fill="none" stroke="#fffaf2" stroke-width="5"/><path d="M 108 62 V 158 M 52 110 H 164" stroke="#fffaf2" stroke-width="4"/>';
      // The tree.
      out += '<rect x="' + (tx - 9) + '" y="' + (G - 34) + '" width="18" height="34" fill="#8a5a44"/>';
      out += '<path d="M ' + tx + " 64 L " + (tx + 44) + " 132 L " + (tx - 44) + ' 132 Z" fill="' + green2 + '"/><path d="M ' + tx + " 104 L " + (tx + 64) + " 204 L " + (tx - 64) + ' 204 Z" fill="' + green + '"/><path d="M ' + tx + " 160 L " + (tx + 86) + " " + (G - 26) + " L " + (tx - 86) + " " + (G - 26) + ' Z" fill="' + green2 + '"/>';
      [[-14, 112, "#f28c38"], [18, 124, "#f48fb1"], [-34, 176, "#7fd4ca"], [6, 168, "#fffaf2"], [38, 190, "#f28c38"], [-52, 246, "#f48fb1"], [-12, 232, "#f9c66b"], [30, 250, "#7fd4ca"], [62, 262, "#fffaf2"]].forEach(function (o) {
        out += '<circle cx="' + (tx + o[0]) + '" cy="' + o[1] + '" r="6.5" fill="' + o[2] + '"/>';
      });
      [[6, 96], [-26, 150], [30, 152], [-46, 214], [12, 206], [50, 226], [-66, 268], [-24, 264], [8, 272], [46, 270]].forEach(function (l, k) {
        out += '<circle class="pa-twinkle" style="animation-delay:' + (k * 0.37) + 's" cx="' + (tx + l[0]) + '" cy="' + l[1] + '" r="3.4" fill="#fff3a0"/>';
      });
      out += '<path class="pa-pulse" d="M ' + tx + " 44 L " + (tx + 5) + " 57 L " + (tx + 19) + " 58 L " + (tx + 8) + " 67 L " + (tx + 12) + " 81 L " + tx + " 73 L " + (tx - 12) + " 81 L " + (tx - 8) + " 67 L " + (tx - 19) + " 58 L " + (tx - 5) + ' 57 Z" fill="#f9c66b"/>';
      // An ornament on a low branch for Demi to bat at.
      out += '<g transform="translate(' + (tx - 50) + ' 204)"><g class="pa-swing"><path d="M 0 0 V 22" stroke="#8a5a44" stroke-width="1.6"/><circle cx="0" cy="30" r="8.5" fill="#d8413a"/><circle cx="-2.5" cy="27" r="2.2" fill="#fff" opacity=".7"/></g></g>';
      out += gift(548, 44, 34, "#d8413a", "#fffaf2") + gift(520, 30, 22, "#7fd4ca", "#f28c38");
      // The crew, each in a Santa hat.
      out += put(64, G, 1.12, cat("blackie", "loaf", { closed: true }) + santaHat(-18, 40)) + zzz(52, G - 96, 0.5) + (n ? label(64, "Blackie") : "");
      out += put(164, G, 1.02, cat("josie", "sit", { delay: 2 }) + santaHat()) + (n ? label(164, "Josie") : "");
      out += put(262, G, 1.12, dog("sit", {}) + santaHat(0, -23, 1.12), "pa-bob") + (n ? label(262, "Olive") : "");
      out += put(356, G, 1.12, cat("demi", "sit", { delay: 1 }) + santaHat(), "pa-hop", 0.4) + (n ? label(356, "Demi") : "");
      out += put(468, G, 1.12, cat("mousse", "sit", { delay: 3 }) + santaHat()) + (n ? label(468, "Mousse") : "");
      return out;
    } }
  ];

  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

  function svg(settings) {
    // Around Christmas the daily pick leans festive: every other day from Dec 15, and always on the 24th and 25th.
    var now = new Date(), day = now.getDate(), festive = now.getMonth() === 11 && (day === 24 || day === 25 || (day >= 15 && day <= 26 && day % 2 === 0));
    var pick = settings.scene || (festive ? "christmas" : "");
    var scene = SCENES.filter(function (s) { return s.id === pick; })[0] || SCENES[today() % SCENES.length];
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
