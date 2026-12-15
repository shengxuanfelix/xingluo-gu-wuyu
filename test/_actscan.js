/* _actscan.js —— 静态扫描 data-act 是否有对应处理器
   用法：node test/_actscan.js
   只做只读分析，不修改任何文件。 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'js');
const files = fs.readdirSync(dir).filter(f => /\.js$/.test(f) && !/^data/.test(f));

const used = {};        // act -> [file:line]
const handlers = {};    // act -> [source]
const dynamic = [];     // 动态 act，静态无法判定

files.forEach(f => {
  const txt = fs.readFileSync(path.join(dir, f), 'utf8');
  txt.split(/\r?\n/).forEach((line, i) => {
    /* 静态字面量 data-act */
    const re = /data-act=\\?["']([A-Za-z0-9_$]+)\\?["']/g;
    let m;
    while ((m = re.exec(line))){
      (used[m[1]] = used[m[1]] || []).push(f + ':' + (i + 1));
    }
    /* UI.actions.xxx = / A.xxx = / UI.actions['xxx'] */
    const re2 = /(?:UI\.actions|A|actions)\s*(?:\.\s*([A-Za-z0-9_$]+)|\[\s*\\?['"]([A-Za-z0-9_$]+)\\?['"]\s*\])\s*=/g;
    while ((m = re2.exec(line))){
      const k = m[1] || m[2];
      (handlers[k] = handlers[k] || []).push(f + ':' + (i + 1));
    }
    /* 对象字面量里的键：{ xxx: () => ... } 只收 UI.actions 品牌附近，
       这里放宽收集，宁多勿漏 */
    const re3 = /^\s*([A-Za-z][A-Za-z0-9_$]*)\s*:\s*(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*=>/;
    const m3 = line.match(re3);
    if (m3) (handlers[m3[1]] = handlers[m3[1]] || []).push(f + ':' + (i + 1));
    if (/data-act=\\?["']\s*['"]\s*\+/.test(line) || /data-act=\s*\$/.test(line))
      dynamic.push(f + ':' + (i + 1) + ' ' + line.trim().slice(0, 90));
  });
});

/* ui.js 中 action() 的 switch case */
const uiTxt = fs.readFileSync(path.join(dir, 'ui.js'), 'utf8');
const actBody = uiTxt.slice(uiTxt.indexOf('action(act, id, id2, el)'));
const reCase = /case\s+['"]([A-Za-z0-9_$]+)['"]\s*:/g;
let mc;
while ((mc = reCase.exec(actBody))) (handlers[mc[1]] = handlers[mc[1]] || []).push('ui.js:switch');

/* world / ui 层里的 actions 注册：patchXXX 里常见的 assign 形式 */
files.forEach(f => {
  const txt = fs.readFileSync(path.join(dir, f), 'utf8');
  const re = /actions\s*\[\s*['"]([A-Za-z0-9_$]+)['"]\s*\]\s*=/g;
  let m;
  while ((m = re.exec(txt))) (handlers[m[1]] = handlers[m[1]] || []).push(f + ':actions[]');
});

const missing = Object.keys(used).filter(k => !handlers[k]).sort();
const unused = Object.keys(handlers).filter(k => !used[k]).sort();

console.log('=== 源码中出现的 data-act 字面量：' + Object.keys(used).length + ' 种');
console.log('=== 已找到处理器：' + Object.keys(handlers).length + ' 种');
console.log('\n--- 疑似无响应按钮 (' + missing.length + ') ---');
missing.forEach(k => console.log('  ' + k + '  <- ' + used[k].slice(0, 3).join(', ')));
console.log('\n--- 有处理器但源码未见字面量 (' + unused.length + '，多为动态 act，仅供参考) ---');
console.log('  ' + unused.join(' '));
console.log('\n--- 动态 act 行 (' + dynamic.length + ') ---');
dynamic.slice(0, 20).forEach(x => console.log('  ' + x));
