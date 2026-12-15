/* =========================================================
   world4.js —— 二次加工 / 饮食饭店 / 商店 / 赌场 规则引擎
   ---------------------------------------------------------
   Workshop  加工作坊队列（真实分钟，自动收料）
   Diner     每日客单 + 字号升级；Food 菜品增益 buff
   Market    每日货架 + 会员 + 收购
   Casino    6 种玩法 + 筹码经济 + 保底 + 兑换
   ========================================================= */
'use strict';

/* =========================================================
   一、加工作坊
   ========================================================= */
const Workshop = {
  w(){ return state.world; },

  slots(shopId){
    const d = DATA.workshopById(shopId);
    if (!d) return 0;
    return d.slots + (this.w().workshops.lv[shopId] || 0);
  },
  used(shopId){ return this.w().workshops.queue.filter(q => q.shop === shopId).length; },
  unlocked(r){
    const d = DATA.workshopById(r.shop);
    if (!d) return false;
    return World.reqMet(d.unlock) && World.reqMet(r.unlock);
  },
  minutes(r){
    let m = r.min * (1 - Season.craftSpeed());
    m *= (1 - 0.03 * (this.w().workshops.lv[r.shop] || 0));
    return Math.max(0.4, m);
  },
  state(q){
    const left = (q.startAt + q.min * 60000 - Date.now()) / 60000;
    return { ready:left <= 0, left:Math.max(0, left), pct:Math.min(1, 1 - left / q.min) };
  },
  start(rid){
    const r = DATA.processById(rid);
    if (!r) return;
    const w = this.w();
    if (!this.unlocked(r)){ toast('🔒 ' + (World.reqText(DATA.workshopById(r.shop).unlock) || '还没开放')); Sound.play('error'); return; }
    if (state.level < (r.lv || 1)){ toast('🔒 需要 Lv.' + r.lv); Sound.play('error'); return; }
    if (this.used(r.shop) >= this.slots(r.shop)){ toast('⚗️ ' + DATA.workshopById(r.shop).name + '的槽位满了'); Sound.play('error'); return; }
    if (!World.has(r.input)){ toast('🧺 材料不够：' + World.costText(r.input)); Sound.play('error'); return; }
    if (state.stamina < 2){ toast('😵 体力不够'); Sound.play('error'); return; }
    World.pay(r.input);
    state.stamina -= 2;
    w.workshops.queue.push({ rid, shop:r.shop, out:r.out, min:this.minutes(r), startAt:Date.now() });
    World.skillExp('processing', 1);
    Sound.play('forge');
    toast('⚗️ ' + DATA.item(r.out).name + ' 开工了，约 ' + this.minutes(r).toFixed(1) + ' 分钟');
    World.refresh();
  },
  tick(){
    const w = this.w();
    if (!w.workshops || !w.workshops.queue.length) return;
    let changed = false;
    const remain = [];
    w.workshops.queue.forEach(q => {
      if (Date.now() < q.startAt + q.min * 60000){ remain.push(q); return; }
      const extra = Math.random() < 0.04 * World.skillLv('processing') ? 1 : 0;
      World.add(q.out, 1 + extra);
      w.stats.craft = (w.stats.craft || 0) + 1;
      changed = true;
      toast('✅ ' + DATA.item(q.out).name + ' 出料了' + (extra ? ' ×2（手顺）' : ''));
      Sound.play('brew');
    });
    if (changed){
      w.workshops.queue = remain;
      World.skillExp('processing', 1);
      World.checkGrowth();
      Achievements.check();
      Quests.check();
      World.refresh();
    }
  },
  upgrade(shopId){
    const d = DATA.workshopById(shopId);
    if (!d) return;
    const lv = this.w().workshops.lv[shopId] || 0;
    if (lv >= 3){ toast('这座作坊已经扩到头了'); return; }
    const cost = Math.round(d.upgrade * Math.pow(1.7, lv));
    const need = { wood:6 + lv * 6, stone:6 + lv * 6 };
    if (state.coins < cost || !World.has(need)){
      toast('🔨 需要 ' + cost + '🪙 和 ' + World.costText(need)); Sound.play('error'); return;
    }
    state.coins -= cost;
    World.pay(need);
    this.w().workshops.lv[shopId] = lv + 1;
    toast('🔨 ' + d.name + ' 扩建了 · 槽位 +1，加工更快');
    Sound.play('level');
    World.refresh();
  },
  queueHTMLInfo(){ return this.w().workshops.queue.length; }
};

