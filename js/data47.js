/* =========================================================
   data47.js —— FX4.7「把闲话还给闲话」数据层
   纯配置。只往 DATA 追加 FX47_* 字段，并把 FX4.6 放错表的
   五条手札文案按 key 补进 FX46_TEXTS；不动任何旧文件。
   加载顺序：data46.js 之后、core.js 之前。
   ---------------------------------------------------------
   赛前的三句话，过去只有一句提了名字，还偏偏是赢家。
   现在三句都提名字，提到谁由摊上的人气抽，跟谁跑赢无关。
   听的人仍旧可以琢磨，只是琢磨不出便宜。
   ========================================================= */
'use strict';

DATA.FX47_VERSION = '4.7.0';

DATA.FX47_CFG = {
  /* 亮星五成命中，商路四阶起输了还退两成；赔率再往上抬就是白送。
     1.6 × 0.5 + 0.2 × 0.5 = 0.90，跟摊子上别的赌法一个价。 */
  obsPayCap: 1.6,
  /* 脏档里若塞了超大印花，先夹回能算得清的整数，别让它白换一整晚。 */
  stampCeiling: 100000000,
  gossipSalt: 'fx47fair'
};

/* 三句都提人，句式差不多，谁也不像内幕。名字由规则层按人气抽。 */
DATA.FX47_GOSSIP = [
  '「{n}今早吃得多。」',
  '有人在{n}那侧的桩边站着，没说话。',
  '「{n}的毛还没梳匀呢。」',
  '有人念叨了一句{n}，又咽回去了。',
  '「{n}昨天绕着跑道走了两圈。」',
  '摊主往{n}那边看了一眼，继续擦杯子。',
  '「{n}不爱听锣，你别怪它。」',
  '有人在{n}的栏前蹲了半天。',
  '「{n}起跑的时候总慢半拍。」'
];

(function(){
  /* 这五条原先写在 FX46_LINES 里，可 journalPush 走的是 txt() 读 TEXTS，
     于是「头一回带东西回家 / 保底 / 集齐一套 / 冷门 / 分注」一直没进手札。 */
  const missing = {
    journalFirst: '头一回在夜市把东西带回家。',
    journalPity:  '连着几回空手，摊主没让再空着。',
    journalLong:  '冷门那匹真跑到了头里。',
    journalSet:   '柜子里那一套，齐了。',
    journalSplit: '这回把钱分在了好几格。'
  };
  const extra = {
    boothDoneNote:   '今晚这页记过了。',
    boothDoneTheme:  '那盏灯已经点上了。',
    boothDoneReplay: '今天还没摸过布偶机，没什么好退的。',
    /* 柜台没有这一样，跟「印花不够」是两回事，别混用 boothNoStamp */
    boothBadKind:    '柜台上没这一样。'
  };
  const T = (typeof DATA !== 'undefined' && DATA && DATA.FX46_TEXTS) || null;
  if (!T) return;
  [missing, extra].forEach(group => {
    Object.keys(group).forEach(k => { if (T[k] === undefined) T[k] = group[k]; });
  });
})();
