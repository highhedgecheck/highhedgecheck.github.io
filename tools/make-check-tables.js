// Writes the 60 checks into the tables and tiles in the site's pages.
// Run it after any change to data/test-cases.json or js/hedge.js.
// Use: node tools/make-check-tables.js
const fs = require('fs');
const path = require('path');
const site = path.join(__dirname, '..');
const { runAll, describe } = require(path.join(site, 'js', 'checks.js'));
const results = runAll(JSON.parse(fs.readFileSync(path.join(site, 'data', 'test-cases.json'), 'utf8')));

if (results.some(r => !r.pass)) {
  console.error('Some checks fail, so the page was not changed. Run: node tools/run-checks.js');
  process.exit(1);
}
const safe = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// Each official example links to the document it came from
const sources = JSON.parse(fs.readFileSync(path.join(site, 'data', 'test-cases.json'), 'utf8')).about.sources;
function sourceLink(source) {
  const key = Object.keys(sources).find(k => source.startsWith(k));
  const text = safe(source[0].toUpperCase() + source.slice(1));
  return key ? `<a href="${sources[key]}" target="_blank" rel="noopener">${text}<span class="vh"> (opens in a new tab)</span></a>` : text;
}
const row = r => `      <tr><th scope="row">${r.id}. ${safe(r.name)}` +
  (r.source ? ` <span class="small">${sourceLink(r.source)}</span>` : '') +
  `</th><td>${describe(r.expected)}</td><td id="got-${r.id}">${describe(r.got)}</td></tr>`;

const file = path.join(site, 'how-it-works.html');
let html = fs.readFileSync(file, 'utf8');
for (const [name, official] of [['official', true], ['own', false]]) {
  const rows = results.filter(r => r.official === official).map(row);
  html = html.replace(new RegExp(`<!-- ${name}:start -->[^]*<!-- ${name}:end -->`),
    () => `<!-- ${name}:start -->\n${rows.join('\n')}\n<!-- ${name}:end -->`);
  console.log(`${name}: ${rows.length} rows`);
}
fs.writeFileSync(file, html);

// One small tile for each check, on page 2
for (const page of ['how-it-works.html']) {
  const name = path.join(site, page);
  const tiles = results.map(r => `<li class="${r.official ? 'official' : 'ours'}" data-check="${r.id}">${r.id}</li>`).join('');
  fs.writeFileSync(name, fs.readFileSync(name, 'utf8')
    .replace(/<!-- tiles:start -->[^]*<!-- tiles:end -->/, () => `<!-- tiles:start -->${tiles}<!-- tiles:end -->`));
}
