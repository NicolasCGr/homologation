// Fine surface detail, made here from drawn height pictures: tread, weave, mesh, leather.
import * as THREE from 'three';
import {canvas,rng} from './tex.js';
const C={};
const wrapT=(t,o)=>{t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=o.an||8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
// height (0..1, row major) -> normal in rg, height shade in b, optional mask in a
export function reliefFrom(id,w,h,H,k,o={}){ if(C[id])return C[id];const D=new Uint8Array(w*h*4),x0=(x)=>(x+w)%w,y0=o.clamp?(y=>Math.max(0,Math.min(h-1,y))):(y=>(y+h)%h);
  for(let y=0;y<h;y++){const a=y0(y-1)*w,b=y0(y+1)*w,r=y*w;for(let x=0;x<w;x++){const dx=(H[r+x0(x-1)]-H[r+x0(x+1)])*k,dy=(H[a+x]-H[b+x])*k,l=1/Math.sqrt(dx*dx+dy*dy+1),i=(r+x)*4;D[i]=(dx*l*.5+.5)*255;D[i+1]=(dy*l*.5+.5)*255;D[i+2]=(o.shade?o.shade[r+x]:H[r+x])*255;D[i+3]=o.mask?o.mask[r+x]*255:255}}
  const t=new THREE.DataTexture(D,w,h,THREE.RGBAFormat);return C[id]=wrapT(t,o)}
export function grey(w,h,fn,blur=0,wrapY=true){const c=canvas(w,h,(x)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);fn(x,w,h)}),d=c.getContext('2d').getImageData(0,0,w,h).data;let H=new Float32Array(w*h);for(let i=0;i<H.length;i++)H[i]=d[i*4]/255;
  for(let b=0;b<blur;b++){const T=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=y*w;T[r+x]=(H[r+(x+w-1)%w]+2*H[r+x]+H[r+(x+1)%w])/4}for(let y=0;y<h;y++){const a=(wrapY?(y+h-1)%h:Math.max(0,y-1))*w,e=(wrapY?(y+1)%h:Math.min(h-1,y+1))*w,r=y*w;for(let x=0;x<w;x++)H[r+x]=(T[a+x]+2*T[r+x]+T[e+x])/4}}return H}
const quad=(x,a)=>{x.beginPath();a.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()};
// ---- tires. The tread tile is one eighth of the way round (x) by the full width (y)
export function treadRelief(k){const id='tread'+k;if(C[id])return C[id];const w=512,h=512;
  const H=grey(w,h,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#000';const ring=(p,s,d=0)=>{x.fillStyle=`rgb(${d},${d},${d})`;x.fillRect(0,h*p-s/2,w,s);x.fillStyle='#000'},wrapq=(a)=>{for(const o of[-w,0,w])quad(x,a.map(([X,Y])=>[X+o,Y]))},cut=(x0,y0,x1,y1,t)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l*t/2,ny=dx/l*t/2;wrapq([[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]])};
    if(k==='road'){[.21,.40,.60,.79].forEach(p=>ring(p,17));const n=9,s=w/n;for(let i=0;i<n;i++){const X=i*s;cut(X,-4,X+14,h*.155,8);cut(X+s*.5,h*.25,X+s*.5+12,h*.36,4);cut(X+s*.2,h*.42,X+s*.45,h*.50,6);cut(X+s*.7,h*.51,X+s*.95,h*.58,6);cut(X+s*.4,h*.64,X+s*.4+12,h*.75,4);cut(X+s*.3,h*.85,X+s*.3+14,h+4,8);x.fillStyle='#555';cut(X+s*.5,h*.02,X+s*.5+9,h*.13,2.5);cut(X+s*.8,h*.87,X+s*.8+9,h*.98,2.5);x.fillStyle='#000'}}
    else if(k==='sport'){[.27,.47,.68].forEach((p,i)=>ring(p,i===1?24:20));const n=6,s=w/n;for(let i=0;i<n;i++){const X=i*s;cut(X,-6,X+s*.55,h*.20,11);cut(X+s*.62,h*.31,X+s*.95,h*.42,8);cut(X+s*.10,h*.52,X+s*.45,h*.635,8);cut(X+s*.5,h*.76,X-s*.02,h+6,11)}}
    else if(k==='track'){[.40,.64].forEach(p=>ring(p,22));const n=4,s=w/n;for(let i=0;i<n;i++){const X=i*s;cut(X,h*.05,X+s*.62,h*.345,15);cut(X+s*.75,h*.70,X+s*.30,h*.95,14);cut(X+s*.5,h*.45,X+s*.72,h*.58,9)}}
    else if(k==='semi'){[.44,.60].forEach(p=>ring(p,20));for(let i=0;i<2;i++){const X=i*w/2;cut(X,h*.12,X+w*.26,h*.37,17);cut(X+w*.30,h*.67,X+w*.10,h*.88,15)}}
    else if(k==='gravel'){x.fillRect(0,0,w,h);const n=5,s=w/n;const bl=(X,y0,y1,t,sk)=>{x.fillStyle='#fff';wrapq([[X,h*y0],[X+t,h*y0],[X+t+sk,h*y1],[X+sk,h*y1]]);x.fillStyle='#777';wrapq([[X+t*.44,h*y0],[X+t*.54,h*y0],[X+t*.54+sk,h*y1],[X+t*.44+sk,h*y1]])};for(let i=0;i<n;i++){const X=i*s;bl(X,.0,.175,s*.62,5);bl(X+s*.5,.225,.41,s*.60,9);bl(X+s*.05,.46,.585,s*.62,0);bl(X+s*.5+9,.63,.80,s*.60,-9);bl(X+5,.85,1,s*.62,-5)}}
    else if(k==='wet'){ring(.5,44);ring(.24,26);ring(.76,26);const n=4,s=w/n;for(let i=0;i<n;i++){const X=i*s;cut(X,-8,X+s*.9,h*.46,22);cut(X+s*.9,h*.54,X,h+8,22);cut(X+s*.55,h*.05,X+s*.85,h*.20,10);cut(X+s*.85,h*.80,X+s*.55,h*.95,10)}}
  },k==='slick'?0:1);
  if(k==='slick'){const r=rng(5);for(let i=0;i<H.length;i++)H[i]=1-.02*r()} else {const r=rng(9);for(let i=0;i<H.length;i++)H[i]=Math.min(1,H[i])*(1-.015*r())}
  const t=reliefFrom(id,w,h,H,k==='slick'?1.2:3.2);t.repeat.set(8,1);return t}
