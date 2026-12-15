/* 打包版实机验证 FX2.0 补丁增量 + 本轮修复：只读，不写真实存档 */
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

  /* ★ 安全闸：脚本会临时改 coins/divas 并调 UI.renderWorld，
     那个函数内部 saveSoon 会在 600ms 后写盘。先掐断，收尾再原样写回。 */
  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__c21Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c21Snap };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return 'EX:' + e.message; } };
    const w = World.w();
    const origScene = w.scene;
    const coinsSnapshot = state.coins;
    const daySnapshot = state.day;
    const divasSnapshot = JSON.stringify(w.divas || null);
    const fx21Snapshot = JSON.stringify(w.fx21 || null);

    try {
      /* ===== 新文件真的进包了 ===== */
      const sheets = Array.from(document.styleSheets).map(s => s.href || '');
      ok('style21Loaded', sheets.some(h => h.indexOf('style21.css') >= 0), sheets.length);
      ok('style21ArtLoaded', sheets.some(h => h.indexOf('style21-art.css') >= 0));
      ok('fx21Mounted', typeof FX21 !== 'undefined' && typeof UI21 !== 'undefined' && typeof UI17 !== 'undefined');
      const F = S(() => FX21);
      ok('fx21Version', S(() => FX21.version) === '2.0.0-patch', S(() => FX21.version));

      /* ===== 深渊第七区 ===== */
      ok('maps7', DATA.MAPS.length === 9 && !!DATA.mapById('abyss'), DATA.MAPS.length);
      ok('mapSysGuard', S(() => (typeof MapSys !== 'undefined' && MapSys.def('abyss')) || null) === null);
      ok('floors12', S(() => FX21.floors().length) === 12, S(() => FX21.floors().length));
      ok('events50', S(() => FX21.eventCount()) === 50, S(() => FX21.eventCount()));
      ok('relics29', S(() => FX21.relicCount()) === 29, S(() => FX21.relicCount()));
      const newRl = S(() => DATA.ABYSS_RELICS.filter(r => r && r._fx21)) || [];
      ok('relicBonusAlive', newRl.length === 10 && newRl.every(r => r.bonus && Object.keys(r.bonus).length > 0),
         newRl.filter(r => !r.bonus || !Object.keys(r.bonus).length).map(r => r.id).join(','));
      ok('routes3', (S(() => FX21.routeOptions()) || []).length === 3);

      /* ===== 社区 / 彩蛋门 ===== */
      ok('homes35', (S(() => FX21.homes()) || []).length === 35, (S(() => FX21.homes()) || []).length);
      const vh = (S(() => FX21.visibleHomes()) || []).length;
      const locked = S(() => FX21.lockedEggNames()) || [];
      /* 玩家会真的解锁彩蛋，写死 29 / 6 会随存档进度误报。
         改成严格不变量：可见的家 + 未露面的名字 恒等于 homes 总数。 */
      let u = 0;
      try {
        const g = FX14.ensure();
        u = (DATA.FX14_NPCS || []).filter(n => g.unlocked && g.unlocked[n.id]).length;
      } catch(e){ u = 0; }
      ok('visibleHomes29PlusUnlocked', vh === 29 + u, vh + '/' + u);
      ok('lockedEggNames6MinusUnlocked', locked.length === 6 - u, locked.length + '/' + u);
      ok('homesInvariant', vh + locked.length === 35, vh + '+' + locked.length);
      const comHtml = S(() => UI.sceneRenderers.community()) || '';
      const leaked = locked.filter(n => comHtml.indexOf(n) >= 0);
      ok('communityNoEggNames', typeof comHtml === 'string' && comHtml.length > 0 && leaked.length === 0, leaked.join(','));

      /* ===== 引导 ===== */
      const tips = S(() => DATA.SX_TIPS) || [];
      ok('tips37', tips.length === 37, tips.length);
      ok('guideInPool', tips.filter(x => String(x.id).indexOf('g21_') === 0).length === 12);
      ok('guideBookNoDup', (() => {
        try { UI7.openGuide(); } catch(e){ return false; }
        const b = document.getElementById('pickerBody');
        const n = b ? b.querySelectorAll('.guide-row').length : -1;
        if (typeof hideSheets === 'function') hideSheets();
        return n === tips.length;
      })(), '攻略本行数与池子不一致');

      /* ===== 剧院：两套时钟 ===== */
      ok('divaDayKey', S(() => Diva.dayKey()) === ('d' + state.day), S(() => Diva.dayKey()));
      ok('bondDayDiva', S(() => FX15.bondDay('diva')) === S(() => Diva.dayKey()));
      ok('unlockStateShape', !!(S(() => Diva.unlockState('miku')) || {}).reasons);
      /* 内存造状态：天依 2 心 + 天数够 → 初音必须开演 */
      const need = S(() => (Diva.def('miku') || {}).unlock) || {};
      w.divas = w.divas || {};
      state.day = Math.max(2, Number(need.day) || 2);
      S(() => { Diva.rec('tianyi').hearts = 2; });
      ok('mikuUnlocked', S(() => Diva.unlocked('miku')) === true, JSON.stringify(S(() => Diva.unlockState('miku'))));
      const th = S(() => UI.sceneRenderers.theatre()) || '';
      ok('mikuInTheatre', typeof th === 'string' && th.indexOf('data-act="divaChat" data-id="miku"') >= 0);

      /* ===== HUD 数字必须跟着状态走 ===== */
      state.coins = 1234567; renderHUD();
      const n1 = (document.getElementById('coins') || {}).textContent;
      state.coins = 7654321; renderHUD();
      const n2 = (document.getElementById('coins') || {}).textContent;
      state.coins = coinsSnapshot; renderHUD();
      ok('hudNumberFollows', n1 === '1,234,567' && n2 === '7,654,321', n1 + ' / ' + n2);
      ok('hudNumberRestored', (document.getElementById('coins') || {}).textContent === FX.fmtNum(coinsSnapshot));

      /* ===== 还原 ===== */
      state.day = daySnapshot;
      w.divas = divasSnapshot ? JSON.parse(divasSnapshot) : w.divas;
      w.fx21 = fx21Snapshot ? JSON.parse(fx21Snapshot) : w.fx21;
      w.scene = origScene;
      UI.renderWorld(true);
      ok('stateRestored', JSON.stringify(w.divas || null) === divasSnapshot);
      ok('coinsRestored', state.coins === coinsSnapshot, state.coins + '/' + coinsSnapshot);
      out.dbg = { day: state.day, coins: state.coins, scene: origScene, homes: (S(() => FX21.homes()) || []).length };
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const out = res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 400)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  if (out.fail.length) out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('SAVE_SNAPSHOT', JSON.stringify(out.dbg));
  /* 收闸：把存档快照原样写回再 reload，同一同步块里完成 */
  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      /* lastTick 钉到当下，防 reload 后的离线补算白送天数（见 _pkgcheck23 注释） */
      if (window.__c21Snap !== null){
        var __o = JSON.parse(window.__c21Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c21Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c21Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
