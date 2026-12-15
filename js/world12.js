/* =========================================================
   world12.js —— FX1.5 规则层（无 DOM 渲染 / 全增量包装）
   ---------------------------------------------------------
   加载位置：js/ui10.js 之后、js/boot.js 之前；且必须在 ui12.js 之前。
   本文件不改动任何旧文件，只做三件事：
     1) 懒补存档 w.fx15（绝不碰 World.defaultWorld）
     2) 运行时包装既有函数（好感门槛 / 婚礼 / 性能优化）
     3) 通过 Hooks 把「要展示什么」交给 ui12.js，规则层不拼界面

   分层说明：本文件不含任何 HTML 拼接与 UI 渲染；仅 fastType /
   scheduleRender / softLeaves 三个性能工具会接触 DOM，全部带
   typeof document 守卫，且在加载期不执行。
   ========================================================= */
'use strict';

const FX15 = {
  version: '1.5.0',

  /* 功能开关：diagnostics() 可见，主理人可一键关掉单项降级 */
  flags: {
    affinityGate: true,
    wrappedRomance: false,
    wrappedDiva: false,
    wrappedFx14Aff: false,
    wrappedWedding: false,
    wrappedTypewriter: false,
    wrappedRenderWorld: false,
    wrappedLeaves: false,
    renderThrottle: true,
    fastType: true,
    leafDegrade: true,
    storyQueue: true
  },

  /* 性能与流程计数，供 FX15.profile() / 回归测试断言 */
  _profile: {
    heartCalls: { npc:0, diva:0, egg:0, xiangling:0 },
    bondByKind: { npc:0, diva:0, egg:0, xiangling:0 },
    bondCalls: 0,
    renderHookCalls: 0,
    playerWeddings: 0,
    ptsAccumulated: 0,
    heartsGranted: 0,
    storiesQueued: 0,
    storyDeduped: 0,
    typeCalls: 0,
    typeTimers: 0,
    domScansAvoided: 0,
    renderCalls: 0,
    renderMerged: 0,
    renderExecuted: 0,
    leavesDegraded: 0,
    fpsSampled: 0
  },

  /* 打字机运行中的 root 缓存：替代每次 document.querySelectorAll('.fx-running') */
  _typeRoots: [],
  /* 渲染合并窗口 */
  _frameOpen: false,
  _pendingRender: false,
  _pendingForce: false,
  _renderInternal: false,
  _renderScheduled: false,
  _origRenderWorld: null,
  /* 避免 grantHeart 调回 orig 时二次进入相处值逻辑 */
  _bypass: false,
  /* 统一事件队列 */
  storyQueue: [],
  _storyShowing: false,
  _storyCurrent: null,
  _fps: 60,

  /* =========================================================
     0. 环境守卫：顶层 const 不挂在 window 上，只能用 typeof 判定
     ========================================================= */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  ui(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  fx(){ return (typeof FX !== 'undefined' && FX) ? FX : null; },
  fx14(){ return (typeof FX14 !== 'undefined' && FX14) ? FX14 : null; },
  world(){ return (typeof World !== 'undefined' && World) ? World : null; },
  hooks(){ return (typeof Hooks !== 'undefined' && Hooks) ? Hooks : null; },
  portrait15(){
    if (typeof Portrait15 !== 'undefined' && Portrait15) return Portrait15;
    /* art-director 的 portrait15.js 还会挂 window / globalThis，双重保险 */
    try {
      if (typeof window !== 'undefined' && window.Portrait15) return window.Portrait15;
      if (typeof globalThis !== 'undefined' && globalThis.Portrait15) return globalThis.Portrait15;
    } catch(e){}
    return null;
  },
  portrait14(){ return (typeof Portrait14 !== 'undefined' && Portrait14) ? Portrait14 : null; },
  today(){
    return (typeof todayStr === 'function') ? todayStr() :
      (new Date().getFullYear() + '-' + (new Date().getMonth()+1) + '-' + new Date().getDate());
  },
  day(){ return (typeof state !== 'undefined' && state) ? (Number(state.day) || 0) : 0; },
  /* 相处值的「今天」：歌姬跟剧院共用游戏内日历（Diva.dayKey），
     其它角色仍按现实日。只统一歌姬这一条链，不动全站社交节奏。 */
  bondDay(kind){
    if (String(kind || '') === 'diva' && typeof Diva !== 'undefined' && Diva &&
        typeof Diva.dayKey === 'function'){
      try { return Diva.dayKey(); } catch(e){}
    }
    return this.today();
  },
  text(key, fallback){
    const D = this.data();
    const T = D && D.FX15_TEXTS;
    return (T && T[key]) ? String(T[key]) : (fallback || '');
  },
  cfg(name){
    const D = this.data();
    return (D && D[name]) ? D[name] : null;
  },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : d; },
  toast(msg){ try { if (typeof toast === 'function') toast(msg); } catch(e){} },
  sound(name){ try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play(name); } catch(e){} },
  saveNow(){ try { if (typeof save === 'function') save(); } catch(e){} },
  saveQuiet(){
    try { if (typeof saveSoon === 'function'){ saveSoon(); return; } } catch(e){}
    this.saveNow();
  },
  fire(name, payload){ const H = this.hooks(); if (H) H.fire(name, payload || {}); },

  /* =========================================================
     1. 存档：懒补。老档没有 fx15 也能直接跑，绝不改 defaultWorld
     ========================================================= */
  ensure(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;   /* 加载期 state === null */
    let w;
    try { w = W.w(); } catch(e){ return null; }
    if (!w || typeof w !== 'object') return null;
    if (!w.fx15 || typeof w.fx15 !== 'object') w.fx15 = {};
    const f = w.fx15;
    const def = {
      bonds: {},
      xiangling: { aff:0, hearts:0, pending:null, seen:[], lastChatDay:'', lastDateDay:'' },
      wedding: { invitedDay:0, accepted:false, declined:false, joined:false,
                 ceremonyDone:false, rewardGiven:false, reminderDay:0 },
      relationsSeen: {},
      stats: { hearts:0, stories:0, bonds:0 }
    };
    Object.keys(def).forEach(k => { if (f[k] === undefined) f[k] = def[k]; });
    if (!f.bonds || typeof f.bonds !== 'object') f.bonds = {};
    if (!f.xiangling || typeof f.xiangling !== 'object') f.xiangling = def.xiangling;
    if (!f.wedding || typeof f.wedding !== 'object') f.wedding = def.wedding;
    if (!f.relationsSeen || typeof f.relationsSeen !== 'object') f.relationsSeen = {};
    if (!f.stats || typeof f.stats !== 'object') f.stats = def.stats;
    if (!Array.isArray(f.xiangling.seen)) f.xiangling.seen = [];
    return f;
  },
  xiangling(){
    const f = this.ensure();
    if (!f) return { aff:0, hearts:0, pending:null, seen:[], lastChatDay:'', lastDateDay:'', _transient:true };
    return f.xiangling;
  },
  wedding(){
    const f = this.ensure();
    if (!f) return { invitedDay:0, accepted:false, declined:false, joined:false,
                     ceremonyDone:false, rewardGiven:false, reminderDay:0, _transient:true };
    return f.wedding;
  },
  xianglingCfg(){
    return this.cfg('FX15_XIANGLING') ||
      { id:'xiangling', name:'香菱', emoji:'🍳', color:'#E8792B', role:'chef',
        bio:'', greet:[], daily:[], dates:[], loveFoods:[], chefLines:[] };
  },
  restaurantCfg(){
    return this.cfg('FX15_RESTAURANT') ||
      { name:'星洛谷餐厅', desc:'谷口那间空屋改的，灶台自己砌，后院种着辣椒。',
        menuNote:'菜单每天换一页。', caibaoJoin:[], chefNote:'' };
  },
  weddingCfg(){ return this.cfg('FX15_WEDDING_INVITE') || null; },
  affinityCfg(){
    const c = this.cfg('FX15_AFFINITY') || {};
    return {
      needPerHeart: Math.max(1, this.num(c.needPerHeart, 4)),
      crossDay: Math.max(0, this.num(c.crossDay, 1)),
      minInteractions: Math.max(1, this.num(c.minInteractions, 3)),
      label: String(c.label || '相处值'),
      desc: String(c.desc || '')
    };
  },

  /* =========================================================
     2. 立绘 / 图标：Portrait15 优先，回落 Portrait14，再回落 emoji
        （art-director 的 Portrait15 可能晚落地，全部 try/catch）
     ========================================================= */
  portrait(id, opts){
    opts = opts || { label:false };
    const P15 = this.portrait15();
    if (P15 && typeof P15.frame === 'function'){
      try { const s = P15.frame(id, opts); if (s) return s; } catch(e){}
    }
    const P14 = this.portrait14();
    /* Portrait14.cfg 只有 15 个角色；未知 id（如 xiangling）直接回落会把英文 id 显示给玩家 */
    if (P14 && typeof P14.frame === 'function' && P14.cfg && P14.cfg[id]){
      try { return P14.frame(id, opts); } catch(e){}
    }
    /* 极简中文兜底：既不留空帧，也绝不暴露英文 id */
    const nm = this.displayName(id, ''), em = this.displayEmoji(id, '');
    return '<div class="fx15-pt-fallback" role="img" aria-label="' + this.esc(nm) + '">' +
      '<span class="fx15-pt-em">' + this.esc(em) + '</span><b>' + this.esc(nm) + '</b></div>';
  },
  dishIcon(dish){
    const P15 = this.portrait15();
    if (P15 && typeof P15.icon === 'function'){
      try { const s = P15.icon(dish.id, 30); if (s) return s; } catch(e){}
    }
    const P14 = this.portrait14();
    if (P14 && typeof P14.icon === 'function'){
      try { const s = P14.icon(dish.id, 30); if (s) return s; } catch(e){}
    }
    return this.esc(dish.emoji || '🍽️');
  },

  /* =========================================================
     3. 相处值门槛系统（本轮核心）
        状态 w.fx15.bonds[id] = { pts, interactions, lastDay, days,
                                 hearts, pendingStory }
        kind: 'npc' | 'diva' | 'egg' | 'xiangling'
     ========================================================= */
  blankBond(kind){
    return { pts:0, interactions:0, lastDay:'', days:[], hearts:0,
             pendingStory:null, kind:kind || 'npc', todayCount:0, _transient:true };
  },
  kindOf(id, kind){
    if (kind) return kind;
    const f = this.ensure();
    if (f && f.bonds[id] && f.bonds[id].kind) return f.bonds[id].kind;
    try {
      if (typeof Romance !== 'undefined' && Romance.isCandidate && Romance.isCandidate(id)) return 'npc';
      if (typeof Diva !== 'undefined' && Diva.def && Diva.def(id)) return 'diva';
      const F14 = this.fx14();
      if (F14 && F14.npcDef && F14.npcDef(id)) return 'egg';
    } catch(e){}
    if (id === 'xiangling') return 'xiangling';
    return 'npc';
  },
  /* 真实心数（老档基线，只读取，不写） */
  realHearts(id, kind){
    try {
      if (kind === 'npc' && typeof Romance !== 'undefined' && Romance.rec)
        return Number(Romance.rec(id).hearts) || 0;
      if (kind === 'diva' && typeof Diva !== 'undefined' && Diva.rec)
        return Number(Diva.rec(id).hearts) || 0;
      if (kind === 'egg'){
        const F14 = this.fx14();
        if (F14 && F14.aff) return Math.floor((Number(F14.aff(id)) || 0) / 10);
      }
      if (kind === 'xiangling') return Number(this.xiangling().hearts) || 0;
    } catch(e){}
    return 0;
  },
  /* 读取器：懒创建 + 老档基线同步（只升不降，老档 hearts 不会被清零） */
  bond(id, kind){
    id = String(id || '');
    const k = this.kindOf(id, kind);
    const f = this.ensure();
    if (!f) return this.blankBond(k);
    let b = f.bonds[id];
    if (!b || typeof b !== 'object') b = f.bonds[id] = this.blankBond(k);
    if (b._transient) delete b._transient;
    const def = this.blankBond(k);
    Object.keys(def).forEach(key => { if (b[key] === undefined) b[key] = def[key]; });
    if (!Array.isArray(b.days)) b.days = [];
    b.kind = k;
    const real = this.realHearts(id, k);
    if (real > (b.hearts || 0)) b.hearts = real;   /* 老档已有心数做基线 */
    return b;
  },
  bondIds(){
    const f = this.ensure();
    if (!f) return [];
    return Object.keys(f.bonds).map(id => {
      const b = f.bonds[id] || {};
      return { id:id, kind:b.kind || this.kindOf(id), hearts:b.hearts || 0,
               pts:b.pts || 0, interactions:b.interactions || 0 };
    });
  },
  /* yiluo / fengge / ju 在 DATA.FX14_NPCS 里 romance:false。
     它们的 kind:'date' 只按「结伴外出」纯剧情消费，绝不生成告白/求婚/伴侣 UI。 */
  platonicEgg(id){
    const D = this.data();
    const list = (D && D.FX14_NPCS) || [];
    const hit = list.find(n => n.id === id);
    return !!(hit && hit.romance === false);
  },
  heartStory(id, heart){
    const S = this.cfg('FX15_HEART_STORIES');
    const list = S && S[id];
    if (!Array.isArray(list)) return null;
    for (let i = 0; i < list.length; i++){
      if (this.num(list[i].heart, -1) === this.num(heart, -2)) return list[i];
    }
    return null;
  },
  displayName(id, kind){
    try {
      const D = this.data();
      if (kind === 'npc' && typeof Romance !== 'undefined' && Romance.def){
        const d = Romance.def(id); if (d && d.name) return d.name;
      }
      if (kind === 'diva' && typeof Diva !== 'undefined' && Diva.def){
        const d = Diva.def(id); if (d && d.name) return d.name;
      }
      if (kind === 'egg'){
        const F14 = this.fx14();
        const d = F14 && F14.npcDef ? F14.npcDef(id) : null;
        if (d && d.name) return d.name;
      }
      if (kind === 'xiangling') return this.xianglingCfg().name || '香菱';
      if (D){
        const all = (D.ROMANCE || []).concat(D.DIVAS || [], D.FX14_NPCS || []);
        const hit = all.find(x => x.id === id);
        if (hit && hit.name) return hit.name;
      }
    } catch(e){}
    return String(id);
  },
  displayEmoji(id, kind){
    try {
      if (kind === 'npc' && typeof Romance !== 'undefined' && Romance.def){
        const d = Romance.def(id); if (d && d.emoji) return d.emoji;
      }
      if (kind === 'diva' && typeof Diva !== 'undefined' && Diva.def){
        const d = Diva.def(id); if (d && d.emoji) return d.emoji;
      }
      if (kind === 'egg'){
        const F14 = this.fx14();
        const d = F14 && F14.npcDef ? F14.npcDef(id) : null;
        if (d && d.emoji) return d.emoji;
      }
      if (kind === 'xiangling') return this.xianglingCfg().emoji || '🍳';
    } catch(e){}
    return '💛';
  },

  /* 累加相处值。一次调用最多升 1 心；三条件缺一不可 */
  addBond(id, kind, amount, source){
    const P = this._profile;
    P.bondCalls++;
    const k0 = this.kindOf(id, kind);
    if (P.bondByKind[k0] !== undefined) P.bondByKind[k0]++;
    const cfg = this.affinityCfg();
    const b = this.bond(id, kind);
    const today = this.bondDay(b.kind || kind);
    const add = this.num(amount, 0);
    if (b.lastDay !== today) b.todayCount = 0;
    b.lastDay = today;
    b.todayCount = (b.todayCount || 0) + 1;
    b.interactions = (b.interactions || 0) + 1;
    if (b.days.indexOf(today) < 0) b.days.push(today);
    if (b.days.length > 30) b.days = b.days.slice(-30);
    b.pts = Math.max(0, (b.pts || 0) + add);
    /* 封顶：一次大礼不能屯下好几颗心，防跳星 */
    const cap = cfg.needPerHeart * 2;
    if (b.pts > cap) b.pts = cap;
    if (add > 0) P.ptsAccumulated += add;

    const otherDays = b.days.filter(d => d !== today).length;
    const need = { pts:cfg.needPerHeart, interactions:cfg.minInteractions, days:cfg.crossDay };
    /* 只有负向（送错礼）才扣相处值且不判升心；0 点互动仍要参与门槛判定 */
    const negative = add < 0;
    const ok = !negative && b.pts >= need.pts &&
               b.interactions >= need.interactions && otherDays >= need.days;

    this.fire('fx15Bond', { id:id, kind:b.kind, amount:add, source:source || '',
                            pts:b.pts, interactions:b.interactions, days:otherDays, upgraded:ok });
    if (!ok) return { ok:false, upgraded:false, bond:b, need:need,
                      pts:b.pts, interactions:b.interactions, days:otherDays };

    /* —— 升 1 心（一次最多 1 心）—— */
    b.pts -= cfg.needPerHeart;
    const newHearts = (b.hearts || 0) + 1;
    b.hearts = newHearts;
    b.interactions = 0;          /* 下一颗心重新数三回 */
    b.days = [today];            /* 下一颗心还要再隔一天 */
    const story = this.heartStory(id, newHearts);
    b.pendingStory = story || null;
    const granted = this.grantHeart(id, b.kind, newHearts);
    P.heartsGranted++;
    const f = this.ensure();
    if (f && f.stats) f.stats.hearts = (f.stats.hearts || 0) + 1;
    this.fire('fx15Heart', { id:id, kind:b.kind, heart:newHearts, story:story,
                             source:source || '', granted:granted });
    this.queueHeartStory(id, b.kind, newHearts, story);
    this.saveQuiet();
    return { ok:true, upgraded:true, heart:newHearts, story:story,
             granted:granted, bond:b };
  },

  /* 升心时写回真实体系：只在真正升心那一刻调一次 orig，
     保留 checkEvents / World.refresh / Quests / Achievements 等原副作用 */
  grantHeart(id, kind, newHearts){
    const before = this.realHearts(id, kind);
    const F14 = this.fx14();
    try {
      if (kind === 'npc' && typeof Romance !== 'undefined' && Romance.addHearts){
        this._bypass = true;
        try { Romance.addHearts(id, 1); } finally { this._bypass = false; }
        const r = Romance.rec(id);
        if (r.hearts > before + 1) r.hearts = before + 1;  /* 防节日 loveMul 跳星 */
        if (r.hearts < before) r.hearts = before;          /* 老档不降低 */
        return r.hearts;
      }
      if (kind === 'diva' && typeof Diva !== 'undefined' && Diva.addHearts){
        this._bypass = true;
        try { Diva.addHearts(id, 1, true); } finally { this._bypass = false; }
        const r = Diva.rec(id);
        if (r.hearts > before + 1) r.hearts = before + 1;
        if (r.hearts < before) r.hearts = before;
        return r.hearts;
      }
      if (kind === 'egg' && F14 && F14.addAff){
        /* 1 颗 FX15 心 = 10 点 FX14 好感值，保证旧好感条仍随进度增长 */
        this._bypass = true;
        try { F14.addAff(id, 10, true); } finally { this._bypass = false; }
        return this.realHearts(id, 'egg');
      }
      if (kind === 'xiangling'){
        const x = this.xiangling();
        x.hearts = Math.max(Number(x.hearts) || 0, newHearts);
        return x.hearts;
      }
    } catch(e){}
    return before;
  },

  /* 每升 1 心推一段剧情；没有数据也必须给一句，不能静默 */
  queueHeartStory(id, kind, heart, story){
    const name = this.displayName(id, kind);
    let title, lines, badge;
    if (story){
      const platonic = kind === 'egg' && this.platonicEgg(id);
      title = (story.kind === 'date' ? (platonic ? '🌿 ' : '💐 ') : '💛 ') +
        (story.title || (name + ' · 第 ' + heart + ' 颗心'));
      lines = Array.isArray(story.lines) ? story.lines.slice() : [String(story.lines || '')];
      badge = story.kind === 'date' ? (platonic ? '结伴' : '约会') : '心事件';
    } else {
      title = '💛 ' + name + ' · 第 ' + heart + ' 颗心';
      lines = [ this.text('affinity_next', '这颗心得慢慢攒，急了就尝不出味了。'),
                this.text('affinity_day', '隔了一天，她把上次那句话接着说完了。') ];
      badge = '心事件';
    }
    this.pushStory({
      key: 'heart:' + id + ':' + heart,
      priority: 10,
      title: title,
      lines: lines,
      opts: {
        speaker: name,
        emoji: this.displayEmoji(id, kind),
        badge: badge,
        place: story && story.place ? String(story.place) : '',
        mood: story && story.mood ? String(story.mood) : '',
        portraitId: id,
        kind: 'heart'
      },
      id: id, kind: kind, heart: heart
    });
    this.grantStoryReward(story);
  },
  grantStoryReward(story){
    const r = story && story.reward;
    if (!r) return;
    try {
      const W = this.world();
      if (r.coins && typeof state !== 'undefined' && state)
        state.coins += this.num(r.coins, 0);
      if (r.item && W && W.add) W.add(String(r.item), Math.max(1, this.num(r.n, 1)));
    } catch(e){ console.warn('[story reward]', e); }
  },

  /* 玩家可见的进度文案，优先用 FX15_TEXTS 的措辞 */
  affinityText(id, kind){
    const b = this.bond(id, kind);
    const cfg = this.affinityCfg();
    const today = this.bondDay(b.kind || kind);
    const otherDays = b.days.filter(d => d !== today).length;
    const parts = [];
    parts.push(cfg.label + ' ' + Math.min(b.pts || 0, cfg.needPerHeart) + '/' + cfg.needPerHeart);
    parts.push('今日已聊 ' + (b.todayCount || 0) + ' 次');
    if ((b.pts || 0) < cfg.needPerHeart){
      parts.push(this.text('affinity_gate', '相处值还差一点，明天再来'));
    } else if ((b.interactions || 0) < cfg.minInteractions){
      parts.push('还差 ' + (cfg.minInteractions - (b.interactions || 0)) + ' 回相处 · ' +
        this.text('affinity_next', '这颗心得慢慢攒'));
    } else if (otherDays < cfg.crossDay){
      parts.push(this.text('affinity_day', '隔一天再来，会更近一点'));
    } else {
      parts.push(this.text('affinity_next', '下一颗心快了'));
    }
    return parts.join(' · ');
  },
  affinityProgress(id, kind){
    const b = this.bond(id, kind);
    const cfg = this.affinityCfg();
    return Math.max(0, Math.min(100, (b.pts || 0) / cfg.needPerHeart * 100));
  },
  affinityNeedText(id, kind){
    const b = this.bond(id, kind);
    const cfg = this.affinityCfg();
    const otherDays = b.days.filter(d => d !== this.bondDay(b.kind || kind)).length;
    const miss = [];
    if ((b.pts || 0) < cfg.needPerHeart) miss.push(cfg.label + '还差 ' + (cfg.needPerHeart - (b.pts || 0)));
    if ((b.interactions || 0) < cfg.minInteractions) miss.push('再相处 ' + (cfg.minInteractions - (b.interactions || 0)) + ' 回');
    if (otherDays < cfg.crossDay) miss.push('至少再隔 ' + (cfg.crossDay - otherDays) + ' 天');
    return miss.length ? miss.join(' · ') : this.text('affinity_next', '下一颗心快了');
  },

  /* =========================================================
     4. 香菱：独立可攻略体系，但相处值仍走统一门槛
     ========================================================= */
  pickLine(arr, fallback){
    const a = Array.isArray(arr) ? arr.filter(Boolean) : [];
    if (!a.length) return fallback || '';
    return String(a[Math.floor(Math.random() * a.length)]);
  },
  xianglingChat(){
    const x = this.xiangling(), C = this.xianglingCfg(), cfg = this.affinityCfg();
    const today = this.today();
    if (x.lastChatDay === today)
      return { ok:false, msg:this.pickLine(C.chefLines, '灶上还忙着，晚点再说。') };
    x.lastChatDay = today;
    x.aff = (Number(x.aff) || 0) + 1;
    const line = this.pickLine(C.greet || C.daily, '来了？灶上正忙，自己找凳子。');
    const r = this.addBond('xiangling', 'xiangling', cfg.needPerHeart, 'chat');
    this.saveQuiet();
    return { ok:true, line:line, msg:line, upgraded:r.upgraded, heart:r.heart };
  },
  xianglingGift(foodId){
    const W = this.world();
    if (!W) return { ok:false, msg:'还没读档' };
    const C = this.xianglingCfg(), cfg = this.affinityCfg();
    if (!foodId) return { ok:false, msg:'先选一份吃的' };
    if (W.inv(foodId) < 1) return { ok:false, msg:'背包里没有这份吃的' };
    const loved = (C.loveFoods || []).indexOf(foodId) >= 0;
    try { W.take(foodId, 1); } catch(e){ return { ok:false, msg:'这份吃的拿不出来' }; }
    const r = this.addBond('xiangling', 'xiangling',
                           loved ? cfg.needPerHeart * 2 : cfg.needPerHeart, 'gift');
    const line = loved
      ? this.pickLine(C.chefLines, '她接过去看了看，把锅往边上挪了挪：「这个我记本子上。」')
      : this.text('gift_neutral', '她把纸包拆开看了一眼，又照原样包回去。');
    this.saveQuiet();
    return { ok:true, loved:loved, line:line, msg:line, upgraded:r.upgraded, heart:r.heart };
  },
  xianglingDate(){
    const x = this.xiangling(), C = this.xianglingCfg(), cfg = this.affinityCfg();
    const today = this.today();
    if (x.lastDateDay === today) return { ok:false, msg:'今天已经一起坐过了，明天再来。' };
    if (typeof state !== 'undefined' && state && state.coins < 30)
      return { ok:false, msg:'约会要 30 金币' };
    if (typeof state !== 'undefined' && state) state.coins -= 30;
    x.lastDateDay = today;
    x.aff = (Number(x.aff) || 0) + 2;
    const line = this.pickLine(C.dates, '坐会儿吧，今晚不赶单，水凉，正好醒醒神。');
    const r = this.addBond('xiangling', 'xiangling', cfg.needPerHeart * 2, 'date');
    this.saveQuiet();
    return { ok:true, line:line, msg:line, upgraded:r.upgraded, heart:r.heart };
  },
  xianglingHeartEvent(){
    const x = this.xiangling();
    const heart = Math.max(1, Number(x.hearts) || 0);
    const story = this.heartStory('xiangling', heart) || null;
    const C = this.xianglingCfg();
    const lines = story && Array.isArray(story.lines) ? story.lines.slice()
      : [ this.pickLine(C.daily, '灶上还温着水，坐一会儿。'),
          this.text('restaurant_chef', '火大一点，别急着翻，等边上焦了再说。') ];
    this.pushStory({
      key: 'xiangling:story:' + heart,
      priority: 12,
      title: '🍳 ' + (story ? (story.title || C.name) : (C.name + ' · 第 ' + heart + ' 颗心')),
      lines: lines,
      opts: { speaker:C.name || '香菱', emoji:C.emoji || '🍳',
              badge: story && story.kind === 'date' ? '约会' : '相处',
              portraitId:'xiangling', kind:'xianglingStory' },
      id:'xiangling', kind:'xiangling', heart:heart
    });
    return { ok:true, story:story, heart:heart };
  },

  /* 菜包姑娘解锁后出现在餐厅 */
  caibaoUnlocked(){
    const F14 = this.fx14();
    if (!F14 || !F14.ensure) return false;
    try {
      const f = F14.ensure();
      /* 唯一写入点是 world10.js 的 unlock(id) → f.unlocked[id] = true；严格用 === true */
      return !!(f.unlocked && f.unlocked.caibao === true);
    } catch(e){ return false; }
  },
  caibaoTalk(){
    if (!this.caibaoUnlocked()) return { ok:false, msg:'她还没来店里。' };
    const R = this.restaurantCfg();
    const lines = Array.isArray(R.caibaoJoin) && R.caibaoJoin.length
      ? R.caibaoJoin.slice()
      : [ this.text('restaurant_caibao', '菜包姑娘把竹篮搁在灶边，掀开布，数了一遍。') ];
    this.pushStory({
      key: 'caibao:diner:' + this.today(),
      priority: 6,
      title: '🥬 菜包姑娘',
      lines: lines,
      opts: { speaker:'菜包', emoji:'🥬', badge:'在店里的人',
              portraitId:'caibao', kind:'caibao' },
      id:'caibao', kind:'egg'
    });
    return { ok:true, lines:lines };
  },

  /* =========================================================
     5. 晟轩婚礼：前置邀请 + 后置仪式（绝不改动既有成婚逻辑）
     ========================================================= */
  weddingReminderText(){
    const INV = this.weddingCfg();
    const r = INV && INV.reminder;
    if (Array.isArray(r) && r.length) return String(r[r.length - 1]);
    if (typeof r === 'string' && r) return r;
    return this.text('wedding_attend', '今天红布铺上了，村长家那张桌上多摆了一副碗筷。');
  },
  weddingTick(){
    const F14 = this.fx14();
    if (!F14 || !F14.ensure) return { stage:'none' };
    let c;
    try { c = F14.ensure().courtship; } catch(e){ return { stage:'none' }; }
    if (!c) return { stage:'none' };
    const W = this.wedding();
    const day = this.num(c.day, 0);
    const today = this.day();
    /* 成婚前 1 天：发邀请事件（只发一次） */
    /* 成婚前 1 天发邀请；若玩家当天才上线（错过前一天）也补发一次 */
    if (day > 0 && !c.done && today > 0 && today >= day - 1 && !W.invitedDay){
      W.invitedDay = today;
      this.inviteWedding(day);
      this.saveQuiet();
      return { stage:'invite', day:day };
    }
    /* 婚礼当天起：HUD / 村长家提醒玩家到场 */
    if ((day > 0 && today >= day) || c.done){
      if (!W.reminderDay) W.reminderDay = today;
    }
    this.saveQuiet();
    return { stage: c.done ? 'done' : (day ? 'pending' : 'none'),
             day:day, reminder:!!W.reminderDay };
  },
  inviteWedding(day){
    const INV = this.weddingCfg();
    const lines = INV && Array.isArray(INV.inviteLines) && INV.inviteLines.length
      ? INV.inviteLines.slice()
      : [ this.text('wedding_invite', '请帖压在筐底，红纸边上沾了点土。') ];
    this.pushStory({
      key: 'wedding:invite:' + day,
      priority: 20,
      title: '💌 ' + ((INV && INV.title) || '请帖送到田边'),
      lines: lines,
      opts: {
        speaker:'晟轩', emoji:'🎩', badge:'婚礼邀请', kind:'weddingInvite',
        portraitId:'shengxuan',
        buttons: [
          { act:'fx15WeddingAccept', label:(INV && INV.acceptLabel) || '我把那天留出来', cls:'gold' },
          { act:'fx15WeddingDecline', label:(INV && INV.declineLabel) || '这回怕是赶不上', cls:'' }
        ]
      },
      id:'shengxuan', kind:'npc'
    });
  },
  weddingAccept(){
    const w = this.wedding();
    w.accepted = true; w.declined = false;
    this.saveQuiet();
    return { ok:true, msg:this.text('wedding_attend', '那天留出来了。') };
  },
  weddingDecline(){
    const w = this.wedding();
    w.declined = true;
    this.saveQuiet();
    return { ok:true, msg:this.text('wedding_miss', '来不来都行，茶照温着。') };
  },
  attendWedding(){
    const w = this.wedding();
    if (w.ceremonyDone) return { ok:false, msg:'这场席已经散了。' };
    const INV = this.weddingCfg();
    const ceremony = INV && Array.isArray(INV.ceremony) && INV.ceremony.length
      ? INV.ceremony.slice()
      : [ this.text('wedding_vow', '誓词起头停了半拍，底下有人轻轻数了一下。') ];
    w.ceremonyDone = true; w.joined = true; w.reminderDay = w.reminderDay || this.day();
    /* 奖励 */
    const r = (INV && INV.reward) || { item:'sx_photo', n:1, coins:0 };
    if (!w.rewardGiven){
      try {
        const W = this.world();
        if (r.item && W && W.add) W.add(String(r.item), Math.max(1, this.num(r.n, 1)));
        if (r.coins && typeof state !== 'undefined' && state) state.coins += this.num(r.coins, 0);
        /* 标记放进 try 里：发放失败就不算发过，下次还能补，不会变成永久丢失 */
        w.rewardGiven = true;
      } catch(e){ console.warn('[wedding reward]', e); }
    }
    /* 回忆相册：复用 FX14.addAlbum，不动旧成婚逻辑 */
    const F14 = this.fx14();
    if (F14 && F14.addAlbum){
      try { F14.addAlbum('村长的婚礼 · 到场',
              (INV && INV.albumText) || this.text('album_photo', '照片洗了两张，一张夹进这里。'), '💐'); }
      catch(e){}
    }
    this.pushStory({
      key:'wedding:ceremony',
      priority: 30,
      title:'💐 村长的婚礼',
      lines:ceremony,
      opts: { speaker:'晟轩', emoji:'🎩', badge:'到场', kind:'weddingCeremony',
              portraitId:'shengxuan' },
      id:'shengxuan', kind:'npc'
    });
    this.fire('fx15WeddingAttend', { reward:r, joined:true });
    this.sound('applause');
    this.saveNow();
    return { ok:true, reward:r, lines:ceremony };
  },

  /* =========================================================
     6. 人物关系网：晟轩「聊一聊」里提及朋友
     ========================================================= */
  relations(){
    const R = this.cfg('FX15_RELATIONS');
    return Array.isArray(R) ? R : [];
  },
  relationUnlocked(r){
    const req = String((r && r.requires) || 'always');
    if (req === 'always') return true;
    if (req.indexOf('unlocked:') === 0){
      const id = req.slice(9);
      const F14 = this.fx14();
      if (!F14 || !F14.ensure) return false;
      try {
        const f = F14.ensure();
        return !!(f.unlocked && f.unlocked[id] === true);
      } catch(e){ return false; }
    }
    return true;
  },
  relationLines(){
    const out = [];
    this.relations().forEach(r => {
      if (!this.relationUnlocked(r)) return;
      const L = Array.isArray(r.lines) ? r.lines : [String(r.lines || '')];
      L.forEach(x => { if (x) out.push(String(x)); });
    });
    return out;
  },
  relationList(){
    return this.relations().map(r => ({
      id:r.id, about:r.about, title:String(r.title || ''), requires:String(r.requires || 'always'),
      lines: Array.isArray(r.lines) ? r.lines.slice() : [String(r.lines || '')],
      unlocked: this.relationUnlocked(r)
    }));
  },

  /* =========================================================
     7. 统一事件队列：去重 + 优先级，避免同帧弹层互相覆盖
        规则层只排队，展示由 ui12.js 监听 fx15Story 完成
     ========================================================= */
  pushStory(p){
    if (!p || !this.flags.storyQueue) return null;
    const key = String(p.key || (String(p.title || '') + ':' + (p.lines || []).join('|')));
    if (this._storyShowing && this._storyCurrent && this._storyCurrent.key === key){
      this._profile.storyDeduped++; return null;
    }
    if (this.storyQueue.some(x => x.key === key)){
      this._profile.storyDeduped++; return null;
    }
    const item = Object.assign({ priority:0, key:key }, p);
    this.storyQueue.push(item);
    this.storyQueue.sort((a, b) => (this.num(b.priority, 0) - this.num(a.priority, 0)));
    this._profile.storiesQueued++;
    this.fire('fx15Story', { queued:this.storyQueue.length });
    return item;
  },
  nextStory(){
    if (this._storyShowing || !this.storyQueue.length) return null;
    const item = this.storyQueue[0];
    this.fire('fx15StoryReady', { item:item });
    return item;
  },
  storyBusy(){ return !!this._storyShowing; },
  storyShown(item){ this._storyShowing = true; this._storyCurrent = item || null; },
  closeStory(){
    const item = this._storyCurrent;
    this._storyShowing = false;
    this._storyCurrent = null;
    if (item){
      const i = this.storyQueue.indexOf(item);
      if (i >= 0) this.storyQueue.splice(i, 1);
    }
    this.fire('fx15Story', { queued:this.storyQueue.length });
    return true;
  },

  /* =========================================================
     8. 性能优化
     ========================================================= */
  /* 8.1 打字机：缓存 root 引用，替代全 DOM 扫描；保留 fx14 的 CSS 契约 */
  fastType(root){
    const P = this._profile;
    P.typeCalls++;
    const FXo = this.fx();
    if (!root || (FXo && FXo.reduceMotion)) return;
    if (typeof document === 'undefined') return;
    const sheet = (root.closest && root.closest('.sheet')) || root;
    const live = this._typeRoots;
    for (let i = live.length - 1; i >= 0; i--){
      const el = live[i];
      if (!el || (el.isConnected === false)){ live.splice(i, 1); continue; }
      if (el === sheet) continue;
      try {
        el.classList.remove('fx-running');
        el.classList.add('tw-done');
        clearTimeout(el._fxTimer);
        if (el._fxClick){ el.removeEventListener('click', el._fxClick); el._fxClick = null; }
      } catch(e){}
      live.splice(i, 1);
    }
    P.domScansAvoided++;   /* 本次省下的 document.querySelectorAll('.fx-running') */
    let lines = [];
    try { lines = sheet.querySelectorAll ? sheet.querySelectorAll('[data-tw]') : []; } catch(e){}
    if (!lines.length) return;
    if (sheet._fxClick){ try { sheet.removeEventListener('click', sheet._fxClick); } catch(e){} }
    clearTimeout(sheet._fxTimer);
    sheet.classList.remove('tw-done');
    let longest = 0;
    Array.prototype.forEach.call(lines, el => {
      const raw = String(el.textContent || '').replace(/\s/g, '');
      const n = Math.max(1, raw.length);
      const dur = Math.min(1400, n * 36);
      try {
        el.style.setProperty('--tw-n', n);
        el.style.setProperty('--tw-dur', dur + 'ms');
        el.style.setProperty('--tw-delay', '0ms');
      } catch(e){}
      if (dur > longest) longest = dur;
    });
    sheet.classList.add('fx-running');
    if (live.indexOf(sheet) < 0) live.push(sheet);
    const done = () => {
      sheet.classList.remove('fx-running');
      sheet.classList.add('tw-done');
      if (sheet._fxClick){
        try { sheet.removeEventListener('click', sheet._fxClick); } catch(e){}
        sheet._fxClick = null;
      }
      const k = live.indexOf(sheet);
      if (k >= 0) live.splice(k, 1);
      try { void sheet.offsetHeight; } catch(e){}
    };
    sheet._fxClick = done;
    try { sheet.addEventListener('click', done); } catch(e){}
    sheet._fxTimer = setTimeout(done, longest + 350);   /* 单 timer，非 setTimeout 链 */
    P.typeTimers++;
  },

  /* 8.2 renderWorld：同帧内第 2 次起合并；第 1 次仍同步，行为不变 */
  raf(fn){
    if (typeof window !== 'undefined' && window.requestAnimationFrame)
      return window.requestAnimationFrame(fn);
    return setTimeout(fn, 16);
  },
  execRender(force){
    const UIo = this.ui();
    if (!UIo || typeof UIo.renderWorld !== 'function') return;
    this._renderInternal = true;
    try { UIo.renderWorld(!!force); this._profile.renderExecuted++; }
    catch(e){}
    finally { this._renderInternal = false; }
  },
  scheduleRender(force){
    const P = this._profile;
    P.renderCalls++;
    const UIo = this.ui();
    if (!UIo || typeof UIo.renderWorld !== 'function') return;
    if (!this.flags.renderThrottle){ this.execRender(force); return; }
    if (force || !this._frameOpen){
      /* 首次调用：立即同步执行，并打开一帧的合并窗口 */
      this._frameOpen = true;
      const self = this;
      this.raf(function(){
        self._frameOpen = false;
        if (self._pendingRender){
          const f = self._pendingForce;
          self._pendingRender = false; self._pendingForce = false;
          self.execRender(f);
        }
      });
      this._pendingRender = false; this._pendingForce = false;
      this.execRender(force);
      return;
    }
    /* 同一帧内后续调用：合并成窗口结束时的一次重绘 */
    P.renderMerged++;
    this._pendingRender = true;
    if (force) this._pendingForce = true;
  },

  /* 8.3 枫叶粒子：reduced-motion / 低帧率自动降级 */
  reducedMotion(){
    try {
      return !!(typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch(e){ return false; }
  },
  softLeaves(n){
    if (typeof document === 'undefined') return;
    const host = document.getElementById('app');
    if (!host) return;
    try {
      const box = document.createElement('div');
      box.className = 'fx-leaves fx15-leaves-soft';
      box.setAttribute('data-fx15-extra', 'leaves');
      box.setAttribute('data-extra', 'fx15-leaves');
      for (let i = 0; i < n; i++){
        const s = document.createElement('i');
        s.textContent = '🍁';
        s.style.left = (Math.random() * 100) + '%';
        s.style.animationDuration = (2.6 + Math.random() * 1.6).toFixed(2) + 's';
        s.style.fontSize = '14px';
        box.appendChild(s);
      }
      host.appendChild(box);
      setTimeout(() => { try { box.remove(); } catch(e){} }, 3600);
    } catch(e){}
  },
  sampleFPS(){
    if (typeof window === 'undefined' || !window.requestAnimationFrame) return;
    const self = this;
    let frames = 0;
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const step = (t) => {
      frames++;
      const now = t || ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now());
      if (now - t0 < 600){ window.requestAnimationFrame(step); return; }
      self._fps = Math.round(frames * 1000 / Math.max(1, now - t0));
      self._profile.fpsSampled = self._fps;
    };
    try { window.requestAnimationFrame(step); } catch(e){}
  },

  /* =========================================================
     9. 运行时包装（加载期只替换函数引用，绝不读存档）
     ========================================================= */
  patchHearts(){
    const self = this;
    /* 9.1 Romance.addHearts —— 单次交互不再直接加心 */
    if (typeof Romance !== 'undefined' && Romance && typeof Romance.addHearts === 'function' &&
        !Romance.addHearts._fx15Wrapped){
      const orig = Romance.addHearts.bind(Romance);
      const wrapped = function(id, n){
        if (self._bypass || !self.flags.affinityGate) return orig(id, n);
        self._profile.heartCalls.npc++;
        const cfg = self.affinityCfg();
        const r = self.addBond(id, 'npc', self.num(n, 0) * cfg.needPerHeart, 'romance');
        return r.upgraded ? r.heart : undefined;
      };
      wrapped._fx15Wrapped = true;
      Romance.addHearts = wrapped;
      self.flags.wrappedRomance = true;
    }
    /* 9.2 Diva.addHearts */
    if (typeof Diva !== 'undefined' && Diva && typeof Diva.addHearts === 'function' &&
        !Diva.addHearts._fx15Wrapped){
      const orig = Diva.addHearts.bind(Diva);
      const wrapped = function(id, n, quiet){
        if (self._bypass || !self.flags.affinityGate) return orig(id, n, quiet);
        self._profile.heartCalls.diva++;
        const cfg = self.affinityCfg();
        const r = self.addBond(id, 'diva', self.num(n, 0) * cfg.needPerHeart, 'diva');
        return r.upgraded ? r.heart : undefined;
      };
      wrapped._fx15Wrapped = true;
      Diva.addHearts = wrapped;
      self.flags.wrappedDiva = true;
    }
    /* 9.3 FX14.addAff —— 彩蛋角色独立好感也统一走相处值门槛 */
    const F14 = this.fx14();
    if (F14 && typeof F14.addAff === 'function' && !F14.addAff._fx15Wrapped){
      const orig = F14.addAff.bind(F14);
      const wrapped = function(id, n, quiet){
        if (self._bypass || !self.flags.affinityGate) return orig(id, n, quiet);
        self._profile.heartCalls.egg++;
        const r = self.addBond(id, 'egg', self.num(n, 0), 'egg');
        return r.upgraded ? r.heart : undefined;
      };
      wrapped._fx15Wrapped = true;
      F14.addAff = wrapped;
      self.flags.wrappedFx14Aff = true;
    }
  },
  patchWedding(){
    const F14 = this.fx14();
    if (!F14 || typeof F14.checkCourtshipWedding !== 'function' ||
        F14.checkCourtshipWedding._fx15Wrapped) return;
    const orig = F14.checkCourtshipWedding.bind(F14);
    const self = this;
    const wrapped = function(){
      /* 前置：邀请 / 提醒状态；原有成婚判定一字不改 */
      try { self.weddingTick(); } catch(e){}
      return orig();
    };
    wrapped._fx15Wrapped = true;
    F14.checkCourtshipWedding = wrapped;
    this.flags.wrappedWedding = true;
  },
  patchTypewriter(){
    const FXo = this.fx();
    if (!FXo || typeof FXo.typeInto !== 'function' || FXo.typeInto._fx15Wrapped) return;
    const orig = FXo.typeInto.bind(FXo);
    const self = this;
    const wrapped = function(root){
      if (!self.flags.fastType) return orig(root);
      try { return self.fastType(root); } catch(e){ return orig(root); }
    };
    wrapped._fx15Wrapped = true;
    FXo.typeInto = wrapped;
    this.flags.wrappedTypewriter = true;
  },
  patchRender(){
    const UIo = this.ui();
    if (!UIo || typeof UIo.renderWorld !== 'function' || UIo.renderWorld._fx15Wrapped) return;
    const orig = UIo.renderWorld.bind(UIo);
    const self = this;
    const wrapped = function(force){
      if (self._renderInternal) return orig(force);
      if (!self.flags.renderThrottle) return orig(force);
      return self.scheduleRender(force);
    };
    wrapped._fx15Wrapped = true;
    this._origRenderWorld = orig;
    UIo.renderWorld = wrapped;
    this.flags.wrappedRenderWorld = true;
  },
  patchLeaves(){
    if (typeof UI10 === 'undefined' || !UI10 || typeof UI10.spawnLeaves !== 'function' ||
        UI10.spawnLeaves._fx15Wrapped) return;
    if (!this.flags.leafDegrade) return;
    const orig = UI10.spawnLeaves.bind(UI10);
    const self = this;
    const wrapped = function(){
      const reduced = self.reducedMotion();
      const low = self._fps < 30;
      if (!reduced && !low) return orig();
      self._profile.leavesDegraded++;
      return self.softLeaves(reduced ? 3 : 7);
    };
    wrapped._fx15Wrapped = true;
    UI10.spawnLeaves = wrapped;
    this.flags.wrappedLeaves = true;
  },

  init(){
    /* 加载期 state === null：下面全部只替换函数引用 / 注册钩子，不读存档 */
    try { this.patchHearts(); } catch(e){}
    try { this.patchWedding(); } catch(e){}
    try { this.patchTypewriter(); } catch(e){}
    try { this.patchRender(); } catch(e){}
    try { this.patchLeaves(); } catch(e){}

    const H = this.hooks();
    const self = this;
    if (H){
      H.on('loaded', () => {
        try { self.ensure(); } catch(e){}
        try { self.weddingTick(); } catch(e){}
        try { setTimeout(() => self.sampleFPS(), 1600); } catch(e){}
      });
      /* 主理人契约：婚礼提醒用 dayStart + hud 组合；dayStart 比 newDay 更早，邀请更及时 */
      H.on('dayStart', () => {
        try { self.weddingTick(); } catch(e){}
      });
      H.on('newDay', () => {
        try { self.weddingTick(); } catch(e){}
      });
      H.on('render', () => {
        /* 与 UI.renderWorld 包装配合：让 Hooks.on('render') 接入点可观测 */
        self._profile.renderHookCalls++;
      });
      H.on('fx14Wedding', () => {
        /* 只做统计：绝不碰「与天依以外的人结婚 → 3 天后晟轩×天依婚礼」这条既有设定 */
        self._profile.playerWeddings++;
      });
    }
    /* 兜底：某些老档在 loaded 之后才补数据，这里再跑一次（幂等） */
    if (typeof setTimeout === 'function'){
      setTimeout(() => { try { self.weddingTick(); } catch(e){} }, 900);
    }
    this.fire('fx15Ready', { version:this.version });
  },

  /* =========================================================
     10. 对外诊断 API（集成检查 / 回归测试断言）
     ========================================================= */
  profile(){
    return Object.assign({}, this._profile, {
      fps: this._fps,
      storyQueue: this.storyQueue.length,
      storyShowing: this._storyShowing,
      typeRoots: this._typeRoots.length,
      renderFrameOpen: this._frameOpen,
      renderPending: this._pendingRender
    });
  },
  diagnostics(){
    const D = this.data();
    const f = this.ensure();
    const has = k => !!(D && D[k]);
    return {
      version: this.version,
      flags: Object.assign({}, this.flags),
      data: {
        affinity: has('FX15_AFFINITY'),
        heartStories: has('FX15_HEART_STORIES'),
        xiangling: has('FX15_XIANGLING'),
        relations: has('FX15_RELATIONS'),
        wedding: has('FX15_WEDDING_INVITE'),
        texts: has('FX15_TEXTS'),
        restaurant: has('FX15_RESTAURANT')
      },
      heartStoryKeys: (D && D.FX15_HEART_STORIES) ? Object.keys(D.FX15_HEART_STORIES).length : 0,
      relationsCount: (D && Array.isArray(D.FX15_RELATIONS)) ? D.FX15_RELATIONS.length : 0,
      textsCount: (D && D.FX15_TEXTS) ? Object.keys(D.FX15_TEXTS).length : 0,
      affinityCfg: this.affinityCfg(),
      portrait15: !!this.portrait15(),
      portrait14: !!this.portrait14(),
      saveReady: !!f,
      bonds: f ? Object.keys(f.bonds).length : 0,
      xianglingHearts: f ? (f.xiangling.hearts || 0) : 0,
      caibaoUnlocked: this.caibaoUnlocked(),
      wedding: f ? Object.assign({}, f.wedding) : null,
      storyQueue: this.storyQueue.length,
      /* T4 契约：公开 API 名清单，供测试 resolveFn 作额外兜底 */
      api: [
        'ensure','affinityCfg','bond','addBond','bondIds','realHearts','heartStory','grantHeart',
        'affinityText','affinityProgress','affinityNeedText','displayName','displayEmoji','platonicEgg',
        'xiangling','xianglingCfg','xianglingChat','xianglingGift','xianglingDate','xianglingHeartEvent',
        'caibaoUnlocked','caibaoTalk','wedding','weddingCfg','weddingReminderText','weddingTick',
        'inviteWedding','weddingAccept','weddingDecline','attendWedding',
        'relations','relationUnlocked','relationLines','relationList','restaurantCfg',
        'pushStory','nextStory','storyBusy','storyShown','closeStory',
        'fastType','scheduleRender','execRender','softLeaves','reducedMotion','sampleFPS',
        'portrait','dishIcon','profile','diagnostics','text','saveNow','saveQuiet','fire'
      ],
      /* 顶层镜像关键计数，兼容不递归扁平化的简单断言 */
      domScansAvoided: this._profile.domScansAvoided,
      renderCalls: this._profile.renderCalls,
      renderMerged: this._profile.renderMerged,
      renderExecuted: this._profile.renderExecuted,
      heartsGranted: this._profile.heartsGranted,
      storiesQueued: this._profile.storiesQueued,
      profile: this.profile()
    };
  }
};

/* 脚本在 body 末尾、boot.js 之前：DOM 已就绪，state 尚未载入。
   init() 只做函数包装与钩子注册，任何存档访问都在运行时。 */
FX15.init();
