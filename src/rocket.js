// An illustrative model rocket. It is not a CAD copy of the Team VIYUG airframe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, clamp, rand, smooth, softDot } from './kit.js';

const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const flat = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const merge = list => mergeGeometries(list.map(flat));
const R = .44;

export function skin() {
  return canvasTexture(1024, 2048, (g, w, h) => {
    g.fillStyle = '#f5f8fd'; g.fillRect(0, 0, w, h);
    const band = (y0, y1, c) => { g.fillStyle = c; g.fillRect(0, h * y0, w, h * (y1 - y0)); };
    band(.0, .045, '#0d2350'); band(.07, .16, '#1d57e0'); band(.165, .172, '#1d57e0'); band(.74, .765, '#0d2350'); band(.775, .86, '#6d43e6'); band(.955, 1, '#0d2350');
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#0d2350' : '#f5f8fd'; g.fillRect(i * w / 8, h * .86, w / 8 + 1, h * .035); }
    g.strokeStyle = 'rgba(30,55,105,.25)'; g.lineWidth = 2;
    for (const y of [.2, .335, .47, .6, .73, .92]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4 + 24, h * .2); g.lineTo(i * w / 4 + 24, h * .73); g.stroke(); }
    g.fillStyle = 'rgba(30,55,105,.4)'; for (const y of [.205, .33, .34, .465, .475, .595, .605, .725]) for (let x = 12; x < w; x += 40) { g.beginPath(); g.arc(x, h * y, 2.4, 0, 7); g.fill(); }
    g.fillStyle = '#0d2350'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 26px Archivo, Arial'; for (const x of [.15, .65]) { g.fillText('TELEMETRY', w * x, h * .27); g.fillText('433 MHz', w * x, h * .286); }
  });
}
const profile = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64);
export const noseGeometry = (y0, len = 1.55) => { const p = []; for (let i = 0; i <= 28; i++) { const t = i / 28; p.push([R * Math.pow(Math.max(0, 1 - Math.pow(t, 1.75)), .82) + (i === 28 ? 0 : .004), y0 + t * len]); } return profile(p); };
function fin() {
  const s = new THREE.Shape(); s.moveTo(0, .34); s.lineTo(.78, -.12); s.lineTo(.78, .5); s.lineTo(0, 1.62); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2 }); g.translate(R - .03, 0, -.0175); return g;
}

