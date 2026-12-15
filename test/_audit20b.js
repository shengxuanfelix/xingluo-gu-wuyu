/* FX2.0 遮挡审计 v2：判断"文字是否真的被别的东西挡住"
   方法：对每段可见文字取中心点 elementFromPoint（图片默认 pointer-events:none），
   若最上层元素不在该文字自己的祖先链上 → 文字被覆盖。
   只读，独立 partition。 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));
const WIDTHS = [456, 980];

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: WIDTHS[0], height: 900, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit20b' }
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
    const vis = el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 4 && r.height > 4;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad = [];
    let n, guard = 0;
    while ((n = walker.nextNode()) && guard++ < 4000){
      const t = (n.textContent || '').trim();
      if (!t || t.length < 1) continue;
      const p = n.parentElement;
      if (!p || !vis(p)) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rects = [...rg.getClientRects()].filter(r => r.width > 8 && r.height > 6);
      for (const r of rects){
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) continue;
        const hit = document.elementFromPoint(x, y);
        if (!hit) continue;
        const okChain = hit === p || p.contains(hit) || hit.contains(p);
        if (okChain) continue;
        /* 被谁挡住：找挡住层的最近"有名字"的容器 */
        let occ = hit, dep = 0;
        while (occ && occ !== document.body && dep < 4 && !occ.id && !occ.className){ occ = occ.parentElement; dep++; }
        bad.push({
          text: t.slice(0, 24),
          textEl: name(p),
          occ: name(occ || hit),
          occTag: (occ || hit).tagName,
          hasImg: !!(occ && (occ.tagName === 'IMG' || (occ.querySelector && occ.querySelector('img')))),
          rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]
        });
        break;
      }
      rg.detach && rg.detach();
    }
    /* 去重 */
    const seen = new Set(), uniq = [];
    for (const b of bad){
      const k = b.text + '|' + b.occ;
      if (seen.has(k)) continue;
      seen.add(k); uniq.push(b);
    }
    return uniq.slice(0, 40);
  })()`;

  const results = [];
  for (const w of WIDTHS){
    win.setSize(w, 900);
    await wait(400);

    const scenes = await win.webContents.executeJavaScript(`DATA.SCENES.map(s => s.id)`);
    const states = scenes.map(sc => ['scene:' + sc,
      `hideSheets(); World.w().scene='${sc}'; UI.tab='world';
       try{document.querySelector('[data-tab="world"]').click();}catch(e){}
       UI._resetScroll=true; UI.renderWorld();`]);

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

    for (const [label, code] of states){
      await win.webContents.executeJavaScript(`(() => { ${code} })()`);
      await wait(260);
      const issues = await win.webContents.executeJavaScript(audit);
      if (issues.length) results.push({ w, state: label, issues });
    }

    for (const p of panels){
      await win.webContents.executeJavaScript(`(() => {
        hideSheets();
        const m='${p}'.split('.');
        const defs={UI5:typeof UI5!=='undefined'?UI5:null,UI6:typeof UI6!=='undefined'?UI6:null,
          UI7:typeof UI7!=='undefined'?UI7:null,UI8:typeof UI8!=='undefined'?UI8:null,
          UI9:typeof UI9!=='undefined'?UI9:null,UI10:typeof UI10!=='undefined'?UI10:null,
          UI12:typeof UI12!=='undefined'?UI12:null,UI13:typeof UI13!=='undefined'?UI13:null,
          UI14:typeof UI14!=='undefined'?UI14:null,UI15:typeof UI15!=='undefined'?UI15:null,
          UI16:typeof UI16!=='undefined'?UI16:null};
        try { defs[m[0]][m[1]].call(defs[m[0]]); } catch(e){}
      })()`);
      await wait(300);
      const issues = await win.webContents.executeJavaScript(audit);
      if (issues.length) results.push({ w, state: p, issues });
      await win.webContents.executeJavaScript(`hideSheets()`);
    }
  }

  fs.writeFileSync(path.join(__dirname, '_audit20b.json'), JSON.stringify(results, null, 1));
  const agg = new Map();
  for (const r of results) for (const i of r.issues){
    const k = i.textEl + ' ← ' + i.occ;
    if (!agg.has(k)) agg.set(k, { k, n: 0, img: i.hasImg, sample: i, states: new Set(), widths: new Set() });
    const a = agg.get(k); a.n++; a.states.add(r.state); a.widths.add(r.w);
    if (i.hasImg) a.img = true;
  }
  const rows = [...agg.values()].sort((a, b) => b.n - a.n);
  console.log('==== OCCLUDED TEXT ====');
  rows.slice(0, 30).forEach(a => {
    console.log((a.img ? '[IMG] ' : '[---] ') + a.k + '  x' + a.n + '  w' + [...a.widths].join('/') +
      '  @' + [...a.states].slice(0, 3).join(','));
    console.log('        "' + a.sample.text + '"');
  });
  console.log('TOTAL_PAIRS=' + rows.length + '  IMG_PAIRS=' + rows.filter(r => r.img).length);
  console.log('STATES=' + results.length);
  app.quit();
}).catch(e => { console.log('FATAL', e && e.stack || e); app.quit(); });
