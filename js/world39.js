/* =========================================================
   world39.js —— FX3.9「七海千秋 · 婚后与日常」规则层
   状态挂 w.fx39，不碰 w.fx38。所有随机都走确定性 hash，刷新不变。
   加载顺序：world34.js 之后、ui39.js 之前、boot.js 之前。
   ========================================================= */
'use strict';

const FX39 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  S(){ return (typeof FX38 !== 'undefined') ? FX38 : null; },

  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.floor(Number(state.day) || 1); } catch(e){ return 1; } },
  txt(k, d){
    const t = (this.D() && this.D().FX39_TEXTS) || {};
    return t[k] === undefined ? (d || '') : t[k];
  },
  fmt(key, vars, fallback){
    let s = String(this.txt(key, fallback || ''));
    if (vars) Object.keys(vars).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  },
  /* 确定性 0~1 */
  hash(s){
    const str = String(s);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++){
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 100000) / 100000;
  },
  pickIdx(list, key, len){
    if (!len) return -1;
    return Math.min(len - 1, Math.floor(this.hash(key) * len));
  },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx39 || typeof w.fx39 !== 'object' || Array.isArray(w.fx39)) w.fx39 = {};
    const f = w.fx39;
    if (!f.ev || typeof f.ev !== 'object' || Array.isArray(f.ev)) f.ev = {};
    if (typeof f.evDay !== 'number') f.evDay = 0;
    if (typeof f.evId !== 'string') f.evId = '';
    if (typeof f.evTotal !== 'number') f.evTotal = 0;
    if (!f.life || typeof f.life !== 'object' || Array.isArray(f.life)) f.life = {};
    if (typeof f.lifeDay !== 'number') f.lifeDay = 0;
    if (!f.anniv || typeof f.anniv !== 'object' || Array.isArray(f.anniv)) f.anniv = {};
    if (!f.duel || typeof f.duel !== 'object' || Array.isArray(f.duel)) f.duel = {};
    const d = f.duel;
    if (typeof d.on !== 'boolean') d.on = false;
    if (typeof d.r !== 'number') d.r = 0;
    if (typeof d.you !== 'number') d.you = 0;
    if (typeof d.her !== 'number') d.her = 0;
    if (!Array.isArray(d.log)) d.log = [];
    if (typeof d.wins !== 'number') d.wins = 0;
    if (typeof d.plays !== 'number') d.plays = 0;
    if (typeof d.day !== 'number') d.day = 0;
    if (typeof d.today !== 'number') d.today = 0;
    if (typeof d.seed !== 'string') d.seed = '';
    return f;
  },

  married(){
    const S = this.S();
    return !!(S && typeof S.isMarried === 'function' && S.isMarried());
  },
  aff(){
    const S = this.S();
    return (S && typeof S.aff === 'function') ? S.aff() : 0;
  },
  addAff(n){
    const S = this.S();
    if (S && typeof S.addAff === 'function') return S.addAff(n);
    return 0;
  },

  /* ---------------- 一、互动事件 ---------------- */
  eventList(){
    const D = this.D();
    return (D && Array.isArray(D.FX39_EVENTS)) ? D.FX39_EVENTS : [];
  },
  eventSeen(id){ const f = this.ensure(); return !!(f && f.ev[String(id)]); },
  eventCount(){ const f = this.ensure(); return f ? Object.keys(f.ev).length : 0; },

  /* 今天能看的池子：好感够 + 婚后限定 + 没看过优先 */
  eventPool(){
    const f = this.ensure();
    const aff = this.aff();
    const wed = this.married();
    return this.eventList().filter(e => {
      if (!e) return false;
      if (e.wife && !wed) return false;
      if (this.num(e.need, 0) > aff) return false;
      return true;
    });
  },
  /* 今天摆出来的那一件：当天定死，不因刷新而变 */
  eventToday(){
    const f = this.ensure(); if (!f) return null;
    const day = this.day();
    if (f.evDay === day && f.evId) return this.eventList().find(e => e.id === f.evId) || null;
    const pool = this.eventPool();
    if (!pool.length) return null;
    /* 没看过的优先，全看过了就按天轮 */
    const fresh = pool.filter(e => !f.ev[e.id]);
    const list = fresh.length ? fresh : pool;
    const idx = this.pickIdx(list, 'ev:' + day + ':' + this.aff() + ':' + (this.married() ? 'w' : 's'), list.length);
    const hit = list[idx] || list[0];
    f.evDay = day;
    f.evId = hit ? String(hit.id) : '';
    return hit || null;
  },
  eventState(){
    const f = this.ensure(); if (!f) return { ok:false, reason:'none' };
    const e = this.eventToday();
    if (!e) return { ok:false, reason:'empty' };
    if (f.evDay === this.day() && f.ev[e.id] && f.evPlayedDay === this.day())
      return { ok:false, reason:'done', ev:e };
    return { ok:true, ev:e };
  },
  openEvent(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const e = this.eventList().find(x => x.id === String(id));
    if (!e) return { ok:false, msg:'' };
    if (e.wife && !this.married()) return { ok:false, msg: this.txt('evWifeOnly', '') };
    if (this.num(e.need, 0) > this.aff()) return { ok:false, msg: this.fmt('evNeed', { n:e.need }, '') };
    if (f.evPlayedDay === this.day()) return { ok:false, msg: this.txt('evDone', '') };
    f.evPlayedDay = this.day();
    f.ev[e.id] = this.num(f.ev[e.id], 0) + 1;
    f.evTotal = this.num(f.evTotal, 0) + 1;
    const aff = this.num(e.aff, 0);
    if (aff) this.addAff(aff);
    return { ok:true, script:e.script || [], label:e.label || '', aff:aff, id:e.id };
  },

  /* ---------------- 二、婚后日常 ---------------- */
  lifeList(){
    const D = this.D();
    return (D && Array.isArray(D.FX39_LIFE)) ? D.FX39_LIFE : [];
  },
  lifePool(slot){
    return this.lifeList().filter(x => x && x.slot === String(slot));
  },
  lifeToday(slot){
    const f = this.ensure(); if (!f) return null;
    const pool = this.lifePool(slot);
    if (!pool.length) return null;
    const day = this.day();
    const key = 'life:' + slot + ':' + day;
    const idx = this.pickIdx(pool, key, pool.length);
    return pool[idx] || pool[0];
  },
  lifeDone(slot){
    const f = this.ensure(); if (!f) return false;
    return this.num(f.lifeDay, 0) === this.day() && !!f.life[String(slot)];
  },
  openLife(slot){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    if (!this.married()) return { ok:false, msg: this.txt('evWifeOnly', '') };
    if (this.num(f.lifeDay, 0) !== this.day()){
      f.lifeDay = this.day();
      f.life = {};
    }
    if (f.life[String(slot)]) return { ok:false, msg: this.txt('lifeDone', '') };
    const item = this.lifeToday(slot);
    if (!item) return { ok:false, msg: this.txt('lifeNone', '') };
    f.life[String(slot)] = String(item.id);
    const aff = this.num(item.aff, 0);
    if (aff) this.addAff(aff);
    return { ok:true, script:item.script || [], label:item.label || '', aff:aff, slot:String(slot) };
  },
  lifeProgress(){
    const f = this.ensure();
    const same = f && this.num(f.lifeDay, 0) === this.day();
    return { am: !!(same && f && f.life.am), pm: !!(same && f && f.life.pm) };
  },

  /* ---------------- 三、纪念日 ---------------- */
  annivList(){
    const D = this.D();
    return (D && Array.isArray(D.FX39_ANNIV)) ? D.FX39_ANNIV : [];
  },
  daysIn(){
    const S = this.S();
    const f = S && S.ensure ? S.ensure() : null;
    if (!f || !f.married) return 0;
    const wd = this.num(f.weddingDay, 0);
    if (!wd) return 0;
    return Math.max(1, this.day() - wd + 1);
  },
  annivDue(){
    const f = this.ensure(); if (!f) return null;
    const n = this.daysIn();
    if (!n) return null;
    const hit = this.annivList()
      .filter(a => a && this.num(a.day, 0) <= n && !f.anniv[a.id])
      .sort((x, y) => this.num(x.day, 0) - this.num(y.day, 0))[0];
    return hit || null;
  },
  openAnniv(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const a = this.annivList().find(x => x.id === String(id));
    if (!a) return { ok:false, msg:'' };
    if (f.anniv[a.id]) return { ok:false, msg: this.txt('annivDone', '') };
    f.anniv[a.id] = this.day();
    const aff = this.num(a.aff, 0);
    if (aff) this.addAff(aff);
    return { ok:true, script:a.script || [], label:a.label || '', aff:aff };
  },

  /* ---------------- 四、读招 ---------------- */
  duelCfg(){
    const D = this.D();
    return (D && D.FX39_DUEL) || { moves:[], rounds:3, reward:{} };
  },
  duelMoves(){ return this.duelCfg().moves || []; },
  duelMove(id){ return this.duelMoves().find(m => m.id === String(id)) || null; },
  duelWin(a, b){
    /* a 赢 b：抢>等、等>防、防>抢 */
    const A = this.duelMove(a), B = this.duelMove(b);
    if (!A || !B) return 0;
    if (A.beats === B.id) return 1;
    if (B.beats === A.id) return -1;
    return 0;
  },
  /* 她这一手：按天 + 局数 + 习惯决定，确定性 */
  duelHer(round){
    const f = this.ensure(); if (!f) return 'wait';
    const d = f.duel;
    const hist = d.log || [];
    const last = hist.length ? hist[hist.length - 1] : null;
    /* 一手棋的种子在一局开始时定死：中途加了好感也不该换手 */
    let key = 'her:' + (d.seed || (this.day() + ':0')) + ':' + round + ':' + hist.length;
    /* 她越熟越会针对你的上一个动作 */
    if (last && this.aff() >= 40) key += ':y' + last.you;
    const moves = this.duelMoves();
    const idx = this.pickIdx(moves, key, moves.length);
    return (moves[idx] || moves[0] || {}).id || 'wait';
  },
  duelStart(){
    const f = this.ensure(); if (!f) return { ok:false };
    const d = f.duel;
    d.on = true; d.r = 0; d.you = 0; d.her = 0; d.log = [];
    if (d.day !== this.day()){ d.day = this.day(); d.today = 0; }
    d.seed = this.day() + ':' + Math.round(this.aff() / 20) + ':' + this.num(d.plays, 0) + ':' + this.num(d.wins, 0);
    return { ok:true, script:(this.duelCfg().start || []) };
  },
  duelPick(you){
    const f = this.ensure(); if (!f) return { ok:false };
    const d = f.duel;
    if (!d.on) return { ok:false, msg: this.txt('duelGo', '') };
    if (!this.duelMove(you)) return { ok:false, msg:'' };
    const round = this.num(d.r, 0) + 1;
    const her = this.duelHer(round);
    const r = this.duelWin(you, her);
    d.r = round;
    if (r > 0) d.you += 1; else if (r < 0) d.her += 1;
    d.log.push({ you:you, her:her, r:r });
    const cfg = this.duelCfg();
    const total = this.num(cfg.rounds, 3);
    const need = Math.floor(total / 2) + 1;
    const done = d.you >= need || d.her >= need || round >= total;
    let win = false, reward = null;
    if (done){
      d.on = false;
      d.plays += 1;
      if (d.day !== this.day()){ d.day = this.day(); d.today = 0; }
      win = d.you > d.her;
      /* 一天最多给三次奖励，免得刷钱 */
      if (d.today < 3){
        d.today += 1;
        const rw = cfg.reward || {};
        if (win){
          const coin = this.num(rw.coinWin, 40);
          try { if (typeof state !== 'undefined') state.coins = Math.max(0, Math.floor(Number(state.coins||0)) + coin); } catch(e){}
          this.addAff(this.num(rw.affWin, 5));
          reward = { coin:coin, aff:this.num(rw.affWin, 5) };
        } else {
          this.addAff(this.num(rw.affLose, 2));
          reward = { coin:0, aff:this.num(rw.affLose, 2) };
        }
      }
      if (win) d.wins += 1;
    }
    return {
      ok:true, round:round, you:you, her:her, r:r, done:done, win:win,
      score:{ you:d.you, her:d.her }, reward:reward,
      tail: done ? (win ? (cfg.win || []) : (cfg.lose || [])) : []
    };
  },
  duelState(){
    const f = this.ensure();
    const d = f ? f.duel : { on:false, r:0, you:0, her:0, wins:0, plays:0 };
    return { on:!!d.on, round:this.num(d.r, 0), you:this.num(d.you, 0), her:this.num(d.her, 0),
             wins:this.num(d.wins, 0), plays:this.num(d.plays, 0) };
  },

  /* 把 FX3.9 的两段新去处并进约会池，进度与列表自然跟着变 */
  patchDates(){
    const S = this.S(), D = this.D();
    if (!S || typeof S.dateList !== 'function') return false;
    if (S.dateList._fx39Wrapped) return true;
    const extra = (D && Array.isArray(D.FX39_DATES)) ? D.FX39_DATES : [];
    const prev = S.dateList, orig = prev.bind(S);
    const w = function(){ return orig().concat(extra); };
    if (typeof S._keep === 'function') S._keep(w, prev);
    w._fx39Wrapped = true;
    S.dateList = w;
    return true;
  },

  init(){
    this.ensure();
    this.patchDates();
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX39 = FX39;

try { FX39.init(); } catch(e){ try { console.error('[fx39 init]', e); } catch(e2){} }
