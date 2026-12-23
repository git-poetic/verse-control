"""Build self-contained reading pages. Run from any directory, with Python 3.9+."""
import argparse
import json
from base64 import b64encode
from html import escape, unescape
from pathlib import Path
import re
import sys
from urllib.parse import quote_plus
from comparar import compare
from escuta import recordings
from catalogo import by_topic, catalog, credit_line, shelf
from notas import commentary

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
GH = 'https://github.com/git-poetic/verse-control'
PALETTE = '''<span class="display-options"><label class="palette" hidden><select id="theme" aria-label="Tema de leitura · Reading theme" title="Tema de leitura · Reading theme">
<option value="dark" data-en="Night">Noite</option><option value="light" data-en="Paper">Papel</option><option value="tinta" data-en="Ink">Tinta</option><option value="aurora" data-en="Dawn">Aurora</option>
<option value="poente-claro" data-en="Peach">Pêssego</option><option value="poente" data-en="Dusk">Poente</option>
</select></label>
<button type="button" id="sleep" aria-pressed="false" aria-label="Modo sono" title="Modo sono" hidden>
<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round">
<path d="M20.8 14A9.2 9.2 0 0 1 10 3.2 9.1 9.1 0 1 0 20.8 14Z"/></svg>
</button></span>'''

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
    'alceu-wamosy/duas-almas': {
        'title': 'Duas Almas', 'lang': 'en', 'edition': 1,
        'versions': [
            ('A estrada · Rimas', 'translation.md'),
            ('O espelho · Sem rima', 'versoes/02.md'),
            ('A ausência · Verso livre', 'versoes/03.md'),
        ],
    },
    'euclides-da-cunha/se-acaso-uma-alma-se-fotografasse': {
        'title': 'Se acaso uma alma se fotografasse', 'lang': 'en', 'edition': 1,
        'versions': [
            ('O golpe final', 'translation.md'),
            ('A rima inteira', 'versoes/02.md'),
            ('Ao pé da foto', 'versoes/03.md'),
        ],
        'reference': (
            'Ver a fotografia · p. 194 do PDF ↗', 'See the photograph · PDF p. 194 ↗',
            'https://www.academia.org.br/sites/default/files/publicacoes/arquivos/revsita-brasileira-59.pdf#page=194',
        ),
    },
    'raimundo-correia/mal-secreto': {
        'title': 'Mal Secreto', 'lang': 'en', 'edition': 1,
        'versions': [
            ('O olhar alheio', 'translation.md'),
            ('O espelho', 'versoes/02.md'),
            ('A nossa voz', 'versoes/03.md'),
        ],
        'reference': (
            'Ler no prefácio de Machado de Assis · 1883 · PDF p. 12 ↗',
            'Read in the preface by Machado de Assis · 1883 · PDF p. 12 ↗',
            'https://digital.bbm.usp.br/bitstream/bbm/7827/1/45000024962_Output.o.pdf#page=12',
        ),
    },
    'guimaraes-passos/soneto': {
        'title': 'Soneto', 'lang': 'en', 'edition': 1,
        'versions': [
            ('Longe e perto', 'translation.md'),
            ('Aos olhos', 'versoes/02.md'),
            ('O lugar de partida', 'versoes/03.md'),
        ],
    },
    'lucio-de-mendonca/o-rebelde': {
        'title': 'O rebelde', 'lang': 'en', 'edition': 1,
        'versions': [
            ('A onda e o sorriso', 'translation.md'),
            ('O resmungo', 'versoes/02.md'),
            ('De cão a cão', 'versoes/03.md'),
        ],
        'reference': (
            'Outra leitura em A Semana · 1886 · p. 36 ↗',
            'Another reading in A Semana · 1886 · p. 36 ↗',
            'https://digital.bbm.usp.br/bitstream/bbm/6830/6/Anno.2_n.57_45000033190_Output.o.pdf#page=6',
        ),
    },
    'junqueira-freire/soneto': {
        'title': 'Soneto · Junqueira Freire', 'lang': 'en', 'edition': 1,
        'versions': [
            ('O nome e o sorriso', 'translation.md'),
            ('A terra que me abriga', 'versoes/02.md'),
            ('O último passo', 'versoes/03.md'),
        ],
        'reference': (
            'Ler em A Época · 23 de março de 1941 · PDF p. 6 ↗',
            'Read in A Época · 23 March 1941 · PDF p. 6 ↗',
            'https://hemeroteca-pdf.bn.gov.br/097209/per097209_1941_00123.pdf#page=6',
        ),
    },
    'vicente-de-carvalho/velho-tema': {
        'title': 'Velho Tema', 'lang': 'en', 'edition': 1,
        'versions': [
            ('Os frutos de ouro', 'translation.md'),
            ('Onde estamos', 'versoes/02.md'),
            ('Onde plantamos', 'versoes/03.md'),
        ],
        'reference': (
            'Ler em Poemas e canções · 1917 · PDF p. 29 ↗',
            'Read in Poemas e canções · 1917 · PDF p. 29 ↗',
            'https://digital.bbm.usp.br/bitstream/bbm/5144/1/003930_COMPLETO.pdf#page=29',
        ),
    },
    'padre-antonio-tomas/contraste': {
        'title': 'Contraste', 'lang': 'en', 'edition': 1,
        'versions': [
            ('O mesmo passo', 'translation.md'),
            ('Sem pressa de rimar', 'versoes/02.md'),
            ('A cada dia', 'versoes/03.md'),
        ],
        'reference': (
            'Outra leitura na Academia Cearense de Letras · p. 83 ↗',
            'Another reading at the Academia Cearense de Letras · p. 83 ↗',
            'https://www.academiacearensedeletras.org.br/revista/Colecao_Diversos/Poetas_Academia/ACL_Poetas_da_Academia_26_Antonio_Tomas_padre.pdf#page=2',
        ),
    },
}


