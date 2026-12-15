/* =========================================================
   regression48.js —— FX4.8「岁时 · 河湾与广场」
   被测：data48.js / world48.js(FX48) / ui48.js(UI48) / style48.css
   A 静态   B 挂载   C 既有日历   D 分布   E 经济与封顶
   F 可见性与交互   G 兼容基线   H 文案与只读
   ---------------------------------------------------------
   验证契约（跑前写死，不事后追认）：
   pass   两个虚拟场景可见可玩；七个既有节庆日各有专属事件、
          平日不误触发；水势/藏物/答案位置无系统性偏向；
          任何玩法只出不进、单日 ≤ 60🪙；UI 快照不含正确答案；
          历史包装链与硬断言基线不动
   fail   任一返还 > 1（本层无下注，等价于出现扣钱）/
          单日发放 > 60 / 位置分布偏出 0.30~0.36 /
          场景不可见 / 旧包装标记丢失 / 往 SCENES 等表 push
   confounded  同一段里同时改 payout 与随机源 -> 结论作废
   stop   页面加载挂死或落盘异常 -> 立即回滚包装
   held_constant  DATA.FX48_CFG.dailyCoinCap=60、SCENES/NPCS/
          ITEM_LIST/collectTotal 基线、FX4.5/4.6/4.7 包装链
   守卫证红：E 段临时把 findCoinMax 与 answerCoin 放大，
           封顶在时必须 ≤ 60；再临时抬掉 dailyCoinCap，
           同一路径必须明显 > 60，还原后转绿。
   ---------------------------------------------------------
   _runall.sh 只认以 TOTAL= 开头的汇总行，别加套件名前缀。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const VER = require(path.join(__dirname, '..', 'package.json')).version;
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg48' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2500);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* ---------------- A 静态（Node 侧） ---------------- */
  const html = read('index.html') || '';
  const pkg  = read('package.json') || '';
  const css  = read('style48.css') || '';
  const d48  = read('js/data48.js') || '';
  const w48  = read('js/world48.js') || '';
  const u48  = read('js/ui48.js') || '';
  const four = ['js/data48.js', 'js/world48.js', 'js/ui48.js', 'style48.css'];
  ok('A.fourFiles', four.every(f => fs.existsSync(path.join(__dirname, '..', f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style47.css') < html.indexOf('style48.css') &&
     html.indexOf('style48.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style48.css"') >= 0);
  ok('A.dataBeforeCore', html.indexOf('js/data48.js') > html.indexOf('js/data47.js') &&
     html.indexOf('js/data48.js') < html.indexOf('js/core.js'));
  ok('A.uiBeforeBoot', html.indexOf('js/ui48.js') > html.indexOf('js/ui47.js') &&
     html.indexOf('js/ui48.js') < html.indexOf('js/boot.js'));
  ok('A.noPush', !/SCENES\.push|NPCS\.push|ITEMS\.push|MAPS\.push|ABYSS_RELICS\.push/.test(d48 + w48 + u48));
  ok('A.noHotWrap', !/FX29\.rollDay|UI\.renderWorld|World\.addExp/.test(d48 + w48 + u48));
  ok('A.prefixedIds', /data-id="s:/.test(u48) && !/data-id="(?!s:)/.test(u48));
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok('A.noSpoilerWords', !/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到/.test(strip(d48)));
  /* 文案键必须逐 key 被引用，别再出现「写在 LINES 却读 TEXTS」 */
  const textSeg = d48.split('DATA.FX48_TEXTS = {')[1];
  const textKeys = textSeg ? (textSeg.split('};')[0].match(/^\s*([A-Za-z][A-Za-z0-9]*)\s*:/gm) || [])
    .map(x => x.trim().replace(/:$/, '')) : [];
  const use = w48 + u48;
  ok('A.textKeysUsed', textKeys.length >= 30 && textKeys.every(k => use.indexOf("'" + k + "'") >= 0),
     textKeys.filter(k => use.indexOf("'" + k + "'") < 0));

  const R = await win.webContents.executeJavaScript(`(function(){
    const C = {}, D = {}, E = [];
    const a = (n, v, x) => { C[n] = !!v; if (x !== undefined) D[n] = x; };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      const F = (typeof FX48 !== 'undefined') ? FX48 : null;
      const U = (typeof UI48 !== 'undefined') ? UI48 : null;
      const VER = '${VER}';
      const vernum = v => { const p = String(v).split('.').map(Number); return p[0]*100 + p[1]*10 + (p[2]||0); };

      /* ---------------- B 挂载 ---------------- */
      /* FX48_VERSION 是历史层常量，bump 会跳过含版本常量的行，
         所以断言只要求它合法且不超过当前版本，别把当前版本号写死 */
      a('B.version', typeof DATA !== 'undefined' &&
        /^[0-9]+\.[0-9]+\.[0-9]+$/.test(DATA.FX48_VERSION) &&
        vernum(VER) >= vernum(DATA.FX48_VERSION), [DATA.FX48_VERSION, VER]);
      a('B.modules', !!F && !!U && typeof UI !== 'undefined');
      a('B.sceneWrap', UI.renderScene._fx48Wrapped === true);
      a('B.barWrap', UI.renderSceneBar._fx48Wrapped === true);
      a('B.unlockWrap', World.sceneUnlocked._fx48Wrapped === true);
      a('B.townWrap', typeof UI.townHTML === 'function' && UI.townHTML._fx48Wrapped === true);
      a('B.mapWrap', typeof FX29.mapEntries === 'function' && FX29.mapEntries._fx48Wrapped === true);
      a('B.historyMarks', UI.renderScene._fx46Wrapped === true &&
        UI.renderScene._fx45Wrapped === true && UI.renderSceneBar._fx46Wrapped === true &&
        World.sceneUnlocked._fx46Wrapped === true);
      a('B.hotUntouched', !FX29.rollDay._fx48Wrapped && !UI.renderWorld._fx48Wrapped);
      const sels = ['.fx41-chip','.fx45-chip-guild','.fx45-chip-obs',
                    '.fx46-chip-festival','.fx48-chip-river','.fx48-chip-square'];
      const row = document.querySelector('.fx17-bar-row');
      a('B.chipsInRow', !!row && sels.every(s => !!row.querySelector(s)));
      if (row){
        const all = Array.prototype.slice.call(row.querySelectorAll('.scene-chip'));
        const idx = sels.map(s => { const e = row.querySelector(s); return e ? all.indexOf(e) : -1; });
        const at = row.querySelector('.scene-chip.atlas');
        const ai = at ? all.indexOf(at) : -1;
        a('B.order', idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i-1])) &&
          (ai < 0 || idx[5] < ai), [idx, ai]);
      }
      const maps = FX29.mapEntries();
      a('B.mapEntries', maps.some(x => x && x.scene === 'riverbank') &&
        maps.some(x => x && x.scene === 'square'));
      a('B.townCard', String(UI.townHTML()).indexOf('fx48-town') >= 0);

      /* ---------------- C 既有日历 ---------------- */
      const fk = Object.keys(DATA.FESTIVALS).map(Number);
      let evOk = 0, evBad = 0;
      fk.forEach(d => {
        const e = F.event(d), raw = DATA.festival(d);
        if (e && e.name === raw.name && e.effect === raw.effect &&
            e.emoji === raw.emoji && e.who && e.say && e.gift) evOk++; else evBad++;
      });
      a('C.events7', evOk === 7 && evBad === 0, [evOk, evBad]);
      let fp = 0;
      for (let d = 1; d <= 120; d++) if (fk.indexOf(F.festivalIndex(d)) < 0 && F.event(d)) fp++;
      a('C.noFalsePositive', fp === 0, fp);
      const sorted = k => k.slice().sort((x,y) => x-y).join(',');
      a('C.eventKeysMatch', sorted(Object.keys(DATA.FX48_EVENTS).map(Number)) === sorted(fk));
      let tagOk = 0;
      fk.forEach(d => { const q = F.riddle(d), e = F.event(d); if (q && e && q.tag === e.effect) tagOk++; });
      a('C.festTagged', tagOk === 7, tagOk);
      a('C.plainRiddle', !!F.riddle(7));
      const festLines = (DATA.REAL_FESTIVALS || []).map(x => x.line || '').join('');
      a('C.folksFromExisting', DATA.FX48_FOLKS.every(n => festLines.indexOf(n) >= 0),
        DATA.FX48_FOLKS.filter(n => festLines.indexOf(n) < 0));

      /* ---------------- D 分布 ---------------- */
      const wc = { high:0, mid:0, low:0 }, cn = { high:0, mid:0, low:0 };
      const hit = { high:[0,0,0,0,0,0], mid:[0,0,0,0,0,0], low:[0,0,0,0,0,0] };
      const coin = [0,0,0,0,0,0], pos = [0,0,0];
      let optOk = 0;
      for (let d = 1; d <= 6000; d++){
        const w = F.water(d); wc[w]++; cn[w]++;
        F.stoneBoard(d).forEach((c, i) => { if (c.good) hit[w][i]++; coin[i] += c.coin; });
        const q = F.riddle(d);
        if (q){
          pos[q.answer]++;
          if (q.options.length === 3 && q.options[q.answer] === q.who &&
              q.options[0] !== q.options[1] && q.options[1] !== q.options[2] &&
              q.options[0] !== q.options[2]) optOk++;
        }
      }
      a('D.waterUniform', ['high','mid','low'].every(k => wc[k]/6000 > 0.30 && wc[k]/6000 < 0.36), wc);
      const avg = (arr, from, n) => (arr[from]+arr[from+1]+arr[from+2])/(3*n);
      const hn = avg(hit.high,0,cn.high), hf = avg(hit.high,3,cn.high);
      const ln = avg(hit.low,0,cn.low),  lf = avg(hit.low,3,cn.low);
      a('D.waterReadable', hn-hf > 0.3 && lf-ln > 0.3, [hn,hf,ln,lf]);
      const ct = coin.reduce((x,y) => x+y, 0);
      const share = coin.map(x => +(x/ct).toFixed(4));
      a('D.noStoneBias', share.every(x => x > 0.14 && x < 0.19), share);
      a('D.answerUniform', pos.every(x => x/6000 > 0.30 && x/6000 < 0.36), pos);
      a('D.optionsConsistent', optOk === 6000, optOk);

      /* ---------------- E 经济与封顶 ---------------- */
      const cfg = DATA.FX48_CFG;
      const svCap = cfg.dailyCoinCap, svFind = cfg.findCoinMax, svAns = cfg.answerCoin;
      const start = state.coins;
      let capBad = 0, maxGain = 0, total = 0;
      for (let d = 3001; d <= 3800; d++){
        state.day = d; F.tickDay();
        const b = state.coins;
        for (const i of [0,1,2]) F.flip(i);
        if (F.event(d)){ const q = F.riddle(d); F.answer(q ? q.answer : 0); }
        else F.listen();
        const g = state.coins - b;
        if (g > 60) capBad++;
        if (g > maxGain) maxGain = g;
        total += g;
      }
      a('E.cap', capBad === 0, capBad);
      a('E.maxGain', maxGain <= 60 && maxGain >= 30, maxGain);
      a('E.totalGain', total > 0 && total < 800*60, total);
      a('E.coinsInt', Number.isInteger(state.coins));
      a('E.noSpend', state.coins >= start);
      /* 守卫证红：放大单次给钱，封顶在时必须仍是 60 */
      cfg.findCoinMax = 9999; cfg.answerCoin = 9999;
      state.day = 48; F.tickDay();
      for (const i of [0,1,2]) F.flip(i);
      const q48 = F.riddle(48); F.answer(q48 ? q48.answer : 0);
      a('E.guardStillCapped', F.ensure().coinsToday <= 60, F.ensure().coinsToday);
      /* 抬掉封顶，同一路径必须明显超 60 */
      cfg.dailyCoinCap = 1000000000;
      state.day = 88; F.tickDay();
      const b3 = state.coins;
      for (const i of [0,1,2]) F.flip(i);
      const q88 = F.riddle(88); F.answer(q88 ? q88.answer : 0);
      const unclamped = state.coins - b3;
      cfg.dailyCoinCap = svCap; cfg.findCoinMax = svFind; cfg.answerCoin = svAns;
      a('E.guardGoesRed', unclamped > 60, unclamped);
      state.day = 128; F.tickDay();
      const b4 = state.coins;
      for (const i of [0,1,2]) F.flip(i);
      a('E.guardBackGreen', state.coins - b4 <= 60, state.coins - b4);

      /* ---------------- F 可见性与交互 ---------------- */
      state.day = 200; F.tickDay(); state.coins = 5000;
      UI.actions.fx48GoRiver();
      UI.renderWorld(true);
      const body = document.getElementById('sceneBody');
      const bh = body ? body.innerHTML : '';
      a('F.riverVisible', bh.indexOf('fx48-wrap') >= 0 && bh.indexOf('fx48-stones') >= 0);
      const flip0 = UI.actions.fx48Flip('s:0');
      const s1 = F.state();
      a('F.flipWorks', flip0 === true && s1.flipped.indexOf(0) >= 0, s1.flipped);
      a('F.journalGrew', s1.journal.length > 0, s1.journal.length);
      state.day = 8; F.tickDay();
      UI.actions.fx48GoSquare();
      UI.renderWorld(true);
      const sh = document.getElementById('sceneBody').innerHTML;
      a('F.squareVisible', sh.indexOf('fx48-square') >= 0 && sh.indexOf('fx48-riddle') >= 0);
      a('F.optionButtons', sh.indexOf('fx48Answer') >= 0);
      const st8 = F.state();
      a('F.stateNoAnswer', !!st8.riddle && !('answer' in st8.riddle) && !('who' in st8.riddle),
        Object.keys(st8.riddle || {}));
      const ans = UI.actions.fx48Answer('s:0');
      a('F.answerWorks', ans === true && !!F.state().last);
      state.day = 7; F.tickDay();
      UI.actions.fx48GoSquare(); UI.renderWorld(true);
      const qh = document.getElementById('sceneBody').innerHTML;
      a('F.quietVisible', qh.indexOf('fx48Listen') >= 0);
      a('F.quietNoRiddle', qh.indexOf('fx48-riddle') < 0);
      a('F.listenWorks', UI.actions.fx48Listen() === true);
      const acts = ['fx48GoRiver','fx48GoSquare','fx48Flip','fx48Answer','fx48Listen'];
      a('F.actionsRegistered', acts.every(k => typeof UI.actions[k] === 'function' && UI.actions[k]._fx48 === true));
      a('F.chipsVisible', !!document.querySelector('.fx17-bar-row .fx48-chip-river') &&
        !!document.querySelector('.fx17-bar-row .fx48-chip-square'));

      /* ---------------- G 兼容基线 ---------------- */
      state.day = 350; F.tickDay(); state.coins = 20000;
      a('G.nightMarketStill', !!FX46.raceCard(7,0) && FX46.clawPlay(0).ok === true);
      a('G.scenes25', DATA.SCENES.length === 25);
      a('G.npcs20', DATA.NPCS.length === 20);
      a('G.itemList383', typeof ITEM_LIST !== 'undefined' && ITEM_LIST.length === 383);
      a('G.collect294', DATA.collectTotal === 294);
      a('G.stateOk', !!(state && state.world && state.world.fx48));
      a('G.oldMarks', Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0).length >= 3,
        Object.keys(UI.renderScene).filter(k => k.indexOf('_fx') === 0));
      a('G.dirtySafe', (function(){
        const f = F.ensure(); f.coinsToday = 'bad'; f.flipped = null; f.seen = 7;
        try { const s = F.state(); return Number.isInteger(s.coinsToday) && Array.isArray(f.flipped); }
        catch(e){ return false; }
      })());

      /* ---------------- H 文案与只读 ---------------- */
      const tks = Object.keys(DATA.FX48_TEXTS);
      a('H.textFilled', tks.length >= 30 && tks.every(k => typeof DATA.FX48_TEXTS[k] === 'string' && DATA.FX48_TEXTS[k].length > 0));
      a('H.realFestReadOnly', (function(){
        const before = JSON.stringify(DATA.REAL_FESTIVALS);
        F.state();
        return JSON.stringify(DATA.REAL_FESTIVALS) === before;
      })());
      a('H.seenTarget', F.state().seenTarget === cfg.seenTarget);
      a('H.noThrow', E.length === 0, E);
    } catch(e){ E.push(String(e && e.stack || e).slice(0, 600)); }
    return { C:C, D:D, E:E };
  })()`, true);

  Object.keys(R.C).forEach(k => ok(k, R.C[k], R.D[k]));
  R.E.forEach(e => ok('THREW', false, e));

  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length +
    ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  if (errors.length) errors.slice(0, 5).forEach(e => console.log('  ! ' + e));
  await win.destroy();
  app.exit(fail.length ? 1 : 0);
});
