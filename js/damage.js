// Crash damage. A hit pushes the metal in where it landed, as deep as its speed says (about a foot of crush at 20 mph, two at 40, like
// barrier tests show), the panels around it buckle and spread, paint goes down to primer and steel, and what sits behind the panels suffers:
// radiator, steering, suspension, wings, gearbox, engine. Enough of it, or one hit that is big enough, and the car does not drive any more.
import * as THREE from 'three';
import {part,BODY} from './parts.js';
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
    const top=end?(oz>0?.66:.52):.27,p=this.pre(cx,cz,nx,nz);let h=clamp((dv-1.0)/(end?25:44),.018,top);h=Math.min(h,Math.max(.012,top*1.15-p));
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
// Moves one point of the car for one dent. o: 3 numbers out
function bend(q,x,y,z,o){ const[cx,cz,nx,nz,h,w,yc,ph]=q,rx=x-cx,rz=z-cz,s=rx*nx+rz*nz,t=rx*nz-rz*nx,end=Math.abs(nz)>.62,C=end?.42+1.55*h:.26+.9*h;o[0]=o[1]=o[2]=0;o[3]=0;if(s>C||s<-.5)return 0;
  const at=Math.abs(t),L=1-ss(w*.55,w*1.5,at);if(L<=0)return 0;const yt=yc+.16+h*(end?.75:.8),V=(1-ss(yt,yt+(end?.42:.34),y))*(.30+.70*ss(.08,.30,y)),q_=clamp((s-.055)/C,0,1),F=Math.pow(1-q_,1.5),K=L*V*F;
  // sheet metal folds, it does not flow: wrinkles across the push, sharper the harder the hit
  const rg=x=>1-2*Math.abs(Math.sin(x)),wr=.62*rg(s*(7.5-4*h)+t*2.3+y*1.7+ph)+.46*rg(t*5.1-y*3.7+s*2.1+ph*1.7)+.30*rg(y*8.3+t*6.1+ph*2.3),m=h*K*(1+.42*wr*Math.min(1,h*5+.30)),B=L*Math.sin(Math.PI*Math.min(1,Math.max(0,s)/(C*.94)));
  const hi=ss(.42,.72,y)*(1-ss(1.0,1.25,y)),up=end?h*.46*B*B*hi*(.66+.34*rg(t*3.1+ph)):h*.05*B*hi,out=h*(end?.20:.10)*B*V*t/(at+.22);
  o[0]=nx*m+nz*out;o[1]=up-h*.10*K*(y-.45)*2;o[2]=nz*m-nx*out;const yb=(y-yc)/(end?.24:.13);o[3]=clamp((K*Math.exp(-yb*yb)*(1-ss(.0,.05+h*.32,s))*(end?1:1.15)+.25*B*hi*h*Math.max(0,wr))*(.34+h*1.5),0,.85);return 1 }
const E=.006,a=[0,0,0,0],b=[0,0,0,0],c_=[0,0,0,0],d_=[0,0,0,0],M=new THREE.Matrix4(),Mi=new THREE.Matrix4();
const own=o=>{ const g=o.geometry;if(g.userData.dent)return g;const n=new THREE.BufferGeometry();for(const k in g.attributes){const at=g.attributes[k];n.setAttribute(k,k==='position'||k==='normal'||k==='aux'?at.clone():at)}if(g.index)n.setIndex(g.index);for(const q of g.groups)n.addGroup(q.start,q.count,q.materialIndex);n.boundingSphere=g.boundingSphere?.clone()||null;n.boundingBox=g.boundingBox?.clone()||null;n.userData={dent:1};
  // points it still shares with the undamaged shape must survive when this copy is thrown away
  const old=n.dispose;n.dispose=function(){for(const k in this.attributes)if(this.attributes[k]===g.attributes[k])this.deleteAttribute(k);if(this.index===g.index)this.index=null;old.call(this)};
  o.userData.g0=g;o.geometry=n;for(const ch of o.children)if(ch.name==='ghost'||ch.name==='skinback')ch.geometry=n;return n };
