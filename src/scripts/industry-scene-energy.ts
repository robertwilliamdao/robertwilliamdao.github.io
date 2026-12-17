// @ts-nocheck
// The energy scene of an industry page's Problem section: one isometric grid district that plays a story for each of the five
// texts beside it. Ported from the user's file (reference/industry-story/energy-layout.html, 2026-12-15) the way the aviation
// scene was: the canvas and its box come from the page, the text column and the scrolling are the page's
// (industry-story.ts), the labels follow the page's text scale, and the review controls, the scroll mode and the SVG
// recorder are left out. The drawings are in industry-story-art-energy.ts. It keeps its own colours, as any graphic does.
import { UA } from './industry-story-art-energy';

/** the drawing's size and place on a tablet: cell size, then the centre's offset, in px of the 834 x 726 frame */
const TABLET = [11.5, 17, 35];

export function createScene(cv, pane, gfx, tablet=false) {
let played=false, raf=0;
/* ===== strata · industries / energy and utilities story =====
   One fixed isometric grid district (no camera moves). TX-218 on the corner of Elm Row runs at 92% load.
   Five systems sit in five places round it. The text column scrolls over the scene; the block in view lights what it talks about.
   s0 five risk levels · s1 phone calls, then TX-218 trips · s2 five exports merged by hand · s3 read in place · s4 one rule */

const INK='232,230,224', OR='#E2572B', KR='#1E1E1E';
const GRID=true, TOFF=0;
const pad=n=>String(n).padStart(2,'0'), eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, eo=t=>1-Math.pow(1-t,3), lerp=(a,b,t)=>a+(b-a)*t, cl=t=>Math.max(0,Math.min(1,t));
function rnd(seed){let x=seed;return()=>((x=Math.imul(x^x>>>15,2246822507)^Math.imul(x^x>>>13,3266489909),(x^=x>>>16)>>>0)/4294967296)}
const PILE=(()=>{const r=rnd(5),a=[];for(let k=0;k<14;k++)a.push({u:(r()-.5)*2.4,v:(r()-.5)*2.2,k:r()<.6?1:2});[[-.9,.3],[.6,-.9],[1,.8],[-.2,1],[.1,-.2]].forEach(q=>a.push({u:q[0],v:q[1],k:3}));return a})();

/* ---------- drawing kit ---------- */
function path(pts){g.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath()}
let GA=1;   // how bright the object being drawn is
let route3;   // set further down; the file ran as a plain script, where that needs no declaration
// every stroke and tint is a solid colour, mixed toward the ink background. Lines that touch or cross never add up.
const BGC=[30,30,30], FGC=[232,230,224], ORC=[226,87,43], LF=`rgb(${INK})`;
const mix=(c,a)=>{a=Math.max(0,Math.min(1,a));return `rgb(${c.map((v,i)=>Math.round(BGC[i]+(v-BGC[i])*a)).join(',')})`}, ink=a=>mix(FGC,a);
const paint=f=>f===KR?KR:f===SH?mix(FGC,.1*GA):f===OR?mix(ORC,GA):f===LF?mix(FGC,GA):f;
function face(pts,fill=KR,al=.85){path(pts);if(fill){g.fillStyle=paint(fill);g.fill()}if(al>0){g.strokeStyle=ink(al*GA);g.lineWidth=1;g.lineJoin='round';g.stroke()}}
function seg(a,b,al=.4,dash,off=0,w=.5){ if(al<=0)return; const A=P(...a),B=P(...b); g.setLineDash(dash||[]);g.lineDashOffset=off;g.lineCap=dash?'butt':'round';g.strokeStyle=ink(al*GA);g.lineWidth=w;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();g.setLineDash([]) }
const SH='tint';                                   // glass / shade tint
// convex solid from faces: cull by outward normal, paint far to near
function solid(F,o={}){ let C=[0,0,0],n=0; F.forEach(f=>f.forEach(p=>{C[0]+=p[0];C[1]+=p[1];C[2]+=p[2];n++})); C=C.map(v=>v/n);
  F.map(f=>{ const m=[0,0,0]; f.forEach(p=>{m[0]+=p[0]/f.length;m[1]+=p[1]/f.length;m[2]+=p[2]/f.length});
    const a=f[0],b=f[1],d=f[2], u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
    let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(N[0]*(m[0]-C[0])+N[1]*(m[1]-C[1])+N[2]*(m[2]-C[2])<0) N=N.map(x=>-x);
    return {f,d:m[0]+m[1]+m[2],vis:N[0]+N[1]+N[2]>1e-6}; }).filter(q=>q.vis).sort((a,b)=>a.d-b.d).forEach(q=>face(q.f,o.fill,o.al)); }
function boxF(x0,y0,z0,x1,y1,z1){ return [[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]]; }
function box(x0,y0,z0,x1,y1,z1,o={}){ boxF(x0,y0,z0,x1,y1,z1).forEach(f=>face(f,o.fill,o.al));
  const a=o.ra??.3, p=o.pad??.15;
  for(let i=1;i<(o.rx||0);i++){const x=lerp(x0,x1,i/o.rx);seg([x,y1,z0+p],[x,y1,z1-p],a)}
  for(let i=1;i<(o.ry||0);i++){const y=lerp(y0,y1,i/o.ry);seg([x1,y,z0+p],[x1,y,z1-p],a)} }
// panes on the two visible wall directions. L = wall that looks left (y = const), R = wall that looks right (x = const)
const paneL=(x0,x1,y,z0,z1,fill=SH,al=.7)=>face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],fill,al);
const paneR=(x,y0,y1,z0,z1,fill=SH,al=.7)=>face([[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]],fill,al);
function rowL(x0,x1,y,z0,z1,n,gap=.12){ const w=(x1-x0-gap*(n-1))/n; for(let i=0;i<n;i++) paneL(x0+i*(w+gap),x0+i*(w+gap)+w,y,z0,z1); }
function rowR(x,y0,y1,z0,z1,n,gap=.12){ const w=(y1-y0-gap*(n-1))/n; for(let i=0;i<n;i++) paneR(x,y0+i*(w+gap),y0+i*(w+gap)+w,z0,z1); }
function wheelL(x,y,z,r=.22){ const a=[],b=[]; for(let i=0;i<28;i++){const t=i/28*6.283;a.push([x+r*Math.cos(t),y,z+r*Math.sin(t)]);b.push([x+r*.4*Math.cos(t),y,z+r*.4*Math.sin(t)])} face(a,LF,0); face(b,KR,0); }
function wheelR(x,y,z,r=.22){ const a=[],b=[]; for(let i=0;i<28;i++){const t=i/28*6.283;a.push([x,y+r*Math.cos(t),z+r*Math.sin(t)]);b.push([x,y+r*.4*Math.cos(t),z+r*.4*Math.sin(t)])} face(a,LF,0); face(b,KR,0); }
// smooth tube through rings of points: filled, with only the silhouette and chosen rings stroked
function loft(R,o={}){ const n=R[0].length, m=R.length-1; let C=[0,0,0],k=0; R.forEach(r=>r.forEach(p=>{C[0]+=p[0];C[1]+=p[1];C[2]+=p[2];k++})); C=C.map(v=>v/k);
  const vis=[], Q=[];
  for(let i=0;i<m;i++){ vis[i]=[]; for(let j=0;j<n;j++){ const f=[R[i][j],R[i][(j+1)%n],R[i+1][(j+1)%n],R[i+1][j]], mm=[0,0,0]; f.forEach(p=>{mm[0]+=p[0]/4;mm[1]+=p[1]/4;mm[2]+=p[2]/4});
      const a=f[0],b=f[1],d=f[3], u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]; let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      if(N[0]*(mm[0]-R[i][0].reduce?0:0)+0<0){} const rc=[0,0,0]; R[i].concat(R[i+1]).forEach(p=>{rc[0]+=p[0]/(2*n);rc[1]+=p[1]/(2*n);rc[2]+=p[2]/(2*n)});
      if(N[0]*(mm[0]-rc[0])+N[1]*(mm[1]-rc[1])+N[2]*(mm[2]-rc[2])<0) N=N.map(x=>-x);
      vis[i][j]=N[0]+N[1]+N[2]>1e-6; if(vis[i][j]) Q.push({f,d:mm[0]+mm[1]+mm[2]}); } }
  // fill: one strip per section (the run of facets that face the viewer), not one piece per facet
  const fill=o.fill||KR; g.fillStyle=fill; g.strokeStyle=fill; g.lineWidth=.8;
  for(let i=0;i<m;i++){ let j0=-1,L=0; for(let j=0;j<n;j++) if(vis[i][j]&&!vis[i][(j+n-1)%n]){j0=j;break} if(j0<0){ if(!vis[i][0])continue; j0=0; L=n; } else { while(L<n&&vis[i][(j0+L)%n])L++; }
    g.beginPath(); for(let k=0;k<=L;k++){const p=P(...R[i][(j0+k)%n]); k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])} for(let k=L;k>=0;k--){const p=P(...R[i+1][(j0+k)%n]); g.lineTo(p[0],p[1])} g.closePath(); g.fill(); g.stroke(); }
  const al=o.al??.85, SA=[], SB=[];      // outline strokes and panel-line strokes, each drawn as one path
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){ if(vis[i][j]!==vis[i][(j+1)%n]) SA.push([R[i][(j+1)%n],R[i+1][(j+1)%n]]);
    const end=i===0, last=i===m-1;
    if(vis[i][j]&&(end||(o.rings&&o.rings.includes(i)))) (end?SA:SB).push([R[i][j],R[i][(j+1)%n]]);
    if(vis[i][j]&&last) SA.push([R[i+1][j],R[i+1][(j+1)%n]]);
    if(i<m-1&&vis[i][j]!==vis[i+1][j]) SA.push([R[i+1][j],R[i+1][(j+1)%n]]); }
  [[SA,al],[SB,.4]].forEach(([L,a])=>{ if(!L.length)return; g.beginPath(); let lx,ly; L.forEach(([p,q])=>{ const A=P(...p),B=P(...q); if(A[0]!==lx||A[1]!==ly) g.moveTo(A[0],A[1]); g.lineTo(B[0],B[1]); lx=B[0]; ly=B[1]; });
    g.lineCap='round'; g.lineJoin='round'; g.strokeStyle=ink(a*GA); g.lineWidth=1; g.stroke(); });
  [[R[0],-1],[R[m],1]].forEach(([r])=>{ if(o.caps===false)return; const f=r, mm=[0,0,0]; f.forEach(p=>{mm[0]+=p[0]/n;mm[1]+=p[1]/n;mm[2]+=p[2]/n});
    const a=f[0],b=f[1],d=f[2], u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]; let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(N[0]*(mm[0]-C[0])+N[1]*(mm[1]-C[1])+N[2]*(mm[2]-C[2])<0) N=N.map(x=>-x); if(N[0]+N[1]+N[2]>1e-6) face(f,o.cap||fill,al); }); }
// upright cylinder and ball drawn with real ellipses, so round things are round
function cyl(x,y,r,z0,z1,o={}){ const b=P(x,y,z0), t=P(x,y,z1), rx=1.2247*r*c, ry=.7071*r*c;
  g.beginPath(); g.ellipse(b[0],b[1],rx,ry,0,Math.PI,0,true); g.lineTo(t[0]+rx,t[1]); g.ellipse(t[0],t[1],rx,ry,0,0,Math.PI,true); g.closePath();
  g.fillStyle=KR; g.fill(); g.strokeStyle=ink(.85*GA); g.lineWidth=1; g.lineJoin='round'; g.stroke();
  g.beginPath(); g.ellipse(t[0],t[1],rx,ry,0,0,6.2832); g.fillStyle=o.top?paint(o.top):KR; g.fill(); g.stroke();
  (o.bands||[]).forEach(z=>{ const m=P(x,y,z); g.beginPath(); g.ellipse(m[0],m[1],rx,ry,0,0,Math.PI); g.strokeStyle=ink(.35*GA); g.stroke(); }); }
function ring(x,y,r,z,al=.6){ const t=P(x,y,z); g.beginPath(); g.ellipse(t[0],t[1],1.2247*r*c,.7071*r*c,0,0,6.2832); g.strokeStyle=ink(al*GA); g.lineWidth=1; g.stroke(); }
function ball(x,y,z,r){ const m=P(x,y,z), R=1.2247*r*c; g.beginPath(); g.ellipse(m[0],m[1],R,R,0,0,6.2832); g.fillStyle=KR; g.fill(); g.strokeStyle=ink(.85*GA); g.lineWidth=1; g.stroke();
  [0,.55,-.55].forEach(k=>{ const q=P(x,y,z+k*r), rr=Math.sqrt(1-k*k)*r; g.beginPath(); g.ellipse(q[0],q[1],1.2247*rr*c,.7071*rr*c,0,0,Math.PI); g.strokeStyle=ink(.4*GA); g.stroke(); }); }
function tile(u,v,z,kind,al,r=.4){ if(al<=0)return; path([[u-r,v-r,z],[u+r,v-r,z],[u+r,v+r,z],[u-r,v+r,z]]);
  if(kind===2){g.strokeStyle=ink(.55*al);g.lineWidth=1;g.stroke()} else {g.globalAlpha=al;g.fillStyle=kind===3?OR:`rgb(${INK})`;g.fill();g.globalAlpha=1} }
// a route along the grid: draw it up to fraction f; ptAt gives a point on it
function rlen(R){let L=0;for(let i=1;i<R.length;i++)L+=Math.abs(R[i][0]-R[i-1][0])+Math.abs(R[i][1]-R[i-1][1])+Math.abs((R[i][2]||0)-(R[i-1][2]||0));return L}
function ptAt(R,f,z=0){ let d=f*rlen(R); for(let i=1;i<R.length;i++){ const a=R[i-1],b=R[i], l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]); if(d<=l||i===R.length-1){const t=l?cl(d/l):0;return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),z]} d-=l } }
function route(R,f,al,z=0,dash,w=1.25){ if(al<=0||f<=0)return; let d=f*rlen(R); g.setLineDash(dash||[]); g.lineCap='butt'; g.strokeStyle=ink(al); g.lineWidth=w; g.lineJoin='miter'; g.beginPath();
  let q=P(R[0][0],R[0][1],z); g.moveTo(q[0],q[1]);
  for(let i=1;i<R.length&&d>0;i++){ const a=R[i-1],b=R[i], l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]), t=cl(d/l); q=P(lerp(a[0],b[0],t),lerp(a[1],b[1],t),z); g.lineTo(q[0],q[1]); d-=l }
  g.stroke(); g.setLineDash([]); }
function node(p,z,al,kind=1){ tile(p[0],p[1],z,kind,al,.2) }
function font(px){ const fs=(px||11)*u; g.font=`400 ${fs}px Monark,monospace`; if('letterSpacing' in g)g.letterSpacing='.02em'; g.textBaseline='alphabetic'; return fs }
function text(t,x,y,al,align='center',dim){ if(al<=0)return; font(); g.textAlign=align; g.fillStyle=`rgba(${INK},${al*(dim?.55:1)})`; g.fillText(t,x,y) }

const tone=(hexc,op=1)=>{ const n=parseInt(hexc.slice(1),16), rgb=[n>>16,(n>>8)&255,n&255]; return (rgb[0]===30&&rgb[1]===30&&rgb[2]===30)?KR:mix(rgb,GA*op); };
function A(name,dx=0,dy=0,sc=1){ const a=UA[name], k=c/40*sc*(a.sc||1), o=P(dx,dy,0), ex=o[0]+a.vb[0]*k, ey=o[1]+a.vb[1]*k;
  a.p.forEach(q=>{ const fill=q.fill&&q.fill!=='none'?tone(q.fill):null, stroke=q.stroke?tone(q.stroke,+(q['stroke-opacity']||1)):null, rule=q['fill-rule']||'nonzero';
    if(g.svgPath){ g.svgPath(q.d,k,ex,ey,fill,stroke,.5/k,rule); return; }
    if(!q.P) q.P=new Path2D(q.d);
    g.save(); g.translate(ex,ey); g.scale(k,k);
    if(fill){ g.fillStyle=fill; g.fill(q.P,rule); }
    if(stroke){ g.strokeStyle=stroke; g.lineWidth=.5/k; g.lineJoin='round'; g.lineCap='round'; g.setLineDash([]); g.stroke(q.P); }
    g.restore(); }); }

// TV 412 on the taxiway: the taxiing drawing with the orange fin of TV 412

// solid tiles: data points are orange, empty slots are outlines. No opacity: brightness = colour mixed toward the background
tile=function(u,v,z,kind,al,r=.4){ if(al<=0)return; r*=.55+.45*Math.min(1,al*1.4); path([[u-r,v-r,z],[u+r,v-r,z],[u+r,v+r,z],[u-r,v+r,z]]);
  if(kind===2){ g.strokeStyle=ink(.8*al); g.lineWidth=1; g.stroke(); }
  else { g.fillStyle=kind===3?mix(ORC,al):mix(FGC,al); g.fill(); } };
text=function(t,x,y,al,align='center',dim,col){ if(al<=0)return; font(12); g.textAlign=align; g.fillStyle=mix(col||FGC,al*(dim?.55:1)); g.fillText(t,x,y) };

