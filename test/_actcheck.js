/* _actcheck.js —— 权威死按钮检查：静态提取按钮 act × 运行时真实注册表
   只读，不写存档。用法：
   env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE electron test/_actcheck.js */
'use strict';
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = path.join(__dirname, '..');
const dir = path.join(root, 'js');

/* ---------- 主进程：提取所有静态可判定的按钮名 ---------- */
const acts = {};
const cases = {};
fs.readdirSync(dir).filter(f => /\.js$/.test(f)).forEach(f => {
  const txt = fs.readFileSync(path.join(dir, f), 'utf8');
  txt.split(/\r?\n/).forEach((line, i) => {
    let m;
    const re1 = /data-act=\\?["']([A-Za-z0-9_$]+)\\?["']/g;
    while ((m = re1.exec(line))) (acts[m[1]] = acts[m[1]] || []).push(f + ':' + (i + 1));
    const re2 = /\b(?:this\.btn|UI\d*\.btn|\bbtn)\s*\(\s*['"]([A-Za-z0-9_$]+)['"]/g;
    while ((m = re2.exec(line))) (acts[m[1]] = acts[m[1]] || []).push(f + ':' + (i + 1));
    if (f === 'ui.js'){
      const re3 = /case\s+['"]([A-Za-z0-9_$]+)['"]\s*:/g;
      while ((m = re3.exec(line))) cases[m[1]] = 1;
    }
  });
});

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'actcheck' }
  });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && String(msg).indexOf('Insecure Content-Security-Policy') < 0) errs.push(String(msg).slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(root, 'index.html'));
  await wait(2200);

  const payload = JSON.stringify({ acts: acts, cases: cases });
  const r = await win.webContents.executeJavaScript(`(function(){
    var P = ${payload};
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e) {}
    var reg = {};
    try { Object.keys(UI.actions || {}).forEach(function(k){ reg[k] = 1; }); } catch(e) {}
    var missing = [], dynamicHit = [];
    Object.keys(P.acts).forEach(function(a){
      if (!reg[a] && !P.cases[a]) missing.push({ act:a, at:P.acts[a].slice(0,3) });
    });
    /* 顺带把每个场景实际渲染出来的按钮也收一遍，抓动态 act */
    var seen = {}, noHandler = [];
    var scenes = (DATA.SCENES || []).map(function(s){ return s.id; });
    scenes.push('exchange');
    scenes.forEach(function(id){
      try {
        World.w().scene = id;
        UI.renderWorld(true);
        Array.prototype.forEach.call(document.querySelectorAll('[data-act]'), function(b){
          var a = b.getAttribute('data-act');
          seen[a] = 1;
          if (!reg[a] && !P.cases[a] && noHandler.indexOf(a) < 0) noHandler.push(a);
        });
      } catch(e) {}
    });
    return { regCount:Object.keys(reg).length, staticActs:Object.keys(P.acts).length,
      switchCases:Object.keys(P.cases).length, missing:missing,
      renderedActs:Object.keys(seen).length, renderedNoHandler:noHandler };
  })()`);

  console.log('=== 注册表 ' + r.regCount + ' 项 / 静态按钮名 ' + r.staticActs +
    ' 种 / switch case ' + r.switchCases + ' 种 / 实际渲染见过 ' + r.renderedActs + ' 种');
  console.log('\n--- 静态可判定但无人接的按钮 (' + r.missing.length + ') ---');
  r.missing.forEach(x => console.log('  ' + x.act + '  <- ' + x.at.join(', ')));
  console.log('\n--- 实际渲染出来但无人接的按钮 (' + r.renderedNoHandler.length + ') ---');
  console.log('  ' + r.renderedNoHandler.join(' '));
  console.log('\nCONSOLE_ERRORS: ' + JSON.stringify(errs));
  win.destroy();
  app.quit();
});
