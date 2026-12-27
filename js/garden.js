/*
  High Hedge Check: the garden picture beside the questions and in the result.

  Heights are to scale. The house is 7.5 m tall and the person is 1.7 m.
  The hedge is drawn here, in the same inked style as the other pictures, because its height changes.
*/
var Garden = (function () {
  'use strict';

  var drawings = 0;

  // W and H: size. ground: where the ground line runs. room: space kept above the tallest thing.
  // house and hedge: where each starts, from the left.
  // words: how much larger the labels are, so they stay readable where the picture is small
  var LAYOUTS = {
    side: { W: 480, H: 590, ground: 470, room: 268, house: 16, hedge: 308, sun: 112, clouds: true },
    inline: { W: 480, H: 274, ground: 208, room: 60, house: 10, hedge: 276, sun: 44, words: 1.4 },
    result: { W: 480, H: 336, ground: 272, room: 66, house: 10, hedge: 286, sun: 52, words: 1.2 }
  };
  var HEDGE_WIDTH = 92;
  var TWIGS = 'M24 74V30M24 58l-11-15M24 52l11-16M24 40l-8-13M24 36l7-13M13 43v-11M35 36v-10M48 74V28M48 58l-11-15M48 52l11-16M48 40l-8-13M48 36l7-13' +
    'M72 74V28M72 58l-11-15M72 52l11-16M72 40l-8-13M72 36l7-13M96 74V30M96 58l-11-15M96 52l11-16M96 40l-8-13M96 36l7-13M107 36v-10';

  function drawn(tag, attributes, text) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    if (text) node.textContent = text;
    return node;
  }

  // The same numbers every time, so the hedge doesn't wobble while someone types
  function steady(seed) { return function () { return (seed = (seed * 16807) % 2147483647) / 2147483647; }; }
  function short(value) { return value.toFixed(1); }

  // Uneven bumps up the sides and along the top. "shake" moves the pen a little, for a second line
  function hedgeShape(x, top, base, shake) {
    var left = steady(71), over = steady(29), right = steady(53), pen = steady(97);
    function off() { return shake ? (pen() - 0.5) * 2 * shake : 0; }
    var bump = Math.min(27, Math.max(6, (base - top) * 0.6));
    var sides = Math.max(1, Math.round((base - top) / bump)), tops = Math.max(2, Math.round(HEDGE_WIDTH / bump));
    var rise = (base - top) / sides, step = (HEDGE_WIDTH - bump * 0.4) / tops, i;
    var d = 'M' + short(x) + ' ' + short(base);
    for (i = 0; i < sides; i++) d += 'q' + short(-bump * (0.3 + left() * 0.25) + off()) + ' ' + short(-rise / 2) + ' ' + short(i === sides - 1 ? bump * 0.2 : 0) + ' ' + short(-rise);
    for (i = 0; i < tops; i++) d += 'q' + short(step / 2 + off()) + ' ' + short(-bump * (0.45 + over() * 0.35)) + ' ' + short(step) + ' 0';
    for (i = 0; i < sides; i++) d += 'q' + short(bump * (0.3 + right() * 0.25) + off()) + ' ' + short(rise / 2) + ' ' + short(i === 0 ? bump * 0.2 : 0) + ' ' + short(rise);
    return d + (shake ? '' : 'z');
  }

  // Slanting pen strokes, cut to the shape of the hedge
  function strokes(x, top, base, gap) {
    var pen = steady(17), d = '', tall = base - top;
    for (var at = x - tall - 20; at < x + HEDGE_WIDTH + 20; at += gap) {
      d += 'M' + short(at + pen() * 4) + ' ' + short(base + 2) +
        'Q' + short(at + tall / 2 + pen() * 8) + ' ' + short(base - tall / 2 + pen() * 6) + ' ' + short(at + tall + 24 + pen() * 4) + ' ' + short(top - 24);
    }
    return d;
  }

  function cut(id, shape) {
    var clip = drawn('clipPath', { id: id });
    clip.append(shape);
    return clip;
  }

  function hedge(svg, x, top, base, id, line) {
    var shape = hedgeShape(x, top, base, 0);
    var inside = drawn('g', { 'clip-path': 'url(#' + id + ')' });
    inside.append(drawn('path', { 'class': 'strokes', d: strokes(x, top, base, 13) }));
    svg.append(
      cut(id, drawn('path', { d: shape })),
      drawn('path', { 'class': 'leafy', d: shape, transform: 'translate(3 3)' }), inside,
      drawn('path', { 'class': 'ink', d: shape }),
      drawn('path', { 'class': 'ink thin', d: hedgeShape(x, top, base, 2) })
    );
    if (line === undefined || line <= top) return;
    // The part above the line gets stripes as well as a colour
    var over = drawn('g', { 'clip-path': 'url(#' + id + '-over)' });
    var stripes = drawn('g', { 'clip-path': 'url(#' + id + ')' });
    stripes.append(drawn('path', { 'class': 'strokes', d: strokes(x, top, base, 12) }));
    over.append(drawn('path', { 'class': 'over', d: shape }), stripes, drawn('path', { 'class': 'over-line', d: shape }));
    svg.append(cut(id + '-over', drawn('rect', { x: x - 30, y: -30, width: HEDGE_WIDTH + 60, height: line + 30 })), over);
  }

  // One tree, or plants that are bare in winter, stretched to the right height
  function plant(kind, x, top, base) {
    var g = drawn('g', { transform: 'translate(' + (x - 8) + ' ' + base + ') scale(' + (kind === 'bare' ? 0.9 : 1) + ' ' + ((base - top) / (kind === 'bare' ? 52 : 58)).toFixed(3) + ') translate(' + (kind === 'bare' ? 0 : -8) + ' -74)', 'class': 'plant' });
    if (kind === 'bare') g.append(drawn('path', { 'class': 'twigs', d: TWIGS }));
    else {
      g.append(
        drawn('path', { 'class': 'trunk', d: 'M55 74l2-28h7l2 28z' }),
        drawn('path', { 'class': 'leafy ink', d: 'M60 16q22 0 23 14 14 4 8 14-5 8-19 6H46q-15 1-18-7-3-9 10-13Q38 16 60 16z' }));
    }
    return g;
  }

  // view: height, answer, direction, length, plants, and the words for each figure
  function draw(svg, view) {
    var o = LAYOUTS[svg.dataset.layout] || LAYOUTS.result;
    var G = o.ground, scale = (G - o.room) / Math.max(view.height || 0, view.answer || 0, 7.8);
    var id = 'garden-' + (drawings += 1);
    function y(metresUp) { return G - metresUp * scale; }
    svg.textContent = '';
    svg.setAttribute('viewBox', '0 0 ' + o.W + ' ' + o.H);

    if (o.clouds) {
      var cloud = 'M12 40c-16 0-16-20-1-21 1-15 22-20 31-8 10-12 33-6 33 9 17-1 20 20 3 20z';
      svg.append(drawn('path', { 'class': 'cloud', d: cloud, transform: 'translate(60 70)' }), drawn('path', { 'class': 'cloud', d: cloud, transform: 'translate(230 150) scale(.7)' }));
    }
    // In the UK the sun is never in the north, so a hedge to the north has the sun behind the house
    var unit = 7.5 * scale / 124.3;  // house.svg draws 7.5 m as 124.3
    var houseEnd = o.house + 132 * unit;
    var sun = drawn('g', { transform: 'translate(' + short(/^N/.test(view.direction || '') ? Math.max(houseEnd - 12, 90) : 418) + ' ' + o.sun + ')' });
    sun.append(drawn('circle', { 'class': 'sun', cx: 2, cy: 2, r: 32 }), drawn('path', { 'class': 'ink', d: 'M-32 0C-31-19-17-33 1-32 19-31 33-17 32 1 31 19 17 32-1 32-19 31-33 18-32-2' }));
    var land = 'M-5 ' + G + 'Q' + o.W / 2 + ' ' + (G - 4) + ' ' + (o.W + 5) + ' ' + G;
    svg.append(sun,
      drawn('image', { href: 'img/house.svg', x: o.house, y: short(G - 138 * unit), width: short(136 * unit), height: short(140 * unit) }),
      drawn('path', { 'class': 'ground', d: land + 'V' + (o.H + 5) + 'H-5z' }));

    // Until the height is known, a dashed outline shows where the hedge will be
    var top = y(view.height || 3.4), special = view.plants === 'bare' || view.plants === 'single';
    if (!view.height) svg.append(drawn('path', { 'class': 'ghost', d: hedgeShape(o.hedge, top, G, 0) }));
    if (special) svg.append(plant(view.plants, o.hedge, top, G));
    else if (view.height) hedge(svg, o.hedge, top, G, id, view.answer && view.height > view.answer ? y(view.answer) : undefined);
    svg.append(drawn('path', { 'class': 'ink', d: land }));

    var person = 1.7 * scale / 61, stands = houseEnd + (o.hedge - houseEnd) * 0.55;
    svg.append(drawn('image', { href: 'img/person.svg', x: short(stands - 17 * person), y: short(G + 2 - 64 * person), width: short(34 * person), height: short(66 * person) }));

    // A green label with a figure on it, kept inside the picture
    var big = o.words || 1;
    function label(middle, height, text, kind) {
      var wide = (text.length * 9 + 20) * big;
      var from = Math.min(o.W - wide - 3, Math.max(3, middle - wide / 2));
      svg.append(drawn('rect', { 'class': kind || 'label', x: short(from), y: short(height - 14.5 * big), width: short(wide), height: short(29 * big), rx: short(14.5 * big) }),
        drawn('text', { x: short(from + wide / 2), y: short(height + 5.8 * big), 'text-anchor': 'middle', 'font-size': short(17 * big) }, text));
    }
    if (view.length) {
      var from = houseEnd + 4, to = o.hedge - 12, low = G + 15;
      svg.append(drawn('path', { 'class': 'measure', d: 'M' + short(from) + ' ' + low + 'H' + to + 'M' + short(from + 8) + ' ' + (low - 6) + 'l-8 6l8 6M' + (to - 8) + ' ' + (low - 6) + 'l8 6l-8 6' }));
      label((from + to) / 2, low + 9 + 14.5 * big, view.lengthText);
    }
    if (view.answer) {
      var line = short(y(view.answer));
      svg.append(drawn('path', { 'class': 'limit', d: 'M' + short(houseEnd + 8) + ' ' + line + 'Q360 ' + short(y(view.answer) - 3) + ' ' + (o.W - 8) + ' ' + line }));
      label(houseEnd + 46 * big, y(view.answer), view.answerText, 'label limit-label');
    }
    if (view.height) {
      var beside = o.hedge + HEDGE_WIDTH + 14 + 30 * big;
      svg.append(drawn('path', { 'class': 'measure', d: 'M' + beside + ' ' + (G - 3) + 'V' + short(top - 4) + 'M' + (beside - 6) + ' ' + short(top + 4) + 'l6-8l6 8M' + (beside - 6) + ' ' + (G - 11) + 'l6 8l6-8' }));
      label(beside, (G + top) / 2, view.heightText);
    }
  }

  return { draw: draw };
})();
