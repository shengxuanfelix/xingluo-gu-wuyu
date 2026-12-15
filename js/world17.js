/* =========================================================
   world17.js —— FX2.0 补丁规则层（无 DOM 渲染 / 全增量包装）
   ---------------------------------------------------------
   加载位置：js/ui16.js 之后、js/boot.js 之前，且必须早于 ui17.js。
   本文件不改动任何旧文件；所有 MAPS / 事件池 / 遗物池注入、函数包装、
   状态字段都是运行时的。data17.js 可能晚落地，全部做 || 兜底。

   分层：不拼接 HTML、不直接操作 DOM（guide 的 help-body 追加在 ui17.js）。
   ========================================================= */
'use strict';

const FX21 = {
  version: '2.0.0-patch',
  ABYSS: 'abyss',
  HOME: 1080,            /* 18:00 = clockMin 1080（core.js:1345） */

  /* 逐项降级开关，diagnostics() 可见，方便 A/B 回滚 */
  flags: {
    region: true,
    mapGuards: true,
    abyssPools: true,
    npcPlacement: true,
    eggGate: true,
    homes: true,
    letters: true,
    wedding: true,
    guide: true,
    guideInline: true,
    storyQueue: true
  },

  _profile: {
    mapsInjected: 0, mapGuards: 0, guardHits: 0,
    eventsAdded: 0, relicsAdded: 0,
    npcPlacements: 0, eggHidden: 0,
    homeEntries: 0, homeBlocked: 0, storiesQueued: 0, storyDeduped: 0,
    lettersSent: 0, lettersResolved: 0,
    weddings: 0, divorces: 0,
    guideAppended: 0, textReplacements: 0
  },
  _wrapped: [],
  /* 统一事件队列：规则层只排队，展示由 ui17.js 完成 */
  storyQueue: [],
  _storyShowing: false,
  _storyCurrent: null,

  /* =========================================================
     0. 环境守卫 / 宽容读取（data17 字段名尚未最终确定）
     ========================================================= */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  ui(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  world(){ return (typeof World !== 'undefined' && World) ? World : null; },
  hooks(){ return (typeof Hooks !== 'undefined' && Hooks) ? Hooks : null; },
  fx14(){ return (typeof FX14 !== 'undefined' && FX14) ? FX14 : null; },
  fx15(){ return (typeof FX15 !== 'undefined' && FX15) ? FX15 : null; },
  cfg(name){ const D = this.data(); return (D && D[name]) ? D[name] : null; },
  num(v, d){ const x = Number(v); return isFinite(x) ? x : d; },
  arr(v){ return Array.isArray(v) ? v : []; },
  /* 多候选字段名：data17 落地后仍可精确对齐，不会因字段名差异抛异常 */
  field(o, names, d){
    if (!o || typeof o !== 'object') return d;
    for (let i = 0; i < names.length; i++){
      const v = o[names[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return d;
  },
  lines(v){
    if (Array.isArray(v)) return v.filter(x => x !== null && x !== undefined && x !== '').map(String);
    if (v === null || v === undefined || v === '') return [];
    return [String(v)];
  },
  text(key, fallback){
    const T = this.cfg('FX21_TEXTS');
    return (T && typeof T[key] === 'string' && T[key]) ? T[key] : (fallback || '');
  },
  today(){ return (typeof todayStr === 'function') ? todayStr() : String(new Date().toDateString()); },
  day(){ return (typeof state !== 'undefined' && state) ? (this.num(state.day, 0)) : 0; },
  clockMin(){
    if (typeof state === 'undefined' || !state) return 360;
    return this.num(state.clockMin, 360);
  },
  isNight(){ return this.clockMin() >= this.HOME; },
  toast(msg){ try { if (typeof toast === 'function') toast(msg); } catch(e){} },
  sound(n){ try { if (typeof Sound !== 'undefined' && Sound.play) Sound.play(n); } catch(e){} },
  saveNow(){ try { if (typeof save === 'function') save(); } catch(e){} },
  saveQuiet(){
    try { if (typeof saveSoon === 'function'){ saveSoon(); return; } } catch(e){}
    this.saveNow();
  },
  fire(name, p){ const H = this.hooks(); if (H) H.fire(name, p || {}); },

  /* =========================================================
     1. 存档：懒补，绝不改 World.defaultWorld()，不清零旧字段
     ========================================================= */
  ensure(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;      /* 加载期 state === null */
    let w;
    try { w = W.w(); } catch(e){ return null; }
    if (!w || typeof w !== 'object') return null;
    if (!w.fx21 || typeof w.fx21 !== 'object') w.fx21 = {};
    const f = w.fx21;
    const def = {
      route: '', relic: '', companion: '',
      homes: {},          /* id -> { entered, stories:[], intimacy:[] } */
      letters: {},        /* id -> { day, templateId } */
      keys: {},           /* 伴侣 id -> { day, item } */
      wedding: { lastHostDay:0, lastDivorceDay:0 },
      guideSeen: {},
      flags: {},
      stats: { homes:0, letters:0, stories:0 }
    };
    Object.keys(def).forEach(k => { if (f[k] === undefined) f[k] = def[k]; });
    ['homes','letters','keys','guideSeen','flags','stats'].forEach(k => {
      if (!f[k] || typeof f[k] !== 'object') f[k] = def[k];
    });
    if (!f.wedding || typeof f.wedding !== 'object') f.wedding = def.wedding;
    return f;
  },

  /* =========================================================
     2. A. 深渊迁为第七个山谷外区域
     ========================================================= */
  regionCfg(){ return this.cfg('FX21_ABYSS_REGION') || {}; },

  installRegion(){
    const D = this.data();
    if (!D || !Array.isArray(D.MAPS)) return false;
    if (!this.flags.region) return false;
    if (D.MAPS.some(m => m && m.id === this.ABYSS)){
      /* 幂等：已有就不重复 push，但仍同步 MAP_TOTAL */
      D.MAP_TOTAL = D.MAPS.length;
      return true;
    }
    const R = this.regionCfg();
    const name = String(this.field(R, ['name','title'], '谷底深渊'));
    const tagline = String(this.field(R, ['tagline','subtitle','slogan'],
      '往下走的那一路，没有层数，只有刻痕。'));
    const desc = String(this.field(R, ['desc','description','intro'], tagline));
    /* lv 用一个玩家永远到不了的值：world6.js:1560 的 exp 钩子
       `if (state.level < m.lv) return` 会直接跳过，从源头拦掉
       「解锁新地图」toast 与 mapUnlockedSeen，无需包装 Hooks（Hooks 没有 off）。 */
    const entry = {
      id: this.ABYSS,
      name: name,
      emoji: String(this.field(R, ['emoji','icon'], '🕳️')),
      lv: 9999,
      climate: String(this.field(R, ['climate','weather'], '无光 · 风是往下吹的')),
      desc: desc,
      tagline: tagline,
      crops: [],                                  /* 不产生农场格子 */
      fishSpot: null,
      facility: String(this.field(R, ['facility'], 'abyss')),
      local: String(this.field(R, ['local'], 'abyssDive')),
      localName: String(this.field(R, ['localName','local'], '往下走一层')),
      perk: (R.perk && typeof R.perk === 'object') ? R.perk :
        { id:'abyss', name:'深渊回响', desc:'下潜时多带走一件旧东西。' },
      _fx21: true
    };
    D.MAPS.push(entry);
    /* data6.js:921 是一次性赋值，push 后不会自动更新，必须运行时同步 */
    D.MAP_TOTAL = D.MAPS.length;
    this._profile.mapsInjected = 1;
    return true;
  },

  /* 拦截 MAPS 消费点：只拦 abyss，其余六地一律走原逻辑 */
  patchMapsConsumers(){
    if (!this.flags.mapGuards) return;
    const self = this, id = this.ABYSS;
    const wrap = (obj, key, fn, label) => {
      if (!obj || typeof obj[key] !== 'function' || obj[key]._fx21Wrapped) return;
      const orig = obj[key].bind(obj);
      const wrapped = function(){
        const a = arguments;
        if (a[0] === id){ self._profile.guardHits++; return fn.apply(obj, a); }
        return orig.apply(obj, a);
      };
      wrapped._fx21Wrapped = true;
      obj[key] = wrapped;
      self._wrapped.push(label);
      self._profile.mapGuards++;
    };
    /* 2.1 不产生农场格子（world6.js:1611 loaded / :1539 newDay） */
    if (typeof MapFarm !== 'undefined' && MapFarm){
      wrap(MapFarm, 'ensure', () => ({ plots:[], slots:0, selected:'', fert:0 }), 'MapFarm.ensure');
      wrap(MapFarm, 'growStep', () => null, 'MapFarm.growStep');
      wrap(MapFarm, 'crops', () => [], 'MapFarm.crops');
    }
    /* 2.2 不生成三章主线 / 不发「可以交了」toast（world6.js:1544） */
    if (typeof MapQuests !== 'undefined' && MapQuests){
      wrap(MapQuests, 'current', () => null, 'MapQuests.current');
      wrap(MapQuests, 'idx', () => 0, 'MapQuests.idx');
      wrap(MapQuests, 'list', () => [], 'MapQuests.list');
      wrap(MapQuests, 'progress', () => ({ cur:0, need:0, done:false }), 'MapQuests.progress');
    }
    /* 2.3 不计入 visitedAll 成就（world6.js:310） */
    if (typeof MapSys !== 'undefined' && MapSys){
      const origVisited = MapSys.visitedAll ? MapSys.visitedAll.bind(MapSys) : null;
      if (origVisited && !MapSys.visitedAll._fx21Wrapped){
        MapSys.visitedAll = function(){
          const D = self.data(), w = (MapSys.w && MapSys.w()) || {};
          const visits = w.mapVisits || {};
          const maps = (D && D.MAPS ? D.MAPS : []).filter(m => m && m.id !== id);
          if (!maps.length) return origVisited();
          return maps.every(m => (visits[m.id] || 0) > 0);
        };
        MapSys.visitedAll._fx21Wrapped = true;
        self._wrapped.push('MapSys.visitedAll');
        self._profile.mapGuards++;
      }
    }
    /* 2.4 生涯阶梯 'maps' 计数排除深渊（world6.js:1579） */
    const W = this.world();
    if (W && typeof W.growthValue === 'function' && !W.growthValue._fx21Wrapped){
      const orig = W.growthValue.bind(W);
      const wrapped = function(key){
        if (key !== 'maps') return orig(key);
        const w = (typeof state !== 'undefined' && state) ? state.world : null;
        const visits = (w && w.mapVisits) || {};
        const D = self.data();
        return ((D && D.MAPS) || []).filter(m => m && m.id !== id && (visits[m.id] || 0) > 0).length;
      };
      wrapped._fx21Wrapped = true;
      W.growthValue = wrapped;
      self._wrapped.push('World.growthValue');
      self._profile.mapGuards++;
    }
    /* 2.5 a7_maps「六地旅人」成就（data6.js:881）排除深渊 */
    this.patchMapAchievement();
    /* 2.5b openAtlas 分支（ui5.js:214）：它用 MapSys.def(id) 判断。
       对 abyss 返回 null 可恢复原有的「最深 N 层 / 纪念品」专属分支，
       避免出现「主线 0/3」这种误导信息、也不丢深渊进度。
       注意：只包装 MapSys.def，DATA.mapById('abyss') 仍返回完整 MAPS 条目。 */
    if (typeof MapSys !== 'undefined' && MapSys && typeof MapSys.def === 'function' &&
        !MapSys.def._fx21Wrapped){
      const origDef = MapSys.def.bind(MapSys);
      const wrapped = function(mapId){
        if (mapId === id){ self._profile.guardHits++; return null; }
        return origDef(mapId);
      };
      wrapped._fx21Wrapped = true;
      MapSys.def = wrapped;
      self._wrapped.push('MapSys.def');
      self._profile.mapGuards++;
    }
    /* 2.6 ui5.js:192 的「远方七地」分组：MAPS.map(...).concat(['abyss']) 会重复 */
    if (typeof UI5 !== 'undefined' && UI5 && typeof UI5.atlasGroups === 'function' &&
        !UI5.atlasGroups._fx21Wrapped){
      const orig = UI5.atlasGroups.bind(UI5);
      const wrapped = function(){
        const groups = orig();
        (Array.isArray(groups) ? groups : []).forEach(g => {
          if (!g || !Array.isArray(g.ids)) return;
          const seen = {};
          g.ids = g.ids.filter(x => { if (seen[x]) return false; seen[x] = 1; return true; });
        });
        return groups;
      };
      wrapped._fx21Wrapped = true;
      UI5.atlasGroups = wrapped;
      self._wrapped.push('UI5.atlasGroups');
      self._profile.mapGuards++;
    }
  },

  patchMapAchievement(){
    const D = this.data(), id = this.ABYSS;
    if (!D) return;
    let hit = null;
    for (const k in D){
      const v = D[k];
      if (!Array.isArray(v)) continue;
      hit = v.find(x => x && x.id === 'a7_maps' && typeof x.check === 'function');
      if (hit) break;
    }
    if (!hit || hit.check._fx21Wrapped) return;
    const wrapped = function(s){
      const maps = ((D.MAPS) || []).filter(m => m && m.id !== id);
      const visits = (s && s.world && s.world.mapVisits) || {};
      if (!maps.length) return false;
      return maps.every(m => (visits[m.id] || 0) > 0);
    };
    wrapped._fx21Wrapped = true;
    hit.check = wrapped;
    this._wrapped.push('achievement:a7_maps.check');
    this._profile.mapGuards++;
  },

  floors(){
    const R = this.regionCfg();
    const raw = this.arr(this.field(R, ['floors','layers','levels'], []));
    if (raw.length) return raw;
    const out = [];
    for (let i = 1; i <= 12; i++)
      out.push({ n:i, line: this.text('abyss_floor_' + i, '第 ' + i + ' 层，提灯只照脚下三格。') });
    return out;
  },
  floorOf(n){
    const list = this.floors();
    const num = this.num(n, 1);
    return list.find(x => this.num(this.field(x, ['n','floor','level','heart'], 0), 0) === num) || list[num - 1] || null;
  },
  /* data17 的 floors[] 每条 {n, title:层名, line:冷叙述}，两者不能混读 */
  floorTitle(n){
    return String(this.field(this.floorOf(n), ['title','name'], '第 ' + this.num(n, 1) + ' 层'));
  },
  floorLine(n){
    return String(this.field(this.floorOf(n), ['line','text','desc','tagline'],
      this.text('abyss_floor', '提灯只照脚下三格，往下走的时候别数层数。')));
  },
  /* 12 层色相，与 style17 的 --h 一一对应；art21 层用 --art21-h */
  floorHue(n){
    const HUES = [196,206,216,228,240,252,266,278,292,306,318,334];
    return HUES[(this.num(n, 1) - 1 + HUES.length * 4) % HUES.length];
  },

  /* =========================================================
     3. B. 深渊可玩性：事件 / 遗物 / 回合外选择
     ========================================================= */
  installAbyssPools(){
    const D = this.data();
    if (!D || !this.flags.abyssPools) return;
    /* 3.1 新事件进 DATA.ABYSS_EVENTS（world15.js:235 / :571 直接读它） */
    const evs = this.arr(this.cfg('FX21_ABYSS_EVENTS'));
    if (!Array.isArray(D.ABYSS_EVENTS)) D.ABYSS_EVENTS = [];
    evs.forEach((e, i) => {
      if (!e || typeof e !== 'object') return;
      const id = String(this.field(e, ['id','key'], 'fx21_ev_' + i));
      if (D.ABYSS_EVENTS.some(x => x && x.id === id)) return;
      /* data17 真实结构：{id,kind,title,lines[],options[{label,reply}],reward}
         翻译成 DATA.ABYSS_EVENTS 的 {name,text,opts[{label,hint,eff,result}]} */
      const body = this.lines(this.field(e, ['text','desc','lines','line'], []));
      const reward = this.field(e, ['reward'], null);
      const eff = [];
      if (reward && typeof reward === 'object'){
        if (this.num(reward.coins, 0)) eff.push({ k:'coins', v:this.num(reward.coins, 0) });
        if (reward.item) eff.push({ k:'item', id:String(reward.item), v:this.num(reward.n, 1) });
      }
      const opts = this.arr(this.field(e, ['opts','choices','options'], [])).map(o => ({
        label: String(this.field(o, ['label','text','title'], '看看')),
        hint: String(this.field(o, ['hint','tip','desc'], '')),
        eff: this.arr(this.field(o, ['eff','effects'], eff)),
        result: String(this.field(o, ['result','after','outcome','reply'], '你没多留，接着往下走。'))
      }));
      if (!opts.length) opts.push(
        { label:'走近看看', hint:'', eff:eff,
          result: body[body.length - 1] || '你没多留，接着往下走。' },
        { label:'绕开', hint:'什么也不发生', eff:[], result:'灯芯短了一截，路还在下面。' }
      );
      D.ABYSS_EVENTS.push({
        id: id,
        name: String(this.field(e, ['name','title'], '深渊里的旧事')),
        emoji: String(this.field(e, ['emoji','icon'], '🕯️')),
        weight: this.num(this.field(e, ['weight','w'], 8), 8),
        text: body.length ? body.join(' ') : '阶边有人留下过什么。',
        opts: opts,
        _fx21: true
      });
      this._profile.eventsAdded++;
    });
    /* 3.2 新遗物进掉落池（world15.js:562）与商店池（world16.js:356） */
    const rels = this.arr(this.cfg('FX21_ABYSS_RELICS'));
    if (!Array.isArray(D.ABYSS_RELICS)) D.ABYSS_RELICS = [];
    if (!D.ABYSS_RELIC_MAP || typeof D.ABYSS_RELIC_MAP !== 'object') D.ABYSS_RELIC_MAP = {};
    rels.forEach((r, i) => {
      if (!r || typeof r !== 'object') return;
      const id = String(this.field(r, ['id','key'], 'fx21_relic_' + i));
      if (D.ABYSS_RELICS.some(x => x && x.id === id)) return;
      const def = {
        id: id,
        name: String(this.field(r, ['name','title'], '无名的旧物')),
        emoji: String(this.field(r, ['emoji','icon'], '🕯️')),
        rarity: this.num(this.field(r, ['rarity','tier'], 1), 1),
        desc: String(this.field(r, ['desc','text','line'], '握在手里是温的。')),
        bonus: (r.bonus && typeof r.bonus === 'object') ? r.bonus : {},
        _fx21: true
      };
      D.ABYSS_RELICS.push(def);
      D.ABYSS_RELIC_MAP[id] = def;
      this._profile.relicsAdded++;
    });
  },
  eventCount(){ const D = this.data(); return D && Array.isArray(D.ABYSS_EVENTS) ? D.ABYSS_EVENTS.length : 0; },
  relicCount(){ const D = this.data(); return D && Array.isArray(D.ABYSS_RELICS) ? D.ABYSS_RELICS.length : 0; },

  /* 回合外选择：路线 / 遗物 / 同行伴侣，让「进入深渊」不是一键开始 */
  routeOptions(){
    const R = this.regionCfg();
    const raw = this.arr(this.field(R, ['routes','paths','routesOptions'], []));
    if (raw.length) return raw.map((x, i) => ({
      id: String(this.field(x, ['id','key'], 'route_' + i)),
      name: String(this.field(x, ['name','title'], '往下走')),
      line: String(this.field(x, ['line','desc','text'], '照着提灯能照见的三格走。')),
      emoji: String(this.field(x, ['emoji','icon'], '🕳️'))
    }));
    return [
      { id:'steady', name:'稳着走', emoji:'🕯️', line:this.text('route_steady', '每层都先看清楚再落脚。') },
      { id:'deep',   name:'抄近路', emoji:'🪜', line:this.text('route_deep', '少歇一次，多往下两阶。') },
      { id:'listen', name:'听一听', emoji:'👂', line:this.text('route_listen', '停下来，把那声钟数完。') }
    ];
  },
  relicOptions(){
    const D = this.data();
    return this.arr(D && D.ABYSS_RELICS).slice(0, 6).map(r => ({
      id:String(r.id), name:String(r.name || r.id), emoji:String(r.emoji || '🕯️'),
      desc:String(r.desc || '')
    }));
  },
  companionBonus(){
    const F14 = this.fx14();
    if (F14 && typeof F14.metaGrowth === 'function'){
      try { return F14.metaGrowth() || null; } catch(e){}
    }
    return null;
  },
  chooseRoute(id, relic){
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const routes = this.routeOptions();
    const hit = routes.find(r => r.id === String(id)) || routes[0];
    if (!hit) return { ok:false, msg:'没有这条路' };
    f.route = hit.id;
    if (relic) f.relic = String(relic);
    const meta = this.companionBonus();
    f.companion = meta ? String(meta.partnerKind || '') : '';
    this.saveQuiet();
    return { ok:true, route:hit, relic:f.relic, meta:meta };
  },
  route(){
    const f = this.ensure();
    if (!f) return null;
    const hit = this.routeOptions().find(r => r.id === f.route);
    return hit || null;
  },

  /* =========================================================
     4. C. NPC 归位 / 18 点回家 / 彩蛋可见性门
     ========================================================= */
  homes(){ return this.arr(this.cfg('FX21_HOMES')); },
  homeOf(id){
    return this.homes().find(h => h && String(this.field(h, ['id','npc','npcId'], '')) === String(id)) || null;
  },
  eggIds(){
    const D = this.data();
    return this.arr(D && D.FX14_NPCS).map(n => String(n.id)).filter(Boolean);
  },
  isEgg(id){ return this.eggIds().indexOf(String(id)) >= 0; },
  /* 统一可见性门：未解锁的彩蛋角色，所有列表/图鉴/记录/场景卡都不出现 */
  visible(id){
    id = String(id || '');
    if (!this.flags.eggGate) return true;
    if (!this.isEgg(id)) return true;
    const F14 = this.fx14();
    if (!F14 || !F14.ensure) return false;
    try {
      const f = F14.ensure();
      return !!(f.unlocked && f.unlocked[id] === true);
    } catch(e){ return false; }
  },
  /* caibao_god 只在转述里出现、永远不会被 unlock；那间空屋本身会剧透，显式排除 */
  eggExcluded(){ return ['caibao_god']; },
  visibleHomes(){
    const excluded = this.eggExcluded();
    return this.homes().filter(h => {
      const id = String(this.field(h, ['id','npc','npcId'], ''));
      return !!id && excluded.indexOf(id) < 0 && this.visible(id);
    });
  },
  lockedEggNames(){
    const D = this.data();
    return this.arr(D && D.FX14_NPCS)
      .filter(n => !this.visible(n.id))
      .map(n => String(n.name || ''))
      .filter(Boolean);
  },
  /* 当前应出现的场景：18 点后一律回家；未解锁彩蛋返回 null（哪儿都不出现） */
  npcAt(id){
    id = String(id || '');
    if (!this.visible(id)) { this._profile.eggHidden++; return null; }
    if (this.isNight()){ this._profile.npcPlacements++; return 'home'; }
    if (!this.flags.npcPlacement) return null;
    const h = this.homeOf(id);
    const where = h ? String(this.field(h, ['where','scene','place','dayScene'], 'home')) : 'home';
    this._profile.npcPlacements++;
    return (where === 'home' || !where) ? 'home' : where;
  },
  /* 供 UI 层判断：某个场景该显示哪些 NPC 卡 */
  npcsAt(scene){    const out = [];
    this.homes().forEach(h => {
      const id = String(this.field(h, ['id','npc','npcId'], ''));
      if (!id) return;
      const at = this.npcAt(id);
      if (at && (at === scene || (scene === 'community' && at === 'home'))) out.push(id);
    });
    return out;
  },

  /* 社区公告板 / 贡献榜 / 墙上的名字都直接写人名。
     未解锁的彩蛋角色一旦在这里露面，等于提前剧透，所以在数据出口就滤掉。 */
  patchCommunity(){
    if (!this.flags.eggGate) return;
    if (typeof FX16 === 'undefined' || !FX16) return;
    const self = this;
    const locked = (name) => {
      const n = String(name || '');
      return !!n && self.lockedEggNames().indexOf(n) >= 0;
    };
    const wrap = (key, pick) => {
      if (typeof FX16[key] !== 'function' || FX16[key]._fx21Wrapped) return;
      const orig = FX16[key].bind(FX16);
      const wrapped = function(){
        const v = orig.apply(FX16, arguments);
        return pick(v);
      };
      wrapped._fx21Wrapped = true;
      FX16[key] = wrapped;
      this._wrapped.push('FX16.' + key);
    };
    wrap('posts', v => (Array.isArray(v) ? v : []).filter(p => !locked(p && p.who)));
    wrap('board', v => (Array.isArray(v) ? v : []).filter(r => !locked(r && r.name)));
    wrap('wall', v => (Array.isArray(v) ? v : []).filter(x => !locked(x && x.w && x.w.name)));
  },

  /* =========================================================
     5. 好感 / D. 社区的家 / 留白亲密
     ========================================================= */
  heartsOf(id){
    id = String(id || '');
    /* 先按 id 归属分流，避免对村民 id 调 Romance.rec 产生空记录 */
    try {
      if (typeof Romance !== 'undefined' && Romance &&
          typeof Romance.isCandidate === 'function' && Romance.isCandidate(id)){
        if (typeof Romance.hearts === 'function') return this.num(Romance.hearts(id), 0);
        if (Romance.rec) return this.num(Romance.rec(id).hearts, 0);
      }
    } catch(e){}
    try {
      if (typeof Diva !== 'undefined' && Diva && typeof Diva.def === 'function' &&
          Diva.def(id) && typeof Diva.hearts === 'function') return this.num(Diva.hearts(id), 0);
    } catch(e){}
    /* 普通村民：World.npc(id).hearts（world.js:548） */
    try {
      const W = this.world();
      if (W && typeof W.npc === 'function'){
        const r = W.npc(id);
        if (r && typeof r.hearts === 'number') return this.num(r.hearts, 0);
      }
    } catch(e){}
    try {
      const F15 = this.fx15();
      if (F15 && typeof F15.bond === 'function') return this.num(F15.bond(id).hearts, 0);
    } catch(e){}
    try {
      const F14 = this.fx14();
      if (F14 && typeof F14.aff === 'function') return Math.floor(this.num(F14.aff(id), 0) / 10);
    } catch(e){}
    return 0;
  },
  isPartner(id){
    if (typeof Wedding === 'undefined' || !Wedding || typeof Wedding.partnerId !== 'function') return false;
    try { return String(Wedding.partnerId() || '') === String(id); } catch(e){ return false; }
  },
  isDivaId(id){
    const D = this.data();
    return this.arr(D && D.DIVAS).some(d => String(d.id) === String(id));
  },
  /* 红线白名单：留白亲密只对现实居民开放，8 位虚拟歌姬一律排除。
     允许集合 = DATA.NPCS ∪ DATA.ROMANCE ∪ DATA.FX14_NPCS ∪ {xiangling} ∪ 有家的 NPC */
  intimacyAllowed(id){
    id = String(id || '');
    if (!id) return false;
    const DIVAS = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke'];
    if (DIVAS.indexOf(id) >= 0) return false;
    if (id === 'xiangling') return true;
    const D = this.data();
    if (!D) return false;
    const has = (arr) => Array.isArray(arr) && arr.some(x => x && String(x.id) === id);
    if (has(D.NPCS) || has(D.ROMANCE) || has(D.FX14_NPCS)) return true;
    return !!this.homeOf(id);
  },
  needHearts(id){
    const h = this.homeOf(id);
    return Math.max(0, Math.min(10, this.num(this.field(h, ['needHearts','need','hearts','gate'], 2), 2)));
  },
  canEnter(id){
    if (!this.visible(id)) return { ok:false, reason:'hidden' };
    if (this.isPartner(id) && this.hasKey(id)) return { ok:true, reason:'key' };
    const need = this.needHearts(id);
    if (this.heartsOf(id) >= need) return { ok:true, reason:'hearts' };
    return { ok:false, reason:'hearts', need:need };
  },
  /* 挡门文本：克制，不写「好感 X 心解锁」 */
  blockText(id){
    const h = this.homeOf(id);
    return String(this.field(h, ['blockText','blocked','gateText','lockedText'],
      this.text('home_block', '门虚掩着，里头有人走动。这会儿进去，怕是打扰。')));
  },
  enterHome(id){
    const gate = this.canEnter(id);
    if (!gate.ok){
      this._profile.homeBlocked++;
      return { ok:false, reason:gate.reason, msg:this.blockText(id) };
    }
    const f = this.ensure();
    if (f){
      if (!f.homes[id]) f.homes[id] = { entered:0, stories:[], intimacy:[] };
      f.homes[id].entered = (f.homes[id].entered || 0) + 1;
      if (!Array.isArray(f.homes[id].stories)) f.homes[id].stories = [];
      if (!Array.isArray(f.homes[id].intimacy)) f.homes[id].intimacy = [];
      f.stats.homes = (f.stats.homes || 0) + 1;
    }
    this._profile.homeEntries++;
    this.saveQuiet();
    return { ok:true, id:String(id), reason:gate.reason, home:this.homeDetail(id) };
  },
  homeDetail(id){
    const h = this.homeOf(id) || {};
    const night = this.isNight();
    const indoor = this.lines(this.field(h, ['indoor','inside','room'], []));
    const dayLines = this.lines(this.field(h, ['dayLines','greet','day'], []));
    const nightLines = this.lines(this.field(h, ['night','nightLines','evening'], []));
    const talk = night && nightLines.length ? nightLines : (dayLines.length ? dayLines : indoor);
    return {
      id:String(id),
      name:String(this.field(h, ['name','npcName','owner'], id)),
      emoji:String(this.field(h, ['emoji','icon'], '🏠')),
      doorplate:String(this.field(h, ['doorplate','plate','sign','door','homeName'],
        this.text('home_doorplate', '门牌被摸得发亮。'))),
      desc:String(this.field(h, ['homeDesc','intro','description','desc'], '')),
      indoor: indoor, night: night, lines: talk,
      where: String(this.field(h, ['where','scene','place'], 'home')),
      hearts: this.heartsOf(id), need: this.needHearts(id)
    };
  },
  homeStories(id){
    const all = this.cfg('FX21_HOME_STORIES') || {};
    const raw = this.arr(all[id] || all[String(id)] || []);
    const hearts = this.heartsOf(id);
    const f = this.ensure();
    const seen = (f && f.homes[id] && Array.isArray(f.homes[id].stories)) ? f.homes[id].stories : [];
    return raw.filter((s, i) => {
      const at = this.num(this.field(s, ['at','hearts','need','min'], 0), 0);
      const key = String(this.field(s, ['id','key'], String(i)));
      return at <= hearts && seen.indexOf(key) < 0;
    }).map((s, i) => ({
      key: String(this.field(s, ['id','key'], String(i))),
      at: this.num(this.field(s, ['at','hearts','need','min'], 0), 0),
      title: String(this.field(s, ['title','name'], '一件小事')),
      lines: this.lines(this.field(s, ['lines','text','story'], [])),
      mood: String(this.field(s, ['mood','kind','tone'], 'quiet'))
    }));
  },
  /* 两位歌姬没有 FX21_HOMES 条目，HOME_STORIES 改由星海剧院按心数触发，不走社区家门 */
  divaIds(){ return ['tianyi','miku']; },
  divaStories(){
    const out = [];
    this.divaIds().forEach(id => {
      this.homeStories(id).forEach(s => out.push(Object.assign({ id:id }, s)));
    });
    return out;
  },
  playHomeStory(id, key){
    const list = this.homeStories(id);
    const st = list.find(x => x.key === String(key)) || list[0];
    if (!st) return { ok:false };
    const f = this.ensure();
    if (f && f.homes[id]){
      if (!Array.isArray(f.homes[id].stories)) f.homes[id].stories = [];
      if (f.homes[id].stories.indexOf(st.key) < 0) f.homes[id].stories.push(st.key);
      f.stats.stories = (f.stats.stories || 0) + 1;
    }
    this.pushStory({
      key:'home:' + id + ':' + st.key,
      priority:8,
      title:'🏠 ' + st.title,
      lines: st.lines.length ? st.lines : [this.text('home_story', '屋里的话说到一半，谁也没催。')],
      opts:{ speaker:id, badge:'家里', portraitId:String(id), kind:'homeStory' },
      id:String(id)
    });
    this.saveQuiet();
    return { ok:true, story:st };
  },
  /* 留白亲密：虚拟歌姬一律不进 married 分支（硬边界） */
  intimacyFor(id){
    const I = this.cfg('FX21_INTIMACY') || {};
    const out = [];
    const hearts = this.heartsOf(id);
    /* 真实结构：preMarriage / married 都是 [{id,stage,title,lines[]}]，按天轮转取一条 */
    const pick = (list) => {
      const a = this.arr(list);
      if (!a.length) return null;
      return a[(this.day() + String(id).length) % a.length];
    };
    if (hearts >= 8 && !this.isPartner(id) && this.intimacyAllowed(id)){
      const s = pick(I.preMarriage);
      if (s) out.push({ kind:'preMarriage',
        title:String(this.field(s, ['title','name'], this.text('intimacy_pre','还没说出口'))),
        lines:this.lines(this.field(s, ['lines','text'], [])) });
    }
    /* 硬边界：虚拟歌姬 id 一律不进 married 分支 */
    if (this.isPartner(id) && this.intimacyAllowed(id)){
      const s = pick(I.married);
      if (s) out.push({ kind:'married',
        title:String(this.field(s, ['title','name'], this.text('intimacy_married','两个人的晚上'))),
        lines:this.lines(this.field(s, ['lines','text'], [])) });
    }
    return out;
  },

  /* =========================================================
     6. E. 写信留言约次日约会
     ========================================================= */
  letterTemplates(){
    const L = this.cfg('FX21_LETTERS') || {};
    const raw = this.arr(this.field(L, ['templates','notes','options'], []));
    return raw.map((t, i) => ({
      id: String(this.field(t, ['id','key'], 'note_' + i)),
      label: String(this.field(t, ['label','title','name'], '留一句话')),
      text: String(this.field(t, ['text','line','body'], this.text('letter_default', '明天见。'))),
      date: !!(this.field(t, ['date','isDate','dateKind'], false))
    }));
  },
  sendLetter(id, templateId){
    if (!this.visible(id)) return { ok:false, msg:'这会儿找不到人。' };
    const tpl = this.letterTemplates().find(t => t.id === String(templateId));
    if (!tpl) return { ok:false, msg:'没挑好写什么。' };
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    f.letters[String(id)] = { day:this.day(), templateId:tpl.id };
    f.stats.letters = (f.stats.letters || 0) + 1;
    this._profile.lettersSent++;
    this.saveQuiet();
    return { ok:true, id:String(id), template:tpl };
  },
  letterOf(id){ const f = this.ensure(); return f ? (f.letters[String(id)] || null) : null; },
  hasDateEvent(id){
    /* 优先读 FX15 每心剧情里的 date，其次 Romance.def(id).events */
    try {
      const D = this.data();
      const S = D && D.FX15_HEART_STORIES;
      const list = this.arr(S && S[id]);
      if (list.some(x => String(this.field(x, ['kind','type'], '')) === 'date')) return true;
    } catch(e){}
    try {
      if (typeof Romance !== 'undefined' && Romance && typeof Romance.def === 'function'){
        const def = Romance.def(id);
        if (def && Array.isArray(def.events) && def.events.length) return true;
      }
    } catch(e){}
    try {
      if (typeof Diva !== 'undefined' && Diva && typeof Diva.def === 'function'){
        const def = Diva.def(id);
        if (def && Array.isArray(def.events) && def.events.length) return true;
      }
    } catch(e){}
    return false;
  },
  letterReply(id, hasDate){
    const L = this.cfg('FX21_LETTERS') || {};
    const replies = this.field(L, ['replies','answers'], {}) || {};
    const one = replies[id] || replies[String(id)] || replies.default || {};
    const key = hasDate ? 'tomorrow' : 'none';
    const fallback = hasDate
      ? this.text('letter_tomorrow', '字条压在门边，第二天有人先到了一步。')
      : this.text('letter_none', '字条还在门边，没人提明天的事。');
    return this.lines(this.field(one, [key, 'line', 'text'], fallback));
  },
  checkLetters(){
    const f = this.ensure();
    if (!f || !this.flags.letters) return { resolved:0 };
    const today = this.day();
    let n = 0;
    Object.keys(f.letters).forEach(id => {
      const L = f.letters[id];
      if (!L || this.num(L.day, 0) >= today) return;      /* 只处理昨天及更早 */
      if (!this.visible(id)) { delete f.letters[id]; return; }
      const hasDate = this.hasDateEvent(id);
      const lines = this.letterReply(id, hasDate);
      const dateEv = this.cfg('FX21_LETTERS') || {};
      if (hasDate){
        const ev = this.field(dateEv, ['dateEvent','date'], null);
        const extra = this.lines(this.field(ev, ['lines','text'], ev));
        extra.forEach(x => { if (lines.indexOf(x) < 0) lines.push(x); });
      }
      this.pushStory({
        key:'letter:' + id + ':' + this.num(L.day, 0),
        priority:12,
        title: hasDate ? '💌 次日的回音' : '📝 门边的字条',
        lines: lines.length ? lines : [this.text('letter_none', '字条还在门边。')],
        opts:{ speaker:id, badge:hasDate ? '次日' : '字条', portraitId:String(id), kind:'letter' },
        id:String(id)
      });
      delete f.letters[id];
      n++;
      this._profile.lettersResolved++;
    });
    if (n) this.saveQuiet();
    return { resolved:n };
  },

  /* =========================================================
     7. F. 结婚钥匙 / 离婚诀别信
     ========================================================= */
  /* 不新增 item（ITEM_LIST 407 / DATA.ITEMS 383 / collectTotal 318 是硬断言），
     默认复用已有 sx_photo，只替换展示文案。 */
  keyItem(){
    const K = this.cfg('FX21_KEYS') || {};
    const D = this.data();
    const cand = String(this.field(K, ['item','itemId','id'], 'sx_photo'));
    if (D && typeof D.item === 'function'){
      try { if (D.item(cand)) return cand; } catch(e){}
    }
    return 'sx_photo';
  },
  keyTitle(){
    const K = this.cfg('FX21_KEYS') || {};
    return String(this.field(K, ['itemName','title','name'], this.text('key_title', '一把钥匙')));
  },
  keyLines(){
    const K = this.cfg('FX21_KEYS') || {};
    const l = this.lines(this.field(K, ['giveLines','lines','text','display'], []));
    return l.length ? l : [this.text('key_given', '门牌底下多了一把钥匙，谁也没提是什么时候配的。')];
  },
  hasKey(id){
    const f = this.ensure();
    return !!(f && f.keys && f.keys[String(id)]);
  },
  farewell(){
    const F = this.cfg('FX21_FAREWELL') || {};
    const main = this.lines(this.field(F, ['lines','text','letter'], []));
    const after = this.lines(this.field(F, ['afterLines','epilogue'], []));
    const lines = main.concat(after);
    return {
      title:String(this.field(F, ['title','name'], '一封没寄出的信')),
      lines:lines.length ? lines : [this.text('farewell', '柜子最底层多了一封信，信封没写收件人。')],
      albumText:String(this.field(F, ['albumText','album'],
        after[0] || main[main.length - 1] || this.text('farewell_album', '那一页折了角，没再摊平。')))
    };
  },
  patchWedding(){
    if (!this.flags.wedding) return;
    const self = this;
    if (typeof Wedding === 'undefined' || !Wedding) return;
    /* 7.1 host：成婚后发钥匙 + 解锁伴侣家常驻进入 */
    if (typeof Wedding.host === 'function' && !Wedding.host._fx21Wrapped){
      const orig = Wedding.host.bind(Wedding);
      const wrapped = function(){
        const r = orig.apply(Wedding, arguments);
        try {
          if (r && r.ok && r.id){
            const f = self.ensure();
            const item = self.keyItem();
            self.world() && self.world().add(item, 1);
            if (f){
              f.keys[String(r.id)] = { day:self.day(), item:item };
              f.wedding.lastHostDay = self.day();
            }
            self._profile.weddings++;
            self.pushStory({
              key:'key:' + r.id + ':' + self.day(), priority:14,
              title:'🔑 ' + self.keyTitle(),
              lines:self.keyLines(),
              opts:{ speaker:String(r.id), badge:'成婚', portraitId:String(r.id), kind:'key' },
              id:String(r.id)
            });
            self.saveQuiet();
          }
        } catch(e){}
        return r;
      };
      wrapped._fx21Wrapped = true;
      Wedding.host = wrapped;
      self._wrapped.push('Wedding.host');
    }
    /* 7.2 divorce：诀别信进队列 + 相册 + 回收钥匙 */
    if (typeof Wedding.divorce === 'function' && !Wedding.divorce._fx21Wrapped){
      const orig = Wedding.divorce.bind(Wedding);
      const wrapped = function(){
        const before = (typeof Wedding.partnerId === 'function') ? (function(){
          try { return Wedding.partnerId(); } catch(e){ return null; }
        })() : null;
        const r = orig.apply(Wedding, arguments);
        try {
          if (r && r.ok){
            const id = String(before || r.id || '');
            const fw = self.farewell();
            const f = self.ensure();
            if (f){
              if (id) delete f.keys[id];
              f.wedding.lastDivorceDay = self.day();
            }
            const F14 = self.fx14();
            if (F14 && typeof F14.addAlbum === 'function'){
              try { F14.addAlbum(fw.title, fw.albumText, '✉️'); } catch(e){}
            }
            self._profile.divorces++;
            self.pushStory({
              key:'farewell:' + id + ':' + self.day(), priority:18,
              title:'✉️ ' + fw.title, lines:fw.lines,
              opts:{ speaker:id, badge:'诀别', portraitId:id, kind:'farewell' }, id:id
            });
            self.saveQuiet();
          }
        } catch(e){}
        return r;
      };
      wrapped._fx21Wrapped = true;
      Wedding.divorce = wrapped;
      self._wrapped.push('Wedding.divorce');
    }
  },

  /* =========================================================
     8. G. 引导收编 / 文本替换
     ========================================================= */
  /* data17 真实结构：help/shengxuan 每条是 {id,title|topic,lines[]} */
  guideRow(x, i, defTag){
    if (typeof x === 'string') return { tag:defTag, title:'第 ' + (i+1) + ' 条', text:x };
    const l = this.lines(this.field(x, ['lines','text','line','desc','body'], []));
    return {
      tag:String(this.field(x, ['tag','topic','key'], defTag)),
      title:String(this.field(x, ['title','topic','name'], '第 ' + (i+1) + ' 条')),
      text:l.length ? l.join(' ') : String(this.field(x, ['text','desc'], ''))
    };
  },
  guideHelp(){
    const G = this.cfg('FX21_GUIDE') || {};
    return this.arr(this.field(G, ['help','helpLines','tips'], [])).map((x, i) => this.guideRow(x, i, '山谷'));
  },
  guideShengxuan(){
    const G = this.cfg('FX21_GUIDE') || {};
    return this.arr(this.field(G, ['shengxuan','shengxuanTips','guide'], [])).map((x, i) => this.guideRow(x, i, '攻略'));
  },
  /* 把 12 条攻略真正并进晟轩的「今日一句」池子。
     只放在 FX21_GUIDE 里没人会说，玩家永远看不到；并进 SX_TIPS 之后
     走的是既有的 nextTip / learn 流程，听完还会进他的已听列表。 */
  installGuide(){
    if (!this.flags.guide) return 0;
    const D = this.data();
    if (!D || !Array.isArray(D.SX_TIPS)) return 0;
    const rows = this.guideShengxuan();
    let added = 0;
    rows.forEach((g, i) => {
      const id = 'g21_' + i;
      if (D.SX_TIPS.some(t => t && String(t.id) === id)) return;
      const title = String(g.tag || g.title || ('攻略 ' + (i + 1)));
      const text = String(g.text || '').trim();
      if (!text) return;
      D.SX_TIPS.push({ id:id, tag:'攻略', title:title, text:text,
                       reward:{ exp:20 }, _fx21:true });
      added++;
    });
    if (added){
      D.SX_TIP_MAP = {};
      D.SX_TIPS.forEach(t => { if (t && t.id) D.SX_TIP_MAP[t.id] = t; });
      this._profile.guideTips = added;
    }
    return added;
  },
  /* 兼容数组 / 对象两种形状；只做纯字符串映射，不改 DOM 结构 */
  textTargets(){
    const raw = this.cfg('FX21_TEXT_TARGETS');
    const T = this.cfg('FX21_TEXTS') || {};
    const out = [];
    const push = (from, to) => {
      if (from === null || from === undefined) return;
      const f = String(from);
      if (!f) return;
      let t = to;
      if (t && typeof t === 'object') t = this.field(t, ['to','text','line'], '');
      if (typeof t === 'string' && t && T[t]) t = T[t];   /* to 允许是 TEXTS 的 key */
      if (typeof t !== 'string' || !t) t = this.text('hint_soft', f);
      out.push({ from:f, to:t });
    };
    if (Array.isArray(raw)){
      raw.forEach(x => {
        if (!x) return;
        if (typeof x === 'string'){ push(x, ''); return; }
        /* data17 真实结构：{where, oldHint, key}；key 是 FX21_TEXTS 的 key */
        push(this.field(x, ['from','target','old','oldHint','source','selector'], ''),
             this.field(x, ['to','text','key','replacement'], ''));
      });
    } else if (raw && typeof raw === 'object'){
      Object.keys(raw).forEach(k => push(k, raw[k]));
    }
    return out;
  },
  replaceText(s){
    if (!this.flags.guideInline) return String(s == null ? '' : s);
    let out = String(s == null ? '' : s);
    const targets = this.textTargets();
    for (let i = 0; i < targets.length; i++){
      const t = targets[i];
      if (out.indexOf(t.from) >= 0){
        out = out.split(t.from).join(t.to);
        this._profile.textReplacements++;
      }
    }
    return out;
  },

  /* =========================================================
     9. 统一事件队列（去重 + 优先级；与 UI10 / FX15 队列互斥由 ui17 处理）
     ========================================================= */
  pushStory(p){
    if (!p || !this.flags.storyQueue) return null;
    const key = String(p.key || (String(p.title || '') + ':' + (p.lines || []).join('|')));
    if (this._storyShowing && this._storyCurrent && this._storyCurrent.key === key){
      this._profile.storyDeduped++; return null;
    }
    if (this.storyQueue.some(x => x.key === key)){ this._profile.storyDeduped++; return null; }
    const item = Object.assign({ priority:0, key:key }, p);
    this.storyQueue.push(item);
    this.storyQueue.sort((a, b) => (this.num(b.priority, 0) - this.num(a.priority, 0)));
    this._profile.storiesQueued++;
    this.fire('fx21Story', { queued:this.storyQueue.length });
    return item;
  },
  nextStory(){
    if (this._storyShowing || !this.storyQueue.length) return null;
    const item = this.storyQueue[0];
    this.fire('fx21StoryReady', { item:item });
    return item;
  },
  storyBusy(){ return !!this._storyShowing; },
  storyShown(item){ this._storyShowing = true; this._storyCurrent = item || null; },
  closeStory(){
    const item = this._storyCurrent;
    this._storyShowing = false;
    this._storyCurrent = null;
    if (item){ const i = this.storyQueue.indexOf(item); if (i >= 0) this.storyQueue.splice(i, 1); }
    this.fire('fx21Story', { queued:this.storyQueue.length });
    return true;
  },

  /* =========================================================
     10. 初始化：加载期只动 DATA 与函数引用，不读存档
     ========================================================= */
  init(){
    try { this.installRegion(); } catch(e){}
    try { this.patchMapsConsumers(); } catch(e){}
    try { this.installAbyssPools(); } catch(e){}
    try { this.installGuide(); } catch(e){}
    try { this.patchCommunity(); } catch(e){}
    try { this.patchWedding(); } catch(e){}
    const H = this.hooks(), self = this;
    if (H){
      H.on('loaded', () => { try { self.ensure(); } catch(e){} });
      H.on('dayStart', () => { try { self.checkLetters(); } catch(e){} });
      H.on('newDay',   () => { try { self.checkLetters(); } catch(e){} });
    }
    this.fire('fx21Ready', { version:this.version });
  },

  /* =========================================================
     11. 诊断
     ========================================================= */
  wrappedList(){ return this._wrapped.slice(); },
  mapCount(){ const D = this.data(); return D && Array.isArray(D.MAPS) ? D.MAPS.length : 0; },
  sceneCount(){ const D = this.data(); return D && Array.isArray(D.SCENES) ? D.SCENES.length : 0; },
  profile(){ return Object.assign({}, this._profile, {
    storyQueue:this.storyQueue.length, storyShowing:this._storyShowing,
    wrapped:this._wrapped.length, clockMin:this.clockMin(), isNight:this.isNight()
  }); },
  diagnostics(){
    const D = this.data(), f = this.ensure();
    const has = k => !!(D && D[k]);
    return {
      version:this.version,
      flags:Object.assign({}, this.flags),
      data:{
        region:has('FX21_ABYSS_REGION'), events:has('FX21_ABYSS_EVENTS'), relics:has('FX21_ABYSS_RELICS'),
        homes:has('FX21_HOMES'), letters:has('FX21_LETTERS'), homeStories:has('FX21_HOME_STORIES'),
        intimacy:has('FX21_INTIMACY'), keys:has('FX21_KEYS'), farewell:has('FX21_FAREWELL'),
        guide:has('FX21_GUIDE'), texts:has('FX21_TEXTS'), textTargets:has('FX21_TEXT_TARGETS')
      },
      abyssId:this.ABYSS, homeClockMin:this.HOME,
      maps:this.mapCount(), mapTotal:(D && D.MAP_TOTAL), scenes:this.sceneCount(),
      regionName:(D && D.mapById && D.mapById(this.ABYSS)) ? D.mapById(this.ABYSS).name : null,
      floors:this.floors().length, events:this.eventCount(), relics:this.relicCount(),
      homes:this.homes().length, visibleHomes:this.visibleHomes().length,
      visibleNpcs:this.visibleHomes().length, lockedEggNames:this.lockedEggNames(),
      excludedHomes:this.eggExcluded(), divaStoryIds:this.divaIds(),
      route:(f && f.route) || '', relic:(f && f.relic) || '',
      letters:f ? Object.keys(f.letters).length : 0,
      keys:f ? Object.keys(f.keys).length : 0,
      clockMin:this.clockMin(), isNight:this.isNight(),
      wrapped:this._wrapped,
      api:[
        'ensure','cfg','field','lines','text','installRegion','regionCfg','floors',
        'floorOf','floorTitle','floorLine','floorHue',
        'patchMapsConsumers','installAbyssPools','eventCount','relicCount',
        'routeOptions','relicOptions','companionBonus','chooseRoute','route',
        'homes','homeOf','eggIds','isEgg','visible','visibleHomes','eggExcluded','lockedEggNames',
        'npcAt','npcsAt',        'heartsOf','isPartner','isDivaId','intimacyAllowed','needHearts','canEnter','blockText',
        'enterHome','homeDetail','homeStories','divaIds','divaStories','playHomeStory','intimacyFor',
        'letterTemplates','sendLetter','letterOf','hasDateEvent','letterReply','checkLetters',
        'keyItem','keyTitle','keyLines','hasKey','farewell','patchWedding',
        'guideRow','guideHelp','guideShengxuan','textTargets','replaceText',
        'pushStory','nextStory','storyBusy','storyShown','closeStory',
        'wrappedList','mapCount','sceneCount','profile','diagnostics'
      ],
      profile:this.profile()
    };
  }
};

/* 脚本在 body 末尾、boot.js 之前：DOM 已就绪但 state 仍为 null。
   init() 只注入 DATA / 包装函数 / 注册钩子，任何存档访问都在运行时。 */
FX21.init();
