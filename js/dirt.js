// Dust, road grime and mud on the body, the glass and the wheels. One picture of noise, a few lines of shader:
// thick along the sills and behind the wheels, a film over the tail, dust on what faces up, streaks where water ran, clean arcs under the wipers.
import * as THREE from 'three';
export const KINDS=[['#6d665b','road dust'],['#9b7d55','gravel dust'],['#c3c8cc','snow and salt'],['#4b443b','wet grime']];
let tx=null;
function noise(){ if(tx)return tx;const n=256,D=new Uint8Array(n*n*4);let s=9;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  const lat=(m,k)=>{const L=Float32Array.from({length:m*k},rnd);return(u,v)=>{const x=u*m,y=v*k,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g),q=(p,r)=>L[((r%k)+k)%k*m+((p%m)+m)%m];return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}};
  const b1=lat(5,5),b2=lat(11,11),b3=lat(29,29),f1=lat(120,120),s1=lat(70,4),s2=lat(150,7),s3=lat(17,3);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,i=(y*n+x)*4;D[i]=255*(.35*f1(u,v)+.65*rnd());D[i+1]=255*Math.min(1,Math.max(0,(.42*s1(u,v)+.28*s2(u,v)+.30*s3(u,v))*1.5-.25));D[i+2]=255*Math.min(1,Math.max(0,(.5*b1(u,v)+.32*b2(u,v)+.18*b3(u,v))*1.7-.35));D[i+3]=0}
  // drops of mud: many small ones, a few big ones, each with a soft edge
  for(let k=0;k<520;k++){const r=.8+Math.pow(rnd(),6)*4.2,cx=rnd()*n,cy=rnd()*n,e=1+rnd()*.7;for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){const d=Math.hypot(x*e,y/e)/r;if(d<1.25){const i=((((cy+y)|0)+n)%n*n+(((cx+x)|0)+n)%n)*4+3;D[i]=Math.max(D[i],255*Math.min(1,(1.25-d)*2.4))}}}
  tx=new THREE.DataTexture(D,n,n,THREE.RGBAFormat);tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.magFilter=THREE.LinearFilter;tx.generateMipmaps=true;tx.anisotropy=4;tx.needsUpdate=true;return tx }
// what a stone or a crash leaves in laminated glass: a crushed star, long runs outward, rings between them
let ck=null;
export function cracks(){ if(ck)return ck;const n=1024,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647;x.fillStyle='#000';x.fillRect(0,0,n,n);x.lineCap='round';const ray=[];
  for(let k=0;k<19;k++){const a=k/19*6.283+R()*.25;let px=n/2,py=n/2,h=a;const L=[[px,py]],len=180+R()*R()*380;for(let d=0;d<len;d+=22){h+=(R()-.5)*.22;h+=(a-h)*.2;px+=Math.cos(h)*22;py+=Math.sin(h)*22;L.push([px,py]);if(R()<.06){let q=h+(R()<.5?-1:1)*(.5+R()*.4),u=px,v=py;x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=.8;x.beginPath();x.moveTo(u,v);for(let j=0;j<4+R()*7;j++){q+=(R()-.5)*.3;u+=Math.cos(q)*18;v+=Math.sin(q)*18;x.lineTo(u,v)}x.stroke()}}ray.push(L);x.strokeStyle='rgba(255,255,255,.85)';for(let i=1;i<L.length;i++){x.lineWidth=2.0*(1-i/L.length)+.7;x.beginPath();x.moveTo(...L[i-1]);x.lineTo(...L[i]);x.stroke()}}
  for(const r of[2,4,6,9,13]){x.strokeStyle=`rgba(255,255,255,${.75-r*.035})`;x.lineWidth=1;for(let k=0;k<ray.length;k++){const a=ray[k][r],b=ray[(k+1)%ray.length][Math.max(1,r+(R()<.5?0:-1))];if(!a||!b||R()<.18+r*.03)continue;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}}
  for(let k=0;k<150;k++){const a=R()*6.28,r=R()*R()*60;x.fillStyle=`rgba(255,255,255,${.25+R()*.5})`;x.fillRect(n/2+Math.cos(a)*r,n/2+Math.sin(a)*r,1+R()*3,1+R()*3)}
  ck=new THREE.CanvasTexture(c);ck.minFilter=THREE.LinearMipmapLinearFilter;ck.anisotropy=4;return ck }
