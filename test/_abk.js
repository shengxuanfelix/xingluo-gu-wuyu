const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2200));
  const o = await win.webContents.executeJavaScript(`Object.keys(UI.actions).filter(k=>/ab|card|deck|run|battle/i.test(k)).join(', ')`);
  console.log('ACTS', o);
  app.exit(0);
});
