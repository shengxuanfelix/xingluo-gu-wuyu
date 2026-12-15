/* =========================================================
   data58.js —— FX5.8「希望峰学园 · 走廊整理」
   只加独立常量，不改硬断言表；金币产出恒 0。
   本层整理希望峰的可见界面：地点筛选、当日告示、角色速写。
   ========================================================= */
'use strict';

DATA.FX58_VERSION = '5.8.0';

DATA.FX58_CFG = {
  coinGain: 0,
  boardMax: 3,
  recommendMax: 2,
  salt: 'fx58hopepeak'
};

DATA.FX58_TEXTS = {
  sceneTitle: '放学后，走廊还热闹',
  sceneNote: '灯亮着。门没锁。想去哪扇门都可以。',
  boardTitle: '今天走廊',
  planTitle: '正好在附近',
  rosterTitle: '学生名册',
  allPlace: '全部',
  placeLabel: '现在在',
  hintLabel: '一眼看见',
  goMeet: '去见',
  more: '换个地方看看',
  doneTip: '这一段走完了',
  filterAll: '看所有人'
};

DATA.FX58_PLACES = [
  { id:'all',       name:'全部',   icon:'▦' },
  { id:'classroom', name:'教室',   icon:'▤' },
  { id:'music',     name:'音乐室', icon:'♫' },
  { id:'kitchen',   name:'料理室', icon:'♨' },
  { id:'workshop',  name:'工坊',   icon:'⚙' },
  { id:'field',     name:'操场',   icon:'◈' },
  { id:'roof',      name:'天台',   icon:'⌂' }
];

DATA.FX58_PLACE_OF = {
  hinata:'classroom', komaeda:'classroom', togami:'classroom', chiaki:'classroom',
  mioda:'music', saionji:'music', sonia:'music',
  tsumiki:'kitchen', hanamura:'kitchen',
  souda:'workshop', izumi:'workshop',
  enoshima:'field', kuzuryu:'field', nidai:'field', owari:'field',
  tanaka:'roof'
};

DATA.FX58_HINTS = {
  hinata:'名牌还空着。别急着替他填。',
  komaeda:'他记得走廊哪盏灯坏了。',
  mioda:'耳机挂在脖子上。她听见的比别人多。',
  tsumiki:'药箱扣得很紧。她笑前先看你的脸色。',
  enoshima:'木刀靠在门边。她把脚步声听得很清。',
  kuzuryu:'他站在阴影里，手里没有手机。',
  nidai:'点名册被他翻得起了角。',
  hanamura:'围裙上有新烫的痕。味道先到。',
  togami:'袖扣摆得很正。文件只翻开一页。',
  souda:'螺丝刀在指间转了一圈，又停住。',
  tanaka:'他跟笼子里的小东西说了句早安。',
  izumi:'相机盖没合。镜头对着窗。',
  saionji:'扇子合着。她今天没提排名。',
  chiaki:'手柄放在桌角。她在等你出招。',
  sonia:'她把椅子扶正，才肯坐下。',
  owari:'外套搭在肩上，像随时要跑出去。'
};

DATA.FX58_BOARD = [
  '音乐室门口贴了新的排练表。澪田的名字写在最上面。',
  '料理室多借了三只碗。花村没说是留给谁。',
  '天台的风把饲育告示吹歪了。田中走过，没去扶。',
  '工坊的灯亮到很晚。左右田把工具一件件摆回原位。',
  '走廊尽头那间教室，名牌又被人擦干净了。',
  '体育馆的垫子换了新的。贰大站在旁边数人数。',
  '摄影社的窗边堆了几张废片。小泉说还能救一张。',
  '十神桌上的文件换了封面。里面那页还夹着书签。'
];

if (typeof DATA.FX56_TEXTS === 'object' && DATA.FX56_TEXTS){
  /* 16 人已全部落位。旧的展示标签退出界面，保留键名只为兼容旧脚本。 */
  DATA.FX56_TEXTS.builtTag = '';
  DATA.FX56_TEXTS.emptyTag = '';
}
