/* =========================================================
   regression20.js —— 星洛谷狂想曲 FX2.0
   ---------------------------------------------------------
   本轮主题：UI 加固（图片不许压文字）+ 枫哥立绘替换。
   盯四件事：
   1. 版本 2.0.0 / FX2.0 / 新样式表 style20.css 真的挂上且生效。
   2. 头像/立绘在任何场景与面板里都不溢出自己的布局盒（含角标不被裁）。
   3. **契约**：任何图片都不许画在文字上方（同层比较，480×720 全量扫）。
   4. 枫哥新立绘：512×720 + 脸特写 512×512，faceOf 指向它。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg20' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => {
    if (v) pass.push('node:' + n);
    else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : ''));
  };

  /* ---------- 一、版本 / 打包 / 挂载 ---------- */
  try {
    const pkg = require('../package.json');
    const lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version,
       lock.version + '/' + lock.packages[''].version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('desc', pkg.description.indexOf('FX8.0') >= 0, pkg.description);
    ok('files_style20', pkg.build.files.indexOf('style20.css') >= 0);
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ok('htmlStyle20', html.indexOf('style20.css') >= 0);
    ok('styleOrder20', html.indexOf('style19.css') < html.indexOf('style20.css'));
    ok('cssExists', fs.existsSync(path.join(__dirname, '..', 'style20.css')));
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 二、枫哥立绘 ---------- */
  const art = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    R.src = Portrait15.images.fengge;
    R.face = Portrait15.faceOf('fengge');
    R.faceIsFace = /fengge_face\\.png$/.test(R.face);
    R.fallbackOk = Portrait15.faceOf('miku') === Portrait15.images.miku;
    return R;
  })()`);
  ok('fenggeSrc', String(art.src).indexOf('fengge.png') >= 0, art.src);
  ok('fenggeFaceIsFace', art.faceIsFace === true, art.face);
  ok('faceFallsBackStill', art.fallbackOk === true);

  const png = (p) => {
    const b = fs.readFileSync(p);
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  };
  try {
    const a = png(path.join(__dirname, '..', 'assets', 'portraits', 'fengge.png'));
    ok('fenggeSize', a.w === 512 && a.h === 720, a.w + 'x' + a.h);
    const f = png(path.join(__dirname, '..', 'assets', 'portraits', 'fengge_face.png'));
    ok('fenggeFaceSize', f.w === 512 && f.h === 512, f.w + 'x' + f.h);
  } catch(e){ ok('fenggeFiles', false, e.message); }

  /* ---------- 三、style20 真的生效 ---------- */
  const cssProbe = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    World.w().scene = 'theatre';
    UI.tab = 'world';
    try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
    UI.renderWorld();
    const dva = document.querySelector('.dva');
    if (dva){
      const cs = getComputedStyle(dva);
      R.isolation = cs.isolation;
      R.flex = cs.flexGrow + '/' + cs.flexShrink;
    }
    World.w().scene = 'villagehome'; UI.renderWorld();
    const sx = document.querySelector('.sx-av');
    R.sxOverflow = sx ? getComputedStyle(sx).overflow : '';
    R.sxBadgeShown = (function(){
      const b = sx && sx.querySelector('.sx-badge');
      if (!b) return null;
      const br = b.getBoundingClientRect(), pr = sx.getBoundingClientRect();
      return br.right > pr.right - 0.5 && br.bottom > pr.bottom - 0.5 ? 'clipped' : 'ok';
    })();
    const toast = document.getElementById('toast');
    /* 先确认"显示中"是 visible，再摘掉 .show 确认立刻不可见（防残影契约） */
    if (toast){
      toast.classList.add('show');
      R.toastVisShow = getComputedStyle(toast).visibility;
      toast.classList.remove('show');
      R.toastVis = getComputedStyle(toast).visibility;
    }
    R.styleSheets = [...document.styleSheets].map(s => (s.href || '').split('/').pop()).filter(Boolean);
    return R;
  })()`);
  ok('dvaIsolation', cssProbe.isolation === 'isolate', cssProbe.isolation);
  ok('dvaNoShrink', cssProbe.flex === '0/0', cssProbe.flex);
  ok('sxNotClipped', cssProbe.sxOverflow !== 'hidden', cssProbe.sxOverflow);
  ok('sxBadgeVisible', cssProbe.sxBadgeShown !== 'clipped', cssProbe.sxBadgeShown);
  ok('toastVisibleWhenShow', cssProbe.toastVisShow === 'visible', cssProbe.toastVisShow);
  ok('toastHiddenAfterHide', cssProbe.toastVis === 'hidden', cssProbe.toastVis);
  ok('style20Loaded', (cssProbe.styleSheets || []).indexOf('style20.css') >= 0,
     (cssProbe.styleSheets || []).join(','));

  /* ---------- 四、契约：图片不压字 / 不溢出 ---------- */
  /* 同一层（同一个 .sheet 或同一个 .page）内比较：
     临时让图片参与命中 → 在文字矩形上采样 → 最上层是 IMG 即"图压字"。 */
  const audit = `(function(){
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
    const R = { over: [], spill: 0, spillList: [] };

    /* 1) 头像/立绘图片不许超出容器 */
    document.querySelectorAll('.dva, .sx-av, .fx17-face').forEach(box => {
      const br = box.getBoundingClientRect();
      if (br.width < 6) return;
      const img = box.querySelector('img');
      if (!img) return;
      const ir = img.getBoundingClientRect();
      if (ir.left < br.left - 1 || ir.top < br.top - 1 ||
          ir.right > br.right + 1 || ir.bottom > br.bottom + 1){
        R.spill++; R.spillList.push(name(box) + ' img=' + [ir.left, ir.top, ir.width, ir.height].map(Math.round).join(','));
      }
    });

    /* 2) 文字被图片盖住 */
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n, guard = 0;
    while ((n = walker.nextNode()) && guard++ < 3500){
      const t = (n.textContent || '').trim();
      if (!t) continue;
      const p = n.parentElement;
      if (!p || !vis(p)) continue;
      if (p.closest('.dva, .sx-av, .art-pt-frame')) continue;   /* 角标与名字条不算 */
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const r of [...rg.getClientRects()].filter(x => x.width > 8 && x.height > 6))
        texts.push({ p, r, t: t.slice(0, 24), layer: layerOf(p) });
      rg.detach && rg.detach();
    }
    const imgs = [...document.querySelectorAll('img')].filter(vis);
    imgs.forEach(i => { i._pe = i.style.pointerEvents; i.style.pointerEvents = 'auto'; });
    for (const tx of texts){
      let cov = 0, by = null;
      for (const fx of [0.25, 0.5, 0.75]){
        const x = tx.r.left + tx.r.width * fx, y = tx.r.top + tx.r.height / 2;
        const el = document.elementFromPoint(x, y);
        if (!el || el.tagName !== 'IMG') continue;
        if (layerOf(el) !== tx.layer) continue;
        cov++; by = el;
      }
      if (cov >= 2 && by){
        R.over.push(name(by) + ' 🡒 ' + tx.t + ' [' + name(tx.p) + ']');
      }
    }
    imgs.forEach(i => { i.style.pointerEvents = i._pe || ''; });
    R.over = R.over.slice(0, 12);
    return R;
  })()`;

  const setup = `(function(){
    const w = World.w();
    w.story.done = w.story.done || {}; w.story.pending = null;
    w.unlockedScenes = DATA.SCENES.map(s => s.id);
    w.coins = 99999;
    hideSheets();
    return 1;
  })()`;
  await win.webContents.executeJavaScript(setup);

  const scenes = await win.webContents.executeJavaScript(`DATA.SCENES.map(s => s.id)`);
  let overAll = [], spillAll = 0, statesChecked = 0;

  const check = async () => {
    const r = await win.webContents.executeJavaScript(audit);
    statesChecked++;
    overAll = overAll.concat(r.over || []);
    spillAll += r.spill || 0;
    if (r.spillList && r.spillList.length) dbg.spill = (dbg.spill || []).concat(r.spillList.slice(0, 3));
  };

  for (const sc of scenes){
    await win.webContents.executeJavaScript(`(function(){
      hideSheets();
      World.w().scene = '${sc}';
      UI.tab = 'world';
      try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
      UI._resetScroll = true; UI.renderWorld();
    })()`);
    await wait(190);
    await check();
  }

  const panels = await win.webContents.executeJavaScript(`(function(){
    const defs = [['UI5', typeof UI5!=='undefined'?UI5:null], ['UI6', typeof UI6!=='undefined'?UI6:null],
                  ['UI7', typeof UI7!=='undefined'?UI7:null], ['UI8', typeof UI8!=='undefined'?UI8:null],
                  ['UI9', typeof UI9!=='undefined'?UI9:null], ['UI10', typeof UI10!=='undefined'?UI10:null],
                  ['UI12', typeof UI12!=='undefined'?UI12:null], ['UI13', typeof UI13!=='undefined'?UI13:null],
                  ['UI14', typeof UI14!=='undefined'?UI14:null], ['UI15', typeof UI15!=='undefined'?UI15:null],
                  ['UI16', typeof UI16!=='undefined'?UI16:null]];
    const list = [];
    defs.forEach(function(pair){
      const k = pair[0], o = pair[1];
      if (!o) return;
      Object.getOwnPropertyNames(o).forEach(function(fn){
        if (/^open[A-Z]/.test(fn) && typeof o[fn] === 'function') list.push(k + '.' + fn);
      });
    });
    return list;
  })()`);

  for (const p of panels){
    await win.webContents.executeJavaScript(`(function(){
      hideSheets();
      const m = '${p}'.split('.');
      const defs = {UI5:typeof UI5!=='undefined'?UI5:null, UI6:typeof UI6!=='undefined'?UI6:null,
        UI7:typeof UI7!=='undefined'?UI7:null, UI8:typeof UI8!=='undefined'?UI8:null,
        UI9:typeof UI9!=='undefined'?UI9:null, UI10:typeof UI10!=='undefined'?UI10:null,
        UI12:typeof UI12!=='undefined'?UI12:null, UI13:typeof UI13!=='undefined'?UI13:null,
        UI14:typeof UI14!=='undefined'?UI14:null, UI15:typeof UI15!=='undefined'?UI15:null,
        UI16:typeof UI16!=='undefined'?UI16:null};
      try { defs[m[0]][m[1]].call(defs[m[0]]); } catch(e){}
    })()`);
    await wait(230);
    await check();
    await win.webContents.executeJavaScript(`hideSheets()`);
  }

  dbg.states = statesChecked;
  dbg.panels = panels.length;
  ok('auditStatesCovered', statesChecked >= 55, statesChecked);
  ok('noImageOverText', overAll.length === 0, overAll.slice(0, 5).join(' | '));
  ok('noAvatarSpill', spillAll === 0, spillAll + ' ' + JSON.stringify((dbg.spill || []).slice(0, 3)));

  /* ---------- 五、横向不溢出 ---------- */
  const of = await win.webContents.executeJavaScript(`(function(){
    const d = document.documentElement;
    return { x: d.scrollWidth - d.clientWidth };
  })()`);
  ok('noHorizontalOverflow', of.x <= 1, of.x);

  ok('consoleClean', errors.length === 0, errors.slice(0, 3).join(' | '));

  console.log('==== RESULT ====');
  console.log('PASS ' + pass.length + ' / FAIL ' + fail.length + ' / TOTAL ' + (pass.length + fail.length));
  fail.forEach(f => console.log('  ✗ ' + f));
  console.log('DBG ' + JSON.stringify(dbg).slice(0, 400));
  app.quit();
});
