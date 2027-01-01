// The ground: terrain shape, layered earth, and the road surface itself.
import * as THREE from 'three';
import {air,MIRROR} from './air.js';
import {surface} from './track.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
export const fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s/t};
// ground pictures: tile size in metres, roughness, how strong its bumps are
const LAY={grass:[2.2,1,1.1],gravel:[2,.96,1],dirt:[3,1,1.3],sand:[3,1,1.4],needles:[2.6,1,1],rock:[5.5,.92,1.3],moss:[5,.94,1.2],redrock:[6,.95,1.4],field:[17,1,1],snow:[4.5,.70,1.1],concrete:[3.4,.88,.8],asphalt:[1.5,.90,1],ice:[5,.16,.35],salt:[6,.82,1.1],leaves:[2.6,.95,1],planks:[3.2,.86,1.2],petals:[2.2,.92,1],cobble:[1.8,.84,1.2],roof:[1.8,.85,1],wall:[2.4,.95,1]};
export const layFiles=n=>[['ground/'+n+'.jpg'],['ground/'+n+'-n.jpg',{data:1}]];
// ---------------- shape ----------------
export function terrain(T,K,D){ const N=T.N,W=T.wrap,hw=T.hw,M=K.city?320:820,[a0,a1,b0,b1]=T.box,x0=a0-M,x1=a1+M,z0=b0-M,z1=b1+M;
  // the land follows the road only where the road lies on it: not under bridges, over tunnels or along the way back that a stage does not have
  const BR=T.BR,part=D.open||BR&&BR.some(v=>v),OFF=part?new Uint8Array(N):null;if(part){for(let i=0;i<N;i++)OFF[i]=!T.vis(i)||BR[i]===1||BR[i]===2&&BR[W(i-3)]===2&&BR[W(i+3)]===2?1:0}
  const CS=14,nx=Math.ceil((x1-x0)/CS)+2,nz=Math.ceil((z1-z0)/CS)+2;
  const finder=O=>{const slow=(x,z)=>{let b=1e12,bi=0;for(let i=0;i<N;i+=O?3:5){if(O&&O[i])continue;const dx=x-T.X[i],dz=z-T.Z[i],d=dx*dx+dz*dz;if(d<b){b=d;bi=i}}return bi};
  const gi=new Int32Array(nx*nz).fill(-1),d2=(x,z,i)=>{if(O&&O[i])return 1e18;const a=x-T.X[i],b=z-T.Z[i];return a*a+b*b};
  const walk=(x,z,i)=>{let b=d2(x,z,i);for(let s=4;s>=1;s>>=1)for(let g=0;g<200;g++){const p=W(i+s),q=W(i-s),dp=d2(x,z,p),dq=d2(x,z,q);if(dp<b&&dp<=dq){b=dp;i=p}else if(dq<b){b=dq;i=q}else break}return[b,i]};
  const nearest=(x,z)=>{const u=clamp((x-x0)/CS,0,nx-1.001),v=clamp((z-z0)/CS,0,nz-1.001),i0=u|0,j0=v|0;let best=[1e12,0],last=-1;for(let e=0;e<4;e++){const i=i0+(e&1),j=j0+(e>>1),k=j*nx+i;let g=gi[k];if(g<0)g=gi[k]=slow(x0+i*CS,z0+j*CS);if(Math.abs(g-last)<3)continue;last=g;const r=walk(x,z,g);if(r[0]<best[0])best=r}return[Math.sqrt(best[0]),best[1]]};return nearest};
  // near: the road on the ground, for the shape of the land. nearest: any road, for everything that must keep off it
  const near=finder(OFF),HID=D.open?OFF&&OFF.map((v,i)=>T.vis(i)?0:1):null,nearest=part?finder(HID):near,none=OFF&&OFF.every(v=>v);
  const SA=K.seaA||[-34,-120],SW=K.seaW||[2,34],SY=K.seaY??-4.2,LK=D.lake,seaSide=z=>K.sea?ss(SA[0],SA[1],z):0;
  // height of the land between different parts of the road: every part counts, the near ones most, so there are no steps halfway
  const BG=new Float32Array(nx*nz).fill(NaN),smp=[];for(let i=0;i<N;i+=Math.max(3,Math.round(13/T.ds)))if(!OFF||!OFF[i])smp.push(i);
  const node=(i,j)=>{const k=j*nx+i;let v=BG[k];if(v===v)return v;const x=x0+i*CS,z=z0+j*CS;let a=0,b=0;for(const q of smp){const dx=x-T.X[q],dz=z-T.Z[q],e=dx*dx+dz*dz+16,w=1/(e*e);a+=w*T.Y[q];b+=w}return BG[k]=a/b},land=(x,z)=>{const u=clamp((x-x0)/CS,0,nx-1.001),v=clamp((z-z0)/CS,0,nz-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return lerp(lerp(node(i,j),node(i+1,j),f),lerp(node(i,j+1),node(i+1,j+1),f),g)};
  // valleys under bridges and the beds of streams that cross the road: along the road s, across it q
  const CUT=[];if(part||D.zones){const M=D.open?T.fin:N,cut=(a,e,dep,ford)=>{const i=W(Math.round((a+e)/2*M));CUT.push({x:T.X[i],z:T.Z[i],tx:T.TX[i],tz:T.TZ[i],hl:(e-a)*M*T.ds/2,dep,ford,y:ford?Math.min(T.Y[W(Math.round(a*M)-4)],T.Y[W(Math.round(e*M)+4)])-.20:T.Y[i]-dep*.62})};for(const[a,e,dep]of D.decks||[])if(dep)cut(a,e,dep,0);for(const[a,e,k]of D.zones||[])if(k==='water')cut(a,e,1.5,1)}
  const carve=(x,z,d,wall)=>{let y=0;for(const c of CUT){const dx=x-c.x,dz=z-c.z,q=dx*c.tz-dz*c.tx,w=(fbm(q*.02+c.x,3,2)-.5)*c.hl*1.1*ss(8,50,Math.abs(q)),s=Math.abs(dx*c.tx+dz*c.tz+w);if(s>c.hl*1.5||Math.abs(q)>190)continue;y=Math.max(y,c.dep*ss(c.hl*1.35,c.hl*.5,s)*ss(190,110,Math.abs(q))*(c.ford?ss(wall-1,wall+6,d):1))}return y};
  // the hill a tunnel goes through is never lower than its roof
  const BO=[];if(BR)for(let i=0;i<N;i++)if(BR[i]===2){let e=0;while(e<7&&BR[W(i-e)]===2&&BR[W(i+e)]===2)e++;const o=[T.X[i],T.Z[i],T.Y[i],ss(2,7,e),i,e];if(BR[W(i-1)]!==2)o.splice(5,9,T.TX[i],T.TZ[i]);else if(BR[W(i+1)]!==2)o.splice(5,9,-T.TX[i],-T.TZ[i]);else o.length=5;BO.push(o)}
  const hill=(x,z,y)=>{let b=900,q=null;for(const o of BO){const e=(x-o[0])**2+(z-o[1])**2;if(e<b){b=e;q=o}}if(!q)return y;const e=Math.sqrt(b);return Math.max(y,lerp(y,q[2]+8.6+(fbm(x*.09,z*.09,3)-.5)*3,ss(29,hw+5,e)*q[3]))};
  // where land would cut through a tunnel it is taken away, and what stands above the roof stays and hangs over it. P: points, ix: triangles, C: one more value for each point
  const inBore=(x,z,rad,lo,hi)=>{let b=1e9,q=null;for(const o of BO){const dx=x-o[0],dz=z-o[1],e=dx*dx+dz*dz;if(e>=b||e>=rad*rad)continue;if(hi<o[2]-1.2||lo>o[2]+7.6)continue;if(o[5]){const f=dx*o[5]+dz*o[6];if(f<-5||f<-.5&&hi<o[2]+2.6)continue}b=e;q=o}return q};
  const pierce=BO.length?(P,ix,C=[])=>{const out=[],TP=[[1/3,1/3,1/3,4.2],[1,0,0,2.2],[0,1,0,2.2],[0,0,1,2.2],[.5,.5,0,3],[0,.5,.5,3],[.5,0,.5,3]];for(let t=0;t<ix.length;t+=3){const a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,lo=Math.min(P[a+1],P[b+1],P[c+1]),hi=Math.max(P[a+1],P[b+1],P[c+1]);let q=null;for(const[u,v,w,e]of TP)if(!q)q=inBore(P[a]*u+P[b]*v+P[c]*w,P[a+2]*u+P[b+2]*v+P[c+2]*w,hw+e,lo,hi);if(!q){out.push(ix[t],ix[t+1],ix[t+2]);continue}const top=q[2]+8.3;if(hi<top+.6)continue;for(const k of[a,b,c]){if(P[k+1]>=top){out.push(k/3);continue}const n=P.length/3;P.push(P[k],top,P[k+2]);for(const[A,w]of C)for(let e=0;e<w;e++)A.push(A[k/3*w+e]);out.push(n)}}return out}:null;
  const raw=(x,z,d)=>{ let h=(fbm(x*.0042+(D.sd??D.n)*9,z*.0042,4)-.42)*K.amp*2.2+(fbm(x*.02,z*.02,3)-.5)*K.amp*.16; h+=Math.max(0,d-(K.riseD??40))*K.rise*(.35+1.1*fbm(x*.003+4,z*.003+(D.sd??D.n),3));
    if(K.terrace){const q=Math.max(0,d-34)*.42+fbm(x*.012,z*.012,3)*10,st=11;h=h*.35+(Math.floor(q/st)+ss(.72,1,q/st-Math.floor(q/st)))*st*ss(20,60,d)}
    if(K.mesas){const m=fbm(x*.0032+20,z*.0032+3,3)+(fbm(x*.021,z*.021+7,3)-.5)*.050,g=ss(60,150,d);h+=(ss(.555,.572,m)*30+ss(.572,.600,m)*9+ss(.600,.614,m)*27+ss(.650,.664,m)*22+(fbm(x*.05,z*.05,2)-.5)*5*ss(.55,.6,m))*g}
    // sand dunes: long ridges with a soft side and a steep one
    if(K.dunes){const u=x*.0105+z*.0042+fbm(x*.006,z*.006,2)*1.6,f=u-Math.floor(u),r=f<.74?f/.74:(1-f)/.26;h+=r*r*(3-2*r)*K.dunes*(.45+.9*fbm(x*.004+8,z*.004,2))*ss(10,70,d)}
    return h };
  const H=none?()=>K.flat||0:(x,z)=>{ const[d,i]=near(x,z);const wall=Math.max(T.WL[i],T.WR[i]),h=raw(x,z,d),g0=K.city?T.Y[i]:lerp(T.Y[i],land(x,z),ss(wall+3,wall+15,d)),base=K.bench?lerp(g0,(Math.floor(g0/K.bench)+ss(.55,1,g0/K.bench-Math.floor(g0/K.bench)))*K.bench,ss(wall+8,wall+18,d)):g0;let y=lerp(base-.35,base*.75+h,ss(wall+5,wall+(K.city?20:95),d));if(d<wall+5)y=base-.35-ss(wall+5,wall-2,d)*2.2-Math.abs(Math.tan(T.BK[i]))*hw*ss(wall+5,wall,d);else if(!K.city&&!K.step)y+=(fbm(x*.13,z*.13,3)-.5)*.9*ss(wall+6,wall+16,d);if(CUT.length)y-=carve(x,z,d,wall);if(K.sink)y-=K.sink[0]*ss(wall+K.sink[1],wall+K.sink[2],d);if(K.gutter)y+=K.gutter*ss(wall+.5,wall+9,d);if(K.knoll){const[a,b,r_,h_]=K.knoll;y+=h_*ss(r_,r_*.45,Math.hypot(x-a,z-b))*ss(wall+3,wall+16,d)}if(BO.length)y=hill(x,z,y);if(K.step){const st=K.step,f=y/st,q=Math.floor(f);y=lerp(y,(q+ss(.80,1,f-q))*st+.5,ss(wall+2,wall+7,d))}
    const s=seaSide(z);if(s>0)y=lerp(y,SY-9.8,s*ss(wall+SW[0],wall+SW[1],d));
    // cliffs on both sides of a canyon road, in steps like the layers of the rock
    if(K.canyon){const n=fbm(x*.011+3,z*.011+(D.sd||0),3),o=wall+3.5+20*ss(.40,.74,fbm(x*.0062+9,z*.0062,2)),u=d-o+(fbm(x*.07,z*.07,3)-.5)*7;if(u>0)y+=(ss(0,7,u)*.42+ss(9,14,u)*.26+ss(22,30,u)*.18+ss(44,56,u)*.14)*(24+34*n)*(1-.25*ss(130,420,d))+(fbm(x*.045,z*.045,3)-.5)*3.2*ss(2,14,u)}
    // a lake inside the track
    if(LK){const e=Math.hypot((x-LK[0])/LK[2],(z-LK[1])/LK[3])+(fbm(x*.011+1,z*.011+7,3)-.5)*.42;if(e<1.7){const f=ss(1.62,1.04,e)*ss(wall+6,wall+26,d);y=lerp(y,LK[4]+.75*ss(1.0,1.3,e)+.5*ss(1.2,1.6,e)-ss(1.03,.70,e)*4.4,f)}}
    return y };
  return{H,nearest,pierce,CUT,box:[x0,x1,z0,z1]} }
/** Terrain in square pieces: small squares by the road, larger ones far away, each with a skirt so no gaps show. */
export function terrainMesh(L,T,K,q){ const[x0,x1,z0,z1]=L.box,B=K.city?64:56,R=5,out=[],nx=Math.ceil((x1-x0)/B),nz=Math.ceil((z1-z0)/B),H=L.H;
  for(let J=0;J<nz;J+=R)for(let I=0;I<nx;I+=R){ const P=[],Nn=[],ix=[];
    for(let j=J;j<Math.min(nz,J+R);j++)for(let i=I;i<Math.min(nx,I+R);i++){ const ox=x0+i*B,oz=z0+j*B,d=L.nearest(ox+B/2,oz+B/2)[0]-B*.7,cl=K.step?3:K.mesas||K.terrace||K.canyon||K.bench?2:1,n=K.city?2:d<34?(q>1?14:10):d<110?(q>1?8:6)*(cl>1?1.5:1):d<300?4*cl:d<620?2*cl:2,g=B/n,b=P.length/3,h=new Float32Array((n+3)*(n+3));
      for(let v=-1;v<=n+1;v++)for(let u=-1;u<=n+1;u++)h[(v+1)*(n+3)+u+1]=H(ox+u*g,oz+v*g);const at=(u,v)=>h[(v+1)*(n+3)+u+1];
      for(let v=0;v<=n;v++)for(let u=0;u<=n;u++){P.push(ox+u*g,at(u,v),oz+v*g);const a=at(u-1,v)-at(u+1,v),c=at(u,v-1)-at(u,v+1),l=Math.hypot(a,2*g,c);Nn.push(a/l,2*g/l,c/l)}
      for(let v=0;v<n;v++)for(let u=0;u<n;u++){const a=b+v*(n+1)+u,c=a+n+1;ix.push(a,c,a+1,c,c+1,a+1)}
      const edge=[];for(let u=0;u<=n;u++)edge.push(u);for(let v=1;v<=n;v++)edge.push(v*(n+1)+n);for(let u=n-1;u>=0;u--)edge.push(n*(n+1)+u);for(let v=n-1;v>=0;v--)edge.push(v*(n+1));const s=P.length/3;for(const e of edge){const k=(b+e)*3;P.push(P[k],P[k+1]-3-g*.35,P[k+2]);Nn.push(Nn[k],Nn[k+1],Nn[k+2])}for(let e=0;e<edge.length-1;e++){const a=b+edge[e],c=b+edge[e+1];ix.push(a,c,s+e,c,s+e+1,s+e)} }
    const iy=L.pierce?L.pierce(P,ix,[[Nn,3]]):ix,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('aE',new THREE.Float32BufferAttribute(new Float32Array(P.length/3).fill(99),1));g.setIndex(iy);out.push(g) }
  return out }
// ---------------- earth ----------------
const VN='varying vec3 vWN;varying float vE;attribute float aE;\n';
const EARTH=`
varying vec3 vWN;varying float vE;uniform sampler2D uCa,uNa,uCb,uNb,uCs,uNs,uCr,uNr;uniform vec4 uLs,uRs,uNk;uniform vec3 uTa,uTb,uTc,uTs,uTr,uSl,uShore;uniform float uMixB,uSw,uDamp,uMow,uStr;uniform vec2 uSno,uPad;
#define vE2 vE
void lay(sampler2D C,sampler2D N,vec2 P,float L,float f,out vec3 c,out vec3 n){vec2 u=P/L;c=texture2D(C,u).rgb;
#ifdef LITE
n=vec3(.5,.5,dot(c,vec3(1.2)));
#else
n=texture2D(N,u).xyz;c=mix(c,mix(c,texture2D(C,mat2(.82,.57,-.57,.82)*u*.21).rgb,.62),f);
#endif
}
`;
const EMAP=`
vec3 wN;float gR,gA;{vec2 P=vWP.xz;float D=distance(vWP,cameraPosition),f=smoothstep(9.,70.,D);vec3 gN=normalize(vWN);
vec3 m1=texture2D(uM1,P/113.).rgb,m2=texture2D(uM1,P.yx/27.3+.37).rgb;float m3=texture2D(uM1,P/640.+.11).r;
vec3 ca,na,cb,nb,cs=vec3(0.),ns=vec3(.5,.5,0.);lay(uCa,uNa,P,uLs.x,f,ca,na);lay(uCb,uNb,P,uLs.y,f,cb,nb);
#ifdef SHOULDER
lay(uCs,uNs,P,uLs.z,f,cs,ns);
#endif

ca*=mix(uTa,uTb,smoothstep(.32,.68,m1.r*.6+m3*.4))*(.70+.60*m2.g);cb*=uTc*(.78+.44*m2.r);cs*=uTs*(.80+.40*m2.r);
float b=clamp((m1.g*.55+m2.r*.45-uMixB)*5.+.5,0.,1.);b=max(b,smoothstep(uShore.y,uShore.x,vWP.y+(m2.g-.5)*1.6)*uShore.z);b=clamp((b*2.-1.)*1.5+(nb.z-na.z)*.9+.5,0.,1.);

#ifdef SHOULDER
float e=clamp((uSw-vE+(m2.g-.5)*1.7+(m1.g-.5)*1.1)*1.6+.5,0.,1.);e=clamp((e*2.-1.)*1.5+(ns.z-na.z)*.9+.5,0.,1.);
#else
const float e=0.;
#endif

vec3 c=mix(mix(ca,cb,b),cs,e);vec3 n=mix(mix(na,nb,b),ns,e);gR=mix(mix(uRs.x,uRs.y,b),uRs.z,e);float k=mix(mix(uNk.x,uNk.y,b),uNk.z,e)*mix(1.,.30,f);
c*=1.+uMow*(1.-b)*(1.-e)*(step(.5,fract(vE*.22))-.5)*smoothstep(60.,20.,vE);
wN=normalize(gN+vec3((n.x*2.-1.)*k,0.,(n.y*2.-1.)*k));gA=mix(.72,1.,n.z);
float r=smoothstep(uSl.x,uSl.y,1.-gN.y+(m2.g-.5)*uSl.z);
vec3 X=dFdx(vWP),Y=dFdy(vWP);if(r>.004){bool ax=abs(gN.x)>abs(gN.z);vec2 u=ax?vWP.zy:vWP.xy,gx=ax?X.zy:X.xy,gy=ax?Y.zy:Y.xy;float L=uLs.w;vec3 cr=textureGrad(uCr,u/L*.62,gx/L*.62,gy/L*.62).rgb*uTr*(.62+.5*m2.r+.26*m1.b),nr=textureGrad(uNr,u/L*.62,gx/L*.62,gy/L*.62).xyz*2.-1.;if(uStr>0.){float y=vWP.y+(m2.g-.5)*2.2+(m1.r-.5)*3.,s1=texture2D(uM1,vec2(y*.021,.37)).r,s2=texture2D(uM1,vec2(y*.083,.61)).g;float b1=smoothstep(.42,.60,s1),b2=smoothstep(.46,.56,s2);cr*=mix(vec3(1.),mix(vec3(.66,.58,.56),vec3(1.32,1.34,1.36),b1)*mix(.76,1.18,b2),uStr);}c=mix(c,cr,r);vec3 rn=ax?vec3(0.,nr.y,nr.x):vec3(nr.x,nr.y,0.);wN=normalize(mix(wN,gN+rn*uNk.w,r));gR=mix(gR,uRs.w,r);}
#ifdef SNOWL
{float sn=smoothstep(uSno.x,uSno.x+uSno.y,vWP.y+(m2.g-.5)*26.+(m1.r-.5)*40.)*smoothstep(.52,.74,gN.y+(m2.r-.5)*.25);c=mix(c,vec3(.80,.84,.91)*(.84+.24*m2.g),sn);gR=mix(gR,.74,sn);wN=normalize(mix(wN,gN+vec3((n.x-.5)*.5,0.,(n.y-.5)*.5),sn));}
#endif
#ifdef PADDY
{float fl=smoothstep(.985,.997,gN.y)*smoothstep(uPad.x,uPad.x+3.,vE2);if(fl>0.){vec2 w1=texture2D(uM1,P/3.1+vec2(.012,.02)*uT).rg-.5,w2=texture2D(uM1,P.yx/1.3-vec2(.02,.013)*uT).rg-.5;float row=smoothstep(.16,.05,abs(fract(P.x/.42)-.5))*smoothstep(.22,.10,abs(fract(P.y/.30)-.5)),gr=smoothstep(.42,.60,m1.r*.6+m3*.5);vec3 wa=mix(vec3(.030,.034,.022),vec3(.052,.048,.030),m2.r);wa=mix(wa,mix(vec3(.15,.33,.035),vec3(.30,.50,.06),m2.g),row*(.25+.75*gr)*smoothstep(90.,25.,D)+gr*.55*smoothstep(25.,90.,D));c=mix(c,wa,fl);gR=mix(gR,mix(.05,.55,row*gr),fl);wN=normalize(mix(wN,vec3((w1.x+w2.x)*.05,1.,(w1.y+w2.y)*.05),fl));}}
#endif
c*=mix(1.,.62,uDamp);gR=mix(gR,.62,uDamp);diffuseColor.rgb=c;}
`;
const NRM='normal=normalize((viewMatrix*vec4(wN,0.)).xyz);\n';
export function earthMat(U,tx,g,side=true,lite=false){ const v=a=>new THREE.Vector3(...a),t=k=>tx[g[k]],L=k=>LAY[g[k]],u={uLs:{value:new THREE.Vector4(L('A')[0],L('B')[0],L('S')[0],L('R')[0])},uRs:{value:new THREE.Vector4(L('A')[1],L('B')[1],L('S')[1],L('R')[1])},uNk:{value:new THREE.Vector4(L('A')[2],L('B')[2],L('S')[2],L('R')[2])},uTa:{value:v(g.a1||[1,1,1])},uTb:{value:v(g.a2||g.a1||[1,1,1])},uTc:{value:v(g.b||[1,1,1])},uTs:{value:v(g.s||[1,1,1])},uTr:{value:v(g.r||[1,1,1])},uSl:{value:v(g.slope||[.16,.34,.22])},uShore:{value:v(g.shore||[-9,-8,0])},uMixB:{value:g.mix??.62},uSw:{value:g.sw??.8},uDamp:{value:g.damp||0},uMow:{value:g.mow||0},uStr:{value:g.strata||0},uSno:{value:new THREE.Vector2(...(g.snow||[0,1]))},uPad:{value:new THREE.Vector2(...(g.paddy||[0,0]))}};
  for(const[k,n]of[['A','a'],['B','b'],['S','s'],['R','r']]){u['uC'+n]={value:t(k)[0]};u['uN'+n]={value:t(k)[1]}}
  const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1,metalness:0});if(side)m.defines={...m.defines,SHOULDER:''};if(lite)m.defines={...m.defines,LITE:''};if(g.snow)m.defines={...m.defines,SNOWL:''};if(g.paddy&&!side)m.defines={...m.defines,PADDY:''};m.userData.stay=1;return air(U,m,{key:'earth'+(side?1:0)+(lite?'l':'')+(g.snow?'s':'')+(g.paddy&&!side?'p':''),uniforms:u,vpars:VN,vert:'vWN=normalize(mat3(modelMatrix)*objectNormal);vE=aE;\n',pars:EARTH,map:EMAP,rough:'float roughnessFactor=gR;\n',normal:NRM,ao:'gA'}) }
