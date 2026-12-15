const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2200));
  const o = await win.webContents.executeJavaScript(`(function(){
    const w=World.w();
    return { day: state.day, chapter: w.story.chapter, pending: !!w.story.pending,
      unlockedScenes: w.unlockedScenes, chTotal: (DATA.CHAPTERS||DATA.STORY||[]).length,
      req2: World.reqMet('ch:2'), req3: World.reqMet('ch:3'),
      abyssUnlock: (DATA.SCENES.find(s=>s.id==='abyss')||{}).unlock,
      sceneUnlocked: World.sceneUnlocked('abyss'),
      flags: Object.keys(w.flags||{}).filter(k=>/ch|story/.test(k)) };
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