// every data line is 1px and sits on whole pixels, so no line reads thicker than another
const SN=v=>{ const o=(D%2)/2; return (Math.round(v*D-o)+o)/D; }, SP=q=>[SN(q[0]),SN(q[1])];
seg=function(a,b,al=.4,dash,off=0,w=.5){ if(al<=0)return; const A=SP(P(...a)),B=SP(P(...b)); g.setLineDash(dash||[]); g.lineDashOffset=off; g.lineCap='butt';
  g.strokeStyle=ink(al*GA); g.lineWidth=w; g.beginPath(); g.moveTo(A[0],A[1]); g.lineTo(B[0],B[1]); g.stroke(); g.setLineDash([]); };
route=function(R,f,al,z=0,dash,off=0){ if(al<=0||f<=0)return; al*=Math.min(1,f*3); let d=f*rlen(R); g.setLineDash(dash||[]); g.lineDashOffset=off; g.lineCap='butt'; g.lineJoin='miter'; g.strokeStyle=ink(al); g.lineWidth=1; g.beginPath();
  let q=SP(P(R[0][0],R[0][1],z)); g.moveTo(q[0],q[1]);
  for(let i=1;i<R.length&&d>0;i++){ const a=R[i-1],b=R[i], l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]), t=cl(d/l); q=SP(P(lerp(a[0],b[0],t),lerp(a[1],b[1],t),z)); g.lineTo(q[0],q[1]); d-=l }
  g.stroke(); g.setLineDash([]); };
// the same, for a line that also runs up or down: points are [x, y, z]
function route3_old(R,f,al){ if(al<=0||f<=0)return; al*=Math.min(1,f*3); let d=f*rlen(R); g.setLineDash([]); g.lineCap='butt'; g.lineJoin='miter'; g.strokeStyle=ink(al); g.lineWidth=1; g.beginPath();
  let q=SP(P(...R[0])); g.moveTo(q[0],q[1]);
  for(let i=1;i<R.length&&d>0;i++){ const a=R[i-1],b=R[i], l=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])+Math.abs(b[2]-a[2]), t=l?cl(d/l):1; q=SP(P(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))); g.lineTo(q[0],q[1]); d-=l }
  g.stroke(); }

/* ---------- soft line kit ----------
   A line is measured in screen px along its own length. That lets us (a) end it in a tip that fades out instead of a hard cut,
   and (b) lay a brighter stretch exactly over a dim one, dashes locked together, and slide it along. */
function poly3(R){ const pts=R.map(p=>SP(P(p[0],p[1],p[2]||0))), L=[0]; for(let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); return {pts,L,len:L[L.length-1]}; }
function span(PL,d0,d1,col,dash,off=0){ d0=Math.max(0,d0); d1=Math.min(PL.len,d1); if(d1-d0<.5) return;
  g.setLineDash(dash||[]); g.lineDashOffset=off+d0; g.lineCap='butt'; g.lineJoin='miter'; g.strokeStyle=col; g.lineWidth=1; g.beginPath(); let on=false;
  for(let i=1;i<PL.pts.length;i++){ const a=PL.L[i-1], b=PL.L[i]; if(b<=d0||a>=d1) continue; const A=PL.pts[i-1],B=PL.pts[i], t0=cl((d0-a)/(b-a)), t1=cl((d1-a)/(b-a));
    if(!on){ g.moveTo(lerp(A[0],B[0],t0),lerp(A[1],B[1],t0)); on=true; } g.lineTo(lerp(A[0],B[0],t1),lerp(A[1],B[1],t1)); }
  g.stroke(); g.setLineDash([]); }
const TIP=22;   // px over which a growing line fades out at its tip
// a growing line is ONE stroke: no stepped tip, so nothing reads as lines laid over lines
function soft(PL,d,al,dash,off=0,C=FGC){ if(al<=0||d<=0) return; span(PL,0,Math.min(d,PL.len),mix(C,al),dash,off); }
// a stretch of light gliding along a finished line: bright in the middle, softer at both ends
// the running stretch behind a data dot: one stroke, one brightness, laid exactly on the base line
function glow(PL,d,len,al,dash,off=0,C=FGC,lo=.45){ if(al<=0) return; span(PL,d-len,d,mix(C,lerp(lo,1,al)),dash,off); }
const ptPx=(PL,d)=>{ d=cl(d/PL.len)*PL.len; for(let i=1;i<PL.pts.length;i++) if(d<=PL.L[i]||i===PL.pts.length-1){ const t=cl((d-PL.L[i-1])/Math.max(1e-6,PL.L[i]-PL.L[i-1])); return [lerp(PL.pts[i-1][0],PL.pts[i][0],t),lerp(PL.pts[i-1][1],PL.pts[i][1],t)]; } };
const flat=(R,z=0)=>R.map(p=>[p[0],p[1],z]);
// the same, on a closed loop: everything that travels on the loop is drawn as a stretch OF the loop, so it lands on the very same pixels
function rspan(RP,a,b,col){ const L=RP.len, k=Math.floor(a/L); a-=k*L; b-=k*L; if(b<=L+.01) span(RP,a,Math.min(b,L),col); else { span(RP,a,L,col); span(RP,0,b-L,col); } }
function rsoft(RP,d0,dir,len,d,al,C=FGC){ if(al<=0||d<=0) return null; d=Math.min(d,len); const h=d>=len-.5?0:Math.min(TIP,d);
  const sg=(u0,u1,a)=>{ if(u1-u0<.5) return; const A=d0+dir*u0, B=d0+dir*u1; rspan(RP,Math.min(A,B),Math.max(A,B),mix(C,a)); };
  sg(0,d,al);
  const L=RP.len; return ptPx(RP,(((d0+dir*d)%L)+L)%L); }
route=function(R,f,al,z=0,dash,off=0){ if(al<=0||f<=0)return; const PL=poly3(flat(R,z)); soft(PL,f*PL.len,al*Math.min(1,f*4),dash,off); };
route3=function(R,f,al){ if(al<=0||f<=0)return; const PL=poly3(R); soft(PL,f*PL.len,al*Math.min(1,f*4)); };
function plate(u,v,r,al){ if(al<=0) return; r*=.55+.45*Math.min(1,al*1.4); path([[u-r,v-r,0],[u+r,v-r,0],[u+r,v+r,0],[u-r,v+r,0]]); g.fillStyle=KR; g.fill(); }   // an ink patch under a node, so no line shows through it
// a small data square riding a line, drawn on whole pixels
function chip(p,al,C=ORC){ if(al<=0||!p) return; const q=SP(p), hh=Math.max(2,Math.round(.22*c)), ww=Math.round(hh*1.732);   // a ground square seen in iso: twice as wide as tall
  g.fillStyle=mix(C,al); g.beginPath(); g.moveTo(q[0],q[1]-hh); g.lineTo(q[0]+ww,q[1]); g.lineTo(q[0],q[1]+hh); g.lineTo(q[0]-ww,q[1]); g.closePath(); g.fill(); }

/* ---------- the five systems ----------
   port: grid node on the ground where that system's data leaves it.  card: where its label hangs (world x, y, height). */
const SYS=[
  {k:'grid', key:'LOAD  ',     n:'SENSORS',        who:'GRID CONTROL', port:[-21,-2], card:[-21,-5,14.6], t:'92%', tgt:()=>placeAt('building-tall',-24,-7,[187,150])},
  {k:'eng',  key:'RISK  ',     n:'ASSET REGISTER', who:'ENGINEERING',  port:[-13,-2], card:[-13,-4.75,13.5], t:'LOW', tgt:()=>placeAt('building-mid',-16,-6.5,[292,112])},
  {k:'mnt',  key:'OIL TEST  ', n:'MAINTENANCE',    who:'ASSET MGMT',   port:[4,-2],   card:[4,-6,6.4],   t:'OVERDUE', tgt:()=>placeAt('hangar',0,-9.2,[249,94])},
  {k:'crew', key:'JOB  ',      n:'CONTRACTOR',     who:'FIELD CREW',   port:[-5,18], card:[-10,22.5,4.6],  t:'CLOSED', tgt:()=>placeAt('building-low',-15,20.6,[212,131])},
  {k:'out',  key:'FAULT  ',    n:'OUTAGES',        who:'OUTAGE TEAM',  port:[-20,12],  card:[-17,9.2,5.4],t:'NONE', tgt:()=>placeAt('office-sap',-18.5,7.2,[134.6,86])} ];
const byK=k=>SYS.find(sy=>sy.k===k);
const TRUE_T='HIGH';                          // s4: every system shows the risk the sensors set

/* ---------- the street plan ----------
   The main road runs along x (y 0..4). The feeder from the substation runs on poles along its back pavement (y -.6).
   It crosses the road to TX-218, which feeds the homes on Elm Row (a lane along y, x 13..16.4), and to TX-219, which feeds the next row. */
const RD0=0, RD1=4, PV=1.2;
const ST0=13, ST1=16.4;                       // Elm Row, the lane TX-218 feeds
const HY=[7.8,12.2,16.6];                  // the houses' back edges along the lane
const TX={x0:10.9,y0:6.15,x1:12.1,y1:7.05};   // TX-218, a pad-mounted transformer on the corner
const TX2={x0:24.3,y0:6.15,x1:25.5,y1:7.05};  // TX-219, the next one along

/* how lit each part is in each state. Only what the text names is lit; everything else steps back.
   s0 five risk levels · s1 phone calls, then TX-218 trips and Elm Row goes dark · s2 five exports merged by hand
   s3 strata reads the five where they run · s4 the sensors set the risk, grid control moves the load */
const LIT={ grid:[1,1,.5,1,1], eng:[1,1,1,1,1], mnt:[1,1,.5,1,1], crew:[1,1,.5,1,1], out:[1,.3,.5,1,1],
            tx:[1,1,.4,.4,1], homes:[.5,1,.3,.3,.7], tx2:[.3,.25,.2,.25,1], sub:[.5,.4,.25,.3,.55], pylon:[.85,.6,.45,.5,.75], wind:[.55,.4,.3,.35,.5],
            traffic:[.4,.3,.2,.2,.3], extra:[.2,.17,.17,.17,.17], ground:[.4,.3,.3,.3,.3] };
const K={ calls:[0,1,0,0,0], exp:[0,0,1,0,0], layer:[0,0,0,1,1], rule:[0,0,0,0,1], one:[0,0,0,0,0] };
const LEN=[5, 7.6, 7.6, 8.4, 7.6];
const CAP=['','','','',''];
const es=t=>.5-.5*Math.cos(Math.PI*cl(t)), eso=t=>Math.sin(Math.PI/2*cl(t));

const g0=cv.getContext('2d'); let g=g0; let W=0,H=0,c=0,cx=0,cy=0,D=1,u=1;   // u: the page's text scale, for the labels
function size(){ const PW=pane.clientWidth, PH=pane.clientHeight, X=gfx.offsetLeft;
  u=(parseFloat(getComputedStyle(document.documentElement).fontSize)||10)/10;
  W=Math.max(1,gfx.clientWidth); H=Math.max(1,gfx.clientHeight); D=Math.min(2,devicePixelRatio||1); cv.width=W*D; cv.height=H*D; cv.style.width=W+'px'; cv.style.height=H+'px';
  if(tablet){ const t=Math.min(W/834,H/726); c=TABLET[0]*t; cx=W/2+TABLET[1]*t; cy=H/2+TABLET[2]*t; return; }   // the drawing over the texts, 834 x 726
  const k=Math.min(PW/1512,PH/982); c=14*k; cx=(PW+X)/2+20.7*k-X; cy=PH/2+42.1*k-gfx.offsetTop; }
let OX=0,OY=0;   // moves the whole street so it sits centred in the panel
const P=(x,y,z=0)=>[cx+(x+OX-y-OY)*.866*c, cy+(x+OX+y+OY)*.5*c-z*c];

/* ---------- placing the drawn assets ---------- */
function nat(name,sx){ const a=UA[name], L=a.vb[0]/34.641, B=(a.vb[1]+a.vb[3])/20; return [(B+L+sx)/2,(B-L-sx)/2]; }
function at(name,x1,y1,sx){ const n=nat(name,sx); A(name,x1-n[0],y1-n[1]); }

/* ---------- new drawings, in the same hand as Mai's assets ----------
   Ink fills, 0.5 px strokes: #CAC8C3 for outlines, #ABAAA6 and #83827F for detail. Every colour is solid and dims with GA. */
const C1='#CAC8C3', C2='#ABAAA6', C3='#83827F', C4='#5B5A58';
function fpoly(V,fill,stroke){ path(V); if(fill){ g.fillStyle=fill===KR?KR:tone(fill); g.fill(); } if(stroke){ g.strokeStyle=tone(stroke); g.lineWidth=.5; g.lineJoin='round'; g.stroke(); } }
function sl(a,b,col=C2){ const A1=P(...a),B1=P(...b); g.strokeStyle=tone(col); g.lineWidth=.5; g.lineCap='round'; g.beginPath(); g.moveTo(A1[0],A1[1]); g.lineTo(B1[0],B1[1]); g.stroke(); }
function blk(x0,y0,z0,x1,y1,z1,o={}){ const f=o.fill||KR, s=o.stroke||C1, t=o.top||f;
  fpoly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],o.fl||f,s);
  fpoly([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],o.fr||f,s);
  fpoly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t,s); }
function wheel(axis,a,b,z,r=.3){ const O=[],I=[]; for(let i=0;i<32;i++){ const t=i/32*6.2832, u=Math.cos(t), v=Math.sin(t);
    O.push(axis==='x'?[a,b+r*u,z+r*v]:[b+r*u,a,z+r*v]); I.push(axis==='x'?[a,b+r*.42*u,z+r*.42*v]:[b+r*.42*u,a,z+r*.42*v]); }
  fpoly(O,KR,C1); fpoly(I,KR,C2); }
// a ground ellipse (top of a round thing), and an upright round body, with real ellipses
function disc(x,y,z,r,fill=KR,stroke=C1){ const t=P(x,y,z); g.beginPath(); g.ellipse(t[0],t[1],1.2247*r*c,.7071*r*c,0,0,6.2832); g.fillStyle=fill===KR?KR:tone(fill); g.fill(); if(stroke){ g.strokeStyle=tone(stroke); g.lineWidth=.5; g.stroke(); } }
function post(x,y,r,z0,z1,stroke=C1){ const b=P(x,y,z0), t=P(x,y,z1), rx=1.2247*r*c, ry=.7071*r*c;
  g.beginPath(); g.ellipse(b[0],b[1],rx,ry,0,Math.PI,0,true); g.lineTo(t[0]+rx,t[1]); g.ellipse(t[0],t[1],rx,ry,0,0,Math.PI,true); g.closePath();
  g.fillStyle=KR; g.fill(); g.strokeStyle=tone(stroke); g.lineWidth=.5; g.stroke(); disc(x,y,z1,r,KR,stroke); }
function crown(x,y,z,r){ const m=P(x,y,z), R=1.2247*r*c; g.beginPath(); g.ellipse(m[0],m[1],R,R*.92,0,0,6.2832); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.stroke();
  g.beginPath(); g.ellipse(m[0],m[1]+R*.18,R*.62,R*.3,0,.2,Math.PI-.2); g.strokeStyle=tone(C3); g.stroke(); }

/* A vehicle along x (cab toward +x, 'x') or along y (cab toward +y, 'y'). (u, v) = middle of its rear edge.
   M(a, b, z): a across it (+ = the side the camera sees), b along it from the rear. */
function frameOf(dir,u,v){ return dir==='y'?(a,b,z)=>[u+a,v+b,z]:dir==='y-'?(a,b,z)=>[u+a,v-b,z]:dir==='x-'?(a,b,z)=>[u-b,v+a,z]:(a,b,z)=>[u+b,v+a,z]; }
const seesFront=dir=>dir==='x'||dir==='y';   // a vehicle driving away from the camera shows its rear, not its windscreen
function boxM(M,a0,b0,z0,a1,b1,z1,o){ const p=M(a0,b0,z0), q=M(a1,b1,z1); blk(Math.min(p[0],q[0]),Math.min(p[1],q[1]),z0,Math.max(p[0],q[0]),Math.max(p[1],q[1]),z1,o); }
// a 12 m city bus, drawn the way Mai draws the crew bus: the body hides the top half of each wheel. hero: line 31, orange roof
function bus(dir,u,v,o={}){ const M=frameOf(dir,u,v), w=.62, L=6, z0=.3, z1=1.78, WA=dir[0]==='y'?'x':'y';
  const wh=b=>{ const p=M(w-.02,b,.3); wheel(WA,WA==='x'?p[0]:p[1],WA==='x'?p[1]:p[0],.3,.3); };   // the body's floor runs through the wheel's centre, so half of each wheel shows
  wh(1.2); wh(L-1.2);
  boxM(M,-w,0,z0,w,L,z1,o.hero?{top:OR}:{});
  const side=(b0,b1,za,zb,col=C2)=>fpoly([M(w,b0,za),M(w,b1,za),M(w,b1,zb),M(w,b0,zb)],KR,col);
  for(let b=.3;b<L-1.6;b+=.86){ if(b>2.2&&b<3.1) continue; side(b,b+.68,.95,1.5); }
  [[2.3,3.05],[L-1.05,L-.3]].forEach(([b0,b1])=>{ side(b0,b1,.42,1.58,C1); sl(M(w,(b0+b1)/2,.42),M(w,(b0+b1)/2,1.58),C3); });   // doors on the kerb side
  sl(M(w,.1,.74),M(w,L-.1,.74),C4);
  if(seesFront(dir)){ fpoly([M(-w+.1,L,.8),M(w-.1,L,.8),M(w-.1,L,1.5),M(-w+.1,L,1.5)],KR,C2);
    fpoly([M(-w+.16,L,1.56),M(w-.16,L,1.56),M(w-.16,L,1.7),M(-w+.16,L,1.7)],o.hero?OR:KR,o.hero?null:C3); }
  else fpoly([M(-w+.12,0,.9),M(w-.12,0,.9),M(w-.12,0,1.45),M(-w+.12,0,1.45)],KR,C3);
  boxM(M,-.38,1.3,z1,.38,3.1,z1+.18,{stroke:C2}); }
