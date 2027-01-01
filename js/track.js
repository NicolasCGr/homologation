// Turns corner points into a sampled road with walls, a racing line and curvature.
// Convention: d is the sideways offset from the center line, positive to the LEFT. Curvature is positive for left turns.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// What the road can be made of. k: grip against dry tarmac with the right tires, t: which tires help there (h hard ground, g loose ground, s snow and ice),
// L: how loose it is (0 tarmac, 1 the car slides on it all the time), dr: how much it holds the wheels back, ro: how rough it is
export const ROADS=[
  {id:'tarmac',n:'Tarmac',k:1,t:'h',L:0,dr:0,ro:0},{id:'gravel',n:'Gravel',k:.74,t:'g',L:1,dr:.15,ro:.45},{id:'snow',n:'Snow',k:.60,t:'s',L:1,dr:.30,ro:.18},{id:'ice',n:'Ice',k:.42,t:'s',L:.9,dr:.03,ro:.04},
  {id:'dirt',n:'Dirt',k:.80,t:'g',L:.85,dr:.08,ro:.30},{id:'mud',n:'Mud',k:.60,t:'g',L:1,dr:.60,ro:.40},{id:'sand',n:'Sand',k:.66,t:'g',L:1,dr:.55,ro:.22},{id:'cobble',n:'Cobbles',k:.86,t:'h',L:.12,dr:.02,ro:.38},
  {id:'water',n:'Water',k:.62,t:'h',L:.25,dr:1.1,ro:.12},{id:'concrete',n:'Concrete',k:.95,t:'h',L:0,dr:0,ro:.05},{id:'wood',n:'Planks',k:.82,t:'h',L:.10,dr:0,ro:.22},{id:'ash',n:'Ash',k:.66,t:'g',L:.9,dr:.35,ro:.25}];
