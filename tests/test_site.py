"""Run with: python3 -m unittest discover -s tests"""
import http.client, importlib, json, re, sys, tempfile, threading, unittest
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'editor'))
import nirvaagi, publish as pub


class Content(unittest.TestCase):
    def test_every_section_is_valid(self):
        for name in pub.NAMES:
            nirvaagi.validate(name, pub.read(name))

    def test_nothing_private_reaches_the_public_data(self):
        for name in pub.NAMES:
            text = json.dumps(pub.clean(pub.read(name)), ensure_ascii=False)
            self.assertNotRegex(text, r'\[(ADD|UPLOAD)[^\]]*\]')
            self.assertNotRegex(text, r'"(_\w+|published)":')

    def test_clean(self):
        got = pub.clean({'a': '[ADD LINK]', '_b': 'x', 'c': [{'n': 1, 'published': False}, {'n': 0, 'published': True}], 'd': [], 'e': [[84.4, 0]]})
        self.assertEqual(got, {'c': [{'n': 0}], 'e': [[84.4, 0]]})

    def test_flight_numbers_match_the_report(self):
        m = pub.read('viyug')['metrics']
        self.assertEqual((m['altitude'], m['velocity'], m['received'], m['total'], m['percent'], m['date']), (199.0, 32.6, 399, 432, 92.4, '2026-12-22'))
        self.assertEqual(round(100 * m['received'] / m['total'], 1), m['percent'])

    def test_local_files_exist(self):
        for page in (ROOT / 'dist').glob('*.html'):
            for ref in re.findall(r'(?:src|href)="([^"#?:]+)', page.read_text(encoding='utf8')):
                self.assertTrue((ROOT / 'dist' / ref).exists(), f'{page.name}: {ref}')
        for name in pub.NAMES:
            for ref in re.findall(r'"(assets/[^"]+)"', json.dumps(pub.read(name))):
                self.assertTrue((ROOT / 'dist' / ref).exists(), ref)

    def test_unused_uploads_are_found(self):
        old = pub.PUBLIC
        with tempfile.TemporaryDirectory() as folder:
            try:
                pub.PUBLIC = Path(folder) / 'data'
                uploads = Path(folder) / 'assets' / 'uploads'
                pub.PUBLIC.mkdir(), uploads.mkdir(parents=True)
                (pub.PUBLIC / 'a.json').write_text('{"src": "assets/uploads/used.webp"}', encoding='utf8')
                for name in ('used.webp', 'hidden.webp'):
                    (uploads / name).write_bytes(b'x')
                self.assertEqual([f.name for f in pub.unused_uploads()], ['hidden.webp'])
            finally:
                pub.PUBLIC = old

    def test_every_script_gets_the_same_version(self):
        with tempfile.TemporaryDirectory() as folder:
            dist = Path(folder)
            for f in [*(ROOT / 'dist').glob('*.js'), *(ROOT / 'dist').glob('*.html'), *(ROOT / 'dist').glob('*.css')]:
                (dist / f.name).write_bytes(f.read_bytes())
            mark = '?v=' + pub.stamp(dist)
            self.assertIn(f"import('./scene.js{mark}')", (dist / 'flight.js').read_text(encoding='utf8'))
            self.assertIn(f'src="portfolio.js{mark}"', (dist / 'index.html').read_text(encoding='utf8'))
            for f in [*dist.glob('*.js'), *dist.glob('*.html')]:
                if f.name != 'scene.js':
                    self.assertNotRegex(f.read_text(encoding='utf8'), r"""(from |import\(|src=|href=)['"](\./)?[\w-]+\.(js|css)['"]""", f.name)

    def test_section_links_exist(self):
        ids = {p.name: set(re.findall(r'id="([^"]+)"', p.read_text(encoding='utf8'))) for p in (ROOT / 'dist').glob('*.html')}
        for page in (ROOT / 'dist').glob('*.html'):
            for file, ref in re.findall(r'href="([a-z]+\.html)?#([^"]+)"', page.read_text(encoding='utf8')):
                if file != 'detail.html':
                    self.assertIn(ref, ids[file or page.name], f'{page.name} links to {file}#{ref}')

    def test_arena_content_is_complete(self):
        arena, site = pub.read('arena'), pub.read('site')
        self.assertEqual([c['category'] for c in arena['challenges']], site['ctf_categories'])
        for c in arena['challenges']:
            self.assertTrue(c['hints'] and c['brief'] and c['teaches'] and c['defend'], c['id'])
            self.assertNotIn('flag{' + c['id'], json.dumps(c))
        self.assertTrue(all(m['why'] and isinstance(m['scam'], bool) and m.get('clue', '') in m['text'] for m in arena['scam_game']['messages']))


