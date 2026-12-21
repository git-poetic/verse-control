"""Build self-contained reading pages. Run from any directory, with Python 3.9+."""
import argparse
from html import escape, unescape
from pathlib import Path
import re
import sys
from urllib.parse import quote_plus
from catalogo import by_topic, catalog, credit_line, shelf

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
GH = 'https://github.com/git-poetic/verse-control'
PALETTE = '''<label class="palette" hidden><select id="theme" aria-label="Tema de leitura · Reading theme" title="Tema de leitura · Reading theme">
<option value="dark">Noite</option><option value="light">Papel</option><option value="tinta">Tinta</option><option value="aurora">Aurora</option>
</select></label>'''

# Permanent version numbers belong to a text, not to its status as the current edition.
BOOKS = {
    'julio-salusse/visao': {
        'title': 'Visão', 'lang': 'en', 'edition': 3,
        'versions': [
            ('Primeira tradução', 'I saw a giant on a headlong steed,'),
            ('Registro intermediário', 'I saw a giant on a racing steed,'),
            ('Edição publicada', 'translation.md'),
            ('Candidata · Sweep past', 'versoes/04.md'),
        ],
        'snapshot': (1, 'dcb69e058f77d41062a11adea4151b6388c07c508d32a35b6bfe5bbafed4de66'),
    },
    'henry-wadsworth-longfellow/the-builders': {
        'title': 'The Builders', 'lang': 'pt-BR', 'edition': 2,
        'versions': [
            ('Primeira tradução', 'Somos todos arquitetos do Destino,'),
            ('Edição publicada', 'translation.md'),
        ],
    },
    'julio-salusse/cisnes': {
        'title': 'Cisnes', 'lang': 'en', 'edition': 1,
        'versions': [
            ('O soneto · Rimas', 'translation.md'),
            ('A voz · Sem rima', 'versoes/02.md'),
            ('A intimidade · Verso livre', 'versoes/03.md'),
        ],
    },
}


def read(file):
    return file.read_text(encoding='utf-8').strip()


def section(html, name, content, css=False):
    marker = '/* %s */' if css else '<!-- %s -->'
    left, right = marker % name, marker % ('/' + name)
    if html.count(left) != 1 or html.count(right) != 1:
        raise ValueError(f'Faltam marcadores de {name}')
    return html.split(left)[0] + left + '\n' + content + '\n' + right + html.split(right)[1]


def inline(text):
    safe = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', escape(text))
    return re.sub(r'\*([^*]+)\*', r'<em>\1</em>', safe)


def prose(markdown):
    parts = []
    for part in markdown.split('\n\n'):
        if part.startswith('## '):
            parts.append(f'<h4>{inline(part[3:])}</h4>')
        else:
            parts.append(f'<p>{inline(part)}</p>')
    return '\n'.join(parts)


def note(folder, path):
    heading, body = read(folder / path).split('\n\n', 1)
    return escape(heading.removeprefix('# ')), prose(body)


def poem(source):
    return source.split('\n\n', 2)[2]


def clean(txt):
    return '\n'.join(line.rstrip() for line in txt.strip().splitlines())


def verify_plate(folder, html):
    # Read only the two poem sections, never the workshop or its snapshots.
    plate = html.split('<main>', 1)[1].split('</main>', 1)[0]
    sections = re.findall(r'<section\b[^>]*>(.*?)</section>', plate, re.S)
    if len(sections) != 2:
        raise ValueError('A edição deve ter duas colunas')
    for side, filename in zip(sections, ['original.md', 'translation.md']):
        paragraphs = re.findall(r'<p>(.*?)</p>', side, re.S)
        stanzas = [unescape(re.sub('<[^>]*>', '', p.replace('</span><span>', '\n')))
                   for p in paragraphs]
        if clean('\n\n'.join(stanzas)) != clean(poem(read(folder / filename))):
            raise ValueError(f'{folder.name}: confira os versos em {filename} e no HTML')


def versions(folder, book):
    # Reuse complete archived stanzas, without copying editorial paragraphs.
    n = len(poem(read(folder / 'original.md')).split('\n\n'))
    archive = read(folder / 'alternatives.md')
    for index, (name, source) in enumerate(book['versions'], 1):
        if source.endswith('.md'):
            text = poem(read(folder / source))
        else:
            start = archive.index('\n' + source) + 1
            text = '\n\n'.join(archive[start:].split('\n\n')[:n])
        yield index, name, clean(text)


