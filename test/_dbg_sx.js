const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:560, height:900, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'dg19sx' }});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2200);
  const st = await win.webContents.executeJavaScript(`(() => {
    const s = World.w().story;
    s.done = s.done || {}; s.done.ch0 = true; s.pending = null;
    hideSheets();
    World.w().scene = 'villagehome';
    World.w().unlockedScenes = DATA.SCENES.map(x => x.id);
    if (UI.switchTab) UI.switchTab('world');
    UI.tab = 'world';
    UI.renderWorld();
    return { scene: World.w().scene, tab: UI.tab,
             sheets: [...document.querySelectorAll('.sheet')].filter(e=>!e.classList.contains('hidden')).map(e=>e.id),
             scrimHidden: document.getElementById('scrim').classList.contains('hidden'),
             bodyStart: document.getElementById('sceneBody') ? document.getElementById('sceneBody').innerHTML.slice(0,120) : null };
  })()`);
  console.log('STATE1', JSON.stringify(st));
  await wait(800);
  const st2 = await win.webContents.executeJavaScript(`(() => ({
    scene: World.w().scene, tab: UI.tab,
    sheets: [...document.querySelectorAll('.sheet')].filter(e=>!e.classList.contains('hidden')).map(e=>e.id),
    txt: (document.getElementById('sceneBody')||{}).textContent ? document.getElementById('sceneBody').textContent.slice(0,80) : null
  }))()`);
  console.log('STATE2', JSON.stringify(st2));
  const cdp = await win.webContents.createCDPSession();
  await cdp.send('Page.enable');
  const { data } = await cdp.send('Page.captureScreenshot', { format:'png' });
  require('fs').writeFileSync(path.join(__dirname,'_dbg_sx.png'), Buffer.from(data,'base64'));
  console.log('cdp shot ok');
  app.quit();
}).catch(e => { console.log('FATAL', e && e.stack || e); app.quit(); });
