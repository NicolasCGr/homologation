// Engines, gearboxes and every other component, put together from modelled castings.
// Engines keep their real bore, stroke, bank angle and cylinder count, and the moving parts follow the real crank geometry.
import * as THREE from 'three';
import {loadPack,packNow,dropPack,joined} from './shell.js';
import {mat,own} from './mats.js';
import {throws,ENG} from './engines.js';
import {part} from './parts.js';
import {canvas} from './tex.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);const PI=Math.PI,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const U=f=>`assets/${f}.png`;
// ---- which files a part needs ----
const isT=k=>k==='turbo'||k==='twin';
export function filesFor(cat,id,cfg={}){
  const eng=e=>e?['eng/'+e,'part/cams','part/clutch']:[];
  switch(cat){
    case'engine':{const q=cfg.induction?part('induction',cfg.induction).kind:'na';return[...eng(id),...filesFor('induction',cfg.induction||'na',cfg)]}
    case'induction':{const p=part('induction',id);return p.kind==='na'?['part/filter']:p.kind==='turbo'?[p.id==='t4'?'part/turbo4':'part/turbo']:p.kind==='twin'?['part/turbo','part/blower']:p.kind==='cent'?['part/cent']:['part/blower']}
    case'internals':return eng(cfg.engine||'v4b');case'intercooler':return id==='none'?['part/filter']:id==='ice'?['part/ice']:['part/ic'];case'intake':return['part/intake','part/filter'];case'exhaust':return['part/exh'];case'cooling':return id==='apex'?['part/rad','part/rad2']:['part/rad'];case'nitrous':return id==='n500'?['part/n2o','part/n2o2']:['part/n2o'];
    case'trans':return['part/tr_'+id];case'cams':case'ecu':case'fuel':case'susp':return['part/'+cat];case'clutch':return id==='quad'||id==='lock'?['part/clutch','part/clutch2']:['part/clutch'];case'diff':return id==='hydra'?['part/diff','part/diff2']:['part/diff'];case'steer':return id==='rws'?['part/steer','part/steer2']:['part/steer'];case'drive':return id==='carb'?['part/diff','part/susp','part/diff2']:['part/diff','part/susp']}
  return[] }
