#!/usr/bin/env node
/* FX2.0 补丁：data17.js 内容边界 + 逐字门 + 契约规模 独立门控。
 * 用法: node tools/check_boundary21.js
 * 注意: data.js 用 const DATA 形成词法绑定，必须 vm.runInContext('DATA', ctx) 取。
 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.dirname(__dirname);
const ctx = vm.createContext({ console });
const files = ['data.js', 'data2.js', 'data3.js', 'data4.js', 'data5.js', 'data6.js',
  'data7.js', 'data7b.js', 'data8.js', 'data9.js', 'data10.js', 'data11.js',
  'data12.js', 'data13.js', 'data15.js', 'data16.js', 'data17.js'];
let loadErr = 0;
for (const f of files) {
  const p = path.join(ROOT, 'js', f);
  if (!fs.existsSync(p)) continue;
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p }); }
  catch (e) { console.log('LOAD_ERR', f, e.message.slice(0, 120)); loadErr++; }
}
const D = vm.runInContext('typeof DATA !== "undefined" ? DATA : null', ctx);
if (!D) { console.log('NO_DATA_BINDING'); process.exit(1); }

let fail = 0;
const bad = (msg) => { fail++; console.log('FAIL', msg); };

/* 1. 内容边界：留白式亲密 */
const BANNED = ['裸', '赤裸', '身体', '胸', '腰', '腿', '肌肤', '喘息', '呻吟',
  '床笫', '交合', '性爱', '做爱', '情欲', '脱去', '解开衣', '吻遍',
  '缠绵', '高潮', '体液', '私处', '臀部', '抚摸', '舌尖'];
const DIVA = ['tianyi', 'miku', 'teto', 'ling', 'yanhe', 'qingxian', 'longya', 'moke'];
const flatten = (o) => {
  let s = '';
  const walk = (v) => {
    if (typeof v === 'string') s += v + '\n';
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(o);
  return s;
};
const INT = D.FX21_INTIMACY || {};
for (const k of ['preMarriage', 'married']) {
  const arr = INT[k];
  if (!Array.isArray(arr) || !arr.length) { bad('intimacy.' + k + ' missing'); continue; }
  const text = flatten(arr);
  const hits = BANNED.filter(w => text.includes(w));
  const dv = DIVA.filter(d => text.includes(d));
  console.log('boundary', k, 'items', arr.length, 'chars', text.length,
    'bannedHits', hits.length, hits.join(','), 'divaIds', dv.length, dv.join(','));
  if (hits.length) {
    arr.forEach((e, i) => {
      const t = flatten(e);
      const h = BANNED.filter(w => t.includes(w));
      if (h.length) console.log('  hit', k + '[' + i + ']', h.join(','), JSON.stringify(e));
    });
    bad('intimacy.' + k + ' banned words');
  }
  if (dv.length) bad('intimacy.' + k + ' mentions diva id');
}

/* 2. 逐字门：只扫字符串值内容，机器字段豁免 */
const MACHINE = new Set(['requires', 'where', 'id', 'key', 'stage', 'kind', 'item',
  'counter', 'cond', 'scene', 'oldHint', 'topic', 'label', 'note']);
const lint = [];
const scan = (v, p) => {
  if (typeof v === 'string') {
    if (v.includes('"')) lint.push(p + ' 英文双引号');
    if (v.includes('：')) lint.push(p + ' 中文冒号');
    if (v.includes('——') || v.includes('—')) lint.push(p + ' 破折号');
    if (/不是.+而是|并非.+而是|不在于.+而在于|看似.+实则|与其说.+不如说/.test(v)) lint.push(p + ' 翻案句');
    if (v.includes('巡音流歌') || v.includes('镜音双子')) lint.push(p + ' 已删角色');
  } else if (Array.isArray(v)) v.forEach((x, i) => scan(x, p + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => {
    if (!MACHINE.has(k)) scan(x, p + '.' + k);
  });
};
Object.keys(D).filter(k => k.startsWith('FX21_')).forEach(k => scan(D[k], k));
console.log('literalGate violations', lint.length, lint.slice(0, 8).join(' | '));
if (lint.length) bad('literalGate not clean');

/* 3. 契约规模 */
const need = [
  ['FX21_ABYSS_EVENTS', 16], ['FX21_ABYSS_RELICS', 8], ['FX21_HOMES', 20],
  ['FX21_HOME_STORIES', 12], ['FX21_TEXTS', 60], ['FX21_TEXT_TARGETS', 12]
];
need.forEach(([k, n]) => {
  const v = D[k];
  const len = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 0);
  console.log('size', k, len, '(need >=' + n + ')');
  if (len < n) bad('size ' + k + ' ' + len + ' < ' + n);
});
const R = D.FX21_ABYSS_REGION || {};
console.log('region fields', Object.keys(R).length, 'floors', (R.floors || []).length);
if ((R.floors || []).length !== 12) bad('region.floors != 12');
const G = D.FX21_GUIDE || {};
console.log('guide help', (G.help || []).length, 'shengxuan', (G.shengxuan || []).length);
if ((G.help || []).length < 10 || (G.shengxuan || []).length < 12) bad('guide counts');
const L = D.FX21_LETTERS || {};
console.log('letters templates', (L.templates || []).length);
if ((L.templates || []).length < 8) bad('letters templates');

/* 4. HOMES id 必须能在真实角色表找到 */
const known = new Set();
['NPCS', 'ROMANCE', 'DIVAS', 'FX14_NPCS'].forEach(k =>
  (D[k] || []).forEach(x => known.add(x.id)));
['shengxuan', 'xiangling', 'caibao_god'].forEach(x => known.add(x));
const unknown = (D.FX21_HOMES || []).filter(h => !known.has(h.id)).map(h => h.id);
console.log('homes total', (D.FX21_HOMES || []).length, 'unknownIds', unknown.length, unknown.slice(0, 10).join(','));
if (unknown.length) bad('homes unknown ids');

console.log('LOAD_ERR', loadErr);
if (loadErr) bad('chain load errors');
console.log('==== check_boundary21 FAIL=' + fail + ' ====');
process.exit(fail === 0 ? 0 : 1);
