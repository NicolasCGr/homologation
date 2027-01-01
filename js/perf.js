// Turns a list of parts into the numbers that drive the car: torque curve, mass, grip, aero, gearing.
import {ROADS} from './track.js';
import {ENG,BODY,part,factory} from './parts.js';
export const RHO=1.225,G=9.81,SIDEG=1.30;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const HP=745.7, LBFT=.7376, MPH=2.23694, PSI=14.7;

export function buildSpec(cfg){
  const B=BODY[cfg.body], E=cfg.engine?ENG[cfg.engine]:null, warn=[], notes=[];
  const p=c=>part(c,cfg[c]), T=cfg.tune||{};
  const cam=p('cams'),int=p('internals'),ecu=p('ecu'),fuel=p('fuel'),inn=p('intake'),ex=p('exhaust'),ch=p('induction'),ic=p('intercooler');
  const tr=cfg.trans?p('trans'):null,cl=p('clutch'),df=p('diff'),dr=p('drive'),su=p('susp'),br=p('brakes'),ti=p('tires'),wh=p('wheels');
  const af=p('aeroF'),ar=p('aeroR'),fl=p('floor'),wt=p('weight'),cool=p('cooling'),no=p('nitrous'),pa=p('paint');
  const s={cfg,B,E,warn,notes,ready:!!(E&&tr)};
  // ---- mass ----
  const shell=B.kg*(1-wt.frac);
  const wheelKg=4*(10+ (B.tw[0]+B.tw[1])/2*.055)+wh.kg+20;
  const engKg=E?E.kg+ch.kg+ic.kg+inn.kg+ex.kg+int.kg+cam.kg+ecu.kg+fuel.kg+cool.kg+no.kg:0;
  const trKg=tr?tr.kg+cl.kg+df.kg+dr.kg:0;
  const cab=['seats','swheel','shifter','gauges','trim','belts'].reduce((a,c)=>a+((p(c).kg||0)-(part(c,factory(B.id,c)).kg||0))*(c==='seats'&&B.seats===1?.5:1),0);
  const other=su.kg+br.kg+af.kg+ar.kg+fl.kg+pa.kg+cab+75; // 75 kg driver
  s.mass=shell+wheelKg+engKg+trKg+other;
  const ef=B.layout==='FF'?.93:B.layout==='MR'?.30:(B.id==='sabine'||B.id==='vesper'||B.id==='leviathan')?.74:.82;
  const tf=B.layout==='FF'?.90:B.layout==='MR'?.12:.52;
  s.front=clamp((shell*B.cgf+wheelKg*.5+engKg*ef+trKg*tf+(other)*.48)/s.mass,.36,.66);
  s.h=B.cgh-su.low*.8; s.wb=B.g.wb; s.track=B.g.W-.24;
  s.r=B.g.r;
  s.uns=wh.uns;
  s.Iz=s.mass*(B.layout==='MR'?.155:.185)*s.wb*s.wb*1.05*(B.iz||1);
  // ---- engine ----
  const N=[],NA=[],TB=[],BO=[]; s.idle=850; s.step=100;
  if(E){
    const vd=E.liters/1000*(1+(int.disp||0)); s.liters=vd*1000;
    const peak=E.tqRpm+cam.shift, rev=E.redline+(cam.needInt&&int.lvl<cam.needInt?0:cam.rev)+int.rev;
    s.redline=rev; s.peakRpm=peak;
    const strength=E.strength+int.str;
    const lim=fuel.lim+ecu.kn;
    let maxBar=0,maxPsi=0,knock=false,weak=false;
    const want=ch.kind==='na'?0:1;
    for(let r=0;r<=rev+300;r+=100){
      const x=Math.max(r,300)/peak;
      let f=x<1?1-.40*Math.pow(1-x,1.55):1-.80*(x-1)*(x-1);
      if(r<900) f*=.55+.45*r/900;
      const top=ss(.65,1.2,x), low=1-ss(.35,.85,x);
      let g=1+top*(inn.top+ex.top+cam.top)+(1-top)*(inn.mid+ex.mid)+low*(cam.low+(inn.low||0));
      g*=1+ecu.pw+fuel.pw;
      // unboosted compression can also outrun cheap fuel
      if(E.cr>lim) { g*=1-.035*(E.cr-lim); }
      let bmep=E.bmep*Math.max(.05,f)*g;
      const flow=vd*1000*r/2/1000*.95; // cubic meters of air per minute
      let psi=0,blow=false;
      if(ch.kind==='turbo'){
        const sp=1-ex.spool*1.2;
        psi=ch.psi*ss(ch.start*sp,ch.full*sp,flow)*(flow>ch.choke?ch.choke/flow:1);
      }else if(ch.kind==='pd'){ psi=ch.psi*ss(200,1500,r)*(flow>ch.flow?Math.pow(ch.flow/flow,.8):1); }
      else if(ch.kind==='twin'){ // blower first, then the clutch lets go and the turbo carries on alone
        const tp=ch.psi*ss(ch.start*(1-ex.spool),ch.full*(1-ex.spool),flow)*(flow>ch.choke?ch.choke/flow:1), bp=ch.psiS*ss(200,1500,r)*(flow>ch.flow?Math.pow(ch.flow/flow,.8):1); psi=Math.max(tp,bp); blow=tp<ch.psiS*.98; }
      else if(ch.kind==='cent'){ psi=ch.psi*Math.pow(clamp(r/rev,0,1),1.7)*(flow>ch.flow?ch.flow/flow:1); }
      psi*=want*(T.boost??1);
      let dens=1,q=0;
      const calc=ps=>{ const pr=1+ps/PSI, t2=298*(1+(Math.pow(pr,.286)-1)/ch.eff), t=t2-ic.ic*(t2-298);
        return {pr,t2,t,dens:Math.pow(pr*298/t,1), eff:E.cr*Math.pow(pr,.5)*(1+.55*(t-298)/298)}; };
      if(psi>.05){
        let c=calc(psi);
        while(psi>0&&(c.eff>lim||bmep*c.dens>strength)){ if(c.eff>lim) knock=true; else weak=true; psi=Math.max(0,psi-.25); c=calc(psi); }
        dens=c.dens;
        if(ch.kind==='turbo'||ch.kind==='twin'&&!blow) dens=1+(dens-1)*.96;
        else { const mdot=flow/60*1.19*dens; q=mdot*1005*(c.t2-298)/.93/ Math.max(20,r*Math.PI/30); }
      }
      const tq0=bmep*1e5*vd/(4*Math.PI);
      const back=ch.kind==='turbo'||ch.kind==='twin'?.965:1;
      let na=tq0*back, tb=tq0*dens-q;
      if(r>rev) { const c=clamp(1-(r-rev)/250,0,1); na*=c; tb*=c; }
      // a motor on the crankshaft adds the same torque with or without boost, until it runs out of power
      if(E.em){ const c=r>rev?clamp(1-(r-rev)/250,0,1):1, m=Math.min(E.em.nm,E.em.kw*1000/(Math.max(r,200)*Math.PI/30))*c; na+=m; tb+=m; }
      N.push(r);NA.push(na);TB.push(Math.max(na*.9,tb));BO.push(psi);
      maxPsi=Math.max(maxPsi,psi); maxBar=Math.max(maxBar,bmep*dens);
    }
    s.maxPsi=maxPsi; s.rated=ch.psi||0; s.boosted=ch.kind!=='na'; s.kind=ch.kind;
    s.tau=ch.kind==='turbo'||ch.kind==='twin'?ch.tau*(1-ex.spool):.04;
    s.loud=ex.loud;
    s.nos=no.hp*HP; s.nosSec=no.sec; s.cool=cool.cool;
    const cap=Math.min(tr?tr.tq:1e9,cl.tq*(1+(ecu.launch?.03:0)));
    let pk=0,pkr=0,pw=0,pwr=0;
    for(let i=0;i<N.length;i++){ if(TB[i]>pk){pk=TB[i];pkr=N[i]} const w=Math.min(TB[i],cap)*N[i]*Math.PI/30; if(w>pw){pw=w;pwr=N[i]} }
    s.crankTq=pk; s.tq=Math.min(pk,cap); s.tqRpm=pkr; s.hp=pw/HP; s.hpRpm=pwr; s.cap=cap;
    let raw=0; for(let i=0;i<N.length;i++) raw=Math.max(raw,TB[i]*N[i]*Math.PI/30/HP); s.crankHp=raw;
    if(s.boosted){
      if(maxPsi<ch.psi*.35&&!knock&&!weak&&(T.boost??1)>.6) warn.push(['size',ch.kind==='turbo'?`This turbo is too big for ${s.liters.toFixed(1)} liters. It only reaches ${maxPsi.toFixed(0)} of ${ch.psi} psi.`:`This blower only reaches ${maxPsi.toFixed(0)} of ${ch.psi} psi here.`]);
      if(knock) warn.push(['knock',`Boost held to ${maxPsi.toFixed(0)} of ${ch.psi} psi to avoid knock. Better fuel, a bigger intercooler, a tune or a lower-compression engine would free more.`]);
      if(weak) warn.push(['weak',`Boost held to ${maxPsi.toFixed(0)} psi because the pistons and rods would break. Stronger internals would free more.`]);
      const fl0=vd*1000*rev/2/1000*.95; if(ch.kind==='turbo'&&fl0>ch.choke*1.25) warn.push(['size','The turbo runs out of breath at high rpm. A larger or second turbo would hold boost to redline.']);
    } else if(E.cr<9.6) notes.push('This engine has low compression. It is waiting for boost.');
    if(E.cr>lim) warn.push(['knock','Compression is too high for this fuel, so the computer retards the spark. Race fuel fixes it.']);
    if(pk>cap*1.01){
      if(tr&&tr.tq<cl.tq) warn.push(['cap',`The gearbox is rated for ${Math.round(tr.tq*LBFT)} lb-ft but the engine makes ${Math.round(pk*LBFT)}. Torque is limited to protect it.`]);
      else warn.push(['cap',`The clutch slips above ${Math.round(cl.tq*LBFT)} lb-ft and the engine makes ${Math.round(pk*LBFT)}. A stronger clutch would pass it all.`]);
    }
    if(s.hp>s.cool*1.05) warn.push(['heat',`Cooling is good for ${s.cool} hp. At ${Math.round(s.hp)} hp the engine will get hot and lose power in a race.`]);
    if(ic.ic>0&&!s.boosted) notes.push('The intercooler does nothing without a turbo or supercharger.');
  } else { s.hp=0;s.tq=0;s.redline=7000;s.cap=0;s.maxPsi=0;s.tau=.1;s.nos=0;s.nosSec=0;s.cool=240;s.crankTq=0;s.kind='na';s.loud=.6; }
  s.curve={N,NA,TB,BO};
  // ---- drivetrain ----
  if(tr){ s.gears=tr.r; s.fd=tr.fd*(B.fdk||1)*(1+(T.fd||0)*.35); s.shift=(tr.shift-(cl.resp||0)*(tr.kind==='manual'?1:0))*(tr.kind==='manual'?p('shifter').sh||1:1); s.eff=tr.eff-(dr.loss||0)-(fl.loss||0); s.tkind=tr.kind; } else { s.gears=[3,2,1.4,1,.8]; s.fd=3.7; s.shift=.4; s.eff=.9; s.tkind='manual'; }
  s.awd=dr.awd||B.awd||0; s.driveF=B.layout==='FF'?1-dr.awd:s.awd; // share of torque at the front
  s.lock=df.lock; s.launch=ecu.launch?1:0;
  s.turn=1+(df.turn||0)+(dr.turn||0)+(p('steer').rws?.05:0);
  if((B.id==='halyard'||B.awd)&&dr.awd) s.mass-=dr.kg*.5;
  // ---- tires ----
  const w=wh.w, twF=B.tw[0]*w, twR=B.tw[1]*w;
  s.twF=Math.round(twF/5)*5; s.twR=Math.round(twR/5)*5;
  s.mu=ti.mu*su.grip*(B.gr||1); s.wetK=Math.min(1,ti.wet+(B.loose||0)); s.looseK=Math.min(1,(ti.loose??.8)+(B.loose||0)*.6); s.iceK=ti.ice??.8; s.smoke=ti.smoke||1; s.pk=ti.pk*Math.PI/180; s.tread=ti.tread;
  s.FrefF=twF*15; s.FrefR=twR*15;
  const st=p('steer'); s.lockA=st.lockA||0; s.hb=st.hb||0; s.rws=st.rws||0; s.resp=(st.resp2||1)*(1+(p('swheel').hand||0))*su.resp*(1+.12*(1-wh.uns)); s.roll=su.roll; s.bump=su.bump?1:0;
  // ---- brakes / aero ----
  s.brake=br.f; s.heat=br.heat*(1+(wh.air||0)); s.bb=T.bb??.62; s.disc=br.disc; s.ceramic=br.ceramic;
  const wf=.4+.6*(T.wf??1), wr=.4+.6*(T.wr??1);
  s.fan=fl.fan||0; s.fF=s.fan*.45; s.fR=s.fan*.55; // suction that does not need speed, in newtons
  s.clF=B.cl*.45+af.cl*wf+fl.cl*.45; s.clR=B.cl*.55+ar.cl*wr+fl.cl*.55;
  s.cda=B.cd*B.area+af.cda*wf+ar.cda*wr+fl.cda+(ic.cda||0)+(cool.cda||0)+(wh.cda||0);
  s.drs=ar.drs?ar.cda*wr*.75:0;
  s.bal=T.bal||0;
  if(s.brake/(s.mass*G)<Math.min(1.15,s.mu*.98)) warn.push(['brake','These brakes are small for this weight. Expect long stops that get longer as they heat up.']);
  const drv=s.driveF>.9?'front':s.driveF<.1?'rear':'all';
  if(s.hp>330&&drv==='front') warn.push(['grip','That is a lot of power for the front tires to put down while steering.']);
  if(s.hp/(s.mass)>.42&&s.mu<1.05) warn.push(['grip','The engine can spin these tires at almost any speed. Stickier tires would be faster than more power.']);
  s.clFR=s.clF+s.clR;
  force(s);
  return s;
}
export function torqueAt(s,rpm,b){ // engine torque at rpm with boost fraction b, capped by clutch and gearbox
  const c=s.curve,n=c.N.length; if(!n) return 0;
  const x=clamp(rpm/100,0,n-1.001), i=x|0, f=x-i;
  const na=c.NA[i]+(c.NA[i+1]-c.NA[i])*f, tb=c.TB[i]+(c.TB[i+1]-c.TB[i])*f;
  return Math.min(s.cap,na+(tb-na)*b);
}
export function psiAt(s,rpm){ const c=s.curve,n=c.N.length; if(!n) return 0; const i=clamp(Math.round(rpm/100),0,n-1); return c.BO[i]; }
// mean friction of an axle with load sensitivity: wide tires lose less grip under load
export const muAxle=(s,F,front,wet)=>s.mu*(1+(s.wetK-1)*wet)*Math.pow((front?s.FrefF:s.FrefR)/Math.max(400,F/2),.11);
// The same car on gravel, snow or ice: tires made for loose ground keep most of their grip, slicks keep almost none
export const SURF={gravel:{k:.74,name:'Gravel'},snow:{k:.58,name:'Snow'},ice:{k:.40,name:'Ice'}};
export function onSurface(s,def){ const q=def.surf&&SURF[def.surf]; if(!q||s.surf===def.surf) return s; const L=def.surf==='ice'||def.surf==='snow'?s.iceK:s.looseK; return {...s,surf:def.surf,mu:Math.min(1.25,s.mu*q.k*L+ (1.02*q.k)*(1-Math.min(1,s.mu))*.4),pk:s.pk*1.5}; }
// On a road made of more than one thing: this car's grip at every point, against dry tarmac. null when it is the same all the way
export const roadGrip=(s,id)=>{const q=ROADS[id];if(q.t==='h')return q.k*(q.id==='water'?.72+.28*s.wetK:1);const L=q.t==='s'?s.iceK:s.looseK;return Math.min(1.25,s.mu*q.k*L+1.02*q.k*(1-Math.min(1,s.mu))*.4)/s.mu};
export function gripMap(s,T){ if(!T.SU)return null;const k=ROADS.map((q,i)=>roadGrip(s,i)),N=T.N,A=new Float32Array(N);for(let i=0;i<N;i++)A[i]=k[T.SU[i]];for(let p=0;p<2;p++){const B=A.slice();for(let i=0;i<N;i++)A[i]=(B[(i+N-1)%N]+2*B[i]+B[(i+1)%N])/4}return A }
// Best pulling force at each speed (m/s index) in the best gear
function force(s){
  s.F=[];s.Fg=[]; if(!s.ready){ for(let v=0;v<150;v++)s.F.push(0); s.vmax=0; return; }
  const boostK=s.kind==='turbo'?clamp(1-s.tau*.16,.8,1):1;
  for(let v=0;v<150;v++){
    let best=0,bg=0;
    s.gears.forEach((g,i)=>{ const rpm=Math.max(v/s.r*g*s.fd*30/Math.PI,clamp(s.redline*.42,1800,4400)); if(rpm>s.redline+60) return;
      const f=torqueAt(s,rpm,boostK)*g*s.fd*s.eff/s.r; if(f>best){best=f;bg=i} });
    s.F.push(best); s.Fg.push(bg);
  }
  // rpm at which each gear should hand over to the next one
  s.up=s.gears.map((g,i)=>{ const n=s.gears[i+1]; if(!n) return 1e9; for(let r=s.peakRpm||3000;r<s.redline-90;r+=50){ if(torqueAt(s,r,boostK)*g<torqueAt(s,r*n/g,boostK)*n) return Math.max(r,s.redline*.72); } return s.redline-90; });
  let vm=0; for(let v=1;v<150;v++){ if(s.F[v]>drag(s,v)) vm=v; } s.vmax=vm;
}
export const drag=(s,v)=>.5*RHO*(s.cda-s.drs)*v*v+s.mass*G*.012*(1+v/60);
// Most force the driven tires can take when accelerating in a straight line
export function traction(s,v,ax,wet=0,scale=1){
  const D=.5*RHO*v*v, tr=s.mass*ax*s.h/s.wb;
  const Ff=Math.max(200,s.mass*G*s.front*scale+D*s.clF+s.fF-tr), Fr=Math.max(200,s.mass*G*(1-s.front)*scale+D*s.clR+s.fR+tr);
  const mf=muAxle(s,Ff,1,wet)*Ff, mr=muAxle(s,Fr,0,wet)*Fr, d=s.driveF;
  const lk=(.90+.09*s.lock)*1.14;
  if(d<=.02) return mr*lk; if(d>=.98) return mf*lk;
  return Math.min(mf/d,mr/(1-d),mf+mr)*(lk+.02);
}
// Straight-line and braking figures
export function figures(s){
  const o={t60:NaN,t100:NaN,qm:NaN,qmv:0,vmax:0,b60:0,g60:0,g120:0};
  if(!s.ready) return o;
  let v=0,x=0,t=0,ax=.3*G,gear=-1,sh=0;const dt=.01;
  while(t<60&&(x<402.3||isNaN(o.t60)||isNaN(o.t100))){
    const i=clamp(v|0,0,148),g=s.Fg[i];
    if(gear>=0&&g>gear){sh=s.shift;} gear=Math.max(gear,g);
    let F=sh>0?0:s.F[i]+(s.F[i+1]-s.F[i])*(v-i); sh-=dt;
    F=Math.min(F,traction(s,v,ax)*(v<4&&!s.launch?.88:.97));
    const a=(F-drag(s,v))/(s.mass*(1+.03*s.uns)); ax+=(a-ax)*.1; v=Math.max(0,v+a*dt); x+=v*dt; t+=dt;
    if(isNaN(o.t60)&&v*MPH>=60)o.t60=t; if(isNaN(o.t100)&&v*MPH>=100)o.t100=t;
    if(isNaN(o.qm)&&x>=402.3){o.qm=t;o.qmv=v*MPH}
    if(t>30&&a<.02) break;
  }
  o.vmax=s.vmax*MPH;
  o.g60=lateral(s,60/MPH)/G; o.g120=lateral(s,120/MPH)/G;
  let bv=60/MPH,bx=0; while(bv>0){ bv-=braking(s,bv)*.005; bx+=bv*.005; } o.b60=bx*3.281;
  return o;
}
export function lateral(s,v,wet=0,load=1){ // steady cornering acceleration m/s2
  const D=.5*RHO*v*v; const Ff=s.mass*G*s.front*load+D*s.clF+s.fF, Fr=s.mass*G*(1-s.front)*load+D*s.clR+s.fR;
  const af=muAxle(s,Ff,1,wet)*Ff/(s.mass*s.front), ar=muAxle(s,Fr,0,wet)*Fr/(s.mass*(1-s.front));
  return Math.min(af,ar*.97)*SIDEG;
}
export function braking(s,v,wet=0,load=1){
  const D=.5*RHO*v*v, F=s.mass*G*load+D*(s.clF+s.clR)+s.fan;
  const g=muAxle(s,F/2,1,wet)*F*.96;
  return (Math.min(g,s.brake)+.5*RHO*s.cda*v*v)/s.mass;
}
