// Run the reader against a small public API fixture. No network or dependencies.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(__dirname + '/leitura.js', 'utf8');
const folder = 'raimundo-correia/mal-secreto';
const tech = { number: 9, title: 'Interface', body: 'Orientação técnica' };
const poem = { number: 7, title: 'Uma leitura', body: 'Texto para o GitHub', head: {sha:'revision'} };

function element() {
  return {
    contains() { return true; }, dataset:{}, children:[], textContent:'',
    append(...children) { this.children.push(...children); },
    querySelectorAll() { return []; }, querySelector() { return {}; }, addEventListener() {}
  };
}
function text(el) {
  return typeof el === 'string' ? el : el.textContent + el.children.map(text).join('');
}
async function read(changes, lang = 'pt', snapshot = null) {
  const form = element();
  form.elements = {poem:{}, translation:{}, favourite:{options:[]}};
  const ids = {workshop:element(), ballot:form, snapshot};
  ids.workshop.dataset = {folder, title:'Mal Secreto', edition:'1'};
  const document = {
    documentElement:{dataset:{lang}}, createElement:element,
    getElementById(id) { return id && (id in ids ? ids[id] : ids[id] = element()); }
  };
  async function fetch(url) {
    const path = new URL(url).pathname;
    const match = path.match(/pulls\/(\d+)\/files$/);
    const rows = match ? changes.find(([pr]) => pr.number === Number(match[1]))[1] :
      path.endsWith('/pulls') ? changes.map(([pr]) => pr) : [];
    return {ok:true, json:async () => rows};
  }
  require('node:vm').runInNewContext(source, {
    document, fetch, location:{protocol:'https:',hash:'#versoes-1-2-0-s'}, window:element(),
    URL, AbortController, setTimeout, clearTimeout
  });
  await new Promise(resolve => setImmediate(resolve));
  return {cards:text(document.getElementById('live-proposals')), status:text(ids['pr-status'])};
}
for (const lang of ['pt', 'en']) {
  test(lang + ' · a refresh and a different poem do not appear', async () => {
    const r = await read([[tech, [{filename:folder+'/bilingual.html'},
      {filename:'oficina/README.md'}, {filename:'julio-salusse/visao/translation.md'}]]], lang);
    assert.equal(r.cards, '');
    assert.match(r.status, lang === 'pt' ? /Nenhuma revisão/ : /No open proposals/);
  });
  test(lang + ' · keep editorial changes and only the selected reading note', async () => {
    const pr = {...poem, body:'Internal <!-- leitura -->**Pergunta**<!-- /leitura --> Checklist'};
    const files = [{filename:folder+'/translation.md',patch:'-primeiro\n+segundo'},
                   {filename:folder+'/bilingual.html',patch:'+generated'}];
    const {cards, status} = await read([[pr,files]], lang);
    assert.match(cards,/Uma leitura.*Pergunta.*segundo/s);
    assert.doesNotMatch(cards,/Internal|Checklist|generated/);
    assert.equal(status,'');
  });
}
test('a changed path matches the old folder without quoting another poem', async () => {
  const {cards} = await read([[poem,[{filename:'other/translation.md',
    previous_filename:folder+'/translation.md',patch:'+other'}]]]);
  assert.match(cards,/Uma leitura/);
  assert.doesNotMatch(cards,/Texto para o GitHub|other/);
});
test('the exact, previously reviewed snapshot is still shown only once', async () => {
  const snap = {dataset:{number:'7',sha:'revision',body:poem.body}};
  const {cards,status} = await read([[poem,[{filename:folder+'/versoes/04.md'}]]], 'pt', snap);
  assert.equal(snap.hidden,false);
  assert.equal(cards,'');
  assert.equal(status,'');
});
