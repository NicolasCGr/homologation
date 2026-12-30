// Picture settings. A preset fills in everything, and each line can be changed on its own (kept in set.gfx).
export const PRESETS=[['auto','Auto','Eases off when the computer struggles'],['0','Low','For older computers'],['1','Medium','Lighter scenery'],['2','High','Everything in full'],['3','Ultra','Sharper shadows']];
const V=[ {sh:1,env:0,car:0,ref:0,mir:0,aa:0,fx:0,blur:0,smoke:0,rain:0,dirt:1},{sh:2,env:1,car:0,ref:1,mir:1,aa:2,fx:1,blur:0,smoke:1,rain:1,dirt:1},{sh:2,env:2,car:1,ref:1,mir:2,aa:4,fx:1,blur:1,smoke:1,rain:1,dirt:1},{sh:3,env:2,car:1,ref:1,mir:2,aa:4,fx:1,blur:1,smoke:1,rain:1,dirt:1} ];
/** the value in force for one setting; q: the preset, 0 to 3 */
export const gfx=(set,q,k)=>{const o=set.gfx&&set.gfx[k];if(o!==undefined&&o!==null&&isFinite(o))return +o;if(k==='res')return Math.min(1,[1,1.5,2,2][q]/(globalThis.devicePixelRatio||1));return V[q][k]};
const OF=[[0,'Off'],[1,'On']];
// id, name, what it does, choices. next: takes effect at the next start
export const LINES=[
 ['res','Resolution','How finely the picture is drawn. Lowering this helps the most.',null],
 ['env','World detail','Trees, grass, crowds and buildings around the track.',[[0,'Low'],[1,'Medium'],[2,'High']],1],
 ['car','Car detail','Your own car with its whole interior, moving dials and driver.',[[0,'Light'],[1,'Full']],1],
 ['sh','Shadows','',[[0,'Off'],[1,'Low'],[2,'Medium'],[3,'High']]],
 ['ref','Reflections','The garage floor and wet roads mirror what stands on them.',OF],
 ['mir','Inside mirror','The live picture behind you, seen from the driver\'s seat.',[[0,'Off'],[1,'Low'],[2,'High']]],
 ['aa','Smooth edges','',[[0,'Off'],[2,'2x'],[4,'4x']]],
 ['fx','Light and color','Glow around lamps, camera tones and sharpening.',OF],
 ['blur','Motion blur','The world smears a little with speed, like on film.',[[0,'Off'],[1,'A little'],[2,'More']]],
 ['smoke','Smoke, dust and spray','',[[0,'Less'],[1,'Full']]],
 ['dirt','Dirt on the cars','Dust, mud and brake dust build up as you drive. Wash them off in the garage.',OF],
];
