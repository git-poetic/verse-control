"""Structural checks. All binary test inputs are placeholders, never real audio."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from escutar import export
from montar import BOOKS, ROOT, poem, read


class ListeningPage(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.manifest = self.folder/'manifest.json'
        self.output = self.folder/'listen.html'
        self.entries = []
        for slug, book in BOOKS.items():
            count = len([line for line in poem(read(ROOT/slug/'original.md')).splitlines() if line])
            numbers = range(1, len(book['versions'])+1) if book['lang']=='en' else [0]
            tracks = []
            for n in numbers:
                path = self.folder/f'test-{n}.mp3'
                path.write_bytes(b'placeholder')
                tracks.append(dict(n=n, file=path.name, seconds=count, times=list(range(count)), wave=[10,90]))
            self.entries.append(dict(slug=slug, source='Test', question='?', note='</script>', tracks=tracks))

    def page(self):
        self.manifest.write_text(json.dumps(self.entries), encoding='utf-8')
        export(self.manifest, self.output)
        txt = read(self.output)
        return json.loads(txt.split('<script id="data" type="application/json">')[1].split('</script>')[0])

    def test_round_trip(self):
        self.entries[0]['duo'] = self.entries[0]['tracks'][-2:]
        self.entries[0]['duoNote'] = 'Test'
        data = self.page()
        self.assertEqual(data[0]['note'], '</script>')
        self.assertEqual([t['n'] for t in data[0]['duo']], [3,4])
        for a, b in zip(data,self.entries):
            self.assertEqual([t['n'] for t in a['tracks']], [t['n'] for t in b['tracks']])
            if a['tracks'][0]['n'] == 0:
                self.assertIsNone(a['pt'])

    def test_disallow_bad_input(self):
        item = self.entries[0]['tracks'][0]
        for field, value in [('n',2), ('times',[0]), ('seconds',1),
                             ('wave',[-1]), ('file','../test.mp3')]:
            with self.subTest(field=field):
                old = item[field]
                item[field] = value
                with self.assertRaises(ValueError):
                    self.page()
                item[field] = old

    def test_misaligned_pair(self):
        entry = self.entries[0]
        pair = [dict(t) for t in entry['tracks'][:2]]
        pair[1]['seconds'] += 1
        entry['duo'] = pair
        with self.assertRaises(ValueError):
            self.page()

    def test_private_output(self):
        with self.assertRaises(ValueError):
            export(self.manifest, ROOT/'test.html')


if __name__ == '__main__':
    unittest.main()
