// Everything you hear. Engines are worked out live by voice.js from the parts that are fitted (tone.js);
// this file places them around the listener, adds the room, and makes the short sounds: shifts, contact, doors, tools.
import {Voice} from './voice.js';
import {voiceCfg,levels} from './tone.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,TAU=Math.PI*2;
//            exhaust  intake  mechanics  tires and air   and how high each one reaches the ear (Hz)
const VIEW={chase:{ex:1,in:.46,me:.26,ro:.85,f:[18000,15000,12000,16000],leak:0},
  near:{ex:.72,in:.95,me:.60,ro:1,f:[9000,16000,14000,16000],leak:0},
  seat:{ex:.95,in:.80,me:.80,ro:.80,f:[1150,2300,3600,1300],leak:.16},
  garage:{ex:.85,in:.80,me:.62,ro:.4,f:[18000,17000,15000,9000],leak:0},
  intro:{ex:1,in:.6,me:.5,ro:.4,f:[18000,17000,15000,9000],leak:0}};
const ROOM={garage:[.95,.24,2600],city:[.70,.15,3400],open:[.42,.055,2200],dry:[.2,.0,2000]};
export const Audio={
  ctx:null,vol:.7,on:true,v:'garage',rm:'garage',
  init(){ if(this.ctx)return this.ctx.state==='suspended'?this.ctx.resume():0;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;let c;try{c=new A({latencyHint:'interactive'})}catch(e){c=new A()}this.setup(c,c.destination) },
  setup(c,dest){ this.ctx=c;const G=v=>{const g=c.createGain();g.gain.value=v;return g};
    this.master=G(this.vol);const cp=c.createDynamicsCompressor();cp.threshold.value=-15;cp.knee.value=12;cp.ratio.value=4;cp.attack.value=.004;cp.release.value=.16;this.master.connect(cp);cp.connect(dest);
    this.dry=G(1);this.dry.connect(this.master);this.send=G(1);this.conv=c.createConvolver();this.wet=G(.2);this.send.connect(this.conv);this.conv.connect(this.wet);this.wet.connect(this.master);this.irs={};this.space(this.rm);
    const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.noise=n;
    // the engine runs in the audio thread. Where that is not possible, the same code runs here
    this.ready=(async()=>{if(!c.audioWorklet||typeof AudioWorkletNode==='undefined')return 0;const u=new URL('voice.js',import.meta.url).href;try{await c.audioWorklet.addModule(u);return 1}catch(e){}try{const b=URL.createObjectURL(new Blob([await(await fetch(u)).text()],{type:'text/javascript'}));await c.audioWorklet.addModule(b);return 1}catch(e){return 0}})().then(k=>this.mode=k) },
  // the room: short, bright and hard in the garage, open air on a track
  space(k){ this.rm=k;const c=this.ctx,R=ROOM[k]||ROOM.open;if(!c)return;if(!this.irs[k]){const L=Math.max(64,c.sampleRate*R[0]|0),b=c.createBuffer(2,L,c.sampleRate);for(let q=0;q<2;q++){const d=b.getChannelData(q);let y=0;const a=1-Math.exp(-TAU*R[2]/c.sampleRate);for(let i=0;i<L;i++){const t=i/c.sampleRate;y+=((Math.random()*2-1)-y)*a;d[i]=y*Math.exp(-t*6.2/R[0])*(t<.006?0:1)}
      // the first hard echoes from walls, floor or stands
      for(const[t,g]of k==='garage'?[[.011,.5],[.017,.42],[.026,.36],[.041,.22],[.063,.13]]:k==='city'?[[.031,.4],[.058,.3],[.094,.22],[.15,.14]]:[[.045,.10],[.12,.06]]){const i=(t*(1+q*.07)*c.sampleRate)|0;if(i<L)for(let j=0;j<24&&i+j<L;j++)d[i+j]+=g*Math.exp(-j/5)*(j&1?-.5:1)}}this.irs[k]=b}
    this.conv.buffer=this.irs[k];this.wet.gain.value=R[1]*2.2 },
  // where you listen from: behind the car, on the car, in the driver's seat, or in the garage
  view(k){ if(this.v===k)return;this.v=k;for(const o of this.live||[])this.place(o,.10) },
  inside(on){this.view(on?'seat':'chase')},
  // the three faders in the settings: your engine, tires and air, other cars
  mix:{E:1,T:1,R:1},levels(s){this.mix={E:+(s.volE??1),T:+(s.volT??1),R:+(s.volR??1)};for(const o of this.live||[])if(!o.rival)this.place(o,.05)},
  setVol(v){this.vol=v;if(this.master)this.master.gain.setTargetAtTime(v,this.ctx.currentTime,.05)},
  place(o,k=.01){ if(!o.g)return;const V=VIEW[this.v]||VIEW.chase,t=this.ctx.currentTime,S=(p,x)=>k>.02?p.setTargetAtTime(x,t,k):p.value=x,iso=o.cfg.iso,mid=o.cfg.mid,seat=this.v==='seat',f=(x,i)=>Math.min(this.ctx.sampleRate*.46,seat?x+(1-iso)*[5200,6500,7000,4200][i]:x);
    const M=this.mix;S(o.g.ex.gain,V.ex*M.E*(seat&&!mid?.82:1));S(o.g.in.gain,V.in*M.E*(seat&&mid?1.5:1));S(o.g.me.gain,V.me*M.E*(seat&&mid?1.25:1));S(o.g.ro.gain,V.ro*M.T);['ex','in','me','ro'].forEach((n,i)=>S(o.f[n].frequency,f(V.f[i],i)));S(o.leak.gain,V.leak*M.E) },
  // a running engine. rival: a cheaper one with the exhaust only
  engine(spec,rival,start){ const c=this.ctx;if(!c||!spec.E)return null;const o={spec,rival,start,q:{},live:1};o.cfg=levels(voiceCfg(spec,rival),Voice);if(!rival){this.stop(this.main);this.main=o}(this.live||(this.live=new Set())).add(o);   // one engine at a time, plus the rivals
    this.ready.then(()=>{if(o.live)try{this.wire(o)}catch(e){console.warn('sound',e)}});return o },
  wire(o){ const c=this.ctx,n=o.rival?2:6,G=v=>{const g=c.createGain();g.gain.value=v;return g};let s;
    if(this.mode)s=new AudioWorkletNode(c,'car-voice',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[n],channelInterpretation:'discrete',processorOptions:o.cfg});
    else{ s=c.createScriptProcessor(1024,0,n);o.vo=new Voice(o.cfg,c.sampleRate);const k=[0,1,2,3].map(()=>new Float32Array(1024));s.onaudioprocess=e=>{const v=o.vo,B=e.outputBuffer,m=B.length;for(let i=0;i<m;i+=128){v.render(k.map(x=>x.subarray(i,i+128)),128)}for(let i=0;i<Math.min(4,n);i++)B.getChannelData(i).set(k[i].subarray(0,m));if(n>4)v.road([B.getChannelData(4),B.getChannelData(5)],m)} }
    o.s=s;o.out=G(1);o.out.gain.value=o.rival?0:1;o.pan=c.createStereoPanner?c.createStereoPanner():G(1);o.out.connect(o.pan);o.pan.connect(this.dry);o.pan.connect(this.send);
    const sp=c.createChannelSplitter(n);s.connect(sp);
    if(o.rival){o.lp=c.createBiquadFilter();o.lp.type='lowpass';o.lp.frequency.value=8000;sp.connect(o.lp,0);sp.connect(o.lp,1);o.lp.connect(o.out)}
    else{ o.g={};o.f={};for(const k of['ex','in','me','ro']){o.g[k]=G(0);o.f[k]=c.createBiquadFilter();o.f[k].type='lowpass';o.f[k].Q.value=.4;o.g[k].connect(o.out)}
      const P=x=>{const p=c.createStereoPanner?c.createStereoPanner():G(1);if(p.pan)p.pan.value=x;return p},L=P(-.42),R=P(.42);sp.connect(L,0);sp.connect(R,1);const ex=c.createBiquadFilter();ex.type='highshelf';ex.frequency.value=1500;ex.gain.value=8;L.connect(ex);R.connect(ex);ex.connect(o.f.ex);sp.connect(o.f.in,2);sp.connect(o.f.me,3);const m=c.createChannelMerger(2);sp.connect(m,4,0);sp.connect(m,5,1);m.connect(o.f.ro);o.leak=G(0);ex.connect(o.leak);o.leak.connect(o.out);for(const k in o.f)o.f[k].connect(o.g[k]);this.place(o) }
    this.post(o,o.q);if(o.start)this.post(o,{start:1}) },
  post(o,m){ if(!o.s){Object.assign(o.q,m);return}if(o.vo){if(m.start)o.vo.start();else if(m.cfg)o.vo=new Voice(m.cfg,this.ctx.sampleRate);else Object.assign(o.vo.t,m)}else o.s.port.postMessage(m) },
  // once per picture: what the car is doing right now
  drive(o,v,dt,wet,ground){ if(!o)return;const s=o.spec,off=v.off>.5,g=off?(v.ground?.id||'loose'):ground;const shifting=v.shiftT>0,cutT=shifting&&(v.dir??1)>0&&s.tkind!=='auto';
    const surf=g==='ice'||g==='snow'?3:g&&g!=='asphalt'&&g!=='concrete'&&g!=='cobble'?2:wet?1:0,lim=v.thr>.5&&v.rpm>s.redline+50&&!shifting?1:0;
    this.post(o,{rpm:v.rpm,thr:cutT?0:shifting?v.thr*.5:v.thr,boost:v.boost||0,u:v.u||0,gear:(v.gear??0)+1,slip:Math.max(v.slip||0,(v.work||0)>.9&&Math.abs(v.u)>9&&!v.S?.16+.15*Math.min(1,((v.work||0)-.9)/.09):0),surf,rough:g==='cobble'?.6:off?.3:0,kerb:v.kerb?1:0,lim,nos:v.nosOn?1:0,brk:v.brk||0}) },
  // another car: level by distance, place by direction, and the pitch bends as it goes by
  rival(o,rpm,dist,pan,thr=1,spec,dt=.016){ if(!o)return;const t=this.ctx.currentTime;
    if(spec&&spec!==o.spec){ if(!o.sw){o.sw=.18}o.sw-=dt;o.out?.gain.setTargetAtTime(0,t,.04);if(o.sw>0)return;o.sw=0;o.spec=spec;o.cfg=levels(voiceCfg(spec,1),Voice);this.post(o,{cfg:o.cfg});o.d0=dist }
    const w=clamp(((o.d0??dist)-dist)/Math.max(.004,dt),-90,90);o.d0=dist;o.w=(o.w||0)+(w-(o.w||0))*Math.min(1,dt*6);this.post(o,{rpm:rpm*(343/(343-o.w)),thr,boost:thr,gear:3,u:20});
    if(o.out){o.out.gain.setTargetAtTime(clamp(1.25/(1+dist*.13)-.05,0,.8)*(this.v==='seat'?.5:1)*this.mix.R,t,.06);o.lp.frequency.setTargetAtTime((this.v==='seat'?1400:1200+11000/(1+dist*.045)),t,.1);if(o.pan.pan)o.pan.pan.setTargetAtTime(clamp(pan,-.9,.9),t,.05)} },
  stop(o){ if(!o||!o.live)return;o.live=0;this.live.delete(o);if(!o.s)return;const t=this.ctx.currentTime;o.out.gain.cancelScheduledValues(t);o.out.gain.setTargetAtTime(0,t,.05);setTimeout(()=>{try{if(o.vo){o.s.onaudioprocess=null}else o.s.port.postMessage({end:1});o.s.disconnect();o.pan.disconnect()}catch(e){}},420) },
  // ---- short sounds ----
  out(){return this.fxb||(this.fxb=(()=>{const g=this.ctx.createGain();g.connect(this.dry);const s=this.ctx.createGain();s.gain.value=.7;g.connect(s);s.connect(this.send);return g})())},
  burst(type,f,q,g,d,at=0){const c=this.ctx;if(!c)return;const t=c.currentTime+at,s=c.createBufferSource();s.buffer=this.noise;const b=c.createBiquadFilter();b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(60,f*.35),t+d);b.Q.value=q;const a=c.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(a);a.connect(this.out());s.start(t,Math.random());s.stop(t+d+.05)},
  tone(f,d,g=.12,type='sine',f2){const c=this.ctx;if(!c)return;const t=c.currentTime,o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);a.connect(this.dry);o.start(t);o.stop(t+d+.03)},
  // a struck object: a set of ringing notes that die away at their own speed, with the scratch of the hit itself
  hit(id,g=.3,rate=1,at=0){ const c=this.ctx;if(!c)return;const b=this.solid(id),t=c.currentTime+at,s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.playbackRate.value=rate*(.96+Math.random()*.08);a.gain.value=g;s.connect(a);a.connect(this.out());s.start(t) },
  solid(id){ const B=this.sb||(this.sb={});if(B[id])return B[id];const c=this.ctx,sr=c.sampleRate,M={ // length, [frequency, loudness, decay per second]..., noise, noise decay, hits over time
      sheet:[.75,[[92,1,17],[147,.8,15],[238,.7,19],[391,.5,24],[604,.42,30],[873,.34,36],[1310,.24,44],[2170,.16,60],[3350,.10,80]],.9,34,7],
      plastic:[.40,[[310,.7,38],[520,.8,46],[905,.6,58],[1480,.4,74]],1,44,5],
      glass:[.8,[[3120,.5,16],[4380,.45,19],[5630,.4,22],[7240,.3,26],[8800,.2,30]],.25,40,16],
      dog:[.16,[[410,.8,60],[1240,1,70],[2280,.7,82],[3650,.45,95]],.5,120,2],      // straight-cut dog ring
      lever:[.12,[[620,.6,90],[1530,.7,100],[2900,.35,130]],.35,150,2],
      thud:[.22,[[64,1,24],[108,.7,30],[190,.35,44]],.25,60,1],
      latch:[.14,[[880,.5,70],[1720,.8,80],[3100,.4,110]],.35,120,2],
      ratchet:[.05,[[2350,.8,150],[4100,.6,170],[6100,.3,200]],.5,240,1]}[id],n=sr*M[0]|0,b=c.createBuffer(1,n,sr),d=b.getChannelData(0);let seed=id.length*977+7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    const H=[[0,1]];for(let i=1;i<M[4];i++)H.push([Math.pow(R(),1.5)*M[0]*(M[4]>4?.45:.18),.25+.6*R()]);for(const[t0,a]of H){const i0=t0*sr|0;for(const[f,g,k]of M[1]){const f1=f*(1+.02*(R()-.5)),p=R()*TAU;for(let i=0;i+i0<n;i++){const t=i/sr,e=Math.exp(-k*t);if(e<.002)break;d[i0+i]+=Math.sin(TAU*f1*t+p)*e*g*a*.4}}for(let i=0;i+i0<n;i++){const e=Math.exp(-M[3]*i/sr);if(e<.002)break;d[i0+i]+=(R()*2-1)*e*M[2]*a*.45}}
    let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]*=.9/m*Math.min(1,(n-i)/400);return B[id]=b },
  latch(on,k,end){ if(!this.ctx)return;if(on){this.hit('latch',.20);this.burst('bandpass',900,1.4,.04,.10,.05)}else if(end){const h=k==='H'||k==='K';this.hit('thud',h?.62:.50,h?.86:1.1);this.hit('latch',.13,h?.8:1,.016)} },
  crash(v){ const g=clamp(v/16,.08,.9);this.hit('sheet',g*.75,1.12-g*.25);this.hit('thud',g*.7,.9);if(v>3)this.hit('plastic',g*.5,1,.02);if(v>9)this.hit('glass',g*.22,1,.05) },
  scrape(){ this.burst('bandpass',1900,1.6,.10,.14);this.hit('plastic',.08,1.3) },
  // every gearbox changes gear in its own way
  shift(kind,up=1){ if(!this.ctx)return;const k=kind===true||kind===1?'seq':kind||'manual',q=this.v==='seat'?1.35:.8;if(k==='seq'){this.hit('dog',.34*q,up>0?1:.88);this.burst('highpass',4200,.7,.05*q,.09,.035)}else if(k==='dct'){this.hit('lever',.13*q,1.1);this.hit('thud',.14*q,1.5,.02)}else if(k==='auto')this.hit('thud',.12*q,1.2);else{this.hit('thud',.12*q,1.35);this.hit('lever',.17*q,.92,.09);this.hit('lever',.24*q,1.06,.19)} },
  beep(go){this.tone(go?880:440,go?.55:.18,.2,'triangle')},
  click(){this.tone(620,.05,.05,'triangle',420)},
  cash(){[880,1175,1568].forEach((f,i)=>setTimeout(()=>this.tone(f,.16,.08,'triangle'),i*70))},
  wrench(){ if(!this.ctx)return;for(let i=0;i<7;i++)this.hit('ratchet',.16+.02*i,.95+.02*(i&1),i*.052);this.hit('lever',.26,.7,.42);this.hit('thud',.16,1.5,.42) },
};
