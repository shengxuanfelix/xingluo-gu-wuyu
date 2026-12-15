/* =========================================================
   _hp69_story_check.js —— FX6.9 去AI味改稿门禁（可追溯）
   核心：当前 data66 相对 FX6.8 快照的文本差异，必须【恰好】等于
   登记的 18 处改稿清单——多一处未登记改动就红，少一处也红。
   外加结构 / 红线 / 禁词 / 旁白台词标记 / 逻辑链校验。纯 Node。
   ========================================================= */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const R = [];
function ok(n, c, e){ R.push({ n, pass:!!c, e }); }

function loadStory(src){
  const b = { DATA:{}, console }; b.window=b; b.globalThis=b; vm.createContext(b);
  vm.runInContext(src, b); return b.DATA.FX66_STORY;
}
const SNAP = path.join(__dirname,'_data66_fx68_snapshot.js');
if (!fs.existsSync(SNAP)){ console.log('HP69 SNAPSHOT_MISSING'); process.exit(1); }
const OLD = loadStory(fs.readFileSync(SNAP,'utf8'));
const NOW = loadStory(fs.readFileSync(path.join(ROOT,'js','data66.js'),'utf8'));

/* 展平到「拍」级：主拍、选项 echo、选项 after */
function flat(S){
  const m = {};
  Object.keys(S).forEach(id => Object.keys(S[id]).forEach(sid => {
    const sc = S[id][sid];
    (sc.beats||[]).forEach((b,i) => { m[id+'.'+sid+'.b'+i] = JSON.stringify(b); });
    (sc.choice&&sc.choice.opts||[]).forEach(o => {
      m[id+'.'+sid+'.'+o.id+'.echo'] = String(o.echo);
      (o.after||[]).forEach((b,j) => { m[id+'.'+sid+'.'+o.id+'.a'+j] = JSON.stringify(b); });
    });
  }));
  return m;
}
const A = flat(OLD), B = flat(NOW);
const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
const diffs = [];
keys.forEach(k => { if (A[k] !== B[k]) diffs.push(k); });

/* 登记的 18 处改稿（FX6.9 去AI味 / 逻辑修复） */
const REGISTERED = [
  'hinata.h1.b0',                 // 身份口径：头一回进 → 不常来
  'hinata.h1.leave.a1',           // 名牌留白：删比喻，改手指动作
  'hinata.h5.b0',                 // 名牌去向自读修复：夹层空着，名牌回书包
  'komaeda.k3.b6',                // 翻译情绪：改去扶下一辆车
  'mioda.m1.b7',                  // 删作者判定，改拨空弦
  'mioda.m3.b9',                  // 旁白口吻台词 → 台词（n→q）
  'tsumiki.t1.b8',                // 翻译心理：改茶壶端起又放下
  'tsumiki.t2.b8',                // 主题总结：改挪盐罐
  'tsumiki.t3.both.a2',           // 顿悟口号：改掰药片（q→n）
  'togami.g1.b4',                 // 翻译情绪：改视线回茶杯
  'togami.g1.b6',                 // 伪金句：改具体挑刺
  'tanaka.d1.b6',                 // 初见认山谷：改泛指深渊门禁
  'izumi.i5.b4',                  // 分支依赖：改拍照手稳
  'izumi.i5.b6',                  // 旁白第一人称 → 台词
  'sonia.o1.b7',                  // 空泛赞美：改具体追问
  'sonia.o1.b8',                  // 空洞评价：改拂草屑动作
  'sonia.o4.b7',                  // 主题总结：改放平下巴
  'owari.w5.b0',                  // 护腕逻辑：交代胶带不在
  'owari.w5.b9',                  // 翻译情绪：改赢了也这样
  'owari.w5.take.a1'              // 自读发现重复翻译：改手部动作
];
ok('diff_count', diffs.length === REGISTERED.length, diffs.length);
const unregistered = diffs.filter(k => REGISTERED.indexOf(k) < 0);
const missing = REGISTERED.filter(k => diffs.indexOf(k) < 0);
ok('no_unregistered', unregistered.length === 0, unregistered);
ok('all_registered_applied', missing.length === 0, missing);

