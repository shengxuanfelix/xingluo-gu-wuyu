/* =========================================================
   星洛谷狂想曲 FX1.9 · 深渊「不确定性」扩展 · 规则层
   ---------------------------------------------------------
   四件事，全部靠包装实现，不改 card_engine.js / world15.js：
     1. 往引擎注册 12 个新效果（随机伤害、格挡转化、弃牌、斩杀…）
     2. 问号节点：先抽类型，再按类型落到事件 / 战斗 / 商店 / 宝箱
     3. 商店：三张牌 + 一件遗物 + 删牌服务 + 一瓶药
     4. 卡牌升级：卡组里用 `id+` 表示已升级，deckData 时展开
   另加诅咒结算、精英词缀、事件新效果键。
   ========================================================= */
const FX19 = {
  /* =========================================================
     一、状态
     ========================================================= */
  ensure(){
    const w = World.w();
    if (!w.fx19 || typeof w.fx19 !== 'object'){
      w.fx19 = { shop:null, reveal:null, smith:null, curses:0, affixLog:[], upgraded:0 };
    }
    const s = w.fx19;
    if (!Array.isArray(s.affixLog)) s.affixLog = [];
    if (typeof s.curses !== 'number') s.curses = 0;
    if (typeof s.upgraded !== 'number') s.upgraded = 0;
    return s;
  },
  run(){ return this.ensure(); },
  cfg(){ return (typeof DATA !== 'undefined' && DATA.FX19) || {}; },

  /* =========================================================
     二、卡牌查询：`id+` 表示已升级
     ---------------------------------------------------------
     卡组是 id 字符串数组，升级后的牌存成 'strike+'。
     交给引擎前展开成真正升级过的卡牌数据。
     ========================================================= */
  baseIdOf(id){
    const s = String(id == null ? '' : id);
    return s.charAt(s.length - 1) === '+' ? s.slice(0, -1) : s;
  },
  isUpgraded(id){
    const s = String(id == null ? '' : id);
    return s.charAt(s.length - 1) === '+';
  },
  rawDef(id){
    const base = this.baseIdOf(id);
    const map = (DATA.ABYSS && DATA.ABYSS.cardById) || {};
    return map[base] || ((DATA.ABYSS && DATA.ABYSS.cards) || []).find(c => c.id === base) || null;
  },
  /* 展开后的卡牌定义：升级牌返回新的 effects / name / desc */
  cardDef(id){
    const def = this.rawDef(id);
    if (!def) return null;
    if (!this.isUpgraded(id)) return def;
    return this.upgradedDef(def);
  },
  upgradedDef(def){
    try {
      if (typeof CardBattle !== 'undefined' && CardBattle.Card){
        const c = new CardBattle.Card(def);
        c.upgrade();
        const d = c.toData();
        d.id = def.id;
        return d;
      }
    } catch(e){ console.error('[fx19 upgrade]', e); }
    return def;
  },
  /* 显示用：名字后面带个 + */
  displayOf(id){
    const def = this.rawDef(id);
    if (!def) return { name:String(id || '?'), emoji:'🃏', cost:0, desc:'' };
    const up = this.isUpgraded(id);
    return {
      id: def.id, name: def.name + (up ? '+' : ''), emoji: def.emoji || '🃏',
      cost: def.cost || 0, desc: def.desc || '', rarity: def.rarity || 1,
      upgraded: up, curse: this.isCurse(def.id), tags: def.tags || []
    };
  },
  isCurse(id){
    const def = this.rawDef(id);
    if (!def) return false;
    return (def.tags || []).indexOf('CURSE') >= 0 || (DATA.FX19_CURSE_IDS || []).indexOf(def.id) >= 0;
  },
  cursesInDeck(){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){}
    return deck.filter(id => this.isCurse(id));
  },
  /* 升级一张：下标指向卡组 */
  upgradeAt(idx){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){ return { ok:false, msg:'拿不到卡组' }; }
    const i = Number(idx);
    if (isNaN(i) || i < 0 || i >= deck.length) return { ok:false, msg:'没有这张牌' };
    const id = deck[i];
    if (this.isUpgraded(id)) return { ok:false, msg:'这张已经磨过了' };
    if (this.isCurse(id)) return { ok:false, msg:'诅咒磨不亮' };
    deck[i] = id + '+';
    this.ensure().upgraded = (this.ensure().upgraded || 0) + 1;
    this.logPush('把「' + (this.displayOf(id).name) + '」磨成了「' + (this.displayOf(id).name) + '+」');
    World.refresh();
    return { ok:true, name: this.displayOf(id).name };
  },
  upgradeRandom(){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){ return null; }
    const idx = [];
    deck.forEach((id, i) => { if (!this.isUpgraded(id) && !this.isCurse(id)) idx.push(i); });
    if (!idx.length) return null;
    const i = idx[Math.floor(Math.random() * idx.length)];
    const before = this.displayOf(deck[i]).name;
    const r = this.upgradeAt(i);
    return (r && r.ok) ? before : null;
  },
  /* 营火磨牌：选一张，磨完就离开火堆 */
  smithAct(idx){
    const r = FX18.ensure();
    if (!r.node || r.node.type !== 'rest') return { ok:false, msg:'这里没有火堆' };
    if (r.node.smithUsed) return { ok:false, msg:'这次火已经用过了' };
    const res = this.upgradeAt(idx);
    if (!res.ok) return res;
    r.node.smithUsed = true;
    r.node = null;
    r.step = Math.min(FX18.nodesPerFloor(), (r.step || 1) + 1);
    r.choices = FX18.genChoices();
    World.refresh();
    return { ok:true, text:'把「' + res.name + '」磨成了「' + res.name + '+」' };
  },
  logPush(t){
    try { FX18.logPush(t); } catch(e){}
  },

  /* =========================================================
     三、诅咒
     --------------------------------------------------------- */
  curseIds(){ return (DATA.FX19_CURSE_IDS || []).slice(); },
  addCurse(n){
    const ids = this.curseIds();
    if (!ids.length) return [];
    const out = [];
    for (let k = 0; k < Math.max(0, n | 0); k++){
      const id = ids[Math.floor(Math.random() * ids.length)];
      const add = FX14.addCard(id);
      if (add && add.ok === false) break;
      this.ensure().curses = (this.ensure().curses || 0) + 1;
      out.push(this.displayOf(id).name);
    }
    return out;
  },
  randomCurseId(){ const ids = this.curseIds(); return ids[Math.floor(Math.random() * ids.length)]; },

  /* 回合结束结算手牌里的诅咒 */
  curseTick(battle){
    if (!battle || !battle.player) return;
    const hand = battle.hand || [];
    let hpLoss = 0, pctLoss = 0, buffs = [], drain = 0;
    hand.forEach(card => {
      const def = (DATA.ABYSS.cardById || {})[card.id];
      if (!def || !def.curse) return;
      const c = def.curse;
      if (c.hp) hpLoss += -c.hp;
      if (c.hpPct) pctLoss += -c.hpPct;
      if (c.buff) buffs.push({ key:c.buff, stacks:c.stacks || 1 });
      if (c.drain) drain += c.drain;
    });
    if (!hpLoss && !pctLoss && !buffs.length && !drain) return { hpLoss:0 };
    const total = Math.round(hpLoss + battle.player.maxHp * pctLoss);
    if (total > 0){
      battle.player.takeDamage(total, { ignoreBlock:true, sourceLabel:'诅咒', tag:'CURSE' });
    }
    buffs.forEach(b => {
      try { CardBattle.applyBuff(battle.player, b.key, b.stacks); } catch(e){}
    });
    if (drain > 0){
      battle.drawCount = Math.max(1, (battle.drawCount || 5) - drain);
    }
    return { hpLoss:total, buffs:buffs.length, drain:!!drain };
  },

  /* =========================================================
     四、精英词缀
     ========================================================= */
  rollAffix(floor){
    const cfg = this.cfg();
    if ((floor || 1) < (cfg.affixFromFloor || 3)) return null;
    if (Math.random() > (cfg.affixChance || 0.6)) return null;
    const pool = DATA.FX19_AFFIX || [];
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  },
  applyAffix(choice, floor){
    if (!choice || !choice.foes || !choice.foes.length) return null;
    const af = this.rollAffix(floor);
    if (!af) return null;
    const foe = choice.foes[0];
    foe.buffs = Object.assign({}, foe.buffs || {}, af.buffs || {});
    if (af.hp && af.hp !== 1){
      foe.hp = Math.max(8, Math.round(foe.hp * af.hp));
      foe.maxHp = Math.max(8, Math.round(foe.maxHp * af.hp));
    }
    foe.affix = af.id;
    foe.affixName = af.name;
    foe.affixDesc = af.desc;
    if (af.poisonPlayer) foe.poisonPlayer = af.poisonPlayer;
    choice.affix = af;
    choice.foes = choice.foes;
    choice.title = (choice.title || '') + ' · ' + af.name;
    choice.sub = (choice.sub || '') + '（' + af.desc + '）';
    return af;
  },

  /* 战斗开局：遗物被动、契约诅咒、词缀中毒 */
  battleStart(battle, choice){
    if (!battle || !battle.player) return;
    const relics = FX18.relicList();
    relics.forEach(r => {
      try {
        if (r.startBuffs){
          Object.keys(r.startBuffs).forEach(k => CardBattle.applyBuff(battle.player, k, r.startBuffs[k]));
        }
        if (r.startCurse && battle.hand){
          const def = (DATA.ABYSS.cardById || {})[r.startCurse];
          if (def){ battle.hand.push(new CardBattle.Card(def)); }
        }
        if (r.onBattle === 'healPct'){
          battle.player.heal(Math.round(battle.player.maxHp * 0.12));
        }
      } catch(e){ console.error('[fx19 relic]', e); }
    });
    const foe = (choice && choice.foes && choice.foes[0]) || null;
    if (foe && foe.poisonPlayer){
      try { CardBattle.applyBuff(battle.player, 'POISON', foe.poisonPlayer); } catch(e){}
    }
  },

  /* 回合结束时结算诅咒：包一层 endPlayerTurn */
  patchBattle(battle){
    if (!battle || battle._fx19Patched) return;
    battle._fx19Patched = true;
    const self = this;
    const prev = battle.endPlayerTurn;
    if (typeof prev !== 'function') return;
    battle.endPlayerTurn = function(){
      try { self.curseTick(battle); } catch(e){ console.error('[fx19 curse]', e); }
      return prev.apply(battle, arguments);
    };
  },

  /* =========================================================
     五、未知节点（问号）
     ========================================================= */
  rollUnknownType(){
    const list = (this.cfg().unknownWeights) || [{ type:'event', w:1 }];
    const total = list.reduce((s, x) => s + (x.w || 0), 0);
    let roll = Math.random() * total;
    for (let i = 0; i < list.length; i++){
      roll -= (list[i].w || 0);
      if (roll <= 0) return list[i].type;
    }
    return list[list.length - 1].type;
  },

  makeUnknownChoice(floor){
    const hints = (this.cfg().unknownHints) || ['看不清里面是什么'];
    return {
      type:'unknown',
      title:'???',
      emoji:'❓',
      sub:hints[Math.floor(Math.random() * hints.length)],
      danger:0
    };
  },

  /* 揭晓：直接把玩家送进抽到的那一类节点 */
  enterUnknown(){
    const r = FX18.ensure();
    const s = this.ensure();
    const floor = Math.max(1, FX14.abyss().floor || 1);
    const type = this.rollUnknownType();
    s.reveal = { type:type, at:Date.now() };
    const note = {
      event:'门后是别人留下的东西', battle:'门后是活的',
      elite:'门后站着比守卫更硬的东西', treasure:'门后是一只箱子',
      shop:'门后有人在做买卖', rest:'门后有一堆火，还烧着'
    }[type] || '门后什么也没有';

    if (type === 'event'){
      const ch = this._origMakeChoice('event', floor);
      r.node = { type:'event', evId: ch.evId };
      FX18.markSeen(ch.evId);
      World.refresh();
      return { ok:true, panel:'event', note:note, revealed:type };
    }
    if (type === 'battle' || type === 'elite'){
      const ch = this._origMakeChoice(type === 'elite' ? 'elite' : 'battle', floor);
      if (type === 'elite') this.applyAffix(ch, floor);
      /* 走包装过的 enterBattle：遗物被动、词缀中毒、诅咒结算都在那里挂 */
      const res = FX18.enterBattle(ch);
      if (!res || res.ok === false) return { ok:false, msg:(res && res.msg) || '撞上了但没打起来' };
      return { ok:true, note:note, revealed:type, battle:true };
    }
    if (type === 'treasure'){
      r.node = { type:'treasure' };
      World.refresh();
      return { ok:true, panel:'treasure', note:note, revealed:type };
    }
    if (type === 'shop'){
      r.node = { type:'shop' };
      this.stock();
      World.refresh();
      return { ok:true, panel:'shop', note:note, revealed:type };
    }
    r.node = { type:'rest', done:false };
    World.refresh();
    return { ok:true, panel:'rest', note:note, revealed:type };
  },

  /* =========================================================
     六、商店
     ========================================================= */
  priceOf(rarity, floor, discount){
    const cfg = this.cfg().shop || {};
    const table = cfg.priceByRarity || [0, 45, 72, 105, 150];
    const base = table[Math.min(table.length - 1, Math.max(0, rarity || 1))] || 50;
    const jitter = 1 + (Math.random() * 2 - 1) * (cfg.jitter || 0.15);
    const markup = 1 + (floor - 1) * (cfg.floorMarkup || 0.02);
    return Math.max(10, Math.round(base * jitter * markup * (1 - (discount || 0))));
  },
  relicPriceOf(rarity, floor, discount){
    const cfg = this.cfg().shop || {};
    const table = cfg.relicByRarity || [0, 90, 125, 170, 240];
    const base = table[Math.min(table.length - 1, Math.max(0, rarity || 1))] || 120;
    const markup = 1 + (floor - 1) * (cfg.floorMarkup || 0.02);
    return Math.max(30, Math.round(base * markup * (1 - (discount || 0))));
  },
  shopDiscount(){
    let d = 0;
    FX18.relicList().forEach(r => { if (r.shopDiscount) d = Math.max(d, r.shopDiscount); });
    return d;
  },
  /* 三张牌不重复；稀有度随层数走高 */
  stock(){
    const s = this.ensure();
    const floor = Math.max(1, FX14.abyss().floor || 1);
    const cfg = this.cfg().shop || {};
    const discount = this.shopDiscount();
    const pool = (DATA.FX19_REWARD_POOL || []).slice();
    const cards = [];
    let guard = 0;
    while (cards.length < (cfg.cardCount || 3) && guard++ < 200){
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (!c || cards.some(x => x.id === c.id)) continue;
      /* 低层不出最高稀有度 */
      if ((c.rarity || 1) >= 4 && floor < 4) continue;
      cards.push({ id:c.id, price:this.priceOf(c.rarity || 1, floor, discount), sold:false });
    }
    const relicPool = (DATA.ABYSS_RELICS || []).filter(x => FX18.ensure().relics.indexOf(x.id) < 0);
    let relic = null;
    if (relicPool.length){
      const pick = relicPool[Math.floor(Math.random() * relicPool.length)];
      relic = { id:pick.id, price:this.relicPriceOf(pick.rarity || 1, floor, discount), sold:false };
    }
    s.shop = {
      cards:cards,
      relic:relic,
      remove:{ price:Math.max(30, Math.round((cfg.removePrice || 75) * (1 + (floor - 1) * 0.02) * (1 - discount))), used:false },
      potion:{ price:Math.max(20, Math.round((cfg.potionPrice || 45) * (1 - discount))), used:false },
      upgrade:{ price:Math.max(40, Math.round((this.cfg().upgradeShopPrice || 85) * (1 - discount))), used:false }
    };
    return s.shop;
  },
  shopRef(){ const s = this.ensure(); return (s.shop && FX18.ensure().node && FX18.ensure().node.type === 'shop') ? s.shop : null; },

  buyCard(i){
    const shop = this.shopRef();
    if (!shop) return { ok:false, msg:'不在商店' };
    const item = shop.cards[Number(i)];
    if (!item || item.sold) return { ok:false, msg:'已经卖掉了' };
    if (state.coins < item.price) return { ok:false, msg:'金币不够' };
    const add = FX14.addCard(item.id);
    if (add && add.ok === false) return { ok:false, msg:add.msg || '卡组装不下了' };
    state.coins -= item.price;
    item.sold = true;
    const def = this.displayOf(item.id);
    this.logPush('商店买了「' + def.name + '」');
    World.refresh();
    return { ok:true, text:'买下了「' + def.name + '」' };
  },
  buyRelic(){
    const shop = this.shopRef();
    if (!shop || !shop.relic || shop.relic.sold) return { ok:false, msg:'没有可买的遗物' };
    if (state.coins < shop.relic.price) return { ok:false, msg:'金币不够' };
    const def = FX18.giveRelic(shop.relic.id);
    if (!def) return { ok:false, msg:'带不动更多遗物了' };
    state.coins -= shop.relic.price;
    shop.relic.sold = true;
    this.logPush('商店买了遗物「' + def.name + '」');
    World.refresh();
    return { ok:true, text:'买下了遗物「' + def.name + '」' };
  },
  buyRemove(idx){
    const shop = this.shopRef();
    if (!shop || shop.remove.used) return { ok:false, msg:'已经用过了' };
    if (state.coins < shop.remove.price) return { ok:false, msg:'金币不够' };
    let deck = [];
    try { deck = FX14.deck(); } catch(e){}
    const i = Number(idx);
    if (isNaN(i) || i < 0 || i >= deck.length) return { ok:false, msg:'没选牌' };
    const name = this.displayOf(deck[i]).name;
    const r = FX14.removeCard(i);
    if (!r || r.ok === false) return { ok:false, msg:(r && r.msg) || '删不掉' };
    state.coins -= shop.remove.price;
    shop.remove.used = true;
    this.logPush('商店里把「' + name + '」撕了');
    World.refresh();
    return { ok:true, text:'撕掉了「' + name + '」' };
  },
  buyPotion(){
    const shop = this.shopRef();
    if (!shop || shop.potion.used) return { ok:false, msg:'已经喝过了' };
    if (state.coins < shop.potion.price) return { ok:false, msg:'金币不够' };
    state.coins -= shop.potion.price;
    shop.potion.used = true;
    const pct = (this.cfg().shop || {}).potionHealPct || 0.28;
    const before = FX18.hp();
    FX18.healPct(pct);
    this.logPush('商店喝了一瓶，生命 ' + before + ' → ' + FX18.hp());
    World.refresh();
    return { ok:true, text:'生命 ' + before + ' → ' + FX18.hp() };
  },
  buyUpgrade(idx){
    const shop = this.shopRef();
    if (!shop || shop.upgrade.used) return { ok:false, msg:'已经用过了' };
    if (state.coins < shop.upgrade.price) return { ok:false, msg:'金币不够' };
    const r = this.upgradeAt(idx);
    if (!r.ok) return r;
    state.coins -= shop.upgrade.price;
    shop.upgrade.used = true;
    World.refresh();
    return { ok:true, text:'把「' + r.name + '」磨成了「' + r.name + '+」' };
  },
  leaveShop(){
    const r = FX18.ensure();
    if (r.node && r.node.type === 'shop'){
      r.node = null;
      r.step = Math.min(FX18.nodesPerFloor(), (r.step || 1) + 1);
      r.choices = FX18.genChoices();
      this.ensure().shop = null;
      World.refresh();
    }
    return { ok:true };
  },

  /* =========================================================
     七、往引擎注册新效果
     ========================================================= */
  livingFoes(ctx){
    const out = [];
    ((ctx && ctx.enemies) || []).forEach(e => { if (e && !(e.isDead && e.isDead())) out.push(e); });
    return out;
  },
  oneFoe(target, ctx){
    const t = target || (ctx.battle && ctx.battle.enemy);
    if (!t || (t.isDead && t.isDead())) return null;
    return t;
  },
  hit(source, target, amount, cardId, tag){
    const calc = CardBattle.calculateDamage(source, target, amount);
    CardBattle.applyDamage(source, target, calc.final, {
      source:source, sourceLabel: source.isPlayer ? 'player' : 'enemy',
      cardId:cardId, tag:tag || 'CARD', breakdown:calc.breakdown
    });
    return calc.final;
  },

  registerEffects(){
    if (typeof CardBattle === 'undefined' || !CardBattle.registerEffect) return;
    if (CardBattle._fx19Effects) return;
    CardBattle._fx19Effects = true;
    const R = CardBattle.registerEffect;

    /* 随机区间伤害：骰子类卡牌的骨架 */
    R('RANDOM_DAMAGE', (eff, target, ctx) => {
      const lo = Math.max(0, Number(eff.min) || 0);
      const hi = Math.max(lo, Number(eff.max) || lo);
      const rolled = lo + Math.floor(Math.random() * (hi - lo + 1));
      const t = FX19.oneFoe(target, ctx);
      if (!t) return { ok:false, type:'RANDOM_DAMAGE', reason:'NO_TARGET' };
      const dmg = FX19.hit(ctx.source, t, rolled, ctx.card.id, 'CARD_RANDOM');
      return { ok:true, type:'RANDOM_DAMAGE', rolled:rolled, damage:dmg };
    });

    /* 随机段数：2–4 次，每次固定伤害 */
    R('RANDOM_HITS', (eff, target, ctx) => {
      const lo = Math.max(1, Math.floor(Number(eff.min) || 1));
      const hi = Math.max(lo, Math.floor(Number(eff.max) || lo));
      const hits = lo + Math.floor(Math.random() * (hi - lo + 1));
      const per = Number(eff.value) || 0;
      const t = FX19.oneFoe(target, ctx);
      if (!t) return { ok:false, type:'RANDOM_HITS', reason:'NO_TARGET' };
      let total = 0, done = 0;
      for (let i = 0; i < hits; i++){
        if (t.isDead && t.isDead()) break;
        total += FX19.hit(ctx.source, t, per, ctx.card.id, 'CARD_RANDOM_HIT');
        done++;
      }
      return { ok:true, type:'RANDOM_HITS', hits:done, damage:total };
    });

    /* 伤害等于当前格挡：守势流的收口 */
    R('DAMAGE_BY_BLOCK', (eff, target, ctx) => {
      const t = FX19.oneFoe(target, ctx);
      if (!t) return { ok:false, type:'DAMAGE_BY_BLOCK', reason:'NO_TARGET' };
      const base = Math.max(0, ctx.source.block || 0);
      const dmg = FX19.hit(ctx.source, t, base, ctx.card.id, 'CARD_BLOCK_DAMAGE');
      return { ok:true, type:'DAMAGE_BY_BLOCK', base:base, damage:dmg };
    });

    /* 格挡翻倍 */
    R('DOUBLE_BLOCK', (eff, target, ctx) => {
      const before = ctx.source.block || 0;
      ctx.source.block = before * 2;
      return { ok:true, type:'DOUBLE_BLOCK', before:before, after:ctx.source.block };
    });

    /* 每张手牌给格挡 */
    R('BLOCK_BY_HAND', (eff, target, ctx) => {
      const n = (ctx.battle && ctx.battle.hand ? ctx.battle.hand.length : 0);
      const per = Math.max(0, Number(eff.value) || 0);
      const gained = n > 0 ? ctx.source.gainBlock(n * per, { cardId:ctx.card.id, tag:'CARD' }) : 0;
      return { ok:true, type:'BLOCK_BY_HAND', hand:n, block:gained };
    });

    /* 直接失去生命（无视格挡） */
    R('LOSE_HP', (eff, target, ctx) => {
      const v = Math.max(0, Math.floor(Number(eff.value) || 0));
      if (!v) return { ok:true, type:'LOSE_HP', amount:0 };
      ctx.source.takeDamage(v, { ignoreBlock:true, sourceLabel:'self', cardId:ctx.card.id, tag:'SELF_DAMAGE' });
      return { ok:true, type:'LOSE_HP', amount:v };
    });

    /* 往手里塞一张牌 */
    R('ADD_CARD_TO_HAND', (eff, target, ctx) => {
      const battle = ctx.battle;
      if (!battle || !Array.isArray(battle.hand)) return { ok:false, type:'ADD_CARD_TO_HAND', reason:'NO_HAND' };
      const def = FX19.rawDef(eff.id);
      if (!def) return { ok:false, type:'ADD_CARD_TO_HAND', reason:'UNKNOWN_CARD' };
      const n = Math.max(1, Math.floor(Number(eff.value) || 1));
      let added = 0;
      for (let i = 0; i < n; i++){
        if (battle.hand.length >= (battle.handLimit || 10)) break;
        battle.hand.push(new CardBattle.Card(def));
        added++;
      }
      return { ok:true, type:'ADD_CARD_TO_HAND', card:def.id, added:added };
    });

    /* 随机弃牌 */
    R('DISCARD_RANDOM', (eff, target, ctx) => {
      const battle = ctx.battle;
      if (!battle || !Array.isArray(battle.hand) || !battle.hand.length){
        return { ok:false, type:'DISCARD_RANDOM', reason:'EMPTY_HAND' };
      }
      const n = Math.max(1, Math.floor(Number(eff.value) || 1));
      const discarded = [];
      for (let i = 0; i < n && battle.hand.length; i++){
        const idx = Math.floor(Math.random() * battle.hand.length);
        const card = battle.hand.splice(idx, 1)[0];
        battle.discardPile.push(card);
        discarded.push(card.id);
      }
      return { ok:true, type:'DISCARD_RANDOM', discarded:discarded };
    });

    /* 弃光再抽 */
    R('DISCARD_ALL_DRAW', (eff, target, ctx) => {
      const battle = ctx.battle;
      if (!battle || !Array.isArray(battle.hand)) return { ok:false, type:'DISCARD_ALL_DRAW', reason:'NO_HAND' };
      const discarded = [];
      while (battle.hand.length){
        const card = battle.hand.pop();
        battle.discardPile.push(card);
        discarded.push(card.id);
      }
      const n = Math.max(0, Math.floor(Number(eff.value) || 5));
      const drawn = battle.drawCards(n);
      return { ok:true, type:'DISCARD_ALL_DRAW', discarded:discarded.length, drawn:drawn.length };
    });

    /* 斩杀线 */
    R('EXECUTE', (eff, target, ctx) => {
      const t = FX19.oneFoe(target, ctx);
      if (!t) return { ok:false, type:'EXECUTE', reason:'NO_TARGET' };
      const pct = Math.max(0, Math.min(1, Number(eff.pct) || 0.25));
      const ratio = t.maxHp > 0 ? t.hp / t.maxHp : 1;
      if (ratio < pct){
        const dealt = t.hp;
        t.takeDamage(dealt + 999, { ignoreBlock:true, sourceLabel:'player', cardId:ctx.card.id, tag:'EXECUTE' });
        return { ok:true, type:'EXECUTE', killed:true, damage:dealt, target_uuid:t.uuid };
      }
      return { ok:true, type:'EXECUTE', killed:false, damage:0 };
    });

    /* 随机强化，池子里也放了一个「只是两点能量」 */
    R('RANDOM_BUFF', (eff, target, ctx) => {
      const pool = Array.isArray(eff.pool) && eff.pool.length ? eff.pool : ['STRENGTH'];
      const key = pool[Math.floor(Math.random() * pool.length)];
      if (key === 'ENERGY2'){
        ctx.source.energy += 2;
        if (ctx.battle) ctx.battle.energy = ctx.source.energy;
        return { ok:true, type:'RANDOM_BUFF', buff:'ENERGY', stacks:2, roll:'ENERGY2' };
      }
      const stacks = key === 'THORNS' || key === 'REGEN' ? 3 : 2;
      const ok = CardBattle.applyBuff(ctx.source, key, stacks);
      return { ok:true, type:'RANDOM_BUFF', buff:key, stacks:stacks, applied:ok };
    });

    /* 按比例回血 */
    R('HEAL_PCT', (eff, target, ctx) => {
      const pct = Math.max(0, Number(eff.value) || 0);
      const amt = Math.round(ctx.source.maxHp * pct);
      const healed = ctx.source.heal(amt, { cardId:ctx.card.id, tag:'CARD' });
      return { ok:true, type:'HEAL_PCT', healed:healed };
    });
  },

  /* =========================================================
     八、事件新效果键
     ========================================================= */
  addEff(e){
    const r = FX18.ensure();
    if (!e || !e.k) return '';
    switch (e.k){
      case 'curse': {
        const names = this.addCurse(e.v || 1);
        return names.length ? ('诅咒「' + names.join('、') + '」进了牌组') : '';
      }
      case 'cardRandom': {
        const minR = Math.max(1, Number(e.v) || 1);
        const pool = (DATA.FX19_REWARD_POOL || []).filter(c => (c.rarity || 1) >= minR);
        const use = pool.length ? pool : (DATA.FX19_REWARD_POOL || []);
        if (!use.length) return '';
        const pick = use[Math.floor(Math.random() * use.length)];
        const add = FX14.addCard(pick.id);
        if (add && add.ok === false) return '';
        return '卡牌「' + pick.name + '」';
      }
      case 'relicRandom': {
        const def = FX18.giveRandomRelic();
        return def ? ('遗物「' + def.name + '」') : '遗物带不动了';
      }
      case 'upgradeRandom': {
        const name = this.upgradeRandom();
        return name ? ('「' + name + '」磨成了 +') : '没有可以磨的牌';
      }
      case 'copyCard': {
        let deck = [];
        try { deck = FX14.deck(); } catch(err){ return ''; }
        const pool = deck.filter(id => !this.isCurse(id) && id !== 'strike' && id !== 'defend');
        if (!pool.length) return '';
        const id = pool[Math.floor(Math.random() * pool.length)];
        const add = FX14.addCard(id);
        if (add && add.ok === false) return '';
        return '复制了「' + this.displayOf(id).name + '」';
      }
      case 'happy': {
        try { if (typeof Happiness !== 'undefined') Happiness.add(e.v || 1); } catch(err){}
        return '幸福 ' + (e.v > 0 ? '+' + e.v : e.v);
      }
      default: return null;   /* null = 交给 FX18 自己处理 */
    }
  },

  /* =========================================================
     九、包装
     ========================================================= */
  patch(){
    if (typeof FX18 === 'undefined' || FX18._fx19Patched) return;
    const self = this;

    /* 保住原始实现，问号节点要借它造战斗 / 事件 */
    this._origMakeChoice = FX18.makeChoice.bind(FX18);
    this._origPick = FX18.pick.bind(FX18);
    this._origEnterBattle = FX18.enterBattle.bind(FX18);
    this._origEndRun = FX18.endRun || null;
    FX18._fx18MakeChoice = this._origMakeChoice;

    /* 事件效果：先问 FX19 认不认，认不了再交回 FX18 */
    const origApplyEff = FX18.applyEff.bind(FX18);
    FX18.applyEff = function(e){
      const line = self.addEff(e);
      if (line !== null) return line;
      return origApplyEff(e);
    };

    /* 岔路：多出「问号」与「商店」两种 */
    FX18.makeChoice = function(type, floor){
      if (type === 'unknown') return self.makeUnknownChoice(floor);
      if (type === 'shop'){
        return { type:'shop', title:'半开的铺子', emoji:'🛒',
          sub:'有人在这儿做买卖，东西不便宜', danger:0 };
      }
      const ch = self._origMakeChoice(type, floor);
      /* 精英挂词缀：名字、血量、buff 都跟着变 */
      if (ch && ch.type === 'elite') self.applyAffix(ch, floor);
      return ch;
    };

    /* 进入节点 */
    FX18.pick = function(idx){
      const r = FX18.ensure();
      const ch = r.choices[Number(idx)];
      if (!ch) return self._origPick(idx);
      if (ch.type === 'unknown') return self.enterUnknown();
      if (ch.type === 'shop'){
        r.node = { type:'shop' };
        self.stock();
        World.refresh();
        return { ok:true, panel:'shop' };
      }
      return self._origPick(idx);
    };

    /* 战斗：开局补遗物被动 / 词缀中毒，并把回合结束的诅咒结算挂上 */
    FX18.enterBattle = function(ch){
      const res = self._origEnterBattle(ch);
      if (!res || res.ok === false) return res;
      const b = FX14.abyss().battle;
      if (b){
        try { self.battleStart(b, ch); } catch(e){ console.error('[fx19 battleStart]', e); }
        try { self.patchBattle(b); } catch(e){}
      }
      return res;
    };

    /* 层末结算：精英 / 守卫有概率掉诅咒，精英还会在流水里报词缀 */
    const origFloorWin = FX18.afterFloorWin.bind(FX18);
    FX18.afterFloorWin = function(kind){
      const res = origFloorWin(kind);
      try {
        const cfg = self.cfg();
        const a = FX14.abyss();
        const before = a.floor;
        const isBoss = before >= FX18.floors();
        const chance = isBoss ? (cfg.curseOnBoss || 0.35)
          : (kind === 'elite' ? (cfg.curseOnElite || 0.22) : 0.1);
        if (Math.random() < chance){
          const names = self.addCurse(1);
          if (names.length) FX18.logPush('层末的余味没散干净：「' + names[0] + '」跟着你走了');
        }
      } catch(e){ console.error('[fx19 curse drop]', e); }
      return res;
    };

    /* 卡组展开：'strike+' 要变成真正升过级的卡 */
    if (typeof FX14 !== 'undefined' && FX14.deckData){
      FX14.deckData = function(){
        return FX14.deck().map(id => self.cardDef(id)).filter(Boolean);
      };
    }

    /* 奖励池要排除诅咒与衍生牌：原来直接读 DATA.ABYSS.cards，
       加了诅咒之后会掉出「悔恨」「鬼火」这种不该进奖励的东西。 */
    FX18.rollCardReward = function(floor, elite){
      const cards = DATA.FX19_REWARD_POOL || [];
      if (!cards.length) return null;
      const f = Math.max(1, floor || 1);
      const w = c => {
        const rar = c.rarity || 1;
        const base = [0, 50, 28, 14, 6][Math.min(4, rar)] || 10;
        return Math.max(1, base + (rar >= 3 ? f : 0) + (elite && rar >= 3 ? 40 : 0));
      };
      const pick = FX18.pickWeighted(cards.map(c => ({ id:c.id, w:w(c) })));
      return pick && pick.id;
    };

    /* 新事件大部分只写了 resultWin / resultLose，
       普通选项没有 result —— 空着会让结果面板一片空白。 */
    const origResolve = FX18.resolveEvent.bind(FX18);
    FX18.resolveEvent = function(i){
      const res = origResolve(i);
      if (res && res.ok && !res.text){
        res.text = (res.gains && res.gains.length)
          ? '你按自己的意思办了。'
          : '什么都没发生。但你记住了这个地方。';
      }
      return res;
    };

    FX18._fx19Patched = true;
  },

  init(){
    try { this.registerEffects(); } catch(e){ console.error('[fx19 effects]', e); }
    try { this.patch(); } catch(e){ console.error('[fx19 patch]', e); }
    Hooks.on('loaded', () => { try { this.ensure(); } catch(e){} });
  }
};

if (typeof FX18 !== 'undefined') FX19.init();
