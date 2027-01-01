// Showing new players around: a tour of the workshop, one question on the way out ("where to?"), and a few words at the right moment on the first drives.
import {TRACKS,isOpen} from './tracks.js';
import {BODY} from './parts.js';
import {LESSONS} from './academy.js';
import {wrecked,billOf} from './damage.js';
const $=s=>document.querySelector(s);
// the first open track without a top three finish, and all the open ones
const next=S=>{const o=TRACKS.filter(t=>isOpen(S,t));return[o.find(t=>!(S.won[t.id]<4))||o[o.length-1],o]};
const STEPS=[
 {at:'.view',cat:'cars',side:'in',h:'This is your workshop',t:'Your car stands in the middle. Drag to look around it. Click the hood or a door and it opens.'},
 {at:'.dock.l',side:'r',h:'Everything you can change',t:'The whole car, from the engine to the paint. Each group opens up into its parts.'},
 {at:'.dock.r .sc',cat:'engine',side:'l',h:'Choosing a part',t:'Click a card to open it. It shows the price and what would change on your car: green is better, red is worse.'},
 {at:'.cash',side:'b',h:'Your money',t:'Races, drift events and lessons all pay. Parts you have bought stay yours, even when you take them off.'},
 {at:'.view .vt .tabs',side:'b',h:'Three ways to look',t:'Interior puts you in the driver\'s seat. Body off shows the engine, gearbox and brakes at work.'},
 {at:'.foot',side:'t',h:'What it adds up to',t:'Power, weight, 0 to 60 and grip. Watch these numbers while you try parts.'},
 {at:'.done',cat:'engine',side:'t',h:'When you are finished',t:'Press Done. It closes the shop and asks where you want to drive.'},
 {at:'.bar [data-v=race]',side:'b',h:'Race',t:'25 tracks in five championships. Three top three finishes open the next championship.'},
 {at:'.bar [data-v=drift]',side:'b',h:'Drift',t:'Slide wherever you like for points out of 100. You can borrow a car, so you can start right away.'},
 {at:'.bar [data-v=rec]',side:'b',h:'World Records',t:'Ten wild roads over ice, sand and water. Everybody drives the same car there, and the best times are on a live list.'},
 {at:'.bar [data-v=learn]',side:'b',h:'Academy',t:'A coach teaches you to brake, corner and drift. Short lessons on car parts pay too. The best place to start if you are new.'},
 {at:'.bar [data-v=lab]',side:'b',h:'Test Lab',t:'Build any car for free, let the computer drive it, and compare lap times before you spend money.'},
 {at:'.bar [data-a=settings]',side:'b',h:'Settings',t:'Brake help, picture quality, sounds, camera and crash damage. The button next to it starts this tour again.'}];
