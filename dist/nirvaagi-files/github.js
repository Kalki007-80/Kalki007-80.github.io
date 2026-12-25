'use strict';
// Sign-in and saving for the hidden Nirvaagi page. The lock is GitHub itself, not the hidden address:
// without a key that GitHub accepts for this repository, nothing can be read or changed here.
// The key stays in this tab's memory. It is never written to the site, to storage or to a log.
const NAMES = ['profile', 'projects', 'achievements', 'ctf', 'activities', 'nova', 'viyug', 'garage', 'experience', 'skills', 'site', 'arena'];
(() => {
  const at = id => document.getElementById(id), HOLDER = /^\s*\[[A-Z][^\]]*\]\s*$/, filled = v => typeof v === 'string' && v.trim() !== '' && !HOLDER.test(v), LISTS = ['projects', 'achievements', 'ctf', 'activities', 'experience', 'skills'];
  let key = '', repo = '', branch = '', idle; const shas = {}, cache = {}, waiting = new Map();
  async function gh(path, method = 'GET', body) {
    let r; try { r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, cache: 'no-store', headers: { Authorization: 'Bearer ' + key, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) }); } catch { throw new Error('GitHub could not be reached from this page. Check your internet. The private preview link blocks it, so use the real website or Nirvaagi on your computer.'); }
    const j = await r.json().catch(() => ({})); if (r.ok) return j; const e = new Error(r.status === 401 ? 'GitHub did not accept this key. It may be wrong or expired.' : r.status === 403 ? 'This key is not allowed to do that. It needs Contents: Read and write for this repository.' : r.status === 404 ? 'Not found. Check the repository name, and that the key covers it.' : j.message || 'GitHub answered with error ' + r.status); e.status = r.status; throw e;
  }
  const base64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); }, plain = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const file = (name, ref = branch) => gh(`/contents/content/${name}.json?ref=${encodeURIComponent(ref)}`);
  async function read(name) { const f = await file(name); shas[name] = f.sha; return cache[name] = JSON.parse(plain(f.content)); }

  /* The same rules as editor/nirvaagi.py. The site's own build checks them again. */
  const URLS = ['repo', 'demo', 'documentation', 'link', 'writeup', 'evidence', 'certificate', 'resume', 'photo', 'image', 'darkImage', 'src', 'report'];
  function url(v, where) { if (!filled(v)) return; const m = /^([a-z][a-z0-9+.-]*):/i.exec(v.trim()); if (m ? !['https', 'http', 'mailto'].includes(m[1].toLowerCase()) : v.startsWith('/') || v.includes('..') || v.includes('\\')) throw new Error(`${where}: use a full https:// link or an uploaded file`); }
  function fields(v, where) {
    if (Array.isArray(v)) return v.forEach(x => fields(x, where)); if (typeof v === 'string' && v.length > 20000) throw new Error(`${where}: text is too long`); if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) { const here = `${where} > ${k}`; if (['__proto__', 'constructor', 'prototype'].includes(k)) throw new Error('Invalid field name'); if (URLS.includes(k) && typeof x === 'string' && (k !== 'evidence' || /^\S+$/.test(x))) url(x, here); if (['date', 'start', 'end'].includes(k) && filled(x) && !/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/.test(x)) throw new Error(`${here}: write the date as 2026-12-22, 2026-12 or 2026`); if (k === 'linkedin' && Array.isArray(x) && x.some(l => filled(l) && !/^https:\/\/(([a-z]+\.)?linkedin\.com|lnkd\.in)\/\S+$/.test(l))) throw new Error(`${here}: paste full https://www.linkedin.com/ links, one per line`); if (k === 'socials' && x && typeof x === 'object') for (const [s, l] of Object.entries(x)) if (filled(l) && !/^https?:\/\//.test(l)) throw new Error(`${here} > ${s}: paste the full https:// address`); fields(x, here); }
  }
  function validate(name, v) {
    if (LISTS.includes(name)) { if (!Array.isArray(v)) throw new Error('This section has the wrong shape'); const title = name === 'projects' ? 'name' : 'title', ids = []; for (const r of v) { if (!filled(r[title])) throw new Error(`Every record needs a ${title}`); if (name !== 'skills') { if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(r.id || '')) throw new Error(`${r[title]}: the id may use only small letters, numbers and dashes`); ids.push(r.id); } if (r.verification === 'Document on file' && ![r.evidence, r.certificate, r.link].some(filled)) throw new Error(`${r[title]}: "Document on file" needs an evidence file, a certificate or a link`); } if (new Set(ids).size !== ids.length) throw new Error('Two records share the same id'); if (name === 'projects' && ids.some(i => ['nova', 'viyug', 'garage'].includes(i))) throw new Error('The ids nova, viyug and garage are already used by the team pages'); }
    else if (!v || typeof v !== 'object' || Array.isArray(v) || (!['site', 'arena'].includes(name) && !filled(v.name))) throw new Error('A name is required'); fields(v, name);
  }
  function* missing(v, section, path = section) { if (Array.isArray(v)) for (const x of v) yield* missing(x, section, path); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* missing(x, section, path + ' > ' + k); else if (typeof v === 'string' && HOLDER.test(v)) yield { section, where: path, what: v }; }
  const kind = b => { const s = String.fromCharCode(...b.subarray(0, 12)); if (s.startsWith('%PDF-')) return 'pdf'; if (s.startsWith('\x89PNG\r\n\x1a\n')) return 'png'; if (s.startsWith('\xff\xd8\xff')) return 'jpg'; if (s.startsWith('RIFF') && s.slice(8) === 'WEBP') return 'webp'; if (s.slice(4, 8) === 'ftyp' && s.slice(8) !== 'qt  ') return 'mp4'; if (s.startsWith('\x1a\x45\xdf\xa3')) return 'webm'; throw new Error('Use a PDF, PNG, JPG, WebP, MP4 or WebM file'); };

  // One save is one commit: the text and the files it uses arrive together or not at all.
  async function save(name, value, again = true) {
    validate(name, value); const text = JSON.stringify(value, null, 2) + '\n', files = [...waiting].filter(([p]) => text.includes(p)), ref = '/git/ref/heads/' + encodeURIComponent(branch), head = (await gh(ref)).object.sha;
    if ((await file(name, head)).sha !== shas[name]) throw new Error('This section was changed somewhere else after you opened it. Export your version, reload this page, then add your change again.');
    const base = (await gh('/git/commits/' + head)).tree.sha, tree = await gh('/git/trees', 'POST', { base_tree: base, tree: [{ path: `content/${name}.json`, mode: '100644', type: 'blob', content: text }, ...files.map(([p, sha]) => ({ path: 'dist/' + p, mode: '100644', type: 'blob', sha }))] }), commit = await gh('/git/commits', 'POST', { message: `Update ${name} from the admin page`, tree: tree.sha, parents: [head] });
    try { await gh('/git/refs/heads/' + encodeURIComponent(branch), 'PATCH', { sha: commit.sha, force: false }); } catch (e) { if (e.status === 422 && again) return save(name, value, false); throw e; }
    files.forEach(([p]) => waiting.delete(p)); shas[name] = (await file(name, commit.sha)).sha; cache[name] = value; return { message: 'Saved to GitHub. The website updates after its next build, usually within a few minutes.' };
  }
  window.onlineApi = async (path, { method, body } = {}) => {
    if (path === '/api/templates') return (await fetch('nirvaagi-files/templates.json')).json(); if (!key) throw new Error('Sign in first.');
    if (path === '/api/missing') return NAMES.flatMap(n => [...missing(cache[n], n)]);
    if (path === '/api/upload') { const bytes = new Uint8Array(await body.arrayBuffer()), type = kind(bytes), id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''), p = `assets/uploads/${id}.${type}`; waiting.set(p, (await gh('/git/blobs', 'POST', { content: base64(bytes), encoding: 'base64' })).sha); return { path: p }; }
    const name = path.replace('/api/data/', ''); return method === 'POST' ? save(name, JSON.parse(body)) : structuredClone(await read(name));
  };

  const lock = () => { key = ''; location.reload(); }, active = () => { clearTimeout(idle); if (key) idle = setTimeout(lock, 30 * 60 * 1000); };
  addEventListener('DOMContentLoaded', () => {
    addEventListener('pagehide', () => { at('key').value = ''; }); // a typed key must not come back with the Back button
    const form = at('login'), out = at('login-status'); try { at('repo').value = localStorage.getItem('mc-admin-repo') || ''; } catch { /* storage is blocked */ }
    if (window.top !== window.self) { form.replaceChildren(form.querySelector('h1'), Object.assign(document.createElement('p'), { textContent: 'Sign-in is switched off here, because this page is shown inside another page. Open it directly in its own tab.' })); return; }
    form.addEventListener('submit', async e => {
      e.preventDefault(); const btn = form.querySelector('button'); btn.disabled = true; out.textContent = 'Checking with GitHub…';
      try {
        repo = at('repo').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''); key = at('key').value.trim(); if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Write the repository as owner/name.'); if (!key) throw new Error('Paste your access key.');
        const info = await gh(''); if (!info.permissions?.push) throw new Error('This key can read the repository but not change it. Give it Contents: Read and write.'); branch = info.default_branch; await Promise.all(NAMES.map(read));
        try { localStorage.setItem('mc-admin-repo', repo); } catch { /* storage is blocked */ } at('key').value = ''; at('gate').hidden = true; at('desk').hidden = false; for (const n of ['pointerdown', 'keydown']) addEventListener(n, active, { passive: true }); active(); await window.startEditor();
      } catch (x) { key = ''; out.textContent = x.message; } btn.disabled = false;
    });
    at('lock').addEventListener('click', lock);
  });
})();
