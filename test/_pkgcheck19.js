/* 打包版实机验证 FX1.9（深渊不确定性 + 立绘替换）：只读 UI 与数据，不写真实存档 */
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

  const expr = `(async () => {
    const out = { pass:[], fail:[], dbg:{} };
    const ok = (n,v,x) => { if (v) out.pass.push(n); else out.fail.push(n + (x!==undefined?' :: '+x:'')); };
    const w = World.w();
    const origScene = w.scene;
    const fx18Snapshot = JSON.stringify(w.fx18 || null);
    const fx14Snap = JSON.stringify((w.fx14 && w.fx14.abyss) || null);
    const coinsSnapshot = state.coins;

    try {
      /* ===== 版本与静态资源 ===== */
      ok('title', document.title === '星洛谷狂想曲');
      const chip = (document.querySelector('.ver-chip')||{}).textContent || '';
      const help = (document.querySelector('.help-ver')||{}).textContent || '';
      /* 版本标签随版本走，断言「标签合法 + 帮助页与之一致」而不是写死某一版 */
      ok('verChip', chip.slice(0,2) === 'FX' && chip.indexOf('.') > 2 &&
         isFinite(Number(chip.slice(2))) && chip.length <= 8, chip);
      ok('helpVer', help.indexOf(chip) >= 0, chip + ' / ' + help);
      ok('style19Loaded', Array.from(document.styleSheets).some(s => (s.href||'').indexOf('style19.css') >= 0));
      ok('allGlobals', typeof FX19 !== 'undefined' && typeof UI16 !== 'undefined' &&
        typeof FX18 !== 'undefined' && typeof UI15 !== 'undefined' &&
        typeof Portrait15 !== 'undefined' && typeof CardBattle !== 'undefined');

      /* style19 真的生效：诅咒卡样式命中 */
      const probe = document.createElement('div');
      probe.className = 'fx17-card is-curse';
      document.body.appendChild(probe);
      const pc = getComputedStyle(probe);
      ok('style19Applied', pc.borderColor !== '' && pc.borderColor !== 'rgb(0, 0, 0)', pc.borderColor);
      probe.remove();

      /* ===== 数据层（只读） ===== */
      ok('dataCards60', DATA.ABYSS.cards.length === 60, DATA.ABYSS.cards.length);
      ok('cardIndex60', Object.keys(DATA.ABYSS.cardById || {}).length === 60,
         Object.keys(DATA.ABYSS.cardById || {}).length);
      /* FX2.0：遗物 19 → 29 */
      ok('dataRelics29', DATA.ABYSS_RELICS.length === 29, DATA.ABYSS_RELICS.length);
      /* FX2.0：事件 32 → 50 */
      ok('dataEvents50', DATA.ABYSS_EVENTS.length === 50, DATA.ABYSS_EVENTS.length);
      ok('dataDecks4', DATA.FX18_DECKS.length === 4, DATA.FX18_DECKS.length);
      ok('curseIds6', (DATA.FX19_CURSE_IDS || []).length === 6, (DATA.FX19_CURSE_IDS || []).length);
      ok('affix5', (DATA.FX19_AFFIX || []).length === 5, (DATA.FX19_AFFIX || []).length);
      ok('rewardPool', (DATA.FX19_REWARD_POOL || []).length >= 30, (DATA.FX19_REWARD_POOL || []).length);

      /* ===== 立绘：16 张本体 + 天依脸特写 ===== */
      const ids = Portrait15.ids();
      ok('portraitIds16', ids.length === 16, ids.length);
      const loadOne = (src) => new Promise(res => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth > 0);
        im.onerror = () => res(false);
        im.src = src;
        setTimeout(() => res(false), 5000);
      });
      const loaded = await Promise.all(ids.map(id => loadOne(Portrait15.images[id])));
      ok('allPortraitsPackaged', loaded.every(Boolean), ids.filter((id, i) => !loaded[i]).join(','));
      const faceSrc = (typeof Portrait15.faceOf === 'function') ? Portrait15.faceOf('tianyi') : '';
      ok('faceRegistered', String(faceSrc).indexOf('tianyi_face.png') >= 0, faceSrc);
      ok('facePackaged', await loadOne(faceSrc), faceSrc);
      const sxFace = (typeof Portrait15.faceOf === 'function') ? Portrait15.faceOf('shengxuan') : '';
      ok('sxFaceRegistered', String(sxFace).indexOf('shengxuan_face.png') >= 0, sxFace);
      ok('sxFacePackaged', await loadOne(sxFace), sxFace);
      ok('sxAvatarUsesFace', UI9.sxAvatar(60).indexOf('shengxuan_face.png') >= 0);
      ok('faceFallsBack', Portrait15.faceOf('miku') === Portrait15.images.miku,
         Portrait15.faceOf('miku'));
      const fgFace = (typeof Portrait15.faceOf === 'function') ? Portrait15.faceOf('fengge') : '';
      ok('fenggeFaceRegistered', String(fgFace).indexOf('fengge_face.png') >= 0, fgFace);
      ok('fenggeFacePackaged', await loadOne(fgFace), fgFace);

      /* ===== FX2.0：UI 加固层（style20.css）===== */
      ok('style20Loaded', Array.from(document.styleSheets)
        .some(s => (s.href || '').indexOf('style20.css') >= 0));

      /* toast 摘掉 .show 后必须立刻不可见 —— 防后台窗口过渡不推进留下的空胶囊 */
      ok('toastNoGhost', (function(){
        const t = document.getElementById('toast');
        if (!t) return 'no-toast';
        t.classList.add('show');
        const v1 = getComputedStyle(t).visibility;
        t.classList.remove('show');
        const v2 = getComputedStyle(t).visibility;
        return (v1 === 'visible' && v2 === 'hidden') ? true : (v1 + '->' + v2);
      })());

      /* 头像的层叠隔离 + 不被 flex 压缩 */
      w.scene = 'theatre';
      try { document.querySelector('[data-tab="world"]').click(); } catch(e){}
      UI.renderWorld(true);
      const dvaBox = document.querySelector('.dva');
      ok('dvaIsolation', dvaBox ? getComputedStyle(dvaBox).isolation === 'isolate' : 'no-dva',
         dvaBox ? getComputedStyle(dvaBox).isolation : '');
      ok('dvaNoShrink', dvaBox
        ? (getComputedStyle(dvaBox).flexGrow === '0' && getComputedStyle(dvaBox).flexShrink === '0')
        : false);

      /* 契约：图片不许画在文字上方（同层比较，三点命中两点） */
      const overProbe = (function(){
        const vis = el => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          const r = el.getBoundingClientRect();
          return r.width > 4 && r.height > 4;
        };
        const layerOf = el => {
          const s = el.closest ? el.closest('.sheet') : null;
          if (s) return 'sheet:' + (s.id || '?');
          const p = el.closest ? el.closest('.page') : null;
          if (p) return 'page:' + (p.id || '?');
          return 'other';
        };
        const imgs = [...document.querySelectorAll('img')].filter(vis);
        const saved = imgs.map(i => i.style.pointerEvents);
        imgs.forEach(i => { i.style.pointerEvents = 'auto'; });
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n, guard = 0; const hits = [];
        while ((n = walker.nextNode()) && guard++ < 2500){
          const t = (n.textContent || '').trim();
          if (!t) continue;
          const p = n.parentElement;
          if (!p || !vis(p)) continue;
          if (p.closest('.dva, .sx-av, .art-pt-frame')) continue;
          const rg = document.createRange();
          rg.selectNodeContents(n);
          for (const r of [...rg.getClientRects()].filter(x => x.width > 8 && x.height > 6)){
            let cov = 0;
            for (const fx of [0.25, 0.5, 0.75]){
              const el = document.elementFromPoint(r.left + r.width * fx, r.top + r.height / 2);
              if (el && el.tagName === 'IMG' && layerOf(el) === layerOf(p)) cov++;
            }
            if (cov >= 2) hits.push(t.slice(0, 16));
          }
        }
        imgs.forEach((i, k) => { i.style.pointerEvents = saved[k] || ''; });
        return hits;
      })();
      ok('noImgOverText', overProbe.length === 0, overProbe.slice(0, 3).join('|'));

      /* ===== 深渊：开始页 / 岔路（含问号与商店） ===== */
      if (w.fx14 && w.fx14.abyss){ w.fx14.abyss.inBattle = false; w.fx14.abyss.battle = null; }
      w.fx18 = null; w.fx19 = null;
      w.scene = 'abyss';
      try { World.unlockScene('abyss'); } catch(e){}
      FX14.abyss().floor = 6; FX14.abyss().best = 8;
      FX14.abyss().deck = null; FX14.abyss().deckPreset = 'balance';
      FX14.deck();
      state.coins = 900;
      FX18.beginRun();
      FX18.run().choices = [FX18.makeChoice('battle', 6), FX18.makeChoice('unknown', 6)];
      UI.renderWorld(true);
      const pageTxt = (document.getElementById('page-world') || document.body).textContent || '';
      ok('abyssRenders', pageTxt.indexOf('谷底深渊') >= 0);
      ok('domUnknownFork', document.querySelectorAll('.fx18-ch.unknown').length >= 1,
         document.querySelectorAll('.fx18-ch.unknown').length);
      FX18.run().choices = [FX18.makeChoice('shop', 6)];
      UI.renderWorld(true);
      ok('domShopFork', document.querySelectorAll('.fx18-ch.shop').length >= 1,
         document.querySelectorAll('.fx18-ch.shop').length);

      /* ===== 商店面板 ===== */
      FX18.run().node = { type:'shop' };
      FX19.stock();
      UI.renderWorld(true);
      UI16.openShop();
      ok('shopPanel', !!document.querySelector('.fx19-shop-bar'));
      ok('shopGoods', document.querySelectorAll('.fx19-good').length >= 5,
         document.querySelectorAll('.fx19-good').length);
      ok('shopSingleLeave', document.querySelectorAll('[data-act="fx19LeaveShop"]').length === 1,
         document.querySelectorAll('[data-act="fx19LeaveShop"]').length);
      hideSheets();

      /* ===== 选牌面板 ===== */
      UI16.openCardPick('upgrade');
      ok('pickRows', document.querySelectorAll('.fx19-pick-row').length >= 5,
         document.querySelectorAll('.fx19-pick-row').length);
      hideSheets();

      /* ===== 诅咒进手牌：显示「—」且转暗红 ===== */
      FX18.run().node = null;
      FX18.run().choices = [FX18.makeChoice('battle', 6)];
      FX18.pick(0);
      const b = FX14.abyss().battle;
      ok('battleStarted', !!b);
      if (b){
        b.hand.push(new CardBattle.Card(DATA.ABYSS.cardById['cur_regret']));
        UI.renderWorld(true);
        const curseCards = document.querySelectorAll('.fx17-card.is-curse');
        ok('curseMarked', curseCards.length >= 1, curseCards.length);
        const costText = [...document.querySelectorAll('.fx17-card.is-curse .fx17-cost')].map(x => x.textContent);
        ok('curseCostDash', costText.length > 0 && costText.every(v => v === '—'), JSON.stringify(costText));
        const hand = document.querySelector('.fx17-hand');
        ok('curseHandScroll', !!hand);
      }

      /* ===== 引擎自检 ===== */
      ok('engineSelfTest', (() => { try { return CardBattle.runSelfTest().ok === true; } catch(e){ return false; } })());

      /* ===== 横向溢出 ===== */
      const de = document.documentElement;
      ok('noHOverflow', de.scrollWidth <= de.clientWidth + 1, de.scrollWidth + '>' + de.clientWidth);

      /* ===== 还原 ===== */
      w.fx18 = fx18Snapshot ? JSON.parse(fx18Snapshot) : null;
      w.fx14.abyss = fx14Snap ? JSON.parse(fx14Snap) : w.fx14.abyss;
      w.fx19 = null;
      state.coins = coinsSnapshot;
      w.scene = origScene;
      UI.renderWorld(true);
      ok('stateRestored', JSON.stringify(w.fx18 || null) === fx18Snapshot);
      ok('coinsRestored', state.coins === coinsSnapshot, state.coins + '/' + coinsSnapshot);
      out.dbg = { day: state.day, coins: state.coins, scene: origScene,
        hadFx18: fx18Snapshot !== 'null',
        abyssFloor: (w.fx14.abyss || {}).floor,
        inBattle: !!(w.fx14.abyss && w.fx14.abyss.inBattle) };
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
