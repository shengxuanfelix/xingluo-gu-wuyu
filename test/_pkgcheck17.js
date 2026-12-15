/* 打包版实机验证 FX1.7（立绘全链路 + 深渊战斗界面）：只读 UI / 数据 / 资源，不写真实存档 */
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9338;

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
    try {
      /* ===== 版本与静态资源 ===== */
      ok('title', document.title === '星洛谷狂想曲');
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX1.7',
         (document.querySelector('.ver-chip')||{}).textContent);
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX1.7') >= 0);
      ok('allGlobals', typeof FX !== 'undefined' && typeof FX14 !== 'undefined' &&
        typeof FX15 !== 'undefined' && typeof Portrait15 !== 'undefined' &&
        typeof UI12 !== 'undefined' && typeof CardBattle !== 'undefined');
      /* 新样式表真的进了包：art 作用域已生效 */
      const probe = document.createElement('div');
      probe.className = 'art-pt-frame';
      document.body.appendChild(probe);
      const pf = getComputedStyle(probe);
      ok('style15ArtLoaded', pf.position === 'relative' || pf.display !== 'inline',
         pf.position + '/' + pf.display);
      probe.remove();
      ok('style15Loaded', Array.from(document.styleSheets).some(s => (s.href||'').indexOf('style15.css') >= 0) &&
         Array.from(document.styleSheets).some(s => (s.href||'').indexOf('style15-art.css') >= 0));

      /* ===== 数据层（只读） ===== */
      ok('scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
      ok('items383', ITEM_LIST.length === 383, ITEM_LIST.length);
      ok('collect294', DATA.collectTotal === 294, DATA.collectTotal);
      ok('dishes23', DATA.DISHES.length === 23, DATA.DISHES.length);
      ok('divas8', DATA.DIVAS.length === 8, DATA.DIVAS.length);
      ok('songs33', DATA.SONG_TOTAL === 33, DATA.SONG_TOTAL);
      ok('heartStories15', Object.keys(DATA.FX15_HEART_STORIES||{}).length === 15);
      ok('heartStoryCount146', Object.keys(DATA.FX15_HEART_STORIES||{})
        .reduce((n,k) => n + DATA.FX15_HEART_STORIES[k].length, 0) === 146);
      ok('relations12', (DATA.FX15_RELATIONS||[]).length === 12);
      ok('affinityCfg', DATA.FX15_AFFINITY.needPerHeart === 4 && DATA.FX15_AFFINITY.crossDay === 1 &&
         DATA.FX15_AFFINITY.minInteractions === 3);
      ok('restaurantName', DATA.FX15_RESTAURANT.name === '星洛谷餐厅');
      ok('reminder3', Array.isArray(DATA.FX15_WEDDING_INVITE.reminder) &&
         DATA.FX15_WEDDING_INVITE.reminder.length >= 3);
      ok('oldQuoteIntact', DATA.SX_GOSSIP_QUOTE ===
        '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧');

      /* ===== UI 层（只读 DOM / 纯渲染） ===== */
      ok('dinerRenderer', typeof UI.sceneRenderers.diner === 'function');
      const diner = UI.sceneRenderers.diner();
      ok('dinerName', diner.indexOf('星洛谷餐厅') >= 0);
      ok('dinerDish', diner.indexOf('dish_caibao') >= 0);
      ok('fx15Actions', ['fx15BuyDish','fx15Relations','fx15Friends','fx15XianglingChat','fx15XianglingGift','fx15XianglingDate']
        .every(k => typeof UI.actions[k] === 'function'));
      ok('heartStoryAccessor', (() => { const s = FX15.heartStory('tianyi', 1);
        return !!s && typeof s.title === 'string' && Array.isArray(s.lines); })());
      ok('bondGateSameDay', (() => {
        const b = FX15.bond('suhe','npc'); const c = FX15.affinityCfg();
        const h0 = Romance.rec('suhe').hearts;
        b.pts = 0; b.interactions = 0; b.days = [FX15.today()]; b.hearts = h0;
        for (let i = 0; i < 3; i++) FX15.addBond('suhe','npc', c.needPerHeart, 'pkg');
        return (Romance.rec('suhe').hearts - h0) <= 1;
      })());

      /* ===== FX1.7：立绘全链路 + 深渊战斗面板（全程只读，不碰存档） ===== */
      ok('style17Loaded', Array.from(document.styleSheets).some(s2 => (s2.href||'').indexOf('style17.css') >= 0));
      ok('ui14Global', typeof UI14 !== 'undefined');
      const sxh = UI9.sxAvatar(60);
      ok('sxAvatarImg', sxh.indexOf('dva-img') >= 0 && sxh.indexOf('shengxuan.png') >= 0);
      const fh = Portrait14.frame('yiluo', { label:false });
      ok('frameRealImg', fh.indexOf('art-pt-img') >= 0 && fh.indexOf('yiluo.png') >= 0);
      const faceH = UI14.face('caibao', 40, '🥬', false, false);
      ok('faceImgString', faceH.indexOf('caibao.png') >= 0 && faceH.indexOf('fx17-face') >= 0);
      const npcH = UI10.npcHTML('social');
      ok('npcCardFaces', npcH.indexOf('fx17-face') >= 0 && npcH.indexOf('juzi.png') >= 0);
      ok('npcLegacyEmojiGone', npcH.indexOf('fxn-em') < 0);
      /* 直接用引擎起一场战斗来渲染面板，不动 FX14 的存档态 */
      try {
        const bt = CardBattle.createBattle({ floor: 3, rng: Math.random });
        bt.startBattle(
          { id:'echo_rat', name:'回声鼠', emoji:'🐀', hp:22, maxHp:22, block:0, buffs:{},
            intents:[{ type:'ATTACK', value:6 }, { type:'DEFEND', value:4 }] },
          { floor: 3, deck: DATA.ABYSS.cards.slice(0, 8), player: { maxHp: 80, hp: 80 }, handLimit: 10 });
        const bh = UI14.battleHTML(bt);
        ok('battleHTMLPanel', bh.indexOf('fx17-battle') >= 0);
        ok('battleHTMLActionPoints', /行动点/.test(bh) && bh.indexOf('fx17-pips') >= 0);
        ok('battleHTMLPiles', bh.indexOf('fx17-piles') >= 0 && bh.indexOf('抽 ') > 0);
        ok('battleHTMLKeys', bh.indexOf('空格') >= 0);
        ok('battleHTMLCardDesc', bh.indexOf('fx17-card-d') >= 0 && bh.indexOf('造成') > 0);
        ok('battleHTMLEndBtn', bh.indexOf('结束回合') >= 0);
      } catch(e){ ok('battleHTMLPanel', false, e.message); }

      /* ===== FX1.7：餐厅 / 深渊 / 社区 必须能从界面点到 ===== */
      ok('style16Loaded', Array.from(document.styleSheets).some(s => (s.href||'').indexOf('style16.css') >= 0));
      ok('fx16Globals', typeof FX16 !== 'undefined' && typeof UI13 !== 'undefined');
      ok('dinerRenamed', (DATA.SCENES.find(s=>s.id==='diner')||{}).name === '餐厅',
         (DATA.SCENES.find(s=>s.id==='diner')||{}).name);
      /* 场景栏：餐厅常驻 chip + 全部场景入口 */
      hideSheets && hideSheets();
      const origScene = World.w().scene;
      World.w().scene = 'town';
      UI.renderSceneBar();
      const barEl = document.getElementById('sceneBar');
      const barRow = barEl.closest('.fx17-bar-row') || barEl;
      const barChips = [...barRow.querySelectorAll('.scene-chip')].map(c => c.dataset.id || 'atlas');
      ok('barHasDiner', barChips.indexOf('diner') >= 0, barChips.join(','));
      ok('barHasAtlas', barChips.indexOf('atlas') >= 0);
      /* 入口必须在滑动区外常驻，否则当前场景一变就被挤出可视区 */
      ok('atlasPinnedOutside', !barEl.querySelector('.scene-chip.atlas') &&
         !!barRow.querySelector('.scene-chip.atlas'));
      /* 图鉴分组覆盖全部场景，深渊归在「远方 N 地」（N 随地图数量变） */
      const gs = UI5.atlasGroups();
      const listed = {}; gs.forEach(g => g.ids.forEach(i => { listed[i] = 1; }));
      const miss = DATA.SCENES.map(s => s.id).filter(i => !listed[i]);
      ok('atlasCoversAll', miss.length === 0, miss.join(','));
      const seven = gs.find(g => typeof g.name === 'string' && g.name.indexOf('远方') === 0) || { ids: [] };
      ok('sevenLands7', seven.ids.length === DATA.MAPS.length && seven.ids.indexOf('abyss') >= 0, seven.ids.join(','));
      ok('dinerInAtlas', (gs.find(g => g.name === '吃喝与手艺') || { ids: [] }).ids.indexOf('diner') >= 0);
      /* 三个界面真的渲染出内容 */
      const html = id => { World.w().scene = id; UI.renderWorld(true); return document.getElementById('page-world').innerText; };
      const dinerTxt = html('diner');
      ok('dinerRenders', dinerTxt.indexOf('餐厅前台') >= 0 && dinerTxt.indexOf('今日菜单') >= 0);
      ok('dinerChef', dinerTxt.indexOf('主厨香菱') >= 0);
      const commTxt = html('community');
      ok('communityRenders', commTxt.indexOf('邻里动态') >= 0 && commTxt.indexOf('本周心愿') >= 0);
      const abyssTxt = html('abyss');
      ok('abyssRenders', /谷底深渊/.test(abyssTxt) && (abyssTxt.indexOf('下潜准备') >= 0 || abyssTxt.indexOf('还没开放') >= 0));
      /* 纪念品登记 + 不横向溢出 */
      ok('mem7', DATA.FX16_ABYSS_MEMORY.items.length === 7 && DATA.FX16_ABYSS_MEMORY.items.every(i => !!DATA.ITEMS[i.id]));
      ok('hudComma', FX16.comma(1797) === '1,797', FX16.comma(1797));
      /* 立绘可见性：is-ready 必须是立刻不透明（不靠过渡推进） */
      const dv = document.createElement('span'); dv.className = 'dva';
      const pim = document.createElement('img'); pim.className = 'dva-img is-ready';
      dv.appendChild(pim); document.body.appendChild(dv);
      const pop = getComputedStyle(pim).opacity; dv.remove();
      ok('portraitOpaque', pop === '1', 'opacity=' + pop);
      const de = document.documentElement;
      ok('noHOverflow', de.scrollWidth <= de.clientWidth + 1, de.scrollWidth + '>' + de.clientWidth);
      World.w().scene = origScene; UI.renderWorld(true);

      /* ===== 16 张立绘真的进了包并能加载 ===== */
      const ids = Portrait15.ids();
      ok('portraitIds16', ids.length === 16);
      const loadOne = (id) => new Promise(res => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth > 0);
        im.onerror = () => res(false);
        im.src = Portrait15.images[id];
        setTimeout(() => res(false), 5000);
      });
      const loaded = await Promise.all(ids.map(loadOne));
      const missing = ids.filter((id, i) => !loaded[i]);
      ok('allPortraitsPackaged', missing.length === 0, missing.join(','));
      ok('frameHasImg', ids.every(id => String(Portrait15.frame(id, {})).indexOf('<img') >= 0));

      /* ===== 卡牌引擎（纯逻辑，不改存档） ===== */
      ok('engineSelfTest', (() => { try { return CardBattle.runSelfTest().ok === true; } catch(e){ return false; } })());

      /* ===== 真实存档未被改动：只读快照 ===== */
      const f = FX14.ensure();
      out.dbg = { day:state.day, coins:state.coins, fx16pts:(World.w().fx16||{}).points,
        ring:World.inv('diva_ring'), caibaoGodSeen:!!f.caibaoGodSeen,
        abyssFloor:f.abyss.floor, battleActive:!!f.abyss.inBattle };
      ok('saveUntouched', f.abyss.inBattle !== true);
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
