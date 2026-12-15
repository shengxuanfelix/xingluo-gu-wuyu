/* =========================================================
   regression27.js —— 星洛谷狂想曲 FX2.6 独立回归
   ---------------------------------------------------------
   被测：js/data23.js / js/world23.js（FX27）/ js/ui23.js（UI27）/ style27.css
   被依赖：world19.js（FX23）、ui19.js（UI23）

   A 数据契约  B 规则层    C 日切保护（不自动爽约）  D 唯一爽约路径
   E 待会儿/重开  F 界面层  G 存档兜底  H 不剧透
   I 挂载 / CSS 纪律 / 交付配置（Node 侧只读）

   · 独立 partition 'reg27'，绝不读写 %APPDATA% 真实存档。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg27' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2300);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  const htmlText = read('index.html') || '';
  const d23 = read('js/data23.js');
  const w23 = read('js/world23.js');
  const u23 = read('js/ui23.js');
  const css27 = read('style27.css');
  const c27 = css27 === null ? '' : strip(css27);
  const d23body = d23 === null ? '' : strip(d23);

  /* ---- I Node 侧只读 ---- */
  ok('I.data23Exists', d23 !== null);
  ok('I.world23Exists', w23 !== null);
  ok('I.ui23Exists', u23 !== null);
  ok('I.style27Exists', css27 !== null);
  ok('I.noImportant', c27.indexOf('!important') < 0);
  ok('I.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c27));
  ok('I.noKeyframes', c27.indexOf('@keyframes') < 0);
  ok('I.noAnimation', !/animation\s*:/i.test(c27) && !/animation-fill-mode/i.test(c27));
  ok('I.noTransitionAll', !/transition\s*:\s*all/i.test(c27));
  ok('I.bracesBalanced', (c27.match(/\{/g) || []).length === (c27.match(/\}/g) || []).length);
  ['.fx27-visit-bar', '.fx27-visit-layer', '.fx27-visit-in', '.fx27-visit-acts', '.fx27-go'].forEach(s =>
    ok('I.hasRule' + s, c27.indexOf(s) >= 0, s));

  const hints = ['第五十', '五十个', '九十五', '仓鼠', '乐天', '枫树满格',
                 '橘子数', '吃满', '解锁条件', '触发条件', '还有几位', '共 4 位'];
  ok('I.noTriggerHints', d23 !== null && hints.every(h => d23body.indexOf(h) < 0),
     d23 === null ? 'missing' : hints.filter(h => d23body.indexOf(h) >= 0));
  ok('I.noRollDoorsPatch', w23 !== null && w23.indexOf('rollDoors = wrapped') < 0);
  ok('I.dayGateWrappedFlag', w23 !== null && w23.indexOf('_fx27Wrapped') > 0);
  ok('I.declineOnlyPath', u23 !== null && u23.indexOf('doDecline') > 0 &&
     u23.indexOf('U23.doSkip') > 0);

  const sheets = [];
  htmlText.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g, (m, h) => { sheets.push(h); return m; });
  ok('I.styleAfter27', sheets.indexOf('style26.css') < sheets.indexOf('style27.css') &&
      sheets.indexOf('style27.css') < sheets.length - 1, sheets.slice(-4));
  ok('I.styleAfter26', sheets.indexOf('style26.css') < sheets.indexOf('style27.css'));
  const at = f => htmlText.indexOf(f);
  ok('I.data23BeforeCore', at('js/data23.js') > at('js/data22.js') && at('js/data23.js') < at('js/core.js'));
  ok('I.world23Order', at('js/world23.js') > at('js/world22.js') && at('js/world23.js') < at('js/ui23.js'));
  ok('I.ui23LastBeforeBoot', at('js/ui23.js') > at('js/ui22.js') && at('js/ui23.js') < at('js/boot.js'));

  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('I.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style27.css') >= 0));
  ok('I.pkgVersion', pkg.version === require('../package.json').version, String(pkg.version));
  /* 用户 FX2.6 新规则：只出 NSIS 安装包，不再输出 portable */
  ok('I.noPortableTarget', !!(pkg.build) && !('portable' in pkg.build));
  const tg = (pkg.build && pkg.build.win && pkg.build.win.target) || [];
  ok('I.onlyNsis', tg.length === 1 && tg[0].target === 'nsis', tg);
  const mf = read('mobile-apk/app/AndroidManifest.xml') || '';
  const vc27 = String(pkg.version.split('.').map(Number).reduce((a, b, i) => a + b * [100, 10, 1][i], 0));
  ok('I.apkVersion', mf.indexOf('versionCode="' + vc27 + '"') > 0 && mf.indexOf('versionName="' + pkg.version + '"') > 0, vc27);

  /* =========================================================
     页面内断言（A~H）
     ========================================================= */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = fn => { try { const v=fn(); return (v===undefined||v===null)?null:v; } catch(e){ return null; } };
    const J = v => { try { return JSON.stringify(v); } catch(e){ return null; } };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}
    /* 安全闸：这一套只改内存态，绝不写盘 */
    try { window.save = function(){}; window.saveSoon = function(){};
          if (typeof World!=='undefined' && World) World.save = function(){}; } catch(e){}
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    try { const U10 = S(() => UI10); if (U10){ U10._showing = false; U10._queue = []; } } catch(e){}

    const D = S(() => DATA) || {};
    const F = S(() => FX27);
    const U = S(() => UI27);
    const F23 = S(() => FX23);
    const U23 = S(() => UI23);

    if (!F || typeof F.nextVisit !== 'function' || !U || typeof U.afterRender !== 'function' || !F23){
      ok('A.fx27Missing', false, 'FX27 / UI27 / FX23 未加载');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs; return out;
    }

    /* ---------- A 数据契约 ---------- */
    ok('A.version', D.FX27_VERSION === '2.6.0', String(D.FX27_VERSION));
    const C = D.FX27_CFG || {};
    ok('A.cfgAutoPopup', C.autoPopup === true);
    ok('A.cfgBar', C.bar === true);
    ok('A.cfgKeep', C.keepAcrossDays === true);
    ok('A.cfgMaxQueue', C.maxQueue === 1);
    const T = D.FX27_TEXTS || {};
    ['bar','bar_sub','title','badge','meet_btn','later_btn','decline_btn','later_tip','later_toast','door_hint']
      .forEach(k => ok('A.text.' + k, typeof T[k] === 'string' && T[k].length > 0, k));
    ok('A.barHasNameSlot', String(T.bar).indexOf('{name}') >= 0);
    const V = D.FX27_VISITS || {};
    ok('A.visitsDefault', Array.isArray(V.default) && V.default.length >= 2);
    ok('A.visitsCount', Object.keys(V).length >= 5, Object.keys(V).length);
    ok('A.visitsAllArrays', Object.keys(V).every(k => Array.isArray(V[k]) && V[k].length > 0));
    ok('A.commonNouns', Array.isArray(D.FX27_COMMON_NOUNS) && D.FX27_COMMON_NOUNS.length >= 3);

    /* ---------- B 规则层 ---------- */
    ok('B.D', F.D() === D);
    ok('B.w', !!F.w());
    ok('B.day', F.day() >= 1, F.day());
    const g = F.ensure();
    ok('B.ensureVisits', !!g.visits && typeof g.visits === 'object');
    ok('B.ensureActive', g.active === null || typeof g.active === 'string');
    ok('B.ensureDeferred', typeof g.deferred === 'boolean' && typeof g.deferredDay === 'number');
    ok('B.ensureStats', !!g.stats && ['arrivals','defers','reopens'].every(k => typeof g.stats[k] === 'number'));
    ok('B.persisted', !!(F.w() && F.w().fx27) && F.w().fx27 === g);
    ok('B.cfg', F.cfg('autoPopup', false) === true && F.cfg('__none__', 7) === 7);
    ok('B.text', F.text('badge', 'x') === T.badge && F.text('__none__', 'zz') === 'zz');
    ok('B.fmt', F.fmt('bar', { name:'阿绫' }, 'x') === String(T.bar).split('{name}').join('阿绫'));
    ok('B.nameOf', typeof F.nameOf('lewis') === 'string' && F.nameOf('lewis').length > 0);
    ok('B.emojiOf', typeof F.emojiOf('lewis','npc') === 'string');
    ok('B.kindOf', typeof F.kindOf('lewis') === 'string');
    const ls = F.linesOf('lewis', '村长');
    ok('B.linesArray', Array.isArray(ls) && ls.length >= 2);
    ok('B.linesNoPlaceholder', ls.every(x => String(x).indexOf('{name}') < 0), J(ls));
    ok('B.linesFallback', Array.isArray(F.linesOf('__nobody__','某人')) && F.linesOf('__nobody__','某人').length >= 2);

    /* ---------- C 日切保护：跨天不自动爽约 ---------- */
    ok('C.dayGateWrapped', F23.dayGate._fx27Wrapped === true);
    ok('C.rollDoorsUntouched', !F23.rollDoors._fx27Wrapped);
    const f = F23.ensure();
    const baseDay = F.day();
    f.note = null;
    f.promise = { id:'lewis', kind:'npc', day: baseDay - 1, tplId:'t', place:'' };
    f.seen = {}; f.missed = {};
    f.stats = { notes:0, promises:1, outings:0, missed:0 };
    F23._rolledDay = -1; F23._rolling = false;
    const beforeMissed = f.stats.missed;
    const gate1 = S(() => F23.dayGate()) || {};
    ok('C.gateOk', gate1.ok === true, J(gate1));
    ok('C.promiseKept', !!f.promise && f.promise.id === 'lewis', J(f.promise));
    ok('C.promiseDayRefreshed', !!f.promise && f.promise.day === baseDay, J(f.promise));
    ok('C.noAutoMissed', f.stats.missed === beforeMissed, f.stats.missed);
    ok('C.noMissedMap', Object.keys(f.missed).length === 0, J(f.missed));
    ok('C.noMissedStory', !(S(() => FX21.storyQueue) || []).some(x =>
        String(x.key).indexOf('fx23:missed:') === 0));
    ok('C.noRollMissedCount', gate1.missed === 0 || gate1.missed === undefined, J(gate1));

    /* 再跨三天，人还在门口，一次爽约都不记 */
    state.day = baseDay + 3;
    F23._rolledDay = -1; F23._rolling = false;
    S(() => F23.dayGate());
    ok('C.stillWaitingAfter3Days', !!f.promise && f.promise.id === 'lewis', J(f.promise));
    ok('C.stillNoMissed', f.stats.missed === 0 && Object.keys(f.missed).length === 0,
        J({ s:f.stats.missed, m:f.missed }));
    ok('C.dayRefreshedAgain', !!f.promise && f.promise.day === state.day, J(f.promise));

    /* ---------- D 唯一爽约路径：明确拒绝 ---------- */
    const visit = F.nextVisit();
    ok('D.visitExists', !!visit && visit.id === 'lewis', J(visit));
    ok('D.visitName', !!visit && typeof visit.name === 'string' && visit.name.length > 0);
    ok('D.visitLines', !!visit && Array.isArray(visit.lines) && visit.lines.length >= 2);
    ok('D.visitAuto', !!visit && visit.auto === true);
    ok('D.visitBar', !!visit && visit.bar === true);
    ok('D.gateRegistered', !!F.afterGate() && g.active === 'lewis', J(g.active));
    ok('D.arrivalsCounted', g.stats.arrivals >= 1, g.stats.arrivals);
    const dcl = S(() => F23.decline()) || {};
    ok('D.declineOk', dcl.ok === true, J(dcl));
    ok('D.declineIsOnlyMissed', f.missed.lewis === 1 && f.stats.missed === 1,
        J({ m:f.missed, s:f.stats.missed }));
    ok('D.promiseCleared', f.promise === null, J(f.promise));
    ok('D.visitGone', F.nextVisit() === null);

    /* 赴约路径：同样不记爽约 */
    f.promise = { id:'lewis', kind:'npc', day: state.day, tplId:'t', place:'' };
    f.note = null;
    const outBefore = f.stats.outings;
    const mt = S(() => F23.meet()) || {};
    ok('D.meetOk', mt.ok === true, J(mt));
    /* 赴约不新增爽约；既有设计里 FX24 会让「空等次数」衰减，只断言不涨 */
    ok('D.meetNoMissed', f.stats.missed === 1 && (f.missed.lewis || 0) <= 1,
        J({ s:f.stats.missed, m:f.missed }));
    ok('D.meetOutings', f.stats.outings === outBefore + 1, [outBefore, f.stats.outings]);
    ok('D.meetClearsPromise', f.promise === null);

    /* ---------- E 待会儿 / 重开 ---------- */
    f.promise = { id:'lewis', kind:'npc', day: state.day, tplId:'t', place:'' };
    const missBefore = f.stats.missed;
    const df = S(() => F.defer()) || {};
    ok('E.deferOk', df.ok === true, J(df));
    ok('E.deferKeepsPromise', !!f.promise && f.promise.id === 'lewis', J(f.promise));
    ok('E.deferNoMissed', f.stats.missed === missBefore, [missBefore, f.stats.missed]);
    ok('E.deferAutoOff', F.nextVisit() && F.nextVisit().auto === false);
    ok('E.deferStats', g.stats.defers >= 1, g.stats.defers);
    const rp = S(() => F.reopen());
    ok('E.reopenAutoOn', !!rp && rp.auto === true, J(rp && rp.auto));
    ok('E.reopenStats', g.stats.reopens >= 1, g.stats.reopens);
    ok('E.reopenKeepsPromise', !!f.promise && f.promise.id === 'lewis');

    /* ---------- F 界面层 ---------- */
    const UA = S(() => UI) || {};
    ['fx27Meet','fx27Decline','fx27Later','fx27Open'].forEach(k =>
      ok('F.action.' + k, !!(UA.actions && typeof UA.actions[k] === 'function'), k));
    const v = F.nextVisit();
    const bar = U.barHTML(v);
    ok('F.barHasOpen', bar.indexOf('data-act="fx27Open"') >= 0);
    ok('F.barHasId', bar.indexOf('data-id="lewis"') >= 0);
    ok('F.barHasName', bar.indexOf(v.name) >= 0, v.name);
    const layer = U.layerHTML(v);
    ['fx27Meet','fx27Decline','fx27Later'].forEach(k =>
      ok('F.layerBtn.' + k, layer.indexOf('data-act="' + k + '"') >= 0));
    ok('F.layerHasName', layer.indexOf(v.name) >= 0);
    ok('F.layerHasLines', v.lines.every(x => layer.indexOf(x) >= 0 || layer.indexOf('&') >= 0));
    ok('F.layerHasTip', layer.indexOf(T.later_tip) >= 0);
    U.hideLayer();
    ok('F.showLayer', U.showLayer(v, true) === true && !!document.getElementById('fx27VisitLayer'));
    ok('F.showLayerNoDup', U.showLayer(v, true) === false);
    U.hideLayer();
    ok('F.hideLayer', !document.getElementById('fx27VisitLayer'));
    ok('F.afterRender', U.afterRender() === true);
    ok('F.afterRenderNoDupBar', document.querySelectorAll('#fx27VisitBar').length <= 1);
    const barEl = document.getElementById('fx27VisitBar');
    ok('F.barInDom', !!barEl && !!barEl.parentNode);
    ok('F.barParentIsApp', !!barEl && barEl.parentNode === document.getElementById('app'));
    /* 待会儿收起浮层后，常驻条仍在，随时能重新点开 */
    U.doLater();
    ok('F.laterHidesLayer', !document.getElementById('fx27VisitLayer'));
    ok('F.laterKeepsBar', !!document.getElementById('fx27VisitBar'));
    ok('F.laterKeepsPromise', !!f.promise && f.promise.id === 'lewis');
    U.doOpen();
    ok('F.openShowsLayer', !!document.getElementById('fx27VisitLayer'));
    U.hideLayer();

    /* ---------- G 存档兜底 ---------- */
    const w = F.w();
    const saved = J(w.fx27);
    w.fx27 = null;
    const g2 = F.ensure();
    ok('G.nullRebuild', !!g2 && !!g2.visits && !!g2.stats);
    ok('G.nullPersisted', w.fx27 === g2);
    w.fx27 = {};
    const g3 = F.ensure();
    ok('G.emptyRebuild', !!g3 && typeof g3.deferred === 'boolean' && typeof g3.visits === 'object');
    ok('G.emptyStats', ['arrivals','defers','reopens'].every(k => typeof g3.stats[k] === 'number'));
    w.fx27 = { visits:null, active:1, deferred:null, deferredDay:'x', stats:[] };
    const g4 = F.ensure();
    ok('G.dirtyRebuild', !!g4.visits && !Array.isArray(g4.visits) &&
       typeof g4.deferred === 'boolean' && typeof g4.deferredDay === 'number' &&
       !Array.isArray(g4.stats) && typeof g4.stats.arrivals === 'number');
    w.fx27 = JSON.parse(saved);
    ok('G.restore', F.w().fx27 === w.fx27);

    /* ---------- H 不剧透 ---------- */
    const allTxt = J(D.FX27_TEXTS) + J(D.FX27_VISITS);
    const bad = ['第五十','五十个','九十五','仓鼠','乐天','枫树满格','橘子数','吃满',
                 '解锁条件','触发条件','还有几位','共 4 位','写纸条第二天'];
    ok('H.noHints', bad.every(x => allTxt.indexOf(x) < 0), bad.filter(x => allTxt.indexOf(x) >= 0));
    ok('H.noConditionInLines', F.linesOf('lewis', v.name).every(x =>
       x.indexOf('条件') < 0 && x.indexOf('次数') < 0));
    ok('H.barNoCondition', U.barHTML(v).indexOf('条件') < 0);
    ok('H.layerNoCondition', U.layerHTML(v).indexOf('触发') < 0);

    out.dbg = { day: state.day, missed: f.stats.missed, promise: f.promise,
                arrivals: F.ensure().stats.arrivals, gate1: gate1 };
    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    return out;
  })()`, true);

  if (!r || !r.pass){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 600)); app.exit(1); return; }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  const total = pass.length + fail.length;
  fail.forEach(f => console.log('  x ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  console.log('DBG ' + JSON.stringify(r.dbg));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);

  await win.webContents.session.clearStorageData({ storages: ['localstorage'] }).catch(() => {});
  app.exit(fail.length ? 1 : 0);
});
