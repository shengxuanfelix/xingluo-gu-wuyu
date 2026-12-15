/* 打包版实机验证 FX1.4：只读 UI / 数据，不写真实存档 */
const wait = ms => new Promise(r => setTimeout(r, ms));
const PORT = 9335;

async function target(){
  for (let i = 0; i < 40; i++){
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

  const expr = `(() => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    try {
      /* ===== 版本与静态资源 ===== */
      ok('title', document.title === '星洛谷狂想曲');
      ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX1.4');
      ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX1.4') >= 0);
      /* 顶层 const 不挂 window，但同一全局词法环境可直接 typeof 访问 */
      ok('allGlobals', typeof FX !== 'undefined' && typeof FX14 !== 'undefined' &&
        typeof UI10 !== 'undefined' && typeof Portrait14 !== 'undefined' && typeof CardBattle !== 'undefined');
      ok('kubejsCopied', typeof CardBattle !== 'undefined' && typeof CardBattle.createBattle === 'function');

      /* ===== 数据层（只读） ===== */
      ok('scenes24', DATA.SCENES.length === 24, DATA.SCENES.length);
      ok('abyssScene', !!DATA.SCENES.find(s => s.id === 'abyss'));
      ok('crops37', CROPS.length === 37 && !!CROP_MAP['orange']);
      ok('items397', ITEM_LIST.length === 397, ITEM_LIST.length);
      ok('collect308', DATA.collectTotal === 308, DATA.collectTotal);
      ok('dishes23', DATA.DISHES.length === 23, DATA.DISHES.length);
      ok('pets16', DATA.PETS.length === 16 && !!DATA.petById('hamster'));
      ok('divas8', DATA.DIVAS.length === 8, DATA.DIVAS.length);
      ok('songs33', DATA.SONG_TOTAL === 33, DATA.SONG_TOTAL);
      ok('npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
      ok('lore36', DATA.LORE_FRAGMENTS.length === 36);
      ok('gossipExtra25', DATA.SX_GOSSIPS_EXTRA.length === 25);
      ok('divaEvents48', DATA.DIVA_EVENTS_EXTRA.length === 48);
      ok('gossipSets6', DATA.GOSSIP_SETS.length === 6);
      ok('fxNpcs6', DATA.FX14_NPCS.length === 6);
      ok('cards14', DATA.ABYSS.cards.length === 14);
      ok('juSongs3', DATA.JU_SONGS.songs.length === 3);
      ok('juLyricExact', DATA.JU_SONGS.songs[0].lines.join('|') ===
        '若这个世界凋谢|我会守在你身边|用沉默坚决 对抗万语千言');
      ok('oldQuoteIntact', DATA.SX_GOSSIP_QUOTE ===
        '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧');

      /* ===== UI 层（只读 DOM / 纯渲染） ===== */
      ok('recordsBtn', !!document.getElementById('fx14RecordsBtn'));
      ok('abyssRenderer', typeof UI.sceneRenderers.abyss === 'function');
      ok('dinerHasNewFoods', UI.sceneRenderers.diner().indexOf('菜包') >= 0);
      ok('abyssPanel', UI.sceneRenderers.abyss().indexOf('开始下潜') >= 0);
      ok('recordsPanel', (() => { UI10.openRecords(); const t=$('pickerBody').innerText;
        hideSheets(); return t.indexOf('八卦图鉴')>=0 && t.indexOf('无名残页')>=0 && t.indexOf('回忆相册')>=0; })());
      ok('portraitRenders', Portrait14.svg('tianyi').indexOf('fx-portrait') >= 0);
      ok('portraits15', Portrait14.ids().length >= 14);
      ok('typewriterSafe', (() => { FX.say('x',['完整台词'],{}); const s=$('picker');
        const has=s.classList.contains('fx-running'); hideSheets(); return has; })());
      ok('fmtThousands', FX.fmtNum(1797) === '1,797');
      ok('sfxWrapped', Sound.play._fx14Wrapped === true);
      ok('weddingPatched', Wedding._fx14Patched === true);

      /* ===== 卡牌引擎（纯逻辑，不改存档） ===== */
      ok('engineSelfTest', (() => { try { return CardBattle.runSelfTest().ok === true; } catch(e){ return false; } })());
      ok('engineDamage', (() => { try {
        return CardBattle.calculateDamage({buffs:{STRENGTH:3},damageBonus:0},
          {buffs:{VULNERABLE:2},block:0}, 6).final === 13; } catch(e){ return false; } })());

      /* ===== 真实存档未被改动：只读快照 ===== */
      const f = FX14.ensure();
      out.dbg = { day:state.day, coins:state.coins,
        ring:World.inv('diva_ring'), caibaoGodSeen:!!f.caibaoGodSeen,
        orange95:!!f.orange95, yiluoSeen:!!f.yiluoSeen,
        abyssFloor:f.abyss.floor, battleActive:!!f.abyss.inBattle };
      ok('saveUntouched', f.abyss.inBattle !== true);
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true });
  const out = res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 400)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  if (out.fail.length) out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('SAVE_SNAPSHOT', JSON.stringify(out.dbg));
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