export const ROAD_I=Object.fromEntries(ROADS.map((r,i)=>[r.id,i]));
const CACHE={};
export function getTrack(def){ return CACHE[def.id]||(CACHE[def.id]=build(def)); }
function build(def){
  // sc makes a whole layout larger or smaller, rk opens up its corners, sy its hills
  const sc=def.sc||1,sy=def.sy||Math.sqrt(sc),rk=def.rk||1,P=sc===1&&sy===1&&rk===1?def.pts:def.pts.map(p=>[p[0]*sc,p[1]*sc,p[2]*sc*rk,(p[3]||0)*sy,p[4]]),n=P.length,raw=[];
  // 1. straights joined by arcs
  const ends=[];
  // tangent length of every corner; new layouts let neighbours share a straight unevenly
  const tl=P.map((b,i)=>{const a=P[(i+n-1)%n],c=P[(i+1)%n],u=Math.hypot(a[0]-b[0],a[1]-b[1]),v=Math.hypot(c[0]-b[0],c[1]-b[1]);if(def.open&&(i===0||i===n-1))return 2;return b[2]/Math.tan(Math.acos(clamp(((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/u/v,-1,1))/2)}),room=i=>{const j=(i+1)%n,l=Math.hypot(P[j][0]-P[i][0],P[j][1]-P[i][1]);return Math.min(1,l*.995/(tl[i]+tl[j]))};
  for(let i=0;i<n;i++){
    const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n];
    let ux=a[0]-b[0],uz=a[1]-b[1],vx=c[0]-b[0],vz=c[1]-b[1];
    const lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz); ux/=lu;uz/=lu;vx/=lv;vz/=lv;
    const ang=Math.acos(clamp(ux*vx+uz*vz,-1,1)); // interior angle
    let t=b[2]/Math.tan(ang/2); if(def.open&&(i===0||i===n-1)){ends.push({p0:[b[0]+ux*2,b[1]+uz*2],p1:[b[0]+vx*2,b[1]+vz*2],c:[b[0],b[1]],r:2,sw:0,y:b[3]||0,end:1});continue}const m=def.free?t*Math.min(room(i),room((i+n-1)%n)):Math.min(lu,lv)*.49; let r=b[2]; if(t>m){t=m;r=t*Math.tan(ang/2)}
    const p0=[b[0]+ux*t,b[1]+uz*t],p1=[b[0]+vx*t,b[1]+vz*t];
    const bx=ux+vx,bz=uz+vz,bl=Math.hypot(bx,bz)||1,h=r/Math.sin(ang/2);
    ends.push({b:b[4],p0,p1,c:[b[0]+bx/bl*h,b[1]+bz/bl*h],r,sw:Math.PI-ang,y:b[3]||0});
  }
  const ys=[],bs=[];let S=0;
  const push=(x,z)=>{ if(raw.length){const q=raw[raw.length-1];const d=Math.hypot(x-q[0],z-q[1]); if(d<.05)return; S+=d;} raw.push([x,z,S]); };
  for(let i=0;i<n;i++){
    const e=ends[(i+0)%n],f=ends[(i+1)%n];
    // begin with the straight leaving corner i, then the arc of corner i+1
    const L=Math.hypot(f.p0[0]-e.p1[0],f.p0[1]-e.p1[1]),k=Math.max(1,Math.round(L/2));
    for(let j=0;j<=k;j++) push(e.p1[0]+(f.p0[0]-e.p1[0])*j/k,e.p1[1]+(f.p0[1]-e.p1[1])*j/k);
    if(f.end){push(f.p1[0],f.p1[1]);ys.push([S,f.y]);continue}
    let a0=Math.atan2(f.p0[1]-f.c[1],f.p0[0]-f.c[0]),a1=Math.atan2(f.p1[1]-f.c[1],f.p1[0]-f.c[0]),da=a1-a0;
    while(da>Math.PI)da-=2*Math.PI; while(da<-Math.PI)da+=2*Math.PI;
    const s0=S,m=Math.max(2,Math.round(Math.abs(da)*f.r/2));
    for(let j=1;j<=m;j++){const a=a0+da*j/m; push(f.c[0]+Math.cos(a)*f.r,f.c[1]+Math.sin(a)*f.r);}
    ys.push([(s0+S)/2,f.y]);if(f.b)bs.push([s0,S,f.b]);
  }
  const q0=raw[0],ql=raw[raw.length-1]; const L0=S+Math.hypot(q0[0]-ql[0],q0[1]-ql[1]);
  // 2. resample evenly, soften the joins (like a clothoid entry)
  const N=Math.round(L0/3); let X=new Float64Array(N),Z=new Float64Array(N),Y=new Float64Array(N);
  let j=0; for(let i=0;i<N;i++){ const s=i/N*L0; while(j<raw.length-1&&raw[j+1][2]<=s) j++; const a=raw[j],b=j<raw.length-1?raw[j+1]:[q0[0],q0[1],L0],f=(s-a[2])/Math.max(1e-6,b[2]-a[2]); X[i]=a[0]+(b[0]-a[0])*f; Z[i]=a[1]+(b[1]-a[1])*f; }
  const wrap=i=>((i%N)+N)%N;
  const smooth=(A,it,r=1)=>{ for(let k=0;k<it;k++){ const B=new Float64Array(N); for(let i=0;i<N;i++) B[i]=(A[wrap(i-r)]+2*A[i]+A[wrap(i+r)])/4; A.set(B);} };
  if(def.wob){ // gentle wander so country roads are not ruler-straight; the start straight stays true
    const free0=ys[0][0]+20,A=X.slice(),B=Z.slice();
    for(let i=0;i<N;i++){ const s=i/N*L0; const w=clamp((s-free0)/80,0,1)*clamp((L0-40-s)/120,0,1); const a=wrap(i-1),b=wrap(i+1),dx=A[b]-A[a],dz=B[b]-B[a],l=Math.hypot(dx,dz)||1;
      const o=def.wob*w*(Math.sin(s*.031+1)*.6+Math.sin(s*.0173+2.2)*.7); X[i]+=dz/l*o; Z[i]-=dx/l*o; }
  }
  smooth(X,14);smooth(Z,14);
  for(let i=0;i<N;i++){ const s=i/N*L0; let k=ys.findIndex(y=>y[0]>s); const b=k<0?[ys[0][0]+L0,ys[0][1]]:ys[k], a=k===0?[ys[ys.length-1][0]-L0,ys[ys.length-1][1]]:ys[k<0?ys.length-1:k-1]; const f=(s-a[0])/(b[0]-a[0]); Y[i]=a[1]+(b[1]-a[1])*(f*f*(3-2*f)); }
  smooth(Y,60,2);
  // 3. start line two thirds down the first straight
  // tangents, curvature
  const TX=new Float64Array(N),TZ=new Float64Array(N),K=new Float64Array(N),SEG=new Float64Array(N); let L=0;
  for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);const dx=X[b]-X[a],dz=Z[b]-Z[a],l=Math.hypot(dx,dz);TX[i]=dx/l;TZ[i]=dz/l;SEG[i]=Math.hypot(X[b]-X[i],Z[b]-Z[i]);L+=SEG[i];}
  for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);const cr=TZ[a]*TX[b]-TX[a]*TZ[b];K[i]=Math.asin(clamp(cr,-1,1))/(SEG[a]+SEG[i]);}
  smooth(K,4);
  const ds=L/N;
  // a stage from A to B: the way back from the last point to the first exists only on paper
  let hid=null,E0=0,S0=0;if(def.open){const far=(p,a,b)=>{let m=1e18,q=0;for(let i=a;i<b;i++){const d=(X[i]-p[0])**2+(Z[i]-p[1])**2;if(d<m){m=d;q=i}}return q},e=ends[n-1],z=ends[0];E0=far(e.p0,N>>2,N)-12;S0=far(z.p1,0,N>>3)+6;hid=i=>i>E0||i<S0}
  // crests that throw a car into the air: where (share of the way from the start), height, length of the ramp, length of the drop behind it, and a flat top if wanted
  const i00=Math.floor(clamp((ys[0][0]-ends[1].r*ends[1].sw/2)*.55,30,900)/ds);
  const U0=def.open?E0-i00-Math.round((def.out||190)/ds):N;
  // a ford lies a little lower than the road on both sides of it
  for(const[a,e,k]of def.zones||[])if(k==='water')for(let i=Math.floor(i00+a*U0-5);i<i00+e*U0+5;i++){const x=Math.min(i-i00-a*U0,i00+e*U0-i)*ds,q=clamp((x+9)/14,0,1);Y[wrap(i)]-=.40*q*q*(3-2*q)}
  if(def.jumps)for(const[f,h,up=20,dn=9,fl=0]of def.jumps){const c=i00+f*U0;for(let i=Math.floor(c-up/ds)-1;i<c+(fl+dn)/ds+2;i++){const x=(i-c)*ds,q=x<-up?0:x<0?Math.pow(1+x/up,1.7):x<fl?1:x<fl+dn?1-(t=>t*t*(3-2*t))((x-fl)/dn):0;Y[wrap(i)]+=q*h}}
  if(def.jumps)smooth(Y,2);
  // slope, vertical curvature, banking
  const SL=new Float64Array(N),KV=new Float64Array(N),BK=new Float64Array(N);
  for(let i=0;i<N;i++) SL[i]=(Y[wrap(i+1)]-Y[wrap(i-1)])/(2*ds);
  for(let i=0;i<N;i++) KV[i]=(SL[wrap(i+2)]-SL[wrap(i-2)])/(4*ds);
  const mb=def.bank*Math.PI/180; for(let i=0;i<N;i++) BK[i]=clamp(K[i]*(def.bank>10?80:16),-1,1)*mb; // positive bank lifts the right side, for left turns
  for(const[a,b,g]of bs)for(let i=0;i<N;i++){const s=i/N*L0;if(s>a-6&&s<b+6)BK[i]=Math.sign(K[i]||1)*g*Math.PI/180}
  // // positive bank lifts the right side, for left turns
  smooth(BK,16,2);
  const hw=def.w/2;
  // walls: wanted run-off, reduced where another part of the track is close or the corner is tight
  const WL=new Float64Array(N),WR=new Float64Array(N);
  for(let i=0;i<N;i++){
    let l=hw+def.run,r=hw+def.run;
    for(let k=0;k<N;k+=2){ let g=Math.abs(k-i); g=Math.min(g,N-g); if(g*ds<70||def.over&&Math.abs(Y[k]-Y[i])>4.5||hid&&hid(k)) continue; const dx=X[k]-X[i],dz=Z[k]-Z[i],D=Math.hypot(dx,dz); if(D>2*(hw+def.run)+12) continue;
      const side=dx*TZ[i]-dz*TX[i]; const m=Math.max(hw+.8,D/2-2.2); if(side>0) l=Math.min(l,m); else r=Math.min(r,m); }
    if(K[i]>.004) l=Math.min(l,Math.max(hw+.8,.80/K[i])); if(K[i]<-.004) r=Math.min(r,Math.max(hw+.8,-.80/K[i]));
    WL[i]=l;WR[i]=r;
  }
  // bridges and tunnels are as narrow as they are
  const BR=new Uint8Array(N);for(const[L,v]of[[def.decks,1],[def.bores,2]])for(const[a,e]of L||[])for(let i=Math.round(i00+a*U0);i<i00+e*U0;i++){const k=wrap(i);BR[k]=v;const m=hw+(v>1?1.5:1.0);if(WL[k]>m)WL[k]=m;if(WR[k]>m)WR[k]=m}
  const minf=(A)=>{const B=Float64Array.from(A);for(let i=0;i<N;i++)for(let k=-5;k<=5;k++)B[i]=Math.min(B[i],A[wrap(i+k)]);A.set(B);smooth(A,8)}; minf(WL);minf(WR);
  // 4. racing line: relax toward least curvature inside the road
  const D=new Float64Array(N),lim=hw-1.25;
  for(const st of [24,12,6,3,1]) for(let it=0;it<(st>6?160:st>1?120:60);it++) for(let i=0;i<N;i++){
    const a=wrap(i-st),b=wrap(i+st),a2=wrap(i-2*st),b2=wrap(i+2*st);
    const px=k=>X[k]+TZ[k]*D[k],pz=k=>Z[k]-TX[k]*D[k];
    const tx=(-px(a2)+4*px(a)+4*px(b)-px(b2))/6-X[i],tz=(-pz(a2)+4*pz(a)+4*pz(b)-pz(b2))/6-Z[i];
    const t=tx*TZ[i]-tz*TX[i]; D[i]=clamp(D[i]+(t-D[i])*.6,-lim,lim);
  }
  smooth(D,6);
  const LX=new Float64Array(N),LZ=new Float64Array(N),LK=new Float64Array(N),LD=new Float64Array(N);
  for(let i=0;i<N;i++){LX[i]=X[i]+TZ[i]*D[i];LZ[i]=Z[i]-TX[i]*D[i];}
  for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);LD[i]=Math.hypot(LX[b]-LX[i],LZ[b]-LZ[i]);const x1=LX[i]-LX[a],z1=LZ[i]-LZ[a],x2=LX[b]-LX[i],z2=LZ[b]-LZ[i];LK[i]=2*(z1*x2-x1*z2)/(Math.hypot(x1,z1)*Math.hypot(x2,z2)*Math.hypot(LX[b]-LX[a],LZ[b]-LZ[a]));}
  smooth(LK,5);
  // shift everything so index 0 is the start line, 62% along the first straight
  const st=i00;
  const rot=A=>{const B=new Float64Array(N);for(let i=0;i<N;i++)B[i]=A[wrap(i+st)];return B;};
  const T={def,N,L,ds,hw,X:rot(X),Y:rot(Y),Z:rot(Z),TX:rot(TX),TZ:rot(TZ),K:rot(K),SL:rot(SL),KV:rot(KV),BK:rot(BK),WL:rot(WL),WR:rot(WR),D:rot(D),LX:rot(LX),LZ:rot(LZ),LK:rot(LK),LD:rot(LD),wrap};
  T.LL=0; for(let i=0;i<N;i++) T.LL+=T.LD[i];
  // from here to there the road is really built. fin: the finish line of a stage, with room behind it to stop
  T.i0=0;T.i1=N;T.fin=N;if(def.open){T.i1=E0-st;T.i0=S0-st;T.fin=U0}T.BR=rot(BR);
  T.vis=i=>!def.open||(i=wrap(i),i<=T.i1||i>=N+T.i0);T.air=!!def.jumps||!!def.air;
  // what the road is made of, sample by sample, and how loose that is
  if(def.zones||def.base){const b=ROAD_I[def.base||'tarmac'],U=T.SU=new Uint8Array(N).fill(b),M=T.fin===N?N:T.fin;T.ZN=[];for(const[a,e,k]of def.zones||[]){const p=Math.round(a*M),q=Math.round(e*M);for(let i=p;i<q;i++)U[wrap(i)]=ROAD_I[k]}if(def.open){for(let i=T.fin;i<N;i++)U[i]=i<=T.i1+4?U[T.fin-1]:U[0]}
    const soft=f=>{const A=new Float32Array(N);for(let i=0;i<N;i++)A[i]=f(ROADS[U[i]]);for(let p=0;p<3;p++){const B=A.slice();for(let i=0;i<N;i++)A[i]=(B[wrap(i-1)]+2*B[i]+B[wrap(i+1)])/4}return A};T.LS=soft(r=>r.L);T.DR=soft(r=>r.dr);T.RO=soft(r=>r.ro);
    for(let i=T.i0;i<T.i1;){let j=i;while(j<T.i1&&U[wrap(j)]===U[wrap(i)])j++;T.ZN.push([i,j,U[wrap(i)]]);i=j}}
  let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9; for(let i=0;i<N;i++){if(hid&&hid(i))continue;mnx=Math.min(mnx,X[i]);mxx=Math.max(mxx,X[i]);mnz=Math.min(mnz,Z[i]);mxz=Math.max(mxz,Z[i]);} T.box=[mnx,mxx,mnz,mxz];
  return T;
}
// Nearest sample search around a hint. Writes i, f (fraction), s, d, and road height.
export function locate(T,x,z,o){
  const N=T.N; let best=1e18,bi=o.i|0; const h=o.i|0, r=o.i===undefined||o.full?N>>1:7;
  for(let k=-r;k<=r;k++){const i=T.wrap(h+k);const dx=x-T.X[i],dz=z-T.Z[i],d=dx*dx+dz*dz; if(d<best){best=d;bi=i}}
  o.full=0;
  let dx=x-T.X[bi],dz=z-T.Z[bi]; let f=(dx*T.TX[bi]+dz*T.TZ[bi])/T.ds; if(f<0){bi=T.wrap(bi-1);f=clamp(f+1,0,1)} else f=clamp(f,0,1);
  const j=T.wrap(bi+1),L=(A)=>A[bi]+(A[j]-A[bi])*f;
  const cx=L(T.X),cz=L(T.Z); let tx=L(T.TX),tz=L(T.TZ);const l=Math.hypot(tx,tz);tx/=l;tz/=l;
  o.i=bi;o.f=f;o.s=(bi+f)*T.ds;o.tx=tx;o.tz=tz;o.d=(x-cx)*tz-(z-cz)*tx;o.k=L(T.K);o.slope=L(T.SL);o.kv=L(T.KV);o.bank=L(T.BK);
  o.y=L(T.Y)-surface(o.d,o.bank,T.hw);o.wl=L(T.WL);o.wr=L(T.WR);
  return o;
}
// Drop below the center line at offset d. Banked across the road, flattening off beyond it.
export function surface(d,bank,hw){ const e=clamp(d,-hw-2,hw+2); return Math.tan(bank)*e+ (Math.abs(d)>hw+.4?Math.min(.12,(Math.abs(d)-hw-.4)*.05):0); }
