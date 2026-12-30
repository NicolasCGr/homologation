// Small geometry helpers shared by the parts, garage and tracks.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function mirrorX(g){const m=g.clone();const p=m.attributes.position,n=m.attributes.normal;for(let i=0;i<p.count;i++){p.setX(i,-p.getX(i));if(n)n.setX(i,-n.getX(i))}if(m.index){const ix=m.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}else{for(let i=0;i<p.count;i+=3){for(const k in m.attributes){const a=m.attributes[k];for(let c=0;c<a.itemSize;c++){const u=a.array[i*a.itemSize+c];a.array[i*a.itemSize+c]=a.array[(i+1)*a.itemSize+c];a.array[(i+1)*a.itemSize+c]=u}}}}return m;}
const clean=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);if(!o.attributes.uv)o.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count*2),2));if(!o.attributes.normal)o.computeVertexNormals();return o};
export const merge=a=>mergeGeometries(a.filter(Boolean).map(clean),false);
