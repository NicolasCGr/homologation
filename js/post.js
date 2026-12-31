// The last step before the screen: exposure, tone, a light grade, sharpening and a trace of grain so skies never band.
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
export const GRADE={sat:1,con:0,lift:0,vig:0,sharp:0,film:0,tint:[1,1,1]};
export class FinalPass extends Pass{
  constructor(){ super();this.g={...GRADE};this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:null},e:{value:1},px:{value:new THREE.Vector2()},sat:{value:1},con:{value:0},lift:{value:0},vig:{value:0},sh:{value:0},film:{value:0},tint:{value:new THREE.Vector3(1,1,1)},f:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D t;uniform float e,sat,con,lift,vig,sh,f,film;uniform vec2 px;uniform vec3 tint;
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
// the way film handles light: colours fade toward white as they get brighter, and dark tones keep their contrast (AgX curve)
vec3 agx(vec3 c){c=mat3(.842479,.0423282,.0423757,.0784336,.8784686,.0784336,.0792237,.0791661,.879143)*c;c=clamp((log2(max(c,vec3(1e-7)))+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;c=pow(max(c,vec3(0.)),vec3(1.+.55*film));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(1.+.38*film)*(c-l);
return mat3(1.196879,-.0528969,-.0529716,-.0980209,1.151903,-.0980435,-.0990297,-.0989612,1.151074)*c;}
vec3 tone(vec3 c){c=max(c,vec3(0.))*e*tint;float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,sat));if(film>0.)return clamp(agx(c*1.7),0.,1.);c=neutral(c);c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(vec3(.0031308),c));}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+f)*43758.5453);}
void main(){vec3 c=tone(texture2D(t,v).rgb);
if(sh>0.){vec3 a=tone(texture2D(t,v+vec2(px.x,0.)).rgb),b=tone(texture2D(t,v-vec2(px.x,0.)).rgb),d=tone(texture2D(t,v+vec2(0.,px.y)).rgb),g=tone(texture2D(t,v-vec2(0.,px.y)).rgb);vec3 lo=min(c,min(min(a,b),min(d,g))),hi=max(c,max(max(a,b),max(d,g)));c=clamp(c+(c*4.-a-b-d-g)*sh,lo-.02,hi+.02);}
c=mix(c,c*c*(3.-2.*c),con);c=c+lift*(1.-c)*(1.-c)*c*4.;vec2 q=v-.5;c*=1.-vig*dot(q,q)*2.;c+=(h(gl_FragCoord.xy)-.5)*(1.6/255.);gl_FragColor=vec4(c,1.);}`});this.q=new FullScreenQuad(this.m) }
  setSize(w,h){this.m.uniforms.px.value.set(1/w,1/h)}
  render(r,write,read){ const u=this.m.uniforms,g=this.g;u.t.value=read.texture;u.e.value=r.toneMappingExposure;u.sat.value=g.sat;u.con.value=g.con;u.lift.value=g.lift;u.vig.value=g.vig;u.sh.value=g.sharp;u.film.value=g.film;u.tint.value.set(...g.tint);u.f.value=(u.f.value+.37)%10;r.setRenderTarget(this.renderToScreen?null:write);if(this.clear)r.clear();this.q.render(r) }
  dispose(){this.m.dispose();this.q.dispose()}
}
// Motion blur: every point of the world is smeared along the way it moved on the screen since the last picture. Cars that drive along with you stay sharp.
const M4=()=>new THREE.Matrix4();
// puts the blurred world back into the picture that has depth and smooth edges, so that the cockpit can be drawn on top of it
export class BackPass extends Pass{
  constructor(){ super();this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:null}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}'});this.q=new FullScreenQuad(this.m) }
  render(r,write,read){ this.m.uniforms.t.value=read.texture;r.setRenderTarget(write);this.q.render(r) }
  dispose(){this.m.dispose();this.q.dispose()}
}
export class BlurPass extends Pass{
  constructor(){ super();this.k=.5;this.pv=M4();this.p0=new THREE.Vector3(1e9,0,0);this.m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:null},z:{value:null},I:{value:M4()},P:{value:M4()},B:{value:[M4(),M4(),M4(),M4()]},n:{value:0},k:{value:0},as:{value:1.7}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D t;uniform highp sampler2D z;uniform highp mat4 I,P,B[4];uniform int n;uniform float k,as;
vec3 wp(vec2 u,float d){highp vec4 p=I*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
bool in_(vec3 p,mat4 b){vec3 q=abs((b*vec4(p,1.)).xyz);return max(q.x,max(q.y,q.z))<1.;}
void main(){vec4 c=texture2D(t,v);gl_FragColor=c;if(k<=0.)return;float d=texture2D(z,v).r;highp vec3 p=wp(v,d);for(int i=0;i<4;i++){if(i>=n)break;if(in_(p,B[i]))return;}
highp vec4 q=P*vec4(p,1.);if(q.w<=0.)return;vec2 m=(v-(q.xy/q.w*.5+.5))*k;float l=length(m*vec2(as,1.));if(l<.0006)return;m*=min(1.,.05/l);
float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;vec3 s=c.rgb;float w=1.;for(int i=0;i<9;i++){vec2 u=v+m*((float(i)+.5+j)/9.-.5);if(n>0&&in_(wp(u,texture2D(z,u).r),B[0]))continue;s+=min(texture2D(t,u).rgb,vec3(30.));w+=1.;}gl_FragColor=vec4(s/w,c.a);}`});this.q=new FullScreenQuad(this.m) }
  // cars: {matrix, half width, height, half length}; the first one is your own. dt: seconds since the last picture
  aim(cam,cars,dt,ex){ const u=this.m.uniforms,A=M4();cam.updateMatrixWorld();const vp=M4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),jump=this.p0.distanceTo(cam.position)>Math.max(4,dt*160);u.P.value.copy(this.pv);u.I.value.copy(vp).invert();this.pv.copy(vp);this.p0.copy(cam.position);u.k.value=jump||dt<=0?0:Math.min(1.6,ex/60/dt);u.n.value=Math.min(4,cars.length);u.as.value=cam.aspect;cars.slice(0,4).forEach((c,i)=>u.B.value[i].makeScale(1/c.w,2/(c.h-.06),1/c.l).multiply(A.makeTranslation(0,-c.h/2-.03,0)).multiply(c.m.clone().invert())) }
  render(r,write,read){ const u=this.m.uniforms;u.t.value=read.texture;u.z.value=read.depthTexture;r.setRenderTarget(write);this.q.render(r) }
  dispose(){this.m.dispose();this.q.dispose()}
}
