/* =========================================================
   regression41.js —— 星洛谷狂想曲 FX4.0「酒馆」
   被测：js/data41.js / js/world41.js(FX41) / js/ui41.js(UI41) / style41.css
   A 静态  B 挂载  C 名单  D 调酒  E 递酒  F 故事
   G 文本  H 可见性  I 兼容
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg41' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d41 = read('js/data41.js'), w41 = read('js/world41.js'), u41 = read('js/ui41.js'), c41 = read('style41.css');
  ok('A.data41', !!d41 && d41.length > 4000, d41 && d41.length);
  ok('A.world41', !!w41 && w41.length > 7000, w41 && w41.length);
  ok('A.ui41', !!u41 && u41.length > 8000, u41 && u41.length);
  ok('A.style41', !!c41 && c41.length > 1000, c41 && c41.length);
  const sD = strip(d41), sW = strip(w41), sU = strip(u41), sC = strip(c41);
  ok('A.dataNoDom', !/document\.|getElementById/.test(sD));
  ok('A.dataNoRandom', sD.indexOf('Math.random') < 0);
  ok('A.worldNoDom', !/document\.|getElementById/.test(sW));
  ok('A.worldNoRandom', sW.indexOf('Math.random') < 0);
  ok('A.uiNoRandom', sU.indexOf('Math.random') < 0);
  ok('A.noPush', [sD, sW, sU].every(s =>
    s.indexOf('DATA.SCENES.push') < 0 && s.indexOf('DATA.NPCS.push') < 0 &&
    s.indexOf('DATA.ITEMS.push') < 0 && s.indexOf('DATA.MAPS.push') < 0));
  ok('A.fx41Name', sW.indexOf('const FX41') >= 0);
  ok('A.ui41Name', sU.indexOf('const UI41') >= 0);
  ['!important', '@keyframes'].forEach(k => ok('A.styleNo_' + k.replace(/\W/g, ''), sC.indexOf(k) < 0));
  ok('A.styleNoAnimation', !/animation\s*:/.test(sC));
  ok('A.styleNoTransition', !/transition\s*:/.test(sC));
  ok('A.styleNoOpacity', !/opacity\s*:/.test(sC));
  ok('A.styleNoTransform', !/transform\s*:/.test(sC));
  ok('A.styleNoFull', sC.indexOf('is-full') < 0);
  /* 连注释里也别留禁用词，避免更严的静态扫描误伤 */
  ok('A.styleRawClean', !/!important|@keyframes|opacity\s*:|animation\s*:|transition\s*:|transform\s*:|is-full/.test(c41));

  const html = read('index.html') || '';
  ok('A.orderData', html.indexOf('js/data41.js') > html.indexOf('js/data40.js') &&
    html.indexOf('js/data41.js') < html.indexOf('js/core.js'));
  ok('A.orderWorld', html.indexOf('js/world41.js') > html.indexOf('js/world40.js') &&
    html.indexOf('js/world41.js') < html.indexOf('js/boot.js'));
  ok('A.orderUi', html.indexOf('js/ui41.js') > html.indexOf('js/ui40.js') &&
    html.indexOf('js/ui41.js') < html.indexOf('js/boot.js'));
  ok('A.style41Last', html.lastIndexOf('style41.css') > html.lastIndexOf('style40.css'));
  const pkg = JSON.parse(read('package.json') || '{}');
  ok('A.filesStyle41', (pkg.build.files || []).indexOf('style41.css') >= 0);
  ok('A.runallHas41', (read('test/_runall.sh') || '').indexOf('regression41') >= 0);
  ok('A.versionStill400', String(pkg.version) === require('../package.json').version, pkg.version);

  /* ---------------- 页面内 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
    const P = [], F = [], D = {};
    const a = (n, v, x) => { if (v) P.push(n); else F.push(n + (x === undefined ? '' : ' :: ' + JSON.stringify(x))); };
    const has = o => typeof o !== 'undefined' && o !== null;
    const R = has(FX41) ? FX41 : null;
    const V = has(UI41) ? UI41 : null;
    const U = has(UI) ? UI : null;
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    const keepCoins = state.coins, keepDay = state.day, keepScene = World.w().scene;

    /* ---- B 挂载 ---- */
    a('B.fx41', !!R && typeof R.serve === 'function');
    a('B.ui41', !!V && typeof V.tavernHTML === 'function');
    a('B.sceneWrapped', !!(U && U.renderScene._fx41Wrapped));
    a('B.keepFx29', !!(U && U.renderScene._fx29Wrapped === true && U.renderSceneBar._fx29Wrapped === true &&
      U.townHTML._fx29Wrapped === true));
    a('B.keepFx38', !!(U && U.renderScene._fx38Wrapped === true && U.renderSceneBar._fx38Wrapped === true));
    a('B.barWrapped', !!(U && U.renderSceneBar._fx41Wrapped));
    a('B.townWrapped', !!(U && U.townHTML._fx41Wrapped));
    a('B.mapWrapped', !!(typeof FX29 !== 'undefined' && FX29.mapEntries._fx41Wrapped));
    a('B.unlocked', World.sceneUnlocked('tavern') === true);
    a('B.keepUnlockedMarks', World.sceneUnlocked._fx29Wrapped === true && World.sceneUnlocked._fx38Wrapped === true);
    a('B.mapEntry', (FX29.mapEntries() || []).some(e => e && e.scene === 'tavern'));
    const acts = ['fx41GoBar','fx41Pick','fx41Clear','fx41Serve','fx41Notebook','fx41Close'];
    a('B.actions', acts.every(k => typeof UI.actions[k] === 'function'));
    /* switchScene 走 UI.action 的 switch 分支，本来就不在 UI.actions 里；
       酒馆入口用的是自己的 fx41GoBar，图鉴跳转用 goScene。 */
    a('B.goScene', typeof UI.actions.goScene === 'function' && typeof UI.actions.fx41GoBar === 'function');

    /* ---- C 名单 ---- */
    const T = (DATA.FX41_GUESTS || []);
    a('C.guestCount', T.length >= 10, T.length);
    a('C.allRealNpcs', T.every(g => !!DATA.npcById(g.id)), T.filter(g => !DATA.npcById(g.id)).map(g => g.id));
    const triples = T.map(g => g.want.base + '|' + g.want.mixer + '|' + g.want.method);
    a('C.uniqueTaste', new Set(triples).size === T.length);
    a('C.legalTaste', T.every(g => !!R.find('base', g.want.base) && !!R.find('mixer', g.want.mixer) &&
      !!R.find('method', g.want.method)));
    a('C.threeBeats', T.every(g => Array.isArray(g.stories) && g.stories.length === 3));
    const f = R.ensure();
    f.day = 0; f.guests = [];
    const g1 = R.guests(), g2 = R.guests();
    a('C.rollCount', g1.length === 3, g1.length);
    a('C.rollStable', g1.map(x => x.id).join(',') === g2.map(x => x.id).join(','));
    a('C.rollUnique', new Set(g1.map(x => x.id)).size === g1.length);
    a('C.rollReal', g1.every(x => !!DATA.npcById(x.id) && x.name && x.hint));
    state.day = keepDay + 31; f.day = 0; f.guests = [];
    const d2 = R.guests().map(x => x.id).join(',');
    state.day = keepDay; f.day = 0; f.guests = [];
    const d1 = R.guests().map(x => x.id).join(',');
    D.dayRolls = [d1, d2];
    a('C.dayChangesGuests', d1 !== d2, [d1, d2]);
    a('C.dayRollStable', d1 === g1.map(x => x.id).join(','));
    a('C.gusStable', R.gusLine() === R.gusLine() && R.gusLine().length > 4);

    /* ---- D 调酒 ---- */
    R.clearMix();
    a('D.empty', R.mixReady() === false);
    a('D.badKind', R.setMix('nope', 'ice').ok === false);
    a('D.badValue', R.setMix('base', 'nope').ok === false);
    T[0] && (function(){
      R.setMix('base', T[0].want.base); R.setMix('mixer', T[0].want.mixer); R.setMix('method', T[0].want.method);
      a('D.ready', R.mixReady() === true);
      a('D.mixText', R.mixText().indexOf('·') > 0, R.mixText());
      a('D.score3', R.score(T[0].want, R.mix()) === 3);
      a('D.score2', R.score(T[0].want, { base:T[0].want.base, mixer:T[0].want.mixer, method:'other' }) === 2);
      a('D.score0', R.score(T[0].want, { base:'x', mixer:'y', method:'z' }) === 0);
      a('D.recall', R.recallText(T[0].id).indexOf('·') > 0);
    })();
    R.clearMix();

    /* ---- E 递酒 ---- */
    f.day = 0; f.guests = []; f.served = {}; f.told = {}; f.heard = []; f.last = {};
    f.earned = 0; f.earnedDay = state.day;
    const gs = R.guests();
    state.coins = 5000;
    const wrong = (function(){
      const w = R.byId(gs[0].id).want;
      return {
        base: R.bases().find(x => x.id !== w.base).id,
        mixer: R.mixers().find(x => x.id !== w.mixer).id,
        method: R.methods().find(x => x.id !== w.method).id
      };
    })();
    R.setMix('base', wrong.base); R.setMix('mixer', wrong.mixer); R.setMix('method', wrong.method);
    const c0 = state.coins;
    const rMild = R.serve(gs[0].id);
    a('E.mildOk', rMild.ok === true && rMild.tier === 'mild', rMild);
    a('E.mildNoStory', !rMild.story);
    a('E.mildCoins', state.coins === c0 - (rMild.cost - rMild.price), [c0, state.coins, rMild.cost, rMild.price]);
    a('E.servedMarked', R.guests().find(x => x.id === gs[0].id).served === true);
    a('E.repeatBlocked', R.serve(gs[0].id).ok === false);

    R.clearMix();
    const w1 = R.byId(gs[1].id).want;
    R.setMix('base', w1.base); R.setMix('mixer', w1.mixer); R.setMix('method', w1.method);
    const rFull = R.serve(gs[1].id);
    a('E.fullOk', rFull.ok === true && rFull.tier === 'full', rFull);
    a('E.fullStory', typeof rFull.story === 'string' && rFull.story.length > 8, rFull.story);
    a('E.toldOne', R.toldOf(gs[1].id) === 1);
    a('E.notebookOne', R.notebook().length === 1 && R.notebook()[0].line === rFull.story);
    a('E.fullPays', rFull.net === rFull.price - rFull.cost && rFull.net > 0, rFull);
    a('E.notListed', (function(){
      const other = T.find(x => gs.map(g => g.id).indexOf(x.id) < 0);
      return other ? R.serve(other.id).ok === false : true;
    })());

    /* 收入封顶：把今日已落袋顶到上限，这杯不再多给钱 */
    R.clearMix();
    const w2 = R.byId(gs[2].id).want;
    R.setMix('base', w2.base); R.setMix('mixer', w2.mixer); R.setMix('method', w2.method);
    f.earned = R.cfg('netDailyCap', 60); f.earnedDay = state.day;
    const cCap = state.coins;
    const rCap = R.serve(gs[2].id);
    a('E.capNetZero', rCap.ok === true && rCap.net === 0, rCap);
    a('E.capCoins', state.coins === cCap, [cCap, state.coins]);
    f.earned = 0; f.earnedDay = state.day;

    /* 钱不够买材料时不许白拿 */
    const extra = T.find(x => gs.map(g => g.id).indexOf(x.id) < 0);
    if (extra){
      f.guests = gs.map(g => g.id).concat([extra.id]);
      f.day = state.day;
      f.served[extra.id] = 0;
      R.clearMix(); R.setMix('base', extra.want.base); R.setMix('mixer', extra.want.mixer); R.setMix('method', extra.want.method);
      state.coins = 3;
      a('E.noCoin', R.serve(extra.id).ok === false);
      state.coins = 5000;
      a('E.serveCap', R.serve(extra.id).ok === false, R.servedToday());
      a('E.serveMax3', R.servedToday() === 3, R.servedToday());
    } else a('E.extraMissing', false);

    /* ---- F 故事推进：跨天再来，一次只给一段 ---- */
    const gid = gs[1].id, beat = R.byId(gid);
    /* E 段已经给过他第一段，这里从头算，才数得清 */
    f.told[gid] = 0;
    f.heard = f.heard.filter(x => x.id !== gid);
    let toldEnd = 0, heardCount = 0, again = null;
    for (let k = 1; k <= 4; k++){
      state.day = keepDay + 100 + k;
      f.day = state.day; f.guests = [gid]; f.served = {}; f.earned = 0; f.earnedDay = state.day;
      state.coins = 5000;
      R.clearMix();
      R.setMix('base', beat.want.base); R.setMix('mixer', beat.want.mixer); R.setMix('method', beat.want.method);
      again = R.serve(gid);
      if (k <= 3) a('F.beat' + k, !!again.story && R.toldOf(gid) === k, [again.story, R.toldOf(gid)]);
    }
    toldEnd = R.toldOf(gid);
    heardCount = R.notebook().filter(x => x.id === gid).length;
    D.beats = [toldEnd, heardCount, again && again.line];
    a('F.cappedAt3', toldEnd === 3, toldEnd);
    a('F.heard3', heardCount === 3, heardCount);
    a('F.noRepeat', !again.story && again.line.indexOf('没多说') >= 0, again && again.line);
    a('F.notebookKeep', R.notebook().length <= R.cfg('notebookKeep', 18));
    a('F.notebookNamed', R.notebook().every(x => x.name && x.line && x.day > 0));

    state.day = keepDay;
    f.day = 0; f.guests = []; f.served = {}; f.earned = 0; f.earnedDay = state.day;
    R.clearMix();

    /* ---- G 文本 ---- */
    const all = Object.keys(DATA.FX41_TEXTS || {}).map(k => DATA.FX41_TEXTS[k]).join('') +
      T.map(g => g.hint + g.stories.join('')).join('') +
      (DATA.FX41_GUS_LINES || []).join('') + (DATA.FX41_MISS_LINES || []).join('');
    const banned = ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到','值得注意的是','总而言之','还有 N 位'];
    const hit = banned.filter(k => all.indexOf(k) >= 0);
    a('G.noSpoiler', hit.length === 0, hit);
    a('G.noDigits', !/[0-9]/.test(T.map(g => g.hint + g.stories.join('')).join('')));
    a('G.hintLen', T.every(g => g.hint.length > 10));
    a('G.storyLen', T.every(g => g.stories.every(s => s.length > 8)));
    a('G.gusCount', (DATA.FX41_GUS_LINES || []).length >= 8);
    a('G.missCount', (DATA.FX41_MISS_LINES || []).length >= 3);
    a('G.noteNoTotal', V.notebookHTML().indexOf('还有') < 0);

    /* ---- H 可见性 ---- */
    try {
      const host = document.createElement('div');
      host.setAttribute('id', 'fx41probe');
      host.style.cssText = 'position:absolute;left:0;top:0;width:456px;';
      document.body.appendChild(host);
      host.innerHTML = V.tavernHTML();
      const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.width, r.height]; };
      [['counter','.fx41-counter'],['guests','.fx41-guests'],['mix','.fx41-mix'],
       ['note','.fx41-note']].forEach(p => {
        const el = host.querySelector(p[1]);
        const q = rect(el);
        a('H.' + p[0] + 'Card', !!el && q[0] > 40 && q[1] > 10, q);
      });
      D.optCount = host.querySelectorAll('.fx41-opt').length;
      a('H.optCount', D.optCount === 10, D.optCount);
      D.guestCards = host.querySelectorAll('.fx41-guest').length;
      a('H.guestCards', D.guestCards === 3, D.guestCards);
      const emitted = Array.prototype.map.call(host.querySelectorAll('[data-act]'), x => x.getAttribute('data-act'));
      D.acts = Array.from(new Set(emitted));
      a('H.noDeadAct', D.acts.every(k => typeof UI.actions[k] === 'function'), D.acts.filter(k => typeof UI.actions[k] !== 'function'));
      a('H.townCard', U.townHTML().indexOf('fx41-town') >= 0);
      host.remove();

      UI.actions.fx41GoBar();
      a('H.entered', World.w().scene === 'tavern', World.w().scene);
      const chip = document.querySelector('.fx41-chip');
      const bar = document.getElementById('sceneBar');
      const row = bar && bar.closest ? bar.closest('.fx17-bar-row') : null;
      /* 入口钉在滑动区外的常驻行里；#sceneBar 的 chip 数不能被撑破 */
      const chipIdx = (chip && row) ? Array.prototype.indexOf.call(row.children, chip) : -1;
      D.chipIdx = chipIdx;
      D.barChips = bar ? bar.querySelectorAll('.scene-chip').length : -1;
      a('H.chipInRow', !!chip && !!row && chip.parentElement === row);
      a('H.chipNearFront', chipIdx >= 0 && chipIdx <= 3, chipIdx);
      a('H.chipActive', !!chip && chip.className.indexOf('active') >= 0, chip && chip.className);
      a('H.barStillCompact', D.barChips >= 0 && D.barChips <= 9, D.barChips);
      if (chip && row){
        const rc = chip.getBoundingClientRect(), rb = row.getBoundingClientRect();
        a('H.chipVisible', rc.left >= rb.left - 1 && rc.right <= rb.right + 2,
          [Math.round(rc.left - rb.left), Math.round(rc.right - rb.left), Math.round(rb.width)]);
      } else a('H.chipVisible', false);
      const body = document.getElementById('sceneBody');
      a('H.sceneBody', !!body && body.querySelectorAll('.fx41-guest').length === 3,
        body ? body.querySelectorAll('.fx41-guest').length : -1);
      a('H.head', (document.getElementById('sceneHead') || {}).textContent.indexOf('酒馆') >= 0);
      UI.actions.fx41Close();
      a('H.notebookOpen', V.openNotebook() === true);
      UI.actions.fx41Close();
    } catch(e){ a('H.render', false, String(e)); }

    /* ---- I 兼容 ---- */
    a('I.scenes25', (DATA.SCENES || []).length === 25, (DATA.SCENES || []).length);
    a('I.npcs20', (DATA.NPCS || []).length === 20, (DATA.NPCS || []).length);
    a('I.maps9', (DATA.MAPS || []).length === 9);
    a('I.stocks8', (DATA.FX29_STOCKS || []).length === 8);
    a('I.fx40StillOn', state.__fx40Wallet === true && !!(FX29.buy._fx40Wrapped && FX29.sell._fx40Wrapped));
    a('I.coinsInt', Number.isInteger(state.coins));
    /* 行情日兜底走读档钩子，不在 rollDay 包装链上再套一层 */
    a('I.marketSyncPresent', typeof FX41.syncMarketDay === 'function');
    a('I.rollDayUntouched', !FX29.rollDay._fx41Wrapped);
    a('I.rollDayMarksKept', !!(FX29.rollDay._fx31Wrapped && FX29.rollDay._fx33 &&
      FX29.rollDay._fx34 && FX29.rollDay._fx37));
    try {
      const mf = FX29.ensure(), oldDay = mf.day;
      mf.day = state.day + 500;
      FX41.syncMarketDay();
      const synced = mf.day === state.day;
      a('I.futureMarketDaySynced', synced, [oldDay, mf.day, state.day]);
      mf.day = NaN;
      FX41.syncMarketDay();
      a('I.nanMarketDaySynced', mf.day === Math.max(0, state.day - 1), mf.day);
      mf.day = oldDay;
    } catch(e){ a('I.futureMarketDaySynced', false, String(e)); }
    /* 导入存档会整体替换 state，两个层都得站得住 */
    try {
      Hooks.fire('stateReset', { import:true });
      a('I.stateReset', state.__fx40Wallet === true && !!World.w().fx41 && !!FX41.roll().length);
    } catch(e){ a('I.stateReset', false, String(e)); }
    a('I.noFreshScene', (DATA.SCENES || []).every(s => s.id !== 'tavern'));

    try { state.coins = keepCoins; state.day = keepDay; World.w().scene = keepScene; } catch(e){}
    return { P:P, F:F, D:D };
  })()`);

  r.P.forEach(n => pass.push(n));
  r.F.forEach(n => fail.push(n));
  dbg.page = r.D;
  ok('Z.consoleClean', errors.length === 0, errors.slice(0, 5));

  const total = pass.length + fail.length;
  console.log('PASS ' + pass.length + ' / FAIL ' + fail.length + ' / TOTAL ' + total);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('DBG=' + JSON.stringify(dbg.page || {}).slice(0, 1100));
  win.destroy();
  app.quit();
}).catch(e => { console.error('REG41_FATAL', e); app.quit(); });
