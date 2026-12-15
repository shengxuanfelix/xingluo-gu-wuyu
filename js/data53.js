/* =========================================================
   data53.js —— FX5.3「回响挑战」配置与文案
   通关第 12 层后解锁的二周目。只加独立常量，不碰任何硬断言表：
   DATA.ABYSS_RELICS（29）/ ITEM_LIST（383）/ SCENES（25）等原表一个不动。
   专属遗物、赌注、累进规则全放 w.fx53，金币产出恒 0，只发结晶与刻痕。
   ========================================================= */
'use strict';

DATA.FX53_VERSION = '5.3.0';

DATA.FX53_CFG = {
  coinGain: 0,          // 新增玩法不产金币，沿用 FX5.0 的硬约束
  maxRing: 5,           // 五环，每环一件专属遗物
  crystalsPerRing: 12,  // 通一环的基础结晶，走 FX33.crystalAdd
  ringCrystalStep: 4,   // 每高一环多给的结晶
  salt: 'fx53echo',
  perDay: 1             // 每日最多推进一环，防止反复下潜刷结晶
};

/* 专属遗物：独立常量，绝不 push 进 DATA.ABYSS_RELICS。
   效果用 FX22.mod() 认识的字段表达，回响局内由 world53 叠进 mod()。 */
DATA.FX53_RELICS = [
  { id:'ring_lantern', name:'回灯',   desc:'每层多一段路，见得更多。',        mod:{ nodes:1 } },
  { id:'ring_iron',    name:'旧铁护', desc:'血厚一成，耐得住。',              mod:{ hpMul:1.10 } },
  { id:'ring_whet',    name:'磨石',   desc:'打得疼一点。',                    mod:{ dmgMul:1.10 } },
  { id:'ring_canteen', name:'水囊',   desc:'回得多一点。',                    mod:{ healMul:1.15 } },
  { id:'ring_coinrow', name:'空钱袋', desc:'结晶多带两枚，钱袋依旧是空的。',  mod:{ crystalBonus:2 } }
];

/* 赌注：进回响局前选一条，性质不同，不是数值大小的比较。
   mod 字段影响战斗；crystalMul 影响结算，都在 world53 里只读应用。 */
DATA.FX53_BETS = [
  { id:'steady', name:'稳着走', desc:'敌人寻常，结晶照旧。',
    mod:{}, crystalMul:1 },
  { id:'deep',   name:'往深处去', desc:'敌人更硬更疼，结晶多一半。',
    mod:{ hpMul:1.25, dmgMul:1.20 }, crystalMul:1.5 },
  { id:'listen', name:'边走边听', desc:'每层多一段，事情也多，结晶略少。',
    mod:{ nodes:1, eventMul:1.3 }, crystalMul:0.85 }
];

DATA.FX53_TEXTS = {
  title: '回响挑战',
  locked: '谷底还没走到底。第十二层的守卫碎了，这里才会亮。',
  intro: '碎掉的核心里还留着一口气。沿着它再下去一趟，每走通一环，谷底就多认得你一点。',
  ringLine: '第 {n} 环',
  ringUnit: '环',
  bestLine: '最深走到第 {n} 环',
  start: '再下一趟',
  betTitle: '这趟怎么走',
  betGo: '就这条',
  betBack: '先不去',
  relicTitle: '带回来的',
  relicNone: '还没有。走通一环，谷底会给你一件。',
  relicUnlock: '谷底递来一件「{n}」。',
  settleWin: '第 {n} 环走通了。带回 {c} 枚结晶。',
  settleLose: '这趟没走到底。刻痕还在，下次再试。',
  dailyDone: '今天这一环走过了。明天再来。',
  ringDone: '五环都走通了。刻痕留在回响里，不用再下一趟。',
  crystalUnit: '枚结晶',
  fold: '收起来',
  open: '看看回响',
  badge: '回响',
  restoreTitle: '找回坏档',
  restoreHint: '上次没能读出来的存档还留着一份。找回它会覆盖现在的进度，确定要这么做吗？',
  restoreNone: '没有留着的坏档。',
  restoreDone: '坏档已经放回原处，重开一次游戏就能接着读。'
};

/* 语料：每条都只描述「现在人在哪 / 初见的话 / 常去的地方」，
   不写触发条件、不写次数、不剧透。 */
DATA.FX53_LINES = {
  lantern: [
    '走廊尽头那盏灯，从下潜那天起就没熄过。',
    '有人把灯罩擦得很干净，说底下的人回来时要看得见路。'
  ],
  iron: [
    '旧铁护挂在墙上，边角磨得发亮。',
    '铁匠说这东西不值钱，就是有人总戴着，看着顺眼。'
  ],
  whet: [
    '磨石搁在门边，谁路过都能磨两下。',
    '石面中间凹了一道，是这些年一点点磨出来的。'
  ],
  canteen: [
    '水囊挂在柜台后头，久留美从不收走。',
    '她说下去的人带的，回来的人接着带。'
  ],
  coinrow: [
    '柜台底下那只空钱袋，压着一叠没写完的账。',
    '久留美说袋子是空的，账却一笔笔都记着。'
  ]
};
