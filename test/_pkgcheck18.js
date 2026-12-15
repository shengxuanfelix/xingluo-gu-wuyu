/* 打包版实机验证 FX1.8（深渊三段式流程 + 新卡/遗物/事件/流派）：只读 UI 与数据，不写真实存档 */
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9339;

async function target(){
  for (let i = 0; i < 60; i++){
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const list = await r.json();
      const p = list.find(t => t.type === 'page' && t.url.indexOf('index.html') >= 0)
             || list.find(t => t.type === 'page');
      if (p) return p;
    } catch(e){}
    await wait(500);
  }
  throw new Error('CDP target not ready');
}

(async () => {
  const t = await target();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  };
  const call = (method, params) => new Promise(res => {
    const id = ++seq; pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
  });

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const w = World.w();
    const origScene = w.scene;
    const fx18Snapshot = JSON.stringify(w.fx18 || null);
    /* 真实存档里可能正卡着一场未打完的深渊战斗（本机就是），
       以及一份 fx14.abyss 的战斗引用。先备份，再在内存里清干净，
       否则看到的是战斗面板而不是开始页。 */
    const fx14Snap = JSON.stringify((w.fx14 && w.fx14.abyss) || null);
    const html = (sc) => { w.scene = sc; UI.renderWorld(true); const el = document.querySelector('#page-world') || document.body; return el.textContent || ''; };
    try {
      /* ===== 版本与静态资源 ===== */
      ok('title', document.title === '星洛谷狂想曲');
      const chip = (document.querySelector('.ver-chip')||{}).textContent;
      ok('verChip', chip === 'FX1.8', chip);
      ok('helpVer', ((document.querySelector('.help-ver')||{}).textContent || '').indexOf('FX1.8') >= 0,
         (document.querySelector('.help-ver')||{}).textContent);
      ok('style18Loaded', Array.from(document.styleSheets).some(s => (s.href||'').indexOf('style18.css') >= 0));
      ok('allGlobals', typeof FX18 !== 'undefined' && typeof UI15 !== 'undefined' &&
        typeof FX14 !== 'undefined' && typeof FX15 !== 'undefined' &&
        typeof Portrait15 !== 'undefined' && typeof CardBattle !== 'undefined');

      /* style18 真的生效：岔路卡样式表命中 */
      const probe = document.createElement('div');
      probe.className = 'fx18-ch';
      document.body.appendChild(probe);
      const pc = getComputedStyle(probe);
      ok('style18Applied', pc.borderRadius !== '' && pc.display !== 'inline', pc.display + '/' + pc.borderRadius);
      probe.remove();

      /* ===== 数据层（只读） ===== */
      ok('dataCards34', DATA.ABYSS.cards.length === 34, DATA.ABYSS.cards.length);
      ok('cardIndex34', Object.keys(DATA.ABYSS.cardById || {}).length === 34,
         Object.keys(DATA.ABYSS.cardById || {}).length);
      ok('dataRelics13', DATA.ABYSS_RELICS.length === 13, DATA.ABYSS_RELICS.length);
      ok('dataEvents18', DATA.ABYSS_EVENTS.length === 18, DATA.ABYSS_EVENTS.length);
      ok('dataDecks4', DATA.FX18_DECKS.length === 4, DATA.FX18_DECKS.length);
      ok('cfgNodes3', DATA.FX18.nodesPerFloor === 3, DATA.FX18.nodesPerFloor);
      ok('multiHitNoTimes', DATA.ABYSS.cards.every(c => (c.effects||[])
        .every(e => e.type !== 'MULTI_HIT' || (e.hits && !e.times))));
      ok('relicIdsExist', DATA.ABYSS_RELICS.every(r => !!r.id && !!r.bonus));
      ok('eventEffectsWhitelist', DATA.ABYSS_EVENTS.every(ev => (ev.opts||[]).every(o =>
        (o.eff||[]).concat(o.effWithPartner||[]).every(e =>
          ['hp','hpPct','maxHp','coins','exp','card','relic','remove','item','temp'].indexOf(e.k) >= 0))));

      /* ===== 规则层 API ===== */
      ['beginRun','genChoices','makeChoice','pick','enterBattle','resolveEvent','restAct',
       'treasureOpen','rollFoes','poolFor','isBossLike','scaleEnemy','finishRun','cfg','floors'
      ].forEach(k => ok('api_' + k, typeof FX18[k] === 'function'));
      ok('cfgValues', FX18.cfg().winHealPct === 0.08 && FX18.cfg().restHealPct === 0.32 &&
        FX18.cfg().guardHealPct === 0.18 && FX18.cfg().floorClearHealPct === 0.22,
        JSON.stringify({ w:FX18.cfg().winHealPct, r:FX18.cfg().restHealPct }));

      /* ===== 敌人生成（纯读，随机） ===== */
      const f11 = FX18.rollFoes(11, 'battle');
      ok('f11NotEchoRat', f11.length > 0 && f11.every(e => e.name.indexOf('回声鼠') < 0),
         f11.map(e => e.name).join(','));
      const f12n = FX18.rollFoes(12, 'battle');
      ok('f12NormalNoBoss', f12n.every(e => !FX18.isBossLike(
        (DATA.ABYSS.enemies||[]).filter(x => x.id === e.enemyId)[0])), f12n.map(e => e.name).join(','));
      const hp1 = FX18.rollFoes(1, 'battle')[0].maxHp;
      const hp10 = FX18.rollFoes(10, 'battle')[0].maxHp;
      ok('hpCurveUp', hp10 > hp1, hp1 + ' -> ' + hp10);

      /* ===== 岔路标题：同名双敌人不该写成「X、X」 ===== */
      const origRoll = FX18.rollFoes;
      FX18.rollFoes = () => ([
        { id:'a', enemyId:'x', name:'守钟人', emoji:'🔔', hp:40, maxHp:40, block:0, buffs:{}, intents:[] },
        { id:'b', enemyId:'x', name:'守钟人', emoji:'🔔', hp:40, maxHp:40, block:0, buffs:{}, intents:[] }
      ]);
      const dupTitle = FX18.makeChoice('battle', 6).title;
      FX18.rollFoes = origRoll;
      ok('dupFoeTitle', dupTitle === '守钟人 ×2', dupTitle);

      /* ===== 深渊界面（在真实存档上临时造一个只读视图，之后原样还原） ===== */
      try { World.unlockScene('abyss'); } catch(e){}
      /* 清掉可能存在的战斗引用，让 prepHTML 走「开始页」分支 */
      w.fx14 = w.fx14 || {};
      w.fx14.abyss = w.fx14.abyss || {};
      w.fx14.abyss.inBattle = false;
      w.fx14.abyss.battle = null;
      w.fx18 = null;
      const startTxt = html('abyss');
      ok('abyssRenders', startTxt.indexOf('谷底深渊') >= 0);
      ok('startHasGo', startTxt.indexOf('从这里下去') >= 0 || startTxt.indexOf('还没开放') >= 0);
      ok('startShowsDecks', startTxt.indexOf('均衡') >= 0 && startTxt.indexOf('攻势') >= 0 &&
        startTxt.indexOf('守势') >= 0 && startTxt.indexOf('毒流') >= 0);
      /* 注意：这段代码是塞进 Node 的模板字符串传给浏览器的，
         正则里的 \s 会被模板字符串吃掉（变成 s），所以这里不用正则。 */
      ok('startShowsHealRule', startTxt.indexOf('每场小胜回 8') >= 0 && startTxt.indexOf('营火回 32') >= 0,
         (startTxt.match(/每场小胜[^。]*。/) || [''])[0]);

      /* 造岔路：只在内存里，出块之后整体还原 */
      FX18.beginRun();
      FX18.run().step = 2;
      FX18.run().choices = [FX18.makeChoice('battle', 5), FX18.makeChoice('event', 5)];
      const forkTxt = html('abyss');
      ok('forkRenders', forkTxt.indexOf('这一步怎么走') >= 0);
      ok('forkTwoCards', document.querySelectorAll('.fx18-ch').length === 2,
         document.querySelectorAll('.fx18-ch').length);
      ok('forkDots3', document.querySelectorAll('.fx18-dot').length === 3,
         document.querySelectorAll('.fx18-dot').length);
      const stTxt = (document.querySelector('.fx18-status-t')||{}).textContent || '';
      ok('statusNoFloorDup', stTxt.indexOf('层') < 0, stTxt);
      ok('headIsFlexRow', (() => {
        const h = document.querySelector('.scene-head-inner');
        return h ? getComputedStyle(h).display === 'flex' : false;
      })());
      ok('retreatBtn', ((document.querySelector('.fx18-retreat')||{}).textContent || '').indexOf('撤退') >= 0);

      /* 战斗 HUD：进一场第 6 层战斗（内存态，随后还原） */
      FX18.run().choices = [FX18.makeChoice('battle', 6)];
      FX18.pick(0);
      html('abyss');
      ok('battleHud', !!document.querySelector('.fx17-hud'));
      ok('hudHasStep', ((document.querySelector('.fx18-hud-step')||{}).textContent || '').indexOf('/3 段') >= 0,
         (document.querySelector('.fx18-hud-step')||{}).textContent);
      ok('meBarGreen', !!document.querySelector('.fx17-me .fx17-hp'));
      ok('battleFoes', document.querySelectorAll('.fx17-foe').length >= 1,
         document.querySelectorAll('.fx17-foe').length);

      /* ===== 场景可达性：深渊在「全部场景」里 ===== */
      const groups = UI5.atlasGroups();
      const flat = groups.reduce((a, g) => a.concat(g.ids || g.items || []), []);
      ok('atlasHasAbyss', flat.indexOf('abyss') >= 0, flat.length);
      ok('atlasCoversAll', new Set(flat).size >= 25, new Set(flat).size);

      /* ===== 立绘仍然可用 ===== */
      const ids = Portrait15.ids();
      ok('portraitIds16', ids.length === 16, ids.length);
      const loadOne = (id) => new Promise(res => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth > 0);
        im.onerror = () => res(false);
        im.src = Portrait15.images[id];
        setTimeout(() => res(false), 5000);
      });
      const loaded = await Promise.all(ids.map(loadOne));
      ok('allPortraitsPackaged', loaded.every(Boolean), ids.filter((id, i) => !loaded[i]).join(','));
      const dv = document.createElement('span'); dv.className = 'dva';
      const pim = document.createElement('img'); pim.className = 'dva-img is-ready';
      dv.appendChild(pim); document.body.appendChild(dv);
      ok('portraitOpaque', getComputedStyle(pim).opacity === '1');
      dv.remove();

      /* ===== 卡牌引擎自检 ===== */
      ok('engineSelfTest', (() => { try { return CardBattle.runSelfTest().ok === true; } catch(e){ return false; } })());

      /* ===== 横向溢出 ===== */
      const de = document.documentElement;
      ok('noHOverflow', de.scrollWidth <= de.clientWidth + 1, de.scrollWidth + '>' + de.clientWidth);

      /* ===== 还原：内存态回到原位，绝不写存档 ===== */
      w.fx18 = fx18Snapshot ? JSON.parse(fx18Snapshot) : null;
      w.fx14.abyss = fx14Snap ? JSON.parse(fx14Snap) : w.fx14.abyss;
      w.scene = origScene;
      UI.renderWorld(true);
      ok('stateRestored', JSON.stringify(w.fx18 || null) === fx18Snapshot);
      ok('battleStateRestored',
        (!!(w.fx14.abyss && w.fx14.abyss.inBattle)) === !!(fx14Snap && JSON.parse(fx14Snap).inBattle));
      out.dbg = { day: state.day, coins: state.coins, scene: origScene,
        hadFx18: fx18Snapshot !== 'null',
        battleRestored: !!(w.fx14.abyss && w.fx14.abyss.inBattle),
        abyssFloor: (w.fx14.abyss || {}).floor };
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const out = res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 400)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  if (out.fail.length) out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('SAVE_SNAPSHOT', JSON.stringify(out.dbg));
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
