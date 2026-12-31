// From a build to its sound: which cylinder fires when, how long the pipes are, what the muffler lets through,
// how fast the turbo spins, how many teeth the gears have. voice.js turns these numbers into sound.
const PSI=14.7;
// position along the bank, in the order in which a bank fires (common real firing orders)
const ROW={1:[0],2:[0,1],3:[0,2,1],4:[0,2,3,1],5:[0,1,3,4,2],6:[0,4,2,5,1,3],7:[0,2,4,6,5,3,1],8:[0,5,1,4,7,2,6,3]};
// crank angle, bank and place of every cylinder
export function cylinders(E){
  const n=E.cyl,L=[];
  if(n===3)[[0,0,0],[270,1,0],[480,0,1]].forEach(q=>L.push(q));                 // two on one side, one on the other
  else if(n===4&&E.crank==='flat')[[0,0,0],[180,0,1],[450,1,0],[630,1,1]].forEach(q=>L.push(q));  // 90° V4: 180, 270, 180, 90
  else if(n===4)[[0,0,0],[210,1,0],[360,0,1],[570,1,1]].forEach(q=>L.push(q));
  else if(n===5)[0,1,2,3,4].forEach(i=>L.push([i*144+(i%2?5:-3),0,ROW[5][i]])); // one head, long and short runners
  else if(n===8&&E.crank==='cross')[0,1,0,1,1,0,1,0].forEach((b,i)=>L.push([i*90,b,0])); // each side: 180, 270, 180, 90. That is the burble
  else{const m=n/2,P=720/m,off=E.crank==='even'||E.crank==='flat'||!E.bank?P/2:E.bank%P;for(let i=0;i<m;i++){L.push([i*P,0,ROW[m][i]]);L.push([i*P+off,1,ROW[m][i]])}}
  L.sort((a,b)=>a[0]-b[0]);if(n===8&&E.crank==='cross'){const k=[0,0],r=[0,3,2,1];for(const q of L)q[2]=r[k[q[1]]++]}
  return L.map(q=>({a:(q[0]+720)%720,b:q[1],p:q[2]}));
}
const CAM={stock:[134,372,346,582,.06,0],street:[128,378,340,590,.09,0],vvt:[132,374,344,586,.05,0],race:[114,402,318,612,.24,.10],pneu:[112,404,316,614,.16,.04]};
//          wall  muffler second box  boxg ret  steep jet loud valve
const EXH={stock:{fw:4200,fr:460,fm:860,two:1,box:118,boxg:.10,ret:.30,steep:.24,jet:.30,loud:.62,valve:0,ac:1.7},
  cat:{fw:5600,fr:560,fm:1500,two:1,box:104,boxg:.12,ret:.42,steep:.34,jet:.45,loud:.80,valve:.6,ac:1.8},
  head:{fw:8000,fr:900,fm:2900,two:0,box:0,boxg:0,ret:.55,steep:.42,jet:.62,loud:.95,valve:.4,ac:2.3},
  race:{fw:13000,fr:1400,fm:12000,two:0,box:0,boxg:0,ret:.72,steep:.48,jet:.85,loud:1.18,valve:0,ac:2.5},
  ti:{fw:15000,fr:1700,fm:11000,two:0,box:0,boxg:0,ret:.68,steep:.50,jet:.80,loud:1.12,valve:0,ac:2.5}};
const INT={stock:{lr:.42,fa:560,airbox:150,dry:.30,boxi:.8,loud:.34},cai:{lr:.42,fa:1300,airbox:210,dry:.55,boxi:.6,loud:.66},ram:{lr:.38,fa:1700,airbox:185,dry:.65,boxi:.7,loud:.82},
  manifold:{lr:.21,fa:1900,airbox:260,dry:.75,boxi:.45,loud:.86},itb:{lr:.16,fa:6500,airbox:420,dry:1,boxi:.25,loud:1.45}};
