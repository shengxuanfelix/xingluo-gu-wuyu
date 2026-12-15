/* =========================================================
   data56.js —— FX5.6「希望峰学园」框架配置
   16 名可攻略角色的基础名册与展示配置：11 名已收设定图，5 名扩展位占位。
   只加独立常量，不改任何硬断言表；新增内容金币产出恒 0。
   本层只搭结构，剧情文案、好感数值、专属事件均留待后续版本填充。
   ========================================================= */
'use strict';

DATA.FX56_VERSION = '5.6.0';

DATA.FX56_CFG = {
  coinGain: 0,
  total: 16,
  placed: 16,
  cardW: 168,
  cardH: 236,
  affordMax: 10,        /* 预留好感上限，本版不启用 */
  salt: 'fx56hopepeak'
};

DATA.FX56_SCENE = 'hopepeak';

DATA.FX56_TEXTS = {
  sceneName: '希望峰学园',
  sceneSub: '超高校级的天才们在这里相遇',
  sceneDesc: '走廊尽头的教室还亮着灯。想见谁，就去敲哪扇门。',
  cardTitle: '学生名册',
  builtTag: '已有立绘',
  emptyTag: '扩展位',
  emptyName: '待补角色',
  emptyTitle: '设定图待提供',
  emptyDesc: '位置已留好，图与文案到位后即可替换。',
  afford: '亲近度 {n}',
  affordNone: '尚未相处',
  actMeet: '约见',
  actDrink: '邀一杯',
  actReplay: '重读',
  actSoon: '今天先到这。',
  back: '返回',
  fold: '收起',
  tip: '点一下继续',
  choose: '你打算',
  done: '这一段聊完了。',
  doneEnd: '你们的故事，先写到这里。',
  cleared: '已走完她的故事',
  progress: '相处 {n}/{m}',
  noMore: '该说的都说了，她今天先到这儿。'
};

/* 16 人固定顺序。id 稳定，后续补图补文只按 id 填，不重排位置。
   hasArt=true 的 11 人已有设定图并裁好立绘；false 的 5 人为扩展位占位。 */
DATA.FX56_ROSTER = [
  { id:'hinata',   name:'日向创',     title:'超高校级的？？？', hasArt:true,  no:1  },
  { id:'komaeda',  name:'狛枝凪斗',   title:'超高校级的幸运',   hasArt:true,  no:2  },
  { id:'mioda',    name:'澪田唯吹',   title:'超高校级的轻音部员', hasArt:true, no:3 },
  { id:'tsumiki',  name:'罪木蜜柑',   title:'超高校级的卫生委员', hasArt:true, no:4 },
  { id:'enoshima', name:'边古山边古', title:'超高校级的剑道家', hasArt:true,  no:5  },
  { id:'kuzuryu',  name:'九头龙冬彦', title:'超高校级的黑道',   hasArt:true,  no:6  },
  { id:'nidai',    name:'贰大猫丸',   title:'超高校级的社团经理', hasArt:true, no:7 },
  { id:'hanamura', name:'花村辉辉',   title:'超高校级的厨师',   hasArt:true,  no:8  },
  { id:'togami',   name:'十神白夜',   title:'超高校级的名门子弟', hasArt:true, no:9 },
  { id:'souda',    name:'左右田和一', title:'超高校级的机械工程师', hasArt:true, no:10 },
  { id:'tanaka',   name:'田中眼蛇梦', title:'超高校级的饲育委员', hasArt:true, no:11 },
  { id:'izumi',    name:'小泉真昼',   title:'超高校级的摄影师',     hasArt:true,  no:12 },
  { id:'saionji',  name:'西园寺日寄子', title:'超高校级的日本舞蹈家', hasArt:true,  no:13 },
  { id:'chiaki',   name:'七海千秋',   title:'超高校级的游戏玩家',   hasArt:true,  no:14 },
  { id:'sonia',    name:'索妮亚·内瓦麦', title:'超高校级的公主',   hasArt:true,  no:15 },
  { id:'owari',    name:'终里赤音',   title:'超高校级的体操社员',   hasArt:true,  no:16 }
];

/* 立绘路径约定：assets/portraits/hopefpeak/<id>.png（512×720 画布）。
   扩展位无图，cardHTML 走占位分支，尺寸与主卡完全一致。 */
DATA.FX56_PORTRAIT = {
  dir: 'assets/portraits/hopefpeak/',
  ext: '.png',
  src(id){ return this.dir + String(id) + this.ext; }
};
