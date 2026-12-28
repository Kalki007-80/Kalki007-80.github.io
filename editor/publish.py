"""Turns content/ (everything, with placeholders and hidden records) into dist/data/ (public only)."""
import hashlib, json, os, re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT, PUBLIC = ROOT / 'content', ROOT / 'dist' / 'data'
NAMES = ['profile', 'projects', 'achievements', 'ctf', 'nova', 'viyug', 'garage', 'experience', 'skills', 'site', 'arena']
LISTS = {'projects', 'achievements', 'ctf', 'experience', 'skills'}
PLACEHOLDER = re.compile(r'\s*\[[A-Z][^\]]*\]\s*')


def is_placeholder(value):
    return isinstance(value, str) and PLACEHOLDER.fullmatch(value) is not None


def clean(value):
    """Drop placeholders, blanks, hidden records and private keys (names starting with _)."""
    if isinstance(value, dict):
        out = {}
        for key, item in value.items():
            if key.startswith('_') or key == 'published':
                continue
            item = clean(item)
            if item not in ('', None, [], {}):
                out[key] = item
        return out
    if isinstance(value, list):
        rows = [clean(v) for v in value if not (isinstance(v, dict) and v.get('published') is False)]
        return [r for r in rows if r not in ('', None, [], {})]
    return '' if is_placeholder(value) else value


def missing(value, path=''):
    """List every placeholder still waiting for real information."""
    if isinstance(value, dict):
        label = value.get('name') or value.get('title') or ''
        for key, item in value.items():
            yield from missing(item, f'{path} > {key}' if not label or path.endswith(label) else f'{path} > {label} > {key}')
    elif isinstance(value, list):
        for item in value:
            yield from missing(item, path)
    elif is_placeholder(value):
        yield path.strip(' >'), value.strip()


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    tmp.replace(path)


def read(name):
    return json.loads((CONTENT / f'{name}.json').read_text(encoding='utf8'))


def publish():
    for name in NAMES:
        data = read(name)
        if isinstance(data, dict) and data.get('published') is False:
            data = {k: v for k, v in data.items() if k in ('id', 'name')}
        write_json(PUBLIC / f'{name}.json', clean(data))
    for old in ('activities.json', 'github.json'):  # from the Activity dashboard, which was removed
        (PUBLIC / old).unlink(missing_ok=True)
    write_json(PUBLIC / 'meta.json', {'published_at': datetime.now(timezone.utc).isoformat(timespec='seconds')})


def unused_uploads():
    """Uploaded files that no public record uses, for example those of a hidden or deleted record."""
    public = ''.join(p.read_text(encoding='utf8') for p in PUBLIC.glob('*.json'))
    return [f for f in (PUBLIC.parent / 'assets' / 'uploads').glob('*') if f.is_file() and f.name not in public]



def stamp(folder):
    """Adds the same version to every script and style address, so browsers fetch new files straight after an update."""
    files = sorted([*folder.glob('*.js'), *folder.glob('*.css')])
    version = hashlib.sha256(b''.join(f.read_bytes() for f in files)).hexdigest()[:10]
    for page in folder.glob('*.html'):
        text = page.read_text(encoding='utf8')
        page.write_text(re.sub(r'((?:src|href)="[\w-]+\.(?:js|css))"', rf'\1?v={version}"', text), encoding='utf8')
    for script in folder.glob('*.js'):
        text = script.read_text(encoding='utf8')
        script.write_text(re.sub(r"((?:\bfrom |\bimport\()'\./[\w-]+\.js)'", rf"\1?v={version}'", text), encoding='utf8')
    return version


if __name__ == '__main__':
    publish()
    if os.environ.get('GITHUB_ACTIONS') == 'true':  # only in the copy that is published, never in your folder
        for file in unused_uploads():
            file.unlink()
            print('Left out of the website, because no public record uses it:', file.name)
        print('Version of the scripts and styles:', stamp(PUBLIC.parent))
    todo = [m for n in NAMES for m in missing(read(n), n)]
    print(f'Published {len(NAMES)} files to dist/data. {len(todo)} placeholders are still empty and stay hidden.')
