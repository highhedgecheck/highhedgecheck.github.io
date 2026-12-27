/* High Hedge Check: the "Run all checks" button. The checking itself is in checks.js. */
(function () {
  'use strict';

  var button = document.getElementById('run-checks');
  var summary = document.getElementById('checks-summary');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var run = 0;

  // The checks finish at once. The tiles then fill in one by one, so you can see each result.
  function showTiles(results) {
    var thisRun = run += 1;
    results.forEach(function (result, i) {
      var tile = document.querySelector('#tiles [data-check="' + result.id + '"]');
      tile.classList.remove('failed');
      tile.classList.add('waiting');
      setTimeout(function () {
        if (thisRun !== run) return;
        tile.classList.remove('waiting');
        tile.classList.toggle('failed', !result.pass);
        tile.textContent = (result.pass ? '✓' : '✗') + result.id;
      }, calm ? 0 : 20 * i);
    });
  }

  function showRow(result) {
    var cell = document.getElementById('got-' + result.id);
    var mark = document.createElement('span');
    mark.className = result.pass ? 'pass' : 'fail';
    mark.textContent = result.pass ? '✓ Pass' : '✗ Fail';
    cell.textContent = '';
    cell.append(mark, HedgeChecks.describe(result.got));
  }

  button.addEventListener('click', function () {
    summary.textContent = 'Running the checks.';
    fetch('data/test-cases.json').then(function (response) {
      if (!response.ok) throw new Error('No test data');
      return response.json();
    }).then(function (data) {
      var results = HedgeChecks.runAll(data);
      results.forEach(showRow);
      showTiles(results);
      var passed = results.filter(function (r) { return r.pass; });
      var official = passed.filter(function (r) { return r.official; }).length;
      var time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      summary.textContent = passed.length + ' of ' + results.length + ' checks passed on your device at ' + time +
        ': ' + official + ' official examples and ' + (passed.length - official) + ' of our own. Open the lists below to see each one.';
    }).catch(function () {
      summary.textContent = 'The checks couldn\'t run because the test data didn\'t load. Check your connection and try again.';
    });
  });

  document.getElementById('run-area').hidden = false;
})();
