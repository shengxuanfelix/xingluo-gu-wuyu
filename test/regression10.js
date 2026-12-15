/* =========================================================
   regression10.js —— FX1.4 剧院扩展
   八位歌姬 / 头像 / 曲库歌词 / 点播台 / 专属礼物 / 雨中看海
   ========================================================= */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 500, height: 820, show: false, frame: false, transparent: true,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg10' }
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
        state.day = 24; state.level = 12; state.coins = 200000; state.stamina = state.maxStamina;
        Happiness.set(60);

        /* ---------- 阵容 ---------- */
        ok('divas8', DATA.DIVAS.length === 8, DATA.DIVAS.length);
        ok('order', ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke']
          .every((id, i) => DATA.DIVAS[i] && DATA.DIVAS[i].id === id));
        ok('removed', !DATA.divaById('luka') && !DATA.divaById('kagamine'));
        ok('noOldRefs', JSON.stringify(DATA.THEATRE_SHOP).indexOf('luka') < 0 &&
          String(Diva.dateLines).indexOf('luka') < 0);

        /* ---------- 曲库 ---------- */
        ok('songs33', DATA.SONG_TOTAL === 33, DATA.SONG_TOTAL);
        const badSongs = DATA.SONG_LIST.filter(it => !it.song.lines || it.song.lines.length < 2 || !it.song.m || it.song.line !== it.song.lines[0]);
        ok('songData', badSongs.length === 0, badSongs.map(b => b.key).join(','));
        ok('songTitles', ['蝴蝶','66CCFF','千本桜','メルト','World is Mine','裏表ラバーズ','繁华唱遍','寄明月',
            '心音盒','テトリス','光線歌','吉原ラメント','白噪','月色清弦','In your breath',
            '朝辞白帝城','威海','灯塔','你好，世界！','虚拟少年','四面楚歌']
          .every(t => DATA.SONG_LIST.some(it => it.song.t === t)));
        ok('songLyricsExact', DATA.SONG_BOOK['tianyi|66CCFF'].lines[3] === '要让这次元 听见我的音色' &&
          DATA.SONG_BOOK['moku|四面楚歌'] === undefined &&
          DATA.SONG_BOOK['moke|四面楚歌'].lines[2] === '七十億人類分布整片陸地');

        /* ---------- 头像 ---------- */
        const avatars = DATA.DIVAS.map(d => UI6.avatar(d.id, 64));
        ok('avatarSvg', avatars.every(a => a.indexOf('<svg') > 0 && a.length > 800));
        ok('avatarUnique', new Set(avatars).size === 8);
        ok('avatarColorRing', DATA.DIVAS.every((d, i) => avatars[i].indexOf(d.color) > 0));
        ok('tianyiHair', UI6.avatar('tianyi', 64).indexOf('#BFC9D6') > 0);
        ok('mikuHair', UI6.avatar('miku', 64).indexOf('#2FB3A8') > 0);
        ok('sxAvatar', UI8.sxAvatar(64).indexOf('sx9') > 0 && UI8.sxAvatar(64).indexOf('8FD0EE') > 0);

        /* ---------- 合成器 ---------- */
        const song = DATA.divaById('tianyi').songs[0];
        const music = Stage.compose(song);
        ok('composeNotes', music.notes.length > 80, music.notes.length);
        ok('composeDur', music.dur > 10 && music.dur < 30, Math.round(music.dur));
        const tl = Stage.timeline(song, music.dur);
        ok('timeline', tl.length === song.lines.length && tl[1].at > tl[0].at);

        /* ---------- 点播台 ---------- */
        DATA.DIVAS.forEach(d => { Diva.rec(d.id).hearts = 4; });
        UI8.openJukebox();
        const jb = document.getElementById('pickerBody');
        ok('jbDivas', jb.querySelectorAll('.jb-diva').length === 8, jb.querySelectorAll('.jb-diva').length);
        UI8.openDivaSongs('miku');
        const sl = document.getElementById('pickerBody');
        ok('jbSongs', sl.querySelectorAll('.jb-song').length === DATA.divaById('miku').songs.length);
        UI8.openPlayer('miku', 0);
        const pl = document.getElementById('pickerBody');
        ok('jbLines', pl.querySelectorAll('.jb-line').length === DATA.divaById('miku').songs[0].lines.length);
        ok('jbPlaying', Stage.state.playing === true);
        ok('jbHeard', Jukebox.heard('miku|' + DATA.divaById('miku').songs[0].t) === 1);
        UI8.stopPlay();
        ok('jbStopped', Stage.state.playing === false);
        hideSheets();

        /* ---------- 每日奖励 ---------- */
        const w = World.w();
        w.divaListenDay = ''; w.divaListenCount = 0;
        Diva.rec('miku').lastListenDay = '';
        const before = Diva.rec('miku').hearts;
        /* FX1.5 相处值门槛：补足「隔天 + 互动次数」后，点播一首仍应升 1 心 */
        try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('miku','diva');
          b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
        const jb1 = Jukebox.play('miku', 0);
        ok('jbReward', !!jb1.reward, JSON.stringify(!!jb1.reward));
        ok('jbHearts', Diva.rec('miku').hearts === before + 1, Diva.rec('miku').hearts);
        Stage.stop();
        const jb2 = Jukebox.play('miku', 0);
        ok('jbNoDouble', !jb2.reward && Stage.state.playing);
        Stage.stop();

        /* ---------- 小笼包 / 大葱 ---------- */
        ok('scallionCrop', !!DATA.NEW_CROPS.find(c => c.key === 'scallion' && c.days <= 2));
        ok('scallionItem', !!DATA.ITEMS['crop_scallion']);
        ok('baoziRecipe', !!DATA.CRAFT6.find(r => r.id === 'c_baozi' && r.out === 'g_tianyi' &&
          Object.keys(r.input).every(k => !!DATA.ITEMS[k])));
        ok('mikuLovesScallion', Diva.def('miku').likes.indexOf('crop_scallion') >= 0);
        ok('tianyiLovesBaozi', Diva.def('tianyi').likes.indexOf('g_tianyi') >= 0);

        World.w().divaSeen = {};
        World.add('g_tianyi', 2);
        World.add('crop_scallion', 2);
        Diva.rec('tianyi').lastGiftDay = '';
        Diva.rec('miku').lastGiftDay = '';
        Diva.rec('tianyi').hearts = 3;
        Diva.rec('miku').hearts = 3;
        /* FX1.5 反跳星：专属剧情仍是 +5 相处值，但一次最多升 1 心（3→4，不再 3→8） */
        try{ if (typeof FX15 === 'object' && FX15){ const c = FX15.affinityCfg(); const b = FX15.bond('tianyi','diva');
          b.pts = c.needPerHeart - 1; b.interactions = c.minInteractions - 1; b.days = [FX15.today(), '2000-01-01']; } }catch(e){}
        const g1 = Diva.gift('tianyi', 'g_tianyi');
        ok('baoziSpecial', !!g1.special && g1.delta === 5 && g1.hearts === 4,
          g1.delta + '/' + g1.hearts);
        Diva.rec('tianyi').lastGiftDay = '';
        const g2 = Diva.gift('tianyi', 'g_tianyi');
        ok('baoziOnce', !g2.special && g2.delta === 3, g2.delta);
        const g3 = Diva.gift('miku', 'crop_scallion');
        ok('scallionSpecial', !!g3.special && g3.delta === 5, g3.delta);
        ok('giftSceneText', g3.special.line.indexOf('种') >= 0);

        /* 界面上要能弹出专属剧情 */
        Diva.rec('miku').lastGiftDay = '';
        World.add('crop_scallion', 1);
        UI6.giftResult('miku', 'crop_scallion');
        const gbody = document.getElementById('pickerBody').innerText;
        ok('giftUi', gbody.indexOf('大葱') >= 0 || gbody.indexOf('葱') >= 0, gbody.slice(0, 40));
        hideSheets();

        /* ---------- 第一次看海：先落雨，再说那句话 ---------- */
        w.divaSeen = {};
        w.partner = 'kui';                 // 就算有别的伴侣也不能拦
        state.weather = 'sun';             // 就算本来是晴天也要下雨
        Diva.rec('tianyi').hearts = 1;     // 就算好感不足也能触发
        const m = Diva.firstSea();
        ok('islandMoment', !!m && m.id === 'tianyi_island', m && m.id);
        ok('rainStarts', state.weather === 'rain', state.weather);
        ok('rainLine', !!m && m.line.indexOf('就算我们无法让大雨停下') >= 0, m && m.line);
        ok('seaLater', !!m && m.note.indexOf('海') >= 0);
        ok('rainSeen', w.divaSeen.tianyiRain === true && w.divaSeen.tianyiIsland === true);
        ok('islandOnce', Diva.firstSea() === null);
        ok('noStackToday', Diva.tianyiMoment() === null);
        /* 按钮路径：直接点也要弹剧情 */
        hideSheets();
        w.divaSeen = {};
        state.weather = 'sun';
        UI.actions.divaIsland('tianyi');
        const body = document.getElementById('pickerBody');
        const shown = !document.getElementById('picker').classList.contains('hidden');
        ok('islandBtnOpen', shown, shown);
        ok('islandBtnRain', state.weather === 'rain', state.weather);
        ok('islandBtnText', !!body && body.innerText.indexOf('就算我们无法让大雨停下') >= 0,
          body && body.innerText.slice(0, 50));
        hideSheets();
        w.partner = null;

        out.dbg.day = state.day;
        out.dbg.songs = DATA.SONG_TOTAL;
        out.dbg.thr = Jukebox.heardTotal();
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

  await wait(200);
  const total = res.pass.length + res.fail.length;
  console.log('TOTAL=' + total + ' PASS=' + res.pass.length + ' FAIL=' + res.fail.length);
  if (res.fail.length) console.log('FAILED:\n' + res.fail.join('\n'));
  console.log('DBG', JSON.stringify(res.dbg));
  console.log('CONSOLE_ERRORS=' + errors.length + (errors.length ? '\n' + errors.slice(0, 8).join('\n') : ''));
  app.exit(res.fail.length ? 1 : 0);
});
