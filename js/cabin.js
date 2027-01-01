// The inside of a car: dash, seats, wheel, levers and dials as solid parts that move with the car, and the driver's own arms and legs.
import * as THREE from 'three';
import {BODY,part} from './parts.js';
import {loadPack,packNow,joined} from './shell.js';
import {mat} from './mats.js';
import {cabinLight,inCabin} from './cablight.js';
import {loadArms,armsReady} from './driver.js';
export {Arms} from './driver.js';
import {cabinMats,Cluster,Screen,Leds,clockFace,smallFaces,radioFace} from './trim.js';
const PK='assets/cabin.png',iurl=id=>`assets/car/${id}-i.png`,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},PI=Math.PI;
export const cabinReady=id=>!!(packNow(PK)&&packNow(iurl(id))&&armsReady());
export const loadCabin=id=>Promise.all([loadPack(PK),loadPack(iurl(id)),loadArms()]);
const GEO=new Map(),shared=(k,f)=>{let g=GEO.get(k);if(!g){g=f();for(const q of g.values())q.userData.keep=1;GEO.set(k,g)}return g};
export function trimCabins(keep){for(const[k,g]of GEO)if(k[0]==='@'&&!keep.has(k.slice(1).split('/')[0])){for(const q of g.values())q.dispose();GEO.delete(k)}}
const optGeo=k=>shared(k,()=>joined(packNow(PK).get(k))),inGeo=(id,k)=>shared('@'+id+'/'+k,()=>joined(packNow(iurl(id)).get(k)));
// one side of a mirrored part, or the mirror image of a part
export function half(g,left){ const n=g.attributes.position.count/2,q=new THREE.BufferGeometry(),s=left?0:n;for(const[k,z,a]of[['position',3],['normal',4],['aux',4],['uv',2]]){const b=g.attributes[k];if(!b)continue;q.setAttribute(k,new THREE.BufferAttribute(b.array.slice(s*z,(s+n)*z),z,b.normalized))}const m=g.index.count/2,I=g.index.array.slice(left?0:m,left?m:2*m);if(!left)for(let i=0;i<I.length;i++)I[i]-=n;q.setIndex(new THREE.BufferAttribute(I,1));q.computeBoundingSphere();q.computeBoundingBox();return q}
const fr=a=>new THREE.Matrix4().makeBasis(V(a[3],a[4],a[5]),V(a[6],a[7],a[8]),V(a[9],a[10],a[11])).setPosition(a[0],a[1],a[2]),place=(o,a)=>{fr(a).decompose(o.position,o.quaternion,o.scale);return o};
const PEDAL={Pg:.24,Pb:.15,Pc:.34};
// Which lever stands in the cabin. The lever you buy goes on every gearbox; its base, its pattern and the way it moves follow the gearbox.
const STICK={S_short:['T_short','K_low'],S_wood:['T_wood','K_slim'],S_tall:['T_tall','','S_tall'],S_pistol:['T_pistol','','S_pistol']};
// pad: paddles behind the wheel, either the ones you buy or what the car comes with. Then only a small selector stands on the tunnel.
export const leverOf=cfg=>{ const t=cfg.trans?part('trans',cfg.trans):{kind:'manual',n:6},m=t.kind==='manual'?'man':t.kind==='seq'?'seq':'auto',sp=part('shifter',cfg.shifter),k=sp.pad&&m==='man'?'S_stock':sp.kind,pad=m==='man'?'':sp.pad||(k==='S_stock'?BODY[cfg.body]?.pad||(m==='auto'?'std':''):''),icon=m==='man'?(t.n<6?'I_5':'I_6'):'I_s',n=t.n||6;
  if(pad)return {m:'auto',n,k,T:'T_auto',S:'S_auto',hand:0,pad};
  if(k==='S_gate')return {m,n,k,T:'T_gate',S:m==='man'?(n<6?'S_gate5':'S_gate6'):m==='seq'?'S_gateS':'S_gateA',hand:1};
  if(k==='S_link')return {m,n,k,T:'T_link',S:'S_link',icon,hand:1};
  if(k!=='S_stock'){const[T,K,S]=STICK[k];return {m,n,k,T,K,S,icon,hand:1}}
  return m==='man'?{m,n,k,T:'T_stock',K:'K_tall',icon,hand:1}:m==='seq'?{m,n,k,T:'T_seq',S:'S_seq',hand:1}:{m,n,k,T:'T_auto',S:'S_auto',hand:0} };