class Rules(unittest.TestCase):
    def bad(self, name, change):
        value = pub.read(name)
        change(value)
        with self.assertRaises(ValueError):
            nirvaagi.validate(name, value)

    def test_rejects_unsafe_or_wrong_values(self):
        self.bad('projects', lambda v: v[0].update(repo='javascript:alert(1)'))
        self.bad('projects', lambda v: v[0].update(image='../secret.png'))
        self.bad('projects', lambda v: v[0].update(id='Bad Id'))
        self.bad('projects', lambda v: v[0].update(id='nova'))
        self.bad('projects', lambda v: v[1].update(id=v[0]['id']))
        self.bad('achievements', lambda v: v[0].update(date='22/12/2026'))
        self.bad('achievements', lambda v: v[0].update(verification='Document on file', evidence='', certificate='', link=''))
        self.bad('profile', lambda v: v['socials'].update(GitHub='somebody'))

    def test_upload_types(self):
        self.assertEqual(nirvaagi.file_type(b'%PDF-1.7'), '.pdf')
        for raw in (b'<svg onload=alert(1)>', b'<html>', b'MZ\x90'):
            with self.assertRaises(ValueError):
                nirvaagi.file_type(raw)


class Server(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        base = Path(cls.tmp.name)
        cls.saved = (pub.CONTENT, pub.PUBLIC, nirvaagi.UPLOADS, nirvaagi.BACKUPS, nirvaagi.PORT)
        (base / 'content').mkdir()
        for name in pub.NAMES:
            pub.write_json(base / 'content' / f'{name}.json', pub.read(name))
        pub.CONTENT, pub.PUBLIC, nirvaagi.UPLOADS, nirvaagi.BACKUPS = base / 'content', base / 'data', base / 'uploads', base / 'backups'
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), nirvaagi.Handler)
        nirvaagi.PORT = cls.server.server_port
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown(); cls.server.server_close()
        pub.CONTENT, pub.PUBLIC, nirvaagi.UPLOADS, nirvaagi.BACKUPS, nirvaagi.PORT = cls.saved
        cls.tmp.cleanup()

    def call(self, method, path, body=None, **headers):
        host = f'127.0.0.1:{nirvaagi.PORT}'
        full = {'Host': host, 'X-Editor-Token': nirvaagi.TOKEN, 'Origin': 'http://' + host, **{k.replace('_', '-'): v for k, v in headers.items()}}
        c = http.client.HTTPConnection('127.0.0.1', nirvaagi.PORT)
        c.request(method, path, body, full)
        r = c.getresponse()
        return r.status, r.read()

    def test_access_is_refused_without_the_right_headers(self):
        self.assertEqual(self.call('GET', '/api/data/profile', X_Editor_Token='wrong')[0], 403)
        self.assertEqual(self.call('GET', '/api/data/profile', Host='evil.example')[0], 403)
        self.assertEqual(self.call('POST', '/api/data/profile', '{}', Origin='https://evil.example')[0], 403)
        self.assertEqual(self.call('GET', '/?token=wrong', X_Editor_Token='')[0], 403)
        self.assertEqual(self.call('GET', '/api/data/../../editor/nirvaagi')[0], 404)

    def test_save_publishes_and_hides(self):
        rows = json.loads(self.call('GET', '/api/data/achievements')[1])
        rows.append({**rows[0], 'id': 'hidden-one', 'title': 'Hidden record', 'published': False})
        self.assertEqual(self.call('POST', '/api/data/achievements', json.dumps(rows))[0], 200)
        self.assertNotIn('Hidden record', (pub.PUBLIC / 'achievements.json').read_text())
        self.assertIn('Hidden record', (pub.CONTENT / 'achievements.json').read_text())
        self.assertTrue(list(nirvaagi.BACKUPS.glob('achievements-*.json')))

    def test_uploads(self):
        status, body = self.call('POST', '/api/upload', b'%PDF-1.7 test')
        self.assertEqual(status, 200)
        self.assertRegex(json.loads(body)['path'], r'^assets/uploads/[0-9a-f]{16}\.pdf$')
        self.assertEqual(self.call('POST', '/api/upload', b'<script>alert(1)</script>')[0], 400)


if __name__ == '__main__':
    unittest.main()
