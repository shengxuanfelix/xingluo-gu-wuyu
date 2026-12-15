const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2000));
  console.log(await win.webContents.executeJavaScript(`DATA.SCENES.map(s=>s.id+':'+s.name).join(' | ')`));
  console.log('MAPS', await win.webContents.executeJavaScript(`(DATA.MAPS||[]).map(m=>m.id+':'+m.name).join(' | ')`));
  console.log('NPCS', await win.webContents.executeJavaScript(`(DATA.FX14_NPCS||[]).map(n=>n.id+'@'+n.scene).join(' | ')`));
  app.exit(0);
});
