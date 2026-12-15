const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2300));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().scene='town'; UI.renderWorld(true);
    const bar=document.getElementById('sceneBar');
    const cs=getComputedStyle(bar);
    return { ovx: cs.overflowX, wrap: cs.flexWrap, w: bar.clientWidth, sw: bar.scrollWidth,
      cls: bar.className, parent: bar.parentElement.className, app: document.getElementById('app').className,
      isFull: document.getElementById('app').classList.contains('is-full'),
      chips: [...bar.children].map(c=>({n:c.textContent.trim(), l:Math.round(c.offsetLeft), r:Math.round(c.getBoundingClientRect().right)})) };
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
