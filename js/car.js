// Puts a car together from its modelled shell, bolt-ons, wheels, driver and paint.
import * as THREE from 'three';
import {BODY,part} from './parts.js';
import {loadPack,packNow,joined} from './shell.js';
import {mat,own,paintMat,discMat,shade,carbonMat} from './mats.js';
import {makeWheel,rimMat,calMat} from './wheel.js';
import {dirtSet,dirty,setDirt,SKIN,PU,RU} from './dirt.js';
import {numberTex,plateTex,canvas} from './tex.js';
import {Cabin,cabinReady,loadCabin,trimCabins,half} from './cabin.js';
import {piece,ready,load} from './mech.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const FAN='part/fancar',clamp=(x,a,b)=>x<a?a:x>b?b:x;
const W='assets/wheels.png',W2='assets/wheels2.png',url=(id,lo)=>`assets/car/${id}${lo?'-r':''}.png`;
export const carReady=(id,lo)=>!!(packNow(url(id,lo))&&packNow(W)&&packNow(W2)&&(lo||cabinReady(id)));
export const loadCar=(id,lo)=>Promise.all([loadPack(url(id,lo)),loadPack(W),loadPack(W2),...(lo?[]:[loadCabin(id)])]);
export const carInfo=id=>(packNow(url(id,0))||packNow(url(id,1)))?.info||null;
export const loadDriver=()=>loadPack('assets/driver.png');
const GEO=new Map();   // joined geometry per car and level, shared by every copy
const shared=(k,f)=>{let g=GEO.get(k);if(!g){g=f();for(const q of g.values?g.values():[g])q.userData.keep=1;GEO.set(k,g)}return g};
// one side of a door. A piece that was not mirrored (the frame of a canopy) hangs on the left one as a whole
const sided=(L,s)=>L.filter(z=>z.mir||s>0).map(z=>z.mir?{...z,geo:half(z.geo,s>0)}:z);
const plates=new Map();
const plateMat=t=>{let m=plates.get(t);if(!m){m=shade(new THREE.MeshStandardMaterial({map:plateTex(t),roughness:.42}));m.userData.stay=1;plates.set(t,m);if(plates.size>24){const k=plates.keys().next().value;plates.get(k).map.dispose();plates.get(k).dispose();plates.delete(k)}}return m};
const nums=new Map();
const numMat=n=>{let m=nums.get(n);if(!m){const t=numberTex(n,'#101214','#ffffff');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m=shade(new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.userData.stay=1;nums.set(n,m)}return m};
let blobT=null;
// soft shadow under the car, darker by the tires
function blob(){ if(blobT)return blobT;const w=128,h=256,D=new Uint8Array(w*h*4);const rb=(x,y,a,b,r)=>{const dx=Math.max(Math.abs(x)-a+r,0),dy=Math.max(Math.abs(y)-b+r,0);return Math.hypot(dx,dy)-r};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i+.5)/w*2-1,y=(j+.5)/h*2-1,d=rb(x*1.25,y*2.6,.86,2.16,.35);let a=.93*(1-THREE.MathUtils.smoothstep(d,-.34,.30));const q=(j*w+i)*4;D[q]=D[q+1]=D[q+2]=0;D[q+3]=255*Math.min(1,a)}
  blobT=new THREE.DataTexture(D,w,h,THREE.RGBAFormat);blobT.magFilter=blobT.minFilter=THREE.LinearFilter;blobT.needsUpdate=true;return blobT }
// heights and widths along the car, sampled from the modelled body
export function profile(I){const P=I.prof,at=(a)=>z=>{const t=Math.max(0,Math.min(a.length-1.001,(z-P.z0)/P.dz)),i=t|0;return a[i]+(a[i+1]-a[i])*(t-i)};return{Y0:at(P.deck),bot:at(P.bot),hw:at(P.w),roof:P.roof.length?at(P.roof):()=>I.H,zf:I.zf,zr:I.zr,hl:I.hl,W:I.W,R:I.R}}
const rivalM=new Map();   // the others share one set of finishes, and one coat of dust
const rival=k=>{let m=rivalM.get(k);if(!m){m=dirty(own(k),RU,SKIN[k]==='w'?'g':SKIN[k]||'p');m.userData.shared=1;rivalM.set(k,m)}return m};
export function wheelSpec(cfg,I,lo,U){ const B=BODY[cfg.body],wh=part('wheels',cfg.wheels),ti=part('tires',cfg.tires),br=part('brakes',cfg.brakes),R=I?I.R:B.g.r;
  return {R:R-.002,wf:B.tw[0]*wh.w/1000,wr:B.tw[1]*wh.w/1000,rim:wh.rim,rimMat:rimMat(wh.rim,cfg.rimColor||'#c9ced2',0,U),dirt:U,tread:ti.tread,tireName:ti.name.toUpperCase().replace(/ (TIRE|PERFORMANCE)$/,''),disc:br.disc,calMat:calMat(br.cal||'#8d9297'),discMat:discMat(br.ceramic?1:0,br.id==='stock'?2:/pads|bbk6|bbk8/.test(br.id)?1:0,(lo|0)<2&&I),big:br.disc>.3,cal8:br.id==='bbk8',lo:lo|0} }
