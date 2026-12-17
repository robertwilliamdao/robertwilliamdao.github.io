// @ts-nocheck
// The aviation scene of an industry page's Problem section: one isometric airport that plays a story for each of
// the five texts beside it. Ported from the user's file (reference/industry-story/aviation-layout.html); the drawings
// are in industry-story-art.ts. What changed against that file: the canvas and its box come from the page, the text
// column and the scrolling are the page's (industry-story.ts), the labels follow the page's text scale, and the
// review controls, the scroll mode and the SVG recorder are left out. It keeps its own colours, as any graphic does.
import { UA } from './industry-story-art';

export function createScene(cv, pane, gfx, tablet=false) {
let played=false, raf=0;
/* ===== strata · industries / aviation story =====
   One fixed isometric scene (no camera moves). Five systems sit in five places around the airport.
   The text column on the left scrolls over it; the block in view lights the part of the airport it talks about.
   s0 five arrival times · s1 three calls · s2 exports merged by hand · s3 read in place · s4 one rule · s5 one record */

const INK='232,230,224', OR='#E2572B', KR='#1E1E1E';
const GRID=true, TOFF=0;
const FL=[-18,1];   // TV 412 ends at stand B14
const pad=n=>String(n).padStart(2,'0'), eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, eo=t=>1-Math.pow(1-t,3), lerp=(a,b,t)=>a+(b-a)*t, cl=t=>Math.max(0,Math.min(1,t));
function rnd(seed){let x=seed;return()=>((x=Math.imul(x^x>>>15,2246822507)^Math.imul(x^x>>>13,3266489909),(x^=x>>>16)>>>0)/4294967296)}
const PILE=(()=>{const r=rnd(5),a=[];for(let k=0;k<14;k++)a.push({u:(r()-.5)*2.4,v:(r()-.5)*2.2,k:r()<.6?1:2});[[-.9,.3],[.6,-.9],[1,.8],[-.2,1],[.1,-.2]].forEach(q=>a.push({u:q[0],v:q[1],k:3}));return a})();


/* ---------- drawing kit ---------- */
function path(pts){g.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath()}
let GA=1;   // how bright the object being drawn is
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
function A(name,dx=0,dy=0,sc=1){ const a=UA[name], k=c/40*sc, o=P(dx,dy,0), ex=o[0]+a.vb[0]*k, ey=o[1]+a.vb[1]*k;
  a.p.forEach(q=>{ const fill=q.fill&&q.fill!=='none'?tone(q.fill):null, stroke=q.stroke?tone(q.stroke,+(q['stroke-opacity']||1)):null, rule=q['fill-rule']||'nonzero';
    if(g.svgPath){ g.svgPath(q.d,k,ex,ey,fill,stroke,.5/k,rule); return; }
    if(!q.P) q.P=new Path2D(q.d);
    g.save(); g.translate(ex,ey); g.scale(k,k);
    if(fill){ g.fillStyle=fill; g.fill(q.P,rule); }
    if(stroke){ g.strokeStyle=stroke; g.lineWidth=.5/k; g.lineJoin='round'; g.lineCap='round'; g.setLineDash([]); g.stroke(q.P); }
    g.restore(); }); }

// TV 412 on the taxiway: the taxiing drawing with the orange fin of TV 412
UA['plane-tv412-taxi']=JSON.parse(JSON.stringify(UA['plane-taxiing'])); UA['plane-tv412-taxi'].p[45].fill='#E2572B';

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
var route3=function(R,f,al){ if(al<=0||f<=0)return; const PL=poly3(R); soft(PL,f*PL.len,al*Math.min(1,f*4)); };
function plate(u,v,r,al){ if(al<=0) return; r*=.55+.45*Math.min(1,al*1.4); path([[u-r,v-r,0],[u+r,v-r,0],[u+r,v+r,0],[u-r,v+r,0]]); g.fillStyle=KR; g.fill(); }   // an ink patch under a node, so no line shows through it
// a small data square riding a line, drawn on whole pixels
function chip(p,al,C=ORC){ if(al<=0||!p) return; const q=SP(p), hh=Math.max(2,Math.round(.22*c)), ww=Math.round(hh*1.732);   // a ground square seen in iso: twice as wide as tall
  g.fillStyle=mix(C,al); g.beginPath(); g.moveTo(q[0],q[1]-hh); g.lineTo(q[0]+ww,q[1]); g.lineTo(q[0],q[1]+hh); g.lineTo(q[0]-ww,q[1]); g.closePath(); g.fill(); }

/* ---------- the five systems ----------
   port: grid node on the apron where that system's data leaves it.  card: where its label hangs (world x, y, height). */
const SYS=[
  {k:'sched', n:'SCHEDULE',    who:'OPS CONTROL',   port:[8,-5],   card:[6.7,-7.3,13.5], t:'14:10'},
  {k:'stand', n:'STAND PLAN',  who:'GATE B12',      port:[-1,-5],  card:[-5,-8,3.6],     t:'13:30'},
  {k:'crew',  n:'CREW ROSTER', who:'PLANNING', port:[-30,6],  card:[-28.5,.5,5.4],  t:'13:45'},
  {k:'hand',  n:'HANDLING',    who:'GROUND HANDLER',port:[16,11],  card:[26,6,10],    t:'14:25'},
  {k:'sap',   n:'SAP',         who:'FINANCE',       port:[-11,-12],card:[-13.4,-15.4,6.4],t:'13:55'} ];
const TRUE_T='14:10', LZ=-5;
const byK=k=>SYS.find(sy=>sy.k===k);

// routes on the apron grid: they only run along x or y and turn at grid nodes
const CALLS=[ [[8,-5],[8,2],[16,2],[16,11]],           // 1. ops control calls the handler: down past the tower, between the containers and the warehouse, to its door
              [[16,11],[0,11],[0,-5],[-1,-5]] ];        // 2. the handler calls the gate
const CALLERS=[['sched','hand'],['hand','stand']];
const WAIT=[[-30,6],[-30,11],[0,11]];                   // crew planning waits on both: its line runs to where the second call turns
const EXPORTS=[ [[8,-5],[8,-11],[-11,-11],[-11,-12]],
                [[-1,-5],[-1,-11],[-11,-11],[-11,-12]],
                [[-30,6],[-37,6],[-37,-11],[-11,-11],[-11,-12]],
                [[16,11],[29,11],[29,-11],[-11,-11],[-11,-12]] ];
const EXP_K=['sched','stand','crew','hand'];
/* strata, on the ground the airport stands on. ONE loop runs round the apron through the systems where they stand; finance, on the
   landside, joins it by a single branch that passes under the terminal. No second plane and no drops: nothing leaves its place.
   The rule (s4) and the record (s5) travel on the same loop. */
const RING=[[-30,6],[-27,6],[-27,-5],[-20,-5],[-1,-5],[8,-5],[8,2],[16,2],[16,11],[-18,11],[-30,11]];   // the loop, corner by corner, on whole cells
const NODE={crew:0, stand:4, sched:5, hand:8}, TEE=3, JUNC=9;             // where each system sits on the loop; TEE: finance's branch; JUNC: in line with stand B14
const SAPN=[-20,-15], SPUR=[[RING[TEE][0],RING[TEE][1],0],[SAPN[0],SAPN[1],0]], UNDER=[1,8];   // finance's node, its branch, and the cells of it that lie under the terminal
const COVER=[[-40,-14],[-24,-14],[-24,-22],[-10,-22],[-10,-14],[10,-14],[10,2],[30,2],[30,14],[-40,14]], COVER3=[...COVER,COVER[0]].map(p=>[p[0],p[1],0]);
const nodeOf=k=>k==='sap'?SAPN:RING[NODE[k]];
const RL=(()=>{ const L=[0]; for(let i=1;i<=RING.length;i++){ const a=RING[i-1], b=RING[i%RING.length]; L.push(L[i-1]+Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])); } return L; })();   // running length in cells
const RING3=[...RING,RING[0]].map(p=>[p[0],p[1],0]);
function walk(i,j,dir){ const o=[], n=RING.length; for(let k=i;;k=(k+dir+n)%n){ o.push([RING[k][0],RING[k][1],0]); if(k===j) break; } return o; }
const plen=R=>{ let L=0; for(let i=1;i<R.length;i++) L+=Math.abs(R[i][0]-R[i-1][0])+Math.abs(R[i][1]-R[i-1][1]); return L; };
const shortWalk=(i,j)=>{ const a=walk(i,j,1), b=walk(i,j,-1); return plen(a)<=plen(b)?a:b; };
const esInv=x=>Math.acos(1-2*cl(x))/Math.PI;                               // when an eased line reaches a given share of its length
// s3 timing: the loop draws once round, and each system lights as the loop reaches it
const RING_ST=.9, RING_DUR=4.2, SPUR_DUR=1.5, UNI=RING_ST+RING_DUR;        // UNI: the moment the loop closes and all five are one
const SPUR_ST=RING_ST+RING_DUR*esInv(RL[TEE]/RL[RING.length]);
const PLUG_AT=k=>k==='sap'?SPUR_ST+SPUR_DUR:RING_ST+RING_DUR*esInv(RL[NODE[k]]/RL[RING.length]);
// s4: the rule leaves the schedule both ways round the loop: one way to the stand plan, the other to the handler and on to crew planning
const RULE_K=['stand','hand','crew'];
const RULE=[ walk(NODE.sched,NODE.stand,-1), walk(NODE.sched,NODE.crew,1) ], RULE_ST=1.5, RULE_DUR=[1.3,2.6];
const RULE_T=[ RULE_ST+RULE_DUR[0], RULE_ST+RULE_DUR[1]*esInv(plen(walk(NODE.sched,NODE.hand,1))/plen(RULE[1])), RULE_ST+RULE_DUR[1] ];
const RULE_AT=i=>[1.6,1.75,1.9][i];   // s4: the cards follow the schedule the moment the scan has passed
const SCAN_ST=.25, SCAN_DUR=1.25;                                             // s4: strata scans everything it covers once, then the rule runs                                                // when the rule reaches the stand plan, the handler, crew planning
// s5: each system is read along the loop into one record of TV 412, in line with stand B14
const shortDir=(i,j)=>plen(walk(i,j,1))<=plen(walk(i,j,-1))?1:-1;
const RULE_SPEC=[{from:NODE.sched,to:NODE.stand,dir:-1},{from:NODE.sched,to:NODE.crew,dir:1}];
const READ_SPEC=SYS.map(sy=>{ const from=sy.k==='sap'?TEE:NODE[sy.k]; return {from,to:JUNC,dir:shortDir(from,JUNC),spur:sy.k==='sap'}; });
const READ_ST=i=>2.2+i*.35, READ_DUR=2.2;

