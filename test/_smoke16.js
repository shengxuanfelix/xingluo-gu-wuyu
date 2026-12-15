/* FX1.6 冒烟：加载 / 控制台错误 / 社区 / 深渊 / 立绘头像 / HUD */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 560, height: 900, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'smoke16' }
  });
  const errs = [];
  win.webContents.on('console-message', (e, level, msg) => {
    if (level >= 2) errs.push(msg);
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2800);

  const js = s => win.webContents.executeJavaScript(s);
  const out = {};
  out.globals = await js(`({
    FX16: typeof FX16, UI13: typeof UI13,
    community: !!DATA.SCENES.find(s=>s.id==='community'),
    memItems: DATA.FX16_ABYSS_MEMORY.items.length,
    collectTotal: DATA.collectTotal
  })`);

  out.community = await js(`(() => {
    World.w().unlockedScenes = DATA.SCENES.map(s=>s.id);
    World.w().scene = 'community';
    document.querySelector('[data-tab="world"]').click();
    UI._resetScroll = true; UI.renderWorld(true);
    const body = document.getElementById('sceneBody');
    return {
      head: document.getElementById('sceneHead').textContent.trim().slice(0,40),
      cards: body.querySelectorAll('.card').length,
      posts: body.querySelectorAll('.fx16-post').length,
      wishes: body.querySelectorAll('.fx16-wish').length,
      wall: body.querySelectorAll('.fx16-wall-row').length,
      mem: body.querySelectorAll('.fx16-mem-cell').length
    };
  })()`);

  out.like = await js(`(() => {
    const btn = document.querySelector('.fx16p-like');
    if (!btn) return 'no-btn';
    const before = FX16.ensure().points;
    btn.click();
    return { before, after: FX16.ensure().points };
  })()`);
  await wait(300);

  out.claim = await js(`(() => {
    const w = FX16.weekWishes()[0];
    if (!w) return 'none';
    const c = FX16.rawCounters();
    FX16.ensure().week.base = Object.assign({}, FX16.ensure().week.base, { [w.counter]: (c[w.counter]||0) - w.need });
    const r = FX16.claimWish(w.id);
    return { ok:r.ok, msg:r.msg||'', done: FX16.wishState(w).claimed };
  })()`);

  out.abyss = await js(`(() => {
    World.w().scene = 'abyss';
    UI._resetScroll = true; UI.renderWorld(true);
    FX14.abyss().best = 12;
    const got = FX16.checkAbyssMemory();
    return { best: FX14.abyss().best, got: got.length, mem: FX16.memCount()+'/'+FX16.memTotal(),
             cards: document.getElementById('sceneBody').querySelectorAll('.card').length };
  })()`);

  out.atlas = await js(`(() => {
    UI.actions.openAtlas();
    const t = document.getElementById('pickerBody').textContent;
    return { has7: t.indexOf('远方') >= 0, hasAbyss: t.indexOf('谷底深渊') >= 0 };
  })()`);
  await js(`hideSheets()`);

  out.theatre = await js(`(() => {
    World.w().scene = 'theatre';
    UI._resetScroll = true; UI.renderWorld(true);
    const st = document.querySelector('.stage-card');
    const m = st && st.querySelector('.stage-main');
    const img = st && st.querySelector('.dva-img');
    return { mainW: m ? Math.round(m.getBoundingClientRect().width) : null,
             noteH: (()=>{const n=st&&st.querySelector('.stage-note');return n?Math.round(n.getBoundingClientRect().height):null;})(),
             stageImgs: document.querySelectorAll('.stage-card .dva-img').length,
             allAvatars: document.querySelectorAll('.dva').length,
             imgs: document.querySelectorAll('.dva-img').length };
  })()`);

  out.social = await js(`(() => {
    World.w().scene = 'social';
    UI._resetScroll = true; UI.renderWorld(true);
    const r = document.querySelector('.row');
    const bond = document.querySelector('[data-extra="fx15-bond"]');
    return { rowH: r ? Math.round(r.getBoundingClientRect().height) : null,
             bondInsideRow: !!(bond && bond.closest('.row')),
             bonds: document.querySelectorAll('[data-extra="fx15-bond"]').length };
  })()`);

  out.hud = await js(`(() => {
    const row = document.querySelector('.hud-row');
    const clock = document.getElementById('clock');
    const btn = document.getElementById('hudRelations');
    return { scrollW: row.scrollWidth, clientW: row.clientWidth,
             clockRight: Math.round(clock.getBoundingClientRect().right),
             rowRight: Math.round(row.getBoundingClientRect().right),
             hasBtn: !!btn, coins: document.getElementById('coins').textContent,
             legacy: (()=>{const e=document.getElementById('fx15HudEntry');return e?getComputedStyle(e).display:'none';})() };
  })()`);

  out.avatarLoaded = await js(`(() => {
    const img = document.querySelector('.dva-img');
    if (!img) return 'no-img';
    return { src: img.getAttribute('src'), ready: img.classList.contains('is-ready'),
             nw: img.naturalWidth };
  })()`);
  await wait(800);
  out.avatarLoaded2 = await js(`(() => {
    const img = document.querySelector('.dva-img');
    return img ? { ready: img.classList.contains('is-ready'), nw: img.naturalWidth, opacity: getComputedStyle(img).opacity } : 'no-img';
  })()`);

  console.log(JSON.stringify(out, null, 1));
  console.log('CONSOLE_ERRORS', errs.length);
  errs.slice(0, 8).forEach(e => console.log('  !', String(e).slice(0, 200)));
  app.exit(0);
});
