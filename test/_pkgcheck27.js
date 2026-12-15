/* =========================================================
   _pkgcheck27.js —— 打包版实机校验 FX2.6「第二天，人来敲门」
   ---------------------------------------------------------
   · 全部在内存里造状态，测完还原。
   · ★ 安全闸：掐断 save / saveSoon / World.save；收尾同一同步块
     写回 localStorage 快照 + lastTick 钉当下 + reload。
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

  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__c27Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c27Snap, len: (window.__c27Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = fn => { try { const v=fn(); return (v===undefined||v===null)?null:v; } catch(e){ return 'EX:'+e.message; } };
    const J = v => { try { return JSON.stringify(v); } catch(e){ return null; } };

    const w = World.w();
    const snapF23 = J(w.fx23 || null);
    const snapF27 = J(w.fx27 || null);
    const snapScene = w.scene, snapDay = state.day, snapTab = UI.tab;

    try {
      /* ---- 0 版本 / 挂载 ---- */
      const chip = S(() => (document.querySelector('.ver-chip')||{}).textContent);
      ok('pkgChip', chip === 'FX5.2', chip);
      const sheets = Array.prototype.slice.call(document.querySelectorAll('link[rel=stylesheet]'))
        .map(x => x.getAttribute('href') || '');
      ok('style27Order', sheets.indexOf('style27.css') >= 0 &&
         sheets.indexOf('style27.css') < sheets.indexOf('style31.css'), sheets.slice(-4));
      ok('fx27Mounted', typeof FX27 !== 'undefined' && typeof UI27 !== 'undefined');
      ok('fx27Version', S(() => DATA.FX27_VERSION) === '2.6.0', S(() => DATA.FX27_VERSION));
      ok('fx26VersionKept', S(() => DATA.FX26_VERSION) === '2.5.0', S(() => DATA.FX26_VERSION));
      ok('fx25VersionKept', S(() => DATA.FX25_VERSION) === '2.4.0', S(() => DATA.FX25_VERSION));
      ok('fx24VersionKept', S(() => DATA.FX24_VERSION) === '2.3.0', S(() => DATA.FX24_VERSION));

      /* ---- 1 包装层没跑偏 ---- */
      ok('dayGateWrapped', !!(FX23.dayGate && FX23.dayGate._fx27Wrapped));
      ok('rollDoorsUntouched', !(FX23.rollDoors && FX23.rollDoors._fx27Wrapped));
      ok('fx26PatchesKept', !!(UI10.drain && UI10.drain._fx26Wrapped));
      ok('fx25PatchesKept', !!(FX14.toastEvent && FX14.toastEvent._fx25Wrapped));
      ['fx27Meet','fx27Decline','fx27Later','fx27Open'].forEach(k =>
        ok('action.' + k, !!(UI.actions && typeof UI.actions[k] === 'function'), k));

      /* ---- 2 造一个「过夜约定」，跨天不许自动爽约 ---- */
      try { UI27.hideLayer(); hideSheets(); } catch(e){}
      try { UI10._queue.length = 0; UI10._showing = false; } catch(e){}
      const f = FX23.ensure();
      f.note = null;
      f.promise = { id:'lewis', kind:'npc', day: state.day - 1, tplId:'t', place:'' };
      f.missed = {}; f.seen = {};
      f.stats = { notes:0, promises:1, outings:0, missed:0 };
      const g = FX27.ensure();
      g.deferred = false; g.deferredDay = 0;
      FX23._rolledDay = -1; FX23._rolling = false;
      FX23.dayGate();
      ok('promiseKept', !!f.promise && f.promise.id === 'lewis', J(f.promise));
      ok('noAutoMissed', f.stats.missed === 0 && Object.keys(f.missed).length === 0,
         J({ s:f.stats.missed, m:f.missed }));
      const visit = FX27.nextVisit();
      ok('visitReady', !!visit && visit.id === 'lewis' && visit.auto === true, J(visit));

      /* ---- 3 主动上门：浮层与常驻条 ---- */
      UI27.afterRender();
      const layer = document.getElementById('fx27VisitLayer');
      const bar = document.getElementById('fx27VisitBar');
      ok('layerShown', !!layer);
      ok('layerParentApp', !!layer && layer.parentNode === document.getElementById('app'));
      ok('layerButtons', !!layer && ['fx27Meet','fx27Decline','fx27Later'].every(k =>
         !!layer.querySelector('[data-act="' + k + '"]')));
      ok('layerHasName', !!layer && layer.textContent.indexOf(visit.name) >= 0, visit.name);
      ok('barShown', !!bar);
      ok('barHasOpen', !!bar && bar.getAttribute('data-act') === 'fx27Open');
      ok('barNoHints', !!bar && bar.textContent.indexOf('触发') < 0 && bar.textContent.indexOf('条件') < 0);

      /* ---- 4 待会儿：只收起，不结算 ---- */
      UI.actions.fx27Later();
      ok('laterHidesLayer', !document.getElementById('fx27VisitLayer'));
      ok('laterKeepsBar', !!document.getElementById('fx27VisitBar'));
      ok('laterKeepsPromise', !!f.promise && f.promise.id === 'lewis');
      ok('laterNoMissed', f.stats.missed === 0 && Object.keys(f.missed).length === 0,
         J({ s:f.stats.missed, m:f.missed }));
      ok('laterAutoOff', FX27.nextVisit().auto === false);

      /* ---- 5 点常驻条重新打开 ---- */
      UI.actions.fx27Open();
      ok('reopenLayer', !!document.getElementById('fx27VisitLayer'));
      ok('reopenAutoOn', FX27.nextVisit().auto === true);

      /* ---- 6 明确拒绝：唯一记爽约的路径 ---- */
      UI.actions.fx27Decline();
      ok('declineMissed', f.missed.lewis === 1 && f.stats.missed === 1,
         J({ s:f.stats.missed, m:f.missed }));
      ok('declineClearsPromise', f.promise === null, J(f.promise));
      ok('declineHidesLayer', !document.getElementById('fx27VisitLayer'));
      ok('declineHidesBar', !document.getElementById('fx27VisitBar'));
      ok('visitGone', FX27.nextVisit() === null);

      out.dbg = { chip:chip, sheetsTail:sheets.slice(-3), day:state.day,
                  missed:f.stats.missed, visits:FX27.ensure().stats.arrivals };
    } catch(e){
      out.fail.push('EXCEPTION :: ' + (e && e.message ? e.message : String(e)));
    } finally {
      try {
        w.fx23 = snapF23 ? JSON.parse(snapF23) : w.fx23;
        w.fx27 = snapF27 ? JSON.parse(snapF27) : w.fx27;
        w.scene = snapScene; state.day = snapDay; UI.tab = snapTab;
        try { UI27.hideLayer(); } catch(e){}
        try { hideSheets(); } catch(e){}
        try { UI10._queue.length = 0; UI10._showing = false; } catch(e){}
        try { UI.renderWorld(true); } catch(e){}
      } catch(e){}
    }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  const out = res && res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 800)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG', JSON.stringify(out.dbg));

  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      if (window.__c27Snap !== null){
        var __o = JSON.parse(window.__c27Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c27Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c27Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e && e.message); process.exit(1); });
