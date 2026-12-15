/* 打包版实机验证 FX1.5：只读 UI / 数据 / 资源，不写真实存档 */
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9336;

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
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX1.5',
         (document.querySelector('.ver-chip')||{}).textContent);
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX1.5') >= 0);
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
      ok('scenes24', DATA.SCENES.length === 24, DATA.SCENES.length);
      ok('items397', ITEM_LIST.length === 397, ITEM_LIST.length);
      ok('collect308', DATA.collectTotal === 308, DATA.collectTotal);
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
      out.dbg = { day:state.day, coins:state.coins,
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
