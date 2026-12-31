// A drone view of the selected track, flown behind the race and drift menus. The track it shows is the one the race then uses.
import * as THREE from 'three';
import {getTrack,surface} from './track.js';
import {buildWorld} from './world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),veil=on=>document.getElementById('veil').classList.toggle('on',on);
export class Scout{
  constructor(g){this.g=g;this.on=false;this.id='';this.cam=new THREE.PerspectiveCamera(58,1,.2,4200);this.s=0;this.p=V(0,0,0);this.l=V(0,0,0)}
  want(def){ this.next=def;this.failed=false;if(this.id===def.id&&this.scene){this.on=true;veil(false);this.post();return}this.on=false;veil(true);clearTimeout(this.h);this.h=setTimeout(async()=>{if(this.next!==def||this.g.race||this.g.loading)return;try{await(this.busy=this.build(def));this.busy=null}catch(e){this.busy=null;console.error(e);if(this.next===def)this.fail()}if(this.next===def)requestAnimationFrame(()=>requestAnimationFrame(()=>veil(false)))},this.scene?240:120) }
  // no picture of the track is better than a menu that hangs: the garage stands in for it
  fail(){ this.failed=true;this.on=false;try{this.drop()}catch(e){}const g=this.g;g.setPost(g.stage.scene,g.stage.camera);g.renderer.shadowMap.needsUpdate=true;g.stage.dirty=3;veil(false) }
  set(def,T,W){ this.T=T;const S=this.scene=new THREE.Scene(),u=this.u=W.userData;this.W=W;S.add(W);S.fog=u.fog;S.environment=u.env;S.environmentIntensity=1;this.id=def.id;this.env=this.g.gfx('env');this.ref=this.g.gfx('ref');this.s=T.L*.06;this.first=1 }
  async build(def){ const n=this.job=(this.job||0)+1,g=this.g,T=getTrack(def),stale=()=>n!==this.job||this.next!==def||g.race||g.lost;
    // the old track goes first, so that there are never two of them on the graphics card
    this.drop();const W=await buildWorld(T,g.gfx('env'),g.renderer,{sh:g.gfx('sh'),ref:g.gfx('ref'),ultra:g.quality()>2});if(stale()){W.userData.dispose();return}this.set(def,T,W);g.stage.rest();const S=this.scene;if(g.loading)return;this.post();await g.warm(S,this.cam);if(n===this.job&&this.scene===S&&this.next===def&&!g.race&&!g.loading)this.on=true }
  has(def){return !!this.scene&&this.id===def.id&&this.env===this.g.gfx('env')&&this.ref===this.g.gfx('ref')}
  // hand the track to the race, and take it back when the race is over
  give(){ const W=this.W;this.scene.remove(W);this.scene=this.W=this.u=null;this.id='';this.on=false;return W }
  adopt(def,T,W){ this.job=(this.job||0)+1;this.drop();this.set(def,T,W);this.on=false }
  post(){this.g.setPost(this.scene,this.cam,this.u.K)}
  at(s,h,o=0){const T=this.T,x=((s/T.ds)%T.N+T.N)%T.N,i=x|0,f=x-i,j=T.wrap(i+1),L=A=>A[i]+(A[j]-A[i])*f;const d=L(T.D)*.4+o;return V(L(T.X)+L(T.TZ)*d,L(T.Y)-surface(d,L(T.BK),T.hw)+h,L(T.Z)-L(T.TX)*d)}
  frame(dt){ const c=this.cam,K=this.u.K,sp=K.city||K.lanterns?17:26;this.s+=sp*dt;const t=this.s,h=(K.city?5.2:6.4)+2.6*Math.sin(t*.0042);const p=this.at(t,h,Math.sin(t*.006)*this.T.hw*.45),l=this.at(t+34,1.6);const k=this.first?1:Math.min(1,dt*2.2);this.first=0;this.p.lerp(p,k);this.l.lerp(l,k);c.position.copy(this.p);c.up.set(0,1,0);c.lookAt(this.l);this.u.update(dt,c.position);this.u.follow(this.l.x,this.l.y,this.l.z) }
  layout(w,h,ins){const[l,t,r,b]=ins;const c=this.cam;c.aspect=w/h;c.setViewOffset(w,h,(r-l)/2,(b-t)/2*.5,w,h);c.updateProjectionMatrix()}
  drop(){ if(!this.scene)return;this.u?.dispose();this.scene=this.W=this.u=null;this.id='';this.on=false }
}
