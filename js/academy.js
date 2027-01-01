// Hands-on lessons. Each one runs on an empty practice area with a coach watching what you actually do.
import {newCfg} from './parts.js';
import {PADS,DRIFTS} from './tracks.js';
import {corners} from './coach.js';
const D=180/Math.PI,clamp=(x,a,b)=>x<a?a:x>b?b:x;
const kit={clutch:'twin',cooling:'oil',susp:'coil',brakes:'bbk4',diff:'clutch',wheels:'rally',tires:'gravel',steer:'hydro',weight:'s2',exhaust:'race',intercooler:'front',fuel:'100',ecu:'stand'};
// Team cars: free to use in every drift event and lesson
export const TEAM=[
 {id:'marten',name:'Marten Evo',note:'The fastest car here. Rear-wheel drive with a huge angle, so it needs the most room.',cfg:{...newCfg('marten'),...kit,steer:'angle',engine:'v4c',trans:'s6',induction:'tw',intake:'manifold',internals:'billet',fuel:'meth',cams:'race',intercooler:'race',aeroR:'duck',number:37}},
 {id:'brock',name:'Brock',note:'All-wheel drive. Slides at a smaller, steadier angle and pulls hardest out of a bend.',cfg:{...newCfg('brock'),...kit,engine:'v5b',trans:'s6',induction:'t2e',intake:'manifold',internals:'billet',fuel:'meth',cams:'race',intercooler:'race',aeroR:'wing',aeroF:'lip',number:5}},
 {id:'stoat',name:'Stoat',note:'Light, forgiving all-wheel drive with a howling V6. The easiest one to place.',cfg:{...newCfg('stoat'),...kit,engine:'v6b',trans:'s6',intake:'itb',cams:'race',internals:'billet',fuel:'meth',intercooler:'none',aeroR:'wing',number:16}},
 {id:'merlin',name:'Merlin',note:'Short, rear-wheel drive and revs past 10,000. Swings around faster than anything else.',cfg:{...newCfg('merlin'),...kit,steer:'angle',engine:'v6e',trans:'s6',intake:'itb',cams:'race',internals:'billet',fuel:'meth',intercooler:'none',aeroR:'duck',number:74}},
];
// Pick the right tires for the ground unless the player's own car is used
export const teamCfg=(t,def)=>({...t.cfg,tires:def.surf==='ice'?'stud':def.surf?'gravel':'drift',wheels:def.surf?'rally':'mesh'});
const road={...newCfg('wren'),engine:'v5a',trans:'m5',tires:'uhp',brakes:'pads',susp:'spring',wheels:'cast',color:'#1f6fd1'};
let L0=0;const T_=(r,k)=>TEAM.find(t=>t.id===k);
const base={limit:120,init(){},step(){},score(){return 0}};
const cornerLesson=(judge,o)=>({pad:'corner',cfg:road,limit:170,need:5,...o,init(r){r.L={k:-1,good:0,n:0,cur:null};},
  step(r,dt){ const c=r.car,T=r.T,L=r.L,C=corners(T),j=C.findIndex(k=>T.wrap(c.loc.i-k.i0)*T.ds<k.len);if(j>=0){const k=C[j];if(L.k!==j){L.k=j;L.cur={v0:c.u,safe:r.coach.P.VC[k.ia],off:0,both:0,trail:0,vmin:99,t:0}}const q=L.cur;q.t+=dt;q.off=Math.max(q.off,c.off);q.vmin=Math.min(q.vmin,c.u);if(c.brk>.75&&Math.abs(c.steerN)>.75)q.both+=dt;if(c.brk>.05&&Math.abs(c.steerN)>.2)q.trail+=dt}
    else if(L.k>=0&&L.cur){const res=judge(L.cur);L.n++;if(res[0])L.good++;r.say(res[1],res[0]?'good':'bad');r.dots(L.n,L.good,this.need,res[0]);L.cur=null;L.k=-1;if(L.n>=this.need)r.lessonDone(L.good>=this.need?3:L.good>=this.need-1?2:L.good>=this.need-2?1:0,`${L.good} of ${this.need} corners done right`)} } });