// where the hand finds each gear of an H pattern: sideways, forwards
const GATE=[[-1,1],[-1,-1],[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]];
// builds base, gaiter and lever into S. The lever is a group that turns round its pivot; the top of the gaiter goes with it
export function makeLever(S,L,I,add){ const G=to=>{const g=new THREE.Group();to.add(g);return g},i=I[L.T],lv=G(S),q=G(lv);if(L.S)add(L.S,S);lv.position.z=i.piv;q.position.z=-i.piv;add(L.T,q);if(L.icon&&i.top){const c=G(q);c.position.set(0,i.top[2]||0,i.top[0]);c.scale.set(i.top[1],i.top[1],1);add(L.icon,c)}let K=null;if(L.K){K=G(S);K.matrixAutoUpdate=false;K.userData.h=I[L.K].h;add(L.K,K)}lv.userData={i,K};return lv }
export function tipLever(lv,x,y){ const{i,K}=lv.userData;lv.rotation.set(-y,x,0);if(K){const h=K.userData.h,a=h-i.piv,e=K.matrix.elements;e[8]=Math.tan(x)*a/h;e[9]=Math.tan(y)*a/h;K.matrixWorldNeedsUpdate=true} }
// Paddles: one drawing, used twice. The right one picks a higher gear, the left one a lower one. They sit on the wheel and turn with it, or on the column and stay.
// Where a paddle stands in the axes of the wheel; the back of every blade, where the fingers lie, is at the same depth
export const PADBACK=-.0285;
export function makePads(id,P,wi,W,spin,add){ const gt=wi.gt?1:0,o=[];for(const s of[1,-1]){const G=new THREE.Group();(P.col?W:spin).add(G);G.scale.set(s*(gt?.90:1),1,1);G.position.y=gt?-.014:0;add('PB_'+id,G);if(wi.z&&!P.col&&s>0)add('PB_column',G);const g=new THREE.Group();g.position.set(...P.p);G.add(g);const q=new THREE.Group();q.position.set(-P.p[0],-P.p[1],-P.p[2]);g.add(q);add('PD_'+id,q);add('PM_'+id+(s>0?'+':'-'),q);let w=null;if(P.w){w=new THREE.Group();w.position.set(...P.w);G.add(w);const r=new THREE.Group();r.position.set(-P.w[0],-P.w[1],-P.w[2]);w.add(r);add('PW_'+id,r)}o.push({g,w,P,s,v:0,gt})}return o }
// pulled to the stop in a twentieth of a second, held a moment, then the spring throws it back and it settles
export function pullPads(pads,st,dt,snap){ const p=st.shift,on=p>0&&p<1;for(const d of pads){const mine=on&&(st.dir>0)===(d.s>0),w=mine?ss(0,.17,p)*(1-ss(.36,.52,p)):0,k=mine?1:snap?1:1-Math.exp(-dt*26);d.v+=(w-d.v)*k;const over=mine&&p>.50?-.06*Math.sin((p-.50)*40)*Math.exp(-(p-.50)*14):0,a=(d.v+over)*d.P.a;d.g.rotation.y=-a;if(d.w)d.w.rotation.y=a*d.P.gr} }
// ---- room for a seat ----
// Doors, sills, tunnel, rear wall and roof lining around each seat, as maps with 2 cm steps. A seat that is too wide for a car is made narrower
// and moved until nothing of it reaches into the trim.
const ROOM=new Map(),FIT=new Map(),RG=.02,RY=80,RZ=130;
function roomFor(id,car,I,geos){ if(ROOM.has(id))return ROOM.get(id);const R=I.seats.map(()=>({w:new Float32Array(RY*RZ).fill(9),c:new Float32Array(RY*RZ).fill(-9),b:new Float32Array(RY*64).fill(-9),r:new Float32Array(RZ*64).fill(9)})),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3(),E=new THREE.Vector3();
  const zo=I.seats[0][2]-1.1;for(const[g,m]of geos){const P=g.attributes.position,ix=g.index,n=ix?ix.count:P.count;for(let i=0;i<n;i+=3){A.fromBufferAttribute(P,ix?ix.getX(i):i);B.fromBufferAttribute(P,ix?ix.getX(i+1):i+1);C.fromBufferAttribute(P,ix?ix.getX(i+2):i+2);if(m){A.applyMatrix4(m);B.applyMatrix4(m);C.applyMatrix4(m)}N.subVectors(B,A).cross(E.subVectors(C,A));const l=N.length();if(l<1e-9)continue;N.multiplyScalar(1/l);const k=Math.min(50,Math.ceil(Math.max(A.distanceTo(B),A.distanceTo(C),B.distanceTo(C))/(RG*.8)));
      for(let a=0;a<=k;a++)for(let b=0;b<=k-a;b++){const u=k?a/k:0,v=k?b/k:0,x=A.x+(B.x-A.x)*u+(C.x-A.x)*v,y=A.y+(B.y-A.y)*u+(C.y-A.y)*v,z=A.z+(B.z-A.z)*u+(C.z-A.z)*v,Y=y/RG|0,Z=(z-zo)/RG|0;if(Y<0||Y>=RY||Z<0||Z>=RZ)continue;
        I.seats.forEach((p,s)=>{const q=Math.sign(p[0])||1,dx=(x-p[0])*q,o=R[s];if(Math.abs(dx)<.62){const X=Math.min(63,Math.max(0,(dx+.64)/RG|0));if(Math.abs(N.z)>.5&&z<p[2]-.18&&Math.abs(dx)<.26)o.b[Y*64+X]=Math.max(o.b[Y*64+X],z);if(Math.abs(N.y)>.5&&y>p[1]+.55)o.r[Z*64+X]=Math.min(o.r[Z*64+X],y)}if(Math.abs(N.x)>.35){if(dx>.10&&dx<.75)o.w[Y*RZ+Z]=Math.min(o.w[Y*RZ+Z],dx);if(dx<-.08&&dx>-.75)o.c[Y*RZ+Z]=Math.max(o.c[Y*RZ+Z],dx)}})}}}
  const o={R,zo};ROOM.set(id,o);return o }
