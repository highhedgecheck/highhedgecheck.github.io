/*
  High Hedge Check: the film.

  A button in the bottom left corner opens it. The video can be large or small. It becomes
  small when someone scrolls, clicks the page or follows a link, and it keeps playing on every page.
  The video loads only when someone asks for it.
*/
(function () {
  'use strict';

  var VIDEO = 'video/guide.mp4', WORDS = 'video/guide.vtt', COVER = 'video/guide.jpg';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ICONS = {
    play: 'M7 4.500v15l12-7.500z',
    pause: 'M8 5v14M16 5v14',
    small: 'M20 4l-7 7M13 5v6h6M4 20l7-7M11 19v-6H5',
    large: 'M13 11l7-7M14 4h6v6M11 13l-7 7M10 20H4v-6',
    close: 'M5 5l14 14M19 5L5 19'
  };
  var box, launcher, panel, video, words, playButton, sizeButton, track, opener, openedAt;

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
    button.textContent = '';
    button.append(icon(name));
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function isLarge() { return panel && !panel.hidden && panel.classList.contains('large'); }

  function resize(large) {
    var before = panel.getBoundingClientRect();
    panel.classList.toggle('large', large);
    box.classList.toggle('dim', large);
    video.controls = large;
    dress(sizeButton, large ? 'small' : 'large', large ? 'Make the video small' : 'Make the video large');
    openedAt = window.scrollY;
    if (calm.matches || !before.width) return;
    var after = panel.getBoundingClientRect();
    panel.animate([
      { transformOrigin: '0 0', transform: 'translate(' + (before.left - after.left) + 'px,' + (before.top - after.top) + 'px) scale(' + before.width / after.width + ')' },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }

  function playing() {
    dress(playButton, video.paused ? 'play' : 'pause', video.paused ? 'Play' : 'Pause');
    panel.classList.toggle('paused', video.paused);
  }

  function turn() {
    if (video.paused) video.play().catch(function () {});
    else video.pause();
  }

  // The words sit under the picture, so they can be read at any size
  function showWords() {
    var cue = track.track.activeCues && track.track.activeCues[0];
    words.textContent = cue ? cue.text.replace(/\n/g, ' ') : '';
  }

  function build() {
    track = make('track', { kind: 'captions', srclang: 'en-GB', label: 'English', src: WORDS, 'default': '' });
    video = make('video', { poster: COVER, preload: 'metadata', playsinline: '', width: 1280, height: 720 },
      make('source', { src: VIDEO, type: 'video/mp4' }), track);
    words = make('p', { 'class': 'guide-words' });
    playButton = make('button', { type: 'button', 'class': 'guide-button guide-play' });
    sizeButton = make('button', { type: 'button', 'class': 'guide-button' });
    var close = make('button', { type: 'button', 'class': 'guide-button' });
    dress(close, 'close', 'Close the video');
    panel = make('section', { 'class': 'guide-panel', 'aria-label': 'Film', tabindex: '-1' },
      make('div', { 'class': 'guide-top' }, make('strong', {}, 'The story of the line'), playButton, sizeButton, close),
      make('div', { 'class': 'guide-screen' }, video), words);
    panel.hidden = true;
    box.append(panel);

    track.track.mode = 'hidden';
    track.track.addEventListener('cuechange', showWords);
    // In full screen the words under the picture can't be seen, so the browser shows them
    document.addEventListener('fullscreenchange', function () {
      track.track.mode = document.fullscreenElement === video ? 'showing' : 'hidden';
    });
    video.addEventListener('webkitbeginfullscreen', function () { track.track.mode = 'showing'; });
    video.addEventListener('webkitendfullscreen', function () { track.track.mode = 'hidden'; });
    ['play', 'pause', 'ended'].forEach(function (name) { video.addEventListener(name, playing); });
    video.addEventListener('click', function () { if (!isLarge()) turn(); });
    video.addEventListener('error', function () { words.textContent = 'The video didn\'t load. Check your connection and try again.'; }, true);
    playButton.addEventListener('click', turn);
    sizeButton.addEventListener('click', function () { resize(!isLarge()); });
    close.addEventListener('click', hide);
    playing();
  }

  function open(from) {
    if (!panel) build();
    opener = from;
    panel.hidden = false;
    launcher.hidden = true;
    resize(true);
    panel.focus({ preventScroll: true });
    if (video.ended) video.currentTime = 0;
    video.play().catch(function () {});
  }

  function hide() {
    video.pause();
    panel.hidden = true;
    box.classList.remove('dim');
    launcher.hidden = false;
    (opener && opener.isConnected ? opener : launcher).focus({ preventScroll: true });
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
      } else if (isLarge() && event.composedPath().indexOf(box) < 0) resize(false);
    });
    window.addEventListener('scroll', function () {
      if (isLarge() && !document.fullscreenElement && Math.abs(window.scrollY - openedAt) > 40) resize(false);
    }, { passive: true });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || !panel || panel.hidden || document.fullscreenElement || document.querySelector('dialog[open]')) return;
      if (isLarge()) resize(false);
      else if (panel.contains(document.activeElement)) hide();
    });
  });
})();
