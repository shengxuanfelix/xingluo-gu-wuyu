/* =========================================================
   _hp68_story_check.js —— FX6.8 伏笔回收门禁
   核心：用 FX6.7 APK 里提取的 data66.js 作基线，逐段逐拍验证
   「只追加回收拍、原有拍一字未改」——防止改写混入。
   再加回收拍存在性 / 红线 / 禁词 / 结构 / 重复检查。纯 Node。
   ========================================================= */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const R = [];
function ok(n, c, e){ R.push({ n, pass:!!c, e }); }

function loadStory(files){
  const b = { DATA:{ FX56B_STORY:{} }, console };
  b.window=b; b.globalThis=b; vm.createContext(b);
  files.forEach(f => {
    /* 历史门禁锁历史事实：本门禁验证「FX6.8 相对 FX6.7 只增不改」，
       故 data66.js 一律读 FX6.8 APK 提取的快照，不受后续版本改写影响。 */
    const snap = path.join(__dirname, '_data66_fx68_snapshot.js');
    const src = (f === 'data66.js' && fs.existsSync(snap))
      ? fs.readFileSync(snap,'utf8')
      : fs.readFileSync(path.join(ROOT,'js',f),'utf8');
    vm.runInContext(src, b, { filename:f });
  });
  return b;
}
const DATA_FILES = ['data56.js','data56b.js','data56b2.js','data56b3.js','data59.js','data65.js','data66.js','data67.js','data68.js'];
const cur = loadStory(DATA_FILES);

/* 基线：FX6.7 的 data66.js（从 APK 提取的副本） */
const baselinePath = path.join(__dirname, '_data66_fx67_baseline.js');
if (!fs.existsSync(baselinePath)){
  console.log('HP68 BASELINE_MISSING'); process.exit(1);
}
const bb = { DATA:{ FX56B_STORY:{} }, console }; bb.window=bb; bb.globalThis=bb; vm.createContext(bb);
vm.runInContext(fs.readFileSync(baselinePath,'utf8'), bb, { filename:'_data66_fx67_baseline.js' });
const BASE = bb.DATA.FX66_STORY, NOW = cur.DATA.FX66_STORY;

/* 1) 段级定义仍 55 段 */
let decl = 0; Object.keys(NOW).forEach(id => decl += Object.keys(NOW[id]).length);
ok('declared_55', decl === 55, decl);

/* 2) 只追加不改：逐段逐拍比对基线 */
const TOUCHED = { hinata:['h5'], komaeda:['k5'], tsumiki:['t5'], sonia:['o5'] };
const expectAdded = { 'hinata.h5':1, 'komaeda.k5':2, 'tsumiki.t5':4, 'sonia.o5':2 };
let modified = [], addedOK = 0, addedTotal = 0;
Object.keys(BASE).forEach(id => {
  Object.keys(BASE[id]).forEach(sid => {
    const oldSeg = BASE[id][sid], newSeg = (NOW[id]&&NOW[id][sid]);
    if (!newSeg){ modified.push(id+'.'+sid+' [段丢失]'); return; }
    const ob = oldSeg.beats||[], nb = newSeg.beats||[];
    const delta = nb.length - ob.length;
    const expected = expectAdded[id+'.'+sid] || 0;
    if (delta !== expected){ modified.push(id+'.'+sid+' 拍数 '+ob.length+'->'+nb.length+' 期望+'+expected); }
    else if (delta > 0) addedOK++;
    addedTotal += Math.max(0, delta);
    /* 原有拍逐字相同 */
    for (let i=0;i<ob.length;i++){
      if (JSON.stringify(ob[i]) !== JSON.stringify(nb[i])) modified.push(id+'.'+sid+'.b'+i+' [原拍被改]');
    }
    /* choice 完全一致 */
    if (JSON.stringify(oldSeg.choice) !== JSON.stringify(newSeg.choice)) modified.push(id+'.'+sid+' [choice被改]');
    /* 段元字段一致 */
    if (oldSeg.label !== newSeg.label || oldSeg.need !== newSeg.need ||
        oldSeg.aff !== newSeg.aff || !!oldSeg.ending !== !!newSeg.ending)
      modified.push(id+'.'+sid+' [段元被改]');
  });
});
ok('append_only', modified.length === 0, modified.slice(0,10));
ok('added_total_9', addedTotal === 9, addedTotal);
ok('touched_segs', addedOK === 4, addedOK);

