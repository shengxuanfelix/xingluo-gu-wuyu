/* =========================================================
   boot.js —— 所有模块加载完毕后才启动游戏
   ========================================================= */
'use strict';
(function () {
  boot();

  // 老存档按新规则追认已完成的剧情目标
  World.checkStory();
  World.checkGrowth();
  UI.renderWorld();

  // 第一次打开时直接把序章递到手上
  if (UI.fresh && World.w().story.pending === 'ch0') UI.openStory();
})();
