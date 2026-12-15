const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'audit17'} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2600);
  const out = await win.webContents.executeJavaScript(`(function(){
    const out0 = (function(){ hideSheets(); const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click(); return 1; })();
    World.w().story.chapter=6; World.w().scene='abyss'; UI.renderWorld(true);
    if (FX14.abyss().inBattle){ try{UI.actions.fx14Flee();}catch(e){} }
    UI.actions.fx14StartRun(); UI.renderWorld(true);
    const de = document.documentElement;
    const app = document.getElementById('app');
    const body = document.querySelector('.scene-body');
    const head = document.querySelector('#page-world .sh');
    const hud = document.querySelector('.fx17-hud');
    const over = [];
    document.querySelectorAll('#page-world *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > de.clientWidth + 1) {
        over.push((el.className || el.tagName) + '@' + Math.round(r.right));
      }
    });
    return { deScroll: de.scrollWidth, deClient: de.clientWidth,
      appScroll: app.scrollWidth, appClient: app.clientWidth,
      bodyScroll: body ? body.scrollWidth : -1, bodyClient: body ? body.clientWidth : -1,
      headH: head ? Math.round(head.getBoundingClientRect().height) : -1,
      headText: head ? head.innerText.replace(/\\n/g,' | ') : '',
      hudH: hud ? Math.round(hud.getBoundingClientRect().height) : -1,
      overflow: over.slice(0, 6) };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  try { if (await win.webContents.executeJavaScript('FX14.abyss().inBattle')) await win.webContents.executeJavaScript('FX14.endRun(false)'); } catch(e){}
  await wait(300);
  win.destroy();
  app.exit(0);
});
