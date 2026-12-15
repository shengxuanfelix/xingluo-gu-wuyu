/* =========================================================
   data46.js —— FX4.6「谷口夜市」数据层
   纯配置。只往 DATA 追加 FX46_* 字段，
   不 push SCENES / NPCS / ITEMS / MAPS / ABYSS_RELICS。
   加载顺序：data45.js 之后、core.js 之前。
   ---------------------------------------------------------
   谷口那块空地，逢晚支起三张摊子。
   赢来的东西只进柜子和手札，换不回钱。
   今日哪摊热闹是定数，热闹只影响多一句闲话、
   多一枚印花，不影响赔率 —— 钱这一头始终钉死。
   ========================================================= */
'use strict';

DATA.FX46_VERSION = '4.6.0';

DATA.FX46_CFG = {
  salt: 'fx46fair',
  /* 钱：三摊共用一条通式 odds = payout / p，payout 恒 0.90 */
  payout: 0.90,
  dailyStakeCap: 1200,
  stampDailyMax: 12,
  /* 布偶机 */
  clawCost: 30,
  clawPity: 9,              // 连着八次没夹着，第九次一定给
  clawMachines: 3,
  clawPlaysPerDay: 12,
  clawBase: 0.34,
  clawHintStep: 0.07,       // 摊主那句话含金量：手松的那台多一点
  stampOnMiss: 1,
  stampOnHit: 2,
  /* 萝卜杯 */
  raceMin: 50,
  raceMax: 400,
  raceBetsPerDay: 3,
  raceRunners: 4,
  /* 滚球摊 */
  tossMin: 30,
  tossMax: 300,
  tossBetsPerDay: 4,
  tossCells: 9,
  tossPickMax: 3,
  /* 兑换：只换内容，不产钱 */
  boothNote: 8,
  boothTheme: 20,
  boothReplay: 4,
  journalKeep: 24,
  historyKeep: 12
};

/* ---------------------------------------------------------
   一、柜子里的十二件
   四个系列，各三件。不进图鉴，不进背包，不能卖。
   集齐一套，看摊的人多说一句。
   --------------------------------------------------------- */
DATA.FX46_PLUSH = [
  { id:'p01', series:'field', name:'麦穗团子', emoji:'🌾', line:'扎得紧，麦芒还没捋平。' },
  { id:'p02', series:'field', name:'稻草雀',   emoji:'🐦', line:'翅膀是两片草叶，一碰就歪。' },
  { id:'p03', series:'field', name:'竹篮娃',   emoji:'🧺', line:'篮口小，手伸不进去。' },
  { id:'p04', series:'river', name:'河灯鲤',   emoji:'🏮', line:'底下压了张纸，字被水洇了。' },
  { id:'p05', series:'river', name:'青石蛙',   emoji:'🐸', line:'凉的，像刚从水里捞上来。' },
  { id:'p06', series:'river', name:'纸伞兔',   emoji:'☂', line:'伞骨断了一根，用线缠着。' },
  { id:'p07', series:'night', name:'铜铃鹿',   emoji:'🔔', line:'铃舌没了，摇起来只闷响。' },
  { id:'p08', series:'night', name:'灯芯猫',   emoji:'🕯', line:'眼睛是用两粒黑豆缝的。' },
  { id:'p09', series:'night', name:'月牙狐',   emoji:'🌙', line:'尾巴缝反了，摊主说这样才精神。' },
  { id:'p10', series:'hill',  name:'松果狸',   emoji:'🌰', line:'怀里抱着一颗真的松果。' },
  { id:'p11', series:'hill',  name:'云朵羊',   emoji:'☁', line:'洗过一回，缩了点。' },
  { id:'p12', series:'hill',  name:'风车熊',   emoji:'🎐', line:'转起来有声音，别拧太紧。' }
];

DATA.FX46_SERIES = [
  { id:'field', name:'田埂那套', emoji:'🌾', done:'「田里那三件凑齐了。」他把布擦了擦柜门。' },
  { id:'river', name:'河边那套', emoji:'💧', done:'「河边捞上来的，都归你了。」' },
  { id:'night', name:'夜里那套', emoji:'🌙', done:'她把灯挪近了些，让那三件亮一点。' },
  { id:'hill',  name:'山上那套', emoji:'⛰', done:'「山风大，收好。」' }
];

