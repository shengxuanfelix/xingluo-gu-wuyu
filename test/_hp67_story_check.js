/* =========================================================
   _hp67_story_check.js —— FX6.7 文本级剧本门禁
   相对 66 门禁的核心升级：不再只验结构签名，而是把最终
   80 段的每一拍文本逐字与期望比对（data66 段用段定义，
   其余段用 data56b 原文），任何文本被吞/被掉包都会红。
   纯 Node，vm 加载，不启动 Electron。
   ========================================================= */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const R = [];
function ok(n, c, e){ R.push({ n, pass:!!c, e }); }

function mkbox(){
  const b = { DATA:{ FX56B_STORY:{} }, console };
  b.window = b; b.globalThis = b; vm.createContext(b);
  return b;
}
function load(b, files){ files.forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'), b, { filename:f })); }

/* 原文环境 */
const orig = mkbox();
load(orig, ['data56.js','data56b.js','data56b2.js','data56b3.js','data59.js','data65.js','data66.js','data67.js']);
const ORIGINAL = JSON.parse(JSON.stringify(orig.DATA.FX56B_STORY));
const EXT = orig.DATA.FX66_STORY;

/* 运行封装环境 */
const run = mkbox();
load(run, ['data56.js','data56b.js','data56b2.js','data56b3.js','data59.js','data65.js','data66.js','data67.js']);
load(run, ['world65.js','world66.js','world67.js']);
run.FX56 = { story(id){ return JSON.parse(JSON.stringify(ORIGINAL[id] || [])); } };
vm.runInContext('FX65.init();FX66.init();FX67.init();', run);

const roster = run.DATA.FX56_ROSTER || [];
ok('roster16', roster.length === 16, roster.length);

/* 1) 结构：5 段 / 1 结局 / 门槛链 */
let segTotal = 0, beatTotal = 0, choiceTotal = 0;
roster.forEach(r => {
  const seq = run.FX67.story(r.id);
  ok(r.id+'_5scenes', Array.isArray(seq) && seq.length === 5, seq && seq.length);
  ok(r.id+'_oneEnd', seq.filter(s => s.ending).length === 1, seq.filter(s => s.ending).length);
  let cum = 0;
  seq.forEach(sc => {
    segTotal++;
    ok(r.id+'_'+sc.id+'_gate', Number(sc.need) <= cum, [sc.id, sc.need, cum]);
    cum += Number(sc.aff) || 0;
    beatTotal += (sc.beats||[]).length;
    choiceTotal += ((sc.choice&&sc.choice.opts)||[]).length;
  });
});

/* 2) 文本级逐字校验：每段每拍 s 等于期望 */
let textMismatch = [];
roster.forEach(r => {
  const final = run.FX67.story(r.id);
  const base = ORIGINAL[r.id];
  const extMap = EXT[r.id] || {};
  final.forEach((sc, i) => {
    const sid = String(sc.id);
    const expected = extMap[sid] ? extMap[sid] : base[i];
    if (!expected){ textMismatch.push(r.id+'.'+sid+' [无期望]'); return; }
    /* 主 beats 文本 */
    (sc.beats||[]).forEach((b, j) => {
      const eb = (expected.beats||[])[j];
      if (!eb || b.s !== eb.s) textMismatch.push(r.id+'.'+sid+'.b'+j);
    });
    /* 选项 echo / after 文本 */
    const opts = (sc.choice&&sc.choice.opts)||[], eopts = (expected.choice&&expected.choice.opts)||[];
    opts.forEach((o, j) => {
      const eo = eopts[j];
      if (!eo) { textMismatch.push(r.id+'.'+sid+'.'+o.id+' [无选项]'); return; }
      if (o.echo !== eo.echo) textMismatch.push(r.id+'.'+sid+'.'+o.id+'.echo');
      (o.after||[]).forEach((b, k) => {
        const eb = (eo.after||[])[k];
        if (!eb || b.s !== eb.s) textMismatch.push(r.id+'.'+sid+'.'+o.id+'.b'+k);
      });
    });
  });
});
ok('text_exact', textMismatch.length === 0, textMismatch.slice(0,12));

/* 3) 拍数只增不减（支持扩展，禁止删拍） */
let shrunk = [];
roster.forEach(r => {
  const final = run.FX67.story(r.id), base = ORIGINAL[r.id];
  final.forEach((sc, i) => {
    if (!base[i] || (sc.beats||[]).length < (base[i].beats||[]).length) shrunk.push(r.id+'.'+sc.id);
  });
});
ok('no_shrink', shrunk.length === 0, shrunk);

/* 4) 缓存指纹：不同数据快照应得到不同 key，且缓存不固化 null */
const fp1 = run.FX67.fingerprint('hinata');
run.FX67.build('hinata');
const cached = run.FX67.cache['hinata'];
ok('cache_has_fp', !!(cached && cached.fp === fp1 && Array.isArray(cached.seq)), cached && cached.fp);
run.DATA.FX67_VERSION = '9.9.9';
ok('cache_fp_changes', run.FX67.fingerprint('hinata') !== fp1);
run.DATA.FX67_VERSION = '6.7.0';

/* 5) 健康度：守卫零拒绝 / 零异常 / 零回退 */
const diag = run.FX67.diagnostics();
ok('diag_clean', diag.guardReject === 0 && diag.errors === 0 && diag.fallback === 0, diag);

/* 6) 锚点 / 红线 / 禁词 */
const allText = roster.map(r => JSON.stringify(run.FX67.story(r.id))).join('|');
ok('anchor_write', allText.indexOf('你写什么都行') >= 0);
ok('anchor_valley', allText.indexOf('你从山谷来') >= 0);
const chiakiText = JSON.stringify(run.FX67.story('chiaki'));
ok('chiaki_redline', !/绝望|贾巴沃克|学级裁判/.test(chiakiText));
ok('chiaki_echo', /第三台/.test(chiakiText) && /音量键/.test(chiakiText));
/* 禁词作用范围与旧门禁一致：仓鼠是田中线合法设定（他养四只仓鼠），
   属七海彩蛋线禁词，不做全局查。全局禁词只列旧门禁 banWords。 */
const ban = /触发条件|五十|九十五|乐天|枫树满格|数到/;
ok('no_banword', !ban.test(allText), (allText.match(ban)||[]).slice(0,5));

/* 7) 无「新增」重复句：原文就有的对仗（如左右田 r5 两人各说一次「转了」）
   是合法设计，不算回归。只报最终版相对原文新增的重复。 */
function dupSet(storyMap){
  const out = {};
  Object.keys(storyMap).forEach(id => (storyMap[id]||[]).forEach(sc => {
    const scan = arr => (arr||[]).forEach((b,i) => { for(let j=0;j<i;j++) if(arr[j].s===b.s) out[id+'.'+sc.id+'::'+b.s] = 1; });
    scan(sc.beats);
    (sc.choice&&sc.choice.opts||[]).forEach(o => scan(o.after));
  }));
  return out;
}
const finalMap = {}; roster.forEach(r => finalMap[r.id] = run.FX67.story(r.id));
const finalDups = dupSet(finalMap), origDups = dupSet(ORIGINAL);
const newDups = Object.keys(finalDups).filter(k => !origDups[k]);
ok('no_new_dup', newDups.length === 0, newDups.slice(0,8));

/* 8) 源码守卫：无 null 固化前置、无恒真 length 守卫、空 catch 已计数 */
const w67 = fs.readFileSync(path.join(ROOT,'js','world67.js'),'utf8');
ok('no_early_null_cache', w67.indexOf('this.cache[id] = null') < 0);
ok('no_tautology', !/length\s*===\s*seq\.length\s*\?/.test(w67));
ok('errors_counted', /diag\.errors\+\+/.test(w67));

const pass = R.filter(x => x.pass).length;
console.log('HP67 TOTAL=' + R.length + ' PASS=' + pass + ' FAIL=' + (R.length-pass) + ' BEATS=' + beatTotal + ' CHOICES=' + choiceTotal);
R.filter(x => !x.pass).forEach(x => console.log('  ✗ ' + x.n + ' :: ' + JSON.stringify(x.e)));
