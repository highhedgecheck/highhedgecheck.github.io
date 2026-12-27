/*
  High Hedge Check: the "Run all checks" button. The checking itself is in checks.js.

  The checks finish at once. They are then shown one by one: slowly at first, so you can see what
  a check is, and then quickly.
*/
Site.ready('#run-checks', function () {
  'use strict';

  var button = document.getElementById('run-checks');
  var summary = document.getElementById('checks-summary');
  var panel = document.getElementById('check-now');
  var bar = document.getElementById('check-bar');
  var part = {};
  ['title', 'from', 'known', 'known-note', 'got', 'got-note', 'verdict'].forEach(function (name) {
    part[name] = panel.querySelector('.check-' + name);
  });
  var tiles = {}, cells = {};
  document.querySelectorAll('#tiles [data-check]').forEach(function (tile) {
    tiles[tile.dataset.check] = tile;
    cells[tile.dataset.check] = document.getElementById('got-' + tile.dataset.check);
  });
  var SLOW = 4;       // how many checks are shown slowly
  var run = 0;

  function calm() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // The figure that matters most in a check: its answer, or its only figure
  function main(figures) {
    var answer = figures.filter(function (f) { return f.label === 'answer'; })[0] || figures[0];
    return { value: HedgeChecks.describe([answer]).slice(answer.label.length + 1), label: answer.label };
  }

  function showNow(result, i, total) {
    var known = main(result.expected), got = main(result.got);
    part.title.textContent = result.id + '. ' + result.name;
    part.from.textContent = 'Check ' + (i + 1) + ' of ' + total;
    part.known.textContent = known.value;
    part['known-note'].textContent = result.official ? 'printed in the official document' : 'we worked it out from the guide\'s rules';
    part.got.textContent = got.value;
    part['got-note'].textContent = 'from the same measurements';
    part.verdict.textContent = !result.pass ? '✗ They don\'t match' : known.value === got.value ? '✓ They match' : '✓ They match to within 1 cm';
    panel.classList.toggle('failed', !result.pass);
    bar.value = i + 1;
  }

  function showTile(result) {
    var tile = tiles[result.id];
    tile.className = result.pass ? 'passed' : 'failed';
    tile.textContent = (result.pass ? '✓' : '✗') + result.id;
  }

  function showRow(result) {
    var mark = document.createElement('span');
    mark.className = result.pass ? 'pass' : 'fail';
    mark.textContent = result.pass ? '✓ Pass' : '✗ Fail';
    cells[result.id].textContent = '';
    cells[result.id].append(mark, HedgeChecks.describe(result.got));
  }

  function finish(results) {
    var passed = results.filter(function (r) { return r.pass; });
    var official = passed.filter(function (r) { return r.official; }).length;
    var time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    summary.textContent = passed.length + ' of ' + results.length + ' checks passed on your device at ' + time +
      ': ' + official + ' official examples and ' + (passed.length - official) + ' of our own. Open the lists below to see each one.';
    summary.classList.toggle('failed', passed.length < results.length);
    button.textContent = 'Run them again';
  }

  function play(results) {
    var thisRun = run += 1;
    results.forEach(function (result) {
      tiles[result.id].className = '';
      tiles[result.id].textContent = result.id;
    });
    function next(i) {
      if (thisRun !== run) return;
      if (i === results.length) return finish(results);
      showNow(results[i], i, results.length);
      showTile(results[i]);
      if (calm()) next(i + 1);
      else setTimeout(function () { next(i + 1); }, i < SLOW ? 1300 - i * 150 : 55);
    }
    next(0);
  }

  button.addEventListener('click', function () {
    summary.textContent = 'Running the checks.';
    fetch('data/test-cases.json').then(function (response) {
      if (!response.ok) throw new Error('No test data');
      return response.json();
    }).then(function (data) {
      var results = HedgeChecks.runAll(data);
      results.forEach(showRow);
      bar.max = results.length;
      bar.hidden = false;
      play(results);
    }).catch(function () {
      summary.textContent = 'The checks couldn\'t run because the test data didn\'t load. Check your connection and try again.';
    });
  });

  document.getElementById('run-area').hidden = false;
});
