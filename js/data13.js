/* =========================================================
   data13.js —— FX1.6 数据包（山谷社区 / 深渊通关纪念 / HUD 文案）
   ---------------------------------------------------------
   加载顺序：data12.js 之后、core.js 之前。
   原则：只放数据，不写规则；规则在 world13.js，界面在 ui13.js。
   ========================================================= */
'use strict';

/* =========================================================
   一、新场景：星洛谷社区
   ========================================================= */
DATA.SCENES.push({
  id:'community', name:'社区中心', emoji:'🏘️',
  desc:'公告板、邻里动态、本周心愿与那面贴满名字的墙',
  unlock:null
});

/* =========================================================
   二、社区：动态墙
   ---------------------------------------------------------
   每天按天气 / 季节 / 好感从池子里抽 3-4 条，already-read 的
   不会当天重复。tag 只用于色块，不参与逻辑。
   ========================================================= */
DATA.FX16_COMMUNITY = {
  name: '星洛谷社区',
  tagline: '谁家晒了被子、谁又半夜没关灯，都记在这块板子上。',

  /* 社区值等级：perk 里 unlocks 是纪念物 id，story 是墙上的名字 */
  levels: [
    { lv:1, need:0,   name:'路过的人',  emoji:'🚶', perk:'公告板对你开放了，虽然上面没写你的名字。',
      story:'w01' },
    { lv:2, need:60,  name:'常来的',    emoji:'🪑', perk:'长椅上多了一个刻着你名字的位置。', story:'w02', item:'fx16_badge1' },
    { lv:3, need:150, name:'搭把手的',  emoji:'🧹', perk:'谁家缺人都先想到你，周心愿奖励 +20%。', story:'w03' },
    { lv:4, need:300, name:'自己人',    emoji:'🏡', perk:'社区门口挂上了你的名牌，晟轩开始把钥匙给你。', story:'w04', item:'fx16_key' },
    { lv:5, need:520, name:'主事的人',  emoji:'📋', perk:'公告板最上面那一行，现在由你来写。', story:'w05' },
    { lv:6, need:820, name:'刻在墙上',  emoji:'🪨', perk:'墙上的名字里，有一个是你的。', story:'w06', item:'fx16_plaque' }
  ],

  /* 邻里动态池：who/emoji/tag/text；cond 可选（weather/season/minLv） */
  posts: [
    { id:'p01', who:'晟轩', emoji:'🐈', tag:'村务', text:'公告板的钉子又松了。谁有空来帮我按一下，我请喝橘子水。' },
    { id:'p02', who:'崔师傅', emoji:'🔨', tag:'铁匠', text:'炉子昨夜自己旺了一回。我没添煤。' },
    { id:'p03', who:'阿菜', emoji:'🥬', tag:'菜地', text:'今天的菜心甜得不正常，可能是霜降的缘故，也可能不是。' },
    { id:'p04', who:'菜包', emoji:'🥟', tag:'广场', text:'竹篮照旧搁在井台边，今天多放了两个，谁路过谁拿。' },
    { id:'p05', who:'橘子小黑', emoji:'🍊', tag:'广场', text:'数橘子数到九十五就停，别问为什么，问就是九九归一。' },
    { id:'p06', who:'伊洛', emoji:'🐹', tag:'河湾', text:'乐天今天又把腮帮子塞满了。它说这样钓鱼的时候不会饿。' },
    { id:'p07', who:'枫哥', emoji:'🍁', tag:'林场', text:'枫叶今天落得比昨天慢。我数了，一共少落了四片。' },
    { id:'p08', who:'香菱', emoji:'🍲', tag:'餐厅', text:'新到的霜菜别急着下锅，先晾半个时辰，甜味才出得来。' },
    { id:'p09', who:'洛天依', emoji:'🎤', tag:'剧院', text:'今晚加一首没排练过的。唱错了你们也听不出来对不对？' },
    { id:'p10', who:'初音未来', emoji:'🎧', tag:'剧院', text:'调音台第三格旋钮有点松，谁去剧院的话帮我拧一下。' },
    { id:'p11', who:'乐正绫', emoji:'🔥', tag:'剧院', text:'今天嗓子开了，谁来点那首快的。' },
    { id:'p12', who:'墨清弦', emoji:'🎻', tag:'剧院', text:'琴弦昨夜自己响了一声。我确认过，窗户是关的。' },
    { id:'p13', who:'馆长', emoji:'🏛️', tag:'陈列室', text:'捐赠箱里多了一块没有编号的石头。登记簿上也没有空行。' },
    { id:'p14', who:'木匠', emoji:'🪚', tag:'木工房', text:'这周接了三单扩建。有人一口气扩了四块地，说是给谁留的。' },
    { id:'p15', who:'杂货铺老板娘', emoji:'🏪', tag:'小镇', text:'进货单上又多了个我不认识的品名。角上画着一只眼睛。' },
    { id:'p16', who:'井台的老周', emoji:'🪣', tag:'广场', text:'井水这两天打上来是温的。冬天嘛，温一点也说得过去。' },
    { id:'p17', who:'巡夜的', emoji:'🏮', tag:'夜色', text:'三更的时候，谷底那边有光。不是火，也不像月亮。' },
    { id:'p18', who:'不知名的人', emoji:'✍️', tag:'墙上', text:'（贴纸被撕掉了一半，只剩下半行字：……别把名字借出去。）' },
    { id:'p19', who:'晟轩', emoji:'🐈', tag:'村务', text:'提醒：社区墙上的名字不等于户口。别乱写别人的名字。' },
    { id:'p20', who:'菜包', emoji:'🥟', tag:'广场', text:'有人问我为什么天天在广场。我说我在等人，等谁我不记得了。' },
    { id:'p21', who:'香菱', emoji:'🍲', tag:'餐厅', text:'今日客单破纪录。锅铲快断了，明天去买新的。' },
    { id:'p22', who:'伊洛', emoji:'🐹', tag:'河湾', text:'深水区那边今天特别安静。安静得像有人在下面听。' },
    { id:'p23', who:'枫哥', emoji:'🍁', tag:'林场', text:'林业站的册子我翻到了最后一页，最后一页还是空白。' },
    { id:'p24', who:'崔师傅', emoji:'🔨', tag:'铁匠', text:'有人拿了一块温的石头来让我打，我没敢接。' },
    { id:'p25', who:'洛天依', emoji:'🎤', tag:'剧院', text:'今天台下第三排坐着一个人，散场之后座位上什么也没有。' },
    { id:'p26', who:'馆长', emoji:'🏛️', tag:'陈列室', text:'献祭包收齐那天，我在库房听见有人鼓掌。库房只有我一个。' },
    { id:'p27', who:'巡夜的', emoji:'🏮', tag:'夜色', text:'谷底那道光今晚比昨晚亮了一点。我记在本子上了，第 47 次。' },
    { id:'p28', who:'不知名的人', emoji:'✍️', tag:'墙上', text:'（新的纸条，字迹很用力：数到第九十五个的时候，别回头看。）' }
  ],

  /* 本周心愿：每次周一刷新 3 条；counter 从 week.base 取差值 */
  wishes: [
    { id:'w_harvest', name:'把地里的都收了', desc:'本周收获 12 次作物', counter:'harvest', need:12, reward:{ points:18, coins:320 } },
    { id:'w_fish',    name:'河湾坐一会儿',   desc:'本周钓上 3 条鱼',   counter:'fish',    need:3,  reward:{ points:14, coins:260 } },
    { id:'w_gift',    name:'送点东西出去',   desc:'本周送出 2 份礼物', counter:'gift',    need:2,  reward:{ points:16, coins:280 } },
    { id:'w_mine',    name:'下矿敲两下',     desc:'本周挖矿 6 次',     counter:'mine',    need:6,  reward:{ points:15, coins:300 } },
    { id:'w_abyss',   name:'深渊有人下去过', desc:'本周下潜 1 次',     counter:'abyss',   need:1,  reward:{ points:22, coins:420 } },
    { id:'w_listen',  name:'去剧院听一场',   desc:'本周听歌 2 次',     counter:'listen',  need:2,  reward:{ points:14, coins:240 } },
    { id:'w_date',    name:'约一个人出来',   desc:'本周约会 1 次',     counter:'date',    need:1,  reward:{ points:20, coins:380 } },
    { id:'w_dine',    name:'去餐厅吃顿饭',   desc:'本周在餐厅点 2 次单', counter:'dine',  need:2,  reward:{ points:12, coins:220 } }
  ],

  /* 墙上被划掉的名字（隐故事）：按社区等级逐条解锁 */
  wall: [
    { id:'w01', name:'林小满', mark:'未被划掉', text:'她是第一个在这块板上写名字的人。名字下面写着「来年见」，来年没人来。' },
    { id:'w02', name:'周有田', mark:'被划掉',   text:'井台是他挖的。册子上写他搬走了，但杂货铺的账上，他还在买盐。' },
    { id:'w03', name:'苏阿禾', mark:'被划掉',   text:'名字和你同名。晟轩说这是他姑姑，也是他接任村长的原因。' },
    { id:'w04', name:'不知名', mark:'只有刻痕', text:'那一行只刻了正字，没有名字。数到第九十五笔的时候，刻痕换了个方向。' },
    { id:'w05', name:'柳青',   mark:'被划掉',   text:'剧院的前任管理员。档案写他「离职」，档案馆没有他的离职日期。' },
    { id:'w06', name:'你自己', mark:'刚刻上去', text:'你的名字在最后一行的末尾。刻痕还新，伸手摸了一下，是温的。' }
  ],

  /* 贡献榜：你 + 常驻几位，数值由社区值 / 好感换算，纯展示 */
  board: [
    { id:'caibao', name:'菜包',  emoji:'🥟', w:0.86 },
    { id:'yiluo',  name:'伊洛',  emoji:'🐹', w:0.72 },
    { id:'fengge', name:'枫哥',  emoji:'🍁', w:0.64 },
    { id:'juzi',   name:'橘子小黑', emoji:'🍊', w:0.55 },
    { id:'xiangling', name:'香菱', emoji:'🍲', w:0.48 }
  ]
};

