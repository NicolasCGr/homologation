// Reads the road ahead: names the next corner, works out when to brake, and can press the pedal for you.
import {lapSim} from './lapsim.js';
import {slideGrip,ground} from './slide.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export function corners(T){ if(T.corners)return T.corners;const N=T.N,K=T.K,out=[],lim=.0052;let s=0;while(s<N&&Math.abs(K[s])>lim)s++;for(let k=0;k<N;){const i=T.wrap(s+k);if(Math.abs(K[i])<lim||!T.vis(i)){k++;continue}const q0=T.def.sc||1,dir=Math.sign(K[i]);let e=k,mx=0,ia=i;while(e<N&&K[T.wrap(s+e)]*dir>lim*.8){const q=Math.abs(K[T.wrap(s+e)]);if(q>mx){mx=q;ia=T.wrap(s+e)}e++}if((e-k)*T.ds>9){const R=1/mx;out.push({i0:i,ia,i1:T.wrap(s+e),len:(e-k)*T.ds,dir,R,sev:R<21*q0?1:R<34*q0?2:R<52*q0?3:R<92*q0?4:5})}k=e+1}return T.corners=out }
export const CALL={1:'Hairpin',2:'Tight',3:'Medium',4:'Fast',5:'Easy'};
// Speeds that suit a slide: how fast each bit of road can be entered sideways. Used for the brake cue and the brake help in drift events.
export const PLAN={g:.80,b:.58,f:1.10};
// free: whoever slides without help carries more speed into the bend
export function driftPlan(T,s,prof,free){ if(!prof||!prof.VC)prof=lapSim(T,s);const A=slideGrip(s,T.def.surf,s.mu)*(free?PLAN.f:PLAN.g),N=T.N,VC=new Float32Array(N),w=Math.max(1,Math.round(7/T.ds));
  for(let i=0;i<N;i++){let k=0;for(let q=-w;q<=w;q++)k+=T.K[T.wrap(i+q)];k=Math.abs(k/(2*w+1));VC[i]=Math.min(90,Math.sqrt(A/Math.max(1e-4,k)))}const b=s.mu*ground(T.def.surf).hold*9.81*PLAN.b,q0=T.def.sc||1,back=Math.round(16*q0/T.ds),V0=Float32Array.from(VC);for(let i=0;i<N;i++){let m=V0[i];for(let q=1;q<=back;q++)m=Math.min(m,V0[T.wrap(i+q)]*(1.02+.10*q/back));VC[i]=m}return {...prof,VC,brk:prof.brk?prof.brk.map(()=>b):null,slide:1,b} }
export class Coach{
  constructor(T,s,prof){ this.T=T;this.s=s;this.P=prof&&prof.VC?prof:lapSim(T,s);this.C=corners(T);this.need=0;this.next=null;this.dist=0;this.stop=null }
  ahead(i,j){const T=this.T;let d=(j-i)*T.ds;if(d<-T.L*.02)d+=T.L;return d}
  step(c){ const T=this.T,P=this.P,u=Math.max(0,c.u),lc=c.loc,br=P.brk?P.brk[clamp(u|0,0,149)]:9,have=br*(P.slide?1:1.05);let need=0;
    if(this.stop!==null){let d=this.stop-(lc.i+lc.f)*T.ds;if(d<-T.L/2)d+=T.L;need=d>-6?(u*u)/(2*Math.max(1.5,d-1))/have:0}
    else if(P.gk||T.def.steep){ /* what the brakes can do on the way there: the surface changes, and a hill pushes or holds */ let j=lc.i,x=0,w=0;const lim=u*u/(P.gk?8:12)+30,K=P.gk;while(x<lim){const l=T.LD[j];w+=l*((K?Math.min(1,K[j]*1.05):1)*have+9.81*T.SL[j]);x+=l;j=T.wrap(j+1);const v=P.VC[j]*1.03;if(v<u){const n=(u*u-v*v)/(2*Math.max(3,x-1.5))/Math.max(.6,w/x);if(n>need)need=n}} }
    else{ let j=lc.i,x=0;const lim=u*u/12+30;while(x<lim){x+=T.LD[j];j=T.wrap(j+1);const v=P.VC[j]*1.03;if(v<u){const n=(u*u-v*v)/(2*Math.max(3,x-1.5))/have;if(n>need)need=n}} }
    this.need=need;let b=null,bd=1e9;for(const k of this.C){const d=this.ahead(lc.i,k.i0),inn=T.wrap(lc.i-k.i0)*T.ds<k.len;if(inn){b=k;bd=0;break}if(d>0&&d<bd){bd=d;b=k}}this.next=b;this.dist=bd;return need }
  // level 1 only steps in when you would clearly miss the corner; level 2 brakes for you
  help(inp,level){ this.on=0;if(!level||inp.hb)return;const t=level>1?.72:.88,n=this.need;if(n>t){const b=clamp((n-t)*(level>1?3.2:4.2)+(level>1?.35:.55),0,1);if(b>inp.brk){inp.brk=b;inp.thr=0;this.on=1}} }
}
