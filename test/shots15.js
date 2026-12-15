/* FX1.5 视觉截图：餐厅前台 / 16 立绘对照 / 关系网 / 聊聊朋友们 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = path.join(__dirname);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 560, height: 900, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'shots15' }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const shot = async (name) => {
    const img = await win.webContents.capturePage();
    const buf = img.toPNG();
    if (!buf || buf.length < 1000) {
      const cdp = await win.webContents.createCDPSession();
      await cdp.send('Page.enable');
      const { data } = await cdp.send('Page.captureScreenshot', { format:'png' });
      fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
      await cdp.detach();
    } else fs.writeFileSync(path.join(OUT, name), buf);
    console.log('shot', name);
  };
  const go = async (scene) => {
    await win.webContents.executeJavaScript(`(() => {
      World.w().scene = '${scene}';
      World.w().unlockedScenes = DATA.SCENES.map(s => s.id);
      document.querySelector('[data-tab="world"]').click();
      UI._resetScroll = true; UI.renderWorld();
    })()`);
    await wait(600);
    await win.webContents.executeJavaScript(`hideSheets()`);
    await wait(150);
  };

  /* 1) 星洛谷餐厅前台 */
  await go('diner');
  await wait(600);
  await shot('_diner15.png');

  /* 2) 16 张真实立绘对照 */
  const grid = await win.webContents.executeJavaScript(`(() => {
    hideSheets();
    const ids = Portrait15.ids();
    let h = '<div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#f7efe0">' +
      ids.map(id => Portrait15.frame(id, { aff:50 })).join('') + '</div>';
    UI.openPicker('🎨 立绘对照 ' + ids.length, h);
    return { ids:ids.length, imgs:$('pickerBody').querySelectorAll('img').length };
  })()`);
  console.log('grid', JSON.stringify(grid));
  await wait(1200);
  await shot('_portraits15.png');

  /* 3) 关系网 */
  await win.webContents.executeJavaScript(`(() => { hideSheets(); UI.actions.fx15Relations(); })()`);
  await wait(500);
  await shot('_relations15.png');

  /* 4) 聊聊朋友们 */
  await win.webContents.executeJavaScript(`(() => { hideSheets(); UI.actions.fx15Friends(); })()`);
  await wait(500);
  await shot('_friends15.png');

  console.log('DONE');
  app.exit(0);
});
