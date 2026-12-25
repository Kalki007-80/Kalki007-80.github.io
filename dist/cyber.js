// Home page: the About me terminal, the typed line in the opening view, and the link to the CTF arena.
import { data } from './portfolio.js';
import { markSolved, solved, vault } from './progress.js';
import { terminal } from './terminal.js';
const $ = id => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const list = v => Array.isArray(v) ? v : [], onView = (n, fn, o = { threshold: .35 }) => { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, o); io.observe(n); };

// Everything the terminal can search. Each entry points at the place on the site that shows it.
function records(d) {
  const out = [], put = (where, title, href, ...texts) => out.push({ where, title, href, text: [title, ...texts.flat(3)].filter(x => typeof x === 'string').join(' ') });
  const project = (p, w) => put(w, p.name, 'detail.html#' + encodeURIComponent(p.id), p.description, p.subtitle, p.category, p.technologies, p.features);
  list(d.projects).forEach(p => project(p, 'project')); for (const t of [d.nova, d.viyug, d.garage]) list(t.projects).forEach(p => project(p, 'project'));
  put('team', d.viyug.name, 'viyug.html', d.viyug.introduction, d.viyug.subtitle, d.viyug.work, list(d.viyug.components).map(c => [c.name, c.role])); put('team', d.nova.name, 'nova.html', d.nova.introduction, d.nova.areas); put('team', d.garage.name, 'garage.html', d.garage.introduction, d.garage.areas);
  list(d.skills).forEach(s => put('skill', `${s.title}: ${list(s.items).join(', ')}`, '#skills'));
  list(d.ctf).forEach(c => put('ctf', `${c.title}, ${c.rank || ''}`.replace(/, $/, ''), '#ctf', c.category, c.description)); list(d.experience).forEach(x => put('experience', x.title + (x.organization ? ' at ' + x.organization : ''), '#experience', x.description)); list(d.activities).forEach(a => put('activity', a.title, '#activity', a.description, a.category));
  return out;
}
const DULL = /^(systems?|engineering|analysis|technology|digital|model|assisted|and|the)$/i;
const stem = t => { const w = t.split(/[\s-]+/).filter(x => !DULL.test(x)), k = (w[0] || t).toLowerCase(); return k.length > 6 ? k.replace(/(ry|s)$/, '') : k; };

