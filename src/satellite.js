// The satellite, modelled on a real spacecraft: a box wrapped in crinkled gold foil, dark equipment panels, a silver dish
// on the front, a thin mast, and two long dark solar wings. The large one carries the name. The small ones on the globe
// are the same design with fewer details.
import * as THREE from 'three';
import { canvasTexture, rand, softDot } from './kit.js';

const std = o => new THREE.MeshStandardMaterial(o);
const mesh = (geometry, material, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m; };
const once = make => { let made; return () => made ||= make(); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const UP = new THREE.Vector3(0, 1, 0);
// A thin round bar between two points.
function bar(a, b, r, material, parent) { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), material, parent); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }

// Crinkled foil. The surface is split into small flat facets at three sizes, and every facet leans its own way.
const crinkle = once(() => {
  const N = 256, r = rand(41), layers = [[9, .36], [23, .3], [41, .16]].map(([n, lean]) => ({ n, lean, p: Array.from({ length: n * n }, () => [r(), r(), r() * 2 - 1, r() * 2 - 1]) })), data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let nx = 0, ny = 0;
    for (const { n, lean, p } of layers) { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v); let best = 9, at; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const c = p[(j + b + n) % n * n + (i + a + n) % n], dx = i + a + c[0] - u, dy = j + b + c[1] - v, d = dx * dx + dy * dy * 1.7; if (d < best) { best = d; at = c; } } nx += at[2] * lean; ny += at[3] * lean; }
    const k = 1 / Math.hypot(nx, ny, 1), o = (y * N + x) * 4; data[o] = (nx * k * .5 + .5) * 255; data[o + 1] = (ny * k * .5 + .5) * 255; data[o + 2] = (k * .5 + .5) * 255; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
});
// One solar panel: dark cells, two columns by two rows of frames.
const cells = once(() => canvasTexture(384, 640, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5a6170'); g.addColorStop(.5, '#3b414e'); g.addColorStop(1, '#4b5160'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(12,15,22,.8)'; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (let i = 1; i < 20; i++) { c.beginPath(); c.moveTo(0, i * h / 20); c.lineTo(w, i * h / 20); c.stroke(); }
  c.strokeStyle = '#c3cad6'; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
}));
const paint = once(() => ({
  foil: std({ color: '#f2b544', metalness: 1, roughness: .34, normalMap: crinkle(), normalScale: new THREE.Vector2(1.1, 1.1), envMapIntensity: 2.6, emissive: '#4a2a00', emissiveIntensity: .45 }),
  silver: std({ color: '#dfe4ec', metalness: .75, roughness: .34, envMapIntensity: 1.8, side: THREE.DoubleSide }), white: std({ color: '#eef1f6', roughness: .45 }),
  dark: std({ color: '#14161c', metalness: .4, roughness: .5 }), steel: std({ color: '#7d8593', metalness: .85, roughness: .35, envMapIntensity: 1.6 }),
  solar: std({ map: cells(), metalness: .55, roughness: .32, envMapIntensity: 1.5 }),
}));
function plate(name) {
  return canvasTexture(1280, 640, (c, w, h) => {
    c.fillStyle = '#101218'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8b93a3'; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = '#aab2c0'; for (const x of [48, w - 48]) for (const y of [48, h - 48]) { c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
    let s = 300; do { s -= 4; c.font = `800 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText(name).width > w - 150 && s > 50); c.fillText(name, w / 2, h * .42);
    s = 130; do { s -= 2; c.font = `650 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText('MISSION CONTROL').width > w - 330 && s > 30); c.fillStyle = '#ffc857'; c.fillText('MISSION CONTROL', w / 2, h * .73);
  });
}

// Half sizes of the body, and the size of one solar panel.
const X = .6, Y = .62, Z = .82, PANEL = [.84, 1.3], WING = 3, BACK = -.5;

