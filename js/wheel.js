// Wheels: a real tire profile, a modelled rim, vented disc and caliper.
import * as THREE from 'three';
import {mat,own,tireMats,discMat,shade} from './mats.js';
import {packNow,joined} from './shell.js';
import {dirty,PU} from './dirt.js';
const lerp=(a,b,t)=>a+(b-a)*t,GC=new Map();
// turn a profile [x (axial), r, v] round the x axis; o.uv: 'round' u goes round, 'face' planar uv
export function turn(pr,seg,o={}){
  const n=pr.length,P=[],N=[],U=[],X=[],I=[],smooth=o.smooth??.80;const tn=[];for(let i=0;i<n-1;i++){const dx=pr[i+1][0]-pr[i][0],dr=pr[i+1][1]-pr[i][1],l=Math.hypot(dx,dr)||1;tn.push([-dr/l,dx/l])}
  let v=0;const put=(p,nx,nr,ao)=>{for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a);P.push(p[0],c*p[1],s*p[1]);N.push(nx,c*nr,s*nr);if(o.uv==='face')U.push(.5+s*p[1]/(2*o.R),.5+c*p[1]/(2*o.R));else U.push(o.flip?1-k/seg:k/seg,p[2]??0);X.push(ao*255,0,0,255)}};
  const sg=o.out||1,ao=o.ao||(()=>1);
  for(let i=0;i<n-1;i++){const a=tn[i],q=i>0&&tn[i-1][0]*a[0]+tn[i-1][1]*a[1]>smooth?tn[i-1]:a,r=i<n-2&&tn[i+1][0]*a[0]+tn[i+1][1]*a[1]>smooth?tn[i+1]:a;const f=(u,w)=>{const x=u[0]+w[0],y=u[1]+w[1],l=Math.hypot(x,y)||1;return[x/l*sg,y/l*sg]},A=f(a,q),B=f(a,r);put(pr[i],A[0],A[1],ao(pr[i]));put(pr[i+1],B[0],B[1],ao(pr[i+1]));
    for(let k=0;k<seg;k++){const s=v+k,t=v+seg+1+k;sg>0?I.push(s,t,s+1,t,t+1,s+1):I.push(s,s+1,t,t,s+1,t+1)}v+=2*(seg+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aux',new THREE.BufferAttribute(new Uint8Array(X),4,true));g.setIndex(I);
  // wind the triangles to face along their normals
  {const p=g.attributes.position,q=g.attributes.normal,ix=g.index.array,A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),M=new THREE.Vector3();for(let i=0;i<ix.length;i+=3){A.fromBufferAttribute(p,ix[i]);B.fromBufferAttribute(p,ix[i+1]).sub(A);C.fromBufferAttribute(p,ix[i+2]).sub(A);B.cross(C);M.fromBufferAttribute(q,ix[i]);if(B.dot(M)<0){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}}}
  g.userData.keep=1;return g }
export const RIMK=.765;
export function tireGeo(R,w,lo){const k=['t',R,w,lo].join();if(GC.has(k))return GC.get(k);
  const r0=R*RIMK,h=w/2,sh=R-r0,seg=lo?36:88,out=[[h*.90,r0*.985,1],[h*.955,r0+sh*.03,.97],[h*1.01,r0+sh*.09,.90],[h*1.035,r0+sh*.17,.82],[h*1.045,r0+sh*.27,.72],[h*1.055,r0+sh*.40,.60],[h*1.055,r0+sh*.54,.46],[h*1.04,r0+sh*.68,.33],[h*1.015,r0+sh*.80,.22],[h*.985,r0+sh*.88,.12],[h*.945,r0+sh*.945,.04],[h*.90,r0+sh*.980,0]];
  const wall=lo?out.filter((_,i)=>i%3===0||i===out.length-1):out,tr=[];const n=lo?4:10;for(let i=0;i<=n;i++){const t=i/n*2-1;tr.push([-t*h*.90,R-sh*.020*Math.pow(Math.abs(t),2.4)-sh*.0*0,i/n])}
  const G={wallO:turn(wall,seg,{out:-1,flip:1,ao:p=>lerp(.55,1,Math.min(1,(p[1]-r0)/(sh*.2)))}),wallI:turn(wall.map(p=>[-p[0],p[1],p[2]]).reverse(),seg,{out:-1}),tread:turn(tr,seg,{out:-1,ao:()=>.9})};GC.set(k,G);return G}
