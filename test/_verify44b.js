'use strict';
/* _verify44b.js —— FX4.4 图鉴里程碑实机验证 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = [];
const chk = (n, v, extra) => OUT.push((v ? 'PASS ' : 'FAIL ') + n + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
setTimeout(() => { console.log(OUT.join('\n')); console.log('HARD_TIMEOUT'); app.exit(2); }, 170000);

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:720, useContentSize:true, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'v44b' } });
  const errs = [];
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Autoplay|GPU state|Failed to load resource|net::ERR/i.test(m))
      errs.push(m.slice(0, 200));
  });
  try { await win.webContents.session.clearStorageData({ storages:['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);
  const js = c => win.webContents.executeJavaScript(c).catch(e => 'ERR:' + String(e.message||e).slice(0,140));

  const base = await js(`(function(){
    return { fx44: typeof FX44, ui44: typeof UI44,
             wrapRender: !!(UI.renderWorld && UI.renderWorld._fx44Wrapped),
             wrapMuseum: !!(UI.museumHTML && UI.museumHTML._fx44Wrapped),
             tiers: (typeof FX44 !== 'undefined' ? FX44.tiers().length : -1),
             total: (typeof FX44 !== 'undefined' ? FX44.total() : -1),
             pct: (typeof FX44 !== 'undefined' ? FX44.pct() : -1) };
  })()`);
  chk('F.modulesLoaded', base && base.fx44 === 'object' && base.ui44 === 'object', base);
  chk('F.hooksInstalled', base && base.wrapRender === true && base.wrapMuseum === true, base);
  chk('F.tiers', base && base.tiers === 4 && base.total === 294, base);

  const strip = await js(`(function(){
    const h = UI.museumHTML();
    return { head: h.slice(0, 40), hasTrack: h.indexOf('fx44-track') > 0,
             hasChips: (h.match(/class="fx44-chip/g) || []).length,
             hasHint: h.indexOf('fx44-hint') > 0 || h.indexOf('fx44-note') > 0,
             len: h.length };
  })()`);
  chk('F.stripRendered', strip && strip.head.indexOf('fx44-strip') >= 0 && strip.hasTrack, strip);
  chk('F.stripChips', strip && strip.hasChips === 4, strip && strip.hasChips);

  /* 跨档：一次填到 30% */
  const cross = await js(`(function(){
    const w = World.w();
    const ids = DATA.collectIds ? DATA.collectIds().slice(0, 0) : [];
    const all = [];
    DATA.COLLECT_CATS.forEach(c => { (DATA.collectIds(c.id) || []).forEach(id => { if (all.indexOf(id) < 0) all.push(id); }); });
    const need = Math.ceil(all.length * 0.30);
    const before = FX44.found(), beforeCoins = state.coins;
    for (let i = 0; i < need; i++) w.collection.found[all[i]] = 1;
    const got = FX44.check();
    const after = FX44.found(), afterCoins = state.coins;
    return { need: need, before: before, after: after, pct: FX44.pct(),
             got: got, coinsDelta: afterCoins - beforeCoins,
             claimed: Object.keys(w.fx44.claimed) };
  })()`);
  chk('F.crossTier25', cross && cross.pct >= 25 && cross.got && cross.got.length === 1 &&
      cross.got[0].key === 't25', cross && { pct: cross.pct, got: cross.got });
  chk('F.coinsPaid', cross && cross.coinsDelta === 600, cross && cross.coinsDelta);
  chk('F.latched', cross && cross.claimed && cross.claimed.indexOf('t25') >= 0, cross && cross.claimed);

  /* 再跑一次不该重复发 */
  const again = await js(`(function(){
    const b = state.coins;
    const got = FX44.check();
    const r = FX44.check();
    return { got: got.length, got2: r.length, delta: state.coins - b };
  })()`);
  chk('F.noDoublePay', again && again.got === 0 && again.got2 === 0 && again.delta === 0, again);

  /* 通过渲染钩子也能触发：再填到 55% */
  const viaRender = await js(`(function(){
    const w = World.w();
    const all = [];
    DATA.COLLECT_CATS.forEach(c => { (DATA.collectIds(c.id) || []).forEach(id => { if (all.indexOf(id) < 0) all.push(id); }); });
    const need = Math.ceil(all.length * 0.55);
    for (let i = 0; i < need; i++) w.collection.found[all[i]] = 1;
    const b = state.coins;
    UI.renderWorld(true);
    return { pct: FX44.pct(), delta: state.coins - b, claimed: Object.keys(w.fx44.claimed) };
  })()`);
  chk('F.renderHookClaims', viaRender && viaRender.pct >= 50 && viaRender.delta === 1600 &&
      viaRender.claimed.indexOf('t50') >= 0, viaRender);

  /* 满册 */
  const full = await js(`(function(){
    const w = World.w();
    const all = [];
    DATA.COLLECT_CATS.forEach(c => { (DATA.collectIds(c.id) || []).forEach(id => { if (all.indexOf(id) < 0) all.push(id); }); });
    all.forEach(id => { w.collection.found[id] = 1; });
    const b = state.coins;
    UI.renderWorld(true);
    return { pct: FX44.pct(), delta: state.coins - b, claimed: Object.keys(w.fx44.claimed).sort(),
             letters: FX44.letters().length, found: FX44.found(), total: FX44.total() };
  })()`);
  chk('F.fullPaid', full && full.pct === 100 && full.delta === 3600 + 9000, full);
  chk('F.allClaimed', full && full.claimed.length === 4 && full.letters === 4, full);

  /* 抽屉里的短信不能出现未替换的占位符 */
  const txt = await js(`(function(){
    const h = UI.museumHTML();
    return { bad: /\\{[a-z0-9]+\\}/i.test(h), hasLine: h.indexOf('这架子是你的了') >= 0 };
  })()`);
  chk('F.noPlaceholder', txt && txt.bad === false, txt);
  chk('F.lineRendered', txt && txt.hasLine === true, txt);

  console.log(OUT.join('\n'));
  console.log('errors=', errs.length, JSON.stringify(errs.slice(0, 4)));
  app.exit(OUT.some(x => x.indexOf('FAIL') === 0) ? 1 : 0);
});
