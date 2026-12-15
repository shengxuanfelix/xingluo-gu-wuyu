/* =========================================================
   world41.js —— FX4.0「酒馆」规则层 FX41
   ---------------------------------------------------------
   纯规则，无 DOM，无随机数。
     1. 每晚来的人按天数做确定性排布，刷新页面不会换人
     2. 口味固定挂在人身上，不在每天抽签，玩家能记住
     3. 调酒三轴各一，对上几样算几样，不惩罚
     4. 对上了才往下讲一段故事，手札只记已经听过的
     5. 材料费在递出去时才扣，收入封顶，堵住刷钱
     6. 读档 / 跨天 / 导入时把跑偏的行情日拉回来，不碰 rollDay 包装链
   不新增场景 / NPC / 立绘，也不包装任何既有函数。
   加载顺序：world40.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const FX41 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  F(){ return (typeof FX29 !== 'undefined' && FX29) ? FX29 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const c = (this.D() && this.D().FX41_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, d){ const t = (this.D() && this.D().FX41_TEXTS) || {}; return t[k] || d || ''; },
  fmt(key, vars, fallback){
    let s = this.txt(key, '');
    if (!s) return fallback === undefined ? '' : fallback;
    Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  },
  hash(s){ const F = this.F(); if (F && typeof F.hash === 'function') return F.hash(s); return 0.5; },
  coins(){ try { return this.num(state.coins, 0); } catch(e){ return 0; } },

  /* ---------------- 存档 ---------------- */
  ensure(){
    const w = this.W(); if (!w) return null;
    if (!w.fx41 || typeof w.fx41 !== 'object' || Array.isArray(w.fx41)) w.fx41 = {};
    const f = w.fx41;
    if (typeof f.day !== 'number') f.day = 0;
    if (!f.guests || !Array.isArray(f.guests)) f.guests = [];
    if (!f.served || typeof f.served !== 'object' || Array.isArray(f.served)) f.served = {};
    if (!f.told || typeof f.told !== 'object' || Array.isArray(f.told)) f.told = {};
    if (!f.heard || !Array.isArray(f.heard)) f.heard = [];
    if (!f.mix || typeof f.mix !== 'object' || Array.isArray(f.mix)) f.mix = {};
    ['base','mixer','method'].forEach(k => { if (typeof f.mix[k] !== 'string') f.mix[k] = ''; });
    if (typeof f.earned !== 'number') f.earned = 0;
    if (typeof f.earnedDay !== 'number') f.earnedDay = 0;
    if (!f.last || typeof f.last !== 'object' || Array.isArray(f.last)) f.last = {};
    return f;
  },
  guestTable(){ const D = this.D(); return (D && Array.isArray(D.FX41_GUESTS)) ? D.FX41_GUESTS : []; },
  byId(id){ return this.guestTable().find(g => String(g.id) === String(id)) || null; },
  npcOf(id){
    try {
      const D = this.D();
      if (D && typeof D.npcById === 'function') return D.npcById(id) || null;
      return ((D && D.NPCS) || []).find(n => String(n.id) === String(id)) || null;
    } catch(e){ return null; }
  },
  nameOf(id){ const n = this.npcOf(id); return n ? n.name : String(id); },
  emojiOf(id){ const n = this.npcOf(id); return n ? (n.emoji || '🙂') : '🙂'; },

  /* ---------------- 今晚来的人 ---------------- */
  /* 按 hash 给全名单排序再取前几位：同一天永远同一拨人，
     不写循环里的随机，也不依赖读档顺序。 */
  roll(){
    const f = this.ensure(); if (!f) return [];
    const d = this.day();
    if (f.day === d && f.guests.length) return f.guests.slice();
    const salt = this.cfg('salt', 'fx41bar');
    const n = Math.max(1, Math.min(3, Math.floor(this.num(this.cfg('guestsPerDay', 3), 3))));
    const ranked = this.guestTable().map(g => ({
      id:String(g.id), k:this.hash(salt + ':' + d + ':' + g.id)
    })).sort((a, b) => a.k - b.k || (a.id < b.id ? -1 : 1));
    f.guests = ranked.slice(0, n).map(x => x.id);
    f.day = d;
    return f.guests.slice();
  },
  guests(){
    return this.roll().map(id => {
      const g = this.byId(id) || {};
      const f = this.ensure();
      return {
        id:id, name:this.nameOf(id), emoji:this.emojiOf(id),
        hint:g.hint || '', want:g.want || {},
        served:!!(f && f.served[id] === this.day()),
        told:Math.max(0, this.num(f && f.told[id], 0))
      };
    });
  },
  servedToday(){
    const f = this.ensure(); if (!f) return 0;
    const d = this.day();
    return Object.keys(f.served).filter(k => f.served[k] === d).length;
  },
  earnedToday(){
    const f = this.ensure(); if (!f) return 0;
    if (f.earnedDay !== this.day()){ f.earnedDay = this.day(); f.earned = 0; }
    return Math.max(0, this.num(f.earned, 0));
  },
  gusLine(){
    const D = this.D(), list = (D && D.FX41_GUS_LINES) || [];
    if (!list.length) return this.txt('gusNone', '');
    const i = Math.min(list.length - 1,
      Math.floor(this.hash(this.cfg('hintSalt', 'fx41gus') + ':' + this.day()) * list.length));
    return list[Math.max(0, i)] || this.txt('gusNone', '');
  },

  /* ---------------- 酒单 ---------------- */
  bases(){ const D = this.D(); return (D && D.FX41_BASES) || []; },
  mixers(){ const D = this.D(); return (D && D.FX41_MIXERS) || []; },
  methods(){ const D = this.D(); return (D && D.FX41_METHODS) || []; },
  listOf(kind){
    return kind === 'base' ? this.bases() : kind === 'mixer' ? this.mixers() : this.methods();
  },
  find(kind, id){ return this.listOf(kind).find(x => String(x.id) === String(id)) || null; },
  mix(){ const f = this.ensure(); return f ? f.mix : { base:'', mixer:'', method:'' }; },
  setMix(kind, id){
    if (['base','mixer','method'].indexOf(kind) < 0) return { ok:false };
    const it = this.find(kind, id);
    if (!it) return { ok:false };
    const f = this.ensure(); if (!f) return { ok:false };
    f.mix[kind] = String(it.id);
    return { ok:true, kind:kind, id:String(it.id) };
  },
  clearMix(){ const f = this.ensure(); if (!f) return; f.mix = { base:'', mixer:'', method:'' }; },
  mixReady(){
    const m = this.mix();
    return !!(m.base && m.mixer && m.method);
  },
  mixText(){
    const m = this.mix();
    if (!this.mixReady()) return this.txt('mixEmpty', '');
    const b = this.find('base', m.base), x = this.find('mixer', m.mixer), t = this.find('method', m.method);
    return [b ? b.name : '', x ? x.name : '', t ? t.name : ''].filter(Boolean).join(' · ');
  },
  recallText(id){
    const g = this.byId(id); if (!g || !g.want) return '';
    const b = this.find('base', g.want.base), x = this.find('mixer', g.want.mixer), t = this.find('method', g.want.method);
    return [b ? b.name : '', x ? x.name : '', t ? t.name : ''].filter(Boolean).join(' · ');
  },
  score(want, mix){
    let n = 0;
    ['base','mixer','method'].forEach(k => { if (want && String(want[k]) === String(mix[k])) n++; });
    return n;
  },

  /* ---------------- 递过去 ----------------
     材料费与客人的钱分开走帐，钱袋流水才看得明白。
     净收入按天封顶，一晚最多三杯，不给刷钱的口子。
     --------------------------------------------------------- */
  serve(id){
    const f = this.ensure(); if (!f) return { ok:false, msg:'' };
    const gid = String(id || '');
    const g = this.byId(gid);
    if (!g) return { ok:false, msg:'' };
    if (this.roll().indexOf(gid) < 0) return { ok:false, msg:this.txt('noGuest', '') };
    if (f.served[gid] === this.day()) return { ok:false, msg:this.txt('serveDone', '') };
    if (!this.mixReady()) return { ok:false, msg:this.txt('mixEmpty', '') };
    if (this.servedToday() >= this.num(this.cfg('servePerDay', 3), 3))
      return { ok:false, msg:this.txt('serveCapped', '') };

    const cost = Math.max(0, Math.floor(this.num(this.cfg('materialCost', 14), 14)));
    if (this.coins() < cost) return { ok:false, msg:this.txt('serveNoCoin', '') };

    const sc = this.score(g.want, f.mix);
    let price = sc >= 3 ? this.num(this.cfg('priceFull', 30), 30)
              : sc === 2 ? this.num(this.cfg('priceHalf', 18), 18)
                         : this.num(this.cfg('priceMild', 8), 8);
    price = Math.max(0, Math.floor(price));
    const cap = Math.max(0, this.num(this.cfg('netDailyCap', 60), 60));
    const left = Math.max(0, cap - this.earnedToday());
    if (price - cost > left) price = cost + left;

    /* 先付材料，再收钱：两笔都过钱包，流水对得上 */
    try { state.coins = this.coins() - cost; } catch(e){}
    try { state.coins = this.coins() + price; } catch(e){}
    const net = price - cost;
    f.earnedDay = this.day();
    f.earned = this.earnedToday() + Math.max(0, net);
    f.served[gid] = this.day();

    let story = '', miss = '';
    if (sc >= 3){
      const beats = Array.isArray(g.stories) ? g.stories : [];
      const idx = Math.max(0, Math.min(beats.length - 1, this.num(f.told[gid], 0)));
      if (beats.length && this.num(f.told[gid], 0) < this.num(this.cfg('storyBeats', 3), 3)){
        story = beats[idx] || '';
        f.told[gid] = this.num(f.told[gid], 0) + 1;
        if (story){
          f.heard.unshift({ id:gid, name:this.nameOf(gid), line:story, day:this.day() });
          const keep = Math.max(1, this.num(this.cfg('notebookKeep', 18), 18));
          if (f.heard.length > keep) f.heard.length = keep;
        }
      }
    }
    if (!story && sc <= 1){
      const D = this.D(), lines = (D && D.FX41_MISS_LINES) || [];
      if (lines.length){
        const i = Math.min(lines.length - 1,
          Math.floor(this.hash('fx41miss:' + this.day() + ':' + gid) * lines.length));
        miss = lines[Math.max(0, i)] || '';
      }
    }
    const line = story || miss ||
      (sc >= 3 ? this.txt('serveAgain', '') : sc === 2 ? this.txt('serveHalf', '') : this.txt('serveMild', ''));
    f.last = { id:gid, name:this.nameOf(gid), day:this.day(), score:sc, price:price, cost:cost, net:net,
      line:line, story:story };
    return { ok:true, id:gid, name:this.nameOf(gid), score:sc, tier:sc >= 3 ? 'full' : sc === 2 ? 'half' : 'mild',
      price:price, cost:cost, net:net, line:line, story:story, told:this.num(f.told[gid], 0) };
  },
  last(){ const f = this.ensure(); return f ? (f.last || {}) : {}; },
  notebook(){
    const f = this.ensure();
    return f ? (f.heard || []).slice() : [];
  },
  toldOf(id){ const f = this.ensure(); return f ? Math.max(0, this.num(f.told[String(id)], 0)) : 0; },

  /* ---------------- 行情日兜底 ----------------
     FX29.rollDay 用 from = f.day 补算。若存档里的行情日比当前天数还大，
     steps 会被夹成 1，day 却写成 f.day+1 —— 于是 f.day 每次都往前跑，
     永远追不上 state.day，每一次 price() 都要跑一遍跨天结算。
     正常玩不会遇到，导入旧档 / 脏档会。

     这里只在「读档 / 跨天 / 导入」三个时点拉回来，不包 rollDay 本身：
     那条链被 FX31/FX33/FX34/FX37 包了四层，还带重入闸，
     再套一层会把重入顺序搅乱（实测 regression29 直接卡死）。
     --------------------------------------------------------- */
  syncMarketDay(){
    const F = this.F(); if (!F) return false;
    try {
      const f = F.ensure(), d = F.day();
      if (!f) return false;
      /* 直接读原值：num() 会把 NaN 抹成默认值，反而漏掉脏档 */
      const fd = Number(f.day);
      if (!isFinite(fd) || fd < 0){ f.day = Math.max(0, d - 1); return true; }
      if (fd > d){ f.day = d; return true; }
    } catch(e){}
    return false;
  },

  /* ---------------- 装配 ---------------- */
  init(){
    try { this.ensure(); } catch(e){ console.error('[fx41 ensure]', e); }
    try { this.roll(); } catch(e){ console.error('[fx41 roll]', e); }
    try { this.syncMarketDay(); } catch(e){ console.error('[fx41 market]', e); }
    try {
      const self = this;
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        const onReset = () => {
          try { self.ensure(); self.roll(); self.syncMarketDay(); } catch(e){}
        };
        Hooks.on('loaded', onReset);
        Hooks.on('newDay', onReset);
        Hooks.on('stateReset', onReset);
      }
    } catch(e){ console.error('[fx41 hook]', e); }
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX41 = FX41;
try { FX41.init(); } catch(e){ console.error('[FX41 init]', e); }