/* ---------- a car, shaped like one ----------
   Built as solids, not a box: the lower body is its side profile (rounded nose and tail, arches cut for the wheels) pushed across the car's width;
   the glasshouse sits on it as a narrower frustum, raked front and back. Each face is kept only if it faces the camera, and the faces are painted
   far to near. Local frame: a across (+ = the side the camera sees), b along from the tail (0) to the nose (L), z up.
   kind: 'sedan' or 'suv'. dir: as for the bus. */
const CARS={
  sedan:{L:2.3,w:.46,r:.17,wb:[.5,1.8],sill:.1,
    // the lower body's side outline, tail to nose along the top, then back along the bottom (arches are added from wb)
    top:[[0,.2],[0,.36],[.03,.42],[.1,.45],[.55,.47],[1.55,.48],[2.05,.43],[2.22,.4],[2.29,.35],[2.3,.27],[2.28,.18]],
    gh:{b0:.58,b1:1.56,z0:.47,t0:.86,t1:1.24,z1:.73,w0:.43,w1:.35}, bpil:1.08, doors:[.62,1.08,1.55]},
  suv:{L:2.4,w:.48,r:.2,wb:[.52,1.88],sill:.15,
    top:[[0,.24],[0,.52],[.02,.56],[.1,.57],[1.6,.58],[2.12,.54],[2.32,.5],[2.39,.44],[2.4,.34],[2.38,.22]],
    gh:{b0:.06,b1:1.62,z0:.57,t0:.14,t1:1.3,z1:.95,w0:.45,w1:.39}, bpil:1.05, doors:[.6,1.05,1.58], quarter:.44}};
function carNew(dir,u,v,kind='sedan'){   // the new car, for review: not used in the scene yet
  const K=CARS[kind], M=frameOf(dir,u,v), w=K.w, L=K.L, r=K.r;
  // how a local vector turns into a world one (for which way a face looks)
  const O=M(0,0,0), ax=M(1,0,0).map((q,i)=>q-O[i]), bx=M(0,1,0).map((q,i)=>q-O[i]);
  const toW=n=>[n[0]*ax[0]+n[1]*bx[0], n[0]*ax[1]+n[1]*bx[1], n[2]];
  const VIEW=[1,1,1], seen=n=>{ const m=toW(n); return m[0]*VIEW[0]+m[1]*VIEW[1]+m[2]*VIEW[2]>1e-6; };
  // the side outline: the top line, then down the nose, along the sill with an arch over each wheel, up the tail
  const S=[...K.top];
  const arch=bc=>{ const R=r+.04, o=[]; for(let i=0;i<=10;i++){ const t=i/10*Math.PI; o.push([bc+R*Math.cos(t),r+.01+R*Math.sin(t),'arch']); } return o; };
  S.push([L-.06,K.sill]); S.push(...arch(K.wb[1])); S.push(...arch(K.wb[0])); S.push([.04,K.sill]);
  // faces of one solid, each with its local outward normal; painted far to near
  const faces=[], ctr=[0,L/2,.3];
  const face=(V,o={})=>{ const n=newell(V); const c=V.reduce((s,p)=>[s[0]+p[0]/V.length,s[1]+p[1]/V.length,s[2]+p[2]/V.length],[0,0,0]);
    const out=(c[0]-ctr[0])*n[0]+(c[1]-ctr[1])*n[1]+(c[2]-ctr[2])*n[2]<0?n.map(q=>-q):n; if(Math.hypot(...out)<1e-6) return; faces.push({V,n:out,c,...o}); };
  const newell=V=>{ let x=0,y=0,z=0; for(let i=0;i<V.length;i++){ const p=V[i],q=V[(i+1)%V.length]; x+=(p[1]-q[1])*(p[2]+q[2]); y+=(p[2]-q[2])*(p[0]+q[0]); z+=(p[0]-q[0])*(p[1]+q[1]); } const l=Math.hypot(x,y,z)||1; return [x/l,y/l,z/l]; };
  // fill every face that looks at the camera, far to near; then draw only the lines that mean something: the outline (where a seen face
  // meets one that is not), creases sharper than 35 degrees, and open edges. Two faces that are nearly one surface share no line.
  const paint=(list)=>{ list.forEach(f=>{ f.vis=seen(f.n); const m=M(...f.c); f.d=m[0]+m[1]+m[2]; });
    list.filter(f=>f.vis).sort((p,q)=>p.d-q.d).forEach(f=>fpoly(f.V.map(p=>M(...p)),KR,null));
    const E=new Map(), key=p=>p.map(v=>v.toFixed(4)).join();
    list.forEach(f=>f.V.forEach((p,i)=>{ const q=f.V[(i+1)%f.V.length], k=[key(p),key(q)].sort().join('|'); if(!E.has(k)) E.set(k,{p,q,f:[]}); E.get(k).f.push(f); }));
    E.forEach(ed=>{ const [f0,f1]=ed.f; let draw;
      if(!f1) draw=f0.vis; else if(f0.vis!==f1.vis) draw=true; else draw=f0.vis&&(f0.n[0]*f1.n[0]+f0.n[1]*f1.n[1]+f0.n[2]*f1.n[2])<Math.cos(35*Math.PI/180);
      if(draw) sl(M(...ed.p),M(...ed.q),C1); }); };
  // wheels first: the body's arches will frame them. A tyre with its thickness, a rim, a hub, five spokes
  K.wb.forEach(bc=>{ const ring=(a,R)=>{ const o=[]; for(let i=0;i<36;i++){ const t=i/36*6.2832; o.push(M(a,bc+R*Math.cos(t),r+R*Math.sin(t))); } return o; };
    fpoly(ring(w-.16,r),KR,C2); fpoly(ring(w-.03,r),KR,C1); fpoly(ring(w-.03,r*.6),KR,C2); fpoly(ring(w-.03,r*.16),KR,C3);
    for(let k=0;k<5;k++){ const t=k/5*6.2832+.3; sl(M(w-.03,bc+r*.16*Math.cos(t),r+r*.16*Math.sin(t)),M(w-.03,bc+r*.6*Math.cos(t),r+r*.6*Math.sin(t)),C3); } });
  // lower body: two sides and the band round the outline (none inside the arches: that is where the wheels show)
  // the round edges: the outline is grown outward by e and brought in by e across the width, and a bevel joins the two,
  // so the hood, roof line and shoulders turn over instead of meeting at a corner
  const e=.05, ch=S.length-1, chain=[S[ch],...S.slice(0,K.top.length+1)];      // the outline from the tail's sill, over the top, to the nose's sill
  const nrm=(p,q)=>{ const db=q[0]-p[0], dz=q[1]-p[1], l=Math.hypot(db,dz)||1; return [dz/l,-db/l]; };   // outward, for an outline drawn tail to nose over the top
  const off=chain.map((p,i)=>{ const a0=i>0?nrm(chain[i-1],p):null, a1=i<chain.length-1?nrm(p,chain[i+1]):null, n=a0&&a1?[a0[0]+a1[0],a0[1]+a1[1]]:(a0||a1), l=Math.hypot(...n)||1,
    k=a0&&a1?Math.min(1.6,1/Math.max(.4,(n[0]*a0[0]+n[1]*a0[1])/l)):1; return [p[0]-n[0]/l*e*k, p[1]-n[1]/l*e*k]; });
  const body=[]; face(S.map(p=>[ w,p[0],p[1]])); face(S.map(p=>[-w,p[0],p[1]]));
  for(let i=0;i<chain.length-1;i++){ const p=chain[i], q=chain[i+1], P2=off[i], Q2=off[i+1];
    face([[-(w-e),P2[0],P2[1]],[w-e,P2[0],P2[1]],[w-e,Q2[0],Q2[1]],[-(w-e),Q2[0],Q2[1]]]);
    [1,-1].forEach(sg=>face([[sg*w,p[0],p[1]],[sg*w,q[0],q[1]],[sg*(w-e),Q2[0],Q2[1]],[sg*(w-e),P2[0],P2[1]]])); }
  body.push(...faces.splice(0)); paint(body);
  // the glasshouse: a narrower frustum on the belt line, raked front and back
  const G=K.gh, gb=[[-G.w0,G.b0,G.z0],[G.w0,G.b0,G.z0],[G.w0,G.b1,G.z0],[-G.w0,G.b1,G.z0]], gt=[[-G.w1,G.t0,G.z1],[G.w1,G.t0,G.z1],[G.w1,G.t1,G.z1],[-G.w1,G.t1,G.z1]];
  ctr[2]=(G.z0+G.z1)/2;
  for(let i=0;i<4;i++){ const j=(i+1)%4; face([gb[i],gb[j],gt[j],gt[i]],{part:['tail','side','nose','far'][i]}); } face(gt,{part:'roof'});
  const gh=faces.splice(0); paint(gh);
  // glass, let into the glasshouse faces it can be seen on
  const inset=(Q,m)=>{ const c=Q.reduce((s,p)=>[s[0]+p[0]/Q.length,s[1]+p[1]/Q.length,s[2]+p[2]/Q.length],[0,0,0]); return Q.map(p=>p.map((v,i)=>v+(c[i]-v)*m)); };
  const lerp3=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
  gh.forEach(f=>{ if(!seen(f.n)) return;
    if(f.part==='nose'||f.part==='tail') fpoly(inset(f.V,.12).map(p=>M(...p)),KR,C2);
    if(f.part==='side'){ const [p0,p1,p2,p3]=f.V;                // belt rear, belt front, roof front, roof rear
      const at=(b,top)=>{ const e0=top?p3:p0, e1=top?p2:p1, t=(b-e0[1])/(e1[1]-e0[1]); return lerp3(e0,e1,t); };
      const bp=K.bpil, g=.035, rise=.05;
      const win=(b0,b1)=>{ const lo0=at(b0,0), lo1=at(b1,0), hi0=at(Math.max(b0,p3[1]+.01),1), hi1=at(Math.min(b1,p2[1]-.01),1);
        fpoly([lo0,lo1,hi1,hi0].map(p=>M(p[0],p[1],p[2]+(p[2]<G.z0+.01?rise:-.03))),KR,C2); };
      win(K.quarter?K.quarter:G.b0+.09,bp-g); win(bp+g,G.b1-.12);
      if(K.quarter) win(G.b0+.09,K.quarter-.06); } });
  // side details on the seen flank: door shut lines, handles, a sill line, the mirror
  const zb=Math.min(...K.top.slice(4,6).map(p=>p[1]))-.03;
  // a line on the flank stops where it meets a wheel arch, so nothing crosses a wheel
  const archTop=b=>{ const R=r+.04; let z=K.sill+.06; K.wb.forEach(bc=>{ const d=Math.abs(b-bc); if(d<R) z=Math.max(z,r+.01+Math.sqrt(R*R-d*d)+.02); }); return z; };
  K.doors.forEach(b=>{ const z0=archTop(b); if(z0<zb-.05) sl(M(w,b,zb),M(w,b,z0),C3); });
  [K.doors[0]+.12,K.doors[1]+.12].forEach(b=>sl(M(w,b,zb-.06),M(w,b+.09,zb-.06),C2));
  { const R=r+.06; sl(M(w,K.wb[0]+R,K.sill+.07),M(w,K.wb[1]-R,K.sill+.07),C4); }   // the sill line, between the arches only
  { const b=G.b1-.06; blk(...(()=>{ const p=M(w,b-.06,G.z0+.02), q=M(w+.06,b,G.z0+.07); return [Math.min(p[0],q[0]),Math.min(p[1],q[1]),p[2],Math.max(p[0],q[0]),Math.max(p[1],q[1]),q[2]]; })(),{stroke:C2}); }
  // the end the camera sees: lamps and grille at the nose, lamps and plate at the tail
  const noseSeen=seen([0,1,0]), tailSeen=seen([0,-1,0]), zl=K.top[K.top.length-3][1]-.04;
  if(noseSeen){ [-1,1].forEach(s=>fpoly([M(s*(w-.05),L-.02,zl-.06),M(s*(w-.2),L-.01,zl-.06),M(s*(w-.2),L,zl),M(s*(w-.05),L-.01,zl+.01)],KR,C2));
    fpoly([M(-.16,L+.003,zl-.17),M(.16,L+.003,zl-.17),M(.16,L+.003,zl-.07),M(-.16,L+.003,zl-.07)],KR,C2); }
  if(tailSeen){ const zt=K.top[1][1]-.06; [-1,1].forEach(s=>fpoly([M(s*(w-.03),-.003,zt-.05),M(s*(w-.18),-.003,zt-.05),M(s*(w-.18),-.003,zt+.02),M(s*(w-.03),-.003,zt+.02)],KR,C2));
    fpoly([M(-.11,-.003,zt-.18),M(.11,-.003,zt-.18),M(.11,-.003,zt-.1),M(-.11,-.003,zt-.1)],KR,C3); }
}

/* ---------- a car, shaped like one (v3) ----------
   Built the way Mai builds her assets: straight planes, and every rounded corner a true arc of a set radius.
   Body: its side profile (straight runs, filleted corners, arches over the wheels) pushed across the width.
   Glasshouse: its own profile, pushed across a narrower width, standing straight up (no lean, so the windows sit square).
   Faces are filled far to near; lines are drawn only on the outline, real creases and open edges.
   Local frame: a across (+ = the side the camera sees), b along from the tail (0) to the nose, z up. */
const CAR3={
  // a five-door hatchback: no boot, the hatch glass runs down to a short tail, the glasshouse nearly as wide as the body. lite: fewer details
  hatch:{w:.44, r:.2, wb:[.46,1.7], sill:.2, lite:true, noArch:true,
    body:[[0,.2,0],[0,.5,.05],[1.54,.5,0],[2.13,.45,.08],[2.15,.2,0]],          // the bottom is one level line from tail to nose, at the wheels' centres
    gh:[[.02,.5,0],[.28,.85,.06],[1.28,.86,.07],[1.56,.5,0]], gw:.415, bp:1.08, doors:[.71,1.08,1.48]},   // two doors of one length, split midway between the arches
  sedan:{w:.46, r:.19, wb:[.55,1.9], sill:.13,
    body:[[0,.17,.05],[0,.45,.09],[1.62,.48,0],[2.36,.42,.11],[2.38,.17,.05]],            // tail bottom, tail top, windshield base, nose top, nose bottom: [b, z, fillet radius]
    gh:[[.64,.48,0],[.98,.76,.08],[1.3,.76,.08],[1.64,.48,0]], gw:.41, bp:1.14, doors:[.8,1.14,1.6]},
  suv:{w:.48, r:.21, wb:[.58,1.96], sill:.18,
    body:[[0,.21,.05],[0,.6,.06],[1.72,.62,0],[2.44,.55,.11],[2.47,.22,.05]],
    gh:[[.05,.6,0],[.1,1.0,.07],[1.38,1.0,.08],[1.74,.6,0]], gw:.45, bp:1.12, doors:[.86,1.12,1.66], qp:.58}};
// round each corner of an open run of points with a true arc of its radius
function fillet(pts){ const out=[]; pts.forEach((p,i)=>{ const rr=p[2]||0, a=pts[i-1], b=pts[i+1];
    if(!rr||!a||!b){ out.push([p[0],p[1]]); return; }
    const u=[a[0]-p[0],a[1]-p[1]], v=[b[0]-p[0],b[1]-p[1]], lu=Math.hypot(...u), lv=Math.hypot(...v); u[0]/=lu; u[1]/=lu; v[0]/=lv; v[1]/=lv;
    const th=Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]))), t=rr/Math.tan(th/2);
    const p1=[p[0]+u[0]*t,p[1]+u[1]*t], p2=[p[0]+v[0]*t,p[1]+v[1]*t], bis=[u[0]+v[0],u[1]+v[1]], lb=Math.hypot(...bis), d=rr/Math.sin(th/2);
    const C=[p[0]+bis[0]/lb*d,p[1]+bis[1]/lb*d], a1=Math.atan2(p1[1]-C[1],p1[0]-C[0]); let a2=Math.atan2(p2[1]-C[1],p2[0]-C[0]);
    let da=a2-a1; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI;
    const n=Math.max(3,Math.ceil(Math.abs(da)/(Math.PI/14))); for(let k=0;k<=n;k++){ const t2=a1+da*k/n; out.push([C[0]+rr*Math.cos(t2),C[1]+rr*Math.sin(t2)]); } });
  return out; }