export function buildRocket(themed) {
  const root = new THREE.Group(), u = { uCut: { value: 99 }, uGlow: { value: new THREE.Color('#ffb347') }, uDir: { value: 1 } };
  // Solid parts are hidden above uCut, so the body can build up from, or dissolve into, its wireframe.
  const cut = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; uniform float uCut; uniform vec3 uGlow;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vH > uCut) discard;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uGlow, smoothstep(.22, 0., uCut - vH));'); }; return m; };
  const std = o => cut(new THREE.MeshPhysicalMaterial({ roughness: .34, metalness: .05, clearcoat: .55, clearcoatRoughness: .25, side: THREE.DoubleSide, ...o }));
  const body = new THREE.CylinderGeometry(R, R, 4.75, 64, 1, true); body.translate(0, .42 + 2.375, 0);
  const add = (g, m) => { const x = new THREE.Mesh(g, m); root.add(x); return x; };
  add(flat(body), std({ map: skin() }));
  add(merge([noseGeometry(5.17)]), std({ color: '#1d57e0' }));
  const blue = [], dark = [], steel = [];
  for (let i = 0; i < 4; i++) { const f = fin(); f.rotateY(i * Math.PI / 2 + .25); blue.push(f); }
  add(merge(blue), std({ color: '#2a63ea' }));
  dark.push(profile([[.33, .12], [R, .42]]), at(new THREE.CylinderGeometry(R + .012, R + .012, .05, 64, 1, true), 0, 5.17, 0), at(new THREE.CylinderGeometry(R + .012, R + .012, .05, 64, 1, true), 0, .44, 0));
  steel.push(profile([[.13, .16], [.12, .06], [.2, -.16], [.215, -.16], [.215, .06], [.33, .12]]));
  for (const y of [1.0, 3.9]) dark.push(at(new THREE.BoxGeometry(.09, .2, .1), -R - .03, y, 0));
  for (let i = 0; i < 3; i++) dark.push(at(new THREE.CylinderGeometry(.03, .03, .02, 12), Math.cos(i * 2.1 + 1.2) * R, 4.75, Math.sin(i * 2.1 + 1.2) * R, 0, 0, Math.PI / 2));
  add(merge(dark), std({ color: '#10244c', roughness: .5 }));
  add(merge(steel), std({ color: '#77849c', metalness: .9, roughness: .32, clearcoat: 0 }));
  const tip = at(new THREE.CylinderGeometry(.008, .014, .34, 8), 0, 6.85, 0); add(flat(tip), std({ color: '#aeb9cc', metalness: .9 }));

  // Wireframe twin.
  const low = [new THREE.CylinderGeometry(R, R, 4.75, 20, 14, true).translate(0, 2.795, 0), new THREE.ConeGeometry(R, 1.5, 20, 1, true).scale(1, .01, 1).translate(0, 5.17, 0)];
  const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push([R * Math.pow(Math.max(0, 1 - Math.pow(t, 1.75)), .82), 5.17 + t * 1.55]); }
  low.push(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 20)); low.push(new THREE.LatheGeometry([[.2, -.16], [.12, .06], [.33, .12], [R, .42]].map(p => new THREE.Vector2(...p)), 20));
  const edges = low.map(g => new THREE.EdgesGeometry(g, 1)); blue.forEach(f => edges.push(new THREE.EdgesGeometry(f, 30)));
  const total = edges.reduce((n, e) => n + e.attributes.position.count, 0), wp = new Float32Array(total * 3); let o = 0; for (const e of edges) { wp.set(e.attributes.position.array, o); o += e.attributes.position.array.length; }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
  const wire = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, uColor: { value: new THREE.Color() }, uTime: { value: 0 } },
    vertexShader: 'varying float vH; void main(){ vH=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vH; uniform float uCut,uTime; uniform vec3 uColor; void main(){ if(vH<uCut-.05) discard; float s=.62+.38*sin(vH*9.-uTime*5.); gl_FragColor=vec4(uColor,.85*s);\n#include <colorspace_fragment>\n}' });
  themed.mat(wire, 'line', 'uColor'); themed.on(p => u.uGlow.value.set(p.cyan));
  const wires = new THREE.LineSegments(wg, wire); root.add(wires);

  // Motor flame.
  const flame = new THREE.Group(); root.add(flame);
  const flameMat = (a, b, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uPow: { value: 0 }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uO: { value: o } },
    vertexShader: 'uniform float uTime,uPow; varying float vT; varying vec3 vN,vV; void main(){ vT=uv.y; vec3 p=position; float w=(1.-uv.y); p.xz*=1.+.16*sin(uTime*38.+uv.y*17.)*w; p.y*=uPow*(.92+.08*sin(uTime*51.)); vec4 v=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-v.xyz); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform vec3 uA,uB; uniform float uO,uPow; varying float vT; varying vec3 vN,vV; void main(){ float f=pow(abs(dot(vN,vV)),1.3); float a=smoothstep(0.,.55,vT)*f*uO*min(1.,uPow*8.); gl_FragColor=vec4(mix(uB,uA,smoothstep(.25,1.,vT)),a);\n#include <colorspace_fragment>\n}' });
  const cone = (r, len, m) => { const p = []; for (let i = 0; i <= 20; i++) { const t = i / 20; p.push(new THREE.Vector2(Math.max(.001, r * Math.pow(t, .55) * (1 + .5 * Math.sin(t * 3.1))), -len * (1 - t))); } const x = new THREE.Mesh(new THREE.LatheGeometry(p, 24), m); /* lathe uv.y follows t */ x.position.y = -.12; x.frustumCulled = false; flame.add(x); return m; };
  const fm = [cone(.24, 3.1, flameMat('#ffc04d', '#ff5a1f', .85)), cone(.13, 1.8, flameMat('#ffffff', '#ffd98a', 1))];
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: '#ffb861', transparent: true, depthWrite: false, opacity: 0 })); halo.scale.setScalar(3.4); halo.position.y = -.7; flame.add(halo);

  return { root, setCut: v => { u.uCut.value = v; wires.visible = v < 7; }, setBurn: (v, dark, reach = 1) => { flame.visible = v > .01; fm.forEach(m => m.uniforms.uPow.value = v * reach); halo.material.opacity = v * (dark ? .55 : .4); }, tick: t => { wire.uniforms.uTime.value = t; fm.forEach(m => m.uniforms.uTime.value = t); } };
}

