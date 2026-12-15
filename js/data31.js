/* =========================================================
   data31.js —— FX3.3「连刮与持仓」数据层
   只追加 FX35_* 字段；扩展任务池用 concat 换引用，不 push 原数组。
   加载顺序：data30.js 之后、core.js 之前。
   ========================================================= */
'use strict';

DATA.FX35_VERSION = '3.3.0';

DATA.FX35_CFG = {
  bulkCount: 5,        // 连刮默认张数
  bulkMax: 20,         // 连刮上限
  keepLastOrder: true  // 记住上次挂单的股票 / 数量 / 价格
};

/* 任务池从 6 扩到 8：挂单、做空各一条 */
DATA.FX35_MISSIONS = [
  { id:'m_order', text:'挂一张单等价格', need:1, kind:'order', reward:{ coins:100 } },
  { id:'m_short', text:'借一支来做空',   need:1, kind:'short', reward:{ coins:130 } }
];

if (Array.isArray(DATA.FX33_MISSIONS)){
  DATA.FX33_MISSIONS = DATA.FX33_MISSIONS.concat(DATA.FX35_MISSIONS);
}

DATA.FX35_TEXTS = {
  bulk_title:'连刮',
  bulk_desc:'一次买几张，一起刮开，只看最后合起来是赚是亏。',
  bulk_btn:'连刮 {n} 张',
  bulk_none:'今天的票不够连刮，先单张来。',
  bulk_result:'连刮 {n} 张 · 花 {spent} 🪙 · 收回 {gained} 🪙 · 合 {sign}{net} 🪙',
  hold_title:'手上的',
  hold_none:'手上没有股票。',
  hold_sum:'浮盈 {sign}{pnl} 🪙 · 市值 {value} 🪙',
  hold_pct:'成本 {avg} · 现价 {price}',
  cover_all:'平掉所有空单',
  cover_none:'没有空单。',
  cover_done:'平掉 {n} 支空单 · {sign}{pnl} 🪙',
  cash_all:'全部取回',
  cash_none:'台面上没有钱。',
  mission_bar:'{got}/{need}'
};