export function buildSatellite(themed, name = '') {
  const root = new THREE.Group(), m = paint(), full = !!name;
  mesh(box(X * 2, Y * 2, Z * 2), m.foil, root);
  // Side panels. The one towards the viewer carries the name.
  const label = full && new THREE.MeshBasicMaterial({ map: plate(name), toneMapped: false });
  for (const s of [1, -1]) { mesh(box(.05, .62, 1.12), m.dark, root, s * (X + .015), .06, .2); if (label) { const f = mesh(new THREE.PlaneGeometry(1.1, .55), label, root, s * (X + .044), .06, .2); f.rotation.y = s * Math.PI / 2; } }
  if (full) {
    // Foil covered boxes, dark equipment, pipes and small thrusters, so the body does not look like a plain cube.
    for (const [w, h, d, x, y, z] of [[.5, .16, .56, -.2, Y + .07, -.36], [.34, .24, .3, .32, Y + .1, .2], [.7, .1, .34, 0, -Y - .04, .3], [.44, .5, .12, .12, .1, -Z - .05], [.12, .2, .5, X + .05, -.47, .36], [.12, .2, .5, -X - .05, -.47, .36], [.1, .34, .2, X + .04, .4, -.7], [.1, .34, .2, -X - .04, .4, -.7]]) mesh(box(w, h, d), m.foil, root, x, y, z);
    for (const [w, h, d, x, y, z] of [[.3, .05, .34, -.24, Y + .17, -.36], [.2, .06, .2, .32, Y + .24, .2], [.3, .3, .06, -.34, .36, Z + .01], [.26, .2, .06, .4, -.4, Z + .01], [.04, .18, .2, X + .02, -.42, -.2], [.04, .18, .2, -X - .02, -.42, -.2]]) mesh(box(w, h, d), m.dark, root, x, y, z);
    for (const s of [1, -1]) { bar([s * (X + .05), -Y + .05, -.76], [s * (X + .05), Y - .3, -.76], .025, m.steel, root); bar([s * (X + .04), .43, -.55], [s * (X + .04), .43, .74], .014, m.steel, root); for (const z of [-.66, .66]) { const n = mesh(new THREE.CylinderGeometry(.03, .065, .13, 14), m.steel, root, s * .46, -Y - .07, z); n.rotation.z = s * .4; } }
    const eye = mesh(new THREE.CylinderGeometry(.09, .11, .26, 20), m.white, root, -.42, Y + .12, .34); eye.rotation.set(.5, 0, .35); const lens = mesh(new THREE.CylinderGeometry(.07, .07, .02, 20), m.dark, eye, 0, .135); lens.rotation.y = 0;
  }
  // Dish: a shallow silver bowl with a feed held by three struts.
  const dish = new THREE.Group(); dish.position.set(0, -.04, Z + .12); dish.rotation.x = .1; root.add(dish); const R = .74, D = .3, bowl = []; for (let i = 0; i <= 18; i++) bowl.push(new THREE.Vector2(Math.max(.001, R * i / 18), D * (i / 18) ** 2));
  mesh(new THREE.LatheGeometry(bowl, 56).rotateX(Math.PI / 2), m.silver, dish); mesh(new THREE.TorusGeometry(R, .016, 8, 56), m.white, dish, 0, 0, D); mesh(new THREE.CylinderGeometry(.2, .28, .2, 24).rotateX(Math.PI / 2), m.dark, root, 0, -.04, Z + .06);
  mesh(new THREE.CylinderGeometry(.035, .075, .24, 18).rotateX(Math.PI / 2), m.steel, dish, 0, 0, .12); mesh(new THREE.CylinderGeometry(.12, .07, .07, 24).rotateX(Math.PI / 2), m.dark, dish, 0, 0, .62); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; bar([Math.cos(a) * R * .8, Math.sin(a) * R * .8, D * .66], [Math.cos(a) * .08, Math.sin(a) * .08, .62], .013, m.dark, dish); }
  // Mast, with a small light at the tip.
  const lit = new THREE.MeshBasicMaterial({ color: '#ff6a4d', toneMapped: false }); bar([.1, Y, .58], [.1, Y + .2, .58], .035, m.white, root); bar([.1, Y + .2, .58], [.1, Y + .86, .58], .014, m.steel, root); mesh(new THREE.SphereGeometry(.028, 12, 8), lit, root, .1, Y + .88, .58);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#ff7a55', transparent: true, depthWrite: false })); halo.position.set(.1, Y + .88, .58); root.add(halo);
  // Wings: hinged panels on a short yoke. They fold like a map.
  const hinges = [], slab = box(PANEL[0], PANEL[1], .03); for (const s of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * X, 0, BACK); root.add(arm); bar([0, 0, 0], [s * .24, 0, 0], .05, m.dark, arm); const first = new THREE.Group(); first.position.x = s * .24; arm.add(first); hinges.push([first, s * Math.PI / 2]); for (const v of [-1, 1]) bar([0, 0, 0], [s * .24, v * .42, 0], .024, m.dark, first); bar([s * .24, -.5, 0], [s * .24, .5, 0], .022, m.dark, first);
    let at = first, x = s * .26; for (let i = 0; i < WING; i++) { const h = new THREE.Group(); h.position.x = x; at.add(h); mesh(slab, m.solar, h, s * (PANEL[0] / 2 + .012)); for (const v of [-.4, .4]) mesh(box(.05, .07, .06), m.steel, h, 0, v); if (i) hinges.push([h, s * (i % 2 ? -1 : 1) * Math.PI]); at = h; x = s * (PANEL[0] + .024); } }
  return { root, set: (open, t) => { hinges.forEach(([h, a]) => { h.rotation.y = a * (1 - open) * .98; }); halo.scale.setScalar((.12 + .3 * Math.max(0, Math.sin(t * 2.4)) ** 6) * open + .001); } };
}
