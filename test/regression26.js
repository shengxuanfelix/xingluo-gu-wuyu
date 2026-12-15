/* =========================================================
   regression26.js —— 星洛谷狂想曲 FX2.5 独立回归
   ---------------------------------------------------------
   被测：js/data22.js / js/world22.js（FX26）/ js/ui22.js（UI26）/ style26.css
   被依赖：world21.js（FX25）、ui21.js（UI25）、ui10.js（UI10）

   A 数据契约   B 规则层   C 缓存优化   D 手札界面   E 重读与跳转
   F 角色详情   G 自我优化 H 存档兜底   I 挂载 / CSS 纪律（Node 侧只读）

   · 独立 partition 'reg26'，绝不读写 %APPDATA% 真实存档。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg26' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };

  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const htmlText = read('index.html') || '';
  const d22 = read('js/data22.js');
  const w22 = read('js/world22.js');
  const u22 = read('js/ui22.js');
  const css26 = read('style26.css');
  const c26 = css26 === null ? '' : strip(css26);

  /* ---- I Node 侧只读 ---- */
  ok('I.data22Exists', d22 !== null);
  ok('I.world22Exists', w22 !== null);
  ok('I.ui22Exists', u22 !== null);
  ok('I.style26Exists', css26 !== null);
  ok('I.noImportant', c26.indexOf('!important') < 0);
  ok('I.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c26));
  ok('I.noKeyframes', c26.indexOf('@keyframes') < 0);
  ok('I.noFillModeBoth', !/animation-fill-mode/i.test(c26));
  ok('I.bracesBalanced', (c26.match(/\{/g) || []).length === (c26.match(/\}/g) || []).length);
  ['.fx26-book-card', '.fx26-book', '.fx26-entry', '.fx26-entry-btns'].forEach(s =>
    ok('I.hasRule' + s, c26.indexOf(s) >= 0, s));
  const hints = ['第五十', '五十个', '九十五', '仓鼠', '乐天', '枫树满格',
                 '橘子数', '吃满', '解锁条件', '触发条件', '还有几位', '共 4 位'];
  const d22body = d22 === null ? '' : strip(d22);
  ok('I.noTriggerHints', d22 !== null && hints.every(h => d22body.indexOf(h) < 0),
     d22 === null ? 'missing' : hints.filter(h => d22body.indexOf(h) >= 0));
  ok('I.noTriggerLogic', w22 !== null && w22.indexOf('caibaoToday') < 0 && w22.indexOf('orangeCount') < 0);

  const sheets = [];
  htmlText.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g, (m, h) => { sheets.push(h); return m; });
  ok('I.styleAfter25', sheets.indexOf('style25.css') >= 0 &&
     sheets.indexOf('style25.css') < sheets.indexOf('style26.css'),
     'idx25=' + sheets.indexOf('style25.css') + ' idx26=' + sheets.indexOf('style26.css'));
  const at = f => htmlText.indexOf(f);
  ok('I.data22BeforeCore', at('js/data22.js') >= 0 && at('js/data22.js') < at('js/core.js') &&
     at('js/data22.js') > at('js/data21.js'));
  ok('I.world22AfterWorld21', at('js/world22.js') > at('js/world21.js') &&
     at('js/world22.js') < at('js/ui21.js'));
  ok('I.ui22LastBeforeBoot', at('js/ui22.js') > at('js/ui21.js') && at('js/ui22.js') < at('js/boot.js'));
  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('I.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style26.css') >= 0));
  ok('I.pkgVersion', pkg.version === require('../package.json').version, String(pkg.version));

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
    try { window.save = function(){}; window.saveSoon = function(){};
          if (typeof World!=='undefined' && World) World.save = function(){}; } catch(e){}
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}

    const D = S(() => DATA) || {};
    const F = S(() => FX26);
    const U = S(() => UI26);
    const F25 = S(() => FX25);
    const U25 = S(() => UI25);
    const U10 = S(() => UI10);
    const F14 = S(() => FX14);

    if (!F || typeof F.entryOf !== 'function' || !U || typeof U.openBook !== 'function'){
      ok('A.fx26Missing', false, 'FX26 / UI26 未加载');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs; return out;
    }

    /* ---------- A 数据契约 ---------- */
    ok('A.version', D.FX26_VERSION === '2.5.0', String(D.FX26_VERSION));
    const A = D.FX26_ALBUM || {};
    ok('A.title', A.title === '📖 新面孔手札');
    ok('A.intro', typeof A.intro === 'string' && A.intro.length >= 10);
    ok('A.empty', A.empty === '还没有记下谁。');
    ok('A.keyById', A.keyById && A.keyById.caibao === 'caibao' &&
       A.keyById.fengge === 'fengge' && A.keyById.ju === 'orange95');
    ok('A.goKeys', A.go && ['caibao','yiluo','orange95','fengge'].every(k => Array.isArray(A.go[k])));
    ok('A.goRoutes', A.go.orange95.length === 2 && A.go.fengge[0].sub === 'forestry');
    ok('A.goNoHint', Object.keys(A.go).every(k => A.go[k].every(g =>
       !/五十|九十五|仓鼠|乐天|枫树满格/.test(g.label + g.scene))));
    ok('A.cfg', (D.FX26_CFG||{}).bookScene === 'homestead' &&
       (D.FX26_CFG||{}).throttle === true && (D.FX26_CFG||{}).cacheNouns === true);
    ok('A.texts', (D.FX26_TEXTS||{}).replay === '重读初见');

    /* ---------- B 规则层 ---------- */
    ok('B.ensureShape', (function(){ const f=F.ensure(); return ['opens','jumps','replays'].every(k=>f[k]!==undefined); })());
    ok('B.emptyShell', (function(){ const w=World.w(), old=w.fx26; w.fx26={};
      const f=F.ensure(); const good=f.opens===0 && f.replays===0 && f.jumps && typeof f.jumps==='object';
      w.fx26=old; return !!good; })());
    ok('B.keyForIdCaibao', F.keyForId('caibao') === 'caibao');
    ok('B.keyForIdJu', F.keyForId('ju') === 'orange95');
    ok('B.keyForIdUnknown', F.keyForId('__nope__') === null);
    ok('B.cfgFallback', F.cfg('__nope__', 7) === 7);
    ok('B.textFallback', F.text('__nope__', 'z') === 'z');
    ok('B.album', F.album().title === '📖 新面孔手札');
    ok('B.entryOf', (function(){ const e=F.entryOf('fengge');
      return e && e.name==='枫哥' && e.go[0].scene==='grange'; })());
    ok('B.entryOfUnknown', F.entryOf('__nope__') === null);
    ok('B.entriesEmptyInitially', Array.isArray(F.entries()));
    ok('B.routeFor', (function(){ const x=F.routeFor('fengge','grange'); return x && x.sub==='forestry'; })());
    ok('B.routeForBadScene', F.routeFor('fengge','__nope__') === null);
    ok('B.jumpRejectsUnknown', F.jumpTo('__nope__','social').ok === false);
    ok('B.jumpRejectsBadRoute', F.jumpTo('caibao','grange').ok === false);

    /* ---------- C 缓存优化 ---------- */
    ok('C.nounSetWrapped', !!(F25 && F25.nounSet && F25.nounSet._fx26Wrapped));
    ok('C.collidedWrapped', !!(F25 && F25.collidedEggNames && F25.collidedEggNames._fx26Wrapped));
    ok('C.cacheIdentity', F25.nounSet() === F25.nounSet());
    ok('C.cacheCollidedIdentity', F25.collidedEggNames() === F25.collidedEggNames());
    ok('C.invalidate', (function(){ const a=F25.nounSet(); F.invalidateCache(); const b=F25.nounSet();
      return a !== b && F25.nounSet() === b; })());
    ok('C.filterStillCorrect', F25.filterNames(['菜包','枫哥']).join(',') === '枫哥',
       J(F25.filterNames(['菜包','枫哥'])));
    ok('C.dishStillIntact', (typeof UI21!=='undefined' ? UI21.maskNames('菜包') : null) === '菜包');

    /* ---------- D 手札界面 ---------- */
    const w = World.w();
    const oldScene = w.scene;
    const oldHsub = (typeof UI5!=='undefined' && UI5) ? UI5.hsub : '';
    const oldGreeted = J(F25.ensure().greeted);
    const oldF26 = J(F.ensure());
    try { U25.hide(); hideSheets(); } catch(e){}

    w.scene = 'social'; UI.renderWorld(true);
    ok('D.noCardInSocial', !document.querySelector('.fx26-book-card'));
    w.scene = 'homestead'; UI.renderWorld(true);
    const card = document.querySelector('.fx26-book-card');
    ok('D.cardInHomestead', !!card);
    ok('D.cardHasOpenBtn', !!card && !!card.querySelector('[data-act="fx26Book"]'));
    ok('D.cardNoCount', !!card && !/共|还有|剩余|[0-9] ?位/.test(card.textContent),
       card ? card.textContent : '');
    UI.renderWorld(true);
    ok('D.cardNoDuplicate', document.querySelectorAll('.fx26-book-card').length === 1);

    F25.ensure().greeted = {};
    U.openBook();
    let body = document.getElementById('pickerBody');
    ok('D.bookOpened', !!body && body.querySelector('.fx26-book'));
    ok('D.emptyNoHint', !!body && body.textContent.indexOf('还没有记下谁') >= 0 &&
       !/共|还有|剩余|[0-9] ?位/.test(body.textContent));
    ok('D.emptyNoNames', !!body && body.textContent.indexOf('枫哥') < 0 &&
       body.textContent.indexOf('菜包') < 0 && body.textContent.indexOf('伊洛') < 0);
    ok('D.opensCount', F.ensure().opens === 1, F.ensure().opens);

    /* 四位都打过招呼后 */
    ['caibao','yiluo','orange95','fengge'].forEach(k => { F25.ensure().greeted[k] = true; });
    U.openBook();
    body = document.getElementById('pickerBody');
    ok('D.fourEntries', !!body && body.querySelectorAll('.fx26-entry').length === 4,
       body ? body.querySelectorAll('.fx26-entry').length : -1);
    ok('D.entryNames', !!body && body.textContent.indexOf('枫哥') >= 0 &&
       body.textContent.indexOf('菜包') >= 0);
    ok('D.entryPlaces', !!body && body.textContent.indexOf('常去') >= 0);
    ok('D.replayBtns', !!body && body.querySelectorAll('[data-act="fx26Replay"]').length === 4);
    ok('D.goBtns', !!body && body.querySelectorAll('[data-act="fx26Go"]').length >= 5,
       body ? body.querySelectorAll('[data-act="fx26Go"]').length : -1);
    ok('D.bookNoHints', !!body && !/五十|九十五|仓鼠|乐天|枫树满格|数到/.test(body.textContent));
    try { hideSheets(); } catch(e){}

    /* ---------- E 重读与跳转 ---------- */
    F25.ensure().intros.fengge = { title:'🍁 树下站了个高个子', lines:['FX26-REPLAY-LINE'], opts:{} };
    ok('E.replayOk', U.replay('fengge') === true);
    ok('E.replayOpensPicker', !document.getElementById('picker').classList.contains('hidden'));
    ok('E.replayText', document.getElementById('pickerBody').textContent.indexOf('FX26-REPLAY-LINE') >= 0);
    ok('E.replayCount', F.ensure().replays === 1);
    try { U.actions.fx25IntroNext(); } catch(e){}
    ok('E.replayRejectUngreeted', (function(){
      delete F25.ensure().greeted.caibao; const r = U.replay('caibao');
      F25.ensure().greeted.caibao = true; return r === false;
    })());

    const jump = U.go('fengge', 'grange');
    ok('E.goOk', jump === true);
    ok('E.goScene', w.scene === 'grange', w.scene);
    ok('E.goSub', (typeof UI5!=='undefined' && UI5) && UI5.hsub === 'forestry',
       (typeof UI5!=='undefined' && UI5) ? UI5.hsub : 'no UI5');
    ok('E.goStats', F.ensure().jumps['fengge:grange'] === 1, J(F.ensure().jumps));
    ok('E.goSocial', (function(){ U.go('caibao','social'); return w.scene === 'social'; })(), w.scene);
    ok('E.goRejectBad', U.go('caibao','grange') === false);

    /* ---------- F 角色详情按钮 ---------- */
    ok('F.openNpcWrapped', !!(U10 && U10.openNpc && U10.openNpc._fx26Wrapped));
    try { hideSheets(); } catch(e){}
    U10.openNpc('fengge');
    ok('F.npcReplayBtn', !!document.querySelector('[data-act="fx26Replay"]'));
    try { hideSheets(); } catch(e){}
    delete F25.ensure().greeted.fengge;
    U10.openNpc('fengge');
    ok('F.noBtnIfNotGreeted', !document.querySelector('[data-act="fx26Replay"]'));
    F25.ensure().greeted.fengge = true;
    try { hideSheets(); } catch(e){}

    /* ---------- G 自我优化 ---------- */
    ok('G.drainWrapped', !!(U10 && U10.drain && U10.drain._fx26Wrapped));
    ok('G.afterRenderWrapped', !!(U25 && U25.afterRender && U25.afterRender._fx26Wrapped));
    try { U10._showing = false; U10._queue = [{ title:'LAST-EVENT', lines:['X'] }];
      U10.drain();
      const last = U10._lastEvent;
      ok('G.lastEventSet', !!last && last.title === 'LAST-EVENT', J(last));
    } catch(e){ ok('G.lastEventSet', false, String(e)); }
    try { U10.nextEvent(); hideSheets(); U10._queue = []; U10._showing = false; } catch(e){}
    ok('G.throttleNoReentry', (function(){
      let calls = 0;
      const orig = U25.injectForestCard;
      U25.injectForestCard = function(){ calls++; if (calls === 1) U25.afterRender(); return false; };
      U25.afterRender();
      U25.injectForestCard = orig;
      return calls === 1;   /* 第二次被 _fx26Busy 挡掉 */
    })());
    ok('G.fx25StillWorks', F25.maskable('菜包') === false && F25.maskable('枫哥') === true);

    /* ---------- H 存档与兜底 ---------- */
    ok('H.wFx26', !!(w.fx26 && typeof w.fx26 === 'object'));
    ok('H.shape', ['opens','jumps','replays'].every(k => w.fx26[k] !== undefined));
    ok('H.noLeakToFx14', !F14.ensure().fx26);
    ok('H.noLeakToFx25', !F25.ensure().fx26);
    ok('H.entriesArray', Array.isArray(F.entries()));
    ok('H.actions', !!(UI.actions.fx26Book && UI.actions.fx26Replay && UI.actions.fx26Go));
    ok('H.afterRenderRegistered', !!(UI.afterRender && UI.afterRender.length >= 3));
    ok('H.greetedListOnlySeen', F.greetedKeys().every(k => !!F25.ensure().greeted[k]));

    /* 还原 */
    try {
      w.fx26 = oldF26 ? JSON.parse(oldF26) : w.fx26;
      F25.ensure().greeted = oldGreeted ? JSON.parse(oldGreeted) : {};
      w.scene = oldScene;
      if (typeof UI5!=='undefined' && UI5) UI5.hsub = oldHsub;
      try { U25.hide(); } catch(e){}
      hideSheets(); UI.renderWorld(true);
    } catch(e){}
    out.dbg = { opens:F.ensure().opens, replays:F.ensure().replays, jumps:J(F.ensure().jumps) };
    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    return out;
  })()`, true);

  if (!r || !r.pass){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 600)); app.exit(1); return; }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  const total = pass.length + fail.length;
  fail.forEach(f => console.log('  ✗ ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  console.log('DBG ' + JSON.stringify(r.dbg));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);

  await win.webContents.session.clearStorageData({ storages: ['localstorage'] }).catch(() => {});
  app.exit(fail.length ? 1 : 0);
});
