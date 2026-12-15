/* =========================================================
   world2.js —— 感情/伴侣、宠物养成、钓鱼、委托与成就的规则层
   不含 DOM；界面通过 Hooks 事件交给 ui2.js
   ========================================================= */
'use strict';

const DATE_PLACES = [
  { id:'hill',    name:'山顶看落日', emoji:'🌅', cost:60,  stamina:6, bonus:2 },
  { id:'river',   name:'河湾散步',   emoji:'🌊', cost:70,  stamina:6, bonus:2 },
  { id:'flower',  name:'花田坐坐',   emoji:'🌸', cost:80,  stamina:5, bonus:3 },
  { id:'bakery',  name:'面包房早茶', emoji:'🍰', cost:90,  stamina:4, bonus:3 }
];

/* =========================================================
   Romance —— 好感、心事件、告白与婚后
   ========================================================= */
const Romance = {
  w(){ return state.world; },
  isCandidate(id){ return DATA.ROMANCE.some(r => r.id === id); },
  def(id){ return DATA.ROMANCE.find(r => r.id === id) || null; },
  rec(id){
    const w = this.w();
    if (!w.romance[id]) w.romance[id] = {
      hearts:0, bouquet:false, events:[], pending:null,
      lastGiftDay:'', lastChatDay:'', lastDateDay:'', lastHugDay:'',
      bond:0, marriedDay:0, dates:0
    };
    const r = w.romance[id];
    if (!Array.isArray(r.events)) r.events = [];
    return r;
  },
  totalHearts(){ return DATA.ROMANCE.reduce((s, n) => s + (this.w().romance[n.id] ? this.w().romance[n.id].hearts : 0), 0); },
  maxHearts(id){ return this.rec(id).bouquet ? 10 : 8; },
  status(id){
    const r = this.rec(id);
    if (this.w().partner === id) return '伴侣';
    if (r.hearts >= 10) return '等一个回答';
    if (r.hearts >= 8) return '暧昧';
    if (r.hearts >= 4) return '朋友';
    return '点头之交';
  },
  loveMul(){
    const f = DATA.festival(state.day);
    let m = (f && f.effect === 'love') ? 2 : 1;
    if (typeof Season !== 'undefined') m *= Season.loveMul();
    return m;
  },

  addHearts(id, n){
    const def = this.def(id); if (!def) return;
    const r = this.rec(id);
    const before = r.hearts;
    if (n > 0) n *= this.loveMul();
    r.hearts = Math.max(0, Math.min(this.maxHearts(id), r.hearts + n));
    if (r.hearts === before) return;
    if (n > 0) Sound.play('coin');
    this.checkEvents(id);
    World.checkGrowth();
    Quests.check();
    Achievements.check();
  },

  gift(npcId, itemId){
    const def = this.def(npcId); if (!def) return;
    const r = this.rec(npcId);
    const key = todayStr();
    if (r.lastGiftDay === key){ toast(def.name + '：今天已经收过礼啦'); return; }
    if (World.inv(itemId) < 1){ toast('背包里没有这件东西'); Sound.play('error'); return; }
    World.take(itemId, 1);
    r.lastGiftDay = key;
    this.w().stats.gift++;
    let d = 1, word = '收下了';
    if (def.loves.indexOf(itemId) >= 0){ d = 3; word = '眼睛亮了一下'; }
    else if (def.likes.indexOf(itemId) >= 0){ d = 2; word = '很喜欢'; }
    else if (def.dislikes.indexOf(itemId) >= 0){ d = -1; word = '…这个啊'; }
    else if (DATA.item(itemId).kind === 'dish'){ d = 2; word = '尝了一口，笑了'; }
    toast(def.emoji + ' ' + def.name + word + ' ' + (d > 0 ? '+' + d + '♥' : d + '♥'));
    this.addHearts(npcId, d);
    World.refresh();
  },

  chat(npcId){
    const def = this.def(npcId); if (!def) return;
    const r = this.rec(npcId), key = todayStr();
    if (r.lastChatDay === key){ toast('今天已经聊过了，明天再来吧'); return; }
    r.lastChatDay = key;
    r.bond = Math.min(100, r.bond + 2);
    this.checkBondScenes();
    toast('💬 ' + def.name + '：' + def.married[Math.floor(Math.random() * def.married.length)]);
    this.addHearts(npcId, 1);
    World.refresh();
  },

  date(npcId, placeId){
    const def = this.def(npcId); if (!def) return;
    const p = DATE_PLACES.find(x => x.id === placeId); if (!p) return;
    const r = this.rec(npcId), key = todayStr();
    if (r.lastDateDay === key){ toast('今天已经约会过了'); return; }
    if (state.coins < p.cost){ toast('💰 约会要 ' + p.cost + ' 金币'); Sound.play('error'); return; }
    if (state.stamina < p.stamina){ toast('😵 体力不够了'); Sound.play('error'); return; }
    state.coins -= p.cost;
    state.stamina -= p.stamina;
    r.lastDateDay = key;
    r.dates++;
    r.bond = Math.min(100, r.bond + 6);
    this.checkBondScenes();
    this.w().stats.date++;
    const match = def.place.indexOf(p.name.slice(0,2)) >= 0 ? 1 : 0;
    Sound.play('rare');
    toast(p.emoji + ' 和 ' + def.name + ' 在' + p.name + '　+' + (p.bonus + match) + '♥');
    this.addHearts(npcId, p.bonus + match);
    Hooks.fire('openHeartEvent', { npc:npcId, date:p, text:def.married[Math.floor(Math.random()*def.married.length)] });
    World.refresh();
  },

  giveBouquet(npcId){
    const def = this.def(npcId); if (!def) return;
    const r = this.rec(npcId);
    if (r.bouquet){ toast('已经送过花束了'); return; }
    if (r.hearts < 8){ toast('要到 8 颗心才能送花束'); return; }
    if (World.inv('bouquet') < 1){ toast('需要 💐 山谷花束（花田/商店可买）'); Sound.play('error'); return; }
    World.take('bouquet', 1);
    r.bouquet = true;
    Sound.play('level');
    toast('💐 ' + def.name + '把花束收下了 · 好感上限解锁到 10♥');
    World.refresh();
  },

  propose(npcId){
    const def = this.def(npcId); if (!def) return;
    const w = this.w();
    if (w.partner){ toast('山谷里只能有一位伴侣'); return; }
    const r = this.rec(npcId);
    if (r.hearts < 10){ toast('要到 10 颗心才能求婚'); Sound.play('error'); return; }
    if (World.inv('ring') < 1){ toast('需要 💍 星纹戒指（铁匠铺打造）'); Sound.play('error'); return; }
    World.take('ring', 1);
    w.partner = npcId;
    r.marriedDay = state.day;
    r.bond = 50;
    w.story.diary.unshift({ at:Date.now(), text:'和 ' + def.name + ' 结为伴侣 · ' + def.confess.title });
    Hooks.fire('openHeartEvent', { npc:npcId, confess:true });
    Sound.play('level');
    World.applyReward({ coins:800, exp:200, toast:'💍 ' + def.name + '答应了' });
    Achievements.check();
  },

  setHelp(v){
    this.w().partnerHelp = v;
    toast('伴侣今天开始帮你 ' + ({ water:'浇田', feed:'喂宠物', collect:'收宠物产出' }[v] || '打理农场'));
    World.refresh();
  },

  /* 心事件 */
  condOk(e){
    const c = e.cond || {};
    if (c.season !== undefined && seasonIdx() !== c.season) return false;
    if (c.weather && state.weather !== c.weather) return false;
    if (c.minDay && state.day < c.minDay) return false;
    if (c.festival && !DATA.festival(state.day)) return false;
    if (c.found && World.foundCount() < c.found) return false;
    if (c.fish && World.w().stats.fish < c.fish) return false;
    if (c.item && World.inv(c.item) < 1) return false;
    return true;
  },
  condHint(e){
    const c = e.cond || {};
    if (c.season !== undefined) return '在' + ['春','夏','秋','冬'][c.season] + '季来找 TA';
    if (c.weather === 'rain') return '等一个雨天';
    if (c.weather === 'sun') return '等一个晴天';
    if (c.minDay) return '第 ' + c.minDay + ' 天之后';
    if (c.festival) return '等下一个节日';
    if (c.found) return '图鉴发现 ' + c.found + ' 件后';
    if (c.fish) return '先钓上 ' + c.fish + ' 条鱼';
    if (c.item) return '带上 ' + DATA.item(c.item).name;
    return '';
  },
  checkEvents(npcId){
    const def = this.def(npcId); if (!def) return;
    const r = this.rec(npcId);
    for (let i = 0; i < def.events.length; i++){
      if (r.events.indexOf(i) >= 0) continue;
      if (r.hearts < def.events[i].h) continue;
      r.pending = i;
      Hooks.fire('heartPending', { npc:npcId, idx:i });
      toast('💛 ' + def.name + ' 好像有话想说 · 去广场看看');
      break;
    }
  },
  checkBondScenes(){
    const w = this.w();
    if (!w.partner) return;
    const id = w.partner, r = this.rec(id);
    const list = DATA.BOND_SCENES[id] || [];
    for (let i = 0; i < list.length; i++){
      if (r.bondScenes && r.bondScenes.indexOf(i) >= 0) continue;
      if (r.bond < list[i].at) continue;
      if (!r.bondScenes) r.bondScenes = [];
      r.bondScenes.push(i);
      r.pendingBond = i;
      Hooks.fire('bondPending', { npc:id, idx:i });
      toast('💗 ' + this.def(id).name + '：' + list[i].title + ' · 去广场看看');
      break;
    }
  },
  readBondScene(idx){
    const w = this.w(); if (!w.partner) return;
    const r = this.rec(w.partner);
    if (r.pendingBond === idx) r.pendingBond = null;
    World.refresh();
  },
  chooseEvent(npcId, idx, choiceIdx){
    const def = this.def(npcId); if (!def) return null;
    const e = def.events[idx]; if (!e) return null;
    const r = this.rec(npcId);
    if (r.events.indexOf(idx) < 0) r.events.push(idx);
    r.pending = null;
    const c = e.choices[choiceIdx] || e.choices[0];
    this.addHearts(npcId, c.delta || 0);
    World.refresh();
    return c;
  },

  onNewDay(){
    const w = this.w();
    if (w.partner){
      const def = this.def(w.partner), r = this.rec(w.partner);
      const pool = ['crop_parsnip','prod_egg','cake','fish_river_perch','wood','tea','prod_honey','gem_amethyst'];
      const giftId = pool[Math.floor(Math.random() * pool.length)];
      World.add(giftId, 1);
      r.bond = Math.min(100, r.bond + 2);
      this.checkBondScenes();
      toast('💌 ' + def.name + ' 留了 ' + DATA.item(giftId).name + ' 给你');
      const days = state.day - r.marriedDay;
      if (days > 0 && days % 20 === 0){
        World.applyReward({ coins:1500, petCoins:100, items:{ star_candy:2 },
          toast:'🎂 结婚纪念日 · ' + def.name + ' 准备了礼物' });
      }
      // 伴侣的日常协助
      if (w.partnerHelp === 'water'){
        state.plots.forEach(p => { if (p.crop) p.watered = true; });
        toast('💧 ' + def.name + ' 帮全田浇了水');
      } else if (w.partnerHelp === 'feed'){
        Pets.feedAllPartner();
      } else if (w.partnerHelp === 'collect'){
        Pets.collectAll(true);
      }
    }
  }
};

