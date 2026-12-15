/* FX2.0 排版审计：找出「图片压住文字」的地方
   做法：遍历全部场景 + 所有 open* 面板，逐个测量 <img> 与文本节点的包围盒，
   相交面积超过阈值且两者无包含关系 → 记为问题。
   只读，不写存档（独立 partition）。 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

const WIDTHS = [456, 980];
const OUT = path.join(__dirname, '_audit20.json');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: WIDTHS[0], height: 900, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'audit20' }
  });
  win.webContents.setBackgroundThrottling(false);
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  /* 关序章 + 解锁全部内容，保证每个面板都能开 */
  await win.webContents.executeJavaScript(`(() => {
    const w = World.w();
    w.story.done = w.story.done || {}; w.story.pending = null;
    w.unlockedScenes = DATA.SCENES.map(s => s.id);
    w.coins = 99999;
    try { FX14.ensure(); } catch(e){}
    try { FX16.ensure(); } catch(e){}
    try { FX19.ensure(); } catch(e){}
    hideSheets();
    return 'ready';
  })()`);

  const audit = `(() => {
    const vis = el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 3 && r.height > 3;
    };
    const name = el => {
      if (!el || el.nodeType !== 1) return '?';
      let s = el.tagName.toLowerCase();
      if (el.id) s += '#' + el.id;
      if (el.className && typeof el.className === 'string'){
        s += '.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.');
      }
      return s;
    };
    const imgs = [...document.querySelectorAll('img')].filter(vis).map(el => ({
      el, r: el.getBoundingClientRect(), key: name(el),
      src: (el.getAttribute('src') || '').split('/').pop()
    }));
    if (!imgs.length) return [];

    /* 文本节点包围盒 */
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())){
      const t = (n.textContent || '').trim();
      if (!t) continue;
      const p = n.parentElement;
      if (!p || !vis(p)) continue;
      const cs = getComputedStyle(p);
      if (cs.opacity === '0') continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rects = [...rg.getClientRects()].filter(r => r.width > 6 && r.height > 6);
      for (const r of rects) texts.push({ p, r, t: t.slice(0, 30), key: name(p) });
      rg.detach && rg.detach();
    }

    const out = [];
    for (const im of imgs){
      for (const tx of texts){
        if (im.el === tx.p || im.el.contains(tx.p) || tx.p.contains(im.el)) continue;
        if (tx.p.closest && tx.p.closest('.dva, .sx-av, .art-pt-frame')) continue;
        const ox = Math.max(0, Math.min(im.r.right, tx.r.right) - Math.max(im.r.left, tx.r.left));
        const oy = Math.max(0, Math.min(im.r.bottom, tx.r.bottom) - Math.max(im.r.top, tx.r.top));
        const inter = ox * oy;
        if (inter < 6) continue;
        const ratio = inter / (tx.r.width * tx.r.height);
        // 任何面积都记录
        if (ratio < 0.01) continue;
        out.push({
          img: im.key, src: im.src, text: tx.t, textEl: tx.key,
          ratio: Math.round(ratio * 100), px: Math.round(inter),
          _r: { l: tx.r.left, t: tx.r.top, w: tx.r.width, h: tx.r.height }
        });
      }
    }
    /* 命中测试：临时让图片参与命中，看文字位置上最上层是不是图片 */
    imgs.forEach(im => { im.el.style.pointerEvents = 'auto'; });
    const covered = new Set();
    for (const o of out){
      const hit = [];
      for (let k = 1; k <= 5; k++){
        const x = o._r.l + o._r.w * k / 6;
        const y = o._r.t + o._r.h * (k % 2 ? 0.35 : 0.65);
        const el = document.elementFromPoint(x, y);
        if (el && el.tagName === 'IMG') hit.push(1);
      }
      if (hit.length >= 2) covered.add(o.img + '|' + o.text);
    }
    imgs.forEach(im => { im.el.style.pointerEvents = ''; });

    /* 同一对去重 */
    const seen = new Set(), uniq = [];
    for (const o of out){
      const k = o.img + '|' + o.text;
      if (seen.has(k)) continue;
      seen.add(k); uniq.push(o);
    }
    uniq.sort((a, b) => b.px - a.px);
    return uniq.slice(0, 25).map(o => ({
      img: o.img, src: o.src, text: o.text, textEl: o.textEl,
      ratio: o.ratio, px: o.px,
      realCover: covered.has(o.img + '|' + o.text) ? 1 : 0
    }));
  })()`;

  const results = [];

  for (const w of WIDTHS){
    win.setSize(w, 900);
    await wait(400);

    /* 1) 25 个场景 */
    const scenes = await win.webContents.executeJavaScript(`DATA.SCENES.map(s => s.id)`);
    for (const sc of scenes){
      await win.webContents.executeJavaScript(`(() => {
        hideSheets();
        World.w().scene = '${sc}';
        UI.tab = 'world';
        try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
        UI._resetScroll = true; UI.renderWorld();
      })()`);
      await wait(220);
      const issues = await win.webContents.executeJavaScript(audit);
      if (issues.length) console.log('  issue @', w, 'scene:' + sc, issues.length);
      if (issues.length) results.push({ w, state: 'scene:' + sc, issues });
    }

    /* 2) 所有 open* 面板 */
    /* UI5..UI16 是模块内 const，挂不到 window 上，必须直接引用 */
    const panels = await win.webContents.executeJavaScript(`(() => {
      const defs = [['UI5', typeof UI5!=='undefined'?UI5:null], ['UI6', typeof UI6!=='undefined'?UI6:null],
                    ['UI7', typeof UI7!=='undefined'?UI7:null], ['UI8', typeof UI8!=='undefined'?UI8:null],
                    ['UI9', typeof UI9!=='undefined'?UI9:null], ['UI10', typeof UI10!=='undefined'?UI10:null],
                    ['UI12', typeof UI12!=='undefined'?UI12:null], ['UI13', typeof UI13!=='undefined'?UI13:null],
                    ['UI14', typeof UI14!=='undefined'?UI14:null], ['UI15', typeof UI15!=='undefined'?UI15:null],
                    ['UI16', typeof UI16!=='undefined'?UI16:null]];
      const list = [];
      defs.forEach(([k, o]) => {
        if (!o) return;
        Object.getOwnPropertyNames(o).forEach(fn => {
          if (/^open[A-Z]/.test(fn) && typeof o[fn] === 'function') list.push(k + '.' + fn);
        });
      });
      return list;
    })()`);
    for (const p of panels){
      const okRun = await win.webContents.executeJavaScript(`(() => {
        hideSheets();
        World.w().scene = 'villagehome';
        UI.tab = 'world'; UI.renderWorld();
        try {
          const m = '${p}'.split('.');
          const defs = {UI5:typeof UI5!=='undefined'?UI5:null, UI6:typeof UI6!=='undefined'?UI6:null,
            UI7:typeof UI7!=='undefined'?UI7:null, UI8:typeof UI8!=='undefined'?UI8:null,
            UI9:typeof UI9!=='undefined'?UI9:null, UI10:typeof UI10!=='undefined'?UI10:null,
            UI12:typeof UI12!=='undefined'?UI12:null, UI13:typeof UI13!=='undefined'?UI13:null,
            UI14:typeof UI14!=='undefined'?UI14:null, UI15:typeof UI15!=='undefined'?UI15:null,
            UI16:typeof UI16!=='undefined'?UI16:null};
          defs[m[0]][m[1]].call(defs[m[0]]);
        } catch(e){ return 'ERR ' + e.message; }
        return 'ok';
      })()`);
      await wait(260);
      const issues = await win.webContents.executeJavaScript(audit);
      if (issues.length) console.log('  issue @', w, p, issues.length);
      if (issues.length) results.push({ w, state: p + ' (' + okRun + ')', issues });
      await win.webContents.executeJavaScript(`hideSheets()`);
    }
  }

  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  /* 汇总：按 img+textEl 聚合，便于一次改一类 */
  const agg = new Map();
  for (const r of results){
    for (const i of r.issues){
      if (!i.realCover) continue;
      const k = i.img + ' >> ' + i.textEl;
      if (!agg.has(k)) agg.set(k, { k, n: 0, maxRatio: 0, sample: i, states: new Set() });
      const a = agg.get(k);
      a.n++; a.maxRatio = Math.max(a.maxRatio, i.ratio);
      a.states.add(r.state);
    }
  }
  const rows = [...agg.values()].sort((a, b) => b.maxRatio - a.maxRatio);
  console.log('REAL_COVER_PAIRS=' + rows.length);
  console.log('==== OVERLAP SUMMARY ====');
  rows.forEach(a => {
    console.log('[' + a.maxRatio + '%] ' + a.k + '  x' + a.n + '  @' + [...a.states].slice(0, 4).join(','));
    console.log('        text="' + a.sample.text + '" src=' + a.sample.src);
  });
  console.log('STATES_WITH_ISSUES=' + results.length);
  app.quit();
}).catch(e => { console.log('FATAL', e && e.stack || e); app.quit(); });
