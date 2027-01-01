// Drift scoring. Every corner is marked out of 100 for how good the slide was: angle, line and speed. Together they are worth 60 points.
// The other 40 are for style: how much of the whole lap the car is sideways, anywhere on the road, at a good angle and speed.
import {corners} from './coach.js';
import {ground} from './slide.js';
const D=180/Math.PI,G=9.81,clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const MEDALS=['No medal','Bronze','Silver','Gold','Platinum'];
export const LIMIT=[0,35,55,70,88]; // the average that earns each medal, the same at every venue
export const medalFor=score=>{const s=Math.round(score);return s>=LIMIT[4]?4:s>=LIMIT[3]?3:s>=LIMIT[2]?2:s>=LIMIT[1]?1:0}; // the number on the screen decides
export const GRADES=[[90,'Perfect'],[75,'Great'],[60,'Good'],[40,'Fair'],[0,'Weak']];
export const gradeOf=s=>GRADES.find(g=>s>=g[0])[1];
export const WEIGHT={angle:35,line:40,speed:25};
export const CORNERS=60,STYLE=40; // points for the corners and for the rest of the lap
// sideways for this share of the lap (more of it on loose ground) earns all the style points; hitting something costs the last stretch, in meters; from and to which speed they count, in m/s
export const FLOW={full:.52,loose:.66,v0:9,v1:17,hit:60};
export const GREEN=[25,56]; // full marks for angle, in degrees
// all-wheel drive slides flatter, front-wheel drive flatter still, and the judges know it
export const greenOf=ch=>!ch?GREEN:ch.fwd?[13,38]:ch.awd?[18,46]:GREEN;
const angleMark=(a,g)=>{const lo=g[0]*.36;return a<=lo?0:a<g[0]?(a-lo)/(g[0]-lo):a<=g[1]?1:clamp(1-(a-g[1])/36,.2,1)};
export class DriftScore{
  constructor(T,o={}){ this.T=T;this.laps=o.laps||1;this.need=T.def.surf?FLOW.loose:FLOW.full;const Q=ground(T.def.surf),m=x=>Math.round(x/T.ds),N=T.N,sc=this.sc=T.def.sc||1;
    this.zones=[];this.C=o.noZones?[]:corners(T).filter(c=>c.sev<=4).sort((a,b)=>a.i0-b.i0).map((c,k)=>{const n=((c.i1-c.i0)%N+N)%N,lead=m(10*sc),w=T.hw,mid=T.wrap(c.i0+Math.round(n*ZONE[2]));
      // blue: the inside, around the middle of the bend. orange: the outside, on the way out
      const zi={a:T.wrap(mid-m(8*sc)),n:m(16*sc),side:c.dir,in:1,k},zo={a:T.wrap(c.i1+m(OUT[0]*sc)),n:m(OUT[1]*sc),side:-c.dir,in:0,k};this.zones.push(zi,zo);const R=c.R+w*.25;
      return {k,c,zi,zo,a:T.wrap(c.i0-lead),len:lead+n+m(Math.max(15,OUT[0]+OUT[1])*sc),c0:lead+Math.round(n*.10),c1:lead+Math.round(n*.88),vr:Math.sqrt(Q.ref*G*R),last:-1e9,on:0}});
    this.n=this.C.length*this.laps;this.marks=[];this.sum=0;this.cur=null;this.p=0;this.s0=null;this.ang=0;this.on=false;this.zone=null;this.t=0;this.gap=9;this.side=0;this.sideT=0;this.links=0;this.maxLinks=0;this.long=0;this.top=0;this.flow=0;this.ev=[] }
  // style, from 0 to 1: so far, and for the whole run
  get style(){return this.p>40?clamp(this.flow/(this.p*this.need),0,1):0}
  get styleAll(){return clamp(this.flow/(Math.max(this.p,this.T.L*this.laps)*this.need),0,1)}
  get avg(){return (this.marks.length?this.sum/this.marks.length*CORNERS/100:0)+this.style*STYLE}
  get total(){return this.n?this.sum/Math.max(this.n,this.marks.length)*CORNERS/100+this.styleAll*STYLE:0}
  step(dt,c){ const T=this.T,b=Math.atan2(c.v,Math.max(1,c.u))*D,ab=Math.abs(b),V=c.speed,lc=c.loc;this.ang=c.w>.25||ab>9?b:b*.5;const sl=c.w>.3&&ab>10&&ab<100&&V>5&&c.off<.5&&!c.rev;this.on=sl;this.zone=null;
    const s=lc.s;let d=this.s0===null?0:s-this.s0;if(d>T.L/2)d-=T.L;if(d<-T.L/2)d+=T.L;this.s0=s;this.p+=d;d=Math.max(0,Math.min(d,3));
    const hit=this.cr!==undefined&&c.crashes!==this.cr;this.cr=c.crashes;if(hit)this.flow=Math.max(0,this.flow-FLOW.hit);
    if(sl)this.flow+=angleMark(ab,this.green||(this.green=greenOf(c.ch)))*clamp((V-FLOW.v0)/(FLOW.v1-FLOW.v0),0,1)*d;
    // one slide after another without straightening up
    if(sl){this.gap=0;this.t+=dt;this.long=Math.max(this.long,this.t);this.top=Math.max(this.top,ab);const q=Math.sign(b);if(q===this.side)this.sideT+=dt;else if(ab>15&&(!this.side||this.sideT>.5)){this.sideT=0;if(this.side){this.links++;this.maxLinks=Math.max(this.maxLinks,this.links);this.ev.push(['link',this.links])}this.side=q}}
    else if((this.gap+=dt)>1.25||hit){this.side=0;this.links=0;this.t=0;this.sideT=0}
    let cur=null;for(const k of this.C){ const r=T.wrap(lc.i-k.a);
      if(r<=k.len){ if(!k.on){if(this.p-k.last<T.L*.5)continue;Object.assign(k,{on:1,sa:0,x:0,sv:0,xs:0,bi:0,bo:0,gi:9,go:9,crash:0,slid:0,link:this.gap<1.25&&this.t>.6})}
        if(hit)k.crash=1;if(r>=k.c0&&r<=k.c1){k.x+=d;if(sl){k.sa+=angleMark(ab,this.green||(this.green=greenOf(c.ch)))*d}}if(sl){k.sv+=V*d;k.xs+=d;k.slid=1}
        for(const z of [k.zi,k.zo]){const q=T.wrap(lc.i-z.a);if(q<=z.n){const w=T.hw,e=lc.d*z.side,lo=w*(z.in?ZONE[0]:ZONE[1]),g=Math.max(0,lo-e,e-w*1.02);if(z.in&&!sl)continue;if(g<=0){this.zone=z;if(z.in)k.bi+=d;else k.bo+=d}if(z.in)k.gi=Math.min(k.gi,g);else k.go=Math.min(k.go,g)}}
        if(!cur||k.a!==cur.a&&T.wrap(lc.i-cur.a)>r)cur=k }
      else if(k.on)this.judge(k) }
    this.cur=cur }
  // the marks so far, each from 0 to 1
  parts(k,done){ const T=this.T,L1=k.zi.n*T.ds,L2=OUT[2]*this.sc,core=(k.c1-k.c0)*T.ds,near=g=>clamp(.5-g*.2/this.sc,0,.5);
    const angle=k.x>1?clamp(k.sa/(done?core*.95:k.x),0,1):0,blue=Math.max(clamp(k.bi/(L1*.55),0,1),near(k.gi)),orange=k.slid?Math.max(clamp(k.bo/L2,0,1),near(k.go)):0,line=.6*blue+.4*orange,v=k.xs>2?k.sv/k.xs:0,speed=clamp((v/k.vr-SPEED[0])/(SPEED[1]-SPEED[0]),0,1)*(done?clamp(k.xs/(core*.55),0,1):1);
    return {angle,line,speed,blue,orange,v} }
  judge(k){ k.on=0;k.last=this.p;const q=this.parts(k,1),link=k.link&&k.slid?5:0;let score=q.angle*WEIGHT.angle+q.line*WEIGHT.line+q.speed*WEIGHT.speed;score=k.crash?0:Math.min(100,score+(score>30?link:0));const m={k:k.k,score,...q,link:!!link&&score>30,crash:k.crash,slid:k.slid,vr:k.vr};this.marks.push(m);this.sum+=score;this.ev.push(['corner',m]) }
  bank(){ for(const k of this.C)if(k.on)this.judge(k) }
  // what the whole run was like, and where the most points went missing
  summary(){ const M=this.marks,n=Math.max(1,M.length),a=q=>M.reduce((s,m)=>s+(m.crash?0:m[q]),0)/n,p={angle:a('angle'),line:a('line'),speed:a('speed')};p.style=this.styleAll;const miss=[...Object.keys(WEIGHT).map(k=>[k,(1-p[k])*WEIGHT[k]*CORNERS/100]),['style',(1-p.style)*STYLE]].sort((x,y)=>y[1]-x[1])[0][0];return {...p,miss,crash:M.filter(m=>m.crash).length,none:M.filter(m=>!m.slid).length,blue:M.filter(m=>m.blue>=.5).length,orange:M.filter(m=>m.orange>=.5).length,best:Math.max(0,...M.map(m=>m.score)),marks:M} }
}
// where the painted zones start, as a share of half the road, and how far into the bend the blue one is; and which share of the reference speed earns nothing and everything
export const ZONE=[.24,.24,.58],SPEED=[.80,1.14];
// the orange zone: where it starts after the bend, how long it is, and how many meters in it earn full marks
export const OUT=[-3,26,8.5];
export function driftPay(def,score,first,own){ const m=medalFor(score),k=[.10,.40,.68,1,1.35][m],P=def.purse;const rows=[[m?MEDALS[m]+' medal':'For showing up',P*k]];if(m>=1&&first)rows.push(['First medal here',P*.5]);if(own&&m)rows.push(['Driving your own car',P*.25]);return {m,rows,total:Math.round(rows.reduce((a,r)=>a+r[1],0)/10)*10} }
