// Crash damage. A hit pushes the metal in where it landed, as deep as its speed says (about a foot of crush at 20 mph, two at 40, like
// barrier tests show), the panels around it buckle and spread, paint goes down to primer and steel, and what sits behind the panels suffers:
// radiator, steering, suspension, wings, gearbox, engine. Enough of it, or one hit that is big enough, and the car does not drive any more.
import * as THREE from 'three';
import {part,BODY} from './parts.js';
import {hullOf} from './xray.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},r3=x=>Math.round(x*1000)/1000;
export const PARTN={cool:'Radiator',eng:'Engine',box:'Gearbox',steer:'Steering',fl:'Front left wheel',fr:'Front right wheel',rl:'Rear left wheel',rr:'Rear right wheel',aeroF:'Front aero',aeroR:'Rear wing',body:'Body'};
const SAY={cool:['Radiator is leaking','Radiator is gone'],eng:['Engine is damaged','Engine is failing'],box:['Gearbox is damaged','Gearbox is failing'],steer:['Steering is bent','Steering barely turns'],fl:['Front left suspension is bent','Front left wheel is broken'],fr:['Front right suspension is bent','Front right wheel is broken'],rl:['Rear left suspension is bent','Rear left wheel is broken'],rr:['Rear right suspension is bent','Rear right wheel is broken'],aeroF:['Front aero is damaged','Front splitter is gone'],aeroR:['Rear wing is loose','Rear wing is gone']};
// dents travel as one line of text, because the cloud save takes no lists inside lists
const dents=d=>Array.isArray(d)?d.map(q=>q.slice()):String(d||'').split(';').map(q=>q.split(',').map(Number)).filter(q=>q.length===8&&q.every(isFinite));
export const zero=()=>({cool:0,eng:0,box:0,steer:0,fl:0,fr:0,rl:0,rr:0,aeroF:0,aeroR:0});
export class Damage{
  // real: 0 only looks, 1 parts break too. from: what the car already carries from earlier races
  constructor(cfg,I,o={}){ this.cfg=cfg;this.I=I;this.real=o.real??1;this.soft=o.soft||1;this.c=zero();this.d=[];this.h=100;this.hits=0;this.t=0;this.dead=0;const L=BODY[cfg.body].layout;this.mid=L==='MR'||L==='RR'||/^M|^R/.test(L||'');const f=o.from;if(f){Object.assign(this.c,f.c);this.d=dents(f.d);this.h=f.h??100;this.hits=f.n||0;this.glass=f.g||null}this.said={};this.tune() }
  get any(){return this.d.length>0||this.h<99.5}
  save(){ const c={};for(const k in this.c)if(this.c[k]>.01)c[k]=r3(this.c[k]);return this.any?{h:Math.round(this.h),n:this.hits,c,d:this.d.map(q=>q.map(r3).join(',')).join(';'),...(this.glass?{g:this.glass.map(r3)}:{})}:null }
  // how far this spot is already pushed in
  pre(cx,cz,nx,nz){let m=0;for(const[x,z,a,b,h,w]of this.d){if(a*nx+b*nz<.55)continue;const t=Math.abs((cx-x)*b-(cz-z)*a);m+=h*(1-ss(w*.55,w*1.5,t))}return m}
  // dv: how much speed the hit took, m/s. (ox,oz): which way the thing we hit lies, seen from the car (x left, z ahead). lon: where along a side
  hit(dv,ox,oz,lon=0,wall=0){ if(!(dv>=1.5)||!isFinite(ox+oz+lon))return null;const I=this.I,W=I.W/2,hl=I.hl,c=this.c,ao=Math.abs(ox),az=Math.abs(oz),end=az>.62,R=.78+.44*Math.random(),out=[];
    let cx=end?Math.sign(ox)*W*clamp(ao*1.35,0,.82):Math.sign(ox)*W,cz=end?Math.sign(oz)*hl:clamp(Math.abs(lon)>.1?lon:oz*hl*1.3,-hl*.86,hl*.86),nx=-ox,nz=-oz;
    if(end&&az>.93){nx*=.4;const k=Math.hypot(nx,nz);nx/=k;nz/=k}if(!end&&ao>.90){nz*=.3;const k=Math.hypot(nx,nz);nx/=k;nz/=k}
    const top=end?(oz>0?.62:.50):.34,p=this.pre(cx,cz,nx,nz);let h=clamp((dv-1.0)/(end?25:34),.018,top);h=Math.min(h,Math.max(.012,top*1.15-p));
    const w=end?(wall&&az>.93?W*1.05:.42+.25*h+.12*Math.random()):.40+dv*.022,q=[cx+nx*p,cz+nz*p,nx,nz,h,w,end?.50+.14*Math.random():.46+.12*Math.random(),Math.random()*6.28];
    this.d.push(q);if(this.d.length>18){let i=0;for(let k=1;k<this.d.length;k++)if(this.d[k][4]<this.d[i][4])i=k;this.d.splice(i,1)}this.hits++;
    const s=clamp((dv-2.2)/12,0,1.35)*R*this.soft,old={...c};
    if(this.real){ this.h=Math.max(0,this.h-100*Math.pow(dv/18.5,1.6)*(end?1:.8)*this.soft);
      if(end&&oz>0){c.cool+=s*1.05*(1-.35*ao);c.aeroF+=s*1.5;c.steer+=s*.55;c.eng+=Math.max(0,s-(this.mid?.75:.40))*.8;if(ao>.2)c[ox>0?'fl':'fr']+=s*.95;else{c.fl+=s*.35;c.fr+=s*.35}}
      else if(end){c.aeroR+=s*1.35;c.box+=s*.55;c.eng+=Math.max(0,s-(this.mid?.40:.9))*.7;if(ao>.2)c[ox>0?'rl':'rr']+=s*.95;else{c.rl+=s*.3;c.rr+=s*.3}}
      else{const f=cz>.1*hl,k=(f?'f':'r')+(ox>0?'l':'r');c[k]+=s*1.05;if(f)c.steer+=s*.5;else c.box+=s*.2;c[f?'aeroF':'aeroR']+=s*.3}
      for(const k in c)c[k]=clamp(c[k],0,1) }
    for(const k in c){const a=c[k]>.72?2:c[k]>.28?1:0;if(a>(this.said[k]||0)){this.said[k]=a;out.push([a*10+(k==='cool'||k==='steer'?1:0),SAY[k][a-1],k])}}
    out.sort((a,b)=>b[0]-a[0]);this.tune();return {q,dv,end,front:end&&oz>0,say:out.map(x=>x[1]),lost:k=>old[k]<=.72&&c[k]>.72,dead:this.dead} }
  // from broken parts to what the car can still do
  tune(){ const c=this.c,m=Math.max;this.pow=1-.55*c.eng;this.coolK=1-.86*c.cool;this.gf=1-.26*m(c.fl,c.fr)-.06*c.steer;this.gr=1-.26*m(c.rl,c.rr);this.pull=.17*(c.fl-c.fr)+.05*(c.rl-c.rr);this.lockK=1-.42*c.steer;this.respK=1-.45*c.steer;this.brkK=1-.22*m(c.fl,c.fr)-.10*m(c.rl,c.rr);this.aF=1-.9*c.aeroF;this.aR=1-.9*c.aeroR;this.drag=.10*c.aeroF+.07*c.aeroR+.0016*(100-this.h);this.box=1+2.4*c.box;this.shake=.6*m(c.fl,c.fr,c.rl,c.rr)**2;
    const gone=(c.fl>=1)+(c.fr>=1)+(c.rl>=1)+(c.rr>=1);this.dead=this.real&&(this.h<=0||c.eng>=1||gone>1)?1:0;if(this.dead)this.pow=0;this.why=c.eng>=1&&this.h>0?'The engine gave up':'The car is wrecked' }
  // every step: heat eats the engine, a hurt engine misses, a hurt gearbox jumps out
  step(dt,car){ this.t+=dt;if(!this.real)return;const c=this.c;if(car.temp>1.22&&!this.dead){c.eng=Math.min(1,c.eng+dt*.030*(car.temp-1.12)*(this.thr||1));this.tune()}this.miss=0;if(c.eng>.3){const f=Math.sin(this.t*37)*Math.sin(this.t*23.3+1)*Math.sin(this.t*7.1);if(f>1.02-c.eng*.95)this.miss=1} }
  // what the workshop asks. Prices follow what is really broken; insurance covers what is above the cap
  bill(cap=1e9){ const c=this.c,cf=this.cfg,P=(s,k)=>{const p=cf[s]&&part(s,cf[s]);return (p?.price||400)*k},B=BODY[cf.body].price;let x=this.d.reduce((a,q)=>a+60+q[4]*B*.055,0)+c.cool*(260+P('cooling',.5))+c.eng*(900+P('engine',.32))+c.box*(500+P('trans',.35))+c.steer*(240+P('steer',.4))+(c.fl+c.fr+c.rl+c.rr)*(320+P('susp',.16)+P('wheels',.10)+P('tires',.10))+c.aeroF*(120+P('aeroF',.7))+c.aeroR*(120+P('aeroR',.7));x=Math.round(x/10)*10;const y=Math.max(20,Math.round(Math.min(x,cap)/10)*10);return{full:Math.max(20,x),pay:y,ins:Math.max(0,x-y)} }
}
// is this car fit to drive at all, and what is wrong with it in words
export const wrecked=d=>!!d&&(d.h<=0||(d.c?.eng||0)>=1||['fl','fr','rl','rr'].filter(k=>(d.c?.[k]||0)>=1).length>1);
export const summary=d=>[['Body',d.h<=0?'wrecked':Math.round(d.h)+'%',d.h<35?2:d.h<75?1:0],...Object.keys(PARTN).filter(k=>(d.c?.[k]||0)>.08).map(k=>[PARTN[k],d.c[k]>.72?'broken':d.c[k]>.28?'damaged':'scuffed',d.c[k]>.72?2:d.c[k]>.28?1:0])];
export const cleanDmg=d=>{ if(!d||typeof d!=='object')return null;const N=(x,a,b,e)=>typeof x==='number'&&isFinite(x)?clamp(x,a,b):e,c={};for(const k in zero())if(d.c?.[k])c[k]=N(d.c[k],0,1,0);const L=dents(d.d).slice(0,18).map(q=>q.map((x,i)=>N(x,i===4?0:-7,i===4?.75:7,0)).join(',')).join(';');const o={h:N(d.h,0,100,100),n:N(d.n,0,9999,0)|0,c,d:L};if(Array.isArray(d.g)&&d.g.length===2)o.g=[N(d.g[0],0,1,0),N(d.g[1],-.8,.8,.3)];return o };
export const billOf=(cfg,worth)=>{const D=new Damage(cfg,{W:1.8,hl:2.1},{from:cfg.dmg});return D.bill(1200+worth*.03)};
// ---- the metal ----
// Sheet metal does not flow, it folds: flat pieces between sharp creases. fac() gives such a surface, from -1 to 1: a net of crooked triangles
// whose corners stand at random heights.
const h2=(i,j,k)=>{let n=Math.imul(i*374761393+j*668265263+k*2147483647|0,1274126177);n=(n^n>>>13)>>>0;n=Math.imul(n,1103515245)>>>0;return((n^n>>>16)>>>0)/4294967295*2-1};
function fac(u,v,k){ const U=u+.22*Math.sin(v*1.9+k)+.11*Math.sin(v*4.3+k*1.7),V=v+.22*Math.sin(u*2.1+k*2.3)+.11*Math.sin(u*4.7+k*.6),i=Math.floor(U),j=Math.floor(V),x=U-i,y=V-j,A=h2(i,j,k),B=h2(i+1,j,k),C=h2(i,j+1,k),D=h2(i+1,j+1,k);
  return h2(i,j,k+3)>0?(x+y<1?A+(B-A)*x+(C-A)*y:D+(C-D)*(1-x)+(B-D)*(1-y)):(x>y?A+(B-A)*x+(D-B)*y:A+(C-A)*y+(D-C)*x) }