// how far a seat reaches into what is around it: [door side, tunnel side, rear wall, roof]
function seatOut(rm,s,p,P,m,e){ const o=rm.R[s],q=Math.sign(p[0])||1,v=new THREE.Vector3();e.fill(0);for(const a of P){v.copy(a).applyMatrix4(m);const dx=(v.x-p[0])*q,Y=v.y/RG|0,Z=(v.z-rm.zo)/RG|0;if(Y<0||Y>=RY||Z<0||Z>=RZ)continue;const X=Math.min(63,Math.max(0,(dx+.64)/RG|0));
    if(a.y>.07){const w=o.w[Y*RZ+Z],c=o.c[Y*RZ+Z];if(dx>.05&&w<9)e[0]=Math.max(e[0],dx-w+.008);if(dx<-.05&&c>-9)e[1]=Math.max(e[1],c-dx+.008)}const b=o.b[Y*64+X];if(b>-9&&v.z<p[2])e[2]=Math.max(e[2],b-v.z+.008);const r=o.r[Z*64+X];if(r<9&&v.y>p[1]+.4)e[3]=Math.max(e[3],v.y-r+.008)}return e }
export function fitSeat(id,car,I,geos,seat,s,G){ const key=id+'/'+seat+'/'+s;if(FIT.has(key))return FIT.get(key);const rm=roomFor(id,car,I,geos()),p=I.seats[s],q=Math.sign(p[0])||1,P=[];for(const[,g]of G){const A=g.attributes.position,st=Math.max(1,Math.floor(A.count/900));for(let i=0;i<A.count;i+=st)P.push(new THREE.Vector3().fromBufferAttribute(A,i))}
  const m=new THREE.Matrix4(),Q=new THREE.Quaternion(),X1=new THREE.Vector3(1,0,0),pos=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),e=[0,0,0,0],at=f=>{pos.set(p[0]+f.x*q,p[1]+f.y,p[2]+f.z);sc.set(f.w,f.h,f.d);Q.setFromAxisAngle(X1,-(I.rec-.40)+f.r);return seatOut(rm,s,p,P,m.compose(pos,Q,sc),e)};
  const f={x:0,y:0,z:0,w:1,h:1,d:1,r:0};at(f);f.e0=e.slice();for(let i=0;i<44;i++){at(f);const[a,b,c,d]=e;if(Math.max(a,b,c,d)<.003)break;if(a>.002&&b>.002)f.w=Math.max(.80,f.w-Math.max(.01,(a+b)*.8));else if(a>.002){f.x-=Math.min(.02,a*.7);if(f.x<-.05){f.x=-.05;f.w=Math.max(.80,f.w-a)}}else if(b>.002){f.x+=Math.min(.02,b*.7);if(f.x>.05){f.x=.05;f.w=Math.max(.80,f.w-b)}}
    if(c>.002){if(f.z<.04)f.z+=Math.min(.02,c*.7);else if(f.r<.17)f.r+=Math.min(.03,c*.8);else if(f.z<.10)f.z+=Math.min(.02,c*.7);else f.d=Math.max(.80,f.d-c*.6)}if(d>.002)f.h=Math.max(.84,f.h-d*.8)}at(f);f.e1=e.slice();FIT.set(key,f);return f }
