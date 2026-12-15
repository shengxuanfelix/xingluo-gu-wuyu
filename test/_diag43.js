'use strict';
/* _diag43.js —— FX4.3 复核三处疑似缺陷：图鉴分母 / 场景栏 chip 裁切 / 钓鱼覆盖层残留 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(() => { console.log('HARD_TIMEOUT'); app.exit(2); }, 170000);
app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({ width:480, height:720, useContentSize:true, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'diag43' } });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Autoplay|GPU state|Failed to load resource|net::ERR/i.test(m))
      errs.push(m.slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const js = c => win.webContents.executeJavaScript(c).catch(e => 'ERR:' + String(e.message||e).slice(0,140));

  /* 跳过序章 */
  console.log('setup=', JSON.stringify(await js(`(function(){
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){ return 'story:'+e.message; }
    document.body.classList.add('tw-done'); return 'ok'; })()`)));

  /* ---------- 1 图鉴分母 ---------- */
  console.log('atlas=', JSON.stringify(await js(`(function(){
    const L = ITEM_LIST || [];
    const col = L.filter(i => i.collect);
    const ids = {}; col.forEach(i => { ids[i.id] = (ids[i.id]||0)+1; });
    const dup = Object.keys(ids).filter(k => ids[k] > 1);
    /* 有 collect 但没有任何产出路径（不在商店 / 不在掉落 / 不在奖励） */
    return { itemList:L.length, collect:col.length, collectTotal:DATA.collectTotal,
             found:World.foundCount(), dupIds:dup.slice(0,10), dupN:dup.length };
  })()`), null, 1));

  /* ---------- 2 场景栏 chip 可见性 ---------- */
  console.log('chips=', JSON.stringify(await js(`(function(){
    const ids = (DATA.SCENES||[]).map(s=>s.id).concat(['tavern','netcafe','exchange']);
    const bad = [];
    let total = 0;
    ids.forEach(sc => {
      try {
        World.w().scene = sc;
        UI.renderWorld(true);
        const bar = document.getElementById('sceneBar');
        if (!bar) return;
        const br = bar.getBoundingClientRect();
        Array.prototype.forEach.call(bar.querySelectorAll('.scene-chip'), el => {
          total++;
          const r = el.getBoundingClientRect();
          if (r.width < 2) return;
          const vis = Math.max(0, Math.min(r.right, br.right) - Math.max(r.left, br.left));
          if (vis < r.width - 1) bad.push({ scene:sc, t:(el.textContent||'').trim().slice(0,8),
            act:el.getAttribute('data-act'), clipped:Math.round(r.width - vis), w:Math.round(r.width) });
        });
      } catch(e){ bad.push({ scene:sc, err:String(e).slice(0,60) }); }
    });
    return { total, badN:bad.length, bad:bad.slice(0, 12) };
  })()`), null, 1));

  /* ---------- 3 钓鱼覆盖层残留 ---------- */
  console.log('pond=', JSON.stringify(await js(`(function(){
    const out = {};
    try {
      UI5.goScene('pond');
      UI.renderWorld(true);
    } catch(e){ out.goScene = String(e).slice(0,80); }
    const before = document.querySelectorAll('.sheet, .overlay, [id^="fx"]').length;
    /* 找一个和鱼塘有关的入口 */
    const btns = Array.prototype.slice.call(document.querySelectorAll('[data-act]'))
      .filter(b => /pond|fish/i.test(b.getAttribute('data-act')||'') || /鱼/.test(b.textContent||''));
    out.acts = btns.map(b => b.getAttribute('data-act')).slice(0, 8);
    if (btns[0]) btns[0].click();
    out.sheetsAfterOpen = document.querySelectorAll('.sheet').length;
    try { hideSheets(); } catch(e){}
    out.sheetsAfterHide = document.querySelectorAll('.sheet').length;
    World.w().scene = 'farm'; UI.renderWorld(true);
    out.sheetsAfterScene = document.querySelectorAll('.sheet').length;
    out.leftoverIds = Array.prototype.slice.call(document.querySelectorAll('.sheet'))
      .map(s => s.id || s.className).slice(0, 6);
    out.before = before;
    return out;
  })()`), null, 1));

  console.log('errors=', errs.length, JSON.stringify(errs.slice(0,6)));
  app.exit(0);
});
