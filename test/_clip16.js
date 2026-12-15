const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2300));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().scene='diner'; UI.renderWorld(true);
    const out=[];
    document.querySelectorAll('#page-world .r-d, #page-world .sh-d, #page-world .card-d').forEach(el=>{
      if (el.scrollWidth > el.clientWidth + 2){
        let card = el.closest('.card');
        out.push({ card: card ? (card.querySelector('.card-t')||{innerText:''}).innerText.trim().slice(0,20) : '-',
                   cls: el.className, txt: el.textContent.trim(), cw: el.clientWidth, sw: el.scrollWidth });
      }
    });
    return out;
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
