// Getting ready: everything a drive needs is on the graphics card before the lights go out, and the loading screen says what is happening.
// Also what happens when something goes wrong: a frame that fails, or a graphics card that runs out of room.
import * as THREE from 'three';
import {trackSvg} from './ui.js';
import {gutMats} from './damage.js';
import {hullOf} from './xray.js';
const $=s=>document.querySelector(s),tick=()=>new Promise(f=>setTimeout(f,0)),frame=()=>new Promise(f=>{let d=0;const g=()=>{if(!d){d=1;f()}};requestAnimationFrame(g);setTimeout(g,60)});
// ---- the loading screen ----
const STAGES=[['road','Road and scenery',.24],['car','Your car',.14],['seat','Driver\'s seat',.10],['field','The other cars',.16],['pics','Pictures',.12],['mats','Materials and light',.12],['cams','Five cameras',.08],['sound','Sounds',.04]];
export class Loading{
  constructor(ui,o){ this.L=STAGES.filter(s=>o.field||s[0]!=='field');const t=this.L.reduce((a,s)=>a+s[2],0);let p=0;this.at={};for(const s of this.L){this.at[s[0]]=[p/t,s[2]/t];p+=s[2]}this.k=-1;
    ui.innerHTML=`<div class="load">${trackSvg(o.def,'var(--ink)',560,420,5,'var(--acc)','')}<div><h1></h1><p class="lead"></p><p class="tip"></p><div class="bar_" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i id="ldB"></i></div><p id="ldP" aria-live="off"><span>Loading</span><b>0%</b></p><ul class="stg">${this.L.map(s=>`<li data-s="${s[0]}">${s[1]}</li>`).join('')}</ul>${o.keys?`<table class="ldk" aria-label="Controls">${[['<kbd>W</kbd> <kbd>S</kbd>','Gas, brake'],['<kbd>A</kbd> <kbd>D</kbd>','Steer'],['<kbd>Space</kbd>','Handbrake'],['<kbd>C</kbd>','Camera'],['<kbd>R</kbd>','Back on the road']].map(q=>`<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('')}</table>`:''}</div></div>`;
    ['h1','.lead','.tip'].forEach((q,i)=>{const e=$('.load '+q);e.textContent=o.text[i]||'';e.hidden=!o.text[i]});this.last=0 }
  // stage, what is being done, how much of the stage is done
  async step(s,text,k=0){ const a=this.at[s];if(!a)return;const i=this.L.findIndex(q=>q[0]===s),p=Math.min(1,a[0]+a[1]*k),b=$('#ldB'),n=performance.now(),moved=i!==this.k;if(b){b.style.width=(p*100).toFixed(1)+'%';const e=$('#ldP');e.firstChild.textContent=text;e.lastChild.textContent=Math.round(p*100)+'%';b.parentNode.setAttribute('aria-valuenow',Math.round(p*100));if(moved){this.k=i;document.querySelectorAll('.stg li').forEach((l,j)=>l.className=j<i?'ok':j===i?'on':'')}}
    if(moved||n-this.last>40){await frame();await tick();this.last=performance.now()} }
}
// ---- pictures, materials and one real frame from every camera ----
const isT=x=>x&&x.isTexture&&!x.isRenderTargetTexture&&!x.isDepthTexture&&(x.image||x.source?.data);
function pictures(root,extra=[]){ const T=new Set(),M=new Set(),see=v=>{if(isT(v))T.add(v)};root.traverse(o=>{for(const m of[].concat(o.material||[],o.customDepthMaterial||[]))if(m&&!M.has(m)){M.add(m);for(const k in m)if(m[k]&&typeof m[k]==='object')see(m[k]);if(m.uniforms)for(const k in m.uniforms)see(m.uniforms[k]?.value)}});for(const U of extra)for(const k in U||{})see(U[k]?.value);return[...T] }
export async function prepare(g,R,step){ const r=g.renderer,S=R.scene,cam=R.camera,all=!g.lite,px=new Uint8Array(4),gl=r.getContext(),done=()=>{r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
  // what hides for now (the detailed rivals, the see-through machinery) is prepared as well
  const gut=new THREE.Group();if(R.dam)for(const m of gutMats()){const o=new THREE.Mesh(new THREE.PlaneGeometry(.01,.01),m);o.castShadow=o.receiveShadow=true;o.visible=false;gut.add(o)}S.add(gut);gut.position.copy(R.mesh.position);
  if(R.dam)for(const m of[R.mesh,...(R.rivals||[]).map(r=>r.far)])if(m?.userData.I){hullOf(m.userData);await step('car','Putting your car together',1)}
  const hid=[];S.traverse(o=>{if(!o.visible&&o.name!=='ghost'){hid.push(o);o.visible=true}});
  const T=pictures(S,[R.u.U,R.mesh.userData.DU]);let t0=performance.now();for(let i=0;i<T.length;i++){try{r.initTexture(T[i])}catch(e){}if(performance.now()-t0>14){await step('pics',`Caching pictures, ${i+1} of ${T.length}`,(i+1)/T.length);t0=performance.now()}}
  const mats=(a,b)=>(n,m)=>step('mats',`Caching materials, ${n} of ${m}`,a+(b-a)*n/Math.max(1,m));
  await g.warm(S,cam,mats(0,.6));for(const o of hid)o.visible=false;
  const st=R.state,c0=R.cam,names=['behind the car','far behind','on the hood','at the bumper','from the driver\'s seat'];
  if(R.cab&&all){R.state='race';R.cam=4;R.setCam(0,1);if(R.fp){await g.warm(S,cam,mats(.6,.75));await g.warm(S,R.cam2,mats(.75,1))}R.setFP(0)}
  if(all){ R.state='race';for(let i=0;i<5;i++){await step('cams',`Caching camera ${i+1} of 5, ${names[i]}`,i/5);R.cam=i;R.setCam(0,1);
      // the first time nothing is left out, not even what is behind the camera
      const cull=[];if(!i||R.fp)S.traverse(o=>{if(o.frustumCulled){cull.push(o);o.frustumCulled=false}});if(!i)for(const o of hid)if(!R.mesh.getObjectById(o.id))o.visible=true;g.draw(S,cam);done();for(const o of cull)o.frustumCulled=true;for(const o of hid)o.visible=false}
    R.setFP(0) }
  else{g.draw(S,cam)}
  S.remove(gut);for(const o of gut.children)o.geometry.dispose();
  R.state=st;R.cam=c0;R.camA=undefined;R.shake=0;for(const o of hid)o.visible=false }
// ---- when something goes wrong ----
export class Guard{
  constructor(g){ this.g=g;this.n=0;this.seen=new Set();this.times=[];const c=g.canvas;c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost()});c.addEventListener('webglcontextrestored',()=>{setTimeout(()=>this.back(),30)}) }
  ok(){ if(this.n)this.n=0 }
  // one frame did not work. The game goes on; a view that keeps failing is left, and at last the drive itself
  bad(e){ const g=this.g,k=String(e?.message);if(!this.seen.has(k)){this.seen.add(k);console.error(e)}const n=++this.n,R=g.race,U=g.U;
    if(R){ if(R.fin&&R.ft>4.5&&!$('#modal').classList.contains('on'))return this.leave();
      if(n===3){try{R.setView(0);R.xr&&R.toggleX();R.setFP(0)}catch(e){}g.fp=null;U.toast('That view had a problem, so the camera is behind the car again.')}
      if(n===40)this.leave() }
    else if(n===4&&g.scout?.on){g.scout.fail()}
    else if(n===30){try{g.setPost(g.stage.scene,g.stage.camera);U.go('garage')}catch(e){}} }
  leave(){ this.n=0;try{this.g.quitRace()}catch(e){console.error(e);this.g.loading=0;try{this.g.U.close();this.g.U.go('garage')}catch(e){}}this.g.U.toast('That drive had a problem and was ended. Your car and money are safe.') }
  sheet(h,p,btn){ let e=$('#lost');if(!e){e=document.createElement('div');e.id='lost';document.body.append(e)}e.innerHTML=`<div role="alertdialog" aria-label="${h}"><h1>${h}</h1><p>${p}</p>${btn?'<button class="btn">Reload the game</button>':'<div class="bar_ run"><i></i></div>'}</div>`;const b=e.querySelector('button');if(b)b.onclick=()=>location.reload() }
  lost(){ const g=this.g;g.lost=1;this.again=g.race&&!g.race.fin?g.race.o:null;this.sheet('Getting the picture back','The graphics card ran out of room. Your game is saved.');clearTimeout(this.h);this.h=setTimeout(()=>{if(g.lost)this.sheet('The picture did not come back','Your game is saved. Reload to go on where you were.',1)},9000) }
  // the card is back, but empty. What was made on it is made again, with less detail so that it lasts
  async back(){ const g=this.g,r=g.renderer,n=performance.now();clearTimeout(this.h);this.times=this.times.filter(t=>n-t<240000);this.times.push(n);const easy=this.times.length>1;
    try{ if(g.quality()>1||easy){if(easy)g.set.quality='0';else if(g.set.quality==='auto')g.set.low=1;else g.set.quality='1';g.set.gfx={}}g.scale=Math.min(g.scale,.8);g.saveSet();
      if(g.race){const R=g.race;g.race=null;R.lostW=1;try{R.destroy()}catch(e){console.error(e)}}g.loading=0;g.fp=null;g.scout?.drop();$('#modal').classList.remove('on');$('#modal').innerHTML='';
      await g.stage.relight();g.dropPost();g.applyGfx();g.setPost(g.stage.scene,g.stage.camera);r.shadowMap.needsUpdate=true;g.stage.dirty=4;g.lost=0;$('#lost')?.remove();
      const o=this.again;this.again=null;if(o){await g.startRace(o)}else g.U.go(g.U.tab==='starter'?'garage':g.U.tab||'garage');g.U.toast('The graphics card ran out of room. Detail is lower now, and you can raise it in Settings.') }
    catch(e){console.error(e);this.sheet('The picture did not come back','Your game is saved. Reload to go on where you were.',1)} }
}
