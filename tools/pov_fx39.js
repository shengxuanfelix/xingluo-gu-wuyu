#!/usr/bin/env node
/* pov_fx39.js —— 把七海线的旁白从「他/日向」改成第二人称「你」。
   只动形如 { t:'n', s:'...' } 的行；对白（t:'q'）与 CG 字幕（t:'cg'）不碰。
   用法：node tools/pov_fx39.js [--write]
   不带 --write 只打印 diff。 */
'use strict';
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'js', 'data34.js');
const WRITE = process.argv.indexOf('--write') > 0;

const src = fs.readFileSync(FILE, 'utf8');
const lines = src.split('\n');
const out = [];
const diff = [];

lines.forEach((line, i) => {
  if (!/\{\s*t:'n'/.test(line)) { out.push(line); return; }
  const m = line.match(/^(\s*\{\s*t:'n',\s*s:')([\s\S]*)(',?\s*\},?\s*)$/);
  if (!m) { out.push(line); return; }
  const before = m[2];
  let t = before;
  /* 占位保护不该改的词 */
  t = t.replace(/其他/g, '\u0001');
  t = t.replace(/他们/g, '\u0002');
  t = t.replace(/日向创/g, '你');
  t = t.replace(/日向/g, '你');
  t = t.replace(/他/g, '你');
  t = t.replace(/\u0002/g, '你们');
  t = t.replace(/\u0001/g, '其他');
  if (t === before) { out.push(line); return; }
  if (/你你/.test(t) || /你她/.test(t)) diff.push('!! 需人工看 ' + (i + 1) + ' :: ' + t);
  diff.push((i + 1) + '\n  - ' + before + '\n  + ' + t);
  out.push(m[1] + t + m[3]);
});

console.log(diff.join('\n'));
console.log('\n---- 共 ' + diff.filter(x => !x.startsWith('!!')).length + ' 行 ----');
if (WRITE) { fs.writeFileSync(FILE, out.join('\n')); console.log('WRITTEN'); }
