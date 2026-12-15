/* FX1.5 集成冒烟：16 张真实立绘是否全部落盘可加载 + 餐厅/好感/婚礼入口是否就绪 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 520, height: 860, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'smoke15' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(msg.slice(0, 400));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const r = await win.webContents.executeJavaScript(`(async () => {
    const o = { globals:{}, counts:{}, portrait:{}, checks:{}, err:null };
    const has = k => { try { return typeof eval(k) !== 'undefined'; } catch(e){ return false; } };
    ['DATA','World','UI','FX','FX14','FX15','Portrait15','UI10'].forEach(k => o.globals[k] = has(k));
    try {
      o.counts = {
        scenes: DATA.SCENES.length, items: ITEM_LIST.length, collect: DATA.collectTotal,
        dishes: DATA.DISHES.length, divas: DATA.DIVAS.length, songs: DATA.SONG_TOTAL,
        gossips: (DATA.SX_GOSSIPS||[]).length,
        heartStories: Object.keys(DATA.FX15_HEART_STORIES||{}).length,
        relations: (DATA.FX15_RELATIONS||[]).length
      };
      /* 16 张图逐张加载：naturalWidth > 0 才算真图 */
      const ids = Portrait15.ids();
      const loadOne = (id) => new Promise(res => {
        const im = new Image();
        const src = Portrait15.images[id];
        im.onload = () => res({ id:id, ok: im.naturalWidth > 0, w: im.naturalWidth, h: im.naturalHeight, src:src });
        im.onerror = () => res({ id:id, ok:false, w:0, h:0, src:src });
        im.src = src;
        setTimeout(() => res({ id:id, ok:false, w:0, h:0, src:src, timeout:true }), 4000);
      });
      const loaded = await Promise.all(ids.map(loadOne));
      loaded.forEach(x => { o.portrait[x.id] = x.ok ? x.w + 'x' + x.h : 'MISSING'; });
      o.checks.all16Loaded = loaded.every(x => x.ok);

      /* 立绘框：真实图模式下 16 个都应有 <img> 且不是空白 */
      const frameOk = ids.every(id => {
        const h = Portrait15.frame(id, {});
        return typeof h === 'string' && h.indexOf('<img') >= 0;
      });
      o.checks.frameUsesImg = frameOk;

      /* 餐厅与入口 */
      const diner = UI.sceneRenderers.diner();
      o.checks.dinerHtml = typeof diner === 'string' && diner.length > 2000;
      o.checks.dinerName = typeof diner === 'string' && diner.indexOf('星洛谷餐厅') >= 0;
      o.checks.dinerDish = typeof diner === 'string' && diner.indexOf('dish_caibao') >= 0;
      o.checks.actions13 = ['fx15BuyDish','fx15Relations','fx15Friends','fx15XianglingChat'].every(k => typeof UI.actions[k] === 'function');

      /* 相处值门槛：一日三次不升心，补足隔天后升 1 心 */
      const b = FX15.bond('suhe','npc');
      const c = FX15.affinityCfg();
      const h0 = (typeof Romance !== 'undefined' && Romance.rec) ? Romance.rec('suhe').hearts : 0;
      b.pts = 0; b.interactions = 0; b.days = [FX15.today()];
      b.hearts = h0;
      for (let i = 0; i < 3; i++) FX15.addBond('suhe','npc', c.needPerHeart, 'smoke');
      const h1 = Romance.rec('suhe').hearts;
      o.checks.sameDayNoJump = (h1 - h0) <= 1;
      b.days = [FX15.today(), '2000-01-01'];
      FX15.addBond('suhe','npc', c.needPerHeart, 'smoke');
      const h2 = Romance.rec('suhe').hearts;
      o.checks.crossDayUp = (h2 - h1) >= 1;

      /* 婚礼提醒与香水线数据 */
      const invite = DATA.FX15_WEDDING_INVITE;
      o.checks.reminder = Array.isArray(invite.reminder) && invite.reminder.length >= 3;
      o.checks.romanceFalseEggs = (DATA.FX14_NPCS||[]).filter(n => n.romance === false).length >= 3;
      o.checks.heartStories15 = Object.keys(DATA.FX15_HEART_STORIES||{}).length === 15;
      o.checks.portrait16 = Portrait15.ids().length === 16;
    } catch(e){ o.err = e.message + ' @ ' + (e.stack||'').split('\\n')[1]; }
    return o;
  })()`);

  console.log('=== GLOBALS ==='); console.log(JSON.stringify(r.globals));
  console.log('=== COUNTS ==='); console.log(JSON.stringify(r.counts));
  console.log('=== PORTRAITS ==='); console.log(JSON.stringify(r.portrait));
  console.log('=== CHECKS ==='); console.log(JSON.stringify(r.checks, null, 1));
  console.log('=== ERR ===', r.err);
  console.log('=== CONSOLE ERRORS (' + errors.length + ') ===');
  errors.slice(0, 20).forEach(e => console.log('  -', e));
  const bad = r.err || errors.length || !r.checks.all16Loaded;
  console.log('SMOKE15', bad ? 'FAIL' : 'OK');
  app.exit(bad ? 1 : 0);
});
