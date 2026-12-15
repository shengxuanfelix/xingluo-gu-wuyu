/* =========================================================
   星洛谷狂想曲 FX1.8 · 谷底深渊扩展 · 规则层
   ---------------------------------------------------------
   本轮把「打赢一层 = 下一层」改成一条真正的层内路线：
     每层 3 步，前两步在战斗 / 事件 / 宝箱 / 营火之间选，
     第 3 步是层末守卫（有三成会变成精英）。
   生命跨节点、跨层连续 —— 只在营火、事件、小胜后回一点，
   这是难度上升的主要来源，也让「下一步走哪」变成真正的决定。

   不修改 world10.js / ui14.js，全部用包装 + 新增实现。
   ========================================================= */
const FX18 = {
  /* =========================================================
     一、状态
     ========================================================= */
  ensure(){
    const w = World.w();
    if (!w.fx18 || typeof w.fx18 !== 'object'){
      w.fx18 = {
        active:false, hp:0, maxHp:0, maxHpAdj:0, step:1,
        relics:[], tempBonus:{}, choices:[], node:null,
        log:[], seen:[], k:0, deep:0, wins:0, deaths:0
      };
    }
    const r = w.fx18;
    if (!Array.isArray(r.relics)) r.relics = [];
    if (!Array.isArray(r.choices)) r.choices = [];
    if (!Array.isArray(r.log)) r.log = [];
    if (!Array.isArray(r.seen)) r.seen = [];
    if (!r.tempBonus || typeof r.tempBonus !== 'object') r.tempBonus = {};
    if (typeof r.step !== 'number') r.step = 1;
    if (typeof r.maxHpAdj !== 'number') r.maxHpAdj = 0;
    return r;
  },
  run(){ return this.ensure(); },
  cfg(){ return (typeof DATA !== 'undefined' && DATA.FX18) || {}; },
  floors(){ return (DATA.ABYSS && DATA.ABYSS.floors) || 12; },
  nodesPerFloor(){ return this.cfg().nodesPerFloor || 3; },

  hasPartner(){
    try {
      const s = FX14.partnerSlots();
      return !!(s && (s.npc || s.diva || s.both));
    } catch(e){ return false; }
  },

  /* =========================================================
     二、遗物与本次下潜的加成
     ---------------------------------------------------------
     遗物只换算成 meta 数值，不写进引擎 RELIC_LIBRARY
     （那边遇到未知 id 会发 UNKNOWN_RELIC 警告）。
     ========================================================= */
  relicDef(id){ return (DATA.ABYSS_RELIC_MAP || {})[id] || null; },
  hasRelic(id){ return this.ensure().relics.indexOf(id) >= 0; },
  relicList(){
    return this.ensure().relics.map(id => this.relicDef(id)).filter(Boolean);
  },
  giveRelic(id){
    const r = this.ensure();
    const def = this.relicDef(id);
    if (!def) return null;
    if (r.relics.indexOf(id) >= 0) return null;               /* 不叠同一件 */
    if (r.relics.length >= (this.cfg().relicMax || 6)) return null;
    r.relics.push(id);
    return def;
  },
  dropRandomRelic(){
    const r = this.ensure();
    if (!r.relics.length) return null;
    const i = Math.floor(Math.random() * r.relics.length);
    const id = r.relics.splice(i, 1)[0];
    return this.relicDef(id);
  },
  /* 遗物 + 事件临时加成 */ 
  relicBonus(){
    const out = { maxHp:0, energy:0, strength:0, draw:0, damage:0 };
    const add = (bonus) => {
      if (!bonus) return;
      Object.keys(bonus).forEach(k => {
        if (typeof out[k] === 'number') out[k] += (bonus[k] || 0);
      });
    };
    this.ensure().relics.forEach(id => {
      const d = this.relicDef(id);
      if (d) add(d.bonus);
    });
    add(this.ensure().tempBonus);
    return out;
  },
  /* 本次下潜的真实生命上限：meta（武器 + 伴侣）+ 遗物 + 事件调整 */
  maxHp(){
    let base = 80;
    try { base = FX14.metaGrowth().maxHp; } catch(e){}
    const r = this.ensure();
    return Math.max(20, Math.round(base + this.relicBonus().maxHp + (r.maxHpAdj || 0)));
  },
  hp(){
    const r = this.ensure();
    const mx = this.maxHp();
    return Math.max(0, Math.min(r.hp || 0, mx));
  },
  setHp(v){
    const r = this.ensure();
    r.hp = Math.max(0, Math.min(Math.round(v), this.maxHp()));
    return r.hp;
  },
  heal(n){
    this.setHp(this.hp() + Math.round(n));
    return this.hp();
  },
  healPct(p){ return this.heal(this.maxHp() * p); },

  /* =========================================================
     三、开局 / 结束
     ========================================================= */
  battleAlive(a){
    try {
      const b = (a || FX14.abyss()).battle;
      return !!(b && typeof b.getState === 'function' && b.getState());
    } catch(e){ return false; }
  },

  beginRun(){
    const a = FX14.abyss();
    if (this.battleAlive(a)) return { ok:false, msg:'还在战斗里' };
    const r = this.ensure();
    if (r.active){
      if (!r.choices.length) r.choices = this.genChoices();
      World.refresh();
      return { ok:true, resumed:true };
    }
    r.active = true;
    r.maxHpAdj = 0;
    r.tempBonus = {};
    r.hp = this.maxHp();
    r.step = 1;
    r.node = null;
    r.log = [];
    r.seen = [];
    r.choices = this.genChoices();
    World.refresh();
    try { Sound.play('ui'); } catch(e){}
    return { ok:true, fresh:true, hp:r.hp };
  },

  /* 放弃这次下潜、从头开始（遗物保留，生命回满） */
  restartRun(){
    const r = this.ensure();
    r.active = true;
    r.maxHpAdj = 0;
    r.tempBonus = {};
    r.hp = this.maxHp();
    r.step = 1;
    r.node = null;
    r.choices = this.genChoices();
    r.log = [];
    this.logPush('重新整理行装，从第 ' + FX14.abyss().floor + ' 层再来一次');
    World.refresh();
    return { ok:true };
  },

  finishRun(reason){
    const a = FX14.abyss();
    const r = this.ensure();
    a.inBattle = false;
    a.battle = null;
    a.battleId = null;
    r.active = false;
    r.node = null;
    r.step = 1;
    r.tempBonus = {};
    r.choices = [];
    if (reason === 'lose'){
      const floor = Math.max(1, a.floor || 1);
      r.deaths = (r.deaths || 0) + 1;
      a.floor = Math.max(1, floor - 1);
      const lost = this.dropRandomRelic();
      r.hp = Math.round(this.maxHp() * (this.cfg().retryHealPct || 0.6));
      this.logPush('第 ' + floor + ' 层力竭，退回第 ' + a.floor + ' 层' +
        (lost ? '，遗物「' + lost.name + '」碎了' : ''));
      try { Hooks.fire('fx14Abyss', { phase:'lose', floor:floor, fx18:true }); } catch(e){}
    } else {
      r.hp = Math.round(this.maxHp() * (this.cfg().retryHealPct || 0.6));
      this.logPush(reason === 'retreat' ? '主动撤退，层数不变，遗物都还在' : '本次下潜结束');
    }
    World.refresh();
    return { ok:true, reason:reason };
  },

  logPush(text){
    const r = this.ensure();
    r.log.push({ t: text, d: Date.now() });
    if (r.log.length > 40) r.log.shift();
    return text;
  },

  /* =========================================================
     四、生成岔路
     ========================================================= */
  pickWeighted(list){
    const total = list.reduce((s, x) => s + (x.w || 0), 0);
    if (total <= 0) return list[0];
    let roll = Math.random() * total;
    for (let i = 0; i < list.length; i++){
      roll -= (list[i].w || 0);
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  },

  genChoices(){
    const r = this.ensure();
    const a = FX14.abyss();
    const f = Math.max(1, Math.min(this.floors(), a.floor || 1));
    const last = r.step >= this.nodesPerFloor();
    if (last){
      const out = [this.makeChoice('guard', f)];
      /* 层末有概率额外给一条更险的路 */
      if (Math.random() < (f >= 3 ? 0.55 : 0.3)) out.push(this.makeChoice('elite', f));
      return out;
    }
    const pool = (this.cfg().nodeWeights || [{ type:'battle', w:1 }]).slice();
    const types = [];
    while (types.length < 2 && pool.length){
      const t = this.pickWeighted(pool);
      const i = pool.indexOf(t);
      if (i >= 0) pool.splice(i, 1);
      types.push(t.type);
    }
    return types.map(t => this.makeChoice(t, f));
  },

  makeChoice(type, floor){
    const f = floor || Math.max(1, FX14.abyss().floor || 1);
    const evPool = DATA.ABYSS_EVENTS || [];
    if (type === 'event'){
      const r = this.ensure();
      const fresh = evPool.filter(e => r.seen.indexOf(e.id) < 0);
      const pool = fresh.length ? fresh : evPool;
      const weights = pool.map(e => ({ id:e.id, w:e.weight || 8 }));
      const pick = this.pickWeighted(weights);
      const ev = evPool.find(e => e.id === pick.id) || evPool[0];
      return { type:'event', evId: ev.id, title: ev.name, emoji: ev.emoji, sub:'里面有人留下过什么' };
    }
    if (type === 'treasure'){
      return { type:'treasure', title:'翻倒的木箱', emoji:'📦',
        sub:'锁已经坏了，里面可能有好东西，也可能有别的' };
    }
    if (type === 'rest'){
      return { type:'rest', title:'阶角的火堆', emoji:'🔥',
        sub:'火还没灭，可以歇一会儿' };
    }
    /* 战斗类 */
    const kind = (type === 'guard' || type === 'elite') ? type : 'battle';
    const foes = this.rollFoes(f, kind);
    /* 双敌人同名时别写成「守钟人、守钟人」，改成「守钟人 ×2」 */
    const nameList = foes.map(e => e.name);
    const uniq = nameList.filter((n, i) => nameList.indexOf(n) === i);
    const names = uniq.length === 1 && nameList.length > 1
      ? uniq[0] + ' ×' + nameList.length
      : nameList.join('、');
    return {
      type: kind, foes: foes,
      title: kind === 'elite' ? '精英 · ' + names : (kind === 'guard' ? '层末守卫 · ' + names : names),
      emoji: (DATA.ABYSS.enemies.find(x => x.id === (foes[0] && foes[0].enemyId)) || {}).emoji || '👤',
      sub: kind === 'elite' ? '比守卫更硬，但会掉一张稀有牌'
        : (kind === 'guard' ? '这一层的出口堵在这里' : '挡在路上的东西'),
      danger: kind === 'elite' ? 3 : (kind === 'guard' ? 2 : 1)
    };
  },

  /* 池内强度比：同一层的怪里，血最厚的记 1，最薄的接近 0。
     用它保留「某只怪比另一只硬」的个性，同时把绝对值压到可打的区间。 */
  poolRatio(base, floor, pool){
    const list = pool && pool.length ? pool : this.poolFor(floor);
    let lo = Infinity, hi = -Infinity;
    list.forEach(e => {
      const hp = e.hp || 1;
      if (hp < lo) lo = hp;
      if (hp > hi) hi = hp;
    });
    /* 池里只有一种怪时没有「强弱比」可言，取中性值 */
    if (!isFinite(lo) || hi <= lo) return 0.5;
    return Math.max(0, Math.min(1, ((base.hp || lo) - lo) / (hi - lo)));
  },

  scaleEnemy(base, floor, kind, pool){
    const cfg = this.cfg();
    const sc = kind === 'elite' ? (cfg.eliteScale || { hp:1.5, dmg:1.2 })
             : (kind === 'guard' ? (cfg.guardScale || { hp:1.2, dmg:1.05 })
             : { hp:1, dmg:1 });
    const f = Math.max(1, floor);
    const ratio = this.poolRatio(base, f, pool);
    const hpBase = cfg.hpBase || 20, hpPer = cfg.hpPerFloor || 4.2;
    const rMin = cfg.hpRatioMin || 0.78, rSpan = cfg.hpRatioSpan || 0.36;
    const hp = Math.max(8, Math.round((hpBase + f * hpPer) * (rMin + rSpan * ratio) * sc.hp));
    const dmgScale = ((cfg.dmgBase || 0.78) + (cfg.dmgPerFloor || 0.022) * f) * sc.dmg;
    const intents = (base.intents || []).map(it => Object.assign({}, it, {
      value: it.value ? Math.max(1, Math.round(it.value * dmgScale)) : it.value
    }));
    const buffs = {};
    if (kind === 'elite'){
      buffs.STRENGTH = 1;
      if (f >= 7) buffs.THORNS = 2;
    }
    return {
      id: base.id + (kind === 'elite' ? '_elite' : ''),
      enemyId: base.id,
      name: base.name,
      emoji: base.emoji,
      hp: hp, maxHp: hp, block: 0,
      buffs: buffs,
      intents: intents
    };
  },

  /* 层数窗口之外的兜底：取「最近的一层」的怪，别退回第 1 层那只。
     旧版第 11 层没有任何怪匹配，于是丢出回声鼠 —— 比第 2 层还好打。 */
  poolFor(floor){
    const all = DATA.ABYSS.enemies || [];
    const hit = all.filter(e => floor >= e.floor[0] && floor <= e.floor[1]);
    if (hit.length) return hit;
    const below = all.filter(e => e.floor[0] <= floor).sort((a, b) => b.floor[0] - a.floor[0]);
    if (below.length) return [below[0]];
    const above = all.filter(e => e.floor[0] >= floor).sort((a, b) => a.floor[0] - b.floor[0]);
    return above.length ? [above[0]] : [all[0]];
  },

  /* 只在一层出现的厚血怪物算 Boss，不进普通战的池子 */
  isBossLike(e){
    return !!(e && e.floor && e.floor[0] === e.floor[1] && (e.hp || 0) >= 80);
  },

  rollFoes(floor, kind){
    const f = Math.max(1, floor || 1);
    const pool = this.poolFor(f);
    const cfg = this.cfg();
    if (kind === 'guard' || kind === 'elite'){
      /* 层末挑池里血最厚的那只，别让守卫比小怪还软 */
      let boss = pool[0];
      pool.forEach(e => { if ((e.hp || 0) > (boss.hp || 0)) boss = e; });
      /* 真正的 Boss 层（第 12 层）允许直接上 Boss */
      const bossOnly = (DATA.ABYSS.enemies || []).filter(e => e.floor[0] === f && e.floor[1] === f);
      if (bossOnly.length && kind === 'guard') boss = bossOnly[0];
      return [this.scaleEnemy(boss, f, kind, kind === 'guard' ? bossOnly.concat(pool) : pool)];
    }
    /* 普通战不要 Boss：第 12 层只有 Boss 一只怪，那就用下面几层的 */
    let usePool = pool.filter(e => !this.isBossLike(e));
    if (!usePool.length){
      const all = DATA.ABYSS.enemies || [];
      const below = all.filter(e => e.floor[0] <= f && !this.isBossLike(e))
        .sort((a, b) => b.floor[0] - a.floor[0]);
      usePool = below.length ? [below[0]] : pool;
    }
    const pick = () => usePool[Math.floor(Math.random() * usePool.length)];
    const n = (f >= (cfg.groupFromFloor || 4) && Math.random() < (cfg.groupChance || 0.4)) ? 2 : 1;
    const out = [];
    for (let i = 0; i < n; i++) out.push(this.scaleEnemy(pick(), f, 'battle', usePool));
    return out;
  },

  /* =========================================================
     五、进入节点
     ========================================================= */
  pick(idx){
    const r = this.ensure();
    const ch = r.choices[Number(idx)];
    if (!ch) return { ok:false, msg:'这条路已经关了' };
    if (ch.type === 'battle' || ch.type === 'guard' || ch.type === 'elite') return this.enterBattle(ch);
    if (ch.type === 'event'){
      r.node = { type:'event', evId: ch.evId };
      this.markSeen(ch.evId);
      World.refresh();
      return { ok:true, panel:'event' };
    }
    if (ch.type === 'treasure'){
      r.node = { type:'treasure' };
      World.refresh();
      return { ok:true, panel:'treasure' };
    }
    if (ch.type === 'rest'){
      r.node = { type:'rest', done:false };
      World.refresh();
      return { ok:true, panel:'rest' };
    }
    return { ok:false };
  },

  markSeen(id){
    const r = this.ensure();
    if (id && r.seen.indexOf(id) < 0){ r.seen.push(id); if (r.seen.length > 60) r.seen.shift(); }
  },

  /* 用当前遗物 + 生命起一场战斗。
     注意 weaponLevel 必须传 0：meta.maxHp 里已经含了武器收益，
     再传一次会被引擎的 computeMetaBonuses 重复计算（旧版本正是如此，
     玩家血量虚高，这也是本轮「太简单」的一部分原因）。 */
  enterBattle(ch){
    const a = FX14.abyss();
    const r = this.ensure();
    let meta = { maxHp:80, energy:3, strength:0, drawBonus:0, damageBonus:0 };
    try { meta = FX14.metaGrowth(); } catch(e){}
    const rb = this.relicBonus();
    const maxHp = this.maxHp();
    r.maxHp = maxHp;
    r.hp = Math.max(1, Math.min(r.hp || maxHp, maxHp));
    a.inBattle = true;
    let battle = null;
    try {
      if (typeof CardBattle !== 'undefined' && CardBattle.createBattle){
        CardBattle.setMetaGrowth({
          weaponLevel: 0,
          relics: [],
          companionBonus: {
            maxHp: (meta.maxHp - 80) + rb.maxHp,
            energy: (meta.energy - (DATA.ABYSS.energyPerTurn || 3)) + rb.energy,
            strength: (meta.strength || 0) + rb.strength,
            draw: (meta.drawBonus || 0) + rb.draw,
            damage: (meta.damageBonus || 0) + rb.damage
          },
          floor: a.floor
        });
        battle = CardBattle.createBattle({ floor:a.floor, rng:Math.random });
        const foes = ch.foes.map(f => ({
          id: f.id, enemyId: f.enemyId, name: f.name, emoji: f.emoji,
          hp: f.hp, maxHp: f.maxHp, block: 0, buffs: f.buffs || {}, intents: f.intents
        }));
        const started = battle.startBattle(foes, {
          floor: a.floor,
          deck: FX14.deckData(),
          player: { maxHp:80, hp:r.hp },
          handLimit: 10
        });
        if (started && started.ok === false) battle = null;
      }
    } catch(e){ console.error('[fx18 battle]', e); battle = null; }
    if (!battle){
      a.inBattle = false;
      return { ok:false, msg:'战斗没起来，返回准备页' };
    }
    a.battle = battle;
    a.battleId = battle.battleId || null;
    r.node = { type: ch.type, kind: ch.type, foes: ch.foes };
    World.refresh();
    return { ok:true, battle:true };
  },

  readBattleHp(){
    const a = FX14.abyss();
    const r = this.ensure();
    try {
      const st = (a.battle && typeof a.battle.getState === 'function') ? a.battle.getState() : null;
      if (st && st.player && typeof st.player.hp === 'number'){
        r.hp = Math.max(0, Math.round(st.player.hp));
      }
    } catch(e){}
    return r.hp;
  },

  /* 普通节点胜利：缩减奖励 + 少量回气，然后回到岔路 */
  afterNodeWin(){
    const a = FX14.abyss();
    const r = this.ensure();
    const kind = (r.node && r.node.kind) || 'battle';
    if (kind === 'guard' || kind === 'elite') return this.afterFloorWin(kind);
    const f = a.floor || 1;
    const cf = this.cfg();
    const rw = (cf.battleReward || (() => ({ coins:20, exp:6 })))(f, kind);
    if (rw.coins) state.coins += rw.coins;
    if (rw.exp && typeof addExp === 'function') addExp(rw.exp);
    let cardId = null;
    if (rw.card){
      cardId = this.rollCardReward(f, false);
      if (cardId) FX14.addCard(cardId);
    }
    const heal = Math.round(this.maxHp() * (cf.winHealPct || 0.08));
    this.heal(heal);
    /* 让「上一层带回来」那行在岔路页也能显示 */
    try {
      UI14._lastWin = {
        floor: f, coins: rw.coins || 0, exp: rw.exp || 0,
        items: [], newCard: !!cardId, at: Date.now()
      };
    } catch(e){}
    a.inBattle = false;
    a.battle = null;
    a.battleId = null;
    r.node = null;
    r.step = Math.min(this.nodesPerFloor(), (r.step || 1) + 1);
    r.k = (r.k || 0) + 1;
    r.wins = (r.wins || 0) + 1;
    this.logPush('第 ' + f + ' 层第 ' + (r.step - 1) + ' 段清空 · 金币 +' + rw.coins +
      ' · 生命回到 ' + this.hp() + '/' + this.maxHp());
    r.choices = this.genChoices();
    World.refresh();
    return { ok:true, reward:rw, cardId:cardId, heal:heal };
  },

  /* 层末守卫 / 精英倒下：走原来的整层奖励（金币、残页、加卡），层数 +1 */
  afterFloorWin(kind){
    const a = FX14.abyss();
    const r = this.ensure();
    const floor = a.floor || 1;
    let out = null;
    try {
      /* 原逻辑负责：整层金币/阅历、残页轮转、固定加卡、纪念品检查、floor+1 */
      out = this._origEndRun(true);
    } catch(e){ console.error('[fx18 floor win]', e); }
    /* 精英额外掉落 */
    let extra = '';
    if (kind === 'elite'){
      const cardId = this.rollCardReward(floor, true);
      if (cardId) FX14.addCard(cardId);
      const relic = this.giveRandomRelic();
      extra = ' · 精英掉落' + (relic ? '「' + relic.name + '」' : '一张稀有牌');
    }
    const heal = Math.round(this.maxHp() * (this.cfg().guardHealPct || 0.18));
    this.heal(heal);
    /* 通一层再补一口气：连续十二层只靠小胜回 8% 是撑不住的 */
    this.heal(this.maxHp() * (this.cfg().floorClearHealPct || 0.22));
    try {
      const ex = (this.cfg().floorClearExp || null);
      if (typeof ex === 'function' && typeof addExp === 'function') addExp(ex(floor));
    } catch(e){}
    a.inBattle = false;
    a.battle = null;
    a.battleId = null;
    r.node = null;
    r.step = 1;
    r.wins = (r.wins || 0) + 1;
    r.k = (r.k || 0) + 1;
    if (floor >= this.floors()){
      r.active = false;
      r.deep = Math.max(r.deep || 0, floor);
      r.choices = [];
      this.logPush('第十二层守住了。谷底的风第一次是暖的。');
    } else {
      r.deep = Math.max(r.deep || 0, floor);
      this.logPush('第 ' + floor + ' 层打通，生命回到 ' + this.hp() + '/' + this.maxHp() + extra);
      r.choices = this.genChoices();
    }
    World.refresh();
    return { ok:true, cleared:true, floor:floor, extra:extra, out:out };
  },

  /* 随机卡牌奖励：层数越高越容易出高稀有度 */
  rollCardReward(floor, elite){
    const cards = (DATA.ABYSS && DATA.ABYSS.cards) || [];
    if (!cards.length) return null;
    const f = Math.max(1, floor || 1);
    const w = c => {
      const rar = c.rarity || 1;
      const base = [0, 50, 28, 14, 6][Math.min(4, rar)] || 10;
      return Math.max(1, base + (rar >= 3 ? f : 0) + (elite && rar >= 3 ? 40 : 0));
    };
    const pick = this.pickWeighted(cards.map(c => ({ id:c.id, w:w(c) })));
    return pick && pick.id;
  },
  giveRandomRelic(){
    const r = this.ensure();
    if (r.relics.length >= (this.cfg().relicMax || 6)) return null;
    const pool = (DATA.ABYSS_RELICS || []).filter(x => r.relics.indexOf(x.id) < 0);
    if (!pool.length) return null;
    const pick = this.pickWeighted(pool.map(x => ({ id:x.id, w:Math.max(4, 30 - (x.rarity || 1) * 6) })));
    return pick ? this.giveRelic(pick.id) : null;
  },

  /* =========================================================
     六、事件
     ========================================================= */
  eventDef(id){ return (DATA.ABYSS_EVENTS || []).find(e => e.id === id) || null; },
  eventNode(){ const n = this.ensure().node; return (n && n.type === 'event') ? n : null; },

  optUsable(opt){
    if (!opt) return false;
    if (opt.need && opt.need.coins && state.coins < opt.need.coins) return false;
    return true;
  },

  resolveEvent(optIdx){
    const r = this.ensure();
    const node = this.eventNode();
    if (!node) return { ok:false, msg:'这里没有事件' };
    const ev = this.eventDef(node.evId);
    if (!ev) return { ok:false };
    /* 有些入口（读档续上、测试直接构造）不会经过 pick，
       这里再兜一次「听过就记下」，避免同一事件反复出现 */
    this.markSeen(ev.id);
    const opt = ev.opts[Number(optIdx)];
    if (!opt) return { ok:false };
    if (!this.optUsable(opt)) return { ok:false, msg:'条件不够' };

    let effs = opt.eff || [];
    let text = opt.result || '';
    if (opt.effWithPartner && this.hasPartner()) effs = opt.effWithPartner;
    if (opt.risk){
      let chance = Number(opt.risk.chance) || 0.5;
      /* 有伴侣在旁边，冒险的成功率略高一点 */
      if (this.hasPartner()) chance = Math.min(0.95, chance + 0.10);
      if (Math.random() < chance){
        effs = opt.risk.win || [];
        text = opt.resultWin || text;
      } else {
        effs = opt.risk.lose || [];
        text = opt.resultLose || text;
      }
    }
    const gains = [];
    effs.forEach(e => {
      const line = this.applyEff(e);
      if (line) gains.push(line);
    });
    r.node = null;
    r.step = Math.min(this.nodesPerFloor(), (r.step || 1) + 1);
    this.logPush('事件「' + ev.name + '」：' + (opt.label || '') + (gains.length ? ' → ' + gains.join('，') : ''));
    r.choices = this.genChoices();
    World.refresh();
    return { ok:true, text:text, gains:gains, title:ev.name, emoji:ev.emoji };
  },

  applyEff(e){
    const r = this.ensure();
    if (!e || !e.k) return '';
    switch (e.k){
      case 'hp': {
        const before = this.hp();
        this.heal(e.v);
        const d = this.hp() - before;
        return d === 0 ? '' : ('生命 ' + (d > 0 ? '+' + d : d));
      }
      case 'hpPct': {
        const before = this.hp();
        this.heal(this.maxHp() * e.v);
        /* 事件不能在准备页把人打到 0：血见底时留一口气，
           否则会出现「0/80 还能继续选路」的怪状态 */
        if (this.hp() < 1 && !FX14.abyss().inBattle) this.setHp(1);
        const d = this.hp() - before;
        return d === 0 ? '' : ('生命 ' + (d > 0 ? '+' + d : d));
      }
      case 'maxHp': {
        r.maxHpAdj = (r.maxHpAdj || 0) + e.v;
        if (e.v > 0) this.heal(e.v);
        return '生命上限 ' + (e.v > 0 ? '+' + e.v : e.v);
      }
      case 'coins': {
        state.coins = Math.max(0, state.coins + e.v);
        return '金币 ' + (e.v > 0 ? '+' + e.v : e.v);
      }
      case 'exp': {
        if (typeof addExp === 'function') addExp(e.v);
        return '阅历 +' + e.v;
      }
      case 'card': {
        const def = (DATA.ABYSS.cardById || {})[e.id] || (DATA.ABYSS.cards.find(c => c.id === e.id));
        if (!def) return '';
        const add = FX14.addCard(e.id);
        if (add && add.ok === false) return '';
        return '卡牌「' + def.name + '」';
      }
      case 'relic': {
        const def = this.giveRelic(e.id);
        return def ? ('遗物「' + def.name + '」') : '';
      }
      case 'remove': {
        const id = this.removeRandomCard();
        if (!id) return '';
        const def = (DATA.ABYSS.cardById || {})[id] || {};
        return '失去「' + (def.name || id) + '」';
      }
      case 'item': {
        const n = e.v || 1;
        World.add(e.id, n);
        const it = (DATA.ITEMS && DATA.ITEMS[e.id]) || {};
        return (it.name || e.id) + ' ×' + n;
      }
      case 'temp': {
        r.tempBonus = r.tempBonus || {};
        Object.keys(e.bonus || {}).forEach(k => {
          r.tempBonus[k] = (r.tempBonus[k] || 0) + e.bonus[k];
        });
        return (e.name || '临时强化') + '（本次下潜）';
      }
      default: return '';
    }
  },

  /* 只移除「非基础卡」，免得把玩家的打击防御抽空 */
  removeRandomCard(){
    const a = FX14.abyss();
    const base = ['strike','defend'];
    let deck = [];
    try { deck = FX14.deck(); } catch(e){ return null; }
    const idxs = [];
    deck.forEach((id, i) => { if (base.indexOf(id) < 0) idxs.push(i); });
    if (!idxs.length) return null;
    const i = idxs[Math.floor(Math.random() * idxs.length)];
    const id = deck[i];
    try { FX14.removeCard(i); } catch(e){}
    return id;
  },

  /* =========================================================
     七、营火 / 宝箱
     ========================================================= */
  restNode(){ const n = this.ensure().node; return (n && n.type === 'rest') ? n : null; },

  restAct(kind){
    const r = this.ensure();
    if (!this.restNode()) return { ok:false, msg:'这里没有火堆' };
    const f = FX14.abyss().floor || 1;
    let text = '';
    if (kind === 'heal'){
      const before = this.hp();
      this.healPct(this.cfg().restHealPct || 0.3);
      text = '烤了会儿火，生命 ' + before + ' → ' + this.hp();
    } else if (kind === 'card'){
      const id = this.rollCardReward(f + 2, true);
      if (id){
        FX14.addCard(id);
        const def = (DATA.ABYSS.cardById || {})[id] || {};
        text = '在火边磨出了一张「' + (def.name || id) + '」';
      } else text = '火边什么也没捡到';
    } else if (kind === 'remove'){
      const id = this.removeRandomCard();
      if (id){
        const def = (DATA.ABYSS.cardById || {})[id] || {};
        text = '把「' + (def.name || id) + '」投进火里，牌组轻了一点';
      } else text = '牌组里已经没有什么可以丢掉的了';
    } else {
      return { ok:false };
    }
    r.node = null;
    r.step = Math.min(this.nodesPerFloor(), (r.step || 1) + 1);
    this.logPush('火堆：' + text);
    r.choices = this.genChoices();
    World.refresh();
    return { ok:true, text:text };
  },

  treasureNode(){ const n = this.ensure().node; return (n && n.type === 'treasure') ? n : null; },

  treasureOpen(){
    const r = this.ensure();
    if (!this.treasureNode()) return { ok:false };
    const f = FX14.abyss().floor || 1;
    const coins = (this.cfg().treasureCoins || (x => 50 + x * 10))(f);
    state.coins += coins;
    let text = '箱底有 ' + coins + ' 金币';
    const roll = Math.random();
    if (roll < 0.50){
      const id = this.rollCardReward(f + 1, false);
      if (id){
        FX14.addCard(id);
        const def = (DATA.ABYSS.cardById || {})[id] || {};
        text += '，还有一张「' + (def.name || id) + '」';
      }
    } else if (roll < 0.74){
      const relic = this.giveRandomRelic();
      text += relic ? ('，压着一件「' + relic.name + '」') : '，其余是空的';
    } else {
      this.heal(-8);
      text += '，箱子底下是尖的，手被划开一道（生命 -8）';
    }
    r.node = null;
    r.step = Math.min(this.nodesPerFloor(), (r.step || 1) + 1);
    this.logPush('宝箱：' + text);
    r.choices = this.genChoices();
    World.refresh();
    return { ok:true, text:text, coins:coins };
  },

  /* =========================================================
     八、起始流派
     ========================================================= */
  deckPreset(){
    const a = FX14.abyss();
    return a.deckPreset || 'balance';
  },
  useDeckPreset(id){
    const p = (DATA.FX18_DECKS || []).find(d => d.id === id);
    if (!p) return { ok:false };
    const a = FX14.abyss();
    a.deck = p.deck.slice();
    a.deckPreset = p.id;
    World.refresh();
    return { ok:true, name:p.name };
  },

  /* =========================================================
     九、包装：接管开始 / 结束 / 撤退
     ========================================================= */
  patch(){
    if (typeof FX14 === 'undefined' || FX14._fx18Patched) return;
    this._origStartRun = FX14.startRun.bind(FX14);
    this._origEndRun = FX14.endRun.bind(FX14);

    const self = this;

    /* 旧的「开始下潜」= 进入本次下潜的第一步 */
    FX14.startRun = function(){
      const a = FX14.abyss();
      if (a.inBattle && self.battleAlive(a)) return { ok:true, battle:a.battle };
      const r = self.beginRun();
      World.refresh();
      return r;
    };

    /* 战斗结算：普通节点走缩减奖励，层末走完整层奖励 */
    FX14.endRun = function(win){
      const r = self.ensure();
      const node = r.node;
      if (!win){
        self.readBattleHp();
        return self.finishRun('lose');
      }
      if (node && (node.kind === 'guard' || node.kind === 'elite')){
        self.readBattleHp();
        return self.afterFloorWin(node.kind);
      }
      if (node && node.kind === 'battle'){
        self.readBattleHp();
        return self.afterNodeWin();
      }
      /* 没有节点信息（老存档 / 异常进入）：退回原来的整层逻辑 */
      return self._origEndRun(true);
    };

    FX14._fx18Patched = true;
  },

  /* 撤退：不打，只是离开（层数不变） */
  flee(){
    const a = FX14.abyss();
    if (a.inBattle) return this.finishRun('retreat');
    const r = this.ensure();
    if (r.active) return this.finishRun('retreat');
    return { ok:false, msg:'现在不在下潜' };
  },

  init(){
    try { this.patch(); } catch(e){ console.error('[fx18 patch]', e); }
    /* 读档后再做老状态修复：加载那一刻存档还没进来，判不了 */
    Hooks.on('loaded', () => {
      try {
        this.ensure();
        const a = FX14.abyss();
        if (a.inBattle && !this.battleAlive(a)){
          a.inBattle = false; a.battle = null; a.battleId = null;
        }
      } catch(e){ console.error('[fx18 loaded]', e); }
    });
  }
};

if (typeof FX14 !== 'undefined') FX18.init();
