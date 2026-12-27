// Speaks the lines in script.js with Kokoro, a free voice model (Apache 2.0), and saves them as WAV files.
// The files it needs are kept out of the project (about 115 MB). See README.md in this folder.
// Use: node tools/film/voice.js <playwright folder> <voice files folder> <output folder> [voice] [line,line]
const fs = require('fs');
const path = require('path');
const http = require('http');
const [packages, library, out, voice = 'bf_emma', only] = process.argv.slice(2);
const { chromium } = require(path.join(path.resolve(packages), 'node_modules', 'playwright-core'));
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const lines = require('./script.js').filter(line => !only || only.split(',').includes(line.id));

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: chrome });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('page', e.message));
  // Nothing goes to the internet: a small server gives out the files in the library folder.
  // The two headers let the model use more than one processor
  const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'cross-origin' };
  const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
  const server = http.createServer((request, response) => {
    const name = path.basename(new URL(request.url, 'http://localhost').pathname);
    if (!name) { response.writeHead(200, { ...headers, 'Content-Type': 'text/html' }); return response.end('<!doctype html><title>Voice</title>'); }
    const file = [path.join(library, name), path.join(library, 'model', name)].find(f => fs.existsSync(f));
    if (!file) { console.log('missing', name); response.writeHead(404, headers); return response.end(); }
    response.writeHead(200, { ...headers, 'Content-Type': types[path.extname(name)] || 'application/octet-stream', 'Content-Length': fs.statSync(file).size });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(done => server.listen(0, 'localhost', done));
  const home = `http://localhost:${server.address().port}/`;
  await page.route(url => url.origin + '/' !== home && url.protocol.startsWith('http'), route => { console.log('blocked', route.request().url()); route.abort(); });
  await page.exposeFunction('keep', (id, data) => fs.writeFileSync(path.join(out, id + '.wav'), Buffer.from(data, 'base64')));
  await page.goto(home);
  const took = await page.evaluate(async ({ lines, voice }) => {
    // The voice program asks for its files by their web address. Point it to the same files here
    const real = window.fetch;
    window.fetch = (request, options) => { const url = String(request.url || request); return real(url.startsWith('http') && !url.startsWith(location.origin) ? '/' + url.split('/').pop() : request, options); };
    const { KokoroTTS, env } = await import('/kokoro.web.js');
    env.wasmPaths = location.origin + '/';
    const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm' });
    const times = [];
    for (const line of lines) {
      const from = performance.now();
      const audio = await tts.generate(line.say, { voice, speed: line.speed || 0.96 });
      const bytes = new Uint8Array(audio.toWav());
      let text = '';
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
      await keep(line.id, btoa(text));
      times.push(`${line.id} ${(audio.audio.length / audio.sampling_rate).toFixed(2)} s, made in ${((performance.now() - from) / 1000).toFixed(1)} s`);
    }
    return times;
  }, { lines, voice });
  console.log(took.join('\n'));
  await browser.close();
  server.close();
})().catch(error => { console.error(error); process.exit(1); });
