// Draws the pictures that the garden and the page headings are built from, into img/.
// Needs no packages. It cuts the house and the person out of scene-fine.svg, so run draw-pictures.js first if that changes.
// Use: node tools/draw-garden.js
const fs = require('fs');
const path = require('path');
const img = path.join(__dirname, '..', 'img');
const read = name => fs.readFileSync(path.join(img, name), 'utf8');
const save = (name, text) => { fs.writeFileSync(path.join(img, name), text); console.log(name, text.length + ' bytes'); };
const svg = (box, inside, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${more}>${inside}</svg>`;
const ROUND = ' stroke-linecap="round" stroke-linejoin="round"';
const inside = text => text.replace(/^<svg[^>]*>|<\/svg>$/g, '');
let r = 11;
const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;

// House: 7.5 m to the ridge is 124.3 units. Person: 1.7 m is 61 units
const parts = [...read('scene-fine.svg').matchAll(/<path[^>]*\/>/g)].map(m => m[0]);
save('house.svg', svg('8 58 136 140', parts.slice(2, 21).join(''), ROUND));
save('person.svg', svg('149 134 34 66', parts.slice(21, 37).join(''), ROUND));

// The ground under the page headings, with tufts of grass
let blades = '';
for (let x = 20; x < 1920; x += 60 + rnd() * 150) {
  const y = 30 + rnd() * 4;
  blades += `M${x.toFixed(0)} ${y.toFixed(0)}l-3-${(7 + rnd() * 6).toFixed(0)}m6 8l2-${(9 + rnd() * 6).toFixed(0)}`;
}
save('lawn-edge.svg', svg('0 0 1920 60', `<path fill="#D9EABF" d="M0 31C300 26 620 35 960 30s660-4 960 1v40H0z"/><path fill="none" stroke="#17241C" stroke-width="3" d="M-5 31C300 26 620 35 960 30s660-4 965 1"/><path fill="none" stroke="#17241C" stroke-width="2.2" d="${blades}"/>`, ' preserveAspectRatio="xMidYMin slice" stroke-linecap="round"'));

const cloud = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M12 40c-16 0-16-20-1-21 1-15 22-20 31-8 10-12 33-6 33 9 17-1 20 20 3 20z"/>`;
save('clouds.svg', svg('0 0 1200 220', cloud(560, 16, 1) + cloud(1010, 70, 0.8) + cloud(760, 96, 0.65), ' fill="#FFFFFF" fill-opacity=".75"'));

// Grass on the lawn beside the questions
let grass = '';
r = 5;
for (let i = 0; i < 9; i++) grass += `M${(30 + rnd() * 330).toFixed(0)} ${30 + i * 42}l-4-10m8 9l3-12m2 13l8-8`;
save('tufts.svg', svg('0 0 400 420', `<path d="${grass}"/>`, ' fill="none" stroke="#3F8A45" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"'));

save('cross.svg', svg('0 0 24 24', '<path d="M5.5 6Q12 11 18.5 18.5M18.5 5.5Q11 12 5.5 18.5"/>', ' fill="none" stroke="#8F1D1D" stroke-width="3" stroke-linecap="round"'));

// A person beside a hedge, with the 2 m mark. 56 units is a metre
{
  const G = 286, k = 95 / 61;
  const thinner = inside(read('plant-hedge.svg')).replace(/stroke-width="(\d\.?\d*)"/g, (m, w) => `stroke-width="${(w / 2).toFixed(1)}"`);
  const person = inside(read('person.svg')).replace(/stroke-width="3"/g, 'stroke-width="2"');
  save('two-metres.svg', svg('0 0 300 300',
    '<circle cx="258" cy="52" r="28" fill="#FFCB3D"/><path transform="translate(256 50) scale(.875)" d="M-32 0C-31-19-17-33 1-32 19-31 33-17 32 1 31 19 17 32-1 32-19 31-33 18-32-2" fill="none" stroke="#17241C" stroke-width="3"/>' +
    `<g transform="translate(96 ${(G - 74 * 2.35).toFixed(1)}) scale(1.75 2.35)">${thinner}</g>` +
    `<g transform="translate(${(62 - 166 * k).toFixed(1)} ${(G - 196 * k).toFixed(1)}) scale(${k.toFixed(3)})">${person}</g>` +
    `<path d="M14 ${G - 112}C90 ${G - 115} 200 ${G - 109} 292 ${G - 112}" fill="none" stroke="#17241C" stroke-width="4" stroke-dasharray="12 9"/>` +
    `<path d="M0 ${G}Q150 ${G - 5} 300 ${G}V300H0z" fill="#D9EABF"/><path d="M0 ${G}Q150 ${G - 5} 300 ${G}" fill="none" stroke="#17241C" stroke-width="3"/>` +
    `<rect x="12" y="${G - 158}" width="62" height="32" rx="16" fill="#1B6E3F"/><path d="M30 138q6-8 11-1 1 5-11 14h12M49 151v-9M49 144q5-6 7 0v7M56 144q5-6 7 0v7" fill="none" stroke="#FFFFFF" stroke-width="3"/>`, ROUND));
}

/* ---------- Above the footer: a fence, a hedge, and a cat watching a bird ---------- */
{
  // Ten boards, drawn by a slightly shaky pen. The picture repeats, so both ends of each rail meet
  r = 23;
  const shake = n => (rnd() - .5) * 2 * n, f = n => n.toFixed(1);
  const rail = y => `<path fill="#FFFFFF" stroke="none" d="M0 ${y}h440v13H0z"/><path d="M0 ${y}Q110 ${f(y + shake(3))} 220 ${y}T440 ${y}M0 ${y + 13}Q110 ${f(y + 13 + shake(3))} 220 ${y + 13}T440 ${y + 13}"/>`;
  let boards = '';
  for (let i = 0; i < 10; i++) {
    const x = 8 + i * 44, top = 6 + rnd() * 6, lean = shake(1.6);
    const at = (dx, y) => `${f(x + dx + shake(.7))} ${f(y + shake(.7))}`;
    boards += `<path fill="#FFFFFF" d="M${at(0, 114)}L${at(lean, top + 14)}L${at(14 + lean, top)}L${at(28 + lean, top + 14)}L${at(28, 114)}"/>`;
    if (i % 3 === 1) boards += `<path stroke-width="1.6" stroke-opacity=".45" d="M${f(x + 9)} ${f(40 + rnd() * 20)}q2 9 0 ${f(14 + rnd() * 8)}"/>`;
  }
  save('fence.svg', svg('0 0 440 110', rail(28) + rail(70) + boards, ' width="440" height="110" fill="none" stroke="#17241C" stroke-width="2.6"' + ROUND));
}
{
  r = 41;
  let line = 'M0 26', x = 0;
  const bumps = [44, 38, 50, 41, 47, 36, 52, 43, 39, 48, 42];  // adds up to 480
  for (const w of bumps) { line += `q${(w / 2).toFixed(1)}-${(20 + rnd() * 14).toFixed(1)} ${w} 0`; x += w; }
  if (x !== 480) throw new Error('The hedge must be 480 wide');
  let leaves = '';
  for (let i = 0; i < 16; i++) leaves += `M${(10 + i * 29 + rnd() * 12).toFixed(0)} ${(30 + rnd() * 16).toFixed(0)}l9-9`;
  save('hedge-edge.svg', svg('0 0 480 60', `<path fill="#0F4A29" d="${line}V60H0z"/><path stroke="#17241C" stroke-width="3" d="${line}"/><path stroke="#3F8A45" stroke-width="2.6" d="${leaves}"/>`, ' width="480" height="60" fill="none"' + ROUND));
}
{
  // The cat's paws and the bird's feet are at 100, on top of the boards. One round of the story takes 16 seconds
  const style = `
.tail{transform-origin:186px 94px;animation:tail 3.2s ease-in-out infinite alternate}
.head{transform-origin:150px 60px;animation:head 16s ease-in-out infinite}
.eyes ellipse{transform-box:fill-box;transform-origin:center;animation:blink 5.3s infinite}
.look{animation:look 16s ease-in-out infinite}
.bird{animation:fly 16s linear infinite}
.hop{animation:hop 16s linear infinite}
.folded{animation:rest 16s step-end infinite}
.open{opacity:0;animation:rise 16s step-end infinite}
.open path{transform-origin:30px 1px;animation:flap .16s linear infinite alternate}
@keyframes tail{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}
@keyframes blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
@keyframes head{0%,50%,100%{transform:rotate(2deg)}56%{transform:rotate(5deg)}64%{transform:rotate(-1deg) translateY(-2px)}80%{transform:rotate(-3deg)}90%{transform:rotate(3deg)}}
@keyframes look{0%,52%,100%{transform:translate(1.6px,.6px)}60%{transform:translate(2px,-2px)}72%{transform:translate(0,0)}82%{transform:translate(2px,-2px)}}
@keyframes hop{0%,14%,17%,20%,34%,37%,100%{transform:translateY(0)}15.5%,18.500%{transform:translateY(-9px)}35.500%{transform:translateY(-8px)}44%,46%{transform:rotate(-9deg)}45%,47%{transform:rotate(0)}}
@keyframes fly{0%,14%{transform:translate(0,0)}20%,34%{transform:translate(20px,0)}37%,57%{transform:translate(8px,0)}60%{transform:translate(18px,-26px);opacity:1}67%{transform:translate(92px,-74px);opacity:1}68%{transform:translate(104px,-80px);opacity:0}80%{transform:translate(100px,-78px);opacity:0}81%{transform:translate(90px,-70px);opacity:1}88%{transform:translate(6px,-16px)}90%,100%{transform:translate(0,0)}}
@keyframes rest{0%{opacity:1}57%{opacity:0}90%{opacity:1}}
@keyframes rise{0%{opacity:0}57%{opacity:1}90%{opacity:0}}
@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(-.7)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`.replace(/\n/g, '');
  const ink = '#17241C';
  const cat =
    `<path class="tail" fill="none" stroke="${ink}" stroke-width="11" d="M182 93C205 92 215 107 207 123 200 137 206 149 219 148"/>` +
    `<path fill="${ink}" d="M113 101C104 72 122 54 150 54 178 54 195 73 187 101z"/>` +
    '<path fill="#FFFFFF" d="M139 67Q150 60 161 67 163 87 150 93 137 87 139 67z"/>' +
    `<path fill="#FFFFFF" stroke="${ink}" stroke-width="2.6" d="M128 102q-1-11 9-11t9 11zM154 102q-1-11 9-11t9 11z"/>` +
    '<g class="head">' +
    `<path fill="${ink}" d="M126 42C124 35 126 20 126 9 133 11 140 17 143 20Q150 18 157 20C160 17 167 11 174 9 174 20 176 35 174 42 173 57 162 63 150 63 138 63 127 57 126 42z"/>` +
    '<path fill="#F6C9BD" d="M130 24q0-6 0-9 4 2 7 6zM170 24q0-6 0-9-4 2-7 6z"/>' +
    '<g class="eyes" fill="#FFCB3D"><ellipse cx="139.500" cy="38" rx="6" ry="6.5"/><ellipse cx="160.500" cy="38" rx="6" ry="6.5"/></g>' +
    `<g class="look" fill="${ink}"><ellipse cx="139.500" cy="38" rx="2.2" ry="4.6"/><ellipse cx="160.500" cy="38" rx="2.2" ry="4.6"/></g>` +
    '<path fill="#F6C9BD" d="M147 47h6l-3 4z"/><path fill="none" stroke="#F6C9BD" stroke-width="1.5" d="M150 51q-1 4-5 3M150 51q1 4 5 3"/>' +
    `<path fill="none" stroke="${ink}" stroke-width="1.6" d="M125 47l-13-3M126 52l-13 2M175 47l13-3M174 52l13 2"/>` +
    '<path fill="none" stroke="#6FB257" stroke-width="5" d="M133 62Q150 70 167 62"/><circle cx="150" cy="69" r="3.6" fill="#FFCB3D"/></g>';
  const bird =
    '<g class="bird"><g class="hop" style="transform-origin:290px 100px"><g transform="translate(322 80) scale(-1.15 1.15)">' +
    `<path fill="none" stroke="${ink}" stroke-width="2" d="M30 11v6.500M37 11v6.500"/>` +
    `<path fill="#C8603F" stroke="${ink}" stroke-width="2.4" d="M0 0l16 4q3-13 15-13 3-9 11-8 8 2 7 10l9 3-9 3q-2 13-17 13-14 0-18-9z"/>` +
    `<path fill="#FFCB3D" stroke="${ink}" stroke-width="1.6" d="M49-8l9 3-9 3z"/><circle cx="42" cy="-10" r="2" fill="${ink}"/>` +
    `<path class="folded" fill="#A84A2C" stroke="${ink}" stroke-width="2" d="M12 2q9-10 22-6 0 12-12 12-7 0-10-6z"/>` +
    `<g class="open"><path fill="#A84A2C" stroke="${ink}" stroke-width="2" d="M22 1Q10-14 14-26 34-20 36 0z"/></g></g></g></g>`;
  save('cat-and-bird.svg', svg('0 0 420 170', `<style>${style}</style>` + cat + bird, ' width="420" height="170"' + ROUND));
}
