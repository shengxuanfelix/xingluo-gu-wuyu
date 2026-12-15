/* =========================================================
   data50.js —— FX5.0「盘面有回声，谷底有终局」配置与文案
   只加配置，不改任何既有表；新增内容金币产出恒 0。
   ========================================================= */
'use strict';

DATA.FX50_VERSION = '5.0.0';

DATA.FX50_CFG = {
  notePerDay: 1,        // 一天一条便签，与 FX4.9 一天一段同节奏
  echoPerDay: 1,        // 回响每日最多记一次
  coinGain: 0,          // 新增玩法不产金币
  deepCoef: 0.06,       // 沿用 world25.js:105 的深井系数，只修字段读取
  noteSalt: 'fx50note',
  echoSalt: 'fx50echo'
};

DATA.FX50_TEXTS = {
  noteTitle: '柜台上的便签',
  noteFoot: '久留美写完就压在铜板底下，隔天换一张。',
  ledgerTitle: '常客手札',
  ledgerHold: '拿得最久的一支',
  ledgerDeep: '下得最深的一回',
  ledgerKinds: '见过的那些',
  ledgerEcho: '回响记了',
  ledgerDays: '天',
  ledgerFloor: '层',
  ledgerKindUnit: '种',
  ledgerTimes: '回',
  echoTitle: '谷底的回响',
  echoEmpty: '第十二层的守卫还没碎。等哪天碎了，这里会记一笔。',
  echoOpen: '看看刻痕',
  echoFold: '收起来',
  echoCleared: '正字少了一笔。谷底那天记在下面。',
  echoDeep: '最深到过第',
  echoKinds: '路上认得',
  echoRuns: '一共走通',
  bestiaryTitle: '路上认得的',
  bestiaryNormal: '游荡的',
  bestiaryElite: '盘踞的',
  bestiaryBoss: '守层的',
  bestiaryOther: '说不清的',
  crystalLine: '这一趟带回',
  crystalUnit: '枚结晶',
  routeTitle: '四条路，各有各的走法',
  routeSteady: '稳着走。每层多一段，血厚一点，回得也多一点。',
  routeDeep: '往深处去。每段短，打得疼，钱和结晶都厚些。',
  routeListen: '边走边听。事情多，旧物也多。',
  routeGreed: '见什么拿什么。扛得住就多带点回来。',
  sellBlocked: '那几股还挂在单子上，先撤单再卖。',
  orderNoStock: '手上没那几股了，单子替你撤了。',
  clearDone: '第十二层已经走通了。回响里记着，不用再下一趟。',
  shortBack: '押金退回来了。'
};

/* 便签候选。每条都从真实 state 里挑出来，不写凭空的话。
   {n} 由规则层替换成实际数字。 */
DATA.FX50_NOTES = {
  rain: [
    '雨下了一夜。码头那几筐鱼没装满，鱼那支今天容易软。',
    '雨点敲了一早上柜台。葛掌柜说船靠得晚，鱼价得等。',
    '伞在门边滴水。这样的天，谁也不急着往码头跑。'
  ],
  sun: [
    '天晴了。晒场一早就有人翻谷子，农那支跟着精神些。',
    '日头晒到台阶上。老周把桶挪到阴凉里，说今天好走。',
    '风是干的。田埂上有人蹲着数苗，没抬头。'
  ],
  snow: [
    '雪压着屋檐。矿上停工半日，矿那支慢半拍。',
    '门口一串脚印很快又白了。今天来的人少。',
    '炉子烧得旺。久留美把账本往里挪了挪。'
  ],
  festival: [
    '明天有由头。舞台后头这两天一直亮着灯。',
    '广场那边在摆桌子。节前总有人先来问价。',
    '红布又挂上了。板子底下压着一张没写完的名单。'
  ],
  deep: [
    '谷底最近到过第 {n} 层。深井那支跟着动了动。',
    '有人从下面带回一把灰。第 {n} 层的灯还亮着。',
    '刻痕添到第 {n} 层。井边的风往上吹。'
  ],
  hold: [
    '你那支拿了 {n} 天。久留美没催，只把杯子往你这边推了推。',
    '{n} 天没动了。账本上那一格还是你上回写的数。',
    '第 {n} 天。柜台里的人记得你坐哪张凳子。'
  ],
  quiet: [
    '柜台上的纸压着一枚铜板。今天没什么大事。',
    '算盘珠子没响。外头有人推车过去，慢得很。',
    '久留美擦了擦玻璃，把昨天的价目条收了。'
  ]
};

DATA.FX50_ROUTE_HINTS = {
  steady: { name:'稳着走', text:'每层多一段，血厚一点，回得也多一点。' },
  deep:   { name:'往深处去', text:'每段短，打得疼，钱和结晶都厚些。' },
  listen: { name:'边走边听', text:'事情多，旧物也多。' },
  greed:  { name:'见什么拿什么', text:'扛得住就多带点回来。' }
};
