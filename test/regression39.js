/* =========================================================
   regression39.js —— 星洛谷狂想曲 FX3.9「七海千秋 · 婚后与日常」
   被测：js/data39.js / js/world39.js（FX39）/ js/ui39.js（UI39）/ style39.css
   A 静态  B 挂载  C 互动事件  D 婚后日常  E 纪念日  F 读招
   G 文本（第二人称）  H 兼容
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg39' }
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
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const raw = f => { try { return fs.readFileSync(path.join(__dirname, '..', f)); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d39 = read('js/data39.js'), w39 = read('js/world39.js'), u39 = read('js/ui39.js'), c39 = read('style39.css');
  ok('A.data39', !!d39 && d39.length > 6000, d39 && d39.length);
  ok('A.world39', !!w39 && w39.length > 5000, w39 && w39.length);
  ok('A.ui39', !!u39 && u39.length > 6000, u39 && u39.length);
  ok('A.style39', !!c39 && c39.length > 400, c39 && c39.length);
  const sD = strip(d39), sW = strip(w39), sU = strip(u39), sC = strip(c39);
  ok('A.data39NoDom', !/document\.|getElementById/.test(sD));
  ok('A.data39NoPush', sD.indexOf('DATA.SCENES.push') < 0 && sD.indexOf('DATA.NPCS.push') < 0 &&
    sD.indexOf('DATA.ITEMS.push') < 0 && sD.indexOf('ITEM_LIST.push') < 0);
  ok('A.world39NoDom', !/document\.|getElementById/.test(sW));
  ok('A.world39NoRandom', sW.indexOf('Math.random') < 0);
  ok('A.world39NoPush', sW.indexOf('DATA.SCENES.push') < 0 && sW.indexOf('DATA.NPCS.push') < 0);
  ok('A.ui39Name', sU.indexOf('const UI39') >= 0);
  ok('A.style39NoImportant', sC.indexOf('!important') < 0);
  ok('A.style39NoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.style39NoAnimation', !/animation\s*:/.test(sC));
  ok('A.style39NoTransition', !/transition\s*:/.test(sC));
  ok('A.style39NoOpacity', !/opacity\s*:/.test(sC));
  ok('A.style39NoTransform', !/transform\s*:/.test(sC));
  ok('A.style39NoFull', sC.indexOf('is-full') < 0);

  const html = read('index.html') || '';
  ok('A.orderData', html.indexOf('js/data39.js') > html.indexOf('js/data34.js') &&
    html.indexOf('js/data39.js') < html.indexOf('js/core.js'));
  ok('A.orderWorld', html.indexOf('js/world39.js') > html.indexOf('js/world34.js') &&
    html.indexOf('js/world39.js') < html.indexOf('js/boot.js'));
  ok('A.orderUi', html.indexOf('js/ui39.js') > html.indexOf('js/ui38.js') &&
    html.indexOf('js/ui39.js') < html.indexOf('js/boot.js'));
  ok('A.style39Last', html.lastIndexOf('style39.css') > html.lastIndexOf('style38.css'));
  const pkg = JSON.parse(read('package.json') || '{}');
  ok('A.filesStyle39', (pkg.build.files || []).indexOf('style39.css') >= 0);
  ok('A.runallHas39', (read('test/_runall.sh') || '').indexOf('regression39') >= 0);

  ['shengxuan_cut', 'yiluo_cut'].forEach(f => {
    const b = raw('assets/portraits/' + f + '.png');
    ok('A.asset_' + f, !!b && b.length > 20000, b && b.length);
  });

  /* ---------------- 页面内 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
    const P = [], F = [], D = {};
    const a = (n, v, x) => { if (v) P.push(n); else F.push(n + (x !== undefined ? ' :: ' + JSON.stringify(x) : '')); };
    const U = (typeof UI39 !== 'undefined') ? UI39 : null;
    const S = (typeof FX39 !== 'undefined') ? FX39 : null;
    const F8 = (typeof FX38 !== 'undefined') ? FX38 : null;

    /* ============ B 挂载 ============ */
    try {
      a('B.fx39', !!S && typeof S.ensure === 'function');
      a('B.ui39', !!U && typeof U.play === 'function');
      a('B.version', typeof DATA.FX39_VERSION === 'string');
      a('B.tables', Array.isArray(DATA.FX39_EVENTS) && DATA.FX39_EVENTS.length >= 12, (DATA.FX39_EVENTS||[]).length);
      a('B.lifeTable', Array.isArray(DATA.FX39_LIFE) && DATA.FX39_LIFE.length >= 12, (DATA.FX39_LIFE||[]).length);
      a('B.annivTable', Array.isArray(DATA.FX39_ANNIV) && DATA.FX39_ANNIV.length === 3, (DATA.FX39_ANNIV||[]).length);
      a('B.dateExtra', Array.isArray(DATA.FX39_DATES) && DATA.FX39_DATES.length === 2, (DATA.FX39_DATES||[]).length);
      a('B.duelCfg', !!DATA.FX39_DUEL && Array.isArray(DATA.FX39_DUEL.moves) && DATA.FX39_DUEL.moves.length === 3);
      const f = S.ensure();
      a('B.store', !!f && typeof f.ev === 'object' && typeof f.life === 'object' &&
        typeof f.anniv === 'object' && typeof f.duel === 'object');
      const once = JSON.stringify(f);
      S.ensure();
      a('B.idempotent', JSON.stringify(f) === once);
      delete World.w().fx39;
      const nf = S.ensure();
      a('B.migrate', !!nf && typeof nf.evDay === 'number' && typeof nf.duel.r === 'number');
      a('B.dateMerged', F8.dateList().length === 6, F8.dateList().length);
      a('B.dateWrapped', !!F8.dateList._fx39Wrapped);
      a('B.netcafeWrapped', !!UI38.netcafeHTML._fx39Wrapped);
      a('B.actions', typeof UI.actions.fx39Event === 'function' &&
        typeof UI.actions.fx39Life === 'function' && typeof UI.actions.fx39Duel === 'function' &&
        typeof UI.actions.fx39DuelPick === 'function' && typeof UI.actions.fx39Anniv === 'function');

      /* ============ C 互动事件 ============ */
      const f38 = F8.ensure();
      f38.aff = 0; f38.married = false; f38.lover = false; f38.seen = {};
      const w39 = S.ensure(); w39.ev = {}; w39.evDay = 0; w39.evId = ''; w39.evPlayedDay = 0;
      const e1 = S.eventToday();
      const e2 = S.eventToday();
      a('C.todayStable', !!e1 && !!e2 && e1.id === e2.id, e1 && e1.id);
      a('C.poolGate', S.eventPool().every(x => (x.wife ? f38.married : true) && Number(x.need||0) <= 0),
        S.eventPool().map(x => x.id).join(','));
      const lowPool = S.eventPool().length;
      f38.aff = 90;
      a('C.poolGrows', S.eventPool().length > lowPool, [lowPool, S.eventPool().length]);
      a('C.wifeLocked', S.eventPool().every(x => !x.wife), S.eventPool().filter(x=>x.wife).length);
      f38.married = true;
      a('C.wifeUnlocked', S.eventPool().some(x => x.wife), 'none');
      f38.married = false; f38.aff = 0;

      const r1 = S.openEvent(e1.id);
      a('C.openOk', r1.ok === true && (r1.script || []).length >= 4, r1.ok && r1.script.length);
      a('C.affGiven', F8.aff() === Number(e1.aff || 0), [F8.aff(), e1.aff]);
      a('C.marked', S.eventSeen(e1.id) === true);
      const r2 = S.openEvent(e1.id);
      a('C.oncePerDay', r2.ok === false);
      /* 换天再来 */
      w39.evPlayedDay = 0; w39.evDay = 0;
      a('C.nextDay', S.eventToday() !== null);

      /* ============ D 婚后日常 ============ */
      f38.married = false;
      const dLocked = S.openLife('am');
      a('D.wifeOnly', dLocked.ok === false);
      f38.married = true; f38.weddingDay = state.day;
      w39.lifeDay = 0; w39.life = {};
      a('D.slots', S.lifePool('am').length >= 6 && S.lifePool('pm').length >= 6,
        [S.lifePool('am').length, S.lifePool('pm').length]);
      const am = S.lifeToday('am'), am2 = S.lifeToday('am');
      a('D.stableSameDay', !!am && !!am2 && am.id === am2.id, am && am.id);
      const l1 = S.openLife('am');
      a('D.openAm', l1.ok === true && (l1.script || []).length >= 3, l1.ok);
      a('D.amMarked', S.lifeProgress().am === true && S.lifeProgress().pm === false);
      a('D.amOnce', S.openLife('am').ok === false);
      const l2 = S.openLife('pm');
      a('D.openPm', l2.ok === true);
      a('D.bothDone', S.lifeProgress().am === true && S.lifeProgress().pm === true);
      a('D.pmOnce', S.openLife('pm').ok === false);

      /* ============ E 纪念日 ============ */
      f38.married = true;
      f38.weddingDay = state.day - 6;           /* 入籍第 7 天 */
      w39.anniv = {};
      a('E.daysIn', S.daysIn() === 7, S.daysIn());
      const due = S.annivDue();
      a('E.due7', !!due && due.id === 'an7', due && due.id);
      const av = S.openAnniv('an7');
      a('E.open', av.ok === true && (av.script || []).length >= 5, av.ok);
      a('E.once', S.openAnniv('an7').ok === false);
      f38.weddingDay = state.day - 29;
      const due30 = S.annivDue();
      a('E.due30', !!due30 && due30.id === 'an30', due30 && due30.id);
      a('E.noSkip', due30 && due30.day === 30, due30 && due30.day);
      f38.weddingDay = state.day;
      a('E.day1None', S.daysIn() === 1 && S.annivDue() === null, S.daysIn());

      /* ============ F 读招 ============ */
      const st = S.duelStart();
      a('F.start', st.ok === true && (st.script || []).length >= 1);
      a('F.stateOn', S.duelState().on === true);
      const winTable = [['rush','wait'],['wait','guard'],['guard','rush']];
      a('F.winTable', winTable.every(([x, y]) => S.duelWin(x, y) === 1 && S.duelWin(y, x) === -1));
      a('F.tie', S.duelWin('rush','rush') === 0);
      /* 三局打完 */
      let g = 0, out = null;
      while (S.duelState().on && g++ < 6){ out = S.duelPick('rush'); }
      a('F.finished', !!out && out.done === true, out && out.done);
      a('F.offAfter', S.duelState().on === false);
      const ds = S.duelState();
      a('F.scoreSane', ds.you + ds.her <= 3 && (ds.round === 3 || ds.you >= 2 || ds.her >= 2), ds);
      /* 确定性：同一个种子重放，她的出手必须一致 */
      const dd = S.ensure().duel;
      dd.seed = 'probe:1'; dd.log = [];
      const probe = [S.duelHer(1), S.duelHer(2), S.duelHer(3)].join('>');
      dd.log = [];
      const probe2 = [S.duelHer(1), S.duelHer(2), S.duelHer(3)].join('>');
      a('F.deterministic', probe === probe2, [probe, probe2]);
      dd.seed = '';
      a('F.seedResets', (function(){ S.duelStart(); return typeof S.ensure().duel.seed === 'string' && S.ensure().duel.seed.length > 0; })());
      /* 奖励一天最多三次 */
      const d39 = S.ensure().duel;
      d39.today = 0; d39.day = state.day;
      let coinsBefore = state.coins;
      for (let k = 0; k < 5; k++){
        S.duelStart();
        let h = 0;
        while (S.duelState().on && h++ < 6) S.duelPick('rush');
      }
      a('F.rewardCap', d39.today <= 3, d39.today);
      D.duelToday = d39.today;

      /* ============ G 文本：第二人称 ============ */
      const all = [].concat(
        DATA.FX38_EGG.script, DATA.FX38_EGG.repeat, DATA.FX38_EGG.repeatMore,
        DATA.FX38_EGG.repeatLover, DATA.FX38_EGG.repeatWife, DATA.FX38_WEDDING.script,
        ...DATA.FX38_STORY.map(x => x.script), ...DATA.FX38_DATES.map(x => x.script),
        ...DATA.FX39_EVENTS.map(x => x.script), ...DATA.FX39_LIFE.map(x => x.script),
        ...DATA.FX39_ANNIV.map(x => x.script), ...DATA.FX39_DATES.map(x => x.script),
        DATA.FX39_DUEL.start, DATA.FX39_DUEL.win, DATA.FX39_DUEL.lose
      );
      const narr = all.filter(b => b && b.t === 'n');
      const third = narr.filter(b => String(b.s || '').indexOf('日向') >= 0);
      a('G.secondPerson', third.length === 0, third.map(b => b.s.slice(0, 14)).join('|'));
      a('G.youUsed', narr.filter(b => String(b.s || '').indexOf('你') >= 0).length >= 60,
        narr.filter(b => String(b.s || '').indexOf('你') >= 0).length);
      const dump = JSON.stringify(DATA.FX39_EVENTS) + JSON.stringify(DATA.FX39_LIFE) +
        JSON.stringify(DATA.FX39_ANNIV) + JSON.stringify(DATA.FX39_DATES);
      a('G.noSummaryTone', dump.indexOf('大概是一种') < 0 && dump.indexOf('像是某种') < 0 &&
        dump.indexOf('说不清的') < 0 && dump.indexOf('重叠得') < 0);
      a('G.speakerWhitelist', all.filter(b => b && (b.t === 'q' || b.t === 'big'))
        .every(b => ['七海', '日向', '晟轩', '伊洛'].indexOf(String(b.w || '')) >= 0));
      a('G.beatNotTooLong', all.filter(b => String(b.s || b.cap || '').length > 56).length === 0,
        all.filter(b => String(b.s || b.cap || '').length > 56).map(b => String(b.s).length).join(','));
      a('G.noEmptyBeat', all.every(b => b && (b.t === 'cg' || String(b.s || '').length >= 2)));
      D.beats = all.length;

      /* ============ H 兼容 ============ */
      a('H.scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
      a('H.npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
      a('H.maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
      a('H.items383', Object.keys(DATA.ITEMS || {}).length >= 383);
      a('H.fx38Intact', typeof F8.aff === 'function' && typeof F8.eggScript === 'function' &&
        typeof F8.weddingScript === 'function' && typeof F8.dateList === 'function');
      try { if (typeof FX37 !== 'undefined' && FX37) FX37.ensure(); } catch(e){}
      a('H.fx37Intact', !!World.w().fx37 && Array.isArray(World.w().fx37.pos));
      a('H.netcafeUnlocked', World.sceneUnlocked('netcafe') === true);
      const f39ref = S.ensure();
      a('H.separateStore', !!f39ref && !('aff' in f39ref) && !('married' in f39ref));

      /* 网吧页：新卡真的渲染出来 */
      try {
        F8.ensure().married = true; F8.ensure().aff = 90;
        F8.ensure().weddingDay = state.day - 6;
        S.ensure().anniv = {}; S.ensure().lifeDay = 0; S.ensure().life = {};
        S.ensure().evPlayedDay = 0;
        UI38.enterNetcafe();
      } catch(e){}
    } catch(e){ F.push('X.crash :: ' + e.message); }
    return { pass:P, fail:F, dbg:D };
  })()`);

  r.pass.forEach(x => pass.push(x));
  r.fail.forEach(x => fail.push(x));
  Object.assign(dbg, r.dbg || {});

  /* 卡面渲染（需要 DOM 稳定后再查一次） */
  await wait(700);
  const dom = await win.webContents.executeJavaScript(`(function(){
    const b = document.getElementById('sceneBody');
    if (!b) return { err:'no-body' };
    const q = s => b.querySelectorAll(s).length;
    const f = FX38.ensure();
    return {
      ev: q('.fx39-ev'), life: q('.fx39-life'), duel: q('.fx39-duel'), anniv: q('.fx39-anniv'),
      buttons: q('[data-act^="fx39"]'),
      married: !!f.married,
      evText: (b.querySelector('.fx39-ev .card-t') || {}).textContent || ''
    };
  })()`);
  dbg.dom = dom;
  ok('I.cardEvent', dom.ev === 1, dom);
  ok('I.cardLife', dom.life === 1, dom);
  ok('I.cardDuel', dom.duel === 1, dom);
  ok('I.cardAnniv', dom.anniv === 1, dom);
  ok('I.cardButtons', dom.buttons >= 3, dom.buttons);
  ok('I.evTitle', String(dom.evText).indexOf('今天有件事') >= 0, dom.evText);

  /* 点一次事件：播片要真的出来 */
  const played = await win.webContents.executeJavaScript(`(function(){
    const btn = document.querySelector('[data-act="fx39Event"]');
    if (!btn) return { err:'no-btn' };
    btn.click();
    const el = document.getElementById('fx39Cine');
    return { shown: !!el, cls: el ? el.className : '', txt: el ? (el.querySelector('.fx38-cine-txt')||{}).className : '' };
  })()`);
  dbg.played = played;
  ok('J.cineOpens', played.shown === true, played);
  ok('J.cineClass', String(played.cls || '').indexOf('fx38-cine') >= 0, played.cls);

  await win.webContents.executeJavaScript(`(function(){
    let g = 0;
    while (document.getElementById('fx39Cine') && g++ < 300){
      if (UI39._tw){ clearInterval(UI39._tw); UI39._tw = null; }
      UI39.next();
    }
    return true;
  })()`);
  await wait(500);
  const closed = await win.webContents.executeJavaScript(`(function(){
    return { open: !!document.getElementById('fx39Cine'),
             toast: (document.getElementById('toast')||{}).textContent || '',
             aff: FX38.aff() };
  })()`);
  dbg.closed = closed;
  ok('J.cineCloses', closed.open === false, closed);

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 6).forEach(x => console.log('  ! ' + x));
  console.log('DBG ' + JSON.stringify(dbg));
  app.exit(fail.length ? 1 : 0);
});
