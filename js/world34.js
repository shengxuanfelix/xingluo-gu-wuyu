/* =========================================================
   world34.js —— FX3.5「网吧」规则层（FX38）
   无 DOM。四件事：
   1) 网吧存档：好感、恋人、聊过的话题、送礼记录
   2) 扫雷：确定性布雷、首点必安全、翻开 / 插旗 / 计时 / 记录
   3) 攻略：好感分档、告白
   4) 彩蛋：名字是不是「日向创」，走哪一本剧本

   账本一律落在 w.fx38，不碰 w.fx36 / w.fx37 / w.fx29。
   ========================================================= */
'use strict';

const FX38 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  P(){
    if (typeof FX29 !== 'undefined' && FX29) return FX29;
    return (typeof globalThis !== 'undefined' && globalThis.FX29) ? globalThis.FX29 : null;
  },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.day) || 1))); }
    catch(e){ return 1; }
  },
  lv(){
    try { return Math.max(1, Math.floor(Number((typeof state !== 'undefined' && state.level) || 1))); }
    catch(e){ return 1; }
  },
  coins(){ try { return Math.floor(Number((typeof state !== 'undefined' ? state.coins : 0) || 0)); } catch(e){ return 0; } },
  cfg(k, d){ const c = (this.D() && this.D().FX38_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX38_TEXTS) || {}; return t[k] === undefined ? (d || '') : t[k]; },
  fmt(key, vars, fallback){
    let s = String(this.txt(key, fallback || ''));
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  unit(s){ const P = this.P(); return P ? P.hash(String(s)) : 0.5; },
  pick(list, key){
    const a = Array.isArray(list) ? list : [];
    if (!a.length) return '';
    const i = Math.floor(this.unit(key) * a.length) % a.length;
    return a[i];
  },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx38 || typeof w.fx38 !== 'object' || Array.isArray(w.fx38)) w.fx38 = {};
    const f = w.fx38;
    if (typeof f.aff !== 'number' || !isFinite(f.aff)) f.aff = 0;
    if (typeof f.lover !== 'boolean') f.lover = false;
    if (typeof f.loverDay !== 'number') f.loverDay = 0;
    if (typeof f.met !== 'boolean') f.met = false;
    if (typeof f.married !== 'boolean') f.married = false;
    if (typeof f.weddingDay !== 'number') f.weddingDay = 0;
    if (!f.keepsake || typeof f.keepsake !== 'object' || Array.isArray(f.keepsake)) f.keepsake = {};
    ['nanami_console','nanami_token'].forEach(k => {
      if (typeof f.keepsake[k] !== 'boolean') f.keepsake[k] = false;
    });
    if (!f.talks || typeof f.talks !== 'object' || Array.isArray(f.talks)) f.talks = {};
    if (!f.gifts || typeof f.gifts !== 'object' || Array.isArray(f.gifts)) f.gifts = {};
    if (!f.topics || typeof f.topics !== 'object' || Array.isArray(f.topics)) f.topics = {};
    if (!f.seen || typeof f.seen !== 'object' || Array.isArray(f.seen)) f.seen = {};
    if (typeof f.sceneDay !== 'number') f.sceneDay = 0;
    if (typeof f.talkSeq !== 'number') f.talkSeq = 0;
    if (typeof f.mineSeq !== 'number' || !isFinite(f.mineSeq)) f.mineSeq = 1;
    if (f.mine === undefined) f.mine = null;
    if (!f.best || typeof f.best !== 'object' || Array.isArray(f.best)) f.best = {};
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['wins','loses','plays','gifted'].forEach(k => {
      if (typeof f.stats[k] !== 'number' || !isFinite(f.stats[k])) f.stats[k] = 0;
    });
    if (!f.egg || typeof f.egg !== 'object' || Array.isArray(f.egg)) f.egg = {};
    ['seen','lastDay'].forEach(k => {
      if (typeof f.egg[k] !== 'number' || !isFinite(f.egg[k])) f.egg[k] = 0;
    });
    return f;
  },

  /* ---------------- 好感 ---------------- */
  affMax(){ return Math.max(10, Math.floor(this.num(this.cfg('affMax', 100), 100))); },
  perHeart(){ return Math.max(1, Math.floor(this.num(this.cfg('heartPer', 10), 10))); },
  aff(){ const f = this.ensure(); return f ? Math.max(0, Math.min(this.affMax(), Math.round(this.num(f.aff, 0)))) : 0; },
  hearts(){ return Math.floor(this.aff() / this.perHeart()); },
  tier(){
    const f = this.ensure();
    if (f && f.married) return 'wife';
    if (f && f.lover) return 'lover';
    const a = this.aff();
    if (a >= 60) return 'warm';
    if (a >= 30) return 'soft';
    return 'calm';
  },
  addAff(n){
    const f = this.ensure(); if (!f) return 0;
    const before = this.aff();
    f.aff = Math.max(0, Math.min(this.affMax(), before + Math.round(this.num(n, 0))));
    return f.aff - before;
  },
  /* 立绘：按心情挑，缺图回落 calm */
  portraitId(ctx){
    const MAP = (this.D() && this.D().FX38_PORTRAIT) || {};
    const key = String(ctx || 'calm');
    return MAP[key] || MAP.calm || 'chiaki';
  },

  /* ---------------- 聊天 ---------------- */
  talkPool(){
    const T = (this.D() && this.D().FX38_TALK) || {};
    const t = this.tier();
    const pool = T[t] || T[t === 'wife' ? 'lover' : 'calm'] || T.calm || [];
    return pool;
  },
  talk(){
    const f = this.ensure(); if (!f) return { ok:false, line:'', gain:0 };
    const pool = this.talkPool();
    if (!pool.length) return { ok:false, line:'', gain:0 };
    f.talkSeq = this.num(f.talkSeq, 0) + 1;
    const line = this.pick(pool, 'talk:' + this.day() + ':' + f.talkSeq + ':' + this.tier());
    f.talks[this.day()] = this.num(f.talks[this.day()], 0) + 1;
    /* 聊天只给话，不给好感：好感得靠一起做点事 */
    return { ok:true, line:line, gain:0 };
  },
  topicList(){ const D = this.D(); return (D && Array.isArray(D.FX38_TOPICS)) ? D.FX38_TOPICS : []; },
  topic(id){
    const t = this.topicList().find(x => String(x && x.id) === String(id));
    if (!t) return { ok:false, lines:[] };
    const f = this.ensure();
    if (f) f.topics[String(id)] = this.num(f.topics[String(id)], 0) + 1;
    return { ok:true, lines:Array.isArray(t.lines) ? t.lines.slice() : [], label:t.label || '' };
  },

  /* ---------------- 送礼 ---------------- */
  giftLeft(){
    const f = this.ensure(); if (!f) return 0;
    const cap = Math.max(1, Math.floor(this.num(this.cfg('giftPerDay', 2), 2)));
    return Math.max(0, cap - this.num(f.gifts[this.day()], 0));
  },
  giftCandidates(){
    let list = [];
    try { list = (typeof World !== 'undefined' && World.invList) ? World.invList() : []; } catch(e){ list = []; }
    return list.filter(x => x && x.item).map(x => ({
      id:String(x.id), n:this.num(x.n, 0), name:x.item.name, emoji:x.item.emoji || '🎁',
      kind:String(x.item.kind || 'other'), rarity:this.num(x.item.rarity, 1)
    })).sort((a, b) => b.rarity - a.rarity).slice(0, 12);
  },
  giftLine(kind){
    const G = (this.D() && this.D().FX38_GIFTS) || {};
    const pool = G[String(kind)] || G.other || ['……谢谢。'];
    const f = this.ensure();
    return this.pick(pool, 'gift:' + this.day() + ':' + this.num(f && f.stats.gifted, 0));
  },
  gift(itemId){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    if (this.giftLeft() <= 0) return { ok:false, msg:this.txt('giftNone', '') };
    const id = String(itemId || '');
    let have = 0, item = null;
    try { have = World.inv(id); item = DATA.item(id); } catch(e){ have = 0; }
    if (!(have > 0) || !item) return { ok:false, msg:this.txt('giftNone', '') };
    try { World.take(id, 1); } catch(e){}
    const gain = 1 + Math.max(0, Math.min(5, this.num(item.rarity, 1)));
    this.addAff(gain);
    f.gifts[this.day()] = this.num(f.gifts[this.day()], 0) + 1;
    f.stats.gifted = this.num(f.stats.gifted, 0) + 1;
    return { ok:true, gain:gain, line:this.giftLine(item.kind),
      msg:this.fmt('giftDone', { name:item.name }, '') };
  },

  /* ---------------- 攻略 ---------------- */
  confessAt(){ return Math.max(1, Math.floor(this.num(this.cfg('confessAt', 60), 60))); },
  confessReady(){
    const f = this.ensure();
    if (!f || f.lover) return false;
    return this.aff() >= this.confessAt();
  },
  isLover(){ const f = this.ensure(); return !!(f && f.lover); },
  confess(){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    if (f.lover) return { ok:false, msg:'' };
    if (this.aff() < this.confessAt()) return { ok:false, msg:this.txt('confessNeed', '') };
    f.lover = true;
    f.loverDay = this.day();
    this.addAff(5);
    return { ok:true, msg:this.txt('confessDone', '') };
  },

  /* ---------------- 扫雷 ---------------- */
  mineLevels(){ const D = this.D(); return (D && Array.isArray(D.FX38_MINE)) ? D.FX38_MINE : []; },
  mineLevel(id){ return this.mineLevels().find(x => String(x && x.id) === String(id)) || null; },
  mineUnlocked(id){
    const lv = this.mineLevel(id); if (!lv) return false;
    return this.lv() >= Math.max(1, this.num(lv.unlockLv, 1));
  },
  mine(){
    const f = this.ensure(); if (!f) return null;
    const m = f.mine;
    if (!m || typeof m !== 'object' || !Array.isArray(m.open)) return null;
    return m;
  },
  mineNew(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const lv = this.mineLevel(id) || this.mineLevels()[0];
    if (!lv) return { ok:false, msg:'' };
    if (!this.mineUnlocked(lv.id))
      return { ok:false, msg:this.fmt('mineLocked', { lv:lv.unlockLv }, '') };
    const fee = Math.max(0, Math.floor(this.num(this.cfg('seatFee', 5), 5)));
    const coins = this.coins();
    if (coins < fee) return { ok:false, msg:this.fmt('minePoor', { n:Math.ceil(fee - coins) }, '') };
    if (fee > 0){ try { state.coins = coins - fee; } catch(e){} }
    f.mineSeq = this.num(f.mineSeq, 1) + 1;
    f.mine = {
      id:String(lv.id), w:Math.max(5, this.num(lv.w, 9)), h:Math.max(5, this.num(lv.h, 9)),
      mines:Math.max(1, this.num(lv.mines, 10)),
      seed:this.day() + ':' + f.mineSeq + ':' + lv.id,
      minesAt:[], nums:[], open:[], flags:[],
      started:false, boom:false, win:false, t0:0, elapsed:0
    };
    f.stats.plays = this.num(f.stats.plays, 0) + 1;
    return { ok:true, mine:f.mine, fee:fee };
  },
  neighbours(m, idx){
    const x = idx % m.w, y = Math.floor(idx / m.w), out = [];
    for (let dy = -1; dy <= 1; dy++){
      for (let dx = -1; dx <= 1; dx++){
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
        out.push(ny * m.w + nx);
      }
    }
    return out;
  },
  buildMines(m, safeIdx){
    const total = m.w * m.h, order = [];
    for (let i = 0; i < total; i++) order.push(i);
    let s = 0;
    for (let i = total - 1; i > 0; i--){
      const j = Math.floor(this.unit(m.seed + ':' + (s++)) * (i + 1));
      const t = order[i]; order[i] = order[j]; order[j] = t;
    }
    const ban = {}; ban[safeIdx] = 1;
    this.neighbours(m, safeIdx).forEach(i => { ban[i] = 1; });
    const free = order.filter(i => !ban[i]);
    const cnt = Math.min(m.mines, Math.max(1, free.length));
    m.minesAt = free.slice(0, cnt).sort((a, b) => a - b);
    /* 首点安全区外的空格不够时，实际布雷数会少于配置值。
       胜利判定必须按实际数算，否则还剩安全格没翻就通关了。 */
    m.mineReal = cnt;
    m.nums = [];
    for (let i = 0; i < total; i++){
      let n = 0;
      this.neighbours(m, i).forEach(j => { if (m.minesAt.indexOf(j) >= 0) n++; });
      m.nums[i] = n;
    }
    return m;
  },
  mineElapsed(m){
    if (!m || !m.t0) return this.num(m && m.elapsed, 0);
    return Math.max(1, Math.round((Date.now() - m.t0) / 1000));
  },
  mineReveal(idx){
    const f = this.ensure(), m = this.mine();
    if (!f || !m || m.win || m.boom) return { ok:false };
    const i = Math.floor(this.num(idx, -1));
    if (i < 0 || i >= m.w * m.h) return { ok:false };
    if (m.flags.indexOf(i) >= 0) return { ok:false, why:'flag' };
    if (!m.started){ m.started = true; m.t0 = Date.now(); this.buildMines(m, i); }
    if (m.minesAt.indexOf(i) >= 0){
      m.boom = true;
      m.elapsed = this.mineElapsed(m);
      m.t0 = 0;
      f.stats.loses = this.num(f.stats.loses, 0) + 1;
      this.addAff(this.cfg('loseAff', 1));
      return { ok:true, boom:true, win:false };
    }
    const stack = [i], seen = {};
    while (stack.length){
      const cur = stack.pop();
      if (seen[cur]) continue;
      seen[cur] = 1;
      if (m.flags.indexOf(cur) >= 0) continue;
      if (m.open.indexOf(cur) < 0) m.open.push(cur);
      if (this.num(m.nums[cur], 0) === 0){
        this.neighbours(m, cur).forEach(n => { if (!seen[n]) stack.push(n); });
      }
    }
    const need = m.w * m.h - (typeof m.mineReal === 'number' ? m.mineReal : m.mines);
    const win = m.open.length >= need;
    if (win) this.mineWin(m);
    return { ok:true, boom:false, win:win };
  },
  mineFlag(idx){
    const m = this.mine(); if (!m || m.win || m.boom) return { ok:false };
    const i = Math.floor(this.num(idx, -1));
    if (i < 0 || i >= m.w * m.h) return { ok:false };
    if (m.open.indexOf(i) >= 0) return { ok:false, why:'open' };
    const at = m.flags.indexOf(i);
    if (at >= 0) m.flags.splice(at, 1);
    else m.flags.push(i);
    return { ok:true, flagged:at < 0 };
  },
  mineWin(m){
    const f = this.ensure(); if (!f || !m) return false;
    m.win = true;
    m.elapsed = this.mineElapsed(m);
    m.t0 = 0;
    const lv = this.mineLevel(m.id) || {};
    try { state.coins = this.coins() + this.num(lv.coins, 0); } catch(e){}
    this.addAff(this.num(lv.aff, 2));
    f.stats.wins = this.num(f.stats.wins, 0) + 1;
    const best = this.num(f.best[m.id], 0);
    if (!best || m.elapsed < best) f.best[m.id] = m.elapsed;
    return true;
  },
  mineRestart(){
    const m = this.mine();
    if (!m) return { ok:false };
    return this.mineNew(m.id);
  },
  mineBest(id){ const f = this.ensure(); return f ? this.num(f.best[String(id)], 0) : 0; },
  mineStats(){
    const f = this.ensure();
    return { wins:this.num(f && f.stats.wins, 0), loses:this.num(f && f.stats.loses, 0),
      plays:this.num(f && f.stats.plays, 0) };
  },
  mineLeft(){
    const m = this.mine(); if (!m) return 0;
    return Math.max(0, m.mines - m.flags.length);
  },

  /* ---------------- 故事与约会 ----------------
     婚前按好感解锁三段故事；婚后解锁四段约会。
     道具：送礼、扫雷通关、看完一段故事，都会涨好感。 */
  storyList(){ const D = this.D(); return (D && Array.isArray(D.FX38_STORY)) ? D.FX38_STORY : []; },
  dateList(){ const D = this.D(); return (D && Array.isArray(D.FX38_DATES)) ? D.FX38_DATES : []; },
  scenePool(kind){ return kind === 'date' ? this.dateList() : this.storyList(); },
  sceneById(id){
    const key = String(id || '');
    return this.storyList().find(x => String(x.id) === key) ||
           this.dateList().find(x => String(x.id) === key) || null;
  },
  sceneSeen(id){ const f = this.ensure(); return !!(f && f.seen && f.seen[String(id)] === 1); },
  isDateToday(){ const f = this.ensure(); return !!(f && this.num(f.sceneDay, 0) === this.day()); },
  /* 能不能看：好感够、还没看过、婚后本要先结婚、一天只能一次 */
  sceneState(id){
    const S = this.sceneById(id);
    if (!S) return { ok:false, msg:'' };
    const kind = this.dateList().indexOf(S) >= 0 ? 'date' : 'story';
    if (kind === 'date' && !this.isMarried()) return { ok:false, kind:kind, msg:this.txt('dateMarried', '') };
    if (this.sceneSeen(S.id)) return { ok:false, kind:kind, done:true, msg:this.txt('storyDone', '') };
    if (this.aff() < this.num(S.need, 0))
      return { ok:false, kind:kind, need:this.num(S.need, 0),
        msg:this.fmt(kind === 'date' ? 'dateNeed' : 'storyNeed', { n:this.num(S.need, 0) }, '') };
    if (this.isDateToday()) return { ok:false, kind:kind, spent:true, msg:this.txt('dateSpent', '') };
    return { ok:true, kind:kind, aff:this.num(S.aff, 0) };
  },
  openScene(id){
    const st = this.sceneState(id);
    if (!st.ok) return { ok:false, msg:st.msg, script:[] };
    const S = this.sceneById(id);
    const f = this.ensure();
    f.seen[String(S.id)] = 1;
    f.sceneDay = this.day();
    const gain = this.addAff(this.num(S.aff, 0));
    return { ok:true, script:Array.isArray(S.script) ? S.script.slice() : [],
      aff:gain, kind:st.kind, label:S.label || '' };
  },
  sceneProgress(){
    const story = this.storyList(), dates = this.dateList();
    return {
      story:story.filter(x => this.sceneSeen(x.id)).length, storyTotal:story.length,
      date:dates.filter(x => this.sceneSeen(x.id)).length, dateTotal:dates.length
    };
  },

  /* ---------------- 定情信物 ---------------- */
  keepsakeList(){ const D = this.D(); return (D && Array.isArray(D.FX38_KEEPSAKE)) ? D.FX38_KEEPSAKE : []; },
  hasKeepsake(id){
    const f = this.ensure();
    return !!(f && f.keepsake && f.keepsake[String(id)] === true);
  },
  keepsakeCount(){
    return this.keepsakeList().filter(x => this.hasKeepsake(x.id)).length;
  },
  giveKeepsakes(){
    const f = this.ensure(); if (!f) return { ok:false, got:[], all:false };
    const got = [];
    this.keepsakeList().forEach(x => {
      if (!f.keepsake[x.id]){ f.keepsake[x.id] = true; got.push(x.name); }
    });
    return { ok:got.length > 0, got:got, all:this.keepsakeCount() === this.keepsakeList().length };
  },

  /* ---------------- 特殊婚礼 ---------------- */
  isMarried(){ const f = this.ensure(); return !!(f && f.married); },
  /* 条件只有两条：名字是日向创 + 两样信物都在。好感、戒指一概不问。 */
  canPropose(){
    if (this.isMarried()) return false;
    if (!this.eggReady()) return false;
    const list = this.keepsakeList();
    if (!list.length) return false;
    return list.every(x => this.hasKeepsake(x.id));
  },
  propose(){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    if (f.married) return { ok:false, msg:'' };
    if (!this.canPropose()) return { ok:false, msg:this.txt('proposeNeed', '') };
    f.married = true;
    f.weddingDay = this.day();
    f.lover = true;
    return { ok:true, msg:this.txt('weddingToast', '') };
  },
  weddingScript(){
    const D = this.D();
    const W = (D && D.FX38_WEDDING) || {};
    return Array.isArray(W.script) ? W.script : [];
  },
  weddingTitle(){
    const D = this.D();
    const W = (D && D.FX38_WEDDING) || {};
    return W.title || '山谷作证';
  },

  /* ---------------- 彩蛋 ---------------- */
  eggName(){ return String(this.cfg('eggName', '日向创')); },
  eggReady(){
    try {
      if (typeof PlayerName === 'undefined' || !PlayerName || typeof PlayerName.get !== 'function') return false;
      return PlayerName.get() === this.eggName();
    } catch(e){ return false; }
  },
  /* 第几次进来，她记得的东西不一样：
     第 1 次走正片；第 2 次她备好了纸巾；第 3 次起她开始预判你；
     恋人本她算过你几点到；婚后本她已经不用再想「为什么说欢迎回来」。 */
  eggKind(){
    const f = this.ensure();
    const seen = this.num(f && f.egg.seen, 0);
    if (seen === 0) return 'first';
    if (f && f.married) return 'wife';
    if (f && f.lover) return 'lover';
    return seen === 1 ? 'repeat' : 'more';
  },
  eggScript(){
    const f = this.ensure();
    const E = (this.D() && this.D().FX38_EGG) || {};
    const kind = this.eggKind();
    const arr = kind === 'first' ? E.script
      : kind === 'wife' ? E.repeatWife
      : kind === 'lover' ? E.repeatLover
      : kind === 'more' ? E.repeatMore
      : E.repeat;
    if (Array.isArray(arr) && arr.length) return arr;
    return Array.isArray(E.repeat) ? E.repeat : [];
  },
  eggSeen(){ const f = this.ensure(); return this.num(f && f.egg.seen, 0); },
  eggFinish(){
    const f = this.ensure(); if (!f) return false;
    f.egg.seen = this.num(f.egg.seen, 0) + 1;
    f.egg.lastDay = this.day();
    /* 只有「日向创」走完正片，她才会把两样东西塞过来 */
    if (this.eggReady()){
      const r = this.giveKeepsakes();
      return { ok:true, got:r.got, all:r.all };
    }
    return { ok:true, got:[], all:false };
  },

  init(){
    const r = { ok:false };
    try { r.ok = !!this.ensure(); } catch(e){ console.error('[fx38 init]', e); }
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX38 = FX38;

try { FX38.init(); } catch(e){ try { console.error('[fx38 init]', e); } catch(e2){} }
