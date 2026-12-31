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
export const crackGLSL=`float crackAt(vec2 p){if(uCk.w<.01)return 0.;vec2 u=(p-uCk.xy)/uCk.z*.5;float k=0.;if(max(abs(u.x),abs(u.y))<.5)k=texture2D(tCk,u+.5).r;if(uCk.w>.5){vec2 v=(p-uCk.xy-vec2(uCk.x>0.?-.62:.62,-.07))/(uCk.z*.72)*.5;v=vec2(v.y,-v.x);if(max(abs(v.x),abs(v.y))<.5)k=max(k,texture2D(tCk,v+.5).r*smoothstep(.5,.7,uCk.w));}return smoothstep(.10,.55,k)*smoothstep(0.,.25,uCk.w);}\n`;
// one set of numbers for each car: amount, mud thrown, front and rear axle, tire radius, belt
export const noiseTex=noise;
export const dirtSet=()=>({uDt:{value:new THREE.Vector4(0,0,1.2,-1.3)},uDb:{value:new THREE.Vector4(.33,.9,0,1)},uDc:{value:new THREE.Color(KINDS[0][0])},tDt:{value:noise()},uCk:{value:new THREE.Vector4(0,1,1.1,0)},tCk:{value:cracks()}});
const HEAD=`uniform vec4 uDt,uDb;uniform vec3 uDc;uniform sampler2D tDt;float dq_=0.,dfi_=.5,sc_=0.,sm_=0.;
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
    f=f.replace('#include <roughnessmap_fragment>',`if(uDt.x>.002){${at}}\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,dq_);${wh?'':'if(vAux.z>.012){vec4 S_=texture2D(tDt,vec2(vObj.z*.55+vObj.x*.31,vObj.y*5.3+vObj.x*.7)),Q_=texture2D(tDt,vObj.zy*3.1+vObj.x);float k_=vAux.z*1.45-S_.g*.72-Q_.r*.34+.02;sc_=smoothstep(.0,.10,k_);sm_=smoothstep(.16,.36,k_);roughnessFactor=mix(roughnessFactor,mix(.78,.42,sm_),sc_);}'}`)
     .replace('#include <emissivemap_fragment>',`diffuseColor.rgb=mix(diffuseColor.rgb,${col}*(.62+.62*dfi_),dq_);${wh?'':kind==='p'?'diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.17,.175),vec3(.40,.41,.43),sm_)*(.75+.5*dfi_),sc_*.92);':''}${kind==='g'||kind==='w'?'diffuseColor.a=mix(diffuseColor.a,1.,dq_*.62);':''}${kind==='w'?'{float k_=crackAt(vObj.xy);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.92),k_*.9);diffuseColor.a=mix(diffuseColor.a,1.,k_*.85);}':''}\n#include <emissivemap_fragment>`)
     .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dq_;metalnessFactor=mix(metalnessFactor,sm_*.75,sc_);')
     .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=(1.-dq_*.97)*(1.-sc_);material.clearcoatRoughness=mix(material.clearcoatRoughness,.6,dq_);\n#endif');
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
