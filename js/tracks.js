// Track layouts. pts are corner points [x, z, radius, height]: the road is a chain of straights
// joined by arcs of the given radius (meters), so every corner's tightness is explicit.
// The first straight holds the start line. pace: how much of the ideal lap the quickest rival reaches (Normal).
// A fifth number in a point is that corner's own banking in degrees. ser: the championship it belongs to. sd: seed for its scenery.
export const TRACKS=[
{id:'harbor',wob:4,n:1,sd:1,ser:1,name:'Gull Harbor',place:'Seaside service road',theme:'coast',laps:2,w:15,run:7,bank:5,purse:9000,cars:5,pace:0.885,
 tip:'Wide and gentle. Learn to brake in a straight line, then turn.',
 pts:[[-200,0,60,0],[260,0,90,0],[330,220,80,1],[120,300,70,2],[60,430,60,2],[-160,400,90,1],[-280,190,70,0]]},
{id:'kestrel',n:2,sd:21,ser:1,name:'Kestrel Field',place:'Disused airfield',theme:'airfield',laps:2,w:17,run:13,bank:0,purse:11000,cars:5,pace:0.895,
 tip:'Flat, wide and open. Use the whole width of the runway and brake where the marker boards tell you.',
 free:1,pts:[[-374,0,68,0],[310,0,60,0],[338,179,47,0],[46,304,44,0],[114,432,122,0],[296,529,27,0],[26,635,101,0],[-169,570,55,0],[-161,389,80,0]]},
{id:'clover',wob:7,n:3,sd:2,ser:1,name:'Clover Valley',place:'Farm country',theme:'meadow',laps:2,w:13,run:9,bank:4,purse:13000,cars:5,pace:0.905,rev:2,zones:[[.4163,.4227,'water'],[.50,.605,'dirt']],
 tip:'Rolling hills, a stream to drive through, and a farm lane where the tarmac stops. Brake earlier on the dirt: every car slides there.',
 pts:[[-220,0,70,0],[300,0,60,3],[420,150,45,9],[300,260,60,13],[400,420,55,8],[220,520,70,3],[60,380,50,7],[-120,480,60,12],[-300,330,50,7],[-190,190,40,2]]},
{id:'willow',wob:4,n:4,sd:22,ser:1,name:'Willow Lake',place:'Park road around a lake',theme:'park',laps:2,w:13,run:7,bank:4,purse:16000,cars:5,pace:0.900,lake:[90,335,200,175,.7],
 tip:'One bend runs into the next. Keep the car flowing and touch the brakes as little as you can.',
 free:1,pts:[[-247,0,90,2],[242,0,109,2],[342,136,90,3],[482,169,60,5],[456,400,139,7],[337,516,70,8],[378,663,48,7],[31,652,121,5],[-71,530,80,4],[-215,533,52,5],[-212,289,111,4],[-310,153,70,3]]},
{id:'mesa',wob:6,n:5,sd:3,ser:1,name:'Copper Mesa',place:'High desert',theme:'desert',laps:2,w:13,run:10,bank:5,purse:19000,cars:6,pace:0.912,rev:2,zones:[[.205,.345,'gravel']],jumps:[[.95,1.1,28,22]],
 tip:'Long straights reward power and tall gearing. The far side is loose gravel, and a crest before the line throws fast cars into the air: keep the wheel straight.',
 pts:[[-400,0,80,0],[420,0,100,4],[620,180,70,10],[480,330,35,14],[330,230,45,12],[180,380,60,8],[260,560,70,12],[20,640,90,16],[-160,480,40,12],[-60,330,45,8],[-260,220,55,5],[-460,330,60,3],[-560,130,70,0]]},
{id:'amber',wob:4,n:6,sd:23,ser:2,name:'Amber Vineyards',place:'Wine hills in late summer',theme:'vineyard',laps:2,w:12,run:6,bank:4,purse:23000,cars:6,pace:0.905,
 tip:'Up and down between the vines. The road drops away after most bends, so get your braking done early.',
 free:1,pts:[[-192,0,84,3],[196,0,40,8],[181,174,47,14],[293,228,63,18],[555,49,23,26],[454,252,83,24],[504,413,42,18],[646,433,36,12],[596,576,63,14],[77,490,32,22],[80,649,47,18],[-239,687,54,10],[-144,238,96,6],[-266,86,64,4]]},
{id:'neon',n:7,sd:4,ser:2,name:'Neon Quarter',place:'Downtown after dark',theme:'city',laps:3,w:12,run:1.4,bank:0,purse:27000,cars:6,pace:0.907,
 tip:'Square corners and concrete walls. A light car with good brakes beats a powerful one.',
 pts:[[-180,0,22,0],[240,0,20,0],[240,140,17,0],[360,140,20,0],[360,330,24,0],[200,330,17,0],[200,240,16,0],[80,240,16,0],[80,400,22,0],[-120,400,20,0],[-120,260,17,0],[-290,260,22,0],[-290,95,20,0],[-180,95,15,0]]},
{id:'maple',wob:6,n:8,sd:24,ser:2,name:'Maple Hollow',place:'Hill forest in autumn',theme:'autumn',laps:2,w:11.5,run:5,bank:5,purse:31000,cars:6,pace:0.905,
 tip:'Leaves everywhere and no two bends alike. The tight ones hide behind the fast ones.',
 free:1,pts:[[-360,0,45,4],[305,0,70,6],[368,109,50,10],[482,78,42,14],[542,245,100,17],[677,324,30,14],[547,475,119,9],[523,589,40,5],[404,596,28,8],[479,773,89,14],[409,909,55,19],[468,1001,40,23],[291,1112,36,25],[79,418,80,18],[-33,359,60,13],[-56,190,32,9],[-189,210,60,7]]},
{id:'salina',n:9,sd:25,ser:2,name:'Salina Flats',place:'Dry salt lake',theme:'salt',laps:2,w:19,run:16,bank:0,purse:36000,cars:6,pace:0.925,
 tip:'The longest straight in the game. Take tall gearing and little wing, then brake far earlier than feels right.',
 free:1,pts:[[892,0,100,0],[-905,0,71,0],[-840,223,104,0],[-956,385,57,0],[-696,500,213,0],[-529,680,128,0],[-7,431,90,0],[149,528,119,0],[931,187,102,0]]},
{id:'pine',wob:6,n:10,sd:5,ser:2,name:'Pinecrest',place:'Mountain forest',theme:'forest',laps:2,w:11,run:5,bank:5,purse:40000,cars:6,pace:0.905,rev:2,zones:[[.435,.565,'gravel']],
 tip:'Narrow, hilly and lined with trees. Near the top the tarmac stops and you drive on gravel. Suspension and a limited-slip diff pay off here.',
 pts:[[-150,0,60,0],[280,0,50,5],[420,120,40,12],[360,260,30,18],[500,360,45,25],[440,540,60,30],[250,500,35,26],[190,640,32,30],[20,660,40,26],[-20,500,28,18],[-160,460,40,14],[-180,310,26,10],[-330,250,50,6],[-320,60,50,1]]},
{id:'acacia',wob:6,n:11,sd:26,ser:3,name:'Acacia Plains',place:'Savanna at the end of the day',theme:'savanna',laps:2,w:13,run:9,bank:4,purse:46000,cars:6,pace:0.915,
 tip:'Fast, open bends with long views. The two crests on the back leg unsettle a stiff car.',
 free:1,pts:[[-408,0,55,2],[400,0,80,5],[474,209,99,10],[670,285,38,14],[480,495,129,9],[220,528,45,5],[259,712,89,7],[393,818,34,11],[60,948,150,14],[-203,884,60,8],[-188,596,60,5],[-329,508,91,4]]},
{id:'bowl',n:12,sd:6,ser:3,name:'Thunder Bowl',place:'Banked speedway',theme:'stadium',laps:3,w:20,run:3,bank:19,purse:52000,cars:7,pace:0.930,
 tip:'Flat out nearly everywhere. Aero balance and top speed decide it. Tuck in behind rivals for the draft.',
 pts:[[-560,0,200,0],[0,-70,600,0],[560,0,200,0],[560,430,200,0],[-560,430,200,0]]},
{id:'porto',n:13,sd:27,ser:3,name:'Porto Vela',place:'Old harbor town',theme:'riviera',laps:3,w:11,run:1.3,bank:0,purse:58000,cars:6,pace:0.915,
 tip:'From the quay up through the old town and back down. The walls are close and the hairpin needs first gear.',
 free:1,pts:[[-224,0,24,2],[229,0,22,3],[205,136,18,10],[338,186,16,16],[300,286,44,20],[332,407,19,25],[110,486,66,28],[-16,439,16,25],[18,346,15,20],[-64,317,24,16],[-162,398,14,11],[-184,381,14,9],[-110,254,20,6],[-233,108,44,4]]},
{id:'iron',n:14,sd:28,ser:3,name:'Ironworks',place:'Steel mill at dusk',theme:'works',laps:3,w:13,run:2.2,bank:0,purse:64000,cars:7,pace:0.915,
 tip:'Hard stops and square corners between the furnaces. Strong brakes and short gears win here.',
 free:1,pts:[[360,0,32,0],[-353,0,26,0],[-351,187,24,0],[-534,190,22,0],[-527,394,22,0],[-176,379,24,0],[-170,505,22,0],[45,495,24,0],[33,253,22,0],[139,248,43,0],[222,326,43,0],[363,322,24,0]]},
{id:'frost',wob:4,n:15,sd:7,ser:3,name:'Frostline Pass',place:'Alpine switchbacks',theme:'snow',laps:2,w:9.5,run:2.6,bank:4,purse:72000,cars:6,pace:0.920,rev:2,zones:[[.425,.535,'snow']],
 tip:'Cold air, hairpins and snow on the road over the top. Be gentle up there, then mind your brakes on the long way down.',
 pts:[[-300,0,60,0],[300,-20,30,3],[312,62,30,8],[20,92,28,17],[20,168,28,23],[330,184,32,33],[350,268,32,38],[120,300,40,45],[60,420,50,50],[220,520,45,50],[180,640,50,46],[-60,620,60,39],[-180,480,30,31],[-320,440,40,25],[-300,300,30,18],[-150,240,28,13],[-170,150,28,8],[-390,150,48,3]]},
{id:'serpent',wob:3,n:16,sd:29,ser:4,name:'Serpent Canyon',place:'Red rock canyon',theme:'canyon',laps:2,w:10.5,run:2.8,bank:4,purse:80000,cars:6,pace:0.920,rev:2,zones:[[.585,.668,'sand'],[.9222,.9284,'water']],
 tip:'The road follows the river that cut the rock. Sand has blown over one part of it, and the river runs across another.',
 free:1,pts:[[-228,0,56,2],[205,0,61,4],[265,81,48,8],[380,2,40,12],[462,96,52,16],[712,-28,32,24],[750,5,32,26],[704,145,84,22],[761,239,49,18],[694,320,36,14],[810,386,44,12],[759,518,38,15],[612,445,62,20],[520,515,45,22],[248,370,40,17],[199,475,42,11],[-244,315,79,5]]},
{id:'storm',wob:6,n:17,sd:8,ser:4,name:'Stormbreak Coast',place:'Cliff road in heavy rain',theme:'rain',wet:1,laps:2,w:12,run:5,bank:4,purse:90000,cars:7,pace:0.911,
 tip:'It is pouring. Slicks are useless here. Fit wet tires and squeeze the throttle gently.',
 pts:[[-350,0,60,6],[350,0,70,6],[480,140,50,12],[400,260,32,17],[520,380,45,20],[460,540,50,15],[280,480,40,10],[160,600,45,8],[-20,560,50,12],[-40,420,30,16],[100,340,35,18],[60,220,30,14],[-120,240,40,10],[-200,400,50,8],[-400,420,60,5],[-520,240,60,4]]},
{id:'alp',wob:3,n:18,sd:30,ser:4,name:'Edelmont Pass',place:'Mountain pass in summer',theme:'alp',laps:2,w:10,run:3,bank:5,purse:100000,cars:6,pace:0.925,rev:2,sy:1.55,steep:1,zones:[[.692,.785,'cobble']],
 tip:'Climb through the hairpins, then steeply down again over old cobbles. Keep your brakes alive for the last of them.',
 free:1,pts:[[-282,0,45,10],[236,0,45,9],[280,118,40,16],[453,148,15,25],[462,114,15,28],[294,49,15,37],[303,17,15,39],[491,57,16,48],[504,31,16,51],[383,-81,50,57],[417,-226,36,64],[612,-212,30,71],[576,-71,40,76],[725,33,60,80],[710,209,40,85],[411,183,80,80],[301,275,40,72],[131,177,15,62],[111,201,15,60],[202,305,15,48],[181,329,15,46],[-4,208,50,34],[-143,253,40,25]]},
{id:'halogen',n:19,sd:31,ser:4,name:'Halogen Speedway',place:'Night racing under floodlights',theme:'night',laps:3,w:15,run:3,bank:3,purse:112000,cars:7,pace:0.930,
 tip:'Banked bends flat out, then a tight infield. A fast car without brakes is lost in the middle.',
 free:1,pts:[[287,0,148,0,14],[-208,0,500,0,8],[-684,137,152,0,14],[-648,407,152,0,14],[-359,412,28,0],[-379,281,30,0],[-298,237,60,0],[-185,260,24,0],[-131,123,22,0],[-33,303,34,0],[284,308,149,0,14]]},
{id:'ember',wob:5,n:20,sd:9,ser:4,name:'Ember Ridge',place:'Volcano rim at dusk',theme:'volcano',laps:2,w:11,run:3.4,bank:5,purse:126000,cars:7,pace:0.940,rev:2,zones:[[.492,.598,'ash']],
 tip:'Twenty corners and barely a rest. Behind the crater the road is deep in ash, and it grips like loose sand.',
 pts:[[-420,0,60,0],[420,0,40,6],[470,110,30,10],[300,180,35,15],[340,320,45,22],[560,330,40,27],[640,500,60,34],[480,640,45,40],[300,560,30,37],[180,680,40,42],[-20,700,50,38],[-80,540,30,31],[60,450,28,27],[40,310,28,21],[-120,290,30,18],[-180,430,35,22],[-360,470,45,19],[-420,330,30,13],[-580,270,45,8],[-600,80,60,2]]},
{id:'blossom',wob:3,n:21,sd:32,ser:5,name:'Blossom Ridge',place:'Cherry road in spring',theme:'blossom',laps:2,w:9.5,run:2.2,bank:5,purse:142000,cars:6,pace:0.930,
 tip:'A narrow ridge road between cherry trees. It never stops turning, and neither can your hands.',
 free:1,pts:[[381,0,34,21],[-369,0,34,26],[-409,143,23,32],[-516,64,20,38],[-545,86,20,40],[-481,253,34,45],[-572,363,57,49],[-585,508,23,55],[-437,443,30,61],[-365,554,28,65],[-278,498,34,68],[-148,597,30,66],[-90,484,69,62],[-117,363,20,55],[-85,346,20,53],[17,457,25,47],[90,376,46,43],[213,378,30,39],[231,271,25,35],[383,296,39,31],[429,209,34,28],[369,116,57,25]]},
{id:'monsoon',wob:5,n:22,sd:33,ser:5,name:'Kaloa Rainforest',place:'Jungle road in the rain',theme:'jungle',wet:1,laps:2,w:10.5,run:3.2,bank:4,purse:160000,cars:6,pace:0.920,rev:2,zones:[[.592,.667,'mud'],[.667,.673,'water']],
 tip:'Rain, steam, a stretch of deep mud and a stream across the road. Wet tires are a must, and the throttle wants a soft foot.',
 free:1,pts:[[-266,0,46,4],[256,0,57,10],[325,121,37,16],[452,51,41,21],[577,207,32,26],[431,253,51,23],[398,392,37,18],[493,444,28,14],[490,486,28,13],[275,564,92,17],[198,693,39,22],[61,613,30,27],[30,779,57,24],[-97,799,34,19],[-175,512,46,13],[-290,493,57,10],[-406,596,32,14],[-500,368,46,10],[-284,195,80,6]]},
{id:'aurora',wob:3,n:23,sd:34,ser:5,name:'Aurora Fjord',place:'Arctic coast at night',theme:'fjord',cold:1,wet:.38,laps:2,w:10,run:2.6,bank:3,purse:180000,cars:7,pace:0.930,
 tip:'Cold asphalt grips less than you think, and the bends arrive out of the dark. Brake early, then be gentle.',
 free:1,pts:[[-264,0,60,3],[275,0,90,7],[404,155,40,13],[527,100,30,20],[579,316,119,29],[705,430,34,35],[616,544,50,42],[683,712,28,48],[312,753,71,53],[286,516,30,47],[141,545,44,41],[27,357,20,31],[-6,364,20,29],[-27,502,34,22],[-143,506,60,18],[-273,648,30,12],[-383,508,60,8],[-285,255,151,6],[-315,73,90,4]]},
{id:'crown',wob:4,n:24,sd:10,ser:5,name:'Crown Circuit',place:'Grand prix circuit, golden hour',theme:'grandprix',laps:2,w:12.5,run:8,bank:4,purse:210000,cars:7,pace:0.930,
 tip:'Five kilometers with one of everything. The other seven cars are as good as yours.',
 pts:[[-600,0,70,0],[560,0,45,8],[640,130,30,14],[520,230,40,18],[620,400,60,14],[820,440,50,10],[860,640,70,6],[680,760,50,10],[520,640,30,15],[400,740,35,18],[240,660,60,16],[60,800,80,10],[-160,780,60,14],[-200,620,30,20],[-60,540,32,23],[-80,400,30,20],[120,330,35,15],[100,190,30,11],[-140,170,45,8],[-260,300,50,12],[-460,340,45,15],[-500,500,35,18],[-700,520,50,14],[-820,330,70,8],[-780,110,60,2]]},
{id:'blackwood',wob:5,n:25,sd:35,ser:5,name:'Blackwood Ring',place:'The old forest ring',theme:'blackwood',laps:1,w:10,run:3.4,bank:5,purse:300000,cars:7,pace:0.935,
 tip:'Ten kilometers, one lap, more than forty bends. Nobody knows it by heart on the first try.',
 free:1,pts:[[-665,0,100,18],[671,0,130,30],[824,143,90,24],[946,157,60,18],[1078,427,50,10],[1225,404,44,6],[1333,614,110,4],[1258,1006,60,10],[1371,1094,36,20],[1281,1226,70,28],[1357,1550,90,40],[1234,1729,40,48],[1330,1812,60,54],[1324,1918,44,58],[968,2117,120,66],[885,2363,32,70],[740,2310,50,66],[619,2442,60,60],[652,2637,28,54],[291,2597,200,50],[81,2449,46,46],[-23,2545,40,50],[-124,2474,60,56],[-271,2533,50,62],[-469,2328,110,70],[-661,2294,36,76],[-654,2149,30,74],[-778,2171,50,70],[-942,1987,90,62],[-933,1779,60,56],[-1064,1701,80,52],[-1260,1735,30,48],[-1254,1586,100,46],[-1409,1291,70,50],[-1331,1132,40,44],[-1448,1067,44,38],[-1437,867,60,34],[-1551,764,40,30],[-1356,533,140,26],[-1099,485,50,22],[-1078,337,50,20],[-890,256,150,19]]},
];
// How large each layout is built: scale, how far its corners are opened up on top of that, road width in meters.
// Chosen so that a sports car takes a normal corner at 60 to 85 mph and a hairpin at 40 to 50, like on real circuits.
const SIZE={harbor:[1.1,1.1,15],kestrel:[1.25,1.3,17],clover:[1.2,1.25,13.5],willow:[1.2,1.2,13.5],mesa:[1.2,1.25,13.5],amber:[1.3,1.35,12.5],neon:[1.4,1.7,13],maple:[1.25,1.25,12.5],salina:[1.1,1.15,19],pine:[1.25,1.35,12],acacia:[1.2,1.25,13.5],bowl:[1,1,20],porto:[1.5,1.35,12],iron:[1.25,1.6,14],frost:[1.3,1.3,11.5],serpent:[1.3,1.35,12],storm:[1.25,1.35,13],alp:[1.5,1.2,11.5],halogen:[1.25,1.8,15],ember:[1.25,1.35,12],blossom:[1.35,1.4,11.5],monsoon:[1.3,1.5,12],aurora:[1.3,1.4,11.5],crown:[1.2,1.3,13.5],blackwood:[1.12,1.3,12]};
for(const t of TRACKS){const[sc,rk,w]=SIZE[t.id];t.sc=sc;t.rk=rk;t.w=w;if(t.lake)t.lake=t.lake.map((v,i)=>i<4?v*sc:v)}
// Five championships of five tracks. The next one opens after three podiums in the one before.
export const SERIES=[null,{name:'Club Cup',need:3},{name:'National Trophy',need:3},{name:'Continental Series',need:3},{name:'World Tour',need:3},{name:'Masters',need:3}];
// The Test Lab circuit. It never changes, so results from any day can be compared.
export const LAB={id:'lab',n:0,name:'Proving Ground',place:'Test Lab reference circuit',theme:'lab',laps:1,w:14,run:12,bank:2,purse:0,cars:0,pace:.93,
 tip:'A long straight, a hairpin, a slalom of esses and a long constant-radius sweeper.',
 pts:[[-520,0,60,0],[460,0,26,0],[466,72,26,0],[300,96,40,0],[200,200,40,0],[60,110,40,0],[-60,215,40,0],[-190,110,50,0],[-380,320,100,0],[-630,190,90,0]]};
