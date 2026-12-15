/* =========================================================
   data45.js —— FX4.5「星尘、路牌与两处去处」数据层
   纯配置。只往 DATA 追加 FX45_* 字段，
   不 push SCENES / NPCS / ITEMS / MAPS / ABYSS_RELICS。
   加载顺序：data44.js 之后、core.js 之前。
   ---------------------------------------------------------
   设计：等级到十八就到头了，可玩家还在往下走。
   星尘是给这段路用的。三条技艺不能全点满，
   先顾哪一头，得自己拿主意。
   ========================================================= */
'use strict';

DATA.FX45_VERSION = '4.5.0';

DATA.FX45_CFG = {
  salt: 'fx45dust',
  /* 成长：Lv2 起每级一颗；满级后每 1500 阅历一颗 */
  starFromLevel: 2,
  expPerStar: 1500,
  starAfterMax: 12,
  starMax: 36,               // 累计上限，三条技艺全满要 45 颗
  levelCoins: 120,           // Lv11 起每级补一笔，别让升级只剩一行字
  levelCoinsStep: 60,
  /* 洗点：退回已花的星尘，钱不退 */
  respecBase: 200,
  respecStep: 120,
  respecMax: 1400,
  /* 深渊：当日金币软上限，超出部分只留三成五 */
  runSoftCap: 6000,
  runCapPerExpedition: 1000,
  runTailRate: 0.35,
  signpostCount: 3,
  relicPickCount: 3,
  /* 委托行 */
  guildBoards: 3,
  guildItemMax: 3,
  guildStarMax: 2,           // 每天最多从委托拿两颗
  guildCoinRatio: 0.85,      // 奖励按货值折，不做套利
  /* 观星台：亮星一半命中，倍率 1.8 起，整体是回收口 */
  obsBetMin: 50,
  obsBetMax: 600,
  obsPayBase: 1.8,
  obsPayPerTrade: 0.08,
  obsBetPerDay: 1,
  obsKeep: 14
};

/* ---------------------------------------------------------
   一、三条技艺
   每阶都是能摸到的东西，不是 +10% 那种看不见的数字。
   cost 是这一阶要花几颗星尘。
   --------------------------------------------------------- */
DATA.FX45_BRANCHES = [
  {
    id:'field', name:'田间', emoji:'🌾', desc:'凑货、撕单、少跑几趟',
    steps:[
      { cost:1, name:'认得秤',   desc:'委托要的货少一件' },
      { cost:2, name:'多一块板', desc:'每天多一张委托' },
      { cost:3, name:'熟面孔',   desc:'交完货多留一颗星尘' },
      { cost:4, name:'会讲价',   desc:'委托的工钱多三成' },
      { cost:5, name:'留一手',   desc:'两成机会不耗货' }
    ]
  },
  {
    id:'trade', name:'商路', emoji:'🪙', desc:'押注、看星、输了少疼一点',
    steps:[
      { cost:1, name:'认得秤星', desc:'押注上限多一百' },
      { cost:2, name:'会看云',   desc:'猜中的返还多一分' },
      { cost:3, name:'多一句',   desc:'星象多给一条线' },
      { cost:4, name:'留底钱',   desc:'没猜中也退回两成' },
      { cost:5, name:'守两回',   desc:'一天能押两次' }
    ]
  },
  {
    id:'expedition', name:'远征', emoji:'🕯', desc:'谷底的路牌和手里的遗物',
    steps:[
      { cost:1, name:'多一块牌', desc:'层末路牌多一张' },
      { cost:2, name:'认得旧物', desc:'路牌里必有挑遗物' },
      { cost:3, name:'走得惯',   desc:'当日金币软上限多一千' },
      { cost:4, name:'看得细',   desc:'挑遗物多一件候选' },
      { cost:5, name:'缓口气',   desc:'选完路牌再回一点血' }
    ]
  }
];

/* ---------------------------------------------------------
   二、层末路牌
   一层打完，原来钱自动进兜。现在摆三张牌，
   拿哪张自己挑。不选也能往前走，不卡人。
   --------------------------------------------------------- */
DATA.FX45_SIGNPOSTS = [
  { id:'coins',  emoji:'🪙', name:'把钱收好',   desc:'一小笔现钱' },
  { id:'heal',   emoji:'🩹', name:'坐一会儿',   desc:'回一成的血' },
  { id:'card',   emoji:'🃏', name:'翻张牌',     desc:'往牌堆里添一张' },
  { id:'relic',  emoji:'🔮', name:'挑件旧物',   desc:'三件里挑一件' },
  { id:'star',   emoji:'✦',  name:'拾点星尘',   desc:'一颗星尘' }
];

/* ---------------------------------------------------------
   三、委托行的小纸条
   交完货，那人说一句。不总结，不煽情。
   --------------------------------------------------------- */
