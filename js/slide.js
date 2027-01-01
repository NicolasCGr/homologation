// Drifting, worked out from what the tires really do.
//
// The car: two axles with weight moving between them, wheels that spin at their own speed, an engine with a flywheel and a
// clutch in between. Every push on the car comes from a tire, and a tire has one budget of grip: what goes into spinning
// or braking is gone for holding the car sideways. That is why the throttle steers the back of a sliding car.
//
// The driver: a keyboard only knows on and off, so a pair of hands and feet sits in between. They turn the wheel, let it wind
// itself to opposite lock, feather the throttle, kick the clutch and touch the brake. They can only do what a driver could:
// with the help on they do more of it, with the help off they mostly pass your keys on.
import {G,RHO,HP,torqueAt,psiAt,muAxle} from './perf.js';
import {locate} from './track.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,RAD=Math.PI/180;
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
// hold: how much of the tire's grip the surface gives. sp: how much slip it takes to reach the peak. fs: share of the peak that is left when the tire slides, k: how soon.
// Loose ground digs in: it needs more slip, and hardly lets go afterwards.
export const TIRE={asphalt:{hold:1.42,sp:.135,fs:.82,k:.7,ref:1.06},gravel:{hold:1.10,sp:.24,fs:.94,k:.5,ref:.83},ice:{hold:1.20,sp:.21,fs:.93,k:.5,ref:.61}};
export const ground=su=>su==='ice'||su==='snow'?TIRE.ice:su?TIRE.gravel:TIRE.asphalt;
// how the hands work: kp is how eagerly they go for the angle, ym the fastest they swing the car (rad/s), wheel how fast the front wheels can be turned (rad/s)
export const HANDS={kp:3.2,open:1.15,shut:1.6,acc:1.5,kr:8,kf:4.5,wheel:2.0,self:3.0,lane:.9,wide:.6,keep:1,steerin:12,split:.45,vt:.92,free:1,cut:.16,l0:5.5,lv:.64,m:.6,tight:1};
// the free setting. wide: the widest arc a slide can take, as a share of the grip. min: the smallest angle it holds by itself. t0, t1: seconds without a key before it comes back in line on a straight
export const FREE={low:31,lowA:24,s0:.72,s1:1.0,wide:.24,min:17,t0:.1,t1:.9,grip:.3,v:.94,cut:2.2,brk:1.6,late:.08};
// and how quickly its hands work: a car on asphalt answers faster than one on gravel or ice
export const QUICK=[{open:1.38,shut:2.6,acc:3.2,kr:10.5,wheel:2.9},{open:1.2,shut:1.8,acc:1.8,kr:8,wheel:2.2}];
export const lockOf=s=>(33+(s.lockA||0)*(s.lockA>10?1.45:1))*RAD;
// What a car is like sideways. It follows from its parts.
export function slideChar(s){const pw=s.hp/Math.max(300,s.mass)*1000,awd=s.driveF>.12&&s.driveF<.85?1:0,fwd=s.driveF>=.85?1:0,lock=lockOf(s)/RAD;
  return {pw,awd,fwd,lock,angle:clamp(awd?Math.min(36,lock):lock*.95+1,24,53)}}
// The largest angle this car can hold at a given speed (index in m/s). Further out, the front tires can no longer keep the nose
// from swinging back, unless the rear tires spin faster, and that takes power. spare is the turning force kept in hand, in rad/s².
export const SPIN={asphalt:31,loose:25};
export function holdTable(s,su,lock,Am,spare=.6){const Q=ground(su),fs=Q.fs+.02,L=s.wb,a=L*(1-s.front),b=L*s.front,o=[],W=s.mass*G,P=s.hp*HP*.93*s.eff,awd=s.driveF>.1&&s.driveF<.9?s.driveF:0,top=s.redline*Math.PI/30/(s.gears[s.gears.length-1]*s.fd)*s.r,cap=su?SPIN.loose:SPIN.asphalt,Kf=drift1(s);
  for(let V=0;V<70;V++){let A=Am;const v=Math.max(5,V),D=.5*RHO*v*v;for(;A>14*RAD;A-=RAD/2){let ax=5,ok=0;for(let n=0;n<8;n++){const c=Math.cos(A),u=v*c,dN=s.mass*ax*s.h/L,Nf=Math.max(W*.1,W*s.front+D*c*c*s.clF+s.fF-dN),Nr=W*(1-s.front)+D*c*c*s.clR+s.fR+dN,Ff=muAxle(s,Nf,1,0)*Q.hold*.95*Nf*Kf,Fr=muAxle(s,Nr,0,0)*Q.hold*fs*Nr,r=Math.min(1.4,(Ff+Fr)*.86/s.mass/v),d=Math.atan2(v*Math.sin(A)-a*r,u)-.09;
      const cy=Math.max(Math.cos(d),Q.fs*.93)*(awd?.96:1),q=clamp((a*Ff*cy-s.Iz*spare)/(b*Fr),.05,.95),vy=v*Math.sin(A)+b*r,dx=vy*Math.sqrt(1/(q*q)-1),w=u+dx,Fx=Fr*Math.sqrt(1-q*q),Ft=awd?Ff*.24:0;ok=d<lock&&dx<cap&&w<top&&(Fx+Ft)*w<P;ax+=((Fx+Ft+Ff*Math.sin(d)*(awd?.8:1))/s.mass-ax)*.6}if(ok)break}o.push(A)}return o}
