const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  const errs=[]; win.webContents.on('console-message',(e,l,m)=>{if(l>=2&&!/Security Warning/.test(m))errs.push(m)});
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2300));
  const o = await win.webContents.executeJavaScript(`(function(){
    const out={};
    hideSheets();
    World.w().scene='abyss'; UI.renderWorld(true);
    out.html = document.getElementById('page-world').innerText.replace(/\\s+/g,' ').slice(0,300);
    out.acts = Object.keys(UI.actions).filter(k=>/abyss|fx16|card|battle/i.test(k));
    // 试着开战
    try { out.startRet = UI.actions.abyssStart ? (UI.actions.abyssStart(), 'ok') : 'no-abyssStart'; } catch(e){ out.startRet='ERR:'+e.message; }
    try { out.state = FX14.abyss(); } catch(e){ out.state='ERR:'+e.message; }
    out.inBattle = !!(out.state && out.state.inBattle);
    // 战斗界面
    const log = document.querySelector('.abyss-battle, .card-battle, #abyssBattle');
    out.battleDom = log ? log.className : 'none';
    out.bodyText = document.getElementById('page-world').innerText.replace(/\\s+/g,' ').slice(0,400);
    return out;
  })()`);
  console.log(JSON.stringify(o,null,1).slice(0,2500));
  console.log('ERRS', errs.slice(0,5).join(' | ')||'none');
  app.exit(0);
});
