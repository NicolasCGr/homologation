// The sound of one car, worked out sample by sample from what is bolted to it.
// Every cylinder is a small chamber: gas is trapped, burns, pushes the piston and leaves through a real valve lift curve.
// What leaves runs down pipes of the right length, is reflected, meets the pulses of the other cylinders in the collector,
// steepens on the way like a real pressure wave, passes turbine and muffler, and comes out of the tailpipe.
// Runs in an audio worklet. It is a plain module as well, so the tests can render it to a file.
const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,NT=2880,DEG=NT/720;
const lift=(p,a,b)=>{if(p<=a||p>=b)return 0;const x=(p-a)/(b-a),s=Math.sin(Math.PI*x);return Math.pow(s,1.35)};
class Line{ // a delay line for waves in a pipe
  constructor(n){let k=16;while(k<n+8)k*=2;this.b=new Float32Array(k);this.m=k-1;this.i=0}
  push(v){this.b[this.i=(this.i+1)&this.m]=v}
  at(d){const k=d|0,f=d-k,i=this.i-k;return this.b[i&this.m]*(1-f)+this.b[(i-1)&this.m]*f}
}
class Res{ // a ringing part: block, casing, airbox
  constructor(sr,f,q,g=1){this.set(sr,f,q,g);this.y1=this.y2=this.x1=this.x2=0}
  set(sr,f,q,g){f=Math.min(f,sr*.45);const r=Math.exp(-Math.PI*f/q/sr);this.a=2*r*Math.cos(TAU*f/sr);this.c=-r*r;this.g=g*(1-r*r)/2}
  run(x){const y=this.g*(x-this.x2)+this.a*this.y1+this.c*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y}
}
class Band{ // state variable filter whose frequency can move
  constructor(sr){this.sr=sr;this.l=this.b=0;this.f=.1;this.q=1}
  set(f,q){this.f=2*Math.sin(Math.PI*Math.min(f,this.sr*.16)/this.sr);this.q=1/q}
  run(x){this.l+=this.f*this.b;const h=x-this.l-this.q*this.b;this.b+=this.f*h;return this.b}
}
// Gear changes, the way they really sound. Hardly any of it is the gearbox: the computer takes the spark away for a moment, the note breaks off, the
// engine is pulled down to the speed of the next gear, and when the spark comes back the fuel that went through unburnt goes off in the hot exhaust.
// [seconds, throttle meanwhile, how many cylinders miss their turn, how hard the bang is, how much the driveline rocks afterwards], up and down
export const SHIFTS={
  seq:{up:[.105,0,1,1,.026],dn:[.150,.75,0,.35,.016]},      // one clutch, worked by hydraulics, as in big-power supercars: a clear gap, then a kick
  race:{up:[.072,.1,1,.92,.020],dn:[.110,.85,0,.45,.014]},   // dog rings and a full cut
  zero:{up:[.034,.7,.9,.42,.006],dn:[.080,.8,0,.30,.006]},   // seamless: no gap, only a snap
  dct:{up:[.074,.62,.52,.62,.008],dn:[.120,.70,0,.28,.007]}, // two clutches hand over while some cylinders are left out: a short, thick burble
  auto:{up:[.210,.55,0,.12,.004],dn:[.240,.35,0,0,.004]},   // a torque converter smooths it all
  drag:{up:[.062,.8,.6,.85,.018],dn:[.160,.4,0,.1,.008]},
  man:{up:[.36,0,0,.10,.010],dn:[.38,.55,0,.12,.008]}};     // the foot does it: off, clutch, lever, clutch, on
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export class Voice{
  constructor(c,sr){
    this.c=c;this.sr=sr;this.dt=1/sr;const n=this.n=c.cyl.length,L=c.lite?1:0;this.lite=L;
    this.seed=c.seed||4711;this.ph=0;this.rpm=0;this.thr=0;this.map=.35;this.on=1;this.fuel=1;this.hot=0;this.starter=0;this.t={rpm:c.idle,thr:0,boost:0,u:0,gear:1,slip:0,surf:0,rough:0,kerb:0,lim:0,nos:0,brk:0};
    // ---- chamber tables ----
    const Vd=c.vd,Vc=Vd/(c.cr-1);this.V=new Float32Array(NT+1);this.dV=new Float32Array(NT+1);this.Ae=new Float32Array(NT+1);this.Ai=new Float32Array(NT+1);const lam=.29,ap=Math.PI/4*c.bore*c.bore;
    for(let i=0;i<=NT;i++){const p=i/DEG,r=p*Math.PI/180;this.V[i]=Vc+Vd/2*(1-Math.cos(r)+lam/4*(1-Math.cos(2*r)));this.dV[i]=Vd/2*(Math.sin(r)+lam/2*Math.sin(2*r))*Math.PI/180;this.Ae[i]=lift(p,c.evo,c.evc)*ap*c.ve*.60;this.Ai[i]=lift(p,c.ivo,c.ivc)*ap*c.vi*.62}
    this.aeM=ap*c.ve*.60;
    this.P=new Float32Array(n).fill(1);this.piv=new Float32Array(n).fill(.4);this.st=new Uint8Array(n);this.burn=new Float32Array(n).fill(1);this.a=Float32Array.from(c.cyl,q=>q.a);this.bk=Uint8Array.from(c.cyl,q=>q.b);this.cg=Float32Array.from(c.cyl,q=>q.g||1);
    // ---- exhaust ----
    const ce=590;this.Ap=Math.PI/4*c.dp*c.dp;this.Zp=.00205/this.Ap;this.nb=c.banks;this.pf=[];this.pb=[];this.dl=new Float32Array(n);this.lp=new Float32Array(n);this.bi=new Float32Array(n);this.fi=new Float32Array(n);this.pe=new Float32Array(n);
    for(let i=0;i<n;i++){const d=c.cyl[i].l/ce*sr;this.dl[i]=Math.max(3,d-1);this.pf.push(new Line(d+4));this.pb.push(new Line(d+4))}
    this.mf=[];this.mb=[];this.dm=[];this.cnt=new Float32Array(2);for(const q of c.cyl)this.cnt[q.b]++;
    for(let b=0;b<this.nb;b++){const d=(c.lm+(b?c.lm2||.06:0))/520*sr;this.dm.push(Math.max(4,d-1));this.mf.push(new Line(d+4));this.mb.push(new Line(d+4))}
    this.Yc=c.ac;const k=f=>1-Math.exp(-TAU*Math.min(f,sr*.45)/sr);this.kw=k(c.fw||7000);this.km=k(c.fm);this.kt=k(c.ft||9000);this.ko=k(c.fr||520);this.kr=k(900);
    this.s1=new Float32Array(2);this.s2=new Float32Array(2);this.s3=new Float32Array(2);this.s4=new Float32Array(2);this.s5=new Float32Array(2);this.bc=new Float32Array(2);this.fc=new Float32Array(2);this.fo=new Float32Array(2);this.pop=new Float32Array(2);this.po2=new Float32Array(2);this.ck=[];
    this.ch=c.box?[0,1].map(b=>new Res(sr,c.box*(b?1.03:1),2.2,1)):null;this.nl=c.steep;
    // ---- intake ----
    this.rl=c.lr/345*sr;this.rf=[];this.ri=new Float32Array(n);this.rlp=new Float32Array(n);if(!L)for(let i=0;i<n;i++)this.rf.push(new Line(2*this.rl+6));this.ka=k(c.fa);this.ab=new Res(sr,c.airbox,1.6,1);this.i1=0;this.i2=0;this.i3=0;this.Zi=.0011/(Math.PI/4*c.bore*c.bore*.26);
    // ---- block, valves, starter ----
    this.m1=new Res(sr,c.tick[0],9);this.m2=new Res(sr,c.tick[1],11);this.m3=new Res(sr,c.block,4);this.mx=0;this.kx=0;
    // ---- turning parts ----
    this.w=0;this.tp=new Float32Array(8);this.gp=0;this.gq=0;this.op=0;this.sp=0;this.wn=new Band(sr);this.wh=new Band(sr);this.bv=new Band(sr);this.bov=0;this.bt=9;this.fl=0;this.last=0;this.sq=0;
    this.n1=new Band(sr);this.n2=new Band(sr);this.n3=new Band(sr);this.n4=new Band(sr);this.tq=0;this.tw=0;this.tn=0;this.rk=0;this.hs=new Band(sr);this.hs.set(5200,.8);
    this.kp=0;this.bp=0;this.bn=new Band(sr);this.env=0;this.lev=0;this.lg=1;this.hx=new Float32Array(4);this.hy=new Float32Array(4);this.lim=0;this.cut=0;
    this.nf=new Float32Array(4);this.kn=k(3400);if(c.ge){this.ge=c.ge;this.gi=c.gi;this.reset()}else this.cal();
  }
  rnd(){this.seed=(this.seed*1664525+1013904223)|0;return this.seed/2147483648}
  // level: measured at five points of the rev range, so a big engine does not drown a small one. levels() does it once per build, outside the audio thread
  cal(){const c=this.c,m=256,o=[0,1,2,3].map(()=>new Float32Array(m));this.quiet=1;let A=0,B=0;const R=[.42,.56,.70,.82,.95],N=Math.ceil(this.sr*.16/m);for(const f of R){this.t.rpm=this.rpm=c.redline*f;this.t.thr=this.thr=1;this.map=c.full;this.t.boost=c.kind==='na'?0:1;let e=0,ei=0,k=0;for(let i=0;i<N;i++){this.render(o,m);if(i>N*.45)for(let j=0;j<m;j++){e+=o[0][j]*o[0][j]+o[1][j]*o[1][j];ei+=o[2][j]*o[2][j];k++}}A+=.5*Math.log(e/k/2+1e-12)/R.length;B+=.5*Math.log(ei/k+1e-12)/R.length}
    this.ge=.17/Math.exp(A);this.gi=.12/Math.exp(B);this.reset()}
  reset(){const c=this.c;this.quiet=0;this.t.rpm=this.rpm=c.idle;this.t.thr=this.thr=0;this.map=.38;this.t.boost=0;this.w=.12;this.bov=0;this.env=0;this.last=0;this.hot=0;this.pop.fill(0);this.po2.fill(0);this.ck.length=0;this.S=null;this.lev=.0289/(this.ge*this.ge);this.lg=0}
  start(){this.starter=1.05;this.rpm=0;this.t.rpm=0;this.fuel=0}
  render(o,n){
    const c=this.c,t=this.t,N=this.n,sr=this.sr,dt=this.dt,nb=this.nb,L=this.lite,{V,dV,Ae,Ai,P,a,bk,piv,st,burn,pf,pb,dl,lp,bi,fi,pe}=this,evo=c.evo,ivc=c.ivc,g=1.34,Ce=648*.58,Ci=345*.58;
    const o0=o[0],o1=o[1],o2=o[2],o3=o[3],q=this.quiet;
    // starting: the starter turns it over, then it catches
    if(this.starter>0&&!q){this.starter-=n*dt;if(this.starter>.32){t.rpm=235;this.fuel=0}else{this.fuel=1;t.rpm=c.idle*(1+1.15*Math.max(0,this.starter)/.32);t.thr=Math.max(t.thr,.35)}}
    // a wild cam never idles evenly: the speed hunts up and down
    this.hu=(this.hu||0)+n*dt;const hunt=t.rpm<c.idle*1.12&&t.thr<.05&&this.starter<=0&&!q?1+c.lope*.42*(Math.sin(this.hu*17.3)*.6+Math.sin(this.hu*28.7+1)*.4):1;
    // a gear change runs on its own clock, by the sample: sixty pictures a second are too coarse for something that is over in a twentieth of a second
    let sT=-1,sR=0,skip=0,rt=1;if(t.sh){const e=t.sh,k=SHIFTS[e.k]||SHIFTS.dct,p=k[e.up>0?'up':'dn'];t.sh=null;if(!q&&this.starter<=0)this.S={p,T:e.T||p[0],up:e.up>0,L:clamp(e.L??.6,0,1),r0:this.rpm,r1:clamp(this.rpm*e.r,c.idle*.9,c.redline*1.05),t:0,go:0,man:e.k==='man'}}
    const S=this.S;if(S&&!q){S.t+=n*dt;const[,th,ms,cr,os]=S.p,x=S.t/S.T,y=S.t-S.T;
      if(x<1){ if(S.up){sR=S.man?S.r0+(S.r1-S.r0)*ss(.02,.80,x):S.r0+(S.r1-S.r0)*(.35*x+.65*ss(.05,1,x));sT=S.L*th;if(ms>0&&x>.06&&S.L>.2){skip=ms;rt=1.22}}
        else{const a=S.man?.38:.06,b=S.man?.78:.72;sR=S.r0+(S.r1-S.r0)*(ss(a,b,x)+.05*Math.sin(Math.PI*clamp((x-b+.12)/.4,0,1)));sT=x>a-.08&&x<b?th:0} }
      else{ if(!S.go){S.go=1;const K=cr*(S.up?.25+.75*S.L:.45+1.6*c.pops)*(.55+1.1*c.pops+.35*c.loud);if(S.up&&S.L>.25)this.thr=Math.max(this.thr,t.thr*.85);
          // the first bang is the big one, what is left in the pipes follows
          if(K>.05){this.ck.push([0,K*(1.15+.25*this.rnd()),1]);let at=.006;for(let i=0;i<(S.up?4:3);i++){at+=.008+.009*Math.abs(this.rnd());this.ck.push([at,K*(.74-.14*i)*(.7+.5*Math.abs(this.rnd())),.6])}}}
        const w=ss(0,.16,y);sR=(S.r1+(t.rpm-S.r1)*w)*(1+os*S.L*Math.exp(-y*9)*Math.sin(TAU*(S.up?10.5:8)*y+.2)*(S.up?-1:1));if(y>.55)this.S=null }
      for(let i=this.ck.length;i--;){const e=this.ck[i];e[0]-=n*dt;if(e[0]<=0){const a=e[1]*3.8/(this.ge*c.loud);for(let k=0;k<nb;k++){this.pop[k]+=a*(k?.8:1);this.po2[k]+=a*e[2]*.80*(k?.85:1)}this.ck.splice(i,1)}} }
    const rpm0=this.rpm,rpm1=this.rpm=S&&!q?sR:rpm0+(t.rpm*hunt-rpm0)*(q?1:1-Math.exp(-n*dt/(this.starter>.32?.05:.018))),thr=this.thr+=((sT<0?t.thr:sT)-this.thr)*(q?1:1-Math.exp(-n*dt/(sT<0?.022:.011)));
    const rn=clamp(rpm1/c.redline,0,1.1),idle=rpm1<c.idle*1.35,mapT=(.30+(idle?.10:0)+.72*Math.pow(thr,.62)*(1-.10*rn))*(1+(c.full-1)*t.boost*thr);this.map+=(clamp(mapT,.24,c.full*1.05)-this.map)*(q?1:1-Math.exp(-n*dt/.035));const map=this.map;
    const overrun=thr<.06&&rpm1>c.idle*1.7&&this.starter<=0;if(!overrun&&thr>.5&&rn>.4)this.hot=Math.min(1,this.hot+n*dt*1.6);else this.hot=Math.max(0,this.hot-n*dt*(overrun?.55:.2));
    const sig=idle?c.lope:.035,kf=c.kb;let ph=this.ph;const popP=c.pops*this.hot;
    // ignition cut at the limiter
    if(t.lim&&this.lim<=0&&this.cut<=0){this.cut=.055;this.lim=.10}this.cut-=n*dt;this.lim-=n*dt;const cut=this.cut>0&&!q;
    // turbo shaft: pushed up by exhaust, coasts down on its bearings
    const tb=c.turbo,sc=c.sc;let wT=0,surge=0;if(tb){wT=clamp(.10+.16*rn+.80*Math.sqrt(Math.max(0,t.boost)),0,1.04);const up=wT>this.w;this.w+=(wT-this.w)*(q?1:1-Math.exp(-n*dt/(up?tb.tau*.55:tb.tau*2.2+.35)));
      if(this.last>.35&&thr<.28&&this.bov<=0&&this.w>.5&&!q){this.bov=1;this.bt=0;this.bl=Math.min(1,this.last)*this.w}if(this.bov>0){this.bt+=n*dt;if(this.bt>(tb.flutter?.95:.75)||thr>.5&&this.bt>.18)this.bov=0}this.last+=(t.boost*Math.min(1,thr*2)-this.last)*(1-Math.exp(-n*dt/.05))}
    const kM=this.km*(1+(c.valve||0)*Math.max(0,thr*rn-.25)*2.2);
    let sum=0;const lg0=this.lg,lg1=this.lg=this.ge*c.loud*((.30+(rn<.3?(.3-rn)*5:0))*(1-thr)+Math.sqrt(thr)*(1-.3*(1-thr)))*(this.lev>0?clamp(Math.pow(.17/(Math.sqrt(this.lev)*this.ge+1e-6),.58),.4,2.6):1);
    for(let s=0;s<n;s++){
      const u=(s+1)/n,rpm=rpm0+(rpm1-rpm0)*u,dp=rpm*6*dt;ph+=dp;if(ph>=720)ph-=720;let j0=0,j1=0,in_=0,mech=0;
      for(let i=0;i<N;i++){let p=ph-a[i];if(p<0)p+=720;const x=(p*DEG)|0;
        // waves arriving at the valve and at the collector
        let b=pb[i].at(dl[i]);
        if(p<evo||p>=ivc){ if(st[i]===2){st[i]=0;piv[i]=P[i];mech+=.8}
          if(st[i]===0&&p<evo){st[i]=1;const z=this.rnd(),mis=idle&&z*.5+.5<c.miss;burn[i]=this.fuel&&!overrun&&!cut&&!mis&&!(skip>0&&this.rnd()*.5+.5<skip)?kf*rt*this.cg[i]*(1+sig*this.rnd()):1.16;mech+=burn[i]>2?.5*map:.1;this.kx=burn[i]>2?map:0;if((overrun||cut)&&popP>.01&&this.rnd()*.5+.5<popP*(cut?90:46)*120/(rpm*N)){const z2=Math.abs(this.rnd());this.pop[bk[i]]=(.25+.75*z2*z2)*(1.2+c.pops*3)/(this.ge*c.loud)*.9}}
          fi[i]=b*.95 }
        else{ if(st[i]!==2){if(st[i]===0)burn[i]=1.16;st[i]=2;P[i]=piv[i]*burn[i];mech+=.35}
          let Pc=P[i];const v=V[x];Pc-=g*Pc*dV[x]*dp/v;
          // flow through the valve, solved together with the pipe behind it and the chamber in front of it, so the three never fight
          const A=Ae[x],rb=.95-.45*A/this.aeM;let m=0;if(A>0){const pr=1+b*(1+rb),D=Pc-pr,e=D<0?-D:D;if(e>1e-5){const hi=D>0?Pc:pr,r=(hi-e)/hi,f=r<.54?1:Math.sqrt(Math.max(0,1-(r-.54)*(r-.54)*4.7259)),G=Ce*A*hi*f/e*(D>0?1:.8);m=D*G/(1+G*(this.Zp+g*dt/v));Pc-=g*m*dt/v}}
          fi[i]=b*rb+this.Zp*m;
          if(L){if(Ai[x]>0)Pc+=(map-Pc)*Math.min(.5,Ci*Ai[x]*dt/v*1.4)}
          else{const B=Ai[x];if(B>0){const pr=map+this.ri[i],D=pr-Pc,e=D<0?-D:D;let m2=0;if(e>1e-5){const hi=D>0?pr:Pc,r=(hi-e)/hi,f=r<.54?1:Math.sqrt(Math.max(0,1-(r-.54)*(r-.54)*4.7259)),G=Ci*B*hi*f/e;m2=D*G/(1+G*(this.Zi*.8+g*dt/v));Pc+=g*m2*dt/v}this.i3=m2}else this.i3=0}
          P[i]=Pc<.05?.05:Pc }
        if(!L){ // the runner: an open pipe that rings at its own length
          const R=this.rf[i],w=R.at(this.rl*2)*-.78;this.rlp[i]+=(w-this.rlp[i])*.42;const inj=st[i]===2?-this.Zi*this.i3:0,y=this.rlp[i]*(st[i]===2?.72:.94)+inj;this.i3=0;R.push(y);this.ri[i]=y+this.rlp[i];in_+=y }
        pe[i]=fi[i]+b;
        // forward wave, steeper where the pressure is high
        const F=pf[i];F.push(fi[i]);let f=F.at(dl[i]);if(this.nl){let d=dl[i]*(1-this.nl*clamp(f/(1+.6*Math.abs(f)),-.4,.45));f=F.at(d<1?1:d)}lp[i]+=(f-lp[i])*this.kw;f=lp[i]*.985;bi[i]=f;if(bk[i])j1+=f;else j0+=f }
      this.ph=ph;
      // collectors
      const nz=this.rnd();
      for(let k=0;k<nb;k++){const Y=this.cnt[k],bcol=this.bc[k];let pj=2*((k?j1:j0)+this.Yc*bcol)/(Y+this.Yc);if(this.pop[k]>.002){pj+=this.pop[k]*(.55+.75*nz);this.pop[k]*=.9925}if(this.po2[k]>.002){pj+=this.po2[k]*(.85+.35*nz);this.po2[k]*=.9968}for(let i=0;i<N;i++)if(bk[i]===k)pb[i].push(pj-bi[i]);
        let f=pj-bcol;if(tb&&!sc?.only){this.s1[k]+=(f-this.s1[k])*this.kt;const g1=this.s1[k]*tb.pass;this.tr=f*.35;f=g1}this.fc[k]=f }
      if(nb===2&&c.cross){const x0=this.fc[0],x1=this.fc[1],m=c.cross;this.fc[0]=x0*(1-m)+x1*m;this.fc[1]=x1*(1-m)+x0*m}
      let e0=0,e1=0;
      for(let k=0;k<nb;k++){const M=this.mf[k],B=this.mb[k],d0=this.dm[k];M.push(this.fc[k]);let f=M.at(d0);if(this.nl){const d=d0*(1-this.nl*clamp(f/(1+.6*Math.abs(f)),-.4,.45));f=M.at(d<1?1:d)}
        this.s2[k]+=(f-this.s2[k])*kM;let y=this.s2[k];if(c.two){this.s5[k]+=(y-this.s5[k])*kM;y=this.s5[k]}if(this.ch)y+=c.boxg*this.ch[k].run(f);
        // the open end: most is sent back upside down, the rest is what you hear
        this.s3[k]+=(y-this.s3[k])*this.kr;const back=-this.s3[k]*.82;B.push(back*c.ret);let bk_=B.at(d0);if(tb&&!sc?.only)bk_=bk_*tb.pass+this.tr*0+this.bc[k]*0;this.bc[k]=bk_*.97;
        const w=y+back*.3;this.s4[k]+=(w-this.s4[k])*this.ko;let r=w-this.s4[k];if(k)e1=r;else e0=r }
      if(nb===1)e1=e0;
      in_+=nz*(.02+Math.abs(in_)*.35)*thr*rn*1.6;if(q){o0[s]=e0;o1[s]=e1;o2[s]=in_;continue}
      this.env+=((this.starter>.32?0:1)-this.env)*.0009;
      // level grows with the square root of what the physics gives: the ear and a loudspeaker have less room than an exhaust
      sum+=e0*e0+e1*e1;const lg=lg0+(lg1-lg0)*u;const en=lg*this.env;let x0=e0*en,x1=e1*en;this.nf[0]+=(nz-this.nf[0])*this.kn;this.nf[1]+=(this.nf[0]-this.nf[1])*.09;const jz=(this.nf[0]-this.nf[1])*c.jet;x0+=jz*(Math.abs(x0)+.02*lg/this.ge);x1-=jz*(Math.abs(x1)+.02*lg/this.ge);x0=x0/(1+.55*Math.abs(x0));x1=x1/(1+.55*Math.abs(x1));
      o0[s]=x0;o1[s]=x1;if(L){o2[s]=0;o3[s]=0;continue}
      // intake: what the open throttle lets out through the airbox
      this.i1+=(in_-this.i1)*this.ka;let ii=this.i1*c.dry+this.ab.run(this.i1)*c.boxi;this.i2+=(ii-this.i2)*.018;ii-=this.i2;ii*=this.gi*c.iloud*(.10+.90*thr);
      o2[s]=ii/(1+.5*Math.abs(ii));
      // valves, chains, block
      this.mx=mech;const me=(this.m1.run(mech*(1+.4*nz))+.7*this.m2.run(mech*(1+.5*nz)))*c.mech*(.32+.95*rn*rn)+this.m3.run(mech>0?this.kx*.7:0)*.35*c.mech;
      o3[s]=me }
    if(q)return;if(thr>.3)this.lev+=(sum/n/2-this.lev)*(1-Math.exp(-n*dt/.07))*thr;
    if(!L)this.turning(o,n,thr,rn,rpm1);
    // no steady pressure may leave the box
    for(let k=0;k<4;k++){const O=o[k];let x=this.hx[k],y=this.hy[k];for(let s=0;s<n;s++){const v=O[s];y=v-x+.9965*y;x=v;O[s]=y}this.hx[k]=x;this.hy[k]=y}
  }
  // everything that spins: turbo, blower, gears, starter, and what the tires and the air do
  turning(o,n,thr,rn,rpm){
    const c=this.c,t=this.t,dt=this.dt,tb=c.turbo,sc=c.sc,o2=o[2],o3=o[3],rev=rpm/60,load=thr>.06?thr:-.35*rn;
    if(tb){const w=this.w,f1=tb.f*w,bl=6,lvl=Math.pow(w,3.2),sp=t.boost*thr;this.wn.set(clamp(f1*3.1,1500,7400),1.5);this.wh.set(clamp(f1*1.9,900,7000),1.0);
      const b=this.bov>0,T=this.bt,fl=b&&tb.flutter,fr=27-11*T,vent=b&&!fl?this.bl*Math.exp(-T*(tb.recirc?9:5.2))*(1-Math.exp(-T*160)):0;if(b)this.bv.set(fl?1900-600*T:tb.recirc?1500:3300-2300*Math.min(1,T*1.6),fl?1.3:.8);
      for(let s=0;s<n;s++){const z=this.rnd();let y=0;for(let k=0;k<tb.n&&k<4;k++){const d=1+(k?.013*k*(k&1?1:-1):0);let p=this.tp[k]+f1*d*dt;p-=p|0;this.tp[k]=p;let r=this.tp[k+4]+f1*d*bl*dt;r-=r|0;this.tp[k+4]=r;const wob=1+.10*z;
            y+=(Math.sin(TAU*p)*.55+Math.sin(TAU*2*p+.6)*.12)*wob*lvl*.075*(.35+.65*sp);if(f1*bl<15000)y+=Math.sin(TAU*r)*Math.pow(w,2)*.034*(1-w*.45)*(.35+.65*sp)}
        y/=Math.sqrt(tb.n);y+=this.wn.run(z)*lvl*.036*(.12+.88*sp)+this.wh.run(z)*lvl*.022*sp;
        if(b){let e=vent*.55;if(fl){this.fl+=fr*dt;const q=this.fl-(this.fl|0);e=this.bl*Math.exp(-T*2.6)*.62*Math.pow(Math.sin(Math.PI*q),2)*(1-Math.exp(-T*60))+.0;y*=1-.7*Math.sin(Math.PI*q)*Math.exp(-T*2)}y+=this.bv.run(z)*e}
        o2[s]+=y*tb.g } }
    if(sc){const w=rev*sc.ratio,f=w*sc.lobes,A=(sc.kind==='cent'?.26+.74*rn:1)*(.16+.84*Math.max(0,thr))*Math.min(1,.10+1.25*rn)*sc.g*(tb?clamp((.62-rn)/.16,.04,1):1);this.wn.set(clamp(f*2.2,700,7000),1.2);
      for(let s=0;s<n;s++){let p=this.sp+f*dt;p-=p|0;this.sp=p;let q=this.sq+w*dt;q-=q|0;this.sq=q;const z=this.rnd(),am=1+.22*Math.sin(TAU*q)+.10*Math.sin(TAU*2*q),h=sc.h;let y=Math.sin(TAU*p)+h[0]*Math.sin(TAU*2*p+.4)+(f*3<16000?h[1]*Math.sin(TAU*3*p+1.1):0)+(f*4<16000?h[2]*Math.sin(TAU*4*p+.2):0)+h[3]*Math.sin(TAU*q);o2[s]+=(y*am*.055+this.wn.run(z)*.045)*A}}
    // gears: teeth meet teeth, straight-cut ones all at once
    const gb=c.gear,on=t.gear>0||t.u>1;if(gb&&gb.g>0){const f=rev*gb.z,fo=Math.abs(t.u)/c.wr/TAU*c.fd*gb.zf,A=gb.g*(t.gear>0?1:.25)*(.25+.75*Math.abs(load))*Math.min(1,rn*1.5),Af=gb.gf*Math.min(1,Math.abs(t.u)/28)*(.45+.55*Math.abs(load));
      for(let s=0;s<n;s++){let p=this.gp+f*dt;p-=p|0;this.gp=p;let q=this.gq+fo*dt;q-=q|0;this.gq=q;let r=this.op+rev*dt;r-=r|0;this.op=r;const am=1+.30*Math.sin(TAU*r)+.12*Math.sin(TAU*2*r+1);o3[s]+=(Math.sin(TAU*p)+.45*Math.sin(TAU*2*p+.7)+.20*Math.sin(TAU*3*p))*am*A*.045+(Math.sin(TAU*q)+.35*Math.sin(TAU*2*q+.3))*Af*.030}}
    if(c.cam){let f=rev*c.cam.z;for(let s=0;s<n;s++){let p=this.tw+f*dt;p-=p|0;this.tw=p;o3[s]+=(Math.sin(TAU*p)+.4*Math.sin(TAU*2*p))*c.cam.g*rn*rn*.035}}
    // Hybrids. A motor hums at the pull of its magnets: six and twelve times per turn of the electric field, so its pitch follows whatever it is
    // geared to. One on the wheels glides straight through every gear change. The casing rings where those notes cross its own.
    // Around that sits the inverter: it switches the current thousands of times a second, in steps, with side tones that spread as the car speeds up.
    // On the brakes the motor turns into a generator, and that whine is the loudest of all, falling as the car slows down
    if(c.mot){const M=this.ms||(this.ms={u:0,q:0,g:0,fs:3150,sp:0,sa:0,sb:0,P:c.mot.a.map(m=>m.o.map(()=>0))}),kk=1-Math.exp(-n*dt/.045),mv=t.gear>0?Math.abs(t.u):0;M.u+=(mv-M.u)*kk;const br=clamp((t.brk||0)*1.05,0,1)*clamp((M.u-2)/6,0,1),lift=thr<.06&&rn>.2?.30*clamp(M.u/12,0,1):0,q1=thr>.06?thr*(1.06-.45*clamp(M.u/75,0,1)):0,g1=Math.max(br,lift);M.q+=(q1-M.q)*kk;M.g+=(g1-M.g)*kk;
      const on=clamp((M.u+rn*8)/1.2,0,1),ring=f=>.30+1.0/(1+Math.pow((f-1380)/330,2))+.95/(1+Math.pow((f-3150)/620,2))+.45/(1+Math.pow((f-5600)/1100,2)),tone=[];let fe=0;
      c.mot.a.forEach((m,i)=>{const fm=(m.w?M.u/c.wr/TAU:rev)*m.r;if(m.w||i===0)fe=Math.max(fe,fm*4);m.o.forEach(([k,a,r],j)=>{const f=fm*k;if(f<30||f>15500)return;tone.push([M.P[i],j,f*dt,a*m.g*(M.q*(1+.0*r)+M.g*r*1.25+.05)*ring(f)*on*c.mot.g*.095*clamp((15500-f)/3000,0,1)])})});
      const fsT=M.u<6?3150:M.u<19?6300:9450;M.fs+=(fsT-M.fs)*(1-Math.exp(-n*dt/.018));const ap=(M.q*.8+M.g+.10)*c.mot.g*.017*on,f1=M.fs*dt,f2=(M.fs+2*fe)*dt,f3=Math.max(200,Math.abs(M.fs-2*fe))*dt;
      for(let s=0;s<n;s++){let y=0;for(const q of tone){let p=q[0][q[1]]+q[2];p-=p|0;q[0][q[1]]=p;y+=Math.sin(TAU*p+.22*Math.sin(TAU*2*p))*q[3]}M.sp+=f1;M.sp-=M.sp|0;M.sa+=f2;M.sa-=M.sa|0;M.sb+=f3;M.sb-=M.sb|0;y+=(.55*Math.sin(TAU*M.sp)+Math.sin(TAU*M.sa)+Math.sin(TAU*M.sb))*ap*(1+.25*this.rnd());o3[s]+=y}}
    // the electric motor on the shaft of a turbo: it is up to speed before the exhaust is, and you hear it do that
    if(c.eturbo){const E_=this.et||(this.et={w:.1,p:0,q:0}),up=thr>.15?1:.12;E_.w+=(up-E_.w)*(1-Math.exp(-n*dt/(up>E_.w?.10:.55)));const f=(900+5200*E_.w)*dt,a=Math.max(0,up-(this.w||0))*.030+.006*E_.w*thr;for(let s=0;s<n;s++){E_.p+=f;E_.p-=E_.p|0;E_.q+=f*2.01;E_.q-=E_.q|0;o2[s]+=(Math.sin(TAU*E_.p)+.35*Math.sin(TAU*E_.q))*a}}
    if(this.starter>.32){const k=Math.min(1,(1.05-this.starter)*9);for(let s=0;s<n;s++){const wob=1+.16*Math.sin(TAU*this.ph*c.cyl.length/720);let p=this.gp+(610*wob)*dt;p-=p|0;this.gp=p;o3[s]+=((p*2-1)*.05+Math.sin(TAU*p*2)*.035+this.rnd()*.018)*k*wob}}
    if(t.nos>0)for(let s=0;s<n;s++)o2[s]+=this.hs.run(this.rnd())*.075;
  }
  // tires, brakes and air, kept apart so they are not muffled with the exhaust
  road(o,n){
    const t=this.t,T=this.c.tire,B=this.c.brake,dt=this.dt,q=this.sm||(this.sm={slip:0,brk:0,kerb:0,rough:0,u:0}),kk=1-Math.exp(-n*dt/.035);for(const k in q)q[k]+=((k==='u'?Math.abs(t.u):t[k]||0)-q[k])*kk;   // the game speaks 60 times a second, the ear hears steps
    const u=q.u,sl=q.slip,sf=t.surf,a=clamp(u/55,0,1.6),o0=o[0],o1=o[1];if(u<.4&&sl<.05){o0.fill(0);o1.fill(0);return}
    // 0 dry, 1 wet, 2 loose, 3 snow and ice
    this.n1.set(clamp(120+u*3.2,120,420),.7);this.n2.set(clamp(620+u*9,600,1400),.9);const roll=(sf===2?.17:sf===3?.10:.055)*(1+3*q.rough),hiss=sf===1?.12:sf===2?.10:sf===3?.05:.022;
    const sq=(sf===0?clamp((sl-.16)*1.35,0,1):sf===1?clamp((sl-.4)*.4,0,.25):0)*T[0],scr=sf>=2?clamp(sl*1.1,0,1):0;this.n3.set(sf===3?900:1500*T[1]+500*sl,.6);this.n4.set(clamp(u*u*.05+160,160,900),.5);
    const br=clamp(q.brk,0,1),bh=br*B[0]*Math.min(1,u/12)*.05,bs=br>.15&&u<9?B[1]*Math.sin(Math.PI*clamp(u/9,0,1))*br*.020:0;this.bn.set(620+u*22,1.1);const kr=q.kerb>.02&&u>4?Math.min(1,u/25)*.30*q.kerb:0,cb=q.rough>.2?Math.min(1,u/20)*.16*q.rough:0;
    for(let s=0;s<n;s++){const z=this.rnd(),z2=this.rnd();let y=this.n1.run(z)*a*roll+this.n2.run(z2)*a*hiss;
      if(sq>0){ // rubber that grips, lets go and grips again a few hundred times a second
        this.tn+=(z-this.tn)*.0016;this.rk+=(z2-this.rk)*.00035;const f=(560+260*sl+u*2.0)*T[1]*(1+this.tn*2.6+this.rk*3.2);let p=this.tq+f*dt;p-=p|0;this.tq=p;let r=(this.tr2||0)+f*1.497*(1+this.tn)*dt;r-=r|0;this.tr2=r;const saw=Math.sin(TAU*p)+.55*Math.sin(TAU*2*p+.28*z)+.30*Math.sin(TAU*3*p)+.45*Math.sin(TAU*r);y+=(saw*.060*(1+3.5*this.tn)*(2-T[1])*Math.min(1,T[0]+.2)+this.n3.run(z)*.09)*sq*Math.min(1,u/6+.3) }
      if(scr>0||sf===2&&u>3){y+=this.n3.run(z)*(scr*.30+a*.03);if(sf===2&&z2>.9994-.0009*a-.0012*scr)this.kick=(.5+.5*Math.abs(z))*(.25+.75*Math.min(1,a+scr));if(this.kick>.001){y+=this.kick*z*.24;this.kick*=.985}}
      if(kr||cb){let p=this.kp+u/(kr?.42:.14)*dt;p-=p|0;this.kp=p;y+=(Math.exp(-p*7)*(.7+.6*z)-.13)*(kr+cb)}
      if(bh)y+=this.bn.run(z2)*bh*3;if(bs){let p=this.bp+B[2]*(1+.004*Math.sin(TAU*this.kp))*dt;p-=p|0;this.bp=p;y+=Math.sin(TAU*p)*bs}
      const w=this.n4.run(z2)*Math.min(.34,u*u/7200);o0[s]=y+w;o1[s]=y+w*.6+this.n4.l*.12*Math.min(.34,u*u/7200) }
  }
}
if(typeof registerProcessor==='function')registerProcessor('car-voice',class extends AudioWorkletProcessor{
  constructor(o){super();this.k=[0,1,2,3].map(()=>new Float32Array(128));this.r=[0,1].map(()=>new Float32Array(128));this.dead=0;const c=o.processorOptions;if(c)this.v=new Voice(c,sampleRate);
    this.port.onmessage=e=>{const m=e.data;if(m.end)this.dead=1;else if(m.cfg)this.v=new Voice(m.cfg,sampleRate);else if(m.start)this.v?.start();else if(this.v)Object.assign(this.v.t,m)}}
  process(_,out){if(this.dead)return false;const O=out[0],n=O[0].length,b=this.k;if(!this.v)return true;this.v.render(b,n);if(this.v.lite){O[0].set(b[0]);O[1]?.set(b[1]);return true}for(let k=0;k<4;k++)O[k]?.set(b[k]);if(O[5]){this.v.road(this.r,n);O[4].set(this.r[0]);O[5].set(this.r[1])}return true}
});
