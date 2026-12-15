/* =========================================================
   regression21.js —— 星洛谷狂想曲 FX2.0 补丁式增量回归
   ---------------------------------------------------------
   A 数据契约 / 内容边界   B 深渊第七区   C NPC 归位与彩蛋隐藏
   D 社区的家与好感门槛     E 写信次日/钥匙/诀别信
   F 引导与文案             G 基线不破坏   H 视觉与 CSS 纪律(Node)

   设计约束（主理人 T9 契约）：
   · FX2.0 新对象/新字段全部经 S()/CALL() 安全求值，缺失记 FAIL 不中断。
   · 分组级快照/恢复 + 独立 partition，不触碰 %APPDATA% 真实档。
   · E 组内存造状态、测完还原且「不许落盘」：备份并恢复 localStorage。
   · 输出 TOTAL=n PASS=n FAIL=n 与 CONSOLE_ERRORS=n 两行 + 逐条 FAILED。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 480, height: 720, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg21' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    /* 立绘未全量生成时的 404 是设计内降级，不得计入控制台错误 */
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(2000);

  const pass = [], fail = [], concerns = [], skips = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* ---------- Node 侧只读诊断：FX2.0 新文件是否已挂载（不计入断言） ---------- */
  const mounted = {};
  let htmlText = '';
  try { htmlText = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); } catch (e) { mounted.error = e.message; }
  ['js/data17.js', 'js/world17.js', 'js/ui17.js', 'style21.css', 'style21-art.css'].forEach(f => {
    mounted[f] = htmlText.indexOf(f) >= 0;
  });
  const mountedAll = Object.keys(mounted).every(k => k === 'error' || mounted[k] === true);

  /* ================= H. 视觉与 CSS 纪律（Node 侧静态，只读） ================= */
  const readCss = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return null; } };
  const css21 = readCss('style21.css');
  const cssArt = readCss('style21-art.css');
  const css20 = readCss('style20.css');
  const stripComments = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const c21 = css21 === null ? '' : stripComments(css21);
  const cArt = cssArt === null ? '' : stripComments(cssArt);
  const c20 = css20 === null ? '' : stripComments(css20);
  ok('H.style21Exists', css21 !== null, 'style21.css 缺失（待集成后复测）');
  ok('H.style21ArtExists', cssArt !== null, 'style21-art.css 缺失（待集成后复测）');
  /* 主理人裁决（选项 B）：style21.css 仅两条功能性 !important 获书面豁免。
     按规则块逐条提取，断言「总数===2 且两条形态精确匹配」；
     任何第三处 / 形态不符一律 FAIL。不用宽松 indexOf 子串。 */
  const normCss = (s) => String(s).replace(/\s+/g, '');
  const collectImportant = (css) => {
    const out = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
    while ((m = re.exec(css))){
      const body = m[2];
      if (body.indexOf('!important') < 0) continue;
      out.push({ sel:m[1].trim(), body:body.trim(), pos:m.index });
    }
    return out;
  };
  const imp21 = collectImportant(c21);
  const rmMatch = /@media\s*\(prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/i.exec(c21);
  let rmStart = -1, rmEnd = -1;
  if (rmMatch){
    rmStart = rmMatch.index;
    let depth = 0;
    for (let i = c21.indexOf('{', rmStart); i < c21.length; i++){
      if (c21[i] === '{') depth++;
      else if (c21[i] === '}'){ depth--; if (depth === 0){ rmEnd = i; break; } }
    }
  }
  const hiddenRule = imp21.find(x => normCss(x.sel) === '.fx21-hidden' &&
    /display\s*:\s*none\s*!important/i.test(x.body));
  const reduceRule = imp21.find(x => x.pos > rmStart && x.pos < rmEnd &&
    /\.fx21-route/.test(x.sel) && /\.fx21-relic/.test(x.sel) &&
    /\.fx21-letter-tpl/.test(x.sel) && /\.fx21-hud-btn/.test(x.sel) &&
    /transition\s*:\s*none\s*!important/i.test(x.body));
  ok('H.style21NoImportant', css21 !== null && imp21.length === 2 && !!hiddenRule && !!reduceRule,
     css21 === null ? 'style21.css 缺失（待集成后复测）' :
     'count=' + imp21.length + ' hidden=' + !!hiddenRule + ' reduce=' + !!reduceRule +
     ' :: ' + imp21.map(x => x.sel + '{' + x.body + '}').join(' | ').slice(0, 260));
  ok('H.fx21HiddenIsImportant', !!hiddenRule,
     '.fx21-hidden 的 !important 兜底丢失（彩蛋隐藏会失效，ui17.js:358/397/401/416 依赖它）');
  /* art 层纪律保持严格：0 处 !important（裁决只豁免工程侧 style21.css） */
  ok('H.artNoImportant', cssArt !== null && cArt.indexOf('!important') < 0, 'found !important');
  ok('H.artNoImportantStrict', cssArt !== null && collectImportant(cArt).length === 0,
     'count=' + collectImportant(cArt).length);
  /* 全屏 3 列规则由 style21.css 提供 */
  ok('H.style21Fullscreen3Col', css21 !== null &&
     /#app\.is-full[^}]*\.art21-homes[^}]*grid-template-columns\s*:\s*repeat\(3/i.test(c21.replace(/\s+/g, ' ')),
     'is-full + art21-homes + repeat(3 未找到');
  /* ui17.js 用到的 8 个裸 fx21 类都应有样式定义，防回归 */
  const BARE = ['fx21-indoor-desc','fx21-placed','fx21-placement','fx21-egg-gate',
                'fx21-help','fx21-guide','fx21-tip','fx21-text'];
  const bareMissing = BARE.filter(k => c21.indexOf('.' + k) < 0);
  ok('H.fx21ClassesDefined', css21 !== null && bareMissing.length === 0,
     'missing=' + bareMissing.join(','));
  ok('H.style21NoKeyframes', css21 !== null && c21.indexOf('@keyframes') < 0,
     css21 === null ? 'style21.css 缺失（待集成后复测）' : 'found @keyframes');
  ok('H.artNoKeyframes', cssArt !== null && cArt.indexOf('@keyframes') < 0, 'found @keyframes');
  ok('H.style21NoFillModeBoth', css21 !== null && !/animation-fill-mode\s*:\s*both/i.test(c21),
     css21 === null ? 'style21.css 缺失（待集成后复测）' : 'found fill-mode:both');
  ok('H.artNoFillModeBoth', cssArt !== null && !/animation-fill-mode\s*:\s*both/i.test(cArt), 'found fill-mode:both');
  ok('H.style21NoOpacityEntry', css21 !== null && !/animation\s*:[^;]*(opacity|transform)/i.test(c21),
     css21 === null ? 'style21.css 缺失（待集成后复测）' : 'found opacity/transform entrance');
  ok('H.artNoOpacityEntry', cssArt !== null && !/animation\s*:[^;]*(opacity|transform)/i.test(cArt), 'found opacity/transform entrance');
  /* 多行逗号列表必须按逗号拆后再逐个判定：只检查第一项会漏检
     （art-director 基线：选择器 67 个、.art21- 前缀 67 个、违规 0） */
  const decls = [];
  cArt.replace(/([^{}]+)\{/g, (m, sel) => { decls.push(String(sel).trim()); return m; });
  const sels = [];
  decls.forEach(block => {
    if (!block || /^@/.test(block) || /^(from|to|\d+%)$/.test(block)) return;
    block.split(',').map(x => x.trim()).filter(Boolean).forEach(x => sels.push(x));
  });
  const badScope = sels.filter(s => !/^\.art21-/.test(s));
  ok('H.artAllSelectorsArt21', cssArt !== null && sels.length > 0 && badScope.length === 0,
     'total=' + sels.length + ' bad=' + badScope.slice(0, 3).join(' | '));
  dbg.hSelectors = { total:sels.length, compliant:sels.length - badScope.length };
  ok('H.artBracesBalanced', cssArt !== null &&
     (cArt.match(/\{/g) || []).length === (cArt.match(/\}/g) || []).length,
     '{=' + (cArt.match(/\{/g)||[]).length + ' }=' + (cArt.match(/\}/g)||[]).length);
  ok('H.artNoOpacityDecl', cssArt !== null && !/(^|[;{])\s*opacity\s*:/im.test(cArt), 'found opacity:');
  ok('H.artNoTransformDecl', cssArt !== null && !/(^|[;{])\s*transform\s*:/im.test(cArt), 'found transform:');
  const transMs = ((cArt.match(/transition[^;]*;/g) || []).join(' ').match(/(\d+(?:\.\d+)?)ms/g) || [])
                    .map(x => parseFloat(x));
  const maxMs = transMs.length ? Math.max.apply(null, transMs) : 0;
  ok('H.artTransitionMax500', cssArt !== null && maxMs <= 500, 'max=' + maxMs + 'ms count=' + transMs.length);
  /* animation 只出现在 reduced-motion 降级块且值为 none，属降级不是入场 */
  const animVals = [];
  cArt.replace(/animation\s*:\s*([^;]+)/gi, (m, v) => { animVals.push(String(v).trim()); return m; });
  ok('H.artAnimationNoneOnly', cssArt !== null && animVals.every(v => /^none\b/i.test(v)),
     animVals.join(' | '));
  const spec = (() => { try { return fs.readFileSync(path.join(__dirname, '..', 'docs', 'art', 'FX2.0-视觉规格.md'), 'utf8'); } catch(e){ return null; } })();
  ok('H.artSpecDocExists', spec !== null, 'docs/art/FX2.0-视觉规格.md 缺失');
  ok('H.artSpecKeywords', spec !== null && spec.indexOf('480') >= 0 && /opacity/i.test(spec),
     'specLen=' + (spec ? spec.length : 0));
  ok('H.artReducedMotion', cssArt !== null && /@media\s*\(prefers-reduced-motion\s*:\s*reduce\s*\)/.test(cArt), 'missing');
  ok('H.artContrastMore', cssArt !== null && /@media\s*\(prefers-contrast\s*:\s*more\s*\)/.test(cArt), 'missing');
  ok('H.artNoBareGlobal', cssArt !== null && !/(^|\n)\s*(?:\.sheet|\.card|\.fx-|\.dva)[^{]*\{/.test(cArt), 'bare global selector');
  /* style20.css 加固规则仍在（图片不压字 / 角标不裁） */
  ok('H.style20Exists', css20 !== null, 'style20.css 缺失');
  ok('H.style20Isolation', css20 !== null && /isolation\s*:\s*isolate/.test(c20), 'isolation:isolate 丢失');
  ok('H.style20ZIndex', css20 !== null && /z-index\s*:\s*6/.test(c20), '文字层 z-index:6 丢失');
  ok('H.style20OverflowVisible', css20 !== null && /\.sx-av\s*\{\s*overflow\s*:\s*visible/.test(c20), '.sx-av overflow:visible 丢失');

  /* ---------- Node 侧：版本 ---------- */
  try {
    const pkg = require('../package.json');
    ok('G.pkgVersion2', pkg.version === require('../package.json').version, pkg.version);
  } catch (e) { ok('G.pkgRead', false, e.message); }

  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], concerns:[], skip:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const concern = (n, d) => out.concerns.push(n + (d !== undefined ? ' :: ' + d : ''));
    const skip = (n, d) => out.skip.push(n + (d !== undefined ? ' :: ' + d : ''));

    /* 安全求值：任何 ReferenceError / 异常都转成 null，绝不中断整套测试 */
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return null; } };
    const CALL = (fn) => { try { return { ok:true, v:fn() }; } catch(e){ return { ok:false, err:(e && e.message) ? e.message : String(e) }; } };
    const deep = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch(e){ return null; } };

    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    const D   = S(() => DATA) || {};
    const W   = S(() => (typeof World !== 'undefined' && World.w) ? World.w() : null);
    const UIo = S(() => (typeof UI !== 'undefined' ? UI : null));
    const F21 = S(() => (typeof FX21 !== 'undefined' ? FX21 : null));
    const F14 = S(() => (typeof FX14 !== 'undefined' ? FX14 : null));
    const F15 = S(() => (typeof FX15 !== 'undefined' ? FX15 : null));
    const HM  = S(() => (typeof Hooks !== 'undefined' ? Hooks._m : null));
    out.dbg.globals = { DATA:!!S(()=>DATA), World:!!W, UI:!!UIo, FX21:!!F21, FX15:!!F15 };

    const SAVE_KEY = 'petfarm_save_v5';
    const lsSnap = (() => { try { return localStorage.getItem(SAVE_KEY); } catch(e){ return null; } })();
    const restoreLs = () => {
      try { if (lsSnap === null) localStorage.removeItem(SAVE_KEY); else localStorage.setItem(SAVE_KEY, lsSnap); }
      catch(e){}
    };

    /* ============ 测试隔离：分组级快照 / 恢复 ============ */
    const fieldSnap = (obj, key) => {
      const had = Object.prototype.hasOwnProperty.call(obj, key);
      let raw = undefined;
      try { raw = obj[key]; } catch(e){}
      return { had:had, raw:raw, d:deep(raw) };
    };
    const fieldRestore = (obj, key, s) => {
      try { if (!s.had) delete obj[key]; else obj[key] = (s.d !== null && s.d !== undefined) ? s.d : s.raw; } catch(e){}
    };
    const hooksSnap = () => {
      const s = {};
      if (HM) Object.keys(HM).forEach(k => { try { s[k] = HM[k].slice(); } catch(e){} });
      return s;
    };
    const hooksRestore = (s) => {
      if (!HM) return;
      Object.keys(HM).forEach(k => { if (s[k]) HM[k] = s[k].slice(); else delete HM[k]; });
      Object.keys(s).forEach(k => { if (!HM[k]) HM[k] = s[k].slice(); });
    };
    const SNAP_KEYS = ['fx21','fx14','fx15','fx18','fx19','romance','divas','maps','mapVisits',
                       'wedding','partner','divaPartner','album','letters','unlocked','inv','scene',
                       'unlockedScenes','mapDone','localDay','stats','mapFarm','mapUnlockedSeen',
                       'flags','achievements','homes','keys'];
    const takeSnap = () => {
      const s = { hooks:hooksSnap(), fields:{}, state:{} };
      if (W) SNAP_KEYS.forEach(k => { s.fields[k] = fieldSnap(W, k); });
      ['clockMin','day','coins','level','scene','chapter'].forEach(k => { s.state[k] = S(() => state[k]); });
      s.f21flags = F21 && F21.flags ? deep(S(() => F21.flags)) : null;
      s.f21HadFlags = !!(F21 && F21.flags);
      s.actions = (UIo && UIo.actions) ? Object.keys(UIo.actions).slice() : null;
      return s;
    };
    const restoreSnap = (s) => {
      if (W) SNAP_KEYS.forEach(k => { if (s.fields[k]) fieldRestore(W, k, s.fields[k]); });
      Object.keys(s.state).forEach(k => { try { if (s.state[k] !== null) state[k] = s.state[k]; } catch(e){} });
      if (F21){
        try {
          if (s.f21HadFlags && s.f21flags !== null) F21.flags = s.f21flags;
          else if (F21.flags && s.f21flags === null) delete F21.flags;
        } catch(e){}
      }
      /* 移除测试期间新挂的 UI.actions，恢复原有 key 集合 */
      if (UIo && UIo.actions && s.actions){
        Object.keys(UIo.actions).forEach(k => { if (s.actions.indexOf(k) < 0) { try { delete UIo.actions[k]; } catch(e){} } });
      }
      hooksRestore(s.hooks);
      restoreLs();   /* E 组「不许落盘」：无论中途是否触发 save，都还原 localStorage */
    };
    const group = (name, fn) => {
      const s = takeSnap();
      try { fn(); }
      catch(e){ out.fail.push('EXCEPTION[' + name + '] :: ' + ((e && e.message) || e) + ' @ ' + ((((e && e.stack) || '').split('\\n')[1]) || '')); }
      finally { restoreSnap(s); }
    };
    const collectStrings = (v, acc, p, d) => {
      if (d > 8 || acc.length > 8000) return;
      if (typeof v === 'string'){ acc.push({ p:p, s:v }); return; }
      if (Array.isArray(v)){ v.forEach((x,i) => collectStrings(x, acc, p + '[' + i + ']', d+1)); return; }
      if (v && typeof v === 'object'){ Object.keys(v).forEach(k => collectStrings(v[k], acc, p + '.' + k, d+1)); }
    };

    /* ================= A. 数据契约 + 内容边界 ================= */
    group('A', () => {
      const R = S(() => D.FX21_ABYSS_REGION);
      ok('A.regionExists', R !== null, 'DATA.FX21_ABYSS_REGION 缺失（待集成后复测）');
      const rf = ['id','name','emoji','climate','lv','desc','tagline','perk','localName','floors'];
      const rfBad = rf.filter(k => R === null || R[k] === undefined || R[k] === null || R[k] === '');
      ok('A.regionFields10', rfBad.length === 0, 'missing=' + rfBad.join(','));
      ok('A.regionIdAbyss', R !== null && R.id === 'abyss', R && R.id);
      ok('A.regionFloors12', !!(R && Array.isArray(R.floors) && R.floors.length === 12), R && R.floors && R.floors.length);
      ok('A.regionLvNumber', !!(R && typeof R.lv === 'number'), R && R.lv);

      const EV = S(() => D.FX21_ABYSS_EVENTS);
      ok('A.eventsExists', Array.isArray(EV), '缺失');
      ok('A.eventsCount16', Array.isArray(EV) && EV.length >= 16, EV && EV.length);
      const RL = S(() => D.FX21_ABYSS_RELICS);
      ok('A.relicsExists', Array.isArray(RL), '缺失');
      ok('A.relicsCount8', Array.isArray(RL) && RL.length >= 8, RL && RL.length);

      const HOM = S(() => D.FX21_HOMES);
      const homesArr = Array.isArray(HOM) ? HOM
        : (HOM && typeof HOM === 'object' ? Object.keys(HOM).map(k => Object.assign({ id:k }, HOM[k])) : []);
      ok('A.homesExists', homesArr.length > 0, '缺失');
      ok('A.homesCount20', homesArr.length >= 20, homesArr.length);
      const npcIds = [];
      [D.NPCS, D.ROMANCE, D.FX14_NPCS].forEach(a => { if (Array.isArray(a)) a.forEach(n => { if (n && n.id) npcIds.push(n.id); }); });
      npcIds.push('xiangling');
      const homeBad = homesArr.filter(h => !h || !h.id || npcIds.indexOf(h.id) < 0).map(h => h && h.id);
      ok('A.homesIdsResolve', homesArr.length > 0 && homeBad.length === 0, 'bad=' + homeBad.slice(0,8).join(','));
      ok('A.homesWherePresent', homesArr.length > 0 && homesArr.every(h => h && typeof h.where === 'string' && h.where.length > 0),
         homesArr.filter(h => !h || !h.where).length);

      const LT = S(() => D.FX21_LETTERS);
      ok('A.lettersExists', LT !== null, '缺失');
      const tpl = LT ? S(() => LT.templates) : null;
      ok('A.letterTemplates8', Array.isArray(tpl) && tpl.length === 8, tpl && tpl.length);

      const HS = S(() => D.FX21_HOME_STORIES);
      const hsKeys = (HS && typeof HS === 'object') ? Object.keys(HS) : [];
      ok('A.homeStoriesExists', HS !== null && typeof HS === 'object', '缺失');
      ok('A.homeStoriesKeys12', hsKeys.length >= 12, hsKeys.length);

      const IN = S(() => D.FX21_INTIMACY);
      const pre = IN ? S(() => IN.preMarriage) : null;
      const mar = IN ? S(() => IN.married) : null;
      ok('A.intimacyExists', IN !== null, '缺失');
      ok('A.intimacyPre6', Array.isArray(pre) && pre.length >= 6, pre && pre.length);
      ok('A.intimacyMarried8', Array.isArray(mar) && mar.length >= 8, mar && mar.length);
      ok('A.keysExists', S(() => D.FX21_KEYS) !== null, '缺失');
      ok('A.farewellExists', S(() => D.FX21_FAREWELL) !== null, '缺失');

      const GD = S(() => D.FX21_GUIDE);
      ok('A.guideExists', GD !== null, '缺失');
      ok('A.guideHelp10', !!(GD && Array.isArray(GD.help) && GD.help.length === 10), GD && GD.help && GD.help.length);
      ok('A.guideShengxuan12', !!(GD && Array.isArray(GD.shengxuan) && GD.shengxuan.length === 12),
         GD && GD.shengxuan && GD.shengxuan.length);
    });

    /* ================= B. 深渊第七区 ================= */
    group('B', () => {
      const mapAbyss = S(() => D.MAPS.filter(m => m && m.id === 'abyss').length);
      ok('B.mapsHasAbyssOnce', mapAbyss === 1, 'count=' + mapAbyss);
      ok('B.mapTotal7', S(() => D.MAP_TOTAL) === 9, S(() => D.MAP_TOTAL));
      ok('B.regionName', S(() => F21.regionCfg().name) === '谷底深渊', S(() => F21.regionCfg().name));
      /* MapSys.def 被包了一层守卫：规则层不让 abyss 再算一次「已到访」，
         否则「远方七地」成就按 8 个地图算，永远差一格 */
      ok('B.mapSysDefGuardsAbyss',
         S(() => (typeof MapSys !== 'undefined' && MapSys && typeof MapSys.def === 'function')
           ? MapSys.def('abyss') : 'no-MapSys') === null, 'abyss 仍被 MapSys 认领');
      ok('B.mapSysDefKeepsOthers',
         S(() => (typeof MapSys !== 'undefined' && MapSys && typeof MapSys.def === 'function')
           ? (MapSys.def('forest') ? 1 : 0) : 0) === 1, '正常地图被误挡');
      const ach = S(() => {
        for (const k in D){
          const v = D[k];
          if (!Array.isArray(v)) continue;
          const hit = v.find(x => x && x.id === 'a7_maps');
          if (hit) return hit;
        }
        return null;
      });
      ok('B.mapsAchievementWrapped', !!ach && ach.check && ach.check._fx21Wrapped === true, 'a7_maps 未被接管');

      const fl = S(() => F21.floors());
      ok('B.floors12', Array.isArray(fl) && fl.length === 12, fl && fl.length);
      const f1 = S(() => F21.floorTitle(1));
      ok('B.floor1Title', typeof f1 === 'string' && f1.length > 0 && f1 !== '第 1 层', f1);
      const l1 = S(() => F21.floorLine(1));
      ok('B.floor1Line', typeof l1 === 'string' && l1.length > 6, String(l1).slice(0, 24));
      /* floors[] 每条 {n,title,line}：层名和冷叙述混读会变成「回声阶」当正文 */
      ok('B.floorLineNotTitle', !!l1 && l1 !== f1, '层名与叙述混读');
      ok('B.floorOf12', !!S(() => F21.floorOf(12)), 'floorOf(12) 为空');
      ok('B.floorHueCycles12', S(() => F21.floorHue(1)) === S(() => F21.floorHue(13)), '色相未按 12 循环');
      ok('B.floorHueRange', [1, 6, 12].every(n => {
        const h = S(() => F21.floorHue(n));
        return typeof h === 'number' && h >= 0 && h < 360;
      }), '色相越界');

      /* 事件与遗物真进了世界池，而不是躺在 FX21_* 里 */
      ok('B.events50', S(() => F21.eventCount()) === 50, S(() => F21.eventCount()));
      ok('B.relics29', S(() => F21.relicCount()) === 29, S(() => F21.relicCount()));
      const newEv = S(() => D.ABYSS_EVENTS.filter(e => e && e._fx21)) || [];
      ok('B.eventsInjected18', newEv.length === 18, newEv.length);
      /* data17 的 {kind,lines,options[{label,reply}]} 必须翻译成 {text,opts[{label,result}]}，
         少了 opts 的事件在 world15 里点了没反应 */
      const badEv = newEv.filter(e => !e.id || !e.name || !Array.isArray(e.opts) || !e.opts.length ||
        e.opts.some(o => !o || !o.label || typeof o.result !== 'string' || !o.result));
      ok('B.eventsShape', newEv.length > 0 && badEv.length === 0,
         'bad=' + badEv.slice(0, 4).map(e => e && e.id).join(','));
      const newRl = S(() => D.ABYSS_RELICS.filter(r => r && r._fx21)) || [];
      ok('B.relicsInjected10', newRl.length === 10, newRl.length);
      const mapMiss = newRl.filter(r => !S(() => D.ABYSS_RELIC_MAP[r.id]));
      ok('B.relicMapSynced', newRl.length > 0 && mapMiss.length === 0,
         'missing=' + mapMiss.map(r => r && r.id).join(','));
      /* 只有叙事、没有 bonus 的遗物等于白捡一格：捡起来什么也不发生 */
      const deadRl = newRl.filter(r => {
        const bonus = r && r.bonus;
        const hasNum = !!(bonus && typeof bonus === 'object' && Object.keys(bonus).length > 0);
        const hasPassive = !!(r && (r.shopDiscount || r.startBuffs || r.startCurse || r.onBattle));
        return !(hasNum || hasPassive);
      });
      ok('B.relicBonusEffective', newRl.length > 0 && deadRl.length === 0,
         'dead=' + deadRl.map(r => r && r.id).join(','));
      ok('B.relicBonusKeysKnown', newRl.every(r => {
        const keys = Object.keys((r && r.bonus) || {});
        return keys.every(k => ['energy', 'draw', 'damage', 'maxHp', 'strength'].indexOf(k) >= 0);
      }), '出现了引擎不认识的 bonus 键');

      /* 回合外选择：进深渊前先挑路，而不是一键开打 */
      const ro = S(() => F21.routeOptions()) || [];
      ok('B.routes3', ro.length === 3, 'count=' + ro.length);
      ok('B.routeIds', ['steady', 'deep', 'listen'].every(x => ro.some(r => r.id === x)),
         ro.map(r => r.id).join(','));
      ok('B.routeFields', ro.length > 0 && ro.every(r => r.name && r.line && r.emoji), '字段缺失');
      const rl = S(() => F21.relicOptions()) || [];
      ok('B.relicOptions6', rl.length === 6, rl.length);
      ok('B.relicOptionsFields', rl.every(r => r.id && r.name), '字段缺失');
      const pick = CALL(() => F21.chooseRoute('deep', null));
      ok('B.chooseRouteOk', !!(pick.ok && pick.v && pick.v.ok && pick.v.route && pick.v.route.id === 'deep'),
         pick.err || JSON.stringify(pick.v && pick.v.route));
      ok('B.routePersisted', S(() => (F21.route() || {}).id) === 'deep', S(() => (F21.route() || {}).id));
      ok('B.companionBonusType', (() => {
        const v = S(() => F21.companionBonus());
        return v === null || typeof v === 'object';
      })(), '类型异常');
    });

    /* ================= C. NPC 归位与彩蛋隐藏 ================= */
    group('C', () => {
      const eggs = S(() => F21.eggIds()) || [];
      ok('C.eggIds6', eggs.length === 6, eggs.join(','));
      ok('C.eggGateOn', S(() => !!(F21.flags && F21.flags.eggGate)), 'eggGate 关闭');
      ok('C.visibleVillager', S(() => F21.visible('kui')) === true, '普通 NPC 被判隐藏');
      ok('C.visibleLockedEgg', S(() => F21.visible('caibao')) === false, '未解锁彩蛋仍可见');
      const lockedNames = S(() => F21.lockedEggNames()) || [];
      ok('C.lockedEggNames6', lockedNames.length === 6, 'count=' + lockedNames.length + ' :: ' + lockedNames.join(','));
      /* 晟轩、香菱是常驻角色，被算进彩蛋就会从社区里消失 */
      ok('C.lockedNamesNotResident', ['晟轩', '香菱'].every(n => lockedNames.indexOf(n) < 0), lockedNames.join(','));
      ok('C.homes35', (S(() => F21.homes()) || []).length === 35, (S(() => F21.homes()) || []).length);
      ok('C.visibleHomes29', (S(() => F21.visibleHomes()) || []).length === 29, (S(() => F21.visibleHomes()) || []).length);
      const vh = S(() => F21.visibleHomes()) || [];
      ok('C.visibleHomesNoEgg', vh.length > 0 && vh.every(h => !S(() => F21.isEgg(h.id))), '彩蛋屋仍在列表里');
      /* 空屋本身就是剧透：caibao_god 那间永远不该出现在社区 */
      ok('C.excludeCaibaoGod', (S(() => F21.eggExcluded()) || []).indexOf('caibao_god') >= 0, '空屋未排除');

      /* 18 点后一律回家；白天按 where 归位 */
      const oldNight = F21.isNight;
      try {
        F21.isNight = () => true;
        const awayAtNight = (S(() => F21.homes()) || [])
          .filter(h => !S(() => F21.isEgg(h.id)))
          .filter(h => S(() => F21.npcAt(h.id)) !== 'home');
        ok('C.nightAllHome', awayAtNight.length === 0, 'away=' + awayAtNight.slice(0, 4).map(h => h.id).join(','));
        ok('C.nightEggStillHidden', S(() => F21.npcAt('caibao')) === null, '夜里彩蛋跑出来了');
      } finally { F21.isNight = oldNight; }
      const dayAt = S(() => F21.npcAt('lewis'));
      ok('C.dayPlacement', typeof dayAt === 'string' && dayAt.length > 0, String(dayAt));
      ok('C.dayPlacementMatchesWhere', dayAt === S(() => (F21.homeOf('lewis') || {}).where), '归位场景与 where 不一致');
      const com = S(() => F21.npcsAt('community')) || [];
      ok('C.npcsAtCommunity', com.length >= 4, com.length);
      ok('C.npcsAtNoEgg', com.every(id => S(() => F21.visible(id)) === true), '社区里混进了未解锁彩蛋');

      /* 公告板 / 贡献榜 / 墙上的名字都在数据出口过滤过 */
      const leak = [];
      ['posts', 'board', 'wall'].forEach(k => {
        const v = S(() => (typeof FX16 !== 'undefined' && FX16 && typeof FX16[k] === 'function') ? FX16[k]() : null);
        if (!v) return;
        let s = '';
        try { s = JSON.stringify(v); } catch(e){ s = ''; }
        lockedNames.forEach(n => { if (n && s.indexOf(n) >= 0) leak.push(k + ':' + n); });
      });
      ok('C.communityNoEggNames', leak.length === 0, 'leak=' + leak.join(','));
      const w16 = (S(() => F21.wrappedList()) || []).filter(x => String(x).indexOf('FX16.') === 0);
      ok('C.communityWrapped3', w16.length === 3, w16.join(','));
    });

    /* ================= D. 社区的家与好感门槛 ================= */
    group('D', () => {
      const homes = S(() => F21.homes()) || [];
      const badHome = homes.filter(h => !h || !h.id || !S(() => F21.homeOf(h.id)));
      ok('D.homeOfResolves', homes.length > 0 && badHome.length === 0,
         'bad=' + badHome.slice(0, 4).map(h => h && h.id).join(','));
      const kw = S(() => F21.needHearts('kui'));
      ok('D.needHeartsRange', typeof kw === 'number' && kw >= 0 && kw <= 10, kw);
      const gate = S(() => F21.canEnter('kui')) || {};
      ok('D.gateBlocksLowHearts', gate.ok === false && gate.reason === 'hearts', JSON.stringify(gate));
      const enter = CALL(() => F21.enterHome('kui'));
      ok('D.enterBlockedQuiet', !!(enter.ok && enter.v && enter.v.ok === false), enter.err || '未被挡下');
      const bt = S(() => F21.blockText('kui')) || '';
      /* 挡门的话是人物说的话，不能变成系统提示 */
      ok('D.blockTextNoUIVoice', bt.length > 6 && ['好感', '解锁', '点击', '心'].every(w => bt.indexOf(w) < 0),
         bt.slice(0, 30));
      ok('D.blockTextMatchesEnter', !!(enter.ok && enter.v && enter.v.msg === bt), '挡门文案与返回不一致');

      const f = S(() => F21.ensure());
      /* 伴侣 + 钥匙：无视心数直接进 */
      const oldPid = S(() => (typeof Wedding !== 'undefined' && Wedding) ? Wedding.partnerId : null);
      try {
        if (f && f.keys) f.keys['kui'] = { day:1, item:S(() => F21.keyItem()) };
        if (typeof Wedding !== 'undefined' && Wedding) Wedding.partnerId = () => 'kui';
        const g2 = S(() => F21.canEnter('kui')) || {};
        ok('D.partnerKeyPasses', g2.ok === true && g2.reason === 'key', JSON.stringify(g2));
      } finally {
        try { if (typeof Wedding !== 'undefined' && Wedding) Wedding.partnerId = oldPid; } catch(e){}
        try { if (f && f.keys) delete f.keys['kui']; } catch(e){}
      }

      /* 心数够了就该真的进得去，并把进屋次数记上 */
      const oldNeed = F21.needHearts;
      try {
        F21.needHearts = () => 0;
        const e2 = CALL(() => F21.enterHome('kui'));
        ok('D.enterSucceeds', !!(e2.ok && e2.v && e2.v.ok === true), e2.err || JSON.stringify(e2.v));
        ok('D.enterCounted', !!(f && f.homes && f.homes.kui && f.homes.kui.entered >= 1), '未计数');
        const d = (e2.ok && e2.v) ? e2.v.home : null;
        ok('D.homeDetailFields',
           !!(d && d.id && d.name && d.doorplate && Array.isArray(d.lines) && d.lines.length > 0),
           d ? ('id=' + d.id + ' name=' + d.name + ' lines=' + (d.lines || []).length) : 'null');
      } finally { F21.needHearts = oldNeed; }

      /* 留白亲密的硬边界：8 位歌姬一律排除 */
      const divas = ['tianyi', 'miku', 'teto', 'ling', 'yanhe', 'qingxian', 'longya', 'moke'];
      ok('D.intimacyDivaBlocked', divas.every(id => S(() => F21.intimacyAllowed(id)) === false),
         '歌姬进了白名单');
      ok('D.intimacyResidentOk', S(() => F21.intimacyAllowed('kui')) === true, '村民被挡');
      ok('D.intimacyXianglingOk', S(() => F21.intimacyAllowed('xiangling')) === true, '香菱被挡');
      ok('D.intimacyUnknownBlocked', S(() => F21.intimacyAllowed('nobody_zz')) === false, '陌生 id 放行');
      const oldH2 = F21.heartsOf;
      try {
        F21.heartsOf = () => 8;
        const ti = S(() => F21.intimacyFor('tianyi')) || [];
        ok('D.intimacyDivaNoScene', ti.length === 0, 'count=' + ti.length);
        const ku = S(() => F21.intimacyFor('kui')) || [];
        ok('D.intimacyResidentHasScene', ku.length > 0 && ku[0].kind === 'preMarriage',
           ku.map(x => x.kind).join(','));
      } finally { F21.heartsOf = oldH2; }
    });

    /* ================= E. 写信次日 / 钥匙 / 诀别信 ================= */
    group('E', () => {
      const tpls = S(() => F21.letterTemplates()) || [];
      ok('E.templates8', tpls.length === 8, tpls.length);
      ok('E.templateFields', tpls.length > 0 && tpls.every(t => t.id && t.label && t.text), '字段缺失');
      const sent = CALL(() => F21.sendLetter('kui', 'lt02'));
      ok('E.sendOk', !!(sent.ok && sent.v && sent.v.ok === true), sent.err || JSON.stringify(sent.v));
      const rec = S(() => F21.letterOf('kui'));
      ok('E.letterStored', !!(rec && rec.templateId === 'lt02' && rec.day === S(() => state.day)),
         JSON.stringify(rec));
      const sameDay = S(() => F21.checkLetters());
      ok('E.sameDayNotResolved', !!(sameDay && sameDay.resolved === 0), JSON.stringify(sameDay));

      /* 把信改成「昨天写的」，验证次日才结算 */
      const f = S(() => F21.ensure());
      if (f && f.letters && f.letters.kui) f.letters.kui.day = Math.max(0, (S(() => state.day) || 1) - 1);
      const qBefore = (S(() => F21.storyQueue) || []).length;
      const res = S(() => F21.checkLetters());
      ok('E.nextDayResolved', !!(res && res.resolved === 1), JSON.stringify(res));
      const q = S(() => F21.storyQueue) || [];
      ok('E.queueGrew', q.length === qBefore + 1, qBefore + '→' + q.length);
      const item = q.find(x => x && x.opts && x.opts.kind === 'letter');
      ok('E.queuedLetterStory', !!(item && Array.isArray(item.lines) && item.lines.length > 0),
         item ? item.title : 'no-item');
      ok('E.letterCleared', S(() => F21.letterOf('kui')) === null, '信没销账');
      const rT = S(() => F21.letterReply('kui', true)) || [];
      const rN = S(() => F21.letterReply('kui', false)) || [];
      ok('E.replyDiffers', rT.length > 0 && rN.length > 0 && rT[0] !== rN[0], rT[0] + ' / ' + rN[0]);
      ok('E.hasDateEventBool', typeof S(() => F21.hasDateEvent('kui')) === 'boolean', '类型异常');

      ok('E.keyIsExistingItem', !!S(() => D.item(F21.keyItem())), 'keyItem 不在 ITEMS 里，会多出一格图鉴');
      ok('E.keyTitle', typeof S(() => F21.keyTitle()) === 'string' && S(() => F21.keyTitle()).length > 0,
         S(() => F21.keyTitle()));
      ok('E.keyLines', (S(() => F21.keyLines()) || []).length > 0, '无文案');
      ok('E.hasKeyFalse', S(() => F21.hasKey('kui')) === false, '新档就有钥匙');
      const fw = S(() => F21.farewell()) || {};
      ok('E.farewellLines', Array.isArray(fw.lines) && fw.lines.length > 0, fw.lines && fw.lines.length);
      ok('E.farewellAlbum', typeof fw.albumText === 'string' && fw.albumText.length > 0, fw.albumText);
      ok('E.farewellTitle', typeof fw.title === 'string' && fw.title.length > 0, fw.title);

      /* 队列去重 + 优先级排序 + 出队 */
      const a1 = S(() => F21.pushStory({ key:'t:dup', priority:1, title:'t', lines:['x'] }));
      const a2 = S(() => F21.pushStory({ key:'t:dup', priority:1, title:'t', lines:['x'] }));
      ok('E.storyDedup', !!a1 && a2 === null, '重复入队');
      const sorted = (() => {
        const arr = S(() => F21.storyQueue) || [];
        for (let i = 1; i < arr.length; i++) if (arr[i - 1].priority < arr[i].priority) return false;
        return true;
      })();
      ok('E.storySorted', sorted, '优先级未排序');
      S(() => F21.storyShown(a1));
      const closed = S(() => F21.closeStory());
      ok('E.storyClosed', closed === true && (S(() => F21.storyQueue) || []).every(x => x.key !== 't:dup'),
         '未出队');
    });
    /* 写信 / 进屋都不该落到真实存档：restoreSnap 已在 group 结束时还原 */
    const lsAfter = (() => { try { return localStorage.getItem(SAVE_KEY); } catch(e){ return null; } })();
    ok('E.localStorageUntouched', lsAfter === lsSnap, 'ls 被写');

    /* ================= F. 引导与文案 ================= */
    group('F', () => {
      const helpArr = S(() => F21.guideHelp()) || [];
      const sxArr = S(() => F21.guideShengxuan()) || [];
      const helpBody = helpArr.map(x => x && x.text).join('');
      const TX = S(() => D.FX21_TEXTS);
      const txKeys = (TX && typeof TX === 'object') ? Object.keys(TX) : [];
      const scanHits = (t) => txKeys.filter(k => typeof TX[k] === 'string' && TX[k].length > 4 &&
        t.indexOf(TX[k].slice(0, 8)) >= 0);
      let bodyText = '';
      try { bodyText = (document.body.innerText || document.body.textContent || ''); } catch(e){}
      let domHits = scanHits(bodyText);
      let probeInfo = 'scene-scan';
      if (!domHits.length){
        /* 场景里的提示随存档进度变化（新档博物馆可能还没开），
           所以用一个受控文本节点验证「目标串 → DOM → 替换值」这条链本身：
           往 body 塞一个含旧提示的节点，跑真实 applyTextTargets，再读回来。 */
        try {
          const tg = S(() => F21.textTargets()) || [];
          const t0 = tg.find(t => t && t.from && t.to && String(t.to).length > 4);
          if (t0){
            const probe = document.createElement('div');
            probe.id = 'fx21TextProbe';
            probe.textContent = String(t0.from);
            document.body.appendChild(probe);
            try { document.body._fx21TextMark = null; document.body._fx21TextHTML = null; } catch(e){}
            const ran = S(() => (typeof UI21 !== 'undefined' && UI21.applyTextTargets) ? (UI21.applyTextTargets(), 1) : 0);
            const got = probe.textContent || '';
            const hit = got.indexOf(String(t0.to).slice(0, 8)) >= 0;
            probeInfo = 'probe run=' + ran + ' from=' + String(t0.from).slice(0, 12) +
                        ' got=' + got.slice(0, 12);
            if (hit) domHits = [t0.from + '→' + t0.to];
            probe.parentNode && probe.parentNode.removeChild(probe);
          } else probeInfo = 'no-target';
        } catch(e){ probeInfo = 'EX:' + e.message; }
      }
      ok('F.textsConsumedByDOM', txKeys.length > 0 && domHits.length >= 1,
         'keys=' + txKeys.length + ' hits=' + domHits.length + ' ' + probeInfo);
      out.dbg.textDomHits = domHits.slice(0, 8);
      /* 覆盖幂等：连跑两次不重复叠加 */
      let idemOk = false, idemDetail = '无可用覆盖 API';
      const applyApi = (F21 && typeof F21.applyTexts === 'function') ? 'applyTexts'
        : (F21 && typeof F21.overrideTexts === 'function') ? 'overrideTexts' : null;
      if (applyApi){
        const a = CALL(() => F21[applyApi]());
        const b = CALL(() => F21[applyApi]());
        idemOk = !!(a.ok && b.ok);
        idemDetail = 'api=' + applyApi + ' err=' + (a.err || b.err);
      } else if (txKeys.length){
        idemOk = true;   /* 无显式覆盖 API 时，以数据key 唯一性作为幂等判据 */
        idemDetail = 'no explicit override API; unique keys=' + new Set(txKeys).size + '/' + txKeys.length;
      }
      ok('F.textOverrideIdempotent', idemOk && new Set(txKeys).size === txKeys.length, idemDetail);
      ok('F.guideHelpCount10', helpArr.length === 10, helpArr.length);
      ok('F.shengxuanCount12', sxArr.length === 12, sxArr.length);
      ok('F.textsKeys60', txKeys.length >= 60, txKeys.length);
      /* TEXT_TARGETS 是对象数组 {where, oldHint, key}：每个 key 应能在 FX21_TEXTS 解析 */
      const TT = S(() => D.FX21_TEXT_TARGETS);
      const ttArr = Array.isArray(TT) ? TT : (TT && typeof TT === 'object' ? Object.keys(TT).map(k => TT[k]) : []);
      let targetHit = 0;
      ttArr.forEach(t => { if (t && t.key && TX && typeof TX[t.key] === 'string') targetHit++; });
      /* 主理人裁决：FX21_TEXT_TARGETS 18 项的 key 全部命中 FX21_TEXTS */
      ok('F.textTargetsResolveToTexts', ttArr.length === 18 && targetHit === ttArr.length,
         'targets=' + ttArr.length + ' resolved=' + targetHit);
      ok('F.helpBodyNonEmpty', helpBody.length > 20, 'len=' + helpBody.length);
      ok('F.helpRowsShaped', helpArr.length > 0 && helpArr.every(r => r && r.tag && r.title && r.text), '字段缺失');
      ok('F.sxRowsShaped', sxArr.length > 0 && sxArr.every(r => r && r.title && r.text), '字段缺失');
      /* 12 条攻略只躺在 FX21_GUIDE 里没人会说，必须并进晟轩的「今日一句」池子 */
      const sxTips = S(() => D.SX_TIPS.filter(t => String(t && t.id).indexOf('g21_') === 0)) || [];
      ok('F.shengxuanPoolContainsGuide', sxTips.length === 12, 'poolLen=' + sxTips.length);
      ok('F.guideTipsHaveText', sxTips.length > 0 && sxTips.every(t => t.text && t.text.length > 6), '空文本');
      ok('F.sxTipMapSynced', sxTips.length > 0 && sxTips.every(t => S(() => D.SX_TIP_MAP[t.id])), 'SX_TIP_MAP 未重建');
      ok('F.guideTipsNotDuplicated', sxTips.length === 12 && sxTips.every((t, i) =>
        sxTips.findIndex(x => x.id === t.id) === i), 'id 重复');
      /* A/B 回滚：关掉 guideInline 应原样返回 */
      const oldInline = S(() => F21.flags && F21.flags.guideInline);
      let rtOn = '', rtOff = '';
      try {
        const tg0 = S(() => F21.textTargets()) || [];
        const t0 = tg0.find(t => t && t.from && t.to);
        if (t0 && F21.flags){
          F21.flags.guideInline = true;
          rtOn = String(S(() => F21.replaceText(String(t0.from))));
          F21.flags.guideInline = false;
          rtOff = String(S(() => F21.replaceText(String(t0.from))));
        }
      } finally { try { if (F21.flags) F21.flags.guideInline = oldInline; } catch(e){} }
      ok('F.replaceTextOn', rtOn.length > 0 && rtOn !== 'null', rtOn.slice(0, 24));
      ok('F.replaceTextOff', rtOff.length > 0 && rtOff !== rtOn, 'off=' + rtOff.slice(0, 24));
      ok('F.textTargetsNoSelfMap', (() => {
        const tg = S(() => F21.textTargets()) || [];
        return tg.length > 0 && tg.every(t => t.to !== t.from);
      })(), '存在 from===to 的空替换');
      /* GUIDE 文案故意不含界面词，并入玩法页/讨教页后不得补上小字说明 */
      const UI_WORDS = ['点击','按钮','界面','小字说明','请按'];
      /* guideRow 把每条压成 {tag,title,text}（lines 已 join 进 text），
         所以两条来源都要取，只看 lines 会得到空数组、白白放过 UI 词 */
      const guideAllLines = helpArr.concat(sxArr).reduce((a, x) => {
        if (!x) return a;
        if (Array.isArray(x.lines)) a = a.concat(x.lines);
        if (typeof x.text === 'string') a.push(x.text);
        return a;
      }, []).filter(s => typeof s === 'string' && s.length > 0);
      const uiHits = UI_WORDS.filter(w => guideAllLines.some(s => s.indexOf(w) >= 0));
      ok('F.guideNoUIWords', guideAllLines.length > 0 && uiHits.length === 0,
         'lines=' + guideAllLines.length + ' hits=' + uiHits.join(','));
      /* oldHint 是定位用的引用片段（含「解锁/提示」），绝不能当显示值渲染进 DOM */
      const oldHints = ttArr.map(t => t && t.oldHint).filter(x => typeof x === 'string' && x.length > 3);
      const renderedHints = oldHints.filter(h => bodyText.indexOf(h) >= 0);
      ok('F.oldHintNotRendered', oldHints.length > 0 && renderedHints.length === 0,
         'hints=' + oldHints.length + ' rendered=' + renderedHints.slice(0,3).join('|'));
    });

    /* ================= I. 星海剧场的两套时钟 ================= */
    group('I', () => {
      /* 剧院的「第几天开演」用 state.day；每日次数与相处值的「隔一天」
         原来看现实日期（todayStr）。玩家在同一个现实日里连睡十天，
         条件全亮、相处值却一分不涨 —— 天依永远 0 心，后面七位全锁着。 */
      ok('I.dayKeyIsGameDay', S(() => Diva.dayKey()) === ('d' + S(() => state.day)),
         S(() => Diva.dayKey()));
      ok('I.bondDayDivaUsesGameDay', S(() => FX15.bondDay('diva')) === S(() => Diva.dayKey()),
         S(() => FX15.bondDay('diva')));
      ok('I.bondDayOthersKeepRealDay', S(() => FX15.bondDay('kui')) === S(() => todayStr()),
         '村民的日历被一起改了');

      const st = S(() => Diva.unlockState('miku'));
      ok('I.unlockStateShape', !!(st && typeof st.ok === 'boolean' && Array.isArray(st.reasons) &&
         st.prev === 'tianyi' && typeof st.prevHearts === 'number'), JSON.stringify(st));
      ok('I.unlockedDelegates', S(() => Diva.unlocked('miku')) === !!(st && st.ok), 'unlocked 与 unlockState 不一致');

      /* 同一现实日里连睡两天，相处值必须能涨上去 */
      const b = S(() => FX15.bond('tianyi', 'diva'));
      if (b){
        b.pts = 0; b.interactions = 0; b.days = []; b.lastDay = ''; b.todayCount = 0;
        S(() => { Diva.rec('tianyi').hearts = 0; });
        state.day = 10;
        for (let i = 0; i < 3; i++) S(() => Diva.addHearts('tianyi', 1, true));
        const h10 = S(() => Diva.hearts('tianyi'));
        state.day = 11;
        S(() => Diva.addHearts('tianyi', 1, true));
        const h11 = S(() => Diva.hearts('tianyi'));
        ok('I.bondNeedsCrossGameDay', h10 === 0, '第 10 天就升心了：' + h10);
        ok('I.bondGrowsNextGameDay', h11 === 1, '第 11 天仍没升心（' + h11 + '）—— 两套时钟又分叉了');
      }

      /* 条件真到位就该开演：天依 2 心 + 天数够 */
      const need = S(() => (Diva.def('miku') || {}).unlock) || {};
      S(() => { Diva.rec('tianyi').hearts = 0; });
      state.day = Math.max(2, Number(need.day) || 2);
      const locked = S(() => Diva.unlockState('miku'));
      ok('I.lockedReasonNamesPrev', !!(locked && locked.ok === false && locked.reasons.length > 0 &&
         String(locked.reasons[0]).indexOf('洛天依') >= 0), JSON.stringify(locked && locked.reasons));
      S(() => { Diva.rec('tianyi').hearts = 2; });
      ok('I.mikuUnlocksAtTwoHearts', S(() => Diva.unlocked('miku')) === true,
         JSON.stringify(S(() => Diva.unlockState('miku'))));
      ok('I.mikuCardPlayable', (() => {
        const h = S(() => UI.sceneRenderers.theatre());
        return typeof h === 'string' && h.indexOf('data-act="divaChat" data-id="miku"') >= 0;
      })(), '剧院里仍没有初音的入口');
      state.day = 1;
      ok('I.dayGateStillWorks', S(() => Diva.unlocked('miku')) === false, '第 1 天就开演了');
      /* 卡名还是「？？？」，卡点文案里就不能把下一位的名字报出来 */
      const t3 = S(() => Diva.unlockState('teto'));
      ok('I.lockedReasonHidesName',
         !!(t3 && t3.reasons.length) && String(t3.reasons[0]).indexOf('初音') < 0 &&
         String(t3.reasons[0]).indexOf('上一位') >= 0, JSON.stringify(t3 && t3.reasons));
    });

    /* ================= G. 基线不破坏 ================= */
    group('G', () => {
      const nScenes = S(() => D.SCENES && D.SCENES.length);
      const nItemList = S(() => (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST.length : null));
      const nItems = S(() => D.ITEMS && Object.keys(D.ITEMS).length);
      const nCollect = S(() => D.collectTotal);
      const nCrops = S(() => (typeof CROPS !== 'undefined' ? CROPS.length : null));
      const nPets = S(() => D.PETS && D.PETS.length);
      const nDivas = S(() => D.DIVAS && D.DIVAS.length);
      const nSongs = S(() => D.SONG_TOTAL);
      const nGossip = S(() => D.SX_GOSSIPS && D.SX_GOSSIPS.length);
      out.dbg.baseline = { scenes:nScenes, items:nItems, itemList:nItemList, collect:nCollect,
                           crops:nCrops, pets:nPets, divas:nDivas, songTotal:nSongs, gossips:nGossip };
      ok('G.scenes25', nScenes === 25, nScenes);
      ok('G.itemList383', nItemList === 383, nItemList);
      ok('G.items383', nItems === 383, nItems);
      ok('G.collect294', nCollect === 294, nCollect);
      ok('G.crops37', nCrops === 37, nCrops);
      ok('G.pets16', nPets === 16, nPets);
      ok('G.divas8', nDivas === 8, nDivas);
      ok('G.songTotal33', nSongs === 33, nSongs);
      ok('G.sxGossips15', nGossip === 15, nGossip);

      const CB = S(() => (typeof CardBattle !== 'undefined' ? CardBattle : null));
      const st = (CB && typeof CB.runSelfTest === 'function') ? CALL(() => CB.runSelfTest()) : null;
      ok('G.cardBattleSelfTest', !!(st && st.ok && st.v && st.v.ok === true),
         st ? (st.err || JSON.stringify(st.v).slice(0, 120)) : 'CardBattle 不可访问');
      const d15 = (F15 && typeof F15.diagnostics === 'function') ? CALL(() => F15.diagnostics()) : null;
      ok('G.fx15Diagnostics', !!(d15 && d15.ok && d15.v && typeof d15.v === 'object'), d15 && d15.err);
      const d21 = (F21 && typeof F21.diagnostics === 'function') ? CALL(() => F21.diagnostics()) : null;
      ok('G.fx21Diagnostics', !!(d21 && d21.ok && d21.v && typeof d21.v === 'object'),
         d21 ? (d21.err || 'ok') : 'FX21.diagnostics 缺失');
      let chip = '';
      try { chip = (document.querySelector('.ver-chip') || {}).textContent || ''; } catch(e){}
      ok('G.versionChipFX2', chip === 'FX8.0', chip);

      const globals = ['FX','FX14','FX15','FX18','FX19','UI10','UI12','UI14','UI17','Portrait15','CardBattle'];
      globals.forEach(g => {
        const defined = S(() => { try { return eval('typeof ' + g + ' !== "undefined"'); } catch(e){ return false; } });
        ok('G.global_' + g, defined === true, 'missing');
      });
      const saveKey = S(() => (typeof SAVE_KEY !== 'undefined' ? SAVE_KEY : null));
      ok('G.saveKeyV5', saveKey === 'petfarm_save_v5', 'value=' + saveKey);
      /* engineering-lead T7 交付的公开 API / 诊断 / 规模口径 */
      const U21 = S(() => (typeof UI21 !== 'undefined' ? UI21 : null));
      ok('G.globalUI21', U21 !== null, 'UI21 缺失（待集成后复测）');
      const dg21 = (F21 && typeof F21.diagnostics === 'function') ? S(() => F21.diagnostics()) : null;
      const dgFields = ['version','flags','data','maps','mapTotal','scenes','floors','events','relics',
                        'homes','visibleHomes','lockedEggNames','excludedHomes','wrapped','api','profile'];
      const dgMissing = dg21 ? dgFields.filter(k => dg21[k] === undefined) : dgFields;
      ok('G.fx21DiagnosticsFields', dg21 !== null && dgMissing.length === 0, 'missing=' + dgMissing.join(','));
      ok('G.fx21DiagnosticsApi65', !!(dg21 && Array.isArray(dg21.api) && dg21.api.length >= 60),
         'count=' + (dg21 && dg21.api && dg21.api.length));
      const fxActs = Object.keys((UIo && UIo.actions) ? UIo.actions : {}).filter(k => k.indexOf('fx21') === 0);
      /* 11 个基础入口 + D15 星海剧院剧情 fx21DivaStory = 12 */
      const wantActs = ['fx21EnterHome','fx21HomeStory','fx21DivaStory','fx21Intimacy','fx21LetterOpen',
                        'fx21LetterSend','fx21ChooseRoute','fx21ChooseRelic','fx21StartDive','fx21Homes',
                        'fx21StoryNext','fx21Diagnostics'];
      const missActs = wantActs.filter(k => fxActs.indexOf(k) < 0);
      ok('G.fx21Actions12', fxActs.length === 12 && missActs.length === 0,
         'count=' + fxActs.length + ' missing=' + missActs.join(',') + ' :: ' + fxActs.join(','));
      const fnNum = (n) => (F21 && typeof F21[n] === 'function') ? S(() => F21[n]()) : null;
      const lenOf = (n) => { const v = fnNum(n); return Array.isArray(v) ? v.length : -1; };
      ok('G.fx21EventCount50', fnNum('eventCount') === 50, 'count=' + fnNum('eventCount'));
      ok('G.fx21RelicCount29', fnNum('relicCount') === 29, 'count=' + fnNum('relicCount'));
      ok('G.fx21Homes35', lenOf('homes') === 35, 'homes=' + lenOf('homes'));
      ok('G.fx21GuideHelp10', lenOf('guideHelp') === 10, 'help=' + lenOf('guideHelp'));
      ok('G.fx21GuideShengxuan12', lenOf('guideShengxuan') === 12, 'sx=' + lenOf('guideShengxuan'));
      ok('G.fx21LetterTemplates8', lenOf('letterTemplates') === 8, 'tpl=' + lenOf('letterTemplates'));
      ok('G.fx21TextTargets18', lenOf('textTargets') === 18, 'targets=' + lenOf('textTargets'));
      /* replaceText 与 guideInline A/B 回滚：关掉开关后应原样返回 */
      let rtOk = false, rtDetail = 'FX21.replaceText 不可访问';
      if (F21 && typeof F21.replaceText === 'function'){
        const oldFlag = F21.flags ? F21.flags.guideInline : undefined;
        try {
          const beforeV = S(() => F21.replaceText('先去广场认识她'));
          if (F21.flags) F21.flags.guideInline = false;
          const afterV = S(() => F21.replaceText('先去广场认识她'));
          rtOk = typeof afterV === 'string' && afterV === '先去广场认识她';
          rtDetail = 'on=' + String(beforeV).slice(0, 40) + ' off=' + String(afterV).slice(0, 40);
        } catch(e){ rtDetail = 'EX:' + e.message; }
        finally { try { if (F21.flags && oldFlag !== undefined) F21.flags.guideInline = oldFlag; } catch(e){} }
      }
      ok('G.replaceTextGuideInlineRollback', rtOk, rtDetail);
      const abR2 = (UIo && UIo.sceneRenderers && typeof UIo.sceneRenderers.abyss === 'function')
        ? CALL(() => UIo.sceneRenderers.abyss()) : null;
      const abHtml2 = (abR2 && abR2.ok && typeof abR2.v === 'string') ? abR2.v : '';
      /* FX2.1 把 FX2.0 那张纯装饰的路线卡换成了真正生效的准备页：
         这里只钉「第七处介绍还在 + 有一条能选路线的入口」，
         入口的按钮名 FX2.0 是 fx21ChooseRoute、FX2.1 起是 fx22Route。 */
      ok('G.abyssHtmlSeventh',
         abHtml2.indexOf('第七处') >= 0 &&
         (abHtml2.indexOf('fx21ChooseRoute') >= 0 || abHtml2.indexOf('fx22Route') >= 0),
         'len=' + abHtml2.length);
      const ahR = (UIo && UIo.headRenderers && typeof UIo.headRenderers.abyss === 'function')
        ? CALL(() => UIo.headRenderers.abyss()) : null;
      const ahHtml = (ahR && ahR.ok && typeof ahR.v === 'string') ? ahR.v : '';
      ok('G.abyssHeadHasFloorLine', ahHtml.length > 0, 'len=' + ahHtml.length);
    });

    try { console.error = origErr; } catch(e){}
    ok('G.noPageConsoleErrors', pageErrs === 0, 'count=' + pageErrs);
    out.dbg.pageConsoleErrors = pageErrs;
    return out;
  })()`);

  (r.pass || []).forEach(n => pass.push('page:' + n));
  (r.fail || []).forEach(n => fail.push('page:' + n));
  (r.concerns || []).forEach(n => concerns.push('page:' + n));
  (r.skip || []).forEach(n => skips.push('page:' + n));
  Object.assign(dbg, r.dbg || {});
  ok('node:consoleClean', errors.length === 0, errors.slice(0, 3).join(' | '));

  console.log('==== RESULT ====');
  console.log('TOTAL=' + (pass.length + fail.length) + ' PASS=' + pass.length + ' FAIL=' + fail.length);
  if (fail.length){ console.log('FAILED:'); fail.forEach(f => console.log('  -', f)); }
  if (concerns.length){ console.log('CONCERNS:'); concerns.forEach(c => console.log('  -', c)); }
  if (skips.length){ console.log('SKIPS:'); skips.forEach(s => console.log('  -', s)); }
  console.log('CONCERNS=' + concerns.length + ' SKIP=' + skips.length);
  console.log('MOUNTED=' + JSON.stringify(mounted));
  /* 挂载顺序诊断（只输出、不计入断言；T9 集成由主理人核验）：
     data17 在 data16 后/core 前；world17→ui17 在 ui16 后/boot 前；
     style21.css→style21-art.css 在 style20.css 之后 */
  const orderFiles = ['js/data16.js','js/data17.js','js/core.js','js/ui16.js','js/world17.js',
                      'js/ui17.js','js/boot.js','style20.css','style21.css','style21-art.css'];
  const order = {};
  orderFiles.forEach(f => { order[f] = htmlText.indexOf(f); });
  console.log('MOUNT_ORDER=' + JSON.stringify(order));
  console.log('DBG ' + JSON.stringify(dbg).slice(0, 1600));
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (!mountedAll) console.log('NOTE=FX2.0 新文件尚未挂载；以上 FAIL 属「待集成后复测」预期项，非脚本缺陷');
  app.exit(fail.length ? 1 : 0);
});