// Folded sheet metal: small flat pieces, each tilted its own way (red, green), and long scratches (blue), a rough edge for torn paint (alpha)
let cr=null;
export function crumple(){ if(cr)return cr;const n=256,D=new Uint8Array(n*n*4);let s=41;const R=()=>(s=(s*16807)%2147483647)/2147483647,pts=Array.from({length:46},()=>[R()*n,R()*n,R()*2-1,R()*2-1,R()]),big=Array.from({length:11},()=>[R()*n,R()*n,R()*2-1,R()*2-1,R()]);
  const cell=(L,x,y,f)=>{let a=1e9,b=1e9,q=null;for(const p of L){let dx=Math.abs(x-p[0]),dy=Math.abs(y-p[1]);if(dx>n/2)dx=n-dx;if(dy>n/2)dy=n-dy;dx*=f;const d=dx*dx+dy*dy;if(d<a){b=a;a=d;q=p}else if(d<b)b=d}return[q,Math.sqrt(b)-Math.sqrt(a)]};
  const sc=new Float32Array(n*n);for(let k=0;k<70;k++){let x=R()*n,y=R()*n,a=(R()-.5)*.20,l=20+R()*R()*150,w=R()<.2?1.6:.8,v=.4+R()*.6;for(let i=0;i<l;i+=.5){const X=((x+i|0)%n+n)%n,Y=((y+i*a|0)%n+n)%n;sc[Y*n+X]=Math.max(sc[Y*n+X],v*Math.sin(Math.PI*i/l));if(w>1){const Z=(Y+1)%n;sc[Z*n+X]=Math.max(sc[Z*n+X],v*.6)}}}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const[p,e]=cell(pts,x,y,.72),[q,g]=cell(big,x,y,.8),i=(y*n+x)*4,k=Math.min(1,e/5),m=Math.min(1,g/8);D[i]=128+127*(p[2]*.45*k+q[2]*.55*m);D[i+1]=128+127*(p[3]*.45*k+q[3]*.55*m);D[i+2]=255*sc[y*n+x];D[i+3]=255*(.55*p[4]+.45*q[4])}
  cr=new THREE.DataTexture(D,n,n,THREE.RGBAFormat);cr.wrapS=cr.wrapT=THREE.RepeatWrapping;cr.minFilter=THREE.LinearMipmapLinearFilter;cr.magFilter=THREE.LinearFilter;cr.generateMipmaps=true;cr.anisotropy=4;cr.needsUpdate=true;return cr }