// a car set up for sideways driving has more bite at the front: caster, camber and wide front tires
const drift1=s=>1+(s.hb?.03:0)+(s.lockA>10?.05:0)+(s.hb&&s.driveF>.1&&s.driveF<.9?.17:0);
// sideways pull a car can keep up in a slide, in m/s². mu is the grip of its rear tires on this ground
export const slideGrip=(s,su,mu=s.mu)=>{const q=ground(su);return mu*q.hold*(q.fs+.02)*G*.92*HANDS.tight};
const curve=(q,x)=>x<1?x*(1.5-.5*x*x):q.fs+(1-q.fs)*Math.exp(-(x-1)*q.k);
// the slip that gives this share of the peak force
const inv=q=>2*Math.cos((Math.acos(-clamp(q,0,1))-2*Math.PI)/3);
export function initSlide(c){const v=Math.max(0,c.u);return {wf:v/c.s.r,wr:v/c.s.r,we:Math.max(c.s.idle*Math.PI/30,1),axf:0,an:0,Fyr:0,Fxf:0,d:0,kick:0,kw:0,open:0,ent:null,mode:0,dir:0,A0:0,nt:0,sf:0,sr:0,Pr:0,cap:9,tq:0,hb:0,t:0,b:0,la:0,nk:0,gt:0,mf:1,Nf:c.s.mass*G*c.s.front,mr:1,Nr:c.s.mass*G*(1-c.s.front),lim:0,lock:0}}
// The road in the next second or so: radius of the tightest bit, and which way it goes (1 left, -1 right)
export function bend(c,V){const T=c.T;c.open=T.def.theme==='pad'&&T.def.w>25;if(c.open){c.bdir=0;c.kr=0;return c.brad=26}let i=c.loc.i,x=0,k=0;const n=Math.max(2,Math.round(5/T.ds)),far=8+V*1.05;while(x<far){let q=0;for(let j=-n;j<=n;j+=2)q+=T.K[T.wrap(i+j)];q/=n+1;if(Math.abs(q)>Math.abs(k))k=q;x+=T.LD[i]*2;i=T.wrap(i+2)}c.bdir=Math.sign(k);{const j=T.wrap(c.loc.i+Math.round(V*.25/T.ds));let q=0;for(let z=-n;z<=n;z+=2)q+=T.K[T.wrap(j+z)];c.kr=q/(n+1)}return c.brad=clamp(1/Math.max(1e-4,Math.abs(k)),13,600)}

