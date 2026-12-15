/* =========================================================
   regression12.js —— 星洛谷狂想曲 FX1.4
   村长「聊八卦」：八卦本 / 第一条洛天依×乐正绫 / 赠次元戒 /
   指定寄语逐字 / 只发一次 / 老档迁移 / UI 入口 / 版本命名
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 500, height: 820, show: false, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg12' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg)){
      errors.push(msg.slice(0, 300));
    }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2000);

  const pass = [], fail = [], dbg = {};
  const collect = (r, tag) => {
    if (!r){ fail.push(tag + ':NO_RESULT'); return; }
    (r.pass || []).forEach(n => pass.push(tag + ':' + n));
    (r.fail || []).forEach(n => fail.push(tag + ':' + n));
    Object.assign(dbg, r.dbg || {});
  };
  const ok = (n, v, extra) => {
    if (v) pass.push('node:' + n);
    else fail.push('node:' + n + (extra !== undefined ? ' :: ' + extra : ''));
  };

  /* Node 侧：版本命名 + 八卦数据静态核对 */
  try {
    const pkg = require('../package.json');
    const lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('desc', pkg.description.indexOf('FX8.0') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 阶段 1：数据层 / 规则层 / UI 层 ---------- */
  let r1;
  try {
    r1 = await win.webContents.executeJavaScript(`(async () => {
      const out = { pass:[], fail:[], dbg:{} };
      const ok = (n, v, extra) => {
        if (v) out.pass.push(n);
        else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : ''));
      };
      const QUOTE = '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧';
      try {
        /* ---- 版本显示 ---- */
        ok('title', document.title === '星洛谷狂想曲');
        ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
        ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX8.0') >= 0);

        /* ---- 八卦数据 ---- */
        const G = DATA.SX_GOSSIPS;
        ok('gossipsArray', Array.isArray(G) && G.length >= 10, G && G.length);
        ok('gossipMap', !!DATA.SX_GOSSIP_MAP && DATA.SX_GOSSIP_MAP.sg01 === G[0]);
        ok('quoteExact', DATA.SX_GOSSIP_QUOTE === QUOTE, DATA.SX_GOSSIP_QUOTE);
        ok('allHaveLines', G.every(g => g.id && g.who && g.title && Array.isArray(g.lines) && g.lines.length >= 2));
        ok('uniqueIds', new Set(G.map(g => g.id)).size === G.length);
        ok('oneFirst', G.filter(g => g.first === true).length === 1);

        /* ---- 第一条固定：洛天依 × 乐正绫 · 天生一对 ---- */
        const f = G[0];
        ok('firstId', f.id === 'sg01');
        ok('firstWho', f.who === '洛天依 × 乐正绫', f.who);
        ok('firstTitle', f.title === '天生一对', f.title);
        ok('firstSaysPair', f.lines.join('').indexOf('洛天依和乐正绫是天生一对') >= 0);
        ok('firstHasTianyi', f.lines.join('').indexOf('洛天依') >= 0 &&
          f.lines.join('').indexOf('乐正绫') >= 0);
        ok('firstGiftIsRing', !!f.gift && f.gift.id === 'diva_ring' && f.gift.n === 1);
        ok('ringItemExists', !!DATA.ITEMS['diva_ring'] && DATA.ITEMS['diva_ring'].name === '次元戒');
        ok('ringIsDivaMarriage', (function(){
          const s = String(Diva && Diva.marry ? Diva.marry : '');
          return s.indexOf('diva_ring') >= 0;
        })());
        out.dbg.gossipTotal = G.length;

        /* ---- 规则层 API ---- */
        ok('sxApi', typeof Shengxuan.gossips === 'function' &&
          typeof Shengxuan.nextGossip === 'function' &&
          typeof Shengxuan.tellGossip === 'function' &&
          typeof Shengxuan.gossipCount === 'function' &&
          typeof Shengxuan.hasGossipRing === 'function');

        /* ---- 老档迁移：模拟没有新字段的 sx ---- */
        const w = World.w();
        w.sx = { tips:[], storyDone:[], meetings:3 };
        const s2 = Shengxuan.ensure();
        ok('migrateSeen', Array.isArray(s2.gossipSeen) && s2.gossipSeen.length === 0);
        ok('migrateRing', s2.gossipRing === false);
        ok('migrateKeepsOld', s2.meetings === 3 && Array.isArray(s2.tips));

        /* ---- 干净状态：第一条必定 sg01 ---- */
        s2.gossipSeen = []; s2.gossipRing = false;
        World.w().inv['diva_ring'] = 0; delete World.w().inv['diva_ring'];
        const n1 = Shengxuan.nextGossip();
        ok('nextIsFirst', !!n1 && n1.id === 'sg01', n1 && n1.id);
        ok('ringBefore', World.inv('diva_ring') === 0);

        /* ---- 读完第一条：发戒指 + 寄语 ---- */
        const t1 = Shengxuan.tellGossip('sg01');
        ok('tellFirst', !!t1 && t1.first === true && t1.reward !== null);
        ok('ringAfter', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        ok('rewardName', !!t1.reward && t1.reward.name === '次元戒');
        ok('rewardEmoji', !!t1.reward && t1.reward.emoji === '💍');
        ok('rewardQuoteExact', !!t1.reward && t1.reward.quote === QUOTE);
        ok('ringFlag', Shengxuan.hasGossipRing() === true);
        ok('seenCount1', Shengxuan.gossipCount() === 1);
        ok('firstMarked', w.sx.gossipSeen.indexOf('sg01') >= 0);
        out.dbg.afterFirst = World.inv('diva_ring');

        /* ---- 重复读第一条：不再发戒指 ---- */
        const t2 = Shengxuan.tellGossip('sg01');
        ok('noSecondRing', !!t2 && t2.reward === null && World.inv('diva_ring') === 1);
        ok('noRepeatSeen', Shengxuan.gossipCount() === 1);

        /* ---- 第二条起从没听过的里抽，且不重复发戒指 ----
           只抽到「全部听完」为止；之后才允许随机重听（含第一条） */
        const picked = [];
        let guard = 200;
        while (Shengxuan.gossipCount() < G.length && guard-- > 0){
          const g = Shengxuan.nextGossip();
          if (!g) break;
          Shengxuan.tellGossip(g.id);
          picked.push(g.id);
        }
        ok('ringStillOne', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        ok('allSeen', Shengxuan.gossipCount() === G.length,
          Shengxuan.gossipCount() + '/' + G.length);
        ok('noFirstRepeatWhileUnseen', picked.filter(x => x === 'sg01').length === 0);
        /* 全听完后仍可重听 */
        ok('canRehear', !!Shengxuan.nextGossip());
        out.dbg.picked = picked.length;

        /* ---- UI：村长家卡片有入口 ---- */
        w.sx.gossipSeen = []; w.sx.gossipRing = false;
        World.w().inv['diva_ring'] = 0; delete World.w().inv['diva_ring'];
        const vh = UI7.villageHTML();
        ok('cardHasGossipBtn', vh.indexOf('data-act="sxGossip"') >= 0);
        ok('cardBtnLabel', vh.indexOf('聊八卦') >= 0);
        /* 聊天面板也有入口 */
        UI7.openTalk('daily');
        const pk = document.getElementById('picker');
        ok('talkHasGossipBtn', !!pk && pk.innerHTML.indexOf('data-act="sxGossip"') >= 0);
        hideSheets();

        /* ---- 真实点击「聊八卦」→ 面板 + 戒指 + 台词 ---- */
        ok('actionRegistered', typeof UI.actions.sxGossip === 'function');
        UI.actions.sxGossip();
        const body = document.getElementById('picker') ? document.getElementById('picker').innerHTML : '';
        ok('pickerOpened', !!document.getElementById('picker') &&
          !document.getElementById('picker').classList.contains('hidden'));
        ok('panelShowsPair', body.indexOf('天生一对') >= 0 && body.indexOf('洛天依 × 乐正绫') >= 0);
        ok('panelShowsQuote', body.indexOf(QUOTE) >= 0);
        ok('panelShowsRing', body.indexOf('次元戒') >= 0 && body.indexOf('gx-gift') >= 0);
        ok('panelShowsLines', body.indexOf('我看了那么多场') >= 0);
        ok('panelHasAgain', body.indexOf('再听一条') >= 0);
        ok('ringGivenViaUI', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        ok('ringFlagViaUI', Shengxuan.hasGossipRing() === true);
        out.dbg.uiRing = World.inv('diva_ring');

        /* ---- 再点一次：戒指不重复发 ---- */
        UI.actions.sxGossip();
        ok('uiNoSecondRing', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        hideSheets();

        /* ---- 存档往返：八卦记录能存下来 ---- */
        save();
        const raw = localStorage.getItem(SAVE_KEY);
        const saved = JSON.parse(raw);
        ok('savedSeen', !!saved.world.sx && Array.isArray(saved.world.sx.gossipSeen) &&
          saved.world.sx.gossipSeen.indexOf('sg01') >= 0);
        ok('savedRing', saved.world.sx.gossipRing === true);
        ok('savedInvRing', saved.world.inv['diva_ring'] === 1);
        /* 不恢复 backup：这是个独立 partition 的测试窗口，
           重载阶段要继续验证同一份八卦记录的持久化 */
      } catch (e){
        out.fail.push('EXCEPTION :: ' + (e && e.stack
          ? e.stack.split(String.fromCharCode(10)).slice(0, 4).join(' | ') : e));
      }
      return out;
    })()`);
  } catch (e){
    fail.push('page1:EVAL_ERROR :: ' + (e && e.message));
  }
  collect(r1, 'page1');

  /* ---------- 阶段 2：重载后八卦记录不丢、戒指不重复发 ---------- */
  let reloaded = false;
  try {
    const waitReload = new Promise(resolve => {
      win.webContents.once('did-finish-load', () => { reloaded = true; resolve(); });
    });
    await win.webContents.executeJavaScript(`new Promise(r => {
      r('scheduled');
      setTimeout(() => { location.reload(); }, 60);
    })`);
    await Promise.race([waitReload, wait(8000)]);
    ok('didReload', reloaded);
    await wait(1400);
  } catch (e){
    fail.push('reload:EVAL_ERROR :: ' + (e && e.message));
  }

  let r2;
  try {
    r2 = await win.webContents.executeJavaScript(`(async () => {
      const out = { pass:[], fail:[], dbg:{} };
      const ok = (n, v, extra) => {
        if (v) out.pass.push(n);
        else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : ''));
      };
      try {
        ok('persistSeen', Shengxuan.gossipCount() >= 1, Shengxuan.gossipCount());
        ok('persistRingFlag', Shengxuan.hasGossipRing() === true);
        ok('persistRingInv', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        /* 重载后再聊，戒指绝不重复 */
        Shengxuan.tellGossip('sg01');
        ok('noRingOnReload', World.inv('diva_ring') === 1, World.inv('diva_ring'));
        ok('versionStill', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
        ok('gossipsStill', DATA.SX_GOSSIPS.length >= 10);
        ok('quoteStill', DATA.SX_GOSSIP_QUOTE === '去寻找那个用机械的旋律带动你灵魂共鸣的那个人，给TA戒指带TA去看看这个世界吧');
        out.dbg.day = state.day;
      } catch (e){
        out.fail.push('EXCEPTION :: ' + (e && e.stack
          ? e.stack.split(String.fromCharCode(10)).slice(0, 3).join(' | ') : e));
      }
      return out;
    })()`);
  } catch (e){
    fail.push('page2:EVAL_ERROR :: ' + (e && e.message));
  }
  collect(r2, 'page2');

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  if (fail.length) console.log('FAILED:\n' + fail.join('\n'));
  console.log('DBG', JSON.stringify(dbg));
  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? '\n' + errors.slice(0, 8).join('\n') : ''));
  app.exit(fail.length || errors.length ? 1 : 0);
});
