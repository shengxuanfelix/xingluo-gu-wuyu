/* =========================================================
   data74.js —— FX7.4 伴侣模式重心扩展 · 版本标记与文案常量
   独立常量，不 push 任何硬断言表。台词复用 FX38_TALK 已有文案。
   ========================================================= */
'use strict';

DATA.FX74_VERSION = '7.4.0';

DATA.FX74_TEXT = {
  eggWife:   '妻子',
  eggLover:  '恋人',
  eggStatus: '跨过屏幕来陪你',
  divaStatus:'跨越次元',
  switchTip: '换一位陪你',
  pickTip:   '已选这位陪你',
  noMate:    '还没有恋人。去广场认识一个人吧。'
};

/* 伴侣模式重心顺序：彩蛋 > 剧院歌姬 > 山谷恋人 */
DATA.FX74_PICK_ORDER = ['egg', 'diva', 'npc'];