// raised letters and ribs on the sidewall: x goes round, y runs from the bead (0) to the shoulder (1)
export function wallRelief(key,name,k){const id='wall'+key;if(C[id])return C[id];const w=2048,h=192;let mask=null;const white=k==='slick'||k==='semi'||k==='track';
  const letters=(x,fill)=>{x.textBaseline='middle';x.textAlign='center';for(let i=0;i<2;i++){x.fillStyle=fill;x.font='900 58px "Arial Black",Arial,Helvetica,sans-serif';x.save();x.translate(w*(.25+.5*i),h*.50);x.scale(1.25,1);x.fillText(name,0,0,w*.36);x.restore()}};
  const H=grey(w,h,(x)=>{x.fillStyle='#777';x.fillRect(0,0,w,h);x.fillStyle='#b4b4b4';x.fillRect(0,h*.88,w,h*.10);x.fillStyle='#8f8f8f';x.fillRect(0,h*.82,w,2);x.fillRect(0,h*.16,w,3);x.fillStyle='#9a9a9a';for(let i=0;i<256;i++)x.fillRect(i*8,h*.02,4,h*.12);letters(x,'#fff');x.fillStyle='#d8d8d8';x.font='700 21px Arial,Helvetica,sans-serif';for(const[t,p]of[['TUBELESS  RADIAL',.02],['MAX LOAD 690 KG',.44],['TREADWEAR 200  TRACTION AA',.52],['94Y  EXTRA LOAD',.94],['OUTSIDE',.485]]){x.textAlign='center';x.fillText(t,w*p+80,h*(p===.485?.70:.34))}},1,false);
  if(white){const M=grey(w,h,(x)=>letters(x,'#fff'),0,false);mask=M}
  return C[id]=reliefFrom(id,w,h,H,1.5,{clamp:0,mask:mask||new Float32Array(w*h)})}
// ---- carbon twill: 8 x 8 tows per tile. b = brightness of the tow
export function twill(){if(C.twill)return C.twill;const w=256,n=8,c=w/n,D=new Uint8Array(w*w*4),r=rng(4);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const i=Math.floor(x/c),j=Math.floor(y/c),warp=((i-j)%4+4)%4<2,u=(x%c)/c-.5,v=(y%c)/c-.5;
    // position along the visible float (two tows long)
    const k=((i-j)%4+4)%4,al=warp?((((j%4)+(4-0))%4,0)):0;let nx,ny,b;const f=Math.sin((warp?x:y)*2.4)*.07;
    if(warp){nx=u*1.15+f;const p=(k===0?v+.5:v-.5);ny=p*.38;b=1-.42*Math.pow(Math.abs(u)*2,4)-.30*Math.pow(Math.abs(p),4)}else{ny=v*1.15+f;const q=(k===2?u+.5:u-.5);nx=-q*.38*-1;b=.80-.42*Math.pow(Math.abs(v)*2,4)-.30*Math.pow(Math.abs(q),4)}
    b*=.94+.06*r();const l=1/Math.hypot(nx,ny,1),q=(y*w+x)*4;D[q]=(nx*l*.5+.5)*255;D[q+1]=(ny*l*.5+.5)*255;D[q+2]=Math.max(0,b)*255;D[q+3]=warp?255:0}
  const t=new THREE.DataTexture(D,w,w,THREE.RGBAFormat);return C.twill=wrapT(t,{an:16})}
