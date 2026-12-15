/* =========================================================
   world5.js —— 第六轮规则层
   暂停 / 后台时间轴 · 矿市 · 家园基建 · 宠物陪伴 · 角色日常
   不含 DOM；界面全部交给 ui4.js
   ========================================================= */
'use strict';

/* =========================================================
   一、Game —— 暂停、全屏状态与时间轴平移
   ---------------------------------------------------------
   暂停时游戏世界完全静止：日进度、宠物产出、酒桶、作坊、
   孵蛋、增益计时全部停住。恢复时统一把这些时间戳往后挪，
   所以不会出现「暂停两小时，回来作物全熟、酒也陈成金色」。
   番茄钟属于现实工具，继续走。
   ========================================================= */
const Game = {
  paused: false,
  pausedAt: 0,
  full: false,
  _shifted: 0,

  isPaused(){ return !!this.paused; },
  pause(){
    if (this.paused) return false;
    this.paused = true;
    this.pausedAt = Date.now();
    if (state) state.paused = true;
    Hooks.fire('pause', { paused:true });
    if (typeof save === 'function') save();
    return true;
  },
  resume(){
    if (!this.paused) return false;
    const ms = Math.max(0, Date.now() - this.pausedAt);
    this.paused = false;
    this.pausedAt = 0;
    this.shiftTime(ms);
    if (state) state.paused = false;
    Hooks.fire('pause', { paused:false, ms:ms });
    if (typeof save === 'function') save();
    return true;
  },
  toggle(){ return this.paused ? this.resume() : this.pause(); },

  /* 把所有「按真实时间推进」的计时点整体后移 */
  shiftTime(ms){
    if (!state || !state.world || ms <= 0) return;
    const w = state.world;
    state.dayStart = (state.dayStart || Date.now()) + ms;
    state.lastTick = Date.now();
    this._shifted += ms;

    Object.keys(w.pets || {}).forEach(id => {
      const r = w.pets[id];
      if (r.produceAt) r.produceAt += ms;
      if (r.job && r.job.end) r.job.end += ms;
    });
    (w.eggs || []).forEach(e => { if (e.start) e.start += ms; });
    (w.barrels || []).forEach(b => { if (b.start) b.start += ms; });
    if (w.workshops && Array.isArray(w.workshops.queue)){
      w.workshops.queue.forEach(q => { if (q.startAt) q.startAt += ms; });
    }
    (w.buffs || []).forEach(b => { if (b.until) b.until += ms; });
    if (w.season && Array.isArray(w.season.hist)){
      w.season.hist.forEach(h => { if (h.at) h.at += ms; });
    }
  },

  setFull(v){
    this.full = !!v;
    Hooks.fire('fullscreen', { full:this.full });
    return this.full;
  }
};

/* =========================================================
   二、Home —— 家园基建
   ========================================================= */