function car3(dir,u,v,kind='sedan'){
  const K=CAR3[kind], M=frameOf(dir,u,v), w=K.w, r=K.r;
  const O=M(0,0,0), ax=M(1,0,0).map((q,i)=>q-O[i]), bx=M(0,1,0).map((q,i)=>q-O[i]);
  const seen=n=>n[0]*(ax[0]+ax[1])+n[1]*(bx[0]+bx[1])+n[2]>1e-6;          // a face is seen if it looks toward the camera, which sits along (1, 1, 1)
  const depth=p=>{ const m=M(...p); return m[0]+m[1]+m[2]; };
  const newell=V=>{ let x=0,y=0,z=0; for(let i=0;i<V.length;i++){ const p=V[i],q=V[(i+1)%V.length]; x+=(p[1]-q[1])*(p[2]+q[2]); y+=(p[2]-q[2])*(p[0]+q[0]); z+=(p[0]-q[0])*(p[1]+q[1]); } const l=Math.hypot(x,y,z)||1; return [x/l,y/l,z/l]; };
  // a solid from a closed side outline pushed from -hw to +hw; edges flagged 'open' get no band (the wheel arches)
  function solid(S,hw,skip){ const F=[], cz=S.reduce((s,p)=>s+p[1],0)/S.length, cb=S.reduce((s,p)=>s+p[0],0)/S.length;
    const add=(V,kind)=>{ let n=newell(V); const c=V.reduce((s,p)=>[s[0]+p[0]/V.length,s[1]+p[1]/V.length,s[2]+p[2]/V.length],[0,0,0]);
      if((c[0])*n[0]+(c[1]-cb)*n[1]+(c[2]-cz)*n[2]<0) n=n.map(q=>-q); F.push({V,n,c,kind}); };
    add(S.map(p=>[hw,p[0],p[1]]),'side'); add(S.map(p=>[-hw,p[0],p[1]]),'far');
    for(let i=0;i<S.length;i++){ const p=S[i], q=S[(i+1)%S.length]; if(skip(p,q,i)) continue; add([[-hw,p[0],p[1]],[hw,p[0],p[1]],[hw,q[0],q[1]],[-hw,q[0],q[1]]],'band'); }
    return F; }
  function paint(F){ F.forEach(f=>{ f.vis=seen(f.n); f.d=depth(f.c); });
    F.filter(f=>f.vis).sort((p,q)=>p.d-q.d).forEach(f=>fpoly(f.V.map(p=>M(...p)),KR,null));
    const E=new Map(), key=p=>p.map(x=>x.toFixed(4)).join();
    F.forEach(f=>f.V.forEach((p,i)=>{ const q=f.V[(i+1)%f.V.length], k=[key(p),key(q)].sort().join('|'); if(!E.has(k)) E.set(k,{p,q,f:[]}); E.get(k).f.push(f); }));
    E.forEach(e=>{ const [f0,f1]=e.f; const draw=!f1?f0.vis:(f0.vis!==f1.vis||(f0.vis&&f0.n[0]*f1.n[0]+f0.n[1]*f1.n[1]+f0.n[2]*f1.n[2]<Math.cos(30*Math.PI/180)));
      if(draw) sl(M(...e.p),M(...e.q),C1); }); }
  // the body's side outline: tail, over the top, nose, then back along the sill with an arch over each wheel
  const top=fillet(K.body), R=r+.04, S=[...top];
  const arch=bc=>{ const o=[]; for(let i=0;i<=16;i++){ const t=i/16*Math.PI; o.push([bc+R*Math.cos(t),r+.02+R*Math.sin(t),1]); } return o; };
  if(!K.noArch) K.wb.slice().reverse().forEach(bc=>{ S.push([bc+R,K.sill,1]); S.push(...arch(bc)); S.push([bc-R,K.sill,1]); });   // with noArch the body simply covers the top half of each wheel, as in Mai's vehicles   // each arch stands on the sill with straight legs, so the bottom stays level   // straight from the nose's foot along the sill to the arches and on to the tail's foot
  // wheels first, so the body's arches frame them: the tyre's back face, its front face, the rim, the hub, five spokes
  K.wb.forEach(bc=>{ const ring=(a,Rr)=>{ const o=[]; for(let i=0;i<40;i++){ const t=i/40*6.2832; o.push(M(a,bc+Rr*Math.cos(t),r+Rr*Math.sin(t))); } return o; };
    if(K.lite){ fpoly(ring(w-.14,r),KR,C1); fpoly(ring(w-.02,r),KR,C1); const h=ring(w-.02,r*.34); g.beginPath(); h.forEach((p,i)=>{ const q=P(...p); i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]); }); g.closePath(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.stroke(); return; }   // Mai's wheel: the tyre, a sliver of its back edge for thickness, the hub; the body hides the top half   // Mai's wheel: a tyre with its thickness and a small hub, nothing else
    fpoly(ring(w-.2,r),KR,C2); fpoly(ring(w-.05,r),KR,C1); fpoly(ring(w-.05,r*.62),KR,C2); fpoly(ring(w-.05,r*.17),KR,C3);
    for(let k=0;k<5;k++){ const t=k/5*6.2832+.31; sl(M(w-.05,bc+r*.17*Math.cos(t),r+r*.17*Math.sin(t)),M(w-.05,bc+r*.62*Math.cos(t),r+r*.62*Math.sin(t)),C3); } });
  paint(solid(S,w,(p,q)=>p[2]===1||q[2]===1));
  // the glasshouse, standing on the belt
  const G=fillet(K.gh), Gs=[...G];
  paint(solid(Gs,K.gw,(p,q,i)=>i===Gs.length-1));
  // glass: the side windows are the glasshouse outline brought in by a frame, cut by the pillars; the screens are the sloped faces brought in
  const raw=K.gh.map(p=>[p[0],p[1]]), inset=(poly,m)=>{ const n=poly.length, L=[];
    for(let i=0;i<n;i++){ const p=poly[i], q=poly[(i+1)%n], d=[q[0]-p[0],q[1]-p[1]], l=Math.hypot(...d), nn=[-d[1]/l,d[0]/l]; L.push([[p[0]+nn[0]*m,p[1]+nn[1]*m],d]); }
    const X=(A,B)=>{ const [p,d]=A,[q,e]=B, den=d[0]*e[1]-d[1]*e[0], t=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/den; return [p[0]+d[0]*t,p[1]+d[1]*t]; };
    return L.map((_,i)=>X(L[(i+n-1)%n],L[i])); };
  const area=P2=>P2.reduce((s,p,i)=>{ const q=P2[(i+1)%P2.length]; return s+p[0]*q[1]-q[0]*p[1]; },0);
  const win=inset(area(raw)>0?raw:raw.slice().reverse(),.05);
  const clip=(poly,b,keepBelow)=>{ const o=[]; for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length], ip=keepBelow?p[0]<=b:p[0]>=b, iq=keepBelow?q[0]<=b:q[0]>=b;
    if(ip) o.push(p); if(ip!==iq){ const t=(b-p[0])/(q[0]-p[0]); o.push([b,p[1]+(q[1]-p[1])*t]); } } return o; };
  const g2=.035, cuts=K.qp?[K.qp,K.bp]:[K.bp], panes=[]; let rest=win;
  cuts.forEach(b=>{ panes.push(clip(rest,b-g2,true)); rest=clip(rest,b+g2,false); }); panes.push(rest);
  panes.forEach(pn=>{ if(pn.length>2) fpoly(pn.map(p=>M(K.gw,p[0],p[1])),KR,C2); });
  // the front and rear screens: on the sloped faces of the glasshouse, brought in from their edges
  for(let i=0;i<raw.length-1;i++){ const p=raw[i], q=raw[i+1], db=q[0]-p[0], dz=q[1]-p[1]; if(Math.abs(dz)<.05) continue;
    const n=[0,dz/Math.hypot(db,dz)*(db>0?-1:1)*-1,0]; const nb=db>0?-dz:dz;   // which way this screen looks along the car
    const nrm=[0,(i===0?-1:1)*Math.abs(dz),Math.abs(db)]; if(!seen(nrm)) continue;
    const m=.06, k0=.12, k1=.88, P0=[p[0]+(q[0]-p[0])*k0,p[1]+(q[1]-p[1])*k0], P1=[p[0]+(q[0]-p[0])*k1,p[1]+(q[1]-p[1])*k1];
    fpoly([[-K.gw+m,...P0],[K.gw-m,...P0],[K.gw-m,...P1],[-K.gw+m,...P1]].map(x=>M(...x)),KR,C2); }
  // the flank: door shut lines and a sill line, stopping where they meet an arch; handles; the mirror
  const zb=K.body[2][1]-.03, archTop=b=>{ let z=K.sill+.04; K.wb.forEach(bc=>{ const d=Math.abs(b-bc); if(d<R+.02) z=Math.max(z,r+.02+Math.sqrt(Math.max(0,(R+.02)**2-d*d))+.01); }); return z; };
  K.doors.forEach(b=>{ const z0=archTop(b); if(z0<zb-.05) sl(M(w,b,zb),M(w,b,z0),C3); });
  if(!K.lite){ [K.doors[0]+.1,K.doors[1]+.1].forEach(b=>sl(M(w,b,zb-.07),M(w,b+.1,zb-.07),C2));
  sl(M(w,K.wb[0]+R+.04,K.sill+.06),M(w,K.wb[1]-R-.04,K.sill+.06),C4); }
  { const b=K.gh[3][0]-.06, z=K.gh[3][1]+.03; boxM(M,w,b-.08,z,w+.07,b,z+.06,{stroke:C1}); }   // the mirror: a small block standing off the door
  // the end the camera sees
  const nose=top[top.length-1][0], zl=K.body[3][1]-.11;
  if(seen([0,1,0])){ [-1,1].forEach(s=>fpoly([M(s*(w-.06),nose-.01,zl-.05),M(s*(w-.21),nose,zl-.05),M(s*(w-.21),nose-.01,zl+.02),M(s*(w-.06),nose-.02,zl+.02)],KR,C2));
    if(!K.lite) fpoly([M(-.15,nose+.003,zl-.17),M(.15,nose+.003,zl-.17),M(.15,nose+.001,zl-.08),M(-.15,nose+.001,zl-.08)],KR,C2); }
  if(seen([0,-1,0])){ const zt=K.body[1][1]-.1; [-1,1].forEach(s=>fpoly([M(s*(w-.05),-.003,zt-.05),M(s*(w-.2),-.003,zt-.05),M(s*(w-.2),-.003,zt+.02),M(s*(w-.05),-.003,zt+.02)],KR,C2));
    if(!K.lite) fpoly([M(-.11,-.003,zt-.2),M(.11,-.003,zt-.2),M(.11,-.003,zt-.12),M(-.11,-.003,zt-.12)],KR,C3); }
}

// a car (the box version the scene still uses): a low body and a cabin set back on it, windows let into the cabin, half wheels under the body
function car(dir,u,v){ const M=frameOf(dir,u,v), w=.45, L=2.2, WA=dir[0]==='y'?'x':'y';
  const wh=b=>{ const p=M(w-.02,b,.21); wheel(WA,WA==='x'?p[0]:p[1],WA==='x'?p[1]:p[0],.21,.21); };
  wh(.48); wh(L-.48);
  boxM(M,-w,0,.21,w,L,.6);
  const f=seesFront(dir), c0=f?.5:.65, c1=f?1.5:1.7;
  boxM(M,-w+.05,c0,.6,w-.05,c1,.96,{stroke:C1});
  fpoly([M(w-.05,c0+.1,.66),M(w-.05,(c0+c1)/2-.04,.66),M(w-.05,(c0+c1)/2-.04,.9),M(w-.05,c0+.1,.9)],KR,C2);
  fpoly([M(w-.05,(c0+c1)/2+.04,.66),M(w-.05,c1-.1,.66),M(w-.05,c1-.1,.9),M(w-.05,(c0+c1)/2+.04,.9)],KR,C2);
  if(f) fpoly([M(-w+.12,c1,.66),M(w-.12,c1,.66),M(w-.12,c1,.9),M(-w+.12,c1,.9)],KR,C2);
  else fpoly([M(-w+.12,c0,.66),M(w-.12,c0,.66),M(w-.12,c0,.9),M(-w+.12,c0,.9)],KR,C3);
  sl(M(w,.08,.42),M(w,L-.08,.42),C4); }
// a person: a silhouette made of a few soft shapes (head, torso, two arms, two legs), merged so only the outside edge is drawn.
// Every shape is stroked at twice the line width, then all are filled: the fill hides the inner half of each stroke and every inner line.
// pose 'stand' (arms down) or 'phone' (head a touch down, one forearm raised, a phone in the hand). H: height in cells. flip mirrors it.
function person(x,y,pose='stand',H=1.15,flip=1){ const m=P(x,y,0), u=H*c/8;
  const X=v=>m[0]+flip*v*u, Y=v=>m[1]-v*u;
  // a capsule between two points, as plain points (two half circles joined), so it exports to SVG as it draws
  const cap=(x0,y0,x1,y1,w)=>()=>{ const A=[X(x0),Y(y0)], B=[X(x1),Y(y1)], a=Math.atan2(B[1]-A[1],B[0]-A[0]), r=w*u/2, n=12;
    for(let k=0;k<=n;k++){ const t=a-Math.PI/2+Math.PI*k/n; const p=[B[0]+r*Math.cos(t),B[1]+r*Math.sin(t)]; k?g.lineTo(...p):g.moveTo(...p); }
    for(let k=0;k<=n;k++){ const t=a+Math.PI/2+Math.PI*k/n; g.lineTo(A[0]+r*Math.cos(t),A[1]+r*Math.sin(t)); } g.closePath(); };
  const ball=(x0,y0,r)=>()=>{ g.moveTo(X(x0)+r*u,Y(y0)); g.arc(X(x0),Y(y0),r*u,0,6.2832); };
  // the torso: sloping shoulders, tapering to the hips
  const torso=()=>{ g.moveTo(X(-.74),Y(3.6)); g.lineTo(X(-.9),Y(5.6)); g.quadraticCurveTo(X(-.98),Y(6.22),X(-.42),Y(6.32)); g.lineTo(X(.42),Y(6.32));
    g.quadraticCurveTo(X(.98),Y(6.22),X(.9),Y(5.6)); g.lineTo(X(.74),Y(3.6)); g.closePath(); };
  const phone=pose==='phone', S=[cap(-.36,.22,-.32,3.85,.66), cap(.36,.22,.32,3.85,.66), torso, cap(0,6.1,0,6.55,.42),
    cap(-.9,5.85,-1.06,3.7,.42),                                                                 // far arm, hanging
    phone? cap(.9,5.85,1.0,4.75,.42) : cap(.9,5.85,1.06,3.7,.42),                                 // near arm: hanging, or the upper arm down to the elbow
    phone? ball(.14,6.88,.5) : ball(0,7.0,.52)];                                                  // the head, bowed a little when reading
  // merge: stroke all at twice the width, then fill all, so only the outside edge stays
  g.lineWidth=1; g.strokeStyle=tone(C1); S.forEach(f=>{ g.beginPath(); f(); g.stroke(); });
  g.fillStyle=KR; S.forEach(f=>{ g.beginPath(); f(); g.fill(); }); g.lineWidth=.5;
  if(phone){ const fa=cap(1.0,4.75,.28,5.25,.38); g.beginPath(); fa(); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.stroke();   // the forearm, across the chest, in front
    const o=[X(.2),Y(5.42)], a=-.35*flip, R=([px,py])=>[o[0]+px*Math.cos(a)-py*Math.sin(a), o[1]+px*Math.sin(a)+py*Math.cos(a)];
    g.beginPath(); [[-.2,-.3],[.2,-.3],[.2,.3],[-.2,.3]].map(([px,py])=>R([px*u,py*u])).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p)); g.closePath(); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C2); g.stroke(); }   // the phone in the hand
}

// a street tree, in the hand of Mai's radar ball: a round trunk, a true sphere with two lines of latitude, a square pit in the pavement
function tree(x,y,s=1){ const r=.95*s, zc=.62*s+r;                         // a full round crown on a short trunk: the crown is the tree
  disc(x,y,0,.32*s,KR,C3);
  post(x,y,.09*s,0,zc-r*.7,C2);
  const m=P(x,y,zc), R=1.2247*r*c; g.beginPath(); g.arc(m[0],m[1],R,0,6.2832); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.stroke();
  [-.3,.32].forEach(k=>{ const q=P(x,y,zc+k*r), rr=Math.sqrt(1-k*k)*r; g.beginPath(); g.ellipse(q[0],q[1],1.2247*rr*c,.7071*rr*c,0,.15,Math.PI-.15); g.strokeStyle=tone(C3); g.stroke(); }); }
/* ---------- three more trees, drawn in line ----------
   A crown is a flat outline facing the camera (a round tree looks the same from every side), set on a round trunk over a planting pit.
   Units are cells; the outline is built from a smooth width profile, so the curve is even all round. */
function pit(x,y,s){ disc(x,y,0,.42*s,KR,C2); disc(x,y,0,.32*s,KR,C4); }
// a crown outline in screen space: X(u) is its half width at height fraction u (0 = bottom, 1 = top) of height h, above point m
function crownPath(m,h,X,o={}){ const k=c, n=120, R=[], L=[]; for(let i=0;i<=n;i++){ const u=(1-Math.cos(Math.PI*i/n))/2,   // samples crowd at both ends, so the ends stay round
    w=X(u); R.push([m[0]+w*k*(o.sk||1),m[1]-u*h*k]); L.push([m[0]-w*k,m[1]-u*h*k]); }
  const pts=[...R,...L.reverse()]; g.beginPath(); pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath();
  g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.lineJoin='round'; g.stroke();
  if(o.shade){ g.beginPath(); for(let i=24;i<=n-34;i++){ const u=(1-Math.cos(Math.PI*i/n))/2, w=X(u)*.55; const q=[m[0]+w*k,m[1]-u*h*k]; i===24?g.moveTo(q[0],q[1]):g.lineTo(q[0],q[1]); } g.strokeStyle=tone(C4); g.stroke(); } }   // one soft line on the shaded side, for volume
