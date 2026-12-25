// Entry point. Exposes the scroll-driven flight and the small viewers used on detail pages.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Themed, clamp, ground, lerp, smooth, stars, track } from './kit.js';
import { buildClouds, buildCutaway, buildPad, buildRocket, buildSmoke } from './rocket.js';
import { buildGlobe } from './globe.js';
import { buildOrbiter } from './orbiter.js';
import { buildNetwork } from './network.js';
import { buildVault } from './vault.js';
import { buildShield } from './shield.js';

function base(canvas, theme) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 700), themed = new Themed();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const key = new THREE.DirectionalLight('#ffffff', 2), rim = new THREE.DirectionalLight('#6fa8ff', 1); key.position.set(6, 9, 8); rim.position.set(-8, 4, -7); scene.add(key, rim);
  themed.on((p, d) => { scene.environmentIntensity = d ? .42 : .62; key.intensity = d ? 2.1 : 1.7; rim.intensity = d ? 3.4 : .8; rim.color.set(d ? '#5b8cff' : '#b9d2ff'); });
  const size = { w: 1, h: 1, dark: theme === 'dark' };
  const fit = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === size.w && h === size.h) return false; size.w = w; size.h = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 760 ? 1.5 : 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h; return true; };
  const setTheme = t => { size.dark = t === 'dark'; themed.apply(t); }; return { renderer, scene, camera, themed, size, fit, setTheme };
}
// One loop per scene. It sleeps when off screen, when the tab is hidden, or when nothing is changing.
function loop(canvas, frame) {
  let on = false, raf = 0, last = 0, still = false; const step = now => { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (frame(dt) !== false) queue(); else still = true; };
  const queue = () => { if (on && !raf && !document.hidden) raf = requestAnimationFrame(step); }; const wake = () => { still = false; queue(); };
  new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; if (on) wake(); }).observe(canvas); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); new ResizeObserver(wake).observe(canvas); return wake;
}

/* ---------- The scroll flight ---------- */
// Scroll progress mapped to seconds in the real flight log.
export const LOG = [[.13, 84.4], [.2, 85], [.27, 86], [.4, 92.4], [.46, 93.37]];
const ALT = [[84.6, 0], [85, 1.9], [86, 35.1], [92, 199], [92.4, 197.1], [93.37, 187]];

