(function () {
  const topics = document.getElementById('temas');
  const choices = topics.querySelectorAll('.choices a');
  const cards = document.querySelectorAll('article[data-topics]');
  const clues = document.querySelectorAll('#clues [data-topic]');
  function update() {
    const selected = Array.from(choices).find(a => a.hash === location.hash) || choices[0];
    const topic = selected === choices[0] ? '' : selected.hash.slice('#tema-'.length);
    choices.forEach(a => {
      if (a === selected) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    cards.forEach(card => {
      card.hidden = !!topic && !card.dataset.topics.split(' ').includes(topic);
    });
    clues.forEach(clue => { clue.hidden = clue.dataset.topic !== topic; });
  }
  // Keep the selected topic in the URL when skipping past its filters.
  document.querySelector('.skip-link').addEventListener('click', event => {
    const first = document.querySelector('#poemas article:not([hidden]) h2 a');
    if (first) { event.preventDefault(); first.focus(); first.scrollIntoView({block:'center'}); }
  });
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', update);
  update();

  // Wait for the footer, which follows the generated shelf.
  document.addEventListener('DOMContentLoaded', function () {
    const key = 'verse-control:lang';
    const group = document.getElementById('language');
    const buttons = group.querySelectorAll('button');
    const palette = document.getElementById('theme');
    const labels = document.querySelectorAll('[data-en]');
    labels.forEach(el => { el.dataset.pt = el.textContent; });

    const random = document.getElementById('random-poem');
    if (random) {
      const room = random.parentElement.querySelector('a');
      const narrow = matchMedia('(max-width:540px)');
      function arrange() {
        // Keep tab order in reading order without moving the focused control.
        const [first, second] = narrow.matches ? [room, random] : [random, room];
        if (first === document.activeElement) first.after(second);
        else second.before(first);
      }
      arrange();
      narrow.addListener(arrange);
      random.hidden = false;
      random.addEventListener('click', () => {
        const visible = Array.from(cards).filter(card => !card.hidden);
        const poem = visible[Math.floor(Math.random() * visible.length)];
        if (poem) location.assign(poem.querySelector('h2 a').href);
      });
    }

    const guide = document.getElementById('shelf-guide');
    const ptGuide = guide.href;
    const moon = document.getElementById('sleep');
    const links = document.querySelectorAll('article a[href*="bilingual.html"], a[href^="escuta/index.html"]');
    function apply(lang) {
      const english = lang === 'en';
      document.documentElement.lang = english ? 'en' : 'pt-BR';
      labels.forEach(el => { el.textContent = el.dataset[lang]; });
      moon.title = english ? 'Sleep mode' : 'Modo sono';
      moon.setAttribute('aria-label', moon.title);
      guide.href = english ? ptGuide.replace('#readme', '/blob/main/README.en.md') : ptGuide;
      links.forEach(link => {
        const url = new URL(link.href);
        url.searchParams.set('lang', lang);
        link.href = url.href;
      });
      group.setAttribute('aria-label', english ? 'Language' : 'Idioma');
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.value === lang)));
      palette.title = english ? 'Colour scheme' : 'Cores da página';
      palette.setAttribute('aria-label', palette.title);
    }
    function save(lang) {
      try { localStorage.setItem(key, lang); } catch (_) {}
    }
    function restore() {
      const query = new URLSearchParams(location.search).get('lang');
      if (query === 'pt' || query === 'en') {
        apply(query);
        save(query);
        return;
      }
      let lang;
      try { lang = localStorage.getItem(key); } catch (_) {}
      apply(lang === 'en' ? 'en' : 'pt');
    }
    buttons.forEach(button => button.addEventListener('click', function () {
      apply(button.value);
      save(button.value);
      const url = new URL(location.href);
      url.searchParams.set('lang', button.value);
      try { history.replaceState(history.state, '', url); } catch (_) {}
    }));
    restore();
    group.hidden = false;
    window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
    window.addEventListener('popstate', restore);
  });
})();
