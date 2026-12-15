/* =========================================================
   world24.js —— FX2.7「回响」· 规则层（无 DOM）
   ---------------------------------------------------------
   加载：js/world23.js 之后、js/ui22.js 之前（boot.js 之前）。

   全部用包装，不改任何旧文件、不改旧函数返回值：
     1) 包装 Talk7.small()：闲聊时先取一句「承接上次」的台词，
        并把这次原本要说的那句存起来，下次好回指。
        数值、次数、capped 全归原函数管，这里只换显示用的 line。
     2) 包装 FX23.meet()：只记一笔「一起去过哪儿」，不改剧情。
     3) 每天每个地方挑一段村里碎语 / 一件小事，确定性选，
        不重复、不刷屏、池子轮完静默再来一轮。

   挑选一律用 hash(day, scene, id)，不碰 Math.random：
   FX2.1 的今日深渊会临时接管随机数，不能在这里掺一脚。
   ========================================================= */
'use strict';

const FX28 = {
  /* ---------------- 基础 ---------------- */
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : {}; },
  w(){
    try { return (typeof World !== 'undefined' && World && typeof World.w === 'function') ? World.w() : null; }
    catch(e){ return null; }
  },
  day(){
    try { return (typeof state !== 'undefined' && state) ? (Number(state.day) || 1) : 1; }
    catch(e){ return 1; }
  },
  scene(){
    const w = this.w();
    return w ? String(w.scene || '') : '';
  },
  cfg(k, dft){ const c = this.D().FX28_CFG || {}; return c[k] === undefined ? dft : c[k]; },
  text(k, dft){ const t = this.D().FX28_TEXTS || {}; return t[k] === undefined ? dft : t[k]; },

  ensure(){
    const w = this.w();
    if (!w) return { lastLine:{}, lastSeen:{}, lastRecall:{}, lastOuting:null,
                     murmurSeen:{}, murmurDone:{}, smallSeen:{}, smallDone:{},
                     ui:{}, log:[], stats:{}, day:0 };
    if (!w.fx28 || typeof w.fx28 !== 'object' || Array.isArray(w.fx28)) w.fx28 = {};
    const g = w.fx28;
    const obj = k => {
      if (!g[k] || typeof g[k] !== 'object' || Array.isArray(g[k])) g[k] = {};
    };
    ['lastLine','lastSeen','lastRecall','murmurSeen','murmurDone',
     'smallSeen','smallDone','ui','stats'].forEach(obj);
    if (!Array.isArray(g.log)) g.log = [];
    if (g.lastOuting !== null && (typeof g.lastOuting !== 'object' || Array.isArray(g.lastOuting))) g.lastOuting = null;
    if (typeof g.day !== 'number' || !isFinite(g.day)) g.day = 0;
    ['talks','murmurs','smalls','replies','echoes','outings'].forEach(k => {
      if (typeof g.stats[k] !== 'number' || !isFinite(g.stats[k])) g.stats[k] = 0;
    });
    return g;
  },

  hash(s){
    let h = 5381;
    s = String(s == null ? '' : s);
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  },
  pick(pool, seed, test){
    const arr = Array.isArray(pool) ? pool : [];
    let list = arr.map((v, i) => ({ v:v, i:i }));
    if (typeof test === 'function') list = list.filter(x => test(x.v, x.i));
    if (!list.length) list = arr.map((v, i) => ({ v:v, i:i }));
    if (!list.length) return { v:null, i:-1 };
    return list[this.hash(seed) % list.length];
  },
  fmt(s, vars){
    let out = String(s == null ? '' : s);
    const v = vars || {};
    Object.keys(v).forEach(k => {
      out = out.split('{' + k + '}').join(String(v[k] == null ? '' : v[k]));
    });
    return out;
  },
  nameOf(id){
    try {
      const D = this.D();
      if (D && typeof D.npcById === 'function'){
        const n = D.npcById(String(id || ''));
        if (n && n.name) return String(n.name);
      }
    } catch(e){}
    return String(id || '');
  },
  you(){
    try { if (typeof PlayerName !== 'undefined' && PlayerName && typeof PlayerName.get === 'function')
      return String(PlayerName.get() || this.text('you', '你')); } catch(e){}
    return this.text('you', '你');
  },
  placeOf(sc){
    const m = this.D().FX28_PLACES || {};
    return String(m[String(sc || '')] || '那边');
  },

  /* ---------------- 一、只读抽事实 ---------------- */
  facts(id){
    const g = this.ensure();
    const today = this.day();
    const out = {
      day: today, who: this.nameOf(id), you: this.you(),
      quote: '', days: 0, place: '', weather: '',
      waited: false, married: false, hearts: 0, outing: null
    };
    out.quote = String(g.lastLine[String(id)] || '');
    const seen = Number(g.lastSeen[String(id)] || 0);
    out.days = seen > 0 ? Math.max(0, today - seen) : 0;
    try {
      if (typeof state !== 'undefined' && state) out.weather = String(state.weather || '');
    } catch(e){}
    try {
      const w = this.w();
      if (w){
        out.married = !!(w.partner || w.divaPartner);
        const f23 = w.fx23 || {};
        out.waited = !!(f23.missed && Number(f23.missed[String(id)] || 0) > 0);
        if (typeof World.npc === 'function'){
          const rec = World.npc(String(id));
          out.hearts = rec ? (Number(rec.hearts) || 0) : 0;
        }
      }
    } catch(e){}
    if (g.lastOuting && g.lastOuting.id === String(id)){
      out.outing = g.lastOuting;
      out.place = this.placeOf(g.lastOuting.scene);
    }
    return out;
  },

  /* ---------------- 二、承接上次那句话 ---------------- */
  recallFor(id){
    if (!this.cfg('enabled', true)) return null;
    const g = this.ensure();
    const f = this.facts(id);
    const all = this.D().FX28_RECALL || {};
    const byId = all.byId || {};
    let key = 'default';
    if (!f.quote) key = 'newcomer';
    else if (f.waited && f.days <= 3) key = 'waited';
    else if (f.outing && (f.day - Number(f.outing.day || 0)) <= 4) key = 'outing';
    else if (f.weather === 'rain' || f.weather === 'storm' || f.weather === 'snow') key = 'rain';
    else if (f.days >= 5) key = 'long';
    else if (f.days <= 1 && f.days > 0) key = 'fresh';
    else if (f.married) key = 'married';
    else if (f.hearts >= 3) key = 'close';

    let pool = (byId[String(id)] && Array.isArray(byId[String(id)][key]))
      ? byId[String(id)][key] : (Array.isArray(all[key]) ? all[key] : null);
    if (!pool || !pool.length) pool = Array.isArray(all.default) ? all.default : [];
    /* 没有旧话时只挑不带引用的句子，免得冒出一对空书名号 */
    const test = s => f.quote ? true : String(s).indexOf('{quote}') < 0;
    const seed = String(id) + ':' + f.day + ':' + key + ':' + f.quote.length;
    let got = this.pick(pool, seed, test);
    const last = g.lastRecall[String(id)] || null;
    const cool = Math.max(0, this.cfg('recallCooldown', 2));
    if (last && (f.day - Number(last.day || 0)) < cool && last.key === key &&
        last.idx === got.i && pool.length > 1){
      got = { v:pool[(got.i + 1) % pool.length], i:(got.i + 1) % pool.length };
    }
    if (!got.v) return null;
    g.lastRecall[String(id)] = { day:f.day, key:key, idx:got.i };
    const max = this.cfg('quoteMax', 26);
    const quote = f.quote.length > max ? f.quote.slice(0, max) + '…' : f.quote;
    const line = this.fmt(got.v, {
      who:f.who, you:f.you, days:f.days, quote:quote,
      place:f.place || this.placeOf(this.scene())
    });
    return { key:key, line:line, quote:quote, days:f.days, place:f.place, who:f.who, idx:got.i };
  },

  /* 上次原本要说的那句，留给下回回指；只留干净的一句，不套娃 */
  noteLine(id, line){
    const g = this.ensure();
    let s = String(line || '').trim();
    s = s.replace(/^[^：:]{1,8}[：:]\s*/, '');
    s = s.replace(/[「」『』]/g, '').trim();
    if (!s) return '';
    const max = this.cfg('quoteMax', 26) + 12;
    if (s.length > max) s = s.slice(0, max);
    g.lastLine[String(id)] = s;
    return s;
  },
  noteSeen(id){
    const g = this.ensure();
    g.lastSeen[String(id)] = this.day();
  },

  /* ---------------- 三、今日碎语 / 小事 ---------------- */
  pool(kind){
    return kind === 'small'
      ? (this.D().FX28_SMALL || [])
      : (this.D().FX28_MURMURS || []);
  },
  seenKey(kind){ return kind + 'Seen'; },
  doneKey(kind){ return kind === 'small' ? 'smallDone' : 'murmurDone'; },

  /* 同一天同一地方固定一条，重绘不会跳内容 */
  entryFor(kind, scene){
    if (!this.cfg('enabled', true)) return null;
    const g = this.ensure();
    const sc = String(scene || this.scene() || '*');
    const day = this.day();
    const k = day + ':' + sc;
    const seenMap = g[this.seenKey(kind)];
    const doneMap = g[this.doneKey(kind)];
    const pool = this.pool(kind);
    if (!pool.length) return null;
    let id = seenMap[k] || '';
    if (!id){
      const fit = pool.filter(e => {
        const w = Array.isArray(e.where) ? e.where : ['*'];
        return w.indexOf(sc) >= 0 || w.indexOf('*') >= 0;
      });
      const base = fit.length ? fit : pool;
      const usable = base.filter(e => !doneMap[e.id]);
      const got = this.pick(usable.length ? usable : base, kind + ':' + k + ':' + (Number(doneMap.__n) || 0));
      if (!got.v) return null;
      /* 池子轮完就静默重新开始，不显示任何进度或数量 */
      if (!usable.length) Object.keys(doneMap).forEach(x => { delete doneMap[x]; });
      id = String(got.v.id);
      seenMap[k] = id;
      doneMap[id] = day;
      doneMap.__n = (Number(doneMap.__n) || 0) + 1;
    }
    const e = pool.filter(x => String(x.id) === id)[0];
    if (!e) return null;
    const ui = g.ui[k + ':' + kind] || {};
    return { id:id, scene:sc, day:day, entry:e, kind:kind,
             opened:!!ui.opened, picked:(typeof ui.picked === 'number' ? ui.picked : -1),
             answer:(pickedAnswer(e, ui.picked)) };
  },
  stateFor(kind, scene, patch){
    const g = this.ensure();
    const sc = String(scene || this.scene() || '*');
    const k = this.day() + ':' + sc + ':' + kind;
    if (!g.ui[k] || typeof g.ui[k] !== 'object' || Array.isArray(g.ui[k])) g.ui[k] = {};
    if (patch && typeof patch === 'object') Object.keys(patch).forEach(x => { g.ui[k][x] = patch[x]; });
    return g.ui[k];
  },
  /* 玩家接一句 / 动了手：只记一笔，不给数值 */
  choose(kind, id, idx){
    const g = this.ensure();
    const pool = this.pool(kind);
    const e = pool.filter(x => String(x.id) === String(id))[0];
    if (!e || !Array.isArray(e.opts)) return { ok:false };
    const n = Number(idx);
    if (!isFinite(n) || n < 0 || n >= e.opts.length) return { ok:false };
    const opt = e.opts[n];
    const st = this.stateFor(kind, this.scene(), { opened:true, picked:n });
    if (st._counted !== true){
      st._counted = true;
      g.stats[kind === 'small' ? 'smalls' : 'murmurs'] += 1;
      g.stats.replies += 1;
      this.pushLog({
        day:this.day(), kind:kind, title:String(e.title || e.lead || ''),
        label:String(opt.label || ''), answer:String(opt.answer || '')
      });
    }
    return { ok:true, label:String(opt.label || ''), answer:String(opt.answer || '') };
  },
  open(kind, scene){
    this.stateFor(kind, scene, { opened:true });
    return true;
  },
  close(kind, scene){
    this.stateFor(kind, scene, { opened:false });
    return true;
  },
  pushLog(row){
    const g = this.ensure();
    const keep = Math.max(1, this.cfg('logKeep', 8));
    const last = g.log[0];
    /* 同一天同一件事接了两遍不重复记 */
    if (last && last.day === row.day && last.title === row.title && last.label === row.label) return g.log;
    g.log.unshift(row);
    if (g.log.length > keep) g.log.length = keep;
    g.stats.echoes += 1;
    return g.log;
  },
  log(){
    const g = this.ensure();
    return Array.isArray(g.log) ? g.log.slice() : [];
  },

  /* ---------------- 四、包装：让前面对话有回响 ---------------- */
  patchTalk(){
    const T7 = (typeof Talk7 !== 'undefined' && Talk7) ? Talk7 : null;
    if (!T7 || typeof T7.small !== 'function' || T7.small._fx28Wrapped) return false;
    const self = this;
    const orig = T7.small.bind(T7);
    const wrapped = function(id){
      const r = orig(id);
      try {
        if (!r || r.capped || typeof r.line !== 'string') return r;
        const raw = r.line;
        /* 必须先按「上次那句」取承接台词，再把本次原句存进去；
           顺序反了就会引用到今天刚说的这句，成了自己接自己。 */
        const rec = self.recallFor(String(id));
        self.noteLine(id, raw);                 /* 存原句，不存改写后的句子，避免自我引用越滚越长 */
        if (rec && rec.line){ r.line = rec.line; r.recall = rec; }
        self.noteSeen(String(id));
        self.ensure().stats.talks += 1;
      } catch(e){}
      return r;
    };
    wrapped._fx28Wrapped = true;
    T7.small = wrapped;
    return true;
  },
  patchMeet(){
    const F23 = (typeof FX23 !== 'undefined' && FX23) ? FX23 : null;
    if (!F23 || typeof F23.meet !== 'function' || F23.meet._fx28Wrapped) return false;
    const self = this;
    const orig = F23.meet.bind(F23);
    const wrapped = function(){
      const r = orig.apply(F23, arguments);
      try {
        const f = F23.ensure ? F23.ensure() : null;
        const p = (f && f.promise) ? f.promise : null;
        if (p && p.id){
          const g = self.ensure();
          g.lastOuting = { id:String(p.id), scene:String(self.scene() || p.scene || ''), day:self.day() };
          g.stats.outings += 1;
        }
      } catch(e){}
      return r;
    };
    wrapped._fx28Wrapped = true;
    F23.meet = wrapped;
    return true;
  },

  init(){
    try { this.patchTalk(); } catch(e){ console.error('[fx28 talk]', e); }
    try { this.patchMeet(); } catch(e){ console.error('[fx28 meet]', e); }
    const self = this;
    try { Hooks.on('loaded', () => { try { self.ensure(); } catch(e){} }); } catch(e){}
    try { Hooks.on('newDay', () => { try { self.ensure(); } catch(e){} }); } catch(e){}
  }
};

function pickedAnswer(e, idx){
  const n = Number(idx);
  if (!isFinite(n) || n < 0 || !e || !Array.isArray(e.opts) || !e.opts[n]) return '';
  return String(e.opts[n].answer || '');
}

FX28.init();
