// Trees, bushes and grass. Each plant is a rendered picture with its own surface directions, so it takes the light of wherever it stands.
import * as THREE from 'three';
import {AIR} from './air.js';
// height and width of the plant inside its square picture
export const PLANT={cow1:[0.553,0.969],cow2:[0.505,0.969],sheep1:[0.441,0.969],gir1:[0.975,0.744],ele1:[0.567,0.969],zeb1:[0.714,0.969],ant1:[0.977,0.897],deer1:[0.981,0.897],map1:[0.826,0.973],map2:[1,0.982],map3:[0.977,0.764],che1:[0.984,1],che2:[0.983,0.908],jun1:[0.982,0.924],jun2:[0.998,0.865],bou1:[0.754,0.959],cyp1:[0.962,0.305],cyp2:[0.967,0.322],aca1:[0.546,0.998],aca2:[0.559,0.979],wil1:[0.979,0.914],ban1:[0.854,0.967],fern1:[0.248,0.939],bam1:[0.977,0.594],vin1:[0.528,0.977],reed1:[0.787,0.957],ash1:[1,.98],ash2:[.977,.828],ash3:[.965,1],asp1:[.975,.465],asp2:[.977,.461],bush1:[.754,.957],bush2:[.916,.945],bush3:[.92,.957],cactus1:[.975,.43],cactus2:[.975,.391],cactus3:[.975,.211],dead1:[.826,.941],dead2:[.969,.734],dead3:[.971,.715],grass1:[.367,.727],grass2:[.486,.875],grass3:[.471,.891],grass4:[.414,.883],grass5:[.475,.844],grass6:[.361,.938],oak1:[.973,.934],oak2:[.826,.973],oak3:[.996,.996],palm1:[.883,.957],palm2:[.979,.824],palm3:[.977,.785],pine1:[.969,.574],pine2:[.969,.59],pine3:[.984,.41],pine4:[.973,.641],scrub1:[.609,.957],scrub2:[.732,.953],snow1:[.969,.574],snow2:[.969,.59],snow3:[.984,.41],snow4:[.973,.641]};
const PAD=.02,img=async u=>{const i=new Image();i.src=u;await i.decode();return i};
const store={};
/** Pack the pictures a track needs into one sheet (4 by 4); surface directions need only half the detail. */
export async function atlas(names,cell){ const key=names.join()+cell;if(store.key===key)return store.v;const S=cell*4,nc=Math.min(512,cell),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},A=mk(S,S),B=mk(nc*4,nc*4),a=A.getContext('2d'),b=B.getContext('2d');b.fillStyle='rgb(128,128,255)';b.fillRect(0,0,nc*4,nc*4);
  const im=await Promise.all(names.flatMap(n=>[img(`assets/flora/${n}.webp`),img(`assets/flora/${n}-n.webp`)]));names.forEach((n,i)=>{const X=i%4,Y=i>>2,p=PAD*cell,o=PAD*nc;a.imageSmoothingQuality=b.imageSmoothingQuality='high';b.drawImage(im[i*2+1],X*nc,Y*nc,nc,nc);a.drawImage(im[i*2],X*cell+p,Y*cell+p,cell-2*p,cell-2*p);b.drawImage(im[i*2+1],X*nc+o,Y*nc+o,nc-2*o,nc-2*o)});
  const t=(c,pre)=>{const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.NoColorSpace;q.premultiplyAlpha=pre;q.anisotropy=4;q.minFilter=THREE.LinearMipmapLinearFilter;return q};if(store.v){store.v.map.dispose();store.v.nor.dispose()}store.key=key;return store.v={map:t(A,true),nor:t(B,false),names,size:S} }