// ---------------- road ----------------
const ROAD=`
varying vec3 vWN;varying vec4 vR;uniform sampler2D uCa,uNa,uCb,uNb;uniform vec4 uL;uniform vec3 uTn,uDust,uPc;uniform float uHw,uWear,uCl,uWet,uSnow,uPatch,uLn,uLanes;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bar(float x,float w,float a){return clamp((w-abs(x))/a+.5,0.,1.)*min(1.,2.*w/a);}
`;
const RHEAD=`
vec3 wN;float gR=1.,gA=1.;{float d=vR.x,s=vR.y,ed=uHw-abs(d),D=distance(vWP,cameraPosition),f=smoothstep(7.,55.,D);vec2 q=vec2(d,s);vec3 gN=normalize(vWN);
vec3 m1=texture2D(uM1,q/31.).rgb,m2=texture2D(uM1,q.yx/11.3+.21).rgb,k2=texture2D(uM2,vec2(d/7.3,s/61.)).rgb,k3=texture2D(uM2,q/9.7).rgb;float m3=texture2D(uM1,vec2(d/90.+.3,s/170.)).r;float x=d-vR.z,aw=max(fwidth(d)*1.2,.002),as=max(fwidth(s)*1.2,.002);
vec3 c=texture2D(uCa,q/uL.x).rgb,n=texture2D(uNa,q/uL.x).xyz;c=mix(c,mix(c,texture2D(uCa,mat2(.8,.6,-.6,.8)*q/uL.x*.27).rgb,.55),f);c*=uTn;float nk=uL.y;vec2 tilt=vec2(0.);
`;
const RTAIL=`
{vec3 X=dFdx(vWP),Y=dFdy(vWP);vec2 a=dFdx(q),b=dFdy(q);vec3 yp=cross(Y,gN),xp=cross(gN,X),T=yp*a.x+xp*b.x,B=yp*a.y+xp*b.y;float dt=max(dot(T,T),dot(B,B)),sc=dt>0.?inversesqrt(dt):0.;vec2 e=(n.xy*2.-1.)*nk*mix(1.,.30,f)+tilt;wN=normalize(gN+T*sc*e.x+B*sc*e.y);}
diffuseColor.rgb=c;}
`;
const RKIND={ asphalt:`
gR=.90;float lw=uHw*2./uLanes,li=floor((d+uHw)/lw),lf=fract((d+uHw)/lw);{float se=floor(s/83.+li*.37);c*=.86+.26*h2(vec2(li,se));}
c*=.80+.40*mix(m1.r,m3,.4);c*=.92+.16*m2.g;
float wt=exp(-pow((abs(lf-.5)*lw-.78)/.36,2.));c*=1.+.07*wt*uWear;
{float jd=(.5-abs(lf-.5))*lw+(m2.g-.5)*.03;float j=(1.-smoothstep(.008,.022+aw,jd))*step(aw*.0,1.)*step(.3,ed);c*=1.-.42*j*uWear;}
{vec2 cp=vec2(li,floor(s/19.));float h=h2(cp+7.);if(h<uPatch){vec2 p=vec2(lf-.5,fract(s/19.)-.32-.36*h2(cp+3.)),hs=vec2(.26+.24*h2(cp+1.),.05+.13*h2(cp+2.));vec2 dd=(abs(p)-hs)*vec2(lw,19.);float sd=max(dd.x,dd.y)+(m2.g-.5)*.02,ins=clamp(.5-sd/(aw+as)*1.,0.,1.);c=mix(c,c*mix(vec3(.60,.60,.62),vec3(1.16,1.14,1.10),step(.62,h2(cp+5.))),ins);float tr=1.-smoothstep(.02,.05+aw+as,abs(sd));c=mix(c,vec3(.022),tr*.75);gR-=.25*tr;}}
{float ck=max(texture2D(uM1,q/8.3+.5).b,texture2D(uM1,q/5.1+.2).b*.7)*smoothstep(.44,.62,m3*.5+m1.g*.5)*uWear;c*=1.-.78*ck;}
c*=1.-.38*k3.g*smoothstep(.45,.75,m1.g);
float rb=(exp(-pow((abs(x)-.76)/.34,2.))*.85+exp(-x*x/3.4)*.45)*vR.w*(.30+1.*k2.r);rb=clamp(rb,0.,1.);c*=mix(vec3(1.),vec3(.40,.395,.39),rb);gR-=.20*rb;
{float du=smoothstep(.75,-.05,ed+(m2.g-.5)*1.1);c=mix(c,uDust*(.7+.6*m2.r),du*.8);}
{float p=bar(ed-.30,.075,aw);float cl=0.;if(uCl>.5&&uCl<1.5)cl=bar(d,.065,aw)*clamp((1.6-abs(fract(s/9.)*9.-4.5))/as+.5,0.,1.);else if(uCl>1.5)cl=max(bar(d-.13,.055,aw),bar(d+.13,.055,aw));float w=smoothstep(uLn-.12,uLn+.16,m2.g*.55+k3.b*.45);w*=1.-.6*rb;p*=w;cl*=w;float sh=dot(c,vec3(3.));c=mix(c,vec3(.70,.70,.67)*(.55+.45*clamp(sh+.35,0.,1.3)),p*.94);c=mix(c,uPc*(.55+.45*clamp(sh+.35,0.,1.3)),cl*.94);gR=mix(gR,.62,max(p,cl));nk*=1.-.45*max(p,cl);}
if(uSnow>0.){float sw=smoothstep(1.9,.1,ed+(m2.g-.5)*2.6)+smoothstep(.50,.78,m1.g*.45+k2.r*.55)*.8*(1.-.85*exp(-pow((abs(x)-.78)/.42,2.)));sw=clamp(sw*uSnow,0.,1.);c=mix(c,vec3(.66,.70,.76)*(.86+.28*m2.r),sw);gR=mix(gR,.78,sw);nk=mix(nk,.35,sw);}
if(uWet>0.){float pu=smoothstep(.54,.60,m1.r*.42+m3*.28+m2.g*.30)*uWet;c*=mix(1.,.50,uWet);gR=mix(gR,.38,uWet);gR=mix(gR,.035,pu);nk*=mix(1.,.06,pu)*mix(1.,.6,uWet);c*=1.-.35*pu;}
`,gravel:`
gR=1.;{vec3 g=texture2D(uCb,q/uL.z).rgb,gn=texture2D(uNb,q/uL.z).xyz;g=mix(g,mix(g,texture2D(uCb,mat2(.8,.6,-.6,.8)*q/uL.z*.27).rgb,.55),f)*uPc;
float r1=exp(-pow((abs(x)-.80)/.34,2.)),lx=d+vR.z*.25-uHw*.18,r2=exp(-pow((abs(lx)-.80)/.30,2.))*.7,rt=max(r1,r2);float lo=clamp(.62-rt*1.15+(m2.g-.5)*1.5+(m1.g-.5)*.9+smoothstep(1.8,.2,ed)*.5,0.,1.);lo=clamp((lo*2.-1.)*1.3+(gn.z-n.z)*.9+.5,0.,1.);
c*=.78+.44*mix(m1.r,m3,.4);c*=1.-.24*rt*(.5+k2.r);c=mix(c,g*(.8+.4*m2.r),lo);n=mix(n,gn,lo);float sg=sign(x)*sign(abs(x)-.80);tilt.x=-sg*r1*abs(abs(x)-.80)/.34*.16;tilt+=(vec2(m1.g,m2.r)-.5)*.10;gA=mix(.75,1.,n.z);if(uWet>0.){float pu=smoothstep(.50,.60,m1.r*.42+m3*.28+m2.g*.30+rt*.10)*uWet;c*=mix(1.,.55,uWet);gR=mix(gR,.42,uWet*.8);gR=mix(gR,.045,pu);n=mix(n,vec3(.5,.5,1.),pu);tilt*=1.-pu;c*=1.-.45*pu;}}
`,ice:`
gR=.12+.10*m2.g;c*=.75+.5*m1.r;{float sc=smoothstep(.45,.85,k2.r)*(.35+.65*exp(-x*x/5.));c=mix(c,vec3(.62,.70,.76),sc*.45);gR+=sc*.32;}
{vec3 g=texture2D(uCb,q/uL.z).rgb,gn=texture2D(uNb,q/uL.z).xyz;float sn=smoothstep(1.7,.0,ed+(m2.g-.5)*2.6)+smoothstep(.56,.74,m1.g*.6+m3*.4)*(1.-.9*exp(-x*x/5.));sn=clamp(sn,0.,1.);c=mix(c,g*vec3(.95,.97,1.),sn);gR=mix(gR,.72,sn);n=mix(n,gn,sn);nk=mix(nk,.7,sn);}
`};
/** what kinds of road look like, for tracks that have several. Everything can be overruled by the place */
export const PAVE={gravel:{kind:'gravel',tint:[.95,.86,.74],pc:[1.15,1.05,.92]},dirt:{kind:'gravel',A:'dirt',B:'dirt',tint:[.92,.78,.62],pc:[1.05,.90,.72]},mud:{kind:'gravel',A:'dirt',B:'dirt',tint:[.44,.35,.26],pc:[.52,.42,.31],wet:.85},snow:{kind:'gravel',A:'snow',B:'snow',tint:[.84,.86,.91],pc:[.98,.99,1]},ice:{kind:'ice',tint:[1,1,1]},sand:{kind:'gravel',A:'sand',B:'sand',tint:[.86,.80,.74],pc:[1.02,.95,.88]},cobble:{kind:'asphalt',A:'cobble',tint:[1.05,1.0,.94],ln:9,patch:0,wear:.5,nj:1},concrete:{kind:'asphalt',A:'concrete',tint:[.80,.79,.76],ln:9,patch:.05,wear:.9},wood:{kind:'asphalt',A:'planks',tint:[.80,.70,.60],ln:9,patch:0,wear:.15,nj:1},water:{kind:'gravel',A:'gravel',B:'gravel',tint:[.40,.38,.33],pc:[.46,.44,.38],wet:1},ash:{kind:'gravel',A:'gravel',B:'gravel',tint:[.24,.22,.21],pc:[.30,.27,.26]}};
export const paveTex=r=>[r.A||(r.kind==='asphalt'?'asphalt':r.kind==='ice'?'ice':'dirt'),r.B||(r.kind==='ice'?'snow':'gravel')];
export function roadMat(U,tx,r,hw,mir,o={}){ const v=a=>new THREE.Vector3(...a),k=r.kind,[A,B]=paveTex(r),u={uCa:{value:tx[A][0]},uNa:{value:tx[A][1]},uCb:{value:tx[B][0]},uNb:{value:tx[B][1]},uL:{value:new THREE.Vector4(LAY[A][0],LAY[A][2],LAY[B][0],0)},uTn:{value:v(r.tint||[1,1,1])},uDust:{value:v(r.dust||[.2,.17,.13])},uPc:{value:v(r.pc||[.7,.7,.67])},uHw:{value:hw},uWear:{value:r.wear??.8},uCl:{value:r.cl||0},uWet:{value:r.wet||0},uSnow:{value:r.snow||0},uPatch:{value:r.patch??.12},uLn:{value:r.ln??.36},uLanes:{value:r.lanes||Math.max(2,Math.round(hw*2/4))}};
  const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1,metalness:0});m.userData.stay=1;if(o.fade){m.polygonOffset=true;m.polygonOffsetFactor=-o.fade;m.polygonOffsetUnits=-o.fade}return air(U,m,{key:'road'+k+(mir?'M':'')+(o.fade?'F':'')+(o.cave?'C':'')+(r.nj?'J':''),cave:o.cave,light:mir?MIRROR.light:'',uniforms:{...u,...(mir?mir.u:{})},vpars:'varying vec3 vWN;varying vec4 vR;attribute vec4 aR;\n'+(o.fade?'attribute float aF;varying float vF;\n':''),vert:'vWN=normalize(mat3(modelMatrix)*objectNormal);vR=aR;\n'+(o.fade?'vF=aF;\n':''),pars:ROAD+(mir?MIRROR.pars:'')+(o.fade?'varying float vF;\n':''),map:(o.fade?'if(vF<.999){vec2 q_=vR.xy;float z_=texture2D(uM1,q_/5.7).g*.55+texture2D(uM1,q_.yx/1.9+.3).r*.30+texture2D(uM1,q_/.61).g*.15;if(z_>vF*1.25-.12)discard;}\n':'')+RHEAD+(r.nj?RKIND[k].replace(/\{float jd=[^\n]*\n/,'\n').replace(/\{float se=[^}]*\}/,''):RKIND[k])+RTAIL,rough:'float roughnessFactor=gR;\n',normal:NRM,ao:'gA'}) }
