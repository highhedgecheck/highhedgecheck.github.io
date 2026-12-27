// Runs the 60 checks against the site's own calculation file.
// Use: node tools/run-checks.js
const path = require('path');
const site = path.join(__dirname, '..');
const { runAll, describe } = require(path.join(site, 'js', 'checks.js'));
const results = runAll(require(path.join(site, 'data', 'test-cases.json')));

const failed = results.filter(r => !r.pass);
const official = results.filter(r => r.official).length;
const figures = results.reduce((n, r) => n + r.expected.length, 0);
failed.forEach(r => console.log(`FAIL ${r.id}: expected ${describe(r.expected)}; got ${describe(r.got)}`));
console.log(`${results.length - failed.length} of ${results.length} checks passed ` +
  `(${official} official, ${results.length - official} our own; ${figures} figures compared).`);
process.exitCode = failed.length ? 1 : 0;
