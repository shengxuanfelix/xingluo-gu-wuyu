const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'reg17c'} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2300));
  const o = await win.webContents.executeJavaScript(`(function(){
    const out={};
    out.def = (DATA.SCENES.find(s=>s.id==='forest')||{}).unlock;
    out.reqText = World.reqText(out.def);
    out.lvBefore = state.lv;
    state.lv = 20; World.refresh();
    out.lvAfter = state.lv;
    out.unlocked1 = World.sceneUnlocked('forest');
    out.reqMet = World.reqMet(out.def);
    return out;
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