/* 结构不变量：段数 55、拍数/choice 数不变 */
let decl=0, beatCount=0, choiceCount=0;
Object.keys(NOW).forEach(id => Object.keys(NOW[id]).forEach(sid => {
  decl++; const sc = NOW[id][sid];
  beatCount += (sc.beats||[]).length;
  choiceCount += (sc.choice&&sc.choice.opts||[]).length;
}));
ok('declared_55', decl === 55, decl);
let oldBeats=0, oldChoices=0;
Object.keys(OLD).forEach(id => Object.keys(OLD[id]).forEach(sid => {
  const sc=OLD[id][sid];
  oldBeats += (sc.beats||[]).length;
  oldChoices += (sc.choice&&sc.choice.opts||[]).length;
}));
ok('beats_unchanged', beatCount === oldBeats, [beatCount, oldBeats]);
ok('choices_unchanged', choiceCount === oldChoices, [choiceCount, oldChoices]);
ok('choice_fields_intact', Object.keys(NOW).every(id => Object.keys(NOW[id]).every(sid => {
  const o = OLD[id][sid], n = NOW[id][sid];
  return String(o.id)===String(n.id) && Number(o.need)===Number(n.need) &&
    Number(o.aff)===Number(n.aff) && !!o.ending===!!n.ending &&
    JSON.stringify((o.choice&&o.choice.opts||[]).map(x=>x.id)) ===
    JSON.stringify((n.choice&&n.choice.opts||[]).map(x=>x.id));
})));

/* 台词标记合法：q 必须有 w，n 不得有 w */
let badMark=[];
Object.keys(NOW).forEach(id => Object.keys(NOW[id]).forEach(sid => {
  const sc=NOW[id][sid];
  const scan=(arr,tag)=>(arr||[]).forEach((b,i)=>{
    if(b.t==='q'&&!b.w) badMark.push(id+'.'+sid+'.'+tag+'.'+i+' q缺w');
    if(b.t==='n'&&b.w) badMark.push(id+'.'+sid+'.'+tag+'.'+i+' n有w');
  });
  scan(sc.beats,'main'); (sc.choice&&sc.choice.opts||[]).forEach(o=>scan(o.after,o.id));
}));
ok('marks_valid', badMark.length === 0, badMark);

/* 红线 / 禁词 / 七海未动 / 回收拍未动 */
const allText = JSON.stringify(NOW);
ok('chiaki_untouched', JSON.stringify(NOW.chiaki) === JSON.stringify(OLD.chiaki));
ok('no_banword', !/触发条件|五十|九十五|乐天|枫树满格|数到/.test(allText));
const payoffs = ['名牌背面有一行小字','遇见你，也是幸运吧','我照着香菱的法子泡的','不用为谁留在这儿','那个养仓鼠的'];
payoffs.forEach(s => ok('payoff_kept_'+s, allText.indexOf(s) >= 0));
/* 去 AI 味硬检查：本轮目标句式在目标位置已消失 */
ok('no_fake_aphorism', allText.indexOf('随便的人，活得久') < 0);
ok('no_enlightenment', allText.indexOf('原来可以不用一个人扛') < 0);
ok('no_translate_mood', allText.indexOf('像这个理由已经够了') < 0 && allText.indexOf('把话压回去') < 0);
ok('no_empty_praise', allText.indexOf('风尘仆仆') < 0 && allText.indexOf('那很勇敢') < 0);

const pass = R.filter(x=>x.pass).length;
console.log('HP69 TOTAL=' + R.length + ' PASS=' + pass + ' FAIL=' + (R.length-pass) + ' REGISTERED=' + REGISTERED.length + ' DIFF=' + diffs.length);
R.filter(x=>!x.pass).forEach(x => console.log('  ✗ ' + x.n + ' :: ' + JSON.stringify(x.e)));