// Drift and rally venues. surf changes the ground under the tires. gold is the score for a gold medal.
export const DRIFTS=[
{id:'quarry',wob:4,n:31,sd:11,name:'Redstone Quarry',place:'Open-pit gravel',theme:'quarry',surf:'gravel',sc:2.43,laps:2,w:21,run:7,bank:3,purse:11000,cars:0,
 tip:'Just before the bend, hold A or D into it and tap Space. Keep W down. Slide through the blue zone on the inside, then let the car run out through the orange one.',
 pts:[[-150,0,50,0],[170,0,44,0],[215,120,46,2],[90,205,40,4],[40,330,48,6],[-120,350,46,5],[-150,215,38,3],[-255,130,48,1]]},
{id:'timber',wob:6,n:32,sd:12,name:'Timberline Stage',place:'Forest rally road',theme:'timber',surf:'gravel',sc:2.29,laps:1,w:16.5,run:4,bank:3,purse:19000,cars:0,
 tip:'Narrow and fast between the trees. Start each slide a little before the bend, not in the middle of it.',
 pts:[[-260,0,60,0],[240,0,52,3],[330,120,42,8],[250,235,36,12],[340,360,46,18],[230,470,42,22],[80,430,38,20],[0,540,44,24],[-150,520,46,20],[-150,380,34,14],[-290,320,44,9],[-340,140,56,3]]},
{id:'lake',wob:3,n:33,sd:13,name:'Glasswater Lake',place:'Frozen lake at sunrise',theme:'lake',surf:'ice',sc:2.29,laps:2,w:27,run:11,bank:0,purse:30000,cars:0,
 tip:'On ice everything takes longer. Turn in early and keep the key down until the tail comes around.',
 pts:[[-190,0,70,0],[210,0,62,0],[290,150,58,0],[150,250,52,0],[190,380,56,0],[0,450,66,0],[-150,350,50,0],[-90,210,46,0],[-260,160,56,0]]},
{id:'docks',n:34,sd:14,name:'Pier Nineteen',place:'Container docks at midnight',theme:'docks',sc:2.16,laps:2,w:20,run:2.6,bank:0,purse:46000,cars:0,
 tip:'Tight corners between steel walls. The orange zones run right along them, so let the car out gently.',
 pts:[[-160,0,34,0],[190,0,30,0],[205,110,30,0],[80,150,28,0],[80,270,30,0],[230,310,32,0],[210,430,34,0],[20,430,32,0],[-40,300,28,0],[-60,170,28,0],[-190,140,32,0]]},
{id:'lantern',wob:3,n:35,sd:15,name:'Lantern Pass',place:'Mountain road by night',theme:'lantern',sc:2.03,laps:1,w:16.5,run:3,bank:5,purse:70000,cars:0,
 tip:'Hairpin after hairpin. As one ends, hold the other key and swing straight into the next. That earns 5 extra marks.',
 pts:[[-200,0,40,40],[190,0,24,38],[200,62,24,35],[-10,86,22,30],[-14,146,22,27],[210,170,24,22],[214,234,24,19],[20,262,26,15],[30,350,34,10],[190,390,40,6],[170,500,48,3],[-60,510,46,2],[-170,410,36,5],[-90,300,28,12],[-210,230,30,22],[-290,100,44,34]]},
];
// Flat practice areas used by the Academy
export const PADS={
 strip:{id:'strip',n:0,name:'Academy straight',place:'Academy',theme:'pad',laps:1e9,w:22,run:16,bank:0,purse:0,cars:0,pts:[[-400,0,50,0],[400,0,50,0],[400,190,50,0],[-400,190,50,0]]},
 corner:{id:'corner',n:0,name:'Academy corners',place:'Academy',theme:'pad',laps:1e9,w:15,run:16,bank:0,purse:0,cars:0,pts:[[-170,0,40,0],[180,0,32,0],[180,150,34,0],[20,170,30,0],[-20,300,34,0],[-190,290,40,0]]},
 skid:{id:'skid',n:0,name:'Academy skidpad',place:'Academy',theme:'pad',surf:'gravel',sc:1.5,laps:1e9,w:78,run:22,bank:0,purse:0,cars:0,pts:[[-108,-96,90,0],[108,-96,90,0],[108,106,90,0],[-108,106,90,0]]},
 esses:{id:'esses',n:0,name:'Academy esses',place:'Academy',theme:'pad',surf:'gravel',sc:1.85,laps:1e9,w:22,run:16,bank:0,purse:0,cars:0,pts:[[-250,0,46,0],[240,0,46,0],[310,110,42,0],[205,190,36,0],[125,105,36,0],[45,190,36,0],[-35,105,36,0],[-115,190,36,0],[-195,105,36,0],[-310,150,44,0]]},
 snake:{id:'snake',n:0,name:'Academy snake',place:'Academy',theme:'pad',surf:'gravel',sc:2.2,laps:1e9,w:22,run:16,bank:0,purse:0,cars:0,pts:[[-200,0,50,0],[200,0,46,0],[250,120,46,0],[110,190,40,0],[20,110,40,0],[-80,200,40,0],[-190,130,44,0]]},
};
export const TRACK=Object.fromEntries([...TRACKS,LAB,...DRIFTS,...Object.values(PADS)].map(t=>[t.id,t]));
// ---- which races are open: three podiums in one championship open the next. Tracks you had already opened stay open.
export const podiums=(S,k)=>TRACKS.filter(t=>t.ser===k&&S.won[t.id]>0&&S.won[t.id]<4).length;
export const openSeries=S=>{let k=1;while(k<SERIES.length-1&&podiums(S,k)>=SERIES[k].need)k++;return k};
export const isOpen=(S,t)=>t.ser<=openSeries(S)||t.sd<=Math.min(10,S.unlock||1);
