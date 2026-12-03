/* Complex Differentiation Lab: plain JavaScript, no libraries, works offline. */
{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const C={bg:'#0b0b0c',grid:'rgba(88,196,221,.14)',axis:'rgba(255,255,255,.6)',z:'#FFD84D',b:'#58C4DD',p:'#FC6255',g:'#83C167',w:'#ECECEC',dim:'rgba(236,236,236,.55)',v:'#B694FF'};
const MF='"Cambria Math","STIX Two Text","Latin Modern Math","Times New Roman",serif',UF='system-ui,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease=u=>u*u*(3-2*u),clamp=(u,a=0,b=1)=>Math.max(a,Math.min(b,u));
const PI=Math.PI;

/* ---------- complex arithmetic: numbers are [re, im] ---------- */
const X={
 add:(a,b)=>[a[0]+b[0],a[1]+b[1]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],
 mul:(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
 div:(a,b)=>{const q=b[0]*b[0]+b[1]*b[1];return [(a[0]*b[0]+a[1]*b[1])/q,(a[1]*b[0]-a[0]*b[1])/q];},
 sc:(a,k)=>[a[0]*k,a[1]*k],conj:a=>[a[0],-a[1]],abs:a=>Math.hypot(a[0],a[1]),arg:a=>Math.atan2(a[1],a[0]),
 exp:a=>{const e=Math.exp(a[0]);return [e*Math.cos(a[1]),e*Math.sin(a[1])];},
 sin:a=>[Math.sin(a[0])*Math.cosh(a[1]),Math.cos(a[0])*Math.sinh(a[1])],
 cos:a=>[Math.cos(a[0])*Math.cosh(a[1]),-Math.sin(a[0])*Math.sinh(a[1])],
 log:a=>[Math.log(Math.hypot(a[0],a[1])),Math.atan2(a[1],a[0])],
 sq:a=>[a[0]*a[0]-a[1]*a[1],2*a[0]*a[1]],
 inv:a=>{const q=a[0]*a[0]+a[1]*a[1];return [a[0]/q,-a[1]/q];}
};
const fin=a=>isFinite(a[0])&&isFinite(a[1]);

/* ---------- number formatting ---------- */
const rd=(v,d=2)=>{const k=10**d;return Math.round(v*k)/k||0;};
const n=(v,d=2)=>{if(!isFinite(v))return v>0?'∞':v<0?'−∞':'undefined';v=rd(v,d);return (v<0?'−':'')+Math.abs(v);};
function cf(re,im,d=2){if(Array.isArray(re)){d=im===undefined?2:im;im=re[1];re=re[0];}
 if(!isFinite(re)||!isFinite(im))return '∞';re=rd(re,d);im=rd(im,d);if(!im)return n(re,d);const a=Math.abs(im),s=(a===1?'':a)+'i';if(!re)return (im<0?'−':'')+s;return n(re,d)+(im<0?' − ':' + ')+s;}
const deg=a=>n(a*180/PI,1)+'°';
function frac(v){if(!isFinite(v))return 'undefined';const r=Math.round(v);if(Math.abs(v-r)<1e-9)return n(r);
 for(let d=2;d<=60;d++){const m=Math.round(v*d);if(Math.abs(v*d-m)<1e-7)return (m<0?'−':'')+Math.abs(m)+'/'+d;}return n(v,3);}
function cfrac(a,b){if(Math.abs(b)<1e-12)return frac(a);const B=frac(Math.abs(b)),im=B==='1'?'i':B.includes('/')?'('+B+')i':B+'i';if(Math.abs(a)<1e-12)return (b<0?'−':'')+im;return frac(a)+(b<0?' − ':' + ')+im;}
const snap=v=>{const h=Math.round(v*2)/2;return Math.abs(v-h)<.12?h:Math.round(v*10)/10;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- expression parser for typed answers (no eval) ---------- */
const NAMES=['sinh','cosh','tanh','sqrt','sin','cos','tan','exp','log','ln','abs','pi','e','x','y'];
const FUN={sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,sqrt:Math.sqrt,sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,log:Math.log,ln:Math.log,abs:Math.abs};
function parseExpr(src){
 const s=String(src||'').toLowerCase().replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/π/g,'pi').replace(/[\[{]/g,'(').replace(/[\]}]/g,')');
 if(!s.trim())throw new Error('empty');
 const T=[];let i=0;
 while(i<s.length){const c=s[i];
  if(c===' '){i++;continue;}
  if(/[0-9.]/.test(c)){let j=i;while(j<s.length&&/[0-9.]/.test(s[j]))j++;const v=parseFloat(s.slice(i,j));if(isNaN(v))throw new Error('bad');T.push({t:'n',v});i=j;continue;}
  if(/[a-z]/.test(c)){const nm=NAMES.find(w=>s.startsWith(w,i));if(!nm){if(c==='i')throw new Error('i');throw new Error('bad');}T.push(FUN[nm]?{t:'f',v:nm}:{t:'v',v:nm});i+=nm.length;continue;}
  if('+-*/^()'.includes(c)){T.push({t:c});i++;continue;}
  throw new Error('bad');}
 let p=0;const pk=()=>T[p],tk=()=>T[p++];
 const startsAtom=k=>k&&(k.t==='n'||k.t==='v'||k.t==='f'||k.t==='(');
 const expr=()=>{let a=term();while(pk()&&(pk().t==='+'||pk().t==='-')){const o=tk().t,A=a,b=term();a=o==='+'?(x,y)=>A(x,y)+b(x,y):(x,y)=>A(x,y)-b(x,y);}return a;};
 const term=()=>{let a=unary();for(;;){const k=pk();if(!k)break;
  if(k.t==='*'||k.t==='/'){tk();const A=a,b=unary();a=k.t==='*'?(x,y)=>A(x,y)*b(x,y):(x,y)=>A(x,y)/b(x,y);}
  else if(startsAtom(k)){const A=a,b=power();a=(x,y)=>A(x,y)*b(x,y);}else break;}return a;};
 const unary=()=>{const k=pk();if(k&&k.t==='-'){tk();const a=unary();return (x,y)=>-a(x,y);}if(k&&k.t==='+'){tk();return unary();}return power();};
 const power=()=>{const a=atom();if(pk()&&pk().t==='^'){tk();const b=unary();return (x,y)=>Math.pow(a(x,y),b(x,y));}return a;};
 const atom=()=>{const k=tk();if(!k)throw new Error('bad');
  if(k.t==='n'){const v=k.v;return ()=>v;}
  if(k.t==='v'){if(k.v==='x')return x=>x;if(k.v==='y')return (x,y)=>y;if(k.v==='pi')return ()=>PI;return ()=>Math.E;}
  if(k.t==='f'){const F=FUN[k.v];let a;if(pk()&&pk().t==='('){tk();a=expr();const c=tk();if(!c||c.t!==')')throw new Error('bad');}else a=power();return (x,y)=>F(a(x,y));}
  if(k.t==='('){const a=expr();const c=tk();if(!c||c.t!==')')throw new Error('bad');return a;}
  throw new Error('bad');};
 const f=expr();if(p<T.length)throw new Error('bad');return f;}
function tryParse(s,numOnly){if(numOnly&&/[xy]/i.test(s||''))return {err:'should be a number (no x or y)'};
 try{return {f:parseExpr(s)};}catch(e){return {err:e.message==='empty'?'is empty':e.message==='i'?'contains i: give real numbers only':'could not be read: check brackets and symbols'};}}
const TP=[[0.7,1.3],[-1.1,0.4],[1.9,-0.6],[-0.3,-1.7],[1.2,0.9],[0.45,-1.25],[-1.6,-0.8]];
function same(f,g){let k=0;for(const [x,y] of TP){const b=g(x,y);if(!isFinite(b))continue;const a=f(x,y);if(!isFinite(a)||Math.abs(a-b)>1e-6*Math.max(1,Math.abs(b)))return false;k++;}return k>=4;}
function numVal(s){const p=tryParse(s,true);if(p.err)return {err:p.err};const v=p.f(0,0);return isFinite(v)?{v}:{err:'could not be read'};}

/* ---------- figure: one canvas, one or two planes ---------- */
const FIGS=[];
class Fig{
 constructor(el,draw,o={}){this.cv=typeof el==='string'?$(el):el;this.ctx=this.cv.getContext('2d');this.draw=draw;this.o=o;this.hs=o.hs||(()=>[]);this.views=[];this.V=null;this.drag=null;this.cache={};
  this.cv.setAttribute('role','img');
  new ResizeObserver(()=>this.resize()).observe(this.cv.parentElement);this.resize();this.bind();FIGS.push(this);}
 resize(){const d=Math.min(2,devicePixelRatio||1),p=this.cv.parentElement;this.W=p.clientWidth;this.H=p.clientHeight;this.cv.width=Math.max(1,Math.round(this.W*d));this.cv.height=Math.max(1,Math.round(this.H*d));this.ctx.setTransform(d,0,0,d,0,0);this.cache={};}
 visible(){return this.cv.offsetParent!==null&&this.W>0&&this.H>0;}
 render(t){const c=this.ctx;c.fillStyle=C.bg;c.fillRect(0,0,this.W,this.H);c.save();try{this.draw(this,t);}catch(e){console.error(e);}c.restore();}
 view(k,x0,y0,w,h,range,cx=0,cy=0){const s=Math.max(4,Math.min(w,h)/(2*range));const V={k,x0,y0,w,h,s,ox:x0+w/2-cx*s,oy:y0+h/2+cy*s};this.views[k]=V;this.V=V;return V;}
 single(range,cx=0,cy=0){this.views=[];return this.view(0,0,0,this.W,this.H,range,cx,cy);}
 dual(r0,c0=[0,0],r1=r0,c1=[0,0]){this.views=[];const g=10;if(this.W<600){const h=(this.H-g)/2;this.view(0,0,0,this.W,h,r0,...c0);this.view(1,0,h+g,this.W,h,r1,...c1);}
  else{const w=(this.W-g)/2;this.view(0,0,0,w,this.H,r0,...c0);this.view(1,w+g,0,w,this.H,r1,...c1);}
  const c=this.ctx,b=this.views[1];c.fillStyle='rgba(255,255,255,.08)';if(this.W<600)c.fillRect(0,b.y0-g/2-1,this.W,2);else c.fillRect(b.x0-g/2-1,0,2,this.H);this.use(0);}
 use(k){this.V=this.views[k];return this;}
 clip(){const V=this.V,c=this.ctx;c.save();c.beginPath();c.rect(V.x0,V.y0,V.w,V.h);c.clip();}
 unclip(){this.ctx.restore();}
 P(x,y){const V=this.V;return [V.ox+x*V.s,V.oy-y*V.s];}
 Wd(px,py,V=this.V){return [(px-V.ox)/V.s,(V.oy-py)/V.s];}
 ext(){const V=this.V;const [x0,y1]=this.Wd(V.x0,V.y0),[x1,y0]=this.Wd(V.x0+V.w,V.y0+V.h);return {x0,x1,y0,y1};}
 grid(o={}){const c=this.ctx,V=this.V,{x0,x1,y0,y1}=this.ext();c.lineWidth=1;c.strokeStyle=o.faint?'rgba(88,196,221,.07)':C.grid;c.beginPath();
  const st=o.step||1;
  for(let x=Math.ceil(x0/st)*st;x<=x1;x+=st){const [px]=this.P(x,0);c.moveTo(px,V.y0);c.lineTo(px,V.y0+V.h);}
  for(let y=Math.ceil(y0/st)*st;y<=y1;y+=st){const [,py]=this.P(0,y);c.moveTo(V.x0,py);c.lineTo(V.x0+V.w,py);}c.stroke();
  const [ox,oy]=this.P(0,0);c.strokeStyle=o.faint?'rgba(255,255,255,.28)':C.axis;c.lineWidth=1.4;c.beginPath();
  if(oy>=V.y0&&oy<=V.y0+V.h){c.moveTo(V.x0,oy);c.lineTo(V.x0+V.w,oy);}if(ox>=V.x0&&ox<=V.x0+V.w){c.moveTo(ox,V.y0);c.lineTo(ox,V.y0+V.h);}c.stroke();
  if(o.ticks===false)return;const ts=V.s<30?2:1;c.fillStyle=C.dim;c.font='13px '+UF;c.textAlign='center';c.textBaseline='top';
  for(let x=Math.ceil(x0/ts)*ts;x<=x1;x+=ts){if(!x)continue;const [px]=this.P(x,0);c.fillText(n(x),px,clamp(oy+4,V.y0+2,V.y0+V.h-16));}
  c.textAlign='right';c.textBaseline='middle';
  for(let y=Math.ceil(y0/ts)*ts;y<=y1;y+=ts){if(!y)continue;const [,py]=this.P(0,y);c.fillText(y===1?'i':y===-1?'−i':n(y)+'i',clamp(ox-5,V.x0+24,V.x0+V.w-4),py);}}
 title(s,col=C.dim){const c=this.ctx,V=this.V;c.font='600 14px '+UF;c.textAlign='left';c.textBaseline='top';c.lineWidth=4;c.strokeStyle=C.bg;c.strokeText(s,V.x0+10,V.y0+8);c.fillStyle=col;c.fillText(s,V.x0+10,V.y0+8);}
 seg(x0,y0,x1,y1,col,lw=2,dash){const c=this.ctx,[a,b]=this.P(x0,y0),[d,e]=this.P(x1,y1);c.strokeStyle=col;c.lineWidth=lw;c.setLineDash(dash||[]);c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();c.setLineDash([]);}
 arrow(x0,y0,x1,y1,col,lw=3){const c=this.ctx,[a,b]=this.P(x0,y0),[d,e]=this.P(x1,y1),L=Math.hypot(d-a,e-b);if(L<2)return;const ux=(d-a)/L,uy=(e-b)/L,hl=Math.min(13,L*.4);
  c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.moveTo(a,b);c.lineTo(d-ux*hl*.8,e-uy*hl*.8);c.stroke();c.fillStyle=col;c.beginPath();c.moveTo(d,e);c.lineTo(d-ux*hl-uy*hl*.45,e-uy*hl+ux*hl*.45);c.lineTo(d-ux*hl+uy*hl*.45,e-uy*hl-ux*hl*.45);c.closePath();c.fill();}
 dot(x,y,col,r=4.5){const c=this.ctx,[a,b]=this.P(x,y);c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,7);c.fill();}
 ring(x,y,col,r=5){const c=this.ctx,[a,b]=this.P(x,y);c.strokeStyle=col;c.lineWidth=2;c.fillStyle=C.bg;c.beginPath();c.arc(a,b,r,0,7);c.fill();c.stroke();}
 handle(h){const c=this.ctx,[a,b]=this.P(h.x,h.y);c.fillStyle=h.c||C.z;c.globalAlpha=.22;c.beginPath();c.arc(a,b,15,0,7);c.fill();c.globalAlpha=1;c.beginPath();c.arc(a,b,6.5,0,7);c.fill();}
 lab(s,x,y,col,o={}){const c=this.ctx,[a,b]=this.P(x,y);c.font=(o.it===false?'':'italic ')+(o.size||19)+'px '+(o.ui?UF:MF);c.textAlign=o.al||'left';c.textBaseline=o.bl||'middle';c.lineJoin='round';c.lineWidth=5;c.strokeStyle=C.bg;c.strokeText(s,a+(o.dx||0),b+(o.dy||0));c.fillStyle=col;c.fillText(s,a+(o.dx||0),b+(o.dy||0));}
 plab(s,px,py,col,o={}){const c=this.ctx;c.font=(o.it===false?'':'italic ')+(o.size||18)+'px '+(o.ui?UF:MF);c.textAlign=o.al||'left';c.textBaseline=o.bl||'top';c.lineJoin='round';c.lineWidth=5;c.strokeStyle=C.bg;c.strokeText(s,px,py);c.fillStyle=col;c.fillText(s,px,py);}
 zlab(s,x,y,col,up=true,size=19){this.lab(s,x,y,col,{al:x>=0?'left':'right',dx:x>=0?13:-13,dy:up?-15:15,size});}
 arc(cx,cy,r,a0,a1,col,lw=2,dash){const c=this.ctx,[a,b]=this.P(cx,cy);c.strokeStyle=col;c.lineWidth=lw;c.setLineDash(dash||[]);c.beginPath();c.arc(a,b,Math.max(0,r*this.V.s),-a0,-a1,a1>a0);c.stroke();c.setLineDash([]);}
 circ(cx,cy,r){const [a,b]=this.P(cx,cy);this.ctx.moveTo(a+r*this.V.s,b);this.ctx.arc(a,b,Math.max(0,r*this.V.s),0,PI*2);}
 circle(cx,cy,r,col,lw=2,dash,fill){const c=this.ctx;c.beginPath();this.circ(cx,cy,r);if(fill){c.fillStyle=fill;c.fill();}if(col){c.strokeStyle=col;c.lineWidth=lw;c.setLineDash(dash||[]);c.stroke();c.setLineDash([]);}}
 path(pts,col,lw=2,dash,lim=80){const c=this.ctx;c.strokeStyle=col;c.lineWidth=lw;c.setLineDash(dash||[]);c.beginPath();let pen=false,lx=0,ly=0;const jump=Math.max(this.V.w,this.V.h)*.7;
  for(const q of pts){if(!q||!isFinite(q[0])||!isFinite(q[1])||Math.abs(q[0])>lim||Math.abs(q[1])>lim){pen=false;continue;}const [px,py]=this.P(q[0],q[1]);if(pen&&Math.hypot(px-lx,py-ly)<jump)c.lineTo(px,py);else c.moveTo(px,py);pen=true;lx=px;ly=py;}c.stroke();c.setLineDash([]);}
 poly(pts,fill,stroke,lw=1.5){const c=this.ctx;c.beginPath();pts.forEach((q,i)=>{const [a,b]=this.P(q[0],q[1]);i?c.lineTo(a,b):c.moveTo(a,b);});c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}}
 /* level curves by marching squares, cached by key */
 contour(key,fn,levels,cols,lw=1.6){const V=this.V,K=key+'|'+V.k+'|'+V.w+'x'+V.h+'|'+V.s;let segs=this.cache[K];
  if(!segs){const st=6,nx=Math.ceil(V.w/st)+1,ny=Math.ceil(V.h/st)+1,G=new Float64Array(nx*ny);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const [x,y]=this.Wd(V.x0+i*st,V.y0+j*st);G[j*nx+i]=fn(x,y);}
   segs=levels.map(L=>{const out=[];for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=G[j*nx+i]-L,b=G[j*nx+i+1]-L,c=G[(j+1)*nx+i+1]-L,d=G[(j+1)*nx+i]-L;
     if(![a,b,c,d].every(isFinite))continue;if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d))>1e6)continue;const pts=[];const X0=V.x0+i*st,Y0=V.y0+j*st;
     if((a<0)!==(b<0))pts.push([X0+st*a/(a-b),Y0]);if((b<0)!==(c<0))pts.push([X0+st,Y0+st*b/(b-c)]);if((d<0)!==(c<0))pts.push([X0+st*d/(d-c),Y0+st]);if((a<0)!==(d<0))pts.push([X0,Y0+st*a/(a-d)]);
     if(pts.length>=2)out.push(pts[0],pts[1]);if(pts.length===4)out.push(pts[2],pts[3]);}return out;});
   this.cache[K]=segs;}
  const c=this.ctx;c.lineWidth=lw;segs.forEach((S,k)=>{c.strokeStyle=Array.isArray(cols)?cols[k%cols.length]:cols;c.beginPath();for(let q=0;q<S.length;q+=2){c.moveTo(S[q][0],S[q][1]);c.lineTo(S[q+1][0],S[q+1][1]);}c.stroke();});}
 /* colour map, cached by key */
 heat(key,fn,res=4){const V=this.V,K='h'+key+'|'+V.k+'|'+V.w+'x'+V.h+'|'+V.s;let cv=this.cache[K];
  if(!cv){const w=Math.ceil(V.w/res),h=Math.ceil(V.h/res);cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),im=g.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){const [x,y]=this.Wd(V.x0+(i+.5)*res,V.y0+(j+.5)*res);const col=fn(x,y)||[0,0,0,0];const o=(j*w+i)*4;im.data[o]=col[0];im.data[o+1]=col[1];im.data[o+2]=col[2];im.data[o+3]=col[3]===undefined?255:col[3];}
   g.putImageData(im,0,0);this.cache[K]=cv;}
  const c=this.ctx;c.save();c.imageSmoothingEnabled=true;c.drawImage(cv,V.x0,V.y0,V.w,V.h);c.restore();}
 bind(){const cv=this.cv;cv.style.touchAction='none';
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const pick=(mx,my)=>{let best=null,bd=26;for(const h of this.hs()){const V=this.views[h.v||0];if(!V||h.fixed)continue;const px=V.ox+h.x*V.s,py=V.oy-h.y*V.s,d=Math.hypot(px-mx,py-my);if(d<bd){bd=d;best=h;}}return best;};
  const viewAt=(mx,my)=>this.views.find(V=>V&&mx>=V.x0&&mx<=V.x0+V.w&&my>=V.y0&&my<=V.y0+V.h);
  cv.addEventListener('pointerdown',e=>{const [mx,my]=pos(e),h=pick(mx,my);
   if(h){this.drag=h;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';e.preventDefault();return;}
   if(this.o.onClick){const V=viewAt(mx,my);if(V){const [x,y]=this.Wd(mx,my,V);this.o.onClick(x,y,V.k);}}});
  cv.addEventListener('pointermove',e=>{const [mx,my]=pos(e);
   if(!this.drag){cv.style.cursor=pick(mx,my)?'grab':this.o.onClick?'crosshair':'default';return;}
   const h=this.drag,V=this.views[h.v||0];if(!V)return;let [x,y]=this.Wd(mx,my,V);const lim=h.lim||40;x=clamp(snap(x),-lim,lim);y=clamp(snap(y),-lim,lim);
   const ox=h.x,oy=h.y;if(h.lock!=='x')h.x=x;if(h.lock!=='y')h.y=y;if(this.o.onDrag)this.o.onDrag(h,h.x-ox,h.y-oy);});
  const end=()=>{if(this.drag&&this.o.onDrop)this.o.onDrop(this.drag);this.drag=null;cv.style.cursor='default';};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);}
}
/* draw the image of a set of curves under f, with a morph parameter tt */
function curves(g,list,f,tt,cols,lw=1.6){for(let k=0;k<list.length;k++){const pts=list[k].map(z=>{if(tt>=1)return f(z);const w=f(z);if(!fin(w))return null;return [(1-tt)*z[0]+tt*w[0],(1-tt)*z[1]+tt*w[1]];});g.path(pts,typeof cols==='function'?cols(k):Array.isArray(cols)?cols[k%cols.length]:cols,lw);}}
function gridLines(x0,x1,y0,y1,st,N=160,off=0){const L=[],V=[],H=[];for(let x=x0+off;x<=x1+1e-9;x+=st){const p=[];for(let i=0;i<=N;i++)p.push([x,y0+(y1-y0)*i/N]);V.push(p);}
 for(let y=y0+off;y<=y1+1e-9;y+=st){const p=[];for(let i=0;i<=N;i++)p.push([x0+(x1-x0)*i/N,y]);H.push(p);}return {V,H};}
function circlePts(cx,cy,r,N=240){const p=[];for(let i=0;i<=N;i++){const a=2*PI*i/N;p.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}return p;}
function linePts(x0,y0,x1,y1,N=300){const p=[];for(let i=0;i<=N;i++)p.push([x0+(x1-x0)*i/N,y0+(y1-y0)*i/N]);return p;}
const R=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;

