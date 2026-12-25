// Remembers solved practice puzzles in this browser only. Nothing is sent anywhere.
const KEY = 'mc-arena'; let memory = [];
export function solved() { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : memory; } catch { return memory; } }
function save(v) { memory = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage is blocked: keep it for this visit */ } document.dispatchEvent(new CustomEvent('arenaprogress')); }
export const markSolved = id => { if (!solved().includes(id)) save([...solved(), id]); };
export const clearSolved = () => save([]);

// Shows the 3D vault on a canvas. Returns null where WebGL is missing, and the page works without it.
export async function vault(canvas, ids) {
  const flags = () => { const s = solved(); return ids.map(i => s.includes(i)); }, theme = () => document.documentElement.dataset.theme;
  try {
    const m = await import('./scene.js'), v = m.mountVault(canvas, { theme: theme(), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, solved: flags() });
    document.addEventListener('themechange', () => v.setTheme(theme())); document.addEventListener('arenaprogress', () => v.setSolved(flags()));
    addEventListener('pointermove', e => v.pointer(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true }); return v;
  } catch (e) { console.warn('3D vault unavailable:', e.message); canvas.hidden = true; return null; }
}
