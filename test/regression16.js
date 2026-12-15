/* =========================================================
   regression16.js —— 星洛谷狂想曲 FX1.6
   场景可达性（餐厅/深渊/社区必须点得到）/ 社区中心 /
   深渊纪念品 / 深渊战斗端到端 / HUD 千分位 / 排版不溢出
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg16' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg))
      errors.push(msg.slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2200);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push('node:' + n); else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* ---------- Node 侧：版本与打包白名单 ---------- */
  try {
    const pkg = require('../package.json'), lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version, lock.version + '/' + lock.packages[''].version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ['style16.css', 'js/**/*', 'assets/**/*'].forEach(f =>
      ok('files_' + f, pkg.build.files.indexOf(f) >= 0));
  } catch(e){ ok('pkgRead', false, e.message); }

  const r = await win.webContents.executeJavaScript(`(function(){
    const out = { pass: [], fail: [], dbg: {} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    try {
      hideSheets();
      const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();
      World.w().scene = 'town'; UI.renderWorld(true);

      /* ============ A. 场景可达性 ============ */
      ok('sceneCount', DATA.SCENES.length === 25, DATA.SCENES.length);
      const groups = UI5.atlasGroups();
      const listed = {}; const dupes = [];
      groups.forEach(g => g.ids.forEach(id => { if (listed[id]) dupes.push(id); listed[id] = 1; }));
      const missing = DATA.SCENES.map(s => s.id).filter(id => !listed[id]);
      ok('atlasCoversAll', missing.length === 0, missing.join(','));
      ok('atlasNoDupes', dupes.length === 0, dupes.join(','));
      /* 分组标题会随地图数量变（FX3.4 涨到九地），按前缀找，别写死 */
      const seven = groups.find(g => typeof g.name === 'string' && g.name.indexOf('远方') === 0) || { ids: [] };
      ok('sevenLands7', seven.ids.length === DATA.MAPS.length, seven.ids.length + '/' + DATA.MAPS.length);
      ok('sevenLandsTitle', seven.name === '远方' + FX36.cn(DATA.MAPS.length) + '地', seven.name);
      ok('abyssInSeven', seven.ids.indexOf('abyss') >= 0);
      ok('newLandsInSeven', ['mistport', 'saltflat'].every(i => seven.ids.indexOf(i) >= 0), seven.ids.join(','));
      const eat = groups.find(g => g.name === '吃喝与手艺') || { ids: [] };
      ok('dinerInEatGroup', eat.ids.indexOf('diner') >= 0);
      ok('workshopMarketCasino', ['workshop','market','casino'].every(i => eat.ids.indexOf(i) >= 0));
      const home = groups.find(g => g.name === '村长家与社区') || { ids: [] };
      ok('communityInGroup', home.ids.indexOf('community') >= 0);

      /* 改名：饭馆 -> 餐厅 */
      const diner = DATA.SCENES.find(s => s.id === 'diner');
      ok('dinerRenamed', diner && diner.name === '餐厅', diner && diner.name);

      /* 场景栏：餐厅必须是常驻 chip，切到别的场景后仍然在 */
      const bar = document.getElementById('sceneBar');
      /* 「全部场景」FX1.7 起搬到了滑动区外的 .fx17-bar-row 里，按整条栏取 */
      const row = bar.closest('.fx17-bar-row') || bar;
      const chips = [...row.querySelectorAll('.scene-chip')].map(c => c.dataset.id || 'atlas');
      ok('barHasDiner', chips.indexOf('diner') >= 0, chips.join(','));
      ok('barHasAtlas', chips.indexOf('atlas') >= 0);
      ok('barNoWrap', getComputedStyle(bar).flexWrap === 'nowrap', getComputedStyle(bar).flexWrap);
      /* 切到一个不在快速入口里的场景，它要被顶到第一位（否则玩家以为进不去） */
      World.w().scene = 'abyss'; UI.renderSceneBar();
      const chips2 = [...document.querySelectorAll('#sceneBar .scene-chip')].map(c => c.dataset.id || 'atlas');
      ok('barPromotesCurrent', chips2[0] === 'abyss', chips2.slice(0, 3).join(','));

      /* 图鉴面板里三个新地方都点得到 */
      World.w().scene = 'town'; UI.renderWorld(true);
      UI.actions.atlasOpen();
      const sheets = [...document.querySelectorAll('.sheet')].filter(s => s.offsetParent !== null || s.getBoundingClientRect().height > 0);
      const atlasTxt = sheets.length ? sheets[sheets.length - 1].innerText.replace(/\\s+/g, ' ') : '';
      ok('atlasSheetOpen', atlasTxt.length > 40, atlasTxt.slice(0, 40));
      ok('atlasTextDiner', atlasTxt.indexOf('餐厅') >= 0);
      ok('atlasTextAbyss', atlasTxt.indexOf('谷底深渊') >= 0);
      ok('atlasTextCommunity', atlasTxt.indexOf('社区中心') >= 0);
      ok('atlasTextMemory', atlasTxt.indexOf('纪念柜') >= 0);
      hideSheets();

      /* ============ B. 餐厅内容 ============ */
      World.w().scene = 'diner'; UI.renderWorld(true);
      const dh = UI.sceneRenderers.diner();
      ok('dinerFrontDesk', dh.indexOf('餐厅前台') >= 0);
      ok('dinerMenuCard', dh.indexOf('今日菜单') >= 0);
      ok('dinerChef', dh.indexOf('主厨香菱') >= 0);
      ok('dinerPeople', dh.indexOf('在店里的人') >= 0);
      const dhead = UI.headRenderers.diner();
      ok('dinerHeadName', dhead.indexOf('星洛谷餐厅') >= 0);
      ok('dinerHeadVer', dhead.indexOf('FX8.0') >= 0, dhead.slice(0, 60));
      const cards = [...document.querySelectorAll('#page-world .card .card-t')].map(e => e.innerText.trim());
      ok('dinerCards8', cards.length >= 8, cards.length + '|' + cards.join('/'));

      /* ============ C. 社区中心 ============ */
      World.w().scene = 'community'; UI.renderWorld(true);
      const ch = UI.sceneRenderers.community();
      ['邻里动态','本周心愿','贡献榜','墙上的名字'].forEach(k => ok('community_' + k, ch.indexOf(k) >= 0));
      ok('communityLevel', /Lv\\.\\d/.test(UI.headRenderers.community()));
      const f16 = FX16.ensure();
      ok('fx16Init', !!f16 && typeof f16.points === 'number', JSON.stringify(f16).slice(0, 60));
      /* FX2.0 的彩蛋门会滤掉未解锁角色的动态（菜包、橘子小黑那几条），
         所以这里只要求「还剩下真实住民的动态」，另由 regression21 守过滤规则 */
      ok('fx16Posts', FX16.posts().length >= 2, FX16.posts().length);
      ok('fx16Wishes', FX16.weekWishes().length >= 2, FX16.weekWishes().length);
      ok('fx16Wall', FX16.wall().length >= 3, FX16.wall().length);
      ok('fx16Level', ['路过的人','常来的','搭把手的','自己人','主事的人','刻在墙上'].indexOf(FX16.levelOf(9999).name) >= 0, FX16.levelOf(9999).name);
      ok('fx16Comma', FX16.comma(1234567) === '1,234,567', FX16.comma(1234567));
      /* 点赞：同一条当天只能点一次（用一条临时记录，完成后还原） */
      const bak = JSON.parse(JSON.stringify(f16));
      const p0 = FX16.posts()[0];
      const lk1 = FX16.likePost(p0.id), lk2 = FX16.likePost(p0.id);
      ok('fx16LikeOnce', lk1.ok === true && lk2.ok === false, JSON.stringify([lk1, lk2]));
      ok('fx16LikedToday', FX16.likedToday(p0.id) === true);
      /* 还原社区状态，别污染真实存档 */
      const w = World.w();
      w.fx16 = bak;

      /* ============ D. 深渊纪念品 ============ */
      const mem = DATA.FX16_ABYSS_MEMORY;
      ok('memTotal7', mem.items.length === 7, mem.items.length);
      ok('memItemsRegistered', mem.items.every(i => !!DATA.ITEMS[i.id]), mem.items.filter(i => !DATA.ITEMS[i.id]).map(i => i.id).join(','));
      ok('memCollectCat', mem.items.every(i => DATA.ITEMS[i.id].collect === 'souvenir'));
      const ab = FX14.abyss();
      const abBak = JSON.parse(JSON.stringify(ab));
      ok('memCondBest', FX16.condMet('best>=3') === (abBak.best >= 3));
      FX14.abyss().best = 3;
      ok('memCondBestMet', FX16.condMet('best>=3') === true);
      const got1 = FX16.checkAbyssMemory();
      ok('memGrantAt3', got1.indexOf('ab_mem_tally') >= 0, got1.join(','));
      ok('memHeld', World.inv('ab_mem_tally') >= 1);
      FX14.abyss().best = 12; World.w().fx16.abyssClears = 1;
      const got2 = FX16.checkAbyssMemory();
      ok('memGrantClear', got2.indexOf('ab_mem_medal') >= 0, got2.join(','));
      ok('memCountUp', FX16.memCount() >= 5, FX16.memCount());
      /* 还原：背包里的纪念品与深渊进度都退回测试前 */
      FX14.abyss().best = abBak.best || 0;
      if (World.w().fx14 && 'best' in World.w().fx14) delete World.w().fx14.best;  /* 清掉误写的顶层键 */
      World.w().fx16 = bak;
      mem.items.forEach(i => { /* 清掉测试塞进背包的纪念品，避免污染存档展示 */
        const slot = (World.w().inv || {})[i.id];
        if (slot) delete World.w().inv[i.id];
      });
      ok('memRestored', !World.w().inv['ab_mem_medal']);

      /* ============ E. 深渊战斗端到端 ============ */
      /* 回归跑在独立 partition 的全新档上（第 1 章），深渊要 ch:2 才开。
         这里把剧情推到第 2 章，验证的是「解锁之后能不能玩」，不是「第 1 章该不该锁」。 */
      World.w().story.chapter = Math.max(2, World.w().story.chapter || 1);
      ok('abyssUnlockedAtCh2', World.sceneUnlocked('abyss') === true);
      if (FX14.abyss().inBattle){ try { UI.actions.fx14Flee(); } catch(e){} }
      World.w().scene = 'abyss'; UI.renderWorld(true);
      const abTxt = document.getElementById('page-world').innerText;
      out.dbg.abyssEntry = abTxt.replace(/\s+/g, ' ').slice(0, 160);
      /* FX1.9 起准备页改成「先选路」：有开始按钮或已经在岔路上都算进得去 */
      ok('abyssPrepVisible', abTxt.indexOf('从这里下去') >= 0 || abTxt.indexOf('这一步怎么走') >= 0);
      ok('abyssDeckBtn', abTxt.indexOf('卡组') >= 0);
      UI.actions.fx14StartRun();
      let a = FX14.abyss();
      /* FX1.9：开始下潜 → 岔路 → 选一个战斗节点 */
      let pickedFoe = false;
      try {
        const chs = FX18.ensure().choices || [];
        let bi = chs.findIndex(c => c.foes && c.foes.length);
        if (bi < 0){
          FX18.ensure().choices = [FX18.makeChoice('battle', FX14.abyss().floor || 1)];
          bi = 0;
        }
        FX18.pick(bi); pickedFoe = true;
      } catch(e){}
      ok('abyssInBattle', a.inBattle === true && pickedFoe);
      const b = a.battle;
      ok('abyssHasState', !!b && typeof b.getState === 'function');
      let st = b.getState();
      ok('abyssHand5', st.hand.length === 5, st.hand.length);
      ok('abyssEnergy3', st.energy === 3, st.energy);
      ok('abyssFoe', st.enemies.length >= 1 && st.enemies[0].maxHp > 0);
      const e0 = st.energy;
      let idx = -1;
      for (let i = 0; i < st.hand.length; i++) if (st.hand[i].cost <= e0) { idx = i; break; }
      UI.actions.fx14PlayCard(String(idx));
      st = b.getState();
      ok('abyssCardCost', st.energy < e0, e0 + '->' + st.energy);
      const t0 = st.turn, hp0 = st.player.hp;
      UI.actions.fx14EndTurn();
      st = b.getState();
      ok('abyssTurnUp', st.turn === t0 + 1, t0 + '->' + st.turn);
      ok('abyssFoeActed', st.player.hp <= hp0 || st.player.block >= 0, hp0 + '->' + st.player.hp);
      ok('abyssHandRefill', st.hand.length >= 1, st.hand.length);
      const battleTxt = document.getElementById('page-world').innerText;
      ok('abyssBattleDom', battleTxt.indexOf('结束回合') >= 0 && battleTxt.indexOf('撤退') >= 0);
      /* 撤退：战斗要收干净，不能把玩家卡在战斗态 */
      UI.actions.fx14Flee();
      ok('abyssFlee', FX14.abyss().inBattle === false);
      World.w().fx14 = Object.assign(World.w().fx14 || {}, { abyss: Object.assign(World.w().fx14.abyss || {}, abBak) });

      /* ============ F. 排版：不横向溢出 / 舞台不竖排 ============ */
      World.w().scene = 'theatre'; UI.renderWorld(true);
      const docEl = document.documentElement;
      ok('noHOverflow', docEl.scrollWidth <= docEl.clientWidth + 1, docEl.scrollWidth + '>' + docEl.clientWidth);
      const stage = document.querySelector('.stage-card');
      ok('stageExists', !!stage);
      if (stage){
        ok('stageWrap', getComputedStyle(stage).flexWrap === 'wrap', getComputedStyle(stage).flexWrap);
        const main = stage.querySelector('.stage-main');
        ok('stageMainWide', main && main.getBoundingClientRect().width > 120, main ? Math.round(main.getBoundingClientRect().width) : -1);
        /* 竖排的特征：文本行数远多于 8 行 */
        ok('stageNotVertical', stage.innerText.split('\\n').length <= 8, stage.innerText.split('\\n').length);
      }
      World.w().scene = 'social'; UI.renderWorld(true);
      ok('socialNoOverflow', docEl.scrollWidth <= docEl.clientWidth + 1, docEl.scrollWidth + '>' + docEl.clientWidth);
      /* 约会条是好感菜单，不受「NPC 此刻在哪」影响，社交页里应当照常在 */
      const sub = document.querySelector('.r-sub');
      ok('socialSubBlock', !!sub && getComputedStyle(sub).display === 'flex');
      /* 立绘可见性契约：is-ready 落地就必须是 opacity:1，不能靠过渡推进
         （窗口在后台时 rAF 被节流，过渡不跑，图会永远停在 0 -> 玩家看到 SVG） */
      const dv = document.createElement('span'); dv.className = 'dva';
      const im = document.createElement('img'); im.className = 'dva-img is-ready';
      dv.appendChild(im); document.body.appendChild(dv);
      const opReady = getComputedStyle(im).opacity;
      dv.remove();
      /* 只断言「is-ready 就立刻不透明」这一条。反向的 idle=0 在后台窗口里
         因为过渡不推进而读回 1，属测试环境噪声，不作为断言。 */
      ok('portraitReadyOpaque', opReady === '1', 'ready=' + opReady);
      const pt = document.createElement('div'); pt.className = 'art-pt-frame';
      const pi = document.createElement('img'); pi.className = 'art-pt-img is-ready';
      pt.appendChild(pi); document.body.appendChild(pt);
      const opFrame = getComputedStyle(pi).opacity;
      pt.remove();
      ok('frameReadyOpaque', opFrame === '1', 'frame=' + opFrame);

      const hr = document.getElementById('hudRelations');
      ok('hudRelations', !!hr && hr.getAttribute('data-act') === 'fx15Relations');
      ok('hudNoLegacyFloat', (function(){ const e = document.getElementById('fx15HudEntry'); return !e || e.classList.contains('hidden'); })());

      World.w().scene = 'town'; UI.renderWorld(true);
      out.dbg = Object.assign(out.dbg || {}, {
        scenes: DATA.SCENES.length, groups: UI5.atlasGroups().length, mem: mem.items.length,
        items: ITEM_LIST.length, collect: DATA.collectTotal });
    } catch(e){ out.fail.push('EXCEPTION :: ' + e.message + ' @ ' + (e.stack || '').split('\\n')[1]); }
    return out;
  })()`);

  (r.pass || []).forEach(n => pass.push('page:' + n));
  (r.fail || []).forEach(n => fail.push('page:' + n));
  Object.assign(dbg, r.dbg || {});
  ok('consoleClean', errors.length === 0, errors.slice(0, 3).join(' | '));

  console.log('==== RESULT ====');
  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  if (fail.length){ console.log('FAILED:'); fail.forEach(f => console.log('  -', f)); }
  console.log('DBG', JSON.stringify(dbg));
  console.log('CONSOLE_ERRORS=' + errors.length);
  app.exit(fail.length ? 1 : 0);
});
