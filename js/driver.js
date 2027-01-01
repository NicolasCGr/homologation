// The driver as you see yourself: gloved hands with every finger joint, sleeves and trouser legs draped in Blender, and shoes on the pedals.
// The skin is moved by bones worked out here every frame, so a hand can hold the rim, let go, find the gear knob and come back.
import * as THREE from 'three';
import {loadPack,packNow,joined} from './shell.js';
import {S,shade,withNM,triRelief,mat} from './mats.js';
import {canvas,rng} from './tex.js';
import {reliefFrom,sand,grain} from './surf.js';
import {weave,suedeM} from './trim.js';
import {inCabin} from './cablight.js';
const PADBACK=-.0285,PADR=.0088; // the back of a shift paddle in the axes of the wheel, and half a gloved fingertip
const PK='assets/arms.png',V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M4=THREE.Matrix4,Q4=THREE.Quaternion,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},PI=Math.PI;
export const loadArms=()=>loadPack(PK);
export const armsReady=()=>!!packNow(PK);
const FLIP=new M4().makeScale(-1,1,1);
// ---------------------------------------------------------------- shapes with their bone weights
const GEO=new Map();
function geos(g,left){ const key=g+(left?'<':'');let m=GEO.get(key);if(m)return m;const A=packNow(PK);
  if(left){m=new Map();for(const[k,q]of geos(g,false)){const c=q.clone(),P=c.attributes.position.array,N=c.attributes.normal.array,I=c.index.array;for(let i=0;i<P.length;i+=3)P[i]*=-1;for(let i=0;i<N.length;i+=4)N[i]*=-1;for(let i=0;i<I.length;i+=3){const a=I[i+1];I[i+1]=I[i+2];I[i+2]=a}m.set(k,c)}}
  else{m=joined(A.get(g));for(const[k,q]of m){const b=Uint8Array.from(atob(A.info.w[g+'/'+k]),c=>c.charCodeAt(0)),n=q.attributes.position.count,J=new Uint8Array(n*4),W=new Uint8Array(n*4);for(let i=0;i<n;i++)for(let c=0;c<4;c++){J[i*4+c]=b[c*n+i];W[i*4+c]=b[(4+c)*n+i]}q.setAttribute('skinIndex',new THREE.BufferAttribute(J,4));q.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true))}}
  for(const q of m.values())q.userData.keep=1;GEO.set(key,m);return m }
