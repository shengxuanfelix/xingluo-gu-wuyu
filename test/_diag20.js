const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:456, height:900, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'diag20' }});
  win.webContents.setBackgroundThrottling(false);
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await wait(2000);
  const r = await win.webContents.executeJavaScript(`(() => {
    const w=World.w(); w.story.done=w.story.done||{}; w.story.pending=null;
    w.unlockedScenes=DATA.SCENES.map(s=>s.id); w.coins=99999;
    const list=[];
    ['UI5','UI6','UI7','UI8','UI9','UI10','UI12','UI13','UI14','UI15','UI16'].forEach(k=>{
      const o=window[k]; if(!o){ list.push(k+':MISSING'); return; }
      const fns=Object.getOwnPropertyNames(o).filter(f=>/^open[A-Z]/.test(f)&&typeof o[f]==='function');
      list.push(k+':'+fns.slice(0,8).join(','));
    });
    return list;
  })()`);
  console.log(r.join('\n'));
  // 试开一个面板看是否真的渲染
  const t = await win.webContents.executeJavaScript(`(() => {
    hideSheets();
    let msg='';
    try{ UI7.openGossip(); msg='ok'; }catch(e){ msg='ERR '+e.message; }
    const vis=[...document.querySelectorAll('.sheet')].filter(e=>!e.classList.contains('hidden')).map(e=>e.id);
    const imgs=document.querySelectorAll('img').length;
    return {msg, vis, imgs, scrim: !document.getElementById('scrim').classList.contains('hidden')};
  })()`);
  console.log('gossip', JSON.stringify(t));
  app.quit();
}).catch(e=>{console.log('FATAL',e&&e.stack||e);app.quit();});
