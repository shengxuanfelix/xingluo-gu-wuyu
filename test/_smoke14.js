/* FX1.4 集成冒烟：加载页面，抓控制台错误与关键全局是否就绪 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 520, height: 860, show: false,
    webPreferences: { contextIsolation:false, nodeIntegration:false, partition:'smoke14' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(msg.slice(0, 400));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const r = await win.webContents.executeJavaScript(`(async () => {
    const o = { globals:{}, counts:{}, checks:{}, err:null };
    const has = k => { try { return typeof eval(k) !== 'undefined'; } catch(e){ return false; } };
    ['DATA','World','UI','FX','FX14','UI10','CardBattle','Shengxuan','Wedding','Diva','Pets','Forestry','Fishing','Happiness'].forEach(k => o.globals[k] = has(k));
    try {
      o.counts = {
        scenes: DATA.SCENES.length, crops: CROPS.length, items: ITEM_LIST.length,
        collect: DATA.collectTotal, dishes: DATA.DISHES.length, pets: DATA.PETS.length,
        divas: DATA.DIVAS.length, songs: DATA.SONG_TOTAL, npcs: DATA.NPCS.length,
        gossips: (DATA.SX_GOSSIPS||[]).length, gossipExtra: (DATA.SX_GOSSIPS_EXTRA||[]).length,
        lore: (DATA.LORE_FRAGMENTS||[]).length, divaEvents: (DATA.DIVA_EVENTS_EXTRA||[]).length,
        foods: (DATA.FX14_FOOD_IDS||[]).length, fxNpcs: (DATA.FX14_NPCS||[]).length,
        cards: (DATA.ABYSS.cards||[]).length
      };
      o.checks.fx14State = !!FX14.ensure();
      o.checks.abyssScene = !!DATA.SCENES.find(s => s.id === 'abyss');
      o.checks.abyssRenderer = typeof UI.sceneRenderers.abyss === 'function';
      o.checks.dinerWrapped = typeof UI.sceneRenderers.diner === 'function';
      o.checks.recordsBtn = !!document.getElementById('fx14RecordsBtn');
      o.checks.cardEngine = !!(window.CardBattle && CardBattle.createBattle);
      o.checks.selfTest = (function(){ try { const r = CardBattle.runSelfTest(); return r.ok; } catch(e){ o.err = 'selfTest:'+e.message; return false; } })();
      o.checks.weddingPatched = Wedding._fx14Patched === true;
      o.checks.fx14Wrappers = !!toast._fxWrapped;
      o.checks.foodIdsRegistered = (DATA.FX14_FOOD_IDS||[]).every(id => !!DATA.item(id) && DATA.item(id).name !== id);
      o.checks.orangeCrop = !!CROP_MAP['orange'];
      o.checks.hamsterPet = !!DATA.petById('hamster');
      o.checks.deckData = FX14.deckData().length === FX14.deck().length;
      /* 深渊战斗真跑一次 */
      try {
        const run = FX14.startRun();
        o.checks.battleStarted = !!(run.battle && run.started && run.started.ok);
        if (run.battle){
          const st = run.battle.getState();
          o.checks.battleState = !!(st && st.hand && st.player);
          o.checks.battleHand = st.hand.length;
          o.checks.battleLog = run.battle.getLog().length;
          const pr = run.battle.playCard(0, null);
          o.checks.playCard = !!(pr && pr.ok !== false);
          const et = run.battle.endPlayerTurn();
          o.checks.endTurn = !!et;
          FX14.endRun(false);
        }
      } catch(e){ o.err = 'battle:' + e.message; }
      /* 打字机不破坏 innerText */
      try {
        FX.say('测试', ['这是一句完整的话', '第二句也要完整']);
        o.checks.typewriterText = ($('pickerBody').innerText.indexOf('这是一句完整的话') >= 0 &&
                                   $('pickerBody').innerText.indexOf('第二句也要完整') >= 0);
        o.checks.typewriterRunning = $('pickerBody').classList.contains('fx-running');
        $('pickerBody').click();
        o.checks.typewriterInstant = $('pickerBody').classList.contains('tw-done');
        hideSheets();
      } catch(e){ o.err = 'tw:' + e.message; }
    } catch(e){ o.err = e.message + ' @ ' + (e.stack||'').split('\\n')[1]; }
    return o;
  })()`);

  console.log('=== GLOBALS ==='); console.log(JSON.stringify(r.globals));
  console.log('=== COUNTS ==='); console.log(JSON.stringify(r.counts));
  console.log('=== CHECKS ==='); console.log(JSON.stringify(r.checks, null, 1));
  console.log('=== ERR ===', r.err);
  console.log('=== CONSOLE ERRORS (' + errors.length + ') ===');
  errors.slice(0, 20).forEach(e => console.log('  -', e));
  console.log('SMOKE_RESULT', r.err ? 'FAIL' : (errors.length ? 'CONSOLE_ERRORS' : 'OK'));
  app.exit(r.err || errors.length ? 1 : 0);
});