export const filesCar=cfg=>[...new Set([...(cfg.engine?filesFor('engine',cfg.engine,cfg):[]),...(cfg.trans?filesFor('trans',cfg.trans):[]),...['intercooler','intake','exhaust','cooling','ecu','fuel','clutch','diff','drive','susp','steer'].flatMap(c=>filesFor(c,cfg[c],cfg)),...(cfg.nitrous&&cfg.nitrous!=='none'?filesFor('nitrous',cfg.nitrous):[])])];
export const ready=L=>L.every(f=>packNow(U(f)));
export const load=L=>Promise.all(L.map(f=>loadPack(U(f))));
export const info=f=>packNow(U(f))?.info;
// ---- meshes from a file. Shapes are shared between copies ----
const GEO=new Map();let clock=0;
function geos(f,groups){const k=f+'|'+groups;let e=GEO.get(k);if(!e){const pk=packNow(U(f));e={f,g:joined(groups.flatMap(q=>pk.groups.includes(q)?pk.get(q):[]))};for(const q of e.g.values())q.userData.keep=1;GEO.set(k,e)}e.t=++clock;return e.g}
// big files that have not been looked at for a while leave the graphics card
export function trimMech(keep=[]){const big=/^(eng|part\/tr_)/,T=new Map();for(const e of GEO.values())if(big.test(e.f))T.set(e.f,Math.max(T.get(e.f)||0,e.t));const L=[...T].filter(([f])=>!keep.includes(f)).sort((a,b)=>b[1]-a[1]).slice(3);for(const[f]of L){for(const[k,e]of GEO)if(e.f===f){for(const g of e.g.values())g.dispose();GEO.delete(k)}dropPack(U(f))}}
export function piece(f,groups,o={}){const G=o.to||new THREE.Group();for(const[k,g]of geos(f,[].concat(groups))){const n=o.as?.[k]||k,m=new THREE.Mesh(g,typeof n==='string'?mat(n):n);m.name=k;m.castShadow=m.receiveShadow=true;G.add(m)}return G}
const many=(f,group,n,to,as={})=>{const L=[];for(const[k,g]of geos(f,[group])){const v=as[k]||k,m=new THREE.InstancedMesh(g,typeof v==='string'?mat(v):v,n);m.name=k;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;to.add(m);L.push(m)}return L};
// ---- shapes made on the spot: hoses, pipes, shafts ----
export function lit(g){const n=g.attributes.position.count,a=new Uint8Array(n*4).fill(255);for(let i=0;i<n;i++)a[i*4+1]=0;g.setAttribute('aux',new THREE.BufferAttribute(a,4,true));return g}
export const curve=(p,t=.5)=>new THREE.CatmullRomCurve3(p,false,'centripetal',t);
export function pipe(p,r,m,to,o={}){const c=o.straight?new THREE.LineCurve3(p[0],p[p.length-1]):curve(p,o.t),L=c.getLength(),g=lit(new THREE.TubeGeometry(c,o.n||Math.max(8,Math.round(L/.028)),r,o.s||18));const q=new THREE.Mesh(g,typeof m==='string'?mat(m):m);q.name=typeof m==='string'?m:'';q.castShadow=q.receiveShadow=true;to&&to.add(q);return q}
export const turnedG=(pr,s=28)=>{const g=new THREE.LatheGeometry(pr.map(q=>new THREE.Vector2(q[0],q[1])),s);return lit(g)};
export const rod=(a,b,r,m,to,s=14)=>{const d=b.clone().sub(a),L=d.length(),q=new THREE.Mesh(lit(new THREE.CylinderGeometry(r,r,L,s)),mat(m));q.name=m;q.position.copy(a).lerp(b,.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());q.castShadow=q.receiveShadow=true;to&&to.add(q);return q};
export const aim=(o,from,dir)=>{o.quaternion.setFromUnitVectors(from,dir.clone().normalize());return o};
const bandG=()=>bandG.g||(bandG.g=(()=>{const g=turnedG([[1,-.0065],[1.035,-.0065],[1.035,.0065],[1,.0065]],34);g.rotateX(PI/2);g.userData.keep=1;return g})());
// a clamp around a pipe at p, facing d
export function band(p,d,r,to,m='bolt'){const q=new THREE.Mesh(bandG(),mat(m));q.name=m;q.scale.set(r,r,1);q.position.copy(p);aim(q,V(0,0,1),d);to.add(q);return q}
// a hose with a sleeve and clamps at both ends
export function hose(p,r,m,to,o={}){const q=pipe(p,r,m,to,o),c=curve(p,o.t);if(o.bands!==0)for(const[t,e]of[[.0,.018],[1,-.018]]){const L=c.getLength(),u=clamp(t+e/L*1.0,0,1);band(c.getPointAt(u),c.getTangentAt(u),r+.0012,to,o.bm)}return q}
export function flange(p,d,r,to,m='machined'){const f=packNow(U('part/exh'));if(!f)return null;const g=piece('part/exh','vb');g.scale.set(r/.0315,r/.0315,1);g.position.copy(p);aim(g,V(0,0,1),d);to.add(g);return g}
export function badge(text,L=.22,o={}){const c=canvas(768,96,(x,w,h)=>{x.fillStyle=o.bg||'#0c0d0f';x.fillRect(0,0,w,h);x.strokeStyle='#aeb4b8';x.lineWidth=4;x.strokeRect(8,8,w-16,h-16);x.fillStyle=o.fg||'#e8ebed';x.font='800 58px Anybody,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text.toUpperCase(),w/2,h/2+3,w-60)});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(L,L/8),new THREE.MeshStandardMaterial({map:t,roughness:.32,metalness:.35}));m.name='badge';m.receiveShadow=true;return m}
// ---- turbos and blowers ----
export function turbo(s=1,electric,big){const g=new THREE.Group();if(big){const F='part/turbo4';piece(F,'body',{to:g});const w=piece(F,'cw'),t=piece(F,'tw');w.position.z=.004;t.rotation.y=PI;t.position.z=-.110;g.add(w,t);g.userData.spin=[[w,'z',46],[t,'z',-46]];g.scale.setScalar(s);return g}piece('part/turbo',electric?['body','el']:'body',{to:g});const w=piece('part/turbo','cw'),t=piece('part/turbo','tw');w.position.z=.012;t.rotation.y=PI;t.position.z=-.105;g.add(w,t);g.userData.spin=[[w,'z',60],[t,'z',-60]];g.scale.setScalar(s);return g}
export function blower(p,L=.42,cut){const g=new THREE.Group(),screw=p.id!=='s2',k=L/.42;const as=p.id==='s4'?{castalu:'frame'}:p.id==='s3'?{castalu:'headalu'}:{},b=piece('part/blower','hw',{as}),shut=piece('part/blower','body',{as}),open=piece('part/blower','cut',{as});b.add(shut,open);b.scale.z=k;g.add(b);g.userData.open=c=>{open.visible=c;shut.visible=!c};g.userData.open(!!cut);const rs=[];for(const[x,q]of[[-.047,screw?'sa':'ra'],[.047,screw?'sb':'rb']]){const r=piece('part/blower',q);r.scale.z=k;r.position.set(x,.012,-.02*k);b.add(r);r.scale.z=1;r.position.z=-.02;rs.push(r)}if(!screw)rs[1].rotation.z=PI/3;else rs[1].rotation.z=PI/4;g.userData.spin=[[rs[0],'z',9],[rs[1],'z',-9]];g.userData.rotors=rs;return g}
export function centri(){const g=piece('part/cent','body'),w=piece('part/cent','cw');w.position.z=.012;g.add(w);g.userData.spin=[[w,'z',50]];return g}
// ---- valve gear seen through the cutaway ----
const LOBE=(()=>{let g;const base=.0155,lift=.0098;const h=d=>lift*Math.pow(Math.max(0,Math.cos(Math.min(PI/2,d*1.24))),1.5);return{base,lift,h,geo(){if(g)return g;const s=new THREE.Shape();for(let i=0;i<=64;i++){const a=i/64*2*PI,d=Math.abs(Math.atan2(Math.sin(a),Math.cos(a))),r=base+h(d);i?s.lineTo(Math.sin(a)*r,Math.cos(a)*r):s.moveTo(0,r)}g=new THREE.ExtrudeGeometry(s,{depth:.0135,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0008,bevelSegments:1,curveSegments:4});g.translate(0,0,-.00675);lit(g);g.userData.keep=1;return g}}})();
const LV={stock:{},forged:{piston:'machined',rod:'gear'},billet:{piston:'billet',rod:'gear',crank:'gear'},ti:{piston:'machined',rod:'tiheat',crank:'gear'}};
const PLEN={v3b:'paint',v4b:'headalu',v4c:'cfiber',v5b:'headalu',v6c:'castalu',v6e:'cfiber',v8b:'headalu',v8d:'cfiber',v8e:'castalu',v10a:'cfiber',v10c:'cfiber',v12a:'polished',v12b:'paint',v12c:'cfiber',v14a:'paint',v16a:'polished',v16b:'cfiber',v16c:'headalu',c_lacuna:'headalu',c_mobula:'castalu',c_scalene:'cfiber',c_syzygy:'cfiber',c_parhelion:'paint',c_aphelion:'cfiber',c_orrery:'polished'};
// ------------- complete engine -------------
export function buildEngine(E,cfg={},opt={}){
  const F='eng/'+E.id,I=info(F),G=new THREE.Group(),shell=new THREE.Group(),inner=new THREE.Group(),solid=new THREE.Group(),cutG=new THREE.Group();G.add(shell,inner);shell.add(solid,cutG);
  const bore=E.bore/1000,st=E.stroke/1000,narrow=E.bank<30,sp=narrow?bore*.80:bore*1.15+.004,nA=Math.ceil(E.cyl/2),nB=E.cyl-nA,half=E.bank/2*PI/180;
  const rodL=st*1.62,comp=bore*.33,deck=st/2+rodL+comp,ohv=E.head==='OHV',sohc=E.head==='SOHC',Lb=(narrow?E.cyl*sp*.62:nA*sp)+.05;
  const step=narrow?sp*1.24:sp,zA=i=>((nA-1)/2-i)*step,zB=i=>narrow?zA(i)-step/2:((nB===nA?(nA-1)/2:(nB-1)/2)-i)*step-(nB===nA?.018:0);
  const cyls=[];for(let i=0;i<nA;i++)cyls.push({b:half,z:zA(i)+(narrow?step/4:.009),k:i,s:1});for(let i=0;i<nB;i++)cyls.push({b:-half,z:zB(i)+(narrow?step/4:.0),k:i,s:-1});
  const bw=narrow?bore*1.75:bore+.034,hh=ohv?.085:.112,cw=st*1.75+.05,top=deck+hh;
  const paint=own('cover');paint.color.set(E.color);const as={cover:paint};
  piece(F,'base',{to:shell,as});piece(F,'solid',{to:solid,as});piece(F,'cut',{to:cutG,as});cutG.visible=false;
  // what only this one engine has: a motor on its tail, fins, or a train of open gears that turns with the crank
  const train=[];if(packNow(U(F)).groups.includes('SIG'))piece(F,'SIG',{to:shell});for(const[k,x,y,w]of I.sig||[]){const g=new THREE.Group();g.position.set(x,y,0);piece(F,k,{to:g});shell.add(g);train.push([g,w])}
  // breathing
  const gI=new THREE.Group(),gX=new THREE.Group(),gB=new THREE.Group(),X0=new THREE.Group(),an={turbo:[],port:[]},spin=[];shell.add(gI,gX,gB);gX.add(X0);
  const vTop=narrow?deck*.86:Math.cos(half)*(deck+hh*.5),ind=cfg.induction?part('induction',cfg.induction):{kind:'na',id:'na'},pd=ind.kind==='pd'||ind.kind==='twin',itb=cfg.intake==='itb'&&!pd,hv=E.bank>=100;
  const port=(c,o)=>{const h=deck+hh*.45;return V(Math.sin(c.b)*h+Math.cos(c.b)*o,Math.cos(c.b)*h-Math.sin(c.b)*o,c.z)};
  const py=narrow?deck:Math.max(vTop+.075,deck*.74+.10),px=narrow?bw*.5+.13:0,er=.016+bore*.045,exI=cfg.exhaust||'stock',hot=hv&&!pd,alu=cfg.intake==='manifold';
  if(pd){piece(F,'I_pd',{to:gI});const b=blower(ind,Math.min(.56,Lb*.92),opt.cut),f=ind.kind==='twin'?.80:ind.id==='s4'?1.35:1.08;b.position.set(px,py-.045+.086*f,0);b.scale.set(f,f,1);gB.add(b);spin.push(...b.userData.spin);an.open=b.userData.open}
  else{const pm=PLEN[E.id];piece(F,itb?'I_itb':alu?'I_alu':'I_std',{to:gI,as:{plenum:pm==='paint'?paint:pm||'plenum'}})}
  const tz=Lb*.42+.077; // face of the throttle body
  if(!pd&&!itb&&!hv){const ry=narrow?.044:alu?.062:.056,b=badge(E.name,Math.min(.24,Lb*.55),alu?{bg:'#b9bec2',fg:'#14171a'}:{});b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)));b.position.set(px,py+.030+ry+.0034,-.01);gI.add(b)}
  // exhaust
  const xk=exI==='stock'?'cast':'head',xas=exI==='ti'?{header:'tiheat',weld:'tiheat'}:{},ends=[],Xp=(hv&&!hot)?'Y_':'X_';
  piece(F,Xp+xk+'0',{to:X0,as:xas});if(!narrow)piece(F,Xp+xk+'1',{to:gX,as:xas});
  for(const s of narrow?[-1]:[1,-1])ends.push(hot?V(s*.055,deck*.55,-Lb*.36):V(s*(Math.sin(half)*deck*.72+bw*.62+.05),Math.max(-.02,Math.cos(half)*deck*.28-.02),-Lb*.34));
  const em=exI==='ti'?'tiheat':exI==='stock'?'castmach':'header',tail=(e,i)=>e.x<0||narrow?X0:gX;
  if(!isT(ind.kind)&&!opt.nopipe)for(const e of ends){const a=e.clone().add(V(0,0,xk==='head'?-.070:-.012)),p=[a,a.clone().add(V(0,-.012,-.05)),V(e.x*.95,e.y-.075,a.z-.12),V(e.x*.9,-.11,a.z-.20)];pipe(p,er*1.65,em,tail(e));flange(a,V(0,0,1),er*1.66,tail(e));flange(p[3],p[3].clone().sub(p[2]),er*1.66,tail(e))}
  if(isT(ind.kind)){const n=ind.n,s=ind.id==='t4'?1.72:ind.id==='t3'?1.45:ind.id==='tt3'?1.35:ind.kind==='twin'||ind.id.startsWith('t2')||ind.id==='tt2'?1.12:ind.id==='qt'?1.0:.92,oz=Lb*.5+.05;
    const at=(x,y,z,e,to)=>{const t=turbo(s,/2e$/.test(ind.id),ind.id==='t4');t.position.set(x,y,z);to.add(t);(an.tg||(an.tg=[])).push(t);an.turbo.push([x,y,z,s]);spin.push(...t.userData.spin);const q=V(x-.098*s,y-.083*s,z-.102*s),a=e.clone().add(V(0,0,xk==='head'?-.068:-.010));const p=[a,a.clone().add(V(0,-.02,-.045)),V((a.x+q.x)/2,Math.min(a.y,q.y)-.085,(a.z*1.2+q.z)/2.2),q.clone().add(V(0,-.055,0)),q];pipe(p,.026*Math.min(1.15,s),xk==='head'?em:'castiron',to);flange(a,V(0,0,1),.0275,to)};
    const e0=ends[0],e1=ends[1]||V(-e0.x,e0.y,e0.z);
    if(n===1){const e=ends[ends.length-1],x=e.x+Math.sign(e.x)*.10*s;at(hot?0:x,hot?deck+.10:e.y-.02,hot?-Lb*.2:oz-.05,e,narrow?gB:X0)}
    else for(const e of[e0,e1]){const sg=Math.sign(e.x)||1;for(let q=0;q<n/2;q++){const x=hot?sg*.11:e.x+sg*.08,y=hot?deck+.13:e.y-.03,z=hot?-Lb*.15:(n===4?(q?-Lb*.18:Lb*.38):Lb*.30);at(x,y,z,e,sg<0?X0:gX)}} }
  if(ind.kind==='cent'){const c=centri();c.rotation.y=PI;const y=Math.max(.16,vTop*.75);c.position.set(-.20,y,Lb/2+.03);gB.add(c);an.turbo.push([-.20,y,Lb/2+.03,1]);spin.push(...c.userData.spin)}
  // ---- moving parts ----
  const T=throws(E),crank=new THREE.Group(),lvl=LV[cfg.internals||'stock'];inner.add(crank);piece(F,'crank',{to:crank,as:lvl});
  if(packNow(U('part/clutch'))){const nw=/quad|lock/.test(cfg.clutch||'')&&packNow(U('part/clutch2')),f=nw?piece('part/clutch2','flyB'):piece('part/clutch',cfg.clutch&&cfg.clutch!=='stock'?'flyL':'fly');f.position.z=-Lb/2-.0215;crank.add(f)}
  const PM=many(F,'piston',cyls.length,inner,lvl),RM=many(F,'rod',cyls.length,inner,lvl),fl=[];
  const C=I.cut,nI=ohv||sohc||narrow,open=cyls.filter(c=>(narrow||c.s===C.s)&&c.z>C.z1+.004&&c.z<C.z2-.004),vN=open.length*2;
  let VM=[],SM=[],LM=null,shaft=null;const cams=packNow(U('part/cams'));
  if(cams&&vN){VM=many('part/cams','valve',vN,inner);SM=many('part/cams',/race|pneu/.test(cfg.cams||'')?'spR':'sp',vN,inner);if(!ohv){LM=new THREE.InstancedMesh(LOBE.geo(),mat('journal'),vN);LM.frustumCulled=false;LM.castShadow=true;inner.add(LM);const q=open[0].b,zs=open.map(c=>c.z),z0=Math.min(...zs)-sp*.62,z1=Math.max(...zs)+sp*.62,g=lit(new THREE.CylinderGeometry(.0112,.0112,z1-z0,20));g.rotateX(PI/2);shaft=new THREE.Mesh(g,mat('gear'));shaft.position.z=(z0+z1)/2;inner.add(shaft)}
    else{LM=new THREE.InstancedMesh(lit(new THREE.BoxGeometry(.050,.010,.013).translate(.012,0,0)),mat('castmach'),vN);LM.frustumCulled=false;LM.castShadow=true;inner.add(LM)}}
  for(const m of[...VM,...SM,LM,shaft])if(m)m.userData.vg=1;
  cyls.forEach((c,i)=>{c.a=T[c.k%T.length]*PI/180;const h=new THREE.Group();h.rotation.z=-c.b;h.position.z=c.z;const o={transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide};const m=new THREE.Mesh(new THREE.CircleGeometry(bore/2*.95,24).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#ffb060',...o}));m.position.y=deck-.002;const li=new THREE.Mesh(new THREE.CylinderGeometry(bore/2*.98,bore/2*.98,bore*.9,24,1,true),new THREE.MeshBasicMaterial({color:'#ff6a1c',...o}));li.position.y=deck-bore*.45;m.name=li.name='spark';h.add(m,li);inner.add(h);fl.push([m,li])});
  // firing order: spread ignition over two turns
  const used=[];cyls.map(c=>({c,t:(((c.b-c.a)*180/PI)%360+360)%360})).sort((a,b)=>a.t-b.t).forEach(o=>{const d=q=>used.length?Math.min(...used.map(u=>{const e=Math.abs(u-q)%720;return Math.min(e,720-e)})):999;o.c.f=d(o.t)>=d(o.t+360)?o.t:o.t+360;used.push(o.c.f)});
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion(),ax=V(0,0,1),one=V(1,1,1),sc=V(1,1,1);let th=0;
  const vc=top-.004,vL=ohv?.084:vc-LOBE.base-.0004-(deck+.006),camU=nI?0:-bw*.262,uh=C.uh,tilt=nI?0:Math.atan2(camU-uh,vL);
  const setA=(L,i)=>{for(const m of L)m.setMatrixAt(i,m4)};
  const update=(dt,rpmVis=70)=>{ th+=dt*rpmVis*PI/30;crank.rotation.z=-th;for(const[g,w]of train)g.rotation.z=-th*w;const deg=((th*180/PI)%720+720)%720;
    cyls.forEach((c,i)=>{const a=th+c.a,x=Math.sin(a)*st/2,y=Math.cos(a)*st/2,ux=Math.sin(c.b),uy=Math.cos(c.b),d2=x*ux+y*uy,c2=x*uy-y*ux,s=d2+Math.sqrt(rodL*rodL-c2*c2),X=ux*s,Y=uy*s;
      q.setFromAxisAngle(ax,-c.b);m4.compose(V(X,Y,c.z),q,one);setA(PM,i);q.setFromAxisAngle(ax,Math.atan2(-(X-x),Y-y));m4.compose(V(x,y,c.z),q,one);setA(RM,i);
      const ph=((deg-c.f)%720+720)%720,F0=ph<150?Math.exp(-ph/38):0;fl[i][0].material.opacity=F0*.95;fl[i][1].material.opacity=F0*.45 });
    for(const m of[...PM,...RM])m.instanceMatrix.needsUpdate=true;
    if(VM.length&&inner.visible){let i=0;for(const c of open)for(const o of[-1,1]){const ex=nI?o>0:hot,pk=ex?250:470,ph=((deg-c.f-pk)%720+1080)%720-360,d=Math.abs(ph)/2*PI/180,lf=LOBE.h(d)*(ohv?.9:1),z=c.z+o*bore*(nI?.235:.205),b=c.b,L=V(Math.cos(b),-Math.sin(b),0).multiplyScalar(narrow?1:c.s),A=V(Math.sin(b),Math.cos(b),0),sgn=narrow?1:c.s,ti=tilt*sgn;
      const dir=A.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(L,Math.sin(tilt)),p=A.clone().multiplyScalar(deck+.006).addScaledVector(L,uh).addScaledVector(dir,-lf);p.z=z;q.setFromUnitVectors(V(0,1,0),dir);const k=vL/.105;m4.compose(p,q,sc.set(bore*(nI?.19:.172)/.0166,k,bore*(nI?.19:.172)/.0166));setA(VM,i);
      const v0=hh*.60-.006+.0005,hS=vL*.875-v0-lf;const s0=A.clone().multiplyScalar(deck+.006).addScaledVector(L,uh).addScaledVector(dir,v0);s0.z=z;m4.compose(s0,q,sc.set(1,hS/.050,1));setA(SM,i);
      if(!ohv){const cp=A.clone().multiplyScalar(vc).addScaledVector(L,camU);cp.z=z;const w=Math.atan2(dir.x,dir.y);q2.setFromAxisAngle(ax,-(w+PI)-ph/2*PI/180);m4.compose(cp,q2,one);LM.setMatrixAt(i,m4);if(shaft){shaft.position.x=cp.x;shaft.position.y=cp.y;shaft.rotation.z=-th/2}}
      else{const cp=A.clone().multiplyScalar(top+.0045-lf*.5).addScaledVector(L,-.018);cp.z=z;q2.setFromAxisAngle(ax,-b+(lf/.04)*-sgn*1.0+(sgn<0?PI:0));m4.compose(cp,q2,one);LM.setMatrixAt(i,m4)}i++}
      for(const m of[...VM,...SM,LM])m.instanceMatrix.needsUpdate=true}
    for(const s of spin)s[0].rotation[s[1]]+=s[2]*dt*.35*(rpmVis/70)*(s.k??1) };
  inner.visible=true;update(0);inner.visible=false;
  Object.assign(an,{Lb,deck,cw,half,narrow,hot,vTop,py:py+.03,px,tz,pd,itb,ends:ends.map(e=>[e.x,e.y,e.z]),cyl:cyls.map(c=>{const a=port(c,narrow?bw*.45:hot?c.s*bw*.46:-c.s*bw*.45),b=port(c,narrow?-bw*.5:hot?-c.s*bw*.48:c.s*bw*.5);return{i:[a.x,a.y,a.z],e:[b.x,b.y,b.z],s:c.s,b:c.b,z:c.z}})});
  let cutOn=false;const setCut=on=>{if(on===cutOn)return;cutOn=on;solid.visible=!on;cutG.visible=on;inner.visible=on;X0.visible=!on};if(opt.cut)setCut(true);
  const bb=new THREE.Box3(V(...I.lo),V(...I.hi));for(const o of[gI,gB])if(o.children.length)bb.expandByObject(o);const size=bb.getSize(V());
  G.userData={update,setCut,size,cylinders:E.cyl,min:bb.min.y,max:bb.max.y,bb,shell,inner,an,gI,gX,gB,X0,spin,paint,cut:()=>cutOn};return G }
