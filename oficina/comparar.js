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
  const phonetics = id('show-ipa');
  const originalIPA = ipaStanzas(id('source-lines'));
  const guide = ipaGuide(en);
  panel.querySelector('.passage').after(guide);
  const language = archive.querySelector('[data-version] .lines').lang;
  const offsets = [0];
  let count = original.length;
  for (const block of archive.querySelectorAll('[data-version]')) {
    const n = block.dataset.version;
    const verse = lines(block.querySelector('.lines'));
    count = Math.max(count, verse.length);
    versions.set(n, { verse, ipa:ipaStanzas(block.querySelector('.lines')), credit:block.querySelector('.credit') });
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

  function attribution(reading) {
    const info = make('details', '', 'attribution');
    const summary = make('summary', t('Créditos e proveniência', 'Credits and provenance'));
    if (reading) summary.append(make('span', ' · ' + reading, 'credit-side'));
    info.append(summary);
    return info;
  }
  const credits = [left, right].map(pick => {
    const info = attribution(pick === left ? t('primeira leitura', 'first reading') : t('segunda leitura', 'second reading'));
    pick.parentElement.after(info);
    return info;
  });

  function addText(body, text, phones) {
    if (phonetics.checked && Array.isArray(phones) && phones.length) {
      const whole = text.split('\n');
      phones.forEach((sound, i) => body.append(whole[i], ipaLine(sound, body.lang)));
    } else {
      body.append(text || '—');
      if (phonetics.checked && typeof phones === 'string' && phones) body.append(ipaLine(phones, body.lang));
    }
  }
  function verseCell(label, text, phones, side) {
    const cell = make('div', '', 'verse' + (side === undefined ? '' : ' side-' + side));
    const body = make('div', '', 'wording');
    body.lang = language;
    addText(body, text, phones);
    cell.append(make('div', label, 'version-id'), body);
    return cell;
  }
  function sourceCell(value, phones, whole = false) {
    const text = make('div', '', whole ? 'source lines' : 'source');
    text.lang = id('source-lines').lang;
    addText(text, value, phones);
    return text;
  }
  function verseRow(line, sourceText, phones) {
    const row = make('div', '', 'verse-row');
    if (source.checked && sourceText !== undefined) {
      row.classList.add('with-source');
      row.append(sourceCell(sourceText, phones));
    }
    row.append(make('div', line, 'verse-number'));
    return row;
  }

  // Keep one original line and every translation together, in permanent V order.
  function renderStack(index, caption) {
    const info = attribution();
    for (const [n, reading] of versions) {
      const label = opts[n].textContent + (n === edition ? t(' · em destaque', ' · featured') : '');
      info.append(make('div', label, 'reading-name'), reading.credit.cloneNode(true));
    }
    parallel.append(info);
    for (let i = 0; i < count; i++) {
      if (index && i+1 !== index) continue;
      const group = make('div', '', 'stanza');
      group.append(make('h4', t('Estrofe ', 'Stanza ') + (i+1), 'stack-heading'));
      const base = segment(original, i);
      const readings = Array.from(versions, ([n, v]) => ['V' + n, segment(v.verse, i), segment(v.ipa, i)]);
      const aligned = readings.every(([, lines]) => lines.length === base.length);
      if (aligned) {
        for (let j = 0; j < base.length; j++) {
          const row = verseRow(String(offsets[i] + j+1), base[j], originalIPA[i][j]);
          for (const [label, lines, ipa] of readings) row.append(verseCell(label, lines[j], ipa[j]));
          group.append(row);
        }
      } else {
        // Unequal line counts give us no reliable line correspondence.
        group.append(make('p', t('Número de versos diferente. Compare a estrofe inteira.',
          'Line counts differ. Compare the whole stanza.'), 'fine'));
        if (source.checked) {
          group.append(sourceCell(base.join('\n'), originalIPA[i], true));
        }
        for (const [label, lines, ipa] of readings) group.append(verseCell(label, lines.join('\n'), ipa));
      }
      parallel.append(group);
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
        group.append(sourceCell(base.join('\n'), originalIPA[i], true));
      }
      for (let j = 0; j < Math.max(a.length,b.length); j++) {
        const line = aligned ? String(offsets[i] + j+1) : (i+1) + '.' + (j+1);
        const values = [a[j] || '', b[j] || ''];
        const same = values[0] === values[1];
        total++;
        if (!same) changed++;
        if (same && only.checked) continue;
        const row = verseRow(line, aligned ? base[j] : undefined, aligned ? originalIPA[i][j] : undefined);
        const words = !same && highlight.checked ? difference(...values) : values;
        sides.forEach((label, side) => {
          const phones = segment(selected[side].ipa, i)[j];
          row.append(verseCell(label, values[side] && words[side], phones, side));
        });
        group.append(row);
      }
      if (!group.querySelector('.verse-row')) continue;
      const heading = make('div', '', 'pair-header');
      heading.append(make('h4', t('Estrofe ', 'Stanza ') + (i+1), 'stanza-name'));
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
    parallel.className = all.checked ? 'stacked' : 'paired';
    selectors.hidden = all.checked;
    guide.hidden = !phonetics.checked;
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
    const match = /^#versoes-(\d+)-(\d+)-(\d+)(?:-([sn]?d?p?a?i?))?$/.exec(location.hash);
    const valid = match && versions.has(match[1]) && versions.has(match[2]) && match[1] !== match[2];
    left.value = valid ? match[1] : primary;
    right.value = valid ? match[2] : secondary;
    stanza.value = valid && Number(match[3]) <= count ? String(Number(match[3])) : '0';
    const flags = valid && match[4] || '';
    source.checked = !flags.includes('n');
    all.checked = flags.includes('a');
    phonetics.checked = flags.includes('i');
    only.checked = flags.includes('d');
    highlight.checked = !flags.includes('p');
    render();
  }
  function address() {
    const url = new URL(location.href);
    const flags = (source.checked ? 's' : 'n') + (only.checked ? 'd' : '') +
      (highlight.checked ? '' : 'p') + (all.checked ? 'a' : '') + (phonetics.checked ? 'i' : '');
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
      input.focus();
      input.select();
      id('share-message').textContent = t('Copie o endereço selecionado.', 'Copy the selected link.');
    }
  });
  fromHash();
  remember();
  archive.hidden = true;
  panel.hidden = false;
})();
