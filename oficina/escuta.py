"""Listening controls for the original and numbered translations."""
from html import escape
from pathlib import Path
import re
from urllib.parse import quote

PLAYER = re.compile(r'\n<!-- escuta -->.*?<!-- /escuta -->', re.S)
HEADING = re.compile(r'<section\b[^>]*>\s*<(?P<h>h[12])\b[^>]*>.*?</(?P=h)>', re.S)


def player(folder, key, track, edition):
    filename, seconds = track
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*\.mp3', filename) or type(seconds) is not int or seconds < 1:
        raise ValueError(f'{folder.name}: confira o nome e a duração da faixa {key}')
    file = folder / 'audio' / filename
    if file.is_symlink() or not file.is_file() or not file.stat().st_size:
        raise ValueError(f'{folder.name}: confira a gravação {filename}')
    label = 'Original' if key == 'original' else f'V{key}'
    hidden = '' if key in ('original', edition) else ' hidden'
    src = f'audio/{filename}'
    return f'''<div class="recital" data-reading="{key}" data-seconds="{seconds}" lang="pt-BR"{hidden}>
<small>Voz de IA · {label}</small>
<audio hidden preload="none" aria-label="Voz de IA · {label}"></audio>
<a href="{src}">Abrir MP3</a>
</div>'''


def recordings(source, folder: Path, book):
    # Remove only our own generated slots. Removing a mapping must retire its player.
    source = PLAYER.sub('', source)
    tracks = book.get('audio', {})
    if not tracks:
        return source
    numbered = [key for key in tracks if key != 'original']
    if any(type(k) is not int or not 1 <= k <= len(book['versions']) for k in numbered):
        raise ValueError(f'{folder.name}: confira os números das versões gravadas')
    # Longfellow has an author h1 and two title h2s. Match the two columns in order.
    before, opening, rest = source.partition('<main>')
    plate, closing, after = rest.partition('</main>')
    headings = list(HEADING.finditer(plate))
    if not closing or len(headings) != 2:
        raise ValueError(f'{folder.name}: confira os títulos das duas colunas')
    sides = [['original'] if 'original' in tracks else [], sorted(numbered)]
    slug = quote(f'{folder.parent.name}/{folder.name}')
    pt, en = ('Ouvir às cegas · inglês', 'Blind listening · English') if len(numbered) > 1 else (
        'Sala de escuta', 'Listening room')
    room = (f'<a class="recital-room" lang="pt-BR" data-en="{escape(en)}" '
            f'href="../../escuta/index.html?p={slug}">{escape(pt)}</a>')
    for i in (1, 0):
        pos = headings[i].end()
        content = ''.join(player(folder, k, tracks[k], book['edition']) for k in sides[i])
        if i == (1 if sides[0] else 0):
            content += room
        slot = f'\n<!-- escuta --><div class="recital-slot">{content}</div><!-- /escuta -->'
        plate = plate[:pos] + slot + plate[pos:]
    return before + opening + plate + closing + after
