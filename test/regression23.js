/* =========================================================
   regression23.js —— 星洛谷狂想曲 FX2.2 「门口那张纸条」独立回归
   ---------------------------------------------------------
   被测系统：写纸条 → 次日门口赴约 → 一起出门
   被测层：js/data19.js（数据）/ js/world19.js（规则 FX23）/ js/ui19.js（界面 UI23）
   被依赖：js/world12.js（FX15.addBond / pushStory）、js/world17.js（FX21.visible /
           pushStory / visibleHomes / eggExcluded）、js/world7.js（Diva / Happiness）

   A 数据契约        B 纸条与门口      C 赴约
   D 心数门槛        E 失约与丢弃      F 准入边界
   G 界面            H 不破坏基线      I CSS / 挂载纪律（Node 侧只读）

   设计约束：
   · 全部断言经 S()/CALL() 安全求值，缺失对象记 FAIL 而不是抛异常。
   · 独立 partition 'reg23'，绝不读写 %APPDATA% 真实存档（开跑前清一次
     localStorage，跑完再清一次，避免多次运行互相污染）。
   · 每组自己把状态造好（重建 w.fx23 + FX23.ensure()）、测完还原，
     不依赖上一组的残留。
   · 输出：末行 TOTAL=n PASS=n FAIL=n，另有 CONSOLE_ERRORS=n PAGE_ERRORS=n。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg23' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    /* 立绘 / 字体未全量生成时的 404 是设计内降级，不计入控制台错误 */
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });

  /* 独立 partition 内先清一次，删掉上一次运行留下的存档 */
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}

  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const pass = [], fail = [], concerns = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* =========================================================
     Node 侧只读：文件挂载 / CSS 纪律（I 组）
     ========================================================= */
  let htmlText = '';
  try { htmlText = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); } catch (e) {}
  const readCss = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const stripComments = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const css23 = readCss('style23.css');
  const c23 = css23 === null ? '' : stripComments(css23);

  ok('I.style23Exists', css23 !== null, 'style23.css 缺失');
  ok('I.noImportant', css23 !== null && c23.indexOf('!important') < 0, '出现了 !important');
  ok('I.noKeyframes', css23 !== null && c23.indexOf('@keyframes') < 0, 'found @keyframes');
  ok('I.noOpacityDecl', css23 !== null && !/(^|[;{])\s*opacity\s*:/im.test(c23), 'found opacity:');
  ok('I.noAnimationDecl', css23 !== null && !/(^|[;{])\s*(?:animation|animation-name|animation-fill-mode)\s*:/im.test(c23),
     'found animation declaration');
  ok('I.bracesBalanced', css23 !== null &&
     (c23.match(/\{/g) || []).length === (c23.match(/\}/g) || []).length,
     '{=' + (c23.match(/\{/g) || []).length + ' }=' + (c23.match(/\}/g) || []).length);
  const needSel = ['.card.fx23-door', '.fx23-acts', '.fx23-note-btn', '.fx23-tpl'];
  ok('I.hasDoorRules', css23 !== null && needSel.every(s => c23.indexOf(s) >= 0),
     'missing=' + needSel.filter(s => c23.indexOf(s) < 0).join(','));

  /* 样式表覆盖顺序：style23.css 必须排在 style22.css 之后
     （FX2.3 起最后一张变成 style24.css，所以这里只校验相对顺序，不再要求「最后一张」） */
  const sheets = [];
  htmlText.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g, (m, h) => { sheets.push(h); return m; });
  ok('I.styleAfter22', sheets.indexOf('style23.css') >= 0 &&
     sheets.indexOf('style23.css') > sheets.indexOf('style22.css'),
     'idx23=' + sheets.indexOf('style23.css') + ' idx22=' + sheets.indexOf('style22.css'));

  /* 脚本顺序：data19 在 core 之前；world19/ui19 在 boot 之前 */
  const at = (f) => htmlText.indexOf(f);
  ok('I.data19BeforeCore', at('js/data19.js') >= 0 && at('js/data19.js') < at('js/core.js'),
     'data19=' + at('js/data19.js') + ' core=' + at('js/core.js'));
  ok('I.world19BeforeBoot', at('js/world19.js') >= 0 && at('js/world19.js') < at('js/boot.js') &&
     at('js/world19.js') > at('js/data19.js'),
     'world19=' + at('js/world19.js') + ' data19=' + at('js/data19.js') + ' boot=' + at('js/boot.js'));
  ok('I.ui19BeforeBoot', at('js/ui19.js') >= 0 && at('js/ui19.js') < at('js/boot.js') &&
     at('js/ui19.js') > at('js/world19.js'),
     'ui19=' + at('js/ui19.js') + ' boot=' + at('js/boot.js'));
  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('I.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style23.css') >= 0),
     'style23.css 未进 build.files');

  /* =========================================================
     页面内断言（A~H）
     ========================================================= */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], concerns:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const concern = (n, d) => out.concerns.push(n + (d !== undefined ? ' :: ' + d : ''));
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return null; } };
    const CALL = (fn) => { try { return { ok:true, v:fn() }; } catch(e){ return { ok:false, err:(e && e.message) ? e.message : String(e) }; } };
    const J = (v) => { try { return JSON.stringify(v); } catch(e){ return null; } };
    const N = (v, d) => { const x = Number(v); return isFinite(x) ? x : (d === undefined ? 0 : d); };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    const D = S(() => DATA) || {};
    const F = S(() => FX23);

    /* ---------- 开场快照，收尾还原 ---------- */
    const snap = {
      day:      S(() => state.day),
      coins:    S(() => state.coins),
      stamina:  S(() => state.stamina),
      happy:    S(() => Happiness.get()),
      scene:    S(() => World.w().scene),
      scenes:   S(() => (World.w().unlockedScenes || []).slice()),
      fx23:     S(() => JSON.parse(JSON.stringify(World.w().fx23 || null))),
      bonds:    S(() => JSON.parse(JSON.stringify(FX15.ensure().bonds))),
      unlocked: S(() => JSON.parse(JSON.stringify(FX14.ensure().unlocked))),
      divas:    S(() => { const o = {}; DATA.DIVAS.forEach(d => { o[d.id] = Diva.rec(d.id).hearts; }); return o; })
    };

    /* ---------- 造状态：只重建 w.fx23，别整块覆盖别的系统 ---------- */
    const setDay = (d) => { try { state.day = d; } catch(e){} };
    const resetFx = (o) => {
      o = o || {};
      const w = World.w();
      w.fx23 = { note:null, promise:null, seen:{}, missed:{},
                 stats:{ notes:0, promises:0, outings:0, missed:0 } };
      FX23.ensure();
      FX23._rolledDay = -1;
      FX23._rolling = false;
      Object.keys(FX23._profile).forEach(k => { FX23._profile[k] = 0; });
      /* 队列与队列展示端一起清，避免上一组排的故事抢走 picker */
      try { FX21.storyQueue.length = 0; FX21._storyShowing = false; FX21._storyCurrent = null; } catch(e){}
      try { FX15.storyQueue.length = 0; FX15._storyShowing = false; FX15._storyCurrent = null; } catch(e){}
      try { hideSheets(); } catch(e){}
      if (o.day !== undefined) setDay(o.day);
      if (o.id){
        try { delete FX15.ensure().bonds[o.id]; } catch(e){}
        if (o.hearts !== undefined){
          try { if (FX15.kindOf(o.id, o.kind) === 'diva') Diva.rec(o.id).hearts = N(o.hearts, 0); } catch(e){}
          try { if (FX15.kindOf(o.id, o.kind) === 'egg') FX14.ensure().aff[o.id] = 0; } catch(e){}
          try {
            const b = FX15.bond(o.id, o.kind);
            b.hearts = N(o.hearts, 0); b.pts = 0; b.interactions = 0;
            b.days = []; b.lastDay = ''; b.todayCount = 0; b.pendingStory = null;
          } catch(e){}
        }
      }
      return FX23.ensure();
    };
    const seenOf = () => S(() => JSON.parse(JSON.stringify(FX23.ensure().seen))) || {};
    const restoreSeen = (s) => { const f = FX23.ensure(); Object.keys(s || {}).forEach(k => { f.seen[k] = 1; }); };
    const storyKeys = () => { try { return (FX21.storyQueue || []).map(x => String(x.key)); } catch(e){ return []; } };

    /* 一次性解锁全部歌姬与彩蛋（供 B/C/D/G 使用；F 组必须在这之前跑） */
    const unlockAll = () => {
      try { DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = 3; }); } catch(e){}
      try { ['caibao','juzi','yiluo','fengge','ju'].forEach(id => FX14.unlock(id)); } catch(e){}
      try { state.world.happiness = 100; } catch(e){}
      try { state.day = 999; } catch(e){}
    };

    /* 前置守卫：world19.js 没挂上时立刻收工，别让后续断言抛异常把整套吞掉 */
    if (!F || typeof F.meet !== 'function' || typeof F.note !== 'function'){
      ok('A.fx23Missing', false, 'FX23 未加载或接口不全（js/world19.js 没挂上）');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs;
      return out;
    }

    /* ================= H. 基线不破坏（先跑：只读，不改状态） ================= */
    ok('H.scenes25', S(() => DATA.SCENES.length) === 25, S(() => DATA.SCENES.length));
    ok('H.maps7', S(() => DATA.MAPS.length) === 9 && !!S(() => DATA.mapById('abyss')),
       'maps=' + S(() => DATA.MAPS.length));
    const itemLen = S(() => (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : -1));
    ok('H.itemList383', itemLen === 383, 'len=' + itemLen);
    ok('H.items383', S(() => Object.keys(DATA.ITEMS).length) === 383, S(() => Object.keys(DATA.ITEMS).length));
    ok('H.collectTotal294', S(() => DATA.collectTotal) === 294, S(() => DATA.collectTotal));
    ok('H.relics29', S(() => DATA.ABYSS_RELICS.length) === 29, S(() => DATA.ABYSS_RELICS.length));
    ok('H.events50', S(() => DATA.ABYSS_EVENTS.length) === 50, S(() => DATA.ABYSS_EVENTS.length));
    ok('H.divas8', S(() => DATA.DIVAS.length) === 8, S(() => DATA.DIVAS.length));
    ok('H.abyssFloors12', S(() => DATA.ABYSS && DATA.ABYSS.floors) === 12, S(() => DATA.ABYSS && DATA.ABYSS.floors));
    ok('H.homesteadScene', (S(() => DATA.SCENES) || []).some(s => s.id === 'homestead'), 'SCENES 里没有 homestead');
    out.dbg.counts = { scenes: S(() => DATA.SCENES.length), maps: S(() => DATA.MAPS.length),
                       items: itemLen, itemKeys: S(() => Object.keys(DATA.ITEMS).length),
                       collect: S(() => DATA.collectTotal), relics: S(() => DATA.ABYSS_RELICS.length),
                       events: S(() => DATA.ABYSS_EVENTS.length), divas: S(() => DATA.DIVAS.length) };

    /* ================= A. 数据契约 ================= */
    ok('A.fx23Exists', typeof FX23 === 'object' && FX23 !== null && typeof FX23.meet === 'function');
    const LS = S(() => DATA.FX23_LETTERS) || [];
    ok('A.letters4', LS.length === 4, 'count=' + LS.length);
    const dated = LS.filter(x => x.date === true).length;
    ok('A.lettersDateFlags', dated === 3 && LS.filter(x => x.date === false).length === 1,
       J(LS.map(x => x.id + ':' + x.date)));
    ok('A.lettersFields', LS.length === 4 && LS.every(x =>
       typeof x.id === 'string' && x.id && typeof x.label === 'string' && x.label &&
       typeof x.text === 'string' && x.text.length >= 8), '字段缺失');
    const OM = S(() => DATA.FX23_OUTINGS) || {};
    const okeys = Object.keys(OM);
    const DIVA_IDS = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke'];
    const EGG_IDS = ['caibao','caibao_god','juzi','yiluo','fengge','ju'];
    const VILLAGE_IDS = ['lewis','clint','gus','gunther','mina','zhou','robin','qiyan','atang','laoji'];
    ok('A.outingsDiva8', DIVA_IDS.every(id => Array.isArray(OM[id]) && OM[id].length > 0),
       'missing=' + DIVA_IDS.filter(id => !Array.isArray(OM[id]) || !OM[id].length).join(','));
    ok('A.outingsEgg6', EGG_IDS.every(id => Array.isArray(OM[id]) && OM[id].length > 0),
       'missing=' + EGG_IDS.filter(id => !Array.isArray(OM[id]) || !OM[id].length).join(','));
    ok('A.outingsVillagers10', VILLAGE_IDS.every(id => Array.isArray(OM[id]) && OM[id].length > 0),
       'missing=' + VILLAGE_IDS.filter(id => !Array.isArray(OM[id]) || !OM[id].length).join(','));
    ok('A.outingsDefault', Array.isArray(OM.default) && OM.default.length > 0, 'default 段缺失');
    const shortDiva = DIVA_IDS.filter(id => (OM[id] || []).length < 3);
    ok('A.divaSegmentCount', shortDiva.length === 0 && (OM.tianyi || []).length === 6,
       'short=' + shortDiva.join(',') + ' tianyi=' + (OM.tianyi || []).length);
    const segs = [];
    okeys.forEach(k => (OM[k] || []).forEach(s => segs.push({ k:k, s:s })));
    const badLines = segs.filter(x => !Array.isArray(x.s.lines) || x.s.lines.length < 3 || x.s.lines.length > 4);
    ok('A.lines3to4', segs.length > 0 && badLines.length === 0,
       'bad=' + badLines.slice(0, 3).map(x => x.k + '/' + x.s.id + ':' + ((x.s.lines || []).length)).join(' '));
    const REWARD_OK = ['happy','coins','stamina'];
    const badReward = segs.filter(x => {
      const rw = x.s.reward;
      if (!rw || typeof rw !== 'object') return true;
      const ks = Object.keys(rw);
      return ks.length === 0 || ks.some(k => REWARD_OK.indexOf(k) < 0) ||
             ks.some(k => !isFinite(Number(rw[k])) || Number(rw[k]) < 0);
    });
    ok('A.rewardKeys', badReward.length === 0,
       'bad=' + badReward.slice(0, 3).map(x => x.k + '/' + x.s.id + ':' + J(x.s.reward)).join(' '));
    const badMin = segs.filter(x => !isFinite(Number(x.s.min)) || Number(x.s.min) < 0);
    ok('A.minNonNeg', badMin.length === 0, 'bad=' + badMin.slice(0, 3).map(x => x.k + '/' + x.s.id + ':' + x.s.min).join(' '));
    const MISSED = S(() => DATA.FX23_MISSED) || {};
    const missShort = okeys.filter(k => !Array.isArray(MISSED[k]) || MISSED[k].length < 1);
    ok('A.missedCoverage', missShort.length === 0, 'missing=' + missShort.join(','));
    const TXT = S(() => DATA.FX23_TEXTS) || {};
    const needText = ['door_title','door_empty','door_waiting','door_met','note_btn','note_title',
                      'note_sent','note_full','meet_btn','skip_btn','missed_line'];
    const txtMissing = needText.filter(k => typeof TXT[k] !== 'string' || !TXT[k]);
    ok('A.textsKeys', txtMissing.length === 0, 'missing=' + txtMissing.join(','));
    const CFG = S(() => DATA.FX23_CFG) || {};
    ok('A.cfg', N(CFG.dailyPromise) === 1 && N(CFG.noteKeepDays) === 2,
       J({ dailyPromise: CFG.dailyPromise, noteKeepDays: CFG.noteKeepDays }));

    /* ================= F. 准入边界（必须在 unlockAll 之前） ================= */
    resetFx({ day:1 });
    try { DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = 0; }); } catch(e){}
    try { FX14.ensure().unlocked = {}; FX14.ensure().aff = {}; } catch(e){}
    try { state.world.happiness = 50; } catch(e){}
    ok('F.daySet', S(() => state.day) === 1, S(() => state.day));
    const cm = S(() => FX23.canNote('moke','diva')) || {};
    ok('F.lockedDivaCanNoteFalse', cm.ok === false, J(cm));
    ok('F.lockedDivaMsg', typeof cm.msg === 'string' && cm.msg.length > 0, J(cm.msg));
    const nLocked = S(() => FX23.note('moke','diva','plain')) || {};
    ok('F.lockedDivaNoteRejected', nLocked.ok === false && S(() => FX23.ensure().note) === null, J(nLocked));
    ok('F.lockedEggCanNoteFalse', (S(() => FX23.canNote('yiluo','egg')) || {}).ok === false,
       J(S(() => FX23.canNote('yiluo','egg'))));
    const ppl0 = S(() => FX23.people()) || [];
    ok('F.caibaoGodNotInPeople', !ppl0.some(p => p.id === 'caibao_god'),
       'people=' + ppl0.map(p => p.id).join(','));
    try { FX14.unlock('caibao'); } catch(e){}
    const ppl1 = S(() => FX23.people()) || [];
    const kinds = {};
    ppl1.forEach(p => { kinds[p.kind] = 1; });
    ok('F.peopleKinds', !!kinds.npc && !!kinds.diva && !!kinds.egg, J(kinds));
    ok('F.eggInPeopleAfterUnlock', ppl1.some(p => p.id === 'caibao' && p.kind === 'egg'),
       'caibao=' + J(ppl1.filter(p => p.id === 'caibao')));
    const ids1 = ppl1.map(p => p.id);
    ok('F.peopleNoDup', ids1.length === Object.keys(ids1.reduce((a, x) => { a[x] = 1; return a; }, {})).length,
       'count=' + ids1.length);
    ok('F.peopleVillagers10', ppl1.filter(p => p.kind === 'npc').length >= 10,
       'npc=' + ppl1.filter(p => p.kind === 'npc').length);
    ok('F.kindOf3', S(() => FX23.kindOf('tianyi')) === 'diva' &&
       S(() => FX23.kindOf('caibao')) === 'egg' && S(() => FX23.kindOf('lewis')) === 'npc',
       J([S(() => FX23.kindOf('tianyi')), S(() => FX23.kindOf('caibao')), S(() => FX23.kindOf('lewis'))]));

    /* 从这里开始：全部歌姬 / 彩蛋解锁 */
    unlockAll();

    /* ================= B. 纸条与门口 ================= */
    resetFx({ day:10, id:'lewis', kind:'npc' });
    const n1 = S(() => FX23.note('lewis','npc','plain')) || {};
    ok('B.noteOk', n1.ok === true && !!n1.note, J(n1.ok));
    const fb = FX23.ensure();
    ok('B.noteStored', !!fb.note && fb.note.id === 'lewis' && fb.note.kind === 'npc' &&
       fb.note.date === true && fb.note.tplId === 'plain' && fb.note.day === 10, J(fb.note));
    ok('B.statsNotes1', fb.stats.notes === 1, 'notes=' + fb.stats.notes);
    const rb1 = S(() => FX23.rollDoors()) || {};
    ok('B.sameDayNoPromise', N(rb1.moved) === 0 && FX23.ensure().promise === null,
       J({ moved: rb1.moved, promise: FX23.ensure().promise }));
    setDay(11);
    const rb2 = S(() => FX23.rollDoors()) || {};
    ok('B.crossDayPromise', N(rb2.moved) === 1 && !!FX23.ensure().promise &&
       FX23.ensure().promise.id === 'lewis' && FX23.ensure().promise.day === 11,
       J({ moved: rb2.moved, promise: FX23.ensure().promise }));
    ok('B.noteClearedAfterPromise', FX23.ensure().note === null);
    const rb3 = S(() => FX23.rollDoors()) || {};
    ok('B.rollIdempotent', N(rb3.moved) === 0 && N(rb3.missed) === 0 && !!FX23.ensure().promise,
       J(rb3));
    const n2 = S(() => FX23.note('clint','npc','plain')) || {};
    ok('B.secondDateRejected', n2.ok === false, J(n2));
    ok('B.promiseUntouched', !!FX23.ensure().promise && FX23.ensure().promise.id === 'lewis' &&
       FX23.ensure().stats.notes === 1,
       J({ p: FX23.ensure().promise, notes: FX23.ensure().stats.notes }));
    /* date:false → 只回话，不生成 promise */
    resetFx({ day:20, id:'lewis', kind:'npc' });
    S(() => FX23.note('lewis','npc','quiet'));
    setDay(21);
    const rb4 = S(() => FX23.rollDoors()) || {};
    ok('B.nonDateReplied', N(rb4.replied) === 1 && N(rb4.moved) === 0, J(rb4));
    ok('B.nonDateNoPromise', FX23.ensure().promise === null && FX23.ensure().note === null,
       J({ p: FX23.ensure().promise, n: FX23.ensure().note }));
    ok('B.replyStoryKey', storyKeys().some(k => k.indexOf('fx23:reply:') === 0), J(storyKeys()));
    ok('B.nonDateNoMissed', FX23.ensure().stats.missed === 0 && Object.keys(FX23.ensure().missed).length === 0,
       J(FX23.ensure().missed));

    /* ================= C. 赴约 ================= */
    resetFx({ day:30, id:'tianyi', kind:'diva', hearts:0 });
    /* 预置第一段已看过 → 让第一次赴约落在带 coins 的段上，奖励好核对 */
    FX23.ensure().seen['tianyi:tianyi_o1'] = 1;
    S(() => state.coins = 1000);
    S(() => state.stamina = 0);
    S(() => state.world.happiness = 50);
    S(() => FX23.note('tianyi','diva','plain'));
    setDay(31);
    S(() => FX23.rollDoors());
    const coins0 = S(() => state.coins);
    const m1 = S(() => FX23.meet()) || {};
    ok('C.meetOk', m1.ok === true, J(m1.ok));
    ok('C.promiseCleared', FX23.ensure().promise === null);
    ok('C.seenRecorded', typeof m1.sceneId === 'string' && FX23.ensure().seen[m1.sceneId] === 1,
       J({ sceneId: m1.sceneId, seen: FX23.ensure().seen }));
    ok('C.statsOutings1', FX23.ensure().stats.outings === 1, 'outings=' + FX23.ensure().stats.outings);
    const bond = S(() => FX15.bond('tianyi','diva'));
    ok('C.bondInteractions1', !!bond && bond.interactions === 1, J(bond && bond.interactions));
    ok('C.bondPtsGain', !!bond && bond.pts > 0, J({ pts: bond && bond.pts, hearts: bond && bond.hearts }));
    ok('C.sceneIdFormat', typeof m1.sceneId === 'string' &&
       m1.sceneId === ('tianyi:' + String(((m1.scene || {}).id) || '')), J(m1.sceneId));
    const expCoins = N((m1.scene && m1.scene.reward || {}).coins, 0);
    ok('C.rewardCoinsPositive', expCoins > 0, 'coins=' + expCoins);
    ok('C.coinsDelta', S(() => state.coins) - coins0 === expCoins,
       J({ before: coins0, after: S(() => state.coins), exp: expCoins }));
    const keys1 = storyKeys();
    ok('C.storyKeyPrefix', keys1.some(k => k.indexOf('fx23:') === 0), J(keys1));
    ok('C.noLetterPrefix', !keys1.some(k => k.indexOf('letter:') === 0), J(keys1));
    ok('C.meetNoPromiseFails', (S(() => FX23.meet()) || {}).ok === false,
       J(S(() => FX23.meet())));
    /* 幸福奖励：彩蛋菜包第一段 happy 8 */
    resetFx({ day:40, id:'caibao', kind:'egg', hearts:0 });
    S(() => state.world.happiness = 50);
    S(() => FX23.note('caibao','egg','plain'));
    setDay(41);
    S(() => FX23.rollDoors());
    const hb = S(() => Happiness.get());
    const m2 = S(() => FX23.meet()) || {};
    const expHappy = N((m2.scene && m2.scene.reward || {}).happy, 0);
    ok('C.happyReward', expHappy > 0 && S(() => Happiness.get()) - hb === expHappy,
       J({ before: hb, after: S(() => Happiness.get()), exp: expHappy, scene: m2.sceneId }));


    /* ================= D. 心数门槛（重点） ================= */
    /* 每轮都把心数压回 0，只保留已看过的 seen：这样「门槛」是否生效才可判定 */
    const rounds = [];
    let seenAcc = {};
    for (let i = 0; i < 3; i++){
      resetFx({ day:50 + i * 2, id:'tianyi', kind:'diva', hearts:0 });
      restoreSeen(seenAcc);
      S(() => FX23.note('tianyi','diva','plain'));
      setDay(51 + i * 2);
      S(() => FX23.rollDoors());
      const rr = S(() => FX23.meet()) || {};
      rounds.push({ ok: rr.ok === true, id: String(rr.sceneId || ''),
                    min: N((rr.scene || {}).min, -1), title: String(((rr.scene || {}).title) || ''),
                    hearts: N((S(() => FX15.bond('tianyi','diva')) || {}).hearts, -1) });
      seenAcc = seenOf();
    }
    out.dbg.rounds0 = rounds;
    ok('D.r1Min0', rounds[0].ok && rounds[0].min === 0, J(rounds[0]));
    ok('D.r2Min0', rounds[1].ok && rounds[1].min === 0, J(rounds[1]));
    ok('D.r1r2Distinct', rounds[0].ok && rounds[1].ok && rounds[0].id !== rounds[1].id,
       J(rounds.map(x => x.id)));
    const sortedAll = (S(() => FX23.outingsFor('tianyi')) || []).slice()
      .sort((a, b) => N(a.min) - N(b.min));
    ok('D.controlOrdering', sortedAll.length >= 3 && N(sortedAll[0].min) === 0 &&
       N(sortedAll[1].min) === 0 && N(sortedAll[2].min) === 1,
       'order=' + J(sortedAll.map(x => x.min)));
    ok('D.noHighMinAtZeroHearts', rounds.every(x => x.ok && x.min === 0),
       'min=' + J(rounds.map(x => x.min)) + ' ids=' + J(rounds.map(x => x.id)));
    ok('D.r3MinZero', rounds[2].min === 0, J({ min: rounds[2].min, id: rounds[2].id, title: rounds[2].title }));
    /* 心数抬到 2：应当能拿到 min<=2 的新段 */
    resetFx({ day:70, id:'tianyi', kind:'diva', hearts:2 });
    restoreSeen(seenAcc);
    S(() => FX23.note('tianyi','diva','plain'));
    setDay(71);
    S(() => FX23.rollDoors());
    const m3 = S(() => FX23.meet()) || {};
    const m3min = N((m3.scene || {}).min, -1);
    ok('D.hearts2NewSeg', m3.ok === true && m3min >= 1 && m3min <= 2,
       J({ min: m3min, id: m3.sceneId, title: (m3.scene || {}).title }));
    ok('D.hearts2Within2', m3.ok === true && m3min <= 2, J({ min: m3min, id: m3.sceneId }));

    /* ================= E. 失约与丢弃（重点） ================= */
    resetFx({ day:80, id:'lewis', kind:'npc' });
    S(() => FX23.note('lewis','npc','plain'));
    setDay(81);
    S(() => FX23.rollDoors());
    ok('E.promiseReady', !!FX23.ensure().promise && FX23.ensure().promise.id === 'lewis',
       J(FX23.ensure().promise));
    S(() => state.coins = 1000);
    S(() => state.stamina = 0);
    S(() => state.world.happiness = 50);
    const c0 = S(() => state.coins), h0 = S(() => Happiness.get()), st0 = S(() => state.stamina);
    setDay(82);
    const re = S(() => FX23.rollDoors()) || {};
    ok('E.missedCounted', N(re.missed) === 1, J(re));
    ok('E.promiseCleared', FX23.ensure().promise === null, J(FX23.ensure().promise));
    ok('E.missedMap1', FX23.ensure().missed['lewis'] === 1, J(FX23.ensure().missed));
    ok('E.statsMissed1', FX23.ensure().stats.missed === 1, 'missed=' + FX23.ensure().stats.missed);
    ok('E.missedStoryKey', storyKeys().some(k => k.indexOf('fx23:missed:') === 0), J(storyKeys()));
    ok('E.coinsUnchanged', S(() => state.coins) === c0, J({ before: c0, after: S(() => state.coins) }));
    ok('E.happyUnchanged', S(() => Happiness.get()) === h0, J({ before: h0, after: S(() => Happiness.get()) }));
    ok('E.staminaUnchanged', S(() => state.stamina) === st0, J({ before: st0, after: S(() => state.stamina) }));
    const missItem = (S(() => FX21.storyQueue) || []).find(x => String(x.key).indexOf('fx23:missed:') === 0);
    ok('E.missedLines', !!missItem && Array.isArray(missItem.lines) && missItem.lines.length >= 1,
       J(missItem && missItem.lines));
    /* 纸条压 3 天没处理 → 静默丢弃，不计失约 */
    resetFx({ day:90, id:'lewis', kind:'npc' });
    S(() => FX23.note('lewis','npc','plain'));
    setDay(93);
    const rd = S(() => FX23.rollDoors()) || {};
    ok('E.staleDropped', N(rd.dropped) === 1 && FX23.ensure().note === null && FX23.ensure().promise === null,
       J({ res: rd, note: FX23.ensure().note }));
    ok('E.staleNoMissed', FX23.ensure().stats.missed === 0 && Object.keys(FX23.ensure().missed).length === 0,
       J(FX23.ensure().missed));
    /* 点「今天不去了」 */
    resetFx({ day:95, id:'lewis', kind:'npc' });
    S(() => FX23.note('lewis','npc','plain'));
    setDay(96);
    S(() => FX23.rollDoors());
    S(() => state.coins = 1000);
    S(() => state.stamina = 0);
    S(() => state.world.happiness = 50);
    const c1 = S(() => state.coins), h1 = S(() => Happiness.get()), s1 = S(() => state.stamina);
    const dcl = S(() => FX23.decline()) || {};
    ok('E.declineOk', dcl.ok === true && dcl.missed === 1, J(dcl));
    ok('E.declineValuesUnchanged', S(() => state.coins) === c1 && S(() => Happiness.get()) === h1 &&
       S(() => state.stamina) === s1,
       J({ coins: [c1, S(() => state.coins)], happy: [h1, S(() => Happiness.get())],
           stam: [s1, S(() => state.stamina)], outings: FX23.ensure().stats.outings }));

    /* ================= G. 界面 ================= */
    unlockAll();
    resetFx({ day:200, id:'tianyi', kind:'diva', hearts:2 });
    try {
      World.w().scene = 'homestead';
      if ((World.w().unlockedScenes || []).indexOf('homestead') < 0) World.w().unlockedScenes.push('homestead');
      UI.tab = 'world';
    } catch(e){}
    try { hideSheets(); } catch(e){}
    let htmlDoor = '', rerr = '';
    try { htmlDoor = UI.sceneRenderers.homestead() || ''; } catch(e){ rerr = (e && e.message) || String(e); }
    ok('G.renderNoThrow', rerr === '', rerr);
    ok('G.homesteadHasDoor', htmlDoor.indexOf('fx23-door') >= 0, 'len=' + htmlDoor.length);
    ok('G.doorEmptyNoMeet', htmlDoor.indexOf('fx23Meet') < 0 && htmlDoor.indexOf('fx23Skip') < 0 &&
       htmlDoor.indexOf('fx23-door-empty') >= 0, 'len=' + htmlDoor.length);
    ok('G.actions4', ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'].every(a => typeof UI.actions[a] === 'function'),
       ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'].filter(a => typeof UI.actions[a] !== 'function').join(','));
    const homesHtml = S(() => UI21.homesCardHTML()) || '';
    ok('G.noteBtnInHomes', homesHtml.indexOf('data-act="fx23Note"') >= 0 &&
       (homesHtml.match(/data-act="fx23Note"/g) || []).length >= 5,
       'count=' + (homesHtml.match(/data-act="fx23Note"/g) || []).length);
    /* 点「留张纸条」→ 弹层里 4 条模板，3 条算约定 */
    try { UI.actions.fx23Note('miku', '', { dataset: { kind: 'diva' } }); } catch(e){}
    const tpls = document.querySelectorAll('.fx23-tpl');
    ok('G.picker4Templates', tpls.length === 4, 'count=' + tpls.length);
    ok('G.picker3Date', document.querySelectorAll('.fx23-tpl.date').length === 3,
       'count=' + document.querySelectorAll('.fx23-tpl.date').length);
    const pickerTitle = String(((document.getElementById('pickerTitle') || {}).textContent) || '');
    ok('G.pickerTitleText', pickerTitle.length > 0, J(pickerTitle));
    if (pickerTitle.indexOf('洛天依') < 0 && pickerTitle.indexOf('初音') < 0){
      concern('G.pickerTitleNoName', '纸条弹层标题是「' + pickerTitle + '」，不含对象名（FX23_TEXTS.note_title 没有 {name} 占位）');
    }
    /* 点一条模板 → 真的落库 */
    try { UI.actions.fx23Tpl('plain'); } catch(e){}
    ok('G.tplClickWritesNote', !!FX23.ensure().note && FX23.ensure().note.id === 'miku' &&
       FX23.ensure().note.tplId === 'plain', J(FX23.ensure().note));
    /* 有 promise 时：两个按钮都在，卡上有人名 */
    try { hideSheets(); } catch(e){}
    resetFx({ day:210, id:'tianyi', kind:'diva', hearts:2 });
    S(() => FX23.note('tianyi','diva','plain'));
    setDay(211);
    S(() => FX23.rollDoors());
    let htmlPromise = '';
    try { htmlPromise = UI.sceneRenderers.homestead() || ''; } catch(e){}
    ok('G.doorHasMeet', htmlPromise.indexOf('fx23Meet') >= 0 && htmlPromise.indexOf('一起出门') >= 0,
       'len=' + htmlPromise.length);
    ok('G.doorHasSkip', htmlPromise.indexOf('fx23Skip') >= 0 && htmlPromise.indexOf('今天不去了') >= 0,
       'len=' + htmlPromise.length);
    ok('G.doorNamesChar', htmlPromise.indexOf('洛天依') >= 0, 'len=' + htmlPromise.length);
    /* 原先是 CONCERN：文案写「有人在等你」与设计稿「说今天会来」不一致。
       现文案已改成「说今天会来。石头被挪开了。」，降级为正式断言看住。 */
    ok('G.doorWaitingText', htmlPromise.indexOf('说今天会来') >= 0, 'len=' + htmlPromise.length);
    const beforeOutings = FX23.ensure().stats.outings;
    try { UI.actions.fx23Meet(); } catch(e){}
    ok('G.meetViaUI', FX23.ensure().promise === null && FX23.ensure().stats.outings === beforeOutings + 1,
       J({ promise: FX23.ensure().promise, outings: FX23.ensure().stats.outings }));
    resetFx({ day:230, id:'tianyi', kind:'diva', hearts:2 });
    S(() => FX23.note('tianyi','diva','plain'));
    setDay(231);
    S(() => FX23.rollDoors());
    const beforeMiss = FX23.ensure().stats.missed;
    try { UI.actions.fx23Skip(); } catch(e){}
    ok('G.skipViaUI', FX23.ensure().promise === null && FX23.ensure().stats.missed === beforeMiss + 1,
       J({ promise: FX23.ensure().promise, missed: FX23.ensure().stats.missed }));

    /* ---------- 收尾：还原状态 + 清掉本 partition 的存档 ---------- */
    try {
      if (snap.day !== null) state.day = snap.day;
      if (snap.coins !== null) state.coins = snap.coins;
      if (snap.stamina !== null) state.stamina = snap.stamina;
      if (snap.happy !== null) state.world.happiness = snap.happy;
      if (snap.scene) World.w().scene = snap.scene;
      if (snap.scenes) World.w().unlockedScenes = snap.scenes;
      World.w().fx23 = snap.fx23 || { note:null, promise:null, seen:{}, missed:{},
                                      stats:{ notes:0, promises:0, outings:0, missed:0 } };
      if (snap.bonds) FX15.ensure().bonds = snap.bonds;
      if (snap.unlocked) FX14.ensure().unlocked = snap.unlocked;
      if (snap.divas) Object.keys(snap.divas).forEach(id => {
        try { Diva.rec(id).hearts = snap.divas[id]; } catch(e){}
      });
      FX23._rolledDay = -1;
      FX23._profile = { notes:0, promises:0, outings:0, missed:0, replies:0, dropped:0 };
      try { hideSheets(); } catch(e){}
      try { localStorage.clear(); } catch(e){}
    } catch(e){}

    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    out.dbg.profile = S(() => JSON.parse(JSON.stringify(FX23._profile)));
    return out;
  })()`, true);

  (r.pass || []).forEach(n => pass.push(n));
  (r.fail || []).forEach(n => fail.push(n));
  (r.concerns || []).forEach(n => concerns.push(n));

  const total = pass.length + fail.length;
  console.log('---- FX2.2 regression (门口那张纸条) ----');
  console.log('CONSOLE_ERRORS=' + errors.length + ' PAGE_ERRORS=' + (r.pageErrs || 0));
  if (r.dbg && r.dbg.counts) console.log('COUNTS ' + JSON.stringify(r.dbg.counts));
  if (r.dbg && r.dbg.rounds0) console.log('ROUNDS0 ' + JSON.stringify(r.dbg.rounds0));
  if (r.dbg && r.dbg.profile) console.log('PROFILE ' + JSON.stringify(r.dbg.profile));
  if (concerns.length) console.log('CONCERNS\n  ' + concerns.join('\n  '));
  if (fail.length) console.log('FAILED\n  ' + fail.join('\n  '));
  errors.slice(0, 5).forEach(e => console.log('ERR ' + e));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  app.exit(fail.length ? 1 : 0);
});