DATA.FX46_MACHINE_NAMES = ['左边那台', '中间那台', '靠灯那台'];

/* ---------------------------------------------------------
   二、萝卜杯的四条腿
   不是新增居民，是谷里常见那几只。
   weight 只用来排座次，赔率由通式算。
   --------------------------------------------------------- */
DATA.FX46_RUNNERS = [
  { id:'r1', name:'老栗',   emoji:'🐎', trait:'跑得稳，不爱抢头', weight:34 },
  { id:'r2', name:'阿黄',   emoji:'🐕', trait:'一听见锣就往前窜', weight:27 },
  { id:'r3', name:'雪团',   emoji:'🐑', trait:'慢半拍，末段有劲', weight:22 },
  { id:'r4', name:'小角',   emoji:'🦌', trait:'谁也摸不准',       weight:17 }
];

/* 赛前闲话：一条指着赢家，一条含糊，一条纯噪声。
   顺序每天打乱，别让人一眼认出哪句是真的。 */
DATA.FX46_GOSSIP = {
  tip:   ['「{n}今早吃得多。」', '有人把草料绑在{n}那侧的桩上了。', '「我押{n}，别问为什么。」'],
  vague: ['风往东吹，旗子一直没停。', '跑道昨天翻过，土还松。', '「看谁最后不喘。」'],
  noise: ['「昨儿那场我猜错了三回。」', '有人在数锣响了几下。', '摊主只顾着擦杯子。']
};

DATA.FX46_RACE_BEATS = [
  '锣一响，{a}先探出半个身位。',
  '过弯的时候{b}贴着里道，没让。',
  '最后一段{c}追上来，尘土扬得老高。',
  '{w}先到的。看摊的人把木牌翻了过来。'
];

/* ---------------------------------------------------------
   三、滚球摊的九格
   四角难进，赔率自然高。押几格自己分。
   --------------------------------------------------------- */
DATA.FX46_CELLS = [
  { id:'c1', name:'左上角', emoji:'◰', weight:7 },
  { id:'c2', name:'正上',   emoji:'⬆', weight:13 },
  { id:'c3', name:'右上角', emoji:'◱', weight:7 },
  { id:'c4', name:'正左',   emoji:'⬅', weight:13 },
  { id:'c5', name:'当中',   emoji:'◎', weight:22 },
  { id:'c6', name:'正右',   emoji:'➡', weight:13 },
  { id:'c7', name:'左下角', emoji:'◳', weight:7 },
  { id:'c8', name:'正下',   emoji:'⬇', weight:11 },
  { id:'c9', name:'右下角', emoji:'◴', weight:7 }
];

/* ---------------------------------------------------------
   四、摊主的话 / 手札
   短句。不写「系统」，不写「恭喜」，不替玩家总结。
   --------------------------------------------------------- */
DATA.FX46_LINES = {
  clawMiss: ['爪子擦着它过去了。', '抬到一半又松了。', '它往里滚了半寸。', '差一点，摊主没说话。'],
  clawHit:  ['爪子扣住了。', '掉下来的时候弹了一下。', '摊主把它递过来，没装袋。'],
  clawPity: ['「这台今天跟你不投缘。」他从柜台底下拿了一只出来。'],
  raceWin:  ['木牌翻过来是你押的那个。', '他数了钱，推过来。'],
  raceLose: ['木牌翻过来，不是这个。', '钱收走了，杯子还在擦。'],
  tossWin:  ['球停在格子里，没再滚。', '「进了。」'],
  tossLose: ['球又往旁边滑了半格。', '擦边不算，摊主摇头。'],
  buzzClaw: ['今晚左边围了一圈人。', '有人在教小孩怎么对准。'],
  buzzRace: ['跑道边上站满了，锣都敲哑了。', '今晚下注的排到了路口。'],
  buzzToss: ['球滚了一地，捡都捡不过来。', '今晚格子擦得亮。'],
  journalFirst: '头一回在夜市把东西带回家。',
  journalPity:  '连着几回空手，摊主没让再空着。',
  journalLong:  '冷门那匹真跑到了头里。',
  journalSet:   '柜子里那一套，齐了。',
  journalSplit: '这回把钱分在了好几格。'
};