const tri=(x,p)=>x<=0||x>=1?0:x<p?x/p:(1-x)/(1-p);   // up to a sharp ridge and down again
// Moves one point of the car for one dent. o: 3 numbers out, the fourth is how badly the skin suffers (up to .45 folded, above that scraped)
function bend(q,x,y,z,o,pid=0){ const[cx,cz,nx,nz,h,w,yc,ph]=q,rx=x-cx,rz=z-cz,s=rx*nx+rz*nz,t=rx*nz-rz*nx,end=Math.abs(nz)>.62,C=end?.40+1.45*h:.24+.85*h;o[0]=o[1]=o[2]=0;o[3]=0;if(s>C||s<-.5)return 0;const at=Math.abs(t),L=clamp((w*1.5-at)/(w*.85),0,1);if(L<=0)return 0;
  const k=ph*97|0;
  if(end){ const lid=pid===(nz<0?1:2);   // the lid at this end: hood or trunk
    if(lid){ // it is held at the hinge and at the lock, so it folds up in the middle: one long ridge from side to side, a smaller one behind it
      const f=fac(t/.52+ph,s/.46,k),sr=(s-.03+t*.16*Math.sin(ph*5))/(C*1.12),p=.44+.10*Math.sin(ph*3),F=clamp(1-(s-.03)/(C*1.1),0,1),W=clamp((w*2.1-at)/(w*.9),0,1),m=h*F*W*(.86+.16*f),up=h*W*(.72*tri(sr,p)*(1+.22*f)+.17*tri((sr-p)/(1-p)*1.0,.5)*(1+f))+h*.05*fac(t/.17,s/.16,k+4)*F*W;o[0]=nx*m;o[1]=Math.max(-.02,up);o[2]=nz*m;o[3]=Math.min(.40,(m+up)*1.5)+clamp(1-s/(.03+h*.10),0,1)*L*.30;return 1 }
    // the nose or tail itself moves back as one piece and buckles, the wings behind it fold like an accordion
    const yt=yc+.18+h*.7,V=clamp((yt+.40-y)/.40,0,1)*(.45+.55*clamp((y-.10)/.18,0,1)),F=clamp(1-(s-.06)/C,0,1),K=L*V*Math.pow(F,1.2),f1=fac(t/.33+ph,(y*1.2+s)/.27,k),f2=fac(t/.15,(y+s*1.2)/.14,k+31);
    const m=h*K*(1+.30*f1*Math.min(1,h*4+.3))+h*.055*f2*K,up_=clamp((y-.44)/.16,0,1)*clamp((1.15-y)/.2,0,1),up=h*L*up_*.26*tri((s-.02)/(C*1.05),.42+.08*f1),out=h*V*L*(.24*tri(clamp((s+.04)/(C*.9),0,1),.38)*(1+.5*f1))*Math.sign(t)*clamp((at-.18)/.35,0,1);
    o[0]=nx*m+nz*out;o[1]=up-h*.14*K*clamp((.45-y)*3,-1,1);o[2]=nz*m-nx*out;const hit=L*V*clamp(1-s/(.05+h*.16),0,1);o[3]=clamp(Math.min(.42,(Math.abs(m)+up)*1.7)+hit*(.12+h*.75)*(.8+.4*f2),0,.9);return 1 }
  // a flank: a deep crease where it was hit, long folds along the door, the skin around it pulled in tight
  const yk=yc+.05*Math.sin(ph*9)+t*.16*Math.sin(ph*4),yt=(y-yk)/(.27+h*.5),F=clamp(1-(s-.05)/C,0,1),T=clamp(1-at/(w*1.45),0,1),f1=fac(t/.36+ph,y/.24,k),f2=fac(t/.15,y/.12,k+31),lo=clamp((y-.10)/.10,0,1);
  // the deepest line runs across the door; from there the skin rises in straight planes to the edges, with a second fold beside it
  const V=clamp(1-Math.abs(yt)*.62,0,1),dp=T<=0?0:.80*T+.20*tri(clamp((t/w+1.45)/2.9,0,1),.30+.4*Math.abs(Math.sin(ph*6))),K=F*V*dp*(.40+.60*lo),m=h*K*(1+.26*f1*(1-T*.4)+.10*f2);
  o[0]=nx*m;o[2]=nz*m;o[1]=h*.12*f1*K+h*.16*K*clamp(-yt*1.4,-1,1);const c0=clamp(1.15-at/(w*1.25),0,1)*clamp(1.2-Math.abs(yt)*1.5,0,1)*clamp(1-s/(.05+h*.3),0,1);o[3]=clamp(Math.min(.40,m*2.2)+c0*(.22+h*1.1)*(.75+.5*f2),0,.9);return 1 }
