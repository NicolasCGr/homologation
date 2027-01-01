// Sun, sky, haze and long-range shadow for a track. Skies were rendered beforehand; the numbers are the light they give.
import * as THREE from 'three';
import {loadHDR,envFrom} from './hdr.js';
export const SKY={
 coast:{sun:[4.878,4.321,3.549],sky:[0.281,0.532,1.024],gnd:[0.167,0.161,0.086],hz:[0.377,0.611,0.791],dir:[-0.477,0.657,-0.583],vis:20000},
 meadow:{sun:[4.94,4.449,3.755],sky:[0.288,0.544,1.051],gnd:[0.142,0.188,0.062],hz:[0.369,0.603,0.796],dir:[0.53,0.763,0.371],vis:15000},
 desert:{sun:[4.845,4.272,3.483],sky:[0.293,0.538,1.024],gnd:[0.45,0.289,0.175],hz:[0.408,0.587,0.725],dir:[-0.346,0.634,0.692],vis:19000},
 forest:{sun:[4.823,4.231,3.421],sky:[0.289,0.538,1.03],gnd:[0.082,0.109,0.04],hz:[0.381,0.615,0.799],dir:[0.669,0.609,-0.426],vis:9000},
 stadium:{sun:[4.552,3.767,2.767],sky:[0.287,0.519,0.973],gnd:[0.077,0.093,0.041],hz:[0.38,0.592,0.768],dir:[-0.763,0.418,0.492],vis:14000},
 snow:{sun:[4.792,4.124,3.23],sky:[0.261,0.504,0.972],gnd:[0.624,0.625,0.666],hz:[0.384,0.613,0.766],dir:[-0.63,0.53,-0.567],vis:17000},
 rain:{sun:[0.222,0.231,0.242],sky:[2.215,2.313,2.423],gnd:[0.077,0.096,0.05],hz:[0.366,0.405,0.445],dir:[0.348,0.87,0.348],vis:3800},
 volcano:{sun:[3.89,2.822,1.663],sky:[0.261,0.411,0.722],gnd:[0.019,0.015,0.014],hz:[0.344,0.394,0.46],dir:[-0.873,0.242,0.424],vis:15000},
 grandprix:{sun:[4.395,3.51,2.431],sky:[0.273,0.484,0.897],gnd:[0.075,0.082,0.033],hz:[0.36,0.55,0.704],dir:[-0.827,0.351,-0.439],vis:12000},
 quarry:{sun:[4.687,3.988,3.066],sky:[0.291,0.53,1.001],gnd:[0.298,0.19,0.12],hz:[0.407,0.598,0.743],dir:[0.644,0.492,0.586],vis:15000},
 timber:{sun:[4.703,4.025,3.125],sky:[0.294,0.539,1.021],gnd:[0.077,0.091,0.037],hz:[0.386,0.618,0.801],dir:[-0.639,0.511,0.575],vis:7500},
 lake:{sun:[3.928,2.712,1.467],sky:[0.201,0.345,0.613],gnd:[0.233,0.217,0.234],hz:[0.288,0.408,0.463],dir:[0.88,0.208,-0.428],vis:14000},
 pad:{sun:[4.861,4.296,3.516],sky:[0.285,0.536,1.03],gnd:[0.131,0.147,0.063],hz:[0.378,0.612,0.797],dir:[-0.558,0.645,0.521],vis:14000},
 lab:{sun:[4.956,4.474,3.789],sky:[0.284,0.54,1.046],gnd:[0.185,0.192,0.089],hz:[0.367,0.6,0.79],dir:[0.416,0.78,0.468],vis:16000},
 city:{sun:[0.179,0.207,0.288],sky:[0.171,0.144,0.215],gnd:[0.003,0.003,0.005],hz:[0.095,0.083,0.134],dir:[0.349,0.814,-0.465],vis:9000},
 docks:{sun:[0.179,0.207,0.288],sky:[0.132,0.185,0.274],gnd:[0.003,0.004,0.006],hz:[0.064,0.096,0.146],dir:[-0.464,0.754,0.464],vis:9000},
 lantern:{sun:[0.179,0.207,0.288],sky:[0.086,0.134,0.252],gnd:[0.005,0.009,0.006],hz:[0.023,0.038,0.066],dir:[0.409,0.842,0.351],vis:12000},
 airfield:{sun:[4.795,4.161,3.305],sky:[0.278,0.524,1.005],gnd:[0.161,0.155,0.073],hz:[0.386,0.615,0.784],dir:[0.585,0.562,-0.585],vis:17000},
 park:{sun:[4.911,4.399,3.68],sky:[0.292,0.547,1.052],gnd:[0.135,0.178,0.059],hz:[0.372,0.602,0.79],dir:[-0.385,0.725,0.571],vis:13000},
 vineyard:{sun:[4.61,3.869,2.908],sky:[0.295,0.531,0.998],gnd:[0.152,0.123,0.059],hz:[0.4,0.601,0.758],dir:[-0.738,0.453,-0.5],vis:14000},
 autumn:{sun:[4.566,3.811,2.838],sky:[0.299,0.536,1.005],gnd:[0.132,0.084,0.036],hz:[0.379,0.602,0.786],dir:[0.755,0.439,0.487],vis:9000},
 salt:{sun:[4.985,4.517,3.851],sky:[0.277,0.531,1.032],gnd:[0.99,0.935,0.873],hz:[0.381,0.592,0.749],dir:[0.324,0.811,0.487],vis:26000},
 savanna:{sun:[4.16,3.178,2.043],sky:[0.272,0.449,0.804],gnd:[0.142,0.096,0.049],hz:[0.381,0.474,0.538],dir:[-0.896,0.291,0.336],vis:13000},
 riviera:{sun:[4.902,4.356,3.596],sky:[0.274,0.525,1.016],gnd:[0.274,0.232,0.175],hz:[0.378,0.608,0.777],dir:[0.409,0.675,-0.614],vis:22000},
 works:{sun:[3.018,1.788,0.736],sky:[0.211,0.298,0.491],gnd:[0.02,0.015,0.013],hz:[0.272,0.268,0.273],dir:[-0.935,0.141,-0.326],vis:7000},
 canyon:{sun:[4.979,4.513,3.849],sky:[0.283,0.535,1.037],gnd:[0.579,0.321,0.172],hz:[0.386,0.578,0.727],dir:[0.474,0.813,-0.339],vis:21000},
 alp:{sun:[4.92,4.38,3.627],sky:[0.267,0.518,1.007],gnd:[0.151,0.191,0.067],hz:[0.379,0.608,0.77],dir:[0.398,0.686,0.609],vis:20000},
 night:{sun:[0.179,0.207,0.288],sky:[0.118,0.138,0.251],gnd:[0.004,0.005,0.008],hz:[0.025,0.029,0.056],dir:[0.349,0.814,0.465],vis:11000},
 blossom:{sun:[4.769,4.147,3.305],sky:[0.296,0.545,1.036],gnd:[0.134,0.139,0.074],hz:[0.382,0.613,0.801],dir:[-0.57,0.57,0.592],vis:10000},
 jungle:{sun:[0.224,0.235,0.245],sky:[2.242,2.347,2.454],gnd:[0.054,0.09,0.034],hz:[0.43,0.475,0.515],dir:[0.342,0.912,0.228],vis:2600},
 fjord:{sun:[0.179,0.207,0.288],sky:[0.114,0.203,0.284],gnd:[0.031,0.05,0.079],hz:[0.022,0.045,0.067],dir:[0.426,0.669,-0.609],vis:14000},
 blackwood:{sun:[4.364,3.481,2.405],sky:[0.28,0.491,0.905],gnd:[0.049,0.057,0.025],hz:[0.356,0.552,0.705],dir:[0.814,0.349,-0.465],vis:8500}
};
// ---- pictures, shared between tracks and dropped when no track needs them ----
const cache=new Map();
export function pics(list){ // [[path,{data}]] -> loaded textures, in order
  return Promise.all(list.map(([p,o={}])=>{let c=cache.get(p);if(!c){c={n:0};cache.set(p,c);c.p=new THREE.TextureLoader().loadAsync('assets/'+p).then(t=>{t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an??(o.data?2:6);if(o.flat){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapT=THREE.ClampToEdgeWrapping}return t}).catch(e=>{cache.delete(p);throw e})}c.n++;return c.p})) }
