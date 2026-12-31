// The windscreen from the inside: a film of dust that lights up against the sun, arcs left by the wipers, the dash mirrored in the glass,
// a tinted band along the top, and in the rain drops that gather, run and are swept away by wipers that really move.
import * as THREE from 'three';
import {noiseTex,crackGLSL} from './dirt.js';
import {S} from './mats.js';
import {inCabin} from './cablight.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A0=.19,A1=2.25,PI=Math.PI;
const FRAG=`uniform sampler2D tDt;uniform vec4 uWp,uTop,uDash;uniform vec4 uSt;uniform vec3 uDc;uniform float uRain,uPh,uTm,uSp,uRt;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// how long ago a wiper passed, 0 just now .. 1 a whole stroke ago; and whether it reaches here at all
vec3 wipe(vec3 p){float v=(p.y-uWp.y)*uWp.z;vec3 o=vec3(1.,0.,0.);for(int i=0;i<2;i++){vec2 d=vec2(p.x-(i==0?uWp.x:uWp.x-uWp.w),v+.045);float r=length(d),a=atan(d.y,d.x);float s=smoothstep(.055,.075,r)*smoothstep(.565,.555,r)*smoothstep(.16,.19,a)*smoothstep(2.28,2.25,a);if(s>o.y){float c=acos(clamp(1.-2.*(a-${A0})/${(A1-A0).toFixed(2)},-1.,1.));float t=min(mod(uPh-c,6.28318),mod(uPh+c,6.28318))/6.28318;o=vec3(t,s,r);}}return o;}
// one layer of drops: height and slope
vec3 drops(vec2 u,float n,float grow,float seed,float slide){u*=n;u.y-=slide*n;vec2 id=floor(u),f=fract(u)-.5;vec3 o=vec3(0.);float q=h21(id+seed);if(q>uRain*.92)return o;vec2 c=(vec2(h21(id+seed+3.1),h21(id+seed+7.7))-.5)*.55;float life=fract(q*17.+uTm*(.05+.10*q)),R=(.12+.24*h21(id+seed+1.3))*smoothstep(0.,.12,life)*(1.-smoothstep(.93,1.,life))*smoothstep(q*.35,q*.35+.25,grow);vec2 d=(f-c)*vec2(1.12,.90);float r=length(d);if(r>R||R<.02)return o;float h=sqrt(1.-r*r/(R*R));return vec3(1.,d/R*(.35+.65*(1.-h)));}
`;
const OUT=`{vec3 nW=inverseTransformDirection(normal,viewMatrix),dW=-inverseTransformDirection(normalize(vViewPosition),viewMatrix);mat3 mC=mat3(uCab);vec3 dC=normalize(mC*dW),nC=normalize(mC*nW);if(dot(nC,dC)>0.)nC=-nC;
 float v=(vObj.y-uWp.y)*uWp.z;vec2 g=vec2(vObj.x,v);vec3 wp=wipe(vObj);vec3 sun=vec3(0.);float mu=-1.;
 #if NUM_DIR_LIGHTS > 0
 sun=directionalLights[0].color;mu=dot(-normalize(vViewPosition),directionalLights[0].direction);
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 #endif
 #endif
 vec3 sky=skyAt(vec3(0.,.45,.89),.6);
 // dust: a thin film everywhere, thicker where no wiper comes, with fine rings where they do
 vec4 A=texture2D(tDt,g*1.15+.2),C=texture2D(tDt,g*5.3),D=texture2D(tDt,g*13.);float film=(.30+.75*A.b)*(.55+.8*C.r),ring=texture2D(tDt,vec2(wp.z*7.3,.31+vObj.x*.02)).g*.7+texture2D(tDt,vec2(wp.z*23.,.77)).g*.5;
 float hz=uSt.x*film*mix(1.,.34+.42*smoothstep(.35,.95,ring),wp.y)+smoothstep(.80,.97,D.a)*.10*uSt.x*(1.-.7*wp.y);
 hz+=uSt.y*(.35+1.1*A.b)*(.5+.8*C.r)*mix(1.,.16,wp.y);hz=clamp(hz,0.,1.4);
 float ph=.030+.10*pow(max(mu,0.),4.)+.55*pow(max(mu,0.),24.)+2.2*pow(max(mu,0.),260.);
 vec3 veil=hz*(sky*.050+sun*ph*uSt.z*.055)*mix(vec3(1.),uDc*2.4,min(1.,uSt.y*1.5));float a=.035+hz*(.05+.42*uSt.y);
 // the dash in the glass
 vec3 r=reflect(dC,nC);float cs=abs(dot(dC,nC)),F=min(1.,(.04+.96*pow(1.-cs,5.))*1.75);
 if(r.y<-.02){float t=(uDash.x-vCab.y)/r.y;vec3 p=vCab+r*t;if(t>0.){float in_=smoothstep(uDash.w,uDash.w-.05,abs(p.x))*smoothstep(uDash.y-.02,uDash.y+.03,p.z)*smoothstep(uDash.z+.05,uDash.z,p.z);float k=(p.z-uDash.y)/(uDash.z-uDash.y);
   float slot=smoothstep(.62,.66,k)*smoothstep(.80,.76,k)*(1.-smoothstep(.02,.03,abs(abs(p.x)-.36)-.22));slot*=.45+.55*step(.35,fract(p.x*62.));float seam=1.-smoothstep(.0,.0035,abs(p.z-uDash.y-.018));
   float b=.052*(1.+.35*(texture2D(tDt,p.xz*2.3).b-.5))*(1.-.42*slot)+.05*seam;vec3 e=sky*.62*mix(.55,1.,smoothstep(0.,1.,k));
   #if NUM_DIR_LIGHTS > 0
   e+=sun*max(dot(directionalLights[0].direction,normalize((viewMatrix*vec4(transpose(mC)*vec3(0.,1.,0.),0.)).xyz)),0.)*.30*uSt.z;
   #endif
   veil+=F*b*e*in_*uSt.w;}}
 // tinted band
 float bd=smoothstep(uTop.x-uTop.y,uTop.x-uTop.y*.18,vObj.y);a+=bd*.50*(1.-a);veil+=bd*vec3(.004,.010,.012)*sky;
 // drops
 if(uRain>.01){float gr=mix(1.,smoothstep(.05,.75,wp.x)*.78,wp.y*uRt),sl=uTm*uSp;vec2 wg=g+.0035*vec2(sin(g.y*71.+g.x*23.),sin(g.x*83.+g.y*37.));vec3 q=drops(wg+vec2(.13,.4),40.,gr,3.,sl*.5),q2=drops(wg,86.,gr*1.3,11.,sl*.22),q3=drops(wg*vec2(1.,.50),19.,gr*.62,23.,sl*1.4);if(q.x<.5)q=q3;if(q.x<.5)q=q2;
  float edge=wp.y*(1.-smoothstep(.0,.05,wp.x))*uRt;hz+=edge*.4;a+=edge*.05;veil+=edge*sky*.05*C.g;
  if(q.x>.5){vec3 up=normalize(mC*vec3(0.,1.,0.)),tx_=normalize(cross(up,nC)),ty_=cross(nC,tx_),nn=normalize(nC-(tx_*q.y+ty_*q.z)*1.5);vec3 rf=refract(dC,nn,.75);vec3 c=skyAt(normalize(rf+vec3(0.,.10,0.)),.08);float rim=dot(q.yz,q.yz);c*=mix(.98,.36,smoothstep(.06,.40,rim));c+=sky*.8*pow(max(dot(nn,normalize(vec3(0.,.8,-.6))),0.),40.);veil=mix(veil,c*.82,.80);a=.80;}}
 {float k_=crackAt(vObj.xy);veil=mix(veil,sky*.55+sun*.10*uSt.z,k_*.85);a=mix(a,.93,k_*.9);}
 outgoingLight=veil;diffuseColor.a=clamp(a,0.,1.);}
#include <opaque_fragment>`;
export class Windscreen{
  constructor(cab,car,o={}){ const u=car.userData,b=u.body,I=cab.I;let w=null;b.traverse(q=>{if(q.isMesh&&q.name==='glassF'&&!w)w=q});if(!w)return;this.old=w;const g=w.geometry;g.boundingBox||g.computeBoundingBox();const bb=g.boundingBox,h=bb.max.y-bb.min.y,wp=u.DU.uWp?.value||new THREE.Vector4(.30,bb.min.y+h*.1,1.8,.62);
    const U=this.U={tDt:{value:noiseTex()},uWp:{value:wp.clone()},uTop:{value:new THREE.Vector4(bb.max.y,Math.min(.10,h*.22),0,0)},uDash:{value:new THREE.Vector4(I.eye[1]-.150,I.eye[2]+.50,bb.max.z-.03,.66)},uSt:{value:new THREE.Vector4(.55,0,1,1)},uDc:{value:new THREE.Color('#6d665b')},uRain:{value:o.rain?1:0},uPh:{value:0},uTm:{value:0},uSp:{value:0},uRt:{value:o.rain?1:0},uCk:u.DU.uCk,tCk:u.DU.tCk};
    const dash=cab.root;{let zy=0,n=0,top=-9;dash.traverse(q=>{if(q.isMesh&&/^(dashT|suede)$/.test(q.name)){q.geometry.computeBoundingBox();top=Math.max(top,q.geometry.boundingBox.max.y)}});if(top>0)U.uDash.value.x=Math.min(top-.012,bb.min.y+.02)}
    const m=this.m=new THREE.MeshStandardMaterial({color:'#000',roughness:.5,transparent:true,depthWrite:false,side:THREE.DoubleSide});m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;m.customProgramCacheKey=()=>'windscreen';m.name='windscreen';
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uCab:cab.U.uCab});s.vertexShader='uniform mat4 uCab;varying vec3 vCab,vObj;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvObj=position;vCab=(uCab*modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\nuniform mat4 uCab;varying vec3 vCab,vObj;\nuniform vec4 uCk;uniform sampler2D tCk;\n'+crackGLSL+'vec3 skyAt(vec3 d,float r){\n#ifdef USE_ENVMAP\nreturn textureCubeUV(envMap,envMapRotation*normalize(transpose(mat3(uCab))*d),r).rgb*envMapIntensity;\n#else\nreturn vec3(.4);\n#endif\n}\n'+FRAG).replace('#include <opaque_fragment>',OUT).replace('#include <premultiplied_alpha_fragment>','')};
    const q=this.mesh=new THREE.Mesh(g,m);q.name='windscreen';q.renderOrder=6;q.layers.set(1);q.visible=false;w.parent.add(q);q.position.copy(w.position);q.quaternion.copy(w.quaternion);
    // the skin of the car has no inside of its own: seen from here it is bare dark metal and rubber, so no daylight comes in beside the glass
    this.back=[];const bm=this.bm=inCabin(S('#17181a',.9,0,{side:THREE.BackSide}),cab.U);b.traverse(q=>{if(q.isMesh&&q.visible&&/^(paint|frit|gloss|seal|carbon|trim)$/.test(q.name)&&!cab.root.getObjectById(q.id)&&!q.userData.back&&q.geometry.attributes.aux)this.back.push(q)});this.back=this.back.map(q=>{const m=new THREE.Mesh(q.geometry,bm);m.name='skinback';m.layers.set(1);m.visible=false;m.userData.back=1;q.add(m);return m});
    // closes the slit between the foot of the glass and the dash
    {const P=g.attributes.position,n=35,F=[];for(let i=0;i<n;i++){const x=-.66+1.32*i/(n-1);let y=9,z=0;for(let k=0;k<P.count;k++)if(Math.abs(P.getX(k)-x)<.045&&P.getY(k)<y){y=P.getY(k);z=P.getZ(k)}F.push(y<9?[x,y,z]:null)}
      const G=F.filter(Boolean),pos=[],ix=[];G.forEach((q,i)=>{const a=G[Math.max(0,i-1)],b=G[Math.min(G.length-1,i+1)],y=Math.min(q[1],(a[1]+b[1])/2),z=(a[2]+q[2]+b[2])/3;pos.push(q[0],y-.016,z-.018,q[0],y-.008,z-.006,q[0],y-.004,z+.008,q[0],y-.34,z+.05)});for(let i=0;i<G.length-1;i++)for(let r=0;r<3;r++){const a=i*4+r,b=a+4;ix.push(a,b,a+1,b,b+1,a+1)}
      if(G.length>4){const f=new THREE.BufferGeometry();f.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));f.setAttribute('aux',new THREE.BufferAttribute(new Uint8Array(pos.length/3*4).fill(150),4,true));f.setIndex(ix);f.computeVertexNormals();this.fm=inCabin(S('#0c0d0e',.95,0,{side:THREE.DoubleSide}),cab.U);const m=this.fill=new THREE.Mesh(f,this.fm);m.name='slit';m.layers.set(1);m.visible=false;m.position.copy(w.position);m.quaternion.copy(w.quaternion);w.parent.add(m)}}
    if(o.rain)this.blades(w.parent,wp,g) }
  // two arms with a rubber blade, lying on the glass
  blades(to,wp,g){ this.wip=[];const P_=g.attributes.position,I=g.index,tri=[],a=V(),b=V(),c=V(),ray=new THREE.Ray(),hit=V();for(let i=0;i<I.count;i+=3){tri.push([V().fromBufferAttribute(P_,I.getX(i)),V().fromBufferAttribute(P_,I.getX(i+1)),V().fromBufferAttribute(P_,I.getX(i+2))])}
    // the glass as a small height field over x and the way up, read once
    const nx=25,ny=17,H=[],x0=-.95,y0=wp.y-.03,y1=g.boundingBox.max.y;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+1.9*i/(nx-1),y=y0+(y1-y0)*j/(ny-1);ray.origin.set(x,y,4);ray.direction.set(0,0,-1);let z=NaN;for(const t of tri)if(ray.intersectTriangle(t[0],t[1],t[2],false,hit)){z=Math.max(isNaN(z)?-9:z,hit.z)}H.push(z)}
    for(let k=0;k<6;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(isNaN(H[j*nx+i])){const q=[[i-1,j],[i+1,j],[i,j-1],[i,j+1]].filter(([p,r])=>p>=0&&p<nx&&r>=0&&r<ny).map(([p,r])=>H[r*nx+p]).filter(v=>!isNaN(v));if(q.length)H[j*nx+i]=q.reduce((s,v)=>s+v,0)/q.length}
    const zAt=(x,y)=>{const u=Math.max(0,Math.min(nx-1.001,(x-x0)/1.9*(nx-1))),v=Math.max(0,Math.min(ny-1.001,(y-y0)/(y1-y0)*(ny-1))),i=u|0,j=v|0,f=u-i,e=v-j,h=(p,r)=>H[r*nx+p];return(h(i,j)*(1-f)+h(i+1,j)*f)*(1-e)+(h(i,j+1)*(1-f)+h(i+1,j+1)*f)*e};
    const mt=this.wm=S('#0b0c0d',.55,.1);for(let k=0;k<2;k++){const n=15,G=new THREE.BufferGeometry(),pos=new Float32Array(n*4*2*3),ix=[];for(let s=0;s<2;s++)for(let i=0;i<n-1;i++)for(let e=0;e<4;e++){const o=s*n*4,p=o+i*4+e,q=o+i*4+(e+1)%4;ix.push(p,q,p+4,q,q+4,p+4)}G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*4*2*3),3));G.setAttribute('aux',new THREE.BufferAttribute(new Uint8Array(n*4*2*4).fill(255),4,true));G.setIndex(ix);const M=new THREE.Mesh(G,mt);M.frustumCulled=false;M.layers.set(1);M.name='wiper';M.visible=false;M.material.side=THREE.DoubleSide;to.add(M);
      this.wip.push({M,put:th=>{const px=wp.x-(k?wp.w:0),bar=(o,r0,r1,w0,w1,lift,off)=>{for(let i=0;i<n;i++){const t=i/(n-1),r=r0+(r1-r0)*t,wd=(w0+(w1-w0)*t)/2,cx=Math.cos(th),sy=Math.sin(th);for(let e=0;e<4;e++){const sd=e===0||e===3?-1:1,up=e<2?0:1,x=px+cx*r-sy*(wd*sd+off),v=sy*r+cx*(wd*sd+off)-.045,y=wp.y+v/wp.z,z=zAt(x,y),p=(o+i*4+e)*3;pos[p]=x;const l=lift+up*(o?.007:.012);pos[p+1]=y+l*.75;pos[p+2]=z+l*.65}}};bar(0,.09,.555,.010,.008,.004,0);bar(n*4,0,.33,.020,.012,.018,.010);G.attributes.position.needsUpdate=true;G.computeVertexNormals()}})} }
  show(on){ if(!this.mesh)return;this.mesh.visible=on;this.old.visible=!on;for(const m of this.back)m.visible=on;if(this.fill)this.fill.visible=on;for(const w of this.wip||[])w.M.visible=on }
  // dust and mud of the car, sun: 0..1 how much of it falls on the glass, v speed
  step(dt,o={}){ const U=this.U;if(!U)return;U.uTm.value+=dt;U.uSt.value.y+=((o.dust||0)*.75-U.uSt.value.y)*Math.min(1,dt*2);U.uSt.value.z+=((o.sun??1)-U.uSt.value.z)*Math.min(1,dt*10);if(o.col)U.uDc.value.copy(o.col);U.uSp.value+=(Math.max(0,(o.v||0)-9)*.010-U.uSp.value)*Math.min(1,dt*.6);
    if(this.wip){this.ph=((this.ph||0)+dt*PI*2/(o.v>25?.92:1.25))%(PI*2);U.uPh.value=this.ph;const th=A0+(A1-A0)*(.5-.5*Math.cos(this.ph));for(const w of this.wip)w.put(th)} }
  dispose(){ if(!this.mesh)return;this.mesh.removeFromParent();this.m.dispose();this.bm.dispose();if(this.fill){this.fill.removeFromParent();this.fill.geometry.dispose();this.fm.dispose()}for(const m of this.back)m.removeFromParent();for(const w of this.wip||[]){w.M.removeFromParent();w.M.geometry.dispose()}this.wm?.dispose();this.old.visible=true }
}