const E=.006,a=[0,0,0,0],b=[0,0,0,0],c_=[0,0,0,0],d_=[0,0,0,0],M=new THREE.Matrix4(),Mi=new THREE.Matrix4();
const own=o=>{ const g=o.geometry;if(g.userData.dent)return g;const n=new THREE.BufferGeometry();for(const k in g.attributes){const at=g.attributes[k];n.setAttribute(k,k==='position'||k==='normal'||k==='aux'?at.clone():at)}if(g.index)n.setIndex(g.index);for(const q of g.groups)n.addGroup(q.start,q.count,q.materialIndex);n.boundingSphere=g.boundingSphere?.clone()||null;n.boundingBox=g.boundingBox?.clone()||null;n.userData={dent:1};
  // points it still shares with the undamaged shape must survive when this copy is thrown away
  const old=n.dispose;n.dispose=function(){for(const k in this.attributes)if(this.attributes[k]===g.attributes[k])this.deleteAttribute(k);if(this.index===g.index)this.index=null;old.call(this)};
  o.userData.g0=g;o.geometry=n;for(const ch of o.children)if(ch.name==='ghost'||ch.name==='skinback')ch.geometry=n;return n };
const GLASS=/^(lens|drl|proj|bulb)/;
function dentMesh(o,q,inv){ const g0=o.geometry;g0.boundingBox||g0.computeBoundingBox();M.multiplyMatrices(inv,o.matrixWorld);const[cx,cz,nx,nz,h,w]=q,r=Math.max(w*1.5,.42+1.55*h)+.05,bb=g0.boundingBox.clone().applyMatrix4(M);if(bb.min.x>cx+r||bb.max.x<cx-r||bb.min.z>cz+r||bb.max.z<cz-r)return 0;
  const e=M.elements,flat=Math.abs(e[0]-1)<1e-4&&Math.abs(e[5]-1)<1e-4&&Math.abs(e[10]-1)<1e-4;Mi.copy(M).invert();const f=Mi.elements;let g=null,P,N,X,hit=0;const X0=g0.attributes.aux?.array,lid={H:1,K:2}[o.userData.panel]||0;const p0=g0.attributes.position.array,n=p0.length/3,smash=GLASS.test(o.name)&&h>.055,gone=[0,0];
  if(smash){for(let i=0;i<n;i+=3){const x=p0[i*3]+e[12],y=p0[i*3+1]+e[13],z=p0[i*3+2]+e[14];if(flat&&bend(q,x,y,z,a,0)){const j=x>0?1:0,m=Math.hypot(a[0],a[2]);if(m>gone[j])gone[j]=m}}}
  for(let i=0;i<n;i++){const k=i*3;let x=(P||p0)[k],y=(P||p0)[k+1],z=(P||p0)[k+2];if(flat){x+=e[12];y+=e[13];z+=e[14]}else{const x1=e[0]*x+e[4]*y+e[8]*z+e[12],y1=e[1]*x+e[5]*y+e[9]*z+e[13];z=e[2]*x+e[6]*y+e[10]*z+e[14];x=x1;y=y1}
    const pid=lid||(X0?X0[k/3*4+1]:0);const br=smash&&gone[x>0?1:0]>.075;if(!bend(q,x,y,z,a,pid)&&!br)continue;if(!g){g=own(o);P=g.attributes.position.array;N=g.attributes.normal?.array;X=g.attributes.aux?.array}hit=1;
    if(br){a[0]=nx*(h+.5);a[1]=-.05;a[2]=nz*(h+.5)}
    else if(N){bend(q,x+E,y,z,b,pid);bend(q,x,y+E,z,c_,pid);bend(q,x,y,z+E,d_,pid);const ax=1+(b[0]-a[0])/E,ay=(b[1]-a[1])/E,az=(b[2]-a[2])/E,bx=(c_[0]-a[0])/E,by=1+(c_[1]-a[1])/E,bz=(c_[2]-a[2])/E,dx=(d_[0]-a[0])/E,dy=(d_[1]-a[1])/E,dz=1+(d_[2]-a[2])/E,j=N.length/n*i,u=N[j],v=N[j+1],t=N[j+2];
      let X1=u*(by*dz-bz*dy)+v*(dy*az-dz*ay)+t*(ay*bz-az*by),Y1=u*(bz*dx-bx*dz)+v*(dz*ax-dx*az)+t*(az*bx-ax*bz),Z1=u*(bx*dy-by*dx)+v*(dx*ay-dy*ax)+t*(ax*by-ay*bx);const l=Math.hypot(X1,Y1,Z1)||1,S=Math.hypot(u,v,t)/l;N[j]=X1*S;N[j+1]=Y1*S;N[j+2]=Z1*S}
    if(X)X[i*4+2]=Math.min(255,X[i*4+2]+a[3]*255);
    if(flat){P[k]+=a[0];P[k+1]+=a[1];P[k+2]+=a[2]}else{P[k]+=f[0]*a[0]+f[4]*a[1]+f[8]*a[2];P[k+1]+=f[1]*a[0]+f[5]*a[1]+f[9]*a[2];P[k+2]+=f[2]*a[0]+f[6]*a[1]+f[10]*a[2]}}
  if(hit)for(const k of['position','normal','aux'])if(g.attributes[k])g.attributes[k].needsUpdate=true;return hit }
