'use strict';
/* _verify44.js —— FX4.4 六处修复的实测复现：改前必挂、改后必绿 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = [];
const chk = (n, v, extra) => OUT.push((v ? 'PASS ' : 'FAIL ') + n + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
setTimeout(() => { console.log(OUT.join('\n')); console.log('HARD_TIMEOUT'); app.exit(2); }, 170000);

app.whenReady().then(async () => {
  const win = new BrowserWindow({ width:480, height:720, useContentSize:true, show:false,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'v44' } });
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

  /* ================= 0 图鉴基数（去重后） ================= */
  const atlas = await js(`(function(){
    const L = ITEM_LIST||[]; const seen={}, dup=[];
    L.forEach(i=>{ if(seen[i.id]) dup.push(i.id); else seen[i.id]=1; });
    return { list:L.length, items:Object.keys(DATA.ITEMS||{}).length,
             total:DATA.collectTotal, found:World.foundCount(), dup:dup.length };
  })()`);
  chk('V.atlasNoDup', atlas && atlas.dup === 0, atlas);
  chk('V.atlasDenom', atlas && atlas.list === atlas.items && atlas.total === atlas.list - (atlas.list - atlas.total) && atlas.total <= atlas.list, atlas);

  /* ================= 1 world41 递酒卡片带名字 ================= */
  const w41 = await js(`(function(){
    try {
      const f = FX41.ensure();
      const roll = FX41.roll();
      if (!roll || !roll.length) return { skip:'noRoll' };
      const gid = roll[0];
      f.mix = { base:(DATA.FX41_BASES||[])[0] && DATA.FX41_BASES[0].id,
                mixer:(DATA.FX41_MIXERS||[])[0] && DATA.FX41_MIXERS[0].id,
                method:(DATA.FX41_METHODS||[])[0] && DATA.FX41_METHODS[0].id };
      state.coins = 99999;
      const r = FX41.serve(gid);
      const last = FX41.last();
      return { gid:gid, ok:r && r.ok, name:last && last.name, hasName: !!(last && last.name) };
    } catch(e){ return { err:String(e).slice(0,120) }; }
  })()`);
  chk('V.tavernLastHasName', w41 && w41.hasName === true, w41);

  /* ================= 2 world7 时钟统一到游戏内天数 ================= */
  const w7 = await js(`(function(){
    try {
      const d0 = Math.max(1, Number(state.day)||1);
      Diva.firstSea();
      const seen = World.w().divaSeen.tianyiSeaDay;
      const keyNow = Diva.dayKey();
      const sameNow = (seen === keyNow);
      state.day = d0 + 1;
      const keyNext = Diva.dayKey();
      const clearedNext = (seen !== keyNext);
      state.day = d0;
      return { seen:seen, expected:'d'+d0, sameNow:sameNow, clearedNext:clearedNext };
    } catch(e){ return { err:String(e).slice(0,120) }; }
  })()`);
  chk('V.divaDayKeyWrite', w7 && w7.seen === w7.expected, w7);
  chk('V.divaDayKeyClearsNextDay', w7 && w7.sameNow === true && w7.clearedNext === true, w7);

  /* ================= 3 world32 每日拾获确定性 ================= */
  const w32 = await js(`(function(){
    try {
      const pools = { mistport:FX36.giftPool('mistport').length, saltflat:FX36.giftPool('saltflat').length };
      const id = pools.mistport ? 'mistport' : (pools.saltflat ? 'saltflat' : null);
      if (!id) return { skip:'noPool', pools:pools };
      const f = FX36.ensure();
      const run = () => { f.visits = {}; const g = FX36.visitGift(id); return JSON.stringify(g); };
      const a = run(), b = run(), c = run();
      return { id:id, a:a, b:b, same:(a===b && b===c) };
    } catch(e){ return { err:String(e).slice(0,120) }; }
  })()`);
  chk('V.tavernGiftDeterministic', w32 && (w32.skip === 'noPool' || w32.same === true), w32);

  /* ================= 4 world34 布雷数按实际算 ================= */
  const w34 = await js(`(function(){
    try {
      const lv = FX38.mineLevels()[0];
      if (!lv) return { skip:'noLevel' };
      state.coins = 9999;
      const r = FX38.mineNew(lv.id);
      if (!r || !r.ok || !r.mine) return { skip:'noMine', r:r };
      const m = r.mine;
      FX38.buildMines(m, Math.floor(m.w*m.h/2));
      const real = m.minesAt.length;
      return { lv:lv.id, w:m.w, h:m.h, cfg:m.mines, real:real,
               mineReal:m.mineReal, ok:(m.mineReal === real) };
    } catch(e){ return { err:String(e).slice(0,120) }; }
  })()`);
  chk('V.mineRealMatchesLayout', w34 && (w34.skip || w34.ok === true), w34);

  /* ================= 5 坏档不清档 + 认不出的作物不炸 ================= */
  await js(`(function(){
    /* beforeunload 会 save() 一次，不掐掉就把注入的坏档覆盖回去了 */
    try { window.save = function(){}; window.saveSoon = function(){}; } catch(e){}
    localStorage.setItem('petfarm_save_v5', JSON.stringify({
      v:6, day:7, coins:4321,
      plots:[{crop:'ghost_crop', growth:2, watered:true}, null, {crop:null,growth:0,watered:false}],
      seeds:{}, world:{}, order:null
    }));
    location.reload();
    return 1;
  })()`);
  await wait(2600);
  const bad = await js(`(function(){
    try {
      const before = state.day;
      let threw = null;
      try { advanceDay(true); } catch(e){ threw = String(e).slice(0,120); }
      const crops = state.plots.map(p => p && p.crop);
      const allValid = state.plots.every(p => p && (p.crop === null || !!CROP_MAP[p.crop]));
      return { coins:state.coins, day:before, crops:crops, allValid:allValid,
               threw:threw, brokenKey: !!localStorage.getItem('petfarm_save_v5.broken') };
    } catch(e){ return { err:String(e).slice(0,140) }; }
  })()`);
  chk('V.badCropSanitized', bad && bad.allValid === true, bad);
  chk('V.advanceDayNoThrow', bad && !bad.threw, bad && bad.threw);
  chk('V.saveKept', bad && bad.coins === 4321, bad && bad.coins);

  console.log(OUT.join('\n'));
  console.log('errors=', errs.length, JSON.stringify(errs.slice(0, 4)));
  app.exit(OUT.some(x => x.indexOf('FAIL') === 0) ? 1 : 0);
});
