// A drone view of the selected track, flown behind the race and drift menus.
import {disposeCar} from './car.js';
import * as THREE from 'three';
import {getTrack,surface} from './track.js';
import {buildWorld} from './world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export class Scout{
  constructor(g){this.g=g;this.on=false;this.id='';this.cam=new THREE.PerspectiveCamera(58,1,.2,4200);this.s=0;this.p=V(0,0,0);this.l=V(0,0,0)}
  want(def){ this.next=def;if(this.id===def.id&&this.scene){this.on=true;this.post();return}const v=document.getElementById('veil');v.classList.add('on');clearTimeout(this.h);this.h=setTimeout(async()=>{if(this.next!==def||this.g.race||this.g.loading)return;try{await this.build(def)}catch(e){console.error(e);this.on=false}if(this.next===def)requestAnimationFrame(()=>requestAnimationFrame(()=>v.classList.remove('on')))},this.scene?240:120) }
  async build(def){ const n=this.job=(this.job||0)+1,g=this.g,T=getTrack(def),q=Math.min(1,g.gfx('env'));this.env=g.gfx('env');const W=await buildWorld(T,q,g.renderer,{sh:Math.min(2,g.gfx('sh')),ref:g.gfx('ref')&&g.quality()>1});if(n!==this.job||this.next&&this.next!==def||g.race||g.loading){W.userData.dispose();return}this.drop();this.T=T;const S=this.scene=new THREE.Scene(),u=this.u=W.userData;this.W=W;S.add(W);S.fog=u.fog;S.environment=u.env;S.environmentIntensity=1;this.id=def.id;this.s=T.L*.06;this.first=1;this.post();await g.warm(S,this.cam);if(n===this.job&&this.scene===S&&!g.race&&!g.loading)this.on=true }
  post(){this.g.setPost(this.scene,this.cam,this.u.K)}
  at(s,h,o=0){const T=this.T,x=((s/T.ds)%T.N+T.N)%T.N,i=x|0,f=x-i,j=T.wrap(i+1),L=A=>A[i]+(A[j]-A[i])*f;const d=L(T.D)*.4+o;return V(L(T.X)+L(T.TZ)*d,L(T.Y)-surface(d,L(T.BK),T.hw)+h,L(T.Z)-L(T.TX)*d)}
  frame(dt){ const c=this.cam,K=this.u.K,sp=K.city||K.lanterns?17:26;this.s+=sp*dt;const t=this.s,h=(K.city?5.2:6.4)+2.6*Math.sin(t*.0042);const p=this.at(t,h,Math.sin(t*.006)*this.T.hw*.45),l=this.at(t+34,1.6);const k=this.first?1:Math.min(1,dt*2.2);this.first=0;this.p.lerp(p,k);this.l.lerp(l,k);c.position.copy(this.p);c.up.set(0,1,0);c.lookAt(this.l);this.u.update(dt,c.position);this.u.follow(this.l.x,this.l.y,this.l.z) }
  layout(w,h,ins){const[l,t,r,b]=ins;const c=this.cam;c.aspect=w/h;c.setViewOffset(w,h,(r-l)/2,(b-t)/2*.5,w,h);c.updateProjectionMatrix()}
  drop(){ if(!this.scene)return;this.u?.dispose();this.scene=null;this.id='';this.on=false }
}