/* ---------------------------------------------------------
   五、界面文案
   --------------------------------------------------------- */
DATA.FX46_TEXTS = {
  festTitle:    '谷口夜市',
  festHead:     '天一黑就支起来。灯是旧的，摊主话不多。',
  tabClaw:      '布偶机',
  tabRace:      '萝卜杯',
  tabToss:      '滚球摊',
  tabBooth:     '换点东西',
  townCard:     '谷口这几晚有灯',
  townDesc:     '布偶、跑道、滚球的格子',
  mapFest:      '谷口夜市',
  mapFestDesc:  '布偶机、竞速、滚球、印花',

  buzzTitle:    '今晚',
  buzzHot:      '热闹',
  buzzQuiet:    '清静',

  stampTitle:   '印花',
  stampLeft:    '攒了 {n} 枚',
  stampToday:   '今天 {n}/{m}',
  stampNote:    '印花换不出钱。换一句话，或者再玩一次。',

  clawTitle:    '🧸 布偶机',
  clawHead:     '一次 {n}🪙。夹着了带回家，夹不着也有印花。',
  clawMachine:  '换一台',
  clawOn:       '在这台',
  clawPlay:     '投币 · {n}🪙',
  clawStreak:   '连着 {n} 回空手',
  clawPityHint: '下一回一定给你',
  clawCabinet:  '柜子里的',
  clawOwned:    '×{n}',
  clawEmpty:    '柜子还空着。',
  clawSetDone:  '这一套齐了',
  clawDayFull:  '今天玩得够久了，明晚再来。',
  clawNoCoins:  '兜里不够。',
  clawHintLoose:'这台手松些',
  clawHintTight:'这台今天有点紧',
  clawHintPlain:'看不出什么名堂',

  raceTitle:    '🥕 萝卜杯',
  raceHead:     '四条腿跑一圈。押谁自己定，冷门赔得多。',
  raceBet:      '押 {n}🪙',
  raceOdds:     '{n} 倍',
  raceStake:    '这回押',
  raceRunners:  '今晚这四位',
  raceGossip:   '摊前听来的',
  raceResult:   '上一场',
  raceDayFull:  '今晚跑完了。明晚再支摊。',
  raceLongshot: '冷门',
  raceBeatLine: '跑道上的四拍',

  tossTitle:    '🎳 滚球摊',
  tossHead:     '九格。分几格押都行，钱分得越散，越不容易空手。',
  tossPick:     '选这格',
  tossPicked:   '押了这格',
  tossClear:    '重选',
  tossBet:      '推出去 · {n}🪙',
  tossSplit:    '分在 {k} 格，每格 {n}🪙',
  tossPickMax:  '最多挑 {n} 格',
  tossNeedPick: '先挑一格',
  tossResult:   '上一球',
  tossDayFull:  '今晚的球收了。',

  boothTitle:   '🎟 换点东西',
  boothHead:    '印花只在这儿用。没有一样能换回钱。',
  boothNote:    '听摊主说一句 · {n} 枚',
  boothTheme:   '给柜子换个衬布 · {n} 枚',
  boothReplay:  '再玩一次布偶机 · {n} 枚',
  boothNoStamp: '印花不够。',
  boothGot:     '收好了',
  boothThemeOn: '衬布换过了',
  journalTitle: '摊子上记的几笔',
  journalEmpty: '还没记过。',

  dailyCap:     '今天在摊子上花得够多了。',
  noCoins:      '兜里不够。',
  betMin:       '至少押 {n}🪙',
  betMax:       '最多押 {n}🪙',
  netToday:     '今天在摊子上',
  netDown:      '−{n}🪙',
  netUp:        '+{n}🪙'
};
