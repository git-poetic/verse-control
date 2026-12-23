"""Read the Markdown tables that accompany the poems."""
from collections import Counter
from html import escape
from datetime import datetime
import json
from pathlib import Path
import re
from unicodedata import normalize
from urllib.parse import quote_plus


NOTES_EN = json.loads(Path(__file__).with_name('creditos.en.json').read_text(encoding='utf-8'))


def credit_value_en(text):
    return {
        'Não encontrado': 'Not found',
        'Não registrado': 'Not recorded',
        'Não se aplica': 'Not applicable',
    }.get(text, text)


def rows(path, width, index=0):
    tables = re.findall(r'(?:^\|.*(?:\n|$))+', path.read_text(encoding='utf-8'), re.M)
    table = tables[index].splitlines()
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
        credits[key] = (credit, model, build, source, None)
    for poem, version, slug, utc, count in rows(root / 'CREDITOS.md', 5, 1):
        key = poem, version
        if key not in credits or credits[key][-1] is not None:
            raise ValueError(f'CREDITOS.md: cotejo desconhecido ou repetido {key}')
        datetime.strptime(utc, '%Y-%m-%d %H:%M:%S')
        if not re.fullmatch(r'[a-zA-Z0-9._-]+', slug):
            raise ValueError(f'CREDITOS.md: confira o identificador técnico {key}')
        credits[key] = (*credits[key][:-1], (slug, utc, count))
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


def credit_line(book, credits, number, current=False, lines=None):
    key = book['title'], f'V{number}'
    name, model, build, source, match = credits[key]

    def pair(pt, en):
        return f'<span data-en="{escape(en)}">{escape(pt)}</span>'

    def value(text):
        return pair(text, credit_value_en(text))

    def row(pt, en, body):
        return f'<dt>{pair(pt, en)}</dt><dd>{body}</dd>'

    fields = row('Participação', 'Contributor or tool', escape(name))
    fields += row('Modelo informado', 'Reported model', value(model))
    if match:
        slug, utc, count = match
        if lines is not None and count != f'{lines}/{lines}':
            raise ValueError(f'CREDITOS.md: confira o total de versos {key}')
        fields += row('Modelo da resposta', 'Reply model', f'<code>{escape(slug)}</code>')
        fields += row('Data da resposta', 'Reply time', escape(utc) + ' UTC')
        fields += row('Cotejo na exportação', 'Export comparison', pair(
            f'{count} versos em sequência após normalização. A resposta pode citar uma tradução anterior.',
            f'{count} consecutive lines after normalisation. The reply may quote an earlier translation.'))
    fields += row('Build do modelo', 'Model build', value(build))
    if source in NOTES_EN:
        fields += row('Registro da oficina', 'Workshop note', pair(source, NOTES_EN[source]))
    else:
        fields += row('Registro da oficina', 'Workshop note in Portuguese', f'<span lang="pt-BR">{escape(source)}</span>')
    card = f'<dl>{fields}</dl>'
    if current:
        label = pair('Tradução publicada', 'Featured translation')
        title = pair('Ficha de proveniência', 'Provenance record')
        card = f'{label} · V{number} · {escape(name)}<details><summary>{title}</summary>{card}</details>'
    else:
        card = f'{escape(key[0])} · V{number}{card}'
    return f'<div class="credit">{card}</div>'


def roman(n):
    result = ''
    for value, symbol in [(1000,'M'), (900,'CM'), (500,'D'), (400,'CD'), (100,'C'),
                          (90,'XC'), (50,'L'), (40,'XL'), (10,'X'), (9,'IX'), (5,'V'), (4,'IV'), (1,'I')]:
        count, n = divmod(n, value)
        result += symbol * count
    return result


def lifespans(root):
    years = {}
    for poet, birth, death, source in rows(root / 'POETAS.md', 4):
        if (poet in years or not re.fullmatch(r'[0-9]{4}', birth)
                or not re.fullmatch(r'[0-9]{4}', death) or birth > death
                or not re.fullmatch(r'\[[^\]]+\]\(https://[^\s]+\)', source)):
            raise ValueError(f'POETAS.md: confira o nome, os anos e a fonte de {poet}')
        years[poet] = f'({birth}–{death})'
    return years


