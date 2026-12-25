#!/usr/bin/env python3
"""Mission Control Nirvaagi (Tamil for administrator) for this computer. It needs no account and works offline.

    python3 editor/nirvaagi.py            open Nirvaagi and a preview of the site
    python3 editor/nirvaagi.py --publish  only rebuild dist/data from content/
"""
import argparse, json, re, secrets, shutil, threading, time
from functools import partial
from http.server import BaseHTTPRequestHandler, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import publish as pub

HERE = Path(__file__).resolve().parent
SHARED = pub.ROOT / 'dist' / 'nirvaagi-files'  # the same editor screen the hidden page on the website uses
UPLOADS, BACKUPS = pub.ROOT / 'dist' / 'assets' / 'uploads', HERE / 'backups'
TOKEN, PORT = secrets.token_urlsafe(32), 8765
MAX_BYTES = 40 * 1024 * 1024
ID = re.compile(r'[a-z0-9][a-z0-9-]{0,60}')
DATE = re.compile(r'\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?')
URL_KEYS = {'repo', 'demo', 'documentation', 'link', 'writeup', 'evidence', 'certificate', 'resume', 'photo', 'image', 'darkImage', 'src', 'report'}
LINKEDIN = re.compile(r'https://(([a-z]+\.)?linkedin\.com|lnkd\.in)/\S+$')
DATE_KEYS = {'date', 'start', 'end'}
RESERVED = {'nova', 'viyug', 'garage'}


def filled(value):
    return isinstance(value, str) and value.strip() and not pub.is_placeholder(value)


def check_url(value, where):
    if not filled(value):
        return
    scheme = re.match(r'([a-zA-Z][a-zA-Z0-9+.-]*):', value.strip())
    if scheme:
        if scheme[1].lower() not in ('https', 'http', 'mailto'):
            raise ValueError(f'{where}: only https, http and mailto links are allowed')
    elif value.startswith('/') or '..' in value or '\\' in value:
        raise ValueError(f'{where}: use a full https:// link or a file inside assets/')


def check_fields(value, where):
    if isinstance(value, dict):
        for key, item in value.items():
            if not isinstance(key, str) or key in ('__proto__', 'constructor', 'prototype'):
                raise ValueError('Invalid field name')
            here = f'{where} > {key}'
            if key in URL_KEYS and isinstance(item, str) and (key != 'evidence' or re.match(r'\S+$', item)):
                check_url(item, here)
            if key in DATE_KEYS and filled(item) and not DATE.fullmatch(item):
                raise ValueError(f'{here}: write the date as 2026-12-22, 2026-12 or 2026')
            if key == 'linkedin' and isinstance(item, list):
                for link in item:
                    if filled(link) and not LINKEDIN.match(link):
                        raise ValueError(f'{here}: paste full https://www.linkedin.com/ links, one per line')
            if key == 'socials' and isinstance(item, dict):
                for site, link in item.items():
                    check_url(link, f'{here} > {site}')
                    if filled(link) and not re.match(r'https?://', link):
                        raise ValueError(f'{here} > {site}: paste the full https:// address')
            check_fields(item, here)
    elif isinstance(value, list):
        for item in value:
            check_fields(item, where)
    elif isinstance(value, str) and len(value) > 20000:
        raise ValueError(f'{where}: text is too long')


def validate(name, value):
    if name not in pub.NAMES:
        raise ValueError('Unknown section')
    rows = value if name in pub.LISTS else [value]
    if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
        raise ValueError('This section has the wrong shape')
    if name in pub.LISTS:
        key = 'name' if name == 'projects' else 'title'
        ids = []
        for row in rows:
            if not filled(row.get(key)):
                raise ValueError(f'Every record needs a {key}')
            if name != 'skills':
                if not isinstance(row.get('id'), str) or not ID.fullmatch(row['id']):
                    raise ValueError(f'{row[key]}: the id may use only small letters, numbers and dashes')
                ids.append(row['id'])
            if row.get('verification') == 'Document on file' and not (filled(row.get('evidence')) or filled(row.get('certificate')) or filled(row.get('link'))):
                raise ValueError(f'{row[key]}: "Document on file" needs an evidence file, a certificate or a link')
        if len(set(ids)) != len(ids):
            raise ValueError('Two records share the same id')
        if name == 'projects' and RESERVED & set(ids):
            raise ValueError('The ids nova, viyug and garage are already used by the team pages')
    elif name not in ('site', 'arena') and not filled(value.get('name')):
        raise ValueError('A name is required')
    check_fields(value, name)


