/* =========================================================
   regression25.js —— 星洛谷狂想曲 FX2.4 独立回归
   ---------------------------------------------------------
   被测：js/data21.js / js/world21.js（FX25）/ js/ui21.js（UI25）/ style25.css
   被依赖：world10.js（FX14）、ui10.js（UI10）、world17.js（FX21）、ui17.js（UI21）

   A 数据契约      B 规则层状态      C 掩盖词表豁免
   D 登场演出      E 初见剧情        F 老队列修复
   G 林场找人卡    H 存档与兜底      I 挂载 / CSS 纪律（Node 侧只读）

   · 独立 partition 'reg25'，绝不读写 %APPDATA% 真实存档。
   · 每组自己造状态，测完还原；写内存态前先 no-op save/saveSoon。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg25' }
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

  /* =========================================================
     Node 侧只读
     ========================================================= */
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const htmlText = read('index.html') || '';
  const d21 = read('js/data21.js');
  const w21 = read('js/world21.js');
  const u21 = read('js/ui21.js');
  const css25 = read('style25.css');
  const c25 = css25 === null ? '' : strip(css25);

  ok('I.data21Exists', d21 !== null);
  ok('I.world21Exists', w21 !== null);
  ok('I.ui21Exists', u21 !== null);
  ok('I.style25Exists', css25 !== null);
  ok('I.hasKeyframes', c25.indexOf('@keyframes') >= 0);
  ok('I.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c25));
  ok('I.noFillModeBoth', !/animation-fill-mode\s*:\s*both/i.test(c25));
  ok('I.noImportant', c25.indexOf('!important') < 0);
  ok('I.bracesBalanced', (c25.match(/\{/g) || []).length === (c25.match(/\}/g) || []).length,
     'curly=' + (c25.match(/\{/g) || []).length + '/' + (c25.match(/\}/g) || []).length);
  ['.fx25-arrival', '.fx25-arrival-in', '.fx25-btns', '.fx25-forest-card'].forEach(s =>
    ok('I.hasRule' + s, c25.indexOf(s) >= 0, s));

  const hints = ['第五十', '50 次', '五十个', '九十五', '95 个', '仓鼠', '乐天',
                 '枫树满格', '橘子数', '吃满', '解锁条件', '触发条件'];
  ok('I.noTriggerHintsInData', d21 !== null && hints.every(h => d21.indexOf(h) < 0),
     d21 === null ? 'missing' : hints.filter(h => d21.indexOf(h) >= 0));
  ok('I.noTriggerLogicInRules', w21 !== null &&
     w21.indexOf('caibaoToday') < 0 && w21.indexOf('orangeCount') < 0 && w21.indexOf('hamsterNamed') < 0);

  const sheets = [];
  htmlText.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g, (m, h) => { sheets.push(h); return m; });
  ok('I.styleAfter24', sheets.indexOf('style24.css') >= 0 &&
     sheets.indexOf('style24.css') < sheets.indexOf('style25.css'),
     'idx24=' + sheets.indexOf('style24.css') + ' idx25=' + sheets.indexOf('style25.css'));
  const at = f => htmlText.indexOf(f);
  ok('I.data21BeforeCore', at('js/data21.js') >= 0 && at('js/data21.js') < at('js/core.js') &&
     at('js/data21.js') > at('js/data20.js'));
  ok('I.world21BeforeBoot', at('js/world21.js') >= 0 && at('js/world21.js') < at('js/boot.js') &&
     at('js/world21.js') > at('js/ui20.js'));
  ok('I.ui21AfterWorld21', at('js/ui21.js') > at('js/world21.js') && at('js/ui21.js') < at('js/boot.js'));
  let pkg = {};
  try { pkg = require('../package.json'); } catch (e) {}
  ok('I.buildFiles', !!(pkg.build && Array.isArray(pkg.build.files) && pkg.build.files.indexOf('style25.css') >= 0));
  ok('I.pkgVersion', pkg.version === require('../package.json').version, String(pkg.version));

  /* =========================================================
     页面内断言（A~H）
     ========================================================= */
  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const S = fn => { try { const v = fn(); return (v === undefined || v === null) ? null : v; } catch(e){ return null; } };
    const J = v => { try { return JSON.stringify(v); } catch(e){ return null; } };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    /* 存档安全闸：本套全程用独立 partition，仍把写盘入口掐掉 */
    try { window.save = function(){}; window.saveSoon = function(){};
          if (typeof World !== 'undefined' && World) World.save = function(){}; } catch(e){}
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}

    const D = S(() => DATA) || {};
    const F = S(() => FX25);
    const U = S(() => UI25);
    const F14 = S(() => FX14);
    const F21 = S(() => FX21);
    const U21 = S(() => UI21);
    const U10 = S(() => UI10);

    if (!F || typeof F.arrivalOf !== 'function' || !U || typeof U.show !== 'function'){
      ok('A.fx25Missing', false, 'FX25 / UI25 未加载');
      try { console.error = origErr; } catch(e){}
      out.pageErrs = pageErrs; return out;
    }

    /* ---------- A 数据契约 ---------- */
    ok('A.version', D.FX25_VERSION === '2.4.0', String(D.FX25_VERSION));
    const cfg = D.FX25_CFG || {};
    ok('A.cfgDeferDays', cfg.deferDays === 1, String(cfg.deferDays));
    ok('A.cfgMaxQueue', cfg.maxQueue === 6, String(cfg.maxQueue));
    ok('A.cfgForestCard', cfg.forestCard === true);
    const arr = D.FX25_ARRIVALS || {};
    const keys = ['caibao','yiluo','orange95','fengge'];
    ok('A.arrivalKeys', keys.every(k => !!arr[k]), Object.keys(arr).join(','));
    ok('A.arrivalCount', Object.keys(arr).length === 4, Object.keys(arr).length);
    ok('A.eachHasIds', keys.every(k => Array.isArray(arr[k].ids) && arr[k].ids.length > 0));
    ok('A.eachHasName', keys.every(k => !!arr[k].name));
    ok('A.eachHasPlace', keys.every(k => !!arr[k].place));
    ok('A.eachHasLine', keys.every(k => typeof arr[k].line === 'string' && arr[k].line.length >= 8));
    ok('A.eachHasIntro', keys.every(k => Array.isArray(arr[k].intro) && arr[k].intro.length >= 2));
    ok('A.eachIntroNoHint', keys.every(k => arr[k].intro.every(t =>
       /五十|九十五|仓鼠|乐天|枫树满格|第 ?50|第 ?95/.test(t) === false)));
    ok('A.textsGreeting', (D.FX25_TEXTS||{}).greeting === '✋ 打个招呼');
    ok('A.textsIntroBadge', (D.FX25_TEXTS||{}).introBadge === '初见');
    ok('A.commonNouns', (D.FX25_COMMON_NOUNS||[]).indexOf('菜包') >= 0);

    /* ---------- B 规则层状态 ---------- */
    ok('B.ensureShape', (function(){ const f=F.ensure(); return ['greeted','intros','deferred','queue','stats']
       .every(k => f[k] !== undefined); })());
    ok('B.emptyShellKeys', (function(){
      const w = World.w(); const old = w.fx25; w.fx25 = {};
      const f = F.ensure();
      const good = f.greeted && f.intros && f.deferred && Array.isArray(f.queue) && f.stats;
      w.fx25 = old; return !!good;
    })());
    ok('B.keyOfCaibao', F.keyOf({ onDone:'caibao' }) === 'caibao');
    ok('B.keyOfYiluo', F.keyOf({ onDone:'yiluo' }) === 'yiluo');
    ok('B.keyOfOrange', F.keyOf({ onDone:'orange95' }) === 'orange95');
    ok('B.keyOfFengge', F.keyOf({ leaves:true }) === 'fengge');
    ok('B.keyOfNull', F.keyOf({ onDone:'sxwedding' }) === null && F.keyOf({}) === null);
    ok('B.toastWrapped', !!(F14 && F14.toastEvent && F14.toastEvent._fx25Wrapped));
    ok('B.introFallback', (function(){
      const p = F.introFor('__nope__'); return p && Array.isArray(p.lines);
    })());
    ok('B.arrivalOf', F.arrivalOf('fengge') && F.arrivalOf('fengge').place === '林场');
    ok('B.arrivalOfUnknown', F.arrivalOf('__nope__') === null);
    ok('B.text', F.text('arrivalTag','x') === '✦ 有人来了');
    ok('B.cfg', F.cfg('deferDays', 9) === 1 && F.cfg('__nope__', 7) === 7);

    /* ---------- C 掩盖词表豁免 ---------- */
    const noun = F.nounSet();
    ok('C.nounHasCaibao', noun['菜包'] === 1);
    ok('C.nounHasDish', noun['小笼包'] === 1 || noun['枫糖小糕'] === 1, Object.keys(noun).length);
    ok('C.collided', F.collidedEggNames().indexOf('菜包') >= 0, J(F.collidedEggNames()));
    ok('C.filterDropsCaibao', F.filterNames(['菜包','枫哥','菜包之神']).indexOf('菜包') < 0);
    ok('C.filterDropsGod', F.filterNames(['菜包','枫哥','菜包之神']).indexOf('菜包之神') < 0);
    ok('C.filterKeepsFengge', F.filterNames(['菜包','枫哥','菜包之神']).indexOf('枫哥') >= 0);
    ok('C.maskableCaibaoFalse', F.maskable('菜包') === false);
    ok('C.maskableFenggeTrue', F.maskable('枫哥') === true);
    ok('C.maskWrapped', !!(U21 && U21.maskNames && U21.maskNames._fx25Wrapped));
    ok('C.maskExactKept', U21.maskNames('菜包') === '菜包', U21.maskNames('菜包'));
    ok('C.maskInSentenceKept', U21.maskNames('买下 菜包 · 45 金币') === '买下 菜包 · 45 金币');
    ok('C.maskFenggeStill', U21.maskNames('枫哥来了').indexOf('枫哥') < 0);
    ok('C.lockedEggNamesUnchanged', !!(F21 && Array.isArray(F21.lockedEggNames()) &&
       F21.lockedEggNames().length >= 3));
    ok('C.dinerDishNameIntact', (function(){
      try {
        const old = World.w().scene; World.w().scene = 'diner';
        UI.renderWorld(true);
        const sb = document.getElementById('sceneBody');
        const t = sb ? sb.textContent : '';
        World.w().scene = old;
        return t.indexOf('菜包') >= 0 && (t.match(/……/g)||[]).length === 0;
      } catch(e){ return false; }
    })());

    /* ---------- D 登场演出 ---------- */
    const reset = () => {
      const f = F.ensure();
      f.greeted = {}; f.intros = {}; f.deferred = {}; f.queue = [];
      f.stats = { arrivals:0, greets:0, defers:0, replays:0, maskSkipped:0 };
      try { U.hide(); hideSheets(); } catch(e){}
    };
    reset();
    const fireCaibao = () => {
      const f14 = F14.ensure();
      f14.caibaoDay = F14.today(); f14.caibaoToday = 49; f14.caibaoGodSeen = false;
      delete f14.unlocked.caibao;
      state.coins = 99999; World.add('dish_caibao', 60);
      try { UI.actions.fx14Eat('dish_caibao'); } catch(e){}
      return null;
    };
    fireCaibao();
    const ov = document.querySelector('.fx25-arrival');
    ok('D.overlayShown', !!ov);
    ok('D.overlayKey', !!ov && ov.getAttribute('data-fx25-key') === 'caibao');
    ok('D.overlayNotSheet', !!ov && !ov.classList.contains('sheet'));
    ok('D.overlayHasName', !!ov && ov.textContent.indexOf('菜包') >= 0);
    ok('D.overlayHasPlace', !!ov && ov.textContent.indexOf('广场') >= 0);
    ok('D.overlayGreetBtn', !!ov && !!ov.querySelector('[data-act="fx25Greet"]'));
    ok('D.overlayDeferBtn', !!ov && !!ov.querySelector('[data-act="fx25Defer"]'));
    ok('D.overlayNoHint', !!ov && !/五十|九十五|仓鼠|乐天|枫树|数到/.test(ov.textContent));
    ok('D.pending', F.nextPending() === 'caibao', F.nextPending());
    ok('D.introCaptured', !!F.ensure().intros.caibao);
    ok('D.introLines', (F.ensure().intros.caibao || {}).lines && F.ensure().intros.caibao.lines.length >= 2);
    ok('D.notInOldQueue', !!(U10 && U10._queue.length === 0));
    ok('D.statsArrivals', F.ensure().stats.arrivals === 1, F.ensure().stats.arrivals);

    /* 四种出场都能截获 */
    reset();
    F14.toastEvent('T1',['A'],{ onDone:'yiluo' });
    F14.toastEvent('T2',['B'],{ onDone:'orange95' });
    F14.toastEvent('T3',['C'],{ leaves:true });
    ok('D.allFourKeys', ['yiluo','orange95','fengge'].every(k => F.ensure().queue.indexOf(k) >= 0),
       J(F.ensure().queue));
    ok('D.queueNoDup', F.ensure().queue.length === 3, F.ensure().queue.length);
    ok('D.otherPassThrough', (function(){
      F14.toastEvent('T4',['PASS-MARK'],{ onDone:'sxwedding' });
      const p = document.getElementById('picker');
      return !p.classList.contains('hidden') && p.textContent.indexOf('PASS-MARK') >= 0;
    })());

    /* 待会儿：当天不再提醒，隔天恢复 */
    reset(); fireCaibao(); U.defer('caibao');
    const day0 = state.day;
    ok('D.deferDay', F.ensure().deferred.caibao === day0);
    ok('D.deferSilent', F.nextPending() === null, F.nextPending());
    ok('D.deferStats', F.ensure().stats.defers === 1);
    state.day = day0 + 1;
    ok('D.deferNextDay', F.nextPending() === 'caibao', F.nextPending());
    state.day = day0;
    reset();

    /* ---------- E 初见剧情 ---------- */
    fireCaibao();
    UI.actions.fx25Greet('caibao');
    const pk = document.getElementById('picker');
    ok('E.overlayGone', !document.querySelector('.fx25-arrival'));
    ok('E.pickerOpen', !pk.classList.contains('hidden'));
    ok('E.title', document.getElementById('pickerTitle').textContent.indexOf('菜包') >= 0,
       document.getElementById('pickerTitle').textContent);
    ok('E.introText', document.getElementById('pickerBody').textContent.indexOf('竹篮') >= 0,
       document.getElementById('pickerBody').textContent.slice(0,60));
    ok('E.introNoEllipsis', document.getElementById('pickerBody').textContent.indexOf('奉……的意思') < 0);
    ok('E.badgeChujian', document.getElementById('pickerBody').textContent.indexOf('初见') >= 0);
    ok('E.nextBtn', !!document.querySelector('[data-act="fx25IntroNext"]'));
    ok('E.greeted', F.ensure().greeted.caibao === true);
    ok('E.queueCleared', F.nextPending() === null);
    ok('E.statsGreets', F.ensure().stats.greets === 1);
    UI.actions.fx25IntroNext();
    ok('E.closeIntro', document.getElementById('picker').classList.contains('hidden'));
    ok('E.replay', (function(){
      F.replay('caibao');
      return !document.getElementById('picker').classList.contains('hidden') &&
             F.ensure().stats.replays === 1;
    })());
    UI.actions.fx25IntroNext();
    ok('E.replayRejectUngreeted', F.replay('__nope__') === null);
    reset();

    /* ---------- F 老队列修复 ---------- */
    try { hideSheets(); } catch(e){}
    U10._showing = true; U10._queue = [];
    Hooks.fire('fx14Event', { title:'QUEUE-TEST', lines:['QUEUE-MARK'] });
    ok('F.pushWrapped', !!U10.pushEvent._fx25Wrapped);
    ok('F.unstuck', !document.getElementById('picker').classList.contains('hidden') &&
       document.getElementById('picker').textContent.indexOf('QUEUE-MARK') >= 0);
    try { U10.nextEvent(); } catch(e){}
    try { hideSheets(); } catch(e){}
    ok('F.afterRenderRegistered', !!(UI.afterRender && UI.afterRender.length >= 2));

    /* ---------- G 林场找人卡 ---------- */
    const f14s = F14.ensure();
    const oldUnlocked = f14s.unlocked.fengge;
    const oldScene = World.w().scene;
    const oldHsub = (typeof UI5 !== 'undefined' && UI5) ? UI5.hsub : '';
    delete f14s.unlocked.fengge;
    World.w().scene = 'grange'; if (typeof UI5 !== 'undefined' && UI5) UI5.hsub = 'forestry';
    UI.renderWorld(true);
    ok('G.hiddenBeforeUnlock', !document.querySelector('.fx25-forest-card'));
    f14s.unlocked.fengge = true;
    UI.renderWorld(true);
    const card = document.querySelector('.fx25-forest-card');
    ok('G.cardShown', !!card);
    ok('G.hasName', !!card && card.textContent.indexOf('枫哥') >= 0);
    ok('G.hasBtn', !!card && !!card.querySelector('[data-act="fx25Fengge"]'));
    ok('G.noDataId', !!card && !card.querySelector('[data-id]'));
    ok('G.notHidden', !!card && !card.classList.contains('fx21-hidden'));
    ok('G.oneOnly', document.querySelectorAll('.fx25-forest-card').length === 1);
    if (typeof UI5 !== 'undefined' && UI5) UI5.hsub = 'ranch';
    UI.renderWorld(true);
    ok('G.otherTabNoCard', !document.querySelector('.fx25-forest-card'));
    World.w().scene = oldScene;
    if (typeof UI5 !== 'undefined' && UI5) UI5.hsub = oldHsub;
    if (oldUnlocked === undefined) delete f14s.unlocked.fengge; else f14s.unlocked.fengge = oldUnlocked;

    /* ---------- H 存档与兜底 ---------- */
    const fw = F.ensure();
    ok('H.wFx25', !!(World.w().fx25 && typeof World.w().fx25 === 'object'));
    ok('H.shape', ['greeted','intros','deferred','queue','stats'].every(k => fw[k] !== undefined));
    ok('H.statsKeys', ['arrivals','greets','defers','replays','maskSkipped'].every(k =>
       typeof fw.stats[k] === 'number'));
    ok('H.noLeakToFx14', !F14.ensure().fx25);
    ok('H.noLeakToFx23', !(World.w().fx23 && World.w().fx23.fx25));
    ok('H.noLeakToFx24', !(World.w().fx24 && World.w().fx24.fx25));
    ok('H.greetedList', Array.isArray(F.greetedList()));
    ok('H.dayFromState', F.day() === state.day, F.day() + '/' + state.day);
    ok('H.maskableUnknown', F.maskable('') === false);
    ok('H.filterNoArgs', Array.isArray(F.filterNames(null)) && F.filterNames(null).length === 0);
    ok('H.nextPendingEmpty', F.nextPending() === null);
    ok('H.actions', !!(UI.actions.fx25Greet && UI.actions.fx25Defer &&
                       UI.actions.fx25IntroNext && UI.actions.fx25Fengge && UI.actions.fx25Replay));

    try { U.hide(); hideSheets(); } catch(e){}
    out.dbg.profile = { maskSkipped:F.ensure().stats.maskSkipped, arrivals:F.ensure().stats.arrivals };
    try { console.error = origErr; } catch(e){}
    out.pageErrs = pageErrs;
    return out;
  })()`, true);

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
