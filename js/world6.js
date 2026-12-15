/* =========================================================
   world6.js —— 第七轮规则层
   地图 / 地图农田 / 牧场 / 林场 / 禽舍 / 鱼塘 / 鱼尺寸
   饵料与堆肥 / 账房 / 深聊 / 随机事件 / 伴侣同行
   不含 DOM；界面全部交给 ui5.js
   ========================================================= */
'use strict';

/* =========================================================
   零、玩家名字 —— 所有 NPC 都会真的叫出来
   ========================================================= */
const PlayerName = {
  DEFAULT: '阿禾',
  /* 名字会被几十处直接拼进 HTML，所以清洗放在取值的这一处：
     set() 只挡得住玩家自己输入，挡不住导入进来的存档。 */
  clean(raw){
    return String(raw == null ? '' : raw)
      .replace(/[<>"&\n\r\t]/g, '').trim().slice(0, 8);
  },
  get(){
    if (!state || !state.world) return this.DEFAULT;
    const name = this.clean(state.world.playerName);
    return name || this.DEFAULT;
  },
  set(raw){
    if (!state || !state.world) return false;
    const name = this.clean(raw);
    if (!name){ toast('名字不能是空的'); Sound.play('error'); return false; }
    const w = state.world;
    const before = w.playerName || this.DEFAULT;
    w.playerName = name;
    w.nameSetDay = state.day;
    if (typeof save === 'function') save();
    if (before !== name){
      toast('👤 以后大家叫你「' + name + '」');
      Sound.play('coin');
      if (Hooks) Hooks.fire('playerName', { name:name, before:before });
    }
    return true;
  },
  fill(text){
    if (text == null) return '';
    return String(text)
      .replace(/\{name\}/g, this.get())
      .replace(/\{partner\}/g, this.partnerName());
  },
  partnerName(){
    if (!state || !state.world || !state.world.partner) return '那个人';
    const def = DATA.ROMANCE.find(r => r.id === state.world.partner);
    return def ? def.name : '那个人';
  },
  hasPartner(){ return !!(state && state.world && state.world.partner); }
};

/* =========================================================
   一、Ledger —— 账房
   ---------------------------------------------------------
   · 每天记一份：期初/期末金币、收入分类、支出分类、物品流水
   · 关键函数外面包一层，按调用前后的金币差记账
   · 没被包到的零钱在结账时归入「其他」，所以总额永远对得上
   ========================================================= */
const Ledger = {
  _depth: 0,
  w(){ return state.world; },
  ensureData(){
    const w = this.w();
    if (!w.ledger || typeof w.ledger !== 'object') w.ledger = { days:{}, cur:null };
    if (!w.ledger.days || typeof w.ledger.days !== 'object') w.ledger.days = {};
    return w.ledger;
  },
  blank(day){ return { day:day, start:state.coins, end:0, inc:{}, exp:{}, items:{} }; },
  ensure(){
    const L = this.ensureData();
    if (!L.cur){ L.cur = this.blank(state.day); return L.cur; }
    if (L.cur.day !== state.day){
      if (L.cur.day < state.day) this.close(L.cur.day);
      if (!L.cur) L.cur = this.blank(state.day);
    }
    return L.cur;
  },
  log(cat, delta){
    if (!delta || !state) return;
    const c = this.ensure();
    if (delta > 0) c.inc[cat] = (c.inc[cat] || 0) + delta;
    else c.exp[cat] = (c.exp[cat] || 0) - delta;
  },
  item(id, n){
    if (!id || !n || !state) return;
    const c = this.ensure();
    c.items[id] = (c.items[id] || 0) + n;
  },
  sum(obj){ return Object.keys(obj || {}).reduce((s, k) => s + obj[k], 0); },
  /* 把某一天的流水结算成「永远对得上金币变化」的一份账 */
  settle(c){
    if (!c) return null;
    const actual = (c.end === 0 || c.end === undefined ? state.coins : c.end) - c.start;
    const inc = this.sum(c.inc), exp = this.sum(c.exp);
    const diff = actual - (inc - exp);
    const inc2 = Object.assign({}, c.inc), exp2 = Object.assign({}, c.exp);
    if (diff > 0) inc2.other = (inc2.other || 0) + diff;
    else if (diff < 0) exp2.other = (exp2.other || 0) - diff;
    return {
      day:c.day, start:c.start, end:c.start + actual,
      inc:inc2, exp:exp2, items:c.items || {},
      incTotal:this.sum(inc2), expTotal:this.sum(exp2),
      net:this.sum(inc2) - this.sum(exp2)
    };
  },
  close(day){
    const L = this.ensureData();
    const c = L.cur;
    if (!c || c.day !== day) return;
    c.end = state.coins;
    const s = this.settle(c);
    L.days[day] = s;
    L.cur = null;
  },
  closeDay(){
    const L = this.ensureData();
    if (L.cur) this.close(L.cur.day);
  },
  today(){
    const L = this.ensureData();
    if (L.cur && L.cur.day === state.day){
      const snap = Object.assign({}, L.cur, { end:state.coins });
      return this.settle(snap);
    }
    return this.settle(this.blank(state.day));
  },
  day(day){ const L = this.ensureData(); return L.days[day] || null; },
  dayList(){ const L = this.ensureData(); return Object.keys(L.days).map(Number).sort((a,b) => a - b); },
  monthOf(day){ return Math.floor(((day || state.day) - 1) / 30) + 1; },
  monthAgg(month){
    const out = { month:month, inc:{}, exp:{}, items:{}, incTotal:0, expTotal:0, net:0, days:0 };
    const L = this.ensureData();
    const add = (s) => {
      if (!s) return;
      if (this.monthOf(s.day) !== month) return;
      out.days++;
      Object.keys(s.inc).forEach(k => out.inc[k] = (out.inc[k] || 0) + s.inc[k]);
      Object.keys(s.exp).forEach(k => out.exp[k] = (out.exp[k] || 0) + s.exp[k]);
      Object.keys(s.items).forEach(k => out.items[k] = (out.items[k] || 0) + s.items[k]);
    };
    Object.keys(L.days).forEach(k => add(L.days[k]));
    add(this.today());
    out.incTotal = this.sum(out.inc); out.expTotal = this.sum(out.exp);
    out.net = out.incTotal - out.expTotal;
    return out;
  },
  monthList(n){
    const cur = this.monthOf(state.day);
    const from = Math.max(1, cur - (n || 8) + 1);
    const arr = [];
    for (let m = from; m <= cur; m++) arr.push(this.monthAgg(m));
    return arr;
  },
  total(){
    const out = { inc:{}, exp:{}, items:{}, incTotal:0, expTotal:0, net:0, days:0 };
    const L = this.ensureData();
    const add = (s) => {
      if (!s) return;
      out.days++;
      Object.keys(s.inc).forEach(k => out.inc[k] = (out.inc[k] || 0) + s.inc[k]);
      Object.keys(s.exp).forEach(k => out.exp[k] = (out.exp[k] || 0) + s.exp[k]);
      Object.keys(s.items).forEach(k => out.items[k] = (out.items[k] || 0) + s.items[k]);
    };
    Object.keys(L.days).forEach(k => add(L.days[k]));
    add(this.today());
    out.incTotal = this.sum(out.inc); out.expTotal = this.sum(out.exp);
    out.net = out.incTotal - out.expTotal;
    return out;
  },
  /* 用「调用前后金币差」记账；嵌套调用只由最外层记一次 */
  wrap(obj, name, cat){
    if (!obj || typeof obj[name] !== 'function' || obj[name].__ledgerWrapped) return;
    const orig = obj[name];
    const fn = function(){
      const before = state.coins;
      Ledger._depth++;
      let ret;
      try { ret = orig.apply(this, arguments); }
      finally {
        Ledger._depth--;
        if (Ledger._depth === 0){
          const d = state.coins - before;
          if (d) Ledger.log(cat, d);
        }
      }
      return ret;
    };
    fn.__ledgerWrapped = true;
    obj[name] = fn;
  },
  installWraps(){
    this.wrap(World, 'sellItem', 'sale');
    this.wrap(World, 'applyReward', 'reward');
    this.wrap(World, 'gift', 'gift');
    this.wrap(Fishing, 'strike', 'fish');
    this.wrap(MapFarm, 'buySeed', 'seed');
    this.wrap(MapFarm, 'upgrade', 'build');
    this.wrap(Ranch, 'buy', 'ranch');
    this.wrap(Ranch, 'buyHay', 'ranch');
    this.wrap(Aviary, 'buy', 'ranch');
    this.wrap(Aviary, 'buyFeed', 'ranch');
    this.wrap(Forestry, 'plant', 'forest');
    this.wrap(Pond, 'upgrade', 'pond');
    this.wrap(Pond, 'harvest', 'pond');
    this.wrap(TravelDate, 'go', 'travel');
    this.wrap(MapSys, 'localAction', 'travel');
    this.wrap(Romance, 'date', 'date');
    if (typeof Quests !== 'undefined') this.wrap(Quests, 'check', 'quest');
    if (typeof Home !== 'undefined'){
      this.wrap(Home, 'build', 'build');
      this.wrap(Home, 'buyDecor', 'build');
      this.wrap(Home, 'buyMat', 'material');
    }
    if (typeof OreMarket !== 'undefined'){
      this.wrap(OreMarket, 'sell', 'ore');
      this.wrap(OreMarket, 'sellAll', 'ore');
    }
    if (typeof Shop !== 'undefined') this.wrap(Shop, 'buy', 'shop');
    if (typeof Fishing !== 'undefined'){
      this.wrap(Fishing, 'buyBait', 'tackle');
      this.wrap(Fishing, 'buyRod', 'tackle');
    }
    if (typeof Casino !== 'undefined'){
      this.wrap(Casino, 'buyChips', 'casino');
      this.wrap(Casino, 'cashOut', 'casino');
    }
    if (typeof Workshop !== 'undefined'){
      this.wrap(Workshop, 'start', 'craft');
      this.wrap(Workshop, 'upgrade', 'craft');
    }
    if (typeof Diner !== 'undefined') this.wrap(Diner, 'serve', 'diner');
    // 物品获取：所有走 World.add 的东西都记一笔
    if (World.add && !World.add.__ledgerItems){
      const add = World.add;
      const fn = function(id, n){
        add.call(World, id, n || 1);
        Ledger.item(id, n || 1);
      };
      fn.__ledgerItems = true;
      World.add = fn;
    }
  }
};

/* =========================================================
   二、MapStats —— 地图统计（任务与报表都用它）
   ========================================================= */
const MapStats = {
  w(){ return state.world; },
  ensure(map){
    const w = this.w();
    if (!w.mapStats) w.mapStats = {};
    if (!w.mapStats[map]) w.mapStats[map] = { harvest:0, wood:0, craft:0, fish:0, ranch:0, local:0, bird:0, pond:0, items:{} };
    const s = w.mapStats[map];
    ['harvest','wood','craft','fish','ranch','local','bird','pond'].forEach(k => { if (typeof s[k] !== 'number') s[k] = 0; });
    if (!s.items) s.items = {};
    return s;
  },
  add(map, key, n){
    if (!map) return;
    const s = this.ensure(map);
    s[key] = (s[key] || 0) + (n || 1);
  },
  addItem(map, id, n){
    if (!map) return;
    const s = this.ensure(map);
    s.items[id] = (s.items[id] || 0) + (n || 1);
  },
  get(map, key){ return this.ensure(map)[key] || 0; }
};

/* =========================================================
   三、MapSys —— 地图解锁、通行与本地活动
   ========================================================= */
const MapSys = {
  w(){ return state.world; },
  defs(){ return DATA.MAPS; },
  def(id){ return DATA.mapById(id); },
  isMap(id){ return !!this.def(id); },
  unlocked(id){
    const m = this.def(id);
    return !!m && state.level >= m.lv;
  },
  reqText(id){
    const m = this.def(id);
    return m ? ('Lv.' + m.lv + ' 解锁 ' + m.name) : '尚未解锁';
  },
  ensure(){
    const w = this.w();
    if (!w.mapVisits) w.mapVisits = {};
    if (!w.mapRep) w.mapRep = {};
    if (!w.mapDone) w.mapDone = {};
    if (!w.localDay) w.localDay = {};
    DATA.MAPS.forEach(m => {
      if (typeof w.mapVisits[m.id] !== 'number') w.mapVisits[m.id] = 0;
      if (typeof w.mapRep[m.id] !== 'number') w.mapRep[m.id] = 0;
    });
  },
  visit(id){
    const m = this.def(id); if (!m) return;
    this.ensure();
    const w = this.w();
    const first = !w.mapVisits[id];
    w.mapVisits[id] = (w.mapVisits[id] || 0) + 1;
    if (first){
      w.mapRep[id] = (w.mapRep[id] || 0) + 2;
      if (w.story && w.story.diary){
        w.story.diary.unshift({ at:Date.now(), text:'第一次走进 ' + m.name });
      }
      toast(m.emoji + ' 第一次到 ' + m.name + ' · ' + m.climate);
      Sound.play('story');
    }
  },
  visitedAll(){ this.ensure(); return DATA.MAPS.every(m => (this.w().mapVisits[m.id] || 0) > 0); },
  perk(id){ this.ensure(); return !!this.w().mapDone[id]; },
  perkList(){
    return DATA.MAPS.filter(m => this.perk(m.id)).map(m => m.perk);
  },
  localUsed(map){ this.ensure(); return this.w().localDay[map] === todayStr(); },
  localAction(id){
    const m = this.def(id); if (!m) return;
    if (!this.unlocked(id)){ toast('🔒 ' + this.reqText(id)); Sound.play('error'); return; }
    if (this.localUsed(id)){ toast('今天在' + m.name + '已经忙过一轮了'); return; }
    const w = this.w();
    const freeRide = id === 'prairie' && this.perk('prairie');
    const stCost = freeRide ? 0 : 6;
    if (state.stamina < stCost){ toast('😵 体力不够了'); Sound.play('error'); return; }
    state.stamina -= stCost;
    w.localDay[id] = todayStr();
    MapStats.add(id, 'local', 1);
    let lines = [];
    const add = (it, n) => { World.add(it, n); lines.push(DATA.item(it).emoji + DATA.item(it).name + '×' + n); };
    const luck = World.bonus('luck') + (typeof Season !== 'undefined' ? Season.luckBonus() : 0);
    switch (id){
      case 'forest':
        add('crop_mushroom', 1 + Math.floor(Math.random() * 2));
        add('crop_fern', 1 + Math.floor(Math.random() * 2));
        if (Math.random() < 0.12 + luck * 0.2) add('crop_lingzhi', 1);
        if (Math.random() < 0.5) add('wood', 2);
        break;
      case 'valley':
        add('crop_lotus', 1);
        add('fish_river_perch', 1);
        state.coins += 60 + Math.floor(Math.random() * 80);
        lines.push('船钱 ' + (60 + Math.floor(state.coins % 20)) + '🪙');
        break;
      case 'prairie':
        add('hay', 3);
        state.stamina = Math.min(state.maxStamina, state.stamina + 12);
        w.buffs.push({ kind:'sale', val:0.05, until:Date.now() + 2 * 86400000, name:'草原长风' });
        lines.push('体力 +12 · 售价 +5%（两天）');
        break;
      case 'island':
        add('p_sea_salt', 2);
        if (Math.random() < 0.35) add('fish_pearl', 1);
        if (Math.random() < 0.5) add('map_island_shell', 1);
        add('fish_fry', 1);
        break;
      case 'snow':
        state.stamina = state.maxStamina;
        w.buffs.push({ kind:'luck', val:0.06, until:Date.now() + 2 * 86400000, name:'温泉热气' });
        lines.push('体力全满 · 幸运 +6%（两天）');
        break;
      case 'desert': {
        const cost = MapSys.perk('desert') ? 120 : 160;
        if (state.coins < cost){ lines.push('商队说：本钱不够，下次吧。'); break; }
        state.coins -= cost;
        add('p_spice', 1);
        add('crop_date', 3);
        add('p_date_syrup', 1);
        lines.push('付了 ' + cost + '🪙，换回一包香料与一袋椰枣');
        break;
      }
      default: break;
    }
    w.mapRep[id] = (w.mapRep[id] || 0) + 1;
    Sound.play('rare');
    toast(m.emoji + ' ' + m.localName + '：' + lines.join('　'));
    RandomEvent.maybe(0.18);
    World.checkGrowth(); Achievements.check(); World.refresh();
  }
};

/* =========================================================
   四、MapFarm —— 地图限定农田
   ---------------------------------------------------------
   每张地图 12 块地，只能种本地作物。
   雨养：不浇水也会长 1 天；浇水多长 1 天；施过肥再多 1 天。
   ========================================================= */
const MapFarm = {
  w(){ return state.world; },
  crops(map){ return DATA.cropsOfMap(map); },
  ensure(map){
    const w = this.w();
    if (!w.mapFarm) w.mapFarm = {};
    if (!w.mapFarm[map]) w.mapFarm[map] = { plots:[], slots:12, selected:(this.crops(map)[0] || {}).key || '', fert:0 };
    const s = w.mapFarm[map];
    if (typeof s.slots !== 'number' || s.slots < 6) s.slots = 12;
    if (!Array.isArray(s.plots)) s.plots = [];
    while (s.plots.length < s.slots) s.plots.push({ crop:null, growth:0, watered:false, fert:0 });
    if (s.plots.length > s.slots) s.plots.length = s.slots;
    if (!s.selected){
      const first = this.crops(map)[0];
      s.selected = first ? first.key : '';
    }
    return s;
  },
  slots(map){ return this.ensure(map).slots; },
  select(map, key){
    const c = this.crops(map).find(x => x.key === key);
    if (!c) return;
    this.ensure(map).selected = key;
    Sound.play('click');
    UI5 && UI5.refresh();
  },
  buySeed(map, key, n){
    const c = this.crops(map).find(x => x.key === key); if (!c) return;
    n = n || 1;
    const cost = c.seed * n;
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost;
    state.seeds[key] = (state.seeds[key] || 0) + n;
    Sound.play('coin');
    toast('🌰 买了 ' + c.name + '种子 ×' + n + ' · -' + cost + '🪙');
    World.refresh();
  },
  click(map, i){
    const s = this.ensure(map), p = s.plots[i]; if (!p) return;
    if (p.crop){
      const c = DATA.NEW_CROPS.find(x => x.key === p.crop);
      if (!c) { p.crop = null; return; }
      if (p.growth >= c.days){ this.harvest(map, i); return; }
      if (!p.watered){
        if (state.stamina < 1){ toast('😵 体力不够了'); Sound.play('error'); return; }
        p.watered = true; state.stamina -= 1; Sound.play('water');
        toast('💧 浇了水 · ' + c.name + ' 明天多长一天');
        UI5 && UI5.refresh(); return;
      }
      toast('🌱 ' + c.name + ' 还需 ' + Math.max(0, c.days - p.growth) + ' 天');
      return;
    }
    const key = s.selected || (this.crops(map)[0] || {}).key;
    const c = DATA.NEW_CROPS.find(x => x.key === key);
    if (!c || c.map !== map){ toast('这里只能种本地作物'); return; }
    if ((state.seeds[key] || 0) <= 0){ toast('🌰 ' + c.name + '种子用完了，先在本地买'); Sound.play('error'); return; }
    if (state.stamina < 2){ toast('😵 体力不够了'); Sound.play('error'); return; }
    state.seeds[key]--;
    p.crop = key; p.growth = 0; p.watered = true;
    p.fert = p.fert || 0;
    state.stamina -= 2;
    Hooks.fire('plant', { crop:key, map:map });
    Sound.play('plant');
    UI5 && UI5.refresh();
  },
  growStep(map){
    const s = this.ensure(map);
    s.plots.forEach(p => {
      if (!p.crop) return;
      const c = DATA.NEW_CROPS.find(x => x.key === p.crop);
      if (!c) { p.crop = null; return; }
      const inSeason = !c.seasons || !c.seasons.length || c.seasons.indexOf(seasonIdx()) >= 0;
      let step = 1;
      if (p.watered) step++;
      if (p.fert > 0){ step++; p.fert--; }
      if (inSeason) step++;
      p.growth = Math.min(c.days, p.growth + step);
      p.watered = false;
    });
  },
  harvest(map, i){
    const s = this.ensure(map), p = s.plots[i]; if (!p || !p.crop) return;
    const c = DATA.NEW_CROPS.find(x => x.key === p.crop); if (!c) { p.crop = null; return; }
    if (p.growth < c.days){ toast('还没熟'); return; }
    if (state.stamina < 2){ toast('😵 体力不够了'); Sound.play('error'); return; }
    state.stamina -= 2;
    const extra = Math.random() < 0.12 + World.skillLv('farming') * 0.02 + (MapSys.perk(map) ? 0.08 : 0) ? 1 : 0;
    const n = 1 + extra;
    World.add('crop_' + c.key, n);
    MapStats.add(map, 'harvest', 1);
    MapStats.addItem(map, 'crop_' + c.key, n);
    addExp(c.exp);
    p.crop = null; p.growth = 0; p.watered = false; p.fert = 0;
    // autoSell:true 表示「物品已经由本模块入库」，避免 world.js 的收获钩子再加一次
    Hooks.fire('harvest', { crop:c.key, gain:0, autoSell:true, extra:0, map:map });
    Sound.play('harvest');
    toast(c.emoji + ' ' + c.name + ' ×' + n + ' 入库');
    World.refresh();
  },
  waterAll(map){
    const s = this.ensure(map);
    const need = s.plots.filter(p => p.crop && !p.watered).length;
    if (!need){ toast('地里不用再浇了'); return; }
    const cost = Math.max(1, Math.ceil(need * 0.5));
    if (state.stamina < cost){ toast('😵 体力不够（要 ' + cost + '）'); Sound.play('error'); return; }
    state.stamina -= cost;
    s.plots.forEach(p => { if (p.crop) p.watered = true; });
    Sound.play('water');
    toast('💧 浇了 ' + need + ' 块地 · 体力 -' + cost);
    World.refresh();
  },
  harvestAll(map){
    const s = this.ensure(map);
    let n = 0;
    s.plots.forEach((p, i) => {
      if (!p.crop) return;
      const c = DATA.NEW_CROPS.find(x => x.key === p.crop);
      if (c && p.growth >= c.days && state.stamina >= 2){ this.harvest(map, i); n++; }
    });
    if (!n) toast('还没有能收的');
  },
  upgrade(map){
    const s = this.ensure(map);
    if (s.slots >= 18){ toast('这块地已经开到头了'); return; }
    const cost = { coins:1200 + s.slots * 80, items:{ wood:12, stone:8 } };
    if (state.coins < cost.coins || !World.has(cost.items)){
      toast('🧱 需要 ' + cost.coins + '🪙 + ' + World.costText(cost.items)); Sound.play('error'); return;
    }
    state.coins -= cost.coins; World.pay(cost.items);
    s.slots += 6;
    while (s.plots.length < s.slots) s.plots.push({ crop:null, growth:0, watered:false, fert:0 });
    Sound.play('forge');
    toast('🪚 ' + DATA.mapById(map).name + ' 的地扩到 ' + s.slots + ' 块');
    World.refresh();
  },
  applyCompost(map, rich){
    const s = this.ensure(map);
    const item = rich ? 'compost_rich' : 'compost';
    const n = s.plots.filter(p => p.crop).length;
    if (!n){ toast('地里还没有作物'); return; }
    if (World.inv(item) < 1){ toast('没有' + DATA.item(item).name); Sound.play('error'); return; }
    World.take(item, 1);
    s.plots.forEach(p => { if (p.crop) p.fert = Math.max(p.fert || 0, rich ? 6 : 4); });
    toast('🟫 给 ' + n + ' 块地施了肥');
    World.refresh();
  }
};

/* =========================================================
   五、Ranch —— 牧场
   ========================================================= */
const Ranch = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.ranch) w.ranch = { lv:0, animals:[], uid:1 };
    if (!Array.isArray(w.ranch.animals)) w.ranch.animals = [];
    if (typeof w.ranch.lv !== 'number') w.ranch.lv = 0;
    if (!w.ranch.uid) w.ranch.uid = 1;
    return w.ranch;
  },
  slots(){ const r = this.ensure(); return DATA.RANCH_SLOTS[Math.min(DATA.RANCH_SLOTS.length - 1, r.lv)]; },
  list(){ return this.ensure().animals; },
  find(uid){ return this.list().find(a => a.uid === uid); },
  buy(id){
    const d = DATA.RANCH_ANIMALS_BY_ID[id]; if (!d) return;
    const r = this.ensure();
    if (r.animals.length >= this.slots()){ toast('🐄 牲口棚满了，先扩建'); Sound.play('error'); return; }
    if (state.coins < d.cost){ toast('💰 需要 ' + d.cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= d.cost;
    const uid = r.uid++;
    const name = DATA.ANIMAL_NAMES[(uid - 1) % DATA.ANIMAL_NAMES.length] + (uid > 12 ? uid : '');
    r.animals.push({ uid:uid, id:id, name:name, bond:20, mood:65, readyDay:state.day + (d.days || 1), fedDay:state.day });
    Sound.play('coin');
    toast(d.emoji + ' ' + name + ' 住进了牧场');
    MapStats.add('prairie', 'ranch', 1);
    World.refresh(); Achievements.check();
  },
  feedAll(){
    const list = this.list();
    if (!list.length){ toast('牧场里还没有牲口'); return; }
    if (World.inv('hay') < list.length){
      toast('🌾 干草不够（要 ' + list.length + '，有 ' + World.inv('hay') + '）'); Sound.play('error'); return;
    }
    World.take('hay', list.length);
    list.forEach(a => { a.mood = Math.min(100, a.mood + 8); a.fedDay = state.day; });
    Sound.play('brew');
    toast('🌾 添了 ' + list.length + ' 份干草');
    World.refresh();
  },
  buyHay(n){
    n = n || 10;
    const cost = n * 14;
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost;
    World.add('hay', n);
    Sound.play('coin');
    toast('🌾 买了 ' + n + ' 捆干草 · -' + cost + '🪙');
    World.refresh();
  },
  collect(uid){
    const a = this.find(uid); if (!a) return;
    const d = DATA.RANCH_ANIMALS_BY_ID[a.id];
    if (!d.prod){ toast(d.name + ' 不产东西，但它让整个牧场都沾光'); return; }
    if (state.day < a.readyDay){ toast('还要等 ' + (a.readyDay - state.day) + ' 天'); return; }
    let qty = d.qty[0] + Math.floor(Math.random() * (d.qty[1] - d.qty[0] + 1));
    if (a.mood >= 75) qty += 1;
    qty += Math.floor(World.skillLv('ranching') * 0.3);
    if (this.list().some(x => x.id === 'horse') && Math.random() < 0.2) qty += 1;
    World.add(d.prod, qty);
    a.bond = Math.min(100, a.bond + 2);
    a.mood = Math.max(0, a.mood - 4);
    a.readyDay = state.day + Math.max(1, d.days);
    MapStats.add('prairie', 'ranch', 1);
    MapStats.addItem('prairie', d.prod, qty);
    World.skillExp('ranching', 1);
    Sound.play('coin');
    toast(d.emoji + ' ' + a.name + '：' + DATA.item(d.prod).emoji + DATA.item(d.prod).name + '×' + qty);
    Quests.check(); Achievements.check(); World.refresh();
  },
  pet(uid){
    const a = this.find(uid); if (!a) return;
    const key = todayStr();
    if (a.petDay === key){ toast(a.name + '：今天已经摸过了'); return; }
    a.petDay = key;
    a.bond = Math.min(100, a.bond + 3);
    a.mood = Math.min(100, a.mood + 6);
    Sound.play('click');
    toast('🤍 ' + a.name + '蹭了蹭你的手');
    World.refresh();
  },
  upgrade(){
    const r = this.ensure();
    if (r.lv >= DATA.RANCH_SLOTS.length - 1){ toast('牲口棚已经最大了'); return; }
    const cost = DATA.RANCH_UPGRADE[r.lv];
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost; r.lv++;
    Sound.play('forge');
    toast('🪚 牲口棚扩到 ' + this.slots() + ' 个位置');
    World.refresh();
  },
  onNewDay(){
    const list = this.list();
    if (!list.length) return;
    const hay = World.inv('hay');
    if (hay >= list.length) World.take('hay', list.length);
    let hungry = 0;
    list.forEach(a => {
      const fed = hay >= list.length;
      if (fed){
        a.mood = Math.min(100, a.mood + 2);
        a.bond = Math.min(100, a.bond + 0.4);
      } else {
        a.mood = Math.max(0, a.mood - 9);
        a.readyDay += 1;
        hungry++;
      }
      if (a.mood < 25 && a.readyDay < state.day + 2) a.readyDay = state.day + 2;
    });
    if (hungry) toast('🐄 ' + hungry + ' 头牲口没吃上干草，产出现在推迟了');
  }
};

/* =========================================================
   六、Forestry —— 林场
   ========================================================= */
const Forestry = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.forestry) w.forestry = { lv:0, plots:[] };
    if (!Array.isArray(w.forestry.plots)) w.forestry.plots = [];
    if (typeof w.forestry.lv !== 'number') w.forestry.lv = 0;
    const slots = DATA.FOREST_SLOTS[Math.min(DATA.FOREST_SLOTS.length - 1, w.forestry.lv)];
    while (w.forestry.plots.length < slots) w.forestry.plots.push(null);
    w.forestry.plots.length = slots;
    return w.forestry;
  },
  slots(){ return this.ensure().plots.length; },
  list(){ return this.ensure().plots; },
  plant(i, type){
    const t = DATA.TREES_BY_ID[type]; if (!t) return;
    const f = this.ensure();
    if (i < 0 || i >= f.plots.length) return;
    if (f.plots[i]){ toast('这个位置已经有树了'); return; }
    if (state.coins < t.cost){ toast('💰 树苗要 ' + t.cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= t.cost;
    f.plots[i] = { type:type, day:state.day };
    Sound.play('plant');
    toast(t.emoji + ' 种下一棵' + t.name);
    World.refresh();
  },
  ready(p){
    if (!p) return false;
    const t = DATA.TREES_BY_ID[p.type];
    return t && (state.day - p.day) >= t.days;
  },
  harvest(i){
    const f = this.ensure(), p = f.plots[i]; if (!p) return;
    const t = DATA.TREES_BY_ID[p.type]; if (!t) { f.plots[i] = null; return; }
    if (!this.ready(p)){ toast('还要等 ' + (t.days - (state.day - p.day)) + ' 天'); return; }
    if (state.stamina < 3){ toast('😵 体力不够'); Sound.play('error'); return; }
    state.stamina -= 3;
    let wood = t.wood[0] + Math.floor(Math.random() * (t.wood[1] - t.wood[0] + 1));
    if (MapSys.perk('forest')) wood += 1;
    if (Math.random() < 0.1 + World.skillLv('forestry') * 0.05) wood += 2;
    World.add('wood', wood);
    let ex = 1 + Math.floor(Math.random() * (t.extraN[1] - t.extraN[0] + 1));
    ex += Math.floor(World.skillLv('forestry') * 0.2);
    World.add(t.extra, ex);
    MapStats.add('forest', 'wood', wood);
    MapStats.addItem('forest', 'wood', wood);
    addExp(24 + t.days * 4);
    World.skillExp('forestry', 1);
    f.plots[i] = null;
    Sound.play('harvest');
    toast('🪓 ' + t.name + '：木材×' + wood + ' · ' + DATA.item(t.extra).name + '×' + ex);
    Quests.check(); Achievements.check(); World.refresh();
  },
  harvestAll(){
    const f = this.ensure();
    let n = 0;
    f.plots.forEach((p, i) => { if (this.ready(p)){ this.harvest(i); n++; } });
    if (!n) toast('还没有能砍的树');
  },
  upgrade(){
    const f = this.ensure();
    if (f.lv >= DATA.FOREST_SLOTS.length - 1){ toast('林地已经开满了'); return; }
    const cost = DATA.FOREST_UPGRADE[f.lv];
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost; f.lv++;
    Sound.play('forge');
    toast('🌲 林地扩到 ' + this.slots() + ' 个位置');
    World.refresh();
  }
};

/* =========================================================
   七、Aviary —— 禽舍（可养殖，也可当宠物跟随）
   ========================================================= */
const Aviary = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.aviary) w.aviary = { lv:0, birds:[], uid:1, follower:null };
    if (!Array.isArray(w.aviary.birds)) w.aviary.birds = [];
    if (typeof w.aviary.lv !== 'number') w.aviary.lv = 0;
    if (!w.aviary.uid) w.aviary.uid = 1;
    if (w.aviary.follower === undefined) w.aviary.follower = null;
    return w.aviary;
  },
  slots(){ const a = this.ensure(); return DATA.AVIARY_SLOTS[Math.min(DATA.AVIARY_SLOTS.length - 1, a.lv)]; },
  list(){ return this.ensure().birds; },
  find(uid){ return this.list().find(b => b.uid === uid); },
  follower(){ const a = this.ensure(); return a.follower ? this.find(a.follower) : null; },
  buy(id){
    const d = DATA.BIRDS_BY_ID[id]; if (!d) return;
    const a = this.ensure();
    if (a.birds.length >= this.slots()){ toast('🐦 禽舍满了，先扩建'); Sound.play('error'); return; }
    if (state.coins < d.cost){ toast('💰 需要 ' + d.cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= d.cost;
    const uid = a.uid++;
    const name = DATA.BIRD_NAMES[(uid - 1) % DATA.BIRD_NAMES.length] + (uid > 8 ? uid : '');
    a.birds.push({ uid:uid, id:id, name:name, bond:15, mood:65, readyDay:state.day + (d.days || 1), fedDay:state.day });
    Sound.play('coin');
    toast(d.emoji + ' ' + name + ' 飞进了禽舍');
    World.refresh(); Achievements.check();
  },
  feedAll(){
    const list = this.list();
    if (!list.length){ toast('禽舍里还没有鸟'); return; }
    if (World.inv('bird_feed') < list.length){
      toast('🥣 谷粒饲料不够（要 ' + list.length + '，有 ' + World.inv('bird_feed') + '）'); Sound.play('error'); return;
    }
    World.take('bird_feed', list.length);
    list.forEach(b => { b.mood = Math.min(100, b.mood + 10); b.fedDay = state.day; });
    Sound.play('brew');
    toast('🥣 喂了 ' + list.length + ' 只鸟');
    World.refresh();
  },
  buyFeed(n){
    n = n || 10;
    const cost = n * 18;
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost;
    World.add('bird_feed', n);
    Sound.play('coin');
    toast('🥣 买了 ' + n + ' 份谷粒饲料 · -' + cost + '🪙');
    World.refresh();
  },
  collect(uid){
    const b = this.find(uid); if (!b) return;
    const d = DATA.BIRDS_BY_ID[b.id];
    if (state.day < b.readyDay){ toast('还要等 ' + (b.readyDay - state.day) + ' 天'); return; }
    let qty = d.qty[0] + Math.floor(Math.random() * (d.qty[1] - d.qty[0] + 1));
    if (b.mood >= 80) qty += 1;
    World.add(d.prod, qty);
    b.bond = Math.min(100, b.bond + 2);
    b.mood = Math.max(0, b.mood - 3);
    b.readyDay = state.day + Math.max(1, d.days);
    if (d.id === 'pigeon'){
      const gifts = ['flower_spring','bait_basic','crop_parsnip','quartz','crop_tea','prod_egg'];
      const g = gifts[Math.floor(Math.random() * gifts.length)];
      World.add(g, 1);
      toast('✉️ 鸽信里夹着 ' + DATA.item(g).emoji + DATA.item(g).name);
    }
    World.skillExp('ranching', 1);
    MapStats.add('prairie', 'bird', 1);
    Sound.play('coin');
    toast(d.emoji + ' ' + b.name + '：' + DATA.item(d.prod).emoji + DATA.item(d.prod).name + '×' + qty);
    Quests.check(); Achievements.check(); World.refresh();
  },
  pet(uid){
    const b = this.find(uid); if (!b) return;
    const key = todayStr();
    if (b.petDay === key){ toast(b.name + '：今天已经陪过了'); return; }
    b.petDay = key;
    b.bond = Math.min(100, b.bond + 4);
    b.mood = Math.min(100, b.mood + 8);
    Sound.play('click');
    toast('🪶 ' + b.name + '跳到你的手指上站了一会儿');
    World.refresh();
  },
  setFollow(uid){
    const a = this.ensure();
    if (a.follower === uid){ a.follower = null; toast('🪶 让它回禽舍了'); }
    else { a.follower = uid; const b = this.find(uid); if (b) toast('🪶 ' + b.name + '会跟着你去农场'); }
    Sound.play('click');
    World.refresh();
  },
  perk(kind){
    const b = this.follower(); if (!b) return 0;
    const d = DATA.BIRDS_BY_ID[b.id]; if (!d) return 0;
    const scale = 0.5 + b.bond / 200;
    switch (kind){
      case 'fishWidth': return d.id === 'kingfisher' ? Math.round(6 * scale) : 0;
      case 'rare':      return d.id === 'owl' ? 0.05 * scale : 0;
      case 'sale':      return d.id === 'swan' ? 0.02 * scale : 0;
      case 'comfort':   return d.id === 'peacock' ? 2 : 0;
      default: return 0;
    }
  },
  saleMul(){ return 1 + this.perk('sale'); },
  upgrade(){
    const a = this.ensure();
    if (a.lv >= DATA.AVIARY_SLOTS.length - 1){ toast('禽舍已经最大了'); return; }
    const cost = DATA.AVIARY_UPGRADE[a.lv];
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost; a.lv++;
    Sound.play('forge');
    toast('🪚 禽舍扩到 ' + this.slots() + ' 个位置');
    World.refresh();
  },
  onNewDay(){
    const list = this.list();
    if (!list.length) return;
    const feed = World.inv('bird_feed');
    if (feed >= list.length) World.take('bird_feed', list.length);
    list.forEach(b => {
      if (feed >= list.length){
        b.mood = Math.min(100, b.mood + 2);
        b.bond = Math.min(100, b.bond + 0.3);
      } else {
        b.mood = Math.max(0, b.mood - 7);
        b.readyDay += 1;
      }
    });
    const fol = this.follower();
    if (fol && fol.id === 'pigeon' && fol.bond >= 40 && Math.random() < 0.6){
      World.add('prod_pigeon', 1);
    }
  }
};

/* =========================================================
   八、Pond —— 鱼塘
   ========================================================= */
const Pond = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.ponds) w.ponds = [];
    while (w.ponds.length < 3) w.ponds.push({ fish:null, n:0, size:0, lv:0, nextBreed:0, feed:0, lastHarvest:0 });
    w.ponds.forEach(p => {
      if (typeof p.n !== 'number') p.n = 0;
      if (typeof p.size !== 'number') p.size = 0;
      if (typeof p.lv !== 'number') p.lv = 0;
      if (typeof p.feed !== 'number') p.feed = 0;
      if (typeof p.nextBreed !== 'number') p.nextBreed = 0;
    });
    return w.ponds;
  },
  list(){ return this.ensure(); },
  cap(i){ const p = this.list()[i]; return DATA.POND_CAP[Math.min(DATA.POND_CAP.length - 1, p ? p.lv : 0)]; },
  stock(i, fishId){
    const p = this.list()[i]; if (!p) return;
    const f = DATA.fishById(fishId); if (!f){ toast('这里不能养这种鱼'); return; }
    if (p.fish){ toast('这口塘里已经有鱼了'); return; }
    if (World.inv(fishId) < 2){ toast('至少要 2 条' + f.name + '才能投塘'); Sound.play('error'); return; }
    World.take(fishId, 2);
    p.fish = fishId;
    p.n = 2;
    p.size = Math.round(f.size[0] * 1.05);
    p.nextBreed = state.day + 3;
    p.feed = 0;
    Sound.play('water');
    toast('🐟 ' + f.name + ' 投塘了 · 3 天后开始繁殖');
    MapStats.add('valley', 'pond', 1);
    World.refresh(); Achievements.check();
  },
  feed(i){
    const p = this.list()[i]; if (!p || !p.fish){ toast('塘里还没有鱼'); return; }
    const baits = ['bait_basic','bait_dough','bait_corn','bait_fruit','bait_meat'];
    const have = baits.find(b => World.inv(b) > 0);
    if (!have){ toast('没有鱼饵可以喂'); Sound.play('error'); return; }
    World.take(have, 1);
    p.feed = Math.max(p.feed, 3);
    p.size = Math.min(DATA.fishById(p.fish).size[1], p.size + 1);
    Sound.play('water');
    toast('🐟 撒了一把' + DATA.item(have).name + '，鱼抢得很凶');
    World.refresh();
  },
  harvest(i){
    const p = this.list()[i]; if (!p || !p.fish){ toast('塘里还没有鱼'); return; }
    const f = DATA.fishById(p.fish);
    if (p.n <= 2){ toast('塘里只剩两条种鱼了，再养几天'); return; }
    if (state.stamina < 3){ toast('😵 体力不够'); Sound.play('error'); return; }
    state.stamina -= 3;
    World.add(p.fish, 1);
    p.n--;
    const size = Math.max(f.size[0], Math.min(f.size[1], p.size + Math.floor(Math.random() * 3) - 1));
    const rec = FishSize.record(f, size, 'pond');
    if (Math.random() < 0.06 + World.skillLv('aquaculture') * 0.01) World.add('pond_pearl', 1);
    if (Math.random() < 0.3) World.add('fish_fry', 1);
    MapStats.add('valley', 'pond', 1);
    MapStats.addItem('valley', p.fish, 1);
    World.skillExp('aquaculture', 1);
    Sound.play('rare');
    toast('🐟 起塘：' + f.name + ' ' + size + 'cm · ' + rec.cls.name + (rec.isRecord ? ' · 新纪录！' : ''));
    World.refresh();
  },
  upgrade(i){
    const p = this.list()[i]; if (!p) return;
    if (p.lv >= DATA.POND_UPGRADE.length){ toast('这口塘已经挖到最深了'); return; }
    const cost = DATA.POND_UPGRADE[p.lv];
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost; p.lv++;
    Sound.play('forge');
    toast('🪏 鱼塘容量扩到 ' + this.cap(i) + ' 条');
    World.refresh();
  },
  onNewDay(){
    this.list().forEach((p, i) => {
      if (!p.fish) return;
      const f = DATA.fishById(p.fish); if (!f) { p.fish = null; return; }
      if (p.feed > 0) p.feed--;
      const grow = 1 + (p.feed > 0 ? 1 : 0) + Math.floor(World.skillLv('aquaculture') * 0.3);
      p.size = Math.min(f.size[1], p.size + grow);
      if (state.day >= p.nextBreed && p.n < this.cap(i)){
        const rate = 0.45 + World.skillLv('aquaculture') * 0.03 + (MapSys.perk('valley') ? 0.1 : 0);
        if (Math.random() < rate) p.n++;
        p.nextBreed = state.day + 3;
      }
    });
  }
};

