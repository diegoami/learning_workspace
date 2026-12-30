"""Loopback-only practice server. Run from a trusted checkout."""
import argparse
import errno
import kindle
import json
from datetime import date, datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--personal', action='store_true')
parser.add_argument('--port', type=int, default=None)
args = parser.parse_args()
mode = 'personal' if args.personal else 'demo'
lessons = json.loads((ROOT / mode / 'lessons.json').read_text(encoding='utf8'))
ids = {lesson['id'] for lesson in lessons}
if not lessons or len(ids) != len(lessons):
    parser.error('Supply lessons with distinct IDs')
records = ROOT / ('personal/records' if args.personal else '.local/demo')
records.mkdir(parents=True, exist_ok=True)
study = json.loads((ROOT / 'study.json').read_text(encoding='utf8'))
database = ROOT / '.local' / 'kindle.sqlite3'
pages = {'/practice':'index.html','/desk.js':'desk.js','/kindle':'kindle.html',
         '/kindle.js':'kindle.js','/kindle.css':'kindle.css'}
pages['/'] = pages['/' + study['home']]


class Handler(BaseHTTPRequestHandler):
    def reply(self, body, mime='application/json'):
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get('Host') != host:
            return self.send_error(403)
        if self.path in pages:
            name = pages[self.path]
            mime = {'html':'text/html','js':'text/javascript','css':'text/css'}[name.split('.')[-1]]
            self.reply((ROOT / 'app' / name).read_bytes(), mime)
        elif self.path == '/cards':
            self.reply(json.dumps(dict(study=study, cards=kindle.request('/cards',{},database))).encode())
        elif self.path == '/session':
            history = [json.loads(p.read_text(encoding='utf8')) for p in records.glob('*.json')]
            self.reply(json.dumps(dict(mode=mode, lessons=lessons, history=sorted(
                history, key=lambda x: x['saved'], reverse=True))).encode())
        else:
            self.send_error(404)

    def do_POST(self):
        if (self.path not in ('/attempt','/preview','/approve','/rate') or self.headers.get('Host') != host
                or self.headers.get('Origin') != 'http://' + host
                or self.headers.get('Content-Type') != 'application/json'):
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= (65536 if self.path == "/attempt" else 2000000):
                raise ValueError
            row = json.loads(self.rfile.read(size))
            if self.path != '/attempt':
                try:
                    result = kindle.request(self.path, row, database, study.get('catalog'))
                except (KeyError, AttributeError, ValueError, TypeError) as err:
                    message = str(err) if isinstance(err, ValueError) else 'Invalid import format.'
                    return self.reply(json.dumps({'error': message}).encode())
                return self.reply(json.dumps(result).encode())
            if (not isinstance(row, dict) or set(row) != {'id','recall','evidence','result','due'}
                    or not all(isinstance(v, str) and v.strip() for v in row.values())
                    or row['id'] not in ids or row['result'] not in ('Retry','With help','Independent')):
                raise ValueError
            date.fromisoformat(row['due'])
        except (ValueError, TypeError):
            return self.send_error(400)
        row['saved'] = datetime.now(timezone.utc).isoformat()
        temp = records / (uuid4().hex + '.tmp')
        temp.write_text(json.dumps(row, indent=2) + '\n', encoding='utf8')
        temp.rename(temp.with_suffix('.json'))
        self.reply(b'{}')


try:
    server = ThreadingHTTPServer(('127.0.0.1', 8765 if args.port is None else args.port), Handler)
except OSError as err:
    if err.errno != errno.EADDRINUSE or args.port is not None:
        parser.error(str(err))
    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
host = f'127.0.0.1:{server.server_port}'
with server:
    print(f'Open http://{host}/{study["home"]} ({mode})', flush=True)
    server.serve_forever()
