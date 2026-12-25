// Draws every page from the JSON files in data/. Content never enters the page as HTML, only as text.
import { account, contactList, linkedinCode, tidy } from './contact.js';
const $ = id => document.getElementById(id);
const list = v => Array.isArray(v) ? v : [];
const good = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !/^\s*\[[A-Z][^\]]*\]\s*$/.test(v)); // hides [ADD ...] placeholders
const goodList = v => list(v).filter(good);
const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; add(n, ...kids); return n; };
const add = (n, ...kids) => { for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false && k !== '') n.append(k instanceof Node ? k : String(k)); return n; };
const text = (id, v) => { if ($(id) && good(v)) $(id).textContent = v; };
function safeUrl(raw) {
  if (!good(raw)) return null; const s = raw.trim();
  try { const u = new URL(s, location.href); if (/^(https?|mailto):/i.test(s)) return ['https:', 'http:', 'mailto:'].includes(u.protocol) ? s : null; return u.origin === location.origin && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(s) ? s : null; } catch { return null; }
}
const LOCAL_IMAGE = /^(?!https?:)[^?#]+\.(png|jpe?g|webp)$/i;
function link(label, href, cls = 'button') { const u = safeUrl(href); if (!u) return null; if (LOCAL_IMAGE.test(u)) { const b = el('button', cls, label); b.type = 'button'; b.addEventListener('click', () => view([{ src: u, alt: label }], 0)); return b; } const a = el('a', cls, label); a.href = u; if (/^https?:/i.test(u)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nice = d => { const m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/.exec(d || ''); return m ? [m[3] && +m[3], m[2] && MONTHS[m[2] - 1], m[1]].filter(Boolean).join(' ') : good(d) ? d : ''; };
const range = (a, b) => [nice(a), nice(b)].filter(Boolean).join(' to ');
const tags = items => { const g = goodList(items); return g.length ? el('ul', 'tags', g.map(t => el('li', '', t))) : null; };
const bullets = items => { const g = goodList(items); return g.length ? el('ul', 'bullets', g.map(t => el('li', '', t))) : null; };
const badge = v => good(v) ? el('span', 'badge ' + (/document|certificate|api/i.test(v) ? 'backed' : 'self'), v) : null;
const STATE = s => /complete|done|released|finished/i.test(s) ? 'done' : /develop|progress|active/i.test(s) ? 'active' : 'idea';
const status = s => good(s) ? el('span', 'status ' + STATE(s), s) : null;
const block = (title, body, cls = '') => { const c = typeof body === 'string' ? (good(body) && el('p', '', body)) : Array.isArray(body) ? bullets(body) : body; return c ? el('section', 'block ' + cls, el('h2', '', title), c) : null; };
const isDark = () => document.documentElement.dataset.theme === 'dark';
function picture(src, dark, alt) { const s = safeUrl(src); if (!s) return null; const i = el('img'); i.alt = alt || ''; i.loading = 'lazy'; i.decoding = 'async'; const d = safeUrl(dark); if (d) { i.dataset.light = s; i.dataset.dark = d; } i.src = d && isDark() ? d : s; return i; }
// Photo descriptions may use blank lines, "- " lists and **bold**. A line such as "Result: Runner-up | Prize: 2,000" becomes a row
// of facts, and a short line that starts with an emoji becomes a heading. Everything is still added as text, never as HTML.
function rich(v) {
  const bold = s => s.split(/\*\*(.+?)\*\*/).map((x, i) => i % 2 ? el('strong', '', x) : x), out = []; let items = [], lines = [];
  const flush = () => { if (lines.length) out.push(el('p', '', lines.flatMap((l, i) => [i > 0 && el('br'), ...bold(l)]))); if (items.length) out.push(el('ul', 'bullets', items.map(x => el('li', '', bold(x))))); lines = []; items = []; };
  for (const raw of String(v).trim().split('\n')) {
    const l = raw.trim(), item = /^[-•]\s+(.*)/.exec(l), facts = l.split('|').map(x => /^\s*([^:|]{1,30}):\s*(.+?)\s*$/.exec(x));
    if (!l) flush(); else if (item) { if (lines.length) flush(); items.push(item[1]); } else if (facts.length > 1 && facts.every(Boolean)) { flush(); out.push(el('dl', 'story-facts', facts.map(f => el('div', '', el('dt', '', f[1]), el('dd', '', f[2]))))); }
    else if (l.length < 80 && /^\p{Extended_Pictographic}/u.test(l)) { flush(); out.push(el('p', 'story-head', bold(l))); } else { if (items.length) flush(); lines.push(l); }
  }
  flush(); return out;
}
// The photo viewer. It opens on the same page, so visitors read the story next to the photo and never land on a bare file.
let openPhoto;
function view(photos, at) {
  if (!openPhoto) {
    const d = el('dialog', 'photo-view'), img = el('img'), title = el('h2'), words = el('div', 'photo-words'), count = el('p', 'meta'), nav = el('div', 'photo-nav'), btn = (t, f, c = 'button') => { const b = el('button', c, t); b.type = 'button'; b.addEventListener('click', f); return b; };
    title.id = 'photo-title'; d.setAttribute('aria-labelledby', title.id); words.tabIndex = 0; let set = [], i = 0;
    const show = n => { i = (n + set.length) % set.length; const p = set[i]; img.src = safeUrl(p.src); img.alt = p.alt || ''; title.textContent = p.alt || 'Photo'; words.replaceChildren(...good(p.description) ? rich(p.description) : []); words.hidden = !good(p.description); words.scrollTop = 0; nav.hidden = set.length < 2; count.textContent = `Photo ${i + 1} of ${set.length}`; };
    nav.append(btn('Previous', () => show(i - 1)), btn('Next', () => show(i + 1)), count); const close = btn('Close', () => d.close(), 'button photo-close');
    d.append(el('div', 'photo-stage', img), el('div', 'photo-side', close, title, words, nav)); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('keydown', e => { if (set.length > 1 && !e.target.closest('.photo-words') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) show(i + (e.key === 'ArrowLeft' ? -1 : 1)); });
    document.body.append(d); openPhoto = (list, n) => { set = list; show(n); d.showModal(); close.focus(); };
  }
  openPhoto(photos, at);
}
// Older photos had one box for everything. A very long caption is treated as the description, and its double spaces as line breaks.
const photo = (p, label) => { p = typeof p === 'string' ? { src: p } : p; const long = good(p.alt) && p.alt.length > 140 && !good(p.description); return { ...p, alt: long || !good(p.alt) ? label : p.alt.trim(), caption: !long && good(p.alt), description: long ? p.alt.trim().replace(/\s{2,}/g, '\n\n') : p.description }; };
const press = (cls, open, ...kids) => { const b = el('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', open); return b; };
const gallery = (photos, label) => {
  const set = list(photos).map(p => photo(p, label)).filter(p => safeUrl(p.src)); if (!set.length) return null;
  return el('div', 'gallery', set.map((p, i) => {
    const open = () => view(set, i), b = press('photo', open, picture(p.src, p.dark, p.alt)); b.setAttribute('aria-label', 'Open photo: ' + p.alt);
    if (!good(p.description)) return el('figure', '', b, p.caption && el('figcaption', '', p.alt));
    const long = p.description.length > 700; return el('figure', 'storied', b, el('figcaption', 'story', p.caption && el('strong', 'story-title', p.alt), el('div', 'story-text' + (long ? ' cut' : ''), rich(p.description)), long && press('text', open, 'Read the full story')));
  }));
};
// Videos: uploaded files play here. YouTube loads only after a click, so nobody is tracked just for opening the page.
function video(v) {
  const u = safeUrl(v.src), title = good(v.title) ? v.title : 'Video'; if (!u) return null; const yt = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u);
  if (yt) { const b = el('button', 'play', el('strong', '', title), el('span', '', 'Play from YouTube')); b.type = 'button'; b.addEventListener('click', () => { const f = el('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1'; f.title = title; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); }); return el('figure', 'video', b); }
  if (/\.(mp4|webm)$/i.test(u)) { const n = el('video'); n.src = u; n.controls = true; n.preload = 'metadata'; n.playsInline = true; n.setAttribute('aria-label', title); return el('figure', 'video', n, good(v.title) && el('figcaption', '', v.title)); }
  return el('p', 'entry-links', link('Watch: ' + title, u, 'text'));
}
const videos = v => { const g = list(v).map(video).filter(Boolean); return g.length ? el('div', 'videos', g) : null; };
const posts = (v, cls = 'text') => goodList(v).filter(u => /^https:\/\/(([a-z]+\.)?linkedin\.com|lnkd\.in)\//.test(u)).map((u, i, a) => link(a.length > 1 ? 'LinkedIn post ' + (i + 1) : 'LinkedIn post', u, cls));
const media = (r, label) => { const a = gallery([...list(r.images), ...list(r.photos)], label), b = videos(r.videos); return a || b ? el('div', 'media', a, b) : null; };
const flow = steps => { const g = list(steps).map(s => typeof s === 'string' ? { name: s } : s).filter(s => good(s.name)); return g.length ? el('ol', 'flow', g.map(s => el('li', '', el('strong', '', s.name), good(s.detail) && el('span', '', s.detail)))) : null; };
const docHead = (title, sub, intro, ...extra) => el('header', 'doc-head', el('h1', '', title), good(sub) && el('p', 'doc-sub', sub), good(intro) && el('p', 'lead', intro), ...extra);

async function load(n) { const r = await fetch('data/' + n + '.json'); if (!r.ok) throw new Error(n + '.json: ' + r.status); return r.json(); }
const FILES = ['profile', 'projects', 'achievements', 'ctf', 'activities', 'nova', 'viyug', 'garage', 'experience', 'skills', 'site', 'arena', 'github', 'meta'];
export const data = Promise.all(FILES.map(load)).then(v => Object.fromEntries(FILES.map((n, i) => [n, v[i]])));

/* ---------- Shared pieces ---------- */
function record(r, extra) {
  const when = r.end || r.start ? range(r.start || r.date, r.end) : nice(r.date), meta = [r.organization, r.platform !== r.title && r.platform, r.category, r.difficulty, good(r.team) && 'Team ' + r.team, r.source].filter(good);
  const links = [link('Details', r.link, 'text'), link('Write-up', r.writeup, 'text'), link('Evidence', r.evidence, 'text'), link('Certificate', r.certificate, 'text'), ...posts(r.linkedin)].filter(Boolean);
  return el('li', 'entry', el('div', 'entry-when', when), el('div', 'entry-main', el('h3', '', r.title, good(r.organization) && extra === 'job' && ' at ' + r.organization), good(r.rank) && el('p', 'rank', r.rank), good(r.description) && el('p', '', r.description), good(r.role) && el('p', '', 'My role: ' + r.role), good(r.learning) && el('p', '', 'What I learned: ' + r.learning), meta.length ? el('p', 'meta', meta.filter(m => extra !== 'job' || m !== r.organization).join(', ')) : null, links.length ? el('p', 'entry-links', links) : null, media(r, r.title)), badge(r.verification));
}
const byDate = (a, b) => (b.date || '').localeCompare(a.date || '');
const options = (sel, vals, label = v => v) => [...new Set(vals.filter(good))].sort().forEach(v => { const o = el('option', '', label(v)); o.value = v; sel.append(o); });
function filterable(items, { search, selects, draw }) {
  const q = $(search), run = () => { const s = q.value.trim().toLowerCase(); draw(items.filter(r => selects.every(([id, get]) => !$(id).value || get(r) === $(id).value) && (!s || Object.values(r).join(' ').toLowerCase().includes(s)))); };
  selects.forEach(([id, get, label]) => { options($(id), items.map(get), label); $(id).addEventListener('change', run); }); q.addEventListener('input', run); run();
}
const events = v => { const g = list(v).filter(e => good(e.title)); return g.length ? el('ol', 'ledger', [...g].sort(byDate).map(e => record({ ...e, category: e.place }))) : null; };
const empty = msg => el('p', 'empty', msg);

/* ---------- Flight chart ---------- */
const NS = 'http://www.w3.org/2000/svg';
const svg = (t, a = {}, txt) => { const n = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); if (txt !== undefined) n.textContent = txt; return n; };
export function flightChart(v, { compact = false } = {}) {
  const charts = list(v.charts), box = el('div', 'chart'), tabs = el('div', 'tabs'), plot = el('div', 'plot'), tip = el('div', 'tip'), note = el('p', 'chart-note'), table = el('details', 'chart-table'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Choose a measurement'); tip.hidden = true;
  let cur = 0; const T0 = 84, T1 = 94, gap = list(v.gap);
  const buttons = charts.map((c, i) => { const b = el('button', '', c.name); b.type = 'button'; b.addEventListener('click', () => { cur = i; draw(); }); tabs.append(b); return b; });
  function draw() {
    const c = charts[cur], W = Math.max(300, plot.clientWidth), H = compact ? 300 : 360, L = 52, Rr = 18, T = 34, Bt = 40, X = t => L + (t - T0) / (T1 - T0) * (W - L - Rr), Y = n => T + (c.max - n) / (c.max - c.min) * (H - T - Bt);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === cur))); tip.hidden = true;
    const s = svg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `${c.name} in ${c.unit}, from 84 to 94 seconds into the log. ${c.points.length} reported readings.` });
    const id = 'hatch' + (compact ? 'c' : 'd'), defs = svg('defs'), pat = svg('pattern', { id, width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }); pat.append(svg('rect', { width: 2, height: 8, class: 'hatch' })); defs.append(pat); s.append(defs);
    const span = c.max - c.min, step = span > 150 ? 50 : span > 60 ? 20 : 10; for (let n = Math.ceil(c.min / step) * step; n <= c.max; n += step) { s.append(svg('line', { x1: L, x2: W - Rr, y1: Y(n), y2: Y(n), class: n === 0 ? 'zero' : 'grid' }), svg('text', { x: L - 9, y: Y(n) + 4, 'text-anchor': 'end' }, String(n).replace('-', '−'))); }
    for (let t = T0; t <= T1; t += W < 520 ? 5 : 2) s.append(svg('text', { x: X(t), y: H - 14, 'text-anchor': t === T1 ? 'end' : 'middle' }, t + ' s'));
    s.append(svg('text', { x: L - 9, y: 14, 'text-anchor': 'end' }, c.unit));
    if (gap.length) { s.append(svg('rect', { x: X(gap[0]), y: T, width: X(gap[1]) - X(gap[0]), height: H - T - Bt, fill: `url(#${id})` }), svg('text', { x: X((gap[0] + gap[1]) / 2), y: 20, 'text-anchor': 'middle', class: 'gap-label' }, W < 520 ? 'Most packets lost' : 'Most packets lost, path unknown')); }
    if (c.mark) { s.append(svg('line', { x1: L, x2: W - Rr, y1: Y(c.mark.value), y2: Y(c.mark.value), class: 'mark' }), svg('text', { x: W - Rr, y: Y(c.mark.value) - 7, 'text-anchor': 'end', class: 'mark-label halo' }, W < 520 ? c.mark.value + ' m max' : c.mark.label)); }
    for (let i = 1; i < c.points.length; i++) { const [a, b] = [c.points[i - 1], c.points[i]], lost = gap.length && a[0] < gap[1] && b[0] > gap[0]; s.append(svg('line', { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), class: lost ? 'path lost' : 'path' })); }
    const show = (x, y, t, n) => { tip.textContent = ''; add(tip, el('strong', '', `${String(n).replace('-', '−')} ${c.unit}`), `${t} s into the log`); tip.hidden = false; tip.style.left = Math.min(W - 150, Math.max(4, x - 70)) + 'px'; tip.style.top = Math.max(0, y - 66) + 'px'; };
    c.points.forEach(([t, n]) => { const g = svg('g', { tabindex: 0, role: 'img', 'aria-label': `${n} ${c.unit} at ${t} seconds`, class: 'pt' }), x = X(t), y = Y(n); g.append(svg('circle', { cx: x, cy: y, r: 16, fill: 'transparent' }), svg('circle', { cx: x, cy: y, r: 5, class: 'dot' })); for (const e of ['pointerenter', 'focus', 'click']) g.addEventListener(e, () => show(x, y, t, n)); for (const e of ['pointerleave', 'blur']) g.addEventListener(e, () => { tip.hidden = true; }); s.append(g); });
    plot.replaceChildren(s, tip); note.textContent = c.note; const tb = el('table', '', el('thead', '', el('tr', '', el('th', '', 'Time in log'), el('th', '', `${c.name} (${c.unit})`))), el('tbody', '', c.points.map(p => el('tr', '', el('td', '', p[0] + ' s'), el('td', '', String(p[1]).replace('-', '−')))))); table.replaceChildren(el('summary', '', 'Show these readings as a table'), tb);
  }
  add(box, tabs, plot, note, el('p', 'chart-note', 'Dots are readings stated in the report. Lines only join them. Dashed lines cross time with almost no data.'), table); let w = 0; new ResizeObserver(() => { if (plot.clientWidth && plot.clientWidth !== w) { w = plot.clientWidth; draw(); } }).observe(plot); return box;
}
function packetBars(m) {
  const after = [m.received - m.before_received, m.total - m.before_total], row = (name, a, b) => { const bar = el('div', 'pbar'), fill = el('i'); fill.style.width = 100 * a / b + '%'; bar.append(fill); return el('div', 'prow', el('div', 'prow-top', el('span', '', name), el('strong', '', `${a} of ${b}`), el('span', 'pct', (100 * a / b).toFixed(1) + '%')), bar); };
  return el('div', 'packets', el('h3', '', 'Telemetry packets received'), row('Whole session', m.received, m.total), row('Up to lift-off', m.before_received, m.before_total), row('After lift-off', ...after), el('p', 'chart-note', 'The 92.4% headline is mostly time spent on the pad. The after lift-off figure is worked out from the two totals in the report.'));
}
const figures = m => el('dl', 'figures', [[m.altitude + ' m', 'Maximum recorded altitude'], [m.velocity + ' m/s', 'Peak logged vertical velocity'], [`${m.received} of ${m.total}`, `Packets received, ${m.percent}%`]].map(([a, b]) => el('div', '', el('dd', '', a), el('dt', '', b))));