/* =========================================================
   九、FishSize —— 鱼类尺寸与纪录
   ========================================================= */
const FishSize = {
  classes:[
    { id:'tiny',  name:'幼鱼', min:0,    color:'#9aa8a0' },
    { id:'small', name:'小',   min:0.25, color:'#7fa86a' },
    { id:'mid',   name:'中',   min:0.45, color:'#5b8fc9' },
    { id:'big',   name:'大',   min:0.65, color:'#c98a3a' },
    { id:'huge',  name:'巨',   min:0.82, color:'#b4573c' },
    { id:'king',  name:'王',   min:0.96, color:'#8d5bb8' }
  ],
  classOf(f, size){
    const max = (f && f.size && f.size[1]) || 1;
    const ratio = Math.max(0, Math.min(1, size / max));
    let out = this.classes[0];
    for (let i = 0; i < this.classes.length; i++){ if (ratio >= this.classes[i].min) out = this.classes[i]; }
    return out;
  },
  rec(id){ return (state.world.fish || {})[id] || null; },
  record(f, size, quality, alreadyCounted){
    if (!f) return { isRecord:false, cls:this.classes[0], bonus:0 };
    const rec = state.world.fish[f.id] || { count:0, maxSize:0, quality:'normal' };
    const prev = rec.best && rec.best.size ? rec.best.size : (rec.maxSize || 0);
    const isRecord = size > prev;
    if (!alreadyCounted) rec.count = (rec.count || 0) + 1;
    rec.maxSize = Math.max(rec.maxSize || 0, size);
    rec.totalSize = Math.round((rec.totalSize || 0) + size);
    let bonus = 0;
    if (quality && quality !== 'normal' && rec.quality === 'normal') rec.quality = quality;
    if (isRecord){
      rec.best = { size:size, quality:quality || 'normal', day:state.day };
      state.world.fish[f.id] = rec;
      if (prev > 0){
        bonus = Math.max(20, Math.round(f.sell * 0.15));
        state.coins += bonus;
        toast('📏 ' + f.name + ' 新纪录 ' + size + 'cm（原 ' + prev + 'cm）· +' + bonus + '🪙');
        Sound.play('rare');
      }
    } else {
      state.world.fish[f.id] = rec;
    }
    return { isRecord:isRecord, prev:prev, cls:this.classOf(f, size), bonus:bonus };
  },
  priceMul(id){
    const f = DATA.fishById(id); if (!f) return 1;
    const rec = this.rec(id); if (!rec) return 1;
    const size = rec.best ? rec.best.size : (rec.maxSize || 0);
    if (!size) return 1;
    const ratio = Math.max(0, Math.min(1, size / (f.size[1] || 1)));
    return 1 + ratio * 0.35;
  },
  bestOf(id){ const r = this.rec(id); return r && r.best ? r.best : null; },
  caught(){ return Object.keys(state.world.fish || {}).length; },
  biggest(){
    let best = null;
    DATA.FISH.forEach(f => {
      const r = this.rec(f.id);
      if (!r) return;
      const s = r.best ? r.best.size : r.maxSize;
      if (!best || s > best.size) best = { fish:f, size:s, rec:r };
    });
    return best;
  }
};

