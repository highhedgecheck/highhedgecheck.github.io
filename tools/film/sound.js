/*
  Makes the sound of the film from nothing but numbers: the music, the effects and the mix with the voice.
  No recordings are used, so there is nothing to license.
  mix(film, voices) gives back two lists of samples, left and right, at 48,000 a second.
*/
const RATE = 48000;
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const note = name => { const m = /^([A-G])(#|b)?(\d)$/.exec(name); return 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12) / 12); };

function track(seconds) { return { l: new Float32Array(Math.ceil(seconds * RATE)), r: new Float32Array(Math.ceil(seconds * RATE)) }; }
function add(to, samples, at, gain = 1, pan = 0) {
  const start = Math.round(at * RATE), l = gain * Math.cos((pan + 1) * Math.PI / 4) * 1.414, r = gain * Math.sin((pan + 1) * Math.PI / 4) * 1.414;
  for (let i = 0; i < samples.length; i++) { const p = start + i; if (p < 0 || p >= to.l.length) continue; to.l[p] += samples[i] * l; to.r[p] += samples[i] * r; }
}
const make = (seconds, f) => { const out = new Float32Array(Math.round(seconds * RATE)); for (let i = 0; i < out.length; i++) out[i] = f(i / RATE, i); return out; };

/* ---------- Instruments ---------- */

const kept = {};
const keep = (name, f) => kept[name] || (kept[name] = f());

// A plucked string: a burst of noise going round a loop that softens it each time
function pluck(freq, seconds, bright = 0.5) {
  return keep(`p${freq.toFixed(1)}-${seconds}-${bright}`, () => {
    const size = RATE / freq, whole = Math.floor(size - 0.5), part = size - 0.5 - whole, loop = new Float32Array(whole + 1);
    let before = 0;
    for (let i = 0; i <= whole; i++) { before = before * (1 - bright) + noise() * bright; loop[i] = before; }
    const mean = loop.reduce((a, b) => a + b, 0) / loop.length;
    for (let i = 0; i <= whole; i++) loop[i] -= mean;
    let at = 0, last = 0, body = 0; const fall = 0.001 ** (1 / (freq * Math.min(seconds * 1.1, 2.6)));
    const out = make(seconds, t => {
      const a = loop[at], b = loop[(at + 1) % (whole + 1)], v = a + (b - a) * part;
      loop[at] = (v * 0.5 + last * 0.5) * fall; last = v; at = (at + 1) % (whole + 1);
      body += (v - body) * 0.45;
      return (v * 0.45 + body * 0.75) * Math.min(1, (seconds - t) * 12);
    });
    let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
    return out.map(v => v / peak);
  });
}
// A wooden bar
const marimba = freq => keep('m' + freq.toFixed(1), () => make(0.9, t => Math.min(1, t * 700) * (Math.sin(6.2832 * freq * t) * Math.exp(-t * 6.5) + 0.22 * Math.sin(6.2832 * freq * 3.93 * t) * Math.exp(-t * 19) + 0.07 * Math.sin(6.2832 * freq * 9.2 * t) * Math.exp(-t * 45))));
// A small bell
const bell = freq => keep('b' + freq.toFixed(1), () => make(2, t => Math.min(1, t * 900) * (Math.sin(6.2832 * freq * t) * Math.exp(-t * 2.6) + 0.35 * Math.sin(6.2832 * freq * 2.76 * t) * Math.exp(-t * 5) + 0.14 * Math.sin(6.2832 * freq * 5.4 * t) * Math.exp(-t * 11)) * 0.7));
const bass = (freq, seconds) => keep(`s${freq.toFixed(1)}-${seconds}`, () => make(seconds, t => { const p = 6.2832 * freq * t, e = Math.min(1, t * 90) * Math.exp(-t * 1.7) * Math.min(1, (seconds - t) * 14); return (Math.sin(p) + 0.32 * Math.sin(2 * p) * Math.exp(-t * 4) + 0.12 * Math.sin(3 * p) * Math.exp(-t * 8)) * e; }));
// Soft strings: a few slightly different voices together
function pad(freqs, seconds) {
  const voices = freqs.flatMap(f => [-0.0032, 0, 0.0029].map(d => ({ f: f * (1 + d), p: Math.abs(noise()) * 6 })));
  let low = 0;
  return make(seconds, t => {
    const e = Math.min(1, t / 0.9) * Math.min(1, (seconds - t) / 0.9); let v = 0;
    for (const s of voices) { const x = 6.2832 * s.f * t + s.p; v += Math.sin(x) + 0.42 * Math.sin(2 * x) + 0.18 * Math.sin(3 * x) + 0.07 * Math.sin(4 * x); }
    low += (v / voices.length - low) * 0.25; return low * e;
  });
}
// Noise through a filter whose pitch can move
function wind(seconds, pitch, loud, sharp = 0.35) {
  let low = 0, band = 0;
  return make(seconds, t => { const k = t / seconds, f = 2 * Math.sin(Math.PI * Math.min(0.16, pitch(k) / RATE)); low += f * band; const high = noise() - low - sharp * band; band += f * high; return band * loud(k); });
}
const kick = () => keep('kick', () => make(0.3, t => Math.sin(6.2832 * (48 * t + 9 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 13)));
const shaker = soft => keep('shake' + soft, () => { let b = 0; return make(0.09, t => { const n = noise(), h = n - b; b = n; return h * Math.min(1, t * 160) * Math.exp(-t * (soft ? 62 : 42)); }); });
const snap = () => keep('snap', () => wind(0.16, () => 1900, k => Math.exp(-k * 9) * (k < 0.02 ? k * 50 : 1), 0.6));

/* ---------- Effects ---------- */

const FX = {
  whoosh: () => wind(0.95, k => 350 + 2600 * Math.sin(k * Math.PI) ** 2, k => Math.sin(k * Math.PI) ** 2.2, 0.5),
  swish: () => wind(0.42, k => 900 + 3000 * k, k => Math.sin(k * Math.PI) ** 2, 0.5),
  // Leaves: many tiny rustles
  rustle() { const out = new Float32Array(RATE * 1.15); for (let i = 0; i < 46; i++) { const at = Math.floor(Math.abs(noise()) ** 1.3 * RATE * 0.85), p = 1700 + Math.abs(noise()) * 4200, w = wind(0.05 + Math.abs(noise()) * 0.08, () => p, k => Math.sin(k * Math.PI) * (0.35 + Math.abs(noise()) * 0.1), 0.7); for (let j = 0; j < w.length && at + j < out.length; j++) out[at + j] += w[j] * (1 - at / RATE * 0.8); } return out; },
  thump: () => make(0.55, t => (Math.sin(6.2832 * (52 * t + 7 * (1 - Math.exp(-t * 22)))) * Math.exp(-t * 7.5) + noise() * 0.25 * Math.exp(-t * 60)) * Math.min(1, t * 700)),
  pop: (k = 1) => make(0.13, t => Math.sin(6.2832 * (420 * k * t + 26 * k * (1 - Math.exp(-t * 34)))) * Math.exp(-t * 30) * Math.min(1, t * 900)),
  tick: (k = 1) => make(0.05, t => (Math.sin(6.2832 * 2100 * k * t) * 0.6 + noise() * 0.4) * Math.exp(-t * 130)),
  ratchet() { const out = new Float32Array(RATE * 0.75); for (let i = 0; i < 24; i++) { const at = Math.floor((1 - (1 - i / 24) ** 1.7) * 0.68 * RATE), s = FX.tick(0.8 + i * 0.022); for (let j = 0; j < s.length && at + j < out.length; j++) out[at + j] += s[j]; } return out; },
  scratch: () => wind(1.1, k => 2700 + 900 * Math.sin(k * 47), k => (0.5 + 0.5 * Math.sin(k * 47)) * Math.sin(k * Math.PI) ** 0.5, 0.9),
  page: () => wind(0.6, k => 1500 + 3500 * k, k => (Math.sin(k * Math.PI) ** 1.5) * (0.7 + 0.3 * Math.sin(k * 90)), 0.8),
  stamp: () => make(0.5, t => (Math.sin(6.2832 * (70 * t + 8 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 10) * 1.1 + noise() * Math.exp(-t * 75) * 0.7) * Math.min(1, t * 1500)),
  spin: () => { const out = new Float32Array(RATE * 1.5); let at = 0, gap = 0.035; while (at < 1.35) { const s = FX.tick(1.5), p = Math.floor(at * RATE); for (let j = 0; j < s.length; j++) if (p + j < out.length) out[p + j] += s[j] * (1 - at / 1.7); at += gap; gap *= 1.16; } return out; },
  chirp(k = 1) { return make(0.42, t => { const n = t % 0.14, on = t < 0.4 ? 1 : 0; return Math.sin(6.2832 * (3300 * k * n + 90 * Math.sin(n * 60) * k)) * Math.sin(Math.min(1, n / 0.1) * Math.PI) * on * 0.6; }); }
};

/* ---------- Music: 96 beats a minute, in C ---------- */

const BEAT = 60 / 96, BAR = BEAT * 4;
const CHORDS = {
  C: ['C3', 'G3', 'C4', 'E4', 'G4'], G: ['G2', 'D3', 'G3', 'B3', 'D4'], Am: ['A2', 'E3', 'A3', 'C4', 'E4'], F: ['F2', 'C3', 'F3', 'A3', 'C4'],
  Em: ['E2', 'B2', 'G3', 'B3', 'E4'], Dm: ['D3', 'A3', 'D4', 'F4', 'A4'], E: ['E2', 'B2', 'E3', 'G#3', 'B3']
};
const TUNE = [['G4', 0], ['E5', 1], ['D5', 1.5], ['C5', 2.5], ['D5', 4], ['B4', 5.5], ['G4', 6.5], ['A4', 8], ['C5', 9], ['E5', 9.5], ['D5', 10.5], ['C5', 12], ['A4', 13.5], ['G4', 14.5]];

function music(film) {
  const out = track(film.end + 2), M = film.M, cuts = film.cuts;
  // What each part of the story needs. "full" is how much of the band is playing
  const mood = t => t < M.grow[1] ? { chords: ['C', 'F', 'C', 'G'], full: 0.35, bright: 0.55 }
    : t < cuts[0] ? { chords: ['Am', 'Em', 'Am', 'E'], full: 0.1, bright: 0.25, dark: 1 }
      : t < cuts[1] ? { chords: ['C', 'Am', 'F', 'G'], full: 0.6, bright: 0.5 }
        : t < cuts[2] ? { chords: ['C', 'G', 'Am', 'F'], full: 0.85, bright: 0.55 }
          : t < cuts[3] ? { chords: ['Am', 'F', 'C', 'G'], full: 0.3, bright: 0.35, bells: 1 }
            : t < cuts[5] ? { chords: ['F', 'G', 'C', 'Am'], full: 0.7, bright: 0.5 }
              : t < M.six - 0.3 ? { chords: ['Am', 'F', 'C', 'G'], full: 0.8, bright: 0.55 }
                : t < cuts[6] ? { chords: ['Dm', 'E'], full: 0.15, bright: 0.3, dark: 1 }
                  : t < cuts[8] ? { chords: ['C', 'G', 'Am', 'F'], full: 1, bright: 0.6, tune: 1 }
                    : t < M.chat ? { chords: ['F', 'C'], full: 0.35, bright: 0.4 } : { chords: ['C', 'G', 'F', 'C'], full: 0.9, bright: 0.6, tune: 1 };
  let bar = 0, tuneFrom = -1;
  for (let at = 0.15; at < film.end - 2.2; at += BAR, bar++) {
    const now = mood(at + BEAT), name = now.chords[bar % now.chords.length], chord = CHORDS[name].map(note);
    add(out, pad(chord.slice(1, 4), BAR + 1), at - 0.3, now.dark ? 0.12 : 0.062, 0);
    // Plucked strings, broken over the bar
    [[0, 0], [0.5, 2], [1, 3], [1.5, 4], [2, 1], [2.5, 3], [3, 4], [3.5, 2]].forEach(([beat, n], i) => {
      const here = mood(at + beat * BEAT);
      if (here.dark && i % 2) return;
      const late = (i % 2 ? 0.014 : 0) + Math.abs(noise()) * 0.007;
      add(out, pluck(chord[n] * (n > 1 ? 1 : 2), 1.5, here.bright), at + beat * BEAT + late, (i % 4 ? 0.10 : 0.14) * (here.dark ? 0.8 : 1), i % 2 ? 0.28 : -0.24);
    });
    if (now.full > 0.3) { add(out, bass(chord[0] / (chord[0] > 90 ? 2 : 1), 1.1), at, 0.2 * now.full); add(out, bass((chord[0] > 90 ? chord[0] / 2 : chord[0]) * 1.4983, 0.9), at + 2 * BEAT, 0.14 * now.full); }
    for (let i = 0; i < 8; i++) { const here = mood(at + i * BEAT / 2); if (here.full >= 0.6) add(out, shaker(i % 2), at + i * BEAT / 2 + (i % 2 ? 0.012 : 0), (i % 2 ? 0.030 : 0.042) * here.full, 0.4); }
    [0, 2].forEach(b => { if (mood(at + b * BEAT).full >= 0.7) add(out, kick(), at + b * BEAT, 0.24); });
    [1, 3].forEach(b => { if (mood(at + b * BEAT).full >= 0.7) add(out, snap(), at + b * BEAT, 0.05, -0.15); });
    if (now.full >= 0.6 && !now.tune) [[0.5, 4], [2.5, 3], [3, 4]].forEach(([b, n]) => add(out, marimba(chord[n] * 2), at + b * BEAT, 0.05, 0.35));
    if (now.bells) [[0, 4], [1.5, 3], [3, 2]].forEach(([b, n]) => add(out, bell(chord[n] * 2), at + b * BEAT, 0.035, n % 2 ? 0.4 : -0.4));
    if (now.tune) { if (tuneFrom < 0) tuneFrom = bar; const quarter = (bar - tuneFrom) % 4 * 4; TUNE.filter(([, b]) => b >= quarter && b < quarter + 4).forEach(([n, b]) => { add(out, marimba(note(n)), at + (b - quarter) * BEAT, 0.095, 0.18); add(out, bell(note(n) * 2), at + (b - quarter) * BEAT, 0.013, -0.2); }); } else tuneFrom = -1;
  }
  // A last chord under the name
  ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'].forEach((n, i) => add(out, pluck(note(n), 2.4, 0.5), film.end - 2.15 + i * 0.045, 0.15, i / 5 - 0.5));
  add(out, bass(note('C2'), 2), film.end - 2.15, 0.2); add(out, bell(note('E6')), film.end - 1.85, 0.03);
  return out;
}

function effects(film) {
  const out = track(film.end + 2), M = film.M, cuts = film.cuts, big = [0, 2, 4, 5, 8];
  const put = (sound, at, gain, pan) => add(out, sound, at, gain, pan);
  [0.7, 1.5, 1.95].forEach((at, i) => put(FX.chirp(1 + i * 0.09), at, 0.045, 0.5 - i * 0.5));
  M.grow.forEach((at, i) => { put(FX.rustle(), at, 0.3 + i * 0.07, 0.25); put(FX.thump(), at + 0.03, 0.26 + i * 0.1); put(FX.swish(), at, 0.08, 0.2); });
  cuts.forEach((at, i) => { put(FX.whoosh(), at - 0.48, big.includes(i) ? 0.17 : 0.2, i % 2 ? 0.2 : -0.2); if (i === 0 || i === 8) { put(FX.rustle(), at - 0.4, 0.3); put(FX.rustle(), at + 0.1, 0.22); } });
  [...'Howtall?'].forEach((_, i) => put(FX.pop(1 + i * 0.05), M.title + i * 0.07, 0.05, -0.3 + i * 0.08));
  put(FX.pop(0.8), M.say1, 0.2, -0.4); put(FX.pop(0.65), M.say2, 0.2, 0.4); put(FX.pop(1.1), M.say3, 0.16, -0.2); put(FX.scratch(), M.say3, 0.06, -0.2);
  put(FX.ratchet(), M.tape, 0.2, 0.1); put(bell(note('C6')), M.tape + 0.72, 0.06);
  [[M.law, 'C5'], [M.ni, 'E5'], [M.scot, 'G5']].forEach(([at, n], i) => { put(FX.thump(), at + 0.12, 0.2); put(FX.pop(0.9 + i * 0.12), at, 0.14); put(marimba(note(n)), at + 0.16, 0.14); put(FX.rustle(), at - 0.4, 0.13); });
  put(FX.scratch(), cuts[2] + 0.1, 0.09, -0.3); put(FX.scratch(), cuts[2] + 0.75, 0.06, 0.2);
  put(FX.page(), M.paper, 0.2, 0.2); put(FX.scratch(), M.paper + 1.35, 0.06, 0.3); put(FX.stamp(), M.year + 0.24, 0.42, 0.2);
  put(FX.ratchet(), M.ruler, 0.17); put(FX.ratchet(), M.ruler + 0.6, 0.12, 0.2); put(FX.pop(1), M.ruler + 1, 0.16);
  put(FX.swish(), M.flip + 0.1, 0.2); put(FX.pop(0.7), M.flip + 0.35, 0.16); put(FX.spin(), M.needle, 0.16); put(FX.pop(1.2), M.needle + 1, 0.15, -0.3);
  put(FX.pop(0.75), M.small, 0.24, -0.4); put(FX.pop(1.15), M.big, 0.24, 0.4);
  put(FX.ratchet(), M.twelve - 0.1, 0.15); put(FX.pop(1), M.twelve + 0.35, 0.16); put(FX.spin(), M.west, 0.12, 0.1);
  [[M.sumA, 'C5'], [M.sumB, 'E5'], [M.sumC, 'C6']].forEach(([at, n], i) => { put(FX.pop(0.8 + i * 0.2), at, 0.18); put(marimba(note(n)), at + 0.02, 0.17); if (i === 2) put(bell(note('G5')), at + 0.05, 0.08); });
  put(FX.swish(), M.drop, 0.18, -0.2); put(FX.thump(), M.drop + 0.7, 0.34, -0.3); put(FX.scratch(), M.drop + 0.3, 0.05, -0.3);
  put(FX.ratchet(), M.six, 0.13, -0.5); put(FX.scratch(), M.six + 0.05, 0.08, -0.4); put(FX.stamp(), M.stamp + 0.2, 0.7); put(FX.thump(), M.stamp + 0.21, 0.5);
  put(FX.swish(), M.phone, 0.16);
  ['C5', 'D5', 'E5', 'G5', 'A5'].forEach((n, i) => { const at = M.phone + 0.85 + (M.five + 0.75 - M.phone - 0.85) * i / 4; put(FX.tick(1), at, 0.16); put(marimba(note(n)), at, 0.16, -0.3 + i * 0.1); });
  put(FX.tick(0.6), M.one - 0.28, 0.3); put(FX.swish(), M.one - 0.1, 0.16, 0.3); ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => put(bell(note(n)), M.one + i * 0.05, 0.05, 0.2));
  const scale = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'], long = M.all - M.tiles - 0.5;
  for (let i = 0; i < 60; i++) { const at = M.tiles + long * i / 59 + 0.14; put(FX.tick(1 + i % 12 * 0.04), at, 0.07, (i % 12) / 7 - 0.8); if (i % 4 === 0) put(marimba(note(scale[Math.floor(i / 8)])), at, 0.075, (i % 12) / 7 - 0.8); }
  ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, i) => put(bell(note(n)), M.all + i * 0.06, 0.07, i / 3 - 0.6)); put(FX.rustle(), M.all, 0.16);
  put(FX.thump(), M.hall + 0.25, 0.22, -0.2); [0, 1, 2].forEach(i => put(FX.scratch().slice(0, RATE * 0.25), M.hall + 0.9 + i * 0.4, 0.09, 0.2));
  put(FX.whoosh(), M.chat - 0.3, 0.12); put(FX.pop(0.8), M.cuppa, 0.24, -0.1); put(FX.chirp(1), M.chat + 1, 0.04, 0.5);
  [0, 2.7].forEach(d => { put(FX.swish(), M.coin + d + 0.15, 0.11); put(bell(note('B5')), M.coin + d + 0.8, 0.05); put(bell(note('E6')), M.coin + d + 0.88, 0.05); });
  put(FX.rustle(), M.card - 0.05, 0.3); put(FX.whoosh(), M.card - 0.1, 0.14); put(FX.chirp(1.1), M.card + 1.5, 0.07, 0.4); put(FX.chirp(1.2), M.card + 2.3, 0.05, 0.4);
  return out;
}

/* ---------- Room and mix ---------- */

// A small bright room: eight loops and four spreaders on each side
function room(t, wet) {
  for (const [side, extra] of [['l', 0], ['r', 23]]) {
    const input = t[side], out = new Float32Array(input.length);
    for (const size of [1215, 1293, 1390, 1476, 1548, 1623, 1695, 1760]) { const loop = new Float32Array(size + extra); let at = 0, low = 0; for (let i = 0; i < input.length; i++) { const v = loop[at]; low += (v - low) * 0.62; loop[at] = input[i] * 0.022 + low * 0.79; at = (at + 1) % loop.length; out[i] += v; } }
    for (const size of [605, 480, 371, 245]) { const loop = new Float32Array(size + extra); let at = 0; for (let i = 0; i < out.length; i++) { const v = loop[at]; loop[at] = out[i] + v * 0.5; out[i] = v - out[i]; at = (at + 1) % loop.length; } }
    for (let i = 0; i < input.length; i++) input[i] += out[i] * wet;
  }
  return t;
}

function readWav(buffer) {
  let at = 12, rate = 24000, format = 1, bits = 16;
  while (at < buffer.length) {
    const name = buffer.toString('latin1', at, at + 4), size = buffer.readUInt32LE(at + 4);
    if (name === 'fmt ') { format = buffer.readUInt16LE(at + 8); rate = buffer.readUInt32LE(at + 12); bits = buffer.readUInt16LE(at + 22); }
    if (name === 'data') { const n = Math.floor(Math.min(size, buffer.length - at - 8) / (bits / 8)), samples = new Float32Array(n); for (let i = 0; i < n; i++) samples[i] = format === 3 ? buffer.readFloatLE(at + 8 + i * 4) : buffer.readInt16LE(at + 8 + i * 2) / 32768; return { rate, samples }; }
    at += 8 + size + size % 2;
  }
}
// Cuts the silence at both ends, evens out the loudness and finds where each phrase starts
function voice(buffer) {
  const { rate, samples } = readWav(buffer), step = Math.round(rate / 100), loud = [];
  for (let i = 0; i + step <= samples.length; i += step) { let s = 0; for (let j = 0; j < step; j++) s += samples[i + j] ** 2; loud.push(Math.sqrt(s / step)); }
  const top = Math.max(...loud), heard = loud.map(v => v > top * 0.045), first = Math.max(0, heard.indexOf(true) - 3), last = Math.min(loud.length, heard.lastIndexOf(true) + 9);
  const starts = [0]; let quiet = 0;
  for (let i = first + 3; i < last; i++) { if (!heard[i]) quiet++; else { if (quiet >= 17) starts.push((i - first) / 100); quiet = 0; } }
  let sum = 0, n = 0; loud.forEach((v, i) => { if (heard[i]) { sum += v * v; n++; } });
  const gain = 0.115 / Math.sqrt(sum / n), size = (last - first) * step, ratio = rate / RATE, out = new Float32Array(Math.floor(size / ratio));
  for (let i = 0; i < out.length; i++) {   // to 48,000 a second, through four neighbours
    const p = first * step + i * ratio, k = Math.floor(p), f = p - k, a = samples[k - 1] || 0, b = samples[k] || 0, c = samples[k + 1] || 0, d = samples[k + 2] || 0;
    out[i] = gain * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) * Math.min(1, i / 480, (out.length - i) / 1400);
  }
  return { samples: out, long: out.length / RATE, starts };
}

