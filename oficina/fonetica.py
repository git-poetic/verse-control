"""Build a broad pronunciation guide for the words in the collection, offline."""
from functools import lru_cache
from html import escape
from pathlib import Path
import re

LEXICON = Path(__file__).with_name('pronuncia')
WORD = re.compile(r"[^\W\d_]+(?:'[^\W\d_]+)*")
VOWELS = 'aeiouɑɒɔəɛɜɪʊʌæɐẽĩõũ'


@lru_cache(maxsize=2)
def lexicon(lang):
    path = LEXICON / (lang + '.tsv')
    result = {}
    for i, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        word, sep, value = line.partition('\t')
        if (not sep or word in result or not WORD.fullmatch(word) or word != word.lower()
                or not re.fullmatch(r'[a-zẽĩõũɑɐɒæɔəɛɜɡɪɲʎŋɾʁʃʊʒʌðθˈˌː̃]+', value)):
            raise ValueError(f'{path.name} · linha {i} inválida ou repetida · {word}')
        result[word] = value
    return result


def transcribe(line, lang):
    tokens = list(WORD.finditer(line.lower().replace('’', "'")))
    words = [token.group() for token in tokens]
    if not line.strip():
        return ''
    if not words or any(c.isdigit() for c in line):
        raise ValueError(f'Confira a pronúncia deste verso · {line}')
    table = lexicon(lang)
    try:
        sounds = [table[w] for w in words]
    except KeyError as missing:
        raise ValueError(f'Falta {missing} em {lang}.tsv · {line}') from None
    # Limited contextual variants. Do not add pauses or impose metrical elision.
    if lang == 'en':
        for i, word in enumerate(words):
            if word == 'lives' and i and words[i-1] == 'our':
                sounds[i] = 'laɪvz'
            if word == 'for' and i == len(words)-1:
                sounds[i] = 'fɔː'
            if i+1 < len(words) and sounds[i+1].lstrip('ˈˌ').startswith(tuple(VOWELS)):
                if word == 'the':
                    sounds[i] = 'ði'
                elif word == 'to':
                    sounds[i] = 'tu'
                elif word.endswith(('r', 're')) and line[tokens[i].end():tokens[i+1].start()].isspace():
                    sounds[i] += 'r'
    else:
        for i, sound in enumerate(sounds[:-1]):
            gap = line[tokens[i].end():tokens[i+1].start()]
            if (sound.endswith('s') and gap.isspace()
                    and sounds[i+1].lstrip('ˈˌ').startswith(tuple(VOWELS + 'bvdɡzʒlmnrɾʁɲʎwj'))):
                sounds[i] = sound[:-1] + 'z'
    for i in range(len(words)-1):
        if lang == 'en' and words[i] == 'to' and line[tokens[i].end():tokens[i+1].start()] == '-':
            sounds[i+1] = 'ˈ' + sounds[i+1].lstrip('ˈ')
            sounds[i] += sounds[i+1]
            sounds[i+1] = ''
    return ' '.join(s for s in sounds if s)


def ipa_attribute(text, language):
    lang = language.split('-')[0]
    return '&#10;'.join(escape(transcribe(line, lang)) for line in text.split('\n'))