/* =========================================================
   Pets —— 爪印币经济闭环：领养/养成消耗，产出/委托/评比回收
   ========================================================= */
const Pets = {
  w(){ return state.world; },
  petCoins(){ return this.w().petCoins || 0; },
  coins(n){
    const w = this.w();
    w.petCoins = Math.max(0, (w.petCoins || 0) + n);
    return w.petCoins;
  },
  owned(){ return Object.keys(this.w().pets || {}); },
  rec(id){
    const w = this.w();
    if (!w.pets[id]){
      const p = DATA.petById(id);
      w.pets[id] = {
        name:p ? p.name : id, lv:1, exp:0, bond:10, mood:70, hungry:70,
        skills:{ gather:0, luck:0, speed:0, fetch:0 },
        produceAt: Date.now() + (p ? p.minutes * 60000 : 600000),
        job:null, lastFeedDay:'', lastPlayDay:'', lastTrainDay:''
      };
    }
    return w.pets[id];
  },
  interval(id){
    const p = DATA.petById(id), r = this.rec(id);
    return Math.max(60000, p.minutes * 60000 * (1 - 0.06 * r.skills.speed));
  },
  ready(id){ return Date.now() >= this.rec(id).produceAt; },
  leftMin(id){ return Math.max(0, (this.rec(id).produceAt - Date.now()) / 60000); },
  progress(id){
    const p = DATA.petById(id), r = this.rec(id);
    const total = this.interval(id);
    const left = r.produceAt - Date.now();
    return Math.max(0, Math.min(1, 1 - left / total));
  },

  obtain(id, silent){
    const p = DATA.petById(id); if (!p) return false;
    const w = this.w();
    if (w.pets[id]){ if (!silent) toast('已经有一只 ' + p.name + ' 啦'); return false; }
    if (this.owned().length >= w.petHouse){
      if (!silent) toast('🏠 小屋住满了，先扩建'); return false;
    }
    this.rec(id);
    World.add('pet_' + id, 1);   // 进图鉴
    w.stats.petAdopt++;
    if (!silent){ Sound.play('rare'); toast('🐾 ' + p.name + ' 加入了这个家'); }
    if (!w.follower) w.follower = id;
    Quests.check(); Achievements.check();
    World.refresh();
    return true;
  },
  adopt(id){
    const p = DATA.petById(id); if (!p || p.source !== 'adopt') return;
    if (this.w().pets[id]){ toast('已经养着了'); return; }
    if (this.petCoins() < p.cost){ toast('🐾 爪印币不够（需 ' + p.cost + '）'); Sound.play('error'); return; }
    this.coins(-p.cost);
    this.obtain(id);
  },
  /* 野外偶遇 / 剧情赠予：保证 12 只都有获取路径，图鉴可集齐 */
  tryWild(id, chance){
    if (this.w().pets[id]) return false;
    if (Math.random() >= chance) return false;
    return this.obtain(id);
  },
  grant(id, silent){
    if (this.w().pets[id]) return false;
    return this.obtain(id, silent);
  },
  release(id){
    const w = this.w(); if (!w.pets[id]) return;
    const p = DATA.petById(id), r = w.pets[id];
    const back = Math.round(p.cost * 0.4 + r.lv * 8);
    delete w.pets[id];
    if (w.follower === id) w.follower = this.owned()[0] || null;
    this.coins(back);
    toast('👋 ' + p.name + ' 回山谷了 · 退回 ' + back + '🐾');
    World.refresh();
  },
  rename(id, name){
    const r = this.rec(id);
    r.name = String(name || '').slice(0, 8) || r.name;
    World.refresh();
  },

  feed(id){
    const p = DATA.petById(id); if (!p) return;
    if (this.petCoins() < 2){ toast('🐾 爪印币不够'); Sound.play('error'); return; }
    this.coins(-2);
    const r = this.rec(id);
    r.hungry = Math.min(100, r.hungry + 30);
    r.bond = Math.min(100, r.bond + 3);
    r.mood = Math.min(100, r.mood + 4);
    r.lastFeedDay = todayStr();
    this.w().stats.petFeed++;
    Sound.play('egg');
    toast('🥣 喂了 ' + r.name + ' · 饱食 ' + Math.round(r.hungry) + '%');
    Quests.check(); Achievements.check();
    World.refresh();
  },
  feedAllPartner(){
    let n = 0;
    this.owned().forEach(id => {
      const r = this.rec(id);
      r.hungry = Math.min(100, r.hungry + 25); n++;
    });
    if (n) toast('💌 伴侣替你喂了 ' + n + ' 只小家伙');
  },
  play(id){
    if (this.petCoins() < 15){ toast('🐾 爪印币不够（需 15）'); Sound.play('error'); return; }
    this.coins(-15);
    const r = this.rec(id);
    r.mood = Math.min(100, r.mood + 25);
    r.bond = Math.min(100, r.bond + 4);
    r.exp += 8;
    r.lastPlayDay = todayStr();
    this.w().stats.petPlay++;
    this.levelUp(id);
    Sound.play('coin');
    toast('🧶 ' + r.name + ' 玩得很开心');
    World.refresh();
  },
  train(id){
    if (this.petCoins() < 10){ toast('🐾 爪印币不够（需 10）'); Sound.play('error'); return; }
    this.coins(-10);
    const r = this.rec(id);
    const keys = DATA.PET_SKILLS.map(s => s.id).filter(k => r.skills[k] < 5);
    if (!keys.length){ toast('已经练满啦'); return; }
    const k = keys[Math.floor(Math.random() * keys.length)];
    r.skills[k]++;
    r.exp += 6;
    r.lastTrainDay = todayStr();
    this.w().stats.petTrain++;
    this.levelUp(id);
    Sound.play('forge');
    toast('🎓 ' + r.name + ' 的' + DATA.PET_SKILLS.find(s=>s.id===k).name + '提升到 Lv.' + r.skills[k]);
    World.refresh();
  },
  levelUp(id){
    const r = this.rec(id);
    while (r.exp >= r.lv * 20 && r.lv < 10){
      r.exp -= r.lv * 20;
      r.lv++;
      r.bond = Math.min(100, r.bond + 2);
      toast('⭐ ' + r.name + ' 升到 Lv.' + r.lv);
      Sound.play('level');
    }
  },

  collect(id, silent){
    const p = DATA.petById(id); if (!p) return 0;
    const r = this.rec(id);
    if (!this.ready(id)){ if (!silent) toast('还在忙呢，再等 ' + Math.ceil(this.leftMin(id)) + ' 分钟'); return 0; }
    const f = DATA.festival(state.day);
    const mul = (f && f.effect === 'pet') ? 2 : 1;
    const qty = 1 + r.skills.gather;
    World.add(p.prod, qty);
    let earned = Math.round(p.coins * mul * (1 + 0.1 * r.bond / 20 + 0.05 * r.skills.fetch));
    // 灵性：额外稀有产出
    if (Math.random() < 0.08 * r.skills.luck + 0.02){
      const extra = ['quartz','gem_amethyst','relic_spoon','prod_honey','fish_brook_minnow'];
      World.add(extra[Math.floor(Math.random()*extra.length)], 1);
      earned += 10;
    }
    this.coins(earned);
    r.exp += 5; r.bond = Math.min(100, r.bond + 1);
    r.mood = Math.max(20, r.mood - 3);
    r.produceAt = Date.now() + this.interval(id);
    this.w().stats.petCollect++;
    this.levelUp(id);
    if (!silent){ Sound.play('coin'); toast('🐾 ' + r.name + ' 带回 ' + DATA.item(p.prod).name + '×' + qty + ' · +' + earned + '🐾'); }
    Quests.check(); Achievements.check();
    World.refresh();
    return earned;
  },
  collectAll(silent){
    let n = 0;
    this.owned().forEach(id => { if (this.ready(id)) n += this.collect(id, true) > 0 ? 1 : 0; });
    if (!silent) toast(n ? ('🧺 收了 ' + n + ' 只宠物的产出') : '还没有可收的产出');
    return n;
  },

  /* 派遣打工 */
  dispatch(id, target){
    const r = this.rec(id);
    if (r.job){ toast('已经出门了'); return; }
    if (r.hungry < 25){ toast('太饿了，先喂一点'); Sound.play('error'); return; }
    r.hungry -= 20;
    r.job = { target:target, end:Date.now() + 4 * 60000, ready:false };
    Sound.play('click');
    toast('🎒 ' + r.name + ' 出门了，4 分钟后回来');
    World.refresh();
  },
  jobDone(id){
    const r = this.rec(id); if (!r.job || !r.job.ready) return false;
    const t = r.job.target;
    const loot = {
      mine:{ ore_copper:2, coal:2, stone:2 },
      forest:{ wood:3, prod_mushroom:1, flower_spring:1 },
      river:{ fish_brook_minnow:1, junk_weed:1, shell:1 }
    }[t] || { wood:2 };
    Object.keys(loot).forEach(k => World.add(k, Math.round(loot[k] * (1 + 0.15 * r.skills.fetch))));
    const earned = 12 + 4 * r.skills.fetch;
    this.coins(earned);
    r.exp += 7; r.bond = Math.min(100, r.bond + 2);
    r.job = null;
    this.levelUp(id);
    Sound.play('rare');
    toast('🏡 ' + r.name + ' 回来了 · +' + earned + '🐾 和一堆东西');
    World.refresh();
    return true;
  },

  /* 蛋 */
  buyEgg(tier){
    const map = { 1:{ id:'egg_c', cost:60, min:3, pool:[1,2] },
                  2:{ id:'egg_r', cost:150, min:5, pool:[2,3,4] },
                  3:{ id:'egg_l', cost:400, min:8, pool:[3,4,5] } }[tier];
    if (!map) return;
    if (this.petCoins() < map.cost){ toast('🐾 爪印币不够'); Sound.play('error'); return; }
    this.coins(-map.cost);
    this.w().eggs.push({ tier:tier, start:Date.now(), minutes:map.min, notified:false });
    Sound.play('brew');
    toast('🥚 放进了孵箱，约 ' + map.min + ' 分钟');
    World.refresh();
  },
  hatch(i){
    const w = this.w(), e = w.eggs[i]; if (!e) return;
    if (Date.now() < e.start + e.minutes * 60000){ toast('还要再等 ' + Math.ceil((e.start + e.minutes*60000 - Date.now())/60000) + ' 分钟'); return; }
    const pool = { 1:[1,2], 2:[2,3,4], 3:[3,4,5] }[e.tier] || [1];
    // 蛋只孵「可孵化」的伙伴；剧情/节日/野外的专属伙伴要走各自的故事
    let candidates = DATA.PETS.filter(p => !w.pets[p.id] &&
      pool.indexOf(p.rarity) >= 0 && (p.source === 'egg' || p.source === 'adopt'));
    if (!candidates.length) candidates = DATA.PETS.filter(p => !w.pets[p.id] &&
      (p.source === 'egg' || p.source === 'adopt'));
    w.eggs.splice(i, 1);
    if (!candidates.length){ this.coins(120); toast('🥚 家里都齐了 · 换成 120🐾'); World.refresh(); return; }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    this.obtain(pick.id, true);
    Sound.play('level');
    toast('🐣 破壳了！是 ' + pick.emoji + ' ' + pick.name);
    World.refresh();
  },

  /* 小屋 / 兑换 */
  upgradeHouse(){
    const w = this.w();
    if (w.petHouse >= 9){ toast('已经最大啦'); return; }
    const cost = w.petHouse === 3 ? 120 : w.petHouse === 5 ? 300 : 700;
    if (this.petCoins() < cost){ toast('🐾 需要 ' + cost + ' 爪印币'); Sound.play('error'); return; }
    this.coins(-cost);
    w.petHouse += 2;
    Sound.play('level');
    toast('🏠 小屋扩建 · 可以养 ' + w.petHouse + ' 只了');
    World.refresh();
  },
  exchange(){
    const w = this.w();
    if ((w.daily.exchange || 0) >= 3){ toast('今天换过 3 次啦'); return; }
    if (state.coins < 100){ toast('💰 需要 100 金币'); Sound.play('error'); return; }
    state.coins -= 100;
    w.daily.exchange = (w.daily.exchange || 0) + 1;
    this.coins(10);
    Sound.play('coin');
    toast('💱 100🪙 → 10🐾（今日 ' + w.daily.exchange + '/3）');
    World.refresh();
  },

  /* 宠物秀：每 10 天一次，按等级/亲密/心情评分 */
  showInfo(){
    const w = this.w();
    const next = Math.ceil(state.day / DATA.PET_SHOW.interval) * DATA.PET_SHOW.interval;
    return { can: state.day >= (w.petShow.lastDay || 0) + DATA.PET_SHOW.interval && this.owned().length > 0, nextDay:next };
  },
  show(){
    const w = this.w(), info = this.showInfo();
    if (!info.can){ toast('🏆 下一次宠物秀在第 ' + info.nextDay + ' 天'); return; }
    const n = this.owned().length;
    const score = Math.round(this.owned().reduce((s,id) => {
      const r = this.rec(id); return s + r.lv * 10 + r.bond + r.mood;
    }, 0) / n);
    const rank = score >= 180 ? 1 : score >= 120 ? 2 : 3;
    w.petShow.lastDay = state.day;
    w.petShow.best = w.petShow.best ? Math.min(w.petShow.best, rank) : rank;
    const coins = DATA.PET_SHOW.rewards[rank-1].coins;
    this.coins(coins);
    if (rank === 1 && !w.pets.dog_corgi) this.grant('dog_corgi', true);
    World.applyReward({ coins:coins, exp:60, toast:'宠物秀第 ' + rank + ' 名 · 评分 ' + score });
    Sound.play('level');
    Achievements.check();
    World.refresh();
  },

  setFollow(id){
    const w = this.w();
    w.follower = (w.follower === id) ? null : id;
    toast(w.follower ? (this.rec(id).name + ' 开始跟着你') : '让它自己玩会儿');
    World.refresh();
  },

  tick(){
    const w = this.w();
    let changed = false;
    (w.eggs || []).forEach(e => {
      if (!e.notified && Date.now() >= e.start + e.minutes * 60000){
        e.notified = true; changed = true;
        toast('🥚 蛋动了一下，可以去破壳了'); Sound.play('brew');
      }
    });
    this.owned().forEach(id => {
      const r = this.rec(id);
      if (r.job && !r.job.ready && Date.now() >= r.job.end){
        r.job.ready = true; changed = true;
        toast('🎒 ' + r.name + ' 回来了，去接它'); Sound.play('coin');
      }
    });
    if (changed) World.refresh();
  },
  onNewDay(){
    // 每天自然恢复一点心情，饿一点；不惩罚长期离线
    this.owned().forEach(id => {
      const r = this.rec(id);
      r.mood = Math.max(30, r.mood - 4);
      r.hungry = Math.max(20, r.hungry - 6);
    });
  }
};

