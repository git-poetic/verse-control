(function () {
  'use strict';
  const book = document.getElementById('workshop');
  const { folder, title, edition } = book.dataset;
  const gh = 'https://github.com/git-poetic/verse-control';
  const api = 'https://api.github.com/repos/git-poetic/verse-control/';
  const byId = id => document.getElementById(id);
  const english = document.documentElement.dataset.lang === 'en';
  const label = (pt, en) => english ? en : pt;
  const form = byId('ballot');
  const favourite = form.elements.favourite;
  const valid = Array.from(favourite.options).slice(1).map(option => option.value);
  const fields = ['poem', 'translation', 'favourite'];
  const key = 'verse-control:ballot:' + folder + ':' + edition;
  // The public vote format stays the same in either interface language.
  const voteTitle = 'Voto · ' + title;
  const signature = 'Verse Control · ' + folder;

  // Native details stay usable when scripting is disabled.
  function panelFor(hash) {
    return byId(hash.startsWith('#versoes-') ? 'versoes' : hash.slice(1));
  }
  function reveal() {
    const panel = panelFor(location.hash);
    if (panel && book.contains(panel) && panel.tagName === 'DETAILS') {
      panel.open = true;
      panel.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', reveal);
  book.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    const target = panelFor(a.hash);
    if (target && target.tagName === 'DETAILS') target.open = true;
  }));

  function getChoices() {
    const result = {};
    for (const name of fields) {
      const value = form.elements[name].value;
      if (value) result[name] = value;
    }
    return result;
  }

  function paint(save) {
    const values = getChoices();
    const chosen = Object.keys(values).length > 0;
    form.querySelector('[type=submit]').disabled = !chosen;
    form.querySelector('[type=reset]').disabled = !chosen;
    form.querySelectorAll('input').forEach(el => {
      el.parentElement.classList.toggle('rated', Number(el.value) <= Number(values[el.name]));
    });
    if (!save) return;
    try {
      if (chosen) localStorage.setItem(key, JSON.stringify(values));
      else localStorage.removeItem(key);
      byId('local').textContent = chosen
        ? label('Seleção salva neste navegador.', 'Selection saved in this browser.')
        : label('Seleção local apagada.', 'Local selection cleared.');
    } catch (_) {
      byId('local').textContent = label('Não foi possível salvar neste aparelho. Você ainda pode publicar o voto.',
        'Could not save your selection on this device. You can still publish your vote.');
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) for (const name of fields) {
      if (typeof saved[name] === 'string') form.elements[name].value = saved[name];
    }
  } catch (_) {}
  form.addEventListener('change', () => paint(true));
  form.addEventListener('reset', () => setTimeout(() => {
    paint(true);
    // The reset button just became disabled.
    form.querySelector('input').focus();
  }, 0));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = getChoices();
    const lines = [];
    if (v.poem) lines.push('Poema: ' + v.poem + '/5');
    if (v.translation) lines.push('Tradução v' + edition + ': ' + v.translation + '/5');
    if (v.favourite) lines.push('Favorita: v' + v.favourite);
    if (!lines.length) return;
    const link = new URL(gh + '/issues/new');
    link.searchParams.set('title', voteTitle);
    link.searchParams.set('body', lines.join('\n\n') + '\n\n' + signature);
    window.open(link.href, '_blank', 'noopener,noreferrer');
  });
  form.hidden = false;
  paint(false);
  reveal();

  // Only the final submission on GitHub is public. Never count a local choice.
  function tally(issues) {
    const people = new Map();
    for (const issue of issues) {
      if (issue.pull_request || issue.title !== voteTitle || !issue.body ||
          !issue.user || issue.user.type !== 'User' || !Number.isInteger(issue.user.id)) continue;
      const body = issue.body.replace(/\r/g, '').trim();
      if (!body.endsWith(signature)) continue;
      const entries = {
        poem: /^Poema: ([1-5])\/5$/m,
        translation: new RegExp('^Tradução v' + edition + ': ([1-5])/5$', 'm'),
        favourite: /^Favorita: v([1-9]\d*)$/m
      };
      const votes = people.get(issue.user.id) || {};
      for (const field of fields) {
        const match = body.match(entries[field]);
        if (!match || (field === 'favourite' && !valid.includes(match[1]))) continue;
        if (!votes[field] || issue.number > votes[field].number) {
          votes[field] = { number: issue.number, value: Number(match[1]) };
        }
      }
      people.set(issue.user.id, votes);
    }
    function scores(field) {
      return Array.from(people.values()).filter(p => p[field]).map(p => p[field].value);
    }
    for (const field of ['poem', 'translation']) {
      const set = scores(field);
      const mean = set.length && (set.reduce((a,b) => a+b, 0) / set.length).toFixed(1).replace('.', label(',', '.'));
      const votes = set.length === 1 ? label('voto público', 'public vote') : label('votos públicos', 'public votes');
      byId('average-' + field).textContent = set.length
        ? mean + label(' de 5 · ', ' out of 5 · ') + set.length + ' ' + votes
        : label('Sem votos públicos', 'No public votes');
    }
    const choices = scores('favourite');
    byId('counts').textContent = !choices.length
      ? label('Ainda não há favoritas na votação pública.', 'No one has voted for a favourite yet.')
      : label('Votos por versão · ', 'Votes per version · ') +
        valid.map(id => 'V' + id + ' — ' + choices.filter(n => n === Number(id)).length).join('   /   ');
  }

  // GitHub provides only public data here. Untrusted text never becomes HTML.
  async function list(path) {
    const records = [];
    for (let page = 1; page <= 10; page++) {
      const url = new URL(api + path);
      url.searchParams.set('per_page', '100');
      url.searchParams.set('page', String(page));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(url.href, { credentials:'omit', signal:controller.signal });
        if (!res.ok) throw Error('HTTP ' + res.status);
        const rows = await res.json();
        if (!Array.isArray(rows)) throw Error('Formato inesperado');
        records.push(...rows);
        if (rows.length < 100 || !/rel="next"/.test(res.headers.get('Link') || '')) return records;
      } finally {
        clearTimeout(timer);
      }
    }
    throw Error('Muitas páginas para contar com segurança');
  }

  function node(tag, content, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = content;
    return el;
  }
  function link(text, path) {
    const a = node('a', text);
    a.href = gh + path;
    return a;
  }
  // A refreshed bilingual.html alone is a site change, not a proposed reading.
  function editorial(path) {
    if (!path || !path.startsWith(folder + '/')) return false;
    const local = path.slice(folder.length + 1);
    return /^(?:(?:original|translation|alternatives|commentary|avaliacao)|explicacao\/README|versoes\/[^/]+)\.md$/.test(local);
  }

  // The full PR belongs on GitHub. Only render explicitly selected reader copy.
  function readingNote(body) {
    const match = /<!-- leitura -->([\s\S]*?)<!-- \/leitura -->/.exec(body || '');
    return match ? match[1].trim() : '';
  }

  // Read the workshop's two-column template without executing user markup.
  function description(text) {
    const body = node('div', '', 'description');
    body.tabIndex = 0;
    const paragraphs = text.replace(/<!--[\s\S]*?-->/g, '').replace(/\r/g, '').trim().split(/\n\s*\n/);
    for (const paragraph of paragraphs) {
      const rows = paragraph.split('\n');
      if (rows.length > 2 && rows.every(line => /^\|[^|]*\|[^|]*\|$/.test(line.trim()))
          && /^\|\s*:?-+:?\s*\|\s*:?-+:?\s*\|$/.test(rows[1].trim())) {
        const pair = node('div', '', 'pair');
        for (const side of [1, 2]) {
          const col = node('div', '');
          col.append(node('h4', rows[0].split('|')[side].trim()));
          col.append(node('div', rows.slice(2).map(r => r.split('|')[side].trim()).join('\n'), 'lines'));
          pair.append(col);
        }
        body.append(pair);
      } else {
        const p = node('p', '');
        for (const bit of paragraph.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)) {
          if (/^\*\*[^*]+\*\*$/.test(bit)) p.append(node('strong', bit.slice(2,-2)));
          else if (/^\*[^*]+\*$/.test(bit)) p.append(node('em', bit.slice(1,-1)));
          else p.append(bit);
        }
        body.append(p);
      }
    }
    return body;
  }
  function proposalLabel(number) {
    return label('Em discussão · Proposta nº ', 'Under discussion · Proposal #') + number;
  }
  function showPR(pr, files) {
    const path = '/pull/' + pr.number;
    const card = node('div', '', 'proposal');
    card.append(node('div', proposalLabel(pr.number), 'eyebrow'), node('h3', pr.title));
    const note = readingNote(pr.body);
    if (note) card.append(description(note));
    const diff = node('details', '', 'diff');
    diff.append(node('summary', label('Ver as mudanças', 'View changes')));
    for (const file of files) {
      if (!editorial(file.filename) || !file.patch) continue;
      diff.append(node('h4', file.filename.slice(folder.length + 1)));
      const patch = node('div', '', 'patch');
      patch.tabIndex = 0;
      for (const line of file.patch.split('\n')) {
        if (line.startsWith('-') || line.startsWith('+')) {
          patch.append(node('div', line, line.startsWith('-') ? 'change0' : 'change1'));
        }
      }
      diff.append(patch);
    }
    diff.append(link(label('Todos os arquivos no GitHub ↗', 'All files on GitHub ↗'), path + '/files'));
    const actions = node('div', '', 'actions');
    actions.append(link(label('Comentar a proposta ↗', 'Comment on this proposal ↗'), path));
    card.append(diff, actions);
    byId('live-proposals').append(card);
  }

  async function proposals() {
    const snap = byId('snapshot');
    const pulls = await list('pulls?state=open&base=main');
    const status = byId('pr-status');
    let count = 0;
    if (snap) {
      const known = pulls.find(pr => String(pr.number) === snap.dataset.number);
      const same = known && known.head.sha === snap.dataset.sha &&
        (known.body || '').trim().replace(/\r/g, '') === snap.dataset.body.trim().replace(/\r/g, '');
      snap.hidden = !same;
      if (same) {
        count++;
        byId('snapshot-label').textContent = proposalLabel(known.number);
      }
    }
    for (const pr of pulls) {
      if (snap && !snap.hidden && Number(snap.dataset.number) === pr.number) continue;
      const files = (await list('pulls/' + pr.number + '/files')).filter(file =>
        editorial(file.filename) || editorial(file.previous_filename));
      if (files.length) {
        count++;
        showPR(pr, files);
      }
    }
    status.textContent = count ? '' : label('Nenhuma revisão em aberto para este poema. ', 'No open proposals for this poem. ');
    if (!count) status.append(link(label('Sugerir uma leitura ↗', 'Suggest a reading ↗'),
      '/issues/new?template=verse.yml&where=' + encodeURIComponent(title)));
  }

  async function loadVotes() {
    try {
      tally(await list('issues?state=all'));
    } catch (_) {
      byId('counts').textContent = label('Contagem pública indisponível. Sua seleção continua local.',
        'Public results are unavailable. Your selection remains local.');
    }
  }
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    loadVotes();
    proposals().catch(() => {
      byId('pr-status').textContent = label('Não foi possível atualizar as propostas. ', 'Could not refresh the proposals. ');
      byId('pr-status').append(link(label('Consultar o GitHub ↗', 'View on GitHub ↗'), '/pulls'));
    });
    window.addEventListener('focus', () => {
      if (form.dataset.refresh) {
        delete form.dataset.refresh;
        loadVotes();
      }
    });
    form.addEventListener('submit', () => { form.dataset.refresh = 'yes'; });
  } else {
    byId('counts').textContent = label('Abra a edição online para ver a contagem pública.',
      'Open the online edition to see the public results.');
  }
})();
