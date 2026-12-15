/* =========================================================
   regression38.js —— 星洛谷狂想曲 FX3.5「网吧」
   被测：js/data34.js / js/world34.js（FX38）/ js/ui38.js（UI38）/ style38.css
   A 静态  B 挂载  C 场景  D 好感  E 送礼  F 扫雷  G 攻略  H 彩蛋  I 兼容
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg38' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch (e) {}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2400);

  const pass = [], fail = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const raw = f => { try { return fs.readFileSync(path.join(__dirname, '..', f)); } catch (e) { return null; } };
  const strip = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

  /* ---------------- A 静态 ---------------- */
  const d34 = read('js/data34.js'), w34 = read('js/world34.js'), u38 = read('js/ui38.js'), c38 = read('style38.css');
  ok('A.data34', !!d34 && d34.length > 3000, d34 && d34.length);
  ok('A.world34', !!w34 && w34.length > 6000, w34 && w34.length);
  ok('A.ui38', !!u38 && u38.length > 8000, u38 && u38.length);
  ok('A.style38', !!c38 && c38.length > 1500, c38 && c38.length);
  const sD = strip(d34), sW = strip(w34), sU = strip(u38), sC = strip(c38);
  ok('A.data34NoDom', !/document\.|getElementById|window\./.test(sD));
  ok('A.data34NoPush', sD.indexOf('DATA.SCENES.push') < 0 && sD.indexOf('DATA.NPCS.push') < 0);
  ok('A.world34NoDom', !/document\.|getElementById/.test(sW));
  ok('A.world34NoRandom', sW.indexOf('Math.random') < 0);
  ok('A.world34NoPush', sW.indexOf('DATA.SCENES.push') < 0 && sW.indexOf('DATA.NPCS.push') < 0);
  ok('A.ui38Name', sU.indexOf('const UI38') >= 0 && sU.indexOf('const UI33') < 0);
  ok('A.style38NoImportant', sC.indexOf('!important') < 0);
  ok('A.style38NoKeyframes', sC.indexOf('@keyframes') < 0);
  ok('A.style38NoAnimation', !/animation\s*:/.test(sC));
  ok('A.style38NoTransition', !/transition\s*:/.test(sC));
  ok('A.style38NoOpacity', !/opacity\s*:/.test(sC));
  ok('A.style38NoTransform', !/transform\s*:/.test(sC));
  ok('A.style38NoFull', sC.indexOf('is-full') < 0);
  ok('A.bothCgAssets', u38.indexOf('chiaki_hug.jpg') > 0 && u38.indexOf('chiaki_hug_cute.jpg') > 0);
  ok('A.cuteCgFile', !!raw('assets/portraits/chiaki_hug_cute.jpg'));
  ['chiaki', 'chiaki_shy', 'chiaki_hood', 'chiaki_face', 'chiaki_shy_face',
   'chiaki_hood_face', 'chiaki_cine', 'chiaki_shy_cine', 'chiaki_hood_cine'].forEach(f => {
    const b = raw('assets/portraits/' + f + '.png');
    ok('A.asset_' + f, !!b && b.length > 20000, b && b.length);
  });
  const hug = raw('assets/portraits/chiaki_hug.jpg');
  ok('A.asset_hug', !!hug && hug.length > 20000, hug && hug.length);
  const wed = raw('assets/portraits/chiaki_wedding.jpg');
  ok('A.asset_wedding', !!wed && wed.length > 20000, wed && wed.length);

  /* ---------------- B 挂载 ---------------- */
  const html = read('index.html') || '';
  const pkgSrc = JSON.parse(read('package.json') || '{}');
  ok('B.style38Linked', html.indexOf('style38.css') > 0);
  ok('B.style38Last', html.lastIndexOf('style38.css') > html.lastIndexOf('style37.css'));
  ok('B.data34BeforeCore', html.indexOf('js/data34.js') > 0 && html.indexOf('js/data34.js') < html.indexOf('js/core.js'));
  ok('B.world34Order', html.indexOf('js/world34.js') > html.indexOf('js/data34.js') &&
     html.indexOf('js/world34.js') < html.indexOf('js/boot.js'));
  ok('B.ui38Order', html.indexOf('js/ui38.js') > html.indexOf('js/world34.js') &&
     html.indexOf('js/ui38.js') < html.indexOf('js/boot.js'));
  ok('B.pkgFiles', (pkgSrc.build || {}).files && pkgSrc.build.files.indexOf('style38.css') >= 0);
  ok('B.pkgVersion', pkgSrc.version === require('../package.json').version, pkgSrc.version);
  ok('B.pkgNoPortable', !((pkgSrc.build || {}).portable));
  ok('B.nsisName', ((pkgSrc.build || {}).nsis || {}).artifactName === '星洛谷狂想曲-FX' + pkgSrc.version.split('.').slice(0,2).join('.') + '-安装包.${ext}');

  /* ---------------- 页面内 ---------------- */
  const CODE = `(function(){
  const P = [], F = [], D = {};
  const a = (n, v, x) => { if (v) P.push(n); else F.push(n + ' :: ' + JSON.stringify(x)); };
  const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); };
  const S = (typeof FX38 !== 'undefined') ? FX38 : null;
  const U = (typeof UI38 !== 'undefined') ? UI38 : null;
  if (!S){ F.push('C.fx38Missing'); return { pass:P, fail:F, dbg:D }; }

  /* ================= C 场景 ================= */
  try {
    a('C.fx38', !!S && typeof S.ensure === 'function');
    a('C.ui38', !!U && typeof U.netcafeHTML === 'function');
    const w = World.w();
    a('C.sceneField', DATA.FX38_SCENE === 'netcafe', DATA.FX38_SCENE);
    a('C.scenes25', DATA.SCENES.length === 25, DATA.SCENES.length);
    a('C.npcs20', DATA.NPCS.length === 20, DATA.NPCS.length);
    a('C.maps9', DATA.MAPS.length === 9, DATA.MAPS.length);
    a('C.idList16', Portrait15.ids().length === 16, Portrait15.ids().length);
    a('C.portraitInjected', Portrait15.hasImage('chiaki') && Portrait15.hasImage('chiaki_hood'));
    a('C.portraitNotListed', Portrait15.ids().indexOf('chiaki') < 0);
    a('C.unlock', World.sceneUnlocked('netcafe') === true);
    try { hideSheets(); } catch(e){}
    const tab = document.querySelector('.tab[data-tab="world"]'); if (tab) tab.click();
    PlayerName.set('阿禾');
    state.level = 12; state.coins = 3000;
    UI.actions.fx38GoCafe();
    a('C.entered', World.w().scene === 'netcafe', World.w().scene);
    const body = document.getElementById('sceneBody');
    a('C.counter', !!body.querySelector('.fx38-counter'));
    a('C.mineCard', !!body.querySelector('.fx38-mine'));
    a('C.recordCard', !!body.querySelector('.fx38-record'));
    a('C.chip', !!document.querySelector('.fx38-chip'));
    a('C.noCineByDefault', !document.getElementById('fx38Cine'));
    a('C.headText', (document.getElementById('sceneHead')||{}).textContent.indexOf('网吧') >= 0);
    D.counterLen = (body.querySelector('.fx38-counter')||{}).textContent ? body.querySelector('.fx38-counter').textContent.replace(/\\s+/g,' ').length : 0;
    /* 入口必须真的看得见：场景条只有 336px 宽，追加到末尾等于藏起来 */
    const bar = document.getElementById('sceneBar');
    const chipEl = bar ? bar.querySelector('.fx38-chip') : null;
    a('C.chipInBar', !!chipEl);
    if (chipEl && bar){
      const rc = chipEl.getBoundingClientRect(), rb = bar.getBoundingClientRect();
      a('C.chipVisible', rc.left >= rb.left - 1 && rc.right <= rb.right + 2,
        [Math.round(rc.left - rb.left), Math.round(rc.right - rb.left), Math.round(rb.width)]);
    } else { a('C.chipVisible', false); }
    a('C.mapEntry', (function(){
      const hit = FX29.search('网吧');
      return hit.length >= 1 && hit[0].scene === 'netcafe';
    })());
    a('C.mapSearchKeys', FX29.search('七海').some(e => e.scene === 'netcafe'));
    World.w().scene = 'town'; UI.renderWorld(true);
    a('C.townCard', !!document.querySelector('.fx38-town') &&
      !!document.querySelector('.fx38-town [data-act="fx38GoCafe"]'));
    World.w().scene = 'netcafe'; UI.renderWorld(true);
  } catch(e){ F.push('C.crash :: ' + e.message); }

  /* ================= D 好感 ================= */
  try {
    const f = S.ensure();
    f.aff = 0; f.lover = false;
    a('D.affZero', S.aff() === 0);
    a('D.tierCalm', S.tier() === 'calm', S.tier());
    a('D.heartsZero', S.hearts() === 0);
    f.aff = 35; a('D.tierSoft', S.tier() === 'soft', S.tier());
    f.aff = 70; a('D.tierWarm', S.tier() === 'warm', S.tier());
    f.lover = true; a('D.tierLover', S.tier() === 'lover');
    f.lover = false;
    f.aff = 999; a('D.affClamp', S.addAff(0) === 0 && S.aff() === S.affMax(), S.aff());
    f.aff = 0;
    const g = S.addAff(7);
    a('D.addAff', g === 7 && S.aff() === 7, [g, S.aff()]);
    a('D.addAffNeg', S.addAff(-100) < 0 && S.aff() === 0, S.aff());
    a('D.portraitMap', S.portraitId('shy') === 'chiaki_shy' && S.portraitId('hood') === 'chiaki_hood' &&
      S.portraitId('nope') === 'chiaki', [S.portraitId('shy'), S.portraitId('nope')]);
    f.aff = 0;
    const r1 = S.talk();
    a('D.talkOk', r1.ok && typeof r1.line === 'string' && r1.line.length > 0, r1.line);
    a('D.talkNoAff', S.aff() === 0, S.aff());   /* 聊天只给话，好感得靠一起做事 */
    a('D.talkPool', DATA.FX38_TALK.calm.indexOf(r1.line) >= 0 || DATA.FX38_TALK.soft.indexOf(r1.line) >= 0);
    f.aff = 70;
    const r2 = S.talk();
    a('D.talkWarm', DATA.FX38_TALK.warm.indexOf(r2.line) >= 0, r2.line);
    f.aff = 70; f.lover = true;
    const r3 = S.talk();
    a('D.talkLover', DATA.FX38_TALK.lover.indexOf(r3.line) >= 0, r3.line);
    f.lover = false;
    const t = S.topic('game');
    a('D.topicOk', t.ok && t.lines.length >= 1, t);
    a('D.topicBad', S.topic('nope').ok === false);
    a('D.topicLogged', num(S.ensure().topics.game, 0) >= 1);
  } catch(e){ F.push('D.crash :: ' + e.message); }

  /* ================= E 送礼 ================= */
  try {
    const f = S.ensure();
    f.aff = 0; f.gifts = {}; f.stats.gifted = 0;
    const before = (World.invList() || []).length;
    const item = (World.invList() || [])[0];
    a('E.invExists', !!item);
    if (item){
      const have = World.inv(item.id);
      f.gifts = {};
      const r = S.gift(item.id);
      a('E.giftOk', r.ok === true, r.msg);
      a('E.giftConsumed', World.inv(item.id) === have - 1, [have, World.inv(item.id)]);
      a('E.giftAff', S.aff() === 1 + Math.max(0, Math.min(5, num(item.item.rarity, 1))), S.aff());
      a('E.giftLine', typeof r.line === 'string' && r.line.length > 0, r.line);
      a('E.giftOnce', num(f.gifts[S.day()], 0) === 1, f.gifts[S.day()]);
      a('E.giftLimit', S.giftLeft() === num(S.cfg('giftPerDay', 2), 2) - 1, S.giftLeft());
      S.gift(item.id);
      const third = S.gift(item.id);
      a('E.giftOverLimit', third.ok === false, third.msg || 'no-msg');
    }
    a('E.giftCandidates', Array.isArray(S.giftCandidates()));
  } catch(e){ F.push('E.crash :: ' + e.message); }

  /* ================= F 扫雷 ================= */
  try {
    const f = S.ensure();
    const lv = S.mineLevels();
    a('F.levels3', lv.length === 3, lv.length);
    state.level = 1;
    a('F.lockLow', S.mineUnlocked('m16') === false, state.level);
    state.level = 12;
    a('F.unlockHigh', S.mineUnlocked('m16') === true);
    f.mine = null;
    state.coins = 3000;
    const n0 = S.mineNew('m9');
    a('F.newOk', n0.ok === true, n0.msg);
    a('F.fee', num(state.coins) === 3000 - num(S.cfg('seatFee', 5), 5), state.coins);
    const m = S.mine();
    a('F.board', m.w === 9 && m.h === 9 && m.mines === 10, [m.w, m.h, m.mines]);
    a('F.notStarted', m.started === false && m.open.length === 0);
    const r0 = S.mineReveal(40);
    a('F.firstSafe', r0.ok === true && m.started === true && m.minesAt.indexOf(40) < 0, m.minesAt.slice(0, 3));
    a('F.mineCount', m.minesAt.length === 10, m.minesAt.length);
    a('F.nums', m.nums.length === 81 && m.nums.every(n => n >= 0 && n <= 8));
    a('F.flood', m.open.length > 1, m.open.length);
    /* 布雷确定性 */
    const copy = JSON.parse(JSON.stringify(m));
    copy.minesAt = []; copy.nums = [];
    S.buildMines(copy, 40);
    a('F.deterministic', JSON.stringify(copy.minesAt) === JSON.stringify(m.minesAt));
    /* 旗子 */
    const target = (function(){ for (let i = 0; i < 81; i++){ if (m.open.indexOf(i) < 0) return i; } return -1; })();
    a('F.flagTarget', target >= 0);
    S.mineFlag(target);
    a('F.flagged', m.flags.indexOf(target) >= 0 && S.mineLeft() === 9, S.mineLeft());
    S.mineFlag(target);
    a('F.unflag', m.flags.indexOf(target) < 0);
    /* 踩雷 */
    const boomIdx = m.minesAt.filter(i => m.open.indexOf(i) < 0)[0];
    const rb = S.mineReveal(boomIdx);
    a('F.boom', rb.ok && rb.boom === true, rb);
    a('F.boomStats', num(f.stats.loses) >= 1, f.stats.loses);
    a('F.boomFrozen', S.mineReveal(0).ok === false);
    /* 赢一局 */
    f.mine = null; state.coins = 3000; f.aff = 0;
    S.mineNew('m9');
    const m2 = S.mine();
    S.mineReveal(0);
    let winR = null;
    for (let i = 0; i < 81; i++){
      if (m2.minesAt.indexOf(i) >= 0) continue;
      winR = S.mineReveal(i);
      if (m2.win) break;
    }
    a('F.win', !!(m2.win && winR && winR.win), m2.open.length);
    a('F.winOpen', m2.open.length === 81 - 10, m2.open.length);
    a('F.winCoins', num(state.coins) === 3000 - num(S.cfg('seatFee', 5), 5) + 40, state.coins);
    a('F.winAff', S.aff() === 2, S.aff());
    a('F.best', S.mineBest('m9') > 0, S.mineBest('m9'));
    a('F.statsWins', num(f.stats.wins) >= 1, f.stats.wins);
    /* 重开 */
    const rr = S.mineRestart();
    a('F.restart', rr.ok === true && S.mine().win === false && S.mine().open.length === 0);
    a('F.feePoor', (function(){ state.coins = 0; const r = S.mineNew('m9'); return r.ok === false && /不够/.test(r.msg || ''); })());
    state.coins = 3000;
  } catch(e){ F.push('F.crash :: ' + e.message); }

  /* ================= G 攻略 ================= */
  try {
    const f = S.ensure();
    f.lover = false; f.aff = 0;
    a('G.notReady0', S.confessReady() === false);
    f.aff = num(S.confessAt(), 60) - 1;
    a('G.notReady59', S.confessReady() === false && S.confess().ok === false);
    f.aff = num(S.confessAt(), 60);
    a('G.ready60', S.confessReady() === true);
    const before = S.aff();
    const rc = S.confess();
    a('G.confess', rc.ok === true && S.isLover() === true, rc);
    a('G.confessBonus', S.aff() > before, [before, S.aff()]);
    a('G.confessOnce', S.confess().ok === false);
  } catch(e){ F.push('G.crash :: ' + e.message); }

  /* ================= H 彩蛋 ================= */
  try {
    const f = S.ensure();
    f.lover = false;
    PlayerName.set('阿禾');
    a('H.nameNotEgg', S.eggReady() === false);
    PlayerName.set('日向创');
    a('H.nameEgg', S.eggReady() === true);
    PlayerName.set('日向创二');
    a('H.namePartial', S.eggReady() === false);
    PlayerName.set('日向创');
    f.egg.seen = 0;
    const s1 = S.eggScript();
    a('H.scriptLen', s1.length >= 90, s1.length);
    a('H.scriptCg', s1.filter(x => x && x.t === 'cg').length === 1);
    a('H.scriptCgHasCap', (s1.filter(x => x && x.t === 'cg')[0] || {}).cap === '……日向同学？');
    a('H.scriptFirst', s1[0].t === 'n' && s1[0].s.indexOf('深夜') >= 0);
    a('H.scriptNanamiLine', s1.some(x => x.t === 'q' && x.w === '七海' && x.s === '……日向同学，好慢。'));
    a('H.scriptHug', s1.some(x => x.t === 'n' && x.s.indexOf('弯身抱住了她') >= 0));
    /* 那些词只能出现在旁白（日向的记忆）里，七海自己绝不能说 */
    a('H.nanamiNoForbidden', !s1.some(x => x && x.t === 'q' && x.w === '七海' &&
      /绝望|贾巴沃克岛|学级裁判|学级/.test(x.s || '')));
    a('H.narrationHasIsland', s1.some(x => (x || {}).s && x.s.indexOf('贾巴沃克岛') >= 0));
    a('H.eggSeen0', S.eggSeen() === 0);
    a('H.eggFinish', S.eggFinish().ok === true && S.eggSeen() === 1, S.eggSeen());
    a('H.eggGivesKeepsake', S.keepsakeCount() === 2, S.keepsakeCount());
    const s2 = S.eggScript();
    a('H.repeatLen', s2.length >= 8 && s2.length < s1.length, s2.length);
    a('H.repeatFirst', s2[0].s.indexOf('网吧') >= 0 && s2[1].s.indexOf('先抬头') >= 0, [s2[0].s, s2[1].s]);
    a('H.repeatTissue', s2.some(x => (x || {}).s && x.s.indexOf('纸巾') >= 0));
    a('H.repeatCg', s2.filter(x => x && x.t === 'cg').length === 1);
    a('H.repeatWelcome', s2.some(x => (x || {}).s && x.s.indexOf('欢迎回来') >= 0));
    /* 第二次起不许「像第一次见」：她要记得上一次 */
    a('H.repeatRemembers', s2.some(x => (x || {}).s && x.s.indexOf('上次') >= 0));
    /* 每一次进屋都要抱 —— 四个变体都要有 */
    const EGG = DATA.FX38_EGG;
    const variants = [EGG.repeat, EGG.repeatMore, EGG.repeatLover, EGG.repeatWife];
    a('H.variantsExist', variants.every(v => Array.isArray(v) && v.length >= 10),
      variants.map(v => (v || []).length));
    a('H.everyVariantHugs', variants.every(v => (v || []).some(b =>
      String(b.s || b.cap || '').indexOf('抱') >= 0)));
    a('H.everyVariantCg', variants.every(v => (v || []).filter(b => b.t === 'cg').length === 1));
    a('H.variantNoAmnesia', variants.every(v => !(v || []).some(b =>
      String(b.s || '').indexOf('你是谁') >= 0 || String(b.s || '').indexOf('第一次见') >= 0)));
    /* 选本：次数 × 关系 */
    const f2 = S.ensure();
    f2.egg.seen = 0; f2.married = false; f2.lover = false;
    const kFirst = S.eggKind();
    f2.egg.seen = 1;
    const kRepeat = S.eggKind();
    f2.egg.seen = 3;
    const kMore = S.eggKind();
    f2.lover = true;
    const kLover = S.eggKind();
    f2.married = true;
    const kWife = S.eggKind();
    a('H.eggKindFlow', kFirst === 'first' && kRepeat === 'repeat' && kMore === 'more' &&
      kLover === 'lover' && kWife === 'wife', [kFirst, kRepeat, kMore, kLover, kWife]);
    f2.married = false; f2.lover = false; f2.egg.seen = 1;
    /* UI 播片 */
    try { UI.actions.fx38GoCafe(); } catch(e){}
    const opened = U.openEgg();
    a('H.overlay', opened === true && !!document.getElementById('fx38Cine'));
    a('H.beatsLoaded', Array.isArray(U._beats) && U._beats.length === s2.length, U._beats && U._beats.length);
    a('H.skipShown', !!document.querySelector('[data-act="fx38EggSkip"]'));
    a('H.firstBeatText', (function(){
      const el = document.getElementById('fx38CineTxt');
      const full = el ? (el.getAttribute('data-full') || '') : '';
      return full.length >= 4 || (el && el.textContent.length >= 1);
    })());
    a('H.ptSrc', (document.querySelector('.fx38-cine-pt') || {}).getAttribute &&
      document.querySelector('.fx38-cine-pt').getAttribute('src').indexOf('_cine.png') > 0,
      (document.querySelector('.fx38-cine-pt') || {}).src);
    /* 点到 CG */
    let guard = 0, cgShown = false;
    while (guard++ < 60){
      if (U._tw){ clearInterval(U._tw); U._tw = null; }
      const b = U._beats[U._idx + 1];
      if (b && b.t === 'cg'){
        U.nextBeat();
        const disp = (document.querySelector('.fx38-cine-cg') || {}).style.display;
        cgShown = (disp === 'flex' || disp === 'block');
        break;
      }
      if (U._idx >= U._beats.length - 1) break;
      U.nextBeat();
    }
    a('H.cgShown', cgShown);
    a('H.cgImg', (function(){
      const i = document.querySelector('.fx38-cine-cg img');
      return !!i && /chiaki_hug(_cute)?\\.jpg/.test(i.getAttribute('src') || '');
    })());
    /* 后续每次拥抱用新图，正片保留原来那张 */
    a('H.repeatCgCute', String(U._cg || '').indexOf('chiaki_hug_cute') > 0, U._cg);

    U.closeEgg(true);
    a('H.closed', !document.getElementById('fx38Cine'));
    a('H.seenBumped', S.eggSeen() === 2, S.eggSeen());
    PlayerName.set('阿禾');
  } catch(e){ F.push('H.crash :: ' + e.message); }

  /* ================= J 信物与特殊婚礼 ================= */
  try {
    const f = S.ensure();
    f.married = false; f.lover = false; f.weddingDay = 0;
    f.keepsake.nanami_console = false; f.keepsake.nanami_token = false;
    PlayerName.set('日向创');
    a('J.keepsakeList', S.keepsakeList().length === 2 && S.keepsakeList()[0].id === 'nanami_console');
    a('J.keepsakeNames', S.keepsakeList().some(x => x.name === '七海千秋的游戏机') &&
      S.keepsakeList().some(x => x.name === '七海千秋的内裤'));
    a('J.noPropWithout', S.canPropose() === false);
    PlayerName.set('阿禾');
    S.giveKeepsakes();
    a('J.givenAll', S.keepsakeCount() === 2 && S.hasKeepsake('nanami_token'));
    a('J.nameStillBlocks', S.canPropose() === false);
    PlayerName.set('日向创');
    a('J.canPropose', S.canPropose() === true);
    /* 无视好感与戒指：aff 是 0 也照样能求 */
    f.aff = 0;
    a('J.ignoreAff', S.canPropose() === true && S.aff() === 0);
    const pr = S.propose();
    a('J.proposed', pr.ok === true && S.isMarried() === true, pr);
    a('J.wifeTier', S.tier() === 'wife', S.tier());
    a('J.weddingDay', S.ensure().weddingDay >= 1, S.ensure().weddingDay);
    a('J.noDouble', S.canPropose() === false && S.propose().ok === false);
    const ws = S.weddingScript();
    a('J.weddingLen', ws.length >= 15, ws.length);
    a('J.weddingShengxuan', ws.some(x => x.w === '晟轩' && x.s.indexOf('山谷作证') >= 0));
    a('J.weddingYiluo', ws.some(x => x.w === '伊洛'));
    a('J.weddingBless', ws.filter(x => (x.s || '').indexOf('新婚快乐，日七99') >= 0).length === 2);
    a('J.weddingVow', ws.some(x => x.t === 'big' && x.s === '愿与你纵横七海，请伴我阅遍千秋。'));
    a('J.weddingHinata', ws.some(x => x.w === '日向' && x.s.indexOf('我爱你') >= 0));
    a('J.weddingHinata2', ws.some(x => x.w === '日向' && x.s.indexOf('无数把游戏') >= 0));
    a('J.weddingCg', ws.filter(x => x.t === 'cg').length === 1);
    /* 播片：婚礼本不出现跳过键，CG 用婚纱图 */
    const seenBefore = S.ensure().egg.seen;
    try { UI.actions.fx38GoCafe(); } catch(e){}
    const opened = U.openEgg('wedding');
    a('J.overlay', opened === true && U._kind === 'wedding');
    a('J.noSkipOnWedding', !document.querySelector('[data-act="fx38EggSkip"]'));
    let guard = 0, cgSrc = '', bigCls = '', bigTxt = '', whoSheng = '', whoYiluo = '';
    let ptSheng = '', ptYiluo = '', ptShengShown = '', ptYiluoShown = '', cardEverShown = false;
    while (document.getElementById('fx38Cine') && guard++ < 200){
      const cur = (U._beats || [])[U._idx] || {};
      const card = document.querySelector('.fx38-cine-card');
      const pt = document.querySelector('.fx38-cine-pt');
      if (card && card.style.display === 'block') cardEverShown = true;
      if (cur.t === 'q' && cur.w === '晟轩'){
        whoSheng = ((document.querySelector('.fx38-cine-who') || {}).textContent) || '';
        ptSheng = pt ? String(pt.getAttribute('src') || '') : '';
        ptShengShown = pt ? pt.style.display : '';
      }
      if (cur.t === 'q' && cur.w === '伊洛'){
        whoYiluo = ((document.querySelector('.fx38-cine-who') || {}).textContent) || '';
        ptYiluo = pt ? String(pt.getAttribute('src') || '') : '';
        ptYiluoShown = pt ? pt.style.display : '';
      }
      if (cur.t === 'cg'){
        const im = document.querySelector('.fx38-cine-cg img');
        cgSrc = im ? im.getAttribute('src') : '';
      }
      if (cur.t === 'big'){
        const el = document.getElementById('fx38CineTxt');
        bigCls = el ? el.className : '';
        bigTxt = el ? (el.getAttribute('data-full') || '') : '';
      }
      if (U._tw){ clearInterval(U._tw); U._tw = null; }
      U.nextBeat();
    }
    a('J.speakerShengxuan', whoSheng === '晟轩', whoSheng);
    a('J.speakerYiluo', whoYiluo === '伊洛', whoYiluo);
    a('J.cgSrc', cgSrc.indexOf('chiaki_wedding.jpg') > 0, cgSrc);
    a('J.bigCls', bigCls.indexOf('big') > 0, bigCls);
    a('J.bigText', bigTxt === '愿与你纵横七海，请伴我阅遍千秋。', bigTxt);
    /* 客座立绘：晟轩 / 伊洛 用透明底主体，和七海同一层 */
    a('J.guestPtShengxuan', ptSheng.indexOf('shengxuan_cut.png') > 0, ptSheng);
    a('J.guestPtShengxuanShown', ptShengShown === 'block', ptShengShown);
    a('J.guestPtYiluo', ptYiluo.indexOf('yiluo_cut.png') > 0, ptYiluo);
    a('J.guestPtYiluoShown', ptYiluoShown === 'block', ptYiluoShown);
    a('J.noCardFrame', cardEverShown === false);
    a('J.closed', !document.getElementById('fx38Cine'));
    a('J.stillMarried', S.isMarried() === true);
    a('J.eggNotBumped', S.ensure().egg.seen === seenBefore, [seenBefore, S.ensure().egg.seen]);
    /* 恢复成未婚，别污染后续断言 */
    f.married = false; f.lover = false; f.aff = 60;
    PlayerName.set('阿禾');
  } catch(e){ F.push('J.crash :: ' + e.message); }

  /* ================= K 故事与约会 ================= */
  try {
    const f = S.ensure();
    f.married = false; f.lover = false; f.aff = 0; f.seen = {}; f.sceneDay = 0;
    PlayerName.set('阿禾');
    a('K.story3', S.storyList().length === 3, S.storyList().length);
    a('K.date6', S.dateList().length === 6, S.dateList().length);
    /* 第一段不看好感，第二段要 25 */
    a('K.st1Open', S.sceneState('st1').ok === true);
    a('K.st2Locked', S.sceneState('st2').ok === false && S.sceneState('st2').need === 25);
    const before = S.aff();
    const r1 = S.openScene('st1');
    a('K.openOk', r1.ok === true && r1.script.length >= 10, r1.script.length);
    a('K.affGain', S.aff() === before + 12, [before, S.aff()]);
    a('K.seen', S.sceneSeen('st1') === true);
    f.aff = 50;
    a('K.dailyOnce', S.sceneState('st3').ok === false && S.sceneState('st3').spent === true,
      S.sceneState('st3'));
    a('K.again', S.openScene('st1').ok === false);
    f.aff = 12;
    /* 跨天才能再看 */
    f.sceneDay = 0;
    f.aff = 50;
    a('K.nextDay', S.sceneState('st3').ok === true);
    /* 约会要婚后 */
    a('K.dateLocked', S.sceneState('dt1').ok === false && S.sceneState('dt2').ok === false);
    f.married = true; f.sceneDay = 0;
    a('K.dateOpen', S.sceneState('dt1').ok === true, S.sceneState('dt1'));
    a('K.ugcLabel', S.sceneById('dt1').label === '普通难度的双人模式', S.sceneById('dt1').label);
    a('K.ugcLen', S.sceneById('dt1').script.length >= 90, S.sceneById('dt1').script.length);
    a('K.ugcKeep', S.sceneById('dt1').script.some(x => (x.s || '').indexOf('简单模式也可以玩得很开心') >= 0));
    a('K.ugcFirst', S.sceneById('dt1').script.some(x => (x.s || '').indexOf('这次，是我先说的') >= 0));
    a('K.ugcSheng', S.weddingScript().some(x => x.w === '晟轩' && x.s.indexOf('算一户') >= 0));
    a('K.originals3', ['dt2','dt3','dt4'].every(id => {
      const sc = S.sceneById(id);
      return !!sc && Array.isArray(sc.script) && sc.script.length >= 10;
    }));
    a('K.nanamiNoForbidden', [].concat(S.storyList(), S.dateList()).every(sc =>
      (sc.script || []).every(b => !(b.t === 'q' && b.w === '七海' &&
        /绝望|贾巴沃克岛|学级裁判/.test(b.s || '')))));
    a('K.progress', S.sceneProgress().story === 1 && S.sceneProgress().storyTotal === 3,
      S.sceneProgress());
    /* 播片：故事本有跳过键，说话人跟着剧本走 */
    try { UI.actions.fx38GoCafe(); } catch(e){}
    const opened = U.openEgg('wedding');   /* 先确保宿主正常 */
    if (document.getElementById('fx38Cine')) U.closeEgg(false);
    f.married = true; f.sceneDay = 0;
    const ok2 = U.openScene('dt1');
    a('K.cineOpens', ok2 === true && U._kind === 'scene');
    a('K.cineSkip', !!document.querySelector('[data-act="fx38EggSkip"]'));
    a('K.cineTag', (document.querySelector('.fx38-cine-top span') || {}).textContent === '普通难度的双人模式');
    a('K.cineBg', (function(){
      const el = document.getElementById('fx38Cine');
      const bg = el ? getComputedStyle(el).backgroundImage : '';
      return bg.indexOf('nightcafe') > 0;
    })());
    let whoNanami = '';
    let g2 = 0;
    while (document.getElementById('fx38Cine') && g2++ < 200){
      const cur = (U._beats || [])[U._idx] || {};
      if (cur.t === 'q' && cur.w === '七海'){
        whoNanami = ((document.querySelector('.fx38-cine-who') || {}).textContent) || '';
        break;
      }
      if (U._tw){ clearInterval(U._tw); U._tw = null; }
      U.nextBeat();
    }
    a('K.speakerNanami', whoNanami === '七海千秋', whoNanami);
    if (document.getElementById('fx38Cine')) U.closeEgg(true);
    a('K.closed', !document.getElementById('fx38Cine'));
    /* 复原 */
    f.married = false; f.aff = 0; f.seen = {}; f.sceneDay = 0;
  } catch(e){ F.push('K.crash :: ' + e.message); }

  /* ================= I 兼容 ================= */
  try {
    const f = S.ensure();
    a('I.ownStore', f.pos === undefined && f.bars === undefined && f.charc === undefined);
    try { if (typeof FX37 !== 'undefined' && FX37) FX37.ensure(); } catch(e){}
    try { if (typeof FX36 !== 'undefined' && FX36) FX36.ensure(); } catch(e){}
    a('I.fx37Intact', !!World.w().fx37 && Array.isArray(World.w().fx37.pos));
    a('I.fx36Intact', !!World.w().fx36 && !!World.w().fx36.abyss);
    const once = JSON.stringify(f);
    S.ensure();
    a('I.ensureIdempotent', JSON.stringify(f) === once);
    delete World.w().fx38;
    const nf = S.ensure();
    a('I.migrate', !!nf && typeof nf.aff === 'number' && Array.isArray(nf.stats) === false);
    a('I.migrateFields', !!nf.mine === true || nf.mine === null, nf.mine);
    nf.aff = 12; nf.lover = true; S.ensure();
    a('I.keepFields', S.aff() === 12 && S.isLover() === true);
    a('I.sceneStillThere', World.sceneUnlocked('netcafe') === true && World.sceneUnlocked('exchange') === true);
    a('I.scenesUntouched', DATA.SCENES.length === 25 && DATA.NPCS.length === 20);
    a('I.uiMethods', typeof U.cineSrc === 'function' && typeof U.openEgg === 'function' &&
      typeof U.closeEgg === 'function' && typeof U.mineHTML === 'function');
    a('I.actionsRegistered', typeof UI.actions.fx38Talk === 'function' &&
      typeof UI.actions.fx38MineCell === 'function' && typeof UI.actions.fx38EggNext === 'function' &&
      typeof UI.actions.fx38GoCafe === 'function');
  } catch(e){ F.push('I.crash :: ' + e.message); }

  /* ================= L 文本质量 ================= */
  try {
    const allScripts = [].concat(
      DATA.FX38_EGG.script, DATA.FX38_EGG.repeat, DATA.FX38_WEDDING.script,
      ...DATA.FX38_STORY.map(s => s.script), ...DATA.FX38_DATES.map(s => s.script)
    );
    const narr = allScripts.filter(b => b && b.t === 'n');
    const says = allScripts.filter(b => b && (b.t === 'q' || b.t === 'big'));
    const dump = JSON.stringify(DATA.FX38_EGG) + JSON.stringify(DATA.FX38_WEDDING) +
                 JSON.stringify(DATA.FX38_STORY) + JSON.stringify(DATA.FX38_DATES);
    /* 语言小尾巴 / 总结腔 / 日式语气词，一个都不许回来。
       dt1 是用户给的剧本，原样保留，不计入这条。 */
    const ownDump = JSON.stringify(DATA.FX38_EGG) + JSON.stringify(DATA.FX38_WEDDING) +
                    JSON.stringify(DATA.FX38_STORY);
    a('L.noJapaneseTic', ownDump.indexOf('と思うよ') < 0);
    a('L.noSummaryTone', dump.indexOf('像在报告') < 0 && dump.indexOf('大概是一种') < 0 &&
      dump.indexOf('重叠得严丝合缝') < 0 && dump.indexOf('说不清的') < 0);
    a('L.noPassiveScene', dump.indexOf('被人从外面') < 0);
    /* 旁白统一第二人称：你就是日向创，不许再出现「日向」这个第三人称主格 */
    const thirdNarr = narr.filter(b => String(b.s || '').indexOf('日向') >= 0);
    a('L.narrationSecondPerson', thirdNarr.length === 0,
      thirdNarr.map(b => b.s.slice(0, 16)).join('|'));
    a('L.youPervasive', narr.filter(b => String(b.s || '').indexOf('你') >= 0).length >= 40,
      narr.filter(b => String(b.s || '').indexOf('你') >= 0).length);
    /* 每句都有实际内容，不留空拍 */
    a('L.noEmptyBeat', allScripts.every(b => b && ((b.t === 'cg') ? true : String(b.s || '').length >= 2)));
    /* 说话人只允许这几位，别混进别的角色名 */
    const WHO = ['七海', '日向', '晟轩', '伊洛'];
    const badWho = says.filter(b => WHO.indexOf(String(b.w || '')) < 0);
    a('L.speakerWhitelist', badWho.length === 0, badWho.map(b => b.w).join('|'));
    /* 婚礼两位证婚人的名字与台词归位 */
    const bless = says.filter(b => String(b.s || '').indexOf('新婚快乐，日七99') >= 0);
    a('L.blessTwoPeople', bless.length === 2 && bless[0].w === '伊洛' && bless[1].w === '晟轩',
      bless.map(b => b.w).join(','));
    /* 长文本不失控：单拍不超过 56 字，对话框三行放得下 */
    const long = allScripts.filter(b => String(b.s || b.cap || '').length > 56);
    a('L.beatNotTooLong', long.length === 0, long.map(b => String(b.s || b.cap).length).join(','));
  } catch(e){ F.push('L.crash :: ' + e.message); }

  return { pass:P, fail:F, dbg:D };
  })()`;

  const r = await win.webContents.executeJavaScript(CODE);
  r.pass.forEach(x => pass.push(x));
  r.fail.forEach(x => fail.push(x));
  Object.keys(r.dbg || {}).forEach(k => { dbg[k] = r.dbg[k]; });

  const total = pass.length + fail.length;
  console.log('TOTAL=' + total + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(x => console.log('  ✗ ' + x));
  if (errors.length) errors.slice(0, 6).forEach(x => console.log('  ! ' + x));
  console.log('DBG ' + JSON.stringify(dbg));
  app.exit(fail.length ? 1 : 0);
});
