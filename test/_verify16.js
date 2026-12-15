/* FX1.6 可见性验收：餐厅 / 深渊 / 社区 是否真的能从界面点到 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:720, webPreferences:{contextIsolation:true} });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => { if (lvl >= 2 && !/Security Warning/.test(msg)) errs.push(msg); });
  await win.loadFile(path.join(__dirname,'..','index.html'));
  await new Promise(r=>setTimeout(r,2400));

  const r = await win.webContents.executeJavaScript(`(function(){
    hideSheets();
    const t=document.querySelector('.tab[data-tab="world"]'); if(t)t.click();
    World.w().scene='town'; UI.renderWorld(true);
    const out={};
    // 1. 场景栏
    const chips=[...document.querySelectorAll('#sceneBar .scene-chip')];
    out.barIds = chips.map(c=>c.dataset.id||'atlas');
    out.barText = chips.map(c=>c.textContent.trim());
    out.hasMoreClass = document.getElementById('sceneBar').classList.contains('has-more');
    // 2. 图鉴覆盖
    out.groups = UI5.atlasGroups().map(g=>g.name+':'+g.ids.length);
    const listed={}; UI5.atlasGroups().forEach(g=>g.ids.forEach(i=>listed[i]=1));
    out.missing = DATA.SCENES.map(s=>s.id).filter(id=>!listed[id]);
    out.dupes = (function(){const seen={},d=[];UI5.atlasGroups().forEach(g=>g.ids.forEach(i=>{if(seen[i])d.push(i);seen[i]=1;}));return d;})();
    out.abyssGroup = (UI5.atlasGroups().find(g=>g.ids.indexOf('abyss')>=0)||{}).name;
    out.sevenLand = (UI5.atlasGroups().find(g=>g.name==='远方七地')||{}).ids;
    // 3. 图鉴面板内容
    UI.actions.atlasOpen();
    const sheet=document.querySelector('.sheet');
    out.atlasText = sheet ? sheet.innerText.replace(/\\s+/g,' ') : 'NO-SHEET';
    out.atlasHasDiner = out.atlasText.indexOf('餐厅') >= 0;
    out.atlasHasAbyss = out.atlasText.indexOf('谷底深渊') >= 0;
    out.atlasHasCommunity = out.atlasText.indexOf('社区中心') >= 0;
    out.atlasHasMem = out.atlasText.indexOf('纪念柜') >= 0;
    hideSheets();
    // 4. 场景名
    out.dinerScene = DATA.SCENES.find(s=>s.id==='diner');
    out.dinerHead = (function(){ const h=UI.headRenderers.diner(); return h.replace(/<[^>]+>/g,'|').replace(/\\|+/g,'|').slice(0,120); })();
    return out;
  })()`);
  console.log(JSON.stringify(r, null, 1));
  console.log('ERRS', errs.slice(0,5).join(' | ') || 'none');

  // 截图：图鉴面板 + 餐厅
  await win.webContents.executeJavaScript(`(function(){ hideSheets(); UI.actions.atlasOpen(); return true; })()`);
  await new Promise(r2=>setTimeout(r2,700));
  fs.writeFileSync(path.join(__dirname,'_y16_atlas.png'), (await win.webContents.capturePage()).toPNG());
  await win.webContents.executeJavaScript(`(function(){ hideSheets(); World.w().scene='diner'; UI.renderWorld(true); return true; })()`);
  await new Promise(r2=>setTimeout(r2,700));
  fs.writeFileSync(path.join(__dirname,'_y16_diner.png'), (await win.webContents.capturePage()).toPNG());
  app.exit(0);
});
