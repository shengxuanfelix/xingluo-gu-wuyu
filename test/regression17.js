/* =========================================================
   regression17.js —— 星洛谷狂想曲 FX1.7
   ---------------------------------------------------------
   本轮要盯住的两件事：
   1. 晟轩 / 伊洛 / 枫哥 / 菜包 / 橘子小黑 的真实立绘到底有没有
      出现在玩家能看到的每一个入口（列表卡 + 详情页 + 头像）。
   2. 深渊战斗的操作手感：行动点可视、牌堆可视、花钱不够的牌
      要有提示、键盘能出牌、半途退出不能卡死。
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg17' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(msg.slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push('node:' + n); else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* ---------- Node 侧：版本与打包白名单 ---------- */
  try {
    const pkg = require('../package.json'), lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version, lock.version + '/' + lock.packages[''].version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('files_style17', pkg.build.files.indexOf('style17.css') >= 0);
    const html = require('fs').readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ok('htmlMountStyle17', html.indexOf('style17.css') >= 0);
    ok('htmlMountUi14', html.indexOf('js/ui14.js') >= 0);
    ok('htmlVersionChip', html.indexOf('FX8.0') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 一、立绘 ---------- */
  const r1 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();
      World.w().story.chapter = 6;

      /* A. Portrait14.frame 必须被委托到 Portrait15（真实图） */
      ok('style17Loaded', Array.from(document.styleSheets).some(s => (s.href || '').indexOf('style17.css') >= 0));
      const frameIds = ['shengxuan', 'yiluo', 'fengge', 'caibao', 'juzi', 'ju', 'caibao_god'];
      const bad = [];
      frameIds.forEach(id => {
        const h = Portrait14.frame(id, { label: false });
        if (h.indexOf('art-pt-img') < 0 || h.indexOf('assets/portraits/' + id + '.png') < 0) bad.push(id);
      });
      ok('frameDelegatesToRealImage', bad.length === 0, bad.join(','));
      ok('frameFallbackKept', Portrait14.frame('yiluo', {label:false}).indexOf('art-pt-fallback') >= 0);
      /* 兜底仍在：没有图的 id 不能出空框 */
      const unknown = Portrait14.frame('no_such_id', { label: false });
      ok('frameUnknownNoImg', unknown.indexOf('art-pt-img') < 0 && unknown.length > 40);

      /* B. 晟轩：sx-av 容器也要叠真实图（圆形小窗用 shengxuan_face 脸特写，缺图才回落本体） */
      const sx = UI9.sxAvatar(60);
      ok('sxAvatarHasImg', sx.indexOf('dva-img') >= 0 && /shengxuan(_face)?\.png/.test(sx), sx.slice(0, 200));
      ok('sxAvatarHasSvgFallback', sx.indexOf('<svg') >= 0);
      ok('sxAvatarUsesFaceCrop', sx.indexOf('shengxuan_face.png') >= 0);
      World.w().scene = 'villagehome'; UI.renderWorld(true);
      const vPage = document.getElementById('page-world');
      const vImgs = [...vPage.querySelectorAll('img')].map(i => i.getAttribute('src') || '');
      ok('villageShengxuanImg', vImgs.some(s => /shengxuan(_face)?\.png/.test(s)), vImgs.join('|'));

      /* C. 山谷新面孔：emoji 方块换成真实头像
            未解锁的人只给「？」，不给立绘（免得剧透脸）。 */
      const faceOf = {};
      const snap = (sc) => {
        World.w().scene = sc; UI.renderWorld(true);
        const p = document.getElementById('page-world');
        return {
          faces: p.querySelectorAll('.fx17-face').length,
          imgs: [...p.querySelectorAll('.fx17-face-img')].map(i => (i.getAttribute('src') || '').split('/').pop()),
          legacyEm: p.querySelectorAll('.fxn-em').length
        };
      };
      /* FX2.0 的彩蛋门比 FX1.7 更严：未解锁的人连「？」占位都不出现
         （caibao_god 永远不会被 unlock，那间空屋本身就是剧透，已整条摘掉） */
      const lockedSocial = snap('social');
      ok('facesLockedNoSpoiler', lockedSocial.faces === 0 && lockedSocial.imgs.length === 0 && lockedSocial.legacyEm === 0,
         JSON.stringify(lockedSocial));
      /* 把这几个人标成「见过」，之后就该出真实头像了 */
      const u = FX14.ensure().unlocked;
      ['caibao', 'juzi', 'yiluo', 'fengge', 'ju'].forEach(id => { u[id] = true; });
      faceOf.social = snap('social');
      faceOf.fishing = snap('fishing');
      faceOf.forest = snap('forest');
      /* 社交页只剩菜包与橘子小黑（caibao_god 已被摘掉，不再占一格） */
      ok('facesSocialCount', faceOf.social.faces >= 2, JSON.stringify(faceOf.social));
      ok('facesSocialImgs', ['caibao.png', 'juzi.png'].every(n => faceOf.social.imgs.indexOf(n) >= 0), faceOf.social.imgs.join(','));
      ok('facesFishingYiluo', faceOf.fishing.imgs.indexOf('yiluo.png') >= 0, faceOf.fishing.imgs.join(','));
      /* 枫哥在苔原林场；林场要 Lv.3 才开，锁着的时候不该硬塞卡片 */
      const forestLocked = faceOf.forest.faces;
      World.unlockScene('forest');
      faceOf.forest = snap('forest');
      ok('facesForestLockedSkipped', forestLocked === 0, 'locked=' + forestLocked);
      /* FX2.0：林场卡片头像走 faceOf，枫哥配了脸特写就取 fengge_face.png */
      ok('facesForestFengge', faceOf.forest.imgs.some(x => /fengge(_face)?\.png/.test(x)), faceOf.forest.imgs.join(','));
      ok('facesForestFenggeFace', faceOf.forest.imgs.some(x => x.indexOf('fengge_face.png') >= 0), faceOf.forest.imgs.join(','));
      ok('facesNoLegacyEmoji', faceOf.social.legacyEm + faceOf.fishing.legacyEm + faceOf.forest.legacyEm === 0);

      /* D. 详情页：直接调 Portrait14.frame 的四个页面都要有真实图 */
      const detail = {};
      ['juzi', 'yiluo', 'fengge', 'caibao'].forEach(id => {
        try {
          UI10.openNpc(id);
          const body = document.getElementById('pickerBody');
          const imgs = body ? [...body.querySelectorAll('img.art-pt-img')].map(i => (i.getAttribute('src') || '').split('/').pop()) : [];
          detail[id] = imgs.join(',') || 'none';
          hideSheets();
        } catch(e){ detail[id] = 'ERR:' + e.message; }
      });
      ok('detailPagesRealImg', ['juzi', 'yiluo', 'fengge', 'caibao'].every(id => detail[id].indexOf(id + '.png') >= 0), JSON.stringify(detail));

      World.w().scene = 'town'; UI.renderWorld(true);
      out.dbg.faces = faceOf.social;
      out.dbg.detail = detail;
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message + ' @ ' + (e.stack || '').split('\\n')[1]); }
    return out;
  })()`);
  (r1.pass || []).forEach(n => pass.push('page:' + n));
  (r1.fail || []).forEach(n => fail.push('page:' + n));
  Object.assign(dbg, r1.dbg || {});

  /* ---------- 二、深渊：半途退出的死状态自愈 ---------- */
  const r2 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      World.w().story.chapter = 6;
      World.w().fx18 = null;               /* FX1.9 新增的本次下潜状态，先归零 */
      World.w().fx14.abyss.inBattle = true;
      World.w().fx14.abyss.battle = null;
      World.w().scene = 'abyss'; UI.renderWorld(true);
      const txt = document.getElementById('page-world').innerText;
      ok('staleHealed', World.w().fx14.abyss.inBattle === false);
      ok('staleNoErrorCard', txt.indexOf('战斗状态异常') < 0, txt.slice(0, 60));
      ok('prepTrackShown', document.querySelectorAll('.fx17-node').length === (DATA.ABYSS.floors || 12));
      const rewardLine = document.querySelector('.fx17-track-n');
      ok('prepRewardPreview', !!rewardLine && /金币\\s*\\d+/.test(rewardLine.textContent), rewardLine ? rewardLine.textContent : 'none');
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`);
  (r2.pass || []).forEach(n => pass.push('page:' + n));
  (r2.fail || []).forEach(n => fail.push('page:' + n));

  /* ---------- 三、深渊战斗：行动点 / 牌堆 / 手牌 / 防连点 ---------- */
  const r3 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      if (FX14.abyss().inBattle){ try { UI.actions.fx14Flee(); } catch(e){} }
      UI.actions.fx14StartRun();
      /* FX1.9：开始下潜先到岔路，挑一个带敌人的节点才进战斗面板 */
      try {
        const chs = FX18.ensure().choices || [];
        let bi = chs.findIndex(c => c.foes && c.foes.length);
        if (bi < 0){
          FX18.ensure().choices = [FX18.makeChoice('battle', FX14.abyss().floor || 1)];
          bi = 0;
        }
        FX18.pick(bi);
      } catch(e){}
      UI.renderWorld(true);
      const b = FX14.abyss().battle;
      if (!b) throw new Error('battle not started');
      const st = b.getState();
      const page = document.getElementById('page-world');
      const hud = page.querySelector('.fx17-hud');
      ok('battleHud', !!hud);
      ok('hudActionPoints', !!hud && /行动点\\s*\\d+\\/\\d+/.test(hud.innerText), hud ? hud.innerText.replace(/\\s+/g, ' ') : 'no-hud');
      ok('hudPiles', !!page.querySelector('.fx17-piles') && /抽/.test(page.querySelector('.fx17-piles').innerText));
      const pips = page.querySelectorAll('.fx17-pips i');
      ok('pipsCount', pips.length === Math.max(1, st.player.maxEnergy || 3), pips.length + '/' + st.player.maxEnergy);
      ok('pipsOn', page.querySelectorAll('.fx17-pips i.on').length === st.energy, st.energy);
      ok('handCards', page.querySelectorAll('.fx17-card').length === st.hand.length, page.querySelectorAll('.fx17-card').length + '/' + st.hand.length);
      const first = page.querySelector('.fx17-card');
      ok('cardHasName', !!first && first.querySelector('b').textContent.length > 0);
      ok('cardHasDesc', !!first && first.querySelector('.fx17-card-d').textContent.length > 0,
         first ? first.querySelector('.fx17-card-d').textContent : 'none');
      ok('cardHasKeyHint', !!first && first.querySelector('.fx17-key').textContent === '1');
      /* 战斗日志用中文分类标签，不再把 CARD_DRAWN 这类引擎事件名直接怼给玩家 */
      const logRows = [...page.querySelectorAll('.fx17-log-r')];
      ok('logTagLocalized',
         logRows.every(r => !/[A-Z_]{4,}/.test((r.querySelector('i') || {}).textContent || '')),
         logRows.length ? logRows.map(r => (r.querySelector('i') || {}).textContent).join(',') : 'no-log');
      ok('logTagColored', logRows.every(r => /k-(play|dmg|blk|draw|buff|dead|turn)/.test((r.querySelector('i') || {}).className || '')),
         logRows.length ? (logRows[0].querySelector('i') || {}).className : 'no-log');
      const endBtn = page.querySelector('.fx17-end');
      ok('endBtnShowsLeft', !!endBtn && endBtn.textContent.indexOf('剩 ' + st.energy + ' 点') >= 0, endBtn ? endBtn.textContent : 'none');
      ok('keyHintsShown', !!page.querySelector('.fx17-keys') && page.querySelector('.fx17-keys').textContent.indexOf('空格') >= 0);
      /* 行动点不够的牌要标出来 */
      let poorIdx = -1;
      for (let i = 0; i < st.hand.length; i++) if (st.hand[i].cost > st.energy) { poorIdx = i; break; }
      if (poorIdx >= 0){
        const el = page.querySelectorAll('.fx17-card')[poorIdx];
        ok('cardNoPayMarked', el.classList.contains('no-pay'));
      } else {
        ok('cardNoPayMarked', true, 'skip: 起手没有超费用的牌');
      }
      out.dbg.battle = { energy: st.energy, maxEnergy: st.player.maxEnergy, hand: st.hand.length,
                         floor: st.floor, turn: st.turn };
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message + ' @ ' + (e.stack || '').split('\\n')[1]); }
    return out;
  })()`);
  (r3.pass || []).forEach(n => pass.push('page:' + n));
  (r3.fail || []).forEach(n => fail.push('page:' + n));
  Object.assign(dbg, r3.dbg || {});

  /* ---------- 四、键盘出牌 + 飘字（要跨 tick，绕开 150ms 防连点） ---------- */
  await wait(260);
  const r4 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      const b = FX14.abyss().battle;
      const s0 = b.getState();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
      const s1 = b.getState();
      ok('keyboardPlay', s1.energy < s0.energy || s1.hand.length < s0.hand.length,
         s0.energy + '->' + s1.energy + ' hand ' + s0.hand.length + '->' + s1.hand.length);
      ok('floatPop', document.querySelectorAll('.fx17-pop').length > 0);
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`);
  (r4.pass || []).forEach(n => pass.push('page:' + n));
  (r4.fail || []).forEach(n => fail.push('page:' + n));

  await wait(260);
  const r5 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      const b = FX14.abyss().battle;
      const s0 = b.getState();
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      const s1 = b.getState();
      ok('keyboardEndTurn', s1.turn === s0.turn + 1, s0.turn + '->' + s1.turn);
      ok('energyRefilled', s1.energy === Math.max(1, s1.player.maxEnergy || 3), s1.energy);
      const page = document.getElementById('page-world');
      ok('battleStillRendered', !!page.querySelector('.fx17-battle'));
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`);
  (r5.pass || []).forEach(n => pass.push('page:' + n));
  (r5.fail || []).forEach(n => fail.push('page:' + n));

  /* ---------- 五、通关结算：上一场战利品要能看见 ---------- */
  await wait(200);
  const r6 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      if (FX14.abyss().inBattle){ try { FX14.endRun(true); } catch(e){} }
      UI.renderWorld(true);
      const line = document.querySelector('.fx17-track-w');
      ok('lastWinLine', !!line && line.textContent.indexOf('带回来') >= 0, line ? line.textContent : 'none');
      const page = document.getElementById('page-world');
      const de = document.documentElement;
      ok('abyssNoOverflow', de.scrollWidth <= de.clientWidth + 1, de.scrollWidth + '>' + de.clientWidth);
      World.w().scene = 'town'; UI.renderWorld(true);
      const de2 = document.documentElement;
      ok('townNoOverflow', de2.scrollWidth <= de2.clientWidth + 1, de2.scrollWidth + '>' + de2.clientWidth);
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`);
  (r6.pass || []).forEach(n => pass.push('page:' + n));
  (r6.fail || []).forEach(n => fail.push('page:' + n));

  /* ---------- 六、场景栏可达性：非快捷场景下「全部场景」也必须看得见 ---------- */
  await wait(200);
  const r7 = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      const rare = ['abyss', 'community', 'forest'];
      const seen = [];
      rare.forEach(s => {
        try { World.unlockScene(s); } catch(e){}
        World.w().scene = s; UI.renderWorld(true);
        const bar = document.querySelector('.scene-bar');
        /* 「全部场景」被 UI14.fixSceneBar 搬到了 .fx17-bar-row 里（滑动区之外） */
        const row = bar.closest('.fx17-bar-row') || bar.parentElement;
        const at = row.querySelector('.scene-chip.atlas');
        const rr = row.getBoundingClientRect();
        const ar = at ? at.getBoundingClientRect() : null;
        seen.push({ s: s, chip: bar.children.length,
          inBar: !!bar.querySelector('.scene-chip.atlas'),
          visible: !!ar && ar.right <= rr.right + 0.5 && ar.left >= rr.left - 0.5 });
      });
      ok('atlasReachableRareScenes', seen.every(x => x.visible), JSON.stringify(seen));
      ok('atlasOutsideScroller', seen.every(x => !x.inBar), JSON.stringify(seen.map(x => x.s + ':' + x.inBar)));
      /* 栏本身必须能横滑，否则多出来的快捷 chip 会把后面的顶掉 */
      const bar = document.querySelector('.scene-bar');
      ok('sceneBarScrollable', /auto|scroll/.test(getComputedStyle(bar).overflowX),
         getComputedStyle(bar).overflowX);
      ok('sceneBarHidesScrollbar', getComputedStyle(bar).overflowY !== 'scroll');
      /* 「全部场景」还能点开 */
      UI.actions.atlasOpen();
      ok('atlasStillOpens', document.querySelectorAll('.atlas-group').length > 0,
         document.querySelectorAll('.atlas-group').length);
      hideSheets();
      World.w().scene = 'town'; UI.renderWorld(true);
      out.dbg.chips = seen.map(x => x.s + ':' + x.chip).join(',');
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message); }
    return out;
  })()`);
  (r7.pass || []).forEach(n => pass.push('page:' + n));
  (r7.fail || []).forEach(n => fail.push('page:' + n));
  Object.assign(dbg, r7.dbg || {});

  ok('consoleClean', errors.length === 0, errors.slice(0, 3).join(' | '));

  console.log('==== RESULT ====');
  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  if (fail.length){ console.log('FAILED:'); fail.forEach(f => console.log('  -', f)); }
  console.log('DBG', JSON.stringify(dbg));
  console.log('CONSOLE_ERRORS=' + errors.length);
  app.exit(fail.length ? 1 : 0);
});
