/* =========================================================
   regression49.js —— FX4.9「夜谈与后台」
   被测：data49.js / world49.js(FX49) / ui49.js(UI49) / style49.css
   A 静态   B 挂载   C 章节流程   D 文案与红线   E 可见性与交互
   F 兼容   G 结构   H 只读
   ---------------------------------------------------------
   验证契约（跑前写死，不事后追认）：
   pass   20 章节点图连通、每章选项性质不同、上一章的选择在下一章
          开头可见；一天一段、前置没读不给下一段；回看不消耗次数
          也不改选择；两处卡片可见、播片能走完；硬断言表 35/3/6
          不动；金币与好感一分不改；新层文案零违规
   fail   任一章节越级可读 / 选择后回声不落 / 变体不随 mark 变 /
          卡片显示总数或触发条件 / 往 DIVAS.events 等表 push /
          历史包装标记丢失 / 歌词被改写
   held_constant  DATA.DIVAS.events 35、FX38.storyList 3、
          dateList 6、歌词 lines[0]、FX4.5~4.8 包装链
   ---------------------------------------------------------
   _runall.sh 只认以 TOTAL= 开头的汇总行，别加套件名前缀。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const VER = require(path.join(__dirname, '..', 'package.json')).version;
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, useContentSize: true, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg49' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    const m = String(msg);
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(m))
      errors.push(m.slice(0, 300));
  });
  try { await win.webContents.session.clearStorageData({ storages: ['localstorage'] }); } catch(e){}
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2500);

  const pass = [], fail = [];
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); };
  const read = f => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch(e){ return null; } };

  /* ---------------- A 静态（Node 侧） ---------------- */
  const html = read('index.html') || '';
  const pkg  = read('package.json') || '';
  const css  = read('style49.css') || '';
  const d49  = read('js/data49.js') || '';
  const w49  = read('js/world49.js') || '';
  const u49  = read('js/ui49.js') || '';
  const four = ['js/data49.js', 'js/world49.js', 'js/ui49.js', 'style49.css'];
  ok('A.fourFiles', four.every(f => fs.existsSync(path.join(__dirname, '..', f))));
  ok('A.cssDiscipline', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css));
  ok('A.cssLast', html.indexOf('style48.css') < html.indexOf('style49.css') &&
     html.indexOf('style49.css') < html.indexOf('</head>'));
  ok('A.pkgFiles', pkg.indexOf('"style49.css"') >= 0);
  ok('A.dataBeforeCore', html.indexOf('js/data48.js') < html.indexOf('js/data49.js') &&
     html.indexOf('js/data49.js') < html.indexOf('js/core.js'));
  ok('A.worldOrder', html.indexOf('js/world48.js') < html.indexOf('js/world49.js'));
  ok('A.uiBeforeBoot', html.indexOf('js/ui48.js') < html.indexOf('js/ui49.js') &&
     html.indexOf('js/ui49.js') < html.indexOf('js/boot.js'));
  ok('A.noPush', !/SCENES\.push|NPCS\.push|ITEMS\.push|MAPS\.push|DIVAS\.push|events\.push/.test(d49 + w49 + u49));
  ok('A.noHotWrap', !/FX29\.rollDay\s*=|UI\.renderWorld\s*=|Diva\.addHearts\s*=|World\.addExp\s*=/.test(d49 + w49 + u49));
  ok('A.prefixedIds', /data-id="n:/.test(u49) && !/data-id="(?!n:)/.test(u49));
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const d49strip = strip(d49);
  ok('A.noSpoilerWords', !/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到|还有 N 位/.test(d49strip));
  ok('A.nanamiBanWords', !/绝望|贾巴沃克岛|学级裁判/.test(d49strip));
  ok('A.noCurlyQuotes', d49strip.indexOf('\u201c') < 0 && d49strip.indexOf('\u201d') < 0);

  /* 新层文案零违规：vm 加载后只扫剧本流，覆盖表的 key 是旧句，不算 */
  const box = { DATA: {}, console };
  vm.createContext(box);
  try { vm.runInContext(d49, box, { filename:'data49.js' }); } catch(e){ ok('A.vmLoad', false, String(e)); }
  const D49 = box.DATA;
  const HARD = [
    /[：:]/, /[—–]/,
    /不是[^，。！？]{0,24}而是|并非[^，。！？]{0,24}而是|不在于[^，。！？]{0,24}而在于|与其说[^，。！？]{0,24}不如说|不只[^，。！？]{0,24}还|看似[^，。！？]{0,24}实则|表面[^，。！？]{0,24}实际/,
    /不丢|说白了|说穿了|先说结论/,
    /更微妙的是|还有一层|只说对了一半|值得注意的是|需要指出的是|从某种意义上说/,
    /赋能|抓手|闭环|沉淀|链路|底层逻辑|价值主张|全方位|深度融合|持续赋能/,
    /彰显|诠释|见证着|承载着|象征着|勾勒|编织|谱写|华章|新篇章|不仅仅是/,
    /^这就是|^或许，|^也许，|^终究|^说到底/,
    /触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到|还有 N 位/,
    /绝望|贾巴沃克岛|学级裁判/
  ];
  const bad = [];
  function strings(v, fn){
    if (typeof v === 'string'){ fn(v); return; }
    if (Array.isArray(v)){ v.forEach(x => strings(x, fn)); return; }
    if (v && typeof v === 'object') Object.keys(v).forEach(k => strings(v[k], fn));
  }
  strings({ ch:D49.FX49_CHAPTERS, texts:D49.FX49_TEXTS, street:D49.FX49_STREET }, s => {
    HARD.forEach((re, i) => { if (re.test(s)) bad.push([i, s.slice(0, 50)]); });
  });
  Object.keys(D49.FX49_REWRITES || {}).forEach(k => {
    const v = D49.FX49_REWRITES[k];
    HARD.forEach((re, i) => { if (re.test(v)) bad.push([i, 'rewrite:' + v.slice(0, 40)]); });
  });
  ok('A.newTextClean', bad.length === 0, bad.slice(0, 6));
  ok('A.chapterCounts', D49.FX49_CHAPTERS &&
    D49.FX49_CHAPTERS.nanami.length === 8 &&
    D49.FX49_CHAPTERS.tianyi.length === 7 &&
    D49.FX49_CHAPTERS.theatre.length === 5);
  const keys = Object.keys(D49.FX49_REWRITES || {});
  ok('A.rewriteCount', keys.length === 21, keys.length);
  const oldRaw = ['js/data34.js','js/data7.js','js/data48.js']
    .map(f => read(f) || '').join('\n').replace(/'\s*\+\s*'/g, '');
  ok('A.rewriteKeysReal', keys.every(k => oldRaw.indexOf(k) >= 0),
    keys.filter(k => oldRaw.indexOf(k) < 0).slice(0, 3));
  ok('A.textFilled', Object.keys(D49.FX49_TEXTS || {}).length >= 15 &&
    Object.keys(D49.FX49_TEXTS).every(k => typeof D49.FX49_TEXTS[k] === 'string' && D49.FX49_TEXTS[k].length > 0));

  /* ---------------- B~H（Electron 注入侧） ---------------- */
  const R = await win.webContents.executeJavaScript(`(function(){
    const C = {}, D = {}, E = [];
    const a = (k, v, info) => { C[k] = !!v; if (info !== undefined) D[k] = info; };
    try {
      window.save = function(){}; window.saveSoon = function(){};
      if (typeof World !== 'undefined' && World) World.save = function(){};
      try { story.done.ch0 = true; state.story.pending = null; hideSheets(); } catch(e){}
      const F = FX49, U = UI49, DD = DATA;
      const VER = '${VER}';

      /* ---------------- B 挂载 ---------------- */
      a('B.fx49', typeof F !== 'undefined' && typeof F.begin === 'function');
      a('B.ui49', typeof U !== 'undefined' && typeof U.open === 'function');
      const vn = v => { const p = String(v).split('.').map(Number); return p[0]*100 + p[1]*10 + (p[2]||0); };
      a('B.version', /^[0-9]+\.[0-9]+\.[0-9]+$/.test(DD.FX49_VERSION) &&
        vn(VER) >= vn(DD.FX49_VERSION), [DD.FX49_VERSION, VER]);
      a('B.rewrites21', F._rewriteHits === 21 &&
        Object.keys(DD.FX49_REWRITES).every(k => (F._rewriteHitKeys||[]).indexOf(k) >= 0),
        [F._rewriteHits, Object.keys(DD.FX49_REWRITES).length]);
      a('B.wrapNetcafe', UI38.netcafeHTML._fx49Wrapped === true);
      a('B.wrapTheatre', UI.sceneRenderers.theatre._fx49Wrapped === true);
      a('B.wrapMigrate', World.migrateWorld._fx49Wrapped === true);
      const hot = [];
      /* UI/Diva/FX29 是模块内 const，不挂 window，只能用 typeof 守卫取 */
      [['FX29.rollDay', (typeof FX29 !== 'undefined') ? FX29.rollDay : null],
       ['UI.renderWorld', (typeof UI !== 'undefined') ? UI.renderWorld : null],
       ['Diva.addHearts', (typeof Diva !== 'undefined') ? Diva.addHearts : null],
       ['addExp', (typeof addExp !== 'undefined') ? addExp : null]]
        .forEach(x => { if (typeof x[1] === 'function') hot.push(x); });
      a('B.hotUntouched', hot.length >= 3 && hot.every(x => !x[1]._fx49Wrapped),
        hot.map(x => x[0]));
      a('B.hardTables', DD.DIVAS.reduce((s,d)=>s+(d.events||[]).length,0) === 35 &&
        FX38.storyList().length === 3 && FX38.dateList().length === 6);
      a('B.acts', ['fx49Open','fx49Again','fx49Next','fx49Fold','fx49Pick']
        .every(k => typeof UI.actions[k] === 'function'));
      a('B.sceneMarksKept', UI.renderScene._fx38Wrapped === true &&
        UI.renderScene._fx48Wrapped === true,
        Object.keys(UI.renderScene).filter(k=>k.indexOf('_fx')===0));
      /* world5~9 直接替换 migrateWorld 且不带 _fx* 标记，所以不数标记，
         改为验证三段迁移链都没被截断：base 默认字段 / world5 home / FX4.9 fx49 */
      let mig = null;
      try { mig = World.migrateWorld({ plots: [] }, { day: 1 }); } catch(e){}
      a('B.migrateMarksKept', World.migrateWorld._fx49Wrapped === true &&
        !!mig && Array.isArray(mig.plots) && typeof mig.petCoins === 'number' &&
        !!mig.home && !!mig.fx49 && typeof mig.fx49.seen === 'object',
        mig && Object.keys(mig).slice(0, 10));

      /* ---------------- C 章节流程 ---------------- */
      const chains = ['nanami','tianyi','theatre'];
      a('C.chainCounts', F.chapters('nanami').length===8 && F.chapters('tianyi').length===7 &&
        F.chapters('theatre').length===5);
      a('C.nextFirst', (F.next('nanami')||{}).id === 'n1' &&
        (F.next('tianyi')||{}).id === 't1' && (F.next('theatre')||{}).id === 's1');
      a('C.noSkip', F.begin('n3').ok === false && F.begin('n8').ok === false);
      a('C.highNeedLocked', F.byId('n8').need === 95 && !F.reachable(F.byId('n8')));
      a('C.unknownId', F.begin('zz9').ok === false);
      state.day = 611;
      const coinsBefore = state.coins, affBefore = FX38.aff(), heartsBefore = Diva.hearts('tianyi');
      const r1 = F.begin('n1');
      a('C.beginOk', r1.ok === true && r1.beats.length >= 8 && r1.choice !== null,
        [r1.ok, r1.beats && r1.beats.length]);
      a('C.firstNoVariant', r1.beats.length === F.byId('n1').beats.length);
      a('C.dayNotSpentBeforeChoose', !F.spentToday('nanami'));
      const ck = F.choose('n1','sit');
      a('C.chooseOk', ck.ok === true && ck.after.length >= 2 && ck.echo.length >= 4);
      a('C.seenMark', F.seen('n1') && F.ensure().marks.n1 === 'sit');
      a('C.echo', F.echo('nanami') === '第三台机开着，椅子没推回去。', F.echo('nanami'));
      a('C.readList', F.readList('nanami').length === 1 && F.readList('nanami')[0].id === 'n1');
      a('C.daySpent', F.spentToday('nanami'));
      a('C.onePerDay', F.begin('n2').ok === false);
      a('C.chooseTwice', F.choose('n1','ask').ok === false);
      a('C.noNumericChange', state.coins === coinsBefore && FX38.aff() === affBefore &&
        Diva.hearts('tianyi') === heartsBefore, [state.coins, coinsBefore]);
      state.day = 612;
      a('C.nextDayOpen', F.begin('n2').ok === true);
      /* 变体必须跟着 mark 走 */
      const built = F.build(F.byId('n2'));
      a('C.variantLead', built.length > F.byId('n2').beats.length &&
        built[0].s.indexOf('第三台机还开着') >= 0, built[0] && built[0].s);
      F.ensure().marks.n1 = 'ask';
      const built2 = F.build(F.byId('n2'));
      a('C.variantFollowsMark', built2[0].s !== built[0].s && built2[0].s.indexOf('擦过') >= 0,
        built2[0] && built2[0].s);
      F.ensure().marks.n1 = 'sit';
      /* 回看不消耗次数、不出选项 */
      const rp = F.begin('n1', true);
      a('C.replay', rp.ok === true && rp.replay === true && rp.choice === null &&
        rp.beats.length > F.byId('n1').beats.length);
      a('C.replayNoMarkChange', F.ensure().marks.n1 === 'sit');
      /* 三条链各自记天数 */
      a('C.chainIndependent', !F.spentToday('tianyi') && !F.spentToday('theatre'));
      /* 每条链的进度来源不同 */
      a('C.progressFinite', Number.isFinite(F.progress('nanami')) &&
        Number.isFinite(F.progress('tianyi')) && Number.isFinite(F.progress('theatre')));
      a('C.tianyiByHearts', F.progress('tianyi') === Diva.hearts('tianyi'));
      a('C.theatreByUnlocked', F.progress('theatre') === Diva.unlockedCount());

      /* ---------------- D 文案与红线 ---------------- */
      const CH = DD.FX49_CHAPTERS, ban = [];
      const HARD2 = [/：/, /:/, /—/, /–/, /绝望/, /贾巴沃克岛/, /学级裁判/,
        /触发条件/, /五十/, /九十五/, /仓鼠/, /乐天/, /枫树满格/, /数到/, /还有 N 位/,
        /不是[^，。！？]{0,24}而是/, /彰显/, /承载着/, /不仅仅是/];
      function scanText(v){
        if (typeof v === 'string') HARD2.forEach(re => { if (re.test(v)) ban.push(v.slice(0,40)); });
        else if (Array.isArray(v)) v.forEach(scanText);
        else if (v && typeof v === 'object') Object.keys(v).forEach(k => scanText(v[k]));
      }
      scanText(CH); scanText(DD.FX49_STREET); scanText(DD.FX49_TEXTS);
      a('D.runtimeClean', ban.length === 0, ban.slice(0,4));
      const bio = DD.DIVAS[0].bio || '';
      a('D.bioRewritten', bio.indexOf('缺一块') >= 0 && bio.indexOf('：') < 0, bio.slice(-40));
      const dt1 = (DD.FX38_DATES[0].script||[]).map(x=>String(x.s||'')).join('|');
      a('D.datesNoDash', dt1.indexOf('——') < 0 && dt1.indexOf('商店街，上午。') >= 0);
      const towel = (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST : [])
        .filter(x => x && x.id === 'diva_towel')[0];
      a('D.itemDescClean', !!towel && towel.desc.indexOf('：') < 0 &&
        towel.desc.indexOf('唱到破音也没关系') >= 0, towel && towel.desc);
      a('D.fx48Template', DD.FX48_TEXTS &&
        Object.keys(DD.FX48_TEXTS).some(k => String(DD.FX48_TEXTS[k]).indexOf('摊上摆着 {n}') >= 0));
      a('D.lyricsIntact', DD.DIVAS[0].songs[0].line === '那一只蝴蝶 拼了命破茧' &&
        DD.DIVAS[0].songs[5].line === '蝉时雨 化成淡墨渲染暮色', DD.DIVAS[0].songs[0].line);
      a('D.confessIntact', DD.DIVAS[0].confess.title === '唱给你一个人听' &&
        DD.DIVAS[0].vow === '感谢你跨越次元壁来见我。');
      a('D.rewriteValuesClean', Object.keys(DD.FX49_REWRITES).every(k =>
        DD.FX49_REWRITES[k].indexOf('：') < 0 && DD.FX49_REWRITES[k].indexOf('—') < 0));

      /* ---------------- E 可见性与交互 ---------------- */
      UI.actions.fx38GoCafe(); UI.renderWorld(true);
      const nb = (document.getElementById('sceneBody')||{}).innerHTML || '';
      const netCardEl = document.querySelector('.fx49-nanami');
      const card49 = netCardEl ? netCardEl.innerHTML : '';
      a('E.netCard', nb.indexOf('fx49-nanami') >= 0 && card49.length > 0);
      a('E.streetLine', card49.indexOf('街角听来的') >= 0);
      a('E.netNoTotal', card49.indexOf('还有') < 0 && card49.indexOf('触发条件') < 0 &&
        card49.indexOf('/20') < 0 && card49.indexOf('/8') < 0);
      a('E.netPrefixedDom', card49.indexOf('data-id="n:') >= 0 &&
        !/data-id="(?!n:)/.test(card49));
      World.w().scene = 'theatre'; UI.renderWorld(true);
      const th = (document.getElementById('sceneBody')||{}).innerHTML || '';
      a('E.theatreCard', th.indexOf('fx49-tianyi') >= 0);
      a('E.stageCard', th.indexOf('fx49-theatre') >= 0);
      /* 完整走一段并选一项 */
      state.day = 613;
      F.ensure().day.nanami = 0;
      F.ensure().seen.n1 = 0;
      delete F.ensure().marks.n1;
      F.ensure().order.nanami = [];
      F.ensure().echo.nanami = '';
      UI.actions.fx49Open('n:n1');
      a('E.cineMounted', !!document.getElementById('fx49Cine'));
      a('E.cineHasTxt', !!document.getElementById('fx49Txt'));
      let guard = 0, optSeen = 0, whoSeen = false;
      while (document.getElementById('fx49Cine') && guard < 180){
        const opts = document.querySelectorAll('#fx49Choices .fx49-opt');
        if (opts.length){ optSeen = opts.length; UI.actions.fx49Pick('n:other'); }
        else {
          const w = (document.querySelector('#fx49Cine .fx49-who')||{}).textContent || '';
          if (w.indexOf('七海') >= 0 || w === '你') whoSeen = true;
          UI.actions.fx49Next();
        }
        guard++;
      }
      a('E.optCount', optSeen >= 2 && optSeen <= 3, optSeen);
      a('E.whoShown', whoSeen);
      a('E.cineClosed', !document.getElementById('fx49Cine'), guard);
      a('E.pickLanded', F.seen('n1') && F.ensure().marks.n1 === 'other' &&
        F.echo('nanami').indexOf('靠门那台') >= 0, F.echo('nanami'));
      /* 立绘按说话人切换 */
      const one = U.ptFor('nanami', { t:'q', w:'七海', m:'shy' });
      const two = U.ptFor('theatre', { t:'q', w:'初音' });
      a('E.portraitMap', one.indexOf('chiaki_shy.png') >= 0 && two.indexOf('miku.png') >= 0, [one,two]);
      /* 回看 */
      UI.actions.fx49Again('n:n1');
      a('E.replayMounted', !!document.getElementById('fx49Cine'));
      a('E.replayNoChoice', !!(U._reading && U._reading.choice === null));
      UI.actions.fx49Fold();
      a('E.foldClean', !document.getElementById('fx49Cine'));

      /* ---------------- F 兼容 ---------------- */
      const snap = F.snapshot();
      a('F.snapshot', !!snap && !!snap.seen && !!snap.marks && !!snap.echo && !!snap.order);
      const w = World.w();
      const saved = JSON.parse(JSON.stringify(w.fx49));
      w.fx49 = null;
      a('F.oldSave', !!F.ensure() && !!F.ensure().seen && Array.isArray(F.ensure().order.nanami));
      w.fx49 = { seen:7, marks:'bad', echo:null, day:[], order:3 };
      const fixed = F.ensure();
      a('F.dirtySafe', !!fixed && typeof fixed.seen === 'object' && typeof fixed.marks === 'object' &&
        Array.isArray(fixed.order.nanami) && typeof fixed.echo === 'object');
      w.fx49 = saved;
      a('F.restore', F.seen('n1') && F.ensure().marks.n1 === 'other');
      a('F.coinsInt', Number.isInteger(state.coins));

      /* ---------------- G 结构 ---------------- */
      let graphOk = true, choiceOk = true, echoOk = true, beatOk = true, variantOk = true;
      chains.forEach(chain => {
        const list = F.chapters(chain), prev = {};
        list.forEach((c, ci) => {
          if (!Array.isArray(c.beats) || c.beats.length < 8) beatOk = false;
          const opts = (c.choice && c.choice.opts) || [];
          const ids = {};
          if (opts.length < 2 || opts.length > 3) choiceOk = false;
          opts.forEach(o => {
            if (!o.id || ids[o.id] || !o.label || !o.echo || o.echo.length < 4 ||
                !Array.isArray(o.after) || o.after.length < 2) echoOk = false;
            ids[o.id] = 1;
          });
          Object.keys(c.variants || {}).forEach(preId => {
            if (!prev[preId]) graphOk = false;
            const allow = prev[preId] ? (prev[preId].choice.opts||[]).map(x=>x.id) : [];
            Object.keys(c.variants[preId]).forEach(oid => {
              if (allow.indexOf(oid) < 0) graphOk = false;
              if (!Array.isArray(c.variants[preId][oid]) || !c.variants[preId][oid].length) variantOk = false;
            });
          });
          if (ci > 0 && !Object.keys(c.variants || {}).length) variantOk = false;
          prev[c.id] = c;
        });
      });
      a('G.graphConnected', graphOk);
      a('G.choiceKinds', choiceOk);
      a('G.echoAndAfter', echoOk);
      a('G.beatsMin', beatOk);
      a('G.variantsAll', variantOk);
      let beatTotal = 0, optTotal = 0;
      chains.forEach(chain => F.chapters(chain).forEach(c => {
        beatTotal += c.beats.length;
        (c.choice.opts||[]).forEach(o => beatTotal += o.after.length);
        optTotal += (c.choice.opts||[]).length;
      }));
      a('G.contentVolume', beatTotal >= 400 && optTotal >= 50, [beatTotal, optTotal]);
      D.G_volume = [beatTotal, optTotal];

      /* ---------------- H 只读 ---------------- */
      const beforeDivas = JSON.stringify(DD.DIVAS.map(d => (d.events||[]).length));
      F.begin('t1'); F.snapshot(); F.streetLine();
      a('H.divaEventsReadOnly', JSON.stringify(DD.DIVAS.map(d => (d.events||[]).length)) === beforeDivas);
      a('H.noThrow', E.length === 0, E);
      a('H.textKeysNonEmpty', Object.keys(DD.FX49_TEXTS).every(k => DD.FX49_TEXTS[k].length > 0));
      a('H.streetDeterministic', (function(){
        const d0 = F.streetLine(); const day = state.day;
        state.day = day + 2; const d2 = F.streetLine(); state.day = day;
        return d0.length > 0 && d2.length > 0 && d0 !== d2;
      })());
    } catch(e){ E.push(String(e && e.stack || e).slice(0, 700)); }
    return { C:C, D:D, E:E };
  })()`, true);

  Object.keys(R.C).forEach(k => ok(k, R.C[k], R.D[k]));
  R.E.forEach(e => ok('THREW', false, e));

  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length +
    ' FAIL=' + fail.length + ' CONSOLE_ERRORS=' + errors.length);
  if (fail.length) fail.forEach(f => console.log('  - ' + f));
  if (errors.length) errors.slice(0, 5).forEach(e => console.log('  ! ' + e));
  await win.destroy();
  app.exit(fail.length ? 1 : 0);
});
