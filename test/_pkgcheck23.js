/* =========================================================
   _pkgcheck23.js —— 打包版实机校验 FX2.3「门口那张纸条」
   ---------------------------------------------------------
   · 全部在内存里造状态，测完还原。
   · ★ 安全闸：UI.renderWorld 会触发 saveSoon，600ms 后写真实存档。
     先掐断 save / saveSoon / World.save，收尾同一同步块写回 localStorage 快照并 reload。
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
    window.__c23Snap = localStorage.getItem('petfarm_save_v5');
    try { window.save = function(){}; } catch(e){}
    try { window.saveSoon = function(){}; } catch(e){}
    try { window.World.save = function(){}; } catch(e){}
    return { hasSnap: !!window.__c23Snap, len: (window.__c23Snap || '').length };
  })()`, returnByValue: true });
  console.log('GATE', JSON.stringify(gate.result.result.value));

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return 'EX:' + e.message; } };
    const w = World.w();
    const snapFx23 = JSON.stringify(w.fx23 || null);
    const snapDay = state.day, snapCoins = state.coins, snapStam = state.stamina;
    const snapScene = w.scene, snapTab = UI.tab;
    try {
      /* ===== 0. 挂载与版本 ===== */
      const sheets = Array.from(document.styleSheets).map(s => s.href || '');
      ok('style23Loaded', sheets.some(h => h.indexOf('style23.css') >= 0), sheets.length);
      ok('fx23Mounted', typeof FX23 !== 'undefined' && typeof UI23 !== 'undefined');
      ok('fx23Version', S(() => DATA.FX23_VERSION) === '2.2.0', S(() => DATA.FX23_VERSION));
      ok('pkgChip', ((document.querySelector('.ver-chip') || {}).textContent) === 'FX5.2',
         (document.querySelector('.ver-chip') || {}).textContent);

      /* ===== 1. 数据契约 ===== */
      const L = S(() => DATA.FX23_LETTERS) || [];
      const O = S(() => DATA.FX23_OUTINGS) || {};
      ok('letters4', L.length === 4, L.length);
      ok('lettersDateFlags', L.filter(x => x.date).length === 3, L.filter(x => x.date).length);
      const divas = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke'];
      const eggs = ['caibao','juzi','yiluo','fengge','ju','caibao_god'];
      ok('divasCovered', divas.every(id => Array.isArray(O[id]) && O[id].length >= 3),
         divas.filter(id => !(O[id] && O[id].length >= 3)).join(','));
      ok('eggsCovered', eggs.every(id => Array.isArray(O[id]) && O[id].length >= 2),
         eggs.filter(id => !(O[id] && O[id].length >= 2)).join(','));
      ok('tianyi6', Array.isArray(O.tianyi) && O.tianyi.length === 6, (O.tianyi || []).length);
      ok('defaultOuting', Array.isArray(O.default) && O.default.length >= 1);
      ok('gainCap', Object.keys(O).every(k => O[k].every(x => (x.gain || 0) <= 8)), '有 gain>8');
      ok('rewardKeys', Object.keys(O).every(k => O[k].every(x => {
        const r = x.reward || {};
        return Object.keys(r).every(kk => ['happy','coins','stamina'].indexOf(kk) >= 0);
      })), '出现未知 reward 键');

      /* ===== 2. 写纸条 → 次日门口 → 赴约 ===== */
      const reset = () => {
        w.fx23 = { note:null, promise:null, seen:{}, missed:{},
                   stats:{ notes:0, promises:0, outings:0, missed:0 } };
        FX23.ensure();
      };
      reset();
      state.day = 60;   /* 用远期天数，避免和真实档的当天冲突 */
      const n1 = S(() => FX23.note('clint','npc','plain'));
      ok('noteOk', !!(n1 && n1.ok), JSON.stringify(n1));
      ok('noteStored', !!(w.fx23.note && w.fx23.note.id === 'clint'), JSON.stringify(w.fx23.note));
      const r0 = S(() => FX23.rollDoors()) || {};
      ok('sameDayNoMove', (r0.moved || 0) === 0, JSON.stringify(r0));

      state.day = 61;
      const r1 = S(() => FX23.rollDoors()) || {};
      ok('nextDayMove', (r1.moved || 0) === 1, JSON.stringify(r1));
      ok('promiseExists', !!(w.fx23.promise && w.fx23.promise.id === 'clint'), JSON.stringify(w.fx23.promise));
      const st = S(() => FX23.doorState()) || {};
      ok('doorWaiting', !!(st.promise && st.text), JSON.stringify(st.text));
      const r1b = S(() => FX23.rollDoors()) || {};
      ok('rollIdempotent', (r1b.moved || 0) === 0 && (r1b.missed || 0) === 0, JSON.stringify(r1b));

      /* ===== 3. 赴约：好感 + 奖励 + seen ===== */
      const beforeBond = S(() => JSON.stringify(FX15.bond('clint','npc'))) || '{}';
      const beforeCoins = state.coins;
      const m1 = S(() => FX23.meet()) || {};
      ok('meetOk', m1.ok === true, JSON.stringify({ ok:m1.ok, id:m1.id, scene:m1.sceneId }));
      ok('meetClearsPromise', !w.fx23.promise, JSON.stringify(w.fx23.promise));
      ok('meetSeen', Object.keys(w.fx23.seen || {}).length === 1, JSON.stringify(w.fx23.seen));
      const afterBond = S(() => JSON.stringify(FX15.bond('clint','npc'))) || '{}';
      ok('meetBondChanged', beforeBond !== afterBond, beforeBond + ' -> ' + afterBond);
      ok('meetStats', (w.fx23.stats.outings || 0) === 1, w.fx23.stats.outings);
      ok('meetRewardCoins', state.coins >= beforeCoins, beforeCoins + ' -> ' + state.coins);

      /* ===== 4. 心数门槛（天依，0 心只出 min 0）===== */
      reset();
      try { Diva.rec('tianyi').hearts = 0; } catch(e){}
      try { const b = FX15.bond('tianyi','diva'); b.hearts = 0; b.pts = 0; b.interactions = 0; b.days = []; } catch(e){}
      const got = [];
      const keepSeen = {};
      for (let i = 0; i < 3; i++){
        state.day = 70 + i;
        reset();
        Object.keys(keepSeen).forEach(k => { w.fx23.seen[k] = 1; });   /* 跨轮保留 seen，才能验「同一档里换段」 */
        try { const b = FX15.bond('tianyi','diva'); b.hearts = 0; b.pts = 0; b.interactions = 0; b.days = []; } catch(e){}
        S(() => FX23.note('tianyi','diva','plain'));
        state.day = 71 + i;
        S(() => FX23.rollDoors());
        const r = S(() => FX23.meet()) || {};
        if (r.scene){ got.push({ id:r.scene.id, min:r.scene.min, hearts:r.hearts }); keepSeen[r.sceneId] = 1; }
      }
      ok('heartsGateAllMin0', got.length === 3 && got.every(g => (g.min || 0) === 0), JSON.stringify(got));
      /* 对照：数据里第 3 条 min 是 1，说明上面不是数据顺序巧合 */
      const tl = (S(() => FX23.outingsFor('tianyi')) || []).slice().sort((a,b) => a.min - b.min);
      ok('controlThirdMin1', tl.length >= 3 && tl[2].min === 1, JSON.stringify(tl.map(x => x.min)));

      /* ===== 5. 过期约定：记一次失约、数值不动 ===== */
      reset();
      state.day = 80;
      S(() => FX23.note('clint','npc','plain'));
      state.day = 81;
      S(() => FX23.rollDoors());
      const c0 = state.coins, s0 = state.stamina, h0 = S(() => Happiness.get());
      state.day = 82;
      const re = S(() => FX23.rollDoors()) || {};
      ok('expireMissed', (re.missed || 0) === 1, JSON.stringify(re));
      ok('expirePromiseCleared', !w.fx23.promise, JSON.stringify(w.fx23.promise));
      ok('expireMissedCount', (w.fx23.missed.clint || 0) === 1, JSON.stringify(w.fx23.missed));
      ok('expireNoValueLoss', state.coins === c0 && state.stamina === s0 && S(() => Happiness.get()) === h0,
         JSON.stringify({ coins:[c0, state.coins], stam:[s0, state.stamina], happy:[h0, S(() => Happiness.get())] }));
      const re2 = S(() => FX23.rollDoors()) || {};
      ok('expireIdempotent', (re2.missed || 0) === 0, JSON.stringify(re2));

      /* ===== 6. 准入边界 ===== */
      reset();
      const cLockedDiva = S(() => FX23.canNote('miku','diva')) || {};
      ok('lockedDivaRejected', cLockedDiva.ok === false, JSON.stringify(cLockedDiva));
      let eggUnlockedBak = null;
      try { const f14 = FX14.ensure(); f14.unlocked = f14.unlocked || {}; eggUnlockedBak = f14.unlocked['caibao']; f14.unlocked['caibao'] = true; } catch(e){}
      const people = S(() => FX23.people()) || [];
      ok('peopleHasThreeKinds', ['npc','diva','egg'].every(k => people.some(p => p.kind === k)),
         JSON.stringify(people.map(p => p.kind).filter((v,i,a) => a.indexOf(v) === i)));
      ok('godNotListed', people.every(p => p.id !== 'caibao_god'), 'caibao_god 混进 people');
      ok('eggListedWhenUnlocked', people.some(p => p.kind === 'egg' && p.id === 'caibao'), '解锁后彩蛋仍不在 people');
      try { const f14 = FX14.ensure(); if (eggUnlockedBak === undefined) delete f14.unlocked['caibao']; else f14.unlocked['caibao'] = eggUnlockedBak; } catch(e){}

      /* ===== 7. 界面 ===== */
      w.story = w.story || {}; w.story.chapter = 3; w.story.pending = null;
      w.unlockedScenes = DATA.SCENES.map(s => s.id);
      w.scene = 'homestead'; UI.tab = 'world';
      try { hideSheets(); } catch(e){}
      document.body.classList.add('tw-done');
      state.day = 90;
      reset();
      S(() => FX23.note('clint','npc','plain'));
      state.day = 91;
      S(() => FX23.rollDoors());
      let rerr = '';
      try { UI.renderWorld(true); } catch(e){ rerr = e.message; }
      const home = (document.getElementById('sceneBody') || {}).innerHTML || '';
      ok('renderNoThrow', rerr === '', rerr);
      ok('doorCard', home.indexOf('fx23-door') >= 0);
      ok('doorMeetBtn', home.indexOf('data-act="fx23Meet"') >= 0);
      ok('doorSkipBtn', home.indexOf('data-act="fx23Skip"') >= 0);
      ok('doorShowsName', home.indexOf('崔师傅') >= 0, '门口卡没显示名字');
      const acts = ['fx23Note','fx23Meet','fx23Skip','fx23Tpl'];
      ok('actionsRegistered', acts.every(a => typeof UI.actions[a] === 'function'),
         acts.filter(a => typeof UI.actions[a] !== 'function').join(','));
      /* 纸条弹层标题要带收件人 */
      reset();
      S(() => UI23.openNote('clint','npc'));
      const picker = ((document.getElementById('pickerTitle') || {}).textContent || '') + '|' + ((document.getElementById('pickerBody') || {}).innerHTML || '');
      ok('pickerTitled', picker.indexOf('崔师傅') >= 0,
         '纸条弹层标题里没有收件人');
      try { hideSheets(); } catch(e){}

      /* ===== 8. 基线不破坏 ===== */
      ok('baseScenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
      ok('baseMaps7', DATA.MAPS.length === 9, DATA.MAPS.length);
      ok('baseItems383', (S(() => Object.keys(DATA.ITEMS).length) || 0) === 383, S(() => Object.keys(DATA.ITEMS).length));
      ok('baseCollect294', (S(() => DATA.collectTotal) || 0) === 294, S(() => DATA.collectTotal));
      ok('baseDivas8', (S(() => DATA.DIVAS.length) || 0) === 8, S(() => DATA.DIVAS.length));
      ok('fx22StillThere', S(() => DATA.FX22_VERSION) === '2.1.0', S(() => DATA.FX22_VERSION));

      out.dbg = { letters:L.length, outings:Object.keys(O).length,
                  got:got, people:people.length, sheets:sheets.length };

      /* ===== 还原 ===== */
      state.day = snapDay; state.coins = snapCoins; state.stamina = snapStam;
      w.scene = snapScene; UI.tab = snapTab;
      w.fx23 = snapFx23 ? JSON.parse(snapFx23) : null;
      if (w.fx23) FX23.ensure();
      try { hideSheets(); } catch(e){}
      try { UI.renderWorld(true); } catch(e){}
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`;

  const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const out = res.result && res.result.result && res.result.result.value;
  if (!out){ console.log('NO_RESULT', JSON.stringify(res).slice(0, 600)); process.exit(1); }
  console.log('PASS=' + out.pass.length + ' FAIL=' + out.fail.length);
  out.fail.forEach(f => console.log('  FAIL -', f));
  console.log('DBG', JSON.stringify(out.dbg));

  const closed = await call('Runtime.evaluate', { expression: `(function(){
    try {
      /* lastTick 必须钉到当下：reload 之后 load() 会走离线补算
         （core.js DAY_MS=4 分钟，每次载入最多补 5 天）。不钉住的话，
         每关一次安全闸就借 reload 给存档白送天数 —— 这是实测出来的漂移源。 */
      if (window.__c23Snap !== null){
        var __o = JSON.parse(window.__c23Snap);
        __o.lastTick = Date.now();
        localStorage.setItem('petfarm_save_v5', JSON.stringify(__o));
      }
    } catch(e){
      try { if (window.__c23Snap !== null) localStorage.setItem('petfarm_save_v5', window.__c23Snap); } catch(e2){}
    }
    location.reload();
    return 'reloaded';
  })()`, returnByValue: true });
  console.log('GATE_CLOSE', closed.result.result.value);
  await wait(1600);

  ws.close();
  process.exit(out.fail.length ? 1 : 0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
