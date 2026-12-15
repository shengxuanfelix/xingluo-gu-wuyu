/* =========================================================
   regression11.js —— 星洛谷狂想曲 FX1.4
   清除全部存档数据（重复 id / 二次确认 / 全量擦除 / 重载）+ 版本命名
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 500, height: 820, show: false, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg11' }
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

  /* Node 侧：打包配置的版本命名 */
  try {
    const pkg = require('../package.json');
    const lock = require('../package-lock.json');
    ok('pkgVersion', pkg.version === require('../package.json').version, pkg.version);
    ok('lockVersion', lock.version === require('../package.json').version && lock.packages[''].version === require('../package.json').version);
    ok('nsisName', pkg.build.nsis.artifactName === '星洛谷狂想曲-FX' + pkg.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');
    ok('noPortable', !pkg.build.portable, 'portable 已按 FX5.2 规则移除');
    ok('desc', pkg.description.indexOf('FX8.0') >= 0);
  } catch(e){ ok('pkgRead', false, e.message); }

  /* ---------- 阶段 1：页面内 UI 流程（不触发重载） ---------- */
  let r1;
  try {
    r1 = await win.webContents.executeJavaScript(`(async () => {
      const out = { pass:[], fail:[], dbg:{} };
      const ok = (n, v, extra) => {
        if (v) out.pass.push(n);
        else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : ''));
      };
      const vis = (id) => {
        const el = document.getElementById(id);
        return !!el && !el.classList.contains('hidden');
      };
      try {
        /* ---- 版本号 ---- */
        ok('title', document.title === '星洛谷狂想曲');
        ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
        ok('helpVer', (document.querySelector('.help-ver')||{}).textContent.indexOf('FX8.0') >= 0);

        /* ---- 重复 id 已消除 ---- */
        ok('noOldId', document.getElementById('btnReset') === null);
        ok('btnResetCount', document.querySelectorAll('[id="btnReset"]').length === 0);
        ok('wipeBtn', !!document.getElementById('btnWipe') &&
          document.getElementById('btnWipe').textContent.indexOf('清除全部存档数据') >= 0);
        ok('timerBtn', !!document.getElementById('btnTimerReset'));
        ok('confirmSheet', !!document.getElementById('confirmSheet') &&
          !!document.getElementById('cfWarn') && !!document.getElementById('cfOk'));
        ok('helpers', typeof resetAll === 'function' && typeof wipeSaveNow === 'function' &&
          typeof wipeStorage === 'function' && typeof confirmSheet === 'function');

        /* ---- 番茄钟重置不再误触清档 ---- */
        try { P.left = 123; } catch(e){}
        document.getElementById('btnTimerReset').click();
        ok('timerNoWipe', !vis('confirmSheet') && wiping === false);
        hideSheets();

        /* ---- 造一份脏存档 ---- */
        state.day = 37; state.coins = 99999; state.harvestTotal = 88;
        state.notes = ['测试便签'];
        state.todos = [{ title:'测试待办', done:false }];
        state.world.__testMark = 12345;
        if (!state.world.divaSeen) state.world.divaSeen = {};
        state.world.divaSeen.tianyiBaozi = true;
        save();
        localStorage.setItem('petfarm_save_v3', 'old-v3');
        localStorage.setItem('petfarm_save_v4', 'old-v4');
        out.dbg.beforeDay = state.day;
        out.dbg.hasSave = !!localStorage.getItem(SAVE_KEY);

        /* ---- 点设置里的清除按钮 → 二次确认 ---- */
        document.getElementById('btnWipe').click();
        ok('confirmShown', vis('confirmSheet'));
        ok('warnText', (document.getElementById('cfWarn').textContent||'').indexOf('非常危险') >= 0);
        ok('detailText', (document.getElementById('cfText').textContent||'').indexOf('无法撤销') >= 0);
        ok('okText', (document.getElementById('cfOk').textContent||'').indexOf('确认清除') >= 0);

        /* ---- 取消：数据必须原封不动 ---- */
        document.getElementById('cfCancel').click();
        ok('cancelCloses', !vis('confirmSheet'));
        ok('cancelBackToSettings', vis('settings'));
        ok('cancelKeepsSave', !!localStorage.getItem(SAVE_KEY) &&
          JSON.parse(localStorage.getItem(SAVE_KEY)).day === 37);
        ok('cancelKeepsOldKeys', localStorage.getItem('petfarm_save_v3') === 'old-v3');
        ok('cancelNoWiping', wiping === false);

        /* ---- 便签清空也走游戏内确认（不再用原生 confirm） ---- */
        document.getElementById('noteClear').click();
        ok('noteConfirm', vis('confirmSheet') &&
          (document.getElementById('cfText').textContent||'').indexOf('1 条便签') >= 0);
        document.getElementById('cfCancel').click();
        ok('noteKept', state.notes.length === 1);

        /* ---- 再次打开确认，留给阶段 2 点「确认清除」 ---- */
        document.getElementById('btnWipe').click();
        ok('confirmReopened', vis('confirmSheet'));
      } catch (e){
        out.fail.push('EXCEPTION :: ' + (e && e.stack
          ? e.stack.split(String.fromCharCode(10)).slice(0, 3).join(' | ') : e));
      }
      return out;
    })()`);
  } catch (e){
    fail.push('page1:EVAL_ERROR :: ' + (e && e.message));
  }
  collect(r1, 'page1');

  /* ---------- 阶段 2：确认 → 擦除 → 重载 ---------- */
  let reloaded = false;
  try {
    const waitReload = new Promise(resolve => {
      win.webContents.once('did-finish-load', () => { reloaded = true; resolve(); });
    });
    /* 先返回再点，避免 executeJavaScript 的执行上下文被 reload 销毁 */
    await win.webContents.executeJavaScript(`new Promise(r => {
      r('scheduled');
      setTimeout(() => { const b = document.getElementById('cfOk'); if (b) b.click(); }, 60);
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
        /* 旧进度没有复活 */
        ok('freshDay', state.day === 1, state.day);
        ok('freshCoins', state.coins === 150, state.coins);
        ok('freshHarvest', state.harvestTotal === 0, state.harvestTotal);
        ok('freshNotes', Array.isArray(state.notes) && state.notes.length === 0);
        ok('freshTodos', Array.isArray(state.todos) && state.todos.length === 0);
        ok('freshWorld', state.world.__testMark === undefined &&
          (!state.world.divaSeen || !state.world.divaSeen.tianyiBaozi));
        ok('freshStamina', state.stamina > 0 && state.stamina <= state.maxStamina,
          state.stamina + '/' + state.maxStamina);

        /* 历史版本存档键也被清掉 */
        ok('oldV3Gone', localStorage.getItem('petfarm_save_v3') === null);
        ok('oldV4Gone', localStorage.getItem('petfarm_save_v4') === null);
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
        /* 清档后允许 0 个存档键（还没自动保存）或 1 个全新档，但绝不能有历史键 */
        ok('noStaleSaveKey', keys.filter(k => /^petfarm_save_v(3|4)$/.test(k)).length === 0 &&
          keys.filter(k => k.indexOf('petfarm_save_v') === 0).length <= 1, keys.join(','));
        const cur = localStorage.getItem(SAVE_KEY);
        ok('savedIsFresh', !cur || JSON.parse(cur).day === 1, cur && JSON.parse(cur).day);

        /* 清档提示被消费，新页面可正常保存 */
        ok('wipeFlagConsumed', sessionStorage.getItem('petfarm_wiped') === null);
        ok('saveEnabled', wiping === false);
        ok('confirmClosed', document.getElementById('confirmSheet').classList.contains('hidden'));
        ok('versionStill', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
        ok('wipeBtnStill', !!document.getElementById('btnWipe'));

        out.dbg.afterDay = state.day;
        out.dbg.keys = keys;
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
