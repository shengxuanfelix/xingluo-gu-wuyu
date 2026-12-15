const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({ show:false, width:480, height:700,
    webPreferences:{ contextIsolation:false, nodeIntegration:false, partition:'sim18' } });
  await win.loadFile(path.join('D:/WorkBuddy/farm-pet','index.html'));
  await wait(2200);
  const out = await win.webContents.executeJavaScript(`(function(){
    const log = [];
    const deck = DATA.FX18_DECKS[0].deck.map(id => DATA.ABYSS.cardById[id]).filter(Boolean);
    log.push('deck=' + deck.length + ' ids=' + deck.map(c=>c.id).join(','));
    const b = CardBattle.createBattle({ floor:1, rng:Math.random });
    const foe = FX18.rollFoes(1, 'battle');
    log.push('foe=' + JSON.stringify(foe.map(f=>({n:f.name,hp:f.maxHp,i:f.intents}))));
    const r = b.startBattle(foe.map(f => ({ id:f.id, enemyId:f.enemyId, name:f.name,
      hp:f.hp, maxHp:f.maxHp, block:0, buffs:f.buffs||{}, intents:f.intents })),
      { floor:1, deck:deck, player:{ maxHp:80, hp:80 }, handLimit:10 });
    log.push('start=' + JSON.stringify(r && { ok:r.ok, reason:r.reason }));
    let st = b.getState();
    log.push('phase=' + st.phase + ' turn=' + st.turn + ' hand=' + st.hand.length +
             ' energy=' + st.energy + ' result=' + st.result);
    log.push('hand0=' + JSON.stringify((st.hand[0]||{})));
    const pr = b.playCard(0, b.enemies[0]);
    log.push('play0=' + JSON.stringify(pr));
    log.push('log=' + JSON.stringify((b.getLog()||[]).slice(-4).map(e=>e.event+':'+JSON.stringify(e.data).slice(0,120))));
    st = b.getState();
    log.push('after phase=' + st.phase + ' foeHp=' + (st.enemies[0]||{}).hp + ' result=' + st.result);
    const et = b.endPlayerTurn();
    log.push('endTurn=' + JSON.stringify(et && { ok:et.ok, reason:et.reason }));
    st = b.getState();
    log.push('turn2=' + st.turn + ' php=' + (st.player||{}).hp + ' ehp=' + (st.enemies[0]||{}).hp + ' result=' + st.result);
    return log;
  })()`);
  out.forEach(l => console.log(l));
  win.destroy(); app.exit(0);
});
