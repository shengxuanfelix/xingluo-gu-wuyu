/* shots12.js —— FX1.3 清除存档确认面板 / 设置页截图 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 840, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots12' }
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

  await win.webContents.executeJavaScript(`(function(){
    state.day = 37; state.coins = 99999; state.level = 9;
    save();
    document.getElementById('setBtn').click();
    return 1;
  })()`);
  await wait(500);
  await shot('settings12');

  await win.webContents.executeJavaScript(`(function(){
    document.getElementById('btnWipe').click();
    return 1;
  })()`);
  await wait(500);
  await shot('wipe12');

  app.exit(0);
});