export function buildPad(themed) {
  const pad = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .55 }); themed.mat(steel, 'metal');
  const deck = new THREE.MeshStandardMaterial({ roughness: .75, metalness: .2 }); themed.on((p, d) => deck.color.set(d ? '#2b3c60' : '#aebfdc'));
  const beams = [], beam = (a, b, r = .035) => { const v = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, v.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(.5).toArray()); beams.push(g); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cx = -1.55, h = .42, top = 8.6;
  const C = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (const [x, z] of C) beam(V(cx + x, .5, z), V(cx + x, top, z), .05);
  for (let i = 0; i < 10; i++) { const y = .5 + i * .81; for (let k = 0; k < 4; k++) { const [a, b] = [C[k], C[(k + 1) % 4]]; beam(V(cx + a[0], y, a[1]), V(cx + b[0], y, b[1]), .028); beam(V(cx + a[0], y, a[1]), V(cx + b[0], y + .81, b[1]), .02); beam(V(cx + b[0], y, b[1]), V(cx + a[0], y + .81, a[1]), .02); } }
  for (let k = 0; k < 4; k++) beam(V(cx + C[k][0], top, C[k][1]), V(cx + C[(k + 1) % 4][0], top, C[(k + 1) % 4][1]), .03);
  beam(V(cx, top, 0), V(cx, top + 1.3, 0), .02);
  beam(V(-.62, .5, 0), V(-.62, 7.6, 0), .045); // launch rail
  for (const y of [1.5, 3.9, 6.3]) beam(V(cx + h, y, 0), V(-.62, y, 0), .03);
  pad.add(new THREE.Mesh(merge(beams), steel));
  const blocks = [];
  const plate = (r1, r2, hh, y) => { const g = new THREE.CylinderGeometry(r1, r2, hh, 8); g.rotateY(Math.PI / 8); g.translate(-.5, y, 0); blocks.push(g); };
  plate(2.5, 2.62, .16, .42); plate(2.62, 2.9, .14, .1);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; blocks.push(at(new THREE.CylinderGeometry(.07, .1, .3, 8), -.5 + Math.cos(a) * 2.25, .22, Math.sin(a) * 2.25)); }
  blocks.push(at(new THREE.CylinderGeometry(.5, .72, .16, 24), 0, .57, 0), at(new THREE.BoxGeometry(.7, .5, .5), 1.15, .74, .9), at(new THREE.BoxGeometry(.4, .34, .4), 1.1, .66, -1));
  pad.add(new THREE.Mesh(merge(blocks), deck));
  // Hold arms swing away at lift-off.
  const arms = []; for (const y of [2.6, 5.1]) { const g = new THREE.Group(); g.position.set(cx + h, y, -.3); const m = new THREE.Mesh(merge([at(new THREE.BoxGeometry(.78, .07, .07), .39, 0, 0), at(new THREE.BoxGeometry(.78, .03, .03), .39, .16, 0), at(new THREE.BoxGeometry(.05, .22, .3), .76, .06, .06)]), steel); g.add(m); pad.add(g); arms.push(g); }
  const lamp = new THREE.MeshBasicMaterial(); themed.mat(lamp, 'cyan'); const lamps = [];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; lamps.push(at(new THREE.SphereGeometry(.045, 10, 8), -.5 + Math.cos(a) * 2.36, .53, Math.sin(a) * 2.36)); } lamps.push(at(new THREE.SphereGeometry(.06, 10, 8), cx, top + 1.3, 0));
  pad.add(new THREE.Mesh(merge(lamps), lamp));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: softDot(), color: '#0a1c40', transparent: true, opacity: .34, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.set(-.5, .015, 0); pad.add(shadow);
  return { pad, setArms: v => arms.forEach((a, i) => a.rotation.y = v * (1.5 + i * .1)) };
}

