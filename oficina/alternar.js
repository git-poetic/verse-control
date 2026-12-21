// Show an archived text on the book plate. This is independent of votes and comparison.
(function () {
  const main = document.querySelector('main');
  const target = main.querySelectorAll('article > section')[1];
  const editions = Array.from(document.querySelectorAll('#archive [data-version]'));
  if (!target || editions.length < 2) return;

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

  let current = published;
  function choose(number, updateURL) {
    const block = editions.find(el => el.dataset.version === number);
    if (!block) return;
    if (current !== number) display(block);
    current = number;
    for (const button of bar.querySelectorAll('button')) {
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
    button.addEventListener('click', () => choose(number, true));
    bar.append(button);
  }
  bar.append(status);
  main.before(bar);
  const requested = new URLSearchParams(location.search).get('v');
  choose(editions.some(el => el.dataset.version === requested) ? requested : published, false);
})();
