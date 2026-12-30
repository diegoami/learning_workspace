import tempfile
import unittest
from pathlib import Path
from kindle import request

TEXT = """IHRE KINDLE-NOTIZEN FÜR:
Example
2 Markierungen | 1 Notiz
Aqua Markierung | Stelle: 1.044
Optionen
First phrase with context.
Notiz: Remember this.
Pink Markierung | Stelle: 1.044
Another phrase.
    Second line.
Note | Location: 1,044
My note.
"""


class Notebook(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)/'study.db'

    def call(self, endpoint, **data):
        return request('/'+endpoint, data, self.path)

    def test_metadata_and_reimport(self):
        data = dict(title='Example', text=TEXT)
        first, second = self.call('preview', **data)['rows']
        self.assertEqual(first['color'],'Aqua')
        self.assertEqual(first['note'],'Remember this.')
        self.assertEqual(second['note'],'My note.')
        self.assertIn('\n    Second line.',second['text'])
        self.assertEqual(first['position'], 'Location 1044')
        self.assertEqual(first['position'],second['position'])
        self.assertEqual(self.call('approve',rows=[first,second,first])['added'],2)
        self.assertTrue(all(x['duplicate'] for x in self.call('preview',**data)['rows']))
        self.assertFalse(self.call('preview',title='Other edition',text=TEXT)['rows'][0]['duplicate'])

    def test_approval_and_rating(self):
        row = self.call('preview',title='Example',text='Highlight (Yellow) - Page 4 | Location 912\nabc def')['rows'][0]
        self.assertEqual(row['position'],'Location 912')
        self.assertEqual(self.call('cards'),[])
        row.update(direct='https://example.org/book#passage',prompt='A better question?')
        self.call('approve',rows=[row])
        card = self.call('cards')[0]
        self.assertEqual(card['direct'], row['direct'])
        self.call('rate',id=card['id'],grade='Good')
        self.assertEqual(self.call('cards')[0]['reviews'],1)

    def test_bad_input(self):
        with self.assertRaises(ValueError):
            self.call('preview',title='Book',text='Only a heading')
        rows = self.call('preview',title='Demo',text=TEXT)['rows']
        rows[-1]['related']='javascript:alert(1)'
        with self.assertRaises(ValueError):
            self.call('approve',rows=rows)
        self.assertEqual(self.call('cards'),[])

    def test_empty_and_repeated_highlights(self):
        data='Yellow highlight | Location: 123\nSome words\n'
        preview = self.call('preview',title='Demo',text=data+data+'Blue highlight | Location: 124')
        self.assertEqual([x['duplicate'] for x in preview['rows']],[False,True])
        self.assertEqual(len(preview['warnings']),1)