// how lit each part is in each state. Only what the text names is lit; everything else steps back.
// s0 the flight and its five systems  s1 the flight holding, the teams on the phone, the flight that takes B12
// s2 finance  s3 the five systems  s4 the schedule, the three that follow it, the flight and B14  s5 the flight at B14 and the teams that open its record
const LIT={ sched:[.22,.22,.22,1,1,1], stand:[.22,.22,.5,1,1,1], term:[.22,.3,.22,.3,.3,.3], gate:[.22,.22,.5,.22,.22,.22], crew:[.22,.22,.22,1,1,1], hand:[.22,.22,.22,1,1,1], sap:[.22,.22,.22,1,.22,.22], cargo:[.22,.22,.22,.22,.22,.22], stairs:[.22,.22,.22,.22,1,1], bus:[.22,.22,.22,1,1,1],
            plane:[1,1,.22,.22,1,1], other:[.22,1,.22,.22,.22,.22], b14:[.2,.17,.17,.17,1,1],
            extra:[.2,.17,.17,.17,.17,.18], ground:[.4,.3,.3,.3,.3,.35] };
const K={ calls:[1,1,0,0,0,0], exp:[0,0,1,0,0,0], layer:[0,0,0,1,1,1], rule:[0,0,0,0,1,1], one:[0,0,0,0,0,0] };   // s4 now carries the rule, the arrival at B14 and finance's six seconds
// how long each state's story runs (seconds in time mode; spread over the block in scroll mode)
const LEN=[5, 5, 7.6, 8.4, 7.6, 7.6];
const CAP=[ 'TV 412 / HOLDING / 5 ARRIVAL TIMES',
            t=>'2 CALLS / TV 412 HOLDING '+pad(Math.round(20*cl((t-.3)/10.6)))+' MIN',
            t=>'COST OF DELAY / DAY '+pad(Math.max(1,Math.round(12*cl((t-.8)/4.9)))),
            '5 SYSTEMS / 1 LAYER / 0 COPIED',
            'RULE / THE SCHEDULE SETS ARRIVAL / B14 AT 14:10',
            'TV 412 / B14 / 14:10 / COST ANSWERED IN 6 SEC' ];
