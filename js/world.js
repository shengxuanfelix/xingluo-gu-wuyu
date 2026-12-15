/* =========================================================
   world.js —— 新世界系统的规则引擎（不含 DOM）
   只负责状态与规则；界面全部交给 ui.js
   ========================================================= */
'use strict';

const World = {

  /* ---------------- 状态 ---------------- */
  defaultWorld(){
    return {
      scene: 'town',
      unlockedScenes: ['town'],
      inv: {},
      autoSell: true,
      barrels: [],
      barrelSlots: 2,
      tools: {},
      farmLevel: 0,
      bonusMaxStamina: 0,
      collection: { found:{}, displayed:{} },
      bundles: {},
      story: { chapter:0, pending:'ch0', seen:[], diary:[] },
      skills: { farming:0, mining:0, brewing:0, forging:0, fishing:0, processing:0, gambling:0 },
      growth: {},
      npc: {},
      stats: { mine:0, smelt:0, brew:0, forge:0, sell:0, donate:0, gift:0, expand:0,
               fish:0, cast:0, perfect:0, date:0, petAdopt:0, petFeed:0, petPlay:0,
               petTrain:0, petCollect:0, status:0,
               solar:0, craft:0, cook:0, gamble:0, dine:0, shopBuy:0 },
      flags: {},
      museumDay: 0,
      lastMine: null,
      ending: false,
      // ===== 第三轮扩展：感情 / 伴侣 / 宠物 / 钓鱼（详见 js/world2.js） =====
      petCoins: 30,
      pets: {},
      petHouse: 3,
      eggs: [],
      petShow: { lastDay:0, best:0 },
      follower: null,
      fish: {},
      fishingSpots: {},
      rod: 'rod_wood',
      bait: '',
      romance: {},
      partner: null,
      partnerHelp: 'water',
      daily: { day:0, quests:[], done:[], exchange:0 },
      achievements: {},
      // ===== 第五轮扩展：节气 / 加工 / 饮食饭店 / 商店 / 赌场（详见 world3/4.js） =====
      season: { today:'', termId:'', festId:'', seen:{}, festSeen:{}, tomorrow:'sun', hist:[] },
      buffs: [],
      workshops: { lv:{}, queue:[], lastCollect:0 },
      diner: { lv:1, rep:0, served:0, orders:[], day:0, signature:'', rev:0 },
      shop: { day:'', stock:[], bought:0, member:false, boughtToday:{} },
      casino: { chips:0, boughtToday:0, day:'', won:0, lost:0, streak:0,
                pityWins:0, plays:0, prizes:{}, game:null, last:null }
    };
  },

  migrateWorld(w, old){
    const d = this.defaultWorld();
    if (!w || typeof w !== 'object') w = {};
    const out = Object.assign(d, w);
    const fill = (obj, def) => Object.assign({}, def, obj || {});
    out.inv = fill(w.inv, {});
    out.collection = fill(w.collection, { found:{}, displayed:{} });
    out.collection.found = fill(w.collection && w.collection.found, {});
    out.collection.displayed = fill(w.collection && w.collection.displayed, {});
    out.bundles = fill(w.bundles, {});
    out.story = fill(w.story, d.story);
    out.story.seen = Array.isArray(out.story.seen) ? out.story.seen : [];
    out.story.diary = Array.isArray(out.story.diary) ? out.story.diary : [];
    out.skills = fill(w.skills, d.skills);
    out.growth = fill(w.growth, {});
    out.npc = fill(w.npc, {});
    out.stats = fill(w.stats, d.stats);
    out.flags = fill(w.flags, {});
    out.tools = fill(w.tools, {});
    // 第三轮扩展字段（老档平滑升级，不影响原有进度）
    if (typeof out.petCoins !== 'number') out.petCoins = 30;
    out.pets = fill(w.pets, {});
    if (typeof out.petHouse !== 'number') out.petHouse = 3;
    if (!Array.isArray(out.eggs)) out.eggs = [];
    out.petShow = fill(w.petShow, { lastDay:0, best:0 });
    out.fish = fill(w.fish, {});
    out.romance = fill(w.romance, {});
    out.daily = fill(w.daily, { day:0, quests:[], done:[], exchange:0 });
    out.daily.quests = Array.isArray(out.daily.quests) ? out.daily.quests : [];
    out.daily.done = Array.isArray(out.daily.done) ? out.daily.done : [];
    if (typeof out.daily.exchange !== 'number') out.daily.exchange = 0;
    out.fishingSpots = fill(w.fishingSpots, {});
    if (typeof out.bait !== 'string') out.bait = '';
    out.achievements = fill(w.achievements, {});
    // 第五轮扩展字段（老档补齐，不影响任何原有进度）
    out.season = fill(w.season, { today:'', termId:'', festId:'', seen:{}, festSeen:{}, tomorrow:'sun', hist:[] });
    out.season.seen = fill(w.season && w.season.seen, {});
    out.season.festSeen = fill(w.season && w.season.festSeen, {});
    if (!Array.isArray(out.season.hist)) out.season.hist = [];
    if (!Array.isArray(out.buffs)) out.buffs = [];
    out.workshops = fill(w.workshops, { lv:{}, queue:[], lastCollect:0 });
    out.workshops.lv = fill(w.workshops && w.workshops.lv, {});
    out.workshops.queue = Array.isArray(out.workshops.queue) ? out.workshops.queue : [];
    out.diner = fill(w.diner, { lv:1, rep:0, served:0, orders:[], day:0, signature:'', rev:0 });
    out.diner.orders = Array.isArray(out.diner.orders) ? out.diner.orders : [];
    out.shop = fill(w.shop, { day:'', stock:[], bought:0, member:false, boughtToday:{} });
    out.shop.stock = Array.isArray(out.shop.stock) ? out.shop.stock : [];
    out.shop.boughtToday = fill(w.shop && w.shop.boughtToday, {});
    out.casino = fill(w.casino, { chips:0, boughtToday:0, day:'', won:0, lost:0, streak:0,
      pityWins:0, plays:0, prizes:{}, game:null, last:null });
    out.casino.prizes = fill(w.casino && w.casino.prizes, {});
    ['fishing','cooking','processing','gambling'].forEach(k => {
      if (typeof out.skills[k] !== 'number') out.skills[k] = 0;
    });
    ['solar','craft','cook','gamble','dine','shopBuy'].forEach(k => {
      if (typeof out.stats[k] !== 'number') out.stats[k] = 0;
    });
    if (!out.rod) out.rod = 'rod_wood';
    if (!Array.isArray(out.unlockedScenes) || !out.unlockedScenes.length) out.unlockedScenes = ['town'];
    if (!Array.isArray(out.barrels)) out.barrels = [];
    if (typeof out.barrelSlots !== 'number') out.barrelSlots = 2;
    if (typeof out.farmLevel !== 'number') out.farmLevel = 0;
    if (typeof out.story.chapter !== 'number') out.story.chapter = 0;
    // 老档没有图鉴：把已收获过的作物补登进去
    if (!Object.keys(out.collection.found).length && old && old.harvestBy){
      Object.keys(old.harvestBy).forEach(k => {
        if (old.harvestBy[k] > 0 && DATA.ITEMS['crop_' + k]) out.collection.found['crop_' + k] = 1;
      });
    }
    return out;
  },

  w(){ return state.world; },
  refresh(){ renderAll(); saveSoon(); },

  /* ---------------- 背包 ---------------- */
  inv(id){ return this.w().inv[id] || 0; },
  add(id, n){
    n = n || 1;
    this.w().inv[id] = (this.w().inv[id] || 0) + n;
    this.discover(id);
  },
  take(id, n){ const w = this.w(); w.inv[id] = (w.inv[id] || 0) - (n || 1); if (w.inv[id] <= 0) delete w.inv[id]; },
  has(cost){ return Object.keys(cost || {}).every(id => this.inv(id) >= cost[id]); },
  pay(cost){ Object.keys(cost || {}).forEach(id => this.take(id, cost[id])); },
  costText(cost){
    return Object.keys(cost || {}).map(id => DATA.item(id).emoji + DATA.item(id).name + '×' + cost[id]).join(' ');
  },
  invList(){ return Object.keys(this.w().inv).filter(id => this.inv(id) > 0).map(id => ({ id, n:this.inv(id), item:DATA.item(id) })); },

  /* ---------------- 收藏图鉴 ---------------- */
  discover(id){
    const it = DATA.item(id);
    if (!it.collect) return;
    const c = this.w().collection;
    const first = !c.found[id];
    c.found[id] = (c.found[id] || 0) + 1;
    if (first){
      if (it.rarity >= 3){ Sound.play('rare'); toast('🏺 新收藏 · ' + it.name); }
      Hooks.fire('discover', { id:id, item:it });
      this.checkCategory(it.collect);
      this.checkStory();
      this.checkGrowth();
    }
  },
  foundCount(){ return Object.keys(this.w().collection.found).length; },
  displayedCount(){ return Object.keys(this.w().collection.displayed).length; },
  categoryCount(cat){
    const ids = DATA.collectIds(cat);
    return ids.filter(id => !!this.w().collection.found[id]).length;
  },
  checkCategory(cat){
    const def = DATA.COLLECT_CATS.find(c => c.id === cat);
    if (!def) return;
    if (this.categoryCount(cat) < DATA.collectIds(cat).length) return;
    const key = 'cat_' + cat;
    if (this.w().flags[key]) return;
    this.w().flags[key] = true;
    this.applyReward(Object.assign({ toast:'🏆 ' + def.name + '集齐！' }, def.reward));
    Sound.play('level');
  },
  display(id){
    const c = this.w().collection;
    if (!c.found[id]){ toast('还没发现这件藏品'); return; }
    if (c.displayed[id]) delete c.displayed[id];
    else c.displayed[id] = 1;
    Sound.play('click');
    this.checkStory(); this.checkGrowth(); this.refresh();
  },

  /* ---------------- 工具加成 / 经济 ---------------- */
  bonus(key){
    const w = this.w();
    let sum = 0, max = 0;
    Object.keys(w.tools || {}).forEach(id => {
      const r = DATA.FORGE.find(f => f.id === id);
      if (!r || !r.effect) return;
      const v = (r.effect[key] || 0) * (w.tools[id] || 1);
      sum += v; max = Math.max(max, r.effect[key] || 0);
    });
    return key === 'autoWater' ? max : sum;
  },
  ensureMaxStamina(){
    const w = this.w();
    state.maxStamina = 100 + (w.bonusMaxStamina || 0) + this.bonus('maxStamina');
    if (state.stamina > state.maxStamina) state.stamina = state.maxStamina;
  },
  autoSellOn(){ return this.w().autoSell !== false; },
  toggleAutoSell(){
    const w = this.w();
    w.autoSell = !this.autoSellOn();
    toast(w.autoSell ? '💰 收获后自动卖出（换成金币）' : '🧺 收获后存入背包（可做酒 / 献祭）');
    Sound.play('click');
    this.refresh();
  },
  sellMultiplier(){
    let m = 1 + 0.06 * (state.level - 1) + 0.02 * this.skillLv('farming');
    const f = DATA.festival(state.day);
    if (f && f.effect === 'sale') m *= 2;
    return m;
  },
  priceOf(id){
    const it = DATA.item(id);
    // 注意：sellMultiplier() 里已经含节日加成，这里自己算基础倍率，避免重复翻倍
    let m = (it.kind === 'drink')
      ? (1 + 0.03 * this.skillLv('brewing') + 0.02 * (state.level - 1))
      : (1 + 0.06 * (state.level - 1) + 0.02 * this.skillLv('farming'));
    const f = DATA.festival(state.day);
    if (f && f.effect === 'sale') m *= 2;
    return Math.max(1, Math.round(it.sell * m));
  },
  sellItem(id, n){
    n = Math.min(n || 1, this.inv(id));
    if (n <= 0) return 0;
    const total = this.priceOf(id) * n;
    this.take(id, n);
    state.coins += total;
    this.w().stats.sell += n;
    return total;
  },
  sellKind(kinds){
    let total = 0, count = 0;
    this.invList().filter(x => kinds.indexOf(x.item.kind) >= 0 && x.item.sell > 0).forEach(x => {
      total += this.sellItem(x.id, x.n); count += x.n;
    });
    if (count){ Sound.play('sell'); toast('💰 卖出 ' + count + ' 件 · +' + total + ' 金币'); }
    else toast('背包里没有可出售的东西');
    this.refresh();
    return total;
  },

  /* ---------------- 解锁条件 ---------------- */
  reqMet(req){
    if (!req) return true;
    const w = this.w();
    if (req.indexOf('ch:') === 0) return w.story.chapter >= parseInt(req.slice(3), 10);
    if (req.indexOf('bundle:') === 0){ const b = w.bundles[req.slice(7)]; return !!(b && b.done); }
    if (req.indexOf('expand:') === 0) return w.farmLevel >= parseInt(req.slice(7), 10);
    if (req.indexOf('layer:') === 0) return !!w.flags['layer_' + req.slice(6)];
    return !!w.flags[req];
  },
  reqText(req){
    if (!req) return '';
    if (req.indexOf('ch:') === 0) return '剧情推进到第 ' + req.slice(3) + ' 章后开放';
    if (req.indexOf('bundle:') === 0){
      const b = DATA.BUNDLES.find(x => x.id === req.slice(7));
      return '需完成「' + (b ? b.name : req.slice(7)) + '」';
    }
    if (req.indexOf('expand:') === 0) return '需先完成前一级扩建';
    return '尚未解锁';
  },
  sceneUnlocked(id){
    const s = DATA.SCENES.find(x => x.id === id);
    if (!s) return false;
    return this.reqMet(s.unlock) || (this.w().unlockedScenes || []).indexOf(id) >= 0;
  },
  unlockScene(id){
    const w = this.w();
    if (w.unlockedScenes.indexOf(id) < 0) w.unlockedScenes.push(id);
  },
  layerUnlocked(l){ return this.reqMet(l.unlock) || (l.unlock && l.unlock.indexOf('layer:') === 0 && this.reqMet(l.unlock)); },
  brewUnlocked(r){ return this.reqMet(r.unlock); },
  smeltUnlocked(r){ return this.reqMet(r.unlock); },
  forgeUnlocked(r){ return this.reqMet(r.unlock); },

  /* ---------------- 奖励发放（剧情 / 献祭包 / 生涯通用） ---------------- */
  applyReward(r){
    if (!r) return;
    const w = this.w();
    if (r.coins){ state.coins += r.coins; }
    if (r.petCoins){ state.world.petCoins = (state.world.petCoins || 0) + r.petCoins; }
    if (r.exp){ addExp(r.exp); }
    if (r.items) Object.keys(r.items).forEach(id => this.add(id, r.items[id]));
    if (r.effect) DATA.effects.apply(r.effect, state);
    if (r.unlock){
      const u = r.unlock;
      if (u.indexOf('scene:') === 0) this.unlockScene(u.slice(6));
      else if (u.indexOf('layer:') === 0) w.flags['layer_' + u.slice(6)] = true;
      else if (u.indexOf('expand:') === 0) w.flags.expandMax = Math.max(w.flags.expandMax || 0, parseInt(u.slice(7), 10));
      else w.flags[u] = true;
    }
    if (r.ending) w.ending = true;
    if (r.toast) toast('🎁 ' + r.toast);
    this.ensureMaxStamina();
    this.refresh();
  },

  /* ---------------- 技能 ---------------- */
  skillLv(id){
    const d = DATA.SKILLS.find(s => s.id === id);
    if (!d) return 0;
    return Math.min(d.max, Math.floor((this.w().skills[id] || 0) / d.per));
  },
  skillExp(id, n){
    const d = DATA.SKILLS.find(s => s.id === id);
    if (!d) return;
    const w = this.w();
    const before = this.skillLv(id);
    w.skills[id] = (w.skills[id] || 0) + n;
    const after = this.skillLv(id);
    if (after > before){ toast(d.emoji + ' ' + d.name + ' 升到 Lv.' + after + ' · ' + d.desc); Sound.play('level'); }
  },

  /* ---------------- 矿洞 ---------------- */
  pickLoot(table, doubleRare){
    let total = 0;
    table.forEach(e => total += e.w * (doubleRare && (DATA.item(e.id).kind === 'relic' || DATA.item(e.id).kind === 'gem') ? 2 : 1));
    let r = Math.random() * total;
    for (let i = 0; i < table.length; i++){
      const e = table[i];
      r -= e.w * (doubleRare && (DATA.item(e.id).kind === 'relic' || DATA.item(e.id).kind === 'gem') ? 2 : 1);
      if (r <= 0) return e;
    }
    return table[table.length - 1];
  },
  mine(layerId){
    const L = DATA.MINE_LAYERS.find(x => x.id === layerId);
    if (!L) return;
    if (!this.reqMet(L.unlock)){ toast('🔒 ' + this.reqText(L.unlock)); Sound.play('error'); return; }
    const fest = DATA.festival(state.day);
    const free = !!(fest && fest.effect === 'stamina');
    const stMul = (typeof Season !== 'undefined') ? Season.staminaMul() : 1;
    const cost = free ? 0 : Math.max(2, Math.ceil((L.cost - this.bonus('mineOff')) * stMul));
    if (state.stamina < cost){ toast('😵 体力不够了，去睡一觉'); Sound.play('error'); return; }

    state.stamina -= cost;
    const w = this.w();
    w.stats.mine++;
    this.skillExp('mining', 1);

    const mineLuck = (typeof Season !== 'undefined') ? Season.mineBonus() : 0;
    const doubleRare = !!(fest && fest.effect === 'rare');
    const rolls = 2 + (Math.random() < 0.25 + this.bonus('luck') + mineLuck + 0.03 * this.skillLv('mining') ? 1 : 0);
    const got = {};
    for (let i = 0; i < rolls; i++){
      const e = this.pickLoot(L.loot, doubleRare);
      const n = e.n[0] + Math.floor(Math.random() * (e.n[1] - e.n[0] + 1));
      got[e.id] = (got[e.id] || 0) + n;
    }
    // 小事件
    let event = '';
    const er = Math.random();
    if (er < 0.08){
      state.stamina = Math.max(0, state.stamina - 4);
      got[Object.keys(got)[0]] = (got[Object.keys(got)[0]] || 0) + 2;
      event = '⛏️ 塌方！磕掉 4 点体力，但也多刨出一些矿石';
    } else if (er > 0.93){
      Object.keys(got).forEach(id => got[id] *= 2);
      event = '💎 撞上富矿脉，这趟收获翻倍！';
    }

    Object.keys(got).forEach(id => this.add(id, got[id]));
    w.lastMine = { layer:L.id, got:got, event:event, at:Date.now() };
    Hooks.fire('mine', { layer:L.id, got:got });
    Sound.play('mine');
    const brief = Object.keys(got).map(id => DATA.item(id).emoji + '×' + got[id]).join('  ');
    toast(event ? event : ('⛏️ ' + L.name + '：' + brief));
    this.checkStory(); this.checkGrowth();
    this.refresh();
  },
  openGeode(){
    if (this.inv('geode') < 1){ toast('没有晶洞可敲'); Sound.play('error'); return; }
    this.take('geode', 1);
    const pool = ['relic_doll','relic_scroll','relic_arrow','relic_spoon','relic_jewel','relic_egg','relic_glass','relic_star'];
    const roll = Math.random();
    const id = roll < 0.02 ? 'relic_star' : roll < 0.12 ? 'relic_egg' : roll < 0.28 ? 'relic_jewel' : pool[Math.floor(Math.random() * 5)];
    this.add(id, 1);
    Sound.play('forge');
    toast('🪩 敲开了晶洞：' + DATA.item(id).name);
    this.refresh();
  },

  /* ---------------- 熔炼 / 锻造 ---------------- */
  smelt(rid){
    const r = DATA.SMELT.find(x => x.id === rid);
    if (!r) return;
    if (!this.smeltUnlocked(r)){ toast('🔒 ' + this.reqText(r.unlock)); Sound.play('error'); return; }
    if (!this.has(r.input)){ toast('🧱 材料不够：' + this.costText(r.input)); Sound.play('error'); return; }
    this.pay(r.input);
    const extra = Math.random() < 0.04 * this.skillLv('forging') ? 1 : 0;
    this.add(r.id, 1 + extra);
    this.w().stats.smelt++;
    this.skillExp('forging', 1);
    Sound.play('forge');
    toast('🔥 熔出 ' + DATA.item(r.id).name + (extra ? ' ×2（手艺爆发）' : ''));
    this.checkStory(); this.checkGrowth();
    this.refresh();
  },
  forge(fid){
    const r = DATA.FORGE.find(x => x.id === fid);
    if (!r) return;
    const w = this.w();
    if (!this.forgeUnlocked(r)){ toast('🔒 ' + this.reqText(r.unlock)); Sound.play('error'); return; }
    const owned = w.tools[r.id] || 0;
    if (!r.repeat && owned){ toast('已经打造过了'); return; }
    if (r.repeat && owned >= (r.maxRepeat || 1)){ toast('已到上限'); return; }
    if (state.coins < r.coins){ toast('💰 金币不够（需 ' + r.coins + '）'); Sound.play('error'); return; }
    if (!this.has(r.input)){ toast('🧱 材料不够：' + this.costText(r.input)); Sound.play('error'); return; }
    state.coins -= r.coins;
    this.pay(r.input);
    w.tools[r.id] = owned + 1;
    if (r.grant) this.add(r.grant, 1);   // 例如求婚戒指：打造后作为道具进背包
    w.stats.forge++;
    this.skillExp('forging', 2);
    this.ensureMaxStamina();
    Sound.play('forge');
    toast('🔨 打造完成 · ' + r.name);
    this.refresh();
  },

  /* ---------------- 酿酒 ---------------- */
  startBrew(rid){
    const r = DATA.BREW.find(x => x.id === rid);
    if (!r) return;
    const w = this.w();
    if (!this.brewUnlocked(r)){ toast('🔒 ' + this.reqText(r.unlock)); Sound.play('error'); return; }
    if (state.level < r.lv){ toast('🔒 需要 Lv.' + r.lv); Sound.play('error'); return; }
    if (w.barrels.length >= w.barrelSlots){ toast('🛢️ 酒桶都满了，先收酒'); Sound.play('error'); return; }
    if (!this.has(r.input)){ toast('🧺 原料不够：' + this.costText(r.input)); Sound.play('error'); return; }
    this.pay(r.input);
    w.barrels.push({ rid:r.id, start:Date.now(), minutes:r.minutes, notified:false });
    Sound.play('brew');
    toast('🍷 ' + r.name + ' 入桶，约 ' + r.minutes + ' 分钟后可以收');
    this.refresh();
  },
  barrelState(b){
    const el = (Date.now() - b.start) / 60000;
    const ready = el >= b.minutes;
    const quality = !ready ? '' : (el >= b.minutes * 3 ? 'gold' : el >= b.minutes * 2 ? 'silver' : 'normal');
    return {
      pct: Math.min(1, el / b.minutes), left: Math.max(0, b.minutes - el),
      ready, quality,
      qName: quality === 'gold' ? '金质' : quality === 'silver' ? '银质' : '普通',
      qMul: quality === 'gold' ? 1.6 : quality === 'silver' ? 1.25 : 1
    };
  },
  collectBarrel(i){
    const w = this.w();
    const b = w.barrels[i];
    if (!b) return;
    const st = this.barrelState(b);
    if (!st.ready){ toast('⏳ 还要再等 ' + Math.ceil(st.left) + ' 分钟'); return; }
    const r = DATA.BREW.find(x => x.id === b.rid);
    /* 原方子已经下架（旧档 / 手改档）时不能直接 r.id：
       那一步抛错在 splice 之前，桶永远清不掉，之后每次点都报同一个错。 */
    if (!r){
      w.barrels.splice(i, 1);
      toast('🛢 这桶的原方子找不到了，桶给你腾出来');
      return;
    }
    this.add(r.id, 1);
    const bonus = Math.round(this.priceOf(r.id) * (st.qMul - 1));
    if (bonus > 0) state.coins += bonus;
    w.stats.brew++;
    this.skillExp('brewing', 1);
    w.barrels.splice(i, 1);
    Sound.play('rare');
    toast('🍾 收得 ' + r.name + '（' + st.qName + '）' + (bonus ? ' · 陈酿溢价 +' + bonus : ''));
    this.checkStory(); this.checkGrowth();
    this.refresh();
  },
  tickBarrels(){
    const w = this.w();
    let changed = false;
    w.barrels.forEach(b => {
      if (!b.notified && this.barrelState(b).ready){
        b.notified = true; changed = true;
        toast('🍷 ' + DATA.BREW.find(x => x.id === b.rid).name + ' 酿好了！继续放会更值钱');
        Sound.play('brew');
      }
    });
    if (changed) this.refresh();
  },

  /* ---------------- 田地扩建 ---------------- */
  expand(){
    const w = this.w();
    const e = DATA.EXPANSIONS[w.farmLevel];
    if (!e){ toast('🌾 田地已经扩到最大啦'); return; }
    if (!this.reqMet(e.unlock)){ toast('🔒 ' + this.reqText(e.unlock)); Sound.play('error'); return; }
    if (state.coins < e.coins || !this.has(e.input)){
      toast('🧱 需要 ' + e.coins + '🪙 + ' + this.costText(e.input)); Sound.play('error'); return;
    }
    state.coins -= e.coins;
    this.pay(e.input);
    w.farmLevel++;
    w.stats.expand++;
    const want = DATA.plotsFor(w.farmLevel);
    while (state.plots.length < want) state.plots.push({ crop:null, growth:0, watered:false });
    Sound.play('level');
    toast('🌾 ' + e.name + '！田地扩到 ' + want + ' 块');
    buildFarm();
    this.checkStory(); this.checkGrowth();
    this.refresh();
  },

  /* ---------------- 献祭包（线性收集） ---------------- */
  activeBundle(){
    return DATA.BUNDLES.find(b => !(this.w().bundles[b.id] && this.w().bundles[b.id].done)) || null;
  },
  bundleState(id){
    const w = this.w();
    if (!w.bundles[id]) w.bundles[id] = { progress:{}, done:false };
    return w.bundles[id];
  },
  donate(bundleId, itemId){
    const w = this.w();
    const b = DATA.BUNDLES.find(x => x.id === bundleId);
    if (!b || this.activeBundle().id !== bundleId){ toast('要先完成前面的献祭包'); return; }
    if (!b.need[itemId]) return;
    const bs = this.bundleState(bundleId);
    if ((bs.progress[itemId] || 0) >= b.need[itemId]){ toast('这一格已经献满了'); return; }
    if (this.inv(itemId) < 1){ toast('背包里没有 ' + DATA.item(itemId).name); Sound.play('error'); return; }
    this.take(itemId, 1);
    bs.progress[itemId] = (bs.progress[itemId] || 0) + 1;
    w.stats.donate++;
    Sound.play('coin');
    const total = Object.keys(b.need).reduce((s,k) => s + b.need[k], 0);
    const have = Object.keys(b.need).reduce((s,k) => s + Math.min(bs.progress[k]||0, b.need[k]), 0);
    if (have >= total){
      bs.done = true;
      Sound.play('level');
      this.applyReward(b.reward);
      toast('🏛️ ' + b.name + ' 完成！');
      w.story.diary.unshift({ at:Date.now(), text:'完成献祭包 · ' + b.name });
    } else {
      toast('🙌 献上 ' + DATA.item(itemId).name + ' · ' + have + '/' + total);
    }
    this.checkStory(); this.checkGrowth();
    this.refresh();
  },

  /* ---------------- 居民 / 送礼 ---------------- */
  npc(id){
    const w = this.w();
    if (!w.npc[id]) w.npc[id] = { hearts:0, lastGiftDay:'' };
    return w.npc[id];
  },
  heartsTotal(){
    let s = DATA.NPCS.reduce((a,n) => a + this.npc(n.id).hearts, 0);
    if (typeof Romance !== 'undefined') s += Romance.totalHearts();
    return s;
  },
  gift(npcId, itemId){
    // 可攻略角色走独立的 10 心好感系统（含每日次数、喜好分级与心事件）
    if (typeof Romance !== 'undefined' && Romance.isCandidate(npcId)){
      Romance.gift(npcId, itemId);
      return;
    }
    const n = DATA.NPCS.find(x => x.id === npcId);
    if (!n) return;
    const rec = this.npc(npcId);
    const key = todayStr();
    if (rec.lastGiftDay === key){ toast(n.name + '：今天已经收过礼啦'); return; }
    if (this.inv(itemId) < 1){ toast('背包里没有这件东西'); Sound.play('error'); return; }
    this.take(itemId, 1);
    rec.lastGiftDay = key;
    const loved = n.likes.indexOf(itemId) >= 0;
    const before = rec.hearts;
    rec.hearts = Math.min(5, rec.hearts + (loved ? 2 : 1));
    const w = this.w();
    w.stats.gift++;
    if (rec.hearts > before){
      const bonus = 60 * (rec.hearts - before);
      state.coins += bonus;
      toast('💛 ' + n.name + (loved ? ' 很喜欢！' : ' 收下了') + ' 好感 ' + rec.hearts + '♥ · +' + bonus + '🪙');
      Sound.play('coin');
    }
    this.checkGrowth(); this.checkStory();
    this.refresh();
  },
  visit(sceneId){
    const w = this.w();
    w.flags['visited_' + sceneId] = true;
    if (sceneId === 'town') w.flags.visitedTown = true;
    this.checkStory();
  },

  /* ---------------- 剧情 ---------------- */
  currentChapter(){ return DATA.STORY[this.w().story.chapter] || null; },
  checkStory(){
    const w = this.w();
    let guard = 0;
    while (guard++ < 12){
      const ch = this.currentChapter();
      if (!ch) break;
      let ok = false;
      try { ok = !!ch.goal.check(state); } catch(e){ ok = false; }
      if (!ok) break;
      // 完成当前章节
      w.story.diary.unshift({ at:Date.now(), text:'第 ' + (w.story.chapter + 1) + ' 章 · ' + ch.title });
      w.story.chapter++;
      this.applyReward(ch.reward);
      const next = this.currentChapter();
      w.story.pending = next ? next.id : null;
      if (!next){ toast('🌅 主线全部完成 · 山谷的故事还在继续'); }
      Hooks.fire('story', { chapter:ch.id, next:w.story.pending });
      saveSoon();
    }
  },
  markStoryRead(id){
    const w = this.w();
    if (w.story.pending === id) w.story.pending = null;
    if (w.story.seen.indexOf(id) < 0) w.story.seen.push(id);
    Hooks.fire('story', { read:id });
    saveSoon();
  },

  /* ---------------- 生涯阶梯 ---------------- */
  growthValue(key){
    switch(key){
      case 'harvest': return state.harvestTotal;
      case 'mine':    return this.w().stats.mine;
      case 'smelt':   return this.w().stats.smelt;
      case 'brew':    return this.w().stats.brew;
      case 'found':   return this.foundCount();
      case 'hearts':  return this.heartsTotal();
      case 'plots':   return plotCount();
      default: return (this.w().stats[key] || 0);
    }
  },
  growthDone(id){ return !!this.w().growth[id]; },
  checkGrowth(){
    const w = this.w();
    DATA.GROWTH.forEach(g => {
      if (w.growth[g.id]) return;
      const ok = Object.keys(g.req).every(k => this.growthValue(k) >= g.req[k]);
      if (!ok) return;
      w.growth[g.id] = true;
      this.applyReward(Object.assign({ toast:'生涯 · ' + g.name + ' 达成' }, g.reward));
      Sound.play('level');
    });
  },

  /* ---------------- 每日结算 ---------------- */
  onNewDay(){
    const w = this.w();
    this.ensureMaxStamina();
    if (w.museumDay !== state.day){
      w.museumDay = state.day;
      const n = this.displayedCount();
      if (n > 0){
        const income = n * 8;
        state.coins += income;
        toast('🏛️ 陈列室参观费 +' + income + ' 🪙');
      }
    }
    const f = DATA.festival(state.day);
    if (f) toast(f.emoji + ' 今天是' + f.name + '！' + f.desc);
    // 酒桶离线时间已按真实时间计算，无需额外推进
    this.checkGrowth();
  },

  /* ---------------- 钩子注册 ---------------- */
  register(){
    let lastTick = 0;

    Hooks.on('loaded', () => {
      this.ensureMaxStamina();
      // 老档补齐已解锁场景
      DATA.SCENES.forEach(s => { if (this.reqMet(s.unlock)) this.unlockScene(s.id); });
      this.checkGrowth();
    });

    Hooks.on('stateReset', () => { this.ensureMaxStamina(); });

    Hooks.on('harvest', (p) => {
      const w = this.w();
      if (!p.autoSell){
        const n = 1 + (p.extra || 0);
        this.add('crop_' + p.crop, n);
      }
      this.skillExp('farming', 1);
      this.checkStory(); this.checkGrowth();
    });

    Hooks.on('plant', () => { this.checkStory(); });

    Hooks.on('newDay', () => { this.onNewDay(); });

    Hooks.on('pomodoro', () => { this.checkGrowth(); });

    Hooks.on('tick', () => {
      const now = Date.now();
      if (now - lastTick < 1000) return;
      lastTick = now;
      this.tickBarrels();
    });

    Hooks.on('exp', () => { /* 预留：技能/成就联动 */ });
  }
};

World.register();
