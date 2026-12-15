/* =========================================================
   world77.js —— FX7.7 重复发放修复（纯规则包装，零新内容）
   1) 饭馆收摊小费：tip() 清空 orders 后 refreshOrders() 立刻补齐，
      同一现实日可反复领小费。按现实日加一次闸。
   2) 待办经验回滚：world64 重勾选不给经验，取消却每次都扣 3，
      反复勾选会吞经验。用独立账本只回滚一次。
   只包装冷路径，不改旧层、不发额外货币、不碰硬断言表。
   ========================================================= */
'use strict';

const FX77 = {
  diag: { tipBlocked:0, tipPaid:0, expRestored:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  dayKey(){
    try { if (typeof Season !== 'undefined' && Season.today) return Season.today().key; } catch(e){}
    return '';
  },

  patchTip(){
    try {
      if (typeof Diner === 'undefined' || typeof Diner.tip !== 'function' || Diner.tip._fx77Wrapped) return;
      const prev = Diner.tip;
      const wrapped = function(){
        try {
          const w = FX77.W();
          const key = FX77.dayKey();
          if (!w || !key) return prev.apply(this, arguments);
          const orders = w.diner && w.diner.orders;
          const canPay = !!(orders && orders.length && orders.every(o => o && o.done));
          if (!canPay || w._fx77TipDay === key){
            FX77.diag.tipBlocked++;
            if (typeof toast === 'function') toast(w._fx77TipDay === key ? '🧾 今天的小费已经领过了' : '先把今天的单子做完');
            return false;
          }
          w._fx77TipDay = key;
          try {
            const r = prev.apply(this, arguments);
            FX77.diag.tipPaid++;
            return r;
          } catch(e){
            // 发放失败时归还领取权，别把玩家锁死在当天
            if (w._fx77TipDay === key) delete w._fx77TipDay;
            throw e;
          }
        } catch(e){ FX77.diag.errors++; return false; }
      };
      wrapped._fx77Wrapped = true;
      wrapped._fx77Prev = prev;
      this.inherit(wrapped, prev);
      Diner.tip = wrapped;
      this.diag.wraps++;
    } catch(e){ this.diag.errors++; }
  },

  patchTodo(){
    try {
      if (typeof toggleTodo !== 'function' || toggleTodo._fx77Wrapped) return;
      const prev = toggleTodo;
      const wrapped = function(id){
        let t = null, wasDone = false, wasRewarded = false, expBefore = 0;
        try {
          if (state && Array.isArray(state.todos)) t = state.todos.find(x => x && x.id === id);
          if (!t) return prev.apply(this, arguments);
          wasDone = !!t.done;
          wasRewarded = !!t.rewarded;
          expBefore = Number(state.exp) || 0;
        } catch(e){ return prev.apply(this, arguments); }
        const r = prev.apply(this, arguments);
        try {
          const w = FX77.W();
          if (!w) return r;
          if (!w._fx77TodoExp || typeof w._fx77TodoExp !== 'object') w._fx77TodoExp = {};
          const paid = w._fx77TodoExp[id] === true;
          if (!wasDone && t.done && !wasRewarded){
            // 首次完成：原函数刚发过 3 点经验，登记为「尚未回滚」
            w._fx77TodoExp[id] = true;
          } else if (wasDone && !t.done && wasRewarded){
            if (paid){
              // 第一次取消：world64 扣的 3 点就是本次发放的回滚
              w._fx77TodoExp[id] = false;
            } else {
              // 再次取消：经验早已回滚，world64 又扣了一次，补回来
              state.exp = expBefore;
              FX77.diag.expRestored++;
            }
          }
        } catch(e){ FX77.diag.errors++; }
        return r;
      };
      wrapped._fx77Wrapped = true;
      wrapped._fx77Prev = prev;
      this.inherit(wrapped, prev);
      try { globalThis.toggleTodo = wrapped; }
      catch(e){ try { toggleTodo = wrapped; } catch(e2){ this.diag.errors++; } }
      this.diag.wraps++;
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchTip();
    this.patchTodo();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX77 = FX77;
try { FX77.init(); } catch(e){}
