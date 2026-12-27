// Puts the real web address into the site, in all 10 places at once.
// Use: node tools/set-address.js https://highhedgecheck.github.io/
// It can be run again if the address changes.
const fs = require('fs');
const path = require('path');
const site = path.join(__dirname, '..');
let address = process.argv[2] || '';
if (!/^https:\/\/[^\s"<>?#]+$/.test(address)) {
  console.error('Give the full address, starting with https://');
  process.exit(1);
}
if (!address.endsWith('/')) address += '/';

// The current address is whatever the home page's canonical link says
const home = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const current = home.match(/rel="canonical" href="([^"]+)"/)[1];
let total = 0;
for (const name of ['index.html', 'how-it-works.html', 'rules.html', 'sitemap.xml', 'robots.txt']) {
  const file = path.join(site, name);
  const parts = fs.readFileSync(file, 'utf8').split(current);
  fs.writeFileSync(file, parts.join(address));
  total += parts.length - 1;
  console.log(`${name}: ${parts.length - 1}`);
}
console.log(`${total} places now use ${address}`);
