// A small terminal for web pages. Commands are plain functions. Output is always added as text, never as HTML.
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function terminal(host, { prompt = () => '$', label, commands, complete = () => [], secret = [], unknown = c => `${c}: command not found. Type help.` }) {
  const log = el('div', 'sh-log'), form = el('form', 'sh-line'), ps = el('label', 'sh-prompt', prompt()), input = el('input'), history = []; let at = 0, typing = null;
  input.id = 'sh-' + Math.random().toString(36).slice(2, 8); ps.htmlFor = input.id; Object.assign(input, { type: 'text', autocomplete: 'off', spellcheck: false, maxLength: 120 }); input.setAttribute('autocapitalize', 'none'); input.setAttribute('aria-label', label); input.placeholder = 'Type help';
  log.setAttribute('role', 'log'); log.setAttribute('aria-label', label + ' output'); log.tabIndex = 0; form.append(ps, input); host.classList.add('sh'); host.append(log, form);
  const bottom = () => { log.scrollTop = log.scrollHeight; };
  // A line is a string, or { text, run | href, cls } for something that can be clicked.
  const row = item => { const p = el('p', 'sh-out'); for (const part of Array.isArray(item) ? item : [item]) { if (typeof part === 'string') p.append(part); else if (part.run) { const b = el('button', 'sh-link', part.text); b.type = 'button'; b.addEventListener('click', () => run(part.run)); p.append(b); } else if (part.href) { const a = el('a', 'sh-link', part.text); a.href = part.href; p.append(a); } else p.append(el('span', part.cls, part.text)); } return p; };
  const print = lines => { for (const l of [].concat(lines ?? [])) log.append(row(l)); bottom(); };
  const echo = text => { const p = el('p', 'sh-cmd'); p.append(el('span', 'sh-prompt', prompt()), ' ', text); log.append(p); bottom(); return p; };
  function exec(line) { const [name, ...args] = line.trim().split(/\s+/); if (!name) return null; const fn = Object.hasOwn(commands, name.toLowerCase()) ? commands[name.toLowerCase()] : null; return fn ? fn(args, line.trim()) : unknown(name); }
  function run(line) { skip(); if (line.trim()) { history.push(line.trim()); at = history.length; } echo(line); const out = exec(line); if (Array.isArray(out) || typeof out === 'string') print(out); ps.textContent = prompt(); bottom(); }
  // Types commands and their answers. Any key or click finishes it at once.
  function play(lines) {
    if (reduced()) { for (const l of lines) run(l); log.scrollTop = 0; return Promise.resolve(); }
    log.setAttribute('aria-live', 'off');
    return new Promise(done => {
      const steps = []; for (const l of lines) { let p; steps.push(() => { p = echo(''); p.append(el('span', 'sh-type')); }); for (let i = 1; i <= l.length; i++) steps.push(() => { p.lastChild.textContent = l.slice(0, i); }); steps.push('wait', () => { history.push(l); at = history.length; }); for (const o of [].concat(exec(l) ?? [])) { let q; steps.push(() => { q = row(o); if (typeof o === 'string') q.textContent = ''; log.append(q); bottom(); }); if (typeof o === 'string') for (let i = 0; i < o.length; i += 5) steps.push(() => { q.textContent = o.slice(0, i + 5); bottom(); }); } }
      let i = 0, last = performance.now(), hold = 0, id;
      const end = () => { cancelAnimationFrame(id); typing = null; for (; i < steps.length; i++) if (steps[i] !== 'wait') steps[i](); host.classList.remove('is-typing'); log.removeAttribute('aria-live'); bottom(); done(); };
      const tick = now => { id = requestAnimationFrame(tick); if (now < hold) return; let n = Math.min(6, Math.max(1, Math.round((now - last) / 13))); last = now; while (n-- && i < steps.length) { const s = steps[i++]; if (s === 'wait') { hold = now + 260; last = hold; break; } s(); } if (i >= steps.length) end(); };
      typing = end; host.classList.add('is-typing'); id = requestAnimationFrame(tick);
    });
  }
  const skip = () => typing?.();
  log.addEventListener('click', skip); input.addEventListener('focus', skip);
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (!history.length) return; e.preventDefault(); at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1))); input.value = history[at] || ''; }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); log.replaceChildren(); }
    else if (e.key === 'Tab' && !e.shiftKey && input.value.trim()) { const words = input.value.split(/\s+/), part = words.at(-1), pool = words.length === 1 ? Object.keys(commands).filter(c => !secret.includes(c)) : complete(words[0]), hit = pool.filter(c => c.startsWith(part) && c !== part); if (hit.length) { e.preventDefault(); if (hit.length === 1) { words[words.length - 1] = hit[0]; input.value = words.join(' '); } else print(hit.join('  ')); } }
  });
  return { run, play, print, input, history, clear: () => log.replaceChildren(), skip };
}
