/* shots13.js —— FX1.4 村长八卦本 / 第一条赠次元戒 截图 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 840, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots13' }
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
      if (buf && buf.length > 2000){
        fs.writeFileSync(path.join(__dirname, '_' + name + '.png'), buf);
        console.log('OK ' + name + ' ' + buf.length);
        return;
      }
      await wait(350);
    }
    console.log('EMPTY ' + name);
  };

  /* 村长家主卡：能看到「聊八卦」入口 */
  await win.webContents.executeJavaScript(`(function(){
    state.day = 12; state.level = 6;
    if (typeof UI5 !== 'undefined' && UI5.goScene) UI5.goScene('villagehome');
    else { World.w().scene = 'villagehome'; UI.renderWorld(true); }
    return 1;
  })()`);
  await wait(700);
  await shot('village13');

  /* 第一条八卦：洛天依 × 乐正绫 + 次元戒 + 寄语 */
  await win.webContents.executeJavaScript(`(function(){
    const w = World.w();
    w.sx.gossipSeen = []; w.sx.gossipRing = false;
    delete w.inv['diva_ring'];
    UI.actions.sxGossip();
    return 1;
  })()`);
  await wait(700);
  await shot('gossip13');

  app.exit(0);
});
