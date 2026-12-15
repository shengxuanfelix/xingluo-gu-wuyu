const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({ width: 480, height: 840, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots11' } });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg)) errors.push(msg.slice(0, 240));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(1800);

  const shot = async (name) => {
    const b = win.getBounds();
    win.setBounds({ x:b.x, y:b.y, width:b.width + 1, height:b.height });
    await wait(140);
    win.setBounds({ x:b.x, y:b.y, width:b.width, height:b.height });
    await wait(260);
    for (let i = 0; i < 6; i++){
      const img = await win.capturePage();
      const buf = img.toPNG();
      if (buf && buf.length > 2000){ fs.writeFileSync(path.join(__dirname, '_' + name + '.png'), buf); return; }
      await wait(350);
    }
    console.log('EMPTY ' + name);
  };

  await win.webContents.executeJavaScript(`(function(){
    state.day = 30; state.level = 12; state.coins = 300000; state.stamina = state.maxStamina;
    Happiness.set(72);
    DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = 5; });
    World.w().scene = 'theatre';
    document.querySelector('.tab[data-tab="world"]').click();
    UI._resetScroll = true; UI.renderWorld(true);
    return 1;
  })()`);
  await wait(700);
  await shot('theatre11');

  await win.webContents.executeJavaScript(`UI8.openJukebox(); 1`);
  await wait(700);
  await shot('jukebox11');

  await win.webContents.executeJavaScript(`UI8.openDivaSongs('qingxian'); 1`);
  await wait(600);
  await shot('songs11');

  /* 66CCFF：确认歌词按新版本滚动 */
  await win.webContents.executeJavaScript(`UI8.openPlayer('tianyi', 2); 1`);
  await wait(5200);
  await shot('player11');

  /* 千本桜：日文歌词 */
  await win.webContents.executeJavaScript(`hideSheets(); UI8.openPlayer('miku', 0); 1`);
  await wait(2600);
  await shot('player-miku');

  await win.webContents.executeJavaScript(`UI8.stopPlay(); hideSheets();
    World.w().divaSeen = {}; World.add('g_tianyi', 1);
    Diva.rec('tianyi').lastGiftDay = ''; Diva.rec('tianyi').hearts = 3;
    UI6.giftResult('tianyi', 'g_tianyi'); 1`);
  await wait(600);
  await shot('gift11');

  /* 第一次看海：走真实按钮，先落雨再说那句话 */
  await win.webContents.executeJavaScript(`hideSheets();
    World.w().divaSeen = {}; World.w().partner = null;
    state.weather = 'sun'; Diva.rec('tianyi').hearts = 6;
    UI.actions.divaIsland('tianyi'); 1`);
  await wait(700);
  await shot('island11');

  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? ' :: ' + errors.join(' | ') : ''));
  await win.webContents.executeJavaScript(`hideSheets(); 1`);
  app.quit();
});