DATA.FX45_GUILD_LINES = [
  '他把秤往边上一推：「不用称了，我信你。」',
  '「昨天也有人送这个来。」她没说那个人是谁。',
  '包好了，又拆开看了一眼，才真的收下。',
  '「放门口就行。」屋里锅铲还在响。',
  '他数了数，多给了一颗，说是路上掉的。',
  '「这回够了。」纸角被她折了一下，夹进本子里。',
  '没抬头，只把空篮子递回来，篮底还留着两片叶子。',
  '「下次别赶早，露水重。」'
];

/* ---------------------------------------------------------
   四、观星台的三个方位
   bright 那颗一半的机会是真方向，另外两颗各四分之一。
   线索写得含糊，但不骗人。
   --------------------------------------------------------- */
DATA.FX45_OBS_DIRS = [
  { id:'east',  name:'东边',  emoji:'🌾', clue:'低处有雾，像谁把田埂盖住了。' },
  { id:'south', name:'南边',  emoji:'🌤', clue:'云薄，露出一点旧铜色。' },
  { id:'west',  name:'西边',  emoji:'🌙', clue:'那颗星一闪就不见了，得盯着才行。' }
];

DATA.FX45_OBS_LINES = {
  win:  ['亮的那颗没骗人。', '果然是这边。他把铜钱推过来，没多话。', '收好了，别声张。'],
  lose: ['看错了。风把云吹散了而已。', '那颗星沉下去了。他没收你的钱，也没还。', '没事，明晚还有。'],
  none: ['昨晚没押。台上落了一层灰。']
};

/* ---------------------------------------------------------
   五、界面文案
   短句。别写「系统提示」，别写「恭喜」。
   --------------------------------------------------------- */
DATA.FX45_TEXTS = {
  guildTitle:      '委托行',
  guildHead:       '谷口那块木牌歪了。谁要什么，自己来撕。',
  guildEmpty:      '今天板子空着。明早再来看看。',
  guildNeed:       '还差',
  guildHave:       '手上有',
  guildDeliver:    '交给他',
  guildDone:       '撕走了',
  guildNoStar:     '星尘攒够了，这趟只结工钱。',
  guildFree:       '这趟没耗货',
  guildStar:       '星尘 +{n}',
  guildCoin:       '工钱 {n}🪙',

  obsTitle:        '观星台',
  obsHead:         '风大。他说看准了再放钱。',
  obsClue:         '今晚',
  obsBet:          '压在这儿',
  obsStake:        '押 {n}🪙',
  obsAlready:      '今晚已经押过了。明早来听结果。',
  obsMinBet:       '至少押 {n}🪙',
  obsMaxBet:       '最多押 {n}🪙',
  obsNoCoins:      '兜里不够。',
  obsResult:       '昨夜',
  obsKeepTitle:    '台子上的旧账',
  obsKeepEmpty:    '还没记过。',

  starTitle:       '星尘',
  starHead:        '升到十八级就没处花了。这些留着，换点手艺。',
  starLeft:        '还剩 {n} 颗',
  starTotal:       '一共拾了 {n} 颗',
  specLearn:       '学这一手',
  specLearned:     '会了',
  specNeed:        '差 {n} 颗',
  specFull:        '这一头学到顶了',
  specRespec:      '重来一遍（{n}🪙）',
  specRespecDone:  '星尘退回来了。钱没退。',
  specNoCoins:     '钱不够，改天再来。',
  specLocked:      '先学会前一阶',

  signTitle:       '路口的牌',
  signHead:        '第 {n} 层。往前是往前，挑一张再走也行。',
  signSkip:        '不挑了，走',
  signChosen:      '收好了',
  signExpired:     '上一层的牌留在路上了',
  relicTitle:      '摊开的三件',
  relicHead:       '挑一件带走，剩下的还回箱子里。',
  relicFull:       '身上已经六件，装不下了。换了点现钱。',
  relicNone:       '箱子里没有你能拿的了。',
  relicTake:       '拿这件',
  signHeal:        '缓过来一点',
  signCard:        '牌堆厚了一张',
  signCoins:       '收了 {n}🪙',
  signStar:        '拾了一颗星尘',

  decayToast:      '谷底的钱，今天拿得够多了。',
  levelToast:      'Lv.{lv} · 星尘 +1 · {coins}🪙',
  levelToastMax:   '满级了。往后攒的阅历也能换星尘。',
  starToast:       '✦ 星尘 +{n}',

  mapGuild:        '委托行',
  mapGuildDesc:    '木牌、货单、谁来撕过',
  mapObs:          '观星台',
  mapObsDesc:      '看星、押注、隔天听结果',
  townCard:        '谷口新钉了两块牌'
};
