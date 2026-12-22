// Compare the archived poems locally, even when opened as a downloaded file.
(function () {
  'use strict';
  const id = name => document.getElementById(name);
  const panel = id('compare');
  if (!panel) return;
  const en = document.documentElement.dataset.lang === 'en';
  const t = (pt, eng) => en ? eng : pt;
  const [left, right] = panel.querySelectorAll('.pick');
  const stanza = id('stanza'), highlight = id('highlight'), only = id('only-edits'), source = id('show-source');
  const all = id('all-versions'), selectors = panel.querySelector('.selectors');
  const archive = id('archive'), parallel = id('parallel');
  const opts = document.querySelector('#ballot select[name=favourite]').options;
  const { title, edition } = id('workshop').dataset;
  const offer = new URL(id('offer').href), discuss = new URL(id('discuss').href);
  const versions = new Map();
  const lines = el => el.textContent.split('\n\n').map(st => st.split('\n'));
  const original = lines(id('source-lines'));
  const language = archive.querySelector('[data-version] .lines').lang;
  const offsets = [0];
  let count = original.length;
  for (const block of archive.querySelectorAll('[data-version]')) {
    const n = block.dataset.version;
    const verse = lines(block.querySelector('.lines'));
    count = Math.max(count, verse.length);
    versions.set(n, { verse, credit:block.querySelector('.credit') });
    for (const menu of [left, right]) menu.add(opts[n].cloneNode(true));
  }
  const segment = (poem, i) => poem[i] || [];
  stanza.add(new Option(t('Poema inteiro', 'Whole poem'), '0'));
  for (let i = 0; i < count; i++) {
    const length = segment(original, i).length;
    offsets.push(offsets[i] + length);
    const range = length ? ' · ' + (offsets[i] + 1) + '–' + offsets[i+1] : '';
    stanza.add(new Option(t('Estrofe ', 'Stanza ') + (i+1) + range, String(i+1)));
  }
  const primary = edition;
  const secondary = right.options[Number(primary) % versions.size].value;
  function make(tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    return el;
  }
  // A longest common subsequence of words and punctuation per line.
  // Keep the original spacing, punctuation and case in the rendered text.
  function difference(a, b) {
    const tokens = s => s.match(/[\p{L}\p{M}\p{N}]+(?:[’'][\p{L}\p{M}\p{N}]+)*|[^\s]/gu) || [];
    const x = tokens(a), y = tokens(b);
    const keep = [new Set(), new Set()];
    const dp = Array.from({length:x.length+1}, () => new Uint16Array(y.length+1));
    for (let i = x.length-1; i >= 0; i--) {
      for (let j = y.length-1; j >= 0; j--) {
        dp[i][j] = x[i] === y[j] ? 1 + dp[i+1][j+1] : Math.max(dp[i+1][j], dp[i][j+1]);
      }
    }
    let i = 0, j = 0;
    while (i < x.length && j < y.length) {
      if (x[i] === y[j]) {
        keep[0].add(i++); keep[1].add(j++);
      } else if (dp[i+1][j] >= dp[i][j+1]) i++;
      else j++;
    }
    return [x, y].map((words, side) => {
      const raw = side ? b : a;
      const fragment = document.createDocumentFragment();
      let pos = 0, start = null;
      words.forEach((word, k) => {
        const at = raw.indexOf(word, pos);
        if (keep[side].has(k)) {
          if (start !== null) fragment.append(make('mark', raw.slice(start, pos)));
          start = null;
          fragment.append(raw.slice(pos, at + word.length));
        } else if (start === null) {
          fragment.append(raw.slice(pos, at));
          start = at;
        }
        pos = at + word.length;
      });
      if (start !== null) fragment.append(make('mark', raw.slice(start, pos)));
      fragment.append(raw.slice(pos));
      return fragment;
    });
  }

  function attribution() {
    const info = make('details', '', 'attribution');
    info.append(make('summary', t('Créditos', 'Credits')));
    return info;
  }
  const credits = [left, right].map(pick => {
    const info = attribution();
    pick.parentElement.after(info);
    return info;
  });

  // Stack complete readings in archive order, without aligning dissimilar stanzas.
  function renderStack(index, caption) {
    function appendReading(number, verse, lang, label, credit) {
      const block = make('div', '', 'reading-block');
      block.dataset.reading = number;
      const header = make('div', '', 'reading-header');
      header.append(make('h4', label));
      if (credit) {
        const info = attribution();
        info.append(credit.cloneNode(true));
        header.append(info);
      }
      const passage = index ? segment(verse, index-1).join('\n') : verse.map(st => st.join('\n')).join('\n\n');
      const body = make('div', passage || '—', 'lines');
      body.lang = lang;
      block.append(header, body);
      parallel.append(block);
    }
    if (source.checked) appendReading('original', original, id('source-lines').lang, 'Original');
    for (const [n, reading] of versions) {
      const label = opts[n].textContent + (n === edition ? t(' · em destaque', ' · featured') : '');
      appendReading(n, reading.verse, language, label, reading.credit);
    }
    id('comparison-status').textContent = caption;
  }
  function renderPair(pair, index) {
    const selected = pair.map(n => versions.get(n));
    const sides = pair.map(n => 'V' + n);
    let total = 0, changed = 0;
    for (let i = 0; i < count; i++) {
      if (index && i+1 !== index) continue;
      const [a, b] = selected.map(s => segment(s.verse, i));
      const base = segment(original, i);
      const group = make('div', '', 'stanza');
      const aligned = a.length === b.length && a.length === base.length;
      if (source.checked && !aligned) {
        const whole = make('div', base.join('\n'), 'source lines');
        whole.lang = id('source-lines').lang;
        group.append(whole);
      }
      for (let j = 0; j < Math.max(a.length,b.length); j++) {
        const row = make('div', '', 'verse-row');
        const line = aligned ? String(offsets[i] + j+1) : (i+1) + '.' + (j+1);
        const values = [a[j] || '', b[j] || ''];
        const same = values[0] === values[1];
        total++;
        if (!same) changed++;
        if (same && only.checked) continue;
        if (source.checked && aligned) {
          row.classList.add('with-source');
          const text = make('div', base[j], 'source');
          text.lang = id('source-lines').lang;
          row.append(text);
        }
        row.append(make('div', line, 'verse-number'));
        const words = !same && highlight.checked ? difference(...values) : values;
        for (let side = 0; side < 2; side++) {
          const cell = make('div', '', 'verse side-' + side);
          const body = make('div', '', 'wording');
          body.lang = language;
          body.append(values[side] ? words[side] : '—');
          cell.append(make('div', sides[side], 'version-id'), body);
          row.append(cell);
        }
        group.append(row);
      }
      if (!group.querySelector('.verse-row')) continue;
      const heading = make('div', '', 'pair-header');
      heading.append(make('div', t('Estrofe ', 'Stanza ') + (i+1), 'stanza-name'));
      sides.forEach((version, side) => heading.append(make('div', version + (pair[side] === edition ?
        t(' · em destaque', ' · featured') : ''), 'head-id side-' + side)));
      group.prepend(heading);
      parallel.append(group);
    }
    const msg = changed === 0 ? t('Versos idênticos neste trecho.', 'The lines in this passage are identical.')
      : t(changed + ' de ' + total + ' versos diferentes', changed + ' of ' + total + ' lines differ');
    id('comparison-status').textContent = sides.join(' × ') + '   ·   ' + msg;
    if (!parallel.childElementCount) parallel.append(make('p',
      t('Desmarque “Só versos diferentes” ou escolha outra estrofe.',
        'Untick “Changed lines only” or choose another stanza.'), 'fine'));
    credits.forEach((info, side) => {
      const old = info.querySelector('.credit');
      if (old) old.remove();
      info.append(selected[side].credit.cloneNode(true));
    });
  }

  function render() {
    const pair = [left.value, right.value];
    const index = Number(stanza.value);
    const label = all.checked ? t('Todas as versões', 'All versions') : pair.map(n => 'V' + n).join(' × ');
    const caption = label + (index ? ' · ' + stanza.selectedOptions[0].text : '');
    parallel.textContent = '';
    selectors.hidden = all.checked;
    // Differences apply to the selected pair. Restore both choices on return.
    for (const filter of [highlight, only]) {
      filter.disabled = all.checked;
      filter.parentElement.hidden = all.checked;
    }
    if (all.checked) renderStack(index, caption);
    else renderPair(pair, index);
    offer.searchParams.set('version', caption);
    discuss.searchParams.set('where', title + ' · ' + caption);
    id('offer').href = offer.href;
    id('discuss').href = discuss.href;
    id('share-message').textContent = '';
    id('manual-copy').hidden = true;
  }

  // A link only specifies a reading. It never changes a vote or its saved state.
  function fromHash() {
    const match = /^#versoes-(\d+)-(\d+)-(\d+)(?:-([sn]?d?p?a?))?$/.exec(location.hash);
    const valid = match && versions.has(match[1]) && versions.has(match[2]) && match[1] !== match[2];
    left.value = valid ? match[1] : primary;
    right.value = valid ? match[2] : secondary;
    stanza.value = valid && Number(match[3]) <= count ? String(Number(match[3])) : '0';
    const flags = valid && match[4] || '';
    source.checked = !flags.includes('n');
    all.checked = flags.includes('a');
    only.checked = flags.includes('d');
    highlight.checked = !flags.includes('p');
    render();
  }
  function address() {
    const url = new URL(location.href);
    const flags = (source.checked ? 's' : 'n') + (only.checked ? 'd' : '') +
      (highlight.checked ? '' : 'p') + (all.checked ? 'a' : '');
    url.hash = 'versoes-' + [left.value,right.value,stanza.value].join('-') + '-' + flags;
    return url.href;
  }
  let previous;
  function remember() { previous = [left.value, right.value]; }
  panel.addEventListener('change', event => {
    if (left.value === right.value) {
      if (event.target === left) right.value = previous[0];
      else left.value = previous[1];
    }
    remember();
    render();
    try { history.replaceState(history.state, '', address()); } catch (_) {}
  });
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#versoes-')) { fromHash(); remember(); }
  });
  id('share').addEventListener('click', async () => {
    const url = address();
    const input = id('manual-copy');
    try {
      await navigator.clipboard.writeText(url);
      id('share-message').textContent = t('Link da comparação copiado.', 'Comparison link copied.');
      input.hidden = true;
    } catch (_) {
      input.hidden = false;
      input.value = url;
      input.select();
      id('share-message').textContent = t('Copie o endereço selecionado.', 'Copy the selected link.');
    }
  });
  fromHash();
  remember();
  archive.hidden = true;
  panel.hidden = false;
})();