// The page gives q, from 0 to SPAN. The real flight uses q up to .46. Then comes the imagined part: d releases the
// satellite and e calls the projects. After that p carries on through the globe and the network.
export const SPAN = 1.6, DEPLOY = [.46, .86], CALL = [.86, 1.1];
export function mountFlight(canvas, { progress, onFrame, reduced = false, theme = 'light', name, stations }) {
  const B = base(canvas, theme), { scene, camera, themed, renderer, size } = B;
  const floor = ground(themed, { radius: 58, cell: 2, rings: 6 }), rocket = buildRocket(themed), { pad, setArms } = buildPad(themed), smoke = buildSmoke(themed), clouds = buildClouds(themed), sky = stars(themed, 1500, 260);
  const launch = new THREE.Group(); launch.add(floor, rocket.root, pad, smoke.points, clouds); scene.add(launch, sky);
  const GY = 150, NY = 320, globe = buildGlobe(themed), net = buildNetwork(themed); globe.root.position.y = GY; net.root.position.y = NY; scene.add(globe.root, net.root); const orb = buildOrbiter(themed, { name, stations }), S = new THREE.Vector3(0, GY + 12.5, 14); orb.root.position.copy(S); scene.add(orb.root);
  let p = progress(), t = 0, intro = reduced || p > .05 ? 1 : 0, playing = !reduced, px = 0, py = 0, mx = 0, my = 0, yaw = 0, yawT = 0, drawn = -1, dirty = true;
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  B.setTheme(theme);
  const wake = loop(canvas, dt => {
    if (B.fit()) dirty = true; const target = progress(); p = reduced ? target : lerp(p, target, 1 - Math.exp(-dt * 7)); if (Math.abs(p - target) < .0002) p = target;
    if (playing) { t += dt; intro = Math.min(1, intro + dt / 2.4); } mx = lerp(mx, px, .06); my = lerp(my, py, .06); yaw = lerp(yaw, yawT, .1);
    if (!playing && p === drawn && !dirty && Math.abs(mx - px) + Math.abs(yaw - yawT) < .002) return false; drawn = p; dirty = false; draw(); return playing || p !== target || Math.abs(mx - px) + Math.abs(yaw - yawT) >= .002;
  });
  function draw() {
    const q = p, d = clamp((q - DEPLOY[0]) / (DEPLOY[1] - DEPLOY[0])), e = clamp((q - CALL[0]) / (CALL[1] - CALL[0])), space = d > .22, later = q > CALL[1]; drawAt(q, d, e, space, q <= DEPLOY[0] ? q : later ? q - .6 : q <= CALL[1] && q > DEPLOY[0] ? .46 : q);
  }
  function drawAt(q, d, e, space, p) {
    const climb = space ? 0 : d / .22, wide = size.w > 860, sec = track(LOG, p), alt = track(ALT, sec), burn = Math.max(smooth(84.5, 84.8, sec) * (1 - smooth(86, 87.4, sec)), smooth(.1, .3, climb)), L = clamp((p - .13) / .3);
    const inFlight = !space, inOrbit = space && p < .79, inNet = p > .755; launch.visible = inFlight; globe.root.visible = inOrbit; net.root.visible = inNet;
    // Rocket: builds up on load, dissolves to wireframe while no packets arrived, then comes back.
    const gapOut = smooth(86, 87.2, sec), gapIn = smooth(92, 92.6, sec), cut = intro < 1 ? lerp(-.6, 7.3, smooth(0, 1, intro)) : gapOut < 1 ? lerp(7.3, -.6, gapOut) : lerp(-.6, 7.3, gapIn);
    const y = .66 + Math.pow(alt / 199, .8) * 62 + climb * climb * 34, tilt = (lerp(0, .12, smooth(85, 88, sec)) + .53 * smooth(91.2, 93.2, sec)) * (1 - smooth(0, .45, climb)); orb.root.visible = space && p < .74;
    if (inFlight) { rocket.setCut(cut); rocket.setBurn(burn, size.dark, clamp((y - .3) / 3.2, .1, 1)); rocket.tick(t); rocket.root.position.set(burn && playing ? Math.sin(t * 47) * .012 * burn : 0, y, 0); rocket.root.rotation.set(0, .5 + p * 5, -tilt); setArms(smooth(.115, .16, p)); smoke.set(L, y, t, size.h * 1.7); floor.material.uniforms.uTime.value = t; }
    if (inOrbit) { globe.tick(t); globe.spin.rotation.y = -1.3 + t * .025 + yaw + (p - .6) * 1.6; }
    if (inNet) net.tick(t);
    // Camera.
    const f = smooth(.13, .2, p), k = wide ? 1 : 1.32; let sx = 0, sy = 0;
    a.set(lerp(1.5, 8, smooth(.13, .42, p)), lerp(3.6, y - climb * climb * 9 + lerp(1.2, -1, smooth(.2, .4, p)), f), lerp(wide ? 19.5 : 38, lerp(17, 23, smooth(.24, .34, p)) * k, f)); b.set(-.35 + .35 * f, lerp(4.25, y - climb * climb * 7 + 3.2, f), 0);
    const up = smooth(.5, .57, p), near = smooth(.45, .9, d), pull = smooth(0, .4, e); if (space) { orb.set(d, e, up, t, wide, Math.min(6.1, camera.aspect * 3.6)); for (const s of globe.sats) s.visible = up > .35;  a.set(lerp(lerp(4.5, 1.6, near), 0, pull), lerp(lerp(2.6, .9, near), 1, pull), lerp(lerp(wide ? 16 : 27, wide ? 12.5 : 27, near), wide ? 30 : 44, pull)).add(S); b.copy(S); b.y += lerp(-.4, 0, near); }
    const o = smooth(.68, .775, p); // to orbit, then into the globe
    pos.copy(a); look.copy(b); v.set(8 - 8 * smooth(.5, .66, p), GY + 9 - 5 * smooth(.5, .68, p), (wide ? 52 : 74)); pos.lerp(v, up); v.set(0, GY, 0); look.lerp(v, up);
    if (o > 0 && !inNet) { v.set(0, GY + 1, 11.5); pos.lerp(v, o * o); }
    if (inNet) { const n = smooth(.755, .92, p); pos.set(lerp(-7, 0, n), NY + lerp(4, wide ? 23 : 32, n), lerp(9, wide ? 45 : 62, n)); look.set(0, NY + lerp(1.2, .6, n), 0); }
    if (wide) { sx = lerp(.2, .19, up); if (inNet) sx = lerp(0, .205, smooth(.77, .92, p)); else sx = lerp(sx, 0, o); } else { sy = lerp(lerp(-.235, -.14, f), -.17, up); if (inNet) sy = -.17; else sy = lerp(sy, 0, o); }
    pos.x += mx * (inNet ? 2 : inOrbit && up > .9 ? 3 : 1); pos.y += my * -.7; if (inNet) { const c = Math.cos(yaw * .5), s = Math.sin(yaw * .5), x = pos.x; pos.x = x * c + pos.z * s; pos.z = pos.z * c - x * s; }
    camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look); camera.fov = 32; camera.setViewOffset(size.w, size.h, -sx * size.w, -sy * size.h, size.w, size.h); camera.updateProjectionMatrix();
    sky.position.copy(pos); sky.rotation.y = t * .004; sky.material.uniforms.uPx.value = renderer.getPixelRatio(); sky.material.uniforms.uAlpha.value = (size.dark ? .9 : .5) * lerp(size.dark ? .6 : 0, 1, smooth(.2, .5, p));
    renderer.render(scene, camera);
    const pin = o3 => { o3.getWorldPosition(v); const d = v.clone().sub(pos); v.project(camera); return { x: (v.x + 1) / 2 * size.w, y: (1 - v.y) / 2 * size.h, front: v.z < 1, dir: d }; };
    let labels = []; if (inNet) labels = net.labels.map(l => ({ ...pin(l.o), text: l.text, kind: l.kind, a: smooth(.87, .92, p) })); else if (inOrbit) { const h = pin(globe.home); globe.home.getWorldPosition(v); const n = v.clone().sub(globe.root.position).normalize(); labels = [...(e > .1 && up < .9 ? orb.nodes.map(k => ({ ...pin(k.pin), text: k.text, kind: 'station', a: k.on })) : []), { ...h, text: 'Coimbatore, KCT', kind: 'home', a: smooth(.56, .6, p) * (1 - smooth(.67, .7, p)) * smooth(.12, .3, n.dot(h.dir.normalize().negate())) }]; }
    onFrame({ p: q, sec, alt, labels, veil: Math.max(smooth(.725, .752, p) * (1 - smooth(.76, .8, p)), smooth(.15, .21, d) * (1 - smooth(.235, .3, d))) });
  }
  return { wake, setTheme: n => { B.setTheme(n); dirty = true; wake(); }, setPlaying: on => { playing = on; if (!on) intro = 1; dirty = true; wake(); }, focus: i => { orb.focus(i); wake(); }, pointer: (x, y) => { if (reduced) return; px = x; py = y; wake(); }, turn: d => { yawT += d; wake(); }, renderer };
}

