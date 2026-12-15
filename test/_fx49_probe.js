/* FX4.9 剧本结构探针（纯 Node + vm，不占 Electron）
   验章节图连通、分支性质、跨章变体引用、文案禁令、立绘存在。
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

const box = { DATA: {}, console };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data49.js'), 'utf8'), box, { filename: 'data49.js' });
const D = box.DATA;

const out = { fail: [], stat: {} };
function ok(name, cond, info){
  if (!cond) out.fail.push({ name, info: info === undefined ? '' : info });
}
function allStrings(v, cb){
  if (typeof v === 'string'){ cb(v); return; }
  if (Array.isArray(v)){ v.forEach(x => allStrings(x, cb)); return; }
  if (v && typeof v === 'object') Object.keys(v).forEach(k => allStrings(v[k], cb));
}

/* ---- 1. 章节表 ---- */
const CH = D.FX49_CHAPTERS;
ok('chains', CH && Object.keys(CH).length === 3, CH && Object.keys(CH).length);
const want = { nanami:8, tianyi:7, theatre:5 };
Object.keys(want).forEach(k => ok('count.' + k, CH[k] && CH[k].length === want[k], CH[k] && CH[k].length));
out.stat.chapters = CH ? Object.keys(CH).reduce((s,k)=>s+CH[k].length,0) : 0;

const BEAT_T = ['n','q','cg','big'];
const WHO = D.FX49_WHO || {};
const PORTRAITS = D.FX49_PORTRAITS || {};
const seenIds = {};
Object.keys(CH || {}).forEach(chain => {
  CH[chain].forEach((c, ci) => {
    const tag = chain + ':' + c.id;
    ok(tag + '.idUnique', !seenIds[c.id], c.id);
    seenIds[c.id] = true;
    ok(tag + '.title', typeof c.title === 'string' && c.title.length > 1);
    ok(tag + '.need', Number.isFinite(c.need) && c.need >= 0);
    ok(tag + '.tag', typeof c.tag === 'string' && c.tag.length > 0);
    ok(tag + '.beats', Array.isArray(c.beats) && c.beats.length >= 8, c.beats && c.beats.length);
    (c.beats || []).forEach((b, bi) => {
      ok(tag + '.beat' + bi + '.t', BEAT_T.indexOf(b.t) >= 0, b.t);
      ok(tag + '.beat' + bi + '.text', typeof b.s === 'string' || typeof b.cap === 'string');
      if (b.w) ok(tag + '.beat' + bi + '.who', !!WHO[b.w], b.w);
    });
    /* 单调不回退的解锁门槛 */
    if (ci > 0) ok(tag + '.needMonotone', c.need >= CH[chain][ci-1].need,
      [CH[chain][ci-1].need, c.need]);
    /* 选择：性质不同（label/id 互异）、每个都有结果旁白与回声 */
    const q = c.choice;
    ok(tag + '.choiceQ', !!(q && q.q && q.q.length > 2));
    const opts = (q && q.opts) || [];
    ok(tag + '.optsCount', opts.length >= 2 && opts.length <= 3, opts.length);
    const oids = {};
    opts.forEach((o, oi) => {
      const ot = tag + '.opt' + oi;
      ok(ot + '.id', typeof o.id === 'string' && /^[a-z]+$/.test(o.id) && !oids[o.id], o.id);
      oids[o.id] = true;
      ok(ot + '.label', typeof o.label === 'string' && o.label.length >= 2);
      ok(ot + '.echo', typeof o.echo === 'string' && o.echo.length >= 4);
      ok(ot + '.after', Array.isArray(o.after) && o.after.length >= 2, o.after && o.after.length);
      (o.after || []).forEach((b, bi) => {
        ok(ot + '.after' + bi + '.text', typeof b.s === 'string' || typeof b.cap === 'string');
        if (b.w) ok(ot + '.after' + bi + '.who', !!WHO[b.w], b.w);
      });
    });
    /* 跨章变体只能引用更早的章节，且 optId 真实存在 */
    const prev = {};
    CH[chain].slice(0, ci).forEach(p => { prev[p.id] = p; });
    Object.keys(c.variants || {}).forEach(preId => {
      ok(tag + '.variantPrev.' + preId, !!prev[preId], preId);
      const p = prev[preId];
      if (!p) return;
      const allow = (p.choice && p.choice.opts || []).map(o => o.id);
      Object.keys(c.variants[preId]).forEach(optId => {
        ok(tag + '.variantOpt.' + preId + '.' + optId, allow.indexOf(optId) >= 0, optId);
        const beats = c.variants[preId][optId];
        ok(tag + '.variantBeats.' + preId + '.' + optId,
          Array.isArray(beats) && beats.length >= 1);
      });
    });
    if (ci > 0) ok(tag + '.hasVariant', Object.keys(c.variants || {}).length >= 1);
  });
});