def read(file):
    return file.read_text(encoding='utf-8').strip()


# Both reading paths use the same public copies. Adjusted pairs are room-only.
RECORDINGS = json.loads(read(HERE / 'sala/faixas.json'))
for entry in RECORDINGS:
    BOOKS[entry['slug']]['audio'] = {
        t['n'] or 'original': (t['file'], round(t['seconds'])) for t in entry['tracks']
    }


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
            markdown = read(folder / source)
            title = markdown.splitlines()[0].removeprefix('# ')
            text = poem(markdown)
        else:
            title = ''
            start = archive.index('\n' + source) + 1
            text = '\n\n'.join(archive[start:].split('\n\n')[:n])
        yield index, name, clean(text), title


def proposal(folder, book):
    if 'snapshot' not in book:
        return ''
    number, sha = book['snapshot']
    url = f'{GH}/pull/{number}'
    md = read(folder / f'versoes/pr-{number}.md')
    def parts(text):
        question, table, notes = text.split('\n\n', 2)
        rows = [[cell.strip() for cell in line.strip('|').split('|')] for line in table.splitlines()]
        return question, rows, notes
    question, rows, notes = parts(md)
    question_en, rows_en, notes_en = parts(read(folder / f'versoes/pr-{number}.en.md'))
    if rows_en[2:] != rows[2:]:
        raise ValueError(f'{folder.name}: as duas apresentações da proposta devem citar os mesmos versos')
    columns = []
    for side in (0, 1):
        col = '\n'.join(escape(row[side]) for row in rows[2:])
        columns.append(f'<div><h4 data-en="{escape(rows_en[0][side])}">{escape(rows[0][side])}</h4><div class="lines" lang="{book["lang"]}">{col}</div></div>')
    changes = []
    for side, sign in enumerate('−+'):
        for row in rows[2:]:
            changes.append(f'<div class="change{side}">{sign} {escape(row[side])}</div>')
    return f'''<div id="snapshot" data-number="{number}" data-sha="{sha}" data-body="{escape(md)}">
<div class="eyebrow" id="snapshot-label" data-en="Proposal #{number} · Workshop copy">Proposta nº {number} · cópia da oficina</div>
<h3 data-en="{escape(question_en)}">{escape(question)}</h3>
<div class="pair">{''.join(columns)}</div>
<div class="prose">{parallel(prose(notes), prose(notes_en), 'Original proposal in Portuguese')}</div>
<details class="diff"><summary data-en="See changes line by line">Ver as mudanças verso a verso</summary>
<div class="patch" tabindex="0" lang="{book['lang']}">{''.join(changes)}</div>
<a href="{url}/changes/{sha}" data-en="All changes on GitHub ↗">Ver todos os arquivos desta revisão no GitHub ↗</a></details>
<div class="actions"><a href="#versoes" data-en="Compare the versions ↑">Comparar as versões ↑</a><a href="#voto" data-en="Vote for a favourite ↑">Votar na favorita ↑</a><a href="{url}" data-en="Comment on proposal #{number} ↗">Comentar a proposta nº {number} ↗</a></div>
</div>'''


def subtitle(heading):
    # Both note readers already escape the Markdown heading.
    pt, _, en = heading.partition(' / ')
    if not en:
        return f'<small lang="pt-BR">{pt}</small>'
    return f'<small data-en="{en}">{pt}</small>'


