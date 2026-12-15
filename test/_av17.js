const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2400));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().story.chapter = 6;
    const res={};
    ['social','villagehome','diner','theatre','abyss'].forEach(sc=>{
      World.w().scene=sc; UI.renderWorld(true);
      const page=document.getElementById('page-world');
      res[sc] = { imgs: [...page.querySelectorAll('img')].map(i=>({src:(i.getAttribute('src')||'').split('/').pop(), nw:i.naturalWidth, op:getComputedStyle(i).opacity})),
                  dva: page.querySelectorAll('.dva').length, art: page.querySelectorAll('.art-pt-frame').length,
                  em: page.querySelectorAll('.fxn-em').length };
    });
    return res;
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
