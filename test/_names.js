const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2200));
  const o = await win.webContents.executeJavaScript(`DATA.SCENES.map(s=>s.id+'|'+s.name+'|'+s.emoji+'|'+(s.unlock||'-')).join('\\n')`);
  console.log(o);
  const maps = await win.webContents.executeJavaScript(`(DATA.MAPS||[]).map(m=>m.id+'|'+m.name).join('\\n')`);
  console.log('--- MAPS ---'); console.log(maps);
  app.exit(0);
});
