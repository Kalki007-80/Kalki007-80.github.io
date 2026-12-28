// The satellite: a dark faceted crystal with lines of light along its edges, four blade wings that unfold in an X,
// and a turning ring of light behind it. The large one carries the name. The small ones on the globe are the same design.
import * as THREE from 'three';
import { canvasTexture, softDot } from './kit.js';

const std = o => new THREE.MeshStandardMaterial(o);
const mesh = (geometry, material, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); parent.add(m); return m; };
const once = make => { let made; return () => made ||= make(); };

// A flat shape with cut corners, given some depth.
function slab(points, depth, bevel = .03) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  return g.translate(0, 0, -depth / 2);
}
function plate(name) {
  return canvasTexture(1536, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
    let s = 330; do { s -= 4; c.font = `800 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText(name).width > w - 60 && s > 50); c.fillText(name, w / 2, h * .4);
    s = 112; do { s -= 2; c.font = `650 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText('MISSION CONTROL').width > w - 420 && s > 30); c.fillStyle = '#5fe9f7'; c.fillText('MISSION CONTROL', w / 2, h * .8);
  });
}
// Dark glass with a honeycomb of cells.
const cells = once(() => canvasTexture(512, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1b2f86'); g.addColorStop(.55, '#0d1748'); g.addColorStop(1, '#2a1a6e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(125,190,255,.75)'; c.lineWidth = 3; const r = 42, dx = r * Math.sqrt(3), dy = r * 1.5;
  for (let j = -1; j * dy < h + r; j++) for (let i = -1; i * dx < w + dx; i++) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c[k ? 'lineTo' : 'moveTo'](i * dx + (j & 1 ? dx / 2 : 0) + Math.cos(a) * r, j * dy + Math.sin(a) * r); } c.closePath(); c.stroke(); }
}));
const paint = once(() => ({
  hull: new THREE.MeshPhysicalMaterial({ color: '#22305a', metalness: .8, roughness: .24, clearcoat: 1, clearcoatRoughness: .15, flatShading: true }), face: std({ color: '#0a1328', metalness: .5, roughness: .35 }),
  white: std({ color: '#e6edfa', metalness: .35, roughness: .28 }), dark: std({ color: '#0d1424', metalness: .6, roughness: .4 }),
  glass: new THREE.MeshPhysicalMaterial({ map: cells(), emissive: '#ffffff', emissiveMap: cells(), emissiveIntensity: .4, metalness: .35, roughness: .16, clearcoat: 1, clearcoatRoughness: .08 }),
}));

// The crystal: a wide pointed hexagon in the middle, and a smaller one in front and behind.
const MID = [[-1.62, 0], [-.92, -.74], [.92, -.74], [1.62, 0], [.92, .74], [-.92, .74]], FACE = [[-1.2, 0], [-.86, -.42], [.86, -.42], [1.2, 0], [.86, .42], [-.86, .42]], DEEP = .44;
const crystal = once(() => {
  const v = []; for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = [...MID[i], 0], b = [...MID[j], 0], c = [...FACE[j], s * DEEP], d = [...FACE[i], s * DEEP]; v.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]).flat()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
});
const outline = points => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
// A thin bar between two points.
const UP = new THREE.Vector3(0, 1, 0);
function bar(a, b, r, material, parent) { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), material, parent); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }

// A wing is a swept blade in two hinged halves. The second half ends in a point.
const HALVES = [[[.03, -.2], [1.12, -.13], [1.12, .2], [.03, .3]], [[.03, -.13], [1.3, .2], [1.1, .24], [.03, .2]]], STEP = 1.15;
const blades = once(() => HALVES.map(points => { const g = slab(points, .03, .008), p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / 1.1, p.getY(k) / 1.1 + .5); return g; }));
const RING = 1.3;

