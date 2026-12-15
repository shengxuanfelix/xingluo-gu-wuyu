/* FX1.8 · 深渊「连续下潜」模拟
   ------------------------------------------------------------
   这是最接近真实游玩的一个：
     · 12 层 × 3 步，生命跨节点跨层连续，只有营火/胜利/通关才回
     · 打赢给金币/阅历，偶尔给牌；宝箱给遗物；营火回血或删牌
     · 敌人由 FX18.rollFoes 生成（跟游戏内同一套）
   跑 N 次，统计平均推进到第几层、通关率。
   贪心 AI 的水平大致相当于「不看牌面只会算数值」的新手玩家，
   所以它打到的层数可以当作难度下限参考。
*/
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 480, height: 700,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'sim18e' } });
  await win.loadFile(path.join('D:/WorkBuddy/farm-pet', 'index.html'));
  await wait(2200);

  const out = await win.webContents.executeJavaScript(`(function(){
    const CFG = DATA.FX18;
    const RELICS = DATA.ABYSS_RELICS || [];

    function relicMeta(ids){
      const b = { energy:0, draw:0, strength:0, damage:0, maxHp:0 };
      ids.forEach(id => {
        const r = RELICS.filter(x => x.id === id)[0];
        if (!r || !r.bonus) return;
        Object.keys(r.bonus).forEach(k => { b[k] = (b[k]||0) + r.bonus[k]; });
      });
      return b;
    }

    function fight(foes, deckIds, hp, maxHp, meta){
      const b = CardBattle.createBattle({ floor:1, rng:Math.random });
      const deck = deckIds.map(id => DATA.ABYSS.cardById[id]).filter(Boolean);
      CardBattle.setMetaGrowth({ weaponLevel:0, companionBonus:{},
        relicBonus:{ strength: meta.strength, damage: meta.damage },
        extraEnergy: meta.energy || 0, extraDraw: meta.draw || 0 });
      const r = b.startBattle(foes.map(f => ({ id:f.id, enemyId:f.enemyId, name:f.name,
        hp:f.hp, maxHp:f.maxHp, block:0, buffs:f.buffs||{}, intents:f.intents })),
        { floor:1, deck:deck, player:{ maxHp: maxHp, hp: hp }, handLimit:10 + (meta.draw||0) });
      if (!r || r.ok === false) return { win:false, hp:0, turns:0 };
      let guard = 0;
      while (guard++ < 60){
        const st = b.getState();
        if (st.result === 'WIN' || st.result === 'VICTORY') return { win:true, hp: st.player.hp, turns: st.turn };
        if (st.result === 'LOSE' || st.result === 'DEFEAT' || st.player.hp <= 0) return { win:false, hp:0, turns: st.turn };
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
              if (e.type === 'DAMAGE')        score += e.value * (low ? 0.7 : 1.15);
              if (e.type === 'MULTI_HIT')     score += (e.value||0) * (e.hits||2) * (low ? 0.7 : 1.15);
              if (e.type === 'DAMAGE_ALL')    score += e.value * liveEnt.length;
              if (e.type === 'BLOCK')         score += e.value * (low ? 1.5 : 0.85);
              if (e.type === 'HEAL')          score += e.value * (low ? 2.0 : 0.5);
              if (e.type === 'DRAW')          score += 6;
              if (e.type === 'ENERGY')        score += 7;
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
        b.endPlayerTurn();
      }
      return { win:false, hp:0, turns:-1, timeout:true };
    }

    /* 沿路捡的牌池：只取性价比过得去的，模拟玩家会做的选择 */
    const GOOD = ['shiv','heavyblow','guardstance','pierce','aegis','doubletap','warcry','regrowth','tally','venomcloud'];
    function pickCard(floor){
      const bank = GOOD.concat(floor > 6 ? ['soulrend','glassedge','mirrorstance'] : []);
      return bank[Math.floor(Math.random() * bank.length)];
    }

    function runOnce(){
      const start = DATA.FX18_DECKS[0].deck.slice();
      let deck = start.slice();
      let relics = [];
      let maxHp = CFG.hpBase + 60;            // 装备加成后大致 80 起步
      let maxHpAdj = 0;
      let hp = maxHp;
      let floorReached = 0;
      let nodesDone = 0;

      for (let f = 1; f <= 12; f++){
        floorReached = f;
        for (let step = 1; step <= CFG.nodesPerFloor; step++){
          const last = (step === CFG.nodesPerFloor);
          const kind = last ? (Math.random() < 0.34 ? 'elite' : 'guard') : 'battle';
          const meta = relicMeta(relics);
          const foes = FX18.rollFoes(f, kind);
          const r = fight(foes, deck, hp, maxHp, meta);
          if (!r.win) return { floor: floorReached, nodes: nodesDone, win:false };
          hp = Math.min(maxHp, r.hp);
          nodesDone++;
          /* 胜利回复 */
          const pct = last ? CFG.guardHealPct : CFG.winHealPct;
          hp = Math.min(maxHp, hp + Math.round(maxHp * pct));
          /* 奖励：偶尔加牌，偶尔加遗物 */
          if (Math.random() < 0.45 && deck.length < 22) deck.push(pickCard(f));
          if (last && Math.random() < 0.3 && relics.length < CFG.relicMax){
            const avail = RELICS.filter(x => relics.indexOf(x.id) < 0);
            if (avail.length){
              const rl = avail[Math.floor(Math.random() * avail.length)];
              relics.push(rl.id);
              const b = rl.bonus || {};
              if (b.maxHp){ maxHpAdj += b.maxHp; maxHp = Math.max(1, maxHp + b.maxHp); hp = Math.min(maxHp, hp + Math.max(0, b.maxHp)); }
            }
          }
          /* 中途营火（第 2 步有概率） */
          if (step === 2 && Math.random() < 0.5){
            hp = Math.min(maxHp, hp + Math.round(maxHp * CFG.restHealPct));
          }
        }
        /* 通关一层额外回血 */
        hp = Math.min(maxHp, hp + Math.round(maxHp * CFG.floorClearHealPct));
      }
      return { floor: 12, nodes: nodesDone, win: true };
    }

    const N = 30;
    const floors = [];
    let cleared = 0;
    const deaths = {};
    for (let i = 0; i < N; i++){
      const r = runOnce();
      floors.push(r.floor);
      if (r.win) cleared++;
      if (!r.win) deaths[r.floor] = (deaths[r.floor] || 0) + 1;
    }
    const avg = (floors.reduce((a,b)=>a+b,0) / N).toFixed(1);
    const sorted = floors.slice().sort((a,b)=>a-b);
    const deathStr = Object.keys(deaths).sort((a,b)=>a-b)
      .map(f => 'F' + f + '×' + deaths[f]).join(' ');
    return '连续下潜 ' + N + ' 次：通关 ' + cleared + ' 次（' + Math.round(cleared/N*100) + '%）'
      + '\\n平均推进到第 ' + avg + ' 层' + '（中位数 ' + sorted[Math.floor(N/2)] + '）'
      + '\\n阵亡分布：' + (deathStr || '无');
  })()`);

  console.log('\n===== FX1.8 深渊 · 连续下潜模拟（贪心 AI）=====');
  console.log(out);
  console.log('=================================================\n');
  app.exit(0);
}).catch(e => { console.error('FATAL', e); app.exit(1); });
