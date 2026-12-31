import {show as dirtOn} from './dirt.js';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {FinalPass,BlurPass,BackPass,GRADE} from './post.js';
import {Stage,Thumbs} from './stage.js';
import {Scout} from './scout.js';
import {gfx} from './gfx.js';
import {UI} from './ui.js';
import {Loading,prepare,Guard} from './ready.js';
import {goalOf} from './challenges.js';
import {Intro} from './intro.js';
import {Listen} from './listen.js';
import {Race} from './race.js';
import {Input} from './input.js';
import {Audio} from './audio.js';
import {buildSpec} from './perf.js';
import {trimCars} from './car.js';
import {buildWorld} from './world.js';
import {wrecked} from './damage.js';
import {loadLocal,loadSet,saveSet,fresh,Cloud,store} from './save.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],tick=()=>new Promise(r=>setTimeout(r,16));
const boot=async(t,p)=>{$('#bootP').textContent=t;$('#bootB').style.setProperty('--p',p*100+'%');await tick()};
const g=window.game={canvas:$('#gl'),ui:$('#ui'),set:loadSet(),save:loadLocal()||fresh(),race:null,touch:matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches,scale:1,H:800,
  aspect(){return innerWidth/innerHeight}, saveSet(){saveSet(this.set)},
  quality(){const q=this.set.quality;return q==='auto'?(this.touch||this.set.low?1:2):Math.max(0,Math.min(3,+q||0))},
  // one picture setting: from the preset, or what the player chose instead
  gfx(k){return gfx(this.set,this.quality(),k)},
  applyQuality(){this.scale=1;this.gv=null;this.gkey='';this.applyGfx()},
  pkey(){return [this.gfx('aa'),this.gfx('fx'),this.gfx('blur')>0].join()},
  // most settings work at once, the rest at the next start
  applyGfx(){ const G=k=>this.gfx(k),key=this.pkey();if(dirtOn.on!==!!G('dirt')){dirtOn.on=!!G('dirt');const c=this.stage?.car;c?.userData.setDirt?.(this.stage.cfg||{})}if(this.comp&&this.ck!==key)this.dropPost();if(this.post&&this.ck!==key)this.setPost(...this.post);this.stage?.garage?.shadow?.(G('sh'));if(this.stage){this.stage.garage.on=!!G('ref');this.stage.dirty=3}this.race?.u?.shadows?.(G('sh'));if(this.scout?.scene){if(this.scout.env!==G('env')&&!this.race){this.scout.drop();if(this.scout.on)this.scout.want(this.scout.next)}else this.scout.u?.shadows?.(G('sh'))}if(this.race?.puffs)this.race.dens=G('smoke');this.pw=0;this.resize() },
  dropPost(){ const c=this.comp;if(!c)return;for(const p of c.passes)p.dispose?.();for(const t of[c.renderTarget1,c.renderTarget2]){t.depthTexture?.dispose();t.dispose()}c.dispose();this.comp=this.rp2=this.mb=this.bk=null },
  // Keep the frame rate up: ease the resolution first and the detail last. A screen that is locked to 30 frames is left alone.
  govern(dt,cpu){ const f=this.fr||(this.fr=[]);f.push(dt);this.cp=(this.cp||0)+cpu;if(f.length<=50)return;const a=f.slice().sort((x,y)=>x-y)[25],c=this.cp/f.length,G=this.gv||(this.gv={a0:0,from:1,hold:0,k:20,slow:0});f.length=0;this.cp=0;if(G.hold>0){G.hold--;return}
    if(a>.0235){ if(!G.a0){G.a0=a;G.from=this.scale}
      if(this.scale>.5){this.scale=Math.max(.5,this.scale*.86);this.resize()}
      else if(a>G.a0*.93){const t=c>=.010&&this.quality()>1;if(t){this.set.low=1;this.saveSet()}this.scale=G.from;this.resize();G.a0=0;G.hold=t?1:G.k*=2}
      else if(a>.030&&this.quality()>1&&++G.slow>1){this.set.low=1;this.saveSet();this.scale=.8;this.resize();G.a0=G.slow=0} }
    else{ G.a0=G.slow=0;if(a<.0125&&this.scale<1){this.scale=Math.min(1,this.scale*1.08);this.resize()} } },
  toggleMute(){this.set.vol=this.set.vol>0?0:.7;Audio.setVol(this.set.vol);this.saveSet()},
  resize(){ const r=this.renderer;if(!r)return;const pr=Math.max(.5,Math.min(2,devicePixelRatio||1)*this.gfx('res')*this.scale),w=innerWidth,h=innerHeight;if(this.pw!==w||this.ph!==h||this.pp!==pr){this.pw=w;this.ph=h;this.pp=pr;r.setPixelRatio(pr);r.setSize(w,h,false);if(this.comp){this.comp.setPixelRatio(pr);this.comp.setSize(w,h)}}this.H=h*pr;if(this.stage)this.stage.layout(w,h);if(this.scout)this.scout.layout(w,h,this.scout.ins||[0,0,0,0]);if(this.race&&this.race.camera){this.race.camera.aspect=w/h;this.race.camera.updateProjectionMatrix()} },
  setPost(scene,cam,K){ const GX=.56; this.post=[scene,cam,K];this.exp=K?K.exp:GX;this.renderer.toneMappingExposure=this.exp;this.useComp=!!this.gfx('fx');this.ck=this.pkey();if(!this.useComp)return;if(!this.comp){const aa=this.gfx('aa'),rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:aa>2&&(devicePixelRatio||1)>=1.75&&this.gfx('res')>.9&&this.set.gfx.aa===undefined&&this.quality()<3?2:aa});if(this.gfx('blur')>0)rt.depthTexture=new THREE.DepthTexture(4,4);this.comp=new EffectComposer(this.renderer,rt);
    // only one of the two pictures is drawn into with smooth edges and depth, the other just carries the effects
    {const a=this.comp.renderTarget1;a.depthTexture=null;a.samples=0;a.depthBuffer=false}this.rp=new RenderPass(scene,cam);this.bl=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.3,.55,1.0);this.comp.addPass(this.rp);if(this.gfx('blur')>0){this.comp.addPass(this.mb=new BlurPass());this.comp.addPass(this.bk=new BackPass())}this.comp.addPass(this.bl);this.comp.addPass(this.fin=new FinalPass());this.pw=0;this.resize()}this.seatG=null;Object.assign(this.fin.g,GRADE,K?{sat:.93,con:.10,lift:.10,vig:.16,sharp:.16,...(K.grade||{})}:{sharp:.10,film:1,vig:.10});this.rp.scene=scene;this.rp.camera=cam;this.bl.strength=K?(K.night?.38:K.volcano?.42:.16):.14;this.bl.threshold=K&&K.night?.85:1.05;this.bl.radius=.55 },
  // prepare every material for the picture it will really be drawn into, before the race appears. Only what this camera can see: the seat has a light of its own, and the whole world would be prepared a second time for it
  async warm(scene,cam,say){ const r=this.renderer,a=r.getRenderTarget();try{r.setRenderTarget(this.useComp&&this.comp?this.comp.readBuffer:null);const L=[];scene.traverse(o=>{if(o.material&&o.layers.test(cam.layers))L.push(o)});const M=r.compile({traverse:f=>L.forEach(f),traverseVisible(){}},cam,scene);r.setRenderTarget(a);
    // wait until the graphics card has all the materials ready. Some may be gone by then, when you have already moved on to another page
    const n=M.size,t0=performance.now();for(;;){for(const m of M){const p=r.properties.get(m).currentProgram;if(!p||p.isReady())M.delete(m)}if(!M.size||performance.now()-t0>9000)break;if(say)await say(n-M.size,n);await new Promise(f=>setTimeout(f,12))}if(say)await say(n,n)}catch(e){r.setRenderTarget(a)} },
  // in the driver's seat the car around you is a second layer on top of the world
  draw(scene,cam){ scene.userData.pre?.(this.renderer,scene,cam,scene.userData.noMirror);const f=this.fp,r=this.renderer;if(this.useComp&&this.comp){if(f&&!this.rp2){this.rp2=new RenderPass(scene,f);this.rp2.clear=false;this.rp2.clearDepth=true;const o=this.rp2.render.bind(this.rp2);this.rp2.render=(...a)=>{const s=a[0].shadowMap.autoUpdate;a[0].shadowMap.autoUpdate=false;o(...a);a[0].shadowMap.autoUpdate=s};this.comp.insertPass(this.rp2,this.mb?3:1)}if(this.rp2){this.rp2.enabled=!!f;if(f){this.rp2.scene=scene;this.rp2.camera=f}}this.comp.readBuffer=this.comp.renderTarget2;this.comp.writeBuffer=this.comp.renderTarget1;{const g=this.fin.g;if(f&&!this.seatG){this.seatG=[g.vig,g.sharp];g.vig+=.26;g.sharp*=.6}else if(!f&&this.seatG){[g.vig,g.sharp]=this.seatG;this.seatG=null}}if(this.mb){const R=this.race,on=this.mb.enabled=!!R&&cam===R.camera&&!R.paused;if(on)this.mb.aim(cam,R.near(),this.dt||.016,[0,.45,1][this.gfx('blur')]);this.bk.enabled=!!(on&&f)}this.comp.render()}else{r.render(scene,cam);if(f){const a=r.autoClear,s=r.shadowMap.autoUpdate;r.autoClear=false;r.shadowMap.autoUpdate=false;r.clearDepth();r.render(scene,f);r.autoClear=a;r.shadowMap.autoUpdate=s}} },
  // the track you were looking at in the menu is the one you drive on: it is built once and handed over, and handed back afterwards
  async takeWorld(def,T){ const s=this.scout,sh=this.gfx('sh');if(s?.busy)try{await s.busy}catch(e){}if(s?.has(def)){const W=s.give();W.userData.shadows(sh);return W}s?.drop();return buildWorld(T,this.gfx('env'),this.renderer,{sh,ref:this.gfx('ref'),ultra:this.quality()>2}) },
  giveWorld(def,T,W,ok){ if(ok&&!this.lost&&this.scout&&this.quality()>0)this.scout.adopt(def,T,W);else W.userData.dispose() },
  async startRace(o){ if(this.loading)return;if(wrecked(o.cfg.dmg)&&this.save.cars.includes(o.cfg)){this.save.cur=this.save.cars.indexOf(o.cfg);this.U.go('garage');this.U.act('cat',{v:'cars'});this.U.toast('This car is wrecked. Repair it before the next drive.');return}this.loading=1;Listen.stop();this.stage.leave();this.scout.on=false;document.getElementById('veil').classList.remove('on');this.U.tg=null;document.getElementById('tags').innerHTML='';Audio.init();Audio.setVol(this.set.vol);const t=o.ch?[o.ch.name,goalOf(o.ch,this.set.metric),o.def.place]:o.lesson?[o.lesson.name,o.lesson.goal,'']:[o.def.name,o.def.place,o.def.tip],L=new Loading(this.ui,{def:o.def,text:t,field:o.mode==='career'||o.ch?.kind==='pass',keys:!this.touch&&(this.save.races||0)<4});await tick();await tick();trimCars(new Set([o.cfg.body]));this.stage.rest();const r=new Race(this,o);
    try{await r.load((...a)=>L.step(...a),(R,s)=>prepare(this,R,s));if(this.lost)throw new Error('the graphics card stopped');$('.load')?.remove();this.race=r;this.fr=[];this.gv=null;document.body.classList.toggle('touchy',this.touch)}catch(e){console.error(e);try{r.destroy()}catch(e){console.error(e)}this.fp=null;this.loading=0;if(!this.lost){this.setPost(this.stage.scene,this.stage.camera);this.U.toast('That track did not load. Try it again.');this.U.render()}}this.last=performance.now();this.loading=0 },
  endRace(){ if(!this.race)return;const r=this.race;this.race=null;this.fp=null;try{r.destroy()}catch(e){console.error(e)}trimCars(new Set([this.stage.cfg?.body]));this.setPost(this.stage.scene,this.stage.camera);this.renderer.shadowMap.needsUpdate=true;this.stage.dirty=3 },
  quitRace(){ const r=this.race,U=this.U;if(r&&r.mode==='lab'&&U.labBest){U.lab.ghost={cfg:U.labBest.cfg,trace:U.labBest.trace,rec:U.labBest.rec};U.run(r.cfg,U.labBest.t);U.labBest=null;U.lab.view='runs'}this.endRace();U.go({lab:'lab',drift:'drift',lesson:'learn',challenge:'chal'}[r.mode]||'race') },
  pause(on){ if(!this.race)return;this.race.paused=on;if(on){Audio.setVol(0);this.U.settings(true)}else{this.U.close();Audio.setVol(this.set.vol);Input.clear();this.last=performance.now()} },
  showResult(r){ if(r.mode==='career')this.U.result(r);else if(r.mode==='drift')this.U.driftDone(r);else if(r.mode==='lesson')this.U.lessonEnd(r);else if(r.ch)this.U.chalEnd(r);else this.U.practiceEnd(r);Audio.setVol(this.set.vol*.35) },
};
(async()=>{ try{
  await boot('Starting the 3D engine',.15);
  const r=g.renderer=new THREE.WebGLRenderer({canvas:g.canvas,antialias:!g.gfx('fx')&&g.gfx('aa')>0,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.NeutralToneMapping;r.info.autoReset=true;r.localClippingEnabled=true;r.setClearColor('#121314',1);
  g.guard=new Guard(g);Audio.levels(g.set);
  try{await Promise.race([document.fonts.load('600 40px Archivo'),new Promise(f=>setTimeout(f,2500))])}catch(e){}
  await boot('Setting up the lights',.4);g.stage=new Stage(g);await g.stage.load();g.thumbs=new Thumbs(g);g.scout=new Scout(g);Input.init();g.applyGfx();
  await boot('Wheeling out the cars',.7);const U=g.U=new UI(g);g.resize();g.setPost(g.stage.scene,g.stage.camera);
  addEventListener('resize',()=>g.resize());
  // Offer to install as a desktop app where the Claude desktop app supports it
  (async()=>{try{const d=await window.claude?.use?.('desktop');if(d&&d.install&&await d.install.state()==='available')g.desk=d}catch(e){}})();
  Cloud.init(s=>{ if(s.t>g.save.t&&(s.cars.length||s.races)){g.save=s;store.skip=1;try{localStorage.setItem('crank-camber-save',JSON.stringify(s))}catch(e){}if(!g.race&&!g.loading){U.close();U.go('garage');U.toast('Loaded your saved garage.')}} });
  U.go('garage');window.booted=1;await boot('Ready',1);{const q=+g.set.intro,I=q?new Intro(g):null;if(I&&await I.open(q===1))g.intro=I}$('#boot').classList.add('gone');setTimeout(()=>$('#boot')?.remove(),500);
  g.last=performance.now();
  // the clock moves on whatever happens in a frame, so that a mistake can never speed the game up or stop it
  const loop=t=>{ requestAnimationFrame(loop);if(g.hold||g.lost)return;const c=+g.set.cap;if(c&&t-g.last<1000/c-3)return;const dt=(t-g.last)/1000;g.last=t;try{g.step(dt,t);g.guard.ok()}catch(e){g.guard.bad(e)} };
  g.step=(dt,t)=>{ dt=Math.max(0,Math.min(.1,dt));g.dt=dt; const R=g.race,t0=performance.now();
    if(R){ R.frame(dt);if(g.race){g.draw(R.scene,R.camera);
        // keep the frame rate up by easing the resolution
        if(!R.paused&&g.set.quality==='auto'&&g.set.gfx.res===undefined&&!g.set.cap&&R.state==='race')g.govern(dt,(performance.now()-t0)/1000) } }
    else if(g.intro){if(!document.hidden){g.thumbs.step();g.intro.frame(dt)}}
    else if(!g.loading&&!document.hidden){ const mo=$('#modal').classList.contains('on');g.thumbs.step();if(U.tab==='starter'||!g.scout.on||!g.scout.scene){if((U.tab==='race'||U.tab==='drift'||U.tab==='chal'&&!U.chObj.pad)&&!g.scout.scene&&!g.scout.failed)return;if(U.tab==='lab'&&U.lab.view==='runs'&&g.sk&&!g.thumbs.q.length)return;g.sk=1;g.stage.frame(dt);U.frame();g.stage.pre();g.draw(g.stage.scene,g.stage.camera)}else{r.shadowMap.autoUpdate=true;g.scout.frame(dt);g.draw(g.scout.scene,g.scout.cam)}
      if(g.set.quality==='auto'&&g.set.gfx.res===undefined&&!mo&&!g.set.cap)g.govern(dt,(performance.now()-t0)/1000) } };
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.race&&!g.race.paused&&!g.race.fin)g.pause(true);if(document.hidden&&Audio.master)Audio.setVol(0);else if(!g.race?.paused)Audio.setVol(g.set.vol)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&g.race?.paused){e.stopPropagation();g.pause(false)}else if(e.key==='Escape'&&!g.race&&$('#modal').classList.contains('on')){U.close();U.render()}},true);
  requestAnimationFrame(loop);
}catch(e){console.error(e);$('#bootP').textContent='The 3D view could not start. This game needs WebGL 2. '+e.message} })();
