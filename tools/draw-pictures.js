// Draws the site's hand-drawn pictures into img/. Only needed if a picture changes.
// It uses three free packages, kept out of the project. In an empty folder, run:
//   npm install --ignore-scripts roughjs opentype.js @fontsource/shantell-sans@5
// Then: node tools/draw-pictures.js <that folder>, and node tools/animate-heroes.js
const fs = require('fs');
const path = require('path');
const packages = path.join(path.resolve(process.argv[2] || '.'), 'node_modules');
const rough = require(path.join(packages, 'roughjs', 'bundled', 'rough.cjs.js'));
const opentype = require(path.join(packages, 'opentype.js'));
const fontFile = fs.readFileSync(path.join(packages, '@fontsource/shantell-sans/files/shantell-sans-latin-600-normal.woff'));
const font = opentype.parse(fontFile.buffer.slice(fontFile.byteOffset, fontFile.byteOffset + fontFile.byteLength));
const out = path.join(__dirname, '..', 'img');

const C = {
  ink: '#17241C', sky: '#D4EBF7', lawn: '#D9EABF', paper: '#FFFFFF', sun: '#FFCB3D', leaf: '#6FB257', dark: '#3F8A45',
  brick: '#C8603F', wall: '#FBEFDD', glass: '#BFE0EF', red: '#8F1D1D', pink: '#F6C9BD', blue: '#4C86B8', denim: '#33597D', skin: '#E9B48C', brown: '#8A5A3C'
};
const pen = rough.generator();
let seed = 1;
const tidy = d => d.replace(/-?\d+\.\d+/g, n => String(+(+n).toFixed(1)));
const paths = (shape) => pen.toPaths(shape).map(p =>
  `<path d="${tidy(p.d)}" fill="${p.fill || 'none'}"${p.stroke && p.stroke !== 'none' ? ` stroke="${p.stroke}" stroke-width="${p.strokeWidth}"` : ''}/>`).join('');

// An inked shape. The colour sits slightly off the line, like a cheap print
function shape(d, fill, o = {}) {
  const off = o.off === undefined ? 3 : o.off;
  const colour = fill ? `<path d="${tidy(d)}" fill="${fill}" transform="translate(${off} ${off})"/>` : '';
  return colour + (o.line === 0 ? '' : paths(pen.path(d, { stroke: o.stroke || C.ink, strokeWidth: o.line || 3, roughness: o.rough || 1.1, bowing: 1, seed: seed++, disableMultiStroke: o.single !== false })));
}
const line = (d, stroke, width, o = {}) => shape(d, null, { stroke, line: width, ...o });
const scribble = (d, colour, gap, width, angle = -45) => paths(pen.path(d, { stroke: 'none', fill: colour, fillStyle: 'hachure', hachureGap: gap, fillWeight: width, hachureAngle: angle, roughness: 1.8, seed: seed++ }));
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const words = (text, x, y, size, colour = C.ink, turn = 0) =>
  `<path fill="${colour}" transform="rotate(${turn} ${x} ${y})" d="${tidy(font.getPath(text, x, y, size).toPathData(2))}"/>`;
let r = 7;
const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;

// A shaggy hedge: uneven bumps up the sides and along the top
function hedge(x, y, w, base, bump) {
  let d = `M${x} ${base}`;
  const side = Math.max(2, Math.round((base - y) / bump)), top = Math.max(2, Math.round(w / bump));
  for (let i = 0; i < side; i++) { const h = (base - y) / side; d += `q${-bump * (.3 + rnd() * .25)} ${-h / 2} ${i === side - 1 ? bump * .2 : 0} ${-h}`; }
  for (let i = 0; i < top; i++) { const s = (w - bump * .4) / top; d += `q${s / 2} ${-bump * (.45 + rnd() * .4)} ${s} 0`; }
  for (let i = 0; i < side; i++) { const h = (base - y) / side; d += `q${bump * (.3 + rnd() * .25)} ${h / 2} ${i === 0 ? bump * .2 : 0} ${h}`; }
  return d + 'z';
}
let clips = 0;
const cut = (x, y, w, h, inside) => `<clipPath id="c${++clips}"><path d="${box(x, y, w, h)}"/></clipPath><g clip-path="url(#c${clips})">${inside}</g>`;

function house(x, base, s) {
  const b = (a, c, w, h) => box(x + a * s, base - c * s, w * s, h * s);
  let g = shape(b(128, 236, 26, 60), C.brick, { off: 2 });
  g += shape(b(0, 150, 190, 150), C.wall);
  g += shape(`M${x - 16 * s} ${base - 146 * s}L${x + 42 * s} ${base - 222 * s}H${x + 150 * s}L${x + 206 * s} ${base - 146 * s}z`, C.brick);
  for (const [a, c] of [[22, 124], [118, 124], [22, 62]]) g += shape(b(a, c, 50, 40), C.glass, { off: 2 }) + line(`M${x + (a + 25) * s} ${base - c * s}v${40 * s}`, C.ink, 2);
  return g + shape(b(122, 66, 38, 66), C.blue, { off: 2 }) + shape(disc(x + 152 * s, base - 32 * s, 2.5 * s), C.ink, { line: 1, off: 0 });
}

