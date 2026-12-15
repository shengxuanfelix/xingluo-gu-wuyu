'use strict';
/* _verify52.js —— FX5.2 上线前修复的实测复现（改前红、改后绿） */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = [];
const chk = (n, v, extra) => OUT.push((v ? 'PASS ' : 'FAIL ') + n + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
setTimeout(() => { console.log(OUT.join('\n')); console.log('HARD_TIMEOUT'); app.exit(2); }, 280000);

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({ width:480, height:720, useContentSize:true, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'v52' } });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Autoplay|GPU state|Failed to load resource|net::ERR/i.test(m))
      errs.push(m.slice(0, 160));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const js = c => win.webContents.executeJavaScript(c).catch(e => 'ERR:' + String(e.message||e).slice(0,140));
  const boot = async () => { await wait(2400); };

  /* 注入存档并重载（先掐 save，避免 beforeunload 覆盖注入内容） */
  const inject = async obj => {
    await js(`(function(){
      try { window.save = function(){}; window.saveSoon = function(){}; } catch(e){}
      localStorage.removeItem('petfarm_save_v5.broken');
      localStorage.setItem('petfarm_save_v5', ${JSON.stringify(JSON.stringify(obj))});
      location.reload(); return 1; })()`);
    await boot();
  };
  const snap = () => js(`(function(){
    return { day:state.day, coins:state.coins, plots:(state.plots||[]).length,
             planted:(state.plots||[]).filter(p=>p&&p.crop).length,
             notes:(state.notes||[]).length, dayType:typeof state.day,
             ver:(document.querySelector('.ver-chip')||{}).textContent||'' };
  })()`);

  /* ---------- A1 day 非数字 ---------- */
  await inject({ v:6, day:'x', coins:777, plots:[{crop:null,growth:0,watered:false}], world:{} });
  let s = await snap();
  chk('A1.dayString', s && s.day === 1 && s.dayType === 'number', s);

  /* ---------- A2 day = 0 ---------- */
  await inject({ v:6, day:0, coins:777, plots:[{crop:null,growth:0,watered:false}], world:{} });
  s = await snap();
  chk('A2.dayZero', s && s.day === 1, s);

  /* ---------- A3 day = Infinity（JSON 里 1e999 → null，用字符串绕） ---------- */
  await inject({ v:6, day:1.5, coins:777, plots:[{crop:null,growth:0,watered:false}], world:{} });
  s = await snap();
  chk('A3.dayFloat', s && s.day === 1 && Number.isInteger(s.day), s);

  /* ---------- A4 notes 含 null：boot 不能崩 ---------- */
  await inject({ v:6, day:12, coins:777, world:{},
    plots:[{crop:null,growth:0,watered:false}],
    notes:[null, { id:'n1', text:'ok', at:1, pinned:false }], todos:[null,'x',{ id:'t1', text:'t', done:false }] });
  const a4 = await js(`(function(){
    const tab = document.querySelector('.tab[data-tab="world"]');
    let tabOk = null;
    try { if (tab) { tab.click(); tabOk = 'clicked'; } } catch(e){ tabOk = 'ERR:'+e.message; }
    const bt = document.getElementById('saveTimer') || document.querySelector('.save-timer');
    return { notes:state.notes.length, todos:state.todos.length, tabOk:tabOk,
             noteList:(document.getElementById('noteList')||{}).innerHTML||'' };
  })()`);
  chk('A4.notesFiltered', a4 && a4.notes === 1 && a4.todos === 1, a4 && { n:a4.notes, t:a4.todos });
  chk('A4.tabAlive', a4 && a4.tabOk === 'clicked', a4 && a4.tabOk);

  /* ---------- A5 farmLevel 丢失：50 块已种不能被砍 ---------- */
  const plots50 = [];
  for (let i = 0; i < 50; i++) plots50.push({ crop:'parsnip', growth:2, watered:true });
  await inject({ v:6, day:30, coins:900, world:{}, plots:plots50 });
  const a5 = await js(`(function(){
    return { plots:state.plots.length, planted:state.plots.filter(p=>p&&p.crop).length,
             farmLevel:World.w().farmLevel };
  })()`);
  chk('A5.plotsKept', a5 && a5.plots === 50 && a5.planted === 50, a5);

  /* ---------- A6 玩家名 HTML 不进 DOM ---------- */
  await inject({ v:6, day:9, coins:900, plots:[{crop:null,growth:0,watered:false}],
    world:{ playerName:'<img src=x onerror=window.__XSS=1>', scene:'grange' } });
  const a6 = await js(`(function(){
    let xss = 0;
    try { window.__XSS = 0; World.w().scene='grange'; UI.renderWorld(true);
          World.w().scene='ledger'; UI.renderWorld(true); } catch(e){}
    xss = window.__XSS || 0;
    const imgs = document.querySelectorAll('#app img[src="x"]').length;
    return { xss:xss, imgs:imgs, name:PlayerName.get() };
  })()`);
  chk('A6.noXss', a6 && a6.xss === 0 && a6.imgs === 0, a6);

  /* ---------- B1 睡一觉连点 5 次只推 1 天 ---------- */
  await js(`(function(){
    try { hideSheets(); } catch(e){}
    World.w().scene='farm'; UI.renderWorld(true); return 1; })()`);
  await wait(400);
  const b1 = await js(`(function(){
    const b = document.getElementById('btnSleep');
    if (!b) return { err:'noBtn' };
    const d0 = state.day;
    for (let i = 0; i < 5; i++) b.click();
    return { delta: state.day - d0, day0:d0, day1:state.day };
  })()`);
  chk('B1.sleepOnce', b1 && b1.delta === 1, b1);

  /* ---------- B2 酒桶未知配方：清桶且不抛错 ---------- */
  const b2 = await js(`(function(){
    const w = World.w();
    w.barrels = [{ rid:'drink_removed_v3', start:Date.now()-9999999, minutes:1 }];
    let threw = null;
    try { World.collectBarrel(0); } catch(e){ threw = String(e).slice(0,80); }
    return { threw:threw, barrels:(w.barrels||[]).length };
  })()`);
  chk('B2.barrelCleared', b2 && !b2.threw && b2.barrels === 0, b2);

  /* ---------- B3 导入中途失败不污染磁盘 ---------- */
  const b3 = await js(`(function(){
    /* 记下当前磁盘档 */
    const before = localStorage.getItem('petfarm_save_v5');
    const beforeDay = state.day;
    /* 让导入流程在中途炸掉（渲染之后、save 之前那一段） */
    const orig = window.buildFarm;
    window.buildFarm = function(){ throw new Error('boom'); };
    let thrown = null;
    try { applyImport(JSON.stringify({ v:6, day:200, coins:1, plots:[{crop:null,growth:0,watered:false}], world:{} })); }
    catch(e){ thrown = String(e).slice(0,60); }
    window.buildFarm = orig;
    const after = localStorage.getItem('petfarm_save_v5');
    let diskDay = null;
    try { diskDay = JSON.parse(after).day; } catch(e){}
    return { beforeDay:beforeDay, diskDay:diskDay, memDay:state.day,
             diskSame: before === after, thrown:thrown };
  })()`);
  chk('B3.importNoDiskPollute', b3 && b3.diskSame === true, b3);
  chk('B3.importRollback', b3 && b3.memDay === b3.beforeDay, b3);

  console.log(OUT.join('\n'));
  console.log('errors=', errs.length, JSON.stringify(errs.slice(0, 5)));
  app.exit(OUT.some(x => x.indexOf('FAIL') === 0) ? 1 : 0);
});
