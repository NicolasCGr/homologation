// The other drivers. They sit in real cars with the same physics as yours, and they have hands, eyes and habits of their own:
// everybody has a line of their own, brakes a little earlier or later, keeps to a lane off the start, looks for room before
// passing and leaves room for you. Nothing here moves a car directly. A driver only turns the wheel and presses the pedals.
import {Vehicle} from './vehicle.js';
import {lapSim} from './lapsim.js';
import {G,lateral,drag,gripMap} from './perf.js';
import {corners} from './coach.js';
import {locate} from './track.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},TAU=2*Math.PI;
const rng=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
// how fast a driver goes, from 0 to 1: share of the grip used in bends, how hard they brake
export const HAND={bend:[.80,.96],brake:[.52,.98],side:2.35,edge:1.15,think:1/30,la:.32,lb:.0035,ge:1,gy:.4,blur:12};
export class Driver{
  // skill: 0 to 1. seed: fixes the habits, so the same name always drives the same way
  constructor(T,spec,o={}){ const R=this.R=rng(((o.seed|0)+3)*7919+17);for(let i=0;i<5;i++)R();this.T=T;this.car=new Vehicle(spec,T,{tcs:1,abs:1,esc:1,auto:1,ground:o.ground});const s=this.s=this.car.s;this.skill=o.skill??.6;this.boost=0;
    this.react=.05+.20*R();this.use=.84+.14*R();this.nerve=.25+.75*R();this.late=(R()-.5)*.10;this.w=[.12+.20*R(),70+50*R(),TAU*R(),.05+.09*R(),24+16*R(),TAU*R()];this.slip=.006+.012*R();this.lazy=.85+.4*R();
    this.lim=T.hw-HAND.edge;this.lo=-this.lim;this.hi=this.lim;this.vl=0;this.vh=0;this.lane=null;this.s1=-1e9;this.cap=1e9;this.pass=null;this.held=0;this.rest=0;this.beside=0;this.st=0;this.tk=0;this.t=0;this.err=0;this.ec=null;this.inp={steer:0,thr:0,brk:0,hb:0,nos:0,hold:0};this.stuck=0;if(o.run!==undefined)this.R=rng(o.run); // habits stay the same, the race does not
    // side grip and best braking along the road, from the ideal lap
    const P=this.P=o.prof||lapSim(T,s),N=T.N,A=this.A=new Float32Array(N),wet=T.def.wet||0,gk=gripMap(s,T),lat=[];for(let v=0;v<150;v++)lat.push(lateral(s,v,wet));
    for(let i=0;i<N;i++){const v=P.V[i],q=clamp(v,0,148.9),j=q|0,bk=Math.abs(T.BK[i])*Math.sign(T.BK[i]*T.LK[i]||1),ld=Math.max(.35,1+v*v*T.KV[i]/G+(bk>0?v*v*Math.abs(T.LK[i])*Math.sin(bk)/G:0));A[i]=Math.max(2,(lat[j]+(lat[j+1]-lat[j])*(q-j))*.94*ld*(gk?gk[i]:1)+G*Math.sin(bk))}
    this.C=corners(T);this.n=0;this.V=new Float32Array(170);this.K=new Float32Array(170);this.D=new Float32Array(176);this.X=new Float32Array(176);this.Z=new Float32Array(176);this.B=new Float32Array(240);this.Q=new Float32Array(240) }
  // put the car on the road: p in samples from the start line, d meters to the left of the middle
  set(p,d,v=0){ const T=this.T,i=Math.floor(p),f=p-i,c=this.car;c.reset(i,d,v);const a=T.wrap(i),b=T.wrap(i+1),L=A=>A[a]+(A[b]-A[a])*f;c.x=L(T.X)+L(T.TZ)*d;c.z=L(T.Z)-L(T.TX)*d;locate(T,c.x,c.z,c.loc);c.y=c.loc.y;this.p=p;this.li=c.loc.i+c.loc.f;this.n=0;this.pass=null;this.held=0 }
  // on the grid: stay in this lane, and find the way over to your own line later, without hurry
  start(p,d){ this.set(p,d);this.lane=d;this.lo=this.hi=d;this.vl=this.vh=0;this.s1=p*this.T.ds+30+45*this.R();this.t=0 }
  // the line this driver likes, s meters into the race
  line(i,s){ const w=this.w;return this.T.D[i]*this.use+w[0]*Math.sin(s/w[1]+w[2])+w[3]*Math.sin(s/w[4]+w[5]) }
  // who is around, where there is room, and how fast it is safe to go behind somebody. The answer is a part of the road, from lo to hi, and a speed
  look(F,me,dt){ const T=this.T,v=Math.max(0,me.v),d=me.d,lim=this.lim;let lo=-lim,hi=lim,fr=null,fg=1e9,bs=null;this.rest-=dt;
    const gap=q=>{const g=(q.prog-me.prog)*T.ds;return g-Math.round(g/T.L)*T.L};
    for(const q of F){ if(q===me)continue;const g=gap(q),rv=q.v-v;if(g<-15-Math.max(0,rv)*.9||g>16+v*1.1+(rv<0?rv*rv/13:0))continue;const dq=q.d-d,ad=Math.abs(dq);
      // the closest it gets in the next half second or so
      const nr=g*(g+rv*.6)<0?0:Math.min(Math.abs(g),Math.abs(g+rv*.6));
      if(nr<8.5&&ad>1.05){const w=HAND.side-3.2*(1-ss(8.5,5.4,nr));if(dq>0)hi=Math.min(hi,q.d-w);else lo=Math.max(lo,q.d+w);if(Math.abs(g)<4.6&&ad<4.4&&g>(q.me?.6:-.6))bs=q}
      if(g>0&&g<fg&&ad<2.02){fg=g;fr=q} }
    const free=this.free||0,cn=this.next(),jj=Math.min(this.n+1,Math.round((8+v*.8)/T.ds)),ahead=this.n?this.D[jj+2]:d;
    // somebody slower in front: come close, then go past on the side that has room. Best on the inside before a bend, on the outside only with a long straight ahead
    const bent=cn&&cn.c.sev<5;
    if(this.pass){const P=this.pass,g=gap(P.q),L=P.q.d+P.S*HAND.side*1.05,out=bent&&cn.c.dir!==P.S&&cn.d<12+v*.45&&g>1.5;P.t+=dt;if(g<-6.2||g>12+v*.3||P.t>9||out||Math.abs(L)>lim+.35){if(g>0)this.rest=.5+.7*(1-this.nerve);this.pass=null}else if(P.S>0)lo=Math.max(lo,Math.min(lim,L));else hi=Math.min(hi,Math.max(-lim,L))}
    else if(fr){const cl=v-fr.v,tc=(fg-5)/Math.max(.1,cl),near=fg<6.5+v*.20&&free>fr.v+.3||cl>1.2&&tc<2;this.held=near?this.held+dt:Math.max(0,this.held-dt);
      if(this.held>(cl>4?.05:.10+.5*(1-this.nerve))&&this.rest<=0){ let b=null;for(const S of [1,-1]){const L=fr.d+S*HAND.side*1.05,inn=bent&&cn.c.dir===S;if(Math.abs(L)>lim||bent&&!inn&&cn.d<30+v*1.5&&cl<4||bent&&cn.d===0&&cl<2)continue;let ok=1;for(const o of F)if(o!==me&&o!==fr){const g=gap(o);if(g>-9-Math.max(0,o.v-v)&&g<fg+9&&Math.abs(o.d-L)<2.15){ok=0;break}}if(!ok)continue;
          const c=Math.abs(L-d)*.6+Math.abs(L-ahead)*.3-(inn&&cn.d<190?2:0);if(!b||c<b.c)b={S,c}}
        if(b&&b.c<4.6)this.pass={q:fr,S:b.S,t:0};else this.rest=.2 } }
    else this.held=0;
    let cap=1e9;if(fr){const need=5.2+.045*v,e=fg-need;cap=e<0?fr.v+e*1.6:Math.sqrt(fr.v*Math.abs(fr.v)+2*6.2*e);cap=Math.max(cap,fr.v>3?1.5:0)}
    // two cars side by side for corner after corner: whoever is a nose behind gives in after a while
    this.beside=bs?this.beside+dt:Math.max(0,this.beside-dt*2);if(bs&&this.beside>1.2+2.6*this.nerve){cap=Math.min(cap,bs.v-1.8);if(this.beside>3.8+2.6*this.nerve)this.beside=0}
    if(this.t<60&&this.lane!==null){if(me.prog*T.ds<this.s1)lo=hi=this.lane;else this.lane=null}
    if(lo>hi){const m=clamp((lo+hi)/2,-lim,lim);lo=hi=m;cap=Math.min(cap,v-1.2)}
    this.cap=cap;
    // the free part of the road follows slowly. In a bend nobody dives back to the line: they stay out wide or in tight until the road comes to them
    const now=this.n?this.D[2]:d,bend=cn&&cn.c.sev<5&&(cn.d<8+v*.25),r=(bend?.75:2.1)*this.lazy;
    if(lo>this.lo)this.lo=Math.max(this.lo,Math.min(lo,now));if(hi<this.hi)this.hi=Math.min(this.hi,Math.max(hi,now));
    const go=(x,vx,to,out)=>{const m=out?r:3,w=clamp((to-x)*2.2,-m,m);vx+=clamp(w-vx,-7*dt,7*dt);return [x+vx*dt,vx]};
    [this.lo,this.vl]=go(this.lo,this.vl,lo,lo<this.lo);[this.hi,this.vh]=go(this.hi,this.vh,hi,hi>this.hi);if(this.lo>this.hi){const m=(this.lo+this.hi)/2;this.lo=this.hi=m} }
  next(){ const T=this.T,i=this.car.loc.i;let b=null,bd=1e9;for(const c of this.C){const n=T.wrap(c.i1-c.i0),q=T.wrap(i-c.i0);if(q<=n)return {c,d:0};const d=(T.N-q)*T.ds;if(d<bd){bd=d;b=c}}return b?{c:b,d:bd}:null }
  // the next seconds: where to put the car, and how fast that can be driven
  plan(){ const T=this.T,c=this.car,i0=c.loc.i,s0=(this.p-c.loc.f)*T.ds,u=Math.max(3,c.u),ds=T.ds,k=clamp(this.skill+this.boost,0,1.08),lim=this.lim,n=Math.min(150,Math.round((26+u*.9+u*u/(2*7.2))/ds)),D=this.D,X=this.X,Z=this.Z,V=this.V,K=this.K,lo=this.lo,hi=this.hi,el=lo>-lim+.05?.5:.01,eh=hi<lim-.05?.5:.01,sp=(z,e)=>.5*(z+Math.sqrt(z*z+e));
    // the line, moved over to where there is room. The way there and back is drawn out, because a sudden bend in the path costs speed
    const H=HAND.blur,B=this.B,free=lo<=-lim+.05&&hi>=lim-.05;let m=n+5+2*H;if(!free){for(let q=0;q<m;q++){const j=q-2-H,a=this.line(T.wrap(i0+j),s0+j*ds);B[q]=(hi-lo<.6?(lo+hi)/2:a+sp(lo-a,el)-sp(a-hi,eh))-a}
      const h=H>>1,Q=this.Q;for(const [f,t] of [[B,Q],[Q,B]]){let z=0;for(let q=-h;q<=h;q++)z+=f[Math.max(0,Math.min(m-1,q))];for(let q=0;q<m;q++){t[q]=z/(2*h+1);z+=f[Math.min(m-1,q+h+1)]-f[Math.max(0,q-h)]}}}
    for(let j=-2;j<=n+2;j++){const i=T.wrap(i0+j),d=clamp(this.line(i,s0+j*ds)+(free?0:B[j+2+H]),-lim,lim);D[j+2]=d;X[j+2]=T.X[i]+T.TZ[i]*d;Z[j+2]=T.Z[i]-T.TX[i]*d}
    const g=HAND.bend[0]+(HAND.bend[1]-HAND.bend[0])*k,br=(HAND.brake[0]+(HAND.brake[1]-HAND.brake[0])*k)*(1+this.late),sl=c.off>.4?.62:1;
    // now and then somebody comes in a touch too fast and has to use more of the road
    const cn=this.next();if(cn&&cn.c!==this.ec){this.ec=cn.c;this.err=this.R()<this.slip*4&&cn.c.sev<5?.035+.035*this.R():0}
    for(let j=0;j<=n;j++){const i=T.wrap(i0+j),a=j,b=j+2,q=j+4,x1=X[b]-X[a],z1=Z[b]-Z[a],x2=X[q]-X[b],z2=Z[q]-Z[b],kk=2*(z1*x2-x1*z2)/(Math.hypot(x1,z1)*Math.hypot(x2,z2)*Math.hypot(X[q]-X[a],Z[q]-Z[a]));K[j]=kk;V[j]=Math.min(140,g*sl*(1+this.err)*Math.sqrt(this.A[i]/Math.max(1e-4,Math.abs(kk))))}
    V[n]=Math.min(V[n],this.P.V[T.wrap(i0+n)]);
    for(let j=n-1;j>=0;j--){const v=V[j+1],B=this.P.brk[clamp(v|0,0,149)]*br*(this.P.gk?Math.min(1,this.P.gk[T.wrap(i0+j)]*1.05):1),sd=Math.min(1,V[j]>0?v/V[j]:1),a=B*Math.sqrt(Math.max(.12,1-sd*sd*sd*sd*.9))+G*T.SL[T.wrap(i0+j)],m=Math.sqrt(v*v+2*Math.max(.8,a)*ds);if(V[j]>m)V[j]=m}
    this.n=n;this.pi=i0;this.free=V[1] }
  // F: everybody on the road, me: this car's entry in it, go: seconds since the lights went out
  step(dt,F,me,go=9){ const T=this.T,c=this.car,I=this.inp,s=c.s;this.t+=dt;
    if((this.tk-=dt)<=0||!this.n){this.tk+=HAND.think;if(this.tk<0)this.tk=HAND.think;this.look(F,me,HAND.think);this.plan()}
    const lc=c.loc,u=Math.max(2.5,c.u);let r=T.wrap(lc.i-this.pi)+lc.f;if(r>this.n-3)r=Math.max(0,Math.min(r,this.n-3));
    // the wheel: aim at a point on the way ahead
    const Ld=5+u*(HAND.la+u*HAND.lb),q=Math.min(this.n+1,r+Ld/T.ds),j=Math.floor(q),f=q-j,tx=this.X[j+2]+(this.X[j+3]-this.X[j+2])*f-c.x,tz=this.Z[j+2]+(this.Z[j+3]-this.Z[j+2])*f-c.z,e=wrapA(Math.atan2(tx,tz)-c.psi),kp=2*Math.sin(clamp(e,-1.4,1.4))/Math.max(3,Math.hypot(tx,tz));
    // what the bend ahead asks for, corrected gently by where the car is really going. The hands in vehicle.js turn that into wheel
    const kq=Math.min(this.n,r+u*.10/T.ds),kj=Math.floor(kq),kf=this.K[kj]+((this.K[kj+1]||0)-this.K[kj])*(kq-kj);
    const w=kp+HAND.ge*.25*(kp-kf)+HAND.gy*.5*(kp-c.r/u);this.st+=(w-this.st)*Math.min(1,dt*13);
    // the pedals: follow the speed plan, and stay behind whoever is in front
    const h=Math.min(this.n-1,Math.floor(r+u*.05/T.ds)),v0=this.V[h],v1=this.V[h+1],vt=Math.min(v0,this.cap),ff=this.cap<v0?0:clamp((v1*v1-v0*v0)/(2*T.ds),-14,2),ac=ff+(vt-c.u)*2.4,vv=clamp(c.u|0,0,149);
    let thr=0,brk=0;if(ac>-.6)thr=clamp((ac*s.mass+drag(s,Math.max(0,c.u)))/Math.max(500,s.F[vv]*.92),0,1);if(ac<-1.0)brk=clamp((-ac*s.mass-drag(s,Math.max(0,c.u)))/Math.max(2000,s.brake*1.40),0,1);
    if(go<this.react){thr=0;brk=0}if(this.ease)thr=Math.min(thr,this.ease);
    I.k=this.st;I.thr=thr;I.brk=brk;I.hold=go<0?1:0;c.step(dt,I);
    const ni=c.loc.i+c.loc.f;let d=ni-this.li;if(d>T.N/2)d-=T.N;if(d<-T.N/2)d+=T.N;this.li=ni;this.p+=d;
    // stuck against something for a while: back on the road, like your own R key
    this.stuck=go>4&&c.speed<2?this.stuck+dt:0;if(this.stuck>2.5){this.stuck=0;const i=c.loc.i;c.reset(i,T.D[i],8);this.li=c.loc.i+c.loc.f;this.n=0;this.lo=-this.lim;this.hi=this.lim} }
}
// Two cars touching: both are pushed apart and each hands over part of its speed. Returns how hard it was, in m/s
export function touch(a,b,o={}){ const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>26)return 0;const sa=Math.sin(a.psi),ca=Math.cos(a.psi),sb=Math.sin(b.psi),cb=Math.cos(b.psi);let h=null;for(const p of [1.25,-1.25])for(const q of [1.25,-1.25]){const x=dx+sb*q-sa*p,z=dz+cb*q-ca*p,l=Math.hypot(x,z);if(l<1.92&&(!h||l<h.l))h={l,x:x/(l||1),z:z/(l||1),p,q}}
  if(!h)return 0;const pen=1.92-h.l,ka=o.ka??.5,kb=1-ka;a.x-=h.x*pen*ka;a.z-=h.z*pen*ka;b.x+=h.x*pen*kb;b.z+=h.z*pen*kb;
  let ax=sa*a.u+ca*a.v,az=ca*a.u-sa*a.v,bx=sb*b.u+cb*b.v,bz=cb*b.u-sb*b.v;const rel=(ax-bx)*h.x+(az-bz)*h.z;if(rel<=0)return 0;const ma=a.s.mass,mb=b.s.mass,J=1.24*rel/(1/ma+1/mb),ja=J/ma,jb=J/mb;
  touch.ja=ja;touch.jb=jb;touch.a=[h.x*ca-h.z*sa,h.x*sa+h.z*ca,h.p*.9];touch.b=[-h.x*cb+h.z*sb,-h.x*sb-h.z*cb,h.q*.9];ax-=h.x*ja;az-=h.z*ja;bx+=h.x*jb;bz+=h.z*jb;a.u=sa*ax+ca*az;a.v=ca*ax-sa*az;b.u=sb*bx+cb*bz;b.v=cb*bx-sb*bz;a.r+=clamp((h.x*ca-h.z*sa)*h.p*-rel*.02,-.5,.5);b.r+=clamp((h.x*cb-h.z*sb)*h.q*rel*.03,-.5,.5);return rel }

