const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:1120, height:760, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'wide17'} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2600);
  await win.webContents.executeJavaScript(`(function(){
    document.getElementById('app').classList.add('is-full');
    hideSheets(); const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter=6; World.w().scene='abyss'; UI.renderWorld(true); return 1; })()`);
  await wait(900);
  await win.webContents.capturePage(); await wait(350);
  fs.writeFileSync(path.join(__dirname,'_w17_prep.png'), (await win.webContents.capturePage()).toPNG());
  await win.webContents.executeJavaScript(`(function(){
    if (FX14.abyss().inBattle){ try{UI.actions.fx14Flee();}catch(e){} }
    UI.actions.fx14StartRun(); UI.renderWorld(true); return 1; })()`);
  await wait(900);
  await win.webContents.capturePage(); await wait(350);
  fs.writeFileSync(path.join(__dirname,'_w17_battle.png'), (await win.webContents.capturePage()).toPNG());
  console.log('done');
  app.exit(0);
});
