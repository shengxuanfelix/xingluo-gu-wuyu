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
    World.w().scene='social'; UI.renderWorld(true);
    const rows=[...document.querySelectorAll('#page-world .row')].slice(0,3);
    return rows.map(r=>r.outerHTML.replace(/\\s+/g,' ').slice(0,600)).join('\\n\\n');
  })()`);
  console.log(o);
  app.exit(0);
});