const egg=(wm)=>u=>wm*Math.sqrt(Math.max(0,1-Math.pow(2*u-1,2)))*(1.06-.16*u);             // full low down, narrower at the top
const cone=(wm,tiers)=>u=>{
  const env=wm*Math.sqrt(Math.max(0,1-u))*Math.sqrt(Math.min(1,u/.14))*(.5+.5*(1-u));      // a teardrop: round at the tip, full low down, turning in round at the bottom
  const ph=tiers*u, wave=Math.pow(Math.abs(Math.sin(Math.PI*ph)),.8)-.5;                    // soft bulges, one per tier, with a gentle notch between
  return env*(1+.13*wave*Math.min(1,u/.2)*Math.min(1,(1-u)/.12)); };
function trunk(x,y,z1,r=.07){ post(x,y,r,0,z1,C2); }
// 1. the egg: a smooth oval crown on a short trunk
function treeEgg(x,y,s=1){ pit(x,y,s); trunk(x,y,1.0*s); const m=P(x,y,.75*s); crownPath(m,1.9*s,egg(.62*s),{shade:true}); }
// a layered crown, drawn as one outline: a round dome on top, then tiers that each swell outward in one convex curve and step in
// by a small notch before the next, and a round bottom. W: half width of the widest tier, H: height, n: tiers. m: screen point of its foot
function layered(m,W,H,n){ const k=c, R=[], q=(p0,p1,p2,steps=14)=>{ for(let i=1;i<=steps;i++){ const t=i/steps, u=1-t; R.push([u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0], u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]]); } };
  const a0=.36*W, dome=a0*1.1, yb=.16*H, top=H-dome, notch=.1*W, dip=.035*H;
  R.push([0,H]); q([0,H],[a0,H],[a0,top]);                                                         // the dome: a round cap
  let x=a0, y=top; for(let i=0;i<n;i++){ const b=W*(.55+.45*(i+1)/n), y1=top-(top-yb)*(i+1)/n;
    if(i>0){ q([x,y],[x-notch*.2,y-dip*.7],[x-notch,y-dip],5); x-=notch; y-=dip; }                     // a soft dent where a tier starts
    q([x,y],[b*1.12,y-(y-y1)*.62],[b*.97,y1]); x=b*.97; y=y1; }                                       // the tier swells out, then turns in at its foot                                                // the tier swells out and down
  q([x,y],[x*.95,0],[0,0]);                                                                        // a round bottom
  const P2=[...R.map(p=>[m[0]+p[0]*k,m[1]-p[1]*k]), ...R.slice().reverse().map(p=>[m[0]-p[0]*k,m[1]-p[1]*k])];
  g.beginPath(); P2.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.lineJoin='round'; g.stroke(); }
// 2. the cone: a tall crown in soft tiers
function treeCone(x,y,s=1){ pit(x,y,s); trunk(x,y,1.0*s); const m=P(x,y,.85*s); layered(m,.62*s,2.4*s,3); }
// 3. the branched cone: a main crown up high, two small crowns on curved branches either side
function treeBranch(x,y,s=1){ pit(x,y,s); trunk(x,y,1.6*s,.075);
  const side=(dir,zb,len,h,w)=>{ const a=P(x,y,zb), b=[a[0]+dir*len*c,a[1]-.18*c]; g.beginPath(); g.moveTo(a[0],a[1]); g.quadraticCurveTo(a[0]+dir*len*.55*c,a[1]+.06*c,b[0],b[1]); g.strokeStyle=tone(C2); g.lineWidth=.5; g.stroke();
    layered([b[0],b[1]+.15*c],w,h,2); };
  side(-1,.95*s,.95*s,1.2*s,.4*s); side(1,1.1*s,.8*s,1*s,.33*s);   // the side crowns stand clear of the main one
  const m=P(x,y,1.4*s); layered(m,.66*s,2.6*s,4); }
// a pine: three true cones stacked. Each tier is drawn as its silhouette from the camera: the two lines from the tip that just touch
// its round base, and the front half of that base. Drawn bottom tier first, so each tier above laps over the one below it.
function cone3(x,y,zb,zt,r){ const ap=P(x,y,zt), e=P(x,y,zb), rx=1.2247*r*c, ry=.7071*r*c, pts=[];
  for(let i=0;i<=360;i++){ const t=i/360*6.2832; pts.push([e[0]+rx*Math.cos(t),e[1]+ry*Math.sin(t),t]); }
  const ang=p=>Math.atan2(p[0]-ap[0],p[1]-ap[1]); let L=pts[0],R=pts[0]; pts.forEach(p=>{ if(ang(p)>ang(L)) L=p; if(ang(p)<ang(R)) R=p; });   // the two touching points
  g.beginPath(); g.moveTo(ap[0],ap[1]); g.lineTo(L[0],L[1]); let t0=L[2], t1=R[2]; if(t1<t0) t1+=6.2832;
  for(let k=0;k<=60;k++){ const t=t0+(t1-t0)*k/60; g.lineTo(e[0]+rx*Math.cos(t),e[1]+ry*Math.sin(t)); }   // the front of the base, the side nearer the camera
  g.closePath(); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.lineJoin='round'; g.stroke(); }
function treePine(x,y,s=1){ post(x,y,.09*s,0,1.1*s,C2);
  [[.9,2.7,.92],[1.75,3.45,.74],[2.55,4.6,.55]].forEach(([zb,zt,r])=>cone3(x,y,zb*s,zt*s,r*s)); }
// a cut cone: its outline is the hull of its two round ends, as the camera sees them; the flat top shows whole
function hull2(P2){ P2=P2.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]), lo=[], up=[];
  P2.forEach(p=>{ while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); });
  P2.slice().reverse().forEach(p=>{ while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0) up.pop(); up.push(p); });
  return lo.slice(0,-1).concat(up.slice(0,-1)); }
function frustum(x,y,zb,zt,rb,rt,shade=true){ const E=(z,r,t)=>{ const e=P(x,y,z); return [e[0]+1.2247*r*c*Math.cos(t), e[1]+.7071*r*c*Math.sin(t)]; }, pts=[];
  for(let i=0;i<180;i++){ const t=i/180*6.2832; pts.push(E(zb,rb,t),E(zt,rt,t)); }
  const H=hull2(pts); g.beginPath(); H.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.lineJoin='round'; g.stroke();
  const e=P(x,y,zt); g.beginPath(); g.ellipse(e[0],e[1],1.2247*rt*c,.7071*rt*c,0,0,6.2832); g.strokeStyle=tone(C1); g.stroke();      // the flat top
  if(shade){ const t=.85, a=E(zt,rt,t), b=E(zb,rb,t); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.strokeStyle=tone(C4); g.stroke(); } }   // where the shaded side begins
// a tree with a crown like a lampshade: a cut cone on a straight trunk with one twig, standing on a round bed of grass
function treeShade(x,y,s=1){ disc(x,y,0,.62*s,KR,C1); disc(x,y,0,.36*s,KR,C3);
  const a=P(x,y,.36*s), b=P(x-.2*s,y+.2*s,.64*s); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.strokeStyle=tone(C2); g.lineWidth=.5; g.stroke();   // the twig, short, low on the trunk; drawn first so the trunk covers its root
  post(x,y,.08*s,0,1.5*s,C2);
  frustum(x,y,1.45*s,3.55*s,.82*s,.36*s); }
// a ball crown: a true sphere's outline, with one soft line on its far side where the light turns to shade
function ball(m,r){ const R=1.2247*r*c; g.beginPath(); g.arc(m[0],m[1],R,0,6.2832); g.fillStyle=KR; g.fill(); g.strokeStyle=tone(C1); g.lineWidth=.5; g.stroke();
  g.save(); g.beginPath(); g.arc(m[0],m[1],R-.5,0,6.2832); g.clip();
  g.beginPath(); g.arc(m[0]-.22*R,m[1]-.22*R,R*.92,-.35,2.0); g.strokeStyle=tone(C4); g.stroke(); g.restore(); }   // the shade line, curving round the lower right
// a tree with a ball crown and a small second ball to one side, two twigs on the trunk, on a round bed of grass
function treeBall(x,y,s=1){ disc(x,y,0,.62*s,KR,C1); disc(x,y,0,.36*s,KR,C3);
  [[-1,.55,.9],[1,.75,1.05]].forEach(([d,z0,z1])=>{ const a=P(x,y,z0*s), b=P(x+d*.14*s,y-d*.14*s,z1*s); g.beginPath(); g.moveTo(a[0],a[1]); g.lineTo(b[0],b[1]); g.strokeStyle=tone(C2); g.lineWidth=.5; g.stroke(); });   // two twigs, drawn first so the trunk covers their roots
  post(x,y,.08*s,0,1.75*s,C2);
  ball(P(x,y,2.55*s),.8*s);                                     // the main crown
  ball(P(x+.42*s,y-.42*s,1.6*s),.42*s); }                        // the small one, lower and to the right, in front of the trunk
// a bus shelter on the front pavement, open to the road: roof, back glass, a stop sign
function shelter(x,y){ blk(x-1.4,y+.35,1.6,x+1.4,y+.95,1.7,{stroke:C1});
  fpoly([[x-1.3,y+.9,.1],[x+1.3,y+.9,.1],[x+1.3,y+.9,1.6],[x-1.3,y+.9,1.6]],null,C2);
  sl([x-1.3,y+.4,0],[x-1.3,y+.4,1.6],C2); sl([x+1.3,y+.4,0],[x+1.3,y+.4,1.6],C2);
  sl([x+1.9,y,0],[x+1.9,y,2.1],C1); blk(x+1.8,y-.12,1.7,x+2,y+.12,2.3,{stroke:C1}); }
// a traffic signal on a corner: pole, arm over the road, three lamps; lit = which lamp shows (0 top)
function signal(x,y,dir,lit){ sl([x,y,0],[x,y,3.1],C1);
  const arm=dir==='-y'?[x,y-1.6]:dir==='+x'?[x+1.6,y]:dir==='-x'?[x-1.6,y]:[x,y+1.6], [ax,ay]=arm, hw=.17, z0=2.0, z1=3.0;
  sl([x,y,3.1],[ax,ay,3.1],C1); sl([ax,ay,3.1],[ax,ay,z1],C1);                               // the arm, and the short hanger to the head
  blk(ax-hw,ay-hw,z0,ax+hw,ay+hw,z1,{stroke:C1});
  // the lamps lie on the face the camera sees: a true circle in that face's plane, so it leans with the face. A small hood over each.
  const alongY=dir==='-y'||dir==='+y', F=(u,z)=>alongY?[ax+hw,ay+u,z]:[ax+u,ay+hw,z];
  for(let i=0;i<3;i++){ const zc=z1-.17-i*.33, r=.1, ring=[], ring2=[];
    for(let k=0;k<40;k++){ const t=k/40*6.2832; ring.push(F(r*Math.cos(t),zc+r*Math.sin(t))); ring2.push(F(r*.62*Math.cos(t),zc+r*.62*Math.sin(t))); }
    const on=i===lit; fpoly(ring,KR,C1);
    if(on) fpoly(ring2,i===0?OR:C1,null); else fpoly(ring2,KR,C3);
    const h0=F(-r,zc+r+.02), h1=F(r,zc+r+.02); sl(h0,h1,C2); } }
function lamp(x,y){ sl([x,y,0],[x,y,2.8],C2); sl([x,y,2.8],[x,y+.8,2.95],C2); blk(x-.12,y+.7,2.8,x+.12,y+1,2.92,{stroke:C2}); }
// a quay crane: a portal on four legs, an A-frame on top, a narrow boom reaching out over the water held by two stays, the driver's cab under it
function crane(x,y){ const zp=4.2, zb=5.4, za=8.2, w=.45;
  [[x-1.3,y-1.3],[x+1.3,y-1.3],[x-1.3,y+1.3],[x+1.3,y+1.3]].forEach(p=>blk(p[0]-.12,p[1]-.12,0,p[0]+.12,p[1]+.12,zp,{stroke:C1}));
  blk(x-1.45,y-1.45,zp,x+1.45,y-1.15,zp+.35,{stroke:C1}); blk(x-1.45,y+1.15,zp,x+1.45,y+1.45,zp+.35,{stroke:C1});
  blk(x-1.45,y-1.45,zp+.35,x+1.45,y+1.45,zb-.1,{stroke:C1});
  sl([x,y-1.2,zb],[x,y-.2,za],C1); sl([x,y+1.2,zb],[x,y+.2,za],C1);
  sl([x,y,za],[x,y-9,zb+.25],C2); sl([x,y,za],[x,y+3.2,zb+.25],C2);
  blk(x-w,y-9,zb,x+w,y+3.2,zb+.28,{stroke:C1});
  blk(x-.55,y-3.2,zb-.75,x+.55,y-2.2,zb,{stroke:C1});
  sl([x,y-7.6,zb],[x,y-7.6,2.4],C3); blk(x-.4,y-7.95,1.95,x+.4,y-7.25,2.4,{stroke:C2}); }

/* ---------- the ground ---------- */
/* ---------- Mai's edited drawings replace mine (strata-smart-citites-edited) ---------- */
const BUSF={x:'bus-eastbound','x-':'bus-westbound-from-behind',y:'bus-depot-along-y'};
function bus(dir,u,v,o={}){ A(o.hero?'bus-line-31':BUSF[dir]||'bus-depot-along-y',u,v); }
const CARF={x:'car-hatchback-eastbound','x-':'car-hatchback-westbound-from-behind',y:'car-hatchback-cross-toward','y-':'car-hatchback-cross-away'};
function car3(dir,u,v){ A(CARF[dir],u,v); }
function shelter(x,y){ A('bus-shelter',x,y); }
function lamp(x,y){ A('street-lamp',x,y); }
function crane(x,y){ A('quay-crane',x,y); }
const SIGF={'-y':'traffic-signal-red-facing-y','+x':'traffic-signal-green-arm-x','+y':'traffic-signal-red-arm-y','-x':'traffic-signal-green-arm-minus-x'};
function signal(x,y,dir){ A(SIGF[dir],x,y); }
function treePine(x,y,s=1){ A('tree-pine',x,y,s); }
function treeShade(x,y,s=1){ A('tree-lampshade',x,y,s); }
function treeBall(x,y,s=1){ A('tree-ball',x,y,s); }
function walker(x,y,i,m){ A('walker-'+(1+i%9)+(m?'-m':''),x,y); }

/* ---------- the grid: new drawings, same hand ---------- */
// a wire that sags between two points (world), drawn as a smooth run of short segments
function wire(a,b,sag=.32,col=C3){ const n=14; g.beginPath(); for(let i=0;i<=n;i++){ const t=i/n, q=P(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)-sag*4*t*(1-t)); i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]); }
  g.strokeStyle=tone(col); g.lineWidth=.5; g.lineJoin='round'; g.stroke(); }
const wpt=(a,b,t,sag=.32)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)-sag*4*t*(1-t)];
// a wooden distribution pole; its crossarm runs across the line: arms 'y' for a line along x, 'x' for a line along y
const PH=3.2, AW=.36;
function pole(x,y,arms='y',h=PH){ post(x,y,.065,0,h,C2);
  (arms.includes('y')?[[0,-1],[0,1]]:[]).concat(arms.includes('x')?[[-1,0],[1,0]]:[]).forEach(([dx,dy])=>{ sl([x,y,h-.18],[x+dx*(AW+.12),y+dy*(AW+.12),h-.18],C2); post(x+dx*AW,y+dy*AW,.028,h-.18,h-.02,C2); }); }
const tip=(x,y,dx,dy,h=PH)=>[x+dx*AW,y+dy*AW,h-.02];
// a lattice pylon. The line runs along x here, so its arms reach across y. Q maps (across, along, z) to the world.
function pylon(x,y,h=9.5,along='y'){ const B=.8, T=.25, zt=h-1.8, Q=(u,v,z)=>along==='x'?[x+v,y+u,z]:[x+u,y+v,z], leg=(su,sv)=>sl(Q(su*B,sv*B,0),Q(su*T,sv*T,zt),C1);
  leg(-1,-1); leg(1,-1); leg(-1,1); leg(1,1);
  // bracing on the two faces the camera sees, the cross-arms, the peak
  for(let i=0;i<6;i++){ const z0=i*zt/6, z1=(i+1)*zt/6, w0=lerp(B,T,z0/zt), w1=lerp(B,T,z1/zt);
    sl(Q(w0,-w0,z0),Q(w1,w1,z1),C2); sl(Q(w0,w0,z0),Q(w1,-w1,z1),C2); sl(Q(-w0,w0,z0),Q(w1,w1,z1),C2); sl(Q(w0,w0,z0),Q(-w1,w1,z1),C2);
    sl(Q(w1,-w1,z1),Q(w1,w1,z1),C2); sl(Q(-w1,w1,z1),Q(w1,w1,z1),C2); }
  [h-3.8,h-2.4].forEach((z,i)=>{ const L=i?1.7:2.3; sl(Q(-L,0,z),Q(L,0,z),C1); sl(Q(-L,.2,z),Q(L,.2,z),C1);
    sl(Q(-L,0,z),Q(-T,0,z-.8),C2); sl(Q(L,0,z),Q(T,0,z-.8),C2);
    [-1,1].forEach(sg=>sl(Q(sg*(L-.1),0,z),Q(sg*(L-.1),0,z-.5),C2)); });
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>sl(Q(a*T,b*T,zt),Q(0,0,h),C1)); }
const ptip=(x,y,i,s,h=9.5)=>[x+s*(i?1.6:2.2),y,(i?h-2.4:h-3.8)-.5];
const PYL=[[-40.5,-23],[-40.5,-13.6]];
function lineIn(){ const [a,b]=PYL;
  // spans in from beyond the left edge of the frame, between the pylons, and on to the substation's gantry
  [0,1].forEach(i=>[-1,1].forEach(s=>wire([a[0]+s*(i?1.6:2.2),a[1]-10,(i?7.1:5.7)-.5],ptip(...a,i,s),.7,C3)));
  pylon(...a);
  [0,1].forEach(i=>[-1,1].forEach(s=>wire(ptip(...a,i,s),ptip(...b,i,s),.7,C3)));
  pylon(...b);
  // the last span angles across to the substation's gantry
  [0,1].forEach(i=>[-1,1].forEach(s=>wire(ptip(...b,i,s),[-35.7+s*(i?.9:1.6),-11.2,4.75],.4,C3))); }
