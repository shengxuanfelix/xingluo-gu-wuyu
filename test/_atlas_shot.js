const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2500));
  const info = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter = Math.max(6, World.w().story.chapter||1);
    UI.actions.atlasOpen();
    const body=document.getElementById('pickerBody');
    const groups=[...body.querySelectorAll('.atlas-group')].map(g=>g.textContent.trim());
    const g=[...body.querySelectorAll('.atlas-group')].find(x=>x.textContent.indexOf('远方')>=0);
    // pickerBody 的父级才是滚动容器
    let sc=body;
    let p=body;
    while (p && p !== document.body && p.scrollHeight <= p.clientHeight + 4) p = p.parentElement;
    if (p && p !== document.body) sc = p;
    if (g) sc.scrollTop = g.offsetTop - (sc === body ? 0 : 36);
    return { groups, scrolled: sc.className || sc.id, top: sc.scrollTop };
  })()`);
  console.log(JSON.stringify(info));
  await new Promise(r=>setTimeout(r,650));
  await win.webContents.capturePage();
  await new Promise(r=>setTimeout(r,400));
  fs.writeFileSync(path.join(__dirname,'_f16_atlas7.png'), (await win.webContents.capturePage()).toPNG());
  app.exit(0);
});
