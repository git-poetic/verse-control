// Exercise the actual comparator with a small offline DOM and four readings.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const script = ['ipa.js', 'comparar.js'].map(file => require('node:fs').readFileSync(__dirname + '/' + file, 'utf8')).join('\n');

function element(text = '') {
  return {
    text, get textContent() { return this.text; },
    set textContent(value) { this.text = value; this.children = []; },
    children:[], get childElementCount() { return this.children.length; }, dataset:{}, classList:{add() {}},
    append(...nodes) { this.children.push(...nodes); },
    after() {},
    prepend(node) { this.children.unshift(node); },
    querySelector(cls) { return this.children.find(el => el.className === cls.slice(1)); },
    addEventListener(event, fn) { this[event] = fn; },
    cloneNode() { return {...this}; }
  };
}
function Option(text, value) { return {...element(text), value}; }
function select() {
  return {...element(), parentElement:{after() {}}, options:[],
    add(option) { this.options.push(option); },
    get selectedOptions() { return this.options.filter(o => o.value === this.value); }
  };
}
function compare(flags, mismatched = false) {
  const ids = {};
  const id = name => ids[name] ||= element();
  const picks = [select(), select()];
  const blocks = ['1','2','3','4'].map(version => {
    const lines = element('a'+version+'\nb'+version+'\n\nc'+version);
    if (mismatched && version === '4') lines.textContent = 'a4\n\nc4';
    lines.dataset.ipa = lines.textContent.toUpperCase();
    return {dataset:{version}, querySelector:s => s === '.lines' ? lines : element('credit')};
  });
  ids.stanza = select();
  id('source-lines').textContent = 'a\nb\n\nc';
  id('source-lines').dataset.ipa = 'A\nB\n\nC';
  id('archive').querySelectorAll = () => blocks;
  id('archive').querySelector = () => ({lang:'en'});
  id('compare').querySelectorAll = () => picks;
  id('compare').querySelector = () => element();
  id('workshop').dataset = {title:'Test', edition:'3'};
  id('only-edits').parentElement = id('highlight').parentElement = element();
  id('offer').href = id('discuss').href = 'https://example.org/';
  const document = {
    documentElement:{dataset:{lang:'en'}}, getElementById:id, createElement:() => element(),
    createDocumentFragment:() => element(),
    querySelector:() => ({options:[null, ...blocks.map(b => new Option('V'+b.dataset.version, b.dataset.version))]})
  };
  const location = new URL('https://example.org/#versoes-3-4-' + flags);
  require('node:vm').runInNewContext(script, {document, window:element(), URL, location, Option,
    history:{replaceState(_state, _title, url) { location.href = url; }}});
  return {id, location, groups:id('parallel').children.filter(el => el.className === 'stanza')};
}

test('each original line is followed immediately by V1 through V4 in number order', () => {
  const {groups, id} = compare('0-sa');
  assert.equal(id('parallel').className, 'stacked');
  assert.equal(groups.length, 2);
  const rows = groups.flatMap(g => g.children.filter(el => el.className === 'verse-row'));
  assert.equal(rows.length, 3);
  ['a','b','c'].forEach((line, i) => {
    const [source, number, ...translations] = rows[i].children;
    assert.equal(source.children[0], line);
    assert.equal(number.textContent, String(i + 1));
    assert.deepEqual(translations.map(cell => cell.querySelector('.version-id').textContent),
      ['V1','V2','V3','V4']);
    assert.deepEqual(translations.map(cell => cell.querySelector('.wording').children[0]),
      [1,2,3,4].map(n => line+n));
  });
});

test('preserve the stanza and hidden original when switching back to a pair', () => {
  const {id, groups, location} = compare('2-npa');
  assert.equal(groups.length, 1);
  const row = groups[0].querySelector('.verse-row');
  assert.equal(row.querySelector('.source'), undefined);
  assert.equal(row.querySelector('.verse-number').textContent, '3');
  id('all-versions').checked = false;
  id('compare').change({target:id('all-versions')});
  assert.equal(location.hash, '#versoes-3-4-2-np');
  assert.equal(id('parallel').className, 'paired');
  assert.equal(id('parallel').querySelector('.stanza').querySelector('.verse-row').children.length, 3);
});

test('only the stanza with unequal line counts falls back to complete blocks', () => {
  const {groups} = compare('0-sa', true);
  assert.equal(groups[0].querySelector('.verse-row'), undefined);
  assert.deepEqual(groups[0].children.filter(el => el.className === 'verse')
    .map(cell => cell.querySelector('.wording').children[0]), ['a1\nb1','a2\nb2','a3\nb3','a4']);
  assert.ok(groups[1].querySelector('.verse-row'));
});

test('IPA follows each reading, keeps highlights and round-trips in shared links', () => {
  const {groups, id, location} = compare('1-si');
  const row = groups[0].querySelector('.verse-row');
  assert.equal(row.querySelector('.source').querySelector('.ipa-line').textContent, '/A/');
  const cells = row.children.slice(-2).map(cell => cell.querySelector('.wording'));
  assert.deepEqual(cells.map(cell => cell.querySelector('.ipa-line').textContent), ['/A3/', '/A4/']);
  assert.equal(id('highlight').checked, true);
  id('show-ipa').checked = false;
  id('compare').change({target:id('show-ipa')});
  assert.equal(location.hash, '#versoes-3-4-1-s');
  const updated = id('parallel').querySelector('.stanza').querySelector('.verse-row');
  assert.equal(updated.querySelector('.source').querySelector('.ipa-line'), undefined);
});

test('stacked IPA displays every line of an unequal stanza with its own transcription', () => {
  const {groups} = compare('1-nai', true);
  const group = groups[0];
  assert.equal(group.querySelector('.source'), undefined);
  const entries = group.children.filter(el => el.className === 'verse')
    .map(cell => cell.querySelector('.wording').children.map(item => item.textContent || item));
  assert.deepEqual(entries[0], ['a1','/A1/','b1','/B1/']);
  assert.deepEqual(entries[3], ['a4','/A4/']);
});