export const crackGLSL=`float crackAt(vec2 p){if(uCk.w<.01)return 0.;vec2 u=(p-uCk.xy)/uCk.z*.5;float k=0.;if(max(abs(u.x),abs(u.y))<.5)k=texture2D(tCk,u+.5).r;if(uCk.w>.5){vec2 v=(p-uCk.xy-vec2(uCk.x>0.?-.62:.62,-.07))/(uCk.z*.72)*.5;v=vec2(v.y,-v.x);if(max(abs(v.x),abs(v.y))<.5)k=max(k,texture2D(tCk,v+.5).r*smoothstep(.5,.7,uCk.w));}return smoothstep(.10,.55,k)*smoothstep(0.,.25,uCk.w);}\n`;
// one set of numbers for each car: amount, mud thrown, front and rear axle, tire radius, belt
export const noiseTex=noise;
export const dirtSet=()=>({uDt:{value:new THREE.Vector4(0,0,1.2,-1.3)},uDb:{value:new THREE.Vector4(.33,.9,0,1)},uDc:{value:new THREE.Color(KINDS[0][0])},tDt:{value:noise()},uCk:{value:new THREE.Vector4(0,1,1.1,0)},tCk:{value:cracks()},tCr:{value:crumple()},tWs:{value:W0},uWs:{value:0}});
// where the pressure washer has been: a box of small cells around the car. Red is how much has come off, green is how wet it is
const WN=[64,44,144],WS=[2.4,1.6,5.6],W0=new THREE.Data3DTexture(new Uint8Array(2),1,1,1);W0.format=THREE.RGFormat;W0.unpackAlignment=1;W0.needsUpdate=true;
const HEAD=`uniform vec4 uDt,uDb;uniform vec3 uDc;uniform sampler2D tDt;uniform highp sampler3D tWs;uniform float uWs;varying vec3 vWs_;float dq_=0.,dfi_=.5,sc_=0.,sm_=0.,wt_=0.;
float dirtAt(vec3 p,vec3 n,float ao){vec3 a=abs(n);vec2 u=a.y>.72?p.xz:(a.z>a.x?p.xy:p.zy);float lo=smoothstep(uDb.y+.12,.14,p.y);lo*=lo;
 float f=uDt.z-uDb.x*.75-p.z,r=uDt.w-uDb.x*.75-p.z;float sp=(f>0.?exp(-f*1.35)*smoothstep(-.02,.10,f):0.)+(r>0.?1.15*exp(-r*1.1)*smoothstep(-.02,.10,r):0.);sp*=smoothstep(uDb.y+.05,.18,p.y+max(0.,.32-max(f,0.))*.4)*smoothstep(.25,.6,a.x+a.z);
 float tail=smoothstep(.25,.9,-n.z),nose=smoothstep(.35,.95,n.z),up=smoothstep(.55,.97,n.y);
 vec4 A=texture2D(tDt,u*.62+.13),B=texture2D(tDt,u*vec2(1.9,.55)+.4),C=texture2D(tDt,u*7.3),E=texture2D(tDt,u*1.55+.71),H=texture2D(tDt,u*2.7+.31);
 // what the wheels throw fans out behind them in streaks
 vec2 wv=f>0.&&(r<=0.||p.z>.0)?vec2(uDt.z-p.z,p.y-uDb.x):vec2(uDt.w-p.z,p.y-uDb.x);float wr=length(wv);sp*=.30+1.35*texture2D(tDt,vec2(atan(wv.y,wv.x)*1.7,wr*.22)).g;
 float bl=mix(A.b,.42+.22*A.b,smoothstep(.45,.85,a.y));
 float w=lo*.80+sp*1.25+tail*(.38+.35*smoothstep(1.,.3,p.y))+up*.24+nose*.16+.08+(1.-ao)*.6;
 float st=mix(1.,.45+1.1*B.g,smoothstep(.8,.4,a.y));float q=uDt.x*w*(.38+1.15*bl)*st*mix(.55,1.35,smoothstep(.22,.70,H.b*.65+C.r*.45));q=1.-exp(-q*1.75);q*=.72+.45*C.r;
 float dr=E.a*step(.02,uDt.y)*clamp(uDt.y*(lo*1.4+sp*1.7+nose*.75+tail*.6+.10)*2.6-.30*(1.-A.b),0.,1.);dr=max(dr,E.a*uDt.x*clamp(lo+sp-.30,0.,.85));
 dfi_=C.r;return clamp(max(q,dr*.95),0.,.94);}
`;
// kind: p paint and bright trim, g glass, w windscreen, r rim, t tire
export function dirty(m,U,kind='p',W){
  const ob=m.onBeforeCompile,ok=m.customProgramCacheKey?.bind(m);m.customProgramCacheKey=()=>(ok?ok():'')+'|d'+kind;if(W)U={...U,uWp:W};
  m.onBeforeCompile=(sh,r)=>{ob&&ob.call(m,sh,r);Object.assign(sh.uniforms,U);let f=sh.fragmentShader;const wh=kind==='r'||kind==='t';
    f=f.replace('#include <common>','#include <common>\n#define DIRTY\n').replace('varying vec3 vON;','varying vec3 vON;\n'+HEAD+(kind==='w'?`uniform vec4 uWp;float sweep(vec3 p){float v=(p.y-uWp.y)*uWp.z,o=1.;for(int i=0;i<2;i++){float px=i==0?uWp.x:uWp.x-uWp.w;vec2 d=vec2(p.x-px,v+.045);float r=length(d),a=atan(d.y,d.x);float s=smoothstep(.055,.085,r)*smoothstep(.565,.545,r)*smoothstep(.16,.22,a)*smoothstep(2.28,2.22,a);o=min(o,1.-s);}return o;}\nuniform vec4 uCk;uniform sampler2D tCk;\n${crackGLSL}`:''));
    const at=wh?`{float rr=length(vObj.yz);vec4 A=texture2D(tDt,vObj.yz*1.7),C=texture2D(tDt,vec2(atan(vObj.y,vObj.z)*1.9,rr*4.));dq_=${kind==='t'?'clamp(uDt.x*(.25+.75*A.b)*1.05+uDt.y*C.a*.8,0.,.85)*(.55+.6*C.r)':'clamp(uDt.x*(.62+.9*A.b)*(1.5-vAux.x*.6)*1.35+uDt.y*C.a*.8,0.,.90)*(.55+.6*C.r)'};dfi_=C.r;}`:`dq_=dirtAt(vObj,vON,vAux.x)${kind==='w'?'*mix(.16,1.,sweep(vObj))':kind==='g'?'*.85':''};`;
    const col=wh&&kind==='r'?'mix(vec3(.055,.045,.038),uDc*.55,.35)':'uDc';
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWs_;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvWs_=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWs_=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
    const wash='if(uWs>.5){vec2 w_=texture(tWs,vec3(vWs_.x/2.4+.5,vWs_.y/1.6,vWs_.z/5.6+.5)).rg;float t_=.08+.34*dq_;dq_*=1.-smoothstep(t_,t_+.26,w_.r+(dfi_-.5)*.18);wt_=w_.g;}';
    f=f.replace('#include <roughnessmap_fragment>',`if(uDt.x>.002){${at}${wash}}\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(1.-.4*wt_),mix(.95,.30,wt_),dq_);${wh?'':'if(vAux.z>.42){vec3 n_=abs(vON);vec4 S_=texture2D(tCr,(n_.y>.75?vObj.zx:n_.z>n_.x?vObj.xy:vObj.zy)*vec2(1.5,2.6)),Q_=texture2D(tDt,vObj.zy*3.1+vObj.x);float k_=(vAux.z-.42)*1.55;sc_=smoothstep(.02,.16,k_-S_.a*.34-Q_.r*.22);sm_=max(smoothstep(.30,.75,S_.b)*smoothstep(.0,.12,k_),0.);roughnessFactor=mix(roughnessFactor,.70,max(sc_,sm_*.8));}'}`)
     .replace('#include <emissivemap_fragment>',`diffuseColor.rgb=mix(diffuseColor.rgb,${col}*(.62+.62*dfi_)*(1.-.45*wt_),dq_);${wh?'':kind==='p'?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.30+vec3(.030,.030,.032)*(.6+.8*dfi_),sc_*.88);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.42,.43),sm_*.62);':''}${kind==='g'||kind==='w'?'diffuseColor.a=mix(diffuseColor.a,1.,dq_*.62);':''}${kind==='w'?'{float k_=crackAt(vObj.xy);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.92),k_*.9);diffuseColor.a=mix(diffuseColor.a,1.,k_*.85);}':''}\n#include <emissivemap_fragment>`)
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dq_;metalnessFactor*=1.-max(sc_,sm_);')
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=(1.-dq_*.97)*(1.-max(sc_,sm_));material.clearcoatRoughness=mix(material.clearcoatRoughness,.6,dq_);\n#endif');
    if(kind==='p')f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vAux.z>.03){vec3 a_=abs(vON),tt_,bb_;vec2 u_;if(a_.y>a_.x&&a_.y>a_.z){tt_=vec3(1.,0.,0.);bb_=vec3(0.,0.,1.);u_=vObj.xz;}else if(a_.z>a_.x){tt_=vec3(1.,0.,0.);bb_=vec3(0.,1.,0.);u_=vObj.xy;}else{tt_=vec3(0.,0.,1.);bb_=vec3(0.,1.,0.);u_=vObj.zy;}vec2 q_=(texture2D(tCr,u_*1.05).rg*2.-1.)*smoothstep(.03,.42,vAux.z)*.36;normal=normalize(normal+normalize(normalMatrix*tt_)*q_.x+normalize(normalMatrix*bb_)*q_.y);}').replace('uniform sampler2D tDt;','uniform sampler2D tDt;uniform sampler2D tCr;'+(f.includes('uniform mat3 normalMatrix')?'':'uniform mat3 normalMatrix;'));else if(f.includes('tCr'))f=f.replace('uniform sampler2D tDt;','uniform sampler2D tDt;uniform sampler2D tCr;');
    sh.fragmentShader=f };return m }
