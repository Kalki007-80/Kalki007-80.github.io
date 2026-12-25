// Shared helpers: palettes, soft sprites, glowing lines, the ground grid.
import * as THREE from 'three';

export const PALETTE = {
  light: { ink: '#0b1b33', line: '#3f6fc4', cyan: '#0a93b5', blue: '#2563eb', violet: '#7c4dea', amber: '#c26a00', grid: '#5d86cf', star: '#7b9ad6', glass: '#cfe3fb', globe: '#eaf3ff', globeEdge: '#8fb4f2', land: '#2f62c9', smoke: '#ffffff', shade: '#a9bfe2', cloud: '#ffffff', metal: '#8b9bb4' },
  dark: { ink: '#e8f1ff', line: '#5fa8ff', cyan: '#3fe0f0', blue: '#4c8dff', violet: '#a58bff', amber: '#ffb347', grid: '#3a74c9', star: '#cfe0ff', glass: '#12305c', globe: '#081634', globeEdge: '#3f8cff', land: '#59d6f2', smoke: '#7f93b8', shade: '#1c2b4a', cloud: '#22386a', metal: '#5b6b86' },
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const track = (keys, t) => { // keys: [[time, value], ...]
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
  return keys[keys.length - 1][1];
};
export const rand = seed => { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let soft;
export const softDot = () => soft ||= canvasTexture(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(.6, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});

// Themeable registry: anything added here is recoloured when the theme changes.
export class Themed {
  constructor() { this.items = []; }
  mat(m, key, prop = 'color') { this.items.push(p => (m[prop]?.isColor ? m[prop] : m.uniforms[prop].value).set(p[key])); return m; }
  on(fn) { this.items.push(fn); }
  apply(name) { this.items.forEach(f => f(PALETTE[name], name === 'dark')); }
}

export function gridMaterial(themed, { radius = 60, cell = 2, rings = 6 } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() }, uR: { value: radius }, uCell: { value: cell }, uRing: { value: rings }, uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 vP; uniform vec3 uColor,uAccent; uniform float uR,uCell,uRing,uTime,uAlpha;
      float ln(float v,float w){ float d=abs(fract(v-.5)-.5)/fwidth(v); return 1.-smoothstep(w-.5,w+.5,d); }
      void main(){ float r=length(vP); vec2 g=vP/uCell; float a=max(ln(g.x,.6),ln(g.y,.6))*.34; a=max(a,ln(r/uRing,.9)*.6);
        float sweep=smoothstep(.06,0.,abs(fract(uTime*.09)-r/uR)); vec3 c=mix(uColor,uAccent,sweep);
        a=(a+a*sweep*1.6)*pow(max(0.,1.-r/uR),1.35); gl_FragColor=vec4(c,a*uAlpha);
        #include <colorspace_fragment>
      }`,
  });
  themed.mat(m, 'grid', 'uColor'); themed.mat(m, 'cyan', 'uAccent');
  return m;
}
export function ground(themed, opts) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(opts.radius, 72), gridMaterial(themed, opts)); mesh.rotation.x = -Math.PI / 2; return mesh;
}
export function stars(themed, count, spread, seed = 7) {
  const r = rand(seed), pos = new Float32Array(count * 3), size = new Float32Array(count);
  for (let i = 0; i < count; i++) { const u = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - u * u), d = spread * (.55 + r() * .45); pos.set([s * Math.cos(a) * d, u * d, s * Math.sin(a) * d], i * 3); size[i] = .6 + r() * r() * 2.6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uPx: { value: 1 } },
    vertexShader: 'attribute float size; uniform float uPx; varying float vS; void main(){ vS=size; vec4 v=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uPx*1.5; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uAlpha; varying float vS; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uColor,smoothstep(.5,.1,d)*uAlpha*(.35+vS*.2));\n#include <colorspace_fragment>\n}' });
  themed.mat(m, 'star', 'uColor'); const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
export function tube(curve, r, mat, seg = 80) { return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat); }
