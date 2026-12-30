// Light inside a car. Daylight does not come from everywhere, only through the glass: every point of the cabin gathers what each window lets in,
// and shiny trim mirrors the windows and otherwise the dark inside of the roof.
import * as THREE from 'three';
import {noiseTex} from './dirt.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function cabinLight(I,open){ const E=I.eye,H=I.H||1.25,y=E[1],z=E[2],top=open?y+.75:Math.min(H-.03,y+.20),w=.76;
  const W=[[0,y+.03,z+.70, 0,-.22,-.975, .62, 0,.34,.94],[w,y+.01,z+.08, -.98,-.18,0, .27, .95,.30,.06],[-w,y+.01,z+.08, .98,-.18,0, .27, -.95,.30,.06],open?[0,y+.70,z-.05, 0,-1,0, 1.7, 0,1,.05]:[0,y+.02,z-1.05, 0,-.30,.95, .20, 0,.40,-.92]];
  return {uCab:{value:new THREE.Matrix4()},uWp:{value:W.map(q=>V(q[0],q[1],q[2]))},uWn:{value:W.map(q=>V(q[3],q[4],q[5]).normalize())},uWa:{value:W.map(q=>q[6])},uWd:{value:W.map(q=>V(q[7],q[8],q[9]).normalize())},uLo:{value:V(-w,y-.95,z-1.15)},uHi:{value:V(w,top,z+.75)},uBt:{value:new THREE.Vector4(y-.150,open?1:0,z-.42,.06)},uWk:{value:2.5} } }
const VD='uniform mat4 uCab;varying vec3 vCab;\n',FD=`uniform mat4 uCab;varying vec3 vCab;uniform vec3 uWp[4],uWn[4],uWd[4],uLo,uHi;uniform float uWa[4],uWk,uDu;uniform sampler2D tDn;uniform vec4 uBt;
#ifdef USE_ENVMAP
vec3 skyAt(vec3 d,float r){return textureCubeUV(envMap,envMapRotation*normalize(transpose(mat3(uCab))*d),r).rgb*envMapIntensity;}
#else
vec3 skyAt(vec3 d,float r){return vec3(.5);}
#endif
float panes(vec3 p,vec3 r,float ro){r+=vec3(1e-4);vec3 b=mix(uLo,uHi,step(0.,r)),t=(b-p)/r;float k=min(t.x,min(t.y,t.z));vec3 h=p+r*k;float s=.03+ro*.42,y=smoothstep(uBt.x-s,uBt.x+s,h.y);
 if(uBt.y>.5)return y;y*=1.-smoothstep(uHi.y-.05-s,uHi.y+s*.3,h.y);if(t.x<=k+1e-5)y*=smoothstep(uBt.w-s*.5,uBt.w+s,abs(h.z-uBt.z));else if(t.z<=k+1e-5)y*=1.-smoothstep(uHi.x-.10-s,uHi.x+s,abs(h.x));return y;}
`;
const DIFF=`{vec3 nC=normalize(mat3(uCab)*inverseTransformDirection(normal,viewMatrix)),eW=vec3(0.),avg=vec3(0.);for(int i=0;i<4;i++){vec3 d=uWp[i]-vCab;float r2=dot(d,d);d*=inversesqrt(r2);float f=max(dot(nC,d)*.80+.20,0.)*max(dot(-d,uWn[i]),0.)*uWa[i]/(r2*2.2+uWa[i]*.8);vec3 c=skyAt(uWd[i],.75);c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.45);eW+=c*f;avg+=c*uWa[i];}
 eW+=avg*(.115+.045*nC.y);reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*.16+eW*uWk*(diffuseColor.rgb+.020)*(1.-metalnessFactor)*mix(.42,1.,smoothstep(.0,.60,vAux.x));}
{vec3 rC=mat3(uCab)*inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);float wv=mix(.10,1.,panes(vCab,rC,roughnessFactor));reflectedLight.indirectSpecular*=wv;
#ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect*=wv;
#endif
#ifdef USE_SHEEN
 sheenSpecularIndirect*=wv;
#endif
}`;
// what settles on everything that faces up, and is wiped off where hands go
const DUST=`{float ny=(mat3(uCab)*inverseTransformDirection(normal,viewMatrix)).y;vec4 A=texture2D(tDn,vCab.xz*1.3),C=texture2D(tDn,vCab.xz*6.7+A.rg*.05),E=texture2D(tDn,vCab.zx*19.);float d=smoothstep(.35,.95,ny)*uDu*(.35+1.1*A.b)*(.45+.9*C.r)+step(.55,E.r*C.g*1.5)*smoothstep(.6,.95,ny)*uDu*.9;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.365,.32),clamp(d,0.,.5));roughnessFactor=mix(roughnessFactor,1.,clamp(d*3.2,0.,.8));}`;
export function inCabin(m,U){ const n=m.clone(),f=m.onBeforeCompile,k=m.customProgramCacheKey;n.name=m.name;n.defines={...(m.defines||{})};n.userData={U:1};n.customProgramCacheKey=()=>k.call(m)+'|cab';
  n.onBeforeCompile=(s,r)=>{f.call(n,s,r);Object.assign(s.uniforms,U);const aux=/varying vec4 vAux/.test(s.fragmentShader);s.vertexShader=VD+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCab=(uCab*modelMatrix*vec4(transformed,1.)).xyz;');
    let q=s.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+FD);const D=aux?DIFF:DIFF.replace('vAux.x','1.');q=/#include <aomap_fragment>/.test(q)?q.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+D):q.replace('reflectedLight.directDiffuse*=mix(.55,1.,ambientOcclusion);','reflectedLight.directDiffuse*=mix(.55,1.,ambientOcclusion);\n'+D);q=q.replace('#include <lights_physical_fragment>',DUST+'\n#include <lights_physical_fragment>');s.fragmentShader=q };
  return n }
