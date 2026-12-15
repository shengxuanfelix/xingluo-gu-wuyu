/* =========================================================
   _artifacts40.js —— 双端产物字节级核对（Node 直接跑）
   1) asar 里全部增量层文件与工程源字节一致
   2) APK 的 assets/www 里同样字节一致
   3) NSIS / APK 均存在且体积合理，无 portable
   版本目录与产物名一律从 package.json 推导，别写死。
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const asar = require('@electron/asar');
const ROOT = path.join(__dirname, '..');
const VER = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const TAG = 'FX' + String(VER).split('.').slice(0, 2).join('.');
const BUILD = 'build-' + TAG;
const ASAR = path.join(ROOT, BUILD, 'win-unpacked', 'resources', 'app.asar');
const APK = path.join(ROOT, 'output', '星洛谷狂想曲-' + TAG + '-Android.apk');
const EXE = path.join(ROOT, BUILD, '星洛谷狂想曲-' + TAG + '-安装包.exe');

const pass = [], fail = [];
const ok = (n, v, x) => { if (v) pass.push(n); else fail.push(n + (x !== undefined ? ' :: ' + JSON.stringify(x) : '')); };

ok('A.exe', fs.existsSync(EXE) && fs.statSync(EXE).size > 90e6, fs.existsSync(EXE) ? fs.statSync(EXE).size : 'missing');
ok('A.apk', fs.existsSync(APK) && fs.statSync(APK).size > 10e6, fs.existsSync(APK) ? fs.statSync(APK).size : 'missing');
ok('A.asar', fs.existsSync(ASAR), ASAR);
const buildDir = fs.existsSync(path.join(ROOT, BUILD)) ? fs.readdirSync(path.join(ROOT, BUILD)) : [];
ok('A.noPortable', !buildDir.some(f => /portable/i.test(f)), buildDir.filter(f => /portable/i.test(f)));

/* asar：extractAll 到临时目录后逐字节比 */
const FILES = [
  'js/data40.js', 'js/world40.js', 'js/ui40.js', 'style40.css',
  'js/data41.js', 'js/world41.js', 'js/ui41.js', 'style41.css',
  'js/data44.js', 'js/world44.js', 'js/ui44.js', 'style44.css',
  'js/data45.js', 'js/world45.js', 'js/ui45.js', 'style45.css',
  'js/data46.js', 'js/world46.js', 'js/ui46.js', 'style46.css',
  'js/data47.js', 'js/world47.js', 'js/ui47.js', 'style47.css',
  'js/data48.js', 'js/world48.js', 'js/ui48.js', 'style48.css',
  'js/data49.js', 'js/world49.js', 'js/ui49.js', 'style49.css',
  'js/data50.js', 'js/world50.js', 'js/ui50.js', 'style50.css',
  'js/data51.js', 'js/world51.js', 'js/ui51.js', 'style51.css',
  'js/data53.js', 'js/world53.js', 'js/ui53.js', 'style53.css',
  'js/data54.js', 'js/world54.js', 'js/ui54.js', 'style54.css',
  'js/data55.js', 'js/world55.js', 'js/ui55.js', 'style55.css',
  'js/data56.js', 'js/world56.js', 'js/ui56.js', 'style56.css',
  'js/data57.js', 'js/world57.js', 'js/ui57.js', 'style57.css',
  'js/data58.js', 'js/world58.js', 'js/ui58.js', 'style58.css',
  'js/data59.js', 'js/world59.js',
  'js/data60.js', 'js/ui60.js', 'style60.css',
  'js/data61.js', 'js/ui61.js', 'style61.css',
  'js/data62.js', 'style62.css',
  'js/data63.js', 'js/ui63.js',
  'js/data64.js', 'js/world64.js', 'js/ui64.js',
  'js/data65.js', 'js/world65.js', 'js/ui65.js', 'style65.css',
  'js/data66.js', 'js/world66.js', 'js/ui66.js', 'style66.css',
  'js/data67.js', 'js/world67.js', 'js/ui67.js',
  'js/data68.js', 'js/ui68.js', 'style68.css',
  'js/data69.js',
  'js/data70.js', 'js/world70.js', 'js/ui70.js',
  'js/data71.js', 'js/world71.js', 'js/ui71.js', 'style71.css',
  'js/data72.js', 'js/world72.js', 'js/ui72.js', 'style72.css',
  'js/data73.js', 'js/world73.js', 'js/ui73.js', 'style73.css',
  'js/data74.js', 'js/world74.js', 'js/ui74.js', 'style74.css',
  'js/data75.js', 'js/world75.js', 'js/ui75.js',
  'js/data76.js', 'js/world76.js', 'js/ui76.js',
  'js/data77.js', 'js/world77.js',
  'js/data78.js', 'js/world78.js', 'js/ui78.js',
  /* FX7.9 汇总层 + 未打包增量层 world79~94 / data83,94,79 / ui83,87,88,94 */
  'js/world79.js', 'js/world80.js', 'js/world81.js', 'js/world82.js',
  'js/world83.js', 'js/world84.js', 'js/world85.js', 'js/world94.js',
  'js/data83.js', 'js/data94.js', 'js/data79.js',
  'js/ui83.js', 'js/ui87.js', 'js/ui88.js', 'js/ui94.js',
  /* FX8.0 未打包增量层：world96/97/101/102 / ui97/100 / data97/103 / style98~100 */
  'js/world96.js', 'js/world97.js', 'js/world101.js', 'js/world102.js', 'js/world103.js',
  'js/ui97.js', 'js/ui100.js', 'js/data97.js', 'js/data103.js',
  'style98.css', 'style99.css', 'style100.css',
  'js/data56b.js', 'js/data56b2.js', 'js/data56b3.js',
  'js/data57b.js', 'js/data57b2.js'
];
const KEYS = FILES.map(f => 'assets/www/' + f);
let asarOk = 0, apkOk = 0;
try {
  const tmp = path.join(ROOT, 'test', '_asar40_tmp');
  asar.extractAll(ASAR, tmp);
  FILES.forEach(f => {
    const a = fs.readFileSync(path.join(tmp, f));
    const b = fs.readFileSync(path.join(ROOT, f));
    const same = a.equals(b);
    ok('asar.' + f, same, same ? undefined : [a.length, b.length]);
    if (same) asarOk++;
  });
  const ih = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8');
  const groups = {
    index40:['data40.js','world40.js','ui40.js','style40.css'],
    index41:['data41.js','world41.js','ui41.js','style41.css'],
    index44:['data44.js','world44.js','ui44.js','style44.css'],
    index45:['data45.js','world45.js','ui45.js','style45.css'],
    index46:['data46.js','world46.js','ui46.js','style46.css'],
    index47:['data47.js','world47.js','ui47.js','style47.css'],
    index48:['data48.js','world48.js','ui48.js','style48.css'],
    index49:['data49.js','world49.js','ui49.js','style49.css'],
    index50:['data50.js','world50.js','ui50.js','style50.css'],
    index51:['data51.js','world51.js','ui51.js','style51.css'],
    index53:['data53.js','world53.js','ui53.js','style53.css'],
    index54:['data54.js','world54.js','ui54.js','style54.css'],
    index55:['data55.js','world55.js','ui55.js','style55.css'],
    index56:['data56.js','world56.js','ui56.js','style56.css'],
    index57:['data57.js','world57.js','ui57.js','style57.css'],
    index58:['data58.js','world58.js','ui58.js','style58.css'],
    index59:['data59.js','world59.js'],
    index60:['data60.js','ui60.js','style60.css'],
    index61:['data61.js','ui61.js','style61.css'],
    index62:['data62.js','style62.css'],
    index63:['data63.js','ui63.js'],
    index64:['data64.js','world64.js','ui64.js'],
    index65:['data65.js','world65.js','ui65.js','style65.css'],
    index66:['data66.js','world66.js','ui66.js','style66.css'],
    index67:['data67.js','world67.js','ui67.js'],
    index68:['data68.js','ui68.js','style68.css'],
    index69:['data69.js'],
    index70:['data70.js','world70.js','ui70.js'],
    index71:['data71.js','world71.js','ui71.js','style71.css'],
    index72:['data72.js','world72.js','ui72.js','style72.css'],
    index73:['data73.js','world73.js','ui73.js','style73.css'],
    index74:['data74.js','world74.js','ui74.js','style74.css'],
    index75:['data75.js','world75.js','ui75.js'],
    index76:['data76.js','world76.js','ui76.js'],
    index77:['data77.js','world77.js'],
    index78:['data78.js','world78.js','ui78.js'],
    index79:['data79.js','world79.js','world80.js','world81.js','world82.js','world83.js','world84.js','world85.js','world94.js','data83.js','data94.js','ui83.js','ui87.js','ui88.js','ui94.js'],
    index103:['data103.js','data97.js','world96.js','world97.js','world101.js','world102.js','world103.js','ui97.js','ui100.js','style98.css','style99.css','style100.css'],
    story56:['data56b.js','data56b2.js','data56b3.js'],
    story57:['data57b.js','data57b2.js']
  };
  Object.keys(groups).forEach(k => ok('asar.' + k, groups[k].every(x => ih.indexOf(x) >= 0)));
  ok('asar.order54', ih.lastIndexOf('style54.css') > ih.lastIndexOf('style53.css') &&
    ih.indexOf('js/ui54.js') > ih.indexOf('js/ui53.js') &&
    ih.indexOf('js/ui54.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data54.js') < ih.indexOf('js/core.js'));
  ok('asar.order57', ih.lastIndexOf('style57.css') > ih.lastIndexOf('style56.css') &&
    ih.indexOf('js/data57.js') > ih.indexOf('js/data56.js') &&
    ih.indexOf('js/data57.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/data57b2.js') > ih.indexOf('js/data57b.js') &&
    ih.indexOf('js/world57.js') > ih.indexOf('js/world56.js') &&
    ih.indexOf('js/ui57.js') > ih.indexOf('js/ui56.js') &&
    ih.indexOf('js/ui57.js') < ih.indexOf('js/boot.js'));
  ok('asar.order58', ih.lastIndexOf('style58.css') > ih.lastIndexOf('style57.css') &&
    ih.indexOf('js/data58.js') > ih.indexOf('js/data57b2.js') &&
    ih.indexOf('js/data58.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world58.js') > ih.indexOf('js/world57.js') &&
    ih.indexOf('js/ui58.js') > ih.indexOf('js/ui57.js') &&
    ih.indexOf('js/ui58.js') < ih.indexOf('js/boot.js'));
  ok('asar.order59', ih.indexOf('js/data59.js') > ih.indexOf('js/data58.js') &&
    ih.indexOf('js/data59.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world59.js') > ih.indexOf('js/world58.js') &&
    ih.indexOf('js/world59.js') < ih.indexOf('js/ui46.js'));
  ok('asar.order60', ih.lastIndexOf('style60.css') > ih.lastIndexOf('style58.css') &&
    ih.indexOf('js/data60.js') > ih.indexOf('js/data59.js') &&
    ih.indexOf('js/data60.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/ui60.js') > ih.indexOf('js/ui58.js') &&
    ih.indexOf('js/ui60.js') < ih.indexOf('js/boot.js'));
  ok('asar.order61', ih.lastIndexOf('style61.css') > ih.lastIndexOf('style60.css') &&
    ih.indexOf('js/data61.js') > ih.indexOf('js/data60.js') &&
    ih.indexOf('js/data61.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/ui61.js') > ih.indexOf('js/ui60.js') &&
    ih.indexOf('js/ui61.js') < ih.indexOf('js/boot.js'));
  ok('asar.order62', ih.lastIndexOf('style62.css') > ih.lastIndexOf('style61.css') &&
    ih.indexOf('js/data62.js') > ih.indexOf('js/data61.js') &&
    ih.indexOf('js/data62.js') < ih.indexOf('js/core.js'));
  ok('asar.order63', ih.indexOf('js/data63.js') > ih.indexOf('js/data62.js') &&
    ih.indexOf('js/data63.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/ui63.js') > ih.indexOf('js/ui57.js') &&
    ih.indexOf('js/ui63.js') < ih.indexOf('js/boot.js'));
  ok('asar.order64', ih.indexOf('js/data64.js') > ih.indexOf('js/data63.js') &&
    ih.indexOf('js/data64.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world64.js') > ih.indexOf('js/world59.js') &&
    ih.indexOf('js/ui64.js') > ih.indexOf('js/ui63.js') &&
    ih.indexOf('js/ui64.js') < ih.indexOf('js/boot.js'));
  ok('asar.order65', ih.indexOf('js/data65.js') > ih.indexOf('js/data64.js') &&
    ih.indexOf('js/data65.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world65.js') > ih.indexOf('js/world64.js') &&
    ih.indexOf('js/ui65.js') > ih.indexOf('js/ui64.js') &&
    ih.indexOf('js/ui65.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style65.css') > ih.lastIndexOf('style62.css'));
  ok('asar.order66', ih.indexOf('js/data66.js') > ih.indexOf('js/data65.js') &&
    ih.indexOf('js/data66.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world66.js') > ih.indexOf('js/world65.js') &&
    ih.indexOf('js/ui66.js') > ih.indexOf('js/ui65.js') &&
    ih.indexOf('js/ui66.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style66.css') > ih.lastIndexOf('style65.css'));
  ok('asar.order67', ih.indexOf('js/data67.js') > ih.indexOf('js/data66.js') &&
    ih.indexOf('js/data67.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world67.js') > ih.indexOf('js/world66.js') &&
    ih.indexOf('js/ui67.js') > ih.indexOf('js/ui66.js') &&
    ih.indexOf('js/ui67.js') < ih.indexOf('js/boot.js'));
  ok('asar.order68', ih.indexOf('js/data68.js') > ih.indexOf('js/data67.js') &&
    ih.indexOf('js/data68.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/ui68.js') > ih.indexOf('js/ui67.js') &&
    ih.indexOf('js/ui68.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style68.css') > ih.lastIndexOf('style66.css'));
  ok('asar.order69', ih.indexOf('js/data69.js') > ih.indexOf('js/data68.js') &&
    ih.indexOf('js/data69.js') < ih.indexOf('js/core.js'));
  ok('asar.order70', ih.indexOf('js/data70.js') > ih.indexOf('js/data69.js') &&
    ih.indexOf('js/data70.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world70.js') > ih.indexOf('js/world67.js') &&
    ih.indexOf('js/ui70.js') > ih.indexOf('js/ui68.js') &&
    ih.indexOf('js/ui70.js') < ih.indexOf('js/boot.js'));
  ok('asar.order71', ih.indexOf('js/data71.js') > ih.indexOf('js/data70.js') &&
    ih.indexOf('js/data71.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world71.js') > ih.indexOf('js/world70.js') &&
    ih.indexOf('js/ui71.js') > ih.indexOf('js/ui70.js') &&
    ih.indexOf('js/ui71.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style71.css') > ih.lastIndexOf('style68.css'));
  ok('asar.order72', ih.indexOf('js/data72.js') > ih.indexOf('js/data71.js') &&
    ih.indexOf('js/data72.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world72.js') > ih.indexOf('js/world71.js') &&
    ih.indexOf('js/ui72.js') > ih.indexOf('js/ui71.js') &&
    ih.indexOf('js/ui72.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style72.css') > ih.lastIndexOf('style71.css'));
  ok('asar.order73', ih.indexOf('js/data73.js') > ih.indexOf('js/data72.js') &&
    ih.indexOf('js/data73.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world73.js') > ih.indexOf('js/world72.js') &&
    ih.indexOf('js/ui73.js') > ih.indexOf('js/ui72.js') &&
    ih.indexOf('js/ui73.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style73.css') > ih.lastIndexOf('style72.css'));
  ok('asar.order74', ih.indexOf('js/data74.js') > ih.indexOf('js/data73.js') &&
    ih.indexOf('js/data74.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world74.js') > ih.indexOf('js/world73.js') &&
    ih.indexOf('js/ui74.js') > ih.indexOf('js/ui73.js') &&
    ih.indexOf('js/ui74.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style74.css') > ih.lastIndexOf('style73.css'));
  ok('asar.order75', ih.indexOf('js/data75.js') > ih.indexOf('js/data74.js') &&
    ih.indexOf('js/data75.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world75.js') > ih.indexOf('js/world74.js') &&
    ih.indexOf('js/ui75.js') > ih.indexOf('js/ui74.js') &&
    ih.indexOf('js/ui75.js') < ih.indexOf('js/boot.js'));
  ok('asar.order76', ih.indexOf('js/data76.js') > ih.indexOf('js/data75.js') &&
    ih.indexOf('js/data76.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world76.js') > ih.indexOf('js/world75.js') &&
    ih.indexOf('js/ui76.js') > ih.indexOf('js/ui75.js') &&
    ih.indexOf('js/ui76.js') < ih.indexOf('js/boot.js'));
  ok('asar.order77', ih.indexOf('js/data77.js') > ih.indexOf('js/data76.js') &&
    ih.indexOf('js/data77.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world77.js') > ih.indexOf('js/world76.js') &&
    ih.indexOf('js/world77.js') < ih.indexOf('js/ui46.js'));
  ok('asar.order78', ih.indexOf('js/data78.js') > ih.indexOf('js/data77.js') &&
    ih.indexOf('js/data78.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world78.js') > ih.indexOf('js/world77.js') &&
    ih.indexOf('js/ui78.js') > ih.indexOf('js/ui76.js') &&
    ih.indexOf('js/ui78.js') < ih.indexOf('js/boot.js'));
  ok('asar.order79', ih.indexOf('js/data79.js') > ih.indexOf('js/data94.js') &&
    ih.indexOf('js/data79.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world79.js') < ih.indexOf('js/world80.js') &&
    ih.indexOf('js/world85.js') < ih.indexOf('js/world94.js') &&
    ih.indexOf('js/world94.js') < ih.indexOf('js/ui94.js') &&
    ih.indexOf('js/ui94.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/ui83.js') > ih.indexOf('js/world83.js') &&
    ih.indexOf('js/ui88.js') > ih.indexOf('js/ui87.js'));
  ok('asar.order103', ih.indexOf('js/data103.js') > ih.indexOf('js/data97.js') &&
    ih.indexOf('js/data103.js') < ih.indexOf('js/core.js') &&
    ih.indexOf('js/world96.js') < ih.indexOf('js/world101.js') &&
    ih.indexOf('js/world101.js') < ih.indexOf('js/world102.js') &&
    ih.indexOf('js/world102.js') < ih.indexOf('js/world103.js') &&
    ih.indexOf('js/world103.js') < ih.indexOf('js/world97.js') &&
    ih.indexOf('js/ui97.js') < ih.indexOf('js/ui100.js') &&
    ih.indexOf('js/ui100.js') < ih.indexOf('js/boot.js') &&
    ih.lastIndexOf('style100.css') > ih.lastIndexOf('style99.css') &&
    ih.lastIndexOf('style99.css') > ih.lastIndexOf('style98.css'));
  ok('asar.order53', ih.lastIndexOf('style53.css') > ih.lastIndexOf('style51.css') &&
    ih.indexOf('js/ui53.js') > ih.indexOf('js/ui51.js') &&
    ih.indexOf('js/ui53.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data53.js') < ih.indexOf('js/core.js'));
  ok('asar.order51', ih.lastIndexOf('style51.css') > ih.lastIndexOf('style50.css') &&
    ih.indexOf('js/ui51.js') > ih.indexOf('js/ui50.js') &&
    ih.indexOf('js/ui51.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data51.js') < ih.indexOf('js/core.js'));
  ok('asar.order50', ih.lastIndexOf('style50.css') > ih.lastIndexOf('style49.css') &&
    ih.indexOf('js/ui50.js') > ih.indexOf('js/ui49.js') &&
    ih.indexOf('js/ui50.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data50.js') < ih.indexOf('js/core.js'));
  ok('asar.order49', ih.lastIndexOf('style49.css') > ih.lastIndexOf('style48.css') &&
    ih.indexOf('js/ui49.js') > ih.indexOf('js/ui48.js') &&
    ih.indexOf('js/ui49.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data49.js') < ih.indexOf('js/core.js'));
  ok('asar.order48', ih.lastIndexOf('style48.css') > ih.lastIndexOf('style47.css') &&
    ih.indexOf('js/ui48.js') > ih.indexOf('js/ui47.js') &&
    ih.indexOf('js/ui48.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data48.js') < ih.indexOf('js/core.js'));
  ok('asar.order47', ih.lastIndexOf('style47.css') > ih.lastIndexOf('style46.css') &&
    ih.indexOf('js/ui47.js') > ih.indexOf('js/ui46.js') &&
    ih.indexOf('js/ui47.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data47.js') < ih.indexOf('js/core.js'));
  ok('asar.order46', ih.lastIndexOf('style46.css') > ih.lastIndexOf('style45.css') &&
    ih.indexOf('js/ui46.js') > ih.indexOf('js/ui45.js') &&
    ih.indexOf('js/ui46.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data46.js') < ih.indexOf('js/core.js'));
  ok('asar.order45', ih.lastIndexOf('style45.css') > ih.lastIndexOf('style44.css') &&
    ih.indexOf('js/ui45.js') > ih.indexOf('js/ui44.js') &&
    ih.indexOf('js/ui45.js') < ih.indexOf('js/boot.js') &&
    ih.indexOf('js/data45.js') < ih.indexOf('js/core.js'));
  /* electron-builder 会把 build 段从 asar 内的 package.json 剥掉，
     打包清单改读工程根那一份；版本号仍以 asar 内为准 */
  const srcPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  ok('asar.filesStyle48', (srcPkg.build.files || []).indexOf('style48.css') >= 0);
  ok('asar.filesStyle49', (srcPkg.build.files || []).indexOf('style49.css') >= 0);
  ok('asar.filesStyle47', (srcPkg.build.files || []).indexOf('style47.css') >= 0);
  ok('asar.filesStyle46', (srcPkg.build.files || []).indexOf('style46.css') >= 0);
  ok('asar.filesStyle45', (srcPkg.build.files || []).indexOf('style45.css') >= 0);
  const ipkg = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8'));
  ok('asar.pkgVersion', ipkg.version === VER, ipkg.version);
} catch (e) { ok('asar.extract', false, e.message); }