/* ---------- Concept Board ---------- */
const CB={i:0};
const posneg=(v)=>{const t=clamp(v,-1,1);return t>=0?[11+77*t,11+185*t,12+209*t]:[11+241*-t,11+87*-t,12+73*-t];};
const STEPS=[
{t:'Complex numbers and the Argand plane',hint:'Drag z. The violet dots are iz, i²z and i³z: each multiplication by i is a 90° turn.',
 h:`<p>A complex number is <span class="m">z = x + iy</span>, where <span class="m">x = Re z</span> and <span class="m">y = Im z</span> are real and <span class="m">i = √−1</span>.</p>
 <div class="f">i² = −1, &nbsp; i³ = −i, &nbsp; i⁴ = 1, &nbsp; 1/i = −i</div>
 <p>Plot <span class="m">z</span> as the point <span class="m">(x, y)</span>: real part across, imaginary part up. This picture is the <b>Argand plane</b>. Example: <span class="m">2 + 3i</span> is the point <span class="m">(2, 3)</span>.</p>`,
 hs:[{x:3,y:2,c:C.z}],
 draw(g,t,H){g.single(5);g.grid();const z=H[0],x=z.x,y=z.y;let p=[x,y];
  for(let k=0;k<3;k++){p=[-p[1],p[0]];g.dot(p[0],p[1],'rgba(182,148,255,.8)',4);g.lab(['iz','i²z','i³z'][k],p[0],p[1],'rgba(182,148,255,.95)',{dx:8,dy:-12,size:16});}
  g.seg(x,y,x,0,C.b,1.3,[5,5]);g.seg(x,y,0,y,C.g,1.3,[5,5]);g.seg(0,0,x,0,C.b,4);g.seg(0,0,0,y,C.g,4);
  if(Math.abs(x)>.4)g.lab('x = '+n(x),x/2,0,C.b,{al:'center',dy:y>=0?24:-24,size:17});
  if(Math.abs(y)>.4)g.lab('y = '+n(y),0,y/2,C.g,{al:x>=0?'right':'left',dx:x>=0?-10:10,size:17});
  g.handle(z);g.zlab('z = '+cf(x,y),x,y,C.z,y>=0);}},
{t:'Conjugate, modulus and polar form',hint:'Drag z into each quadrant and watch Arg z. It is measured from the positive real axis, between −180° and 180°.',
 h:`<div class="f">z̄ = x − iy &nbsp;(reflection in the real axis)</div>
 <div class="f">|z| = r = √(x² + y²) &nbsp;(distance from 0)</div>
 <div class="f">x = r cos θ, &nbsp;y = r sin θ, &nbsp; z = r(cos θ + i sin θ) = re<sup>iθ</sup></div>
 <p><span class="m">θ = arg z</span> is the amplitude. Its principal value satisfies <span class="m">−π &lt; Arg z ≤ π</span>.</p>
 <div class="note">The notes write <span class="m">θ = tan⁻¹(y/x)</span>. That gives the right angle only when <span class="m">x &gt; 0</span>. For <span class="m">z = −1 − i</span>, <span class="m">tan⁻¹(1) = π/4</span>, but <span class="m">Arg z = −3π/4</span>. Always check the quadrant.</div>`,
 hs:[{x:-2,y:2,c:C.z}],
 draw(g,t,H){g.single(5);g.grid();const z=H[0],x=z.x,y=z.y,r=Math.hypot(x,y),th=Math.atan2(y,x);
  g.seg(x,y,x,-y,'rgba(236,236,236,.35)',1.2,[4,5]);g.arrow(0,0,x,-y,C.p,2.5);g.dot(x,-y,C.p,5.5);g.zlab('z̄ = '+cf(x,-y),x,-y,C.p,y<0);
  if(r>0){const ar=Math.min(1,r*.4);g.arc(0,0,ar,0,th,C.v,2.5);g.lab('θ',Math.cos(th/2)*(ar+.35),Math.sin(th/2)*(ar+.35),C.v,{al:'center',size:21});}
  g.arrow(0,0,x,y,C.z,3.5);if(r>.8){const sg=x*y>=0?1:-1;g.lab('r',x/2-y/r*.38*sg,y/2+x/r*.38*sg,C.z,{al:'center',size:21});}
  g.handle(z);g.zlab('z = '+cf(x,y),x,y,C.z,y>=0);
  const V=g.V;g.plab('|z| = '+n(r)+'   Arg z = '+(r?deg(th):'undefined'),V.x0+12,V.y0+10,C.w,{size:19});
  if(r)g.plab('z = '+n(r)+'(cos '+deg(th)+' + i sin '+deg(th)+')',V.x0+12,V.y0+36,C.dim,{size:17});}},
{t:'Regions: circles, discs, rings and half planes',hint:'The figure cycles through five regions. Dashed boundary: not included (strict inequality). Solid: included.',
 h:`<p>Since <span class="m">|z − a|</span> is the distance from <span class="m">z</span> to <span class="m">a</span>:</p>
 <div class="f">|z − a| = r &nbsp;circle, centre a, radius r</div>
 <div class="f">|z − a| &lt; r &nbsp;open disc (inside); &nbsp; |z − a| &gt; r &nbsp;outside</div>
 <div class="f b">r₁ &lt; |z − a| &lt; r₂ &nbsp;ring (annulus)</div>
 <div class="f b">Re z &gt; 0: x &gt; 0, right half plane; &nbsp; Im z &gt; 0: y &gt; 0, upper half plane</div>
 <p>Example from the notes: <span class="m">|z| = 3</span> is the circle with centre <span class="m">(0, 0)</span> and radius 3; <span class="m">1 &lt; |z| ≤ 3</span> is a ring that includes its outer circle only.</p>`,
 hs:[],
 draw(g,t){g.single(4.2);g.grid();const k=Math.floor(t/3.4)%5,F='rgba(88,196,221,.2)',V=g.V;let L='';
  if(k===0){g.circle(1,1,2,C.z,3);g.dot(1,1,C.b,5);g.lab('a = 1 + i',1,1,C.b,{dx:10,dy:14,size:17});L='|z − (1 + i)| = 2: circle';}
  if(k===1){g.circle(0,0,2,C.z,2.5,[8,6],F);L='|z| < 2: open disc';}
  if(k===2){const c=g.ctx;c.beginPath();g.circ(0,0,3);g.circ(0,0,1);c.fillStyle=F;c.fill('evenodd');g.circle(0,0,3,C.z,2.5);g.circle(0,0,1,C.g,2.5,[8,6]);L='1 < |z| ≤ 3: ring (outer circle included)';}
  if(k===3){g.poly([[0,-50],[50,-50],[50,50],[0,50]],F);g.seg(0,-50,0,50,C.z,2.5,[8,6]);L='Re z > 0: right half plane';}
  if(k===4){g.poly([[-50,0],[50,0],[50,50],[-50,50]],F);g.seg(-50,0,50,0,C.z,2.5,[8,6]);L='Im z > 0: upper half plane';}
  g.plab(L,V.x0+12,V.y0+10,'#fff',{size:21});}},
{t:'Complex functions w = f(z) = u + iv',hint:'The grid morphs from z to z². Blue lines were x = constant; green lines were y = constant.',
 h:`<p>A complex function assigns to each <span class="m">z = x + iy</span> one value <span class="m">w = f(z)</span>. Writing <span class="m">w = u + iv</span>:</p>
 <div class="f">f(z) = u(x, y) + i v(x, y)</div>
 <ul><li><span class="m">z² = (x² − y²) + i(2xy)</span>: <span class="m">u = x² − y²</span>, <span class="m">v = 2xy</span></li>
 <li><span class="m">e<sup>z</sup> = e<sup>x</sup>(cos y + i sin y)</span>: <span class="m">u = e<sup>x</sup> cos y</span>, <span class="m">v = e<sup>x</sup> sin y</span></li>
 <li><span class="m">log z = ln r + iθ = ½ ln(x² + y²) + i Arg z</span> (principal value)</li>
 <li><span class="m">|z|² = x² + y²</span>: <span class="m">u = x² + y²</span>, <span class="m">v = 0</span></li></ul>
 <p>Value at a point: <span class="m">f(z) = z² + 3z + 2</span> at <span class="m">z = i</span> gives <span class="m">i² + 3i + 2 = 1 + 3i</span>.</p>`,
 hs:[],
 draw(g,t){g.single(3.4);g.grid({faint:true});const tt=reduce?1:ease(.5-.5*Math.cos(t*.8));const G=gridLines(-2,2,-2,2,.5);
  curves(g,G.V,X.sq,tt,i=>Math.abs(-2+i*.5)<1e-9?'rgba(255,255,255,.85)':'rgba(88,196,221,.8)');curves(g,G.H,X.sq,tt,i=>Math.abs(-2+i*.5)<1e-9?'rgba(255,255,255,.85)':'rgba(131,193,103,.75)');
  const V=g.V;g.plab('z → z²   (morph '+Math.round(tt*100)+'%)',V.x0+12,V.y0+10,'#fff',{size:19});}},
{t:'Limits: the answer must not depend on the path',hint:'Dots slide into 0 along lines (blue) and parabolas (pink). The number beside each dot is f at that point.',
 h:`<div class="f">lim<sub>z→z₀</sub> f(z) = ℓ &nbsp;means f(z) → ℓ however z approaches z₀</div>
 <p>In the plane, <span class="m">z</span> can approach <span class="m">z₀</span> along infinitely many paths. If two paths give different values, the limit <b>does not exist</b>. Test with <span class="m">y = mx</span>, <span class="m">y = mx²</span>, <span class="m">y² = mx</span>.</p>
 <p>Example: <span class="m">f = x²y/(x⁴ + y²)</span>.</p>
 <div class="f b">along y = mx: &nbsp;mx/(x² + m²) → 0</div>
 <div class="f p">along y = mx²: &nbsp;m/(1 + m²), depends on m</div>
 <p>So the limit at 0 does not exist, even though every straight line gives 0.</p>`,
 hs:[],
 draw(g,t){g.single(1.9);g.grid({ticks:false});const f=(x,y)=>x*x*y/(x**4+y*y);const s=reduce?.3:1.7*(1-((t/4.5)%1))+.02;
  const lines=[-1.5,-.5,.5,1.5],pars=[-1,1,2];
  lines.forEach(m=>{g.seg(-3,-3*m,3,3*m,'rgba(88,196,221,.45)',1.5);[1,-1].forEach(sg=>{const x=sg*s/Math.hypot(1,m),y=m*x;g.dot(x,y,C.b,5);if(sg>0)g.lab(n(f(x,y),2),x,y,C.b,{dx:8,dy:-12,size:16});});});
  pars.forEach(m=>{g.path(linePts(-2,0,2,0,200).map(p=>[p[0],m*p[0]*p[0]]),'rgba(252,98,85,.55)',1.5);const x=s*.8,y=m*x*x;g.dot(x,y,C.p,5);g.lab(n(f(x,y),2),x,y,C.p,{dx:8,dy:12,size:16});});
  g.ring(0,0,C.z,5);const V=g.V;g.plab('Lines give → 0;  y = mx² gives m/(1 + m²): 0.5, −0.5, 0.4',V.x0+12,V.y0+10,'#fff',{size:17});}},
{t:'Continuity',hint:'Colour shows the value of f: blue positive, pink negative, black zero. Left: every colour meets at 0. Right: the colours fade to black at 0.',
 h:`<p><span class="m">f</span> is continuous at <span class="m">z₀</span> if</p>
 <div class="f">lim<sub>z→z₀</sub> f(z) exists &nbsp;and&nbsp; equals f(z₀)</div>
 <p><b>Not continuous:</b> <span class="m">f = Im(z²)/|z|² = 2xy/(x² + y²)</span> for <span class="m">z ≠ 0</span>, <span class="m">f(0) = 0</span>. Along <span class="m">y = mx</span> it equals <span class="m">2m/(1 + m²)</span>, so no limit.</p>
 <p><b>Continuous:</b> <span class="m">f = |z|² Im(1/z) = −y</span> for <span class="m">z ≠ 0</span>, <span class="m">f(0) = 0</span>. It tends to 0 = f(0).</p>
 <p>Also continuous at 0: <span class="m">|z|²</span>, <span class="m">Re(z²)/|z|</span> (both → 0).</p>`,
 hs:[],
 draw(g){g.dual(2.2);g.use(0);g.clip();g.heat('c1',(x,y)=>posneg(2*x*y/(x*x+y*y)));g.grid({faint:true,ticks:false});g.title('2xy/(x² + y²): no limit at 0');g.ring(0,0,C.z,5);g.unclip();
  g.use(1);g.clip();g.heat('c2',(x,y)=>posneg(-y/2));g.grid({faint:true,ticks:false});g.title('|z|² Im(1/z) = −y: continuous at 0');g.dot(0,0,C.z,5);g.unclip();}},
{t:'The derivative',hint:'Drag z₀. The arrow Δz turns and shrinks. For z² the quotient settles on 2z₀ from every direction; for z̄ it keeps turning.',
 h:`<div class="f">f′(z₀) = lim<sub>Δz→0</sub> [f(z₀ + Δz) − f(z₀)] / Δz</div>
 <p>The same value must come out <b>from every direction</b> of <span class="m">Δz</span>. That is much stronger than in real calculus.</p>
 <ul><li><span class="m">f = z²</span>: quotient <span class="m">= 2z₀ + Δz → 2z₀</span>. Differentiable everywhere.</li>
 <li><span class="m">f = z̄</span>: quotient <span class="m">= Δz̄/Δz</span>. Along <span class="m">y = mx</span> this is <span class="m">(1 − im)/(1 + im)</span>, which depends on <span class="m">m</span>. Differentiable nowhere.</li></ul>`,
 hs:[{x:1,y:.5,c:C.z}],
 draw(g,t,H){g.single(3);g.grid();const z=H[0],z0=[z.x,z.y];const ph=reduce?.9:t*.9,rho=reduce?.8:1.4*(1-((t*.22)%1))+.03,dz=[rho*Math.cos(ph),rho*Math.sin(ph)];
  const z1=X.add(z0,dz);g.arrow(z0[0],z0[1],z1[0],z1[1],C.b,2.5);g.lab('Δz',(z0[0]+z1[0])/2,(z0[1]+z1[1])/2,C.b,{dx:8,dy:-10,size:17});g.handle(z);g.zlab('z₀',z.x,z.y,C.z,false);
  const q1=X.add(X.sc(z0,2),dz),q2=X.div(X.conj(dz),dz),V=g.V;
  g.plab('z²:  quotient = '+cf(q1)+'   → 2z₀ = '+cf(X.sc(z0,2)),V.x0+12,V.y0+10,C.g,{size:18});
  g.plab('z̄:  quotient = '+cf(q2)+'   (turns with Δz: no limit)',V.x0+12,V.y0+36,C.p,{size:18});}},
{t:'Differentiable, continuous, analytic',hint:'Drag the point on the left: e^z is differentiable on a whole disc around it. On the right, |z|² is differentiable only at 0.',
 h:`<p>Every differentiable function is continuous. The converse is false: <span class="m">z̄</span> and <span class="m">|z|</span> are continuous everywhere but differentiable nowhere.</p>
 <div class="f g">f is analytic at z₀ if f is differentiable at z₀ and at every point of some disc around z₀</div>
 <p>Analytic everywhere (entire): polynomials, <span class="m">e<sup>z</sup></span>, <span class="m">sin z</span>, <span class="m">cos z</span>, <span class="m">sinh z</span>, <span class="m">cosh z</span>.</p>
 <p><span class="m">|z|² = x² + y²</span> is differentiable at <span class="m">z = 0</span> only, so it is analytic <b>nowhere</b>: no disc around 0 works.</p>`,
 hs:[{x:1,y:1,c:C.z}],
 draw(g,t,H){g.dual(3);g.use(0);g.clip();g.grid();const z=H[0];g.circle(z.x,z.y,.9,C.g,2,null,'rgba(131,193,103,.18)');g.handle(z);g.title('e^z: differentiable on a disc → analytic',C.g);g.unclip();
  g.use(1);g.clip();g.grid();g.circle(0,0,.9,C.p,2,[7,5],'rgba(252,98,85,.10)');g.dot(0,0,C.g,6);g.lab('differentiable only here',0,0,C.g,{dx:12,dy:16,size:16});g.title('|z|²: no disc works → analytic nowhere',C.p);g.unclip();}},
{t:'The Cauchy–Riemann equations',hint:'The two arrows approach z₀ horizontally and vertically. Their derivative values must agree.',
 h:`<p>Let <span class="m">f = u + iv</span> be differentiable at <span class="m">z = x + iy</span>. Compute <span class="m">f′(z)</span> along two paths.</p>
 <div class="f b">Δz = Δx (horizontal): &nbsp;f′(z) = u<sub>x</sub> + i v<sub>x</sub></div>
 <div class="f g">Δz = iΔy (vertical): &nbsp;f′(z) = (1/i)(u<sub>y</sub> + i v<sub>y</sub>) = v<sub>y</sub> − i u<sub>y</sub></div>
 <p>Equate real and imaginary parts:</p>
 <div class="f">u<sub>x</sub> = v<sub>y</sub>, &nbsp;&nbsp; u<sub>y</sub> = −v<sub>x</sub></div>
 <p>These are <b>necessary</b> for differentiability.</p>`,
 hs:[],
 draw(g,t){g.single(2.6);g.grid();const z0=[.6,.4],L=reduce?1:1.5*(1-((t*.3)%1))+.05;
  g.arrow(z0[0]+L,z0[1],z0[0]+.06,z0[1],C.b,3);g.arrow(z0[0],z0[1]+L,z0[0],z0[1]+.06,C.g,3);g.dot(z0[0],z0[1],C.z,6);g.lab('z',z0[0],z0[1],C.z,{dx:-14,dy:14,size:20});
  g.lab('Δz = Δx  →  ∂u/∂x + i ∂v/∂x',z0[0]+.2,z0[1]-.25,C.b,{size:18});g.lab('Δz = iΔy  →  ∂v/∂y − i ∂u/∂y',z0[0]+.12,z0[1]+1.35,C.g,{size:18});
  const V=g.V;g.plab('Same limit both ways  ⇒  ∂u/∂x = ∂v/∂y,  ∂u/∂y = −∂v/∂x',V.x0+12,V.y0+10,'#fff',{size:19});}},
{t:'Using Cauchy–Riemann: test and find f′(z)',hint:'Colour shows how badly CR fails: black means CR hold. z² is black everywhere; |z|² is black only at 0.',
 h:`<div class="f g">If u<sub>x</sub>, u<sub>y</sub>, v<sub>x</sub>, v<sub>y</sub> are continuous and satisfy CR, then f is analytic and f′(z) = u<sub>x</sub> + i v<sub>x</sub></div>
 <p><b>z²:</b> <span class="m">u = x² − y², v = 2xy</span>; <span class="m">u<sub>x</sub> = 2x = v<sub>y</sub></span>, <span class="m">u<sub>y</sub> = −2y = −v<sub>x</sub></span>. So <span class="m">f′ = 2x + 2iy = 2z</span>.</p>
 <p><b>z̄:</b> <span class="m">u<sub>x</sub> = 1</span> but <span class="m">v<sub>y</sub> = −1</span>. Not analytic anywhere.</p>
 <div class="note">CR at a single point are not enough. <span class="m">f = √|xy|</span> satisfies CR at 0 (all partials are 0 there) but is not differentiable at 0: along <span class="m">y = mx</span> the quotient is <span class="m">√|m| / (1 + im)</span>. Its partial derivatives are not continuous at 0.</div>`,
 hs:[],
 draw(g){g.dual(2.6);const col=r=>{const k=clamp(r/3);return [11+241*k,11+87*k,12+73*k];};
  g.use(0);g.clip();g.heat('cr1',()=>col(0));g.grid({faint:true});g.title('z²: CR hold everywhere',C.g);g.unclip();
  g.use(1);g.clip();g.heat('cr2',(x,y)=>col(Math.abs(2*x)+Math.abs(2*y)));g.grid({faint:true});g.title('|z|²: CR hold only at 0',C.p);g.dot(0,0,C.g,5);g.unclip();}},
{t:'Harmonic functions',hint:'Blue: level curves u = x² − y² = c. Green: v = 2xy = c. They cross at right angles everywhere except at the critical point 0.',
 h:`<div class="f b">u is harmonic if u<sub>xx</sub> + u<sub>yy</sub> = 0 (Laplace's equation), with continuous second partials</div>
 <p>If <span class="m">f = u + iv</span> is analytic, both <span class="m">u</span> and <span class="m">v</span> are harmonic. From CR: <span class="m">u<sub>xx</sub> = v<sub>yx</sub></span> and <span class="m">u<sub>yy</sub> = −v<sub>xy</sub></span>, so they add to 0.</p>
 <p>Examples: <span class="m">−2xy</span>, <span class="m">sin x cosh y</span>, <span class="m">½ ln(x² + y²)</span> (for <span class="m">z ≠ 0</span>). Not harmonic: <span class="m">x² + y²</span> (Laplacian 4).</p>
 <p>The level curves of <span class="m">u</span> and <span class="m">v</span> cut at right angles wherever <span class="m">f′(z) ≠ 0</span>.</p>`,
 hs:[],
 draw(g){g.single(3);g.grid({faint:true});const L=[-6,-4,-2,-1,-.5,.5,1,2,4,6];g.contour('hu',(x,y)=>x*x-y*y,L,C.b,1.6);g.contour('hv',(x,y)=>2*x*y,L,C.g,1.6);
  g.ctx.strokeStyle='rgba(255,255,255,.5)';g.contour('hu0',(x,y)=>x*x-y*y,[0],'rgba(88,196,221,.5)',1);const V=g.V;g.plab('u = x² − y² (blue),  v = 2xy (green)',V.x0+12,V.y0+10,'#fff',{size:18});}},
{t:'Harmonic conjugate and the Milne-Thomson method',hint:'Blue: the given u = x² − y² − y. Green: the conjugate found, v = 2xy + x. The yellow line is y = 0, where we put x = z.',
 h:`<p>If <span class="m">f = u + iv</span> is analytic, <span class="m">v</span> is a <b>harmonic conjugate</b> of <span class="m">u</span>.</p>
 <div class="note">The notes say "and vice versa". Not quite: <span class="m">u + iv</span> analytic means <span class="m">v − iu = −i f</span> is analytic, so the harmonic conjugate of <span class="m">v</span> is <span class="m">−u</span>, not <span class="m">u</span>.</div>
 <p><b>Milne-Thomson.</b> Put <span class="m">y = 0</span> and replace <span class="m">x</span> by <span class="m">z</span>:</p>
 <div class="f">u given: f′(z) = u<sub>x</sub>(z, 0) − i u<sub>y</sub>(z, 0)</div>
 <div class="f">v given: f′(z) = v<sub>y</sub>(z, 0) + i v<sub>x</sub>(z, 0)</div>
 <p>Integrate, then take the imaginary (or real) part. Example: <span class="m">u = x² − y² − y</span>: <span class="m">u<sub>x</sub> = 2x</span>, <span class="m">u<sub>y</sub> = −2y − 1</span>, so <span class="m">f′(z) = 2z + i</span>, <span class="m">f = z² + iz + c</span>, <span class="m">v = 2xy + x</span>.</p>`,
 hs:[],
 draw(g){g.single(3);g.grid({faint:true});const L=[-6,-4,-2,-1,0,1,2,4,6];g.contour('mu',(x,y)=>x*x-y*y-y,L,C.b,1.6);g.contour('mv',(x,y)=>2*x*y+x,L,C.g,1.6);
  const c=g.ctx;c.globalAlpha=.35;g.seg(-20,0,20,0,C.z,8);c.globalAlpha=1;g.lab('y = 0, x → z',2.1,0,C.z,{dy:-16,size:17});
  const V=g.V;g.plab('u = x² − y² − y (blue),  v = 2xy + x (green)',V.x0+12,V.y0+10,'#fff',{size:18});}},
{t:'Conformal mapping',hint:'Drag z₀. Two lines through z₀ meet at 60°. Their images under w = z² meet at the same angle, until z₀ reaches the critical point 0, where the angle doubles.',
 h:`<p>A mapping is <b>conformal</b> if it preserves the angle between curves, in size and in sense.</p>
 <div class="f g">If f is analytic and f′(z₀) ≠ 0, then w = f(z) is conformal at z₀</div>
 <p>Near <span class="m">z₀</span>, <span class="m">f</span> acts like multiplication by <span class="m">f′(z₀)</span>: a stretch by <span class="m">|f′(z₀)|</span> and a turn by <span class="m">arg f′(z₀)</span>. Both curves turn by the same angle, so their angle survives.</p>
 <div class="f p">Critical point: f′(z) = 0. Conformality fails there.</div>
 <p>For <span class="m">w = z²</span>, <span class="m">f′ = 2z = 0</span> at <span class="m">z = 0</span>, where angles are doubled.</p>`,
 hs:[{x:1,y:.6,c:C.z,lim:2.5}],
 draw(g,t,H){g.dual(2.5,[0,0],4.5,[0,0]);const z=H[0],z0=[z.x,z.y],a1=PI/12,a2=a1+PI/3,f=X.sq;
  const ln=a=>linePts(z0[0]-1.6*Math.cos(a),z0[1]-1.6*Math.sin(a),z0[0]+1.6*Math.cos(a),z0[1]+1.6*Math.sin(a),200);
  g.use(0);g.clip();g.grid();g.path(ln(a1),C.b,2.5);g.path(ln(a2),C.g,2.5);g.arc(z0[0],z0[1],.4,a1,a2,C.v,2);g.handle(z);g.title('z-plane: angle 60°');g.unclip();
  const h=1e-4,w0=f(z0),d1=X.sub(f(X.add(z0,[h*Math.cos(a1),h*Math.sin(a1)])),w0),d2=X.sub(f(X.add(z0,[h*Math.cos(a2),h*Math.sin(a2)])),w0);let ang=Math.atan2(d2[1],d2[0])-Math.atan2(d1[1],d1[0]);while(ang<=-PI)ang+=2*PI;while(ang>PI)ang-=2*PI;
  g.use(1);g.clip();g.grid({faint:true});const G=gridLines(-2,2,-2,2,.5,100);curves(g,G.V,f,1,'rgba(88,196,221,.18)',1);curves(g,G.H,f,1,'rgba(131,193,103,.18)',1);
  g.path(ln(a1).map(f),C.b,2.5);g.path(ln(a2).map(f),C.g,2.5);g.dot(w0[0],w0[1],C.p,6);const fp=X.sc(z0,2);
  g.title('w = z²: angle '+deg(Math.abs(ang))+(X.abs(fp)<1e-9?'  (critical point: doubled)':''),X.abs(fp)<1e-9?C.p:C.g);g.unclip();}},
{t:'Critical points and fixed points',hint:'Arrows show where each point moves (shortened). Green rings: fixed points, f(z) = z. Pink crosses: critical points, f′(z) = 0.',
 h:`<div class="f p">Critical point: f′(z) = 0 &nbsp;(the map is not conformal there)</div>
 <div class="f g">Fixed (invariant) point: f(z) = z</div>
 <p><b>f = z²:</b> <span class="m">f′ = 2z = 0</span> gives the critical point 0; <span class="m">z² = z</span> gives fixed points 0 and 1.</p>
 <p><b>w = ½(z + 1/z):</b> <span class="m">f′ = ½(1 − 1/z²) = 0</span> gives <span class="m">z = ±1</span>; <span class="m">½(z + 1/z) = z</span> gives <span class="m">z² = 1</span>, so <span class="m">±1</span> are also the fixed points.</p>
 <p><b>e<sup>z</sup>:</b> <span class="m">f′ = e<sup>z</sup></span> is never 0, so there are no critical points. (The notes argue via log 0; the cleaner reason is that <span class="m">|e<sup>z</sup>| = e<sup>x</sup> &gt; 0</span>.)</p>
 <p><b>z² + 1/z²:</b> <span class="m">2z − 2/z³ = 0</span> gives <span class="m">z⁴ = 1</span>: <span class="m">z = ±1, ±i</span>.</p>`,
 hs:[],
 draw(g,t){g.single(2.6);g.grid();const k=Math.floor(t/6)%2,f=k?z=>X.sc(X.add(z,X.inv(z)),.5):X.sq;
  for(let x=-2.5;x<=2.5;x+=.5)for(let y=-2.5;y<=2.5;y+=.5){const z=[x,y],w=f(z);if(!fin(w))continue;let d=X.sub(w,z);const L=X.abs(d);if(L<1e-9)continue;const s=Math.min(.42,L*.3)/L;g.arrow(x,y,x+d[0]*s,y+d[1]*s,'rgba(88,196,221,.55)',1.4);}
  const fx=k?[[1,0],[-1,0]]:[[0,0],[1,0]],cr=k?[[1,0],[-1,0]]:[[0,0]];fx.forEach(p=>{g.ring(p[0],p[1],C.g,9);});
  cr.forEach(p=>{const c=g.ctx,[a,b]=g.P(p[0],p[1]);c.strokeStyle=C.p;c.lineWidth=2.5;c.beginPath();c.moveTo(a-6,b-6);c.lineTo(a+6,b+6);c.moveTo(a+6,b-6);c.lineTo(a-6,b+6);c.stroke();});
  const V=g.V;g.plab(k?'w = ½(z + 1/z): fixed ±1, critical ±1':'w = z²: fixed 0 and 1, critical 0',V.x0+12,V.y0+10,'#fff',{size:19});}},
{t:'Standard maps: 1/z, eᶻ and sin z',hint:'The figure cycles through three maps. Each coloured curve on the left lands on the curve of the same colour on the right.',
 h:`<p><b>w = 1/z</b> (inversion): <span class="m">x = u/(u² + v²)</span>, <span class="m">y = −v/(u² + v²)</span>. Lines and circles go to lines and circles.</p>
 <ul><li><span class="m">x = c</span> (<span class="m">c ≠ 0</span>) → circle through 0, centre <span class="m">(1/2c, 0)</span></li><li><span class="m">x &gt; c &gt; 0</span> → inside that circle</li><li><span class="m">|z − 2i| = 2</span> → the line <span class="m">v = −¼</span>; <span class="m">x² + y² − 6x = 0</span> → <span class="m">u = 1/6</span></li></ul>
 <p><b>w = e<sup>z</sup></b>: <span class="m">|w| = e<sup>x</sup></span>, <span class="m">arg w = y</span>. Vertical lines → circles, horizontal lines → rays; the strip <span class="m">−1 ≤ x ≤ 1</span> → the ring <span class="m">e<sup>−1</sup> ≤ |w| ≤ e</span>.</p>
 <p><b>w = sin z</b>: <span class="m">u = sin x cosh y</span>, <span class="m">v = cos x sinh y</span>. The line <span class="m">x = π/2</span> → the ray <span class="m">u ≥ 1</span> on the real axis.</p>`,
 hs:[],
 draw(g,t){const k=Math.floor(t/5.5)%3,cols=[C.b,C.g,C.z,C.v,C.p,'#7fe0c8','#ff9f5a'];
  if(k===0){g.dual(3.2,[0,0],2.4);const L=[.5,1,2,-.5,-1,-2].map(c=>linePts(c,-12,c,12,900));g.use(0);g.clip();g.grid();L.forEach((p,i)=>g.path(p,cols[i],2));g.circle(0,2,2,C.p,2,[6,4]);g.title('z-plane: x = c, and |z − 2i| = 2');g.unclip();
   g.use(1);g.clip();g.grid();L.forEach((p,i)=>g.path(p.map(X.inv),cols[i],2));g.seg(-20,-.25,20,-.25,C.p,2,[6,4]);g.title('w = 1/z: circles through 0, and v = −¼');g.unclip();}
  if(k===1){g.dual(3.4,[0,0],3.2);const Vs=[-1,-.5,0,.5,1].map(c=>linePts(c,-PI,c,PI,300)),Hs=[-3,-2,-1,0,1,2,3].map(c=>linePts(-1,c*PI/4,1,c*PI/4,100));
   g.use(0);g.clip();g.grid();g.poly([[-1,-20],[1,-20],[1,20],[-1,20]],'rgba(88,196,221,.12)');Vs.forEach((p,i)=>g.path(p,cols[i],2));Hs.forEach(p=>g.path(p,'rgba(236,236,236,.5)',1.2));g.title('z-plane: strip −1 ≤ x ≤ 1');g.unclip();
   g.use(1);g.clip();g.grid();const c=g.ctx;c.beginPath();g.circ(0,0,Math.E);g.circ(0,0,1/Math.E);c.fillStyle='rgba(88,196,221,.12)';c.fill('evenodd');Vs.forEach((p,i)=>g.path(p.map(X.exp),cols[i],2));Hs.forEach(p=>g.path(p.map(X.exp),'rgba(236,236,236,.5)',1.2));g.title('w = eᶻ: ring e⁻¹ ≤ |w| ≤ e');g.unclip();}
  if(k===2){g.dual(2.4,[0,0],3);const Vs=[-PI/2,-PI/4,0,PI/4,PI/2].map(c=>linePts(c,-2,c,2,300)),Hs=[-1.5,-1,-.5,.5,1,1.5].map(c=>linePts(-PI/2,c,PI/2,c,300));
   g.use(0);g.clip();g.grid();Vs.forEach((p,i)=>g.path(p,cols[i],2));Hs.forEach(p=>g.path(p,'rgba(236,236,236,.45)',1.2));g.title('z-plane: x = ±π/2, ±π/4, 0');g.unclip();
   g.use(1);g.clip();g.grid();Vs.forEach((p,i)=>g.path(p.map(X.sin),cols[i],2.2));Hs.forEach(p=>g.path(p.map(X.sin),'rgba(236,236,236,.45)',1.2));g.title('w = sin z: x = π/2 → ray u ≥ 1');g.unclip();}}},
{t:'Bilinear (Möbius) transformations',hint:'The grid maps under w = (3z − 5)/(z + 1). 0 → −5, 1 → −1, ∞ → 3. Green rings: fixed points 1 ± 2i, on both sides.',
 h:`<div class="f">w = (az + b)/(cz + d), &nbsp; ad − bc ≠ 0</div>
 <p>Also called linear fractional or Möbius transformations. Each is built from translations <span class="m">z + b</span>, rotations and magnifications <span class="m">az</span>, and the inversion <span class="m">1/z</span>, so it maps circles and lines to circles and lines.</p>
 <p><b>Cross ratio</b> (the notes' convention): <span class="m">[z₁, z₂, z₃, z₄] = (z₁ − z₃)(z₂ − z₄) / ((z₁ − z₄)(z₂ − z₃))</span>. It is unchanged by any bilinear map, so the unique map taking <span class="m">z₁, z₂, z₃</span> to <span class="m">w₁, w₂, w₃</span> solves</p>
 <div class="f">[w, w₁, w₂, w₃] = [z, z₁, z₂, z₃]</div>
 <p>Drop any factor containing ∞. Example: <span class="m">0, 1, ∞ → −5, −1, 3</span> gives <span class="m">w = (3z − 5)/(z + 1)</span>, with fixed points <span class="m">z² − 2z + 5 = 0</span>: <span class="m">z = 1 ± 2i</span>.</p>`,
 hs:[],
 draw(g){g.dual(3.4,[0,0],7);const f=z=>X.div([3*z[0]-5,3*z[1]],[z[0]+1,z[1]]),G=gridLines(-4,4,-4,4,.5,240,.25);
  g.use(0);g.clip();g.grid();G.V.forEach(p=>g.path(p,'rgba(88,196,221,.6)',1.2));G.H.forEach(p=>g.path(p,'rgba(131,193,103,.55)',1.2));[[0,0,'0'],[1,0,'1']].forEach(q=>{g.dot(q[0],q[1],C.z,6);g.lab(q[2],q[0],q[1],C.z,{dx:8,dy:-14,size:18});});
  g.ring(1,2,C.g,8);g.ring(1,-2,C.g,8);g.ring(-1,0,C.p,6);g.lab('−1 → ∞',-1,0,C.p,{dx:-10,dy:16,al:'right',size:16});g.title('z-plane');g.unclip();
  g.use(1);g.clip();g.grid();G.V.forEach(p=>g.path(p.map(f),'rgba(88,196,221,.6)',1.2));G.H.forEach(p=>g.path(p.map(f),'rgba(131,193,103,.55)',1.2));
  [[-5,0,'−5'],[-1,0,'−1']].forEach(q=>{g.dot(q[0],q[1],C.z,6);g.lab(q[2],q[0],q[1],C.z,{dx:8,dy:-14,size:18});});g.ring(3,0,C.p,6);g.lab('3 (image of ∞)',3,0,C.p,{dx:10,dy:16,size:16});g.ring(1,2,C.g,8);g.ring(1,-2,C.g,8);g.title('w = (3z − 5)/(z + 1)');g.unclip();}}
];
function cbRender(){const s=STEPS[CB.i];$('#cb-count').textContent=`Step ${CB.i+1} of ${STEPS.length}`;$('#cb-title').textContent=s.t;$('#cb-body').innerHTML=s.h;$('#cb-hint').textContent=s.hint||'';
 $('#cb-prev').disabled=CB.i===0;$('#cb-next').disabled=CB.i===STEPS.length-1;CB.t0=performance.now();}
function cbGo(k){CB.i=clamp(k,0,STEPS.length-1);cbRender();}
function cbReset(){STEPS.forEach(s=>{if(s.hs0)s.hs.forEach((h,i)=>{h.x=s.hs0[i][0];h.y=s.hs0[i][1];});});cbGo(0);}
STEPS.forEach(s=>s.hs0=s.hs.map(h=>[h.x,h.y]));
const figCB=new Fig('#f-cb canvas',(g,t)=>{const s=STEPS[CB.i];s.draw(g,(performance.now()-(CB.t0||0))/1000,s.hs);},{hs:()=>STEPS[CB.i].hs});
$('#cb-prev').onclick=()=>cbGo(CB.i-1);$('#cb-next').onclick=()=>cbGo(CB.i+1);$('#cb-reset').onclick=cbReset;

