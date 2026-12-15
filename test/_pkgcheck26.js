/* =========================================================
   _pkgcheck26.js —— 打包版实机校验 FX2.5「新面孔手札 / 自我优化」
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
    window.__c26Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c26Snap, len: (window.__c26Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = fn => { try { const v=fn(); return (v===undefined||v===null)?null:v; } catch(e){ return 'EX:'+e.message; } };
    const J = v => { try { return JSON.stringify(v); } catch(e){ return null; } };

    const w = World.w();
    const snapF25 = J(w.fx25 || null);
    const snapF26 = J(w.fx26 || null);
    const snapUnlocked = J(FX14.ensure().unlocked || {});
    const snapScene = w.scene, snapDay = state.day, snapTab = UI.tab;
    const snapHsub = (typeof UI5!=='undefined' && UI5) ? UI5.hsub : '';

    try {
      /* ---- 0 版本 / 挂载 ---- */
      const chip = S(() => (document.querySelector('.ver-chip')||{}).textContent);
      ok('pkgChip', chip === 'FX5.2', chip);
      const sheets = Array.prototype.slice.call(document.querySelectorAll('link[rel=stylesheet]'))
        .map(x => x.getAttribute('href') || '');
      ok('style26Mounted', sheets.some(h => h.indexOf('style26.css') >= 0));
      ok('style25Mounted', sheets.some(h => h.indexOf('style25.css') >= 0));
      ok('fx26Mounted', typeof FX26 !== 'undefined' && typeof UI26 !== 'undefined');
      ok('fx26Version', S(() => DATA.FX26_VERSION) === '2.5.0', S(() => DATA.FX26_VERSION));
      ok('fx25VersionKept', S(() => DATA.FX25_VERSION) === '2.4.0', S(() => DATA.FX25_VERSION));
      ok('fx24VersionKept', S(() => DATA.FX24_VERSION) === '2.3.0', S(() => DATA.FX24_VERSION));

      /* ---- 1 FX2.4 修复没被带歪 ---- */
      ok('dishNameIntact', S(() => DATA.dishById('dish_caibao').name) === '菜包');
      ok('maskExactKept', UI21.maskNames('菜包') === '菜包', UI21.maskNames('菜包'));
      ok('toastWrapped', !!(FX14.toastEvent && FX14.toastEvent._fx25Wrapped));
      ok('queueWrapped', !!(UI10.pushEvent && UI10.pushEvent._fx25Wrapped));
      ok('forestCardHelper', typeof UI25.forestCardHTML === 'function');

      /* ---- 2 自我优化 ---- */
      ok('nounSetCached', !!(FX25.nounSet && FX25.nounSet._fx26Wrapped));
      ok('nounSetIdentity', FX25.nounSet() === FX25.nounSet());
      ok('collidedCached', !!(FX25.collidedEggNames && FX25.collidedEggNames._fx26Wrapped));
      ok('drainWrapped', !!(UI10.drain && UI10.drain._fx26Wrapped));
      ok('afterRenderWrapped', !!(UI25.afterRender && UI25.afterRender._fx26Wrapped));
      ok('npcDetailWrapped', !!(UI10.openNpc && UI10.openNpc._fx26Wrapped));
      ok('filterStillCorrect', FX25.filterNames(['菜包','枫哥']).join(',') === '枫哥');

      /* ---- 3 手札 ---- */
      try { UI25.hide(); hideSheets(); } catch(e){}
      w.scene = 'homestead';
      UI.renderWorld(true);
      const card = document.querySelector('.fx26-book-card');
      ok('bookCardShown', !!card);
      ok('bookCardBtn', !!card && !!card.querySelector('[data-act="fx26Book"]'));
      ok('bookCardNoHint', !!card && !/共|还有|剩余|五十|九十五|仓鼠|乐天/.test(card.textContent));
      ok('bookCardOneOnly', document.querySelectorAll('.fx26-book-card').length === 1);

      const f25 = FX25.ensure();
      const snapGreeted = J(f25.greeted);
      const snapIntros = J(f25.intros);
      f25.greeted = { caibao:true, yiluo:true, orange95:true, fengge:true };
      UI.actions.fx26Book();
      const body = document.getElementById('pickerBody');
      ok('bookOpened', !!body && !!body.querySelector('.fx26-book'));
      ok('fourEntries', !!body && body.querySelectorAll('.fx26-entry').length === 4,
         body ? body.querySelectorAll('.fx26-entry').length : -1);
      ok('replayBtns', !!body && body.querySelectorAll('[data-act="fx26Replay"]').length === 4);
      ok('goBtns', !!body && body.querySelectorAll('[data-act="fx26Go"]').length >= 5);
      ok('bookNoHints', !!body && !/五十|九十五|仓鼠|乐天|枫树满格|数到/.test(body.textContent));
      try { hideSheets(); } catch(e){}

      /* ---- 4 重读初见 ---- */
      f25.intros.fengge = { title:'🍁 树下站了个高个子', lines:['FX26-REPLAY-MARK'], opts:{} };
      UI.actions.fx26Replay('fengge');
      ok('replayOpensIntro', !document.getElementById('picker').classList.contains('hidden'));
      ok('replayText', document.getElementById('pickerBody').textContent.indexOf('FX26-REPLAY-MARK') >= 0);
      try { UI.actions.fx25IntroNext(); } catch(e){}

      /* ---- 5 去看看 ---- */
      UI.actions.fx26Go('fengge','grange');
      ok('jumpScene', w.scene === 'grange', w.scene);
      ok('jumpSub', (typeof UI5!=='undefined' && UI5) && UI5.hsub === 'forestry');
      UI.renderWorld(true);
      /* 林场找人卡只在枫哥已解锁时出现，与玩家进度绑定；
         断言「出现与否 === 解锁与否」，不能写死「必须出现」。 */
      const fgOn = !!(FX25.isUnlocked && FX25.isUnlocked('fengge'));
      ok('forestCardAfterJump', !!document.querySelector('.fx25-forest-card') === fgOn,
         'unlocked=' + fgOn);
      ok('jumpBadRejected', FX26.jumpTo('caibao','grange').ok === false);

      f25.greeted = snapGreeted ? JSON.parse(snapGreeted) : {};
      f25.intros = snapIntros ? JSON.parse(snapIntros) : {};
      out.dbg = { chip:chip, sheetsTail:sheets.slice(-3), opened:FX26.ensure().opens };
    } catch(e){
      out.fail.push('EXCEPTION :: ' + (e && e.message ? e.message : String(e)));
    } finally {
      try {
        w.fx25 = snapF25 ? JSON.parse(snapF25) : w.fx25;
        w.fx26 = snapF26 ? JSON.parse(snapF26) : w.fx26;
        FX14.ensure().unlocked = snapUnlocked ? JSON.parse(snapUnlocked) : {};
        w.scene = snapScene; state.day = snapDay; UI.tab = snapTab;
        if (typeof UI5!=='undefined' && UI5) UI5.hsub = snapHsub;
        try { UI25.hide(); } catch(e){}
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
      if (window.__c26Snap !== null){
        var __o = JSON.parse(window.__c26Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c26Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c26Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e && e.message); process.exit(1); });
