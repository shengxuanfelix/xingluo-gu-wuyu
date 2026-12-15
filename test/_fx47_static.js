/* _fx47_static.js —— FX4.7 静态扫雷：全局引用、文本键、包装链、CSS 纪律
   只读分析，不改文件。用法：node test/_fx47_static.js                 */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const dir = path.join(root, 'js');
const files = fs.readdirSync(dir).filter(f => /\.js$/.test(f)).sort();
const out = {};

/* ---- 1 所有 data*.js 定义的 FX4x_TEXTS 键，是否被代码引用 ---- */
(function(){
  const defs = {}, refs = {};
  files.forEach(f => {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    if (/^data\d/.test(f)){
      // 抓 TEXTS 对象里的键：形如  key: '值'
      const m = t.match(/DATA\.FX\d+_TEXTS\s*=\s*\{([\s\S]*?)\n\s*\};/);
      if (m){
        const re = /^\s*([A-Za-z][A-Za-z0-9_]*)\s*:/gm;
        let mm;
        while ((mm = re.exec(m[1]))) (defs[mm[1]] = defs[mm[1]] || []).push(f);
      }
    }
    const r1 = /\.txt\(\s*['"]([A-Za-z][A-Za-z0-9_]*)['"]/g;
    const r2 = /\.fmt\(\s*['"]([A-Za-z][A-Za-z0-9_]*)['"]/g;
    let mm;
    while ((mm = r1.exec(t))) (refs[mm[1]] = refs[mm[1]] || []).push(f);
    while ((mm = r2.exec(t))) (refs[mm[1]] = refs[mm[1]] || []).push(f);
  });
  const defined = Object.keys(defs);
  const unused = defined.filter(k => !refs[k]);
  const missing = Object.keys(refs).filter(k => !defs[k] && !/^(?:fx|ui|npc|item)/.test(k));
  out.textKeys = { defined:defined.length, referenced:Object.keys(refs).length,
                   definedButNeverUsed:unused.slice(0, 40), unusedCount:unused.length,
                   referencedButNotInFxTexts:missing.slice(0, 30) };
})();

/* ---- 2 新层 CSS 纪律：禁词（连注释也不许） ---- */
(function(){
  const bans = ['!important','@keyframes','opacity','animation','transition','transform','is-full'];
  const res = {};
  ['style44.css','style45.css','style46.css'].forEach(f => {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) { res[f] = 'MISSING'; return; }
    const t = fs.readFileSync(p, 'utf8');
    const hits = [];
    bans.forEach(b => { if (t.indexOf(b) >= 0) hits.push(b); });
    res[f] = hits;
  });
  out.cssDiscipline = res;
})();

/* ---- 3 包装链：包了 renderWorld / renderScene 的层有没有 _keep 继承 ---- */
(function(){
  const rows = [];
  files.forEach(f => {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    if (/renderWorld\s*=/.test(t) || /renderScene\s*=/.test(t)){
      const hasKeep = /\.keep\s*\(|_keep\s*\(/.test(t);
      const copyKeys = /Object\.keys\(prev\)|_fx\d+Wrapped/.test(t);
      rows.push({ f, wraps:true, hasKeep, copyKeys });
    }
  });
  out.wrappers = rows;
})();

/* ---- 4 版本号一致性：所有硬编码 4.6.0 / 460 / FX4.6 出现处 ---- */
(function(){
  const pat = /(4\.6\.0|\b460\b|FX4\.6)/g;
  const hits = [];
  const scanTargets = ['package.json','index.html','mobile/verify.js','mobile-apk/build-apk.sh',
    'mobile-apk/app/AndroidManifest.xml','test/_pkgcheck38.js','test/_artifacts40.js','test/_runall.sh'];
  scanTargets.forEach(f => {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) { hits.push({ f, err:'MISSING' }); return; }
    const t = fs.readFileSync(p, 'utf8');
    let m, n = 0, lines = [];
    while ((m = pat.exec(t))){ n++; if (lines.length < 4) lines.push(t.slice(0, m.index).split('\n').length); }
    if (n) hits.push({ f, count:n, lines });
  });
  out.versionRefs = hits;
})();

/* ---- 5 新增层里对 Math.random 的使用（确定性红线） ---- */
(function(){
  const rows = [];
  files.forEach(f => {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const lines = t.split(/\r?\n/);
    lines.forEach((l, i) => { if (l.indexOf('Math.random') >= 0) rows.push(f + ':' + (i+1)); });
  });
  out.mathRandomSites = rows;
})();

/* ---- 6 新增层里的裸 data-id（应带 f:/g:/x: 前缀避开 applyPlacement） ---- */
(function(){
  const rows = [];
  ['ui44.js','ui45.js','ui46.js'].forEach(f => {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const re = /data-id=\\?["']([^"'{+$]+)\\?["']/g;
    let m;
    while ((m = re.exec(t))){
      const v = m[1];
      if (v && !/^[fgx]:/.test(v)) rows.push(f + ':' + (t.slice(0, m.index).split('\n').length) + ' = ' + v);
    }
  });
  out.bareDataIds = rows.slice(0, 30);
})();

console.log(JSON.stringify(out, null, 2));