function about(d) {
  const p = d.profile, all = records(d), socials = Object.entries(p.socials || {}), e = p.education || {}, files = { 'about.txt': () => list(p.biography), 'interests.txt': () => list(p.interests), 'teamwork.txt': () => list(p.strengths), 'skills.txt': () => list(d.skills).map(s => `${s.title}: ${list(s.items).join(', ')}`), 'focus.txt': () => list(p.current_focus) };
  const projects = [...list(d.projects), ...list(d.nova.projects), ...list(d.viyug.projects), ...list(d.garage.projects)], pages = { arena: 'arena.html', viyug: 'viyug.html', nova: 'nova.html', garage: 'garage.html' }, go = u => { location.href = u; };
  const help = [['whoami', 'who I am'], ['cat about.txt', 'my biography'], ['cat focus.txt', 'what I am working on'], ['skills', 'tools and languages'], ['projects', 'what I have worked on'], ['ctf', 'competition record'], ['team', 'my teams'], ['grep linux', 'search this whole site'], ['arena', 'play the CTF puzzles'], ['contact', 'how to reach me']].map(([c, t]) => [{ text: c, run: c }, '  ' + t]);
  const commands = {
    help: () => [...help, 'Also: ls, cat, open, theme, history, clear. Arrow keys recall old commands and Tab completes.'],
    whoami: () => [p.name, [e.degree, e.college, e.years].filter(Boolean).join(', '), (p.title || '').split('|').map(s => s.trim()).join(', ')].filter(Boolean),
    ls: a => [[...Object.keys(files).flatMap(f => [{ text: f, run: 'cat ' + f }, '  ']), ...(a.some(x => /^-\w*a/i.test(x)) ? [{ text: '.flag', run: 'cat .flag' }] : [])]],
    cat: a => { if (!a.length) return 'cat needs a file name. Try cat about.txt'; if (a[0] === '.flag') return ['flag{you_looked_behind_the_curtain}', [{ text: 'You think like an investigator. The real puzzles are in the arena.', href: 'arena.html' }]]; const f = files[a[0]] || files[a[0] + '.txt']; return f ? f() : `cat: ${a[0]}: no such file. Try ls`; },
    skills: () => files['skills.txt'](), interests: () => files['interests.txt'](), teamwork: () => files['teamwork.txt'](),
    projects: () => projects.map(x => [{ text: x.name, href: 'detail.html#' + encodeURIComponent(x.id) }, x.status ? '  ' + x.status : '']),
    ctf: () => [...list(d.ctf).map(c => [c.title, c.rank, c.team && 'Team ' + c.team].filter(Boolean).join(', ')), [{ text: 'Open the full CTF record', href: '#ctf' }]],
    team: () => [[{ text: d.viyug.name, href: 'viyug.html' }, '  model rockets and telemetry'], [{ text: d.nova.name, href: 'nova.html' }], [{ text: d.garage.name, href: 'garage.html' }]],
    contact: () => { const c = socials.map(([k, v]) => [{ text: k, href: v }]); if (p.email) c.unshift([{ text: p.email, href: 'mailto:' + p.email }]); return c.length ? c : 'Contact links are not published yet.'; },
    grep: a => { const q = a.filter(x => !x.startsWith('-')).join(' ').replace(/["']/g, '').trim(); if (q.length < 2) return 'grep needs a word to look for. Try grep telemetry'; const re = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), hit = all.filter(r => re.test(r.text)); return hit.length ? [`${hit.length} ${hit.length === 1 ? 'place' : 'places'} on this site mention "${q}":`, ...hit.map(r => [{ text: r.where + '  ', cls: 'sh-dim' }, { text: r.title, href: r.href }])] : `Nothing on this site mentions "${q}" yet.`; },
    open: a => { const k = (a[0] || '').toLowerCase(), x = projects.find(y => y.id === k || y.name.toLowerCase() === a.join(' ').toLowerCase()); if (pages[k]) return go(pages[k]), 'Opening ' + k; if (x) return go('detail.html#' + encodeURIComponent(x.id)), 'Opening ' + x.name; return 'Try open trace, open viyug or open arena'; },
    arena: () => (go('arena.html'), 'Opening the CTF arena'), theme: () => { $('themeToggle').click(); return 'Switched to the ' + document.documentElement.dataset.theme + ' theme.'; },
    history: () => sh.history.map((h, i) => `${i + 1}  ${h}`), clear: () => sh.clear(), sudo: () => 'Permission denied. Least privilege applies here too.', exit: () => 'There is no exit, but you can scroll.', pwd: () => '/home/mukesh', nirvaagi: () => (go('nirvaagi.html'), 'Authentication required.')
  };
  const sh = terminal($('about-shell'), { label: 'About me terminal', prompt: () => 'mukesh@mission-control:~$', commands, secret: ['nirvaagi'], complete: c => c === 'open' ? [...Object.keys(pages), ...projects.map(x => x.id)] : Object.keys(files) });
  for (const c of ['help', 'skills', 'projects', 'ctf', 'grep forensic', 'arena']) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.addEventListener('click', () => sh.run(c)); $('about-chips').append(b); }
  const tabs = [...document.querySelectorAll('#about-mode button')], mode = m => { tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m))); $('about-term').hidden = m !== 'shell'; $('profile-bio').hidden = m === 'shell'; }; tabs.forEach(b => b.addEventListener('click', () => mode(b.dataset.mode))); mode('shell');
  onView($('about-shell'), () => { if (!sh.history.length) sh.play(['whoami', 'cat about.txt']); });
  $('interests').replaceChildren(...list(p.interests).map(t => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = 'Search this site for ' + t; b.addEventListener('click', () => { mode('shell'); sh.run('grep ' + stem(t)); $('about-term').scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' }); }); li.append(b); return li; }));
}

data.then(d => {
  about(d);
  const ids = list(d.arena.challenges).map(c => c.id), show = () => { const n = ids.filter(i => solved().includes(i)).length; $('arena-progress').textContent = n ? `You have solved ${n} of ${ids.length}.` : `${ids.length} puzzles, no sign-up.`; }; show(); document.addEventListener('arenaprogress', show); document.addEventListener('flagsolved', e => markSolved(e.detail));
  onView($('arena-vault'), () => vault($('arena-vault'), ids), { rootMargin: '300px' });
}).catch(() => { $('profile-bio').hidden = false; });

// One typed line in the opening view. It is a normal link from the start, so nothing waits for the animation.
const line = $('hero-typed'); if (line && !reduced) { const t = line.textContent; let i = 0; line.style.minWidth = t.length + 'ch'; line.textContent = ''; const id = setInterval(() => { line.textContent = t.slice(0, ++i); if (i >= t.length) clearInterval(id); }, 55); }