/* =========================================================
   二、饮食与饭店
   ========================================================= */
const Food = {
  w(){ return state.world; },
  canCook(d){ return World.has(d.input) && World.reqMet(d.unlock); },
  /* 节令菜全年可做；赶上对应节日或「当令」节气时额外多出一份 */
  inSeason(d){
    if (!d.festival) return false;
    const f = Season.festival();
    if (f && f.id === d.festival) return true;
    const termMap = { qingming:'qingming', dongzhi:'dongzhi', yuanxiao:'yushui',
                      duanwu:'mangzhong', zhongqiu:'qiufen', chunjie:'lichun' };
    const term = Season.term();
    return !!(term && termMap[d.festival] && term.id === termMap[d.festival]);
  },
  cook(id){
    const d = DATA.dishById(id);
    if (!d) return;
    if (!this.canCook(d)){
      toast('🧺 材料不够：' + World.costText(d.input));
      Sound.play('error'); return;
    }
    const seasonal = this.inSeason(d);
    World.pay(d.input);
    let extra = Math.random() < 0.05 * World.skillLv('cooking') ? 1 : 0;
    if (seasonal) extra += 1;
    World.add(id, 1 + extra);
    const w = this.w();
    w.stats.cook = (w.stats.cook || 0) + 1;
    World.skillExp('cooking', 1);
    Sound.play('brew');
    toast('🍳 出锅：' + d.name + (extra ? ' ×' + (1 + extra) + (seasonal ? '（今日当令）' : '（手感不错）') : ''));
    Quests.check(); Achievements.check();
    World.refresh();
  },
  eat(id){
    const d = DATA.dishById(id);
    if (!d) return;
    if (World.inv(id) < 1){ toast('背包里没有这道菜，先去饭馆做一份'); return; }
    World.take(id, 1);
    state.stamina = Math.min(state.maxStamina, state.stamina + d.stamina);
    const until = Date.now() + d.buff.min * 60000;
    this.w().buffs = (this.w().buffs || []).filter(b => b.until > Date.now() && b.kind !== d.buff.kind);
    this.w().buffs.push({ kind:d.buff.kind, val:d.buff.val, until, name:d.name });
    Sound.play('egg');
    toast('😋 ' + d.name + ' · 体力 +' + d.stamina + ' · ' + DATA.BUFF_NAMES(d.buff.kind) + ' ' + d.buff.min + ' 分钟');
    World.refresh();
  },
  buffList(){
    const now = Date.now();
    return (this.w().buffs || []).filter(b => b.until > now);
  }
};

