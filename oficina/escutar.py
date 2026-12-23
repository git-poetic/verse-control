"""Build the listening room, with linked public MP3s or embedded private copies."""
from argparse import ArgumentParser
from base64 import b64encode
from pathlib import Path
import json
import math
import re

from catalogo import NOTES_EN, catalog, credit_value_en, roman
from fonetica import transcribe
from montar import BOOKS, HERE, PALETTE, ROOT, clean, poem, read, versions


def encode(path):
    return b64encode(path.read_bytes()).decode('ascii')


def split(text):
    return [s.splitlines() for s in clean(text).split('\n\n')]


def translation_credit(version, entry):
    who, model, build, note, match = entry
    pt = f'{version} · Tradução de {who}. Modelo informado — {model}. Build — {build}. {note}'
    en = (f'{version} · Translated by {who}. Reported model — {credit_value_en(model)}. '
          f'Build — {credit_value_en(build)}. {NOTES_EN.get(note, note)}')
    if match:
        pt += f' Modelo da resposta que contém o texto integral — {match[0]}.'
        en += f' Model of the reply containing the full text — {match[0]}.'
    return pt, en


def assemble(config, folder, credits, translations, public=False):
    slug = config['slug']
    book = BOOKS[slug]
    base = ROOT / slug
    source = read(base / 'original.md')
    name = source.splitlines()[0].removeprefix('# ')
    author = source.splitlines()[2].strip('*')
    original = split(poem(source))
    english = book['lang'] == 'en'
    if english:
        default = read(base / 'translation.md').splitlines()[0].removeprefix('# ')
        texts = {n: (heading or default, label, split(text))
                 for n, label, text, heading in versions(base, book)}
    else:
        texts = {0: (name, 'Inglês', original)}
    shape = list(map(len, original))
    first = [sum(shape[:i]) for i in range(len(shape))]

    def track(spec):
        n = spec['n']
        heading, label, lines = texts[n]
        filename = spec['file']
        if not re.fullmatch(r'[a-zA-Z0-9_-]+\.mp3', filename):
            raise ValueError(filename)
        path = (base / 'audio' if public else folder) / filename
        if path.is_symlink() or not path.stat().st_size:
            raise ValueError(filename)
        times = spec['times']
        duration = spec['seconds']
        if (list(map(len, lines)) != shape or len(times) != sum(shape) or times[0] != 0
                or not all(isinstance(t, (float, int)) and math.isfinite(t) for t in times+[duration])
                or not all(a < b for a, b in zip(times, times[1:]+[duration]))):
            raise ValueError(f'{slug} · {filename} · confira os tempos dos versos')
        peaks = spec['wave']
        if not peaks or not all(type(x) is int and 0 <= x <= 100 for x in peaks):
            raise ValueError(f'{filename} · confira as amplitudes')
        credit = f'Texto original de {author}.'
        if n:
            credit, translated = translation_credit(f'V{n}', credits[book['title'], f'V{n}'])
            translations[credit] = translated
        ipa = [[transcribe(line, 'en') for line in group] for group in lines]
        media = dict(src=f'../{slug}/audio/{filename}') if public else dict(audio=encode(path))
        return dict(n=n, title=heading, label=label, verses=lines, ipa=ipa, credit=credit,
                    times=times, seconds=duration, wave=peaks, note=spec.get('note',''), **media)

    items = config['tracks']
    if sorted(item['n'] for item in items) != sorted(texts):
        raise ValueError(f'{slug} · falta ou repetição de uma versão')
    result = dict(id=roman(list(BOOKS).index(slug)+1), name=name, author=author,
                  slug=slug, first=first, roman=[roman(i+1) for i in range(len(first))],
                  pt=original if english else None, edition=book['edition'] if english else 0,
                  tracks=[track(item) for item in items], note=config['note'],
                  question=config['question'], source=config.get('source', ''))
    if 'duo' in config:
        duo = [track(item) for item in config['duo']]
        if (len(duo) != 2 or duo[0]['n'] == duo[1]['n'] or duo[0]['seconds'] != duo[1]['seconds']
                or any(duo[0]['times'][i] != duo[1]['times'][i] for i in first)):
            raise ValueError(f'{slug} · confira as duas leituras de pausas ajustadas')
        result.update(duo=duo, duoNote=config['duoNote'])
    return result


def export(manifest, target):
    if any(ROOT in p.resolve().parents for p in (manifest,target)):
        raise ValueError('Mantenha gravações e prévias privadas fora do repositório.')
    _, credits = catalog(ROOT, BOOKS)
    translations = {}
    books = [assemble(config, manifest.parent, credits, translations) for config in json.loads(read(manifest))]
    if not books or len({b['slug'] for b in books}) != len(books):
        raise ValueError('Índice vazio ou repetido.')
    target.write_text(render(books, False, translations), encoding='utf-8')


def public_page(recordings, credits):
    if not recordings or len({c['slug'] for c in recordings}) != len(recordings):
        raise ValueError('Confira os poemas com áudio')
    translations = {}
    books = [assemble(c, None, credits, translations, public=True) for c in recordings]
    return render(books, True, translations)


def render(books, public, translations):
    src = HERE / 'sala'
    words = json.loads(read(src/'ingles.json'))
    words.update(translations)
    data = json.dumps(books, ensure_ascii=False, separators=(',',':'), allow_nan=False)
    parts = dict(MODE='public' if public else 'local',
                 MEDIA="'self'" if public else 'blob: data:',
                 HOME='../index.html' if public else 'https://git-poetic.github.io/verse-control/',
                 SCOPE='Inglês' if public else 'Escuta privada',
                 STYLE=read(HERE/'tema.css')+'\n'+read(src/'estilo.css'),
                 ENGLISH=json.dumps(words, ensure_ascii=False,
                                    separators=(',',':')).replace('<',r'\u003c'),
                 APP=read(src/'leitor.js'), THEME=read(HERE/'tema.js'), PALETTE=PALETTE,
                 SEA=encode(HERE/'mar.webp'), RECORDS=data.replace('<',r'\u003c'))
    html = re.sub(r'@@([A-Z]+)@@', lambda m: parts[m[1]], read(src / 'estrutura.html.in'))
    return html+'\n'


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    if args.target.exists():
        parser.error('Escolha um arquivo novo para a prévia.')
    export(args.manifest, args.target)
