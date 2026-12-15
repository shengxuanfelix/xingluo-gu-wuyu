/* =========================================================
   world18.js —— FX2.1 深渊「第二次下潜」· 规则层
   ---------------------------------------------------------
   加载位置：js/world17.js 之后、js/ui18.js 之前、js/boot.js 之前。
   本文件不改旧文件，全部用「保存原始实现 + 重新赋值」的方式包装。

   这一层解决四件事：
     1. FX2.0 的下潜准备是装饰：路线 / 旧物选了不生效 —— 这里接上。
     2. 负「生命上限」事件之后，当前生命不夹紧，会出现 94/88 的血。
     3. 每天一次的固定种子「今日深渊」，打完还原主进度。
     4. 局外声望：每次下潜都涨，等级给永久小加成。

   规则层不拼 HTML、不碰 DOM。所有文案从 DATA.FX22_TEXTS 取。
   ========================================================= */
'use strict';

const FX22 = {
  version: '2.1.0',

  /* 逐项开关：出问题单独关掉，diagnostics() 里能看到 */
  flags: {
    routes: true,
    pacts: true,
    carry: true,
    rank: true,
    daily: true,
    hpFix: true
  },

  _wrapped: [],
  _rng: null,                 /* 每日深渊临时接管的 Math.random 原函数 */
  _profile: { runs: 0, rankUps: 0, dailyDone: 0, clampFixed: 0 },

  /* =========================================================
     0. 环境守卫 / 宽容读取
     ========================================================= */
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cfg(name){ const D = this.data(); return (D && D[name]) ? D[name] : null; },
  world(){ return (typeof World !== 'undefined' && World) ? World : null; },
  hooks(){ return (typeof Hooks !== 'undefined' && Hooks) ? Hooks : null; },
  fx14(){ return (typeof FX14 !== 'undefined' && FX14) ? FX14 : null; },
  fx18(){ return (typeof FX18 !== 'undefined' && FX18) ? FX18 : null; },
  fx21(){ return (typeof FX21 !== 'undefined' && FX21) ? FX21 : null; },
  num(v, d){ const x = Number(v); return isFinite(x) ? x : d; },
  arr(v){ return Array.isArray(v) ? v : []; },
  field(o, names, d){
    if (!o || typeof o !== 'object') return d;
    for (let i = 0; i < names.length; i++){
      const v = o[names[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return d;
  },
  text(key, fallback){
    const T = this.cfg('FX22_TEXTS');
    const s = T && T[key];
    return (typeof s === 'string' && s) ? s : (fallback || '');
  },
  /* {n} 占位替换，避免界面层再写一遍 */
  fmt(key, vars, fallback){
    let s = this.text(key, fallback);
    const v = vars || {};
    Object.keys(v).forEach(k => { s = s.split('{' + k + '}').join(String(v[k])); });
    return s;
  },
  day(){
    try { return (typeof state !== 'undefined' && state) ? (this.num(state.day, 1) || 1) : 1; } catch(e){ return 1; }
  },

  /* =========================================================
     1. 存档：懒补默认值，绝不改 defaultWorld
     ========================================================= */
  ensure(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;   /* 加载期 state === null */
    let w;
    try { w = W.w(); } catch(e){ return null; }
    if (!w || typeof w !== 'object') return null;
    if (!w.fx22 || typeof w.fx22 !== 'object') w.fx22 = {};
    const f = w.fx22;
    if (typeof f.route !== 'string') f.route = '';
    if (typeof f.relic !== 'string') f.relic = '';
    if (typeof f.pact !== 'string') f.pact = '';
    if (!f.daily || typeof f.daily !== 'object'){
      f.daily = { day:'', seed:0, best:0, done:false, rewarded:false, active:false, snap:null };
    }
    const d = f.daily;
    if (typeof d.day !== 'string') d.day = '';
    if (typeof d.seed !== 'number') d.seed = 0;
    if (typeof d.best !== 'number') d.best = 0;
    if (typeof d.done !== 'boolean') d.done = false;
    if (typeof d.rewarded !== 'boolean') d.rewarded = false;
    if (typeof d.active !== 'boolean') d.active = false;
    if (!('lastResult' in d)) d.lastResult = null;
    if (!f.rank || typeof f.rank !== 'object') f.rank = { pts:0, lv:1 };
    if (typeof f.rank.pts !== 'number') f.rank.pts = 0;
    if (typeof f.rank.lv !== 'number') f.rank.lv = 1;
    if (!f.stats || typeof f.stats !== 'object') f.stats = { runs:0, clears:0, bestFloor:0, dailyRuns:0 };
    if (f.lastRun !== undefined && f.lastRun !== null && typeof f.lastRun !== 'object') f.lastRun = null;
    /* vault：拿到过的所有遗物。六件上限之外的「旧物」从这里挑。 */
    if (!Array.isArray(f.vault)) f.vault = [];
    return f;
  },

  /* =========================================================
     2. 路线 / 契约 / 声望 的取值
     ========================================================= */
  routes(){ return this.arr(this.cfg('FX22_ROUTES')); },
  routeDef(id){
    const key = String(id || '');
    return this.routes().find(r => String(r.id) === key) || null;
  },
  currentRoute(){
    const f = this.ensure();
    /* 没选就是没选：不替玩家默认一条，否则「稳着走」的 4 段会
       悄悄变成默认规则，玩家根本没点过。 */
    if (!f || !f.route) return null;
    return this.routeDef(f.route);
  },
  setRoute(id){
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const key = String(id || '');
    if (!key){ f.route = ''; this.saveQuiet(); return { ok:true, route:null }; }
    const hit = this.routeDef(key);
    if (!hit) return { ok:false, msg:'没有这条路' };
    f.route = hit.id;
    /* 同步给 FX2.0 的准备页字段，老界面不会显示成「没选」 */
    try { const F21 = this.fx21(); if (F21 && F21.ensure()) F21.ensure().route = hit.id; } catch(e){}
    this.saveQuiet();
    return { ok:true, route:hit };
  },

  pacts(){ return this.arr(this.cfg('FX22_PACTS')); },
  pactDef(id){
    const key = String(id || '');
    return this.pacts().find(p => String(p.id) === key) || null;
  },
  currentPact(){
    const f = this.ensure();
    if (!f || !f.pact) return null;
    return this.pactDef(f.pact);
  },
  setPact(id){
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const key = String(id || '');
    if (!key){ f.pact = ''; this.saveQuiet(); return { ok:true, pact:null }; }
    const hit = this.pactDef(key);
    if (!hit) return { ok:false, msg:'没有这条契约' };
    f.pact = hit.id;
    this.saveQuiet();
    return { ok:true, pact:hit };
  },

  ranks(){ return this.arr(this.cfg('FX22_RANKS')); },
  rankOf(pts){
    const p = Math.max(0, this.num(pts, 0));
    let hit = this.ranks()[0] || { lv:1, need:0, name:'第一次下去的人', desc:'' };
    this.ranks().forEach(r => { if (p >= this.num(r.need, 0)) hit = r; });
    return hit;
  },
  rankNext(pts){
    const p = Math.max(0, this.num(pts, 0));
    const list = this.ranks();
    for (let i = 0; i < list.length; i++){
      if (p < this.num(list[i].need, 0)) return list[i];
    }
    return null;
  },
  rankPts(){
    const f = this.ensure();
    return f ? Math.max(0, this.num(f.rank.pts, 0)) : 0;
  },
  rankLv(){ return this.num(this.rankOf(this.rankPts()).lv, 1); },
  /* 当前等级（含）以下所有 bonus 的累加 */
  rankBonus(){
    const pts = this.rankPts();
    const out = { maxHp:0, energy:0, strength:0, draw:0, damage:0, coinsPct:0 };
    this.ranks().forEach(r => {
      if (pts < this.num(r.need, 0)) return;
      const b = r.bonus || {};
      Object.keys(out).forEach(k => { if (typeof b[k] === 'number') out[k] += b[k]; });
    });
    return out;
  },

  /* =========================================================
     3. 修正汇总：一条路线 + 一条契约 + 声望，合成这一局的规则
     ---------------------------------------------------------
     所有包装函数都只读这里，不再各自算一遍。
     ========================================================= */
  mod(){
    const base = {
      nodes: 3,
      hpMul: 1, dmgMul: 1, healMul: 1, coinsMul: 1, eventMul: 1,
      relicEveryFloor: false, cardEveryFloor: false,
      deckCap: 0, carryOff: false, hideHints: false,
      energy: 0, draw: 0, strength: 0, damage: 0, maxHp: 0
    };
    if (!this.flags.routes && !this.flags.pacts) return base;
    const R = this.currentRoute();
    const P = this.currentPact();
    /* 四类字段四种合并方式，混着用会把 4 段加成 7 段：
         nodes            —— 覆盖（段数是绝对值）
         *Mul             —— 相乘（倍率叠倍率）
         布尔              —— 或
         其余数值          —— 相加（能量/抽牌/力量/攻击/上限） */
    const MUL = { hpMul:1, dmgMul:1, healMul:1, coinsMul:1, eventMul:1 };
    const apply = (m) => {
      if (!m) return;
      Object.keys(base).forEach(k => {
        const v = m[k];
        if (v === undefined || v === null) return;
        if (k === 'nodes'){
          if (typeof v === 'number') base.nodes = v;
        } else if (MUL[k] !== undefined){
          if (typeof v === 'number') base[k] *= v;
        } else if (typeof base[k] === 'boolean'){
          base[k] = base[k] || !!v;
        } else if (typeof v === 'number'){
          base[k] += v;
        }
      });
    };
    if (this.flags.routes && R) apply(R.mod);
    if (this.flags.pacts && P) apply(P.mod);
    /* 数值下限：负路线叠加也别让每层少于 2 段，卡组别少于 12 张 */
    base.nodes = Math.max(2, Math.min(6, Math.round(base.nodes)));
    base.hpMul = Math.max(0.5, base.hpMul);
    base.dmgMul = Math.max(0.5, base.dmgMul);
    base.coinsMul = Math.max(0.5, base.coinsMul);
    return base;
  },
  /* 契约条数 → 额外奖励系数 */
  pactBonus(){
    const P = this.currentPact();
    if (!P) return { coinsMul:1, rankMul:1 };
    return { coinsMul: 1 + 0.18, rankMul: 1 + 1 };
  },

  /* =========================================================
     4. 旧物（带下去的那一件，不占六件名额）
     ========================================================= */
  relicDef(id){
    const map = (this.data() && DATA.ABYSS_RELIC_MAP) || {};
    if (map[id]) return map[id];
    return this.arr(this.cfg('FX22_STARTER_RELICS')).find(r => String(r.id) === String(id)) || null;
  },
  /* 可选的旧物：从「拿到过的遗物」里挑一件、且这局六件里还没有的 ——
     它顶的是第七件，所以才有意义。一件都没攒到时，给两件普货兜底。 */
  relicOptions(){
    const F18 = this.fx18();
    const f = this.ensure();
    let owned = [];
    try { owned = (F18 && F18.ensure().relics) || []; } catch(e){ owned = []; }
    const inRun = {};
    owned.forEach(id => { inRun[String(id)] = 1; });
    const out = [];
    const seen = {};
    const vault = (f && Array.isArray(f.vault)) ? f.vault : [];
    vault.forEach(id => {
      const key = String(id);
      if (inRun[key] || seen[key]) return;
      const d = this.relicDef(key);
      if (!d) return;
      seen[key] = 1;
      out.push({ id:d.id, name:d.name, emoji:d.emoji, desc:d.desc, owned:true });
    });
    if (!out.length){
      this.arr(this.cfg('FX22_STARTER_RELICS')).forEach(d => {
        if (!d || inRun[d.id] || seen[d.id]) return;
        seen[d.id] = 1;
        out.push({ id:d.id, name:d.name, emoji:d.emoji, desc:d.desc, owned:false });
      });
    }
    return out;
  },
  carryId(){
    const f = this.ensure();
    if (!f) return '';
    const M = this.mod();
    if (M.carryOff) return '';
    const id = String(f.relic || '');
    if (!id) return '';
    /* 这局刚好也带着它：算一件，别加两遍 */
    try {
      const r = this.fx18().ensure();
      if ((r.relics || []).indexOf(id) >= 0) return '';
    } catch(e){}
    return id;
  },
  carryDef(){
    const id = this.carryId();
    return id ? this.relicDef(id) : null;
  },
  setCarry(id){
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const key = String(id || '');
    if (!key){ f.relic = ''; this.saveQuiet(); return { ok:true, relic:null }; }
    const d = this.relicDef(key);
    if (!d) return { ok:false, msg:'没有这件旧物' };
    f.relic = key;
    this.saveQuiet();
    return { ok:true, relic:d };
  },
  /* =========================================================
     5. 今日深渊
     ---------------------------------------------------------
     固定种子的意义是：同一天，谁下去都是同一套岔路。
     进入时把主进度整份存到 daily.snap，结束时原样放回。
     ========================================================= */
  dailyCfg(){ return this.cfg('FX22_DAILY') || { floors:8, salt:20261109, reward:{} }; },
  dailyFloors(){ return Math.max(3, this.num(this.dailyCfg().floors, 8)); },
  dailyKey(day){ return 'd' + this.num(day === undefined ? this.day() : day, 1); },
  dailySeed(day){
    const n = this.num(day === undefined ? this.day() : day, 1);
    const salt = this.num(this.dailyCfg().salt, 20261109);
    let x = (n * 2654435761) ^ (salt >>> 0);
    x = (x ^ (x >>> 15)) >>> 0;
    return x >>> 0;
  },
  daily(){
    const f = this.ensure();
    if (!f) return { day:'', seed:0, best:0, done:false, rewarded:false, active:false, snap:null };
    /* 跨天重置 */
    const k = this.dailyKey();
    if (f.daily.day !== k){
      f.daily.day = k;
      f.daily.seed = this.dailySeed();
      f.daily.best = 0;
      f.daily.done = false;
      f.daily.rewarded = false;
    }
    return f.daily;
  },
  isDaily(){ return !!this.daily().active; },

  _seedRandom(seed){
    if (this._rng) return;                     /* 已经接管过，别套两层 */
    const orig = Math.random;
    let s = (seed >>> 0) || 1;
    Math.random = function(){
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    this._rng = orig;
  },
  _restoreRandom(){
    if (this._rng){ Math.random = this._rng; this._rng = null; return true; }
    return false;
  },

  /* 进入每日：快照主进度 → 重置成第 1 层 */
  dailyEnter(){
    if (!this.flags.daily) return { ok:false, msg:'今日深渊没开' };
    const F18 = this.fx18(), F14 = this.fx14();
    if (!F18 || !F14) return { ok:false, msg:'深渊还没准备好' };
    if (F18.battleAlive(F14.abyss())) return { ok:false, msg:'还在战斗里' };
    const d = this.daily();
    if (d.done) return { ok:false, msg:'今天已经通关了' };
    if (d.active) return { ok:true, resumed:true };
    const a = F14.abyss(), r = F18.ensure();
    d.snap = {
      floor: a.floor, best: a.best, deck: (a.deck || []).slice(),
      relics: (r.relics || []).slice(), hp: r.hp, deep: r.deep,
      wins: r.wins, step: r.step, choices: (r.choices || []).slice(),
      node: r.node ? JSON.parse(JSON.stringify(r.node)) : null,
      active: !!r.active
    };
    d.active = true;
    d.best = 0;
    d.seed = this.dailySeed();
    /* 重置成一次干净的下潜；卡组回到底子 */
    a.floor = 1;
    a.deck = (F14.baseDeck ? F14.baseDeck() : []).slice();
    r.relics = [];
    r.deep = 0;
    r.wins = 0;
    r.active = false;
    r.node = null;
    r.step = 1;
    r.choices = [];
    r.maxHpAdj = 0;
    r.tempBonus = {};
    this._seedRandom(d.seed);
    F18.beginRun();
    const f = this.ensure();
    if (f) f.stats.dailyRuns = (f.stats.dailyRuns || 0) + 1;
    this._profile.dailyDone += 0;
    this.saveQuiet();
    return { ok:true, seed:d.seed, floors:this.dailyFloors() };
  },

  /* 退出每日：还原主进度 */
  dailyExit(){
    const f = this.ensure();
    const F18 = this.fx18(), F14 = this.fx14();
    if (!f || !F18 || !F14) return { ok:false };
    const d = f.daily;
    if (!d.active) return { ok:false };
    const s = d.snap;
    if (s && typeof s === 'object'){
      const a = F14.abyss(), r = F18.ensure();
      a.floor = this.num(s.floor, 1) || 1;
      a.best = this.num(s.best, 0) || 0;
      a.deck = this.arr(s.deck).slice();
      r.relics = this.arr(s.relics).slice();
      r.hp = this.num(s.hp, 0);
      r.deep = this.num(s.deep, 0);
      r.wins = this.num(s.wins, 0);
      r.step = this.num(s.step, 1) || 1;
      r.choices = this.arr(s.choices).slice();
      r.node = s.node || null;
      r.active = !!s.active;
      r.maxHpAdj = 0;
      r.tempBonus = {};
      a.inBattle = false;
      a.battle = null;
      a.battleId = null;
    }
    d.snap = null;
    d.active = false;
    this._restoreRandom();
    this.normalize();
    this.saveQuiet();
    return { ok:true };
  },

  /* =========================================================
     6. 血量夹紧（修 FX1.9 遗留：负生命上限后血越界）
     ========================================================= */
  normalize(){
    if (!this.flags.hpFix) return false;
    const F18 = this.fx18();
    if (!F18) return false;
    const r = F18.ensure();
    const mx = F18.maxHp();
    let fixed = false;
    if (typeof r.hp !== 'number' || !isFinite(r.hp)){ r.hp = mx; fixed = true; }
    if (r.hp > mx){ r.hp = mx; fixed = true; }
    if (r.hp < 0) { r.hp = 0; fixed = true; }
    if (fixed) this._profile.clampFixed++;
    return fixed;
  },

  /* =========================================================
     7. 声望结算
     ========================================================= */
  awardRun(win){
    const f = this.ensure();
    const F18 = this.fx18();
    if (!f || !F18) return null;
    const r = F18.ensure();
    const a = this.fx14() ? this.fx14().abyss() : { floor:1 };
    const P = this.cfg('FX22_RANK_PTS') || { perFloor:3, clear:25, daily:20 };
    const deep = Math.max(0, this.num(r.deep, 0), this.num(a.floor, 1));
    const daily = !!(f.daily && f.daily.active);
    let pts = deep * this.num(P.perFloor, 3);
    if (win) pts += this.num(P.clear, 25);
    if (daily) pts += this.num(P.daily, 20);
    pts = Math.round(pts * this.pactBonus().rankMul);
    if (pts <= 0) return null;

    const beforeLv = this.rankLv();
    f.rank.pts = Math.max(0, Math.round(f.rank.pts + pts));
    const afterLv = this.rankLv();
    f.stats.runs = (f.stats.runs || 0) + 1;
    if (win) f.stats.clears = (f.stats.clears || 0) + 1;
    f.stats.bestFloor = Math.max(this.num(f.stats.bestFloor, 0), deep);
    f.lastRun = {
      floor: deep, win: !!win, pts: pts, daily: daily,
      route: f.route || '', pact: f.pact || '',
      relics: (r.relics || []).length, at: Date.now()
    };
    this._profile.runs++;
    this.saveQuiet();
    let up = null;
    if (afterLv > beforeLv){
      up = this.rankOf(f.rank.pts);
      this._profile.rankUps++;
    }
    return { pts:pts, deep:deep, lv:afterLv, up:up };
  },

  /* =========================================================
     8. 包装：把选择接进引擎
     ========================================================= */
  patch(){
    const F18 = this.fx18(), F14 = this.fx14();
    if (!F18 || !F14 || F18._fx22Patched) return;
    const self = this;

    this._orig = {
      beginRun: F18.beginRun.bind(F18),
      restartRun: F18.restartRun.bind(F18),
      finishRun: F18.finishRun.bind(F18),
      afterNodeWin: F18.afterNodeWin.bind(F18),
      afterFloorWin: F18.afterFloorWin.bind(F18),
      genChoices: F18.genChoices.bind(F18),
      scaleEnemy: F18.scaleEnemy.bind(F18),
      nodesPerFloor: F18.nodesPerFloor.bind(F18),
      floors: F18.floors.bind(F18),
      maxHp: F18.maxHp.bind(F18),
      relicBonus: F18.relicBonus.bind(F18),
      relicList: F18.relicList.bind(F18),
      readBattleHp: F18.readBattleHp.bind(F18),
      applyEff: F18.applyEff.bind(F18),
      giveRelic: F18.giveRelic.bind(F18),
      metaGrowth: F14.metaGrowth.bind(F14),
      addCard: F14.addCard.bind(F14),
      startRun: F14.startRun.bind(F14)
    };

    /* ---- 8.1 每层几段：路线说了算 ---- */
    F18.nodesPerFloor = function(){
      if (!self.flags.routes) return self._orig.nodesPerFloor();
      return self.mod().nodes;
    };
    this._wrapped.push('FX18.nodesPerFloor');

    /* ---- 8.2 层数：今日深渊只走 8 层 ---- */
    F18.floors = function(){
      const orig = self._orig.floors();
      try {
        const d = self.daily();
        if (d && d.active && self.flags.daily) return self.dailyFloors();
      } catch(e){}
      return orig;
    };
    this._wrapped.push('FX18.floors');

    /* ---- 8.3 事件权重：听一听 路线让事件翻倍 ----
       临时换 DATA.FX18.nodeWeights，调用完立刻换回来，
       不改任何持久数据。 */
    F18.genChoices = function(){
      const M = self.mod();
      if (!self.flags.routes || Math.abs(M.eventMul - 1) < 1e-6) return self._orig.genChoices();
      const cfg = self.cfg('FX18');
      if (!cfg || !Array.isArray(cfg.nodeWeights)) return self._orig.genChoices();
      const backup = cfg.nodeWeights;
      cfg.nodeWeights = backup.map(x => (x && x.type === 'event')
        ? { type:x.type, w: Math.max(1, Math.round((x.w || 1) * M.eventMul)) }
        : x);
      try { return self._orig.genChoices(); }
      finally { cfg.nodeWeights = backup; }
    };
    this._wrapped.push('FX18.genChoices');

    /* ---- 8.4 敌人强度：路线的 hp / dmg 倍率 ---- */    F18.scaleEnemy = function(base, floor, kind, pool){
      const out = self._orig.scaleEnemy(base, floor, kind, pool);
      if (!out || !self.flags.routes) return out;
      const M = self.mod();
      if (M.hpMul !== 1){
        out.hp = Math.max(1, Math.round(out.hp * M.hpMul));
        out.maxHp = out.hp;
      }
      if (M.dmgMul !== 1 && Array.isArray(out.intents)){
        out.intents = out.intents.map(it => Object.assign({}, it, {
          value: (typeof it.value === 'number' && it.value)
            ? Math.max(1, Math.round(it.value * M.dmgMul)) : it.value
        }));
      }
      return out;
    };
    this._wrapped.push('FX18.scaleEnemy');

    /* ---- 8.5 遗物加成：旧物额外生效（不占六件） ---- */
    /* 先记账：拿到过的遗物都进 vault，「下潜前带哪件」才有得挑 */
    F18.giveRelic = function(id){
      const def = self._orig.giveRelic(id);
      if (def){
        const f = self.ensure();
        if (f && f.vault.indexOf(String(def.id)) < 0) f.vault.push(String(def.id));
        /* 拿到了会削上限的遗物（空座 / 玻璃心 / 反面朝上的硬币）也要夹紧 */
        if (def.bonus && def.bonus.maxHp < 0) self.normalize();
      }
      return def;
    };
    this._wrapped.push('FX18.giveRelic');

    F18.relicBonus = function(){
      const out = self._orig.relicBonus();
      if (!self.flags.carry) return out;
      const d = self.carryDef();
      if (d && d.bonus){
        Object.keys(out).forEach(k => {
          if (typeof d.bonus[k] === 'number') out[k] += d.bonus[k];
        });
      }
      return out;
    };
    this._wrapped.push('FX18.relicBonus');

    /* 旧物不进 relicList：那是「本局六件」，旧物是第七件，
       混进去会让遗物条显示成 7/6。界面层单独画一颗。 */
    this._origRelicList = F18.relicList;

    /* ---- 8.6 卡组上限：负重契约 -8 ---- */
    F14.addCard = function(id){
      const M = self.mod();
      const base = self.num((self.cfg('FX18') || {}).deckMax, 30);
      let cap = base;
      if (self.flags.pacts && M.deckCap) cap = Math.max(12, base + M.deckCap);
      const a = self.fx14().abyss();
      self.fx14().deck();
      if (a.deck.length >= cap) return { ok:false, msg:'卡组最多 ' + cap + ' 张' };
      a.deck.push(id);
      try { World.refresh(); } catch(e){}
      return { ok:true };
    };
    this._wrapped.push('FX14.addCard');

    /* ---- 8.7 局外加成：声望 + 契约 直接并进 metaGrowth ----
       这样 FX18.maxHp() 与 enterBattle 的 companionBonus 会自动一致，
       不用在两处各加一遍、也不会出现「外面显示 88，战斗里 94」。 */
    F14.metaGrowth = function(){
      const m = self._orig.metaGrowth();
      if (!m) return m;
      const rb = self.flags.rank ? self.rankBonus() : { maxHp:0, energy:0, strength:0, draw:0, damage:0, coinsPct:0 };
      const M = self.mod();
      m.maxHp += (rb.maxHp || 0) + (M.maxHp || 0);
      m.energy += (rb.energy || 0) + (M.energy || 0);
      m.strength += (rb.strength || 0) + (M.strength || 0);
      m.drawBonus += (rb.draw || 0) + (M.draw || 0);
      m.damageBonus += (rb.damage || 0) + (M.damage || 0);
      /* 负值兜底：契约叠起来也别把能量抽成 0 或负数 */
      m.energy = Math.max(1, m.energy);
      m.drawBonus = Math.max(-2, m.drawBonus);
      try {
        if (!Array.isArray(m.relics)) m.relics = [];
        const lv = self.rankLv();
        if (self.flags.rank && lv > 1) m.relics.push('声望 Lv.' + lv);
        const P = self.currentPact();
        if (P) m.relics.push('契约 · ' + P.name);
        const R = self.currentRoute();
        if (R) m.relics.push('路线 · ' + R.name);
      } catch(e){}
      return m;
    };
    this._wrapped.push('FX14.metaGrowth');

    /* ---- 8.8 战斗结算后夹紧血量 ----
       生命上限会被三条路径改小：事件（maxHpAdj）、遗物（r_emptychair 这类
       maxHp:-6 的普货）、契约。逐条挂 normalize 必定漏，所以直接挂在
       maxHp() 上：只要上限一降，当前生命立刻跟着降，不留 80/74 这种悬空值。 */
    F18.maxHp = function(){
      const mx = self._orig.maxHp();
      if (!self.flags.hpFix) return mx;
      try {
        const r = F18.ensure();
        if (typeof r.hp === 'number' && isFinite(r.hp) && r.hp > mx){
          r.hp = mx;
          self._profile.clampFixed++;
        }
      } catch(e){}
      return mx;
    };
    this._wrapped.push('FX18.maxHp');

    F18.readBattleHp = function(){
      const v = self._orig.readBattleHp();
      self.normalize();
      return v;
    };
    this._wrapped.push('FX18.readBattleHp');

    F18.applyEff = function(e){
      const line = self._orig.applyEff(e);
      /* 负生命上限会让当前生命悬在上限之上，这里立刻拉回来 */
      if (e && e.k === 'maxHp') self.normalize();
      return line;
    };
    this._wrapped.push('FX18.applyEff');

    /* ---- 8.9 节点 / 层末结算：金币倍率 + 每层必给 ---- */
    F18.afterNodeWin = function(){
      const res = self._orig.afterNodeWin();
      const M = self.mod();
      const pb = self.pactBonus();
      if (res && res.reward){
        const mul = M.coinsMul * pb.coinsMul;
        const extra = Math.round((self.num(res.reward.coins, 0)) * (mul - 1));
        if (extra > 0){
          try { state.coins += extra; } catch(e){}
          res.reward.coins = self.num(res.reward.coins, 0) + extra;
          res.reward.coinBonus = extra;
        }
      }
      self.normalize();
      return res;
    };
    this._wrapped.push('FX18.afterNodeWin');

    F18.afterFloorWin = function(kind){
      const F18_ = self.fx18();
      const floorBefore = self.fx14().abyss().floor;
      const res = self._orig.afterFloorWin(kind);
      const M = self.mod(), pb = self.pactBonus();
      /* 层末金币同样吃倍率 */
      try {
        const fr = (DATA.ABYSS.floorReward || null);
        if (fr && typeof fr === 'function'){
          const rw = fr(floorBefore) || {};
          const mul = M.coinsMul * pb.coinsMul;
          const extra = Math.round(self.num(rw.coins, 0) * (mul - 1));
          if (extra > 0){ state.coins += extra; if (res) res.floorCoinBonus = extra; }
        }
      } catch(e){}
      /* 每层必给：路线 / 契约的 relicEveryFloor 与 cardEveryFloor */
      if (M.relicEveryFloor && kind !== 'elite'){
        const relic = (F18_.giveRandomRelic ? F18_.giveRandomRelic() : null);
        if (relic && res) res.extra = (res.extra || '') + ' · 又摸到一件「' + relic.name + '」';
      }
      if (M.cardEveryFloor){
        const id = F18_.rollCardReward(floorBefore, false);
        if (id){ try { self.fx14().addCard(id); } catch(e){} }
      }
      self.normalize();
      /* 通关：afterFloorWin 只把 active 关掉，不发结算，这里补 */
      try {
        const r = F18_.ensure();
        if (!r.active && !self._awarded) { self._awarded = true; self.finishHook(true); }
        else if (r.active) self._awarded = false;
      } catch(e){}
      return res;
    };
    this._wrapped.push('FX18.afterFloorWin');

    /* ---- 8.10 开局 / 重开：旧物与契约进场 ---- */
    F18.beginRun = function(){
      const res = self._orig.beginRun();
      self._awarded = false;
      self.normalize();
      /* 每日深渊：进来就按固定种子跑 */
      if (self.isDaily()) self._seedRandom(self.daily().seed);
      return res;
    };
    this._wrapped.push('FX18.beginRun');

    /* 重开要连「这个事件见过」一起清，否则重开一次事件池就浅一层 */
    F18.restartRun = function(){
      const r = F18.ensure();
      r.seen = [];
      const res = self._orig.restartRun();
      self._awarded = false;
      self.normalize();
      return res;
    };
    this._wrapped.push('FX18.restartRun');

    /* ---- 8.11 结束：声望 / 每日收尾 ---- */
    F18.finishRun = function(reason){
      const res = self._orig.finishRun(reason);
      self.finishHook(reason === 'lose' ? false : null);
      return res;
    };
    this._wrapped.push('FX18.finishRun');

    /* 旧的入口也接上：FX2.0 的准备页按钮最终调的是 FX14.startRun */
    F14.startRun = function(){
      const F18_ = self.fx18();
      const a = self.fx14().abyss();
      if (a.inBattle && F18_.battleAlive(a)) return { ok:true, battle:a.battle };
      const res = F18_.beginRun();
      try { World.refresh(); } catch(e){}
      return res;
    };
    this._wrapped.push('FX14.startRun');

    F18._fx22Patched = true;
  },

  /* 统一的「这一局结束了」收尾：算声望、记每日、还原随机数 */
  finishHook(win){
    const f = this.ensure();
    if (!f) return null;
    const daily = !!(f.daily && f.daily.active);
    let out = null;
    try { out = this.awardRun(win === true); } catch(e){ console.error('[fx22 award]', e); }
    if (daily){
      const r = this.fx18().ensure();
      const a = this.fx14().abyss();
      const deep = Math.max(this.num(r.deep, 0), this.num(a.floor, 1));
      f.daily.best = Math.max(this.num(f.daily.best, 0), deep);
      let cleared = (win === true || a.floor >= this.dailyFloors());
      if (cleared){
        f.daily.done = true;
        if (!f.daily.rewarded){
          f.daily.rewarded = true;
          this.giveDailyReward();
        }
      }
      f.daily.lastResult = {
        floor: deep, win: !!cleared, day: f.daily.day,
        got: (this.lastDailyReward || []).slice(), at: Date.now()
      };
      this._profile.dailyDone += 1;
      this.dailyExit();
    }
    this._restoreRandom();
    this.normalize();
    this.saveQuiet();
    try { if (out && out.up) this.toastUp(out.up); } catch(e){}
    return out;
  },

  giveDailyReward(){
    const cfg = this.dailyCfg();
    const rw = cfg.reward || {};
    const got = [];
    try {
      if (rw.coins){ state.coins += Math.round(rw.coins); got.push('金币 +' + Math.round(rw.coins)); }
      if (rw.exp && typeof addExp === 'function'){ addExp(Math.round(rw.exp)); got.push('阅历 +' + Math.round(rw.exp)); }
    } catch(e){}
    try {
      if (rw.relic){ const d = this.fx18().giveRandomRelic(); if (d) got.push('遗物「' + d.name + '」'); }
    } catch(e){}
    this.lastDailyReward = got;
    return got;
  },

  toastUp(rank){
    try {
      if (typeof toast === 'function') toast('🪜 ' + this.fmt('rank_up', { name:rank.name }, '声望到「' + rank.name + '」了。'));
    } catch(e){}
  },

  saveQuiet(){
    try { if (typeof saveSoon === 'function'){ saveSoon(); return; } } catch(e){}
    try { if (typeof save === 'function') save(); } catch(e){}
  },

  /* =========================================================
     9. 对外小工具（界面层与回归都用这几个，不再自己算）
     ========================================================= */
  prepStats(){
    const F18 = this.fx18();
    const f = this.ensure();
    if (!F18 || !f) return null;
    const M = this.mod();
    return {
      route: this.currentRoute(),
      pact: this.currentPact(),
      carry: this.carryDef(),
      nodes: M.nodes,
      hpMul: M.hpMul,
      dmgMul: M.dmgMul,
      coinsMul: M.coinsMul * this.pactBonus().coinsMul,
      maxHp: F18.maxHp(),
      rank: this.rankOf(f.rank.pts),
      rankPts: f.rank.pts,
      rankNext: this.rankNext(f.rank.pts),
      lastRun: f.lastRun || null,
      daily: this.daily(),
      dailyFloors: this.dailyFloors(),
      stats: f.stats
    };
  },

  diagnostics(){
    return {
      version: this.version,
      route: (this.currentRoute() || {}).id || '',
      pact: (this.currentPact() || {}).id || '',
      carry: this.carryId(),
      nodes: this.mod().nodes,
      rankPts: this.rankPts(),
      rankLv: this.rankLv(),
      daily: this.daily(),
      wrapped: this._wrapped.slice(),
      profile: JSON.parse(JSON.stringify(this._profile))
    };
  },

  /* FX2.0 的 relicOptions 列的是全库前六件，跟「你手上有什么」无关。
     这里换成真实持有；两件普货只在什么都没有时兜底。
     注意：只换「读的东西」，不往 DATA.ABYSS_RELICS 里塞新遗物 ——
     遗物总数是既有基线与打包校验在数的，多两件会把老口径一起打歪。 */
  patchFx21Bridges(){
    const F21 = this.fx21();
    if (!F21) return;
    const self = this;
    /* FX2.0 的 relicOptions 保持原样：它的「带哪件」卡片在 FX2.1 已经并进
       准备页（UI21.routeCardHTML 返回空），这条接口只剩老回归在查，
       改它没好处、还会让 6 件变 2 件。 */
    /* FX2.0 的路线表留着不动（老界面那 3 条），但「当前是哪条 /
       选了哪条」一律转给 FX2.1，两边不会各说各话。 */
    F21.route = function(){ return self.currentRoute(); };
    if (typeof F21.chooseRoute === 'function'){
      F21.chooseRoute = function(id, relic){
        const res = self.setRoute(id);
        if (!res.ok) return { ok:false, msg:res.msg };
        if (relic) self.setCarry(relic);
        let meta = null;
        try { meta = self.fx14().metaGrowth(); } catch(e){}
        return { ok:true, route:self.currentRoute(), relic:self.carryId(), meta:meta };
      };
    }
  },

  /* =========================================================
     10. 初始化
     ========================================================= */
  init(){
    if (this._inited) return;
    this._inited = true;
    try { this.patch(); } catch(e){ console.error('[fx22 patch]', e); }
    try { this.patchFx21Bridges(); } catch(e){ console.error('[fx22 bridge]', e); }
    const self = this;
    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      Hooks.on('loaded', () => {
        try {
          self.ensure();
          self.normalize();
          /* 上次在每日深渊里被关掉了：把主进度放回去，别把人锁在 8 层 */
          const f = self.ensure();
          if (f && f.daily && f.daily.active){
            const a = self.fx14() ? self.fx14().abyss() : null;
            const inBattle = a && a.inBattle;
            if (!inBattle) self.dailyExit();
          }
        } catch(e){ console.error('[fx22 loaded]', e); }
      });
    }
  }
};

if (typeof FX18 !== 'undefined' && typeof FX14 !== 'undefined') FX22.init();
