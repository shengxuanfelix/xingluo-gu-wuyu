/* =========================================================
   _smoke18.js —— FX1.8 深渊扩展冒烟
   ---------------------------------------------------------
   只验证「能不能跑起来」：数据装载、岔路生成、三条路径
   （战斗 / 事件 / 营火 / 宝箱）的进出、结算包装是否接上。
   完整断言在 regression18.js。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 760, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'smoke18' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const out = await win.webContents.executeJavaScript(`(function(){
    const R = {};
    const app = document.getElementById('app');
    hideSheets();
    const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();

    /* 解锁深渊 */
    World.w().story.chapter = 6;
    try { World.unlockScene('abyss'); } catch(e){}
    World.w().scene = 'abyss';
    if (FX14.abyss().inBattle){ try { UI.actions.fx14Flee(); } catch(e){} }
    /* 清掉本次下潜，从干净状态开始 */
    World.w().fx18 = null;
    FX18.ensure().relics = [];
    FX14.abyss().floor = 1;
    FX14.abyss().deck = null;
    FX14.abyss().deckPreset = 'balance';
    FX14.deck();
    UI.renderWorld(true);

    R.cards = DATA.ABYSS.cards.length;
    R.relics = DATA.ABYSS_RELICS.length;
    R.events = DATA.ABYSS_EVENTS.length;
    R.decks = DATA.FX18_DECKS.length;
    R.catlas = window.CardBattle ? 'yes' : 'no';

    /* 开始下潜 */
    const b = FX18.beginRun();
    R.begin = b;
    R.hp = FX18.hp();
    R.maxHp = FX18.maxHp();
    R.choice1 = (FX18.run().choices || []).map(c => c.type);
    UI.renderWorld(true);
    R.domFork = document.querySelectorAll('.fx18-ch').length;
    R.domStatus = !!document.querySelector('.fx18-status');
    R.domHp = (document.querySelector('.fx18-hp') || {}).textContent || '';

    /* 强制走一遍每种节点 */
    FX18.run().choices = [FX18.makeChoice('battle', 1), FX18.makeChoice('event', 1)];
    UI.renderWorld(true);
    const eb = FX18.pick(0);
    R.enterBattle = !!eb.ok;
    const st = (FX14.abyss().battle && FX14.abyss().battle.getState) ? FX14.abyss().battle.getState() : null;
    R.battleHand = st ? (st.hand || []).length : -1;
    R.battleHp = st ? (st.player || {}).hp : -1;
    R.battleEnergy = st ? st.energy : -1;
    UI.renderWorld(true);
    R.domBattle = document.querySelectorAll('.fx17-card').length;
    R.domRelicHud = !!document.querySelector('.fx18-hud-relic');

    /* 读战斗 HP 再结算普通节点 */
    FX18.readBattleHp();
    const hpAfterRead = FX18.hp();
    const win1 = FX14.endRun(true);
    R.nodeWin = win1;
    R.hpAfterNode = FX18.hp();
    R.stepAfter = FX18.run().step;
    R.floorAfter = FX14.abyss().floor;

    /* 事件 */
    FX18.run().choices = [FX18.makeChoice('event', 1)];
    const ep = FX18.pick(0);
    R.eventPanel = ep;
    UI15.openEvent();
    R.domEventOpts = document.querySelectorAll('.fx18-opt').length;
    const evId = FX18.run().node && FX18.run().node.evId;
    const er = FX18.resolveEvent(0);
    R.eventRes = { ok: er.ok, gains: er.gains, text: (er.text || '').slice(0, 20) };
    hideSheets();

    /* 营火 */
    FX18.run().node = { type:'rest', done:false };
    const rr = FX18.restAct('heal');
    R.rest = rr;
    /* 宝箱 */
    FX18.run().node = { type:'treasure' };
    const tr = FX18.treasureOpen();
    R.treasure = { ok: tr.ok, coins: tr.coins };

    /* 层末守卫：直接跳到 step 3 */
    FX18.run().step = 3;
    FX18.run().choices = FX18.genChoices();
    R.guardChoices = FX18.run().choices.map(c => c.type);
    FX18.run().choices = [FX18.makeChoice('guard', 1)];
    FX18.pick(0);
    const st2 = (FX14.abyss().battle && FX14.abyss().battle.getState) ? FX14.abyss().battle.getState() : null;
    R.guardFoes = st2 ? (st2.enemies || []).map(e => e.name + ':' + e.maxHp) : [];
    FX18.readBattleHp();
    const beforeFloor = FX14.abyss().floor;
    FX14.endRun(true);
    R.guardFloor = { before: beforeFloor, after: FX14.abyss().floor };
    R.guardStep = FX18.run().step;

    /* 力竭 */
    FX18.run().node = { type:'battle', kind:'battle' };
    FX14.abyss().inBattle = true;
    const lose = FX14.endRun(false);
    R.lose = { ok: lose.ok, reason: lose.reason, floor: FX14.abyss().floor, active: FX18.run().active };

    /* 遗物加成 */
    FX18.ensure().relics = ['r_ember','r_ironnail','r_lanternoil'];
    R.relicBonus = FX18.relicBonus();
    R.maxHpWithRelic = FX18.maxHp();

    /* 起始流派 */
    const sw = FX18.useDeckPreset('venom');
    R.preset = { ok: sw.ok, name: sw.name, deck: FX14.deck().slice(0, 4) };

    UI.renderWorld(true);
    R.overflow = (function(){
      const pg = document.getElementById('page-world');
      return pg ? { cw: pg.clientWidth, sw: pg.scrollWidth } : null;
    })();
    return R;
  })()`);

  console.log(JSON.stringify(out, null, 1));
  console.log('CONSOLE_ERRORS=' + errors.length);
  errors.slice(0, 6).forEach(e => console.log('  ! ' + e));

  win.destroy();
  app.exit(errors.length ? 1 : 0);
});
