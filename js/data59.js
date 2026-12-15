/* =========================================================
   data59.js —— FX5.9 希望峰内容勘误
   只改两个结局段的好感数值；不改硬断言表，不新增剧情拍子。
   ========================================================= */
'use strict';

DATA.FX59_VERSION = '5.9.0';

/* 澪田唯吹 m5 / 七海千秋 c5 是第 5 段相处，按剧本规则过关给 3 点好感。
   旧值 0 会让两人走完线后停在 9/10，和其余 14 人不一致。 */
if (DATA.FX56B_STORY){
  ['mioda', 'chiaki'].forEach(function(id){
    var seq = DATA.FX56B_STORY[id];
    if (!Array.isArray(seq)) return;
    var last = seq[seq.length - 1];
    if (last && String(last.id) === (id === 'mioda' ? 'm5' : 'c5')) last.aff = 3;
  });
}