const GLASS=/^(lens|drl|proj|bulb)/;
function dentMesh(o,q,inv){ const g0=o.geometry;g0.boundingBox||g0.computeBoundingBox();M.multiplyMatrices(inv,o.matrixWorld);const[cx,cz,nx,nz,h,w]=q,r=Math.max(w*1.5,.42+1.55*h)+.05,bb=g0.boundingBox.clone().applyMatrix4(M);if(bb.min.x>cx+r||bb.max.x<cx-r||bb.min.z>cz+r||bb.max.z<cz-r)return 0;
  const e=M.elements,flat=Math.abs(e[0]-1)<1e-4&&Math.abs(e[5]-1)<1e-4&&Math.abs(e[10]-1)<1e-4;Mi.copy(M).invert();const f=Mi.elements;let g=null,P,N,X,hit=0;const p0=g0.attributes.position.array,n=p0.length/3,smash=GLASS.test(o.name)&&h>.055;
  for(let i=0;i<n;i++){const k=i*3;let x=(P||p0)[k],y=(P||p0)[k+1],z=(P||p0)[k+2];if(flat){x+=e[12];y+=e[13];z+=e[14]}else{const x1=e[0]*x+e[4]*y+e[8]*z+e[12],y1=e[1]*x+e[5]*y+e[9]*z+e[13];z=e[2]*x+e[6]*y+e[10]*z+e[14];x=x1;y=y1}
    if(!bend(q,x,y,z,a))continue;if(!g){g=own(o);P=g.attributes.position.array;N=g.attributes.normal?.array;X=g.attributes.aux?.array}hit=1;
    if(smash&&a[3]+Math.hypot(a[0],a[2])/h>.35){a[0]+=nx*.34;a[2]+=nz*.34}
    else if(N){bend(q,x+E,y,z,b);bend(q,x,y+E,z,c_);bend(q,x,y,z+E,d_);const ax=1+(b[0]-a[0])/E,ay=(b[1]-a[1])/E,az=(b[2]-a[2])/E,bx=(c_[0]-a[0])/E,by=1+(c_[1]-a[1])/E,bz=(c_[2]-a[2])/E,dx=(d_[0]-a[0])/E,dy=(d_[1]-a[1])/E,dz=1+(d_[2]-a[2])/E,j=N.length/n*i,u=N[j],v=N[j+1],t=N[j+2];
      let X1=u*(by*dz-bz*dy)+v*(dy*az-dz*ay)+t*(ay*bz-az*by),Y1=u*(bz*dx-bx*dz)+v*(dz*ax-dx*az)+t*(az*bx-ax*bz),Z1=u*(bx*dy-by*dx)+v*(dx*ay-dy*ax)+t*(ax*by-ay*bx);const l=Math.hypot(X1,Y1,Z1)||1,S=Math.hypot(u,v,t)/l;N[j]=X1*S;N[j+1]=Y1*S;N[j+2]=Z1*S}
    if(X)X[i*4+2]=Math.min(255,X[i*4+2]+a[3]*255);
    if(flat){P[k]+=a[0];P[k+1]+=a[1];P[k+2]+=a[2]}else{P[k]+=f[0]*a[0]+f[4]*a[1]+f[8]*a[2];P[k+1]+=f[1]*a[0]+f[5]*a[1]+f[9]*a[2];P[k+2]+=f[2]*a[0]+f[6]*a[1]+f[10]*a[2]}}
  if(hit)for(const k of['position','normal','aux'])if(g.attributes[k])g.attributes[k].needsUpdate=true;return hit }
const skip=o=>o.name==='ghost'||o.name==='skinback'||o.name==='windscreen'||o.name==='wiper'||o.name==='slit'||o.name==='ao'||/^(suit|glove|helmet|visor)$/.test(o.name);
// the cabin only gives way at the sides, where the doors and the kick panels are
function meshes(car,side){ const u=car.userData,L=[],cab=u.cab?.root,arms=u.arms?.root||u.arms?.g;const go=o=>{if(o===cab&&!side||o===arms||o.isSkinnedMesh||o===u.wing&&o.userData.off)return;if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&!skip(o))L.push(o);for(const ch of o.children)if(ch.name!=='ghost'&&ch.name!=='skinback')go(ch)};go(u.body);return L }
// all at once: a car that arrives already damaged
export function dentAll(car,D){ if(!D)return;const list=dents(D.d);const open=[];for(const n in car.userData.pan||{}){const p=car.userData.pan[n];if(p.v){open.push([p,p.v]);p.set(0)}}car.updateMatrixWorld(true);const inv=car.userData.body.matrixWorld.clone().invert(),L=list.length?[meshes(car),meshes(car,1)]:[];for(const q of list)for(const o of L[Math.abs(q[3])>.62?0:1])dentMesh(o,q,inv);for(const[p,v]of open)p.set(v);loose(car,D);if(D.glass||D.g)crackGlass(car,D.glass||D.g) }
// a star in the windscreen: how bad, and where across the car
export function crackGlass(car,[k,x]){ const u=car.userData.DU;if(!u||!u.uCk)return;const w=u.uWp?.value;u.uCk.value.set(x,(w?w.y:.95)+.14,.62,k) }
// a few thousand points per frame while driving, so that a hit never makes the picture stop
export class Bender{ constructor(){this.q=[]} add(car,q){this.q.push({car,q,L:null})}
  step(ms=3.5){ const t0=performance.now();while(this.q.length&&performance.now()-t0<ms){const j=this.q[0];if(!j.L){if(!j.car.userData.body){this.q.shift();continue}j.L=meshes(j.car,Math.abs(j.q[3])<=.62)}const o=j.L.pop();if(!o){this.q.shift();continue}o.updateWorldMatrix(true,false);dentMesh(o,j.q,j.car.userData.body.matrixWorld.clone().invert())} } }
