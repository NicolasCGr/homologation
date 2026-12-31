// "Hear it": runs an engine on its own through a start, two blips, a pull through the gears and a lift, so that
// parts can be compared by ear before you pay for them. What the player hears is the same live model as on the track.
import {Audio} from './audio.js';
import {buildSpec} from './perf.js';
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const SH={manual:.40,auto:.26,dct:.09,seq:.075};
export const Listen={
  on:null,
  // the run for this build: [seconds, name, what happens]. Cams get a longer idle, gearboxes more gears
  plan(s,cat){ const L=s.liters||2,quick=Math.max(1.5,Math.min(3.1,2.9-(s.hp||200)/520)),g=cat==='trans'?4:3,P=[[.78,'Starter','crank'],[cat==='cams'?3.2:1.7,'Idle','idle'],[.95,'Blip','blip'],[1.0,'Blip','blip']];for(let i=0;i<g;i++){P.push([quick*(cat==='trans'?.62:1)*(1+i*.22),i?`Gear ${i+1}, full throttle`:'Full throttle','pull',i]);if(i<g-1)P.push([SH[s.tkind]||.35,'Shift','shift',i])}P.push([.35,'Limiter','lim'],[2.5,'Lift off','lift'],[1.5,'Idle','idle']);return P },
  play(cfg,cat,key){ this.stop();Audio.init();if(!Audio.ctx)return;const s=buildSpec(cfg);if(!s.E)return;Audio.setVol(Audio.vol);Audio.space('garage');Audio.view('garage');
    const o=Audio.engine(s,0,1);if(!o)return;const P=this.plan(s,cat),T=P.reduce((a,p)=>a+p[0],0),st={rpm:0,thr:0,boost:0,gear:0,u:0,shiftT:0,slip:0,off:0,brk:0};this.on={o,s,P,T,t:0,k:-1,st,key,cat};this.last=performance.now();const loop=()=>{if(!this.on||this.on.o!==o)return;const n=performance.now(),dt=Math.min(.05,(n-this.last)/1000);this.last=n;this.step(dt);if(this.on)this.h=requestAnimationFrame(loop)};this.h=requestAnimationFrame(loop);this.change?.() },
  // how the engine moves at time t: used by the sound, by the machinery on screen and by the small display
  step(dt){ const R=this.on,s=R.s,q=R.st;R.t+=dt;let t=R.t,i=0;while(i<R.P.length&&t>R.P[i][0]){t-=R.P[i][0];i++}if(i>=R.P.length){this.stop();return}
    const[d,name,k,g]=R.P[i],x=t/d,top=s.redline,lo=top*.42;if(i!==R.k){R.k=i;R.r0=q.rpm;R.name=name;if(k==='shift')Audio.change(s,2,3,.9)}
    q.shiftT=0;if(k==='crank'){q.rpm=235;q.thr=0;q.gear=-1}else if(k==='idle'){q.gear=-1;q.thr=0;const from=Math.min(R.r0,s.idle*1.9);q.rpm=s.idle+(from-s.idle)*Math.exp(-t*3.2)}
    else if(k==='blip'){const up=.20+.05*Math.min(2,s.E.cyl/8);q.thr=t<up?1:0;const pk=top*.62;q.rpm=t<up?R.r0+(pk-R.r0)*ss(0,1,t/up):s.idle+(pk-s.idle)*Math.exp(-(t-up)*4.2)}
    else if(k==='pull'){q.gear=g;q.thr=1;const a=g?R.r0:Math.max(R.r0,s.idle*1.3);q.rpm=a+(top-a)*(1-Math.pow(1-x,g?1.25:1.12));q.u=(q.rpm/top)*(14+g*13)}
    else if(k==='shift'){q.gear=g+1;q.thr=1;q.shiftT=.1;q.dir=1;q.rpm=top+(top*.70-top)*ss(0,.9,x)}
    else if(k==='lim'){q.thr=1;q.rpm=top+60+30*Math.sin(t*90)}
    else if(k==='lift'){q.thr=0;q.rpm=s.idle*1.5+(top-s.idle*1.5)*Math.exp(-t*1.25);q.u*=1-dt*.5}
    q.boost+=((q.thr>.4?1:0)-q.boost)*Math.min(1,dt/Math.max(.05,q.thr>.4?(s.tau||.2)*(1.5-.8*q.rpm/top)+.05:.16));
    Audio.drive(R.o,q,dt,0,'asphalt');this.tick?.(R.t/R.T,R.name,k==='crank'?0:q.rpm,top) },
  // the machinery on screen turns with it
  lend(rig){ const q=this.on.st,r=rig.st;r.rpm=Math.max(120,q.rpm);r.thr=q.thr;r.boost=q.boost;r.gear=Math.min(Math.max(0,q.gear),(rig.s.gears?.length||1)-1);r.u=q.u;r.shiftT=q.shiftT;r.psi=(rig.s.maxPsi||0)*q.boost*q.thr;r.brk=0;r.steer=0;r.idle=0;r.auto=0;rig.idle=0;rig.auto=0;return r },
  stop(){ const R=this.on;if(!R)return;cancelAnimationFrame(this.h);this.on=null;Audio.stop(R.o);this.change?.() },
};