// what a stretch of road does to a car. v m/s, km driven this step, off: wheels on the grass
export function soil(c,d,dt,v,o){ // c: {dust,mud,dk}
  const km=v*dt/1000,on=o.surf==='gravel'?1:o.surf==='snow'||o.surf==='ice'?2:0;let D=c.dust||0,M=c.mud||0;
  if(on===1){D+=km*.16*(1-D*.55);M+=km*.09;c.dk=1}else if(on===2){D+=km*.10*(1-D*.6);M+=km*.05;c.dk=2}
  else if(o.wet>.4){D+=km*(D>.42?-.10:.055);M+=km*.02;c.dk=3}else{D+=km*.070*(1-D*.8);if(o.off&&v>4){D+=dt*.030;M+=dt*.085;c.dk=c.dk===1||D<.3?1:c.dk||0}else if(c.dk===undefined||c.dk===3&&D<.15)c.dk=0}
  if(o.smoke)D+=dt*.006*o.smoke;c.dust=Math.min(1,D);c.mud=Math.min(1,M) }
const TC=new THREE.Color();
export const show={on:1};   // the graphics setting
export function setDirt(U,o,k=1){U.uDt.value.x=show.on?o.dust||0:0;U.uDt.value.y=show.on?o.mud||0:0;U.uDc.value.lerp(TC.set(KINDS[o.dk|0][0]),k)}
// the wheels of your own car and everything on the others share one set each
export const PU=dirtSet(),RU=dirtSet();
export const SKIN={trim:'p',gloss:'p',chrome:'p',satin:'p',lens:'g',lensR:'g',lensA:'g',glassS:'g',glassF:'w',glassR:'g',glassT:'g',glassLo:'g',frit:'p',seal:'p',grille:'p',grille2:'p',carbon:'p',tip:'p',badge:'p',cowl:'p'};