// bones are not part of the scene: their matrices are written straight in the axes of the cabin
class Skin{
  constructor(root,g,n,left,mt,shadow){ this.left=left;this.B=Array.from({length:n},()=>{const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b});const I=Array.from({length:n},()=>new M4());this.sk=new THREE.Skeleton(this.B,I);this.mesh=[];
    for(const[k,q]of geos(g,left)){const m=new THREE.SkinnedMesh(q,mt(k,left));m.name=k;m.bindMode=THREE.DetachedBindMode;m.bind(this.sk,new M4());m.frustumCulled=false;m.receiveShadow=true;root.add(m);this.mesh.push(m)} }
  // m: where the bone takes a point of the right-hand model
  set(i,m){ const w=this.B[i].matrixWorld.copy(m);if(this.left)w.multiply(FLIP);return w }
  dispose(){this.sk.dispose()}
}
// ---------------------------------------------------------------- what the driver wears
const T_=new Map(),once=(k,f)=>{let v=T_.get(k);if(!v){v=f();T_.set(k,v)}return v};
const tex=(c,srgb=1)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const GX=-.055,GY=-.090,GS=.262,GW=1024;   // the piece of the flat hand on one picture, in meters and pixels
// the pattern of the glove, drawn on the flat hand. rel: draw heights instead of colours
function gloveArt(x,palm,rel,C){ const J=packNow(PK).info,k=GW/GS,X=u=>(u-GX)*k,Y=s=>GW-(s-GY)*k,B=J.bones,r=rng(palm?5:3);const P=(...p)=>{x.beginPath();p.forEach(([u,s],i)=>i?x.lineTo(X(u),Y(s)):x.moveTo(X(u),Y(s)))},px=m=>m*k;
  const col=(c,h)=>rel?`rgb(${h},${h},${h})`:c;x.lineJoin=x.lineCap='round';x.fillStyle=col(palm?C.palm:C.base,120);x.fillRect(0,0,GW,GW);
  const stitch=(pts,c,w=.0007)=>{P(...pts);x.lineWidth=px(w*2.6);x.strokeStyle=col('rgba(0,0,0,.42)',84);x.setLineDash([]);x.stroke();x.lineWidth=px(w);x.strokeStyle=col(c,190);x.setLineDash([px(.0019),px(.0013)]);x.stroke();x.setLineDash([])};
  const fing=[0,1,2,3].map(i=>[1,2,3].map(j=>B[1+3*i+j-1])),mid=(b,t)=>[lerp(b[2],b[5],t),lerp(b[3],b[6],t)],perp=(b,d)=>{const a=b[5]-b[2],c=b[6]-b[3],l=Math.hypot(a,c);return [-c/l*d,a/l*d]},side=(b,t,d)=>{const m=mid(b,t),q=perp(b,d);return [m[0]+q[0],m[1]+q[1]]};
  if(palm){ // suede with a grippy print
    if(!rel)for(let i=0;i<5200;i++){x.globalAlpha=.10*r();x.fillStyle=r()<.5?'#000':'#6a6e76';x.fillRect(r()*GW,r()*GW,1+r()*3,1+r()*2)}x.globalAlpha=1;
    const grip=(cx,cy,w,h)=>{for(let j=-h;j<=h;j+=.0058)for(let i=-w;i<=w;i+=.0088){const o=(Math.round(j/.0058)&1)*.0044,u=cx+i+o,s=cy+j;if(((i+o)/w)**2+(j/h)**2>1)continue;x.fillStyle=col(C.print,178);x.beginPath();x.roundRect(X(u)-px(.0030),Y(s)-px(.0017),px(.0060),px(.0034),px(.0016));x.fill()}};grip(.062,.001,.036,.036);
    for(const f of fing)for(const b of f)grip(...mid(b,.5),(b===f[0]?.014:.010),.0062);for(const b of[B[13],B[14],B[15]])grip(...mid(b,.55),.012,.0075);
    stitch([[.020,-.030],[.048,-.012],[.072,.012],[.080,.036]],C.thread);stitch([[.004,.012],[.022,.004],[.044,.012],[.052,.030]],C.thread);
    if(!rel){const g=x.createRadialGradient(X(.06),Y(0),10,X(.06),Y(0),px(.06));g.addColorStop(0,'rgba(120,108,92,.20)');g.addColorStop(1,'rgba(120,108,92,0)');x.fillStyle=g;x.fillRect(0,0,GW,GW)} }
  else{
    // cloth in two weights, the fingers a little lighter along the top
    if(!rel)for(let i=0;i<3600;i++){x.globalAlpha=.08*r();x.fillStyle=r()<.5?'#000':'#8a909a';x.fillRect(r()*GW,r()*GW,1+r()*2,1+r()*2)}x.globalAlpha=1;
    // back panel in colour, edged with piping
    const pan=[[.016,-.024],[.050,-.0365],[.0695,-.0310],[.0765,-.0130],[.0810,.0080],[.0770,.0290],[.0620,.0365],[.040,.0300],[.016,.0215]];
    const shape=(p,grow=0)=>{x.beginPath();const n=p.length,c=p.reduce((a,q)=>[a[0]+q[0]/n,a[1]+q[1]/n],[0,0]),q=p.map(([u,s])=>[u+(u-c[0])*grow,s+(s-c[1])*grow]);for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?x.quadraticCurveTo(X(a[0]),Y(a[1]),X(m[0]),Y(m[1])):x.moveTo(X((q[0][0]+q[n-1][0])/2),Y((q[0][1]+q[n-1][1])/2)),i||x.quadraticCurveTo(X(a[0]),Y(a[1]),X(m[0]),Y(m[1]))}x.closePath()};
    shape(pan,.05);x.fillStyle=col(C.pipe,214);x.fill();shape(pan);x.fillStyle=col(C.main,168);x.fill();x.save();shape(pan);x.clip();
    // two stripes across it and soft ribs that let it bend
    x.fillStyle=col(C.second,172);P([.030,.05],[.040,.05],[.066,-.05],[.056,-.05]);x.fill();P([.045,.05],[.048,.05],[.074,-.05],[.071,-.05]);x.fill();
    for(let i=0;i<9;i++){const u=.0655+i*.0021;P([u-.006,-.04],[u,0],[u-.006,.04]);x.lineWidth=px(.0007);x.strokeStyle=col('rgba(0,0,0,.30)',118);x.stroke()}x.restore();
    shape(pan,-.10);x.lineWidth=px(.0007);x.strokeStyle=col(C.thread,190);x.setLineDash([px(.0019),px(.0013)]);x.stroke();x.setLineDash([]);
    // moulded guards on the fingers, seams on both sides
    fing.forEach((f,i)=>{const w=[.0066,.0068,.0065,.0056][i];for(const d of[1,-1])stitch([side(f[0],.16,d*w*1.36),side(f[0],1,d*w*1.30),side(f[1],1,d*w*1.18),side(f[2],.85,d*w*.98)],C.thread,.0006);
      for(const[b,a,z,q]of[[f[0],.26,.80,w],[f[1],.26,.76,w*.84]]){const p=[side(b,a,-q*.8),side(b,a,q*.8),side(b,(a+z)/2,q*1.05),side(b,z,q*.72),side(b,z,-q*.72),side(b,(a+z)/2,-q*1.05)];shape(p,.34);x.fillStyle=col(C.guard,196);x.fill();for(let t=0;t<4;t++){const h=lerp(a+.06,z-.06,t/3);P(side(b,h,-q*.62),side(b,h,q*.62));x.lineWidth=px(.0010);x.strokeStyle=col('rgba(0,0,0,.36)',140);x.stroke()}}});
    const th=[B[13],B[14],B[15]];stitch([side(th[0],.2,.0105),side(th[1],.3,.0095),side(th[2],.7,.0070)],C.thread,.0006);{const b=th[1],p=[side(b,.12,-.005),side(b,.12,.005),side(b,.85,.0045),side(b,.85,-.0045)];shape(p,.36);x.fillStyle=col(C.guard,196);x.fill()} }
}
const PLANE=`uniform sampler2D tG,tH;vec2 gUV(vec3 p){vec2 q=(p.xy-vec2(${GX},${GY}))/${GS};q.x=clamp(q.x,0.,1.)*.5;return q;}`;
// mirrored for the left hand, so the pattern (and its lettering) is turned back before it is read
function gloveMat(C,left){ const id=JSON.stringify(C),art=once('g'+id,()=>{const c=canvas(GW*2,GW,(x)=>{for(const p of[0,1]){x.save();x.beginPath();x.rect(p*GW,0,GW,GW);x.clip();x.translate(p*GW,0);gloveArt(x,p,0,C);x.restore()}});return tex(c)}),hgt=once('gh',()=>{const w=GW*2,h=GW,c=canvas(w,h,(x)=>{for(const p of[0,1]){x.save();x.beginPath();x.rect(p*GW,0,GW,GW);x.clip();x.translate(p*GW,0);gloveArt(x,p,1,C);x.restore()}}),d=c.getContext('2d').getImageData(0,0,w,h).data,H=new Float32Array(w*h);let A=new Float32Array(w*h);for(let i=0;i<w*h;i++)A[i]=d[i*4]/255;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0;for(const[a,b]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]])s+=A[clamp(y+b,0,h-1)*w+clamp(x+a,0,w-1)];H[y*w+x]=s/5}return reliefFrom('gloveH',w,h,H,5.5,{clamp:1})});
  const sx=left?-1:1,m=S('#ffffff',.86,0,{},{key:'glove'+sx,uniforms:{tG:{value:art},tH:{value:hgt},tW:{value:weave()}},frag:PLANE+'uniform sampler2D tW;vec3 gN;',
    color:`vec3 pG=vObj*vec3(${sx}.,1.,1.);float bk=smoothstep(-.12,.16,vON.z+.0012*sin(vObj.x*700.));vec2 u1=gUV(pG),u2=u1+vec2(.5,0.);diffuseColor.rgb*=mix(texture2D(tG,u2).rgb,texture2D(tG,u1).rgb,bk);vec4 h1=mix(texture2D(tH,u2),texture2D(tH,u1),bk);vec3 wv=texture2D(tW,(abs(vON.x)+abs(vON.y)>1.1?vObj.xz:vObj.xy)*vec2(150.)).rgb;diffuseColor.rgb*=.74+.26*wv.b;`,
    rough:'roughnessFactor=mix(.96,roughnessFactor,bk);',
    normal:`{vec2 q=((h1.xy*2.-1.)*1.25+(wv.xy*2.-1.)*.34)*vec2(${sx}.,1.);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec2 ux=dFdx(vObj.xy),uy=dFdy(vObj.xy);float de=ux.x*uy.y-uy.x*ux.y;if(abs(de)>1e-12){vec3 tt=normalize((dx*uy.y-dy*ux.y)*sign(de)),bb=normalize((dy*ux.x-dx*uy.x)*sign(de));normal=normalize(normal-(tt*q.x+bb*q.y)*(gl_FrontFacing?1.:-1.));}float fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);diffuseColor.rgb+=diffuseColor.rgb*fz*.9;}`});m.name='glove';return m }
