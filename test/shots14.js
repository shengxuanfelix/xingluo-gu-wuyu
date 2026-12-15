/* FX1.4 视觉截图：深渊准备 / 战斗 / 打字机立绘 / 记录面板 / 餐厅新菜 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = path.join(__dirname);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 560, height: 900, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'shots14' }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2000);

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
    await wait(450);
    await win.webContents.executeJavaScript(`hideSheets()`);
    await wait(120);
  };

  /* 1) 谷底深渊准备页 */
  await go('abyss');
  await shot('_abyss14.png');

  /* 2) 战斗界面 */
  await win.webContents.executeJavaScript(`(() => { UI10._queue.length = 0; UI10._showing = false;
    hideSheets(); FX14.startRun(); UI.renderScene(); hideSheets(); })()`);
  await wait(400);
  /* 后台窗口 rAF 节流会让 sceneBody 捕获到旧帧；用弹层强制重绘，样式与场景内完全一致 */
  const bs = await win.webContents.executeJavaScript(`(() => {
    hideSheets();
    const b = FX14.abyss().battle;
    const inner = b ? UI10.battleHTML(b) : '<div>no battle</div>';
    /* 深色底包在内部 div，绝不污染 pickerBody（否则后续剧情弹层会深底深字） */
    const html = '<div style="background:linear-gradient(180deg,#241d33,#191527);padding:8px;border-radius:9px">' + inner + '</div>';
    UI.openPicker('⚔️ 谷底深渊 · 战斗', html);
    const el = $('pickerBody');
    return { inBattle:FX14.abyss().inBattle, has:!!el.querySelector('.fx-battle'),
             cards:el.querySelectorAll('.fxb-card').length, foes:el.querySelectorAll('.fxb-foe').length };
  })()`);
  console.log('battleState', JSON.stringify(bs));
  await wait(300);
  await shot('_battle14.png');
  await win.webContents.executeJavaScript(`(() => { FX14.endRun(false); UI.renderWorld(true); })()`);

  /* 3) 打字机 + 立绘事件弹层 */
  await win.webContents.executeJavaScript(`(() => {
    UI10._queue.length = 0; UI10._showing = false; hideSheets();
    UI10.pushEvent({ title:'🥬 我是菜包的到来', badge:'隐藏事件', speaker:'菜包',
      actor:'caibao',
      lines:[
        '第五十个菜包咽下去的时候，柜台对面多了一个人。',
        '她说自己是菜包，是菜包之神派来的。',
        '「你通过了考验，」她很认真地说，「从今天起我住在广场。」'
      ] });
  })()`);
  await wait(320);   /* 打字机进行中 */
  await shot('_typewriter14.png');
  const tws = await win.webContents.executeJavaScript(`(() => {
    $('pickerBody').click();
    /* 强制重建 DOM 触发一次真实合成，避免后台窗口截到点击前的旧帧 */
    const pb=$('pickerBody'); const keep=pb.innerHTML; pb.innerHTML=''; void pb.offsetHeight; pb.innerHTML=keep;
    const sh=$('picker'), ln=$('pickerBody').querySelector('[data-tw]');
    return { cls:sh.className, clip:ln?getComputedStyle(ln).clipPath:'no-line',
             text:ln?ln.textContent:'', lines:$('pickerBody').querySelectorAll('.fxd-line').length };
  })()`);
  console.log('twState', JSON.stringify(tws));
  await wait(250);
  await shot('_typewriterFull14.png');

  /* 4) 山谷记录面板 */
  await win.webContents.executeJavaScript(`(() => {
    hideSheets(); UI10._showing = false; UI10._queue.length = 0;
    UI10.openRecords();
  })()`);
  await wait(400);
  await shot('_records14.png');

  /* 5) 餐厅新菜 */
  await win.webContents.executeJavaScript(`hideSheets()`);
  await go('diner');
  await shot('_diner14.png');

  /* 6) 立绘全角色对照（独立 HTML） */
  await win.webContents.executeJavaScript(`(() => {
    let h = '<div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#f7efe0">' +
      Portrait14.ids().map(id => Portrait14.frame(id, { aff:50 })).join('') + '</div>';
    UI.openPicker('🎨 角色立绘', h);
  })()`);
  await wait(400);
  await shot('_portraits14.png');

  console.log('DONE');
  app.exit(0);
});
