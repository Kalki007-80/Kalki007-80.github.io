// The site background: code rain falling through deep space, in 3D. Plain WebGL 2, so every page loads it quickly.
// Without WebGL 2 the page keeps its flat colours. With reduced motion it is a still picture.
const root = document.documentElement, reduced = matchMedia('(prefers-reduced-motion: reduce)'), canvas = document.createElement('canvas');
canvas.id = 'backdrop'; canvas.setAttribute('aria-hidden', 'true');
const COLS = innerWidth < 760 ? 260 : 460, ROWS = 54, STARS = innerWidth < 760 ? 350 : 700, DEPTH = 64, GLYPHS = '0123456789ABCDEF<>{}[]()/\\|=+-*#$%&@!?:;^~_"\'.,xkzwvyujqrtnhbfa'.slice(0, 64);

const HEAD = '#version 300 es\nprecision highp float;\n';
const QUAD = HEAD + 'out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,0.,1.); }';
// Cloud shapes are worked out once into a small texture, then only read back.
const BAKE = HEAD + `in vec2 v; out vec4 o; float h(vec2 p,float s){ return fract(sin(dot(p,vec2(127.1,311.7))+s)*43758.5453); }
  float n(vec2 p,float s,float w){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,w),b=mod(i+1.,w); return mix(mix(h(a,s),h(vec2(b.x,a.y),s),f.x),mix(h(vec2(a.x,b.y),s),h(b,s),f.x),f.y); }
  float fbm(vec2 p,float s){ float a=.5,r=0.,w=4.; p*=4.; for(int i=0;i<6;i++){ r+=a*n(p,s,w); p*=2.; w*=2.; a*=.5; } return r; }
  void main(){ o=vec4(fbm(v,1.),fbm(v,7.),fbm(v,19.),1.); }`;
const SKY = HEAD + `in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform float uT,uDark,uShift;
  void main(){ float as=uRes.x/uRes.y; vec2 p=(v-.5)*vec2(as,1.); vec2 q=p*.42+vec2(uT*.0022,uShift*.05); vec3 a=texture(uTex,q).rgb; vec3 b=texture(uTex,q*1.9+a.xy*.22-uT*.0016).rgb;
    float c1=smoothstep(.42,.78,a.r*.62+b.g*.5), c2=smoothstep(.46,.8,a.g*.6+b.b*.5), c3=smoothstep(.5,.86,a.b*.6+b.r*.52); float glow=exp(-dot(p-vec2(.12,-.02),p-vec2(.12,-.02))*2.4);
    vec3 d=vec3(.006,.014,.036)+vec3(.012,.070,.150)*c1+vec3(.085,.035,.190)*c2*.8+vec3(.005,.150,.120)*c3*.6+vec3(.010,.060,.085)*glow; d*=1.-.35*dot(p,p);
    vec3 l=vec3(.955,.975,.998)-vec3(.105,.048,.008)*c1-vec3(.085,.105,.010)*c2-vec3(.130,.020,.050)*c3*.8+vec3(.03)*glow;
    vec3 c=mix(l,d,uDark); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.; o=vec4(c,1.); }`;
