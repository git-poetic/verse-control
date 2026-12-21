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
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', update);
  update();
})();
