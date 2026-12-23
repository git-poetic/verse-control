// Run the player against the public catalogue, with no audio device or network.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const read = path => require('node:fs').readFileSync(__dirname + '/' + path, 'utf8');
const html = read('../escuta/index.html');

function element() {
  return {
    children:[], dataset:{}, classList:{toggle(){}, add(){}, remove(){}},
    set textContent(s) { this.text = s; this.children = []; },
    get textContent() { return this.text || ''; },
    setAttribute(k,v) { this[k] = String(v); }, getAttribute(k) { return this[k]; },
    hasAttribute(k) { return k in this; }, removeAttribute(k) { delete this[k]; },
    append(...nodes) { this.children.push(...nodes); },
    querySelector(s) { return this[s] ||= element(); }, remove(){}, focus(){},
    click() { this.checked = !this.checked; this.onchange?.(); this.onclick?.(); }
  };
}

function room(lang, poem='julio-salusse/visao') {
  const ids = {};
  for (const [tag,id] of html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)) {
    ids[id] = element();
    const pressed = tag.match(/aria-pressed="([^"]+)"/);
    if (pressed) ids[id].setAttribute('aria-pressed', pressed[1]);
    ids[id].hidden = tag.includes(' hidden');
  }
  ids.data.textContent = html.match(/<script id="data"[^>]*>(.*?)<\/script>/s)[1];
  ids.english.textContent = read('sala/ingles.json');
  ids.speed.value = '1';
  Object.assign(ids.range, {options:[], add(o) { this.options.push(o); }});
  const audio = Object.assign(element(), {
    paused:true, load(){}, pause() { this.paused = true; },
    play() { this.paused = false; return Promise.resolve(); }
  });
  const document = {
    documentElement:{dataset:{mode:'public'}}, hidden:true,
    createElement:element, getElementById:id => ids[id], querySelector:() => audio,
    addEventListener(){}, querySelectorAll:() => [], createTreeWalker:() => ({nextNode(){}})
  };
  const timers = new Set();
  require('node:vm').runInNewContext(read('sala/leitor.js'), {
    document, Option:function(){}, innerWidth:390, NodeFilter:{SHOW_TEXT:4},
    window:{matchMedia:() => ({addListener(){}}), addEventListener(){}, scrollTo(){}},
    location:new URL('file:///escuta/index.html?p='+poem+'&stanza=1&lang='+lang),
    URLSearchParams, navigator:{}, cancelAnimationFrame(){},
    setTimeout(fn) { timers.add(fn); return fn; }, clearTimeout:fn => timers.delete(fn)
  });
  return {ids, audio, advance() { for (const fn of [...timers]) { timers.delete(fn); fn(); } }};
}

test('Play all runs each opening once, announces the end and keeps the key hidden', () => {
  const {ids, audio, advance} = room('en');
  assert.equal(ids.duration.hidden, false);
  assert.match(ids.duration.textContent, /4 readings of stanza I .*53 seconds/);
  assert.equal(audio.paused, true);
  ids.play.onclick();
  ids.like.onclick();
  const readings = new Set();
  for (let i=0; i<4; ++i) {
    assert.equal(audio.paused, false);
    assert.doesNotMatch(ids.feedback.textContent, /complete/i);
    readings.add(audio.src);
    audio.currentTime = 20; // beyond all four first stanzas
    audio.ontimeupdate();
    if (i<3) advance();
  }
  assert.equal(readings.size, 4);
  assert.equal(audio.paused, true);
  assert.match(ids.feedback.textContent, /complete/i);
  assert.doesNotMatch(ids.key.textContent, /V\d/);
  assert.ok(ids.links.hidden && !ids.compare.href && !ids.debate.href);
  ids.reveal.onclick();
  const favourite = ids.key.textContent.match(/^A = V(\d+) ♥/)[1];
  assert.ok(ids.compare.href.includes('?lang=en&v='+favourite+'#versoes-'+favourite+'-'));
  ids.again.onclick();
  assert.ok(ids.links.hidden && !ids.adjust.textContent);
  ids.reveal.onclick();
  assert.doesNotMatch(ids.key.textContent, /♥/);
  assert.equal(ids.like.getAttribute('aria-pressed'), 'false');
});

test('Reveal links to the selected passage and re-masks the adjusted pair', () => {
  const {ids} = room('pt');
  assert.equal(ids.blind.hasAttribute('aria-pressed'), false);
  ids.reveal.onclick();
  ids.versions.children.find(b => b.title.startsWith('V1 ')).onclick();
  assert.ok(!ids.links.hidden && !ids.adjust.hidden && !ids.debate.hidden);
  assert.match(ids.compare.href, /\?lang=pt&v=1#versoes-1-3-1-s$/);
  assert.match(ids.debate.href, /#snapshot$/);
  ids.range.value = '2';
  ids.range.onchange();
  assert.match(ids.compare.href, /#versoes-1-3-2-s$/);
  const key = ids.key.textContent;
  ids.adjust.onclick();
  assert.equal(ids.versions.children.length, 2);
  assert.ok(ids.links.hidden && !ids.compare.href && !ids.debate.href);
  assert.doesNotMatch(ids.key.textContent, /V\d/);
  ids.reveal.onclick();
  ids.adjust.onclick();
  assert.equal(ids.versions.children.length, 4);
  assert.equal(ids.key.textContent, key);
  assert.match(ids.compare.href, /#versoes-1-3-2-s$/);
});

test('The passage and speed change the estimate without exposing individual times', () => {
  const {ids} = room('pt');
  ids.speed.value='1.25';
  ids.speed.onchange();
  assert.match(ids.duration.textContent, /4 leituras da estrofe I .*42 segundos/);
  ids.range.value='0';
  ids.range.onchange();
  assert.match(ids.duration.textContent, /4 leituras do poema inteiro .*2 min 22 s/);
  ids.sequence.onclick();
  assert.ok(ids.duration.hidden);
  ids.sequence.onclick();
  ids.loop.onclick();
  assert.ok(ids.duration.hidden);
  ids.blind.onclick();
  assert.equal(ids.blind.hasAttribute('aria-pressed'), false);
});

test('The single original recording has no blind round or comparison', () => {
  const {ids} = room('en', 'henry-wadsworth-longfellow/the-builders');
  assert.equal(ids.name.textContent, 'The Builders');
  assert.ok(ids.blind.hidden && ids.sequence.hidden && ids.duration.hidden);
  assert.ok(ids.links.hidden && !ids.compare.href && !ids.debate.href);
});
