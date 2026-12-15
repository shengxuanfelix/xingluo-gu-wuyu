const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'reg17b'} });
  const errs=[]; win.webContents.on('console-message',(e,l,m)=>{ if(l>=2&&!/Security Warning/.test(m)) errs.push(m); });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2400));
  const step = async (scene) => {
    const o = await win.webContents.executeJavaScript(`(function(){
      World.w().story.chapter=6;
      World.w().scene='${scene}'; UI.renderWorld(true);
      const p=document.getElementById('page-world');
      return { scene:'${scene}', npc:p.querySelectorAll('.fx-npc').length,
               tail:p.innerText.replace(/\\s+/g,' ').slice(-120) };
    })()`);
    console.log(JSON.stringify(o));
  };
  await step('forest');
  await step('social');
  await step('forest');
  console.log('RENDER_SRC_HAS_NPC', await win.webContents.executeJavaScript(`UI.sceneRenderers.forest.toString().indexOf('npcHTML') >= 0`));
  console.log('ERRS', errs.slice(0,4).join(' | ') || 'none');
  app.exit(0);
});
