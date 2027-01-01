// Everything you hear. Engines are worked out live by voice.js from the parts that are fitted (tone.js);
// this file places them around the listener, adds the room, and makes the short sounds: shifts, contact, doors, tools.
import {Voice,SHIFTS} from './voice.js';
import {voiceCfg,levels} from './tone.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,TAU=Math.PI*2;
//            exhaust  intake  mechanics  tires and air   and how high each one reaches the ear (Hz)
const VIEW={chase:{ex:1,in:.46,me:.26,ro:.85,f:[18000,15000,12000,16000],leak:0},
  near:{ex:.72,in:.95,me:.60,ro:1,f:[9000,16000,14000,16000],leak:0},
  seat:{ex:.95,in:.80,me:.80,ro:.80,f:[1150,2300,3600,1300],leak:.16},
  garage:{ex:.85,in:.80,me:.62,ro:.4,f:[18000,17000,15000,9000],leak:0},
  intro:{ex:1,in:.6,me:.5,ro:.4,f:[18000,17000,15000,9000],leak:0}};
const ROOM={garage:[.95,.24,2600],city:[.70,.15,3400],open:[.42,.055,2200],dry:[.2,.0,2000]};
// which way of changing gear a gearbox has
const boxOf=(k,id='')=>k==='manual'?'man':k==='seq'?(id==='z8'?'zero':/^s[78]$/.test(id)?'race':'seq'):k==='dct'?'dct':id==='a5'?'drag':'auto';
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
  rival(o,rpm,dist,pan,thr=1,spec,dt=.016,gear=0){ if(!o)return;const t=this.ctx.currentTime;if(spec===o.spec&&gear!==o.gr&&o.gr>=0&&dist<90&&spec.gears?.[gear])this.post(o,{sh:{k:boxOf(spec.tkind,spec.cfg?.trans),up:gear>o.gr?1:-1,r:spec.gears[gear]/spec.gears[o.gr],L:Math.max(.5,thr)}});o.gr=gear;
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
  // metal folding: a deep boom, the crunch of panels giving way one after the other, bits raining down on the road
  wreck(v,end){ if(!this.ctx)return;const g=clamp(v/18,.2,1);this.hit('thud',g*.9,.62);this.burst('lowpass',320,.7,.55*g,.24);const n=3+Math.round(g*7);for(let i=0;i<n;i++){const t=.012+Math.pow(Math.random(),1.6)*.30*(.5+g);this.hit(i%3?'sheet':'plastic',g*(.18+.32*Math.random()),.62+Math.random()*.9,t);if(i<5)this.burst('bandpass',700+Math.random()*2200,1.1,.13*g,.05+.06*Math.random(),t)}if(end||v>10)this.hit('glass',.24*g,.9+Math.random()*.2,.03);for(let i=0;i<4+g*8;i++)this.hit(Math.random()<.5?'plastic':'lever',.05+.05*Math.random(),1.2+Math.random()*1.3,.32+Math.random()*.9) },
  // the engine dies: it chugs, misses and stands still
  stall(o){ if(!o||!this.ctx)return;this.post(o,{thr:0,rpm:260});setTimeout(()=>{if(o.live&&o.out)o.out.gain.setTargetAtTime(.0,this.ctx.currentTime,.5)},900);this.burst('highpass',2600,.6,.10,1.8,.5) },
  scrape(){ this.burst('bandpass',1900,1.6,.10,.14);this.hit('plastic',.08,1.3) },
  // ---- gear changes ----
  // What you hear is the engine: voice.js takes the spark away, drops the note and lets the exhaust bang. From the gearbox itself comes a dull thump
  // through the floor, and in the driver's seat the lever or the paddle. Outside, behind the car, none of that reaches you.
  // o: trans (part id), shifter (S_gate...), load 0..1, d: how long the hand takes, T: how long the engine waits, r: ratio of the two gears
  change(s,g0,g1,load=.6,d){ const k=s.cfg||{},G=s.gears||[];this.shift(s.tkind,g1>=g0?1:-1,{trans:k.trans,shifter:k.shifter?'S_'+({stock:'stock',wood:'wood'}[k.shifter]||k.shifter):'S_stock',load,d:d||clamp(s.shift*1.35,.30,.62),T:s.tkind==='manual'?s.shift:0,r:G[g0]&&G[g1]?G[g1]/G[g0]:0}) },
  shift(kind,up=1,o={}){ if(!this.ctx)return;const k=kind===true||kind===1?'seq':kind||'manual',V=this.v,hand=V==='seat'?1:V==='garage'?.9:V==='near'?.35:0,low=V==='seat'?1:V==='garage'?.75:V==='near'?.6:.34,L=clamp(o.load??.6,0,1),d=o.d||.42,sh=o.shifter||'S_stock',id=o.trans||'',
      K=boxOf(k,id),P=SHIFTS[K][up>0?'up':'dn'],T=K==='man'?o.T||d*.9:P[0];
    if(this.main&&o.r)this.post(this.main,{sh:{k:K,up,r:o.r,L,T}});
    if(K==='man'){ const g=sh==='S_gate'?'gate':/S_(short|pistol|tall|link)/.test(sh)?'rod':'bush';this.play('floor',.10*hand,1.2,.01);this.play(g+'_out',.26*hand,1,d*.22);this.play(g+'_in',.50*hand,up>0?1:.95,d*.64);this.play('thump',(.10+.30*L)*low,1.05,T*.96) }
    else{ const g={seq:[.30,.34],race:[.36,.30],zero:[.12,.14],dct:[.05,.20],auto:[0,.10],drag:[.10,.40]}[K];if(k!=='auto')this.play('paddle',(o.pad||this.padOn?.13:.045)*hand*(V==='seat'?1:.5),up>0?1:.95,0);
      if(g[0])this.play('dogs',g[0]*hand*(.5+.5*L),up>0?1:.94,K==='dct'?.01:T*.55);this.play('thump',g[1]*low*(.25+.75*L)*(up>0?1:.6),K==='race'?1.12:1,T) } },
  // the high-voltage side of a hybrid wakes up: two heavy relays, and the electronics between them charge with a rising note
  hv(at=0){ if(!this.ctx)return;this.play('relay',.24,1,at);this.tone_(at+.03,420,1650,.42,.018);this.play('relay',.30,.88,at+.46) },
  tone_(at,f1,f2,d,g){const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),a=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+d*.3);a.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(a);a.connect(this.out());o.start(t);o.stop(t+d+.02)},
  play(id,g,rate=1,at=0){ const c=this.ctx;if(!c||g<.004)return;const B=this.gear(id),b=B[this.vr=((this.vr||0)+1)%B.length],s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.playbackRate.value=rate*(.975+Math.random()*.05);a.gain.value=g*(.88+Math.random()*.24);s.connect(a);a.connect(this.out());s.start(c.currentTime+at) },
  // One sound, three slightly different takes. Every line is a contact: [when, how hard, material, grit]
  gear(id){ const G=this.gb||(this.gb={});if(G[id])return G[id];const c=this.ctx,sr=c.sampleRate,
      // what rings: [Hz, loudness, decay per second]. The case is the gearbox and the tunnel it hangs in
      // nothing here is allowed to ring: levers sit in rubber and nylon, gears in oil, and all of it behind a carpet. Two or three knocks per second long
      M={floor:[[58,1,34],[91,.7,44],[139,.4,62]],knock:[[128,1,70],[224,.7,95],[371,.36,130]],bush:[[176,1,95],[318,.55,130],[640,.18,200]],rod:[[205,1,100],[437,.7,140],[905,.34,210],[1720,.12,300]],gate:[[232,.8,95],[618,.8,140],[1310,.55,200],[2380,.28,280]],relay:[[186,.8,70],[540,.5,130],[1180,.3,200]]},
      // grit: [loudness, decay, from Hz, to Hz, attack s]
      S={floor:[[0,1,'floor',[.3,60,50,300,.010]]],thump:[[0,1,'floor',[.85,38,32,190,.005]],[.034,.30,'floor',[.4,50,40,160,.008]]],dogs:[[0,1,'knock',[.8,85,90,1100,.0015]],[.0005,.5,'floor'],[.013,.35,'knock',[.5,110,90,900,.002]]],
        bush_out:[[0,.8,'bush',[.5,120,110,900,.003]]],bush_in:[[0,1,'bush',[.7,95,110,1000,.0025]],[.002,.6,'floor']],rod_out:[[0,.8,'rod',[.6,150,150,1700,.0015]]],rod_in:[[0,1,'rod',[.8,120,140,1900,.0012]],[.002,.6,'floor']],
        gate_out:[[0,.7,'gate',[.55,190,260,3600,.0008]]],gate_in:[[0,1,'gate',[.7,150,220,3400,.0008]],[.007,.35,'rod'],[.002,.55,'floor']],paddle:[[0,1,'bush',[.6,260,500,2600,.0006]],[.048,.35,null,[.5,300,500,2400,.0006]]],relay:[[0,1,'relay',[.4,210,500,4000]],[.0085,.3,'relay'],[.001,.5,'floor']]}[id];
    let seed=id.length*7919+id.charCodeAt(0)*131+17;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    return G[id]=[0,1,2].map(v=>{ const n=sr*.42|0,b=c.createBuffer(1,n,sr),D=b.getChannelData(0);for(const[t0,A,m,gr]of S){const i0=(t0*(1+.10*(R()-.5))*sr)|0;
        if(m)for(const[f,g,k]of M[m]){const w=TAU*f*(1+.022*(R()-.5))/sr,p=(R()-.5)*.6,q=Math.exp(-k*(1+.12*(R()-.5))/sr),a0=A*g*(.82+.36*R());let e=a0;const rise=sr*.00035;for(let i=0;i+i0<n&&e>.0006;i++){D[i0+i]+=Math.sin(w*i+p)*e*(i<rise?i/rise:1);e*=q}}
        if(gr){const[g,k,lo,hi,at=.0004]=gr,a1=1-Math.exp(-TAU*Math.min(hi,sr*.45)/sr),a2=1-Math.exp(-TAU*lo/sr);let y1=0,y2=0,y3=0,y4=0;const up=at*sr;for(let i=0;i+i0<n;i++){const e=(i<up?i/up:1)*Math.exp(-k*Math.max(0,i-up)/sr);if(e<.0008&&i>up)break;y1+=(R()*2-1-y1)*a1;y3+=(y1-y3)*a1;y2+=(y3-y2)*a2;y4+=(y3-y2-y4)*a2;D[i0+i]+=(y3-y2-y4)*e*g*A*1.9}}}
      let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(D[i]));for(let i=0;i<n;i++)D[i]*=.92/m*Math.min(1,(n-i)/500);return b }) },
  // the pressure washer: an electric pump on the floor, water torn apart at the nozzle, and the drumming where it lands. on: -1 puts it away
  washer(on,car){ const c=this.ctx;if(!c)return;let w=this.wn;if(!w){if(on<=0)return;const G=()=>{const g=c.createGain();g.gain.value=0;return g},F=(t,f,q)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;return b},N=(r)=>{const s=c.createBufferSource();s.buffer=this.noise;s.loop=true;s.playbackRate.value=r;s.start(0,Math.random());return s},O=(t,f)=>{const o=c.createOscillator();o.type=t;o.frequency.value=f;o.start();return o};w=this.wn={src:[],p:G(),h:G(),l:G(),b:G()};const o1=O('sawtooth',98),o2=O('sawtooth',147.4),lp=F('lowpass',520,.8),n1=N(1),n2=N(.83),n3=N(.5);w.src=[o1,o2,n1,n2,n3];w.o=[o1,o2];o1.connect(lp);o2.connect(lp);lp.connect(w.p);const hp=F('highpass',2300,.5),lp2=F('lowpass',9500,.5);n1.connect(hp);hp.connect(lp2);lp2.connect(w.h);const bp=F('bandpass',980,.55);n2.connect(bp);bp.connect(w.l);const bq=F('lowpass',210,.9);n3.connect(bq);bq.connect(w.b);for(const g of[w.p,w.h,w.l,w.b])g.connect(this.out())}
    const t=c.currentTime,S=(g,v,k)=>g.gain.setTargetAtTime(v,t,k),r=.82+.36*Math.random();S(w.p,on>0?.050:0,on>0?.09:.16);for(const[i,o]of w.o.entries())o.frequency.setTargetAtTime((on>0?[98,147.4]:[40,60])[i],t,on>0?.10:.25);S(w.h,on>0?.085*(car?1.1:.9):0,.03);S(w.l,on>0&&car?.20*r:on>0?.045*r:0,.035);S(w.b,on>0&&car?.34*r:0,.04);if(on<0){this.wn=null;setTimeout(()=>{for(const s of w.src)try{s.stop();s.disconnect()}catch(e){}for(const g of[w.p,w.h,w.l,w.b])g.disconnect()},900)} },
  beep(go){this.tone(go?880:440,go?.55:.18,.2,'triangle')},
  click(){this.tone(620,.05,.05,'triangle',420)},
  cash(){[880,1175,1568].forEach((f,i)=>setTimeout(()=>this.tone(f,.16,.08,'triangle'),i*70))},
  wrench(){ if(!this.ctx)return;for(let i=0;i<7;i++)this.hit('ratchet',.16+.02*i,.95+.02*(i&1),i*.052);this.hit('lever',.26,.7,.42);this.hit('thud',.16,1.5,.42) },
};
