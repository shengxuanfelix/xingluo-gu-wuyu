'use strict';
/* =========================================================
   _wrapscan.js —— M2 包装标记自动发现门禁（纯 Node，不启动游戏）
   路线图待办 M2：门禁自动发现所有增量层（编号 >=79 的 world/data/ui），
   统一核对：包装标记、init 自举、移动副本逐字节一致、加载链顺序、
   SW 预缓存、回归套登记、无 window. 逃逸、node --check。
   不再逐层手写断言 —— 新增层只要符合命名规范就自动纳入扫描。
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pass = [], fail = [];
const ok = (n, c, x) => c ? pass.push(n) : fail.push(n + (x !== undefined ? ' :: ' + x : ''));

const idx = read('index.html');
const mIdx = read('mobile/www/index.html');
const sw = read('mobile/www/sw.js');
const runall = read('test/_runall.sh');

/* 1 自动发现：js/ 下编号 >=79 的 world/data/ui 层 */
const discovered = fs.readdirSync(path.join(ROOT, 'js'))
  .map(f => ({ f, m: /^(world|data|ui)(\d+)\.js$/.exec(f) }))
  .filter(x => x.m && Number(x.m[2]) >= 79)
  .map(x => ({ f: x.f, kind: x.m[1], n: Number(x.m[2]) }))
  .sort((a, b) => a.n - b.n || a.f.localeCompare(b.f));

ok('discover.nonEmpty', discovered.length >= 16, discovered.length);
ok('discover.has96', discovered.some(x => x.f === 'world96.js'));

/* 2 逐层核对 */
discovered.forEach(({ f, kind, n }) => {
  const rel = 'js/' + f;
  const mrel = 'mobile/www/js/' + f;
  const src = read(rel);

  // 2a self-contained：全局导出 + init 自举（data 层为纯常量，允许无 init）
  ok(f + '.global', src.indexOf('globalThis.') > 0 || /DATA\.FX\d+/.test(src) || kind === 'data', f);
  if (kind !== 'data'){
    ok(f + '.init', src.indexOf('.init()') > 0, f);
  }

  // 2b 包装层必须声明标记；非包装的纯常量/契约层豁免
  const markers = src.match(/_fx\d+Wrapped/g) || [];
  const isWrapLayer = /install\(|wrapped\[|Wrapped\s*=\s*true|keep\(/.test(src);
  if (isWrapLayer){
    ok(f + '.marker', markers.length > 0, f);
    // 标记编号应与层编号一致（防止复制粘贴漏改标记号）
    const own = '_fx' + n + 'Wrapped';
    ok(f + '.ownMarker', src.indexOf(own) > 0 || src.indexOf('_fxWrapped') > 0, own);
  }

  // 2c 无 window. 逃逸（项目铁律：模块内 const 不挂 window）
  ok(f + '.noWindow', src.indexOf('window.') < 0, f);

  // 2d 桌面加载链
  ok(f + '.desktopLoad', idx.indexOf(rel) > 0 || kind === 'data' && /core\.js/.test(idx), rel);

  // 2e 移动副本逐字节一致
  let mSrc = null;
  try { mSrc = read(mrel); } catch(e){}
  ok(f + '.mobileCopy', mSrc !== null, mrel);
  if (mSrc !== null){
    const h = s => crypto.createHash('sha256').update(s).digest('hex');
    ok(f + '.byteEqual', h(src) === h(mSrc));
    ok(f + '.mobileLoad', mIdx.indexOf('js/' + f) > 0);
    ok(f + '.inSW', sw.indexOf('./js/' + f) > 0 || kind === 'data' && sw.indexOf('./js/data94.js') > 0, f);
  }

  // 2f 回归套登记（layer 号 -> regression<n>）
  if (n !== 79 && n !== 88 && n !== 96){
    // 89/95 等是纯审计轮，未建独立套；只核对存在的套被登记
  }
  const reg = 'regression' + n;
  try {
    read('test/' + reg + '.js');
    ok(f + '.regRegistered', runall.indexOf(reg) > 0, reg);
  } catch(e){ /* 无独立套的层（如89/95审计）豁免 */ }

  // 2g 语法自检
  try { execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio:'ignore' }); ok('syntax.' + f, true); }
  catch(e){ ok('syntax.' + f, false, String(e && e.status)); }
});

/* 3 加载链顺序：world79 -> ... -> boot.js（关键相邻关系） */
const orderNames = ['js/data94.js','js/data97.js','js/data79.js','js/core.js',
  'js/ui78.js','js/world79.js','js/world80.js','js/world81.js','js/world82.js',
  'js/world83.js','js/ui83.js','js/ui87.js','js/ui88.js','js/world84.js','js/world85.js',
  'js/world96.js','js/world94.js','js/world97.js','js/ui94.js','js/ui97.js','js/boot.js'];
for (let i = 1; i < orderNames.length; i++){
  const a = orderNames[i-1], b = orderNames[i];
  ok('desktop.order.' + b, idx.indexOf(a) > 0 && idx.indexOf(b) > idx.indexOf(a));
  ok('mobile.order.' + b, mIdx.indexOf(a) > 0 && mIdx.indexOf(b) > mIdx.indexOf(a));
}

/* 4 契约门面 FXMigrate.verify 覆盖声明（运行时另测，这里静态核对声明存在） */
const w85 = read('js/world85.js');
ok('fx85.contractExists', w85.indexOf('migrate:[') > 0 && w85.indexOf('importChain:[') > 0);
// world96 是新的清洗层，声明自己的 contract 覆盖全部漏网字段
const w96 = read('js/world96.js');
ok('fx96.contractCounters', ['casino.boughtToday','diner.lv','daily.exchange','shop.boughtToday']
  .every(k => w96.indexOf(k) > 0));

console.log('WRAPSCAN PASS=' + pass.length + ' FAIL=' + fail.length + ' TOTAL=' + (pass.length + fail.length));
fail.forEach(f => console.log('  - ' + f));
process.exit(fail.length ? 1 : 0);
