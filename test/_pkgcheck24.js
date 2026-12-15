/* =========================================================
   _pkgcheck24.js —— 打包版实机校验 FX2.3「岔路」
   ---------------------------------------------------------
   · 全部在内存里造状态，测完还原。
   · ★ 安全闸：UI.renderWorld 会触发 saveSoon，600ms 后写真实存档。
     先掐断 save / saveSoon / World.save，收尾同一同步块写回 localStorage 快照并 reload。
   · ★ 收尾写回时把 lastTick 钉到当下：core.js 的离线补算
     （DAY_MS = 4 分钟，每次载入最多补 5 天）会借 reload 给存档白送天数。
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
    window.__c24Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c24Snap, len: (window.__c24Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return 'EX:' + e.message; } };
    const J = (v) => { try { return JSON.stringify(v); } catch(e){ return null; } };
    const N = (v,d) => { const x = Number(v); return isFinite(x) ? x : (d===undefined?0:d); };
    const w = World.w();
    const snapFx23 = JSON.stringify(w.fx23 || null);
    const snapFx24 = JSON.stringify(w.fx24 || null);
    const snapDay = state.day, snapCoins = state.coins, snapStam = state.stamina;
    const snapHappy = S(() => Happiness.get());
    const snapScene = w.scene, snapTab = UI.tab;
    try {
      /* ===== 0. 挂载与版本 ===== */
      const sheets = Array.from(document.styleSheets).map(s => s.href || '');
      ok('style24Loaded', sheets.some(h => h.indexOf('style24.css') >= 0), sheets.length);
      ok('fx24Mounted', typeof FX24 !== 'undefined' && typeof UI24 !== 'undefined',
         typeof FX24 + '/' + typeof UI24);
      ok('fx24Version', S(() => DATA.FX24_VERSION) === '2.3.0', S(() => DATA.FX24_VERSION));
      ok('fx23VersionKept', S(() => DATA.FX23_VERSION) === '2.2.0', S(() => DATA.FX23_VERSION));
      const chip = (document.querySelector('.ver-chip') || {}).textContent;
      ok('pkgChip', chip === 'FX5.2', chip);

      /* ===== 1. 数据契约 ===== */
      const BSC = S(() => DATA.FX24_BRANCH_SCENE) || {};
      const BGE = S(() => DATA.FX24_BRANCH_GENERIC) || {};
      const CH = S(() => DATA.FX24_CHAIN) || {};
      const CO = S(() => DATA.FX24_COLD) || {};
      ok('scene6', Object.keys(BSC).length === 6, Object.keys(BSC).length);
      ok('kinds3', ['diva','egg','npc'].every(k => BGE[k]), Object.keys(BGE).join(','));
      ok('hours4', ['diva','egg','npc'].every(k => ['morning','afternoon','evening','any']
         .every(h => BGE[k] && BGE[k][h] && BGE[k][h].opts.length >= 2)),
         Object.keys(BGE.diva || {}).join('/'));
      let opts = 0, bad = [];
      const scan = (tag, b) => { (b.opts || []).forEach(o => { opts++;
        if (o.gain !== undefined && (N(o.gain,-1) < 0 || N(o.gain,99) > 8)) bad.push(tag + ':' + o.id);
        if (!o.id || !o.label || !Array.isArray(o.line) || !o.line.length) bad.push(tag + ':field:' + (o && o.id));
      }); };
      Object.keys(BSC).forEach(k => scan('sc:' + k, BSC[k]));
      Object.keys(BGE).forEach(k => Object.keys(BGE[k]).forEach(h => scan('ge:' + k + '/' + h, BGE[k][h])));
      ok('opts36', opts === 36, opts);
      ok('optGainCap', bad.filter(x => x.indexOf('field') < 0).length === 0, bad.join(','));
      ok('optFields', bad.filter(x => x.indexOf('field') >= 0).length === 0, bad.join(','));
      ok('chain4', ['tianyi','diva','egg','npc'].every(k => CH[k] && CH[k].lines.length >= 2), Object.keys(CH).join(','));
      ok('cold5', ['tianyi','diva','egg','npc','default'].every(k => CO[k] && CO[k][1] && CO[k][2]), Object.keys(CO).join(','));

      /* ===== 2. 查表（含带前缀的 sceneId） ===== */
      const b1 = S(() => FX24.branchFor('tianyi:tianyi_o1', 'diva', 'morning'));
      ok('sceneHitPrefixed', !!b1 && b1.source === 'scene', J(b1 && b1.key));
      ok('sceneHitBare', S(() => FX24.branchFor('tianyi_o1', 'diva', 'morning').key) === 'scene:tianyi_o1');
      const b2 = S(() => FX24.branchFor('miku:miku_o1', 'diva', 'evening'));
      ok('genericHit', !!b2 && b2.key === 'gen:diva:evening', J(b2 && b2.key));
      ok('unknownKind', (S(() => FX24.branchFor('x_o1', 'weird', 'morning').key) || '').indexOf('gen:npc:') === 0,
         S(() => FX24.branchFor('x_o1', 'weird', 'morning').key));
      ok('branchForSafe', S(() => FX24.branchFor('', '', '')) !== 'EX:null' , 'invoke failed');

      /* ===== 3. 造一次出门 + 岔路 ===== */
      w.fx23 = { note:null, promise:null, seen:{}, missed:{}, stats:{ notes:0,promises:0,outings:0,missed:0 } };
      w.fx24 = null;
      FX23.ensure(); FX24.ensure();
      try { FX21.storyQueue.length = 0; FX21._storyShowing = false; } catch(e){}
      try { FX15.storyQueue.length = 0; FX15._storyShowing = false; } catch(e){}
      state.day = Math.max(1, N(state.day, 1)) + 300;      /* 远期天数，绝不与真实档的今天撞 */
      const TID = 'tianyi';
      try { delete FX15.ensure().bonds[TID]; } catch(e){}
      try {
        const bb = FX15.bond(TID, 'diva');
        bb.hearts = 2; bb.pts = 0; bb.interactions = 0; bb.days = []; bb.lastDay = ''; bb.todayCount = 0;
      } catch(e){}
      const f23 = FX23.ensure();
      (FX23.outingsFor(TID) || []).forEach(s => {
        if (String(s.id) !== 'tianyi_o1') f23.seen[TID + ':' + s.id] = 1;
        else delete f23.seen[TID + ':' + s.id];
      });
      f23.promise = { id:TID, kind:'diva', day:state.day, tplId:'plain', place:'' };
      const meetRes = S(() => FX23.meet());
      ok('meetOk', !!meetRes && meetRes.ok === true, J(meetRes && meetRes.msg));
      ok('meetScene', !!meetRes && String(meetRes.sceneId) === 'tianyi:tianyi_o1', meetRes && meetRes.sceneId);

      const p1 = S(() => FX24.pendingBranch());
      ok('pendingCreated', !!p1, J(S(() => FX24.ensure().pending)));
      ok('pendingSceneBranch', !!p1 && p1.branch.source === 'scene', J(p1 && p1.branch.key));
      ok('pendingOpts2', !!p1 && p1.branch.opts.length === 2, p1 && p1.branch.opts.length);

      /* ===== 4. 界面 ===== */
      const html = S(() => UI.sceneRenderers.homestead()) || '';
      ok('branchCardHtml', String(html).indexOf('fx24-branch') >= 0, 'len=' + String(html).length);
      ok('branchPickBtns', (String(html).match(/data-act="fx24Pick"/g) || []).length === 2,
         (String(html).match(/data-act="fx24Pick"/g) || []).length);
      ok('branchHasName', String(html).indexOf('洛天依') >= 0, 'no name');
      ok('branchHasQ', String(html).indexOf('袋子') >= 0, 'no question');
      ok('doorStillThere', String(html).indexOf('fx23-door') >= 0, 'door card gone');
      ok('lastLineRendered', String(html).indexOf('fx24-last') >= 0, 'no last line');
      ok('actionRegistered', typeof UI.actions.fx24Pick === 'function', typeof UI.actions.fx24Pick);

      /* ===== 5. 选一个（走界面动作） ===== */
      let bondArgs = [];
      const origAdd = FX15.addBond.bind(FX15);
      FX15.addBond = function(id, kind, amt, src){ bondArgs.push({ src:String(src||''), amt:N(amt,0) }); return origAdd(id, kind, amt, src); };
      try { state.happiness = 40; } catch(e){}
      const before = N(S(() => Happiness.get()), 0);
      S(() => UI.actions.fx24Pick('now'));
      FX15.addBond = origAdd;

      ok('chooseCleared', S(() => FX24.pendingBranch()) === null, J(S(() => FX24.ensure().pending)));
      ok('bondSrcBranch', bondArgs.some(x => x.src === 'branch' && x.amt === 2), J(bondArgs));
      ok('picksRecorded', S(() => FX24.ensure().picks['tianyi:tianyi_o1']) === 'now',
         S(() => FX24.ensure().picks['tianyi:tianyi_o1']));
      ok('statsBranch', N(S(() => FX24.ensure().stats.branches), 0) === 1,
         S(() => FX24.ensure().stats.branches));
      const q = (() => { try { return (FX21.storyQueue || []).map(x => String(x.key)); } catch(e){ return []; } })();
      ok('branchStory', q.some(k => k.indexOf('fx24:tianyi:tianyi_o1:now') >= 0), q.join(','));
      ok('happyGained', N(S(() => Happiness.get()), 0) > before, before + '->' + N(S(() => Happiness.get()), 0));
      const html2 = S(() => UI.sceneRenderers.homestead()) || '';
      ok('branchCardGone', String(html2).indexOf('fx24-branch') < 0, 'still there');

      /* ===== 6. 三日之约 ===== */
      w.fx24 = null; FX24.ensure();
      try { FX21.storyQueue.length = 0; } catch(e){}
      const steps = [];
      for (let i = 0; i < 3; i++){
        const f2 = FX23.ensure();
        (FX23.outingsFor(TID) || []).forEach(s => {
          if (String(s.id) !== 'tianyi_o1') f2.seen[TID + ':' + s.id] = 1;
          else delete f2.seen[TID + ':' + s.id];
        });
        state.day = N(state.day, 1) + 1;
        f2.promise = { id:TID, kind:'diva', day:state.day, tplId:'plain', place:'' };
        S(() => FX23.meet());
        const n0 = N(S(() => FX24.chainInfo().n), 0);
        const rr = S(() => FX24.choose('now'));
        steps.push({ n0:n0, fired: !!(rr && rr.chain && rr.chain.fired) });
      }
      ok('chainN123', steps[0].n0 === 1 && steps[1].n0 === 2 && steps[2].n0 === 3, J(steps));
      ok('chainFireThird', !steps[0].fired && !steps[1].fired && steps[2].fired, J(steps.map(s => s.fired)));
      ok('chainReset', N(S(() => FX24.chainInfo().n), -1) === 0, S(() => FX24.chainInfo().n));
      ok('statsChain', N(S(() => FX24.ensure().stats.chains), 0) === 1, S(() => FX24.ensure().stats.chains));

      /* ===== 7. 冷淡 ===== */
      w.fx23.missed = {};
      const f3 = FX23.ensure();
      f3.missed[TID] = 0;  ok('cold0', S(() => FX24.coldOf(TID)) === 0, S(() => FX24.coldOf(TID)));
      f3.missed[TID] = 2;  ok('cold1', S(() => FX24.coldOf(TID)) === 1, S(() => FX24.coldOf(TID)));
      f3.missed[TID] = 9;  ok('cold2', S(() => FX24.coldOf(TID)) === 2, S(() => FX24.coldOf(TID)));
      const coldTxt = S(() => FX24.coldText(TID, 2));
      ok('coldText', typeof coldTxt === 'string' && coldTxt.length > 0, coldTxt);
      f3.promise = { id:TID, kind:'diva', day:state.day, tplId:'plain', place:'' };
      const ds = S(() => FX23.doorState());
      ok('doorColdText', !!ds && ds.text === coldTxt, ds && ds.text);
      const cBefore = N(state.coins, 0), hBefore = N(S(() => Happiness.get()), 0);
      S(() => FX24.coldOf(TID));
      ok('coldNoPenalty', N(state.coins, 0) === cBefore && N(S(() => Happiness.get()), 0) === hBefore, 'coldOf 改了数值');
      f3.promise = null; f3.missed = {};
      const f4 = FX23.ensure(); f4.missed[TID] = 3;
      f4.promise = { id:TID, kind:'diva', day:state.day, tplId:'plain', place:'' };
      S(() => FX23.meet());
      ok('coldDecay', N(S(() => FX23.ensure().missed[TID]), -1) === 2, S(() => FX23.ensure().missed[TID]));

      /* ===== 8. 基线不破坏 ===== */
      ok('scenes25', S(() => DATA.SCENES.length) === 25, S(() => DATA.SCENES.length));
      ok('maps7', S(() => DATA.MAPS.length) === 9, S(() => DATA.MAPS.length));
      ok('items383', S(() => Object.keys(DATA.ITEMS).length) === 383, S(() => Object.keys(DATA.ITEMS).length));
      ok('collect294', S(() => DATA.collectTotal) === 294, S(() => DATA.collectTotal));
      ok('divas8', S(() => DATA.DIVAS.length) === 8, S(() => DATA.DIVAS.length));
      ok('relics29', S(() => DATA.ABYSS_RELICS.length) === 29, S(() => DATA.ABYSS_RELICS.length));
      ok('fx22Intact', typeof UI.actions.fx22Route === 'function' || typeof UI.actions.fx21ChooseRoute === 'function',
         '深渊路线按钮不见了');
      ok('fx23Intact', ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'].every(a => typeof UI.actions[a] === 'function'),
         'FX2.2 动作缺失');

    } catch(e){
      out.fail.push('EXCEPTION :: ' + ((e && e.message) ? e.message : String(e)));
    } finally {
      /* 还原内存态 */
      try {
        w.fx23 = snapFx23 ? JSON.parse(snapFx23) : w.fx23;
        w.fx24 = snapFx24 ? JSON.parse(snapFx24) : w.fx24;
        state.day = snapDay; state.coins = snapCoins; state.stamina = snapStam;
        if (snapHappy !== null) state.happiness = snapHappy;
        w.scene = snapScene; UI.tab = snapTab;
        try { FX21.storyQueue.length = 0; FX21._storyShowing = false; } catch(e){}
        try { FX15.storyQueue.length = 0; FX15._storyShowing = false; } catch(e){}
        try { hideSheets(); } catch(e){}
        try { UI.renderWorld(true); } catch(e){}
      } catch(e){}
      out.dbg = { profile: { branches: FX24._profile.branches, chains: FX24._profile.chains } };
    }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  const out = res && res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 800)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG', JSON.stringify(out.dbg));

  /* ---- 关闸：写回快照（lastTick 钉当下）+ reload ---- */
  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      if (window.__c24Snap !== null){
        var __o = JSON.parse(window.__c24Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c24Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c24Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);

  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.log('FATAL', e && e.message); process.exit(1); });