const es=t=>.5-.5*Math.cos(Math.PI*cl(t)), eso=t=>Math.sin(Math.PI/2*cl(t));   // soft sine easings: in-out, out

const g0=cv.getContext('2d'); let g=g0; let W=0,H=0,c=0,cx=0,cy=0,D=1,u=1;   // u: the page's text scale, for the labels
/* Layout from Figma (1512 x 982 frame): 12 columns, 20px margins and gutters; the divider closes column 4 (x 497).
   The scene sits in the right panel exactly as in the layout: its origin is 20.7 px right of the panel's centre and 42.1 px below the
   frame's middle, at 14 px a cell. Both scale with the frame. */
function size(){ const PW=pane.clientWidth, PH=pane.clientHeight, X=gfx.offsetLeft;
  u=(parseFloat(getComputedStyle(document.documentElement).fontSize)||10)/10;
  W=Math.max(1,gfx.clientWidth); H=Math.max(1,gfx.clientHeight); D=Math.min(2,devicePixelRatio||1); cv.width=W*D; cv.height=H*D; cv.style.width=W+'px'; cv.style.height=H+'px';
  if(tablet){ const t=Math.min(W/834,H/726); c=11.5*t; cx=W/2+17*t; cy=H/2+35*t; return; }   // Figma 1001:37991: the drawing over the texts, 834 x 726
  const k=Math.min(PW/1512,PH/982); c=14*k; cx=(PW+X)/2+20.7*k-X; cy=PH/2+42.1*k-gfx.offsetTop; }
let OX=0,OY=0;
const P=(x,y,z=0)=>[cx+(x+OX-y-OY)*.866*c, cy+(x+OX+y+OY)*.5*c-z*c];

/* ---------- scene ----------
   Each asset is the user's drawing. A(name,dx,dy) moves it from where it was drawn by whole cells. */