/** How much rubber is on the line: most where cars brake and corner. */
export function rubber(T){ const N=T.N,R=new Float32Array(N),look=Math.round(70/T.ds);for(let i=0;i<N;i++){let k=Math.abs(T.K[i])*34;for(let j=1;j<=look;j++)k=Math.max(k,Math.abs(T.K[T.wrap(i+j)])*46*(1-j/look*.75));R[i]=clamp(.16+k,0,1)}for(let p=0;p<6;p++){const c=R.slice();for(let i=0;i<N;i++)R[i]=(c[T.wrap(i-1)]+2*c[i]+c[T.wrap(i+1)])/4}return R }
/** the road from sample a to b. f: over how many samples it fades out at both ends, so one kind of road can lie over the next */
export function roadMesh(T,at,a=T.i0||0,b=T.def.open?T.i1:T.N,f=null,rb=rubber(T)){ const hw=T.hw,cols=[-hw,-hw*.66,-hw*.33,0,hw*.33,hw*.66,hw],m=cols.length,N=b-a,P=[],A=[],F=[],ix=[];for(let j=0;j<=N;j++){const k=a+j,i=T.wrap(k);for(const d of cols){const v=at(k,d);P.push(v.x,v.y,v.z);A.push(d,k*T.ds,T.D[i],rb[i]);if(f)F.push(clamp(Math.min(f[0]?j/f[0]:1,f[1]?(N-j)/f[1]:1),0,1))}}for(let k=0;k<N;k++)for(let j=0;j<m-1;j++){const a=k*m+j,b=a+m;ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(A,4));if(f)g.setAttribute('aF',new THREE.Float32BufferAttribute(F,1));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(3)<0){const q=g.index.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t}g.computeVertexNormals()}return g }
// ---------------- stones ----------------
export function boulder(seed,det=3){ const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,pl=[];const r=(a)=>hash(seed*31+a,seed*17+a*3);for(let i=0;i<9;i++){const u=r(i)*2-1,a=r(i+20)*6.283,s=Math.sqrt(1-u*u);pl.push([s*Math.cos(a),u,s*Math.sin(a),.62+.36*r(i+40)])}for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let k=1.12;for(const q of pl){const d=x*q[0]+y*q[1]+z*q[2];if(d>.01)k=Math.min(k,q[3]/d)}k*=.94+.14*noise(x*3.1+seed*7+9,y*3.1+z*2.3+9)+.05*noise(x*9+30,z*9+y*7+30);p.setXYZ(i,x*k,y*k*.78,z*k*.92)}
  const m=new Map(),nn=new Float32Array(p.count*3),key=i=>`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const k=key(i),a=m.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);m.set(k,a)}for(let i=0;i<p.count;i++){const a=m.get(key(i)),l=Math.hypot(...a)||1;nn.set([a[0]/l,a[1]/l,a[2]/l],i*3)}g.setAttribute('normal',new THREE.BufferAttribute(nn,3));return g }
export function stoneMat(U,tx,tint,snow=0){ const m=new THREE.MeshStandardMaterial({color:new THREE.Color(...tint),roughness:.92});m.userData.stay=1;return air(U,m,{key:'stone'+(snow?1:0),uniforms:{uCr:{value:tx[0]},uNr:{value:tx[1]}},vpars:'varying vec3 vWN;\n',vert:`{vec3 q=objectNormal;
#ifdef USE_INSTANCING
q=mat3(instanceMatrix)*q;
#endif
vWN=normalize(mat3(modelMatrix)*q);}
`,pars:'varying vec3 vWN;uniform sampler2D uCr,uNr;\n',map:`vec3 wN;{vec3 g=normalize(vWN),w=pow(abs(g),vec3(4.));w/=w.x+w.y+w.z;vec3 p=vWP/2.6;vec3 c=texture2D(uCr,p.zy).rgb*w.x+texture2D(uCr,p.xz).rgb*w.y+texture2D(uCr,p.xy).rgb*w.z;vec3 a=texture2D(uNr,p.zy).xyz*2.-1.,b=texture2D(uNr,p.xz).xyz*2.-1.,d=texture2D(uNr,p.xy).xyz*2.-1.;wN=normalize(g+(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(d.x,d.y,0.)*w.z)*1.2);
#ifdef USE_INSTANCING_COLOR
c*=vColor.rgb;
#endif
diffuseColor.rgb*=c;${snow?'float sn=smoothstep(.45,.75,wN.y+texture2D(uM1,vWP.xz/9.).g*.3-.15);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84),sn);':''}}`,normal:NRM}) }
// ---------------- kerbs, barriers, water ----------------
const QV={vpars:'varying vec2 vQ;varying vec3 vWN;\n',vert:'vQ=uv;vWN=normalize(mat3(modelMatrix)*objectNormal);\n'};
/** Painted concrete kerb: ribbed, chipped, and blackened where tires run over it. */
export function kerbMat(U,tx,wet,col){ const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.stay=1;return air(U,m,{key:'kerb'+(wet?1:0),...QV,uniforms:{uCa:{value:tx[0]},uNa:{value:tx[1]},uK1:{value:new THREE.Vector3(...col[0])},uK2:{value:new THREE.Vector3(...col[1])}},pars:'varying vec2 vQ;varying vec3 vWN;uniform sampler2D uCa,uNa;uniform vec3 uK1,uK2;\n',
  map:`vec3 wN;float gR;{float t=vQ.x,s=vQ.y,a=max(fwidth(s),.001);vec3 m=texture2D(uM1,vec2(t*.9,s)/7.1).rgb,k=texture2D(uM2,vec2(t*.4,s/23.)).rgb,g=texture2D(uM2,vec2(t,s)/3.3).rgb,c=texture2D(uCa,vec2(t*1.1,s)/1.5).rgb*1.9;float f=fract(s/3.2),b=clamp((abs(f-.5)-.25)*3.2/a+.5,0.,1.);vec3 p=mix(uK1,uK2,b);float w=smoothstep(.30,.52,m.g*.55+g.b*.45);c=mix(c,p*(.72+.5*m.r),w*.95);float r=smoothstep(.55,.0,t)*(.25+.9*k.r)+smoothstep(.62,.9,k.r)*.4;c*=mix(vec3(1.),vec3(.22,.215,.21),clamp(r*.8,0.,1.));c*=.80+.3*m.g;
float D=distance(vWP,cameraPosition),rb=sin(s*39.27)*.30*smoothstep(38.,8.,D)*smoothstep(.02,.2,t);vec3 gN=normalize(vWN),T=normalize(cross(gN,vec3(gN.z,0.,-gN.x)+vec3(1e-4)));vec3 X=dFdx(vWP),Y=dFdy(vWP);vec2 q=vec2(dFdx(s),dFdy(s));vec3 G=cross(Y,gN)*q.x+cross(gN,X)*q.y;G=normalize(G+1e-9);wN=normalize(gN+G*rb+vec3(texture2D(uNa,vec2(t*1.1,s)/1.5).xy*2.-1.,0.).xzy*.35);c*=1.-.25*max(0.,-sin(s*39.27))*smoothstep(38.,8.,D);gR=${wet?'.34':'mix(.86,.60,w)'};diffuseColor.rgb=c;}
`,rough:'float roughnessFactor=gR;\n',normal:NRM}) }
/** Galvanised steel rail: dull spangle, water stains, scuffs and a bolted joint every four metres. */
export function railMat(U,snow){ const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1,metalness:1,side:THREE.DoubleSide});m.userData.stay=1;return air(U,m,{key:'rail'+(snow?1:0),...QV,pars:'varying vec2 vQ;varying vec3 vWN;\n',
  map:`float gR,gM;{float h=vQ.x,s=vQ.y;vec3 a=texture2D(uM1,vec2(s*.21,h*1.7)).rgb,b=texture2D(uM1,vec2(h*.9,s*.043)).rgb,k=texture2D(uM2,vec2(h*1.3,s*.016)).rgb;vec3 c=vec3(.50,.515,.53)*(.74+.42*a.g)*(.84+.3*b.r);gM=.92;gR=.46+.20*a.r;float d=smoothstep(.50,.80,b.g*.6+a.r*.4)*.75;c=mix(c,vec3(.20,.185,.165),d);gM*=1.-d*.85;gR+=d*.3;float sc=smoothstep(.70,.92,k.r);c=mix(c,vec3(.055),sc*.55);gM*=1.-sc*.6;
float j=fract(s*.25)*4.,e=max(fwidth(s),.002);c*=1.-.6*(1.-smoothstep(.0,.012+e,abs(j-2.)));float bo=1.-smoothstep(.010,.016+e,length(vec2(abs(abs(j-2.)-.12),abs(h-.158)-.085)));c=mix(c,vec3(.24),bo);
float ru=smoothstep(.80,.96,a.g*.5+b.r*.5+bo*.3);c=mix(c,vec3(.16,.060,.022),ru*.7);gM*=1.-ru;${snow?'float sn=smoothstep(.25,.7,normalize(vWN).y+a.g*.4-.1);c=mix(c,vec3(.72,.76,.82),sn);gM*=1.-sn;gR=mix(gR,.85,sn);':''}diffuseColor.rgb=c;}
`,rough:'float roughnessFactor=gR;\n',metal:'float metalnessFactor=gM;\n'}) }
/** Cast concrete blocks: joints, streaks, tire marks low down and an optional painted band. */
export function jerseyMat(U,tx,band){ const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1,side:THREE.DoubleSide});m.userData.stay=1;return air(U,m,{key:'jersey'+(band?1:0),...QV,uniforms:{uCa:{value:tx[0]},uNa:{value:tx[1]},uK1:{value:new THREE.Vector3(...(band||[1,1,1]))}},pars:'varying vec2 vQ;varying vec3 vWN;uniform sampler2D uCa,uNa;uniform vec3 uK1;\n',
  map:`float gR;{float h=vQ.x,s=vQ.y,e=max(fwidth(s),.002);vec3 c=texture2D(uCa,vec2(s,h)/2.1).rgb*.92;vec3 a=texture2D(uM1,vec2(s*.11,h*.55)).rgb,st=texture2D(uM1,vec2(s*.9,h*.06)).rgb,k=texture2D(uM2,vec2(h*.9,s*.013)).rgb,k2=texture2D(uM2,vec2(h*2.1,s*.05+.3)).rgb;c*=.80+.4*a.r;c*=1.-.42*smoothstep(.50,.85,st.g)*smoothstep(.0,.9,h);gR=.88;${band?'float bn=smoothstep(.44,.45,h)*smoothstep(.93,.92,h)*smoothstep(.12,.30,a.g*.6+k2.b*.4);c=mix(c,uK1*(.8+.4*a.r),bn);gR=mix(gR,.55,bn);':''}
float mk=smoothstep(.62,.86,k.r)*smoothstep(.75,.25,h);c=mix(c,vec3(.03),mk*.75);c*=mix(.55,1.,smoothstep(.0,.16,h+(a.g-.5)*.1));float j=fract(s*.25)*4.;float jd=min(j,4.-j);c*=1.-.86*(1.-smoothstep(.010,.020+e,jd));c*=1.-.3*(1.-smoothstep(.0,.07,jd));diffuseColor.rgb=c;}
`,rough:'float roughnessFactor=gR;\n'}) }
export function waterMat(U,nor,o){ const v=a=>new THREE.Vector3(...a),m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.06,metalness:0});m.userData.stay=1;if(o.clear){m.transparent=true;m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-3}return air(U,m,{key:'water'+(o.clear?'c':''),uniforms:{uW:{value:nor},uD1:{value:v(o.deep)},uD2:{value:v(o.shoal)},uCh:{value:o.chop},uWr:{value:o.rough},uFo:{value:o.foam}},vpars:'attribute float aD;varying float vD;\n',vert:'vD=aD;\n',pars:'varying float vD;uniform sampler2D uW;uniform vec3 uD1,uD2;uniform float uCh,uWr,uFo;\n',
  map:`vec3 wN;float gR;{vec2 p=vWP.xz;float D=distance(vWP,cameraPosition),f=smoothstep(20.,420.,D);vec3 a=texture2D(uW,p/61.+vec2(.008,.005)*uT).xyz,b=texture2D(uW,p.yx/21.7+vec2(-.016,.010)*uT).xyz,c=texture2D(uW,p/6.3+vec2(.03,-.022)*uT).xyz;vec2 n=(a.xy-.5)*1.3+(b.xy-.5)*.9+(c.xy-.5)*.55*(1.-f);n*=uCh*mix(.55,.30,f);wN=normalize(vec3(-n.x,1.,-n.y));float sh=exp(-max(vD,0.)*.42);vec3 k=mix(uD1,uD2,sh)*(.8+.4*a.z);gR=uWr+f*.13;
float ph=vD*2.6-uT*.9+a.z*5.+b.z*2.,fo=(smoothstep(.55,.98,sin(ph))*exp(-max(vD,0.)*.9)+smoothstep(.55,.0,vD)*.7)*smoothstep(.32,.62,c.z*.5+b.z*.5);fo+=smoothstep(.80,.95,a.z*.6+b.z*.4)*.35*uCh*step(1.2,uCh);fo=clamp(fo*uFo,0.,1.);k=mix(k,vec3(.72,.76,.78),fo);gR=mix(gR,.8,fo);diffuseColor.rgb=k;${o.clear?'diffuseColor.a=clamp(.30+vD*.95+fo*.8,0.,.94)*smoothstep(-.02,.05,vD);':''}}
`,rough:'float roughnessFactor=gR;\n',normal:NRM}) }

// ---------------- buildings: modelled fronts, and a room behind every pane ----------------
export function facadeMat(U,tx,o={}){ const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:1});m.userData.stay=1;return air(U,m,{key:'facade',uniforms:{uCa:{value:tx[0]},uNa:{value:tx[1]},uLit:{value:o.lit??.42},uTn:{value:new THREE.Vector3(...(o.tint||[1,1,1]))}},vpars:'varying vec2 vQ;varying vec3 vWN;varying float vS;attribute float aS;\n',vert:'vQ=uv;vS=aS;vWN=normalize(mat3(modelMatrix)*objectNormal);\n',pars:`varying vec2 vQ;varying vec3 vWN;varying float vS;uniform sampler2D uCa,uNa;uniform float uLit;uniform vec3 uTn;float hf(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+vS*17.)*43758.5453);}
`,map:`vec3 wN,emi=vec3(0.);float gR;{vec2 m=vQ/9.6;vec3 c=texture2D(uCa,m).rgb*uTn*(.86+.28*fract(vS*7.3)),n=texture2D(uNa,m).xyz;vec3 N=normalize(vWN),V=normalize(vWP-cameraPosition);
vec3 X=dFdx(vWP),Y=dFdy(vWP);vec2 a=dFdx(vQ),b=dFdy(vQ);vec3 T=normalize(cross(Y,N)*a.x+cross(N,X)*b.x+1e-9);float gl=1.-smoothstep(.02,.07,n.z);vec2 g=vQ/3.2,cl=floor(g),f=fract(g);float h1=hf(cl),h2=hf(cl+31.),h3=hf(cl+57.),h4=hf(cl+83.);
vec3 rd=vec3(dot(V,T),V.y,max(.02,-dot(V,N)))/vec3(3.2,3.2,4.2),p=vec3(f,0.);vec3 t3=vec3((step(0.,rd.x)-p.x)/rd.x,(step(0.,rd.y)-p.y)/rd.y,1./rd.z);float t=min(min(t3.x,t3.y),t3.z);vec3 q=p+rd*t;
vec3 wl=mix(vec3(.62,.50,.36),vec3(.46,.52,.56),h3)*(.7+.5*h4);vec3 rm=wl*(.55+.45*q.y);if(t==t3.y)rm=rd.y>0.?vec3(.78,.76,.72)*(.75+.6*exp(-dot(q.xz-.5,q.xz-.5)*16.)):vec3(.20,.13,.08);else if(t==t3.z){float fr=step(abs(q.x-.3-.4*h2),.12)*step(abs(q.y-.62),.10);rm=mix(rm,vec3(.10,.12,.15)+.3*vec3(h2,h3,h4),fr);float so=step(q.y,.22+.16*h2)*step(abs(q.x-.35-.3*h4),.26);rm=mix(rm,vec3(.12,.07,.05)+.16*vec3(h4,h2,h3),so);}
vec3 lt=mix(vec3(1.,.66,.36),vec3(.80,.90,1.),step(.74,h2))*(.45+1.0*h4)*step(h1,uLit);float cu=step(h3,.42)*step(abs(f.x-.5),.5)*smoothstep(.13+.16*h2,.12+.16*h2,min(f.x,1.-f.x));vec3 cr=mix(vec3(.55,.48,.40),vec3(.40,.20,.16),step(.6,h4))*(.72+.28*sin(f.x*95.));rm=mix(rm,cr*.55,cu);float bl=step(.62,h3)*step(1.-(.25+.6*h2),f.y);rm=mix(rm,vec3(.46,.43,.38)*(.62+.38*step(.35,fract(f.y*46.))),bl*.9);
emi=rm*lt*gl*1.15;c=mix(c,vec3(.012,.014,.018),gl);gR=mix(.90,.06,gl);float k=1.-gl;wN=normalize(N+T*(n.x*2.-1.)*k+vec3(0.,1.,0.)*(n.y*2.-1.)*k);
float dr=texture2D(uM1,vQ*vec2(.23,.031)).g;c*=1.-.35*k*smoothstep(.5,.85,dr);diffuseColor.rgb=c;}
`,rough:'float roughnessFactor=gR;\n',normal:NRM,light:'reflectedLight.directDiffuse+=emi;\n'}) }
/** Painted steel box: ribs, dents and rust that runs down from the seams. */
export function boxMat(U,map){ const m=new THREE.MeshStandardMaterial({map,roughness:1,metalness:0});m.userData.stay=1;return air(U,m,{key:'cbox',vpars:'varying vec2 vQ;varying vec3 vWN;\n',vert:'vQ=uv;vWN=normalize(mat3(modelMatrix)*objectNormal);\n',pars:'varying vec2 vQ;varying vec3 vWN;\n',map:`#include <map_fragment>
vec3 wN;float gR=.62;{vec3 N=normalize(vWN);float s=dot(vWP,normalize(vec3(-N.z,0.,N.x)+1e-6)),side=step(abs(N.y),.5),D=distance(vWP,cameraPosition),fd=smoothstep(70.,18.,D);vec3 T=normalize(vec3(-N.z,0.,N.x)+1e-6);float ph=fract(vQ.x*22.),in_=step(.03,vQ.x)*step(vQ.x,.97)*step(.05,vQ.y)*step(vQ.y,.95);float sl=(smoothstep(.10,.16,ph)-smoothstep(.34,.40,ph))-(smoothstep(.60,.66,ph)-smoothstep(.84,.90,ph));wN=normalize(N+T*sl*.95*side*in_*fd);diffuseColor.rgb*=1.-.30*step(.40,ph)*step(ph,.60)*side*in_*fd;diffuseColor.rgb*=mix(.45,1.,in_);
vec3 a=texture2D(uM1,vec2(s*.31,vWP.y*.05)).rgb,b=texture2D(uM1,vec2(s,vWP.y)*.19).rgb;float ru=smoothstep(.56,.80,a.g*.6+b.g*.4)+smoothstep(.70,.92,b.r)*(1.-in_*.5);ru=clamp(ru,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.5*b.r),vec3(.115,.042,.018)*(.6+.8*b.g),ru*.85);gR=mix(.55,.95,ru);}
`,rough:'float roughnessFactor=gR;\n',normal:NRM}) }
