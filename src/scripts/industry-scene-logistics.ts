// @ts-nocheck
// The logistics scene of an industry page's Problem section: one isometric cross-dock hub that plays a story for each of
// the five texts beside it. Ported from the user's file (reference/industry-story/logistics-layout.html, 2026-12-15) the
// way the aviation scene was: the canvas and its box come from the page, the text column and the scrolling are the
// page's (industry-story.ts), the labels follow the page's text scale, and the review controls, the scroll mode and
// the SVG recorder are left out. The drawings are in industry-story-art-logistics.ts. It keeps its own colours, as any
// graphic does.
import { UA, NA } from './industry-story-art-logistics';

/** the drawing's size and place on a tablet: cell size, then the centre's offset, in px of the 834 x 726 frame */
const TABLET = [11.5, 44, 55];

export function createScene(cv, pane, gfx, tablet=false) {
let played=false, raf=0;
/* ===== strata · industries / logistics cargo story =====
   One fixed isometric scene (no camera moves). Five systems sit in five places around the Brno cross-dock hub.
   The text column on the left scrolls over it; the block in view lights the part of the hub it talks about.
   s0 five answers for one shipment · s1 three calls · s2 exports merged by hand · s3 read in place · s4 one rule */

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
function A(name,dx=0,dy=0,sc=1){ const a=UA[name], k=c/40*sc, o=P(dx,dy,0), ex=o[0]+a.vb[0]*k, ey=o[1]+a.vb[1]*k;
  a.p.forEach(q=>{ const fill=q.fill&&q.fill!=='none'?tone(q.fill):null, stroke=q.stroke?tone(q.stroke,+(q['stroke-opacity']||1)):null, rule=q['fill-rule']||'nonzero';
    if(g.svgPath){ g.svgPath(q.d,k,ex,ey,fill,stroke,.5/k,rule); return; }
    if(!q.P) q.P=new Path2D(q.d);
    g.save(); g.translate(ex,ey); g.scale(k,k);
    if(fill){ g.fillStyle=fill; g.fill(q.P,rule); }
    if(stroke){ g.strokeStyle=stroke; g.lineWidth=.5/k; g.lineJoin='round'; g.lineCap='round'; g.setLineDash([]); g.stroke(q.P); }
    g.restore(); }); }

/* Mai's edited drawings of the hub, its office, the pallets and the trucks (exported at 40 px a cell).
   O: where the drawing's top-left corner sits relative to its anchor point, at 40 px a cell. */

function SA(name,W){ const a=NA[name], k=c/40, o=P(W[0],W[1],W[2]||0), ex=o[0]+a.O[0]*k, ey=o[1]+a.O[1]*k;
  a.p.forEach(q=>{ const fill=q.fill?tone(q.fill):null, stroke=q.stroke?tone(q.stroke,+(q['stroke-opacity']||1)):null, rule=q['fill-rule']||'nonzero';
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
  {k:'tms',     n:'TMS',           who:'PLANNING',   port:[-22,-15], card:[-25.5,-19.5,8.4], t:'ON TRUCK'},
  {k:'hub',     n:'HUB SCAN',      who:'BRNO',       port:[-16,-2],  card:[-7,-5.5,5],      t:'ON DOCK 6'},
  {k:'broker',  n:'BROKER PORTAL', who:'CUSTOMS',    port:[-35,1],   card:[-39,-5,5.4],      t:'CUSTOMS HOLD'},
  {k:'carrier', n:'CARRIER',       who:'LINEHAUL',   port:[15,-2],   card:[19,-7.5,7.2],     t:'ETA 16:40'},
  {k:'sap',     n:'SAP',           who:'FINANCE',    port:[-8,-15],  card:[-10,-18.2,8.2],   t:'INVOICED', tgt:()=>assetPt('office-sap',-6,-16.2,3.9,[134.6,86])} ];
const TRUE_T='DOCK 6 / HOLD';
const byK=k=>SYS.find(sy=>sy.k===k);

/* ---------- the Brno hub ----------
   A cross-dock along x. Its eight doors face the yard (+y) over a raised dock platform. Trucks back up to the platform edge. */
const HX0=-34, HX1=5, HY0=-12, HY1=-5, HH=3, PLAT=1.4, PZ=.62;      // hub box, platform depth and height
const DOCK=i=>-31.5+3*i;                                            // x of dock i's centre, i = 0..11
const DOCK6=DOCK(5), YREAR=HY1+PLAT;                                // BF-20417's dock; trucks' rear doors stop at the platform edge
const TRL=6.3, CAB=1.75;                                            // trailer and tractor length, in cells
const PAL=[DOCK6-.5,HY1+.2];                                        // the pallet, on the platform at dock 6

/* routes on the ground grid: they only run along x or y and turn at grid nodes */
const CUST=[-12,-26];                                               // the customer's office, behind the yard
const CALLS=[ [CUST,[-12,-20],[-22,-20],[-22,-15]],                 // 1. the customer calls customer service
              [[-22,-15],[-35,-15],[-35,-2],[-16,-2]],              // 2. customer service calls the hub
              [[-16,-2],[-16,1],[-35,1]] ];                         // 3. the hub calls the broker
const CALLERS=[['tms'],['tms','hub'],['hub','broker']];
const EXPORTS=[ [[-22,-15],[-8,-15]],
                [[-16,-2],[-35,-2],[-35,-15],[-8,-15]],
                [[-35,1],[-35,-15],[-8,-15]],
                [[15,-2],[15,-15],[-8,-15]] ];
const EXP_K=['tms','hub','broker','carrier'];
/* strata, on the ground the hub stands on. ONE loop runs round the hub through the five systems where they stand.
   The rule (s4) travels on the same loop. */
const RING=[[-35,-15],[-35,1],[-16,1],[-16,-2],[15,-2],[15,-15],[-8,-15],[-22,-15]];
const NODE={broker:1, hub:3, carrier:4, sap:6, tms:7};
const COVER=[[-46,-24],[26,-24],[26,12],[-46,12]], COVER3=[...COVER,COVER[0]].map(p=>[p[0],p[1],0]);
const nodeOf=k=>RING[NODE[k]];
const RL=(()=>{ const L=[0]; for(let i=1;i<=RING.length;i++){ const a=RING[i-1], b=RING[i%RING.length]; L.push(L[i-1]+Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])); } return L; })();
const RING3=[...RING,RING[0]].map(p=>[p[0],p[1],0]);
function walk(i,j,dir){ const o=[], n=RING.length; for(let k=i;;k=(k+dir+n)%n){ o.push([RING[k][0],RING[k][1],0]); if(k===j) break; } return o; }
const plen=R=>{ let L=0; for(let i=1;i<R.length;i++) L+=Math.abs(R[i][0]-R[i-1][0])+Math.abs(R[i][1]-R[i-1][1]); return L; };
const esInv=x=>Math.acos(1-2*cl(x))/Math.PI;
const RING_ST=.9, RING_DUR=4.2, UNI=RING_ST+RING_DUR;
const PLUG_AT=k=>RING_ST+RING_DUR*esInv(RL[NODE[k]]/RL[RING.length]);   // when the loop reaches each system
// s4: the cards follow the hub scan once it has set the status; finance last, with its answer
const RULE_K=['tms','broker','carrier'], RULE_AT=i=>[1.6,1.75,1.9][i];
const NEXT_GO=.6, NEXT_TURN=3.15, NEXT_IN=3.4, MIL_OUT=3.2, MIL_TURN=5.4;
const LOAD_X=1, LOAD_IN=2.4, NEXT_OUT=3.6, NEXT_TURN2=5.8;   // s4: BF-20417 slides to dock 5 and into the trailer; the truck pulls out and turns onto the road                      // s4: the 18:00 truck drives in, turns, and backs onto dock 5

// how lit each part is in each state. Only what the text names is lit; everything else steps back.
// s0 the shipment and its five systems  s1 customer service, the hub, the broker, the truck that leaves  s2 finance  s3 the five systems  s4 the hub scan sets status
const LIT={ tms:[1,1,.5,1,1], hub:[1,1,.5,1,1], broker:[1,1,.5,1,1], carrier:[1,.22,.5,1,1], sap:[1,.22,.22,1,1],   // s0: each lights as its card reports (see LV)
            cust:[.17,1,.17,.17,.17], pallet:[1,1,.5,.5,1], milan:[1,1,.22,.22,.22], next:[.22,.22,.22,1,1], dock:[.3,.3,.22,.3,.3],
            extra:[.2,.17,.17,.17,.17], ground:[.4,.3,.3,.3,.3] };
const K={ calls:[0,1,0,0,0], exp:[0,0,1,0,0], layer:[0,0,0,1,1], rule:[0,0,0,0,1], one:[0,0,0,0,0] };
const LEN=[5, 7.6, 7.6, 8.4, 7.6];
const CAP=['','','','',''];
const es=t=>.5-.5*Math.cos(Math.PI*cl(t)), eso=t=>Math.sin(Math.PI/2*cl(t));

const g0=cv.getContext('2d'); let g=g0; let W=0,H=0,c=0,cx=0,cy=0,D=1,u=1;   // u: the page's text scale, for the labels
/* Layout from Figma (1512 x 982 frame): 12 columns, 20px margins and gutters; the divider closes column 4 (x 497).
   The scene sits in the right panel at 14 px a cell; it scales with the frame. */
function size(){ const PW=pane.clientWidth, PH=pane.clientHeight, X=gfx.offsetLeft;
  u=(parseFloat(getComputedStyle(document.documentElement).fontSize)||10)/10;
  W=Math.max(1,gfx.clientWidth); H=Math.max(1,gfx.clientHeight); D=Math.min(2,devicePixelRatio||1); cv.width=W*D; cv.height=H*D; cv.style.width=W+'px'; cv.style.height=H+'px';
  if(tablet){ const t=Math.min(W/834,H/726); c=TABLET[0]*t; cx=W/2+TABLET[1]*t; cy=H/2+TABLET[2]*t; return; }   // the drawing over the texts, 834 x 726
  const k=Math.min(PW/1512,PH/982); c=14*k; cx=(PW+X)/2+20.7*k-X; cy=PH/2+42.1*k-gfx.offsetTop; }
let OX=4,OY=4;   // moves the whole yard so it sits centred in the panel
const P=(x,y,z=0)=>[cx+(x+OX-y-OY)*.866*c, cy+(x+OX+y+OY)*.5*c-z*c];

/* ---------- placing the drawn assets ----------
   Each of Mai's assets was drawn somewhere in the airport. nat() finds its near ground corner from its frame and its width along x,
   so at() can put that corner on a given cell. */
function nat(name,sx){ const a=UA[name], L=a.vb[0]/34.641, B=(a.vb[1]+a.vb[3])/20; return [(B+L+sx)/2,(B-L-sx)/2]; }
// a point of a drawing (in its own px) on the screen, once the drawing is placed with at()
function assetPt(name,x1,y1,sx,pt){ const a=UA[name], n=nat(name,sx), o=P(x1-n[0],y1-n[1],0), k=c/40; return [o[0]+(a.vb[0]+pt[0])*k, o[1]+(a.vb[1]+pt[1])*k]; }
function at(name,x1,y1,sx){ const n=nat(name,sx); A(name,x1-n[0],y1-n[1]); }

/* ---------- new drawings, in the same hand as Mai's assets ----------
   Ink fills, 0.5 px strokes: #CAC8C3 for outlines, #ABAAA6 and #83827F for detail. Every colour is solid and dims with GA. */
const C1='#CAC8C3', C2='#ABAAA6', C3='#83827F';
function fpoly(V,fill,stroke){ path(V); if(fill){ g.fillStyle=fill===KR?KR:tone(fill); g.fill(); } if(stroke){ g.strokeStyle=tone(stroke); g.lineWidth=.5; g.lineJoin='round'; g.stroke(); } }
function sl(a,b,col=C2){ const A1=P(...a),B1=P(...b); g.strokeStyle=tone(col); g.lineWidth=.5; g.lineCap='round'; g.beginPath(); g.moveTo(A1[0],A1[1]); g.lineTo(B1[0],B1[1]); g.stroke(); }
// a box: only the three faces the camera sees (front-left y1, front-right x1, top)
function blk(x0,y0,z0,x1,y1,z1,o={}){ const f=o.fill||KR, s=o.stroke||C1, t=o.top||f;
  fpoly([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],o.fl||f,s);
  fpoly([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],o.fr||f,s);
  fpoly([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t,s); }
// a wheel standing in a vertical plane: 'x' = in the plane x = const (seen on a truck that runs along y), 'y' = in y = const
function wheel(axis,a,b,z,r=.3){ const O=[],I=[]; for(let i=0;i<32;i++){ const t=i/32*6.2832, u=Math.cos(t), v=Math.sin(t);
    O.push(axis==='x'?[a,b+r*u,z+r*v]:[b+r*u,a,z+r*v]); I.push(axis==='x'?[a,b+r*.42*u,z+r*.42*v]:[b+r*.42*u,a,z+r*.42*v]); }
  fpoly(O,KR,C1); fpoly(I,KR,C2); }

/* A semi truck, tractor and box trailer. dir: 'y' runs along y with the cab toward +y; 'x' along x with the cab toward +x;
   'x-' along x with the cab toward -x (seen from behind). (u, v) is the middle of the trailer's rear edge. cab:false = trailer only. */
// Mai's drawings: cab and trailer along y, trailer alone, along x, and seen from behind
function semi(dir,u,v,o={}){ const nm=dir==='y'?(o.cab===false?'trailer':'semi-y'):dir==='x'?(o.cab===false?null:'semi-x'):(o.cab===false?null:'semi-xb'); if(nm){ SA(nm,[u,v,0]); return; } semiOld(dir,u,v,o); }
function semiOld(dir,u,v,o={}){
  const w=.62, s=dir==='x-'?-1:1;
  // M(a, b, z): a across the truck (+ = the side the camera sees), b along it from the trailer's rear
  const M=dir==='y'?(a,b,z)=>[u+a,v+b,z]:(a,b,z)=>[u+s*b,v+a,z];
  const bx=(a0,b0,z0,a1,b1,z1,oo)=>{ const p=M(a0,b0,z0), q=M(a1,b1,z1); blk(Math.min(p[0],q[0]),Math.min(p[1],q[1]),z0,Math.max(p[0],q[0]),Math.max(p[1],q[1]),z1,oo); };
  const WA=dir==='y'?'x':'y', wh=(b,r=.3)=>{ const p=M(w-.04,b,r); wheel(WA,WA==='x'?p[0]:p[1],WA==='x'?p[1]:p[0],r,r); };
  const T0=.62, T1=2.2, L=TRL;
  const parts=[];
  // trailer: chassis, tandem wheels at the rear, landing legs, box with ribs
  parts.push({d:0,f:()=>{ bx(-w+.15,.4,.4,w-.15,L-.2,T0,{stroke:C2}); wh(1.05); wh(1.75);
    const lg=M(w-.12,L-1.5,0), lg2=M(w-.12,L-1.5,T0); sl(lg,lg2,C2);
    bx(-w,0,T0,w,L,T1);
    for(let b=.75;b<L-.2;b+=.75) sl(M(w,b,T0+.08),M(w,b,T1-.08),C3);
    sl(M(w,.12,T0+.12),M(w,.12,T1-.12),C3); }});
  if(o.cab!==false) parts.push({d:1,f:()=>{
    // tractor: chassis under the trailer's front, drive wheels, cab with windscreen, bumper and side window
    bx(-w+.12,L-1.3,.35,w-.12,L+CAB,.62,{stroke:C2}); wh(L-.55); wh(L+1.3,.28);
    bx(-w+.04,L+.2,.62,w-.04,L+CAB,2.05);
    const F=L+CAB, fz0=1.25, fz1=1.85;
    if(s>0||dir==='y'){ fpoly([M(-w+.16,F,fz0),M(w-.16,F,fz0),M(w-.16,F,fz1),M(-w+.16,F,fz1)],KR,C2); sl(M(-w+.1,F,.85),M(w-.1,F,.85),C3); }
    fpoly([M(w-.04,F-.75,fz0),M(w-.04,F-.15,fz0),M(w-.04,F-.15,fz1),M(w-.04,F-.75,fz1)],KR,C2);
    sl(M(w-.04,L+.32,.75),M(w-.04,L+.32,1.95),C3); }});
  // what is nearer the camera is drawn later: for a truck seen from behind the cab is the far end
  parts.sort((p,q)=>s>0?p.d-q.d:q.d-p.d).forEach(p=>p.f());
}
const truckLen=()=>TRL+CAB;

// a pallet, 1 x 1 cell: slatted base and a wrapped load. orange: the shipment we follow
function pallet(x0,y0,z0,orange){ SA(orange?'pal-bf':'pal',[x0,y0,z0]); }
function palletOld(x0,y0,z0,orange,h=.72){
  blk(x0,y0,z0,x0+1,y0+1,z0+.14,{stroke:C2});
  blk(x0+.06,y0+.06,z0+.14,x0+.94,y0+.94,z0+.14+h,orange?{fill:OR,stroke:C1}:{});
  if(!orange) sl([x0+.06,y0+.94,z0+.14+h*.5],[x0+.94,y0+.94,z0+.14+h*.5],C3); }

function hubBuilding(){ SA('hub',[0,0,0]); }
function hubBuildingOld(){
  const x0=HX0,x1=HX1,y0=HY0,y1=HY1,h=HH;
  blk(x0,y0,0,x1,y1,h);
  sl([x0,y1,h-.32],[x1,y1,h-.32],C3); sl([x1,y0,h-.32],[x1,y1,h-.32],C3);                               // fascia
  // roof: a run of skylights and plant boxes along the ridge
  for(let i=0;i<10;i++){ const xa=x0+1.6+i*3.8; fpoly([[xa,y0+2.2,h],[xa+2.2,y0+2.2,h],[xa+2.2,y1-2.2,h],[xa,y1-2.2,h]],KR,C2); sl([xa+1.1,y0+2.2,h],[xa+1.1,y1-2.2,h],C3); }
  blk(x0+3,y0+.8,h,x0+5.2,y0+2,h+.5); blk(x1-5.4,y0+.8,h,x1-3.6,y0+2,h+.6);
  // the eight dock doors on the yard side, over the platform: roller shutters with a seal round them
  for(let i=0;i<12;i++){ const xc=DOCK(i), a=xc-.85, b=xc+.85, z0=PZ+.04, z1=2.45;
    fpoly([[a-.12,y1,z0],[b+.12,y1,z0],[b+.12,y1,z1+.12],[a-.12,y1,z1+.12]],KR,C2);
    fpoly([[a,y1,z0],[b,y1,z0],[b,y1,z1],[a,y1,z1]],KR,C1);
    for(let z=z0+.3;z<z1-.05;z+=.3) sl([a+.05,y1,z],[b-.05,y1,z],C3);
    const nz=P(xc,y1,z1+.42); text(String(i+1),nz[0],nz[1]+3,.55*GA); }
  // the platform the doors open onto, with a bumper at each dock and steps at the west end
  blk(x0,y1,0,x1,y1+PLAT,PZ,{stroke:C1});
  for(let i=0;i<12;i++){ const xc=DOCK(i); [-.7,.55].forEach(d=>blk(xc+d,y1+PLAT,.12,xc+d+.15,y1+PLAT+.08,.5,{stroke:C2})); }
  for(let k=0;k<3;k++) blk(x0-1+k*.33,y1+.3,0,x0-.67+k*.33,y1+1.1,PZ*(k+1)/3,{stroke:C2});
}
// the hub's office: two floors at its east end, where the scan system runs
function hubOffice(){ SA('office',[0,0,0]); }
function hubOfficeOld(){ const x0=HX1,x1=HX1+5.5,y0=-11,y1=-5,h=4.4;
  blk(x0,y0,0,x1,y1,h);
  [1.1,2.5,3.6].forEach((z,r)=>{ for(let i=0;i<5;i++){ const a=x0+.4+i*1.02; fpoly([[a,y1,z-.5],[a+.72,y1,z-.5],[a+.72,y1,z+.05],[a,y1,z+.05]],KR,C2); }
    for(let i=0;i<5;i++){ const a=y0+.5+i*1.1; fpoly([[x1,a,z-.5],[x1,a+.8,z-.5],[x1,a+.8,z+.05],[x1,a,z+.05]],KR,C2); } });
  blk(x0+1.2,y0+1.5,h,x0+3.2,y0+3,h+.45);
  fpoly([[x1-1.6,y1,0],[x1-.6,y1,0],[x1-.6,y1,1.2],[x1-1.6,y1,1.2]],KR,C1); }

// a ground line on whole cells
const gl=(a,b,al=.4,dash)=>seg([a[0],a[1],0],[b[0],b[1],0],al,dash);
const AX0=-46,AX1=26,AY0=-4,AY1=12;   // the yard
function ground(){
  path([[AX0,AY0,0],[AX1,AY0,0],[AX1,AY1,0],[AX0,AY1,0]]); g.strokeStyle=ink(.5*GA); g.lineWidth=.5; g.stroke();
  for(let i=0;i<=12;i++){ const x=DOCK(0)-1.5+3*i; gl([x,YREAR],[x,YREAR+9],.3,[2,3]); }                      // dock bays
  for(let i=0;i<12;i++) gl([DOCK(i),YREAR+9],[DOCK(i)+.01,YREAR+9.6],.45);
  [16.3,18.9,21.5].forEach(x=>gl([x,-3],[x,7],.3,[2,3]));                                                        // the carrier's stalls
  const X0=-60,X1=40;
  gl([X0,13],[X1,13],.45); gl([X0,19],[X1,19],.45); gl([X0,16],[X1,16],.5,[10,8]);                               // the access road, centre line on y = 16
  gl([X0,21],[X1,21],.55); gl([X0,29],[X1,29],.55); gl([X0,25],[X1,25],.5); gl([X0,23],[X1,23],.4,[14,10]); gl([X0,27],[X1,27],.4,[14,10]);   // the D1 motorway
  [[-14,12],[-10,12]].forEach(p=>gl([p[0],p[1]],[p[0],13],.45));                                                // the yard gate
  gl([X0,-13],[X1,-13],.35); gl([X0,-14],[X1,-14],.35);                                                         // the road behind the hub
}
function masts(){ [[-45,-3],[-30,11],[-8,10.5],[6,2],[25,-3],[25,11]].forEach(p=>A('light-mast',p[0],p[1])); }
function custOffice(){ at('building-low',-12,-27,6.2); }
function city(){ at('building-tall',4,-26,5.4); at('building-mid',12,-23,5.1); at('building-low',22,-20,6.2); at('building-tall',-34,-27,5.4); at('building-mid',30,-15,5.1); }
function tmsOffice(){ at('building-mid',-23,-17,5.1); }
function carPark(){ at('car-park',-30,-16,8); }
function sapOffice(){ at('office-sap',-6,-16.2,3.9); }
function customs(){ at('fire-station',-36,-3,6); }
function containers(){ at('cargo-containers',13,5,7); }
function carrierShed(){ at('hangar',22,-3,5.5); }
// the linehaul fleet waits in front of its shed
function fleet(){ semi('y',17.6,-1.4); semi('y',20.2,-1.4,{cab:false}); }
const DOCKED=[{i:0,cab:true},{i:2,cab:false},{i:7,cab:true},{i:8,cab:false},{i:10,cab:true},{i:11,cab:false}];   // trucks already at the doors
function platformLoad(){ [1,3,6,9].forEach(i=>pallet(DOCK(i)-.5,HY1+.2,PZ,false,.6)); }

/* ---------- traffic ----------
   The motorway keeps running behind the story. Each vehicle drives the way its drawing faces, leaves the frame and comes round. */
function trip(T,{x0,x1,speed,offset=0}){ const v=Math.abs(speed), dir=Math.sign(x1-x0), L=Math.abs(x1-x0), total=L/v+6; let t=((T+offset)%total+total)%total; return t<=L/v? x0+dir*v*t : x1+dir*60; }
function traffic(T){
  semi('x-',trip(T,{x0:46,x1:-70,speed:2.2,offset:4}),23.9);                 // westbound lane: seen from behind
  A('van',trip(T,{x0:-70,x1:46,speed:2.6,offset:11})-1,24.6);
  semi('x',trip(T,{x0:-80,x1:46,speed:1.9,offset:0}),26.9);                  // eastbound
  A('fuel-truck',trip(T,{x0:46,x1:-70,speed:1.6,offset:26})-6.5,21.4);   // its drawing faces west, so it drives west
}

/* ---------- the two trucks of the story ----------
   MILAN: the truck to Milan. s0 it backs onto dock 5, next to the pallet. s1 it pulls out to the road and leaves without the pallet.
   NEXT: the 18:00 truck to Milan. s4 it comes along the road, turns and backs onto dock 5, where the Milan truck stood.
   A truck turns by changing drawing, at a grid node, while it is dimmed. */
let MILAN=null, NEXT=null;
// real seconds into step i for a story time t: each step's story runs LEN/SEQ times faster until SEQ, at normal speed after
const rawT=(t,i)=>{ const L=LEN[i], k=L/SEQ; return t<L? t/k : SEQ+(t-L); };
const MX=DOCK(4), MY_LANE=14.4;
function trucks(){
  // the Milan truck
  if(to===0){ MILAN={d:'y',u:MX,v:lerp(YREAR+6,YREAR,es(pr(0,.2,2.6)))}; }
  else if(to===1){ const f1=es(pr(1,MIL_OUT,2.1));
    if(to===1&&ts<MIL_TURN) MILAN={d:'y',u:MX,v:lerp(YREAR,MY_LANE-truckLen()+.6,f1)};
    else { // on the road it pulls away and drives on at a truck's pace, in real seconds, until it has left the frame
      const tau=Math.max(0,rawT(ts,1)-rawT(MIL_TURN,1)), A=6, V=9, ta=V/A, d=tau<ta?A*tau*tau/2:V*ta/2+V*(tau-ta);
      MILAN={d:'x',u:MX-truckLen()+1.6+Math.min(d,80),v:MY_LANE}; } }
  else MILAN=null;
  // the 18:00 truck: s3 it comes along the road, turns and backs onto dock 5. s4 it takes BF-20417 and leaves for Milan.
  if(to<3) NEXT=null;
  else if(to===3){ const f1=eso(pr(3,NEXT_GO,2.4)), f2=es(pr(3,NEXT_IN,2));
    NEXT= ts<NEXT_TURN ? {d:'x',u:lerp(-46,MX-truckLen()+1.6,f1),v:MY_LANE} : {d:'y',u:MX,v:lerp(MY_LANE-truckLen()+.6,YREAR,f2)}; }
  else { const f1=es(pr(4,NEXT_OUT,2));
    if(ts<NEXT_TURN2) NEXT={d:'y',u:MX,v:lerp(YREAR,MY_LANE-truckLen()+.6,f1)};
    else { const tau=Math.max(0,rawT(ts,4)-rawT(NEXT_TURN2,4)), A=6, V=9, ta=V/A, d=tau<ta?A*tau*tau/2:V*ta/2+V*(tau-ta);
      NEXT={d:'x',u:MX-truckLen()+1.6+Math.min(d,80),v:MY_LANE}; } }
}
const drawTruck=q=>{ if(q) semi(q.d,q.u,q.v); };
// where BF-20417 is: on dock 6; s4 it slides along the platform to dock 5 and into the 18:00 truck
function palPos(){ const a=es(pr(4,LOAD_X,1.4)), b=es(pr(4,LOAD_IN,.9)); return {x:lerp(PAL[0],MX-.5,a), y:PAL[1]+b*2.3, a, b, vis:b<1}; }
// the point a label hangs over on a truck: the middle of its trailer roof
const truckTop=q=>q.d==='y'?[q.u,q.v+TRL/2,2.2]:[q.u+TRL/2,q.v,2.2];

/* ---------- state machine ----------
   Two ways to run the story. SCROLL: the story inside each block follows the scroll position, so scrolling back plays it backwards.
   TIME: entering a block starts its story on a clock. The opening block always runs on the clock, since it is on screen before any scroll. */
const MODE='time';   // time (default): each step plays as a sequence when the reader reaches it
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
const sysBox=(sy,al,time,who,o)=>{ let a=P(...sy.card), b0=P(sy.card[0],sy.card[1],sy.card[2]-1.6), base=[a[0],b0[1]];
  if(sy.tgt){ base=sy.tgt(); a=[base[0],a[1]]; }   // the leader drops straight onto the roof of the system's building
  return box(a,base,['STATUS  ',time],sy.n+' / '+who,1,o); };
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
  const kv=a=>a[to], calls=kv(K.calls), exp=kv(K.exp), layer=kv(K.layer), rule=kv(K.rule), T=now/1000+TOFF;
  trucks();
  const uniFlash=to===3?cl(es(Math.min((ts-UNI+.3)/.9,(UNI+2.6-ts)/1.6))):0;       // the moment the loop closes: loop, nodes and all five cards lift together, then ease back
  // s0: each system lights as its card reports. s1: each lights as its call reaches it.
  const ON0={tms:.3,hub:.525,broker:.75,carrier:.975,sap:1.2};
  const onLit=k=>to===0&&ON0[k]!==undefined?es(pr(0,ON0[k],.6)):0;
  // a system that is lit stays lit across a step change: no dip and recover. s1 keeps the three on the phone lit from the end of s0.
  const LV=k=>{ let v=val(LIT[k]); if(to===0&&ON0[k]!==undefined) v=lerp(.22,v,onLit(k));
    if(to===2&&k==='sap') v=Math.max(v,es(pr(2,3,1.2)));
    if(to===3&&k==='sap'&&from>1.5) v=Math.max(v,1);   // finance stays lit from s2 into s3
    return v; };
  // s0 lights the systems one by one; once lit, a system stays lit for the rest of s0

  if(GRID){ ensureGrid(); blit(CG); }
  if(layer>0){ const Z=RING.map(q=>P(q[0],q[1],0)); g.globalAlpha=es(layer); g.fillStyle=KR; g.beginPath(); Z.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])); g.closePath(); g.fill(); g.globalAlpha=1; }

  // every story line lies on the ground, under everything it passes: only the background grid is under it
  let pile=[]; const LBL=[];   // labels on the lines are drawn over the objects, so nothing cuts them
  if(layer>0){ const CP=poly3(COVER3), Pl=CP.len, dB=CP.L[2], gg=es(pr(3,.1,2)), col=mix(ORC,layer);   // s3 on: an outline round everything strata covers, drawn from two corners
    span(CP,0,gg*dB/2,col); span(CP,Pl-gg*(Pl-dB)/2,Pl,col); span(CP,dB-gg*dB/2,dB,col); span(CP,dB,dB+gg*(Pl-dB)/2,col); }
  if(layer>0){
    const RP=poly3(RING3), rf=es(pr(3,RING_ST,RING_DUR));
    const ringA=lerp(settle(3,UNI+1,.8,.5),1,uniFlash)*layer*.5;
    soft(RP,rf*RP.len,ringA*Math.min(1,rf*6));
  }
  // s1: three calls, one after another. Each line leaves its caller as it lights and runs at the same speed as the others;
  //     then the dashes crawl and a dot runs along it, slow. The calls step back as the truck leaves.
  const LSPD=200*c/14, BACK1=to===1?es(pr(1,4.6,1.2)):0;
  if(calls>0) CALLS.forEach((R,i)=>{ const PL=poly3(flat(R)), st=[.1,1.4,2.7][i], dur=PL.len/LSPD, f=pr(1,st,dur), on=es(pr(1,st+dur,1));
    const a=lerp(lerp(.78,.58,on),.35,BACK1)*Math.min(1,f*4);
    span(PL,0,f*PL.len,mix(FGC,a),[5,5],-T*34);
    if(on>0){ const gap=PL.len+150, dd=(((T*34+i*130)%gap)+gap)%gap, k=Math.min(1,dd/40,(PL.len-dd)/40); if(dd<PL.len) chip(ptPx(PL,dd),.95*cl(k)*on*(1-.6*BACK1)); }
    const m=P(...R[R.length-1],0); LBL.push(()=>text('CALL '+(i+1),m[0]+12,m[1]+4,es(pr(1,st+dur*.5,.6))*(1-.5*BACK1),'left')); });
  // s2: each system sends a report to finance. The dashes creep toward the office; each report creeps with them; when one lands, the pile grows.
  if(exp>0) EXPORTS.forEach((R,i)=>{ const st=.8, f=es(pr(2,st,2.2)), PL=poly3(flat(R)), on=es(pr(2,st+1.5,1.2)), v=34, off=-T*v;
    span(PL,0,f*PL.len,mix(FGC,lerp(.78,.58,on)*Math.min(1,f*4)*exp),[5,5],off-PL.len);   // dash phase counted from finance: shared stretches line up dash on dash
    if(on>0){ const gap=PL.len+150, d=(((T*v+i*130)%gap)+gap)%gap, k=Math.min(1,d/40,(PL.len-d)/40); if(d<PL.len) chip(ptPx(PL,d),.95*cl(k)*exp*on); }
    pile.push(es(pr(2,st+2+i*.15,.6))); });
  GA=val(LIT.ground); ground(); GA=1;
  SYS.forEach(sy=>tile(sy.port[0],sy.port[1],0,3,LV(sy.k),.2));
  { const cu=cl((LV('cust')-.17)/.83); if(cu>0) tile(CUST[0],CUST[1],0,3,cu,.2); }   // the customer's port shows only while it calls

  // objects, back to front. Static parts come from bitmaps; anything that moves is drawn live between them.
  const X=(key,f)=>{ GA=LV(key); f(); GA=1; };
  const dipM=to===1?es(Math.abs(ts-MIL_TURN)/.35):1, dipN=to===3?es(Math.abs(ts-NEXT_TURN)/.3):to===4?es(Math.abs(ts-NEXT_TURN2)/.3):1;   // a truck turns by changing drawing while it is dimmed
  const XT=(key,q,dip)=>{ if(!q) return; GA=LV(key)*lerp(.1,1,dip); drawTruck(q); GA=1; };
  const lk=Object.keys(LIT).map(q=>LV(q).toFixed(2)).join()+'|'+[W,H,D].join();
  into(CA,lk,()=>{ X('extra',city); X('cust',custOffice); X('extra',carPark); X('tms',tmsOffice); X('sap',sapOffice); }); blit(CA);
  into(CB,lk,()=>{ X('hub',hubBuilding); X('hub',hubOffice); X('dock',platformLoad); X('broker',customs); X('extra',masts); }); blit(CB);
  // trucks at the doors, west to east, so the nearer covers the farther; the two story trucks take their place among them while they are at a door
  const atDoor=DOCKED.map(d=>({x:DOCK(d.i),f:()=>X('dock',()=>semi('y',DOCK(d.i),YREAR,{cab:d.cab}))}));
  if(MILAN&&MILAN.d==='y') atDoor.push({x:MILAN.u,f:()=>XT('milan',MILAN,dipM)});
  if(NEXT&&NEXT.d==='y') atDoor.push({x:NEXT.u,f:()=>XT('next',NEXT,dipN)});
  const pp=palPos(); if(pp.vis) X('pallet',()=>pallet(pp.x,pp.y,PZ,true));   // BF-20417, drawn before the trucks so a trailer covers it as it goes in
  atDoor.sort((a,b)=>a.x-b.x).forEach(q=>q.f());
  into(CC,lk,()=>{ X('extra',containers); X('carrier',fleet); X('carrier',carrierShed); }); blit(CC);
  if(MILAN&&MILAN.d==='x') XT('milan',MILAN,dipM);
  if(NEXT&&NEXT.d==='x') XT('next',NEXT,dipN);
  X('extra',()=>traffic(T));

  LBL.forEach(f=>f());
  const cardLit={}; SYS.forEach(sy=>cardLit[sy.k]=LV(sy.k));
  if(layer>0) SYS.forEach(sy=>{ const n=nodeOf(sy.k), j=es(pr(3,PLUG_AT(sy.k)-.25,1.1))*layer, hot=lerp(.7,1,uniFlash);
    plate(n[0],n[1],.62,j); tile(n[0],n[1],0,2,j*hot,.62); tile(n[0],n[1],0,3,j,.26); });

  // cards: what each system says about BF-20417
  SYS.forEach((sy,i)=>{ let time=sy.t; const fade=1;
    const flip=(at)=>{ const k=es((ts-at)/1.1); return k<=0?null:k; };
    if(sy.k!=='hub'){ const ri=RULE_K.indexOf(sy.k);
      const k= ri>=0 ? (to===4?flip(RULE_AT(ri)):null) : (to===4?flip(6.6):null);   // finance gets the status at the end, with its answer
      if(k) time=k>=1?TRUE_T:{a:sy.t,b:TRUE_T,k}; }
    else if(to===4){ const k=flip(.3); if(k) time=k>=1?TRUE_T:{a:sy.t,b:TRUE_T,k}; }
    if(to===0){ const k=es((ts-ON0[sy.k])/.55); time=k>=1?sy.t:{a:'--',b:sy.t,k}; }                 // each system reports its own answer, one after another
    const flash=Math.max(sy.k==='hub'?win(4,.2,LEN[4],.6):0,uniFlash);
    const bx=sysBox(sy,cardLit[sy.k],time,sy.who,{inv:sy.k==='hub'?sm('hubinv',to>=4?es(pr(4,.1,.6)):0,.2):0, id:sy.k,flash:sm(sy.k+'f',flash,.25),c1:lerpC(FGC,ORC,sm(sy.k+'c',to>=4&&(time===TRUE_T||time.b===TRUE_T)?1:0)),fade});
    if(sy.k==='hub') note(bx,'SETS STATUS','',rule*es(pr(4,.1,.8)),ORC);
    if(sy.k==='tms'&&to>=4) note(bx,'CUSTOMER TOLD  ','4 SEC',es(pr(4,2.4,.8)),ORC,'cs4');
    if(sy.k==='sap'){
      if(exp>0) note(bx,'COST OF HOLD  ','12 DAYS',exp*es(pr(2,3.3,.3)),ORC,'coh2');
      if(to>=4) note(bx,'COST OF HOLD  ','11 SEC',es(pr(4,6.8,.8)),ORC,'coh4'); }
  });

  // the shipment's own label: its leader drops straight onto BF-20417. s4 it follows the pallet into the 18:00 truck and leaves with it.
  { const pp=palPos(), mins=Math.round(25*cl((ts-.2)/3.6)); let an=[pp.x+.5,pp.y+.5,lerp(PZ+.75,2.2,pp.b)], hide=0;
    if(to===4&&pp.b>=1&&NEXT){ an=NEXT.d==='y'?[NEXT.u,NEXT.v+1.6,2.2]:[NEXT.u+1.6,NEXT.v,2.2]; hide=1-dipN*(NEXT.d==='x'?1-cl((NEXT.u-MX)/14):1); }   // rides on the truck where the pallet sits; it dims with the truck as it turns
    const A0=P(an[0],an[1],4.6), B0=P(...an), a=[A0[0],A0[1]], base=[A0[0],B0[1]];
    const st= to===0 ? 'DUE IN MILAN TODAY' : to===1 ? (ts<MIL_OUT+.8?'WHERE IS IT? '+pad(mins)+' MIN':'MISSED THE TRUCK') : to<4 ? 'MISSED THE TRUCK'
            : ts<LOAD_X ? TRUE_T : ts<NEXT_OUT ? 'BOOKED ON 18:00 TRUCK' : 'ON 18:00 TRUCK TO MILAN';
    box(a,base,['BF-20417',''],st,1,{id:'bf',m:.4,skel:true,hide,c2w:sm('bfc',to===1?1:0),hot:st===TRUE_T?TRUE_T:'18:00'}); }
  // the truck that leaves without it: a label over its trailer, leader straight down, fading as the truck leaves the frame
  if(MILAN&&to===1){ const k=es(pr(1,MIL_OUT+.6,.6))*dipM*(MILAN.d==='x'?1-cl((MILAN.u-MX)/14):1);
    if(k>0){ const an=MILAN.d==='y'?[MILAN.u,MILAN.v+TRL/2,2.2]:[MILAN.u+TRL/2,MILAN.v,2.2], A0=P(an[0],an[1],5.4), B0=P(...an), a=[A0[0],A0[1]], base=[A0[0],B0[1]];
      box(a,base,['TRUCK TO MILAN',''],'LEFT WITHOUT IT',1,{id:'milan',hide:1-k,c2w:1}); } }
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
