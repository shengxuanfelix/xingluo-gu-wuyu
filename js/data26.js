/* =========================================================
   data26.js —— FX2.7 深渊「进阶」数据层
   纯配置：不改 DATA.ABYSS.enemies（老回归有数量断言），
   精英 / boss 用独立表在生成阶段注入。
   ========================================================= */
'use strict';

DATA.FX30_VERSION = '2.7.0';

DATA.FX30_CFG = {
  maxAsc: 20,
  baseShopLimit: 3,        // 每个商店节点最多成交几件
  priceStep: 0.30,         // 同一节点每买一件，下一件涨 30%
  priceAscStep: 0.04,      // 每级进阶商店再涨 4%
  eliteBase: 0.10,         // 普通战撞见精英的基础概率
  bossFloors: [6, 12],     // 固定 boss 层
  eliteFloors: [3, 5, 7, 9, 11],
  debuffEvery: 0,          // 由进阶等级里的 curse 字段控制
  /* 难度模型标定值：test/_abyss_curve.js 以 5 种子 × 400 局 × 21 阶
     = 42000 局推演得到 0 阶 83% / 10 阶 46% / 20 阶 20% 的平滑曲线。
     这两项只影响模拟器对「玩家平均操作水平」的估计，不参与结算。 */
  simDpsBase: 9.5,
  simHurt: 0.40
};

/* ---------------------------------------------------------
   进阶等级：通关一次自动往上走一级，效果逐级累加。
   每级都是「一种 debuff 或怪物变强」，不靠堆数字糊弄。
   数值经 42000 局曲线模拟标定：单级幅度刻意压小，20 级叠加
   才有质变，避免「通关两次就再也打不动」。
   --------------------------------------------------------- */
DATA.FX30_ASCENSION = [
  { lv:1,  name:'多一层皮',     desc:'怪物血量 +2%',                 fx:{ hp:0.0225 } },
  { lv:2,  name:'手更重了',     desc:'怪物伤害 +2%',                  fx:{ dmg:0.018 } },
  { lv:3,  name:'铺子涨了价',   desc:'商店价格 +5%',                  fx:{ shop:0.054 } },
  { lv:4,  name:'伤口好得慢',   desc:'战斗后回复 -2%',               fx:{ heal:-0.0225 } },
  { lv:5,  name:'路上不太平',   desc:'精英出现率 +2%',               fx:{ elite:0.0225 } },
  { lv:6,  name:'起手慢半拍',   desc:'对手开局多攒一口气',           fx:{ hand:-0.45 } },
  { lv:7,  name:'厚甲',         desc:'怪物血量再 +3%',               fx:{ hp:0.027 } },
  { lv:8,  name:'谷底的湿气',   desc:'每场开局对手更沉得住气',       fx:{ curse:0.45 } },
  { lv:9,  name:'药不顶用',     desc:'药水回复 -5%',                  fx:{ potion:-0.054 } },
  { lv:10, name:'看门的醒了',   desc:'首领血量 +5%',                  fx:{ bossHp:0.054 } },
  { lv:11, name:'又重了一点',   desc:'怪物伤害再 +2%',               fx:{ dmg:0.0225 } },
  { lv:12, name:'货就这些',     desc:'每个商店少成交 1 件',           fx:{ shopLimit:-0.45 } },
  { lv:13, name:'一层叠一层',   desc:'怪物血量再 +2%',               fx:{ hp:0.0225 } },
  { lv:14, name:'常客',         desc:'精英出现率再 +1%',             fx:{ elite:0.0135 } },
  { lv:15, name:'歇不踏实',     desc:'通关回复少一截',                  fx:{ heal:-0.0135 } },
  { lv:16, name:'它也会还手',   desc:'首领伤害 +3%',                 fx:{ bossDmg:0.027 } },
  { lv:17, name:'墙一样',       desc:'怪物血量再 +2%',               fx:{ hp:0.0225 } },
  { lv:18, name:'带着伤下潜',   desc:'起始生命 -2%',                 fx:{ startHp:-0.018 } },
  { lv:19, name:'不留情面',     desc:'怪物伤害再 +2%',               fx:{ dmg:0.018 } },
  { lv:20, name:'谷底之主',     desc:'首领二阶段 · 全场带刺',          fx:{ bossHp:0.0405, dmg:0.0135, thorns:0.45 } }
];

/* ---------------------------------------------------------
   精英：只做「生成时替换属性」，不进 DATA.ABYSS.enemies
   hp/dmg 是相对同层普通怪的倍率，buff 交给战斗引擎
   --------------------------------------------------------- */
DATA.FX30_ELITES = [
  { id:'e30_rustkeeper', name:'锈阶看守',   em:'🛡️', hp:1.55, dmg:1.20, buffs:{ THORNS:2 },
    line:'它把台阶扫干净了，像在等谁上来。' },
  { id:'e30_hollowbell', name:'哑钟的影子', em:'🔔', hp:1.45, dmg:1.28, buffs:{ STRENGTH:2 },
    line:'钟没响，可耳朵里全是回声。' },
  { id:'e30_mirror',     name:'倒影里的你', em:'🪞', hp:1.35, dmg:1.35, buffs:{ VULNERABLE:2 },
    line:'它抬手的动作比你慢半拍，慢得让人不舒服。' },
  { id:'e30_ledger',     name:'记账的人',   em:'📒', hp:1.70, dmg:1.12, buffs:{ THORNS:3 },
    line:'一页一页翻过去，翻的都是你走过的层数。' },
  { id:'e30_lamplight',  name:'提灯的残影', em:'🏮', hp:1.50, dmg:1.25, buffs:{ STRENGTH:1, THORNS:1 },
    line:'灯还亮着，举灯的人不知道去哪了。' },
  { id:'e30_uninvited',  name:'没被请来的', em:'🕯️', hp:1.62, dmg:1.30, buffs:{ VULNERABLE:1, STRENGTH:2 },
    line:'它站在那儿，像本来就属于这儿。' }
];

/* ---------------------------------------------------------
   首领：6 层 / 12 层固定；12 层那只随进阶等级轮换
   --------------------------------------------------------- */
DATA.FX30_BOSSES = [
  { id:'b30_keeper',   name:'第六阶的守门人', em:'🗝️', hp:1.90, dmg:1.20, buffs:{ THORNS:2 },
    line:'「再往下就没有回头路了。」他把钥匙收进袖子。' },
  { id:'b30_deepbell', name:'谷底钟',       em:'🕰️', hp:2.05, dmg:1.26, buffs:{ STRENGTH:2, THORNS:2 },
    line:'钟声从脚底下来，一遍，又一遍。' },
  { id:'b30_mother',   name:'未名之影',     em:'🌑', hp:2.30, dmg:1.32, buffs:{ STRENGTH:3, THORNS:3 },
    line:'它没有脸，却像认识你很久了。' }
];

DATA.FX30_TEXTS = {
  ascTitle:'🕯️ 谷底进阶',
  ascNow:'当前进阶',
  ascNext:'下一阶',
  cleared:'通关次数',
  shopLeft:'这家铺子还能成交',
  maxed:'已经到顶了。谷底没有更深的地方。',
  first:'第一次打通的时候，风是暖的。再往下走，就得自己带灯了。',
  cardHint:'每通关一次，谷底会记住你，下次更难一点。',
  bossBadge:'首领',
  eliteBadge:'精英'
};
