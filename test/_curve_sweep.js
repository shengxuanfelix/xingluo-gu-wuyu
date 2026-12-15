/* _curve_sweep.js —— 深渊难度曲线批量扫参（纯 Node + vm）
   只做调参探索，不是交付回归；最终参数写回 js/data26.js。
   两个自由度：ascScale（进阶效果整体缩放，决定曲线斜率）与
   baseDps / hurt（玩家侧基准强度，决定曲线整体上下的位置）。 */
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
const D = ctx.DATA, F = ctx.FX30;
const ORIG = JSON.stringify(D.FX30_ASCENSION);

const SEEDS = [3, 11, 29, 57, 101];
const RUNS = Number(process.argv[2] || 120);

function setAscScale(s){
  const a = JSON.parse(ORIG);
  a.forEach(lv => {
    Object.keys(lv.fx || {}).forEach(k => {
      if (typeof lv.fx[k] === 'number') lv.fx[k] = Math.round(lv.fx[k] * s * 10000) / 10000;
    });
  });
  D.FX30_ASCENSION = a;
}
function curve(){
  const rows = [];
  for (let a = 0; a <= 20; a++){
    let sum = 0;
    SEEDS.forEach(sd => { sum += F.simulate(a, RUNS, sd).rate; });
    rows.push(Math.round(sum / SEEDS.length * 10) / 10);
  }
  return rows;
}
function score(r){
  const mid = [81, 47, 17], at = [r[0], r[10], r[20]];
  let s = 0;
  for (let i = 0; i < 3; i++){
    const lo = [70, 32, 6][i], hi = [92, 62, 28][i];
    const d = at[i] < lo ? lo - at[i] : (at[i] > hi ? at[i] - hi : Math.abs(at[i] - mid[i]) * 0.15);
    s += d * d;
  }
  for (let a = 1; a <= 20; a++)
    if (r[a] > r[a-1] + 6) s += 400;
  /* 期望全程平滑下降，避免中段断层 */
  for (let a = 1; a <= 20; a++)
    if (r[a-1] - r[a] > 18) s += 60;
  return s;
}

const FINE = String(process.argv[3] || '') === 'fine';
const scales = FINE ? [0.40, 0.43, 0.45, 0.47, 0.50] : [0.45, 0.55, 0.65, 0.75, 0.85, 1.0];
const dpss   = FINE ? [9.3, 9.5, 9.7, 9.9]       : [8.5, 9.0, 9.5, 10.0];
const hurts  = FINE ? [0.39, 0.40, 0.41, 0.42]   : [0.34, 0.36, 0.38, 0.40];
const out = [];
scales.forEach(s => {
  setAscScale(s);
  dpss.forEach(b => {
    hurts.forEach(h => {
      D.FX30_CFG.simDpsBase = b;
      D.FX30_CFG.simHurt = h;
      const r = curve();
      out.push({ s, b, h, r, sc: score(r) });
    });
  });
});
out.sort((x, y) => x.sc - y.sc);
console.log('RUNS=' + RUNS + '  candidates=' + out.length);
out.slice(0, 12).forEach(o => {
  console.log('scale=' + o.s + ' dps=' + o.b + ' hurt=' + o.h +
    '  score=' + Math.round(o.sc) +
    '  [0]=' + o.r[0] + ' [5]=' + o.r[5] + ' [10]=' + o.r[10] +
    ' [15]=' + o.r[15] + ' [20]=' + o.r[20]);
});
