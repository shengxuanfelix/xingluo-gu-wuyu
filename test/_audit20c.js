/* FX2.0 遮挡审计 v3：专门找"图片盖住文字"
   关键：.dva-img/.art-pt-img 带 pointer-events:none，直接 elementFromPoint 永远测不到它们。
   做法：临时把图片改成可命中 → 在每个文字矩形上采样 → 若最上层是 IMG，
   且该 IMG 与文字属于同一个「可见层」（同一个 .sheet 或同一个 .page）→ 真遮挡。
   跨层（文字在面板背后的页面里）不算。只读，独立 partition。 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const W = 480, H = 720;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: W, height: H, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit20c' }
  });
  win.webContents.setBackgroundThrottling(false);
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  await win.webContents.executeJavaScript(`(() => {
    const w = World.w();
    w.story.done = w.story.done || {}; w.story.pending = null;
    w.unlockedScenes = DATA.SCENES.map(s => s.id);
    w.coins = 99999;
    hideSheets();
    return 1;
  })()`);

  const audit = `(() => {
    const name = el => {
      if (!el || el.nodeType !== 1) return '?';
      let s = el.tagName.toLowerCase();
      if (el.id) s += '#' + el.id;
      if (typeof el.className === 'string' && el.className.trim())
        s += '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.');
      return s;
    };
    const layerOf = el => {
      const s = el.closest ? el.closest('.sheet') : null;
      if (s) return 'sheet:' + (s.id || '?');
      const p = el.closest ? el.closest('.page') : null;
      if (p) return 'page:' + (p.id || '?');
      return 'other';
    };
    const vis = el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 4 && r.height > 4;
    };

    /* 收集文字矩形 */
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n, guard = 0;
    while ((n = walker.nextNode()) && guard++ < 4000){
      const t = (n.textContent || '').trim();
      if (!t) continue;
      const p = n.parentElement;
      if (!p || !vis(p)) continue;
      if (p.closest('.dva, .sx-av, .art-pt-frame')) continue; /* 角标/名字条不算 */
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const r of [...rg.getClientRects()].filter(x => x.width > 8 && x.height > 6)){
        texts.push({ p, r, t: t.slice(0, 26), layer: layerOf(p) });
      }
      rg.detach && rg.detach();
    }

    /* 临时放开图片命中 */
    const imgs = [...document.querySelectorAll('img')].filter(vis);
    imgs.forEach(i => { i._pe = i.style.pointerEvents; i.style.pointerEvents = 'auto'; });

    const hits = [];
    for (const tx of texts){
      let covered = 0, by = null;
      const pts = [
        [tx.r.left + tx.r.width * 0.25, tx.r.top + tx.r.height / 2],
        [tx.r.left + tx.r.width * 0.5, tx.r.top + tx.r.height / 2],
        [tx.r.left + tx.r.width * 0.75, tx.r.top + tx.r.height / 2]
      ];
      for (const [x, y] of pts){
        const el = document.elementFromPoint(x, y);
        if (!el) continue;
        let img = null;
        if (el.tagName === 'IMG') img = el;
        else if (el.querySelector) img = null;
        if (!img) continue;
        const ir = img.getBoundingClientRect();
        if (x < ir.left || x > ir.right || y < ir.top || y > ir.bottom) continue;
        if (layerOf(img) !== tx.layer) continue;   /* 跨层不算 */
        covered++; by = img;
      }
      if (covered >= 2 && by){
        hits.push({
          text: tx.t, textEl: name(tx.p), layer: tx.layer,
          img: name(by), src: (by.getAttribute('src') || '').split('/').pop(),
          imgRect: [Math.round(by.getBoundingClientRect().left), Math.round(by.getBoundingClientRect().top),
                    Math.round(by.getBoundingClientRect().width), Math.round(by.getBoundingClientRect().height)],
          textRect: [Math.round(tx.r.left), Math.round(tx.r.top), Math.round(tx.r.width), Math.round(tx.r.height)]
        });
      }
    }
    imgs.forEach(i => { i.style.pointerEvents = i._pe || ''; });
    return hits;
  })()`;

  const results = [];
  const run = async (label, code) => {
    await win.webContents.executeJavaScript(code).catch(()=>{});
    await wait(280);
    const issues = await win.webContents.executeJavaScript(audit);
    if (issues.length) results.push({ state: label, issues });
  };

  const scenes = await win.webContents.executeJavaScript(`DATA.SCENES.map(s => s.id)`);
  for (const sc of scenes){
    await run('scene:' + sc, `(() => { hideSheets(); World.w().scene='${sc}'; UI.tab='world';
      try{document.querySelector('[data-tab="world"]').click();}catch(e){}
      UI._resetScroll=true; UI.renderWorld(); })()`);
  }

  const panels = await win.webContents.executeJavaScript(`(() => {
    const defs = [['UI5', typeof UI5!=='undefined'?UI5:null], ['UI6', typeof UI6!=='undefined'?UI6:null],
                  ['UI7', typeof UI7!=='undefined'?UI7:null], ['UI8', typeof UI8!=='undefined'?UI8:null],
                  ['UI9', typeof UI9!=='undefined'?UI9:null], ['UI10', typeof UI10!=='undefined'?UI10:null],
                  ['UI12', typeof UI12!=='undefined'?UI12:null], ['UI13', typeof UI13!=='undefined'?UI13:null],
                  ['UI14', typeof UI14!=='undefined'?UI14:null], ['UI15', typeof UI15!=='undefined'?UI15:null],
                  ['UI16', typeof UI16!=='undefined'?UI16:null]];
    const list = [];
    defs.forEach(([k,o]) => { if(!o) return;
      Object.getOwnPropertyNames(o).forEach(fn => {
        if (/^open[A-Z]/.test(fn) && typeof o[fn]==='function') list.push(k+'.'+fn);
      });
    });
    return list;
  })()`);
  for (const p of panels){
    await run(p, `(() => {
      hideSheets();
      const m='${p}'.split('.');
      const defs={UI5:typeof UI5!=='undefined'?UI5:null,UI6:typeof UI6!=='undefined'?UI6:null,
        UI7:typeof UI7!=='undefined'?UI7:null,UI8:typeof UI8!=='undefined'?UI8:null,
        UI9:typeof UI9!=='undefined'?UI9:null,UI10:typeof UI10!=='undefined'?UI10:null,
        UI12:typeof UI12!=='undefined'?UI12:null,UI13:typeof UI13!=='undefined'?UI13:null,
        UI14:typeof UI14!=='undefined'?UI14:null,UI15:typeof UI15!=='undefined'?UI15:null,
        UI16:typeof UI16!=='undefined'?UI16:null};
      try { defs[m[0]][m[1]].call(defs[m[0]]); } catch(e){}
      hideToast && hideToast();
    })()`);
    await win.webContents.executeJavaScript(`hideSheets()`);
  }

  fs.writeFileSync(path.join(__dirname, '_audit20c.json'), JSON.stringify(results, null, 1));
  const agg = new Map();
  for (const r of results) for (const i of r.issues){
    const k = i.img + ' 压 ' + i.textEl;
    if (!agg.has(k)) agg.set(k, { k, n: 0, s: i, sts: new Set() });
    const a = agg.get(k); a.n++; a.sts.add(r.state);
  }
  const rows = [...agg.values()].sort((a, b) => b.n - a.n);
  console.log('==== IMG OVER TEXT ====');
  rows.forEach(a => {
    console.log(a.k + '  x' + a.n + '  @' + [...a.sts].slice(0, 4).join(','));
    console.log('   "' + a.s.text + '"  img=' + a.s.imgRect + ' text=' + a.s.textRect);
  });
  console.log('PAIRS=' + rows.length + ' STATES=' + results.length);
  app.quit();
}).catch(e => { console.log('FATAL', e && e.stack || e); app.quit(); });
