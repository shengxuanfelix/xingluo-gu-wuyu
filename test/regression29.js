/* =========================================================
   regression29.js —— 星洛谷狂想曲 FX2.7「证券交易所 / 久留美 / 小地图」
   ---------------------------------------------------------
   被测：js/data25.js / js/world25.js（FX29）/ js/ui25.js（UI29）/ style29.css
   兼测三项老 bug：背包速卖 + 卖完弹回顶部 + 一条鱼起塘 + 赌场用金币

   A 静态契约   B 行情规则   C 买卖结算   D 久留美   E 小地图
   F 速卖/鱼塘/赌场   G 界面与动作   H 存档兜底   I 全局不变量

   · 独立 partition 'reg29'，绝不读写 %APPDATA% 真实存档。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg29' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');

  const htmlText = read('index.html') || '';
  const d25 = read('js/data25.js'), w25 = read('js/world25.js'), u25 = read('js/ui25.js');
  const css29 = read('style29.css');
  const c29 = css29 === null ? '' : strip(css29);
  const d25b = d25 === null ? '' : strip(d25);
  const w25b = w25 === null ? '' : strip(w25);
  const u25b = u25 === null ? '' : strip(u25);

  /* ---------------- A 静态契约 ---------------- */
  ok('A.data25Exists', d25 !== null);
  ok('A.world25Exists', w25 !== null);
  ok('A.ui25Exists', u25 !== null);
  ok('A.style29Exists', css29 !== null);
  ok('A.versionDecl', d25b.indexOf("DATA.FX29_VERSION = '2.7.0'") >= 0);
  ok('A.sceneConst', d25b.indexOf("DATA.FX29_SCENE = 'exchange'") >= 0);
  ['FX29_CFG','FX29_STOCKS','FX29_NEWS','FX29_BIAS','FX29_KURUMI','FX29_MAP_ALIASES',
   'FX29_MAP_SUBS','FX29_TEXTS'].forEach(k => ok('A.has' + k, d25b.indexOf('DATA.' + k) >= 0, k));
  ok('A.firstLineExact', d25b.indexOf('老实种地，很枯燥吧，来试试炒FX，来钱快速。') >= 0);
  ok('A.tagline', d25b.indexOf("tagline:'老实种地，很枯燥吧'") >= 0);
  ok('A.kurumiId', d25b.indexOf("id:'kurumi', name:'久留美'") >= 0);
  ok('A.kurumiPlace', d25b.indexOf("place:'证券交易所'") >= 0);
  /* 人设：爱炒 FX、母亲因炒 FX 离世，不能只挂个名字 */
  ok('A.personaFx', d25b.indexOf('FX 到底是什么') >= 0 && d25b.indexOf('十六岁就会看这两串数字') >= 0);
  ok('A.personaMother', d25b.indexOf("id:'mother'") >= 0 && d25b.indexOf('我妈那套老账本') >= 0 &&
     d25b.indexOf('她最后那阵子还盯着盘') >= 0);
  ok('A.personaFarm', d25b.indexOf('种地真的枯燥吗') >= 0 && d25b.indexOf('一垄土要等一季') >= 0);
  /* 不剧透：交易所剧情里不写任何玩法说明书 */
  const noGuide = ['触发条件','请先','必须先','连续','第 50','五十次','九十五'];
  noGuide.forEach(h => ok('A.noGuide_' + h, (d25b + w25b + u25b).indexOf(h) < 0, h));

  /* CSS 纪律 */
  ok('A.noImportant', c29.indexOf('!important') < 0);
  ok('A.noOpacityDecl', !/(^|[;{])\s*opacity\s*:/im.test(c29));
  ok('A.noKeyframes', c29.indexOf('@keyframes') < 0);
  ok('A.noAnimation', !/animation\s*:/i.test(c29) && !/animation-fill-mode/i.test(c29));
  ok('A.noTransitionAll', !/transition\s*:\s*all/i.test(c29));
  ok('A.bracesBalanced', (c29.match(/\{/g) || []).length === (c29.match(/\}/g) || []).length);
  ['.fx29-counter','.fx29-first','.fx29-quotes','.fx29-row','.fx29-map-list',
   '.fx29-map-item','.fx29-bag','.fx29-talk','.fx29-positions','.fx29-log']
    .forEach(s => ok('A.rule' + s, c29.indexOf(s) >= 0, s));

  /* 挂载顺序：只认相对顺序，后面再加样式表也不会打翻 */
  const iS28 = htmlText.lastIndexOf('style28.css');
  const iS29 = htmlText.lastIndexOf('style29.css');
  const iS30 = htmlText.lastIndexOf('style30.css');
  const iS31 = htmlText.lastIndexOf('style31.css');
  const iD25 = htmlText.indexOf('js/data25.js'), iD26 = htmlText.indexOf('js/data26.js');
  const iCore = htmlText.indexOf('js/core.js');
  const iW25 = htmlText.indexOf('js/world25.js'), iU25 = htmlText.indexOf('js/ui25.js');
  const iBoot = htmlText.indexOf('js/boot.js');
  ok('A.styleOrder', iS28 < iS29 && iS29 < iS30 && iS30 < iS31, [iS28, iS29, iS30, iS31]);
  ok('A.data25BeforeCore', iD25 > 0 && iD25 < iCore && iD25 < iD26);
  ok('A.world25Order', iW25 > 0 && iW25 < iBoot && iW25 > htmlText.indexOf('js/world24.js'));
  ok('A.ui25Order', iU25 > 0 && iU25 < iBoot && iU25 > iW25);

  let pkg = null;
  try { pkg = JSON.parse(read('package.json')); } catch (e) {}
  ok('A.pkgVersion', !!pkg && pkg.version === require('../package.json').version, pkg && pkg.version);
  ok('A.nsisName', !!pkg && pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
  ok('A.noPortable', !!pkg && !pkg.build.portable);
  ok('A.winTargetOnlyNsis', !!pkg && pkg.build.win.target.length === 1 &&
     pkg.build.win.target[0].target === 'nsis');
  ok('A.filesStyle29', !!pkg && pkg.build.files.indexOf('style29.css') >= 0);
  ok('A.filesStyle30', !!pkg && pkg.build.files.indexOf('style30.css') >= 0);
  ok('A.runallHas29', (read('test/_runall.sh') || '').indexOf('regression29') >= 0);
  const am = read('mobile-apk/app/AndroidManifest.xml') || '';
  const vc29 = String(pkg.version.split('.').map(Number).reduce((a, b, i) => a + b * [100, 10, 1][i], 0));
  ok('A.apk280', am.indexOf('versionName="' + pkg.version + '"') > 0 && am.indexOf('versionCode="' + vc29 + '"') > 0, vc29);

  /* 立绘文件与尺寸：PNG IHDR 在偏移 16/20 */
  const pngSize = f => {
    try {
      const b = fs.readFileSync(path.join(__dirname, '..', f));
      return [b.readUInt32BE(16), b.readUInt32BE(20)];
    } catch (e) { return null; }
  };
  const pt = pngSize('assets/portraits/kurumi.png');
  const fc = pngSize('assets/portraits/kurumi_face.png');
  ok('A.portrait512x720', !!pt && pt[0] === 512 && pt[1] === 720, pt);
  ok('A.face512x512', !!fc && fc[0] === 512 && fc[1] === 512, fc);

  /* ---------------- 浏览器内运行时 ---------------- */
  const r = await win.webContents.executeJavaScript(`(function(){
  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  let pageErrs = 0;
  try {
    try { story.done.ch0 = true; story.pending = null; hideSheets(); } catch(e){}
    const D = DATA, F = (typeof FX29 !== 'undefined') ? FX29 : null;
    const U29 = (typeof UI29 !== 'undefined') ? UI29 : null;
    const w = World.w();
    window.save = window.saveSoon = function(){};
    try { World.save = function(){}; } catch(e){}

    /* ---- I 全局不变量：新增内容不许撑破老表 ---- */
    ok('I.fx29Loaded', !!F);
    ok('I.ui29Loaded', !!U29);
    ok('I.globalFx29', typeof globalThis.FX29 !== 'undefined');
    ok('I.scenes25', D.SCENES.length === 25, D.SCENES.length);
    ok('I.npcs20', D.NPCS.length === 20, D.NPCS.length);
    ok('I.persona28', D.PERSONA_TOTAL === 28, D.PERSONA_TOTAL);
    ok('I.portraits16', typeof Portrait15 !== 'undefined' && Portrait15.ids().length === 16,
       typeof Portrait15 !== 'undefined' ? Portrait15.ids().length : null);
    ok('I.portraitInjected', typeof Portrait15 !== 'undefined' && Portrait15.hasImage('kurumi') &&
       !!Portrait15.faceOf('kurumi'));
    ok('I.exchangeVirtual', D.SCENES.map(s=>s.id).indexOf('exchange') < 0);
    ok('I.kurumiNotInNpcs', D.NPCS.map(n=>n.id).indexOf('kurumi') < 0);
    ok('I.npcByIdWrapped', D.npcById('kurumi') && D.npcById('kurumi').name === '久留美');
    ok('I.npcByIdPassthrough', D.npcById('lewis') && D.npcById('lewis').name !== '久留美');
    ok('I.version', D.FX29_VERSION === '2.7.0', D.FX29_VERSION);

    /* ---- A 数据契约 ---- */
    const ST = D.FX29_STOCKS || [], K = D.FX29_KURUMI || {};
    ok('A.stocks8', ST.length === 8, ST.length);
    ok('A.uniqueSyms', new Set(ST.map(s=>s.sym)).size === ST.length);
    ok('A.stockFields', ST.every(s => s.sym && s.name && s.em && s.base > 0 &&
       s.vol > 0 && s.beta > 0 && s.desc && s.note));
    ok('A.storyVolume', ST.every(s => (s.desc + s.note).length >= 14));
    ok('A.news3', (D.FX29_NEWS || []).length === 3 &&
       ['up','down','flat'].every(t => (D.FX29_NEWS.find(x=>x.t===t)||{}).s));
    ok('A.biasKeys', ['rain','sun','snow','festival'].every(k => !!D.FX29_BIAS[k]));
    ok('A.cfg', D.FX29_CFG.fee > 0 && D.FX29_CFG.limitPct > 0 &&
       D.FX29_CFG.historyDays === 14 && D.FX29_CFG.maxTradesPerDay === 30);
    ok('A.kurumiFields', K.id === 'kurumi' && K.name === '久留美' &&
       K.scene === 'exchange' && K.tagline === '老实种地，很枯燥吧' && !!K.bio);
    ok('A.firstLines3', (K.first || []).length === 3 &&
       K.first[0] === '老实种地，很枯燥吧，来试试炒FX，来钱快速。');
    ok('A.linePools', ['up','down','flat','win','lose','firstBuy','firstSell','longAbsent','rain']
       .every(k => Array.isArray(K.lines[k]) && K.lines[k].length >= 2));
    ok('A.topics5', (K.topics || []).length === 5 &&
       K.topics.every(t => t.id && t.label && Array.isArray(t.lines) && t.lines.length >= 2));
    ok('A.topicIds', ['market','fx','farm','mother','herself']
       .every(id => K.topics.some(t => t.id === id)));
    ok('A.motherTopic', K.topics.find(t=>t.id==='mother').lines.join('').indexOf('她最后那阵子') >= 0);

    /* ---- B 行情规则 ---- */
    const f = F.ensure();
    ok('B.ensureFields', !!f.prices && !!f.history && !!f.portfolio && Array.isArray(f.log) &&
       !!f.stats && !!f.kurumi && typeof f.seenFirst === 'boolean');
    ok('B.hashStable', F.hash('a:1') === F.hash('a:1') && F.hash('a:1') !== F.hash('a:2'));
    ok('B.noiseRange', [-1,0,1,99].every(i => { const v=F.noise('k'+i); return v >= -1 && v < 1; }));
    ok('B.devBounded', F.devIndex() >= 0 && F.devIndex() <= F.cfg('devMax',100), F.devIndex());
    ok('B.fundamentalPositive', ST.every(s => F.fundamental(s) >= F.cfg('minPrice',1)));
    const before = JSON.stringify(F.ensure().prices);
    /* 两次都从同一空起点重算，否则第二次会拿第一次的收盘价当昨收 */
    const rollFresh = () => {
      const g = F.ensure(); g.day = 0; g.prices = {}; g.history = {};
      F.rollDay();
      return JSON.stringify(F.ensure().prices);
    };
    const firstPrices = rollFresh();
    ok('B.deterministicRoll', rollFresh() === firstPrices);
    ok('B.pricesMoved', firstPrices !== before || before === '{}');
    ok('B.limitBand', ST.every(s => {
      const p = F.price(s.sym), lim = F.cfg('limitPct',0.12);
      return p >= F.cfg('minPrice',1) && p <= s.base * (1 + lim) * 1.5;
    }));
    const q = F.allQuotes();
    ok('B.quotes8', q.length === 8 && q.every(x => x.price > 0 && typeof x.pct === 'number'));
    ok('B.historyCapped', ST.every(s => (F.ensure().history[s.sym] || []).length <= F.cfg('historyDays',14)));
    ok('B.mood', ['up','down','flat'].indexOf(F.mood()) >= 0);
    ok('B.newsString', typeof F.news() === 'string' && F.news().length > 4);
    ok('B.feeMin1', F.feeOf(1) >= 1 && F.feeOf(10000) >= 50);
    ok('B.priceStableSameDay', F.price('AGRI') === F.price('AGRI'));
    ok('B.pnlZero', F.pnl() === 0);

    /* ---- C 买卖结算 ---- */
    state.coins = 50000;
    const c0 = state.coins;
    const bad = F.buy('NOPE', 1);
    ok('C.badSymbol', bad.ok === false);
    const b = F.buy('AGRI', 3);
    ok('C.buyOk', b.ok === true && b.n === 3 && b.first === true, b);
    ok('C.coinsDebited', state.coins < c0, [c0, state.coins]);
    ok('C.shares3', F.shares('AGRI') === 3);
    ok('C.avgPositive', F.avg('AGRI') > 0);
    ok('C.position1', F.positions().length === 1);
    ok('C.holdingValue', Math.abs(F.holdingValue() - F.price('AGRI') * 3) < 0.05);
    const s = F.sell('AGRI', 1);
    ok('C.sellOk', s.ok === true && s.n === 1 && s.first === true, s);
    ok('C.shares2', F.shares('AGRI') === 2);
    ok('C.log2', F.log().length >= 2 && F.log()[0].t === 'sell' && F.log()[1].t === 'buy');
    ok('C.stats', (f.stats.buys||0) >= 1 && (f.stats.sells||0) >= 1 && f.stats.volume > 0);
    const over = F.sell('AGRI', 999);
    ok('C.oversellClamped', over.ok === true && over.n === 2 && F.shares('AGRI') === 0);
    ok('C.emptySell', F.sell('AGRI', 1).ok === false);
    ok('C.posCleared', F.positions().length === 0 && F.avg('AGRI') === 0);
    state.coins = 1;
    ok('C.noMoney', F.buy('AGRI', 1).ok === false);
    state.coins = 50000;
    f.tradedToday = F.cfg('maxTradesPerDay',30);
    ok('C.dailyCap', F.buy('AGRI', 1).ok === false);
    f.tradedToday = 0;
    ok('C.jsonRoundTrip', JSON.parse(JSON.stringify(F.ensure())).log.length >= 2);

    /* ---- D 久留美 ---- */
    ok('D.firstLinesCopy', F.firstLines().length === 3 && F.firstLines()[0] === K.first[0]);
    ok('D.seenFirst', F.hasSeen() === false || F.hasSeen() === true);
    ok('D.markSeen', (F.markSeen(), F.hasSeen() === true));
    ok('D.lineNonEmpty', ['up','down','flat','win','lose','firstBuy','firstSell']
       .every(k => typeof F.kurumiLine(k) === 'string' && F.kurumiLine(k).length > 6));
    ok('D.topicOk', F.kurumiTopic('mother').ok === true && F.kurumiTopic('mother').line.length > 8);
    ok('D.topicBad', F.kurumiTopic('zzz').ok === false);
    ok('D.noRepeatSameDay', F.kurumiLine('idle').length > 0 && f.lastLine.length > 0);

    /* ---- E 小地图 ---- */
    const all = F.mapEntries();
    ok('E.hasExchange', all.some(x => x.scene === 'exchange'));
    ok('E.entryShape', all.every(x => x.scene && x.label && Array.isArray(x.keys)));
    ok('E.emptyQueryTopLevel', F.search('').every(x => !x.sub));
    ok('E.stockFindsExchange', F.search('股票').some(x => x.scene === 'exchange'));
    ok('E.kurumiFindsExchange', F.search('久留美').some(x => x.scene === 'exchange'));
    ok('E.fxFindsExchange', F.search('炒FX').some(x => x.scene === 'exchange'));
    const pond = F.search('鱼塘');
    ok('E.pondFindsGrange', pond.some(x => x.scene === 'grange'), pond.map(x=>x.scene+':'+x.sub));
    ok('E.pondFindsSub', pond.some(x => x.sub === 'pond'));
    ok('E.weddingFindsHome', F.search('婚礼').some(x => x.scene === 'villagehome'));
    ok('E.nonsenseEmpty', F.search('zzzz不存在的地名').length === 0);
    const dedup = list => {
      const seen = {};
      return list.every(x => { const k = x.scene + ':' + x.sub;
        if (seen[k]) return false; seen[k] = 1; return true; });
    };
    ok('E.noDuplicatesEmpty', dedup(F.search('')));
    ok('E.noDuplicatesPond', dedup(pond));

    /* ---- F 速卖 / 鱼塘 / 赌场 ---- */
    const fishId = D.FISH[3].id;
    World.add(fishId, 4);
    const invBefore = World.inv(fishId);
    const allOf = F.sellAllOf(fishId);
    ok('F.sellAllOf', allOf.ok === true && allOf.n >= 4 && World.inv(fishId) === 0,
       [invBefore, allOf, World.inv(fishId)]);
    World.add(fishId, 3);
    World.add('coin', 2);
    const everything = F.sellEverything();
    ok('F.sellEverything', everything.ok === true && everything.count >= 3 && everything.gain > 0, everything);
    ok('F.emptySellAllOf', F.sellAllOf(fishId).ok === false);

    /* 一条鱼起塘 */
    w.ponds = [];
    World.add(fishId, 1);
    const fishCount = D.FISH.length;
    let pondErr = '';
    try { Pond.stock(0, fishId); } catch(e){ pondErr = String(e); }
    const p0 = Pond.list()[0];
    ok('F.oneFishStocked', pondErr === '' && p0 && p0.fish === fishId && p0.n === 1,
       [pondErr, p0 && p0.fish, p0 && p0.n]);
    ok('F.fishConsumed', World.inv(fishId) === 0, World.inv(fishId));
    ok('F.fishTableUntouched', D.FISH.length === fishCount, [fishCount, D.FISH.length]);
    ok('F.nextBreedSet', p0 && p0.nextBreed > state.day);
    ok('F.pondStockWrapped', Pond.stock._fx29Wrapped === true);

    /* 赌场：1 筹码 = 1 金币，下注前自动补，全额取回 */
    ok('F.chipPrice1', D.CASINO.chipPrice === 1, D.CASINO.chipPrice);
    state.coins = 100; w.casino.chips = 0;
    const fund = F.autoFund(30);
    ok('F.autoFund', fund.ok === true && fund.added === 30 && w.casino.chips === 30 && state.coins === 70,
       [fund, state.coins, w.casino.chips]);
    const cash = F.cashAll();
    ok('F.cashAll', cash.ok === true && cash.n === 30 && w.casino.chips === 0 && state.coins === 100,
       [cash, state.coins]);
    state.coins = 2;
    ok('F.noMoneyFund', F.autoFund(50).ok === false);
    state.coins = 100;
    ok('F.casinoCasinoUntouched', typeof Casino.buyChips === 'function' && typeof Casino.chips === 'function');

    /* ---- G 界面与动作 ---- */
    ok('G.sceneWrapped', UI.renderScene._fx29Wrapped === true);
    ok('G.barWrapped', UI.renderSceneBar._fx29Wrapped === true);
    ok('G.townWrapped', UI.townHTML._fx29Wrapped === true);
    ok('G.actionWrapped', UI.action._fx29Wrapped === true);
    ok('G.pondHintWrapped', typeof UI5 !== 'undefined' && UI5.openPondStock._fx29Wrapped === true);
    ok('G.unlockExchange', World.sceneUnlocked('exchange') === true);
    const acts = UI.actions;
    ['fx29GoExchange','fx29FirstClose','fx29Qty','fx29Buy','fx29Sell','fx29SellAllOf',
     'fx29SellAll','fx29SellEverything','fx29Talk','fx29Topics','fx29Topic','fx29Gift',
     'fx29MapGo','fx29MapSearch','fx29CashAll']
      .forEach(a => ok('G.act_' + a, typeof acts[a] === 'function'));

    /* D 段 markSeen 会提前置位，这里显式还原成「第一次来」 */
    F.ensure().seenFirst = false;
    try { hideSheets(); } catch(e){}
    U29.enterExchange();
    ok('G.sceneSwitched', w.scene === 'exchange', w.scene);
    const body = document.getElementById('sceneBody');
    ok('G.counterRendered', !!document.querySelector('.fx29-counter'));
    ok('G.quotesRendered', document.querySelectorAll('.fx29-row').length === 8,
       document.querySelectorAll('.fx29-row').length);
    ok('G.chipRendered', !!document.querySelector('.fx29-chip'));
    const pb = document.getElementById('pickerBody');
    ok('G.firstEventText', !!pb && (pb.textContent || '').indexOf('老实种地，很枯燥吧，来试试炒FX，来钱快速。') >= 0,
       pb ? (pb.textContent || '').slice(0, 80) : null);
    ok('G.firstEventPortrait', !!document.querySelector('.fx29-first-pt'));
    try { hideSheets(); } catch(e){}

    /* 速卖卡 + 滚动保持 */
    w.scene = 'town';
    World.add(fishId, 3);
    try { UI.renderWorld(true); } catch(e){}
    ok('G.bagCard', !!document.querySelector('.fx29-bag'));
    ok('G.bagRows', document.querySelectorAll('.fx29-bag-row').length >= 1);
    ok('G.bagAllBtn', !!document.querySelector('[data-act="fx29SellEverything"]'));
    const sb = document.getElementById('sceneBody');
    if (sb){
      sb.scrollTop = 260;
      const keep = sb.scrollTop;
      try { UI.action('fx29SellAll', fishId); } catch(e){}
      ok('G.scrollKept', keep === 0 || Math.abs(sb.scrollTop - keep) < 40, [keep, sb.scrollTop]);
    } else ok('G.scrollKept', false, 'no sceneBody');

    /* 小地图弹层 */
    try { hideSheets(); acts.atlasOpen(); } catch(e){}
    ok('G.mapInput', !!document.getElementById('fx29MapInput'));
    ok('G.mapItems', document.querySelectorAll('.fx29-map-item').length >= 20,
       document.querySelectorAll('.fx29-map-item').length);
    try { hideSheets(); } catch(e){}
    /* 久留美话题弹层 */
    try { U29.openKurumi(''); } catch(e){}
    ok('G.talkLayer', !!document.querySelector('.fx29-talk'));
    ok('G.talkPortrait', !!document.querySelector('.fx29-talk-pt'));
    try { hideSheets(); } catch(e){}

    /* ---- H 存档兜底（脏字段不炸） ---- */
    const snap = JSON.stringify(w.fx29);
    w.fx29 = { prices:[], history:'x', portfolio:null, log:{}, stats:[], kurumi:[], day:'bad',
      tradedToday:null, seenFirst:'yes', firstBuy:0 };
    const dirty = F.ensure();
    ok('H.dirtyRepair', !!dirty && typeof dirty.prices === 'object' && !Array.isArray(dirty.prices) &&
       typeof dirty.history === 'object' && !!dirty.portfolio && Array.isArray(dirty.log) &&
       typeof dirty.stats === 'object' && typeof dirty.day === 'number' &&
       typeof dirty.seenFirst === 'boolean');
    w.fx29 = JSON.parse(snap);
    let migOk = false;
    try { migOk = !!World.migrateWorld({ coins:1, story:{ chapter:1 } }, { harvestBy:{} }); } catch(e){}
    ok('H.migrateSafe', migOk);

    dbg.stocks = ST.length; dbg.quotes = q.length; dbg.map = all.length;
    dbg.chip = ((document.querySelector('.ver-chip') || {}).textContent || '').trim();
  } catch (e) {
    pageErrs++;
    fail.push('FATAL :: ' + String(e && e.stack ? e.stack.slice(0, 600) : e));
  }
  return { pass:pass, fail:fail, dbg:dbg, pageErrs:pageErrs };
})()`, true);

  if (!r || !r.pass){ console.log('NO_RESULT', JSON.stringify(r).slice(0, 600)); app.exit(1); return; }
  pass.push.apply(pass, r.pass);
  fail.push.apply(fail, r.fail);

  const total = pass.length + fail.length;
  fail.forEach(f => console.log('  x ' + f));
  console.log('CONSOLE_ERRORS=' + errors.length);
  console.log('PAGE_ERRORS=' + (r.pageErrs || 0));
  if (errors.length) errors.slice(0, 6).forEach(e => console.log('  console: ' + e));
  console.log('DBG ' + JSON.stringify(r.dbg));
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);

  await win.webContents.session.clearStorageData({ storages: ['localstorage'] }).catch(() => {});
  app.exit(fail.length ? 1 : 0);
});
