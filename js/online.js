// The world leaderboard. On your own web page the times go through PubNub, and everybody sees the same list at once.
// Inside Claude nothing may connect to PubNub, so there the page's own storage keeps the list for the people who can open it.
// Without either, times stay on this device and are sent as soon as there is a connection.

// ---------------------------------------------------------------------------------------------------------------------
// YOUR PUBNUB KEYS. These two are made to be public: they travel with every web page that uses PubNub.
// Never put the secret key (sec-c-...) in here or anywhere else in the game.
// The keyset needs App Context turned on. Access Manager has to stay off until something hands out tokens (see "rewards" below).
export const PUBNUB={publishKey:'pub-c-7ea30ab3-6531-42fa-b253-ddf7aa0c1131',subscribeKey:'sub-c-7ab4b216-b643-49f4-8c56-bbc95697cd6c'};
// ---------------------------------------------------------------------------------------------------------------------
/* How it is kept: one channel per track, called hml-v1-<track>. The list itself is stored in the channel's App Context record, in custom.d,
   because that does not expire (messages are only kept for a few days). It is written with the version it was read in (ETag), so two people who finish
   at the same moment cannot wipe each other out. A message on the same channel tells everybody who is looking that there is a new time.
   REWARDS, later: times come from the player's own browser, so somebody who knows how can send a wrong one. Before a time is worth something, turn on
   Access Manager, let only a PubNub Function write the list, and let that Function check each time first. submit() below is the one place to change. */
