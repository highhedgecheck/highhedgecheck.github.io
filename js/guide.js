/*
  High Hedge Check: the film and its player.

  A button in the bottom left corner opens it. The player is only the picture, with its buttons on top.
  It can be large or small. It becomes small when someone scrolls, clicks the page or follows a link,
  and it keeps playing on every page. Where there's no room beside the page, the small one is a strip
  along the bottom, so it never lies over a question. The video loads only when someone asks for it.
*/
(function () {
  'use strict';

  var VIDEO = 'video/guide.mp4', WORDS = 'video/guide.vtt', COVER = 'video/guide.jpg';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ICONS = {
    play: 'M8 5v14l11-7z',
    pause: 'M8 5v14M16 5v14',
    again: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500',
    small: 'M3 5h18v14H3zM12 12h6v4h-6z',
    large: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',
    full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
    quiet: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
    words: 'M3 5h18v14H3zM10.500 10.500a2.200 2.200 0 1 0 0 3M17.500 10.500a2.200 2.200 0 1 0 0 3',
    close: 'M6 6l12 12M18 6L6 18'
  };
  var box, launcher, panel, video, track, words, bar, time;
  var buttons = {};
  var opener, openedAt, resting, wantsWords = true;

  function make(tag, attributes) {
    var node = document.createElement(tag);
    Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    [].slice.call(arguments, 2).forEach(function (child) { node.append(child); });
    return node;
  }

  function icon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'icon icon-' + name);
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
  }

  function dress(button, name, label) {
    if (button.dataset.icon === name) return;
    button.dataset.icon = name;
    button.textContent = '';
    button.append(icon(name));
    button.setAttribute('aria-label', label);
    button.title = label;
  }
  function button(name, does) {
    buttons[name] = make('button', { type: 'button', 'class': 'guide-button guide-' + name });
    buttons[name].addEventListener('click', does);
    return buttons[name];
  }

  function isLarge() { return panel && !panel.hidden && panel.classList.contains('large'); }
  function isFull() { return !!document.fullscreenElement; }

  /* ---------- What the buttons show ---------- */

  function clock(seconds) {
    var whole = Math.floor(seconds || 0);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function showState() {
    var ended = video.ended;
    [buttons.play, buttons.middle].forEach(function (b) {
      dress(b, ended ? 'again' : video.paused ? 'play' : 'pause', ended ? 'Play again' : video.paused ? 'Play' : 'Pause');
    });
    dress(buttons.sound, video.muted ? 'quiet' : 'sound', video.muted ? 'Turn the sound on' : 'Turn the sound off');
    panel.classList.toggle('paused', video.paused);
  }

  function showTime() {
    var long = video.duration || 0;
    bar.max = long || 1;
    bar.value = video.currentTime;
    bar.style.setProperty('--played', (long ? video.currentTime / long * 100 : 0) + '%');
    bar.setAttribute('aria-valuetext', clock(video.currentTime) + ' of ' + clock(long));
    time.textContent = clock(video.currentTime) + ' / ' + clock(long);
  }

  // Captions lie over the picture when it's large. The small picture has no room for them
  function showWords() {
    var cue = track.track.activeCues && track.track.activeCues[0];
    words.textContent = cue ? cue.text.replace(/\n/g, ' ') : '';
    words.hidden = !wantsWords || !cue;
    buttons.words.setAttribute('aria-pressed', String(wantsWords));
  }

  // The buttons fade while the film plays, and come back with any movement, tap or key
  function wake() {
    panel.classList.add('awake');
    clearTimeout(resting);
    resting = setTimeout(function () { if (!video.paused) panel.classList.remove('awake'); }, 2600);
  }

  /* ---------- Size ---------- */

  function resize(large) {
    var before = panel.getBoundingClientRect();
    panel.classList.toggle('large', large);
    box.classList.toggle('dim', large);
    document.documentElement.classList.toggle('film-strip', !large);  // the page keeps room for the strip
    dress(buttons.size, large ? 'small' : 'large', large ? 'Make the film small' : 'Make the film large');
    openedAt = window.scrollY;
    wake();
    if (calm.matches || !before.width) return;
    var after = panel.getBoundingClientRect();
    panel.animate([
      { transformOrigin: '0 0', transform: 'translate(' + (before.left - after.left) + 'px,' + (before.top - after.top) + 'px) scale(' + before.width / after.width + ')' },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }

  function fill() {
    if (isFull()) document.exitFullscreen();
    else if (panel.requestFullscreen) panel.requestFullscreen().catch(function () {});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();  // iPhone
  }

  function turn() {
    if (video.paused) video.play().catch(function () {});
    else video.pause();
    wake();
  }

  /* ---------- The player ---------- */

  function build() {
    track = make('track', { kind: 'captions', srclang: 'en-GB', label: 'English', src: WORDS, 'default': '' });
    video = make('video', { poster: COVER, preload: 'metadata', playsinline: '', width: 1280, height: 720 },
      make('source', { src: VIDEO, type: 'video/mp4' }), track);
    words = make('p', { 'class': 'guide-words' });
    bar = make('input', { type: 'range', 'class': 'guide-bar', min: '0', max: '1', step: '0.1', value: '0', 'aria-label': 'Place in the film' });
    time = make('span', { 'class': 'guide-time', 'aria-hidden': 'true' });
    panel = make('section', { 'class': 'guide-panel', 'aria-label': 'Film', tabindex: '-1' },
      video, words,
      make('div', { 'class': 'guide-corner' },
        button('size', function () { if (isFull()) document.exitFullscreen(); resize(!isLarge()); }),
        button('close', hide)),
      button('middle', turn),
      make('div', { 'class': 'guide-controls' }, bar,
        button('play', turn), time,
        button('sound', function () { video.muted = !video.muted; }),
        button('words', function () { wantsWords = !wantsWords; showWords(); }),
        button('full', fill)));
    dress(buttons.close, 'close', 'Close the film');
    dress(buttons.words, 'words', 'Captions');
    dress(buttons.full, 'full', 'Full screen');
    panel.hidden = true;
    box.append(panel);

    track.track.mode = 'hidden';  // the words are drawn by this player, not by the browser
    track.track.addEventListener('cuechange', showWords);
    video.addEventListener('webkitbeginfullscreen', function () { track.track.mode = 'showing'; });
    video.addEventListener('webkitendfullscreen', function () { track.track.mode = 'hidden'; });
    ['play', 'pause', 'ended', 'volumechange'].forEach(function (name) { video.addEventListener(name, showState); });
    ['timeupdate', 'loadedmetadata', 'seeking'].forEach(function (name) { video.addEventListener(name, showTime); });
    ['waiting', 'playing', 'canplay'].forEach(function (name) {
      video.addEventListener(name, function () { panel.classList.toggle('loading-film', name === 'waiting'); });
    });
    video.addEventListener('error', function () {
      words.hidden = false;
      words.textContent = 'The film didn\'t load. Check your connection and try again.';
    }, true);

    bar.addEventListener('input', function () { video.currentTime = Number(bar.value); showTime(); });
    // A mouse click plays or pauses. A first tap on a small screen only brings the buttons back
    video.addEventListener('pointerup', function (event) {
      if (event.pointerType === 'mouse' ? event.button === 0 : panel.classList.contains('awake')) turn();
      else wake();
    });
    ['pointermove', 'focusin', 'keydown'].forEach(function (name) { panel.addEventListener(name, wake); });
    panel.addEventListener('keydown', function (event) {
      if (event.target === panel && (event.key === ' ' || event.key === 'k')) { event.preventDefault(); turn(); }
    });
    document.addEventListener('fullscreenchange', function () { panel.classList.toggle('full', isFull()); });
    showState();
    showTime();
    showWords();
  }

  function open(from) {
    if (!panel) build();
    opener = from;
    panel.hidden = false;
    launcher.hidden = true;
    resize(true);
    panel.focus({ preventScroll: true });
    video.play().catch(function () {});
  }

  function hide() {
    if (isFull()) document.exitFullscreen();
    video.pause();
    panel.hidden = true;
    box.classList.remove('dim');
    document.documentElement.classList.remove('film-strip');
    launcher.hidden = false;
    // Back to where they were. The floating button isn't there in small windows
    var back = [opener, launcher, document.getElementById('main')].filter(function (node) { return node && node.isConnected && node.getClientRects().length; })[0];
    back.focus({ preventScroll: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    launcher = make('button', { type: 'button', 'class': 'guide-open' }, icon('play'),
      make('span', {}, 'Watch the film'));
    box = make('div', { 'class': 'guide', 'data-stays': '' }, launcher);
    document.body.append(box);
    launcher.addEventListener('click', function () { open(launcher); });

    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-guide]');
      if (link) {
        event.preventDefault();
        open(link);
      } else if (isLarge() && !isFull() && event.composedPath().indexOf(box) < 0) resize(false);
    });
    window.addEventListener('scroll', function () {
      if (isLarge() && !isFull() && Math.abs(window.scrollY - openedAt) > 40) resize(false);
    }, { passive: true });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !panel || panel.hidden || isFull() || document.querySelector('dialog[open]')) return;
      if (isLarge()) resize(false);
      else if (panel.contains(document.activeElement)) hide();
    });
  });
})();
