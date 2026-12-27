// Gives the three pictures beside the page headings a short entrance. Needs no packages.
// Run it after tools/draw-pictures.js, which draws them without movement. Running it twice does no harm.
// Use: node tools/animate-heroes.js
const fs = require('fs');
const path = require('path');
const img = path.join(__dirname, '..', 'img');

// Each part: a name, and its first and last shape in drawing order. A cut-out group counts as one shape
const GROW = 'grow{0%{transform:scaleY(0)}38%{transform:scaleY(.56)}50%{transform:scaleY(.5)}80%{transform:scaleY(1.05)}100%{transform:scaleY(1)}}';
const PICTURES = {
  'hero.svg': {
    parts: [['sun', 0, 1], ['hedge', 2, 5], ['line', 6, 6], ['person', 7, 27]],
    style: `.sun{animation:rise 1.1s .15s cubic-bezier(.2,.8,.3,1) backwards}.hedge{transform-origin:287px 262px;animation:grow 1.3s .35s ease-in-out backwards,sway 6s 2s ease-in-out infinite alternate}.line{transform-origin:176px 134px;animation:draw .6s 1.55s cubic-bezier(.3,.7,.2,1) backwards}.person{transform-origin:112px 262px;animation:hop .9s .3s cubic-bezier(.3,.7,.3,1) backwards,wonder 5s 2s ease-in-out infinite}@keyframes rise{from{transform:translateY(190px)}}@keyframes ${GROW}@keyframes draw{from{transform:scaleX(0)}}@keyframes hop{0%{transform:translate(-120px,0);opacity:0}30%{transform:translate(-72px,-26px);opacity:1}52%{transform:translate(-44px,0)}76%{transform:translate(-14px,-16px)}100%{transform:none}}@keyframes sway{from{transform:skewX(-.7deg)}to{transform:skewX(.9deg)}}@keyframes wonder{0%,60%,100%{transform:none}72%,86%{transform:rotate(-2.5deg)}}`
  },
  'measuring.svg': {
    parts: [['hedge', 0, 2], ['ruler', 3, 5], ['person', 6, 29]],
    style: `.hedge{transform-origin:309px 262px;animation:grow 1.2s .2s ease-in-out backwards,sway 6s 2s ease-in-out infinite alternate}.ruler{transform-origin:223px 262px;animation:shoot .75s 1.05s cubic-bezier(.3,1.5,.5,1) backwards}.person{transform-origin:130px 262px;animation:hop .9s .25s cubic-bezier(.3,.7,.3,1) backwards}@keyframes ${GROW}@keyframes shoot{from{transform:scaleY(0)}}@keyframes hop{0%{transform:translate(-120px,0);opacity:0}30%{transform:translate(-72px,-26px);opacity:1}52%{transform:translate(-44px,0)}76%{transform:translate(-14px,-16px)}100%{transform:none}}@keyframes sway{from{transform:skewX(-.7deg)}to{transform:skewX(.9deg)}}`
  },
  'neighbours.svg': {
    parts: [['left', 0, 21], ['right', 22, 40, ['wave', 28, 31]], ['hedge', 41, 43], ['bubble', 44, 46]],
    style: `.hedge{transform-origin:210px 262px;animation:lift .8s .1s cubic-bezier(.3,1.4,.5,1) backwards}.left{animation:peek .7s .7s cubic-bezier(.3,1.5,.5,1) backwards}.right{animation:peek .7s 1s cubic-bezier(.3,1.5,.5,1) backwards}.wave{transform-origin:294px 160px;animation:wave .5s 1.7s ease-in-out 5 alternate}.bubble{transform-origin:160px 82px;animation:say .5s 1.45s cubic-bezier(.3,1.6,.5,1) backwards}@keyframes lift{from{transform:scaleY(0)}}@keyframes peek{from{transform:translateY(54px);opacity:0}35%{opacity:1}}@keyframes wave{from{transform:rotate(0)}to{transform:rotate(16deg)}}@keyframes say{from{transform:scale(0)}}`
  }
};

for (const [name, { parts, style }] of Object.entries(PICTURES)) {
  const file = path.join(img, name);
  const text = fs.readFileSync(file, 'utf8').replace(/<style>.*?<\/style>/, '').replace(/<g class="[a-z]+">/g, '').replace(/<\/g><!---->/g, '');
  const [, open, inside] = /^(<svg[^>]*>)([^]*)<\/svg>$/.exec(text.trim());
  // A clipPath belongs to the shape that comes after it
  const shapes = inside.match(/(?:<clipPath.*?<\/clipPath>)?(?:<g clip-path[^>]*>.*?<\/g>|<path[^>]*\/>)/g);
  if (shapes.join('') !== inside) throw new Error(name + ': some shapes were not recognised');
  const last = parts[parts.length - 1][2];
  if (last !== shapes.length - 1) throw new Error(`${name}: expected ${last + 1} shapes, found ${shapes.length}`);
  const group = (label, a, b, within) => `<g class="${label}">` + (within
    ? shapes.slice(a, within[1]).join('') + group(...within) + shapes.slice(within[2] + 1, b + 1).join('')
    : shapes.slice(a, b + 1).join('')) + '</g><!---->';
  fs.writeFileSync(file, `${open}<style>${style}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${parts.map(p => group(...p)).join('')}</svg>`);
  console.log(name, 'moves now');
}
