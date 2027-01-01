// World Records: ten roads nobody else has. Every road comes with one car, built for it, the same for everybody. All that counts is the clock.
import {newCfg} from './parts.js';
import {TRACK} from './tracks.js';
const t=(body,engine,trans,o={})=>({...newCfg(body),engine,trans,wheels:'forged',brakes:'bbk6',susp:'adapt',cooling:'endur',clutch:'twin',tires:'semi',diff:'clutch',steer:'quick',ecu:'stand',...o});
const rally={tires:'gravel',wheels:'rally',susp:'coil',drive:'awd',weight:'s1',aeroF:'split',aeroR:'duck'};
// a round ramp: corners of the square around it, a quarter turn each
const ramp=(cx,cz,R,a0,n,y0,y1,s=1)=>Array.from({length:n},(_,k)=>{const a=(a0+s*90*k)*Math.PI/180;return[cx+Math.cos(a)*R*Math.SQRT2,cz+Math.sin(a)*R*Math.SQRT2,R,y0+(y1-y0)*k/(n-1)]});
/* pts: corner x, z, radius, height. zones: from, to (share of the way), what the road is made of. jumps: where, height, ramp, drop. decks: bridges. bores: tunnels.
   open: 1 is a stage from A to B, and out is the room behind the finish line. min: seconds nobody can beat, anything faster is not a real time */
