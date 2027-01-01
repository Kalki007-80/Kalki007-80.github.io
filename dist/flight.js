// Connects page scroll to the 3D flight and to the text on top of it.
import { data, placePins } from './portfolio.js';
const $ = id => document.getElementById(id), root = document.documentElement, section = $('top'), stage = $('stage'), canvas = $('flight');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const SPAN = 1.6; // the same number as in src/scene.js
const progress = () => { const r = section.getBoundingClientRect(), len = r.height - innerHeight; return len > 0 ? SPAN * Math.min(1, Math.max(0, -r.top / len)) : 0; };
// Fade windows for each text block: in from, full at, full until, gone at.
const CH = { pad: [-1, -1, .07, .12], ascent: [.14, .17, .455, .49], deploy: [.495, .53, .83, .87], calls: [.9, .94, 1.07, 1.11], orbit: [1.15, 1.19, 1.265, 1.31], network: [1.43, 1.47, 9, 9] };
const chapters = [...document.querySelectorAll('.chapter')], legs = [...document.querySelectorAll('#legs button')], legAt = [0, .13, .49, .88, 1.13, 1.37];
const win = (p, [a, b, c, d]) => p <= a || p >= d ? 0 : p < b ? (p - a) / (b - a) : p > c ? 1 - (p - c) / (d - c) : 1;
// Only readings stated in the report are shown as numbers. Nothing is made up in between. After the gap the counter shows the
// highest point, 199 m, and its label says so. The rocket was already falling then.
const READ = [[0, 0], [85, 1.9], [86, 35.1], [92.4, 199]], GAP = [86.15, 92.4];
let words = {}; const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
function overlay(p) {
  for (const c of chapters) { const a = win(p, CH[c.dataset.chapter]); c.style.opacity = a; c.style.transform = `translateY(${((1 - a) * (p > CH[c.dataset.chapter][2] ? -18 : 18)).toFixed(1)}px)`; c.inert = a < .5; c.style.visibility = a ? 'visible' : 'hidden'; }
  let k = 0; legAt.forEach((v, i) => { if (p >= v) k = i; }); legs.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  stage.style.setProperty('--frame', Math.max(0, 1 - p / .13)); stage.style.setProperty('--p', p);
}
const pin = placePins($('pins')); $('pins').addEventListener('click', e => { const t = e.target.closest('.station')?.textContent; [...$('callList').querySelectorAll('a')].find(a => a.textContent === t)?.click(); });
function onFrame(f) {
  overlay(f.p); pin(f.labels); $('veil').style.opacity = f.veil; const lost = f.sec > GAP[0] && f.sec < GAP[1], r = READ.filter(x => f.sec >= x[0] - .01).pop();
  stage.classList.toggle('lost', lost); setText($('alt'), lost ? 'No data' : String(r[1])); $('altUnit').hidden = lost; setText($('altNote'), lost ? 'Last reading before the gap: 35.1 m' : f.sec >= GAP[1] ? 'Maximum recorded altitude' : 'Last recorded altitude'); setText($('logTime'), f.sec.toFixed(1) + ' s'); setText($('ascentText'), (lost ? words.gap : f.sec >= 92.4 ? words.ending : words.ascent) || '');
}
function fallback() { root.classList.add('no-flight'); chapters.forEach(c => { c.style.cssText = ''; c.inert = false; }); setText($('alt'), '199'); setText($('altNote'), 'Maximum recorded altitude'); data.then(d => setText($('ascentText'), d.site.flight?.ending || '')); }
data.then(d => { words = d.site.flight || {}; if (words.deploy_title) setText($('deployTitle'), words.deploy_title); if (words.deploy) setText($('deployText'), words.deploy); if (words.calls_title) setText($('callsTitle'), words.calls_title); calls(d); }).catch(() => {});
// The satellite calls every published project first, then the other pages. The list and the 3D scene use the same order.
function calls(d) {
  const all = [...d.projects, ...['nova', 'viyug', 'garage'].flatMap(k => d[k].projects || [])].map(p => [p.name, 'detail.html#' + encodeURIComponent(p.id)]), more = [['CTF arena', 'arena.html'], [d.nova.name, 'nova.html'], ['Rocketry', 'viyug.html'], [d.garage.name, 'garage.html']], items = [...all.slice(0, 8), ...more].slice(0, 8);
  const box = $('callList'); if (!box.children.length) items.forEach(([t, u], i) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = u; a.textContent = t; for (const [n, v] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) a.addEventListener(n, () => window.__flight?.focus(v)); li.append(a); box.append(li); }); return items.map(x => x[0]);
}

const jump = p => { const len = section.offsetHeight - innerHeight; scrollTo({ top: section.offsetTop + len * p / SPAN, behavior: reduced.matches ? 'auto' : 'smooth' }); };
legs.forEach(b => b.addEventListener('click', () => jump(+b.dataset.to)));
overlay(progress());
const bar = () => document.body.classList.toggle('past', section.getBoundingClientRect().bottom < innerHeight - 8); addEventListener('scroll', bar, { passive: true }); bar();
(async () => {
  let api, playing = !reduced.matches; const btn = $('stagePause'), label = () => { btn.textContent = playing ? 'Pause motion' : 'Play motion'; btn.setAttribute('aria-pressed', String(!playing)); };
  try { if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL 2 is not available'); const d = await data, stations = calls(d), m = await import('./scene.js'); await Promise.race([Promise.all(['800 160px Archivo', '650 80px Archivo'].map(f => document.fonts.load(f, 'MISSION'))), new Promise(r => setTimeout(r, 1200))]).catch(() => {}); api = m.mountFlight(canvas, { name: d.profile.name, stations, progress, onFrame, reduced: reduced.matches, theme: root.dataset.theme }); }
  catch (e) { console.warn('3D flight unavailable:', e.message); fallback(); return; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  root.classList.add('flight-ready'); label(); addEventListener('scroll', api.wake, { passive: true }); addEventListener('resize', api.wake);
  btn.addEventListener('click', () => { playing = !playing; api.setPlaying(playing); label(); }); reduced.addEventListener('change', e => { playing = !e.matches; api.setPlaying(playing); label(); });
  document.addEventListener('themechange', () => api.setTheme(root.dataset.theme));
  if (matchMedia('(pointer: fine)').matches) { stage.addEventListener('pointermove', e => { api.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (drag !== null) { api.turn((e.clientX - drag) * .006); drag = e.clientX; } }); }
  let drag = null; canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { drag = e.clientX; canvas.setPointerCapture(e.pointerId); } }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
  window.__flight = api;
})();
