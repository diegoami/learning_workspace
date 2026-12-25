"""Loopback-only practice server. Run from a trusted checkout."""
import argparse
import json
from datetime import date, datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--personal', action='store_true')
parser.add_argument('--port', type=int, default=8765)
args = parser.parse_args()
mode = 'personal' if args.personal else 'demo'
lessons = json.loads((ROOT / mode / 'lessons.json').read_text(encoding='utf8'))
ids = {lesson['id'] for lesson in lessons}
if not lessons or len(ids) != len(lessons):
    parser.error('Supply lessons with distinct IDs')
records = ROOT / ('personal/records' if args.personal else '.local/demo')
records.mkdir(parents=True, exist_ok=True)
host = f'127.0.0.1:{args.port}'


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
        if self.path in ('/', '/desk.js'):
            name = 'index.html' if self.path == '/' else 'desk.js'
            self.reply((ROOT / 'app' / name).read_bytes(),
                       'text/html' if name.endswith('html') else 'text/javascript')
        elif self.path == '/session':
            history = [json.loads(p.read_text(encoding='utf8')) for p in records.glob('*.json')]
            self.reply(json.dumps(dict(mode=mode, lessons=lessons, history=sorted(
                history, key=lambda x: x['saved'], reverse=True))).encode())
        else:
            self.send_error(404)

    def do_POST(self):
        if (self.path != '/attempt' or self.headers.get('Host') != host
                or self.headers.get('Origin') != 'http://' + host
                or self.headers.get('Content-Type') != 'application/json'):
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 65536:
                raise ValueError
            row = json.loads(self.rfile.read(size))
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


print(f'Open http://{host} ({mode})', flush=True)
ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()
