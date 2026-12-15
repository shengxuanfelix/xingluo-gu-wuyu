const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({ width: 480, height: 760, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots9' } });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg)) errors.push(msg.slice(0, 240));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(1800);
  const shot = async (name) => {
    const img = await win.capturePage();
    fs.writeFileSync(path.join(__dirname, '_' + name + '.png'), img.toPNG());
  };

  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    state.day = 20; state.level = 12; state.coins = 188888; state.stamina = state.maxStamina;
    World.w().playerName = '小满';
    Happiness.set(62);
    for (let i = 0; i < 6; i++) Shengxuan.learn(DATA.SX_TIPS[i]);
    Shengxuan.rec().hearts = 3;
    World.w().scene = 'villagehome';
    document.querySelector('.tab[data-tab="world"]').click();
    UI._resetScroll = true; UI.renderWorld(true); hideSheets();
    return 1;
  })()`);
  await wait(700);
  await shot('villagehome');

  await win.webContents.executeJavaScript(`(function(){
    Romance.rec('kui').hearts = 10; Romance.rec('kui').bouquet = true;
    World.add('ring', 2); Romance.propose('kui');
    UI7.openWedding(); return 1;
  })()`);
  await wait(600);
  await shot('wedding');

  await win.webContents.executeJavaScript(`UI7.weddingConfirm(); 1`);
  await wait(600);
  await shot('wedding-done');

  await win.webContents.executeJavaScript(`hideSheets(); state.day = 23; Wedding.checkTianyiWedding(); UI7.openTianyiWedding(); 1`);
  await wait(600);
  await shot('tianyi-wedding');

  await win.webContents.executeJavaScript(`hideSheets(); UI7.openGuide(); 1`);
  await wait(500);
  await shot('guide');

  await win.webContents.executeJavaScript(`hideSheets(); UI7.openTalk('daily'); 1`);
  await wait(500);
  await shot('sx-talk');

  win.setBounds({ x: 0, y: 0, width: 1600, height: 1000 });
  await wait(700);
  await win.webContents.executeJavaScript(`hideSheets(); UI4.applyFullUI(true); World.w().scene='villagehome'; UI._resetScroll=true; UI.renderWorld(true); 1`);
  await wait(900);
  await shot('villagehome-full');

  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? ' :: ' + errors.join(' | ') : ''));
  await win.webContents.executeJavaScript(`UI4.applyFullUI(false); 1`);
  app.quit();
});
