// Keyboard, gamepad and touch controls, merged into one state.
export const Input={k:{},p:{},touch:{steer:0,thr:0,brk:0,nos:0},steer:0,
  init(){ const m={ArrowUp:'thr',KeyW:'thr',ArrowDown:'brk',KeyS:'brk',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'hb',KeyN:'nos',ShiftLeft:'nos',ShiftRight:'nos',KeyE:'up',KeyQ:'dn',KeyC:'cam',KeyR:'reset',Escape:'pause',KeyP:'pause',KeyB:'back',KeyX:'xray',KeyT:'pilot',KeyM:'mute'};
    addEventListener('keydown',e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='range')return; const a=m[e.code];if(!a)return; if(this.active&&(e.code.startsWith('Arrow')||e.code==='Space'))e.preventDefault(); if(e.code.startsWith('Arrow'))this.arr=1;else if(/^Key[WASD]$/.test(e.code))this.arr=0;if(!this.k[a])this.p[a]=1;this.k[a]=1 });
    addEventListener('keyup',e=>{const a=m[e.code];if(a)this.k[a]=0}); addEventListener('blur',()=>{this.k={}}); },
  hit(a){const v=this.p[a];this.p[a]=0;return !!v},
  clear(){this.k={};this.p={}},
  read(o){ const k=this.k,t=this.touch,on=a=>{const v=k[a]||this.p[a];this.p[a]=0;return v}; let st=(on('l')?1:0)-(on('r')?1:0),thr=on('thr')?1:0,brk=on('brk')?1:0,nos=on('nos'),hb=on('hb'); o.analog=0;o.any=0;
    const pads=navigator.getGamepads?navigator.getGamepads():[];for(const g of pads){if(!g||!g.connected)continue;const ax=g.axes[0]||0;if(Math.abs(ax)>.10){st=-Math.sign(ax)*Math.pow((Math.abs(ax)-.1)/.9,1.4);o.analog=1}const b=i=>g.buttons[i]?.value||0;thr=Math.max(thr,b(7));brk=Math.max(brk,b(6));if(b(0)>.5)nos=1;if(b(1)>.5)hb=1;const e=(i,a)=>{const v=b(i)>.5;if(v&&!this['g'+i])this.p[a]=1;this['g'+i]=v};e(5,'up');e(4,'dn');e(3,'cam');e(8,'reset');e(9,'pause');break}
    if(t.on){st=st||t.steer;thr=Math.max(thr,t.thr);brk=Math.max(brk,t.brk);nos=nos||t.nos;hb=hb||t.hb}
    o.steer=st;o.k=undefined;o.thr=thr;o.brk=brk;o.hb=hb?1:0;o.nos=nos?1:0;return o } };
