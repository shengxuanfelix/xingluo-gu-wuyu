/* =========================================================
   data61.js —— FX6.1 希望峰 / Lab 界面深化的独立数据
   只加独立常量：版本、段标题勘误、信息行文案。
   不碰剧本正文、硬断言表、既有 TEXTS；金币产出恒 0。
   ========================================================= */
'use strict';

DATA.FX61_VERSION = '6.1.0';

/* 开发残留段标题的勘误。只在 UI 显示层替换，不改 data56b* 剧本文件。
   键为段 id，值为可读标题；未列出的段沿用原 label。 */
DATA.FX61_SEG_LABEL = {
  h1: '名牌还空着'
};

DATA.FX61_TEXTS = {
  chipCount: ' · {n}',
  lastNone: '还没见过',
  lastToday: '今天见过',
  lastYesterday: '昨天见过',
  lastDaysAgo: '{n} 天前',
  meetSeen: '已见 {n}/{m}',
  replayShort: '重读'
};
