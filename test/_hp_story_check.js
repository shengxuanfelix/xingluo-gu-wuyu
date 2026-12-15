/* FX5.6 剧本质量门禁：结构完整 + 人设红线 + 写作禁令。纯 Node，不碰游戏。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = path.join(__dirname, '..');

const files = ['data56b.js','data56b2.js','data56b3.js'].map(f => path.join(R,'js',f));
const box = { DATA:{ FX56B_STORY:{} }, console };
box.window = box; box.globalThis = box;
vm.createContext(box);
files.forEach(f => vm.runInContext(fs.readFileSync(f,'utf8'), box, { filename:f }));

const S = box.DATA.FX56B_STORY;
const IDs = ['hinata','komaeda','mioda','tsumiki','enoshima','kuzuryu','nidai',
             'hanamura','togami','souda','tanaka','izumi','saionji','chiaki','sonia','owari'];
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log('  FAIL', n, d===undefined?'':JSON.stringify(d)); } };

ok('roster16', Object.keys(S).length === 16, Object.keys(S).length);
IDs.forEach(id => ok('has_'+id, Array.isArray(S[id]), !!(S[id]&&S[id].length)));

/* 结构：每人 5 段，拍子字段合法，分支选项完整，恰有一个 ending */
const bannedPunct = /[：:—–]/;
const bannedFlip = /不是.{1,12}而是|并非.{1,12}而是|不在于.{1,12}而在于|与其说.{1,12}不如说|不只.{1,6}还|看似.{1,8}实则/;
const chiakiForbidden = /绝望|贾巴沃克岛|学级裁判|结婚|婚姻/;
let totalBeats = 0, totalChoices = 0, textHits = [];
IDs.forEach(id => {
  const a = S[id]; if (!Array.isArray(a)) return;
  ok(id+'_5scenes', a.length === 5, a.length);
  ok(id+'_oneEnd', a.filter(x=>x.ending).length === 1, a.filter(x=>x.ending).length);
  a.forEach(sc => {
    ok(id+'_'+sc.id+'_beats', Array.isArray(sc.beats) && sc.beats.length >= 6,
       sc.beats && sc.beats.length);
    (sc.beats||[]).forEach((b,i) => {
      totalBeats++;
      ok(id+'_'+sc.id+'_b'+i+'_type', b.t==='n'||b.t==='q', b.t);
      ok(id+'_'+sc.id+'_b'+i+'_s', typeof b.s==='string' && b.s.length>0, b.s);
      if (b.t==='q') ok(id+'_'+sc.id+'_b'+i+'_w', typeof b.w==='string' && b.w.length>0, b.w);
      if (typeof b.s==='string'){
        if (bannedPunct.test(b.s)) textHits.push([id,sc.id,'punct',b.s]);
        if (bannedFlip.test(b.s)) textHits.push([id,sc.id,'flip',b.s]);
      }
    });
    if (sc.choice){
      totalChoices++;
      const o = sc.choice.opts;
      ok(id+'_'+sc.id+'_opts', Array.isArray(o) && o.length>=2 && o.length<=4, o&&o.length);
      (o||[]).forEach((op,j) => {
        ok(id+'_'+sc.id+'_op'+j+'_fields',
           typeof op.id==='string' && typeof op.label==='string' &&
           typeof op.echo==='string' && Array.isArray(op.after), Object.keys(op));
        (op.after||[]).forEach((ab,k) => {
          if (typeof ab.s==='string'){
            if (bannedPunct.test(ab.s)) textHits.push([id,sc.id,'opt-punct',ab.s]);
            if (bannedFlip.test(ab.s)) textHits.push([id,sc.id,'opt-flip',ab.s]);
          }
        });
      });
    }
  });
});

/* 七海红线：全部文本不出现禁词 */
const chiakiText = JSON.stringify(S.chiaki || []);
ok('chiaki_redline', !chiakiForbidden.test(chiakiText), chiakiText.match(chiakiForbidden));
/* 七海照应既有意象但不重复整段：允许第三台机/音量键点一下 */
ok('chiaki_echo', /第三台/.test(chiakiText) && /音量键/.test(chiakiText));

/* 写作禁令汇总 */
ok('no_punct', textHits.filter(h=>h[2].indexOf('punct')>=0).length===0,
   textHits.filter(h=>h[2].indexOf('punct')>=0).slice(0,8));
ok('no_flip', textHits.filter(h=>h[2].indexOf('flip')>=0).length===0,
   textHits.filter(h=>h[2].indexOf('flip')>=0).slice(0,8));

/* 金币零产出：源文件不含 coinAdd / state.coins 写入 */
const allSrc = files.map(f=>fs.readFileSync(f,'utf8')).join('\n');
ok('no_coin', !/coinAdd|state\.coins\s*[+\-]?=|addCoins/.test(allSrc));
ok('cfg_coin0', box.DATA.FX56B_CFG && box.DATA.FX56B_CFG.coinGain===0);

console.log('STORY_CHECK TOTAL=' + (pass+fail) + ' PASS=' + pass + ' FAIL=' + fail +
            ' BEATS=' + totalBeats + ' CHOICES=' + totalChoices);
