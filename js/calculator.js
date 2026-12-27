/*
  High Hedge Check: the form on the home page.

  Reads the answers, asks hedge.js for the sums, and shows the result in words.
  Nothing typed here is stored or sent anywhere.
*/
Site.ready('#calculator', function () {
  'use strict';

  var form = document.getElementById('calculator');
  var result = document.getElementById('result');
  var resultHeading = document.getElementById('result-heading');
  var resultBody = document.getElementById('result-body');
  var stale = document.getElementById('stale');
  var formMessage = document.getElementById('form-message');
  var windowList = document.getElementById('windows');
  var windowTemplate = document.getElementById('window-template');
  var windowCount = 0;

  var DIRECTION_NAMES = {
    N: 'north', NE: 'north-east', E: 'east', SE: 'south-east',
    S: 'south', SW: 'south-west', W: 'west', NW: 'north-west'
  };

  /* ---------- Small helpers ---------- */

  function byId(id) { return document.getElementById(id); }

  function picked(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : '';
  }

  // Makes an element. Text is always added as text, never as HTML.
  function make(tag, attributes) {
    var node = document.createElement(tag);
    Object.keys(attributes || {}).forEach(function (key) { node.setAttribute(key, attributes[key]); });
    [].slice.call(arguments, 2).forEach(function (child) { node.append(child); });
    return node;
  }

  // Understands "3.5", "3,5", "3.5 m" and "1,200". Returns NaN for anything else.
  function readNumber(text) {
    var clean = text.trim().toLowerCase().replace(/\s*(m|m2|m²|metres?|meters?|square metres?)$/, '');
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(clean)) clean = clean.replace(/,/g, '');
    else clean = clean.replace(',', '.');
    return /^(\d+\.?\d*|\.\d+)$/.test(clean) ? parseFloat(clean) : NaN;
  }

  function number(value) { return String(Number(value.toFixed(2))); }
  function metres(value) { return number(value) + '\u00a0m'; }  // keeps the number and unit together

  function feet(value) {
    var inches = Math.round(value / 0.0254);
    var whole = Math.floor(inches / 12);
    return whole + '\u00a0ft' + (inches % 12 ? ' ' + (inches % 12) + '\u00a0in' : '');
  }

  function both(value) { return metres(value) + ' (' + feet(value) + ')'; }

  /* ---------- Showing and hiding parts of the form ---------- */

  // Numbers fill in as the questions are answered
  function updateNumbers() {
    var odd = byId('odd').checked;
    function filled(id) { return readNumber(byId(id).value) > 0; }
    form.querySelectorAll('.question').forEach(function (question) {
      var input = question.querySelector('input');
      question.classList.toggle('answered', input.type === 'radio' ? !!picked(input.name)
        : input.id === 'depth' && odd ? filled('area') && filled('length') : filled(input.id));
    });
  }

  // Feet beside the height, and both drawings
  function updatePicture() {
    var height = readNumber(byId('height').value);
    var length = readNumber(byId('depth').value);
    var ok = height > 0 && height <= 40;
    byId('height-feet').textContent = ok ? 'About ' + feet(height) : '';
    var view = {
      height: ok ? height : 0,
      direction: picked('direction'),
      plants: picked('plants'),
      length: !byId('odd').checked && length > 0 && length <= 500 ? length : 0
    };
    if (view.height) view.heightText = metres(height);
    if (view.length) view.lengthText = metres(length);
    Garden.draw(byId('height-picture'), view);
    Garden.draw(byId('side-picture'), view);
  }

  function updateDirection() {
    var direction = picked('direction');
    if (direction) byId('needle').setAttribute('transform', 'rotate(' + Hedge.bearingOf(direction) + ')');
    else byId('needle').removeAttribute('transform');
    byId('compass-says').textContent = direction ? 'You look ' + DIRECTION_NAMES[direction] + ' to the hedge' : '';
  }

  function updateGarden() {
    var odd = byId('odd').checked;
    byId('odd-fields').hidden = !odd;
    byId('depth').closest('.unit').hidden = odd;
    byId('depth-off').hidden = !odd;
    byId('slope-fields').hidden = picked('slope') === 'level';

    var length = odd
      ? Hedge.gardenDepth({ area: readNumber(byId('area').value), hedgeLength: readNumber(byId('length').value) })
      : readNumber(byId('depth').value);
    byId('slope-point').textContent = length > 0 && isFinite(length)
      ? ', which is about ' + number(Math.round(length / 3 * 10) / 10) + ' m from the boundary' : '';
  }

  // The winter sun rule needs the window's direction in only two cases:
  // a hedge at 45 degrees that lies to the south-east or south-west.
  function facingChoices(position) {
    if (position !== '45') return null;
    if (picked('direction') === 'SE') return [['90', 'About east'], ['180', 'About south']];
    if (picked('direction') === 'SW') return [['270', 'About west'], ['180', 'About south']];
    return null;
  }

  function updateWindow(box) {
    var id = box.id;
    var choices = facingChoices(byId(id + '-position').value);
    var select = byId(id + '-facing');
    box.querySelector('.facing').hidden = !choices;
    var wanted = choices ? choices.map(function (c) { return c[0]; }).join() : '';
    if (select.dataset.choices !== wanted) {
      select.dataset.choices = wanted;
      select.textContent = '';
      if (choices) {
        [['', 'Choose one']].concat(choices).forEach(function (c) {
          select.append(make('option', { value: c[0] }, c[1]));
        });
      }
    }
    box.querySelector('.level-by').hidden = byId(id + '-level').value === 'level';
  }

  function windowBoxes() { return [].slice.call(windowList.children); }

  function renumberWindows() {
    windowBoxes().forEach(function (box, i) {
      box.querySelector('legend').textContent = 'Window ' + (i + 1);
      box.querySelector('.remove').textContent = 'Remove window ' + (i + 1);
    });
    byId('add-window').textContent = windowList.children.length ? 'Add another window' : 'Add a window';
  }

  function addWindow() {
    windowCount += 1;
    var box = windowTemplate.content.cloneNode(true).firstElementChild;
    box.id = 'w' + windowCount;
    ['id', 'for', 'aria-describedby'].forEach(function (name) {
      box.querySelectorAll('[' + name + ']').forEach(function (node) {
        node.setAttribute(name, node.getAttribute(name).replace('#', windowCount));
      });
    });
    box.querySelector('.remove').addEventListener('click', function () {
      box.remove();
      renumberWindows();
      answersChanged();
      byId('add-window').focus();
    });
    windowList.append(box);
    renumberWindows();
    updateWindow(box);
    answersChanged();
    box.querySelector('legend').focus();
  }

  function updateAll() {
    updateNumbers();
    updatePicture();
    updateDirection();
    updateGarden();
    windowBoxes().forEach(updateWindow);
  }

  // An old result must never sit beside new answers
  function answersChanged() {
    if (result.hidden) return;
    result.hidden = true;
    stale.textContent = 'You changed an answer. Check the hedge again to see the new result.';
  }

  /* ---------- Errors ---------- */

  function clearErrors() {
    form.querySelectorAll('.error').forEach(function (node) { node.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (node) { node.removeAttribute('aria-invalid'); });
    form.querySelectorAll('[data-described]').forEach(function (node) {
      if (node.dataset.described) node.setAttribute('aria-describedby', node.dataset.described);
      else node.removeAttribute('aria-describedby');
      delete node.dataset.described;
    });
    formMessage.textContent = '';
  }

  // Once an answer changes, its old error no longer applies
  function clearErrorFor(input) {
    var field = byId(input.id + '-error') ? input : input.closest('fieldset[id^="q-"]');
    var error = field && byId(field.id + '-error');
    if (!error) return;
    error.remove();
    var node = field === input ? input : field.querySelector('input');
    node.removeAttribute('aria-invalid');
    if (node.dataset.described) node.setAttribute('aria-describedby', node.dataset.described);
    else node.removeAttribute('aria-describedby');
    delete node.dataset.described;
    if (!form.querySelector('.error')) formMessage.textContent = '';
  }

  function describeWith(node, errorId) {
    var before = node.getAttribute('aria-describedby') || '';
    node.dataset.described = before;
    node.setAttribute('aria-describedby', (errorId + ' ' + before).trim());
  }

  // "field" is an input, a select, or a fieldset of radio buttons
  function showError(field, message) {
    var error = make('p', { 'class': 'error', id: field.id + '-error' }, message);
    var focus = field;
    if (field.tagName === 'FIELDSET') {
      focus = field.querySelector('input');
      field.querySelector('.choices, .compass').before(error);
    } else {
      (field.closest('.unit') || field).before(error);
      field.setAttribute('aria-invalid', 'true');
    }
    describeWith(focus, error.id);
    return focus;
  }

  function showErrors(errors) {
    var nodes = errors.map(function (e) { return showError(e.field, e.message); });
    // A folded section would hide its own error
    if (nodes.some(function (node) { return byId('more').contains(node); })) byId('more').open = true;
    formMessage.textContent = errors.length === 1
      ? 'One answer needs a look before we can check the hedge.'
      : errors.length + ' answers need a look before we can check the hedge.';
    nodes[0].focus();
  }

  /* ---------- Reading the answers ---------- */

  function Reader() { this.errors = []; }

  Reader.prototype.choice = function (name, fieldsetId, message) {
    var value = picked(name);
    if (!value) this.errors.push({ field: byId(fieldsetId), message: message });
    return value;
  };

  Reader.prototype.select = function (id, message) {
    var value = byId(id).value;
    if (!value) this.errors.push({ field: byId(id), message: message });
    return value;
  };

  // rules: empty (message, or leave out if the field is optional), max, tooBig, zero (allowed or not)
  Reader.prototype.number = function (id, rules) {
    var field = byId(id);
    var text = field.value.trim();
    if (!text && !rules.empty) return 0;
    var value = readNumber(text);
    var message = '';
    if (!text) message = rules.empty;
    else if (isNaN(value)) message = 'Use a number on its own, such as 3.5.';
    else if (value === 0 && !rules.zero) message = 'Enter a number above 0.';
    else if (value > rules.max) message = rules.tooBig;
    if (message) this.errors.push({ field: field, message: message });
    return value;
  };

  function signed(kind, amount) { return kind === 'higher' ? amount : kind === 'lower' ? -amount : 0; }

  function readWindow(reader, box, gap) {
    var id = box.id;
    var position = reader.select(id + '-position', 'Choose where the hedge is from this window.');
    var win = {
      position: position,
      distance: reader.number(id + '-distance', {
        empty: 'Enter the distance from the window to the boundary.', max: 300, zero: true,
        tooBig: 'That looks too far. Enter the distance in metres.'
      }),
      setback: gap,
      floorHeight: reader.number(id + '-floor', { max: 60, zero: true, tooBig: 'That looks too high. Enter the height in metres.' })
    };
    var level = byId(id + '-level').value;
    if (level !== 'level') {
      win.hedgeBaseHigherBy = signed(level, reader.number(id + '-level-by', {
        empty: 'Enter the difference in ground height.', max: 30, tooBig: 'That looks too big. Enter the difference in metres.'
      }));
    }
    var direction = picked('direction');
    if (direction && position === 'side') {
      win.hedgeBearing = Hedge.bearingOf(direction);
      win.windowFacing = (win.hedgeBearing + 90) % 360;  // at right angles; either side gives the same answer
    } else if (facingChoices(position)) {
      win.hedgeBearing = Hedge.bearingOf(direction);
      win.windowFacing = Number(reader.select(id + '-facing', 'Choose the way this window faces.'));
    }
    return win;
  }

  function readGarden(reader) {
    var garden = { direction: reader.choice('direction', 'q-direction', 'Choose the way you look when you face the hedge.') };
    if (byId('odd').checked) {
      garden.area = reader.number('area', {
        empty: 'Enter the garden\'s area.', max: 100000, tooBig: 'That looks too big. Enter the area in square metres.'
      });
      garden.hedgeLength = reader.number('length', {
        empty: 'Enter the length of hedge beside this garden.', max: 1000, tooBig: 'That looks too long. Enter the length in metres.'
      });
    } else {
      garden.depth = reader.number('depth', {
        empty: 'Enter the length of the garden.', max: 500, tooBig: 'That looks too long. Enter the length in metres.'
      });
    }
    garden.setback = reader.number('gap', { max: 100, zero: true, tooBig: 'That looks too big. Enter the gap in metres.' });
    var slope = picked('slope');
    if (slope !== 'level') {
      garden.hedgeBaseHigherBy = signed(slope, reader.number('slope-by', {
        empty: 'Enter the difference in ground height.', max: 30, tooBig: 'That looks too big. Enter the difference in metres.'
      }));
    }
    return garden;
  }

  /* ---------- The result in words ---------- */

  // Links to other websites open in a new tab, and say so to screen readers
  function link(href, text) {
    if (!/^https:/.test(href)) return make('a', { href: href }, text);
    return make('a', { href: href, target: '_blank', rel: 'noopener' }, text,
      make('span', { 'class': 'vh' }, ' (opens in a new tab)'));
  }

  function showResult(kind, heading, icon, parts) {
    result.className = 'result ' + kind;
    resultHeading.textContent = '';
    if (icon) resultHeading.append(make('img', { src: 'img/' + icon, alt: '', width: 42, height: 42 }));
    resultHeading.append(heading);
    resultBody.textContent = '';
    parts.forEach(function (part) { resultBody.append(part); });
    var again = make('button', { type: 'button', 'class': 'button-quiet' }, 'Start again');
    again.addEventListener('click', startAgain);
    var actions = resultBody.querySelector('.actions');
    if (!actions) {
      actions = make('div', { 'class': 'actions' });
      resultBody.append(actions);
    }
    actions.append(again);
    if (window.Share) actions.append(Share.button());  // the bird, where it doesn't float beside the page
    stale.textContent = '';
    result.hidden = false;
    resultHeading.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'start' });
  }

  function startAgain() {
    form.reset();
    windowList.textContent = '';
    renumberWindows();
    clearErrors();
    byId('more').open = false;
    result.hidden = true;
    stale.textContent = '';
    updateAll();
    form.querySelector('input').focus();
  }

  function showNoResult(nation, plants, height) {
    var parts;
    if (plants === 'single') {
      parts = [
        make('p', {}, 'The government\'s method covers hedges: two or more plants growing in a line. High hedge law doesn\'t cover a single tree, so a figure here would mislead you.'),
        make('p', {}, 'You can still talk to your neighbour about it. See ', link('rules.html#not-covered', 'what high hedge law doesn\'t cover'), '.')
      ];
    } else if (plants === 'bare' && nation === 'scotland') {
      parts = [
        make('p', {}, 'The method was made for evergreen hedges only, so a figure here would mislead you.'),
        make('p', {}, 'Scottish law does cover hedges that lose their leaves. See ', link('https://www.mygov.scot/high-hedge-disputes', 'high hedge disputes on mygov.scot'), ' for what to do.')
      ];
    } else if (plants === 'bare') {
      parts = [
        make('p', {}, 'The method, and high hedge law in ' + { england: 'England', wales: 'Wales', ni: 'Northern Ireland' }[nation] + ', cover only hedges that are evergreen or semi-evergreen, or mostly so.'),
        make('p', {}, 'You can still talk to your neighbour about it. See ', link('rules.html#not-covered', 'what high hedge law doesn\'t cover'), '.')
      ];
    } else {
      parts = [
        make('p', {}, 'High hedge law covers hedges more than 2 m (6 ft 7 in) tall. This one is ' + both(height) + '.'),
        make('p', {}, 'If it grows past 2 m, check it again. See ', link('rules.html#counts', 'what counts as a high hedge'), '.')
      ];
    }
    showResult('none', 'No result for this one', '', parts);
  }

  function levelText(amount) {
    if (!amount) return '';
    return amount > 0
      ? ' − ' + metres(amount) + ' because the hedge stands higher'
      : ' + ' + metres(-amount) + ' because the hedge stands lower';
  }

  function gardenSum(garden, answer) {
    var size = garden.area !== undefined
      ? metres(answer.depth) + ' long on average (' + number(garden.area) + ' m² ÷ ' + metres(garden.hedgeLength) + ' of hedge)'
      : metres(answer.depth) + ' long';
    var gap = garden.setback > 1 ? ' + ' + metres(garden.setback) + ' gap'
      : garden.setback ? ' (a gap of 1 m or less isn\'t added)' : '';
    return 'Garden: ' + size + ' × ' + Hedge.directionFactor(Hedge.bearingOf(garden.direction)) +
      ', the guide\'s figure for ' + DIRECTION_NAMES[garden.direction] + gap +
      levelText(garden.hedgeBaseHigherBy) + ' = ' + metres(answer.garden) + '.';
  }

  function windowSum(win, height, i) {
    var distance = win.distance + (win.setback >= 1 ? win.setback : 0);
    var winterSun = win.position !== 'opposite' && win.windowFacing !== undefined &&
      Hedge.winterSunApplies(win.windowFacing, win.hedgeBearing);
    var sum = win.position === 'opposite' || winterSun ? metres(distance) + ' away ÷ 2 + 1 m'
      : win.position === 'side' ? metres(distance) + ' away + 1 m'
        : metres(distance) + ' away × 2 ÷ 3 + 1 m';
    return 'Window ' + (i + 1) + ': ' + sum +
      (win.floorHeight ? ' + ' + metres(win.floorHeight) + ' for the raised floor' : '') +
      levelText(win.hedgeBaseHigherBy) + ' = ' + metres(height) + '.' +
      (winterSun ? ' This uses the guide\'s lower figure for hedges that block winter sun.' : '');
  }

  function showAnswer(nation, input, answer) {
    var height = input.currentHeight;
    var gapBetween = Math.abs(height - answer.final);
    var words = {
      above: ['Too tall', 'result-too-tall.svg',
        'At ' + both(height) + ', it\'s ' + metres(gapBetween) + ' above that height, so it\'s likely to block too much light.'],
      margin: ['Close', 'result-close.svg',
        (gapBetween < 0.005 ? 'At ' + both(height) + ', it\'s right at that height'
          : 'At ' + both(height) + ', it\'s ' + metres(gapBetween) + ' below that height') + '. It may become a problem as it grows.'],
      below: ['Fine', 'result-fine.svg',
        'At ' + both(height) + ', it\'s ' + metres(gapBetween) + ' below that height, so it\'s unlikely to be a serious problem for light.']
    }[answer.band];
    if (answer.band === 'above' && gapBetween < 0.005) {
      words[2] = 'At ' + both(height) + ', it\'s only just above that height.';
    }

    var picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    picture.setAttribute('aria-hidden', 'true');
    picture.setAttribute('focusable', 'false');
    Garden.draw(picture, {
      height: height, heightText: metres(height), answer: answer.final, answerText: metres(answer.final),
      direction: input.garden.direction,
      length: input.garden.depth, lengthText: input.garden.depth ? metres(input.garden.depth) : ''
    });

    var says = make('div', {},
      make('p', { 'class': 'main-line' }, 'By the government\'s method, this hedge starts to block too much light above ', make('strong', {}, both(answer.final))),
      make('p', {}, words[2]));
    if (gapBetween < 0.25 || Math.abs(height - (answer.final - 1)) < 0.25) {
      says.append(make('p', {}, 'This is near a cut-off point, so a small measuring mistake could change the answer. Measure again if you can.'));
    }
    if (!input.windows.length) {
      says.append(make('p', {}, 'This is for the garden only. A window could lower it. You can add one under "Add more detail".'));
    }
    if (nation === 'scotland') {
      says.append(make('p', {}, 'Councils in Scotland can choose their own method, but many use this one.'));
    }

    says.append(make('h3', {}, 'What to do next'));
    if (answer.band === 'below') {
      says.append(make('p', {}, 'If the hedge still worries you, talk to your neighbour first.'));
    } else {
      says.append(make('p', {}, 'Talk to your neighbour first. A council can turn down a complaint if you haven\'t tried.'));
    }
    says.append(make('div', { 'class': 'actions' }, make('a', { href: 'rules.html#before', 'class': 'button' }, 'See the next steps')));

    var parts = [make('div', { 'class': 'result-columns' }, says, make('div', { 'class': 'garden' }, picture))];
    if (answer.band !== 'below') {
      parts.push(make('details', {}, make('summary', {}, 'If it\'s your hedge'),
        make('p', {}, 'The guide suggests cutting most hedges 0.6 m to 1 m lower than this height, to leave room for growth.' +
          (answer.final < Hedge.MIN_HEIGHT + 1 && nation !== 'scotland' ? ' You don\'t need to go below 2\u00a0m: a council can\'t order that.' : '') +
          ' Check first that the hedge can survive the cut.')));
    }

    var lines = make('ul', {}, make('li', {}, gardenSum(input.garden, answer)));
    (answer.windows || []).forEach(function (value, i) {
      lines.append(make('li', {}, windowSum(input.windows[i], value, i)));
    });
    if (input.windows.length) lines.append(make('li', {}, 'The lowest figure counts: ' + metres(answer.lowest) + '.'));
    if (answer.lowest < Hedge.MIN_HEIGHT) lines.append(make('li', {}, 'The answer is never lower than 2 m, so it becomes 2 m.'));
    parts.push(make('details', {},
      make('summary', {}, 'How we worked it out'), lines,
      make('p', {}, 'See ', link('how-it-works.html', 'the full method and its sources'), '.')));

    parts.push(make('p', {}, 'This is a guide, not legal advice. The council decides, and it looks at more than light.'));
    showResult(answer.band, words[0], words[1], parts);
  }

  function submit(event) {
    event.preventDefault();
    clearErrors();
    result.hidden = true;
    stale.textContent = '';

    var reader = new Reader();
    var plants = picked('plants');
    if (plants === 'single') return showNoResult('', plants);

    var nation = reader.choice('nation', 'q-nation', 'Choose where the hedge is.');
    if (plants === 'bare') return reader.errors.length ? showErrors(reader.errors) : showNoResult(nation, plants);

    reader.choice('plants', 'q-plants', 'Choose the answer that fits best.');
    var height = reader.number('height', {
      empty: 'Enter the height of the hedge.', max: 40,
      tooBig: 'That looks too tall. Enter the height in metres, not feet or centimetres.'
    });
    if (!reader.errors.length && height <= Hedge.MIN_HEIGHT) return showNoResult(nation, plants, height);

    var garden = readGarden(reader);
    var input = {
      currentHeight: height,
      garden: garden,
      windows: windowBoxes().map(function (box) { return readWindow(reader, box, garden.setback); })
    };
    if (reader.errors.length) {
      // Show errors in the order the fields appear on the page
      reader.errors.sort(function (a, b) {
        return a.field.compareDocumentPosition(b.field) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
      return showErrors(reader.errors);
    }
    showAnswer(nation, input, Hedge.check(input));
  }

  /* ---------- Start ---------- */

  form.addEventListener('submit', submit);
  form.addEventListener('input', function (event) { clearErrorFor(event.target); updateAll(); answersChanged(); });
  byId('add-window').addEventListener('click', addWindow);
  updateAll();
  byId('submit').disabled = false;
});