/* =========================================================
   十、Craft6 —— 加工坊 / 饵料 / 堆肥
   ========================================================= */
const Craft6 = {
  w(){ return state.world; },
  list(){ return DATA.CRAFT6; },
  recipe(id){ return DATA.CRAFT6.find(r => r.id === id); },
  tagMap(tag){
    return ({ '牧场':'prairie', '林场':'forest', '河谷':'valley', '草原':'prairie',
      '海岛':'island', '雪地':'snow', '沙地':'desert' })[tag] || null;
  },
  craft(id){
    const r = this.recipe(id); if (!r) return;
    if (!World.has(r.input)){ toast('🧺 材料不够：' + World.costText(r.input)); Sound.play('error'); return; }
    World.pay(r.input);
    const extra = Math.random() < 0.05 + World.skillLv('processing') * 0.04 ? 1 : 0;
    World.add(r.out, r.qty + extra);
    const w = this.w();
    w.stats.craft = (w.stats.craft || 0) + 1;
    w.stats.craft6 = (w.stats.craft6 || 0) + 1;
    const m = this.tagMap(r.tag);
    if (m){ MapStats.add(m, 'craft', 1); MapStats.addItem(m, r.out, r.qty + extra); }
    World.skillExp('processing', 1);
    addExp(r.exp || 6);
    Sound.play('brew');
    toast('⚗️ 做好了 ' + DATA.item(r.out).name + '×' + (r.qty + extra) + (extra ? '（手感不错）' : ''));
    Quests.check(); Achievements.check(); World.refresh();
  },
  applyCompost(rich, where){
    const item = rich ? 'compost_rich' : 'compost';
    if (World.inv(item) < 1){ toast('没有' + DATA.item(item).name); Sound.play('error'); return; }
    if (where === 'map'){
      const m = state.world.scene;
      if (!MapSys.isMap(m)){ toast('要在地图田里才能施肥'); return; }
      MapFarm.applyCompost(m, rich);
      return;
    }
    const n = state.plots.filter(p => p.crop).length;
    if (!n){ toast('农场的地里还没有作物'); return; }
    World.take(item, 1);
    state.plots.forEach(p => { if (p.crop) p.fert = Math.max(p.fert || 0, rich ? 6 : 4); });
    toast('🟫 给农场 ' + n + ' 块地施了肥，接下来几天长得更快');
    World.refresh();
  }
};