/* ---------- Small viewers ---------- */
export function mountViewer(canvas, kind, { theme = 'light', reduced = false, onFrame } = {}) {
  const B = base(canvas, theme), { scene, camera, themed, renderer, size } = B; let model, dist, ty, yaw = kind === 'network' ? .25 : -.35, pitch = kind === 'network' ? .5 : .1, vy = yaw, vp = pitch, zoom = 1, t = 0, playing = !reduced, drag = null, dirty = true, moving = 0;
  if (kind === 'network') { model = buildNetwork(themed); dist = 30; ty = .4; } else { model = buildCutaway(themed); dist = 15.2; ty = .95; const g = ground(themed, { radius: 9, cell: 1, rings: 1.5 }); g.position.y = -3.1; scene.add(g); }
  scene.add(model.root); B.setTheme(theme); const v = new THREE.Vector3();
  const wake = loop(canvas, dt => { if (B.fit()) dirty = true; if (playing) { t += dt; if (!drag && kind !== 'network') yaw = -.35 + Math.sin(t * .3) * .45 + (canvas.dataset.turn ? +canvas.dataset.turn : 0); } vy = lerp(vy, yaw, reduced ? 1 : .12); vp = lerp(vp, pitch, reduced ? 1 : .12); model.tick(kind === 'network' ? t : reduced ? 1 : .1); moving = Math.max(0, moving - dt);
    const narrow = kind === 'network' ? Math.max(1, 1.45 / camera.aspect) : Math.max(1, .5 / camera.aspect), d = dist * zoom * narrow; camera.position.set(Math.sin(vy) * Math.cos(vp) * d, ty + Math.sin(vp) * d, Math.cos(vy) * Math.cos(vp) * d); camera.lookAt(0, ty, 0); camera.updateProjectionMatrix(); renderer.render(scene, camera);
    onFrame?.(model.labels?.map(l => { l.o.getWorldPosition(v); v.project(camera); return { x: (v.x + 1) / 2 * size.w, y: (1 - v.y) / 2 * size.h, front: v.z < 1, text: l.text, kind: l.kind, a: 1 }; }) || []); const busy = dirty || playing || drag || moving > 0 || Math.abs(vy - yaw) + Math.abs(vp - pitch) > .002; dirty = false; return busy; });
  let turn = 0; const nudge = (dx, dy) => { if (kind === 'network') yaw += dx; else { turn += dx; canvas.dataset.turn = turn; if (!playing) yaw += dx; } pitch = clamp(pitch + dy, kind === 'network' ? .15 : -.25, 1.1); moving = 1.5; wake(); };
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!drag) return; nudge((drag[0] - e.clientX) * .007, (e.clientY - drag[1]) * .005); drag = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (k) { e.preventDefault(); nudge(...k); } });
  return { wake, select: id => { model.select?.(id); moving = 2; wake(); }, setTheme: n => { B.setTheme(n); dirty = true; wake(); }, setPlaying: on => { playing = on; wake(); } };
}