def proposal(folder, book):
    if 'snapshot' not in book:
        return ''
    number, sha = book['snapshot']
    url = f'{GH}/pull/{number}'
    md = read(folder / f'versoes/pr-{number}.md')
    question, table, notes = md.split('\n\n', 2)
    rows = [[cell.strip() for cell in line.strip('|').split('|')] for line in table.splitlines()]
    columns = []
    for side in (0, 1):
        col = '\n'.join(escape(row[side]) for row in rows[2:])
        columns.append(f'<div><h4>{escape(rows[0][side])}</h4><div class="lines" lang="{book["lang"]}">{col}</div></div>')
    changes = []
    for side, sign in enumerate('−+'):
        for row in rows[2:]:
            changes.append(f'<div class="change{side}">{sign} {escape(row[side])}</div>')
    return f'''<div id="snapshot" data-number="{number}" data-sha="{sha}" data-body="{escape(md)}">
<div class="eyebrow" id="snapshot-label">Proposta nº {number} · cópia da oficina</div>
<h3>{escape(question)}</h3>
<div class="pair">{''.join(columns)}</div>
<div class="prose">{prose(notes)}</div>
<details class="diff"><summary>Ver as mudanças verso a verso · Diff</summary>
<div class="patch" lang="{book['lang']}">{''.join(changes)}</div>
<a href="{url}/changes/{sha}">Ver todos os arquivos desta revisão no GitHub ↗</a></details>
<div class="actions"><a href="#versoes">Ler as versões completas ↓</a><a href="#voto">Votar na favorita ↓</a><a href="{url}">Comentar a proposta nº {number} ↗</a></div>
</div>'''