export const LESSONS=[
 {...base,id:'stop',grp:'drive',name:'Stop in the box',cfg:road,pad:'strip',limit:999,
  goal:'Get past 60 mph, then stop with the car inside the painted box.',
  text:['Brakes work best in a straight line with the wheel held still. Press the pedal once, firmly, and keep it pressed. The computer stops the tires from locking.','The bar at the top of the screen fills as your braking point gets close. Press S when it turns red.'],
  keys:['W to go','S to brake'],
  init(r){ const T=r.T;r.L={a:0,best:99,ph:0,box:Math.round(150/T.ds)};r.coach.stop=(r.L.box+.5)*T.ds;r.paintBox(r.L.box,6,8.5);L0=-Math.round(120/T.ds);r.put(L0,0,0);r.say('Hold W and get past 60 mph.') },
  step(r,dt){ const c=r.car,L=r.L,s0=(c.loc.i+c.loc.f)*r.T.ds,s=s0>r.T.L/2?s0-r.T.L:s0,d=s-r.coach.stop;L.t=(L.t||0)+dt;if(L.ph===0&&c.u>26.8){L.ph=1;r.say('Good. Watch the bar at the top. Press S when it turns red.')}else if(L.ph<2&&d>40){L.ph=3;L.w=0;r.say('You drove straight past it. Brake when the bar turns red.','bad');L.a++}
    else if(L.ph>=1&&L.ph<2&&c.u<.25){L.ph=3;L.w=0;L.a++;const m=Math.abs(d);L.best=Math.min(L.best,m);r.say(m<2.2?`Perfect. ${m.toFixed(1)} m from the middle.`:d<0?`${m.toFixed(1)} m short. You can brake a little later.`:`${m.toFixed(1)} m too far. Press S a little sooner.`,m<4.5?'good':'bad');r.dots(L.a,L.a,3,m<4.5)}
    else if(L.ph===0&&L.t>4&&c.u<.2&&s>-90)r.say('Hold W and get past 60 mph.');
    if(L.ph===3){L.w+=dt;r.hold=1;if(L.w>2.4){r.hold=0;if(L.a>=3)return r.lessonDone(L.best<2.2?3:L.best<4.5?2:L.best<9?1:0,`Best stop: ${L.best.toFixed(1)} m from the middle`);L.ph=0;L.t=0;r.put(L0,0,0);r.say('Again. Hold W.')}} } },
 {...cornerLesson(q=>q.off>.4?[0,'You ran off the road. Slow down more before you turn.']:q.both>.95?[0,'Hard braking and full steering for the whole corner. Brake first, then turn.']:q.v0>q.safe*1.42?[0,'Too fast into that one. Finish most of the braking before the corner.']:[1,'Clean. Braked straight, then turned.']),id:'turn',grp:'drive',name:'Brake, then turn',
  goal:'Take five corners without running wide.',
  text:['A tire has one budget of grip. If braking uses all of it, there is nothing left to turn with and the car goes straight on.','So do it in order. Brake in a straight line, let go of the pedal, then turn in, then accelerate as the road opens up.'],keys:['S to brake','A and D to steer','W on the way out']},
 {...cornerLesson(q=>q.off>.4?[0,'Ran wide. Start braking earlier, then ease off as you turn.']:q.trail<.18?[0,'No brake at all while turning. Keep a little pressure on as you steer in.']:q.both>.8?[0,'Too much brake for too long in the corner. Let it go sooner.']:[1,'That was it. The nose dug in and the car turned.']),id:'trail',grp:'drive',name:'Ease off as you turn',
  goal:'Five corners, letting go of the brake while you steer in.',
  text:['Braking pushes weight onto the front tires, and tires with more weight on them grip harder. Keeping a little brake on as you turn in makes the nose bite. This is called trail braking.','On a keyboard: brake hard, start to turn, and let go of S during the first part of the corner. The car softens the pedal for you as you steer.'],keys:['S, then S with A or D, then let go of S']},
 {...base,id:'line',grp:'drive',name:'The racing line',pad:'corner',cfg:road,limit:150,
  goal:'Follow the arrows for one full lap.',
  text:['The fastest way through a corner is the widest arc: start at the outside edge, touch the inside in the middle, and run back out to the edge.','Green arrows mean your speed is fine. Amber means you are at the limit. Red means brake.'],keys:['Stay on the arrows'],
  init(r){r.L={s:0,n:0,w:0};r.say('Follow the arrows. They show the widest arc.')},
  step(r,dt){ const c=r.car,L=r.L;if(c.u>5&&r.lap>=0){const e=Math.abs(c.loc.d-r.T.D[c.loc.i]);L.s+=e*dt;L.n+=dt;L.w+=dt;if(L.w>3.5){L.w=0;r.say(e<1.4?'Right on it.':e<2.8?'Close. Drift a little further to the arrows.':'You have left the line. Look further ahead.',e<2?'good':'bad')}}if(r.lap>=1){const a=L.s/Math.max(1,L.n);r.lessonDone(a<1.35?3:a<2.2?2:a<3.4?1:0,`On average ${a.toFixed(1)} m from the line`)} } },
 {...base,id:'first',grp:'drift',name:'Your first drift',pad:'snake',cfg:T_(0,'marten').cfg,drift:1,guide:1,limit:180,
  goal:'Slide through four bends and stay on the road.',
  text:['Hold W the whole time. Just before a bend, hold the key that points into it, A for left or D for right, and tap Space. The tail swings out and the car slides around the corner.','Then steer by the road, not by the nose of the car. Hold the key toward where the road goes, and let go once the car is moving that way. When the road straightens, tap the other key and the car grips again. The glowing keys at the top show what to press next.'],
  keys:['W all the time','A or D into the bend','tap Space','then the other key to straighten'],
  init(r){r.L={k:-1,n:0,good:0,sl:0,off:0,cr:0,in:0};r.say('Hold W. The glowing keys show what to press.')},
  step(r,dt){ const c=r.car,T=r.T,L=r.L,C=corners(T);if(c.w>.4&&Math.abs(r.ds.ang)>13)L.sl+=dt;if(c.off>L.off){L.off=c.off;L.wide=c.loc.d}const j=C.findIndex(k=>T.wrap(c.loc.i-k.i0)*T.ds<k.len);
    if(j>=0&&L.k!==j&&L.k<0)L.k=j;else if(L.k>=0&&j!==L.k){const k=C[L.k],hit=c.crashes>L.cr,ran=L.off>.45||hit,ok=!ran&&L.sl>.7;L.n++;if(ok)L.good++;r.say(ok?['','That is a drift. Same again at the next bend.','Good. Two more.','One more.','That is how it works.'][Math.min(4,L.good)]:ran?(L.wide*k.dir>0?'You cut across the inside. Let go of the key a little sooner.':'You ran off the outside. Press the key earlier and keep it down.'):'No slide there. Hold A or D just before the bend and tap Space.',ok?'good':'bad');r.dots(L.good,L.good,4,ok);L.k=j;L.sl=0;L.off=0;L.cr=c.crashes;if(L.good>=4)return r.lessonDone(L.n<=5?3:L.n<=8?2:1,`Four slides in ${L.n} bends`)} },
  score(r){return r.L.good>=3?1:0},note:r=>`${r.L.good} of 4 bends` },
 {...base,id:'marks',grp:'drift',name:'What the judges want',pad:'snake',cfg:T_(0,'brock').cfg,drift:1,guide:1,zones:1,limit:240,
  goal:'Average 65 or more over four bends in a row.',
  text:['Every bend is marked out of 100. Angle is worth 35: keep the needle in the green part of the dial. Line is worth 40: slide through the blue zone on the inside, then let the car run out through the orange zone. Speed is worth the last 25.','In an event the corners are worth 60 points. The other 40 are for style: how much of the whole lap you are sideways. Here only the corners count.'],
  keys:['needle in the green','blue zone on the inside','orange zone on the way out'],
  init(r){r.L={n:0,best:0};r.say('Slide through the blue zone, then the orange one.')},
  step(r){ const L=r.L,M=r.ds.marks;if(M.length===L.n)return;L.n=M.length;const m=M[L.n-1],w=[['angle',35],['line',40],['speed',25]].map(([k,v])=>[k,(1-m[k])*v]).sort((a,b)=>b[1]-a[1])[0][0],l4=M.slice(-4),a=l4.reduce((q,x)=>q+x.score,0)/4,s=Math.round(m.score);if(l4.length===4)L.best=Math.max(L.best,a);r.dots(Math.min(4,L.n),l4.filter(x=>x.score>=65).length,4,m.score>=65);
    r.say(!m.slid?'No slide in that one. Hold A or D just before the bend and tap Space.':m.score>=85?`${s}. That is what they want to see.`:w==='angle'?`${s}. Hold the key a little longer to keep the needle in the green.`:w==='speed'?`${s}. Good. Now carry more speed: keep W down.`:m.blue<=m.orange?`${s}. Aim closer to the inside, through the blue zone.`:`${s}. Let the car run out wide, through the orange zone.`,m.score>=65?'good':'');
    if(l4.length===4&&a>=65)r.lessonDone(L.n<=7?3:L.n<=12?2:1,`Four bends at ${Math.round(a)} on average`)},
  score(r){return r.L.best>=60?2:r.L.best>=50?1:0},note:r=>r.L.best?`Best four in a row: ${Math.round(r.L.best)}`:'Not enough bends' },
 {...base,id:'hand',grp:'drift',name:'Handbrake slides',pad:'skid',cfg:T_(0,'stoat').cfg,drift:1,limit:95,
  goal:'Swing the tail out with the handbrake four times.',
  text:['The handbrake only works on the rear wheels. Lock them while turning and the tail lets go and swings around.','Get to about 30 mph, steer, and tap Space. A tap is enough. Keep W down and the slide goes on. To end it, steer the other way for a moment.'],keys:['W to go','A or D, then tap Space'],
  init(r){r.L={n:0,in:0};r.say('Get to 30 mph, steer hard and tap Space.')},
  step(r){ const c=r.car,L=r.L,a=Math.abs(r.ds.ang);if(c.hk>0)L.hb=1;if(c.w>.4&&L.hb&&a>24&&!L.in){L.in=1;L.n++;r.dots(L.n,L.n,4,1);r.say(['','That is a slide. Now straighten up and do it again.','Good. Try it the other way.','One more.','Done.'][L.n]||'','good');if(L.n>=4)return r.lessonDone(r.lt<50?3:r.lt<72?2:1,`Four slides in ${r.lt.toFixed(0)} seconds`)}if(c.w<.1){L.in=0;if(c.hk<=0)L.hb=0} },score(r){return r.L.n>=2?1:0} },
 {...base,id:'donut',grp:'drift',name:'Make a donut',pad:'skid',cfg:T_(0,'merlin').cfg,drift:1,limit:80,
  goal:'Keep one slide going until the car has turned all the way around, twice.',
  text:['With rear-wheel drive, the throttle steers the back of the car. More throttle, more slide.','Start slowly, from about 20 mph. Tap the handbrake to swing the tail, then hold W and keep steering the same way at full lock.'],keys:['Space to start it','Hold W and keep steering'],
  init(r){r.L={a:0,best:0,p:r.car.psi};r.say('At about 20 mph: steer, tap Space, then hold W and the same key.')},
  step(r){ const c=r.car,L=r.L;let d=c.psi-L.p;L.p=c.psi;if(r.ds.on){L.a+=d;L.g=0}else{L.g=(L.g||0)+1/120;if(L.g>.5)L.a=0}const a=Math.abs(L.a)*D;if(a>L.best){if(L.best<360&&a>=360)r.say('One full turn. Keep holding it.','good');if(L.best<180&&a>=180)r.say('Halfway round. Same again.','good');L.best=a}r.meter(a/720,`${Math.min(720,Math.round(a))}°`);if(a>=720)r.lessonDone(3,'Two full turns in one slide') },score(r){const b=r.L.best;return b>=540?2:b>=340?1:0},note:r=>`Best: ${Math.round(r.L.best)}° in one slide` },
 {...base,id:'hold',grp:'drift',name:'Hold the angle',pad:'skid',cfg:T_(0,'brock').cfg,drift:1,limit:80,
  goal:'Stay between 15 and 48 degrees for six seconds.',
  text:['Angle is how far the car points away from where it is going. Steering into the corner opens it up. Steering the other way closes it.','Hold W the whole time. Once the car is sliding, let go of the steering and it holds the angle, then slowly closes. Tap into the turn to open it again, tap the other way to close it.'],keys:['Hold W','Tap A or D to set the angle'],
  init(r){r.L={t:0,best:0};r.say('Slide around the big circle and hold the needle in the green.')},
  step(r,dt){ const L=r.L,a=Math.abs(r.ds.ang);if(r.ds.on&&a>15&&a<48){L.t+=dt;L.g=0}else{L.g=(L.g||0)+dt;if(L.g>.45){if(L.t>2)r.say(a>=48?'Too much angle. Steer the other way for a moment.':'It straightened out. Steer into the turn a little more.','bad');L.t=0}}L.best=Math.max(L.best,L.t);r.meter(L.t/6,`${L.t.toFixed(1)} s`);if(L.t>=6)r.lessonDone(3,'Six seconds held') },score(r){const b=r.L.best;return b>=4.5?2:b>=3?1:0},note:r=>`Best hold: ${r.L.best.toFixed(1)} seconds` },
 {...base,id:'flick',grp:'drift',name:'The flick',pad:'skid',cfg:T_(0,'marten').cfg,drift:1,limit:95,
  goal:'Start three slides by steering the wrong way first. No handbrake.',
  text:['Rally drivers turn away from a corner for a moment, then snap the wheel into it. The weight swings across like a pendulum and throws the tail out.','Go fast enough: at least 30 mph. Steer one way until the car leans, then quickly the other way with W held down.'],keys:['A, then quickly D','or D, then quickly A'],
  init(r){r.L={n:0,in:0};r.say('Above 30 mph: steer one way, then snap to the other.')},
  step(r,dt){ const c=r.car,L=r.L,a=Math.abs(r.ds.ang);if(c.w>.4&&a>20)L.k=(L.k||0)+dt;else if(c.w<.1)L.k=0;if(L.k>0&&!L.in&&(c.how==='flick'||L.k>.7)){L.in=1;if(c.how==='flick'){L.n++;r.dots(L.n,L.n,3,1);r.say(L.n<3?'That is the flick. Straighten up, then again.':'Done.','good');if(L.n>=3)return r.lessonDone(r.lt<55?3:r.lt<75?2:1,`Three flicks in ${r.lt.toFixed(0)} seconds`)}else r.say(c.how==='hand'?'That was the handbrake. Use only the steering this time.':'That one came from the throttle. Swing the other way first.','bad')}if(L.in&&c.w<.1)L.in=0 },score(r){return r.L.n>=2?1:0} },
 {...base,id:'link',grp:'drift',name:'Link them up',pad:'esses',cfg:T_(0,'marten').cfg,drift:1,free:1,limit:150,
  goal:'Swing from one slide straight into the next, four times in a row.',
  text:['In a row of bends there is no need to straighten up in between. As one bend finishes, hold the other key and the car swings across into the next one. You do not need Space for that.','The judges add 5 marks to every corner you slide into straight from the last one. You have about one second before the car settles.'],keys:['Keep W down','Swap A and D as the road turns'],
  init(r){r.L={b:0};r.say('Slide the first bend, then hold the other key and swing into the next.')},
  step(r){ const L=r.L,n=r.ds.links;if(n>L.b){L.b=n;r.say(n>=4?'Four in a row.':`${n} linked.`,'good')}r.dots(n,n,4,1);if(n>=4)r.lessonDone(3,'Four slides linked') },score(r){return r.L.b>=3?2:r.L.b>=2?1:0},note:r=>`Best chain: ${r.L.b} linked` },
 {...base,id:'free',grp:'drift',name:'Sideways all the way',pad:'snake',cfg:T_(0,'merlin').cfg,drift:1,free:1,limit:200,
  goal:'Stay sideways for most of a whole lap, straights included.',
  text:['Here the car slides wherever you ask it to, and it does not slow down for bends. Hold A or D and tap Space to start. The same key tightens the slide, no key lets it run wide.','A slide always curves, so on a straight you swing: hold the other key, the car comes across, and back again before the edge. Brake before a bend, not in it.'],keys:['A or D, then tap Space','the other key to swing across','S before a fast bend'],
  init(r){r.L={p:0,s:0};r.say('Start a slide on the straight, then swing from side to side.')},
  step(r,dt){ const c=r.car,L=r.L,T=r.T,V=c.speed;if(V<3)return;L.t=(L.t||0)+dt;if(L.t<4)return;L.p+=V*dt;if(r.ds.on)L.s+=V*dt;const q=L.p>60?L.s/L.p:0;r.meter(L.p/T.L,`${Math.round(q*100)}% sideways`);if(L.p>=T.L)r.lessonDone(q>=.6?3:q>=.45?2:q>=.3?1:0,`Sideways for ${Math.round(q*100)}% of the lap`);else if((L.w=(L.w||0)+dt)>7){L.w=0;r.say(q>=.6?'That is how it is done.':q>=.4?'Good. Link the slides together.':'More. Swing it on the straights too.',q>=.4?'good':'')} },score:()=>0,note:r=>`Sideways for ${Math.round(r.L.s/Math.max(1,r.L.p)*100)}%, but the lap was not finished` },
];
export const LES=Object.fromEntries(LESSONS.map(l=>[l.id,l]));
export const LPAY=[0,400,800,1200];
export const lessonDef=l=>PADS[l.pad];