/* ---------- CTF arena ---------- */
export function mountVault(canvas, { theme = 'light', reduced = false, solved = [] } = {}) {
  const B = base(canvas, theme), { scene, camera, themed, renderer, size } = B, vault = buildVault(themed); scene.add(vault.root); B.setTheme(theme); let t = 0, playing = !reduced, px = 0, py = 0, mx = 0, my = 0, dirty = true; vault.setSolved(solved); vault.snap();
  const wake = loop(canvas, dt => { if (B.fit()) dirty = true; if (playing) t += dt; mx = lerp(mx, px, .06); my = lerp(my, py, .06); const busy = vault.tick(t, reduced ? 1 : Math.min(1, dt * 5)), wide = size.w > 760, d = wide ? 25 : 25 * Math.max(1, .82 / camera.aspect);
    camera.position.set(4.6 + mx * 3, 1.6 - my * 1.6, d); camera.lookAt(0, -.1, 0); camera.setViewOffset(size.w, size.h, wide ? -.2 * size.w : 0, wide ? 0 : .02 * size.h, size.w, size.h); camera.updateProjectionMatrix(); renderer.render(scene, camera); const go = playing || busy || dirty || Math.abs(mx - px) + Math.abs(my - py) > .002; dirty = false; return go; });
  return { wake, setSolved: l => { vault.setSolved(l); dirty = true; wake(); }, pointer: (x, y) => { if (!reduced) { px = x; py = y; wake(); } }, setPlaying: on => { playing = on; wake(); }, setTheme: n => { B.setTheme(n); dirty = true; wake(); } };
}
export function mountShield(canvas, { theme = 'light', reduced = false, count = 10 } = {}) {
  const B = base(canvas, theme), { scene, camera, themed, renderer, size } = B, game = buildShield(themed, count); scene.add(game.root); B.setTheme(theme); let t = 0, idle = 0, dirty = true;
  // The message hovers for a few seconds and then rests, so nothing moves for ever.
  const wake = loop(canvas, dt => { if (B.fit()) dirty = true; const rest = idle > 4; if (!rest) t += dt; const moving = game.tick(t, dt, reduced); idle = moving ? 0 : idle + dt; const narrow = camera.aspect < 1.5; game.trays.forEach((r, i) => { r.g.position.x = (i ? 1 : -1) * 5.1; });
    camera.position.set(0, 1.1, narrow ? 24.5 * 1.02 / Math.max(.8, camera.aspect) * .92 : 13.6 * Math.max(1, 1.95 / camera.aspect)); camera.lookAt(0, .1, 0); camera.updateProjectionMatrix(); renderer.render(scene, camera); const go = moving || dirty || !reduced && !rest; dirty = false; return go; });
  const stir = () => { idle = 0; dirty = true; wake(); };
  return { wake, arrive: () => { game.arrive(); stir(); }, send: (...a) => { game.send(...a); stir(); }, reset: () => { game.reset(); stir(); }, setTheme: n => { B.setTheme(n); stir(); } };
}