/* APK：用 python zipfile 读 assets/www 下的文件字节 */
try {
  const { execFileSync } = require('child_process');
  const py = 'import zipfile,sys,json\n' +
    'z=zipfile.ZipFile(r"' + APK.replace(/\\/g, '/') + '")\n' +
    'out={}\n' +
    'for n in ' + JSON.stringify(KEYS) + ':\n' +
    '    try: out[n]=z.read(n).hex()\n' +
    '    except KeyError: out[n]=None\n' +
    'out["__names__"]=[n for n in z.namelist() if n.startswith("assets/www/")]\n' +
    'print(json.dumps(out))\n';
  const res = execFileSync('python', ['-c', py], { encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 });
  const hex = JSON.parse(res);
  FILES.forEach(f => {
    const key = 'assets/www/' + f;
    if (hex[key] === null || hex[key] === undefined){ ok('apk.' + f, false, 'missing'); return; }
    const b = fs.readFileSync(path.join(ROOT, f));
    const same = Buffer.from(hex[key], 'hex').equals(b);
    ok('apk.' + f, same, same ? undefined : [hex[key].length / 2, b.length]);
    if (same) apkOk++;
  });
  /* APK 内 assets/www 必须与 mobile/www 完全一致：既不能缺，也不能留旧文件 */
  const prefix = 'assets/www/';
  const apkSet = new Set((hex['__names__'] || []).map(n => String(n).slice(prefix.length)));
  const srcSet = new Set();
  const walk = (dir, base) => {
    fs.readdirSync(dir, { withFileTypes:true }).forEach(e => {
      const rel = base ? base + '/' + e.name : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), rel);
      else if (e.isFile()) srcSet.add(rel);
    });
  };
  walk(path.join(ROOT, 'mobile', 'www'), '');
  const stale = [...apkSet].filter(n => !srcSet.has(n));
  const missing = [...srcSet].filter(n => !apkSet.has(n));
  ok('apk.noStale', stale.length === 0, stale.slice(0, 8));
  ok('apk.noMissing', missing.length === 0, missing.slice(0, 8));
} catch (e) { ok('apk.read', false, e.message); }

ok('asar.allFiles', asarOk === FILES.length, [asarOk, FILES.length]);
ok('apk.allFiles', apkOk === FILES.length, [apkOk, FILES.length]);

console.log('ARTIFACT40 PASS=' + pass.length + ' FAIL=' + fail.length + ' TOTAL=' + (pass.length + fail.length));
if (fail.length) fail.forEach(f => console.log('  - ' + f));
/* 临时目录清理需显式开启；批量删除可能触发沙盒拦截，默认保留供复核 */
if (process.env.ARTIFACTS_CLEANUP === '1') {
  try { fs.rmSync(path.join(ROOT, 'test', '_asar40_tmp'), { recursive: true, force: true }); } catch (e) {}
}
process.exit(fail.length ? 1 : 0);
