/* =========================================================
   world44.js —— FX4.4「图鉴里程碑」规则层
   无 DOM。只做四件事：
   1) 算完成度（按 DATA.collectTotal，基数修好后这个分母是可达的）
   2) 玩家跨过档位就发金币，一天最多结算一次扫描
   3) 已发档位记在 w.fx44.claimed，旧档进来自动补默认值
   4) 挂一个渲染后钩子做被动结算，不用玩家手动领
   ========================================================= */
'use strict';

const FX44 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  cfg(){ const D = this.D(); return (D && D.FX44_CFG) || {}; },
  txt(k, d){
    const D = this.D(); const t = (D && D.FX44_TEXTS) || {};
    return t[k] === undefined ? (d || '') : t[k];
  },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  day(){ try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state) ? state.day : 1) || 1)); } catch(e){ return 1; } },

  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx44 || typeof w.fx44 !== 'object' || Array.isArray(w.fx44)) w.fx44 = {};
    const f = w.fx44;
    if (!f.claimed || typeof f.claimed !== 'object' || Array.isArray(f.claimed)) f.claimed = {};
    if (typeof f.lastPct !== 'number') f.lastPct = -1;
    return f;
  },

  tiers(){
    const list = this.cfg().tiers;
    return Array.isArray(list) ? list : [];
  },
  total(){
    const D = this.D();
    const n = this.num(D && D.collectTotal, 0);
    return Math.max(1, Math.floor(n));
  },
  found(){
    try { return Math.max(0, Math.floor(this.num(World.foundCount(), 0))); } catch(e){ return 0; }
  },
  pct(){
    const p = Math.floor(this.found() * 100 / this.total());
    return Math.max(0, Math.min(100, p));
  },
  /* 已达成但还没发的档位，按 pct 升序 */
  pending(){
    const f = this.ensure(); if (!f) return [];
    const p = this.pct();
    return this.tiers().filter(t => t && this.num(t.pct, 101) <= p && !f.claimed[String(t.key)])
      .sort((a, b) => this.num(a.pct, 0) - this.num(b.pct, 0));
  },
  /* 被动结算：跨档就发钱并留一行字。返回这次发出去的档位 */
  check(){
    const f = this.ensure(); if (!f) return [];
    const p = this.pct();
    if (p === f.lastPct) return [];          // 没变化，连遍历都省了
    f.lastPct = p;
    const out = [];
    let guard = 0;
    while (guard++ < 8){
      const list = this.pending();
      if (!list.length) break;
      const t = list[0];
      const key = String(t.key);
      const coins = Math.max(0, Math.floor(this.num(t.coins, 0)));
      try {
        if (coins && typeof state !== 'undefined' && state)
          state.coins = this.num(state.coins, 0) + coins;
      } catch(e){ console.warn('[fx44 claim]', e); break; }
      f.claimed[key] = this.day();
      out.push({ key:key, name:t.name || '', pct:this.num(t.pct, 0), coins:coins });
    }
    out.forEach(r => {
      try {
        if (typeof toast === 'function')
          toast('🏛 ' + this.fmt('toastHead', { pct:r.pct, name:r.name }, '') + ' · ' +
                this.fmt('toastCoins', { coins:r.coins }, ''));
        if (typeof Sound !== 'undefined' && Sound && Sound.play) Sound.play('level');
      } catch(e){}
    });
    return out;
  },
  /* 已发的短信用 key 取文案；没有就空串，别让 UI 出现「line100」这种原文 */
  lineOf(key){
    const map = { t25:'line25', t50:'line50', t75:'line75', t100:'line100' };
    return this.txt(map[String(key)] || '', '');
  },
  letters(){
    const f = this.ensure(); if (!f) return [];
    return this.tiers().filter(t => t && f.claimed[String(t.key)])
      .map(t => ({ key:String(t.key), name:t.name || '', pct:this.num(t.pct, 0),
                   line:this.lineOf(t.key) }));
  },

  /* 渲染后被动结算。包 UI.renderWorld，改完照常回原值。 */
  install(){
    if (typeof UI === 'undefined' || !UI || typeof UI.renderWorld !== 'function') return false;
    if (UI.renderWorld._fx44Wrapped) return true;
    const prev = UI.renderWorld, orig = prev.bind(UI), self = this;
    const wrapped = function(){
      const r = orig.apply(UI, arguments);
      try { self.check(); } catch(e){ console.warn('[fx44 check]', e); }
      return r;
    };
    /* 继承历史包装标记。别的层断言的是「最外层还带着我的标记」，
       不继承的话 regression40 的 B.renderWrapped 会红。 */
    Object.keys(prev).forEach(k => { if (k.indexOf('_fx') === 0) wrapped[k] = prev[k]; });
    wrapped._fx44Wrapped = true;
    wrapped._fx44Orig = orig;
    UI.renderWorld = wrapped;
    return true;
  }
};

if (typeof window !== 'undefined') window.FX44 = FX44;
