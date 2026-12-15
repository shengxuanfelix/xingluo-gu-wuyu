/* =========================================================
   data55.js —— FX5.5「常客来信」配置、文案与合规语料
   语料逐字取自 design/FX5.5-常客来信GDD.md 第 6 节，共 27 条，未改写。
   只加独立常量，不 push 进 SCENES / NPCS / ITEM_LIST / 收集表等硬断言表。
   本层只读 state，不产出金币 / 结晶 / 任何资源。
   ========================================================= */
'use strict';

DATA.FX55_VERSION = '5.5.0';

DATA.FX55_CFG = {
  coinGain: 0,
  crystalGain: 0,
  lettersPerDay: 1,
  recentKeep: 4,
  letterMaxChars: 40,
  salt: 'fx55letter',
  seenMax: 120,
  defaultPlace: '镇上路边',
  /* 生成结果或替换名命中这些词就整条剔除，不剧透、不越红线 */
  forbidden: ['触发条件','五十','九十五','仓鼠','乐天','枫树满格','数到',
    '绝望','贾巴沃克岛','学级裁判','结婚','婚姻','ROMANCE','：','—']
};

DATA.FX55_TEXTS = {
  cardTitle: '常客来信',
  cardTease: '今天有你的信',
  dayLine: '第 {n} 天',
  letterTitle: '今天的信 · {k}',
  kindCrop: '作物',
  kindFish: '鱼',
  kindOre: '矿石',
  kindDish: '料理',
  kindNpc: '街上的人',
  kindScene: '场景',
  kindNeutral: '镇上',
  kindNanami: '那台机',
  kindTheatre: '剧院',
  kindAbyss: '谷底',
  open: '看看',
  fold: '收起'
};

/* 27 条短笺模板，顺序与 GDD §6 一致（A1…J2）。逐字采用。 */
DATA.FX55_LETTERS = [
  '集市西头那筐{n}，今早又摆出来了。没人问是谁种的。',
  '{who}把{n}搁在窗台上晒，说放一夜会更甜。',
  '田埂上剩了几株{n}，没拔。留着看他会不会再长。',
  '码头的水桶里养着一条{n}，翻个身就沉下去。',
  '{who}说{n}要趁早看，晚了就游走了。',
  '钓上来的{n}挂在墙钉上晾着，鳞还没干。',
  '{place}那块{n}，边缘被人摸得发亮。',
  '{who}把{n}排在窗边，按大小排，排到一半停了。',
  '矿道深处掉着一块{n}，没人捡，说留着照路。',
  '{who}灶上还温着一份{n}，锅盖没揭。',
  '那盘{n}端上桌，凉了也没人收。',
  '菜单上{n}那行被划过，又写回去了。',
  '{who}收下{n}的时候，先看了看，才放进兜里。',
  '{who}桌上摆着{n}，自己不吃，就搁着。',
  '你把{n}递过去，{who}没接，指了指旁边那把椅子。',
  '{place}那盏灯，天黑就亮，没人管开关。',
  '{who}常去{place}，去了也不出声，坐着就走。',
  '{place}的长凳少了一块木板，一直没换。',
  '今天镇上很静。井边的绳子还搭着。',
  '街上没人提昨天的事。风把门帘吹起来，又落下。',
  '你上次那局没存。我替你留着，位置没动。',
  '这台机的手柄有点松。你按重一点，它就应了。',
  '第三排的灯没关。你要来就坐那儿，不用出声。',
  '剧院第三排那把椅子，散场后还留着一张节目单。',
  '{who}把今天的曲目单贴在门口，风掀起一角。',
  '谷底到过第 {floor} 层。回来的人说，墙上的刻痕认得你。',
  '井口的绳子又放下去一截。底下有人接住了。'
];

/* 与语料一一对应的模板 id，供 recent 去重使用（G 组不参与去重）。 */
DATA.FX55_LETTER_IDS = [
  'A1','A2','A3','B1','B2','B3','C1','C2','C3','D1','D2','D3',
  'E1','E2','E3','F1','F2','F3','G1','G2','H1','H2','H3','I1','I2','J1','J2'
];

/* 模板分组与文案标签，独立于硬断言表。 */
DATA.FX55_LETTER_GROUPS = {
  A:{ key:'A', label:'kindCrop', neutral:false },
  B:{ key:'B', label:'kindFish', neutral:false },
  C:{ key:'C', label:'kindOre', neutral:false },
  D:{ key:'D', label:'kindDish', neutral:false },
  E:{ key:'E', label:'kindNpc', neutral:false },
  F:{ key:'F', label:'kindScene', neutral:false },
  G:{ key:'G', label:'kindNeutral', neutral:true },
  H:{ key:'H', label:'kindNanami', neutral:false },
  I:{ key:'I', label:'kindTheatre', neutral:false },
  J:{ key:'J', label:'kindAbyss', neutral:false }
};