// the primary substation: fenced yard, gantry, busbar, two transformers, a control house
const SB={x0:-38,y0:-12,x1:-26,y1:-3};
function transformer(x0,y0,x1,y1){ blk(x0-.1,y0-.1,0,x1+.1,y1+.1,.25,{stroke:C2}); blk(x0,y0,.25,x1,y1,2,{});
  for(let x=x0+.18;x<x1-.1;x+=.22) sl([x,y1,.45],[x,y1,1.8],C3);                                   // cooling fins
  for(let y=y0+.25;y<y1-.1;y+=.25) sl([x1,y,.45],[x1,y,1.8],C3);
  blk(x0+.2,y0+.15,2,x1-.2,y0+.55,2.45,{stroke:C2});                                                 // conservator
  [.25,.5,.75].forEach(f=>post(lerp(x0,x1,f),lerp(y0,y1,.65),.07,2,2.75,C2)); }
function substation(){ const {x0,y0,x1,y1}=SB, pos=[];
  // gantry the incoming line lands on, and the busbar it feeds
  [-37.6,-33.8].forEach(x=>post(x,-11.2,.09,0,5,C2)); blk(-37.8,-11.3,4.75,-33.6,-11.1,4.95,{stroke:C1});
  [-36,-32,-28].forEach(x=>post(x,-9,.06,0,3.4,C2)); sl([-36.4,-9,3.4],[-27.6,-9,3.4],C1); sl([-36.4,-9.3,3.4],[-27.6,-9.3,3.4],C2);
  [-36,-35.4].forEach(x=>sl([x,-11.2,4.75],[x,-9,3.4],C3));
  transformer(-36.2,-7.2,-33.8,-5.4); transformer(-31.6,-7.2,-29.2,-5.4);
  sl([-35,-9,3.4],[-35,-6.3,2.7],C3); sl([-30.4,-9,3.4],[-30.4,-6.3,2.7],C3);
  blk(-28.4,-6.6,0,-26.4,-4.2,1.9,{}); fpoly([[-26.4,-5.7,0],[-26.4,-5,0],[-26.4,-5,1.2],[-26.4,-5.7,1.2]],KR,C2);
  // the fence round it all: posts every 1.5, two rails
  for(let x=x0;x<=x1+.01;x+=1.5) [y0,y1].forEach(y=>post(x,y,.03,0,1.4,C3));
  for(let y=y0;y<=y1+.01;y+=1.5) [x0,x1].forEach(x=>post(x,y,.03,0,1.4,C3));
  [[x0,y1],[x1,y1]].forEach(()=>{}); [.25,1.4].forEach(z=>{ sl([x0,y1,z],[x1,y1,z],C3); sl([x1,y0,z],[x1,y1,z],C3); sl([x0,y0,z],[x1,y0,z],C4); sl([x0,y0,z],[x0,y1,z],C4); });
  // the feeder leaves on a terminal pole at the gate
  pole(-25.2,-3.6,'xy'); wire([-27.4,-5.5,1.9],tip(-25.2,-3.6,-1,0),.15,C3); }
// the feeder on the back pavement: poles along x, two conductors
const FY=-.6, FX=[-25.2,-18,-11,-4,2,12.6,18,23.4];
const FPT=[[-25.2,-3.6],...FX.slice(1).map(x=>[x,FY])];
function feeder(){ FX.forEach((x,i)=>{ const y=i?FY:-3.6; if(i) pole(x,y,(x===12.6||x===23.4)?'xy':i?'y':'xy'); });
  for(let i=1;i<FPT.length;i++){ const a=FPT[i-1], b=FPT[i];
    if(i===1){ [-1,1].forEach(s=>wire(tip(...a,0,s),tip(...b,0,s),.2)); }
    else [-1,1].forEach(s=>wire(tip(...a,0,s),tip(...b,0,s))); } }
// spans that cross the road to the two transformers' poles
const LV1=[[12.6,5.6],[12.6,9.1],[12.6,13.5],[12.6,17.9]], LV2=[[23.4,5.6],[23.4,9.1],[23.4,13.5],[23.4,17.9]];
function roadSpan(x){ [-1,1].forEach(s=>wire(tip(x,FY,s,0),tip(x,5.6,s,0),.28)); }
// the low-voltage line down a lane, and a service drop to each house
function lvLine(L,houses){ L.forEach(([x,y],i)=>pole(x,y,'x',3));
  for(let i=1;i<L.length;i++) [-1,1].forEach(s=>wire(tip(...L[i-1],s,0,3),tip(...L[i],s,0,3),.22));
  L.slice(1).forEach(([x,y])=>houses.forEach(hx=>wire(tip(x,y,hx<x?-1:1,0,3),[hx,y,1.3],.12,C4))); }
// the tie between the two lines: open in normal running; grid control closes it in s4
function tie(){ wire([12.6,5.6,3.05],[23.4,5.6,3.05],.3,C4); }
// a pad-mounted distribution transformer; TX-218's top is the scene's one orange surface
function padTx(o,hero){ const {x0,y0,x1,y1}=o; blk(x0-.12,y0-.12,0,x1+.12,y1+.12,.12,{stroke:C2});
  blk(x0,y0,.12,x1,y1,1.15,{top:hero?OR:KR});
  for(let x=x0+.16;x<x1-.1;x+=.16) sl([x,y1,.25],[x,y1,1.0],C3);
  fpoly([[x1,y0+.2,.25],[x1,y1-.2,.25],[x1,y1-.2,1.0],[x1,y0+.2,1.0]],KR,C2); }
function txPole(T,px){ pole(px,5.6,'xy'); sl([px,5.6,2.4],[T.x1-.2,T.y0+.3,1.15],C2); }
// a house: walls, a pitched roof with its ridge along y, windows that are lit while it has power
const HW=3.2, HD=2.6, HZ=1.35, HR=2.25;
const hexMix=(hx,k)=>{ const n=parseInt(hx.slice(1),16), q=[n>>16,(n>>8)&255,n&255].map((v,i)=>Math.round(BGC[i]+(v-BGC[i])*cl(k))); return '#'+q.map(v=>v.toString(16).padStart(2,'0')).join(''); };
function house(x0,y0,lit,front){ const x1=x0+HW, y1=y0+HD, xm=(x0+x1)/2, wf=hexMix(C3,+lit);   // lit 0..1: the windows dim as the power goes
  blk(x0,y0,0,x1,y1,HZ,{});
  const win=(pts)=>fpoly(pts,wf,C2);
  // the side the camera sees along y: two windows; the face along x: door and windows when it is the front
  [[x0+.45,x0+1.05],[x1-1.05,x1-.45]].forEach(([a,b])=>win([[a,y1,.55],[b,y1,.55],[b,y1,1.05],[a,y1,1.05]]));
  if(front){ win([[x1,y0+.35,.55],[x1,y0+.9,.55],[x1,y0+.9,1.05],[x1,y0+.35,1.05]]); win([[x1,y1-.9,.55],[x1,y1-.35,.55],[x1,y1-.35,1.05],[x1,y1-.9,1.05]]);
    fpoly([[x1,y0+1.05,0],[x1,y0+1.55,0],[x1,y0+1.55,1.0],[x1,y0+1.05,1.0]],KR,C2); }
  else win([[x1,y0+1,.55],[x1,y0+1.6,.55],[x1,y0+1.6,1.05],[x1,y0+1,1.05]]);
  fpoly([[x0-.15,y0,HZ-.08],[xm,y0,HR],[xm,y1+.12,HR],[x0-.15,y1+.12,HZ-.08]],KR,C1);
  fpoly([[x0,y1,HZ],[xm,y1,HR],[x1,y1,HZ]],KR,C1);
  fpoly([[xm,y0,HR],[x1+.15,y0,HZ-.08],[x1+.15,y1+.12,HZ-.08],[xm,y1+.12,HR]],KR,C1);
  sl([xm-.8,y0+.5,HR-.45],[xm-.8,y0+.5,HR+.15],C2); }
// a wind turbine: tapered tower, nacelle along y, three blades turning in the x-z plane
function turbine(x,y,h,ang){ frustum(x,y,0,h,.3,.14,false);
  blk(x-.28,y-1.1,h-.05,x+.28,y+.55,h+.5,{});
  const hub=[x,y+.75,h+.22];
  for(let k=0;k<3;k++){ const t=ang+k*2.0944, d=[Math.cos(t),0,Math.sin(t)], n=[-Math.sin(t),0,Math.cos(t)], L=5, pts=[];
    [[0,.05],[.12,.26],[.4,.2],[1,.04]].forEach(([s,w])=>pts.push([hub[0]+d[0]*L*s+n[0]*w,hub[1],hub[2]+d[2]*L*s+n[2]*w]));
    [[1,-.02],[.4,-.12],[.12,-.14],[0,-.05]].forEach(([s,w])=>pts.push([hub[0]+d[0]*L*s+n[0]*w,hub[1],hub[2]+d[2]*L*s+n[2]*w]));
    fpoly(pts,KR,C1); }
  blk(x-.14,y+.55,h+.08,x+.14,y+.85,h+.36,{}); }
// the wind farm round the turbines: a gravel pad and a small kiosk at each foot, a track that links them
const TURB=[[-14,-22,11,.7],[-10,-29,11.5,0],[-2,-31,12.5,1.3],[6,-33,11.5,2.4]];
const TRK=-24.2;
function windGround(){ TURB.forEach(([x,y])=>{ path([[x-1.4,y-1.4,0],[x+1.4,y-1.4,0],[x+1.4,y+1.4,0],[x-1.4,y+1.4,0]]); g.strokeStyle=ink(.3*GA); g.lineWidth=.5; g.stroke();
    gl([x,y+1.4],[x,TRK],.3,[3,3]); });
  gl([-20,TRK],[10,TRK],.35,[3,3]); gl([-20,TRK-1.2],[10,TRK-1.2],.2,[3,3]); gl([10,TRK],[10,-21.5],.3,[3,3]); }
function kiosk(x,y){ blk(x+.5,y+.55,0,x+1.15,y+1.05,.7,{}); }
// battery storage: two rows of containers inside a fence, with its own small transformer
const BY={x0:-1,y0:-21,x1:9.4,y1:-15.6};
function batteryYard(){ const {x0,y0,x1,y1}=BY;
  for(let x=x0;x<=x1+.01;x+=1.5) post(x,y0,.03,0,1.2,C3); for(let y=y0;y<=y1+.01;y+=1.3) post(x0,y,.03,0,1.2,C3);
  [.25,1.2].forEach(z=>{ sl([x0,y0,z],[x1,y0,z],C3); sl([x0,y0,z],[x0,y1,z],C3); });
  [y0+.8,y0+3.1].forEach(y=>[0,1,2].forEach(i=>{ const a=x0+.8+i*2.6; blk(a,y,0,a+2.2,y+1.6,1.25,{});
    sl([a+.3,y+1.6,.3],[a+.3,y+1.6,1.0],C3); sl([a+1.1,y+1.6,.3],[a+1.1,y+1.6,1.0],C3); fpoly([[a+2.2,y+.3,.25],[a+2.2,y+1.3,.25],[a+2.2,y+1.3,1.0],[a+2.2,y+.3,1.0]],KR,C3); }));
  transformer(x1-2.4,y1-1.9,x1-.8,y1-.6);
  for(let x=x0;x<=x1+.01;x+=1.5) post(x,y1,.03,0,1.2,C3); for(let y=y0;y<=y1+.01;y+=1.3) post(x1,y,.03,0,1.2,C3);
  [.25,1.2].forEach(z=>{ sl([x0,y1,z],[x1,y1,z],C3); sl([x1,y0,z],[x1,y1,z],C3); }); }
// a row of solar panels, tilted to the south
function solarRow(x0,x1,y){ [x0+.4,(x0+x1)/2,x1-.4].forEach(x=>{ sl([x,y+.15,0],[x,y+.15,1.0],C3); sl([x,y+1.1,0],[x,y+1.1,.5],C3); });
  fpoly([[x0,y,1.08],[x1,y,1.08],[x1,y+1.3,.45],[x0,y+1.3,.45]],KR,C1);
  for(let x=x0+1;x<x1-.01;x+=1) sl([x,y,1.08],[x,y+1.3,.45],C3); sl([x0,y+.65,.765],[x1,y+.65,.765],C3); }

/* ---------- ground ---------- */
const gl=(a,b,al=.4,dash)=>seg([a[0],a[1],0],[b[0],b[1],0],al,dash);
function ground(){ const X0=-60, X1=60;
  [[RD0,.5],[RD0-PV,.35]].forEach(([y,a])=>gl([X0,y],[X1,y],a));
  [[RD1,.5],[RD1+PV,.35]].forEach(([y,a])=>{ gl([X0,y],[ST0-(y>RD1?.8:0),y],a); gl([ST1+(y>RD1?.8:0),y],[X1,y],a); });
  gl([X0,2],[X1,2],.45,[8,6]);
  [[ST0,.45],[ST1,.45],[ST0-.8,.3],[ST1+.8,.3]].forEach(([x,a])=>gl([x,x===ST0||x===ST1?RD1:RD1+PV],[x,24],a));
  gl([(ST0+ST1)/2,RD1+1],[(ST0+ST1)/2,24],.3,[4,6]);
  gl([23.8,RD1+PV],[23.8,22],.3);
  // the substation yard, gravel marked on a grid
  for(let x=SB.x0+1.5;x<SB.x1;x+=1.5) gl([x,SB.y0],[x,SB.y1],.18,[1,4]);
  // the solar field, the contractor's yard with its bays
  path([[-12,6.8,0],[5,6.8,0],[5,16.6,0],[-12,16.6,0]]); g.strokeStyle=ink(.3*GA); g.lineWidth=.5; g.stroke();
  path([[-16,18,0],[-4,18,0],[-4,26.8,0],[-16,26.8,0]]); g.strokeStyle=ink(.35*GA); g.stroke();
  [-14.5,-11.9,-9.3,-6.7].forEach(x=>gl([x,24.7],[x,26.4],.3,[2,3]));
  windGround();
  // gardens: a low line at the back of each plot
  HY.forEach(y=>{ gl([7.6,y-.5],[12.2,y-.5],.2,[2,3]); gl([17.2,y-.5],[21.4,y-.5],.2,[2,3]); gl([23.8,y-.5],[28.4,y-.5],.2,[2,3]); });
}

/* ---------- objects ----------
   Every object has its footprint on the ground; the scene is drawn back to front from them. */
const FOOT={"building-tall": [-8.6, -24.0, -2.6, -20.0], "building-mid": [2.2, -23.5, 8.2, -20.0], "building-low": [11.5, -23.5, 19.5, -20.0], "car-park": [-22.0, -17.0, -12.0, -12.5], "office-sap": [6.2, 4.5, 9.2, 8.5], "hangar": [13.0, -9.5, 21.0, -3.5], "van": [0.17, -0.39, 1.41, 0.8], "fire-station": [-42.0, 6.5, -36.0, 10.0]};
// a point of a drawing (in its own px) on screen, once placed with place()
function AP(name,dx,dy,pt){ const a=UA[name], k=c/40*(a.sc||1), o=P(dx,dy,0); return [o[0]+(a.vb[0]+pt[0])*k, o[1]+(a.vb[1]+pt[1])*k]; }
const placeAt=(name,x0,y0,pt)=>{ const f=FOOT[name]; return AP(name,x0-f[0],y0-f[1],pt); };
function place(name,x0,y0){ const f=FOOT[name]; A(name,x0-f[0],y0-f[1]); }
const OBJ=[];   // {r:[x0,y0,x1,y1], key: lighting key, f: draw, n: name}
const add=(n,key,r,f,o={})=>OBJ.push({n,key,r,f,...o});
const asset=(n,key,name,x0,y0)=>{ const f=FOOT[name]; add(n,key,[x0,y0,x0+f[2]-f[0],y0+f[3]-f[1]],()=>place(name,x0,y0)); OBJ[OBJ.length-1].asset=[name,x0-f[0],y0-f[1]]; };
const vehRect=(dir,u,v,L,w)=>dir==='x'?[u,v-w,u+L,v+w]:dir==='x-'?[u-L,v-w,u,v+w]:dir==='y'?[u-w,v,u+w,v+L]:[u-w,v-L,u+w,v];
const veh=(n,key,dir,u,v)=>add(n,key,vehRect(dir,u,v,2.15,.44),()=>car3(dir,u,v));