const skip=o=>o.name==='ghost'||o.name==='skinback'||o.name==='windscreen'||o.name==='wiper'||o.name==='slit'||o.name==='ao'||/^(suit|glove|helmet|visor)$/.test(o.name);
// the cabin only gives way at the sides, where the doors and the kick panels are
function meshes(car,side){ const u=car.userData,L=[],cab=u.cab?.root,arms=u.arms?.root||u.arms?.g;const go=o=>{if(o===cab&&!side||o===arms||o.name==='guts'||o.isSkinnedMesh||o===u.wing&&o.userData.off)return;if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&!skip(o))L.push(o);for(const ch of o.children)if(ch.name!=='ghost'&&ch.name!=='skinback')go(ch)};go(u.body);return L }
// all at once: a car that arrives already damaged
export function dentAll(car,D){ if(!D)return;const list=dents(D.d);const open=[];for(const n in car.userData.pan||{}){const p=car.userData.pan[n];if(p.v){open.push([p,p.v]);p.set(0)}}car.updateMatrixWorld(true);const inv=car.userData.body.matrixWorld.clone().invert(),L=list.length?[meshes(car),meshes(car,1)]:[];for(const q of list){for(const o of L[Math.abs(q[3])>.62?0:1])dentMesh(o,q,inv);if(Math.abs(q[3])<=.62&&q[4]>.17)dropGlass(car,Math.sign(q[0]))}if(list.length)for(const _ of openUp(car,{d:list}));for(const[p,v]of open)p.set(v);loose(car,D);if(D.glass||D.g)crackGlass(car,D.glass||D.g) }
// ---- what comes off ----
// The bumper covers are cut out of the body along the seams a real one has: in front of the wheel arch and under the lamps. A hard hit tears one side
// loose, a harder one takes it off, and then you see what is behind it: the aluminum beam on its crash cans, the radiator, hoses and wires.
const SKINM=/^(paint|carbon|gloss|trim|dark|black|satin|grille|grille2|plate|number|badge|chrome|seal|amber|tip|under|frit|mesh)$/;
export function seams(u,end){ const I=u.I,s=end>0?1:-1,R=I.R,z=end>0?I.zf+R+.045:I.zr-R-.045;let lo=9,hi=-9;u.body.updateMatrixWorld(true);const inv=u.body.matrixWorld.clone().invert(),b=new THREE.Box3();u.body.traverse(o=>{if(!o.isMesh||!(end>0?/^(lens|drl)$/:/^(lensR|taill)$/).test(o.name))return;const g=o.userData.g0||o.geometry;g.boundingBox||g.computeBoundingBox();b.copy(g.boundingBox).applyMatrix4(M.multiplyMatrices(inv,o.matrixWorld));lo=Math.min(lo,b.min.y);hi=Math.max(hi,b.max.y)});
  if(lo>2){lo=.52;hi=.7}return{z,y:clamp(lo+(hi-lo)*.12,.36,.74),s} }
