const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2500));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().scene='theatre'; UI.renderWorld(true);
    const imgs=[...document.querySelectorAll('#page-world .dva-img')];
    return imgs.slice(0,4).map(im=>({ cls: im.className, w: im.naturalWidth, disp: getComputedStyle(im).display,
      op: getComputedStyle(im).opacity, z: getComputedStyle(im).zIndex, size: Math.round(im.getBoundingClientRect().width)+'x'+Math.round(im.getBoundingClientRect().height),
      src: (im.getAttribute('src')||'').split('/').pop(), complete: im.complete }));
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