export const letGo=list=>{for(const[p]of list){const c=cache.get(p);if(c)c.n--}};
export const sweep=()=>{for(const[p,c]of cache)if(c.n<=0){cache.delete(p);c.p.then(t=>t.dispose(),()=>0)}};
// ---- the light and air every material on a track shares ----
export function airOf(theme,K){ const s=SKY[theme],v=a=>new THREE.Vector3(...a),d=v(s.dir).normalize();
  return {uSunD:{value:d},uSunC:{value:v(s.sun)},uSky:{value:v(s.sky).multiplyScalar(1/Math.PI)},uGnd:{value:v(s.gnd)},uFogC:{value:v(s.hz).multiplyScalar(K.hazeK??1)},uGlow:{value:v(s.sun).multiplyScalar(K.night||K.rain?0:.10)},uFogD:{value:(K.haze??1.7)/s.vis},uMist:{value:new THREE.Vector3(...(K.mist||[0,0,8]))},uFar:{value:null},uFarM:{value:new THREE.Vector4(0,0,1,1)},uM1:{value:null},uM2:{value:null},uT:{value:0},uLamp:{value:null},uLampH:{value:new THREE.Vector2(0,0)},lamps:!!K.night} }
export const AIR=`
varying vec3 vWP;uniform vec3 uSunD,uSunC,uSky,uGnd,uFogC,uGlow,uMist;uniform float uFogD,uT;uniform sampler2D uFar,uM1,uM2;uniform vec4 uFarM;
vec2 farS(vec2 p){vec2 u=(p-uFarM.xy)*uFarM.zw;vec2 e=smoothstep(vec2(0.),vec2(.02),u)*smoothstep(vec2(1.),vec2(.98),u);return mix(vec2(1.),texture2D(uFar,u).rg,e.x*e.y);}
uniform sampler2D uLamp;uniform vec2 uLampH;vec3 lampAt(vec3 w,vec3 n){return texture2D(uLamp,(w.xz-uFarM.xy)*uFarM.zw).rgb*(.28+.72*clamp(n.y*.85+.25,0.,1.))*exp(-max(0.,w.y-uLampH.x)*uLampH.y);}
vec3 haze(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);v/=max(d,1e-3);float t=d*uFogD;if(uMist.x>0.)t+=d*uMist.x*.5*(exp(-max(0.,w.y-uMist.y)/uMist.z)+exp(-max(0.,cameraPosition.y-uMist.y)/uMist.z));float s=max(dot(v,uSunD),0.);return mix(c,uFogC+uGlow*(pow(s,5.)*.8+pow(s,36.)*1.4),1.-exp(-t));}
`;
const LB0=()=>THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap.*?vDirectionalShadowCoord\[ i \] \)) : 1\.0;/,(m,c)=>`{vec3 q_=vDirectionalShadowCoord[ i ].xyz/vDirectionalShadowCoord[ i ].w;float e_=smoothstep(.80,.97,max(abs(q_.x*2.-1.),abs(q_.y*2.-1.))),s_=1.;if(receiveShadow&&e_<1.)s_=${c};directLight.color*=mix(s_,farT_.x,e_);}`);
export const WPOS=`
{vec4 q_=vec4(transformed,1.);
#ifdef USE_INSTANCING
q_=instanceMatrix*q_;
#endif
vWP=(modelMatrix*q_).xyz;}
`;
/** Give a material this track's haze, far shadows and shade under trees. o: vpars, vert, pars, map, rough, normal, light, uniforms, key, add */
export function air(U,m,o={}){
  m.onBeforeCompile=sh=>{ for(const k in U)if(U[k]&&U[k].value!==undefined)sh.uniforms[k]=U[k];Object.assign(sh.uniforms,o.uniforms||{});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;\n'+(o.vpars||'')).replace('#include <project_vertex>',(o.move?o.move+'\n':'')+'#include <project_vertex>\n'+WPOS+(o.vert||''));
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\n'+AIR+(o.pars||''));
    if(o.map)f=f.replace('#include <map_fragment>',o.map);if(o.rough)f=f.replace('#include <roughnessmap_fragment>',o.rough);if(o.metal)f=f.replace('#include <metalnessmap_fragment>',o.metal);if(o.normal)f=f.replace('#include <normal_fragment_maps>',o.normal);
    const LB=o.cave?()=>LB0().replace('mix(s_,farT_.x,e_)','0.'):LB0;if(!m.isMeshBasicMaterial)f=f.replace('#include <lights_fragment_begin>',(o.cave?'vec2 farT_=vec2(0.,'+o.cave+');\n':'vec2 farT_=farS(vWP.xz);\n')+(U.lamps?LB().replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )','vec3 dd_=reflectedLight.directDiffuse;\n#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )').replace('#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )','reflectedLight.directDiffuse=dd_;\n#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )'):LB())).replace('#include <aomap_fragment>','{float a_=farT_.y'+(o.ao?'*'+o.ao:'')+';reflectedLight.indirectDiffuse*=a_;reflectedLight.indirectSpecular*=a_*a_;}\n'+(U.lamps?'reflectedLight.directDiffuse+=lampAt(vWP,(vec4(normal,0.)*viewMatrix).xyz)*RECIPROCAL_PI*material.diffuseColor;\n':'')+(o.light||''));
    f=f.replace('#include <opaque_fragment>','#include <opaque_fragment>\n'+(o.add?'gl_FragColor.rgb*=exp(-distance(vWP,cameraPosition)*uFogD);':'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);')).replace('#include <fog_fragment>','');sh.fragmentShader=f };
  const k='air'+(U.lamps?'L':'')+(o.key||'');m.customProgramCacheKey=()=>k;m.fog=false;return m }
// ---- sky: a photographed-looking dome, and a sharper band for the horizon ----
export function skyDome(D,B,L,e=[-.012,-.040]){ const m=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{D:{value:D},B:{value:B},L:L||{value:new THREE.Vector3(.4,.45,.5)},E:{value:new THREE.Vector2(...e)}},
    vertexShader:'varying vec3 p;void main(){p=position;vec4 q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q.xyww;}',
    fragmentShader:`varying vec3 p;uniform sampler2D D,B;uniform vec3 L;uniform vec2 E;vec3 dec(vec3 e){return (exp2(e*6.0223678)-1.)*.125;}
void main(){vec3 d=normalize(p);float a=atan(d.x,d.z)*.15915494,el=asin(clamp(d.y,-1.,1.));float u=fract(a);float e0=max(el,0.);vec3 c=dec(texture2D(D,vec2(u,e0<1.0472?e0*.8786:.92+(e0-1.0472)*.15279)).rgb);float k=smoothstep(.245,.195,el);if(k>0.)c=mix(c,dec(texture2D(B,vec2(u,(el+.035)/.297)).rgb),k);/* from high up you look below the picture: only haze down there */c=mix(c,L,1.-smoothstep(E.y,E.x,el));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.renderOrder=-10;m.frustumCulled=false;return m }
export const skyFiles=n=>[['skies/'+n+'.jpg',{data:1,flat:1,an:1}],['skies/'+n+'-h.jpg',{data:1,flat:1,an:1}]];
export async function envOf(renderer,n){const rt=await loadHDR(renderer,'skies/'+n+'-e'),e=envFrom(renderer,rt);rt.dispose();e.texture.userData={rt:e};return e.texture}
// ---- shadows and shade for the whole track, worked out once and kept as one picture seen from above ----
export function bakeFar(renderer,scene,U,box,ground,discs,size,sun){
  const[x0,x1,z0,z1,y0,y1]=box,cx=(x0+x1)/2,cz=(z0+z1)/2,cy=(y0+y1)/2,w=x1-x0,h=z1-z0,D=U.uSunD.value;
  const l=new THREE.DirectionalLight('#fff',1);l.castShadow=true;l.position.set(cx+D.x*900,cy+D.y*900,cz+D.z*900);l.target.position.set(cx,cy,cz);l.updateMatrixWorld();l.target.updateMatrixWorld();
  const sc=l.shadow.camera;sc.position.copy(l.position);sc.lookAt(l.target.position);sc.updateMatrixWorld();const iv=sc.matrixWorld.clone().invert(),b=new THREE.Box3();for(const x of[x0,x1])for(const y of[y0,y1])for(const z of[z0,z1])b.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(iv));sc.left=b.min.x;sc.right=b.max.x;sc.bottom=b.min.y;sc.top=b.max.y;sc.near=Math.max(1,-b.max.z-60);sc.far=-b.min.z+60;l.shadow.mapSize.set(size,size);l.shadow.bias=0;
  const a=renderer.getRenderTarget(),au=renderer.shadowMap.autoUpdate,ty=renderer.shadowMap.type,tiny=new THREE.WebGLRenderTarget(4,4),none=new THREE.PerspectiveCamera(1,1,.001,.002);none.position.set(cx,-9000,cz);none.lookAt(cx,-9100,cz+1);none.updateMatrixWorld();
  sun.castShadow=false;scene.add(l,l.target);renderer.shadowMap.autoUpdate=true;renderer.shadowMap.type=THREE.BasicShadowMap;renderer.setRenderTarget(tiny);renderer.render(scene,none);scene.remove(l,l.target);sun.castShadow=true;renderer.shadowMap.type=ty;
  const k=Math.min(1,Math.max(w,h)/ (w>h?w:h)),W=w>=h?size:Math.max(64,Math.round(size*w/h)),H=w>=h?Math.max(64,Math.round(size*h/w)):size,rt=new THREE.WebGLRenderTarget(W,H,{format:THREE.RGFormat,type:THREE.UnsignedByteType,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:true,colorSpace:THREE.NoColorSpace});rt.texture.anisotropy=8;
  const top=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,y1-y0+500);top.up.set(0,0,-1);top.position.set(cx,y1+200,cz);top.lookAt(cx,y0,cz);top.updateMatrixWorld();
  const tex=l.shadow.map?.texture,mt=new THREE.ShaderMaterial({side:THREE.DoubleSide,toneMapped:false,uniforms:{s:{value:tex},m:{value:l.shadow.matrix},t:{value:1/size},b:{value:1.3/(sc.far-sc.near)}},vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`#include <packing>
varying vec3 w;uniform sampler2D s;uniform mat4 m;uniform float t,b;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 q=(m*vec4(w,1.)).xyz;float r=0.,a=h(gl_FragCoord.xy)*6.283;for(int i=0;i<12;i++){float f=sqrt((float(i)+.5)/12.),g=a+float(i)*2.39996;r+=step(q.z-b,unpackRGBAToDepth(texture2D(s,q.xy+vec2(cos(g),sin(g))*f*t*1.9)));}gl_FragColor=vec4(r/12.,1.,1.,1.);}`});
  const S=new THREE.Scene(),ms=ground.map(g=>{const o=new THREE.Mesh(g.geometry,mt);o.frustumCulled=false;o.matrixAutoUpdate=false;o.matrix.copy(g.matrixWorld);return o});if(tex)S.add(...ms);
  // soft shade on the ground under trees and beside walls
  if(discs.length){const p=new Float32Array(discs.length*12),uv=new Float32Array(discs.length*8),st=new Float32Array(discs.length*4),ix=[];discs.forEach(([x,z,r,k],i)=>{[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,c],j)=>{p.set([x+a*r,y1+20,z+c*r],i*12+j*3);uv.set([a,c],i*8+j*2);st[i*4+j]=k});const o=i*4;ix.push(o,o+1,o+2,o,o+2,o+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('k',new THREE.BufferAttribute(st,1));g.setIndex(ix);
    const dm=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendEquation:THREE.AddEquation,vertexShader:'attribute float k;varying vec2 v;varying float c;void main(){v=uv;c=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying float c;void main(){float d=clamp(1.-dot(v,v),0.,1.);gl_FragColor=vec4(1.,1.-c*d*d,1.,1.);}'}));dm.frustumCulled=false;S.add(dm)}
  const cc=new THREE.Color();renderer.getClearColor(cc);const al=renderer.getClearAlpha();renderer.setClearColor('#ffffff',1);renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(S,top);renderer.setRenderTarget(a);renderer.setClearColor(cc,al);renderer.shadowMap.autoUpdate=au;
  for(const o of S.children)if(o.material!==mt){o.geometry.dispose();o.material.dispose()}l.shadow.map?.dispose();l.dispose();tiny.dispose();mt.dispose();U.uFar.value=rt.texture;U.uFarM.value.set(x0,z1,1/w,-1/h);return rt }
// ---- lamplight on the ground, gathered into one picture seen from above ----
export function bakeLamps(renderer,U,box,list,size){ // list: x,z,height,radius,r,g,b (light on the ground right below)
  const[x0,x1,z0,z1]=box,rt=new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});const n=list.length,p=new Float32Array(n*12),uv=new Float32Array(n*8),c=new Float32Array(n*12),k=new Float32Array(n*4),ix=[];
  list.forEach(([x,z,h,r,R,G,B],i)=>{[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],j)=>{p.set([x+a*r,0,z+b*r],i*12+j*3);uv.set([a,b],i*8+j*2);c.set([R,G,B],i*12+j*3);k[i*4+j]=r/h});const o=i*4;ix.push(o,o+1,o+2,o,o+2,o+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('c',new THREE.BufferAttribute(c,3));g.setAttribute('k',new THREE.BufferAttribute(k,1));g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,vertexShader:'attribute vec3 c;attribute float k;varying vec2 v;varying vec3 C;varying float K;void main(){v=uv;C=c;K=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying vec3 C;varying float K;void main(){float q=dot(v,v),e=pow(1.+q*K*K,-1.5)*smoothstep(1.,.35,q);gl_FragColor=vec4(C*e,1.);}'}));m.frustumCulled=false;
  const S=new THREE.Scene();S.add(m);const w=x1-x0,h=z1-z0,cam=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,100);cam.up.set(0,0,-1);cam.position.set((x0+x1)/2,50,(z0+z1)/2);cam.lookAt((x0+x1)/2,0,(z0+z1)/2);cam.updateMatrixWorld();const a=renderer.getRenderTarget(),cc=new THREE.Color(),al=renderer.getClearAlpha();renderer.getClearColor(cc);renderer.setClearColor('#000000',1);renderer.setRenderTarget(rt);renderer.clear();renderer.render(S,cam);renderer.setRenderTarget(a);renderer.setClearColor(cc,al);g.dispose();m.material.dispose();U.uLamp.value=rt.texture;return rt }
// ---- what a wet road or ice mirrors: the scene seen from below the surface ----
export class Mirror{
  constructor(scale){this.k=scale;this.u={uRf:{value:null},uRm:{value:new THREE.Matrix4()}};this.cam=new THREE.PerspectiveCamera();this.pl=new THREE.Plane()}
  render(r,scene,cam,p,n,hide){ const S=r.getDrawingBufferSize(new THREE.Vector2()),w=Math.max(64,Math.round(S.x*this.k)),h=Math.max(64,Math.round(S.y*this.k));if(!this.rt||this.rt.width!==w||this.rt.height!==h){this.rt?.dispose();this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});this.u.uRf.value=this.rt.texture}
    const c=this.cam,e=new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld),d=new THREE.Vector3().subVectors(p,e);if(d.dot(n)>0)return;const v=d.clone().reflect(n).negate().add(p),R=new THREE.Matrix4().extractRotation(cam.matrixWorld),l=new THREE.Vector3(0,0,-1).applyMatrix4(R).add(e),t=new THREE.Vector3().subVectors(p,l).reflect(n).negate().add(p);c.position.copy(v);c.up.set(0,1,0).applyMatrix4(R).reflect(n);c.lookAt(t);c.near=cam.near;c.far=cam.far;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
    this.u.uRm.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const q=this.pl.setFromNormalAndCoplanarPoint(n,p).applyMatrix4(c.matrixWorldInverse),k=new THREE.Vector4(q.normal.x,q.normal.y,q.normal.z,q.constant+.02),P=c.projectionMatrix,o=new THREE.Vector4((Math.sign(k.x)+P.elements[8])/P.elements[0],(Math.sign(k.y)+P.elements[9])/P.elements[5],-1,(1+P.elements[10])/P.elements[14]);k.multiplyScalar(2/k.dot(o));P.elements[2]=k.x;P.elements[6]=k.y;P.elements[10]=k.z+1;P.elements[14]=k.w;c.projectionMatrixInverse.copy(P).invert();
    const vis=hide.filter(x=>x&&x.visible);for(const x of vis)x.visible=false;const a=r.getRenderTarget(),au=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.clear();r.render(scene,c);r.setRenderTarget(a);r.shadowMap.autoUpdate=au;for(const x of vis)x.visible=true }
  dispose(){this.rt?.dispose()}
}
export const MIRROR={pars:'uniform sampler2D uRf;uniform mat4 uRm;\n',light:`{vec4 r_=uRm*vec4(vWP,1.);vec2 u_=r_.xy/r_.w;vec3 V_=normalize(cameraPosition-vWP),b_=normalize(vWN);float n_=max(dot(b_,V_),0.),F_=.025+.975*pow(1.-n_,5.);vec3 t_=(viewMatrix*vec4(wN-b_,0.)).xyz;u_+=t_.xy*vec2(.10,.16);float q_=clamp(gR*1.9,0.,1.);vec3 s_=vec3(0.);for(int i=0;i<5;i++){float o_=(float(i)-2.)*.5;s_+=textureLod(uRf,clamp(u_+vec2(0.,o_*q_*.16),vec2(.002),vec2(.998)),q_*5.5).rgb;}s_*=.2;reflectedLight.indirectSpecular=min(s_,vec3(6.))*F_*mix(1.,.42,q_)*smoothstep(.70,.40,gR);}
`};
