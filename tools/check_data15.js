#!/usr/bin/env node
/* FX1.5 数据包门控：链式加载 data*.js → 校验 FX15_* 契约与逐字门。
 * 用法: node tools/check_data15.js
 * 注意: data.js 用 const DATA 形成词法绑定，必须用 vm.runInContext('DATA', ctx)
 *       取真实绑定，不能预置 ctx.DATA（会被遮蔽成空对象）。
 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.dirname(__dirname);
const ctx = vm.createContext({ console });
const files = ['data.js', 'data2.js', 'data3.js', 'data4.js', 'data5.js', 'data6.js',
  'data7.js', 'data7b.js', 'data8.js', 'data9.js', 'data10.js', 'data11.js', 'data12.js'];

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL', name, detail === undefined ? '' : detail); }
};

for (const f of files) {
  const p = path.join(ROOT, 'js', f);
  if (!fs.existsSync(p)) continue;
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: p }); }
  catch (e) { ok('load:' + f, false, e.message.slice(0, 120)); }
}

const D = vm.runInContext('typeof DATA !== "undefined" ? DATA : null', ctx);
ok('DATA binding', !!D);
if (!D) { console.log('==== check_data15 PASS=0 FAIL=1 ===='); process.exit(1); }

/* 1. 门槛参数 */
const A = D.FX15_AFFINITY || {};
ok('affinity.needPerHeart', A.needPerHeart === 4, A.needPerHeart);
ok('affinity.crossDay', A.crossDay === 1, A.crossDay);
ok('affinity.minInteractions', A.minInteractions === 3, A.minInteractions);
ok('affinity.label', A.label === '相处值', A.label);

/* 2. 每心剧情 */
const hs = D.FX15_HEART_STORIES || {};
const keys = Object.keys(hs);
ok('heartStories.keys', keys.length === 15, keys.length);
ok('heartStories.total', Object.values(hs).reduce((s, a) => s + a.length, 0) === 146,
  Object.values(hs).reduce((s, a) => s + a.length, 0));
const expectKeys = ['tianyi', 'miku', 'teto', 'ling', 'yanhe', 'qingxian', 'longya', 'moke',
  'caibao', 'yiluo', 'fengge', 'ju', 'shengxuan', 'xiangling', 'juzi'];
expectKeys.forEach(k => ok('key:' + k, !!hs[k], 'missing'));
keys.forEach(k => {
  const arr = hs[k] || [];
  const want = k === 'juzi' ? 6 : 10;
  ok('len:' + k, arr.length === want, arr.length);
  ok('heartSeq:' + k, arr.every((e, i) => e.heart === i + 1), 'not sequential');
  ok('shape:' + k, arr.every(e => e.title && Array.isArray(e.lines) && e.lines.length >= 3 && e.kind && e.mood),
    'bad shape');
  if (k !== 'juzi') ok('dates:' + k, arr.filter(e => e.kind === 'date').length >= 4,
    arr.filter(e => e.kind === 'date').length);
});

/* 3. 香菱 / 关系网 / 婚礼 / 文案 / 餐厅 */
const X = D.FX15_XIANGLING || {};
ok('xiangling.id', X.id === 'xiangling' && X.romance === true);
ok('xiangling.loveFoods', Array.isArray(X.loveFoods) && X.loveFoods.length > 0);
const rel = D.FX15_RELATIONS || [];
ok('relations.count', rel.length === 12, rel.length);
ok('relations.about', ['deduction', 'yiluo', 'miku', 'caibao', 'fengge']
  .every(a => rel.some(r => r.about === a)));
const W = D.FX15_WEDDING_INVITE || {};
ok('wedding.invite', Array.isArray(W.inviteLines) && W.inviteLines.length >= 3);
ok('wedding.reminder', Array.isArray(W.reminder) && W.reminder.length > 0);
ok('wedding.ceremony', Array.isArray(W.ceremony) && W.ceremony.length >= 3);
ok('texts.count', Object.keys(D.FX15_TEXTS || {}).length >= 40, Object.keys(D.FX15_TEXTS || {}).length);
ok('restaurant.name', D.FX15_RESTAURANT && D.FX15_RESTAURANT.name === '星洛谷餐厅');

/* 4. 逐字门：只扫文案字符串值，requires 是机器契约字段（含英文冒号）跳过 */
const bad = [];
const scan = (v, p) => {
  if (typeof v === 'string') {
    if (v.includes('"')) bad.push(p + ' 英文双引号');
    if (v.includes('：')) bad.push(p + ' 中文冒号');
    if (v.includes('——')) bad.push(p + ' 破折号');
    if (/不是.+而是|并非.+而是|不在于.+而在于|看似.+实则/.test(v)) bad.push(p + ' 翻案句');
    if (v.includes('巡音流歌') || v.includes('镜音双子')) bad.push(p + ' 已删角色');
  } else if (Array.isArray(v)) v.forEach((x, i) => scan(x, p + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => {
    if (k !== 'requires') scan(x, p + '.' + k);
  });
};
['FX15_TEXTS', 'FX15_XIANGLING', 'FX15_WEDDING_INVITE', 'FX15_RESTAURANT',
  'FX15_HEART_STORIES', 'FX15_RELATIONS'].forEach(k => scan(D[k], k));
ok('literalGate.clean', bad.length === 0, bad.slice(0, 6).join(' | '));

/* 5. 既有逐字锁定内容未被改写 */
ok('juSongs.intact', D.JU_SONGS && D.JU_SONGS.songs.length === 3 &&
  D.JU_SONGS.songs[0].lines[0] === '若这个世界凋谢');
ok('courtshipHint.intact', D.SX_COURTSHIP &&
  D.SX_COURTSHIP.hint === '我很喜欢橘子小黑，但是怕她只是把我当朋友');
ok('gossips.intact', (D.SX_GOSSIPS || []).length === 15, (D.SX_GOSSIPS || []).length);

console.log('==== check_data15 PASS=' + pass + ' FAIL=' + fail + ' ====');
process.exit(fail === 0 ? 0 : 1);