export const RECORDS=[
 {id:'whiteout',min:121,name:'Whiteout Descent',place:'Glacier to valley',theme:'descent',open:1,out:210,w:9.5,run:3.6,bank:2,steep:1,laps:1,
  tip:'Snow and ice at the top, gravel in the woods, dry tarmac in the village. The grip gets better all the way down, and so does the speed.',
  base:'snow',zones:[[.17,.27,'ice'],[.43,.73,'gravel'],[.73,1,'tarmac']],jumps:[[.541,1.6,24,18],[.652,1.3,22,16]],
  pts:[[0,0,20,402],[0,270,120,398],[-140,430,80,386],[-50,620,60,366],[190,700,24,340],[-170,800,24,310],[160,910,24,279],[-120,1020,32,250],[70,1190,90,216],[-90,1400,110,178],[120,1600,80,140],[50,1800,60,110],[-170,1890,50,85],[-230,2100,70,60],[-90,2230,30,42],[60,2170,26,32],[140,2350,45,17],[130,2680,160,6],[130,3080,20,2]],
  cfg:t('marten','v4c','s6',{...rally,induction:'tw',intercooler:'race',internals:'forged',fuel:'100',color:'#a4a9ae',color2:'#d8321f',livery:3,number:7})},
 {id:'cloudline',min:95,name:'Cloudline Hill Climb',place:'Up through the clouds',theme:'cloudline',open:1,out:190,w:10,run:3,bank:3,steep:1,laps:1,
  tip:'Twenty bends, 480 meters of height and hardly any guard rails. The middle of the climb is gravel.',
  zones:[[.55,.74,'gravel']],
  pts:[[0,0,20,0],[0,320,140,10],[180,480,80,28],[120,720,70,50],[-120,810,45,78],[-270,640,36,100],[-430,760,60,126],[-380,1000,32,152],[-640,1020,18,180],[-400,1110,18,204],[-650,1200,20,230],[-360,1290,60,262],[-180,1440,70,290],[-260,1660,60,318],[-60,1800,50,346],[140,1700,40,372],[300,1840,55,396],[240,2080,70,422],[400,2250,60,446],[420,2500,220,468],[400,2900,20,476]],
  cfg:t('strix','v6d','s7',{tires:'slick',wheels:'center',brakes:'cc',susp:'push',drive:'awd',induction:'tt2',intercooler:'race',cooling:'endur',internals:'forged',aeroF:'race',aeroR:'gt',floor:'diff',weight:'s2',color:'#f2f2ee',color2:'#d8321f',livery:9,number:31})},
 {id:'dunes',min:109,name:'Sirocco Dunes',place:'Across the sand sea',theme:'dunes',w:12,run:7,bank:3,laps:1,
  tip:'Sand holds the wheels back, so never lift for long. Straighten the car before every crest, because nothing steers in the air.',
  base:'sand',zones:[[0,.10,'dirt'],[.94,1,'dirt'],[.50,.58,'gravel']],jumps:[[.199,2.4,28,18],[.259,2.6,28,18],[.425,2.4,28,18],[.580,2.6,28,18],[.694,2.2,28,18],[.754,2.6,28,18],[.874,1.9,28,20]],
  pts:[[-280,-60,70,0],[280,-60,80,0],[460,60,60,6],[380,250,45,16],[570,380,50,24],[490,610,60,14],[280,520,50,22],[180,700,55,28],[-20,620,60,12],[-60,420,45,18],[-250,380,40,26],[-260,610,55,14],[-480,650,60,22],[-570,430,60,10],[-420,260,45,18],[-550,70,60,6]],
  cfg:t('brock','v5b','s6',{...rally,induction:'t2',intercooler:'front',internals:'forged',weight:'s2',color:'#d39c0c',color2:'#17181b',livery:2,number:44})},
 {id:'blueice',min:82,name:'Blue Ice Cavern',place:'Under the glacier',theme:'glacier',over:1,w:10.5,run:3,bank:2,laps:1,
  tip:'Studded tires bite the ice, but only if you are patient. Turn in early and let the car come round before you press the gas.',
  base:'ice',zones:[[.30,.44,'snow'],[.80,.93,'snow']],bores:[[.45,.50],[.545,.705]],
  pts:[[-330,0,60,0],[180,0,60,0],[270,90,45,3],[200,220,40,10],[310,340,40,17],[170,440,35,24],[20,360,30,26],[-60,490,40,22],[-230,430,45,14],[-210,260,30,5],[-40,190,45,-4],[30,60,70,-10],[40,-150,50,-11],[-120,-230,45,-8],[-310,-170,50,-3],[-430,-70,45,0]],
  cfg:t('tarn','v6c','s6',{tires:'stud',wheels:'rally',susp:'coil',drive:'awd',induction:'tt1',intercooler:'front',aeroF:'split',aeroR:'duck',weight:'s1',color:'#1d4f9e',color2:'#f2c230',livery:1,number:12})},
 {id:'delta',min:103,name:'Mangrove Delta',place:'Mud, planks and tide',theme:'delta',w:9,run:4,bank:2,laps:1,
  tip:'The fords pull hard at the front wheels: brake before the water, not in it. The plank bridges are slippery when you cross them on the gas.',
  base:'mud',zones:[[0,.13,'dirt'],[.205,.235,'water'],[.30,.345,'wood'],[.40,.53,'gravel'],[.535,.565,'water'],[.63,.69,'wood'],[.77,.90,'dirt'],[.90,.93,'water']],decks:[[.30,.345,5],[.63,.69,5]],
  pts:[[-250,0,60,1.5],[210,0,60,1.5],[350,100,45,1.5],[250,230,30,3],[390,330,35,3.5],[420,530,50,1.5],[260,570,40,1.5],[170,400,35,2],[40,340,35,4],[-20,520,45,4],[60,670,40,2],[-150,710,50,1.5],[-270,550,40,3],[-160,390,35,1.5],[-200,220,35,2],[-370,270,45,2],[-420,100,50,1.5]],
  cfg:t('stoat','v6b','s6',{...rally,color:'#1d8a5a',color2:'#ecebe5',livery:3,number:58})},
 {id:'spiral',min:123,name:'Skyline Spiral',place:'The elevated expressway',theme:'skyway',over:1,w:13,run:1.4,bank:5,laps:2,
  tip:'Flat out between the towers, then once and a quarter round the ramp. Everything here is on stilts, so there is no grass to save you.',
  base:'tarmac',zones:[[.235,.345,'concrete']],decks:[[0,1,0]],
  pts:[[-780,0,90,8],[460,0,110,8],...ramp(396,330,64,45,5,9,19),[120,430,160,24],[-60,360,120,25],[-170,300,80,25],[-150,-230,80,22],[-330,-250,120,19],[-470,-380,90,15],[-680,-330,110,12],[-880,-200,90,9]],
  cfg:t('obsidian','v16a','d8',{tires:'slick',wheels:'center',brakes:'cc',susp:'push',drive:'vector',induction:'qt',intercooler:'race',cooling:'hyper',internals:'forged',aeroF:'race',aeroR:'gt',floor:'diff',color:'#14161a',color2:'#e0452a',livery:1,number:88})},
 {id:'pit',min:139,name:'Copperhead Pit',place:'Down the mine and out again',theme:'pit',over:1,steep:1,w:13,run:3.4,bank:4,laps:1,
  tip:'Three rounds down into the mine on loose gravel, then up and out through the hill. The ramps are steep: start braking earlier than you think.',
  base:'gravel',zones:[[.62,.80,'concrete']],jumps:[[.165,1.2,24,18],[.335,1.2,24,18],[.455,1.3,24,18]],bores:[[.6302,.775]],
  pts:[[-450,-230,60,0],[330,-230,90,-2],[330,230,90,-10],[-330,230,90,-20],[-330,-150,70,-31],[250,-150,70,-43],[250,150,70,-54],[-240,150,60,-64],[-240,-60,50,-71],[60,-70,36,-76],[40,60,30,-78],[420,40,90,-60],[590,-60,60,-42],[570,-290,60,-20],[380,-400,80,-6],[-300,-390,80,0],[-560,-340,60,0]],
  cfg:t('merlin','v6c','s6',{...rally,induction:'t1',intercooler:'front',color:'#bf4a12',color2:'#17181b',livery:2,number:23})},
 {id:'ebb',min:86,name:'Ebb Tide',place:'The abbey in the bay',theme:'tide',w:10,run:5,bank:2,laps:1,
  tip:'Wet sand on the way out and back, old cobbles on the causeway and round the abbey. The channels are deeper than they look.',
  base:'sand',zones:[[0,.16,'sand'],[.16,.66,'cobble'],[.735,.75,'water'],[.845,.865,'water']],
  pts:[[-440,-40,60,1.2],[290,-40,90,1.2],[430,110,70,1.5],[430,690,60,2.5],[560,730,50,8],[650,870,50,16],[580,1010,45,24],[430,1040,40,31],[320,940,30,35],[250,820,35,20],[160,690,45,6],[120,470,110,1.1],[-30,300,90,1],[-170,390,70,1],[-340,230,80,1.1],[-500,80,60,1.2]],
  cfg:t('vesper','v8d','d7',{tires:'t200',wheels:'mesh',drive:'awd',color:'#12362a',color2:'#d8c48a',livery:1,number:3})},
 {id:'jade',min:125,name:'Jade Terraces',place:'Between the rice fields',theme:'terraces',w:7.2,run:2.4,bank:2,laps:2,
  tip:'The lanes are hardly wider than two cars. Keep it in second and third, and use the whole width before every hairpin.',
  base:'concrete',zones:[[.40,.52,'dirt'],[.52,.53,'concrete'],[.80,.90,'cobble']],
  pts:[[-170,0,40,6],[170,0,40,8],[260,90,26,14],[170,175,18,20],[290,255,20,27],[200,345,24,34],[85,290,18,39],[10,395,22,46],[-100,340,26,50],[-60,230,18,44],[-190,255,22,37],[-240,150,18,28],[-120,105,16,20],[-280,55,20,12]],
  cfg:t('pip','v5b','s6',{tires:'semi',brakes:'bbk4',susp:'coil',induction:'t1',intercooler:'front',diff:'helical',aeroF:'split',aeroR:'duck',weight:'s1',color:'#c9302a',color2:'#f4f1ea',livery:3,number:16})},
 {id:'spillway',min:98,name:'The Spillway',place:'A river without water',theme:'spillway',w:15,run:3.6,bank:9,laps:1,
  tip:'A concrete river bed with leaning walls. The dark strips are wet, and the steps throw the car into the air if you take them flat out.',
  base:'concrete',zones:[[.155,.185,'water'],[.455,.485,'water'],[.60,.70,'dirt'],[.845,.865,'water']],jumps:[[.3305,1.3,24,18],[.5315,1.5,26,20],[.702,1.4,28,22],[.775,1.2,36,28]],
  pts:[[-480,0,90,5],[380,0,90,4],[530,130,80,3],[420,270,60,2],[170,220,120,1],[-60,330,110,0],[-300,240,80,0],[-430,390,50,1],[-260,530,60,1],[50,460,120,2],[300,560,110,2],[560,490,70,3],[720,280,100,4],[700,-90,90,6],[540,-220,90,6],[120,-150,140,7],[-280,-250,110,7],[-600,-130,80,6]],
  cfg:t('rook','v8f','m6',{tires:'semi',brakes:'bbk8',aeroF:'split',aeroR:'wing',weight:'s1',color:'#0f1114',color2:'#d98a1c',livery:1,number:66})},
];
RECORDS.forEach((r,i)=>{r.n=41+i;r.sd=21+i;r.k=i+1;r.free=1;r.cars=0;r.rec=1;r.purse=0;TRACK[r.id]=r});
export const REC=Object.fromEntries(RECORDS.map(r=>[r.id,r]));
