/* =========================================================
   world20.js —— FX2.3 「岔路」· 规则层
   ---------------------------------------------------------
   加载位置：js/world19.js 之后、js/ui20.js 之前。
   不碰 DOM，只做规则；界面在 ui20.js。

   ★ 只包装、不改旧文件。三个挂点：
       FX23.meet       —— 出门成功后挂上岔路（arm）
       FX23.doorState  —— 空等久了把门口那句话换成冷的
       FX23.pushStory  —— 统一入队出口（实际转发给 FX21/FX15）

   ★ 剧情队列是「优先级降序」，数字越大越先播（world17.pushStory 里
     sort((a,b) => b.priority - a.priority)）。所以：
       出门 14 → 岔路 12 → 收束 11
        
   ★ 存档字段 w.fx24，懒补，老档没有也能跑。
   ========================================================= */
'use strict';

const FX24 = {
  _wrapped: [],
  _profile: { branches:0, chains:0, coldShown:0, pendingExpired:0 },

  /* ---------------- 依赖 ---------------- */
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cfg(name){ const D = this.data(); return (D && D[name]) ? D[name] : null; },
  world(){ return (typeof World !== 'undefined' && World) ? World : null; },
  hooks(){ return (typeof Hooks !== 'undefined' && Hooks) ? Hooks : null; },
  fx23(){ return (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; },
  fx15(){ return (typeof FX15 !== 'undefined' && FX15) ? FX15 : null; },

  num(v, d){ const x = Number(v); return isFinite(x) ? x : (d === undefined ? 0 : d); },
  arr(v){ return Array.isArray(v) ? v : []; },
  lines(v){
    const a = this.arr(v).map(x => String(x == null ? '' : x)).filter(Boolean);
    return a;
  },
  text(key, fallback){
    const T = this.cfg('FX24_TEXTS') || {};
    const v = T[key];
    return (typeof v === 'string' && v) ? v : (fallback || '');
  },
  fmt(key, vars, fallback){
    let s = this.text(key, fallback);
    const o = vars || {};
    Object.keys(o).forEach(k => { s = s.split('{' + k + '}').join(String(o[k])); });
    return s;
  },
  /* 天数在 state.day 上；World.w() 返回的是 state.world（里面没有 day），
     所以不能从 w.day 取（取到 undefined 会永远返回 1）。与 FX23.day() 保持一致。 */
  day(){
    try { return (typeof state !== 'undefined' && state) ? (this.num(state.day, 1) || 1) : 1; } catch(e){ return 1; }
  },
  saveQuiet(){
    const W = this.world();
    if (W && typeof W.saveQuiet === 'function'){ try { W.saveQuiet(); return; } catch(e){} }
    if (W && typeof W.saveNow === 'function'){ try { W.saveNow(); } catch(e){} }
  },

  /* =========================================================
     1. 存档
     ========================================================= */
  ensure(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;
    let w;
    try { w = W.w(); } catch(e){ return null; }
    if (!w || typeof w !== 'object') return null;

    if (!w.fx24 || typeof w.fx24 !== 'object' || Array.isArray(w.fx24)) w.fx24 = {};
    const f = w.fx24;

    /* pending / last：必须显式补 null，否则 {} 这种空壳会一直缺键 */
    if (f.pending === undefined) f.pending = null;
    if (f.last === undefined) f.last = null;

    /* pending：只在同一天有效，跨天就当没选过 */
    if (f.pending !== undefined && f.pending !== null && typeof f.pending !== 'object') f.pending = null;
    if (f.pending){
      const p = f.pending;
      if (typeof p.id !== 'string') p.id = String(p.id == null ? '' : p.id);
      if (typeof p.kind !== 'string' || !p.kind) p.kind = 'npc';
      if (typeof p.sceneId !== 'string') p.sceneId = String(p.sceneId == null ? '' : p.sceneId);
      if (typeof p.hours !== 'string' || !p.hours) p.hours = 'morning';
      if (typeof p.day !== 'number' || !isFinite(p.day)) p.day = this.num(p.day, 0);
      if (!p.id || !p.sceneId) f.pending = null;
    }

    if (!f.picks || typeof f.picks !== 'object' || Array.isArray(f.picks)) f.picks = {};

    if (!f.chain || typeof f.chain !== 'object' || Array.isArray(f.chain)) f.chain = {};
    const c = f.chain;
    if (typeof c.id !== 'string') c.id = String(c.id == null ? '' : c.id);
    if (typeof c.n !== 'number' || !isFinite(c.n) || c.n < 0) c.n = this.num(c.n, 0);
    if (typeof c.lastDay !== 'number' || !isFinite(c.lastDay)) c.lastDay = this.num(c.lastDay, 0);

    if (f.last !== undefined && f.last !== null && typeof f.last !== 'object') f.last = null;

    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    ['branches','chains','coldShown'].forEach(k => {
      if (typeof f.stats[k] !== 'number' || !isFinite(f.stats[k])) f.stats[k] = 0;
    });
    return f;
  },

  /* =========================================================
     2. 岔路查表
     ---------------------------------------------------------
     先看专属（按出门段 id），再按 kind + hours 查通用池，
     最后退 any、退 npc.any。返回 null 表示这一段没岔路。
     ========================================================= */
  branchFor(sceneId, kind, hours){
    /* ★ meet() 返回的 sceneId 是「角色:段」形式（tianyi:tianyi_o1），
       而 FX24_BRANCH_SCENE 的键只有段 id（tianyi_o1）。
       两种都要认，否则专属岔路永远查不到，只剩通用池。 */
    const raw = String(sceneId || '');
    const sid = raw.indexOf(':') >= 0 ? raw.slice(raw.lastIndexOf(':') + 1) : raw;
    const sc = this.cfg('FX24_BRANCH_SCENE') || {};
    const own = sid ? sc[sid] : null;
    if (own && this.arr(own.opts).length){
      return { key:'scene:' + sid, source:'scene', q:String(own.q || ''), opts:this.arr(own.opts) };
    }
    const ge = this.cfg('FX24_BRANCH_GENERIC') || {};
    const want = String(kind || 'npc');
    /* 未知 kind 退 npc 池；key 要写实际用到的池子，不能沿用传入的 kind */
    const poolKind = ge[want] ? want : 'npc';
    const pool = ge[poolKind] || null;
    if (!pool) return null;
    const h = String(hours || 'morning');
    const g = pool[h] || pool.any || null;
    if (!g || !this.arr(g.opts).length) return null;
    return { key:'gen:' + poolKind + ':' + (pool[h] ? h : 'any'), source:'generic',
             q:String(g.q || ''), opts:this.arr(g.opts) };
  },

  /* =========================================================
     3. 门后：挂上岔路
     ---------------------------------------------------------
     由包装后的 FX23.meet 调用。只做四件事：
       1. 记 chain（同一个人连续出门 +1，换人重置）
       2. 空等次数按 coldDecay 递减（语气会慢慢回暖）
       3. 记 last（门口显示「上次」）
       4. 有岔路就落到 pending，没有就直接结算三日之约
     ========================================================= */
  arm(res){
    const f = this.ensure();
    if (!f) return null;
    const F23 = this.fx23();
    if (!F23 || !res || !res.ok || !res.id){ f.pending = null; return null; }

    const id = String(res.id);
    const kind = String(res.kind || 'npc');
    const scene = res.scene || {};
    const sceneId = String(res.sceneId || scene.id || '');
    const hours = String(scene.hours || 'morning');
    const today = this.day();

    /* 3.1 三日之约计数 */
    if (f.chain.id === id) f.chain.n = this.num(f.chain.n, 0) + 1;
    else { f.chain.id = id; f.chain.n = 1; }
    f.chain.lastDay = today;

    /* 3.2 空等递减（只动语气用的计数，不碰 stats.missed 累计展示） */
    const decay = Math.max(0, this.num((this.cfg('FX24_CFG') || {}).coldDecay, 1));
    if (decay > 0){
      try {
        const miss = f23Missed(F23, f, id);
        if (miss > 0) F23.ensure().missed[id] = Math.max(0, miss - decay);
      } catch(e){}
    }

    /* 3.3 「上次」 */
    f.last = { id:id, day:today, place:String(scene.place || '') };

    /* 3.4 岔路 */
    const b = this.branchFor(sceneId, kind, hours);
    if (!b){
      f.pending = null;
      this.settleChain(id, kind);      /* 没岔路也不能吞掉三日之约 */
      this.saveQuiet();
      return null;
    }
    f.pending = { id:id, kind:kind, sceneId:sceneId, hours:hours, day:today };
    this.saveQuiet();
    return f.pending;
  },

  /* 当前待选的岔路；跨天自动作废 */
  pendingBranch(){
    const f = this.ensure();
    if (!f || !f.pending) return null;
    const p = f.pending;
    const today = this.day();
    if (this.num(p.day, 0) !== today){
      f.pending = null;
      this._profile.pendingExpired++;
      return null;
    }
    const b = this.branchFor(p.sceneId, p.kind, p.hours);
    if (!b){ f.pending = null; return null; }
    return { id:p.id, kind:p.kind, sceneId:p.sceneId, hours:p.hours, day:p.day, branch:b };
  },

  /* =========================================================
     4. 选一个岔路
     ========================================================= */
  choose(optId){
    const f = this.ensure();
    const F23 = this.fx23();
    if (!f || !F23) return { ok:false, msg:'还没读档' };
    const p = this.pendingBranch();
    if (!p) return { ok:false, msg:this.text('already', '这一趟已经选过了。') };

    const oid = String(optId || '');
    const opt = p.branch.opts.filter(o => String(o.id) === oid)[0];
    if (!opt) return { ok:false, msg:this.text('already', '这一趟已经选过了。') };

    const id = String(p.id);
    const kind = String(p.kind);
    const lines = this.lines(opt.line);
    const got = [];

    /* 4.1 结尾剧情 */
    this.pushStory({
      key: 'fx24:' + p.sceneId + ':' + oid,
      priority: 12,
      title: this.text('branch_title', '岔路'),
      lines: lines.length ? lines : [this.text('branch_after', '走到这里，这一趟就算过完了。')],
      opts: { speaker:id, portraitId:id, badge:'岔路', kind:'outing' },
      id: id
    });

    /* 4.2 额外好感（≤8，addBond 内部还会再夹一次） */
    if (this.num(opt.gain, 0) > 0){
      try {
        const F15 = this.fx15();
        if (F15 && typeof F15.addBond === 'function') F15.addBond(id, kind, this.num(opt.gain, 0), 'branch');
      } catch(e){ console.error('[fx24 addBond]', e); }
    }

    /* 4.3 奖励（走 FX23 的发放器，happy/coins/stamina 同一套） */
    try {
      const arr = F23.giveReward(opt.reward);
      if (Array.isArray(arr)) arr.forEach(x => got.push(x));
    } catch(e){ console.error('[fx24 reward]', e); }

    /* 4.4 记账 */
    f.picks[String(p.sceneId)] = oid;
    if (f.stats) f.stats.branches = this.num(f.stats.branches, 0) + 1;
    this._profile.branches++;
    f.pending = null;

    /* 4.5 三日之约：第三次的岔路选完才收 */
    const chain = this.settleChain(id, kind);

    this.saveQuiet();
    return { ok:true, id:id, kind:kind, optId:oid, lines:lines, reward:got, chain:chain };
  },

  /* =========================================================
     5. 三日之约
     ---------------------------------------------------------
     连续跟同一个人出门满 chainLen 次就收。
     换人会重置，所以这是「连着三次」不是「累计三次」。
     ========================================================= */
  settleChain(id, kind){
    const f = this.ensure();
    if (!f) return { fired:false };
    const cfg = this.cfg('FX24_CFG') || {};
    const need = Math.max(1, this.num(cfg.chainLen, 3));
    if (String(f.chain.id) !== String(id)) return { fired:false };
    if (this.num(f.chain.n, 0) < need) return { fired:false };

    const map = this.cfg('FX24_CHAIN') || {};
    const def = map[String(kind)] || map.npc || null;
    if (!def) { f.chain.n = 0; return { fired:false }; }

    const lines = this.lines(def.lines);
    const title = String(def.title || this.text('chain_title', '第三次'));

    this.pushStory({
      key: 'fx24:chain:' + id + ':' + this.day(),
      priority: 11,
      title: title,
      lines: lines,
      opts: { speaker:String(id), portraitId:String(id), badge:'第三次', kind:'outing' },
      id: String(id)
    });

    /* 额外好感 + 收束奖励 */
    const extra = Math.max(0, Math.min(8, this.num(cfg.extraBond, 4)));
    if (extra > 0){
      try {
        const F15 = this.fx15();
        if (F15 && typeof F15.addBond === 'function') F15.addBond(String(id), kind, extra, 'chain');
      } catch(e){}
    }
    try {
      const F23 = this.fx23();
      if (F23 && typeof F23.giveReward === 'function') F23.giveReward(def.reward);
    } catch(e){}

    f.chain.n = 0;
    if (f.stats) f.stats.chains = this.num(f.stats.chains, 0) + 1;
    this._profile.chains++;
    return { fired:true, id:String(id), kind:kind, title:title, lines:lines, extra:extra };
  },

  /* =========================================================
     6. 冷淡语气
     ---------------------------------------------------------
     只换门口那句话，不动任何数值。
     空等 coldAfter 次升 1 级，最多 coldMax 级；成功出门一次降 coldDecay 级。
     ========================================================= */
  coldOf(id){
    const F23 = this.fx23();
    if (!F23) return 0;
    const cfg = this.cfg('FX24_CFG') || {};
    const after = Math.max(1, this.num(cfg.coldAfter, 2));
    const max = Math.max(0, this.num(cfg.coldMax, 2));
    /* 空等次数存在 FX23 的存档里（w.fx23.missed），不是 w.fx24 */
    let n = 0;
    try {
      const g = F23.ensure();
      n = (g && g.missed) ? this.num(g.missed[String(id)], 0) : 0;
    } catch(e){ n = 0; }
    if (n < after) return 0;
    return Math.min(max, n - after + 1);
  },

  coldText(id, level){
    const map = this.cfg('FX24_COLD') || {};
    const lv = Math.max(1, this.num(level, 1));
    const g = map[String(id)] || map.default || null;
    if (!g) return '';
    return String(g[lv] || g[1] || '');
  },

  /* =========================================================
     7. 门口附注：上次出门 / 待选岔路
     ========================================================= */
  lastOuting(){
    const f = this.ensure();
    if (!f || !f.last || !f.last.id) return null;
    return { id:String(f.last.id), day:this.num(f.last.day, 0), place:String(f.last.place || '') };
  },

  chainInfo(){
    const f = this.ensure();
    if (!f) return { id:'', n:0, need:3 };
    const cfg = this.cfg('FX24_CFG') || {};
    return { id:String(f.chain.id || ''), n:this.num(f.chain.n, 0), need:Math.max(1, this.num(cfg.chainLen, 3)) };
  },

  /* =========================================================
     8. 统一入队
     ========================================================= */
  pushStory(p){
    if (!p) return null;
    const F23 = this.fx23();
    if (F23 && typeof F23.pushStory === 'function'){
      try { return F23.pushStory(p); } catch(e){ console.error('[fx24 pushStory]', e); }
    }
    return null;
  },

  /* =========================================================
     9. 包装
     ========================================================= */
  patch(){
    const self = this;
    const F23 = this.fx23();
    if (!F23) return;

    if (typeof F23.meet === 'function' && !F23.meet._fx24Wrapped){
      const origMeet = F23.meet.bind(F23);
      const wrappedMeet = function(){
        const res = origMeet.apply(F23, arguments);
        try { self.arm(res); } catch(e){ console.error('[fx24 arm]', e); }
        return res;
      };
      wrappedMeet._fx24Wrapped = true;
      F23.meet = wrappedMeet;
      this._wrapped.push('FX23.meet');
    }

    if (typeof F23.doorState === 'function' && !F23.doorState._fx24Wrapped){
      const origDoor = F23.doorState.bind(F23);
      const wrappedDoor = function(){
        const st = origDoor.apply(F23, arguments);
        try {
          if (st && st.promise && st.promise.id){
            const lv = self.coldOf(st.promise.id);
            if (lv > 0){
              const t = self.coldText(st.promise.id, lv);
              if (t){ st.text = t; st.cold = lv; self._profile.coldShown++; }
            }
          }
        } catch(e){}
        return st;
      };
      wrappedDoor._fx24Wrapped = true;
      F23.doorState = wrappedDoor;
      this._wrapped.push('FX23.doorState');
    }
  },

  init(){
    try { this.patch(); } catch(e){ console.error('[fx24 patch]', e); }
  }
};

/* 小工具：读 FX23 存档里的空等次数，读不到就 0 */
function f23Missed(F23, f, id){
  try {
    const g = F23.ensure();
    if (!g || !g.missed) return 0;
    const v = Number(g.missed[String(id)]);
    return isFinite(v) ? v : 0;
  } catch(e){ return 0; }
}

FX24.init();
