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
    World.w().story.chapter=6;
    const scenes = ['abyss','community','forest','home','town','theatre'];
    scenes.forEach(s => { try { World.unlockScene(s); } catch(e){} });
    const res = [];
    scenes.forEach(s => {
      World.w().scene = s; UI.renderWorld(true);
      const bar = document.querySelector('.scene-bar');
      const at = bar.querySelector('.scene-chip.atlas');
      const br = bar.getBoundingClientRect();
      const ar = at ? at.getBoundingClientRect() : null;
      res.push({ scene: s, chips: bar.children.length,
        barCW: bar.clientWidth, barSW: bar.scrollWidth,
        ow: getComputedStyle(bar).overflowX,
        atlasVisible: !!ar && ar.right <= br.right + 0.5 && ar.left >= br.left - 0.5,
        atlasRight: ar ? Math.round(ar.right) : -1, barRight: Math.round(br.right) });
    });
    /* 「全部场景」还能不能点开 */
    let opened = false;
    try { UI.actions.atlasOpen(); opened = !!document.querySelector('.atlas-group'); hideSheets(); } catch(e){ opened = 'ERR:' + e.message; }
    return { res, opened };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  win.destroy(); app.exit(0);
});
