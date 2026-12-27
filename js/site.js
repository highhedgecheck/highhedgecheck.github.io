/*
  High Hedge Check: what every page shares.

  - Moves between the site's pages without a full reload, so the video guide keeps playing.
  - The menu on small screens, the "On this page" list and the movement on scroll.

  Without JavaScript the links, the lists and the pages all work in the normal way.
*/
var Site = (function () {
  'use strict';

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 59.99rem)');
  document.documentElement.classList.add('js');

  /* ---------- Scripts that belong to one page ---------- */

  // A page's script starts once, the first time the thing it works on is on the screen
  var starters = [];
  function startScripts() {
    starters.forEach(function (starter) {
      var node = document.querySelector(starter.selector);
      if (!node || starter.started.indexOf(node) >= 0) return;
      starter.started.push(node);
      starter.start();
    });
  }
  function ready(selector, start) {
    starters.push({ selector: selector, start: start, started: [] });
    startScripts();
  }

  /* ---------- Moving between pages ---------- */

  var pages = {};       // pages already seen, kept as they were, with any answers still in the form
  var here;             // the page on the screen
  var positions = {};   // how far down each step of the history was
  var place;            // the current step of the history
  var steps = 0;
  var latest = 0;       // only the newest click counts
  var announcer;

  function keyOf(url) { return url.pathname.replace(/index\.html$/, ''); }
  function isPage(url) {
    var folder = here.key.replace(/[^/]*$/, '');
    return url.origin === location.origin && url.pathname.indexOf(folder) === 0 &&
      /^([\w-]+\.html)?$/.test(url.pathname.slice(folder.length));
  }
  function newPlace() { return Date.now() + '-' + (steps += 1); }

  function describe(doc, key) {
    return {
      key: key,
      title: doc.title,
      nodes: [].filter.call(doc.body.children, function (node) { return !node.hasAttribute('data-stays'); }),
      scripts: [].map.call(doc.querySelectorAll('head script[src]'), function (script) { return script.getAttribute('src'); }),
      head: ['meta[name=description]', 'link[rel=canonical]'].map(function (selector) {
        var node = doc.querySelector(selector);
        return [selector, node.content !== undefined ? 'content' : 'href', node.getAttribute(node.content !== undefined ? 'content' : 'href')];
      })
    };
  }

  function load(url) {
    var key = keyOf(url);
    if (!pages[key]) {
      pages[key] = fetch(url.pathname).then(function (response) {
        if (!response.ok) throw new Error('No page');
        return response.text();
      }).then(function (text) {
        return describe(new DOMParser().parseFromString(text, 'text/html'), key);
      });
      pages[key].catch(function () { delete pages[key]; });
    }
    return pages[key];
  }

  // Adds the scripts a page needs that aren't here yet, in order
  function addScripts(page) {
    return Promise.all(page.scripts.filter(function (src) {
      return !document.querySelector('head script[src="' + src + '"]');
    }).map(function (src) {
      return new Promise(function (done) {
        var script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.onload = script.onerror = done;
        document.head.append(script);
      });
    }));
  }

  function toHash(hash) {
    var target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target || target.tagName === 'DIALOG') return false;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    return true;
  }

  function show(page, url, down) {
    var stays = document.querySelector('body > [data-stays]');
    here.nodes.forEach(function (node) {
      if (node.tagName === 'DIALOG' && node.open) node.close();
      node.remove();
    });
    here = page;
    document.documentElement.classList.add('moved');  // the header doesn't drop in again
    page.nodes.forEach(function (node) { document.body.insertBefore(node, stays); });
    document.title = page.title;
    page.head.forEach(function (part) { document.querySelector(part[0]).setAttribute(part[1], part[2]); });

    prepare(page);
    if (down === undefined) { if (!toHash(url.hash)) window.scrollTo({ top: 0, behavior: 'instant' }); }
    else window.scrollTo({ top: down, behavior: 'instant' });
    var main = document.getElementById('main');
    main.focus({ preventScroll: true });
    if (!calm.matches) {
      ['main'].forEach(function (selector) {
        document.querySelector(selector).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      });
    }
    announcer.textContent = page.title;
    look();

    addScripts(page).then(function () {
      if (here !== page) return;
      startScripts();
      // Lets the contact form open from its address, as it does on a full load
      window.dispatchEvent(new Event('hashchange'));
    });
  }

  function visit(url, down, back) {
    var ticket = latest += 1;
    var slow = setTimeout(function () { document.documentElement.classList.add('loading'); }, 200);
    function finished() { clearTimeout(slow); document.documentElement.classList.remove('loading'); }
    load(url).then(function (page) {
      finished();
      if (ticket !== latest) return;
      if (!back) {
        positions[place] = window.scrollY;
        place = newPlace();
        history.pushState({ at: place }, '', url.href);
      }
      show(page, url, down);
    }).catch(function () {
      finished();
      if (ticket === latest) location.href = url.href;  // the normal way, if anything goes wrong
    });
  }

  function linkIn(event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return null;
    var url = new URL(link.href);
    return isPage(url) ? url : null;
  }

  function follow(event) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var url = linkIn(event);
    if (!url) return;
    if (keyOf(url) !== here.key) {
      event.preventDefault();
      visit(url);
    } else if (!url.hash) {
      event.preventDefault();
      window.scrollTo({ top: 0 });
    }  // a place on this page: the browser goes there itself
  }

  function step() {
    var url = new URL(location.href);
    var at = history.state && history.state.at;
    if (keyOf(url) === here.key) {
      latest += 1;
      if (!at) history.replaceState({ at: at = newPlace() }, '');
      place = at;
      return;
    }
    place = at || newPlace();
    visit(url, positions[place], true);
  }

  /* ---------- The menu on small screens ---------- */

  function menuClicks(event) {
    var menu = document.getElementById('menu');
    if (event.target.closest('.menu-button')) menu.showModal();
    // The close button, a link, or the dark area outside the menu
    else if (event.target === menu || (menu.contains(event.target) && event.target.closest('.x, a'))) menu.close();
  }

  /* ---------- "On this page" ---------- */

  function prepareContents(page) {
    var nav = document.querySelector('.contents');
    if (!nav) return;
    var links = [].slice.call(nav.querySelectorAll('a'));
    var list = nav.querySelector('ul');
    var heading = nav.querySelector('h2');
    list.id = 'contents-list';

    // On phones and tablets the list folds into one bar, which says where you are
    var button = document.createElement('button');
    var label = document.createElement('span'), now = document.createElement('span');
    button.type = 'button';
    button.className = 'contents-button';
    button.setAttribute('aria-controls', list.id);
    label.className = 'contents-label';
    label.textContent = heading.textContent;
    now.className = 'contents-now';
    now.textContent = links[0].textContent;
    button.append(label, ' ', now);
    heading.after(button);

    function open(yes) {
      nav.classList.toggle('open', yes);
      button.setAttribute('aria-expanded', String(yes));
    }
    open(false);
    button.addEventListener('click', function () { open(!nav.classList.contains('open')); });
    nav.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('open')) { open(false); button.focus(); }
    });
    list.addEventListener('click', function (event) { if (event.target.closest('a')) open(false); });
    page.closeContents = function (event) { if (!nav.contains(event.target)) open(false); };

    page.contents = links.map(function (link) {
      return { link: link, heading: document.getElementById(link.hash.slice(1)) };
    });
    page.contentsNow = now;
    page.contentsBar = nav;
  }

  // Marks the part of the page being read
  function look() {
    if (!here || !here.contents) return;
    here.contentsBar.classList.toggle('stuck', here.contentsBar.getBoundingClientRect().top <= 0);
    var line = window.innerHeight * (narrow.matches ? 0.3 : 0.35), current = here.contents[0];
    here.contents.forEach(function (item) { if (item.heading.getBoundingClientRect().top <= line) current = item; });
    if (current === here.current) return;
    here.current = current;
    here.contents.forEach(function (item) {
      if (item === current) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
    here.contentsNow.textContent = current.link.textContent;
  }

  /* ---------- Movement on scroll ---------- */

  var MOVES = '.article > *, .band-head, .answers > li, .working > *, .asks, .band .links, .two h2, .footer-start, .footer-main > *';
  var watcher = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var above = entry.boundingClientRect.bottom < 0;
      if (!entry.isIntersecting && !above) return;
      watcher.unobserve(entry.target);
      entry.target.classList.remove('wait');
      if (!above) entry.target.classList.add('arrive');
    });
  }, { rootMargin: '0px 0px -7% 0px' });

  // Only things still below the screen wait. What is already in view stays put
  function prepareMovement() {
    if (!watcher || calm.matches) return;
    document.querySelectorAll(MOVES).forEach(function (node) {
      if (node.getBoundingClientRect().top < window.innerHeight * 0.93) return;
      node.classList.add('wait');
      watcher.observe(node);
    });
  }

  function prepare(page) {
    if (page.prepared) return;
    page.prepared = true;
    prepareContents(page);
    prepareMovement();
  }

  /* ---------- Start ---------- */

  document.addEventListener('DOMContentLoaded', function () {
    var url = new URL(location.href);
    here = describe(document, keyOf(url));
    pages[here.key] = Promise.resolve(here);
    place = (history.state && history.state.at) || newPlace();
    history.replaceState({ at: place }, '');

    announcer = document.createElement('p');
    announcer.className = 'vh';
    announcer.setAttribute('role', 'status');
    announcer.setAttribute('data-stays', '');
    document.body.append(announcer);

    prepare(here);
    look();

    document.addEventListener('click', menuClicks);
    document.addEventListener('click', function (event) { if (here.closeContents) here.closeContents(event); });
    // A menu left open while the window grows would cover the wide layout
    window.matchMedia('(min-width: 48rem)').addEventListener('change', function () { document.getElementById('menu').close(); });

    var waiting = false;
    window.addEventListener('scroll', function () {
      positions[place] = window.scrollY;
      document.documentElement.classList.toggle('scrolled', window.scrollY > 300);  // the corner buttons fold their words
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () { waiting = false; look(); });
    }, { passive: true });
    window.addEventListener('resize', look);

    if (!window.fetch || !history.pushState || !/^http/.test(location.protocol)) return;
    document.addEventListener('click', follow);
    // Pointing at a link fetches its page, so the click feels instant
    document.addEventListener('pointerover', function (event) {
      var url = linkIn(event);
      if (url && keyOf(url) !== here.key) load(url).catch(function () {});
    });
    window.addEventListener('popstate', step);
  });

  return { ready: ready };
})();