/* =========================================================
   三、深渊通关纪念（打通就有，不是概率掉落）
   ---------------------------------------------------------
   check「phase」：clear=首次打通；best=最深层数；runs=下潜次数
   ========================================================= */
DATA.FX16_ABYSS_MEMORY = {
  intro: '深渊不发奖章。下到最深处的人，回来时口袋里多少带点东西。',
  items: [
    { id:'ab_mem_tally', name:'第一道刻痕', emoji:'🪵', kind:'souvenir', collect:'souvenir',
      rarity:2, sell:0, cond:'best>=3', text:'石壁上你自己刻的那一道。刻完发现旁边还有一道，笔迹一样。' },
    { id:'ab_mem_wax', name:'灯芯残蜡', emoji:'🕯️', kind:'souvenir', collect:'souvenir',
      rarity:2, sell:0, cond:'best>=6', text:'爬到第六层时灯芯剩这么点。你把它带上来，再没点过。' },
    { id:'ab_mem_echo', name:'回声石', emoji:'🪨', kind:'souvenir', collect:'souvenir',
      rarity:3, sell:0, cond:'best>=9', text:'贴着耳朵能听见自己三天前的声音，说的是一句你没说过的话。' },
    { id:'ab_mem_name', name:'无名者名单', emoji:'📜', kind:'souvenir', collect:'souvenir',
      rarity:3, sell:0, cond:'best>=10', text:'纸上全是正字，一行行往下，最后一行的笔迹和你一样。' },
    { id:'ab_mem_medal', name:'谷底纪念章', emoji:'🎖️', kind:'souvenir', collect:'souvenir',
      rarity:4, sell:0, cond:'clear', text:'第十二层守卫碎了之后，你从它站着的位置捡到的。正面是谷底，背面是你。' },
    { id:'ab_mem_photo', name:'深渊合影', emoji:'🖼️', kind:'souvenir', collect:'souvenir',
      rarity:4, sell:0, cond:'clear', text:'你和一个看不清脸的人站在谷底，构图很像婚礼合影。' },
    { id:'ab_mem_key', name:'第十二层的钥匙', emoji:'🗝️', kind:'souvenir', collect:'souvenir',
      rarity:5, sell:0, cond:'clear2', text:'第二次打通之后，石阶尽头多了一扇门。钥匙是守卫留给你的。' }
  ],
  /* 层数里程碑的即时奖励（不与上面重复） */
  milestones: [
    { floor:3,  text:'第三层的墙上多了一道刻痕，跟你刻的那道并排。' },
    { floor:6,  text:'第六层开始有回声。你说话，石壁比你晚半秒重复。' },
    { floor:9,  text:'第九层的灯忽然自己亮了。你确认过，油早就干了。' },
    { floor:12, text:'第十二层。守卫碎成一枚温热的核心，墙上那排正字少了一笔。' }
  ],
  reward: { coins:3600, exp:600, petCoins:120 }
};