// Smoke is a pure function of flight progress, so scrubbing back always looks right.
export function buildSmoke(themed) {
  const N = 150, r = rand(31), g = new THREE.BufferGeometry(), seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) seed[i] = r();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uL: { value: 0 }, uTime: { value: 0 }, uY: { value: 0 }, uH: { value: 900 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uMap: { value: softDot() } },
    vertexShader: `attribute vec4 seed; uniform float uL,uTime,uY,uH; varying float vA,vS; void main(){ vec3 p; float size;
      if(seed.x<.6){ float a=seed.y*6.283, age=clamp(uL*7.-seed.w*1.1,0.,1.); float d=.5+age*(2.2+seed.z*6.5); p=vec3(cos(a)*d,.35+age*(.3+seed.w*1.7)*(.6+seed.z),sin(a)*d*.8); size=1.1+age*3.4; vA=smoothstep(0.,.08,age)*(1.-smoothstep(.3,.6,uL)); }
      else { float k=(seed.x-.6)/.4; float h=.4+k*26.; float gone=clamp((uY-h)/14.,0.,1.); p=vec3((seed.y-.5)*(.25+gone*1.6),h,(seed.z-.5)*(.25+gone*1.6)); size=.7+gone*2.2; vA=step(h,uY-1.6)*(1.-gone)*.8; }
      p.x+=sin(uTime*.35+seed.y*9.)*.12; vS=seed.w; vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=min(420.,size*uH/-v.z); gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'uniform vec3 uA,uB; uniform sampler2D uMap; varying float vA,vS; void main(){ float d=texture2D(uMap,gl_PointCoord).a; vec3 c=mix(uB,uA,clamp(.25+vS*.5+(.5-gl_PointCoord.y)*.9,0.,1.)); gl_FragColor=vec4(c,d*vA*.8);\n#include <colorspace_fragment>\n}' });
  themed.mat(m, 'smoke', 'uA'); themed.mat(m, 'shade', 'uB');
  const p = new THREE.Points(g, m); p.frustumCulled = false;
  return { points: p, set: (l, y, t, h) => { m.uniforms.uL.value = l; m.uniforms.uY.value = y; m.uniforms.uTime.value = t; m.uniforms.uH.value = h; p.visible = l > 0; } };
}
export function buildClouds(themed) {
  const g = new THREE.Group(), r = rand(5); for (let i = 0; i < 26; i++) { const m = new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false, opacity: .34 + r() * .3 }); themed.mat(m, 'cloud'); const s = new THREE.Sprite(m), k = 5 + r() * 10; s.scale.set(k * 2.4, k * .55, 1); const side = i % 2 ? 1 : -1; s.position.set(side * (4 + r() * 13), 12 + i * 1.9, -4 - r() * 14); g.add(s); } return g;
}

// Cutaway used on the Team VIYUG page: each electronic part can be picked out.
export function buildCutaway(themed) {
  const root = new THREE.Group(), parts = {}; const phys = o => new THREE.MeshPhysicalMaterial({ roughness: .35, clearcoat: .5, side: THREE.DoubleSide, ...o });
  const board = (w, h, c, chips) => { const g = new THREE.Group(), pcb = new THREE.Mesh(new THREE.BoxGeometry(w, h, .035), phys({ color: c, roughness: .55 })); g.add(pcb);
    for (const [x, y, cw, ch, cc] of chips) { const m = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, .05), phys({ color: cc, roughness: .4, metalness: cc === '#c9d1de' ? .8 : .1 })); m.position.set(x, y, .04); g.add(m); }
    const pin = []; for (const s of [-1, 1]) for (let i = 0; i < Math.floor(h / .055); i++) pin.push(at(new THREE.BoxGeometry(.018, .018, .06), s * (w / 2 - .025), -h / 2 + .04 + i * .055, .02)); g.add(new THREE.Mesh(merge(pin), phys({ color: '#e3b94f', metalness: .85 }))); return g; };
  const place = (id, g, y, x = 0, z = .1) => { g.position.set(x, y, z); g.userData.home = g.position.clone(); parts[id] = g; root.add(g); return g; };
  const nose = new THREE.Group(); nose.add(new THREE.Mesh(noseGeometry(0), phys({ color: '#1d57e0' }))); place('nose', nose, 3.05, 0, 0);
  const sled = new THREE.Mesh(new THREE.BoxGeometry(.6, 3.9, .04), phys({ color: '#d9c39a', roughness: .8 })); sled.position.set(0, .85, .02); root.add(sled);
  const rods = []; for (const x of [-.34, .34]) rods.push(at(new THREE.CylinderGeometry(.02, .02, 4.4, 10), x, .85, 0)); for (const y of [-1.3, 3]) rods.push(at(new THREE.CylinderGeometry(.42, .42, .06, 40), 0, y, 0)); root.add(new THREE.Mesh(merge(rods), phys({ color: '#aab6ca', metalness: .85 })));
  const lora = board(.42, .42, '#1c4fae', [[0, .02, .24, .24, '#c9d1de']]); const ant = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .7, 8), phys({ color: '#d8a23a', metalness: .9 })); ant.position.set(.16, .52, .02); lora.add(ant); place('lora', lora, 1.95);
  place('esp32', board(.46, .92, '#16202f', [[0, .2, .3, .38, '#c9d1de'], [0, -.18, .12, .12, '#0a0d14'], [0, -.42, .14, .09, '#c9d1de']]), .98);
  place('bmp280', board(.24, .22, '#7c3fd0', [[0, 0, .08, .08, '#c9d1de']]), .22, -.15); place('adxl345', board(.24, .22, '#1455c4', [[0, 0, .09, .09, '#0a0d14']]), .22, .15);
  place('sd', board(.36, .4, '#1a5fa8', [[0, -.04, .26, .26, '#c9d1de']]), -.24);
  const servo = new THREE.Group(); servo.add(new THREE.Mesh(new THREE.BoxGeometry(.42, .34, .2), phys({ color: '#2a5fe0' }))); const horn = new THREE.Mesh(new THREE.BoxGeometry(.34, .07, .04), phys({ color: '#ffffff' })); horn.position.set(.06, .06, .15); servo.add(horn); place('servo', servo, -.78, 0, .14);
  const tubeMat = phys({ color: '#ffffff', transparent: true, opacity: .16, roughness: .1, depthWrite: false }); const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 4.35, 64, 1, true), tubeMat); shell.position.y = .85; root.add(shell); themed.on((p, d) => { tubeMat.color.set(d ? '#7fb4ff' : '#9dbdf0'); tubeMat.opacity = d ? .14 : .2; });
  const low = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.1, 64, 1, true), phys({ color: '#f5f8fd' })); low.position.y = -1.9; root.add(low);
  const fins = []; for (let i = 0; i < 4; i++) { const f = fin(); f.translate(0, -2.75, 0); f.rotateY(i * Math.PI / 2 + Math.PI / 4); fins.push(f); } root.add(new THREE.Mesh(merge(fins), phys({ color: '#2a63ea' })));
  root.add(new THREE.Mesh(profile([[.13, -2.65], [.2, -2.8], [.33, -2.62], [R, -2.44]]), phys({ color: '#77849c', metalness: .8 })));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.5, .012, 10, 64), new THREE.MeshBasicMaterial()); themed.mat(halo.material, 'cyan'); root.add(halo);
  let sel = null; return { root, parts, select: id => { sel = parts[id] ? id : null; halo.visible = !!sel; }, tick: k => { for (const [id, g] of Object.entries(parts)) { const on = id === sel, h = g.userData.home; const tz = h.z + (on && id !== 'nose' ? .75 : 0), ty = h.y + (on && id === 'nose' ? .55 : 0); g.position.z += (tz - g.position.z) * k; g.position.y += (ty - g.position.y) * k; const s = on && id !== 'nose' ? 1.35 : 1; g.scale.x += (s - g.scale.x) * k; g.scale.y = g.scale.z = g.scale.x; } if (sel) { halo.rotation.x = Math.PI / 2; halo.position.y += (parts[sel].userData.home.y + (sel === 'nose' ? .1 : 0) - halo.position.y) * k; } } };
}