const Diner = {
  w(){ return state.world; },
  level(){ return DATA.DINER_LEVELS.find(l => l.lv === (this.w().diner.lv || 1)) || DATA.DINER_LEVELS[0]; },
  nextLevel(){ return DATA.DINER_LEVELS.find(l => l.lv === (this.w().diner.lv || 1) + 1) || null; },
  refreshOrders(){
    const w = this.w(), key = Season.today().key;
    if (w.diner.day === key && w.diner.orders.length) return;
    w.diner.day = key;
    const L = this.level();
    const pool = DATA.DISHES.filter(d => World.reqMet(d.unlock));
    const orders = [];
    for (let i = 0; i < L.orders; i++){
      const d = pool[Math.floor(Math.random() * pool.length)];
      const g = DATA.DINER_GUESTS[Math.floor(Math.random() * DATA.DINER_GUESTS.length)];
      const qty = 1 + (Math.random() < 0.35 ? 1 : 0);
      const base = Math.round(d.price * qty * 0.9 + 60);
      orders.push({ dish:d.id, guest:g.id, qty, reward:base, done:false });
    }
    w.diner.orders = orders;
    const sig = pool[Math.floor(Math.random() * pool.length)];
    w.diner.signature = sig.id;
  },
  serve(i){
    const w = this.w(), o = w.diner.orders[i];
    if (!o || o.done) return;
    if (World.inv(o.dish) < o.qty){
      toast('🍽️ 还差 ' + (o.qty - World.inv(o.dish)) + ' 份' + DATA.dishById(o.dish).name); Sound.play('error'); return;
    }
    World.take(o.dish, o.qty);
    const sig = w.diner.signature === o.dish ? 1.6 : 1;
    const guest = DATA.DINER_GUESTS.find(g => g.id === o.guest);
    const fav = guest && guest.fav === o.dish ? 1.25 : 1;
    const gain = Math.round(o.reward * this.level().bonus * sig * fav);
    state.coins += gain;
    w.diner.rev = (w.diner.rev || 0) + gain;
    w.diner.served = (w.diner.served || 0) + 1;
    w.diner.rep = (w.diner.rep || 0) + 1;
    w.diner.orders[i].done = true;
    w.stats.dine = (w.stats.dine || 0) + 1;
    const nx = this.nextLevel();
    if (nx && w.diner.rep >= nx.need){
      w.diner.lv = nx.lv;
      toast('🎉 饭馆升到「' + nx.name + '」· ' + nx.desc);
      Sound.play('level');
    } else {
      toast('🍽️ ' + (guest ? guest.name : '客人') + '：' + (guest ? guest.line : '多谢') + ' +' + gain + '🪙');
    }
    Sound.play('coin');
    Quests.check(); Achievements.check();
    World.refresh();
  },
  tip(){
    const w = this.w();
    const done = w.diner.orders.filter(o => o.done).length;
    if (done < w.diner.orders.length){ toast('先把今天的单子做完'); return; }
    const bonus = Math.round(80 + 30 * (w.diner.lv || 1));
    state.coins += bonus;
    w.diner.orders = [];
    this.refreshOrders();
    toast('🧾 收摊 · 小费 +' + bonus + '🪙，明天的客单已经贴出来了');
    Sound.play('coin');
    World.refresh();
  }
};

/* =========================================================
   三、商店（每日货架 / 会员 / 收购）
   ========================================================= */