// splits the triangles of a mesh at a plane; new corners are put exactly on it
function splitAt(G,T,f){ const a=[],b=[],D=new Map(),d=i=>{let v=D.get(i);if(v===undefined){v=f(G.p[i*3],G.p[i*3+1],G.p[i*3+2]);D.set(i,v)}return v},mid=(i,j)=>{const t=d(i)/(d(i)-d(j)),n=G.n++;for(const[k,z]of G.at){const A=G.A[k];for(let q=0;q<z;q++)A.push(A[i*z+q]+(A[j*z+q]-A[i*z+q])*t)}for(let q=0;q<3;q++)G.p.push(G.p[i*3+q]+(G.p[j*3+q]-G.p[i*3+q])*t);D.set(n,0);return n};
  for(let k=0;k<T.length;k+=3){const t=[T[k],T[k+1],T[k+2]],v=t.map(d),n=(v[0]>=0)+(v[1]>=0)+(v[2]>=0);if(n===3){a.push(...t);continue}if(n===0){b.push(...t);continue}
    const one=n===1?v.findIndex(x=>x>=0):v.findIndex(x=>x<0),A=t[one],B=t[(one+1)%3],C=t[(one+2)%3],p=mid(A,B),q=mid(A,C);const s=n===1?a:b,o=n===1?b:a;s.push(A,p,q);o.push(p,B,C,p,C,q)}return[a,b] }
// one mesh at a time, so that it can be spread over a few pictures
function* cutOut(car,end){ const u=car.userData;u.cut=u.cut||{};if(u.cut[end])return u.cut[end];const q=seams(u,end),L=[],grp=new THREE.Group(),inv=(u.body.updateMatrixWorld(true),u.body.matrixWorld.clone().invert());grp.name='bumper';u.body.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&SKINM.test(o.name)&&!o.userData.panel&&!(u.wing&&u.wing.getObjectById(o.id))&&!(u.cab&&u.cab.root.getObjectById(o.id)))L.push(o)});u.body.add(grp);
  for(const o of L){ yield;const g=o.geometry,g0=o.userData.g0||g,P0=g.userData.p0||g0.attributes.position;if(!g.index||P0.count!==g.attributes.position.count)continue;M.multiplyMatrices(inv,o.matrixWorld);const e=M.elements;if(Math.abs(e[0]-1)>1e-3||Math.abs(e[5]-1)>1e-3)continue;const ox=e[12],oy=e[13],oz=e[14],aux=g.attributes.aux?.array;let any=0;for(let i=0;i<P0.count&&!any;i++)if((P0.getZ(i)+oz-q.z)*q.s>0&&P0.getY(i)+oy<q.y)any=1;if(!any)continue;
    // hood and trunk stay where they are
    const G={n:P0.count,p:Array.from(P0.array),A:{},at:[]};for(const k in g.attributes){const A=g.attributes[k];G.A[k]=Array.from(A.array);G.at.push([k,A.itemSize])}const T=Array.from(g.index.array),keep=[],go=[];if(aux)for(let i=0;i<T.length;i+=3){const pid=aux[T[i]*4+1];(pid===1||pid===2||pid===3?keep:go).push(T[i],T[i+1],T[i+2])}else go.push(...T);
    const[i1,o1]=splitAt(G,go,(x,y,z)=>(z+oz-q.z)*q.s),[i2,o2]=splitAt(G,i1,(x,y,z)=>q.y-(y+oy));if(!i2.length)continue;
    const make=idx=>{const n=new THREE.BufferGeometry(),re=new Int32Array(G.n).fill(-1);let c=0;for(const i of idx)if(re[i]<0)re[i]=c++;for(const[k,z]of G.at){const A=g.attributes[k],B=new A.array.constructor(c*z);for(let i=0;i<G.n;i++)if(re[i]>=0)for(let w=0;w<z;w++)B[re[i]*z+w]=G.A[k][i*z+w];n.setAttribute(k,new THREE.BufferAttribute(B,z,A.normalized))}n.setIndex(idx.map(i=>re[i]));{const B=new Float32Array(c*3);for(let i=0;i<G.n;i++)if(re[i]>=0)for(let w=0;w<3;w++)B[re[i]*3+w]=G.p[i*3+w];n.userData={dent:1,p0:new THREE.BufferAttribute(B,3)}}n.computeBoundingBox();n.computeBoundingSphere();return n};
    const rest=make(keep.concat(o1,o2)),off=make(i2);if(!o.userData.g0)o.userData.g0=g;else g.dispose();o.geometry=rest;for(const ch of o.children)if(ch.name==='ghost'||ch.name==='skinback')ch.geometry=rest;
    const m=new THREE.Mesh(off,o.material);m.name=o.name;m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;m.layers.mask=o.layers.mask;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);grp.add(m)}
  for(const m of end>0?u.aF||[]:[])grp.attach(m);
  return u.cut[end]={g:grp,q,state:0,in:null} }
