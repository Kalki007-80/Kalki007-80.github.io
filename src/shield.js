// The "Real or scam?" scene: messages arrive in front of a shield. A good call lights one part of its ring.
import * as THREE from 'three';
import { canvasTexture, clamp, lerp, smooth, softDot } from './kit.js';

export function buildShield(themed, count) {
  const root = new THREE.Group(), std = o => new THREE.MeshPhysicalMaterial({ roughness: .3, metalness: .2, clearcoat: .7, ...o }), add = (g, m, p = root, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); p.add(k); return k; };
  // The shield.
  const outline = (s, w, h) => { s.moveTo(0, h); s.bezierCurveTo(w * .45, h * .86, w * .8, h * .74, w, h * .72); s.bezierCurveTo(w * 1.02, -h * .1, w * .72, -h * .72, 0, -h); s.bezierCurveTo(-w * .72, -h * .72, -w * 1.02, -h * .1, -w, h * .72); s.bezierCurveTo(-w * .8, h * .74, -w * .45, h * .86, 0, h); return s; };
  const plate = (w, h, d) => new THREE.ExtrudeGeometry(outline(new THREE.Shape(), w, h), { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4, curveSegments: 24 });
  const face = std({ color: '#1d4fd6' }), rimM = std({ color: '#dfe9fa', metalness: .7, roughness: .25 }), shield = new THREE.Group(); root.add(shield); add(plate(1.75, 2.1, .22), rimM, shield, 0, 0, -.5); add(plate(1.5, 1.82, .22), face, shield, 0, 0, -.36);
  // One ring segment per message.
  const parts = Array.from({ length: count }, (_, i) => { const m = std({ color: '#33456b' }), gap = .07, arc = Math.PI * 2 / count - gap, g = new THREE.TorusGeometry(2.85, .1, 12, 40, arc); g.rotateZ(Math.PI / 2 - (i + 1) * (Math.PI * 2 / count) + gap / 2); add(g, m, root, 0, 0, -.5); return { m, state: 0 }; });
  // The two trays: scam on the left, real on the right.
  const sign = (draw, key) => { const m = new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(128, 128, c => { c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineCap = c.lineJoin = 'round'; c.beginPath(); draw(c); c.stroke(); }) }); themed.mat(m, key); return m; };
  const trays = [[-1, 'amber', c => { c.moveTo(38, 38); c.lineTo(90, 90); c.moveTo(90, 38); c.lineTo(38, 90); }], [1, 'cyan', c => { c.moveTo(30, 66); c.lineTo(54, 90); c.lineTo(98, 40); }]].map(([side, key, draw]) => {
    const g = new THREE.Group(), body = std({ color: '#24365e' }), edge = new THREE.MeshBasicMaterial(); themed.on((p, d) => body.color.set(d ? '#1b2b52' : '#c3d3ee')); themed.mat(edge, key); g.position.set(side * 5.1, -1.35, .3); g.rotation.y = -side * .3; root.add(g);
    add(new THREE.BoxGeometry(2.3, .1, 1.3), body, g, 0, -.65); add(new THREE.BoxGeometry(2.3, 1.2, .1), body, g, 0, -.1, .65); add(new THREE.BoxGeometry(2.3, 1.5, .1), body, g, 0, .05, -.65); for (const s of [-1, 1]) add(new THREE.BoxGeometry(.1, 1.2, 1.3), body, g, s * 1.15, -.1); add(new THREE.BoxGeometry(2.34, .06, .12), edge, g, 0, .53, .65); add(new THREE.PlaneGeometry(.9, .9), sign(draw, key), g, 0, -.1, .71);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false, depthTest: false, opacity: 0 })); themed.mat(glow.material, key); glow.scale.setScalar(6); glow.position.z = .6; g.add(glow); return { g, glow };
  });
  // The message.
  const mail = new THREE.Group(), paper = std({ color: '#f7faff', metalness: 0, roughness: .5 }), fold = std({ color: '#dbe6f8', metalness: 0, roughness: .5, side: THREE.DoubleSide }), seal = std({ color: '#ffb347' }); root.add(mail); add(new THREE.BoxGeometry(2.3, 1.5, .12), paper, mail);
  const tri = (a, b, c, z) => { const s = new THREE.Shape(); s.moveTo(...a); s.lineTo(...b); s.lineTo(...c); s.closePath(); add(new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }), fold, mail, 0, 0, z); }; tri([-1.12, -.72], [1.12, -.72], [0, .1], .07); tri([-1.12, .72], [1.12, .72], [0, -.12], .11);
  add(new THREE.CylinderGeometry(.2, .2, .06, 32).rotateX(Math.PI / 2), seal, mail, 0, -.06, .16); themed.on(p => seal.color.set(p.cyan));
  const burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), transparent: true, depthWrite: false, opacity: 0 })); burst.position.z = -1; root.add(burst);
  let phase = 'gone', k = 1, side = 1, ok = true, colors, dark = false; themed.on((p, d) => { colors = p; dark = d; paint(); });
  function paint() { for (const s of parts) { s.m.color.set(s.state > 0 ? colors.cyan : s.state < 0 ? colors.amber : dark ? '#33456b' : '#b9c9e6'); s.m.emissive.set(s.state > 0 ? colors.cyan : s.state < 0 ? colors.amber : '#000'); s.m.emissiveIntensity = s.state ? dark ? .8 : .2 : 0; } }
  return {
    root, trays, arrive() { phase = 'in'; k = 0; }, reset() { parts.forEach(s => { s.state = 0; }); paint(); },
    send(i, toReal, right) { side = toReal ? 1 : -1; ok = right; phase = 'out'; k = 0; parts[i].state = right ? 1 : -1; paint(); },
    // Returns true while something is still moving.
    tick(t, dt, snap) {
      k = snap ? 1 : clamp(k + dt / (phase === 'in' ? .8 : 1)); const hover = snap ? 0 : Math.sin(t * 1.6) * .07;
      mail.visible = phase === 'in' || phase === 'out' && k < .98;
      if (phase === 'in') { const e = 1 - Math.pow(1 - k, 3); mail.position.set(0, lerp(4.6, -.05, e) + hover, lerp(-2, 1.4, e)); mail.rotation.set(lerp(1.1, -.08, e), lerp(-1.4, Math.sin(t * .8) * .14, e), 0); mail.scale.setScalar(1); }
      if (phase === 'out') { const e = smooth(0, .8, k); mail.position.set(side * 5.1 * e, -.05 + Math.sin(e * Math.PI) * 2 - 1.5 * e, lerp(1.4, .3, e)); mail.rotation.set(-e * .9, 0, -side * e * .5); mail.scale.setScalar(1 - .35 * e); }
      const hit = phase === 'out' ? smooth(.65, .85, k) * (1 - (snap ? 0 : smooth(.85, 1, k) * .6)) : 0; trays.forEach((r, i) => { r.glow.material.opacity = (i ? 1 : -1) === side ? hit * .5 : 0; });
      const w = phase === 'out' ? Math.sin(smooth(.1, .9, k) * Math.PI) : 0; burst.material.color.set(ok ? colors.cyan : colors.amber); burst.material.opacity = w * .45; burst.scale.setScalar(6 + w * 5); shield.rotation.y = Math.sin(t * .5) * .16 + (ok ? 0 : Math.sin(k * 34) * .22 * (1 - k) * (phase === 'out')); return k < 1;
    },
  };
}