export class Cabin{
  constructor(cfg,car,o={}){ const u=car.userData,I=this.I=u.I.in,A=this.A=packNow(PK);this.cfg=cfg;this.o=o;this.car=car;this.id=cfg.body;const root=this.root=new THREE.Group();root.name='cabin';u.body.add(root);this.U=cabinLight(I,!!BODY[cfg.body].open);const U=this.U;root.updateMatrixWorld=function(f){THREE.Object3D.prototype.updateMatrixWorld.call(this,f);U.uCab.value.copy(this.matrixWorld).invert()};this.LM={};this.M=cabinMats(cfg);this.T={};this.pick=[];this.t=0;this.ang=0;const N=A.info.opt;
    const bare=cfg.trim==='race',strip=/^s[1234]$/.test(cfg.weight);
    const add=(geos,to,cat)=>{for(const[k,g]of geos){if(this.M.hidden?.has(k))continue;const m=new THREE.Mesh(g,this.mt(k));m.name=k;m.receiveShadow=!/^(icons|stitch|screen|gauge|rvm|leds|glass)/.test(k);m.castShadow=!!o.cast&&/^(seat|dash|leather|suede|carbon|shell|trimB|wheelB|wood)/.test(k);if(/^(stitch|icons)/.test(k))m.renderOrder=1;m.userData.cat=cat;to.add(m);if(cat)this.pick.push(m)}return to},G=(to=root)=>{const g=new THREE.Group();to.add(g);return g};this.add=add;
    const gk=this.gk=part('gauges',cfg.gauges).kind,s=o.spec||{redline:7000,vmax:60,idle:850};this.cl=new Cluster(gk,N[gk],{redline:s.redline||7000,vmax:o.vmax||s.vmax||62,metric:o.metric,idle:s.idle||850,turbo:cfg.induction!=='na',glow:BODY[cfg.body].glow});this.T.gauge=this.cl.t;
    add(inGeo(cfg.body,'I'),root,'trim');const B=packNow(iurl(cfg.body));if(B.groups.includes('RS')&&!bare&&!strip)add(inGeo(cfg.body,'RS'),root,'trim');if(B.groups.includes('B3')&&cfg.belts!=='six')add(inGeo(cfg.body,'B3'),root,'belts');
    this.ped={};for(const[k,p]of I.ped){if(!B.groups.includes(k))continue;const g=G();g.position.set(...p);const q=G(g);q.position.set(-p[0],-p[1],-p[2]);add(inGeo(cfg.body,k),q);this.ped[k]=g}
    const kind=cfg.trans?part('trans',cfg.trans).kind:'manual';if(kind!=='manual'&&kind!=='seq'&&this.ped.Pc)this.ped.Pc.visible=false;this.kind=kind;
    // steering wheel
    const w=part('swheel',cfg.swheel).kind,wi=N[w];this.R=wi.R;this.gt=wi.gt;const W=this.wheel=place(G(),I.sw);W.translateZ(wi.z||0);this.spin=G(W);add(optGeo(w),this.spin,'swheel');
    // shifter and handbrakes
    const lk=this.lk=leverOf(cfg),S=this.shB=place(G(),I.sh);this.lever=makeLever(S,lk,N,(k,to)=>add(optGeo(k),to,'shifter'));this.si=N[lk.T];this.byHand=!!lk.hand;this.tip=[0,0];
    if(lk.pad)this.pads=makePads(lk.pad,N.paddles[lk.pad],wi,W,this.spin,(k,to)=>add(optGeo(k),to,'shifter'));
    this.hyd=!!part('steer',cfg.steer).hb;const hb=(base,mv,at)=>{const g=place(G(),at),i=N[base];add(optGeo(base),g);const p=G(g);p.position.set(...i.p);const q=G(p);q.position.set(-i.p[0],-i.p[1],-i.p[2]);add(optGeo(mv),q);p.userData.r=i.r;return p};this.hbl=hb('H_lever','HM_lever',I.hb);if(this.hyd)this.hbh=hb('H_hydro','HM_hydro',I.hy);
    // dials
    const ga=place(G(),I.ga);add(optGeo(gk),ga,'gauges');this.nd=[];
    for(const d of N[gk].d||[]){const[x,y,R,k]=d,g=G(ga);g.position.set(x,y,R>.03?.0045:.0022);const n=new THREE.Mesh(needle(R),needleMat());n.name='needle';g.add(n);this.nd.push([g,k])}
    // wheels that turn: the open works on the dash, and those in the clockwork dials
    this.wh=[];for(const q of I.gears||[]){if(!B.groups.includes(q.k))continue;const g=place(G(),q.f),t=G(g),b=G(t);b.matrixAutoUpdate=false;b.matrix.copy(fr(q.f)).invert();add(inGeo(cfg.body,q.k),b,'trim');this.wh.push([t,q.w])}
    for(const q of N[gk].gears||[]){const g=G(ga);g.position.set(...q.p);const t=G(g);add(optGeo(q.k),t,'gauges');this.wh.push([t,q.w])}
    // seats
    const seat=part('seats',cfg.seats).kind;const around=()=>{const L=[];for(const k of['I','DI','EI'])if(B.groups.includes(k))for(const[n,g]of inGeo(cfg.body,k))if(!/^(stitch|seat|belt|rvm|glass|net|icons)/.test(n))L.push([g,null]);return L};this.seats=I.seats.map((p,i)=>{const g=G(),f=fitSeat(cfg.body,car,I,around,seat,i,optGeo(seat));g.position.set(p[0]+f.x*(Math.sign(p[0])||1),p[1]+f.y,p[2]+f.z);g.scale.set(f.w,f.h,f.d);g.rotation.x=-(I.rec-.40)+f.r;add(optGeo(seat),g,'seats');if(cfg.belts==='six')add(optGeo(seat==='C_carbon'?'B_harnessC':'B_harness'),g,'belts');return g});
    this.leds=this.T.leds?this.L:null;this.set({rpm:s.idle||850,v:0,gear:0,n:1,boost:0,steer:0,thr:0,brk:0},1) }
  // materials that belong to this one cabin
  mt(k){ return this.LM[k]||(this.LM[k]=/^(gauge|wscreen|leds|screenW?|screenP|clock|smallg|radio|rvm|glass.*|icons)$/.test(k)?this.mt0(k):inCabin(this.mt0(k),this.U)) }
  mt0(k){ if(k==='glow')return new THREE.MeshStandardMaterial({color:'#101214',roughness:.4,emissive:BODY[this.id].glow||'#8fd8ff',emissiveIntensity:2.1});if(this.M[k])return this.M[k];const lit=(t,e=1)=>{const m=new THREE.MeshStandardMaterial({color:'#050607',roughness:.16,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:e});return m};let m;
    if(k==='gauge'){m=new THREE.MeshStandardMaterial({map:this.T.gauge,roughness:.45,emissive:'#ffffff',emissiveMap:this.T.gauge,emissiveIntensity:this.cl.live?.95:.42})}
    else if(k==='wscreen'){this.wc=this.wc||new Cluster('G_race',{live:1,w:.290,h:.112*1.52},{...this.cl.o});this.wc.c.height;m=lit(this.wc.t,.95)}
    else if(k==='leds'){this.L=new Leds();this.T.leds=this.L.t;m=new THREE.MeshStandardMaterial({color:'#0a0b0c',roughness:.2,emissive:'#ffffff',emissiveMap:this.L.t,emissiveIntensity:2.4})}
    else if(k==='screen'||k==='screenW'||k==='screenP'){this.scr=new Screen(...{screen:[640,360],screenW:[960,355],screenP:[480,505]}[k]);this.scr.home(BODY[this.cfg.body].name);m=lit(this.scr.t,.80)}
    else if(k==='clock'||k==='smallg'||k==='radio'){const t={clock:clockFace,smallg:smallFaces,radio:radioFace}[k]();m=new THREE.MeshStandardMaterial({map:t,roughness:.45,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:k==='radio'?.7:.25})}
    else if(k==='rvm'){m=new THREE.MeshStandardMaterial({color:'#e4e8ec',metalness:1,roughness:.02,envMapIntensity:.9});this.rvm=m}
    else return mat(k);
    m.name=k;this.M[k]=m;return m }
  // the rear-view mirror shows a live picture when it gets one
  view(t){ if(!this.rvm)return;const m=this.rvm;if(t&&!m.emissiveMap){m.metalness=0;m.color.set('#000');m.roughness=.3;m.emissive.set('#fff');m.emissiveMap=t;m.emissiveIntensity=1;m.needsUpdate=true}else if(!t&&m.emissiveMap){m.emissiveMap=null;m.emissive.set('#000');m.metalness=1;m.color.set('#e4e8ec');m.roughness=.02;m.needsUpdate=true} }
  // st: rpm, v (m/s), gear, boost (psi), steer (road wheel angle), thr, brk, clu, hb, shift (0..1 while the lever moves), dir, lap, best, delta, temp, map, rev
  set(st,snap,dt=.016){ const k=snap?1:Math.min(1,dt*18);this.ang=st.steer*(this.o.ratio||10.5);this.spin.rotation.z=this.ang;
    for(const[q,v]of[['Pg',st.thr],['Pb',st.brk],['Pc',st.clu||0]]){const g=this.ped[q];if(g){g.userData.v=(g.userData.v||0)+((v||0)-(g.userData.v||0))*k;g.rotation.x=-PEDAL[q]*g.userData.v}}
    if(this.hbl){const h=this.hyd?0:st.hb||0;this.hbl.rotation.x+=((h*this.hbl.userData.r)-this.hbl.rotation.x)*k}if(this.hbh)this.hbh.rotation.x+=((st.hb||0)*this.hbh.userData.r-this.hbh.rotation.x)*k;
    if(this.pads)pullPads(this.pads,st,dt,snap);this.gearpos(st,dt);const o=this.cl.o,A=(225-270*0)*PI/180,sw=270*PI/180;for(const[g,q]of this.nd){let f=q==='rpm'?st.rpm/(this.cl.rmax*1000):q==='mph'?st.v*(o.metric?3.6:2.23694)/this.cl.vmax:q==='boost'?(o.turbo?(st.boost||0)/30:.35+.5*st.rpm/o.redline):q==='temp'?.28+.30*(st.temp??.6):.72;f=clamp(f,-.02,1.03);const a=A-sw*f;g.rotation.z+=(a-g.rotation.z)*(snap?1:Math.min(1,dt*22))}
    if(this.wh.length){const a=this.wa=((this.wa||0)+dt*(st.rpm||0)*.0011)%(PI*2e4),b=this.wb=(this.wb||0)+dt;for(const[t,w]of this.wh)t.rotation.z=w==='swing'?2.1*Math.sin(b*15):a*w}
    this.t+=dt;const every=this.cl.live?.05:.08;if(snap||this.t>every){this.t=0;this.cl.draw(st);if(this.wc)this.wc.draw(st);if(this.scr&&st.map&&(this.sn=(this.sn||0)+1)%6===0)this.scr.track(st.map,st)}
    if(this.L){const r=st.rpm/o.redline;this.L.set(clamp((r-.62)/.33,0,1),r>.972&&(performance.now()/60&1))} }
  // The lever. st.shift runs 0 -> 1 during a change, st.from and st.gear are the gears.
  // H pattern: the hand leans on it, it snaps out of gear, crosses neutral, waits a moment while the synchronizer matches the speeds, then drops in and settles.
  // Sequential: one short throw to the stop, a push forward for a lower gear, a pull for a higher one, and the spring brings it back.
  gearpos(st,dt=.016){ const{i}=this.lever.userData,m=this.lk.m,p=st.shift,on=p>0&&p<1;let x=0,y=0;const w=this.lt=(this.lt||0)+dt;
    if(m==='man'){ const five=this.lk.n<6,at=n=>GATE[clamp(n,0,7)],to=st.rev?[five?1:2,-1]:st.n?[0,0]:at(st.gear),fr_=st.rev||st.n?to:at(st.from??st.gear);
      if(on&&!st.rev){const same=fr_[0]===to[0],out=ss(.10,.30,p),x1=same?0:ss(.26,.54,p),lean=.07*ss(0,.10,p)*(1-out);
        const syn=same?ss(.32,.50,p):ss(.44,.60,p),drop=ss(.68,.80,p),over=drop*Math.exp(-(p-.80)*(p>.80?26:0))*Math.cos((p-.80)*(p>.80?46:0))*.05;
        y=fr_[1]*(1-out-lean)+to[1]*(syn*.46+drop*.54+over);x=lerp(fr_[0],to[0],x1)}else[x,y]=to;
      x=x*i.rx+(this.lk.S==='S_gate6'?i.x0:0);y*=i.ry }
    else if(this.lk.hand||m==='seq'){ const a=on?(p<.36?ss(0,.36,p)*(1+.05*Math.sin(Math.max(0,p-.28)*39)):1-ss(.50,.90,p)*(1+.10*Math.sin(clamp((p-.74)/.26,0,1)*PI))):0,d=st.dir>0?-1:1;
      if(this.lk.S==='S_gateA'){x=st.rev?-.1137:.1232;y=st.rev?.1419:-.1973+d*a*.1418}else y=st.rev?i.sy*.9:d*a*i.sy }
    else y=st.rev?i.ry:st.n?i.ry*.5:0;
    if(on)this.gp=[x,y];else{const g=this.gp||(this.gp=[x,y]),e=1-Math.exp(-dt*16);g[0]+=(x-g[0])*e;g[1]+=(y-g[1])*e;[x,y]=g}
    // engine and road come up through the linkage, and the gearbox rocks when the load changes
    const k=this.lk.k==='S_stock'&&m==='man'?1.5:m==='seq'?1.2:.9,v=.0011*k*(1-.55*clamp((st.rpm-900)/4200,0,1)),r=Math.min(60,st.rpm/60*PI);this.rock=(this.rock||0)+(((st.thr||0)*.010-(st.brk||0)*.007)*k-(this.rock||0))*Math.min(1,dt*9);
    const T=this.tip;T[0]=x+Math.sin(w*r)*v;T[1]=y+Math.sin(w*r*1.31+1.)*v*.7-this.rock*.55;tipLever(this.lever,T[0],T[1]) }
  // top of the lever in the axes of the car body
  knob(v){ const i=this.si;return this.lever.localToWorld(v.set(0,i.y||0,i.h-i.piv)) }
  dispose(){ this.root.removeFromParent();for(const k in this.LM){const m=this.LM[k];if(m.userData.U)m.dispose()}for(const k in this.M){const m=this.M[k];if(m?.isMaterial&&!m.userData.shared)m.dispose()}this.cl.t.dispose();this.wc?.t.dispose();this.scr?.t.dispose();this.L?.t.dispose() }
}
let nG=null,nM=null;const nGs=new Map();
function needle(R){ let g=nGs.get(R);if(g)return g;const L=R*.80,b=R*.20,w=R*.034+.0005,P=[-b,-w*1.3,0,-b,w*1.3,0,L,w*.32,0,L,-w*.32,0],z=.0009,q=new THREE.BufferGeometry();const v=[],n=[],ix=[];for(let i=0;i<12;i+=3)v.push(P[i],P[i+1],z);for(let i=0;i<4;i++)n.push(0,0,1);ix.push(0,2,1,0,3,2);const s=20;v.push(0,0,z*2.4);n.push(0,0,1);for(let i=0;i<=s;i++){const a=i/s*2*PI;v.push(Math.cos(a)*R*.13,Math.sin(a)*R*.13,z*2.4);n.push(0,0,1);if(i)ix.push(4,4+i,5+i)}q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));const c=[];for(let i=0;i<v.length/3;i++)c.push(...(i<4?[1,.18,.08]:[.05,.05,.055]));q.setAttribute('color',new THREE.Float32BufferAttribute(c,3));q.setIndex(ix);q.userData.keep=1;nGs.set(R,q);return q }
function needleMat(){if(!nM){nM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});nM.userData.shared=1;nM.name='needle'}return nM}
// one part of the cabin on its own, for its picture in the shop
export function cabinPart(cat,id,cfg){ const A=packNow(PK);if(!A)return null;const q={...cfg,[cat]:id},M=cabinMats(cat==='trim'?{...cfg,trim:id}:q),p=part(cat,id),G=new THREE.Group(),own_=[];const T={};const get=k=>{if(M[k])return M[k];if(k==='gauge'){const c=new Cluster(p.kind,A.info.opt[p.kind],{redline:8000,vmax:70,metric:0,idle:900,turbo:1});c.draw({rpm:5200,v:38,gear:2,boost:12,temp:.6,lap:71.42,best:70.98,delta:-.21});T.g=c;const m=new THREE.MeshStandardMaterial({map:c.t,emissive:'#fff',emissiveMap:c.t,emissiveIntensity:.6,roughness:.5});own_.push(m);return M[k]=m}if(k==='leds'){const L=new Leds();L.set(.8);const m=new THREE.MeshStandardMaterial({color:'#0a0b0c',emissive:'#fff',emissiveMap:L.t,emissiveIntensity:2});own_.push(m);return M[k]=m}if(k==='wscreen'){const m=new THREE.MeshStandardMaterial({color:'#071016',emissive:'#1b5a7a',emissiveIntensity:.7});own_.push(m);return M[k]=m}if(k==='glow'){const m=new THREE.MeshStandardMaterial({color:'#101214',roughness:.4,emissive:BODY[cfg?.body]?.glow||'#8fd8ff',emissiveIntensity:2.1});own_.push(m);return M[k]=m}return mat(k)};
  const add=(k,to=G)=>{for(const[n,g]of optGeo(k)){const m=new THREE.Mesh(g,get(n));m.name=n;to.add(m)}};let v='seat';
  if(cat==='seats')add(p.kind);else if(cat==='trim')add('C_gt');else if(cat==='belts'){add(id==='six'?'C_bucket':'C_comfort');if(id==='six')add('B_harness')}else if(cat==='swheel'){add(p.kind);v='wheel'}else if(cat==='gauges'){add(p.kind);for(const q of A.info.opt[p.kind].gears||[]){const g=new THREE.Group();g.position.set(...q.p);G.add(g);add(q.k,g)}v='gauge'}else if(cat==='shifter'&&leverOf(q).pad){const wk=part('swheel',cfg.swheel).kind,N=A.info.opt,pd=leverOf(q).pad,W=new THREE.Group();G.add(W);W.userData.wk=wk;makePads(pd,N.paddles[pd],N[wk],W,W,add);v='pads'}else if(cat==='shifter'){const L=leverOf(q);tipLever(makeLever(G,L,A.info.opt,add),0,0);v='lever'}
  G.userData={view:v,free(){for(const k in M){const m=M[k];if(m?.isMaterial&&!m.userData.shared)m.dispose()}T.g?.t.dispose()}};return G }
