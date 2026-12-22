"""Read the small, human-editable tables that accompany the poems."""
from collections import Counter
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
    # A short folder name works only while it identifies one poem.
    short = {slug: slug.rsplit('/', 1)[-1] for slug in books}
    counts = Counter(short.values())
    folders = {slug: slug for slug in books}
    folders.update({name: slug for slug, name in short.items() if counts[name] == 1})
    if len({book['title'] for book in books.values()}) != len(books):
        raise ValueError('Distinga títulos repetidos pelo autor em BOOKS e CREDITOS.md')
    for pt, en, names, hint, prompt in rows(root / 'TEMAS.md', 5):
        token = normalize('NFKD', pt).encode('ascii', 'ignore').decode().lower()
        key = re.sub('[^a-z0-9]+', '-', token).strip('-')
        names = [] if names == '—' else [name.strip() for name in names.split(',')]
        paths = [folders.get(name) for name in names]
        if not key or key in tags or None in paths or len(set(paths)) != len(paths):
            raise ValueError(f'TEMAS.md: confira o tema e as pastas de {pt}')
        tags[key] = (pt, en, (hint, prompt), paths)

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
    # The cover switches languages; keep the English tooltip on the reading pages.
    label = 'title' if prefix else 'data-en'
    links = [f'<a href="{prefix}#tema-{key}" {label}="{escape(en)}">{escape(pt)}</a>'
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
    titles = {book['title'] for book in books.values()}
    dates = {}
    for poem, year, pt, en, reference in rows(root / 'DATAS.md', 5):
        if poem in dates or poem not in titles or not re.fullmatch(r'[0-9]{4}', year):
            raise ValueError(f'DATAS.md: confira o ano e o título de {poem}')
        if '](https://' not in reference:
            raise ValueError(f'DATAS.md: falta o endereço da fonte de {poem}')
        dates[poem] = (f' <a class="witness" href="{gh}/blob/main/DATAS.md" '
                       f'data-en="{escape(en)} {year}">{escape(pt)} {year}</a>')

    active = ['<a href="#temas" aria-current="true" data-en="All">Todos</a>']
    reserve, clues, entries = [], [], []
    for key, (pt, en, (hint, prompt), paths) in tags.items():
        if paths:
            active.append(f'<a href="#tema-{key}" data-en="{escape(en)}">{escape(pt)}</a>')
            clues.append(f'<div data-topic="{key}" hidden>'
                         f'<strong data-en="{escape(en)}">{escape(pt)}</strong>'
                         f'<p data-en="{escape(prompt)}">{escape(hint)}</p></div>')
        else:
            url = f'{gh}/issues/new?template=poem.yml&amp;topic={quote_plus(pt)}'
            reserve.append(f'<a href="{url}" data-en="{escape(en)}">{escape(pt)}</a>')

    for i, (slug, book) in enumerate(books.items(), 1):
        folder = root / slug
        original = (folder / 'original.md').read_text(encoding='utf-8').splitlines()
        # Credits and ballot titles may include the author. Keep the printed title.
        heading = original[0].removeprefix('# ')
        poet = original[2].strip('*')
        if not original[0].startswith('# ') or book['title'] not in (heading, f'{heading} · {poet}'):
            raise ValueError(f'Confira o título de {slug}')
        title, author = escape(heading), escape(poet)
        date = dates.get(book['title'], '')
        translation = (folder / 'translation.md').read_text(encoding='utf-8').splitlines()[0]
        translated = escape(translation.removeprefix('# '))
        layout = ' class="long-title"' if len(heading) + len(translation.removeprefix('# ')) > 48 else ''
        source_lang = 'pt-BR' if book['lang'] == 'en' else 'en'
        path = f'{slug}/bilingual.html'
        count = len(book['versions'])
        compare = ''
        if count > 1:
            compare = (f'<a class="compare" href="{path}#versoes" aria-labelledby="compare-{i} title-{i}">'
                       f'<span id="compare-{i}" data-en="Compare {count} versions">'
                       f'Comparar {count} versões</span></a>')
        keys = ' '.join(key for key, (_, _, _, names) in tags.items() if slug in names)
        entries.append(f'''<article data-topics="{keys}">
<span class="n" aria-hidden="true">{roman(i)}</span>
<div><p class="author">{author}{date}</p>
<h2 id="title-{i}"{layout}><a href="{path}"><span lang="{source_lang}">{title}</span> <span class="sep">·</span> <em lang="{book['lang']}">{translated}</em></a></h2>
{by_topic(tags, slug)}</div>
<div class="shelf-actions">
<a class="read" href="{path}" aria-labelledby="read-{i} title-{i}"><span id="read-{i}" data-en="Read">Ler</span> <span aria-hidden="true">→</span></a>
{compare}
</div>
</article>''')
    invitation = ''
    if reserve:
        choices = ' <span data-en="or">ou</span> '.join(reserve)
        invitation = ('<p class="reserve"><span data-en="Suggest a poem about">'
                      f'Sugira um poema sobre</span> {choices}.</p>')
    return f'''<nav id="temas" aria-labelledby="topic-title">
<div class="topic-title" id="topic-title" data-en="Themes">Temas</div>
<div class="choices">{' '.join(active)}</div>
<noscript>Os temas estão junto aos títulos. Ative o JavaScript para filtrar a estante.</noscript>
<div id="clues" aria-live="polite">{''.join(clues)}</div>
</nav>
{chr(10).join(entries)}
{invitation}
<script>
{(root / 'oficina/temas.js').read_text(encoding='utf-8').strip()}
</script>'''