/* 3) 回收拍关键句存在（伏笔确实被接住） */
const allText = JSON.stringify(NOW);
const payoffs = {
  '名牌背面': '名牌背面有一行小字',
  '狛枝幸运': '遇见你，也是幸运吧',
  '罪木香菱': '我照着香菱的法子泡的',
  '罪木牺牲': '不用为谁留在这儿',
  '索妮亚仓鼠': '那个养仓鼠的'
};
Object.keys(payoffs).forEach(k => ok('payoff_'+k, allText.indexOf(payoffs[k]) >= 0));

/* 4) 结构闭环：80 段 / 5 段每人 / 1 结局 / 门槛链 */
/* 用 world67 单源构建最终剧本 */
['world65.js','world66.js','world67.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'), cur, { filename:f }));
cur.FX56 = { story(id){ return JSON.parse(JSON.stringify(cur.DATA.FX56B_STORY[id]||[])); } };
vm.runInContext('FX67.init();', cur);
const roster = cur.DATA.FX56_ROSTER || [];
ok('roster16', roster.length === 16, roster.length);
let beatsTotal = 0;
roster.forEach(r => {
  const seq = cur.FX67.story(r.id);
  ok(r.id+'_5', seq.length === 5 && seq.filter(s=>s.ending).length === 1);
  let cum = 0;
  seq.forEach(sc => { ok(r.id+'_'+sc.id+'_gate', Number(sc.need)<=cum, [sc.need,cum]); cum += Number(sc.aff)||0; beatsTotal += (sc.beats||[]).length; });
});
ok('beats_653', beatsTotal === 653, beatsTotal);

/* 5) 红线 / 禁词 / 重复 */
const chiakiText = JSON.stringify(cur.FX67.story('chiaki'));
ok('chiaki_redline', !/绝望|贾巴沃克|学级裁判/.test(chiakiText));
const ban = /触发条件|五十|九十五|乐天|枫树满格|数到/;
ok('no_banword', !ban.test(JSON.stringify(NOW)), (JSON.stringify(NOW).match(ban)||[]).slice(0,5));
let dups = [];
roster.forEach(r => cur.FX67.story(r.id).forEach(sc => {
  const arr = sc.beats||[];
  arr.forEach((b,i) => { for(let j=0;j<i;j++) if (arr[j].s === b.s) dups.push(r.id+'.'+sc.id); });
}));
/* 原文有意的对仗（souda.r5）不算 */
ok('no_new_dup', dups.filter(x => x !== 'souda.r5').length === 0, dups.slice(0,8));

/* 6) 演绎层静态：ui68 存在、style68 禁词零、包装标记 */
const ui68 = fs.readFileSync(path.join(ROOT,'js','ui68.js'),'utf8');
ok('ui68_guard', /_fx68Wrapped/.test(ui68) && /idx === this\._lastIdx/.test(ui68) && /_fx68CloseWrapped/.test(ui68));
const css68 = fs.readFileSync(path.join(ROOT,'style68.css'),'utf8');
ok('css68_clean', !/!important|@keyframes|opacity|animation|transition|transform|is-full/.test(css68));
const idxHtml = fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
ok('index68_order', idxHtml.indexOf('js/ui67.js') < idxHtml.indexOf('js/ui68.js') &&
   idxHtml.indexOf('js/ui68.js') < idxHtml.indexOf('js/boot.js'));

const pass = R.filter(x=>x.pass).length;
console.log('HP68 TOTAL=' + R.length + ' PASS=' + pass + ' FAIL=' + (R.length-pass) + ' BEATS=' + beatsTotal + ' ADDED=' + addedTotal);
R.filter(x=>!x.pass).forEach(x => console.log('  ✗ ' + x.n + ' :: ' + JSON.stringify(x.e)));