/* =========================================================
   Fishing —— 时机判定钓鱼
   ========================================================= */
const Fishing = {
  w(){ return state.world; },
  isNight(){ return state.clockMin >= 18 * 60 || state.clockMin < 6 * 60; },
  spot(id){ return DATA.FISHING_SPOTS.find(s => s.id === id) || null; },
  season(){ return seasonIdx(); },

  pool(spotId){
    const w = this.w();
    const season = this.season(), night = this.isNight();
    return DATA.FISH.filter(f =>
      f.spots.indexOf(spotId) >= 0 &&
      f.seasons.indexOf(season) >= 0 &&
      (f.weather === 'any' || f.weather === state.weather) &&
      (f.time === 'any' || (f.time === 'night' ? night : !night))
    );
  },
  rod(){ return DATA.rodById(this.w().rod); },
  bait(){ return DATA.TACKLE.baits.find(b => b.id === this.w().bait) || null; },
  rareBonus(){
    const f = DATA.festival(state.day);
    const wx = (typeof Season !== 'undefined') ? Season.fishBonus() : 0;
    return this.rod().rare + (this.bait() ? this.bait().rare : 0) +
           0.01 * World.skillLv('fishing') + (f && f.effect === 'fish' ? 0.1 : 0) + wx;
  },
  choose(spotId){
    const pool = this.pool(spotId);
    const bonus = this.rareBonus();
    const legends = pool.filter(f => f.legend);
    if (legends.length && Math.random() < 0.015 + bonus * 0.35){
      return legends[Math.floor(Math.random() * legends.length)];
    }
    if (!pool.length){
      // 条件太苛刻时给一条保底常见鱼
      return DATA.FISH.find(f => f.spots.indexOf(spotId) >= 0) || DATA.FISH[0];
    }
    let total = 0;
    const weights = pool.map(f => {
      const wgt = Math.max(1, 7 - f.rarity) * (1 + bonus * (f.rarity >= 3 ? 3 : 0));
      total += wgt; return wgt;
    });
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++){ r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  },

  begin(spotId){
    const w = this.w(), sp = this.spot(spotId);
    if (!sp) return;
    if (!World.reqMet(sp.unlock)){ toast('🔒 ' + World.reqText(sp.unlock)); Sound.play('error'); return; }
    const f = DATA.festival(state.day);
    const cost = (f && f.effect === 'fish') ? Math.max(1, sp.cost - 2) : sp.cost;
    if (state.stamina < cost){ toast('😵 体力不够了'); Sound.play('error'); return; }
    if (w.bait && World.inv(w.bait) < 1) w.bait = '';
    if (w.bait) World.take(w.bait, 1);
    state.stamina -= cost;
    w.stats.cast++;
    const fish = this.choose(spotId);
    const fest = (f && f.effect === 'fish') ? 8 : 0;
    const width = Math.max(8, Math.min(70,
      this.rod().w + 1.5 * World.skillLv('fishing') + fest - fish.diff * 1.2 +
      ((typeof Home !== 'undefined') ? Home.fishWidth() : 0)));
    const speed = 0.55 + fish.diff * 0.13;
    w.fishingSpots[spotId] = true;
    Hooks.fire('openFishGame', {
      spot:sp, fish:fish, width:width, speed:speed,
      center:20 + Math.random() * 60,
      rod:this.rod().name, bait:this.bait() ? this.bait().name : '无'
    });
    World.refresh();
  },

  strike(cfg, pos){
    const w = this.w(), f = cfg.fish;
    const dist = Math.abs(pos - cfg.center);
    const ok = dist <= cfg.width / 2;
    let quality = 'normal', qMul = 1;
    if (ok){
      if (dist <= cfg.width * 0.12){ quality = 'gold'; qMul = 1.6; w.stats.perfect++; }
      else if (dist <= cfg.width * 0.28){ quality = 'silver'; qMul = 1.25; }
    }
    const size = Math.round(f.size[0] + Math.random() * (f.size[1] - f.size[0]));
    let result;
    if (ok){
      World.add(f.id, 1);
      const rec = w.fish[f.id] || { count:0, maxSize:0, quality:'normal' };
      rec.count++;
      rec.maxSize = Math.max(rec.maxSize, size);
      if (quality === 'gold' || (quality === 'silver' && rec.quality === 'normal')) rec.quality = quality;
      w.fish[f.id] = rec;
      const bonus = Math.round(f.sell * (qMul - 1));
      if (bonus) state.coins += bonus;
      w.stats.fish++;
      World.skillExp('fishing', 1);
      if (Math.random() < 0.05) Pets.tryWild('bird', 1);
      w._fishStreak = (w._fishStreak || 0) + 1;
      let streakBonus = 0;
      if (w._fishStreak % 3 === 0){ streakBonus = 10; Pets.coins(10); }
      Sound.play(f.legend ? 'level' : 'rare');
      result = { ok:true, quality:quality, size:size, bonus:bonus, streak:w._fishStreak, streakBonus:streakBonus };
      if (f.legend){
        World.applyReward({ coins:1000, petCoins:80, toast:'👑 钓上了 ' + f.name + '！' });
        w.story.diary.unshift({ at:Date.now(), text:'钓上传说之鱼 · ' + f.name });
      }
    } else {
      const junk = ['junk_weed','junk_can','junk_boot'][Math.floor(Math.random()*3)];
      World.add(junk, 1);
      w._fishStreak = 0;
      Sound.play('error');
      result = { ok:false, junk:junk, junkName:DATA.item(junk).name };
    }
    Quests.check(); Achievements.check(); World.checkGrowth();
    World.refresh();
    return result;
  },

  buyBait(id){
    const b = DATA.TACKLE.baits.find(x => x.id === id); if (!b) return;
    if (state.coins < b.price){ toast('💰 金币不够'); Sound.play('error'); return; }
    state.coins -= b.price;
    World.add(id, 2);
    Sound.play('coin');
    toast('🪱 买了 ' + b.name + ' ×2');
    World.refresh();
  },
  setBait(id){
    const w = this.w();
    w.bait = (w.bait === id) ? '' : id;
    toast(w.bait ? ('装上 ' + DATA.item(id).name) : '取下鱼饵');
    World.refresh();
  },
  buyRod(id){
    const w = this.w(), r = DATA.TACKLE.rods.find(x => x.id === id);
    if (!r || !r.cost) return;
    if (w.rod === id || (w.tools && w.tools[id])){ w.rod = id; toast('换上了 ' + r.name); World.refresh(); return; }
    if (state.coins < r.cost.coins || !World.has(r.cost.items)){
      toast('🧱 需要 ' + r.cost.coins + '🪙 + ' + World.costText(r.cost.items)); Sound.play('error'); return;
    }
    state.coins -= r.cost.coins; World.pay(r.cost.items);
    w.tools[id] = 1; w.rod = id;
    Sound.play('forge');
    toast('🎣 打造了 ' + r.name);
    World.refresh();
  }
};

