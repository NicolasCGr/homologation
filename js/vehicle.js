// Player car dynamics: a two-axle model with load transfer, tire slip, gearbox, boost lag, brake heat and downforce.
import {G,RHO,HP,SIDEG,torqueAt,psiAt,muAxle,lateral,onSurface,gripMap} from './perf.js';
import {locate} from './track.js';
import {slideStep,slideChar,initSlide,bend} from './slide.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
// how much of its grip a tire gives at this slip (1 is the peak). Dragged right across the road it only scrubs, and holds clearly less than rolling
const shape=x=>{const a=Math.abs(x),q=Math.sin(1.5*Math.atan(1.732*a))*(a>2.4?1-.14*ss(2.4,6,a):1);return x<0?-q:q};
const RAD=Math.PI/180;
// SIDE: side grip on the track against the figure in the parts list. TRAIL: how much of the turning is kept when you brake into a bend with everything pressed
export const SIDE=SIDEG,TRAIL=.86,KEY={more:1.25,plus:.16,calm:.85,look:.8,edge:3,rel:5,rel0:8.5,use:.4,weak:.5,damp:14};
export const ESC={see:.5,edge:1.3,a:.90,b:1.02,cut:5,brk:2.2,max:.8};
export const BRK={bite:1.08};
// On gravel, snow and sand a car goes round the bend a little sideways: b always, t more on the gas, br more on the brakes, h a lot with the handbrake. k: how fast it gets there
export const LOOSE={k:2.6,b:.07,t:.10,br:.07,h:.42};
// a car without a scratch
const FINE={aF:1,aR:1,gf:1,gr:1,lockK:1,respK:1,pull:0,brkK:1,pow:1,coolK:1,drag:0,box:1,miss:0};
export const GROUND={gravel:{mu:.62,dr:1.2},ice:{mu:.30,dr:.6},grass:{mu:.52,dr:1.6},sand:{mu:.50,dr:2.6},snow:{mu:.40,dr:1.8},ash:{mu:.50,dr:2.4},concrete:{mu:.92,dr:.1},asphalt:{mu:.98,dr:0},cobble:{mu:.84,dr:.2},salt:{mu:.76,dr:.6}};
export class Vehicle{
  // Driving with grip: races, the test lab and the driving lessons.
  // A tire has one budget. What it spends on braking or pulling is gone for cornering, and past its peak it only screams and gives less.
  // Racing drivers live on the edge of that budget: all of it into the brakes on the straight, then they let the pedal come up exactly
  // as fast as they turn the wheel, so the sum never changes (trail braking). Your keys only say on and off, so the hands and the foot
  // in here do that part: steering asks for a share of the grip in the bend, never for more wheel than the front tires can use.
  grip(dt,inp){
    const s=this.s,T=this.T,o=this.opt,L=s.wb,a=L*(1-s.front),b=L*s.front; this.time+=dt;
    const lc=this.loc,u=this.u,au=Math.abs(u);
    // --- surface ---
    const hw=T.hw,ad=Math.abs(lc.d); let g=1,dr=0,ls=0; this.kerb=0;
    // tracks made of more than one thing: what is under the car right now
    if(this.gk){const i=lc.i,j=T.wrap(i+1),f=lc.f,A=this.gk;g=A[i]+(A[j]-A[i])*f;ls=T.LS[i]+(T.LS[j]-T.LS[i])*f;dr=T.DR[i]+(T.DR[j]-T.DR[i])*f;this.su=T.SU[i];if(this.su===8)dr+=u*u*.0045}
    const offness=T.def.theme==='pad'?0:ss(hw+.3,hw+1.6,ad); if(offness>0){ g+=(Math.min(this.ground.mu,g*.94)-g)*offness; dr=Math.max(dr,this.ground.dr*offness);if(this.gk)ls=Math.max(ls,.8*offness) }this.ls=ls;
    if(ad>hw-.5&&ad<hw+1&&Math.abs(lc.k)>.004) this.kerb=1; this.off=offness;
    if(offness>.6&&u>5) this.offT+=dt;
    const wet=offness>.5?0:this.wet,tc=this.h>0?1-ss(.02,.16,this.h):1; // tc: how much of the car stands on its wheels
    // --- loads: braking leans the car on its front tires, that is why it turns in better on the brakes ---
    const cs=Math.sin(this.psi)*lc.tx+Math.cos(this.psi)*lc.tz,dm=this.dm||FINE;
    const D=.5*RHO*u*u,loadK=clamp(1+u*u*lc.kv/G+u*u*lc.k*Math.sin(lc.bank)/G,.3,2.3),tr=s.mass*this.ax*s.h/L;
    const Ff=Math.max(150,(s.mass*G*s.front*loadK+(D*s.clF+s.fF)*dm.aF-tr)*tc),Fr=Math.max(150,(s.mass*G*(1-s.front)*loadK+(D*s.clR+s.fR)*dm.aR+tr)*tc);
    const bump=(this.kerb&&!s.bump?.95:1),mf=muAxle(s,Ff,1,wet)*g*bump*(1+.05*s.bal)*dm.gf,mr=muAxle(s,Fr,0,wet)*g*bump*(1-.05*s.bal)*dm.gr;
    const lean=tr>0?0:-tr*.60,Cf=mf*(Ff-lean*.5)*SIDE,Cr=mr*(Fr+lean)*SIDE,FxFm=mf*Ff*1.12,FxRm=mr*Fr*1.12; // the most each axle can hold, sideways and lengthways
    const aCap=Math.max(1.2,Math.min(Cf/s.front,Cr/(1-s.front)*.97)/s.mass);this.aCap=aCap;
    // --- hands ---
    const lock=(.60+(s.lockA||0)*.0052)*dm.lockK,kLock=Math.tan(lock)/L*(s.rws?1.24:1),kGrip=aCap/Math.max(16,u*u),kMax=Math.min(kLock,kGrip);
    this.bendy=1;if(inp.k!==undefined)this.steerN=clamp(inp.k/kMax,-1,1);
    else{ let tgt=clamp(inp.steer,-1,1);
      // letting go: the hands unwind the wheel, quickly on a straight and gently while the road still bends that way
      let rate=5.4*clamp(1.15-au/160,.62,1);if(inp.steer*this.steerN<0)rate=8.5;else if(!inp.steer){rate=KEY.rel0;if(!inp.analog&&au>8&&o.keys!==0){const w=T.wrap(lc.i+Math.round(au*.12/T.ds)),same=T.K[w]*Math.sign(this.steerN)/kMax;rate+=(KEY.rel-KEY.rel0)*ss(.10,.45,same)}}rate*=s.resp**.5*dm.respK;
      // a key is all or nothing. On a straight at speed nobody throws the wheel over, so the hands ask for as much as the road ahead needs and some more
      if(!inp.analog&&tgt&&au>14&&o.keys!==0){ let k=0,x=0,i=lc.i;const sg=Math.sign(tgt),far=6+au*.42;while(x<far){k=Math.max(k,T.K[i]*sg);x+=T.LD[i];i=T.wrap(i+1)}
        // the edge of the road ahead: whoever is about to run out of it gets all the wheel there is
        const vl=(Math.sin(this.psi)*lc.tz-Math.cos(this.psi)*lc.tx)*u+(Math.cos(this.psi)*lc.tz+Math.sin(this.psi)*lc.tx)*this.v,dp=(lc.d+vl*KEY.look)*-sg,out=ss(hw-KEY.edge,hw-.6,dp);
        const calm=KEY.calm+(1-KEY.calm)*ss(44,14,au),nd=k/kMax*KEY.more+KEY.plus;tgt*=clamp(Math.max(calm,nd,out),0,1);this.bendy=ss(.2,.75,Math.max(k/kMax,out)) }
      this.steerN=(this.steerN||0)+clamp(tgt-(this.steerN||0),-rate*dt,rate*dt) }
    // a bent front end pulls to one side, and it has to be held against
    const q=dm.pull&&!inp.hold?clamp(this.steerN+dm.pull*ss(3,14,au),-1,1):this.steerN,aq=Math.abs(q);
    // --- feet ---
    let thr=inp.thr,brk=inp.brk;
    // Stability control, the way road and GT cars have it: you steer into the bend, but the front tires cannot carry this speed around it.
    // It takes the gas back and brakes just enough for the car to come round inside the road that is left
    this.escOn=0;if(o.esc&&inp.k===undefined&&!inp.hold&&au>7&&aq>.25&&offness<.9&&T.def.theme!=='pad'){ const sg=Math.sign(q);let k=0,x=0,i=lc.i;const far=4+au*ESC.see;while(x<far){k=Math.max(k,T.K[i]*sg);x+=T.LD[i];i=T.wrap(i+1)}
      if(k>.0025){ const vo=-sg*((Math.sin(this.psi)*lc.tz-Math.cos(this.psi)*lc.tx)*u+(Math.cos(this.psi)*lc.tz+Math.sin(this.psi)*lc.tx)*this.v),room=Math.max(.6,hw-ESC.edge+lc.d*sg),kk=k/(1+k*Math.min(room,3)*.5);
        const need=(u*u*kk+(vo>0?vo*vo/(2*room):0))/aCap;if(need>ESC.a){thr*=clamp(1-(need-ESC.a)*ESC.cut,0,1);if(need>ESC.b)brk=Math.max(brk,clamp((need-ESC.b)*ESC.brk,0,ESC.max));this.escOn=clamp((need-ESC.a)*3,0,1)} } }
    // reverse: stop first, then keep holding the brake for a moment (or press it again)
    if(u<.5&&(u<-.5||Math.abs(this.v)<.8)&&brk>.1&&thr<.1&&!inp.hold){ this.revT+=dt; if((o.auto&&this.revT>.6)||(this.brkUp&&this.revT>.02)||this.askR>0) this.rev=1 } else if(!this.rev) this.revT=0;
    this.brkUp=brk<.05&&au<.5?1:brk>.1&&u>1?0:this.brkUp; if(thr>.1||inp.hold){this.rev=0;this.brkUp=0} if(this.rev&&u>1) this.rev=0;
    this.thr+=(thr-this.thr)*Math.min(1,dt*14); this.brk+=(brk-this.brk)*Math.min(1,dt*(brk>this.brk?13:16));
    // --- brakes ---
    const BK=o.abs?BRK.bite:1; // the player's brakes bite harder than real ones: easier to judge on a screen
    const fade=1-.5*ss(.78,1.35,this.bt),cap=(FxFm+FxRm)*BK*.96;let X=0,bf=0,bR=0;this.absOn=0;
    if(inp.hold){bf=s.brake*.6;bR=s.brake*.4}
    else if(!this.rev&&this.brk>.004&&au>.05){ let want=this.brk*s.brake*fade*dm.brkK*(o.abs?1.40:1);const sh=clamp(Ff/(Ff+Fr)+(s.bb-.62)*.6,.35,.85);
      if(o.abs){ // trail braking: the more you turn, the more of the pedal comes up
        const top=cap*Math.sqrt(Math.max(.10,1-Math.pow(TRAIL*aq,2)));if(want>top){want=top;if(aq<.3)this.absOn=1}X=want/cap;bf=want*sh;bR=want*(1-sh) }
      else{ bf=want*s.bb;bR=want*(1-s.bb);X=Math.min(1,want/cap) } }
    this.trail=X*aq;
    // --- engine and gearbox ---
    const G0=s.gears[this.gear]*s.fd, wrpm=au/s.r*G0*30/Math.PI;
    if(this.shiftT>0) this.shiftT-=dt;
    const spin=Math.max(this.spinF,this.spinR);
    const lr=clamp(s.redline*(s.launch?.55:.42),1800,s.launch?5200:4400);
    let trpm=Math.max(s.idle,wrpm*(1+spin*.5)); if(this.gear===0&&!this.rev) trpm=Math.max(trpm,s.idle+(lr-s.idle)*this.thr);
    if(inp.hold) trpm=s.idle+(lr*1.05-s.idle)*thr;
    if(this.shiftT>0&&this.dir>0) trpm*=.98;
    this.rpm+=(trpm-this.rpm)*Math.min(1,dt*(this.shiftT>0?16:26)); const lim=this.rpm>s.redline+40; if(this.rpm>s.redline+120) this.rpm=s.redline+120-Math.random()*160;
    const wantB=this.thr>.4?1:0; this.boost+=(wantB-this.boost)*Math.min(1,dt/Math.max(.03,wantB?s.tau*(1.3-.6*this.rpm/s.redline):.12));
    this.psi_b=s.boosted?psiAt(s,this.rpm)*this.boost*Math.max(.05,this.thr):0;
    const hot=this.temp>1?clamp(1-(this.temp-1)*1.1,dm===FINE?.66:.40,1):1;
    let tq=torqueAt(s,this.rpm,this.boost)*this.thr*hot*(dm.miss?0:dm.pow); if(lim) tq=0;
    const P=tq*this.rpm*Math.PI/30;
    this.nosOn=0; if(inp.nos&&this.nos>0&&this.thr>.6&&this.shiftT<=0&&u>5){ tq+=Math.min(s.nos/(Math.max(2500,this.rpm)*Math.PI/30),s.nos/250); this.nos-=dt;this.nosOn=1; }
    const eb=(1-this.thr)*(.05+.10*this.rpm/s.redline)*s.tq*(u>1?1:0);
    if(o.esc&&u>8){ const ex=Math.abs(this.drift||0)-1.05; if(ex>0) tq*=1-clamp(ex*1.7,0,.85); }
    let Fd=this.shiftT>0?0:(tq-eb)*G0*s.eff/s.r; if(this.rev) Fd=-Math.min(s.mass*3,s.tq*s.gears[0]*s.fd*.5/s.r)*this.brk*ss(-9,-6,u);
    if(inp.hold) Fd=0;
    this.temp+=((.35+P/(s.cool*dm.coolK*HP)*.95+(1-dm.coolK)*.35)-this.temp)*dt*(.022+.05*(1-dm.coolK));if(this.temp>1.9)this.temp=1.9;
    // --- pull: only what the bend leaves over. Straighten the wheel and there is more ---
    const ayU=Math.min(1,Math.abs(this.ay)/aCap),use=Math.max(ayU,(KEY.use+(1-KEY.use)*(this.bendy??1))*aq*Math.min(1,u*u*kMax/aCap));
    const inside=1-(1-s.lock)*.42*ayU*(.6+.4*s.roll); // open diff: the light inside wheel sets the limit
    let xf=0,xr=0,capF=1,capR=1;
    const dF=Fd*s.driveF,dR=Fd*(1-s.driveF); this.spinF*=1-dt*9;this.spinR*=1-dt*9; this.tc=0;
    // a car with little power cannot upset its tires in a bend, so it keeps pulling; a strong one has to be held back
    const mild=.93-KEY.weak*ss(.95,.30,Math.abs(Fd)/(s.mass*aCap));
    const put=(f,m,front)=>{ if(f<=0){return Math.max(f,-m*.5*Math.sqrt(Math.max(.1,1-use*use*.9)))} const lat=o.tcs?Math.sqrt(Math.max(.07,1-Math.pow(use,2)*mild)):1; const mm=m*inside*lat*(o.tcs?.97:1);
      if(f<=mm) return f; const over=clamp(f/mm-1,0,1.4); if(o.tcs){ this.tc=1; if(front)this.spinF=Math.max(this.spinF,.05+over*.05); else this.spinR=Math.max(this.spinR,.05+over*.05); return mm; }
      const sp=clamp(over,0,1); if(front){this.spinF=Math.max(this.spinF,sp);capF*=1-.5*sp}else{this.spinR=Math.max(this.spinR,sp);capR*=1-.42*sp} return mm*(1-.16*sp); };
    xf+=put(dF,FxFm,1); xr+=put(dR,FxRm,0);
    if(bf||bR){ const sg=Math.sign(u)||0;let lk=0;
      if(!o.abs&&!inp.hold){ const lf=Math.sqrt(Math.max(.1,1-ayU*ayU*.86));if(bf>FxFm*lf){bf=FxFm*.8;capF*=.25;lk=1} if(bR>FxRm*lf){bR=FxRm*.8;capR*=.3;lk=1} }
      this.lk=lk;xf-=bf*sg;xr-=bR*sg; this.bt+=(bf+bR)*au*dt/(2.7e6*s.heat); } else this.lk=0;
    this.bt=Math.max(.1,this.bt-dt*(.025+.0014*au)*(this.bt+.1));
    // handbrake: the rear wheels stand still and are dragged over the road, so they push against the way the car moves, whichever way it points
    const vR=this.v-b*this.r,VR=Math.hypot(u,vR);this.lockR=inp.hb&&VR>.3?1:0;if(this.lockR){xr=-FxRm*.66*u/VR;capR*=.42}
    const uF=Math.min(1,Math.abs(xf)/(xf*u<0?FxFm*BK:FxFm)),uR=Math.min(1,Math.abs(xr)/(xr*u<0?FxRm*BK:FxRm)),eF=Math.sqrt(Math.max(.06,1-uF*uF)),eR=Math.sqrt(Math.max(.06,1-uR*uR));
    // --- the wheel: which slip angle gives the push this bend needs, plus what it takes to swing the nose round ---
    const pk=s.pk*(wet?1.25:1)*(this.gk?1+.9*ls:g<.8?1.5:1),pkR=pk*.80,den=Math.max(2.2,au);
    const ayD=q*Math.min(aCap*Math.min(eF,eR*1.02),u*u*kLock),rd=ayD/Math.max(4,au)*Math.sign(u||1)+(ls>.02&&u>5?LOOSE.k*ls*(this.v/au+q*ls*((LOOSE.b+LOOSE.t*this.thr+LOOSE.br*this.brk)*(.3+.7*(this.bendy??1))+(inp.hb?LOOSE.h:0)))*ss(5,10,u)*(1-.35*ss(22,48,u))*tc:0); // on loose ground the tail hangs out, on purpose
    const kr=(o.esc?7.5:5.5)*s.turn*s.resp**.5,need=(s.mass*ayD*s.front+s.Iz*kr*(rd-this.r)/L)/Math.max(200,Cf*eF*capF),y=clamp(need,-.985,.985);
    let ds=Math.atan2(this.v+a*this.r,den)+pk*Math.tan(Math.asin(y)/1.5)/1.732;
    { const k=ss(3,8,au);ds=q*Math.min(lock,Math.atan(kMax*L)*1.05)*(1-k)+ds*k } // walking pace: just turn the wheel
    ds=clamp(ds,-lock,lock);this.steer+=clamp((ds-this.steer)*Math.min(1,dt*26*s.resp),-6*dt,6*dt);
    // --- tires sideways ---
    const af=Math.atan2(this.v+a*this.r,den)-this.steer*clamp(u*2,-1,1),ar=Math.atan2(vR,den);
    const yf=-Cf*shape(af/pk)*eF*capF, yr=this.lockR?-FxRm*mix(.38,.66,ss(.15,.7,Math.abs(vR)/VR))*clamp(vR/VR*3.2,-1,1):-Cr*shape(ar/pkR)*eR*capR;
    this.slip=Math.max(ss(1.05,2.2,Math.abs(af/pk)),ss(1.05,2.1,Math.abs(ar/pkR)),this.spinR>.25||this.spinF>.25?.7:0,this.lockR*.8,this.lk?1:0)*(au>4||Math.abs(this.v)>3?1:0);
    this.drift=ar/pkR;this.work=Math.min(1,Math.hypot(Math.max(uF,uR),shape(Math.abs(af/pk)))); // how close the tires are to their limit
    const cd=Math.cos(this.steer),sd=Math.sin(this.steer);
    const cda=(s.cda+dm.drag-(this.brk<.05&&this.thr>.8&&ayU<.3?s.drs:0))*(1-(this.draft||0)*.38);
    const gx=-G*lc.slope*cs*tc, gb=G*Math.sin(lc.bank)*cs*tc;
    const Fx=xf*cd-yf*sd+xr-Math.sign(u)*(.5*RHO*cda*u*u+s.mass*(.12+dr*Math.min(1,au/4))*tc)*Math.min(1,au*2);
    const Fy=yf*cd+xf*sd+yr;
    let ax=Fx/s.mass+gx, ay=Fy/s.mass+gb;
    // --- turning ---
    let M=a*(yf*cd+xf*sd)-b*yr;
    M+=s.Iz*(o.esc?2.4+5*this.trail+KEY.damp*ss(12,40,au)*(1-.55*ls):.6)*(rd-this.r)*tc-s.Iz*this.r*.12; // on the brakes the car swings in: the light tail helps it round
    { const ex=clamp(Math.abs(ar)/pkR-(o.esc?1.0:1.35),0,1.6); if(u>5&&!this.lockR) M+=s.Iz*Math.sign(ar)*ex*(o.esc?4.2:2.0); }
    this.u+=(ax+this.v*this.r)*dt; this.v+=(ay-this.u*this.r)*dt; this.r+=M/s.Iz*dt;
    if(!thr&&!this.rev&&Math.abs(this.u)<.25&&Math.abs(this.v)<.6){this.u=0} if(inp.hold){this.u=0;this.v=0;this.r=0}
    // walking pace: the car follows its front wheels. Only when it really rolls that slowly, not when it slides sideways at speed
    const rk=this.u*Math.tan(this.steer)/L,w0=ss(1.5,5.5,this.rev?this.u:au),sd_=Math.abs(this.v-b*rk),w=sd_>.35?1-(1-w0)*(1-ss(.5,2.2,sd_))*Math.min(1,dt*7):w0; this.r=rk+(this.r-rk)*w; this.v=b*rk+(this.v-b*rk)*w;
    this.ax+=(ax-this.ax)*Math.min(1,dt*9*s.resp); this.ay+=(this.u*this.r-this.ay)*Math.min(1,dt*12);
  }
  // --- automatic gearbox ---
  auto(dt,inp){ const s=this.s,o=this.opt;
    if(o.auto&&!this.rev&&this.shiftT<=0&&!inp.hold&&s.up){ const g=this.gear,top=s.gears.length-1; const at=k=>Math.abs(this.u)/s.r*s.gears[k]*s.fd*30/Math.PI;
      this.limT=this.thr>.5?Math.max(0,(this.limT||0)+(this.rpm>s.redline-30?dt:-dt*.25)):0; // spinning tires can hold the engine at the limiter just below the shift point
     
      if(g<top&&(at(g)>s.up[g]||this.limT>.15||(at(g)>s.up[g]*.74&&this.thr<.35&&this.brk<.05&&Math.abs(this.ay)<3))&&this.spinR<.4) this.shiftTo(g+1);
      else if(g>0&&at(g-1)<s.up[g-1]*(this.brk>.2?.84:this.thr>.5?.78:.60)) this.shiftTo(g-1); }
    if(this.rev) this.gear=0;
  }
  // drift help: 0 off, 1 light, 2 full
  help(l){this.opt.dh=l;this.aid=[0,.55,.8][l]??0}
  constructor(spec,T,opt={}){
    spec=onSurface(spec,T.def);this.s=spec;this.T=T;this.opt={tcs:1,abs:1,esc:1,auto:1,drift:0,...opt};this.loose=T.def.surf?1:0;this.ch=slideChar(spec);this.w=0;this.trg=0;
    this.wet=T.def.wet||0;this.gk=opt.drift?null:gripMap(spec,T);this.su=T.SU?T.SU[0]:0;this.ls=0;this.ground=GROUND[opt.ground||'grass']||GROUND.grass;
    this.help(opt.dh??2);
    this.loc={i:0,full:1};this.reset(0,0);
    this.crashes=0;this.hits=0;this.offT=0;this.dist=0;this.vtop=0;this.time=0;this.nos=spec.nosSec;this.temp=.55;this.bt=.15;
    this.ev=[];
  }
  reset(i,d,v=0){
    const T=this.T; i=T.wrap(i); this.x=T.X[i]+T.TZ[i]*d;this.z=T.Z[i]-T.TX[i]*d;this.psi=Math.atan2(T.TX[i],T.TZ[i]);
    this.u=v;this.v=0;this.r=0;this.gear=0;this.rpm=this.s.idle;this.boost=0;this.steer=0;this.shiftT=0;this.ax=0;this.ay=0;
    this.thr=0;this.brk=0;this.spinF=0;this.spinR=0;this.slip=0;this.roll=0;this.pitch=0;this.heave=0;this.wa=0;this.kerb=0;this.off=0;this.wallT=0;this.lockR=0;this.rev=0;
    this.w=0;this.trg=0;this.lift=0;this.revT=0;this.steerN=0;this.sd=0;this.catch=0;this.nt=0;this.hk=0;this.pw=0;this.S=null;this.axb=0;this.ayb=0;this.kerb=0;this.h=0;this.hv=0;this.airT=0;this.sus=0;this.susV=0;this.how='';this.loc.i=i;this.loc.full=0;/* near i, and nowhere else: another part of the road may pass right over or under this one */locate(T,this.x,this.z,this.loc);this.y=this.loc.y;this.sl=this.loc.slope;
    if(v>1&&this.s.Fg){ this.gear=this.s.Fg[clamp(v|0,0,149)]||0; }
  }
  get speed(){return Math.hypot(this.u,this.v)}
  // the player's own lever: nothing here or anywhere else moves it for them. A press during a shift is remembered, not lost
  ask(d){ if(this.opt.auto)return;const top=this.s.gears.length-1;if(this.rev){if(d>0&&this.u>-3)this.rev=0;return}if(this.shiftT>0){this.ask_=clamp((this.ask_||0)+d,-2,2);return}if(d<0&&this.gear===0&&Math.abs(this.u)<1)this.askR=.5;this.shiftTo(clamp(this.gear+d,0,top)) }
  asked(dt){ if(this.askR>0)this.askR-=dt;if(this.ask_&&this.shiftT<=0){const d=Math.sign(this.ask_);this.ask_-=d;this.ask(d)} }
  shiftTo(g){ g=clamp(g,0,this.s.gears.length-1); if(g===this.gear||this.shiftT>0) return; this.dir=g>this.gear?1:-1; this.gear=g; this.limT=0; this.shiftT=this.s.shift*(this.dm?.box||1); this.ev.push(['shift',this.dir]); }
  maxSteer(){ const s=this.s,v=Math.max(3,Math.abs(this.u)); return Math.min(.60,s.wb*lateral(s,v,this.wet)*1.02/(v*v)+s.pk*1.05); }
  step(dt,inp){
    const s=this.s,T=this.T,o=this.opt,lc=this.loc;
    if(this.dm){this.dm.thr=this.thr;this.dm.step(dt,this);if(this.dm.dead){inp.thr=0;inp.nos=0;if(!inp.hold)inp.brk=Math.max(inp.brk||0,.10);this.rpm=Math.max(0,this.rpm-dt*2600)}}
    if(!o.auto)this.asked(dt);
    if(o.drift){const dm=this.dm,a=inp.thr,b=inp.steer;if(dm&&(dm.pow<1||dm.pull||dm.miss)){inp.thr*=dm.miss?0:dm.pow;inp.steer=clamp((inp.steer||0)+dm.pull,-1,1)}slideStep(this,dt,inp);inp.thr=a;inp.steer=b}else{this.grip(dt,inp);this.auto(dt,inp)}
    const au=Math.abs(this.u),offness=this.off,spin=Math.max(this.spinF,this.spinR);
    // --- move ---
    this.psi+=this.r*dt; const sp=Math.sin(this.psi),cp=Math.cos(this.psi);
    this.x+=(sp*this.u+cp*this.v)*dt; this.z+=(cp*this.u-sp*this.v)*dt; this.dist+=au*dt; if(this.u>this.vtop)this.vtop=this.u;
    this.wa+=this.u/s.r*dt; if(this.spinR>.1||this.spinF>.1) this.wx=(this.wx||0)+spin*40*dt;
    locate(T,this.x,this.z,lc);
    // --- over a crest: when the road falls away faster than the car can, it flies ---
    if(T.air){ const a=-G-this.u*this.u*lc.kv;if(this.h>0||a>0){this.hv+=a*dt;this.h+=this.hv*dt;this.airT+=dt;if(this.h<=0){const vi=-this.hv;if(vi>.7)this.ev.push(['land',vi,this.airT]);this.susV-=Math.min(2.2,vi*.34);this.u*=1-clamp(vi*.006,0,.06);this.h=0;this.hv=0;this.airT=0}}
      const fly=this.h>.05;this.sl+=((fly?lc.slope+this.hv/Math.max(8,this.u):lc.slope)-this.sl)*Math.min(1,dt*(fly?1.6:16)) }else this.sl=lc.slope;
    this.susV+=(-190*this.sus-12*this.susV)*dt;this.sus=clamp(this.sus+this.susV*dt,-.075,.06);
    this.y=lc.y+Math.max(0,this.h-.07);
    // --- walls ---
    this.wallT-=dt; const side=lc.d>0?1:-1, wd=side>0?lc.wl:lc.wr; const c2=Math.sin(this.psi)*lc.tx+Math.cos(this.psi)*lc.tz,s2=Math.sqrt(Math.max(0,1-c2*c2));
    const ext=s2*s.B.g.L*.46+Math.abs(c2)*s.B.g.W*.5+.12; const pen=Math.abs(lc.d)-(wd-ext);
    if(pen>0){ const nx=lc.tz*side,nz=-lc.tx*side; this.x-=nx*pen;this.z-=nz*pen;
      let vx=sp*this.u+cp*this.v,vz=cp*this.u-sp*this.v; const vn=vx*nx+vz*nz;
      if(vn>0){ const vt=vx*lc.tx+vz*lc.tz; const nvn=-vn*.22, f=clamp(1-vn*.022-.0035,.45,1); const nt=vt*f; vx=lc.tx*nt+nx*nvn;vz=lc.tz*nt+nz*nvn; this.u=sp*vx+cp*vz;this.v=cp*vx-sp*vz;
        const dirn=vt>=0?1:-1; const want=Math.atan2(lc.tx*dirn,lc.tz*dirn); let e=want-this.psi; while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI; if(c2*dirn>.2&&e*side<=0){ this.r=e*3.2; this.psi+=e*.05 }else if(c2*dirn>.2&&this.w>.3)this.r*=.6;
        this.ev.push(['wall',vn,side,side*(lc.tz*Math.cos(this.psi)+lc.tx*Math.sin(this.psi)),side*(lc.tz*Math.sin(this.psi)-lc.tx*Math.cos(this.psi))]); if(vn>2.6&&this.wallT<=0){this.crashes++;this.hits+=vn;this.wallT=1.2} } }
    // --- body motion for the eyes ---
    const k=Math.min(1,dt*7*s.resp); this.roll+=(clamp(this.ay*.0052*(.35+s.roll),-.09,.09)-this.roll)*k; this.pitch+=(clamp(-this.ax*.0036*(.4+s.roll*.8),-.05,.05)-this.pitch)*k;
    const rough=(this.kerb?.012:0)+offness*.03+(T.RO&&!this.h?T.RO[lc.i]*.026:0); this.heave+=((rough?(Math.sin(this.dist*2.4)+Math.sin(this.dist*5.1))*.5*rough*Math.min(1,au/12):0)+this.sus+Math.min(.07,this.h)-this.heave)*Math.min(1,dt*30);
  }
}
Vehicle.prototype.bend=function(V){return bend(this,V)};
// A driver that slides around a track on purpose. Used to check the drift events can be finished.
export function drifter(c,prof,k=1,o={}){
  const T=c.T,lc=c.loc,V=Math.max(4,c.speed),dir=c.psi+Math.atan2(c.v,Math.max(1,c.u)); const ld=6+V*.62;let i=lc.i,x=0;while(x<ld){x+=T.LD[i];i=T.wrap(i+1)}
  const dx=T.X[i]+T.TZ[i]*T.D[i]*.45-c.x,dz=T.Z[i]-T.TX[i]*T.D[i]*.45-c.z;let e=Math.atan2(dx,dz)-dir;while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI; const need=2*V*V*Math.sin(e)/Math.hypot(dx,dz), cap=muNow(c)*G*.86; const f=need/cap;
  let tv=1e9;const h=Math.round(V*.45/T.ds)+2;for(let q=0;q<=h;q++)tv=Math.min(tv,prof.V[T.wrap(lc.i+q)]*k); const over=c.speed-tv;
  o.steer=clamp(f*1.05,-1,1);o.hb=0;o.brk=0;o.nos=0;o.thr=1; if(c.w<.2){ if(Math.abs(f)>.5&&V>8){o.hb=1;o.steer=Math.sign(f);o.thr=.6} else {o.steer=clamp(f*.9,-1,1); if(over>1.5){o.brk=clamp(over*.3,0,1);o.thr=0}} } else if(over>1.2){o.thr=0;o.brk=over>4?.6:0} return o }