def shelf(root, books, tags, gh):
    years = lifespans(root)
    poets = set()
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
        poets.add(poet)
        if poet in years:
            author += f' <span class="lifespan">{years[poet]}</span>'
        translation = (folder / 'translation.md').read_text(encoding='utf-8').splitlines()[0]
        translated = escape(translation.removeprefix('# '))
        layout = ' class="long-title"' if len(heading) + len(translation.removeprefix('# ')) > 48 else ''
        source_lang = 'pt-BR' if book['lang'] == 'en' else 'en'
        path = f'{slug}/bilingual.html'
        count = len(book['versions'])
        tracks = book.get('audio', {})
        audio = ''
        if tracks:
            key = book['edition'] if book['edition'] in tracks else 'original'
            if key not in tracks:
                raise ValueError(f'{slug}: confira a gravação em destaque')
            lang = source_lang.split('-')[0] if key == 'original' else book['lang']
            version = '' if key == 'original' else f'?v={key}'
            blind = ''
            if len(tracks) > 1:
                blind = (f'<a class="blind-link" href="escuta/index.html?p={escape(slug)}" '
                         f'aria-labelledby="blind-{i} title-{i}">'
                         '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" '
                         'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'
                         '<path d="M2 5h2c5 0 7 10 12 10h2m-3-3 3 3-3 3M2 15h2c1.7 0 3-1.4 4-2.6M12 7.6C13 6 14.4 5 16 5h2m-3-3 3 3-3 3"/></svg>'
                         f'<span id="blind-{i}" '
                         f'data-en="Blind listening">Às cegas</span></a>')
            audio = (f'<div class="listen"><a href="{path}{version}#{lang}" '
                     f'aria-labelledby="listen-{i} title-{i}">'
                     '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none">'
                     '<circle cx="10" cy="10" r="8.5" stroke="currentColor" stroke-width="1.4"/>'
                     '<path d="M8 6v8l6-4z" fill="currentColor"/></svg>'
                     f'<span id="listen-{i}" data-en="Listen">Ouvir</span></a>{blind}</div>')
        compare = ''
        if count > 1:
            compare = (f'<a class="compare" href="{path}#versoes" aria-labelledby="compare-{i} title-{i}">'
                       f'<span id="compare-{i}" data-en="Compare {count} versions">'
                       f'Comparar {count} versões</span></a>')
        keys = ' '.join(key for key, (_, _, _, names) in tags.items() if slug in names)
        entries.append(f'''<article data-topics="{keys}" aria-labelledby="title-{i} author-{i}">
<span class="n" aria-hidden="true">{roman(i)}</span>
<div><p class="author" id="author-{i}">{author}</p>
<h2 id="title-{i}"{layout}><a href="{path}" aria-describedby="author-{i}"><span lang="{source_lang}">{title}</span> <span class="sep">·</span> <em lang="{book['lang']}">{translated}</em></a></h2>
{by_topic(tags, slug)}</div>
<div class="shelf-actions">
<a class="read" href="{path}" aria-labelledby="read-{i} title-{i}"><span id="read-{i}" data-en="Read">Ler</span> <span aria-hidden="true">→</span></a>
{compare}
{audio}
</div>
</article>''')
    if years.keys() - poets:
        raise ValueError('POETAS.md: autor fora da estante · ' + ', '.join(sorted(years.keys() - poets)))
    invitation = ''
    if reserve:
        choices = ' <span data-en="or">ou</span> '.join(reserve)
        invitation = ('<p class="reserve"><span data-en="Suggest a poem about">'
                      f'Sugira um poema sobre</span> {choices}.</p>')
    room = ''
    if any(book.get('audio') for book in books.values()):
        room = '''<div class="room-entry">
<a href="escuta/index.html"><svg viewBox="0 0 32 24" width="32" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-17v20m4-14v8m4-5v2"/></svg>
<span data-en="Listening room">Sala de escuta</span><span aria-hidden="true">→</span></a>
<button type="button" id="random-poem" hidden data-en="Random poem">Poema ao acaso</button>
</div>'''
    return f'''{room}<nav id="temas" aria-labelledby="topic-title">
<div class="topic-title" id="topic-title" data-en="Themes">Temas</div>
<div class="choices">{' '.join(active)}</div>
<noscript>Os temas estão junto aos títulos. Ative o JavaScript para filtrar a estante.</noscript>
<div id="clues" aria-live="polite">{''.join(clues)}</div>
</nav>
<div id="poemas" tabindex="-1">
{chr(10).join(entries)}
</div>
{invitation}
<script>
{(root / 'oficina/temas.js').read_text(encoding='utf-8').strip()}
</script>'''
