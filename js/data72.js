/* =========================================================
   data72.js —— FX7.2 归来状态面板 · 版本标记与文案常量
   独立常量，不 push 任何硬断言表。
   ========================================================= */
'use strict';

DATA.FX72_VERSION = '7.2.0';

/* 面板标题与空态 */
DATA.FX72_PANEL_TITLE = '山谷近况';
DATA.FX72_EMPTY = '都安顿好了，去逛逛吧';

/* 各状态的显示文案（{n}=数量 {m}=分钟） */
DATA.FX72_LABELS = {
  petReady:  '🐾 {n} 只伙伴带了东西回来',
  eggReady:  '🥚 {n} 枚蛋可以破壳了',
  jobReady:  '🎒 {n} 只伙伴出门回来了',
  barrelReady:'🍷 {n} 桶酒酿好了',
  petLeft:   '🐾 伙伴产出还要 {m}',
  eggLeft:   '🥚 孵箱还要 {m}',
  jobLeft:   '🎒 派遣还要 {m}',
  barrelLeft:'🍷 酒桶还要 {m}'
};

/* 直达场景 */
DATA.FX72_SCENE = {
  petReady:'pethome', eggReady:'pethome', jobReady:'pethome',
  barrelReady:'cellar', petLeft:'pethome', eggLeft:'pethome',
  jobLeft:'pethome', barrelLeft:'cellar'
};