def file_type(raw):
    if raw.startswith(b'%PDF-'): return '.pdf'
    if raw.startswith(b'\x89PNG\r\n\x1a\n'): return '.png'
    if raw.startswith(b'\xff\xd8\xff'): return '.jpg'
    if raw[:4] == b'RIFF' and raw[8:12] == b'WEBP': return '.webp'
    if raw[4:8] == b'ftyp' and raw[8:12] != b'qt  ': return '.mp4'
    if raw[:4] == b'\x1a\x45\xdf\xa3': return '.webm'
    raise ValueError('Use a PDF, PNG, JPG, WebP, MP4 or WebM file')


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args): pass

    def reply(self, status, data, kind='application/json'):
        body = data if isinstance(data, bytes) else json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        for k, v in {'Content-Type': kind, 'Content-Length': str(len(body)), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
                     'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: http://127.0.0.1:*; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}.items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def local(self):  # stops DNS rebinding
        return self.headers.get('Host') == f'127.0.0.1:{PORT}'

    def authorized(self):
        return self.local() and secrets.compare_digest(self.headers.get('X-Editor-Token', '').encode(), TOKEN.encode())

    def do_GET(self):
        url = urlparse(self.path)
        if not self.local():
            return self.reply(403, {'error': 'Local access only'})
        if url.path == '/' and secrets.compare_digest(parse_qs(url.query).get('token', [''])[0].encode(), TOKEN.encode()):
            page = (HERE / 'index.html').read_text(encoding='utf8').replace('__TOKEN__', TOKEN).replace('__PREVIEW__', f'http://127.0.0.1:{PORT + 1}/')
            return self.reply(200, page.encode(), 'text/html; charset=utf-8')
        if url.path in ('/editor.js', '/editor.css'):
            return self.reply(200, (SHARED / url.path[1:]).read_bytes(), 'text/javascript' if url.path.endswith('js') else 'text/css')
        if not self.authorized():
            return self.reply(403, {'error': 'Open Nirvaagi with the full address printed in your terminal'})
        if url.path == '/api/templates':
            return self.reply(200, json.loads((SHARED / 'templates.json').read_text(encoding='utf8')))
        if url.path == '/api/missing':
            return self.reply(200, [{'section': n, 'where': w, 'what': p} for n in pub.NAMES for w, p in pub.missing(pub.read(n), n)])
        name = url.path.removeprefix('/api/data/')
        return self.reply(200, pub.read(name)) if name in pub.NAMES else self.reply(404, {'error': 'Not found'})

    def do_POST(self):
        if not self.authorized() or self.headers.get('Origin') != f'http://127.0.0.1:{PORT}':
            return self.reply(403, {'error': 'Request refused'})
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size <= MAX_BYTES:
                self.close_connection = True
                raise ValueError('Files must be smaller than 40 MB')
            raw = self.rfile.read(size)
            if self.path == '/api/upload':
                UPLOADS.mkdir(parents=True, exist_ok=True)
                name = secrets.token_hex(8) + file_type(raw)
                (UPLOADS / name).write_bytes(raw)
                return self.reply(200, {'path': f'assets/uploads/{name}'})
            name = self.path.removeprefix('/api/data/')
            value = json.loads(raw)
            validate(name, value)
            BACKUPS.mkdir(exist_ok=True)
            shutil.copyfile(pub.CONTENT / f'{name}.json', BACKUPS / f'{name}-{time.time_ns()}.json')
            for old in sorted(BACKUPS.glob(f'{name}-*.json'))[:-30]:
                old.unlink()
            pub.write_json(pub.CONTENT / f'{name}.json', value)
            pub.publish()
            return self.reply(200, {'message': 'Saved. The preview is up to date. Deploy to update the live site.'})
        except (ValueError, OSError, TypeError) as error:
            return self.reply(400, {'error': str(error)})


class Preview(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def translate_path(self, path):  # /nova opens nova.html, the same as on GitHub Pages
        found = super().translate_path(path)
        return found + '.html' if not Path(found).exists() and Path(found + '.html').is_file() else found

    def list_directory(self, path):  # a folder address shows nothing, the same as on GitHub Pages
        self.send_error(404)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    pub.publish()
    if args.publish:
        print('dist/data is up to date.')
        raise SystemExit
    PORT = args.port
    preview = ThreadingHTTPServer(('127.0.0.1', PORT + 1), partial(Preview, directory=str(pub.ROOT / 'dist')))
    threading.Thread(target=preview.serve_forever, daemon=True).start()
    print(f'Nirvaagi: http://127.0.0.1:{PORT}/?token={TOKEN}\nPreview:  http://127.0.0.1:{PORT + 1}/\nOnly this computer can open them. The Nirvaagi address changes every time. Press Ctrl+C to stop.', flush=True)
    try:
        ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        print('\nStopped.')