export function slideStep(c,dt,inp){
  const s=c.s,T=c.T,o=c.opt,L=s.wb,a=L*(1-s.front),b=L*s.front,R=s.r,lc=c.loc,S=c.S||(c.S=initSlide(c)),Q=ground(T.def.surf),ch=c.ch;c.time+=dt;
  const help=o.dh??2;let u=c.u,v=c.v,r=c.r;
  // ---- keys, smoothed the way hands and feet move ----
  const rate=(inp.steer*c.steerN<0||!inp.steer?9:6)*s.resp**.5;c.steerN=(c.steerN||0)+clamp(clamp(inp.steer,-1,1)-(c.steerN||0),-rate*dt,rate*dt);
  let T0=inp.thr,B0=inp.brk;
  if(u<.5&&(u<-.5||Math.abs(v)<.8)&&B0>.1&&T0<.1&&!inp.hold){c.revT+=dt;if((o.auto&&c.revT>.6)||(c.brkUp&&c.revT>.02)||c.askR>0)c.rev=1}else if(!c.rev)c.revT=0;
  c.brkUp=B0<.05&&Math.abs(u)<.5?1:B0>.1&&u>1?0:c.brkUp;if(T0>.1||inp.hold){c.rev=0;c.brkUp=0}if(c.rev&&u>1)c.rev=0;
  // ---- the road under the car ----
  const hw=T.hw,ad=Math.abs(lc.d);c.kerb=0;let g=1,dr=0;const offness=T.def.theme==='pad'?0:ss(hw+.3,hw+1.6,ad);if(offness>0){g=1+(c.ground.mu-1)*offness*(T.def.surf?.35:1);dr=c.ground.dr*offness}
  if(ad>hw-.5&&ad<hw+1&&Math.abs(lc.k)>.004&&!T.def.surf)c.kerb=1;c.off=offness;if(offness>.6&&u>5)c.offT+=dt;
  const cs=Math.sin(c.psi)*lc.tx+Math.cos(c.psi)*lc.tz,sn=Math.cos(c.psi)*lc.tx-Math.sin(c.psi)*lc.tz;
  const V=Math.hypot(u,v),loadK=clamp(1+u*u*lc.kv/G+u*u*lc.k*Math.sin(lc.bank)/G,.35,2.2),D=.5*RHO*u*u,W=s.mass*G*loadK;
  // ---- the driver decides ----
  drive(c,S,dt,inp,T0,B0,V,Q,help,a,b);
  const thr=c.thr,brk=c.brk;
  // ---- engine, clutch, gearbox ----
  if(c.shiftT>0)c.shiftT-=dt;
  const Gk=s.gears[c.gear]*s.fd,dF=s.driveF>.1&&s.driveF<.9?s.driveF*HANDS.split:s.driveF,dR=1-dF,red=s.redline*Math.PI/30,idle=s.idle*Math.PI/30,Je=.13+(s.tkind==='manual'?.05:0),Jw=2.3,cut=.34;
  let rpm=S.we*30/Math.PI;const wantB=thr>.4?1:0;c.boost+=(wantB-c.boost)*Math.min(1,dt/Math.max(.03,wantB?s.tau*(1.3-.6*rpm/s.redline):.30));c.psi_b=s.boosted?psiAt(s,rpm)*c.boost*Math.max(.05,thr):0;
  const hot=c.temp>1?clamp(1-(c.temp-1)*1.1,.66,1):1;let Te=torqueAt(s,rpm,c.boost)*thr*hot;c.nosOn=0;if(inp.nos&&c.nos>0&&thr>.6&&c.shiftT<=0&&u>5){Te+=Math.min(s.nos/(Math.max(2500,rpm)*Math.PI/30),s.nos/250);c.nos-=dt;c.nosOn=1}
  if(S.lim>0)S.lim-=dt;if(S.we>red*1.005)S.lim=.035;if(S.lim>0)Te=0;
  const Tf=(.03+.075*rpm/s.redline)*s.tq*(1-thr*.8);c.temp+=((.35+Te*S.we/(s.cool*HP)*.95)-c.temp)*dt*.022;
  const openC=c.shiftT>0||S.hb>0||S.open>0||inp.hold||c.rev; // clutch pedal down
  // ---- weight on each axle ----
  S.axf+=(c.axb-S.axf)*Math.min(1,dt*11)||0;const tr=s.mass*S.axf*s.h/L,Nf=Math.max(W*.12,W*s.front+D*s.clF+s.fF-tr),Nr=Math.max(W*.12,W*(1-s.front)+D*s.clR+s.fR+tr);
  const wetk=offness>.5?0:c.wet,lat=1-.035*Math.min(1.4,Math.abs(c.ayb||0)/G),HO=Q.hold*HANDS.tight*lat*(c.kerb&&!s.bump?.96:1)*g;
  const mf=muAxle(s,Nf,1,wetk)*HO*drift1(s)*(1+.05*s.bal),mr=muAxle(s,Nr,0,wetk)*HO*(1-.05*s.bal);S.cap=(mf*Nf+mr*Nr)/s.mass;S.mf=mf;S.Nf=Nf;S.mr=mr;S.Nr=Nr;
  // ---- small steps: the wheels react much faster than the car ----
  const ABS=c.opt.abs&&!inp.hold;c.absOn=0;const n=2,h=dt/n;let Fx=0,Fy=0,M=0,fxf=0,fyf=0,fxr=0,fyr=0,Pr=0,Pf=0;
  const slope=-G*lc.slope*cs,gb=G*Math.sin(lc.bank)*cs,air=.5*RHO*s.cda;
  for(let i=0;i<n;i++){
    // clutch and driven torque
    const wd=dF*S.wf+dR*S.wr,wg=wd*Gk;let Td=0,Ja=0;
    if(openC){const free=c.rev?idle:inp.hold?mix(idle,red*.55,inp.thr):0;if(free){S.we+=(free-S.we)*Math.min(1,h*9)}else S.we=clamp(S.we+(Te-Tf-.02*s.tq)/Je*h*(S.open>0?1:.7),idle,red*1.02);S.lock=0}
    else if(!S.lock){const d=S.we-wg,Jt=Jw+(S.Kt||0)*R*R*h,Tc=Math.min(Math.abs(d)*Math.min(30,1.5/(h*(1/Je+Gk*Gk/Jt))),s.tq*2.4)*Math.sign(d);/* never more than it takes to make both sides turn alike: a strong car would shake itself to a standstill */Td=Tc*Gk*s.eff;S.we=Math.max(idle*.9,S.we+(Te-Tf-Tc)/Je*h);if(Math.abs(S.we-wg)<6&&wg>idle*.9)S.lock=1;if(wg<idle&&thr>.02)S.we=Math.max(S.we,Math.min(red*.62,idle+thr*red*.5))}
    else{Td=(Te-Tf)*Gk*s.eff;Ja=Je*Gk*Gk;S.we=wg;if(wg<idle*.8)S.lock=0}
    // center differential of an all-wheel-drive car: sends torque to the slower axle
    const cd=dF>.02&&dF<.98?clamp((S.wf-S.wr)*60,-1,1)*Math.min(420,Math.abs(Td)*.14+60):0;
    const Bf=(brk*s.brake*s.bb*(inp.hold?9:1))*R*(1-.5*ss(.78,1.35,c.bt)),Br=(brk*s.brake*(1-s.bb)+(S.hb>0?S.hb*5400/R:0)+(inp.hold?9e4:0))*R;
    const d=c.steer,cd_=Math.cos(d),sd=Math.sin(d),vyf=v+a*r,vyr=v-b*r,fx=u*cd_+vyf*sd,fy=-u*sd+vyf*cd_;
    const tire=(mu,N,vx,vy,w)=>{const dx=w*R-vx,sl=Math.hypot(dx,vy),Vn=Math.max(4,Math.abs(vx)),x=sl/(Vn*Q.sp);return sl<1e-4?1.5*mu*N/(Vn*Q.sp):mu*N*curve(Q,x)/sl};
    const Kf=tire(mf,Nf,fx,fy,S.wf),Kr=tire(mr,Nr,u,vyr,S.wr);
    const spin=(w,J,Tq,K,vx,B,abs)=>{const w1=(J*w/h+Tq+K*vx*R)/(J/h+K*R*R);if(!B)return w1;const lim=B/(J/h+K*R*R),w2=Math.abs(w1)<=lim?0:w1-Math.sign(w1)*lim;if(!abs||vx<2)return w2;const lo=vx/R*(1-Q.sp*(.95-.55*Math.min(1,Math.abs(c.steerN))));if(w2<lo&&w1>w2)c.absOn=1;return Math.max(w2,Math.min(w1,lo))};
    S.wf=spin(S.wf,Jw+Ja*dF,Td*dF-cd,Kf,fx,Bf,ABS);S.wr=spin(S.wr,Jw+Ja*dR,Td*dR+cd,Kr,u,Br,ABS&&!S.hb);
    S.Kt=dF*Kf+dR*Kr;fxf=Kf*(S.wf*R-fx);fyf=-Kf*fy;fxr=Kr*(S.wr*R-u);fyr=-Kr*vyr;if(c.rev){fxr=u>-7?-s.mass*2.6*inp.brk:0;S.wr=S.wf=u/R}
    // push on the body
    const sg=Math.sign(u)*Math.min(1,Math.abs(u)*2),roll=s.mass*(.12+dr*Math.min(1,V/4)),X=fxf*cd_-fyf*sd+fxr-u*V*air-sg*roll+s.mass*slope,Yf=fyf*cd_+fxf*sd,Y=Yf+fyr-v*V*air*1.6+s.mass*gb-(V>1?v/V*s.mass*dr*.6:0);
    // a locking differential drags the car straight a little while both rear tires still grip
    const Mz=a*Yf-b*fyr-Math.min(Kr*s.track*s.track*.25*s.lock*.16,s.Iz*2.2)*r*(dR>.1?1:0);
    u+=(X/s.mass+v*r)*h;v+=(Y/s.mass-u*r)*h;r+=Mz/s.Iz*h;
    Fx+=X/n;Fy+=Y/n;M+=Mz/n;Pr+=Math.hypot(S.wr*R-u,vyr)/n;Pf+=Math.hypot(S.wf*R-fx,fy)/n;
  }
  S.Fyr=fyr;S.Fxf=fxf;S.fyf=fyf;S.sr+=(Pr-S.sr)*Math.min(1,dt*20);S.sf+=(Pf-S.sf)*Math.min(1,dt*20);
  if(!T0&&!c.rev&&Math.abs(u)<.25&&V<.4){u=0;v*=.9}if(inp.hold){u=0;v=0;r=0}
  // walking pace: the car just follows its wheels
  {const rk=u*Math.tan(c.steer)/L,sv=Math.abs(v-b*rk),k0=ss(1.2,4.5,Math.abs(u)),k=c.rev?ss(1.2,4.5,u):Math.max(c.w,sv>.35?1-(1-k0)*(1-ss(.5,2.2,sv))*Math.min(1,dt*7):k0);r=rk+(r-rk)*k;v=b*rk+(v-b*rk)*k}
  c.u=u;c.v=v;c.r=r;c.axb=Fx/s.mass;c.ayb=Fy/s.mass;const be=Math.atan2(v,Math.max(.5,u)),an=(Fy*Math.cos(be)-Fx*Math.sin(be))/s.mass;S.an+=(an-S.an)*Math.min(1,dt*14);
  c.ax+=(c.axb-c.ax)*Math.min(1,dt*9);c.ay+=(c.ayb-c.ay)*Math.min(1,dt*10);
  // ---- brakes heat up, wheels turn ----
  if(brk>0)c.bt+=(Math.min(s.brake,mf*Nf+mr*Nr)*brk)*V*dt/(2.7e6*s.heat);c.bt=Math.max(.1,c.bt-dt*(.025+.0014*V)*(c.bt+.1));
  c.waF=(c.waF||0)+S.wf*dt;c.waR=(c.waR||0)+S.wr*dt;c.wa+=u/R*dt;c.rpm=Math.max(s.idle*.8,S.we*30/Math.PI);if(S.lim>0)c.rpm-=Math.random()*140;
  c.spinR=clamp((S.wr*R-Math.max(0,u))/Math.max(6,V),0,1);c.spinF=dF>.05?clamp((S.wf*R-V)/Math.max(6,V),0,1):0;c.lockR=S.hb>0&&S.wr<2&&V>2?1:0;
  c.slip=V>2?clamp(Math.max(ss(1.6,11,S.sr),ss(2.5,10,S.sf)*.7),0,1):S.sr>3?.8:0;c.drift=(Math.atan2(v-b*r,Math.max(2,Math.abs(u))))/Math.atan(Q.sp);c.tc=0;
  // ---- how sideways it is, for everybody who wants to know ----
  const ab=Math.abs(be),sl=u>1.5&&V>4&&(ab>7*RAD||S.mode)&&!c.rev&&!inp.hold?1:0;c.w=clamp(c.w+clamp(sl-c.w,-dt*3.2,dt*7),0,1);
  if(ab>84*RAD&&V>3&&!S.spun){S.spun=1;c.ev.push(['spin'])}if(ab<30*RAD)S.spun=0;
  gearbox(c,S,dt,thr,V,red,R,inp);
}