const bldg={ tall:(x1,y1)=>A('building-tall',x1+2.6,y1+20), mid:(x1,y1)=>A('building-mid',x1-8.2,y1+20), low:(x1,y1)=>A('building-low',x1-19.5,y1+20) };
const AX0=-38,AX1=28,AY0=-10,AY1=12;   // apron
const STANDS=[-18,-2];                  // B14, B12
function ground(){
  // every line on whole cells, so it lies on the background grid
  path([[AX0,AY0,0],[AX1,AY0,0],[AX1,AY1,0],[AX0,AY1,0]]); g.strokeStyle=ink(.5*GA); g.lineWidth=.5; g.stroke();
  STANDS.forEach(x=>{ seg([x,-5,0],[x,AY1,0],.5,[7,4]); seg([x-3,-6,0],[x+3,-6,0],.5);                       // lead-in line, stop bar
    [x-8,x+8].forEach(q=>seg([q,-5,0],[q,10,0],.3,[2,3])); seg([x-8,10,0],[x+8,10,0],.3,[2,3]); });            // stand box
  [[-5,-5],[1,-5],[-5,9],[1,9]].forEach(p=>A('cone',p[0],p[1]));
  const X0=-50,X1=34;
  seg([X0,13,0],[X1,13,0],.45); seg([X0,19,0],[X1,19,0],.45); seg([X0,16,0],[X1,16,0],.5,[10,8]);               // taxiway, centre line on y = 16
  seg([X0,21,0],[X1,21,0],.55); seg([X0,27,0],[X1,27,0],.55); seg([X0,24,0],[X1,24,0],.6,[22,14]);               // runway, centre line on y = 24
  [-34,-18,-2,14].forEach(x=>{ seg([x-1,19,0],[x-1,21,0],.4); seg([x+1,19,0],[x+1,21,0],.4); });                          // runway exits, one in line with each stand
  for(let i=0;i<5;i++) seg([-30,22+i,0],[-24,22+i,0],.7,null,0,2);                                                 // threshold bars
  seg([-46,-11,0],[32,-11,0],.35); seg([-46,-12,0],[32,-12,0],.35);                                                // landside road
}
// zones: draw order back to front (small x+y first) is handled by listing them in that order
function landside(){ bldg.tall(-2.6,-20); bldg.mid(8.2,-20); bldg.low(19.5,-20); bldg.low(-26,-14); bldg.mid(2,-14); }
function sapOffice(){ A('office-sap',-21.2,-22); }                                  // finance HQ, landside: x -18..-15, y -17.5..-13.5
function terminalZone(){ A('terminal'); }
function towerZone(){ A('control-tower'); }
function beacon(T){ const k=es(.5+.5*Math.sin(T*2.2)); if(k>.04){ const q=P(6.7,-7.3,9.2); g.fillStyle=mix(ORC,GA*k); g.fillRect(q[0]-1.5,q[1]-1.5,3,3); } }   // the tower light breathes, it does not blink
function east(){ A('hangar'); A('fuel-tanks'); A('radar',14,6); }   // the radar is background, not ops control
let MV={bus:0,vans:0,stairs:0};   // how far the crew bus and the handler's vans have driven toward B14 (cells along +x)
function crewZone(){ bldg.mid(-28,3.5); }
function crewBus(){ A('crew-bus',-25+MV.bus,-2); }
function containers(){ A('cargo-containers',-7,-1); }
function handZone(){ A('cargo-warehouse',-6,0); }
function handVans(){ A('van',-36+MV.vans,8); A('van',-33.5+MV.vans,8); }   // the handler's vans wait at the west end of the apron

/* ---------- background traffic ----------
   The airport keeps working behind the story: a van and the airport bus on the landside road.
   Each drives in the direction its drawing faces, stops where it has a reason to, leaves the frame and comes round. */
function trip(T,{x0,x1,speed,stops=[],offset=0}){
  // drive x0 -> x1 at a steady speed. Slow down over the last few cells into a stop, pull away over the first few out of it.
  const v=Math.abs(speed), dir=Math.sign(x1-x0), legs=[]; let x=x0, fromStop=false;
  [...stops,[x1,0]].forEach(([xs,w],i)=>{ const toStop=i<stops.length, L=Math.abs(xs-x);
    const a1=fromStop?Math.min(3,L/2):0, a2=toStop?Math.min(3,L/2):0;
    legs.push({a:x,L,a1,a2,d:(L+a1+a2)/v}); if(w) legs.push({a:xs,L:0,d:w}); x=xs; fromStop=toStop; });
  const total=legs.reduce((s,l)=>s+l.d,0)+8;                         // a pause off screen before it comes round
  let t=((T+offset)%total+total)%total;
  for(const l of legs){ if(t<=l.d){ if(!l.L) return l.a;
      const t1=2*l.a1/v, t3=2*l.a2/v, t2=l.d-t1-t3; let d;
      if(t<t1) d=v*t*t/(2*t1);                                      // pulling away
      else if(t<t1+t2) d=l.a1+v*(t-t1);                              // cruising
      else { const r=l.d-t; d=l.L-v*r*r/(2*t3); }                    // braking into the stop
      return l.a+dir*d; }
    t-=l.d; }
  return x1+dir*60;                                                   // off screen
}
const LANE_LAND=-12;
function trafficLandside(T){
  A('van',trip(T,{x0:-60,x1:40,speed:1.1,offset:0}),LANE_LAND);
  A('crew-bus',trip(T,{x0:-60,x1:40,speed:.9,offset:30,stops:[[-14,6]]})+9,LANE_LAND-7.5);   // airport bus: stops at the terminal kerb
}
/* ---------- the two flights ----------
   Taxiing, a plane faces -x; parked, it faces the terminal (-y). The two drawings are mirror images, so a plane turns at a grid node
   by swapping drawings. A plane's middle sits 2.5 cells ahead of where it is placed. */