/* =========================================================
   十一、MapQuests —— 每张地图三章
   ========================================================= */
const MapQuests = {
  w(){ return state.world; },
  idx(map){
    const w = this.w();
    if (!w.mapQuests) w.mapQuests = {};
    return w.mapQuests[map] || 0;
  },
  list(map){ return DATA.MAP_QUESTS[map] || []; },
  current(map){
    const arr = this.list(map);
    return arr[this.idx(map)] || null;
  },
  value(map, goal){
    if (!goal) return 0;
    if (goal.type === 'npc') return World.npc(goal.id).hearts || 0;
    if (goal.type === 'pond') return (this.w().ponds || []).filter(p => p.fish).length;
    if (goal.type === 'bird') return (this.w().aviary.birds || []).length;
    if (goal.type === 'ranch') return MapStats.get(map, 'ranch');
    return MapStats.get(map, goal.type);
  },
  progress(map, goal){
    if (!goal) return { cur:0, need:0, done:true };
    const cur = this.value(map, goal), need = goal.n || 1;
    let ok = cur >= need;
    let extra = null;
    if (goal.extra){
      const ecur = this.value(map, goal.extra), eneed = goal.extra.n || 1;
      extra = { cur:ecur, need:eneed, ok:ecur >= eneed };
      ok = ok && extra.ok;
    }
    return { cur:Math.min(cur, need), need:need, done:ok, extra:extra };
  },
  claim(map){
    const q = this.current(map); if (!q) return;
    const p = this.progress(map, q.goal);
    if (!p.done){ toast('这一章还没完成'); Sound.play('error'); return; }
    const w = this.w();
    if (!w.mapQuests) w.mapQuests = {};
    w.mapQuests[map] = (w.mapQuests[map] || 0) + 1;
    World.applyReward(q.reward);
    w.mapRep[map] = (w.mapRep[map] || 0) + 6;
    if (w.mapQuests[map] >= this.list(map).length){
      w.mapDone[map] = true;
      if (map === 'snow' && !w.snowPerkApplied){
        w.snowPerkApplied = true;
        w.bonusMaxStamina = (w.bonusMaxStamina || 0) + 5;
        World.ensureMaxStamina();
      }
      toast('🗺️ ' + DATA.mapById(map).name + ' 的三章都走完了 · ' + DATA.mapById(map).perk.name + ' 生效');
      Sound.play('level');
    }
    if (w.story && w.story.diary) w.story.diary.unshift({ at:Date.now(), text:'完成 ' + DATA.mapById(map).name + ' · ' + q.title });
    if (UI5) UI5.openQuestStory(map, q);
    Achievements.check(); World.refresh();
  }
};

