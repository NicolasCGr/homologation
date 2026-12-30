// High-range light maps that travel as two ordinary pictures: colour, and brightness on a log scale.
import * as THREE from 'three';
const img=u=>new Promise((ok,no)=>new THREE.TextureLoader().load(u,ok,undefined,no));
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;
export async function loadHDR(renderer,name,range=[-7,17]){
  const[c,l]=await Promise.all([img(`assets/${name}-c.jpg`),img(`assets/${name}-l.jpg`)]);
  for(const t of[c,l]){t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping}
  const w=c.image.width,h=c.image.height,rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});rt.texture.mapping=THREE.EquirectangularReflectionMapping;rt.texture.wrapS=THREE.RepeatWrapping;rt.texture.colorSpace=THREE.LinearSRGBColorSpace;
  quad.material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{c:{value:c},l:{value:l},r:{value:new THREE.Vector2(...range)}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D c,l;uniform vec2 r;void main(){vec3 q=texture2D(c,v).rgb;q=mix(q/12.92,pow((q+.055)/1.055,vec3(2.4)),step(.04045,q));gl_FragColor=vec4(q*exp2(texture2D(l,v).r*r.y+r.x),1.);}'});
  const s=new THREE.Scene();s.add(quad);const a=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.render(s,cam);renderer.setRenderTarget(a);quad.material.dispose();c.dispose();l.dispose();return rt }
export function envFrom(renderer,rt){const p=new THREE.PMREMGenerator(renderer),e=p.fromEquirectangular(rt.texture);p.dispose();return e}