// the same words for a phone, where the keys are buttons on the screen
const TT=[[/hold the key that points into it, A for left or D for right,/,'steer into it'],[/Hold the key toward/,'Steer toward'],[/tap the other key and the car grips again/,'steer the other way for a moment and the car grips again'],[/hold the other key/g,'steer the other way'],[/then the other key to straighten/,'then the other way to straighten'],[/Press the key earlier and keep it down/,'Steer earlier and keep turning in'],[/Let go of the key a little sooner/,'Let go of the steering a little sooner'],[/Hold A or D just before the bend/,'Steer in just before the bend'],[/(Hold|Tap) A or D to set/,'Steer to set'],[/^A or D into the bend/,'steer into the bend'],[/^A or D, then/,'Steer, then'],
 [/Get ready: A\b/,'Get ready: left'],[/Get ready: D\b/,'Get ready: right'],[/\bHold A\b/g,'Steer left'],[/\bhold A\b/g,'steer left'],[/\bHold D\b/g,'Steer right'],[/\bhold D\b/g,'steer right'],[/\bKeep A down\b/g,'Keep steering left'],[/\bKeep D down\b/g,'Keep steering right'],[/\bTap A\b/g,'Steer left'],[/\bTap D\b/g,'Steer right'],[/\bLet go of [AD]\b/g,'Let go of the steering'],['A, then quickly D','left, then quickly right'],['D, then quickly A','right, then quickly left'],['Swap A and D','Swap sides'],[/\bA (or|and) D\b/g,'the steering pad'],[/\bSpace\b/g,'Slide'],[/\bW\b/g,'Gas'],[/\bS\b/g,'Brake'],[/The glowing keys( at the top)? show/,'The words at the top show']];
export const forTouch=s=>TT.reduce((t,[a,b])=>t.replace(a,b),s);
