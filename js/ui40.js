/* =========================================================
   ui40.js —— FX4.0「交割」界面层 UI40
   只追加，不改任何既有渲染：
     · 包 UI29.exchangeHTML  → 钱袋 / 交割 / 柜台底下的话
     · 包 UI38.netcafeHTML   → 靠窗那张桌
     · 包 UI15.prepHTML      → 远征手记
   不复用别人的播片外壳，不新增场景、NPC、立绘。
   加载顺序：ui39.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI40 = {
  R(){ return (typeof FX40 !== 'undefined') ? FX40 : null; },
  F(){ return (typeof FX29 !== 'undefined') ? FX29 : null; },
  S(){ return (typeof FX39 !== 'undefined') ? FX39 : null; },
  C(){ return (typeof UI38 !== 'undefined') ? UI38 : null; },
  V(){ return (typeof UI15 !== 'undefined') ? UI15 : null; },
  E(){ return (typeof UI29 !== 'undefined') ? UI29 : null; },
  U(){ return (typeof UI !== 'undefined') ? UI : null; },
  D(){ return (typeof DATA !== 'undefined') ? DATA : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },
  txt(k, d){ const R = this.R(); return R ? R.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const R = this.R(); return R ? R.fmt(k, v, d) : (d || ''); },
  b(act, label, id, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '">' + this.esc(label) + '</button>';
  },
  refresh(){
    try { const U = this.U(); if (U && typeof U.renderWorld === 'function') U.renderWorld(true); } catch(e){}
  },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },
  keep(dst, src){
    const R = this.R();
    if (R && typeof R.keep === 'function') return R.keep(dst, src);
    if (!src || !dst) return dst;
    ['_fx21Wrapped','_fx29Wrapped','_fx30Wrapped','_fx31Wrapped','_fx33','_fx34',
     '_fx35','_fx36Wrapped','_fx37','_fx38Wrapped','_fx39Wrapped']
      .forEach(k => { if (src[k] !== undefined) dst[k] = src[k]; });
    return dst;
  },

  /* ---------------- 交易所：钱袋 ---------------- */
  walletHTML(){
    const R = this.R(); if (!R) return '';
    const d = R.todayFlow();
    let h = '<div class="card fx40-wallet">';
    h += '<div class="card-t">🪙 ' + this.esc(this.txt('walletTitle', '钱袋')) +
      '<span class="fx40-tag">' + this.esc(String(R.coins())) + ' 🪙</span></div>';
    if (!d.count){
      h += '<div class="fx40-line">' + this.esc(this.txt('walletFlat', '')) + '</div>';
    } else {
      h += '<div class="fx40-line">' + this.esc(this.fmt('walletDay', { in:d.in, out:d.out }, '')) + '</div>';
      h += '<div class="fx40-net ' + (d.net >= 0 ? 'up' : 'down') + '">' +
        this.esc(d.net >= 0 ? this.fmt('walletNetUp', { n:d.net }, '')
                            : this.fmt('walletNetDown', { n:-d.net }, '')) + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 交易所：交割 ---------------- */
  settleHTML(){
    const R = this.R(); if (!R) return '';
    if (!R.cfg('sameDaySettle', true)) return '';
    const f = R.ensure();
    let h = '<div class="card fx40-settle">';
    h += '<div class="card-t">🧾 ' + this.esc(this.txt('settleTitle', '交割')) +
      '<span class="fx40-tag">' + this.esc(this.txt('settleTag', '当日')) + '</span></div>';
    h += '<div class="fx40-line">' + this.esc(this.txt('settleLine', '')) + '</div>';
    if (f && this.num(f.settled, 0) > 0)
      h += '<div class="fx40-foot">今天按买价退过 ' + this.num(f.settled, 0) + ' 股。</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 交易所：柜台底下的话 ---------------- */
  tipHTML(){
    const R = this.R(); if (!R) return '';
    const asked = R.tipAsked();
    let h = '<div class="card fx40-tip">';
    h += '<div class="card-t">🫖 ' + this.esc(this.txt('tipTitle', '柜台底下的话')) + '</div>';
    if (!asked){
      h += '<div class="fx40-line">' + this.esc(this.txt('tipNone', '')) + '</div>';
      h += '<div class="fx40-btns">' + this.b('fx40AskTip', this.txt('tipAsk', '再问一句'), '', 'gold') + '</div>';
    } else {
      const t = R.tip();
      h += '<div class="fx40-tip-head">' + this.esc(this.txt('tipHead', '')) + '</div>';
      h += '<div class="fx40-tip-line" data-tw>' + this.esc(t ? t.line : this.txt('tipNone', '')) + '</div>';
      h += '<div class="fx40-foot">' + this.esc(this.txt('tipAsked', '')) + '</div>';
    }
    h += '</div>';
    return h;
  },
  exchangeExtraHTML(){
    let out = '';
    try { out += this.walletHTML(); } catch(e){}
    try { out += this.settleHTML(); } catch(e){}
    try { out += this.tipHTML(); } catch(e){}
    return out;
  },

  /* ---------------- 网吧：靠窗那张桌 ---------------- */
  cafeHTML(){
    const R = this.R(); if (!R) return '';
    const ev = R.cafeEvent();
    let h = '<div class="card fx40-cafe">';
    h += '<div class="card-t">🪟 ' + this.esc(this.txt('cafeTitle', '靠窗那张桌')) + '</div>';
    h += '<div class="fx40-line" data-tw>' +
      this.esc(ev ? R.cafeWhisper() : this.txt('cafeNone', '')) + '</div>';
    if (ev){
      h += '<div class="fx40-btns">' +
        this.b('fx40CafeSit', this.txt('cafeServe', '去坐一会儿'), ev.id, 'gold') + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 深渊：远征手记 ---------------- */
  abyssHTML(){
    const R = this.R(); if (!R) return '';
    const x = R.abyssRecap();
    let h = '<div class="card fx40-abyss">';
    h += '<div class="card-t">📓 ' + this.esc(this.txt('abyssTitle', '远征手记')) + '</div>';
    if (!x.best && !x.runs){
      h += '<div class="fx40-line">' + this.esc(this.txt('abyssNever', '')) + '</div>';
    } else {
      h += '<div class="fx40-rows">';
      if (x.best) h += '<div class="fx40-r">' + this.esc(this.fmt('abyssBest', { n:x.best }, '')) + '</div>';
      if (x.last && x.last.floor) h += '<div class="fx40-r">' +
        this.esc(this.fmt('abyssLast', { n:x.last.floor }, '')) + '</div>';
      if (x.runs) h += '<div class="fx40-r">' + this.esc(this.fmt('abyssRuns', { n:x.runs }, '')) + '</div>';
      h += '</div>';
      h += '<div class="fx40-foot" data-tw>' + this.esc(x.line || this.txt('abyssFresh', '')) + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 挂载 ---------------- */
  patchExchange(){
    const E = this.E();
    if (!E || typeof E.exchangeHTML !== 'function' || E.exchangeHTML._fx40Wrapped) return false;
    const self = this, prev = E.exchangeHTML, orig = prev.bind(E);
    const wrapped = function(){
      let base = '';
      try { base = String(orig()); } catch(e){ base = ''; }
      try { return base + self.exchangeExtraHTML(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx40Wrapped = true;
    E.exchangeHTML = wrapped;
    return true;
  },
  patchCafe(){
    const C = this.C();
    if (!C || typeof C.netcafeHTML !== 'function' || C.netcafeHTML._fx40Wrapped) return false;
    const self = this, prev = C.netcafeHTML, orig = prev.bind(C);
    const wrapped = function(){
      let base = '';
      try { base = String(orig()); } catch(e){ base = ''; }
      try { return base + self.cafeHTML(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx40Wrapped = true;
    C.netcafeHTML = wrapped;
    return true;
  },
  patchAbyss(){
    const V = this.V();
    if (!V || typeof V.prepHTML !== 'function' || V.prepHTML._fx40Wrapped) return false;
    const self = this, prev = V.prepHTML, orig = prev.bind(V);
    const wrapped = function(){
      let base = '';
      try { base = String(orig()); } catch(e){ base = ''; }
      try { return base + self.abyssHTML(); } catch(e){ return base; }
    };
    this.keep(wrapped, prev);
    wrapped._fx40Wrapped = true;
    V.prepHTML = wrapped;
    return true;
  },

  /* ---------------- 动作 ---------------- */
  installActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this, A = U.actions;
    if (A.fx40AskTip && A.fx40AskTip._fx40) return true;
    A.fx40AskTip = function(){
      const R = self.R(); if (!R) return false;
      const r = R.askTip();
      if (!r.ok){ if (r.msg) self.toast(r.msg); }
      self.refresh();
      return true;
    };
    A.fx40AskTip._fx40 = true;
    A.fx40CafeSit = function(id){
      const R = self.R(); if (!R) return false;
      const ev = R.cafeEvent();
      if (ev && A.fx39Event){ A.fx39Event(String(id || ev.id || '')); return true; }
      self.toast(self.txt('cafeSat', ''));
      self.refresh();
      return true;
    };
    A.fx40CafeSit._fx40 = true;
    return true;
  },

  init(){
    const r = { exchange:false, cafe:false, abyss:false, actions:false };
    try { r.exchange = this.patchExchange(); } catch(e){ console.error('[ui40 exchange]', e); }
    try { r.cafe = this.patchCafe(); } catch(e){ console.error('[ui40 cafe]', e); }
    try { r.abyss = this.patchAbyss(); } catch(e){ console.error('[ui40 abyss]', e); }
    try { r.actions = this.installActions(); } catch(e){ console.error('[ui40 actions]', e); }
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI40 = UI40;
try { UI40.init(); } catch(e){ console.error('[UI40 init]', e); }
