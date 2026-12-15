/* 第八轮界面截图 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 760, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots8' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (!/Security Warning|deprecated|Electron Security|Autofill/i.test(msg)) errors.push(msg.slice(0, 240));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(1800);

  const shot = async (name) => {
    const img = await win.capturePage();
    fs.writeFileSync(path.join(__dirname, '_' + name + '.png'), img.toPNG());
  };

  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    state.day = 12; state.level = 10; state.coins = 188888; state.stamina = state.maxStamina;
    Happiness.set(64);
    World.w().playerName = '小满';
    World.w().divaListenDay = ''; World.w().divaListenCount = 0;
    Diva.rec('tianyi').hearts = 6; Diva.rec('tianyi').listenCount = 9;
    Diva.rec('tianyi').songs = { '蝴蝶':5, '权御天下':2, '九九八十一':2 };
    Diva.rec('tianyi').events = [0,1];
    Diva.rec('miku').hearts = 4;
    Diva.rec('teto').hearts = 3;
    World.w().partner = 'kui';
    Romance.rec('kui').hearts = 9;
    World.w().presence.bubble = '你回来啦。锅里有汤，先喝一口再去忙。';
    World.w().presence.at = Date.now();
    World.w().scene = 'theatre'; document.querySelector('.tab[data-tab=\"world\"]').click(); UI._resetScroll = true; UI.renderWorld(true); hideSheets();
    return 1;
  })()`);
  await wait(700);
  await shot('theatre');

  await win.webContents.executeJavaScript(`UI6.openListen('tianyi'); 1`);
  await wait(500);
  await shot('theatre-songs');

  await win.webContents.executeJavaScript(`UI6.songResult('tianyi', 0); 1`);
  await wait(600);
  await shot('theatre-lyric');

  await win.webContents.executeJavaScript(`hideSheets(); UI6.openDetail('tianyi'); 1`);
  await wait(600);
  await shot('theatre-detail');

  await win.webContents.executeJavaScript(`hideSheets(); World.w().divaPartner=null; World.add('diva_ring',2); Diva.rec('tianyi').confessed=true; Diva.rec('tianyi').hearts=10; UI6.marry('tianyi'); 1`);
  await wait(600);
  await shot('theatre-wedding');

  await win.webContents.executeJavaScript(`hideSheets(); UI6.openPartner(); 1`);
  await wait(600);
  await shot('partner-panel');

  await win.webContents.executeJavaScript(`hideSheets(); UI5.openTalk('lewis'); 1`);
  await wait(600);
  await shot('persona-card');

  /* 全屏 */
  win.setBounds({ x: 0, y: 0, width: 1600, height: 1000 });
  await wait(700);
  await win.webContents.executeJavaScript(`hideSheets(); UI4.applyFullUI(true); World.w().scene='theatre'; document.querySelector('.tab[data-tab=\"world\"]').click(); UI._resetScroll=true; UI.renderWorld(true); 1`);
  await wait(900);
  await shot('theatre-full');

  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? ' :: ' + errors.join(' | ') : ''));
  await win.webContents.executeJavaScript(`UI4.applyFullUI(false); 1`);
  app.quit();
});
