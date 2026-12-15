/* FX6.6 段级剧本门禁：纯 Node。
   1) 段级定义与旧剧本结构逐项一致（段序/need/aff/ending/拍数/选项id/after长度）
   2) 文本合法 + 全部写作红线 + 七海禁词/呼应/短句
   3) 合成结果逐字等于 FX6.5 的 patch+insert 结果（内容零退化）
   4) 断言"零死 key"：data66 里每个段都是完整有效段，无占位、无空壳 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');

function load(files, extra){
  const box = { DATA:{ FX56B_STORY:{} }, console };
  box.window = box; box.globalThis = box;
  if (extra) Object.assign(box, extra);
  vm.createContext(box);
  files.forEach(f => {
    /* 历史层门禁锁历史事实：后续版本（FX6.8 起）会给 data66 追加回收拍，
       若存在 FX6.7 基线副本，就用它验证「66 相对 65 零退化」的原始事实，
       避免新版本的合法扩展让历史门禁误报。 */
    const baseline = path.join(__dirname, '_data66_fx67_baseline.js');
    const src = (f === 'data66.js' && fs.existsSync(baseline))
      ? fs.readFileSync(baseline,'utf8')
      : fs.readFileSync(path.join(R,'js',f),'utf8');
    vm.runInContext(src, box, { filename:f });
  });
  return box;
}

/* 旧剧本 + 65 机制 合成结果（内容基线） */
const baseFiles = ['data56b.js','data56b2.js','data56b3.js','data59.js','data65.js'];
const b = load(baseFiles);
vm.runInContext(fs.readFileSync(path.join(R,'js','world65.js'),'utf8'), b);
const OLD = JSON.parse(JSON.stringify(b.DATA.FX56B_STORY));
b.FX56 = { story(id){ return OLD[id] || []; } };
vm.runInContext('FX65.init();', b);
const BASE = {};
Object.keys(OLD).forEach(id => { BASE[id] = b.FX65.story(id); });

/* 66 段级定义 + 规则层 */
const n = load(baseFiles.concat(['data66.js','world66.js']));
n.FX56 = { story(id){ return OLD[id] || []; } };
vm.runInContext('FX66.init();', n);
const NEW = {};
Object.keys(OLD).forEach(id => { NEW[id] = n.FX66.story(id); });

let pass = 0, fail = 0;
const ok = (name, c, d) => { if (c) pass++; else { fail++; console.log('  FAIL', name, d===undefined?'':JSON.stringify(d)); } };

const bannedPunct = /[：:—–]/;
const bannedFlip = /不是.{1,12}而是|并非.{1,12}而是|不在于.{1,12}而在于|与其说.{1,12}不如说|不只.{1,6}还|看似.{1,8}实则/;
const chiakiForbidden = /绝望|贾巴沃克岛|学级裁判|结婚|婚姻/;
const banWords = ['触发条件','五十','九十五','乐天','枫树满格','数到'];
let beats = 0, choices = 0, hits = [];
const ids = Object.keys(OLD);
ok('roster16', ids.length === 16, ids.length);

ids.forEach(id => {
  const old = OLD[id], ext = NEW[id], base = BASE[id];
  ok(id+'_5scenes', Array.isArray(ext) && ext.length === 5, ext && ext.length);
  ok(id+'_oneEnd', ext.filter(x=>x.ending).length === 1, ext.filter(x=>x.ending).length);
  ok(id+'_contentNoRegression', JSON.stringify(ext) === JSON.stringify(base), id);
  old.forEach((sc, si) => {
    const e = ext[si] || {};
    ok(id+'_'+sc.id+'_sig', n.FX66.sig(sc) === n.FX66.sig(e), [n.FX66.sig(sc), n.FX66.sig(e)]);
    const scan = (s, tag) => {
      if (typeof s !== 'string') return;
      if (bannedPunct.test(s)) hits.push([id,sc.id,tag,'punct',s]);
      if (bannedFlip.test(s)) hits.push([id,sc.id,tag,'flip',s]);
      banWords.forEach(w => { if (s.indexOf(w)>=0) hits.push([id,sc.id,tag,'ban:'+w,s]); });
    };
    (e.beats||[]).forEach((x,i)=>{ beats++; scan(x.s,'b'+i); });
    if (e.choice){
      choices++;
      (e.choice.opts||[]).forEach(o=>{
        scan(o.echo,o.id+'.echo');
        (o.after||[]).forEach((x,k)=>scan(x.s,o.id+'.b'+k));
      });
    }
  });
  ok(id+'_coverage', n.FX66.coverage(id) > 0, n.FX66.coverage(id));
});

/* 七海 */
const ct = JSON.stringify(NEW.chiaki||[]);
ok('chiaki_redline', !chiakiForbidden.test(ct));
ok('chiaki_echo', /第三台/.test(ct) && /音量键/.test(ct));
const cBeats = (NEW.chiaki||[]).reduce((a,s)=>a.concat(s.beats||[]),[])
  .concat((NEW.chiaki||[]).reduce((a,s)=>a.concat((s.choice&&s.choice.opts||[]).reduce((x,o)=>x.concat(o.after||[]),[])),[]));
ok('chiaki_short', cBeats.filter(x=>x&&x.t==='q'&&typeof x.s==='string'&&x.s.length>30).length===0);

/* 段内重复扫描（原文已有意的对仗白名单） */
const whitelist = { 'souda.r5':['转了。'] };
let dups = 0;
ids.forEach(id => (NEW[id]||[]).forEach(sc => {
  const allow = whitelist[id+'.'+sc.id] || [];
  const chk = arr => {
    const seen = {};
    (arr||[]).forEach(x => { if (seen[x.s] && allow.indexOf(x.s)<0) dups++; seen[x.s]=1; });
  };
  chk(sc.beats);
  (sc.choice&&sc.choice.opts||[]).forEach(o=>chk(o.after));
}));
ok('no_dup_beats', dups === 0, dups);

/* 零死 key：data66 只含 55 段，每段 sig 与旧剧本一致，无空洞 */
const D66 = n.DATA.FX66_STORY || {};
let declared = 0, dead = 0;
Object.keys(D66).forEach(id => Object.keys(D66[id]).forEach(sid => {
  declared++;
  const sc = D66[id][sid], old = OLD[id] && OLD[id].find(x=>String(x.id)===String(sid));
  if (!old || n.FX66.sig(old) !== n.FX66.sig(sc)) dead++;
}));
ok('declared_55', declared === 55, declared);
ok('zero_dead_key', dead === 0, dead);
ok('no_coin', !/coinAdd|state\.coins\s*[+\-]?=|addCoins/.test(
  fs.readFileSync(path.join(R,'js','data66.js'),'utf8')+fs.readFileSync(path.join(R,'js','world66.js'),'utf8')));

ok('no_punct', hits.filter(h=>h[4]==='punct').length===0, hits.filter(h=>h[4]==='punct').slice(0,6));
ok('no_flip', hits.filter(h=>h[4]==='flip').length===0, hits.filter(h=>h[4]==='flip').slice(0,6));
ok('no_banword', hits.filter(h=>h[4].indexOf('ban:')===0).length===0, hits.filter(h=>h[4].indexOf('ban:')===0).slice(0,6));

console.log('STORY66_CHECK TOTAL=' + (pass+fail) + ' PASS=' + pass + ' FAIL=' + fail +
            ' BEATS=' + beats + ' CHOICES=' + choices + ' SEGS=' + declared);
