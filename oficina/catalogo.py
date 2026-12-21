"""Read the two small, human-editable tables that accompany the poems."""
from html import escape
import re
from unicodedata import normalize
from urllib.parse import quote_plus


def rows(path, width):
    table = [line for line in path.read_text(encoding='utf-8').splitlines() if line.startswith('|')]
    for line in table[2:]:
        cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
        if len(cells) != width or not all(cells):
            raise ValueError(f'{path.name}: confira as colunas de {line}')
        yield cells


def catalog(root, books):
    tags, credits = {}, {}
    folders = {slug.split('/')[-1]: slug for slug in books}
    if len(folders) != len(books):
        raise ValueError('Escolha nomes de pasta distintos para os poemas')
    for pt, en, names, hint in rows(root / 'TEMAS.md', 4):
        token = normalize('NFKD', pt).encode('ascii', 'ignore').decode().lower()
        key = re.sub('[^a-z0-9]+', '-', token).strip('-')
        names = [] if names == '—' else [name.strip() for name in names.split(',')]
        if not key or key in tags or not set(names) <= folders.keys() or len(set(names)) != len(names):
            raise ValueError(f'TEMAS.md: confira o tema e as pastas de {pt}')
        tags[key] = (pt, en, hint, [folders[name] for name in names])

    for poem, version, credit, model, build, source in rows(root / 'CREDITOS.md', 6):
        key = poem, version
        if key in credits:
            raise ValueError(f'CREDITOS.md: registro repetido {key}')
        credits[key] = (credit, model, build, source)
    expected = {(book['title'], f'V{i}') for book in books.values()
                for i in range(1, len(book['versions']) + 1)}
    if credits.keys() != expected:
        raise ValueError(f'CREDITOS.md: confira as versões {credits.keys() ^ expected}')
    return tags, credits


def by_topic(tags, slug, prefix=''):
    links = [f'<a href="{prefix}#tema-{key}" title="{escape(en)}">{escape(pt)}</a>'
             for key, (pt, en, _, paths) in tags.items() if slug in paths]
    if not links:
        raise ValueError(f'TEMAS.md: falta classificar {slug}')
    return '<div class="topics">' + ' <span aria-hidden="true">·</span> '.join(links) + '</div>'


def credit_line(book, credits, number, current=False):
    name, model, build, source = map(escape, credits[(book['title'], f'V{number}')])
    label = f'Tradução publicada · V{number} · ' if current else ''
    if model == build == 'Não registrado':
        attribution = 'Modelo e build não registrados'
    elif model == build == 'Não se aplica':
        attribution = 'Tradução humana'
    else:
        attribution = f'Modelo: {model} · Build: {build}'
    detail = '' if current else f'<small>{source}</small>'
    return f'<div class="credit">{label}{name} · {attribution}{detail}</div>'


def roman(n):
    result = ''
    for value, symbol in [(1000,'M'), (900,'CM'), (500,'D'), (400,'CD'), (100,'C'),
                          (90,'XC'), (50,'L'), (40,'XL'), (10,'X'), (9,'IX'), (5,'V'), (4,'IV'), (1,'I')]:
        count, n = divmod(n, value)
        result += symbol * count
    return result


def shelf(root, books, tags, gh):
    active = ['<a href="#temas" aria-current="true">Todos</a>']
    reserve, clues, entries = [], [], []
    for key, (pt, en, hint, paths) in tags.items():
        if paths:
            active.append(f'<a href="#tema-{key}" title="{escape(en)}">{escape(pt)}</a>')
            clues.append(f'<div data-topic="{key}" hidden><strong>{escape(pt)}</strong> · '
                         f'<i lang="en">{escape(en)}</i><p>{escape(hint)}</p></div>')
        else:
            url = f'{gh}/issues/new?template=poem.yml&amp;topic={quote_plus(pt)}'
            reserve.append(f'<a href="{url}" title="{escape(en)}">{escape(pt)}</a>')

    for i, (slug, book) in enumerate(books.items(), 1):
        folder = root / slug
        original = (folder / 'original.md').read_text(encoding='utf-8').splitlines()
        title = escape(book['title'])
        if original[0] != '# ' + book['title']:
            raise ValueError(f'Confira o título de {slug}')
        author = escape(original[2].strip('*'))
        translation = (folder / 'translation.md').read_text(encoding='utf-8').splitlines()[0]
        translated = escape(translation.removeprefix('# '))
        source_lang = 'pt-BR' if book['lang'] == 'en' else 'en'
        path = f'{slug}/bilingual.html'
        keys = ' '.join(key for key, (_, _, _, names) in tags.items() if slug in names)
        entries.append(f'''<article data-topics="{keys}">
<span class="n" aria-hidden="true">{roman(i)}</span>
<div><p class="author">{author}</p>
<h2><a href="{path}"><span lang="{source_lang}">{title}</span> <span class="sep">·</span> <em lang="{book['lang']}">{translated}</em></a></h2>
{by_topic(tags, slug)}</div>
<a class="read" href="{path}" aria-label="Ler {title} · Read {translated}">Ler · <i lang="en">Read</i> <span aria-hidden="true">→</span></a>
</article>''')
    invitation = ''
    if reserve:
        invitation = '<p class="reserve">Sugira um poema sobre ' + ' ou '.join(reserve) + '.</p>'
    return f'''<nav id="temas" aria-label="Explorar por tema · Browse by theme">
<div class="topic-title">Temas <i lang="en">· Themes</i></div>
<div class="choices">{' '.join(active)}</div>
<noscript>Os temas estão junto aos títulos. Ative o JavaScript para filtrar a estante.</noscript>
<div id="clues" aria-live="polite">{''.join(clues)}</div>
</nav>
{chr(10).join(entries)}
{invitation}
<script>
{(root / 'oficina/temas.js').read_text(encoding='utf-8').strip()}
</script>'''
