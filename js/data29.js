/* =========================================================
   data29.js —— FX3.0「盘面与骰子」数据层
   只往 DATA 追加 FX33_* 新字段；不 push 任何既有表，不改既有字段。
   加载顺序：data28.js 之后、core.js 之前。
   ========================================================= */
'use strict';

DATA.FX33_VERSION = '3.0.0';

/* ---------------------------------------------------------
   一、刮刮乐
   tiers 的 mult 是「总返还倍数」，w 是权重。
   返还率 = Σ(mult × w) / Σw，全部压在 1 以下，
   精确值与蒙特卡洛校验见 test/regression33.js。
   --------------------------------------------------------- */
DATA.FX33_SCRATCH = [
  { id:'sc3', name:'一角刮', emoji:'🎫', price:3, dailyLimit:12, grid:9,
    desc:'三枚金币一张。九格里凑出三个一样的就中，凑不出就当买个乐子。',
    tiers:[
      { mult:30, w:1,   label:'头奖', em:'🌟' },
      { mult:8,  w:8,   label:'二奖', em:'🎉' },
      { mult:3,  w:50,  label:'小奖', em:'🙂' },
      { mult:1,  w:180, label:'回本', em:'😐' },
      { mult:0,  w:261, label:'',     em:'💨' }
    ] },
  { id:'sc10', name:'五福票', emoji:'🧧', price:10, dailyLimit:8, grid:9,
    desc:'十枚一张。奖面厚些，中的人少些，柜台底下压着一沓。',
    tiers:[
      { mult:60, w:1,   label:'头奖', em:'🌟' },
      { mult:15, w:5,   label:'二奖', em:'🎉' },
      { mult:4,  w:40,  label:'小奖', em:'🙂' },
      { mult:1,  w:140, label:'回本', em:'😐' },
      { mult:0,  w:314, label:'',     em:'💨' }
    ] },
  { id:'sc30', name:'星海头奖', emoji:'🎟️', price:30, dailyLimit:5, grid:9,
    desc:'三十枚一张。剧院那边有人中过，传了半个月，谁也没见着那张票。',
    tiers:[
      { mult:120, w:1,   label:'头奖', em:'🌟' },
      { mult:18,  w:3,   label:'二奖', em:'🎉' },
      { mult:4,   w:30,  label:'小奖', em:'🙂' },
      { mult:1,   w:120, label:'回本', em:'😐' },
      { mult:0,   w:346, label:'',     em:'💨' }
    ] }
];

DATA.FX33_SCRATCH_SYMS = ['⭐','🍒','🔔','🍀','🐟','🎵'];

/* ---------------------------------------------------------
   二、证券：指数、限价单、做空、券商任务
   --------------------------------------------------------- */
DATA.FX33_CFG = {
  orderMax: 8,          // 同时挂单上限
  orderKeepDays: 5,     // 挂单超过几天自动撤
  shortMaxShares: 60,   // 单支做空上限
  shortMargin: 0.5,     // 做空冻结保证金比例
  shortCallAt: 1.45,    // 涨到建仓价这个倍数就强平
  missionReward: true
};

DATA.FX33_INDEX = {
  sym:'IDX', name:'山谷指数', em:'📊',
  desc:'八支股票按基准价加权，涨得慢，跌得也慢。看看就好，不能买卖。'
};

DATA.FX33_MISSIONS = [
  { id:'m_buy',    text:'今天买进一笔',   need:1, kind:'buy',   reward:{ coins:60 } },
  { id:'m_sell',   text:'今天卖出一笔',   need:1, kind:'sell',  reward:{ coins:60 } },
  { id:'m_trade3', text:'今天成交三笔',   need:3, kind:'trade', reward:{ coins:150 } },
  { id:'m_hold',   text:'收盘时手上留一支', need:1, kind:'hold',  reward:{ coins:90 } }
];

/* ---------------------------------------------------------
   三、深渊：结晶与图鉴
   结晶只从深渊产出，只换深渊里的东西，不回流金币。
   --------------------------------------------------------- */
DATA.FX33_CRYSTAL = {
  name:'深渊结晶', em:'💠',
  perFoe: 1,          // 普通敌人
  perElite: 3,        // 精英
  perBoss: 6,         // 首领
  perFloor: 1,        // 每层通过
  perClear: 12        // 一趟走通额外给
};

DATA.FX33_CRYSTAL_SHOP = [
  { id:'cr_box',  name:'旧物箱', em:'📦', cost:70, kind:'relic',
    desc:'开出一件旧物，直接进箱子，下次下去能带上。' },
  { id:'cr_rank', name:'磨刀石', em:'🪨', cost:25, kind:'rank', n:25,
    desc:'磨的是心气。声望往上挪一截，往后起步稳一些。' }
];

/* 深渊图鉴的分类名，按 enemy 的 kind 字段走 */
DATA.FX33_BESTIARY_KINDS = {
  normal:'游荡的', elite:'盘踞的', boss:'守层的', other:'说不清的'
};

/* ---------------------------------------------------------
   四、文案。说明类一律不写成小字提示。
   --------------------------------------------------------- */
DATA.FX33_TEXTS = {
  scratch_title:'刮刮乐',
  scratch_desc:'柜台角上那只铁盒，票是一张一张撕的，刮开才知道。',
  scratch_buy:'买一张',
  scratch_open:'刮开',
  scratch_open_all:'全刮开',
  scratch_empty:'今天还没刮。',
  scratch_done:'这张刮完了。',
  scratch_limit:'今天的票卖完了，明天再来。',
  scratch_poor:'金币不够买这张。',
  scratch_open_left:'手上这张还没刮完。',
  scratch_net_win:'这一张净赚 {n} 🪙。',
  scratch_net_lose:'这一张净亏 {n} 🪙。',
  scratch_net_even:'这一张刚好回本。',
  index_title:'山谷指数',
  index_desc:'八支股票按基准价加权，看看就好。',
  order_title:'挂单',
  order_desc:'价格到了才成交，挂上去就不用守着。',
  order_buy:'挂买单',
  order_sell:'挂卖单',
  order_none:'没有挂着的单子。',
  order_filled:'挂的单子成交了：{name} {side} {n} 股。',
  order_expired:'挂了几天没等到价，撤了。',
  order_need_low:'买单要挂在现价下面才等得到。',
  order_need_high:'卖单要挂在现价上面才等得到。',
  order_full:'挂着的单子太多了，先撤几张。',
  order_poor:'钱不够挂这张单。',
  short_title:'做空',
  short_desc:'先借来卖掉，跌了再买回还上。涨上去就得认。',
  short_open:'借来卖',
  short_cover:'买回还上',
  short_none:'手上没有空单。',
  short_call:'涨得太狠，被强平了。',
  short_max:'这支借不到更多了。',
  mission_title:'券商的活',
  mission_done:'活干完了，钱已经进了钱袋。',
  abyss_crystal:'深渊结晶',
  abyss_bestiary:'深渊图鉴',
  abyss_shop:'远征补给',
  abyss_shop_none:'结晶还不够换东西。',
  abyss_bought:'换到了 {name}。',
  abyss_buff_left:'下一趟带 {name}，还剩 {n} 天。'
};