// opt: lo (0 garage, 1 your car in a race, 2 the others), lights, driver, plate, env, shadow
const STAND={};
// does a spoiler stand on the lid or on the body beside it? Points on both skins near the spoiler decide
function standsOn(key,parts,lid,body){ if(key in STAND)return STAND[key];const feet=[],lo=[9,9,9],hi=[-9,-9,-9],duck=key.endsWith('duck');
  for(const o of parts){if(!o.isMesh)continue;const g=o.geometry.attributes.position,k=Math.max(1,Math.floor(g.count/220));for(let i=0;i<g.count;i+=k){const p=[g.getX(i),g.getY(i),g.getZ(i)];if(duck&&Math.abs(p[0])>.35)continue;feet.push(p);for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[a]-.05);hi[a]=Math.max(hi[a],p[a]+.05)}}}
  const skin=g=>{const L=[];for(const m of g.children){if(!m.isMesh||parts.includes(m)||!/^(paint|carbon|glassR|frit|gloss|trim)$/.test(m.name))continue;const P=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:P.count,at=i=>{const q=I?I.getX(i):i;return[P.getX(q),P.getY(q),P.getZ(q)]};
      for(let i=0;i<n;i+=3){const a=at(i),b=at(i+1),c=at(i+2);let out=0;for(let k=0;k<3;k++)if(Math.max(a[k],b[k],c[k])<lo[k]||Math.min(a[k],b[k],c[k])>hi[k])out=1;if(out)continue;const N=Math.min(24,1+Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]))/.02));for(let u=0;u<=N;u++)for(let v=0;v<=N-u;v++){const s=u/N,t=v/N;L.push([a[0]+(b[0]-a[0])*s+(c[0]-a[0])*t,a[1]+(b[1]-a[1])*s+(c[1]-a[1])*t,a[2]+(b[2]-a[2])*s+(c[2]-a[2])*t])}}}return L};
  const near=(p,L)=>{let d=9;for(const q of L){const x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2],e=x*x+y*y+z*z;if(e<d)d=e}return Math.sqrt(d)},A=skin(lid),B=skin(body);let a=0,b=0,c=0;for(const p of feet){const u=near(p,A),v=near(p,B);if(Math.min(u,v)<.03){u<v?a++:b++;if(u<.035)c++}}return STAND[key]=duck?a>b:c>.25*(a+b) }   // wing posts with one foot on the lid go with the lid
