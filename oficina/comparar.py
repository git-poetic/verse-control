"""One stored copy per version. Without scripts, the same texts open as details."""
from html import escape
from catalogo import credit_line
from fonetica import ipa_attribute


def compare(editions, book, original, sources, issue, offer, history, credits_url):
    edition = book['edition']
    target = book['lang']
    source = 'pt-BR' if target == 'en' else 'en'
    blocks = []
    for number, name, poem, title in editions:
        count_lines = sum(bool(line.strip()) for line in poem.splitlines())
        credit = credit_line(book, sources, number, lines=count_lines)
        blocks.append(f'''<details data-version="{number}" data-heading="{escape(title)}">
<summary>V{number} · {escape(name)}</summary>{credit}
<div class="lines" lang="{target}" data-ipa="{ipa_attribute(poem, target)}">{escape(poem)}</div></details>''')
    count = len(editions)
    if count < 2:
        return f'<details id="versoes" class="part"><summary data-en="Translation">Tradução</summary>{blocks[0]}</details>'
    return f'''<details id="versoes" class="part" open>
<summary><span data-en="Compare translations">Comparar traduções</span>
<small data-en="{count} versions · V{edition} featured">{count} versões · V{edition} em destaque</small></summary>
<div id="compare" hidden>
<div class="selectors">
<div><label><span data-en="First reading">Primeira leitura</span><select class="pick"></select></label></div>
<div><label><span data-en="Second reading">Segunda leitura</span><select class="pick"></select></label></div>
</div>
<div class="passage">
<label for="stanza" data-en="Passage">Trecho</label>
<select id="stanza"></select>
<div class="filters">
<label><input type="checkbox" id="highlight" checked> <span data-en="Highlight changes">Destacar mudanças</span></label>
<label><input type="checkbox" id="only-edits"> <span data-en="Changed lines only">Só versos diferentes</span></label>
<label><input type="checkbox" id="show-source" checked> <span data-en="Show original">Ver original</span></label>
<label><input type="checkbox" id="all-versions" aria-controls="parallel"> <span data-en="All versions">Todas as versões</span></label>
<label><input type="checkbox" id="show-ipa" aria-controls="parallel"> <span data-en="Pronunciation (IPA)">Pronúncia (IPA)</span></label>
</div></div>
<div class="compare-info"><div id="comparison-status" role="status"></div>
<button type="button" id="share" class="clear" data-en="Copy link">Copiar link</button></div>
<div class="fine" id="share-message" role="status"></div>
<input id="manual-copy" type="text" readonly aria-label="Link" hidden>
<div id="parallel"></div>
<div class="actions">
<a href="#voto" data-en="Choose a favourite ↓">Escolher favorita ↓</a>
<a id="discuss" href="{issue}" data-en="Discuss this reading ↗">Comentar a leitura ↗</a>
<a id="offer" href="{offer}" data-en="Offer a translation ↗">Propor tradução ↗</a>
</div>
</div>
<div id="archive">
<details open><summary>Original</summary>
<div id="source-lines" class="lines" lang="{source}" data-ipa="{ipa_attribute(original, source)}">{escape(original)}</div></details>
{chr(10).join(blocks)}
</div>
<div class="actions references">
<a href="{history}" data-en="Version history ↗">História das versões ↗</a>
<a href="{credits_url}" data-en="Credits and models ↗">Créditos e modelos ↗</a>
</div>
</details>'''
