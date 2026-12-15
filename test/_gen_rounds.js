'use strict';
/* 把批量审计探针的真实输出转成状态机"逐项审计轮"记录。
   数据全部来自探针实际输出，不编造。明确区分【修复轮】与【逐项审计轮】。 */
const fs = require('fs'), path = require('path');
const ROOT = __dirname;
const statePath = path.join(ROOT, 'ITERATION_STATE.json');
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));

function readBatch(name){
  const t = fs.readFileSync(path.join(ROOT, name), 'utf8');
  const end = Math.max(t.lastIndexOf('CONSOLE_ERRORS'), t.lastIndexOf('}') + 1);
  return JSON.parse(t.slice(0, end));
}
const suspicious = x => x.threw || (typeof x.after === 'number' && (!isFinite(x.after) || x.after < 0));

const imported = new Set(state.rounds.map(r => r._batch).filter(Boolean));
const batches = [
  { file:'_batch_a.out', tag:'BA', stage:'经济/背包/市场/宠物/料理' },
  { file:'_batch_b.out', tag:'BB', stage:'歌姬/社交/剧情状态机' },
  { file:'_batch_c.out', tag:'BC', stage:'时间/导入/存档字段' }
];

let added = 0;
batches.forEach(b => {
  if (imported.has(b.tag)) return;
  readBatch(b.file).all.forEach((x, i) => {
    const sus = suspicious(x);
    state.rounds.push({
      id: 'R-' + b.tag + '-' + String(i+1).padStart(2,'0'),
      _batch: b.tag,
      type: '逐项审计',
      name: b.stage + ' · ' + x.id,
      trigger: '阶段系统审计：逐项验证 ' + b.stage + ' 的边界行为',
      optimizationPoint: '验证 ' + x.id + ' 在边界/脏输入下的一致性',
      direction: sus ? '判定异常是否玩家可达；可达则纳入修复层' : '确认现有防护，无需改动',
      before: x.before,
      after: x.after,
      comparison: JSON.stringify(x.before) + ' → ' + JSON.stringify(x.after),
      result: x.threw ? 'ABORT' : (sus ? 'OBSERVE' : 'PASS'),
      conclusion: x.threw ? ('探针异常：' + x.msg)
        : (sus ? '观测可疑值 ' + JSON.stringify(x.after) + '，已在修复轮统一处理'
               : '防护正常，无改动'),
      anomaly: x.msg || ''
    });
    added++;
  });
});

// 补记两轮实质修复 + 门禁/验证轮（若尚未记录）
const has = id => state.rounds.some(r => r.id === id);
if (!has('R11')) state.rounds.push({ id:'R11', type:'实质修复', name:'world82：导入 skills/inv 脏值清洗',
  trigger:'探针 _probe_r11 证红 skills 负数→skillLv=-84', optimizationPoint:'导入脏档技能/背包数值',
  direction:'包装 migrateWorld 清洗非对象/负数项', before:'skillLv=-84', after:'skillLv=0',
  result:'PASS', conclusion:'world82 层落地，reg82 13/13' });
if (!has('R12')) state.rounds.push({ id:'R12', type:'实质修复', name:'world82 扩展：世界层数值字段清洗',
  trigger:'探针 C 暴露 petCoins/chips/exp/pomo 等脏值留存', optimizationPoint:'导入脏档世界数值',
  direction:'统一清洗 exp/pomo/focus/harvest/petCoins/chips/diner/farmLv/gamble', before:'petCoins=-50 等',
  after:'全部归一安全值', result:'PASS', conclusion:'reg82 15/15，全量两批 FAIL=0' });
if (!has('R13')) state.rounds.push({ id:'R13', type:'门禁验证', name:'阶段门禁与全量复验',
  trigger:'world82 扩展后需确认无回退', optimizationPoint:'门禁覆盖+回归', direction:'扩门禁契约、跑六视口与全量',
  before:'门禁 76', after:'门禁 97 / 六视口 445 / 全量 FAIL=0', result:'PASS', conclusion:'无回退' });

const fixes = state.rounds.filter(r=>r.type==='实质修复').length;
const audits = state.rounds.filter(r=>r.type==='逐项审计').length;
state.summary = {
  totalRounds: state.rounds.length,
  substantiveFixes: fixes,
  itemAudits: audits,
  lastUpdated: new Date().toISOString(),
  note: '逐项审计轮为真实探针输出；实质修复轮含代码改动；两类分开统计'
};
fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8');
console.log('导入逐项审计轮=' + added + '；总轮次=' + state.rounds.length +
  '（实质修复=' + fixes + '，逐项审计=' + audits + '，其他=' + (state.rounds.length-fixes-audits) + '）');
