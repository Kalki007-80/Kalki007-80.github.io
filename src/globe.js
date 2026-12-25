// Orbital scene: the original three-orbit globe, rebuilt in WebGL with a dotted land map.
import * as THREE from 'three';
import { LAND, LAND_COUNT } from './land.js';
import { canvasTexture, tube } from './kit.js';

const ll = (lat, lon, r) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)); };
const NODES = [[11.0, 77.0], [51.5, -.1], [1.35, 103.8], [35.7, 139.7], [-33.9, 18.4], [37.8, -122.4], [-23.5, -46.6], [25.2, 55.3]];

function satellite(themed) {
  const g = new THREE.Group(), panel = canvasTexture(256, 96, (c, w, h) => { c.fillStyle = '#16306e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7fb0ff'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * w / 8, 0); c.lineTo(i * w / 8, h); c.stroke(); } for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(0, i * h / 3); c.lineTo(w, i * h / 3); c.stroke(); } });
  const M = o => new THREE.MeshStandardMaterial(o), add = (geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); g.add(k); return k; };
  add(new THREE.BoxGeometry(.5, .6, .5), M({ color: '#d9ad55', metalness: .75, roughness: .35 })); add(new THREE.BoxGeometry(.52, .12, .52), M({ color: '#eef3fb', roughness: .4 }), 0, .3);
  const pm = M({ map: panel, metalness: .4, roughness: .3, side: THREE.DoubleSide }); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(1.5, .56, .03), pm, s * 1.15); add(new THREE.CylinderGeometry(.03, .03, .3, 8), M({ color: '#9aa8be', metalness: .8 }), s * .32).rotation.z = Math.PI / 2; }
  const dish = add(new THREE.SphereGeometry(.28, 24, 12, 0, 6.3, 0, 1.1), M({ color: '#f2f6fc', side: THREE.DoubleSide, roughness: .4 }), 0, -.62); dish.rotation.x = 0;
  const beacon = new THREE.MeshBasicMaterial(); themed.mat(beacon, 'cyan'); add(new THREE.SphereGeometry(.05, 10, 8), beacon, 0, .44); return g;
}

export function buildGlobe(themed, R = 10) {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const core = new THREE.ShaderMaterial({ uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vN,vV; void main(){ vN=normalize(normalMatrix*normal); vec4 v=modelViewMatrix*vec4(position,1.); vV=normalize(-v.xyz); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform vec3 uA,uB; varying vec3 vN,vV; void main(){ float f=pow(1.-max(0.,dot(vN,vV)),2.2); float l=.5+.5*dot(vN,normalize(vec3(-.5,.7,.6))); vec3 c=mix(uA,uB,f*.85); c=mix(c,uB,(1.-l)*.45); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
  themed.mat(core, 'globe', 'uA'); themed.mat(core, 'globeEdge', 'uB'); root.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), core));
  const air = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { uC: { value: new THREE.Color() }, uK: { value: .8 } },
    vertexShader: 'varying vec3 vN,vV; void main(){ vN=normalize(normalMatrix*normal); vec4 v=modelViewMatrix*vec4(position,1.); vV=normalize(-v.xyz); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec3 vN,vV; void main(){ float d=max(0.,-dot(vN,vV)); gl_FragColor=vec4(uC,pow(smoothstep(0.,.62,d),2.4)*uK);\n#include <colorspace_fragment>\n}' });
  themed.mat(air, 'globeEdge', 'uC'); themed.on((p, d) => air.uniforms.uK.value = d ? .75 : .55); root.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.17, 64, 48), air));
  // Land dots.
  let i = 0; const pos = []; for (const d of LAND.split(' ')) { i += parseInt(d, 36); const y = 1 - 2 * (i + .5) / LAND_COUNT; pos.push(ll(Math.asin(y) * 180 / Math.PI, ((i * 137.50776405) % 360 + 360) % 360 - 180, R * 1.004)); }
  const dm = new THREE.MeshBasicMaterial(); themed.mat(dm, 'land'); const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.095, 6), dm, pos.length), o = new THREE.Object3D(); pos.forEach((p, k) => { o.position.copy(p); o.lookAt(p.clone().multiplyScalar(2)); o.updateMatrix(); dots.setMatrixAt(k, o.matrix); }); spin.add(dots);
  // Graticule.
  const gl = []; for (let a = -60; a <= 60; a += 30) for (let b = 0; b < 360; b += 4) gl.push(ll(a, b, R * 1.002), ll(a, b + 4, R * 1.002)); for (let b = 0; b < 360; b += 30) for (let a = -88; a < 88; a += 4) gl.push(ll(a, b, R * 1.002), ll(a + 4, b, R * 1.002));
  const gm = new THREE.LineBasicMaterial({ transparent: true, opacity: .28 }); themed.mat(gm, 'line'); spin.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gl), gm));
  // Signal arcs between ground nodes. Illustrative.
  const pulses = [], pm = new THREE.MeshBasicMaterial(); themed.mat(pm, 'violet'); const am = new THREE.MeshBasicMaterial({ transparent: true, opacity: .75 }); themed.mat(am, 'cyan'); const nm = new THREE.MeshBasicMaterial(); themed.mat(nm, 'violet');
  for (const [k, n] of NODES.entries()) { const p = ll(n[0], n[1], R * 1.01), m = new THREE.Mesh(new THREE.SphereGeometry(k ? .13 : .2, 16, 12), nm); m.position.copy(p); spin.add(m); if (!k) continue; const q = ll(...NODES[0], R * 1.01), mid = p.clone().add(q).normalize().multiplyScalar(R * (1.06 + p.distanceTo(q) / R * .24)); const c = new THREE.QuadraticBezierCurve3(p, mid, q); spin.add(tube(c, .028, am, 56)); const d = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), pm); spin.add(d); pulses.push([c, d, k * .13]); }
  const home = new THREE.Object3D(); home.position.copy(ll(...NODES[0], R * 1.03)); spin.add(home);
  // The original three orbits: radius, tilt, turn.
  const rings = [[1.45, .47, .1, 'cyan'], [1.68, -.54, 1.7, 'violet'], [1.86, 1.03, .2, 'blue']].map(([r, tilt, turn, key], k) => { const g = new THREE.Group(); g.rotation.set(tilt, turn, 0, 'YXZ'); const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: k === 2 ? .35 : .7 }); themed.mat(m, key); const t = new THREE.Mesh(new THREE.TorusGeometry(r * R * .92, .03, 8, 220), m); t.rotation.x = Math.PI / 2; g.add(t); const s = satellite(themed); s.scale.setScalar(1.05); g.add(s); root.add(g); return { g, s, r: r * R * .92, sp: .16 - k * .025, ph: k * 2.2 + .5 }; });
  return { root, spin, home, sats: rings.map(r => r.s), tick: t => { rings.forEach(({ s, r, sp, ph }) => { const a = t * sp + ph; s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); s.rotation.set(.3, -a, 0); }); pulses.forEach(([c, d, ph]) => c.getPoint((t * .16 + ph) % 1, d.position)); } };
}