let finT=null;
const fins=()=>{ if(finT)return finT;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#17191b';x.fillRect(0,0,128,128);for(let i=0;i<128;i+=16){x.fillStyle='#5f666b';x.fillRect(0,i,128,3)}for(let i=0;i<128;i+=3){x.fillStyle=i%6?'#3b4044':'#2a2e31';x.fillRect(i,3,1,125)}finT=new THREE.CanvasTexture(c);finT.wrapS=finT.wrapT=THREE.RepeatWrapping;finT.colorSpace=THREE.SRGBColorSpace;finT.anisotropy=4;return finT };
const GM={};const gm=(k,c,r,m,o)=>GM[k]||(GM[k]=Object.assign(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o}),{name:'gut_'+k,userData:{shared:1,stay:1}}));
// one of each for the warm-up, so that the first crash does not make the picture stop
export const gutMats=()=>[gm('alu','#a9afb3',.38,.75),gm('blk','#15171a',.8,.05),gm('fin','#ffffff',.5,.45,{map:fins(),side:THREE.DoubleSide}),gm('void','#08090a',1,0,{side:THREE.DoubleSide})];
// the front or the back of the car without its cover
const GP=[];
function insides(car,end){ const u=car.userData,H=hullOf(u),c=u.cut[end],q=c.q,s=q.s,G=new THREE.Group(),W=u.I.W,R=u.I.R,zw=end>0?u.I.zf:u.I.zr;G.name='guts';const V=(x,y,z)=>new THREE.Vector3(x,y,z),reach=(x,y)=>{let z=H.end(x,y,s);for(const d of[.04,-.04,.08])if(!isFinite(z))z=H.end(x,y+d,s);return isFinite(z)?z*s:q.z*s+.25};
  const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;o.name='guts';G.add(o);return o},box=(a,b,d)=>new THREE.BoxGeometry(a,b,d,Math.max(1,Math.round(a/.05)),Math.max(1,Math.round(b/.05)),Math.max(1,Math.round(d/.05))),alu=gm('alu','#a9afb3',.38,.75),blk=gm('blk','#15171a',.8,.05),stl=gm('stl','#4a4f54',.5,.55),foam=gm('foam','#2c2e31',.96,0),hose=gm('hose','#0c0d0e',.55,0);
  const tube=(P,r,m,n=20)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),n,r,7,false),m);
  // a dark room behind it all: the plastic arches around the wheels, a wall between them and a ceiling that follows the outline of the body
  const top=q.y+.015,back=zw*s+R*.62,N=14,sh=new THREE.Shape(),w0=W*.92,dk=gm('void','#08090a',1,0,{side:THREE.DoubleSide}),lin=gm('liner','#121315',.95,0,{side:THREE.DoubleSide});sh.moveTo(-w0,back);for(let i=0;i<=N;i++){const x=-w0+2*w0*i/N;sh.lineTo(x,Math.max(q.z*s+.01,Math.min(q.z*s+.10,reach(Math.min(Math.abs(x),W*.86),q.y-.03)-.06)))}sh.lineTo(w0,back);const lid=new THREE.ShapeGeometry(sh);lid.rotateX(Math.PI/2);if(s<0)lid.scale(1,1,-1);add(lid,dk,0,top,0);const wl=box((W-.24)*2,top-.13,.02);add(wl,dk,0,(top+.13)/2,back*s);
  for(const k of[1,-1]){const a=new THREE.CylinderGeometry(R+.035,R+.035,.25,20,1,true,s>0?-.95:Math.PI-.62,1.57);add(a,lin,k*(W-.135),R,zw,0,0,Math.PI/2);add(box(.012,top-.16,q.z*s-back+.02),lin,k*(W-.26),(top+.16)/2,(q.z*s+back)/2*s)}
  // the beam on its two crash cans, and the crossbar below
  const yb=clamp(q.y-.12,.33,.50),bw=W*.72,P=[];for(let i=0;i<=16;i++){const x=-bw+2*bw*i/16;P.push([x,Math.max(q.z*s+.09,Math.min(...[0,.05].map(d=>reach(Math.abs(x),yb+d)))-.10)])}for(let i=0;i<=16;i++)P[i][1]=Math.min(P[i][1],P[8][1]);
  const at=x=>{const f=(x+bw)/(2*bw)*16,k=clamp(Math.floor(f),0,15);return P[k][1]+(P[k+1][1]-P[k][1])*(f-k)},bend1=(g,d=0)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,(p.getZ(i)+at(p.getX(i))+d)*s);if(s<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}g.computeVertexNormals();return g};
  for(const[y,h,d]of[[.036,.030,.05],[-.036,.030,.05],[0,.045,.026]])add(bend1(new THREE.BoxGeometry(bw*2,h,d,32,1,1),d<.03?-.012:0),alu,0,yb+y,0);add(bend1(new THREE.BoxGeometry(bw*1.86,.03,.035,32,1,1),-.05),stl,0,.17,0);
  for(const k of[1,-1]){const x=k*Math.min(.44,W*.5),z1=at(x)-.03,l=Math.max(.06,z1-back);add(box(.075,.09,l),alu,x,yb,(z1-l/2)*s);add(box(.13,.14,.012),stl,x,yb,(z1-.10)*s);add(box(.03,yb-.17,.03),blk,x*1.28,(yb+.17)/2,(at(x)-.05)*s)}
  {const g=bend1(new THREE.BoxGeometry(bw*.8,.07,.05,18,2,1),.045);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.10*Math.pow(clamp(p.getX(i)/(bw*.4),0,1),2));add(g,foam,-bw*.30,yb+.01,0)}
  if(end>0){ const y0=.185,rh=Math.min(.40,q.y-y0-.02),rw=Math.min(.80,W*.95),z=Math.max(back+.06,Math.min(P[8][1]-.12,q.z*s+.22)),core=new THREE.PlaneGeometry(rw,rh,24,6),uv=core.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*rw*7,uv.getY(i)*rh*7);add(core,gm('fin','#ffffff',.5,.45,{map:fins(),side:THREE.DoubleSide}),0,y0+rh/2,z*s,0,s<0?Math.PI:0);for(const k of[1,-1])add(box(.045,rh+.02,.05),blk,k*(rw/2+.02),y0+rh/2,z*s);add(box(rw+.08,.028,.045),blk,0,y0+rh+.012,z*s);add(box(rw+.08,.028,.045),blk,0,y0-.012,z*s);
    tube([V(rw/2+.02,y0+rh-.06,z-.02),V(rw/2+.10,y0+rh-.05,z+.02),V(rw/2+.15,.32,z-.02),V(W*.60,.27,back)],.021,hose);tube([V(-rw/2-.02,y0+.05,z-.02),V(-rw/2-.10,.22,z+.02),V(-W*.62,.29,back)],.021,hose);for(const k of[1,-1])add(new THREE.CylinderGeometry(.024,.024,.022,12),alu,k*(rw/2+.05),k>0?y0+rh-.055:y0+.045,z,0,0,Math.PI/2);
    add(new THREE.CylinderGeometry(.045,.05,.035,18),blk,-.27,yb-.13,at(-.27)-.05,Math.PI/2);add(new THREE.CylinderGeometry(.045,.05,.035,18),blk,.20,yb-.13,at(.20)-.05,Math.PI/2) }
  else{ add(new THREE.CylinderGeometry(.095,.095,Math.min(.8,W*.9),24),alu,0,.30,-(back+.13),0,0,Math.PI/2);for(const t of(u.tips||[]).slice(0,2))tube([V(t.x*.6,.30,-(back+.14)),V(t.x,t.y,t.z+.12),V(t.x,t.y,t.z+.02)],.030,alu,10) }
  for(let i=0;i<4;i++){const x=[-.62,-.21,.12,.58][i]*W,z=(q.z*s+.05),l=.10+.05*(i*7%3);tube([V(x,q.y-.02,z*s),V(x+.04,q.y-.05-l*.3,(z+.05)*s),V(x+.01,q.y-.04-l,(z+.07)*s),V(x+.05,q.y-.02-l,(z+.09)*s)],.0036,[gm('w1','#6d1c18',.6,0),hose,hose,gm('w2','#8d7424',.6,0)][i],14);add(box(.022,.014,.028),blk,x+.05,q.y-.02-l,(z+.095)*s,.3,.5,.2)}
  {const by=new Map();for(const o of G.children){o.updateMatrix();const g=o.geometry;g.applyMatrix4(o.matrix);(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(g)}G.clear();for(const[m,L]of by){const o=new THREE.Mesh(mergeGeometries(L),m);o.name='guts';o.castShadow=o.receiveShadow=true;o.layers.mask=c.g.children[0]?.layers.mask??1;G.add(o);for(const g of L)g.dispose()}}u.body.add(G);c.in=G;c.wall=back+.045;for(const d of c.hits||[])gutHit(c,d);return G }