const muNow=c=>c.s.mu*.95;
// A driver that follows the racing line at a speed plan. Used for testing builds and as the Test Lab autopilot.
export function robot(c,prof,k=1,out={}){
  const T=c.T,lc=c.loc,u=Math.max(3,c.u); const ld=5+u*.36; let i=lc.i,x=0; while(x<ld){x+=T.LD[i];i=T.wrap(i+1)}
  const dx=T.LX[i]-c.x,dz=T.LZ[i]-c.z; let e=Math.atan2(dx,dz)-c.psi; while(e>Math.PI)e-=2*Math.PI;while(e<-Math.PI)e+=2*Math.PI;
  out.k=2*Math.sin(clamp(e,-1.4,1.4))/Math.max(3,Math.hypot(dx,dz))*1.04;out.steer=clamp(out.k*u*u/Math.max(2,c.aCap||8),-1,1);
  let j=lc.i; const h=Math.round(u*.10/T.ds)+1; let tv=1e9; for(let q=0;q<=h;q++) tv=Math.min(tv,prof.V[T.wrap(j+q)]*k);
  const dv=tv-c.u; out.thr=dv>0?clamp(dv*.9+.25,0,1):0; out.brk=dv<-.6?clamp(-dv*.45,0,1):0; out.nos=0;out.hb=0; if(c.u<2) out.thr=1;
  return out;
}