function mix(film, voices) {
  const talk = track(film.end + 2), band = room(music(film), 0.5), fx = room(effects(film), 0.35);
  for (const id of Object.keys(voices)) add(talk, voices[id].samples, film.L[id].from, 1);
  const out = track(film.end), n = out.l.length;
  room(talk, 0.05);
  // The band steps back while someone speaks, and comes forward again
  let level = 0, duck = 0;
  for (let i = 0; i < n; i++) {
    level = Math.max(Math.abs(talk.l[i]), level * 0.99994);
    const want = level > 0.03 ? 1 : 0; duck += (want - duck) * (want > duck ? 0.00022 : 0.00004);
    const music = (1 - duck * 0.6) * 0.95, sound = 1 - duck * 0.3, end = Math.min(1, (n - i) / (RATE * 0.9));
    for (const s of ['l', 'r']) out[s][i] = (talk[s][i] * 1.15 + band[s][i] * music + fx[s][i] * sound) * end;
  }
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out.l[i]), Math.abs(out.r[i]));
  const lift = 1.25;   // then rounds off anything that would be too loud
  for (const s of ['l', 'r']) for (let i = 0; i < n; i++) { const v = out[s][i] * lift, a = Math.abs(v); out[s][i] = a < 0.7 ? v : Math.sign(v) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
  return { ...out, peak, talk, band, fx };
}
function wav(l, r) {
  const b = Buffer.alloc(44 + l.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + l.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(l.length * 4, 40);
  for (let i = 0; i < l.length; i++) { b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(l[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(r[i] * 32767))), 46 + i * 4); }
  return b;
}
module.exports = { RATE, voice, mix, wav, note, pluck, marimba, bell };