/* =========================================================
   四、HUD 文案（悬停提示用）
   ========================================================= */
DATA.FX16_HUD = {
  coins:   '金币 · 卖作物、交订单、社区心愿都能赚',
  petCoins:'爪印币 · 宠物、收藏与社区小奖品用',
  happy:   '幸福指数 · 影响体力上限 / 经验 / 售价',
  name:    '点一下可以改名字',
  day:     '第几天 · 季节 · 今天的天气',
  clock:   '游戏内时间 · 睡觉会跳到第二天清早',
  stamina: '体力 · 挖矿、砍树、钓鱼都要花，睡一觉回满',
  exp:     '等级与经验 · 升级会解锁新作物'
};

/* =========================================================
   五、物品登记（纪念章 / 社区纪念物）
   ========================================================= */
(function registerFX16Items(){
  const adds = DATA.FX16_ABYSS_MEMORY.items.slice();
  adds.push(
    { id:'fx16_badge1', name:'邻里徽章', emoji:'📛', kind:'souvenir', collect:'souvenir',
      rarity:2, sell:0, desc:'社区二级发的。别在衣服上，去买菜会被多塞一把葱。' },
    { id:'fx16_key', name:'社区钥匙', emoji:'🔑', kind:'souvenir', collect:'souvenir',
      rarity:3, sell:0, desc:'晟轩给的，能开社区中心后门。后门通向哪儿他没说。' },
    { id:'fx16_plaque', name:'墙上的名牌', emoji:'🪧', kind:'souvenir', collect:'souvenir',
      rarity:4, sell:0, desc:'木头做的，刻着你的名字。翻过来背面还有一层旧字，被刨掉了。' }
  );
  const added = [];
  adds.forEach(it => {
    if (DATA.ITEMS[it.id]) return;
    const rec = Object.assign({}, it);
    if (!rec.desc && rec.text) rec.desc = rec.text;
    DATA.ITEMS[rec.id] = rec;
    ITEM_LIST.push(rec);
    added.push(rec.id);
  });
  if (typeof DATA.collectTotal === 'number')
    DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;
  DATA.FX16_ITEM_IDS = added;
})();

/* 深渊纪念品单独挂一份 id 列表，方便「纪念柜」统计 */
DATA.FX16_ABYSS_MEMORY.ids = DATA.FX16_ABYSS_MEMORY.items.map(x => x.id);