function barrel(R,w,lo){const k=['b',R,w,lo].join();if(GC.has(k))return GC.get(k);const r=R*RIMK,h=w*.47;const pr=[[h+.004,r*1.000],[h+.006,r*.992],[h+.003,r*.978],[h-.008,r*.966],[h-r*.10,r*.940],[h-r*.22,r*.915],[0,r*.905],[-h+.02,r*.925],[-h+.004,r*.965],[-h,r*1.0]];const g=turn(pr,lo?28:64,{out:1,ao:p=>lerp(.18,1,Math.min(1,Math.max(0,(p[0]+h*.1)/(h*1.0))))});const g2=turn([[-h,r*1.0],[-h+.02,r*.94],[0,r*.92],[h-.02,r*.94]],lo?20:40,{out:1,ao:()=>.35});GC.set(k,[g,g2]);return [g,g2]}
function rotor(dr,lo){const k=['d',dr,lo].join();if(GC.has(k))return GC.get(k);const t=.016,seg=lo?28:64;const face=[turn([[t,dr*.985],[t,dr*.545]],seg,{uv:'face',R:dr,ao:()=>.75}),turn([[-t,dr*.545],[-t,dr*.985]],seg,{uv:'face',R:dr,ao:()=>.5})],edge=turn([[t,dr*.985],[t-.0015,dr],[t-.0085,dr],[t-.010,dr*.94],[-t+.010,dr*.94],[-t+.0085,dr],[-t+.0015,dr],[-t,dr*.985]],seg,{out:-1,smooth:.95,ao:p=>p[1]<dr*.96?.12:.9});GC.set(k,{face,edge});return{face,edge}}
// o: {R, w, rim, rimColor, tread, tireName, disc (m), cal (colour), ceramic, slots, big, lo}
export function makeWheel(o,side){
  const pk=packNow('assets/wheels.png'),pk2=packNow('assets/wheels2.png'),{R,w}=o,lo=o.lo|0,root=new THREE.Group(),spin=new THREE.Group(),flip=new THREE.Group(),r=R*RIMK;root.add(spin);if(side<0)flip.rotation.y=Math.PI;spin.add(flip);
  const add=(g,m,p,sh)=>{const q=new THREE.Mesh(g,m);q.castShadow=!!sh;q.receiveShadow=lo<1;p.add(q);return q};
  const T=tireGeo(R,w,lo),tm=dustTire(tireMats,o);add(T.tread,tm.tread,flip,1);add(T.wallO,tm.wall,flip,1);add(T.wallI,tm.wall,flip,0);
  const rm=o.rimMat;const[b1,b2]=barrel(R,w,lo);add(b1,rm,flip,0);add(b2,mat('black'),flip,0);
  let face=null;const own2=(L,p)=>{for(const g of L)add(g.geo,{rim:rm,caliper:o.calMat}[g.mat]||mat(g.mat),p,0)};if(pk2&&/^(fan|vortex|petal|slim)$/.test(o.rim)){face=new THREE.Group();flip.add(face);own2(pk2.get(o.rim+(lo?1:0)),face);face.scale.setScalar(r*.985);face.position.x=w*.47}
  const G=!face&&pk&&pk.get(o.rim+(lo?1:0))[0];if(G){face=add(G.geo,rm,flip,0);face.scale.setScalar(r*.985);face.position.x=w*.47}
  if(pk&&!lo&&!/^(vortex|petal|slim)$/.test(o.rim)){const lock=o.rim==='y'||o.rim==='blade'||o.rim==='fan',g=pk.get(lock?'nut':'cap')[0];if(g){const q=add(g.geo,lock?calMat(side>0?'#b3131a':'#1746b8'):mat('gloss'),flip,0);q.scale.setScalar(r*.985);q.position.x=w*.47+(lock?(o.rim==='fan'?.17:-.035)*r:{ten:-.075,mesh:-.04,steel:-.05}[o.rim]*r||0)}}
  const dr=Math.min(o.disc/2,r*.80),dx=Math.min(w*.47-r*.40,w*.12);const D=rotor(dr,lo),dm=o.discMat;const disc=new THREE.Group();disc.position.x=dx;flip.add(disc);for(const g of D.face)add(g,dm,disc,0);add(D.edge,mat('steel'),disc,0);const fl=o.cal8&&pk2,bl=!fl&&pk&&pk.get('bell')[0];if(fl){const q=new THREE.Group();q.scale.set(dr*.5,dr,dr);disc.add(q);own2(pk2.get('bellF'),q)}if(bl){const q=add(bl.geo,mat('steel'),disc,0);q.scale.set(dr*.5,dr,dr)}
  if(fl){const c=new THREE.Group();root.add(c);own2(pk2.get('cal_8'),c);c.scale.set(.17,dr,dr);c.position.x=side*dx;c.rotation.x=o.calAt??-2.05;if(side<0)c.scale.x*=-1;root.userData.cal=c}
  const cg=!fl&&pk&&pk.get(o.big?'cal_big':'cal_small')[0];if(cg){const c=add(cg.geo,o.calMat,root,0);c.scale.set(.17,dr,dr);c.position.x=side*dx;c.rotation.x=o.calAt??-2.05;if(side<0)c.scale.x*=-1;root.userData.cal=c}
  root.userData={...root.userData,spin,disc:dm,flip,outer:flip.children.filter(c=>c!==disc)};return root }
const tag=U=>U?U===PU?'p':'r':'';
const dustTire=(f,o)=>{if(!o.dirt)return f(o.tread,o.tireName);const k='tm'+o.tread+o.tireName+tag(o.dirt);if(GC.has(k))return GC.get(k);const t=f(o.tread,o.tireName,1),r={tread:dirty(t.tread,o.dirt,'t'),wall:dirty(t.wall,o.dirt,'t')};GC.set(k,r);return r};
export const rimMat=(rim,color,lo,U)=>{const k='rm'+rim+color+tag(U);if(GC.has(k))return GC.get(k);let m;if(rim==='blade')m=own('carbon');else if(rim==='steel')m=shade(new THREE.MeshPhysicalMaterial({color:'#3d4145',roughness:.45,metalness:.35,clearcoat:.4,clearcoatRoughness:.3}));else m=shade(new THREE.MeshPhysicalMaterial({color:color||'#c9ced2',roughness:.26,metalness:.92,clearcoat:.7,clearcoatRoughness:.08}));if(U)dirty(m,U,'r');m.userData.stay=1;GC.set(k,m);return m};
export const calMat=c=>{const k='cm'+c;if(!GC.has(k))GC.set(k,shade(new THREE.MeshPhysicalMaterial({color:c,roughness:.34,metalness:.1,clearcoat:.8,clearcoatRoughness:.1})));GC.get(k).userData.stay=1;return GC.get(k)};
