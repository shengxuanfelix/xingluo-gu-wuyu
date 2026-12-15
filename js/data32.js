/* =========================================================
   data32.js —— FX3.4「更远的地方」数据层
   只追加 FX36_* 字段；两个新区域运行时注入 DATA.MAPS，
   不 push 进 DATA.SCENES（25 是硬断言）。
   加载顺序：data31.js 之后、core.js 之前。
   ========================================================= */
'use strict';

DATA.FX36_VERSION = '3.4.0';

/* ---------------------------------------------------------
   八、九两处。都不种地、不设鱼点：
   去那儿是走一趟，不是开一块田。
   --------------------------------------------------------- */
DATA.FX36_REGIONS = [
  { id:'mistport', name:'雾港', emoji:'🌫️', lv:16,
    climate:'海雾 · 潮声整夜',
    desc:'码头只剩半截，雾里看得见桅杆。守灯的人话少，问一句答半句。',
    tagline:'雾散之前，船不会来。',
    crops:[], fishSpot:null, facility:'mistport',
    local:'pierWalk', localName:'沿码头走一段',
    perk:{ id:'mistport', name:'雾港见闻',
      desc:'每天头一回去，缆桩边能捡到点海漂来的东西。' } },

  { id:'saltflat', name:'盐碱滩', emoji:'🧂', lv:18,
    climate:'白得晃眼 · 风带咸味',
    desc:'盐壳踩上去咔一声。晒盐的池子一格一格，边上有辆推车没人推。',
    tagline:'走过一遍，鞋帮上会结白霜。',
    crops:[], fishSpot:null, facility:'saltflat',
    local:'saltWalk', localName:'走一趟盐道',
    perk:{ id:'saltflat', name:'盐道旧识',
      desc:'每天头一回去，晒盐的人会塞一小包粗盐，或者几枚钱。' } }
];

/* 每天头一回过去捡到的东西。只用既有物件，不动 ITEM_LIST。 */
DATA.FX36_GIFTS = {
  mistport: [
    { item:'misc_lantern', n:1, text:'缆桩边搁着一只河灯，纸面被海雾泡软了。' },
    { item:'misc_kite',    n:1, text:'半截风筝挂在缆绳上，骨架还结实。' },
    { item:'geode',        n:1, text:'退潮的碎石里嵌着一颗晶洞，外层裹着海藻。' },
    { coins:120,           text:'缆桩底下压着几枚钱，不知谁掉的。' }
  ],
  saltflat: [
    { coins:180,           text:'晒盐的人塞过来几枚钱，说盐道上的规矩。' },
    { item:'geode',        n:1, text:'盐壳裂开的地方露出一颗晶洞，边上是白霜。' },
    { coins:90,            text:'推车底下扫出一点零钱，沾着盐粒。' },
    { item:'misc_almanac', n:1, text:'池子边压着一本旧黄历，纸边被风磨圆了。' }
  ]
};

/* 深渊里程碑：走到第几层给一次性的东西 */
DATA.FX36_ABYSS_MILES = [
  { floor:5,  coins:60,  crystal:2 },
  { floor:10, coins:150, crystal:4 },
  { floor:15, coins:300, crystal:7 },
  { floor:20, coins:600, crystal:12 }
];

DATA.FX36_CFG = {
  unlockLv: 18,
  giftPerDay: 1
};

DATA.FX36_TEXTS = {
  region_title:'更远的地方',
  region_locked:'这条路还没通，等到 {lv} 级再去。',
  gift_got:'捡到了 {name}',
  gift_coins:'捡到了 {n} 🪙',
  gift_none:'今天这一趟没什么可捡的。',
  walk_title:'走一趟',
  walk_desc:'走过去看看，不种不收，只看。',
  walk_done:'走完了。回来的路上风小了。',
  abyss_mile:'走到第 {n} 层了 · +{coins} 🪙 · 结晶 +{crystal}',
  abyss_forecast:'这一趟大约能带回 {n} 枚结晶。',
  abyss_forecast_none:'还没下去过，说不准能带回多少。'
};
