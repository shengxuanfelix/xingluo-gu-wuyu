/* FX1.6 交付截图：餐厅 / 全部场景 / 社区 / 深渊（每张 capture 两次取新帧） */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();

async function shot(win, name){
  await win.webContents.capturePage();
  await new Promise(r=>setTimeout(r,420));
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(__dirname, '_f16_' + name + '.png'), img.toPNG());
  console.log('shot', name);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2600));
  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter = Math.max(6, World.w().story.chapter||1);
    return true; })()`);
  await new Promise(r=>setTimeout(r,700));

  const go = async (scene) => {
    await win.webContents.executeJavaScript(`(function(){ hideSheets(); World.w().scene='${scene}'; UI._resetScroll=true; UI.renderWorld(true); return true; })()`);
    await new Promise(r=>setTimeout(r,700));
  };

  await go('diner');     await shot(win, 'diner');
  await go('community'); await shot(win, 'community');
  await go('abyss');     await shot(win, 'abyss');

  await win.webContents.executeJavaScript(`(function(){ hideSheets(); UI.actions.atlasOpen(); return true; })()`);
  await new Promise(r=>setTimeout(r,700));
  /* 图鉴滚到「远方七地」那一段再截图 */
  await win.webContents.executeJavaScript(`(function(){
    const s=[...document.querySelectorAll('.sheet')].pop();
    if(s){ const g=[...s.querySelectorAll('.atlas-group')].find(x=>x.textContent.indexOf('远方')>=0);
      if(g) g.scrollIntoView({block:'start'}); }
    return true; })()`);
  await new Promise(r=>setTimeout(r,500));
  await shot(win, 'atlas-seven');
  app.exit(0);
});
