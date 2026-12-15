const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'audit17'} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2600);
  const out = await win.webContents.executeJavaScript(`(function(){
    hideSheets(); const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter=6; World.w().scene='abyss'; UI.renderWorld(true);
    if (FX14.abyss().inBattle){ try{UI.actions.fx14Flee();}catch(e){} }
    UI.actions.fx14StartRun(); UI.renderWorld(true);

    const de = document.documentElement;
    const app1 = document.getElementById('app');
    const clipped = el => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement){
        const cs = getComputedStyle(p);
        if (/hidden|auto|scroll/.test(cs.overflowX)) return true;
      }
      return false;
    };
    const bad = [];
    document.querySelectorAll('#app *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > app1.clientWidth - 1 && !clipped(el)) {
        bad.push({ c: (el.className || el.tagName).toString().slice(0, 40), right: Math.round(r.right) });
      }
    });
    const head = document.querySelector('#page-world .scene-head');
    const hud = document.querySelector('.fx17-hud');
    return { deScroll: de.scrollWidth, deClient: de.clientWidth,
      appScroll: app1.scrollWidth, appClient: app1.clientWidth,
      appCS: getComputedStyle(app1).overflowX + '/' + getComputedStyle(app1).overflowY,
      headH: head ? Math.round(head.getBoundingClientRect().height) : -1,
      headText: head ? head.innerText.replace(/\\n/g,' | ') : '',
      hudH: hud ? Math.round(hud.getBoundingClientRect().height) : -1,
      overflow: bad.slice(0, 8) };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  try { if (await win.webContents.executeJavaScript('FX14.abyss().inBattle')) await win.webContents.executeJavaScript('FX14.endRun(false)'); } catch(e){}
  await wait(300);
  win.destroy();
  app.exit(0);
});
