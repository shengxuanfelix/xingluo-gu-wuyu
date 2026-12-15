/* _abyss_curve.js —— 深渊难度曲线批量模拟（纯 Node + vm，不启动 Electron）
   用法：node test/_abyss_curve.js
   目标曲线：进阶 0 约 70–90%，进阶 10 约 35–60%，进阶 20 约 8–25%，且单调不回升。 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.join(__dirname, '..');
const ctx = { console: console, Math: Math, Object: Object, Array: Array,
  Number: Number, String: String, JSON: JSON, isFinite: isFinite };
vm.createContext(ctx);
vm.runInContext('var DATA = {};', ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/data26.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/world26.js'), 'utf8'), ctx);
const F = ctx.FX30;
if (!F) throw new Error('FX30 未加载');

const SEEDS = [3, 11, 29, 57, 101];
const RUNS = 400;
const rows = [];
for (let a = 0; a <= 20; a++){
  let sum = 0, turns = 0;
  SEEDS.forEach(sd => { const r = F.simulate(a, RUNS, sd); sum += r.rate; turns += r.avgTurns; });
  rows.push({ asc:a, rate:Math.round(sum / SEEDS.length * 10) / 10,
    turns:Math.round(turns / SEEDS.length * 10) / 10 });
}

console.log('进阶  通关率   平均回合数');
rows.forEach(r => console.log(
  String(r.asc).padStart(3) + '   ' + String(r.rate).padStart(6) + '%   ' + r.turns));

/* 质量门：单调性 + 三个锚点区间 */
let fails = [];
const at = a => rows[a].rate;
if (at(0) < 70 || at(0) > 92) fails.push('asc0=' + at(0) + '% 期望 70~92');
if (at(10) < 32 || at(10) > 62) fails.push('asc10=' + at(10) + '% 期望 32~62');
if (at(20) < 6 || at(20) > 28) fails.push('asc20=' + at(20) + '% 期望 6~28');
for (let a = 1; a <= 20; a++){
  if (rows[a].rate > rows[a-1].rate + 6)
    fails.push('asc' + a + ' 回升过多：' + rows[a-1].rate + ' → ' + rows[a].rate);
}
console.log('\nCURVE ' + (fails.length ? 'FAIL' : 'PASS') +
  (fails.length ? '\n  ' + fails.join('\n  ') : '') +
  '\n  samples=' + (SEEDS.length * RUNS * 21) + ' 局');
process.exit(fails.length ? 1 : 0);