/* ---------- Home ---------- */
function projectRow(p) { const a = el('a', 'row', el('div', 'row-name', el('h3', '', p.name), good(p.category) && el('p', 'meta', p.category)), el('p', 'row-text', p.description || ''), status(p.status)); a.href = 'detail.html#' + encodeURIComponent(p.id); return a; }
const pick = (o, keys) => keys.map(([k, t]) => { const b = bullets(o[k]); return b && el('div', '', el('h3', '', t), b); }).filter(Boolean);
function home(d) {
  const p = d.profile, e = p.education || {}, socials = Object.entries(p.socials || {}).map(([k, v]) => [k, safeUrl(v)]).filter(x => x[1]).map(([k, v]) => [k, tidy(v)]);
  text('profile-name', p.name); if (good(p.title)) $('profile-title').replaceChildren(...p.title.split('|').map(t => el('span', '', t.trim()))); text('profile-intro', p.introduction); $('profile-education').replaceChildren(...[e.degree, e.college, e.years].filter(good).map(t => el('span', '', t)));
  add($('hero-actions'), link('Resume', p.resume), ...socials.filter(([k]) => /github|linkedin/i.test(k)).map(([k, v]) => link(k, v)));
  $('profile-bio').replaceChildren(...goodList(p.biography).map(t => el('p', '', t))); $('interests').replaceChildren(...goodList(p.interests).map(t => el('li', '', t))); $('strengths').replaceChildren(...goodList(p.strengths).map(t => el('li', '', t)));
  const photo = safeUrl(p.photo); if (photo) { $('profile-photo').src = photo; $('profile-photo').hidden = false; }
  const mine = gallery(p.photos, p.name); if (mine) $('about-photos').replaceChildren(el('h3', 'record-title', 'Photos'), mine);
  $('focus-list').replaceChildren(...goodList(p.current_focus).map(t => el('li', '', t)));
  const f = d.site.flight || {}; text('orbitTitle', f.orbit_title); text('networkTitle', f.network_title); const tr = d.projects.find(x => x.id === 'trace'); text('networkText', tr?.description);
  // CTF
  filterable([...d.ctf].sort(byDate), { search: 'ctf-search', selects: [['ctf-category', r => r.category], ['ctf-platform', r => r.platform]], draw: rows => { $('ctf-records').replaceChildren(...rows.map(r => record(r))); $('ctf-count').textContent = rows.length ? `${rows.length} ${rows.length === 1 ? 'record' : 'records'}` : 'No record matches. Clear the search or the filters.'; } });
  $('ctf-areas').replaceChildren(...goodList(d.site.ctf_categories).map(t => el('li', '', t))); const ctfLinks = socials.filter(([k]) => /ctf|hack|port|cylab/i.test(k)); $('ctf-profiles-box').hidden = !ctfLinks.length; $('ctf-profiles').replaceChildren(...ctfLinks.map(([k, v]) => link(k, v)));
  // Projects
  const feat = d.projects.find(x => x.featured); if (feat) { const art = picture(feat.image, feat.darkImage, feat.imageLabel); $('featured').replaceChildren(el('article', 'featured', el('div', 'featured-text', el('h3', '', feat.name), good(feat.subtitle) && el('p', 'doc-sub', feat.subtitle), status(feat.status), good(feat.description) && el('p', '', feat.description), tags(feat.technologies), el('p', 'actions', link('Open project', 'detail.html#' + feat.id, 'button solid'), link('GitHub', feat.repo), link('Demo', feat.demo))), art && el('figure', '', art, good(feat.imageLabel) && el('figcaption', '', feat.imageLabel)))); }
  $('project-list').replaceChildren(...d.projects.filter(x => x !== feat).map(projectRow));
  // Rocketry
  const v = d.viyug; $('flight-summary').replaceChildren(figures(v.metrics), el('div', 'space-grid', flightChart(v, { compact: true }), el('div', '', packetBars(v.metrics), el('div', 'actions', link('Open the full flight review', 'viyug.html', 'button solid'), link('Download the report (PDF)', v.report)))));
  const ev = events(v.events); if (ev) $('rocket-events').replaceChildren(el('h3', 'record-title', 'Rocketry events'), ev);
  // Teams
  const team = (t, href, label, ...more) => [el('p', 'lead', t.introduction), ...more, el('p', 'actions', link(label, href))];
  $('nova-summary').replaceChildren(...team(d.nova, 'nova.html', 'Open the Team NOVA page', el('ol', 'medals', list(d.nova.competitions).filter(c => good(c.title)).map(c => el('li', '', el('strong', 'result', c.result), el('div', '', el('h3', '', c.title), el('p', '', [good(c.team) && 'Team ' + c.team, c.scope].filter(Boolean).join('. '))))))));
  $('garage-summary').replaceChildren(...team(d.garage, 'garage.html', 'Open the KCT Garage page', tags(d.garage.areas), el('div', 'project-list', list(d.garage.projects).map(projectRow))));
  // Records
  $('achievement-list').replaceChildren(...[...d.achievements].sort(byDate).map(a => el('li', '', el('strong', 'result', a.result || a.category || ''), el('div', '', el('h3', '', a.title), el('p', '', [a.scope && a.scope + ' achievement', nice(a.date)].filter(good).join(', ')), good(a.description) && el('p', '', a.description), good(a.role) && el('p', '', 'My role: ' + a.role), el('p', 'entry-links', badge(a.verification), link('Details', a.link, 'text'), link('Evidence', a.evidence, 'text'), link('Certificate', a.certificate, 'text'), ...posts(a.linkedin)), media(a, a.title)))));
  $('experience-list').replaceChildren(...[...d.experience].sort(byDate).map(r => record(r, 'job')));
  $('skills-list').replaceChildren(...d.skills.flatMap(s => goodList(s.items).length ? [el('div', '', el('dt', '', s.title), el('dd', '', good(s.description) && el('p', 'skill-note', s.description), tags(s.items), posts(s.linkedin).length > 0 && el('p', 'entry-links', posts(s.linkedin)), media(s, s.title)))] : []));
  activity(d);
  // Contact
  const cards = [good(p.email) && ['Email', 'mailto:' + p.email.trim(), p.email.trim()], good(p.phone) && ['Phone', 'tel:' + p.phone.replace(/[^+\d]/g, ''), p.phone], safeUrl(p.resume) && ['Resume', safeUrl(p.resume), 'Open'], ...socials.map(([k, v]) => [k, v, account(v)])].filter(Boolean);
  $('contact-links').replaceChildren(...contactList(cards)); const linkedin = socials.find(([k]) => /linkedin/i.test(k)); if (linkedin) linkedinCode(linkedin[1]).then(code => code && $('contact-qr').replaceChildren(code)).catch(() => { /* the link itself still works */ });
  $('contact-lead').textContent = cards.length ? 'Open to internships, competitions, research and engineering teams.' : 'Contact links are not published yet.'; if (good(p.location)) $('contact-lead').textContent += ' Based in ' + p.location + '.';
  $('person-ld').textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: p.name, description: p.introduction, affiliation: { '@type': 'CollegeOrUniversity', name: e.college }, knowsAbout: goodList(p.interests), sameAs: socials.map(s => s[1]) });
}
function activity(d) {
  const bare = { images: null, videos: null, linkedin: null }; const items = [...d.activities, ...list(d.viyug.events).filter(e => good(e.title)).map(r => ({ ...r, ...bare, category: 'Rocketry', source: 'Rocketry event' })), ...d.ctf.map(r => ({ ...r, ...bare, category: 'CTF', source: 'CTF record' })), ...d.experience.map(r => ({ ...r, ...bare, category: 'Experience', source: 'Experience record' })), ...list(d.github.items).map(r => ({ ...r, source: 'GitHub API', verification: 'GitHub API' }))].sort(byDate);
  filterable(items, { search: 'activity-search', selects: [['activity-category', r => r.category], ['activity-month', r => good(r.date) ? r.date.slice(0, 7) : '', nice]], draw: rows => {
    const groups = new Map(); for (const r of rows) { const k = nice((r.date || '').slice(0, 7)) || 'Undated records'; groups.set(k, [...(groups.get(k) || []), r]); }
    $('activity-list').replaceChildren(...[...groups].map(([k, v]) => el('section', 'month', el('h3', '', k), el('ol', 'ledger', v.map(r => record(r)))))); $('activity-count').textContent = rows.length ? `${rows.length} of ${items.length} activities` : 'No activity matches. Clear the search or the filters.'; } });
  const months = new Map(); items.filter(r => good(r.date)).forEach(r => { const k = r.date.slice(0, 7); months.set(k, (months.get(k) || 0) + 1); }); const max = Math.max(1, ...months.values()); $('activity-months').replaceChildren(...[...months].slice(0, 6).map(([k, n]) => { const i = el('i'); i.style.width = 100 * n / max + '%'; return el('div', 'mrow', el('span', '', nice(k)), el('div', 'pbar', i), el('strong', '', n)); }));
  $('project-progress').replaceChildren(...d.projects.map(p => el('li', '', link(p.name, 'detail.html#' + p.id, 'text'), status(p.status))));
  const stamp = s => { const t = new Date(s); return isNaN(t) ? '' : t.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }; const src = [['Records added by hand', d.meta.published_at && 'Last published ' + stamp(d.meta.published_at)]]; if (d.github.status === 'ok') src.push(['GitHub API, ' + d.github.username, 'Last synced ' + stamp(d.github.synced_at)]);
  $('activity-sources').replaceChildren(...src.map(([a, b]) => el('li', '', el('strong', '', a), b && el('span', '', b))));
}

