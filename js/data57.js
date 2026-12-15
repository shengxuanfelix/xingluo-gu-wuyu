/* =========================================================
   data57.js —— FX5.7「Lab · 未来道具研究所」配置
   命运石之门四人组：冈部伦太郎 / 椎名真由理 / 桥田至 / 牧濑红莉栖。
   独立常量，不改任何硬断言表；新增内容金币产出恒 0。
   Lab 场景入口嵌在希望峰页尾部（见 ui57），不新增顶栏 chip。
   ========================================================= */
'use strict';

DATA.FX57_VERSION = '5.7.0';

DATA.FX57_CFG = {
  coinGain: 0,
  total: 4,
  affordMax: 10,
  salt: 'fx57lab',
  meetingNeed: 4        /* 四人都见过面后开放 Lab 会议 */
};

DATA.FX57_SCENE = 'lab';

DATA.FX57_TEXTS = {
  sceneName: '未来道具研究所',
  sceneSub: '秋叶原，二层小楼，招牌写着未来道具',
  sceneDesc: '楼下的卷帘门半拉着。楼上的灯没关，电话偶尔响一声。',
  cardTitle: 'LabMem 名册',
  memTag: 'LabMem',
  noLabel: 'No.{n}',
  actMeet: '过去坐坐',
  actDrink: '递杯饮料',
  actReplay: '重听',
  actSoon: '今天先到这。',
  back: '回希望峰',
  fold: '收起',
  tip: '点一下继续',
  choose: '你想怎么回',
  done: '这一段聊完了。',
  doneEnd: '你们的故事，先写到这里。',
  cleared: '这条线走完了',
  progress: '相处 {n}/{m}',
  noMore: '话说到这儿，剩下的以后再讲。',
  afford: '亲近 {n}',
  affordNone: '还没说过话',
  /* 希望峰页尾的 Lab 入口卡 */
  goTitle: '隔壁楼上的灯还亮着',
  goDesc: '四个人把一间小二层叫做研究所。电话响起来的时候，谁都装作没听见。',
  goBtn: '去未来道具研究所',
  /* Lab 会议入口 */
  meetTitle: 'Lab 会议',
  meetDesc: '四个人都在的时候，有些话才说得完。',
  meetBtn: '开会',
  meetLocked: '先把四个人的面都见一遍。'
};

/* 4 人固定顺序，id 稳定。立绘路径 assets/portraits/lab/<id>.png（512×720）。 */
DATA.FX57_ROSTER = [
  { id:'okarin', no:'001', name:'冈部伦太郎', alias:'凤凰院凶真', title:'研究所所长，自称疯狂科学家', hasArt:true },
  { id:'mayuri', no:'002', name:'椎名真由理', alias:'真由氏',       title:'Lab 的人质，总在仰望天空',   hasArt:true },
  { id:'darwin', no:'003', name:'桥田至',     alias:'桶子',         title:'超级嗨客，什么都能黑进去',   hasArt:true },
  { id:'kurisu', no:'004', name:'牧濑红莉栖', alias:'助手（本人不认）', title:'脑科学研究员，18 岁的天才', hasArt:true }
];

DATA.FX57_PORTRAIT = {
  dir: 'assets/portraits/lab/',
  ext: '.png',
  src(id){ return this.dir + String(id) + this.ext; }
};