let TV=null, OTHER=null;
const TV_GO=1.8, TV_IN=4.9;                       // s4: TV 412 leaves the hold, then turns into B14 just after the vehicles are in place
function flights(){
  // TV 412: s0 taxis in and holds on the taxiway. s1 to s4 holds. s5 taxis to B14 and turns in.
  if(to<4){ TV={a:'plane-tv412-taxi', x:sm('tvx',lerp(40,12,es(pr(0,.2,2.6))),.7), y:16}; }
  else { const f1=es(pr(4,TV_GO,3)), f2=es(pr(4,TV_IN,1.6));
    TV= f2<=0 ? {a:'plane-tv412-taxi', x:lerp(12,FL[0]-2.5,f1), y:16} : {a:'plane-tv412', x:FL[0], y:lerp(13.5,.6,f2)}; }
  // s1: while the teams are on the phone, another flight lands and takes B12
  if(to<1) OTHER=null;
  else if(to>1) OTHER={a:'plane-parked', x:-2, y:.6};
  else { const o1=pr(1,.2,1.4), o2=pr(1,1.7,1.2);
    OTHER= o1<=0 ? null : o2<=0 ? {a:'plane-taxiing', x:lerp(60,-4.5,eso(o1)), y:24} : {a:'plane-parked', x:-2, y:lerp(21.5,.6,es(o2))}; }
}
const isTaxi=q=>q.a.indexOf('taxi')>0, front=q=>q&&(isTaxi(q)||q.y>=12);
const drawPlane=q=>{ if(q) A(q.a,q.x,q.y,1); };
const mid=q=>isTaxi(q)?[q.x+2.5,q.y]:[q.x,q.y+2.5];
function stands(){ A('jet-bridge',-15.7,0); }   // stand B14
function stairsTruck(){ g.save(); g.translate(2*cx,0); g.scale(-1,1); A('stairs-truck',1+MV.stairs*.625,-13); g.restore(); }   // mirrored so it faces +y: it waits on stand B14 and runs down past the wing to the tail, clear of the vans and the bus
function b12bridge(){ A('jet-bridge',.3,0); }
function service(){ A('baggage-train'); }
function masts(){ [[-38,-4],[-24.5,-5.6],[-10,-5.6],[9.4,1.5],[11.5,10.5],[-38,10.5],[27,10.5]].forEach(p=>A('light-mast',p[0],p[1])); }

/* ---------- state machine ----------
   Two ways to run the story. SCROLL: the story inside each block follows the scroll position, so scrolling back plays it backwards.
   TIME: entering a block starts its story on a clock. The opening block always runs on the clock, since it is on screen before any scroll. */
