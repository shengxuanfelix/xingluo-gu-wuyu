/* FX1.8 · 深渊「真实成长线」模拟
   ------------------------------------------------------------
   上一个 sim18.js 用的是「裸装基线」：起始 10 张牌、0 遗物、80 血。
   那是刚进深渊第 1 层的状态，拿它去测第 12 层当然全军覆没。

   这个脚本模拟「一路打到第 12 层」的真实状态：
     · 血上限       80 + 里程（每层 +3）+ 遗物加成
     · 卡组         起始 10 张 + 沿路捡 8 张
     · 遗物         6 件（上限 DATA.FX18.relicMax）
     · 能量 / 抽牌  由遗物叠加
   用来看层末精英到底是不是「打不过」，还是只是「不能无脑过」。
*/
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 480, height: 700,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'sim18d' } });
  await win.loadFile(path.join('D:/WorkBuddy/farm-pet', 'index.html'));
  await wait(2200);

  const out = await win.webContents.executeJavaScript(`(function(){
    const D = DATA.ABYSS_RELICS || [];
    function relicById(id){ return D.filter(r => r.id === id)[0]; }

    /* 模拟一路走到第 N 层的成长状态：
       卡组 = 起始流派 + 沿路捡的牌；遗物 = 6 件；血上限 = 80 + (N-1)*3 + 遗物 */
    const GROW = [
      { floor: 4,  extra:['shiv','heavyblow','guardstance'],                 relics:['r_ember','r_ironnail'] },
      { floor: 8,  extra:['shiv','heavyblow','guardstance','pierce','aegis'], relics:['r_ember','r_ironnail','r_bellclapper','r_lanternoil'] },
      { floor: 12, extra:['shiv','heavyblow','guardstance','pierce','aegis',
                          'doubletap','warcry','regrowth'],                    relics:['r_ember','r_ironnail','r_bellclapper','r_lanternoil','r_whetstone','r_choirbook'] }
    ];

    function metaOf(ids){
      const b = { energy:0, draw:0, strength:0, damage:0, maxHp:0 };
      ids.forEach(id => {
        const r = relicById(id); if (!r || !r.bonus) return;
        Object.keys(r.bonus).forEach(k => { b[k] = (b[k]||0) + r.bonus[k]; });
      });
      return b;
    }

    function simOnce(foes, deckIds, maxHp, meta, energy){
      const b = CardBattle.createBattle({ floor:1, rng:Math.random });
      const deck = deckIds.map(id => DATA.ABYSS.cardById[id]).filter(Boolean);
      CardBattle.setMetaGrowth({ weaponLevel: 0, companionBonus:{},
        relicBonus:{ strength: meta.strength, damage: meta.damage },
        extraEnergy: energy, extraDraw: meta.draw });
      const r = b.startBattle(foes.map(f => ({ id:f.id, enemyId:f.enemyId, name:f.name,
        hp:f.hp, maxHp:f.maxHp, block:0, buffs:f.buffs||{}, intents:f.intents })),
        { floor:1, deck:deck, player:{ maxHp: maxHp, hp: maxHp }, handLimit:10 + (meta.draw||0) });
      if (!r || r.ok === false) return { err:'start_fail:' + String(r && r.reason) };
      let guard = 0;
      while (guard++ < 60){
        const st = b.getState();
        if (st.result === 'WIN' || st.result === 'VICTORY') return { win:true, turns: st.turn, hp: st.player.hp };
        if (st.result === 'LOSE' || st.result === 'DEFEAT' || st.player.hp <= 0)
          return { win:false, turns: st.turn, hp: 0 };
        let acted = false;
        for (let tryN = 0; tryN < 10; tryN++){
          const s2 = b.getState();
          if (s2.result) break;
          const hand = s2.hand || [];
          const liveEnt = (b.enemies || []).filter(e => e.hp > 0);
          if (!liveEnt.length) break;
          const low = s2.player.hp / s2.player.maxHp < 0.42;
          let best = -1, bestScore = -1e9;
          hand.forEach((c, i) => {
            if (c.cost > s2.energy) return;
            let score = 0;
            (c.effects || []).forEach(e => {
              if (e.type === 'DAMAGE')      score += e.value * (low ? 0.7 : 1.15);
              if (e.type === 'MULTI_HIT')   score += (e.value||0) * (e.hits||2) * (low ? 0.7 : 1.15);
              if (e.type === 'DAMAGE_ALL')  score += e.value * liveEnt.length;
              if (e.type === 'BLOCK')       score += e.value * (low ? 1.5 : 0.85);
              if (e.type === 'HEAL')        score += e.value * (low ? 2.0 : 0.5);
              if (e.type === 'DRAW')        score += 6;
              if (e.type === 'ENERGY')      score += 7;
              if (e.type === 'GAIN_STRENGTH') score += 9;
              if (e.type === 'APPLY_POISON')  score += (e.value||3) * 1.4;
            });
            if (score > bestScore){ bestScore = score; best = i; }
          });
          if (best < 0) break;
          const rr = b.playCard(best, liveEnt[0]);
          if (rr && rr.ok === false) break;
          acted = true;
        }
        if (!acted) b.endPlayerTurn();
        else {
          const s3 = b.getState();
          if (!s3.result) b.endPlayerTurn();
        }
      }
      return { win:false, turns: -1, hp: 0, timeout: true };
    }

    function run(floor, kind){
      const g = GROW.filter(x => x.floor === floor)[0];
      const base = DATA.FX18_DECKS[0].deck || [];
      const deck = base.concat(g.extra);
      const meta = metaOf(g.relics);
      const maxHp = 80 + (floor - 1) * 3 + (meta.maxHp || 0);
      const energy = 3 + (meta.energy || 0);
      const res = { win: 0, n: 14, hp: [], turns: [] };
      for (let i = 0; i < res.n; i++){
        /* 直接借 World15 的敌人生成，保证和游戏内一致 */
        const f = FX18.rollFoes(floor, kind);
        if (!f || !f.length){ res.err = 'no_foes'; break; }
        const r = simOnce(f, deck, maxHp, meta, energy);
        if (r.win){ res.win++; res.hp.push(r.hp); res.turns.push(r.turns); }
      }
      const avg = a => a.length ? Math.round(a.reduce((x,y)=>x+y,0)/a.length) : 0;
      return floor + ' ' + kind.padEnd(7) + ' 胜 ' + String(res.win + '/' + res.n).padStart(5)
        + '  剩血 ' + String(avg(res.hp)).padStart(3)
        + '  回合 ' + (avg(res.turns) || '-')
        + '  (血上限 ' + maxHp + ' · 能量 ' + energy + ' · 牌 ' + deck.length + ')'
        + (res.err ? '  ERR:' + res.err : '');
    }

    const lines = [];
    [4, 8, 12].forEach(f => {
      lines.push(run(f, 'battle'));
      lines.push(run(f, 'guard'));
      lines.push(run(f, 'elite'));
    });
    return lines.join('\\n');
  })()`);

  console.log('\n===== FX1.8 深渊 · 真实成长线模拟（14 场/项）=====');
  console.log(out);
  console.log('====================================================\n');
  app.exit(0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