// power state: Elm Row's homes go dark when TX-218 trips (s1..s3). The cache key carries it.
let POWER1=1;
// the incoming line and the substation, back left
add('line in','pylon',[-42,-24,-39,-12.6],lineIn);
add('battery yard','wind',[BY.x0,BY.y0,BY.x1,BY.y1],batteryYard);
add('substation','sub',[SB.x0,SB.y0,SB.x1,SB.y1],substation);
add('feeder','sub',[-18.2,-.8,23.6,-.4],feeder);
// the five systems' buildings, and the town round them
asset('grid control','grid','building-tall',-24,-7);
asset('engineering','eng','building-mid',-16,-6.5);
asset('maintenance','mnt','hangar',0,-9.2);
asset('outages','out','office-sap',-18.5,7.2);
asset('contractor','crew','building-low',-15,20.6);
[[-14.2,24.9],[-11.6,24.9],[-9,24.9]].forEach(([x,y],i)=>asset('crew van '+i,'crew','van',x,y));
asset('back 1','extra','car-park',8.5,-9);
asset('back 2','extra','building-mid',21,-7.5);
asset('back 4','extra','building-low',-10,-17);
asset('back 5','extra','building-mid',-27,-19);
// the solar field, front left
for(let i=0;i<4;i++) add('solar '+i,'extra',[-11,7.6+i*2.3,4,8.9+i*2.3],()=>solarRow(-11,4,7.6+i*2.3));
// Elm Row: TX-218 on the corner, eight homes on its line; the next row on TX-219
add('tx-218','tx',[TX.x0-.12,TX.y0-.12,TX.x1+.12,TX.y1+.12],()=>padTx(TX,true));
add('tx-219','tx2',[TX2.x0-.12,TX2.y0-.12,TX2.x1+.12,TX2.y1+.12],()=>padTx(TX2,false));
HY.forEach((y,i)=>{ add('home w'+i,'homes',[8.4,y,8.4+HW,y+HD],()=>house(8.4,y,cl((POWER1-i/9)*9),true),{home:1});
  add('home e'+i,'homes',[17.4,y,17.4+HW,y+HD],()=>house(17.4,y,cl((POWER1-(i+3)/9)*9),false),{home:1});
  add('home n'+i,'homes',[24.4,y,24.4+HW,y+HD],()=>house(24.4,y,cl((POWER1-(i+6)/9)*9),false),{home:1}); });   // the third row lights and goes dark with the other six
add('lv 218','homes',[12.4,5.4,12.8,22.5],()=>{ txPole(TX,12.6); lvLine(LV1,[11.6,17.4]); });
add('lv 219','tx2',[23.2,5.4,23.6,22.5],()=>{ txPole(TX2,23.4); lvLine(LV2,[24.4]); });
// trees: street trees on the front pavement, one in each garden, a few round the outage centre
const KINDS=['egg','pine','round','shade','cone','ball','branch'], SS={round:.7,egg:.78,cone:.78,branch:.7,pine:.72,shade:.72,ball:.72};
const TREE={round:(x,y,s)=>tree(x,y,1.05*s), egg:treeEgg, cone:treeCone, branch:treeBranch, pine:treePine, shade:treeShade, ball:treeBall};
const tr=(n,x,y,i,s=1)=>{ const k=KINDS[i%KINDS.length]; add('tree '+n,'extra',[x-.55,y-.55,x+.55,y+.55],()=>TREE[k](x,y,SS[k]*s)); };
[-44,-36,-26,-12,-4,6,20,29,46].forEach((x,i)=>tr('front '+i,x,RD1+.65,i));
HY.forEach((y,i)=>{ tr('garden w'+i,7.7,y+1.3,i+2,.85); tr('garden e'+i,21.5,y+1.3,i+5,.85); });
[[-21,8.5],[-13.6,8],[-13.6,11.8],[-20.5,11.8],[-24,9.5]].forEach(([x,y],i)=>tr('out '+i,x,y,i+1));
[[-22,-11],[-12,-10],[-4,-12.5],[17,-13],[22,-17],[41,-8],[29,-11],[13,-17]].forEach(([x,y],i)=>tr('back '+i,x,y,i+3));
// lamps on the front pavement
[-32,-18,-8,2,28,40].forEach(x=>add('lamp '+x,'extra',[x-.15,RD1+.9,x+.15,RD1+1.1],()=>lamp(x,RD1+1)));
// people on the pavements and in the lane
const PEO=[[-40,-1.1],[-27,-1],[-18.5,-1.15],[-10,-1],[-2.5,-1.1],[7,-1.05],[16,-1.1],[27,-1],[36,-1.1],
  [-38,4.6],[-29,4.85],[-15,4.7],[-1,4.9],[9,4.65],[25,4.8],[33,4.9],[16.8,9.5],[16.9,15],[16.8,19.5],[-16,12],[-25,13],[30,8],[-5.5,19.4],[-17,18]];
PEO.forEach(([x,y],i)=>add('walker '+i,'extra',[x-.17,y-.17,x+.17,y+.17],()=>walker(x,y,i*4+(i>>2),i%3===1)));
// parked cars in the lane
[[15.6,12]].forEach(([x,y],i)=>veh('parked '+i,'extra','y',x,y));
[[13.8,15.4]].forEach(([x,y],i)=>veh('parked down '+i,'extra','y-',x,y));
function order(){ const O=OBJ.slice(), inFront=(a,b)=>{ const A=a.r,B=b.r; if(A[0]>=B[2]-1e-6) return true; if(A[1]>=B[3]-1e-6) return true; if(B[0]>=A[2]-1e-6||B[1]>=A[3]-1e-6) return false; return (A[0]+A[1]+A[2]+A[3])>(B[0]+B[1]+B[2]+B[3]); };
  const out=[], left=new Set(O); while(left.size){ let pick=null; for(const a of left){ let ok=true; for(const b of left){ if(a!==b&&inFront(a,b)&&!inFront(b,a)){ ok=false; break; } } if(ok){ pick=a; break; } }
    if(!pick) pick=[...left][0]; out.push(pick); left.delete(pick); } return out; }

/* ---------- the story on the grid ----------
   Routes on the ground grid run along x or y and turn at grid nodes. Ports: where each system's data leaves it. */
const CALLS=[ [[-21,-2],[-13,-2]],                 // 1. grid control calls engineering
              [[-13,-2],[4,-2]],                   // 2. engineering calls maintenance
              [[4,-2],[6,-2],[6,18],[-5,18]] ];             // 3. maintenance calls the contractor
const EXPORTS=[ [[-21,-2],[-13,-2]], [[4,-2],[-13,-2]], [[-20,12],[-20,-2],[-13,-2]], [[-5,18],[-5,-2],[-13,-2]] ];   // five exports, merged at engineering (its own is the fifth)
const PILE_AT=[-12.2,-1.35];
const RING=[[-26,-2],[-21,-2],[-13,-2],[4,-2],[6,-2],[6,18],[-5,18],[-20,18],[-20,12],[-20,5],[-21,5],[-26,5]];   // outages' and the contractor's nodes sit in front of their buildings, where it can be seen
const NODE={grid:1, eng:2, mnt:3, crew:6, out:8};
const COVER=[[-43,-25],[-27,-25],[-27,-35],[13,-35],[13,-25],[28,-25],[28,-12],[35,-12],[35,30],[-23,30],[-23,13],[-43,13]],   // strata's boundary: round the grid, the turbines and Elm Row, along the grid lines (Mai's drawing)
      COVER3=[...COVER,COVER[0]].map(p=>[p[0],p[1],0]);
const nodeOf=k=>RING[NODE[k]];
const RL=(()=>{ const L=[0]; for(let i=1;i<=RING.length;i++){ const a=RING[i-1], b=RING[i%RING.length]; L.push(L[i-1]+Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])); } return L; })();
const RING3=[...RING,RING[0]].map(p=>[p[0],p[1],0]);
const esInv=x=>Math.acos(1-2*cl(x))/Math.PI;
const RING_ST=.9, RING_DUR=4.2, UNI=RING_ST+RING_DUR;
const PLUG_AT=k=>RING_ST+RING_DUR*esInv(RL[NODE[k]]/RL[RING.length]);
const RULE_K=['eng','mnt','crew','out'], RULE_AT=i=>[1.6,1.75,1.9,2.05][i];
const TRIP=4.6, MOVED=3.6;                       // s1: TX-218 trips · s4: grid control closes the tie and moves load to TX-219

/* power flow: dots run along the conductors. Each route is a list of 3D points sampled along the sagging spans. */
function rte(pts,sag){ const out=[]; for(let i=1;i<pts.length;i++){ for(let k=(i===1?0:1);k<=8;k++) out.push(wpt(pts[i-1],pts[i],k/8,sag[i-1]??.3)); } return out; }
const HV=[[-27.4,-5.5,1.9],tip(-25.2,-3.6,0,1),...FX.slice(1).map(x=>tip(x,FY,0,1))];
const R_FEED=rte(HV,[.15,.2,.32,.32,.32,.32,.32,.32]);
const R_218=rte([tip(12.6,FY,1,0),tip(12.6,5.6,1,0),...LV1.slice(1).map(p=>tip(...p,1,0,3))],[.28,.22,.22,.22,.22]);
const R_219=rte([tip(23.4,FY,1,0),tip(23.4,5.6,1,0),...LV2.slice(1).map(p=>tip(...p,1,0,3))],[.28,.22,.22,.22,.22]);
const R_TIE=rte([[23.4,5.6,3.05],[12.6,5.6,3.05]],[.3]);
function flow(R,T,al,spd=3.2,gap=2.2,C=ORC){ if(al<=0) return; const L=[0]; for(let i=1;i<R.length;i++) L.push(L[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1],R[i][2]-R[i-1][2]));
  const tot=L[L.length-1], off=((T*spd)%gap+gap)%gap; g.fillStyle=mix(C,al);
  for(let d=off; d<tot; d+=gap){ let i=1; while(i<L.length-1&&L[i]<d) i++; const t=(d-L[i-1])/Math.max(1e-6,L[i]-L[i-1]), q=P(lerp(R[i-1][0],R[i][0],t),lerp(R[i-1][1],R[i][1],t),lerp(R[i-1][2],R[i][2],t));
    const fade=Math.min(1,d/1.2,(tot-d)/1.2); if(fade<=0) continue; g.fillStyle=`rgb(${lerpC(WIRE,C.map((v,i)=>BGC[i]+(v-BGC[i])*cl(al)),cl(fade)).map(Math.round).join(',')})`; g.fillRect(q[0]-1,q[1]-1,2,2); } }
const WIRE=[131,130,127].map((v,i)=>BGC[i]+(v-BGC[i])*.6);   // the conductor's grey, where a dot starts and ends
// background traffic on the main road: each car drives the way it faces, leaves the frame and comes round
function trip(T,{x0,x1,speed,offset=0}){ const v=Math.abs(speed), dir=Math.sign(x1-x0), L=Math.abs(x1-x0), total=L/v+5; let t=((T+offset)%total+total)%total; return t<=L/v? x0+dir*v*t : x1+dir*60; }
function traffic(T){ return [
  {d:'x', u:trip(T,{x0:-70,x1:60,speed:3,offset:0}), v:3},  {d:'x', u:trip(T,{x0:-70,x1:60,speed:3,offset:23}), v:3},   // one speed per lane: no car catches the one ahead
  {d:'x-',u:trip(T,{x0:66,x1:-64,speed:3.1,offset:9}), v:1}, {d:'x-',u:trip(T,{x0:66,x1:-64,speed:3.1,offset:33}), v:1} ]; }

/* ---------- state machine ----------
   Two ways to run the story. SCROLL: the story inside each block follows the scroll position, so scrolling back plays it backwards.
   TIME: entering a block starts its story on a clock. The opening block always runs on the clock, since it is on screen before any scroll. */
const MODE='time';   // time (default): each step plays as a sequence when the reader reaches it
let s=0, from=0, to=0, t0=1e-6, tArr=0, DUR=2000, ts=0, Gd=0, Gv=0, lastNow=0, shown=-1;
const DBG=null;
let GH=null, DEFER=null, INGHOST=false, DRAWN=new Set();   // GH: the scene being left. It keeps running and fades out over the new one, so nothing vanishes in one frame
function go(i){ if(i===to&&t0>0)return; if(t0>0&&!DBG) GH={to,from,s,tArr,start:performance.now()}; const back=i<to; from=s; to=i; t0=tArr=performance.now(); if(back) tArr-=(LEN[i]+3)*1000; }   // back: the step is shown as it ended, not replayed
const N=CAP.length;
function val(arr){ const i=Math.floor(s), f=s-i; return lerp(arr[i], arr[Math.min(N-1,i+1)], f); }
const pr=(st,delay,dur)=>to===st?cl((ts-delay)/dur):(to>st?1:0);      // progress of a step inside a state (finished once we are past it)
// a soft window inside a state: rises over f seconds from st, falls over f seconds before st+len
const win=(state,st,len,f=.5)=>to===state?es(Math.min((ts-st)/f,(st+len-ts)/f)):0;
// a line is bright while it draws, then settles to a quiet level over a second
const settle=(state,end,hi=.8,lo=.45)=>to===state?lerp(hi,lo,es((ts-end)/1.2)):(to>state?lo:hi);
// Every step's sequence finishes in SEQ seconds: its story clock runs LEN/SEQ times faster until then, at normal speed after,
// so lines and dots that keep looping afterwards move at their usual pace.
const SEQ=3.65;   // plus the .35 s lead-in: every step is done 4 s after it starts
function seqTime(t,i){ const L=LEN[Math.max(0,i)]||SEQ, k=L/SEQ; return t<SEQ ? t*k : L+(t-SEQ); }
function clock(now){
  if(!played) tArr=now;                       // held at its first frame until the reader gets here
  const k=cl((now-t0)/DUR); s=lerp(from,to,es(k)); ts=seqTime((now-tArr)/1000-.35,to);
}

// a value that changes cross-fades: {a: old, b: new, k: 0..1}. The old one lifts away, the new one settles in.
function xtext(v,x,y,al,ca,cb){ if(typeof v==='string'){ text(v,x,y,al,'left',false,ca); return; }
  // a changing value resolves out of scrambled characters, left to right; the scramble ticks about 16 times a second
  const t=v.b, n=t.length, done=Math.floor(v.k*(n+2))-1, tick=Math.floor(performance.now()/60), pool=/^[0-9:\-]+$/.test(t)?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let s=''; for(let i=0;i<n;i++){ const ch=t[i]; s+= (i<=done||' :/'.includes(ch)||(v.m&&((i*37+11)%17)/17>=v.m)) ? ch : pool[(tick*7+i*13+((tick*31+i*17)%11))%pool.length]; }
  text(s,x,y,al,'left',false,v.k>.5?(cb||ca):ca); }
const xw=v=>g.measureText(typeof v==='string'?v:v.b).width;
// a label's text that changes from one frame to the next resolves out of scrambled characters instead of switching.
// m: share of the characters that scramble (the flight's label uses .4). skel: a change in digits alone (a counter) does not scramble.
const LS={};
function auto(id,v,m,skel){ if(!id||INGHOST||g.svgPath||DBG) return v; const now=performance.now(), q=LS[id];
  if(typeof v!=='string'){ LS[id]={s:v.b}; return v; }
  if(!q){ LS[id]={s:v}; return v; }
  if(q.s!==v){ const sk=x=>x.replace(/[0-9]/g,'#'); if(!(skel&&sk(q.s)===sk(v))){ q.a=q.s; q.t=now; } q.s=v; }
  if(q.a!=null){ const k=(now-q.t)/(m?450:650); if(k<1) return {a:q.a,b:v,k,m}; q.a=null; }
  return v; }
// a colour or glow that changes with the scene eases over a third of a second
const SM={}, lerpC=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function sm(id,v,tau=.3){ if(INGHOST||g.svgPath||DBG) return v; const now=performance.now(), q=SM[id]; if(!q){ SM[id]={v,t:now}; return v; }
  const dt=Math.min(.1,(now-q.t)/1000); q.t=now; q.v+=(v-q.v)*(1-Math.exp(-dt/tau)); return q.v; }