/* ---------- Mapping studio (Animated Visualisation) ---------- */
const FNS={
 inv:{l:'w = 1/z',f:X.inv,df:z=>X.sc(X.inv(X.sq(z)),-1),wr:2.6,note:'Inversion. Lines and circles go to lines and circles. A line not through 0 becomes a circle through 0.'},
 sq:{l:'w = z²',f:X.sq,df:z=>X.sc(z,2),wr:5,note:'Squares lengths and doubles angles from 0. Critical point z = 0. Lines x = c become parabolas.'},
 cube:{l:'w = z³',f:z=>X.mul(z,X.sq(z)),df:z=>X.sc(X.sq(z),3),wr:7,note:'Triples angles from 0. Critical point z = 0.'},
 exp:{l:'w = eᶻ',f:X.exp,df:X.exp,wr:4,note:'|w| = eˣ and arg w = y. Vertical lines become circles, horizontal lines become rays. Never 0, so no critical points.'},
 sin:{l:'w = sin z',f:X.sin,df:X.cos,wr:4,note:'u = sin x cosh y, v = cos x sinh y. Critical points where cos z = 0, at z = ±π/2, ±3π/2, …'},
 cos:{l:'w = cos z',f:X.cos,df:z=>X.sc(X.sin(z),-1),wr:4,note:'u = cos x cosh y, v = −sin x sinh y. The line x = π/2 goes to the imaginary axis.'},
 jou:{l:'w = ½(z + 1/z)',f:z=>X.sc(X.add(z,X.inv(z)),.5),df:z=>X.sc(X.sub([1,0],X.inv(X.sq(z))),.5),wr:3,note:'Critical points and fixed points are both ±1. Circles through z = 1 become airfoil-like shapes (see Applications).'},
 mob1:{l:'w = (3z − 5)/(z + 1)',f:z=>X.div([3*z[0]-5,3*z[1]],[z[0]+1,z[1]]),df:z=>X.div([8,0],X.sq([z[0]+1,z[1]])),wr:8,note:'Bilinear: 0 → −5, 1 → −1, ∞ → 3, −1 → ∞. Fixed points 1 ± 2i.'},
 mob2:{l:'w = (z − i)/(z + i)',f:z=>X.div([z[0],z[1]-1],[z[0],z[1]+1]),df:z=>X.div([0,2],X.sq([z[0],z[1]+1])),wr:2,note:'Bilinear: maps the upper half plane onto the unit disc |w| < 1 and the real axis onto the circle |w| = 1.'},
 neginv:{l:'w = −1/z',f:z=>X.sc(X.inv(z),-1),df:z=>X.inv(X.sq(z)),wr:2.6,note:'Bilinear: ∞ → 0, i → i, 0 → ∞ (example from the notes).'},
 lin:{l:'w = (1 + i)z + 1',f:z=>X.add(X.mul([1,1],z),[1,0]),df:()=>[1,1],wr:5,note:'Rotation by 45°, magnification by √2, then translation by 1. Shapes keep their form.'}
};
const SHAPES={
 grid:{l:'Square grid',p1:['Half-width',1,3,.5,2]},
 polar:{l:'Polar grid (circles and rays)',p1:['Largest radius',1,3,.5,2]},
 vline:{l:'Line x = c',p1:['c',-3,3,.25,1]},
 hline:{l:'Line y = c',p1:['c',-3,3,.25,1]},
 circle:{l:'Circle |z − a| = r (drag a)',p1:['r',.25,3,.25,1]},
 disc:{l:'Disc |z − a| < r (drag a)',p1:['r',.25,3,.25,1]},
 strip:{l:'Strip a ≤ x ≤ b',p1:['a',-3,3,.25,-1],p2:['b',-3,3,.25,1]},
 half:{l:'Half plane x > c',p1:['c',-3,3,.25,.5]},
 uhp:{l:'Upper half plane y > 0'}
};
const ST={f:'inv',s:'vline',p1:1,p2:1,a:{x:0,y:2,c:C.b},probe:{x:1,y:.5,c:C.z},prog:1,play:false};
function stCurves(){const s=ST.s,p1=ST.p1,p2=ST.p2,a=ST.a,L=[];
 if(s==='grid'){const G=gridLines(-p1,p1,-p1,p1,.5,160);return [...G.V,...G.H];}
 if(s==='polar'){for(let r=.5;r<=p1+1e-9;r+=.5)L.push(circlePts(0,0,r,240));for(let k=0;k<12;k++){const t=k*PI/6;L.push(linePts(.02*Math.cos(t),.02*Math.sin(t),p1*Math.cos(t),p1*Math.sin(t),120));}return L;}
 if(s==='vline')return [linePts(p1,-12,p1,12,1200)];
 if(s==='hline')return [linePts(-12,p1,12,p1,1200)];
 if(s==='circle')return [circlePts(a.x,a.y,p1,400)];
 if(s==='disc'){for(let k=1;k<=6;k++)L.push(circlePts(a.x,a.y,p1*k/6,240));return L;}
 if(s==='strip'){const lo=Math.min(p1,p2),hi=Math.max(p1,p2),k=Math.max(1,Math.round((hi-lo)/.25));for(let i=0;i<=k;i++){const x=lo+(hi-lo)*i/k;L.push(linePts(x,-PI,x,PI,300));}return L;}
 if(s==='half'){for(let i=1;i<=24;i++){const x=p1+i*.25;L.push(linePts(x,-6,x,6,600));}return L;}
 if(s==='uhp'){for(let i=1;i<=24;i++){const y=i*.25;L.push(linePts(-8,y,8,y,600));}return L;}
 return L;}
function stFill(g){const s=ST.s,F='rgba(88,196,221,.12)',a=ST.a;
 if(s==='disc')g.circle(a.x,a.y,ST.p1,null,0,null,F);
 if(s==='strip'){const lo=Math.min(ST.p1,ST.p2),hi=Math.max(ST.p1,ST.p2);g.poly([[lo,-50],[hi,-50],[hi,50],[lo,50]],F);}
 if(s==='half'){g.poly([[ST.p1,-50],[50,-50],[50,50],[ST.p1,50]],F);g.seg(ST.p1,-50,ST.p1,50,C.z,1.5,[7,5]);}
 if(s==='uhp'){g.poly([[-50,0],[50,0],[50,50],[-50,50]],F);g.seg(-50,0,50,0,C.z,1.5,[7,5]);}}
function stSetup(){const sh=SHAPES[ST.s];[['p1','#st-p1','#st-l1'],['p2','#st-p2','#st-l2']].forEach(([k,inp,lab])=>{const cfg=sh[k],L=$(lab),I=$(inp);
 if(!cfg){L.style.display='none';return;}L.style.display='';L.firstChild.textContent=cfg[0]+' ';I.min=cfg[1];I.max=cfg[2];I.step=cfg[3];if(ST['_'+k+ST.s]===undefined)ST[k]=cfg[4];else ST[k]=ST['_'+k+ST.s];I.value=ST[k];});stText();}
function stText(){const F=FNS[ST.f],S=SHAPES[ST.s];$('#st-title').textContent=F.l+'  ·  '+S.l;$('#st-note').innerHTML=`<p>${F.note}</p><p class="tip">Shape value${S.p1?': '+S.p1[0]+' = '+n(ST.p1):''}${S.p2?', '+S.p2[0]+' = '+n(ST.p2):''}${ST.s==='circle'||ST.s==='disc'?', a = '+cf(ST.a.x,ST.a.y):''}</p>`;}
const figST=new Fig('#f-studio canvas',(g,t)=>{const F=FNS[ST.f];
 if(ST.play){ST.prog=Math.min(1,ST.prog+(t-(ST.lt||t))/4);if(ST.prog>=1)ST.play=false;}ST.lt=t;
 g.dual(3.2,[0,0],F.wr);const L=stCurves(),tot=L.reduce((s,c)=>s+c.length,0),cut=Math.round(ST.prog*tot);
 const part=(map)=>{let k=0;const out=[];for(const c of L){if(k>=cut)break;const m=Math.min(c.length,cut-k);out.push(c.slice(0,m).map(map));k+=c.length;}return out;};
 const id=z=>z,curPt=(()=>{let k=0;for(const c of L){if(cut<=k+c.length){return c[Math.max(0,Math.min(c.length-1,cut-k-1))];}k+=c.length;}const c=L[L.length-1];return c[c.length-1];})();
 g.use(0);g.clip();g.grid();stFill(g);L.forEach(c=>g.path(c,'rgba(88,196,221,.25)',1.2));part(id).forEach(c=>g.path(c,C.b,2));
 if(ST.s==='circle'||ST.s==='disc'){g.handle(ST.a);g.lab('a',ST.a.x,ST.a.y,C.b,{dx:10,dy:-14,size:18});}
 if(ST.prog>0&&ST.prog<1)g.dot(curPt[0],curPt[1],'#fff',5);
 g.handle(ST.probe);g.zlab('z',ST.probe.x,ST.probe.y,C.z,true);g.title('z-plane');g.unclip();
 g.use(1);g.clip();g.grid();L.forEach(c=>g.path(c.map(F.f),'rgba(252,98,85,.18)',1.2));part(F.f).forEach(c=>g.path(c,C.p,2));
 if(ST.prog>0&&ST.prog<1){const w=F.f(curPt);if(fin(w))g.dot(w[0],w[1],'#fff',5);}
 const z=[ST.probe.x,ST.probe.y],w=F.f(z);if(fin(w)){g.dot(w[0],w[1],C.z,6.5);g.zlab('f(z)',w[0],w[1],C.z,true);
}
 g.title(F.l);g.unclip();
 $('#st-prog').textContent='Traced '+Math.round(ST.prog*100)+'%';
 const d=F.df(z),ok=fin(w),cs=ok&&fin(d)&&X.abs(d)>1e-9;const key=[ST.f,ST.s,ST.probe.x,ST.probe.y].join();if(key!==ST.rk){ST.rk=key;
  $('#st-read').innerHTML=R('z',cf(z))+R('w = f(z)',ok?cf(w):'∞ (not defined)')+R('f′(z)',fin(d)?cf(d):'not defined')+R('Local stretch |f′(z)|',fin(d)?n(X.abs(d)):'—')+R('Local turn arg f′(z)',cs?deg(X.arg(d)):'—')+R('Conformal here?',cs?'<span class="ok">yes, f′(z) ≠ 0</span>':ok&&fin(d)?'<span class="bad">no, critical point</span>':'<span class="bad">not defined here</span>');}
},{hs:()=>ST.s==='circle'||ST.s==='disc'?[ST.probe,ST.a]:[ST.probe],onDrag:()=>stText()});
function studioInit(){const fs=$('#st-f'),ss=$('#st-s');fs.innerHTML=Object.entries(FNS).map(([k,v])=>`<option value="${k}">${v.l}</option>`).join('');ss.innerHTML=Object.entries(SHAPES).map(([k,v])=>`<option value="${k}">${v.l}</option>`).join('');
 fs.value=ST.f;ss.value=ST.s;fs.onchange=()=>{ST.f=fs.value;ST.prog=0;ST.play=!reduce;if(reduce)ST.prog=1;stText();};ss.onchange=()=>{ST.s=ss.value;stSetup();ST.prog=0;ST.play=!reduce;if(reduce)ST.prog=1;};
 $('#st-p1').oninput=e=>{ST.p1=+e.target.value;ST['_p1'+ST.s]=ST.p1;stText();};$('#st-p2').oninput=e=>{ST.p2=+e.target.value;ST['_p2'+ST.s]=ST.p2;stText();};
 $('#st-play').onclick=()=>{if(ST.prog>=1)ST.prog=0;ST.play=true;ST.lt=undefined;if(reduce){ST.prog=1;ST.play=false;}};$('#st-pause').onclick=()=>{ST.play=false;};
 $('#st-step').onclick=()=>{ST.play=false;ST.prog=Math.min(1,Math.round((ST.prog+.1)*10)/10);};$('#st-reset').onclick=()=>{ST.play=false;ST.prog=0;};stSetup();}
function studioPreset(o){Object.assign(ST,{f:o.f,s:o.s});if(o.a){ST.a.x=o.a[0];ST.a.y=o.a[1];}$('#st-f').value=ST.f;$('#st-s').value=ST.s;delete ST['_p1'+ST.s];delete ST['_p2'+ST.s];stSetup();if(o.p1!==undefined){ST.p1=o.p1;ST['_p1'+ST.s]=o.p1;$('#st-p1').value=o.p1;}if(o.p2!==undefined){ST.p2=o.p2;ST['_p2'+ST.s]=o.p2;$('#st-p2').value=o.p2;}stText();ST.prog=0;ST.play=!reduce;if(reduce)ST.prog=1;}
function studioReset(){Object.assign(ST,{f:'inv',s:'vline',prog:1,play:false});ST.a.x=0;ST.a.y=2;ST.probe.x=1;ST.probe.y=.5;Object.keys(ST).filter(k=>k.startsWith('_p')).forEach(k=>delete ST[k]);$('#st-f').value='inv';$('#st-s').value='vline';stSetup();}

/* ---------- Virtual Lab ---------- */
const LAB={t:'limit'};
/* 1. limits */
const LIMF=[
 {l:'x²y / (x⁴ + y²)',f:(x,y)=>[x*x*y/(x**4+y*y),0]},
 {l:'z̄ / z',f:(x,y)=>X.div([x,-y],[x,y])},
 {l:'Re z / z',f:(x,y)=>X.div([x,0],[x,y])},
 {l:'2xy / (x² + y²)',f:(x,y)=>[2*x*y/(x*x+y*y),0]},
 {l:'2xy² / (x² + 3y⁴)',f:(x,y)=>[2*x*y*y/(x*x+3*y**4),0]},
 {l:'Re(z²) / |z| = (x² − y²)/√(x² + y²)',f:(x,y)=>[(x*x-y*y)/Math.hypot(x,y),0]},
 {l:'|z|² Im(1/z) = −y',f:(x,y)=>[-y,0]},
 {l:'Re(z) / |z|',f:(x,y)=>[x/Math.hypot(x,y),0]}
];
const mstr=(m,v)=>{m=rd(m);return m===0?'0':m===1?v:m===-1?'−'+v:n(m)+v;};
const PATHS={line:{l:'y = mx',p:(s,m)=>[s,m*s]},par:{l:'y = mx²',p:(s,m)=>[s,m*s*s]},xpar:{l:'x = my² (y² = x/m)',p:(s,m)=>[m*s*s,s]}};
const LM={f:0,path:'line',m:1};
function limAlong(path,m){const P=PATHS[path].p,F=LIMF[LM.f].f;return F(...P(1e-7,m));}
function limTable(){const ms=[-2,-1,0,1,2],rows=[];let all=[];for(const k of Object.keys(PATHS)){const vals=ms.map(m=>{const v=limAlong(k,m);all.push(v);return v;});rows.push([PATHS[k].l,vals]);}
 const ref=all[0],okAll=all.every(v=>fin(v)&&Math.abs(v[0]-ref[0])<1e-3&&Math.abs(v[1]-ref[1])<1e-3);return {ms,rows,okAll,ref};}
/* 2. Cauchy–Riemann */
const CRF=[
 {l:'z²',u:'x² − y²',v:'2xy',U:(x,y)=>x*x-y*y,V:(x,y)=>2*x*y,f:X.sq,w:'everywhere: analytic (entire)',d:'2z'},
 {l:'z³',u:'x³ − 3xy²',v:'3x²y − y³',U:(x,y)=>x**3-3*x*y*y,V:(x,y)=>3*x*x*y-y**3,f:z=>X.mul(z,X.sq(z)),w:'everywhere: analytic',d:'3z²'},
 {l:'eᶻ',u:'eˣ cos y',v:'eˣ sin y',U:(x,y)=>Math.exp(x)*Math.cos(y),V:(x,y)=>Math.exp(x)*Math.sin(y),f:X.exp,w:'everywhere: analytic',d:'eᶻ'},
 {l:'sin z',u:'sin x cosh y',v:'cos x sinh y',U:(x,y)=>Math.sin(x)*Math.cosh(y),V:(x,y)=>Math.cos(x)*Math.sinh(y),f:X.sin,w:'everywhere: analytic',d:'cos z'},
 {l:'cos z',u:'cos x cosh y',v:'−sin x sinh y',U:(x,y)=>Math.cos(x)*Math.cosh(y),V:(x,y)=>-Math.sin(x)*Math.sinh(y),f:X.cos,w:'everywhere: analytic',d:'−sin z'},
 {l:'cosh z',u:'cosh x cos y',v:'sinh x sin y',U:(x,y)=>Math.cosh(x)*Math.cos(y),V:(x,y)=>Math.sinh(x)*Math.sin(y),f:z=>X.cos([-z[1],z[0]]),w:'everywhere: analytic',d:'sinh z'},
 {l:'1/z',u:'x/(x² + y²)',v:'−y/(x² + y²)',U:(x,y)=>x/(x*x+y*y),V:(x,y)=>-y/(x*x+y*y),f:X.inv,w:'everywhere except z = 0',d:'−1/z²'},
 {l:'z̄',u:'x',v:'−y',U:x=>x,V:(x,y)=>-y,f:X.conj,w:'nowhere: uₓ = 1 but ∂v/∂y = −1'},
 {l:'|z|²',u:'x² + y²',v:'0',U:(x,y)=>x*x+y*y,V:()=>0,f:z=>[z[0]*z[0]+z[1]*z[1],0],w:'only at z = 0: differentiable there, analytic nowhere'},
 {l:'z + z̄',u:'2x',v:'0',U:x=>2*x,V:()=>0,f:z=>[2*z[0],0],w:'nowhere'},
 {l:'e^z̄',u:'eˣ cos y',v:'−eˣ sin y',U:(x,y)=>Math.exp(x)*Math.cos(y),V:(x,y)=>-Math.exp(x)*Math.sin(y),f:z=>X.exp(X.conj(z)),w:'nowhere'},
 {l:'x² + iy²',u:'x²',v:'y²',U:x=>x*x,V:(x,y)=>y*y,f:z=>[z[0]*z[0],z[1]*z[1]],w:'only on the line y = x: differentiable there, analytic nowhere'}
];
const CRS={f:0,p:{x:1,y:.5,c:C.z}};
function partials(F,x,y){const h=1e-5;return {ux:(F.U(x+h,y)-F.U(x-h,y))/(2*h),uy:(F.U(x,y+h)-F.U(x,y-h))/(2*h),vx:(F.V(x+h,y)-F.V(x-h,y))/(2*h),vy:(F.V(x,y+h)-F.V(x,y-h))/(2*h)};}
/* 3. harmonic */
const HP=[
 {l:'u = x² − y² − y',mode:'u',U:(x,y)=>x*x-y*y-y,V:(x,y)=>2*x*y+x,f:z=>X.add(X.sq(z),X.mul([0,1],z)),steps:['uₓ = 2x, &nbsp;u<sub>y</sub> = −2y − 1','f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = 2z − i(−1) = 2z + i','f(z) = z² + iz + c','v = Im f = 2xy + x (+ constant)']},
 {l:'u = x² − y² − 2xy − 2x + 3y',mode:'u',U:(x,y)=>x*x-y*y-2*x*y-2*x+3*y,V:(x,y)=>x*x-y*y+2*x*y-3*x-2*y,f:z=>X.sub(X.mul([1,1],X.sq(z)),X.mul([2,3],z)),steps:['uₓ = 2x − 2y − 2, &nbsp;u<sub>y</sub> = −2y − 2x + 3','f′(z) = (2z − 2) − i(−2z + 3) = (2 + 2i)z − (2 + 3i)','f(z) = (1 + i)z² − (2 + 3i)z + c','v = x² − y² + 2xy − 3x − 2y (+ constant)']},
 {l:'u = sin x cosh y',mode:'u',U:(x,y)=>Math.sin(x)*Math.cosh(y),V:(x,y)=>Math.cos(x)*Math.sinh(y),f:X.sin,steps:['uₓ = cos x cosh y, &nbsp;u<sub>y</sub> = sin x sinh y','f′(z) = cos z · 1 − i · 0 = cos z','f(z) = sin z + c','v = cos x sinh y (+ constant)']},
 {l:'u = xy + x² − y² (a = 1)',mode:'u',U:(x,y)=>x*y+x*x-y*y,V:(x,y)=>2*x*y-(x*x-y*y)/2,f:z=>X.mul([1,-.5],X.sq(z)),steps:['uₓₓ + u<sub>yy</sub> = 2a − 2 = 0 gives a = 1','uₓ = y + 2x, &nbsp;u<sub>y</sub> = x − 2y','f′(z) = 2z − iz = (2 − i)z, so f(z) = (1 − i/2)z² + c','v = 2xy − (x² − y²)/2 (+ constant)']},
 {l:'u = e^(−πx) cos πy',mode:'u',U:(x,y)=>Math.exp(-PI*x)*Math.cos(PI*y),V:(x,y)=>-Math.exp(-PI*x)*Math.sin(PI*y),f:z=>X.exp(X.sc(z,-PI)),steps:['Harmonic needs π² − a² = 0, so a = ±π; take a = π','uₓ = −πe^(−πx) cos πy, &nbsp;u<sub>y</sub> = −πe^(−πx) sin πy','f′(z) = −πe^(−πz), so f(z) = e^(−πz) + c','v = −e^(−πx) sin πy (+ constant)']},
 {l:'u = ½ ln(x² + y²)',mode:'u',U:(x,y)=>.5*Math.log(x*x+y*y),V:(x,y)=>Math.atan2(y,x),f:X.log,steps:['uₓ = x/(x² + y²), &nbsp;u<sub>y</sub> = y/(x² + y²); harmonic for z ≠ 0','f′(z) = 1/z, so f(z) = log z + c','v = Arg z = θ (+ constant), defined for z ≠ 0 and jumping by 2π across the negative real axis']},
 {l:'v = 2xy − y (imaginary part given)',mode:'v',U:(x,y)=>x*x-y*y-x,V:(x,y)=>2*x*y-y,f:z=>X.sub(X.sq(z),z),steps:['vₓ = 2y, &nbsp;v<sub>y</sub> = 2x − 1','f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0) = 2z − 1','f(z) = z² − z + c','u = Re f = x² − y² − x (+ constant)']},
 {l:'v = xy (imaginary part given)',mode:'v',U:(x,y)=>(x*x-y*y)/2,V:(x,y)=>x*y,f:z=>X.sc(X.sq(z),.5),steps:['vₓ = y, &nbsp;v<sub>y</sub> = x','f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0) = z, so f(z) = z²/2 + c','u = (x² − y²)/2 is the real part of the analytic function with Im f = xy','The harmonic conjugate of v = xy is −u = −(x² − y²)/2, not u (the notes call u the conjugate)']},
 {l:'u = x² + y² (not harmonic)',mode:'u',U:(x,y)=>x*x+y*y,V:null,f:null,steps:['uₓₓ + u<sub>yy</sub> = 2 + 2 = 4 ≠ 0','Not harmonic, so it cannot be the real part of any analytic function']}
];
const HM={p:0,custom:'',cf:null,cv:null,msg:''};
function laplace(U,x,y){const h=1e-3;return (U(x+h,y)+U(x-h,y)+U(x,y+h)+U(x,y-h)-4*U(x,y))/(h*h);}
function harmTest(U){const pts=[[.7,.4],[-1.2,.9],[1.5,-1.1],[-.6,-1.4],[.3,1.7]];const vals=pts.map(([x,y])=>laplace(U,x,y));const scale=Math.max(1,...pts.map(([x,y])=>Math.abs(U(x,y))));return {pts,vals,ok:vals.every(v=>isFinite(v)&&Math.abs(v)<2e-3*scale)};}
function conjNum(U){const x0=.37,y0=.29,h=1e-4,ux=(x,y)=>(U(x+h,y)-U(x-h,y))/(2*h),uy=(x,y)=>(U(x,y+h)-U(x,y-h))/(2*h),simp=(f,a,b)=>{const N=24,hh=(b-a)/N;let s=f(a)+f(b);for(let i=1;i<N;i++)s+=(i%2?4:2)*f(a+i*hh);return s*hh/3;};
 return (x,y)=>simp(t=>-uy(t,y0),x0,x)+simp(s=>ux(x,s),y0,y);}
/* 4. bilinear builder */
const MB={z:[{x:0,y:0,c:C.z,v:0},{x:1,y:0,c:C.z,v:0},{x:0,y:2,c:C.z,v:0}],w:[{x:-2,y:0,c:C.p,v:1},{x:-1,y:0,c:C.p,v:1},{x:2,y:1,c:C.p,v:1}],zi:[false,false,false],wi:[false,false,false]};
const mm=(A,B)=>[[X.add(X.mul(A[0][0],B[0][0]),X.mul(A[0][1],B[1][0])),X.add(X.mul(A[0][0],B[0][1]),X.mul(A[0][1],B[1][1]))],[X.add(X.mul(A[1][0],B[0][0]),X.mul(A[1][1],B[1][0])),X.add(X.mul(A[1][0],B[0][1]),X.mul(A[1][1],B[1][1]))]];
function toStd(p,inf){const [p1,p2,p3]=p;const one=[1,0],zero=[0,0];
 if(inf[0])return [[zero,X.sub(p2,p3)],[one,X.sc(p3,-1)]];if(inf[1])return [[one,X.sc(p1,-1)],[one,X.sc(p3,-1)]];if(inf[2])return [[one,X.sc(p1,-1)],[zero,X.sub(p2,p1)]];
 return [[X.sub(p2,p3),X.mul(X.sc(p1,-1),X.sub(p2,p3))],[X.sub(p2,p1),X.mul(X.sc(p3,-1),X.sub(p2,p1))]];}
function mobius(){const zp=MB.z.map(h=>[h.x,h.y]),wp=MB.w.map(h=>[h.x,h.y]);const S=toStd(zp,MB.zi),T=toStd(wp,MB.wi);const Ti=[[T[1][1],X.sc(T[0][1],-1)],[X.sc(T[1][0],-1),T[0][0]]];let M=mm(Ti,S);
 const det=X.sub(X.mul(M[0][0],M[1][1]),X.mul(M[0][1],M[1][0]));const nrm=Math.max(...M.flat().map(X.abs));if(!(nrm>0)||X.abs(det)<1e-9*nrm*nrm)return null;
 const k=X.abs(M[1][0])>1e-9*nrm?M[1][0]:M[1][1];M=M.map(r=>r.map(c=>X.div(c,k)));return M;}
function mobApply(M,z){return X.div(X.add(X.mul(M[0][0],z),M[0][1]),X.add(X.mul(M[1][0],z),M[1][1]));}
function csqrt(a){const r=X.abs(a),t=X.arg(a)/2;return [Math.sqrt(r)*Math.cos(t),Math.sqrt(r)*Math.sin(t)];}
function mobFixed(M){const [a,b]=M[0],[c,d]=M[1];if(X.abs(c)<1e-9){const den=X.sub(a,d);return X.abs(den)<1e-9?['every point (identity)']:[X.div(b,den),'∞'];}
 const B=X.sub(d,a),disc=X.add(X.mul(B,B),X.sc(X.mul(c,b),4)),s=csqrt(disc);return [X.div(X.add(X.sc(B,-1),s),X.sc(c,2)),X.div(X.sub(X.sc(B,-1),s),X.sc(c,2))];}
const pc=z=>{const s=cf(z);return /[+−] /.test(s.slice(1))?'('+s+')':s;};
function mobStr(M){const [a,b]=M[0],[c,d]=M[1];const term=(k,v)=>{if(X.abs(k)<1e-9)return '';const s=cf(k);return (s==='1'?'':s==='−1'?'−':pc(k))+v;};
 const lin=(k,m)=>{const A=term(k,'z'),B=X.abs(m)<1e-9?'':cf(m),two=B&&/[+−] /.test(B.slice(1));if(!A)return B||'0';if(!B)return A;if(two)return A+' + ('+B+')';return A+(B[0]==='−'?' − '+B.slice(1):' + '+B);};
 const top=lin(a,b),bot=lin(c,d),par=s=>/\s[+−]\s/.test(s)?'('+s+')':s;return bot==='1'?'w = '+top:'w = '+par(top)+' / '+par(bot);}
function mobPreset(k){const P=[
 {z:[[0,0],[1,0],[0,0]],zi:[false,false,true],w:[[-5,0],[-1,0],[3,0]],wi:[false,false,false]},
 {z:[[0,0],[0,1],[0,0]],zi:[true,false,false],w:[[0,0],[0,1],[0,0]],wi:[false,false,true]},
 {z:[[0,1],[0,0],[0,0]],zi:[false,false,true],w:[[0,0],[-1,0],[1,0]],wi:[false,false,false]},
 {z:[[0,0],[1,0],[0,2]],zi:[false,false,false],w:[[-2,0],[-1,0],[2,1]],wi:[false,false,false]}][k];
 P.z.forEach((p,i)=>{MB.z[i].x=p[0];MB.z[i].y=p[1];});P.w.forEach((p,i)=>{MB.w[i].x=p[0];MB.w[i].y=p[1];});MB.zi=P.zi.slice();MB.wi=P.wi.slice();MB.z.forEach((h,i)=>h.fixed=MB.zi[i]);MB.w.forEach((h,i)=>h.fixed=MB.wi[i]);labPanel();}
