/* =========================================================
   data51.js —— FX5.1「上线前收口」配置与文案
   只加配置，不改既有表；新增内容金币产出恒 0。
   ========================================================= */
'use strict';

DATA.FX51_VERSION = '5.1.0';

DATA.FX51_CFG = {
  priceBandLo: 0.5,     // 挂单价下限为现价的一半，别让 0.01 的单子白占槽位
  priceBandHi: 2.0,     // 上限为现价两倍
  maxFixFields: 64,     // 单次自愈最多归一化多少字段，防止脏档过大拖慢渲染
  coinGain: 0,          // 新增内容不产金币
  salt: 'fx51note'
};

DATA.FX51_TEXTS = {
  tidyTitle: '柜台边上的账',
  tidyOrders: '挂着的单子',
  tidyShorts: '还空着的',
  tidyFrozen: '押在柜台',
  tidyUnitOrder: '张',
  tidyUnitShort: '手',
  tidyCoin: '枚',
  tidyEmpty: '今天柜台上没押东西。',
  priceLow: '价压得太低了，久留美按半价替你记上。',
  priceHigh: '价抬得太高了，久留美按两倍替你记上。',
  dailyTitle: '今天这一趟',
  dailyLine: '今日深渊固定八层，走完就回主进度。',
  mainLine: '主线一共十二层，那边另算。',
  noticeTidy: '账本替你理了一遍，没动别的东西。',
  riskTitle: '空着的那些',
  riskLine: '价涨过建仓价的一截就会被平掉，押金退回来。',
  riskHeld: '压了 {n} 天，价一上去就会被平掉。',
  riskNone: '没有空单。'
};

/* 上线验收里给玩家的短句，不写系统提示式说明 */
DATA.FX51_HINTS = {
  hold: '手上的单子挂着，先撤再卖。',
  short: '空单没有到期日，涨上去会被平掉。',
  offline: '离得久，行情补齐了，账只按一天结。',
  daily: '今天这一趟八层，走完就回来。'
};
