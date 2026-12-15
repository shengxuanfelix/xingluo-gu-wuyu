/* _bumpver.js —— 版本号连锁升级（按行条件替换，避免 shell 单引号截断）
   用法：node test/_bumpver.js <旧版本> <新版本> <旧FX标签> <新FX标签>
   只改：package.json / package-lock.json / index.html 两处 / ui12.js 两处 /
        test 里含 ok( 的版本断言行。
   绝不改：历史模块常量（DATA.FX2x_VERSION / FX2x.version）、文件头注释、
        历史说明注释、各版更新文档。 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const [OV, NV, OF, NF] = process.argv.slice(2);
if (!OV || !NV || !OF || !NF){ console.log('ARGS NEEDED'); process.exit(1); }
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const wr = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
let changed = 0;

/* ---- package.json ---- */
{
  const p = JSON.parse(rd('package.json'));
  p.version = NV;
  if (p.description) p.description = p.description.split(OF).join(NF);
  if (p.build && p.build.nsis && p.build.nsis.artifactName)
    p.build.nsis.artifactName = p.build.nsis.artifactName.split(OF).join(NF);
  if (p.build && p.build.portable && p.build.portable.artifactName)
    p.build.portable.artifactName = p.build.portable.artifactName.split(OF).join(NF);
  wr('package.json', JSON.stringify(p, null, 2) + '\n');
  changed++;
}
/* ---- package-lock.json：只动两处，依赖树原样 ---- */
{
  const l = JSON.parse(rd('package-lock.json'));
  l.version = NV;
  if (l.packages && l.packages['']) l.packages[''].version = NV;
  wr('package-lock.json', JSON.stringify(l, null, 2) + '\n');
  changed++;
}
/* ---- index.html：只动 ver-chip / help-ver ---- */
{
  const lines = rd('index.html').split('\n').map(line => {
    if (/ver-chip|help-ver/.test(line)) return line.split(OF).join(NF);
    return line;
  });
  wr('index.html', lines.join('\n'));
  changed++;
}
/* ---- ui12.js：头上的版本小标 ---- */
{
  const lines = rd('js/ui12.js').split('\n').map(line => {
    if (line.indexOf(OF) >= 0 && /sh-v|hd-chip/.test(line)) return line.split(OF).join(NF);
    return line;
  });
  wr('js/ui12.js', lines.join('\n'));
  changed++;
}
/* ---- 测试：根治连续多版的历史断言误改 ----
   规则（BUMP-KEEP 标记法）：
   - 历史回归的版本锁断言（reg70..74 的 out.version === '7.x.0'）已打
     /* BUMP-KEEP *\/ 标记，任何 bump 都跳过 → 根治连续四版的误改。
   - 当前版本显示断言（verChip / helpVer / package version 等）无标记，
     正常跟随新版本 —— 这些必须跟随，否则 bump 后会红。
   - 另按行内容豁免：含 FXxx_VERSION / FXxx.version 的行跳过（双保险）。
*/
{
  const files = fs.readdirSync(path.join(ROOT, 'test'))
    .filter(f => /^(regression\d+|_pkgcheck\d+)\.js$/.test(f));
  files.forEach(f => {
    const p = path.join(ROOT, 'test', f);
    const src = fs.readFileSync(p, 'utf8');
    let n = 0;
    const out = src.split('\n').map(line => {
      if (line.indexOf('ok(') < 0) return line;
      if (line.indexOf('BUMP-KEEP') >= 0) return line;
      if (/FX\d+_VERSION|FX\d+\.version/.test(line)) return line;
      let x = line;
      if (x.indexOf(OV) >= 0){ x = x.split(OV).join(NV); n++; }
      if (x.indexOf(OF) >= 0){ x = x.split(OF).join(NF); n++; }
      return x;
    });
    if (n){ fs.writeFileSync(p, out.join('\n')); changed++; console.log('  ' + f + '  ' + n + ' 行'); }
  });
}
console.log('BUMP ' + OV + ' -> ' + NV + ' / ' + OF + ' -> ' + NF + ' / 文件 ' + changed);
