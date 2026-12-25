"use strict";
/* Theme: saved in this browser, falls back to the system setting. */
(()=>{const root=document.documentElement,btn=document.getElementById("themeToggle");
const show=()=>{const dark=root.dataset.theme==="dark";btn?.setAttribute("aria-label",dark?"Switch to light theme":"Switch to dark theme");const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=dark?"#050a18":"#f4f8fe";document.querySelectorAll("img[data-dark]").forEach(i=>{i.src=dark?i.dataset.dark:i.dataset.light;});};
btn?.addEventListener("click",()=>{root.dataset.theme=root.dataset.theme==="dark"?"light":"dark";try{localStorage.setItem("guss-theme",root.dataset.theme)}catch{}show();document.dispatchEvent(new Event("themechange"));});show();
/* Menu */
const mb=document.getElementById("menuButton"),menu=document.getElementById("menu");if(mb&&menu){const set=o=>{menu.hidden=!o;mb.setAttribute("aria-expanded",String(o));mb.textContent=o?"Close":"Menu";};mb.addEventListener("click",()=>set(menu.hidden));menu.addEventListener("click",e=>{if(e.target.closest("a"))set(false);});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){set(false);mb.focus();}});document.addEventListener("click",e=>{if(!menu.hidden&&!e.target.closest(".bar"))set(false);});}
})();
/* Original orbital globe (2D canvas), kept from version 1. */
if(document.getElementById("orbital"))(()=>{
const canvas = document.getElementById("orbital");
const ctx = canvas.getContext("2d");
const motion = document.getElementById("motion");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches, yaw = .35, pitch = -.29, last = 0, time = 0;
let width = 0, height = 0, drag = null, frame = 0;
const stars = Array.from({length:90}, (_,i)=>({x:((i*137.508)%271)/271,y:((i*59.137)%193)/193,r:.4+(i%4)*.19}));
const rings = [{r:1.45,tilt:.47,turn:.1},{r:1.68,tilt:-.54,turn:1.7},{r:1.86,tilt:1.03,turn:.2}];
function resize(){let rect=canvas.getBoundingClientRect(); const dpr=Math.min(devicePixelRatio||1,2); width=rect.width;height=rect.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);render();}
function rotate(p,ax,ay){let [x,y,z]=p;let a=x*Math.cos(ay)+z*Math.sin(ay),b=-x*Math.sin(ay)+z*Math.cos(ay);return [a,y*Math.cos(ax)-b*Math.sin(ax),y*Math.sin(ax)+b*Math.cos(ax)];}
function project(p){let q=rotate(p,pitch,yaw);let perspective=3.9/(3.9-q[2]);let scale=Math.min(width*.225,height*.225)*perspective;return [width*.5+q[0]*scale,height*.5+q[1]*scale,q[2],scale];}
function line(points,color,thick=1){if(!points.length)return;ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.beginPath();points.forEach((p,i)=>{let q=project(p);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.stroke();}
function globe(lat,lon,r=1){return [r*Math.cos(lat)*Math.cos(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(lon)];}
function orbit(ring,t){return rotate([ring.r*Math.cos(t),0,ring.r*Math.sin(t)],ring.tilt,ring.turn);}
function render(){if(!width||!height)return;ctx.clearRect(0,0,width,height);
 const dark=document.documentElement.dataset.theme==="dark";
 const palette=dark?{star:"185,211,255",fog:["#746dff55","#4267bd25","#283b5200"],sphere:["#9bbdff","#5368b6","#101c48"],mesh:"200,222,255",far:"#8aa9fc55",near:["#6ed8f3aa","#bca1ffaa","#8aaeffad"],node:"#9aeaff",nodeFill:"#f2fbff",satellite:"#8bb6ee",satGlow:"#b7a3ff",satBody:"#e2eaff",satBorder:"#9eb5fa",label:"#accfff",line:"#809bc488"}:{star:"101,132,200",fog:["#b5baff99","#99ddf855","#dadffe00"],sphere:["#f7fdff","#bcd3f9","#8296d7"],mesh:"57,87,163",far:"#7289d252",near:["#168facaa","#755dd8aa","#466cc7aa"],node:"#4164d3",nodeFill:"#ffffff",satellite:"#5477c3",satGlow:"#83afff",satBody:"#ffffff",satBorder:"#526cc2",label:"#405c99",line:"#6384c0aa"};
 const cx=width*.5,cy=height*.5,R=Math.min(width*.225,height*.225);
 for(const s of stars){ctx.fillStyle="rgba("+palette.star+","+(.12+(s.r%1)*.25)+")";ctx.beginPath();ctx.arc(s.x*width,s.y*height,s.r,0,Math.PI*2);ctx.fill();}
 const fog=ctx.createRadialGradient(cx-R*.2,cy-R*.2,0,cx,cy,R*1.45);fog.addColorStop(0,palette.fog[0]);fog.addColorStop(.7,palette.fog[1]);fog.addColorStop(1,palette.fog[2]);ctx.fillStyle=fog;ctx.beginPath();ctx.arc(cx,cy,R*1.45,0,Math.PI*2);ctx.fill();
 // Far-side orbital paths, drawn behind the central sphere.
 for(const ring of rings){let pts=Array.from({length:97},(_,i)=>orbit(ring,i*Math.PI/48));for(let i=1;i<pts.length;i++){let a=project(pts[i-1]),b=project(pts[i]);if(a[2]+b[2]<0)line([pts[i-1],pts[i]],palette.far,1.2);}}
 const shade=ctx.createRadialGradient(cx-R*.3,cy-R*.35,R*.05,cx,cy,R*1.06);shade.addColorStop(0,palette.sphere[0]);shade.addColorStop(.43,palette.sphere[1]);shade.addColorStop(1,palette.sphere[2]);ctx.fillStyle=shade;ctx.beginPath();ctx.arc(cx,cy,R*1.025,0,Math.PI*2);ctx.fill();
 // A true 3-D wireframe mesh projected to the screen; fade rear-facing edges.
 function meshPath(points){for(let i=1;i<points.length;i++){let a=project(points[i-1]),b=project(points[i]);let front=(a[2]+b[2])/2;if(front<-.02)continue;line([points[i-1],points[i]],"rgba("+palette.mesh+","+(.28+.42*Math.max(0,front))+")",.8);}}
 for(let i=-5;i<=5;i++){let lat=i*Math.PI/12;meshPath(Array.from({length:145},(_,j)=>globe(lat,j*Math.PI/72)));}
 for(let i=0;i<18;i++){let lon=i*Math.PI/9;meshPath(Array.from({length:73},(_,j)=>globe(-Math.PI/2+j*Math.PI/72,lon)));}
 // Signal points on the sphere and connection paths.
 const nodes=[[.27,.65],[.65,2.4],[-.29,1.46],[-.8,3.9],[.25,5.1]];
 for(let i=0;i<nodes.length;i++){let p=globe(...nodes[i],1.02), q=project(p);if(q[2]<0)continue;ctx.strokeStyle=palette.node;ctx.lineWidth=1;ctx.beginPath();ctx.arc(q[0],q[1],5+2*Math.sin(time*2+i),0,Math.PI*2);ctx.stroke();ctx.fillStyle=palette.nodeFill;ctx.beginPath();ctx.arc(q[0],q[1],2.6,0,Math.PI*2);ctx.fill();}
 for(const ring of rings){let pts=Array.from({length:97},(_,i)=>orbit(ring,i*Math.PI/48));for(let i=1;i<pts.length;i++){let a=project(pts[i-1]),b=project(pts[i]);if(a[2]+b[2]>=0)line([pts[i-1],pts[i]],palette.near[rings.indexOf(ring)],1.45);}}
 const satellites=rings.map((r,i)=>({ring:r,p:orbit(r,time*(.32+i*.055)+i*2.2+.5)})).sort((a,b)=>project(a.p)[2]-project(b.p)[2]);
 for(const sat of satellites){let q=project(sat.p);let size=6+q[2]*.8;ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(time*.38+q[2]);ctx.fillStyle=palette.satellite;ctx.shadowColor=palette.satGlow;ctx.shadowBlur=12;ctx.fillRect(-size*2.2,-size*.45,size*1.6,size*.9);ctx.fillRect(size*.6,-size*.45,size*1.6,size*.9);ctx.shadowBlur=0;ctx.fillStyle=palette.satBody;ctx.fillRect(-size*.58,-size*.66,size*1.16,size*1.32);ctx.strokeStyle=palette.satBorder;ctx.strokeRect(-size*.58,-size*.66,size*1.16,size*1.32);ctx.restore();}
}
let seen=true;function loop(t){frame=0;if(last&&!paused&&!drag){let dt=Math.min((t-last)/1000,.05);time+=dt;yaw+=dt*.14;render();}last=t;if(seen&&!document.hidden)frame=requestAnimationFrame(loop);}
function setMotion(){motion.textContent=paused?"Play animation":"Pause animation";motion.setAttribute("aria-pressed",String(paused));}
motion.addEventListener("click",()=>{paused=!paused;setMotion();render();});
reduced.addEventListener("change",e=>{paused=e.matches;setMotion();render();});
canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointermove",e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.009;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.clientY-drag.y)*.006));drag={x:e.clientX,y:e.clientY};render();});
canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();if(e.key==="ArrowLeft")yaw-=.16;if(e.key==="ArrowRight")yaw+=.16;if(e.key==="ArrowUp")pitch=Math.max(-1.2,pitch-.12);if(e.key==="ArrowDown")pitch=Math.min(1.2,pitch+.12);render();});
canvas.addEventListener("pointerup",()=>{drag=null;});canvas.addEventListener("pointercancel",()=>{drag=null;});
new ResizeObserver(resize).observe(canvas);const wake=()=>{if(seen&&!frame&&!document.hidden){last=0;frame=requestAnimationFrame(loop);}};new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;wake();}).observe(canvas);document.addEventListener("visibilitychange",wake);document.addEventListener("themechange",render);setMotion();resize();frame=requestAnimationFrame(loop);
})();
/* Mini CTF, kept from version 1. */
if(document.getElementById("hex"))(()=>{
const flag="flag{curiosity_is_the_key}";const hex=Array.from(flag,c=>c.charCodeAt(0).toString(16).padStart(2,"0")).join(" ");document.getElementById("hex").textContent=hex;const result=document.getElementById("result");
document.getElementById("hintBtn").addEventListener("click",e=>{const hint=document.getElementById("hint");hint.hidden=!hint.hidden;e.currentTarget.textContent=hint.hidden?"Show hint":"Hide hint";e.currentTarget.setAttribute("aria-expanded",String(!hint.hidden));});
document.getElementById("copyHex").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(hex);result.textContent="Hex copied to clipboard.";}catch{result.textContent="Select the hex bytes above and copy them manually.";}});document.getElementById("flagForm").addEventListener("submit",e=>{e.preventDefault();const answer=document.getElementById("flag").value.trim();result.textContent=answer===flag?"Correct. You decoded the flag.":"Not yet. Turn every pair into a character, including the braces.";if(answer===flag)document.dispatchEvent(new CustomEvent("flagsolved",{detail:"follow-the-signal"}));result.style.color=answer===flag?"var(--ok)":"var(--warn-text)";});
})();
