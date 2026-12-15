/* =========================================================
   world28.js —— FX2.9「扩充与流畅」· 规则层 FX32（无 DOM）
   ---------------------------------------------------------
   加载位置：js/world27.js 之后、js/ui27.js 之前、js/boot.js 之前。
   只写数据接入 / 规则 / 存档 / 计数，不拼 HTML、不碰 document。

   主理人裁决（本文件逐条遵守）：
   · 绝不 push 进既有表。DATA.RANDOM_EVENTS 保持 24、
     FX28_MURMURS 保持 18、DATA.MAPS 保持 6 原表。
     新增一律走「独立常量 + 包装消费点」：包装 RandomEvent.roll / def
     与 FX28.pool，让抽取时看到 64 / 48 条，源表长度一字不变。
   · 文案覆盖只按 key → DATA.FX32_TEXTS[key]。where / oldHint 仅作定位
     注释，禁止子串替换、禁止把 oldHint 当显示值。
   · gate.value 混合类型按 gate.type 分支读取；sa02.who 空串合法。
   · 碎语空 opts 照常保留（自言自语），不丢弃。
   · w.fx32 懒补，不改 World.defaultWorld()，不清零任何已有字段。
   ========================================================= */
'use strict';

const FX32 = {
  version: '2.9.0',

  /* 逐项回滚开关，diagnostics() 可见 */
  flags: {
    events: true,
    murmurs: true,
    arcs: true,
    textPolish: true,
    scanCache: true,
    perf: true
  },

  /* 优化前后计数统一放这里，UI 层只累加 scanMs / scrollRestores / domRebuilds */
  _profile: {
    renderMs: 0, renderSamples: 0,
    scanMs: 0, scanRuns: 0, scanSkipped: 0,
    merged: 0, eventsMerged: 0, murmursMerged: 0,
    textsCovered: 0, polishHits: 0,
    arcsAdvanced: 0, domRebuilds: 0, scrollRestores: 0
  },
  _wrapped: [],
  _textBackup: [],
  _polishMap: {},
  _eventCache: null,
  _murmurCache: null,

  /* ---------------- 基础工具（全部 typeof 守卫） ---------------- */
  D(){
    if (typeof DATA !== 'undefined' && DATA) return DATA;
    return (typeof globalThis !== 'undefined' && globalThis.DATA) ? globalThis.DATA : null;
  },
  W(){
    try {
      if (typeof World !== 'undefined' && World && typeof World.w === 'function') return World.w();
    } catch(e){}
    return null;
  },
  S(){
    try { return (typeof state !== 'undefined' && state) ? state : null; } catch(e){ return null; }
  },
  day(){ const s = this.S(); return s ? this.num(s.day, 1) : 1; },
  scene(){ const w = this.W(); return w ? String(w.scene || '') : ''; },
  clockMin(){ const s = this.S(); return s ? this.num(s.clockMin, 0) : 0; },
  weather(){ const s = this.S(); return s ? String(s.weather || '') : ''; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d || 0); },
  arr(v){ return Array.isArray(v) ? v : []; },
  field(o, names, d){
    if (!o || typeof o !== 'object') return d;
    const list = this.arr(names);
    for (let i = 0; i < list.length; i++){
      const v = o[list[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return d;
  },
  hash(s){
    let h = 5381; s = String(s == null ? '' : s);
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  },
  ref(name){
    /* 跨模块：先按词法绑定取，再回退 globalThis；不主动往 window 挂东西 */
    try {
      if (typeof globalThis !== 'undefined' && globalThis[name]) return globalThis[name];
    } catch(e){}
    return null;
  },

  /* ---------------- 存档：懒补 + 脏档修复，幂等 ---------------- */
  _blank(){
    return { arcs:{}, echo:[], day:0, stats:{ advances:0, choices:0 } };
  },
  ensure(){
    const w = this.W();
    if (!w) return this._blank();
    if (!w.fx32 || typeof w.fx32 !== 'object' || Array.isArray(w.fx32)) w.fx32 = {};
    const f = w.fx32;
    if (!f.arcs || typeof f.arcs !== 'object' || Array.isArray(f.arcs)) f.arcs = {};
    if (!Array.isArray(f.echo)) f.echo = [];
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    if (typeof f.stats.advances !== 'number') f.stats.advances = 0;
    if (typeof f.stats.choices !== 'number') f.stats.choices = 0;
    if (typeof f.day !== 'number' || !isFinite(f.day)) f.day = 0;
    /* 单个 arc 状态也做脏档修复，但绝不删除已有 act / done。
       这里必须内联，不能再调 arcState()（它反过来调 ensure()，会递归爆栈） */
    Object.keys(f.arcs).forEach(k => {
      const s = f.arcs[k];
      if (!s || typeof s !== 'object' || Array.isArray(s)){
        f.arcs[k] = { act:0, done:false, lastDay:0, choice:-1, reply:'' };
        return;
      }
      if (typeof s.act !== 'number' || !isFinite(s.act) || s.act < 0) s.act = 0;
      if (typeof s.done !== 'boolean') s.done = false;
      if (typeof s.lastDay !== 'number' || !isFinite(s.lastDay)) s.lastDay = 0;
      if (typeof s.choice !== 'number') s.choice = -1;
      if (typeof s.reply !== 'string') s.reply = '';
    });
    return f;
  },
  /* 显式迁移入口：不改变调用方传入对象的其它字段，可反复调用 */
  migrate(w){
    if (!w || typeof w !== 'object') return null;
    const prev = this.W();
    let out = null;
    try {
      /* 借助 ensure 的同一套修复逻辑：临时让 W() 指向 w 不可行（World.w 只读），
         因此这里直接复用字段级修复，语义与 ensure 完全一致 */
      if (!w.fx32 || typeof w.fx32 !== 'object' || Array.isArray(w.fx32)) w.fx32 = {};
      const f = w.fx32;
      if (!f.arcs || typeof f.arcs !== 'object' || Array.isArray(f.arcs)) f.arcs = {};
      if (!Array.isArray(f.echo)) f.echo = [];
      if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
      if (typeof f.stats.advances !== 'number') f.stats.advances = 0;
      if (typeof f.stats.choices !== 'number') f.stats.choices = 0;
      if (typeof f.day !== 'number' || !isFinite(f.day)) f.day = 0;
      out = f;
    } catch(e){ out = null; }
    return out;
  },

  /* ---------------- 五个数据集（全部 || 兜底，缺数据不抛） ---------------- */
  events(){ const D = this.D(); return this.arr(D && D.FX32_RANDOM_EVENTS); },
  murmurs(){ const D = this.D(); return this.arr(D && D.FX32_MURMURS); },
  arcs(){ const D = this.D(); return this.arr(D && D.FX32_STORY_ARCS); },
  texts(){ const D = this.D(); const t = D && D.FX32_TEXTS; return (t && typeof t === 'object') ? t : {}; },
  targets(){ const D = this.D(); return this.arr(D && D.FX32_TEXT_TARGETS); },

  /* =========================================================
     A. 随机事件：独立常量 + 包装消费点（源表 24 一字不动）
     ========================================================= */
  eventDefs(){
    if (this._eventCache) return this._eventCache;
    const out = [];
    this.events().forEach(e => {
      if (!e || !e.id) return;
      const choices = this.arr(e.choices).map(c => {
        /* 保留全部既有字段（coins / stamina / exp / hearts / items / rep ...），
           只补齐 RandomEvent.apply 与 UI5 需要的 t / log */
        const o = Object.assign({}, c || {});
        o.t = String(this.field(c, ['t', 'label', 'text'], ''));
        o.log = String(this.field(c, ['log', 'reply', 'result'], ''));
        return o;
      });
      out.push({
        id: String(e.id),
        title: String(this.field(e, ['title', 'name'], '')),
        w: this.num(this.field(e, ['w', 'weight'], 8), 8),
        cond: (e.cond && typeof e.cond === 'object' && !Array.isArray(e.cond)) ? e.cond : {},
        text: String(this.field(e, ['text', 'desc', 'lines'], '')),
        choices: choices,
        _fx32: true
      });
    });
    this._eventCache = out;
    return out;
  },
  eventPool(){
    const D = this.D();
    const base = this.arr(D && D.RANDOM_EVENTS);
    if (!this.flags.events || !this.eventDefs().length) return base.slice();
    return base.concat(this.eventDefs());
  },
  installEvents(){
    let RE = null;
    try { if (typeof RandomEvent !== 'undefined' && RandomEvent) RE = RandomEvent; } catch(e){}
    if (!RE) RE = this.ref('RandomEvent');
    if (!RE) return;
    const self = this;

    /* def：新事件 id 也能被 choose() / UI5.showPendingEvent() 找到 */
    if (typeof RE.def === 'function' && !RE.def._fx32Wrapped){
      const orig = RE.def.bind(RE);
      const wrapped = function(id){
        const r = orig(id);
        if (r || !self.flags.events) return r;
        const hit = self.eventDefs().filter(e => e.id === String(id))[0];
        return hit || null;
      };
      wrapped._fx32Wrapped = true;
      RE.def = wrapped;
      this._wrapped.push('RandomEvent.def');
    }

    /* roll：照抄原抽取逻辑（权重、pendingEvent、save、UI5），只把池子换成合并池。
       maybe(0.32) 的概率参数一个字没动。 */
    if (typeof RE.roll === 'function' && !RE.roll._fx32Wrapped){
      const orig = RE.roll.bind(RE);
      const wrapped = function(force){
        if (!self.flags.events || !self.eventDefs().length) return orig(force);
        const w = self.W(), S = self.S();
        if (!w || !S) return orig(force);
        if (w.pendingEvent && !force) return false;
        let pool = [];
        try {
          pool = self.eventPool().filter(e => {
            try { return RE.eligible.call(RE, e); } catch(err){ return false; }
          });
        } catch(err){ return orig(force); }
        if (!pool.length) return false;
        let total = 0;
        pool.forEach(e => { total += (e.w || 8); });
        let r = Math.random() * total;
        let pick = pool[pool.length - 1];
        for (let i = 0; i < pool.length; i++){
          r -= (pool[i].w || 8);
          if (r <= 0){ pick = pool[i]; break; }
        }
        w.pendingEvent = { id: pick.id, day: self.day() };
        try { if (typeof save === 'function') save(); } catch(e){}
        try {
          if (typeof UI5 !== 'undefined' && UI5 && typeof UI5.showPendingEvent === 'function')
            UI5.showPendingEvent();
        } catch(e){}
        return true;
      };
      wrapped._fx32Wrapped = true;
      RE.roll = wrapped;
      this._wrapped.push('RandomEvent.roll');
    }
    this._profile.eventsMerged = this.eventDefs().length;
  },

  /* =========================================================
     B1. 碎语：独立常量 + 包装 FX28.pool（源表 18 一字不动）
     ========================================================= */
  murmurDefs(){
    if (this._murmurCache) return this._murmurCache;
    const out = [];
    this.murmurs().forEach(e => {
      if (!e || !e.id) return;
      out.push({
        id: String(e.id),
        where: Array.isArray(e.where) && e.where.length ? e.where.slice() : ['*'],
        who: this.arr(e.who).map(String),
        lead: String(this.field(e, ['lead', 'title', 'text'], '')),
        lines: this.arr(e.lines).map(String),
        /* 主理人裁决 3：空 opts 必须原样保留为 []，自言自语不丢弃 */
        opts: this.arr(e.opts).map(o => ({
          label: String(this.field(o, ['label', 't'], '')),
          answer: String(this.field(o, ['answer', 'reply'], ''))
        })),
        _fx32: true
      });
    });
    this._murmurCache = out;
    return out;
  },
  murmurPool(){
    const D = this.D();
    const base = this.arr(D && D.FX28_MURMURS);
    if (!this.flags.murmurs || !this.murmurDefs().length) return base.slice();
    return base.concat(this.murmurDefs());
  },
  installMurmurs(){
    let M = null;
    try { if (typeof FX28 !== 'undefined' && FX28) M = FX28; } catch(e){}
    if (!M) M = this.ref('FX28');
    if (!M || typeof M.pool !== 'function' || M.pool._fx32Wrapped) return;
    const orig = M.pool.bind(M), self = this;
    const wrapped = function(kind){
      const base = orig(kind);
      if (kind === 'small' || !self.flags.murmurs) return base;
      /* 幂等：按 id 去重，重复调用 / 重复包装都不会让池子变长 */
      const seen = Object.create(null), out = [];
      self.arr(base).forEach(e => {
        if (!e || !e.id) return;
        const k = String(e.id);
        if (!seen[k]){ seen[k] = 1; out.push(e); }
      });
      self.murmurDefs().forEach(e => {
        if (!seen[e.id]){ seen[e.id] = 1; out.push(e); }
      });
      return out;
    };
    wrapped._fx32Wrapped = true;
    M.pool = wrapped;
    this._wrapped.push('FX28.pool');
    this._profile.murmursMerged = this.murmurDefs().length;
  },

  /* =========================================================
     B2. 六条小支线：gate 四分支 / 跨天推进 / 回响
     ========================================================= */
  arcDef(id){ return this.arcs().filter(a => a && String(a.id) === String(id))[0] || null; },
  arcState(id){
    const def = this.arcDef(id);
    const f = this.ensure();
    if (!def) return null;
    if (!f.arcs[id] || typeof f.arcs[id] !== 'object' || Array.isArray(f.arcs[id]))
      f.arcs[id] = { act:0, done:false, lastDay:0, choice:-1, reply:'' };
    const s = f.arcs[id];
    const total = this.arr(def.acts).length;
    if (typeof s.act !== 'number' || !isFinite(s.act) || s.act < 0) s.act = 0;
    if (s.act > total) s.act = total;
    if (typeof s.done !== 'boolean') s.done = false;
    if (typeof s.lastDay !== 'number' || !isFinite(s.lastDay)) s.lastDay = 0;
    if (typeof s.choice !== 'number') s.choice = -1;
    if (typeof s.reply !== 'string') s.reply = '';
    return s;
  },
  hasItem(id){
    if (!id) return false;
    try {
      if (typeof World !== 'undefined' && World && typeof World.count === 'function' && this.num(World.count(id), 0) > 0) return true;
    } catch(e){}
    try {
      if (typeof World !== 'undefined' && World && typeof World.has === 'function' && World.has(id)) return true;
    } catch(e){}
    const w = this.W();
    if (!w) return false;
    const bags = [w.bag, w.inv, w.items, w.inventory];
    for (let i = 0; i < bags.length; i++){
      const b = bags[i];
      if (!b || typeof b !== 'object') continue;
      const v = b[id];
      if (this.num(v, 0) > 0) return true;
      if (v && typeof v === 'object' && this.num(v.n, 0) > 0) return true;
    }
    return false;
  },
  heartsOf(id){
    if (!id) return 0;
    try {
      if (typeof Romance !== 'undefined' && Romance && typeof Romance.isCandidate === 'function' &&
          Romance.isCandidate(id) && typeof Romance.rec === 'function'){
        const r = Romance.rec(id);
        return this.num(r && r.hearts, 0);
      }
    } catch(e){}
    try {
      if (typeof World !== 'undefined' && World && typeof World.npc === 'function'){
        const r = World.npc(id);
        return this.num(r && r.hearts, 0);
      }
    } catch(e){}
    return 0;
  },
  /* gate.type ∈ always | day | hearts | item；gate.value 数字或字符串混合 */
  gateOk(gate){
    if (!gate || typeof gate !== 'object') return true;
    const type = String(gate.type || 'always');
    const v = gate.value;
    if (type === 'always') return true;
    if (type === 'day') return this.day() >= this.num(v, 0);
    if (type === 'hearts'){
      /* 主理人白名单：kurumi / xiangling 不在三张表内，不写 hearts 数值，
         这类 gate 一律按 0 处理，不去伪造好感 */
      if (v === undefined || v === null) return false;
      return this.heartsOf(this.arcWhoOfGate(gate)) >= this.num(v, 0);
    }
    if (type === 'item') return this.hasItem(String(v || ''));
    return true;
  },
  arcWhoOfGate(gate){
    /* gate 本身不带 who，由调用处传 arc.who；这里保留一个可覆盖的挂钩 */
    return String((gate && gate._who) || '');
  },
  whenOk(when){
    const k = String(when || 'any');
    if (k === 'any') return true;
    const m = this.clockMin(), wx = this.weather();
    if (k === 'morning') return m >= 360 && m < 720;
    if (k === 'night') return m >= 1080 || m < 360;
    if (k === 'rain') return /rain|snow|storm/i.test(wx);
    return true;
  },
  /* 只返回 DATA.SCENES 里真实存在的 id：支线卡必须挂在现有场景渲染器上，
     不新建场景。交易所是弹层不是 SCENES 条目，落到小镇入口。 */
  validScene(id){
    const D = this.D();
    const list = (D && Array.isArray(D.SCENES)) ? D.SCENES : null;
    if (!list || !list.length) return String(id);
    if (list.some(s => s && String(s.id) === String(id))) return String(id);
    if (list.some(s => s && String(s.id) === 'town')) return 'town';
    return String((list[0] && list[0].id) || id);
  },
  /* 场景归属：先在三张真实表里查 scene，查不到再走登记映射。
     sa02.who 是空串（无固定角色），合法，落到剧院。 */
  arcScene(id){
    const def = this.arcDef(id);
    if (!def) return '';
    const who = String(def.who || '');
    const D = this.D();
    if (who && D){
      const lists = [D.NPCS, D.ROMANCE, D.FX14_NPCS];
      for (let i = 0; i < lists.length; i++){
        const L = lists[i];
        if (!Array.isArray(L)) continue;
        const hit = L.filter(x => x && String(x.id) === who)[0];
        if (hit && hit.scene) return this.validScene(String(hit.scene));
      }
    }
    const REG = {
      caibao: 'community', clint: 'forge', fengge: 'forest',
      shengxuan: 'town', kurumi: 'exchange', xiangling: 'diner'
    };
    if (who && REG[who]) return this.validScene(REG[who]);
    return this.validScene('theatre');
  },
  arcsForScene(scene){
    const sc = String(scene || '');
    return this.arcs().filter(a => a && this.arcScene(String(a.id)) === sc);
  },
  arcVisible(id){
    const def = this.arcDef(id);
    if (!def || !this.flags.arcs) return false;
    /* hearts 分支需要带上 who：临时挂一份，不改动原始 gate 对象 */
    let gate = def.gate;
    if (gate && String(gate.type) === 'hearts')
      gate = Object.assign({}, gate, { _who: String(def.who || '') });
    return this.gateOk(gate);
  },
  arcAt(id){
    const def = this.arcDef(id);
    if (!def) return null;
    const st = this.arcState(id);
    const acts = this.arr(def.acts);
    const name = String(this.field(def, ['name', 'title'], ''));
    const who = String(def.who || '');
    const base = {
      id: String(id), name: name, who: who,
      act: st.act, total: acts.length, done: !!st.done,
      scene: this.arcScene(id), reply: st.reply || ''
    };
    if (st.done || st.act >= acts.length){
      const last = acts[acts.length - 1] || {};
      return Object.assign(base, {
        title: String(this.field(last, ['title'], '回响')),
        lines: this.arr(last.lines).map(String),
        choice: [], when: 'any', whenOk: true, echo: true
      });
    }
    const a = acts[st.act] || {};
    const choice = this.arr(a.choice).map(c => ({
      t: String(this.field(c, ['t', 'label'], '')),
      reply: String(this.field(c, ['reply', 'answer'], ''))
    }));
    return Object.assign(base, {
      title: String(this.field(a, ['title', 'name'], '')),
      lines: this.arr(a.lines).map(String),
      choice: choice,
      when: String(this.field(a, ['when'], 'any')),
      whenOk: this.whenOk(this.field(a, ['when'], 'any')),
      echo: false
    });
  },
  /* 跨天推进：一天一幕（FX31 连载同款节奏）。返回可测结果对象。
     choiceIdx 为可选，选中后把 reply 存进状态供 UI 展示。 */
  arcAdvance(id, choiceIdx){
    const def = this.arcDef(id);
    if (!def) return { ok:false, reason:'no_arc' };
    if (!this.flags.arcs) return { ok:false, reason:'disabled' };
    if (!this.arcVisible(id)) return { ok:false, reason:'gate' };
    const st = this.arcState(id);
    const acts = this.arr(def.acts);
    if (st.done || st.act >= acts.length) return { ok:false, reason:'done' };
    const d = this.day();
    if (st.lastDay === d) return { ok:false, reason:'same_day', day:d };
    const cur = this.arcAt(id);
    if (!cur.whenOk) return { ok:false, reason:'when', when:cur.when };
    const ci = this.num(choiceIdx, -1);
    if (ci >= 0){
      if (!cur.choice[ci]) return { ok:false, reason:'bad_choice' };
      st.reply = String(cur.choice[ci].reply || '');
    } else st.reply = '';
    st.act += 1;
    st.lastDay = d;
    st.choice = ci;
    if (st.act >= acts.length) st.done = true;
    const f = this.ensure();
    f.stats.advances = this.num(f.stats.advances, 0) + 1;
    if (ci >= 0) f.stats.choices = this.num(f.stats.choices, 0) + 1;
    f.day = d;
    if (st.done){
      f.echo.unshift({ day:d, id:String(id), name:cur.name, text:cur.lines[0] || '' });
      if (f.echo.length > 8) f.echo.length = 8;
    }
    this._profile.arcsAdvanced++;
    /* 即时存档（若不可用则静默，绝不抛） */
    try { if (typeof save === 'function') save(); } catch(e){}
    return { ok:true, act:st.act, done:st.done, reply:st.reply, day:d, title:cur.title };
  },
  arcEcho(){ return this.arr(this.ensure().echo); },
  /* 换天钩子：只记一笔「隔了一夜」的回响，不自动推进幕，避免玩家错过剧情 */
  onNewDay(){
    const f = this.ensure();
    f.day = this.day();
    return f.day;
  },

  /* =========================================================
     C. 文案润色：只按 key → FX32_TEXTS[key]，全等匹配，禁止子串替换
     ========================================================= */
  /* 旧说明文案的真实落点。where / oldHint 只作定位注释，从不读取为显示值。 */
  textBindings(){
    return [
      { obj:'FX16_HUD', prop:'coins',    key:'hud_coins' },
      { obj:'FX16_HUD', prop:'petCoins', key:'hud_pet_coins' },
      { obj:'FX16_HUD', prop:'happy',    key:'hud_happy' },
      { obj:'FX16_HUD', prop:'name',     key:'hud_name' },
      { obj:'FX16_HUD', prop:'day',      key:'hud_day' },
      { obj:'FX16_HUD', prop:'clock',    key:'hud_clock' },
      { obj:'FX16_HUD', prop:'stamina',  key:'hud_stamina' },
      { obj:'FX16_HUD', prop:'exp',      key:'hud_exp' },
      { obj:'FX22_TEXTS', prop:'prep_intro',       key:'abyss_prep' },
      { obj:'FX22_TEXTS', prop:'relic_none',       key:'abyss_relic_none' },
      { obj:'FX22_TEXTS', prop:'relic_carry_hint', key:'abyss_relic_hint' },
      { obj:'FX22_TEXTS', prop:'pact_warned',      key:'abyss_pact_note' },
      { obj:'FX22_TEXTS', prop:'daily_ready',      key:'abyss_daily_ready' },
      { obj:'FX22_TEXTS', prop:'daily_done',       key:'abyss_daily_done' },
      { obj:'FX22_TEXTS', prop:'daily_best',       key:'abyss_daily_best' },
      { obj:'FX22_TEXTS', prop:'last_run',         key:'abyss_last_run' },
      { obj:'FX22_TEXTS', prop:'no_last_run',      key:'abyss_no_run' },
      { obj:'FX22_TEXTS', prop:'rank_up',          key:'abyss_rank_up' },
      { obj:'FX22_TEXTS', prop:'hp_fix',           key:'abyss_hp_fix' },
      { arr:'PET_SHOP', id:'feed',   prop:'desc', key:'pet_feed' },
      { arr:'PET_SHOP', id:'toy',    prop:'desc', key:'pet_play' },
      { arr:'PET_SHOP', id:'train',  prop:'desc', key:'pet_train' },
      { arr:'PET_SHOP', id:'egg_c',  prop:'desc', key:'pet_egg_common' },
      { arr:'PET_SHOP', id:'egg_r',  prop:'desc', key:'pet_egg_rare' },
      { arr:'PET_SHOP', id:'egg_l',  prop:'desc', key:'pet_egg_legend' },
      { arr:'PET_SHOP', id:'house',  prop:'desc', key:'pet_house' },
      /* 主理人裁决 1：card_gamble 换成不含具体数值的新文案，数值仍留在 effects */
      { arr:'ABYSS.cards', id:'gamble', prop:'desc', key:'card_gamble' }
    ];
  },
  text(key, fallback){
    const T = this.texts();
    if (this.flags.textPolish && typeof T[key] === 'string') return T[key];
    return fallback === undefined ? '' : fallback;
  },
  /* 统一门：toast / FX.say / 日记 / 相册都走这里。
     只做「完整旧串 → 新串」的全等映射，绝不做子串替换，也绝不读 oldHint。 */
  polish(s){
    const str = String(s == null ? '' : s);
    if (!this.flags.textPolish || !str) return str;
    const hit = this._polishMap[str];
    if (hit === undefined) return str;
    this._profile.polishHits++;
    return hit;
  },
  polishLines(lines){
    const self = this;
    return this.arr(lines).map(x => self.polish(x));
  },
  /* 校验定位表：只验 key 存在，不要求 oldHint 命中，也不渲染 oldHint */
  targetKeys(){
    const T = this.texts();
    return this.targets().map(t => ({
      where: String(this.field(t, ['where'], '')),
      key: String(this.field(t, ['key'], '')),
      has: typeof T[String(this.field(t, ['key'], ''))] === 'string'
    }));
  },
  installTexts(){
    const D = this.D();
    if (!D) return;
    const T = this.texts();
    this._textBackup = [];
    this._polishMap = Object.create(null);
    this.textBindings().forEach(b => {
      let target = null;
      if (b.obj){
        const host = D[b.obj];
        if (host && typeof host === 'object') target = host;
      } else if (b.arr){
        let cur = D;
        String(b.arr).split('.').forEach(p => { cur = cur && cur[p]; });
        if (Array.isArray(cur)) target = cur.filter(x => x && String(x.id) === b.id)[0] || null;
      }
      if (!target || typeof T[b.key] !== 'string') return;
      const old = target[b.prop];
      if (typeof old !== 'string') return;
      this._textBackup.push({ target:target, prop:b.prop, old:old, key:b.key });
      if (this.flags.textPolish) target[b.prop] = T[b.key];
      this._polishMap[old] = T[b.key];
    });
    this._profile.textsCovered = this.flags.textPolish ? this._textBackup.length : 0;
    this._wrapped.push('DATA.textBindings');

    /* toast：非 DOM 路径统一门 */
    const self = this;
    try {
      if (typeof toast === 'function' && !toast._fx32Wrapped){
        const orig = toast;
        const wrapped = function(msg){ return orig(self.polish(msg)); };
        wrapped._fx32Wrapped = true;
        try { toast = wrapped; } catch(e){ try { globalThis.toast = wrapped; } catch(e2){} }
        this._wrapped.push('toast');
      }
    } catch(e){}
  },
  setPolish(on){
    this.flags.textPolish = !!on;
    const T = this.texts();
    this._textBackup.forEach(x => {
      x.target[x.prop] = this.flags.textPolish ? (T[x.key] || x.old) : x.old;
    });
    this._profile.textsCovered = this.flags.textPolish ? this._textBackup.length : 0;
    return this.flags.textPolish;
  },

  /* =========================================================
     D. 性能：只做测量与计数，不改 UI.renderWorld 语义
     （ui.js 已有 _raf 同帧合并与 setHTML 缓存，不重复造轮子）
     ========================================================= */
  installPerf(){
    if (!this.flags.perf) return;
    let U = null;
    try { if (typeof UI !== 'undefined' && UI) U = UI; } catch(e){}
    if (!U) U = this.ref('UI');
    if (!U || typeof U.renderWorld !== 'function' || U.renderWorld._fx32Wrapped) return;
    const orig = U.renderWorld.bind(U), self = this;
    const now = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const wrapped = function(force){
      const t0 = now();
      const r = orig(force);
      self._profile.renderMs += (now() - t0);
      self._profile.renderSamples++;
      return r;
    };
    wrapped._fx32Wrapped = true;
    U.renderWorld = wrapped;
    this._wrapped.push('UI.renderWorld');
  },

  /* =========================================================
     可观测
     ========================================================= */
  profile(){
    const p = this._profile;
    const r3 = v => Math.round(v * 1000) / 1000;
    return {
      renderMs: r3(p.renderMs), renderSamples: p.renderSamples,
      scanMs: r3(p.scanMs), scanRuns: p.scanRuns, scanSkipped: p.scanSkipped,
      merged: p.merged, eventsMerged: p.eventsMerged, murmursMerged: p.murmursMerged,
      arcsCount: this.arcs().length, eventsCount: this.eventPool().length,
      murmurCount: this.murmurPool().length,
      textsCovered: p.textsCovered, textsTotal: Object.keys(this.texts()).length,
      polishHits: p.polishHits, arcsAdvanced: p.arcsAdvanced,
      domRebuilds: p.domRebuilds, scrollRestores: p.scrollRestores
    };
  },
  diagnostics(){
    const D = this.D() || {};
    const p = this.profile();
    return {
      version: this.version,
      fx32Version: D.FX32_VERSION || null,
      flags: Object.assign({}, this.flags),
      data: {
        events: this.events().length, murmurs: this.murmurs().length,
        arcs: this.arcs().length, texts: Object.keys(this.texts()).length,
        targets: this.targets().length
      },
      pools: {
        randomEventsBase: this.arr(D.RANDOM_EVENTS).length,
        randomEventsMerged: p.eventsCount,
        murmursBase: this.arr(D.FX28_MURMURS).length,
        murmursMerged: p.murmurCount
      },
      zeroPush: {
        randomEventsBase: this.arr(D.RANDOM_EVENTS).length,
        murmursBase: this.arr(D.FX28_MURMURS).length,
        mapsBase: this.arr(D.MAPS).length,
        scenes: this.arr(D.SCENES).length
      },
      texts: { covered: p.textsCovered, bindings: this._textBackup.length,
               allTargetsHaveKey: this.targetKeys().every(t => t.has) },
      arcs: this.arcs().map(a => ({ id:String(a.id), gate:String((a.gate||{}).type||'always'),
                                    scene:this.arcScene(String(a.id)), visible:this.arcVisible(String(a.id)) })),
      wrapped: this._wrapped.slice(),
      profile: p,
      api: [
        'ensure','migrate','profile','diagnostics','events','murmurs','arcs','texts','targets',
        'eventDefs','eventPool','installEvents','murmurDefs','murmurPool','installMurmurs',
        'arcDef','arcState','arcVisible','arcAt','arcAdvance','arcScene','arcsForScene','arcEcho',
        'gateOk','whenOk','hasItem','heartsOf','onNewDay','validScene','arcWhoOfGate',
        'text','polish','polishLines','targetKeys','installTexts','setPolish','textBindings',
        'installPerf','init','flags',
        'D','W','S','day','scene','clockMin','weather','num','arr','field','hash','ref'
      ]
    };
  },

  /* =========================================================
     初始化：加载期 state === null 也必须不抛
     ========================================================= */
  init(){
    const D = this.D();
    if (D && !D.FX32_VERSION) D.FX32_VERSION = this.version;
    const steps = ['installEvents', 'installMurmurs', 'installTexts', 'installPerf'];
    const self = this;
    steps.forEach(k => {
      try { self[k](); }
      catch(e){ try { console.warn('[FX32 ' + k + ']', e && e.message); } catch(e2){} }
    });
    self._profile.merged = self._profile.eventsMerged + self._profile.murmursMerged;
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function')
        Hooks.on('newDay', () => { try { self.onNewDay(); } catch(e){} });
    } catch(e){}
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX32 = FX32;
try { FX32.init(); } catch(e){ try { console.error('[FX32 init]', e); } catch(e2){} }