// it was hit just like the skin in front of it: the beam bows in, the radiator folds around it, nothing passes the wall
function gutHit(c,d){ const s=c.q.s,h=d[4]*.95,w=Math.max(.34,d[5]*.85),t0=d[0];for(const o of c.in.children){o.updateMatrix();Mi.copy(o.matrix).invert();const P=o.geometry.attributes.position,v=new THREE.Vector3();let hit=0;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrix);const z=v.z*s-c.wall;if(z<=0)continue;const t=(v.x-t0)/w,k=Math.max(0,1-Math.pow(Math.abs(t),1.5)*.62),f=h*k*(1+.16*Math.sin(v.x*13+t0*9)),n=z/(1+f/Math.max(.10,z)*1.1);if(f<.01)continue;hit=1;v.z=(c.wall+Math.max(.012,n))*s;v.y-=f*.10*Math.sin(v.x*7+1);v.applyMatrix4(Mi);P.setXYZ(i,v.x,v.y,v.z)}if(hit){P.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.boundingSphere=null}} }
// state 1: hangs from the side that was not hit. 2: gone. Returns the part when it has just come off
function unhinge(car,end,state,side=1){ const c=car.userData.cut[end];if(state<=c.state)return null;c.state=state;if(!c.in)insides(car,end);const g=c.g,q=c.q;{const k=state===1?.5:1;c.in.scale.z=k;c.in.position.z=c.wall*q.s*(1-k)}if(state===1){const w=car.userData.I.W*.8*side,p=new THREE.Vector3(-w,q.y,q.z+q.s*.05);g.rotation.set(q.s*.10,side*q.s*.10,-side*.13,'YXZ');g.position.copy(p).sub(p.clone().applyEuler(g.rotation));g.position.y-=.015;return null}
  g.visible=false;return g }
// turns a part around its own middle from now on
export function pivot(g,parent){ parent.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g),p=parent.worldToLocal(b.getCenter(new THREE.Vector3())),n=new THREE.Group();n.position.copy(p);parent.add(n);n.updateMatrixWorld(true);n.attach(g);g.visible=true;return n }
// how loose the covers are after everything that has happened
export const holdOf=(D,end)=>{let h=0,x=0;for(const q of D.d)if(Math.abs(q[3])>.62&&(q[1]>0)===(end>0)){h+=q[4];x+=q[0]*q[4]}return{state:h>.40?2:h>.17?1:0,side:x<0?-1:1}};
export function* openUp(car,D,off){const u=car.userData;for(const end of[1,-1]){const q=holdOf(D,end),c=u.cut?.[end];if(!q.state||c&&c.state>=q.state)continue;const L=D.d.filter(x=>Math.abs(x[3])>.62&&(x[1]>0)===(end>0));(yield* cutOut(car,end)).hits=L;yield;hullOf(u);yield;const g=unhinge(car,end,q.state,q.side);if(g&&off)off(g,end);yield}}
// broken side windows: which side, from a hard hit to that side
export function dropGlass(car,side){ const u=car.userData;u.shut=u.shut||{};if(u.shut[side])return;u.shut[side]=1;for(const o of meshes(car,1)){if(o.name!=='glassS')continue;const g=own(o),P=g.attributes.position;for(let i=0;i<P.count;i++)if(P.getX(i)*side>0)P.setXYZ(i,0,.3,0);P.needsUpdate=true} }
// a star in the windscreen: how bad, and where across the car
export function crackGlass(car,[k,x]){ const u=car.userData.DU;if(!u||!u.uCk)return;const w=u.uWp?.value;u.uCk.value.set(x,(w?w.y:.95)+.14,.62,k) }
// a few thousand points per frame while driving, so that a hit never makes the picture stop
export class Bender{ constructor(){this.q=[]} add(car,q,D,off){this.q.push({car,q,D,off,L:null})}
  step(ms=3.5){ const t0=performance.now();while(this.q.length&&performance.now()-t0<ms){const j=this.q[0];if(!j.car.userData.body){this.q.shift();continue}if(j.go){if(j.go.next().done)this.q.shift();continue}if(!j.L)j.L=meshes(j.car,Math.abs(j.q[3])<=.62);const o=j.L.pop();
    if(!o){this.q.shift();const u=j.car.userData,q=j.q,side=Math.abs(q[3])<=.62;if(side){if(q[4]>.17)dropGlass(j.car,Math.sign(q[0]))}else{const c=u.cut?.[q[1]>0?1:-1];if(c?.in){c.hits.push(q);gutHit(c,q)}if(j.D)this.q.unshift({car:j.car,go:openUp(j.car,j.D,j.off)})}continue}
    o.updateWorldMatrix(true,false);dentMesh(o,j.q,j.car.userData.body.matrixWorld.clone().invert())} } }
