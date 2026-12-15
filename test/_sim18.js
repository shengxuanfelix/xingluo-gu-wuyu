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
    function simOnce(foes, deckIds, maxHp){
      const b = CardBattle.createBattle({ floor:1, rng:Math.random });
      const deck = deckIds.map(id => DATA.ABYSS.cardById[id]).filter(Boolean);
      const r = b.startBattle(foes.map(f => ({ id:f.id, enemyId:f.enemyId, name:f.name,
        hp:f.hp, maxHp:f.maxHp, block:0, buffs:f.buffs||{}, intents:f.intents })),
        { floor:1, deck:deck, player:{ maxHp: maxHp, hp: maxHp }, handLimit:10 });
      if (!r || r.ok === false) return { err:'start_fail:' + String(r && r.reason) };
      let guard = 0;
      while (guard++ < 40){
        const st = b.getState();
        if (st.result === 'WIN' || st.result === 'VICTORY') return { win:true, turns: st.turn, hp: st.player.hp };
        if (st.result === 'LOSE' || st.result === 'DEFEAT' || st.player.hp <= 0)
          return { win:false, turns: st.turn, hp: 0 };
        /* 贪心：血量低先防御，否则打伤害最高的牌 */
        let played = false;
        for (let tryN = 0; tryN < 8; tryN++){
          const s2 = b.getState();
          if (s2.result) break;
          const hand = s2.hand || [];
          const alive = (s2.enemies||[]).filter(e => e.hp > 0);
          /* 目标必须是真实 Entity，快照对象会被引擎判成 INVALID_TARGET */
          const liveEnt = (b.enemies || []).filter(e => e.hp > 0);
          const low = s2.player.hp / s2.player.maxHp < 0.4;
          let best = -1, bestScore = -1e9;
          hand.forEach((c, i) => {
            if (c.cost > s2.energy) return;
            let score = 0;
            const effs = c.effects || [];
            effs.forEach(e => {
              if (e.type === 'DAMAGE') score += (e.value||0) * 1.0;
              else if (e.type === 'DAMAGE_ALL') score += (e.value||0) * Math.max(1, alive.length) * 0.9;
              else if (e.type === 'MULTI_HIT') score += (e.value||0) * (e.hits||1);
              else if (e.type === 'BLOCK') score += low ? (e.value||0) * 1.1 : (e.value||0) * 0.5;
              else if (e.type === 'HEAL') score += (e.value||0) * 1.2;
              else if (e.type === 'DRAW') score += (e.value||0) * 3;
              else if (e.type === 'ENERGY') score += (e.value||0) * 5;
              else if (e.type === 'GAIN_STRENGTH') score += (e.value||0) * 4;
              else if (e.type === 'APPLY_POISON') score += (e.value||0) * 2;
              else if (e.type === 'BUFF') score += 3;
            });
            if (score > bestScore){ bestScore = score; best = i; }
          });
          if (best < 0) break;
          const pr = b.playCard(best, liveEnt[0] || b.enemies[0]);
          if (!pr || pr.ok === false) break;
          played = true;
          const s3 = b.getState();
          if (s3.result) break;
        }
        const s4 = b.getState();
        if (s4.result) continue;
        b.endPlayerTurn();
      }
      const fin = b.getState();
      return { win: fin.result === 'WIN' || fin.result === 'VICTORY', turns: fin.turn, hp: fin.player.hp, timeout:true };
    }

    const deck = DATA.FX18_DECKS[0].deck;
    const rows = [];
    [1,4,8,12].forEach(f => {
      ['battle','guard','elite'].forEach(kind => {
        let win = 0, hpSum = 0, turns = 0, n = 12;
        let errs = 0, lastErr = '';
        for (let i = 0; i < n; i++){
          const foe = FX18.rollFoes(f, kind);
          const r = simOnce(foe, deck, 80);
          if (r.err){ errs++; lastErr = r.err; continue; }
          if (r.win){ win++; hpSum += r.hp; turns += r.turns; }
        }
        rows.push({ f, kind, win: win + '/' + n,
          avgHpLeft: win ? Math.round(hpSum / win) : 0,
          avgTurns: win ? (turns / win).toFixed(1) : '-', errs: errs, lastErr: lastErr });
      });
    });
    return rows;
  })()`);
  out.forEach(r => console.log('F' + String(r.f).padStart(2) + ' ' + r.kind.padEnd(7) +
    ' 胜 ' + r.win.padEnd(6) + ' 剩余血 ' + String(r.avgHpLeft).padStart(3) +
    ' 回合 ' + r.avgTurns + (r.errs ? '  err=' + r.errs + ':' + r.lastErr : '')));
  win.destroy(); app.exit(0);
});