/* panel */
function labPanel(){const el=$('#lab-panel');$$('#lab-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===LAB.t));
 if(LAB.t==='limit'){el.innerHTML=`<h3>Limit explorer: does lim<sub>z→0</sub> f(z) exist?</h3><p class="tip">A point slides into 0 along the chosen path. Right: the value of f along the way. Change m and the path family. Different answers on different paths mean no limit.</p>
  <div class="ctl"><label>Function f(z) <select id="lm-f">${LIMF.map((o,i)=>`<option value="${i}">${o.l}</option>`).join('')}</select></label><label>Path <select id="lm-p">${Object.entries(PATHS).map(([k,v])=>`<option value="${k}">${v.l}</option>`).join('')}</select></label><label>m = <b id="lm-mv"></b><input type="range" id="lm-m" min="-3" max="3" step="0.25"></label></div><div class="read" id="lm-read"></div><div id="lm-table" class="scroll"></div>`;
  $('#lm-f').value=LM.f;$('#lm-p').value=LM.path;$('#lm-m').value=LM.m;$('#lm-f').onchange=e=>{LM.f=+e.target.value;limText();};$('#lm-p').onchange=e=>{LM.path=e.target.value;limText();};$('#lm-m').oninput=e=>{LM.m=+e.target.value;limText();};limText();}
 if(LAB.t==='cr'){el.innerHTML=`<h3>Cauchy–Riemann checker</h3><p class="tip">Pick f and drag the point. Partial derivatives are computed numerically. Left: where CR fail (bright) or hold (black). Right: the image of the grid and of a small square at the point.</p>
  <div class="ctl"><label>f(z) <select id="cr-f">${CRF.map((o,i)=>`<option value="${i}">${o.l}</option>`).join('')}</select></label></div><div id="cr-uv"></div><div class="read" id="cr-read"></div>`;
  $('#cr-f').value=CRS.f;$('#cr-f').onchange=e=>{CRS.f=+e.target.value;crText();};crText();}
 if(LAB.t==='harm'){el.innerHTML=`<h3>Harmonic functions and the Milne-Thomson method</h3><p class="tip">Choose a function from the notes, or type your own u(x, y) and test it. Left: level curves of u (blue) and of the conjugate v (green).</p>
  <div class="ctl"><label>Function from the notes <select id="hm-p">${HP.map((o,i)=>`<option value="${i}">${o.l}</option>`).join('')}<option value="-1">Your own u(x, y)…</option></select></label></div>
  <div class="row" id="hm-own" style="display:none"><input type="text" id="hm-in" placeholder="e.g. x^3 - 3x y^2" style="flex:1" spellcheck="false" autocomplete="off"><button class="primary" id="hm-test">Test</button></div><p class="tip" id="hm-tip" style="display:none">Use x^2, sin(x), cosh(y), exp(x), ln(x^2+y^2), sqrt( ). Put brackets round function arguments with more than one symbol.</p><div id="hm-out"></div>`;
  $('#hm-p').value=HM.custom!==''&&HM.p<0?-1:HM.p;$('#hm-p').onchange=e=>{HM.p=+e.target.value;harmText();};$('#hm-test').onclick=harmCustom;$('#hm-in').onkeydown=e=>{if(e.key==='Enter')harmCustom();};$('#hm-in').value=HM.custom;harmText();}
 if(LAB.t==='mob'){el.innerHTML=`<h3>Bilinear transformation builder</h3><p class="tip">Drag z₁, z₂, z₃ (yellow, left) and their targets w₁, w₂, w₃ (pink, right). The unique bilinear map is solved from [w, w₁, w₂, w₃] = [z, z₁, z₂, z₃]. Presets include points at ∞.</p>
  <div class="row"><button data-mp="0">0, 1, ∞ → −5, −1, 3</button><button data-mp="1">∞, i, 0 → 0, i, ∞</button><button data-mp="2">i, 0, ∞ → 0, −1, 1</button><button data-mp="3">Free points</button></div><div id="mb-out"></div>`;
  el.querySelectorAll('[data-mp]').forEach(b=>b.onclick=()=>mobPreset(+b.dataset.mp));mobText();}}
function pathLabel(){const m=LM.m;return LM.path==='line'?'y = '+mstr(m,'x'):LM.path==='par'?'y = '+mstr(m,'x²'):'x = '+mstr(m,'y²');}
function limText(){const o=LIMF[LM.f],t=limTable(),v=limAlong(LM.path,LM.m);$('#lm-mv').textContent=n(LM.m);
 $('#lm-read').innerHTML=R('Path',pathLabel())+R('Limit along this path ≈',cf(v,4))+R('Verdict',t.okAll?'<span class="ok">all 15 test paths agree: '+cf(t.ref,4)+'</span>':'<span class="bad">paths disagree: the limit does not exist</span>');
 $('#lm-table').innerHTML='<table><tr><th>Path</th>'+t.ms.map(m=>`<th>m = ${n(m)}</th>`).join('')+'</tr>'+t.rows.map(r=>`<tr><td>${r[0]}</td>${r[1].map(v=>`<td>${fin(v)?cf(v,3):'—'}</td>`).join('')}</tr>`).join('')+'</table>'+(t.okAll?'<p class="tip">Agreement on many paths is evidence, not proof. Here a direct estimate also works.</p>':'');}
function crText(){const F=CRF[CRS.f];$('#cr-uv').innerHTML=`<div class="f">u = ${F.u}, &nbsp; v = ${F.v}</div><p class="tip">CR hold: ${F.w}${F.d?'. f′(z) = '+F.d:''}</p>`;CRS.rk='';}
function harmText(){const own=HM.p<0;$('#hm-own').style.display=own?'':'none';$('#hm-tip').style.display=own?'':'none';
 if(own){$('#hm-out').innerHTML=HM.msg;return;}const P=HP[HM.p];
 $('#hm-out').innerHTML=`<p class="tip">Method (${P.mode==='u'?'real part given: f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0)':'imaginary part given: f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0)'}):</p><ol class="steps">${P.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;}
function harmCustom(){HM.custom=$('#hm-in').value;const p=tryParse(HM.custom);if(p.err){HM.cf=null;HM.cv=null;HM.msg=`<p class="bad">The expression ${esc(p.err)}.</p>`;harmText();return;}
 const r=harmTest(p.f);HM.cf=p.f;HM.key='own'+HM.custom;
 HM.msg=`<table><tr><th>Point</th><th>uₓₓ + u<sub>yy</sub></th></tr>${r.pts.map((q,i)=>`<tr><td>(${q[0]}, ${q[1]})</td><td>${n(r.vals[i],4)}</td></tr>`).join('')}</table>`+(r.ok?'<p class="ok">Harmonic (to numerical accuracy). The green curves show a harmonic conjugate v, found numerically by integrating the CR equations: v = ∫ −u<sub>y</sub> dx + ∫ uₓ dy.</p>':'<p class="bad">Not harmonic: the Laplacian is not zero, so this u is not the real part of any analytic function.</p>');
 HM.cv=r.ok?conjNum(p.f):null;harmText();}
function mobText(){const M=mobius(),el=$('#mb-out');if(!el)return;if(!M){el.innerHTML='<p class="bad">Two of the points coincide: no bilinear map. Move them apart.</p>';return;}
 const fx=mobFixed(M),zs=MB.z.map((h,i)=>MB.zi[i]?'∞':cf(h.x,h.y)),ws=MB.w.map((h,i)=>MB.wi[i]?'∞':cf(h.x,h.y));
 el.innerHTML=`<div class="f">${mobStr(M)}</div><div class="read">${[0,1,2].map(i=>R('z'+'₁₂₃'[i]+' = '+zs[i]+' →','w'+'₁₂₃'[i]+' = '+ws[i])).join('')}${R('Fixed points',fx.map(p=>typeof p==='string'?p:cf(p)).join(',  '))}</div><p class="tip">Check: a bilinear map has at most two fixed points unless it is the identity. Fixed points solve cz² + (d − a)z − b = 0.</p>`;}
const figLab=new Fig('#f-lab canvas',(g,t)=>{
 if(LAB.t==='limit'){const o=LIMF[LM.f],P=PATHS[LM.path].p,s=reduce?.3:1.3*(1-((t/5)%1))+.004;g.dual(1.6,[0,0],1.7,[.85,0]);
  g.use(0);g.clip();g.grid();const pts=[];for(let i=-300;i<=300;i++)pts.push(P(i/200,LM.m));g.path(pts,'rgba(88,196,221,.5)',2);const q=P(s,LM.m);g.dot(q[0],q[1],C.z,6.5);g.ring(0,0,C.p,5);g.title('Path '+pathLabel());g.unclip();
  g.use(1);g.clip();g.grid();const re=[],im=[];for(let i=1;i<=300;i++){const ss=1.6*i/300,v=o.f(...P(ss,LM.m));re.push([ss,v[0]]);im.push([ss,v[1]]);}g.path(re,C.z,2.2);if(im.some(p=>Math.abs(p[1])>1e-9))g.path(im,C.p,2.2);
  const v=o.f(...q),L=limAlong(LM.path,LM.m);g.dot(s,v[0],C.z,6);if(Math.abs(v[1])>1e-9)g.dot(s,v[1],C.p,6);g.seg(-1,L[0],3,L[0],'rgba(255,216,77,.5)',1.2,[6,5]);
  g.title('f along the path: Re f (yellow), Im f (pink); across: distance moved');g.unclip();}
 if(LAB.t==='cr'){const F=CRF[CRS.f],p=CRS.p;g.dual(2.6,[0,0],F.l==='z³'?5:F.l==='1/z'?2.5:3.4);
  g.use(0);g.clip();g.heat('cr'+CRS.f,(x,y)=>{const d=partials(F,x,y),r=Math.abs(d.ux-d.vy)+Math.abs(d.uy+d.vx),k=isFinite(r)?clamp(r/3):1;return [11+241*k,11+87*k,12+73*k];});g.grid({faint:true});{const cs=[[0,0],[.25,0],[.25,.25],[0,.25]];[[0,1,C.z],[1,2,C.b],[2,3,C.z],[3,0,C.g]].forEach(([i,j,c])=>g.seg(p.x+cs[i][0],p.y+cs[i][1],p.x+cs[j][0],p.y+cs[j][1],c,3));}g.handle(p);g.zlab('z',p.x,p.y,C.z,false);g.title('Square at z, side 0.25 (bright = CR fail)');g.unclip();
  g.use(1);g.clip();g.grid({faint:true});const G=gridLines(-2,2,-2,2,.5,140,.25);curves(g,G.V,F.f,1,'rgba(88,196,221,.35)',1.1);curves(g,G.H,F.f,1,'rgba(131,193,103,.35)',1.1);
  const sq=[[0,0],[.3,0],[.3,.3],[0,.3]].map(d=>{const pts=[];return d;}),corner=[[0,0],[.25,0],[.25,.25],[0,.25]];const edge=(a,b)=>linePts(p.x+a[0],p.y+a[1],p.x+b[0],p.y+b[1],30).map(F.f);
  [[0,1,C.z],[1,2,C.b],[2,3,C.z],[3,0,C.g]].forEach(([i,j,c])=>g.path(edge(corner[i],corner[j]),c,3));g.title('Where that square goes under f(z) = '+F.l);g.unclip();
  const d=partials(F,p.x,p.y),ok1=Math.abs(d.ux-d.vy)<1e-4*Math.max(1,Math.abs(d.ux)),ok2=Math.abs(d.uy+d.vx)<1e-4*Math.max(1,Math.abs(d.uy)),key=[CRS.f,p.x,p.y].join();
  if(key!==CRS.rk){CRS.rk=key;const tick=b=>b?'<span class="ok">✓ equal</span>':'<span class="bad">✗ not equal</span>';
   $('#cr-read').innerHTML=R('Point z',cf(p.x,p.y))+R('uₓ and v<sub>y</sub>',n(d.ux,3)+' and '+n(d.vy,3)+'  '+tick(ok1))+R('u<sub>y</sub> and −vₓ',n(d.uy,3)+' and '+n(-d.vx,3)+'  '+tick(ok2))+R('f′(z) = uₓ + i vₓ',ok1&&ok2?cf(d.ux,d.vx,3):'<span class="bad">does not exist here</span>');}}
 if(LAB.t==='harm'){const own=HM.p<0,P=own?null:HP[HM.p];g.dual(3,[0,0],own||!P.f?3:P.l.includes('e^(')?3:4);const L=[-6,-4,-3,-2,-1,-.5,0,.5,1,2,3,4,6];
  g.use(0);g.clip();g.grid({faint:true});
  if(own){if(HM.cf){g.contour('hu'+HM.key,HM.cf,L,C.b,1.5);if(HM.cv)g.contour('hv'+HM.key,HM.cv,L,C.g,1.5);}g.title(HM.cf?'u (blue)'+(HM.cv?' and numerical conjugate v (green)':''):'Type u(x, y) and press Test');}
  else{g.contour('hpu'+HM.p,P.U,L,C.b,1.5);if(P.V)g.contour('hpv'+HM.p,P.V,P.l.includes('ln')?[-3,-2,-1,0,1,2,3]:L,C.g,1.5);g.title(P.V?'u (blue) and v (green): they cross at right angles':'u = x² + y²: level circles; no conjugate exists');}g.unclip();
  g.use(1);g.clip();g.grid();
  if(!own&&P.f){const G=gridLines(-2,2,-2,2,.5,140,.25);curves(g,G.V,P.f,1,'rgba(88,196,221,.55)',1.2);curves(g,G.H,P.f,1,'rgba(131,193,103,.5)',1.2);g.title('Image of the grid under the analytic f found');}
  else{const U=own?HM.cf:P.U;if(U){g.heat('lap'+(own?HM.key:HM.p),(x,y)=>{const l=laplace(U,x,y),k=isFinite(l)?clamp(Math.abs(l)/4):1;return [11+241*k,11+87*k,12+73*k];});g.grid({faint:true});}g.title('Laplacian ∂²u/∂x² + ∂²u/∂y²: black = 0 (harmonic)');}g.unclip();}
 if(LAB.t==='mob'){const M=mobius();g.dual(3.2,[0,0],3.2);const G=gridLines(-3,3,-3,3,.5,200,.25);
  g.use(0);g.clip();g.grid();G.V.forEach(p=>g.path(p,'rgba(88,196,221,.45)',1.1));G.H.forEach(p=>g.path(p,'rgba(131,193,103,.4)',1.1));
  MB.z.forEach((h,i)=>{if(MB.zi[i]){g.plab('z'+'₁₂₃'[i]+' = ∞',g.V.x0+12,g.V.y0+34+22*i,C.z,{size:17});}else{g.handle(h);g.lab('z'+'₁₂₃'[i],h.x,h.y,C.z,{dx:12,dy:-14,size:18});}});g.title('z-plane');g.unclip();
  g.use(1);g.clip();g.grid();if(M){G.V.forEach(p=>g.path(p.map(z=>mobApply(M,z)),'rgba(88,196,221,.45)',1.1));G.H.forEach(p=>g.path(p.map(z=>mobApply(M,z)),'rgba(131,193,103,.4)',1.1));
   mobFixed(M).forEach(p=>{if(typeof p!=='string'){g.ring(p[0],p[1],C.g,8);}});}
  MB.w.forEach((h,i)=>{if(MB.wi[i]){g.plab('w'+'₁₂₃'[i]+' = ∞',g.V.x0+12,g.V.y0+34+22*i,C.p,{size:17});}else{g.handle(h);g.lab('w'+'₁₂₃'[i],h.x,h.y,C.p,{dx:12,dy:-14,size:18});}});g.title(M?'w-plane (green rings: fixed points)':'w-plane');g.unclip();
  const key=JSON.stringify([MB.z,MB.w,MB.zi,MB.wi]);if(key!==MB.rk){MB.rk=key;mobText();}}
},{hs:()=>LAB.t==='cr'?[CRS.p]:LAB.t==='mob'?[...MB.z,...MB.w]:[]});
function labTab(t){LAB.t=t;labPanel();}
function labReset(){Object.assign(LM,{f:0,path:'line',m:1});CRS.f=0;CRS.p.x=1;CRS.p.y=.5;Object.assign(HM,{p:0,custom:'',cf:null,cv:null,msg:''});mobPreset(3);LAB.t='limit';labPanel();}

/* ---------- Formula explorer ---------- */
const FX=[
 {l:'z² + 3z + 2',u:'x² − y² + 3x + 2',v:'2xy + 3y',f:z=>X.add(X.add(X.sq(z),X.sc(z,3)),[2,0]),d:'2z + 3',df:z=>X.add(X.sc(z,2),[3,0])},
 {l:'5z + 3',u:'5x + 3',v:'5y',f:z=>X.add(X.sc(z,5),[3,0]),d:'5',df:()=>[5,0]},
 {l:'1/(1 + z)',u:'(1 + x) / ((1 + x)² + y²)',v:'−y / ((1 + x)² + y²)',f:z=>X.inv([1+z[0],z[1]]),d:'−1/(1 + z)²',df:z=>X.sc(X.inv(X.sq([1+z[0],z[1]])),-1)},
 {l:'z²',u:'x² − y²',v:'2xy',f:X.sq,d:'2z',df:z=>X.sc(z,2)},
 {l:'z³',u:'x³ − 3xy²',v:'3x²y − y³',f:z=>X.mul(z,X.sq(z)),d:'3z²',df:z=>X.sc(X.sq(z),3)},
 {l:'eᶻ',u:'eˣ cos y',v:'eˣ sin y',f:X.exp,d:'eᶻ',df:X.exp},
 {l:'sin z',u:'sin x cosh y',v:'cos x sinh y',f:X.sin,d:'cos z',df:X.cos},
 {l:'cos z',u:'cos x cosh y',v:'−sin x sinh y',f:X.cos,d:'−sin z',df:z=>X.sc(X.sin(z),-1)},
 {l:'1/z',u:'x / (x² + y²)',v:'−y / (x² + y²)',f:X.inv,d:'−1/z²',df:z=>X.sc(X.inv(X.sq(z)),-1)},
 {l:'log z (principal)',u:'½ ln(x² + y²)',v:'Arg z',f:X.log,d:'1/z (z not on the negative real axis)',df:X.inv},
 {l:'(3z − 5)/(z + 1)',u:'(3x² + 3y² − 2x − 5) / ((x + 1)² + y²)',v:'8y / ((x + 1)² + y²)',f:z=>X.div([3*z[0]-5,3*z[1]],[z[0]+1,z[1]]),d:'8/(z + 1)²',df:z=>X.div([8,0],X.sq([z[0]+1,z[1]]))},
 {l:'z̄',u:'x',v:'−y',f:X.conj,d:null},
 {l:'|z|²',u:'x² + y²',v:'0',f:z=>[z[0]*z[0]+z[1]*z[1],0],d:null}
];
const FXS={f:0,x:0,y:1};
function fxRender(){const F=FX[FXS.f],x=FXS.x,y=FXS.y,z=[x,y],w=F.f(z),ok=fin(w),out=$('#fx-out');
 const d=F.df?F.df(z):null;let h=`<ol class="steps"><li>z = ${cf(x,y)}: &nbsp;x = ${n(x)}, &nbsp;y = ${n(y)}</li><li>u = ${F.u} = <b class="hl">${ok?frac(w[0]):'undefined'}</b></li><li>v = ${F.v} = <b class="hl">${ok?frac(w[1]):'undefined'}</b></li>`;
 if(ok){h+=`<li>f(z) = u + iv = <b class="hl">${cfrac(w[0],w[1])}</b></li><li>|f(z)| = ${n(X.abs(w),3)}, &nbsp;Arg f(z) = ${X.abs(w)?deg(X.arg(w)):'undefined'}</li>`;}
 else h+='<li class="bad">f is not defined at this point.</li>';
 if(F.d){h+=d&&fin(d)?`<li>f′(z) = ${F.d} = ${cf(d,3)}: near z, f stretches by ${n(X.abs(d),3)} and turns by ${X.abs(d)>1e-9?deg(X.arg(d)):'— (critical point)'}</li>`:'<li>f′(z) is not defined here.</li>';}
 else h+='<li class="bad">Not analytic: the Cauchy–Riemann equations fail, so there is no f′(z) to report.</li>';
 out.innerHTML=h+'</ol>';}
const figFX=new Fig('#f-fx canvas',g=>{const F=FX[FXS.f],z=[FXS.x,FXS.y],w=F.f(z);const r=Math.max(2.5,Math.min(9,Math.max(Math.abs(z[0]),Math.abs(z[1]),fin(w)?Math.max(Math.abs(w[0]),Math.abs(w[1])):0)+1));g.single(r);g.grid();
 g.dot(z[0],z[1],C.z,6.5);g.zlab('z',z[0],z[1],C.z,true);if(fin(w)){g.arrow(z[0],z[1],w[0],w[1],'rgba(252,98,85,.6)',2);g.dot(w[0],w[1],C.p,6.5);g.zlab('f(z) = '+cfrac(w[0],w[1]),w[0],w[1],C.p,w[1]>=z[1]);}
 g.title('f(z) = '+F.l);});
function fxInit(){const s=$('#fx-f');s.innerHTML=FX.map((o,i)=>`<option value="${i}">${o.l}</option>`).join('');s.value=FXS.f;s.onchange=()=>{FXS.f=+s.value;fxRender();};
 ['x','y'].forEach(k=>{const e=$('#fx-'+k);e.value=FXS[k];e.oninput=()=>{const v=parseFloat(e.value);if(isFinite(v)){FXS[k]=clamp(v,-50,50);fxRender();}};});fxRender();}
function fxSet(f,x,y){FXS.f=f;FXS.x=x;FXS.y=y;$('#fx-f').value=f;$('#fx-x').value=x;$('#fx-y').value=y;fxRender();$('#f-fx').scrollIntoView({behavior:'smooth',block:'center'});}

/* ---------- Solved examples ---------- */
const EX=[
 {t:'Real part, imaginary part and value at a point',lv:'easy',q:'Find u, v for f(z) = z² + 3z + 2 and evaluate f at z = i.',
  s:['f = (x + iy)² + 3(x + iy) + 2 = x² + 2ixy − y² + 3x + 3iy + 2','u = x² − y² + 3x + 2, &nbsp; v = 2xy + 3y','At z = i: x = 0, y = 1, so u = 0 − 1 + 0 + 2 = 1 and v = 0 + 3 = 3','f(i) = 1 + 3i. Check directly: i² + 3i + 2 = −1 + 3i + 2 = 1 + 3i ✓'],see:()=>{fxSet(0,0,1);}},
 {t:'A quotient at a point',lv:'easy',q:'Find u, v for f(z) = 1/(1 + z) and evaluate f at z = 1 − i.',
  s:['f = 1/((1 + x) + iy). Multiply top and bottom by the conjugate (1 + x) − iy','f = [(1 + x) − iy] / [(1 + x)² + y²]','u = (1 + x)/((1 + x)² + y²), &nbsp; v = −y/((1 + x)² + y²)','At x = 1, y = −1: (1 + x)² + y² = 4 + 1 = 5, so u = 2/5, v = 1/5','f(1 − i) = 2/5 + i/5 = (2 + i)/5'],see:()=>{fxSet(2,1,-1);}},
 {t:'A limit that fools straight lines',lv:'intermediate',q:'Show that lim (z → 0) x²y/(x⁴ + y²) does not exist, although it is 0 along every straight line.',
  s:['Along y = mx: f = mx³/(x⁴ + m²x²) = mx/(x² + m²) → 0. Along x = 0, f = 0.','Along the parabola y = mx²: f = mx⁴/(x⁴ + m²x⁴) = m/(1 + m²)','This depends on m: m = 1 gives ½, m = 2 gives 2/5','Different paths give different values, so the limit does not exist'],see:()=>{go('lab');labTab('limit');LM.f=0;LM.path='par';LM.m=1;labPanel();}},
 {t:'Continuity fails at the origin',lv:'intermediate',q:'Show that f(z) = Re(z)/z for z ≠ 0, f(0) = 0, is not continuous at z = 0.',
  s:['f = x/(x + iy)','Along y = mx: f = x/(x + imx) = 1/(1 + im)','The value depends on m, so lim (z → 0) f(z) does not exist','A function without a limit at 0 cannot be continuous there'],see:()=>{go('lab');labTab('limit');LM.f=2;LM.path='line';LM.m=1;labPanel();}},
 {t:'sin z is analytic everywhere',lv:'intermediate',q:'Show that f(z) = sin z is analytic everywhere and find f′(z).',
  s:['sin(x + iy) = sin x cos(iy) + cos x sin(iy) = sin x cosh y + i cos x sinh y','u = sin x cosh y, &nbsp; v = cos x sinh y','uₓ = cos x cosh y = v<sub>y</sub>; &nbsp; u<sub>y</sub> = sin x sinh y and vₓ = −sin x sinh y, so u<sub>y</sub> = −vₓ','The partial derivatives are continuous and satisfy CR everywhere, so sin z is analytic (entire)','f′(z) = uₓ + i vₓ = cos x cosh y − i sin x sinh y = cos z'],see:()=>{go('lab');labTab('cr');CRS.f=3;labPanel();}},
 {t:'Milne-Thomson from the real part',lv:'challenging',q:'Show u = x² − y² − 2xy − 2x + 3y is harmonic and find its harmonic conjugate.',
  s:['uₓ = 2x − 2y − 2, uₓₓ = 2; &nbsp; u<sub>y</sub> = −2y − 2x + 3, u<sub>yy</sub> = −2. Sum 0: harmonic','f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = (2z − 2) − i(−2z + 3) = (2 + 2i)z − (2 + 3i)','Integrate: f(z) = (1 + i)z² − (2 + 3i)z + c','v = Im f = x² − y² + 2xy − 3x − 2y + constant'],see:()=>{go('lab');labTab('harm');HM.p=1;labPanel();}},
 {t:'Find a, then the conjugate',lv:'challenging',q:'Find a so that u = e^(−πx) cos ay is harmonic, and find a harmonic conjugate.',
  s:['uₓₓ = π²e^(−πx) cos ay, &nbsp; u<sub>yy</sub> = −a²e^(−πx) cos ay','Harmonic: (π² − a²)e^(−πx) cos ay = 0, so a = ±π. Take a = π','f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = −πe^(−πz) − i·0','f(z) = e^(−πz) + c = e^(−πx)(cos πy − i sin πy) + c','v = −e^(−πx) sin πy + constant'],see:()=>{go('lab');labTab('harm');HM.p=4;labPanel();}},
 {t:'A circle through 0 under inversion',lv:'intermediate',q:'Find the image of |z − 2i| = 2 under w = 1/z.',
  s:['z = 1/w gives x = u/(u² + v²), &nbsp; y = −v/(u² + v²)','|z − 2i| = 2 means x² + (y − 2)² = 4, that is x² + y² − 4y = 0','Since x² + y² = 1/(u² + v²): 1/(u² + v²) + 4v/(u² + v²) = 0, so 1 + 4v = 0','The image is the straight line v = −¼. (The circle passes through 0, which goes to ∞.)','(In the notes, the line √(x² + (y − 2)²) = 4 should read = 2; the next line is right.)'],see:()=>{go('visual');studioPreset({f:'inv',s:'circle',a:[0,2],p1:2});}},
 {t:'A strip becomes a ring',lv:'challenging',q:'Find the image of the strip −1 ≤ x ≤ 1 under w = eᶻ.',
  s:['w = eˣ(cos y + i sin y), so |w| = eˣ and arg w = y','x ≤ 1 gives |w| ≤ e; &nbsp; x ≥ −1 gives |w| ≥ e⁻¹','As y runs through any interval of length 2π, arg w covers every direction','Image: the ring e⁻¹ ≤ |w| ≤ e'],see:()=>{go('visual');studioPreset({f:'exp',s:'strip',p1:-1,p2:1});}},
 {t:'The bilinear map through three points',lv:'challenging',q:'Find the bilinear transformation mapping z = 0, 1, ∞ to w = −5, −1, 3, and its fixed points.',
  s:['Use [w, w₁, w₂, w₃] = [z, z₁, z₂, z₃] with [a, b, c, d] = (a − c)(b − d)/((a − d)(b − c)), dropping factors with ∞','z side: (z₁ − z₃)(z₂ − z)/((z₁ − z)(z₂ − z₃)) → (z₂ − z)/(z₁ − z) = (1 − z)/(−z)','w side: (−5 − 3)(−1 − w)/((−5 − w)(−1 − 3)) = 2(1 + w)/(5 + w)','2(1 + w)/(5 + w) = (z − 1)/z gives 2z + 2zw = 5z + zw − 5 − w, so w(z + 1) = 3z − 5','w = (3z − 5)/(z + 1). Check: 0 → −5, 1 → −1, ∞ → 3 ✓','Fixed points: z(z + 1) = 3z − 5, so z² − 2z + 5 = 0 and z = 1 ± 2i'],see:()=>{go('lab');labTab('mob');mobPreset(0);}}
];
function exRender(){$('#ex-list').innerHTML=EX.map((e,i)=>`<div class="card" id="ex${i}"><div class="q meta" style="margin:0 0 6px"><span class="tag ${e.lv}">${e.lv}</span></div><h3>${i+1}. ${e.t}</h3><p>${e.q}</p>
 <ol class="steps">${e.s.map(s=>`<li class="hide">${s}</li>`).join('')}</ol>
 <div class="row"><button data-ex="${i}" data-a="next">Next step</button><button data-ex="${i}" data-a="all">Show solution</button><button data-ex="${i}" data-a="see">See it</button></div></div>`).join('');}
function exAct(i,a){const card=$('#ex'+i),lis=[...card.querySelectorAll('.steps li')],btn=card.querySelector('[data-a=all]');
 if(a==='next'){const h=lis.find(l=>l.classList.contains('hide'));if(h)h.classList.remove('hide');}
 if(a==='all'){const anyHidden=lis.some(l=>l.classList.contains('hide'));lis.forEach(l=>l.classList.toggle('hide',!anyHidden));}
 if(a==='see')EX[i].see();
 btn.textContent=lis.some(l=>l.classList.contains('hide'))?'Show solution':'Hide solution';}
function exShowAll(on){EX.forEach((e,i)=>{const card=$('#ex'+i);card.querySelectorAll('.steps li').forEach(l=>l.classList.toggle('hide',!on));card.querySelector('[data-a=all]').textContent=on?'Hide solution':'Show solution';});}

/* ---------- Real-life applications ---------- */
const AP={ac:{R:100,L:.2,C:10,f:50,V:230},fl:{U:1,a:1,p:{x:1.6,y:1.2,c:C.z}},ht:{T1:100,T2:20,p:{x:1,y:1.5,c:C.z}},jk:{s:.1,k:.1},sm:{R:75,X:25}};
const APPS=[
 {id:'ac',t:'AC circuits: impedance as a complex number',tag:'Complex numbers, modulus and polar form',
  prob:'A series circuit has a resistor R, an inductor L and a capacitor C on the 230 V, 50 Hz mains. How large is the current, and is it ahead of or behind the voltage?',
  math:'An alternating quantity is a rotating complex number. Resistance stays real, while the inductor and capacitor add an imaginary part. The modulus gives the size; the argument gives the phase.',
  model:'Z = R + i(X<sub>L</sub> − X<sub>C</sub>), &nbsp; X<sub>L</sub> = ωL, &nbsp; X<sub>C</sub> = 1/(ωC), &nbsp; ω = 2πf; &nbsp; |I| = V/|Z|, &nbsp; φ = Arg Z',
  sl:[['R','R (Ω)',10,300,5],['L','L (H)',0,1,.01],['C','C (µF)',1,100,1],['f','f (Hz)',10,250,5]],
  assume:'Ideal components, sinusoidal supply, V is the rms voltage. Example values are typical classroom ones, not measurements.'},
 {id:'fl',t:'Air or water flowing past a cylinder',tag:'Analytic functions, harmonic functions, critical points',
  prob:'Wind blows steadily past a long round pole (or water past a pipe pier). Where is the flow fastest, and where does it stop?',
  math:'For ideal two-dimensional flow, the velocity comes from an analytic complex potential Φ(z) = φ + iψ. Its imaginary part ψ is harmonic, and its level curves are the streamlines. The velocity is the conjugate of Φ′(z).',
  model:'Φ(z) = U(z + a²/z), &nbsp; ψ = U(y − a²y/(x² + y²)), &nbsp; velocity = conj Φ′(z), &nbsp; Φ′(z) = U(1 − a²/z²)',
  sl:[['U','U, wind speed far away (m/s)',.5,3,.1],['a','a, pole radius (m)',.5,1.5,.05]],
  assume:'Inviscid, incompressible, irrotational flow; no wake. Real flows separate behind the cylinder, so the rear half is idealised. Drag the yellow probe.'},
 {id:'ht',t:'Steady temperature in a plate',tag:'Harmonic functions, Arg z',
  prob:'A large flat plate has its straight edge split at a point: one half is held at T₁, the other at T₂ (for example, a heater and a cooled clamp). What is the temperature inside once things settle?',
  math:'Steady temperature with no heat sources satisfies Laplace\'s equation, so T must be harmonic. Arg z = Im(log z) is harmonic and constant on rays, which matches the boundary.',
  model:'T(x, y) = T₁ + (T₂ − T₁) θ/π, &nbsp; θ = Arg z ∈ [0, π] &nbsp; (upper half plane; T₁ on x &gt; 0, T₂ on x &lt; 0)',
  sl:[['T1','T₁ on the right edge (°C)',0,100,1],['T2','T₂ on the left edge (°C)',0,100,1]],
  assume:'Uniform conductivity, steady state, no internal heat sources, the plate treated as the whole upper half plane. Drag the probe.'},
 {id:'jk',t:'Aircraft wings from a circle: the Joukowski map',tag:'Conformal mapping, critical points',
  prob:'Early aerodynamics needed wing sections whose airflow could be calculated exactly. How can a circle, whose flow we know, become a wing profile?',
  math:'w = z + 1/z (twice the map ½(z + 1/z) in the notes) is conformal except at its critical points z = ±1. A circle through z = 1 that encloses −1 maps to a closed airfoil, and the critical point folds the circle into a sharp trailing edge.',
  model:'w = z + 1/z, &nbsp; circle centre (−s, k), radius √((1 + s)² + k²), so it passes through z = 1',
  sl:[['s','s, thickness control',0,.3,.01],['k','k, camber control',0,.3,.01]],
  assume:'A classical idealised profile (Joukowski, 1910); real wing design uses more general shapes, but the idea of mapping a known flow is the same.'},
 {id:'sm',t:'Matching an antenna: the Smith chart',tag:'Bilinear transformations',
  prob:'A transmitter with a 50 Ω cable feeds an antenna of impedance Z = R + iX. How much signal is reflected back?',
  math:'The reflection coefficient is a bilinear transformation of the impedance. It maps the right half plane (R ≥ 0) onto the unit disc, and lines of constant R or X onto circles: that picture is the Smith chart used by every RF engineer.',
  model:'Γ = (Z − Z₀)/(Z + Z₀), &nbsp; Z₀ = 50 Ω; &nbsp; VSWR = (1 + |Γ|)/(1 − |Γ|); &nbsp; return loss = −20 log₁₀|Γ| dB',
  sl:[['R','R (Ω)',0,250,1],['X','X (Ω)',-200,200,1]],
  assume:'Lossless 50 Ω line, single frequency. The chart shows the images of the lines Re(Z/Z₀) = 0, 0.2, 0.5, 1, 2, 5 and Im(Z/Z₀) = ±0.2, ±0.5, ±1, ±2, ±5.'}
];
function apRead(id){const s=AP[id];
 if(id==='ac'){const w=2*PI*s.f,XL=w*s.L,XC=1/(w*s.C*1e-6),Xn=XL-XC,Z=[s.R,Xn],m=X.abs(Z),ph=X.arg(Z),I=s.V/m,f0=1/(2*PI*Math.sqrt(s.L*s.C*1e-6));
  return {html:R('X<sub>L</sub> = ωL',n(XL,1)+' Ω')+R('X<sub>C</sub> = 1/(ωC)',n(XC,1)+' Ω')+R('Z',cf(s.R,Xn,1)+' Ω')+R('|Z|',n(m,1)+' Ω')+R('φ = Arg Z',deg(ph))+R('|I| = V/|Z|',n(I,3)+' A')+R('Resonance f₀ = 1/(2π√(LC))',s.L>0?n(f0,1)+' Hz':'—'),
   mean:`The current is ${n(I,3)} A. ${Math.abs(ph)<.02?'Z is almost purely resistive: voltage and current are in step (resonance).':ph>0?`Z leans up (inductive), so the current lags the voltage by ${deg(ph)}.`:`Z leans down (capacitive), so the current leads the voltage by ${deg(-ph)}.`} At f₀ the imaginary part cancels, |Z| = R and the current is largest.`};}
 if(id==='fl'){const z=[s.p.x,s.p.y],d=X.mul([s.U,0],X.sub([1,0],X.div([s.a*s.a,0],X.sq(z)))),ins=X.abs(z)<s.a;
  return {html:R('Probe z',cf(z))+R('Velocity = conj Φ′(z)',ins?'inside the pole':cf(X.conj(d),3)+' m/s')+R('Speed |Φ′(z)|',ins?'—':n(X.abs(d),3)+' m/s')+R('Speed at the top, z = ia',n(2*s.U,2)+' m/s (= 2U)')+R('Stagnation points',`z = ±${n(s.a)} (Φ′ = 0)`),
   mean:`The air speeds up to twice the free-stream speed (${n(2*s.U,2)} m/s) over the top and bottom, and stops completely at the front and back, z = ±a: exactly the critical points of Φ. By Bernoulli the pressure is lowest where the speed is highest.`};}
 if(id==='ht'){const th=Math.atan2(Math.max(s.p.y,0),s.p.x),T=s.T1+(s.T2-s.T1)*th/PI;
  return {html:R('Probe z',cf(s.p.x,s.p.y))+R('θ = Arg z',deg(th))+R('T at the probe',n(T,1)+' °C')+R('Check: T₁ + (T₂ − T₁)θ/π',`${n(s.T1)} + (${n(s.T2-s.T1)})(${n(th/PI,3)})`),
   mean:`Isotherms are rays from the split point: the temperature depends only on direction, not distance. Halfway round (θ = 90°) it is exactly the average, ${n((s.T1+s.T2)/2,1)} °C. Mapping this half plane conformally onto another region carries the solution with it.`};}
 if(id==='jk'){const c=[-s.s,s.k],rho=Math.hypot(1+s.s,s.k),pts=circlePts(c[0],c[1],rho,720).map(z=>X.add(z,X.inv(z)));const us=pts.map(p=>p[0]),ch=Math.max(...us)-Math.min(...us);
  let th=0;for(let i=0;i<=60;i++){const u=Math.min(...us)+ch*i/60,ys=[];for(let j=0;j<pts.length-1;j++){const a=pts[j],b=pts[j+1];if((a[0]-u)*(b[0]-u)<=0&&a[0]!==b[0]){ys.push(a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]));}}if(ys.length>=2)th=Math.max(th,Math.max(...ys)-Math.min(...ys));}
  return {html:R('Circle centre',cf(c,2))+R('Radius',n(rho,3))+R('Chord (length of the section)',n(ch,3))+R('Maximum thickness',n(th,3)+' ('+n(100*th/ch,1)+'% of chord)')+R('Trailing edge',"w = 2, image of the critical point z = 1"),
   mean:`Raising s thickens the section; raising k curves it (camber), which lets it lift even at zero angle. The edge at w = 2 is sharp because z = 1 is a critical point, where w = z + 1/z doubles angles: the circle's straight-through 180° becomes a 360° fold.`};}
 if(id==='sm'){const Z=[s.R,s.X],G=X.div(X.sub(Z,[50,0]),X.add(Z,[50,0])),g=X.abs(G),vs=g<1?(1+g)/(1-g):Infinity,rl=-20*Math.log10(g);
  return {html:R('Z',cf(Z,1)+' Ω')+R('Γ = (Z − 50)/(Z + 50)',cf(G,3))+R('|Γ|',n(g,3))+R('Reflected power |Γ|²',n(100*g*g,1)+'%')+R('VSWR',isFinite(vs)?n(vs,2):'∞')+R('Return loss',isFinite(rl)?n(rl,1)+' dB':'∞ (perfect match)'),
   mean:`${n(100*g*g,1)}% of the power bounces back. A perfect match (Z = 50 Ω) puts Γ at the centre; pure reactances (R = 0) land on the rim, where everything is reflected. Engineers add matching components to move the point to the centre.`};}}
function apDraw(id){return (g,t)=>{const s=AP[id];
 if(id==='ac'){const w=2*PI*s.f,XL=w*s.L,XC=1/(w*s.C*1e-6),Xn=XL-XC,M=Math.max(s.R,Math.abs(Xn),40)*1.25;g.single(1.15,.45,0);const k=1/M;g.grid({ticks:false,faint:true});
  g.arrow(0,0,s.R*k,0,C.b,3.5);g.lab('R = '+n(s.R)+' Ω',s.R*k/2,0,C.b,{al:'center',dy:Xn>=0?18:-18,size:17});g.arrow(s.R*k,0,s.R*k,Xn*k,C.g,3.5);g.lab('X = '+n(Xn,1)+' Ω',s.R*k,Xn*k/2,C.g,{dx:10,size:17});
  g.arrow(0,0,s.R*k,Xn*k,C.z,4);g.arc(0,0,.18,0,Math.atan2(Xn,s.R),C.v,2.5);g.lab('φ',.28*Math.cos(Math.atan2(Xn,s.R)/2),.28*Math.sin(Math.atan2(Xn,s.R)/2),C.v,{al:'center',size:19});g.lab('Z',s.R*k/2,Xn*k/2,C.z,{dx:-14,dy:Xn>=0?-12:12,al:'right',size:20});g.title('Impedance in the complex plane');}
 if(id==='fl'){g.single(3);g.grid({faint:true,ticks:false});const L=[];for(let i=-10;i<=10;i++)L.push(i*.3*s.U);g.contour('fl'+s.U+'|'+s.a,(x,y)=>{const r2=x*x+y*y;return r2<s.a*s.a?NaN:s.U*(y-s.a*s.a*y/r2);},L,'rgba(88,196,221,.75)',1.4);
  g.circle(0,0,s.a,'rgba(236,236,236,.7)',2,null,'#202026');[[s.a,0],[-s.a,0]].forEach(p=>g.ring(p[0],p[1],C.p,6));g.dot(0,s.a,C.g,5);g.lab('2U',0,s.a,C.g,{dy:-14,al:'center',size:17});
  const z=[s.p.x,s.p.y];if(X.abs(z)>=s.a){const d=X.conj(X.mul([s.U,0],X.sub([1,0],X.div([s.a*s.a,0],X.sq(z))))),sc=.45/Math.max(.5,s.U);g.arrow(z[0],z[1],z[0]+d[0]*sc,z[1]+d[1]*sc,C.z,3);}g.handle(s.p);g.title('Streamlines ψ = constant (flow left to right)');}
 if(id==='ht'){g.single(2.4,0,1.6);g.clip();g.heat('ht'+s.T1+'|'+s.T2,(x,y)=>{if(y<0)return [11,11,12];const T=s.T1+(s.T2-s.T1)*Math.atan2(y,x)/PI,k=T/100;return [Math.round(30+222*k),Math.round(60+38*(1-Math.abs(2*k-1))),Math.round(200-130*k)];});g.unclip();
  g.grid({faint:true});for(let i=1;i<10;i++){const a=i*PI/10;g.seg(0,0,10*Math.cos(a),10*Math.sin(a),'rgba(255,255,255,.35)',1);}g.seg(0,0,10,0,C.p,5);g.seg(0,0,-10,0,C.b,5);
  g.lab('T₁ = '+n(s.T1)+' °C',1.6,0,'#fff',{dy:18,size:17});g.lab('T₂ = '+n(s.T2)+' °C',-1.6,0,'#fff',{dy:18,al:'right',size:17});g.handle(s.p);g.title('Temperature (colour) and isotherms (white rays)');}
 if(id==='jk'){const c=[-s.s,s.k],rho=Math.hypot(1+s.s,s.k),circ=circlePts(c[0],c[1],rho,720),img=circ.map(z=>X.add(z,X.inv(z)));g.dual(1.9,[0,0],2.6);
  g.use(0);g.clip();g.grid();g.circle(0,0,1,'rgba(236,236,236,.35)',1,[4,5]);g.path(circ,C.z,2.5);g.dot(c[0],c[1],C.z,4);[[1,0],[-1,0]].forEach(p=>{const cc=g.ctx,[a,b]=g.P(p[0],p[1]);cc.strokeStyle=C.p;cc.lineWidth=2.5;cc.beginPath();cc.moveTo(a-6,b-6);cc.lineTo(a+6,b+6);cc.moveTo(a+6,b-6);cc.lineTo(a-6,b+6);cc.stroke();});g.title('z-plane: circle through the critical point z = 1');g.unclip();
  g.use(1);g.clip();g.grid();g.poly(img,'rgba(255,216,77,.18)',C.z,2.5);g.dot(2,0,C.p,5);g.lab('trailing edge',2,0,C.p,{dy:-16,al:'right',size:16});g.title('w = z + 1/z: airfoil');g.unclip();}
 if(id==='sm'){g.single(1.2);const T=z=>X.div(X.sub(z,[1,0]),X.add(z,[1,0]));g.circle(0,0,1,'rgba(236,236,236,.7)',2);
  [0,.2,.5,1,2,5].forEach(r=>g.path(linePts(r,-60,r,60,1500).map(T),r===1?'rgba(88,196,221,.8)':'rgba(88,196,221,.4)',1.2));[-5,-2,-1,-.5,-.2,.2,.5,1,2,5].forEach(x=>g.path(linePts(0,x,60,x,1500).map(T),'rgba(131,193,103,.4)',1.2));g.seg(-1,0,1,0,'rgba(236,236,236,.4)',1);
  const G=T([s.R/50,s.X/50]);g.dot(0,0,C.g,4);g.arrow(0,0,G[0],G[1],C.z,2.5);g.dot(G[0],G[1],C.z,6.5);g.lab('Γ',G[0],G[1],C.z,{dx:10,dy:-12,size:20});g.title('Smith chart: Γ for Z = '+cf(s.R,s.X,0)+' Ω');}};}
function appsInit(){$('#app-list').innerHTML=APPS.map(a=>`<div class="card app" id="ap-${a.id}"><h3>${a.t} <span>· ${a.tag}</span></h3><div class="split"><div>
 <ol><li><b>The problem.</b> ${a.prob}</li><li><b>The mathematics.</b> ${a.math}</li><li><b>The model.</b><div class="f b" style="font-size:18px">${a.model}</div></li>
 <li><b>Calculate.</b><div class="ctl">${a.sl.map(([k,l,mi,ma,st])=>`<label>${l}: <b id="ap-${a.id}-${k}-v"></b><input type="range" data-ap="${a.id}" data-k="${k}" min="${mi}" max="${ma}" step="${st}" value="${AP[a.id][k]}"></label>`).join('')}</div><div class="read" id="ap-${a.id}-read"></div></li>
 <li><b>What it means.</b> <span id="ap-${a.id}-mean"></span></li></ol><p class="tip">Assumptions: ${a.assume}</p></div>
 <div class="fig ${a.id==='jk'?'dual':''}"><canvas id="cv-${a.id}"></canvas></div></div></div>`).join('');
 APPS.forEach(a=>{new Fig('#cv-'+a.id,apDraw(a.id),{hs:()=>AP[a.id].p?[AP[a.id].p]:[],onDrag:h=>{if(a.id==='ht'&&h.y<.1)h.y=.1;apText(a.id);}});apText(a.id);});
 $('#app-list').addEventListener('input',e=>{const t=e.target;if(!t.dataset.ap)return;AP[t.dataset.ap][t.dataset.k]=+t.value;apText(t.dataset.ap);});}
function apText(id){const r=apRead(id);$('#ap-'+id+'-read').innerHTML=r.html;$('#ap-'+id+'-mean').textContent=r.mean;APPS.find(a=>a.id===id).sl.forEach(([k])=>{$('#ap-'+id+'-'+k+'-v').textContent=n(AP[id][k],2);});}
function appsReset(){Object.assign(AP.ac,{R:100,L:.2,C:10,f:50});Object.assign(AP.fl,{U:1,a:1});AP.fl.p.x=1.6;AP.fl.p.y=1.2;Object.assign(AP.ht,{T1:100,T2:20});AP.ht.p.x=1;AP.ht.p.y=1.5;Object.assign(AP.jk,{s:.1,k:.1});Object.assign(AP.sm,{R:75,X:25});
 $$('#app-list input[data-ap]').forEach(i=>{i.value=AP[i.dataset.ap][i.dataset.k];});APPS.forEach(a=>apText(a.id));}

/* ---------- CS Question Bank: every question from the notes + extra practice, framed for Computer Science ---------- */
const BTOP={P:'Complex numbers and regions',F:'Complex functions and values',L:'Limits',Ct:'Continuity',D:'Differentiability',A:'Analytic functions and CR equations',H:'Harmonic functions and conjugates',Cf:'Critical and fixed points (conformal mapping)',T:'Standard transformations',B:'Bilinear transformations'};
const E=Math.exp,S=Math.sin,Co=Math.cos,Sh=Math.sinh,Ch=Math.cosh;
const NB=[
 /* ---- Complex functions ---- */
 {t:'F',ar:'Computer graphics',ctx:'A fractal renderer evaluates z ↦ z² + c millions of times per frame on the GPU. Shader languages have no complex type, so each step must be coded with real arithmetic on x and y.',q:'Write f(z) = z² as u(x, y) + i v(x, y).',type:'uv',U:(x,y)=>x*x-y*y,V:(x,y)=>2*x*y,s:['f = (x + iy)² = x² + 2ixy + i²y²','= (x² − y²) + i(2xy), since i² = −1','u = x² − y², &nbsp; v = 2xy: the two lines of shader code']},
 {t:'F',ar:'Signal processing',ctx:'A digital oscillator is modelled by the complex exponential e^z with z = σ + iω; the real part is the waveform you hear or plot.',q:'Find u and v for f(z) = eᶻ.',type:'uv',U:(x,y)=>E(x)*Co(y),V:(x,y)=>E(x)*S(y),s:['eᶻ = e^(x + iy) = eˣ · e^(iy)','Euler: e^(iy) = cos y + i sin y','u = eˣ cos y, &nbsp; v = eˣ sin y']},
 {t:'F',ar:'Computer vision',ctx:'The log-polar transform w = log z, used in computer vision, turns rotations and zooms of an image into simple shifts.',q:'For f(z) = log z (principal value), which pair is (u, v)?',type:'choice',opts:['u = ½ ln(x² + y²), v = Arg z','u = ln x, v = ln y','u = ln(x² + y²), v = Arg z','u = ½ ln(x² + y²), v = tan⁻¹(y/x) for every z'],ans:0,
  why:['z = re^(iθ) gives log z = ln r + iθ, with r² = x² + y².','The logarithm does not split over x and y like that.','ln r = ½ ln(x² + y²), not ln(x² + y²).','tan⁻¹(y/x) gives the wrong angle when x < 0; the notes write it this way, but Arg z must respect the quadrant.'],s:['z = re^(iθ), so log z = ln r + iθ','r = √(x² + y²) gives ln r = ½ ln(x² + y²)','u = ½ ln(x² + y²), &nbsp; v = Arg z (= tan⁻¹(y/x) only when x > 0)']},
 {t:'F',ar:'Quantum computing',ctx:'A qubit amplitude is a complex number z; the probability of measuring that state is |z|².',q:'Write f(z) = |z|² as u + iv.',type:'uv',U:(x,y)=>x*x+y*y,V:()=>0,s:['|z|² = x² + y²','u = x² + y², &nbsp; v = 0: a real-valued function, as a probability must be']},
 {t:'F',ar:'Computer graphics',ctx:'A 2D game engine applies the transform w = 5z + 3 (scale by 5, then shift 3 units right) to a sprite vertex at z = 2 + i.',q:'Find the transformed vertex f(2 + i). (u = 5x + 3, v = 5y.)',type:'val',re:13,im:5,s:['f = 5(x + iy) + 3 = (5x + 3) + 5yi','u = 5x + 3, &nbsp; v = 5y','At x = 2, y = 1: u = 13, v = 5','f(2 + i) = 13 + 5i']},
 {t:'F',ar:'Algorithms',ctx:'Polynomial root-finders and FFT-based multiplication evaluate polynomials at complex points. A test case for an evaluator uses f(z) = z² + 3z + 2.',q:'Evaluate f at z = i.',type:'val',re:1,im:3,s:['f = (x + iy)² + 3(x + iy) + 2 = (x² − y² + 3x + 2) + i(2xy + 3y)','At x = 0, y = 1: u = 0 − 1 + 0 + 2 = 1, v = 0 + 3 = 3','f(i) = 1 + 3i (check: i² + 3i + 2 = 1 + 3i)']},
 {t:'F',ar:'Digital filters',ctx:'A digital filter contains the factor 1/(1 + z). A test harness evaluates it at the point z = 1 − i.',q:'Find f(1 − i) for f(z) = 1/(1 + z).',type:'val',re:.4,im:.2,s:['f = 1/((1 + x) + iy) = [(1 + x) − iy]/[(1 + x)² + y²]','u = (1 + x)/((1 + x)² + y²), &nbsp; v = −y/((1 + x)² + y²)','At x = 1, y = −1: denominator 4 + 1 = 5, so u = 2/5, v = 1/5','f(1 − i) = (2 + i)/5 = 0.4 + 0.2i']},
 /* ---- Limits ---- */
 {t:'L',ar:'Computer graphics',ctx:'A shader colours each pixel by the direction factor z/z̄ = e^(2iθ). The artist needs a value for the centre pixel z = 0.',q:'Does lim (z → 0) z/z̄ exist?',type:'choice',opts:['No: along y = mx it equals (1 + im)/(1 − im), which depends on m','Yes, it equals 1','Yes, it equals 0','Yes, it equals −1'],ans:0,s:['z/z̄ = (x + iy)/(x − iy)','Along y = mx: (1 + im)/(1 − im)','m = 0 gives 1, m = 1 gives i: different values, so the limit does not exist. No single centre colour is "right".']},
 {t:'L',ar:'Computer graphics',ctx:'The same shader squares the factor: (z/z̄)² = e^(4iθ), producing a four-fold colour pattern.',q:'Does lim (z → 0) (z/z̄)² exist?',type:'choice',opts:['No: along y = mx it is ((1 + im)/(1 − im))², which depends on m','Yes, it equals 1','Yes, it equals 0'],ans:0,s:['Along y = mx: ((x + imx)/(x − imx))² = ((1 + im)/(1 − im))²','m = 0 gives 1, m = 1 gives (i)² = −1','Different paths, different values: the limit does not exist']},
 {t:'L',ar:'Machine learning',ctx:'A loss-surface plotting tool guesses the value of f(x, y) = x²y/(x⁴ + y²) at the origin by sampling along straight rays, a common numerical shortcut.',q:'Every straight line gives the limit 0. Does the limit exist?',type:'choice',opts:['No: along the parabola y = mx² the value is m/(1 + m²)','Yes, it is 0','Yes, it is ½'],ans:0,s:['Along y = mx: mx/(x² + m²) → 0','Along y = mx²: mx⁴/(x⁴ + m²x⁴) = m/(1 + m²)','This depends on m, so the limit does not exist. Sampling straight rays only would give a wrong plot.']},
 /* ---- Continuity ---- */
 {t:'Ct',ar:'Computer graphics',ctx:'A rendering kernel computes f(z) = Re(z)/z and fills the singular centre pixel with f(0) = 0.',q:'Is f continuous at 0, so that the image is smooth at the centre?',type:'choice',opts:['No: along y = mx, f = 1/(1 + im), so no limit','Yes'],ans:0,s:['f = x/(x + iy)','Along y = mx: 1/(1 + im), depends on m','The limit does not exist, so f is not continuous at 0: a visible seam at the centre']},
 {t:'Ct',ar:'Image processing',ctx:'An orientation filter computes cos 2θ as f(z) = Re(z²)/|z|², with f(0) = 0 at the centre pixel.',q:'Is f continuous at 0?',type:'choice',opts:['No: along y = mx it equals (1 − m²)/(1 + m²)','Yes'],ans:0,s:['Re(z²)/|z|² = (x² − y²)/(x² + y²)','Along y = mx: (1 − m²)/(1 + m²)','Depends on m: no limit, not continuous']},
 {t:'Ct',ar:'Image processing',ctx:'A distance-weighted feature uses f(z) = Re(z²)/|z| (that is r cos 2θ), with f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['Yes: |f| ≤ |z| → 0 = f(0)','No'],ans:0,s:['Re(z²)/|z| = (x² − y²)/√(x² + y²)','Along y = mx: x(1 − m²)/√(1 + m²) → 0; in general |f| ≤ (x² + y²)/|z| = |z|','The limit is 0 = f(0): continuous']},
 {t:'Ct',ar:'Image processing',ctx:'The companion feature sin 2θ is computed as f(z) = Im(z²)/|z|², with f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['No: along y = mx it equals 2m/(1 + m²)','Yes'],ans:0,s:['Im(z²)/|z|² = 2xy/(x² + y²)','Along y = mx: 2m/(1 + m²)','Depends on m: not continuous']},
 {t:'Ct',ar:'Physics engines',ctx:'A physics engine uses the force term f(z) = |z|² Im(1/z) for z ≠ 0 and sets f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['Yes: f = −y, which tends to 0','No'],ans:0,s:['1/z = (x − iy)/(x² + y²), so Im(1/z) = −y/(x² + y²)','|z|² Im(1/z) = −y → 0 = f(0)','Continuous']},
 {t:'Ct',ar:'Visualisation',ctx:'A shader working inside the unit disc (as in the Poincaré disc model of hyperbolic geometry, used in tree browsers) evaluates f(z) = Re z/(1 − |z|), with f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['Yes: the limit is 0 = f(0)','No'],ans:0,s:['f = x/(1 − √(x² + y²))','As z → 0 the numerator → 0 and the denominator → 1','Limit 0 = f(0): continuous']},
 {t:'Ct',ar:'Game development',ctx:'Collision detection compares squared distances |z|² instead of |z| to avoid a square root.',q:'Is f(z) = |z|² continuous at z = 0?',type:'choice',opts:['Yes','No'],ans:0,s:['|z|² = x² + y² → 0 along every path','f(0) = 0, so continuous']},
 {t:'Ct',ar:'Machine learning',ctx:'A complex-valued neural network layer outputs the unit phase factor f(z) = z̄/z, with f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['No: along y = mx it equals (1 − im)/(1 + im)','Yes'],ans:0,s:['z̄/z = (x − iy)/(x + iy)','Along y = mx: (1 − im)/(1 + im), depends on m','No limit, so not continuous']},
 {t:'Ct',ar:'Numerical computing',ctx:'A numerical solver tests f = 2xy²/(x² + 3y⁴) (with f(0) = 0) along every line y = mx and always gets 0.',q:'Is f continuous at 0?',type:'choice',opts:['No: along y² = mx the value is 2m/(1 + 3m²)','Yes, all lines give 0'],ans:0,s:['Along y = mx: 2m²x³/(x² + 3m⁴x⁴) → 0','Along y² = mx: 2x·mx/(x² + 3m²x²) = 2m/(1 + 3m²)','Depends on m: not continuous']},
 /* ---- Differentiability ---- */
 {t:'D',ar:'Automatic differentiation',ctx:'An automatic-differentiation library must report whether a function has a derivative at a point. Test f(z) = √(x + y) at z = 0.',q:'Is f differentiable at 0?',type:'choice',opts:['No: along y = mx the quotient √(1 + m)/(√x (1 + im)) → ∞','Yes, f′(0) = 0'],ans:0,s:['f′(0) = lim [f(z) − f(0)]/z = lim √(x + y)/(x + iy)','Along y = mx (x > 0): √x √(1 + m)/(x(1 + im)) = √(1 + m)/(√x (1 + im)) → ∞','No finite limit: not differentiable']},
 {t:'D',ar:'Machine learning',ctx:'A complex-valued network uses the activation f(z) = z·Re(z)/|z| for z ≠ 0, f(0) = 0.',q:'Is f differentiable at 0?',type:'choice',opts:['No: the quotient Re z/|z| equals 1/√(1 + m²) along y = mx','Yes, f′(0) = 1','Yes, f′(0) = 0'],ans:0,s:['[f(z) − 0]/z = Re z/|z| = x/√(x² + y²)','Along y = mx (x > 0): 1/√(1 + m²), depends on m','Not differentiable at 0']},
 {t:'D',ar:'Computer graphics',ctx:'A custom shader uses f(z) = xy²(x + iy)/(x² + y⁴) for z ≠ 0, f(0) = 0.',q:'Is f differentiable at 0?',type:'choice',opts:['No: along y² = mx the quotient is m/(1 + m²)','Yes'],ans:0,s:['[f(z) − 0]/z = xy²/(x² + y⁴)','Along y² = mx: x·mx/(x² + m²x²) = m/(1 + m²)','Depends on m: not differentiable']},
 {t:'D',ar:'Machine learning',ctx:'Complex backpropagation with ordinary complex derivatives needs df/dz to exist. Someone proposes the activation f(z) = z̄.',q:'Is f differentiable?',type:'choice',opts:['Nowhere: the quotient Δz̄/Δz = (1 − im)/(1 + im) depends on direction','Everywhere, f′ = 1','Everywhere, f′ = −1'],ans:0,s:['Δz̄/Δz along y = mx: (1 − im)/(1 + im)','Depends on m at every point','Not differentiable anywhere; frameworks must use Wirtinger derivatives for such activations']},
 {t:'D',ar:'Software testing',ctx:'A gradient checker computes the four partial derivatives of u = √|xy|, v = 0 at the origin, finds them all 0 (so CR hold), and reports "differentiable".',q:'Is the checker right?',type:'choice',opts:['No: CR hold at 0, but the quotient √|m|/(1 + im) depends on m','Yes: CR hold, so f is differentiable'],ans:0,
  s:['uₓ(0, 0) = lim [u(h, 0) − 0]/h = 0, and similarly u<sub>y</sub> = vₓ = v<sub>y</sub> = 0, so CR hold at 0','But [f(z) − f(0)]/z along y = mx (x > 0) is √|m| x/(x(1 + im)) = √|m|/(1 + im)','Depends on m: not differentiable. CR are necessary, not sufficient (the partials are not continuous at 0).','Note: the notes state this question as "is differentiable" and conclude "not continuous"; f is continuous at 0 but not differentiable.']},
 /* ---- Analytic and CR ---- */
 {t:'A',ar:'Machine learning',ctx:'Complex-valued neural network frameworks turn a complex derivative into real partial derivatives using the Cauchy–Riemann equations.',q:'Derive the Cauchy–Riemann equations for f = u + iv differentiable at z = x + iy.',type:'proof',s:['f′(z) = lim [f(z + Δz) − f(z)]/Δz must be the same for every direction of Δz','Δz = Δx (horizontal): f′ = uₓ + i vₓ','Δz = iΔy (vertical): f′ = (u<sub>y</sub> + i v<sub>y</sub>)/i = v<sub>y</sub> − i u<sub>y</sub>','Equate real and imaginary parts: uₓ = v<sub>y</sub>, u<sub>y</sub> = −vₓ']},
 {t:'A',ar:'Computer graphics',ctx:'Mandelbrot zoom tools estimate the distance to the set using the derivative of z² along each orbit.',q:'Verify that z² satisfies CR and enter f′(z) as Re f′ + i Im f′.',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x)=>2*x,V:(x,y)=>2*y,s:['u = x² − y², v = 2xy','uₓ = 2x = v<sub>y</sub>, u<sub>y</sub> = −2y = −vₓ: CR hold everywhere','f′ = uₓ + i vₓ = 2x + 2iy = 2z']},
 {t:'A',ar:'Scientific computing',ctx:'Fourier methods and physics simulations call eᶻ everywhere, and need its derivative.',q:'Show eᶻ is analytic everywhere and enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>E(x)*Co(y),V:(x,y)=>E(x)*S(y),s:['u = eˣ cos y, v = eˣ sin y','uₓ = eˣ cos y = v<sub>y</sub>, u<sub>y</sub> = −eˣ sin y = −vₓ, continuous everywhere','f′ = uₓ + i vₓ = eˣ cos y + i eˣ sin y = eᶻ']},
 {t:'A',ar:'Machine learning',ctx:'A proposed activation is f(z) = e^z̄ (exponential of the conjugate).',q:'Is f analytic?',type:'choice',opts:['No: uₓ = eˣ cos y but v<sub>y</sub> = −eˣ cos y','Yes, everywhere'],ans:0,s:['e^z̄ = eˣ(cos y − i sin y): u = eˣ cos y, v = −eˣ sin y','uₓ = eˣ cos y, v<sub>y</sub> = −eˣ cos y: equal only where cos y = 0','u<sub>y</sub> = −eˣ sin y, −vₓ = eˣ sin y: equal only where sin y = 0. Both never hold together: not analytic anywhere']},
 {t:'A',ar:'Machine learning',ctx:'A variant activation is f(z) = e^(2z̄).',q:'Is f analytic?',type:'choice',opts:['No','Yes, everywhere'],ans:0,s:['e^(2z̄) = e^(2x)(cos 2y − i sin 2y): u = e^(2x) cos 2y, v = −e^(2x) sin 2y','uₓ = 2e^(2x) cos 2y, v<sub>y</sub> = −2e^(2x) cos 2y','u<sub>y</sub> = −2e^(2x) sin 2y (the notes have +), −vₓ = 2e^(2x) sin 2y','CR need cos 2y = 0 and sin 2y = 0 together: never. Not analytic.']},
 {t:'A',ar:'Computer graphics',ctx:'Reflecting an image in the horizontal axis is the map f(z) = z̄.',q:'Is f analytic anywhere?',type:'choice',opts:['No: uₓ = 1 but v<sub>y</sub> = −1 everywhere','Yes, everywhere'],ans:0,s:['u = x, v = −y','uₓ = 1, v<sub>y</sub> = −1: CR fail at every point','Not analytic anywhere (reflections reverse orientation)']},
 {t:'A',ar:'Signal processing',ctx:'Wave simulations and some complex-valued network activations use sin z.',q:'Show sin z is analytic and enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>Co(x)*Ch(y),V:(x,y)=>-S(x)*Sh(y),s:['sin z = sin x cosh y + i cos x sinh y','uₓ = cos x cosh y = v<sub>y</sub>; u<sub>y</sub> = sin x sinh y = −vₓ','f′ = cos x cosh y − i sin x sinh y = cos z']},
 {t:'A',ar:'Signal processing',ctx:'The same library needs cos z and its derivative.',q:'Show cos z is analytic and enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>-S(x)*Ch(y),V:(x,y)=>-Co(x)*Sh(y),s:['cos z = cos x cosh y − i sin x sinh y','uₓ = −sin x cosh y = v<sub>y</sub>; u<sub>y</sub> = cos x sinh y = −vₓ','f′ = −sin x cosh y − i cos x sinh y = −sin z']},
 {t:'A',ar:'Machine learning',ctx:'Hyperbolic functions appear as activations (tanh, sinh) in complex-valued networks.',q:'Show sinh z is analytic and enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>Ch(x)*Co(y),V:(x,y)=>Sh(x)*S(y),s:['sinh z = −i sin(iz) = sinh x cos y + i cosh x sin y','uₓ = cosh x cos y = v<sub>y</sub>; u<sub>y</sub> = −sinh x sin y = −vₓ','f′ = cosh x cos y + i sinh x sin y = cosh z']},
 {t:'A',ar:'Machine learning',ctx:'The same network library implements cosh z.',q:'Show cosh z is analytic and enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>Sh(x)*Co(y),V:(x,y)=>Ch(x)*S(y),s:['cosh z = cos(iz) = cosh x cos y + i sinh x sin y','uₓ = sinh x cos y = v<sub>y</sub>; u<sub>y</sub> = −cosh x sin y = −vₓ','f′ = sinh x cos y + i cosh x sin y = sinh z']},
 {t:'A',ar:'Computer graphics',ctx:'The identity map f(z) = z is the "do nothing" transform in a graphics pipeline.',q:'Is it analytic?',type:'choice',opts:['Yes, everywhere, with f′ = 1','No'],ans:0,s:['u = x, v = y','uₓ = 1 = v<sub>y</sub>, u<sub>y</sub> = 0 = −vₓ','Analytic everywhere, f′(z) = 1']},
 {t:'A',ar:'Image processing',ctx:'A filter keeps only twice the real part of each pixel value: f(z) = z + z̄.',q:'Is f analytic?',type:'choice',opts:['No: uₓ = 2 but v<sub>y</sub> = 0','Yes'],ans:0,s:['z + z̄ = 2x: u = 2x, v = 0','uₓ = 2 ≠ 0 = v<sub>y</sub>','Not analytic']},
 {t:'A',ar:'Game development',ctx:'A physics engine uses the squared speed f(z) = |z|² of a velocity z.',q:'Where is f analytic?',type:'choice',opts:['Nowhere: CR hold only at z = 0','Everywhere','Everywhere except 0'],ans:0,s:['u = x² + y², v = 0','uₓ = 2x = v<sub>y</sub> = 0 needs x = 0; u<sub>y</sub> = 2y = −vₓ = 0 needs y = 0','Differentiable only at 0, which has no neighbourhood: analytic nowhere']},
 {t:'A',ar:'Computer vision',ctx:'Log-polar vision pipelines use log z, which turns products into sums.',q:'For log z (z ≠ 0, away from the negative real axis), enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>x/(x*x+y*y),V:(x,y)=>-y/(x*x+y*y),s:['u = ½ ln(x² + y²), v = Arg z','uₓ = x/(x² + y²) = v<sub>y</sub>; u<sub>y</sub> = y/(x² + y²) = −vₓ','f′ = uₓ + i vₓ = (x − iy)/(x² + y²) = z̄/|z|² = 1/z']},
 {t:'A',ar:'Sensor systems',ctx:'A sensor model claims its output is an analytic function with constant modulus but changing phase.',q:'Show that an analytic f = u + iv with constant real part, constant imaginary part, or constant modulus must be constant (so the claim is impossible).',type:'proof',s:['Real part constant: uₓ = u<sub>y</sub> = 0, so by CR v<sub>y</sub> = vₓ = 0: v constant, f constant','Imaginary part constant: vₓ = v<sub>y</sub> = 0, so uₓ = u<sub>y</sub> = 0: f constant','Modulus constant: u² + v² = c. Differentiate: uuₓ + vvₓ = 0 and uu<sub>y</sub> + vv<sub>y</sub> = 0','Using CR: uuₓ − vu<sub>y</sub> = 0 and uu<sub>y</sub> + vuₓ = 0. Combine: (u² + v²)uₓ = 0 and (u² + v²)u<sub>y</sub> = 0','If c ≠ 0 then uₓ = u<sub>y</sub> = 0, so vₓ = v<sub>y</sub> = 0 and f is constant (if c = 0, f = 0)']},
 /* ---- Harmonic ---- */
 {t:'H',ar:'Robotics',ctx:'Robots plan paths with harmonic potential fields: harmonic functions have no local minima inside the free space, so a robot following the gradient cannot get stuck.',q:'Is u = −2xy harmonic?',type:'choice',opts:['Yes: uₓₓ + u<sub>yy</sub> = 0 + 0 = 0','No'],ans:0,s:['uₓ = −2y, uₓₓ = 0; u<sub>y</sub> = −2x, u<sub>yy</sub> = 0','Sum 0: harmonic']},
 {t:'H',ar:'Robotics',ctx:'A candidate potential field for a robot arm is u = sin x cosh y.',q:'Is it harmonic?',type:'choice',opts:['Yes','No'],ans:0,s:['uₓₓ = −sin x cosh y, u<sub>yy</sub> = sin x cosh y','Sum 0: harmonic']},
 {t:'H',ar:'Simulation',ctx:'In a 2D field simulation, a point source has potential u = ½ ln(x² + y²).',q:'Is u harmonic (for z ≠ 0)?',type:'choice',opts:['Yes','No'],ans:0,s:['uₓ = x/(x² + y²), uₓₓ = (y² − x²)/(x² + y²)²','u<sub>y</sub> = y/(x² + y²), u<sub>yy</sub> = (x² − y²)/(x² + y²)²','Sum 0 for z ≠ 0: harmonic']},
 {t:'H',ar:'Simulation',ctx:'A simulation uses v = eˣ(x cos y − y sin y) as a stream function.',q:'Is v harmonic?',type:'choice',opts:['Yes','No'],ans:0,s:['vₓₓ = 2eˣ cos y + xeˣ cos y − eˣ y sin y','v<sub>yy</sub> = −xeˣ cos y + eˣ y sin y − 2eˣ cos y','Sum 0: harmonic']},
 {t:'H',ar:'Image processing',ctx:'Image inpainting fills a missing region with a harmonic function u; its harmonic conjugate v gives the matching "stream" field for flow-based visualisation.',q:'u = x² − y² − y is harmonic. Find its harmonic conjugate v (any constant).',type:'conj',lab:'v(x, y) =',G:(x,y)=>2*x*y+x,s:['uₓ = 2x, u<sub>y</sub> = −2y − 1','f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = 2z + i','f = z² + iz + c','v = 2xy + x + constant']},
 {t:'H',ar:'Image processing',ctx:'Another inpainting patch has the harmonic potential u = x² − y² − 2xy − 2x + 3y.',q:'Find its harmonic conjugate v.',type:'conj',lab:'v(x, y) =',G:(x,y)=>x*x-y*y+2*x*y-3*x-2*y,s:['uₓ = 2x − 2y − 2, u<sub>y</sub> = −2y − 2x + 3','f′(z) = (2z − 2) − i(−2z + 3) = (2 + 2i)z − (2 + 3i)','f = (1 + i)z² − (2 + 3i)z + c','v = x² − y² + 2xy − 3x − 2y + constant']},
 {t:'H',ar:'Visualisation',ctx:'A flow-visualisation tool has the stream function v = (2x − 1)y and needs the matching potential u so that u + iv is analytic.',q:'Find u.',type:'conj',lab:'u(x, y) =',G:(x,y)=>x*x-y*y-x,s:['vₓ = 2y, v<sub>y</sub> = 2x − 1 (and v is harmonic)','f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0) = 2z − 1','f = z² − z + c','u = x² − y² − x + constant']},
 {t:'H',ar:'Visualisation',ctx:'A streamline field is v = xy. The tool needs the potential u with u + iv analytic.',q:'Find u.',type:'conj',lab:'u(x, y) =',G:(x,y)=>(x*x-y*y)/2,s:['vₓ = y, v<sub>y</sub> = x','f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0) = z, so f = z²/2 + c','u = (x² − y²)/2 + constant','Careful: this u is the real part of f. The harmonic conjugate of v = xy is −u = −(x² − y²)/2 (the notes call u the conjugate).']},
 {t:'H',ar:'Robotics',ctx:'A robot planner uses the potential u = sin x cosh y and needs its conjugate for the orthogonal "guide" lines.',q:'Find the harmonic conjugate v.',type:'conj',lab:'v(x, y) =',G:(x,y)=>Co(x)*Sh(y),s:['uₓ = cos x cosh y, u<sub>y</sub> = sin x sinh y','f′(z) = cos z − i · 0 = cos z','f = sin z + c = sin x cosh y + i cos x sinh y + c','v = cos x sinh y + constant']},
 {t:'H',ar:'Simulation',ctx:'A temperature model u = xy + ax² − y² must satisfy Laplace\'s equation to be physically valid.',q:'Find a.',type:'num',fields:['a ='],vals:[1],s:['uₓₓ = 2a, u<sub>yy</sub> = −2','2a − 2 = 0 gives a = 1','Then f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = 2z − iz, f = (1 − i/2)z² + c','Conjugate: v = 2xy − (x² − y²)/2 + constant']},
 {t:'H',ar:'Simulation',ctx:'A decaying wave model u = e^(−πx) cos ay must be harmonic.',q:'Find the positive value of a (you may type pi).',type:'num',fields:['a ='],vals:[PI],s:['uₓₓ = π²e^(−πx) cos ay, u<sub>yy</sub> = −a²e^(−πx) cos ay','π² − a² = 0 gives a = ±π','With a = π: f′(z) = −πe^(−πz), f = e^(−πz) + c','Conjugate: v = −e^(−πx) sin πy + constant']},
 {t:'H',ar:'Simulation',ctx:'A field solver is given the stream function v = ln(x² + y²) + 2xy.',q:'Which analytic function has this imaginary part?',type:'choice',opts:['f(z) = z² + 2i log z + c','f(z) = z² + 2 log z + c','f(z) = z² + i log z + c','f(z) = 2z + 2i/z + c'],ans:0,s:['vₓ = 2x/(x² + y²) + 2y, v<sub>y</sub> = 2y/(x² + y²) + 2x','f′(z) = v<sub>y</sub>(z, 0) + i vₓ(z, 0) = 2z + 2i/z','f = z² + 2i log z + c. Check: Im(2i log z) = 2 ln r = ln(x² + y²)']},
 /* ---- Critical and fixed points ---- */
 {t:'Cf',ar:'Fractal graphics',ctx:'The Mandelbrot set is defined by following the orbit of the critical point of z² + c. Critical points matter in iterative graphics algorithms.',q:'Find the critical points of (i) z², (ii) (z − a)(z − b), (iii) eᶻ.',type:'choice',opts:['z = 0; z = (a + b)/2; none for eᶻ','z = 0; z = a and z = b; z = 0 for eᶻ','none; z = (a + b)/2; z = 0','z = 0; z = ab; none'],ans:0,s:['(i) f′ = 2z = 0: z = 0','(ii) f′ = (z − a) + (z − b) = 2z − (a + b) = 0: z = (a + b)/2','(iii) f′ = eᶻ, and |eᶻ| = eˣ > 0, so no critical points']},
 {t:'Cf',ar:'Image warping',ctx:'An image-warping tool uses the cubic map w = az³ + bz² + cz + d (a ≠ 0). Angles in the image are distorted at points where the map is not conformal.',q:'Where is it not conformal?',type:'choice',opts:['z = (−b ± √(b² − 3ac))/(3a)','z = (−b ± √(b² − 4ac))/(2a)','Nowhere','z = −b/(3a) only'],ans:0,s:['f′ = 3az² + 2bz + c = 0','z = [−2b ± √(4b² − 12ac)]/(6a) = (−b ± √(b² − 3ac))/(3a)']},
 {t:'Cf',ar:'Image warping',ctx:'A rational warp f(z) = (z + ½)/(4z² + 2) is applied to a texture.',q:'Find the two points where it is not conformal (real numbers; any order).',type:'num',fields:['z =','z ='],vals:[(-1+Math.sqrt(3))/2,(-1-Math.sqrt(3))/2],unordered:true,s:['f′ = [(4z² + 2) − (z + ½)(8z)]/(4z² + 2)²','Numerator: −4z² − 4z + 2 = 0, that is 2z² + 2z − 1 = 0','z = (−1 ± √3)/2 ≈ 0.366 and −1.366']},
 {t:'Cf',ar:'Image warping',ctx:'A kaleidoscope filter uses w = z² + 1/z².',q:'Where is it not conformal?',type:'choice',opts:['z = ±1, ±i (and z = 0, where it is undefined)','z = 0 only','z = ±1 only'],ans:0,s:['f′ = 2z − 2/z³ = 0','z⁴ = 1: z = ±1, ±i']},
 {t:'Cf',ar:'Dynamical systems',ctx:'Iterating z ↦ z² is the simplest model behind fractal images: points that never move are fixed points.',q:'Find the fixed points of f(z) = z² (any order).',type:'num',fields:['z =','z ='],vals:[0,1],unordered:true,s:['z² = z gives z(z − 1) = 0','z = 0 (attracting) and z = 1 (repelling)']},
 {t:'Cf',ar:'Algorithms',ctx:'Newton\'s method for solving z² = 1 is exactly the iteration z ↦ ½(z + 1/z).',q:'Find its fixed (invariant) points (any order).',type:'num',fields:['z =','z ='],vals:[1,-1],unordered:true,s:['½(z + 1/z) = z gives z² + 1 = 2z², so z² = 1: z = ±1 (the roots Newton is looking for)','Critical points: f′ = ½(1 − 1/z²) = 0 also gives z = ±1','Fixed points that are also critical points are super-attracting: this is why Newton\'s method converges quadratically']},
 /* ---- Standard transformations ---- */
 {t:'T',ar:'Image processing',ctx:'An image-warping filter applies the inversion w = 1/z to a picture occupying the half plane x > c (c > 0).',q:'Where does the picture end up?',type:'choice',opts:['Inside the circle with centre (1/(2c), 0) and radius 1/(2c)','The half plane u > 1/c','Outside that circle','The half plane u < c'],ans:0,s:['z = 1/w: x = u/(u² + v²)','x > c gives u > c(u² + v²), so u² + v² − u/c < 0','(u − 1/(2c))² + v² < 1/(4c²): inside that circle']},
 {t:'T',ar:'Image processing',ctx:'The same inversion filter is applied to content in y > c (c > 0).',q:'Where does it end up?',type:'choice',opts:['Inside the circle with centre (0, −1/(2c)) and radius 1/(2c)','Inside the circle with centre (0, 1/(2c))','The half plane v < −c'],ans:0,s:['y = −v/(u² + v²) > c','u² + v² + v/c < 0','u² + (v + 1/(2c))² < 1/(4c²): circle through 0, centre (0, −1/(2c))']},
 {t:'T',ar:'Image processing',ctx:'A sprite occupying the quadrant x > 1, y > 0 is inverted by w = 1/z.',q:'What is the image?',type:'choice',opts:['The lower half of the disc |w − ½| < ½','The upper half of the disc |w − ½| < ½','The whole disc |w| < 1','The quadrant u > 1, v < 0'],ans:0,s:['x > 1: u > u² + v², that is (u − ½)² + v² < ¼','y > 0: −v/(u² + v²) > 0, so v < 0','Image: the part of the disc |w − ½| < ½ with v < 0']},
 {t:'T',ar:'Computer graphics',ctx:'A circle-inversion effect (used in "Droste" and kaleidoscope graphics) is applied to the circle |z − 2i| = 2.',q:'What is its image under w = 1/z?',type:'choice',opts:['The straight line v = −¼','A circle centred at −i/4','The straight line u = ¼','A circle through 0'],ans:0,see:()=>{go('visual');studioPreset({f:'inv',s:'circle',a:[0,2],p1:2});},
  s:['x² + y² − 4y = 0 (the notes write √(x² + (y − 2)²) = 4 in one line; it should be = 2)','With x² + y² = 1/(u² + v²) and y = −v/(u² + v²): 1 + 4v = 0','Image: the line v = −¼ (the circle passes through 0, which goes to ∞)']},
 {t:'T',ar:'Computer graphics',ctx:'The inversion effect is applied to the circle x² + y² − 6x = 0.',q:'Its image is a vertical line u = k. Find k.',type:'num',fields:['k ='],vals:[1/6],s:['x² + y² = 1/(u² + v²), x = u/(u² + v²)','1/(u² + v²) − 6u/(u² + v²) = 0 gives 1 − 6u = 0','Image: u = 1/6']},
 {t:'T',ar:'Signal processing',ctx:'A wave-shaping effect uses w = sin z. Engineers check where the edges x = ±π/2 of the input strip go.',q:'What are the images of x = π/2 and x = −π/2?',type:'choice',opts:['The rays u ≥ 1 and u ≤ −1 on the real axis','The imaginary axis','The circles |w| = 1','The lines u = ±1'],ans:0,s:['sin z = sin x cosh y + i cos x sinh y','x = π/2: u = cosh y ≥ 1, v = 0','x = −π/2: u = −cosh y ≤ −1, v = 0']},
 {t:'T',ar:'Signal processing',ctx:'The companion effect uses w = cos z.',q:'What is the image of x = ±π/2?',type:'choice',opts:['The imaginary axis (u = 0)','The real axis','Rays u ≥ 1','The unit circle'],ans:0,s:['cos z = cos x cosh y − i sin x sinh y','x = π/2: u = 0, v = −sinh y, which covers the whole imaginary axis','x = −π/2: u = 0, v = sinh y, the imaginary axis again']},
 {t:'T',ar:'Computer vision',ctx:'Retina-like log-polar cameras sample images on rings. The inverse map w = eᶻ sends a strip of sensor coordinates to the image.',q:'What is the image of the strip −1 ≤ x ≤ 1?',type:'choice',opts:['The ring e⁻¹ ≤ |w| ≤ e','The strip −1 ≤ u ≤ 1','The disc |w| ≤ e','The ring 1 ≤ |w| ≤ e'],ans:0,see:()=>{go('visual');studioPreset({f:'exp',s:'strip',p1:-1,p2:1});},s:['eᶻ = eˣ(cos y + i sin y): |w| = eˣ, arg w = y','x ≤ 1: |w| ≤ e; x ≥ −1: |w| ≥ e⁻¹','Image: the ring e⁻¹ ≤ |w| ≤ e']},
 /* ---- Bilinear ---- */
 {t:'B',ar:'Visualisation',ctx:'Hyperbolic tree browsers and 360° panorama editors move the view with Möbius (bilinear) transformations, which are fixed once you choose where three points go.',q:'Find the bilinear map sending ∞, i, 0 to 0, i, ∞.',type:'choice',opts:['w = −1/z','w = 1/z','w = iz','w = −z'],ans:0,see:()=>{go('lab');labTab('mob');mobPreset(1);},s:['[w, w₁, w₂, w₃] = [z, z₁, z₂, z₃] with z₁ = ∞, w₃ = ∞: drop those factors','(i − w)/(−w) = (i − z)/i','Cross-multiplying: zw = −1','w = −1/z. Check: ∞ → 0, i → −1/i = i, 0 → ∞']},
 {t:'B',ar:'Visualisation',ctx:'A panorama editor needs the map sending 0, 1, ∞ to −5, −1, 3, and wants to know which points stay put (the fixed points of the camera move).',q:'Find the map and its fixed points.',type:'choice',opts:['w = (3z − 5)/(z + 1); fixed points 1 ± 2i','w = (3z + 5)/(z − 1); fixed points −1 ± 2i','w = (z − 5)/(3z + 1); fixed points ±2i','w = (3z − 5)/(z + 1); fixed points 1 ± i'],ans:0,see:()=>{go('lab');labTab('mob');mobPreset(0);},
  s:['Cross ratio with z₃ = ∞: (−5 − 3)(−1 − w)/((−5 − w)(−1 − 3)) = (1 − z)/(0 − z)','2(1 + w)/(5 + w) = (z − 1)/z','w(z + 1) = 3z − 5, so w = (3z − 5)/(z + 1)','Fixed points: z² + z = 3z − 5, z² − 2z + 5 = 0, z = 1 ± 2i']}
];
const XB=[
 {t:'P',ar:'Computer graphics',ctx:'Rotating a sprite by 90° about the origin is multiplication by i.',q:'Rotate the vertex z = 3 + 4i by 90° anticlockwise.',type:'val',re:-4,im:3,s:['i(3 + 4i) = 3i + 4i² = −4 + 3i']},
 {t:'P',ar:'Quantum computing',ctx:'A qubit has amplitude α = (1 + i)/2 for the state |0⟩.',q:'What is the probability |α|² of measuring |0⟩?',type:'num',fields:['|α|² ='],vals:[.5],s:['|α|² = (½)² + (½)² = ½']},
 {t:'P',ar:'Algorithms (FFT)',ctx:'An 8-point FFT uses the twiddle factor W = e^(−2πi/8).',q:'Find W as a + ib.',type:'val',re:Math.SQRT1_2,im:-Math.SQRT1_2,s:['e^(−iπ/4) = cos(π/4) − i sin(π/4)','= √2/2 − i√2/2 ≈ 0.7071 − 0.7071i']},
 {t:'P',ar:'Computer vision',ctx:'A feature detector returns the gradient direction as z = −1 − i√3.',q:'Find |z| and Arg z in degrees (−180° < Arg ≤ 180°).',type:'num',fields:['|z| =','Arg z ='],vals:[2,-120],s:['|z| = √(1 + 3) = 2','The point is in the third quadrant: Arg z = tan⁻¹(√3) − 180° = 60° − 180° = −120°']},
 {t:'P',ar:'User interfaces',ctx:'A touch screen accepts taps within distance 2 of a button centred at 1 + i, except a dead zone of radius 0.5 in the middle.',q:'Which region is accepted?',type:'choice',opts:['0.5 < |z − (1 + i)| ≤ 2','|z − (1 + i)| ≤ 2','0.5 ≤ |z + 1 + i| < 2','|z| < 2'],ans:0,s:['Distance from 1 + i is |z − (1 + i)|','Outside the dead zone (strict), inside the button (inclusive): 0.5 < |z − (1 + i)| ≤ 2, a ring']},
 {t:'F',ar:'Computer graphics',ctx:'A domain-colouring shader plots f(z) = z³ − z per pixel.',q:'Find u and v.',type:'uv',U:(x,y)=>x**3-3*x*y*y-x,V:(x,y)=>3*x*x*y-y**3-y,s:['z³ = (x³ − 3xy²) + i(3x²y − y³)','Subtract z = x + iy','u = x³ − 3xy² − x, v = 3x²y − y³ − y']},
 {t:'F',ar:'Fractal graphics',ctx:'A Mandelbrot renderer iterates zₙ₊₁ = zₙ² + c with c = −1 + i, starting from z₁ = c.',q:'Compute z₂ = z₁² + c.',type:'val',re:-1,im:-1,s:['(−1 + i)² = 1 − 2i + i² = −2i','z₂ = −2i + (−1 + i) = −1 − i']},
 {t:'F',ar:'Machine learning',ctx:'A complex-valued network uses the "modReLU-like" squashing f(z) = z/(1 + |z|).',q:'Evaluate f(3 + 4i).',type:'val',re:.5,im:2/3,s:['|z| = 5, so f = (3 + 4i)/6','= 0.5 + 0.667i']},
 {t:'L',ar:'Computer graphics',ctx:'A shader uses f = (x³ − 3xy²)/(x² + y²) = Re(z³)/|z|² near the origin.',q:'Does lim (z → 0) f exist?',type:'choice',opts:['Yes, it is 0: |f| ≤ 3|z| → 0','No'],ans:0,s:['|x³ − 3xy²| ≤ |x|(x² + 3y²) ≤ 3|z|³, so |f| ≤ 3|z| → 0','The limit is 0']},
 {t:'L',ar:'Machine learning',ctx:'An attention-score heat map uses f = xy/(x² + y²).',q:'Does lim (z → 0) f exist?',type:'choice',opts:['No: along y = mx it is m/(1 + m²)','Yes, 0','Yes, ½'],ans:0,s:['Along y = mx: m/(1 + m²), depends on m','No limit']},
 {t:'Ct',ar:'Physics engines',ctx:'A soft-body solver uses f = x²y/(x² + y²) with f(0) = 0.',q:'Is f continuous at 0?',type:'choice',opts:['Yes: |f| ≤ |y| → 0','No'],ans:0,s:['x²/(x² + y²) ≤ 1, so |f| ≤ |y|','f → 0 = f(0): continuous']},
 {t:'A',ar:'Machine learning',ctx:'Which activation can be differentiated with ordinary complex derivatives (holomorphic backprop)?',q:'Choose the analytic one.',type:'choice',opts:['f(z) = z² + 1','f(z) = z|z|','f(z) = Re z','f(z) = z̄²'],ans:0,s:['Polynomials in z are entire','z|z|, Re z and z̄² fail the Cauchy–Riemann equations']},
 {t:'A',ar:'Computer graphics',ctx:'A curve-flattening routine needs the derivative of z³.',q:'Enter f′(z) for f = z³.',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>3*(x*x-y*y),V:(x,y)=>6*x*y,s:['f′ = 3z² = 3(x² − y²) + i(6xy)']},
 {t:'D',ar:'Software testing',ctx:'A test suite checks where f = x² + iy² is complex-differentiable.',q:'Where is it differentiable?',type:'choice',opts:['Only on the line y = x','Everywhere','Nowhere','Only at 0'],ans:0,s:['uₓ = 2x, v<sub>y</sub> = 2y: equal when y = x','u<sub>y</sub> = 0 = −vₓ always','Differentiable on y = x only; analytic nowhere (no open set)']},
 {t:'A',ar:'Algorithms',ctx:'A code generator produces f = (x² − y²) + ikxy for a constant k.',q:'For which k is f analytic?',type:'num',fields:['k ='],vals:[2],s:['uₓ = 2x, v<sub>y</sub> = kx: need k = 2','u<sub>y</sub> = −2y, −vₓ = −ky: k = 2 again (then f = z²)']},
 {t:'A',ar:'Signal processing',ctx:'A modulator uses f(z) = e^(iz).',q:'Enter f′(z).',type:'uv',lu:'Re f′(z) =',lv:'Im f′(z) =',U:(x,y)=>-E(-y)*S(x),V:(x,y)=>E(-y)*Co(x),s:['f′ = ie^(iz)','e^(iz) = e^(−y)(cos x + i sin x)','ie^(iz) = −e^(−y) sin x + i e^(−y) cos x']},
 {t:'H',ar:'Robotics',ctx:'A path planner\'s potential u = x³ + axy² must be harmonic.',q:'Find a.',type:'num',fields:['a ='],vals:[-3],s:['uₓₓ = 6x, u<sub>yy</sub> = 2ax','6x + 2ax = 0 for all x gives a = −3 (u = Re z³)']},
 {t:'H',ar:'Image processing',ctx:'An inpainting potential is u = eˣ cos y.',q:'Find its harmonic conjugate v.',type:'conj',lab:'v(x, y) =',G:(x,y)=>E(x)*S(y),s:['f′(z) = uₓ(z, 0) − i u<sub>y</sub>(z, 0) = e^z','f = eᶻ: v = eˣ sin y + constant']},
 {t:'H',ar:'Robotics',ctx:'A navigation potential is u = x³ − 3xy² + y.',q:'Find its harmonic conjugate v.',type:'conj',lab:'v(x, y) =',G:(x,y)=>3*x*x*y-y**3-x,s:['uₓ = 3x² − 3y², u<sub>y</sub> = −6xy + 1','f′(z) = 3z² − i(1), f = z³ − iz','v = Im(z³ − iz) = 3x²y − y³ − x + constant']},
 {t:'H',ar:'Image processing',ctx:'Before using u = x² − y² + 3x to fill a hole in an image, check it is harmonic.',q:'Is it harmonic?',type:'choice',opts:['Yes','No'],ans:0,s:['uₓₓ = 2, u<sub>yy</sub> = −2: sum 0']},
 {t:'Cf',ar:'Image warping',ctx:'A warp w = z³ − 3z folds the image at its critical points.',q:'Find the critical points (any order).',type:'num',fields:['z =','z ='],vals:[1,-1],unordered:true,s:['f′ = 3z² − 3 = 0','z = ±1']},
 {t:'Cf',ar:'Algorithms',ctx:'Newton\'s method for z² = 4 is the iteration z ↦ ½(z + 4/z).',q:'Find its fixed points (any order).',type:'num',fields:['z =','z ='],vals:[2,-2],unordered:true,s:['½(z + 4/z) = z gives z² = 4','z = ±2: the square roots being computed']},
 {t:'Cf',ar:'Fractal graphics',ctx:'Every Mandelbrot orbit starts from the critical point of z² + c.',q:'What is that critical point?',type:'num',fields:['z ='],vals:[0],s:['f′ = 2z = 0 gives z = 0, whatever c is']},
 {t:'Cf',ar:'Dynamical systems',ctx:'A rendering loop iterates w = z/(2 − z).',q:'Find its fixed points (any order).',type:'num',fields:['z =','z ='],vals:[0,1],unordered:true,s:['z/(2 − z) = z gives z = 2z − z², so z² − z = 0','z = 0 and z = 1']},
 {t:'T',ar:'Computer vision',ctx:'A log-polar camera maps sensor coordinates z to image points w = eᶻ.',q:'Which strip of sensor coordinates (with 0 ≤ y < 2π) covers the ring 1 ≤ |w| ≤ e²?',type:'choice',opts:['0 ≤ x ≤ 2','1 ≤ x ≤ e²','0 ≤ x ≤ 1','−2 ≤ x ≤ 2'],ans:0,s:['|w| = eˣ','1 ≤ eˣ ≤ e² gives 0 ≤ x ≤ 2']},
 {t:'T',ar:'Computer graphics',ctx:'An inversion effect is applied to the horizontal line y = 1.',q:'What is its image under w = 1/z?',type:'choice',opts:['The circle with centre (0, −½) and radius ½','The line v = 1','The circle with centre (0, ½) and radius ½','The unit circle'],ans:0,s:['y = −v/(u² + v²) = 1','u² + v² + v = 0','u² + (v + ½)² = ¼']},
 {t:'T',ar:'Computer graphics',ctx:'The transform w = (1 + i)z rotates by 45° and scales by √2.',q:'Where does the corner z = 1 + i of a unit square go?',type:'val',re:0,im:2,s:['(1 + i)(1 + i) = 1 + 2i + i² = 2i']},
 {t:'B',ar:'Visualisation',ctx:'The Cayley map w = (z − i)/(z + i) sends the upper half plane onto the unit disc (used to switch between hyperbolic plane models).',q:'Where does z = 0 go?',type:'val',re:-1,im:0,s:['(0 − i)/(0 + i) = −1']},
 {t:'B',ar:'Visualisation',ctx:'A viewer needs the bilinear map sending 0, 1, ∞ to 0, i, ∞.',q:'Find w(2).',type:'val',re:0,im:2,s:['0 → 0 and ∞ → ∞ force w = kz','1 → i gives k = i, so w = iz','w(2) = 2i']},
 {t:'B',ar:'Visualisation',ctx:'A camera move is w = (2z + 1)/(z + 2).',q:'Find its fixed points (any order).',type:'num',fields:['z =','z ='],vals:[1,-1],unordered:true,s:['z(z + 2) = 2z + 1 gives z² = 1','z = ±1']}
];
const BK={tab:'notes',topic:'all',st:{},ord:{}};
const shuf=n=>{const a=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const bkList=()=>BK.tab==='notes'?NB:XB,bkId=i=>(BK.tab==='notes'?'n':'x')+i;
function sameC(f,g){let ds=[];for(const [x,y] of TP){const b=g(x,y),a=f(x,y);if(!isFinite(b))continue;if(!isFinite(a))return false;ds.push(a-b);}if(ds.length<4)return false;const sc=Math.max(1,...TP.map(([x,y])=>Math.abs(g(x,y))).filter(isFinite));return Math.max(...ds)-Math.min(...ds)<1e-6*sc;}
function bkCtl(q,id){if(q.type==='choice'){const ord=BK.ord[id]||(BK.ord[id]=shuf(q.opts.length));return `<div class="opts">${ord.map(k=>`<label><input type="radio" name="${id}" value="${k}"><span>${q.opts[k]}</span></label>`).join('')}</div>`;}
 if(q.type==='uv')return `<div class="ctl"><label>${q.lu||'u(x, y) ='}<input type="text" id="${id}-a" autocomplete="off" spellcheck="false" placeholder="e.g. x^2 - y^2"></label><label>${q.lv||'v(x, y) ='}<input type="text" id="${id}-b" autocomplete="off" spellcheck="false" placeholder="e.g. 2xy"></label></div><p class="tip">Type x^2, sin(x), cosh(y), e^x; brackets round fractions; leave out i.</p>`;
 if(q.type==='val')return `<div class="ctl"><label>Real part<input type="text" id="${id}-a" autocomplete="off" placeholder="e.g. 2 or 1/5"></label><label>Imaginary part<input type="text" id="${id}-b" autocomplete="off" placeholder="e.g. −1"></label></div>`;
 if(q.type==='conj')return `<div class="ctl"><label>${q.lab}<input type="text" id="${id}-a" autocomplete="off" spellcheck="false" placeholder="any constant is fine"></label></div><p class="tip">Any added constant is accepted. Type x^2, sin(x), cosh(y), e^x.</p>`;
 if(q.type==='num')return `<div class="ctl">${q.fields.map((f,k)=>`<label>${f}<input type="text" id="${id}-n${k}" autocomplete="off" placeholder="number (sqrt, pi allowed)"></label>`).join('')}</div>`;
 if(q.type==='proof')return `<p class="tip">Write the argument on paper first, then compare with the solution and mark yourself.</p>`;return '';}
function bkCard(q,i){const id=bkId(i);return `<div class="card q" id="bk-${id}"><div class="meta"><span class="tag">${BTOP[q.t]}</span><span class="tag intermediate">CS: ${q.ar}</span>${BK.tab==='notes'?'<span class="tag">From the notes</span>':'<span class="tag easy">Extra practice</span>'}</div>
 <p><b>${BK.tab==='notes'?'N':'P'}${i+1}.</b> <span class="tip" style="color:var(--blue)">Application.</span> ${q.ctx}</p><p><b>Task:</b> ${q.q}</p>${bkCtl(q,id)}
 <div class="row">${q.type==='proof'?`<button data-bk="${i}" data-a="sol">Show solution</button><button class="primary" data-bk="${i}" data-a="got">I could do it</button><button data-bk="${i}" data-a="miss">I need to revise</button>`:`<button class="primary" data-bk="${i}" data-a="submit">Submit</button><button data-bk="${i}" data-a="retry">Try again</button><button data-bk="${i}" data-a="sol">Show solution</button>`}${q.see?`<button data-bk="${i}" data-a="see">See it</button>`:''}</div>
 <div class="fb" id="bk-${id}-fb" aria-live="polite"></div><div class="sol" id="bk-${id}-sol" hidden><b>Solution</b><ol class="steps">${q.s.map(s=>`<li>${s}</li>`).join('')}</ol></div></div>`;}
function bkCheck(q,id){const v=k=>($('#'+id+'-'+k)||{}).value||'';
 if(q.type==='choice'){const r=$(`input[name=${id}]:checked`);if(!r)return {err:'Choose an option first.'};const k=+r.value,ok=k===q.ans;return {ok,msg:`<p class="${ok?'ok':'bad'}">${ok?'Correct.':'Not quite.'} ${q.why?q.why[k]:ok?'':'Open the solution to see the working.'}</p>`};}
 if(q.type==='uv'){const a=tryParse(v('a')),b=tryParse(v('b'));const okA=!!a.f&&same(a.f,q.U),okB=!!b.f&&same(b.f,q.V),L=q.lu?['Re f′','Im f′']:['u','v'];
  if(okA&&okB)return {ok:true,msg:'<p class="ok">Correct.</p>'};if(a.f&&b.f&&same(a.f,q.V)&&same(b.f,q.U))return {ok:false,msg:'<p class="bad">You have swapped the two parts.</p>'};
  return {ok:false,msg:[[a,okA,L[0],q.V],[b,okB,L[1],q.V]].map(([p,ok,nm],k)=>p.err?`<p class="bad">${nm} ${esc(p.err)}.</p>`:ok?`<p class="ok">${nm} is correct.</p>`:k===1&&same(x=>0,()=>0)&&p.f&&same((x,y)=>-p.f(x,y),q.V)?`<p class="bad">${nm} has the wrong sign: check i² = −1.</p>`:`<p class="bad">${nm} is not right yet.</p>`).join('')};}
 if(q.type==='val'){const a=numVal(v('a')),b=numVal(v('b'));if(a.err||b.err)return {err:'Enter both parts as numbers (use 0 for a missing part).'};const okA=Math.abs(a.v-q.re)<.005,okB=Math.abs(b.v-q.im)<.005;
  if(okA&&okB)return {ok:true,msg:`<p class="ok">Correct: ${cfrac(q.re,q.im)}.</p>`};if(Math.abs(a.v-q.im)<.005&&Math.abs(b.v-q.re)<.005&&q.re!==q.im)return {ok:false,msg:'<p class="bad">You have swapped the real and imaginary parts.</p>'};
  return {ok:false,msg:(okA?'<p class="ok">Real part correct.</p>':'<p class="bad">Real part not right yet.</p>')+(okB?'<p class="ok">Imaginary part correct.</p>':Math.abs(b.v+q.im)<.005&&q.im?'<p class="bad">Imaginary part has the wrong sign.</p>':'<p class="bad">Imaginary part not right yet.</p>')};}
 if(q.type==='conj'){const a=tryParse(v('a'));if(a.err)return {ok:false,msg:`<p class="bad">Your answer ${esc(a.err)}.</p>`};if(sameC(a.f,q.G))return {ok:true,msg:'<p class="ok">Correct (up to a constant).</p>'};
  if(sameC((x,y)=>-a.f(x,y),q.G))return {ok:false,msg:'<p class="bad">Sign error: you have the negative of the answer. Recheck the Milne-Thomson formula.</p>'};return {ok:false,msg:'<p class="bad">Not right yet. Use Milne-Thomson: put y = 0 and x = z in the formula for f′(z).</p>'};}
 if(q.type==='num'){const vals=q.fields.map((f,k)=>numVal(v('n'+k)));if(vals.some(r=>r.err))return {err:'Enter every value as a number.'};const got=vals.map(r=>r.v),want=q.vals.slice();
  let ok;if(q.unordered){const g=got.slice().sort((a,b)=>a-b),w=want.slice().sort((a,b)=>a-b);ok=g.every((x,k)=>Math.abs(x-w[k])<.005);}else ok=got.every((x,k)=>Math.abs(x-want[k])<.005);
  return {ok,msg:ok?'<p class="ok">Correct.</p>':'<p class="bad">Not right yet. Try again or open the solution.</p>'};}}
function bkAct(i,a){const q=bkList()[i],id=bkId(i),card=$('#bk-'+id),fb=$('#'+'bk-'+id+'-fb'),so=$('#bk-'+id+'-sol'),st=BK.st[id]||(BK.st[id]={});
 if(a==='submit'){if(st.ok)return;const r=bkCheck(q,id);if(r.err){fb.innerHTML=`<p class="bad">${r.err}</p>`;return;}st.tried=true;st.ok=r.ok;fb.innerHTML=r.msg+(r.ok?'':'<p class="tip">Press Try again, or open the solution.</p>');card.classList.toggle('done-right',r.ok);card.classList.toggle('done-wrong',!r.ok);}
 if(a==='retry'){if(st.ok)return;card.querySelectorAll('input[type=radio]').forEach(r=>r.checked=false);card.querySelectorAll('input[type=text]').forEach(t=>t.value='');fb.innerHTML='';card.classList.remove('done-wrong');}
 if(a==='sol'){so.hidden=!so.hidden;card.querySelector('[data-a=sol]').textContent=so.hidden?'Show solution':'Hide solution';}
 if(a==='got'||a==='miss'){st.tried=true;st.ok=a==='got';so.hidden=false;card.querySelector('[data-a=sol]').textContent='Hide solution';fb.innerHTML=st.ok?'<p class="ok">Marked as done.</p>':'<p class="bad">Marked for revision. Work through the solution, then try again later.</p>';card.classList.toggle('done-right',st.ok);card.classList.toggle('done-wrong',!st.ok);}
 if(a==='see')q.see();bkProgress();}
function bkProgress(){const L=bkList(),cnt=t=>{let tot=0,ok=0;L.forEach((q,i)=>{if(t!=='all'&&q.t!==t)return;tot++;if((BK.st[bkId(i)]||{}).ok)ok++;});return [ok,tot];};
 $$('#bk-topics [data-tp]').forEach(b=>{const [o,t]=cnt(b.dataset.tp);b.querySelector('small').textContent=` ${o}/${t}`;b.style.display=t?'':'none';});const [o,t]=cnt('all');$('#bk-prog').textContent=`Solved ${o} of ${t} in this tab`;}
function bkRender(){$$('#bk-tabs [data-bt]').forEach(b=>b.classList.toggle('on',b.dataset.bt===BK.tab));const L=bkList();
 $('#bk-topics').innerHTML=`<button data-tp="all" class="${BK.topic==='all'?'on':''}">All topics<small></small></button>`+Object.entries(BTOP).map(([k,v])=>`<button data-tp="${k}" class="${BK.topic===k?'on':''}">${v}<small></small></button>`).join('');
 const groups=Object.keys(BTOP).filter(k=>BK.topic==='all'||BK.topic===k).map(k=>{const items=L.map((q,i)=>[q,i]).filter(([q])=>q.t===k);if(!items.length)return '';return `<h3 style="margin:22px 0 10px">${BTOP[k]} <span class="tip">(${items.length})</span></h3>`+items.map(([q,i])=>bkCard(q,i)).join('');}).join('');
 $('#bk-list').innerHTML=groups;L.forEach((q,i)=>{const st=BK.st[bkId(i)];if(st&&st.tried){const c=$('#bk-'+bkId(i));if(c){c.classList.add(st.ok?'done-right':'done-wrong');$('#bk-'+bkId(i)+'-fb').innerHTML=st.ok?'<p class="ok">Solved earlier.</p>':'<p class="bad">Attempted earlier; not solved yet.</p>';}}});
 if(SHOWSOL)bkShowAll(true);bkProgress();}
function bkShowAll(on){$$('#bk-list .sol').forEach(s=>s.hidden=!on);$$('#bk-list [data-a=sol]').forEach(b=>b.textContent=on?'Hide solution':'Show solution');}
function bkInit(){$('#bk-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-bt]');if(b){BK.tab=b.dataset.bt;BK.topic='all';bkRender();}});
 $('#bk-topics').addEventListener('click',e=>{const b=e.target.closest('[data-tp]');if(b){BK.topic=b.dataset.tp;bkRender();}});
 $('#bk-list').addEventListener('click',e=>{const b=e.target.closest('[data-bk]');if(b)bkAct(+b.dataset.bk,b.dataset.a);});
 $('#bk-list').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type==='text'){const c=e.target.closest('.q');const btn=c&&c.querySelector('[data-a=submit]');if(btn){e.preventDefault();bkAct(+btn.dataset.bk,'submit');}}});
 $('#bk-n').textContent=NB.length;$('#bk-x').textContent=XB.length;bkRender();}
function bkReset(){BK.st={};BK.ord={};BK.tab='notes';BK.topic='all';bkRender();}

/* ---------- Question Lab ---------- */
const pick=a=>a[Math.floor(Math.random()*a.length)];
const VALBANK=[
 {l:'z²',f:X.sq,u:'x² − y²',v:'2xy'},{l:'z² + 3z + 2',f:z=>X.add(X.add(X.sq(z),X.sc(z,3)),[2,0]),u:'x² − y² + 3x + 2',v:'2xy + 3y'},
 {l:'1/z',f:X.inv,u:'x/(x² + y²)',v:'−y/(x² + y²)'},{l:'1/(1 + z)',f:z=>X.inv([1+z[0],z[1]]),u:'(1 + x)/((1 + x)² + y²)',v:'−y/((1 + x)² + y²)'},
 {l:'z³',f:z=>X.mul(z,X.sq(z)),u:'x³ − 3xy²',v:'3x²y − y³'},{l:'z z̄',f:z=>[z[0]*z[0]+z[1]*z[1],0],u:'x² + y²',v:'0'},
 {l:'iz²',f:z=>X.mul([0,1],X.sq(z)),u:'−2xy',v:'x² − y²'},{l:'5z + 3',f:z=>X.add(X.sc(z,5),[3,0]),u:'5x + 3',v:'5y'}];
const ZP=[[1,1],[1,-1],[2,1],[0,1],[-1,2],[2,-1],[1,2],[-1,-1],[0,-2],[3,1]];
function svgRegion(kind){const W=160,H=120,ox=80,oy=60,s=20;let sh='',bd='';
 const L=(x1,y1,x2,y2,d)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#FFD84D" stroke-width="2.5" ${d?'stroke-dasharray="6 4"':''}/>`;
 if(kind==='above')sh=`<rect x="0" y="0" width="${W}" height="${oy-s}" fill="rgba(88,196,221,.35)"/>`,bd=L(0,oy-s,W,oy-s,1);
 if(kind==='below')sh=`<rect x="0" y="${oy-s}" width="${W}" height="${H-oy+s}" fill="rgba(88,196,221,.35)"/>`,bd=L(0,oy-s,W,oy-s,1);
 if(kind==='right')sh=`<rect x="${ox+s}" y="0" width="${W-ox-s}" height="${H}" fill="rgba(88,196,221,.35)"/>`,bd=L(ox+s,0,ox+s,H,1);
 if(kind==='aboveSolid')sh=`<rect x="0" y="0" width="${W}" height="${oy-s}" fill="rgba(88,196,221,.35)"/>`,bd=L(0,oy-s,W,oy-s,0);
 return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="#0b0b0c"/>${sh}<line x1="0" y1="${oy}" x2="${W}" y2="${oy}" stroke="rgba(255,255,255,.55)"/><line x1="${ox}" y1="0" x2="${ox}" y2="${H}" stroke="rgba(255,255,255,.55)"/>${bd}<text x="${ox+s-3}" y="${oy+14}" fill="#9d9da4" font-size="11">1</text><text x="${ox+4}" y="${oy-s+4}" fill="#9d9da4" font-size="11">i</text></svg>`;}
const linf=(a,b)=>{const A=a===1?'z':a===-1?'−z':n(a)+'z';return b?A+(b<0?' − ':' + ')+Math.abs(b):A;};
const sgn=d=>d?(d<0?'− '+(Math.abs(d)===1?'':Math.abs(d)):'+ '+(d===1?'':d)):'+ 0';
const sgnc=c=>c<0?'− '+Math.abs(c):'+ '+c;
const quadf=(B,Cc)=>'z²'+(B?(B<0?' − ':' + ')+(Math.abs(B)===1?'':Math.abs(B))+'z':'')+(Cc?(Cc<0?' − ':' + ')+Math.abs(Cc):'');
const QS=[
 {type:'mcq',lv:'easy',c:'Complex numbers',q:'What is <span class="m">i²³</span>?',opts:['−i','i','−1','1'],ans:0,why:['23 = 4 × 5 + 3, so i²³ = i³ = −i.','i is i¹. The remainder of 23 on division by 4 is 3, not 1.','−1 is i², which would need remainder 2.','1 is i⁴, which would need remainder 0.']},
 {type:'num',lv:'easy',c:'Polar form',gen(){const p=pick([[-3,4],[1,-1],[-2,-2],[0,3],[3,-4],[-1,1],[-4,-3],[2,2]]);return {a:p[0],b:p[1]};},
  q:p=>`For <span class="m">z = ${cf(p.a,p.b)}</span>, find <span class="m">|z|</span> and the principal argument <span class="m">Arg z</span> in degrees (<span class="m">−180° &lt; Arg z ≤ 180°</span>).`,fields:['|z| =','Arg z (degrees) ='],
  check(p,v){const r=Math.hypot(p.a,p.b),th=Math.atan2(p.b,p.a)*180/PI,okR=Math.abs(v[0]-r)<.02,okT=Math.abs(v[1]-th)<.6;let m=[];m.push(okR?'<p class="ok">|z| is correct.</p>':'<p class="bad">|z| is not right: |z| = √(x² + y²).</p>');
   if(okT)m.push('<p class="ok">Arg z is correct.</p>');else{const naive=p.a?Math.atan(p.b/p.a)*180/PI:90;m.push(Math.abs(v[1]-naive)<.6&&p.a<0?'<p class="bad">That is tan⁻¹(y/x). z is in the left half plane, so add or subtract 180° to reach the right quadrant.</p>':'<p class="bad">Arg z is not right. Sketch the point first to see its quadrant.</p>');}return {ok:okR&&okT,msg:m.join('')};},
  sol:p=>{const r=Math.hypot(p.a,p.b),th=Math.atan2(p.b,p.a);const sq=v=>v<0?'('+n(v)+')²':n(v)+'²';return `|z| = √(${sq(p.a)} + ${sq(p.b)}) = √${n(p.a*p.a+p.b*p.b)} = ${n(r,3)}. The point (${n(p.a)}, ${n(p.b)}) is ${p.a>0?'right of the imaginary axis':p.a<0?'left of the imaginary axis':'on the imaginary axis'}${p.a<0&&p.b!==0?', so Arg z = tan⁻¹(y/x) '+(p.b>0?'+':'−')+' 180°':''}. Arg z = ${deg(th)}.`;}},
 {type:'mcq',lv:'easy',c:'Regions',q:'Which description matches <span class="m">1 &lt; |z − i| ≤ 3</span>?',opts:['A ring centred at i; the inner circle (radius 1) is excluded and the outer circle (radius 3) is included','A ring centred at −i, both circles included','A disc of radius 3 centred at i, with only the point i removed','A ring centred at i; the inner circle is included and the outer circle excluded'],ans:0,
  why:['|z − i| is the distance from i; "1 <" excludes the inner circle and "≤ 3" includes the outer one.','|z − i| measures distance from +i, not −i, and "<" excludes the inner circle.','Points within distance 1 of i are excluded too, not just i itself.','The strict sign is on the inner circle, so that circle is the excluded one.']},
 {type:'diagram',lv:'easy',c:'Regions',q:'Which picture shows <span class="m">Im z &gt; 1</span>? (Dashed boundary: not included.)',opts:['above','below','right','aboveSolid'],ans:0,labels:['A','B','C','D'],
  why:['Im z > 1 means y > 1: everything above the line y = 1, with the line itself excluded (dashed).','This is Im z < 1, below the line.','This is Re z > 1, to the right of x = 1.','The solid line is included, so this is Im z ≥ 1.']},
 {type:'num',lv:'easy',c:'Complex functions',gen(){let q,z,w;do{q=pick(VALBANK);z=pick(ZP);w=q.f(z);}while(!fin(w)||X.abs(w)>20);return {q,z};},
  q:p=>`Find the value of <span class="m">f(z) = ${p.q.l}</span> at <span class="m">z₀ = ${cf(p.z[0],p.z[1])}</span>. Enter the real and imaginary parts (fractions like 1/5 are fine).`,fields:['Real part a =','Imaginary part b ='],
  check(p,v){const w=p.q.f(p.z),okA=Math.abs(v[0]-w[0])<.005,okB=Math.abs(v[1]-w[1])<.005;const m=[];
   if(!okA&&!okB&&Math.abs(v[0]-w[1])<.005&&Math.abs(v[1]-w[0])<.005)return {ok:false,msg:'<p class="bad">You have swapped the real and imaginary parts.</p>'};
   m.push(okA?'<p class="ok">Real part correct.</p>':'<p class="bad">Real part not right yet.</p>');m.push(okB?'<p class="ok">Imaginary part correct.</p>':Math.abs(v[1]+w[1])<.005&&w[1]?'<p class="bad">Imaginary part has the wrong sign. Check where i² = −1 was used.</p>':'<p class="bad">Imaginary part not right yet.</p>');return {ok:okA&&okB,msg:m.join('')};},
  sol:p=>{const w=p.q.f(p.z);return `Here x = ${n(p.z[0])}, y = ${n(p.z[1])}. For f = ${p.q.l}: u = ${p.q.u} = ${frac(w[0])}, v = ${p.q.v} = ${frac(w[1])}. So f(z₀) = ${cfrac(w[0],w[1])}.`;}},
 {type:'fill',lv:'intermediate',c:'Complex functions',q:'For <span class="m">f(z) = z³</span>, the real part is <span class="m">u(x, y) =</span> ______.',ph:'e.g. x^3 - 3x y^2',
  check(s){const p=tryParse(s);if(p.err)return {ok:false,msg:`<p class="bad">Your answer ${esc(p.err)}.</p>`};const U=(x,y)=>x**3-3*x*y*y,V=(x,y)=>3*x*x*y-y**3;if(same(p.f,U))return {ok:true,msg:'<p class="ok">Correct: u = x³ − 3xy².</p>'};
   if(same(p.f,V))return {ok:false,msg:'<p class="bad">That is v, the imaginary part.</p>'};if(same(p.f,(x,y)=>x**3+3*x*y*y))return {ok:false,msg:'<p class="bad">Sign error: (iy)² = −y², so 3x(iy)² = −3xy².</p>'};return {ok:false,msg:'<p class="bad">Not right yet. Expand (x + iy)³ term by term.</p>'};},
  sol:'(x + iy)³ = x³ + 3x²(iy) + 3x(iy)² + (iy)³ = x³ + 3ix²y − 3xy² − iy³. So u = x³ − 3xy² and v = 3x²y − y³.'},
 {type:'fill',lv:'intermediate',c:'Complex functions',q:'For <span class="m">f(z) = e<sup>z</sup></span>, the imaginary part is <span class="m">v(x, y) =</span> ______.',ph:'e.g. e^x sin(y)',
  check(s){const p=tryParse(s);if(p.err)return {ok:false,msg:`<p class="bad">Your answer ${esc(p.err)}.</p>`};if(same(p.f,(x,y)=>Math.exp(x)*Math.sin(y)))return {ok:true,msg:'<p class="ok">Correct: v = eˣ sin y.</p>'};
   if(same(p.f,(x,y)=>Math.exp(x)*Math.cos(y)))return {ok:false,msg:'<p class="bad">That is u, the real part.</p>'};return {ok:false,msg:'<p class="bad">Not right yet. Write e^(x + iy) = eˣ · e^(iy) and use Euler\'s formula.</p>'};},
  sol:'eᶻ = e^(x + iy) = eˣ(cos y + i sin y), so u = eˣ cos y and v = eˣ sin y.'},
 {type:'mcq',lv:'intermediate',c:'Limits',q:'Along the path <span class="m">y = mx²</span>, the function <span class="m">x²y/(x⁴ + y²)</span> tends to:',opts:['m/(1 + m²)','0','m','1/(1 + m²)'],ans:0,
  why:['Substituting y = mx² gives mx⁴/(x⁴ + m²x⁴) = m/(1 + m²). It depends on m, so the limit at 0 does not exist.','0 is what straight lines give. On parabolas the x⁴ terms cancel exactly.','The denominator x⁴ + m²x⁴ still has the factor (1 + m²).','The numerator has a factor m from y = mx².']},
 {type:'tf',lv:'intermediate',c:'Differentiability',q:'True or false: every continuous function of <span class="m">z</span> is differentiable.',ans:false,
  why:{t:'Not so. z̄ is continuous everywhere but differentiable nowhere: the difference quotient Δz̄/Δz depends on the direction.',f:'Correct: z̄ is continuous everywhere but differentiable nowhere. Differentiable implies continuous, not the other way round.'}},
 {type:'tf',lv:'challenging',c:'Cauchy–Riemann equations',q:'True or false: if <span class="m">u</span> and <span class="m">v</span> satisfy the Cauchy–Riemann equations at <span class="m">z₀</span>, then <span class="m">f</span> is differentiable at <span class="m">z₀</span>.',ans:false,
  why:{t:'Not so. f = √|xy| satisfies CR at 0 (all four partials are 0) but is not differentiable there. You also need continuous partial derivatives.',f:'Correct. CR are necessary, not sufficient. √|xy| satisfies them at 0 without being differentiable; continuity of the partials is the missing condition.'}},
 {type:'mcq',lv:'intermediate',c:'Analytic functions',q:'Which function is analytic everywhere?',opts:['eᶻ','z̄','|z|²','z + z̄'],ans:0,
  why:['u = eˣ cos y, v = eˣ sin y satisfy CR everywhere with continuous partials.','u = x, v = −y: uₓ = 1 but v<sub>y</sub> = −1. CR fail everywhere.','u = x² + y², v = 0: CR hold only at 0, so it is differentiable there but analytic nowhere.','u = 2x, v = 0: uₓ = 2 but v<sub>y</sub> = 0.']},
 {type:'num',lv:'intermediate',c:'Harmonic functions',gen(){return {k:pick([2,3,-1,4,-5,6]),m:pick([1,2,-3,5])};},q:p=>`Find the value of <span class="m">a</span> that makes <span class="m">u = ax² ${p.k<0?'−':'+'} ${Math.abs(p.k)===1?'':Math.abs(p.k)}y² ${p.m<0?'−':'+'} ${Math.abs(p.m)===1?'':Math.abs(p.m)}xy</span> harmonic.`,fields:['a ='],
  check(p,v){const ok=Math.abs(v[0]+p.k)<.005;return {ok,msg:ok?'<p class="ok">Correct.</p>':Math.abs(v[0]-p.k)<.005?'<p class="bad">Sign: uₓₓ + u<sub>yy</sub> = 2a + 2(coefficient of y²) must be 0.</p>':'<p class="bad">Not right yet. Compute uₓₓ and u<sub>yy</sub>.</p>'};},
  sol:p=>`uₓₓ = 2a, u<sub>yy</sub> = ${n(2*p.k)} (the xy term contributes nothing). 2a + ${n(2*p.k)} = 0 gives a = ${n(-p.k)}.`},
 {type:'mcq',lv:'intermediate',c:'Harmonic functions',q:'Which function is harmonic?',opts:['x³ − 3xy²','x² + y²','x³ + y³','eˣ sin x'],ans:0,
  why:['uₓₓ = 6x and u<sub>yy</sub> = −6x add to 0. It is Re(z³).','uₓₓ + u<sub>yy</sub> = 2 + 2 = 4 ≠ 0.','uₓₓ + u<sub>yy</sub> = 6x + 6y, not 0 everywhere.','It depends on x only, and its second derivative 2eˣ cos x is not 0.']},
 {type:'tf',lv:'intermediate',c:'Harmonic conjugate',q:'True or false: if <span class="m">v</span> is a harmonic conjugate of <span class="m">u</span>, then <span class="m">u</span> is a harmonic conjugate of <span class="m">v</span>.',ans:false,
  why:{t:'Not so. If u + iv is analytic, then v − iu = −i(u + iv) is analytic, so the conjugate of v is −u. (The notes say "vice versa", which needs this correction.)',f:'Correct: the harmonic conjugate of v is −u, because v − iu = −i(u + iv) is analytic.'}},
 {type:'fill',lv:'challenging',c:'Milne-Thomson method',q:'For <span class="m">u = x² − y² − y</span>, Milne-Thomson gives <span class="m">f′(z) = 2z + i</span>, so <span class="m">f(z) = z² + iz + c</span>. The harmonic conjugate is <span class="m">v(x, y) =</span> ______ (take the constant as 0).',ph:'e.g. 2xy + x',
  check(s){const p=tryParse(s);if(p.err)return {ok:false,msg:`<p class="bad">Your answer ${esc(p.err)}.</p>`};if(same(p.f,(x,y)=>2*x*y+x))return {ok:true,msg:'<p class="ok">Correct: v = 2xy + x.</p>'};
   if(same(p.f,(x,y)=>x*x-y*y-y))return {ok:false,msg:'<p class="bad">That is u again. Take the imaginary part of z² + iz.</p>'};if(same(p.f,(x,y)=>2*x*y-x))return {ok:false,msg:'<p class="bad">Sign: Im(iz) = Im(ix − y) = x.</p>'};return {ok:false,msg:'<p class="bad">Not right yet. Expand z² + iz with z = x + iy.</p>'};},
  sol:'z² + iz = (x² − y² + 2ixy) + (ix − y) = (x² − y² − y) + i(2xy + x). The real part is u (check), and v = 2xy + x.'},
 {type:'match',lv:'intermediate',c:'Bilinear transformations',q:'Match each map with its type.',left:['w = z + 2 − i','w = e^(iπ/4) z','w = 3z','w = 1/z'],right:['Translation','Rotation','Magnification','Inversion'],
  why:'z + b shifts every point by b; e^(iθ)z turns by θ without stretching; kz (k > 0 real) stretches by k; 1/z is inversion. Every bilinear map is built from these four.'},
 {type:'match',lv:'challenging',c:'Standard transformations',q:'Match each curve or region with its image.',left:['x = 1 under w = 1/z','−1 ≤ x ≤ 1 under w = eᶻ','x = π/2 under w = sin z','|z − 2i| = 2 under w = 1/z'],right:['Circle through 0, centre (½, 0)','Ring e⁻¹ ≤ |w| ≤ e','Ray u ≥ 1 on the real axis','Line v = −¼'],
  why:'1/z: x = u/(u² + v²) = 1 gives u² + v² − u = 0. eᶻ: |w| = eˣ. sin z: u = cosh y ≥ 1, v = 0. The circle |z − 2i| = 2 passes through 0, so its image is a line: 1 + 4v = 0.'},
 {type:'click',lv:'challenging',c:'Critical points',q:'Click a critical point of <span class="m">f(z) = z³ − 3z</span> on the plane.',
  check(p){const near=(a,b)=>Math.hypot(p[0]-a,p[1]-b)<.3;if(near(1,0)||near(-1,0))return {ok:true,msg:'<p class="ok">Correct: f′(z) = 3z² − 3 = 0 at z = ±1.</p>'};
   if(near(0,0)||near(Math.sqrt(3),0)||near(-Math.sqrt(3),0))return {ok:false,msg:'<p class="bad">That is a zero of f, not of f′. Critical points solve f′(z) = 0.</p>'};return {ok:false,msg:`<p class="bad">At ${cf(p,2)}, f′(z) = ${cf(X.sub(X.sc(X.sq(p),3),[3,0]),2)} ≠ 0.</p>`};},
  sol:'f′(z) = 3z² − 3 = 0 gives z² = 1, so z = 1 or z = −1. At these points the map is not conformal.'},
 {type:'num',lv:'challenging',c:'Fixed points',gen(){let a,p,q,d,b;do{p=pick([-3,-2,-1,1,2,3,4]);q=pick([-4,-2,-1,0,1,3,5]);a=pick([1,2,3,-1]);d=a-(p+q);b=-p*q;}while(p===q||a*d-b===0);return {a,b,d,p,q};},
  q:o=>`Find the two fixed points of <span class="m">w = (${linf(o.a,o.b)})/(${linf(1,o.d)})</span>. Enter them in either order.`,fields:['z =','z ='],
  check(o,v){const A=[o.p,o.q],ok=(Math.abs(v[0]-A[0])<.005&&Math.abs(v[1]-A[1])<.005)||(Math.abs(v[0]-A[1])<.005&&Math.abs(v[1]-A[0])<.005);return {ok,msg:ok?'<p class="ok">Correct.</p>':'<p class="bad">Not right yet. Set w = z and clear the denominator.</p>'};},
  sol:o=>`Set w = z: z(${linf(1,o.d)}) = ${linf(o.a,o.b)}, so z² ${sgn(o.d)}z = ${linf(o.a,o.b)}, giving ${quadf(o.d-o.a,-o.b)} = 0 = (z ${sgnc(-o.p)})(z ${sgnc(-o.q)}). The fixed points are z = ${n(o.p)} and z = ${n(o.q)}.`},
 {type:'mcq',lv:'challenging',c:'Conformal mapping',q:'At which points is <span class="m">w = z² + 1/z²</span> not conformal?',opts:['z = ±1 and z = ±i (and z = 0, where w is not defined)','z = 0 only','z = ±1 only','Nowhere: it is analytic'],ans:0,
  why:['f′(z) = 2z − 2/z³ = 0 gives z⁴ = 1, so z = ±1, ±i. Conformality fails where f′ = 0.','At 0 the function is not even defined; the critical points come from f′ = 0.','z⁴ = 1 has four roots, not two.','Analytic is not enough: conformality also needs f′ ≠ 0.']},
 {type:'num',lv:'intermediate',c:'Application: AC circuits',gen(){const p=pick([[30,40],[60,80],[50,120],[90,120],[24,7],[20,21]]);return {R:p[0],X:p[1]*pick([1,-1])};},
  q:p=>`A series circuit has <span class="m">R = ${p.R} Ω</span> and net reactance <span class="m">X = X<sub>L</sub> − X<sub>C</sub> = ${n(p.X)} Ω</span>. Find <span class="m">|Z|</span> in ohms and the phase angle <span class="m">φ = Arg Z</span> in degrees.`,fields:['|Z| (Ω) =','φ (degrees) ='],
  check(p,v){const m=Math.hypot(p.R,p.X),ph=Math.atan2(p.X,p.R)*180/PI,ok1=Math.abs(v[0]-m)<.05,ok2=Math.abs(v[1]-ph)<.6;return {ok:ok1&&ok2,msg:(ok1?'<p class="ok">|Z| correct.</p>':'<p class="bad">|Z| = √(R² + X²).</p>')+(ok2?'<p class="ok">φ correct.</p>':Math.abs(v[1]+ph)<.6?'<p class="bad">Sign: φ has the sign of X.</p>':'<p class="bad">φ = tan⁻¹(X/R).</p>')};},
  sol:p=>`Z = ${p.R} ${p.X<0?'−':'+'} ${Math.abs(p.X)}i. |Z| = √(${p.R}² + ${p.X}²) = ${n(Math.hypot(p.R,p.X),2)} Ω. φ = tan⁻¹(${n(p.X)}/${p.R}) = ${deg(Math.atan2(p.X,p.R))}: ${p.X>0?'inductive, current lags':'capacitive, current leads'}.`},
 {type:'mcq',lv:'intermediate',c:'Application: bilinear maps',q:'A 50 Ω cable feeds an antenna whose impedance is exactly 50 Ω. The reflection coefficient <span class="m">Γ = (Z − 50)/(Z + 50)</span> is:',opts:['0: nothing is reflected','1: everything is reflected','−1: everything is reflected, inverted','0.5'],ans:0,
  why:['Z − 50 = 0, so Γ = 0: the centre of the Smith chart, a perfect match.','Γ = 1 needs Z → ∞ (an open circuit).','Γ = −1 needs Z = 0 (a short circuit).','|Γ| = 0.5 would need a mismatch, such as Z = 150 Ω.']},
 {type:'mcq',lv:'challenging',c:'Higher-order thinking',q:'<span class="m">f = u + iv</span> is analytic on a domain and <span class="m">|f|</span> is constant there. What follows?',opts:['f is constant','u is constant, but v need not be','f′(z) = 1 everywhere','Nothing in general'],ans:0,
  why:['Differentiate u² + v² = c and use CR: (u² + v²)uₓ = 0 and (u² + v²)u<sub>y</sub> = 0, so all partials vanish and f is constant (shown in the notes).','CR tie u and v together: if u is constant, so is v.','A constant function has f′ = 0.','The CR equations force much more than for an arbitrary function.']},
 {type:'fill',lv:'challenging',c:'Higher-order thinking',q:'<span class="m">w = z²</span> doubles angles at its critical point <span class="m">z = 0</span>. By what factor does <span class="m">w = z³</span> multiply angles at <span class="m">z = 0</span>? ______',ph:'a number',num:true,
  check(s){const r=numVal(s);if(r.err)return {ok:false,msg:`<p class="bad">Your answer ${esc(r.err)}.</p>`};return Math.abs(r.v-3)<.005?{ok:true,msg:'<p class="ok">Correct: arg(z³) = 3 arg z, so angles at 0 are tripled.</p>'}:{ok:false,msg:'<p class="bad">Write z = re^(iθ): then z³ = r³e^(3iθ).</p>'};},
  sol:'z = re^(iθ) gives z³ = r³e^(3iθ): a ray at angle θ goes to a ray at 3θ, so angles at 0 are multiplied by 3. In general, if the first n − 1 derivatives vanish at z₀ and the n-th does not, angles there are multiplied by n.'},
 {type:'mcq',lv:'challenging',c:'Higher-order thinking',q:'Can <span class="m">u = x² + y²</span> be the real part of an analytic function?',opts:['No, because uₓₓ + u<sub>yy</sub> = 4 ≠ 0','Yes, it is the real part of z²','Yes, it is the real part of |z|²','No, because u is never negative'],ans:0,
  why:['The real part of an analytic function must be harmonic, and this u is not.','Re(z²) = x² − y², not x² + y².','|z|² is not analytic (CR hold only at 0).','Sign has nothing to do with it; the test is Laplace\'s equation.']}
];
const QSt=QS.map(()=>({p:null,status:'',first:null,tries:0,click:null,sol:false}));
const QFIGS={};let QFILTER='all',SHOWSOL=false;
const TYPES={mcq:'Multiple choice',tf:'True or false',fill:'Fill in the blank',num:'Numerical',match:'Match the following',diagram:'Diagram',click:'Click on the figure'};
function qGen(i){const q=QS[i];if(q.gen)QSt[i].p=q.gen();}
function qBody(i){const q=QS[i],s=QSt[i],p=s.p,txt=typeof q.q==='function'?q.q(p):q.q;let ctl='';
 const ord=(q.type==='mcq'||q.type==='diagram')?(s.mo||(s.mo=shuf(q.opts.length))):null;
 if(q.type==='mcq')ctl=`<div class="opts">${ord.map(k=>`<label><input type="radio" name="q${i}" value="${k}"><span>${q.opts[k]}</span></label>`).join('')}</div>`;
 if(q.type==='tf')ctl=`<div class="opts" style="grid-template-columns:1fr 1fr">${['True','False'].map((o,k)=>`<label><input type="radio" name="q${i}" value="${k}"><span>${o}</span></label>`).join('')}</div>`;
 if(q.type==='diagram')ctl=`<div class="thumbs">${ord.map((k,pos)=>`<label><input type="radio" name="q${i}" value="${k}">${svgRegion(q.opts[k])}<span>${q.labels[pos]}</span></label>`).join('')}</div>`;
 if(q.type==='fill')ctl=`<div class="row"><input type="text" id="q${i}-in" placeholder="${q.ph||''}" style="flex:1" autocomplete="off" spellcheck="false"></div><p class="tip">${q.num?'Type a number.':'Type x^2 for x², sin(y), e^x; brackets for fractions.'}</p>`;
 if(q.type==='num')ctl=`<div class="ctl">${q.fields.map((f,k)=>`<label>${f}<input type="text" id="q${i}-n${k}" autocomplete="off" spellcheck="false"></label>`).join('')}</div>`;
 if(q.type==='match'){const order=s.order||(s.order=q.right.map((_,k)=>k).sort(()=>Math.random()-.5));ctl=`<div class="match">${q.left.map((l,k)=>`<div><span class="m">${l}</span><select id="q${i}-m${k}"><option value="">Choose…</option>${order.map(j=>`<option value="${j}">${q.right[j]}</option>`).join('')}</select></div>`).join('')}</div>`;}
 if(q.type==='click')ctl=`<div class="fig sm" style="margin:10px 0"><canvas id="q${i}-cv"></canvas></div><p class="tip" id="q${i}-ct">Click anywhere on the plane.</p>`;
 return `<div class="meta"><span class="tag ${q.lv}">${q.lv}</span><span class="tag">${TYPES[q.type]}</span><span class="tag">${q.c}</span></div><p><b>Q${i+1}.</b> ${txt}</p>${ctl}
  <div class="row"><button class="primary" data-q="${i}" data-a="submit">Submit</button><button data-q="${i}" data-a="retry">Try again</button><button data-q="${i}" data-a="sol">Show solution</button></div><div class="fb" id="q${i}-fb" aria-live="polite"></div><div class="sol" id="q${i}-sol" hidden></div>`;}
function qSolHTML(i){const q=QS[i],p=QSt[i].p;if(q.type==='mcq'||q.type==='diagram')return `<b>Answer:</b> ${q.type==='diagram'?'picture '+q.labels[(QSt[i].mo||[0,1,2,3]).indexOf(q.ans)]:q.opts[q.ans]}. ${q.why[q.ans]}`;
 if(q.type==='tf')return `<b>Answer:</b> ${q.ans?'True':'False'}. ${q.why[q.ans?'t':'f'].replace(/^(Not so\.|Correct[:.]?)\s*/,'')}`;if(q.type==='match')return '<b>Answer:</b> '+q.left.map((l,k)=>`${l} → ${q.right[k]}`).join('; ')+'. '+q.why;
 return '<b>Solution:</b> '+(typeof q.sol==='function'?q.sol(p):q.sol);}
function qRenderAll(){$('#q-list').innerHTML=QS.map((q,i)=>`<div class="card q" id="q${i}" data-lv="${q.lv}">${qBody(i)}</div>`).join('');QS.forEach((q,i)=>{if(q.type==='click')qClickFig(i);});qFilter(QFILTER);qScore();if(SHOWSOL)qShowAll(true);}
function qClickFig(i){QFIGS[i]=new Fig('#q'+i+'-cv',g=>{g.single(2.6);g.grid();const c=QSt[i].click;if(c){g.ring(c[0],c[1],QSt[i].status==='right'?C.g:QSt[i].status==='wrong'?C.p:C.z,8);}g.title('Click a point z');},{onClick:(x,y)=>{if(QSt[i].status==='right')return;QSt[i].click=[snap(x),snap(y)];$('#q'+i+'-ct').textContent='Selected z = '+cf(QSt[i].click)+'. Press Submit.';}});}
function qAnswer(i){const q=QS[i],card=$('#q'+i);
 if(['mcq','tf','diagram'].includes(q.type)){const r=card.querySelector(`input[name=q${i}]:checked`);if(!r)return {err:'Choose an option first.'};const k=+r.value;
  if(q.type==='tf'){const said=k===0,ok=said===q.ans;return {ok,msg:`<p class="${ok?'ok':'bad'}">${ok?'Correct.':'Not quite.'} ${q.why[said?'t':'f'].replace(/^(Not so\.|Correct[:.]?)\s*/,'')}</p>`};}
  const ok=k===q.ans;return {ok,msg:`<p class="${ok?'ok':'bad'}">${ok?'Correct.':'Not quite.'} ${q.why[k]}</p>`};}
 if(q.type==='fill'){const v=$('#q'+i+'-in').value;if(!v.trim())return {err:'Type an answer first.'};return q.check(v);}
 if(q.type==='num'){const vals=[],errs=[];q.fields.forEach((f,k)=>{const r=numVal($('#q'+i+'-n'+k).value);if(r.err)errs.push(f.replace(/=\s*$/,'')+' '+r.err);vals.push(r.v);});if(errs.length)return {err:errs.join('; ')+'.'};return q.check(QSt[i].p,vals);}
 if(q.type==='match'){const sel=q.left.map((_,k)=>$('#q'+i+'-m'+k).value);if(sel.some(v=>v===''))return {err:'Choose a match for every row.'};const wrong=sel.map((v,k)=>+v!==k?k:-1).filter(k=>k>=0);
  return {ok:!wrong.length,msg:wrong.length?`<p class="bad">${wrong.length} of ${q.left.length} not right: ${wrong.map(k=>q.left[k]).join('; ')}.</p>`:`<p class="ok">All correct. ${q.why}</p>`};}
 if(q.type==='click'){if(!QSt[i].click)return {err:'Click a point on the plane first.'};return q.check(QSt[i].click);}}
function qAct(i,a){const s=QSt[i],card=$('#q'+i),fb=$('#q'+i+'-fb'),so=$('#q'+i+'-sol');
 if(a==='submit'){if(s.status==='right')return;const r=qAnswer(i);if(r.err){fb.innerHTML=`<p class="bad">${r.err}</p>`;return;}s.tries++;if(s.first===null)s.first=r.ok;s.status=r.ok?'right':'wrong';
  fb.innerHTML=r.msg+(r.ok?'':'<p class="tip">Press Try again to have another go, or Show solution.</p>');card.classList.toggle('done-right',r.ok);card.classList.toggle('done-wrong',!r.ok);qScore();}
 if(a==='retry'){if(s.status==='right')return;s.status=s.status?'retry':'';card.querySelectorAll('input[type=radio]').forEach(r=>r.checked=false);card.querySelectorAll('input[type=text]').forEach(t=>t.value='');card.querySelectorAll('select').forEach(t=>t.value='');s.click=null;if($('#q'+i+'-ct'))$('#q'+i+'-ct').textContent='Click anywhere on the plane.';fb.innerHTML='';card.classList.remove('done-wrong');}
 if(a==='sol'){s.sol=!s.sol;so.hidden=!s.sol;if(s.sol)so.innerHTML=qSolHTML(i);card.querySelector('[data-a=sol]').textContent=s.sol?'Hide solution':'Show solution';}}
function qScore(){const att=QSt.filter(s=>s.first!==null).length,right=QSt.filter(s=>s.status==='right').length;$('#q-score').textContent=`Score: ${right} correct of ${att} attempted (${QS.length} questions)`;}
function qFilter(d){QFILTER=d;$$('.scorebar [data-d]').forEach(b=>b.classList.toggle('on',b.dataset.d===d));QS.forEach((q,i)=>{$('#q'+i).style.display=d==='all'||q.lv===d?'':'none';});}
function qShowAll(on){QS.forEach((q,i)=>{const so=$('#q'+i+'-sol');QSt[i].sol=on;so.hidden=!on;if(on)so.innerHTML=qSolHTML(i);$('#q'+i).querySelector('[data-a=sol]').textContent=on?'Hide solution':'Show solution';});}
function qSummary(){const by=(key)=>{const m={};QS.forEach((q,i)=>{const k=q[key];m[k]=m[k]||{t:0,a:0,r:0,f:0};m[k].t++;if(QSt[i].first!==null){m[k].a++;if(QSt[i].status==='right')m[k].r++;if(QSt[i].first)m[k].f++;}});return m;};
 const att=QSt.filter(s=>s.first!==null).length,right=QSt.filter(s=>s.status==='right').length,first=QSt.filter(s=>s.first).length,pct=att?Math.round(100*right/att):0;
 const D=by('lv'),Cc=by('c'),rev=Object.entries(Cc).filter(([k,v])=>v.a>v.f||v.a<v.t).map(([k,v])=>k+(v.a<v.t?' (not all attempted)':''));
 const tbl=(m)=>'<table><tr><th></th><th>Attempted</th><th>Correct</th><th>First try</th></tr>'+Object.entries(m).map(([k,v])=>`<tr><td>${k}</td><td>${v.a} / ${v.t}</td><td>${v.r}</td><td>${v.f}</td></tr>`).join('')+'</table>';
 $('#q-summary').innerHTML=`<h3>Performance summary</h3><p><b class="hl">${right} correct out of ${att} attempted (${pct}%)</b>, ${first} right first time; ${QS.length-att} not attempted.</p><div class="split even"><div class="scroll"><h3>By difficulty</h3>${tbl(D)}</div><div class="scroll"><h3>By concept</h3>${tbl(Cc)}</div></div>
  <p><b>Revise:</b> ${rev.length?rev.join(', '):'nothing flagged. Well done.'}</p>`;$('#q-summary').scrollIntoView({behavior:'smooth',block:'start'});}
function qInit(){QS.forEach((q,i)=>qGen(i));qRenderAll();$('#q-list').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b)qAct(+b.dataset.q,b.dataset.a);});
 $('#q-list').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type==='text'){const c=e.target.closest('.q');if(c){e.preventDefault();qAct(+c.id.slice(1),'submit');}}});
 $$('.scorebar [data-d]').forEach(b=>b.onclick=()=>qFilter(b.dataset.d));$('#q-new').onclick=qNew;$('#q-reset').onclick=qReset;$('#q-sum').onclick=qSummary;$('#q-summary').innerHTML='<p class="tip">Press "Performance summary" at any time to see your results by difficulty and concept.</p>';}
function qNew(){QS.forEach((q,i)=>{if(!q.gen)return;qGen(i);Object.assign(QSt[i],{status:'',first:null,tries:0,sol:false});const c=$('#q'+i);c.innerHTML=qBody(i);c.classList.remove('done-right','done-wrong');if(SHOWSOL)qAct(i,'sol');});qScore();}
function qReset(){QS.forEach((q,i)=>{qGen(i);Object.assign(QSt[i],{status:'',first:null,tries:0,click:null,sol:false,order:null,mo:null});});Object.values(QFIGS).forEach(f=>{});qRenderAll();$('#q-summary').innerHTML='<p class="tip">Press "Performance summary" at any time to see your results by difficulty and concept.</p>';}

/* ---------- navigation, teacher tools, start-up ---------- */
const SECS=['home','objectives','concepts','visual','lab','examples','applications','questions','bank','summary'];
let CUR='home';
function go(id){if(!SECS.includes(id))id='home';CUR=id;$$('.view').forEach(v=>v.classList.toggle('active',v.id==='s-'+id));$$('#nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.s===id));
 try{if(location.hash.slice(1)!==id)history.replaceState(null,'','#'+id);}catch(e){}window.scrollTo({top:0});}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)go(b.dataset.s);});
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go);const st=e.target.closest('[data-step]');if(st){go('concepts');cbGo(+st.dataset.step);}});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&h!==CUR)go(h);});
$('#lab-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)labTab(b.dataset.t);});
$('#ex-list').addEventListener('click',e=>{const b=e.target.closest('[data-ex]');if(b)exAct(+b.dataset.ex,b.dataset.a);});
function present(on){document.body.classList.toggle('present',on);$('#btn-present').setAttribute('aria-pressed',on);}
$('#btn-present').onclick=()=>present(!document.body.classList.contains('present'));$('#pres-exit').onclick=()=>present(false);
$('#btn-fs').onclick=()=>{try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(p&&p.catch)p.catch(()=>{});}catch(e){}};
$('#btn-sol').onclick=()=>{SHOWSOL=!SHOWSOL;$('#btn-sol').setAttribute('aria-pressed',SHOWSOL);$('#btn-sol').textContent=SHOWSOL?'Hide all solutions':'Show all solutions';exShowAll(SHOWSOL);qShowAll(SHOWSOL);bkShowAll(SHOWSOL);};
$('#btn-reset').onclick=()=>{cbReset();studioReset();labReset();FXS.f=0;FXS.x=0;FXS.y=1;$('#fx-f').value=0;$('#fx-x').value=0;$('#fx-y').value=1;fxRender();exShowAll(false);appsReset();SHOWSOL=false;$('#btn-sol').setAttribute('aria-pressed',false);$('#btn-sol').textContent='Show all solutions';qReset();bkReset();
 const b=$('#btn-reset');b.textContent='Everything reset';setTimeout(()=>b.textContent='Reset all',1400);};
document.addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA')return;const pres=document.body.classList.contains('present');
 if(e.key==='Escape'&&pres){present(false);return;}
 const d=['ArrowRight','PageDown'].includes(e.key)?1:['ArrowLeft','PageUp'].includes(e.key)?-1:0;if(!d)return;
 if(CUR==='concepts'){const k=CB.i+d;if(k>=0&&k<STEPS.length){cbGo(k);e.preventDefault();return;}}
 if(pres){const k=SECS.indexOf(CUR)+d;if(k>=0&&k<SECS.length){go(SECS[k]);if(SECS[k]==='concepts')cbGo(d>0?0:STEPS.length-1);}e.preventDefault();}});
/* concept map */
function cmap(){const N=[['a',95,40,'Complex numbers',0],['b',95,130,'Polar form, regions',2],['c',300,40,'f(z) = u + iv',3],['d',300,130,'Limits, continuity',4],['e',300,220,'Derivative',6],['f',300,310,'Analytic, CR equations',8],['g',95,310,'Harmonic, Milne-Thomson',11],['h',505,310,'Conformal mapping',12],['i',505,400,'Critical, fixed points',13],['j',505,220,'1/z, eᶻ, sin z',14],['k',505,130,'Bilinear maps',15]];
 const P={};N.forEach(q=>P[q[0]]=q);const E=[['a','b'],['a','c'],['c','d'],['d','e'],['e','f'],['f','g'],['f','h'],['h','i'],['h','j'],['j','k']];
 const ar=E.map(([s,t])=>{const A=P[s],B=P[t];let x1=A[1],y1=A[2],x2=B[1],y2=B[2];if(x1===x2){y1+=22*Math.sign(y2-y1);y2-=26*Math.sign(y2-y1);}else if(y1===y2){x1+=85*Math.sign(x2-x1);x2-=89*Math.sign(x2-x1);}else{x1+=85*Math.sign(x2-x1);x2-=89*Math.sign(x2-x1);}
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(88,196,221,.7)" stroke-width="2" marker-end="url(#ah)"/>`;}).join('');
 const nd=N.map(q=>`<g data-step="${q[4]}" style="cursor:pointer" tabindex="0" role="button" aria-label="${q[3]}: open in the Concept Board"><rect x="${q[1]-85}" y="${q[2]-22}" width="170" height="44" rx="10" fill="#1b1b20" stroke="${q[0]==='f'?'#FFD84D':'rgba(255,255,255,.25)'}" stroke-width="${q[0]==='f'?2:1}"/><text x="${q[1]}" y="${q[2]+5}" text-anchor="middle" fill="#ececec" font-size="14" font-family="system-ui,Segoe UI,Arial">${q[3]}</text></g>`).join('');
 $('#cmap').innerHTML=`<svg viewBox="0 0 600 440"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="rgba(88,196,221,.9)"/></marker></defs>${ar}${nd}</svg><p class="tip">Click a box to open that step of the Concept Board.</p>`;
 $('#cmap').addEventListener('keydown',e=>{if(e.key==='Enter'){const g=e.target.closest('[data-step]');if(g){go('concepts');cbGo(+g.dataset.step);}}});}
const FIXES=[
 '<b>Amplitude (page 1) and log z (page 3).</b> θ = tan⁻¹(y/x) is right only for x &gt; 0. Use the principal argument, −π &lt; Arg z ≤ π, choosing the quadrant from the signs of x and y. Likewise v = Arg z for log z (principal value), not tan⁻¹(y/x).',
 '<b>Differentiability, question 5: f = √|xy|.</b> The question reads "is differentiable at z = 0" and the working ends "not continuous". In fact f is continuous at 0 (√|xy| ≤ |z|/√2 → 0) and satisfies the Cauchy–Riemann equations there, but it is <i>not differentiable</i>: along y = mx the difference quotient is √|m|/(1 + im), which depends on m. The statement should be "is not differentiable at z = 0".',
 '<b>e^(2z̄) is analytic or not.</b> u = e^(2x) cos 2y gives u<sub>y</sub> = −2e^(2x) sin 2y (the notes have +). The conclusion is unchanged: CR would need cos 2y = 0 and sin 2y = 0 at once, which never happens.',
 '<b>Harmonic conjugate, "and vice versa".</b> If v is a harmonic conjugate of u, the harmonic conjugate of v is −u (since v − iu = −i(u + iv) is analytic). So in "v = xy, find H.C." the answer (x² − y²)/2 is the real part u of f = z²/2; the harmonic conjugate of xy is −(x² − y²)/2. The same wording issue appears in the v = (2x − 1)y example.',
 '<b>Critical points of eᶻ.</b> The step "log eᶻ = log 0" is not valid reasoning. The right argument: |eᶻ| = eˣ &gt; 0, so f′(z) = eᶻ is never 0 and there are no critical points (the conclusion is correct).',
 '<b>Image of |z − 2i| = 2 under 1/z.</b> The line √(x² + (y − 2)²) = 4 should read = 2. The following line, x² + y² − 4y + 4 = 4, is correct.',
 '<b>Circles through the origin (notes on mapping).</b> x² + y² + ax = 0 has centre (−a/2, 0) and x² + y² + by = 0 has centre (0, −b/2): the sign of the centre is opposite to the sign in the equation.'];
/* render loop */
function loop(){const t=performance.now()/1000;for(const f of FIGS)if(f.visible())f.render(t);requestAnimationFrame(loop);}
/* hero */
new Fig('#f-hero canvas',(g,t)=>{const L=[['w = z²',X.sq,2],['w = eᶻ',X.exp,2],['w = 1/z',X.inv,.25],['w = sin z',X.sin,2]],k=Math.floor(t/6)%L.length,[nm,f,off]=L[k];const ph=(t%6)/6,tt=reduce?1:ease(clamp(ph<.5?ph*2.4-.1:(1-ph)*2.4-.1));
 g.single(k===1?3.2:2.6);g.grid({faint:true});const G=k===2?gridLines(-2,2,-2,2,.5,200,.25):k===1?gridLines(-1.5,1.5,-PI,PI,PI/8,200):gridLines(-2,2,-2,2,.5,200);
 curves(g,G.V,f,tt,'rgba(88,196,221,.85)',1.6);curves(g,G.H,f,tt,'rgba(131,193,103,.8)',1.6);const V=g.V;g.plab(nm+'   '+Math.round(tt*100)+'%',V.x0+14,V.y0+12,C.z,{size:22});});
function init(){studioInit();labPanel();fxInit();exRender();appsInit();qInit();bkInit();cbRender();cmap();$('#fixes').innerHTML=FIXES.map(f=>`<li>${f}</li>`).join('');go(location.hash.slice(1)||'home');requestAnimationFrame(loop);}
init();

}
