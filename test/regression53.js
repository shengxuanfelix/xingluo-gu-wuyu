/* =========================================================
   regression53.js —— FX5.3「回响挑战 · 累进与遗物」
   被测 data53/world53/ui53/style53
   A 静态  B 挂载与包装  C 解锁门槛  D 累进与结晶  E 遗物与赌注
   F 坏档恢复  G 守恒  H 可见性
   ---------------------------------------------------------
   验证契约（跑前写死）
   pass  主线未通关不可解锁；通关后每环累进、结晶走 FX33、金币 0；
         专属遗物独立不进 ABYSS_RELICS；赌注真实影响 mod；
         坏档能取回；历史包装标记全继承；硬断言表不动；热路径不碰
   fail  未通关可进 / 同一天可重复刷环 / 金币变动 / 遗物污染硬表 /
         旧包装标记丢失 / 按钮裸 data-id / 结算重复发结晶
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg53' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m)
        && m.indexOf('[hook:') < 0)
      errors.push(m.slice(0, 300));
  });
  const snapKey = 'petfarm_save_v5';
  let savedSnap = null;
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* ---------------- A 静态 ---------------- */
  const html = read('index.html') || '', pkg = read('package.json') || '', css = read('style53.css') || '';
  const d53 = read('js/data53.js') || '', w53 = read('js/world53.js') || '', u53 = read('js/ui53.js') || '';
  ok('A.fourFiles', ['js/data53.js','js/world53.js','js/ui53.js','style53.css'].every(f => fs.existsSync(path.join(__dirname,'..',f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style51.css') < html.indexOf('style53.css') && html.indexOf('style53.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style53.css"') >= 0);
  ok('A.order', html.indexOf('js/data53.js') < html.indexOf('js/core.js') &&
     html.indexOf('js/world53.js') < html.indexOf('js/ui46.js') &&
     html.indexOf('js/ui53.js') < html.indexOf('js/boot.js'));
  ok('A.version', /FX53_VERSION\s*=\s*'5\.3\.0'/.test(d53));
  ok('A.coinZero', /coinGain:\s*0/.test(d53));
  ok('A.relicsIsolated', /FX53_RELICS/.test(d53) && !/ABYSS_RELICS\.push/.test(d53) && !/DATA\.ABYSS_RELICS\s*=/.test(w53));
  const w53code = w53.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok('A.noHotWrap', !/rollDay/.test(w53code) && !/endRun\s*=/.test(w53code));
  ok('A.prefixedIds', /data-id="z:/.test(u53) && !/data-id="(?!z:|'|'\s*\()/.test(u53));

  /* 保存真实存档快照，测试全程 no-op save */
  savedSnap = await win.webContents.executeJavaScript('(function(){try{return localStorage.getItem("'+snapKey+'")||null}catch(e){return null}})()');
  await win.webContents.executeJavaScript('(function(){ window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){} })()');

  /* ---------------- B 挂载与包装 ---------------- */
  const B = await win.webContents.executeJavaScript(`(function(){
    const r={};
    r.fx53 = typeof FX53!=='undefined' && typeof FX53.settle==='function';
    r.ui53 = typeof UI53!=='undefined' && typeof UI53.echoCard==='function';
    r.data = (typeof DATA!=='undefined' && DATA.FX53_VERSION)||'';
    r.current = (typeof DATA!=='undefined' && DATA.FX54_VERSION)||'';
    r.modWrapped = !!(typeof FX22!=='undefined' && FX22.mod._fx53Wrapped);
    r.finishWrapped = !!(typeof FX22!=='undefined' && FX22.finishHook._fx53Wrapped);
    r.historyKept = !!(typeof FX22!=='undefined' && FX22.finishHook._fx50Wrapped && FX22.finishHook._fx36Wrapped);
    r.hotClean = !!(typeof FX29!=='undefined' && !FX29.rollDay._fx53Wrapped) &&
                 !!(typeof UI!=='undefined' && !UI.renderWorld._fx53Wrapped);
    r.hard = (typeof DATA!=='undefined') &&
      DATA.SCENES.length===25 && DATA.NPCS.length===20 && DATA.PERSONA_TOTAL===28 &&
      Object.keys(DATA.ITEMS).length===383 && DATA.collectTotal===294 &&
      DATA.DIVAS.length===8 && DATA.DIVAS.reduce(function(s,d){return s+(d.events||[]).length},0)===35;
    return r;
  })()`);
  /* FX53 是历史层，锁自己的号；当前版本另由 FX54 断言 */
  ok('B.modules', B.fx53 && B.ui53 && B.data === '5.3.0' && B.current === '5.4.0', B);
  ok('B.wraps', B.modWrapped && B.finishWrapped, B);
  ok('B.historyKept', B.historyKept, B);
  ok('B.hotClean', B.hotClean, B);
  ok('B.hardTables', B.hard, B);

  /* ---------------- C 解锁门槛 ---------------- */
  const C = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53, w=World.w();
    /* 干净未通关态 */
    w.fx53={ring:0,best:0,relics:[],mode:false,bet:'',settled:false,day:0,crystalTotal:0,notices:[]};
    if(w.fx50) w.fx50.echo={clearedDay:0};
    try{ const a=FX14.abyss(); a.cleared=false; }catch(e){}
    r.lockedBefore = F.unlocked()===false;
    r.startDenied = F.start('steady').ok===false;
    /* 通关后解锁：先确保 fx50.echo 存在（清空 storage 后可能没有） */
    if(!w.fx50) w.fx50={};
    w.fx50.echo={clearedDay:7};
    r.unlockedAfter = F.unlocked()===true;
    return r;
  })()`);
  ok('C.lockedBeforeClear', C.lockedBefore, C);
  ok('C.startDeniedBefore', C.startDenied, C);
  ok('C.unlockedAfterClear', C.unlockedAfter, C);

  /* ---------------- D 累进与结晶 ---------------- */
  const D = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53; const w=World.w();
    const coins0 = state.coins;
    const C33 = (typeof FX33!=='undefined')?FX33:null;
    const cry0 = C33?C33.crystals():0;
    /* 第一环：开启 + 结算 */
    const s1=F.start('steady');
    r.startOk=s1.ok===true && s1.bet==='steady';
    const x1=F.settle(true);
    r.ring1=x1.ring===1 && x1.ok===true;
    r.crystal1=x1.crystal;
    r.crystalViaFx33=(C33?C33.crystals():0)-cry0===x1.crystal;
    r.coinsUnchanged=state.coins===coins0;
    /* 同日第二环被拦 */
    const s2=F.start('steady');
    r.dailyBlock=s2.ok===false;
    /* 换一天推进到第二环，赌注往深处 */
    try{ state.day = (Number(state.day)||1)+1; }catch(e){}
    const s3=F.start('deep');
    r.startDeep=s3.ok===true && s3.bet==='deep';
    const x2=F.settle(true);
    r.ring2=x2.ring===2;
    r.deepMoreCrystal=x2.crystal>x1.crystal;
    /* 结算幂等：mode 已清，再 settle 应跳过 */
    const dup=F.settle(true);
    r.settleIdempotent=dup.skipped===true;
    /* 失败不推进 */
    try{ state.day=(Number(state.day)||1)+1; }catch(e){}
    F.start('steady'); const lose=F.settle(false);
    r.loseNoAdvance=lose.ok===false && F.ensure().ring===2;
    return r;
  })()`);
  ok('D.startOk', D.startOk, D);
  ok('D.ring1', D.ring1, D);
  ok('D.crystalPositive', D.crystal1 > 0, D.crystal1);
  ok('D.crystalViaFx33', D.crystalViaFx33, D);
  ok('D.coinsUnchanged', D.coinsUnchanged, D);
  ok('D.dailyBlock', D.dailyBlock, D);
  ok('D.startDeep', D.startDeep, D);
  ok('D.ring2', D.ring2, D);
  ok('D.deepMoreCrystal', D.deepMoreCrystal, D);
  ok('D.settleIdempotent', D.settleIdempotent, D);
  ok('D.loseNoAdvance', D.loseNoAdvance, D);

  /* ---------------- D2 满环拒绝与遗物加成（FX5.4 修复，防回归） ---------------- */
  const D2 = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53, w=World.w();
    const snap = JSON.parse(JSON.stringify(w.fx53||{}));
    const daySnap = state.day;
    function reset(){ w.fx53={ring:0,best:0,relics:[],mode:false,bet:'',settled:false,day:0,crystalTotal:0,notices:[]}; }
    /* 满环后 start 必须拒绝 */
    reset(); w.fx53.ring=5;
    r.fullStartDenied = F.start('steady').ok===false;
    /* 绕过 start 直接 settle 也不发资源（只读回执） */
    w.fx53.mode=true; w.fx53.settled=false;
    const c0=FX33.crystals();
    const x=F.settle(true);
    r.fullSettleNoCrystal = (FX33.crystals()-c0)===0 && !x.crystal && (x.done===true || x.skipped===true);
    /* 第5件遗物 crystalBonus 首次满环就生效：
       ring4→5 首次结算时第5件入列，gain 应为 28+2=30（修复前是 28） */
    w.fx53={ring:4,best:4,relics:['ring_lantern','ring_iron','ring_whet','ring_canteen'],
            mode:true,bet:'steady',settled:false,day:0,crystalTotal:0,notices:[]};
    const b=FX33.crystals(); F.settle(true);
    const firstGain=FX33.crystals()-b;
    r.bonusFirstTime = firstGain===30;
    r.bonusGain=firstGain;
    /* 悬挂态自愈：mode=true 但 bet 无效 → ensure 清成 false，普通局不误推进 */
    w.fx53={ring:1,best:1,relics:[],mode:true,bet:'',settled:false,day:0,crystalTotal:0,notices:[]};
    F.ensure();
    r.danglingCleared = w.fx53.mode===false && w.fx53.settled===true;
    /* 每日锁：同一天二次结算发不出资源 */
    w.fx53={ring:2,best:2,relics:[],mode:true,bet:'steady',settled:false,day:F.day(),crystalTotal:0,notices:[]};
    const c1=FX33.crystals(); const x2=F.settle(true);
    r.dailyGuard = (FX33.crystals()-c1)===0 && x2.done===true;
    /* 还原进入本段时的状态，避免污染后续 E 段 */
    w.fx53 = snap; state.day = daySnap;
    return r;
  })()`);
  ok('D2.fullStartDenied', D2.fullStartDenied, D2);
  ok('D2.fullSettleNoCrystal', D2.fullSettleNoCrystal, D2);
  ok('D2.bonusFirstTime', D2.bonusFirstTime, D2);
  ok('D2.danglingCleared', D2.danglingCleared, D2);
  ok('D2.dailyGuard', D2.dailyGuard, D2);

  /* ---------------- E 遗物与赌注 ---------------- */
  const E = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53; const D=DATA;
    r.ringRelease=F.ensure().ring>=2;
    r.relicsUnlocked=F.ensure().relics.length>=2;
    r.noAbyssPollution=(D.FX53_RELICS||[]).every(x=>(D.ABYSS_RELICS||[]).every(y=>y.id!==x.id));
    /* 赌注真实影响 mod：回响局 mod 的倍率应 > 非回响局 */
    try{
      F.ensure().mode=false; const m0=FX22.mod();
      F.ensure().mode=true; F.ensure().bet='deep';
      const m1=FX22.mod();
      r.modDeep=m1.hpMul>m0.hpMul && m1.dmgMul>m0.dmgMul;
      F.ensure().bet='listen'; const m2=FX22.mod();
      r.modListen=m2.nodes>=m0.nodes;
      F.ensure().mode=false;
    }catch(e){ r.modErr=String(e).slice(0,80); }
    return r;
  })()`);
  ok('E.relicsUnlocked', E.relicsUnlocked, E);
  ok('E.noAbyssPollution', E.noAbyssPollution, E);
  ok('E.modDeep', E.modDeep, E);
  ok('E.modListen', E.modListen, E);

  /* ---------------- F 坏档恢复 ---------------- */
  const Fx = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53; const key='petfarm_save_v5';
    try{ localStorage.removeItem(key+'.broken'); }catch(e){}
    r.noneWhenEmpty=F.brokenRaw()==='' && F.restoreBroken().ok===false;
    try{ localStorage.setItem(key+'.broken', JSON.stringify({v:6,day:9,coins:77,plots:[{}]})); }catch(e){}
    r.hasRaw=F.brokenRaw().length>0;
    /* 不真的 reload：只验写回 */
    try{ localStorage.setItem(key, JSON.stringify({v:6,day:1,coins:1,plots:[{}]})); }catch(e){}
    const rr=F.restoreBroken();
    r.restored=rr.ok===true;
    let back=null; try{ back=JSON.parse(localStorage.getItem(key)||'{}'); }catch(e){}
    r.dayRestored=back && back.day===9;
    try{ localStorage.removeItem(key+'.broken'); }catch(e){}
    return r;
  })()`);
  ok('F.noneWhenEmpty', Fx.noneWhenEmpty, Fx);
  ok('F.hasRaw', Fx.hasRaw, Fx);
  ok('F.restored', Fx.restored, Fx);
  ok('F.dayRestored', Fx.dayRestored, Fx);

  /* ---------------- G 守恒 ---------------- */
  const G = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX53, D=DATA, w=World.w();
    r.allFinite=isFinite(F.ensure().ring)&&isFinite(F.ensure().crystalTotal)&&isFinite(F.ensure().best);
    r.relicsUnique=(function(){const a=F.ensure().relics;return new Set(a).size===a.length;})();
    r.ringCap=F.ensure().ring<=D.FX53_CFG.maxRing;
    r.noCoinKey=!/state\.coins\s*[+\-]?=/.test(String(F.settle));
    return r;
  })()`);
  ok('G.allFinite', G.allFinite, G);
  ok('G.relicsUnique', G.relicsUnique, G);
  ok('G.ringCap', G.ringCap, G);
  ok('G.noCoinMutation', G.noCoinKey, G);

  /* ---------------- H 可见性 ---------------- */
  const H = await win.webContents.executeJavaScript(`(function(){
    const r={};
    try{
      UI.actions.fx53Open('z:open');
      r.sheetOpened=!!document.getElementById('fx53Sheet');
      const bets=document.querySelectorAll('#fx53Sheet .fx53-bet');
      r.threeBets=bets.length===3;
      UI.actions.fx53Fold();
      r.sheetFolded=!document.getElementById('fx53Sheet');
      const prep=(typeof UI22!=='undefined'&&UI22.prepCard)?String(UI22.prepCard()):'';
      r.cardInPrep=prep.indexOf('fx53-card')>=0;
      r.cardPrefixed=prep.indexOf('data-id="z:')>=0;
    }catch(e){ r.err=String(e).slice(0,120); }
    return r;
  })()`);
  ok('H.sheetOpened', H.sheetOpened, H);
  ok('H.threeBets', H.threeBets, H);
  ok('H.sheetFolded', H.sheetFolded, H);
  ok('H.cardInPrep', H.cardInPrep, H);
  ok('H.cardPrefixed', H.cardPrefixed, H);

  /* 收尾：同一同步块写回真实存档快照，绝不留下测试污染 */
  await win.webContents.executeJavaScript(`(function(){
    var snap=${JSON.stringify(savedSnap)};
    try{ if(snap!==null) localStorage.setItem('${snapKey}',snap); else localStorage.removeItem('${snapKey}'); }catch(e){}
  })()`);

  ok('Z.consoleClean', errors.length === 0, errors.slice(0,5));
  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) console.log('FAILED:\n' + fail.join('\n'));
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
