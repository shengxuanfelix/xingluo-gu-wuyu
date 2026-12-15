const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:false, nodeIntegration:false, partition:'reg17'} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2400));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter=6;
    const out={};
    ['social','fishing','forest'].forEach(sc=>{
      World.w().scene=sc; UI.renderWorld(true);
      const p=document.getElementById('page-world');
      out[sc]={faces:p.querySelectorAll('.fx17-face').length,
               imgs:[...p.querySelectorAll('.fx17-face-img')].map(i=>i.getAttribute('src')),
               npc:p.querySelectorAll('.fx-npc').length,
               html:(p.querySelector('.fx-npcs')||{innerHTML:''}).innerHTML.slice(0,300)};
    });
    out.hasFenggeImg = Portrait15.hasImage('fengge');
    out.src = Portrait15.images.fengge;
    return out;
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
