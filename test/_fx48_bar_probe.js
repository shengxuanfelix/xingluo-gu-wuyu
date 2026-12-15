/* FX4.8 临时布局探针：常驻行多入口后 #sceneBar 被压到 0 宽，量出要省多少 */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'bar48probe' }
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);
  const init = await win.webContents.executeJavaScript(`(function(){
    const o = { errs:[] };
    try { story.done.ch0 = true; state.story.pending = null; } catch(e){ o.errs.push('story:'+e.message); }
    try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){ o.errs.push('hide:'+e.message); }
    try { const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click(); }
    catch(e){ o.errs.push('tab:'+e.message); }
    try { World.w().scene = 'town'; UI.renderWorld(true); } catch(e){ o.errs.push('render:'+e.message); }
    o.tab = document.querySelector('.tab[data-tab="world"]') ? document.querySelector('.tab[data-tab="world"]').className : 'none';
    o.pageClass = (document.getElementById('page-world')||{}).className;
    return o;
  })()`);
  console.log('INIT', JSON.stringify(init));
  await wait(500);

  const out = await win.webContents.executeJavaScript(`(function(){
    const rows = [];
    ['town','netcafe','festival','riverbank','square','abyss'].forEach(function(sc){
      try { World.w().scene = sc; UI.renderWorld(true); } catch(e){}
      const bar = document.querySelector('.scene-bar');
      const row = bar ? (bar.closest('.fx17-bar-row') || bar.parentElement) : null;
      const rb = bar ? bar.getBoundingClientRect() : null;
      const rr = row ? row.getBoundingClientRect() : null;
      const at = row ? row.querySelector('.scene-chip.atlas') : null;
      const ar = at ? at.getBoundingClientRect() : null;
      const kids = row ? Array.prototype.map.call(row.children, function(el){
        const r = el.getBoundingClientRect();
        return { c:String(el.className||'').replace('scene-chip ','').slice(0,26), w:Math.round(r.width) };
      }) : [];
      rows.push({ sc:sc, rowW:rr?Math.round(rr.width):null, rowScroll:row?row.scrollWidth:null,
        barW:rb?Math.round(rb.width):null, barScroll:bar?bar.scrollWidth:null,
        atlas:ar?{l:Math.round(ar.left),r:Math.round(ar.right)}:null,
        rowRight:rr?Math.round(rr.right):null,
        visible: !!(ar&&rr&&ar.right<=rr.right+0.5&&ar.left>=rr.left-0.5),
        kids:kids, chips:row?row.children.length:0 });
    });
    const pg = document.getElementById('page-world');
    return { rows:rows, page:{cw:pg?pg.clientWidth:null, sw:pg?pg.scrollWidth:null} };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  win.destroy();
  app.quit();
});