/* =========================================================
   十二、Talk —— 深聊
   ---------------------------------------------------------
   每天三个话题：日常 / 心事 / 打听。
   会看天气、季节、时段、伴侣、上次聊过什么、你叫什么名字。
   ========================================================= */
const Talk = {
  w(){ return state.world; },
  state(id){
    const w = this.w();
    if (!w.talk) w.talk = {};
    if (!w.mapVisits) w.mapVisits = {};
    if (!w.talk[id]) w.talk[id] = { lastDay:'', topics:{}, memory:[], count:0, lastSay:'', lastTopic:'' };
    return w.talk[id];
  },
  def(id){ return DATA.npcById(id); },
  hearts(id){
    if (Romance.isCandidate(id)) return Romance.rec(id).hearts;
    return World.npc(id).hearts || 0;
  },
  maxHearts(id){ return Romance.isCandidate(id) ? Romance.maxHearts(id) : 5; },
  weatherLine(){
    const map = { sun:'日头正好', cloud:'云压得低', overcast:'天色发闷', rain:'雨还没停', storm:'雷声在远处',
      snow:'雪落得很慢', fog:'雾没散', wind:'风一直没停', frost:'地上结了霜', hail:'刚下过冰粒', rainbow:'天边挂着虹' };
    return map[state.weather] || '天气还行';
  },
  timeLine(){
    const h = Math.floor(state.clockMin / 60);
    if (h < 8) return '这么早';
    if (h < 11) return '上午';
    if (h < 14) return '晌午';
    if (h < 18) return '下午';
    if (h < 21) return '天都黑了';
    return '这么晚还没睡';
  },
  seasonLine(){ return ['开春','入夏','秋凉','下雪'][seasonIdx()] || '这几天'; },
  ctx(id){
    const def = this.def(id);
    const s = this.state(id);
    const bits = [];
    if (s.lastSay) bits.push('上次你说「' + s.lastSay.slice(0, 16) + '」');
    const nrec = this.w().npc && this.w().npc[id];
    if (nrec && nrec.lastGiftName) bits.push('上次你送的' + nrec.lastGiftName + '，我还留着');
    if (PlayerName.hasPartner()) bits.push('听说你和' + PlayerName.partnerName() + '在一起了');
    if (def && def.map){ const m = DATA.mapById(def.map); if (m) bits.push('在' + m.name + '住得惯吗'); }
    return bits;
  },
  topics(id){
    const s = this.state(id);
    const h = this.hearts(id);
    return [
      { id:'daily',  name:'聊家常', emoji:'🍵', ok:true, tip:'每天一次，稳定涨好感' },
      { id:'heart',  name:'说心事', emoji:'💗', ok:h >= 2, tip:h >= 2 ? '更深入，也更容易说错话' : '好感 2♥ 后解锁' },
      { id:'gossip', name:'打听打听', emoji:'👂', ok:true, tip:'会提到别人，偶尔有额外收获' }
    ];
  },
  used(id, topic){
    const s = this.state(id);
    return s.topics[topic] === todayStr();
  },
  line(id, topic){
    const def = this.def(id);
    if (!def) return '';
    if (def.talk && def.talk[topic] && def.talk[topic].length){
      const arr = def.talk[topic];
      return PlayerName.fill(arr[Math.floor(Math.random() * arr.length)]);
    }
    // 老居民：用 hello + 上下文拼，避免每次一模一样
    if (topic === 'gossip'){
      const others = DATA.NPCS.filter(n => n.id !== id);
      const o = others[Math.floor(Math.random() * others.length)];
      return PlayerName.fill(o ? (o.name + '最近怎么样？我好久没见着' + o.name + '了。') : '最近镇上没什么新鲜事。');
    }
    if (topic === 'heart'){
      const pool = [
        '有些话平时不说，今天倒想说说。',
        '你来这段时间，镇上变了不少。',
        '我年轻时候也想过离开山谷，后来没走成。',
        '{name}，你觉得人这一辈子，什么最要紧？'
      ];
      return PlayerName.fill(pool[Math.floor(Math.random() * pool.length)]);
    }
    const base = (def.hello && def.hello.length) ? def.hello[Math.floor(Math.random() * def.hello.length)] : '今天过得怎么样？';
    return PlayerName.fill(base) + '　' + this.weatherLine() + '，' + this.seasonLine() + '的事要抓紧。';
  },
  gain(id, n){
    if (!n) return;
    if (Romance.isCandidate(id)) Romance.addHearts(id, n);
    else {
      const rec = World.npc(id);
      const before = rec.hearts || 0;
      rec.hearts = Math.min(5, before + n);
      if (rec.hearts > before){
        state.coins += 40 * (rec.hearts - before);
        Sound.play('coin');
      }
    }
  },
  say(id, topic){
    const def = this.def(id); if (!def) return null;
    const s = this.state(id);
    const t = this.topics(id).find(x => x.id === topic);
    if (!t || !t.ok){ toast('还不到说这个的时候'); Sound.play('error'); return null; }
    if (this.used(id, topic)){ toast(def.name + '：这个今天聊过了'); return null; }
    s.topics[topic] = todayStr();
    s.lastTopic = topic;
    s.count = (s.count || 0) + 1;
    this.w().talkCount = (this.w().talkCount || 0) + 1;
    const line = this.line(id, topic);
    s.lastSay = line;
    const lines = [];
    lines.push(this.timeLine() + '，' + (def.name) + '看见你，' + (topic === 'heart' ? '把手里的活停了。' : '点了点头。'));
    lines.push(line);
    const ctx = this.ctx(id);
    if (ctx.length && Math.random() < 0.55) lines.push('「' + ctx[Math.floor(Math.random() * ctx.length)] + '。」');
    let gained = 0;
    if (topic === 'daily') gained = 1;
    else if (topic === 'heart') gained = this.hearts(id) >= 4 ? 2 : 1;
    else if (topic === 'gossip') gained = Math.random() < 0.5 ? 1 : 0;
    if (gained){ this.gain(id, gained); }
    let ask = null;
    if (topic === 'heart' && def.talk && def.talk.ask) ask = def.talk.ask;
    else if (topic === 'heart' && !ask){
      const pool = [
        { q:'那你呢？', opts:[ { t:'我也这么想', d:1, reply:'对方笑了一下，没再追问。' }, { t:'我没想过', d:0, reply:'「那就慢慢想。」' } ] }
      ];
      ask = pool[0];
    }
    World.checkGrowth(); Achievements.check(); World.refresh();
    return { def:def, topic:topic, lines:lines, gained:gained, ask:ask };
  },
  answer(id, oi){
    const def = this.def(id); if (!def) return null;
    const s = this.state(id);
    const ask = (def.talk && def.talk.ask) || { opts:[
      { t:'我也这么想', d:1, reply:'对方笑了一下。' }, { t:'我没想过', d:0, reply:'「那就慢慢想。」' }
    ] };
    const o = ask.opts[oi]; if (!o) return null;
    if (o.d) this.gain(id, o.d);
    s.memory.unshift({ day:state.day, q:ask.q, a:o.t });
    if (s.memory.length > 6) s.memory.length = 6;
    World.refresh();
    return o;
  }
};

