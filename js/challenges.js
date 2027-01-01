// Challenges: one car, one job, three medals. The cars are lent to you, so it is all about the driving.
import {newCfg} from './parts.js';
import {TRACK,PADS} from './tracks.js';
const t=(body,engine,trans,o={})=>({...newCfg(body),engine,trans,wheels:'forged',brakes:'bbk4',susp:'coil',cooling:'oil',clutch:'s3',tires:'t200',diff:'helical',...o}),race={tires:'semi',brakes:'bbk6',susp:'adapt',diff:'clutch',clutch:'twin',aeroF:'split',aeroR:'wing',weight:'s1'};
export const GROUPS=[['lap','Lap times','One lap from a standing start.'],['sprint','Sprints','From one point of the road to another.'],['test','Tests','One skill at a time.'],['clean','Clean driving','No contact, no wheels in the dirt.'],['pass','Overtaking','Start at the back.']];
// v: gold, silver, bronze. Times come from test drivers (tools/test/chal.mjs): gold is a very good lap, bronze an easy one
export const CHALLENGES=[
 {id:'c-harbor',kind:'lap',track:'harbor',name:'First light',pay:2500,cfg:t('pip','v5a','m5',{color:'#c9302a',tires:'uhp',brakes:'pads',susp:'spring',livery:1})},
 {id:'c-willow',kind:'lap',track:'willow',name:'Around the lake',pay:3500,cfg:t('wren','v6a','m6',{color:'#1d4f9e',livery:0})},
 {id:'c-maple',kind:'lap',track:'maple',name:'Two minutes in the maples',pay:5000,cfg:t('tarn','v6a','m6',{tires:'uhp',brakes:'pads',susp:'spring',color:'#e4e5e3',color2:'#a3161b',livery:2})},
 {id:'c-porto',kind:'lap',track:'porto',name:'Up through the old town',pay:7000,cfg:t('kite','v6b','d7',{color:'#d39c0c'})},
 {id:'c-serpent',kind:'lap',track:'serpent',name:'Between the red walls',pay:9000,cfg:t('halyard','v8b','d7',{...race,drive:'awd',color:'#12362a',aeroR:'duck'})},
 {id:'c-halogen',kind:'lap',track:'halogen',name:'Lights on',pay:11000,cfg:t('sabine','v8d','d7',{...race,color:'#8f0f16'})},
 {id:'c-blossom',kind:'lap',track:'blossom',name:'Petals on the road',pay:14000,cfg:t('lancet','v8d','s6',{...race,color:'#ecebe5',color2:'#d2571c',livery:3})},
 {id:'c-aurora',kind:'lap',track:'aurora',name:'Northern lights',pay:17000,cfg:t('tarn','v6c','d7',{...race,drive:'awd',induction:'tt1',intercooler:'front',color:'#3a4046',color2:'#2fd0a0',livery:1})},
 {id:'c-crown',kind:'lap',track:'crown',name:'The perfect lap',pay:22000,cfg:t('strix','v6d','s7',{...race,wheels:'center',tires:'slick',brakes:'cc',susp:'push',induction:'tt1',intercooler:'race',cooling:'endur',aeroF:'race',aeroR:'gt',floor:'diff',color:'#f2f2ee',color2:'#1d4f9e',livery:9})},
 {id:'c-ring',kind:'lap',track:'blackwood',name:'The old ring',pay:30000,cfg:t('vesper','v12a','d7',{...race,color:'#12264a',brakes:'ccb'})},
 {id:'s-alp',kind:'sprint',track:'alp',a:.0,b:.60,name:'Hill climb',pay:8000,cfg:t('stoat','v6b','s6',{tires:'t200',wheels:'mesh',steer:'quick',diff:'clutch',color:'#e4e5e3'}),goal:'Climb from the valley to the top of the pass'},
 {id:'s-frost',kind:'sprint',track:'frost',a:.47,b:1,name:'Downhill in the snow',pay:9000,cfg:t('brock','v5b','s6',{induction:'t2',intercooler:'front',tires:'t200',wheels:'mesh',diff:'clutch',color:'#d39c0c'}),goal:'Get down from the summit to the start line'},
 {id:'s-storm',kind:'sprint',track:'storm',a:0,b:.52,name:'Ahead of the storm',pay:10000,cfg:t('kite','v8b','d7',{...race,tires:'wet',drive:'awd',color:'#6d97b3'}),goal:'Reach the headland',note:'It is pouring. Squeeze the throttle gently.'},
 {id:'s-ember',kind:'sprint',track:'ember',a:.5,b:1,name:'Along the rim',pay:12000,cfg:t('merlin','v6c','s6',{...race,wheels:'mesh',steer:'quick',aeroR:'duck',color:'#bf4a12'}),goal:'Drive the second half of the volcano road'},
 {id:'s-ring',kind:'sprint',track:'blackwood',a:0,b:.333,name:'Sector one',pay:15000,cfg:t('marten','v4c','s6',{...race,induction:'tw',intercooler:'race',internals:'forged',fuel:'100',wheels:'mesh',steer:'quick',aeroR:'duck',color:'#a4a9ae'}),goal:'Reach the first timing arch'},
 {id:'t-zero',kind:'zero',group:'test',pad:'strip',name:'Zero, one hundred, zero',pay:4000,cfg:t('rook','v8f','m6',{...race,tires:'semi',color:'#0f1114',color2:'#b9a06a',livery:1}),aid:{tcs:0,abs:0,esc:0},unit:'s',goal:'Go from 0 to 100 mph and back to 0',note:'Traction control and ABS are off. Lift for a moment when the tires spin.'},
 {id:'t-quarter',kind:'quarter',group:'test',pad:'strip',name:'A quarter of a mile',pay:5000,cfg:t('leviathan','v10b','a8',{...race,tires:'semi',color:'#44101c'}),aid:{auto:0},unit:'s',goal:'Cover a quarter of a mile from a standing start',note:'You shift the gears yourself. E is up, Q is down. Shift just before the red.'},
 {id:'t-cones',kind:'cones',group:'test',pad:'strip',name:'Slalom',pay:6000,cfg:t('wren','v6a','m6',{tires:'semi',steer:'quick',color:'#1d8a5a'}),unit:'s',goal:'Weave between thirteen cones',note:'Pass each cone on the side its arrow points to. A cone you hit or miss costs two seconds.'},
 {id:'t-trap',kind:'trap',group:'test',track:'salina',name:'Speed trap',pay:12000,cfg:t('obsidian','v16a','d8',{...race,tires:'slick',induction:'na',wheels:'center',brakes:'ccb',aeroF:'lip',aeroR:'none',nitrous:'n250',internals:'forged',color:'#e4e5e3'}),unit:'mph',goal:'Pass the speed trap',note:'One corner, then a long straight. There is one bottle of nitrous on board. N opens it.'},
 {id:'k-amber',kind:'clean',group:'clean',track:'amber',laps:2,lim:245,name:'Not a scratch',pay:8000,cfg:t('sabine','v8b','d7',{color:'#7d2438'}),goal:'Drive two laps',note:'Touching anything or dropping a wheel in the dirt is a mistake. You have 4:05.'},
 {id:'k-kaloa',kind:'clean',group:'clean',track:'monsoon',laps:1,lim:155,name:'Steady in the rain',pay:12000,cfg:t('halyard','v8b','d7',{...race,tires:'wet',drive:'vector',aeroR:'duck',color:'#b9bec4'}),goal:'Drive one lap of the jungle road',note:'Touching anything or dropping a wheel in the dirt is a mistake. You have 2:35.'},
 {id:'p-clover',kind:'pass',group:'pass',track:'clover',laps:2,lv:1,late:3,name:'Late start',pay:8000,cfg:t('wren','v6b','m6',{color:'#f2c230'}),goal:'Start three seconds after everyone else',note:'Two laps.'},
 {id:'p-neon',kind:'pass',group:'pass',track:'neon',laps:2,lv:1,late:2,name:'Rush hour',pay:14000,cfg:t('kite','v8b','d7',{...race,color:'#8a2be2'}),goal:'Start last between the walls',note:'Two laps.'},
 {id:'p-bowl',kind:'pass',group:'pass',track:'bowl',laps:3,lv:0,late:5,name:'Slingshot',pay:18000,cfg:t('lancet','v10a','d7',{...race,floor:'flat',color:'#bf4a12'}),goal:'Start five seconds after everyone else on the banking',note:'Three laps. Tuck in behind the others and the draft pulls you along.'},
];
const TIMES={"c-harbor":[51.5,54.0,57.0],"c-willow":[72.0,76.0,81.0],"c-maple":[120.0,126.5,135.5],"c-porto":[91.0,95.5,102.5],"c-serpent":[94.5,99.5,107.0],"c-halogen":[61.0,63.5,68.0],"c-blossom":[111.0,117.5,126.5],"c-aurora":[119.5,126.5,136.5],"c-crown":[120.5,126.5,135.0],"c-ring":[248.0,261.0,280.5],"s-alp":[91.0,96.0,103.0],"s-frost":[63.0,66.5,71.0],"s-storm":[61.0,64.5,69.5],"s-ember":[63.5,66.5,70.5],"s-ring":[81.0,85.0,91.5],"t-zero":[11.9,12.8,14.5],"t-quarter":[12.1,12.5,13.2],"t-cones":[20.5,23.5,29],"t-trap":[212,208,198]};
for(const c of CHALLENGES){ c.group=c.group||c.kind;c.v=TIMES[c.id]||c.v||(c.kind==='pass'?[1,2,3]:c.kind==='clean'?[0,1,3]:c.kind==='trap'?[200,185,165]:[60,66,75]);c.unit=c.unit||(c.kind==='pass'?'place':c.kind==='clean'?'miss':'s');c.laps=c.laps||1 }
export const CHAL=Object.fromEntries(CHALLENGES.map(c=>[c.id,c]));
export const chDef=c=>c.pad?{...PADS[c.pad],name:c.name,place:'Academy straight'}:TRACK[c.track];
const mm=(t,d=2)=>`${Math.floor(t/60)}:${(t%60).toFixed(d).padStart(d?3+d:2,'0')}`,nth=v=>v+(['th','st','nd','rd'][v]||'th');
export const showV=(c,v,metric)=>v===undefined||v===null||!isFinite(v)?'--':c.unit==='mph'?metric?`${Math.round(v*1.60934)} km/h`:`${Math.round(v)} mph`:c.unit==='place'?nth(v):c.unit==='miss'?v>50?'Out of time':v+(v===1?' mistake':' mistakes'):v<60?v.toFixed(2)+' s':mm(v);
/** a target, without zeros nobody needs */
export const showT=(c,v,metric)=>c.unit!=='s'?showV(c,v,metric):v<60?+v.toFixed(1)+' s':mm(v,Math.abs(v-Math.round(v))<.01?0:1);
/** what the medal asks for, in words */
export function ask(c,m,metric){ const v=c.v[3-m];return c.unit==='mph'?`at ${showT(c,v,metric)} or more`:c.unit==='place'?'and '+(v===1?'win':`finish ${nth(v)} or better`):c.unit==='miss'?v?`with no more than ${showT(c,v)}`:'without a single mistake':`in under ${showT(c,v)}` }
export const goalOf=(c,metric,m=3)=>`${c.goal||'Drive one lap of '+TRACK[c.track].name} ${ask(c,m,metric)}.`;
/** 3 gold, 2 silver, 1 bronze, 0 nothing */
export const medalOf=(c,v)=>v===undefined||v===null||!isFinite(v)?0:c.unit==='mph'?(v>=c.v[0]?3:v>=c.v[1]?2:v>=c.v[2]?1:0):(v<=c.v[0]?3:v<=c.v[1]?2:v<=c.v[2]?1:0);
export const PAY=[0,.35,.65,1];