export function buildSatellite(themed, name = '') {
  const root = new THREE.Group(), m = paint(), light = new THREE.MeshBasicMaterial({ toneMapped: false }), violet = new THREE.MeshBasicMaterial({ toneMapped: false }); themed.mat(light, 'cyan'); themed.mat(violet, 'violet');
  const glow = (key, x, y, z, opacity) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false, opacity })); themed.mat(s.material, key); s.position.set(x, y, z); root.add(s); return s; };
  // Body.
  mesh(crystal(), m.hull, root); for (const s of [1, -1]) { const f = mesh(new THREE.ShapeGeometry(outline(FACE)), m.face, root, 0, 0, s * DEEP); if (s < 0) f.rotation.y = Math.PI; for (let i = 0; i < 6; i++) bar([...FACE[i], s * DEEP], [...FACE[(i + 1) % 6], s * DEEP], .014, light, root); }
  for (let i = 0; i < 6; i++) bar([...MID[i], 0], [...MID[(i + 1) % 6], 0], .024, m.white, root);
  if (name) { const label = new THREE.MeshBasicMaterial({ map: plate(name), transparent: true, toneMapped: false, depthWrite: false }); for (const s of [1, -1]) { const f = mesh(new THREE.PlaneGeometry(1.86, .62), label, root, 0, 0, s * (DEEP + .012)); if (s < 0) f.rotation.y = Math.PI; } }
  else for (const s of [1, -1]) mesh(new THREE.BoxGeometry(1.3, .09, .02), light, root, 0, 0, s * (DEEP + .01));
  // Wings.
  const hinges = []; for (const s of [-1, 1]) for (const v of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(s * 1.16, v * .42, 0); arm.rotation.set(0, 0, v * .3); arm.scale.set(s, v, 1); root.add(arm); arm.rotation.z = s * v * .3; bar([-.12, 0, 0], [.2, 0, 0], .06, m.white, arm); let at = arm, x = .2;
    blades().forEach((g, i) => { const h = new THREE.Group(); h.position.x = x; at.add(h); mesh(g, m.glass, h); const [a, b, c, d] = HALVES[i]; bar([...d, 0], [...c, 0], .02, m.white, h); bar([...a, 0], [...b, 0], .014, light, h); if (i) bar([...b, 0], [...c, 0], .02, violet, h); hinges.push([h, i ? -Math.PI : Math.PI / 2]); at = h; x = STEP; }); }
  // Ring of light behind the body: three arcs, each with a bright bead at its end.
  const ring = new THREE.Group(); ring.position.z = -.3; root.add(ring); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, arc = mesh(new THREE.TorusGeometry(RING, .034, 8, 48, 1.6), m.white, ring), line = mesh(new THREE.TorusGeometry(RING - .06, .014, 6, 48, 1.45), light, ring); arc.rotation.z = a; line.rotation.z = a + .075; mesh(new THREE.OctahedronGeometry(.08), violet, ring, Math.cos(a - .25) * RING, Math.sin(a - .25) * RING); }
  // Two slim antennas above, and a line of blue engines below.
  for (const s of [-1, 1]) { bar([s * .3, .7, 0], [s * .52, 1.12, -.1], .02, m.white, root); mesh(new THREE.OctahedronGeometry(.055), light, root, s * .52, 1.14, -.1); }
  mesh(new THREE.BoxGeometry(1.1, .1, .22), m.dark, root, 0, -.76); mesh(new THREE.BoxGeometry(.98, .03, .12), light, root, 0, -.815); const jets = [-.32, 0, .32].map(x => glow('cyan', x, -1, 0, .6)), halo = glow('blue', 0, 0, -.6, .55);
  return { root, set: (open, t) => { hinges.forEach(([h, a]) => { h.rotation.y = a * (1 - open) * .98; }); ring.rotation.z = t * .3; ring.scale.setScalar(.6 + .4 * open); jets.forEach((j, i) => j.scale.set(.3 * open + .001, (.62 + .08 * Math.sin(t * 9 + i * 2)) * open + .001, 1)); halo.scale.setScalar((3.6 + .25 * Math.sin(t * 2)) * open + .001); } };
}
