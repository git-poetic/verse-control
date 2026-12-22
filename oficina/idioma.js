// Keep both poems intact. Only the workshop interface follows the shelf language.
(function () {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search).get('lang');
  const key = 'verse-control:lang';
  let lang;
  try { lang = localStorage.getItem(key); } catch (_) {}
  if (query === 'pt' || query === 'en') {
    lang = query;
    try { localStorage.setItem(key, lang); } catch (_) {}
  }
  const english = lang === 'en';
  root.dataset.lang = english ? 'en' : 'pt';
  const book = document.getElementById('workshop');
  book.lang = english ? 'en' : 'pt-BR';
  const change = document.getElementById('change-lang');
  change.hidden = false;
  function refresh() {
    const dest = new URL(location.href);
    dest.searchParams.set('lang', english ? 'pt' : 'en');
    dest.hash = location.hash || '#workshop';
    change.href = dest.href;
  }
  refresh();
  change.addEventListener('click', refresh);
  document.querySelectorAll('a[href^="../../index.html"]').forEach(link => {
    const url = new URL(link.href);
    url.searchParams.set('lang', english ? 'en' : 'pt');
    link.href = url.href;
  });
  if (!english) return;
  const moon = document.getElementById('sleep');
  moon.title = 'Sleep mode';
  moon.setAttribute('aria-label', moon.title);
  book.querySelectorAll('a[href$="#readme"], a[href$="/CONTRIBUTING.md"]').forEach(link => {
    link.href = link.href.replace('#readme', '/blob/main/README.en.md')
      .replace('/CONTRIBUTING.md', '/CONTRIBUTING.en.md');
  });

  book.querySelectorAll('[data-en]').forEach(el => { el.textContent = el.dataset.en; });
  book.querySelectorAll('.topics a').forEach(a => { a.textContent = a.title; });
  const explanation = book.querySelector('#explicacao .prose');
  const translation = explanation.querySelector('[lang="en"]');
  if (translation) explanation.prepend(translation);
  const notes = book.querySelector('#notas .prose');
  const englishNote = notes.querySelector('.english-note');
  if (englishNote) notes.prepend(englishNote);
  book.querySelectorAll('.stars input').forEach(el => el.setAttribute('aria-label', el.value + ' out of 5'));
  book.querySelectorAll('.credit').forEach(el => {
    el.firstChild.textContent = el.firstChild.textContent.replace('Tradução publicada', 'Featured translation')
      .replace('Modelo e build não registrados', 'Model and build not recorded')
      .replace('Tradução humana', 'Human translation')
      .replace('Modelo:', 'Model:').replace(/Não registrado/g, 'Not recorded');
    const note = el.querySelector('small');
    if (note) note.lang = 'pt-BR';
  });
  const theme = document.getElementById('theme');
  const names = {dark:'Night', light:'Paper', tinta:'Ink', aurora:'Dawn',
    poente:'Dusk · dark', 'poente-claro':'Dusk · light'};
  for (const option of theme.options) option.textContent = names[option.value];
  theme.title = 'Colour scheme';
  theme.setAttribute('aria-label', theme.title);
  const nav = document.querySelector('.reader');
  nav.querySelector('.work-link').textContent = 'Workshop';
  nav.querySelector('.work-link').lang = 'en';
  nav.setAttribute('aria-label', 'Reading');
})();