const LIB='https://cdn.jsdelivr.net/npm/pubnub@15.0.1/dist/web/pubnub.min.js',SRI='sha384-7RDo2QNMCRJ0/OuHKQAmXbgkRq669lZS9QnGm48afz9aANsyEqD3H1qDl0aFkyMW';
// raise VER when a road or its car changes: every list starts again, here and for everybody
const VER='v1',KEEP=50,KL='homologation-records',RK=VER==='v1'?'r':'r_'+VER,chan=id=>`hml-${VER}-${id}`;
const num=(x,a,b)=>typeof x==='number'&&isFinite(x)&&x>=a&&x<=b,wait=ms=>new Promise(r=>setTimeout(r,ms));
/** a name that is safe to show to everybody: letters, digits and a few signs, 16 at most */
export const tidy=s=>String(s??'').normalize('NFC').replace(/[^\p{L}\p{N} ._'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16).trim();
/** one line of the list: [who, name, time in ms with penalties, penalties in tenths of a second, day]. Anything odd is thrown away */
const row=(r,min=1000)=>{ if(!Array.isArray(r)||typeof r[0]!=='string'||!/^[a-z0-9]{6,40}$/i.test(r[0]))return null;const n=tidy(r[1]);if(!n||!num(r[2],min,36e5)||!num(r[3],0,36e3)||r[3]*100>r[2])return null;return[r[0],n,Math.round(r[2]),Math.round(r[3]),num(r[4],0,1e6)?r[4]|0:0] };
const order=(a,b)=>a[2]-b[2]||a[4]-b[4]||(a[0]<b[0]?-1:1);
/** put lines together: one per driver, the best one */
const merge=(...L)=>{const m=new Map();for(const r of L.flat())if(r){const o=m.get(r[0]);if(!o||r[2]<o[2]||r[2]===o[2]&&r[4]>=o[4])m.set(r[0],r)}return[...m.values()].sort(order)};
const today=()=>Math.floor(Date.now()/864e5);
// ---- what this device remembers ----
const mem=(()=>{let o={};try{o=JSON.parse(localStorage.getItem(KL)||'{}')||{}}catch(e){}const id=/^[a-z0-9]{12}$/.test(o.id)?o.id:[...crypto.getRandomValues(new Uint8Array(12))].map(b=>'abcdefghijklmnopqrstuvwxyz0123456789'[b%36]).join('');const same=(o.v||'v1')===VER;return{v:VER,id,name:tidy(o.name),best:same&&o.best&&typeof o.best==='object'?o.best:{},due:same&&o.due&&typeof o.due==='object'?o.due:{}}})();
const keep=()=>{try{localStorage.setItem(KL,JSON.stringify(mem))}catch(e){}};
// ---- the three ways to keep a list ----
const drivers={
  async pubnub(){ if(!PUBNUB.publishKey||!PUBNUB.subscribeKey||window.claude?.use||/(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname))return null;
    if(!window.PubNub)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=Board.lib||LIB;if(!Board.lib){s.integrity=SRI;s.crossOrigin='anonymous'}s.onload=ok;s.onerror=()=>no(new Error('library'));document.head.append(s)});
    const pn=new window.PubNub({...PUBNUB,userId:mem.id,heartbeatInterval:0,announceFailedHeartbeats:false,...(Board.test||{})}),seen=new Map();
    pn.addListener({message:e=>{const id=[...seen.keys()].find(k=>chan(k)===e.channel);if(id&&e.message&&e.message.v===1)seen.get(id)([e.message.r],1)},status:()=>0});
    const read=async id=>{try{const r=await pn.objects.getChannelMetadata({channel:chan(id),include:{customFields:true}});let L=[];try{L=JSON.parse(r.data.custom?.d||'[]')}catch(e){}return{rows:Array.isArray(L)?L:[],tag:r.data.eTag,n:+r.data.custom?.n||0}}catch(e){if(e?.status?.statusCode===404||e?.statusCode===404)return{rows:[],tag:null,n:0};throw e}};
    return{kind:'world',read:async id=>(await read(id)).rows,watch(id,f){seen.set(id,f);pn.subscribe({channels:[chan(id)]});return()=>{if(seen.get(id)!==f)return;seen.delete(id);pn.unsubscribe({channels:[chan(id)]})}},
      async write(id,r,min){ for(let k=0;k<7;k++){const q=await read(id),L=merge(q.rows.map(x=>row(x,min)).filter(Boolean),[r]).slice(0,KEEP),mine=L.find(x=>x[0]===r[0]);if(!mine||mine[2]<r[2])return L;if(q.rows.some(x=>x[0]===r[0]&&x[2]===r[2]&&x[1]===r[1]))return L;
          try{await pn.objects.setChannelMetadata({channel:chan(id),data:{name:'Homologation '+id,custom:{d:JSON.stringify(L),n:L.length}},...(q.tag?{ifMatchesEtag:q.tag}:{})});pn.publish({channel:chan(id),message:{v:1,r},storeInHistory:false}).catch(()=>0);return L}
          catch(e){const c=e?.status?.statusCode||e?.statusCode;if(c!==412)throw e;await wait(60+Math.random()*180*(k+1))}}throw new Error('busy') }} },
  // one document per person: {n: name, r: {track: [ms, penalty, day]}}
  async page(){ const c=window.claude;if(!c?.use)return null;const[db,user]=await Promise.race([Promise.all([c.use('db'),c.use('user')]),wait(20000).then(()=>[])]);if(!db||!user)return null;const uid=await user.id();if(!uid)return null;const may=await Promise.resolve(user.can?.('data.write')).catch(()=>null);const col=db.collection('board'),doc=col.doc(uid);let all=null,mine=null,off=null,fresh=false;const subs=new Map(),me='c'+[...uid].reduce((h,x)=>(h*31+x.charCodeAt(0))%4294967291,7).toString(36).padStart(8,'0');
    const of=(s)=>{const d=s.data()||{},k=s.id===uid?mem.id:'c'+[...s.id].reduce((h,x)=>(h*31+x.charCodeAt(0))%4294967291,7).toString(36).padStart(8,'0');const q=d[RK];return[k,d.n,q&&typeof q==='object'?q:{}]},rows=id=>(all||[]).map(([k,n,r])=>Array.isArray(r[id])?[k,n,...r[id]]:null).filter(Boolean);
    await new Promise((ok,no)=>{const t=setTimeout(()=>all?ok():no(new Error('slow')),10000);off=col.onSnapshot(s=>{all=s.docs.map(of);fresh=!s.metadata.fromCache;const o=s.docs.find(d=>d.id===uid);mine=o?JSON.parse(JSON.stringify(o.data())):null;if(fresh){clearTimeout(t);ok()}for(const[id,f]of subs)f(rows(id),0)},e=>{clearTimeout(t);no(e)})});
    let line=Promise.resolve();return{kind:'page',read:async id=>rows(id),watch(id,f){subs.set(id,f);return()=>{if(subs.get(id)===f)subs.delete(id)}},write(id,r){if(may===false)return Promise.reject(Object.assign(new Error('view only'),{code:'view'}));return line=line.catch(()=>0).then(async()=>{if(!fresh)throw new Error('not loaded');const d=mine&&typeof mine==='object'?mine:{},q=d[RK]||{},o=row([mem.id,r[1],...(Array.isArray(q[id])?q[id]:[])]);/* driven faster on another computer: that one stays */const b=o&&o[2]<r[2]?o:r;if(b===o&&d.n===r[1])return rows(id);d.n=r[1];d[RK]={...q,[id]:b.slice(2)};await doc.set(d);mine=d;return merge(rows(id).filter(x=>x[0]!==mem.id),[b])})}} },
};
/** The list for one track, the same for every part of the game. */
export const Board={
  lists:{},state:{},subs:new Map(),mins:{},d:null,lib:null,test:null,
  get me(){return mem.id}, get name(){return mem.name}, best(id){const b=mem.best[id];return Array.isArray(b)&&num(b[0],1000,36e5)?{t:b[0]/1000,p:b[1]/10}:null},
  /** 'world': everybody, through PubNub. 'page': the people on this page. 'here': only this device. 'wait': not known yet */
  get kind(){return this.d?this.d.kind:this.fail||!this.p?this.p?'here':'wait':'wait'},
  async link(){ if(this.d)return this.d;if(this.fail&&Date.now()-this.fail<20000)return null;if(!this.p)this.p=(async()=>{for(const k of['page','pubnub'])try{const d=await drivers[k]();if(d)return d}catch(e){console.warn('leaderboard',k,e?.message||e)}return null})();const d=await this.p;if(d){this.d=d;this.fail=0;this.flush()}else{this.fail=Date.now();this.p=null;this.p_=0}return d },
  rows(id){ const b=mem.best[id],own=b&&mem.name?row([mem.id,mem.name,...b]):null;return merge(this.lists[id]||[],[own]) },
  /** the first ten, your own line, and where you stand */
  top(id,n=10){ const L=this.rows(id),i=L.findIndex(r=>r[0]===mem.id),o=(r,k)=>({rank:k+1,name:r[1],t:r[2]/1000,p:r[3]/10,day:r[4],me:r[0]===mem.id});return{rows:L.slice(0,n).map(o),mine:i>=0?o(L[i],i):null,full:(this.lists[id]||[]).length>=KEEP,total:L.length,state:this.state[id]||'wait',kind:this.kind} },
  take(id,L,add){ const q=L.map(r=>row(r,this.mins[id])).filter(Boolean);this.lists[id]=add?merge(this.lists[id]||[],q).slice(0,KEEP):merge(q).slice(0,KEEP);const o=q.find(r=>r[0]===mem.id),b=mem.best[id];if(o&&(!b||o[2]<b[0])){mem.best[id]=o.slice(2);if(!mem.name)mem.name=o[1];delete mem.due[id];keep()}this.say(id) },
  say(id){ for(const f of this.subs.get(id)||[])try{f()}catch(e){console.error(e)} },
  /** watch a track's list. f runs whenever it changes. Gives back a function that stops it */
  watch(id,f){ let S=this.subs.get(id);if(!S)this.subs.set(id,S=new Set());S.add(f);const first=S.size===1;if(first){S.off=null;this.state[id]=this.lists[id]?'ok':'wait';this.link().then(async d=>{if(!d){this.state[id]='here';this.say(id);return}if(!S.size)return;S.off=d.watch(id,(L,add)=>this.take(id,L,add));await this.load(id)})}return()=>{S.delete(f);if(!S.size){S.off?.();S.off=null}} },
  async load(id){ const d=await this.link();if(!d)return;try{const L=await Promise.race([d.read(id),wait(12000).then(()=>{throw new Error('slow')})]);this.state[id]='ok';this.take(id,L)}catch(e){console.warn('leaderboard',e?.message||e);this.state[id]=this.lists[id]?'old':'off';this.say(id)} },
  /** a new time in seconds, p of it penalties. Keeps the best one, and sends it on. Gives back whether it was your best */
  submit(id,t,p){ const b=mem.best[id],ms=Math.round(t*1000),better=!b||ms<b[0];if(better){mem.best[id]=[ms,Math.round(p*10),today()];if(mem.name)mem.due[id]=1;keep();this.say(id);if(mem.name)this.flush()}return better },
  setName(n){ n=tidy(n);if(!n)return false;if(n!==mem.name){mem.name=n;for(const id in mem.best)mem.due[id]=1;keep();for(const id of this.subs.keys())this.say(id)}this.flush();return true },
  async flush(){ if(this.busy){this.again=1;return}this.busy=1;try{const d=this.d||await this.link();if(d&&mem.name)for(const id of Object.keys(mem.due)){const b=mem.best[id];if(!b){delete mem.due[id];continue}const r=row([mem.id,mem.name,...b],this.mins[id]);if(!r){delete mem.due[id];keep();continue}try{const L=await d.write(id,r,this.mins[id]);if(mem.best[id]===b)delete mem.due[id];keep();this.state[id]='ok';this.take(id,L)}catch(e){console.warn('leaderboard',e?.message||e);if(e?.code==='view'){this.view=1;delete mem.due[id];keep()}this.say(id)}}}finally{this.busy=0;if(this.again){this.again=0;this.flush()}} },
  /** true while a time of yours has not arrived on the shared list yet */
  due(id){return!!mem.due[id]},
};
addEventListener('online',()=>{Board.fail=0;Board.flush()});
