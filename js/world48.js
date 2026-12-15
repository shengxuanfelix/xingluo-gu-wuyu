/* =========================================================
   world48.js —— FX4.8「岁时 · 河湾与广场」规则层（无 DOM）
   两个地方，一套日历，一条封顶。
   · 不收下注：翻石头 / 认人都不花钱，只往外给，天然没有套利面。
   · 日历只读既有的 DATA.festival() 与 Season.festival()，不另造。
   · 水势、藏物、题目、选项位置各走独立种子，取数前一律雪崩。
   · 给 UI 的 state() 不带正确答案、说话人和回应，DOM 里读不出内幕。
   · 不包装任何既有函数，热路径一律不碰；日切靠惰性 tickDay()。
   加载顺序：world47.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const FX48 = {
  RIVER:'riverbank',
  SQUARE:'square',

  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  cfg(){ const D = this.D(); return (D && D.FX48_CFG) || {}; },
  txt(k, d){ const D = this.D(), t = (D && D.FX48_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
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
    try {
      if (typeof state === 'undefined' || !state) return 0;
      state.coins = Math.max(0, Math.min(9999999, this.coins() + n));
    } catch(e){ return 0; }
    return n;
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
  /* 连续天数只差末位时裸 FNV 高位几乎不动，会让水位与答案位置成片偏。
     取数前补 murmur3 fmix32，把相邻种子彻底打散。 */
  rnd(salt){
    let h = this.hash(String(this.cfg().salt || 'fx48river') + ':' + salt);
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  },
  av(salt){ return Math.floor(this.rnd(salt) * 4294967296) >>> 0; },
  line(kind, seed){
    const D = this.D(); if (!D) return '';
    const F = D.FX48_FINDS || {};
    const a = kind === 'quiet' ? D.FX48_QUIET : F[kind];
    if (!Array.isArray(a) || !a.length) return '';
    return String(a[this.av('line:' + kind + ':' + seed) % a.length] || '');
  },
  note(msg){ try { if (msg && typeof toast === 'function') toast(String(msg)); } catch(e){} },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx48 || typeof w.fx48 !== 'object' || Array.isArray(w.fx48)) w.fx48 = {};
    const f = w.fx48;
    if (typeof f.day !== 'number') f.day = 0;
    if (typeof f.coinsToday !== 'number' || !isFinite(f.coinsToday)) f.coinsToday = 0;
    if (!Array.isArray(f.flipped)) f.flipped = [];
    if (!f.results || typeof f.results !== 'object' || Array.isArray(f.results)) f.results = {};
    if (!f.river || typeof f.river !== 'object') f.river = {};
    if (typeof f.river.day !== 'number') f.river.day = 0;
    if (typeof f.river.flips !== 'number' || !isFinite(f.river.flips)) f.river.flips = 0;
    if (!f.square || typeof f.square !== 'object') f.square = {};
    if (typeof f.square.day !== 'number') f.square.day = 0;
    if (typeof f.square.answers !== 'number' || !isFinite(f.square.answers)) f.square.answers = 0;
    if (!Array.isArray(f.journal)) f.journal = [];
    if (!f.seen || typeof f.seen !== 'object' || Array.isArray(f.seen)) f.seen = {};
    if (!f.last) f.last = null;
    return f;
  },
  tickDay(){
    const f = this.ensure(); if (!f) return false;
    const d = this.day();
    if (f.day === d) return false;
    f.day = d;
    f.coinsToday = 0;
    f.flipped = [];
    f.results = {};
    f.last = null;
    f.river.day = d; f.river.flips = 0;
    f.square.day = d; f.square.answers = 0;
    return true;
  },
  award(n){
    const f = this.ensure(); if (!f) return 0;
    const cap = Math.max(0, this.num(this.cfg().dailyCoinCap, 60));
    const room = Math.max(0, cap - this.num(f.coinsToday, 0));
    const give = Math.max(0, Math.min(Math.round(this.num(n, 0)), room));
    if (!give) return 0;
    if (this.addCoins(give) !== give) return 0;
    f.coinsToday = this.num(f.coinsToday, 0) + give;
    return give;
  },
  journalPush(day, scene, text, coin){
    const f = this.ensure(); if (!f) return;
    const keep = Math.max(1, this.num(this.cfg().journalKeep, 18));
    f.journal.unshift({ day:day, scene:scene, text:String(text || ''), coin:Math.max(0, Math.round(this.num(coin, 0))) });
    if (f.journal.length > keep) f.journal.length = keep;
    f.seen[String(day) + ':' + String(scene)] = 1;
  },

  /* ---------------- 既有日历，只读 ---------------- */
  festivalIndex(day){ return ((Math.max(1, Math.floor(this.num(day, 1))) - 1) % 40) + 1; },
  festival(day){
    try {
      const D = this.D();
      if (D && typeof D.festival === 'function') return D.festival(this.num(day, this.day())) || null;
    } catch(e){}
    return null;
  },
  realFestival(){
    try {
      if (typeof Season !== 'undefined' && Season && typeof Season.festival === 'function')
        return Season.festival() || null;
    } catch(e){}
    return null;
  },
  event(day){
    const D = this.D(); if (!D) return null;
    const d = this.num(day, this.day()), idx = this.festivalIndex(d);
    const f = this.festival(d);
    if (!f) return null;
    const E = D.FX48_EVENTS || {}, ev = E[idx] || {};
    return {
      index:idx, name:f.name, emoji:f.emoji, effect:f.effect, desc:f.desc,
      who:ev.who || '', say:ev.say || '', gift:ev.gift || ''
    };
  },
  festBoost(day){
    const ev = this.event(day); if (!ev) return 0;
    if (ev.effect === 'fish' || ev.effect === 'rare') return 0.08;
    if (ev.effect === 'pet' || ev.effect === 'growth') return 0.04;
    return 0;
  },

  /* ---------------- 河湾 ---------------- */
  water(day){
    const r = this.rnd('water:' + this.num(day, this.day()));
    return r < 1 / 3 ? 'high' : r < 2 / 3 ? 'mid' : 'low';
  },
  waterLine(day){
    const D = this.D(); if (!D) return '';
    const w = this.water(day), a = (D.FX48_WATER_LINES || {})[w];
    if (!Array.isArray(a) || !a.length) return '';
    return String(a[this.av('wl:' + day) % a.length] || '');
  },
  /* 只给结算与测试用。UI 永远不调它，藏物不会提前进 DOM。 */
  stoneBoard(day){
    const D = this.D(), defs = (D && D.FX48_STONES) || [];
    const d = this.num(day, this.day()), w = this.water(d), boost = this.festBoost(d);
    const maxCoin = Math.max(0, this.num(this.cfg().findCoinMax, 20));
    return defs.map((s, i) => {
      let p = 0.42;
      if (w === 'high') p = i < 3 ? 0.72 : 0.26;
      else if (w === 'low') p = i < 3 ? 0.26 : 0.72;
      p = Math.min(0.9, p + boost);
      const good = this.rnd('hit:' + d + ':' + i) < p;
      const coin = good ? Math.round(this.rnd('coin:' + d + ':' + i) * maxCoin) : 0;
      return { i:(s.i === undefined ? i : s.i), name:s.name, em:s.em, good:good, coin:coin };
    });
  },
  flip(i){
    const f = this.ensure(); if (!f) return { ok:false, why:'none' };
    this.tickDay();
    const d = this.day(), idx = Math.floor(this.num(i, -1));
    const count = Math.max(1, this.num(this.cfg().flipsPerDay, 3));
    if (idx < 0 || idx >= this.stoneBoard(d).length) return { ok:false, why:'bad' };
    if (f.river.flips >= count) return { ok:false, why:'day' };
    if (f.flipped.indexOf(idx) >= 0) return { ok:false, why:'done' };
    const cell = this.stoneBoard(d)[idx];
    const text = this.line(cell.good ? 'good' : 'plain', d + ':' + idx) ||
      (cell.good ? '翻到点东西。' : '底下空着。');
    const coin = this.award(cell.coin);
    f.flipped.push(idx);
    f.river.flips = this.num(f.river.flips, 0) + 1;
    f.results[idx] = { text:text, coin:coin };
    this.journalPush(d, this.RIVER, text, coin);
    return { ok:true, text:text, coin:coin, left:Math.max(0, count - f.river.flips) };
  },

  /* ---------------- 广场 ---------------- */
  /* 三个名字位置由独立种子洗牌；题面只有一句话，不带任何可辨识记号。 */
  riddle(day){
    const D = this.D(); if (!D) return null;
    const d = this.num(day, this.day());
    const pool = Array.isArray(D.FX48_RIDDLES) ? D.FX48_RIDDLES : [];
    if (!pool.length) return null;
    const ev = this.event(d);
    let use = pool;
    if (ev){
      const tagged = pool.filter(x => x && x.tag === ev.effect);
      if (tagged.length) use = tagged;
    }
    const q = use[this.av('q:' + d) % use.length];
    if (!q) return null;
    const folks = Array.isArray(D.FX48_FOLKS) ? D.FX48_FOLKS.slice() : [];
    const others = folks.filter(n => n !== q.who);
    for (let i = others.length - 1; i > 0; i--){
      const j = this.av('o:' + d + ':' + i) % (i + 1);
      const t = others[i]; others[i] = others[j]; others[j] = t;
    }
    while (others.length < 2) others.push('—');
    const list = [others[0], others[1]];
    const pos = this.av('pos:' + d) % 3;
    list.splice(pos, 0, q.who);
    return {
      line:q.line, options:list, answer:pos, who:q.who, reply:q.reply,
      tag:q.tag, event:ev ? ev.name : ''
    };
  },
  answer(idx){
    const f = this.ensure(); if (!f) return { ok:false, why:'none' };
    this.tickDay();
    const d = this.day();
    if (!this.event(d)) return { ok:false, why:'none' };
    if (f.square.answers >= Math.max(1, this.num(this.cfg().riddlesPerDay, 1)))
      return { ok:false, why:'day' };
    const q = this.riddle(d); if (!q) return { ok:false, why:'none' };
    const hit = Math.floor(this.num(idx, -1)) === q.answer;
    const coin = this.award(hit ? this.cfg().answerCoin : this.cfg().missCoin);
    f.square.answers = this.num(f.square.answers, 0) + 1;
    const text = (hit ? this.fmt('answerHit', { n:q.who }, '是他。') : this.fmt('answerMiss', { n:q.who }, '不是。'))
      + ' ' + q.reply;
    f.last = { hit:hit, text:text, coin:coin, who:q.who, line:q.line };
    this.journalPush(d, this.SQUARE, text, coin);
    return { ok:true, hit:hit, text:text, coin:coin, who:q.who, reply:q.reply };
  },
  /* 平日摊子收着，只听一耳朵，也算来过 */
  listen(){
    const f = this.ensure(); if (!f) return { ok:false, why:'none' };
    this.tickDay();
    const d = this.day();
    if (this.event(d)) return { ok:false, why:'none' };
    if (f.square.answers >= 1) return { ok:false, why:'day' };
    const text = this.line('quiet', d) || '板子空着。';
    const coin = this.award(this.cfg().listenCoin);
    f.square.answers = this.num(f.square.answers, 0) + 1;
    f.last = { hit:false, text:text, coin:coin, who:'', line:'' };
    this.journalPush(d, this.SQUARE, text, coin);
    return { ok:true, hit:false, text:text, coin:coin };
  },

  /* ---------------- 给 UI 的只读快照（脱敏） ---------------- */
  state(){
    const f = this.ensure(); if (!f) return null;
    this.tickDay();
    const D = this.D(), d = this.day(), cfg = this.cfg();
    const ev = this.event(d), rf = this.realFestival();
    const q = this.riddle(d);
    const canAnswer = !!ev && this.num(f.square.answers, 0) < 1;
    return {
      day:d,
      water:this.water(d), waterLine:this.waterLine(d),
      stones:(D && Array.isArray(D.FX48_STONES) ? D.FX48_STONES : [])
        .map(s => ({ i:s.i, name:s.name, em:s.em })),
      flipped:(Array.isArray(f.flipped) ? f.flipped : []).slice(),
      results:JSON.parse(JSON.stringify(f.results || {})),
      flipsLeft:Math.max(0, this.num(cfg.flipsPerDay, 3) - this.num(f.river.flips, 0)),
      event:ev,
      real:rf ? { name:rf.name, emoji:rf.emoji, line:rf.line || '' } : null,
      /* 不给答案、说话人、回应：DOM 里没有可读的内幕 */
      riddle:(canAnswer && q) ? { line:q.line, options:q.options.slice(), tag:q.tag } : null,
      last:f.last ? JSON.parse(JSON.stringify(f.last)) : null,
      answersLeft:Math.max(0, 1 - this.num(f.square.answers, 0)),
      quietLine:(!ev && this.num(f.square.answers, 0) < 1) ? this.line('quiet', d) : '',
      journal:(Array.isArray(f.journal) ? f.journal : []).slice(0, this.num(cfg.journalKeep, 18)),
      seen:Object.keys(f.seen || {}).length,
      seenTarget:this.num(cfg.seenTarget, 24),
      coinsToday:this.num(f.coinsToday, 0),
      cap:this.num(cfg.dailyCoinCap, 60)
    };
  },

  install(){ this.ensure(); return true; }
};

if (typeof window !== 'undefined') window.FX48 = FX48;
