/*
  High Hedge Check: the 60 checks.

  Compares hedge.js, the calculator's own code, with data/test-cases.json.
  Used by the "Run all checks" button and by tools/run-checks.js.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hedge.js'));
  else root.HedgeChecks = factory(root.Hedge);
})(typeof self !== 'undefined' ? self : this, function (Hedge) {
  'use strict';

  var LABELS = {
    depth: 'garden length', garden: 'garden', windows: 'window',
    final: 'answer', band: 'result', trimLength: 'length to trim'
  };
  var BANDS = { above: 'too tall', margin: 'close', below: 'fine', 'not-high': 'not a high hedge' };

  function show(value) {
    if (typeof value === 'string') return BANDS[value];
    return Number(value.toFixed(2)) + '\u00a0m';  // keeps the number and unit together
  }

  // One line of text for a set of figures, such as "garden 6.25 m, answer 6.25 m"
  function describe(figures) {
    return figures.map(function (f) { return f.label + ' ' + show(f.value); }).join(', ');
  }

  // Turns { garden: 5, windows: [5.5, 3.5] } into a flat list, in a fixed order
  function flatten(values, keys) {
    var list = [];
    keys.forEach(function (key) {
      [].concat(values[key]).forEach(function (value) {
        list.push({ label: LABELS[key], value: value });
      });
    });
    return list;
  }

  function same(expected, got, tolerance) {
    if (typeof expected === 'string') return expected === got;
    return typeof got === 'number' && Math.abs(expected - got) <= tolerance + 1e-9;
  }

  function runCase(item, tolerance) {
    var expected, got;
    if (item.input) {
      expected = [{ label: 'answer', value: item.expected }];
      got = [{
        label: 'answer',
        value: item.input.gaps !== undefined
          ? Hedge.heightWithGaps(item.input) : Hedge.solarHomeHeight(item.input)
      }];
    } else {
      var keys = Object.keys(LABELS).filter(function (key) { return key in item.expected; });
      expected = flatten(item.expected, keys);
      got = flatten(Hedge.check(item), keys);
    }
    return {
      id: item.id, name: item.name, source: item.source,
      official: item.type !== 'calculated',
      expected: expected, got: got,
      pass: expected.length === got.length && expected.every(function (e, i) {
        return same(e.value, got[i].value, tolerance);
      })
    };
  }

  function runAll(data) {
    return data.cases.concat(data.otherOfficialExamples).map(function (item) {
      return runCase(item, data.about.tolerance[item.type]);
    });
  }

  return { runAll: runAll, describe: describe };
});
