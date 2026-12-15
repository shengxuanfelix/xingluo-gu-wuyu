/* =========================================================
   _pkgcheck25.js —— 打包版实机校验 FX2.4「登场演出 / 三处修复」
   ---------------------------------------------------------
   · 全部在内存里造状态，测完还原。
   · ★ 安全闸：UI.renderWorld 会触发 saveSoon，600ms 后写真实存档。
     先掐断 save / saveSoon / World.save，收尾同一同步块写回 localStorage 快照并 reload。
   · ★ 收尾写回时把 lastTick 钉到当下：core.js 离线补算（DAY_MS=4 分钟）
     会借 reload 给存档白送天数。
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

  /* ---- 开闸 ---- */
  const gate = await call('Runtime.evaluate', { expression: `(function(){
    window.__c25Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c25Snap, len: (window.__c25Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = fn => { try { const v = fn(); return (v===undefined||v===null)?null:v; } catch(e){ return 'EX:'+e.message; } };
    const J = v => { try { return JSON.stringify(v); } catch(e){ return null; } };

    const w = World.w();
    const snapFx25 = J(w.fx25 || null);
    const snapUnlocked = J((FX14.ensure().unlocked||{}));
    const snapScene = w.scene;
    const snapHsub = (typeof UI5!=='undefined' && UI5) ? UI5.hsub : '';
    const snapDay = state.day;
    const snapTab = UI.tab;

    try {
      /* ---- 0 版本 / 挂载 ---- */
      const chip = S(() => (document.querySelector('.ver-chip')||{}).textContent);
      ok('pkgChip', chip === 'FX5.2', chip);
      const sheets = Array.prototype.slice.call(document.querySelectorAll('link[rel=stylesheet]'))
        .map(x => x.getAttribute('href') || '');
      ok('style25Mounted', sheets.some(h => h.indexOf('style25.css') >= 0), sheets.slice(-3).join(','));
      ok('fx25Mounted', typeof FX25 !== 'undefined' && typeof UI25 !== 'undefined');
      ok('fx25Version', S(() => DATA.FX25_VERSION) === '2.4.0', S(() => DATA.FX25_VERSION));
      ok('fx24VersionKept', S(() => DATA.FX24_VERSION) === '2.3.0', S(() => DATA.FX24_VERSION));
      ok('fx23VersionKept', S(() => DATA.FX23_VERSION) === '2.2.0', S(() => DATA.FX23_VERSION));
      ok('toastWrapped', !!(FX14.toastEvent && FX14.toastEvent._fx25Wrapped));
      ok('maskWrapped', !!(UI21.maskNames && UI21.maskNames._fx25Wrapped));
      ok('queueWrapped', !!(UI10.pushEvent && UI10.pushEvent._fx25Wrapped));

      /* ---- 1 菜名不再被掩盖 ---- */
      ok('dishNameIntact', S(() => DATA.dishById('dish_caibao').name) === '菜包');
      ok('maskExactKept', UI21.maskNames('菜包') === '菜包', UI21.maskNames('菜包'));
      ok('maskSentenceKept', UI21.maskNames('买下 菜包 · 45 金币') === '买下 菜包 · 45 金币');
      ok('caibaoNotMaskable', FX25.maskable('菜包') === false);
      ok('fenggeStillMaskable', FX25.maskable('枫哥') === true);
      const oldScene = w.scene;
      w.scene = 'diner';
      try { UI.renderWorld(true); } catch(e){}
      const sb = document.getElementById('sceneBody');
      const dinerTxt = sb ? sb.textContent : '';
      ok('dinerShowsDish', dinerTxt.indexOf('菜包') >= 0);
      ok('dinerNoEllipsis', (dinerTxt.match(/……/g)||[]).length === 0, (dinerTxt.match(/……/g)||[]).length);
      w.scene = oldScene;

      /* ---- 2 登场演出 ---- */
      try { UI25.hide(); hideSheets(); } catch(e){}
      const f25 = FX25.ensure();
      f25.greeted = {}; f25.intros = {}; f25.deferred = {}; f25.queue = [];
      FX14.toastEvent('出场测试', ['第一行', '第二行'], { onDone:'caibao', speaker:'菜包', emoji:'🥬' });
      ok('arrivalQueued', f25.queue.indexOf('caibao') >= 0, J(f25.queue));
      ok('introCaptured', !!(f25.intros.caibao && f25.intros.caibao.lines.length === 2));
      UI25.afterRender();
      const ov = document.querySelector('.fx25-arrival');
      ok('overlayShown', !!ov);
      ok('overlayKey', !!ov && ov.getAttribute('data-fx25-key') === 'caibao');
      ok('overlayGreetBtn', !!ov && !!ov.querySelector('[data-act="fx25Greet"]'));
      ok('overlayNoHint', !!ov && !/五十|九十五|仓鼠|乐天|枫树|数到/.test(ov.textContent));
      ok('overlayOutsideSheet', !!ov && ov.parentNode && ov.parentNode.id === 'app');
      UI.actions.fx25Greet('caibao');
      const pk = document.getElementById('picker');
      ok('introOpened', !pk.classList.contains('hidden'));
      ok('introLine', document.getElementById('pickerBody').textContent.indexOf('第一行') >= 0);
      ok('introBadge', document.getElementById('pickerBody').textContent.indexOf('初见') >= 0);
      ok('greeted', f25.greeted.caibao === true);
      UI.actions.fx25IntroNext();
      ok('introClosed', document.getElementById('picker').classList.contains('hidden'));
      ok('noOverlayAfterGreet', !document.querySelector('.fx25-arrival'));

      /* ---- 3 老队列不卡死 ---- */
      UI10._showing = true; UI10._queue = [];
      Hooks.fire('fx14Event', { title:'QUEUE', lines:['QUEUE-MARK'] });
      ok('queueUnstuck', !document.getElementById('picker').classList.contains('hidden') &&
         document.getElementById('picker').textContent.indexOf('QUEUE-MARK') >= 0);
      try { UI10.nextEvent(); } catch(e){}
      try { hideSheets(); } catch(e){}

      /* ---- 4 枫哥在农庄·林场 ---- */
      FX14.ensure().unlocked.fengge = true;
      w.scene = 'grange';
      if (typeof UI5!=='undefined' && UI5) UI5.hsub = 'forestry';
      try { UI.renderWorld(true); } catch(e){}
      const card = document.querySelector('.fx25-forest-card');
      ok('forestCardShown', !!card);
      ok('forestCardName', !!card && card.textContent.indexOf('枫哥') >= 0);
      ok('forestCardBtn', !!card && !!card.querySelector('[data-act="fx25Fengge"]'));
      ok('forestCardNotHidden', !!card && !card.classList.contains('fx21-hidden'));
      ok('forestCardOneOnly', document.querySelectorAll('.fx25-forest-card').length === 1);
      out.dbg = { chip:chip, sheetsTail:sheets.slice(-3), maskSkipped:FX25.ensure().stats.maskSkipped };
    } catch(e){
      out.fail.push('EXCEPTION :: ' + (e && e.message ? e.message : String(e)));
    } finally {
      try {
        w.fx25 = snapFx25 ? JSON.parse(snapFx25) : w.fx25;
        const u = snapUnlocked ? JSON.parse(snapUnlocked) : {};
        FX14.ensure().unlocked = u;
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

  /* ---- 关闸 ---- */
  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      if (window.__c25Snap !== null){
        var __o = JSON.parse(window.__c25Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c25Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c25Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);
  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e && e.message); process.exit(1); });
