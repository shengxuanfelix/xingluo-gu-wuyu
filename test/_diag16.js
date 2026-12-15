/* FX1.6 诊断截图：顶栏 / 广场 / 剧院 / 深渊 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = path.join(__dirname);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 560, height: 900, show: true,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'diag16' }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const shot = async (name) => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, name), img.toPNG());
    console.log('shot', name);
  };
  const go = async (scene) => {
    await win.webContents.executeJavaScript(`(() => {
      World.w().scene = '${scene}';
      World.w().unlockedScenes = DATA.SCENES.map(s => s.id);
      document.querySelector('[data-tab="world"]').click();
      UI._resetScroll = true; UI.renderWorld();
    })()`);
    await wait(900);
  };

  await shot('_d_hud.png');

  for (const sc of ['social','theatre','abyss']){
    await go(sc);
    await shot('_d_' + sc + '.png');
  }

  /* 场景栏整体 */
  await go('social');
  await win.webContents.executeJavaScript(`document.querySelector('.scene-bar').scrollLeft = 0`);
  await wait(200);
  await shot('_d_bar.png');

  console.log('DONE');
  app.exit(0);
});