/* =========================================================
   Quests —— 每日委托（公告板）
   ========================================================= */
const Quests = {
  w(){ return state.world; },
  value(type){
    const w = this.w(), s = w.stats;
    switch(type){
      case 'harvest':    return state.harvestTotal;
      case 'mine':       return s.mine;
      case 'fish':       return s.fish;
      case 'gift':       return s.gift;
      case 'petFeed':    return s.petFeed;
      case 'brew':       return s.brew;
      case 'sell':       return s.sell;
      case 'pomodoro':   return state.pomoTotal;
      case 'date':       return s.date;
      case 'petCollect': return s.petCollect;
      default: return 0;
    }
  },
  refresh(){
    const w = this.w();
    if (w.daily.day === state.day && w.daily.quests.length) return;
    w.daily.day = state.day;
    w.daily.done = [];
    const pool = DATA.QUESTS.slice();
    const picked = [];
    while (picked.length < 3 && pool.length){
      picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    w.daily.quests = picked.map(q => ({
      id:q.id, type:q.type, target:q.target, coins:q.coins, petCoins:q.petCoins,
      text:q.text, start:this.value(q.type), done:false
    }));
  },
  check(){
    const w = this.w();
    if (!w.daily.quests.length) return;
    let changed = false;
    w.daily.quests.forEach(q => {
      if (q.done) return;
      const cur = this.value(q.type) - q.start;
      if (cur >= q.target){
        q.done = true; changed = true;
        w.daily.done.push(q.id);
        state.coins += q.coins;
        Pets.coins(q.petCoins);
        Sound.play('coin');
        toast('📋 委托完成 · +' + q.coins + '🪙 +' + q.petCoins + '🐾');
      }
    });
    if (changed) Achievements.check();
  },
  progress(q){ return Math.min(q.target, Math.max(0, this.value(q.type) - q.start)); }
};

/* =========================================================
   Achievements —— 成就与称号
   ========================================================= */
const Achievements = {
  w(){ return state.world; },
  check(){
    const w = this.w();
    DATA.ACHIEVEMENTS.forEach(a => {
      if (w.achievements[a.id]) return;
      let ok = false;
      try { ok = !!a.check(state); } catch(e){ ok = false; }
      if (!ok) return;
      w.achievements[a.id] = true;
      const r = a.reward || {};
      if (r.coins) state.coins += r.coins;
      if (r.petCoins) Pets.coins(r.petCoins);
      Sound.play('level');
      toast('🏅 成就 · ' + a.name + (r.petCoins ? ' · +' + r.petCoins + '🐾' : ''));
    });
  },
  count(){ return Object.keys(this.w().achievements || {}).length; }
};

/* =========================================================
   支线收集包（不占用主线 6 包的线性顺序）
   ========================================================= */
const SideBundles = {
  w(){ return state.world; },
  state(id){
    const w = this.w();
    if (!w.sideBundles) w.sideBundles = {};
    if (!w.sideBundles[id]) w.sideBundles[id] = { progress:{}, done:false };
    return w.sideBundles[id];
  },
  donate(id, itemId){
    const b = DATA.SIDE_BUNDLES.find(x => x.id === id); if (!b) return;
    const bs = this.state(id);
    if (bs.done){ toast('这一包已经完成了'); return; }
    if (!b.need[itemId]) return;
    if ((bs.progress[itemId] || 0) >= b.need[itemId]){ toast('这一格满了'); return; }
    if (World.inv(itemId) < 1){ toast('背包里没有 ' + DATA.item(itemId).name); Sound.play('error'); return; }
    World.take(itemId, 1);
    bs.progress[itemId] = (bs.progress[itemId] || 0) + 1;
    Sound.play('coin');
    const ok = Object.keys(b.need).every(k => (bs.progress[k] || 0) >= b.need[k]);
    if (ok){
      bs.done = true;
      World.applyReward(b.reward);
      toast('🎁 ' + b.name + ' 完成！');
      this.w().story.diary.unshift({ at:Date.now(), text:'完成支线收集包 · ' + b.name });
      Sound.play('level');
    } else {
      toast('🙌 献上 ' + DATA.item(itemId).name);
    }
    World.refresh();
  }
};

/* =========================================================
   Cook —— 料理：作物 / 鱼获 / 宠物产出 → 体力与礼物
   ========================================================= */
const Cook = {
  cook(id){
    const r = DATA.recipeById(id); if (!r) return;
    if (!World.has(r.input)){ toast('🧺 材料不够：' + World.costText(r.input)); Sound.play('error'); return; }
    World.pay(r.input);
    const extra = Math.random() < 0.05 * World.skillLv('cooking') ? 1 : 0;
    World.add(id, 1 + extra);
    World.skillExp('cooking', 1);
    const w = World.w();
    w.stats.cook = (w.stats.cook || 0) + 1;
    Sound.play('brew');
    toast('🍳 做好了 ' + r.name + (extra ? ' ×2（手感不错）' : ''));
    Quests.check();
    World.refresh();
  },
  eat(id){
    const r = DATA.recipeById(id); if (!r) return;
    if (World.inv(id) < 1){ toast('背包里没有这道菜'); return; }
    World.take(id, 1);
    state.stamina = Math.min(state.maxStamina, state.stamina + r.stamina);
    Sound.play('egg');
    toast('😋 吃了 ' + r.name + ' · 体力 +' + r.stamina);
    World.refresh();
  },
  dishes(){
    return DATA.RECIPES.filter(r => World.inv(r.id) > 0);
  }
};

/* =========================================================
   钩子注册
   ========================================================= */
Hooks.on('mine', (p) => {
  if (p.layer === 'deep') Pets.tryWild('fox', 0.12);
  else Pets.tryWild('fox', 0.025);
});
Hooks.on('loaded', () => {
  const w = World.w();
  if (!w.sideBundles) w.sideBundles = {};
  Quests.refresh();
  Achievements.check();
});
Hooks.on('stateReset', () => { Quests.refresh(); });
Hooks.on('newDay', () => {
  const w = World.w();
  Romance.onNewDay();
  Pets.onNewDay();
  // 专属伙伴的剧情/节日获取路径（星夜节 · 月兔）
  if (((state.day - 1) % 40) + 1 === 38) Pets.grant('rabbit_moon');
  if (w.story.chapter >= 5) Pets.grant('bird_owl', true);
  if (w.ending) Pets.grant('dragon');
  Quests.refresh();
  Achievements.check();
});
Hooks.on('harvest', () => { Quests.check(); Achievements.check(); });
Hooks.on('pomodoro', () => { Quests.check(); });
Hooks.on('tick', (() => {
  let last = 0;
  return () => {
    const now = Date.now();
    if (now - last < 1000) return;
    last = now;
    Pets.tick();
  };
})());
