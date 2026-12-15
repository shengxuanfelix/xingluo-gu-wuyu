const { app, BrowserWindow } = require('electron');
const path = require('path');
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2500));
  const o = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().scene='theatre'; UI.renderWorld(true);
    const im=document.querySelector('#page-world .dva-img');
    im.classList.add('is-ready');
    const cs=getComputedStyle(im);
    const parent=im.parentElement;
    const pcs=getComputedStyle(parent);
    // 找命中的规则
    const hits=[];
    for (const ss of document.styleSheets){
      let rules=[]; try{ rules=ss.cssRules||[]; }catch(e){ continue; }
      for (const r of rules){
        if (r.selectorText && r.selectorText.indexOf('dva') >= 0)
          hits.push((ss.href||'inline').split('/').pop() + ' :: ' + r.selectorText + ' {' + r.style.cssText.slice(0,80) + '}');
      }
    }
    return { opacity: cs.opacity, display: cs.display, visibility: cs.visibility,
      inline: im.getAttribute('style'), parentOpacity: pcs.opacity, parentOverflow: pcs.overflow,
      parentCls: parent.className, hits: hits.slice(0,10) };
  })()`);
  console.log(JSON.stringify(o,null,1));
  app.exit(0);
});