/* =========================================================
   十三、RandomEvent —— 随机事件
   ========================================================= */
const RandomEvent = {
  w(){ return state.world; },
  def(id){ return DATA.RANDOM_EVENTS.find(e => e.id === id); },
  eligible(e){
    const c = e.cond || {};
    if (c.map && this.w().scene !== c.map) return false;
    if (c.map && !MapSys.isMap(c.map)) return false;
    if (c.weather && state.weather !== c.weather) return false;
    if (c.time === 'night' && !(state.clockMin >= 18 * 60 || state.clockMin < 6 * 60)) return false;
    if (c.partner === true && !PlayerName.hasPartner()) return false;
    if (c.partner === false && PlayerName.hasPartner()) return false;
    if (c.minDay && state.day < c.minDay) return false;
    return true;
  },
  maybe(chance){
    const w = this.w();
    if (w.pendingEvent) return false;
    const p = chance === undefined ? 0.3 : chance;
    if (Math.random() > p) return false;
    return this.roll();
  },
  roll(force){
    const w = this.w();
    if (w.pendingEvent && !force) return false;
    const pool = DATA.RANDOM_EVENTS.filter(e => this.eligible(e));
    if (!pool.length) return false;
    let total = 0;
    pool.forEach(e => total += (e.w || 8));
    let r = Math.random() * total;
    let pick = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++){ r -= (pool[i].w || 8); if (r <= 0){ pick = pool[i]; break; } }
    w.pendingEvent = { id:pick.id, day:state.day };
    if (typeof save === 'function') save();
    if (UI5) UI5.showPendingEvent();
    return true;
  },
  apply(e, c){
    const w = this.w();
    let msgs = [];
    if (c.coins){
      state.coins += c.coins;
      if (c.coins > 0) msgs.push('+' + c.coins + '🪙'); else msgs.push(c.coins + '🪙');
    }
    if (c.exp) addExp(c.exp);
    if (c.stamina){
      state.stamina = Math.max(0, Math.min(state.maxStamina, state.stamina + c.stamina));
      msgs.push('体力 ' + (c.stamina > 0 ? '+' : '') + c.stamina);
    }
    if (c.items) Object.keys(c.items).forEach(id => {
      const n = c.items[id];
      if (n > 0) World.add(id, n); else World.take(id, -n);
    });
    if (c.hearts) Object.keys(c.hearts).forEach(id => {
      if (Romance.isCandidate(id)) Romance.addHearts(id, c.hearts[id]);
      else { const rec = World.npc(id); rec.hearts = Math.min(5, (rec.hearts || 0) + c.hearts[id]); }
    });
    if (c.partnerBond && w.partner){
      const r = Romance.rec(w.partner);
      r.bond = Math.min(100, (r.bond || 0) + c.partnerBond);
      Romance.checkBondScenes();
      msgs.push('亲密度 +' + c.partnerBond);
    }
    if (c.rep) Object.keys(c.rep).forEach(id => { w.mapRep[id] = (w.mapRep[id] || 0) + c.rep[id]; });
    if (c.buff){
      const days = c.buff.days || 2;
      let kind = 'sale';
      if (c.buff.rare) kind = 'fish';
      else if (c.buff.luck) kind = 'luck';
      else if (c.buff.mine) kind = 'mine';
      const val = c.buff.sale || c.buff.rare || c.buff.luck || c.buff.mine || 0.05;
      w.buffs.push({ kind:kind, val:val, until:Date.now() + days * 86400000, name:c.buff.name });
      msgs.push('获得「' + c.buff.name + '」' + days + '天');
    }
    if (c.randomItem){
      const rare = c.randomItem === 'rare';
      const pool = ITEM_LIST.filter(i => i.sell > 0 && i.rarity >= (rare ? 3 : 1) && i.rarity <= (rare ? 4 : 2));
      const it = pool[Math.floor(Math.random() * pool.length)];
      if (it){ World.add(it.id, 1); msgs.push('获得 ' + it.emoji + it.name); }
    }
    if (!w.eventLog) w.eventLog = [];
    if (c.log) w.eventLog.unshift({ day:state.day, id:e.id, text:PlayerName.fill(c.log) });
    if (w.eventLog.length > 30) w.eventLog.length = 30;
    w.pendingEvent = null;
    World.refresh();
    return msgs;
  },
  choose(id, idx){
    const e = this.def(id); if (!e) return null;
    const c = e.choices[idx]; if (!c) return null;
    const msgs = this.apply(e, c);
    return { def:e, choice:c, msgs:msgs, text:PlayerName.fill(c.log || '') };
  }
};

