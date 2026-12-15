/* =========================================================
   world21.js —— FX2.4 规则层（无 DOM）
   ---------------------------------------------------------
   1) 截获 FX14 的四段「出场事件」，改成待打招呼的登场演出
      —— 原来的 toastEvent 直接往 UI10 队列里塞，弹层被别的动作
         关掉后 _showing 永远卡 true，下一位出场就只入队不弹。
   2) 掩盖词表豁免：与菜名 / 物品名同字面的角色名不参与全文替换。
   3) 状态挂在 w.fx25，老档懒补默认值。
   ★ 玩法约束：不记录、不回显、不推导任何触发条件。
   ========================================================= */
'use strict';

const FX25 = {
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
  ensure(){
    const w = this.w();
    /* 无 World 时给一个一次性空壳，保证任何调用都不抛 */
    if (!w) return { greeted:{}, intros:{}, deferred:{}, queue:[], stats:{} };
    if (!w.fx25 || typeof w.fx25 !== 'object') w.fx25 = {};
    const f = w.fx25;
    /* ★ 空壳补键必须用 === undefined，别用 !== undefined（后者漏 null） */
    if (f.greeted === undefined || !f.greeted || typeof f.greeted !== 'object') f.greeted = {};
    if (f.intros === undefined || !f.intros || typeof f.intros !== 'object') f.intros = {};
    if (f.deferred === undefined || !f.deferred || typeof f.deferred !== 'object') f.deferred = {};
    if (f.queue === undefined || !Array.isArray(f.queue)) f.queue = [];
    if (f.stats === undefined || !f.stats || typeof f.stats !== 'object') f.stats = {};
    const S = f.stats;
    ['arrivals','greets','defers','replays','maskSkipped'].forEach(k => { if (S[k] === undefined) S[k] = 0; });
    return f;
  },
  cfg(k, dft){ const c = this.D().FX25_CFG || {}; return c[k] === undefined ? dft : c[k]; },
  defs(){ return this.D().FX25_ARRIVALS || {}; },
  arrivalOf(key){ return this.defs()[String(key || '')] || null; },
  text(k, dft){ const t = this.D().FX25_TEXTS || {}; return t[k] === undefined ? dft : t[k]; },

  /* ---------------- 一、出场事件截获 ---------------- */
  /* 只认这四个标记；其余（婚礼 / 八卦 / 歌姬 / 相册）原样放行 */
  keyOf(o){
    o = o || {};
    if (o.leaves) return 'fengge';
    const d = String(o.onDone || '');
    if (d === 'caibao') return 'caibao';
    if (d === 'yiluo') return 'yiluo';
    if (d === 'orange95') return 'orange95';
    return null;
  },
  patchToastEvent(){
    const F14 = (typeof FX14 !== 'undefined' && FX14) ? FX14 : null;
    if (!F14 || typeof F14.toastEvent !== 'function' || F14.toastEvent._fx25Wrapped) return false;
    const self = this;
    const orig = F14.toastEvent.bind(F14);
    const wrapped = function(title, lines, opts){
      const o = opts || {};
      const key = self.keyOf(o);
      if (!key) return orig(title, lines, o);
      const f = self.ensure();
      f.intros[key] = {
        title: String(title || ''),
        lines: (Array.isArray(lines) ? lines.slice() : [String(lines || '')]),
        opts: o
      };
      if (!f.greeted[key] && f.queue.indexOf(key) < 0){
        const max = self.cfg('maxQueue', 6);
        if (!max || f.queue.length < max) f.queue.push(key);
      }
      f.stats.arrivals = (f.stats.arrivals || 0) + 1;
      try { Hooks.fire('fx25Arrival', { key:key }); } catch(e){}
      return { ok:true, arrival:key };
    };
    wrapped._fx25Wrapped = true;
    F14.toastEvent = wrapped;
    return true;
  },

  /* ---------------- 二、登场队列 ---------------- */
  nextPending(){
    const f = this.ensure();
    const today = this.day();
    for (let i = 0; i < f.queue.length; i++){
      const k = String(f.queue[i] || '');
      if (!k || f.greeted[k]) continue;
      const d = Number(f.deferred[k] || 0);
      if (d && today <= d) continue;      /* 「待会儿」当天不再打扰 */
      return k;
    }
    return null;
  },
  introFor(key){
    key = String(key || '');
    const f = this.ensure();
    const saved = f.intros[key];
    const def = this.arrivalOf(key) || {};
    if (saved && Array.isArray(saved.lines) && saved.lines.length) return saved;
    return {
      title: def.title || this.text('introBadge', '初见'),
      lines: Array.isArray(def.intro) ? def.intro.slice() : [],
      opts: { speaker:def.speaker || '', emoji:def.emoji || '', badge:this.text('introBadge', '初见') }
    };
  },
  greet(key){
    key = String(key || '');
    if (!key) return null;
    const f = this.ensure();
    f.greeted[key] = true;
    f.queue = f.queue.filter(k => String(k) !== key);
    delete f.deferred[key];
    f.stats.greets = (f.stats.greets || 0) + 1;
    const p = this.introFor(key);
    try { Hooks.fire('fx25Intro', { key:key, payload:p }); } catch(e){}
    /* 落盘：打过招呼的演出不再重播 */
    try { if (typeof World !== 'undefined' && World && typeof World.refresh === 'function') World.refresh(); } catch(e){}
    return p;
  },
  defer(key){
    key = String(key || '');
    if (!key) return false;
    const f = this.ensure();
    f.deferred[key] = this.day();
    f.stats.defers = (f.stats.defers || 0) + 1;
    return true;
  },
  replay(key){
    key = String(key || '');
    const f = this.ensure();
    if (!key || !f.greeted[key]) return null;
    f.stats.replays = (f.stats.replays || 0) + 1;
    const p = this.introFor(key);
    try { Hooks.fire('fx25Intro', { key:key, payload:p, replay:true }); } catch(e){}
    return p;
  },
  greetedList(){
    const f = this.ensure();
    return Object.keys(f.greeted).filter(k => f.greeted[k] && this.arrivalOf(k));
  },
  /* 供林场卡判断：这个人到底在不在山谷里露过面 */
  isUnlocked(id){
    try {
      const F14 = (typeof FX14 !== 'undefined' && FX14) ? FX14 : null;
      if (!F14 || typeof F14.ensure !== 'function') return false;
      const g = F14.ensure();
      return !!(g && g.unlocked && g.unlocked[String(id)]);
    } catch(e){ return false; }
  },

  /* ---------------- 三、掩盖词表豁免 ----------------
     ui17 的 maskNames 会对整页每个文本节点做替换。角色名「菜包」
     和菜名「菜包」同字面，于是餐厅菜单、背包、toast 全被写成「……」。
     这里把与通用名词撞名的角色名从词表里剔掉；真正防剧透靠
     FX21.visible()（未解锁的人根本不进任何列表），不靠全文替换。 */
  nounSet(){
    const D = this.D(), set = {};
    const add = n => { if (n) set[String(n)] = 1; };
    ['DISHES','NEW_FOODS','CROPS','NEW_CROPS','TREES','RANCH_ANIMALS','FISH'].forEach(k => {
      const a = D[k];
      if (Array.isArray(a)) a.forEach(x => add(x && (x.name || x.n)));
    });
    const it = D.ITEMS;
    if (it && typeof it === 'object'){
      if (Array.isArray(it)) it.forEach(x => add(x && (x.name || x.n)));
      else Object.keys(it).forEach(k => { const v = it[k]; add(v && (v.name || v.n)); });
    }
    (D.FX25_COMMON_NOUNS || []).forEach(add);
    return set;
  },
  collidedEggNames(){
    const set = this.nounSet();
    return (this.D().FX14_NPCS || [])
      .map(n => String((n && n.name) || ''))
      .filter(n => !!set[n]);
  },
  filterNames(names){
    const set = this.nounSet();
    const collided = this.collidedEggNames();
    const list = Array.isArray(names) ? names : [];
    const out = list.filter(n => {
      const s = String(n || '');
      if (!s || set[s]) return false;
      /* 「菜包之神」含通用词「菜包」，也别拿去替换正文，
         否则菜包出场的初见台词会变成「奉……的意思」。 */
      for (let i = 0; i < collided.length; i++)
        if (collided[i] && s.indexOf(collided[i]) >= 0) return false;
      return true;
    });
    try { this.ensure().stats.maskSkipped += (list.length - out.length); } catch(e){}
    return out;
  },
  maskable(name){ return this.filterNames([name]).length > 0; },

  /* ---------------- 初始化 ---------------- */
  init(){
    this.patchToastEvent();
    const self = this;
    try { Hooks.on('loaded', () => { self.ensure(); }); } catch(e){}
    try { Hooks.on('newDay', () => { self.ensure(); }); } catch(e){}
  }
};

FX25.init();
