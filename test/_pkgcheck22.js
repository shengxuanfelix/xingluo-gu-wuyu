/* =========================================================
   _pkgcheck22.js —— 打包版实机校验 FX2.1
   ---------------------------------------------------------
   · 只读为主：全部在内存里造状态，测完还原。
   · ★ 安全闸：UI.renderWorld 会触发 saveSoon，600ms 后写真实存档。
     所以先掐断 save / saveSoon，收尾同一同步块写回 localStorage 快照并 reload。
   · 前置：打包版 exe 以 --remote-debugging-port=9339 后台运行。
   ========================================================= */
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

  /* ★ 安全闸：先掐写盘 */
  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__c22Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c22Snap, len: (window.__c22Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return 'EX:' + e.message; } };
    const w = World.w();
    const snapScene = w.scene, snapTab = UI.tab;
    const snapFx18 = JSON.stringify(w.fx18 || null);
    const snapFx22 = JSON.stringify(w.fx22 || null);
    const snapFx14 = JSON.stringify((w.fx14 && w.fx14.abyss) || null);
    try {
      /* ===== 0. 文件真的进包了 ===== */
      const sheets = Array.from(document.styleSheets).map(s => s.href || '');
      ok('style22Loaded', sheets.some(h => h.indexOf('style22.css') >= 0), sheets.length);
      ok('fx22Mounted', typeof FX22 !== 'undefined' && typeof UI22 !== 'undefined');
      ok('version', S(() => FX22.version) === '2.1.0', S(() => FX22.version));
      ok('pkgVersion', document.querySelector('.ver-chip') ? document.querySelector('.ver-chip').textContent === 'FX5.2'
          : false, (document.querySelector('.ver-chip')||{}).textContent);

      /* ===== 1. 数据契约 ===== */
      ok('routes4', (S(() => FX22.routes()) || []).length === 4, (S(() => FX22.routes()) || []).length);
      ok('pacts5', (S(() => FX22.pacts()) || []).length === 5);
      ok('ranks6', (S(() => FX22.ranks()) || []).length === 6);
      ok('starterRelics2', (S(() => FX22.cfg('FX22_STARTER_RELICS')) || []).length === 2);
      ok('dailyFloors8', S(() => FX22.dailyFloors()) === 8, S(() => FX22.dailyFloors()));
      ok('wrappedGe17', (S(() => FX22._wrapped.length) || 0) >= 17, S(() => FX22._wrapped.length));

      /* ===== 2. 路线真的改规则 ===== */
      FX22.ensure();
      const saveRoute = w.fx22.route;
      const baseNodes = FX18.nodesPerFloor();
      FX22.setRoute('steady'); const nSteady = FX18.nodesPerFloor();
      FX22.setRoute('deep');   const nDeep = FX18.nodesPerFloor();
      FX22.setRoute(saveRoute);
      ok('nodeSteady4', nSteady === 4, nSteady + '/' + baseNodes);
      ok('nodeDeep2', nDeep === 2, nDeep);
      ok('nodeRestored', FX18.nodesPerFloor() === baseNodes, FX18.nodesPerFloor() + '/' + baseNodes);

      /* ===== 3. 血量夹紧（FX1.9 遗留 bug）===== */
      const r = FX18.ensure();
      const mx = FX18.maxHp();
      r.hp = mx + 999;
      const fixed = FX22.normalize();
      ok('hpClamped', r.hp === mx, r.hp + '/' + mx + ' fixed=' + fixed);
      r.hp = -5;
      FX22.normalize();
      ok('hpNonNegative', r.hp >= 0, r.hp);
      r.hp = mx;

      /* ===== 4. 旧物从 vault 里挑，不混六件 ===== */
      const vaultBak = (w.fx22.vault || []).slice();
      w.fx22.vault = ['fx21_relic_chalk'];
      w.fx22.relic = '';
      const opts = S(() => FX22.relicOptions()) || [];
      ok('carryFromVault', opts.length === 1 && opts[0].id === 'fx21_relic_chalk', JSON.stringify(opts.map(x=>x.id)));
      ok('carryNotInSix', (S(() => FX18.relicList()) || []).length === (r.relics || []).length,
         'relicList=' + (S(() => FX18.relicList()) || []).length + ' relics=' + (r.relics || []).length);
      w.fx22.vault = vaultBak;
      w.fx22.relic = '';

      /* ===== 5. 声望 ===== */
      const ptsBak = w.fx22.rank.pts;
      w.fx22.rank.pts = 0;   const lv0 = FX22.rankLv();
      w.fx22.rank.pts = 70;  const lv1 = FX22.rankLv();
      w.fx22.rank.pts = 999; const lv2 = FX22.rankLv();
      w.fx22.rank.pts = ptsBak;
      ok('rankLv1', lv0 === 1, lv0);
      ok('rankLvRises', lv1 === 3, lv1);
      ok('rankLvMax6', lv2 === 6, lv2);

      /* ===== 6. 今日深渊：固定种子 + 进出还原 ===== */
      const s1 = S(() => FX22.dailySeed(20260101));
      const s2 = S(() => FX22.dailySeed(20260101));
      const s3 = S(() => FX22.dailySeed(20260102));
      ok('dailySeedStable', s1 === s2 && s1 !== s3, s1 + '/' + s2 + '/' + s3);
      const floorBak = w.fx14.abyss.floor;
      const enter = S(() => FX22.dailyEnter()) || {};
      const inDaily = !!w.fx22.daily.active && w.fx14.abyss.floor === 1;
      const exits = S(() => FX22.dailyExit()) || {};
      ok('dailyRoundTrip', enter.ok === true && inDaily && exits.ok === true && w.fx14.abyss.floor === floorBak,
         JSON.stringify({ enter:enter.ok, inDaily:inDaily, exit:exits.ok, floor:w.fx14.abyss.floor, bak:floorBak }));

      /* ===== 7. 界面：准备页 ===== */
      w.story = w.story || {}; w.story.chapter = 3; w.story.pending = null;
      w.unlockedScenes = DATA.SCENES.map(s => s.id);
      w.scene = 'abyss'; UI.tab = 'world';
      try { hideSheets(); } catch(e){}
      document.body.classList.add('tw-done');
      FX18.ensure().active = false;
      let rerr = '';
      try { UI.renderWorld(true); } catch(e){ rerr = e.message; }
      const body = (document.getElementById('sceneBody') || {}).innerHTML || '';
      ok('renderNoThrow', rerr === '', rerr);
      ok('prepCard', body.indexOf('fx22-prep') >= 0);
      ok('prepRouteBtn', body.indexOf('data-act="fx22Route"') >= 0);
      ok('prepCarryBtn', body.indexOf('data-act="fx22Carry"') >= 0);
      ok('prepPactBtn', body.indexOf('data-act="fx22Pact"') >= 0);
      ok('prepDailyBtn', body.indexOf('data-act="fx22Daily"') >= 0);
      ok('prepRankCard', body.indexOf('fx22-rank') >= 0);
      ok('oldRouteCardGone', body.indexOf('fx21ChooseRoute') < 0);
      ok('regionCardPresent', body.indexOf('第七处') >= 0);
      const acts = ['fx22Route','fx22Carry','fx22Pact','fx22Daily'];
      ok('actionsRegistered', acts.every(a => typeof UI.actions[a] === 'function'),
         acts.filter(a => typeof UI.actions[a] !== 'function').join(','));

      /* 下潜中：规则条 + 圆点跟着路线 */
      FX22.setRoute('steady');
      r.active = true; r.step = 1; r.choices = FX18.genChoices();
      try { UI.renderWorld(true); } catch(e){}
      const fork = (document.getElementById('sceneBody') || {}).innerHTML || '';
      ok('runBar', fork.indexOf('fx22-runbar') >= 0);
      ok('dotsMatchRoute', (fork.match(/fx18-dot/g) || []).length === FX18.nodesPerFloor(),
         (fork.match(/fx18-dot/g) || []).length + '/' + FX18.nodesPerFloor());
      ok('regionCardHiddenInRun', fork.indexOf('fx21-region-card') < 0);
      r.active = false; r.step = 1; r.choices = [];
      FX22.setRoute(saveRoute);

      out.dbg = { nodes: baseNodes, route: w.fx22.route, vault: (w.fx22.vault||[]).length,
                  sheets: sheets.length, wrapped: S(() => FX22._wrapped.length) };

      /* ===== 还原 ===== */
      w.scene = snapScene; UI.tab = snapTab;
      w.fx18 = snapFx18 ? JSON.parse(snapFx18) : w.fx18;
      w.fx22 = snapFx22 ? JSON.parse(snapFx22) : w.fx22;
      if (snapFx18) w.fx18.active = false;
      if (w.fx14 && w.fx14.abyss && snapFx14){
        const a = JSON.parse(snapFx14);
        Object.keys(a).forEach(k => { if (k !== 'battle') w.fx14.abyss[k] = a[k]; });
      }
      w.fx14.abyss.inBattle = false; w.fx14.abyss.battle = null;
      try { UI.renderWorld(true); } catch(e){}
      out.dbg.after = { route: w.fx22 && w.fx22.route, floor: w.fx14.abyss.floor,
                        hp: w.fx18 && w.fx18.hp, active: w.fx18 && w.fx18.active };
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const out = res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 500)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG', JSON.stringify(out.dbg));

  /* 收闸：存档原样写回 + reload（同一同步块，中间不跑 timer） */
  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      /* lastTick 钉到当下，防 reload 后的离线补算白送天数（见 _pkgcheck23 注释） */
      if (window.__c22Snap !== null){
        var __o = JSON.parse(window.__c22Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c22Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c22Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);

  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
