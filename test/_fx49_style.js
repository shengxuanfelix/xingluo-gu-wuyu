/* FX4.9 剧本文案体检
   只查「字符串字面量里的中文」，代码语法冒号与注释不参与。
   硬禁令来自 human-writing，警告项只统计不判失败。
   用法：node test/_fx49_style.js [--json] [--only=data49]
*/
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ONLY = (process.argv.find(a => a.indexOf('--only=') === 0) || '').slice(7);
const AS_JSON = process.argv.indexOf('--json') >= 0;

/* 剧本主要落在这些层。data49 是新增层。 */
const FILES = [
  'js/data34.js', 'js/data39.js', 'js/data7.js', 'js/data10.js',
  'js/data12.js', 'js/data19.js', 'js/data20.js', 'js/data48.js', 'js/data49.js'
];

const HARD = [
  { k: 'colon',      re: /[：:]/,                                     why: '冒号' },
  { k: 'dash',       re: /[—–]/,                                     why: '破折号' },
  { k: 'flip',       re: /不是[^，。！？]{0,24}而是|并非[^，。！？]{0,24}而是|不在于[^，。！？]{0,24}而在于|与其说[^，。！？]{0,24}不如说|不只[^，。！？]{0,24}还|看似[^，。！？]{0,24}实则|表面[^，。！？]{0,24}实际/, why: '翻案句' },
  { k: 'filler',     re: /不丢|说白了|说穿了|先说结论/,               why: '口头填充' },
  { k: 'insight',    re: /更微妙的是|还有一层|只说对了一半|值得注意的是|需要指出的是|从某种意义上说/, why: '洞察路标' },
  { k: 'biz',        re: /赋能|抓手|闭环|沉淀|链路|底层逻辑|价值主张|全方位|深度融合|持续赋能|生态位|颗粒度/, why: '商业黑话' }
];
const WARN = [
  { k: 'pomp',       re: /彰显|诠释|见证着|承载着|象征着|勾勒|编织|谱写|华章|新篇章|不仅仅是|值得一提/, why: '拔高词' },
  { k: 'summary',    re: /^这就是|^或许，|^也许，|^终究|^说到底/,                     why: '总结句' },
  { k: 'parallel3',  re: /、[^，。]{1,8}、[^，。]{1,8}、[^，。]{1,8}/,                why: '三组并列' },
  { k: 'exclaim',    re: /！{2,}|～{2,}/,                                        why: '连用叹号' }
];

function stripComments(src){
  return src.replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}
/* 抓单引号 / 双引号字符串。模板串在剧本层没用到。 */
function strings(src){
  const out = [];
  const re = /'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g;
  let m;
  while ((m = re.exec(src)) !== null){
    const raw = m[1] !== undefined ? m[1] : m[2];
    const line = src.slice(0, m.index).split('\n').length;
    if (/[\u4e00-\u9fa5]/.test(raw)) out.push({ line, s: raw });
  }
  return out;
}

const report = { files: {}, hard: 0, warn: 0, hardRows: [], warnRows: [] };
FILES.forEach(f => {
  if (ONLY && f.indexOf(ONLY) < 0) return;
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const src = stripComments(fs.readFileSync(p, 'utf8'));
  const strs = strings(src);
  const rec = { strings: strs.length, hard: 0, warn: 0, hardRows: [], warnRows: [] };
  strs.forEach(x => {
    HARD.forEach(r => {
      if (r.re.test(x.s)){
        rec.hard++; report.hard++;
        const row = { file:f, line:x.line, kind:r.k, why:r.why, text:x.s.slice(0, 90) };
        rec.hardRows.push(row); report.hardRows.push(row);
      }
    });
    WARN.forEach(r => {
      if (r.re.test(x.s)){
        rec.warn++; report.warn++;
        const row = { file:f, line:x.line, kind:r.k, why:r.why, text:x.s.slice(0, 90) };
        rec.warnRows.push(row); report.warnRows.push(row);
      }
    });
  });
  report.files[f] = rec;
});

if (AS_JSON){ console.log(JSON.stringify(report, null, 2)); process.exit(0); }

console.log('=== FX4.9 剧本文案体检 ===');
Object.keys(report.files).forEach(f => {
  const r = report.files[f];
  console.log(f.padEnd(18) + ' 中文串 ' + String(r.strings).padStart(4) +
    '  硬 ' + String(r.hard).padStart(3) + '  警 ' + String(r.warn).padStart(3));
});
console.log('合计  硬禁令 ' + report.hard + ' / 警告 ' + report.warn);
const byKind = {};
report.hardRows.forEach(r => { byKind[r.why] = (byKind[r.why] || 0) + 1; });
console.log('硬禁令分布  ' + JSON.stringify(byKind));
const GATE = process.argv.indexOf('--gate') >= 0;
const gateRows = report.hardRows.filter(r => r.file.indexOf('data49.js') >= 0);
const byKindWarn = {};
report.warnRows.forEach(r => { byKindWarn[r.why] = (byKindWarn[r.why] || 0) + 1; });
console.log('警告分布  ' + JSON.stringify(byKindWarn));
console.log('--- 硬禁令样本（最多 40 条） ---');
report.hardRows.slice(0, 40).forEach(r =>
  console.log('  ' + r.file + ':' + r.line + ' [' + r.why + '] ' + r.text));
console.log('--- 拔高词 / 总结句明细 ---');
report.warnRows.filter(r => r.kind === 'pomp' || r.kind === 'summary').slice(0, 40).forEach(r =>
  console.log('  ' + r.file + ':' + r.line + ' [' + r.why + '] ' + r.text));
console.log('--- 新层 data49.js ---');
console.log('  硬禁令 ' + gateRows.length + ' 条' + (gateRows.length ? '' : '  (零违规)'));
gateRows.slice(0, 20).forEach(r => console.log('  ' + r.file + ':' + r.line + ' [' + r.why + '] ' + r.text));
if (GATE){
  console.log('GATE=' + (gateRows.length ? 'FAIL' : 'PASS') + ' HARD=' + gateRows.length);
  process.exit(gateRows.length ? 1 : 0);
}
