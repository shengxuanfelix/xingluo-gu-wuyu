/* =========================================================
   world74.js —— FX7.4 伴侣模式规则扩展（纯读+包装，零经济改动）
   1) 把彩蛋恋人（七海）纳入 PartnerPresence.who()，并让彩蛋/剧院成为重心
   2) 包装 FX73.who/speak/canSwitch/switchMate，保持既有调用方不变
   3) 只新增独立字段 w._fx74Pick，不改 world7/world34/world39 的恋人状态
   ========================================================= */
'use strict';

const FX74 = {
  diag: { wraps:0, errors:0, speaks:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 彩蛋恋人是否已确立（告白/结婚，与七海既有红线一致） */
  eggIsMate(){
    try {
      if (typeof FX38 === 'undefined') return false;
      return !!( (FX38.isLover && FX38.isLover()) || (FX38.isMarried && FX38.isMarried()) );
    } catch(e){ this.diag.errors++; return false; }
  },

  /* 彩蛋恋人档案：复用 FX38_NANAMI 数据，不新建表、不进任何硬断言表 */
  eggWho(){
    if (!this.eggIsMate()) return null;
    try {
      const D = DATA.FX38_NANAMI || {};
      const married = (typeof FX38 !== 'undefined' && FX38.isMarried) ? FX38.isMarried() : false;
      const T = DATA.FX74_TEXT || {};
      const hearts = (typeof FX38 !== 'undefined' && FX38.hearts) ? FX38.hearts() : 0;
      const affMax = (typeof FX38 !== 'undefined' && FX38.affMax) ? FX38.affMax() : 100;
      const perHeart = (typeof FX38 !== 'undefined' && FX38.perHeart) ? FX38.perHeart() : 10;
      return {
        kind:'egg', id: D.id || 'chiaki', name: D.name || '七海千秋',
        emoji: D.emoji || '🎮', color: D.color || '#E7A6B8',
        hearts: hearts, max: Math.max(1, Math.floor(affMax / Math.max(1, perHeart))),
        status: married ? (T.eggWife || '妻子') : (T.eggLover || '恋人'),
        homeStatus: T.eggStatus || '', def: D
      };
    } catch(e){ this.diag.errors++; return null; }
  },

  /* 可用恋人来源（重心顺序：egg > diva > npc） */
  sources(){
    const out = [];
    const e = this.eggWho(); if (e) out.push(e);
    const w = this.W();
    if (w){
      try {
        if (w.divaPartner && typeof PartnerPresence !== 'undefined' && PartnerPresence.divaWho){
          const d = PartnerPresence.divaWho(w.divaPartner);
          if (d){ d.homeStatus = (DATA.FX74_TEXT||{}).divaStatus || ''; out.push(d); }
        }
        if (w.partner && typeof DATA !== 'undefined' && DATA.ROMANCE){
          const def = DATA.ROMANCE.find(r => r.id === w.partner);
          if (def && typeof Romance !== 'undefined'){
            const rec = Romance.rec(w.partner);
            out.push({ kind:'npc', id:def.id, name:def.name, emoji:def.emoji,
              color:def.color || '#e8a13a', hearts:rec.hearts, max:Romance.maxHearts(def.id), status:'伴侣', def:def, rec:rec });
          }
        }
      } catch(e){ this.diag.errors++; }
    }
    return out;
  },

  /* 当前选中来源：_fx74Pick 为空时按重心顺序取第一位 */
  current(){
    const w = this.W();
    const list = this.sources();
    if (!list.length) return null;
    const pick = w ? w._fx74Pick : '';
    if (pick){
      const hit = list.find(p => p.kind === pick);
      if (hit) return hit;
    }
    return list[0];
  },

  /* 彩蛋恋人说话：复用七海既有台词池，零副作用地取一句 */
  eggLine(){
    try {
      if (typeof FX38 === 'undefined' || !FX38.talkPool) return '';
      const pool = FX38.talkPool();
      if (!pool || !pool.length) return '';
      const day = (typeof state !== 'undefined' && state.day) ? state.day : 1;
      const idx = Math.abs((day * 7 + (FX74.diag.speaks || 0)) % pool.length);
      let line = pool[idx];
      if (typeof PlayerName !== 'undefined' && PlayerName.fill) line = PlayerName.fill(line);
      return line || '';
    } catch(e){ this.diag.errors++; return ''; }
  },

  /* 一次性包装：PartnerPresence.who/line 保持全局接口，FX73 自动受益 */
  init(){
    if (this._init) return this._init;
    this._init = true;

    /* 1) 包装全局 PartnerPresence.who：彩蛋优先，其次原逻辑 */
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.who && !PartnerPresence.who._fx74Wrapped){
        const prev = PartnerPresence.who;
        const wrapped = function(){
          try {
            const cur = FX74.current();
            if (cur) return cur;
          } catch(e){}
          return prev.apply(this, arguments);
        };
        wrapped._fx74Wrapped = true;
        wrapped._fx74Prev = prev;
        this.inherit(wrapped, prev);
        PartnerPresence.who = wrapped;
        this.diag.wraps++;
      }
    } catch(e){ this.diag.errors++; }

    /* 2) 包装 PartnerPresence.line：彩蛋用七海台词池，其它原样 */
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.line && !PartnerPresence.line._fx74Wrapped){
        const prevLine = PartnerPresence.line;
        const wrappedLine = function(cat){
          try {
            const p = (FX74.current && FX74.current()) || null;
            if (p && p.kind === 'egg'){
              const line = FX74.eggLine();
              if (line) return line;
            }
          } catch(e){}
          return prevLine.apply(this, arguments);
        };
        wrappedLine._fx74Wrapped = true;
        wrappedLine._fx74Prev = prevLine;
        this.inherit(wrappedLine, prevLine);
        PartnerPresence.line = wrappedLine;
        this.diag.wraps++;
      }
    } catch(e){ this.diag.errors++; }

    /* 3) 包装 FX73.speak：彩蛋时计数走自己的诊断（仍调 PartnerPresence.say，统一气泡） */
    try {
      if (typeof FX73 !== 'undefined' && FX73.speak && !FX73.speak._fx74Wrapped){
        const prevSpeak = FX73.speak;
        const wrappedSpeak = function(cat){
          const r = prevSpeak.apply(this, arguments);
          if (r) FX74.diag.speaks++;
          return r;
        };
        wrappedSpeak._fx74Wrapped = true;
        this.inherit(wrappedSpeak, prevSpeak);
        FX73.speak = wrappedSpeak;
        this.diag.wraps++;
      }
    } catch(e){ this.diag.errors++; }

    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX74 = FX74;
try { FX74.init(); } catch(e){}
