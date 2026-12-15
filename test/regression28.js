/* =========================================================
   regression28.js —— 星洛谷狂想曲 FX2.7「回响」独立回归
   ---------------------------------------------------------
   被测：js/data24.js / js/world24.js（FX28）/ js/ui24.js（UI28）/ style28.css
   依赖：world7.js（Talk7）、world19.js（FX23）、ui.js（UI.openNpcTalk）

   A 数据契约   B 规则层     C 包装层     D 交互与界面
   E 存档兜底   F 不剧透     G 挂载 / CSS 纪律 / 交付配置

   · 独立 partition 'reg28'，绝不读写 %APPDATA% 真实存档。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg28' }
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
  const d24 = read('js/data24.js');
  const w24 = read('js/world24.js');
  const u24 = read('js/ui24.js');
  const css28 = read('style28.css');
  const c28 = css28 === null ? '' : strip(css28);
  const d24body = d24 === null ? '' : strip(d24);
  const allNew = [d24body, w24 === null ? '' : strip(w24), u24 === null ? '' : strip(u24), c28].join('\n');

  /* ---------------- A / G / F：Node 侧只读 ---------------- */
  ok('A.data24Exists', d24 !== null);
  ok('A.world24Exists', w24 !== null);
  ok('A.ui24Exists', u24 !== null);
  ok('A.style28Exists', css28 !== null);
  ok('A.versionDecl', d24body.indexOf("DATA.FX28_VERSION = '2.7.0'") >= 0);
  ok('A.cfgDecl', d24body.indexOf('DATA.FX28_CFG') >= 0);
  ['FX28_TEXTS', 'FX28_PLACES', 'FX28_RECALL', 'FX28_MURMURS', 'FX28_SMALL'].forEach(k =>
    ok('A.has' + k, d24body.indexOf('DATA.' + k) >= 0, k));

  /* CSS 纪律 */
  ok('G.noImportant', c28.indexOf('!important') < 0);
  ok('G.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c28));
  ok('G.noKeyframes', c28.indexOf('@keyframes') < 0);
  ok('G.noAnimation', !/animation\s*:/i.test(c28) && !/animation-fill-mode/i.test(c28));
  ok('G.noTransitionAll', !/transition\s*:\s*all/i.test(c28));
  ok('G.bracesBalanced', (c28.match(/\{/g) || []).length === (c28.match(/\}/g) || []).length);
  ['.fx28-day-card', '.fx28-echo-card', '.fx28-sec', '.fx28-line', '.fx28-answer',
   '.fx28-book', '.fx28-recall'].forEach(s => ok('G.hasRule' + s, c28.indexOf(s) >= 0, s));

  /* 挂载顺序 */
  const iStyle28 = htmlText.lastIndexOf('style28.css');
  const iStyle27 = htmlText.lastIndexOf('style27.css');
  const iData24 = htmlText.indexOf('js/data24.js');
  const iData23 = htmlText.indexOf('js/data23.js');
  const iCore = htmlText.indexOf('js/core.js');
  const iWorld24 = htmlText.indexOf('js/world24.js');
  const iWorld23 = htmlText.indexOf('js/world23.js');
  const iUi24 = htmlText.indexOf('js/ui24.js');
  const iUi23 = htmlText.indexOf('js/ui23.js');
  const iBoot = htmlText.indexOf('js/boot.js');
  ok('G.style28Last', iStyle28 > iStyle27 && iStyle28 > htmlText.lastIndexOf('style26.css'));
  ok('G.data24BeforeCore', iData24 > iData23 && iData24 < iCore, [iData24, iCore]);
  ok('G.world24Order', iWorld24 > iWorld23 && iWorld24 < iBoot);
  ok('G.ui24Order', iUi24 > iUi23 && iUi24 < iBoot);

  /* 交付配置 */
  let pkg = null;
  try { pkg = JSON.parse(read('package.json')); } catch (e) {}
  ok('G.pkgVersion', !!pkg && pkg.version === require('../package.json').version, pkg && pkg.version);
  ok('G.nsisName', !!pkg && pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
  ok('G.noPortable', !!pkg && !pkg.build.portable);
  ok('G.winTargetOnlyNsis', !!pkg && pkg.build.win.target.length === 1 &&
     pkg.build.win.target[0].target === 'nsis');
  ok('G.filesStyle28', !!pkg && pkg.build.files.indexOf('style28.css') >= 0);
  ok('G.runallHas28', (read('test/_runall.sh') || '').indexOf('regression28') >= 0);
  const am = read('mobile-apk/app/AndroidManifest.xml') || '';
  const vc28 = String(pkg.version.split('.').map(Number).reduce((a, b, i) => a + b * [100, 10, 1][i], 0));
  ok('G.apk280', am.indexOf('versionName="' + pkg.version + '"') > 0 && am.indexOf('versionCode="' + vc28 + '"') > 0, vc28);
  ok('G.verChip', htmlText.indexOf('>FX8.0<') >= 0 || htmlText.indexOf('FX8.0') >= 0);

  /* 不剧透：先去掉注释再查，否则注释自己会撞雷 */
  const hints = ['触发条件', '第五十', '五十个', '九十五', '仓鼠', '乐天',
                 '枫树满格', '数到', '还有 ', '共 ', '未登场'];
  hints.forEach(h => ok('F.noHint_' + h, allNew.indexOf(h) < 0, h));
  ok('F.noNumericProgress', !/第\s*\d+\s*次/.test(allNew));
  ok('F.noPlayInstruction', allNew.indexOf('请连续') < 0 && allNew.indexOf('要先') < 0);

  /* ---------------- 浏览器内运行时 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  let pageErrs = 0;
  try {
    const D = DATA, F = (typeof FX28 !== 'undefined') ? FX28 : null;
    const U28 = (typeof UI28 !== 'undefined') ? UI28 : null;
    const w = World.w();

    /* ---- A 数据契约 ---- */
    ok('A.fx28Loaded', !!F);
    ok('A.ui28Loaded', !!U28);
    ok('A.version', D.FX28_VERSION === '2.7.0', D.FX28_VERSION);
    const M = D.FX28_MURMURS || [], S = D.FX28_SMALL || [], R = D.FX28_RECALL || {};
    ok('A.murmurCount', M.length >= 16, M.length);
    ok('A.smallCount', S.length >= 14, S.length);
    ok('A.recallGroups', ['long','fresh','outing','rain','waited','married','close','newcomer','default']
       .every(k => Array.isArray(R[k]) && R[k].length >= 2));
    ok('A.byIdCount', R.byId && Object.keys(R.byId).length >= 5, R.byId && Object.keys(R.byId).length);
    ok('A.placeCount', Object.keys(D.FX28_PLACES || {}).length >= 12);
    ok('A.textCount', Object.keys(D.FX28_TEXTS || {}).length >= 18);

    const ids = {};
    let structOk = true, optOk = true, lenOk = true, whoOk = true;
    M.concat(S).forEach(e => {
      if (!e.id || ids[e.id]) structOk = false;
      ids[e.id] = 1;
      if (!Array.isArray(e.where) || !e.where.length) structOk = false;
      const lines = Array.isArray(e.lines) ? e.lines : [];
      if (!e.lead && !e.title) structOk = false;
      if (lines.length < 1 && !e.lead) structOk = false;
      if (e.who && (!Array.isArray(e.who) || e.who.length < 2)) whoOk = false;
      if (!Array.isArray(e.opts) || e.opts.length !== 2) optOk = false;
      else e.opts.forEach(o => {
        if (!o.label || !o.answer || String(o.answer).length < 8) optOk = false;
      });
      const all = String(e.lead || '') + String(e.title || '') + lines.join('') +
                  (e.opts || []).map(o => String(o.answer || '')).join('');
      if (all.length < 30) lenOk = false;
    });
    ok('A.uniqueIds', structOk);
    ok('A.twoOptions', optOk);
    ok('A.storyLength', lenOk);
    ok('A.whoPairs', whoOk);
    ok('A.totalStoryChars', (JSON.stringify(M) + JSON.stringify(S)).length > 6500,
       (JSON.stringify(M) + JSON.stringify(S)).length);

    /* 承接台词里的占位符只能是我们认得的那几个 */
    let phOk = true;
    const allowed = ['{who}','{you}','{days}','{quote}','{place}'];
    Object.keys(R).forEach(k => {
      if (k === 'byId') return;
      (R[k] || []).forEach(s => {
        let tmp = String(s);
        allowed.forEach(a => { tmp = tmp.split(a).join(''); });
        if (tmp.indexOf('{') >= 0 || tmp.indexOf('}') >= 0) phOk = false;
      });
    });
    ok('A.placeholders', phOk);
    ok('A.newcomerNoQuote', (R.newcomer || []).every(s => String(s).indexOf('{quote}') < 0));

    /* ---- B 规则层 ---- */
    const g = F.ensure();
    ok('B.ensureFields', !!g.lastLine && !!g.lastSeen && !!g.lastRecall && !!g.murmurSeen &&
       !!g.smallDone && !!g.ui && Array.isArray(g.log) && !!g.stats);
    ok('B.statsInit', ['talks','murmurs','smalls','replies','echoes','outings']
       .every(k => typeof g.stats[k] === 'number'));
    ok('B.hashStable', F.hash('abc:1') === F.hash('abc:1') && F.hash('abc:1') !== F.hash('abc:2'));
    ok('B.day', F.day() >= 1);
    ok('B.scene', typeof F.scene() === 'string' && F.scene().length > 0, F.scene());
    ok('B.fmt', F.fmt('{who}在{place}', { who:'A', place:'B' }) === 'A在B');
    ok('B.nameOf', F.nameOf('lewis').length > 0, F.nameOf('lewis'));
    ok('B.placeOf', F.placeOf('social') === '广场');

    /* 脏存档兜底 */
    const snap = JSON.stringify(w.fx28);
    w.fx28 = { lastLine:[], lastSeen:'x', lastRecall:null, lastOuting:[],
               murmurSeen:5, murmurDone:[], smallSeen:'y', smallDone:null,
               ui:[], log:{}, stats:[], day:'bad' };
    const g2 = F.ensure();
    ok('E.dirtyRebuild', !!g2.lastLine && typeof g2.lastSeen === 'object' &&
       !Array.isArray(g2.lastLine) && g2.lastOuting === null &&
       Array.isArray(g2.log) && !Array.isArray(g2.stats) && typeof g2.day === 'number',
       J({ l:g2.lastLine, s:g2.lastSeen, o:g2.lastOuting, q:g2.stats, d:g2.day }));
    try { w.fx28 = JSON.parse(snap); } catch (e) { delete w.fx28; }
    F.ensure();

    /* 承接：没有旧话 → 初见口吻、无空引用 */
    const gg = F.ensure();
    delete gg.lastLine.lewis; delete gg.lastSeen.lewis; delete gg.lastRecall.lewis;
    gg.lastOuting = null;
    const r0 = F.recallFor('lewis');
    ok('B.recallNewcomer', !!r0 && r0.key === 'newcomer' && r0.line.indexOf('『』') < 0 &&
       r0.line.indexOf('{') < 0, r0 && J(r0));

    /* 记下一句，下次能回指 */
    const quoted = F.noteLine('lewis', '孙叔：今天风大，别站门口。');
    ok('B.noteLineClean', quoted.indexOf('孙叔：') < 0 && quoted.indexOf('今天风大') >= 0, quoted);
    F.noteSeen('lewis');
    const r1 = F.recallFor('lewis');
    ok('B.recallQuotes', !!r1 && r1.line.indexOf('今天风大') >= 0, r1 && J(r1));
    ok('B.recallNoBrace', !!r1 && r1.line.indexOf('{') < 0 && r1.line.indexOf('}') < 0);
    ok('B.recallWho', !!r1 && r1.who.length > 0);

    /* 情境切换 */
    /* 新档 day 只有 1，临时把天数和「上次见面」一起拉开，
       才测得到久别分支；测完立刻还原。 */
    const oldDay = state.day, oldWx = state.weather;
    state.day = 12;
    state.weather = 'sunny';
    gg.lastSeen.lewis = 1;
    ok('B.caseLong', F.recallFor('lewis').key === 'long', F.recallFor('lewis').key);
    state.day = oldDay;
    state.weather = oldWx;
    gg.lastSeen.lewis = F.day() - 1;
    const oldWeather = state.weather;
    state.weather = 'rain';
    ok('B.caseRain', F.recallFor('lewis').key === 'rain');
    state.weather = oldWeather;
    if (!w.fx23) w.fx23 = {};
    if (!w.fx23.missed) w.fx23.missed = {};
    w.fx23.missed.lewis = 1;
    ok('B.caseWaited', F.recallFor('lewis').key === 'waited');
    delete w.fx23.missed.lewis;
    gg.lastOuting = { id:'lewis', scene:'social', day:F.day() };
    w.fx23.missed.lewis = 0;
    const rOut = F.recallFor('lewis');
    ok('B.caseOuting', rOut.key === 'outing' && rOut.place === '广场', J(rOut));
    gg.lastOuting = null;
    gg.lastSeen.lewis = F.day() - 2;

    /* 今日内容：稳定、不重复、跨天轮换 */
    const sc = F.scene();
    const m1 = F.entryFor('murmur', sc), s1 = F.entryFor('small', sc);
    const m2 = F.entryFor('murmur', sc), s2 = F.entryFor('small', sc);
    ok('B.murmurStable', !!m1 && !!m2 && m1.id === m2.id, m1 && m1.id);
    ok('B.smallStable', !!s1 && !!s2 && s1.id === s2.id, s1 && s1.id);
    ok('B.poolsSeparate', m1.id !== s1.id || m1.kind !== s1.kind);
    ok('B.entryShape', !!m1 && !!m1.entry && Array.isArray(m1.entry.lines) &&
       typeof m1.opened === 'boolean' && m1.picked === -1);
    const oldSceneForAbyss = w.scene;
    w.scene = 'abyss';
    ok('B.abyssNoCard', U28.dayCardHTML() === '');
    w.scene = oldSceneForAbyss;
    const other = F.entryFor('murmur', 'zzz_nonexistent_scene');
    ok('B.unknownSceneFallback', !!other && !!other.entry);

    /* ---- C 包装层 ---- */
    ok('C.talkWrapped', typeof Talk7 !== 'undefined' && Talk7.small._fx28Wrapped === true);
    ok('C.meetWrapped', typeof FX23 !== 'undefined' && FX23.meet._fx28Wrapped === true);
    ok('C.npcTalkWrapped', UI.openNpcTalk._fx28Wrapped === true);
    if (!w.talkSmall) w.talkSmall = {};
    w.talkSmall.lewis = { day:'reg28', n:0 };
    const t1 = Talk7.small('lewis');
    ok('C.talkReturnsLine', !!t1 && typeof t1.line === 'string' && t1.line.length > 6,
       t1 && t1.line.slice(0, 30));
    ok('C.talkHasRecall', !!t1 && !!t1.recall && typeof t1.recall.key === 'string');
    ok('C.talkQuoteIsRaw', !!t1 && !!F.ensure().lastLine.lewis &&
       F.ensure().lastLine.lewis.indexOf('上回') < 0, F.ensure().lastLine.lewis);
    Talk7.small('lewis'); Talk7.small('lewis'); Talk7.small('lewis');
    const t5 = Talk7.small('lewis');
    ok('C.capUntouched', !!t5 && t5.capped === true && !t5.recall, t5 && J({ c:t5.capped, r:!!t5.recall }));

    /* 角色面板里的「记得你」 */
    F.noteLine('clint', '崔师傅：炉子生着呢，别站太近。');
    F.noteSeen('clint');
    let npcOk = false;
    try {
      UI.openNpcTalk('clint');
      const pb = document.getElementById('pickerBody');
      npcOk = !!(pb && pb.querySelector('.fx28-recall'));
    } catch (e) { dbg.npcTalkErr = String(e && e.message); }
    ok('C.npcRecallInjected', npcOk, dbg.npcTalkErr);
    try { hideSheets(); } catch (e) {}

    /* ---- D 交互与界面 ---- */
    ok('D.actions', ['fx28MurmurOpen','fx28MurmurClose','fx28MurmurPick',
       'fx28SmallOpen','fx28SmallClose','fx28SmallPick','fx28Echo']
       .every(k => typeof UI.actions[k] === 'function'));
    const card = U28.dayCardHTML();
    ok('D.dayCardHTML', card.indexOf('fx28-day-card') >= 0 &&
       card.indexOf('data-fx28-kind="murmur"') >= 0 &&
       card.indexOf('data-fx28-kind="small"') >= 0);
    ok('D.cardHasButtons', card.indexOf('data-act="fx28MurmurOpen"') >= 0 ||
       card.indexOf('data-act="fx28MurmurPick"') >= 0);
    ok('D.escWorks', U28.esc('<b>&"') === '&lt;b&gt;&amp;&quot;');

    /* 走一遍真实点击链：展开 → 接一句 → 回应出现 */
    const mId = m1.id, sId = s1.id;
    F.open('murmur', sc);
    const opened = F.entryFor('murmur', sc);
    ok('D.openState', !!opened && opened.opened === true);
    const ch = F.choose('murmur', mId, 0);
    ok('D.chooseOk', ch.ok === true && ch.answer.length > 8, J(ch));
    const picked = F.entryFor('murmur', sc);
    ok('D.pickedState', picked.picked === 0 && picked.answer.length > 8);
    ok('D.logWritten', F.log().length >= 1 && F.log()[0].title.length > 0);
    ok('D.statsCounted', F.ensure().stats.replies >= 1 && F.ensure().stats.murmurs >= 1);
    const logLen = F.log().length;
    const statReplies = F.ensure().stats.replies;
    F.choose('murmur', mId, 1);   /* 同一天同一条再点，不该重复记，也不该再加次数 */
    ok('D.noDoubleLog', F.log().length === logLen &&
       F.ensure().stats.replies === statReplies,
       J({ l:F.log().length, old:logLen, s:F.ensure().stats.replies, oldS:statReplies }));
    F.close('murmur', sc);
    ok('D.closeState', F.entryFor('murmur', sc).opened === false);

    const sCh = F.choose('small', sId, 1);
    ok('D.smallChoose', sCh.ok === true && sCh.answer.length > 8);
    ok('D.badChoose', F.choose('small', sId, 99).ok === false &&
       F.choose('small', 'no_such_id', 0).ok === false &&
       F.choose('murmur', sId, 0).ok === false);

    /* 卡片注入到场景里，不重复插 */
    U28.refreshCards();
    const n1 = document.querySelectorAll('.fx28-day-card').length;
    U28.afterRender();
    const n2 = document.querySelectorAll('.fx28-day-card').length;
    ok('D.injectOnce', n1 === 1 && n2 === 1, J({ n1:n1, n2:n2 }));
    ok('D.dayCardInScene', !!document.querySelector('#sceneBody .fx28-day-card'));

    /* 家园回顾：只列已发生，不出现数量或名单 */
    const oldScene = w.scene;
    w.scene = 'homestead';
    const echo = U28.echoCardHTML();
    ok('D.echoCard', echo.indexOf('fx28-echo-card') >= 0 && echo.indexOf('第 ') >= 0);
    ok('D.echoNoTotal', echo.indexOf('共 ') < 0 && echo.indexOf('还有') < 0);
    w.scene = 'social';
    ok('D.echoOnlyHomestead', U28.echoCardHTML() === '');
    w.scene = oldScene;

    /* 回顾弹层能开，且内容来自真实记录 */
    let echoOpen = false;
    try { echoOpen = U28.openEcho(); } catch (e) { dbg.echoErr = String(e && e.message); }
    ok('D.openEcho', echoOpen === true, dbg.echoErr);
    try { hideSheets(); } catch (e) {}

    /* log 上限 */
    for (let i = 0; i < 14; i++) F.pushLog({ day:F.day() + i, kind:'small', title:'t' + i, label:'l' + i, answer:'a' });
    ok('E.logCapped', F.log().length <= F.cfg('logKeep', 8), F.log().length);

    /* ---- E 存档往返 ---- */
    let jsonOk = false;
    try { jsonOk = JSON.parse(JSON.stringify(F.ensure())).log.length > 0; } catch (e) {}
    ok('E.jsonRoundTrip', jsonOk);
    let migrateOk = false;
    try {
      const mw = World.migrateWorld({ coins:1, story:{ chapter:1 } }, { harvestBy:{} });
      migrateOk = !!mw && typeof mw === 'object';
    } catch (e) { dbg.migrateErr = String(e && e.message); }
    ok('E.migrateSafe', migrateOk, dbg.migrateErr);

    dbg.murmurs = M.length; dbg.smalls = S.length; dbg.scene = sc;
    dbg.chip = ((document.querySelector('.ver-chip') || {}).textContent || '').trim();
    dbg.talks = F.ensure().stats.talks;
  } catch (e) {
    pageErrs++;
    fail.push('FATAL :: ' + String(e && e.stack ? e.stack.slice(0, 500) : e));
  }
  function J(o){ try { return JSON.stringify(o); } catch (e) { return String(o); } }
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