// ---- grille mesh: alpha is the metal
export function hexMesh(kind='hex'){const id='hexm'+kind;if(C[id])return C[id];const w=kind==='hex'?224:128,h=kind==='hex'?256:128,H=new Float32Array(w*h),M=new Float32Array(w*h);
  if(kind==='hex'){const s=w/2/Math.sqrt(3);const P=[];for(let j=-1;j<5;j++)for(let i=-1;i<4;i++)P.push([(i+(j&1?.5:0))*w/2,j*h/2*.5*1.0*(s*1.5*4/h)]);const Y=s*1.5*4/h;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=1e9,b=1e9;for(const[p,q]of P){const d=Math.hypot(x+.5-p,(y+.5)*1-q/Y*1);if(d<a){b=a;a=d}else if(d<b)b=d}const e=(b-a)/(w/2),k=1-Math.min(1,e/.16);H[y*w+x]=Math.sqrt(Math.max(0,1-(1-k)*(1-k)));M[y*w+x]=e<.16?1:0}}
  else if(kind==='bars'){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.abs(((y/h*4)%1)-.5)*2;H[y*w+x]=Math.sqrt(Math.max(0,1-d*d/.2));M[y*w+x]=d<.45?1:0}}
  else{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.min(Math.abs(((x/w*4)%1)-.5),Math.abs(((y/h*4)%1)-.5))*2;H[y*w+x]=Math.sqrt(Math.max(0,1-d*d/.09));M[y*w+x]=d<.30?1:0}}
  return reliefFrom(id,w,h,H,w/18,{mask:M,an:16})}
export function grain(){if(C.grain)return C.grain;const w=256,n=900,r=rng(11),P=[];for(let i=0;i<n;i++)P.push([r()*w,r()*w]);const G=new Map(),cs=16,m=w/cs;P.forEach((p,i)=>{const k=(p[0]/cs|0)+(p[1]/cs|0)*m;(G.get(k)||G.set(k,[]).get(k)).push(p)});const H=new Float32Array(w*w);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){let a=1e9,b=1e9;const cx=x/cs|0,cy=y/cs|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const L=G.get(((cx+i+m)%m)+((cy+j+m)%m)*m);if(L)for(const p of L){let dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);dx=Math.min(dx,w-dx);dy=Math.min(dy,w-dy);const d=Math.hypot(dx,dy);if(d<a){b=a;a=d}else if(d<b)b=d}}H[y*w+x]=Math.min(1,(b-a)/3.2)}
  return reliefFrom('grain',w,w,H,.9)}
// sand-cast skin: soft lumps and fine grit
export function sand(){if(C.sand)return C.sand;const w=256,r=rng(17),H=new Float32Array(w*w),lay=(n,k)=>{const G=new Float32Array(n*n);for(let i=0;i<n*n;i++)G[i]=r();for(let y=0;y<w;y++)for(let x=0;x<w;x++){const u=x/w*n,v=y/w*n,i=u|0,j=v|0,f=u-i,g=v-j,a=f*f*(3-2*f),b=g*g*(3-2*g),q=(p,s)=>G[(s%n)*n+p%n];H[y*w+x]+=k*((q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b)}};lay(32,.35);lay(64,.35);lay(128,.30);return reliefFrom('sand',w,w,H,2.1)}
// ---- brake disc: turned face with drilled holes; alpha marks the holes
export function discRelief(slots){const id='disc'+slots;if(C[id])return C[id];const w=512,H=new Float32Array(w*w).fill(1),M=new Float32Array(w*w),r=rng(3),ring=[];for(let i=0;i<400;i++)ring.push(r());const n=slots?12:36;
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const X=x/w*2-1,Y=y/w*2-1,d=Math.hypot(X,Y),a=Math.atan2(Y,X);let h=1-.05*ring[Math.min(399,d*400|0)];let ho=0;if(slots===2){}else if(!slots){for(let q=0;q<4;q++){const rr=.62+q*.095,t=((a+q*.055)/(2*Math.PI)*n%1+1)%1-.5,e=Math.hypot(t*2*Math.PI*rr/n,d-rr);if(e<.0165)ho=1}}else{const t=((a+(d-.75)*.9)/(2*Math.PI)*n%1+1)%1-.5;if(Math.abs(t*2*Math.PI*d/n)<.010&&d>.57&&d<.95)ho=.6}H[y*w+x]=ho?0:h;M[y*w+x]=ho}
  return reliefFrom(id,w,w,H,1.2,{mask:M,clamp:1})}
export const surfCache=C;
