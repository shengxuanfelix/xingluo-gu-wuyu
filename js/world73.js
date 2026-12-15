/* =========================================================
   world73.js —— FX7.3 规则层：番茄钟伴侣模式状态
   只写 world 独立字段 _fx73PomoMate，不碰 PartnerPresence / 番茄钟 P 对象；
   说话复用 PartnerPresence.say('pomodoro')，不发货币、不改好感。
   ========================================================= */
'use strict';

const FX73 = {
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  diag: { speaks:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  state(){
    const w = this.W();
    if (!w) return { on:false };
    let s = w._fx73PomoMate;
    if (!s || typeof s !== 'object'){ s = { on:false }; w._fx73PomoMate = s; }
    return s;
  },

  isOn(){ return this.state().on === true; },
  setOn(v){
    const s = this.state();
    s.on = !!v;
    return s.on;
  },

  /* 当前恋人：直接复用 PartnerPresence.who()，不新建选人状态 */
  who(){
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.who) return PartnerPresence.who();
    } catch(e){ this.diag.errors++; }
    return null;
  },

  hasMate(){ return !!this.who(); },

  /* 发言：force=true 保证每次都有回应（点看板娘/开始/完成时） */
  speak(cat){
    try {
      if (typeof PartnerPresence === 'undefined' || !PartnerPresence.say) return '';
      const text = PartnerPresence.say(cat || 'pomodoro', true);
      if (text) this.diag.speaks++;
      return text;
    } catch(e){ this.diag.errors++; return ''; }
  },

  /* 是否有两位恋人可切换（伴侣 + 歌姬） */
  canSwitch(){
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.both) return PartnerPresence.both();
    } catch(e){ this.diag.errors++; }
    return false;
  },
  switchMate(){
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.switchPick) return PartnerPresence.switchPick();
    } catch(e){ this.diag.errors++; }
    return null;
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    // 番茄完成时，若伴侣模式开则让恋人说一句（与 world7 既有 react 并存，互不干扰）
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('pomodoro', () => {
        try { if (this.isOn() && this.hasMate()) this.speak('pomodoro'); } catch(e){}
      });
    }
    return this._init;
  }
};

if (typeof window !== 'undefined') window.FX73 = FX73;
try { FX73.init(); } catch(e){}
