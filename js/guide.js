// The key guide: works out which keys a good drift needs right now, and says why.
// One rule does all of it: hold the key that points to where the road goes, let go when the car is heading there.
// Its line runs through the painted zones, so whoever follows it also collects the marks. The demo lap is driven by the same rule.
import {corners} from './coach.js';
const D=180/Math.PI,wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},K=s=>s>0?'A':'D';
// How the guide drives. d0, dv: how far ahead it looks, in meters and seconds. on, off: how far the line the car takes by itself may be from the
// wanted one before a key is pressed or let go, as a share of the grip. enter: seconds before a bend to start the slide. hold: shortest time between two changes.
// amp, walls: how much of the way to the painted zones it goes, on open roads and between walls.
export const AIM={d0:8,dv:.62,road:1.25,on:.24,off:.06,hold:.20,enter:.45,rel:.9,loose:.2,amp:.85,walls:.8,wide:.35,in:.60,out:.55,read:.6};
export const LIGHT={...AIM,amp:.6,walls:.5};
// with the drift help switched off nothing slows the car for you, so there is advice on speed as well
export const RAW={...AIM,amp:.3,walls:.15,enter:.6,raw:1};
export const SETS=[RAW,LIGHT,AIM];
export class Guide{
  // early: seconds to look ahead for the reaction time of whoever follows. link: also shows how to swing from one slide straight into the next. show: drives the demo
  constructor(T,o={}){ this.T=T;this.show=o.show||0;this.early=o.early??(this.show?.02:.30);this.link=o.link||0;this.level(o.lvl??2);this.key={steer:0,thr:1,brk:0,hb:0,nos:0};this.hold=0;this.hb=0;this.hbs=0;this.wait=0;this.say='';this.sayT=0;this.rate=0;this.p0=null;this.e=0;this.edge=0;this.ds=null;
    const N=T.N,w=T.hw,m=x=>Math.round(x/T.ds),C=this.C=corners(T).filter(c=>c.sev<=4).sort((a,b)=>a.i0-b.i0);this.aft=new Map(C.map((c,k)=>{const q=C[(k+1)%C.length];return [c,{c:q,gap:((q.i0-c.i1)%N+N)%N*T.ds}]}));
    // the line through the zones: wide on the way in, blue in the middle, orange on the way out
    const Q=[];for(const c of C)Q.push([T.wrap(c.i0-m(12)),-c.dir*w*AIM.wide],[c.ia,c.dir*w*AIM.in],[T.wrap(c.i1+m(5)),-c.dir*w*AIM.out]);Q.sort((a,b)=>a[0]-b[0]);const Z=this.Z=new Float32Array(N);if(Q.length>1)for(let q=0;q<Q.length;q++){const a=Q[q],b=Q[(q+1)%Q.length],n=((b[0]-a[0])%N+N)%N||N;for(let j=0;j<n;j++){const t=j/n,s=t*t*(3-2*t);Z[T.wrap(a[0]+j)]=a[1]+(b[1]-a[1])*s}} }
  level(l){ this.lvl=l;this.P=SETS[l]||AIM }
  // the bend the car is in, or the next one with the distance to it
  next(i){ const T=this.T;let b=null,bd=1e9;for(const c of this.C){const n=((c.i1-c.i0)%T.N+T.N)%T.N,q=((i-c.i0)%T.N+T.N)%T.N;if(q<=n)return {c,d:0,left:(n-q)*T.ds,done:q/n};const d=(T.N-q)*T.ds;if(d<bd){bd=d;b=c}}return b?{c:b,d:bd,left:0,done:0}:null }
  // the sideways pull it takes to get from here onto the line, in m/s². Left is positive. Looks ahead by the time a person needs to react
  aim(c,dt,V,dir){ const T=this.T,P=this.P,t=this.early,px=c.x+Math.sin(dir+this.rate*t*.5)*V*t,pz=c.z+Math.cos(dir+this.rate*t*.5)*V*t,h=dir+this.rate*t;let i=c.loc.i,x=0;const L=P.d0+V*((c.w>.35||this.soon<V*1.3?P.dv:P.road)+t);while(x<L){x+=T.LD[i];i=T.wrap(i+1)}const o=this.Z[i]*(T.def.run<3.2?P.walls:P.amp),dx=T.X[i]+T.TZ[i]*o-px,dz=T.Z[i]-T.TX[i]*o-pz,e=wrap(Math.atan2(dx,dz)-h);this.e=e*D;return 2*V*V*Math.sin(Math.max(-1.5,Math.min(1.5,e)))/Math.max(6,Math.hypot(dx,dz)) }
  // how much the road turns in the next two seconds, in degrees, and how soon that starts
  turns(c,V){ const T=this.T;let i=c.loc.i,x=0,b=0;const h=Math.atan2(T.TX[i],T.TZ[i]);this.soon=1e9;while(x<20+V*1.9){x+=T.LD[i]*2;i=T.wrap(i+2);const q=Math.abs(wrap(Math.atan2(T.TX[i],T.TZ[i])-h))*D;if(q>14&&this.soon>1e8)this.soon=x;b=Math.max(b,q)}return b }
  // sideways place on the road t seconds from now if the car keeps turning the way it does, left is positive
  side(c,dir,V,t){ const T=this.T,L=V*t,a=dir+this.rate*t*.5;let i=c.loc.i,x=0;while(x<L){x+=T.LD[i];i=T.wrap(i+1)}return (c.x+Math.sin(a)*L-T.X[i])*T.TZ[i]-(c.z+Math.cos(a)*L-T.Z[i])*T.TX[i] }
  step(c,dt){ const T=this.T,P=this.P,k=this.key,V=Math.max(4,c.speed),beta=Math.atan2(c.v,Math.max(1,c.u)),dir=c.psi+beta,sliding=c.w>.35;this.hold-=dt;this.wait-=dt;if(this.p0!==null)this.rate+=(Math.max(-2,Math.min(2,wrap(dir-this.p0)/dt))-this.rate)*Math.min(1,dt*8);this.p0=dir;
    const turn=this.turns(c,V),an=this.aim(c,dt,V,dir),nx=this.next(c.loc.i),near=nx?nx.d:1e9,ang=Math.abs(beta)*D,inside=ang>6?-Math.sign(beta):0,mid=sliding&&nx&&near===0&&nx.c.dir===inside&&nx.left>V*.35;
    // what the car does with each key, and which one comes closest to the line
    const cap=c.capN||9,aid=c.line?c.aid:0,free=q=>inside?inside*cap*(q*inside>0?1:q*inside<0?.3:.74):q*cap,pull=q=>sliding?free(q)*(1-aid)+(aid?c.line[q+1]*aid:0):q*cap*.84+(aid?c.line[1]*.3*aid:0);
    let st=0,plan=this.lvl>1;
    if(plan){ // with full help the car keeps to its lane, so the keys follow a simple plan: into the bend all the way through, then let it run out
      if(nx&&near===0&&(sliding||nx.left>V*.5)){const D0=nx.c.dir,af=this.aft.get(nx.c),same=af&&af.gap<V*.9&&af.c.dir===D0,swing=af&&af.gap<V*.8&&af.c.dir===-D0,out=nx.left<V*P.rel+3;
        if(!out||same)st=D0;else if(swing)st=-D0;else st=c.loc.d*D0>-T.hw*.5?-D0:0}
      else if(nx&&near<V*1.1&&sliding&&inside&&nx.c.dir===-inside)st=near<V*.55+4?-inside:0;
      else{const o=nx&&near<V*3.2?-nx.c.dir*T.hw*P.wide*P.amp:0,q=o-c.loc.d,w=k.steer?1.2:3.2;st=near>V*.9&&!sliding&&Math.abs(q)>w&&V>12?Math.sign(q):sliding&&!nx?0:0;if(st&&Math.sign(this.e)===-st&&Math.abs(this.e)>4)st=0} }
    else{const w0=pull(0),d=(an-w0)/cap,on=(k.steer?P.off:P.on)+(sliding||near<V*1.3?0:.08);st=d>on?1:d<-on?-1:0;if(k.steer&&st===-k.steer&&Math.abs(d)<P.on)st=0;
      if(mid){ // in the bend the key into it stays down, it holds the angle. Let go only when the line gets too tight
        const over=(pull(inside)-an)*inside/cap;if(st===-inside&&over<.75)st=0;if(st===0&&over<(k.steer===inside?.40:.22)&&nx.left>V*.6)st=inside}}
    const far=(c.ch?c.ch.angle:50)+9;if(ang>far)st=beta>0?1:-1;
    // the slide starts a moment before the bend does
    const go=nx&&!sliding&&near<4+V*(P.enter+this.early+(T.def.surf?P.loose:0))&&V>9&&(near>0||nx.left>V*.5);if(go)st=nx.c.dir;
    k.thr=1;k.brk=0;if(st!==k.steer&&(this.hold<=0||go)){k.steer=st;this.hold=P.hold}
    if(this.hb>0){this.hb-=dt;k.hb=1}else{k.hb=0;if(go&&this.wait<=0&&k.steer===nx.c.dir){this.hb=.24;this.wait=1.8;k.hb=1}}
    if(!this.lvl){const vt=Math.sqrt(cap*.84*(c.brad||400));if(V>vt*1.03)k.thr=0;if(V>vt*1.16&&!sliding)k.brk=1;if(sliding&&ang>far-12&&this.rate*inside<.9)k.thr=0}
    // a warning only when the car really is about to leave the road and nobody is steering away yet: 1 is the left edge, -1 the right one
    const s=this.side(c,dir,V,.4),lim=T.hw+.5,ed=c.open||V<8?0:s>lim?1:s<-lim?-1:0;this.edge=ed&&c.steerN*ed>-.25?ed:0;this.edT=this.edge?(this.edT||0)+dt:0;
    // which part of the bend this is
    let ph;if(!sliding)ph=nx&&(near<V*.6||near===0)&&k.steer===nx.c.dir?'enter':nx&&near<V*1.9?'ready':'road';
    else{const af=nx&&this.aft.get(nx.c),go=near>0?near:nx?af.gap+nx.left:1e9,to=near>0?nx&&nx.c:af&&af.c;ph=mid?'turn':to&&go<V*1.4?to.dir===inside?'same':'link':'exit'}
    this.words(dt,ph,inside,nx,Math.abs(beta)*D);return k }
  // the words say what the keys do and what for, and stay long enough to be read
  words(dt,ph,inside,nx,ab){ const k=this.key,st=k.steer,to=nx?nx.c.dir:0,I=inside||st,out=st&&st===-inside,z=this.ds&&this.ds.on&&this.ds.zone;let s,q=0;
    if(k.brk)s='Too fast. Tap S',q=1;else if(!k.thr)s='Let go of W for a moment';
    else if(this.edT>.08)s=`Tap ${K(-this.edge)}, the edge is close`,q=1;
    else if(z&&ab>24&&ab<62)s=z.in?'Perfect, hold it':'Perfect, right out to the edge',q=1;
    else if(ph==='enter')s=!st?`Get ready: ${K(to)} and Space`:k.hb||this.wait<=0||this.hbs>0?`Hold ${K(st)} and tap Space`:`Keep ${K(st)} down`,q=/Space$/.test(s);
    else if(ph==='ready')s=`Get ready: ${K(to)} and Space`;
    else if(ph==='turn')s=st===I&&st?`Keep ${K(I)} down`:out?nx.done<.5?`Tap ${K(st)}, then slide into the blue zone`:`Tap ${K(st)}, run out to the orange zone`:`Let go of ${K(I)}, keep W down`;
    else if(ph==='same')s=st===I&&st?`Keep ${K(I)} down`:'Next bend goes the same way';
    else if(ph==='link'||this.link&&out)s=out?`Swing across: hold ${K(st)}`:'Hold W';
    else s=out&&ab>14?`Tap ${K(st)} to straighten`:'Hold W';
    this.hbs=k.hb?.5:this.hbs-dt;this.sayT+=dt;if(this.say[0]==='P'&&s[0]!=='P')q=1; // praise stops the moment it is no longer true
    if(s!==this.say&&(this.sayT>this.P.read||!this.say||q&&this.sayT>.2)){this.say=s;this.sayT=0} }
}