// a label box: a leader drops from it to the object. r1 = [text, value], r2 = second line
function box(a,base,r1,r2,al,o={}){
  if(o.id){ r1=[r1[0],r1[1]?auto(o.id+'1',r1[1]):r1[1]]; if(r2) r2=auto(o.id+'2',r2,o.m,o.skel); }
  font(12); const w1=g.measureText(r1[0]).width, w2=r1[1]?xw(r1[1]):0, w3=r2?xw(r2):0;
  const pw=Math.round(o.id?sm(o.id+'w',Math.max(w1+w2,w3)+20*u,.12):Math.max(w1+w2,w3)+20*u), ph=(r2?42:28)*u, x0=Math.round(a[0]-pw/2), y0=Math.round(a[1]-ph);
  const hide=o.hide||0, inv=o.inv||0; if(hide>=.995) return [x0,y0,pw,ph];
  // inv: the card turns orange with ink text (the schedule as it sets the arrival)
  const D=cc=>inv>0?lerpC(cc,BGC,inv):cc, A=v=>lerp(v,1,inv);
  const draw=()=>{ font(12); g.globalAlpha=1-hide;
  g.strokeStyle=ink(.3*al); g.lineWidth=.5; const A1=SP(a), B1=SP(base); g.beginPath(); g.moveTo(A1[0],A1[1]); g.lineTo(B1[0],B1[1]); g.stroke();
  g.fillStyle=inv>0?mix(lerpC(BGC,ORC,inv),1):KR; g.fillRect(x0,y0,pw,ph);
  g.strokeStyle=inv>0?mix(lerpC(FGC,ORC,inv),lerp(.3*al,1,inv)):o.flash?mix(FGC,lerp(.3*al,1,o.flash)):ink(.3*al); g.lineWidth=.5; g.strokeRect(x0+.25,y0+.25,pw-.5,ph-.5);
  text(r1[0],x0+10*u,y0+19*u,A(al),'left',false,D(FGC)); if(r1[1]) xtext(r1[1],x0+10*u+w1,y0+19*u,A(al),D(typeof r1[1]==='string'?(o.c1||FGC):FGC),D(o.c1||FGC));
  if(r2){ const cw=o.c2w??(o.c2?1:0); const c2=D(o.c2||lerpC(FGC,ORC,cw)), a2=A(al*lerp(.4,1,cw)), hi=o.hot&&typeof r2==='string'?r2.indexOf(o.hot):-1;
    if(hi<0) xtext(r2,x0+10*u,y0+33*u,a2,c2);
    else { const pre=r2.slice(0,hi), wpre=g.measureText(pre).width, wh=g.measureText(o.hot).width;   // 14:10 in orange, the rest as it was
      text(pre,x0+10*u,y0+33*u,a2,'left',false,c2); text(o.hot,x0+10*u+wpre,y0+33*u,1,'left',false,ORC); text(r2.slice(hi+o.hot.length),x0+10*u+wpre+wh,y0+33*u,a2,'left',false,c2); } }
  g.globalAlpha=1; };
  draw.lid=o.id||r1[0]; if(!INGHOST) DRAWN.add(draw.lid);
  if(DEFER) DEFER.push(draw); else draw();
  return [x0,y0,pw,ph];
}
// a note over a box: text, then a value (orange when it is the point)
const NE={};   // when each note appeared
function note(bx,t1,t2,al,c2,id){ const live=id&&!INGHOST&&!g.svgPath&&!DBG; if(al<=0){ if(live) delete NE[id]; return; }
  font(12); const w1=g.measureText(t1).width, w2=t2?g.measureText(t2).width:0, x=Math.round(bx[0]+bx[2]/2-(w1+w2)/2), y=bx[1]-10*u;
  let v1=t1, v2=t2;
  if(live){ const now=performance.now(); if(NE[id]===undefined) NE[id]=now; const k=(now-NE[id])/700;
    if(k<1){ const n1=t1.length, n=n1+(t2?t2.length:0), q=k*(n+2); v1={a:'',b:t1,k:cl(q/(n1+2))}; if(t2) v2={a:'',b:t2,k:cl((q-n1)/(t2.length+2))}; LS[id+'v']={s:t2}; }      // the note types itself in out of scrambled characters
    else if(t2) v2=auto(id+'v',t2,0,true); }                                     // then a new value resolves the same way; a counter just counts
  xtext(v1,x,y,al,FGC); if(t2) xtext(v2,x+w1,y,al,c2||FGC,c2||FGC); }
const sysBox=(sy,al,time,who,o)=>{ let a=P(...sy.card), b0=P(sy.card[0],sy.card[1],sy.card[2]-1.6), base=[a[0],b0[1]];
  if(sy.tgt){ base=sy.tgt(); a=[base[0],a[1]]; }   // the leader drops straight onto the system's building
  return box(a,base,[o.key||sy.key,time],sy.n+' / '+who,1,o); };
/* ---------- caches ----------
   The airport is a lot of vector paths. Static parts are painted once into bitmaps and reused every frame;
   they are repainted only when the lighting changes (during a state change) or the window resizes. */
const mk=()=>{ const cv=document.createElement('canvas'); return { cv, g:cv.getContext('2d'), key:'' }; };
const CG=mk(); let CA=mk(), CB=mk(), CC=mk(); const GC={CA:mk(),CB:mk(),CC:mk()}, OG=mk();
function into(C,key,draw){ if(g.svgPath){ draw(); return; } if(C.key===key) return; C.key=key; C.cv.width=W*D; C.cv.height=H*D; const keep=g; g=C.g; g.setTransform(D,0,0,D,0,0); g.clearRect(0,0,W,H); draw(); g=keep; }
function blit(C){ if(g.svgPath) return; g.setTransform(1,0,0,1,0,0); g.drawImage(C.cv,0,0); g.setTransform(D,0,0,D,0,0); }
const GM=6;                                       // major grid step, in cells
function ensureGrid(){ into(CG,[W,H,D,c].join(),()=>{
  const lim=110, a0=-lim, a1=lim;
  g.strokeStyle='rgb(37,37,37)'; g.lineWidth=1; g.beginPath();           // major lines, solid and faint
  for(let q=Math.ceil(a0/GM)*GM;q<=a1;q+=GM){ let A1=P(q,a0),B1=P(q,a1); g.moveTo(A1[0],A1[1]); g.lineTo(B1[0],B1[1]); A1=P(a0,q); B1=P(a1,q); g.moveTo(A1[0],A1[1]); g.lineTo(B1[0],B1[1]); } g.stroke();
  for(let u=-lim;u<=lim;u++) for(let v=-lim;v<=lim;v++){ const p=P(u,v); if(p[0]<-4||p[0]>W+4||p[1]<-4||p[1]>H+4) continue;
    if(u%GM===0&&v%GM===0){ g.fillStyle='rgb(61,61,60)'; g.fillRect(Math.round(p[0])-2,Math.round(p[1]),5,1); g.fillRect(Math.round(p[0]),Math.round(p[1])-2,1,5); }   // cross
    else { g.fillStyle='rgb(39,39,39)'; g.fillRect(Math.round(p[0]),Math.round(p[1]),1,1); } }                                                           // dot
}); }
const GFADE=900;
function frame(now){
  clock(now);
  const gk=GH&&!g.svgPath?1-es((now-GH.start)/GFADE):0;
  if(gk>0){ const keep=[to,from,s,ts], kc=[CA,CB,CC], kg=g;
    to=GH.to; from=GH.from; s=GH.s; ts=seqTime((now-GH.tArr)/1000-.35,to); CA=GC.CA; CB=GC.CB; CC=GC.CC;
    if(OG.cv.width!==W*D||OG.cv.height!==H*D){ OG.cv.width=W*D; OG.cv.height=H*D; }
    g=OG.g; INGHOST=true; DEFER=[]; scene(now); var GL=DEFER; DEFER=null; INGHOST=false; g=kg;
    [CA,CB,CC]=kc; [to,from,s,ts]=keep; }
  else GH=null;
  DRAWN.clear(); DEFER=gk>0?[]:null; scene(now);
  // a label of the scene being left that the new scene does not draw fades out with it
  if(gk>0&&GL){ const kg=g; g=OG.g; g.setTransform(D,0,0,D,0,0); GL.forEach(f=>{ if(!DRAWN.has(f.lid)) f(); }); g=kg; }
  if(gk>0){ g.setTransform(1,0,0,1,0,0); g.globalAlpha=gk; g.drawImage(OG.cv,0,0); g.globalAlpha=1; g.setTransform(D,0,0,D,0,0); }
  const L=DEFER; DEFER=null; if(L) L.forEach(f=>f());   // the labels of the new scene sit on top; their text changes resolve out of scrambled characters
}
function scene(now){
  g.setTransform(D,0,0,D,0,0); g.fillStyle=KR; g.fillRect(0,0,W,H);
  const kv=a=>a[to], calls=kv(K.calls), exp=kv(K.exp), layer=kv(K.layer), rule=kv(K.rule), T=now/1000+TOFF;
  const uniFlash=to===3?cl(es(Math.min((ts-UNI+.3)/.9,(UNI+2.6-ts)/1.6))):0;
  const ON0={grid:.3,eng:.525,mnt:.75,crew:.975,out:1.2};
  const onLit=k=>to===0&&ON0[k]!==undefined?es(pr(0,ON0[k],.6)):0;
  const LV=k=>{ let v=val(LIT[k]); if(to===0&&ON0[k]!==undefined) v=lerp(.22,v,onLit(k)); return v; };
  const ORT=(t,x,y,al,align='left')=>{ if(al<=0) return; font(); g.textAlign=align; g.fillStyle=mix(ORC,al); g.fillText(t,x,y); };
  const tripped=to===1?ts>=TRIP:(to===2||to===3);
  POWER1=to===1?1-cl((ts-TRIP-.15)/.7):(to===2||to===3)?0:1; POWER1=Math.round(POWER1*48)/48;

  if(GRID){ ensureGrid(); blit(CG); }
  if(layer>0){ const Z=COVER.map(q=>P(q[0],q[1],0)); g.globalAlpha=es(layer); g.fillStyle=KR; g.beginPath(); Z.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.globalAlpha=1; }
  let pile=[]; const LBL=[];
  if(layer>0){ const CP=poly3(COVER3), Pl=CP.len, dB=Pl/2, q=Pl/4, gg=es(pr(3,.1,2)), col=mix(ORC,layer);   // four fronts from two opposite points, each a quarter of the way round: one speed
    span(CP,0,gg*dB/2,col); span(CP,Pl-gg*(Pl-dB)/2,Pl,col); span(CP,dB-gg*dB/2,dB,col); span(CP,dB,dB+gg*(Pl-dB)/2,col); }
  if(layer>0){ const RP=poly3(RING3), rf=es(pr(3,RING_ST,RING_DUR)), ringA=lerp(settle(3,UNI+1,.8,.5),1,uniFlash)*layer*.5;
    soft(RP,rf*RP.len,ringA*Math.min(1,rf*6)); }
  const LSPD=200*c/14;
  if(calls>0) CALLS.forEach((R,i)=>{ const PL=poly3(flat(R)), st=[.1,1.4,2.7][i], dur=PL.len/LSPD, f=pr(1,st,dur), on=es(pr(1,st+dur,1));
    const a=lerp(.78,.58,on)*Math.min(1,f*4);
    span(PL,0,f*PL.len,mix(FGC,a),[5,5],-T*34);
    if(on>0){ const gap=PL.len+150, dd=(((T*34+i*130)%gap)+gap)%gap, k=Math.min(1,dd/40,(PL.len-dd)/40); if(dd<PL.len) chip(ptPx(PL,dd),.95*cl(k)*on); }
    const m=P(...R[R.length-1],0); LBL.push(()=>text('CALL '+(i+1),m[0]+12,m[1]+4,es(pr(1,st+dur*.5,.6)),'left')); });
  if(exp>0) EXPORTS.forEach((R,i)=>{ const st=.8, PL=poly3(flat(R)), dur=PL.len/LSPD, f=pr(2,st,dur), on=es(pr(2,st+dur,1)), v=34;   // every line draws at the same speed
    span(PL,0,f*PL.len,mix(FGC,lerp(.78,.58,on)*Math.min(1,f*4)*exp),[5,5],-T*v-PL.len);
    if(on>0){ const gap=PL.len+150, d=(((T*v+i*130)%gap)+gap)%gap, k=Math.min(1,d/40,(PL.len-d)/40); if(d<PL.len) chip(ptPx(PL,d),.95*cl(k)*exp*on); }
  });

  // the town, painted once per lighting: behind the main road, and in front of it
  if(!window.__G){ const ORD=order();
    window.__G={ back:ORD.filter(o=>o.r[3]<=RD0+.01), front:ORD.filter(o=>o.r[1]>=RD1-.01) }; }
  const G=window.__G, draw=o=>{ GA=LV(o.key); o.f(); GA=1; };
  const lk=Object.keys(LIT).map(q=>LV(q).toFixed(2)).join()+'|'+POWER1+'|'+[W,H,D].join();
  into(CA,lk,()=>{ GA=LV('ground'); ground(); GA=1; G.back.forEach(draw); }); blit(CA);
  GA=LV('wind'); [...TURB].sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])).forEach(([x,y,h,p],i)=>{ turbine(x,y,h,p+T*(.55+.08*(i%3))); kiosk(x,y); }); GA=1;
  flow(R_FEED,T,.85*Math.max(.45,LV('sub')));
  SYS.forEach(sy=>tile(sy.port[0],sy.port[1],0,3,LV(sy.k),.2));
  // the nodes on the ring lie on the ground: the buildings in front of them cover them
  if(layer>0) SYS.forEach(sy=>{ const n=nodeOf(sy.k), j=es(pr(3,PLUG_AT(sy.k)-.25,1.1))*layer, hot=lerp(.7,1,uniFlash);
    plate(n[0],n[1],.62,j); tile(n[0],n[1],0,2,j*hot,.62); tile(n[0],n[1],0,3,j,.26); });
  // the main road, live
  traffic(T).sort((a,b)=>a.v-b.v).forEach(q=>{ GA=LV('traffic'); car3(q.d,q.u,q.v); GA=1; });
  // the two spans over the road
  GA=LV('sub'); span218(); GA=1;
  into(CC,lk,()=>G.front.forEach(draw)); blit(CC);
  flow(R_219,T,.85*Math.max(.45,LV('tx2')));
  flow(R_218,T,.85*Math.max(.45,LV('homes'))*(1-cl(POWER1<1?1-POWER1*1.6:0))*(tripped&&POWER1===0?0:1));
  if(to===4) flow(R_TIE,T,.95*es(pr(4,MOVED,.8)),3.2,1.6);

  LBL.forEach(f=>f());

  // cards: what each system says about TX-218
  const cardLit={}; SYS.forEach(sy=>cardLit[sy.k]=LV(sy.k));
  SYS.forEach(sy=>{ let time=sy.t, key=sy.key;
    const flip=at=>{ const k=es((ts-at)/1.1); return k<=0?null:k; };
    if(to===4){ const ri=RULE_K.indexOf(sy.k), k=sy.k==='grid'?flip(.3):flip(RULE_AT(ri));
      if(k){ time=k>=1?TRUE_T:{a:sy.t,b:TRUE_T,k}; if(k>.5) key='RISK  '; } }
    if(to===0){ const k=es((ts-ON0[sy.k])/.55); time=k>=1?sy.t:{a:'--',b:sy.t,k}; }
    const flash=Math.max(sy.k==='grid'?win(4,.2,LEN[4],.6):0,uniFlash), agreed=to>=4&&(time===TRUE_T||time.b===TRUE_T);
    const bx=sysBox(sy,cardLit[sy.k],time,sy.who,{key,inv:sy.k==='grid'?sm('gridinv',to>=4?es(pr(4,.1,.6)):0,.2):0,id:sy.k,flash:sm(sy.k+'f',flash,.25),c1:lerpC(FGC,ORC,sm(sy.k+'c',agreed?1:0))});
    if(sy.k==='grid') note(bx,'SETS RISK','',rule*es(pr(4,.1,.8)),ORC);
    if(sy.k==='crew'&&to>=4) note(bx,'SOURCE  ','SENSORS',es(pr(4,2.6,.8)),ORC,'src4');
    if(sy.k==='eng'&&exp>0) note(bx,'REPORT  ','ONE WEEK',exp*es(pr(2,3.4,.4)),ORC,'rep2');
  });

  // TX-218's own label
  { const m=[(TX.x0+TX.x1)/2,(TX.y0+TX.y1)/2], a0=P(m[0],m[1],3.6), a=[a0[0],a0[1]], b0=P(m[0],m[1],1.2), base=[a0[0],b0[1]];   // the leader drops straight onto TX-218
    const sub=tripped?'TRIPPED':(to===4&&ts>=MOVED+.6)?'LOAD MOVED':'AT RISK';
    box(a,base,['TX-218',''],sub,1,{id:'tx',c2w:1,flash:sm('txf',to===1?win(1,TRIP,1.4,.3):0,.15)}); }
  { const k=!tripped?0:to===1?es(pr(1,TRIP+.9,.6)):1, a0=P(19,9.1,4.6), b0=P(19,9.1,HR);   // the homes it feeds: a message over Elm Row, its leader on the first roof past the lane
    box([a0[0],a0[1]],[a0[0],b0[1]],['9 HOMES',''],'NO POWER',1,{id:'nopow',c2w:1,hide:1-sm('nopowk',k,.2)}); }
  { const q=P(-32,-2.6,0); text('SUBSTATION',q[0],q[1]+4,.5,'center'); const e=P((ST0+ST1)/2,RD1+.2,0); text('ELM ROW',e[0]+30,e[1]+16,.5,'left'); }
}
function span218(){ roadSpan(12.6); roadSpan(23.4); }

const loop=(now)=>{ frame(now); raf=requestAnimationFrame(loop); };
return {
  size,
  /** the first story starts when the section is in view */
  play(){ if(played) return; played=true; t0=tArr=performance.now(); },
  /** the text being read, 0 to 4 */
  step(i){ if(i===to) return; if(!played){ played=true; } go(i); },
  /** draw only while the section is on screen */
  run(on){ if(on&&!raf) raf=requestAnimationFrame(loop); else if(!on&&raf){ cancelAnimationFrame(raf); raf=0; } },
};
}