export function buildCar(cfg,opt={}){
  const lo=opt.lo|0,B=BODY[cfg.body],pk=packNow(url(cfg.body,lo?1:0)),I=pk.info,G=new THREE.Group(),body=new THREE.Group();G.add(body);
  const DU=lo>1?RU:dirtSet();DU.uDt.value.z=I.zf;DU.uDt.value.w=I.zr;DU.uDb.value.set(I.R,I.belt||.9,0,1);const paint=dirty(paintMat(cfg,I,opt),DU,'p'),mats={paint,plate:plateMat(opt.plate||(B.name.toUpperCase()+' '+(cfg.number??7))),number:numMat(cfg.number??7)};
  const L=!!opt.lights;mats.drl=own('drl');mats.drl.emissiveIntensity=L?3.4:1.5;mats.tail=mats.taill=own('taill');mats.taill.emissiveIntensity=L?1.6:.75;mats.proj=own('proj');mats.proj.emissiveIntensity=L?5:.0;mats.reflect=own('reflect');mats.reflect.emissiveIntensity=L?2.2:0;mats.bulb=own('bulb');mats.bulb.emissiveIntensity=L?6:.2;
  if(!lo||lo===1){mats.seat=own('seat');mats.seat.color.set(I.trimcol||'#1a1b1e')}
  if(lo>1){for(const k of['glassS','glassF','glassR','glassT'])mats[k]=rival('glassLo')}
  mats.flap=mat('rubber');mats.suit=mats.helmet=null;
  // the metal under the panels is sprayed in a dull version of the body color
  if(!lo){const c=mats.under=own('under');if(cfg.paint!=='carbon'&&cfg.weight!=='s4')c.color.set(cfg.color).lerp(new THREE.Color('#5c6164'),.42).multiplyScalar(.80);else c.color.set('#24262a');mats.lampw=own('lampw')}
  const get=(k)=>mats[k]||(mats[k]=!SKIN[k]?mat(k):lo>1?rival(k):dirty(own(k),DU,SKIN[k],k==='glassF'&&(DU.uWp={value:new THREE.Vector4(.30,.9,1.8,.62)})));
  const add=(geos,to,cast=true)=>{const out=[];for(const[k,g]of geos){const m=new THREE.Mesh(g,get(k));m.name=k;const see=/^(glass|lens)/.test(k);m.castShadow=cast&&!see&&!/^(drl|proj|lampch|seal|mirror|number)/.test(k);m.receiveShadow=lo<2&&!see;if(see)m.renderOrder=k==='lens'?3:2;to.add(m);out.push(m)}return out};
  const grp=(k,to=body)=>pk.groups.includes(k)?add(shared(cfg.body+(lo?'r':'')+k,()=>joined(pk.get(k))),to):[];
  {const L=grp(String(lo)),w=DU.uWp&&L.find(m=>m.name==='glassF');if(w){const g=w.geometry;g.boundingBox||g.computeBoundingBox();const b=g.boundingBox,h=b.max.y-b.min.y;DU.uWp.value.set(.30,b.min.y+h*.10,Math.hypot(h,b.max.z-b.min.z)/Math.max(.05,h)*.92,.62)}}
  // panels on hinges. H hood, K trunk or engine cover, D and E doors (left and right on their own)
  const pan={},O=I.open||{};if(!lo)for(const k of['H','K','D','E']){if(!pk.groups.includes(k))continue;const h=O[k];for(const s of k==='D'||k==='E'?[1,-1]:[0]){const piv=new THREE.Group(),q=new THREE.Group(),m=s<0?-1:1;if(h){piv.position.set(h.p[0]*m,h.p[1],h.p[2]);q.position.set(-h.p[0]*m,-h.p[1],-h.p[2])}piv.add(q);body.add(piv);const n=k+(s?(s>0?'l':'r'):'');
      add(shared(cfg.body+'/'+n,()=>joined(s?sided(pk.get(k),s):pk.get(k))),q);if(s){const ci=packNow(`assets/car/${cfg.body}-i.png`);if(ci?.groups.includes(k+'I'))q.userData.card=()=>shared(cfg.body+'/'+n+'I',()=>joined(sided(ci.get(k+'I'),s)))}
      const ax=h?new THREE.Vector3(h.a[0],h.a[1]*m,h.a[2]*m).normalize():new THREE.Vector3(1,0,0);pan[n]={g:piv,q,ax,r:h?h.r:0,v:0,to:0,k,s,both:!!h?.both,set(v){this.v=v;piv.quaternion.setFromAxisAngle(ax,this.r*v)}};q.traverse(o=>{o.userData.panel=n})}}
  // bolt-ons
  const AF={lip:'F_lip',split:'F_split',race:'F_race'}[cfg.aeroF],FL={flat:'L_flat',diff:'L_diff',diffuser:'L_diff',tunnel:'L_tunnel',fan:'L_flat'}[cfg.floor];const aF=AF?grp(AF):[];if(FL&&!(B.concept&&cfg.floor===B.cab.floor))grp(FL);   // a concept car wears its own floor
  if(cfg.floor==='fan'){const add=()=>{const T=I.tips?.[0],k=clamp((I.W-.22)/.80,.66,1),q=new THREE.Group();q.scale.setScalar(k);q.position.set(0,.155+.15*k,-I.hl+.115);piece(FAN,'house',{to:q});G.userData.fans=[];for(const s of[-1,1]){const f=piece(FAN,'fan');f.position.x=s*.190;q.add(f);G.userData.fans.push(f)}body.add(q)};G.userData.fans=[];ready([FAN])?add():load([FAN]).then(add)}
  const ar=cfg.aeroR,back=[];if(ar==='duck')back.push(...grp('R_duck'));let wing=null;
  if(ar==='wing'||ar==='gt'||ar==='active'){wing=new THREE.Group();const p=I['R_'+ar]||[1,-1];wing.position.set(0,p[0],p[1]);grp('R_'+ar,wing);body.add(wing);back.push(...grp('R_'+ar+'S'),wing);wing.rotation.x=-(.05+.20*(cfg.tune?.wr??.6))}else grp('wing');
  // a spoiler that stands on the lid opens with it
  if(pan.K&&back.length&&standsOn(cfg.body+ar,back,pan.K.q,body))for(const o of back){pan.K.q.add(o);o.traverse(m=>{m.userData.panel='K'})}
  if(cfg.pod)grp('X_pod');if(B.rally)grp('X_flap');if((/^s[234]$/.test(cfg.weight))&&!lo)grp('X_cage');
  if(cfg.livery===7||(ar!=='none'&&ar!=='duck'&&B.id!=='strix'&&cfg.livery>=8)||opt.number)grp('X_num');
  // driver
  if(opt.driver&&lo<2){const d=packNow('assets/driver.png');if(d&&I.hip){const q=new THREE.Group(),s=Math.min(1,(I.H-.06-I.hip[1])/.83);q.position.set(...I.hip);q.scale.setScalar(s);mats.helmet=own('helmet');mats.helmet.color.set(cfg.color2||'#fff');mats.suit=mat('suit');add(shared('driver',()=>joined(d.get('0'))),q);body.add(q)}}
  // wheels
  const ws=wheelSpec(cfg,I,lo,lo>1?RU:PU),wheels=[];for(const[z,x,w,h]of[[I.zf,1,ws.wf,I.hwF],[I.zf,-1,ws.wf,I.hwF],[I.zr,1,ws.wr,I.hwR],[I.zr,-1,ws.wr,I.hwR]]){const q=makeWheel({...ws,w},x);q.position.set(x*(h-w/2-.014),I.R,z);G.add(q);wheels.push(q)}
  {const t=shared('blob',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),m=new THREE.Mesh(t,mat('blob'));if(!m.material.map){m.material.map=blob();m.material.needsUpdate=true}m.scale.set(I.W*2.5,1,I.hl*2.6);m.position.y=.022;m.renderOrder=1;m.name='ao';G.add(m);G.userData.ao=m}
  const low=part('susp',cfg.susp).low;body.position.y=-low*.55;const tips=[];for(const t of I.tips||[])for(const s of t[0]?[1,-1]:[1])tips.push(new THREE.Vector3(t[0]*s,t[1],t[2]));
  if(lo<2)setDirt(DU,opt.clean?{}:cfg);
  G.userData={...G.userData,lod:lo|0,DU,setDirt:(o,k)=>{setDirt(DU,o,k);if(lo<2)setDirt(PU,o,k)},body,wheels,mats,I,pan,aF,S:I.prof?profile(I):null,cfg,low:-low*.55,zf:I.zf,zr:I.zr,hl:I.hl,W:I.W,tips,wing,lo};
  // the full car comes with its cabin; the door cards hang on the doors
  if(!lo&&!opt.bare&&I.in&&cabinReady(cfg.body)){const cab=G.userData.cab=new Cabin(cfg,G,{spec:opt.spec,vmax:opt.vmax,metric:opt.metric,cast:opt.castIn});for(const n in pan){const q=pan[n].q;if(q.userData.card){const a=cab.pick.length;cab.add(q.userData.card(),q,'trim');for(const m of cab.pick.slice(a))m.userData.panel=n}}}
  return G }
export function buildWheel(cfg,R,w,side,lo){const s=wheelSpec(cfg,null,lo);return makeWheel({...s,R,w},side)}
// shapes and shared materials stay; only what belongs to this one car is let go
export function disposeCar(G){ G.userData.arms?.dispose();G.userData.cab?.dispose();const own_=new Set();G.traverse(o=>{for(const m of[].concat(o.material||[]))if(m&&!m.userData.shared&&!m.userData.stay)own_.add(m);if((o.isMesh||o.isPoints||o.isLine)&&o.geometry&&!o.geometry.userData.keep)o.geometry.dispose()});for(const m of own_)if(m.name||m.userData.U)m.dispose() }
// what is loaded but no longer wanted leaves the graphics card
export function trimCars(keep){ for(const[k,g]of GEO){const id=k.match(/^[a-z]+/)?.[0];if(id&&BODY[id.replace(/r$/,'')]&&!keep.has(id)&&!keep.has(id.replace(/r$/,'')))for(const q of g.values())q.dispose()} trimCabins(keep) }
