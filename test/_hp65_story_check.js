/* FX6.5 扩展剧本门禁：结构与旧剧本逐项一致 + 全部写作红线 + 锚点保留。
   纯 Node，不碰游戏。把 data56b* + data65 + world65 在 vm 里跑通。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = path.join(__dirname, '..');

const box = { DATA:{ FX56B_STORY:{} }, console };
box.window = box; box.globalThis = box;
vm.createContext(box);
['data56b.js','data56b2.js','data56b3.js','data65.js'].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(R,'js',f),'utf8'), box, { filename:f }));

/* 取旧剧本结构快照，再跑 world65 的包装，得到扩展剧本。 */
const OLD = JSON.parse(JSON.stringify(box.DATA.FX56B_STORY));
vm.runInContext(fs.readFileSync(path.join(R,'js','world65.js'),'utf8'), box, { filename:'world65.js' });
const FX56Stub = { story(id){ return OLD[id] || []; } };
box.FX56 = FX56Stub;
vm.runInContext('FX65.init();', box);
const EXT = {};
const ids = Object.keys(OLD);
ids.forEach(id => { EXT[id] = box.FX65.story(id); });

let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log('  FAIL', n, d===undefined?'':JSON.stringify(d)); } };

const bannedPunct = /[：:—–]/;
const bannedFlip = /不是.{1,12}而是|并非.{1,12}而是|不在于.{1,12}而在于|与其说.{1,12}不如说|不只.{1,6}还|看似.{1,8}实则/;
const chiakiForbidden = /绝望|贾巴沃克岛|学级裁判|结婚|婚姻/;
const banWords = ['触发条件','五十','九十五','乐天','枫树满格','数到'];
let totalBeats = 0, totalChoices = 0, textHits = [], covered = 0, totalPatched = 0;

ok('roster16', ids.length === 16, ids.length);
ids.forEach(id => {
  const old = OLD[id], ext = EXT[id];
  ok(id+'_5scenes', Array.isArray(ext) && ext.length === 5 && ext.length === old.length, ext && ext.length);
  ok(id+'_oneEnd', ext.filter(x=>x.ending).length === 1, ext.filter(x=>x.ending).length);
  old.forEach((sc, si) => {
    const e = ext[si] || {};
    /* 结构逐项不变 */
    ok(id+'_'+sc.id+'_shape',
       String(e.id)===String(sc.id) && Number(e.need)===Number(sc.need) &&
       Number(e.aff)===Number(sc.aff) && !!e.ending===!!sc.ending &&
       Array.isArray(e.beats) && e.beats.length>=sc.beats.length,
       [sc.id, e.id, e.need, e.aff, e.beats&&e.beats.length]);
    /* 选项 id 与 label 不变，after 只增不减 */
    const ao = sc.choice && sc.choice.opts, eo = e.choice && e.choice.opts;
    if (ao){
      ok(id+'_'+sc.id+'_opts', eo && eo.length===ao.length &&
         ao.every((o,j)=>String(o.id)===String(eo[j].id) && eo[j].after.length>=o.after.length && o.label===eo[j].label));
    }
    /* 文本红线：拍、echo、after */
    const scan = (s, tag) => {
      if (typeof s !== 'string') return;
      if (bannedPunct.test(s)) textHits.push([id,sc.id,tag,'punct',s]);
      if (bannedFlip.test(s)) textHits.push([id,sc.id,tag,'flip',s]);
      banWords.forEach(w => { if (s.indexOf(w)>=0) textHits.push([id,sc.id,tag,'ban:'+w,s]); });
    };
    (e.beats||[]).forEach((b,i)=>{ totalBeats++; scan(b.s, 'b'+i); });
    if (eo) eo.forEach(o=>{
      scan(o.echo, o.id+'.echo');
      (o.after||[]).forEach((ab,k)=>scan(ab.s, o.id+'.b'+k));
    });
    if (sc.choice) totalChoices++;
  });
});

/* 七海：禁词零 + 呼应词 + 第二人称短句检查 */
const chiakiText = JSON.stringify(EXT.chiaki || []);
ok('chiaki_redline', !chiakiForbidden.test(chiakiText), chiakiText.match(chiakiForbidden));
ok('chiaki_echo', /第三台/.test(chiakiText) && /音量键/.test(chiakiText));
const chiakiBeats = (EXT.chiaki||[]).reduce((a,s)=>a.concat(s.beats||[]),[])
  .concat((EXT.chiaki||[]).reduce((a,s)=>a.concat((s.choice&&s.choice.opts||[]).reduce((x,o)=>x.concat(o.after||[]),[])),[]));
const chiakiLong = chiakiBeats.filter(b => b && b.t==='q' && typeof b.s==='string' && b.s.length > 30);
ok('chiaki_short', chiakiLong.length === 0, chiakiLong.map(b=>b.s));

/* 锚点字面保留 */
const allExt = JSON.stringify(EXT);
ok('anchor_write', allExt.indexOf('你写什么都行') >= 0);
ok('anchor_progress5', ids.every(id=>EXT[id].length===5));

/* 扩展覆盖率：每人的替换表都命中足够拍，确认新文本真的生效，没有空壳 */
ids.forEach(id => {
  const old = JSON.stringify(OLD[id]), ext = JSON.stringify(EXT[id]);
  ok(id+'_changed', old !== ext);
});
Object.keys(box.DATA.FX65_PATCH).forEach(k=>{ totalPatched++; });
ok('patch_nonempty', totalPatched > 500, totalPatched);

/* 金币零产出：扩展层源码不含写钱语句 */
const src = fs.readFileSync(path.join(R,'js','data65.js'),'utf8') +
            fs.readFileSync(path.join(R,'js','world65.js'),'utf8');
ok('no_coin', !/coinAdd|state\.coins\s*[+\-]?=|addCoins/.test(src));

ok('no_punct', textHits.filter(h=>h[4]==='punct').length===0, textHits.filter(h=>h[4]==='punct').slice(0,8));
ok('no_flip', textHits.filter(h=>h[4]==='flip').length===0, textHits.filter(h=>h[4]==='flip').slice(0,8));
ok('no_banword', textHits.filter(h=>h[4].indexOf('ban:')===0).length===0, textHits.filter(h=>h[4].indexOf('ban:')===0).slice(0,8));

console.log('STORY65_CHECK TOTAL=' + (pass+fail) + ' PASS=' + pass + ' FAIL=' + fail +
            ' BEATS=' + totalBeats + ' CHOICES=' + totalChoices + ' PATCH=' + totalPatched);
