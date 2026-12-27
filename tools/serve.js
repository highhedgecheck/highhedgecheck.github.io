// Shows the site on this computer at http://localhost:4174/
// Use: node tools/serve.js
const http = require('http'), fs = require('fs'), path = require('path');
const site = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8', '.xml': 'application/xml', '.txt': 'text/plain', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1) || 'index.html';
  const file = path.join(site, name);
  const hidden = path.relative(site, file).split(path.sep).some(part => part.startsWith('.') || part === 'private');
  if (hidden || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
  const headers = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
  // Browsers ask for a video in parts, so that people can jump to any point
  const size = fs.statSync(file).size, part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (!part || +part[1] >= size) { res.writeHead(200, { ...headers, 'Content-Length': size }); return fs.createReadStream(file).pipe(res); }
  const start = +part[1], end = Math.min(part[2] ? +part[2] : size - 1, size - 1);
  res.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${size}` });
  fs.createReadStream(file, { start, end }).pipe(res);
}).listen(4174, 'localhost', () => console.log('http://localhost:4174/'));
