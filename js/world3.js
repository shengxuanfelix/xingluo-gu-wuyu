/* =========================================================
   world3.js —— 节气 / 自然天气 / 现实节日 引擎
   ---------------------------------------------------------
   · 节气与节日按「真实公历日期」判定（今天冬至，游戏里就是冬至）
   · 天气按「游戏日」推进时重抽，但概率表由真实季节决定
   · 所有加成通过 Season.xxx() 汇总，供种植/收获/挖矿/钓鱼/加工读取
   ========================================================= */
'use strict';

const Season = {

  /* ---------- 真实日期 ---------- */
  today(d){
    const t = d || new Date();
    const y = t.getFullYear(), m = t.getMonth() + 1, day = t.getDate();
    const md = (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
    return { y, m, d:day, md, key: y + '-' + md, month:m };
  },
  realSeason(t){
    // 按「当前节气」判定：立春才算春、立冬就入冬，比按月份切更贴近农时
    const term = this.termOn(t || this.today());
    return typeof term.season === 'number' ? term.season : 0;
  },

  /* ---------- 节气 ---------- */
  termOn(t){
    const T = DATA.SOLAR_TERMS;
    // 从后往前找第一个 from <= 今天的；1 月 1—4 日归上一年的大寒/冬至
    let hit = null;
    for (let i = 0; i < T.length; i++){
      const f = T[i].from;
      if (t.m > f[0] || (t.m === f[0] && t.d >= f[1])) hit = T[i];
    }
    return hit || T[T.length - 1];
  },
  term(t){ return this.termOn(t || this.today()); },
  termProgress(t){
    const tt = t || this.today();
    const T = DATA.SOLAR_TERMS;
    const cur = this.termOn(tt), idx = T.indexOf(cur);
    const next = T[(idx + 1) % T.length];
    return { cur, next, idx };
  },

  /* ---------- 现实节日 ---------- */
  lunarDate(festId, y){
    const table = DATA.LUNAR_DATES[y] || DATA.LUNAR_DATES[2026];
    return table[festId] || null;
  },
  festivalOn(t){
    const tt = t || this.today();
    const md = tt.md;
    // 先找公历固定节日（带 span 的连庆几天）
    for (const f of DATA.REAL_FESTIVALS){
      if (!f.date) continue;
      if (f.date === md) return f;
      if (f.span){
        const [fm, fd] = f.date.split('-').map(Number);
        for (let k = 1; k < f.span; k++){
          const dd = new Date(tt.y, fm - 1, fd + k);
          const s = (dd.getMonth() + 1 < 10 ? '0' : '') + (dd.getMonth() + 1) + '-' +
                    (dd.getDate() < 10 ? '0' : '') + dd.getDate();
          if (s === md) return f;
        }
      }
    }
    // 再找农历节日
    for (const f of DATA.REAL_FESTIVALS){
      if (!f.lunar) continue;
      if (this.lunarDate(f.lunar, tt.y) === md) return f;
    }
    return null;
  },
  festival(t){ return this.festivalOn(t); },

  /* ---------- 天气 ---------- */
  pickWeather(){
    const t = this.today();
    const s = this.realSeason(t);
    const list = DATA.WEATHERS;
    let total = 0;
    list.forEach(w => total += (w.w[s] || 0));
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++){
      r -= (list[i].w[s] || 0);
      if (r <= 0) return list[i].id;
    }
    return 'sun';
  },
  isWet(w){ const d = DATA.weatherById(w); return !!(d && d.wet); },
  weather(t){ return DATA.weatherById(t || state.weather); },
  weatherName(w){ return DATA.weatherById(w).name; },
  forecast(){ return World.w().season && World.w().season.tomorrow || 'sun'; },
  appClass(){
    const w = state.weather;
    if (w === 'fog') return 'wx-fog';
    if (w === 'snow' || w === 'hail') return 'wx-snow';
    if (w === 'storm') return 'wx-storm';
    if (w === 'rainbow') return 'wx-rainbow';
    return '';
  },
  cropTag(c){
    if (!c.seasons || !c.seasons.length) return '四季';
    const s = this.realSeason(this.today());
    const names = ['春','夏','秋','冬'];
    const ok = c.seasons.indexOf(s) >= 0;
    return (ok ? '当令' : '非当令') + ' · ' + c.seasons.map(x => names[x]).join('');
  },
  cropInSeason(c){
    if (!c.seasons || !c.seasons.length) return true;
    return c.seasons.indexOf(this.realSeason(this.today())) >= 0;
  },

  /* ---------- 加成汇总 ---------- */
  _parts(){
    const t = this.today();
    return { term:this.termOn(t), wx:this.weather(state.weather), fest:this.festivalOn(t) };
  },
  buffVal(kind){
    const list = (World.w().buffs || []).filter(b => b.kind === kind && b.until > Date.now());
    return list.reduce((s, b) => s + b.val, 0);
  },
  growBonus(){
    const p = this._parts();
    let n = (p.term.effect.grow || 0) + (p.wx.grow || 0);
    if (p.fest && p.fest.effect === 'grow') n += p.fest.val;
    return n;
  },
  saleMul(){
    const p = this._parts();
    let m = 1 + (p.term.effect.sale || 0) + (p.wx.sale || 0);
    if (p.fest && p.fest.effect === 'sale') m += p.fest.val;
    m += this.buffVal('sale');
    return Math.max(0.5, m);
  },
  fishBonus(){
    const p = this._parts();
    let n = (p.term.effect.fish || 0) + (p.wx.fish || 0);
    if (p.fest && p.fest.effect === 'fish') n += p.fest.val;
    return n + this.buffVal('fish');
  },
  mineBonus(){
    const p = this._parts();
    let n = (p.term.effect.mine || 0) + (p.wx.mine || 0);
    if (p.fest && p.fest.effect === 'mine') n += p.fest.val;
    return n + this.buffVal('mine');
  },
  luckBonus(){
    const p = this._parts();
    let n = (p.term.effect.luck || 0) + (p.wx.luck || 0);
    if (p.fest && p.fest.effect === 'luck') n += p.fest.val;
    return n + this.buffVal('luck');
  },
  craftSpeed(){
    const p = this._parts();
    let n = (p.term.effect.craft || 0) + this.buffVal('craft');
    if (state.weather === 'wind') n += 0.25;
    n += 0.02 * World.skillLv('processing');
    return Math.max(0, n);
  },
  staminaMul(){
    const f = this.festival();
    let m = 1;
    if (f && f.effect === 'stamina') m -= f.val;
    if (state.weather === 'storm' || state.weather === 'hail') m += 0.15;
    return Math.max(0.35, m);
  },
  loveMul(){
    const f = this.festival();
    return (f && f.effect === 'love') ? f.val : 1;
  },
  focusMul(){ return 1 + this.buffVal('focus'); },

  /* ---------- 每日刷新（真实日期变化时触发一次） ---------- */
  ensureToday(){
    const w = World.w();
    if (!w.season) w.season = this.defaults();
    const s = w.season, t = this.today();
    if (s.today === t.key) return false;
    const first = !s.today;
    s.today = t.key;
    const term = this.termOn(t);
    s.termId = term.id;
    if (!s.seen[term.id]){
      s.seen[term.id] = 1;
      World.add(term.item, 1);
      w.stats.solar = (w.stats.solar || 0) + 1;
      toast('🗓️ ' + term.name + ' · ' + term.phen);
    }
    const f = this.festivalOn(t);
    s.festId = f ? f.id : '';
    if (f){
      if (!s.festSeen[f.id + '@' + t.y]){
        s.festSeen[f.id + '@' + t.y] = 1;
        World.add(f.item, 1);
        if (f.effect === 'coins'){
          const bonus = 200 + 20 * state.level;
          state.coins += bonus;
          toast(f.emoji + ' ' + f.name + ' · 压岁钱 +' + bonus + ' 🪙');
        }
        toast(f.emoji + ' 今天是' + f.name + '：' + f.desc);
      }
    }
    // 天气：真实跨天时给一次新天气，游戏内睡觉也会重抽
    s.tomorrow = this.pickWeather();
    if (first) state.weather = this.pickWeather();
    s.hist = (s.hist || []).concat([{ d:t.key, wx:state.weather, term:term.id }]).slice(-7);
    Hooks.fire('seasonDay', { date:t.key, term:term.id, fest:f ? f.id : '' });
    if (typeof Market !== 'undefined') Market.refreshStock();
    if (typeof Diner !== 'undefined') Diner.refreshOrders();
    World.checkGrowth();
    if (typeof renderAll === 'function') renderAll();
    return true;
  },
  defaults(){
    return { today:'', termId:'', festId:'', seen:{}, festSeen:{}, tomorrow:'sun', hist:[] };
  },

  /* 睡觉（游戏日推进）时兑现昨日预报，再抽明日天气。
     由 core.js 的 advanceDay 直接调用一次，不要再挂 newDay 钩子以免重抽两次。 */
  onNewDay(){
    const w = World.w();
    if (!w.season) w.season = this.defaults();
    this.ensureToday();                                   // 先结算真实跨天的节气 / 节日
    state.weather = w.season.tomorrow || this.pickWeather(); // 兑现昨日预报
    w.season.tomorrow = this.pickWeather();              // 再抽明日天气
    if (w.season.hist && w.season.hist.length){
      w.season.hist[w.season.hist.length - 1].wx = state.weather;
    }
  },

  /* HUD 用的今日摘要 */
  summary(){
    const t = this.today(), p = this._parts();
    return {
      date:t.md, term:p.term, wx:p.wx, fest:p.fest,
      next:this.termProgress(t).next,
      grow:this.growBonus(), sale:this.saleMul()
    };
  }
};

Season.register = function(){
  Hooks.on('loaded', () => { Season.ensureToday(); });
  Hooks.on('stateReset', () => { Season.ensureToday(); });
  Hooks.on('tick', (() => {
    let last = 0;
    return () => {
      const now = Date.now();
      if (now - last < 30000) return;
      last = now;
      Season.ensureToday();   // 桌宠常驻跨零点也能自动换节气
      World.w().buffs = (World.w().buffs || []).filter(b => b.until > now);
    };
  })());
};
Season.register();
