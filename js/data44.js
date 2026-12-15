/* =========================================================
   data44.js —— FX4.4「图鉴里程碑」数据层
   只有配置。不往 DATA.ITEMS / ITEM_LIST / collectTotal 里加东西，
   所以不会动到任何基数断言。
   ========================================================= */
'use strict';

DATA.FX44_VERSION = '4.4.0';

DATA.FX44_CFG = {
  /* 四档按完成度算。奖励只有金币，不发物品，图鉴基数保持不变。 */
  tiers: [
    { key:'t25',  pct:25,  coins:600,  name:'初见架子' },
    { key:'t50',  pct:50,  coins:1600, name:'半册' },
    { key:'t75',  pct:75,  coins:3600, name:'闭着眼也认得' },
    { key:'t100', pct:100, coins:9000, name:'全册' }
  ]
};

DATA.FX44_TEXTS = {
  stripTitle: '图鉴进度',
  stripHint: '集齐一档，柜台上会多一封短信。',
  toastHead: '图鉴 {pct}% · {name}',
  toastCoins: '+{coins} 🪙',
  line25: '架子开始有样子了。',
  line50: '一半的格子已经认得出来是谁。',
  line75: '闭着眼也知道哪件放哪一层。',
  line100: '每个格子都认得出来。这架子是你的了。',
  letterTitle: '柜台上的一封短信',
  letterTail: '写到这儿，字有点抖。'
};
