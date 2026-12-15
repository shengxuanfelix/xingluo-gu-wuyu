/* =========================================================
   regression55.js —— FX5.5「读档加固 B1/B2/B3 + 常客来信」
   被测 data55 / world55 / ui55 / style55
   A 静态  B 挂载/硬表  C 三条证红 bug  D 来信  E 守恒  F UI  Z 控制台
   ---------------------------------------------------------
   验证契约（跑前写死）
   pass  hearts 夹到 [0,5] 整数 / 无效 follower 清掉 / exchange 跨天归零；
         letter 只读、同日幂等、确定性、金币结晶不动；
         包装链同时继承 _fx54Wrapped 与 _fx55Wrapped；硬断言表零变动。
   fail  任一证红路径复现 / 来信发钱 / 污染硬表 / 包装标记丢失 / 挂载错位。

   【隔离】开头清 localstorage + 快照真实存档 + save 置 no-op，收尾写回。
   【注意】本套由主理人统一在 Electron 全量门禁中执行；QA 侧只跑 node --check。
   _runall.sh 只认以 TOTAL= 开头的汇总行。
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg55' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m)
        && m.indexOf('[hook:') < 0 && m.indexOf('[load]') < 0)
      errors.push(m.slice(0, 300));
  });
  const snapKey = 'petfarm_save_v5';
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const pass = [], fail = [];
  const ok = (n, v, extra) => {
    if (v) pass.push(n);
    else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : ''));
  };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };

  /* ================= A 静态检查（Node 侧，不进 CDP） ================= */
  const html = read('index.html') || '', pkg = read('package.json') || '';
  const css = read('style55.css') || '';
  const d55 = read('js/data55.js') || '', w55 = read('js/world55.js') || '', u55 = read('js/ui55.js') || '';
  ok('A.fourFiles', ['js/data55.js', 'js/world55.js', 'js/ui55.js', 'style55.css']
    .every(f => fs.existsSync(path.join(__dirname, '..', f))));
  ok('A.cssDiscipline', css.length > 0 && !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  const cssLinks = html.match(/<link[^>]+href="[^"]+\.css"/g) || [];
  const lastCss = cssLinks.length ? cssLinks[cssLinks.length - 1] : '';
  ok('A.cssLast', html.indexOf('style54.css') < html.indexOf('style55.css') &&
     html.indexOf('style55.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style55.css"') >= 0);
  const idx = s => html.indexOf(s);
  ok('A.mountOrder', idx('js/data55.js') > 0 && idx('js/data55.js') < idx('js/core.js') &&
     idx('js/core.js') < idx('js/world55.js') && idx('js/world55.js') < idx('js/ui55.js') &&
     idx('js/ui55.js') < idx('js/boot.js') &&
     idx('js/world54.js') < idx('js/world55.js') && idx('js/ui54.js') < idx('js/ui55.js'),
     { data55: idx('js/data55.js'), core: idx('js/core.js'), world55: idx('js/world55.js'),
       ui55: idx('js/ui55.js'), boot: idx('js/boot.js') });
  ok('A.version', /FX55_VERSION\s*=\s*['"]5\.5\.0['"]/.test(d55));
  ok('A.cfgCoinZero', /coinGain\s*:\s*0/.test(d55));
  ok('A.zPrefixedSrc', /data-id="z:/.test(u55));
  const w55code = w55.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok('A.noCoreEdit', !/function\s+advanceDay/.test(w55code) && !/state\.day\s*\+\+/.test(w55code));

  /* ================= 快照 + no-op save（绝不碰真实存档） ================= */
  const savedSnap = await win.webContents.executeJavaScript(
    '(function(){try{return localStorage.getItem("' + snapKey + '")||null}catch(e){return null}})()');
  await win.webContents.executeJavaScript(
    '(function(){ window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){} })()');

  /* ================= B 挂载 / 契约 / 硬断言表 ================= */
  const B = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    const U = (typeof UI55!=='undefined') ? UI55 : null;
    const D = (typeof DATA!=='undefined') ? DATA : null;
    r.fx55 = !!F && ['ensure','cleanNpcHearts','cleanFollower','resetExchange','letter']
      .every(function(k){ return typeof F[k]==='function'; });
    r.ui55 = !!U;
    r.version = D ? D.FX55_VERSION : '';
    r.texts = !!(D && D.FX55_TEXTS && typeof D.FX55_TEXTS==='object');
    r.cfg = !!(D && D.FX55_CFG && typeof D.FX55_CFG==='object');
    r.letters = !!(D && Array.isArray(D.FX55_LETTERS) && D.FX55_LETTERS.length>0);
    r.cfgCoinZero = !!(D && D.FX55_CFG && D.FX55_CFG.coinGain===0);
    const S = (typeof sanitizeLoadedState!=='undefined') ? sanitizeLoadedState : null;
    r.wrap55 = !!(S && S._fx55Wrapped===true);
    r.wrap54 = !!(S && S._fx54Wrapped===true);
    r.hotClean = !!(typeof FX29!=='undefined' && !FX29.rollDay._fx55Wrapped) &&
                 !!(typeof UI!=='undefined' && !UI.renderWorld._fx55Wrapped);
    r.historyKept = !!(F && typeof F.cleanChickens!=='function') &&
                    !!(typeof FX54!=='undefined' && typeof FX54.recordLine==='function');
    r.hard = false;
    try{
      r.hard = !!D &&
        D.SCENES.length===25 && D.NPCS.length===20 && D.PERSONA_TOTAL===28 &&
        Object.keys(D.ITEMS).length===383 && D.collectTotal===294 &&
        D.ABYSS.cards.length===60 && D.DIVAS.length===8 &&
        D.DIVAS.reduce(function(s,d){return s+(d.events||[]).length},0)===35;
    }catch(e){ r.hardErr=String(e).slice(0,120); }
    return r;
  })()`);
  ok('B.modules', B.fx55 && B.ui55 && B.version === '5.5.0', B);
  ok('B.dataObjects', B.texts && B.cfg && B.letters, B);
  ok('B.cfgCoinZero', B.cfgCoinZero, B);
  ok('B.wrapChain', B.wrap55 && B.wrap54, B);
  ok('B.hotClean', B.hotClean, B);
  ok('B.historyKept', B.historyKept, B);
  ok('B.hardTables', B.hard, B);

  /* ================= C1 B1：npc.hearts 负数 → RangeError ================= */
  const C1 = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    if(!F || typeof sanitizeLoadedState!=='function'){ r.err='MISSING_FX55_OR_SANITIZE'; return r; }
    const STATE0 = JSON.parse(JSON.stringify(state));
    const nid = DATA.NPCS[0].id;
    function viaSanitize(v){
      const d = JSON.parse(JSON.stringify(STATE0));
      if(!d.world) d.world={};
      if(!d.world.npc) d.world.npc={};
      d.world.npc[nid] = Object.assign({}, d.world.npc[nid]||{}, { hearts:v });
      let out;
      try{ out = sanitizeLoadedState(d); }catch(e){ return {ERR:String(e).slice(0,120)}; }
      const rec = out && out.world && out.world.npc ? out.world.npc[nid] : null;
      return { h: rec ? rec.hearts : undefined };
    }
    try{
      r.neg  = viaSanitize(-1);
      r.high = viaSanitize(99);
      r.frac = viaSanitize(2.8);
      r.bad  = viaSanitize('x');
      r.bound= viaSanitize(5);
    }catch(e){ r.err=String(e).slice(0,160); }
    /* 还原干净 state（sanitize 会重置全局 state） */
    try{ sanitizeLoadedState(JSON.parse(JSON.stringify(STATE0))); }catch(e){}
    r.repeatSafe = [r.neg,r.high,r.frac,r.bad,r.bound].every(function(x){
      if(!x || !Number.isInteger(x.h) || x.h<0 || x.h>5) return false;
      try{ '♥'.repeat(x.h); return true; }catch(e){ return false; }
    });
    /* 内存直连：World.npc 上的脏值也要被 cleanNpcHearts 夹住 */
    try{
      const rec = World.npc(nid), bak = rec.hearts;
      rec.hearts = -1;
      F.cleanNpcHearts();
      r.directClamp = rec.hearts===0;
      let threw=false;
      try{ if(UI && UI.sceneRenderers && UI.sceneRenderers.town) UI.sceneRenderers.town(); }catch(e){ threw=true; }
      r.townOk = !threw && rec.hearts>=0;
      rec.hearts = bak;
    }catch(e){ r.directErr=String(e).slice(0,120); }
    return r;
  })()`);
  ok('C1.sanitizeNeg', C1.neg && C1.neg.h === 0, C1.neg);
  ok('C1.sanitizeHigh', C1.high && C1.high.h === 5, C1.high);
  ok('C1.sanitizeFraction', C1.frac && Number.isInteger(C1.frac.h) && C1.frac.h >= 0 && C1.frac.h <= 5, C1.frac);
  ok('C1.sanitizeJunk', C1.bad && Number.isInteger(C1.bad.h) && C1.bad.h >= 0 && C1.bad.h <= 5, C1.bad);
  ok('C1.boundaryKept', C1.bound && C1.bound.h === 5, C1.bound);
  ok('C1.repeatSafe', C1.repeatSafe === true, C1);
  ok('C1.directClamp', C1.directClamp === true, C1);
  ok('C1.townRender', C1.townOk === true, C1);

  /* ================= C2 B2：无效 follower → undefined.emoji ================= */
  const C2 = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    if(!F || typeof sanitizeLoadedState!=='function'){ r.err='MISSING_FX55_OR_SANITIZE'; return r; }
    const STATE0 = JSON.parse(JSON.stringify(state));
    const goodId = (DATA.BIRDS && DATA.BIRDS[0]) ? DATA.BIRDS[0].id : '';
    const valid = function(f){ return !f || !f.id || !!(DATA.BIRDS_BY_ID && DATA.BIRDS_BY_ID[f.id]); };
    function viaSanitize(follower){
      const d = JSON.parse(JSON.stringify(STATE0));
      if(!d.world) d.world={};
      d.world.aviary = Object.assign({}, d.world.aviary||{}, { follower:follower });
      let out;
      try{ out = sanitizeLoadedState(d); }catch(e){ return {ERR:String(e).slice(0,120)}; }
      const f = out && out.world && out.world.aviary ? out.world.aviary.follower : undefined;
      return { f:f, valid:valid(f) };
    }
    try{
      r.bad = viaSanitize({ id:'__bad_bird__', bond:5, name:'x' });
      if(goodId) r.good = viaSanitize({ id:goodId, bond:3, name:'ok' });
    }catch(e){ r.err=String(e).slice(0,160); }
    try{ sanitizeLoadedState(JSON.parse(JSON.stringify(STATE0))); }catch(e){}
    /* 内存直连 */
    try{
      const w = World.w();
      if(!w.aviary) w.aviary={};
      const bak = w.aviary.follower;
      w.aviary.follower = { id:'__bad_bird__', bond:5, name:'x' };
      F.cleanFollower();
      r.directCleared = valid(w.aviary.follower);
      let threw=false;
      try{ if(UI && UI.sections && UI.sections.bird) UI.sections.bird(); }catch(e){ threw=true; }
      try{ if(typeof updateBird==='function') updateBird(); }catch(e){ threw=true; }
      r.birdOk = !threw;
      if(goodId){
        w.aviary.follower = { id:goodId, bond:3, name:'ok' };
        F.cleanFollower();
        r.directGoodKept = !!(w.aviary.follower && w.aviary.follower.id===goodId);
      }
      w.aviary.follower = bak;
    }catch(e){ r.directErr=String(e).slice(0,120); }
    return r;
  })()`);
  ok('C2.sanitizeCleared', C2.bad && C2.bad.valid === true, C2.bad);
  ok('C2.sanitizeValidKept', !C2.good || C2.good.valid === true, C2.good);
  ok('C2.directCleared', C2.directCleared === true, C2);
  ok('C2.validKept', C2.directGoodKept === true, C2);
  ok('C2.birdRender', C2.birdOk === true, C2);

  /* ================= C3 B3：exchange 跨天终身 3 次 ================= */
  const C3 = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    if(!F || typeof advanceDay!=='function' || typeof Pets==='undefined' || typeof Pets.exchange!=='function'){
      r.err='MISSING_DEPS'; return r;
    }
    const STATE0 = JSON.parse(JSON.stringify(state));
    const w = World.w();
    const coins0 = state.coins;
    try{
      /* 单元：resetExchange 直接归零 */
      w.daily.exchange = 3;
      F.resetExchange();
      r.directReset = w.daily.exchange === 0;
    }catch(e){ r.resetErr=String(e).slice(0,120); }
    try{
      /* 集成：3 次封顶 */
      w.daily.exchange = 0;
      state.coins = 100000;
      for(let i=0;i<3;i++){ Pets.exchange(); }
      r.after3 = w.daily.exchange;
      state.coins = 100000;
      Pets.exchange();
      r.capBlocked = w.daily.exchange === 3;
      /* 生产路径真实跨天：advanceDay 内部 fire newDay */
      const beforeDay = Number(state.day)||1;
      advanceDay(true);
      r.dayAdvanced = state.day === beforeDay + 1;
      state.coins = 100000;
      Pets.exchange();
      r.afterNewDay = w.daily.exchange;
      r.resetOnNewDay = r.afterNewDay === 1;
      r.dayTracked = w.daily.day === state.day;
      state.coins = coins0;
    }catch(e){ r.integrationErr=String(e).slice(0,160); }
    /* 还原 */
    try{ sanitizeLoadedState(JSON.parse(JSON.stringify(STATE0))); }catch(e){}
    return r;
  })()`);
  ok('C3.directReset', C3.directReset === true, C3);
  ok('C3.cap3', C3.after3 === 3, C3);
  ok('C3.capBlocked', C3.capBlocked === true, C3);
  ok('C3.dayAdvanced', C3.dayAdvanced === true, C3);
  ok('C3.resetOnNewDay', C3.resetOnNewDay === true, C3);
  ok('C3.dayTracked', C3.dayTracked === true, C3);

  /* ================= D 常客来信：只读 / 同日幂等 / 确定性 ================= */
  const D = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    if(!F){ r.err='MISSING_FX55'; return r; }
    const STATE0 = JSON.parse(JSON.stringify(state));
    const w = World.w();
    const eco = function(){ return JSON.stringify({
      coins:state.coins, petCoins:w.petCoins, crystal:w.crystal, gems:w.gems,
      petFood:w.petFood, bank:w.bank && w.bank.coins
    }); };
    try{
      w.fx55 = {};
      state.day = 400;
      const eco0 = eco();
      const L1 = F.letter(), L2 = F.letter();
      r.shape = !!(L1 && typeof L1==='object' && typeof L1.title==='string' && L1.title.length>0 &&
                   typeof L1.body==='string' && L1.body.length>0 && Number.isInteger(L1.day));
      r.day = L1.day === 400;
      r.idem = JSON.stringify(L1) === JSON.stringify(L2);
      r.noCoin = state.coins === JSON.parse(eco0).coins;
      /* 确定性：清空载体后同一天仍应拿到同一封 */
      w.fx55 = {};
      const L3 = F.letter();
      r.deterministic = JSON.stringify(L1) === JSON.stringify(L3);
      /* 跨天 → day 跟随时钟；回到 400 → 同日仍幂等 */
      state.day = 401;
      const L4 = F.letter();
      r.nextDay = L4.day === 401;
      state.day = 400;
      const L5 = F.letter();
      r.sameDayRestore = JSON.stringify(L5) === JSON.stringify(L1);
      r.economyIntact = eco() === eco0;
    }catch(e){ r.err=String(e).slice(0,160); }
    try{ sanitizeLoadedState(JSON.parse(JSON.stringify(STATE0))); }catch(e){}
    return r;
  })()`);
  ok('D.shape', D.shape === true, D);
  ok('D.day', D.day === true, D);
  ok('D.sameDayIdempotent', D.idem === true, D);
  ok('D.coinZero', D.noCoin === true, D);
  ok('D.deterministic', D.deterministic === true, D);
  ok('D.nextDay', D.nextDay === true, D);
  ok('D.backSameDay', D.sameDayRestore === true, D);
  ok('D.economyConserved', D.economyIntact === true, D);

  /* ================= E 守恒：清洗 + 长跑不产币、不产 NaN ================= */
  const E = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const F = (typeof FX55!=='undefined') ? FX55 : null;
    if(!F){ r.err='MISSING_FX55'; return r; }
    const STATE0 = JSON.parse(JSON.stringify(state));
    const w = World.w();
    const coins0 = state.coins;
    const nid = DATA.NPCS[0].id;
    try{
      World.npc(nid).hearts = -7;
      w.aviary = w.aviary || {};
      w.aviary.follower = { id:'__bad__', bond:1, name:'x' };
      w.daily.exchange = 99;
      F.cleanNpcHearts(); F.cleanFollower(); F.resetExchange();
      r.cleanNoCoin = state.coins===coins0 && w.daily.exchange===0 &&
                      World.npc(nid).hearts>=0 && World.npc(nid).hearts<=5;
    }catch(e){ r.cleanErr=String(e).slice(0,120); }
    try{
      w.fx55 = {};
      let bad=0;
      for(let i=0;i<12;i++){ state.day=500+i; const L=F.letter(); if(!L || !Number.isFinite(L.day)) bad++; }
      r.longRun = bad===0 && state.coins===coins0;
      r.finite = Number.isFinite(state.day) && Number.isFinite(state.coins) &&
                 Number.isFinite(w.daily.exchange);
    }catch(e){ r.longErr=String(e).slice(0,120); }
    try{ sanitizeLoadedState(JSON.parse(JSON.stringify(STATE0))); }catch(e){}
    return r;
  })()`);
  ok('E.cleanNoEconomy', E.cleanNoCoin === true, E);
  ok('E.longRunNoEconomy', E.longRun === true, E);
  ok('E.allFinite', E.finite === true, E);

  /* ================= F UI55 可见性与 z: 前缀 ================= */
  const F2 = await win.webContents.executeJavaScript(`(function(){
    const r={};
    const U = (typeof UI55!=='undefined') ? UI55 : null;
    r.exists = !!U;
    if(U){
      const names = Object.keys(U).filter(function(k){
        return typeof U[k]==='function' && /card|html|panel/i.test(k) && !/patch|init|fold|open/i.test(k);
      });
      r.candidates = names;
      let html='';
      for(let i=0;i<names.length;i++){
        try{ const s=String(U[names[i]]()); if(s.indexOf('data-id=')>=0 || s.indexOf('z:')>=0){ html=s; break; } }catch(e){}
      }
      r.hasHtml = html.length>0;
      r.zPrefix = html.indexOf('data-id="z:')>=0;
      try{ const old=document.getElementById('fx55Sheet'); if(old && old.parentNode) old.parentNode.removeChild(old); }catch(e){}
    }
    return r;
  })()`);
  ok('F.ui55Exists', F2.exists === true, F2);
  ok('F.cardRenders', F2.hasHtml === true, F2);
  ok('F.zPrefix', F2.zPrefix === true, F2);

  /* ================= 收尾：写回真实存档快照 ================= */
  await win.webContents.executeJavaScript(`(function(){
    var snap=${JSON.stringify(savedSnap)};
    try{ if(snap!==null) localStorage.setItem('${snapKey}',snap); else localStorage.removeItem('${snapKey}'); }catch(e){}
  })()`);
  ok('Z.consoleClean', errors.length === 0, errors.slice(0, 5));

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) console.log('FAILED:\n' + fail.map(function(x){ return '  ✗ ' + x; }).join('\n'));
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
