/* The things and the people in the film. Each one is drawn from a few numbers, so it can move. */
var Cast = (function () {
  'use strict';
  var P = Pen, C = Pen.C, mix = Pen.mix, hash = Pen.hash, clamp = Pen.clamp;
  var c, time;
  function begin(context, t) { c = context; time = t; }

  function logo(x, y, s) {
    P.at(x, y, s, function () {
      c.save(); c.beginPath(); c.roundRect(-32, -32, 64, 64, 14); c.clip(); c.translate(-32, -32);
      c.fillStyle = '#23614A'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#F2B90F'; c.beginPath(); c.arc(41, 24, 14, 0, 7); c.fill();
      var b = new Path2D('M-2 66V38a9 9 0 0 1 17-3 9 9 0 0 1 17 0 9 9 0 0 1 17 0 9 9 0 0 1 17 3v28z'); c.fillStyle = '#A9D3B0'; c.fill(b); c.strokeStyle = '#23614A'; c.lineWidth = 3; c.stroke(b); c.restore();
    });
  }

  var art = {};   // the two MSKWEB logos, put here by make.js
  /*
    A coin with two faces. "turn" is in half turns: 0 shows High Hedge Check, 1 shows MSKWEB, 2 the first again.
    round: MSKWEB's round drawing. Otherwise the gold tile
  */
  function coin(x, y, s, turn, round) {
    var a = turn * Math.PI, wide = Math.cos(a), back = Math.abs(Math.round(turn)) % 2 === 1, thick = Math.sin(a) * 9, show = Math.max(0.02, Math.abs(wide));
    function shape(r) { c.beginPath(); if (round) c.arc(0, 0, r, 0, 7); else c.roundRect(-r, -r, r * 2, r * 2, r * 0.44); }
    P.at(x, y, s, function () {
      // The rim, seen while it turns
      for (var i = 0; i <= 6; i++) P.at(thick * (i / 6 - 0.5), 0, [show, 1], function () { shape(33.5); c.fillStyle = i === 6 ? C.ink : '#B98A1E'; c.fill(); });
      P.at(thick / 2, 0, [show, 1], function () {
        c.save(); shape(32); c.clip();
        if (back && (round ? art.round : art.tile)) c.drawImage(round ? art.round : art.tile, -32, -32, 64, 64);
        else { if (round) { c.fillStyle = '#23614A'; c.fillRect(-32, -32, 64, 64); logo(0, 0, 1.12); } else logo(0, 0, 1); }
        // Light runs across as it settles
        var glint = (turn % 1 + 1) % 1; if (glint > 0.5) { c.globalAlpha *= (1 - glint) * 1.6; c.fillStyle = '#FFFFFF'; c.beginPath(); var g = P.mix(-60, 70, (glint - 0.5) * 2); c.moveTo(g, -40); c.lineTo(g + 22, -40); c.lineTo(g - 8, 40); c.lineTo(g - 30, 40); c.fill(); }
        c.restore();
      });
    });
  }

  function sky(high, low, to) {
    var g = c.createLinearGradient(0, 0, 0, to || 1080);
    g.addColorStop(0, high); g.addColorStop(1, low);
    c.fillStyle = g; c.fillRect(-900, -900, 3800, 2900);
  }
  function lawn(y, o) {
    o = o || {};
    var g = c.createLinearGradient(0, y, 0, y + 420);
    g.addColorStop(0, o.near || C.lawn); g.addColorStop(1, o.far || C.lawnDark);
    c.fillStyle = g; c.fillRect(-900, y, 3800, 1600);
    P.ink([[-900, y + 3], [100, y - 3], [900, y + 3], [1700, y - 2], [2900, y + 3]], { round: true, w: 6, shake: 0.8, part: o.part });
    for (var i = 0; i < 46; i++) {
      var x = -700 + i * 73 + hash(i) * 40, up = (hash(i + 9) * 14 + 12) * (o.grass === undefined ? 1 : o.grass), lean = Math.sin(time * 1.6 + i) * 2.5;
      P.ink([[x - 6, y - up + 2], [x, y + 2], [x + 6 + lean, y - up - 4]], { w: 3.5, seed: i, shake: 0.6 });
    }
  }
  function hills(y, colour, seed, move) {
    var points = [[-900, y + 600]];
    for (var i = 0; i < 14; i++) points.push([-900 + i * 280 + (move || 0), y - hash(i + seed) * 130]);
    points.push([2900, y + 600]);
    P.ink(points, { round: true, close: true, fill: colour, off: 0, line: 0 });
  }
  function sun(x, y, r, o) {
    o = o || {};
    if (o.glow !== 0) {
      var g = c.createRadialGradient(x, y, r * 0.6, x, y, r * (o.wide || 5));
      g.addColorStop(0, 'rgba(255,214,92,' + 0.55 * (o.glow === undefined ? 1 : o.glow) + ')'); g.addColorStop(1, 'rgba(255,226,140,0)');
      c.fillStyle = g; c.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
    }
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2 + time * 0.25, near = r * 1.28, far = r * (1.55 + 0.1 * Math.sin(time * 3 + i * 2)) * (o.rays === undefined ? 1 : mix(0.8, 1, o.rays));
      if (o.rays !== 0) P.ink([[x + Math.cos(a) * near, y + Math.sin(a) * near], [x + Math.cos(a) * far, y + Math.sin(a) * far]], { w: 7, line: o.line || C.ink, seed: i });
    }
    P.disc(x, y, r, { fill: C.sun, w: 6, line: o.line });
  }
  function cloud(x, y, s, alpha) {
    c.save(); c.globalAlpha *= alpha === undefined ? 0.85 : alpha; c.fillStyle = '#FFFFFF'; c.translate(x, y); c.scale(s, s);
    var one = new Path2D(); one.arc(0, 0, 36, 0, 7); one.closePath(); one.moveTo(92, -20); one.arc(46, -20, 46, 0, 7); one.closePath(); one.moveTo(142, -6); one.arc(104, -6, 38, 0, 7); one.closePath(); one.rect(0, -8, 104, 44); one.roundRect(-36, -4, 178, 40, 20);
    c.fill(one, 'nonzero'); c.restore();
  }

  // 1 unit is 1/222 of the height to the ridge
  function house(x, base, s, o) {
    o = o || {};
    var lit = o.lit || 0, glass = lit ? P.blend(C.glass, '#FFE28A', lit) : C.glass;
    P.at(x, base, s, function () {
      var w = 5 / s, k = o.part;
      function b(a, up, wide, high, fill, seed) { P.box(a, -up, wide, high, { fill: fill, w: w, off: 3 / s * 1.4, seed: seed, part: k, fillPart: o.fillPart, line: o.line, shake: 1.2 / s, bow: 4 / s }); }
      b(128, 236, 26, 60, o.flat || C.brick, 1);
      b(0, 150, 190, 150, o.flat || C.wall, 2);
      P.ink([[-16, -146], [42, -222], [150, -222], [206, -146]], { close: true, fill: o.flat || C.brick, w: w, off: 4 / s, part: k, fillPart: o.fillPart, line: o.line, shake: 1.2 / s, bow: 4 / s, seed: 3 });
      [[22, 124], [118, 124], [22, 62]].forEach(function (q, i) {
        b(q[0], q[1], 50, 40, o.flat || glass, 4 + i);
        P.ink([[q[0] + 25, -q[1]], [q[0] + 25, -q[1] + 40]], { w: w * 0.7, part: k, line: o.line, shake: 0.8 / s });
      });
      b(122, 66, 38, 66, o.flat || C.blue, 8);
      if (!o.flat) P.disc(152, -32, 2.5, { fill: C.ink, w: 1, off: 0 });
      if (o.smoke !== 0 && !o.flat) for (var i = 0; i < 4; i++) {
        var age = (time * 0.35 + i / 4) % 1;
        c.save(); c.globalAlpha *= 0.5 * (1 - age); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(141 + Math.sin(age * 5 + i) * 9 + age * 26, -240 - age * 62, 7 + age * 13, 0, 7); c.fill(); c.restore();
      }
    });
  }

  /* A hedge. The bumps stay where they are while it grows, and new ones appear at the top */
  var BUMP = 58;
  function hedgePath(x, base, w, h, o, extra) {
    var seed = (o.seed || 1) * 50, sway = o.sway === undefined ? 1 : o.sway, b = o.bump || BUMP;
    function lean(up) { return Math.sin(time * 1.4 + up / 160 + seed) * up / 110 * sway; }
    function j(i) { return extra ? (hash(i + seed + Math.floor(time * 7) % 4 * 41) - 0.5) * extra : 0; }
    var up, i, sides = [];
    for (up = 0, i = 0; up < h - 1; up += b, i++) sides.push([up, Math.min(h, up + b), i]);
    c.beginPath(); c.moveTo(x + j(1), base);
    sides.forEach(function (s) {
      var part = (s[1] - s[0]) / b, out = b * (0.32 + hash(s[2] + seed) * 0.26) * part;
      c.quadraticCurveTo(x - out + lean((s[0] + s[1]) / 2) + j(s[2]), base - (s[0] + s[1]) / 2 + j(s[2] + 5), x + lean(s[1]) + j(s[2] + 9), base - s[1]);
    });
    var tops = Math.max(2, Math.round(w / b)), step = w / tops;
    for (i = 0; i < tops; i++) c.quadraticCurveTo(x + step * (i + 0.5) + lean(h) + j(i + 20), base - h - b * (0.55 + hash(i + seed + 70) * 0.35) * Math.min(1, h / b) + j(i + 24), x + step * (i + 1) + lean(h) + j(i + 28), base - h + j(i + 32) * 0.5);
    sides.reverse().forEach(function (s) {
      var part = (s[1] - s[0]) / b, out = b * (0.32 + hash(s[2] + seed + 30) * 0.26) * part;
      c.quadraticCurveTo(x + w + out + lean((s[0] + s[1]) / 2) + j(s[2] + 40), base - (s[0] + s[1]) / 2 + j(s[2] + 45), x + w + lean(s[0]) + j(s[2] + 49), base - s[0]);
    });
  }
  function strokes(x, base, w, h, gap, colour, wide, part) {
    c.strokeStyle = colour; c.lineWidth = wide; c.lineCap = 'round';
    var tall = h + 90, n = 0;
    for (var a = x - tall; a < x + w + 40; a += gap, n++) {
      var r = hash(n * 3.3), k = part === undefined ? 1 : clamp(part * 1.5 - r * 0.5);
      if (k <= 0) continue;
      c.beginPath(); c.moveTo(a + r * 8, base + 6);
      c.quadraticCurveTo(a + tall * k / 2 + 14 * r, base - tall * k / 2 + 10 * r, a + tall * k + r * 8, base - tall * k);
      c.stroke();
    }
  }
  // o: limit (height of the line), over (0 to 1: how red the part above it is), leaf, seed, sway
  function hedge(x, base, w, h, o) {
    o = o || {};
    if (h < 4) return;
    c.save(); c.translate(6, 6); hedgePath(x, base, w, h, o); c.fillStyle = o.leaf || C.leaf; c.fill(); c.restore();
    P.inside(function () { hedgePath(x, base, w, h, o); }, function () {
      if (o.strokes !== null) strokes(x, base, w, h, 30, o.strokes || C.dark, 6);
      if (o.over > 0) {
        c.beginPath(); c.rect(x - 200, base - h - 200, w + 400, h - o.limit + 200); c.clip();
        c.globalAlpha *= o.over; c.fillStyle = C.pink; c.fillRect(x - 200, base - h - 200, w + 400, h + 200);
        strokes(x, base, w, h, 26, C.red, 6, o.over);
      }
    });
    c.lineWidth = 6; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = o.line || C.ink; hedgePath(x, base, w, h, o, 3); c.stroke();
    if (o.over > 0) P.inside(function () { c.beginPath(); c.rect(x - 200, base - h - 200, w + 400, h - o.limit + 200); }, function () { c.globalAlpha *= o.over; c.strokeStyle = C.red; c.lineWidth = 7; hedgePath(x, base, w, h, o, 3); c.stroke(); });
  }

  function flower(x, base, s, o) {
    o = o || {};
    var life = o.life === undefined ? 1 : o.life, open = o.open === undefined ? 1 : o.open, bend = (1 - life) * 1.25 + Math.sin(time * 1.7 + x) * 0.05;
    P.at(x, base, s, function () {
      var top = [Math.sin(bend) * 58, -Math.cos(bend * 0.8) * 70 * open];
      P.ink([[0, 0], [Math.sin(bend * 0.3) * 14, -38 * open], top], { round: true, line: C.dark, w: 6, seed: x });
      P.ink([[0, -14 * open], [16, -26 * open], [26, -20 * open], [10, -10 * open]], { round: true, close: true, fill: C.leaf, line: C.dark, w: 3.5, off: 0 });
      P.at(top[0], top[1], open, function () {
        for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; P.disc(Math.cos(a) * 13, Math.sin(a) * 13, 9.5, { fill: P.blend(o.colour || C.brick, '#A9A294', 1 - life), w: 3, off: 0, seed: i }); }
        P.disc(0, 0, 9, { fill: P.blend(C.sun, '#B7AC8C', 1 - life), w: 3, off: 0 });
      }, bend);
    });
  }

  /*
    A person, about 142 units tall. Arms: [shoulder angle, elbow angle], 0 hangs straight down, positive is outwards.
    o: jumper, hair, look (-1 left, 1 right), glum, talk, left, right, lean, half (behind a hedge), cup, up (eyes)
  */
  function person(x, base, s, o) {
    var f = o.look === undefined ? 1 : o.look, bob = Math.sin(time * 2.2 + x) * 0.9, talk = o.talk ? (Math.sin(time * 17 + x) * 0.5 + 0.5) * o.talk : 0;
    P.at(x, base, s, function () {
      var w = 5 / s * 0.9, j = 1.1 / s;
      c.rotate(o.lean || 0);
      if (!o.half) [[-9, -11, -20], [9, 12, 21]].forEach(function (l, i) {
        var step = o.walk ? Math.sin(o.walk + i * Math.PI) * 15 : 0, lift = o.walk ? Math.max(0, Math.cos(o.walk + i * Math.PI)) * 8 : 0;
        P.ink([[l[0], -54], [l[1] + step, -3 - lift], [l[1] + step + 9 * (o.walk ? f : i ? 1 : -1), -2 - lift]], { line: C.ink, w: 13.5, shake: 0 });
        P.ink([[l[0], -54], [l[1] + step, -3 - lift], [l[1] + step + 9 * (o.walk ? f : i ? 1 : -1), -2 - lift]], { line: C.denim, w: 9.5, shake: 0 });
      });
      P.ink([[-19, -48], [-17, -90 + bob], [-9, -105 + bob], [9, -105 + bob], [17, -90 + bob], [19, -48]], { round: false, close: true, fill: o.jumper, w: w, off: 2, shake: j, bow: 3 });
      if (o.jumper === C.sun) logo(f * 2.5, -79 + bob, 0.27);
      function arm(side, pose) {
        var a = pose[0], b = pose[0] + pose[1], sx = 15 * side, sy = -93 + bob, ex = sx + Math.sin(a) * 25 * side, ey = sy + Math.cos(a) * 25, hx = ex + Math.sin(b) * 23 * side, hy = ey + Math.cos(b) * 23;
        P.ink([[sx, sy], [ex, ey], [hx, hy]], { w: 14, shake: 0 });
        P.ink([[sx, sy], [ex, ey], [hx, hy]], { w: 9, line: o.jumper, shake: 0 });
        P.disc(hx, hy, 5.4, { fill: C.skin, w: w * 0.75, off: 0, shake: j * 0.6 });
        return [hx, hy];
      }
      var left = arm(-1, o.left || [0.25, -0.1]), right = arm(1, o.right || [0.25, -0.1]);
      P.at(0, -124 + bob * 1.4, 1, function () {
        P.disc(0, 0, 17, { fill: o.skin || C.skin, w: w, off: 1.5, shake: j });
        P.ink(o.curly ? [[-19, 4], [-22, -10], [-12, -23], [2, -25], [16, -21], [21, -8], [18, 1], [8, -9], [-8, -10]] : [[-18, 1], [-20, -13], [-8, -22], [9, -22], [20, -12], [18, -1], [7, -9], [-9, -8]], { round: true, close: true, fill: o.hair, w: w * 0.9, off: 0, shake: j });
        var shut = (time * 0.9 + x * 0.013) % 3.4 < 0.13, ex = 7 * f, up = (o.up || 0) * -3;
        [-4.5, 4.5].forEach(function (dx) {
          if (shut) P.ink([[ex + dx - 2.4, up], [ex + dx + 2.4, up]], { w: 1.8, shake: 0 });
          else { c.fillStyle = C.ink; c.beginPath(); c.arc(ex + dx, 1 + up, 2.1, 0, 7); c.fill(); }
        });
        var glum = o.glum || 0;
        if (glum > 0.4) [-1, 1].forEach(function (k) { P.ink([[ex + k * 7.4, -5.6 + up], [ex + k * 2.4, -7.4 + up - glum]], { w: 1.8, shake: 0 }); });
        if (talk > 0.12) { c.fillStyle = C.red; c.strokeStyle = C.ink; c.lineWidth = 1.6; c.beginPath(); c.ellipse(ex, 9, 3.8, 1 + talk * 3.8, 0, 0, 7); c.fill(); c.stroke(); }
        else P.ink([[ex - 5, 9 + glum * 1.5], [ex, mix(12, 6.6, glum)], [ex + 5, 9 + glum * 1.5]], { round: true, w: 2.1, shake: 0 });
      }, (o.nod || 0));
      if (o.can) P.at(left[0] - 6, left[1] + 8, 1, function () {
        P.ink([[-14, -8], [14, -8], [17, 16], [-17, 16]], { close: true, fill: C.main, w: w, off: 1, shake: j, bow: 1 });
        logo(0, 4, 0.25);
        P.ink([[-10, -8], [-6, -20], [8, -20], [12, -8]], { round: true, w: w, shake: j });
        P.ink([[-15, 10], [-34, -8], [-42, -12]], { w: w * 1.5, shake: j }); P.ink([[-46, -5], [-38, -19]], { w: w * 1.3, shake: j });
        for (var i = 0; i < 7; i++) { var age = (time * 1.5 + i / 7) % 1; c.save(); c.globalAlpha *= (1 - age) * Math.min(1, o.can * 2); c.fillStyle = C.blue; c.beginPath(); c.ellipse(-46 - age * 20 - i % 3 * 4, -8 + age * age * 62 + i % 2 * 3, 1.8, 3.2, 0.3, 0, 7); c.fill(); c.restore(); }
      }, -0.25 * o.can);
      if (o.cup) {
        var h = o.cup === 'left' ? left : right;
        P.at(h[0] + (o.cup === 'left' ? -4 : 4), h[1] - 12, 1, function () {
          P.box(-8, -8, 16, 17, { fill: C.paper, w: w * 0.8, off: 0, shake: j * 0.6, bow: 1 });
          logo(0, 1, 0.17);
          P.ink([[8, -4], [14, -3], [13, 4], [8, 5]], { round: true, w: w * 0.8, shake: j * 0.5 });
          for (var i = 0; i < 2; i++) { var age = (time * 0.5 + i * 0.5) % 1; c.save(); c.globalAlpha *= (1 - age) * 0.6; P.ink([[-3 + i * 6, -13 - age * 14], [-5 + i * 6, -18 - age * 14], [-2 + i * 6, -23 - age * 14]], { round: true, w: 1.8, line: C.quiet, shake: 0.4 }); c.restore(); }
        });
      }
    });
  }

  function bubble(x, y, w, h, tail, k, draw) {
    if (k <= 0) return;
    P.at(x + tail[0], y + tail[1], k, function () {
      c.translate(-tail[0], -tail[1]);
      var l = -w / 2, r = w / 2, t = -h / 2, b = h / 2, tx = Math.max(l + 50, Math.min(r - 70, tail[0] * 0.6));
      P.ink([[l + 26, t], [r - 26, t], [r, t + 26], [r, b - 26], [r - 26, b], [tx + 44, b], [tail[0], tail[1]], [tx, b], [l + 26, b], [l, b - 26], [l, t + 26]], { close: true, fill: C.paper, w: 5.5, bow: 4, off: 6, shake: 1 });
      draw();
    });
  }

  // An arrow with a head at each end, for measuring
  function measure(x1, y1, x2, y2, k, o) {
    o = o || {};
    if (k <= 0) return;
    var ex = mix(x1, x2, k), ey = mix(y1, y2, k), a = Math.atan2(y2 - y1, x2 - x1), s = 18;
    P.ink([[x1, y1], [ex, ey]], { w: o.w || 5.5, line: o.line });
    [[x1, y1, a], [ex, ey, a + Math.PI]].forEach(function (e) {
      P.ink([[e[0] + Math.cos(e[2] - 0.6) * s, e[1] + Math.sin(e[2] - 0.6) * s], [e[0], e[1]], [e[0] + Math.cos(e[2] + 0.6) * s, e[1] + Math.sin(e[2] + 0.6) * s]], { w: o.w || 5.5, line: o.line });
    });
  }
  function label(text, x, y, size, k, fill, colour) {
    if (k <= 0) return;
    var w = P.widthOf(text, size) + size * 1.1;
    P.at(x, y, k, function () { P.sheet(-w / 2, -size * 0.82, w, size * 1.64, size * 0.82, fill || C.main); P.words(text, 0, size * 0.35, size, { fill: colour || '#FFFFFF' }); });
  }

  function compass(x, y, r, k, turn, o) {
    if (k <= 0) return;
    o = o || {};
    P.at(x, y, k, function () {
      P.disc(0, 0, r, { fill: o.face || '#FFFFFF', w: 7, off: 7 });
      for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, d = i % 6 ? i % 3 ? 0.93 : 0.9 : 0.84; P.ink([[Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96], [Math.cos(a) * r * d, Math.sin(a) * r * d]], { w: i % 6 ? 3 : 6, shake: 0.5 }); }
      [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(function (q) { P.words(q[0], q[1] * r * 0.68, q[2] * r * 0.68 + r * 0.075, r * 0.21, { fill: o.pick === q[0] ? C.main : C.ink }); });
      if (r > 200) { P.words('High Hedge Check', 0, -r * 0.4, r * 0.085, { fill: C.main }); P.words('MSKWEB.ORG', 0, r * 0.46, r * 0.085, { fill: C.navy }); }
      P.at(0, 0, 1, function () {
        P.ink([[0, -r * 0.5], [r * 0.11, 0], [-r * 0.11, 0]], { close: true, fill: C.main, w: 5, off: 2 });
        P.ink([[0, r * 0.42], [r * 0.09, 0], [-r * 0.09, 0]], { close: true, fill: '#FFFFFF', w: 5, off: 2 });
        P.disc(0, 0, r * 0.07, { fill: C.sun, w: 5, off: 0 });
      }, turn);
    });
  }

  // Leaves in the air. "wind" is how fast they cross
  function leaves(from, long, n, o) {
    o = o || {};
    for (var i = 0; i < n; i++) {
      var start = from + hash(i + 3) * long * 0.45, k = (time - start) / (long * (0.45 + hash(i + 8) * 0.4));
      if (k <= 0 || k >= 1) continue;
      var x = (o.x === undefined ? -100 : o.x) + (o.dx === undefined ? 2200 : o.dx) * k + Math.sin(k * 9 + i) * 60, y = (o.y === undefined ? hash(i + 1) * 900 : o.y + (hash(i + 1) - 0.5) * (o.spread || 200)) + Math.sin(k * 7 + i * 2) * 70 + (o.dy || 160) * k;
      P.at(x, y, (0.6 + hash(i + 5) * 0.9) * (o.size || 1), function () {
        P.ink([[-22, 0], [-6, -12], [22, 0], [-6, 12]], { round: true, close: true, fill: hash(i) > 0.5 ? C.leaf : C.dark, w: 3.5, off: 0, seed: i });
        P.ink([[-20, 0], [14, 0]], { w: 2.5 });
      }, time * (2 + hash(i + 6) * 4) + i);
    }
  }

  // The cat and the bird from the site's footer. Their feet are at 0
  var catBody = new Path2D('M113 101C104 72 122 54 150 54 178 54 195 73 187 101z'), catHead = new Path2D('M126 42C124 35 126 20 126 9 133 11 140 17 143 20Q150 18 157 20C160 17 167 11 174 9 174 20 176 35 174 42 173 57 162 63 150 63 138 63 127 57 126 42z');
  function cat(x, base, s, o) {
    o = o || {};
    P.at(x, base, s, function () {
      c.translate(-150, -101);
      var wag = Math.sin(time * 2.1) * 0.13;
      P.at(186, 94, 1, function () { P.ink([[-4, -1], [20, 6], [22, 30], [16, 48], [33, 55]], { round: true, w: 11.5, shake: 0.4 }); }, wag);
      c.fillStyle = C.ink; c.fill(catBody);
      c.fillStyle = '#fff'; c.fill(new Path2D('M139 67Q150 60 161 67 163 87 150 93 137 87 139 67z'));
      [137, 163].forEach(function (px) { P.ink([[px - 9, 101], [px - 8, 92], [px + 8, 92], [px + 9, 101]], { round: false, close: true, fill: '#fff', w: 2.6, off: 0, shake: 0.4, bow: -2 }); });
      P.at(150, 60, 1, function () {
        c.translate(-150, -60); c.fillStyle = C.ink; c.fill(catHead);
        c.fillStyle = C.pink; c.fill(new Path2D('M130 24q0-6 0-9 4 2 7 6zM170 24q0-6 0-9-4 2-7 6zM147 47h6l-3 4z'));
        var shut = time % 3.7 < 0.15;
        [139.5, 160.5].forEach(function (ex) {
          c.fillStyle = C.sun; c.beginPath(); c.ellipse(ex, 38, 6, shut ? 0.7 : 6.5, 0, 0, 7); c.fill();
          if (!shut) { c.fillStyle = C.ink; c.beginPath(); c.ellipse(ex + (o.look || 0) * 2.4, 38 + (o.up || 0) * -2, 2.2, 4.6, 0, 0, 7); c.fill(); }
        });
        P.ink([[133, 62], [150, 68], [167, 62]], { round: true, line: C.leaf, w: 5, shake: 0.3 });
        c.fillStyle = C.sun; c.beginPath(); c.arc(150, 69, 3.6, 0, 7); c.fill();
        [[125, 47, 112, 44], [126, 52, 113, 54], [175, 47, 188, 44], [174, 52, 187, 54]].forEach(function (q) { P.ink([[q[0], q[1]], [q[2], q[3]]], { w: 1.7, shake: 0.4 }); });
      }, (o.tilt || 0) + Math.sin(time * 0.9) * 0.025);
    });
  }
  function bird(x, base, s, fly) {
    P.at(x, base, [s, Math.abs(s)], function () {
      c.translate(-30, -18);
      if (!fly) P.ink([[30, 10], [30, 18]], { w: 2.2, shake: 0.2 }), P.ink([[37, 10], [37, 18]], { w: 2.2, shake: 0.2 });
      var body = new Path2D('M0 0l16 4q3-13 15-13 3-9 11-8 8 2 7 10l0 3q-2 16-18 16-14 0-18-9z');
      c.lineWidth = 2.4; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.fillStyle = C.brick; c.fill(body); c.stroke(body);
      P.ink([[49, -8], [59, -5], [49, -1]], { close: true, fill: C.sun, w: 1.8, off: 0, shake: 0.2, bow: 0 });
      c.fillStyle = C.ink; c.beginPath(); c.arc(42, -10, 2, 0, 7); c.fill();
      if (fly) P.at(29, 1, [1, Math.sin(time * 34)], function () { P.ink([[-8, 0], [-15, -26], [6, -20], [8, 0]], { round: true, close: true, fill: '#A84A2C', w: 2.4, off: 0, shake: 0.3 }); });
      else P.ink([[12, 2], [22, -6], [34, -4], [24, 8], [14, 7]], { round: true, close: true, fill: '#A84A2C', w: 2, off: 0, shake: 0.3 });
    });
  }
  function fence(y, h, o) {
    o = o || {};
    [0.3, 0.68].forEach(function (k, i) { P.box(-900, y + h * k, 3800, h * 0.13, { fill: C.paper, w: 5, off: 0, seed: i, bow: 0 }); });
    for (var i = 0; i < 44; i++) {
      var x = -860 + i * 84, up = y + hash(i) * 12, k = o.from === undefined ? 1 : P.go(o.from + Math.abs(i - 22) * 0.02, 0.5, 'back');
      P.ink([[x, y + h + 10], [x + 1, up + 28 + (1 - k) * h], [x + 27, up + (1 - k) * h], [x + 54, up + 28 + (1 - k) * h], [x + 53, y + h + 10]], { fill: C.paper, w: 5, off: 0, seed: i, bow: 3 });
    }
  }
  function shade(points, alpha) {
    c.save(); c.globalAlpha *= clamp(alpha); c.fillStyle = 'rgba(20,48,58,.34)'; c.filter = 'blur(6px)';
    c.beginPath(); points.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); c.restore();
  }

  return { art: art, coin: coin, logo: logo, begin: begin, sky: sky, lawn: lawn, hills: hills, sun: sun, cloud: cloud, house: house, hedge: hedge, hedgePath: hedgePath, flower: flower, person: person, bubble: bubble, measure: measure, label: label, compass: compass, leaves: leaves, cat: cat, bird: bird, fence: fence, shade: shade };
})();