export const artOf=C=>{gloveMat(C,false);return {glove:T_.get('g'+JSON.stringify(C)).image,suit:suitArt(C,0).image,leg:suitArt(C,1).image}};   // for the Blender files
// the suit: a stripe down the arm and the leg, seams, a stretch panel in the crook, and a name on the sleeve
function suitArt(C,leg){ return tex(canvas(1024,1024,(x,w)=>{const r=rng(leg?8:4);x.fillStyle=C.suit;x.fillRect(0,0,w,w);const U=u=>((u%1)+1)%1*w,band=(u,b,c)=>{x.fillStyle=c;const a=U(u);x.fillRect(a,0,b*w,w);if(a+b*w>w)x.fillRect(a-w,0,b*w,w)};
  const c=leg?.93:.40,b=leg?.085:.12;band(c-b/2-.022,.013,C.pipe);band(c-b/2,b,C.main);band(c+b/2+.009,.013,C.pipe);band(c-b*.10,b*.20,C.second);
  const st=(u,k)=>{x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=5;x.beginPath();x.moveTo(U(u),0);x.lineTo(U(u),w);x.stroke();x.strokeStyle=k;x.lineWidth=2;for(const d of[-7,7]){x.setLineDash([7,5]);x.beginPath();x.moveTo(U(u)+d,0);x.lineTo(U(u)+d,w);x.stroke()}x.setLineDash([])};st(leg?.60:.80,C.thread);if(leg)st(.10,C.thread);
  if(!leg){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(U(.10),w*.44,w*.30,w*.17);for(let i=0;i<15;i++){x.fillStyle=i&1?'rgba(255,255,255,.05)':'rgba(0,0,0,.18)';x.fillRect(U(.10),w*(.44+i*.0113),w*.30,w*.0056)}
}
  // the hem
  x.fillStyle='rgba(0,0,0,.34)';x.fillRect(0,w*.945,w,3);x.fillRect(0,w*.972,w,3);
  for(let i=0;i<2600;i++){x.globalAlpha=.06*r();x.fillStyle=r()<.6?'#000':'#fff';x.fillRect(r()*w,r()*w,1+r()*5,1+r()*3)}
  // it has been worn: soft marks where the hands and the belts rub
  for(let i=0;i<14;i++){const a=r()*w,q=r()*w,R=30+r()*90,g=x.createRadialGradient(a,q,0,a,q,R);g.addColorStop(0,`rgba(${r()<.5?'0,0,0':'150,140,125'},${.03+.05*r()})`);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=1;x.fillStyle=g;x.fillRect(a-R,q-R,2*R,2*R)}}))}
