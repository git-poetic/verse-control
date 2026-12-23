// Show an archived text on the book plate. This is independent of votes and comparison.
(function () {
  const main = document.querySelector('main');
  const [original, target] = main.querySelectorAll('article > section');
  const editions = Array.from(document.querySelectorAll('#archive [data-version]'));
  if (!target || editions.length < 2) return;
  // The Builders keeps its existing #en and #pt links on the headings.
  if (!original.id) original.id = 'original-poem';
  if (!target.id) target.id = 'translated-poem';

  const published = document.getElementById('workshop').dataset.edition;
  const names = document.querySelector('#ballot select[name=favourite]').options;
  const heading = target.querySelector('h2');
  const title = heading.textContent;
  const indented = !!target.querySelector('p > span');
  const english = document.documentElement.dataset.lang === 'en';
  const bar = document.createElement('div');
  bar.className = 'reading-switch';
  bar.lang = english ? 'en' : 'pt-BR';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', english ? 'Choose a translation' : 'Escolher tradução');
  const status = document.createElement('output');
  status.setAttribute('aria-live', 'polite');

  function display(block) {
    const fragment = document.createDocumentFragment();
    for (const stanza of block.querySelector('.lines').textContent.split('\n\n')) {
      const p = document.createElement('p');
      stanza.split('\n').forEach((line, i) => {
        if (indented) {
          const span = document.createElement('span');
          span.textContent = line;
          p.append(span);
        } else {
          if (i) p.append(document.createElement('br'));
          p.append(document.createTextNode(line));
        }
      });
      fragment.append(p);
    }
    heading.textContent = block.dataset.heading || title;
    target.querySelectorAll('p').forEach(p => p.remove());
    target.append(fragment);
  }

  const ipa = document.createElement('button');
  ipa.id = 'read-ipa';
  ipa.type = 'button';
  ipa.textContent = ipa.dataset.short = 'IPA';
  ipa.title = english ? 'IPA · Pronunciation · International Phonetic Alphabet' : 'IPA · Pronúncia · Alfabeto Fonético Internacional';
  ipa.setAttribute('aria-label', ipa.title);
  ipa.setAttribute('aria-controls', original.id + ' ' + target.id);
  const guide = ipaGuide(english);
  const versionButtons = [];
  let current = published;
  let enabled = new URLSearchParams(location.search).get('ipa') === '1';

  function showIPA(on) {
    enabled = on;
    ipa.setAttribute('aria-pressed', String(on));
    guide.hidden = !on;
    main.classList.toggle('with-ipa', on);
    main.querySelectorAll('.ipa-line').forEach(el => el.remove());
    if (!on) return;
    const source = document.getElementById('source-lines');
    const translation = editions.find(el => el.dataset.version === current).querySelector('.lines');
    [original, target].forEach((section, side) => {
      const block = side ? translation : source;
      const stanzas = ipaStanzas(block);
      section.querySelectorAll('p').forEach((p, i) => {
        const spans = p.querySelectorAll('span');
        const breaks = p.querySelectorAll('br');
        stanzas[i].forEach((phones, j) => {
          const sub = ipaLine(phones, block.lang);
          if (spans.length) spans[j].append(sub);
          else if (breaks[j]) breaks[j].before(sub);
          else p.append(sub);
        });
      });
    });
  }

  // Reflow above the verse can otherwise move the reader into another stanza.
  // Only measure at the time of a change, never while scrolling.
  function keepPlace(change) {
    const edge = bar.getBoundingClientRect().bottom;
    if (main.getBoundingClientRect().top >= edge) return change();
    const side = [original, target].find(el => el.getBoundingClientRect().top <= edge &&
      el.getBoundingClientRect().bottom > edge) || target;
    const paragraphs = side.querySelectorAll('p');
    const lines = p => Array.from(p.childNodes).filter(node =>
      node.nodeName === 'SPAN' || (node.nodeType === 3 && node.textContent.trim()));
    const range = document.createRange();
    function top(node) {
      range.selectNodeContents(node);
      return range.getBoundingClientRect().top;
    }
    for (let i = 0; i < paragraphs.length; i++) {
      if (paragraphs[i].getBoundingClientRect().bottom <= edge) continue;
      const before = lines(paragraphs[i]).map(top);
      const line = before.findIndex(y => y >= edge - 1);
      if (line < 0) continue;
      change();
      const stanza = side.querySelectorAll('p')[i];
      const after = stanza && lines(stanza)[line];
      if (after) window.scrollBy(0, top(after) - before[line]);
      return;
    }
    change();
  }

  ipa.addEventListener('click', () => {
    const on = guide.hidden;
    keepPlace(() => showIPA(on));
    const url = new URL(location.href);
    if (on) url.searchParams.set('ipa', '1');
    else url.searchParams.delete('ipa');
    try { history.replaceState(history.state, '', url.href); } catch (_) {}
  });

  function choose(number, updateURL) {
    const block = editions.find(el => el.dataset.version === number);
    if (!block) return;
    if (current !== number) {
      main.querySelectorAll('.recital audio').forEach(audio => {
        if (!audio.paused) audio.pause();
      });
      display(block);
    }
    current = number;
    for (const recital of target.querySelectorAll('.recital')) {
      recital.hidden = recital.dataset.reading !== number;
    }
    showIPA(enabled);
    for (const button of versionButtons) {
      button.setAttribute('aria-pressed', String(button.value === number));
    }
    status.textContent = names[number].textContent;
    if (updateURL) {
      const url = new URL(location.href);
      if (number === published) url.searchParams.delete('v');
      else url.searchParams.set('v', number);
      try { history.replaceState(history.state, '', url.href); } catch (_) {}
    }
  }

  for (const block of editions) {
    const number = block.dataset.version;
    const button = document.createElement('button');
    button.type = 'button';
    button.value = number;
    button.textContent = names[number].textContent;
    button.dataset.short = 'V' + number;
    button.setAttribute('aria-label', button.textContent);
    button.setAttribute('aria-controls', target.id);
    button.title = button.textContent;
    button.addEventListener('click', () => {
      if (number !== current) keepPlace(() => choose(number, true));
    });
    versionButtons.push(button);
    bar.append(button);
  }
  // The poem is the sticky boundary. Leave the workshop its own controls.
  const page = document.createElement('div');
  page.className = 'reading-page';
  bar.append(ipa, status);
  main.before(page);
  page.append(bar, guide, main);
  // On a phone the chosen language leads, including in the tab and reading order.
  // Move only the silent section and the ornament, keeping the audio element mounted.
  const narrow = matchMedia('screen and (max-width:850px)');
  const divider = main.querySelector('article > aside');
  const skip = document.querySelector('.skip-link');
  const sourceFirst = original.lang.startsWith(english ? 'en' : 'pt');
  function order(reverse) {
    const first = reverse ? target : original;
    const second = reverse ? original : target;
    if (first !== main.querySelector('article > section')) {
      if (first.querySelector('audio')) first.after(divider, second);
      else second.before(first, divider);
    }
    skip.hash = (first.querySelector('h2[id]') || first).id;
    window.dispatchEvent(new Event('resize'));
  }
  if (!sourceFirst) {
    const arrange = () => order(narrow.matches);
    arrange();
    narrow.addListener(arrange);
    window.addEventListener('beforeprint', () => order(false));
    window.addEventListener('afterprint', arrange);
  }
  const requested = new URLSearchParams(location.search).get('v');
  choose(editions.some(el => el.dataset.version === requested) ? requested : published, false);
})();
