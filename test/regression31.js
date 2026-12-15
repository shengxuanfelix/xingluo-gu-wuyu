/* =========================================================
   regression31.js —— 星洛谷狂想曲 FX2.8「余波 / 深化」
   ---------------------------------------------------------
   被测：js/data27.js / js/world27.js（FX31）/ js/ui27.js（UI31）/ style31.css
   兼测：回响卡点击链路、fx18Flee 死按钮、行情事件、过夜股息、
         批量交易、余波、久留美连载、谷底手记、脏档兜底

   A 静态契约   B 规则层   C 界面与点击   D 存档兜底   E 红线
   · 独立 partition 'reg31'，绝不读写 %APPDATA% 真实存档。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg31' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  /* ---------------- A 静态契约 ---------------- */
  const htmlText = read('index.html') || '';
  const d27 = read('js/data27.js'), w27 = read('js/world27.js'), u27 = read('js/ui27.js'), c31s = read('style31.css');
  ok('A.data27', !!d27 && d27.length > 3000, d27 && d27.length);
  ok('A.world27', !!w27 && w27.length > 4000, w27 && w27.length);
  ok('A.ui27', !!u27 && u27.length > 4000, u27 && u27.length);
  ok('A.style31', !!c31s && c31s.length > 1500, c31s && c31s.length);
  const c31 = strip(c31s);
  ok('A.noImportant', c31.indexOf('!important') < 0);
  ok('A.noKeyframes', c31.indexOf('@keyframes') < 0);
  ok('A.noOpacity', c31.indexOf('opacity') < 0);
  ok('A.noAnimation', !/animation\s*:/i.test(c31) && !/animation-fill-mode/i.test(c31));
  ok('A.noTransitionAll', !/transition\s*:\s*all/i.test(c31));
  ok('A.bracesBalanced', (c31.match(/\{/g) || []).length === (c31.match(/\}/g) || []).length);
  ['.fx31-event','.fx31-arc','.fx31-after','.fx31-abyss','.fx31-book','.fx31-btns']
    .forEach(s => ok('A.rule' + s, c31.indexOf(s) >= 0, s));

  const sheets = htmlText.match(/style\d+\.css/g) || [];
  const iS30 = htmlText.lastIndexOf('style30.css'), iS31 = htmlText.lastIndexOf('style31.css');
  const iS32 = htmlText.lastIndexOf('style32.css');
  const iS33 = htmlText.lastIndexOf('style33.css');
  const iS34 = htmlText.lastIndexOf('style34.css');
  const iS35 = htmlText.lastIndexOf('style35.css');
  const iS36 = htmlText.lastIndexOf('style36.css');
  const iS37 = htmlText.lastIndexOf('style37.css');
  const iS38 = htmlText.lastIndexOf('style38.css');
  ok('A.style31Last', iS31 > iS30 && iS32 > iS31 && iS33 > iS32 && iS34 > iS33 && iS35 > iS34 && iS36 > iS35 && iS37 > iS36 && iS38 > iS37 && sheets.every((s, i) => i === 0 || parseInt(s.match(/\d+/)[0], 10) >= parseInt(sheets[i-1].match(/\d+/)[0], 10)), sheets.slice(-4));
  const iCore = htmlText.indexOf('js/core.js'), iBoot = htmlText.indexOf('js/boot.js');
  ok('A.data27BeforeCore', htmlText.indexOf('js/data27.js') > 0 && htmlText.indexOf('js/data27.js') < iCore);
  ok('A.world27Order', htmlText.indexOf('js/world27.js') > 0 && htmlText.indexOf('js/world27.js') < iBoot &&
     htmlText.indexOf('js/world27.js') > htmlText.indexOf('js/world26.js'));
  ok('A.ui27Order', htmlText.indexOf('js/ui27.js') > 0 && htmlText.indexOf('js/ui27.js') < iBoot &&
     htmlText.indexOf('js/ui27.js') > htmlText.indexOf('js/world27.js'));
  let pkg = null;
  try { pkg = JSON.parse(read('package.json')); } catch (e) {}
  ok('A.pkgVersion', !!pkg && pkg.version === require('../package.json').version, pkg && pkg.version);
  ok('A.nsisName', !!pkg && pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
  ok('A.noPortable', !!pkg && !pkg.build.portable);
  ok('A.filesStyle31', !!pkg && pkg.build.files.indexOf('style31.css') >= 0);
  ok('A.runallHas31', (read('test/_runall.sh') || '').indexOf('regression31') >= 0);
  const man = read('mobile-apk/app/AndroidManifest.xml') || '';
  const vc31 = String(pkg.version.split('.').map(Number).reduce((a, b, i) => a + b * [100, 10, 1][i], 0));
  ok('A.apk280', man.indexOf('versionName="' + pkg.version + '"') > 0 && man.indexOf('versionCode="' + vc31 + '"') > 0, vc31);
  ok('A.fx31Version', strip(d27).indexOf("FX31_VERSION = '2.8.0'") > 0);

  /* ---------------- E 内容红线 ---------------- */
  ['js/data27.js','js/world27.js','js/ui27.js'].forEach(f => {
    const s = strip(read(f));
    ok('E.noSpoiler_' + f, ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到']
      .every(k => s.indexOf(k) < 0));
  });
  ok('E.events12', (read('js/data27.js') || '').indexOf("id:'e12'") > 0);
  ok('E.arc6', (read('js/data27.js') || '').indexOf("id:'a6'") > 0);

  const r = await win.webContents.executeJavaScript(`(function(){
  const pass = [], fail = [], dbg = {};
  let pageErrs = 0;
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  try {
    const D = DATA, F = globalThis.FX31, Q = globalThis.FX29, G = globalThis.FX30;
    const U = UI, U31 = globalThis.UI31, U29 = globalThis.UI29, E = globalThis.FX28;
    const w = World.w();
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e) {}
    try { window.save = function(){}; window.saveSoon = function(){}; } catch(e) {}

    /* ---- B0 挂载与老表 ---- */
    ok('B.fx31', !!F && typeof F.ensure === 'function');
    ok('B.ui31', !!U31 && typeof U31.tick === 'function');
    ok('B.globals', typeof globalThis.FX31 !== 'undefined' && typeof globalThis.UI31 !== 'undefined');
    ok('B.wraps', !!Q.biasOf._fx31Wrapped && !!Q.rollDay._fx31Wrapped);
    ok('B.finishWrap', typeof FX18 !== 'undefined' && !!FX18.finishRun._fx31Wrapped);
    ok('B.scenes25', D.SCENES.length === 25, D.SCENES.length);
    ok('B.npcs20', D.NPCS.length === 20, D.NPCS.length);
    ok('B.persona28', D.PERSONA_TOTAL === 28);
    ok('B.maps7', D.MAPS.length === 9);
    ok('B.portraits16', Portrait15.ids().length === 16);
    ok('B.itemList383', typeof ITEM_LIST !== 'undefined' && ITEM_LIST.length === 383,
       typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : 'missing');
    ok('B.items383', Object.keys(D.ITEMS).length >= 380, Object.keys(D.ITEMS).length);
    ok('B.collect294', D.collectTotal === 294);

    /* ---- B1 存档字段 ---- */
    const f = F.ensure();
    ok('B.ensureFields', !!f.arc && !!f.after && Array.isArray(f.journal) &&
       typeof f.divDay === 'number' && typeof f.day === 'number');
    ok('B.arcFields', typeof f.arc.step === 'number' && typeof f.arc.day === 'number');

    /* ---- B2 镇上消息 ---- */
    const ev = F.marketEvent(7);
    const ev2 = F.marketEvent(7);
    ok('B.eventDeterministic', !!ev && !!ev2 && ev.id === ev2.id, [ev && ev.id, ev2 && ev2.id]);
    ok('B.eventShape', !!ev && !!ev.title && !!ev.text && !!ev.bias && !!ev.kurumi);
    ok('B.eventPool', (D.FX31_EVENTS || []).length === 12, (D.FX31_EVENTS || []).length);
    const eb = F.eventBias(7);
    const bias = Q.biasOf(7);
    ok('B.eventBiasApplied', Object.keys(eb).length > 0 && Object.keys(eb).every(k => typeof bias[k] === 'number'));
    ok('B.eventDaysDiffer', F.marketEvent(7).id !== F.marketEvent(8).id || (D.FX31_EVENTS || []).length === 1);

    /* ---- B3 过夜股息 ---- */
    const fq = Q.ensure();
    fq.portfolio = { AGRI: { n: 20, avg: 80 } };
    fq.prices.AGRI = 80;
    state.coins = 1000;
    f.divDay = 0;
    fq.day = state.day - 1;
    const c0 = state.coins;
    Q.rollDay();
    const divLog = (Q.log() || []).filter(x => x && x.t === 'div')[0];
    ok('B.dividendPaid', !!divLog && state.coins > c0, [c0, state.coins, divLog && divLog.amount]);
    ok('B.dividendCapped', !!divLog && divLog.amount <= F.cfg('divCap', 120), divLog && divLog.amount);
    const afterCoins = state.coins;
    Q.rollDay();
    ok('B.dividendOnce', state.coins === afterCoins, [afterCoins, state.coins]);
    fq.portfolio = {};

    /* ---- B4 批量交易 ---- */
    state.coins = 50000;
    fq.tradedToday = 0;
    fq.portfolio = { AGRI: { n: 4, avg: 1 }, FISH: { n: 3, avg: 99999 } };
    const bw = F.batchSell('winners');
    ok('B.batchWinners', bw.ok === true && bw.count === 1 && Q.shares('AGRI') === 0 && Q.shares('FISH') === 3,
       [bw, Q.shares('AGRI'), Q.shares('FISH')]);
    ok('B.batchOneTicket', fq.tradedToday <= 1, fq.tradedToday);
    const bc = F.batchSell('clear');
    ok('B.batchClear', bc.ok === true && Q.shares('FISH') === 0, [bc, Q.shares('FISH')]);
    ok('B.batchEmpty', F.batchSell('clear').ok === false);

    /* ---- B5 余波 ---- */
    if (!w.fx28) w.fx28 = {};
    w.fx28.log = [{ day: state.day - 3, kind: 'small', title: '栏杆上搭着一条围巾',
      label: '往里挪了挪，别掉下去', answer: '纸片上写着不急。' }];
    F.ensure().after = {};
    const ag = F.afterglowFor();
    ok('B.afterglowMatch', !!ag && ag.title.indexOf('围巾') >= 0 && ag.opts.length === 2, ag && ag.title);
    ok('B.afterglowGap', !!ag && ag.gap === 3, ag && ag.gap);
    const ans = F.answerAfterglow(ag.key, 0);
    ok('B.afterglowAnswer', ans.ok === true && !!ans.answer, ans);
    ok('B.afterglowNoRepeat', F.answerAfterglow(ag.key, 1).ok === false);
    ok('B.afterglowRemembered', F.afterglowFor().choice === 0);
    const ag2 = F.afterTemplate({ label: '没见过的一句', title: '不知道' });
    ok('B.afterglowDefault', !!ag2 && !!ag2.lines && ag2.lines.length >= 2);

    /* ---- B6 久留美连载 ---- */
    const fi = F.ensure();
    fi.arc = { step: 0, day: 0, last: null };
    const ch0 = F.arcChapter();
    ok('B.arcChapter0', !!ch0 && !ch0.done && ch0.total === 6 && ch0.lines.length >= 2, ch0 && ch0.total);
    const a1 = F.advanceArc();
    ok('B.arcAdvance', a1.ok === true && F.arcChapter().step === 1 && !!fi.arc.last.answer, a1);
    ok('B.arcOnceADay', F.advanceArc().ok === false);
    fi.arc.day = 0;
    for (let i = 0; i < 5; i++){ fi.arc.day = 0; F.advanceArc(); }
    ok('B.arcDone', F.arcChapter().done === true && F.arcChapter().step === 6);
    fi.arc = { step: 0, day: 0, last: null };

    /* ---- B7 深渊留言与手记 ---- */
    const note0 = F.abyssNote();
    ok('B.noteShape', !!note0 && !!note0.title && note0.lines.length >= 2);
    const j0 = F.journal().length;
    const row = F.journalPush('win');
    ok('B.journalPush', !!row && F.journal().length === j0 + 1 && row.text.length > 4, row);
    ok('B.journalReason', F.journal()[0].reason === 'win');
    for (let i = 0; i < 30; i++) F.journalPush('retreat');
    ok('B.journalCapped', F.journal().length <= F.cfg('journalKeep', 12), F.journal().length);
    dbg.asc = F.asc();

    /* ---- B8 实时行情 / 突发 / 盘口 / 八卦 ---- */
    ok('B.liveWrapped', !!Q.price._fx31Wrapped && !!Q.allQuotes._fx31Wrapped);
    ok('B.marketTuned', D.FX29_CFG.limitPct >= 0.16 &&
       (D.FX29_STOCKS || []).every(s => s.vol >= 0.08), D.FX29_CFG.limitPct);
    ok('B.liveDeterministic', F.livePrice('AGRI', 10) === F.livePrice('AGRI', 10));
    const pv = F.prevClose('AGRI');
    let moved = 0, bounded = 0, lastP = 0, spanMin = 1e9, spanMax = -1e9;
    for (let b = 0; b < 80; b++){
      const p = F.livePrice('AGRI', b);
      if (b > 0 && p !== lastP) moved++;
      if (p > 0 && Math.abs((p - pv) / pv) <= F.tune('liveLimit', 0.18) + 0.001) bounded++;
      if (p < spanMin) spanMin = p;
      if (p > spanMax) spanMax = p;
      lastP = p;
    }
    ok('B.liveMoves', moved >= 55, moved);
    ok('B.liveBounded', bounded === 80, bounded);
    ok('B.liveNotFlat', (spanMax - spanMin) / pv > 0.035, [spanMin, spanMax, pv]);
    F._lock = {};
    ok('B.liveLockOneTrade', F.livePrice('AGRI', 5) === F.livePrice('AGRI', 70));
    F._lock = null;

    const sh = D.FX31_SHOCKS || [];
    ok('B.shocks12', sh.length >= 12, sh.length);
    ok('B.shockShape', sh.every(x => (x.tone === 'good' || x.tone === 'bad') &&
       x.power >= 0.05 && x.power <= 0.2 && !!x.title && !!x.text && !!x.kurumi &&
       (x.scope === 'ALL' || Array.isArray(x.scope))));
    ok('B.shockBothSides', sh.some(x => x.tone === 'good') && sh.some(x => x.tone === 'bad'));
    let shockDays = 0;
    for (let d = 1; d <= 40; d++) if (F.shockOf(d)) shockDays++;
    ok('B.shockOccasional', shockDays >= 5 && shockDays <= 25, shockDays);
    const good = sh.filter(x => x.tone === 'good')[0];
    const noSh = F.priceAt('AGRI', 40, null);
    const withSh = F.priceAt('AGRI', 40, Object.assign({}, good, { scope:'ALL', at:10 }));
    ok('B.shockJumpsUp', withSh > noSh * 1.03, [noSh, withSh]);
    const bad = sh.filter(x => x.tone === 'bad')[0];
    const downSh = F.priceAt('AGRI', 40, Object.assign({}, bad, { scope:'ALL', at:10 }));
    ok('B.shockJumpsDown', downSh < noSh * 0.97, [noSh, downSh]);

    const qr = F.quoteRow('AGRI', 40);
    ok('B.quoteShape', !!qr && ['price','prev','open','high','low','pct','chg','amp','vol','amount','spark']
       .every(k => qr[k] !== undefined) && qr.high >= qr.low && qr.spark.length >= 2, qr && qr.spark.length);
    const bd = F.boardRows('AGRI', 40);
    ok('B.board5', bd.bids.length === 5 && bd.asks.length === 5 &&
       bd.asks[0].price > bd.bids[0].price && bd.bids[0].vol > 0);
    const ix = F.indexInfo(40);
    ok('B.indexShape', typeof ix.index === 'number' && ix.adv + ix.dec + ix.flat === 8 &&
       !!ix.lead && !!ix.lag && !!ix.state, [ix.adv, ix.dec, ix.flat]);
    ok('B.gossipGroups', Object.keys(D.FX31_GOSSIP || {}).length === 6 &&
       Object.keys(D.FX31_GOSSIP || {}).every(k => (D.FX31_GOSSIP[k].topics || []).length === 3));
    ok('B.gossipTopics', (F.gossipTopics(40).topics || []).length === 3);
    ok('B.gossipAnswer', F.gossipAnswer('g_s1').ok === true &&
       F.gossipAnswer('g_s1').lines.length >= 2 && F.gossipAnswer('zzz').ok === false);
    ok('B.eventBiasInQuotes', Object.keys(F.eventBias(F.day())).length > 0);

    /* ---- C1 死按钮与动作注册 ---- */
    ok('C.fx18Flee', typeof U.actions.fx18Flee === 'function');
    ['fx31SellWinners','fx31Clear','fx31Arc','fx31AfterglowPick','fx31Journal']
      .forEach(k => ok('C.act_' + k, typeof U.actions[k] === 'function'));

    /* ---- C2 回响卡点击链路（本轮核心 bug） ---- */
    w.scene = 'town';
    U.renderWorld(true);
    const listen = document.querySelector('[data-act="fx28MurmurOpen"]');
    const beforeM = document.querySelector('.fx28-day-card') ? document.querySelector('.fx28-day-card').innerHTML : '';
    if (listen) listen.click();
    ok('C.murmurClickWorks', !!listen && beforeM !== document.querySelector('.fx28-day-card').innerHTML &&
       !!document.querySelector('[data-act="fx28MurmurPick"]'));
    const look = document.querySelector('[data-act="fx28SmallOpen"]');
    const beforeS = document.querySelector('.fx28-day-card').innerHTML;
    if (look) look.click();
    ok('C.smallClickWorks', !!look && beforeS !== document.querySelector('.fx28-day-card').innerHTML &&
       !!document.querySelector('[data-act="fx28SmallPick"]'));
    const pick = document.querySelector('[data-act="fx28SmallPick"]');
    if (pick) pick.click();
    ok('C.smallAnswerShows', !!document.querySelector('.fx28-answer'));

    /* ---- C3 余波卡 ---- */
    F.ensure().after = {};
    U.renderWorld(true);
    ok('C.afterCard', !!document.querySelector('.fx31-after'),
       document.getElementById('sceneBody').innerHTML.slice(-200));
    const afBtn = document.querySelector('[data-act="fx31AfterglowPick"]');
    if (afBtn) afBtn.click();
    ok('C.afterAnswer', !!document.querySelector('.fx31-af-answer'));

    /* ---- C4 交易所新卡 ---- */
    U29.enterExchange();
    U.renderWorld(true);
    ok('C.tape', !!document.querySelector('.fx31-tape'));
    ok('C.tapeRows', document.querySelectorAll('.fx31-qrow').length === 8,
       document.querySelectorAll('.fx31-qrow').length);
    ok('C.tapePainted', (document.querySelector('[data-live="index"]') || {}).textContent !== '----' &&
       (document.querySelector('.fx31-qprice') || {}).textContent !== '--');
    ok('C.sparkLine', (document.querySelector('[data-live="line"]') || {}).getAttribute &&
       (document.querySelector('[data-live="line"]').getAttribute('points') || '').length > 10);
    ok('C.boardRendered', document.querySelectorAll('[data-board]').length === 20,
       document.querySelectorAll('[data-board]').length);
    ok('C.tickerRunning', !!U31._ticker);
    ok('C.liveActions', typeof U.actions.fx31Sort === 'function' &&
       typeof U.actions.fx31Focus === 'function' && typeof U.actions.fx31Gossip === 'function' &&
       typeof U.actions.fx31GossipTopic === 'function');
    ok('C.eventCard', !!document.querySelector('.fx31-event') &&
       document.querySelector('.fx31-event').textContent.indexOf('镇上') >= 0);
    ok('C.arcCard', !!document.querySelector('.fx31-arc'));
    ok('C.batchButtons', !!document.querySelector('[data-act="fx31SellWinners"]') &&
       !!document.querySelector('[data-act="fx31Clear"]'));
    const arcBtn = document.querySelector('[data-act="fx31Arc"]');
    const stepBefore = F.arcChapter().step;
    if (arcBtn) arcBtn.click();
    ok('C.arcClick', !!arcBtn && F.arcChapter().step === stepBefore + 1,
       [stepBefore, F.arcChapter().step]);
    ok('C.arcCardRefreshed', !!document.querySelector('.fx31-arc-answer') ||
       F.arcChapter().done === true);

    /* 和久留美八卦盘子：弹层 + 话题回应 */
    const gbtn = document.querySelector('[data-act="fx31Gossip"]');
    if (gbtn) gbtn.click();
    const gp = document.getElementById('pickerBody');
    ok('C.gossipPicker', !!gp && gp.querySelectorAll('[data-act="fx31GossipTopic"]').length === 3,
       gp && gp.textContent.slice(0, 80));
    const gt = document.querySelector('[data-act="fx31GossipTopic"]');
    if (gt) gt.click();
    const gp2 = document.getElementById('pickerBody');
    ok('C.gossipAnswer', !!gp2 && gp2.querySelector('.fx31-gos-answer') !== null &&
       !!gp2.querySelector('[data-act="fx31Gossip"]'));
    try { hideSheets(); } catch(e) {}

    /* ---- C5 深渊卡与手记弹层 ---- */
    w.scene = 'abyss';
    U.renderWorld(true);
    ok('C.abyssCard', !!document.querySelector('.fx31-abyss'));
    const jbtn = document.querySelector('[data-act="fx31Journal"]');
    if (jbtn) jbtn.click();
    const pb = document.getElementById('pickerBody');
    ok('C.journalPicker', !!pb && pb.textContent.indexOf('第 ') >= 0, pb && pb.textContent.slice(0, 80));
    try { hideSheets(); } catch(e) {}

    /* ---- C6 fx18Flee 真的能点 ---- */
    let fleeErr = '';
    try { U.actions.fx18Flee(); } catch(e) { fleeErr = String(e); }
    ok('C.fx18FleeNoThrow', fleeErr === '', fleeErr);

    /* ---- D 脏档兜底 ---- */
    w.fx31 = { day: 'bad', divDay: null, arc: [], after: 'x', journal: {}, lastEvent: 5 };
    const dr = F.ensure();
    ok('D.dirtyRepair', typeof dr.day === 'number' && typeof dr.divDay === 'number' &&
       !Array.isArray(dr.arc) && typeof dr.after === 'object' && Array.isArray(dr.journal) &&
       typeof dr.lastEvent === 'object');
    ok('D.arcRepair', typeof dr.arc.step === 'number' && dr.arc.step >= 0);
    try { migOk = !!World.migrateWorld({ coins:1, story:{ chapter:1 } }, { harvestBy:{} }); } catch(e){ migOk = false; }
    ok('D.migrate', migOk === true);

    dbg.events = (D.FX31_EVENTS || []).length;
    dbg.arc = (D.FX31_KURUMI_ARC || []).length;
  } catch (e) {
    pageErrs++;
    fail.push('FATAL :: ' + String(e && e.stack ? e.stack.slice(0, 700) : e));
  }
  return { pass:pass, fail:fail, dbg:dbg, pageErrs:pageErrs };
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