const Market = {
  w(){ return state.world; },
  _seed(key){
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
    return () => { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; };
  },
  refreshStock(){
    const w = this.w(), key = Season.today().key;
    if (w.shop.day === key && w.shop.stock.length) return;
    w.shop.day = key;
    w.shop.boughtToday = {};
    const rnd = this._seed(key + '|' + state.day);
    const term = Season.term(), fest = Season.festival();
    const stock = [];
    const tiers = DATA.SHOP_TIERS;
    // 节令限定货优先
    DATA.SHOP_FEST_ITEMS.forEach(f => {
      const ok = (f.term && f.term === term.id) || (f.fest && fest && f.fest === fest.id);
      if (ok) stock.push({ id:f.id, price:f.price, tier:'fest', limit:1 });
    });
    const n = 6 + (w.shop.member ? 1 : 0);
    let guard = 0;
    while (stock.length < n && guard++ < 200){
      let r = rnd() * 100, tier = tiers[0];
      for (const t of tiers){ r -= t.weight; if (r <= 0){ tier = t; break; } }
      const pool = DATA.SHOP_POOL.filter(x => x.tier === tier.id);
      if (!pool.length) continue;
      const pick = pool[Math.floor(rnd() * pool.length)];
      if (stock.some(s => s.id === pick.id)) continue;
      // 当令货架只摆当季作物
      if (tier.id === 'season'){
        const c = DATA.NEW_CROPS.find(c => 'crop_' + c.key === pick.id);
        if (c && !Season.cropInSeason(c) && rnd() < 0.7) continue;
      }
      const discount = w.shop.member ? 0.9 : 1;
      stock.push({ id:pick.id, price:Math.round(pick.price * discount), tier:tier.id, limit: tier.id === 'rare' ? 2 : 5 });
    }
    // 兜底：极端随机序列下可能凑不满，按顺序补齐未上架的货
    if (stock.length < n){
      for (const pick of DATA.SHOP_POOL){
        if (stock.length >= n) break;
        if (stock.some(s => s.id === pick.id)) continue;
        if (!DATA.ITEMS[pick.id]) continue;
        const discount = w.shop.member ? 0.9 : 1;
        stock.push({ id:pick.id, price:Math.round(pick.price * discount),
                     tier:pick.tier, limit: pick.tier === 'rare' ? 2 : 5 });
      }
    }
    w.shop.stock = stock;
  },
  buy(i){
    const w = this.w(), s = w.shop.stock[i];
    if (!s) return;
    const used = w.shop.boughtToday[i] || 0;
    if (used >= s.limit){ toast('这一格今天卖完了'); Sound.play('error'); return; }
    if (state.coins < s.price){ toast('💰 金币不够'); Sound.play('error'); return; }
    state.coins -= s.price;
    w.shop.boughtToday[i] = used + 1;
    w.shop.bought = (w.shop.bought || 0) + 1;
    w.stats.shopBuy = (w.stats.shopBuy || 0) + 1;
    World.add(s.id, 1);
    Sound.play('coin');
    toast('🛒 买了 ' + DATA.item(s.id).name + ' · -' + s.price + '🪙');
    Quests.check(); Achievements.check();
    World.refresh();
  },
  joinMember(){
    const w = this.w();
    if (w.shop.member){ toast('已经有木牌了'); return; }
    if (state.coins < DATA.SHOP_MEMBER.price){ toast('💰 需要 ' + DATA.SHOP_MEMBER.price + ' 金币'); Sound.play('error'); return; }
    state.coins -= DATA.SHOP_MEMBER.price;
    w.shop.member = true;
    w.shop.day = '';
    this.refreshStock();
    toast('🏷️ 拿到赊账木牌 · 全场九折，每天多一格货');
    Sound.play('level');
    World.refresh();
  },
  sellAll(){
    // 收购：加工品与菜品溢价，原料按常规价；溢价先算进单价再逐件结算
    const kinds = ['craft','cuisine','solar','festival','casino'];
    const list = World.invList().filter(x => kinds.indexOf(x.item.kind) >= 0 && x.item.sell > 0);
    if (!list.length){ toast('背包里没有可收购的成品'); return; }
    const mul = 1 + 0.05 * World.skillLv('processing');
    let total = 0, count = 0;
    list.forEach(x => {
      const n = x.n;
      const unit = Math.round(World.priceOf(x.id) * mul);
      World.take(x.id, n);
      state.coins += unit * n;
      World.w().stats.sell = (World.w().stats.sell || 0) + n;
      total += unit * n; count += n;
    });
    Sound.play('sell');
    toast('💰 收购 ' + count + ' 件成品 · +' + total + ' 🪙');
    World.refresh();
  }
};

/* =========================================================
   四、赌场（筹码不可直接换回金币，避免刷爆主经济）
   ========================================================= */
