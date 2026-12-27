/*
  High Hedge Check: the bird that passes the page on.

  A bird waits in the bottom left corner, under the film button. Windows without room beside the page have
  it in the page instead: beside the answer and in the footer. Press it and it offers ways to send the page. When something is sent or copied, the card closes and the bird flies off with the letter. The links are plain links: nothing is
  loaded from other sites, and nothing is sent until someone chooses to.
*/
var Share = (function () {
  'use strict';

  var SAYS = {
    '': 'How tall is too tall? A free UK hedge calculator: five questions, one answer.',
    'rules.html': 'How high can a hedge be between neighbours? The UK rules in plain words.',
    'how-it-works.html': 'How to work out if a hedge is too tall, step by step.'
  };
  var BIRD = '<svg class="bird" viewBox="-12 -34 84 66" aria-hidden="true" focusable="false">' +
    '<g class="bird-all"><path class="bird-legs" d="M30 11v9M37 11v9"/>' +
    '<path class="bird-body" d="M0 0l16 4q3-13 15-13 3-9 11-8 8 2 7 10v3q-2 16-18 16-14 0-18-9z"/>' +
    '<path class="bird-wing" d="M12 2q9-10 22-6 0 12-12 12-7 0-10-6z"/>' +
    '<path class="bird-beak" d="M49-8l9 3-9 3z"/><circle class="bird-eye" cx="42" cy="-10" r="2"/>' +
    '<g class="bird-letter"><path d="M50-4h20v14H50z"/><path d="M50-4l10 8 10-8"/></g></g></svg>';
  var ICONS = {
    copy: 'M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',
    whatsapp: 'M4 20l1.300-4A8 8 0 1 1 8.500 19zM9 9.500c0 3 2.500 5.500 5.500 5.500l1-1.500-2-1-1 .8c-1-.4-1.800-1.200-2.200-2.200l.8-1-1-2z',
    close: 'M6 6l12 12M18 6L6 18',
    email: 'M3 6h18v12H3zM3 6l9 7 9-7'
  };
  // Marks that are filled in, not drawn as lines
  var SOLID = {
    facebook: 'M14 24V13.700h3.800l.6-4.200H14V6.800c0-1.200.6-2.100 2.300-2.100h2.200V1.200A20 20 0 0 0 15.300 1C12 1 9.700 3 9.700 6.400v3.100H6v4.200h3.700V24z',
    x: 'M18.900 1.200h3.700l-8 9.200L24 22.800h-7.400l-5.800-7.500-6.600 7.500H.5l8.600-9.800L0 1.200h7.600l5.200 6.900zM17.600 20.600h2L6.500 3.200H4.300z'
  };
  var box, button, card, note, said, busy;
  var used;  // the bird that was pressed last: the floating one, or one in the page

  function make(tag, attributes) {
    var node = document.createElement(tag);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    [].slice.call(arguments, 2).forEach(function (child) { node.append(child); });
    return node;
  }
  function drawn(markup) { return document.importNode(new DOMParser().parseFromString(markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement, true); }
  function icon(name) { return drawn('<svg class="icon' + (SOLID[name] ? ' icon-solid' : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + (SOLID[name] || ICONS[name]) + '"/></svg>'); }

  function page() {
    var url = document.querySelector('link[rel=canonical]').href;
    return { url: url, title: document.title, text: SAYS[url.replace(/^.*\//, '')] || SAYS[''] };
  }

  // Off with the letter, over the hedge and home again
  function fly(words) {
    clearTimeout(busy);
    var bird = used, place = bird.getBoundingClientRect(), floats = bird === button;
    said.textContent = words || '';
    // Beside the floating button, folded or not. Above a bird in the page
    said.style.left = (floats ? place.right + 10 : place.left) + 'px';
    said.style.bottom = floats ? '' : Math.max(12, window.innerHeight - place.top + 12) + 'px';
    document.querySelectorAll('.away').forEach(function (node) { node.classList.remove('away'); });
    void bird.offsetWidth;  // so the flight starts again if it's already in the air
    bird.classList.add('away');
    busy = setTimeout(function () { bird.classList.remove('away'); said.textContent = ''; }, 3200);
  }

  function show(yes) {
    card.hidden = !yes;
    used.setAttribute('aria-expanded', String(yes));
    if (!yes) return;
    var p = page(), both = encodeURIComponent(p.text + ' ' + p.url);
    card.querySelector('.to-whatsapp').href = 'https://wa.me/?text=' + both;
    card.querySelector('.to-facebook').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(p.url);
    card.querySelector('.to-x').href = 'https://x.com/intent/post?text=' + encodeURIComponent(p.text) + '&url=' + encodeURIComponent(p.url);
    card.querySelector('.to-email').href = 'mailto:?subject=' + encodeURIComponent(p.title) + '&body=' + both;
    note.textContent = '';
  }

  function close() { show(false); used.focus({ preventScroll: true }); }

  function press() {
    if (!card.hidden) { show(false); if (used === this) return; }
    used = this;
    // Phones have their own list of places to send things
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      fly();
      navigator.share(page()).catch(function (error) { if (error.name !== 'AbortError') show(true); });
      return;
    }
    show(true);
    card.querySelector('li button').focus();
  }

  function copy() {
    var url = page().url;
    var done = navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject();
    done.then(function () {
      close();  // so nothing hides the flight
      fly('Link copied. Off it goes!');
    }).catch(function () { note.textContent = 'Copy this link: ' + url; });
  }

  function makeButton(look) {
    var node = make('button', { type: 'button', 'class': look, 'aria-expanded': 'false', 'aria-controls': 'share-card' },
      make('span', { 'class': 'share-perch' }, drawn(BIRD)), make('span', { 'class': 'share-words' }, 'Tell a neighbour'));
    node.title = 'Share this page';
    node.addEventListener('click', press);
    return node;
  }

  document.addEventListener('DOMContentLoaded', function () {
    used = button = makeButton('share-open');
    note = make('p', { 'class': 'share-note', role: 'status' });

    var list = make('ul', {}), first = make('button', { type: 'button' }, icon('copy'), 'Copy link');
    first.addEventListener('click', copy);
    list.append(make('li', {}, first));
    [['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['x', 'X'], ['email', 'Email']].forEach(function (way) {
      var link = make('a', { 'class': 'to-' + way[0], href: '#' }, icon(way[0]), way[1]);
      if (way[0] !== 'email') { link.target = '_blank'; link.rel = 'noopener'; link.append(make('span', { 'class': 'vh' }, ' (opens in a new tab)')); }
      link.addEventListener('click', function () { show(false); fly(); });
      list.append(make('li', {}, link));
    });
    said = make('p', { 'class': 'share-said', role: 'status' });
    var shut = make('button', { type: 'button', 'class': 'share-close', 'aria-label': 'Close' }, icon('close'));
    shut.addEventListener('click', close);
    card = make('div', { id: 'share-card', 'class': 'share-card', role: 'group', 'aria-label': 'Share this page' },
      make('strong', {}, 'Pass it over the fence'), make('p', {}, 'The bird will take this page to a neighbour or a friend.'), list, note, shut);
    card.hidden = true;

    box = make('div', { 'class': 'share', 'data-stays': '' }, card, button, said);
    document.body.append(box);
    // Every page has its own footer, so each one gets its bird when the page is first shown
    Site.ready('.footer-extras', function () { document.querySelector('.footer-extras').append(makeButton('share-here')); });
    document.addEventListener('click', function (event) { if (!card.hidden && event.composedPath().indexOf(box) < 0 && event.composedPath().indexOf(used) < 0) show(false); });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !card.hidden) close();
    });
  });

  return { button: function () { return makeButton('share-here button-quiet'); } };
})();
