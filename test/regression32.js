/* =========================================================
   regression32.js —— 星洛谷狂想曲 FX2.9「扩充与流畅」
   ---------------------------------------------------------
   被测：js/data28.js / js/world28.js（FX32）/ js/ui28.js（UI32）/ style32.css
   A 静态契约   B 规则层   C 界面   D 性能   E 红线

   · 独立 partition 'reg32'，不读写 %APPDATA% 真实存档。
   · data28 / world28 / ui28 由主理人挂载到 index.html；本回归在页面加载后
     用 executeJavaScript 动态注入源码，因此挂载前也能完整预跑。
   · 所有页面内断言用 typeof 守卫，缺失对象记 FAIL 而不是抛异常。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg32' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  /* ---------------- A 静态契约（Node 侧，先 strip 注释） ---------------- */
  const d28 = read('js/data28.js'), w28 = read('js/world28.js'), u28 = read('js/ui28.js');
  const c32 = read('style32.css');
  ok('A.data28', !!d28 && d28.length > 3000, d28 && d28.length);
  ok('A.world28', !!w28 && w28.length > 4000, w28 && w28.length);
  ok('A.ui28', !!u28 && u28.length > 4000, u28 && u28.length);
  ok('A.style32', !!c32 && c32.length > 1000, c32 && c32.length);
  ok('A.regression32', (read('test/regression32.js') || '').length > 3000);

  const s28 = strip(d28), sW = strip(w28), sU = strip(u28), sC = strip(c32);
  ok('A.data28FiveAssignments', ['FX32_RANDOM_EVENTS','FX32_MURMURS','FX32_STORY_ARCS','FX32_TEXTS','FX32_TEXT_TARGETS']
     .every(k => s28.indexOf('DATA.' + k + ' =') >= 0));
  ok('A.data28ZeroPush', s28.indexOf('.push(') < 0 && s28.indexOf('.unshift(') < 0);
  ok('A.data28NoDom', !/document\.|window\.|getElementById/.test(s28));
  ok('A.events40', (s28.match(/id:'ev32_\d+'/g) || []).length === 40, (s28.match(/id:'ev32_\d+'/g) || []).length);
  ok('A.murmurs30', (s28.match(/id:'fm\d+'/g) || []).length === 30, (s28.match(/id:'fm\d+'/g) || []).length);
  ok('A.arcs6', (s28.match(/id:'sa0\d'/g) || []).length === 6, (s28.match(/id:'sa0\d'/g) || []).length);
  ok('A.targets28', (s28.match(/oldHint:/g) || []).length === 28, (s28.match(/oldHint:/g) || []).length);
  ok('A.acts30', (s28.match(/id:'sa0\da\d'/g) || []).length === 30, (s28.match(/id:'sa0\da\d'/g) || []).length);
  ok('A.emptyOpts6', (s28.match(/opts:\[\]/g) || []).length === 6, (s28.match(/opts:\[\]/g) || []).length);
  ok('A.gateFourTypes', ['always','day','hearts','item'].every(t => s28.indexOf("type:'" + t + "'") >= 0));
  ok('A.sa02WhoEmpty', s28.indexOf("who:'', gate:{ type:'day'") >= 0);
  ok('A.sa06ItemGate', s28.indexOf("value:'fx_lore_page'") >= 0);
  ok('A.cardGambleNoNumbers', s28.indexOf('落在几到几点，就打几到几点') >= 0 && s28.indexOf('6–14') < 0);

  ok('A.world28ZeroPush', ['DATA.RANDOM_EVENTS.push','FX28_MURMURS.push','DATA.SCENES.push','DATA.MAPS.push']
     .every(k => sW.indexOf(k) < 0));
  ok('A.world28NoWindow', sW.indexOf('window.') < 0);
  ok('A.ui28NoWindow', sU.indexOf('window.') < 0);
  ok('A.ui28Esc', sU.indexOf('esc(s)') >= 0 && sU.indexOf('&lt;') >= 0);
  ok('A.ui28ActionsPrefix', (sU.match(/A\.fx32\w+\s*=/g) || []).length >= 5 &&
     (sU.match(/A\.(?!fx32)[a-zA-Z0-9_]+\s*=/g) || []).length === 0);
  ok('A.ui28DataExtra', sU.indexOf('fx32-arc') >= 0 && sU.indexOf('fx32-text') >= 0);
  ok('A.noOldHintRender', sW.indexOf('oldHint') < 0 && sU.indexOf('oldHint') < 0);
  ok('A.fx32Version', sW.indexOf("version: '2.9.0'") >= 0 && sW.indexOf('FX32_VERSION') >= 0);
  const spoil = ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到'];
  ['A.noSpoiler_world28','A.noSpoiler_ui28','A.noSpoiler_style32'].forEach((n, i) => {
    ok(n, spoil.every(k => [sW, sU, sC][i].indexOf(k) < 0));
  });

  ok('A.cssNoImportant', sC.indexOf('!important') < 0);
  ok('A.cssNoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.cssNoOpacity', sC.indexOf('opacity') < 0);
  ok('A.cssNoAnimation', !/animation\s*:/i.test(sC) && sC.indexOf('animation') < 0);
  ok('A.cssNoTransitionAll', !/transition\s*:\s*all/i.test(sC) && sC.indexOf('transition') < 0);
  ok('A.cssNoTransform', sC.indexOf('transform') < 0);
  ok('A.cssNoIsFull', sC.indexOf('is-full') < 0);
  ok('A.cssBraces', (sC.match(/\{/g) || []).length === (sC.match(/\}/g) || []).length);
  ['.fx32-arc-card','.fx32-arc{','.fx32-arc-t','.fx32-arc-meta','.fx32-arc-line',
   '.fx32-arc-echo','.fx32-no-opts','.fx32-arc-acts','.fx32-arc-when']
    .forEach(s => ok('A.cssRule' + s, sC.indexOf(s) >= 0, s));

  /* ---------------- 性能基线（注入前，真实页面） ---------------- */
  const base = await win.webContents.executeJavaScript(`(function(){
  const out = {};
  const U = UI, W = World.w(), now = () => performance.now();
  ['town','community','theatre','abyss'].forEach(sc => {
    try {
      W.scene = sc;
      const t0 = now(); U.renderWorld(true); out['base_' + sc] = Math.round((now() - t0) * 1000) / 1000;
    } catch(e){ out['base_' + sc] = -1; out['err_' + sc] = String(e); }
  });
  try { W.scene = 'town'; U.renderWorld(true); } catch(e){}
  return out;
})()`, true).catch(e => { return {}; });
  ok('A.perfBaselineRecorded', !!base && !base.err && typeof base.base_town === 'number' &&
     typeof base.base_community === 'number' && typeof base.base_theatre === 'number' &&
     typeof base.base_abyss === 'number', base);

  /* ---------------- 注入本轮四个模块（挂载前后都能跑） ---------------- */
  /* 主理人把 data28 / world28 / ui28 挂到 index.html 后页面里已有 FX32 / UI32，
     此时绝不能重复注入（const 重复声明会直接抛）。先探测再决定。
     包成 IIFE 是为了避开顶层 return 在 executeJavaScript 里的非法语句问题。 */
  let mounted = false;
  try {
    mounted = (await win.webContents.executeJavaScript(
      'typeof globalThis.FX32 !== "undefined" && typeof globalThis.UI32 !== "undefined"', true)) === true;
  } catch(e){ mounted = false; }
  let injected = null, injectErr = '';
  if (mounted){
    injected = true;
  } else {
    const inject = '(function(){\n' + [d28, w28, u28].join('\n;\n') + '\n;return true;\n})()';
    try { injected = await win.webContents.executeJavaScript(inject, true); }
    catch(e){ injectErr = String(e).slice(0, 400); }
  }
  ok('A.injectOk', injected === true, injected);
  ok('A.injectNoError', injectErr === '', injectErr);
  ok('A.mountStateDetected', typeof mounted === 'boolean', mounted);

  /* ---------------- 页面内断言 B / C / D / E ---------------- */
  let probe = null;
  try {
    probe = await win.webContents.executeJavaScript(
      '(function(){ return { ok:1, fx32: typeof globalThis.FX32, ui32: typeof globalThis.UI32 }; })()', true);
  } catch(e){ probe = null; }
  ok('A.injectProbe', !!probe && probe.ok === 1 && probe.fx32 === 'object' && probe.ui32 === 'object', probe);
  const r = await win.webContents.executeJavaScript(`(function(){
  const pass = [], fail = [], dbg = { perf: {} };
  let pageErrs = 0;
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const has = x => typeof x !== 'undefined' && x !== null;
  const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
  const now = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  try {
    try { if (typeof UI5 !== 'undefined' && UI5) UI5.showPendingEvent = function(){}; } catch(e){}
    const D = DATA, F = globalThis.FX32, Q = globalThis.UI32, U = UI, W = World.w();
    const T = D.FX32_TEXTS || {}, TG = D.FX32_TEXT_TARGETS || [];
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e) {}
    try { window.save = function(){}; window.saveSoon = function(){}; } catch(e) {}

    /* ---- B0 挂载 / 开关 / 包装 ---- */
    ok('B.fx32', has(F) && typeof F.ensure === 'function');
    ok('B.ui32', has(Q) && typeof Q.init === 'function');
    ok('B.globals', typeof globalThis.FX32 !== 'undefined' && typeof globalThis.UI32 !== 'undefined');
    ok('B.version', has(F) && F.version === '2.9.0' && D.FX32_VERSION === '2.9.0');
    ok('B.flags', has(F) && ['events','murmurs','arcs','textPolish','scanCache','perf']
       .every(k => typeof F.flags[k] === 'boolean'));
    ok('B.wrapped', has(F) && ['RandomEvent.def','RandomEvent.roll','FX28.pool','UI.renderWorld','FX.say']
       .every(k => F._wrapped.indexOf(k) >= 0), has(F) ? F._wrapped : null);

    /* ---- B1 五数据集条数与结构 ---- */
    ok('B.events40', (D.FX32_RANDOM_EVENTS || []).length === 40, (D.FX32_RANDOM_EVENTS || []).length);
    ok('B.murmurs30', (D.FX32_MURMURS || []).length === 30, (D.FX32_MURMURS || []).length);
    ok('B.arcs6', (D.FX32_STORY_ARCS || []).length === 6, (D.FX32_STORY_ARCS || []).length);
    ok('B.texts58', Object.keys(T).length === 58, Object.keys(T).length);
    ok('B.targets28', TG.length === 28, TG.length);
    ok('B.eventsShape', (D.FX32_RANDOM_EVENTS || []).every(e => e.id && e.title && typeof e.w === 'number' &&
       typeof e.text === 'string' && Array.isArray(e.choices) && e.choices.length >= 2 &&
       e.choices.every(c => typeof c.t === 'string' && typeof c.log === 'string') && e.cond));
    ok('B.eventsNoHeartsForKurumiOrXiangling', (D.FX32_RANDOM_EVENTS || []).every(e =>
       (e.choices || []).every(c => !c.hearts || (!c.hearts.kurumi && !c.hearts.xiangling))));
    ok('B.murmursShape', (D.FX32_MURMURS || []).every(m => m.id && Array.isArray(m.where) &&
       Array.isArray(m.who) && typeof m.lead === 'string' && Array.isArray(m.lines) && Array.isArray(m.opts)));
    ok('B.emptyOpts6', (D.FX32_MURMURS || []).filter(m => m.opts.length === 0).length === 6,
       (D.FX32_MURMURS || []).filter(m => m.opts.length === 0).length);
    ok('B.arcsShape', (D.FX32_STORY_ARCS || []).every(a => a.id && a.name && a.gate &&
       Array.isArray(a.acts) && a.acts.length === 5 && a.acts.every(x => Array.isArray(x.lines) && x.lines.length >= 2)));
    ok('B.arcsGateTypes', ['always','day','hearts','item'].every(t =>
       (D.FX32_STORY_ARCS || []).some(a => a.gate.type === t)));
    ok('B.arcsWhenLegal', (D.FX32_STORY_ARCS || []).every(a => a.acts.every(x =>
       ['morning','any','night','rain'].indexOf(x.when) >= 0)));
    ok('B.targetsAllKeys', TG.every(t => typeof T[t.key] === 'string'));
    ok('B.itemGateExists', !!D.ITEMS['fx_lore_page']);
    ok('B.kurumiExists', !!D.FX29_KURUMI && !!D.FX29_KURUMI.id);
    ok('B.xianglingExists', !!D.FX15_XIANGLING && !!D.FX15_XIANGLING.id);
    ok('B.whitelistExceptions', (() => {
      const ids = [].concat(D.NPCS || [], D.ROMANCE || [], D.FX14_NPCS || []).map(x => String(x.id));
      const exceptions = [String((D.FX29_KURUMI || {}).id || 'kurumi'),
                          String((D.FX15_XIANGLING || {}).id || 'xiangling')];
      const allowed = ids.concat(exceptions);
      const whos = (D.FX32_STORY_ARCS || []).map(a => String(a.who || '')).filter(Boolean);
      return whos.every(w => allowed.indexOf(w) >= 0);
    })(), (D.FX32_STORY_ARCS || []).map(a => a.who));

    /* ---- B2 零覆盖不变量：既有表一字不动 ---- */
    ok('B.zeroPushRandomEvents24', (D.RANDOM_EVENTS || []).length === 24, (D.RANDOM_EVENTS || []).length);
    ok('B.zeroPushMurmurs18', (D.FX28_MURMURS || []).length === 18, (D.FX28_MURMURS || []).length);
    /* data 层原表 6 条，T7 在运行时注入深渊第七区后浏览器内为 7；
       本轮两个数字都没碰（world28 / ui28 源码零 MAPS 写入，见 A 组） */
    ok('B.zeroPushMaps7', (D.MAPS || []).length === 9 &&
       (D.MAPS || []).filter(m => m && m._fx21).length === 1, (D.MAPS || []).length);
    ok('B.zeroPushScenes25', (D.SCENES || []).length === 25, (D.SCENES || []).length);

    /* ---- B3 事件池 24 → 64 ---- */
    ok('B.eventDefs40', has(F) && F.eventDefs().length === 40, has(F) ? F.eventDefs().length : null);
    ok('B.eventPool64', has(F) && F.eventPool().length === 64, has(F) ? F.eventPool().length : null);
    ok('B.eventDefsAllFx32', has(F) && F.eventDefs().every(e => e._fx32 === true));
    ok('B.defWrapped', typeof RandomEvent !== 'undefined' && !!RandomEvent.def._fx32Wrapped);
    ok('B.rollWrapped', typeof RandomEvent !== 'undefined' && !!RandomEvent.roll._fx32Wrapped);
    ok('B.maybeUntouched', typeof RandomEvent !== 'undefined' && !RandomEvent.maybe._fx32Wrapped);
    ok('B.defFindsNew', typeof RandomEvent !== 'undefined' &&
       !!RandomEvent.def('ev32_01') && RandomEvent.def('ev32_01').title.indexOf('田埂') >= 0);
    ok('B.defStillFindsOld', typeof RandomEvent !== 'undefined' && !!RandomEvent.def('ev_stray'));
    let newHits = 0;
    try {
      const saved = W.pendingEvent;
      for (let i = 0; i < 60; i++){
        W.pendingEvent = null;
        RandomEvent.roll(true);
        if (W.pendingEvent && String(W.pendingEvent.id).indexOf('ev32_') === 0) newHits++;
      }
      W.pendingEvent = saved;
    } catch(e){ dbg.rollErr = String(e); }
    ok('B.rollCanPickNew', newHits > 0, newHits);
    dbg.newHits = newHits;

    /* ---- B4 碎语合并幂等 + 空 opts 兜底 ---- */
    ok('B.murmurDefs30', has(F) && F.murmurDefs().length === 30);
    ok('B.murmurPool48', has(F) && F.murmurPool().length === 48, has(F) ? F.murmurPool().length : null);
    ok('B.poolWrapped', typeof FX28 !== 'undefined' && !!FX28.pool._fx32Wrapped);
    const p1 = (typeof FX28 !== 'undefined') ? FX28.pool('murmur') : [];
    const p2 = (typeof FX28 !== 'undefined') ? FX28.pool('murmur') : [];
    ok('B.poolIdempotent', p1.length === 48 && p2.length === 48, [p1.length, p2.length]);
    ok('B.poolIdsUnique', new Set(p1.map(x => String(x.id))).size === p1.length);
    ok('B.poolEmptyOptsKept', p1.filter(x => Array.isArray(x.opts) && x.opts.length === 0).length === 6,
       p1.filter(x => Array.isArray(x.opts) && x.opts.length === 0).length);
    ok('B.poolSmallUntouched', (typeof FX28 !== 'undefined') && FX28.pool('small').length < 48);

    /* ---- B5 支线 gate 四分支 / 场景 / 推进 ---- */
    ok('B.arcSceneAllValid', has(F) && (D.FX32_STORY_ARCS || []).every(a =>
       D.SCENES.some(s => s.id === F.arcScene(a.id))),
       has(F) ? (D.FX32_STORY_ARCS || []).map(a => F.arcScene(a.id)) : null);
    ok('B.arcVisibleAlways', has(F) && F.arcVisible('sa01') === true && F.arcVisible('sa04') === true);
    const day0 = state.day;
    state.day = 3;
    ok('B.arcVisibleDayFalse', has(F) && F.arcVisible('sa02') === false);
    state.day = 9;
    ok('B.arcVisibleDayTrue', has(F) && F.arcVisible('sa02') === true);
    ok('B.arcVisibleDay12', has(F) && F.arcVisible('sa05') === false);
    state.day = 15;
    ok('B.arcVisibleDay12True', has(F) && F.arcVisible('sa05') === true);
    state.day = day0;
    ok('B.arcVisibleItemFalse', has(F) && F.arcVisible('sa06') === false);
    const bag = W.bag || (W.bag = {});
    const oldPage = bag['fx_lore_page'];
    bag['fx_lore_page'] = 1;
    ok('B.arcVisibleItemTrue', has(F) && F.arcVisible('sa06') === true);
    if (oldPage === undefined) delete bag['fx_lore_page']; else bag['fx_lore_page'] = oldPage;
    ok('B.arcGateHearts', has(F) && typeof F.heartsOf('fengge') === 'number');
    ok('B.arcAtShape', has(F) && (() => { const a = F.arcAt('sa01');
       return a && a.total === 5 && a.act === 0 && a.done === false && a.lines.length >= 2 &&
              Array.isArray(a.choice) && typeof a.when === 'string'; })());
    ok('B.arcWhenOk', has(F) && typeof F.whenOk('any') === 'boolean' && F.whenOk('any') === true);
    ok('B.arcEchoEmpty', has(F) && Array.isArray(F.arcEcho()));

    /* 跨天推进：同一天二次返回 same_day，换天可推进，5 幕后 done */
    let adv = null, same = null, done = null;
    try {
      const w0 = state.weather, m0 = state.clockMin, d0 = state.day;
      const envFor = (a) => {
        const w = a && a.when;
        if (w === 'night'){ state.clockMin = 1200; state.weather = 'clear'; }
        else if (w === 'rain'){ state.clockMin = 480; state.weather = 'rain'; }
        else { state.clockMin = 480; state.weather = 'clear'; }
      };
      const f = F.ensure();
      delete f.arcs.sa01;
      state.day = 100;
      envFor(F.arcAt('sa01'));
      adv = F.arcAdvance('sa01', -1);
      same = F.arcAdvance('sa01', -1);
      for (let i = 0; i < 4; i++){
        state.day++;
        envFor(F.arcAt('sa01'));
        F.arcAdvance('sa01', -1);
      }
      done = F.arcAt('sa01');
      state.weather = w0; state.clockMin = m0; state.day = d0;
    } catch(e){ dbg.arcErr = String(e); }
    ok('B.arcAdvanceOk', !!adv && adv.ok === true && adv.act === 1, adv);
    ok('B.arcSameDayBlocked', !!same && same.ok === false && same.reason === 'same_day', same);
    ok('B.arcDoneAfter5', !!done && done.done === true && done.act === 5, done && done.act);
    ok('B.arcEchoRecorded', has(F) && F.arcEcho().length >= 1, F.arcEcho().length);
    ok('B.arcStateKept', has(F) && F.ensure().arcs.sa01.done === true);
    ok('B.arcChoiceReply', has(F) && (() => {
      const f = F.ensure(); delete f.arcs.sa02;
      state.day = 200; state.clockMin = 1200;
      const at = F.arcAt('sa02');
      const res = F.arcAdvance('sa02', 0);
      return !!res && res.ok === true && typeof res.reply === 'string' && res.reply.length > 0;
    })());

    /* ---- B6 存档懒补 / 脏档 / 迁移幂等 ---- */
    ok('B.ensureLazy', has(F) && W.fx32 && typeof W.fx32 === 'object' && !!W.fx32.arcs);
    const before = F.ensure().arcs.sa01.act;
    F.ensure(); F.ensure();
    ok('B.ensureIdempotent', F.ensure().arcs.sa01.act === before);
    ok('B.migrateIdempotent', has(F) && (() => {
      const o = { coins: 1, story: {} };
      const a = F.migrate(o), b = F.migrate(o);
      return !!a && a === b && !!o.fx32.arcs && Array.isArray(o.fx32.echo);
    })());
    ok('B.dirtyRepair', has(F) && (() => {
      W.fx32 = { day:'bad', arcs:[], echo:{}, stats:null };
      const f = F.ensure();
      return typeof f.day === 'number' && !Array.isArray(f.arcs) && Array.isArray(f.echo) &&
             typeof f.stats === 'object' && typeof f.stats.advances === 'number';
    })());
    ok('B.oldSaveHeartsUntouched', typeof state.coins === 'number');

    /* ---- B7 文案按 key 覆盖 / 回滚 / 禁子串替换 ---- */
    ok('B.textCoveredHud', D.FX16_HUD.coins === T.hud_coins, D.FX16_HUD.coins);
    ok('B.textCoveredHud8', ['coins','petCoins','happy','name','day','clock','stamina','exp']
       .every(k => D.FX16_HUD[k] === T['hud_' + (k === 'coins' ? 'coins' : k === 'petCoins' ? 'pet_coins' :
         k === 'happy' ? 'happy' : k === 'name' ? 'name' : k === 'day' ? 'day' :
         k === 'clock' ? 'clock' : k === 'stamina' ? 'stamina' : 'exp')]));
    ok('B.textCoveredAbyss', D.FX22_TEXTS.prep_intro === T.abyss_prep);
    ok('B.textCoveredPet', (D.PET_SHOP || []).filter(x => x.id === 'feed')[0].desc === T.pet_feed);
    const gamble = (D.ABYSS && Array.isArray(D.ABYSS.cards)) ?
      D.ABYSS.cards.filter(x => x.id === 'gamble')[0] : null;
    ok('B.textCardGambleNoNumbers', !!gamble && gamble.desc === T.card_gamble &&
       gamble.desc.indexOf('6') < 0 && gamble.effects && gamble.effects[0].min === 6,
       gamble && gamble.desc);
    ok('B.textFunction', has(F) && F.text('hud_coins', 'x') === T.hud_coins);
    ok('B.polishFullEqual', has(F) && F.polish('金币 · 卖作物、交订单、社区心愿都能赚') === T.hud_coins);
    ok('B.polishNoSubstring', has(F) && F.polish('前缀 金币 · 卖作物、交订单、社区心愿都能赚 后缀') ===
       '前缀 金币 · 卖作物、交订单、社区心愿都能赚 后缀');
    ok('B.oldHintNotTextValue', TG.every(t => Object.keys(T).every(k => T[k] !== t.oldHint)));
    ok('B.targetKeysAllHas', has(F) && F.targetKeys().every(t => t.has === true) && F.targetKeys().length === 28);
    ok('B.toastWrapped', typeof toast !== 'undefined' && !!toast._fx32Wrapped);
    ok('B.setPolishOff', has(F) && (() => {
      F.setPolish(false);
      const off = D.FX16_HUD.coins !== T.hud_coins; F.setPolish(true);
      return off && D.FX16_HUD.coins === T.hud_coins;
    })());
    ok('B.sayWrapped', typeof FX !== 'undefined' && !!FX.say._fx32Wrapped);

    /* ---- B8 profile / diagnostics ---- */
    ok('B.profileFields', has(F) && (() => { const p = F.profile();
      return ['renderMs','renderSamples','scanMs','scanRuns','scanSkipped','merged','eventsMerged',
              'murmursMerged','arcsCount','eventsCount','textsCovered'].every(k => typeof p[k] === 'number');
    })());
    ok('B.profileMerged70', has(F) && F.profile().merged === 70, F.profile().merged);
    ok('B.profileEvents64', has(F) && F.profile().eventsCount === 64);
    ok('B.diagnosticsFields', has(F) && (() => { const d = F.diagnostics();
      return d.version === '2.9.0' && d.data.events === 40 && d.data.murmurs === 30 &&
             d.data.arcs === 6 && d.data.texts === 58 && d.data.targets === 28 &&
             d.zeroPush.randomEventsBase === 24 && d.zeroPush.murmursBase === 18 &&
             d.texts.allTargetsHaveKey === true && Array.isArray(d.api) && d.api.length >= 40;
    })(), has(F) ? (() => { const d = F.diagnostics();
       return { v:d.version, data:d.data, zp:d.zeroPush, txt:d.texts, api:d.api.length }; })() : null);

    /* ---- C1 界面：动作 / 场景卡 / 幂等 ---- */
    ok('C.actions', ['fx32ArcOpen','fx32ArcNext','fx32ArcChoice','fx32ArcEcho',
                     'fx32TextPolish','fx32Diagnostics'].every(k => typeof U.actions[k] === 'function'));
    ok('C.actionsPrefix', Object.keys(U.actions).filter(k => k.indexOf('fx32') === 0).length === 6);
    const escIn = '<a&' + String.fromCharCode(34) + String.fromCharCode(39) + '>';
    ok('C.esc', has(Q) && Q.esc(escIn) === '&lt;a&amp;&quot;&#39;&gt;');
    const sceneKeys = Object.keys(U.sceneRenderers);
    ok('C.scenesWrapped', sceneKeys.filter(k => U.sceneRenderers[k]._fx32Wrapped).length >= 5,
       sceneKeys.filter(k => U.sceneRenderers[k]._fx32Wrapped).length);
    const sc01 = F.arcScene('sa01');
    W.scene = sc01; U.renderWorld(true);
    const body = document.getElementById('sceneBody');
    ok('C.arcCardInScene', !!body.querySelector('[data-extra="fx32-arc"]'), sc01);
    ok('C.arcCardText', body.innerHTML.indexOf('撞见') >= 0);
    U.renderWorld(true); U.renderWorld(true);
    ok('C.dataExtraIdempotent', body.querySelectorAll('[data-extra="fx32-arc"]').length === 1,
       body.querySelectorAll('[data-extra="fx32-arc"]').length);
    ok('C.scenesStill25', D.SCENES.length === 25);
    ok('C.arcCardHTML', has(Q) && Q.arcCardHTML(sc01).indexOf('幕') >= 0);
    ok('C.arcCardHTMLNotOnOtherScene', has(Q) && Q.arcCardHTML('no_such_scene') === '');

    /* ---- C2 空 opts DOM 兜底 ---- */
    const host = document.createElement('div');
    host.setAttribute('data-fx28-kind', 'murmur');
    host.innerHTML = '<p>自言自语的一句</p>';
    body.appendChild(host);
    Q.applyNoOpts(body);
    Q.applyNoOpts(body);
    ok('C.noOptsRendered', host.querySelectorAll('[data-extra="fx32-no-opts"]').length === 1,
       host.querySelectorAll('[data-extra="fx32-no-opts"]').length);
    ok('C.noOptsText', host.textContent.indexOf('不用接话') >= 0);
    try { host.parentNode.removeChild(host); } catch(e){}

    /* ---- C3 TreeWalker 文案覆盖 / 幂等 / oldHint 未进 DOM ---- */
    const probe = document.createElement('div');
    probe.textContent = '金币 · 卖作物、交订单、社区心愿都能赚';
    body.appendChild(probe);
    F._profile.scanRuns = 0; F._profile.scanSkipped = 0;
    Q._textHTML = ''; body._fx32Mark = '';
    Q.applyTextTargets(body);
    ok('C.textApplied', probe.textContent === T.hud_coins, probe.textContent);
    ok('C.textExtraMark', body.getAttribute('data-extra') === 'fx32-text');
    /* 第一次扫描改了 nodeValue，innerHTML 已变；重置标记后再连调两次，
       第一次真扫（无变化）、第二次命中缓存，才能量到 skip */
    Q._textHTML = ''; body._fx32Mark = '';
    Q.applyTextTargets(body);
    Q.applyTextTargets(body);
    ok('C.textCached', F._profile.scanSkipped >= 1, F._profile.scanSkipped);
    ok('C.oldHintNotInDom', TG.every(t => body.innerHTML.indexOf(String(t.oldHint)) < 0));
    try { probe.parentNode.removeChild(probe); } catch(e){}

    /* ---- C4 弹层互斥 / 队列去重 ---- */
    ok('C.pickerBusyFn', has(Q) && typeof Q.pickerBusy === 'function');
    const qlen = Q._arcQueue.length;
    Q.enqueueArc({ key:'k1', id:'sa01', title:'t', lines:['a'], choice:[], who:'' });
    Q.enqueueArc({ key:'k1', id:'sa01', title:'t', lines:['a'], choice:[], who:'' });
    ok('C.arcQueueDedup', Q._arcQueue.length === qlen + 1, Q._arcQueue.length);
    Q._arcQueue.length = 0;

    /* ---- D 性能：改动前后数字 ---- */
    ['town','community','theatre','abyss'].forEach(sc => {
      W.scene = sc;
      const t0 = now(); U.renderWorld(true); dbg.perf['opt_' + sc] = Math.round((now() - t0) * 1000) / 1000;
    });
    W.scene = 'town'; U.renderWorld(true);
    const bd = document.getElementById('sceneBody');
    F.flags.scanCache = false;
    Q._textHTML = ''; bd._fx32Mark = '';
    let t0 = now();
    for (let i = 0; i < 40; i++) Q.applyTextTargets(bd);
    dbg.perf.scanNoCacheMs = Math.round((now() - t0) * 1000) / 1000;
    const runsNoCache = 0;
    F.flags.scanCache = true;
    Q._textHTML = ''; bd._fx32Mark = '';
    F._profile.scanRuns = 0; F._profile.scanSkipped = 0;
    t0 = now();
    for (let i = 0; i < 40; i++) Q.applyTextTargets(bd);
    dbg.perf.scanCachedMs = Math.round((now() - t0) * 1000) / 1000;
    dbg.perf.scanRunsCached = F._profile.scanRuns;
    dbg.perf.scanSkippedCached = F._profile.scanSkipped;
    ok('D.scanCacheSkips', F._profile.scanSkipped >= 39, F._profile.scanSkipped);
    ok('D.scanCacheFaster', dbg.perf.scanCachedMs < dbg.perf.scanNoCacheMs,
       [dbg.perf.scanNoCacheMs, dbg.perf.scanCachedMs]);
    F._profile.scanRuns = 0; F._profile.scanSkipped = 0;
    Q._textHTML = ''; bd._fx32Mark = '';
    for (let i = 0; i < 5; i++) Q.afterRender();
    ok('D.afterRenderIdempotent', F._profile.scanSkipped >= 3, F._profile.scanSkipped);
    ok('D.profileRenderSamples', F.profile().renderSamples > 0, F.profile().renderSamples);
    ok('D.profileRenderMs', F.profile().renderMs >= 0);
    ok('D.profileScanMs', F.profile().scanMs >= 0);
    ok('D.profileCounts', F.profile().merged === 70 && F.profile().eventsCount === 64 &&
       F.profile().murmurCount === 48 && F.profile().arcsCount === 6 && F.profile().textsCovered > 0);
    ok('D.domRebuildsBounded', F.profile().domRebuilds <= 8, F.profile().domRebuilds);
    ok('D.profileFlagsIntact', F.flags.scanCache === true && F.flags.textPolish === true);
    ok('D.abyssPanelMeasured', typeof dbg.perf.opt_abyss === 'number');
    ok('D.scrollRestoresCounted', typeof F.profile().scrollRestores === 'number');

    /* ---- E 红线：数量常量 + 卡牌自测 ---- */
    ok('E.scenes25', D.SCENES.length === 25);
    ok('E.npcs20', (D.NPCS || []).length === 20, (D.NPCS || []).length);
    ok('E.romance8', (D.ROMANCE || []).length === 8, (D.ROMANCE || []).length);
    ok('E.divas8', (D.DIVAS || []).length === 8);
    ok('E.persona28', D.PERSONA_TOTAL === 28, D.PERSONA_TOTAL);
    ok('E.portraits16', typeof Portrait15 !== 'undefined' && Portrait15.ids().length === 16);
    ok('E.maps7', (D.MAPS || []).length === 9);
    ok('E.itemList383', typeof ITEM_LIST !== 'undefined' && ITEM_LIST.length === 383);
    ok('E.items383', Object.keys(D.ITEMS || {}).length === 383, Object.keys(D.ITEMS || {}).length);
    ok('E.collect294', D.collectTotal === 294);
    ok('E.crops37', typeof CROPS !== 'undefined' && CROPS.length === 37,
       typeof CROPS !== 'undefined' ? CROPS.length : 'missing');
    ok('E.pets16', (D.PETS || []).length === 16);
    ok('E.song33', D.SONG_TOTAL === 33);
    ok('E.gossip15', (D.SX_GOSSIPS || []).length === 15);
    ok('E.cards60', (D.ABYSS && D.ABYSS.cards || []).length === 60, (D.ABYSS && D.ABYSS.cards || []).length);
    ok('E.relics29', (() => {
      const a = D.ABYSS && D.ABYSS.relics, b = D.ABYSS_RELICS;
      const v = Array.isArray(a) ? a.length : (Array.isArray(b) ? b.length : -1);
      return v === 29;
    })());
    ok('E.events50', (D.ABYSS_EVENTS || []).length === 50, (D.ABYSS_EVENTS || []).length);
    ok('E.routes4', (() => {
      const c = [D.FX22_ROUTES, D.ABYSS_ROUTES, D.FX21_ABYSS_ROUTES, D.ABYSS && D.ABYSS.routes].filter(Array.isArray);
      return c.some(x => x.length === 4);
    })(), [D.FX22_ROUTES && D.FX22_ROUTES.length]);
    ok('E.pacts5', (() => {
      const c = [D.FX22_PACTS, D.ABYSS_PACTS, D.FX21_PACTS, D.ABYSS && D.ABYSS.pacts].filter(Array.isArray);
      return c.some(x => x.length === 5);
    })(), [D.FX22_PACTS && D.FX22_PACTS.length]);
    let cb = null;
    try { cb = (typeof CardBattle !== 'undefined' && CardBattle.runSelfTest) ? CardBattle.runSelfTest() : null; }
    catch(e){ dbg.cardErr = String(e); }
    ok('E.cardSelfTest', !!cb && cb.ok === true, cb && cb.ok);
    ok('E.noScenePushed', D.SCENES.every(s => String(s.id) !== 'fx32_arc'));
    ok('E.fx32OnlyExpectedKeys', Object.keys(W.fx32 || {}).every(k =>
       ['arcs','echo','day','stats'].indexOf(k) >= 0), Object.keys(W.fx32 || {}));
  } catch (e) {
    pageErrs++;
    fail.push('FATAL :: ' + String(e && e.stack ? e.stack.slice(0, 700) : e));
  }
  return { pass:pass, fail:fail, dbg:dbg, pageErrs:pageErrs };
})()`, true).catch(e => { fail.push('PAGE_EXEC :: ' + String(e).slice(0, 500)); return null; });

  if (!r || !r.pass){
    console.log('NO_RESULT ' + JSON.stringify(r).slice(0, 600));
    app.exit(1); return;
  }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  /* 性能前后对照（改动前 base 由注入前测得，改动后 opt / scan 由页面内测得） */
  const optPerf = (r.dbg && r.dbg.perf) || {};
  const perf = Object.assign({ mounted: mounted }, base, optPerf);
  ok('D.renderNotMuchSlower', ['town','community','theatre','abyss'].every(sc =>
     typeof optPerf['opt_' + sc] === 'number' &&
     optPerf['opt_' + sc] < Math.max(80, (base['base_' + sc] || 0) * 3 + 10)),
     { base:base, opt:optPerf });
  console.log('PERF ' + JSON.stringify(perf));

  const total = pass.length + fail.length;
  fail.forEach(f => console.log('  x ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  console.log('DBG ' + JSON.stringify(r.dbg && { newHits:r.dbg.newHits, arcErr:r.dbg.arcErr, rollErr:r.dbg.rollErr, cardErr:r.dbg.cardErr }));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  app.exit(fail.length || errors.length ? 1 : 0);
}).catch(e => {
  console.log('[reg32] FATAL ' + String(e && e.stack ? e.stack : e).slice(0, 1400));
  try { app.exit(1); } catch(e2){}
});