const VIEW = `uniform float uTravel,uTime,uF,uAs,uH; uniform vec2 uLook; vec4 view(vec3 p){ p.x+=uLook.x*(1.+p.z*.03); p.y+=uLook.y*(1.+p.z*.03); return vec4(p.x*uF/uAs,p.y*uF,-p.z*.99-.2,-p.z); }`;
const STAR_V = HEAD + VIEW + `in vec4 a; out float vA; void main(){ float D=${DEPTH}.*2.; float z=mod(a.z+uTravel*.5,D)-D; gl_Position=view(vec3(a.xy,z)); vA=smoothstep(-D,-D*.7,z)*(.55+.45*sin(uTime*(.6+a.w)+a.w*40.)); gl_PointSize=clamp((.10+a.w*.16)*uF*uH*.5/-z,1.5,9.); }`;
const STAR_F = HEAD + `in float vA; out vec4 o; uniform vec3 uC; uniform float uA; void main(){ float d=length(gl_PointCoord-.5); o=vec4(uC,smoothstep(.5,.05,d)*vA*uA); }`;
const RAIN_V = HEAD + VIEW + `in vec4 a; in vec3 b; out float vA,vHead,vHue; flat out float vG; uniform float uCalm,uEdge; float h(float x){ return fract(sin(x*91.345)*47453.545); }
  void main(){ float D=${DEPTH}., z=mod(a.y+uTravel,D)-D, y=17.5-b.x*.66, head=mod(uTime*a.w+a.z,${ROWS}.+26.), d=head-b.x; float tail=d<0.?0.:exp(-d*.115); float fog=smoothstep(-D,-D*.62,z)*smoothstep(-8.,-14.,z); vA=tail*fog; vHead=smoothstep(1.4,0.,abs(d-.5)); vHue=b.z;
    vG=floor(h(b.y+b.x*7.13+floor(uTime*(.25+b.z*.9)+b.y*9.))*64.); if(vA<.02){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; return; } gl_Position=view(vec3(a.x,y,z)); vA*=mix(1.-uCalm,1.,smoothstep(uEdge,uEdge+.14,abs(gl_Position.x/gl_Position.w))); gl_PointSize=.74*uF*uH*.5/-z; }`;
const RAIN_F = HEAD + `in float vA,vHead,vHue; flat in float vG; out vec4 o; uniform sampler2D uTex; uniform vec3 uC,uC2,uHot; uniform float uA;
  void main(){ vec2 g=vec2(mod(vG,8.),floor(vG/8.)); float s=texture(uTex,(g+gl_PointCoord)/8.).r; vec3 c=mix(mix(uC,uC2,step(.72,vHue)),uHot,vHead); o=vec4(c,s*vA*uA*(1.+vHead)); }`;

