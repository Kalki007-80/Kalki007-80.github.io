// The imagined part of the story: an upper stage opens, releases a satellite, and the satellite calls every project.
// Everything is a pure function of scroll progress, so moving back and forth always looks right.
import * as THREE from 'three';
import { lerp, smooth, softDot } from './kit.js';
import { skin } from './rocket.js';
import { buildSatellite } from './satellite.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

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
      tmp.set(0, 1.05, 0).applyEuler(stage.root.rotation).add(stage.root.position); if (away > 0) tmp.set(-.2, -.45, 0); rest.set(0, Math.sin(t * .7) * .06 + (wide ? 0 : 1.3 * smooth(0, .35, e)), 0); sat.root.position.lerpVectors(tmp, rest, out); sat.root.scale.setScalar(lerp(lerp(.4, .94, out), .72, smooth(0, .35, e))); sat.root.rotation.set(lerp(0, .24, out), lerp(.4, -.66 + Math.sin(t * .35) * .1, out), lerp(Math.PI / 2, -.06, smooth(.54, .74, d))); sat.set(open, t);
      if (o > 0) { sat.root.position.lerp(tmp.set(wide ? 6 : 2.5, -2.5, -6), o); sat.root.scale.multiplyScalar(1 - .35 * o); }
      calls.visible = e > .02 && o < .98; if (!calls.visible) return; from.copy(sat.root.position); const n = nodes.length;
      nodes.forEach((k, i) => { const a = Math.PI / 2 + Math.PI / n + i * Math.PI * 2 / n, grow = smooth(.12 + i * .06, .3 + i * .06, e) * (1 - o); k.to.set(Math.cos(a) * (wide ? reach : 3.6), Math.sin(a) * (wide ? 4.7 : 3.9) + (wide ? .2 : 1.3), Math.sin(i * 2.3) * 1.4); k.on = smooth(.75, 1, grow); k.hot = lerp(k.hot, hot === i ? 1 : 0, .15);
        k.g.position.copy(k.to); k.g.scale.setScalar(Math.max(.001, k.on * (1 + k.hot * .35))); k.shape.rotation.set(t * .5 + i, t * .7, 0); k.ring.rotation.set(1.2 + Math.sin(t * .6 + i) * .3, t * .4 + i, 0); dir.copy(k.to).sub(from); const len = dir.length(); dir.normalize(); k.beam.visible = grow > .01; k.beam.position.copy(from); k.beam.quaternion.setFromUnitVectors(up, dir); k.beam.scale.set(1 + k.hot * 2, Math.max(.001, len * grow), 1 + k.hot * 2);
        k.pulses.forEach((b, j) => { const u = (t * .35 + i * .17 + j * .5) % 1; b.visible = k.on > .5; b.position.copy(from).addScaledVector(dir, len * u); b.scale.setScalar(Math.sin(u * Math.PI) * (1 + k.hot)); }); });
    },
  };
}
