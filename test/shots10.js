const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 820, show: true, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'shots10' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg)) errors.push(msg.slice(0, 240));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(1800);

  const shot = async (name) => {
    /* 透明窗口的离屏画面会缓存：先轻微改变尺寸逼它重绘 */
    const b = win.getBounds();
    win.setBounds({ x:b.x, y:b.y, width:b.width + 1, height:b.height });
    await wait(120);
    win.setBounds({ x:b.x, y:b.y, width:b.width, height:b.height });
    await wait(220);
    for (let i = 0; i < 6; i++){
      const img = await win.capturePage();
      const buf = img.toPNG();
      if (buf && buf.length > 2000){
        fs.writeFileSync(path.join(__dirname, '_' + name + '.png'), buf);
        return;
      }
      await wait(350);
    }
    console.log('EMPTY_SHOT ' + name);
  };

  /* 头像墙 */
  await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const ids = DATA.DIVAS.map(d => d.id);
    const html = '<div style="display:flex;flex-wrap:wrap;gap:10px;padding:14px;background:#f6f2e8">' +
      ids.map(id => {
        const d = DATA.divaById(id);
        return '<div style="width:132px;text-align:center;background:#fff;border-radius:14px;padding:10px 6px;box-shadow:0 2px 8px rgba(0,0,0,.08)">' +
          UI6.avatar(id, 104) +
          '<div style="font-size:12px;font-weight:900;margin-top:6px;color:#3a2a18">' + d.name + '</div>' +
          '<div style="font-size:9px;color:#8a7355;font-weight:700">' + d.color + '</div></div>';
      }).join('') +
      '<div style="width:132px;text-align:center;background:#fff;border-radius:14px;padding:10px 6px;box-shadow:0 2px 8px rgba(0,0,0,.08)">' +
        UI8.sxAvatar(104) +
        '<div style="font-size:12px;font-weight:900;margin-top:6px;color:#3a2a18">晟轩</div>' +
        '<div style="font-size:9px;color:#8a7355;font-weight:700">村长</div></div>' +
      '</div>';
    const el = document.createElement('div');
    el.id = 'avatarSheet';
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto';
    el.innerHTML = html;
    document.body.appendChild(el);
    return 1;
  })()`);
  await wait(1200);
  await shot('avatars');
  await win.webContents.executeJavaScript(`document.getElementById('avatarSheet').remove(); 1`);

  /* 剧院 */
  await win.webContents.executeJavaScript(`(function(){
    state.day = 30; state.level = 12; state.coins = 300000; state.stamina = state.maxStamina;
    Happiness.set(70);
    DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = Math.max(2, Diva.rec(d.id).hearts); });
    World.w().scene = 'theatre';
    UI._resetScroll = true; UI.renderWorld(true);
    return 1;
  })()`);
  await wait(900);
  await shot('theatre');

  /* 点播台 */
  await win.webContents.executeJavaScript(`UI8.openJukebox(); 1`);
  await wait(800);
  await shot('jukebox');

  /* 歌姬曲目 */
  await win.webContents.executeJavaScript(`UI8.openDivaSongs('tianyi'); 1`);
  await wait(800);
  await shot('jukebox-songs');

  /* 播放中 */
  await win.webContents.executeJavaScript(`UI8.openPlayer('tianyi', 0); 1`);
  await wait(3800);
  await shot('jukebox-play');

  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? ' :: ' + errors.join(' | ') : ''));
  await win.webContents.executeJavaScript(`UI8.stopPlay(); 1`);
  app.quit();
});