const VERT=`
attribute vec4 iP,iQ;attribute vec3 iT;varying vec2 vU;varying vec3 vRt,vFw,vTn;varying float vHt,vMr;uniform float uFade;uniform vec4 uGrid;
#include <common>
#include <shadowmap_pars_vertex>
`,BODY=`float s=iP.w,m=sign(iQ.z);
#ifdef GRASS
float dc=distance(cameraPosition,iP.xyz);s*=smoothstep(uFade,uFade*.55,dc);
#endif
vec3 r=vec3(f.z,0.,-f.x),w=iP.xyz+r*(position.x*s*abs(iQ.z)*uGrid.w)+vec3(0.,position.y*s,0.);

#ifdef PEOPLE
w.y+=abs(sin(uT*5.2+iP.x*3.1+iP.z*1.7))*iQ.w*smoothstep(.0,.35,position.y);
#else
float g=position.y*position.y;w+=(r*sin(uT*1.4+iP.x*.31+iP.z*.17)+f*.3*sin(uT*1.9+iP.x*.2))*iQ.w*g*s;
#endif

vU=vec2((iQ.x+.5+position.x*m*(1.-2.*uGrid.z))*uGrid.x,1.-(iQ.y+1.)*uGrid.y+(uGrid.z+position.y*(1.-2.*uGrid.z))*uGrid.y);vMr=m;vHt=position.y;`;
const FRAG=`
varying vec2 vU;varying vec3 vRt,vFw,vTn;varying float vHt,vMr;uniform sampler2D map,nor;uniform vec3 uLeaf;uniform float uSize,uGain;
float cover(float a){vec2 x=dFdx(vU)*uSize,y=dFdy(vU)*uSize;float l=max(0.,.5*log2(max(dot(x,x),dot(y,y))+1e-6));return a*(1.+l*.24);}
`;
export function plants(U,at,list,o={}){ // list: [x,y,z,height,name index,mirror,sway,r,g,b]
  const n=list.length,g=new THREE.InstancedBufferGeometry(),P=new Float32Array(n*4),Q=new Float32Array(n*4),Tn=new Float32Array(n*3);
  list.forEach(([x,y,z,h,k,m,sw,r,gr,b],i)=>{const s=o.people?h:h/PLANT[at.names[k]][0],cl=o.people?8:4;P.set([x,y,z,s],i*4);Q.set([k%cl,Math.floor(k/cl),m,sw],i*4);Tn.set([r,gr,b],i*3)});
  g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('iQ',new THREE.InstancedBufferAttribute(Q,4));g.setAttribute('iT',new THREE.InstancedBufferAttribute(Tn,3));g.instanceCount=n;
  const own={map:{value:at.map},nor:{value:at.nor},uSize:{value:at.size},uLeaf:{value:new THREE.Vector3(...(o.leaf||[1.1,1.2,.5]))},uFade:{value:o.fade||1e5},uGain:{value:o.gain??1},uGrid:{value:o.people?new THREE.Vector4(1/8,1/2,.004,.5):new THREE.Vector4(.25,.25,PAD,1)}},uni={...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...own};
  const lampy=U.lamps?{LAMPS:1}:{};const defs=o.grass?{GRASS:1}:o.people?{PEOPLE:1}:{},m=new THREE.ShaderMaterial({lights:true,fog:false,side:THREE.DoubleSide,defines:{...defs,...lampy},alphaToCoverage:!!o.a2c,uniforms:uni,
    vertexShader:VERT+AIR.replace('uniform float uFogD,uT;','uniform float uFogD,uT;')+`void main(){vec3 f=cameraPosition-iP.xyz;f.y=0.;f=normalize(f);${BODY}vRt=r;vFw=f;vTn=iT;
#ifdef GRASS
vec3 q1=texture2D(uM1,iP.xz/113.).rgb;vTn*=.75+.5*q1.g;
#endif
vWP=w;vec4 mvPosition=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mvPosition;
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(iP.xyz+vec3(0.,position.y*s,0.)+r*position.x*s*abs(iQ.z)*.9+uSunD*s*${o.grass?'.12':'.36'},1.);
#endif
}`,
    fragmentShader:`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
`+AIR+FRAG+`void main(){vec4 t=texture2D(map,vU);float a=cover(t.a);
#ifdef ALPHA_TO_COVERAGE
a=(a-.42)/max(fwidth(a),.0001)+.5;if(a<.03)discard;a=min(a,1.);
#else
if(a<.42)discard;a=1.;
#endif
vec3 c=t.rgb/max(t.a,.02);c=min(c,vec3(1.));c=c*(c*(c*.305306011+.682171111)+.012522878)*uGain;vec3 nt=texture2D(nor,vU).xyz;
#ifdef PEOPLE
c=mix(c,vTn*dot(c,vec3(.3333))*1.35,smoothstep(.3,.7,nt.z));
#else
c*=vTn;
#endif

vec3 n=nt*2.-1.;
#ifdef PEOPLE
n.z=sqrt(max(.04,1.-dot(n.xy,n.xy)));
#endif
n.x*=vMr;vec3 N=normalize(vRt*n.x+vec3(0.,1.,0.)*n.y+vFw*n.z);
#ifdef GRASS
N=normalize(N+vec3(0.,1.4,0.));
#endif
vec3 V=normalize(cameraPosition-vWP);float nl=dot(N,uSunD),fr=clamp((nl+.22)/1.22,0.,1.),bk=clamp(.30-nl*.6,0.,1.)*(.45+1.5*pow(clamp(dot(-V,uSunD),0.,1.),4.));vec2 fs=farS(vWP.xz);float s=1.;
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
{vec3 q=vDirectionalShadowCoord[0].xyz;float e=smoothstep(.80,.97,max(abs(q.x*2.-1.),abs(q.y*2.-1.)));if(e<1.)s=mix(getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]),1.,e);
#ifdef GRASS
s=mix(s,fs.x,e);
#endif
}
#endif
float ao=mix(fs.y,1.,smoothstep(.0,.75,vHt));s*=mix(ao*ao,1.,.25);
vec3 L=uSunC*RECIPROCAL_PI*(fr+bk*uLeaf)*s+mix(uGnd,uSky,.5+.5*N.y)*ao;
#ifdef LAMPS
L+=lampAt(vWP,vec3(0.,.6,0.))*RECIPROCAL_PI*(1.-.7*vHt);
#endif

#if NUM_SPOT_LIGHTS>0
{vec3 gp=(viewMatrix*vec4(vWP,1.)).xyz,vn=(viewMatrix*vec4(N,0.)).xyz;IncidentLight d;SpotLight sp;
#pragma unroll_loop_start
for(int i=0;i<NUM_SPOT_LIGHTS;i++){sp=spotLights[i];getSpotLightInfo(sp,gp,d);L+=d.color*RECIPROCAL_PI*clamp(dot(vn,d.direction)*.6+.4,0.,1.);}
#pragma unroll_loop_end
}
#endif
#if NUM_POINT_LIGHTS>0
{vec3 gp=(viewMatrix*vec4(vWP,1.)).xyz,vn=(viewMatrix*vec4(N,0.)).xyz;IncidentLight d;PointLight sp;
#pragma unroll_loop_start
for(int i=0;i<NUM_POINT_LIGHTS;i++){sp=pointLights[i];getPointLightInfo(sp,gp,d);L+=d.color*RECIPROCAL_PI*clamp(dot(vn,d.direction)*.6+.4,0.,1.);}
#pragma unroll_loop_end
}
#endif
gl_FragColor=vec4(haze(c*L,vWP),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  for(const k in U)if(U[k]&&U[k].value!==undefined)m.uniforms[k]=U[k]; // shared, not copied
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=true;me.name=o.grass?'grass':o.people?'people':'trees';
  if(!o.grass||o.cast){me.castShadow=true;me.customDepthMaterial=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...own,uT:U.uT},vertexShader:VERT+`uniform float uT;void main(){vec3 r0=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);r0=normalize(r0);vec3 f=vec3(-r0.z,0.,r0.x);${BODY}gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:`#include <packing>
`+FRAG+`void main(){if(cover(texture2D(map,vU).a)<.42)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`})}
  return me }
/** The crowd sheet: sixteen people whose shirts take any colour. */
let crowd=null;export async function crowdSheet(){if(crowd)return crowd;const[a,b]=await Promise.all([img('assets/flora/people.webp'),img('assets/flora/people-n.webp')]),t=(c,pre)=>{const q=new THREE.Texture(c);q.colorSpace=THREE.NoColorSpace;q.premultiplyAlpha=pre;q.anisotropy=4;q.needsUpdate=true;return q};return crowd={map:t(a,true),nor:t(b,false),names:[],size:2048}}
const SHIRT=[[.40,.045,.04],[.035,.06,.16],[.62,.61,.58],[.028,.03,.034],[.42,.28,.08],[.055,.13,.075],[.19,.04,.06],[.21,.22,.23],[.11,.18,.29],[.38,.47,.55],[.20,.135,.08],[.42,.37,.26],[.76,.76,.74],[.07,.075,.085],[.48,.15,.05],[.13,.14,.16]];
export const shirt=r=>SHIRT[Math.floor(r*SHIRT.length)%SHIRT.length];