/* =========================================================
   十四、TravelDate —— 和伴侣去地图
   ========================================================= */
const TravelDate = {
  w(){ return state.world; },
  gone(mapId){ const w = this.w(); if (!w.mapDates) w.mapDates = {}; return w.mapDates[mapId] === todayStr(); },
  visitCount(mapId){ this.ensure(); return this.w().mapDateCount[mapId] || 0; },
  ensure(){
    const w = this.w();
    if (!w.mapDates) w.mapDates = {};
    if (!w.mapDateCount) w.mapDateCount = {};
  },
  go(mapId){
    const w = this.w();
    const def = DATA.mapById(mapId); if (!def) return null;
    if (!PlayerName.hasPartner()){ toast('还没有伴侣，先找个人一起走吧'); Sound.play('error'); return null; }
    this.ensure();
    if (this.gone(mapId)){ toast('今天已经和' + PlayerName.partnerName() + '来过这里了'); return null; }
    const p = DATA.MAP_DATES[mapId]; if (!p) return null;
    const cost = 80 + def.lv * 20;
    if (state.coins < cost){ toast('💰 路上要 ' + cost + ' 金币'); Sound.play('error'); return null; }
    if (state.stamina < 6){ toast('😵 体力不够'); Sound.play('error'); return null; }
    state.coins -= cost; state.stamina -= 6;
    w.mapDates[mapId] = todayStr();
    w.mapDateCount[mapId] = (w.mapDateCount[mapId] || 0) + 1;
    const r = Romance.rec(w.partner);
    r.bond = Math.min(100, (r.bond || 0) + 5);
    Romance.addHearts(w.partner, 2);
    Romance.checkBondScenes();
    World.add(p.item, 1);
    MapStats.add(mapId, 'local', 1);
    w.story.diary.unshift({ at:Date.now(), text:'和' + PlayerName.partnerName() + '去了' + def.name + ' · ' + p.title });
    if (w.mapDateCount[mapId] === 3){
      w.mapRep[mapId] = (w.mapRep[mapId] || 0) + 3;
      toast('💞 第 3 次和' + PlayerName.partnerName() + '来' + def.name + ' · 多了一段回忆');
    }
    World.refresh();
    const count = w.mapDateCount[mapId];
    return { def:def, date:p, lines:p.lines.map(x => PlayerName.fill(x)),
      third: count >= 3 ? PlayerName.fill(p.third || '') : '' };
  }
};

/* =========================================================
   十五、钩子与迁移
   ========================================================= */