// parts that are no longer on the car, and wheels that no longer stand straight
export function loose(car,D){ const u=car.userData,c=D.c||{};if((c.aeroR||0)>.72&&u.wing&&!u.wing.userData.off&&u.cfg.aeroR!=='none'){u.wing.userData.off=1;u.wing.visible=false}if((c.aeroF||0)>.72&&u.aF)for(const m of u.aF)m.visible=false;
  u.bent=[c.fl||0,c.fr||0,c.rl||0,c.rr||0].map((k,i)=>{const s=i%2?-1:1,b=Math.max(0,k-.72)/.28;return[k>.15?s*(k*(i<2?.13:.09)+b*(i<2?.20:.10)):0,k>.15?-s*(k*.10+b*.11):0,-k*.018-b*.02]});u.wheels.forEach((w,i)=>{w.rotation.z=u.bent[i][1];if(!w.userData.live)w.rotation.y=u.bent[i][0]}) }
// ---- bits that fly off and stay on the road ----
export class Debris{ constructor(scene,n=150){ const s=new THREE.BufferGeometry(),p=[],R=()=>Math.random()-.5;for(const[a,b,c]of[[[-.5,0,-.35],[.5,.06,-.2],[.1,-.05,.5]],[[.5,.06,-.2],[.35,.02,.42],[.1,-.05,.5]]])p.push(...a,...b,...c);s.setAttribute('position',new THREE.Float32BufferAttribute(p,3));s.computeVertexNormals();this.n=n;this.k=0;this.m=new THREE.InstancedMesh(s,new THREE.MeshStandardMaterial({roughness:.45,metalness:.25,side:THREE.DoubleSide}),n);this.m.count=0;this.m.frustumCulled=false;this.m.castShadow=true;this.b=[];this.g=[];this.s=scene;scene.add(this.m);this.o=new THREE.Object3D();this.c=new THREE.Color();this.m.setColorAt(0,this.c.set('#222')) }
  burst(x,y,z,vx,vz,n,cols){ for(let i=0;i<n;i++){const k=this.k;this.k=(k+1)%this.n;const a=Math.random()*6.28,v=Math.random()*4.5,sz=.02+Math.pow(Math.random(),2.2)*.17;this.b[k]={p:[x+Math.cos(a)*.3,y+Math.random()*.35,z+Math.sin(a)*.3],v:[vx*(.35+.6*Math.random())+Math.cos(a)*v,1+Math.random()*3.6,vz*(.35+.6*Math.random())+Math.sin(a)*v],r:[Math.random()*6,Math.random()*6,Math.random()*6],w:[(Math.random()-.5)*22,(Math.random()-.5)*22,(Math.random()-.5)*22],s:sz,y,on:1,t:0};this.m.setColorAt(k,this.c.set(cols[i%cols.length]))}this.m.count=Math.min(this.n,Math.max(this.m.count,this.b.length));this.m.instanceColor.needsUpdate=true }
  // a whole part, like the wing: it tumbles down the road
  part(o,vel,ground){ this.s.attach(o);o.visible=true;this.g.push({o,v:[vel[0]*.8+(Math.random()-.5)*3,3+Math.random()*2.4,vel[1]*.8+(Math.random()-.5)*3],w:[(Math.random()-.5)*9,(Math.random()-.5)*6,(Math.random()-.5)*9],y:ground,t:0}) }
  step(dt){ let any=0;for(let i=0;i<this.b.length;i++){const q=this.b[i];if(!q||!q.on)continue;any=1;q.v[1]-=9.8*dt;for(let j=0;j<3;j++){q.p[j]+=q.v[j]*dt;q.r[j]+=q.w[j]*dt}if(q.p[1]<q.y-.02&&q.v[1]<0){q.p[1]=q.y-.02;q.v[1]*=-.32;q.v[0]*=.62;q.v[2]*=.62;q.w=q.w.map(x=>x*.55);if(Math.hypot(...q.v)<.5)q.on=0}const o=this.o;o.position.set(...q.p);o.rotation.set(...q.r);if(!q.on){o.rotation.x=0;o.rotation.z=0;o.position.y=q.y+.005}o.scale.set(q.s,q.s*.7,q.s);o.updateMatrix();this.m.setMatrixAt(i,o.matrix)}if(any)this.m.instanceMatrix.needsUpdate=true;
    for(const q of this.g){if(q.t>9)continue;q.t+=dt;q.v[1]-=9.8*dt;const o=q.o;o.position.x+=q.v[0]*dt;o.position.y+=q.v[1]*dt;o.position.z+=q.v[2]*dt;o.rotation.x+=q.w[0]*dt;o.rotation.y+=q.w[1]*dt;o.rotation.z+=q.w[2]*dt;if(o.position.y<q.y+.12&&q.v[1]<0){o.position.y=q.y+.12;q.v[1]*=-.3;q.v[0]*=.66;q.v[2]*=.66;q.w=q.w.map(x=>x*.5);if(Math.hypot(...q.v)<.7)q.t=99}} }
}
