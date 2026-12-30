// The opening. Your own car in the dark, lit by one long lamp that travels over it, then the name.
// Any key turns the ignition: the engine starts, the garage lights strike, and the camera walks back to where the game begins.
import * as THREE from 'three';
import {Audio} from './audio.js';
import {buildSpec} from './perf.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(x,a,b)=>x<a?a:x>b?b:x,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI;
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// one black studio with a long soft lamp, a thin cold one and a low one behind the car
function studio(r){ const s=new THREE.Scene(),L=(w,h,c,k,p,at)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(...at);s.add(m)};s.background=new THREE.Color(0);
  L(1.5,13,'#fff4e6',15,[0,5,0],[0,0,0]);L(.22,12,'#cfe2ff',16,[4.4,3.2,0],[0,.6,0]);L(5,.5,'#ffffff',5,[0,1.7,-8],[0,.7,0]);L(14,.10,'#dfe9ff',2.2,[0,.5,9],[0,.5,0]);
  const p=new THREE.PMREMGenerator(r),t=p.fromScene(s,.012,.1,40);p.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t }
export class Intro{
  constructor(g){ this.g=g;this.t=0;this.mode='film';this.cam=new THREE.PerspectiveCamera(26,1,.05,60);this.P=new THREE.Matrix4();this.lv=0 }
  // waits for the car, then takes the garage lights down
  async open(title){ const g=this.g,st=g.stage,t0=performance.now();while((!st.car||st.pend)&&performance.now()-t0<9000)await new Promise(f=>setTimeout(f,30));if(!st.car)return false;
    this.rt=studio(g.renderer);const G=st.garage;this.lamps=G.group.children.filter(o=>o.isMesh&&o!==G.floor).map(o=>({o,m:o.material,c:o.material.color.clone()}));this.key=G.key.intensity;this.fk=G.floorMat.lightMapIntensity;this.light(0);
    if(title||still())this.mode='title';const d=this.d=document.createElement('div');d.id='intro';d.innerHTML=`<div class="wm" role="heading" aria-level="1">Homologation</div><p>The approval a car needs before it may race. Yours starts out as an empty shell.</p><div class="ft"><button class="st">${g.touch?'Tap to start':'Press any key to start'}</button><button class="lnk op" data-a="settings">Settings</button></div>`;document.body.append(d);document.body.classList.add('opening');g.ui.inert=true;
    this.kd=e=>{if(this.mode==='go'||document.getElementById('modal').classList.contains('on')||e.metaKey||e.ctrlKey||e.altKey||/^(Tab|Shift|Meta|Control|Alt|CapsLock|Fn|F\d+)/.test(e.key)||e.key==='Enter'&&e.target.closest?.('.op'))return;e.preventDefault();e.stopPropagation();this.go()};
    addEventListener('keydown',this.kd,true);d.addEventListener('click',e=>{if(e.target.closest('.op')){g.U.settings();return}this.go()});
    if(this.mode==='title')this.name();return true }
  name(){ if(this.nm)return;this.nm=1;this.nt=0;this.d.classList.add('nm') }
  // 0 dark studio, 1 the garage as it always is
  light(k){ const st=this.g.stage,G=st.garage,s=st.scene;this.lv=k;for(const{o,m,c}of this.lamps){o.visible=k>.004;m.color.copy(c).multiplyScalar(k)}G.key.intensity=this.key*k;st.props.dim(k);G.floorMat.lightMapIntensity=this.fk*k;const on=k>.02;s.environment=on?G.env:this.rt.texture;s.environmentIntensity=on?k:1;if(on)s.environmentRotation.set(0,0,0);st.dirty=2 }
  // the head and tail lamps of the car
  beam(k){ const m=this.g.stage.car?.userData.mats;if(!m)return;const S=(n,a,b)=>{if(m[n])m[n].emissiveIntensity=mix(a,b,k)};S('drl',1.5,3.4);S('taill',.75,1.6);S('proj',0,5);S('reflect',0,2.2);S('bulb',.2,6) }
  // four shots. Each gives where the camera is, what it looks at, its lens, where the lamp stands, and how bright the picture is
  shot(t){ const u=this.g.stage.car.userData,W=u.W||.95,h=u.hl||2.2,L=[3.9,3.5,3.7],cut=(x,d)=>ease(x/.35)*ease((d-x)/.28);let i=0,x=t;while(i<3&&x>L[i])x-=L[i++];
    if(i<3&&this.mode==='film'){const q=x/L[i],f=cut(x,L[i]);
      if(i===0)return{p:V(mix(1.75,1.35,q),mix(.50,.46,q),h+mix(1.35,1.15,q)),l:V(mix(W*.75,W*.35,q),.52,h-.45),fov:25,z:mix(-1.15,.55,ease(q)),k:f};
      if(i===1)return{p:V(-W-mix(1.75,1.55,q),mix(.72,.62,q),mix(-h*.30,-h*.72,q)),l:V(-W*.55,.42,mix(-h*.42,-h*.70,q)),fov:27,z:mix(1.25,-.10,ease(q)),k:f};
      return{p:V(mix(1.9,1.3,q),mix(1.15,.92,q),-h-mix(1.75,2.05,q)),l:V(0,.60,-h+.35),fov:28,z:mix(.95,-.85,ease(q)),k:f} }
    // the name: the whole car from the side and front, low, with the lamp passing every nine seconds
    if(this.mode==='film'){this.mode='title';this.t0=t-x;this.name()}const y=t-(this.t0||0),s=(y%9)/9,wide=this.cam.aspect>1.1,a=.98+.05*Math.sin(y*.11),r=wide?7.9:8.2;
    return{p:V(Math.sin(a)*r,wide?.92:1.35,Math.cos(a)*r),l:V(0,wide?.10:.02,.1),fov:wide?30:Math.min(84,2*Math.atan(.325/this.cam.aspect)*180/PI),z:mix(-1.55,1.55,s),k:ease(y/.9),sweep:s} }
  frame(dt){ const g=this.g,st=g.stage,c=this.cam;if(!st.car)return;if(g.post?.[1]!==c)g.setPost(st.scene,c);const w=innerWidth,h=innerHeight;c.aspect=w/h;if(this.mode!=='go')st.turn=0;st.frame(dt);
    if(this.mode!=='go'){ this.t+=dt;const s=this.shot(this.t);c.fov=s.fov*(c.aspect<1&&this.mode==='film'?1.5:1);c.position.copy(s.p);c.lookAt(s.l);c.updateProjectionMatrix();c.updateMatrixWorld();st.scene.environmentRotation.set(0,0,still()?.35:s.z);g.renderer.toneMappingExposure*=Math.max(.0001,s.k)*1.5;
      // the letters catch the same lamp as the car
      if(s.sweep!==undefined&&this.d)this.d.style.setProperty('--s',(still()?50:mix(-25,125,s.sweep)).toFixed(1)+'%');this.last={p:c.position.clone(),q:c.quaternion.clone(),P:c.projectionMatrix.clone(),z:s.z,k:s.k};st.dirty=1 }
    else this.run(dt);
    st.garage.mirror(st.scene,c);g.renderer.shadowMap.autoUpdate=false;g.renderer.shadowMap.needsUpdate=true;g.draw(st.scene,c);if(this.done)this.end() }
  go(){ if(this.mode==='go')return;const g=this.g;this.name();this.mode='go';this.t=0;{const s=g.stage;if(s.mode==='car'&&!s.sitTo){s.goal=[.62,.15,6.7,.56,0,0];s.a=.62;s.e=.15}s.turn=.05}this.was=this.last||{p:this.cam.position.clone(),q:this.cam.quaternion.clone(),P:this.cam.projectionMatrix.clone(),z:0,k:1};this.d.classList.add('out');removeEventListener('keydown',this.kd,true);Audio.init();Audio.setVol(g.set.vol);
    this.s=buildSpec(g.stage.cfg);this.st={rpm:235,thr:0,boost:0,gear:-1,u:0,shiftT:0,slip:0,off:0};if(Audio.ctx&&this.s.E){Audio.space('garage');Audio.view('garage');this.snd=Audio.engine(this.s,0,1)} }
  // ignition: starter, it catches, the lights strike, one blip, and the camera walks back
  run(dt){ const g=this.g,st=g.stage,c=this.cam,E=!!this.s.E,q0=still();this.t+=dt;const t=this.t,ct=E&&!q0?.78:.12;this.motor(dt);
    const x=t-ct;let k=0;if(x>0)k=q0?ease(x/.5):x<.05?.45:x<.13?0:x<.19?.7:x<.28?.12:mix(.35,1,ease((x-.28)/.55));if(k!==this.lv)this.light(k);if(E)this.beam(clamp(x/.12,0,1));
    const a=ease((x-(q0?-1:.30))/(q0?.01:1.75)),W=this.was,s=st.camera;s.updateMatrixWorld();c.position.lerpVectors(W.p,s.position,a);c.quaternion.slerpQuaternions(W.q,s.quaternion,a);if(this.lv<=.02){st.scene.environmentRotation.set(0,0,W.z)}
    const A=W.P.elements,B=s.projectionMatrix.elements,O=c.projectionMatrix.elements;for(let i=0;i<16;i++)O[i]=mix(A[i],B[i],a);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.updateMatrixWorld();g.renderer.toneMappingExposure*=mix(mix(1.5,1,clamp(k,0,1))*Math.max(W.k,ease(t/.3)),1,a);
    if(!this.ui&&x>(q0?.1:1.45)){this.ui=1;document.body.classList.remove('opening');g.ui.inert=false}if(a>=1)this.done=1 }
  motor(dt){ const o=this.snd;if(!o)return;const s=this.s,q=this.st;this.mt=(this.mt||0)+(o.s?dt:0);const t=this.mt,top=s.redline;if(t<.75)q.rpm=235;else{const b=t-1.5;q.thr=b>0&&b<.32?1:0;q.rpm=b<0?s.idle*(1+1.0*Math.exp(-(t-.75)*3)):b<.32?mix(s.idle*1.1,top*.62,ease(b/.32)):s.idle+(top*.62-s.idle)*Math.exp(-(b-.32)*3.2)}q.boost+=(q.thr-q.boost)*Math.min(1,dt*5);Audio.drive(o,q,dt,0,'asphalt');
    if(t>4.2&&o.out&&!this.fd){this.fd=1;o.out.gain.setTargetAtTime(0,Audio.ctx.currentTime,.7)}if(t>7.5){Audio.stop(o);this.snd=null} }
  end(){ const g=this.g,st=g.stage;this.light(1);g.setPost(st.scene,st.camera);g.intro=null;this.d.remove();st.dirty=3;this.rt.dispose();st.scene.environment=st.garage.env;st.scene.environmentIntensity=1;
    // the engine idles on for a moment, then somebody turns the key back
    const n0=performance.now();let l=n0;const f=()=>{const n=performance.now(),dt=Math.min(.1,(n-l)/1000);l=n;if(!g.race)this.beam(1-ease(((n-n0)/1000-3.4)/1.2));st.dirty=1;if(this.snd&&!this.snd.live)this.snd=null;this.motor(dt);if((n-n0<4800||this.snd)&&!g.race&&!g.loading)setTimeout(f,33);else{if(this.snd)Audio.stop(this.snd);this.beam(0)}};f() }
}