const MODE='time';   // each step plays as a sequence when the reader reaches it
let s=0, from=0, to=0, t0=1e-6, tArr=0, DUR=2000, ts=0, Gd=0, Gv=0, lastNow=0, shown=-1;
const DBG=null;
let GH=null, DEFER=null, INGHOST=false;   // GH: the scene being left. It keeps running and fades out over the new one, so nothing vanishes in one frame
function go(i){ if(i===to&&t0>0)return; if(t0>0&&!DBG) GH={to,from,s,tArr,start:performance.now()}; const back=i<to; from=s; to=i; t0=tArr=performance.now(); if(back) tArr-=(LEN[i]+3)*1000; }   // back: the step is shown as it ended, not replayed
const N=CAP.length;
function val(arr){ const i=Math.floor(s), f=s-i; return lerp(arr[i], arr[Math.min(N-1,i+1)], f); }
const pr=(st,delay,dur)=>to===st?cl((ts-delay)/dur):(to>st?1:0);      // progress of a step inside a state (finished once we are past it)
// a soft window inside a state: rises over f seconds from st, falls over f seconds before st+len
const win=(state,st,len,f=.5)=>to===state?es(Math.min((ts-st)/f,(st+len-ts)/f)):0;
// a line is bright while it draws, then settles to a quiet level over a second
const settle=(state,end,hi=.8,lo=.45)=>to===state?lerp(hi,lo,es((ts-end)/1.2)):(to>state?lo:hi);
// where the reader is: block index + how far through it (0..1). A block starts when its text passes 60% of the screen.
// where the reader is: step index + how far through it (0..1). Each step owns a stretch of the pinned section's scroll, in screen heights.
let LENV=MODE==='scroll'?[1.2,1.9,1.9,1.9,1.9,2.1]:[1,1.1,1.1,1.1,1.1,1.3];   // screen heights of scroll per step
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
const CARD_OFF={sched:[0,-11],stand:[0,-2],crew:[-15,-22],hand:[3,-28],sap:[0,-7]};   // nudges from the edited scene 2, in px at the 1512 frame
const sysBox=(sy,al,time,who,o)=>{ const kk=c/14, off=CARD_OFF[sy.k]||[0,0], a0=P(...sy.card), a=[a0[0]+off[0]*kk,a0[1]+off[1]*kk], b0=P(sy.card[0],sy.card[1],sy.k==='stand'?-1.3:sy.k==='sched'?8.6:sy.card[2]-1.6), base=[b0[0]+off[0]*kk,b0[1]]; al=1;   // cards stay fully lit; the stand plan's leader runs down to the gate's bridge
  return box(a,base,['ARRIVAL  ',time],typeof who==='string'?sy.n+' / '+who:{a:sy.n+' / '+who.a,b:sy.n+' / '+who.b,k:who.k},lerp(.3,1,cl((al-.3)/.7))*(o.fade??1),o); };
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
    g=OG.g; INGHOST=true; DEFER=[]; scene(now); DEFER=null; INGHOST=false; g=kg;
    [CA,CB,CC]=kc; [to,from,s,ts]=keep; }
  else GH=null;
  DEFER=gk>0?[]:null; scene(now);
  if(gk>0){ g.setTransform(1,0,0,1,0,0); g.globalAlpha=gk; g.drawImage(OG.cv,0,0); g.globalAlpha=1; g.setTransform(D,0,0,D,0,0); }
  const L=DEFER; DEFER=null; if(L) L.forEach(f=>f());   // the labels of the new scene sit on top; their text changes resolve out of scrambled characters
}
function scene(now){
  g.setTransform(D,0,0,D,0,0); g.fillStyle=KR; g.fillRect(0,0,W,H);
  const kv=a=>a[to], calls=kv(K.calls), exp=kv(K.exp), layer=kv(K.layer), rule=kv(K.rule), one=kv(K.one), T=now/1000+TOFF;
  flights();
  const uniFlash=to===3?cl(es(Math.min((ts-UNI+.3)/.9,(UNI+2.6-ts)/1.6))):0;       // the moment the loop closes: loop, nodes and all five cards lift together, then ease back
  // s4: once the rule reaches them, the crew bus and the handler's vans drive to B14
  // s4: once the rule reaches them, the stairs, the handler's vans and the crew bus move up to the edge of stand B14.
  // s5: they roll into place just before TV 412 turns in, on time to the second.
  MV.stairs=8*es(pr(4,RULE_AT(0)+.2,2.6)); MV.vans=9*es(pr(4,RULE_AT(1)+.2,2.4)); MV.bus=6*es(pr(4,RULE_AT(2)+.2,1.8));
  // s1 ends on the flight that took B12: once it is parked, everything steps back except the two planes and the gate
  const F1=to===1?es(pr(1,3.6,1)):(to===2&&from===1&&s<2?1:0), KEEP1={plane:1,other:1,gate:1,stand:1,ground:1};
  const SRC2={sched:1,crew:1,hand:1};
  // s0: ops control lights, then the handler, then crew planning; each sends its line out as it lights. s1: the gate lights when B12 is taken
  const ON0={sched:1.4,hand:1.9,crew:2.4}, ON1={stand:2.9,gate:2.9};
  const onLit=k=>Math.max(to<=1&&ON0[k]!==undefined?es(pr(0,ON0[k],.5)):0, to===1&&ON1[k]!==undefined?es(pr(1,ON1[k],.6)):0);
  const LV=k=>{ let v=Math.max(val(LIT[k]),onLit(k));
    if(F1>0&&!KEEP1[k]) v=lerp(v,Math.min(v,.22),F1);
    if(to===2){ if(SRC2[k]) v=Math.max(v,.5*es(pr(2,0,1))); if(k==='sap') v=Math.max(v,es(pr(2,3,1.2))); }
    if(to===4&&k==='sap') v=Math.max(v,es(pr(4,6.6,1)));
    if(to===3&&k==='sap'&&from>1.5) v=1;   // finance stays lit from s2 into s3: no dip while the rest comes up
    return v; };

  if(GRID){ ensureGrid(); blit(CG); }

  // strata states: the area inside the loop is kept clean. No background grid in it, so the loop reads as one plate.
  if(layer>0){ const Z=RING.map(q=>P(q[0],q[1],0)); g.globalAlpha=es(layer); g.fillStyle=KR; g.beginPath(); Z.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.globalAlpha=1; }

  // every story line lies on the ground, under everything it passes: only the background grid is under it
  let pile=[];
  // s3 on: a faint outline round everything strata covers. s4: one scan sweeps the covered ground before the rule runs.
  const scf=0, scx=lerp(-42,32,es(scf));
  if(layer>0){ const CP=poly3(COVER3), Pl=CP.len, dB=CP.L[8], gg=es(pr(3,.1,2)), col=mix(ORC,layer);
    span(CP,0,gg*dB/2,col); span(CP,Pl-gg*(Pl-dB)/2,Pl,col); span(CP,dB-gg*dB/2,dB,col); span(CP,dB,dB+gg*(Pl-dB)/2,col);
  }             // the five records of TV 412, one per system

  if(layer>0){
    // s3: ONE loop draws round the apron, solid and unbroken. As it reaches a system, that system's node lights. No drops, no second plane.
    const RP=poly3(RING3), SPL=poly3(SPUR), rf=es(pr(3,RING_ST,RING_DUR)), sf=es(pr(3,SPUR_ST,SPUR_DUR)), uni=to===3?es((ts-UNI)/1.2):(to>3?1:0);
    const ringA=lerp(settle(3,UNI+1,.8,.5),1,uniFlash)*layer*.5;
    soft(RP,rf*RP.len,ringA*Math.min(1,rf*6)); soft(SPL,sf*SPL.len,ringA*Math.min(1,sf*6));
    // once the loop is closed, two lights keep travelling round it through every system, and one goes out to finance and back: one circuit
    // no dots run on the loop: the loop itself is the message
    // s4: the rule leaves the schedule and runs both ways round the loop into the three systems that follow it
    const D=RP.L, Lr=RP.len, rlen=(i,j,dir)=>dir>0?((D[j]-D[i]+Lr)%Lr):((D[i]-D[j]+Lr)%Lr);
    // s5: each system is read along the loop into one record of TV 412, in line with its stand
    const SR=poly3([SPUR[1],SPUR[0]]);
    READ_SPEC.forEach((r,i)=>{ const f=es(pr(5,READ_ST(i),READ_DUR)), len=rlen(r.from,r.to,r.dir), sp=r.spur?SR.len:0, d=f*(sp+len), al=settle(5,READ_ST(i)+READ_DUR,1,.74)*one*Math.min(1,f*5); let tip=null;
      if(r.spur&&d>0){ soft(SR,d>=sp?SR.len:d,al); tip=ptPx(SR,Math.min(d,sp)); }
      if(d>sp) tip=rsoft(RP,D[r.from],r.dir,len,d-sp,al);
      if(to===5&&f>0&&f<1) chip(tip,one*Math.min(1,f*8,(1-f)*10)); });
    // the part of finance's branch that lies under the terminal is drawn low, so it reads as passing beneath the building
    if(sf>0){ const u=SPL.len/plen(SPUR); span(SPL,UNDER[0]*u,Math.min(sf*SPL.len,UNDER[1]*u),mix(FGC,.26*layer)); }
  }
  const q1=1-.75*F1, WD1=to>1?1:0;   // WD1: the calls withdraw as the other flight lands                                                     // how far the calls have stepped back at the end of s1
  // s0: each line leaves its system as it lights and runs out at the same speed as the others. It keeps running through s1.
  const LSPD=260*c/14;
  [[CALLS[0],ON0.sched],[CALLS[1],ON0.hand],[WAIT,ON0.crew]].forEach(([R,st0],i)=>{ const PL=poly3(flat(R)), st=st0+.2, dur=PL.len/LSPD, f=pr(0,st,dur), on=es(pr(0,st+dur,1))*(1-WD1);
    const r0=Math.max(WD1,1-calls)*PL.len; if(r0>=PL.len) return;
    span(PL,r0,f*PL.len,mix(FGC,lerp(.78,.58,on)*Math.min(1,f*4)),[5,5],-T*34);
    if(on>0){ const gap=PL.len+150, dd=(((T*34+i*130)%gap)+gap)%gap, a=Math.min(1,dd/40,(PL.len-dd)/40); if(dd<PL.len&&dd>r0) chip(ptPx(PL,dd),.95*cl(a)*on); } });
  // s2: each system sends a report to finance, one after another. The dashes creep toward the office, and each report creeps with them
  //     at the same slow pace; when one lands, the pile at finance grows.
  if(exp>0) EXPORTS.forEach((R,i)=>{ const st=.8, f=es(pr(2,st,2.2)), PL=poly3(flat(R)), on=es(pr(2,st+1.5,1.2)), v=34, off=-T*v;
    const r0=0;
    span(PL,r0,f*PL.len,mix(FGC,lerp(.78,.58,on)*Math.min(1,f*4)*exp),[5,5],off-PL.len);   // dash phase counted from finance: shared stretches line up dash on dash
    if(on>0){ const gap=PL.len+150, d=(((T*v+i*130)%gap)+gap)%gap, a=Math.min(1,d/40,(PL.len-d)/40); if(d<PL.len&&d>r0) chip(ptPx(PL,d),.95*cl(a)*exp*on); }
    pile.push(es(pr(2,st+2+i*.15,.6)));
  });
  GA=val(LIT.ground); ground(); GA=1;
  SYS.forEach(sy=>tile(sy.port[0],sy.port[1],0,3,to<=1?Math.max(val(LIT[sy.k]),onLit(sy.k)):LV(sy.k),.2));   // the nodes stay lit when s1 steps back
  // objects, back to front. Static parts come from bitmaps; anything that moves is drawn live between them.
  const X=(key,f)=>{ GA=LV(key); f(); GA=1; };
  // a plane turns by changing drawing. So the cut is not seen, it dims just before the turn and comes back up in the new pose.
  const dipTV=to===4?es(Math.abs(ts-TV_IN+.05)/.6):1, dipO=to===1?es(Math.abs(ts-1.65)/.3):1, XP=(key,q,dip)=>{ GA=LV(key)*lerp(.1,1,dip); drawPlane(q); GA=1; };
  const lk=Object.keys(LIT).map(q=>LV(q).toFixed(2)).join()+'|'+[W,H,D].join();
  into(CA,lk,()=>{ X('extra',landside); X('sap',sapOffice); }); blit(CA);
  X('extra',()=>trafficLandside(T));
  into(CB,lk,()=>{ X('extra',masts); X('term',terminalZone); X('sched',towerZone); X('extra',east); X('crew',crewZone); }); blit(CB);
  X('sched',()=>beacon(T));
  X('crew',crewBus);   // the bus and the vans belong to crew roster: they light with its building
  if(OTHER&&!front(OTHER)) XP('other',OTHER,dipO); if(!front(TV)) XP('plane',TV,dipTV);
  into(CC,lk,()=>{ X('b14',stands); X('gate',b12bridge); X('cargo',service); X('extra',containers); X('hand',handZone); }); blit(CC);
  X('crew',handVans); X('stairs',stairsTruck);
  // planes in front of the apron, drawn back to front so the nearer one covers the farther
  [[OTHER,'other',dipO],[TV,'plane',dipTV]].filter(q=>front(q[0])).sort((a,b)=>{ const A=mid(a[0]),B=mid(b[0]); return (A[0]+A[1])-(B[0]+B[1]); }).forEach(q=>{ if(q[1]==='plane'&&DEFER) DEFER.push(()=>XP(q[1],q[0],q[2])); else XP(q[1],q[0],q[2]); });   // during a scene change TV 412 is drawn once, over the fading old scene, so it never doubles

  const cardLit={}; SYS.forEach(sy=>cardLit[sy.k]=LV(sy.k));
  if(layer>0){
    SYS.forEach(sy=>{ const n=nodeOf(sy.k), j=es(pr(3,PLUG_AT(sy.k)-.25,1.1))*layer, hot=lerp(.7,1,uniFlash);
      plate(n[0],n[1],.62,j); tile(n[0],n[1],0,2,j*hot,.62); tile(n[0],n[1],0,3,j,.26); });
    const J=RING[JUNC], rec=es(pr(5,5.2,1.3))*one; for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){ plate(J[0]+i,J[1]+j,.42,rec); tile(J[0]+i,J[1]+j,0,(i||j)?2:3,rec,.42); }
  }
  const top=pile.filter(v=>v>0).length-1;
  pile.forEach((v,d)=>{ if(v<=0) return; const z=d*.22; tile(-8.6,-13.4,z,d===top?3:1,exp*.9*v,.5); tile(-8.6,-13.4,z,2,exp*v,.5); });
  // s3: a system's card brightens once it is plugged in
  if(to===3) SYS.forEach(sy=>{ cardLit[sy.k]=lerp(.45,cardLit[sy.k],es(pr(3,PLUG_AT(sy.k)-.25,1.1))); });

  // cards: each system's arrival time for TV 412
  SYS.forEach((sy,i)=>{ let time=sy.t, who=sy.who, fade=1;
    const flip=(at)=>{ const k=es((ts-at)/1.1); return k<=0?null:k; };
    if(sy.k!=='sched'){ const ri=RULE_K.indexOf(sy.k);
      const k= ri>=0 ? (to===4?flip(RULE_AT(ri)):to>4?1:null) : (to===4?flip(6.6):to>4?1:null);   // finance gets 14:10 at the end, with its answer
      if(k) time=k>=1?TRUE_T:{a:sy.t,b:TRUE_T,k};
      if(sy.k==='stand'&&k) who=k>=1?'GATE B14':{a:'GATE B12',b:'GATE B14',k}; }
    if(to===0){ const k=es((ts-.3-i*.225)/.55); time=k>=1?sy.t:{a:'--:--',b:sy.t,k}; }                 // each system reports its own number, one after another
    const flash=Math.max(sy.k==='sched'?win(4,.2,LEN[4],.6):0,uniFlash);
    const bx=sysBox(sy,cardLit[sy.k],time,who,{inv:sy.k==='sched'?sm('schedinv',to>=4?es(pr(4,.1,.6)):0,.2):0, hide:sy.k==='stand'?sm('standhide',to>=4?1:0,.25):0, id:sy.k,flash:sm(sy.k+'f',flash,.25),c1:lerpC(FGC,ORC,sm(sy.k+'c',to>=4&&(time===TRUE_T||time.b===TRUE_T)?1:0)),fade});
    if(sy.k==='sched') note(bx,'SETS ARRIVAL','',rule*(1-one)*es(pr(4,.1,.8)),ORC);
    if(sy.k==='sap'){
      if(exp>0){ const t2=to===2?ts:to>2?LEN[2]:0, days=Math.max(1,Math.round(12*cl((t2-.8)/4.9))), done=t2>5.9;      // t2: the finance state's own clock, held at its end once we are past it
        note(bx,'COST OF DELAY  ','12 DAYS',exp*es(pr(2,3.3,.3)),ORC,'cod2'); }   // once the reports have landed, the whole line resolves at once; no counting
      if(to>=4) note(bx,'COST OF DELAY  ','6 SEC',es(pr(4,6.8,.8)),ORC,'cod4'); }
  });

  // the flight's own label rides with it
  { const m=mid(TV), kk=c/14, a0=P(m[0]-2,m[1],7.5), a=[a0[0]-11*kk,a0[1]+4*kk], b0=P(m[0]-2,m[1],4.2), base=[b0[0]-11*kk,b0[1]], mins=Math.round(20*cl((ts-.2)/4.4));
    const st= to===0 ? (pr(0,.2,2.6)<1?'40 MIN LATE':'HOLDING') : to===1 ? 'HOLDING '+pad(mins)+' MIN' : to===2 ? 'HOLDING '+pad(Math.min(99,20+Math.floor(Math.max(0,ts)*1.5)))+' MIN' : to<4 ? 'HOLDING' : (pr(4,TV_IN,1.6)>=1 ? 'AT B14 / 14:10' : ts>RULE_AT(0) ? 'TO B14 / 14:10' : 'HOLDING');
    box(a,base,['TV 412',''],st,lerp(.3,1,cl((val(LIT.plane)-.3)/.7))*dipTV,{id:'tv',m:.4,skel:true,c2w:sm('tvc',to===1||to===2?1:0),hot:'14:10'}); }
  // the flight that takes B12
  if(OTHER&&calls>0){ const k=es(pr(1,2.9,.6)); if(k>0){ const m=mid(OTHER), a=P(m[0],m[1],7), kk=c/14; text('B12 TAKEN',a[0]+11*kk,a[1]+14*kk,calls*k,'center',false,ORC); } }
  // the spine's label, over the scene: this line is strata
  if(false){ const lb=P(-23,11,0); text('STRATA',lb[0]+10,lb[1]-7,layer*(1-one)*es(pr(3,RING_ST+.6,1.4)),'left'); }
  // s5: the record all five systems read
  if(one>0){ const r=P(RING[JUNC][0]+2,RING[JUNC][1]+2,0); text('TV 412 / ONE RECORD',r[0]+8,r[1]+18,one*es(pr(5,5.6,1.1)),'left'); }

}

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
