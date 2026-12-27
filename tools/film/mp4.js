// Puts pictures (H.264) and sound (AAC) into one MP4 file. The index comes first and the two are mixed
// second by second, so a browser can start playing before the whole file has arrived.
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const u8 = n => Buffer.from([n]);
const zero = n => Buffer.alloc(n);
const box = (name, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(name, 'latin1'), body]); };
const MATRIX = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
const list = (items, each) => Buffer.concat([u32(items.length), ...items.map(each)]);

// Who made the film, inside the file itself. Players and file managers show it
function about(facts) {
  const item = ([name, value]) => box(name, box('data', u32(1), zero(4), Buffer.from(value)));
  return box('udta', box('meta', zero(4), box('hdlr', zero(8), Buffer.from('mdirappl'), zero(9)), box('ilst', ...facts.map(item))));
}

module.exports = function (video, audio, facts) {
  const tracks = [
    { id: 1, kind: 'vide', scale: video.fps, step: 1, perChunk: video.fps, samples: video.samples },
    { id: 2, kind: 'soun', scale: audio.rate, step: 1024, perChunk: Math.round(audio.rate / 1024), samples: audio.samples }
  ];
  const long = Math.max(...tracks.map(t => t.samples.length * t.step / t.scale)), chunks = [];
  tracks.forEach(t => { t.offsets = []; for (let i = 0; i < t.samples.length; i += t.perChunk) chunks.push({ t, at: i * t.step / t.scale, samples: t.samples.slice(i, i + t.perChunk) }); });
  chunks.sort((a, b) => a.at - b.at || a.t.id - b.t.id);

  const part = (tag, body) => Buffer.concat([u8(tag), Buffer.from([0x80, 0x80, 0x80, body.length]), body]);
  const looks = {
    vide: () => box('avc1', zero(6), u16(1), zero(16), u16(video.w), u16(video.h), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xFFFF), box('avcC', video.config)),
    soun: () => box('mp4a', zero(6), u16(1), zero(8), u16(2), u16(16), zero(4), u32(audio.rate * 65536),
      box('esds', zero(4), part(3, Buffer.concat([u16(2), u8(0), part(4, Buffer.concat([u8(0x40), u8(0x15), zero(3), u32(audio.bitrate), u32(audio.bitrate), part(5, audio.config)])), part(6, u8(2))]))))
  };
  const trak = t => {
    const size = t.samples.length * t.step, full = Math.floor(t.samples.length / t.perChunk), rest = t.samples.length % t.perChunk, groups = [];
    if (full) groups.push([1, t.perChunk]); if (rest) groups.push([full + 1, rest]);
    return box('trak',
      box('tkhd', u32(3), zero(8), u32(t.id), zero(4), u32(Math.round(size / t.scale * 1000)), zero(8), zero(4), u16(t.kind === 'soun' ? 0x100 : 0), zero(2), MATRIX, u32(t.kind === 'vide' ? video.w * 65536 : 0), u32(t.kind === 'vide' ? video.h * 65536 : 0)),
      box('mdia', box('mdhd', zero(12), u32(t.scale), u32(size), u16(t.kind === 'vide' ? 0x55C4 : 0x15C7), zero(2)),
        box('hdlr', zero(8), Buffer.from(t.kind), zero(12), Buffer.from('Guide\0')),
        box('minf', t.kind === 'vide' ? box('vmhd', u32(1), zero(8)) : box('smhd', zero(8)), box('dinf', box('dref', zero(4), u32(1), box('url ', u32(1)))),
          box('stbl', box('stsd', zero(4), u32(1), looks[t.kind]()), box('stts', zero(4), u32(1), u32(t.samples.length), u32(t.step)),
            ...(t.kind === 'vide' ? [box('stss', zero(4), list(t.samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean), u32))] : []),
            box('stsc', zero(4), list(groups, g => Buffer.concat([u32(g[0]), u32(g[1]), u32(1)]))),
            box('stsz', zero(4), u32(0), list(t.samples, s => u32(s.data.length))), box('stco', zero(4), list(t.offsets, u32))))));
  };
  const moov = () => box('moov', box('mvhd', zero(12), u32(1000), u32(Math.round(long * 1000)), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(3)), ...tracks.map(trak), about(facts));
  const type = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  chunks.forEach(chunk => chunk.t.offsets.push(0));   // so the index has its final size
  let at = type.length + moov().length + 8;
  tracks.forEach(t => { t.offsets = []; });
  chunks.forEach(chunk => { chunk.t.offsets.push(at); chunk.samples.forEach(s => { at += s.data.length; }); });
  return Buffer.concat([type, moov(), box('mdat', ...chunks.flatMap(chunk => chunk.samples.map(s => s.data)))]);
};
