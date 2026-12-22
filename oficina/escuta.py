"""Optional audio of the original and/or one numbered translation."""
from pathlib import Path
import re

PLAYER = re.compile(r'\n<!-- escuta -->.*?<!-- /escuta -->', re.S)


def player(folder, key, track):
    filename, seconds = track
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*\.mp3', filename) or type(seconds) is not int or seconds < 1:
        raise ValueError(f'{folder.name}: confira o nome e a duração da faixa {key}')
    file = folder / 'audio' / filename
    if file.is_symlink() or not file.is_file() or not file.stat().st_size:
        raise ValueError(f'{folder.name}: confira a gravação {filename}')
    original = key == 'original'
    label = 'Original' if original else f'V{key}'
    src = f'audio/{filename}'
    return f'''<div class="recital" data-reading="{key}" data-seconds="{seconds}" lang="pt-BR">
<small>Voz de IA · {label}</small>
<audio controls preload="none" src="{src}" aria-label="Voz de IA · {label}"></audio>
<a href="{src}" hidden>MP3</a>
</div>'''


def recordings(source, folder: Path, book):
    # Remove only our own generated slots. Removing a mapping must retire its player.
    source = PLAYER.sub('', source)
    tracks = book.get('audio', {})
    if not tracks:
        return source
    if not tracks.keys() <= {'original', book['edition']}:
        raise ValueError(f'{folder.name}: confira a versão gravada e a versão em destaque')
    for heading, key in [('h1', 'original'), ('h2', book['edition'])]:
        marker = f'</{heading}>'
        if source.count(marker) != 1 or not re.search(r'<section\b[^>]*>\s*<' + heading + r'\b', source):
            raise ValueError(f'{folder.name}: confira a posição da gravação em {heading}')
        content = player(folder, key, tracks[key]) if key in tracks else ''
        slot = f'\n<!-- escuta --><div class="recital-slot">{content}</div><!-- /escuta -->'
        source = source.replace(marker, marker + slot)
    return source
