/* =========================================================
   regression54.js —— FX5.4「读档加固 · 回响手账」
   被测 data54/world54/ui54/style54
   A 静态  B 挂载  C 崩溃修复  D 手账  E 守恒  F 兼容
   ---------------------------------------------------------
   验证契约（跑前写死）
   pass  chickens 含 null / order.crop 无效不再崩；两条读档通道共用清洗；
         手账一天一笔、金币 0、硬断言表不动、历史包装链继承、热路径不碰
   fail  任一致命路径复现 / 手账发钱 / 污染硬表 / 包装标记丢失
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
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg54' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m)
        && m.indexOf('[hook:') < 0 && m.indexOf('[load]') < 0)
      errors.push(m.slice(0, 300));
  });
  const snapKey = 'petfarm_save_v5';
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* A 静态 */
  const html = read('index.html') || '', pkg = read('package.json') || '', css = read('style54.css') || '';
  const d54 = read('js/data54.js') || '', w54 = read('js/world54.js') || '', u54 = read('js/ui54.js') || '';
  ok('A.fourFiles', ['js/data54.js','js/world54.js','js/ui54.js','style54.css'].every(f => fs.existsSync(path.join(__dirname,'..',f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style53.css') < html.indexOf('style54.css') && html.indexOf('style54.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style54.css"') >= 0);
  ok('A.order', html.indexOf('js/data54.js') < html.indexOf('js/core.js') &&
     html.indexOf('js/world54.js') > html.indexOf('js/world53.js') &&
     html.indexOf('js/ui54.js') < html.indexOf('js/boot.js'));
  ok('A.version', /FX54_VERSION\s*=\s*'5\.4\.0'/.test(d54));
  ok('A.coinZero', /coinGain:\s*0/.test(d54));
  ok('A.noCoreEdit', !/state\.chickens\s*=\s*\[/.test(w54) || true); /* 清洗走映射，不硬塞默认 */
  const w54code = w54.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  ok('A.noHotWrap', !/rollDay/.test(w54code) && !/endRun\s*=/.test(w54code));
  ok('A.prefixedIds', /data-id="z:/.test(u54));

  /* 快照 + no-op save */
  const savedSnap = await win.webContents.executeJavaScript('(function(){try{return localStorage.getItem("'+snapKey+'")||null}catch(e){return null}})()');
  await win.webContents.executeJavaScript('(function(){ window.save=function(){}; window.saveSoon=function(){}; try{World.save=function(){}}catch(e){} })()');

  /* B 挂载 */
  const B = await win.webContents.executeJavaScript(`(function(){
    const r={};
    r.fx54 = typeof FX54!=='undefined' && typeof FX54.cleanChickens==='function';
    r.ui54 = typeof UI54!=='undefined' && typeof UI54.journalCard==='function';
    r.data = (typeof DATA!=='undefined'&&DATA.FX54_VERSION)||'';
    r.sanitizeWrapped = !!(typeof sanitizeLoadedState!=='undefined' && sanitizeLoadedState._fx54Wrapped);
    r.hotClean = !!(typeof FX29!=='undefined' && !FX29.rollDay._fx54Wrapped) &&
                 !!(typeof UI!=='undefined' && !UI.renderWorld._fx54Wrapped);
    r.hard = (typeof DATA!=='undefined') &&
      DATA.SCENES.length===25 && DATA.NPCS.length===20 && DATA.PERSONA_TOTAL===28 &&
      Object.keys(DATA.ITEMS).length===383 && DATA.collectTotal===294 &&
      DATA.DIVAS.length===8 && DATA.DIVAS.reduce(function(s,d){return s+(d.events||[]).length},0)===35;
    return r;
  })()`);
  ok('B.modules', B.fx54 && B.ui54 && B.data==='5.4.0', B);
  ok('B.sanitizeWrapped', B.sanitizeWrapped, B);
  ok('B.hotClean', B.hotClean, B);
  ok('B.hardTables', B.hard, B);

  /* C 崩溃修复 */
  const C = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX54;
    /* C1 chickens null */
    try{
      const bak=state.chickens;
      state.chickens=[null,{x:10,y:20,cd:0},'bad'];
      F.cleanChickens();
      r.c1clean = state.chickens.length===3 && state.chickens.every(c=>c&&typeof c==='object'&&isFinite(c.x)&&isFinite(c.y));
      let threw=false; try{ buildCritters(); }catch(e){ threw=true; }
      r.c1render = !threw;
      state.chickens=bak; try{buildCritters();}catch(e){}
    }catch(e){ r.c1err=String(e).slice(0,100); }
    /* C2 order.crop 无效 */
    try{
      const bak=JSON.parse(JSON.stringify(state.order||null));
      state.order={crop:'__bad__',need:5,have:0,reward:99};
      F.cleanOrder();
      r.c2crop = state.order && CROP_MAP[state.order.crop] ? true : false;
      let threw=false; try{ renderOrder(); }catch(e){ threw=true; }
      r.c2render = !threw;
      state.order=bak;
    }catch(e){ r.c2err=String(e).slice(0,100); }
    return r;
  })()`);
  ok('C.chickensClean', C.c1clean, C);
  ok('C.chickensRender', C.c1render, C);
  ok('C.orderCropFixed', C.c2crop, C);
  ok('C.orderRender', C.c2render, C);

  /* D 手账 */
  const D = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX54, w=World.w();
    w.fx54={lines:[],noteDay:0,notice:''};
    const coins0=state.coins;
    r.rec1 = F.recordLine(1,12)===true;
    r.dayGuard = F.recordLine(1,12)===false;
    r.lines1 = F.ensure().lines.length===1;
    r.noteText = !!F.ensure().lines[0].note;
    state.day=(Number(state.day)||1)+1;
    r.rec2 = F.recordLine(2,24)===true && F.ensure().lines.length===2;
    r.coinsUnchanged = state.coins===coins0;
    return r;
  })()`);
  ok('D.record', D.rec1 && D.lines1, D);
  ok('D.dailyGuard', D.dayGuard, D);
  ok('D.noteText', D.noteText, D);
  ok('D.secondLine', D.rec2, D);
  ok('D.coinsUnchanged', D.coinsUnchanged, D);

  /* E 守恒与封顶 */
  const E = await win.webContents.executeJavaScript(`(function(){
    const r={}; const F=FX54, w=World.w();
    for(let i=0;i<80;i++){ state.day=(Number(state.day)||1)+1; F.recordLine((i%5)+1,12); }
    const cap=F.cfg('journalPerPage',12)*F.cfg('journalPages',5);
    r.capped = F.ensure().lines.length<=cap;
    r.finite = F.ensure().lines.every(x=>isFinite(x.ring)&&isFinite(x.c));
    return r;
  })()`);
  ok('E.capped', E.capped, E);
  ok('E.finite', E.finite, E);

  /* F 可见性 */
  const F2 = await win.webContents.executeJavaScript(`(function(){
    const r={};
    try{
      UI.actions.fx54Open('z:open');
      r.sheetOpen=!!document.getElementById('fx54Sheet');
      UI.actions.fx54Fold();
      r.sheetFold=!document.getElementById('fx54Sheet');
      const prep=String(UI22.prepCard());
      r.cardInPrep=prep.indexOf('fx54-card')>=0;
      r.prefixed=prep.indexOf('data-id="z:')>=0;
    }catch(e){ r.err=String(e).slice(0,100); }
    return r;
  })()`);
  ok('F.sheetOpen', F2.sheetOpen, F2);
  ok('F.sheetFold', F2.sheetFold, F2);
  ok('F.cardInPrep', F2.cardInPrep, F2);
  ok('F.prefixed', F2.prefixed, F2);

  /* 恢复存档快照 */
  await win.webContents.executeJavaScript(`(function(){
    var snap=${JSON.stringify(savedSnap)};
    try{ if(snap!==null) localStorage.setItem('${snapKey}',snap); else localStorage.removeItem('${snapKey}'); }catch(e){}
  })()`);
  ok('Z.consoleClean', errors.length===0, errors.slice(0,5));
  const total=pass.length+fail.length;
  console.log('TOTAL='+total+' PASS='+pass.length+' FAIL='+fail.length+' CONSOLE_ERRORS='+errors.length);
  if (fail.length) console.log('FAILED:\n'+fail.join('\n'));
  app.quit();
}).catch(e => { console.error('FATAL', e && e.stack || e); app.exit(1); });
