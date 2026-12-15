const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2500));
  await win.webContents.executeJavaScript(`(function(){ hideSheets(); const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click(); World.w().scene='theatre'; UI.renderWorld(true); return true; })()`);
  await new Promise(r=>setTimeout(r,1600));
  const o = await win.webContents.executeJavaScript(`(function(){
    const imgs=[...document.querySelectorAll('#page-world .dva-img')];
    return imgs.slice(0,3).map(im=>({ cls: im.className, nw: im.naturalWidth, complete: im.complete, op: getComputedStyle(im).opacity,
      src: im.getAttribute('src'), full: im.src }));
  })()`);
  console.log(JSON.stringify(o,null,1));
  await win.webContents.capturePage();
  await new Promise(r=>setTimeout(r,400));
  fs.writeFileSync(path.join(__dirname,'_f16_theatre.png'), (await win.webContents.capturePage()).toPNG());
  app.exit(0);
});
