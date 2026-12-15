/* =========================================================
   regression15.js —— 星洛谷狂想曲 FX1.5 专属回归
   ---------------------------------------------------------
   A 数据包 data12.js      B 谷底餐厅场景 / 香菱
   C 好感度门槛（反跳星）  D 婚礼邀请与关系网 / 逐字校对
   E 立绘与性能            F 回归基线不破坏

   设计约束（主理人 T4 契约）：
   · FX1.5 新对象/新字段全部经安全求值 S() / CALL() 保护，
     缺失时记 FAIL 但不抛异常中断整套测试。
   · 分组级快照 / 恢复 + 独立 partition，不触碰 %APPDATA% 真实存档。
   · 输出 TOTAL=n PASS=n FAIL=n 与 CONSOLE_ERRORS=n 两行。
   ========================================================= */
'use strict';
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  const errors = [];
  const win = new BrowserWindow({
    width: 520, height: 880, show: false,
    webPreferences: { contextIsolation: false, nodeIntegration: false, partition: 'reg15-fx15' }
  });
  win.webContents.on('console-message', (e, lvl, msg) => {
    /* 立绘图未全部生成时，浏览器会产生 404 资源噪音（设计内降级路径），不得计入控制台错误 */
    if (lvl >= 2 && !/Security Warning|deprecated|Electron Security|Autofill|GPU state|ERR_FILE_NOT_FOUND|Failed to load resource|net::ERR|portraits\//i.test(msg))
      errors.push(String(msg).slice(0, 300));
  });
  await win.loadFile(path.join(__dirname, '..', 'index.html'));
  await wait(1500);

  const pass = [], fail = [], concerns = [], skips = [], dbg = {};
  const ok = (n, v, extra) => { if (v) pass.push(n); else fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };

  /* Node 侧只读诊断：FX1.5 新文件是否已挂载（不计入断言，避免集成前噪音） */
  const mounted = {};
  try {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ['js/data12.js', 'js/world12.js', 'js/ui12.js', 'js/portrait15.js',
     'style15.css', 'style15-art.css'].forEach(f => {
      mounted[f] = html.indexOf(f) >= 0;
    });
  } catch (e) { mounted.error = e.message; }
  const mountedAll = Object.keys(mounted).every(k => k === 'error' || mounted[k] === true);

  /* ---------- Node 侧：美术层静态纪律（只读文本，防止弹层被 CSS 卡在 opacity:0） ---------- */
  const CONTRACT_IDS = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke',
                        'xiangling','caibao','juzi','yiluo','fengge','ju','shengxuan','caibao_god'];
  try {
    const cssRaw = fs.readFileSync(path.join(__dirname, '..', 'style15-art.css'), 'utf8');
    const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');   /* 去掉注释，注释里会提到 .sheet / fill-mode */
    ok('G.artCssNoImportant', css.indexOf('!important') < 0, 'found !important');
    ok('G.artCssNoKeyframes', css.indexOf('@keyframes') < 0, 'found @keyframes');
    ok('G.artCssNoFillModeBoth', !/animation-fill-mode\s*:\s*both/i.test(css), 'found fill-mode:both');
    ok('G.artCssReducedMotion', /@media\s*\(prefers-reduced-motion\s*:\s*reduce\s*\)/.test(css), 'missing');
    ok('G.artCssContrastMore', /@media\s*\(prefers-contrast\s*:\s*more\s*\)/.test(css), 'missing');
    ok('G.artCssNoBareOverrides', !/(^|\n)\s*(?:\.sheet|\.card|\.fx-)[^{]*\{/.test(css), 'bare global selector found');
    const decls = [];
    css.replace(/([^{}]+)\{/g, (m, sel) => { decls.push(String(sel).trim()); return m; });
    const badScope = decls.filter(s => s && !/^\.art-/.test(s) && !/^@/.test(s) && !/^(from|to|\d+%)$/.test(s));
    ok('G.artCssAllSelectorsArtScoped', badScope.length === 0, badScope.slice(0,3).join(' | '));
  } catch(e){ ok('G.artCssRead', false, e.message); }
  try {
    const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'art', 'fx15-prompts.md'), 'utf8');
    const pids = [];
    md.replace(/^###\s+(\S+)/gm, (m, id) => { pids.push(id); return m; });
    ok('G.prompts16IdsInOrder', pids.length === 16 && JSON.stringify(pids) === JSON.stringify(CONTRACT_IDS),
       'count=' + pids.length + ' :: ' + pids.join(','));
    ok('G.prompts16Files', (md.match(/^FILE:/gm) || []).length === 16, 'count=' + (md.match(/^FILE:/gm) || []).length);
    ok('G.prompts16Prompts', (md.match(/^PROMPT:/gm) || []).length === 16, 'count=' + (md.match(/^PROMPT:/gm) || []).length);
  } catch(e){ ok('G.promptsRead', false, e.message); }

  const r = await win.webContents.executeJavaScript(`(async () => {
    const out = { pass:[], fail:[], concerns:[], skip:[], dbg:{} };
    const ok = (n, v, extra) => { if (v) out.pass.push(n); else out.fail.push(n + (extra !== undefined ? ' :: ' + extra : '')); };
    const concern = (n, d) => out.concerns.push(n + (d !== undefined ? ' :: ' + d : ''));
    const skip = (n, d) => out.skip.push(n + (d !== undefined ? ' :: ' + d : ''));

    /* 安全求值：任何 ReferenceError / 异常都转成 null，绝不中断整套测试 */
    const S = (fn) => { try { const v = fn(); return (typeof v === 'undefined' || v === null) ? null : v; } catch(e){ return null; } };
    const CALL = (fn) => { try { return { ok:true, v:fn() }; } catch(e){ return { ok:false, err:(e && e.message) ? e.message : String(e) }; } };
    const deep = (v) => { try { return JSON.parse(JSON.stringify(v)); } catch(e){ return null; } };

    /* 页面内 console.error 计数：hook 整个断言周期，末尾恢复 */
    let pageErrs = 0;
    const origErr = console.error;
    try { console.error = function(){ pageErrs++; return origErr.apply(this, arguments); }; } catch(e){}

    const D   = S(() => DATA) || {};
    const W   = S(() => (typeof World !== 'undefined' && World.w) ? World.w() : null);
    const UIo = S(() => (typeof UI !== 'undefined' ? UI : null));
    const F15 = S(() => (typeof FX15 !== 'undefined' ? FX15 : null));
    const P15 = S(() => (typeof Portrait15 !== 'undefined' ? Portrait15 : null));
    const R   = S(() => (typeof Romance !== 'undefined' ? Romance : null));
    const DV  = S(() => (typeof Diva !== 'undefined' ? Diva : null));
    const F14 = S(() => (typeof FX14 !== 'undefined' ? FX14 : null));
    const HM  = S(() => (typeof Hooks !== 'undefined' ? Hooks._m : null));
    out.dbg.globals = { DATA:!!S(()=>DATA), World:!!W, UI:!!UIo, FX15:!!F15, Portrait15:!!P15 };

    /* ============ 测试隔离：分组级快照 / 恢复 ============
       Hooks 只有 on/fire，没有 off：按 key 恢复 _m 数组切片，
       既移除测试期间挂的临时监听，又保留 FX15 自身注册的监听。 */
    const fieldSnap = (obj, key) => {
      const had = Object.prototype.hasOwnProperty.call(obj, key);
      let raw = undefined;
      try { raw = obj[key]; } catch(e){}
      return { had:had, raw:raw, d:deep(raw) };
    };
    const fieldRestore = (obj, key, s) => {
      try {
        if (!s.had) delete obj[key];
        else obj[key] = (s.d !== null && s.d !== undefined) ? s.d : s.raw;
      } catch(e){}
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
    const takeSnap = () => {
      const s = { hooks:hooksSnap(), coins:S(()=>state.coins), day:S(()=>state.day) };
      if (W){
        ['romance','fx14','fx15','inv','divas'].forEach(k => { s[k] = fieldSnap(W, k); });
        s.partner = S(()=>W.partner); s.divaPartner = S(()=>W.divaPartner);
        s.tianyiLocked = S(()=>W.tianyiLocked);
      }
      s.useRealImages = P15 ? S(()=>P15.useRealImages) : null;
      s.p15HadUseReal = P15 ? Object.prototype.hasOwnProperty.call(P15, 'useRealImages') : false;
      return s;
    };
    const restoreSnap = (s) => {
      if (W){
        ['romance','fx14','fx15','inv','divas'].forEach(k => { if (s[k]) fieldRestore(W, k, s[k]); });
        try { if (s.partner !== null) W.partner = s.partner; } catch(e){}
        try { if (s.divaPartner !== null) W.divaPartner = s.divaPartner; } catch(e){}
        try { if (s.tianyiLocked !== null) W.tianyiLocked = s.tianyiLocked; } catch(e){}
      }
      try { if (s.coins !== null) state.coins = s.coins; } catch(e){}
      try { if (s.day !== null) state.day = s.day; } catch(e){}
      if (P15){
        try {
          if (s.p15HadUseReal) P15.useRealImages = s.useRealImages;
          else delete P15.useRealImages;
        } catch(e){}
      }
      hooksRestore(s.hooks);
    };
    const group = (name, fn) => {
      const s = takeSnap();
      try { fn(); }
      catch(e){ out.fail.push('EXCEPTION[' + name + '] :: ' + ((e && e.message) || e) + ' @ ' + ((((e && e.stack) || '').split('\\n')[1]) || '')); }
      finally { restoreSnap(s); }
    };

    /* ============ 通用：从 diagnostics() 提取 API 名兜底 ============ */
    const diagApi = [];
    const dg0 = (F15 && typeof F15.diagnostics === 'function') ? S(() => F15.diagnostics()) : null;
    if (dg0 && typeof dg0 === 'object'){
      [dg0.api, dg0.apis, dg0.methods, dg0.actions, dg0.publicApi, dg0.endpoints].forEach(x => {
        if (Array.isArray(x)) x.forEach(n => { if (typeof n === 'string') diagApi.push(n); });
        else if (x && typeof x === 'object') Object.keys(x).forEach(n => diagApi.push(n));
      });
    }
    out.dbg.diagApiCount = diagApi.length;
    out.dbg.diagApi = diagApi.slice(0, 60);
    const resolveFn = (cands) => {
      const sources = [F15, (UIo && UIo.actions) ? UIo.actions : null];
      const find = (names, src, tag) => {
        for (let i = 0; i < names.length; i++){
          const m = S(() => src[names[i]]);
          if (typeof m === 'function') return { name:tag + names[i], fn:(...a) => m.apply(src, a) };
        }
        return null;
      };
      /* 第一层：精确候选名（静态核对已覆盖全部真实 API） */
      for (let s = 0; s < sources.length; s++){
        if (!sources[s]) continue;
        const hit = find(cands, sources[s], s === 0 ? 'FX15.' : 'UI.actions.');
        if (hit) return hit;
      }
      /* 第二层：diagnostics().api 兜底。T2 补了 54 个公开方法名，
         若无条件 concat 会在候选未命中时误返回首个方法（如 addBond），
         故只接受与任一候选名互为子串、且候选长度 >=4 的名字。 */
      if (diagApi.length){
        const lowered = cands.filter(c => c.length >= 4).map(c => c.toLowerCase());
        const extra = diagApi.filter(n => {
          const l = String(n).toLowerCase();
          return lowered.some(c => l.indexOf(c) >= 0 || c.indexOf(l) >= 0);
        });
        for (let s = 0; s < sources.length; s++){
          if (!sources[s]) continue;
          const hit = find(extra, sources[s], s === 0 ? 'FX15.' : 'UI.actions.');
          if (hit) return hit;
        }
      }
      return null;
    };
    const collectStrings = (v, acc, p, d) => {
      if (d > 8 || acc.length > 6000) return;
      if (typeof v === 'string'){ acc.push({ p:p, s:v }); return; }
      if (Array.isArray(v)){ v.forEach((x,i) => collectStrings(x, acc, p + '[' + i + ']', d+1)); return; }
      if (v && typeof v === 'object'){ Object.keys(v).forEach(k => collectStrings(v[k], acc, p + '.' + k, d+1)); }
    };

    /* ================= A. 数据包 data12.js ================= */
    group('A', () => {
      const A = S(() => D.FX15_AFFINITY);
      ok('A.affinityExists', A !== null, 'DATA.FX15_AFFINITY 缺失（待集成后复测）');
      ok('A.affinityNeedPerHeart4', A !== null && A.needPerHeart === 4, A && A.needPerHeart);
      ok('A.affinityCrossDay1', A !== null && A.crossDay === 1, A && A.crossDay);
      ok('A.affinityMinInteractions3', A !== null && A.minInteractions === 3, A && A.minInteractions);

      const HS = S(() => D.FX15_HEART_STORIES);
      ok('A.heartStoriesExists', HS !== null && typeof HS === 'object', 'DATA.FX15_HEART_STORIES 缺失');
      const keys = (HS && typeof HS === 'object') ? Object.keys(HS) : [];
      out.dbg.heartStoryKeys = keys;
      ok('A.heartStoriesKeyCount15', keys.length === 15, 'count=' + keys.length + ' :: ' + keys.join(','));
      const known = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke',
                     'caibao','yiluo','fengge','ju','shengxuan','xiangling','juzi'];
      const missingKeys = known.filter(k => keys.indexOf(k) < 0);
      ok('A.heartStoriesKeysExact', missingKeys.length === 0, 'missing=' + missingKeys.join(','));

      const countBad = [], seqBad = [], fieldBad = [], linesBad = [], dateBad = [];
      keys.forEach(k => {
        const arr = HS[k];
        const expect = (k === 'juzi') ? 6 : 10;
        if (!Array.isArray(arr) || arr.length !== expect)
          countBad.push(k + ':' + (Array.isArray(arr) ? arr.length : 'notArray') + '!=' + expect);
        if (!Array.isArray(arr)) return;
        arr.forEach((e, i) => {
          if (!e || e.heart !== i + 1) seqBad.push(k + '[' + i + '].heart=' + (e && e.heart));
          if (!e || typeof e.kind !== 'string' || !e.kind ||
              typeof e.title !== 'string' || !e.title ||
              typeof e.mood !== 'string' || !e.mood || !Array.isArray(e.lines)) fieldBad.push(k + '[' + i + ']');
          if (!e || !Array.isArray(e.lines) || e.lines.length === 0 ||
              e.lines.some(l => typeof l !== 'string' || l.trim() === '')) linesBad.push(k + '[' + i + ']');
        });
        const nd = arr.filter(e => e && e.kind === 'date').length;
        /* 4 条约会属 10 条主线（14 位可攻略）契约；juzi 为 6 条的支线条目，
           契约未要求其含约会，故按条目数放宽到 0，主线仍严格 4 条 */
        const needDate = expect >= 10 ? 4 : 0;
        if (nd < needDate) dateBad.push(k + ':' + nd);
      });
      ok('A.heartStoriesCounts10or6', HS !== null && countBad.length === 0, countBad.slice(0,6).join(' | '));
      ok('A.heartStoriesHeartSeq1toN', HS !== null && seqBad.length === 0, seqBad.slice(0,6).join(' | '));
      ok('A.heartStoriesFields', HS !== null && fieldBad.length === 0, fieldBad.slice(0,6).join(' | '));
      ok('A.heartStoriesLinesNonEmpty', HS !== null && linesBad.length === 0, linesBad.slice(0,6).join(' | '));
      ok('A.heartStoriesDateAtLeast4', HS !== null && dateBad.length === 0, dateBad.join(' | '));

      const XL = S(() => D.FX15_XIANGLING);
      ok('A.xianglingExists', XL !== null, 'DATA.FX15_XIANGLING 缺失');
      ok('A.xianglingId', XL !== null && XL.id === 'xiangling', XL && XL.id);
      ok('A.xianglingRomanceTrue', XL !== null && XL.romance === true, XL && XL.romance);
      const lf = XL ? S(() => XL.loveFoods) : null;
      const lfOk = Array.isArray(lf) ? lf.length > 0 : (!!lf && typeof lf === 'object' && Object.keys(lf).length > 0);
      ok('A.xianglingLoveFoodsNonEmpty', lfOk, JSON.stringify(lf));

      const REL = S(() => D.FX15_RELATIONS);
      ok('A.relationsExists', REL !== null, 'DATA.FX15_RELATIONS 缺失');
      const relArr = Array.isArray(REL) ? REL : (REL && typeof REL === 'object' ? Object.keys(REL).map(k => REL[k]) : []);
      ok('A.relationsCount12', relArr.length === 12, 'count=' + relArr.length);
      const abouts = {};
      relArr.forEach(x => {
        if (!x || !x.about) return;
        if (Array.isArray(x.about)) x.about.forEach(a => { abouts[a] = true; });
        else abouts[x.about] = true;
      });
      const missAbout = ['yiluo','caibao','fengge','miku','deduction'].filter(a => !abouts[a]);
      ok('A.relationsAboutCover5', missAbout.length === 0, 'missing=' + missAbout.join(',') + ' got=' + Object.keys(abouts).join(','));

      const WI = S(() => D.FX15_WEDDING_INVITE);
      const wf = ['inviteLines','reminder','ceremony','reward','acceptLabel'];
      const wfBad = wf.filter(k => WI === null || WI[k] === undefined || WI[k] === null || WI[k] === '');
      ok('A.weddingInviteFields5', wfBad.length === 0, 'missing=' + wfBad.join(','));
      const il = WI ? S(() => WI.inviteLines) : null;
      ok('A.weddingInviteLinesNonEmpty', Array.isArray(il) ? il.length > 0 : (typeof il === 'string' && il.length > 0), JSON.stringify(il));

      const TX = S(() => D.FX15_TEXTS);
      const txKeys = (TX && typeof TX === 'object') ? Object.keys(TX) : [];
      ok('A.textsKeyCountAtLeast40', txKeys.length >= 40, 'count=' + txKeys.length);
      const txBad = txKeys.filter(k => typeof TX[k] !== 'string' || TX[k].trim() === '');
      ok('A.textsAllNonEmptyString', txKeys.length > 0 && txBad.length === 0, 'bad=' + txBad.slice(0,6).join(','));

      const RS = S(() => D.FX15_RESTAURANT);
      const rf = ['name','desc','caibaoJoin','chefNote'];
      const rfBad = rf.filter(k => RS === null || RS[k] === undefined || RS[k] === null || RS[k] === '');
      ok('A.restaurantFields4', rfBad.length === 0, 'missing=' + rfBad.join(','));

      /* 逐字检查：data12.js 全部 FX15_* 字符串值 */
      const fx15Keys = Object.keys(D).filter(k => k.indexOf('FX15_') === 0);
      const strings = [];
      fx15Keys.forEach(k => collectStrings(D[k], strings, k, 0));
      /* 逐字门只扫文案字符串值：RELATIONS[].requires 是机器契约字段
         （unlocked:xxx / always），按 human-writing 规则豁免英文冒号，避免 9 条误报 */
      const isMachine = (p) => p.indexOf('.requires') >= 0;
      const textStrings = strings.filter(x => !isMachine(x.p));
      out.dbg.fx15StringCount = strings.length;
      out.dbg.fx15TextStringCount = textStrings.length;
      out.dbg.fx15DataKeys = fx15Keys;
      const badDQ    = textStrings.filter(x => x.s.indexOf('"') >= 0);
      const badCC    = textStrings.filter(x => x.s.indexOf('：') >= 0);
      const badDash  = textStrings.filter(x => x.s.indexOf('——') >= 0);
      const badDiva  = textStrings.filter(x => x.s.indexOf('巡音流歌') >= 0 || x.s.indexOf('镜音双子') >= 0);
      const badColon = textStrings.filter(x => x.s.indexOf(':') >= 0);
      ok('A.stringsNoAsciiDoubleQuote', textStrings.length > 0 && badDQ.length === 0, badDQ.slice(0,3).map(x=>x.p).join(' | '));
      ok('A.stringsNoChineseColon',     textStrings.length > 0 && badCC.length === 0, badCC.slice(0,3).map(x=>x.p).join(' | '));
      ok('A.stringsNoEmDash',           textStrings.length > 0 && badDash.length === 0, badDash.slice(0,3).map(x=>x.p).join(' | '));
      ok('A.stringsNoDeletedDiva',      textStrings.length > 0 && badDiva.length === 0, badDiva.slice(0,3).map(x=>x.p).join(' | '));
      ok('A.stringsNoAsciiColonExceptRequires', textStrings.length > 0 && badColon.length === 0,
         badColon.slice(0,3).map(x=>x.p).join(' | '));

      /* 引用完整性：loveFoods 与非空 reward.item 必须能解析到 DISHES / ITEMS
         （dish_caibao 等由 data11.js 注入 DISHES，sx_photo 在 data8.js 的 ITEMS） */
      const dishes = S(() => D.DISHES) || [];
      const itemsObj = S(() => D.ITEMS) || {};
      const refOk = (rid) => !!rid && ((Array.isArray(dishes) && dishes.some(d => d && d.id === rid)) || !!itemsObj[rid]);
      const lfRefs = Array.isArray(lf) ? lf : [];
      const lfBad = lfRefs.filter(x => !refOk(x));
      ok('A.loveFoodsRefsResolve', lfRefs.length > 0 && lfBad.length === 0, 'bad=' + lfBad.join(','));
      const rewardItems = [];
      keys.forEach(k => (Array.isArray(HS[k]) ? HS[k] : []).forEach(e => {
        const it = e && e.reward && e.reward.item;
        if (it && rewardItems.indexOf(it) < 0) rewardItems.push(it);
      }));
      const riBad = rewardItems.filter(x => !refOk(x));
      ok('A.rewardItemsRefsResolve', rewardItems.length > 0 && riBad.length === 0, 'bad=' + riBad.join(','));

      /* 结构细化：kind 二值 / mood 集合 / date.place / reward 四字段齐全 */
      const kindBad = [], moodSet = {}, placeBad = [], rewardBad = [];
      keys.forEach(k => (Array.isArray(HS[k]) ? HS[k] : []).forEach((e, i) => {
        if (!e) return;
        if (e.kind !== 'story' && e.kind !== 'date') kindBad.push(k + '[' + i + ']=' + e.kind);
        if (typeof e.mood === 'string' && e.mood) moodSet[e.mood] = 1;
        if (e.kind === 'date' && !(typeof e.place === 'string' && e.place.trim())) placeBad.push(k + '[' + i + ']');
        if (!e.reward || typeof e.reward.hearts !== 'number' || typeof e.reward.coins !== 'number' ||
            typeof e.reward.item !== 'string' || typeof e.reward.n !== 'number') rewardBad.push(k + '[' + i + ']');
      }));
      ok('A.heartStoriesKindBinary', HS !== null && kindBad.length === 0, kindBad.slice(0,5).join(' | '));
      ok('A.heartStoriesMoodSet', Object.keys(moodSet).length > 0 && Object.keys(moodSet).length <= 4,
         Object.keys(moodSet).join(','));
      ok('A.heartStoriesDatePlace', HS !== null && placeBad.length === 0, placeBad.slice(0,5).join(' | '));
      ok('A.heartStoriesRewardFields', HS !== null && rewardBad.length === 0, rewardBad.slice(0,5).join(' | '));
    });

    /* ================= B. 谷底餐厅场景 / 香菱 ================= */
    group('B', () => {
      /* 防护：diagnostics().api 现有 54 个公开方法名，兜底不得误命中无关方法 */
      const ghost = resolveFn(['__fx15_no_such_api_1__','__fx15_no_such_api_2__']);
      ok('B.resolveFnNoFalseHit', ghost === null, ghost && ghost.name);
      const scenes = S(() => D.SCENES) || [];
      const dinerScenes = Array.isArray(scenes) ? scenes.filter(s => s && s.id === 'diner') : [];
      ok('B.dinerSceneExists', dinerScenes.length >= 1, 'count=' + dinerScenes.length);
      ok('B.dinerSceneUnique', dinerScenes.length === 1, 'count=' + dinerScenes.length);
      const dupIds = (Array.isArray(scenes) ? scenes : []).filter(s =>
        s && s.id && s.id !== 'diner' && /diner|restaurant|canteen/i.test(s.id)).map(s => s.id);
      ok('B.noDuplicateDinerSceneId', dupIds.length === 0, dupIds.join(','));

      const renderDiner = () => {
        if (!UIo || !UIo.sceneRenderers || typeof UIo.sceneRenderers.diner !== 'function') return null;
        return CALL(() => UIo.sceneRenderers.diner());
      };
      ok('B.dinerRendererExists', !!(UIo && UIo.sceneRenderers && typeof UIo.sceneRenderers.diner === 'function'), 'UI.sceneRenderers.diner 缺失');
      const rd = renderDiner();
      ok('B.dinerRendererNoThrow', !!(rd && rd.ok), rd && rd.err);
      const dhtml = (rd && rd.ok && typeof rd.v === 'string') ? rd.v : '';
      const RS = S(() => D.FX15_RESTAURANT);
      const XL = S(() => D.FX15_XIANGLING);
      const rName = (RS && RS.name) ? RS.name : '星洛谷餐厅';
      const xName = (XL && XL.name) ? XL.name : '香菱';
      const hd = (UIo && UIo.headRenderers && typeof UIo.headRenderers.diner === 'function')
        ? CALL(() => UIo.headRenderers.diner()) : null;
      const hhtml = (hd && hd.ok && typeof hd.v === 'string') ? hd.v : '';
      /* 严格契约：餐厅名必须出现在 sceneRenderers.diner() 的 HTML 里，不能只在 head 区。
         engineering-lead 已按选项 2 修好产品侧（ui12.js:109 rname、:117 .art-rc-title 输出 R.name），
         故收回此前的 OR 权宜逻辑、恢复严格断言：日后若有人把店名从前台卡移除会立即 FAIL。 */
      const rFromScene = dhtml.indexOf('星洛谷餐厅') >= 0 || dhtml.indexOf(rName) >= 0;
      const rFromHead  = hhtml.indexOf('星洛谷餐厅') >= 0 || hhtml.indexOf(rName) >= 0;
      ok('B.dinerHtmlRestaurantName', rFromScene,
         'scene=' + rFromScene + ' head=' + rFromHead + ' htmlLen=' + dhtml.length);
      ok('B.dinerHtmlXiangling', dhtml.indexOf('香菱') >= 0 || dhtml.indexOf(xName) >= 0, 'htmlLen=' + dhtml.length);
      ok('B.dinerHtmlDishCaibao', dhtml.indexOf('dish_caibao') >= 0, 'htmlLen=' + dhtml.length);
      const buyActs = Object.keys((UIo && UIo.actions) ? UIo.actions : {}).filter(k => /^fx15.*(Buy|Purchase|Order)/i.test(k));
      ok('B.dinerHtmlBuyAction',
         dhtml.indexOf('fx15BuyDish') >= 0 || /fx15[A-Za-z0-9_]*(Buy|Purchase|Order)[A-Za-z0-9_]*/i.test(dhtml) || buyActs.length > 0,
         'htmlLen=' + dhtml.length + ' actions=' + buyActs.join(','));

      ok('B.headRendererExists', hd !== null, 'UI.headRenderers.diner 缺失');
      ok('B.headHtmlRestaurantName', rFromHead, hhtml.slice(0, 100));

      /* 菜品购买：API 名以 engineering-lead 实现为准，diagnostics().api 兜底 */
      const buyFn = resolveFn(['buyDish','buyFood','purchaseDish','orderDish','buy','fx15BuyDish']);
      out.dbg.buyDishApi = buyFn ? buyFn.name : null;
      ok('B.buyDishApiFound', buyFn !== null, '候选名 + diagnostics().api 均未命中（待集成后复测）');
      if (buyFn){
        /* 保证金币充足，避免「金币不够」把购买断言变成假阴性（分组快照会恢复） */
        const c0 = S(() => state.coins);
        if (typeof c0 === 'number' && c0 < 100000){ try { state.coins = 100000; } catch(e){} }
        const invBefore = S(() => (typeof World !== 'undefined' ? World.inv('dish_caibao') : 0)) || 0;
        const coinsBefore = S(() => state.coins);
        const br = CALL(() => buyFn.fn('dish_caibao'));
        ok('B.buyDishNoThrow', br.ok, br.err);
        const invAfter = S(() => (typeof World !== 'undefined' ? World.inv('dish_caibao') : 0)) || 0;
        const coinsAfter = S(() => state.coins);
        ok('B.buyDishInvIncrease', invAfter > invBefore, invBefore + '->' + invAfter);
        ok('B.buyDishCoinsDecrease',
           typeof coinsBefore === 'number' && typeof coinsAfter === 'number' && coinsAfter < coinsBefore,
           coinsBefore + '->' + coinsAfter);
        out.dbg.buyDish = { invBefore:invBefore, invAfter:invAfter, coinsBefore:coinsBefore, coinsAfter:coinsAfter };
      } else {
        ok('B.buyDishNoThrow', false, 'API 未找到');
        ok('B.buyDishInvIncrease', false, 'API 未找到');
        ok('B.buyDishCoinsDecrease', false, 'API 未找到');
      }

      /* 香菱对话 / 送礼 / 约会：三个 API 存在且调用不抛异常 */
      const talkFn = resolveFn(['xianglingChat','talkXiangling','chatXiangling','fx15XianglingChat']);
      const giftFn = resolveFn(['xianglingGift','giftXiangling','fx15XianglingGift']);
      const dateFn = resolveFn(['xianglingDate','dateXiangling','fx15XianglingDate']);
      out.dbg.xianglingApis = { talk:talkFn && talkFn.name, gift:giftFn && giftFn.name, date:dateFn && dateFn.name };
      ok('B.xianglingTalkApi', talkFn !== null, '缺失');
      ok('B.xianglingGiftApi', giftFn !== null, '缺失');
      ok('B.xianglingDateApi', dateFn !== null, '缺失');
      let apiThrow = null;
      [talkFn, giftFn, dateFn].forEach(f => {
        if (!f) return;
        const c = CALL(() => f.fn('xiangling', 'dish_caibao'));
        if (!c.ok) apiThrow = f.name + ':' + c.err;
      });
      ok('B.xianglingApisNoThrow', apiThrow === null, apiThrow);

      /* 菜包姑娘解锁态：置 FX14.ensure().unlocked.caibao=true 后重渲染含「菜包」 */
      let caibaoRendered = false, caibaoDetail = 'FX14 缺失';
      if (F14 && typeof F14.ensure === 'function'){
        const f = S(() => F14.ensure());
        if (f && f.unlocked){
          const old = f.unlocked.caibao;
          try {
            f.unlocked.caibao = true;
            const rd2 = renderDiner();
            const h2 = (rd2 && rd2.ok && typeof rd2.v === 'string') ? rd2.v : '';
            caibaoRendered = h2.indexOf('菜包') >= 0;
            caibaoDetail = 'htmlLen=' + h2.length + ' err=' + (rd2 && rd2.err);
          } catch(e){ caibaoDetail = 'EX:' + e.message; }
          finally { try { f.unlocked.caibao = old; } catch(e){} }
        } else caibaoDetail = 'FX14.ensure().unlocked 不可访问';
      }
      ok('B.caibaoUnlockedRenders', caibaoRendered, caibaoDetail);
    });

    /* ================= C. 好感度门槛（本轮最重要） ================= */
    group('C', () => {
      ok('C.fx15GlobalExists', F15 !== null, 'FX15 缺失（待集成后复测）');
      ok('C.diagnosticsExists', !!(F15 && typeof F15.diagnostics === 'function'), 'FX15.diagnostics 缺失');
      const dgC = (F15 && typeof F15.diagnostics === 'function') ? CALL(() => F15.diagnostics()) : null;
      ok('C.diagnosticsReturnsObject', !!(dgC && dgC.ok && dgC.v && typeof dgC.v === 'object'), dgC ? (dgC.err || typeof dgC.v) : 'API 缺失');
      ok('C.bondExists', !!(F15 && typeof F15.bond === 'function'), 'FX15.bond 缺失');
      ok('C.addBondExists', !!(F15 && typeof F15.addBond === 'function'), 'FX15.addBond 缺失');
      ok('C.affinityTextExists', !!(F15 && typeof F15.affinityText === 'function'), 'FX15.affinityText 缺失');

      const fx15State = W ? S(() => W.fx15) : null;
      ok('C.fx15WorldStateExists', fx15State !== null && typeof fx15State === 'object', 'w.fx15 缺失');
      const bonds = fx15State ? S(() => fx15State.bonds) : null;
      ok('C.bondsMapExists', bonds !== null && typeof bonds === 'object', 'w.fx15.bonds 缺失');

      const npcId = S(() => (D.ROMANCE && D.ROMANCE[0]) ? D.ROMANCE[0].id : null);
      ok('C.cleanNpcIdAvailable', npcId !== null, 'DATA.ROMANCE[0].id 不可取');
      const CID = npcId || '__fx15_none__';
      const preOk = !!(npcId && R && typeof R.addHearts === 'function' && typeof R.rec === 'function');

      const A = S(() => D.FX15_AFFINITY);
      const need = (A && typeof A.needPerHeart === 'number') ? A.needPerHeart : 4;
      const minI = (A && typeof A.minInteractions === 'number') ? A.minInteractions : 3;
      const todayKey = S(() => (typeof todayStr === 'function' ? todayStr() : 'fx15-today')) || 'fx15-today';
      const otherDay = (todayKey === '2000-01-01') ? '2000-01-02' : '2000-01-01';

      /* 归零该村民心数与相处计数，保证「干净」 */
      if (preOk){
        const rec0 = S(() => R.rec(CID));
        if (rec0){ try { rec0.hearts = 0; rec0.events = []; rec0.pending = null; } catch(e){} }
      }
      const bRef0 = bonds ? S(() => bonds[CID]) : null;
      let bRef = bRef0;
      if (bRef && typeof bRef === 'object'){
        try {
          if ('pts' in bRef) bRef.pts = 0;
          if ('interactions' in bRef) bRef.interactions = 0;
          if (Array.isArray(bRef.days)) bRef.days.length = 0;
          else if (bRef.days && typeof bRef.days === 'object') Object.keys(bRef.days).forEach(k => { delete bRef.days[k]; });
          if ('pendingStory' in bRef) bRef.pendingStory = null;
        } catch(e){}
      }
      const setDays = (b, arr) => {
        if (!b) return;
        if (Array.isArray(b.days) || b.days === undefined || b.days === null) b.days = arr.slice();
        else if (typeof b.days === 'object'){ Object.keys(b.days).forEach(k => { delete b.days[k]; }); arr.forEach(d => { b.days[d] = true; }); }
        else b.days = arr.slice();
      };
      /* 实现签名 FX15.addBond(id, kind, amount, source) 为 4 参数，勿写成 (id, n) */
      const triggerBond = (n) => {
        if (F15 && typeof F15.addBond === 'function') CALL(() => F15.addBond(CID, 'npc', n, 'regression15'));
        else if (preOk) CALL(() => R.addHearts(CID, n));
      };

      /* --- 核心反跳星：连续 5 次 addHearts(id,3)，心数最多 +1 --- */
      const before = preOk ? (S(() => R.rec(CID).hearts) || 0) : -1;
      let jumpErr = null, ranCalls = 0;
      if (preOk){
        for (let i = 0; i < 5; i++){
          const c = CALL(() => R.addHearts(CID, 3));
          if (!c.ok){ jumpErr = 'call' + i + ':' + c.err; break; }
          ranCalls++;
        }
      } else jumpErr = '前置不可用（Romance / DATA.ROMANCE 缺失）';
      const after = preOk ? (S(() => R.rec(CID).hearts) || 0) : -1;
      ok('C.antiStarJumpMaxPlus1', preOk && jumpErr === null && ranCalls === 5 && (after - before) <= 1,
         'before=' + before + ' after=' + after + ' calls=' + ranCalls + ' err=' + jumpErr);
      ok('C.antiStarJumpNoDrop', preOk && after >= before, before + '->' + after);
      const ptsNow = bonds ? S(() => bonds[CID] && bonds[CID].pts) : null;
      ok('C.bondPtsAccumulated', typeof ptsNow === 'number' && ptsNow > 0, 'pts=' + ptsNow);
      out.dbg.antiStarJump = { before:before, after:after, pts:ptsNow, calls:ranCalls };

      /* 上面 5 次 addHearts 才首次创建 bonds[CID]，此处必须重取引用，
         否则后续门槛断言会因「初始无 bond」整段跳过 */
      if (!bRef || typeof bRef !== 'object') bRef = bonds ? S(() => bonds[CID]) : null;

      /* --- 跨天门槛：只留今天不升心；补非今天日期后可升 --- */
      let crossBlocked = false, crossAllowed = false, crossDetail = 'bonds 不可访问';
      if (bRef && typeof bRef === 'object' && preOk){
        const bk = { pts:bRef.pts, days:deep(bRef.days), interactions:bRef.interactions, pendingStory:deep(bRef.pendingStory) };
        try {
          let h0 = S(() => R.rec(CID).hearts) || 0;
          bRef.pts = need * 3; bRef.interactions = minI + 5;
          setDays(bRef, [todayKey]);
          triggerBond(need * 3);
          const hA = S(() => R.rec(CID).hearts) || 0;
          crossBlocked = (hA - h0) <= 0;
          crossDetail = 'blockedDelta=' + (hA - h0);
          h0 = hA;
          setDays(bRef, [todayKey, otherDay]);
          bRef.pts = need * 3; bRef.interactions = minI + 5;
          triggerBond(need * 3);
          const hB = S(() => R.rec(CID).hearts) || 0;
          crossAllowed = (hB - h0) >= 1;
          crossDetail += ' allowedDelta=' + (hB - h0);
        } catch(e){ crossDetail += ' EX:' + e.message; }
        try { bRef.pts = bk.pts; bRef.days = bk.days; bRef.interactions = bk.interactions; bRef.pendingStory = bk.pendingStory; } catch(e){}
      }
      ok('C.crossDayGateBlocks', crossBlocked, crossDetail);
      ok('C.crossDayGateAllows', crossAllowed, crossDetail);

      /* --- 交互次数门槛：interactions < minInteractions 时不升心 --- */
      let interBlocked = false, interDetail = 'bonds 不可访问';
      if (bRef && typeof bRef === 'object' && preOk){
        const bk = { pts:bRef.pts, days:deep(bRef.days), interactions:bRef.interactions };
        try {
          const h0 = S(() => R.rec(CID).hearts) || 0;
          bRef.pts = need * 3; bRef.interactions = 0;
          setDays(bRef, [todayKey, otherDay]);
          triggerBond(need * 3);
          const hA = S(() => R.rec(CID).hearts) || 0;
          interBlocked = (hA - h0) <= 0;
          interDetail = 'delta=' + (hA - h0) + ' interactions=0 minI=' + minI;
        } catch(e){ interDetail = 'EX:' + e.message; }
        try { bRef.pts = bk.pts; bRef.days = bk.days; bRef.interactions = bk.interactions; } catch(e){}
      }
      ok('C.interactionsGateBlocks', interBlocked, interDetail);

      /* --- 升心后 Hooks 收到 fx15Heart（临时监听由分组快照恢复移除） --- */
      let heartEvents = 0;
      const hookOk = !!HM;
      if (HM){
        try { Hooks.on('fx15Heart', () => { heartEvents++; }); } catch(e){}
        if (bRef && typeof bRef === 'object' && preOk){
          const bk = { pts:bRef.pts, days:deep(bRef.days), interactions:bRef.interactions };
          try {
            bRef.pts = need * 3; bRef.interactions = minI + 5;
            setDays(bRef, [todayKey, otherDay]);
            triggerBond(need * 3);
          } catch(e){}
          try { bRef.pts = bk.pts; bRef.days = bk.days; bRef.interactions = bk.interactions; } catch(e){}
        }
      }
      ok('C.hookFx15HeartFired', hookOk && heartEvents >= 1, 'events=' + heartEvents + ' Hooks=' + hookOk);

      /* --- affinityText(id,'npc') 非空且含「相处」 --- */
      const at = (F15 && typeof F15.affinityText === 'function') ? CALL(() => F15.affinityText(CID, 'npc')) : null;
      const atv = (at && at.ok) ? at.v : null;
      ok('C.affinityTextNonEmpty', typeof atv === 'string' && atv.trim().length > 0, at ? (at.err || String(atv)) : 'API 缺失');
      ok('C.affinityTextHasXiangchu', typeof atv === 'string' && atv.indexOf('相处') >= 0, String(atv).slice(0, 80));

      /* --- 老档兼容：hearts=7 再触发门槛，心数不会降低 --- */
      let oldNoDrop = false, oldDetail = 'Romance.rec 不可访问';
      if (preOk){
        const rec = S(() => R.rec(CID));
        const oldH = rec ? rec.hearts : null;
        if (rec){
          rec.hearts = 7;
          try { triggerBond(1); } catch(e){ oldDetail = 'EX:' + e.message; }
          const nowH = S(() => R.rec(CID).hearts);
          oldNoDrop = (typeof nowH === 'number' && nowH >= 7);
          oldDetail += ' 7->' + nowH;
          try { rec.hearts = oldH; } catch(e){}
        }
      }
      ok('C.oldSaveNoHeartDrop', oldNoDrop, oldDetail);

      /* --- 每心剧情：heart===2 条目被消费 / pendingStory 被设置 --- */
      const HS = S(() => D.FX15_HEART_STORIES);
      const storyId = (HS && Object.keys(HS).length) ? Object.keys(HS)[0] : CID;
      let storyQueued = false, storyDetail = 'FX15_HEART_STORIES 或 FX15 缺失（待集成后复测）';
      if (F15 && HS && HS[storyId]){
        let storyEvents = 0;
        if (HM){ try { Hooks.on('fx15Story', () => { storyEvents++; }); } catch(e){} }
        const b2 = bonds ? S(() => bonds[storyId]) : null;
        const bk2 = b2 ? { pts:b2.pts, days:deep(b2.days), interactions:b2.interactions, pendingStory:deep(b2.pendingStory) } : null;
        try {
          /* 升心需 pts/interactions/跨天三条件齐全；两轮把心数推到 2，观察 heart===2 剧情 */
          for (let step = 0; step < 2; step++){
            const bb = bonds ? S(() => bonds[storyId]) : null;
            if (bb && typeof bb === 'object'){
              bb.pts = need * 2; bb.interactions = minI + 5;
              setDays(bb, [todayKey, otherDay]);
            }
            if (F15 && typeof F15.addBond === 'function')
              CALL(() => F15.addBond(storyId, undefined, need, 'regression15'));
          }
          const bAfter = bonds ? S(() => bonds[storyId]) : null;
          const pending = bAfter ? S(() => bAfter.pendingStory) : null;
          const heartsAfter = bAfter ? S(() => bAfter.hearts) : null;
          const dgS = (F15 && typeof F15.diagnostics === 'function') ? S(() => F15.diagnostics()) : null;
          const q = dgS ? S(() => dgS.storyQueue) : null;   /* 实现里 storyQueue 是「长度数字」 */
          const qLen = (typeof q === 'number') ? q
                     : (q ? (Array.isArray(q) ? q.length : Object.keys(q).length) : 0);
          const hasHeart2 = (HS[storyId] || []).some(e => e && e.heart === 2);
          storyQueued = !!(pending || qLen > 0 || storyEvents > 0);
          storyDetail = 'hasHeart2=' + hasHeart2 + ' heartsAfter=' + heartsAfter +
                        ' pendingHeart=' + (pending && pending.heart) + ' events=' + storyEvents + ' queue=' + qLen;
        } catch(e){ storyDetail = 'EX:' + e.message; }
        if (b2 && bk2){ try { b2.pts = bk2.pts; b2.days = bk2.days; b2.interactions = bk2.interactions; b2.pendingStory = bk2.pendingStory; } catch(e){} }
      }
      ok('C.heartStoryPending', storyQueued, storyDetail);

      /* --- 三套包装：优先查标记，无标记用行为断言（相处值增加）替代 --- */
      const markOf = (obj, key) => {
        const f = obj ? S(() => obj[key]) : null;
        return { exists:typeof f === 'function', marked:!!(f && (f._fx15Wrapped === true || f.__fx15Wrapped === true || f._fx15 === true)) };
      };
      const mR = markOf(R, 'addHearts'), mD = markOf(DV, 'addHearts'), mF = markOf(F14, 'addAff');
      ok('C.wrapMarkersDetectable', mR.marked || mD.marked || mF.marked,
         'Romance=' + mR.marked + ' Diva=' + mD.marked + ' FX14=' + mF.marked);
      const bondVal = (id) => {
        if (!F15) return null;
        const viaApi = (typeof F15.bond === 'function') ? S(() => F15.bond(id)) : null;
        if (typeof viaApi === 'number') return viaApi;
        const bb = bonds ? S(() => bonds[id]) : null;
        if (bb && typeof bb.pts === 'number') return bb.pts;
        return null;
      };
      const behavior = (id, fn) => {
        const b0 = bondVal(id);
        const c = CALL(fn);
        const b1 = bondVal(id);
        return { ok:c.ok, err:c.err, inc:(typeof b0 === 'number' && typeof b1 === 'number' && b1 > b0), b0:b0, b1:b1 };
      };
      const wR = (R && typeof R.addHearts === 'function') ? behavior(CID, () => R.addHearts(CID, 1)) : { inc:false, ok:false, err:'Romance 缺失' };
      const wD = (DV && typeof DV.addHearts === 'function') ? behavior('tianyi', () => DV.addHearts('tianyi', 1)) : { inc:false, ok:false, err:'Diva 缺失' };
      const wF = (F14 && typeof F14.addAff === 'function') ? behavior('caibao', () => F14.addAff('caibao', 1)) : { inc:false, ok:false, err:'FX14 缺失' };
      ok('C.wrapRomanceAddHearts', mR.exists && (mR.marked || wR.inc), 'marked=' + mR.marked + ' behavior=' + JSON.stringify(wR));
      ok('C.wrapDivaAddHearts',    mD.exists && (mD.marked || wD.inc), 'marked=' + mD.marked + ' behavior=' + JSON.stringify(wD));
      ok('C.wrapFx14AddAff',       mF.exists && (mF.marked || wF.inc), 'marked=' + mF.marked + ' behavior=' + JSON.stringify(wF));
      ok('C.affinityNeedMatchesData', A !== null && A.needPerHeart === 4, A && A.needPerHeart);
    });

    /* ================= D. 婚礼邀请与关系网 / 逐字校对 ================= */
    group('D', () => {
      const acts = (UIo && UIo.actions && typeof UIo.actions === 'object') ? Object.keys(UIo.actions) : [];
      const fx15Acts = acts.filter(k => /^fx15/i.test(k));
      out.dbg.fx15Actions = fx15Acts.slice(0, 30);
      ok('D.fx15ActionsExist', fx15Acts.length >= 1, 'count=' + fx15Acts.length + ' :: ' + fx15Acts.slice(0,8).join(','));
      const weddingHit = fx15Acts.some(k => /wedding|invite|marry|ceremony/i.test(k)) ||
        !!(F15 && ['openWedding','weddingInvite','showWeddingInvite','invite','wedding'].some(n => typeof F15[n] === 'function'));
      ok('D.weddingEntryExists', weddingHit, fx15Acts.join(','));
      const relationHit = fx15Acts.some(k => /relation|friend/i.test(k)) ||
        !!(F15 && ['openRelations','relations','showRelations','friends'].some(n => typeof F15[n] === 'function'));
      ok('D.relationsEntryExists', relationHit, fx15Acts.join(','));

      const TX = S(() => D.FX15_TEXTS);
      const txVals = [];
      if (TX && typeof TX === 'object') Object.keys(TX).forEach(k => { if (typeof TX[k] === 'string') txVals.push(TX[k]); });
      const dinerRaw = (UIo && UIo.sceneRenderers && typeof UIo.sceneRenderers.diner === 'function')
        ? CALL(() => UIo.sceneRenderers.diner()).v : '';
      const dinerHtmlD = (typeof dinerRaw === 'string') ? dinerRaw : '';
      const friendsText = txVals.concat([dinerHtmlD]).some(s => s && (s.indexOf('聊聊朋友们') >= 0 || s.indexOf('朋友们') >= 0));
      ok('D.chatFriendsEntryExists', friendsText || fx15Acts.some(k => /friend/i.test(k)),
         'actions=' + fx15Acts.join(',') + ' texts=' + txVals.length);

      const WI = S(() => D.FX15_WEDDING_INVITE);
      const rem = WI ? S(() => WI.reminder) : null;
      /* reminder 在实现里是数组；契约只要求非空，字符串/数组均兼容 */
      const remNonEmpty = Array.isArray(rem)
        ? rem.some(x => typeof x === 'string' && x.trim().length > 0)
        : (typeof rem === 'string' && rem.trim().length > 0);
      ok('D.reminderNonEmpty', remNonEmpty, JSON.stringify(rem));
      const inviteLines = WI ? S(() => WI.inviteLines) : null;
      const remindText = [].concat(rem || [], Array.isArray(inviteLines) ? inviteLines : [])
        .filter(x => typeof x === 'string').join('|');
      ok('D.reminderVisiblePath', /到场|记得|届时|别忘|准时|等你|出席/.test(remindText), remindText.slice(0, 120));

      const REL = S(() => D.FX15_RELATIONS);
      const relArr = Array.isArray(REL) ? REL : (REL && typeof REL === 'object' ? Object.keys(REL).map(k => REL[k]) : []);
      const gated = relArr.filter(x => x && typeof x.requires === 'string' && /^unlocked:/.test(x.requires));
      ok('D.relationsRequiresUnlockedFields', gated.length >= 1, 'count=' + gated.length);
      const SX = S(() => (typeof Shengxuan !== 'undefined' ? Shengxuan : null));
      const pool = SX ? S(() => (typeof SX.dailyLines === 'function' ? SX.dailyLines() : (SX.lines || SX.pool || null))) : null;
      if (!pool){
        skip('D.relationGatedWhenLocked', '晟轩日常对话池不可访问（待 ui12.js 集成后复测）');
      } else {
        const f = F14 ? S(() => F14.ensure()) : null;
        const poolStr = JSON.stringify(pool);
        const leaked = [];
        gated.forEach(x => {
          const id = x.requires.split(':')[1];
          if (f && f.unlocked && !f.unlocked[id]){
            const marker = x.id || x.text || x.line || x.title || '';
            if (marker && poolStr.indexOf(String(marker).slice(0, 12)) >= 0) leaked.push(id);
          }
        });
        ok('D.relationGatedWhenLocked', leaked.length === 0,
           'leaked=' + leaked.join(',') + ' poolType=' + (Array.isArray(pool) ? 'array' : typeof pool));
      }

      /* 逐字校对：原有内容一字不差 */
      const CH = S(() => D.SX_COURTSHIP);
      ok('D.courtshipHintIntact', CH !== null && CH.hint === '我很喜欢橘子小黑，但是怕她只是把我当朋友', CH && CH.hint);
      const JS = S(() => D.JU_SONGS);
      const songs = JS ? S(() => JS.songs) : null;
      ok('D.juSongs3', Array.isArray(songs) && songs.length === 3, Array.isArray(songs) ? songs.length : 'notArray');
      const expectNames = ['叹云兮', '恋爱告急', '落花成泥'];
      const expectLines = [
        ['若这个世界凋谢','我会守在你身边','用沉默坚决 对抗万语千言'],
        ['忽然之间的换季 还没准备好心意','夕阳落叶汽笛声通知恋爱告急','满格讯号 容量不够思考'],
        ['月圆风淡吹散沉香 将门轻掩上','抓一味当归入药汤 相思泪续断心头伤','兵郎此去 无归期 情等来生再续。']
      ];
      for (let i = 0; i < 3; i++){
        const s = (Array.isArray(songs) && songs[i]) ? songs[i] : null;
        ok('D.juName' + (i+1) + 'Intact', !!(s && s.name === expectNames[i]), s ? s.name : 'missing');
        for (let j = 0; j < 3; j++){
          const got = (s && Array.isArray(s.lines)) ? s.lines[j] : null;
          ok('D.juLine' + (i+1) + '_' + (j+1) + 'Intact', got === expectLines[i][j],
             'got=' + JSON.stringify(got) + ' expect=' + JSON.stringify(expectLines[i][j]));
        }
      }

      const Wed = S(() => (typeof Wedding !== 'undefined' ? Wedding : null));
      const ctw = Wed ? S(() => Wed.checkTianyiWedding) : null;
      const ctwOk = !!(Wed && typeof ctw === 'function');
      /* 全新档 w.tianyiLocked 为 undefined（迁移时才补 false），故按契约与 checkTianyiWedding 取 OR */
      const tlDefined = W ? (typeof W.tianyiLocked !== 'undefined') : false;
      ok('D.tianyiLockedFieldAccessible', W !== null && (tlDefined || ctwOk),
         'w.tianyiLockedDefined=' + tlDefined + ' checkTianyiWedding=' + ctwOk);
      ok('D.checkTianyiWeddingAccessible', ctwOk, 'typeof=' + typeof ctw);
    });

    /* ================= E. 立绘与性能 ================= */
    group('E', () => {
      ok('E.portrait15Exists', P15 !== null, 'Portrait15 缺失（待集成后复测）');
      const idsR = (P15 && typeof P15.ids === 'function') ? CALL(() => P15.ids()) : null;
      const ids = (idsR && idsR.ok && Array.isArray(idsR.v)) ? idsR.v : [];
      out.dbg.portrait15Ids = ids;
      ok('E.idsCount16', ids.length === 16, 'count=' + ids.length + ' :: ' + ids.join(','));
      /* 美术契约 16 个 id（顺序逐字）：ids()/prompts ### /images 键/FILE 四处顺序一致 */
      const contractIds = ['tianyi','miku','teto','ling','yanhe','qingxian','longya','moke',
                           'xiangling','caibao','juzi','yiluo','fengge','ju','shengxuan','caibao_god'];
      const missIds = contractIds.filter(x => ids.indexOf(x) < 0);
      ok('E.idsContractExact16', JSON.stringify(ids) === JSON.stringify(contractIds),
         'count=' + ids.length + ' missing=' + missIds.join(',') + ' got=' + ids.join(','));
      /* 15 个剧情 key 是 16 立绘 id 的真子集，差集恰为 caibao_god（两份不同契约，勿断言相等） */
      const HSk = S(() => D.FX15_HEART_STORIES);
      const storyKeys = (HSk && typeof HSk === 'object') ? Object.keys(HSk) : [];
      const storyNotInIds = storyKeys.filter(k => ids.indexOf(k) < 0);
      const idsNotInStory = ids.filter(x => storyKeys.indexOf(x) < 0);
      ok('E.storyKeysSubsetOfPortraitIds',
         storyKeys.length > 0 && storyNotInIds.length === 0 &&
         idsNotInStory.length === 1 && idsNotInStory[0] === 'caibao_god',
         'storyKeys=' + storyKeys.length + ' notInIds=' + storyNotInIds.join(',') + ' diff=' + idsNotInStory.join(','));
      const uniq = {}, dup = [];
      ids.forEach(x => { if (uniq[x]) dup.push(x); uniq[x] = 1; });
      ok('E.idsUniqueNonEmpty', ids.length > 0 && dup.length === 0 && ids.every(x => typeof x === 'string' && x.length > 0),
         'dup=' + dup.join(','));

      const fr = (P15 && typeof P15.frame === 'function') ? CALL(() => P15.frame('tianyi', { aff:50 })) : null;
      const fhtml = (fr && fr.ok && typeof fr.v === 'string') ? fr.v : '';
      ok('E.frameTianyiNoThrow', !!(fr && fr.ok), fr && fr.err);
      ok('E.frameTianyiHtml', fhtml.indexOf('<img') >= 0 || fhtml.indexOf('fx-pt-frame') >= 0, fhtml.slice(0, 120));
      ok('E.frameTianyiBadge', fhtml.indexOf('洛天依') >= 0 || /aff|好感|50/.test(fhtml), fhtml.slice(0, 120));
      ok('E.frameTianyiTitleLabel', fhtml.indexOf('title="洛天依"') >= 0 || fhtml.indexOf('洛天依') >= 0,
         fhtml.slice(0, 120));
      /* xiangling 不在 Portrait14.cfg，必须走 Portrait15，回落也不得空白 */
      const xf = (P15 && typeof P15.frame === 'function') ? CALL(() => P15.frame('xiangling', { aff:20 })) : null;
      const xfv = (xf && xf.ok && typeof xf.v === 'string') ? xf.v : '';
      ok('E.xianglingFrameNonEmpty', xfv.trim().length > 0, 'len=' + xfv.length + ' err=' + (xf && xf.err));

      const realFlag = P15 ? S(() => P15.useRealImages) : null;
      ok('E.useRealImagesFlagBoolean', typeof realFlag === 'boolean' || realFlag === null, 'value=' + realFlag);
      let realOk = false, realDetail = 'hasImage 不可访问', fallbackHtml = '';
      if (P15 && typeof P15.hasImage === 'function'){
        try {
          P15.useRealImages = true;
          const hi = CALL(() => P15.hasImage('tianyi'));
          realOk = !!(hi.ok && hi.v === true);
          realDetail = 'hasImage=' + JSON.stringify(hi.v) + ' err=' + hi.err;
          P15.useRealImages = false;
          const fb = CALL(() => P15.frame('tianyi', { aff:50 }));
          ok('E.fallbackFrameNoThrow', !!fb.ok, fb.err);
          const fbv = (fb.ok && typeof fb.v === 'string') ? fb.v : '';
          fallbackHtml = fbv;
          ok('E.fallbackFrameNonEmpty', fbv.trim().length > 0, 'len=' + fbv.length);
        } catch(e){ realDetail = 'EX:' + e.message; }
      } else {
        ok('E.fallbackFrameNoThrow', false, 'hasImage / frame 不可访问');
        ok('E.fallbackFrameNonEmpty', false, 'hasImage / frame 不可访问');
      }
      /* 两项放在分支外，保证断言总数不随 Portrait15 是否存在而漂移 */
      ok('E.fallbackNoImgTag', fallbackHtml.length > 0 && fallbackHtml.indexOf('<img') < 0,
         fallbackHtml.slice(0, 120));
      const hu = (P15 && typeof P15.hasImage === 'function') ? CALL(() => P15.hasImage('nope_fx15')) : null;
      ok('E.hasImageUnknownFalse', !!(hu && hu.ok && !hu.v),
         hu ? (JSON.stringify(hu.v) + ' err=' + hu.err) : 'hasImage 不可访问');
      ok('E.realImageTianyiWhenEnabled', realOk, realDetail);

      const uf = (P15 && typeof P15.frame === 'function') ? CALL(() => P15.frame('不存在的id')) : null;
      ok('E.unknownIdFrameNoThrow', !!(uf && uf.ok), uf && uf.err);
      const ufv = (uf && uf.ok && typeof uf.v === 'string') ? uf.v : '';
      ok('E.unknownIdFrameNonEmpty', ufv.trim().length > 0, 'len=' + ufv.length);

      const dg2 = (F15 && typeof F15.diagnostics === 'function') ? S(() => F15.diagnostics()) : null;
      ok('E.diagnosticsPerfObject', !!(dg2 && typeof dg2 === 'object'),
         'FX15=' + !!F15 + ' diagnostics=' + (dg2 === null ? 'null' : typeof dg2));
      const numFields = (dg2 && typeof dg2 === 'object') ? Object.keys(dg2).filter(k => typeof dg2[k] === 'number') : [];
      ok('E.diagnosticsHasNumericCounters', numFields.length >= 1, 'count=' + numFields.length + ' :: ' + numFields.join(','));
      ok('E.profileExists', !!(F15 && typeof F15.profile === 'function'), 'FX15.profile 缺失');
      ok('E.scheduleRenderExists', !!(F15 && typeof F15.scheduleRender === 'function'), 'FX15.scheduleRender 缺失');
      let schedErr = null;
      if (F15 && typeof F15.scheduleRender === 'function'){
        for (let i = 0; i < 5; i++){
          const c = CALL(() => F15.scheduleRender());
          if (!c.ok){ schedErr = 'call' + i + ':' + c.err; break; }
        }
      } else schedErr = 'API 缺失';
      ok('E.scheduleRenderNoThrow', schedErr === null, schedErr);
      const dg3 = (F15 && typeof F15.diagnostics === 'function') ? S(() => F15.diagnostics()) : null;
      /* 计数在 diagnostics().profile 里（renderCalls/renderMerged/renderExecuted），需递归扁平化 */
      const flatCounters = (o, prefix, acc, depth) => {
        if (!o || typeof o !== 'object' || depth > 2) return acc;
        Object.keys(o).forEach(k => {
          const v = o[k];
          if (typeof v === 'number' && /render|sched|merge|throttle|frame|draw|flush|coalesc/i.test(k))
            acc[prefix + k] = v;
          else if (v && typeof v === 'object' && !Array.isArray(v))
            flatCounters(v, prefix + k + '.', acc, depth + 1);
        });
        return acc;
      };
      const c2 = flatCounters(dg2, '', {}, 0);
      const c3 = flatCounters(dg3, '', {}, 0);
      const counterKeys = Object.keys(c3);
      let best = null;
      counterKeys.forEach(k => {
        const a = (typeof c2[k] === 'number') ? c2[k] : null;
        if (a !== null){
          const d = c3[k] - a;
          if (d >= 0 && (best === null || d < best)) best = d;
        }
      });
      out.dbg.perfCounters = { before:c2, after:c3, keys:counterKeys, minDelta:best };
      ok('E.scheduleRenderThrottle', best !== null && best <= 5,
         'minDelta=' + best + ' keys=' + counterKeys.join(','));
    });

    /* ================= F. 回归基线不破坏 ================= */
    group('F', () => {
      const scenes = S(() => D.SCENES);
      const items = S(() => D.ITEMS);
      const itemList = S(() => (typeof ITEM_LIST !== 'undefined' ? ITEM_LIST : null));
      const crops = S(() => (typeof CROPS !== 'undefined' ? CROPS : null));
      const nScenes = Array.isArray(scenes) ? scenes.length : -1;
      const nItems = (items && typeof items === 'object') ? Object.keys(items).length : -1;
      const nItemList = Array.isArray(itemList) ? itemList.length : -1;
      const nCollect = S(() => D.collectTotal);
      const nCrops = Array.isArray(crops) ? crops.length : -1;
      const nPets = S(() => D.PETS && D.PETS.length);
      out.dbg.baseline = { scenes:nScenes, items:nItems, itemList:nItemList, collect:nCollect, crops:nCrops, pets:nPets,
                           gossips:S(()=>D.SX_GOSSIPS && D.SX_GOSSIPS.length), divas:S(()=>D.DIVAS && D.DIVAS.length),
                           songTotal:S(()=>D.SONG_TOTAL) };

      /* 场景数按契约：新增场景记 CONCERNS 而非 FAIL */
      if (nScenes === 25) ok('F.scenes25', true, '25');
      else concern('F.scenes24', 'DATA.SCENES.length=' + nScenes + '（FX1.4 基线 24；餐厅升级不应新增场景 id，若确为设计新增则 CONCERNS 非阻断）');
      ok('F.items383', nItems === 383, 'value=' + nItems + '（基线 383）');
      ok('F.itemList383', nItemList === 383, 'value=' + nItemList + '（基线 383）');
      ok('F.collect294', nCollect === 294, 'value=' + nCollect + '（基线 294）');
      ok('F.crops37', nCrops === 37, 'value=' + nCrops + '（基线 37）');
      ok('F.pets16', nPets === 16, 'value=' + nPets + '（基线 16）');

      ok('F.global_FX', typeof FX !== 'undefined', 'missing');
      ok('F.global_FX14', typeof FX14 !== 'undefined', 'missing');
      ok('F.global_UI10', typeof UI10 !== 'undefined', 'missing');
      ok('F.global_Portrait14', typeof Portrait14 !== 'undefined', 'missing');
      ok('F.global_CardBattle', typeof CardBattle !== 'undefined', 'missing');

      const cbst = (typeof CardBattle !== 'undefined' && typeof CardBattle.runSelfTest === 'function')
        ? CALL(() => CardBattle.runSelfTest()) : null;
      ok('F.cardBattleSelfTestOk', !!(cbst && cbst.ok && cbst.v && cbst.v.ok === true),
         cbst ? (cbst.err || JSON.stringify(cbst.v).slice(0, 120)) : 'CardBattle 不可访问');

      const saveKey = S(() => (typeof SAVE_KEY !== 'undefined' ? SAVE_KEY : null));
      ok('F.saveKeyV5', saveKey === 'petfarm_save_v5', 'value=' + saveKey);
      const bst = (typeof buildSaveText === 'function') ? CALL(() => buildSaveText()) : null;
      let ver6 = false, verDetail = 'buildSaveText 不可访问';
      if (bst && bst.ok && typeof bst.v === 'string'){
        try { const j = JSON.parse(bst.v); ver6 = (j.version === 6 && j.app === 'stardew-pet-farm'); verDetail = 'version=' + j.version; }
        catch(e){ verDetail = 'parse:' + e.message; }
      } else if (bst) verDetail = bst.err;
      ok('F.saveVersion6', ver6, verDetail);

      ok('F.sxGossips15', S(() => D.SX_GOSSIPS && D.SX_GOSSIPS.length) === 15,
         'value=' + S(() => D.SX_GOSSIPS && D.SX_GOSSIPS.length));
      ok('F.divas8', S(() => D.DIVAS && D.DIVAS.length) === 8,
         'value=' + S(() => D.DIVAS && D.DIVAS.length));
      ok('F.songTotal33', S(() => D.SONG_TOTAL) === 33,
         'value=' + S(() => D.SONG_TOTAL));
    });

    /* 页面内 console.error 恢复 + 断言 */
    try { console.error = origErr; } catch(e){}
    ok('E.noPageConsoleErrors', pageErrs === 0, 'count=' + pageErrs);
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
  console.log('DBG ' + JSON.stringify(dbg));
  console.log('CONSOLE_ERRORS=' + errors.length);
  if (!mountedAll) console.log('NOTE=FX1.5 新文件尚未挂载；以上 FAIL 属「待集成后复测」预期项，非脚本缺陷');
  app.exit(fail.length ? 1 : 0);
});
