// Lap-time simulator. The same idea race engineers use: find the corner speed at every point of the racing line,
// then limit it backward by braking and forward by engine and traction.
import {G,RHO,lateral,braking,traction,drag,onSurface,gripMap} from './perf.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export function lapSim(T,s,opt={}){
  s=onSurface(s,T.def); const N=T.N,gk=gripMap(s,T),DR=T.DR,wet=T.def.wet||0,sk=(opt.skill??1)*.955,V=new Float32Array(N),VC=new Float32Array(N); let t=0;
  if(!s.ready) return {V,time:NaN};
  // tables by speed
  const lat=[],brk=[],tr=[];for(let v=0;v<150;v++){lat.push(lateral(s,v,wet));brk.push(braking(s,v,wet));tr.push(traction(s,v,4,wet));}
  const at=(A,v)=>{v=clamp(v,0,148.9);const i=v|0;return A[i]+(A[i+1]-A[i])*(v-i)};
  for(let i=0;i<N;i++){
    const k=Math.abs(T.LK[i])+1e-5, bk=Math.abs(T.BK[i])*Math.sign(T.BK[i]*T.LK[i]||1); let v=30;
    for(let j=0;j<14;j++){ const load=Math.max(.35,1+v*v*T.KV[i]/G+ (bk>0?v*v*k*Math.sin(bk)/G:0)); const a=at(lat,v)*sk*load*.97*(gk?gk[i]:1)+G*Math.sin(bk); v=.5*v+.5*Math.min(140,Math.sqrt(Math.max(2,a)/k)); }
    VC[i]=V[i]=Math.min(v,s.vmax*(.9+.1*sk)||1);
  }
  const back=()=>{ for(let p=0;p<2;p++) for(let q=N-1;q>=0;q--){ const n=(q+1)%N,v=V[n],al=v*v*Math.abs(T.LK[q])/Math.max(1,at(lat,v)*(gk?gk[q]:1)); const a=at(brk,v)*(gk?Math.min(1,gk[q]*1.05):1)*sk*sk*.93*Math.sqrt(Math.max(.06,1-al*al*.96))+G*T.SL[q]; const m=Math.sqrt(v*v+2*Math.max(.5,a)*T.LD[q]); if(V[q]>m)V[q]=m; } };
  back();
  const heatK=s.hp>s.cool?clamp(1-(s.hp-s.cool)/s.hp*.35,.75,1):1;
  let g=0,sh=0;
  const fwd=()=>{ for(let q=0;q<N;q++){ const n=(q+1)%N,v=Math.max(2,V[q]),al=v*v*Math.abs(T.LK[q])/Math.max(1,at(lat,v)*(gk?gk[q]:1)*(T.LK[q]*T.BK[q]>0?1+Math.abs(T.BK[q])*1.6:1));
      let F=at(s.F,v)*heatK; const ng=s.Fg[clamp(v|0,0,149)]||0; if(ng>g){ sh=s.shift*(s.tkind==='manual'?1:.8); g=ng } else if((s.Fg[clamp((v+3.5)|0,0,149)]||0)<g) g=ng; const dt=T.LD[q]/v; if(sh>0){ F*=clamp(1-sh/dt,0,1); sh-=dt; }
      F=Math.min(F,at(tr,v)*(gk?gk[q]:1)*Math.sqrt(Math.max(.02,1-al*al*(s.lock>.5?.92:1)))*(.90+.08*sk)); const a=(F-drag(s,v))/(s.mass*1.04)-G*T.SL[q]-(DR?DR[q]*Math.min(1,v/4)+(T.SU[q]===8?v*v*.0045:0):0); const m=Math.sqrt(Math.max(1,v*v+2*a*T.LD[q])); if(V[n]>m)V[n]=m; } };
  fwd();fwd();
  if(T.def.open){ /* a stage starts from a standstill */ V[0]=1.5;g=0;sh=0;fwd() }
  for(let i=0;i<(T.def.open?T.fin:N);i++){const n=(i+1)%N;t+=2*T.LD[i]/Math.max(1,V[i]+V[n]);}
  if(opt.pace){for(let i=0;i<N;i++)V[i]*=opt.pace;t/=opt.pace}
  return {V,VC,time:t,brk,gk};
}
// Distance/time trace for charts and ghosts
export function trace(T,r){const d=[],v=[],t=[];let x=0,tt=0;for(let i=0;i<T.N;i++){d.push(x);v.push(r.V[i]);t.push(tt);const n=(i+1)%T.N;tt+=2*T.LD[i]/Math.max(1,r.V[i]+r.V[n]);x+=T.LD[i]}return {d,v,t,L:x};}