(function install(){
  /* 存档迁移：补齐本轮所有字段，旧档不丢进度 */
  const migrate = World.migrateWorld.bind(World);
  World.migrateWorld = function(w, old){
    const out = migrate(w, old);
    const fill = (v, d) => (v && typeof v === 'object') ? v : d;
    out.playerName = out.playerName || '阿禾';
    out.mapVisits = fill(out.mapVisits, {});
    out.mapRep = fill(out.mapRep, {});
    out.mapDone = fill(out.mapDone, {});
    out.mapFarm = fill(out.mapFarm, {});
    out.mapStats = fill(out.mapStats, {});
    out.mapQuests = fill(out.mapQuests, {});
    out.mapDates = fill(out.mapDates, {});
    out.mapDateCount = fill(out.mapDateCount, {});
    out.localDay = fill(out.localDay, {});
    out.ranch = fill(out.ranch, { lv:0, animals:[], uid:1 });
    out.forestry = fill(out.forestry, { lv:0, plots:[] });
    out.aviary = fill(out.aviary, { lv:0, birds:[], uid:1, follower:null });
    out.ponds = Array.isArray(out.ponds) ? out.ponds : [];
    out.ledger = fill(out.ledger, { days:{}, cur:null });
    out.talk = fill(out.talk, {});
    out.eventLog = Array.isArray(out.eventLog) ? out.eventLog : [];
    out.talkCount = out.talkCount || 0;
    out.pendingEvent = out.pendingEvent || null;
    if (typeof out.stats === 'object'){
      if (typeof out.stats.craft6 !== 'number') out.stats.craft6 = 0;
      if (typeof out.stats.ranch !== 'number') out.stats.ranch = 0;
    }
    return out;
  };

  /* 等级门槛：地图场景用的是 lv:3 这类条件 */
  const reqMet = World.reqMet.bind(World);
  World.reqMet = function(req){
    if (req && String(req).indexOf('lv:') === 0) return state.level >= parseInt(String(req).slice(3), 10);
    return reqMet(req);
  };
  const reqText = World.reqText.bind(World);
  World.reqText = function(req){
    if (req && String(req).indexOf('lv:') === 0) return '玩家等级达到 Lv.' + String(req).slice(3);
    return reqText(req);
  };

  /* 价格：鱼按个人最大尺寸溢价；地图作物/加工品按当地声望加成 */
  const priceOf = World.priceOf.bind(World);
  World.priceOf = function(id){
    let p = priceOf(id);
    const it = DATA.item(id);
    if (it.kind === 'fish'){
      p = Math.round(p * FishSize.priceMul(id));
      if (MapSys.perk('valley')) p = Math.round(p * 1.08);
    }
    if (MapSys.perk('island') && ['p_rum','p_coconut_oil','p_seagrape_jam','p_sea_salt'].indexOf(id) >= 0){
      p = Math.round(p * 1.15);
    }
    if (it.collect === 'crop' && it.id.indexOf('crop_') === 0){
      const crop = DATA.NEW_CROPS.find(c => 'crop_' + c.key === id);
      if (crop && crop.map === 'island' && MapSys.perk('island')) p = Math.round(p * 1.15);
      if (crop && crop.map === 'desert' && MapSys.perk('desert')) p = Math.round(p * 1.12);
    }
    if (id === 'p_ice_wine' && MapSys.perk('snow')) p = Math.round(p * 1.2);
    if ((id === 'p_spice' || id === 'p_date_syrup') && MapSys.perk('desert')) p = Math.round(p * 1.2);
    if (id === 'p_furniture' && MapSys.perk('forest')) p = Math.round(p * 1.1);
    p = Math.round(p * Aviary.saleMul());
    return Math.max(1, p);
  };

  /* 翠鸟：把鸟的加成并进钓竿参数（不改原对象） */
  const rod = Fishing.rod.bind(Fishing);
  Fishing.rod = function(){
    const r = rod();
    const w = Aviary.perk('fishWidth'), rare = Aviary.perk('rare');
    if (!w && !rare) return r;
    return Object.assign({}, r, { w:r.w + w, rare:r.rare + rare });
  };

  /* 钓鱼：尺寸受鱼饵影响；记录最大尺寸；写地图统计 */
  const strike = Fishing.strike.bind(Fishing);
  Fishing.strike = function(cfg, pos){
    const f = cfg.fish;
    const res = strike(cfg, pos);
    if (res && res.ok && f){
      const bait = DATA.TACKLE.baits.find(b => b.id === this.w().bait);
      if (bait && bait.size && f.size && f.size[1]){
        const bonus = Math.round(f.size[1] * bait.size);
        res.size = Math.max(f.size[0], Math.min(f.size[1], res.size + bonus));
      }
      const rec = FishSize.record(f, res.size, res.quality, true);
      res.sizeClass = rec.cls.name;
      res.sizeColor = rec.cls.color;
      res.isRecord = rec.isRecord;
      res.recordBonus = rec.bonus || 0;
      const spotMap = { forest_brook:'forest', valley_pool:'valley', island_reef:'island', snow_lake:'snow', desert_oasis:'desert' };
      const m = spotMap[cfg.spot && cfg.spot.id];
      if (m){
        MapStats.add(m, 'fish', 1);
        MapStats.addItem(m, f.id, 1);
        MapQuestsCheck(m);
      }
    }
    return res;
  };

  /* 收获：自动出售也要记物品与收成 */
  Hooks.on('harvest', (p) => {
    if (!p || !p.crop) return;
    const id = 'crop_' + p.crop;
    if (p.gain) Ledger.log('harvest', p.gain);
    if (p.autoSell && !p.map) Ledger.item(id, 1 + (p.extra || 0));
    if (p.map) MapStats.addItem(p.map, id, 1);
  });

  /* 切场景：第一次到地图的叙述 */
  Hooks.on('sceneSwitch', (p) => {
    if (p && MapSys.isMap(p.id)) MapSys.visit(p.id);
  });

  /* 新的一天：账目结算 → 各系统推进 → 随机事件 */
  Hooks.on('dayEnd', () => { Ledger.closeDay(); });
  Hooks.on('dayStart', () => { Ledger.ensure(); });

  Hooks.on('newDay', () => {
    Ledger.ensure();
    MapSys.ensure();
    DATA.MAPS.forEach(m => MapFarm.growStep(m.id));
    Ranch.onNewDay();
    Aviary.onNewDay();
    Pond.onNewDay();
    MapSys.ensure();
    DATA.MAPS.forEach(m => {
      const q = MapQuests.current(m.id);
      if (q && MapQuests.progress(m.id, q.goal).done){
        // 只提示，不自动领，留给玩家按「交任务」
        if (!World.w().flags['mapq_ready_' + m.id + '_' + MapQuests.idx(m.id)]){
          World.w().flags['mapq_ready_' + m.id + '_' + MapQuests.idx(m.id)] = true;
          toast('📜 ' + m.name + ' 的「' + q.title + '」可以交了');
        }
      }
    });
    RandomEvent.maybe(0.32);
  });

  Hooks.on('exp', () => {
    const w = World.w();
    if (!w.mapUnlockedSeen) w.mapUnlockedSeen = {};
    DATA.MAPS.forEach(m => {
      if (state.level < m.lv || w.mapUnlockedSeen[m.id]) return;
      w.mapUnlockedSeen[m.id] = true;
      if (state.level === m.lv && !w._loading){
        toast('🗺️ Lv.' + m.lv + ' 解锁新地图 · ' + m.name + '（在世界页「全部场景」里）');
        Sound.play('level');
      }
    });
  });

  // 生涯阶梯：牧场/林场/禽舍/鱼塘/地图这些新指标
  const growthValue = World.growthValue.bind(World);
  World.growthValue = function(key){
    const w = state.world;
    switch (key){
      case 'ranch':  return (w.ranch && w.ranch.animals ? w.ranch.animals.length : 0);
      case 'forest': return (w.forestry && w.forestry.plots ? w.forestry.plots.filter(Boolean).length : 0);
      case 'aviary': return (w.aviary && w.aviary.birds ? w.aviary.birds.length : 0);
      case 'pond':   return (w.ponds || []).filter(p => p.fish).length;
      case 'maps':   return DATA.MAPS.filter(m => ((w.mapVisits || {})[m.id] || 0) > 0).length;
      default: return growthValue(key);
    }
  };

  // 送礼会留在对方的记忆里，深聊时会主动提起
  const gift = World.gift.bind(World);
  World.gift = function(npcId, itemId){
    const ret = gift(npcId, itemId);
    try {
      const rec = World.npc(npcId);
      rec.lastGiftName = DATA.item(itemId).name;
      rec.lastGiftAt = state.day;
    } catch (e) { /* 忽略 */ }
    return ret;
  };

  Hooks.on('loaded', () => {
    const w = World.w();
    w.playerName = w.playerName || '阿禾';
    w.eventLog = Array.isArray(w.eventLog) ? w.eventLog : [];
    w.talkCount = w.talkCount || 0;
    w.pendingEvent = w.pendingEvent || null;
    w.mapQuests = w.mapQuests || {};
    w.mapDates = w.mapDates || {};
    w.mapDateCount = w.mapDateCount || {};
    w.npcEventSeen = w.npcEventSeen || {};
    w.mapUnlockedSeen = w.mapUnlockedSeen || {};
    DATA.MAPS.forEach(m => { if (state.level >= m.lv) w.mapUnlockedSeen[m.id] = true; });
    MapSys.ensure();
    Ledger.ensureData();
    Ledger.ensure();
    DATA.MAPS.forEach(m => MapFarm.ensure(m.id));
    Ranch.ensure(); Forestry.ensure(); Aviary.ensure(); Pond.ensure();
    Ledger.installWraps();
  });

  window.addEventListener('beforeunload', () => { try { Ledger.closeDay(); } catch(e){} });
})();

function MapQuestsCheck(map){
  const q = MapQuests.current(map);
  if (!q) return;
  const p = MapQuests.progress(map, q.goal);
  if (p.done && !World.w().flags['mapq_ready_' + map + '_' + MapQuests.idx(map)]){
    World.w().flags['mapq_ready_' + map + '_' + MapQuests.idx(map)] = true;
    toast('📜 ' + DATA.mapById(map).name + ' 的「' + q.title + '」可以交了');
  }
}
