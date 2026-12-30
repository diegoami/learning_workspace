"""One book per import. Store only explicitly approved questions."""
import hashlib
import json
import re
import sqlite3
import unicodedata
from contextlib import closing
from urllib.parse import urlsplit

NOTEBOOK = 'https://read.amazon.com/notebook'
HEADER = re.compile(
    r'^(?P<label>[^|]{0,60}?(?:highlight|markierung|notiz|note)(?:\s*\([^)]*\))?)'
    r'\s*(?:\||·|–|-)?\s*(?:on\s+|at\s+)?(?:page|seite|location|stelle|position)'
    r'\s*:?\s*(?P<pos>\d[\d.,]*(?:\s*[–-]\s*\d[\d.,]*)?)'
    r'(?:\s*\|\s*(?:location|stelle|position)\s*:?\s*(?P<loc>[\d.,– -]+))?'
    r'\s*(?:Optionen|Options)?$', re.I)
FIELDS = ('title', 'author', 'url', 'position', 'color', 'text', 'note',
          'direct', 'related', 'prompt', 'answer')


def link(value):
    if value:
        parsed = urlsplit(value)
        if (parsed.scheme != 'https' or not parsed.hostname or parsed.username is not None
                or any(c.isspace() or c in '\\<>"' for c in value)):
            raise ValueError('Use a valid HTTPS link.')
        _ = parsed.port
    return value


def identity(row):
    # Code is case-sensitive. Retain punctuation and internal whitespace.
    parts = [row['title'].casefold(), row['author'].casefold(), row['position'], row['text']]
    return hashlib.sha256(unicodedata.normalize('NFC', json.dumps(
        parts, ensure_ascii=False)).encode()).hexdigest()


def validate(row, preview=False):
    if not isinstance(row, dict) or not all(isinstance(row.get(k), str) for k in FIELDS):
        raise ValueError('Invalid question format.')
    clean = {k: row[k].strip() for k in FIELDS}
    if not all(clean[k] for k in ('title','position','text','answer')) or (
            not preview and not clean['prompt']):
        raise ValueError('Each selection needs a title, location, highlight, question and answer.')
    for key in ('url','direct','related'):
        link(clean[key])
    clean['url'] = clean['url'] or NOTEBOOK
    return clean


def draft(text):
    # A reversible starting point for the inbox, without sending material to a model.
    if len(text.split()) == 1:
        return '', text
    terms = list(re.finditer(r'[\w]+', text))
    if not terms:
        return 'What did you highlight here?', text
    word = max(terms, key=lambda match: len(match.group()))
    return text[:word.start()] + '[…]' + text[word.end():], word.group()


def parse(data):
    title = data['title'].strip()
    if not title:
        raise ValueError('Enter the book title, including the edition.')
    author = data.get('author','').strip()
    url = link(data.get('url','').strip()) or NOTEBOOK
    rows, warnings, parts = [], [], []
    for line in data['text'].splitlines():
        stripped = line.strip()
        header = HEADER.fullmatch(stripped)
        if header:
            label = header['label'].strip()
            page = not header['loc'] and re.search(r'\b(page|seite)\b', stripped, re.I)
            pos = re.sub(r'[.,\s]', '', header['loc'] or header['pos']).replace('–','-')
            color = re.sub(r'(?i)highlight|markierung|[()]', '', label).strip()
            parts.append(dict(position=('Page ' if page else 'Location ') + pos,
                              color=color, is_note=label.lower() in ('note','notiz'), lines=[]))
        elif stripped.lower() in ('options','optionen'):
            continue
        elif parts:
            if re.search(r'(?i)(highlight|markierung|notiz|note).*\|', stripped):
                raise ValueError('Unrecognized header. Check the notebook format before importing.')
            parts[-1]['lines'].append(line)
    for part in parts:
        pos = part['position']
        text = '\n'.join(part['lines']).strip()
        if not text:
            warnings.append(f'{pos} has no text and was skipped.')
            continue
        if part['is_note']:
            if rows and rows[-1]['position'] == pos:
                rows[-1]['note'] = (rows[-1]['note']+'\n'+text).strip()
            else:
                warnings.append(f'Unmatched note at {pos}. Check the original.')
            continue
        split = re.split(r'(?im)^\s*(?:note|notiz)\s*:\s*', text, maxsplit=1)
        text = split[0].strip()
        prompt, answer = draft(text)
        rows.append(dict(title=title, author=author, url=url, position=pos,
                         color=part['color'], text=text, note=split[1] if len(split)>1 else '',
                         prompt=prompt, answer=answer, direct='', related=''))
    if not rows:
        raise ValueError('No highlights found. Include the color and location headers.')
    return rows, warnings


def sample(data):
    source = data['source']
    questions = {q['extractId']: q for q in data['questions']}
    rows = []
    for e in data['extracts']:
        q = questions[e['id']]
        if e['sourceId'] != source['id']:
            raise ValueError('Source mismatch.')
        rows.append(dict(title=source['title'], author=', '.join(source['authors']),
                         url=source['url'], position='Location '+str(e['location']),
                         text=e['text'], note=e.get('note',''), color=e.get('color',''),
                         direct=e.get('url',''), related=e.get('relatedUrl',''),
                         prompt=q['prompt'], answer=q['answer']))
    return rows, []


def request(path, data, database, catalog=None):
    database.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('CREATE TABLE IF NOT EXISTS cards(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
        db.execute('''CREATE TABLE IF NOT EXISTS ratings(card TEXT, grade TEXT,
                   created TEXT DEFAULT CURRENT_TIMESTAMP)''')
        if path == '/cards':
            return [dict(json.loads(body), id=key, reviews=count) for key,body,count in db.execute(
                'SELECT id,body,(SELECT count(*) FROM ratings WHERE card=id) FROM cards ORDER BY rowid')]
        if path == '/preview':
            rows, warnings = sample(data) if 'extracts' in data else parse(data)
            seen = {r[0] for r in db.execute('SELECT id FROM cards')}
            preview = []
            for row in rows:
                if catalog and 'extracts' not in data:
                    suggestion = catalog.get(row['text'])
                    if suggestion:
                        row.update(prompt=suggestion['prompt'], answer=suggestion['answer'],
                                   related=suggestion['related'])
                row = validate(row, preview=True)
                key = identity(row)
                preview.append(dict(row, duplicate=key in seen))
                seen.add(key)
            return dict(rows=preview, warnings=warnings)
        if path == '/approve':
            rows = [validate(r) for r in data['rows']]
            before = db.total_changes
            db.executemany('INSERT OR IGNORE INTO cards VALUES(?,?)',
                           [(identity(r),json.dumps(r)) for r in rows])
            return dict(added=db.total_changes-before)
        if path == '/rate':
            if data['grade'] not in ('Again','Hard','Good','Easy'):
                raise ValueError('Invalid rating.')
            if not db.execute('INSERT INTO ratings(card,grade) SELECT id,? FROM cards WHERE id=?',
                              (data['grade'],data['id'])).rowcount:
                raise ValueError('Unknown card.')
            return dict(saved=True)
        raise ValueError('Unknown operation.')
