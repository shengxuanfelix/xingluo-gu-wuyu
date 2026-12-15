/* =========================================================
   regression9.js —— 星洛谷狂想曲 FX1.4
   村长家 / 晟轩 / 小知识 / 唯一伴侣 / 村长主持婚礼 / 天依婚礼
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 500, height: 780, show: false, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg9' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state/i.test(msg)){
      errors.push(msg.slice(0, 300));
    }
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2000);

  let res;
  try {
    res = await win.webContents.executeJavaScript(`(async () => {
      const out = { pass:[], fail:[], dbg:{} };
      const ok = (n, v, extra) => {
        if (v) out.pass.push(n);
        else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : ''));
      };
      try {
        /* ---------- 命名与规模 ---------- */
        ok('title', document.title === '星洛谷狂想曲', document.title);
        ok('winTitle', (document.querySelector('.win-title')||{}).textContent.indexOf('星洛谷狂想曲') >= 0);
        ok('verChip', (document.querySelector('.ver-chip')||{}).textContent === 'FX8.0');
        ok('helpVer', document.querySelector('.help-body') && document.querySelector('.help-body').innerText.indexOf('FX8.0') >= 0);
        ok('scenes23', DATA.SCENES.length === 25, DATA.SCENES.length);
        ok('villageScene', !!DATA.SCENES.find(s => s.id === 'villagehome' && s.unlock === null));
        ok('npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
        ok('shengxuan', !!DATA.npcById('shengxuan'));
        ok('sxPersona', !!DATA.personaOf('shengxuan'));
        ok('personas28', DATA.PERSONA_TOTAL === 28, DATA.PERSONA_TOTAL);
        /* FX2.0：晟轩的 12 条攻略并入卡池（g21_*），25 → 37 */
        ok('tips37', DATA.SX_TIPS.length === 37, DATA.SX_TIPS.length);
        ok('story6', DATA.SX_STORY.length === 6, DATA.SX_STORY.length);
        ok('items348', Object.keys(DATA.ITEMS).length === 383, Object.keys(DATA.ITEMS).length);
        ok('collect283', DATA.collectTotal === 294, DATA.collectTotal);
        ok('list372', ITEM_LIST.length === 383, ITEM_LIST.length);
        ok('birthday28', !!DATA.BIRTHDAYS.shengxuan);
        ok('sxIsFan', DATA.SX_LINES.fan.length >= 6 && DATA.SX_TIPS.some(t => t.tag === '天依'));

        /* ---------- 村长家渲染 ---------- */
        state.day = 20; state.level = 12; state.coins = 200000; state.stamina = state.maxStamina;
        Happiness.set(55);
        document.querySelector('.tab[data-tab="world"]').click();
        World.w().scene = 'villagehome';
        UI._resetScroll = true;
        UI.renderWorld(true);
        const body = document.getElementById('sceneBody');
        /* FX1.4：村长家追加「山谷记录」卡，卡片数由 4 增至 5（>=4 且必须含记录入口） */
        ok('villageRender', body && body.querySelectorAll('.card').length >= 4 && body.innerText.length > 200 &&
          body.innerText.indexOf('山谷记录') >= 0, body && body.innerText.length);
        ok('sxCard', body.querySelectorAll('.sx-hero').length >= 1);
        ok('weddingAltar', !!body.querySelector('.wedding-altar'));
        ok('tianyiWall', !!body.querySelector('.tianyi-wall, .tianyi-wall-card'));
        ok('guideBtn', !!body.querySelector('[data-act="sxGuide"]'));

        /* ---------- 晟轩：小知识 / 故事 / 邀请 ---------- */
        const t1 = Shengxuan.dailyTip();
        ok('dailyTip', !!t1 && Shengxuan.tipCount() === 1, t1 && t1.id);
        ok('tipOnce', Shengxuan.dailyTip() === null);
        ok('sxHeart', Shengxuan.hearts() >= 1, Shengxuan.hearts());
        /* FX2.0 新增「攻略」这一类（g21_*），tag 白名单同步加一项 */
        ok('tipReward', /天依|农事|剧院|婚姻|彩蛋|地图|鱼塘|酒窖|献祭|矿洞|歌姬|心情|攻略/.test(t1.tag));
        const st = Shengxuan.nextStory();
        ok('storyFirst', !!st && st.id === 'sx1', st && st.id);
        Shengxuan.finishStory('sx1');
        ok('storyDone', Shengxuan.ensure().storyDone.indexOf('sx1') >= 0);
        World.w().sxInvite = { day: state.day, line: '来坐坐', tip: null };
        UI7.openInvite();
        ok('inviteUi', document.getElementById('pickerBody').innerText.indexOf('晟轩找上门来') >= 0);
        hideSheets();
        Shengxuan.declineInvite();
        ok('inviteDecline', !World.w().sxInvite);

        /* ---------- 求婚 → 村长家婚礼 ---------- */
        Romance.rec('kui').hearts = 10;
        Romance.rec('kui').bouquet = true;
        World.add('ring', 2);
        const r0 = Romance.propose('kui');
        ok('proposePending', r0 && r0.ok && r0.pending, JSON.stringify(r0));
        ok('notPartnerYet', !World.w().partner);
        const h0 = Wedding.host();
        ok('hostNpc', h0 && h0.ok, h0 && h0.msg);
        ok('partnerKui', World.w().partner === 'kui');
        ok('candy', World.inv('sx_candy') >= 3);
        ok('tianyiScheduled', Wedding.ensure().tianyiDay === 23, Wedding.ensure().tianyiDay);
        ok('daysLeft3', Wedding.tianyiDaysLeft() === 3, Wedding.tianyiDaysLeft());

        /* ---------- 唯一伴侣 ---------- */
        Diva.rec('miku').hearts = 10;
        Diva.rec('miku').confessed = true;
        World.add('diva_ring', 2);
        const m0 = Diva.marry('miku');
        ok('onePartnerMarryBlocked', m0 && !m0.ok, m0 && m0.msg);
        Diva.rec('tianyi').hearts = 10;
        Diva.rec('tianyi').confessed = true;
        ok('onePartnerConfessBlocked', Diva.confess('tianyi').ok === false);

        /* ---------- 天依婚礼 ---------- */
        state.day = 23;
        const tw = Wedding.checkTianyiWedding();
        ok('tianyiWedding', !!tw && World.w().tianyiLocked === true);
        ok('tianyiStatus', Diva.status('tianyi') === '晟轩的新娘', Diva.status('tianyi'));
        ok('tianyiPhoto', World.inv('sx_photo') >= 1);
        ok('tianyiLoverCleared', World.w().divaLover !== 'tianyi');
        Diva.rec('tianyi').lastListenDay = '';
        Diva.rec('tianyi').hearts = 6;
        World.w().divaListenDay = ''; World.w().divaListenCount = 0; World.w().divaMomentQueue = [];
        const ls = Diva.listen('tianyi', 0);
        ok('tianyiCanListen', !!ls, ls && ls.song.t);
        ok('tianyiCantConfess', Diva.confess('tianyi').ok === false);
        ok('tianyiCantDate', Diva.date('tianyi') === null);
        ok('tianyiCantMarry', Diva.marry('tianyi').ok === false);
        UI7.openTianyiWedding();
        ok('tianyiWeddingUi', document.getElementById('pickerBody').innerText.indexOf('晟轩 × 洛天依') >= 0 ||
          document.getElementById('pickerBody').innerText.indexOf('村长家的第三天') >= 0);
        hideSheets();

        /* ---------- 离婚 ---------- */
        const dv = Wedding.divorce();
        ok('divorce', dv && dv.ok && !World.w().partner, dv && dv.name);
        ok('divorceHearts', Romance.rec('kui').hearts <= 7, Romance.rec('kui').hearts);
        ok('divorceNoPartner', !Wedding.partnerId());

        /* ---------- 伴侣迁移：现行契约允许 1 现实 + 1 歌姬 ---------- */
        Wedding._fx14Patched = true;
        World.w().partner = 'kui'; World.w().divaPartner = 'tianyi';
        Wedding.ensure();
        ok('dualPartnerKept', World.w().divaPartner === 'tianyi' && World.w().partner === 'kui'); /* FX79-CONTRACT */
        Wedding._fx14Patched = false;
        World.w().divaPartner = 'tianyi';
        Wedding.ensure();
        ok('legacyMigrateOne', !World.w().divaPartner && World.w().partner === 'kui');
        Wedding._fx14Patched = true;
        World.w().partner = null;

        /* ---------- 小知识册 ---------- */
        UI7.openGuide();
        const gb = document.getElementById('pickerBody');
        ok('guideUi', gb.querySelectorAll('.guide-row').length === DATA.SX_TIPS.length);
        ok('guideLocked', gb.querySelectorAll('.guide-row.locked').length === DATA.SX_TIPS.length - Shengxuan.tipCount());
        hideSheets();

        /* ---------- 晟轩狂热粉丝 ---------- */
        World.w().divas = World.w().divas || {};
        Diva.rec('tianyi').hearts = 8;
        ok('fanKnowsTianyi', Shengxuan.fanLine().length > 4);
        ok('fanWall', DATA.SX_TIPS.filter(t => t.tag === '天依').length >= 3);

        /* ---------- 歌姬伴侣在婚礼台要显示名字 ---------- */
        World.w().divaPartner = 'miku';
        World.w().partner = null;
        Diva.rec('miku').marriedDay = 18;
        World.w().scene = 'villagehome';
        document.querySelector('.tab[data-tab="world"]').click();
        UI._resetScroll = true;
        UI.renderWorld(true);
        const vhTxt = document.getElementById('sceneBody').innerText;
        ok('divaPartnerShown', vhTxt.indexOf(DATA.divaById('miku').name) >= 0, DATA.divaById('miku').name);
        ok('divaPartnerDay', vhTxt.indexOf('第 18 天') >= 0);
        World.w().divaPartner = null;

        /* ---------- 已定婚礼不能再定一场 ---------- */
        Romance.rec('kui').hearts = 10; Romance.rec('kui').bouquet = true;
        Romance.rec('lan').hearts = 10; Romance.rec('lan').bouquet = true;
        World.add('ring', 3);
        const rq1 = Wedding.request('npc', 'kui');
        const rq2 = Wedding.request('npc', 'lan');
        ok('pendingGuard', rq1 && rq1.ok && rq2 && rq2.ok === false, rq2 && rq2.msg);
        ok('pendingKept', Wedding.pending() && Wedding.pending().id === 'kui');
        Wedding.cancel();
        ok('pendingCancel', !Wedding.pending());

        /* ---------- 求婚被拦后不覆盖 ---------- */
        const rk = Wedding.request('npc', 'kui');
        ok('requestAgain', rk && rk.ok);
        Wedding.cancel();

        /* ---------- 晟轩邀请：两天一次 ---------- */
        World.w().sxInvite = null;
        const sxi = Shengxuan.ensure();
        sxi.lastInviteNum = state.day;
        ok('inviteGap', Shengxuan.maybeInvite() === null);
        sxi.lastInviteNum = state.day - 5;
        sxi.lastInviteDay = '';
        const oldRnd = Math.random; Math.random = () => 0.1;
        const inv1 = Shengxuan.maybeInvite();
        Math.random = oldRnd;
        ok('inviteOk', !!inv1 && !!World.w().sxInvite);
        Shengxuan.declineInvite();
        ok('inviteCleared', !World.w().sxInvite);

        /* ---------- 跨页签跳转：goScene 要切到山谷页 ---------- */
        document.querySelector('.tab[data-tab="farm"]').click();
        UI5.goScene('villagehome');
        ok('goSceneTab', (document.querySelector('.tab.active') || {}).dataset.tab === 'world');
        ok('goSceneId', World.w().scene === 'villagehome');

        out.dbg.day = state.day;
        out.dbg.partner = Wedding.partnerId();
        out.dbg.tips = Shengxuan.tipCount();
      } catch (e){
        out.fail.push('EXCEPTION :: ' + (e && e.stack
          ? e.stack.split(String.fromCharCode(10)).slice(0, 3).join(' | ')
          : e));
      }
      return out;
    })()`);
  } catch (e){
    console.log('EVAL_ERROR', e && e.message);
    console.log('PAGE_ERRORS', errors.join('\n'));
    app.exit(1); return;
  }

  await wait(300);
  const total = res.pass.length + res.fail.length;
  console.log('TOTAL=' + total + ' PASS=' + res.pass.length + ' FAIL=' + res.fail.length);
  if (res.fail.length) console.log('FAILED:\n' + res.fail.join('\n'));
  console.log('DBG', JSON.stringify(res.dbg));
  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? '\n' + errors.slice(0, 8).join('\n') : ''));
  app.exit(res.fail.length ? 1 : 0);
});