def panel(folder, slug, book, tags, credits):
    title, reading = note(folder, 'explicacao/README.md')
    score, review = note(folder, 'avaliacao.md')
    review, separator, voice = review.partition('<h4>Declamabilidade</h4>')
    if not separator or not voice.strip():
        raise ValueError(f'{slug}/avaliacao.md: falta a seção ## Declamabilidade')
    editions = list(versions(folder, book))
    opts = ''.join(f'<option value="{i}">{i} · {escape(name)}</option>' for i, name, _ in editions)

    def column(side, initial):
        picked = opts.replace(f'value="{initial}"', f'value="{initial}" selected')
        blocks = []
        for i, name, verse in editions:
            hidden = '' if i == initial else ' hidden'
            blocks.append(f'<div data-version="{i}"{hidden}>{credit_line(book, credits, i)}'
                          f'<div class="lines" lang="{book["lang"]}">{escape(verse)}</div></div>')
        return f'''<div><label>Leitura {side}<select class="pick">{picked}</select></label>
{''.join(blocks)}</div>'''

    def stars(field, pt, en):
        controls = []
        for n in range(1, 6):
            controls.append(f'<label><input type="radio" name="{field}" value="{n}" aria-label="{n} de 5"><b aria-hidden="true"></b></label>')
        return f'''<fieldset><legend>{pt}<small lang="en">{en}</small></legend>
<div class="stars">{''.join(controls)}</div><output id="average-{field}"></output></fieldset>'''

    ghfile = f'{GH}/blob/main/{slug}'
    issue = f'{GH}/issues/new?template=verse.yml&amp;where={quote_plus(book["title"])}'
    return f'''<div id="workshop" role="region" aria-label="Oficina · Workshop" data-folder="{slug}" data-edition="{book['edition']}" data-title="{escape(book['title'])}">
<div class="eyebrow">Oficina de leitura <em>✦</em> Workshop</div>
{by_topic(tags, slug, '../../index.html')}
{credit_line(book, credits, book['edition'], current=True)}
<nav aria-label="Participar" class="jump">
<a href="#propostas">Propostas</a><a href="#versoes">Versões</a><a href="#voto">Avaliar</a>
<a href="#explicacao">Entender o poema</a><a href="#voz">Ler em voz alta</a><a href="#conversar">Sugerir</a></nav>
<div id="propostas" class="part">
<div id="live-proposals"></div>
{proposal(folder, book)}
<div id="pr-status" class="fine" role="status">Consulte também as <a href="{GH}/pulls">propostas no GitHub ↗</a></div>
</div>
<details id="versoes" class="part">
<summary>Comparar traduções <small>{len(editions)} versões · Compare versions</small></summary>
<p>Escolha duas versões e leia em voz alta. Qual delas soa melhor?</p>
<div class="pair versions">{column('A', book['edition'])}{column('B', len(editions) if book['edition'] != len(editions) else 1)}</div>
<div class="actions"><a href="#voto">Escolher minha favorita ↓</a><a href="{ghfile}/alternatives.md">História das versões ↗</a><a href="{GH}/blob/main/CREDITOS.md">Créditos e modelos ↗</a></div>
</details>
<div id="voto" class="part">
<h3>Sua leitura</h3>
<form id="ballot" hidden>
<div class="pair marks">{stars('poem', 'Avaliar o poema', 'Rate this poem')}{stars('translation', 'Avaliar a tradução publicada', 'Rate this translation')}</div>
<label class="favourite">Qual versão você prefere? <small lang="en">Your favourite</small>
<select name="favourite"><option value="">Sem preferência</option>{opts}</select></label>
<div class="fine" id="counts" aria-live="polite"></div>
<p class="fine" id="local" role="status">As escolhas ficam neste navegador.</p>
<div class="actions"><button type="submit" disabled>Publicar no GitHub ↗</button><button type="reset" class="clear">Limpar seleção local</button></div>
<p class="fine">O voto só entra na contagem pública quando você confirma o envio no GitHub com sua conta. Vale a última escolha por item. <a href="{GH}/blob/main/CONTRIBUTING.md">Como funciona</a></p>
</form>
<noscript>Para dar estrelas, ative o JavaScript. Você também pode enviar sua opinião pelo link abaixo.</noscript>
</div>
<details class="part" id="explicacao"><summary>Entender o poema <small>{title}</small></summary>
<div class="prose">{reading}</div>
<div class="actions"><a href="{issue}">Propor outra leitura ↗</a><a href="{GH}/edit/main/{slug}/explicacao/README.md">Editar explicação ↗</a></div>
</details>
<details class="part" id="nota"><summary>{score} <small>O que a tradução preserva</small></summary>
<div class="prose">{review}</div>
<div class="actions"><a href="{GH}/blob/main/AVALIACAO.md">Conferir os dez critérios ↗</a><a href="{ghfile}/commentary.md">Notas da tradução ↗</a><a href="#voz">Experimentar em voz alta ↓</a></div>
</details>
<details class="part" id="voz"><summary>Declamabilidade <small>Em voz alta · Reading aloud</small></summary>
<div class="prose">{voice.strip()}</div>
<p class="fine">Ensaio de leitura, sem efeito sobre a nota ou as estrelas.</p>
<div class="actions"><a href="{issue}&amp;title={quote_plus('Em voz alta · ' + book['title'])}">Contar como soou ↗</a><a href="{GH}/blob/main/AVALIACAO.md#declamabilidade">Como experimentar ↗</a></div>
</details>
<div class="part" id="conversar">
<h3>O que você mudaria?</h3>
<p>Vale apontar um verso que soou estranho, sugerir uma palavra ou escolher o próximo poema. Os formulários são públicos e aceitam português ou inglês.</p>
<div class="actions"><a href="{issue}">Criticar ou sugerir um verso ↗</a><a href="{GH}/issues/new?template=poem.yml">Sugerir um poema ↗</a></div>
</div>
<div class="actions end"><a href="../../index.html">‹ Todos os poemas</a><a href="{GH}#readme">Guia do leitor ↗</a><a href="#top">Voltar ao poema ↑</a></div>
</div>
<script>
{read(HERE / 'leitura.js')}
</script>'''


def build(file, tags, credits, slug=None, book=None):
    original = file.read_text(encoding='utf-8')
    css = read(HERE / 'tema.css')
    html = section(original, 'tema', '<script>\n' + read(HERE / 'tema.js') + '\n</script>')
    html = section(html, 'paleta', PALETTE)
    if book:
        verify_plate(file.parent, html)
        html = section(html, 'caderno', panel(file.parent, slug, book, tags, credits))
        css += '\n' + read(HERE / 'leitura.css')
    else:
        html = section(html, 'estante', shelf(ROOT, BOOKS, tags, GH))
        css += '\n' + read(HERE / 'temas.css')
    return section(html, 'oficina', css, css=True)


def main():
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument('--check', action='store_true')
    check = flags.parse_args().check
    tags, credits = catalog(ROOT, BOOKS)
    pages = {ROOT / 'index.html': build(ROOT / 'index.html', tags, credits)}
    for slug, book in BOOKS.items():
        file = ROOT / slug / 'bilingual.html'
        pages[file] = build(file, tags, credits, slug, book)
    stale = False
    for file, output in pages.items():
        if file.read_text(encoding='utf-8') != output:
            print(file.relative_to(ROOT))
            if check:
                stale = True
            else:
                file.write_text(output, encoding='utf-8')
    sys.exit(1 if stale else 0)


if __name__ == '__main__':
    main()