// ---- the pressure washer ----
// The car is sampled into a box of cells about 4 cm wide. The jet is followed through it to the first cell that is filled; what lies in its fan loses its
// dirt, water runs down from there. It is done when nearly everything that was dirty and can be reached is clean.
const clamp=(x,a,b)=>x<a?a:x>b?b:x,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),ix=(x,y,z)=>x+WN[0]*(y+WN[1]*z);
export class Washer{
  constructor(scene,car,c,H){ this.s=scene;this.car=car;this.dust=c.dust||0;this.mud=c.mud||0;this.dk=c.dk|0;this.H=H;this.t=0;this.on=0;this.p=0;this.k=0;const N=WN[0]*WN[1]*WN[2];this.occ=new Uint8Array(N);this.m=new Float32Array(N);this.need=new Float32Array(N);this.wgt=new Float32Array(N);this.D=new Uint8Array(N*2);
    const T=this.tx=new THREE.Data3DTexture(this.D,...WN);T.format=THREE.RGFormat;T.minFilter=T.magFilter=THREE.LinearFilter;T.unpackAlignment=1;T.needsUpdate=true;this.sample();this.sets=[car.userData.DU,PU];for(const U of this.sets){U.tWs.value=T;U.uWs.value=1}this.build() }
  cell(p){const x=Math.floor((p.x/WS[0]+.5)*WN[0]),y=Math.floor(p.y/WS[1]*WN[1]),z=Math.floor((p.z/WS[2]+.5)*WN[2]);return x<0||y<0||z<0||x>=WN[0]||y>=WN[1]||z>=WN[2]?-1:ix(x,y,z)}
  sample(){ const{occ}=this,A=V3(),B=V3(),C=V3(),q=V3(),u=this.car.userData,skip=new Set([u.cab?.root,u.arms?.root]);this.car.updateMatrixWorld(true);
    const go=o=>{if(!o.visible||skip.has(o)||/^(ghost|skinback|ao)$/.test(o.name))return;if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position){const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count,key=[].concat(o.material)[0].customProgramCacheKey?.()||'',v=/\|d/.test(key)?2:1;
        for(let i=0;i<n;i+=3){A.fromBufferAttribute(P,I?I.getX(i):i).applyMatrix4(o.matrixWorld);B.fromBufferAttribute(P,I?I.getX(i+1):i+1).applyMatrix4(o.matrixWorld);C.fromBufferAttribute(P,I?I.getX(i+2):i+2).applyMatrix4(o.matrixWorld);const L=Math.max(A.distanceTo(B),B.distanceTo(C),A.distanceTo(C)),k=Math.min(80,Math.ceil(L/.03));
          for(let a=0;a<=k;a++)for(let b=0;b<=k-a;b++){const s=k?a/k:0,t=k?b/k:0;q.set(A.x+(B.x-A.x)*s+(C.x-A.x)*t,A.y+(B.y-A.y)*s+(C.y-A.y)*t,A.z+(B.z-A.z)*s+(C.z-A.z)*t);const j=this.cell(q);if(j>=0&&occ[j]<v)occ[j]=v}}}for(const c of o.children)go(c)};go(this.car);
    // only what a jet can reach counts, and only as much as there is to see on it
    const dirs=[];for(let a=0;a<12;a++)for(const e of[.05,.55])dirs.push([Math.sin(a/12*6.283)*Math.cos(e),Math.sin(e),Math.cos(a/12*6.283)*Math.cos(e)]);dirs.push([0,1,0]);const[X,Y,Z]=WN;this.sum=0;
    for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const j=ix(x,y,z);if(occ[j]!==2)continue;let free=0;for(const[a,b,c]of dirs){let k=1.8,hit=0;for(;k<46;k+=1){const x1=Math.round(x+a*k),y1=Math.round(y+b*k),z1=Math.round(z+c*k);if(x1<0||y1<0||z1<0||x1>=X||y1>=Y||z1>=Z)break;if(occ[ix(x1,y1,z1)]){hit=1;break}}if(!hit){free++;if(free>2)break}}if(free<3)continue;
      const h=y*WS[1]/Y,lo=clamp((1.0-h)/.86,0,1)**2,w=Math.min(1,this.dust*(.35+.75*lo)*1.3+this.mud*(.1+.9*lo));if(w<.05)continue;this.need[j]=.24+.34*w;this.wgt[j]=w;this.sum+=w}this.got=0 }
  build(){ const G=this.g=new THREE.Group();G.name='washer';this.s.add(G);const S=(c,r,m,o)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o}),st=S('#b9bec2',.25,.95),bk=S('#141618',.62,.05),yl=S('#d8a11d',.45,.05),L=this.lance=new THREE.Group();
    const cyl=(r1,r2,l,m,z,x=0,y=0)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,l,20),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);L.add(o);return o};
    cyl(.0095,.014,.05,S('#c9b26a',.35,.9),-.025);cyl(.016,.016,.03,bk,-.062);cyl(.0078,.0078,.66,st,-.40);cyl(.0175,.0175,.26,bk,-.60);cyl(.021,.021,.02,yl,-.735);cyl(.013,.020,.05,bk,-.765);
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.026,.14,6,18),bk);body.rotation.x=Math.PI/2;body.scale.set(.86,1,1.25);body.position.set(0,-.004,-.87);L.add(body);const grip=new THREE.Mesh(new THREE.CapsuleGeometry(.0185,.105,6,16),bk);grip.rotation.x=.38;grip.scale.z=1.35;grip.position.set(0,-.082,-.935);L.add(grip);const tr=this.trig=new THREE.Mesh(new THREE.CapsuleGeometry(.006,.055,4,10),yl);tr.rotation.x=.20;tr.position.set(0,-.066,-.885);L.add(tr);
    const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0,-.14,-.965),V3(0,-.20,-1.0),V3(.02,-.34,-1.16),V3(.10,-.55,-1.55),V3(.25,-.70,-2.2)]),40,.0115,10),bk);L.add(hose);cyl(.014,.014,.05,st,0).position.set(0,-.150,-.972);G.add(L);
    // the jet: a flat fan with water racing along it
    this.U={tDt:{value:noise()},uT:{value:0},uA:{value:V3()},uB:{value:V3()},uS:{value:V3(1,0,0)},uK:{value:0},uH:{value:600}};const g=new THREE.PlaneGeometry(1,1,10,20);const jm=(w,al)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...this.U,uW:{value:w},uAl:{value:al}},vertexShader:'uniform vec3 uA,uB,uS;uniform float uW;varying vec2 q;void main(){q=uv;float v=1.-uv.y;vec3 p=mix(uA,uB,v)+uS*(uv.x-.5)*2.*(.004+uW*v);q.y=v;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader:'uniform sampler2D tDt;uniform float uT,uK,uAl;varying vec2 q;void main(){float n=texture2D(tDt,vec2(q.x*1.3+.1,q.y*.22-uT*5.3)).r,m=texture2D(tDt,vec2(q.x*3.1,q.y*.5-uT*7.9)).g;float e=smoothstep(0.,.16,q.x)*smoothstep(1.,.84,q.x);float a=(.10+.75*n*n+.35*m*m)*mix(1.,e,smoothstep(0.,.3,q.y))*mix(.95,.42,q.y)*uK*uAl;gl_FragColor=vec4(vec3(.80,.87,.92)*(.85+.4*n),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
    this.jet=[[.26,.62],[.05,.55]].map(([w,a])=>{const o=new THREE.Mesh(g,jm(w,a));o.frustumCulled=false;o.renderOrder=20;o.userData.noReflect=1;G.add(o);return o});
    // drops that bounce off, and the mist that hangs in the air
    const n=this.n=340,pg=this.pg=new THREE.BufferGeometry();this.P=new Float32Array(n*3);this.Q=new Float32Array(n*4);this.W=Array.from({length:n},()=>({t:9,l:1,v:[0,0,0],s:0,k:0,b:0}));pg.setAttribute('position',new THREE.BufferAttribute(this.P,3));pg.setAttribute('q',new THREE.BufferAttribute(this.Q,4));
    this.pts=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:this.U,vertexShader:'attribute vec4 q;uniform float uH;varying vec4 c;void main(){c=q;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,q.x*projectionMatrix[1][1]*uH*.5/-m.z);}',
      fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=c.w>.5?pow(max(0.,1.-d),1.5):smoothstep(1.,.35,d);if(a*c.y<.004)discard;gl_FragColor=vec4(mix(vec3(.82,.88,.92),vec3(.30,.26,.21),c.z),a*c.y);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));this.pts.frustumCulled=false;this.pts.renderOrder=21;G.add(this.pts);
    // the floor gets wet
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;x.fillStyle='#000';x.fillRect(0,0,256,256);for(let i=0;i<150;i++){const a=R()*6.283,d=Math.pow(R(),.75)*92,r=8+R()*26*(1-d/140),u=128+Math.cos(a)*d,v=128+Math.sin(a)*d,gr=x.createRadialGradient(u,v,0,u,v,r);gr.addColorStop(0,'rgba(255,255,255,.75)');gr.addColorStop(.7,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(u-r,v-r,r*2,r*2)}
    const al=new THREE.CanvasTexture(c);this.pud=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6.6),new THREE.MeshStandardMaterial({color:'#050607',roughness:.05,metalness:0,transparent:true,opacity:0,alphaMap:al,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));this.pud.rotation.x=-Math.PI/2;this.pud.position.y=.004;this.pud.receiveShadow=true;G.add(this.pud) }
  // from the eye through the pointer to the car, or the floor
  hit(o,d){ const p=V3();let t=0;if(Math.abs(o.x)>1.3||Math.abs(o.z)>2.9||o.y>1.7){let a=0,b=60;for(const[k,l,h]of[['x',-1.2,1.2],['y',0,1.6],['z',-2.8,2.8]]){const v=d[k]||1e-6;let u=(l-o[k])/v,w=(h-o[k])/v;if(u>w)[u,w]=[w,u];a=Math.max(a,u);b=Math.min(b,w)}t=b>=a?a+.004:-1}
    if(t>=0)for(let k=0;k<520;k++,t+=.014){p.copy(d).multiplyScalar(t).add(o);if(p.y<=0)break;const j=this.cell(p);if(j<0){if(k>4)break;continue}if(this.occ[j])return{p:p.clone(),car:1}}
    t=d.y<-.02?Math.min(12,-o.y/d.y):9;return{p:p.copy(d).multiplyScalar(t).add(o).clone(),car:0,floor:d.y<-.02&&t<12} }
  // the way the metal faces, from the cells around it
  face(p,d){ const n=V3(),c=[Math.floor((p.x/WS[0]+.5)*WN[0]),Math.floor(p.y/WS[1]*WN[1]),Math.floor((p.z/WS[2]+.5)*WN[2])];for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let e=-3;e<=3;e++){const x=c[0]+a,y=c[1]+b,z=c[2]+e;if(x<0||y<0||z<0||x>=WN[0]||y>=WN[1]||z>=WN[2]||!this.occ[ix(x,y,z)]){n.x+=a;n.y+=b;n.z+=e}}n.addScaledVector(d,-40);return n.normalize() }
  add(j,x){ const a=this.m[j],b=Math.min(1,a+x);if(b===a)return;this.m[j]=b;this.D[j*2]=b*255;const q=this.wgt[j];if(q){const n=this.need[j];this.got+=q*(Math.min(1,b/n)-Math.min(1,a/n))} }
  spray(h,d,dt){ const r=V3().crossVectors(d,V3(0,1,0)).normalize(),u=V3().crossVectors(r,d),v=V3(),A=.31,B=.105,c=[Math.floor((h.p.x/WS[0]+.5)*WN[0]),Math.floor(h.p.y/WS[1]*WN[1]),Math.floor((h.p.z/WS[2]+.5)*WN[2])],[X,Y,Z]=WN,K=9;
    for(let z=Math.max(0,c[2]-K);z<=Math.min(Z-1,c[2]+K);z++)for(let y=Math.max(0,c[1]-K);y<=Math.min(Y-1,c[1]+K);y++)for(let x=Math.max(0,c[0]-K);x<=Math.min(X-1,c[0]+K);x++){v.set((x+.5)/X*WS[0]-WS[0]/2-h.p.x,(y+.5)/Y*WS[1]-h.p.y,(z+.5)/Z*WS[2]-WS[2]/2-h.p.z);const a=v.dot(r)/A,b=v.dot(u)/B,e=v.dot(d);if(e<-.14||e>.22||a<-1.25||a>1.25)continue;const j=ix(x,y,z),k=(1-a*a)*(1-b*b);if(k>0&&Math.abs(a)<1&&Math.abs(b)<1)this.add(j,Math.min(1,k*1.8)*dt*9);const w=1-(a*a*.7+b*b*.12);if(w>0)this.D[j*2+1]=Math.min(255,this.D[j*2+1]+w*dt*1500)}
    // and down it runs
    for(let i=1;i<17;i++){const y=c[1]-i;if(y<0)break;const f=1-i/18;for(let z=c[2]-2;z<=c[2]+2;z++)for(let x=c[0]-3;x<=c[0]+3;x++){if(x<0||z<0||x>=X||z>=Z)continue;const j=ix(x,y,z);if(!this.occ[j])continue;const s=.5+.5*Math.sin((x+z)*2.4+this.t*1.3);this.add(j,f*s*dt*.55);this.D[j*2+1]=Math.min(255,this.D[j*2+1]+f*dt*420)}}
    this.new=1 }
  drop(p,n,d,mist){ const i=this.k=(this.k+1)%this.n,w=this.W[i],R=()=>Math.random()*2-1;w.t=0;w.b=mist?1:0;w.d=!mist&&Math.random()<.35*(1-this.p)*Math.min(1,this.dust+this.mud)?1:0;const sp=mist?.5+Math.random()*.8:1.1+Math.random()*2.4;w.v=[n.x*sp+R()*(mist?.5:1.5),n.y*sp+R()*(mist?.5:1.5)+.3,n.z*sp+R()*(mist?.5:1.5)];w.l=mist?.9+Math.random()*.7:.25+Math.random()*.4;w.s=mist?.16+Math.random()*.22:.006+Math.random()*.012;w.k=mist?.055:.55;this.P.set([p.x+R()*.12,p.y+R()*.05,p.z+R()*.12],i*3) }
  // x,y: where the pointer is, from -1 to 1
  step(dt,cam,x,y,on,H){ this.t+=dt;const U=this.U;U.uT.value=this.t%64;U.uH.value=H||600;const f=cam.getWorldDirection(V3()),o=cam.position,q=V3(x,y,.5).unproject(cam).sub(o).normalize();this.on+=((on?1:0)-this.on)*Math.min(1,dt*(on?22:14));
    const h=this.hit(o,q),a=this.aim||(this.aim=h.p.clone());a.lerp(h.p,Math.min(1,dt*26));
    // the lance is held low on the right, close enough to do some work
    const D=Math.max(cam.near+.42,Math.min(o.distanceTo(a)-1.15,o.distanceTo(a)*.60)),c=V3(.44+x*.16,-.66+y*.12,.5).unproject(cam).sub(o).normalize(),N=c.multiplyScalar(D/Math.max(.3,c.dot(f))).add(o);if(N.y<.35)N.y=.35;const L=this.lance;L.position.copy(N);if(this.on>.05){L.position.x+=(Math.random()-.5)*.003*this.on;L.position.y+=(Math.random()-.5)*.003*this.on}L.lookAt(a);this.trig.position.z=-.885-.010*this.on;
    const d=a.clone().sub(N).normalize(),len=N.distanceTo(a);U.uA.value.copy(N);U.uB.value.copy(a);U.uS.value.crossVectors(d,V3(0,1,0)).normalize();U.uK.value=this.on;for(const j of this.jet)j.visible=this.on>.03;this.jet[1].material.uniforms.uS={value:V3().crossVectors(U.uS.value,d)};this.jet[0].material.uniforms.uW.value=.075*len+.05;
    this.hitCar=h.car&&this.on>.5;if(this.on>.5){this.wet=Math.min(1,(this.wet||0)+dt*.055);if(h.car){this.spray({p:a},q,dt);const n=this.face(a,q);for(let i=0;i<dt*230;i++)this.drop(a,n,d,0);for(let i=0;i<dt*34;i++)this.drop(a,n,d,1)}else if(h.floor){const n=V3(0,1,0);for(let i=0;i<dt*160;i++)this.drop(a,n,d,0);for(let i=0;i<dt*24;i++)this.drop(a,n,d,1)}}
    this.pud.material.opacity=.62*(this.wet||0)*(this.end?Math.max(0,1-(this.t-this.end)/5):1);
    for(let i=0;i<this.n;i++){const w=this.W[i],j=i*3,k=i*4;if(w.t>=w.l){this.Q[k+1]=0;continue}w.t+=dt;const z=w.t/w.l,dr=w.b?Math.exp(-dt*2.2):Math.exp(-dt*.7);w.v[1]-=dt*(w.b?-.10:9);for(let e=0;e<3;e++){w.v[e]*=dr;this.P[j+e]+=w.v[e]*dt}if(this.P[j+1]<.01){this.P[j+1]=.01;w.v=[0,0,0];w.t=w.l}this.Q[k]=w.s*(w.b?1+z*1.6:1);this.Q[k+1]=w.k*(1-z)*(w.b?Math.min(1,z*6):1);this.Q[k+2]=w.d||0;this.Q[k+3]=w.b}
    this.pg.attributes.position.needsUpdate=true;this.pg.attributes.q.needsUpdate=true;if(this.new&&(this.ut=(this.ut||0)+dt)>.025){this.ut=0;this.new=0;this.tx.needsUpdate=true}
    this.p=this.sum>0?clamp(this.got/this.sum/.90,0,1):1;return this.p }
  // everything that has not come off yet goes, quietly, or comes back thinner
  leave(){ this.lance.visible=false;for(const j of this.jet)j.visible=false;this.on=0;this.end=this.t }
  dispose(){ for(const U of this.sets){U.uWs.value=0;U.tWs.value=W0}this.tx.dispose();this.g.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.alphaMap?.dispose();o.material.dispose()}});this.s.remove(this.g) }
}