// Everybody on the track together. R: the rivals, each with a driver in r.drv. The race asks it to move them all, lets cars touch, and counts their laps.
// near: how much they ease off when they are far in front of you, chase: how much harder they push when you get away
export class Field{
  constructor(T,R,o={}){ this.T=T;this.R=R;this.laps=o.laps||2;this.near=o.near??.22;this.chase=o.chase??.20;this.me={prog:0,d:0,v:0,me:1};this.A=this.F=[...R,this.me];this.order=0;this.hits=0;this.bumps=[] }
  // a car that is out of the race and off the road
  drop(r){this.A=this.A.filter(q=>q!==r)}
  // lanes off the start: two columns, eight meters apart
  grid(slot,order){ this.R.forEach((r,i)=>{const [p,d]=slot(order?order.indexOf(i):i);r.drv.start(p,d);r.lap=0;r.lt=0;r.best=NaN;r.done=0;this.copy(r)}) }
  copy(r){ const c=r.drv.car,l=c.loc;r.x=c.x;r.y=c.y;r.z=c.z;r.psi=c.psi;r.v=c.u;r.d=l.d;r.prog=r.drv.p;r.slope=l.slope;r.bank=l.bank;r.wa=c.wa;r.brk=c.brk>.08?1:0 }
  // me: your car and how far it has come. go: seconds since the lights. over: you have crossed the line. onHit: called when a rival touches you
  step(dt,car,prog,go,over){ const T=this.T,R=this.R,m=this.me;if(car){m.prog=prog;m.d=car.loc.d;m.v=car.u;this.F=this.A}else this.F=this.R;
    this.bumps.length=0;for(const r of R){ if(r.gone)continue;const D=r.drv;let b=0;if(car&&!over&&!r.done&&go>6){const g=(r.prog-prog)*T.ds;b=g>40?-this.near*clamp((g-40)/260,0,1):g<-12?this.chase*clamp((-g-12)/130,0,1):0}D.boost+=(b-D.boost)*Math.min(1,dt*.5);{let w=0;for(const q of this.F)if(q!==r){const g=(q.prog-r.prog)*T.ds;if(g>3&&g<30&&Math.abs(q.d-r.d)<1.6)w=Math.max(w,1-(g-3)/27)}const c=D.car;c.draft=(c.draft||0)+(w-(c.draft||0))*dt*4}D.ease=r.done?.55:0;if(r.done)D.boost=-.35;D.step(dt,this.F,r,go);if(r.dm)for(const e of D.car.ev)if(e[0]==='wall'&&e[1]>2.2)this.bumps.push([r,e[1]*1.15,e[3],e[4],0]);D.car.ev.length=0 }
    for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++)if(!R[i].gone&&!R[j].gone&&touch(R[i].drv.car,R[j].drv.car)>.8){this.hits++;if(R[i].dm&&touch.ja+touch.jb>4.4)this.bumps.push([R[i],touch.ja,...touch.a],[R[j],touch.jb,...touch.b])}
    for(const r of R){ if(r.gone)continue;this.copy(r);r.lt+=dt;const lp=Math.floor(r.prog/T.N);if(lp>r.lap){if(!(r.lt>=r.best))r.best=r.lt;r.lap=lp;r.lt=0;if(lp>=this.laps&&!r.done){r.done=1;r.fT=go;r.place=++this.order}} } }
}