// ---------------------------------------------------------------- the driver
// Works out where the wheel and the pedals go. Nothing here pushes the car: it only moves controls.
function drive(c,S,dt,inp,T0,B0,V,Q,help,a,b){
  const s=c.s,T=c.T,lc=c.loc,ch=c.ch,k=c.steerN,ak=Math.abs(k),be=Math.atan2(c.v,Math.max(1,c.u)),ab=Math.abs(be),side=ab>3*RAD?Math.sign(be):S.dir?-S.dir:-Math.sign(k||1),D=-side,into=k*D;
  const B=bend(c,V),lock=ch.lock*RAD,A0=ch.angle*RAD,H=c.H||(c.H=holdTable(s,T.def.surf,lock,A0)),Am=HANDS.force?HANDS.force*RAD:Math.max(16*RAD,H[Math.min(69,V|0)]),fs=Q.fs+.03,cap=S.cap*fs*.92,bendy=help?1-ss(110,220,B):1,fr=help===1,bendT=k*c.bdir>0&&bendy>.25,toward=help<2||c.open||bendT;
  // help 1: the car balances itself, and everything else is up to the player: where to slide, how far, how fast. help 2 also follows the road and brakes
  // what the pedals did a moment ago
  c.lift=T0<.3?.42:Math.max(0,c.lift-dt);c.tap=B0>.35?.45:Math.max(0,(c.tap||0)-dt);if(k>.5)c.fl=[1,.8];else if(k<-.5)c.fr=[1,.8];if(c.fl)c.fl[1]-=dt;if(c.fr)c.fr[1]-=dt;
  const flick=toward&&((k>.55&&c.fr&&c.fr[1]>0)||(k<-.55&&c.fl&&c.fl[1]>0));c.pw=ak>.8&&T0>.3?(c.pw||0)+dt:0;
  // ---- what starts a slide: the handbrake, a flick, a clutch kick, a brake tap, or with help simply holding the key ----
  let why='';if(V>6&&ak>.3&&c.off<.85&&!c.rev&&!inp.hold){if(inp.hb)why='hand';else if(flick&&V>9&&!S.mode)why='flick';else if(toward&&T0>.8&&c.lift>0&&c.lift<.40&&s.driveF<.7)why='kick';else if(toward&&c.tap>0&&B0<.1&&T0>.5&&ak>.6&&V>11&&s.driveF<.7)why='brake';else if(fr&&!c.open){if(V>8&&c.pw>(bendT?.16:.5))why='power'}else if(help&&!c.open?toward&&V>9&&c.pw>.12&&(!c.line||(k<0?-c.line[0]:c.line[2])>S.cap*fs*.55):c.pw>.45&&s.driveF<.7&&V<24)why='power'}
  if(why&&!S.mode&&!S.ent){S.ent={why,d:Math.sign(k),t:0,kick:0,hb:why==='hand'?1:0};S.dir=Math.sign(k);c.how=why;c.hs=c.time}
  if(S.mode&&flick&&into<-.5&&c.how!=='hand')c.how='flick';
  const E=S.ent,dD=E?E.d:S.dir||D,A=-be*dD,rate=(c.r-S.an/Math.max(5,V))*dD; // the angle, and how fast it opens
  // ---- the way into the slide ----
  S.hb=0;let hbk=inp.hb?1:0;if(E){E.t+=dt;const goal=Am*.62;
    // one tap is enough: the lever stays up until the tail is on its way
    if(E.hb){if(A+rate*.26<goal&&E.t<(help?.55:.10))hbk=1;else{if(!inp.hb||help)hbk=0;if(!hbk&&!E.kick){E.kick=1;S.dump=1;S.open=.05}}}
    else if(!E.kick&&E.t>.05){E.kick=1;S.open=.12;S.dump=1}
    // not enough power to break the tires loose: a short pull on the lever does it
    if(!E.hb&&help&&E.t>.40&&A<9*RAD&&rate<.35){E.hb=1;E.t=.1;E.kick=0}
    if(A>goal*.75||E.t>1.2||ak<.2&&E.t>.5||k*E.d<-.3){S.ent=null;if(A>7*RAD)S.mode=1}}
  if(S.open>0)S.open-=dt;if(hbk&&V>1.5)S.hb=1;
  if(!S.mode&&!S.ent&&ab>11*RAD&&V>5){S.mode=1;S.dir=D}
  // over: the car points where it goes again
  S.nt=ak<.25?S.nt+dt:0;if(S.mode){if(ab>6*RAD)S.dir=D;S.la=ab>(c.str?12:8)*RAD?0:S.la+dt;if(S.la>(c.str?.05:ak>.4&&into>.2?.5:.18)&&Math.abs(rate)<(c.str?1.2:.45)||V<3.2){S.mode=0;S.la=0;S.dir=0;c.how=''}}
  if(!S.mode&&!S.ent&&!why)c.how='',c.hs=c.time;
  const on=S.mode||S.ent?1:0,Ds=S.ent?S.ent.d:S.dir||D;
  // ---- the line. With help the slide follows the road, and the keys tighten or widen it ----
  const aid=help?c.aid:0;const e=wrap(c.psi+be-Math.atan2(lc.tx,lc.tz));let want;const road=!c.open&&help&&Math.abs(e)<1.35;
  c.don=on&&(c.open||!help)&&ak>.8&&into>.2&&V<11.5;
  const free=Ds*cap*(S.ent||into>.3?1:into<-.3?.30:.74);
  // where the road goes: aims at a point ahead, on the lane the car is in. A key moves that lane to the left or right
  if(road){let i=lc.i,x=0;const L=on?HANDS.l0+V*HANDS.lv:9+V*1.15,m=T.hw*(help>1?HANDS.m:HANDS.m+.1);while(x<L){x+=T.ds;i=T.wrap(i+1)}const dir=c.psi+be,rest=clamp(lc.d+V*Math.sin(e)*.45,-m,m);if(ak>=.25||S.ln===undefined){S.ln=rest;S.lk=1}else if(S.lk){S.ln=rest;S.lk=0}const to=q=>{const o=q?clamp(clamp(lc.d,-m,m)+q*T.hw*(on&&q*Ds<0?HANDS.wide:HANDS.lane),-m,m):clamp(S.ln,-m,m),dx=T.X[i]+T.TZ[i]*o-c.x,dz=T.Z[i]-T.TX[i]*o-c.z;return clamp(2*V*V*Math.sin(clamp(wrap(Math.atan2(dx,dz)-dir),-1.5,1.5))/Math.max(6,Math.hypot(dx,dz)),-cap,cap)};c.line=[to(-1),to(0),to(1)];const f=k<0?mix(c.line[1],c.line[0],-k):mix(c.line[1],c.line[2],k);want=mix(free,f,aid)}else{want=free;c.line=null}
  // free driving: the key into the slide pulls the arc tight, the other one lets it run wide, and with no key the car picks the arc that suits the road, as far as a sliding car can.
  // It never stops sliding just because the road is straight
  if(fr&&road&&on){const f=c.line[1]*Ds,lo=FREE.wide*cap;want=Ds*(into>.25?mix(Math.max(f,lo),cap,ss(.25,.8,into)):into<-.25?lo:clamp(f,lo,cap*.95))}
  c.want=want;c.capN=cap;c.road=road?1:0;
  // ---- the angle the driver wants ----
  let bt=0;c.str=0;if(on){
    // how far sideways it can be and still go where the road goes: a wide arc needs a small angle
    const w=clamp((want*Ds)/Math.max(3,cap),-1,1),FR=S.mr*S.Nr*fs+(s.driveF>.05?S.mf*S.Nf*fs*.5:0),Pq=Math.min(1,s.hp*HP*.85/Math.max(9,Math.abs(c.u)+Math.abs(c.v-b*c.r)*.8)/FR),lo=clamp(Math.sqrt(Math.max(.04,1-Pq*Pq)),.25,.85)*.75,Al=help?Am*ss(lo,lo+.36,w):Am,hm=help>1?1:.7,here=Math.abs(c.kr)>1/230?Math.sign(c.kr):0,bnd=!road||k*here>0||bendy>.25&&k*c.bdir>0;
    if(S.ent)bt=-S.ent.d*Am*.92;
    else if(fr){ // the key into the slide opens the angle, the other one closes it and then swings the car across
      const sur=V/Math.sqrt(cap*B),Ak=inp.hb?Am:mix(Math.min(Am,(ch.awd?FREE.lowA:FREE.low)*RAD),Am,ss(FREE.s0,FREE.s1,sur));
      if(ak>=.25)bt=-k*(into>0?Ak:Math.min(Am,Ak*1.1));
      else{if(S.nt<=dt*1.5||!S.A0)S.A0=clamp(ab,FREE.min*RAD,Am*.95);
        // no key: it holds the angle it has. On a straight it slowly comes back in line, unless the gas stays down and the road bends
        const str=c.open?ss(.9,2.6,S.nt)*.6:(1-ss(.10,.45,Math.abs(want)/cap))*ss(FREE.t0,FREE.t1,S.nt);bt=side*(T0>.3?S.A0*(1-str*.85):S.A0*.25)}}
    else if(ak>=.25){ // the key that points into a bend opens the angle. Where the road does not go that way, it straightens the car
      if(!bnd&&here&&k*here<0)bt=-here*Math.min(ab+4*RAD,Al)*HANDS.keep;else if(bnd)bt=-k*(road&&into>0?mix(Am,Al,hm):help?Am:Am*1.25)*(.86+.14*Math.max(T0,inp.hb?1:0));else{bt=into>0?-k*Math.min(Al,14*RAD):0;c.str=1}}
    else{S.A0=S.nt<=dt*1.5||!S.A0?Math.min(ab,Am*.95):S.A0;const slow=help?1:1-.35*ss(.4,3,S.nt);bt=side*(T0>.3?Math.min(S.A0,mix(Am,Al,road?hm:0))*slow*(road?1:help?1-.6*ss(.5,2.2,S.nt):1):S.A0*.3)}
    // the road bends away: the slide is over
    if(road&&!fr&&!S.ent&&w<-.12&&(ak<.25||into>0)){bt=0;c.str=1}
  }else S.A0=0;
  // ---- hands: turn the wheel so that the front tires bring the car around at the rate it needs ----
  const Vs=Math.max(5,V),th=Math.atan2(c.v+a*c.r,Math.max(2.5,Math.abs(c.u))),sw=clamp(1.5-.5*s.Iz/s.mass,.85,1.2),mc=S.mf*S.Nf;const H_=help===1?QUICK[T.def.surf?1:0]:HANDS;let rd,kr=H_.kr;
  if(on){const err=be-bt,op=err*Ds>0,m=(op?H_.open:H_.shut)*sw*(S.ent?1.12:1);rd=clamp(S.an,-cap*1.15,cap*1.15)/Vs+Math.sign(err)*Math.min(HANDS.kp*sw*Math.abs(err),Math.sqrt(2*H_.acc*sw*Math.abs(err)),m)}
  else{ // gripping: a key asks for a corner the tires can hold. With help it changes lanes on a straight instead of throwing the car about
    const lim=S.cap*.86,w0=k*Math.min(V*V/6.2,lim),w1=c.line?clamp(k<0?mix(c.line[1],c.line[0],-k):mix(c.line[1],c.line[2],k),-lim,lim):0,near=c.line?1-ss(60,130,B):1;const wt=c.line&&V>7&&Math.abs(e)<1?mix(w0,w1,(fr?FREE.grip:aid)*(1-near*.2)):w0;S.wt=wt;
    // turning in takes a little more wheel than holding the turn
    rd=clamp(wt+(V>7?1.5*(wt-S.an):0),-S.cap*1.25,S.cap*1.25)/Math.max(3,V);kr=7}
  const cd=Math.max(.42,Math.cos(c.steer)),vyf=c.v+a*c.r,awd=s.driveF>.05,wfR=S.wf*s.r;
  // sideways push on the nose with the front wheels at angle d
  const nose=d=>{const C=Math.cos(d),N=Math.sin(d),x=c.u*C+vyf*N,y=-c.u*N+vyf*C,sx=awd?wfR-x:0,sl=Math.hypot(sx,y)+1e-4,F=mc*curve(Q,sl/(Math.max(4,Math.abs(x))*Q.sp))/sl;return -F*y*C+F*sx*N};
  let dl;const need=(s.Iz*(rd-c.r)*kr+b*S.Fyr)/a;
  if(c.rev||V<2.2&&!on)dl=k*.55;else{const f0=nose(clamp(th,-lock,lock)),sg=Math.sign(need-f0),st=1.5*RAD;const inm=awd&&on&&A>8*RAD?HANDS.steerin*RAD:lock;let d=clamp(th,-lock,lock),f=f0,best=f0*sg,bd=d;for(let n=0;n<44;n++){const d1=d+sg*st;if(Math.abs(d1)>lock+.001||awd&&d1*Ds>inm)break;const f1=nose(d1);if(f1*sg>=need*sg){bd=d+sg*st*clamp((need-f)/((f1-f)||1),0,1);best=need*sg;break}if(f1*sg>best+mc*(awd?.014:.0025)){best=f1*sg;bd=d1}else if(n>4&&!awd&&f1*sg<best-mc*.03)break;d=d1;f=f1}dl=bd;S.fm=best*sg;if(best<need*sg-1)S.fx=Math.abs(best)}
  S.d+=(dl-S.d)*Math.min(1,dt*30);
  // loose hands let the wheel spin back faster than anybody could turn it
  const sf=Math.abs(th)>.1&&Math.sign(S.d-c.steer)===Math.sign(th-c.steer)?HANDS.self:H_.wheel;c.steer+=clamp(S.d-c.steer,-sf*dt,sf*dt);
  // ---- right foot: it holds the wheelspin that keeps the angle and the line ----
  let th0=T0,bk=B0;c.ease=0;const vyr=c.v-b*c.r,ay=Math.abs(vyr),slipR=(S.wr*s.r-c.u)/Vs,mrs=S.mr*fs,Fr=mrs*S.Nr;
  if(on&&T0>.05&&!S.hb){
    const rdD=(rd-c.r)*Ds*HANDS.kf*s.Iz,Fm=mc*.95,cy=awd?fs:Math.max(cd,.55),aF=a*Fm*cy,bF=b*Fr,hi=clamp((aF-rdD)/bF,.10,.94),lo=clamp((-aF-rdD)/bF,.08,hi),sb=Math.sin(Math.max(0,A)),cb=Math.cos(A);
    let qq=hi;for(let i=0;i<=8;i++){const x=hi+(lo-hi)*i/8,Ff=clamp((b*x*Fr+rdD)/(a*cy),-Fm,Fm),an=(Ff+Fr*(x*cb+Math.sqrt(1-x*x)*sb))/s.mass;qq=x;if(an<=want*Ds)break}
    S.q=(S.q||qq)+(qq-(S.q||qq))*Math.min(1,dt*14);const Vn=Math.max(4,Math.abs(c.u)),brk0=rdD>0||into>.3?1.5:.9;
    let dx=ay*Math.sqrt(1/(S.q*S.q)-1);dx=clamp(Math.max(dx,Math.sqrt(Math.max(0,(brk0*Vn*Q.sp)**2-ay*ay))),0,T.def.surf?SPIN.loose:SPIN.asphalt);
    const ws=(Math.max(0,c.u)+dx)/s.r,Gk=s.gears[c.gear]*s.fd*s.eff,Fx=Fr*Math.sqrt(1-S.q*S.q)+Math.abs(S.Fxf),rpm=S.we*30/Math.PI,Tm=Math.max(20,torqueAt(s,rpm,c.boost)),Te=(Fx*s.r+(ws-S.wr)*(2.3*2+.13*Gk*Gk)/.11)/Gk;S.ws=ws;
    th0=T0*clamp((Te+.06*s.tq)/Tm,help>1?.06:help?.18:.30,1);
    if(into<-.25&&A>4*RAD&&help)th0=Math.min(th0,T0*(help>1?.18:.30)); // swinging across: off the gas while the weight moves over
    if(S.open>0||S.nk>0)th0=T0}else{S.q=0;S.ws=0}
  if(S.dump&&S.open<=0){S.nk=.10;S.dump=0}S.nk=Math.max(0,S.nk-dt);
  // the tail does not come out far enough and the wheels have stopped spinning: kick the clutch
  S.gt=Math.max(0,S.gt-dt);if(S.mode&&T0>.6&&into>.4&&A<Math.abs(bt)-10*RAD&&rate<.25&&slipR<.14&&S.gt<=0&&s.driveF<.7&&V>6){S.open=.10;S.dump=1;S.gt=.8;c.ev.push(['kick'])}
  if(E&&E.kick===1&&!E.said){E.said=1;S.gt=.7;if(s.driveF<.7)c.ev.push(['kick'])}
  // ---- left foot: too fast for the bend, a touch of brake while still on the gas ----
  if(fr&&road&&on&&!S.hb&&S.open<=0){const ov=V/Math.sqrt(cap*B)-FREE.v-(into>.25?0:FREE.late);if(ov>0){c.ease=ov;th0*=clamp(1-ov*FREE.cut,.35,1);const mx=clamp((Math.abs(S.an)<Math.abs(want)*.8?.3:.5)*S.mf*S.Nf/(s.brake*s.bb),.04,.45);bk=Math.max(bk,clamp(ov*FREE.brk,0,mx))}} // less gas, more grip. A light touch of the brake, as every drifter's left foot does. Braking for a bend is up to the player
  if(help>1&&road&&(on||V>9)){const vt=Math.sqrt(cap*HANDS.vt*B),ov=V-vt*(help>1?1:1.07);if(on&&ov>0){ // the front tires need most of their grip to turn, so the pedal only gets a share of it
    const mx=clamp((Math.abs(S.an)<Math.abs(want)*.8?.32:.55)*S.mf*S.Nf/(s.brake*s.bb),.04,.5),q=clamp(ov*(help>1?.10:.06),0,mx);if(q>bk){bk=q;c.ease=q*8}
    if(!S.hb&&S.open<=0)th0*=clamp(1-(ov-HANDS.free)*(help>1?HANDS.cut:HANDS.cut*.55),help>1?.12:.4,1)}} // and off the gas: with less wheelspin the back tires hold more
  if(c.don){const e=V-8.4;if(e>0)bk=Math.max(bk,clamp(e*.10,0,.3))}
  if(on&&help&&A>Am+14*RAD&&rate>-.2){th0*=.2;bk=Math.max(bk,.2)} // about to spin
  if(!on&&help&&T0>.05&&!S.dump&&S.open<=0){ // not sliding: the foot stays just short of wheelspin, more so while turning
    const Vn=Math.max(4,Math.abs(c.u)),dx=Vn*Q.sp*(.85-.55*Math.min(1,Math.max(Math.abs(S.an),Math.abs(S.wt||0))/Math.max(3,cap))),ws=(Math.max(0,c.u)+dx)/s.r,Gk=s.gears[c.gear]*s.fd*s.eff,Tm=Math.max(20,torqueAt(s,S.we*30/Math.PI,c.boost)),w0=Math.max(S.wr,s.driveF>.05?S.wf:0),Fx=(S.mr*S.Nr+(s.driveF>.05?mc:0))*.95;th0=T0*clamp(((Fx*s.r+(ws-w0)*(2.3*2+.13*Gk*Gk)/.12)/Gk+.05*s.tq)/Tm,.05,1)}
  c.thr+=(th0-c.thr)*Math.min(1,dt*(th0<c.thr?18:24));c.brk+=(bk-c.brk)*Math.min(1,dt*16);
  c.trg=S.ent?.3:0;c.sd=S.dir;c.hk=S.hb>0?.2:0;c.nt=S.nt;c.catch=0;c.bt0=bt;
}
// ---------------------------------------------------------------- gears
// In a slide one gear is held, the one that keeps the engine singing while the tires spin.
function gearbox(c,S,dt,thr,V,red,R,inp){const s=c.s,g=c.gear,top=s.gears.length-1;if(c.rev){c.gear=0;return}if(!c.opt.auto||c.shiftT>0||inp.hold||S.open>0||S.hb>0)return;
  const on=S.mode||S.ent,free=c.time-(c.lastS||0),w=on&&S.ws?S.ws:Math.max(0,c.u)/R,at=k=>w*s.gears[k]*s.fd/red;S.wa=(S.wa??w)+(w-(S.wa??w))*Math.min(1,dt*5);const av=k=>S.wa*s.gears[k]*s.fd/red;
  S.up=S.we>red*.972&&thr>.4?(S.up||0)+dt:0;
  if(on){if(g<top&&free>.7&&(av(g)>1.0||S.up>.35&&av(g+1)>.45)){c.shiftTo(g+1);c.lastS=c.time}else if(g>0&&free>.5&&(av(g)<.62&&av(g-1)<.93||s.driveF>.1&&at(g-1)<.86&&V/R*s.gears[g-1]*s.fd/red<.80)){c.shiftTo(g-1);c.lastS=c.time}}
  else if(g<top&&free>.2&&c.brk<.1&&(S.up>.03&&at(g+1)>.30||s.up&&at(g)*s.redline>s.up[g]&&S.sr<9||thr<.3&&at(g)>.62&&free>.8)){c.shiftTo(g+1);c.lastS=c.time}
  else if(g>0&&free>(c.brk>.2?.22:.5)&&at(g)<(c.brk>.2?.52:.45)&&at(g-1)<.78){c.shiftTo(g-1);c.lastS=c.time}}
