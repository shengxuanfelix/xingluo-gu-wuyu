/* =========================================================
   world53.js —— FX5.3「回响挑战」规则层
   只包冷/中频路径，不碰 FX29.rollDay 重入链。
   独立结算链：结晶走 FX33.crystalAdd，不复用 FX22.finishHook 的金币账。
   通关单向锁 a.cleared / echo.clearedDay 一概不动。
   ========================================================= */
'use strict';

const FX53 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX53_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  cfg(k, d){ const D = this.D(), c = (D && D.FX53_CFG) || {}; return c[k] === undefined ? d : c[k]; },

  /* 确定性随机：与 FX50 同款 FNV + 雪崩，禁 Math.random */
  hash(s){
    let h = 2166136261 >>> 0;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },

  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx53;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx53 = f; }
    if (typeof f.ring !== 'number' || !isFinite(f.ring)) f.ring = 0;
    if (typeof f.best !== 'number' || !isFinite(f.best)) f.best = 0;
    if (!Array.isArray(f.relics)) f.relics = [];
    if (typeof f.mode !== 'boolean') f.mode = false;
    if (typeof f.bet !== 'string') f.bet = '';
    /* 悬挂态自愈：mode=true 却没有有效赌注，只可能来自中途退出/强杀，
       不可能来自正常 start（start 必设 bet）。清掉它，避免下次普通局被误结算。 */
    if (f.mode && !this.betDef(f.bet)){ f.mode = false; f.settled = true; }
    if (typeof f.settled !== 'boolean') f.settled = false;
    if (typeof f.day !== 'number' || !isFinite(f.day)) f.day = 0;
    if (typeof f.crystalTotal !== 'number' || !isFinite(f.crystalTotal)) f.crystalTotal = 0;
    if (!Array.isArray(f.notices)) f.notices = [];
    return f;
  },

  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 解锁条件：主线第 12 层确实碎过（只读取历史痕迹，不改它） */
  unlocked(){
    const w = this.W(); if (!w) return false;
    try {
      const f = w.fx50 && w.fx50.echo;
      if (f && this.num(f.clearedDay, 0) > 0) return true;
    } catch(e){}
    try { const a = (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null; if (a && a.cleared) return true; } catch(e){}
    return false;
  },

  /* 主线通关本身给的第一件遗物：进入回响时若一件没有，挂一盏灯 */
  relicDef(id){ const D = this.D(), list = (D && D.FX53_RELICS) || []; return list.find(x => x.id === id) || null; },
  betDef(id){ const D = this.D(), list = (D && D.FX53_BETS) || []; return list.find(x => x.id === id) || null; },
  relicsForRing(ring){ const D = this.D(), list = (D && D.FX53_RELICS) || []; return list.slice(0, Math.max(0, Math.min(list.length, Math.floor(ring)))); },

  notice(msg){ const f = this.ensure(); if (f && msg){ f.notices.push(String(msg)); if (f.notices.length > 8) f.notices.shift(); } },

  /* ---------------- 开一局回响：只置标记与赌注，不发资源 ---------------- */
  start(betId){
    const f = this.ensure(); if (!f || !this.unlocked()) return { ok:false, msg:this.txt('locked') };
    const cap = Math.max(1, Math.floor(this.num(this.cfg('maxRing', 5), 5)));
    if (Math.floor(this.num(f.ring, 0)) >= cap) return { ok:false, msg:this.txt('ringDone') };
    if (f.day === this.day() && f.ring > 0) return { ok:false, msg:this.txt('dailyDone') };
    const bet = this.betDef(betId) || this.betDef('steady');
    f.mode = true;
    f.bet = bet ? bet.id : 'steady';
    f.settled = false;
    return { ok:true, bet:f.bet };
  },

  /* 本局是否已结算：finishHook 一局只走一次；失败也清 mode，不留悬挂态 */
  settle(win){
    const f = this.ensure(); if (!f || !f.mode || f.settled) return { skipped:true };
    f.settled = true;
    f.mode = false;
    /* 满环后不再发资源：即使绕过 start 直接调 settle 也只给只读回执 */
    const cap = Math.max(1, Math.floor(this.num(this.cfg('maxRing', 5), 5)));
    if (Math.floor(this.num(f.ring, 0)) >= cap){
      return { ok:false, done:true, crystal:0, ring:f.ring, msg:this.txt('ringDone') };
    }
    if (win !== true){
      return { ok:false, msg:this.txt('settleLose'), crystal:0, ring:f.ring };
    }
    /* 每日一环：结算入口自己也要拦，不能只靠 start。
       防止 mode 悬挂（bet 恰好有效）时普通局跨天再结算一次。 */
    if (this.num(f.day, 0) === this.day()){
      return { ok:false, done:true, crystal:0, ring:f.ring, msg:this.txt('dailyDone') };
    }
    const ring = Math.min(this.cfg('maxRing', 5), Math.floor(f.ring) + 1);
    f.ring = ring;
    f.best = Math.max(this.num(f.best, 0), ring);
    f.day = this.day();

    /* 每通一环先解锁遗物（独立常量，不进 ABYSS_RELICS）。
       必须排在结晶计算之前，否则本环刚拿到的遗物加要等下次才生效。 */
    let unlockedName = '';
    const earned = this.relicsForRing(ring);
    for (let i = 0; i < earned.length; i++){
      if (f.relics.indexOf(earned[i].id) < 0){
        f.relics.push(earned[i].id);
        unlockedName = earned[i].name;
      }
    }

    /* 结晶：基础 + 环数步进 + 赌注倍率 + 已解锁遗物的固定加成，全部取整 */
    const bet = this.betDef(f.bet) || {};
    let gain = this.num(this.cfg('crystalsPerRing', 12), 12) +
               (ring - 1) * this.num(this.cfg('ringCrystalStep', 4), 4);
    gain = gain * this.num(bet.crystalMul, 1);
    (f.relics || []).forEach(id => {
      const def = this.relicDef(id);
      if (def && def.mod && def.mod.crystalBonus) gain += this.num(def.mod.crystalBonus, 0);
    });
    gain = Math.max(0, Math.round(gain));

    /* 唯一发资源出口：结晶走 FX33，金币一分不碰 */
    try {
      const C = (typeof FX33 !== 'undefined') ? FX33 : null;
      if (C && typeof C.crystalAdd === 'function') C.crystalAdd(gain);
    } catch(e){}
    f.crystalTotal = this.num(f.crystalTotal, 0) + gain;

    /* 联动回响手账（FX5.4）：可选依赖，运行时才判存在，金币 0 */
    try {
      const J = (typeof FX54 !== 'undefined') ? FX54 : null;
      if (J && typeof J.recordLine === 'function') J.recordLine(ring, gain);
    } catch(e){}
    const msg = this.txt('settleWin', { n:ring, c:gain });
    this.notice(msg);
    if (unlockedName) this.notice(this.txt('relicUnlock', { n:unlockedName }));
    return { ok:true, crystal:gain, ring:ring, relic:unlockedName, msg:msg };
  },

  /* ---------------- mod 注入：把赌注 + 已解锁遗物叠进 FX22.mod() ---------------- */
  patchMod(){
    const A = (typeof FX22 !== 'undefined') ? FX22 : null;
    if (!A || typeof A.mod !== 'function' || A.mod._fx53Wrapped) return false;
    const self = this, prev = A.mod;
    const wrapped = function(){
      const m = prev.apply(this, arguments) || {};
      try {
        const f = self.ensure();
        if (f && f.mode){
          const apply = mod => {
            if (!mod) return;
            Object.keys(mod).forEach(k => {
              if (k === 'crystalBonus') return;
              if (k === 'nodes'){ if (typeof mod.nodes === 'number') m.nodes = (m.nodes || 3) + mod.nodes; return; }
              if (typeof m[k] === 'number' && typeof mod[k] === 'number') m[k] = m[k] * mod[k];
            });
          };
          const bet = self.betDef(f.bet);
          if (bet) apply(bet.mod);
          (f.relics || []).forEach(id => { const def = self.relicDef(id); if (def) apply(def.mod); });
        }
      } catch(e){}
      return m;
    };
    this.keep(wrapped, prev);
    wrapped._fx53Wrapped = true;
    A.mod = wrapped;
    return true;
  },

  /* 独立结算：包在 FX22.finishHook 外层，回响局改走自己的结算链，
     原链照跑（层数/战斗状态照常推进），只在结尾补一次回响奖励。 */
  patchFinishHook(){
    const A = (typeof FX22 !== 'undefined') ? FX22 : null;
    if (!A || typeof A.finishHook !== 'function' || A.finishHook._fx53Wrapped) return false;
    const self = this, prev = A.finishHook;
    const wrapped = function(win){
      const inEcho = (function(){ try { const f = self.ensure(); return !!(f && f.mode); } catch(e){ return false; } })();
      let out = null;
      try { out = prev.call(this, win); } catch(e){}
      if (inEcho){
        try { self.settle(win === true); } catch(e){}
      }
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx53Wrapped = true;
    A.finishHook = wrapped;
    return true;
  },

  /* ---------------- 坏档取回：只读 localStorage 里的 .broken ---------------- */
  brokenRaw(){
    try {
      const key = (typeof SAVE_KEY !== 'undefined') ? SAVE_KEY : 'petfarm_save_v5';
      return localStorage.getItem(key + '.broken') || '';
    } catch(e){ return ''; }
  },
  restoreBroken(){
    const raw = this.brokenRaw(); if (!raw) return { ok:false, msg:this.txt('restoreNone') };
    try {
      const key = (typeof SAVE_KEY !== 'undefined') ? SAVE_KEY : 'petfarm_save_v5';
      localStorage.setItem(key, raw);
      return { ok:true, msg:this.txt('restoreDone') };
    } catch(e){ return { ok:false, msg:this.txt('restoreNone') }; }
  },

  init(){
    const r = {};
    ['patchMod','patchFinishHook'].forEach(k => { try { r[k] = !!this[k](); } catch(e){ r[k] = false; } });
    try { this.ensure(); } catch(e){}
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX53 = FX53;
try { FX53.init(); } catch(e){}
