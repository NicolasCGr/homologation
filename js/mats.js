// Materials for the modelled cars and parts. Every vertex carries its own baked shade (aux.x) and panel number (aux.y).
import * as THREE from 'three';
import {twill,grain,sand,hexMesh,treadRelief,wallRelief,discRelief} from './surf.js';
// very bright glints are capped, otherwise they overflow the picture buffer and the glow filter turns them black
THREE.ShaderChunk.opaque_fragment=THREE.ShaderChunk.opaque_fragment.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );','gl_FragColor = vec4( min( max( outgoingLight, vec3( 0. ) ), vec3( 24. ) ), diffuseColor.a );');
export const lamps={};
const AO=`float ambientOcclusion=vAux.x;reflectedLight.indirectDiffuse*=ambientOcclusion;
#if defined(USE_CLEARCOAT)
 clearcoatSpecularIndirect*=mix(.25,1.,smoothstep(.0,.75,ambientOcclusion));
#endif
#if defined(USE_SHEEN)
 sheenSpecularIndirect*=ambientOcclusion;
#endif
#if defined(USE_ENVMAP)&&defined(STANDARD)
 reflectedLight.indirectSpecular*=computeSpecularOcclusion(saturate(dot(geometryNormal,geometryViewDir)),ambientOcclusion,material.roughness);
#endif
reflectedLight.directDiffuse*=mix(.55,1.,ambientOcclusion);`;
// o.vert / o.frag: extra declarations and code; o.color, o.normal: code after those stages
export function shade(m,o={}){
  m.customProgramCacheKey=()=>'sh'+(o.key||'')+(o.glass?'g':'');
  m.onBeforeCompile=sh=>{ if(o.uniforms)Object.assign(sh.uniforms,o.uniforms);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aux;varying vec4 vAux;varying vec3 vObj;varying vec3 vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAux=aux;vObj=position;vON=normal;');
    let f=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vAux;varying vec3 vObj;varying vec3 vON;\n'+(o.frag||'')).replace('#include <aomap_fragment>',AO);
    if(o.color)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+o.color);
    if(o.rough)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.rough);
    if(o.normal)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+o.normal);
    if(o.glow)f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+o.glow);
    // clear glass: what it reflects stays bright however see-through it is
    if(o.glass)f=f.replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;','vec3 outgoingLight=totalDiffuse*diffuseColor.a+totalSpecular+totalEmissiveRadiance;').replace('#include <premultiplied_alpha_fragment>','');
    sh.fragmentShader=f; };
  if(o.glass){m.transparent=true;m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;m.depthWrite=false}
  return m }
export const S=(c,r,m,o={},x)=>shade(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o}),x);
export const P=(c,r,m,o={},x)=>shade(new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o}),x);
// a drawn relief on a surface that has its own uv. tri: no uv, use the object position (metres * k)
const TRI=`uniform sampler2D tRel;uniform float kRel,sRel,dRel;
vec4 relTri(vec3 p,vec3 n,out vec3 t,out vec3 b){vec3 a=abs(n);if(a.y>a.x&&a.y>a.z){t=vec3(1.,0.,0.);b=vec3(0.,0.,1.);return texture2D(tRel,p.xz*kRel);}if(a.z>a.x){t=vec3(1.,0.,0.);b=vec3(0.,1.,0.);return texture2D(tRel,p.xy*kRel);}t=vec3(0.,0.,1.);b=vec3(0.,1.,0.);return texture2D(tRel,p.zy*kRel);}`;
export const triRelief=(tex,k,s,d=.0)=>({key:'tri'+(d>0?1:0),uniforms:{tRel:{value:tex},kRel:{value:k},sRel:{value:s},dRel:{value:d}},frag:TRI,normal:`{vec3 tt,bb;vec4 re=relTri(vObj,vON,tt,bb);vec2 q=(re.xy*2.-1.)*sRel;vec3 nt=normalize(normalMatrix_*tt),nb=normalize(normalMatrix_*bb);normal=normalize(normal+nt*q.x+nb*q.y);diffuseColor.rgb*=1.-dRel*(1.-re.z);}`});
export const withNM=o=>({...o,frag:'uniform mat3 normalMatrix;\n#define normalMatrix_ normalMatrix\n'+o.frag});
export function reliefUV(m,tex,o={}){ // rg = slope, b = shade, a = mask
  m.normalMap=tex;m.normalScale=new THREE.Vector2(o.s||1,o.s||1);const c=o.mask?new THREE.Color(o.mask):null;
  return shade(m,{key:'uv'+(o.cut?'c':'')+(o.mask?'m':'')+(o.key||''),uniforms:{uMask:{value:c||new THREE.Color(1,1,1)},uSh:{value:o.d??.6}},frag:'uniform vec3 uMask;uniform float uSh;\n'+(o.frag||''),
    color:`vec4 rel=texture2D(normalMap,vNormalMapUv);diffuseColor.rgb*=1.-uSh*(1.-rel.b);${o.cut?'if(rel.a<.5)discard;':''}${o.mask?'diffuseColor.rgb=mix(diffuseColor.rgb,uMask,rel.a);':''}${o.color||''}`,
    normal:'',nm:1,rough:o.rough}) }
