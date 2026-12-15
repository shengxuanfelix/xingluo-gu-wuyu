const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2200));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter=6;
    World.w().scene='forest'; UI.renderWorld(true);
    const p=document.getElementById('page-world');
    return { hasRenderer: !!UI.sceneRenderers.forest,
             txt: p.innerText.replace(/\\s+/g,' ').slice(0,240),
             faces: p.querySelectorAll('.fx17-face').length,
             npcCard: !!p.querySelector('.fx-npcs'),
             unlocked: FX14.ensure().unlocked };
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
