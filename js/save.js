// Saved game: kept in this browser right away, and copied to private cloud storage when the page offers it.
import {cleanDmg} from './damage.js';
import {PARTS,SLOTS,BODY,newCfg,byKey,part} from './parts.js';
const K='crank-camber-save',KS='crank-camber-set';
export const START=25000;
// the roads were made larger in version 2, so lap times from before cannot be compared any more. Medals, wins and money stay
// In version 3 these eight got new surfaces, so only their lap times start again
const ROADS=3,REDONE=['clover','mesa','pine','frost','serpent','alp','ember','monsoon'];
export const fresh=()=>({v:1,money:START,cars:[],cur:0,owned:{},won:{},best:{},quiz:{},dmed:{},dbest:{},les:{},ch:{},cb:{},dun:1,unlock:1,races:0,form:0,t:0,rv:ROADS});
// gfx: single picture settings that differ from the chosen preset. cam: 0 behind, 1 far, 2 hood, 3 bumper, 4 driver's seat
export const DSET={quality:'auto',gfx:{},metric:false,fps:false,vol:.7,volE:1,volT:1,volR:1,manual:false,tcs:true,abs:true,esc:true,line:true,cam:0,bhelp:1,dhelp:1,dturn:1,guide:true,cue:true,rivals:1,dmg:2,seen:null,hud:2,table:true,fov:0,fovIn:68,head:1,lookIn:1,seatH:0,seatF:0,tilt:0,cap:0,tab:'',intro:2};
const num=(x,d,a=-1e15,b=1e15)=>typeof x==='number'&&isFinite(x)?Math.min(b,Math.max(a,x)):d, hex=(x,d)=>/^#[0-9a-f]{6}$/i.test(x)?x:d;
export function cleanCfg(c){ if(!c||!BODY[c.body])return null;const o=newCfg(c.body);for(const s of SLOTS)if(c[s]&&PARTS[s].some(p=>p.id===c[s]))o[s]=c[s];o.color=hex(c.color,o.color);o.color2=hex(c.color2,o.color2);o.color3=hex(c.color3,o.color3);o.rimColor=hex(c.rimColor,o.rimColor);o.hide=hex(c.hide,o.hide);o.sew=hex(c.sew,o.sew);o.livery=num(c.livery,0,0,10)|0;o.number=num(c.number,7,0,99)|0;o.pod=c.pod?1:0;o.dust=num(c.dust,0,0,1);o.mud=num(c.mud,0,0,1);o.dk=num(c.dk,0,0,3)|0;for(const k in o.tune)o.tune[k]=num(c.tune?.[k],o.tune[k],-1,1);const d=cleanDmg(c.dmg);if(d&&(d.d.length||d.h<99.5))o.dmg=d;return o }
export function clean(s){ const f=fresh();if(!s||typeof s!=='object')return f;f.money=Math.round(num(s.money,START,0,1e12));f.cars=(Array.isArray(s.cars)?s.cars:[]).map(c=>{const o=cleanCfg(c);if(o&&c.dust===undefined&&s.races>0){o.dust=.24;o.mud=.05}return o}).filter(Boolean).slice(0,24);f.cur=num(s.cur,0,0,Math.max(0,f.cars.length-1))|0;for(const k in s.owned||{})if(byKey(k)&&s.owned[k])f.owned[k]=1;for(const k of['won','best','quiz','dmed','les','ch','cb'])for(const q in s[k]||{})if(/^[a-z0-9-]{1,24}$/i.test(q))f[k][q]=num(s[k][q],1,0,1e6);if(!(s.rv>1))f.best={};else if(s.rv<ROADS)for(const q of REDONE)delete f.best[q];for(const q in s.dbest||{})if(/^[a-z0-9-]{1,24}$/i.test(q)&&num(s.dbest[q],0,0,1e9)<=100)f.dbest[q]=num(s.dbest[q],0,0,100);f.dun=num(s.dun,1,1,5)|0;f.unlock=num(s.unlock,1,1,10)|0;f.races=num(s.races,0,0)|0;f.form=num(s.form,0,-.03,.035);f.t=num(s.t,0);return f }
export const loadLocal=()=>{try{const s=localStorage.getItem(K);return s?clean(JSON.parse(s)):null}catch(e){return null}};
export const loadSet=()=>{try{const o=JSON.parse(localStorage.getItem(KS)||'{}'),s={...DSET,...o};if(!o.v&&s.fovIn===62)s.fovIn=68;if(s.dhelp===true)s.dhelp=2;if(s.dhelp===false)s.dhelp=0;if((o.v||0)<10)s.dhelp=+s.dhelp===0?0:1;/* free drifting is the normal way since v10 */s.v=10;s.gfx=s.gfx&&typeof s.gfx==='object'?{...s.gfx}:{};return s}catch(e){return{...DSET}}};
export const saveSet=s=>{try{localStorage.setItem(KS,JSON.stringify(s))}catch(e){}};
export const Cloud={doc:null,ready:false,busy:false,pend:null,
  async init(onRemote){ try{ const c=window.claude;if(!c||!c.use)return; const[db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const doc=db.doc('data/users/'+id+'/garage');const s=await doc.get();const fromCache=s.metadata&&s.metadata.fromCache; if(s.exists)onRemote(clean(JSON.parse(JSON.stringify(s.data()))));else if(fromCache)return;this.doc=doc;this.ready=true;if(this.pend)this.push(this.pend) }catch(e){} },
  async push(s){ this.pend=s;if(!this.ready||this.busy)return;this.busy=true;try{while(this.pend){const p=JSON.parse(JSON.stringify(this.pend));this.pend=null;await this.doc.set(p);await new Promise(r=>setTimeout(r,1500))}}catch(e){}this.busy=false } };
export function store(s){ s.t=Date.now();try{localStorage.setItem(K,JSON.stringify(s))}catch(e){} clearTimeout(store.h);store.h=setTimeout(()=>Cloud.push(s),900) }
export const encode=s=>btoa(unescape(encodeURIComponent(JSON.stringify(s))));
export const decode=c=>clean(JSON.parse(decodeURIComponent(escape(atob(c.trim())))));
export {part};