def parallel(pt, en, label):
    if not en:
        return f'<div lang="pt-BR">{pt}</div>'
    return (f'<div lang="pt-BR">{pt}</div>'
            f'<details class="parallel"><summary lang="en" data-en="{label}">In English</summary>'
            f'<div lang="en">{en}</div></details>')


def panel(folder, slug, book, tags, credits):
    title, reading = note(folder, 'explicacao/README.md')
    notes_title, notes, en_notes = commentary(read(folder / 'commentary.md'), folder, ROOT, GH, inline)
    pt, _, en = reading.partition('<h4>In English</h4>')
    reading = parallel(pt, en, 'Read in Portuguese')
    notes = parallel(notes, en_notes, 'Full notes and sources in Portuguese')
    if 'reference' in book:
        pt_label, en_label, url = map(escape, book['reference'])
        reading += f'<p><a href="{url}" data-en="{en_label}">{pt_label}</a></p>'
    score, review = note(folder, 'avaliacao.md')
    review, separator, voice = review.partition('<h4>Declamabilidade</h4>')
    if not separator or not voice.strip():
        raise ValueError(f'{slug}/avaliacao.md: falta a seção ## Declamabilidade')
    en_score, en_review = note(folder, 'avaliacao.en.md')
    en_review, sep, en_voice = en_review.partition('<h4>Reading aloud</h4>')
    total = score.split(' · ')[-1]
    if (not sep or not en_voice.strip() or en_score != 'Workshop score · ' + total
            or f'V{book["edition"]}' not in en_review.split('</p>', 1)[0]
            or re.findall(r'\b\d+/(?:2|10)\b', review) != re.findall(r'\b\d+/(?:2|10)\b', en_review)):
        raise ValueError(f'{slug}/avaliacao.en.md: confira a edição, as notas e a seção Reading aloud')
    editions = list(versions(folder, book))
    names = {
        'Primeira tradução': 'First translation', 'Registro intermediário': 'Earlier draft',
        'Edição publicada': 'Published edition', 'Candidata · Sweep past': 'Proposal · Sweep past',
        'O soneto · Rimas': 'Sonnet · Rhymed', 'A voz · Sem rima': 'Voice · Unrhymed',
        'A intimidade · Verso livre': 'Intimacy · Free verse',
        'A estrada · Rimas': 'The road · Rhymed', 'O espelho · Sem rima': 'The mirror · Unrhymed',
        'A ausência · Verso livre': 'Absence · Free verse',
        'O golpe final': 'The last word', 'A rima inteira': 'Full rhyme',
        'Ao pé da foto': 'Beside the photograph',
        'O olhar alheio': 'In another’s eyes', 'O espelho': 'The mirror',
        'A nossa voz': 'Our voice',
        'Longe e perto': 'Far and near', 'Aos olhos': 'To the eyes',
        'O lugar de partida': 'Where I began',
        'A onda e o sorriso': 'The wave and the smile', 'O resmungo': 'The grumble',
        'De cão a cão': 'From dog to dog',
        'O nome e o sorriso': 'The name and the smile',
        'A terra que me abriga': 'The earth that shelters me',
        'O último passo': 'The last step',
        'Os frutos de ouro': 'Golden fruit', 'Onde estamos': 'Where we are',
        'Onde plantamos': 'Where we plant',
        'O mesmo passo': 'The same step', 'Sem pressa de rimar': 'In no hurry to rhyme',
        'A cada dia': 'Each day',
    }
    opts = ''.join(f'<option value="{i}" data-en="V{i} · {escape(names.get(name, name))}">'
                   f'V{i} · {escape(name)}</option>' for i, name, _, _ in editions)

    def stars(field, pt, en):
        controls = []
        for n in range(1, 6):
            controls.append(f'<label><input type="radio" name="{field}" value="{n}" aria-label="{n} de 5"><b aria-hidden="true"></b></label>')
        return f'''<fieldset><legend data-en="{en}">{pt}</legend>
<div class="stars">{''.join(controls)}</div><output id="average-{field}"></output></fieldset>'''

    ghfile = f'{GH}/blob/main/{slug}'
    issue = f'{GH}/issues/new?template=verse.yml&amp;where={quote_plus(book["title"])}'
    challenge = issue + quote_plus(f' · V{book["edition"]}')
    offer = (f'{GH}/issues/new?template=translation.yml&amp;poem={quote_plus(book["title"])}'
             f'&amp;title={quote_plus("Tradução · " + book["title"])}')
    contrast = compare(editions, book, clean(poem(read(folder / 'original.md'))), credits, issue, offer,
                       f'{ghfile}/alternatives.md', f'{GH}/blob/main/CREDITOS.md')
    return f'''<div id="workshop" tabindex="-1" role="region" aria-labelledby="work-title" data-folder="{slug}" data-edition="{book['edition']}" data-title="{escape(book['title'])}">
<div class="eyebrow"><span id="work-title" role="heading" aria-level="2" data-en="Reading workshop">Oficina de leitura</span>
<em aria-hidden="true">✦</em><a lang="en" href="?lang=en#workshop" id="change-lang" data-en="Português" hidden>English</a></div>
{by_topic(tags, slug, '../../index.html')}
{credit_line(book, credits, book['edition'], current=True)}
<nav aria-labelledby="work-title" class="jump">
<a href="#versoes" data-en="Compare">Comparar</a><a href="#voto" data-en="Rate">Avaliar</a>
<a href="#explicacao" data-en="Explore the poem">Entender o poema</a><a href="#notas" data-en="Translation notes">Notas da tradução</a>
<a href="#nota" data-en="Workshop score">Nota da oficina</a>
<a href="#voz" data-en="Read aloud">Ler em voz alta</a>
<a href="#propostas" data-en="Proposals">Propostas</a><a href="#conversar" data-en="Contribute">Participar</a></nav>
{contrast}
<div id="voto" tabindex="-1" class="part">
<h3 data-en="Your reading">Sua leitura</h3>
<form id="ballot" hidden>
<div class="pair marks">{stars('poem', 'Avaliar o poema', 'Rate the poem')}{stars('translation', 'Avaliar a tradução publicada · V' + str(book['edition']), 'Rate the featured translation · V' + str(book['edition']))}</div>
<label class="favourite"><span data-en="Which version do you prefer?">Qual versão você prefere?</span>
<select name="favourite"><option value="" data-en="No preference">Sem preferência</option>{opts}</select></label>
<div class="fine" id="counts" aria-live="polite"></div>
<p class="fine" id="local" role="status" data-en="Your choices stay in this browser.">As escolhas ficam neste navegador.</p>
<div class="actions"><button type="submit" disabled data-en="Publish on GitHub ↗">Publicar no GitHub ↗</button><button type="reset" class="clear" data-en="Clear local choices">Limpar seleção local</button></div>
<p class="fine"><span data-en="Your vote counts only after you submit the form on GitHub. The latest vote per item counts.">O voto só entra na contagem pública quando você confirma o envio no GitHub com sua conta. Vale a última escolha por item.</span> <a href="{GH}/blob/main/CONTRIBUTING.md" data-en="How voting works">Como funciona</a></p>
</form>
<noscript>Para dar estrelas, ative o JavaScript. Você também pode enviar sua opinião pelo link abaixo.</noscript>
</div>
<div id="propostas" tabindex="-1" class="part">
<div id="live-proposals"></div>
{proposal(folder, book)}
<div id="pr-status" class="fine" role="status"><a href="{GH}/pulls" data-en="View proposals on GitHub ↗">Consultar propostas no GitHub ↗</a></div>
</div>
<details class="part" id="explicacao"><summary><span data-en="Explore the poem">Entender o poema</span> {subtitle(title)}</summary>
<div class="prose">{reading}</div>
<div class="actions"><a href="#notas" data-en="Translation notes ↓">Notas da tradução ↓</a><a href="{issue}" data-en="Offer another reading ↗">Propor outra leitura ↗</a><a href="{GH}/edit/main/{slug}/explicacao/README.md" data-en="Edit the explanation ↗">Editar explicação ↗</a></div>
</details>
<details class="part" id="notas"><summary><span data-en="Translation notes">Notas da tradução</span> {subtitle(notes_title)}</summary>
<div class="prose">{notes}</div>
<div class="actions"><a href="#versoes" data-en="Compare translations ↑">Comparar traduções ↑</a><a href="{ghfile}/commentary.md" data-en="Full notes on GitHub (PT) ↗">Ver notas no GitHub ↗</a><a href="{GH}/edit/main/{slug}/commentary.md" data-en="Edit notes ↗">Editar notas ↗</a></div>
</details>
<details class="part" id="nota"><summary><span data-en="Workshop score · V{book['edition']} · {total}">Nota da oficina · V{book['edition']} · {total}</span> <small data-en="Featured translation">Tradução publicada</small></summary>
<div class="prose">{parallel(review, en_review, 'Assessment in Portuguese')}</div>
<div class="actions"><a href="{GH}/blob/main/AVALIACAO.md" data-en="How the ten points work ↗">Conferir os dez critérios ↗</a><a href="{challenge}" data-en="Question a score or a criterion ↗">Discutir a nota ou um critério ↗</a><a href="#voz" data-en="Read aloud ↓">Experimentar em voz alta ↓</a></div>
</details>
<details class="part" id="voz"><summary><span data-en="Reading aloud">Declamabilidade</span> <small data-en="Unscored">Sem pontuação</small></summary>
<div class="prose">{parallel(voice.strip(), en_voice.strip(), 'Reading aloud in Portuguese')}</div>
<p class="fine" data-en="This exercise does not affect the score or ratings.">Ensaio de leitura, sem efeito sobre a nota ou as estrelas.</p>
<div class="actions"><a href="{issue}&amp;title={quote_plus('Em voz alta · ' + book['title'])}" data-en="Tell us how it sounded ↗">Contar como soou ↗</a><a href="{GH}/blob/main/AVALIACAO.md#declamabilidade" data-en="How to try it ↗">Como experimentar ↗</a></div>
</details>
<div class="part" id="conversar" tabindex="-1">
<h3 data-en="What would you change?">O que você mudaria?</h3>
<p data-en="Send a line or a full translation. Give credit and mention any use of AI. You can review your proposal before posting it publicly on GitHub.">Pode ser um verso ou uma tradução inteira. Indique os créditos e conte se usou IA. Antes de publicar a proposta no GitHub, você poderá conferir o texto.</p>
<div class="actions"><a href="{issue}" data-en="Discuss a line ↗">Comentar um verso ↗</a><a href="{offer}" data-en="Offer a translation ↗">Propor tradução ↗</a><a href="{GH}/issues/new?template=poem.yml" data-en="Suggest a poem ↗">Sugerir um poema ↗</a></div>
</div>
<div class="actions end"><a href="../../index.html" data-en="‹ All poems">‹ Todos os poemas</a><a href="{GH}#readme" data-en="Reader’s guide ↗">Guia do leitor ↗</a><a href="#top" data-en="Back to the poem ↑">Voltar ao poema ↑</a></div>
</div>
<script>
{read(HERE / 'idioma.js')}
{read(HERE / 'retomar.js')}
</script>
<script>
(function () {{
'use strict';
{read(HERE / 'ipa.js')}
{read(HERE / 'alternar.js')}
{read(HERE / 'comparar.js')}
}})();
</script>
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
        html = recordings(html, file.parent, book)
        workshop = panel(file.parent, slug, book, tags, credits)
        if book.get('audio'):
            css += '\n' + read(HERE / 'escuta.css')
            workshop += '\n<script>\n' + read(HERE / 'escuta.js') + '\n</script>'
        html = section(html, 'caderno', workshop)
        css += '\n' + read(HERE / 'leitura.css') + '\n' + read(HERE / 'comparar.css') + '\n' + read(HERE / 'ipa.css') + '\n' + read(HERE / 'retomar.css')
    else:
        image = b64encode((HERE / 'mar.webp').read_bytes()).decode('ascii')
        html = section(html, 'paisagem',
                       '<span class="land" aria-hidden="true">'
                       f'<img src="data:image/webp;base64,{image}" width="2172" height="724" alt=""></span>')
        html = section(html, 'estante', shelf(ROOT, BOOKS, tags, GH))
        css += '\n' + read(HERE / 'temas.css')
    html = section(html, 'oficina', css, css=True)
    if '<!-- revisao -->' not in html:
        html = html.replace('</body>', '<!-- revisao -->\n<!-- /revisao -->\n</body>')
    return section(html, 'revisao', f'''<a id="site-build" href="{GH}/commits/main/" title="GitHub Pages · main">main ↗</a>
<script>
{read(HERE / 'revisao.js')}
</script>''')


def main():
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument('--check', action='store_true')
    check = flags.parse_args().check
    tags, credits = catalog(ROOT, BOOKS)
    pages = {ROOT / 'index.html': build(ROOT / 'index.html', tags, credits)}
    for slug, book in BOOKS.items():
        file = ROOT / slug / 'bilingual.html'
        pages[file] = build(file, tags, credits, slug, book)
    from escutar import public_page
    pages[ROOT / 'escuta/index.html'] = public_page(RECORDINGS, credits)
    stale = False
    for file, output in pages.items():
        if not file.exists() or file.read_text(encoding='utf-8') != output:
            print(file.relative_to(ROOT))
            if check:
                stale = True
            else:
                file.parent.mkdir(exist_ok=True)
                file.write_text(output, encoding='utf-8')
    sys.exit(1 if stale else 0)


if __name__ == '__main__':
    main()
