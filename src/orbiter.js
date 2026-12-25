// The imagined part of the story: an upper stage opens, releases a satellite, and the satellite calls every project.
// Everything is a pure function of scroll progress, so moving back and forth always looks right.
import * as THREE from 'three';
import { canvasTexture, clamp, lerp, smooth, softDot } from './kit.js';
import { skin } from './rocket.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function plate(name) {
  return canvasTexture(1024, 512, (c, w, h) => {
    c.fillStyle = '#0a1733'; c.fillRect(0, 0, w, h); c.strokeStyle = '#4fdcee'; c.lineWidth = 8; c.strokeRect(22, 22, w - 44, h - 44); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff';
    let s = 190; do { s -= 4; c.font = `800 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText(name).width > w - 130 && s > 50); c.fillText(name, w / 2, h * .4);
    s = 96; do { s -= 2; c.font = `650 ${s}px Archivo, Arial, sans-serif`; } while (c.measureText('MISSION CONTROL').width > w - 170 && s > 30); c.fillStyle = '#4fdcee'; c.fillText('MISSION CONTROL', w / 2, h * .72);
  });
}
function buildSatellite(themed, name) {
  const root = new THREE.Group(), std = o => new THREE.MeshStandardMaterial(o), add = (g, m, p, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); p.add(k); return k; };
  const foil = std({ color: '#d9ad55', metalness: .8, roughness: .32 }), white = std({ color: '#eef3fb', roughness: .4, side: THREE.DoubleSide }), steel = std({ color: '#9aa8be', metalness: .85, roughness: .3 });
  add(new THREE.BoxGeometry(2.3, 1.2, 1.1), foil, root); for (const y of [-.62, .62]) add(new THREE.BoxGeometry(2.4, .08, 1.2), white, root, 0, y);
  const label = new THREE.MeshBasicMaterial({ map: plate(name), toneMapped: false }); for (const s of [1, -1]) { const k = add(new THREE.PlaneGeometry(2.16, 1.08), label, root, 0, 0, s * .562); if (s < 0) k.rotation.y = Math.PI; }
  const cells = canvasTexture(256, 256, (c, w, h) => { c.fillStyle = '#14307a'; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,170,255,.45)'); g.addColorStop(.6, 'rgba(120,170,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#8fbcff'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * w / 4, 0); c.lineTo(i * w / 4, h); c.moveTo(0, i * h / 4); c.lineTo(w, i * h / 4); c.stroke(); } }), solar = std({ map: cells, metalness: .45, roughness: .3 });
  // Each wing is a chain of hinged panels that folds like a map.
  const hinges = []; for (const s of [-1, 1]) { let at = root, x = s * 1.17; for (let i = 0; i < 2; i++) { const h = new THREE.Group(); h.position.set(x, 0, 0); at.add(h); add(new THREE.BoxGeometry(.98, 1.05, .04), solar, h, s * .53); add(new THREE.CylinderGeometry(.03, .03, 1.1, 8), steel, h); hinges.push([h, s * (i ? -1 : 1) * (i ? Math.PI : Math.PI / 2)]); at = h; x = s * 1.05; } }
  add(new THREE.CylinderGeometry(.03, .03, .4, 8), steel, root, .55, .85); const dish = add(new THREE.SphereGeometry(.46, 32, 14, 0, 6.3, 0, 1.05), white, root, .55, .72); dish.rotation.x = Math.PI; dish.position.y = 1.42; add(new THREE.CylinderGeometry(.015, .015, .9, 6), steel, root, -.7, 1.1);
  const beacon = new THREE.MeshBasicMaterial(); themed.mat(beacon, 'cyan'); const lamp = add(new THREE.SphereGeometry(.07, 14, 10), beacon, root, -.7, 1.58), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false })); themed.mat(halo.material, 'cyan'); halo.position.copy(lamp.position); root.add(halo);
  return { root, set: (open, t) => { hinges.forEach(([h, a]) => { h.rotation.y = a * (1 - open) * .98; }); halo.scale.setScalar(.6 + .5 * (.5 + .5 * Math.sin(t * 4)) * open); } };
}
function buildStage(themed) {
  const root = new THREE.Group(), R = .5, paint = new THREE.MeshPhysicalMaterial({ map: skin(), roughness: .34, clearcoat: .5 }), blue = new THREE.MeshPhysicalMaterial({ color: '#1d57e0', roughness: .34, clearcoat: .5, side: THREE.DoubleSide }), dark = new THREE.MeshStandardMaterial({ color: '#10244c', roughness: .5 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 4.2, 64), paint); tube.position.y = -2.1; const collar = new THREE.Mesh(new THREE.CylinderGeometry(R + .02, R + .02, .16, 64), dark), bell = new THREE.Mesh(new THREE.CylinderGeometry(.18, .36, .5, 32, 1, true), dark); bell.position.y = -4.45; root.add(tube, collar, bell);
  const pts = []; for (let i = 0; i <= 28; i++) { const k = i / 28; pts.push(new THREE.Vector2(k < .4 ? lerp(R, .62, smooth(0, .12, k)) : .62 * Math.pow(Math.max(0, 1 - Math.pow((k - .4) / .6, 1.8)), .8) + .002, k * 2.5)); }
  const halves = [0, 1].map(i => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40, i * Math.PI, Math.PI), blue)); g.position.y = .08; root.add(g); return g; });
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#ffb861', transparent: true, depthWrite: false })); flame.position.y = -5.1; root.add(flame);
  return { root, set: (open, burn, t) => { halves.forEach((g, i) => { const s = i ? -1 : 1; g.position.set(s * open * open * 5.5, .08 + open * 1.2 - open * open * 2.5, open * open * -1.5); g.rotation.z = -s * open * 1.7; }); flame.material.opacity = burn; flame.scale.set(1.4 * burn + .01, (3 + Math.sin(t * 40) * .2) * burn + .01, 1); } };
}
// One small emblem per project. The shape only tells them apart, it has no other meaning.
const SHAPES = [() => new THREE.IcosahedronGeometry(.42, 0), () => new THREE.TorusGeometry(.32, .13, 10, 28), () => new THREE.OctahedronGeometry(.46, 0), () => new THREE.BoxGeometry(.56, .56, .56), () => new THREE.TorusKnotGeometry(.27, .09, 60, 8), () => new THREE.ConeGeometry(.38, .74, 5), () => new THREE.CylinderGeometry(.36, .36, .5, 6), () => new THREE.DodecahedronGeometry(.42, 0)];

export function buildOrbiter(themed, { name = 'MUKESH S.', stations = [] } = {}) {
  const root = new THREE.Group(), sat = buildSatellite(themed, name.toUpperCase()), stage = buildStage(themed), calls = new THREE.Group(); root.add(stage.root, sat.root, calls);
  const beamM = new THREE.MeshBasicMaterial({ transparent: true, opacity: .6, depthWrite: false }), pulseM = new THREE.MeshBasicMaterial(), ringM = new THREE.MeshBasicMaterial({ transparent: true, opacity: .8 }); themed.mat(beamM, 'cyan'); themed.mat(pulseM, 'cyan'); themed.mat(ringM, 'cyan');
  const tints = ['cyan', 'violet', 'blue'], beamG = new THREE.CylinderGeometry(.022, .022, 1, 6).translate(0, .5, 0), up = V(0, 1, 0), nodes = stations.slice(0, 8).map((text, i) => {
    const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ roughness: .25, metalness: .3, clearcoat: 1, flatShading: true }); themed.mat(m, tints[i % 3]); themed.on((p, d) => { m.emissive.set(p[tints[i % 3]]); m.emissiveIntensity = d ? .35 : .08; }); const shape = new THREE.Mesh(SHAPES[i](), m), ring = new THREE.Mesh(new THREE.TorusGeometry(.72, .022, 8, 56), ringM), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false, opacity: .45 })); themed.mat(glow.material, tints[i % 3]); glow.scale.setScalar(2.6); const pin = new THREE.Object3D(); pin.position.y = -1.12; g.add(shape, ring, glow, pin);
    const beam = new THREE.Mesh(beamG, beamM), pulses = [0, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 8), pulseM)); calls.add(g, beam, ...pulses); return { g, shape, ring, pin, beam, pulses, text, on: 0, to: V(), hot: 0 };
  });
  const from = V(), dir = V(), rest = V(), tmp = V(); let hot = -1;
  return {
    root, sat: sat.root, nodes, focus: i => { hot = i; },
    // d runs through the release, e through the calls to the projects, o hands over to the globe view.
    set(d, e, o, t, wide, reach) {
      const come = smooth(.2, .42, d), sep = smooth(.5, .62, d), away = smooth(.6, .85, d), out = smooth(.5, .72, d), open = smooth(.7, .9, d);
      stage.root.visible = away < 1; stage.root.position.set(lerp(-3.5, -.35, come) - away * 3, lerp(-9, -1.5, come) - away * 13, lerp(-3, 0, come) - away * 9); stage.root.rotation.set(-away * .5, t * .05 + .4, lerp(-.5, -.12, come) + away * .5); stage.set(sep, (1 - smooth(.34, .44, d)) * .9, t); stage.root.updateMatrixWorld();
      tmp.set(0, 1.05, 0).applyEuler(stage.root.rotation).add(stage.root.position); if (away > 0) tmp.set(-.2, -.45, 0); rest.set(0, Math.sin(t * .7) * .06 + (wide ? 0 : 1.3 * smooth(0, .35, e)), 0); sat.root.position.lerpVectors(tmp, rest, out); sat.root.scale.setScalar(lerp(lerp(.4, 1, out), .72, smooth(0, .35, e))); sat.root.rotation.set(lerp(0, .1, out), lerp(.4, .16 + Math.sin(t * .35) * .16, out), lerp(Math.PI / 2, 0, smooth(.54, .74, d))); sat.set(open, t);
      if (o > 0) { sat.root.position.lerp(tmp.set(wide ? 6 : 2.5, -2.5, -6), o); sat.root.scale.multiplyScalar(1 - .35 * o); }
      calls.visible = e > .02 && o < .98; if (!calls.visible) return; from.copy(sat.root.position); const n = nodes.length;
      nodes.forEach((k, i) => { const a = Math.PI / 2 + Math.PI / n + i * Math.PI * 2 / n, grow = smooth(.12 + i * .06, .3 + i * .06, e) * (1 - o); k.to.set(Math.cos(a) * (wide ? reach : 3.6), Math.sin(a) * (wide ? 4.7 : 3.9) + (wide ? .2 : 1.3), Math.sin(i * 2.3) * 1.4); k.on = smooth(.75, 1, grow); k.hot = lerp(k.hot, hot === i ? 1 : 0, .15);
        k.g.position.copy(k.to); k.g.scale.setScalar(Math.max(.001, k.on * (1 + k.hot * .35))); k.shape.rotation.set(t * .5 + i, t * .7, 0); k.ring.rotation.set(1.2 + Math.sin(t * .6 + i) * .3, t * .4 + i, 0); dir.copy(k.to).sub(from); const len = dir.length(); dir.normalize(); k.beam.visible = grow > .01; k.beam.position.copy(from); k.beam.quaternion.setFromUnitVectors(up, dir); k.beam.scale.set(1 + k.hot * 2, Math.max(.001, len * grow), 1 + k.hot * 2);
        k.pulses.forEach((b, j) => { const u = (t * .35 + i * .17 + j * .5) % 1; b.visible = k.on > .5; b.position.copy(from).addScaledVector(dir, len * u); b.scale.setScalar(Math.sin(u * Math.PI) * (1 + k.hot)); }); });
    },
  };
}
