/* The film itself: ten scenes, and the changes between them. Film.draw(canvas context, seconds) draws one moment. */
var Film = (function () {
  'use strict';
  var P = Pen, A = Cast, C = Pen.C, go = Pen.go, mix = Pen.mix, clamp = Pen.clamp, hash = Pen.hash, ease = Pen.ease;
  var c, t, L, M, cuts, end, grain;

  function setup(film) { L = film.L; M = film.M; cuts = film.cuts; end = film.end; }
  function during(from, to) { return t >= from && t < to; }
  function drift(k) { return [Math.sin(t * 0.5) * 6 * (k || 1), Math.cos(t * 0.42) * 4 * (k || 1)]; }
  function fade(alpha, draw) { if (alpha <= 0) return; c.save(); c.globalAlpha *= clamp(alpha); draw(); c.restore(); }

  /* 1. A garden in the sun. The hedge grows in three jumps, and the sun goes */
  function garden() {
    var g = M.grow, h = 235 + 215 * go(g[0], 0.9, 'spring') + 290 * go(g[1], 0.9, 'spring') + 330 * go(g[2], 1, 'spring');
    var dim = clamp((h - 430) / 420), rise = go(0.1, 2.6, 'out'), wide = go(g[0], 0.9), wider = go(g[1] - 0.1, 1.2), widest = go(g[2] - 0.1, 1.4), d = drift();
    var zoom = mix(1.42, 1.18, go(0, 3.2)) - 0.12 * wide - 0.1 * wider - 0.13 * widest;
    A.sky(P.blend(P.blend('#FFE3B0', C.skyHigh, rise), '#7F9AA6', dim), P.blend(P.blend('#FFF1D2', C.skyLow, rise), '#B7C6C6', dim));
    P.camera(mix(900, 860, wide) + d[0], mix(600, 640, rise) - 60 * wide - 70 * wider - 60 * widest + d[1], zoom, function () {
      A.sun(1330, mix(1000, 300, rise), 82, { glow: 1.2 * (1 - dim * 0.85), wide: 6 });
      A.cloud(260 + t * 12, 150, 1.5, 0.85 - dim * 0.35); A.cloud(780 + t * 8, 250, 1, 0.8 - dim * 0.35); A.cloud(1720 + t * 9, 120, 1.3, 0.8 - dim * 0.35);
      A.hills(720, P.blend('#C9E0B0', '#93AC9A', dim), 3); A.hills(790, P.blend('#B5D594', '#7F9F86', dim), 9);
      A.lawn(840, { near: P.blend(C.lawn, '#A5BF98', dim), far: P.blend(C.lawnDark, '#86A583', dim) });
      if (t < 6) for (var i = 0; i < 3; i++) { var bx = -300 + (t + 0.6) * 330 - i * 110; A.bird(bx, 260 + i * 46 + Math.sin(t * 3 + i) * 18, 0.95, true); }
      A.house(130, 846, 2.05, { lit: dim });
      A.hedge(1120, 846, 350, h, { seed: 2, sway: 1 + 3 * (go(g[0], 0.2) - go(g[0] + 0.2, 1) + go(g[1], 0.2) - go(g[1] + 0.2, 1)) });
      var reach = h * 1.12, low = clamp((h - 235) / 300) * 0.75 + 0.25;
      A.shade([[1125, 850], [1480, 850], [1470 - reach * 0.4, 990], [1100 - reach, 990], [1125 - reach, 850]], low);
      [620, 700, 905, 985, 1060].forEach(function (x, i) {
        var covered = clamp((1125 - reach + 160 - x) / -160);
        A.flower(x, 890 + (i % 2) * 46, 1.15, { open: go(0.7 + i * 0.16, 0.8, 'back'), life: 1 - covered * clamp((h - 300) / 300), colour: ['#C8603F', '#4C86B8', '#C8603F', '#F6C9BD', '#4C86B8'][i] });
      });
      var sad = go(g[1], 0.6);
      A.person(800, 928, 1.95, { can: 1 - sad > 0.02 ? 1 - sad : 0, jumper: C.sun, hair: C.brown, look: 1, glum: sad, up: go(g[0], 0.5), nod: -0.12 * go(g[0], 0.5) - 0.08 * wider,
        left: [mix(0.9 + Math.sin(t * 3) * 0.1 * (1 - sad), 0.55, sad), mix(0.7, -1.5, sad)], right: [mix(0.5, 1.9, go(g[2], 0.6)), mix(0.2, 1.5, go(g[2], 0.6))] });
      g.forEach(function (at, i) { A.leaves(at, 1.7, 14, { x: 1280, y: 700 - i * 200, dx: i % 2 ? 520 : -620, dy: 260, spread: 420 }); });
    });
    fade(dim * 0.32, function () { c.fillStyle = '#23404B'; c.fillRect(0, 0, 1920, 1080); });
  }

  /* 2. Two neighbours argue. Then a tape measure settles it */
  function argue() {
    var tape = go(M.tape, 0.75, 'back'), calm = go(M.tape - 0.1, 0.35), d = drift(), h = 400;
    A.sky(C.skyHigh, C.skyLow);
    P.camera(960 + d[0], 540 + d[1] - 14 * tape, mix(1.03, 1.1, go(cuts[0], 5, 'line')) + 0.05 * tape, function () {
      A.sun(1600, 250, 66, { glow: 0.8 }); A.cloud(210 + t * 6, 330, 1.2); A.cloud(1290 + t * 6, 420, 0.9);
      A.hills(770, '#C9E0B0', 5); A.lawn(880);
      A.hedge(840, 886, 240, h, { seed: 4 });
      var loud = 1 - calm;
      A.person(480, 950, 2.6, { jumper: C.sun, hair: C.brown, look: 1, glum: loud, talk: during(M.say1, M.say1 + 0.9) || during(M.say3 - 0.1, M.tape) ? 1 : 0, up: 2 * tape, lean: 0.05 * loud * Math.sin(t * 7), left: [0.5, -1.4], right: [mix(0.25, 1.35 + 0.25 * Math.sin(t * 9), loud * go(M.say1 - 0.2, 0.3)), mix(-0.1, 0.7, loud)] });
      A.person(1440, 950, 2.6, { jumper: C.blue, hair: C.grey, look: -1, glum: loud * 0.9, talk: during(M.say2, M.tape) ? 1 : 0, up: 2 * tape, lean: -0.05 * loud * Math.sin(t * 6), right: [0.5, -1.4], left: [mix(0.25, 1.3 + 0.25 * Math.sin(t * 8 + 1), loud * go(M.say2 - 0.2, 0.3)), mix(-0.1, 0.8, loud)] });
      if (tape > 0) {
        var tall = 560 * tape;
        P.box(1104, 890 - tall, 98, tall, { fill: C.sun, w: 5, off: 5, bow: 1 });
        P.inside(function () { c.beginPath(); c.rect(1104, 890 - tall, 98, tall); }, function () { P.words('High Hedge Check', 1192, 850, 30, { align: 'left', turn: -Math.PI / 2, fill: C.main }); P.words('MSKWEB.ORG', 1192, 566, 30, { align: 'left', turn: -Math.PI / 2, fill: C.navy }); });
        for (var i = 1; i < 28; i++) if (i * 20 < tall - 6) P.ink([[1104, 890 - i * 20], [1104 + (i % 4 ? 16 : 30), 890 - i * 20]], { w: 3.6, shake: 0.4 });
        for (i = 1; i < 7; i++) if (i * 80 < tall - 24) P.words(String(i), 1149, 890 - i * 80 + 10, 28);
        P.box(1090, 872, 126, 38, { fill: C.main, w: 5, off: 3, bow: 1 });
        P.ink([[800, 890 - h - 32], [1104, 890 - h - 32]], { dash: [18, 14], w: 6, part: undefined, fillPart: 1 });
      }
      A.bubble(400, 380, 330, 128, [40, 190], go(M.say1, 0.35, 'back') * (1 - go(M.tape - 0.15, 0.25)), function () { P.words('Too tall!', 0, 20, 62); });
      A.bubble(1500, 380, 330, 128, [-60, 190], go(M.say2, 0.35, 'back') * (1 - go(M.tape - 0.08, 0.25)), function () { P.words('It’s fine!', 0, 20, 62); });
      A.bubble(690, 300, 190, 104, [-100, 210], go(M.say3, 0.3, 'back') * (1 - go(M.tape - 0.12, 0.25)), function () { P.ink([[-62, 6], [-44, -18], [-30, 14], [-12, -18], [4, 16], [20, -16], [38, 14], [60, -8]], { round: true, w: 7, line: C.red, shake: 4 }); });
    });
    var out = go(M.tape - 0.2, 0.3);
    fade(1 - out, function () { P.pop('How tall is too tall?', 960, 178 - out * 40, 112, M.title); });
  }

  /* 3. Three laws along a growing stem */
  function sign(x, k, year, place, law, colour) {
    if (k <= 0) return;
    P.at(x, 900, [1, 1], function () {
      P.box(-16, -330 * Math.min(1, k), 32, 330 * Math.min(1, k), { fill: C.brown, w: 5, off: 4 });
      P.at(0, -310, [k, k], function () {
        P.box(-330, -360, 660, 360, { fill: C.paper, w: 6, off: 9, bow: 7 });
        P.sheet(-300, -332, 600, 14, 7, colour);
        P.words(year, 0, -178, 158, { fill: colour });
        P.words(place, 0, -98, 52);
        P.words(law, 0, -44, 33, { weight: 500, fill: C.quiet, space: 0 });
      }, (1 - Math.min(1, k)) * -0.25 + Math.sin(t * 1.1 + x) * 0.006);
    });
  }
  function laws() {
    var x = mix(700, 1000, go(cuts[1], 3.4, 'line')) + 1080 * go(M.ni - 0.75, 1.15) + 640 * go(M.scot - 0.65, 1.1), d = drift();
    A.sky(C.skyHigh, '#F3F8F2');
    fade(0.9, function () { P.at(-x * 0.12, 0, 1, function () { A.cloud(500, 170, 1.6); A.cloud(1250, 270, 1.1); A.cloud(2050, 150, 1.4); }); });
    P.at(-x * 0.3 + 300, 0, 1, function () { c.save(); c.scale(1.4, 1); A.hills(800, '#CFE4B8', 2); c.restore(); });
    P.camera(x + d[0], 540 + d[1], 1, function () {
      c.save(); c.translate(x - 960, 0); A.lawn(896, { grass: 0 }); c.restore();
      for (var i = 0; i < 60; i++) { var gx = 60 + i * 60 + hash(i) * 30; if (Math.abs(gx - x) < 1050) P.ink([[gx - 6, 884], [gx, 900], [gx + 6, 880 + hash(i) * 8]], { w: 3.5, seed: i, shake: 0.6 }); }
      var part = 0.42 * go(cuts[1], M.law - cuts[1] + 0.5) + 0.33 * go(M.ni - 0.7, 1.1) + 0.25 * go(M.scot - 0.6, 1.1), stem = [];
      for (i = 0; i <= 40; i++) stem.push([20 + i * 82, 836 + Math.sin(i * 0.62) * 24]);
      var shown = stem.slice(0, Math.max(2, Math.ceil(part * 41)));
      P.ink(shown, { round: true, line: C.ink, w: 19, shake: 0.6 }); P.ink(shown, { round: true, line: C.dark, w: 11, shake: 0.6 });
      stem.forEach(function (q, i) {
        var k = clamp((part * 41 - i - 0.5) / 2.2); if (k <= 0 || i % 2) return;
        P.at(q[0], q[1], ease.back(k), function () { P.ink([[0, 0], [20, -34], [66, -46], [46, -8]], { round: true, close: true, fill: i % 4 ? C.leaf : '#8CC46F', w: 4.5, off: 3, seed: i }); }, (i % 4 ? 0.2 : 2.5) + Math.sin(t * 1.5 + i) * 0.08);
      });
      hall(1590, 896, go(M.council, 0.7, 'back'), 0.62);
      sign(1010, go(M.law, 0.7, 'back'), '2003', 'England and Wales', 'Anti-social Behaviour Act, Part 8', C.main);
      sign(2070, go(M.ni, 0.6, 'back'), '2011', 'Northern Ireland', 'High Hedges Act (Northern Ireland)', '#2F6E9E');
      sign(2810, go(M.scot, 0.6, 'back'), '2013', 'Scotland', 'High Hedges (Scotland) Act', '#B24A2B');
      var post = go(M.letter, 1.5);
      if (post > 0 && post < 1) P.at(mix(560, 1585, post), mix(760, 800, post) - Math.sin(post * Math.PI) * 610, mix(1, 0.55, post), function () { P.box(-62, -40, 124, 80, { fill: C.paper, w: 5, off: 5, bow: 1 }); P.ink([[-62, -40], [0, 10], [62, -40]], { w: 5 }); P.disc(0, 8, 11, { fill: C.red, w: 4, off: 0 }); }, Math.sin(post * 9) * 0.3);
      var speed = go(M.ni - 0.75, 0.2) - go(M.ni + 0.3, 0.2) + go(M.scot - 0.65, 0.2) - go(M.scot + 0.35, 0.2);
      A.person(x - 470 + 50 * go(cuts[1], 2), 968, 1.75, { jumper: C.sun, hair: C.brown, look: 1, up: 1 - speed, walk: speed > 0.05 ? x / 26 : 0, left: [0.3 + (speed > 0.05 ? Math.sin(x / 26) * 0.6 : 0), 0.3], right: speed > 0.05 ? [0.3 - Math.sin(x / 26) * 0.6, 0.3] : [1.9, 0.5] });
    });
  }

  /* 4. Light, measured: a chalk drawing at night, and then the guide */
  function chalk() {
    var chalkLine = '#DCEBDD', out = go(M.paper, 0.9), d = drift(0.7), up = go(cuts[2], 1.3);
    c.fillStyle = C.deep; c.fillRect(0, 0, 1920, 1080);
    var glow = c.createRadialGradient(960, 480, 100, 960, 480, 1100); glow.addColorStop(0, 'rgba(47,125,78,.55)'); glow.addColorStop(1, 'rgba(8,38,21,.5)'); c.fillStyle = glow; c.fillRect(0, 0, 1920, 1080);
    fade(0.13, function () { c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i < 40; i++) { var o = (t * 9) % 60; c.moveTo(i * 60 - o, 0); c.lineTo(i * 60 - o, 1080); c.moveTo(0, i * 60 - o); c.lineTo(1920, i * 60 - o); } c.stroke(); });
    P.camera(960 + 330 * out + d[0], 540 + d[1], mix(1.06, 0.98, out), function () {
      fade(1 - out * 0.45, function () {
        P.ink([[-400, 862], [900, 858], [2400, 862]], { line: chalkLine, w: 5, round: true, part: up });
        A.house(230, 860, 2.05, { flat: '#165C35', line: chalkLine, part: up, fillPart: up });
        A.hedge(1090, 860, 170, 455 * go(cuts[2] + 0.3, 0.9, 'back'), { leaf: '#1F7443', strokes: '#5FB27A', line: chalkLine, seed: 5, sway: 0.4 });
        var k = go(cuts[2] + 0.6, L.guide.long * 0.95, 'io'), a = mix(-1.02, -0.3, k), sx = 620 + Math.cos(a) * 1150, sy = 760 + Math.sin(a) * 780, show = go(cuts[2] + 0.7, 0.6);
        P.ink(Array.from({ length: 15 }, function (_, i) { var b = mix(-1.5, -0.12, i / 14); return [620 + Math.cos(b) * 1150, 760 + Math.sin(b) * 780]; }), { round: true, line: chalkLine, w: 3.5, dash: [4, 16], shake: 0.5 });
        fade(show, function () {
          for (var i = 0; i < 9; i++) {
            var ty = 575 + i * 31, tx = 622, edge = 1262, ye = sy + (ty - sy) * ((sx - edge) / (sx - tx)), stop = ye > 860 - 470;
            var ex = stop ? edge : tx, ey = stop ? ye : ty;
            P.ink([[sx, sy], [ex, ey]], { line: C.sun, w: 5, shake: 0.7, seed: i, dash: [26, 16], dashOffset: -t * 130 });
            if (stop) { P.ink([[edge - 180, sy + (ty - sy) * ((sx - edge + 180) / (sx - tx))], [tx, ty]], { line: '#7FA58B', w: 3, dash: [5, 17], shake: 0.4, seed: i }); P.disc(ex, ey, 8, { fill: '#F08A6B', line: 0, off: 0 }); }
            else P.disc(ex, ey, 9, { fill: C.sun, line: 0, off: 0 });
          }
          A.sun(sx, sy, 62, { glow: 1.1, line: chalkLine });
          var sweep = -Math.atan2(sy - 700, sx - 640);
          P.ink(Array.from({ length: 9 }, function (_, i) { var b = -sweep * i / 8; return [640 + Math.cos(b) * 190, 712 + Math.sin(b) * 190]; }), { round: true, line: chalkLine, w: 4 });
          P.words(Math.round(sweep * 180 / Math.PI) + '°', 640 + Math.cos(-sweep / 2) * 250, 722 + Math.sin(-sweep / 2) * 250, 44, { fill: chalkLine });
        });
      });
    });
    if (out > 0) {
      var y = mix(1500, 545, go(M.paper, 0.95, 'back'));
      P.at(1290, y, 1, function () {
        P.at(26, 22, 1, function () { P.soft(-330, -430, 660, 860, 10, '#E9EEE3'); }, 0.05);
        P.soft(-330, -430, 660, 860, 10, C.paper);
        P.ink([[-330, -430], [330, -430], [330, 430], [-330, 430]], { close: true, w: 6 });
        P.sheet(-274, -372, 130, 14, 7, C.main);
        [['Hedge height', -290], ['and light loss', -214]].forEach(function (q, i) { P.pop(q[0], -274, q[1], 78, M.paper + 0.45 + i * 0.25, { align: 'left', step: 0.018 }); });
        fade(go(M.paper + 1.2, 0.5), function () { P.words('Building Research Establishment', -274, -142, 35, { align: 'left', weight: 700, fill: C.main }); P.words('for the UK government', -274, -96, 32, { align: 'left', weight: 500, fill: C.quiet, space: 0 }); });
        var g = go(M.paper + 1.3, 1.3);
        P.ink([[-274, 232], [274, 232]], { w: 5, part: g });
        A.hedge(60, 232, 130, 210 * go(M.paper + 1.6, 0.7, 'back'), { seed: 7, sway: 0.3, bump: 42 });
        P.ink([[-250, 226], [260, -22]], { w: 5, line: '#E0A800', dash: [18, 13], part: undefined, dashOffset: -t * 50 });
        A.sun(236, -20, 30, { glow: 0.5 }); A.house(-262, 232, 0.72, { smoke: 0 });
        [288, 322, 356].forEach(function (yy, i) { P.sheet(-274, yy, (i === 2 ? 330 : 548) * go(M.paper + 1.7 + i * 0.15, 0.6), 12, 6, '#DDE4D8'); });
        var st = go(M.year, 0.28, 'in');
        if (st > 0) P.at(216, 340, mix(3, 1, st), function () { fade(st * 1.5, function () { P.sheet(-122, -62, 244, 124, 20, C.sun, C.ink, 6); P.words('2004', 0, 30, 88); }); }, -0.1);
      }, mix(0.3, -0.025, go(M.paper, 1)) + Math.sin(t * 0.8) * 0.004);
    }
  }

  /* From above: a bumpy hedge, a person, a roof */
  function hedgeTop(x, y, w, h) {
    var n = Math.max(1, Math.round(w / 52)), m = Math.max(1, Math.round(h / 52)), spots = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) spots.push([x + (i + 0.5) * w / n, y + (j + 0.5) * h / m, 40 + hash(i * 7 + j) * 7]);
    spots.forEach(function (s) { c.fillStyle = C.ink; c.beginPath(); c.arc(s[0] + 1, s[1] + 1, s[2] + 5, 0, 7); c.fill(); });
    spots.forEach(function (s) { c.fillStyle = C.leaf; c.beginPath(); c.arc(s[0], s[1], s[2], 0, 7); c.fill(); });
    spots.forEach(function (s, i) { P.ink([[s[0] - 14, s[1] + 12], [s[0] + 2, s[1] - 12]], { line: C.dark, w: 5, seed: i }); P.ink([[s[0] + 2, s[1] + 14], [s[0] + 16, s[1] - 6]], { line: C.dark, w: 5, seed: i + 9 }); });
  }
  function fromAbove(x, y, turn, s) {
    P.at(x, y, s || 1, function () { P.disc(0, 0, 38, { fill: C.sun, ry: 21, w: 5, off: 3 }); P.disc(0, -2, 19, { fill: C.brown, w: 5, off: 0 }); P.ink([[-7, -18], [0, -27], [7, -18]], { fill: C.skin, w: 3.5, off: 0 }); }, turn);
  }

  /* 5. The two things to find out: how long, and which way */
  function measure() {
    var over = go(M.flip, 0.8), d = drift(0.8);
    A.sky(C.skyHigh, C.skyLow);
    if (over < 1) (function () {
      P.camera(960 + d[0], 540 + d[1], mix(1.1, 1.02, go(cuts[3], 4, 'line')), function () {
        A.sun(930, 230, 66, { glow: 0.9 }); A.cloud(500 + t * 7, 210, 1.2); A.cloud(1180 + t * 7, 330, 0.9);
        A.hills(790, '#C9E0B0', 6); A.lawn(880);
        A.house(1390, 886, 2.35); A.hedge(120, 886, 230, 520, { seed: 3 });
        A.person(960, 940, 1.75, { jumper: C.sun, hair: C.brown, look: -1, left: [1.3, 0.3], right: [0.4, -1.2] });
        var k = go(M.ruler, 1.3);
        for (var i = 0; i <= 12; i++) if (i / 12 <= k && k > 0) P.ink([[372 + i * 84, 992], [372 + i * 84, i % 3 ? 1012 : 1024]], { w: 5, shake: 0.5 });
        A.measure(372, 992, 1380, 992, k, { w: 8 });
        A.label('garden length', 876, 1006, 48, go(M.ruler + 1, 0.4, 'back'));
        if (k > 0 && k < 1) A.leaves(M.ruler, 1.4, 5, { x: 372 + 1008 * k, y: 940, dx: 160, dy: 40, spread: 40, size: 0.6 });
      });
    })();
    if (over > 0) P.inside(function () { c.beginPath(); c.arc(960, mix(820, 540, over), 1240 * over, 0, 7); }, function () {
      c.fillStyle = '#CFE4B8'; c.fillRect(-100, -100, 2200, 1300);
      fade(0.5, function () { for (var i = 0; i < 70; i++) P.ink([[hash(i) * 1920, hash(i + 90) * 1080], [hash(i) * 1920 + 8, hash(i + 90) * 1080 - 16]], { line: C.dark, w: 4, seed: i }); });
      P.camera(960 + d[0], 540 + d[1], mix(1, 1.07, go(M.flip, 4, 'line')), function () {
        P.box(360, 200, 1060, 680, { fill: '#E6F2D2', w: 6, off: 8 });
        for (var i = 0; i < 5; i++) P.sheet(372 + i * 210, 208, 105, 664, 0, 'rgba(191,216,155,.45)');
        hedgeTop(250, 190, 100, 700);
        P.box(1430, 180, 330, 720, { fill: C.brick, w: 6, off: 9 }); P.ink([[1595, 180], [1595, 900]], { w: 6 });
        for (i = 0; i < 12; i++) { P.ink([[1444, 220 + i * 57], [1580, 220 + i * 57]], { w: 3, line: '#8F3E25', seed: i }); P.ink([[1610, 220 + i * 57], [1746, 220 + i * 57]], { w: 3, line: '#8F3E25', seed: i + 20 }); }
        var set = go(M.needle, 1.7, 'spring'), turn = mix(1.9, -Math.PI / 2, set) + (1 - go(M.needle, 0.4)) * Math.sin(t * 5) * 0.25;
        A.compass(960, 540, 250, go(M.flip + 0.35, 0.6, 'back'), turn, { pick: set > 0.8 ? 'W' : '' });
        fromAbove(960, 540, turn, 1.25);
        var see = go(M.needle + 0.7, 0.6);
        if (see > 0) { P.ink([[700, 540], [mix(700, 372, see), 540]], { w: 9, line: C.main, dash: [26, 18], dashOffset: -t * 60 }); A.label('west', 540, 470, 58, go(M.needle + 1, 0.4, 'back')); }
      });
    });
    if (over > 0 && over < 1) { c.lineWidth = 9; c.strokeStyle = C.ink; c.beginPath(); c.arc(960, mix(820, 540, over), 1240 * over, 0, 7); c.stroke(); }
  }

  /* 6. Why the direction matters */
  function south() {
    A.sky('#DCEBC8', '#EEF5E0');
    var k = go(cuts[4] + 0.5, L.south.to - cuts[4] - 0.4, 'line'), d = drift(0.6);
    P.camera(960 + d[0], 540 + d[1], mix(1.04, 1, go(cuts[4], 3)), function () {
      [[500, 'Hedge to the south', true, '0.25', M.small, C.red], [1420, 'Hedge to the north', false, '0.65', M.big, C.main]].forEach(function (q, n) {
        var x = q[0], show = go(cuts[4] + 0.15 + n * 0.18, 0.65, 'back'), a = mix(-0.95, 0.95, k), sx = x - Math.sin(a) * -400 * -1, sy = 700 + Math.cos(a) * 260;
        P.at(x, 420, show, function () {
          c.translate(-x, -420);
          P.box(x - 330, 190, 660, 460, { fill: '#D3E8B6', w: 6, off: 8 });
          for (var i = 0; i < 3; i++) P.sheet(x - 322 + i * 220, 198, 110, 444, 0, 'rgba(191,216,155,.6)');
          var hy = q[2] ? 566 : 190, lean = (x - sx) * 0.55, reach = mix(290, 400, Math.abs(a));
          c.save(); c.beginPath(); if (q[2]) c.rect(x - 330, 190, 660, 460); else c.rect(x - 400, 112, 800, 80); c.clip();
          A.shade([[x - 320, hy + 40], [x + 320, hy + 40], [x + 320 + lean, hy - reach], [x - 320 + lean, hy - reach]], 1.5); c.restore();
          var dim = q[2] ? 1 : 0;
          fromAbove(x, 420, q[2] ? Math.PI : 0, 1.2); if (dim) fade(0.35, function () { P.disc(x, 420, 50, { fill: '#23404B', line: 0, off: 0 }); });
          hedgeTop(x - 325, hy, 650, 74);
        });
        fade(go(cuts[4] + 0.6, 0.5), function () {
          P.words(q[1], x, 92, 58);
          for (var i = 0; i < 7; i++) { var tx = x - 260 + i * 87, top = q[2] ? 655 : 268; P.ink([[mix(sx, tx, 0.16), mix(sy, top, 0.16)], [tx, top]], { line: '#E0A800', w: 5, dash: [22, 18], dashOffset: -t * 110, shake: 0.6, seed: i }); }
          P.ink(Array.from({ length: 11 }, function (_, i) { var b = mix(-0.95, 0.95, i / 10); return [x + Math.sin(b) * 400, 700 + Math.cos(b) * 260]; }), { round: true, w: 3.5, line: C.quiet, dash: [4, 15], shake: 0.5 });
          A.sun(sx, sy, 50, { glow: 0.8 });
        });
        var f = go(q[4], 0.45, 'back');
        if (f > 0) P.at(x, 420, f, function () { P.sheet(-168, -86, 336, 172, 40, q[5], C.ink, 6); P.words(q[3], 0, 46, 132, { fill: '#FFFFFF' }); }, (n ? 0.03 : -0.03));
      });
      A.compass(960, 420, 92, go(cuts[4] + 0.5, 0.6, 'back'), Math.PI + Math.sin(t * 2) * 0.05, { pick: 'S' });
    });
  }

  /* 7. The sum, the line and the verdict. One metre is 78 units */
  function sum() {
    var G = 900, m = 78, d = drift(0.7), low = go(M.drop, 0.75), shout = go(M.stamp, 0.22, 'in'), quake = t > M.stamp + 0.2 ? Math.exp(-(t - M.stamp - 0.2) * 7) * 16 : 0;
    var close = go(M.drop - 0.1, 1.3) * (1 - 0.75 * go(M.six - 0.3, 0.9));
    A.sky(P.blend(C.skyHigh, '#F3CFC4', shout * 0.5), P.blend(C.skyLow, '#FBEDE6', shout * 0.5));
    P.camera(mix(960, 700, close) + d[0] + Math.sin(t * 90) * quake, mix(540, 610, close) + d[1] + Math.cos(t * 77) * quake, 1 + 0.28 * close, function () {
      A.sun(1680, 130, 60, { glow: 0.9 }); A.cloud(130 + t * 3, 150, 1.1, 0.7); A.cloud(1000 + t * 3, 520, 0.9, 0.7);
      A.hills(810, '#C9E0B0', 8); A.lawn(G - 4);
      A.house(1390, G, 2.635);
      var over = go(M.six, 0.8);
      A.hedge(214, G, 230, 6 * m - 30, { seed: 6, limit: 4.2 * m, over: over });
      A.person(930, G + 26, 1.08, { jumper: C.sun, hair: C.brown, look: -1, up: 1 + over, glum: over, left: [0.4, 0.5], right: [0.5, -1.3] });
      A.measure(458, 975, 1378, 975, go(M.twelve - 0.1, 0.8), { w: 7 });
      A.label('12 m', 918, 975, 54, go(M.twelve + 0.35, 0.4, 'back'));
      if (go(M.drop + 0.25, 0.7) > 0.03) {
        P.ink([[mix(700, 120, go(M.drop + 0.25, 0.7)), G - 4.2 * m], [mix(700, 800, go(M.drop + 0.25, 0.7)), G - 4.2 * m - 3]], { w: 9, dash: [28, 18], line: over > 0.5 ? C.red : C.ink, shake: 0.8 });
      }
      // Light that the top of the hedge takes away
      var lost = go(M.lost, 0.5) * (1 - go(M.six - 0.2, 0.4));
      if (lost > 0) for (var n = 0; n < 4; n++) { var age = (t * 0.7 + n / 4) % 1; fade(lost * Math.sin(age * Math.PI), function () { P.ink([[262 + n % 2 * 90, G - 4.2 * m - 14 - age * 118], [288 + n % 2 * 90, G - 4.2 * m - 40 - age * 118], [314 + n % 2 * 90, G - 4.2 * m - 14 - age * 118]], { w: 11, line: C.red, shake: 0.6 }); }); }
      A.measure(150, G - 6, 150, G - 6 * m - 8, go(M.six - 0.05, 0.6), { w: 7 });
      A.label('6 m', 150, G - 3 * m, 54, go(M.six + 0.3, 0.4, 'back'));
      // The answer falls out of the sum and becomes the line
      var ax = mix(1322, 660, low), ay = mix(232, G - 4.2 * m, ease.out(low));
      if (t > M.sumC) A.label('4.2 m', ax, ay - Math.sin(low * Math.PI) * 90, mix(122, 56, low), go(M.sumC, 0.45, 'back'), over > 0.5 ? C.red : C.main);
    });
    var gone = go(M.drop - 0.05, 0.45);
    fade(1 - gone, function () {
      A.compass(900, 330, 150, go(M.west - 0.1, 0.5, 'back') * (1 - go(M.sumA - 0.25, 0.3)), mix(0.6, -Math.PI / 2, go(M.west + 0.1, 1, 'spring')), { pick: 'W' });
      var y = 288;
      P.pop('12', 400, y, 170, M.sumA); P.pop('×', 558, y, 120, M.sumB - 0.1, { fill: C.quiet }); P.pop('0.35', 798, y, 170, M.sumB); P.pop('=', 1014, y, 130, M.sumC - 0.12, { fill: C.quiet });
      fade(go(M.sumA + 0.2, 0.4), function () { P.words('garden length', 400, y + 62, 40, { weight: 600, fill: C.quiet, space: 0 }); });
      fade(go(M.sumB + 0.3, 0.4), function () { P.words('figure for west', 798, y + 62, 40, { weight: 600, fill: C.quiet, space: 0 }); });
    });
    if (shout > 0) P.at(1010, 330, mix(3.2, 1, shout), function () { fade(shout * 1.4, function () { P.sheet(-370, -118, 740, 236, 38, '#FBE9E4', C.red, 14); P.words('Too tall', 0, 58, 176, { fill: C.red }); }); }, -0.055);
  }

  /* 8. The tool */
  var ROWS = ['Where is the hedge?', 'Evergreen?', 'How tall is it now?', 'Which way?', 'How long is the garden?'], ANSWERS = ['England', 'Yes', '6 m', 'West', '12 m'];
  function tool() {
    var up = go(M.phone, 0.95, 'out'), d = drift(), answer = go(M.one, 0.55, 'back'), turn = go(M.one - 0.2, 0.8);
    A.sky(C.skyHigh, C.skyLow); A.sun(300, 220, 74, { glow: 1 }); A.cloud(1450 + t * 6, 200, 1.5); A.cloud(520 + t * 6, 340, 1);
    A.hills(860, '#C9E0B0', 4); A.lawn(960);
    A.hedge(60, 968, 300, 330, { seed: 8 }); A.hedge(1590, 968, 280, 260, { seed: 9 });
    P.at(960 - 250 * turn + d[0], mix(1700, 536, up) + d[1], 0.97, function () {
      P.soft(-262, -480, 524, 1000, 62, C.ink); P.sheet(-240, -458, 480, 960, 44, C.page);
      P.sheet(-240, -458, 480, 118, [44, 44, 0, 0], C.skyHigh);
      A.logo(-184, -396, 0.92); P.words('High Hedge Check', -138, -384, 34, { align: 'left' });
      P.words('Is the hedge too tall?', -206, -272, 39, { align: 'left' });
      P.sheet(-214, -240, 428, 640, 26, C.paper);
      for (var i = 0; i < 5; i++) {
        var on = M.phone + 0.85 + (M.five + 0.75 - M.phone - 0.85) * i / 4, k = go(on, 0.35, 'back'), y = -186 + i * 116;
        if (i < 4) { P.sheet(-171, y + 10, 8, 104, 4, '#DDE4D8'); P.sheet(-171, y + 10, 8, 104 * go(on + 0.1, 0.35), 4, C.leaf); }
        P.at(-167, y, 1 + 0.35 * Math.sin(clamp((t - on) / 0.35) * Math.PI), function () { c.fillStyle = k > 0.3 ? C.main : C.lawn; c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fill(); if (k > 0.3) P.ink([[-11, 1], [-3, 9], [12, -9]], { line: '#fff', w: 6, part: go(on + 0.1, 0.25), shake: 0 }); else P.words(String(i + 1), 0, 11, 31); });
        P.words(ROWS[i], -122, y + 2, 28, { align: 'left', space: -0.01 });
        fade(k, function () { P.words(ANSWERS[i], -122 + 14 * (1 - k), y + 36, 28, { align: 'left', weight: 600, fill: C.main, space: 0 }); });
      }
      var press = go(M.one - 0.32, 0.15) - go(M.one - 0.15, 0.15);
      P.at(0, 446, 1 - 0.06 * press, function () { P.sheet(-214, -34, 428, 72, 18, press > 0.3 ? C.deep : C.main); P.words('Check the hedge', 0, 13, 34, { fill: '#fff' }); });
    }, 0.012 * Math.sin(t * 0.9));
    if (answer > 0) P.at(1270, 520, answer, function () {
      P.soft(-330, -300, 660, 600, 44, '#FBE9E4');
      P.words('Too tall', -276, -186, 104, { align: 'left', fill: C.red });
      P.words('The line for this garden is', -276, -124, 38, { align: 'left', weight: 500, space: 0 });
      P.words('4.2 m', -276, -24, 112, { align: 'left' });
      P.inside(function () { c.beginPath(); c.roundRect(-276, 16, 552, 236, 24); }, function () {
        c.fillStyle = C.skyHigh; c.fillRect(-276, 16, 552, 236); c.fillStyle = C.lawn; c.fillRect(-276, 206, 552, 50);
        A.sun(220, 66, 24, { glow: 0.5, rays: 0 }); A.house(-250, 208, 0.72, { smoke: 0 }); A.person(-20, 214, 0.32, { jumper: C.sun, hair: C.brown });
        A.hedge(90, 208, 90, 140 * go(M.one + 0.25, 0.7, 'back'), { seed: 3, bump: 30, limit: 92, over: go(M.one + 0.8, 0.5), sway: 0.3 }); P.ink([[20, 116], [250, 115]], { w: 6, line: C.red, dash: [16, 11], part: undefined, shake: 0.4 });
        P.ink([[-290, 208], [290, 206]], { w: 4 });
      });
    }, mix(-0.12, 0.018, go(M.one, 0.7)));
    A.leaves(M.one, 2, 22, { x: 1270, y: 460, dx: 900, dy: 300, spread: 500 }); A.leaves(M.one, 2, 14, { x: 1270, y: 460, dx: -900, dy: 340, spread: 500 });
  }

  /* 9. Sixty tiles, each one an example whose answer is known */
  function checks() {
    var bg = c.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#EEF5E6'); bg.addColorStop(1, '#DCEBC8'); c.fillStyle = bg; c.fillRect(0, 0, 1920, 1080);
    var d = drift(0.6), done = 0, long = M.all - M.tiles - 0.5, pick = go(M.official, 0.4) - go(M.all - 0.6, 0.4);
    P.camera(960 + d[0], 540 + d[1], mix(1.1, 1, go(cuts[7], 1.6)), function () {
      for (var i = 0; i < 60; i++) {
        var col = i % 12, row = Math.floor(i / 12), x = 960 + (col - 5.5) * 122, y = 440 + row * 118, on = M.tiles + long * i / 59, k = clamp((t - on) / 0.32), official = i < 23, here = go(cuts[7] + 0.15 + (col + row) * 0.035, 0.45, 'back');
        if (k > 0.5) done++;
        var hop = t > M.all ? Math.sin(clamp((t - M.all - (col + row) * 0.03) / 0.4) * Math.PI) * 26 : 0, s = here * (1 + (official ? 0.08 : -0.06) * pick);
        P.at(x, y - hop, [s * Math.max(0.04, Math.abs(Math.cos(k * Math.PI))), s], function () {
          P.sheet(-50, -48, 106, 104, 20, 'rgba(23,36,28,.16)');
          P.sheet(-53, -53, 106, 104, 20, k > 0.5 ? official ? C.deep : C.leaf : C.paper, C.ink, 5);
          if (k > 0.5) P.ink([[-24, 2], [-7, 19], [25, -18]], { line: '#fff', w: 12, shake: 0.8, seed: i });
          else P.words('?', 0, 20, 58, { fill: '#B9C4B4' });
        });
      }
      var bump = 1 + 0.16 * Math.sin(clamp((t - M.all) / 0.45) * Math.PI);
      P.at(960, 250, bump, function () {
        var text = done + ' of 60', all = done === 60;
        P.words(text, 0, 0, 170, { fill: all ? C.main : C.ink });
      });
      fade(pick, function () { A.label('23 official examples', 960, 330, 50, 0.6 + 0.4 * pick, C.deep); });
      fade(go(M.all, 0.4), function () { A.label('All match', 960, 330, 54, go(M.all, 0.45, 'back'), C.main); });
    });
    A.leaves(M.all, 2.2, 26, { x: 960, y: 300, dx: 1100, dy: 500, spread: 500 }); A.leaves(M.all, 2.2, 26, { x: 960, y: 300, dx: -1100, dy: 500, spread: 500 });
  }

  /* 10. The council, a friendly chat, and the name */
  function hall(x, base, k, s) {
    if (k <= 0) return;
    P.at(x, base, [s || 1, k * (s || 1)], function () {
      P.ink([[0, -470], [0, -600]], { w: 7 }); P.ink([[0, -598], [54, -590 + Math.sin(t * 4) * 6], [96, -600 + Math.sin(t * 4 + 1) * 8], [96, -548 + Math.sin(t * 4 + 1) * 8], [54, -540 + Math.sin(t * 4) * 6], [0, -548]], { round: false, close: true, fill: C.main, w: 5, off: 2, bow: 0 });
      P.box(-70, -470, 140, 130, { fill: C.wall, w: 6 }); P.disc(0, -406, 38, { fill: C.paper, w: 5, off: 0 }); P.ink([[0, -406], [0, -430]], { w: 5, shake: 0.4 }); P.ink([[0, -406], [18, -398]], { w: 5, shake: 0.4 });
      P.ink([[-300, -262], [0, -372], [300, -262]], { close: true, fill: '#E9D9BE', w: 6 });
      P.box(-280, -262, 560, 262, { fill: C.wall, w: 6 });
      [-220, -120, 60, 160].forEach(function (a, i) { P.box(a, -240, 56, 240, { fill: C.paper, w: 5, off: 4, seed: i }); });
      P.box(-46, -150, 92, 150, { fill: C.blue, w: 6, off: 3 }); P.box(-330, -14, 660, 22, { fill: '#E9D9BE', w: 6, off: 3 });
      A.label('Council', 0, -205, 40, 1, C.ink);
    });
  }
  function chat() {
    var move = go(M.chat - 0.35, 1.25), card = go(M.card, 1, 'out'), d = drift(), x = mix(-960, 960, move);
    A.sky(C.skyHigh, C.skyLow);
    P.at(-x * 0.1, 0, 1, function () { A.sun(1210, 210, 78, { glow: 1.2, wide: 6 }); A.cloud(300 + t * 7, 190, 1.4); A.cloud(1500 + t * 7, 260, 1.1); });
    P.at(-x * 0.35, 0, 1, function () { c.save(); c.scale(1.3, 1); A.hills(800, '#C9E0B0', 11); c.restore(); });
    P.camera(x + d[0], 540 + d[1], 1.02, function () {
      c.save(); c.translate(x - 960, 0); A.lawn(890, { grass: 0 }); c.restore();
      if (move < 1) {
        hall(-1130, 896, go(M.hall, 0.8, 'back'));
        A.person(-640, 966, 2.15, { jumper: '#7C6BA8', hair: C.ink, curly: true, look: -1, talk: 0, left: [0.9, 1.1], right: [0.7, 1.2], nod: Math.sin(t * 3) * 0.05 });
        P.at(-690 - 16, 800, 1, function () { P.box(-44, -50, 88, 112, { fill: C.sun, w: 5, off: 3 }); P.box(-34, -36, 68, 88, { fill: C.paper, w: 4, off: 0 }); [0, 1, 2].forEach(function (i) { P.ink([[-22, -18 + i * 24], [-14, -10 + i * 24], [-4, -24 + i * 24]], { w: 5, line: C.main, part: go(M.hall + 0.9 + i * 0.4, 0.3), shake: 0.4 }); P.ink([[4, -16 + i * 24], [24, -16 + i * 24]], { w: 4, line: C.quiet }); }); }, 0.08);
      }
      if (move > 0) {
        var talk1 = during(M.chat + 0.6, M.cuppa - 0.1) ? 1 : 0;
        A.person(610, 900, 3, { half: true, jumper: C.brick, hair: C.ink, look: 1, talk: during(M.cuppa - 0.2, M.cuppa + 0.8) ? 1 : 0, cup: 'right', left: [0.6, -0.4], right: [0.9, 1.6 + 0.12 * Math.sin(t * 2.2)] });
        A.person(1310, 900, 3, { half: true, jumper: C.sun, hair: C.grey, look: -1, talk: talk1 * 0.6, right: [0.6, -0.3], left: [1.5, 1.2 + 0.4 * Math.sin(t * 7) * (1 - go(M.cuppa + 1, 0.5))] });
        A.hedge(400, 896, 1120, 218, { seed: 12, sway: 0.6 });
        [300, 230, 1620, 1700, 1770].forEach(function (fx, i) { A.flower(fx, 930 + i % 2 * 40, 1.3, { open: go(M.chat + 0.5 + i * 0.12, 0.7, 'back'), colour: i % 2 ? C.blue : C.brick }); });
        A.bubble(900, 270, 400, 158, [-190, 168], go(M.cuppa, 0.4, 'back') * (1 - go(M.card - 0.1, 0.3)), function () { P.words('Cuppa?', 0, 30, 96); });
      }
    });
    if (card > 0) {
      var base = mix(1500, 470, card);
      P.at(0, base - 150, 1, function () { A.fence(0, 170); });
      A.cat(620, base - 142, 1.75, { look: 1, up: go(M.card + 1.5, 0.4), tilt: 0.06 * go(M.card + 1.4, 0.5) });
      var land = go(M.card + 0.9, 1, 'out');
      if (land < 1) A.bird(mix(2050, 1240, land), mix(-60, base - 140, land), -2, true); else A.bird(1240 + (t > M.card + 2.4 ? -26 : 0), base - 140 - Math.abs(Math.sin(clamp((t - M.card - 2.25) / 0.3) * Math.PI)) * 24, -2, false);
      A.hedge(-120, 1500, 2160, 1500 - base, { seed: 14, leaf: C.deep, strokes: null, sway: 0.05, bump: 74 });
      for (var i = 0; i < 44; i++) { var lx = 20 + i * 44 + hash(i) * 30, ly = base + 18 + hash(i + 40) * 56; P.ink([[lx, ly], [lx + 20, ly - 20]], { line: C.dark, w: 6, seed: i, shake: 0.7 }); }
      fade(go(M.card + 0.5, 0.6), function () {
        var spin = go(M.coin, 1.1) + go(M.coin + 2.7, 1.1);
        A.coin(960 - P.widthOf('High Hedge Check', 118) / 2 - 34, base + 256 - 26 * Math.sin((spin % 1) * Math.PI), 2.5, spin, true);
      });
      P.pop('High Hedge Check', 1040, base + 296, 118, M.card + 0.6, { fill: '#FFFFFF' });
      fade(go(M.card + 1.1, 0.5), function () { P.line(ADDRESS.map(function (q) { return [q[0], q[1], q[1] === 800 ? C.sun : '#F7E3A6']; }), 960, base + 398, 58); });
      P.at(960, base + 486, go(M.card + 1.5, 0.5, 'back'), function () { P.sheet(-296, -38, 592, 76, 38, C.gold, C.ink, 5); P.line(DEVELOPER, 0, 13, 38); });
      fade(go(M.card + 2, 0.5), function () { P.words('© 2026 MSKWEB.ORG', 960, base + 572, 26, { weight: 500, fill: '#BFD6C5', space: 0 }); });
    }
  }

  /* ---------- From one scene to the next ---------- */

  // A hedge shoots up, covers the picture and drops away
  function hedgeOver(at) {
    var k = t < at ? go(at - 0.5, 0.5, 'in') : 1 - go(at + 0.05, 0.6, 'in');
    if (k > 0) A.hedge(-160, 1240, 2240, 1420 * k, { seed: 21, bump: 96, sway: 0.15 });
  }
  // Three strips of colour cross the picture
  function strips(at, colours, back) {
    colours.forEach(function (colour, i) {
      var lag = i * 0.075, front = go(at - 0.46 + lag, 0.44 - lag * 0.3, 'io'), rear = go(at + 0.02 + (colours.length - 1 - i) * 0.07, 0.5, 'io');
      if (front <= 0 || rear >= 1) return;
      var a = mix(-500, 2420, front), b = mix(-500, 2420, rear);
      c.save(); if (back) { c.translate(1920, 0); c.scale(-1, 1); }
      c.fillStyle = colour; c.beginPath(); c.moveTo(b - 220, -20); c.lineTo(a, -20); c.lineTo(a - 260, 1100); c.lineTo(b - 480, 1100); c.closePath(); c.fill();
      c.strokeStyle = C.ink; c.lineWidth = 7; c.beginPath(); c.moveTo(a, -20); c.lineTo(a - 260, 1100); c.stroke(); c.restore();
    });
  }
  // A disc grows until it fills the picture, and then opens from its middle
  function iris(at, x, y, colour) {
    var close = go(at - 0.45, 0.45, 'in'), open = go(at + 0.03, 0.6, 'io');
    if (close <= 0 || open >= 1) return;
    c.save(); c.fillStyle = colour; c.beginPath();
    if (close < 1) c.arc(x, y, 2300 * close, 0, 7); else { c.rect(0, 0, 1920, 1080); c.moveTo(960 + 1250 * open, 540); c.arc(960, 540, 1250 * open, 0, 7, true); }
    c.fill('evenodd'); c.strokeStyle = C.ink; c.lineWidth = 8; c.beginPath(); c.arc(close < 1 ? x : 960, close < 1 ? y : 540, close < 1 ? 2300 * close : 1250 * open, 0, 7); c.stroke(); c.restore();
  }

  function paper() {
    if (!grain) {
      grain = new OffscreenCanvas(480, 270);
      var g = grain.getContext('2d'), data = g.createImageData(480, 270);
      for (var i = 0; i < 480 * 270; i++) { var v = 118 + hash(i * 0.731) * 20; data.data[i * 4] = data.data[i * 4 + 1] = data.data[i * 4 + 2] = v; data.data[i * 4 + 3] = 255; }
      g.putImageData(data, 0, 0);
    }
    c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.35; c.imageSmoothingEnabled = false; c.drawImage(grain, 0, 0, 1920, 1080); c.restore();
    var v = c.createRadialGradient(960, 520, 620, 960, 540, 1250); v.addColorStop(0, 'rgba(23,36,28,0)'); v.addColorStop(1, 'rgba(23,36,28,.17)'); c.fillStyle = v; c.fillRect(0, 0, 1920, 1080);
  }

  // Shows whose film this is. It sits in a different free corner in each scene, so one crop can't remove it
  var CORNERS = [[46, 42], [668, 980], [46, 42], [46, 960], [1290, 42], [1290, 960], [46, 992], [1290, 968], [46, 985], [46, 960]];
  // Capitals in bold, so the words inside the address are easy to see
  var ADDRESS = [['H', 800, C.ink], ['igh', 500, C.ink], ['H', 800, C.ink], ['edge', 500, C.ink], ['C', 800, C.ink], ['heck', 500, C.ink], ['.github.io', 500, C.quiet]];
  var DEVELOPER = [['Developed by ', 500, C.navy], ['MSKWEB.ORG', 800, C.navy]];
  function mark(scene) {
    var shown = Math.min(scene ? go(cuts[scene - 1] + 0.35, 0.4) : go(0.5, 0.5), scene < cuts.length ? 1 - go(cuts[scene] - 0.4, 0.3) : 1 - go(M.card, 0.4));
    if (shown <= 0) return;
    fade(shown, function () {
      c.translate(CORNERS[scene][0], CORNERS[scene][1]); c.scale(1.15, 1.15);
      var round = t / 4.2, side = Math.floor(round), turn = side + go(side * 4.2 + 3.3, 0.9), k = turn - side, swap = clamp((k - 0.25) / 0.5), mine = side % 2 === 1;
      P.sheet(0, 0, 508, 76, 38, 'rgba(255,255,255,.82)');
      // The name on the face you see is the large one. The other name waits underneath
      function pair(first, alpha, slide) {
        c.save(); c.beginPath(); c.rect(70, 2, 430, 72); c.clip();
        P.line(first ? DEVELOPER : ADDRESS, 80, 36 + slide, 31, { align: 'left', alpha: alpha });
        P.line(first ? ADDRESS : DEVELOPER, 80, 62 + slide, 21, { align: 'left', alpha: alpha });
        c.restore();
      }
      pair(mine, 1 - swap * 1.6, -26 * swap); pair(!mine, swap * 1.6 - 0.6, 26 * (1 - swap));
      A.coin(38, 38 - Math.sin(k * Math.PI) * 9, 0.92 + 0.12 * Math.sin(k * Math.PI), turn);
    });
  }

  function draw(context, seconds) {
    c = context; t = seconds;
    P.begin(c, t); A.begin(c, t);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    var scene = cuts.filter(function (cut) { return t >= cut; }).length;
    [garden, argue, laws, chalk, measure, south, sum, tool, checks, chat][scene]();
    hedgeOver(cuts[0]); strips(cuts[1], [C.sun, C.leaf, C.main]); iris(cuts[2], 960, 760, C.deep); strips(cuts[3], [C.lawn, C.sun, C.brick], true);
    iris(cuts[4], 960, 540, C.main); iris(cuts[5], 960, 800, C.sun); strips(cuts[6], [C.pink, C.sun, C.leaf]); strips(cuts[7], [C.skyHigh, C.leaf, C.deep], true); hedgeOver(cuts[8]);
    mark(scene);
    paper();
    if (t < 0.5) { c.fillStyle = 'rgba(255,248,230,' + (1 - t / 0.5) + ')'; c.fillRect(0, 0, 1920, 1080); }
    if (t > end - 0.5) { c.fillStyle = 'rgba(15,74,41,' + clamp((t - end + 0.5) / 0.5) + ')'; c.fillRect(0, 0, 1920, 1080); }
  }
  return { setup: setup, draw: draw };
})();
