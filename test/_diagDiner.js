/* 诊断：餐厅场景实际渲染内容 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 1280, height: 900, webPreferences: { nodeIntegration: false, contextIsolation: true } });
  const logs = [];
  win.webContents.on('console-message', (e, lvl, msg) => logs.push(lvl + '|' + msg));
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await new Promise(r => setTimeout(r, 2500));

  const out = await win.webContents.executeJavaScript(`(function(){
    const r = {};
    r.hasUI12 = typeof UI12 !== 'undefined';
    r.hasFX15 = typeof FX15 !== 'undefined';
    r.hasPatchFlag = !!(FX15 && FX15.flags && FX15.flags.uiReady);
    r.dinerRenderer = typeof UI.sceneRenderers.diner;
    let h = '';
    try { h = UI.sceneRenderers.diner(); } catch(e){ h = 'ERR:' + e.message; }
    r.len = h.length;
    r.hasFront = h.indexOf('餐厅前台') >= 0;
    r.hasMenu = h.indexOf('今日菜单') >= 0;
    r.hasChef = h.indexOf('主厨香菱') >= 0;
    r.hasPeople = h.indexOf('在店里的人') >= 0;
    r.head = (function(){ try { return UI.headRenderers.diner(); } catch(e){ return 'ERR'; } })().slice(0,200);
    r.sceneIds = DATA.SCENES.map(s=>s.id);
    r.dinerScene = DATA.SCENES.filter(s=>s.id==='diner');
    return r;
  })()`);
  console.log(JSON.stringify(out, null, 1));
  console.log('LOGS:', logs.filter(l=>/error|ERR|undefined is not/i.test(l)).slice(0,10).join('\n'));
  app.exit(0);
});
