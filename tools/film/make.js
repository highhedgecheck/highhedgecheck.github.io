/*
  Makes the video guide. See README.md in this folder.

  node tools/film/make.js <playwright folder> <voice folder> <output folder>            the whole film
  node tools/film/make.js <playwright folder> <voice folder> <output folder> 3,12,40    a sheet of moments, to look at
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const [packages, voiceFolder, out, moments] = process.argv.slice(2);
const { chromium } = require(path.join(path.resolve(packages), 'node_modules', 'playwright-core'));
const mp4 = require('./mp4.js');
const sound = require('./sound.js');
const plan = require('./plan.js');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = 30, WORKERS = 3;
const SIZES = [{ name: 'guide.mp4', w: 1280, h: 720, bitrate: 1100000, sound: 96000 }, { name: 'guide-1080.mp4', w: 1920, h: 1080, bitrate: 5000000, sound: 192000 }];

const FACTS = [['\u00a9nam', 'High Hedge Check: the story of the line'], ['\u00a9ART', 'MSKWEB.ORG'], ['\u00a9day', '2026'], ['cprt', '\u00a9 2026 MSKWEB.ORG'], ['\u00a9cmt', 'Original film: https://highhedgecheck.github.io/ Developed by MSKWEB.ORG, https://mskweb.org']];

const script = require('./script.js'), voices = {}, silent = [];
const spoken = script.map(line => {
  const file = path.join(voiceFolder, line.id + '.wav');
  if (fs.existsSync(file)) voices[line.id] = sound.voice(fs.readFileSync(file)); else silent.push(line.id);
  const v = voices[line.id] || { long: line.say.split(' ').length / 2.6 + 0.3, starts: [0] };
  return { id: line.id, gap: line.gap, long: v.long, starts: v.starts };
});
const film = plan(spoken);

const types = { '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((request, response) => {
  const name = path.basename(new URL(request.url, 'http://x').pathname), file = name.endsWith('.woff2') ? path.join(__dirname, '../../font', name) : path.join(__dirname, name);
  if (!name) { response.writeHead(200, { 'Content-Type': 'text/html' }); return response.end('<!doctype html><meta charset="utf-8"><script src="pen.js"></script><script src="cast.js"></script><script src="scenes.js"></script><body>'); }
  if (!fs.existsSync(file)) { response.writeHead(404); return response.end(); }
  response.writeHead(200, { 'Content-Type': types[path.extname(name)] }); fs.createReadStream(file).pipe(response);
});

async function studio() {
  const browser = await chromium.launch({ executablePath: chrome });
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  page.on('pageerror', e => { console.error('page:', e.message); });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.evaluate(async film => {
    const font = new FontFace('Film', 'url(atkinson.woff2)', { weight: '200 800' });
    document.fonts.add(await font.load());
    for (const name of ['tile', 'round']) Cast.art[name] = await createImageBitmap(await (await fetch(`mskweb-${name}.png`)).blob());
    Film.setup(film);
    window.text = buffer => { let s = ''; const b = new Uint8Array(buffer); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  }, JSON.parse(JSON.stringify(film)));
  return { browser, page };
}

async function sheet(times) {
  const { browser, page } = await studio();
  const took = await page.evaluate(times => {
    document.body.style.cssText = 'margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;font:14px sans-serif';
    const from = performance.now();
    times.forEach(t => {
      const canvas = document.createElement('canvas'); canvas.width = 1920; canvas.height = 1080; canvas.style.width = '100%';
      Film.draw(canvas.getContext('2d'), t);
      const box = document.createElement('div'); box.append(t + ' s', canvas); document.body.append(box);
    });
    return (performance.now() - from) / times.length;
  }, times);
  await page.screenshot({ path: path.join(out, 'sheet.png'), fullPage: true });
  await browser.close();
  console.log(`${took.toFixed(0)} ms a picture`);
}

// One worker draws and encodes one stretch of the film, in every size
async function stretch(from, to) {
  const { browser, page } = await studio();
  const tracks = SIZES.map(() => ({ samples: [], config: null }));
  await page.exposeFunction('keep', (i, at, key, data, config) => { if (config) tracks[i].config = Buffer.from(config, 'base64'); tracks[i].samples.push({ at, key, data: Buffer.from(data, 'base64') }); });
  await page.evaluate(async ({ from, to, FPS, SIZES }) => {
    const canvas = new OffscreenCanvas(1920, 1080), draw = canvas.getContext('2d', { alpha: false });
    const waiting = []; let failed;
    const outputs = SIZES.map((size, i) => {
      const small = new OffscreenCanvas(size.w, size.h), context = small.getContext('2d', { alpha: false }); context.imageSmoothingQuality = 'high';
      const encoder = new VideoEncoder({ error: e => { failed = e; }, output(chunk, meta) {
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); const d = meta && meta.decoderConfig && meta.decoderConfig.description;
        waiting.push(keep(i, Math.round(chunk.timestamp * FPS / 1e6), chunk.type === 'key', text(data), d ? text(d) : ''));
      } });
      encoder.configure({ codec: size.h > 720 ? 'avc1.640028' : 'avc1.64001f', width: size.w, height: size.h, bitrate: size.bitrate, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } });
      return { small, context, encoder, size };
    });
    for (let n = from; n < to; n++) {
      Film.draw(draw, n / FPS);
      for (const o of outputs) {
        o.context.drawImage(canvas, 0, 0, o.size.w, o.size.h);
        const frame = new VideoFrame(o.small, { timestamp: Math.round(n * 1e6 / FPS) });
        o.encoder.encode(frame, { keyFrame: (n - from) % (FPS * 4) === 0 }); frame.close();
      }
      while (outputs.some(o => o.encoder.encodeQueueSize > 6)) await new Promise(r => setTimeout(r, 3));
      if (failed) throw failed;
    }
    for (const o of outputs) await o.encoder.flush();
    await Promise.all(waiting);
  }, { from, to, FPS, SIZES });
  await browser.close();
  return tracks;
}

async function encodeSound(left, right, bitrate) {
  const { browser, page } = await studio();
  const pcm = Buffer.concat([Buffer.from(left.buffer, left.byteOffset, left.byteLength), Buffer.from(right.buffer, right.byteOffset, right.byteLength)]);
  const piece = 6e6;
  await page.evaluate(() => { window.pieces = []; });
  for (let i = 0; i < pcm.length; i += piece) await page.evaluate(data => pieces.push(Uint8Array.from(atob(data), x => x.charCodeAt(0))), pcm.subarray(i, i + piece).toString('base64'));
  const result = await page.evaluate(async ({ bitrate, rate }) => {
    const all = new Uint8Array(await new Blob(pieces).arrayBuffer()), samples = new Float32Array(all.buffer), n = samples.length / 2, chunks = []; let config = '', failed;
    const encoder = new AudioEncoder({ error: e => { failed = e; }, output(chunk, meta) { const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d); if (meta && meta.decoderConfig && meta.decoderConfig.description) config = text(meta.decoderConfig.description); chunks.push(text(d)); } });
    encoder.configure({ codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate });
    for (let at = 0; at < n; at += rate) { const size = Math.min(rate, n - at), data = new Float32Array(size * 2); data.set(samples.subarray(at, at + size)); data.set(samples.subarray(n + at, n + at + size), size); encoder.encode(new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: size, numberOfChannels: 2, timestamp: Math.round(at / rate * 1e6), data })); }
    await encoder.flush(); if (failed) throw failed;
    return { config, chunks };
  }, { bitrate, rate: sound.RATE });
  await browser.close();
  return { config: Buffer.from(result.config, 'base64'), samples: result.chunks.map(d => ({ data: Buffer.from(d, 'base64') })) };
}

const clock = s => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
// Long lines become two captions, split after a sentence
function captions() {
  const cues = [];
  const lines = [];
  script.forEach(line => {
    const text = line.show || line.say, l = film.L[line.id], before = lines[lines.length - 1];
    if (line.join) { before.text += ' ' + text; before.to = l.to; before.gap = line.gap; } else lines.push({ text, from: l.from, to: l.to, gap: line.gap });
  });
  lines.forEach(l => {
    const long = l.to - l.from, sentences = l.text.match(/[^.?!]+(?:\.\d+[^.?!]*)*[.?!]+/g).map(s => s.trim()), groups = [];
    sentences.forEach(s => { const last = groups[groups.length - 1]; if (last && (last + ' ' + s).length <= 78) groups[groups.length - 1] += ' ' + s; else groups.push(s); });
    let at = l.from; const all = groups.join('').length;
    groups.forEach((g, i) => { const to = i === groups.length - 1 ? l.to + Math.min(0.4, l.gap - 0.1) : at + long * g.length / all; cues.push(`${clock(at)} --> ${clock(to)}\n${g}\n`); at = to; });
  });
  return 'WEBVTT\n\n' + cues.join('\n');
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(done => server.listen(0, 'localhost', done));
  console.log(`${film.end.toFixed(1)} s${silent.length ? ', no voice yet for ' + silent.join(' ') : ''}`);
  if (moments) await sheet(moments.split(',').map(Number));
  else {
    fs.writeFileSync(path.join(out, 'guide.vtt'), captions());
    const mixed = sound.mix(film, voices);
    fs.writeFileSync(path.join(out, 'sound.wav'), sound.wav(mixed.l, mixed.r));
    console.log(`sound done, loudest ${mixed.peak.toFixed(2)}`);
    const total = Math.floor(film.end * FPS), cut = i => Math.round(total * i / WORKERS);
    const parts = await Promise.all(Array.from({ length: WORKERS }, (_, i) => stretch(cut(i), cut(i + 1))));
    for (const [i, size] of SIZES.entries()) {
      const audio = await encodeSound(mixed.l, mixed.r, size.sound);
      const file = mp4({ ...size, fps: FPS, config: parts[0][i].config, samples: parts.flatMap(p => p[i].samples).sort((a, b) => a.at - b.at) }, { rate: sound.RATE, bitrate: size.sound, ...audio }, FACTS);
      fs.writeFileSync(path.join(out, size.name), file);
      console.log(`${size.name} ${(file.length / 1048576).toFixed(1)} MB`);
    }
    const { browser, page } = await studio();
    const cover = await page.evaluate(async at => { const canvas = new OffscreenCanvas(1920, 1080); Film.draw(canvas.getContext('2d'), at); const small = new OffscreenCanvas(1280, 720); small.getContext('2d').drawImage(canvas, 0, 0, 1280, 720); return text(await (await small.convertToBlob({ type: 'image/jpeg', quality: 0.8 })).arrayBuffer()); }, film.M.title + 1.4);
    fs.writeFileSync(path.join(out, 'guide.jpg'), Buffer.from(cover, 'base64'));
    await browser.close();
  }
  server.close();
})().catch(error => { console.error(error); process.exit(1); });