// A person. o: jumper, hair, look (which way they face), arm paths
function person(x, base, s, o) {
  const p = (a, c) => `${x + a * s} ${base - c * s}`;
  let g = '';
  if (!o.half) {
    g += line(`M${p(-9, 52)}L${p(-11, 2)}l${-9 * s} ${1 * s}`, C.denim, 11 * s) + line(`M${p(9, 52)}L${p(12, 2)}l${9 * s} ${1 * s}`, C.denim, 11 * s);
  }
  g += shape(`M${p(-19, 50)}L${p(-17, 92)}Q${p(-14, 104)} ${p(0, 105)}Q${p(14, 104)} ${p(17, 92)}L${p(19, 50)}z`, o.jumper, { off: 2 });
  for (const arm of o.arms) g += line(`M${arm.map(q => p(...q)).join('L')}`, C.ink, 13 * s, { rough: .6 }) + line(`M${arm.map(q => p(...q)).join('L')}`, o.jumper, 8 * s, { rough: .6 }) + shape(disc(x + arm[arm.length - 1][0] * s, base - arm[arm.length - 1][1] * s, 5 * s), C.skin, { off: 0, line: 2 });
  g += shape(disc(x, base - 124 * s, 17 * s), o.skin || C.skin, { off: 1 });
  g += shape(o.hairShape ? o.hairShape(p) : `M${p(-18, 124)}Q${p(-20, 146)} ${p(0, 145)}Q${p(20, 146)} ${p(18, 126)}Q${p(6, 136)} ${p(-18, 124)}z`, o.hair, { off: 0, line: 2 });
  if (s < .6) return g;  // too small for a face
  const f = o.look || 1;
  g += shape(disc(x + 5 * f * s, base - 123 * s, 1.6 * s), C.ink, { line: 1, off: 0 }) + shape(disc(x + 12 * f * s, base - 123 * s, 1.6 * s), C.ink, { line: 1, off: 0 });
  return g + line(`M${p(3 * f, 114)}Q${p(8 * f, o.glum ? 118 : 110)} ${p(12 * f, 115)}`, C.ink, 2);
}
const svg = (w, h, inside, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round"${more}>${inside}</svg>`;
const save = (name, text) => { fs.writeFileSync(path.join(out, name), text); console.log(name, Math.round(text.length / 1024) + ' KB'); };
const rays = (x, y, a, b, from, to, n) => Array.from({ length: n }, (_, i) => { const t = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return line(`M${x + a * Math.cos(t)} ${y + a * Math.sin(t)}L${x + b * Math.cos(t)} ${y + b * Math.sin(t)}`, C.ink, 3); }).join('');

/* ---------- Home page: one person, one tall hedge ---------- */
{
  const G = 262, LIMIT = 134, d = hedge(226, 40, 122, G, 34);
  let g = shape(disc(352, 62, 34), C.sun, { off: 2 });
  g += shape(d, C.leaf) + cut(190, LIMIT, 200, 140, scribble(d, C.dark, 15, 3));
  g += cut(190, 0, 200, LIMIT, `<path d="${tidy(d)}" fill="${C.pink}"/>` + scribble(d, C.red, 13, 3) + shape(d, null, { stroke: C.red }));
  g += `<path d="M176 ${LIMIT}C230 ${LIMIT - 4} 300 ${LIMIT + 4} 398 ${LIMIT - 1}" fill="none" stroke="${C.ink}" stroke-width="4.500" stroke-dasharray="13 10"/>`;
  g += person(112, G + 2, 1, { jumper: C.sun, hair: C.brown, glum: true, arms: [[[-15, 92], [-30, 74], [-16, 62]], [[15, 92], [34, 104], [23, 128]]] });
  seed++;  // the page draws the ground, in lawn-edge.svg. This keeps the later pictures the same
  save('hero.svg', svg(420, 280, g));
}

// The fence, the cat and the bird come from tools/draw-garden.js. An older fence was drawn here,
// so skip the same random numbers. This keeps the later pictures the same
seed += 48;
for (let i = 0; i < 280; i++) rnd();

/* ---------- Page 2: measuring. Page 3: neighbours talking ---------- */
{
  const G = 262, d = hedge(250, 62, 118, G, 34);
  let g = shape(d, C.leaf) + scribble(d, C.dark, 15, 3);
  g += shape(box(212, 46, 22, G - 46), C.sun, { off: 2 }) + line(Array.from({ length: 10 }, (_, i) => `M212 ${66 + i * 20}h${i % 2 ? 8 : 13}`).join(''), C.ink, 2.4);
  g += person(130, G + 2, 1, { jumper: C.blue, hair: C.ink, arms: [[[-15, 92], [-26, 70], [-2, 66]], [[15, 92], [44, 98], [76, 104]]] });
  g += shape(box(110, G - 86, 32, 40), C.paper, { off: 0, line: 2.6 }) + line(`M116 ${G - 74}h20M116 ${G - 66}h14M116 ${G - 58}h18`, C.ink, 2);
  seed++;
  save('measuring.svg', svg(420, 280, g));
}
{
  const G = 262, d = hedge(28, 186, 364, G, 34);
  let g = person(112, G + 8, 1.2, { half: true, jumper: C.brick, hair: C.ink, arms: [[[-15, 92], [-28, 78], [-26, 64]], [[15, 92], [30, 82], [42, 98]]] });
  g += shape(box(153, 128, 21, 22), C.paper, { off: 0, line: 2.6 }) + line('M174 133q10 1 8 9 -2 4-8 3', C.ink, 2.6);
  g += person(312, G + 8, 1.2, { half: true, look: -1, jumper: C.sun, hair: '#C9CDC6', arms: [[[15, 92], [32, 78], [26, 64]], [[-15, 92], [-34, 98], [-38, 120]]] });
  g += shape(d, C.leaf) + scribble(d, C.dark, 15, 3);
  g += shape('M136 20q0-14 16-14h112q16 0 16 14v28q0 14-16 14h-88l-28 20 5-21q-17-1-17-13z', C.paper, { off: 0 }) + words('cuppa?', 157, 45, 31);
  save('neighbours.svg', svg(420, 280, g));
}

/* ---------- The three answers ---------- */
function answer(name, top, limit, colour, over) {
  const G = 196, d = hedge(206, top, 92, G, 26);
  let g = shape(disc(306, 48, 25), C.sun, { off: 2 }) + house(22, G, .56) + person(166, G + 2, .42, { jumper: C.sun, hair: C.brown, glum: over, arms: [[[-15, 92], [-26, 74], [-14, 60]], [[15, 92], [26, 74], [14, 60]]] });
  g += shape(d, C.leaf) + scribble(d, C.dark, 12, 2.6);
  if (over) g += cut(180, 0, 160, limit, `<path d="${tidy(d)}" fill="${C.pink}"/>` + scribble(d, C.red, 10, 2.8) + shape(d, null, { stroke: C.red }));
  g += `<path d="M142 ${limit}C200 ${limit - 3} 250 ${limit + 3} 340 ${limit}" fill="none" stroke="${colour}" stroke-width="5" stroke-dasharray="12 9"/>` + line(`M6 ${G}Q180 ${G - 4} 350 ${G}`, C.ink, 3);
  save(name, svg(356, 206, g));
}
answer('scene-too-tall.svg', 44, 104, C.red, true);
answer('scene-close.svg', 118, 92, '#8A6100', false);
answer('scene-fine.svg', 144, 72, '#0F5E82', false);

/* ---------- Plants for question 2 ---------- */
{
  const d = hedge(16, 26, 88, 74, 22);
  save('plant-hedge.svg', svg(120, 82, shape(d, C.leaf, { off: 2 }) + scribble(d, C.dark, 10, 2.2) + line('M4 75h112', C.ink, 2.6)));
  const twig = x => `M${x} 74V30M${x} 58l-11-15M${x} 52l11-16M${x} 40l-8-13M${x} 36l7-13M${x - 11} 43v-11M${x + 11} 36v-10`;
  save('plant-bare.svg', svg(120, 82, [24, 48, 72, 96].map(x => line(twig(x), C.brown, 3)).join('') + [[34, 71], [59, 72], [86, 70]].map(([x, y]) => `<path fill="${C.brick}" d="M${x} ${y}q5-6 10 0-5 4-10 0z"/>`).join('') + line('M4 75h112', C.ink, 2.6)));
  save('plant-single.svg', svg(120, 82, shape('M55 74l2-28h7l2 28z', C.brown, { off: 0, line: 2.4 }) + shape('M60 6q22 0 23 19 14 5 8 19-5 11-19 8H46q-15 2-18-9-3-13 10-18Q38 6 60 6z', C.leaf, { off: 2 }) + line('M4 75h112', C.ink, 2.6)));
}

/* ---------- Sixty checks as tally marks: 23 official in ink, 37 of ours in green ---------- */
{
  let g = '';
  for (let i = 0; i < 60; i++) {
    const group = Math.floor(i / 5), k = i % 5, x = 16 + (group % 6) * 92, y = 14 + Math.floor(group / 6) * 92, colour = i < 23 ? C.ink : C.dark;
    g += k < 4 ? line(`M${x + k * 15} ${y + rnd() * 5}L${x + k * 15 + (rnd() - .5) * 6} ${y + 60 + rnd() * 5}`, colour, 5) : line(`M${x - 11} ${y + 48}L${x + 57} ${y + 14}`, colour, 5);
  }
  save('tally.svg', svg(560, 176, g));
}

// The ground, clouds, grass, house, person, fence and 2 m pictures come from tools/draw-garden.js
