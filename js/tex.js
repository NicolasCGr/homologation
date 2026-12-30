// Canvas-drawn textures. Everything the game shows is generated here; there are no image files.
import * as THREE from 'three';
const C={};
export function canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x,w,h);return c;}
export function tex(id,w,h,fn,o={}){ if(C[id])return C[id]; const t=new THREE.CanvasTexture(canvas(w,h,fn)); t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping; if(!o.data)t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=o.an||8; if(o.rep)t.repeat.set(...o.rep); return C[id]=t; }
export function rng(seed){let s=seed>>>0||1;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function speckle(x,w,h,n,seed,cols,a,s0=1,s1=2){const r=rng(seed);for(let i=0;i<n;i++){x.globalAlpha=a*(.3+.7*r());x.fillStyle=cols[(r()*cols.length)|0];const s=s0+r()*(s1-s0);x.fillRect(r()*w,r()*h,s,s)}x.globalAlpha=1}
export function blotch(x,w,h,n,seed,col,a,r0,r1){const r=rng(seed);for(let i=0;i<n;i++){const px=r()*w,py=r()*h,R=r0+r()*(r1-r0);for(const[ox,oy]of[[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,R);g.addColorStop(0,col+Math.round(a*255*(.4+.6*r())).toString(16).padStart(2,'0'));g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(px+ox-R,py+oy-R,2*R,2*R)}}}
// --- wheels ---
export const treadTex=(k)=>({
 map:tex('tr'+k,1024,256,(x,w,h)=>tread(x,w,h,k,0)), bump:tex('trb'+k,1024,256,(x,w,h)=>tread(x,w,h,k,1),{data:1})});
function tread(x,w,h,k,b){ // v: 0..0.24 outer sidewall, .24...76 tread, .76..1 inner sidewall
  x.fillStyle=b?'#888':'#191a1b';x.fillRect(0,0,w,h); const t0=h*.27,t1=h*.73,tw=t1-t0; x.fillStyle=b?'#aaa':'#1d1e1f';x.fillRect(0,t0,w,tw);
  const g=b?'#000':'#0b0b0c'; x.fillStyle=g; const ring=(p,s)=>x.fillRect(0,t0+tw*p-s/2,w,s);
  if(k==='road'){[.2,.4,.6,.8].forEach(p=>ring(p,5));for(let i=0;i<64;i++){x.fillRect(i*16,t0,3,tw*.18);x.fillRect(i*16+7,t0+tw*.82,3,tw*.18);x.fillRect(i*16+4,t0+tw*.44,2,tw*.12)}}
  if(k==='sport'){[.25,.5,.75].forEach(p=>ring(p,7));for(let i=0;i<40;i++){sl(x,i*25.6,t0,tw*.23,8,4);sl(x,i*25.6+12,t1-tw*.23,tw*.23,-8,4)}}
  if(k==='track'){[.38,.66].forEach(p=>ring(p,7));for(let i=0;i<22;i++){sl(x,i*46.5,t0+tw*.05,tw*.28,18,6);sl(x,i*46.5+20,t0+tw*.72,tw*.22,-14,6)}}
  if(k==='semi'){[.45,.62].forEach(p=>ring(p,6));for(let i=0;i<12;i++)sl(x,i*85.3,t0+tw*.1,tw*.3,34,7)}
  if(k==='gravel'){x.fillRect(0,t0,w,tw);x.fillStyle=b?'#ddd':'#232425';for(let i=0;i<30;i++){const X=i*34.13;for(const[p,q,o]of[[.02,.20,0],[.26,.20,17],[.53,.20,3],[.79,.20,19]])x.fillRect(X+o,t0+tw*p,21,tw*q)}x.fillStyle=g}
  if(k==='wet'){[.5].forEach(p=>ring(p,14));[.22,.78].forEach(p=>ring(p,9));for(let i=0;i<32;i++){sl(x,i*32,t0,tw*.46,22,9);sl(x,i*32,t0+tw*.54,tw*.46,-22,9)}}
  if(!b){ x.font='800 26px Anybody,Arial,sans-serif';x.fillStyle='#b9bcbf';x.textBaseline='middle'; const nm={road:'MILEMAKER',sport:'SPRINT',track:'CLUBDAY 200',semi:'HALFSLICK R',slick:'GRAND SLICK',wet:'MONSOON',gravel:'TRAILBLOCK'}[k];
    if(k==='slick'||k==='semi'){x.fillStyle='#e6c229'} for(let i=0;i<3;i++){x.save();x.translate(i*w/3+90,h*.12);x.globalAlpha=k==='road'?.35:.95;x.fillText(nm,0,0);x.restore()} }
  else { x.fillStyle='#777';for(let i=0;i<120;i++)x.fillRect(i*w/120,h*.215,2,h*.03) }
}
function sl(x,px,py,len,dx,w){x.beginPath();x.moveTo(px,py);x.lineTo(px+w,py);x.lineTo(px+w+dx,py+len);x.lineTo(px+dx,py+len);x.fill()}
export const discTex=(cer)=>tex('disc'+(cer?1:0),512,512,(x,w)=>{const c=w/2;x.fillStyle=cer?'#4b4a47':'#9da1a4';x.fillRect(0,0,w,w);for(let r=20;r<c;r+=1.5){x.strokeStyle=`rgba(${cer?'20,20,20':'60,60,64'},${.05+.12*Math.random()})`;x.beginPath();x.arc(c,c,r,0,7);x.stroke()} if(cer)speckle(x,w,w,5000,3,['#666','#2a2a2a'],.6,1,3);
  x.fillStyle='#2a2b2d';for(let i=0;i<24;i++)for(let j=0;j<4;j++){const a=i/24*6.283+j*.09,r=c*(.60+j*.105);x.beginPath();x.arc(c+Math.cos(a)*r,c+Math.sin(a)*r,4.2,0,7);x.fill()} x.fillStyle='#33363a';x.beginPath();x.arc(c,c,c*.50,0,7);x.fill();},{clamp:1});
export const gridTex=(id,kind)=>tex('grid'+id+kind,128,128,(x,w)=>{x.fillStyle='#050607';x.fillRect(0,0,w,w);x.strokeStyle='#24282c';x.lineWidth=5;if(kind==='hex'){const s=18;for(let j=-1;j<6;j++)for(let i=-1;i<6;i++){const cx=i*32+(j%2?16:0),cy=j*25.6;x.beginPath();for(let k=0;k<7;k++){const a=k*1.0472+.5236;x[k?'lineTo':'moveTo'](cx+s*Math.cos(a),cy+s*Math.sin(a))}x.stroke()}}else if(kind==='bars'){for(let i=0;i<5;i++)x.fillStyle='#30353a',x.fillRect(0,i*25.6+6,w,8)}else{for(let i=0;i<8;i++)x.fillStyle='#2b3035',x.fillRect(i*16+5,0,5,w)}});
export function numberTex(n,fg,bg){return new THREE.CanvasTexture(canvas(256,256,(x,w)=>{x.clearRect(0,0,w,w);x.fillStyle=bg;x.beginPath();x.arc(128,128,122,0,7);x.fill();x.fillStyle=fg;x.font='800 150px Anybody,Arial Narrow,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),128,138)}))}
export const plateTex=(s)=>{const t=new THREE.CanvasTexture(canvas(256,80,(x,w,h)=>{x.fillStyle='#eef0ee';x.fillRect(0,0,w,h);x.strokeStyle='#22408a';x.lineWidth=5;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#22408a';x.font='700 50px Anybody,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,w/2,h/2+4,w-34)}));t.colorSpace=THREE.SRGBColorSpace;return t};

// Release what a finished scene or car holds on the graphics card. Shared, remembered textures stay.
export function free(root,skip){ const keep=new Set(Object.values(C)),seen=new Set(); root.traverse(o=>{ if(o.isInstancedMesh)o.dispose(); if(o.geometry&&!o.geometry.userData.keep&&!(skip&&skip(o.geometry)))o.geometry.dispose();
  for(const m of [].concat(o.material||[])){ if(seen.has(m))continue;seen.add(m); for(const k in m){const t=m[k];if(t&&t.isTexture&&!t.isRenderTargetTexture&&!keep.has(t))t.dispose()} if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k].value;if(t&&t.isTexture&&!t.isRenderTargetTexture&&!keep.has(t))t.dispose()} } }) }
