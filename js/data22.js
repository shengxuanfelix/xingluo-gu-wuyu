/* =========================================================
   data22.js —— FX2.5 数据层（纯配置）
   ---------------------------------------------------------
   「新面孔手札」：见过的人可以重读初见、按常去地点一键去见。
   ★ 同样不写任何触发条件：只记「人在哪」，不记「怎么让他来」；
     没见过的人一个字都不出现，连「还有 N 位」都不写。
   ========================================================= */
'use strict';

DATA.FX26_VERSION = '2.5.0';

DATA.FX26_ALBUM = {
  title: '📖 新面孔手札',
  intro: '见过的人记在这几页上。想再听一遍第一次说的话，或者去看看他们，都行。',
  empty: '还没有记下谁。',
  /* 角色 id → 登场事件 key（橘子那一夜是两个人共用一张） */
  keyById: {
    caibao: 'caibao', yiluo: 'yiluo', fengge: 'fengge',
    ju: 'orange95', juzi: 'orange95'
  },
  /* 只写「现在常去哪」，不写触发条件。sub 是农庄子页（UI5.hsub）。 */
  go: {
    caibao:   [{ label:'广场', scene:'social' }],
    yiluo:    [{ label:'钓场', scene:'fishing' }],
    orange95: [{ label:'剧院', scene:'theatre' }, { label:'广场', scene:'social' }],
    fengge:   [{ label:'林场', scene:'grange', sub:'forestry' }]
  }
};

DATA.FX26_TEXTS = {
  cardTitle: '📖 新面孔手札',
  cardLine: '见过谁、第一次说了什么，都收在这儿。',
  open: '翻开',
  replay: '重读初见',
  go: '去看看',
  goPrefix: '去',
  npcReplay: '📖 再听一次初见',
  place: '常去',
  back: '合上'
};

DATA.FX26_CFG = {
  bookScene: 'homestead',   /* 手札放在家园 */
  throttle: true,           /* afterRender 同一调用栈只跑一次 */
  cacheNouns: true          /* 掩盖词表的名词表缓存，避免每个文本节点重建 */
};
