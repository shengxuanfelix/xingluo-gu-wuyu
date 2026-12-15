/* =========================================================
   world13.js —— FX1.6 规则层（山谷社区 / 深渊纪念 / HUD 格式化）
   ---------------------------------------------------------
   加载位置：world12.js 之后、ui13.js 之前（index.html 里排在 ui 之前）。
   只做规则，不碰 DOM；数值存 state.world.fx16，懒补默认值。
   ========================================================= */
'use strict';

const FX16 = {
  /* ---------------------------------------------------------
     0. 基础工具
     --------------------------------------------------------- */
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  cfg(){ return (this.data().FX16_COMMUNITY) || { levels:[], posts:[], wishes:[], wall:[] }; },
  memCfg(){ return (this.data().FX16_ABYSS_MEMORY) || { items:[] }; },
  world(){ return (typeof World !== 'undefined') ? World : null; },
  ui(){ return (typeof UI !== 'undefined') ? UI : null; },
  fx(){ return (typeof FX !== 'undefined') ? FX : null; },

  w(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;
    try { return W.w(); } catch(e){ return null; }
  },
  today(){
    const W = this.world();
    if (W && typeof W.todayStr === 'function'){ try { return W.todayStr(); } catch(e){} }
    if (typeof state !== 'undefined' && state && state.world)
      return 'd' + (state.day || 1) + '_' + (state.world.clockMin || 0);
    return 'd1';
  },
  weekKey(){
    const d = (typeof state !== 'undefined' && state && state.day) ? state.day : 1;
    return 'w' + Math.floor((d - 1) / 7);
  },

  /* 懒补：老档没有 fx16 也能直接进社区 */
  ensure(){
    const w = this.w();
    if (!w) return { points:0, level:1, likes:{}, readDay:'', readPosts:[], week:null, wallRead:[], mem:{}, abyssClears:0, harvest:0, listen:0, visits:0 };
    if (!w.fx16 || typeof w.fx16 !== 'object') w.fx16 = {};
    const f = w.fx16;
    if (typeof f.points !== 'number') f.points = 0;
    if (typeof f.level !== 'number') f.level = 1;
    if (!f.likes || typeof f.likes !== 'object') f.likes = {};
    if (typeof f.readDay !== 'string') f.readDay = '';
    if (!Array.isArray(f.readPosts)) f.readPosts = [];
    if (!Array.isArray(f.wallRead)) f.wallRead = [];
    if (!f.mem || typeof f.mem !== 'object') f.mem = {};
    if (typeof f.abyssClears !== 'number') f.abyssClears = 0;
    if (typeof f.harvest !== 'number') f.harvest = 0;
    if (typeof f.listen !== 'number') f.listen = 0;
    if (typeof f.visits !== 'number') f.visits = 0;
    if (!f.week || typeof f.week !== 'object') f.week = null;
    const wk = this.weekKey();
    if (!f.week || f.week.key !== wk){
      f.week = { key:wk, base:this.rawCounters(), claimed:[], picks:this.pickWishes(wk) };
    }
    if (!Array.isArray(f.week.claimed)) f.week.claimed = [];
    if (!Array.isArray(f.week.picks) || f.week.picks.length !== 3) f.week.picks = this.pickWishes(wk);
    if (!f.week.base || typeof f.week.base !== 'object') f.week.base = this.rawCounters();
    return f;
  },

  /* ---------------------------------------------------------
     1. 计数器：能用累计 stats 的就用，不能的走自有计数
     --------------------------------------------------------- */
  rawCounters(){
    const w = this.w() || {};
    const st = w.stats || {};
    let runs = 0;
    try { runs = (typeof FX14 !== 'undefined') ? (FX14.abyss().runs || 0) : 0; } catch(e){ runs = 0; }
    const f = (w.fx16 || {});
    return {
      harvest: f.harvest || 0,
      fish: st.fish || 0,
      gift: st.gift || 0,
      mine: st.mine || 0,
      abyss: runs,
      listen: f.listen || 0,
      date: st.date || 0,
      dine: st.dine || 0
    };
  },
  counters(){
    const f = this.ensure();
    const now = this.rawCounters();
    const base = f.week.base || {};
    const out = {};
    Object.keys(now).forEach(k => { out[k] = Math.max(0, (now[k] || 0) - (base[k] || 0)); });
    return out;
  },

  /* ---------------------------------------------------------
     2. 动态墙：按天确定性抽 3-4 条
     --------------------------------------------------------- */
  posts(){
    const list = (this.cfg().posts || []).slice();
    if (!list.length) return [];
    const d = (typeof state !== 'undefined' && state && state.day) ? state.day : 1;
    let seed = d * 9301 + 49297;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = list.length - 1; i > 0; i--){
      const j = Math.floor(rnd() * (i + 1));
      const t = list[i]; list[i] = list[j]; list[j] = t;
    }
    const n = 3 + (d % 2);
    return list.slice(0, n);
  },
  likePost(id){
    const f = this.ensure();
    const d = this.today();
    const key = d + '|' + id;
    if (f.likes[key]) return { ok:false, msg:'这条你已经点过了' };
    f.likes[key] = 1;
    /* 只留最近 40 条点赞记录，避免存档无限膨胀 */
    const keys = Object.keys(f.likes);
    if (keys.length > 40) keys.slice(0, keys.length - 40).forEach(k => delete f.likes[k]);
    this.addPoints(2, '邻里动态 +2 社区值');
    return { ok:true, points:2 };
  },
  likedToday(id){
    const f = this.ensure();
    return !!f.likes[this.today() + '|' + id];
  },

  /* ---------------------------------------------------------
     3. 周心愿
     --------------------------------------------------------- */
  pickWishes(wk){
    const all = this.cfg().wishes || [];
    if (!all.length) return [];
    let seed = 7919;
    String(wk).split('').forEach(c => { seed = (seed * 31 + c.charCodeAt(0)) % 99991; });
    const idx = [];
    const used = {};
    while (idx.length < Math.min(3, all.length)){
      seed = (seed * 9301 + 49297) % 233280;
      const i = seed % all.length;
      if (!used[i]){ used[i] = 1; idx.push(i); }
    }
    return idx.map(i => all[i].id);
  },
  weekWishes(){
    const f = this.ensure();
    const all = this.cfg().wishes || [];
    return (f.week.picks || []).map(id => all.find(x => x.id === id)).filter(Boolean);
  },
  wishState(wish){
    const f = this.ensure();
    const c = this.counters();
    const have = Math.min(wish.need, c[wish.counter] || 0);
    return { have:have, need:wish.need, done:have >= wish.need, claimed:(f.week.claimed || []).indexOf(wish.id) >= 0 };
  },
  claimWish(id){
    const f = this.ensure();
    const wish = (this.cfg().wishes || []).find(x => x.id === id);
    if (!wish) return { ok:false, msg:'没有这条心愿' };
    if ((f.week.claimed || []).indexOf(id) >= 0) return { ok:false, msg:'已经领过了' };
    const st = this.wishState(wish);
    if (!st.done) return { ok:false, msg:'还没做完（' + st.have + '/' + st.need + '）' };
    f.week.claimed.push(id);
    const r = wish.reward || {};
    if (r.coins && typeof state !== 'undefined' && state) state.coins += r.coins;
    if (r.points) this.addPoints(r.points, null, true);
    if (typeof Sound !== 'undefined'){ try { Sound.play('coin'); } catch(e){} }
    const W = this.world();
    if (W && typeof W.refresh === 'function'){ try { W.refresh(); } catch(e){} }
    return { ok:true, reward:r };
  },

  /* ---------------------------------------------------------
     4. 社区值 / 等级
     --------------------------------------------------------- */
  levelOf(points){
    const lv = this.cfg().levels || [];
    let out = lv[0] || { lv:1, need:0, name:'路过的人', emoji:'🚶' };
    lv.forEach(l => { if (points >= l.need) out = l; });
    return out;
  },
  nextLevel(){
    const f = this.ensure();
    const lv = this.cfg().levels || [];
    return lv.find(l => l.need > f.points) || null;
  },
  addPoints(n, label, silent){
    const f = this.ensure();
    const before = f.level;
    f.points = Math.max(0, (f.points || 0) + (Number(n) || 0));
    const now = this.levelOf(f.points);
    f.level = now.lv;
    const W = this.world();
    if (W && typeof W.refresh === 'function'){ try { W.refresh(); } catch(e){} }
    if (!silent && label && this.fx() && typeof this.fx().gain === 'function'){
      try { this.fx().gain(label, 'event'); } catch(e){}
    }
    if (now.lv > before){
      if (now.item) this.grantItem(now.item);
      if (now.story && f.wallRead.indexOf(now.story) < 0) f.wallRead.push(now.story);
      if (this.fx() && typeof this.fx().gain === 'function'){
        try { this.fx().gain('🏘️ 社区 Lv.' + now.lv + ' · ' + now.name, 'level'); } catch(e){}
      }
      if (typeof Sound !== 'undefined'){ try { Sound.play('level'); } catch(e){} }
    }
    return f.points;
  },
  grantItem(id){
    const W = this.world();
    if (!W || typeof W.add !== 'function') return false;
    try { W.add(id, 1); return true; } catch(e){ return false; }
  },

  /* ---------------------------------------------------------
     5. 墙上的名字 / 贡献榜
     --------------------------------------------------------- */
  wall(){
    const f = this.ensure();
    const all = this.cfg().wall || [];
    return all.map(w => ({ w:w, unlocked:f.level >= (all.indexOf(w) + 1) }));
  },
  board(){
    const total = Math.max(1, this.ensure().points);
    const rows = (this.cfg().board || []).map(x => ({
      name:x.name, emoji:x.emoji, score:Math.round(total * x.w)
    }));
    rows.push({ name:'你', emoji:'👤', score:total, me:true });
    rows.sort((a, b) => b.score - a.score);
    return rows;
  },

  /* ---------------------------------------------------------
     6. 深渊纪念品：打通 / 里程碑
     --------------------------------------------------------- */
  abyssMem(){
    const f = this.ensure();
    const items = this.memCfg().items || [];
    return items.map(it => ({ item:it, got:!!f.mem[it.id], n:f.mem[it.id] || 0 }));
  },
  memCount(){
    const f = this.ensure();
    return (this.memCfg().items || []).filter(it => f.mem[it.id]).length;
  },
  memTotal(){ return (this.memCfg().items || []).length; },
  condMet(cond){
    const f = this.ensure();
    let best = 0;
    try { best = (typeof FX14 !== 'undefined') ? (FX14.abyss().best || 0) : 0; } catch(e){ best = 0; }
    if (!cond) return false;
    if (cond === 'clear') return f.abyssClears >= 1;
    if (cond === 'clear2') return f.abyssClears >= 2;
    const m = /^best>=(\d+)$/.exec(cond);
    if (m) return best >= Number(m[1]);
    return false;
  },
  /* 返回本次新拿到的纪念品 id 列表 */
  checkAbyssMemory(){
    const f = this.ensure();
    const got = [];
    (this.memCfg().items || []).forEach(it => {
      if (f.mem[it.id]) return;
      if (!this.condMet(it.cond)) return;
      f.mem[it.id] = 1;
      this.grantItem(it.id);
      got.push(it.id);
    });
    if (got.length){
      const W = this.world();
      if (W && typeof W.save === 'function'){ try { W.save(); } catch(e){} }
      if (this.fx() && typeof this.fx().gain === 'function'){
        try { this.fx().gain('🕳️ 纪念品 +' + got.length, 'event'); } catch(e){}
      }
    }
    return got;
  },
  abyssCleared(){
    const f = this.ensure();
    let cleared = false;
    try { cleared = !!(typeof FX14 !== 'undefined' && FX14.abyss().cleared); } catch(e){ cleared = false; }
    return cleared || f.abyssClears > 0;
  },
  /* 这一层是否刚好是里程碑 */
  milestoneFor(floor){
    return (this.memCfg().milestones || []).find(m => m.floor === floor) || null;
  },

  /* ---------------------------------------------------------
     7. HUD：千分位 + 悬停提示（只改显示，不动存档）
     --------------------------------------------------------- */
  comma(n){
    const v = Math.round(Number(n) || 0);
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  },
  paintHud(){
    if (typeof document === 'undefined') return;
    const $ = id => document.getElementById(id);
    const hud = this.data().FX16_HUD || {};
    const coins = $('coins');
    if (coins){
      const raw = Number(String(coins.textContent).replace(/[^\d.-]/g, '')) || 0;
      const txt = this.comma(raw);
      if (coins.textContent !== txt) coins.textContent = txt;
      coins.parentElement && coins.parentElement.setAttribute('title', hud.coins || '');
    }
    const tips = [
      ['petCoins', hud.petCoins, 'pet'],
      ['happy', hud.happy, 'happy'],
      ['playerName', hud.name, 'name'],
      ['staminaTxt', hud.stamina, 'stamina'],
      ['lvTxt', hud.exp, 'lv']
    ];
    tips.forEach(([id, tip]) => {
      const el = $(id);
      if (!el || !tip) return;
      const host = (id === 'staminaTxt') ? el.closest('.bar') : (id === 'lvTxt' ? el.closest('.bar') : el);
      if (host) host.setAttribute('title', tip);
    });
    const pcoin = $('petCoins');
    if (pcoin){
      const n = (String(pcoin.textContent).match(/\d+/) || [0])[0];
      const want = '🐾 ' + this.comma(n);
      if (pcoin.textContent !== want) pcoin.textContent = want;
    }
    const day = document.querySelector('.dayinfo');
    if (day) day.setAttribute('title', hud.day || '');
    const clock = $('clock');
    if (clock) clock.setAttribute('title', hud.clock || '');
    const hcoin = $('happy');
    if (hcoin){
      /* 幸福 chips 的等级 class 由 Happiness 自己挂，这里不动 class */
      const n = (String(hcoin.textContent).match(/\d+/) || [0])[0];
      const want = '😊 ' + n;
      if (hcoin.textContent !== want) hcoin.textContent = want;
    }
  },

  /* ---------------------------------------------------------
     8. 初始化：钩子 / 包装
     --------------------------------------------------------- */
  patchAbyss(){
    if (typeof FX14 === 'undefined' || FX14._fx16Patched) return;
    const self = this;
    const origEnd = FX14.endRun.bind(FX14);
    FX14.endRun = function(win){
      const r = origEnd(win);
      try {
        const f = self.ensure();
        if (win){
          self.addPoints(6, null, true);
          const clearedNow = (() => {
            try { return FX14.abyss().cleared && f.abyssClears === 0; } catch(e){ return false; }
          })();
          if (!win) return r;
        }
        /* 通关判定：cleared 由 FX14 自己置位，这里数次数 */
        try {
          const a = FX14.abyss();
          if (a && a.cleared && !f._lastCleared){
            f.abyssClears = (f.abyssClears || 0) + 1;
            f._lastCleared = true;
            self.addPoints(40, null, true);
            const rw = self.memCfg().reward || {};
            if (typeof state !== 'undefined' && state && rw.coins) state.coins += rw.coins;
            if (rw.petCoins && state && state.world) state.world.petCoins = (state.world.petCoins || 0) + rw.petCoins;
            if (rw.exp && typeof addExp === 'function') addExp(rw.exp);
            if (self.fx() && typeof self.fx().gain === 'function'){
              try { self.fx().gain('🕳️ 谷底通关 · 纪念品已入柜', 'win'); } catch(e){}
            }
          }
        } catch(e){}
        const got = self.checkAbyssMemory();
        if (got.length && self.fx() && typeof self.fx().gain === 'function'){
          got.forEach(id => {
            const it = (self.memCfg().items || []).find(x => x.id === id);
            if (it) { try { self.fx().gain((it.emoji || '🎖') + ' ' + it.name, 'event'); } catch(e){} }
          });
        }
      } catch(e){ console.error('[fx16 abyss]', e); }
      return r;
    };
    FX14._fx16Patched = true;
  },

  patchListen(){
    if (typeof Diva === 'undefined' || Diva._fx16Patched) return;
    const self = this;
    const orig = Diva.listen.bind(Diva);
    Diva.listen = function(id, idx){
      const r = orig(id, idx);
      try {
        if (r && r.ok !== false){
          const f = self.ensure();
          f.listen = (f.listen || 0) + 1;
          self.addPoints(3, null, true);
        }
      } catch(e){}
      return r;
    };
    Diva._fx16Patched = true;
  },

  init(){
    const self = this;
    try { this.patchAbyss(); } catch(e){ console.error('[fx16 patchAbyss]', e); }
    try { this.patchListen(); } catch(e){ console.error('[fx16 patchListen]', e); }
    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      Hooks.on('harvest', () => {
        try { const f = self.ensure(); f.harvest = (f.harvest || 0) + 1; } catch(e){}
      });
      Hooks.on('hud', () => { try { self.paintHud(); } catch(e){} });
      Hooks.on('loaded', () => { try { self.ensure(); self.paintHud(); } catch(e){} });
      Hooks.on('newDay', () => { try { self.ensure(); } catch(e){} });
      Hooks.on('sceneSwitch', (p) => {
        try {
          if (p && p.id === 'community'){ const f = self.ensure(); f.visits = (f.visits || 0) + 1; }
        } catch(e){}
      });
    }
  }
};

FX16.init();
