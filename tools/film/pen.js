/*
  The pen that draws the film: inked lines that shake a little, like drawings made by hand on paper,
  with colour that sits slightly off the line. Everything is worked out from the time alone, so the
  same moment always looks the same.
*/
var Pen = (function () {
  'use strict';

  var C = {
    ink: '#17241C', quiet: '#3C4C43', paper: '#FFFFFF', page: '#F5F7F0', skyHigh: '#CBE6F5', skyLow: '#E9F5FA', lawn: '#D9EABF', lawnDark: '#BFD89B',
    sun: '#FFCB3D', leaf: '#6FB257', dark: '#3F8A45', main: '#1B6E3F', deep: '#0F4A29', red: '#8F1D1D', pink: '#F6C9BD', brick: '#C8603F',
    wall: '#FBEFDD', glass: '#BFE0EF', blue: '#4C86B8', denim: '#33597D', skin: '#E9B48C', navy: '#12244F', gold: '#F0C75E', brown: '#8A5A3C', grey: '#C9CDC6'
  };
  var c;              // the canvas being drawn on
  var time = 0, frame = 0;

  function begin(context, t) { c = context; time = t; frame = Math.floor(t * 7) % 4; }

  /* ---------- Numbers ---------- */

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  var ease = {
    line: function (k) { return k; },
    io: function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    out: function (k) { return 1 - Math.pow(1 - k, 3); },
    in: function (k) { return k * k * k; },
    back: function (k) { var s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); },
    spring: function (k) { return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * 14); }
  };
  // How far through a move we are: 0 before "from", 1 after it has taken "long" seconds
  function go(from, long, shape) { return ease[shape || 'io'](clamp((time - from) / long)); }

  function blend(a, b, k) {
    function part(hex, i) { return parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16); }
    return '#' + [0, 1, 2].map(function (i) { return Math.round(mix(part(a, i), part(b, i), clamp(k))).toString(16).padStart(2, '0'); }).join('');
  }

  /* ---------- Lines ---------- */

  function shake(points, amount, seed) {
    return points.map(function (p, i) {
      return [p[0] + (hash(i * 2 + seed * 31 + frame * 97) - 0.5) * 2 * amount, p[1] + (hash(i * 2 + 1 + seed * 31 + frame * 97) - 0.5) * 2 * amount];
    });
  }
  function lengthOf(points, closed) {
    var sum = 0;
    for (var i = 1; i < points.length + (closed ? 1 : 0); i++) sum += Math.hypot(points[i % points.length][0] - points[i - 1][0], points[i % points.length][1] - points[i - 1][1]);
    return sum;
  }
  // Round shapes go smoothly through the middle of each side. Straight ones keep their corners
  function trace(points, o) {
    var n = points.length, i;
    c.beginPath();
    if (o.round) {
      if (o.close) {
        c.moveTo((points[n - 1][0] + points[0][0]) / 2, (points[n - 1][1] + points[0][1]) / 2);
        for (i = 0; i < n; i++) { var q = points[(i + 1) % n]; c.quadraticCurveTo(points[i][0], points[i][1], (points[i][0] + q[0]) / 2, (points[i][1] + q[1]) / 2); }
        c.closePath();
      } else {
        c.moveTo(points[0][0], points[0][1]);
        for (i = 1; i < n - 1; i++) c.quadraticCurveTo(points[i][0], points[i][1], i === n - 2 ? points[n - 1][0] : (points[i][0] + points[i + 1][0]) / 2, i === n - 2 ? points[n - 1][1] : (points[i][1] + points[i + 1][1]) / 2);
        if (n === 2) c.lineTo(points[1][0], points[1][1]);
      }
      return;
    }
    c.moveTo(points[0][0], points[0][1]);
    for (i = 1; i < n + (o.close ? 1 : 0); i++) {
      var a = points[i - 1], b = points[i % n], bow = (hash(i + (o.seed || 1) * 7 + frame * 13) - 0.5) * (o.bow === undefined ? 5 : o.bow);
      var size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      c.quadraticCurveTo((a[0] + b[0]) / 2 - (b[1] - a[1]) / size * bow, (a[1] + b[1]) / 2 + (b[0] - a[0]) / size * bow, b[0], b[1]);
    }
    if (o.close) c.closePath();
  }

  // o: fill, line (colour), w (line width), round, close, part (0 to 1: how much of the line is drawn), off, seed, shake, dash
  function ink(points, o) {
    o = o || {};
    var seed = o.seed || 1, moved = shake(points, o.shake === undefined ? 1.3 : o.shake, seed);
    if (o.fill) {
      c.save();
      if (o.fillPart !== undefined) c.globalAlpha *= o.fillPart;
      c.translate(o.off === undefined ? 5 : o.off, o.off === undefined ? 5 : o.off);
      trace(points, o);
      c.fillStyle = o.fill;
      c.fill();
      c.restore();
    }
    if (o.line === 0) return;
    if (o.part !== undefined && o.part <= 0) return;
    c.save();
    c.lineWidth = o.w || 5;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = o.line || C.ink;
    if (o.dash) { c.setLineDash(o.dash); c.lineDashOffset = o.dashOffset || 0; }
    if (o.part !== undefined && o.part < 1) { var all = lengthOf(moved, o.close) * 1.08; c.setLineDash([all * o.part, all * 2]); }
    trace(moved, o);
    c.stroke();
    c.restore();
  }
  function ring(x, y, r, ry) {
    var points = [];
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; points.push([x + Math.cos(a) * r * 1.035, y + Math.sin(a) * (ry || r) * 1.035]); }
    return points;
  }
  function disc(x, y, r, o) { o = o || {}; o.round = o.close = true; ink(ring(x, y, r, o.ry), o); }
  function box(x, y, w, h, o) { o = o || {}; o.close = true; ink([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o); }
  function sheet(x, y, w, h, r, fill, line, wide) {   // a clean rounded card, for text
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = wide || 4; c.stroke(); }
  }
  function soft(x, y, w, h, r, fill) {                // the same card with a soft shadow
    c.save(); c.shadowColor = 'rgba(23,36,28,.28)'; c.shadowBlur = 50; c.shadowOffsetY = 22; sheet(x, y, w, h, r, fill || C.paper); c.restore();
  }

  /* ---------- Words ---------- */

  function words(text, x, y, size, o) {
    o = o || {};
    c.save();
    c.font = (o.weight || 800) + ' ' + size + 'px Film';
    c.textAlign = o.align || 'center';
    c.textBaseline = 'alphabetic';
    c.letterSpacing = (o.space === undefined ? -0.02 : o.space) * size + 'px';
    c.fillStyle = o.fill || C.ink;
    if (o.alpha !== undefined) c.globalAlpha *= clamp(o.alpha);
    c.translate(x, y);
    if (o.turn) c.rotate(o.turn);
    if (o.scale !== undefined) c.scale(o.scale, o.scale);
    c.fillText(text, 0, 0);
    c.restore();
  }
  // A line made of parts with different weights and colours: [text, weight, colour]
  function line(parts, x, y, size, o) {
    o = o || {};
    var total = parts.reduce(function (sum, q) { return sum + widthOf(q[0], size, q[1], 0); }, 0), at = x - (o.align === 'left' ? 0 : total / 2);
    parts.forEach(function (q) { words(q[0], at, y, size, { align: 'left', weight: q[1], fill: q[2], space: 0, alpha: o.alpha }); at += widthOf(q[0], size, q[1], 0); });
    return total;
  }
  function widthOf(text, size, weight, space) {
    c.save(); c.font = (weight || 800) + ' ' + size + 'px Film'; c.letterSpacing = (space === undefined ? -0.02 : space) * size + 'px';
    var w = c.measureText(text).width; c.restore(); return w;
  }
  // Letters jump in one after another
  function pop(text, x, y, size, from, o) {
    o = o || {};
    var at = x - (o.align === 'left' ? 0 : widthOf(text, size, o.weight) / 2), step = o.step || 0.028;
    for (var i = 0; i < text.length; i++) {
      var k = clamp((time - from - i * step) / 0.42), wide = widthOf(text.slice(0, i + 1), size, o.weight) - widthOf(text.slice(0, i), size, o.weight);
      if (k > 0 && text[i] !== ' ') words(text[i], at + widthOf(text.slice(0, i), size, o.weight) + wide / 2, y + (1 - ease.back(k)) * size * 0.7, size, { fill: o.fill, weight: o.weight, alpha: k * 3 * (o.alpha === undefined ? 1 : o.alpha), scale: 0.6 + 0.4 * ease.back(k) });
    }
  }

  function inside(shape, draw) { c.save(); shape(); c.clip(); draw(); c.restore(); }
  function at(x, y, scale, draw, turn) { c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (Array.isArray(scale)) c.scale(scale[0], scale[1]); else c.scale(scale, scale); draw(); c.restore(); }
  function camera(x, y, zoom, draw, turn) {
    c.save(); c.translate(960, 540); if (turn) c.rotate(turn); c.scale(zoom, zoom); c.translate(-x, -y); draw(); c.restore();
  }

  return {
    C: C, begin: begin, clamp: clamp, mix: mix, hash: hash, ease: ease, go: go, blend: blend, ink: ink, disc: disc, box: box, ring: ring, trace: trace, shake: shake,
    sheet: sheet, soft: soft, words: words, line: line, widthOf: widthOf, pop: pop, inside: inside, at: at, camera: camera
  };
})();
