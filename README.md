# Mission Control: Mukesh S. engineering portfolio 2.0

A static website with a scroll-driven 3D flight, a private admin that runs on your own computer, and tests.

## Start here

You need Python 3.9 or newer. Nothing else.

    python3 editor/admin.py

It prints two addresses. **Admin** is where you edit. **Preview** is the website. On Windows, use `python` instead of `python3`.

Do not open `dist/index.html` by double-clicking it. Browsers block data files on pages opened that way.

## Folders

| Path | What it is |
|---|---|
| `content/` | All your information, including empty `[ADD ...]` fields and hidden records. **Edit this.** |
| `dist/` | The website. **Deploy only this folder.** |
| `dist/data/` | Public data, rebuilt from `content/` on every save. Do not edit it by hand |
| `editor/` | The private admin for your computer |
| `dist/admin.html` | The hidden admin page for the live website |
| `src/` | Source of the 3D scenes |
| `tools/` | GitHub sync and CSV templates |
| `tests/` | Automated checks |
| `docs/` | Guides and reports |
| `backup/original-v2.zip` | The original portfolio, untouched |

## Guides

- [Update the content](docs/CONTENT.md)
- [Admin and security](docs/ADMIN.md)
- [Activity and API sync](docs/API.md)
- [Put it online](docs/DEPLOYMENT.md)
- [What information is missing](docs/MISSING-INFO.md)
- [Audit of the original](docs/AUDIT.md), [test report](docs/TESTING.md), [roadmap](docs/ROADMAP.md)

## Change the 3D scenes

Only needed if you edit `src/`. Needs Node.js.

    npm install
    npm run build
