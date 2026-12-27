/*
  Works out when everything happens, from how long each spoken line takes.
  The pictures (scenes.js) and the sounds (sound.js) both read this, so they always meet.
*/
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make;
  else root.plan = make;
})(typeof self !== 'undefined' ? self : this, function (spoken) {
  'use strict';
  var LEAD = 2.7, L = {}, at = LEAD;
  spoken.forEach(function (line) {
    L[line.id] = { from: at, to: at + line.long, long: line.long, text: line.text,
      // The start of the nth phrase in a line, found from the pauses in the voice. "or" is a guess for when there's no pause
      part: function (n, or) { var s = line.starts[n]; return L[line.id].from + (s === undefined ? line.long * or : s); },
      k: function (share) { return L[line.id].from + line.long * share; } };
    at += line.long + line.gap;
  });

  // When one scene gives way to the next
  var cuts = ['argue', 'law', 'guide', 'length', 'south', 'sum', 'tool', 'checks', 'council'].map(function (id) { return L[id].from - 0.42; });

  // The moments that need a sound as well as a movement
  var M = {
    grow: [L.grow.k(0.6), L.grow2.k(0.4), L.grow3.k(0.5)],
    title: L.argue.k(0.08), say1: L.argue.k(0.5), say2: L.argue.k(0.72), say3: L.argue.k(0.9),
    tape: L.measure.from + 0.05,
    law: L.law.k(0.13), council: L.law.k(0.5), letter: L.law.k(0.62), lost: L.line.k(0.38), ni: L.nations.k(0.02), scot: L.nations.k(0.34),
    paper: L.guide.part(1, 0.32) - 0.15, year: L.guide.k(0.9),
    ruler: L.length.part(1, 0.45), flip: L.facing.from - 0.15, needle: L.facing.k(0.35),
    small: L.south.k(0.8), big: L.south.k(0.92),
    twelve: L.sum.k(0.17), west: L.sum.k(0.36), sumA: L.sum.k(0.5), sumB: L.sum.k(0.62), sumC: L.sum.k(0.82),
    drop: L.line.from - 0.1, six: L.tall.k(0.25), stamp: L.tall2.from - 0.12,
    phone: L.tool.from - 0.25, five: L.tool.k(0.52), one: L.tool.k(0.83),
    tiles: L.checks.k(0.14), official: L.checks.k(0.42), all: L.checks.k(0.82),
    hall: L.council.from - 0.1, chat: L.council.to + 0.05, cuppa: L.chat.k(0.72), card: L.chat.to + 0.8, coin: L.chat.to + 2.4
  };
  return { L: L, M: M, cuts: cuts, end: at };
});
