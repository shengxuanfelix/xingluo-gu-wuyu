/* =========================================================
   data30.js —— FX3.1「盘面账本」数据层
   只往 DATA 追加 FX34_* 新字段；不改既有表的元素，只换引用。
   加载顺序：data29.js 之后、core.js 之前。
   ========================================================= */
'use strict';

DATA.FX34_VERSION = '3.1.0';

DATA.FX34_CFG = {
  boardTop: 3,        // 涨跌榜各取前几名
  bookKeepDays: 21,   // 账本保留天数
  minPctShow: 0.0005  // 小于这个幅度算平
};

/* 在 FX3.0 的四种活之外再加两种，换引用而不是 push 原数组 */
DATA.FX34_MISSIONS = [
  { id:'m_daytrade', text:'今天买卖各走一笔', need:2, kind:'busy', reward:{ coins:120 } },
  { id:'m_profit',   text:'带着赚头卖出一笔', need:1, kind:'profit', reward:{ coins:160 } }
];

if (Array.isArray(DATA.FX33_MISSIONS)){
  DATA.FX33_MISSIONS = DATA.FX33_MISSIONS.concat(DATA.FX34_MISSIONS);
}

/* 账本分类名 */
DATA.FX34_BOOK_KINDS = {
  stock:   { name:'证券',   em:'📈' },
  casino:  { name:'赌场',   em:'🎲' },
  scratch: { name:'刮刮乐', em:'🎫' }
};

DATA.FX34_TEXTS = {
  board_title:'今日涨跌',
  board_none:'今天的价还没翻，等明天。',
  board_up:'涨',
  board_down:'跌',
  breadth:'涨 {u} 家 · 平 {f} 家 · 跌 {d} 家',
  sell_all:'一键清仓',
  sell_all_none:'手上没有能卖的。',
  sell_all_done:'清掉 {n} 支 · {sign}{gain} 🪙',
  sell_all_part:'清掉 {n} 支 · 还有 {left} 支没走成',
  book_title:'今天的账',
  book_none:'今天还没动过盘面。',
  book_net:'合计',
  book_stock:'证券',
  book_casino:'赌场',
  book_scratch:'刮刮乐',
  tie:'和局，本金退回'
};