// parts that are no longer on the car, and wheels that no longer stand straight
export function loose(car,D){ const u=car.userData,c=D.c||{};if((c.aeroR||0)>.72&&u.wing&&!u.wing.userData.off&&u.cfg.aeroR!=='none'){u.wing.userData.off=1;u.wing.visible=false}if((c.aeroF||0)>.72&&u.aF)for(const m of u.aF)m.visible=false;
  u.bent=[c.fl||0,c.fr||0,c.rl||0,c.rr||0].map((k,i)=>{const s=i%2?-1:1;return[k>.15?s*k*(i<2?.13:.09):0,k>.15?-s*k*.10:0,-k*.018]});u.wheels.forEach((w,i)=>{w.rotation.z=u.bent[i][1];if(!w.userData.live)w.rotation.y=u.bent[i][0]}) }
export const undent=car=>{for(const o of meshes(car,1))if(o.userData.g0){const g=o.geometry;o.geometry=o.userData.g0;delete o.userData.g0;g.dispose()}};
// ---- bits that fly off and stay on the road ----
export class Debris{ constructor(scene,n=150){ const s=new THREE.BufferGeometry(),p=[],R=()=>Math.random()-.5;for(const[a,b,c]of[[[-.5,0,-.35],[.5,.06,-.2],[.1,-.05,.5]],[[.5,.06,-.2],[.35,.02,.42],[.1,-.05,.5]]])p.push(...a,...b,...c);s.setAttribute('position',new THREE.Float32BufferAttribute(p,3));s.computeVertexNormals();this.n=n;this.k=0;this.m=new THREE.InstancedMesh(s,new THREE.MeshStandardMaterial({roughness:.45,metalness:.25,side:THREE.DoubleSide}),n);this.m.count=0;this.m.frustumCulled=false;this.m.castShadow=true;this.b=[];this.g=[];this.s=scene;scene.add(this.m);this.o=new THREE.Object3D();this.c=new THREE.Color();this.m.setColorAt(0,this.c.set('#222')) }
  burst(x,y,z,vx,vz,n,cols){ for(let i=0;i<n;i++){const k=this.k;this.k=(k+1)%this.n;const a=Math.random()*6.28,v=Math.random()*4.5,sz=.02+Math.pow(Math.random(),2.2)*.17;this.b[k]={p:[x+Math.cos(a)*.3,y+Math.random()*.35,z+Math.sin(a)*.3],v:[vx*(.35+.6*Math.random())+Math.cos(a)*v,1+Math.random()*3.6,vz*(.35+.6*Math.random())+Math.sin(a)*v],r:[Math.random()*6,Math.random()*6,Math.random()*6],w:[(Math.random()-.5)*22,(Math.random()-.5)*22,(Math.random()-.5)*22],s:sz,y,on:1,t:0};this.m.setColorAt(k,this.c.set(cols[i%cols.length]))}this.m.count=Math.min(this.n,Math.max(this.m.count,this.b.length));this.m.instanceColor.needsUpdate=true }
  // a whole part, like the wing: it tumbles down the road
  part(o,vel,ground){ this.s.attach(o);o.visible=true;this.g.push({o,v:[vel[0]*.8+(Math.random()-.5)*3,3+Math.random()*2.4,vel[1]*.8+(Math.random()-.5)*3],w:[(Math.random()-.5)*9,(Math.random()-.5)*6,(Math.random()-.5)*9],y:ground,t:0}) }
  step(dt){ let any=0;for(let i=0;i<this.b.length;i++){const q=this.b[i];if(!q||!q.on)continue;any=1;q.v[1]-=9.8*dt;for(let j=0;j<3;j++){q.p[j]+=q.v[j]*dt;q.r[j]+=q.w[j]*dt}if(q.p[1]<q.y-.02&&q.v[1]<0){q.p[1]=q.y-.02;q.v[1]*=-.32;q.v[0]*=.62;q.v[2]*=.62;q.w=q.w.map(x=>x*.55);if(Math.hypot(...q.v)<.5)q.on=0}const o=this.o;o.position.set(...q.p);o.rotation.set(...q.r);if(!q.on){o.rotation.x=0;o.rotation.z=0;o.position.y=q.y+.005}o.scale.set(q.s,q.s*.7,q.s);o.updateMatrix();this.m.setMatrixAt(i,o.matrix)}if(any)this.m.instanceMatrix.needsUpdate=true;
    for(const q of this.g){if(q.t>9)continue;q.t+=dt;q.v[1]-=9.8*dt;const o=q.o;o.position.x+=q.v[0]*dt;o.position.y+=q.v[1]*dt;o.position.z+=q.v[2]*dt;o.rotation.x+=q.w[0]*dt;o.rotation.y+=q.w[1]*dt;o.rotation.z+=q.w[2]*dt;if(o.position.y<q.y+.12&&q.v[1]<0){o.position.y=q.y+.12;q.v[1]*=-.3;q.v[0]*=.66;q.v[2]*=.66;q.w=q.w.map(x=>x*.5);if(Math.hypot(...q.v)<.7)q.t=99}} }
}
