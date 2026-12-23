"""Check the local reading paths without a server, credentials or network calls."""
from html.parser import HTMLParser
import json
import re
from urllib.parse import parse_qs, unquote, urlsplit

from catalogo import lifespans, rows
from montar import BOOKS, ROOT, poem, read, versions


SITE = 'https://git-poetic.github.io/verse-control/'
INDEX = ROOT / 'index.html'
ROOM = ROOT / 'escuta/index.html'
PAIR = re.compile(r'versoes-(\d+)-(\d+)-(\d+)(?:-[sn]?d?p?a?i?)?')


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file
        self.ids = set()
        self.skip = None
        self.anchors = set()
        self.references = []
        self.links = []
        self.topics = set()
        self.archive = []
        self.stanzas = 0
        self.feed(file.read_text(encoding='utf-8'))
        self.close()
        if self.skip not in self.anchors:
            raise ValueError(f'{file.relative_to(ROOT)}: confira o atalho de teclado e seu destino')

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == 'a' and 'skip-link' in attr.get('class', '').split():
            self.skip = attr.get('href')
        if 'id' in attr and attr.get('tabindex') == '-1':
            self.anchors.add('#' + attr['id'])
        if (tag == 'html' and not attr.get('lang')) or (tag == 'img' and 'alt' not in attr):
            raise ValueError(f'{self.file.relative_to(ROOT)}: idioma ou alternativa da imagem ausente')
        if 'autoplay' in attr or int(attr.get('tabindex', '0')) > 0:
            raise ValueError(f'{self.file.relative_to(ROOT)}: reprodução automática ou tabulação forçada')
        if tag == 'section' and self.file.name == 'bilingual.html' and not attr.get('lang'):
            raise ValueError(f'{self.file.relative_to(ROOT)}: indique o idioma dos versos')
        if 'id' in attr:
            name = attr['id']
            if not name or name in self.ids:
                raise ValueError(f'{self.file.relative_to(ROOT)}: ID vazio ou duplicado {name!r}')
            self.ids.add(name)
        for key in ('aria-labelledby', 'aria-describedby', 'aria-controls', 'for'):
            self.references.extend(attr.get(key, '').split())
        for key in ('href', 'src', 'xlink:href'):
            if attr.get(key):
                self.links.append(attr[key])
        if 'data-topic' in attr:
            self.topics.add('tema-' + attr['data-topic'])
        if 'data-version' in attr:
            self.archive.append(attr['data-version'])

    def accepts(self, fragment):
        if fragment in ('', 'top') or fragment in self.ids or fragment in self.topics:
            return True
        pair = PAIR.fullmatch(fragment)
        if not pair or 'versoes' not in self.ids:
            return False
        a, b, stanza = pair.groups()
        return a in self.archive and b in self.archive and a != b and int(stanza) <= self.stanzas


def check_link(file, href, pages):
    url = urlsplit(href)
    if href.startswith(SITE):
        target = ROOT / unquote(url.path.removeprefix('/verse-control/'))
    elif url.scheme or url.netloc:
        return
    else:
        target = file.parent / unquote(url.path) if url.path else file
    target = target.resolve()
    if not target.is_relative_to(ROOT):
        raise ValueError(f'{file.relative_to(ROOT)}: destino fora do projeto {href}')
    if target.is_dir():
        target /= 'index.html'
    if not target.is_file():
        raise ValueError(f'{file.relative_to(ROOT)}: destino ausente {href}')
    if target in pages:
        page = pages[target]
        query = parse_qs(url.query, keep_blank_values=True)
        if target == ROOM and any(p not in BOOKS for p in query.get('p', [])):
            raise ValueError(f'{file.relative_to(ROOT)}: poema desconhecido em {href}')
        if not page.accepts(unquote(url.fragment)) or any(v not in page.archive for v in query.get('v', [])):
            raise ValueError(f'{file.relative_to(ROOT)}: trecho ou versão ausente em {href}')
    return target


def main():
    pages = {INDEX: Page(INDEX), ROOM: Page(ROOM)}
    # Track links in the room live in its JSON, not in audio src attributes.
    records = json.loads(read(ROOM).split('<script id="data" type="application/json">')[1].split('</script>')[0])
    rooms = {entry['slug']:entry for entry in records}
    if rooms.keys() != {slug for slug, book in BOOKS.items() if book.get('audio')}:
        raise ValueError('Confira o índice da sala de escuta')
    files = set()
    for entry in records:
        for t in entry['tracks'] + entry.get('duo', []):
            path = check_link(ROOM, t['src'], pages)
            if 'audio' in t or not path or path.parent != ROOT/entry['slug']/'audio' or path in files:
                raise ValueError(f"Confira a gravação {t['src']}")
            files.add(path)
    if files != set(ROOT.glob('*/*/audio/*.mp3')):
        raise ValueError('Confira os MP3 do acervo e da sala de escuta')
    years = lifespans(ROOT)
    authors = {}
    for slug, book in BOOKS.items():
        folder = ROOT / slug
        poet = read(folder / 'original.md').splitlines()[2].strip('*')
        authors[f'{SITE}{slug}/bilingual.html'] = poet + (' ' + years[poet] if poet in years else '')
        file = folder / 'bilingual.html'
        page = pages[file] = Page(file)
        if slug in rooms:
            links = {link for link in page.links if link.endswith('.mp3')}
            expected = {'audio/'+t['src'].split('/')[-1] for t in rooms[slug]['tracks']}
            if links != expected or f'../../escuta/index.html?p={slug}' not in page.links:
                raise ValueError(f'{slug}: confira os links entre a edição, as faixas e a sala')
        readings = list(versions(folder, book))
        texts = [poem(read(folder / 'original.md'))] + [text for _, _, text, _ in readings]
        page.stanzas = max(len(text.split('\n\n')) for text in texts)
        if page.archive != [str(n) for n, *_ in readings]:
            raise ValueError(f'{slug}: confira a ordem e os números das versões')
        featured = [n for n, (_, path) in enumerate(book['versions'], 1) if path == 'translation.md']
        if featured != [book['edition']]:
            raise ValueError(f'{slug}: a edição destacada deve apontar para translation.md')

    for name in ('README.md', 'README.en.md'):
        remaining = authors.copy()
        for title, author, _ in rows(ROOT / name, 3):
            link = re.search(r'\]\(([^)?#]+)', title)
            if not link or remaining.pop(link[1], None) != author:
                raise ValueError(f'{name}: confira o link, o poeta e os anos em {title}')
        if remaining:
            raise ValueError(f'{name}: faltam poemas na estante {sorted(remaining)}')

    for file, page in pages.items():
        missing = set(page.references) - page.ids
        if missing:
            raise ValueError(f'{file.relative_to(ROOT)}: referência sem controle ou rótulo {sorted(missing)}')
        targets = {check_link(file, href, pages) for href in page.links}
        if file == INDEX:
            unlisted = [p.relative_to(ROOT) for p in pages if p != INDEX and p not in targets]
            if unlisted:
                raise ValueError(f'Falta link na estante para {unlisted}')

    # The reader's guides also link directly to individual comparisons on Pages.
    links = re.compile(r'\]\((' + re.escape(SITE) + r'[^)\s]*)\)')
    for file in ROOT.rglob('*.md'):
        for href in links.findall(file.read_text(encoding='utf-8')):
            check_link(file, href, pages)
    print(f'{len(pages)} páginas e {sum(len(p.archive) for p in pages.values())} versões conferidas. {len(files)} arquivos de áudio.')


if __name__ == '__main__':
    main()