const FZ='{float fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);diffuseColor.rgb+=diffuseColor.rgb*fz*1.1+vec3(.006)*fz;}';
function suitMat(C,leg,left){ const map=once('s'+(leg?1:0)+JSON.stringify(C),()=>suitArt(C,leg));const m=S('#ffffff',.95,0,{},(()=>{const o=withNM(triRelief(weave(),62,.42,.22));o.key+='suit'+(left?1:0);o.uniforms.tS={value:map};o.frag+='uniform sampler2D tS;varying vec2 vSu;';o.color='diffuseColor.rgb*=texture2D(tS,vec2(vSu.x,1.-vSu.y)).rgb;';o.normal+=FZ;return o})());const f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 uv;varying vec2 vSu;'.replace('attribute vec2 uv;','')).replace('#include <begin_vertex>','#include <begin_vertex>\nvSu=uv;')};m.name='suit';return m }
export function kit(cfg){ const h=new THREE.Color(cfg.color||'#b3131a'),t=h.getHSL({}),dull=t.s<.18||t.l<.10||t.l>.86,main=dull?'#a5161d':'#'+new THREE.Color().setHSL(t.h,Math.min(t.s,.80),clamp(t.l,.26,.46)).getHexString();return {suit:'#23272e',main,second:'#e6e7e4',pipe:'#d9dbd8',base:'#858a91',palm:'#33363b',print:'#8b9199',guard:'#24272b',thread:'#dfe2e4'} }
// ---------------------------------------------------------------- how it moves
const _a=V(),_b=V(),_c=V(),_d=V(),_e=V(),_p=V(),_x=V(),_y=V(),_z=V(),_m=new M4(),_n=new M4(),_q=new Q4(),_r=new Q4(),_p4=new Q4();
const UP=.24;   // the hands sit a little above the spokes, at about ten to three
export class Arms{
  constructor(cab,cfg){ this.cab=cab;const J=this.J=packNow(PK).info,I=cab.I,H=I.hip;this.L=J.len;const root=this.root=new THREE.Group();cab.root.add(root);const C=kit(cfg),own=this.mats=[],mk=m=>{const n=inCabin(m,cab.U);n.name=m.name;own.push(n);return n},c1=new THREE.Color(C.main);
    const mt={};const get=(k,left)=>{const i=k+(k==='gloveT'||k==='gloveK'||k==='gloveC'?'':left?1:0);return mt[i]||(mt[i]=mk(k==='glove'?gloveMat(C,left):k==='suit'?suitMat(C,0,left):k==='suitL'?suitMat(C,1,left):k==='gloveC'?S(C.base,.95,0,{},withNM(triRelief(weave(),70,.7,.35))):k==='gloveT'?S(C.main,.80,0,{},withNM(triRelief(weave(),90,.4,.2))):S(C.guard,.55,0,{},withNM(triRelief(sand(),20,.3,.15)))))};
    this.R=J.bones.map((b,i)=>({p:b[1],o:V(b[2],b[3],b[4]).sub(b[1]<0?V():V(...J.bones[b[1]].slice(2,5))),inv:new M4().makeTranslation(-b[2],-b[3],-b[4])}));
    this.P={};for(const k in J.pose){const p=J.pose[k];this.P[k]={r:p.r.map(q=>new Q4(...q)),m:new M4().compose(V(...p.t),new Q4(...p.q),V(1,1,1)),t:V(...p.t),q:new Q4(...p.q)}}
    this.h=[1,-1].map(s=>({s,left:s>0,hand:new Skin(root,'H',J.bones.length+1,s>0,get),arm:new Skin(root,'A',3,s>0,get),leg:new Skin(root,'L',3,s>0,get),off:0,rel:0,from:0,to:0,lift:0,open:0,idle:0,lev:0,w:J.bones.map(()=>new M4()),q:J.bones.map(()=>new Q4()),pos:V(),rot:new Q4(),hp:V(),hq:new Q4(),x:0,k:0,roll:0,ro:-.4,el:V(-.75,.30,.2)}));
    // shoes and body come with the cabin parts
    const A=packNow('assets/cabin.png'),jo=(k)=>{const g=new THREE.Group();for(const[n,q]of joinedOf(A,k)){const m=new THREE.Mesh(q,n==='suit'?(this.bm||(this.bm=mk((()=>{const o=S(C.suit,.95,0,{},withNM(triRelief(weave(),62,.42,.22)));return o})()))):n==='gloveB'?(this.lm||(this.lm=mk(S('#cfd1cf',.85,0)))):n==='shoe'?(this.sm||(this.sm=mk(suedeM('#24272c')))):mat(n));m.name=n;m.receiveShadow=true;g.add(m)}root.add(g);return g};for(const h of this.h)h.shoe=jo('SH');this.to=jo('TO');
    const d=this.dd=I.rec-.40,c=Math.cos(d),n=Math.sin(d);this.to.position.set(...H);this.to.rotation.x=-d;this.S=[1,-1].map(s=>V(H[0]+s*.185,H[1]+.405*c-.150*n,H[2]-.405*n-.150*c));this.H=V(...H);this.a0=0;this.sh=0;this.hb=0;this.sway=V();this.seen=0;
    // where the hand takes a floor lever: near its end
    const q=cab.hbl;if(q){const b=new THREE.Box3();q.updateWorldMatrix(true,true);const inv=q.matrixWorld.clone().invert(),v=V();let ym=-9;const L=[];q.traverse(o=>{if(!o.isMesh)return;const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);L.push(v.y,v.z);ym=Math.max(ym,v.y)}});let y=0,z=0,k=0;for(let i=0;i<L.length;i+=2)if(L[i]>ym-.095&&L[i]<ym-.030){y+=L[i];z+=L[i+1];k++}this.hbAt=k?V(0,y/k,z/k):V(0,.15,.05)} }
  dispose(){ this.root.removeFromParent();for(const h of this.h)for(const k of['hand','arm','leg'])h[k].dispose();for(const m of this.mats)m.dispose() }
  // the frame of the thing a hand holds, in the axes of the cabin -> where the wrist is
  hold(p,o,at,q){ _q.copy(q);at.copy(p.t).applyQuaternion(_q).add(o);return _r.copy(_q).multiply(p.q) }
  // Which side of the lever the hand works on. It pushes with the open palm and pulls with hooked fingers; the thumb points up for first and second, to the left for third, down for the higher gears.
  reach(dt,st,on){ const cab=this.cab,i=cab.si,P=this.P,H=cab.lk.m==='man',up=(on?st.dir:st.pre)>0,k=1-Math.exp(-dt*(this.sh<.25?400:on?26:15));
    if(i.grip==='stick'){const w=!on&&!st.pre?-.75:up?-.58:-.94;this.tw=(this.tw||0)+(w-(this.tw||0))*k;this.lo=(this.lo||0)+((on&&!up||!on&&st.pre<0?.38:!on&&!st.pre?.16:0)-(this.lo||0))*k;return}
    let n='knob';if(on||st.pre){if(H){const g=st.rev?5:on?st.gear:st.next;n='g'+(clamp(g,0,5)+1)}else n=up?'g4':'g3'}
    const p=P[n],K=this.K||(this.K={t:p.t.clone(),q:p.q.clone(),r:p.r.map(q=>q.clone())});K.t.lerp(p.t,k);K.q.slerp(p.q,k);for(let j=0;j<K.r.length;j++)K.r[j].slerp(p.r[j],k) }
  // st as for Cabin.set, plus: pre (a change is coming: 1 up, -1 down), next (the gear it goes to), stay (keep the hand on the lever), blip, ax, ay
  update(dt,st){ const cab=this.cab,W=cab.wheel,R=cab.R,a=cab.ang,om=(a-this.a0)/Math.max(dt,.001);this.a0=a;const[l,r]=this.h,man=cab.byHand,t=this.t=(this.t||0)+dt;
    const hbg=cab.hyd?cab.hbh:cab.hbl,on=st.shift>0&&st.shift<1,wantH=st.hb>.05&&hbg?1:0,wantS=!wantH&&man&&(on||st.pre||st.stay)?1:0;
    // quick out, unhurried back; the shift itself is never early: the lever waits for the hand
    const go=(v,w,up,dn)=>{const k=w?dt/up:-dt/dn;return clamp(v+k,0,1)};this.hb=go(this.hb,wantH,.15,.30);this.sh=go(this.sh,wantS,on?.10:.24,.34);const lv=Math.max(this.hb,this.sh);r.lev=lv;const E=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
    if(man)this.reach(dt,st,on);
    this.sway.x+=((clamp(st.ay||0,-14,14)*.0011)-this.sway.x)*Math.min(1,dt*6);this.sway.z+=((-clamp(st.ax||0,-14,14)*.0012)-this.sway.z)*Math.min(1,dt*6);
    for(const h of this.h){ const other=h===l?r:l,lo=h.s>0?-1.95:-1.62,hi=h.s>0?1.62:1.95;
      if(cab.gt){h.off=clamp(a,-2.6,2.6);h.open=Math.max(0,h.open-dt*7)}   // a wheel with handles: the hands stay where the handles are
      else if(h.rel>0){h.rel=Math.max(0,h.rel-dt/.24);const u=1-h.rel,k=u*u*(3-2*u);h.off=lerp(h.from,h.to,k);h.lift=Math.sin(u*PI);h.open=Math.max(h.open,Math.min(1,h.lift*1.5));if(!h.rel){h.lift=0;h.g=h.off-a}}
      else if(h===r&&lv>.45){h.off=clamp(a,-.45,.45);h.g=h.off-a;h.idle=0}   // it comes back to its own place on the rim, wherever the wheel has turned meanwhile
      else{ if(h.g===undefined)h.g=h.off-a;
        if(Math.abs(om)>9.5){ // the wheel runs through loose hands
          h.off+=(0-h.off)*Math.min(1,dt*9);h.off=clamp(h.off,lo,hi);h.g=h.off-a;h.open=Math.min(.55,h.open+dt*6) }
        else{ h.off=h.g+a;const busy=other.rel>0||(other===r&&lv>.3);
          if((h.off>hi||h.off<lo)&&!busy){h.from=h.off;h.to=h.off>hi?lo*.42:hi*.42;h.rel=1}
          else if(h.off>hi+.35||h.off<lo-.35){h.off=clamp(h.off,lo-.35,hi+.35);h.g=h.off-a;h.open=Math.min(.5,h.open+dt*6)}
          h.idle=Math.abs(om)<1.2&&Math.abs(a)<.9&&Math.abs(h.off-a)>.16?h.idle+dt:0;if(h.idle>.30&&!busy&&!h.rel&&lv<.2){h.from=h.off;h.to=a;h.rel=1;h.idle=0}
          // with the other hand on the lever it cannot let go, so it slides back along the rim
          else if(h.idle>.12&&h===l&&lv>=.2&&!h.rel){h.off+=(a-h.off)*Math.min(1,dt*6);h.g=h.off-a;h.open=Math.min(.42,h.open+dt*9)} } }
      if(!h.rel&&Math.abs(om)<8)h.open=Math.max(0,h.open-dt*7);
      const up=cab.gt?-.10:UP,ph=(h.s>0?PI-up:up)+h.off,sx=h.s>0?-1:1,ro=R+(h.lift||0)*.022;
      // left hand: everything is worked out as if it were a right hand in a mirror
      _a.set(Math.cos(ph)*ro*sx,Math.sin(ph)*ro,h.lift*.030);_q.setFromAxisAngle(_z.set(0,0,1),(h.off+(h.s>0?-up:up))*sx);this.wf||(this.wf=V());const wq=_r.copy(W.quaternion),wp=_b.copy(W.position);if(h.left){wq.y*=-1;wq.z*=-1;wp.x*=-1}
      _a.applyQuaternion(wq).add(wp);_q.premultiply(wq);const g=this.P.grip;{_c.copy(h.el).sub(_a).applyQuaternion(_p4.copy(_q).invert());const want=clamp(Math.atan2(_c.x,Math.max(_c.z,.02))*.92,-1.25,.75)-.576;h.ro+=(clamp(want,-1.55,.12)-h.ro)*Math.min(1,dt*14);_q.multiply(_p4.setFromAxisAngle(_c.set(0,1,0),h.ro))}h.pos.copy(g.t).applyQuaternion(_q).add(_a);h.rot.copy(_q).multiply(g.q);
      let wG=1-Math.min(1,h.open),wO=h.open,wK=0,kind='knob',wP=0;
      // Paddles: two fingers rest on the back of the blade while the hand holds the rim, and pull it for a change. When the hand is somewhere else on the rim, they close round it
      if(cab.pads){const mine=on&&(st.dir>0?h===r:h===l),far=Math.abs(h.off-(cab.pads[0].P.col?0:a)),rest=h.rel>0||far>.30||h===r&&lv>.05?0:1;h.pr=(h.pr||0)+(rest-(h.pr||0))*(1-Math.exp(-dt*(mine?40:9)));wP=h.pr*(1-Math.min(1,h.open));wG*=1-wP}
      else if(!man&&on&&(st.dir>0?h===r:h===l)){wP=Math.sin(PI*Math.min(1,st.shift*1.2));wG*=1-wP}
      if(h===r&&lv>.001){ // to the lever and back
        const useH=this.hb>=this.sh&&hbg,k=E(lv),root=cab.root;root.updateWorldMatrix(true,false);const inv=root.getWorldQuaternion(new Q4()).invert();let p;
        if(useH&&cab.hyd){hbg.updateWorldMatrix(true,false);_a.set(0,-.010,.225-.040);hbg.localToWorld(_a);root.worldToLocal(_a);hbg.getWorldQuaternion(_q);_q.premultiply(inv).multiply(_r.setFromAxisAngle(_z.set(0,0,1),-.60)).multiply(QL);p=this.P.fist;kind='fist'}
        else if(useH){hbg.updateWorldMatrix(true,false);_a.copy(this.hbAt);hbg.localToWorld(_a);root.worldToLocal(_a);hbg.getWorldQuaternion(_q);_q.premultiply(inv).multiply(QB);p=this.P.lever;kind='lever'}
        else{const i=cab.si;cab.lever.updateWorldMatrix(true,false);_a.set(0,i.y||0,i.h-i.piv);cab.lever.localToWorld(_a);root.worldToLocal(_a);cab.shB.getWorldQuaternion(_q);
          if(i.grip==='stick'){cab.lever.getWorldQuaternion(_r);_q.slerp(_r,.6).premultiply(inv);if(i.tilt)_q.multiply(_r.setFromAxisAngle(_z.set(1,0,0),i.tilt));_q.multiply(_r.setFromAxisAngle(_z.set(0,0,1),this.tw)).multiply(QL);p=this.P.fist;kind='fist'}
          else{_q.premultiply(inv).multiply(QK);p=this.K;kind=this.K;_a.add(_c.set(0,0,i.r-.0245).applyQuaternion(_r.copy(_q).multiply(p.q)))}}
        _b.copy(p.t).applyQuaternion(_q).add(_a);_q.multiply(p.q);const arc=Math.sin(k*PI);_c.copy(h.pos);h.pos.lerp(_b,k);h.pos.y+=arc*.050;h.pos.z-=arc*.045;h.pos.x+=arc*.012;h.rot.slerp(_q,ss(.05,.92,k));
        const g0=1-ss(.02,.22,k);wK=ss(.66,.97,k)*(kind==='fist'&&!useH?1-(this.lo||0):1);wO=Math.max(0,1-g0-wK);wG=g0*(1-h.open)}
      this.fingers(h,wG,wO,wK,wP,kind,t,st);
      // arm
      const Sx=_x.copy(this.S[h.left?0:1]).add(this.sway);if(h.left)Sx.x*=-1;const w=h.pos;_d.subVectors(w,Sx);const len=_d.length(),mx=(this.L.ua+this.L.fa)*.985;if(len>mx)Sx.addScaledVector(_d,(len-mx)/len);
      _z.set(1,0,0).applyQuaternion(h.rot);this.limb(h.arm,Sx,w,this.L.ua,this.L.fa,this.J.th[0],_p.set(-.95,-1,-.05),_z);h.el.copy(_e);
      // the cuff of the glove lies along the forearm
      _c.subVectors(w,h.el).normalize();_q.setFromUnitVectors(_z.set(1,0,0).applyQuaternion(h.rot),_c);_r.identity().slerp(_q,.80);_m.makeRotationFromQuaternion(_r);_n.makeTranslation(-w.x,-w.y,-w.z);_m.multiply(_n);_n.multiplyMatrices(h.w[0],this.R[0].inv);_m.multiply(_n);_m.premultiply(_n.makeTranslation(w.x,w.y,w.z));if(h.left)_m.premultiply(FLIP);h.hand.set(this.R.length,_m) }
    // feet: heel on the floor, ball of the foot on the pedal; on a down change the right foot rolls onto the throttle
    const I=cab.I;for(const h of this.h){const right=!h.left,brk=st.brk>.04,tx=right?(brk?-.020:-.118):(st.clu>.08&&cab.ped.Pc?.visible?.106:.215),press=right?(brk?st.brk:st.thr):(tx<.2?st.clu||0:0);h.x+=(tx-h.x)*Math.min(1,dt*(right?15:11));h.k+=(press-h.k)*Math.min(1,dt*18);h.roll+=((right&&brk?(st.blip||0):0)-h.roll)*Math.min(1,dt*20);
      const pit=.61-.24*h.k,yaw=(right?-.10:.06)-h.roll*.16,an=_a.set(this.H.x+h.x-h.roll*.012,I.yf+.115,I.zf-.17+.018*h.k).clone(),hip=V(this.H.x+h.s*.095,this.H.y-.02,this.H.z+.03);h.shoe.position.set(an.x,an.y-.10,an.z-.02);h.shoe.rotation.set(-pit,yaw,h.roll*.34,'YXZ');if(h.left){an.x*=-1;hip.x*=-1}this.limb(h.leg,hip,an,this.L.th,this.L.sh,this.J.th[1],_p.set(-.25,1,.35),null)} }
  // every joint: a mix of holding, open and lever poses; while it holds the rim the grip tightens with the load on the wheel
  fingers(h,wG,wO,wK,wP,kind,t,st){ const P=this.P,A=P.grip.r,B=P.open.r,C=(typeof kind==='string'?P[kind]:kind).r,D=P.paddle.r,W=h.w,s=wG+wO+wK+wP||1;
    for(let i=0;i<this.R.length;i++){const q=h.q[i],a=A[i];let x=a.x*wG,y=a.y*wG,z=a.z*wG,w=a.w*wG;for(const[b,k]of[[B[i],wO],[C[i],wK],[D[i],wP]])if(k>0){const g=a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w<0?-k:k;x+=b.x*g;y+=b.y*g;z+=b.z*g;w+=b.w*g}q.set(x,y,z,w).normalize();
      if(i>0&&i<13&&wO>.05){const f=(i-1)/3|0;_q.setFromAxisAngle(_y.set(0,1,0),-.05*wO*Math.sin(t*3.1+f*1.3));q.multiply(_q)}
      const r=this.R[i];if(r.p<0)W[i].compose(h.pos,_q.copy(h.rot).multiply(q),ONE);else{_m.compose(r.o,q,ONE);W[i].multiplyMatrices(W[r.p],_m)}}
    if(wP>.02&&this.cab.pads)this.onPad(h,wP);
    for(let i=0;i<this.R.length;i++){_m.multiplyMatrices(W[i],this.R[i].inv);if(h.left)_m.premultiply(FLIP);h.hand.set(i,_m)} }
  // index and middle finger: bent at the knuckle until the tip lies on the back of the paddle, wherever the paddle is right now
  onPad(h,w){ const d=this.cab.pads[h.left?1:0],W=h.w,J=this.J.bones,g=d.g,root=this.cab.root;g.updateWorldMatrix(true,false);const M=this.pm||(this.pm=new M4());M.copy(root.matrixWorld).invert().multiply(g.matrixWorld).invert();
    const B=d.P.p,tip=b=>{const t=J[b+2];_c.set(t[5]-t[2],t[6]-t[3],t[7]-t[4]).applyMatrix4(W[b+2]);if(h.left)_c.x*=-1;_c.applyMatrix4(M);return _c},run=b=>{for(let i=b;i<b+3;i++){const r=this.R[i];_m.compose(r.o,h.q[i],ONE);W[i].multiplyMatrices(W[r.p],_m)}};
    for(let f=0;f<2;f++){const b=1+3*f,q0=(this.q0||(this.q0=new Q4())).copy(h.q[b]),t=PADBACK-PADR-B[2];let z0=tip(b).z;const x=_c.x+B[0],y=_c.y+B[1];if(x<.070||x>.160||y<-.090||y>.130)continue;
      let a=0,a1=.06;const at=v=>{h.q[b].copy(q0).multiply(_q.setFromAxisAngle(_y.set(0,1,0),v));run(b);return tip(b).z};for(let n=0;n<4;n++){const z1=at(a1),k=(z1-z0)/(a1-a||1e-4);if(Math.abs(k)<1e-4)break;const a2=clamp(a1+(t-z1)/k,-.7,.7);a=a1;z0=z1;if(Math.abs(a2-a1)<.002)break;a1=a2}at(a1*w);(h.pa||(h.pa=[]))[f]=a1} }
  // two bones from A to B that bend toward pole, and the cloth over them. u: the way the end turns away
  limb(sk,A,B,a,b,th,pole,u){ const d=_d.subVectors(B,A),l=Math.min(d.length(),(a+b)*.9985);d.normalize();const x=(a*a-b*b+l*l)/(2*l),h=Math.sqrt(Math.max(a*a-x*x,0));_p.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();const E=_e.copy(A).addScaledVector(d,x).addScaledVector(_p,h);
    const z=_c.subVectors(B,E).normalize(),y=_y.subVectors(A,E);const co=clamp(y.dot(z)/y.length(),-1,1),k=PI-Math.acos(co);y.addScaledVector(z,-y.dot(z)).normalize();const X=_b.crossVectors(y,z);_m.makeBasis(X,y,z).setPosition(E);
    const F=sk.left?1:0,put=(i,m)=>{if(F)m.premultiply(FLIP);sk.set(i,m)};_n.makeRotationX(k-(PI-th)).premultiply(_m);put(0,_n);_n.copy(_m);put(1,_n);
    if(u){_q.setFromUnitVectors(z,u);_r.identity().slerp(_q,.25);_n.copy(_m).setPosition(0,0,0);const T=new M4().makeRotationFromQuaternion(_r).multiply(_n).multiply(new M4().makeTranslation(0,0,-b));T.premultiply(new M4().makeTranslation(B.x,B.y,B.z));put(2,T)}else{_n.copy(_m);put(2,_n)} }
}
const ONE=V(1,1,1),bas=(a,b,c)=>new Q4().setFromRotationMatrix(new M4().makeBasis(V(...a),V(...b),V(...c)));
// hand frames against the frame of the lever (x right, y forward, z up): stick, floor handbrake, ball
const QL=bas([1,0,0],[0,0,1],[0,-1,0]),QB=new Q4().setFromAxisAngle(V(0,1,0),.60),QK=bas([0,1,0],[-1,0,0],[0,0,1]);
const JO=new Map(),joinedOf=(A,k)=>{let m=JO.get(k);if(!m){m=joined(A.get(k));for(const g of m.values())g.userData.keep=1;JO.set(k,m)}return m};
