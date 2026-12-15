/* =========================================================
   regression24.js —— 星洛谷狂想曲 FX2.3 「岔路」独立回归
   ---------------------------------------------------------
   被测系统：出门途中的岔路选择 / 三日之约 / 冷淡语气
   被测层：js/data20.js（数据）/ js/world20.js（规则 FX24）/ js/ui20.js（界面 UI24）
   被依赖：js/world19.js（FX23）、js/world12.js（FX15）、js/world17.js（FX21）、
           js/world7.js（Diva / Happiness）

   A 数据契约        B 岔路查表        C pending 生命周期
   D 选择结算        E 三日之约        F 冷淡语气
   G 界面            H 存档与兜底      I 挂载 / CSS 纪律（Node 侧只读）

   设计约束：
   · 全部断言经 S()/CALL() 安全求值，缺失对象记 FAIL 而不是抛异常。
   · 独立 partition 'reg24'，绝不读写 %APPDATA% 真实存档。
   · 每组自己造状态（重建 w.fx23 + w.fx24），测完还原，不依赖上一组残留。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg24' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });

  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}

  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* =========================================================
     Node 侧只读：挂载顺序 / CSS 纪律（I 组）
     ========================================================= */
  let htmlText = '';
  try { htmlText = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); } catch (e) {}
  const readCss = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const css24 = readCss('style24.css');
  const c24 = css24 === null ? '' : strip(css24);

  ok('I.style24Exists', css24 !== null, 'style24.css 缺失');
  ok('I.noImportant', css24 !== null && c24.indexOf('!important') < 0, '出现了 !important');
  ok('I.noKeyframes', css24 !== null && c24.indexOf('@keyframes') < 0, 'found @keyframes');
  ok('I.noOpacityDecl', css24 !== null && !/(^|[;{])\s*opacity\s*:/im.test(c24), 'found opacity:');
  ok('I.noAnimationDecl', css24 !== null && !/(^|[;{])\s*(?:animation|animation-name|animation-fill-mode)\s*:/im.test(c24),
     'found animation declaration');
  ok('I.noTransitionAll', css24 !== null && !/transition\s*:\s*all/im.test(c24), 'found transition:all');
  ok('I.bracesBalanced', css24 !== null &&
     (c24.match(/\{/g) || []).length === (c24.match(/\}/g) || []).length,
     '{=' + (c24.match(/\{/g) || []).length + ' }=' + (c24.match(/\}/g) || []).length);
  const needSel = ['.card.fx24-branch', '.fx24-opts', '.fx24-opt', '.fx24-last'];
  ok('I.hasRules', css24 !== null && needSel.every(s => c24.indexOf(s) >= 0),
     'missing=' + needSel.filter(s => c24.indexOf(s) < 0).join(','));

  const sheets = [];
  htmlText.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g, (m, h) => { sheets.push(h); return m; });
  ok('I.styleAfter23', sheets.indexOf('style23.css') >= 0 &&
     sheets.indexOf('style23.css') < sheets.indexOf('style24.css') &&
     sheets.indexOf('style24.css') >= 0,
     'idx23=' + sheets.indexOf('style23.css') + ' idx24=' + sheets.indexOf('style24.css'));
  ok('I.style23Before24', sheets.indexOf('style23.css') >= 0 &&
     sheets.indexOf('style23.css') < sheets.indexOf('style24.css'),
     'idx23=' + sheets.indexOf('style23.css') + ' idx24=' + sheets.indexOf('style24.css'));

  const at = (f) => htmlText.indexOf(f);
  ok('I.data20BeforeCore', at('js/data20.js') >= 0 && at('js/data20.js') < at('js/core.js'),
     'data20=' + at('js/data20.js') + ' core=' + at('js/core.js'));
  ok('I.data20AfterData19', at('js/data20.js') > at('js/data19.js'),
     'data20=' + at('js/data20.js') + ' data19=' + at('js/data19.js'));
  ok('I.world20BeforeBoot', at('js/world20.js') >= 0 && at('js/world20.js') < at('js/boot.js') &&
     at('js/world20.js') > at('js/world19.js'),
     'world20=' + at('js/world20.js') + ' boot=' + at('js/boot.js'));
  ok('I.ui20BeforeBoot', at('js/ui20.js') >= 0 && at('js/ui20.js') < at('js/boot.js') &&
     at('js/ui20.js') > at('js/world20.js'),
     'ui20=' + at('js/ui20.js') + ' world20=' + at('js/world20.js'));
  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('I.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style24.css') >= 0),
     'style24.css 未进 build.files');
  ok('I.pkgVersion', pkg.version === require('../package.json').version, String(pkg.version));

  /* =========================================================
     页面内断言（A~H）
     ========================================================= */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return null; } };
    const CALL = (fn) => { try { return { ok:true, v:fn() }; } catch(e){ return { ok:false, err:(e && e.message) ? e.message : String(e) }; } };
    const J = (v) => { try { return JSON.stringify(v); } catch(e){ return null; } };
    const N = (v, d) => { const x = Number(v); return isFinite(x) ? x : (d === undefined ? 0 : d); };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    const D = S(() => DATA) || {};
    const F = S(() => FX24);
    const F3 = S(() => FX23);

    /* 前置守卫：world20.js 没挂上就收工 */
    if (!F || typeof F.branchFor !== 'function' || typeof F.choose !== 'function'){
      ok('A.fx24Missing', false, 'FX24 未加载或接口不全（js/world20.js 没挂上）');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs;
      return out;
    }
    if (!F3 || typeof F3.meet !== 'function'){
      ok('A.fx23Missing', false, 'FX23 未加载（js/world19.js 没挂上）');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs;
      return out;
    }

    /* ---------- 开场快照 ---------- */
    const snap = {
      day: S(() => state.day),
      coins: S(() => state.coins),
      stamina: S(() => state.stamina),
      happy: S(() => Happiness.get()),
      fx23: S(() => JSON.parse(JSON.stringify(World.w().fx23 || null))),
      fx24: S(() => JSON.parse(JSON.stringify(World.w().fx24 || null))),
      bonds: S(() => JSON.parse(JSON.stringify(FX15.ensure().bonds)))
    };

    /* ---------- 造状态 ---------- */
    const setDay = (d) => { try { state.day = d; } catch(e){} };
    const resetFx = (o) => {
      o = o || {};
      const w = World.w();
      w.fx23 = { note:null, promise:null, seen:{}, missed:{},
                 stats:{ notes:0, promises:0, outings:0, missed:0 } };
      w.fx24 = null;
      F3.ensure();
      F3._rolledDay = -1; F3._rolling = false;
      Object.keys(F3._profile).forEach(k => { F3._profile[k] = 0; });
      F.ensure();
      Object.keys(F._profile).forEach(k => { F._profile[k] = 0; });
      try { FX21.storyQueue.length = 0; FX21._storyShowing = false; FX21._storyCurrent = null; } catch(e){}
      try { FX15.storyQueue.length = 0; FX15._storyShowing = false; FX15._storyCurrent = null; } catch(e){}
      try { hideSheets(); } catch(e){}
      if (o.day !== undefined) setDay(o.day);
      if (o.id){
        try { delete FX15.ensure().bonds[o.id]; } catch(e){}
        if (o.hearts !== undefined){
          try { if (FX15.kindOf(o.id, o.kind) === 'diva') Diva.rec(o.id).hearts = N(o.hearts, 0); } catch(e){}
          try {
            const b = FX15.bond(o.id, o.kind);
            b.hearts = N(o.hearts, 0); b.pts = 0; b.interactions = 0;
            b.days = []; b.lastDay = ''; b.todayCount = 0; b.pendingStory = null;
          } catch(e){}
        }
      }
      return F.ensure();
    };
    const storyKeys = () => { try { return (FX21.storyQueue || []).map(x => String(x.key)); } catch(e){ return []; } };
    const unlockAll = () => {
      try { DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = 3; }); } catch(e){}
      try { ['caibao','juzi','yiluo','fengge','ju'].forEach(id => { try { FX14.unlock(id); } catch(e){} }); } catch(e){}
      try { state.world.happiness = 100; } catch(e){}
    };

    /* 只留这一段没看过 → meet 必定挑它（目标段自己的 seen 也要清掉） */
    const forceScene = (id, sceneId) => {
      const f = F3.ensure();
      (F3.outingsFor(id) || []).forEach(s => {
        if (String(s.id) !== String(sceneId)) f.seen[id + ':' + s.id] = 1;
        else delete f.seen[id + ':' + s.id];
      });
    };
    const setPromise = (id, kind, day) => {
      const f = F3.ensure();
      f.promise = { id:String(id), kind:String(kind || 'npc'), day:N(day, 1), tplId:'plain', place:'' };
      return f.promise;
    };
    /* 出门一次（meet 已被 FX24 包装，会自动 arm） */
    const outing = (id, kind, day) => {
      setPromise(id, kind, day);
      return F3.meet();
    };
    /* 记录 addBond 调用参数 */
    let bondCalls = [];
    const origAdd = FX15.addBond.bind(FX15);
    const spyAdd = function(id, kind, amt, src){
      bondCalls.push({ id:String(id), kind:String(kind), amt:N(amt,0), src:String(src || '') });
      return origAdd(id, kind, amt, src);
    };
    const addBondSpyOn  = () => { bondCalls = []; FX15.addBond = spyAdd; };
    const addBondSpyOff = () => { FX15.addBond = origAdd; };

    try {

    /* ================= A. 数据契约 ================= */
    ok('A.version', S(() => DATA.FX24_VERSION) === '2.3.0', S(() => DATA.FX24_VERSION));
    const cfg = S(() => DATA.FX24_CFG) || {};
    ok('A.cfgFields', ['chainLen','coldAfter','coldMax','extraBond','coldDecay'].every(k => typeof cfg[k] === 'number'),
       J(cfg));
    ok('A.chainLen3', N(cfg.chainLen, 0) === 3, cfg.chainLen);
    ok('A.extraBondLe8', N(cfg.extraBond, 99) <= 8, cfg.extraBond);

    const BSC = S(() => DATA.FX24_BRANCH_SCENE) || {};
    const BGE = S(() => DATA.FX24_BRANCH_GENERIC) || {};
    const scKeys = Object.keys(BSC);
    ok('A.sceneBranch6', scKeys.length === 6, 'len=' + scKeys.length);
    ok('A.sceneBranchAllTianyi', scKeys.every(k => k.indexOf('tianyi_') === 0),
       scKeys.filter(k => k.indexOf('tianyi_') !== 0).join(','));

    const kinds = Object.keys(BGE);
    ok('A.genericKinds3', kinds.length === 3 && ['diva','egg','npc'].every(k => kinds.indexOf(k) >= 0), kinds.join(','));
    const hoursOk = ['diva','egg','npc'].every(k =>
      BGE[k] && ['morning','afternoon','evening','any'].every(h => BGE[k][h] && Array.isArray(BGE[k][h].opts) && BGE[k][h].opts.length >= 2));
    ok('A.generic4Hours', hoursOk, kinds.map(k => k + ':' + Object.keys(BGE[k] || {}).join('/')).join(' '));

    /* 每个岔路：≥2 个选项、字段齐、gain ≤8、line 非空、id 唯一 */
    let optTotal = 0, badGain = [], badFields = [], dupIds = [], badLine = [], badQ = [];
    const scanBranch = (tag, b) => {
      if (!b || !Array.isArray(b.opts) || b.opts.length < 2){ badFields.push(tag + ':opts<2'); return; }
      if (!String(b.q || '').trim()) badQ.push(tag);
      const seen = {};
      b.opts.forEach(o => {
        optTotal++;
        if (!o || !o.id || !o.label || !Array.isArray(o.line) || !o.line.length) badFields.push(tag + ':' + (o && o.id));
        if (o && seen[o.id]) dupIds.push(tag + ':' + o.id);
        if (o) seen[o.id] = 1;
        if (o && o.gain !== undefined && (N(o.gain, -1) < 0 || N(o.gain, 99) > 8)) badGain.push(tag + ':' + o.id + '=' + o.gain);
        if (o && Array.isArray(o.line) && o.line.some(x => !String(x || '').trim())) badLine.push(tag + ':' + o.id);
      });
    };
    scKeys.forEach(k => scanBranch('scene:' + k, BSC[k]));
    kinds.forEach(k => Object.keys(BGE[k] || {}).forEach(h => scanBranch('gen:' + k + '/' + h, BGE[k][h])));
    ok('A.optTotal36', optTotal === 36, 'opts=' + optTotal);
    ok('A.gainCap', badGain.length === 0, badGain.join(' | '));
    ok('A.optFields', badFields.length === 0, badFields.join(' | '));
    ok('A.optIdUnique', dupIds.length === 0, dupIds.join(' | '));
    ok('A.optLineNoBlank', badLine.length === 0, badLine.join(' | '));
    ok('A.optQuestion', badQ.length === 0, badQ.join(' | '));

    const CH = S(() => DATA.FX24_CHAIN) || {};
    ok('A.chain4', ['tianyi','diva','egg','npc'].every(k => CH[k] && Array.isArray(CH[k].lines) && CH[k].lines.length >= 2),
       Object.keys(CH).join(','));
    const CO = S(() => DATA.FX24_COLD) || {};
    ok('A.coldGroups5', ['tianyi','diva','egg','npc','default'].every(k => CO[k] && CO[k][1] && CO[k][2]),
       Object.keys(CO).join(','));
    ok('A.texts12', Object.keys(S(() => DATA.FX24_TEXTS) || {}).length === 12,
       Object.keys(S(() => DATA.FX24_TEXTS) || {}).length);
    out.dbg.data = { scene: scKeys.length, kinds: kinds.length, opts: optTotal,
                     chain: Object.keys(CH).length, cold: Object.keys(CO).length };

    /* ================= B. 岔路查表 ================= */
    const b1 = S(() => F.branchFor('tianyi_o1', 'diva', 'morning'));
    ok('B.sceneHit', !!b1 && b1.source === 'scene', J(b1 && { s:b1.source, k:b1.key }));
    ok('B.sceneKey', !!b1 && b1.key === 'scene:tianyi_o1', b1 && b1.key);
    ok('B.sceneOpts2', !!b1 && b1.opts.length === 2, b1 && b1.opts.length);
    ok('B.sceneQ', !!b1 && b1.q.indexOf('袋子') >= 0, b1 && b1.q.slice(0, 20));

    /* 非天依的歌姬段没有专属 → 走通用池 */
    const b2 = S(() => F.branchFor('miku_o1', 'diva', 'evening'));
    ok('B.genericHit', !!b2 && b2.source === 'generic', J(b2 && { s:b2.source, k:b2.key }));
    ok('B.genericEvening', !!b2 && b2.key === 'gen:diva:evening', b2 && b2.key);
    ok('B.genericDiffersFromScene', !!b2 && b1 && b2.q !== b1.q, 'both same q');

    /* 未知时段 → 退 any */
    const b3 = S(() => F.branchFor('miku_o1', 'diva', 'noon'));
    ok('B.unknownHourFallsBack', !!b3 && b3.key === 'gen:diva:any', b3 && b3.key);
    /* 未知 kind → 退 npc 池 */
    const b4 = S(() => F.branchFor('whatever_o9', 'weird', 'morning'));
    ok('B.unknownKindFallsBack', !!b4 && b4.key.indexOf('gen:npc:') === 0, b4 && b4.key);
    /* 彩蛋走自己的池 */
    const b5 = S(() => F.branchFor('caibao_o1', 'egg', 'morning'));
    ok('B.eggPool', !!b5 && b5.key === 'gen:egg:morning', b5 && b5.key);
    /* 空 sceneId 不崩 */
    const b6 = CALL(() => F.branchFor('', 'diva', ''));
    ok('B.emptySafe', b6.ok, b6.err);

    /* ================= C. pending 生命周期 ================= */
    unlockAll();
    resetFx({ day: 40, id:'tianyi', kind:'diva', hearts:2 });
    forceScene('tianyi', 'tianyi_o1');

    ok('C.noPendingAtStart', S(() => F.pendingBranch()) === null, J(S(() => F.ensure().pending)));
    const out1 = S(() => outing('tianyi', 'diva', 40));
    ok('C.meetOk', !!out1 && out1.ok, J(out1 && out1.msg));
    ok('C.armScene', !!out1 && out1.sceneId === 'tianyi:tianyi_o1', out1 && out1.sceneId);
    const pend1 = S(() => F.pendingBranch());
    ok('C.pendingAfterMeet', !!pend1, J(S(() => F.ensure().pending)));
    ok('C.pendingId', !!pend1 && pend1.id === 'tianyi', pend1 && pend1.id);
    ok('C.pendingScene', !!pend1 && pend1.sceneId === 'tianyi:tianyi_o1', pend1 && pend1.sceneId);
    ok('C.pendingSameDay', !!pend1 && pend1.day === 40, pend1 && pend1.day);
    ok('C.pendingHasBranch', !!pend1 && !!pend1.branch && pend1.branch.opts.length >= 2,
       pend1 && pend1.branch && pend1.branch.opts.length);

    /* 跨天作废 */
    setDay(41);
    ok('C.crossDayExpired', S(() => F.pendingBranch()) === null, '跨天仍能选');
    ok('C.crossDayCleared', S(() => F.ensure().pending) === null, J(S(() => F.ensure().pending)));

    /* ================= D. 选择结算 ================= */
    resetFx({ day: 50, id:'tianyi', kind:'diva', hearts:2 });
    forceScene('tianyi', 'tianyi_o1');
    outing('tianyi', 'diva', 50);
    /* 心情有上限（100），满值时 +4 看不出变化，先压下来 */
    try { Happiness.add(-60, true); } catch(e){}
    const happy0 = N(S(() => Happiness.get()), 0);
    addBondSpyOn();
    const ch1 = S(() => F.choose('now'));            /* happy +4, gain 2 */
    addBondSpyOff();
    ok('D.chooseOk', !!ch1 && ch1.ok, J(ch1 && ch1.msg));
    ok('D.chooseClearsPending', S(() => F.ensure().pending) === null, J(S(() => F.ensure().pending)));
    ok('D.chooseLines', !!ch1 && Array.isArray(ch1.lines) && ch1.lines.length >= 2, ch1 && ch1.lines && ch1.lines.length);
    const storyK = storyKeys();
    ok('D.storyPushed', storyK.some(k => k.indexOf('fx24:tianyi:tianyi_o1:now') >= 0), storyK.join(','));
    ok('D.bondCalled', bondCalls.some(c => c.src === 'branch' && c.amt === 2), J(bondCalls));
    const happy1 = N(S(() => Happiness.get()), 0);
    ok('D.happyGained', happy1 > happy0, happy0 + '->' + happy1);
    ok('D.pickValue', S(() => F.ensure().picks['tianyi:tianyi_o1']) === 'now',
       S(() => F.ensure().picks['tianyi:tianyi_o1']));
    ok('D.statsBranch1', N(S(() => F.ensure().stats.branches), 0) === 1,
       S(() => F.ensure().stats.branches));

    /* 选第二个选项 → 奖励不同（体力而不是心情） */
    resetFx({ day: 51, id:'tianyi', kind:'diva', hearts:2 });
    forceScene('tianyi', 'tianyi_o1');
    outing('tianyi', 'diva', 51);
    const stam0 = N(S(() => state.stamina), 0);
    try { state.stamina = Math.max(0, stam0 - 20); } catch(e){}
    const stamLow = N(S(() => state.stamina), 0);
    const ch2 = S(() => F.choose('walk'));           /* stamina +6 */
    ok('D.choose2Ok', !!ch2 && ch2.ok, J(ch2 && ch2.msg));
    ok('D.staminaGained', N(S(() => state.stamina), 0) > stamLow, stamLow + '->' + N(S(() => state.stamina), 0));
    ok('D.pick2', S(() => F.ensure().picks['tianyi:tianyi_o1']) === 'walk',
       S(() => F.ensure().picks['tianyi:tianyi_o1']));
    /* 重复选同一个 → 不再生效 */
    const ch3 = S(() => F.choose('now'));
    ok('D.chooseTwiceRejected', !!ch3 && ch3.ok === false, J(ch3));

    /* ================= E. 三日之约 ================= */
    resetFx({ day: 60, id:'tianyi', kind:'diva', hearts:2 });
    const chainSteps = [];
    for (let i = 0; i < 3; i++){
      forceScene('tianyi', 'tianyi_o1');
      outing('tianyi', 'diva', 60 + i);
      const before = S(() => F.chainInfo());
      const rr = S(() => F.choose('now'));
      const after = S(() => F.chainInfo());
      chainSteps.push({ n0: before && before.n, id0: before && before.id,
                        fired: !!(rr && rr.chain && rr.chain.fired), n1: after && after.n });
    }
    ok('E.step1n1', chainSteps[0].n0 === 1, J(chainSteps[0]));
    ok('E.step2n2', chainSteps[1].n0 === 2, J(chainSteps[1]));
    ok('E.step3n3', chainSteps[2].n0 === 3, J(chainSteps[2]));
    ok('E.fireOnlyOnThird', !chainSteps[0].fired && !chainSteps[1].fired && chainSteps[2].fired,
       J(chainSteps.map(s => s.fired)));
    ok('E.resetAfterFire', chainSteps[2].n1 === 0, chainSteps[2].n1);
    ok('E.chainStory', storyKeys().some(k => k.indexOf('fx24:chain:tianyi') >= 0), storyKeys().join(','));
    ok('E.statsChain1', N(S(() => F.ensure().stats.chains), 0) === 1, S(() => F.ensure().stats.chains));

    /* 换人 → 计数重置 */
    resetFx({ day: 70, id:'tianyi', kind:'diva', hearts:2 });
    forceScene('tianyi', 'tianyi_o1'); outing('tianyi', 'diva', 70); F.choose('now');
    forceScene('tianyi', 'tianyi_o1'); outing('tianyi', 'diva', 71); F.choose('now');
    ok('E.beforeSwitch2', N(S(() => F.chainInfo().n), 0) === 2, J(S(() => F.chainInfo())));
    try { Diva.rec('miku').hearts = 3; } catch(e){}
    forceScene('miku', 'miku_o1');
    outing('miku', 'diva', 72);
    const sw = S(() => F.chainInfo());
    ok('E.switchResets', !!sw && sw.id === 'miku' && sw.n === 1, J(sw));

    /* ================= F. 冷淡语气 ================= */
    resetFx({ day: 80, id:'tianyi', kind:'diva', hearts:2 });
    const f80 = F3.ensure();
    f80.missed['tianyi'] = 0;
    ok('F.coldZeroAt0', S(() => F.coldOf('tianyi')) === 0, S(() => F.coldOf('tianyi')));
    f80.missed['tianyi'] = 1;
    ok('F.coldZeroAt1', S(() => F.coldOf('tianyi')) === 0, S(() => F.coldOf('tianyi')));
    f80.missed['tianyi'] = 2;
    ok('F.cold1At2', S(() => F.coldOf('tianyi')) === 1, S(() => F.coldOf('tianyi')));
    f80.missed['tianyi'] = 5;
    ok('F.cold2At5', S(() => F.coldOf('tianyi')) === 2, S(() => F.coldOf('tianyi')));
    f80.missed['tianyi'] = 99;
    ok('F.coldCapped', S(() => F.coldOf('tianyi')) === 2, S(() => F.coldOf('tianyi')));

    const coldText = S(() => F.coldText('tianyi', 2));
    ok('F.coldText', typeof coldText === 'string' && coldText.length > 0, coldText);
    ok('F.coldTextFallback', typeof S(() => F.coldText('nobody_here', 2)) === 'string',
       S(() => F.coldText('nobody_here', 2)));

    /* 门口那句话换掉，但老按钮还在 */
    resetFx({ day: 81, id:'tianyi', kind:'diva', hearts:2 });
    F3.ensure().missed['tianyi'] = 5;
    setPromise('tianyi', 'diva', 81);
    const ds = S(() => F3.doorState());
    ok('F.doorTextCold', !!ds && ds.text === S(() => F.coldText('tianyi', 2)), ds && ds.text);
    ok('F.doorColdFlag', !!ds && ds.cold === 2, ds && ds.cold);
    const htmlCold = S(() => UI.sceneRenderers.homestead()) || '';
    ok('F.doorBtnsStill', htmlCold.indexOf('fx23Meet') >= 0 && htmlCold.indexOf('fx23Skip') >= 0,
       'len=' + htmlCold.length);

    /* 冷淡不扣数值：读 coldOf 前后金币与心情必须一模一样 */
    const cBefore = N(S(() => state.coins), 0), hBefore = N(S(() => Happiness.get()), 0);
    S(() => F.coldOf('tianyi'));
    ok('F.coldReadOnly', N(S(() => state.coins), 0) === cBefore && N(S(() => Happiness.get()), 0) === hBefore,
       'coldOf 改了数值');

    /* 成功出门一次 → 空等减 1（语气会慢慢回暖，但累计展示不减） */
    resetFx({ day: 82, id:'tianyi', kind:'diva', hearts:2 });
    F3.ensure().missed['tianyi'] = 3;
    setPromise('tianyi', 'diva', 82);
    S(() => F3.meet());
    ok('F.decayOnMeet', N(S(() => F3.ensure().missed['tianyi']), -1) === 2,
       S(() => F3.ensure().missed['tianyi']));
    ok('F.statsMissedKept', N(S(() => F3.ensure().stats.missed), -1) === 0,
       S(() => F3.ensure().stats.missed));

    /* ================= G. 界面 ================= */
    resetFx({ day: 90, id:'tianyi', kind:'diva', hearts:2 });
    forceScene('tianyi', 'tianyi_o1');
    outing('tianyi', 'diva', 90);
    const html1 = S(() => UI.sceneRenderers.homestead()) || '';
    ok('G.branchCard', html1.indexOf('fx24-branch') >= 0, 'len=' + html1.length);
    ok('G.branchAct', html1.indexOf('data-act="fx24Pick"') >= 0, 'len=' + html1.length);
    ok('G.branchOpts2', (html1.match(/data-act="fx24Pick"/g) || []).length === 2,
       (html1.match(/data-act="fx24Pick"/g) || []).length);
    ok('G.branchOptIds', html1.indexOf('data-id="now"') >= 0 && html1.indexOf('data-id="walk"') >= 0,
       'opt id 缺失');
    ok('G.branchName', html1.indexOf('洛天依') >= 0, '名字缺失');
    ok('G.branchQuestion', html1.indexOf('袋子') >= 0, '问题句缺失');
    ok('G.doorCardStill', html1.indexOf('fx23-door') >= 0, '门口卡没了');
    ok('G.lastLine', html1.indexOf('fx24-last') >= 0 && html1.indexOf('上次') >= 0, '上次一行缺失');
    ok('G.actionRegistered', typeof UI.actions.fx24Pick === 'function', typeof UI.actions.fx24Pick);
    ok('G.oldActionsIntact', ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'].every(a => typeof UI.actions[a] === 'function'),
       ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'].filter(a => typeof UI.actions[a] !== 'function').join(','));

    /* 走界面动作选一次 */
    const beforeUI = S(() => F.pendingBranch());
    CALL(() => UI.actions.fx24Pick('now'));
    ok('G.pickViaUI', S(() => F.pendingBranch()) === null && !!beforeUI, J(S(() => F.ensure().pending)));
    const html2 = S(() => UI.sceneRenderers.homestead()) || '';
    ok('G.branchCardGone', html2.indexOf('fx24-branch') < 0, '选完岔路卡还在');

    /* ================= H. 存档与兜底 ================= */
    const f9 = S(() => F.ensure());
    ok('H.saveShape', !!f9 && 'pending' in f9 && 'picks' in f9 && 'chain' in f9 && 'stats' in f9,
       J(f9 && Object.keys(f9)));
    /* 删字段 → ensure 补回来 */
    try {
      const w = World.w();
      w.fx24 = {};
      F.ensure();
      const g = F.ensure();
      ok('H.ensureDefaults', g && g.pending === null && g.chain && typeof g.chain.n === 'number' &&
         g.stats && typeof g.stats.branches === 'number',
         J(g && Object.keys(g)));
    } catch(e){ ok('H.ensureDefaults', false, e.message); }
    /* 脏数据不炸 */
    try {
      const w = World.w();
      w.fx24 = { pending:{ id:123, kind:null, sceneId:null, day:'x' }, chain:{ id:null, n:'y' },
                 stats:{ branches:'z' }, picks:[] };
      const g = F.ensure();
      ok('H.dirtySafe', g && g.pending === null && typeof g.chain.n === 'number' && typeof g.stats.branches === 'number',
         J(g && { p:g.pending, n:g.chain && g.chain.n, b:g.stats && g.stats.branches }));
    } catch(e){ ok('H.dirtySafe', false, e.message); }
    /* JSON 往返 */
    try {
      const src = JSON.stringify(F.ensure());
      ok('H.roundTrip', JSON.parse(src) !== null, 'len=' + src.length);
    } catch(e){ ok('H.roundTrip', false, e.message); }

    /* 收尾还原 */
    try {
      const w = World.w();
      if (snap.fx23) w.fx23 = JSON.parse(JSON.stringify(snap.fx23));
      if (snap.fx24) w.fx24 = JSON.parse(JSON.stringify(snap.fx24));
      if (snap.bonds) FX15.ensure().bonds = JSON.parse(JSON.stringify(snap.bonds));
      if (snap.day !== null) state.day = snap.day;
      if (snap.coins !== null) state.coins = snap.coins;
      if (snap.stamina !== null) state.stamina = snap.stamina;
      try { FX21.storyQueue.length = 0; FX21._storyShowing = false; } catch(e){}
      try { FX15.storyQueue.length = 0; FX15._storyShowing = false; } catch(e){}
      try { hideSheets(); } catch(e){}
    } catch(e){}

    } catch(e){
      ok('ZZ.uncaught', false, (e && e.message) ? e.message : String(e));
    }

    out.dbg.profile = { branches: F._profile.branches, chains: F._profile.chains,
                        expired: F._profile.pendingExpired };
    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    return out;
  })()`, true);

  /* =========================================================
     汇总
     ========================================================= */
  if (!r || !r.pass){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 600)); app.exit(1); return; }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  const total = pass.length + fail.length;
  r.fail.forEach(f => console.log('  ✗ ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  console.log('DBG ' + JSON.stringify(r.dbg));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);

  await win.webContents.session.clearStorageData({ storages: ['localstorage'] }).catch(() => {});
  app.exit(fail.length ? 1 : 0);
});
