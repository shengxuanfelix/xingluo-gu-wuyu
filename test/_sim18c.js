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
    const deckIds = DATA.FX18_DECKS[0].deck;
    const b = CardBattle.createBattle({ floor:1, rng:Math.random });
    const foe = FX18.rollFoes(1, 'battle');
    b.startBattle(foe.map(f => ({ id:f.id, enemyId:f.enemyId, name:f.name,
      hp:f.hp, maxHp:f.maxHp, block:0, buffs:f.buffs||{}, intents:f.intents })),
      { floor:1, deck:deckIds.map(id => DATA.ABYSS.cardById[id]).filter(Boolean),
        player:{ maxHp:80, hp:80 }, handLimit:10 });
    for (let t = 0; t < 8; t++){
      let st = b.getState();
      if (st.result) { log.push('END result=' + st.result + ' turn=' + st.turn); break; }
      const hand = st.hand.map(c => c.id + '(' + c.cost + ')').join(',');
      log.push('T' + st.turn + ' e=' + st.energy + ' php=' + st.player.hp +
               ' ehp=' + (st.enemies[0]||{}).hp + ' blk=' + st.player.block + ' hand=' + hand);
      for (let k = 0; k < 6; k++){
        const s2 = b.getState();
        if (s2.result) break;
        const live = (b.enemies || []).filter(e => e.hp > 0);
        let bi = -1, bs = -1e9;
        s2.hand.forEach((c, i) => {
          if (c.cost > s2.energy) return;
          let sc = 0;
          (c.effects||[]).forEach(e => {
            if (e.type === 'DAMAGE') sc += e.value||0;
            else if (e.type === 'DAMAGE_ALL') sc += (e.value||0)*Math.max(1,live.length);
            else if (e.type === 'MULTI_HIT') sc += (e.value||0)*(e.hits||1);
            else if (e.type === 'BLOCK') sc += (e.value||0)*0.5;
            else if (e.type === 'DRAW') sc += (e.value||0)*3;
            else if (e.type === 'ENERGY') sc += (e.value||0)*5;
            else if (e.type === 'GAIN_STRENGTH') sc += (e.value||0)*4;
            else if (e.type === 'APPLY_POISON') sc += (e.value||0)*2;
          });
          if (sc > bs){ bs = sc; bi = i; }
        });
        if (bi < 0){ log.push('  no playable (e=' + s2.energy + ')'); break; }
        const pr = b.playCard(bi, live[0]);
        log.push('  play ' + s2.hand[bi].id + ' -> ' + JSON.stringify({ok:pr.ok,dmg:pr.damage,reason:pr.reason}));
        if (!pr || pr.ok === false) break;
      }
      const s3 = b.getState();
      if (s3.result) { log.push('END after plays result=' + s3.result); break; }
      const et = b.endPlayerTurn();
      if (et && et.ended) { log.push('END endTurn result=' + et.result); break; }
    }
    return log;
  })()`);
  out.forEach(l => console.log(l));
  win.destroy(); app.exit(0);
});