const Home = {
  w(){ return state.world; },
  init(){
    const w = this.w();
    if (!w.home || typeof w.home !== 'object'){
      w.home = { lv:{}, decor:{}, daily:{ day:0, matCount:0 }, lastVisitor:0, builtDay:{} };
    }
    const h = w.home;
    if (!h.lv || typeof h.lv !== 'object') h.lv = {};
    if (!h.decor || typeof h.decor !== 'object') h.decor = {};
    if (!h.daily || typeof h.daily !== 'object') h.daily = { day:0, matCount:0 };
    if (typeof h.lastVisitor !== 'number') h.lastVisitor = 0;
    if (!h.builtDay || typeof h.builtDay !== 'object') h.builtDay = {};
    return h;
  },
  migrate(h){
    const out = Object.assign({ lv:{}, decor:{}, daily:{ day:0, matCount:0 }, lastVisitor:0, builtDay:{} }, h || {});
    if (!out.lv || typeof out.lv !== 'object') out.lv = {};
    if (!out.decor || typeof out.decor !== 'object') out.decor = {};
    if (!out.daily || typeof out.daily !== 'object') out.daily = { day:0, matCount:0 };
    if (!out.builtDay || typeof out.builtDay !== 'object') out.builtDay = {};
    return out;
  },
  def(id){ return DATA.HOME_BUILDINGS.find(b => b.id === id) || null; },
  lv(id){ return Number(this.init().lv[id]) || 0; },
  totalLevels(){
    const h = this.init();
    return Object.keys(h.lv).reduce((s, k) => s + (h.lv[k] || 0), 0);
  },
  title(){
    const n = this.totalLevels();
    let t = DATA.HOME_TITLES[0];
    DATA.HOME_TITLES.forEach(x => { if (n >= x.at) t = x; });
    return t;
  },
  bonus(key){
    const h = this.init();
    return DATA.HOME_BUILDINGS.reduce((s, b) => {
      const lv = h.lv[b.id] || 0;
      if (!lv || !b.per || b.per[key] === undefined) return s;
      return s + b.per[key] * lv;
    }, 0);
  },
  comfort(){
    const h = this.init();
    let n = 0;
    DATA.HOME_BUILDINGS.forEach(b => { if (b.per && b.per.comfort) n += b.per.comfort * (h.lv[b.id] || 0); });
    DATA.HOME_DECOR.forEach(d => { if (h.decor[d.id]) n += d.comfort; });
    n += Pets.owned().length * 2;
    if (this.w().partner) n += 15;
    return Math.round(n);
  },
  cost(b){
    const lv = this.lv(b.id);
    const mul = 1 + 0.9 * lv;
    const off = 1 - Math.min(0.3, World.bonus('buildOff') || 0);
    const coins = Math.round(b.base.coins * Math.pow(1.55, lv) * off);
    const items = {};
    Object.keys(b.base.items || {}).forEach(k => {
      items[k] = Math.max(1, Math.round(b.base.items[k] * mul * off));
    });
    return { coins:coins, items:items };
  },
  canBuild(b){
    const c = this.cost(b);
    return state.coins >= c.coins && World.has(c.items) && this.lv(b.id) < b.max;
  },
  build(id){
    const b = this.def(id); if (!b) return;
    const lv = this.lv(id);
    if (lv >= b.max){ toast('🏡 ' + b.name + '已经盖到最高了'); return; }
    const c = this.cost(b);
    if (state.coins < c.coins || !World.has(c.items)){
      toast('🔨 还差材料：' + c.coins + '🪙 · ' + World.costText(c.items));
      Sound.play('error'); return;
    }
    state.coins -= c.coins;
    World.pay(c.items);
    const h = this.init();
    h.lv[id] = lv + 1;
    h.builtDay[id] = state.day;
    addExp(20 + lv * 12);
    World.ensureMaxStamina();
    World.checkGrowth();
    Sound.play('level');
    toast('🏡 ' + b.name + ' 升到 Lv.' + (lv + 1) + ' · ' + b.effect);
    Hooks.fire('homeBuild', { id:id, lv:lv + 1 });
    Quests.check(); Achievements.check();
    World.refresh();
  },
  decorCost(d){
    const off = 1 - Math.min(0.3, World.bonus('buildOff') || 0);
    const items = {};
    Object.keys(d.items || {}).forEach(k => { items[k] = Math.max(1, Math.round(d.items[k] * off)); });
    return { coins:Math.round(d.coins * off), items:items };
  },
  hasDecor(id){ return !!this.init().decor[id]; },
  buyDecor(id){
    const d = DATA.HOME_DECOR.find(x => x.id === id); if (!d) return;
    if (this.hasDecor(id)){ toast('已经摆上了'); return; }
    const c = this.decorCost(d);
    if (state.coins < c.coins || !World.has(c.items)){
      toast('🔨 还差：' + c.coins + '🪙 · ' + World.costText(c.items)); Sound.play('error'); return;
    }
    state.coins -= c.coins;
    World.pay(c.items);
    this.init().decor[id] = state.day;
    addExp(15);
    World.checkGrowth();
    Sound.play('rare');
    toast('🏮 摆上了 ' + d.name + ' · 舒适度 +' + d.comfort);
    Achievements.check();
    World.refresh();
  },
  buyMat(id, n){
    const m = DATA.HOME_MATS.find(x => x.id === id); if (!m) return;
    n = n || 1;
    const h = this.init();
    if (h.daily.day !== state.day){ h.daily = { day:state.day, matCount:0 }; }
    if (h.daily.matCount + n > 40){ toast('🚚 今天的建材份额用完了，明天再来'); return; }
    const cost = m.price * n;
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost;
    h.daily.matCount += n;
    World.add(id, n);
    Sound.play('coin');
    toast('🧱 买了 ' + DATA.item(id).name + '×' + n + ' · -' + cost + '🪙');
    World.refresh();
  },

  /* 被动：给其他系统读的系数 */
  saleMul(){ return 1 + this.bonus('sale'); },
  fishSaleMul(){ return 1 + this.bonus('fishSale'); },
  growBonus(){ return this.bonus('grow'); },
  workSpeed(){ return 1 + this.bonus('craft'); },
  petSpeedMul(){ return Math.max(0.5, 1 - Math.min(0.3, this.bonus('petSpeed'))); },
  fishWidth(){ return this.bonus('fishWidth'); },
  luck(){ return this.bonus('luck'); },
  staminaBonus(){ return this.bonus('stamina'); },

  /* 每日结算：产出、访客、花园 */
  onNewDay(){
    const h = this.init();
    const notes = [];
    const barn = this.lv('barn');
    if (barn) notes.push('谷仓存粮 +' + (12 * barn) + '🪙');

    const kitchen = this.lv('kitchen');
    if (kitchen){
      const pool = ['prod_egg','prod_milk','crop_parsnip','crop_tomato','prod_mushroom'];
      World.add(pool[Math.floor(Math.random() * pool.length)], kitchen);
      if (kitchen >= 2) World.add('dish_bento', 1);
      notes.push('厨房备好了食材');
    }
    const greenhouse = this.lv('greenhouse');
    if (greenhouse >= 3){
      state.plots.forEach(p => { if (p.crop) p.watered = true; });
      notes.push('温室把整片田都浇了');
    }
    const observatory = this.lv('observatory');
    if (observatory && Math.random() < 0.22 * observatory){
      const pool = ['gem_moonstone','gem_amethyst','quartz','crystal_sand'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      World.add(id, 1);
      notes.push('观星台捡到 ' + DATA.item(id).name);
    }
    const garden = this.lv('garden');
    if (garden && state.day % 3 === 0){
      const n = DATA.NPCS[Math.floor(Math.random() * DATA.NPCS.length)];
      const r = World.npc(n.id);
      if (r.hearts < 5){ r.hearts++; notes.push('花园里和 ' + n.name + ' 聊得不错 +1♥'); }
    }

    const income = 12 * this.totalLevels();
    if (income > 0) state.coins += income;

    if (this.comfort() >= 45 && state.day - (h.lastVisitor || 0) >= 3){
      h.lastVisitor = state.day;
      const pool = ['flower_spring','tea','cake','prod_honey','gem_moonstone'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      World.add(id, 1);
      state.world.petCoins = (state.world.petCoins || 0) + 20;
      notes.push('有客人来串门，留下 ' + DATA.item(id).name + ' 和 20🐾');
    }
    if (notes.length) toast('🏡 ' + notes.join('　·　'));
    World.checkGrowth();
    Achievements.check();
  }
};

/* =========================================================
   三、OreMarket —— 每日浮动的矿石收购价
   ========================================================= */
const OreMarket = {
  seed(str){
    let h = 2166136261;
    for (let i = 0; i < str.length; i++){
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return (h >>> 0) / 4294967295;
  },
  mul(id){
    const day = state ? state.day : 1;
    return 0.86 + this.seed(id + '#' + day) * 0.3;
  },
  price(id){
    const it = DATA.item(id);
    if (!it || !it.sell) return 0;
    let m = this.mul(id);
    m *= 1 + 0.02 * World.skillLv('mining');
    if (typeof Home !== 'undefined'){
      m *= Home.saleMul();
      if (it.kind === 'fish') m *= Home.fishSaleMul();
    }
    m *= 1 + (World.bonus('sale') || 0);
    return Math.max(1, Math.round(it.sell * m));
  },
  trend(id){
    const d = this.mul(id);
    if (d > 1.08) return { sign:'↑', cls:'up', text:'价高' };
    if (d < 0.94) return { sign:'↓', cls:'down', text:'价低' };
    return { sign:'→', cls:'', text:'平稳' };
  },
  sell(id, n){
    n = Math.min(n || 1, World.inv(id));
    if (n <= 0) return 0;
    const unit = this.price(id);
    World.take(id, n);
    state.coins += unit * n;
    const w = World.w();
    w.stats.sell = (w.stats.sell || 0) + n;
    w.stats.oreSell = (w.stats.oreSell || 0) + n;
    World.skillExp('mining', 1);
    Sound.play('sell');
    toast('🪨 卖出 ' + DATA.item(id).name + '×' + n + ' · +' + (unit * n) + '🪙');
    World.refresh();
    return unit * n;
  },
  sellAll(){
    let total = 0, count = 0;
    DATA.ORE_MARKET_IDS.forEach(id => {
      const n = World.inv(id);
      if (n > 0){ total += this.price(id) * n; count += n; World.take(id, n); }
    });
    if (!count){ toast('背包里没有矿石或锭'); return 0; }
    state.coins += total;
    const w = World.w();
    w.stats.sell = (w.stats.sell || 0) + count;
    w.stats.oreSell = (w.stats.oreSell || 0) + count;
    Sound.play('sell');
    toast('🪨 矿石清仓 ' + count + ' 件 · +' + total + '🪙');
    World.refresh();
    return total;
  },
  ownedList(){
    return DATA.ORE_MARKET_IDS
      .map(id => ({ id:id, n:World.inv(id), item:DATA.item(id) }))
      .filter(x => x.n > 0)
      .sort((a, b) => b.n * b.item.sell - a.n * a.item.sell);
  },
  html(){
    const list = this.ownedList();
    const w = World.w();
    let inner = '<div class="card-d">矿市每天换一次价，最高能多卖三成。急用钱就卖原矿，想多赚就熔成锭或打成工具。' +
      ' 今日已卖 ' + (w.stats.oreSell || 0) + ' 件。</div>';
    if (!list.length){
      inner += '<div class="card-d" style="margin-top:4px">背包里还没有矿石。浅层矿道就能挖到铜矿和锡矿。</div>';
      inner += '<div class="ore-quote">' + DATA.ORE_MARKET_IDS.slice(0, 6).map(id => {
        const it = DATA.item(id);
        return '<span class="pill">' + it.emoji + esc(it.name) + ' ' + this.price(id) + '🪙</span>';
      }).join('') + '</div>';
    } else {
      list.forEach(x => {
        const t = this.trend(x.id);
        inner += '<div class="ore-row">' +
          '<span class="ore-em">' + x.item.emoji + '</span>' +
          '<div class="ore-main"><div class="ore-t">' + esc(x.item.name) + ' ×' + x.n +
            ' <span class="ore-trend ' + t.cls + '">' + t.sign + '</span></div>' +
          '<div class="ore-d">今日 ' + this.price(x.id) + '🪙 / 件 · ' + t.text + '</div></div>' +
          btn('oreSell', '卖 1', x.id, undefined, 'gray') +
          btn('oreSellAll', '卖光', x.id, undefined, 'gold') + '</div>';
      });
      inner += '<div style="display:flex;gap:5px;margin-top:6px">' +
        btn('oreSellBag', '🧺 矿石清仓', undefined, undefined, 'gold') + '</div>';
    }
    return card('🪨 矿石收购 <span class="ct-x">每日浮动</span>', inner, 'dark');
  }
};

/* =========================================================
   四、Companion —— 宠物陪伴
   ---------------------------------------------------------
   在原有养成之上补三件事：
   1) 每只伙伴有自己的性子与装备，表现得不一样；
   2) 每天能摸、能聊、能投喂，会带回小东西；
   3) 亲密度分阶段，每跨一阶给一条真实加成。
   ========================================================= */
const Companion = {
  rec(id){
    const r = Pets.rec(id);
    if (!Array.isArray(r.traits) || !r.traits.length){
      const pool = DATA.PET_TRAITS.map(t => t.id).slice();
      const picked = [];
      while (picked.length < 2 && pool.length){
        picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
      r.traits = picked;
    }
    if (typeof r.talkDay !== 'string') r.talkDay = '';
    if (typeof r.petDay !== 'string') r.petDay = '';
    if (typeof r.giftDay !== 'string') r.giftDay = '';
    if (typeof r.guardDay !== 'string') r.guardDay = '';
    if (!Array.isArray(r.memories)) r.memories = [];
    if (typeof r.accessory !== 'string') r.accessory = '';
    return r;
  },
  trait(id){ return DATA.PET_TRAITS.find(t => t.id === id) || null; },
  traits(id){ return this.rec(id).traits.map(t => this.trait(t)).filter(Boolean); },
  gear(id){
    const r = this.rec(id);
    return r.accessory ? DATA.PET_GEAR.find(g => g.id === r.accessory) || null : null;
  },
  has(id, traitId){ return this.rec(id).traits.indexOf(traitId) >= 0; },
  bondName(v){
    if (v >= 100) return '心里只有你';
    if (v >= 80) return '家人';
    if (v >= 60) return '默契';
    if (v >= 40) return '亲近';
    if (v >= 20) return '熟了';
    return '刚认识';
  },
  bondStage(v){
    if (v >= 100) return 5;
    if (v >= 80) return 4;
    if (v >= 60) return 3;
    if (v >= 40) return 2;
    if (v >= 20) return 1;
    return 0;
  },
  perks(){
    return [
      { at:20,  text:'会时不时叼回小东西' },
      { at:40,  text:'采集产出 +1' },
      { at:60,  text:'跟随你时体力上限 +10' },
      { at:80,  text:'跟着你收获时金币 +5%' },
      { at:100, text:'每天额外带 10🐾 回家' }
    ];
  },
  bestBond(){
    let n = 0;
    Pets.owned().forEach(id => { n = Math.max(n, this.rec(id).bond || 0); });
    return n;
  },
  followStamina(){
    const id = this.w().follower;
    if (!id || !this.w().pets[id]) return 0;
    const r = this.rec(id);
    let n = r.bond >= 60 ? 10 : 0;
    if (this.has(id, 'singer')) n += 5;
    return n;
  },
  w(){ return state.world; },

  /* 每日台词：天气、季节、心情各有一层 */
  line(id, kind){
    const r = this.rec(id);
    const wx = state.weather;
    const rainy = ['rain','storm','snow','frost','hail'].indexOf(wx) >= 0;
    const night = state.clockMin >= 19 * 60 || state.clockMin < 6 * 60;
    const low = r.mood < 40 || r.hungry < 30;
    const hi = r.bond >= 80;
    const pools = {
      pet: low
        ? ['把头往你手心里顶了顶，像是饿了。', '蹭了蹭你的裤脚，没走。', '趴下来，尾巴轻轻扫了一下地面。']
        : hi
          ? ['翻过身把肚皮露给你，眼睛一直看着你。', '一听见你的脚步就跑过来了。', '把脑袋搁在你鞋上，不肯挪。']
          : ['眯起眼睛，喉咙里有一点点声音。', '歪头看你，像在确认你今天心情怎么样。', '用鼻尖碰了碰你的手指。'],
      talk: rainy
        ? ['它盯着屋檐下的水线看了很久，忽然回头看你。', '雨声大的时候，它总往你这边靠一点。', '它抖了抖身上的水，把一小片干净的地方留给你。']
        : night
          ? ['夜里它格外精神，蹲在窗台上守着一小片月光。', '它打了个哈欠，却不肯先睡。', '它用爪子碰了碰你的手背，像在催你休息。']
          : ['它跟着你从田这头走到那头，什么也没说。', '你干活的时候它就趴在旁边，偶尔抬头确认你还在。', '它叼来一片叶子放在你脚边，算是礼物。'],
      gift: ['叼来一样东西，放在你面前，然后退后两步等你夸它。', '从外面跑回来，嘴里含着的東西亮了一下。', '把藏了很久的宝贝推到你脚边。']
    };
    const arr = pools[kind] || pools.pet;
    return arr[Math.floor(Math.random() * arr.length)];
  },

  pet(id){
    const r = this.rec(id);
    const key = todayStr();
    const first = r.petDay !== key;
    r.mood = Math.min(100, r.mood + (first ? 6 : 1));
    if (first) r.bond = Math.min(100, r.bond + 2);
    r.petDay = key;
    Sound.play('click');
    const p = DATA.petById(id);
    toast(p.emoji + ' ' + r.name + '：' + (first ? this.line(id, 'pet') : '眯着眼，已经心满意足了'));
    if (first){
      this.remember(id, '第一次在早上摸了摸它');
      this.tryGift(id);
    }
    World.refresh();
  },
  talk(id){
    const r = this.rec(id);
    const key = todayStr();
    if (r.talkDay === key){ toast('今天已经聊过了，它趴在你脚边打盹'); return; }
    r.talkDay = key;
    r.bond = Math.min(100, r.bond + 3);
    r.mood = Math.min(100, r.mood + 8);
    r.exp += 4;
    Pets.levelUp(id);
    Sound.play('coin');
    toast(DATA.petById(id).emoji + ' ' + r.name + '：' + this.line(id, 'talk'));
    if (Math.random() < 0.25) this.remember(id, '和你说了很久的话（虽然你听不懂）');
    World.refresh();
  },
  feed(id, itemId){
    const r = this.rec(id);
    if (!itemId){
      // 没有指定就用一把饲料，直接扣爪印币
      Pets.feed(id);
      return;
    }
    if (World.inv(itemId) < 1){ toast('背包里没有这件东西'); return; }
    const it = DATA.item(itemId);
    const liked = DATA.petById(id) && DATA.petById(id).like === itemId;
    World.take(itemId, 1);
    r.hungry = Math.min(100, r.hungry + (it.kind === 'fish' || it.kind === 'crop' ? 18 : 10));
    r.mood = Math.min(100, r.mood + (liked ? 12 : 5));
    r.bond = Math.min(100, r.bond + (liked ? 4 : 2));
    r.exp += 3;
    Pets.levelUp(id);
    Sound.play('egg');
    toast('🍖 ' + r.name + ' 吃掉了 ' + it.emoji + it.name + (liked ? '，尾巴摇得停不下来' : ''));
    this.remember(id, '吃了你给的 ' + it.name);
    World.w().stats.petFeed++;
    Quests.check(); Achievements.check();
    World.refresh();
  },
  foodPool(){
    return World.invList().filter(x =>
      ['fish','crop','dish','petprod','craft'].indexOf(x.item.kind) >= 0).slice(0, 30);
  },

  /* 每日首次互动有机会带回小礼物 */
  tryGift(id){
    const r = this.rec(id);
    const key = todayStr();
    if (r.giftDay === key) return false;
    let chance = 0.18 + r.bond / 500;
    if (this.has(id, 'collector')) chance += 0.16;
    if (Math.random() >= chance) return false;
    r.giftDay = key;
    const tiers = r.bond >= 60
      ? ['gem_moonstone','ore_silver','bar_bronze','crystal_sand','pet_charm']
      : r.bond >= 30
        ? ['quartz','crystal_sand','ore_tin','flower_spring','prod_honey']
        : ['flower_spring','prod_egg','ore_tin','wood','stone'];
    const gift = tiers[Math.floor(Math.random() * tiers.length)];
    World.add(gift, 1);
    if (Math.random() < 0.3){ World.w().petCoins += 5; }
    Sound.play('rare');
    toast('🎁 ' + r.name + ' 带回 ' + DATA.item(gift).name + ' ×1');
    this.remember(id, '叼回了 ' + DATA.item(gift).name);
    return true;
  },
  remember(id, text){
    const r = this.rec(id);
    r.memories.unshift({ day:state.day, text:text });
    if (r.memories.length > 12) r.memories.length = 12;
  },

  /* 装备：用爪印币直接买下并戴上，旧的退回一半 */
  buyGear(id, gearId){
    const g = DATA.PET_GEAR.find(x => x.id === gearId); if (!g) return;
    const r = this.rec(id);
    if (r.accessory === gearId){ toast('已经戴着这个了'); return; }
    if (Pets.petCoins() < g.cost){ toast('🐾 爪印币不够（需 ' + g.cost + '）'); Sound.play('error'); return; }
    Pets.coins(-g.cost);
    if (r.accessory){
      const old = DATA.PET_GEAR.find(x => x.id === r.accessory);
      if (old) Pets.coins(Math.round(old.cost * 0.4));
    }
    r.accessory = gearId;
    r.bond = Math.min(100, r.bond + 3);
    Sound.play('rare');
    toast('🎀 ' + r.name + ' 戴上了 ' + g.name + ' · ' + g.desc);
    this.remember(id, '戴上了 ' + g.name);
    World.refresh();
  },
  unequip(id){
    const r = this.rec(id);
    if (!r.accessory){ toast('它身上没戴东西'); return; }
    const old = DATA.PET_GEAR.find(x => x.id === r.accessory);
    if (old) Pets.coins(Math.round(old.cost * 0.4));
    r.accessory = '';
    World.refresh();
  },

  /* 农场上的即时反应 */
  react(kind){
    const id = this.w().follower;
    if (!id || !this.w().pets[id]) return '';
    const r = this.rec(id);
    const lines = {
      harvest: ['跟着你跑了一圈，比你还高兴。', '在旁边蹦了两下。', '凑过来闻了闻刚摘下来的东西。'],
      mine: ['在矿洞口等你，一看见你就迎上来。', '围着你转了一圈，像在检查你有没有受伤。'],
      pomodoro: ['趴在你脚边，陪你把这一个番茄熬完了。', '在你收工的时候抬起头，等你摸它。']
    };
    const arr = lines[kind] || [];
    let text = '';
    if (arr.length && Math.random() < 0.5){
      r.mood = Math.min(100, r.mood + 2);
      text = arr[Math.floor(Math.random() * arr.length)];
    }
    if (kind === 'harvest' && this.has(id, 'guard')){
      const key = todayStr();
      if (r.guardDay !== key){
        r.guardDay = key;
        const n = 12 + Math.round(r.bond / 5);
        state.coins += n;
        text = '它蹲在田埂上守着，你收完这茬时叼来了 ' + n + ' 枚铜币。';
      }
    }
    if (text && typeof this.onReact === 'function'){
      try { this.onReact(text); } catch (e) { /* UI 未就绪时忽略 */ }
    }
    return text;
  },

  /* 每日互动结算 */
  onNewDay(){
    const h = Home.init();
    Pets.owned().forEach(id => {
      const r = this.rec(id);
      const gear = this.gear(id);
      const moodGain = 2 + Home.bonus('petMood') + (gear && gear.effect.mood ? gear.effect.mood : 0);
      r.mood = Math.max(15, Math.min(100, r.mood + moodGain - (r.hungry < 30 ? 6 : 0)));
      r.hungry = Math.max(10, r.hungry - 6 - (this.has(id, 'greedy') ? 3 : 0));
      r.bond = Math.min(100, r.bond + (gear && gear.effect.bond ? gear.effect.bond : 0)
        + (this.has(id, 'greedy') ? 1 : 0) + (World.bonus('petBond') || 0));
      if (this.has(id, 'lazy')) r.mood = Math.min(100, r.mood + 2);
      if (this.has(id, 'shy') && r.bond > 40) r.bond = Math.min(100, r.bond + 1);
      if (r.bond >= 100){
        r.capDay = state.day;
        World.w().petCoins = (World.w().petCoins || 0) + 10;
      }
      if (r.bond >= 20) this.tryGift(id);
      // 心情长期偏低会记住一笔
      if (r.mood < 30 && state.day % 5 === 0) this.remember(id, '有点没精神，你该多陪陪它');
      if (r.hungry < 20) this.remember(id, '饿了一整天，但还是没走');
    });
    if (h.lastVisitor === state.day) { /* 已由 Home.onNewDay 处理 */ }
  }
};

/* =========================================================
   五、Romance2 —— 村民日常、生日与关系加成
   ========================================================= */
const Romance2 = {
  w(){ return state.world; },
  villager(id){ return DATA.NPCS.find(n => n.id === id) || null; },
  isVillager(id){ return !!this.villager(id); },
  birthdayToday(){
    return DATA.allNpcs().filter(n => DATA.isBirthday(n.id, state.day));
  },
  upcoming(n){
    n = n || 3;
    const list = DATA.allNpcs().map(def => {
      const b = DATA.birthdayOf(def.id);
      if (!b) return null;
      const today = ((Math.floor((state.day - 1) / 10) % 4) * 10) + ((state.day - 1) % 10) + 1;
      const target = b.season * 10 + b.day;
      let dist = target - today;
      if (dist < 0) dist += 40;
      return { def:def, b:b, dist:dist };
    }).filter(Boolean).sort((a, b) => a.dist - b.dist);
    return list.slice(0, n);
  },

  chat(id){
    const n = this.villager(id); if (!n) return;
    const rec = World.npc(id);
    const key = todayStr();
    if (rec.lastChatDay === key){ toast(n.name + '：今天聊过啦，明天再来'); return; }
    rec.lastChatDay = key;
    const birthday = DATA.isBirthday(id, state.day);
    const before = rec.hearts;
    rec.hearts = Math.min(5, rec.hearts + (birthday ? 2 : 1));
    const line = n.hello[Math.floor(Math.random() * n.hello.length)];
    toast(n.emoji + ' ' + n.name + '：' + line);
    if (birthday) toast('🎂 今天是 ' + n.name + ' 的生日！');
    if (rec.hearts > before){
      Sound.play('coin');
      World.applyReward({ coins:50, toast:n.name + ' 的好感 ' + rec.hearts + '♥' });
    }
    World.checkGrowth(); Achievements.check();
    World.refresh();
  },
  hearts(id){
    const rec = World.npc(id);
    return rec.hearts || 0;
  },
  html(){
    const w = this.w();
    const today = this.birthdayToday();
    let html = '';
    if (today.length){
      html += card('🎂 今天生日',
        today.map(def => {
          const isR = !!Romance.def(def.id);
          const hearts = isR ? Romance.rec(def.id).hearts : World.npc(def.id).hearts;
          return '<div class="row"><span class="r-em">' + def.emoji + '</span>' +
            '<div class="r-main"><div class="r-t">' + esc(def.name) + ' · ' + esc(def.role || def.place) + '</div>' +
            '<div class="r-d">今天送礼好感翻倍，聊两句也格外高兴 · 现在 ' + hearts + '♥</div></div>' +
            btn('vGift', '🎁 送礼', def.id, undefined, 'gold') + '</div>';
        }).join(''), 'gold');
    }

    // 村民：七位非攻略角色也有自己的好感与日常
    let rows = '<div class="card-d">每天可以聊一次，送对东西涨得更快。好感 3 心后，他们会时不时给你留点东西。</div>';
    DATA.NPCS.forEach(n => {
      if (n.map) return; // 地图居民单独在地图页展示
      const rec = World.npc(n.id);
      const b = DATA.birthdayOf(n.id);
      const bTxt = b ? ('生日 ' + ['春','夏','秋','冬'][b.season] + b.day) : '';
      rows += '<div class="row"><span class="r-em">' + n.emoji + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(n.name) + ' <span class="pill">' +
        '♥'.repeat(rec.hearts || 0) + '♡'.repeat(5 - (rec.hearts || 0)) + '</span></div>' +
        '<div class="r-d">' + esc(n.role) + (bTxt ? ' · ' + bTxt : '') + '</div></div>' +
        btn('vChat', '聊', n.id) + btn('vGift', '礼', n.id, undefined, 'gold') + '</div>';
    });
    html += card('🏘️ 村里的人 <span class="ct-x">' + DATA.NPCS.filter(n => !n.map).length + ' 位</span>', rows);

    // 生日簿
    const up = this.upcoming(4);
    let book = '';
    up.forEach(x => {
      const isR = !!Romance.def(x.def.id);
      book += '<div class="row"><span class="r-em">' + x.def.emoji + '</span>' +
        '<div class="r-main"><div class="r-t">' + esc(x.def.name) + '</div>' +
        '<div class="r-d">' + ['春','夏','秋','冬'][x.b.season] + '季第 ' + x.b.day + ' 天' +
        (isR ? ' · 可攻略' : '') + '</div></div>' +
        '<span class="pill">' + (x.dist === 0 ? '今天' : ('还有 ' + x.dist + ' 天')) + '</span></div>';
    });
    html += card('📅 生日簿', book, 'dark');

    // 关系加成
    const perks = [];
    const partner = w.partner ? Romance.def(w.partner) : null;
    if (partner) perks.push('💍 ' + partner.name + ' 每天帮你打理农场，并留一份礼物');
    const close = DATA.allNpcs().filter(n => {
      const h = Romance.def(n.id) ? Romance.rec(n.id).hearts : World.npc(n.id).hearts;
      return h >= 4;
    });
    if (close.length) perks.push('🤝 已和 ' + close.length + ' 位居民处成朋友，生日与节日会多收一份回礼');
    if (Home.title()) perks.push('🏡 家园「' + Home.title().name + '」 · 舒适度 ' + Home.comfort());
    html += card('💛 关系带来的好处',
      (perks.length ? perks.map(t => '<div class="card-d">· ' + esc(t) + '</div>').join('')
        : '<div class="card-d">还没什么交情。去村里聊聊，或者送点他们喜欢的东西。</div>'), 'gold');
    return html;
  }
};

/* =========================================================
   六、与既有系统的挂钩
   ========================================================= */
(function patchWorld(){
  // 家园等级 / 宠物亲密的读取入口（成就与生涯要用）
  World.homeLevels = () => Home.totalLevels();
  World.bestPetBond = () => Companion.bestBond();

  const gv = World.growthValue.bind(World);
  World.growthValue = function(key){
    if (key === 'home') return Home.totalLevels();
    if (key === 'petBond') return Companion.bestBond();
    return gv(key);
  };

  // 体力上限：农舍 + 跟随时长
  const ensure = World.ensureMaxStamina.bind(World);
  World.ensureMaxStamina = function(){
    ensure();
    state.maxStamina += Home.staminaBonus() + Companion.followStamina();
    if (state.stamina > state.maxStamina) state.stamina = state.maxStamina;
  };

  // 售价：谷仓 + 商会戒指 + 码头（鱼）
  const priceOf = World.priceOf.bind(World);
  World.priceOf = function(id){
    const it = DATA.item(id);
    let m = Home.saleMul() * (1 + (World.bonus('sale') || 0));
    if (it.kind === 'fish') m *= Home.fishSaleMul();
    return Math.max(1, Math.round(priceOf(id) * m));
  };
  const sellMul = World.sellMultiplier.bind(World);
  World.sellMultiplier = function(){
    return sellMul() * Home.saleMul() * (1 + (World.bonus('sale') || 0));
  };

  // 生长：温室 + 陨星犁
  if (typeof Season !== 'undefined' && Season.growBonus){
    const grow = Season.growBonus.bind(Season);
    Season.growBonus = function(){ return grow() + Home.growBonus() + (World.bonus('grow') || 0); };
    const mineB = Season.mineBonus ? Season.mineBonus.bind(Season) : null;
    if (mineB){
      Season.mineBonus = function(){ return mineB() + Home.luck() + (World.bonus('mineLuck') || 0); };
    }
  }

  // 作坊速度
  if (typeof Workshop !== 'undefined' && Workshop.minutes){
    const wmin = Workshop.minutes.bind(Workshop);
    Workshop.minutes = function(r){ return Math.max(0.3, wmin(r) / Home.workSpeed()); };
  }

  // 宠物产出间隔
  const pint = Pets.interval.bind(Pets);
  Pets.interval = function(id){
    let m = pint(id) * Home.petSpeedMul();
    const r = Companion.rec(id);
    const hour = Math.floor((state.clockMin || 360) / 60);
    if (Companion.has(id, 'early') && hour >= 6 && hour < 11) m *= 0.94;
    if (Companion.has(id, 'night') && (hour >= 19 || hour < 6)) m *= 0.94;
    if (r.mood < 30) m *= 1.15;
    return Math.max(45000, Math.round(m));
  };

  // 宠物产出：亲密 40 额外 +1，80 以上额外金币
  const collect = Pets.collect.bind(Pets);
  Pets.collect = function(id, silent){
    const p = DATA.petById(id);
    const r = p ? Companion.rec(id) : null;
    const earned = collect(id, silent);
    if (p && r && earned > 0){
      if (r.bond >= 40){ World.add(p.prod, 1); World.refresh(); }
      if (r.bond >= 80){
        const extra = Math.max(1, Math.round(earned * 0.05));
        state.coins += extra;
      }
      if (!silent) World.refresh();
    }
    return earned;
  };

  // 每日：宠物陪伴 + 家园
  const pnd = Pets.onNewDay.bind(Pets);
  Pets.onNewDay = function(){ pnd(); Companion.onNewDay(); };
  Hooks.on('newDay', () => { Home.onNewDay(); });

  // 生日聊天：可攻略角色也额外涨一点
  const rchat = Romance.chat.bind(Romance);
  Romance.chat = function(id){
    const rec = Romance.rec(id);
    const already = rec.lastChatDay === todayStr();
    const before = rec.hearts;
    rchat(id);
    if (!already && DATA.isBirthday(id, state.day) && rec.hearts >= before){
      Romance.addHearts(id, 1);
      toast('🎂 生日这天聊得格外投机 · +1♥');
    }
  };

  // 生日送礼：在原有结算之后补一份
  const gift = World.gift.bind(World);
  World.gift = function(id, itemId){
    const isV = Romance2.isVillager(id);
    const rec = isV ? World.npc(id) : (DATA.ROMANCE.some(r => r.id === id) ? Romance.rec(id) : null);
    const before = rec ? rec.hearts : 0;
    const last = rec ? rec.lastGiftDay : '';
    gift(id, itemId);
    if (rec && rec.lastGiftDay !== last && rec.hearts > before && DATA.isBirthday(id, state.day)){
      if (isV) rec.hearts = Math.min(5, rec.hearts + 1);
      else Romance.addHearts(id, 2);
      toast('🎂 生日礼物 · 好感额外 +' + (isV ? 1 : 2));
    }
  };

  // 存档迁移：老档补 home 字段
  const migrate = World.migrateWorld.bind(World);
  World.migrateWorld = function(w, old){
    const out = migrate(w, old);
    out.home = Home.migrate(out.home);
    return out;
  };

  // 新矿层的伙伴偶遇
  Hooks.on('mine', (p) => {
    if (p.layer === 'crystal') Pets.tryWild('deer', 0.1);
    else if (p.layer === 'magma') Pets.tryWild('fox', 0.06);
  });

  Hooks.on('loaded', () => {
    Home.init();
    // 读档时不要停在上次的暂停状态
    Game.paused = false;
    Game.pausedAt = 0;
    if (state) state.paused = false;
    // 老档的宠物补齐性子
    Pets.owned().forEach(id => Companion.rec(id));
    World.ensureMaxStamina();
    Achievements.check();
  });
  Hooks.on('stateReset', () => {
    Home.init();
    Game.paused = false;
    if (state) state.paused = false;
  });

  // 收获 / 挖矿 / 番茄钟时，跟随的伙伴给一点反应
  Hooks.on('harvest', () => { Companion.react('harvest'); });
  Hooks.on('mine', () => { Companion.react('mine'); });
  Hooks.on('pomodoro', () => { Companion.react('pomodoro'); });
})();