const Casino = {
  w(){ return state.world; },
  cfg(){ return DATA.CASINO; },
  vip(){
    const plays = this.w().casino.plays || 0;
    let v = this.cfg().vip[0];
    this.cfg().vip.forEach(x => { if (plays >= x.need) v = x; });
    return v;
  },
  chips(){ return this.w().casino.chips || 0; },
  resetDaily(){
    const c = this.w().casino, key = Season.today().key;
    if (c.day !== key){ c.day = key; c.boughtToday = 0; c.game = null; }
  },
  buyChips(n){
    this.resetDaily();
    const c = this.w().casino, cfg = this.cfg();
    n = Math.max(1, Math.min(20, parseInt(n, 10) || 1));
    if (c.boughtToday + n > cfg.dailyBuyLimit){
      toast('🎲 今天最多换 ' + cfg.dailyBuyLimit + " 枚筹码，明天再来"); Sound.play('error'); return;
    }
    const cost = n * cfg.chipPrice;
    if (state.coins < cost){ toast('💰 需要 ' + cost + ' 金币'); Sound.play('error'); return; }
    state.coins -= cost;
    c.chips += n;
    c.boughtToday += n;
    Sound.play('coin');
    toast('🎲 换了 ' + n + ' 枚筹码 · -' + cost + '🪙');
    World.refresh();
  },
  cashOut(){
    // 小额回流：汇率折半且每日一次，主要出口仍是兑换奖品
    const c = this.w().casino;
    if (c.chips < 10){ toast('至少 10 枚才能兑换零钱'); return; }
    if (c.cashedDay === Season.today().key){ toast('今天已经换过零钱了'); return; }
    const n = Math.min(20, c.chips);
    c.chips -= n;
    c.cashedDay = Season.today().key;
    const gain = Math.round(n * this.cfg().chipPrice * 0.55);
    state.coins += gain;
    toast('💱 换了 ' + n + ' 枚筹码 · +' + gain + '🪙（今天到此为止）');
    Sound.play('coin');
    World.refresh();
  },
  bet(b){
    b = parseInt(b, 10) || 1;
    const g = DATA.CASINO_GAMES.find(x => x.id === this.w().casino.gameId);
    const lim = g ? { min:g.min, max:g.max } : { min:this.cfg().minBet, max:this.cfg().maxBet };
    return Math.max(lim.min, Math.min(lim.max, b));
  },
  canBet(b){
    if (this.chips() < b){ toast('🎲 筹码不够'); Sound.play('error'); return false; }
    return true;
  },
  settle(win, stake, mult, extra){
    const c = this.w().casino;
    c.plays = (c.plays || 0) + 1;
    c.streak = win ? 0 : (c.streak || 0) + 1;
    const rebate = Math.floor(stake * this.vip().rebate);
    let delta;
    if (win){
      delta = stake * mult + rebate;
      c.chips += delta;
      c.won = (c.won || 0) + delta;
      if (extra && extra.pity) c.pityWins = (c.pityWins || 0) + 1;
    } else {
      delta = -stake;
      c.chips = Math.max(0, c.chips - stake);
      c.lost = (c.lost || 0) + stake;
    }
    c.last = Object.assign({ win, delta, stake, at:Date.now() }, extra || {});
    World.skillExp('gambling', 1);
    const w = this.w();
    w.stats.gamble = (w.stats.gamble || 0) + 1;
    // 保底：连输够次数，下一局强制好运
    if (c.streak >= this.cfg().pityAt){ c.pityReady = true; c.streak = 0; }
    Quests.check(); Achievements.check(); World.checkGrowth();
    World.refresh();
    return c.last;
  },
  pity(checkOnly){
    const c = this.w().casino;
    if (!c.pityReady) return false;
    if (!checkOnly) c.pityReady = false;
    return true;
  },

  /* ---------- 玩法 1：三转铃 ---------- */
  slots(bet){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const syms = DATA.CASINO_GAMES[0].symbols;
    const roll = () => syms[Math.floor(Math.random() * syms.length)];
    let a = roll(), bb = roll(), c = roll();
    const pity = this.pity(false);
    if (pity){ a = bb = c = syms[0]; }         // 连输保底，给一串小的
    let mult = 0;
    if (a.id === bb.id && bb.id === c.id) mult = a.pay;
    else if (a.id === bb.id || a.id === c.id || bb.id === c.id) mult = 2;
    const win = mult > 0;
    this.settle(win, b, win ? mult : 1, { kind:'slots', reels:[a.em,bb.em,c.em], pity, mult });
    Sound.play(win ? 'level' : 'click');
    toast((win ? '🎰 中了！' : '🎰 没中 ') + a.em + bb.em + c.em + ' · ' + (win ? '+' : '-') + Math.abs(this.w().casino.last.delta) + '🎲');
  },

  /* ---------- 玩法 2：猜大小 ---------- */
  dice(bet, pick){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const ds = [1,1,1].map(() => 1 + Math.floor(Math.random() * 6));
    const sum = ds.reduce((x,y) => x+y, 0);
    const triple = ds[0] === ds[1] && ds[1] === ds[2];
    const big = sum >= 11;
    const pity = this.pity(false);
    let win = false, mult = 2;
    if (pick === 'triple'){ win = triple; mult = 18; }
    else { win = !triple && ((pick === 'big' && big) || (pick === 'small' && !big)); }
    if (pity){ win = true; mult = Math.max(mult, 2); }
    this.settle(win, b, win ? mult : 1, { kind:'dice', ds, sum, pick, pity, mult });
    Sound.play(win ? 'coin' : 'click');
    toast('🎲 ' + ds.join(' + ') + ' = ' + sum + (triple ? '（豹子）' : '') + ' · ' + (win ? '赢 ' : '输 ') + Math.abs(this.w().casino.last.delta) + '🎲');
  },

  /* ---------- 玩法 3：转盘 ---------- */
  roulette(bet, pick, num){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const n = Math.floor(Math.random() * 37);       // 0—36
    const red = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const color = n === 0 ? 'green' : (red.indexOf(n) >= 0 ? 'red' : 'black');
    const pity = this.pity(false);
    let win = false, mult = 2;
    if (pick === 'num'){ win = n === (parseInt(num,10)||0); mult = 24; }
    else if (pick === 'red' || pick === 'black'){ win = color === pick; }
    else if (pick === 'odd'){ win = n > 0 && n % 2 === 1; }
    else if (pick === 'even'){ win = n > 0 && n % 2 === 0; }
    if (pity){ win = true; mult = Math.max(mult, 2); }
    this.settle(win, b, win ? mult : 1, { kind:'roulette', n, color, pick, pity, mult });
    Sound.play(win ? 'level' : 'click');
    toast('🎡 ' + n + ' ' + (color === 'red' ? '红' : color === 'black' ? '黑' : '零') + ' · ' + (win ? '赢 ' : '输 ') + Math.abs(this.w().casino.last.delta) + '🎲');
  },

  /* ---------- 玩法 4：赛鸡 ---------- */
  racing(bet, pickIdx){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const names = ['大红','花脖','黑豆','芦花','矮脚'];
    const ems = ['🐔','🐓','🦃','🐤','🪿'];
    const scores = names.map(() => Math.random() * 10 + Math.random() * 6);
    let winIdx = scores.indexOf(Math.max.apply(null, scores));
    const pity = this.pity(false);
    if (pity) winIdx = Math.max(0, Math.min(4, parseInt(pickIdx,10)||0));
    const win = winIdx === (parseInt(pickIdx,10)||0);
    this.settle(win, b, win ? 5 : 1, { kind:'racing', winIdx, ems, names, scores, pity, mult:5 });
    Sound.play(win ? 'level' : 'click');
    toast('🐔 ' + ems[winIdx] + names[winIdx] + ' 先到谷仓 · ' + (win ? '赢 ' : '输 ') + Math.abs(this.w().casino.last.delta) + '🎲');
  },

  /* ---------- 玩法 5：廿一点（多步状态） ---------- */
  bjCard(){ return 1 + Math.floor(Math.random() * 13); },
  bjVal(cards){
    let s = 0, ace = 0;
    cards.forEach(c => { if (c === 1) ace++; else s += Math.min(10, c); });
    for (let i = 0; i < ace; i++) s += (s + 11 <= 21 ? 11 : 1);
    return s;
  },
  bjStart(bet){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const c = this.w().casino;
    c.game = { kind:'bj', bet:b, player:[this.bjCard(), this.bjCard()], dealer:[this.bjCard(), this.bjCard()], done:false };
    if (this.bjVal(c.game.player) === 21){ this.bjStand(); return; }
    Sound.play('click'); World.refresh();
  },
  bjHit(){
    const c = this.w().casino, g = c.game;
    if (!g || g.kind !== 'bj' || g.done) return;
    g.player.push(this.bjCard());
    const v = this.bjVal(g.player);
    if (v > 21){ this.bjStand(); return; }
    if (v === 21) this.bjStand();
    else { Sound.play('click'); World.refresh(); }
  },
  bjStand(){
    const c = this.w().casino, g = c.game;
    if (!g || g.kind !== 'bj' || g.done) return;
    g.done = true;
    let dv = this.bjVal(g.dealer);
    while (dv < 17){ g.dealer.push(this.bjCard()); dv = this.bjVal(g.dealer); }
    const pv = this.bjVal(g.player);
    const pity = this.pity(false);
    let win = pv <= 21 && (dv > 21 || pv > dv);
    if (pity) win = true;
    const blackjack = pv === 21 && g.player.length === 2;
    this.settle(win, g.bet, win ? (blackjack ? 3 : 2) : 1,
      { kind:'bj', pv, dv, blackjack, pity });
    c.game = null;
    Sound.play(win ? 'coin' : 'click');
    toast('🃏 你 ' + pv + ' · 庄家 ' + dv + ' · ' + (win ? '赢 ' : '输 ') + Math.abs(c.last.delta) + '🎲');
  },

  /* ---------- 玩法 6：翻牌配（多步状态） ---------- */
  memStart(bet){
    const b = this.bet(bet); if (!this.canBet(b)) return;
    const syms = ['🍒','🍋','🔔','🍀','⭐','🐟'];
    const deck = syms.concat(syms);
    for (let i = deck.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    this.w().casino.game = { kind:'mem', bet:b, deck, open:[], matched:[], flips:0, done:false };
    Sound.play('click'); World.refresh();
  },
  memFlip(i){
    const c = this.w().casino, g = c.game;
    if (!g || g.kind !== 'mem' || g.done) return;
    if (g.open.indexOf(i) >= 0 || g.matched.indexOf(i) >= 0) return;
    g.open.push(i); g.flips++;
    if (g.open.length === 2){
      const [a,b] = g.open;
      if (g.deck[a] === g.deck[b]){ g.matched.push(a,b); g.open = []; }
      else {
        const keep = g.open.slice();
        setTimeout(() => {
          if (c.game === g){ g.open = g.open.filter(x => keep.indexOf(x) < 0); World.refresh(); }
        }, 650);
      }
      if (g.matched.length === g.deck.length){
        g.done = true;
        const efficient = g.flips <= 10;
        const mult = efficient ? 6 : 3;
        this.settle(true, g.bet, mult, { kind:'mem', flips:g.flips, efficient, mult });
        c.game = null;
        Sound.play('level');
        toast('🂡 全配上了！用了 ' + g.flips + ' 次 · 赢 ' + c.last.delta + '🎲');
        return;
      }
    }
    Sound.play('click'); World.refresh();
  },
  memGiveUp(){
    const c = this.w().casino, g = c.game;
    if (!g || g.kind !== 'mem') return;
    c.game = null;
    this.settle(false, g.bet, 1, { kind:'mem', giveUp:true });
    toast('🂡 收了牌，这局算了');
  },

  /* ---------- 兑换奖品 ---------- */
  redeem(id){
    const p = DATA.CASINO_PRIZES.find(x => x.id === id);
    if (!p) return;
    if (this.chips() < p.cost){ toast('🎲 还差 ' + (p.cost - this.chips()) + ' 枚筹码'); Sound.play('error'); return; }
    const c = this.w().casino;
    c.chips -= p.cost;
    c.prizes[id] = (c.prizes[id] || 0) + 1;
    if (p.crop){ state.seeds[p.crop] = (state.seeds[p.crop] || 0) + (p.n || 1); }
    else World.add(p.item, p.n || 1);
    Sound.play('rare');
    toast('🎁 换到 ' + p.name + ' · -' + p.cost + '🎲');
    World.refresh();
  }
};

/* =========================================================
   钩子：加工队列推进、每日刷新、增益接入
   ========================================================= */
Hooks.on('loaded', () => {
  Market.refreshStock();
  Diner.refreshOrders();
  Casino.resetDaily();
});
Hooks.on('stateReset', () => {
  Market.refreshStock();
  Diner.refreshOrders();
});
Hooks.on('seasonDay', () => {
  Market.refreshStock();
  Diner.refreshOrders();
  Casino.resetDaily();
});
Hooks.on('tick', (() => {
  let last = 0;
  return () => {
    const now = Date.now();
    if (now - last < 1000) return;
    last = now;
    Workshop.tick();
  };
})());
Hooks.on('newDay', () => {
  // 天气与节气加成影响生长，由 core.js 的 advanceDay 读取 Season.growBonus()
  Market.refreshStock();
  Diner.refreshOrders();
});
