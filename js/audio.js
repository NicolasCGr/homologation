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
  drive(o,v,dt,wet,ground){ if(!o)return;const s=o.spec,off=v.off>.5,g=off?(v.ground?.id||'loose'):ground;const shifting=v.shiftT>0,cutT=shifting&&(v.dir??1)>0&&s.tkind!=='auto',bl=o.bl>0?(o.bl-=dt,o.ba):0;
    const surf=g==='ice'||g==='snow'?3:g&&g!=='asphalt'&&g!=='concrete'&&g!=='cobble'?2:wet?1:0,lim=v.thr>.5&&v.rpm>s.redline+50&&!shifting?1:0;
    this.post(o,{rpm:v.rpm,thr:Math.max(bl,cutT?0:shifting?v.thr*.5:v.thr),boost:v.boost||0,u:v.u||0,gear:(v.gear??0)+1,slip:Math.max(v.slip||0,(v.work||0)>.9&&Math.abs(v.u)>9&&!v.S?.16+.15*Math.min(1,((v.work||0)-.9)/.09):0),surf,rough:g==='cobble'?.6:off?.3:0,kerb:v.kerb?1:0,lim,nos:v.nosOn?1:0,brk:v.brk||0}) },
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
  // metal folding: a deep boom, the crunch of panels giving way one after the other, bits raining down on the road
  wreck(v,end){ if(!this.ctx)return;const g=clamp(v/18,.2,1);this.hit('thud',g*.9,.62);this.burst('lowpass',320,.7,.55*g,.24);const n=3+Math.round(g*7);for(let i=0;i<n;i++){const t=.012+Math.pow(Math.random(),1.6)*.30*(.5+g);this.hit(i%3?'sheet':'plastic',g*(.18+.32*Math.random()),.62+Math.random()*.9,t);if(i<5)this.burst('bandpass',700+Math.random()*2200,1.1,.13*g,.05+.06*Math.random(),t)}if(end||v>10)this.hit('glass',.24*g,.9+Math.random()*.2,.03);for(let i=0;i<4+g*8;i++)this.hit(Math.random()<.5?'plastic':'lever',.05+.05*Math.random(),1.2+Math.random()*1.3,.32+Math.random()*.9) },
  // the engine dies: it chugs, misses and stands still
  stall(o){ if(!o||!this.ctx)return;this.post(o,{thr:0,rpm:260});setTimeout(()=>{if(o.live&&o.out)o.out.gain.setTargetAtTime(.0,this.ctx.currentTime,.5)},900);this.burst('highpass',2600,.6,.10,1.8,.5) },
  scrape(){ this.burst('bandpass',1900,1.6,.10,.14);this.hit('plastic',.08,1.3) },
  // every gearbox changes gear in its own way
  // ---- gear changes. Each is a small story in time, told by the parts that really touch ----
  // o: trans (part id), shifter (S_gate...), load 0..1, d: how long the change takes, cross: the lever changes plane
  // the same, straight from a car: g0 and g1 are the gears
  change(s,g0,g1,load=.6,d){ const k=s.cfg||{},H=s.tkind==='manual';this.shift(s.tkind,g1>=g0?1:-1,{trans:k.trans,shifter:k.shifter?'S_'+({stock:'stock',wood:'wood'}[k.shifter]||k.shifter):'S_stock',load,d:d||clamp(s.shift*1.35,.30,.62),cross:H&&(g0>>1)!==(g1>>1)}) },
  shift(kind,up=1,o={}){ if(!this.ctx)return;const k=kind===true||kind===1?'seq':kind||'manual',seat=this.v==='seat',gar=this.v==='garage',near=seat||gar||this.v==='near',L=clamp(o.load??.6,0,1),d=o.d||.42,E=this.main,sh=o.shifter||'S_stock',hand=(near?1:.62),low=seat?1.15:.85;
    if(k==='manual'){ const g=sh==='S_gate'?'gate':/S_(short|pistol|tall|link)/.test(sh)?'steel':'soft';
      this.play('pedal',.20*hand,1,0);this.play('out_'+g,.30*hand,up>0?1:.94,d*.20);if(o.cross)this.play(g==='gate'?'slide_gate':'slide',.050*hand,1,d*.34);this.play('synchro',(.034+.022*L)*hand,up>0?1:1.18,d*.50);this.play('in_'+g,.46*hand,up>0?1:1.05,d*.66);this.play('takeup',(.12+.26*L)*low,1,d*.93);if(up<0)this.blip(.16,.55) }
    else if(k==='seq'){ const zero=o.trans==='z8',air=zero||/^s[78]$/.test(o.trans||'');
      if(zero){this.play('seam',.34*hand,up>0?1:.92,0);this.play('takeup',.10*low*L,1.5,.012)}
      else{ this.play('drum',.22*hand,1,0);this.play(up>0?'dogs':'dogs2',(.34+.16*L)*(near?1:.78),up>0?1:.93,.022);this.play('takeup',(.14+.34*L)*low,1.12,.030);if(!air){this.play('out_steel',.16*hand,1.1,.0);this.play('in_steel',.20*hand,.92,.115)} }
      if(air)this.play('air',(gar?.085:near?.065:.028),up>0?1:1.08,.052);if(up>0&&L>.45)this.burst_(2,zero?.4:1);if(up<0)this.blip(.13,.75) }
    else if(k==='dct'){ this.play('paddle',near?.13:.03,1,0);this.play('hydro',.22*low,up>0?1:1.12,.016);this.play('takeup',(.04+.12*L)*low,1.35,.034);if(up>0&&L>.62)this.burst_(1,1);if(up<0)this.blip(.15,.6) }
    else{ const race=o.trans==='a5';if(race){this.play('hydro',.26*low,.92,0);this.play('takeup',(.20+.36*L)*low,.95,.026);this.play('dogs2',.07*hand,.72,.030);if(up>0&&L>.6)this.burst_(1,.6)}else{this.play('hydro',.20*low,.84,0);this.play('takeup',(.05+.14*L)*low,.82,.05)} } },
  // the engine's own part in it: a short gap in the spark lets fuel burn in the pipes, and on the way down the computer opens the throttle for a moment
  burst_(k){ if(this.main)this.post(this.main,{brap:k}) },
  blip(t,a){ if(this.main){this.main.bl=t;this.main.ba=a} },
  // the high-voltage side of a hybrid wakes up: two heavy relays, and the electronics between them charge with a rising note
  hv(at=0){ if(!this.ctx)return;this.play('relay',.24,1,at);this.tone_(at+.03,420,1650,.42,.018);this.play('relay',.30,.88,at+.46) },
  tone_(at,f1,f2,d,g){const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),a=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+d*.3);a.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(a);a.connect(this.out());o.start(t);o.stop(t+d+.02)},
  play(id,g,rate=1,at=0){ const c=this.ctx;if(!c||g<.004)return;const B=this.gear(id),b=B[this.vr=((this.vr||0)+1)%B.length],s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.playbackRate.value=rate*(.975+Math.random()*.05);a.gain.value=g*(.88+Math.random()*.24);s.connect(a);a.connect(this.out());s.start(c.currentTime+at) },
  // One sound, three slightly different takes. Every line is a contact: [when, how hard, material, grit]
  gear(id){ const G=this.gb||(this.gb={});if(G[id])return G[id];const c=this.ctx,sr=c.sampleRate,
      // what rings: [Hz, loudness, decay per second]. The case is the gearbox and the tunnel it hangs in
      M={case:[[88,.9,27],[171,.6,36],[263,.42,44]],shaft:[[44,1,19],[83,.75,27],[136,.42,36],[232,.2,52]],soft:[[158,.9,44],[334,.7,62],[820,.42,95],[1690,.2,150]],steel:[[196,.75,46],[517,.8,70],[1484,.85,96],[2960,.58,132],[4730,.26,185]],
        gate:[[214,.5,50],[1240,.55,72],[2154,.85,40],[3487,.95,46],[5236,.72,60],[7910,.42,88]],dog:[[118,1,30],[232,.95,40],[487,.95,54],[905,.85,70],[1632,.95,86],[2744,.72,104],[4350,.40,136],[6210,.20,175]],tick:[[1910,.6,185],[3720,.55,235],[6100,.25,300]],pad:[[62,1,40],[121,.45,54]],click:[[3120,.7,250],[5420,.55,330],[8200,.2,400]],oil:[[74,1,36],[143,.55,50],[214,.25,60]],relay:[[186,.8,60],[742,.7,95],[1980,.8,140],[3650,.5,190]]},
      // grit: [loudness, decay, from Hz, to Hz, attack s]
      S={pedal:[[0,1,'pad',[.12,60,90,700,.006]]],out_soft:[[0,.7,'soft',[.22,210,500,3600]]],out_steel:[[0,.7,'steel',[.34,290,1300,8500]],[.0062,.18,'tick']],out_gate:[[0,.62,'gate',[.36,260,1800,12000]],[.0074,.30,'gate']],
        in_soft:[[0,1,'soft',[.26,150,300,3200]],[.0115,.30,'soft'],[.001,.5,'case']],in_steel:[[0,1,'steel',[.42,220,900,9000]],[.0092,.36,'steel',[.16,300,2000,9000]],[.001,.5,'case']],in_gate:[[0,.9,'gate',[.46,200,1500,13000]],[.0105,.52,'gate',[.2,260,2500,13000]],[.024,.16,'gate'],[.001,.42,'case'],[.0005,.5,'steel']],
        slide:[[0,.25,null,[.5,34,900,4200,.022]]],slide_gate:[[0,.4,null,[.6,30,2200,9500,.018]],[.020,.10,'gate'],[.041,.13,'gate']],synchro:[[0,1,null,[.8,30,620,2300,.020]],[.004,.10,'case']],takeup:[[0,1,'shaft',[.06,40,40,320,.004]],[.031,.34,'shaft']],
        drum:[[0,.7,'tick',[.4,300,1800,9000]],[.013,.5,'tick'],[.0135,.35,'case']],dogs:[[0,1,'dog',[.9,165,800,12500]],[.0068,.55,'dog',[.4,210,1500,12000]],[.0152,.24,'dog'],[.0005,.9,'case']],dogs2:[[0,.7,'dog',[.7,175,800,11000]],[.0105,.95,'dog',[.6,180,900,11500]],[.0235,.34,'dog'],[.011,.8,'case']],
        seam:[[0,.8,'steel',[.5,300,1600,12000]],[.0032,.55,'tick'],[.001,.35,'case']],air:[[0,.35,'click'],[.004,.8,null,[.9,26,2300,10500,.012]]],paddle:[[0,.8,'click',[.2,420,2500,12000]],[.041,.5,'click',[.14,420,2500,12000]]],hydro:[[0,1,'oil',[.42,58,130,1250,.010]],[.021,.3,'oil']],relay:[[0,1,'relay',[.5,210,700,8000]],[.0085,.4,'relay'],[.001,.4,'case']]}[id];
    let seed=id.length*7919+id.charCodeAt(0)*131+17;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    return G[id]=[0,1,2].map(v=>{ const n=sr*.42|0,b=c.createBuffer(1,n,sr),D=b.getChannelData(0);for(const[t0,A,m,gr]of S){const i0=(t0*(1+.10*(R()-.5))*sr)|0;
        if(m)for(const[f,g,k]of M[m]){const w=TAU*f*(1+.022*(R()-.5))/sr,p=(R()-.5)*.6,q=Math.exp(-k*(1+.12*(R()-.5))/sr),a0=A*g*(.82+.36*R());let e=a0;const rise=sr*.00035;for(let i=0;i+i0<n&&e>.0006;i++){D[i0+i]+=Math.sin(w*i+p)*e*(i<rise?i/rise:1);e*=q}}
        if(gr){const[g,k,lo,hi,at=.0004]=gr,a1=1-Math.exp(-TAU*Math.min(hi,sr*.45)/sr),a2=1-Math.exp(-TAU*lo/sr);let y1=0,y2=0,y3=0,y4=0;const up=at*sr;for(let i=0;i+i0<n;i++){const e=(i<up?i/up:1)*Math.exp(-k*Math.max(0,i-up)/sr);if(e<.0008&&i>up)break;y1+=(R()*2-1-y1)*a1;y3+=(y1-y3)*a1;y2+=(y3-y2)*a2;y4+=(y3-y2-y4)*a2;D[i0+i]+=(y3-y2-y4)*e*g*A*1.9}}}
      let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(D[i]));for(let i=0;i<n;i++)D[i]*=.92/m*Math.min(1,(n-i)/500);return b }) },
  beep(go){this.tone(go?880:440,go?.55:.18,.2,'triangle')},
  click(){this.tone(620,.05,.05,'triangle',420)},
  cash(){[880,1175,1568].forEach((f,i)=>setTimeout(()=>this.tone(f,.16,.08,'triangle'),i*70))},
  wrench(){ if(!this.ctx)return;for(let i=0;i<7;i++)this.hit('ratchet',.16+.02*i,.95+.02*(i&1),i*.052);this.hit('lever',.26,.7,.42);this.hit('thud',.16,1.5,.42) },
};
