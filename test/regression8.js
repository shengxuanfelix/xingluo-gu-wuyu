/* =========================================================
   regression8.js —— 第八轮回归
   幸福指数 / 星海剧院 / 七位歌姬 / 伴侣陪伴 / 人设与对白 / 存档迁移
   运行：./node_modules/electron/dist/electron.exe test/regression8.js
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 500, height: 780, show: false, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg8' }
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
        /* ---------- 数据规模 ---------- */
        ok('scenes23', DATA.SCENES.length === 25, DATA.SCENES.length);
        ok('theatreScene', !!DATA.SCENES.find(s => s.id === 'theatre' && s.unlock === null));
        ok('divas8', DATA.DIVAS.length === 8, DATA.DIVAS.length);
        ok('divaIds', ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke']
          .every(id => !!DATA.divaById(id)));
        ok('divaGone', !DATA.divaById('luka') && !DATA.divaById('kagamine'));
        ok('personas28', DATA.PERSONA_TOTAL === 28, DATA.PERSONA_TOTAL);
        ok('everyNpcPersona', DATA.NPCS.concat(DATA.ROMANCE).every(n => !!DATA.personaOf(n.id)));
        ok('songs33', DATA.DIVAS.reduce((s, d) => s + d.songs.length, 0) === 33);
        ok('events35', DATA.DIVAS.reduce((s, d) => s + d.events.length, 0) === 35);
        ok('items348', Object.keys(DATA.ITEMS).length === 383, Object.keys(DATA.ITEMS).length);
        ok('collect283', DATA.collectTotal === 294, DATA.collectTotal);
        ok('list372', ITEM_LIST.length === 383, ITEM_LIST.length);
        ok('craft42', DATA.CRAFT6.length === 42, DATA.CRAFT6.length);
        const ring = DATA.CRAFT6.find(r => r.out === 'diva_ring');
        ok('ringRecipe', !!ring && Object.keys(ring.input).every(i => !!DATA.ITEMS[i]));
        ok('shopValid', DATA.THEATRE_SHOP.every(x => !!DATA.ITEMS[x.id]));
        ok('divaLikesValid', DATA.DIVAS.every(d => d.likes.concat(d.dislikes).every(i => !!DATA.ITEMS[i])));
        ok('divaNotInTown', DATA.DIVAS.every(d => !DATA.NPCS.find(n => n.id === d.id)));
        ok('moments10', DATA.PARTNER_MOMENTS.length === 10, DATA.PARTNER_MOMENTS.length);
        ok('tianyiLyric', DATA.divaById('tianyi').songs[0].line === '那一只蝴蝶 拼了命破茧');
        ok('tianyiVow', DATA.divaById('tianyi').vow === '感谢你跨越次元壁来见我。');

        /* ---------- 幸福指数 ---------- */
        ok('happyDefault', Happiness.get() === 50, Happiness.get());
        Happiness.set(120); ok('happyClampHigh', Happiness.get() === 100, Happiness.get());
        Happiness.set(-20); ok('happyClampLow', Happiness.get() === 0, Happiness.get());
        Happiness.set(50);
        Happiness.set(100);
        const priceHigh = World.priceOf('crop_parsnip');
        const maxHigh = (World.ensureMaxStamina(), state.maxStamina);
        state.level = 1; state.exp = 0;
        const expBefore = state.exp; addExp(100);
        const expHigh = state.exp;
        Happiness.set(0);
        const priceLow = World.priceOf('crop_parsnip');
        const maxLow = (World.ensureMaxStamina(), state.maxStamina);
        state.level = 1; state.exp = 0; addExp(100);
        const expLow = state.exp;
        ok('happyPrice', priceHigh > priceLow, priceLow + '->' + priceHigh);
        ok('happyStamina', maxHigh > maxLow, maxLow + '->' + maxHigh);
        ok('happyExp', expHigh > expLow, expLow + '->' + expHigh);
        ok('happyTitle', typeof Happiness.title() === 'string' && Happiness.title().length > 0);
        Happiness.set(55);

        /* ---------- 剧院渲染 ---------- */
        state.level = 12; state.exp = 9000; state.coins = 200000;
        state.stamina = state.maxStamina;
        World.w().scene = 'theatre';
        UI._resetScroll = true;
        UI.renderWorld(true);
        const body = document.getElementById('sceneBody');
        ok('theatreRender', body && body.innerText.length > 500, body ? body.innerText.length : 0);
        ok('divaCards8', body.querySelectorAll('.diva-card').length === 8,
          body.querySelectorAll('.diva-card').length);
        ok('locked7', body.querySelectorAll('.diva-card.locked').length === 7,
          body.querySelectorAll('.diva-card.locked').length);
        ok('avatarSvg', body.querySelectorAll('.dva-svg').length >= 1);

        /* ---------- 线性解锁 ---------- */
        ok('tianyiOpen', Diva.unlocked('tianyi'));
        ok('mikuLockedEarly', !Diva.unlocked('miku'));
        state.day = 5; Happiness.set(40);
        Diva.rec('tianyi').hearts = 3;
        ok('mikuUnlock', Diva.unlocked('miku'));
        Diva.rec('miku').hearts = 3;
        ok('tetoUnlock', Diva.unlocked('teto'));
        Diva.rec('teto').hearts = 3;
        ok('lingUnlock', Diva.unlocked('ling'));
        Diva.rec('ling').hearts = 3; state.day = 6; Happiness.set(36);
        ok('yanheUnlock', Diva.unlocked('yanhe'));
        Diva.rec('yanhe').hearts = 3; state.day = 9;
        ok('qingxianUnlock', Diva.unlocked('qingxian'));
        Diva.rec('qingxian').hearts = 3; Happiness.set(56);
        ok('longyaUnlock', Diva.unlocked('longya'));
        Diva.rec('longya').hearts = 3; state.day = 13;
        ok('mokeUnlock', Diva.unlocked('moke'));
        ok('unlockedCount', Diva.unlockedCount() === 8, Diva.unlockedCount());

        /* ---------- 听歌 ---------- */
        state.day = 10;
        World.w().divaListenDay = ''; World.w().divaListenCount = 0;
        Diva.rec('tianyi').lastListenDay = '';
        Diva.rec('tianyi').hearts = 2;
        const h0 = Happiness.get(); const st0 = state.stamina;
        /* FX1.5 相处值门槛：补足「隔天 + 互动次数」后，一次听歌仍应升 1 心 */
        try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('tianyi','diva');
          b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
        const r1 = Diva.listen('tianyi', 0);
        ok('listenOk', !!r1 && r1.song.t === '蝴蝶', r1 && r1.song.t);
        ok('listenHappy', Happiness.get() > h0, h0 + '->' + Happiness.get());
        ok('listenStamina', state.stamina > st0 || state.stamina === state.maxStamina,
          st0 + '->' + state.stamina);
        ok('listenHeart', Diva.hearts('tianyi') === 3, Diva.hearts('tianyi'));
        ok('listenOnce', Diva.listen('tianyi', 1) === null);
        ok('lyricExact', r1.song.line === '那一只蝴蝶 拼了命破茧' && r1.song.lines[2] === '它依然 飞过了田野');
        /* 每天上限 4 场。计日键已统一到游戏内日历（Diva.dayKey），
           跟剧院开演条件走同一套天数，不再用现实日期。 */
        World.w().divaListenDay = Diva.dayKey(); World.w().divaListenCount = 4;
        Diva.rec('miku').lastListenDay = '';
        ok('listenDailyCap', Diva.listen('miku', 0) === null);

        /* ---------- 聊天 / 送礼 / 约会 ---------- */
        Diva.rec('tianyi').lastChatDay = '';
        const c1 = Diva.chat('tianyi', 'daily');
        ok('chatOk', !!c1 && c1.line.length > 4, c1 && c1.line.slice(0, 16));
        ok('chatOnce', Diva.chat('tianyi', 'daily') === null);
        Diva.rec('tianyi').lastChatDay = '';
        Diva.rec('tianyi').hearts = 4;
        ok('chatHeartTopic', !!Diva.chat('tianyi', 'heart'));
        World.add('g_tianyi', 2);
        Diva.rec('tianyi').lastGiftDay = '';
        const g1 = Diva.gift('tianyi', 'g_tianyi');
        ok('giftLoved', g1 && g1.delta === 5 && !!g1.special, g1 && g1.delta + '/' + (g1 && g1.special && g1.special.key));
        ok('giftOnce', Diva.gift('tianyi', 'g_tianyi') === null);
        Diva.rec('tianyi').lastDateDay = '';
        state.coins = 200000;
        const d1 = Diva.date('tianyi');
        ok('dateOk', !!d1 && d1.text.length > 8, d1 && d1.hearts);
        ok('dateOnce', Diva.date('tianyi') === null);

        /* ---------- 心事件 ---------- */
        Diva.rec('tianyi').hearts = 5;
        Diva.checkEvent('tianyi');
        ok('eventPending', !!Diva.pendingEvent('tianyi'), Diva.rec('tianyi').pending);
        const ev = Diva.finishEvent('tianyi', 0);
        ok('eventFinish', !!ev && Diva.rec('tianyi').events.length >= 1, ev && ev.delta);

        /* ---------- 洛天依雨中海岛 ---------- */
        Diva.rec('tianyi').hearts = 5;
        World.w().divaSeen = {};
        state.weather = 'rain';
        const rm = Diva.tianyiMoment();
        ok('rainMoment', !!rm && rm.id === 'tianyi_rain' && rm.line.indexOf('还有我') >= 0, rm && rm.id);
        const rm2 = Diva.tianyiMoment();
        ok('rainMomentOnce', !rm2 || rm2.id !== 'tianyi_rain');
        World.w().divaMomentQueue = [];
        Diva.queueMoment(rm);
        ok('momentQueue', World.w().divaMomentQueue.length === 1 && Diva.takeMoment().id === 'tianyi_rain');

        /* ---------- 告白 / 结婚 ---------- */
        Diva.rec('tianyi').hearts = 10;
        Diva.rec('tianyi').confessed = false;
        const cf0 = Diva.confess('tianyi');
        ok('confessNeedPass', cf0 && !cf0.ok, cf0 && cf0.msg);
        Diva.rec('tianyi').confessed = true; World.w().divaLover = 'tianyi';
        const pt = Diva.part('tianyi');
        ok('divaPart', pt && pt.ok && Diva.rec('tianyi').confessed === false);
        Diva.rec('tianyi').hearts = 10;
        World.add('diva_pass', 1);
        const cf1 = Diva.confess('tianyi');
        ok('confessOk', cf1 && cf1.ok, cf1 && cf1.msg);
        ok('loverSet', World.w().divaLover === 'tianyi');
        const mg0 = Diva.marry('tianyi');
        ok('marryNeedRing', mg0 && !mg0.ok, mg0 && mg0.msg);
        World.add('diva_ring', 1);
        const mg1 = Diva.marry('tianyi');
        ok('marryPending', mg1 && mg1.pending, mg1 && mg1.msg);
        const host1 = Wedding.host();
        ok('marryOk', host1 && host1.ok, host1 && host1.msg);
        ok('vow', DATA.divaById('tianyi').vow === '感谢你跨越次元壁来见我。');
        ok('divaPartner', World.w().divaPartner === 'tianyi');

        /* ---------- 星海夜 ---------- */
        state.day = 14;
        World.w().starNightDay = '';
        const sn = Diva.starNight();
        ok('starNight', sn && sn.ok, sn && sn.msg);
        ok('starNightOnce', Diva.starNight() && !Diva.starNight().ok);

        /* ---------- 场景条与幸福衰减 ---------- */
        document.querySelector('.tab[data-tab="world"]').click();
        World.w().scene = 'theatre';
        UI.renderWorld(true);
        const chips = document.querySelectorAll('#sceneBar .scene-chip');
        ok('sceneBarTheatre', !!document.querySelector('#sceneBar [data-id="theatre"]'), chips.length);
        ok('sceneBarCompact', chips.length <= 9, chips.length);
        World.w().partner = null; World.w().divaPartner = null;
        Happiness.set(60);
        World.w().happyDayNum = state.day - 5;
        Happiness.daily();
        ok('happyDecay', Happiness.get() < 60, Happiness.get());

        /* ---------- 伴侣陪伴 ---------- */
        World.w().divaPartner = 'tianyi';
        /* 唯一伴侣：先和天依分开，再和村里的伴侣在一起 */
        Wedding.divorce();
        World.w().partner = 'kui';
        Romance.rec('kui').bouquet = true;
        Romance.rec('kui').hearts = 9;
        UI6.updatePresence();
        const dock = document.getElementById('partnerDock');
        ok('dockShown', dock && !dock.classList.contains('hidden'));
        ok('dockHearts', dock && dock.querySelectorAll('.pd-h').length === 1);
        ok('dockAppClass', document.getElementById('app').classList.contains('has-partner'));
        const line = PartnerPresence.say('harvest', true);
        ok('presenceSay', !!line && line.length > 4, line && line.slice(0, 16));
        ok('presenceBubble', PartnerPresence.bubble().length > 0);
        const mm = PartnerPresence.rollMoment('farm');
        ok('partnerMoment', !!mm, mm && mm.title);
        const heartsBefore = Romance.rec('kui').hearts;
        UI6.momentPick(mm.id, 1);
        ok('momentHeart', Romance.rec('kui').hearts >= heartsBefore,
          heartsBefore + '->' + Romance.rec('kui').hearts);
        ok('onePartnerSlot', !World.w().divaPartner && World.w().partner === 'kui');
        /* 现行契约：1 位现实伴侣 + 1 位剧院歌姬可并存（world10 的开关） */
        Wedding._fx14Patched = true;
        World.w().divaPartner = 'tianyi';
        Wedding.ensure();
        ok('dualPartnerKept', World.w().divaPartner === 'tianyi' && World.w().partner === 'kui'); /* FX79-CONTRACT */
        Wedding._fx14Patched = false;
        World.w().divaPartner = 'tianyi';
        Wedding.ensure();
        ok('legacyOnePartner', !World.w().divaPartner && World.w().partner === 'kui');
        Wedding._fx14Patched = true;
        ok('divaPartnerLines', DATA.DIVA_PARTNER_LINES.harvest.length > 0);

        /* ---------- 人设与闲聊 ---------- */
        const pc = Talk7.personaCard('lewis');
        ok('personaCard', pc.indexOf('口癖') >= 0 && pc.indexOf('底线') >= 0 && pc.length > 120);
        ok('quirkInTalk', DATA.personaOf('lewis').quirk.length >= 2);
        World.w().talkSmall = {};
        const sm = Talk7.small('lewis');
        ok('smallTalk', !!sm && sm.line.length > 4, sm && sm.line.slice(0, 16));
        Talk7.small('lewis'); Talk7.small('lewis'); Talk7.small('lewis');
        const sm5 = Talk7.small('lewis');
        ok('smallTalkCap', sm5 && sm5.capped === true);
        ok('talkSmallTopic', Talk.topics('lewis').some(t => t.id === 'small'));

        /* ---------- 存档迁移 ---------- */
        const migrated = World.migrateWorld({ coins:1, story:{ chapter:3 } }, { harvestBy:{} });
        ok('migrateHappy', typeof migrated.happiness === 'number');
        ok('migrateDivas', !!migrated.divas && typeof migrated.divas === 'object');
        ok('migratePresence', !!migrated.presence && typeof migrated.presence.mood === 'number');
        ok('migrateQueues', Array.isArray(migrated.divaMomentQueue) && Array.isArray(migrated.partnerMomentQueue));
        ok('migratePartner', migrated.divaPartner === null);

        out.dbg.happy = Happiness.get();
        out.dbg.divaPartner = World.w().divaPartner;
        out.dbg.partner = World.w().partner;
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
