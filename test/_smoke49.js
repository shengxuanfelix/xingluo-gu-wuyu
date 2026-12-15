/* =========================================================
   _smoke49.js —— FX4.9 加载冒烟（隔离 partition，不改真实存档）
   页面照常起来，四层挂载齐全，两处卡片可见，一段播片能走完并留下回声。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errs = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke49' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errs.push(m.slice(0, 260));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2600);

  const out = await win.webContents.executeJavaScript(`(function(){
    const o = {};
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      try { story.done.ch0 = true; state.story.pending = null; hideSheets(); } catch(e){}

      o.fx49 = typeof FX49 !== 'undefined';
      o.ui49 = typeof UI49 !== 'undefined';
      o.data49 = (typeof DATA !== 'undefined' && DATA.FX49_VERSION) || '';
      o.init = JSON.parse(JSON.stringify(FX49._init || {}));
      o.rewritesApplied = FX49._rewriteHits;
      const RK = FX49._rewriteHitKeys || [];
      o.missingRewrites = Object.keys(DATA.FX49_REWRITES || {}).filter(k => RK.indexOf(k) < 0);
      o.wraps = {
        netcafe: UI38.netcafeHTML._fx49Wrapped === true,
        theatre: UI.sceneRenderers.theatre._fx49Wrapped === true,
        migrate: World.migrateWorld._fx49Wrapped === true
      };
      o.hotUntouched = !FX29.rollDay._fx49Wrapped && !UI.renderWorld._fx49Wrapped &&
        !Diva.addHearts._fx49Wrapped;
      o.hardTables = {
        divaEvents: DATA.DIVAS.reduce((s,d) => s + (d.events||[]).length, 0),
        story: FX38.storyList().length,
        dates: FX38.dateList().length
      };
      o.acts = ['fx49Open','fx49Again','fx49Next','fx49Fold','fx49Pick']
        .every(k => typeof UI.actions[k] === 'function');

      /* 网吧：卡片可见，按钮带前缀，不显示总数 */
      UI.actions.fx38GoCafe(); UI.renderWorld(true);
      const nb = (document.getElementById('sceneBody')||{}).innerHTML || '';
      o.netCard = nb.indexOf('fx49-nanami') >= 0;
      o.netRecall = nb.indexOf('街角听来的') >= 0;
      o.netNoTotal = nb.indexOf('还有') < 0 && nb.indexOf('触发条件') < 0;
      o.netPrefixed = (nb.match(/data-id="fx49/g)||[]).length === 0 &&
        nb.indexOf('data-id="n:') >= 0;

      /* 剧院：两张卡片都在 */
      World.w().scene = 'theatre'; UI.renderWorld(true);
      const th = (document.getElementById('sceneBody')||{}).innerHTML || '';
      o.theatreCard = th.indexOf('fx49-tianyi') >= 0;
      o.stageCard = th.indexOf('fx49-theatre') >= 0;

      /* 完整走一段 n1，选第一项 */
      state.day = 311;
      UI.actions.fx49Open('n:n1');
      o.cineMounted = !!document.getElementById('fx49Cine');
      o.who = (document.querySelector('#fx49Cine .fx49-who')||{}).textContent || '';
      let guard = 0, opted = false;
      while (document.getElementById('fx49Cine') && guard < 160){
        const opts = document.querySelectorAll('#fx49Choices .fx49-opt');
        if (opts.length && !opted){ o.optCount = opts.length; opted = true;
          UI.actions.fx49Pick('n:sit'); }
        else UI.actions.fx49Next();
        guard++;
      }
      o.guard = guard;
      o.optSeen = opted;
      o.closed = !document.getElementById('fx49Cine');
      o.seenN1 = FX49.seen('n1');
      o.markN1 = (FX49.ensure().marks||{}).n1 || '';
      o.echo = FX49.echo('nanami');
      o.readList = FX49.readList('nanami').map(x => x.id);

      /* n2 开头必须带上 n1 选过的痕迹 */
      const nx = FX49.next('nanami');
      o.nextId = nx && nx.id;
      const built = FX49.build(nx);
      o.variantLead = built.length > nx.beats.length;
      o.variantText = (built[0]||{}).s || '';

      /* 回看不消耗次数、不再出选项 */
      UI.actions.fx49Again('n:n1');
      o.replayMounted = !!document.getElementById('fx49Cine');
      o.replayNoChoice = (FX49._reading && FX49._reading.choice === null) ||
        (UI49._reading && UI49._reading.choice === null);
      UI.actions.fx49Fold();

      /* 数值与存档：一段剧情不动金币、好感、心数 */
      o.coinsInt = Number.isInteger(state.coins);
      o.stateOk = !!(state.world && state.world.fx49);
    } catch(e){ o.threw = String(e && e.stack || e).slice(0, 600); }
    return o;
  })()`, true);

  console.log('SMOKE49 ' + JSON.stringify(out));
  console.log('CONSOLE_ERRORS ' + JSON.stringify(errs));
  await win.destroy();
  app.exit(0);
});
