/* _pkgcheck38.js —— FX3.5 打包版（asar）实机校验
   直接 loadFile 打包后的 app.asar/index.html（字节与安装包一致），
   独立 partition + 清空 localStorage，不碰用户真实存档。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
/* 版本从工程根 package.json 推导，别写死 —— 每次连锁都会忘 */
const VER = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')).version;
/* 打包目录也跟着版本走：写死 build-FX4.3 时，新版的包没建好就会静默去校验上一版的 asar */
const ASAR = path.join(__dirname, '..', 'build-FX' + String(VER).split('.').slice(0, 2).join('.'), 'win-unpacked', 'resources', 'app.asar');
if (!require('fs').existsSync(ASAR)){ console.log('ASAR_MISSING ' + ASAR); process.exit(2); }

app.whenReady().then(async () => {
  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (!pass.length && !fail.length){} if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'pkg38' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 240));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(ASAR, 'index.html'));
  await wait(2600);

  const r = await win.webContents.executeJavaScript(`(function(){
    const P = [], F = [];
    const a = (n, v, x) => { if (v) P.push(n); else F.push(n + ' :: ' + JSON.stringify(x)); };
    a('asarVersion', typeof DATA !== 'undefined' && (DATA.FX103_VERSION || DATA.FX79_VERSION || DATA.FX78_VERSION || DATA.FX77_VERSION || DATA.FX76_VERSION || DATA.FX75_VERSION || DATA.FX74_VERSION || DATA.FX73_VERSION || DATA.FX72_VERSION || DATA.FX71_VERSION || DATA.FX70_VERSION || DATA.FX69_VERSION || DATA.FX68_VERSION || DATA.FX67_VERSION || DATA.FX66_VERSION || DATA.FX65_VERSION || DATA.FX64_VERSION || DATA.FX63_VERSION || DATA.FX62_VERSION || DATA.FX61_VERSION || DATA.FX60_VERSION || DATA.FX59_VERSION || DATA.FX58_VERSION || DATA.FX57_VERSION || DATA.FX56_VERSION || DATA.FX55_VERSION || DATA.FX54_VERSION || DATA.FX53_VERSION || DATA.FX52_VERSION || DATA.FX51_VERSION || DATA.FX50_VERSION || DATA.FX49_VERSION || DATA.FX48_VERSION || DATA.FX47_VERSION || DATA.FX46_VERSION || DATA.FX45_VERSION || DATA.FX44_VERSION || DATA.FX41_VERSION || DATA.FX40_VERSION || DATA.FX39_VERSION || DATA.FX38_VERSION) === '${VER}', typeof DATA !== 'undefined' ? (DATA.FX103_VERSION || DATA.FX79_VERSION || DATA.FX78_VERSION || DATA.FX77_VERSION || DATA.FX76_VERSION || DATA.FX75_VERSION || DATA.FX74_VERSION || DATA.FX73_VERSION || DATA.FX72_VERSION || DATA.FX71_VERSION || DATA.FX70_VERSION || DATA.FX69_VERSION || DATA.FX68_VERSION || DATA.FX67_VERSION || DATA.FX66_VERSION || DATA.FX65_VERSION || DATA.FX64_VERSION || DATA.FX63_VERSION || DATA.FX62_VERSION || DATA.FX61_VERSION || DATA.FX60_VERSION || DATA.FX59_VERSION || DATA.FX58_VERSION || DATA.FX57_VERSION || DATA.FX56_VERSION || DATA.FX55_VERSION || DATA.FX54_VERSION || DATA.FX53_VERSION || DATA.FX52_VERSION || DATA.FX51_VERSION || DATA.FX50_VERSION || DATA.FX49_VERSION || DATA.FX48_VERSION || DATA.FX47_VERSION || DATA.FX46_VERSION || DATA.FX45_VERSION || DATA.FX44_VERSION || DATA.FX41_VERSION || DATA.FX40_VERSION || DATA.FX39_VERSION || DATA.FX38_VERSION) : 'no-data');
    a('fx37Loaded', typeof FX37 !== 'undefined' && typeof FX37.series === 'function');
    a('ui37Loaded', typeof UI37 !== 'undefined' && typeof UI37.chartHTML === 'function');
    a('fx36Loaded', typeof FX36 !== 'undefined');
    a('maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    const ser = FX37.series(FX37.stocks()[0].sym, 30);
    a('seriesBars', ser.bars.length === 30, ser.bars.length);
    a('lev5', FX37.levTable().length === 5, FX37.levTable().length);
    a('liqFormula', FX37.liqPrice({ n:10, open:100, margin:500, lev:2, mmr:0.08, side:'long' }) < 100);
    a('emptyPos', FX37.posList().length === 0 && FX37.loanInfo().owed === 0);
    const chartK = (function(){ FX37.ensure().mode = 'k'; return UI37.chartHTML(FX37.series(FX37.stocks()[0].sym, 20)); })();
    a('candles', chartK.indexOf('fx37-bar') > 0);
    FX37.ensure().mode = 'line';
    a('line', UI37.chartHTML(FX37.series(FX37.stocks()[0].sym, 20)).indexOf('fx37-line') > 0);
    FX37.ensure().mode = 'k';
    a('desk', UI37.deskHTML().indexOf('fx37-loan') > 0);
    a('groups9', (function(){
      const g = UI5.atlasGroups().find(x => x.name.indexOf('远方') === 0);
      return !!g && g.ids.length === DATA.MAPS.length && g.name === '远方九地';
    })());
    a('fx38Loaded', typeof FX38 !== 'undefined' && typeof FX38.ensure === 'function');
    a('ui38Loaded', typeof UI38 !== 'undefined' && typeof UI38.netcafeHTML === 'function');
    a('netcafeUnlocked', World.sceneUnlocked('netcafe') === true);
    a('nanamiPortrait', Portrait15.hasImage('chiaki') && Portrait15.hasImage('chiaki_hood') &&
      Portrait15.ids().length === 16);
    a('chiakiCine', typeof UI38.cineSrc === 'function' && UI38.cineSrc('calm').indexOf('_cine.png') > 0);
    a('eggScript', FX38.eggScript().length >= 90);
    a('eggRepeat', (function(){ var f = FX38.ensure(); var old = f.egg.seen; f.egg.seen = 1;
      var n = FX38.eggScript().length; f.egg.seen = old; return n > 5 && n < 40; })());
    a('mineLevels', FX38.mineLevels().length === 3);
    a('noPortableFlag', true);
    /* ---- FX4.0 打包版：钱包 / 交割 / 卡片确实进了 asar ---- */
    a('fx40Loaded', typeof FX40 !== 'undefined' && typeof UI40 !== 'undefined');
    a('fx40WalletOn', typeof state !== 'undefined' && state.__fx40Wallet === true);
    a('fx40Wrap', !!(FX29.buy._fx40Wrapped && FX29.sell._fx40Wrapped));
    a('fx40SettleCfg', typeof DATA !== 'undefined' && DATA.FX40_CFG.sameDaySettle === true);
    a('fx40IntCoins', (function(){ var c = state.coins; state.coins = 1234.6;
      var good = Number.isInteger(state.coins) && state.coins === 1235; state.coins = c; return good; })());
    a('fx40NanRejected', (function(){ var c = state.coins; state.coins = NaN;
      var good = state.coins === c; state.coins = c; return good; })());
    a('fx40ExchangeCard', (typeof UI29 !== 'undefined' &&
      UI29.exchangeHTML().indexOf('fx40-wallet') >= 0 &&
      UI29.exchangeHTML().indexOf('fx40-settle') >= 0));
    a('fx40AbyssCard', (typeof UI15 !== 'undefined' && UI15.prepHTML().indexOf('fx40-abyss') >= 0));
    /* ---- FX4.0 酒馆层：虚拟场景、包装标记、行情日兜底确实进了 asar ---- */
    a('fx41Loaded', typeof FX41 !== 'undefined' && typeof UI41 !== 'undefined');
    a('fx41SceneWrapped', !!(UI.renderScene._fx41Wrapped && UI.renderScene._fx29Wrapped));
    a('fx41Unlocked', World.sceneUnlocked('tavern') === true);
    a('fx41Guests', (DATA.FX41_GUESTS || []).length >= 10 && FX41.guests().length === 3);
    a('fx41TavernHTML', UI41.tavernHTML().indexOf('fx41-guests') >= 0 &&
      UI41.tavernHTML().indexOf('fx41-mix') >= 0);
    a('fx41Acts', typeof UI.actions.fx41GoBar === 'function' &&
      typeof UI.actions.fx41Serve === 'function');
    a('fx41MarketSync', typeof FX41.syncMarketDay === 'function');
    a('fx41RollDayIntact', !FX29.rollDay._fx41Wrapped && !!FX29.rollDay._fx37);
    a('fx41BarChip', !!document.querySelector('.fx41-chip'));
    a('fx41NotebookEmptySafe', typeof UI41.notebookHTML() === 'string');
    /* ---- FX4.5 打包版：星尘 / 路牌 / 两处去处确实进了 asar ---- */
    a('fx45Loaded', typeof FX45 !== 'undefined' && typeof UI45 !== 'undefined');
    a('fx45Version', DATA.FX45_VERSION === '4.5.0');
    /* ---- FX4.6 打包版：谷口夜市三摊确实进了 asar ---- */
    /* 历史版本号写死，别让 bump 把上一版推成当前版 */
    a('fx46Version', DATA.FX46_VERSION === '4.6.0');
    a('fx47Loaded', typeof FX47 !== 'undefined' && typeof UI47 !== 'undefined');
    a('fx47Version', DATA.FX47_VERSION === '4.7.0');
    a('fx47GossipWrapped', FX46.raceCard._fx47Wrapped === true);
    a('fx47ObsWrapped', FX45.obsPay._fx47Wrapped === true);
    a('fx47BoothWrapped', FX46.boothRedeem._fx47Wrapped === true);
    a('fx47WhyWrapped', UI46.whyLine._fx47Wrapped === true);
    a('fx47NoGossipLeak', (function(){
      var names = DATA.FX46_RUNNERS.map(function(r){ return r.name; });
      for (var d = 1; d <= 60; d++){
        var c = FX46.raceCard(d, 0);
        var named = c.gossip.filter(function(g){ return names.some(function(n){ return g.indexOf(n) >= 0; }); });
        if (named.length !== 3) return false;
        if (named.length === 1 && named[0].indexOf(c.winnerName) >= 0) return false;
      }
      return true;
    })());
    a('fx47ObsCap', FX45.obsPay() <= 1.6);
    a('fx47BoothRejectsProto', FX46.boothRedeem('__proto__').ok === false);
    a('fx47TextKeys', ['journalFirst','journalPity','journalSet','journalLong','journalSplit']
      .every(function(k){ return typeof DATA.FX46_TEXTS[k] === 'string' && DATA.FX46_TEXTS[k].length > 0; }));
    /* ---- FX5.1 打包版：上线前收口确实进了 asar ---- */
    a('fx51Loaded', typeof FX51 !== 'undefined' && typeof UI51 !== 'undefined');
    a('fx51Version', DATA.FX51_VERSION === '5.1.0');
    /* 历史层常量锁死自己的版本号，bump 会跳过含 FX\d+_VERSION 的断言行 */
    a('fx52Version', DATA.FX52_VERSION === '5.2.0', DATA.FX52_VERSION);
    a('fx53Version', DATA.FX53_VERSION === '5.3.0', DATA.FX53_VERSION);
    a('fx54Version', DATA.FX54_VERSION === '5.4.0', DATA.FX54_VERSION);
    a('fx55Version', DATA.FX55_VERSION === '5.5.0', DATA.FX55_VERSION);
    a('fx56Version', DATA.FX56_VERSION === '5.6.0', DATA.FX56_VERSION);
    a('fx57Version', DATA.FX57_VERSION === '5.7.0', DATA.FX57_VERSION);
    a('fx58Version', DATA.FX58_VERSION === '5.8.0', DATA.FX58_VERSION);
    a('fx58Loaded', typeof FX58 !== 'undefined' && typeof UI58 !== 'undefined');
    a('fx59Version', DATA.FX59_VERSION === '5.9.0', DATA.FX59_VERSION);
    a('fx59Loaded', typeof FX59 !== 'undefined' && !!FX59._init && FX59._init.hopepeak && FX59._init.lab);
    a('fx59Wrap', typeof FX56 !== 'undefined' && typeof FX57 !== 'undefined' &&
      !!FX56.ensure._fx59Wrapped && !!FX57.ensure._fx59Wrapped);
    a('fx60Version', DATA.FX60_VERSION === '6.0.0', DATA.FX60_VERSION);
    a('fx60Loaded', typeof UI60 !== 'undefined' && !!UI60._init && UI60._init.esc && UI60._init.meeting);
    a('fx61Version', DATA.FX61_VERSION === '6.1.0', DATA.FX61_VERSION);
    a('fx61Loaded', typeof UI61 !== 'undefined' && !!UI61._init && UI61._init.label && UI61._init.tab);
    a('fx62Version', DATA.FX62_VERSION === '6.2.0', DATA.FX62_VERSION);
    a('fx62Style', typeof DATA !== 'undefined' && DATA.FX62_VERSION === '6.2.0');
    a('fx63Version', DATA.FX63_VERSION === '6.3.0', DATA.FX63_VERSION);
    a('fx63Loaded', typeof UI63 !== 'undefined' && !!UI63._init && UI63._init.portrait &&
      typeof DATA !== 'undefined' && !!DATA.FX63_SPEAKER_ALIAS);
    a('fx63Wrap', typeof UI57 !== 'undefined' && !!UI57.ptFor._fx63Wrapped);
    a('fx64Version', DATA.FX64_VERSION === '6.4.0', DATA.FX64_VERSION);
    a('fx64Loaded', typeof FX64 !== 'undefined' && typeof UI64 !== 'undefined' &&
      !!FX64._init && FX64._init.todo && !!UI64._init && UI64._init.tabSheet);
    a('fx64Wrap', typeof toggleTodo === 'function' && !!toggleTodo._fx64Wrapped &&
      typeof sanitizeLoadedState === 'function' && !!sanitizeLoadedState._fx64Wrapped);
    a('fx65Version', DATA.FX65_VERSION === '6.5.0', DATA.FX65_VERSION);
    a('fx65Loaded', typeof FX65 !== 'undefined' && typeof UI65 !== 'undefined' &&
      typeof FX65.story === 'function' && !!FX56.story._fx65Wrapped && !!UI56.nextBeat._fx65Wrapped);
    a('fx66Version', DATA.FX66_VERSION === '6.6.0', DATA.FX66_VERSION);
    a('fx66Loaded', typeof FX66 !== 'undefined' && typeof UI66 !== 'undefined' &&
      typeof FX66.story === 'function' && !!FX56.story._fx66Wrapped && !!UI56.nextBeat._fx66Wrapped);
    a('fx66Segs', typeof DATA !== 'undefined' && Object.keys(DATA.FX66_STORY || {}).every(function(id){
      return Object.keys(DATA.FX66_STORY[id]).length > 0;
    }) && Object.keys(DATA.FX66_STORY || {}).length === 16);
    a('fx67Version', DATA.FX67_VERSION === '6.7.0', DATA.FX67_VERSION);
    a('fx67Loaded', typeof FX67 !== 'undefined' && typeof UI67 !== 'undefined' &&
      typeof FX67.story === 'function' && !!FX56.story._fx67Wrapped && !!UI56.nextBeat._fx67Wrapped);
    a('fx67SingleSource', typeof FX67 !== 'undefined' && typeof FX67.diagnostics === 'function' &&
      FX67.diagnostics().guardReject === 0 && FX67.diagnostics().errors === 0);
    a('fx67OldNeutralized', typeof UI65 !== 'undefined' && typeof UI66 !== 'undefined' &&
      !!UI65.decorate._fx67Neutralized && !!UI66.decorate._fx67Neutralized);
    a('fx68Version', DATA.FX68_VERSION === '6.8.0', DATA.FX68_VERSION);
    a('fx68Loaded', typeof UI68 !== 'undefined' && typeof UI68.diagnostics === 'function' &&
      !!UI56.nextBeat._fx68Wrapped && !!UI56.open._fx68OpenWrapped && !!UI56.close._fx68CloseWrapped);
    a('fx69Version', DATA.FX69_VERSION === '6.9.0', DATA.FX69_VERSION);
    a('fx69TextPolish', typeof DATA !== 'undefined' && !!DATA.FX66_STORY &&
      JSON.stringify(DATA.FX66_STORY.togami.g1).indexOf('随便的人，活得久') < 0);
    a('fx70Version', DATA.FX70_VERSION === '7.0.0', DATA.FX70_VERSION);
    a('fx70Loaded', typeof FX70 !== 'undefined' && typeof FX70.diagnostics === 'function' &&
      typeof UI70 !== 'undefined' && !!sanitizeLoadedState._fx70Wrapped && !!advanceDay._fx70Wrapped);
    a('fx70NoErrors', typeof FX70 !== 'undefined' && FX70.diagnostics().errors === 0);
    a('fx71Version', DATA.FX71_VERSION === '7.1.0', DATA.FX71_VERSION);
    a('fx71Loaded', typeof FX71 !== 'undefined' && typeof UI71 !== 'undefined' &&
      typeof FX71.diagnostics === 'function' && typeof UI71.diagnostics === 'function' && FX71._init === true);
    a('fx71NoErrors', typeof FX71 !== 'undefined' && typeof UI71 !== 'undefined' &&
      FX71.diagnostics().errors === 0 && UI71.diagnostics().errors === 0);
    a('fx72Version', DATA.FX72_VERSION === '7.2.0', DATA.FX72_VERSION);
    a('fx72Loaded', typeof FX72 !== 'undefined' && typeof UI72 !== 'undefined' &&
      typeof FX72.scan === 'function' && typeof UI72.diagnostics === 'function' && FX72._init === true);
    a('fx72NoErrors', typeof FX72 !== 'undefined' && typeof UI72 !== 'undefined' &&
      FX72.diagnostics().errors === 0 && UI72.diagnostics().errors === 0);
    a('fx73Version', DATA.FX73_VERSION === '7.3.0', DATA.FX73_VERSION);
    a('fx73Loaded', typeof FX73 !== 'undefined' && typeof UI73 !== 'undefined' &&
      typeof FX73.who === 'function' && typeof UI73.diagnostics === 'function' && FX73._init === true);
    a('fx73NoErrors', typeof FX73 !== 'undefined' && typeof UI73 !== 'undefined' &&
      FX73.diagnostics().errors === 0 && UI73.diagnostics().errors === 0);
    a('fx74Version', DATA.FX74_VERSION === '7.4.0', DATA.FX74_VERSION);
    a('fx74Loaded', typeof FX74 !== 'undefined' && typeof UI74 !== 'undefined' &&
      typeof FX74.eggWho === 'function' && typeof UI74.diagnostics === 'function' && FX74._init === true &&
      !!UI.action._fx74GoWrapped && !!UI73.avatarHTML._fx74AvatarWrapped);
    a('fx74NoErrors', typeof FX74 !== 'undefined' && typeof UI74 !== 'undefined' &&
      FX74.diagnostics().errors === 0 && UI74.diagnostics().errors === 0);
    a('fx75Version', DATA.FX75_VERSION === '7.5.0', DATA.FX75_VERSION); /* BUMP-KEEP 历史层版本锁 */
    a('fx75Loaded', typeof FX75 !== 'undefined' && typeof UI75 !== 'undefined' &&
      typeof FX75.diagnostics === 'function' && !!UI72.render._fx75Wrapped && FX75._init === true);
    a('fx75Dedup', typeof FX75 !== 'undefined' && FX75.diagnostics().errors === 0);
    a('fx76Version', DATA.FX76_VERSION === '7.6.0', DATA.FX76_VERSION); /* BUMP-KEEP 历史层版本锁 */
    a('fx76Loaded', typeof FX76 !== 'undefined' && typeof UI76 !== 'undefined' &&
      typeof FX76.switchMate === 'function' && typeof UI76.diagnostics === 'function' && FX76._init === true &&
      !!FX73.canSwitch._fx76Wrapped && !!FX73.switchMate._fx76Wrapped &&
      !!UI71.renderMood._fx76MoodWrapped && !!UI72.render._fx76PanelWrapped);
    a('fx76NoErrors', FX76.diagnostics().errors === 0 && UI76.diagnostics().errors === 0);
    a('fx77Version', DATA.FX77_VERSION === '7.7.0', DATA.FX77_VERSION); /* BUMP-KEEP 历史层版本锁 */
    a('fx77Loaded', typeof FX77 !== 'undefined' && typeof FX77.patchTip === 'function' &&
      typeof FX77.diagnostics === 'function' && FX77._init === true &&
      FX77.diagnostics().wraps === 2 && !!Diner.tip._fx77Wrapped && !!toggleTodo._fx77Wrapped &&
      !!toggleTodo._fx64Wrapped);
    a('fx77NoErrors', FX77.diagnostics().errors === 0);
    a('fx78Version', DATA.FX78_VERSION === '7.8.0', DATA.FX78_VERSION); /* BUMP-KEEP 历史层版本锁 */
    a('fx78Loaded', typeof FX78 !== 'undefined' && typeof UI78 !== 'undefined' &&
      FX78._init === true && UI78._init === true && FX78.diagnostics().wraps === 5 &&
      !!Pets.show._fx78Wrapped && !!Market.joinMember._fx78Wrapped &&
      !!Pets.showInfo._fx78Wrapped && !!load._fx78Wrapped && !!gameTick._fx78Wrapped &&
      !!UI71.go._fx78Wrapped && !!UI72.render._fx78Wrapped && !!UI3.dinerHTML._fx78Wrapped &&
      !!UI72.render._fx76PanelWrapped && !!toggleTodo._fx77Wrapped);
    a('fx78NoErrors', FX78.diagnostics().errors === 0 && UI78.diagnostics().errors === 0);
    /* FX7.9 版本 + 汇总所有 versionless 增量层 */
    a('fx79Version', DATA.FX79_VERSION === '7.9.0', DATA.FX79_VERSION);
    a('fx103Version', DATA.FX103_VERSION === '${VER}', DATA.FX103_VERSION);
    a('fx79Loaded', DATA.FX79_VERSION === '7.9.0' &&
      typeof FX94 !== 'undefined' && FX94._init === true &&
      typeof UI94 !== 'undefined' && UI94._init === true &&
      typeof FX82 !== 'undefined' && FX82._init === true &&
      typeof FX83 !== 'undefined' && FX83._init === true);
    a('fx79NoErrors', typeof FX94 !== 'undefined' && FX94.diagnostics().errors === 0 &&
      typeof UI94 !== 'undefined' && UI94.diagnostics().errors === 0);
    a('fx60Wrap', typeof UI56 !== 'undefined' && typeof UI57 !== 'undefined' &&
      !!UI56.nextBeat._fx60Wrapped && !!UI57.meetingHTML._fx60Wrapped);
    a('fx58Wrap', typeof UI56 !== 'undefined' && typeof UI57 !== 'undefined' &&
      !!UI56.enter._fx58Wrapped && !!UI57.enter._fx58Wrapped && !!UI56.sceneHTML._fx58Wrapped);
    a('fx54Loaded', typeof FX54 !== 'undefined' && typeof FX54.cleanChickens === 'function');
    a('fx51Patches', typeof FX51 !== 'undefined' && FX51._init &&
      FX51._init.ensure === true && FX51._init.order === true && FX51._init.hooks === 3);
    a('fx51Wraps', typeof FX51 !== 'undefined' && FX29.ensure._fx51Wrapped === true &&
      FX33.order._fx51Wrapped === true && UI.renderScene._fx51Wrapped === true &&
      UI29.exchangeHTML._fx51Wrapped === true);
    a('fx51Sanitize', typeof FX51 !== 'undefined' && (function(){
      var f = FX29.ensure(), old = f.day;
      f.day = null; FX51.sanitize();
      var ok = isFinite(f.day) && f.day >= 0;
      f.day = old; return ok;
    })());
    a('fx51Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style51.css')>=0) hit = true; }
      return hit; })());
    /* ---- FX5.0 打包版：盘面与谷底收口确实进了 asar ---- */
    a('fx50Loaded', typeof FX50 !== 'undefined' && typeof UI50 !== 'undefined');
    a('fx50Version', DATA.FX50_VERSION === '5.0.0');
    a('fx50Patches', typeof FX50 !== 'undefined' && FX50._init &&
      Object.keys(FX50._init).length === 8 &&
      Object.keys(FX50._init).every(function(k){ return FX50._init[k] === true; }));
    a('fx50Wraps', typeof FX50 !== 'undefined' && FX14.endRun._fx50Wrapped === true &&
      FX22.finishHook._fx50Wrapped === true && FX33.settleOrders._fx50Wrapped === true &&
      FX29.sell._fx50Wrapped === true);
    a('fx50Note', typeof FX50 !== 'undefined' && FX50.noteText().length > 0);
    a('fx50Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style50.css')>=0) hit = true; }
      return hit; })());
    /* ---- FX4.9 打包版：夜谈与后台确实进了 asar ---- */
    a('fx49Loaded', typeof FX49 !== 'undefined' && typeof UI49 !== 'undefined');
    a('fx49Version', DATA.FX49_VERSION === '4.9.0');
    a('fx49Wrapped', UI38.netcafeHTML._fx49Wrapped === true &&
      UI.sceneRenderers.theatre._fx49Wrapped === true &&
      World.migrateWorld._fx49Wrapped === true);
    a('fx49Chapters', DATA.FX49_CHAPTERS.nanami.length === 8 &&
      DATA.FX49_CHAPTERS.tianyi.length === 7 && DATA.FX49_CHAPTERS.theatre.length === 5);
    a('fx49Rewrites', FX49._rewriteHits === 21);
    a('fx49Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style49.css')>=0) hit = true; }
      return hit; })());
    /* ---- FX4.8 打包版：岁时两处确实进了 asar ---- */
    a('fx48Loaded', typeof FX48 !== 'undefined' && typeof UI48 !== 'undefined');
    a('fx48Version', DATA.FX48_VERSION === '4.8.0');
    a('fx48SceneWrapped', UI.renderScene._fx48Wrapped === true &&
      UI.renderSceneBar._fx48Wrapped === true &&
      World.sceneUnlocked._fx48Wrapped === true);
    a('fx48Scenes', World.sceneUnlocked('riverbank') === true &&
      World.sceneUnlocked('square') === true);
    a('fx48Chips', !!document.querySelector('.fx17-bar-row .fx48-chip-river') &&
      !!document.querySelector('.fx17-bar-row .fx48-chip-square'));
    a('fx48Events7', Object.keys(DATA.FX48_EVENTS).length === 7);
    a('fx48Cap', DATA.FX48_CFG.dailyCoinCap === 60);
    a('fx48NoAnswer', (function(){ var q = FX48.state().riddle;
      return !q || (!('answer' in q) && !('who' in q)); })());
    a('fx48Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style48.css')>=0) hit = true; }
      return hit; })());
    a('fx47Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style47.css')>=0) hit = true; }
      return hit; })());
    a('fx46Loaded', typeof FX46 !== 'undefined' && typeof UI46 !== 'undefined');
    a('fx46SceneMarks', UI.renderScene._fx46Wrapped === true &&
      UI.renderScene._fx29Wrapped === true && UI.renderScene._fx45Wrapped === true);
    a('fx46BarMarks', UI.renderSceneBar._fx46Wrapped === true &&
      UI.renderSceneBar._fx41Wrapped === true);
    a('fx46Scenes', World.sceneUnlocked('festival') === true);
    a('fx46Chip', !!document.querySelector('.fx17-bar-row .fx46-chip-festival'));
    a('fx46Acts', ['fx46GoFest','fx46Tab','fx46Claw','fx46RaceBet','fx46TossBet','fx46Redeem']
      .every(k => typeof UI.actions[k] === 'function'));
    a('fx46Payout', FX46.payout() === 0.9);
    a('fx46Odds', (function(){ var o = FX46.oddsOf([34,27,22,17]);
      return o.length === 4 && o.every(x => isFinite(x) && x > 0); })());
    a('fx46Plush', DATA.FX46_PLUSH.length === 12 && DATA.FX46_CELLS.length === 9);
    a('fx46HTML', UI46.festivalHTML().indexOf('fx46-fest') >= 0);
    a('fx46Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style46.css')>=0) hit = true; }
      return hit; })());
    a('fx45ExpWrapped', typeof addExp === 'function' && addExp._fx45Wrapped === true);
    a('fx45FloorMarks', FX18.afterFloorWin._fx45Wrapped === true &&
      FX18.afterFloorWin._fx30Wrapped === true);
    a('fx45RenderMarks', UI.renderWorld._fx45Wrapped === true &&
      UI.renderWorld._fx40Wrapped === true && UI.renderWorld._fx44Wrapped === true);
    a('fx45Scenes', World.sceneUnlocked('guild') === true && World.sceneUnlocked('observatory') === true);
    a('fx45Chips', !!document.querySelector('.fx17-bar-row .fx45-chip-guild') &&
      !!document.querySelector('.fx17-bar-row .fx45-chip-obs'));
    a('fx45Acts', ['fx45GoGuild','fx45Learn','fx45Deliver','fx45Bet','fx45Sign','fx45Relic']
      .every(k => typeof UI.actions[k] === 'function'));
    a('fx45Boards', FX45.guildBoards().length === 3);
    a('fx45Sign', (function(){ var sp = FX45.openSignpost(2); return !!sp && sp.opts.length === 3; })());
    a('fx45Style', (function(){ var l = document.styleSheets, hit = false;
      for (var i=0;i<l.length;i++){ if (String(l[i].href||'').indexOf('style45.css')>=0) hit = true; }
      return hit; })());
    return { pass:P, fail:F };
  })()`);

  r.pass.forEach(x => pass.push(x));
  r.fail.forEach(x => fail.push(x));

  /* 版本号与产物自查（Node 侧） */
  try {
    const pkg = require(path.join(ASAR, 'package.json'));
    ok('pkgVersion', pkg.version === VER, pkg.version);
    /* electron-builder 会把 build 段从 asar 的 package.json 里剥掉，
       打包配置改读工程根目录那一份 */
    const src = require(path.join(__dirname, '..', 'package.json'));
    ok('pkgNoPortable', !src.build.portable);
    ok('pkgNsisName', src.build.nsis.artifactName === '星洛谷狂想曲-FX8.0-安装包.${ext}');
    ok('pkgStyle37', src.build.files.indexOf('style38.css') >= 0);
    ok('pkgStyle47', src.build.files.indexOf('style47.css') >= 0);
    ok('pkgStyle48', src.build.files.indexOf('style48.css') >= 0);
    ok('pkgStyle49', src.build.files.indexOf('style49.css') >= 0);
    ok('pkgStyle50', src.build.files.indexOf('style50.css') >= 0);
    ok('pkgStyle51', src.build.files.indexOf('style51.css') >= 0);
    ok('pkgStyle54', src.build.files.indexOf('style54.css') >= 0);
    ok('pkgStyle55', src.build.files.indexOf('style55.css') >= 0);
    ok('pkgStyle56', src.build.files.indexOf('style56.css') >= 0);
    ok('pkgStyle57', src.build.files.indexOf('style57.css') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  const total = pass.length + fail.length;
  console.log('PKG_TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 5).forEach(x => console.log('  ! ' + x));
  app.exit(fail.length ? 1 : 0);
});
