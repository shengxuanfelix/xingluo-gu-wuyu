/* =========================================================
   world78.js —— FX7.8 上线前规则/时间边界修复
   1) 宠物秀把金币奖励数写进爪印币，重复发放
   2) 加入会员清空当日限购计数，同日可再买一轮
   3) 宠物秀「下一次日期」与实际可参赛日口径不一致
   4) 短时离线重置 dayStart，日内进度被吞
   5) 系统时钟回拨让游戏日冻结、时钟出现负数
   只包装冷路径与全局入口，不改旧层、不碰硬断言表。
   ========================================================= */
'use strict';

const FX78 = {
  diag: { petCoinRestores:0, boughtKept:0, nextFixed:0, dayStartFixed:0, clockFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx78Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },

  /* 1) 宠物秀：只保留金币/经验/送狗，撤销同数额的爪印币 */
  patchShow(){
    try {
      if (typeof Pets === 'undefined' || typeof Pets.show !== 'function' || Pets.show._fx78Wrapped) return;
      const prev = Pets.show;
      const wrapped = function(){
        const w = FX78.W();
        const before = w ? (Number(w.petCoins) || 0) : 0;
        const r = prev.apply(this, arguments);
        try {
          if (w && (Number(w.petCoins) || 0) !== before){
            w.petCoins = before;
            FX78.diag.petCoinRestores++;
          }
        } catch(e){ FX78.diag.errors++; }
        return r;
      };
      this.install(Pets, 'show', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 2) 会员：折扣与多一格照旧，当日已购数量不清零 */
  patchMember(){
    try {
      if (typeof Market === 'undefined' || typeof Market.joinMember !== 'function' || Market.joinMember._fx78Wrapped) return;
      const prev = Market.joinMember;
      const wrapped = function(){
        const w = FX78.W();
        const bought = (w && w.shop && w.shop.boughtToday && typeof w.shop.boughtToday === 'object')
          ? Object.assign({}, w.shop.boughtToday) : null;
        const r = prev.apply(this, arguments);
        try {
          if (bought && w.shop){
            w.shop.boughtToday = bought;
            FX78.diag.boughtKept++;
          }
        } catch(e){ FX78.diag.errors++; }
        return r;
      };
      this.install(Market, 'joinMember', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 3) 下次参赛日按 lastDay + interval，与 can 判定同口径 */
  patchShowInfo(){
    try {
      if (typeof Pets === 'undefined' || typeof Pets.showInfo !== 'function' || Pets.showInfo._fx78Wrapped) return;
      const prev = Pets.showInfo;
      const wrapped = function(){
        const r = prev.apply(this, arguments);
        try {
          if (r && DATA.PET_SHOW){
            const w = FX78.W();
            r.nextDay = ((w && w.petShow && w.petShow.lastDay) || 0) + DATA.PET_SHOW.interval;
            FX78.diag.nextFixed++;
          }
        } catch(e){ FX78.diag.errors++; }
        return r;
      };
      this.install(Pets, 'showInfo', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 4) 短时离线：< 1 个游戏日不跑 advanceDay，但日内余数要还给 dayStart */
  patchLoad(){
    try {
      if (typeof load !== 'function' || load._fx78Wrapped) return;
      const prev = load;
      const wrapped = function(){
        let rem = null;
        try {
          const raw = localStorage.getItem(SAVE_KEY);
          if (raw){
            const s = JSON.parse(raw);
            const lt = Number(s.lastTick);
            const now = Date.now();
            if (isFinite(lt) && lt > 0 && lt <= now){
              const elapsed = now - lt;
              if (elapsed > 0 && elapsed < DAY_MS) rem = elapsed;
            }
          }
        } catch(e){}
        try {
          return prev.apply(this, arguments);
        } finally {
          try {
            if (rem !== null && state && typeof state.dayStart === 'number'){
              state.dayStart = Date.now() - rem;
              FX78.diag.dayStartFixed++;
            }
          } catch(e){ FX78.diag.errors++; }
        }
      };
      this.install(globalThis, 'load', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  /* 5) 时钟回拨：dayStart 落在未来时拉回当前，避免日切停摆与负数时钟 */
  patchGameTick(){
    try {
      if (typeof gameTick !== 'function' || gameTick._fx78Wrapped) return;
      const prev = gameTick;
      const wrapped = function(){
        try {
          if (state && typeof state.dayStart === 'number' && state.dayStart > Date.now()){
            state.dayStart = Date.now();
            state.clockMin = 360;
            FX78.diag.clockFixed++;
          }
        } catch(e){ FX78.diag.errors++; }
        return prev.apply(this, arguments);
      };
      this.install(globalThis, 'gameTick', wrapped, '_fx78Wrapped');
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchShow();
    this.patchMember();
    this.patchShowInfo();
    this.patchLoad();
    this.patchGameTick();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX78 = FX78;
try { FX78.init(); } catch(e){}
