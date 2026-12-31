// Models travel inside PNG files (every host serves those). This reads them back into geometry.
import * as THREE from 'three';
const cache=new Map();
async function inflate(url){
  try{
    const r=await fetch(url);if(!r.ok)throw new Error(r.status);const b=new Uint8Array(await r.arrayBuffer()),dv=new DataView(b.buffer);let p=8,W=0,H=0;const id=[];
    while(p<b.length){const n=dv.getUint32(p),t=dv.getUint32(p+4);if(t===0x49484452){W=dv.getUint32(p+8);H=dv.getUint32(p+12)}else if(t===0x49444154)id.push(b.subarray(p+8,p+8+n));else if(t===0x49454e44)break;p+=12+n}
    const raw=new Uint8Array(await new Response(new Blob(id).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()),row=W*3,out=new Uint8Array(row*H);
    for(let y=0;y<H;y++)out.set(raw.subarray(y*(row+1)+1,(y+1)*(row+1)),y*row);return out;
  }catch(e){ if(globalThis.DEBUG)console.log('inflate',url,e.message);// some hosts allow pictures but not fetch
    const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{colorSpace:'srgb',willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height).data,out=new Uint8Array(c.width*c.height*3);for(let i=0,j=0;i<d.length;i+=4){out[j++]=d[i];out[j++]=d[i+1];out[j++]=d[i+2]}return out;
  }
}
// signed steps along the list, stored as byte planes
function col(b,o,n,out,k,st){let v=0;for(let i=0,j=k;i<n;i++,j+=st){const u=b[o+i]|b[o+n+i]<<8;v=(v+((u>>>1)^-(u&1)))&65535;out[j]=v}return o+2*n}
function part(b,base,h,H){
  const n=h.n,nt=h.t,mir=!h.x,N=mir?2*n:n,o3=H.o,s=H.s;let o=base+h.a;const Q=new Uint16Array(n*3),M=new Uint16Array(n*3),A=new Uint16Array(n);
  for(let k=0;k<3;k++)o=col(b,o,n,Q,k,3);for(let k=0;k<3;k++)o=col(b,o,n,M,k,3);o=col(b,o,n,A,0,1);
  const m=nt*3,I=new Uint32Array(mir?2*m:m);let hw=0;for(let i=0;i<m;i++){const c=b[o+i]|b[o+m+i]<<8|b[o+2*m+i]<<16;I[i]=hw-c;if(!c)hw++}o+=3*m;
  const P=new Float32Array(N*3),R=new Int16Array(N*4),X=new Uint8Array(N*4);
  for(let i=0;i<n;i++){const a=i*3,r=i*4;P[a]=Q[a]*s+o3[0];P[a+1]=Q[a+1]*s+o3[1];P[a+2]=Q[a+2]*s+o3[2];for(let k=0;k<3;k++)R[r+k]=(M[a+k]<<16>>16)*4;X[r]=A[i];X[r+1]=h.p||0}
  let U=null;if(h.u){const t=new Uint16Array(n*2);o=col(b,o,n,t,0,2);o=col(b,o,n,t,1,2);U=new Float32Array(N*2);for(let i=0;i<n;i++){U[2*i]=t[2*i]*h.u[2]+h.u[0];U[2*i+1]=t[2*i+1]*h.u[2]+h.u[1]}if(mir)U.copyWithin(2*n,0,2*n)}
  if(mir){P.copyWithin(3*n,0,3*n);R.copyWithin(4*n,0,4*n);X.copyWithin(4*n,0,4*n);for(let i=n;i<N;i++){P[3*i]*=-1;R[4*i]*=-1}for(let i=0;i<m;i+=3){I[m+i]=I[i]+n;I[m+i+1]=I[i+2]+n;I[m+i+2]=I[i+1]+n}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(R,4,true));g.setAttribute('aux',new THREE.BufferAttribute(X,4,true));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(N<65536?new Uint16Array(I):I,1));
  g.computeBoundingSphere();g.computeBoundingBox();g.userData.keep=1;return {mat:h.m,pid:h.p||0,geo:g,mir};
}
// A car and its cabin travel in one file: 'x.png' is the car in it, 'x-i.png' the cabin in the same file.
const files=new Map();
function bytes(url){const m=/^(.*)-i\.png$/.exec(url),f=m?m[1]+'.png':url,sub=m?'i':'m';let p=files.get(f);if(!p){p=inflate(f);files.set(f,p);p.catch(()=>files.delete(f))}
  // the bytes are let go as soon as everything in the file has been read
  p.used=(p.used||'')+sub;return p.then(b=>{if(b[3]!==50||/m/.test(p.used)&&/i/.test(p.used))files.delete(f);if(b[3]!==50){if(m)throw new Error('no cabin in '+f);return b}const n=new DataView(b.buffer,b.byteOffset).getUint32(4,true),H=JSON.parse(new TextDecoder().decode(b.subarray(8,8+n))),[o,l]=H[sub];return b.slice(8+n+o,8+n+o+l)})}
// -> {info, get(group) -> [{mat,pid,geo}]}
export function loadPack(url){
  if(cache.has(url))return cache.get(url);
  const p=(async()=>{const b=await bytes(url),dv=new DataView(b.buffer),n=dv.getUint32(4,true),H=JSON.parse(new TextDecoder().decode(b.subarray(8,8+n))),base=8+n,G={};
    const o={info:H.info,groups:Object.keys(H.g),get(k){return G[k]||(G[k]=(H.g[k]||[]).map(h=>part(b,base,h,H)))},ready:true};p.value=o;return o})();
  cache.set(url,p);p.catch(()=>cache.delete(url));return p;
}
export const dropPack=url=>{files.delete(url.replace(/-i\.png$/,'.png'));return cache.delete(url)};
export const packNow=url=>cache.get(url)?.value||null;
// parts of one group that share a material name, joined
export function joined(list){
  const m=new Map();for(const q of list){(m.get(q.mat)||m.set(q.mat,[]).get(q.mat)).push(q.geo)}
  const out=new Map();for(const[k,L]of m){if(L.length===1){out.set(k,L[0]);continue}
    const uv=L.every(g=>g.attributes.uv);let nv=0,ni=0;for(const g of L){nv+=g.attributes.position.count;ni+=g.index.count}
    const P=new Float32Array(nv*3),R=new Int16Array(nv*4),X=new Uint8Array(nv*4),U=uv?new Float32Array(nv*2):null,I=nv<65536?new Uint16Array(ni):new Uint32Array(ni);let v=0,i=0;
    for(const g of L){const c=g.attributes.position.count;P.set(g.attributes.position.array,v*3);R.set(g.attributes.normal.array,v*4);X.set(g.attributes.aux.array,v*4);if(U)U.set(g.attributes.uv.array,v*2);const a=g.index.array;for(let k=0;k<a.length;k++)I[i+k]=a[k]+v;v+=c;i+=a.length}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(R,4,true));g.setAttribute('aux',new THREE.BufferAttribute(X,4,true));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();g.computeBoundingBox();g.userData.keep=1;out.set(k,g)}
  return out;
}