// normal maps here keep their blue channel for shade, so z is worked out
const NM=THREE.ShaderChunk.normal_fragment_maps;
THREE.ShaderChunk.normal_fragment_maps=NM.replace('mapN.xy *= normalScale;','\n#ifdef REL\nmapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));\n#endif\nmapN.xy *= normalScale;');
export const rel=(m,t,o)=>{reliefUV(m,t,o);m.defines={...(m.defines||{}),REL:1};return m};
export const LIV=`
float band(float v,float a,float b){float w=fwidth(v)*.75+1e-5;return smoothstep(a-w,a+w,v)*(1.-smoothstep(b-w,b+w,v));}
float stp(float e,float v){float w=fwidth(v)*.75+1e-5;return smoothstep(e-w,e+w,v);}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float tri(vec2 p){vec2 i=floor(p),f=fract(p);return h31(vec3(i,step(f.x,f.y)*7.+1.));}`;
const LIVC=`float mk=0.,m3=0.,m4=0.,ax=abs(vObj.x);
if(uLiv==1){mk=band(ax,.055,.235);}
else if(uLiv==2){mk=max(band(vObj.x,.16,.44),band(vObj.x,.475,.50));}
else if(uLiv==3){mk=1.-stp(.0,vObj.y-(.50+.045*vObj.z/uL));}
else if(uLiv==4){float s=vObj.z+vObj.y*1.35;mk=band(s,.10,.55)+band(s,.62,.70)+band(s,.76,.80);mk=min(mk,1.);}
else if(uLiv==5){float r=clamp((vObj.z+uL*.55)/(uL*1.2),0.,1.);vec2 q=(abs(vON.x)>.6?vObj.zy:vObj.zx)*13.;q=mat2(.707,-.707,.707,.707)*q;float d=length(fract(q)-.5);mk=1.-stp((1.-r)*.78,d);}
else if(uLiv==6){vec2 q=(vON.y>.6?vObj.zx:vObj.zy)*vec2(2.6,3.1);float t=tri(q+.37*q.yx);mk=t<.34?1.:0.;if(t>.72)diffuseColor.rgb*=.42;}
else if(uLiv==7){mk=max(stp(uL-.62+ax*.35,vObj.z),band(vObj.y+vObj.z*.03,.40,.47));mk=max(mk,1.-stp(-uL+.40,vObj.z));}
else if(uLiv==8){float tp=smoothstep(.60,.70,vON.y),sd=1.-smoothstep(.40,.56,vON.y);float zz=vObj.z/uL;float cv=uB*(.35+.26*smoothstep(.45,-.70,zz)-.13*smoothstep(-.62,-1.0,zz));float s1=vObj.y-cv,s2=ax-(.22+.16*smoothstep(.75,-.9,zz));float ew=uB*.082;mk=band(s1,0.,ew)*sd+band(s2,0.,.085)*tp;m4=band(s1,ew*1.14,ew*1.72)*sd+band(s2,.097,.146)*tp;m3=band(s1,ew*1.86,ew*2.66)*sd+band(s2,.158,.226)*tp;}
else if(uLiv==9){float q=vObj.z*.62+(vObj.y-.55)*1.05-ax*.10*smoothstep(.4,.7,vON.y);mk=1.-stp(-.10,q);m3=band(q,-.10,.03);m4=band(q,.06,.10);}
else if(uLiv==10){float q=vObj.z+vObj.y*.42;float tp=step(.62,vON.y);mk=band(q,-.62,-.30)+band(q,-.22,.02)+band(q,.10,.24)+band(q,.32,.38);mk*=1.-tp;m3=1.-stp(.50+.03*vObj.z,vObj.y);m3*=1.-tp;mk*=1.-m3;m3=max(m3,tp*band(ax,.0,.10)*step(.2,vObj.z));}
diffuseColor.rgb=mix(diffuseColor.rgb,uC2,mk);diffuseColor.rgb=mix(diffuseColor.rgb,mix(uC2,vec3(1.),.52),m4);diffuseColor.rgb=mix(diffuseColor.rgb,uC3,m3);mk=max(mk,max(m3,m4));`;
// car paint: colour coat with flakes under a clear coat, eleven liveries, and bare carbon on some or all panels
export function paintMat(cfg,car,o={}){
  const kind=cfg.paint||'gloss',c=new THREE.Color(cfg.color),c2=new THREE.Color(cfg.color2||'#fff');
  const K={gloss:[.46,.36,1,.010],metal:[.74,.31,1,.012],satin:[.45,.38,.25,.42],matte:[.05,.72,0,1],pearl:[.35,.38,1,.015],candy:[.82,.27,1,.012],shift:[.70,.30,1,.012],chrome:[1,.045,.3,.02],carbon:[.0,.42,1,.012]}[kind];
  const m=new THREE.MeshPhysicalMaterial({color:c,metalness:K[0],roughness:K[1],clearcoat:K[2],clearcoatRoughness:K[3],envMapIntensity:o.env||1});
  const flip={pearl:.55,candy:.7,shift:1,metal:.25}[kind]||0,f=new THREE.Color(),h={h:0,s:0,l:0};c.getHSL(h);
  if(kind==='shift')f.setHSL((h.h+.38)%1,.95,.42);else if(kind==='pearl')f.setHSL((h.h+.09)%1,Math.min(1,h.s+.25),Math.min(.85,h.l+.22));else if(kind==='candy')f.setRGB(c.r*.18,c.g*.18,c.b*.18);else f.setRGB(c.r*.5,c.g*.5,c.b*.5);
  // which panels show bare weave: 0 none, 1 hood, 2 everything
  const cb=kind==='carbon'?2:cfg.weight==='s4'?(cfg.coat?1:2):cfg.weight==='s3'?1:0;
  const U={uC2:{value:c2},uC3:{value:new THREE.Color(cfg.color3||'#1fa2e0')},uFlip:{value:f},uFa:{value:flip},uLiv:{value:cfg.livery|0},uCarb:{value:cb},uTint:{value:kind==='carbon'?c.clone():new THREE.Color(1,1,1)},uTa:{value:kind==='carbon'?.55:0},uB:{value:car.belt},uL:{value:car.hl},uFlake:{value:{metal:.16,pearl:.07,candy:.13,shift:.11}[kind]||0},tTw:{value:twill()}};
  shade(m,{key:'paint9',uniforms:U,frag:`uniform vec3 uC2,uC3,uFlip,uTint;uniform float uB,uFa,uL,uFlake,uTa;uniform int uLiv,uCarb;uniform sampler2D tTw;uniform mat3 normalMatrix;${LIV}
#define TWK 21.
vec4 twl(vec3 p,vec3 n,out vec3 t,out vec3 b){vec3 a=abs(n);if(a.y>.62){t=vec3(1.,0.,0.);b=vec3(0.,0.,1.);return texture2D(tTw,p.xz*TWK);}if(a.z>a.x){t=vec3(1.,0.,0.);b=vec3(0.,1.,0.);return texture2D(tTw,p.xy*TWK);}t=vec3(0.,0.,1.);b=vec3(0.,1.,0.);return texture2D(tTw,p.zy*TWK);}`,
   color:LIVC+`
float pn_=vAux.y*255.;bool cb=uCarb==2||(uCarb==1&&(abs(pn_-1.)<.4||pn_>2.6));vec3 cT,cB;vec4 tw=vec4(0.);
if(cb){tw=twl(vObj,vON,cT,cB);vec3 w=vec3(.030,.032,.035)+vec3(.075,.078,.083)*tw.b*mix(.55,1.,tw.a);w=mix(w,w*uTint*3.2+w*.25,uTa);diffuseColor.rgb=mix(w,diffuseColor.rgb,mk);}`,
   rough:`if(cb&&mk<.5)roughnessFactor=.34;`,
   normal:`vec3 clearN=normal;float fr=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
if(cb){if(mk<.5){vec2 q=tw.xy*2.-1.;normal=normalize(normal+normalize(normalMatrix*cT)*q.x*.95+normalize(normalMatrix*cB)*q.y*.95);}}
else{if(mk<.5)diffuseColor.rgb=mix(diffuseColor.rgb,uFlip,uFa*smoothstep(.10,.95,fr));
if(uFlake>0.){float fw=length(fwidth(vObj))*330.;float kf=uFlake*clamp(1.7-fw,0.,1.);if(kf>.001){vec3 ce=floor(vObj*620.);normal=normalize(normal+kf*(vec3(h31(ce),h31(ce+7.),h31(ce+13.))-.5));}}}`});
  // weave is metallic-looking: fibres reflect along their length
  const ob=m.onBeforeCompile;m.onBeforeCompile=sh=>{ob(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(cb&&mk<.5)metalnessFactor=.62;')};
  m.userData.U=U;return m }
const lib={};
const cv=(w,h,f,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=8;return t};
// folded aluminium fins between the bars of a cooler
const finTex=()=>cv(256,128,(x,w,h)=>{x.fillStyle='#1b1e20';x.fillRect(0,0,w,h);const n=8,p=w/n;for(let i=-1;i<=n;i++)for(const[d,c]of[[0,'#aeb4b8'],[p/2,'#7d8488']]){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5d6468');g.addColorStop(.18,c);g.addColorStop(.82,c);g.addColorStop(1,'#4a5054');x.strokeStyle=g;x.lineWidth=5;x.beginPath();x.moveTo(i*p+d,-4);x.lineTo(i*p+d+(d?-p/2:p/2),h+4);x.stroke()}x.globalAlpha=.35;x.strokeStyle='#0c0e0f';x.lineWidth=1.4;for(let y=14;y<h;y+=13){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}});
const gaugeTex=()=>cv(128,128,(x,w)=>{x.fillStyle='#f3f3ee';x.fillRect(0,0,w,w);x.translate(64,64);x.strokeStyle='#16181a';for(let i=0;i<=20;i++){const a=(i/20*270-225)*Math.PI/180;x.lineWidth=i%5?2:4;x.beginPath();x.moveTo(Math.cos(a)*46,Math.sin(a)*46);x.lineTo(Math.cos(a)*56,Math.sin(a)*56);x.stroke()}x.strokeStyle='#c81d1d';x.lineWidth=9;x.beginPath();x.arc(0,0,40,.1,.72);x.stroke();x.fillStyle='#16181a';x.beginPath();x.arc(0,0,7,0,7);x.fill();x.rotate(-.7);x.fillRect(-8,-2,50,4)});
const make={
 frit:()=>P('#040506',.06,0,{clearcoat:1,clearcoatRoughness:.02}),seal:()=>S('#0d0e0f',.62,0),
 icec:()=>P('#d5e9f4',.10,0,{opacity:.62,clearcoat:1,clearcoatRoughness:.05},{glass:1}),glassS:()=>P('#0c1012',.02,0,{opacity:.44},{glass:1}),glassF:()=>P('#0d1214',.02,0,{opacity:.26},{glass:1}),glassR:()=>P('#0a0d0f',.02,0,{opacity:.52},{glass:1}),glassT:()=>P('#07090a',.02,0,{opacity:.62},{glass:1}),
 trim:()=>S('#131415',.68,0,{},withNM(triRelief(grain(),14,.16))),gloss:()=>P('#060708',.10,0,{clearcoat:1,clearcoatRoughness:.02}),cowl:()=>S('#0b0c0d',.75,0),liner:()=>S('#0a0a0b',.95,0),dark:()=>S('#020203',1,0),
 grille:()=>{const m=new THREE.MeshStandardMaterial({color:'#17191b',roughness:.38,metalness:.35});const t=hexMesh('hex');t.repeat.set(34,34*.875);return rel(m,t,{cut:1,d:.5,key:'g'})},
 grille2:()=>{const m=new THREE.MeshStandardMaterial({color:'#17191b',roughness:.38,metalness:.35});const t=hexMesh('sq');t.repeat.set(18,18);return rel(m,t,{cut:1,d:.5,key:'g'})},
 bars:()=>{const m=new THREE.MeshStandardMaterial({color:'#1b1d1f',roughness:.34,metalness:.35});const t=hexMesh('bars');t.repeat.set(4,13);return rel(m,t,{cut:1,d:.5,key:'g'})},
 lens:()=>P('#ffffff',.015,0,{opacity:.05},{glass:1}),lensR:()=>P('#7a0408',.03,0,{opacity:.50},{glass:1}),lensA:()=>P('#b04a04',.03,0,{opacity:.55},{glass:1}),
 lampin:()=>P('#24272b',.26,.75,{},{}),lampinR:()=>P('#4a0c0f',.22,.65),lampch:()=>P('#aab1b7',.12,1),proj:()=>P('#0e1216',.0,.2,{clearcoat:1,emissive:'#dfeaff',emissiveIntensity:0}),reflect:()=>P('#d9dee2',.10,1,{emissive:'#fff3dc',emissiveIntensity:0}),bulb:()=>P('#eef2f5',.15,.1,{emissive:'#fff1d6',emissiveIntensity:.15}),
 glow:()=>P('#101214',.4,0,{emissive:'#8fd8ff',emissiveIntensity:2.1}),drl:()=>P('#e8eef2',.25,0,{emissive:'#f1f6ff',emissiveIntensity:1.6}),taill:()=>P('#5c0407',.25,0,{emissive:'#ff0a12',emissiveIntensity:.9}),amber:()=>P('#c45a08',.25,0,{emissive:'#ff7a10',emissiveIntensity:.15}),
 mirror:()=>P('#dfe5ea',.015,1),chrome:()=>P('#e4e8eb',.055,1),satin:()=>P('#b9bec3',.28,1),badge:()=>P('#dfe3e6',.16,1),tip:()=>P('#c5c9cd',.17,1),tiTip:()=>P('#8f8aa5',.2,1),plate:()=>S('#dcddd8',.45,0),
 under:()=>P('#6d7276',.46,.10,{clearcoat:.25,clearcoatRoughness:.3}),felt:()=>S('#101112',.98,0,{},withNM(triRelief(sand(),16,.9,.35))),carpet:()=>S('#141517',1,0,{},withNM(triRelief(sand(),24,1.3,.55))),speaker:()=>S('#0f1011',.5,.4),foil:()=>S('#b9bdc0',.36,1,{},withNM(triRelief(sand(),8,.9,.2))),tankw:()=>P('#d4d7d0',.40,0),capb:()=>S('#1d5fc4',.4,0),lampw:()=>S('#efece2',.4,0,{emissive:'#fff0d4',emissiveIntensity:.0}),
 shellS:()=>P('#121315',.34,0,{clearcoat:.6}),carbonS:()=>carbonMat(),carbonP:()=>carbonMat({clearcoat:.4,clearcoatRoughness:.25}),mark:()=>S('#f2f4f5',.5,0,{emissive:'#ffffff',emissiveIntensity:.5}),mark2:()=>S('#c4161d',.5,0),mark3:()=>S('#e8c21a',.7,0),horn:()=>P('#e8c21a',.25,0,{clearcoat:1}),btnR:()=>P('#c4161d',.35,0,{clearcoat:.3}),btnG:()=>P('#1c9a48',.35,0),btnY:()=>P('#e3b81a',.35,0),btnB:()=>P('#1d62c8',.35,0),btnW:()=>P('#e8eaec',.35,0),startb:()=>P('#b3131a',.25,.2,{clearcoat:1,emissive:'#ff1a20',emissiveIntensity:.25}),screenS:()=>S('#05080b',.10,0),caliper:()=>P('#b3131a',.34,.1,{clearcoat:.8}),
 shoe:()=>S('#17181a',.62,0,{},withNM(triRelief(grain(),12,.3))),gloveB:()=>S('#b3131a',.72,0),
 inner:()=>S('#17181a',.9,0),dash:()=>S('#141517',.72,0,{},withNM(triRelief(grain(),9,.30))),seat:()=>S('#1a1b1e',.66,0,{},withNM(triRelief(grain(),7,.42,.25))),screen:()=>S('#04070a',.12,0,{emissive:'#1f4a66',emissiveIntensity:.35}),screen2:()=>S('#050607',.15,0,{emissive:'#7a8a94',emissiveIntensity:.18}),cage:()=>P('#6c7176',.42,.1,{clearcoat:.4}),
 suit:()=>S('#1c2128',.85,0),glove:()=>S('#101113',.8,0),helmet:()=>P('#e9ebec',.35,0,{clearcoat:1}),visor:()=>P('#0a0d12',.05,.4,{clearcoat:1}),
 // engines and running gear
 cast:()=>S('#a5a9ac',.58,.72,{},withNM(triRelief(sand(),15,.55,.18))),iron:()=>S('#3b3f43',.62,.42,{},withNM(triRelief(sand(),12,.75,.2))),headalu:()=>S('#bcc0c3',.40,.86,{},withNM(triRelief(sand(),20,.26,.10))),cover:()=>P('#c31d1d',.52,.12,{clearcoat:.35,clearcoatRoughness:.35},withNM(triRelief(sand(),26,.55,.12))),bolt:()=>S('#c4c7c6',.30,1),plastic:()=>S('#15171a',.52,.0,{},withNM(triRelief(sand(),30,.18))),belt:()=>S('#121314',.82,0),pulley:()=>S('#2a2d30',.36,.75),pan:()=>S('#17191b',.38,.35),plenum:()=>S('#1a1c1f',.50,.0,{},withNM(triRelief(sand(),24,.30))),polished:()=>S('#d3d7da',.17,1),castiron:()=>S('#6b5748',.74,.55,{},withNM(triRelief(sand(),14,.85,.25))),header:()=>S('#b9b2a8',.24,1),weld:()=>S('#8d8378',.45,.9),braid:()=>S('#a7abae',.42,.8,{},withNM(triRelief(twill(),42,.8,.4))),hose:()=>S('#1b1d20',.62,0),hoseB:()=>S('#143a8c',.42,.05),hoseR:()=>S('#a31619',.42,.05),blue:()=>P('#1b4fae',.28,.75,{clearcoat:.4}),redan:()=>P('#b3131a',.28,.75,{clearcoat:.4}),rail:()=>S('#c9cdd0',.24,1),brass:()=>S('#b98f4a',.30,1),filter:()=>P('#c8720f',.36,.1,{clearcoat:.5}),yellow:()=>S('#e0b010',.5,.1),wire:()=>S('#14161a',.55,0),ti:()=>P('#8f8ab8',.26,1),gold:()=>S('#d9ad45',.32,1),piston:()=>S('#c2c5c7',.36,.95,{},withNM(triRelief(sand(),26,.18))),ring:()=>S('#6a6e72',.30,1),pin:()=>S('#d5d8da',.14,1),rod:()=>S('#8d9296',.42,.9,{},withNM(triRelief(sand(),26,.30))),journal:()=>S('#e2e5e7',.17,1),crank:()=>S('#6f7478',.48,.9,{},withNM(triRelief(sand(),18,.5,.15))),machined:()=>S('#d8dbdd',.24,1),castmach:()=>S('#9a8f86',.40,.9),fin:()=>{const t=finTex();return S('#d3d7d9',.48,.72,{map:t})},n2o:()=>P('#0c4fc4',.22,.55,{clearcoat:1,clearcoatRoughness:.05}),gauge:()=>S('#ffffff',.25,0),label:()=>S('#ffffff',.42,0),gear:()=>S('#a9aeb2',.26,1),magnes:()=>S('#8c7f5c',.50,.75,{},withNM(triRelief(sand(),24,.42,.12))),copper:()=>S('#b8693c',.34,1),spring:()=>S('#8f9498',.34,1),stamped:()=>S('#565b5f',.45,.8),lining:()=>S('#4a3d33',.86,0,{},withNM(triRelief(sand(),40,.6,.3))),kevlar:()=>S('#b79a34',.78,0,{},withNM(triRelief(twill(),30,.5,.3))),cfiber:()=>S('#1c1e20',.40,.3,{},withNM(triRelief(twill(),26,.5,.4))),ceram:()=>S('#a8794a',.60,.55,{},withNM(triRelief(sand(),40,.6,.2))),orange:()=>S('#e8620c',.5,0),frame:()=>P('#17191c',.42,.2,{clearcoat:.4,clearcoatRoughness:.4}),spblack:()=>P('#16181a',.34,.1,{clearcoat:.6}),spred:()=>P('#b8121a',.30,.1,{clearcoat:.8}),spyellow:()=>P('#e8b20c',.30,.05,{clearcoat:.8}),spblue:()=>P('#1546a8',.30,.1,{clearcoat:.8}),spgold:()=>P('#c98d1c',.28,.55,{clearcoat:.8}),leather:()=>S('#1a1b1c',.62,0,{},withNM(triRelief(grain(),22,.5,.2))),braidk:()=>S('#1a1b1d',.62,.1,{},withNM(triRelief(twill(),46,.8,.4))),tankp:()=>S('#24262a',.48,0,{},withNM(triRelief(sand(),14,.35))),tankb:()=>S('#0f1012',.66,0,{},withNM(triRelief(sand(),10,.7,.2))),redhose:()=>S('#a31619',.42,.05),tiheat:()=>P('#a59c96',.24,1,{clearcoat:.2},{key:'heat',uniforms:{},frag:'',normal:'{float h=.5+.5*sin(dot(vObj,vec3(11.,27.,16.)));vec3 a=vec3(.60,.47,.25),b=vec3(.40,.27,.44),c=vec3(.17,.27,.56);diffuseColor.rgb=mix(mix(vec3(.50,.47,.44),a,smoothstep(.08,.36,h)),mix(b,c,smoothstep(.72,1.,h)),smoothstep(.42,.74,h));}'}),tanka:()=>S('#b9bdc0',.36,.9,{},withNM(triRelief(sand(),9,.22))),frameS:()=>S('#c4cbd1',.40,.35),floorS:()=>S('#a7b0b7',.55,.25),floorp:()=>S('#2b2e32',.55,.6,{},withNM(triRelief(sand(),12,.4))),castalu:()=>S('#b3b6b8',.46,.85,{},withNM(triRelief(sand(),24,.42,.12))),billet:()=>S('#dadde0',.20,1),inco:()=>S('#4c4542',.42,.95),cotton:()=>S('#a3141c',.88,0),cut:()=>P('#c4141b',.42,0,{clearcoat:.5,clearcoatRoughness:.25}),cutB:()=>P('#1f86d6',.35,0,{clearcoat:.6}),oil:()=>S('#b06a08',.12,.1),bore:()=>S('#c7ccd0',.22,1),dark2:()=>S('#0d0e10',.6,.2),
 blob:()=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),glassLo:()=>P('#0a0e11',.03,0,{clearcoat:1,clearcoatRoughness:.02}),flap:()=>S('#16181a',.85,0),nut:()=>P('#b3131a',.3,.6),
 carbon:()=>carbonMat(),alu:()=>S('#b6bbc0',.34,1),steel:()=>S('#8b9095',.42,1),black:()=>S('#0e0f10',.55,.1),rubber:()=>S('#141516',.9,0),
};
export function carbonMat(o={}){const m=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.34,metalness:.6,clearcoat:1,clearcoatRoughness:.02,...o});return shade(m,{key:'carb2',uniforms:{tTw:{value:twill()}},frag:`uniform sampler2D tTw;uniform mat3 normalMatrix;
#define TWK 21.
vec4 twl(vec3 p,vec3 n,out vec3 t,out vec3 b){vec3 a=abs(n);if(a.y>.62){t=vec3(1.,0.,0.);b=vec3(0.,0.,1.);return texture2D(tTw,p.xz*TWK);}if(a.z>a.x){t=vec3(1.,0.,0.);b=vec3(0.,1.,0.);return texture2D(tTw,p.xy*TWK);}t=vec3(0.,0.,1.);b=vec3(0.,1.,0.);return texture2D(tTw,p.zy*TWK);}`,color:`vec3 cT,cB;vec4 tw=twl(vObj,vON,cT,cB);diffuseColor.rgb=vec3(.030,.032,.035)+vec3(.075,.078,.083)*tw.b*mix(.55,1.,tw.a);`,normal:`{vec2 q=tw.xy*2.-1.;normal=normalize(normal+normalize(normalMatrix*cT)*q.x*.95+normalize(normalMatrix*cB)*q.y*.95);}`})}
export function mat(k){if(!lib[k]){lib[k]=(make[k]||make.black)();lib[k].name=k;lib[k].userData.shared=1}return lib[k]}
// materials that change with the car are copied, so two cars never share a lit lamp
export const own=(k,o={})=>{const m=mat(k),c=make[k]();c.name=k;Object.assign(c,o);return c};
const stay=m=>{m.userData.stay=1;return m};
export const tireMats=(tread,name,fresh)=>{const k='tire'+tread+(name||'');if(lib[k]&&!fresh)return lib[k];const base={color:'#1b1c1d',roughness:tread==='slick'?.62:.80,metalness:0};
  const t=rel(new THREE.MeshStandardMaterial(base),treadRelief(tread),{d:.72,s:1}),w=rel(new THREE.MeshStandardMaterial({...base,color:'#191a1b',roughness:.74}),wallRelief(tread+name,name,tread),{d:.35,s:.8,mask:tread==='semi'?'#d9b91e':tread==='slick'?'#d8d9d6':tread==='track'?'#c9cbc9':'#1c1d1e'});stay(t);stay(w);const r={tread:t,wall:w};if(!fresh)lib[k]=r;return r};
export const discMat=(cer,slots,fresh)=>{const k='dm'+cer+slots;if(!fresh&&lib[k])return lib[k];const m=rel(new THREE.MeshStandardMaterial({color:cer?'#5b5955':'#a9adb0',roughness:cer?.5:.30,metalness:cer?.35:.95}),discRelief(slots),{d:.4,s:1,mask:'#050505'});m.name='disc';if(!fresh){stay(m);lib[k]=m}return m};