export class Tour{
  constructor(U){ this.U=U;this.k=-1;addEventListener('keydown',e=>{if(this.k<0)return;const c=e.code,B=[...this.e.querySelectorAll('.card button')],i=B.indexOf(document.activeElement);e.stopImmediatePropagation();if(c==='Escape')this.stop();else if(c==='ArrowRight'){if(this.k<STEPS.length)this.go(this.k+1)}else if(c==='ArrowLeft')this.go(Math.max(0,this.k-1));else if(c==='Tab')B[(i+(e.shiftKey?B.length-1:1))%B.length]?.focus();else if((c==='Enter'||c==='Space')&&i<0)B[0]?.click();else return;e.preventDefault()},true);
    // on the first step the car itself can be turned and opened; everything else waits
    for(const n of['pointerdown','mousedown','click','wheel'])addEventListener(n,e=>{if(this.k<0||e.target.closest?.('#tour'))return;const r=this.box;if(STEPS[this.k]?.side==='in'&&r&&e.clientX>r[0]&&e.clientX<r[2]&&e.clientY>r[1]+40&&e.clientY<r[3])return;e.stopImmediatePropagation();e.preventDefault()},{capture:true,passive:false}) }
  get on(){return this.k>=0}
  start(){ const U=this.U;if(this.on||U.g.race||U.g.loading||!U.S.cars.length)return;U.close();if(U.tab!=='garage')U.go('garage');const e=this.e=document.createElement('div');e.id='tour';e.innerHTML='<i class="hole"></i><div class="card" role="dialog" aria-label="Tour"></div>';document.body.append(e);e.onclick=q=>{const a=q.target.closest('[data-t]')?.dataset.t;if(a==='next')this.go(this.k+1);else if(a==='back')this.go(this.k-1);else if(a==='end')this.stop();else if(a==='lesson'){this.stop();U.act('lstart',{v:LESSONS[0].id})}else if(a==='race'){this.stop();U.act('gorace',{v:this.first().id})}};this.go(0);this.h=setInterval(()=>this.place(),120) }
  first(){return next(this.U.S)[0]}
  stop(){ if(!this.on)return;this.k=-1;clearInterval(this.h);this.e.remove();const s=this.U.g.set;s.seen={...s.seen,tour:1};this.U.g.saveSet();if(this.U.tab==='garage'){this.U.cat='cars';this.U.render()} }
  go(k){ const U=this.U;this.k=k;const s=STEPS[k],c=this.e.querySelector('.card');if(!s){ // the last card asks for a first drive
      const t=this.first();this.e.classList.add('end');c.innerHTML=`<h2>Ready for a first drive?</h2><p>The first lesson takes a minute and shows you gas, brake and steering. Or go straight to a race: help with braking is on, and the first cup is gentle.</p><div class="b"><button class="btn" data-t="lesson">Take the first lesson</button><button class="btn sec" data-t="race">Race at ${t.name}</button></div><button class="lnk" data-t="end">Stay in the garage</button>`;this.place();c.querySelector('.btn').focus({preventScroll:true});return}
    this.e.classList.remove('end');this.e.classList.toggle('free',s.side==='in');if(s.cat&&U.cat!==s.cat){U.cat=s.cat;U.sel=null;U.render()}
    c.innerHTML=`<h2>${s.h}</h2><p>${s.t}</p><div class="b"><button class="btn" data-t="next">${k===STEPS.length-1?'Finish':'Next'}</button>${k?'<button class="btn sec" data-t="back">Back</button>':''}<span>${k+1} of ${STEPS.length}</span><button class="lnk" data-t="end">Skip the tour</button></div>`;this.place();c.querySelector('.btn').focus({preventScroll:true}) }
  // the hole follows what it points at, whatever the page does
  place(){ const s=STEPS[this.k],h=this.e.querySelector('.hole'),c=this.e.querySelector('.card'),W=innerWidth,H=innerHeight,cw=c.offsetWidth,ch=c.offsetHeight,t=s&&$(s.at),r=t?.getBoundingClientRect();if(!r||!r.width){h.style.cssText=`left:${W/2}px;top:${H/2}px;width:0;height:0`;c.style.left=(W-cw)/2+'px';c.style.top=(H-ch)/2+'px';return}
    const p=s.side==='in'?-14:6,L=Math.max(4,r.left-p),T=Math.max(4,r.top-p),R=Math.min(W-4,r.right+p),B=Math.min(H-4,r.bottom+p);this.box=[L,T,R,B];h.style.cssText=`left:${L}px;top:${T}px;width:${R-L}px;height:${B-T}px`;let x,y;const g=16;if(s.side==='r'){x=R+g;y=T+40}else if(s.side==='l'){x=L-cw-g;y=T+40}else if(s.side==='b'){x=(L+R-cw)/2;y=B+g}else if(s.side==='t'){x=(L+R-cw)/2;y=T-ch-g}else{x=R+g;y=B-ch-60}
    c.style.left=Math.max(12,Math.min(W-cw-12,x))+'px';c.style.top=Math.max(12,Math.min(H-ch-12,y))+'px' }
}
// ---- done with the car: where to? ----
export const Out={
  godrive(){ const S=this.S,c=this.cfg,B=BODY[c.body],mny=n=>'$'+Math.round(n).toLocaleString('en-US');if(!c.engine||!c.trans){this.cat=c.engine?'trans':'engine';this.sel=null;this.render();this.toast(c.engine?'It needs a gearbox before it can drive.':'It needs an engine before it can drive.');return}
    if(wrecked(c.dmg)){this.cat='cars';this.render();this.toast('This car is wrecked. Repair it first.');return}
    const [t,open]=next(S),row=(a,v,h,p)=>`<button data-a="${a}" data-v="${v}"><b>${h}</b><span>${p}</span></button>`;
    this.modal(`<h1>Where to?</h1><p class="lead">The ${B.name} is ready.</p><div class="where">${row('goprac',t.id,'Practice alone','The same track without rivals, to learn its bends')}${row('totab','race','Choose another track',`${open.length} of ${TRACKS.length} are open`)}${row('totab','drift','Drift','Slide for points, in your car or a borrowed one')}${row('totab','rec','World Records','Ten wild roads, a car for each, and a list of the best times')}${row('totab','learn','Academy','Lessons in braking, cornering and drifting')}${row('totab','lab','Test Lab','Try parts for free and compare lap times')}</div>`,`<button class="go" data-a="gorace" data-v="${t.id}"><span>Race at ${t.name}</span><b>${mny(t.purse)} to win</b></button><div class="sub"><button data-a="close">Back to the shop</button></div>`,'Where to drive') },
};
// ---- the first drives: each of these is said once, at the moment it helps ----
const SAY=[
 ['gas',r=>r.state==='grid','Hold W when the lights go out'],
 ['brake',r=>r.state==='race'&&r.coach?.need>.45&&r.car.u>12,'Press S to brake. The red bar says how hard. Brake before the bend, not in it'],
 ['steer',r=>r.state==='race'&&Math.abs(r.T.K[r.car.loc.i])>.008&&r.car.u>8,'Hold A or D through the bend. If the car runs wide, let go of the gas for a moment'],
 ['road',r=>r.state==='race'&&r.car.off>.6&&r.car.speed<9,'Off the road? Press R and you are back on it'],
 ['cam',r=>r.state==='race'&&r.raceT>26,'Press C for another camera. The fifth one is the driver\'s seat'],
 ['hurt',r=>r.dam?.real&&r.dam.h<97&&r.state==='race','Hits bend the car and hurt what is behind the metal. The small car on the right shows what is broken'],
 ['near',r=>r.state==='race'&&r.rivals.some(q=>!q.gone&&Math.hypot(q.x-r.car.x,q.z-r.car.z)<9)&&r.raceT>9,'Leave the others some room. Contact costs you parts and speed'],
 ['x',r=>r.state==='race'&&r.raceT>62,'Press X to see the engine and gearbox work while you drive']];
export class Firsts{ constructor(g){this.g=g;this.w=0;this.s=g.set.seen=g.set.seen||{};const old=(g.save?.races||0)>5;this.L=g.touch?[]:SAY.filter(q=>!this.s['d_'+q[0]]&&(!old||q[0]==='hurt'))}
  step(r,dt){ if(!this.L.length||r.les||r.demo||r.pilot)return;this.w-=dt;if(this.w>0)return;for(const q of this.L)if(q[1](r)){this.s['d_'+q[0]]=1;this.L=this.L.filter(x=>x!==q);this.g.saveSet();r.hud.tip(q[2],6.5);this.w=9;break} } }
