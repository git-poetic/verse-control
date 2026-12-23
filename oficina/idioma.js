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
  const nav = document.querySelector('.reader');
  // Backward tabbing can place a control behind one or both sticky rows.
  document.addEventListener('focusin', ({target}) => {
    if (nav.contains(target) || target.tabIndex < 0) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return;
      const bar = target.closest('main') && document.querySelector('.reading-switch');
      const edge = Math.max(nav.getBoundingClientRect().bottom,
        bar ? bar.getBoundingClientRect().bottom : 0);
      const top = target.getBoundingClientRect().top;
      if (edge > 0 && top < edge + 6) window.scrollBy(0, top - edge - 6);
    });
  });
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
  change.lang = english ? 'pt-BR' : 'en';
  if (!english) return;
  root.lang = 'en';
  document.querySelector('.skip-link').textContent = 'Skip to poem';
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
  const theme = document.getElementById('theme');
  for (const option of theme.options) option.textContent = option.dataset.en;
  theme.title = 'Colour scheme';
  theme.setAttribute('aria-label', theme.title);
  nav.querySelector('.work-link').textContent = 'Workshop';
  nav.querySelector('.work-link').lang = 'en';
  nav.setAttribute('aria-label', 'Reading');
})();
