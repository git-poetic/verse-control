// Keep a return point on this page only. Leave the comparison URL and its filters alone.
(function () {
  const nav = document.querySelector('.reader');
  const [original, translation] = nav.querySelectorAll('a[href="#pt"],a[href="#en"]');
  const target = document.getElementById(translation.hash.slice(1));
  const source = document.getElementById(original.hash.slice(1));
  const work = nav.querySelector('.work-link');
  const en = document.documentElement.dataset.lang === 'en';
  const word = (pt, eng) => en ? eng : pt;
  const jump = document.createElement('button');
  jump.type = 'button';
  jump.id = 'jump-back';
  const ns = 'http://www.w3.org/2000/svg';
  const arrow = document.createElementNS(ns, 'svg');
  arrow.setAttribute('viewBox', '0 0 24 24');
  arrow.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  arrow.append(path);
  const caption = document.createTextNode('');
  jump.append(arrow, caption);
  nav.firstElementChild.setAttribute('aria-label', word('Verse Control · Estante','Verse Control · All poems'));
  jump.lang = original.lang = translation.lang = word('pt-BR','en');
  original.textContent = 'Original';
  translation.textContent = word('Tradução','Translation');
  nav.classList.add('shortcuts');
  work.before(jump);

  let place;
  function update() {
    const a = source.getBoundingClientRect().top, b = target.getBoundingClientRect().top;
    const edge = Math.max(160, window.innerHeight * .35);
    nav.classList.toggle('in-translation', b < a ? a > edge : b <= edge);
    const hide = !place && window.scrollY < 8;
    if (jump.hidden !== hide) jump.hidden = hide;
    const label = place ? word('Voltar ao trecho','Back to passage') : word('Topo','Top');
    if (jump.title !== label) {
      jump.title = caption.nodeValue = label;
      path.setAttribute('d', place ? 'M9 6 3 12l6 6M3 12h11q7 0 7-7' : 'M5 11l7-7 7 7M12 4v16');
      jump.setAttribute('aria-label', label);
    }
  }
  function toTop() {
    if (window.scrollY < 8) return;
    // Track the visible passage as well as its offset, in case the layout reflows.
    const y = Math.min(190, Math.floor(window.innerHeight / 2));
    const at = document.elementFromPoint(Math.floor(window.innerWidth * .32), y);
    const anchor = at && at.closest('.verse-row, p, summary, h2, .part');
    place = { anchor, top:anchor && anchor.getBoundingClientRect().top, y:window.scrollY };
    window.scrollTo(0, 0);
    update();
    jump.focus({preventScroll:true});
  }
  jump.addEventListener('click', () => {
    if (!place) return toTop();
    const {anchor, top, y} = place;
    place = null;
    const connected = anchor && anchor.isConnected && anchor.getClientRects().length;
    window.scrollTo(0, connected ? window.scrollY + anchor.getBoundingClientRect().top - top : y);
    update();
    if (connected) {
      if (anchor.tabIndex < 0) anchor.tabIndex = -1;
      anchor.focus({preventScroll:true});
    }
  });
  const footer = document.querySelector('#workshop a[href="#top"]');
  if (footer) footer.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    toTop();
  });
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  update();
})();