/* ---------- Other pages ---------- */
const viewers = [];
async function viewer(host, kind) {
  const canvas = el('canvas'), pins = el('div', 'pins'), wrap = el('div', 'viewer ' + kind, canvas, pins), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', kind === 'network' ? 'Interactive 3D network map. Drag or use the arrow keys to turn it.' : 'Interactive 3D cutaway of a model rocket. Drag or use the arrow keys to turn it.');
  const pause = el('button', 'viewer-pause', reduced ? 'Play motion' : 'Pause motion'); pause.type = 'button'; wrap.append(pause); host.append(wrap);
  try { const m = await import('./scene.js'), v = m.mountViewer(canvas, kind, { theme: document.documentElement.dataset.theme, reduced, onFrame: placePins(pins) }); let on = !reduced; pause.addEventListener('click', () => { on = !on; v.setPlaying(on); pause.textContent = on ? 'Pause motion' : 'Play motion'; }); viewers.push(v); document.addEventListener('themechange', () => v.setTheme(document.documentElement.dataset.theme)); return v; }
  catch (e) { console.warn('3D view unavailable:', e.message); wrap.remove(); return null; }
}
export function placePins(box) { const pool = []; return labels => { labels.forEach((l, i) => { const n = pool[i] ||= box.appendChild(el('span', 'pin')); if (n.textContent !== l.text) { n.textContent = l.text; n.w = n.offsetWidth; } const fits = l.x - n.w / 2 > 4 && l.x + n.w / 2 < box.clientWidth - 4; n.className = 'pin ' + (l.kind || ''); n.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -50%)`; n.style.opacity = l.front && fits ? l.a : 0; n.style.visibility = l.a > .5 && l.front && fits ? 'visible' : ''; }); for (let i = labels.length; i < pool.length; i++) { pool[i].style.opacity = 0; pool[i].className = 'pin'; } }; }
function projectPage(root, p, back) {
  if (!p) { root.replaceChildren(docHead('This project is not published', '', 'It may have been renamed or hidden.'), el('p', '', link('See all projects', 'index.html#projects', 'button solid'))); return; }
  document.title = p.name + ' | Mukesh S.';
  const facts = el('dl', 'facts', [['Status', status(p.status)], ['Category', good(p.category) && p.category], ['Dates', range(p.start, p.end)], ['Technologies', tags(p.technologies)]].filter(x => x[1]).map(([a, b]) => el('div', '', el('dt', '', a), el('dd', '', b))));
  const art = picture(p.image, p.darkImage, p.imageLabel), stage = el('div'); const src = [link('GitHub repository', p.repo, 'button solid'), link('Documentation', p.documentation), link('Demo', p.demo), ...posts(p.linkedin, 'button')].filter(Boolean);
  const build = el('div', 'blocks', block('The problem', p.problem), block('Why I chose it', p.motivation), block('My responsibility', p.role), block('What I built', p.contribution), block('The approach', p.solution), block('Challenges', p.challenges), block('What I learned', p.lessons), block('Evidence', link('Open the evidence', p.evidence) || (good(p.evidence) ? p.evidence : null)));
  const feat = goodList(p.features).length || goodList(p.planned).length ? el('div', 'split', block('Current features', p.features), block('Planned, not built yet', p.planned, 'planned')) : null;
  root.replaceChildren(...[el('p', 'back', link('All projects', back, 'text')), docHead(p.name, p.subtitle, p.description, src.length > 0 && el('p', 'actions', src)), facts, stage, build, feat, block('How it works', flow(p.workflow)), block('Architecture', flow(p.architecture)), art && el('figure', 'wide', art, good(p.imageLabel) && el('figcaption', '', p.imageLabel)), block('Development timeline', flow(list(p.timeline).map(t => ({ name: nice(t.date) || t.name, detail: t.detail || t.title })))), block('Images', gallery([...list(p.screenshots), ...list(p.images)], p.name)), block('Videos', videos(p.videos))].filter(Boolean));
  if (p.id === 'trace') { viewer(stage, 'network'); stage.append(el('p', 'chart-note', 'Illustration of the idea, not output from TRACE. Cyan links stand for traffic seen in packets. The dashed amber link stands for something inferred.')); }
}
function viyugPage(root, v) {
  const view = el('div', 'spec-view'), panel = el('div', 'spec-panel'), tabs = el('div', 'tabs'), body = el('div', 'spec-body'); body.setAttribute('aria-live', 'polite'); let api, sel = 1; const parts = list(v.components);
  const btns = parts.map((c, i) => { const b = el('button', '', c.name); b.type = 'button'; b.addEventListener('click', () => choose(i)); tabs.append(b); return b; });
  function choose(i) { sel = i; const c = parts[i]; btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); body.replaceChildren(...[el('h3', '', c.name), el('p', '', c.role), good(c.result) && el('div', 'finding', el('h4', '', 'What this flight showed'), el('p', '', c.result))].filter(Boolean)); api?.select(c.id); }
  add(panel, el('h2', '', 'Inside the rocket'), tabs, body, el('p', 'chart-note', 'The 3D model is an illustration. Part positions and shape are not the real airframe.'));
  const finds = el('ol', 'findings', list(v.findings).map(f => el('li', '', el('h3', '', f.title), el('p', '', f.evidence), el('p', 'next', el('strong', '', 'Next step: '), f.next)))), line = el('ol', 'timeline', list(v.timeline).map(t => el('li', t.missing ? 'missing' : '', el('span', 'when', t.t), el('div', '', el('strong', '', t.title), el('p', '', t.detail)))));
  const own = pick(v, [['responsibilities', 'My responsibilities'], ['contributions', 'What I built']]);
  root.replaceChildren(...[docHead(v.name, v.subtitle, v.introduction, el('p', 'actions', link('Download the report (PDF)', v.report, 'button solid'), link('GitHub repository', v.repo), link('Documentation', v.documentation))), figures(v.metrics), el('div', 'spec', view, panel), own.length ? el('div', 'split', own) : null, el('section', 'block', el('h2', '', 'Flight data'), el('div', 'space-grid', flightChart(v), packetBars(v.metrics))), block('Flight timeline', line), block('From sensor to screen', flow(v.architecture)), el('section', 'block', el('h2', '', 'What went wrong, and what comes next'), el('p', 'lead', 'Post-flight findings from the technical review. Parachute deployment and recovery were not confirmed.'), finds), block('Engineering lessons', v.lessons), block('Areas of work', tags(v.work)), block('Events', events(v.events)), block(v.photosLabel || 'Photographs', gallery(v.photos, v.name)), block('Videos', videos(v.videos)), posts(v.linkedin).length ? el('p', 'actions', posts(v.linkedin, 'button')) : null, list(v.projects).length ? el('div', 'project-list', v.projects.map(projectRow)) : null].filter(Boolean));
  choose(sel); viewer(view, 'rocket').then(a => { api = a; if (!a) view.remove(); else a.select(parts[sel].id); });
}
// A competition is often saved twice: once on the team page and once under Achievements or CTF records. Photos, dates and links
// added to either one show up here, so nothing has to be uploaded twice.
const same = v => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function withRecords(t, d, here) {
  const records = [...d.achievements, ...d.ctf], comps = list(t.competitions).filter(c => good(c.title)), used = new Set();
  const joined = comps.map(c => { const hits = records.filter(r => same(r.title) === same(c.title)); hits.forEach(r => used.add(same(r.title))); const all = [c, ...hits], first = k => all.map(r => r[k]).find(good), every = (k, id) => [...new Map(all.flatMap(r => list(r[k])).map(x => [id(x), x])).values()]; return { ...c, date: first('date'), evidence: first('evidence'), certificate: first('certificate'), description: first('description'), images: every('images', x => x.src || x), photos: every('photos', x => x.src || x), videos: every('videos', x => x.src || x), linkedin: every('linkedin', x => x) }; });
  return [...joined, ...d.achievements.filter(a => a.link === here && !used.has(same(a.title))).map(a => ({ ...a, scope: a.scope && a.scope + ' achievement' }))];
}
function teamPage(root, t, comps = []) {
  const own = pick(t, [['responsibilities', 'My responsibilities'], ['contributions', 'My contributions']]);
  root.replaceChildren(...[docHead(t.name, t.organization, t.introduction, link('Documentation', t.documentation)), block('Objectives', t.objectives), comps.length ? el('section', 'block', el('h2', '', 'Competitions and achievements'), el('ol', 'medals', comps.map(c => el('li', '', el('strong', 'result', c.result), el('div', '', el('h3', '', c.title), el('p', '', [good(c.team) && 'Team ' + c.team, nice(c.date)].filter(Boolean).join(', ')), good(c.scope) && el('p', 'meta', c.scope), good(c.description) && el('p', '', c.description), el('p', 'entry-links', link('Evidence', c.evidence, 'text'), link('Certificate', c.certificate, 'text'), ...posts(c.linkedin)), media(c, c.title)))))) : null, block('Events', events(t.events)), own.length ? el('div', 'split', own) : null, block('Areas of work', tags(t.areas)), list(t.projects).length ? el('section', 'block', el('h2', '', 'Projects'), el('div', 'project-list', t.projects.map(projectRow))) : null, block('Development progress', t.progress), block('Future plans', t.plans), block('Photographs', gallery(t.photos, t.name)), block('Videos', videos(t.videos)), posts(t.linkedin).length ? el('p', 'actions', posts(t.linkedin, 'button')) : null].filter(Boolean));
}

const page = document.body.dataset.page;
if (page !== 'none') data.then(d => {
  if (d.meta.published_at) $('published').textContent = 'Updated ' + nice(d.meta.published_at);
  if (page === 'home') { home(d); if (location.hash.length > 1 && location.hash !== '#top') document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); return; }
  const root = $('doc'), all = [...d.projects, ...list(d.nova.projects), ...list(d.viyug.projects), ...list(d.garage.projects)];
  if (page === 'detail') { const go = () => { const id = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get('id') || ''; if (['nova', 'viyug', 'garage'].includes(id)) return location.replace(id + '.html'); projectPage(root, all.find(x => x.id === id), 'index.html#projects'); }; go(); addEventListener('hashchange', () => { if (location.hash !== '#main') { go(); scrollTo(0, 0); } }); }
  if (page === 'viyug') viyugPage(root, d.viyug); if (page === 'nova' || page === 'garage') teamPage(root, d[page], withRecords(d[page], d, page + '.html'));
}).catch(e => { console.error(e); const box = $('doc') || $('project-list'); box?.replaceChildren(empty('The content files could not be loaded. If you opened this page as a file, start a local web server first. The README shows how.')); });