function start() {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const texture = (w, h, data, wrap, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mips) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  const buffers = (p, attrs) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); for (const [name, size, data] of attrs) { const l = gl.getAttribLocation(p.p, name); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); } return vao; };
  // Some characters are mirrored, which gives the rain its unfamiliar look.
  const glyphs = document.createElement('canvas'); glyphs.width = glyphs.height = 512; let atlas; const paint = () => { const c = glyphs.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#fff'; c.font = '600 50px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...GLYPHS].forEach((g, i) => { c.save(); c.translate(i % 8 * 64 + 32, (i >> 3) * 64 + 34); if (i % 3 === 1) c.scale(-1, 1); c.fillText(g, 0, 0); c.restore(); }); if (atlas) gl.deleteTexture(atlas); atlas = texture(512, 512, glyphs, gl.CLAMP_TO_EDGE, true); };
  paint();
  const bake = program(QUAD, BAKE), sky = program(QUAD, SKY), star = program(STAR_V, STAR_F), rain = program(RAIN_V, RAIN_F), empty = gl.createVertexArray();
  const cloud = texture(512, 512, null, gl.REPEAT), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cloud, 0); gl.viewport(0, 0, 512, 512); gl.useProgram(bake.p); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const R = Math.random, sa = [], ra = [], rb = [];
  for (let i = 0; i < STARS; i++) sa.push((R() - .5) * 190, (R() - .5) * 110, R() * DEPTH * 2, R());
  // Columns stand left and right of an open corridor, so the middle of the page stays calm for reading.
  for (let i = 0; i < COLS; i++) { const x = (i % 2 ? 1 : -1) * (4.2 + Math.pow(R(), .85) * 30), z = R() * DEPTH, phase = R() * 80, speed = 5 + R() * 11, seed = R() * 100, hue = R(); for (let k = 0; k < ROWS; k++) { ra.push(x, z, phase, speed); rb.push(k, seed, hue); } }
  const starV = buffers(star, [['a', 4, sa]]), rainV = buffers(rain, [['a', 4, ra], ['b', 3, rb]]);
  let W = 0, H = 0, t = 40, travel = 0, scroll = scrollY, lx = 0, ly = 0, mx = 0, my = 0, raf = 0, last = 0, playing = !reduced.matches; try { if (localStorage.getItem('mc-background') === 'off') playing = false; } catch { /* storage is blocked */ }
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * d), h = Math.round(canvas.clientHeight * d) || 1; if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; } };
  // Rain dims behind the text column. It stays brighter in the opening views, which have their own shade.
  const opening = document.getElementById('top') || document.getElementById('arena-top'), calm = () => { const most = innerWidth < 760 ? .62 : .8; if (!opening) return most; const left = opening.offsetTop + opening.offsetHeight - scrollY; return .4 + (most - .4) * Math.min(1, Math.max(0, 1.5 - left / innerHeight * 1.5)); };
  function draw() {
    fit(); const dark = root.dataset.theme === 'dark', as = W / H, set = (p, more) => { gl.useProgram(p.p); const v = { uTravel: travel, uTime: t, uF: 1.9, uAs: as, uH: H, ...more }; for (const k in v) if (p.u[k]) Array.isArray(v[k]) ? gl['uniform' + v[k].length + 'fv'](p.u[k], v[k]) : gl.uniform1f(p.u[k], v[k]); };
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, cloud); set(sky, { uRes: [W, H], uT: t, uDark: dark ? 1 : 0, uShift: scroll / 1000 }); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); set(star, { uLook: [lx * .6, ly * .6], uC: dark ? [.82, .9, 1] : [.25, .42, .82], uA: dark ? .95 : .55 }); gl.bindVertexArray(starV); gl.drawArrays(gl.POINTS, 0, STARS);
    gl.bindTexture(gl.TEXTURE_2D, atlas); set(rain, { uCalm: calm(), uEdge: Math.min(1, 1200 / innerWidth), uLook: [lx, ly], uC: dark ? [.12, .86, .56] : [.02, .5, .42], uC2: dark ? [.22, .74, .98] : [.12, .36, .84], uHot: dark ? [.86, 1, .95] : [.02, .2, .36], uA: dark ? .8 : .55 }); gl.bindVertexArray(rainV); gl.drawArrays(gl.POINTS, 0, COLS * ROWS);
  }
  // About 30 frames a second is enough here and leaves power for the main 3D scenes.
  const tick = now => { raf = 0; if (now - last > 30) { const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt; const ds = scrollY - scroll; scroll += ds * .16; travel += dt * 1.5 + ds * .16 * .012; lx += (mx - lx) * .05; ly += (my - ly) * .05; draw(); } queue(); };
  const queue = () => { if (playing && !raf && !document.hidden) raf = requestAnimationFrame(tick); }, still = () => { if (!playing) draw(); };
  const btn = document.getElementById('bgToggle'), label = () => { if (btn) { btn.hidden = false; btn.textContent = playing ? 'Pause background' : 'Play background'; btn.setAttribute('aria-pressed', String(!playing)); } }; const set = on => { playing = on; label(); if (on) queue(); else { cancelAnimationFrame(raf); raf = 0; draw(); } };
  btn?.addEventListener('click', () => { set(!playing); try { localStorage.setItem('mc-background', playing ? 'on' : 'off'); } catch { /* storage is blocked */ } }); reduced.addEventListener('change', e => set(!e.matches));
  document.addEventListener('visibilitychange', queue); document.addEventListener('themechange', draw); addEventListener('resize', still); let due = 0; addEventListener('scroll', () => { if (!playing && !due) due = requestAnimationFrame(() => { due = 0; still(); }); }, { passive: true }); if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { mx = (.5 - e.clientX / innerWidth) * 1.6; my = (e.clientY / innerHeight - .5) * 1; }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); playing = false; root.classList.remove('has-space'); canvas.remove(); });
  document.body.prepend(canvas); root.classList.add('has-space'); draw(); label(); queue(); document.fonts?.load('600 50px "JetBrains Mono"').then(() => { paint(); still(); }).catch(() => {}); return true;
}
try { start(); } catch (e) { console.warn('3D background unavailable:', e.message); canvas.remove(); root.classList.remove('has-space'); }