//  wheel speed at full song in turns a second, from a tip speed of about 480 m/s
const TUR={t1:{f:3100,n:1},t2:{f:2250,n:1},t2e:{f:2300,n:1,quick:1},t3:{f:1560,n:1,flutter:1},t4:{f:1180,n:1,flutter:1},tt2e:{f:2300,n:2,quick:1},tt1:{f:3150,n:2},tt2:{f:2280,n:2},tt3:{f:1580,n:2,flutter:1},qt:{f:2260,n:4,flutter:1},tw:{f:2150,n:1,flutter:1}};
const BLO={s1:{kind:'cent',ratio:9.4,lobes:1,g:.85,h:[.55,.18,.10,0]},s2:{kind:'pd',ratio:2.05,lobes:8,g:1,h:[.62,.30,.16,.16]},s3:{kind:'pd',ratio:2.45,lobes:4,g:1.15,h:[.80,.52,.30,.10]},s4:{kind:'pd',ratio:1.95,lobes:4,g:1.45,h:[.85,.60,.38,.14]},tw:{kind:'pd',ratio:2.6,lobes:6,g:.8,h:[.6,.3,.15,.12]}};
//         squeal, pitch: hard road tires sing high and early, slicks growl
const TIRE={eco:[1.15,1.16],as:[1.1,1.08],uhp:[1,1],t200:[.8,.90],semi:[.62,.82],slick:[.42,.70],quali:[.36,.66],drift:[1.1,.94],gravel:[.7,.86],stud:[.6,1.1],wet:[.8,.95]};
//          rush at speed, squeal when nearly stopped, pitch
const BRK={stock:[.25,0,2100],pads:[.45,.35,2300],bbk4:[.4,.15,2500],bbk6:[.6,.7,2700],bbk8:[.65,.6,2850],ccb:[.55,.1,3100],cc:[1,.45,3400]};
const GEAR={m5:{z:27,zf:15,g:.12,gf:.05},m6:{z:26,zf:14,g:.10,gf:.04},a8:{z:41,zf:15,g:.05,gf:.03},d7:{z:31,zf:14,g:.12,gf:.05},d8:{z:33,zf:14,g:.12,gf:.05},s6:{z:19,zf:13,g:1,gf:.55},s7:{z:21,zf:13,g:1.1,gf:.6},s8:{z:20,zf:13,g:1.05,gf:.55},z8:{z:24,zf:14,g:.85,gf:.45},a5:{z:36,zf:12,g:.42,gf:.16},d9:{z:35,zf:14,g:.14,gf:.06}};
export function voiceCfg(s,lite){
  const E=s.E,cf=s.cfg;if(!E)return null;const X=EXH[cf.exhaust]||EXH.stock,I=INT[cf.intake]||INT.stock,k=CAM[cf.cams]||CAM.stock,n=E.cyl,ohv=E.head==='OHV',four=/DOHC/.test(E.head),race=cf.exhaust==='race'||cf.exhaust==='ti',MR=s.B.layout==='MR';
  const C=cylinders(E),banks=n<=3||n===5?1:2,bore=E.bore/1000,ti=cf.induction,T=TUR[ti],S=BLO[ti];
  // pipes: a cast manifold gives every cylinder its own length, headers give all the same, tuned to the rev range
  const eq=race||cf.exhaust==='head',tuned=Math.min(.86,Math.max(.40,(850*245/(s.redline*.88)-3)*.0254)),hot=T?.62:1;
  const cyl=C.map((q,i)=>({a:q.a,b:banks===1?0:q.b,g:1+(race?.055:.075)*Math.sin(i*2.4+n*1.7+E.bore),l:eq?tuned*hot*(race?.985+.03*Math.abs(Math.sin(i*1.9+n)):.96+.03*q.p):(.20+.085*q.p)*(T?.8:1)*(n===5&&q.p%2?1.5:1)}));
  // two sides meet in a crossover: an X joins their pulses into one even note, a cross-plane V8 keeps them apart
  const cross=n<=5?.5:n===6?.5:n===8&&E.crank==='cross'?(cf.exhaust==='stock'?.30:cf.exhaust==='cat'?.22:race?.05:.14):race?.42:.36;
  const g=GEAR[cf.trans]||null,iron=/iron/.test(E.block);
  return {lite:lite?1:0,seed:1000+n*97+Math.round(E.bore*10),cyl,banks,vd:s.liters/1000/n,cr:E.cr,bore,ve:ohv?.165:four?.235:.19,vi:ohv?.235:four?.33:.26,evo:k[0],evc:k[1],ivo:k[2],ivc:k[3],lope:k[4]+(ohv?.05:0),miss:k[5],kb:T||S?4.3:4.7,
    kind:s.kind,full:s.kind==='na'?1:1+Math.max(.2,s.maxPsi||0)/PSI,idle:s.idle,redline:s.redline,
    dp:bore*(race?.50:.44),ac:X.ac,lm:(MR?1.15:s.B.layout==='FF'?2.7:2.9)*(race?.9:1),lm2:n===8&&E.crank==='cross'?.22:.11,cross,fw:X.fw,fr:X.fr*(T?.8:1),fm:X.fm*(MR?1.15:1),two:X.two,box:X.box,boxg:X.boxg,ret:X.ret*(n>9?.78:1),steep:X.steep,jet:X.jet,loud:X.loud,valve:X.valve,
    ft:T?(T.n>1?3400:2700)*(race?1.5:1):0,pops:race?(cf.ecu==='stand'?.42:.26):cf.exhaust==='head'?.10:cf.exhaust==='cat'&&cf.ecu!=='stock'?.05:0,
    lr:I.lr,fa:I.fa,airbox:I.airbox,dry:I.dry,boxi:I.boxi,iloud:I.loud*(T?.45:S?.7:1),
    tick:ohv?[1750,3350]:[2900+ (iron?0:350),5400],block:(iron?820:1150)*(n>8?.85:1),mech:(ohv?1.25:1)*(cf.cams==='race'?1.5:cf.cams==='pneu'?1.2:1),
    turbo:T?{...T,tau:Math.max(.08,s.tau||.3),pass:.62,recirc:!T.flutter&&(cf.intake==='stock'||cf.exhaust==='stock'),flutter:T.flutter||0,g:cf.intake==='stock'?.55:1}:null,
    sc:S||null,gear:g,fd:s.fd||3.7,wr:s.r||.33,tire:TIRE[cf.tires]||TIRE.uhp,brake:BRK[cf.brakes]||BRK.stock,iso:{s1:.85,s2:.6,s3:.35}[cf.weight]||1,mid:MR?1:0,drv:s.tkind,mot:E.em?{g:Math.min(1.15,.55+E.em.kw/320),a:E.em.kw>200?[{w:1,r:8.4,g:1,o:[[4,.16,.8],[24,1,1],[48,.34,.9],[17.2,.22,1]]},{w:0,r:1.9,g:.45,o:[[24,.8,.6],[48,.3,.5]]}]:[{w:0,r:1.42,g:1,o:[[4,.16,1],[24,1,1.1],[48,.34,1],[13.4,.28,1]]},{w:1,r:7.1,g:.40,o:[[24,.8,1]]}]}:null,eturbo:/^t?t2e$/.test(cf.induction)?1:0,cam:/gear/.test(E.head)||E.gt?{z:29,g:1}:cf.cams==='pneu'?{z:33,g:.5}:null};
}
// loudness is measured once per build on the main thread, so the audio thread never has to stop for it
const LV=new Map();
export function levels(c,Voice){const k=JSON.stringify({...c,seed:0});let l=LV.get(k);if(!l){const v=new Voice({...c,ge:0},48000);l=[v.ge,v.gi];if(LV.size>80)LV.clear();LV.set(k,l)}c.ge=l[0];c.gi=l[1];return c}