/* ---- 2. 新写文案禁令（覆盖表不在剧本流里，单独验 value） ---- */
const HARD = [
  { k:'colon', re:/[：:]/ }, { k:'dash', re:/[—–]/ },
  { k:'flip', re:/不是[^，。！？]{0,24}而是|并非[^，。！？]{0,24}而是|不在于[^，。！？]{0,24}而在于|与其说[^，。！？]{0,24}不如说|不只[^，。！？]{0,24}还|看似[^，。！？]{0,24}实则|表面[^，。！？]{0,24}实际/ },
  { k:'filler', re:/不丢|说白了|说穿了|先说结论/ },
  { k:'insight', re:/更微妙的是|还有一层|只说对了一半|值得注意的是|需要指出的是|从某种意义上说/ },
  { k:'biz', re:/赋能|抓手|闭环|沉淀|链路|底层逻辑|价值主张|全方位|深度融合|持续赋能/ },
  { k:'pomp', re:/彰显|诠释|见证着|承载着|象征着|勾勒|编织|谱写|华章|新篇章|不仅仅是/ },
  { k:'summary', re:/^这就是|^或许，|^也许，|^终究|^说到底/ },
  { k:'leak', re:/触发条件|五十|九十五|仓鼠|乐天|枫树满格|数到|还有 N 位/ },
  { k:'nanamiBan', re:/绝望|贾巴沃克岛|学级裁判/ }
];
let strCount = 0;
const bad = [];
function scan(v, from){
  allStrings(v, s => {
    strCount++;
    HARD.forEach(r => { if (r.re.test(s)) bad.push({ from, k:r.k, s:s.slice(0,60) }); });
  });
}
scan({ ch:CH, texts:D.FX49_TEXTS, street:D.FX49_STREET }, 'chapter');
Object.keys(D.FX49_REWRITES || {}).forEach(k => { strCount++; });
Object.keys(D.FX49_REWRITES || {}).forEach(k => {
  const v = D.FX49_REWRITES[k];
  strCount++;
  HARD.forEach(r => { if (r.re.test(v)) bad.push({ from:'rewrite.value', k:r.k, s:v.slice(0,60) }); });
});
ok('newTextClean', bad.length === 0, bad.slice(0, 8));
out.stat.strings = strCount;
out.stat.textViolations = bad.length;

/* ---- 3. 覆盖表原句确实在既有源码里 ---- */
const OLD = ['js/data34.js','js/data7.js','js/data48.js']
  .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n')
  /* 源码里 bio 这类长串是分段拼接的，合并成连续文本再核对 */
  .replace(/'\s*\+\s*'/g, '');
const missingKeys = Object.keys(D.FX49_REWRITES || {}).filter(k => OLD.indexOf(k) < 0);
ok('rewriteKeysFound', missingKeys.length === 0, missingKeys.slice(0, 5));
out.stat.rewrites = Object.keys(D.FX49_REWRITES || {}).length;

/* ---- 4. 立绘文件存在 ---- */
const missingPt = Object.keys(PORTRAITS).filter(k => {
  const f = path.join(ROOT, 'assets/portraits', PORTRAITS[k]);
  return !fs.existsSync(f);
});
ok('portraitsExist', missingPt.length === 0, missingPt);
out.stat.portraits = Object.keys(PORTRAITS).length;

/* ---- 5. 说话人在声音柱里 ---- */
const speakers = {};
Object.keys(CH || {}).forEach(chain => CH[chain].forEach(c => {
  (c.beats || []).forEach(b => { if (b.w) speakers[b.w] = 1; });
  ((c.choice || {}).opts || []).forEach(o => (o.after || []).forEach(b => { if (b.w) speakers[b.w] = 1; }));
}));
out.stat.speakers = Object.keys(speakers);
ok('speakersKnown', Object.keys(speakers).every(w => !!WHO[w]), Object.keys(speakers));
/* 七海链只用七海与日向，不串其它角色 */
const nSpeak = {};
(CH.nanami || []).forEach(c => {
  (c.beats || []).forEach(b => { if (b.w) nSpeak[b.w] = 1; });
  ((c.choice || {}).opts || []).forEach(o => (o.after || []).forEach(b => { if (b.w) nSpeak[b.w] = 1; }));
});
ok('nanamiSpeakers', Object.keys(nSpeak).every(w => w === '七海' || w === '日向'),
  Object.keys(nSpeak));

out.stat.totalBeats = Object.keys(CH || {}).reduce((s,chain) =>
  s + CH[chain].reduce((n,c) => n + (c.beats||[]).length +
    ((c.choice||{}).opts||[]).reduce((m,o)=>m+(o.after||[]).length,0), 0), 0);
out.stat.totalChoices = Object.keys(CH || {}).reduce((s,chain) =>
  s + CH[chain].reduce((n,c) => n + (((c.choice||{}).opts)||[]).length, 0), 0);

console.log(JSON.stringify(out, null, 2));
console.log('PROBE=' + (out.fail.length ? 'FAIL' : 'PASS') + ' FAIL=' + out.fail.length);
process.exit(out.fail.length ? 1 : 0);
