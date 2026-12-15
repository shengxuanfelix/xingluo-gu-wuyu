/* =========================================================
   world45.js —— FX4.5 规则层（无 DOM）
   一条星尘，把四件事串起来：
   1) 等级到顶之后，阅历还能换东西；Lv11 起升级不再只剩一行字
   2) 三条技艺各五阶，效果全是能摸到的，不是看不见的百分比
   3) 谷底每层摆三张路牌，钱改成「拿不拿自己定」；
      当日刷第二趟起，金币边际递减，声望 / 遗物 / 阅历不减
   4) 委托行凑货、观星台隔夜开奖，一个耗货一个收钱
   包装只落在结算与升级这类冷路径上，不碰重入闸。
   加载顺序：world44.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const FX45 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  cfg(){ const D = this.D(); return (D && D.FX45_CFG) || {}; },
  txt(k, d){ const D = this.D(), t = (D && D.FX45_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
  fmt(key, vars, fallback){
    let s = this.txt(key, fallback || '');
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  day(){ try { return Math.max(1, Math.floor(this.num((typeof state !== 'undefined' && state) ? state.day : 1, 1))); } catch(e){ return 1; } },
  coins(){ try { return Math.max(0, this.num(state.coins, 0)); } catch(e){ return 0; } },
  addCoins(n){
    n = Math.round(this.num(n, 0)); if (!n) return 0;
    try { state.coins = this.coins() + n; } catch(e){ return 0; }
    return n;
  },
  takeCoins(n){
    n = Math.round(this.num(n, 0)); if (n <= 0) return false;
    if (this.coins() < n) return false;
    try { state.coins = this.coins() - n; } catch(e){ return false; }
    return true;
  },
  hash(s){
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    return h >>> 0;
  },
  rnd(salt){ return this.hash(String(this.cfg().salt || 'fx45') + ':' + salt) / 4294967296; },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx45Wrapped') dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  note(msg){ try { if (typeof toast === 'function' && msg) toast(msg); } catch(e){} },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx45 || typeof w.fx45 !== 'object' || Array.isArray(w.fx45)) w.fx45 = {};
    const f = w.fx45;
    if (typeof f.day !== 'number') f.day = 0;
    if (typeof f.star !== 'number') f.star = 0;
    if (typeof f.starTotal !== 'number') f.starTotal = 0;
    if (typeof f.starExpClaimed !== 'number') f.starExpClaimed = 0;
    if (typeof f.respec !== 'number') f.respec = 0;
    if (!f.spec || typeof f.spec !== 'object' || Array.isArray(f.spec)) f.spec = {};
    if (!f.eco || typeof f.eco !== 'object') f.eco = {};
    if (typeof f.eco.dayNet !== 'number') f.eco.dayNet = 0;
    if (typeof f.eco.clawback !== 'number') f.eco.clawback = 0;
    if (!f.signpost) f.signpost = null;
    if (!f.relicPick) f.relicPick = null;
    if (!f.guild || typeof f.guild !== 'object') f.guild = {};
    if (typeof f.guild.day !== 'number') f.guild.day = 0;
    if (!Array.isArray(f.guild.boards)) f.guild.boards = [];
    if (typeof f.guild.starGot !== 'number') f.guild.starGot = 0;
    if (!f.obs || typeof f.obs !== 'object') f.obs = {};
    if (typeof f.obs.day !== 'number') f.obs.day = 0;
    if (typeof f.obs.bets !== 'number') f.obs.bets = 0;
    if (!Array.isArray(f.obs.pending)){
      const old = f.obs.pending;
      f.obs.pending = (old && typeof old === 'object') ? [old] : [];
    }
    if (!f.obs.last) f.obs.last = null;
    if (!Array.isArray(f.obs.history)) f.obs.history = [];
    return f;
  },
  branches(){ const D = this.D(); return Array.isArray(D && D.FX45_BRANCHES) ? D.FX45_BRANCHES : []; },
  branch(id){ return this.branches().find(b => b && b.id === String(id)) || null; },
  steps(id){ const b = this.branch(id); return (b && Array.isArray(b.steps)) ? b.steps : []; },
  specLv(id){
    const f = this.ensure(); if (!f) return 0;
    return Math.max(0, Math.min(this.steps(id).length, Math.floor(this.num(f.spec[String(id)], 0))));
  },
  specOn(id, idx){ return this.specLv(id) >= idx; },
  specTotalCost(){
    let n = 0;
    this.branches().forEach(b => { for (let i = 0; i < this.specLv(b.id); i++) n += Math.max(1, this.num(b.steps[i] && b.steps[i].cost, 1)); });
    return n;
  },

  /* ---------------- 星尘 ---------------- */
  starMax(){ return Math.max(1, Math.floor(this.num(this.cfg().starMax, 36))); },
  starLeft(){ const f = this.ensure(); return f ? Math.max(0, Math.floor(this.num(f.star, 0))) : 0; },
  addStar(n, why){
    n = Math.max(0, Math.floor(this.num(n, 0)));
    const f = this.ensure(); if (!f || !n) return 0;
    const room = Math.max(0, this.starMax() - Math.floor(this.num(f.starTotal, 0)));
    const got = Math.min(n, room);
    if (!got) return 0;
    f.star = Math.floor(this.num(f.star, 0)) + got;
    f.starTotal = Math.floor(this.num(f.starTotal, 0)) + got;
    if (why !== 'silent') this.note(this.fmt('starToast', { n:got }, ''));
    return got;
  },
  learn(branchId){
    const f = this.ensure(); if (!f) return { ok:false };
    const id = String(branchId), lv = this.specLv(id), steps = this.steps(id);
    if (!steps.length || lv >= steps.length) return { ok:false, why:'full' };
    const cost = Math.max(1, this.num(steps[lv].cost, 1));
    if (this.starLeft() < cost) return { ok:false, why:'need', need:cost - this.starLeft() };
    f.star = Math.floor(this.num(f.star, 0)) - cost;
    f.spec[id] = lv + 1;
    return { ok:true, id:id, lv:lv + 1, cost:cost, name:steps[lv].name || '' };
  },
  respecCost(){
    const c = this.cfg();
    return Math.min(this.num(c.respecMax, 1400),
      this.num(c.respecBase, 200) + this.num(c.respecStep, 120) * this.respecCount());
  },
  respecCount(){ const f = this.ensure(); return f ? Math.max(0, Math.floor(this.num(f.respec, 0))) : 0; },
  respec(){
    const f = this.ensure(); if (!f) return { ok:false };
    const cost = this.respecCost();
    if (this.coins() < cost) return { ok:false, why:'coins', need:cost };
    if (!this.takeCoins(cost)) return { ok:false, why:'coins', need:cost };
    const back = this.specTotalCost();
    f.star = Math.floor(this.num(f.star, 0)) + back;
    f.spec = {};
    f.respec = Math.floor(this.num(f.respec, 0)) + 1;
    return { ok:true, back:back, cost:cost };
  },

  /* ---------------- 跨天 ---------------- */
  tickDay(){
    const f = this.ensure(); if (!f) return false;
    const d = this.day();
    if (f.day === d) return false;
    try { this.obsResolve(f); } catch(e){}
    f.eco.dayNet = 0; f.eco.clawback = 0; f.eco.warned = false;
    f.guild.day = d; f.guild.boards = []; f.guild.starGot = 0;
    f.obs.day = d; f.obs.bets = 0;
    f.day = d;
    return true;
  },

  /* ---------------- 成长：升级与满级之后 ---------------- */
  levelCoins(lv){
    const c = this.cfg();
    return Math.max(0, Math.round(this.num(c.levelCoins, 120) +
      (lv - 11) * this.num(c.levelCoinsStep, 60)));
  },
  patchExp(){
    if (typeof addExp !== 'function' || addExp._fx45Wrapped) return false;
    const prev = addExp, orig = prev, self = this;
    const wrapped = function(n){
      let beforeLv = 1;
      try { beforeLv = Math.floor(self.num(state.level, 1)); } catch(e){}
      /* 只在能确认全局 toast 可写时才临时换文案，换不动就原样放过。
         Lv11 以后没有新作物，原来那句「解锁了新作物」是错的。 */
      let saved = null, swapped = false;
      try {
        if (typeof window !== 'undefined' && typeof toast === 'function' && window.toast === toast){
          saved = window.toast;
          window.toast = function(msg){
            const s = String(msg);
            if (s.indexOf('解锁了新作物') >= 0){
              try {
                const lv = Math.floor(self.num(state.level, 1));
                const has = (typeof CROPS !== 'undefined' && Array.isArray(CROPS)) && CROPS.some(c => c.lv === lv);
                if (!has && lv >= 11)
                  return saved.call(this, '🎉 ' + self.fmt('levelToast', { lv:lv, coins:self.levelCoins(lv) }, ''));
              } catch(e){}
            }
            return saved.call(this, s);
          };
          swapped = true;
        }
      } catch(e){ swapped = false; }
      let r;
      try { r = orig(n); } finally {
        if (swapped && saved){ try { window.toast = saved; } catch(e){} }
      }
      try {
        const f = self.ensure();
        const afterLv = Math.floor(self.num(state.level, 1));
        if (f && afterLv > beforeLv){
          for (let lv = beforeLv + 1; lv <= afterLv; lv++){
            if (lv >= self.num(self.cfg().starFromLevel, 2)) self.addStar(1, 'silent');
            if (lv >= 11) self.addCoins(self.levelCoins(lv));
          }
        }
        /* 满级之后，多出来的阅历按段换星尘，攒到上限为止 */
        const MAX = (typeof MAX_LV !== 'undefined') ? self.num(MAX_LV, 18) : 18;
        if (f && afterLv >= MAX){
          const base = (typeof LV_EXP !== 'undefined' && Array.isArray(LV_EXP))
            ? self.num(LV_EXP[MAX - 1], 8500) : 8500;
          const over = Math.max(0, self.num(state.exp, 0) - base);
          const earned = Math.min(Math.floor(self.num(self.cfg().starAfterMax, 12)),
            Math.floor(over / Math.max(1, self.num(self.cfg().expPerStar, 1500))));
          if (earned > self.num(f.starExpClaimed, 0)){
            const delta = earned - self.num(f.starExpClaimed, 0);
            f.starExpClaimed = earned;
            self.addStar(delta, 'silent');
          }
        }
      } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    try { addExp = wrapped; } catch(e){ return false; }
    return true;
  },

  /* ---------------- 谷底：递减与路牌 ---------------- */
  decayCoins(before){
    const f = this.ensure(); if (!f) return 0;
    this.tickDay();
    const net = Math.max(0, this.coins() - Math.max(0, this.num(before, 0)));
    if (!net) return 0;
    const c = this.cfg();
    const cap = this.num(c.runSoftCap, 6000) +
      this.num(c.runCapPerExpedition, 1000) * this.specLv('expedition');
    const used = Math.max(0, this.num(f.eco.dayNet, 0));
    const allowed = Math.max(0, cap - used);
    const over = Math.max(0, net - allowed);
    const tail = Math.max(0, Math.min(1, this.num(c.runTailRate, 0.35)));
    const claw = Math.round(over * (1 - tail));
    if (claw > 0){
      try { state.coins = this.coins() - claw; } catch(e){ return 0; }
      f.eco.clawback = this.num(f.eco.clawback, 0) + claw;
      if (!f.eco.warned){ f.eco.warned = true; this.note(this.txt('decayToast', '')); }
    }
    f.eco.dayNet = used + (net - claw);
    return claw;
  },
  signDefs(){
    const D = this.D(); return Array.isArray(D && D.FX45_SIGNPOSTS) ? D.FX45_SIGNPOSTS : [];
  },
  openSignpost(floor){
    const f = this.ensure(); if (!f) return null;
    this.tickDay();
    floor = Math.max(1, Math.floor(this.num(floor, 1)));
    if (f.signpost && !f.signpost.chosen && f.signpost.floor === floor) return f.signpost;
    const defs = this.signDefs();
    if (!defs.length) return null;
    const want = Math.min(defs.length, this.num(this.cfg().signpostCount, 3) +
      (this.specOn('expedition', 1) ? 1 : 0));
    const seed = 'fx45sign:' + this.day() + ':' + floor;
    const order = defs.map((d, i) => ({ d:d, k:this.hash(seed + ':' + d.id + ':' + i) }))
      .sort((a, b) => a.k - b.k);
    let opts = order.slice(0, want).map(x => x.d.id);
    if (this.specOn('expedition', 2) && opts.indexOf('relic') < 0){
      opts[opts.length - 1] = 'relic';
    }
    f.signpost = { day:this.day(), floor:floor, opts:opts, chosen:false, got:'' };
    f.relicPick = null;
    return f.signpost;
  },
  chooseSignpost(i){
    const f = this.ensure(); if (!f) return { ok:false };
    const sp = f.signpost;
    if (!sp || sp.chosen) return { ok:false, why:'none' };
    const id = sp.opts[Math.floor(this.num(i, -1))];
    if (!id) return { ok:false, why:'bad' };
    let line = '';
    const FL = (typeof FX18 !== 'undefined') ? FX18 : null;
    if (id === 'coins'){
      const got = this.addCoins(40 + sp.floor * 12);
      line = this.fmt('signCoins', { n:got }, '');
    } else if (id === 'heal'){
      try { if (FL && typeof FL.heal === 'function' && typeof FL.maxHp === 'function')
        FL.heal(Math.round(FL.maxHp() * 0.10)); } catch(e){}
      line = this.txt('signHeal', '');
    } else if (id === 'card'){
      try {
        const cid = (FL && typeof FL.rollCardReward === 'function') ? FL.rollCardReward(sp.floor, false) : null;
        if (cid && typeof FX14 !== 'undefined' && FX14 && typeof FX14.addCard === 'function') FX14.addCard(cid);
      } catch(e){}
      line = this.txt('signCard', '');
    } else if (id === 'relic'){
      const cand = this.relicCandidates();
      if (!cand.length){
        line = this.txt('relicNone', '');
        this.addCoins(60 + sp.floor * 10);
      } else {
        f.relicPick = { ids:cand, chosen:false, day:this.day() };
        line = this.txt('relicHead', '');
      }
    } else if (id === 'star'){
      const got = this.addStar(1, 'silent');
      line = got ? this.txt('signStar', '') : this.txt('guildNoStar', '');
    }
    if (this.specOn('expedition', 5)){
      try { if (FL && typeof FL.heal === 'function' && typeof FL.maxHp === 'function')
        FL.heal(Math.round(FL.maxHp() * 0.08)); } catch(e){}
    }
    sp.chosen = true;
    sp.got = id;
    return { ok:true, id:id, line:line, relic:!!f.relicPick };
  },
  relicCandidates(){
    const D = this.D(), FL = (typeof FX18 !== 'undefined') ? FX18 : null;
    if (!D || !FL || typeof FL.ensure !== 'function') return [];
    let owned = [];
    try { owned = FL.ensure().relics || []; } catch(e){ return []; }
    if (!Array.isArray(owned)) owned = [];
    const pool = (Array.isArray(D.ABYSS_RELICS) ? D.ABYSS_RELICS : [])
      .filter(x => x && x.id && owned.indexOf(x.id) < 0);
    if (!pool.length) return [];
    const want = Math.min(pool.length, this.num(this.cfg().relicPickCount, 3) +
      (this.specOn('expedition', 4) ? 1 : 0));
    const seed = 'fx45relic:' + this.day() + ':' + owned.length;
    return pool.map((x, i) => ({ x:x, k:this.hash(seed + ':' + x.id + ':' + i) }))
      .sort((a, b) => a.k - b.k).slice(0, want).map(o => o.x.id);
  },
  chooseRelic(id){
    const f = this.ensure(); if (!f) return { ok:false };
    const p = f.relicPick;
    if (!p || p.chosen) return { ok:false, why:'none' };
    if (p.ids.indexOf(String(id)) < 0) return { ok:false, why:'bad' };
    const D = this.D(), FL = (typeof FX18 !== 'undefined') ? FX18 : null;
    let name = '', full = false;
    try {
      const def = D && D.ABYSS_RELIC_MAP ? D.ABYSS_RELIC_MAP[String(id)] : null;
      name = (def && def.name) || '';
      const owned = (FL && FL.ensure) ? (FL.ensure().relics || []) : [];
      const max = (FL && FL.cfg) ? this.num(FL.cfg().relicMax, 6) : 6;
      if (Array.isArray(owned) && owned.length >= max){
        full = true;
        this.addCoins(120);
      } else if (FL && typeof FL.giveRelic === 'function') FL.giveRelic(String(id));
    } catch(e){ full = true; this.addCoins(120); }
    p.chosen = true;
    return { ok:true, id:String(id), name:name, full:full,
             line: full ? this.txt('relicFull', '') : '' };
  },
  patchAbyss(){
    const FL = (typeof FX18 !== 'undefined') ? FX18 : null;
    if (!FL || typeof FL.afterFloorWin !== 'function' || FL.afterFloorWin._fx45Wrapped) return false;
    const prev = FL.afterFloorWin, orig = prev.bind(FL), self = this;
    const wrapped = function(kind){
      let before = 0;
      try { before = self.coins(); } catch(e){}
      const out = orig(kind);
      try {
        self.tickDay();
        self.decayCoins(before);
        if (out && out.cleared && out.floor) self.openSignpost(out.floor);
      } catch(e){ console.warn('[fx45 sign]', e); }
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    FL.afterFloorWin = wrapped;
    return true;
  },

  /* ---------------- 委托行 ---------------- */
  itemIds(){
    const D = this.D(); if (!D) return [];
    let ids = [];
    if (D.ITEMS && !Array.isArray(D.ITEMS)) ids = Object.keys(D.ITEMS);
    else if (Array.isArray(D.ITEM_LIST)) ids = D.ITEM_LIST.map(x => x && (x.id || x.key)).filter(Boolean);
    const out = [];
    ids.forEach(id => {
      try {
        const it = (typeof D.item === 'function') ? D.item(id) : (D.ITEMS && D.ITEMS[id]);
        if (it && it.name && this.num(it.sell, 0) > 0) out.push({ id:String(id), name:it.name, emoji:it.emoji || '·', sell:this.num(it.sell, 0) });
      } catch(e){}
    });
    return out;
  },
  guildBoards(){
    const f = this.ensure(); if (!f) return [];
    this.tickDay();
    if (f.guild.day === this.day() && f.guild.boards.length) return f.guild.boards;
    const items = this.itemIds();
    const c = this.cfg();
    const count = Math.max(1, this.num(c.guildBoards, 3) + (this.specOn('field', 2) ? 1 : 0));
    const boards = [];
    for (let i = 0; i < count && items.length; i++){
      const it = items[this.hash('fx45guild:' + this.day() + ':' + i + ':item') % items.length];
      let n = 1 + (this.hash('fx45guild:' + this.day() + ':' + i + ':n') % Math.max(1, this.num(c.guildItemMax, 3)));
      if (this.specOn('field', 1)) n = Math.max(1, n - 1);
      let coins = Math.round(it.sell * n * this.num(c.guildCoinRatio, 0.85));
      if (this.specOn('field', 4)) coins = Math.round(coins * 1.3);
      const star = this.specOn('field', 3) ? 2 : 1;
      boards.push({ key:'b' + i, itemId:it.id, name:it.name, emoji:it.emoji,
                    n:n, coins:coins, star:star, done:false, line:'' });
    }
    f.guild.day = this.day(); f.guild.boards = boards;
    return boards;
  },
  guildLine(i){
    const D = this.D(), lines = (D && D.FX45_GUILD_LINES) || [];
    if (!lines.length) return '';
    return String(lines[this.hash('fx45gline:' + this.day() + ':' + i) % lines.length] || '');
  },
  guildDeliver(i){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    const boards = this.guildBoards();
    const b = boards[Math.floor(this.num(i, -1))];
    if (!b || b.done) return { ok:false, why:'none' };
    const free = this.specOn('field', 5) &&
      (this.hash('fx45free:' + this.day() + ':' + b.key) % 5 === 0);
    if (!free){
      let has = false;
      try { has = !!(typeof World !== 'undefined' && World && typeof World.has === 'function' &&
        World.has({ [b.itemId]:b.n })); } catch(e){ has = false; }
      if (!has) return { ok:false, why:'need', name:b.name, n:b.n };
      try { World.pay({ [b.itemId]:b.n }); } catch(e){ return { ok:false, why:'need' }; }
    }
    this.addCoins(b.coins);
    let star = 0;
    if (f.guild.starGot < this.num(this.cfg().guildStarMax, 2)){
      star = this.addStar(b.star, 'silent');
      f.guild.starGot += star;
    }
    b.done = true;
    b.line = this.guildLine(i);
    return { ok:true, coins:b.coins, star:star, free:free, line:b.line, name:b.name };
  },

  /* ---------------- 观星台 ---------------- */
  obsDirs(){ const D = this.D(); return Array.isArray(D && D.FX45_OBS_DIRS) ? D.FX45_OBS_DIRS : []; },
  winDir(day){ const d = this.obsDirs(); return d.length ? d[this.hash('fx45win:' + day) % d.length].id : ''; },
  brightDir(day){
    const d = this.obsDirs(); if (!d.length) return '';
    const win = this.winDir(day + 1);
    const r = this.hash('fx45bright:' + day) % 2;
    if (r === 0) return win;
    const other = d.filter(x => x.id !== win);
    return other.length ? other[this.hash('fx45other:' + day) % other.length].id : win;
  },
  obsClues(){
    const f = this.ensure(); if (!f) return [];
    this.tickDay();
    const bright = this.brightDir(this.day());
    const extra = this.specOn('trade', 3);
    return this.obsDirs().map(d => ({
      id:d.id, name:d.name, emoji:d.emoji,
      clue:d.clue, bright:d.id === bright,
      hint: extra && d.id === bright ? this.txt('obsClue', '') + '这颗亮些。' : ''
    }));
  },
  obsPay(){ return this.num(this.cfg().obsPayBase, 1.8) +
    this.num(this.cfg().obsPayPerTrade, 0.08) * this.specLv('trade'); },
  obsMaxBet(){ return this.num(this.cfg().obsBetMax, 600) + 100 * this.specLv('trade'); },
  obsBetsPerDay(){ return this.num(this.cfg().obsBetPerDay, 1) + (this.specOn('trade', 5) ? 1 : 0); },
  obsBet(n, dir){
    const f = this.ensure(); if (!f) return { ok:false };
    this.tickDay();
    if (f.obs.pending.length >= this.obsBetsPerDay()) return { ok:false, why:'already' };
    if (!this.obsDirs().some(d => d.id === String(dir))) return { ok:false, why:'bad' };
    n = Math.round(this.num(n, 0));
    if (n < this.num(this.cfg().obsBetMin, 50)) return { ok:false, why:'min' };
    if (n > this.obsMaxBet()) return { ok:false, why:'max' };
    if (!this.takeCoins(n)) return { ok:false, why:'coins' };
    f.obs.pending.push({ day:this.day(), stake:n, dir:String(dir), pay:this.obsPay() });
    f.obs.bets += 1;
    return { ok:true, stake:n, dir:String(dir) };
  },
  obsLine(kind, seed){
    const D = this.D(), o = (D && D.FX45_OBS_LINES) || {}, arr = o[kind] || [];
    if (!arr.length) return '';
    return String(arr[this.hash('fx45obsline:' + seed) % arr.length] || '');
  },
  obsResolve(f){
    f = f || this.ensure();
    if (!f) return null;
    if (!Array.isArray(f.obs.pending)) f.obs.pending = [];
    const queue = f.obs.pending.slice();
    if (!queue.length) return null;
    f.obs.pending = [];
    let last = null;
    queue.forEach(p => {
      const win = this.winDir(p.day + 1);
      const hit = p.dir === win;
      let back = hit ? Math.round(p.stake * this.num(p.pay, 1.8)) : 0;
      if (!hit && this.specOn('trade', 4)) back = Math.round(p.stake * 0.2);
      if (back > 0) this.addCoins(back);
      const rec = { day:p.day, stake:p.stake, dir:p.dir, win:win, hit:hit,
                    back:back, line:this.obsLine(hit ? 'win' : 'lose', p.day + ':' + p.dir) };
      f.obs.last = rec;
      f.obs.history.unshift(rec);
      last = rec;
    });
    const keep = Math.max(1, this.num(this.cfg().obsKeep, 14));
    if (f.obs.history.length > keep) f.obs.history.length = keep;
    return last;
  },
  obsState(){
    const f = this.ensure(); if (!f) return { pending:null, last:null, history:[] };
    this.tickDay();
    return { pending:f.obs.pending.slice(), last:f.obs.last, history:f.obs.history.slice(),
             bets:f.obs.bets, max:this.obsBetsPerDay(), maxBet:this.obsMaxBet(), pay:this.obsPay() };
  },

  /* ---------------- 装配 ---------------- */
  install(){
    try { this.ensure(); } catch(e){}
    try { this.tickDay(); } catch(e){}
    try { this.patchExp(); } catch(e){ console.warn('[fx45 exp]', e); }
    try { this.patchAbyss(); } catch(e){ console.warn('[fx45 abyss]', e); }
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('newDay', () => { try { this.tickDay(); } catch(e){} });
        Hooks.on('loaded', () => { try { this.ensure(); this.tickDay(); this.patchExp(); this.patchAbyss(); } catch(e){} });
        Hooks.on('stateReset', () => { try { this.ensure(); this.tickDay(); } catch(e){} });
      }
    } catch(e){ console.warn('[fx45 hooks]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.FX45 = FX45;
