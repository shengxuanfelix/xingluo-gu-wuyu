/* =========================================================
   data11.js —— FX1.4 系统数据（谷底深渊 / 新内容 / 收集系统）
   ---------------------------------------------------------
   加载顺序：data10.js 之后、core.js 之前。
   原则：能挂独立命名空间的绝不污染主表；必须进主表的（场景 /
   作物 / 宠物 / 物品）集中在此，便于统一同步回归断言。
   ========================================================= */
'use strict';

/* =========================================================
   一、新场景：谷底深渊（爬塔肉鸽卡牌）
   ========================================================= */
DATA.SCENES.push(
  { id:'abyss', name:'谷底深渊', emoji:'🕳️', desc:'带卡牌下潜，回合外攒装备，回合内组卡组', unlock:'ch:2' }
);

/* =========================================================
   二、新农作物：橘子（第 95 个触发隐藏事件）
   ========================================================= */
DATA.NEW_CROPS.push({
  key:'orange', name:'橘子', emoji:'🍊', seed:120, days:3, sell:210, exp:20,
  lv:2, seasons:[2,3], desc:'霜后更甜。村里人数橘子数到九十五就不数了，说等它自己熟。'
});

/* =========================================================
   三、新菜品（餐厅可买、可吃、可送）
   唯一数据源 = data10.js 的 DATA.NEW_FOODS；这里把它翻译成
   Diner 认识的 DATA.DISHES 结构并去重注册，避免两套 id 打架。
   ========================================================= */
DATA.FX14_FOOD_IDS = [];
(DATA.NEW_FOODS || []).forEach((f, i) => {
  if (DATA.DISHES.some(d => d.id === f.id)) { DATA.FX14_FOOD_IDS.push(f.id); return; }
  DATA.DISHES.push({
    id:f.id, name:f.name, emoji:f.emoji,
    tier: f.price >= 100 ? 2 : 1,
    price:f.price, stamina:f.stamina,
    buff:{ kind: (f.tags || []).indexOf('drink') >= 0 ? 'focus' :
                 ((f.tags || []).indexOf('fish') >= 0 ? 'fish' : 'stamina'),
           val:0.16, min:8 },
    input:{ p_flour:1, crop_radish:1 },
    desc:f.desc, tag:(f.tags || [])[0] || '新菜'
  });
  DATA.FX14_FOOD_IDS.push(f.id);
});
/* 额外两道系统菜（橘子彩蛋 / 星海剧院），与叙事包无冲突 */
[
  { id:'dish_orange', name:'蜜橘盏', emoji:'🍊', tier:2, price:220, stamina:34,
    buff:{ kind:'luck', val:0.18, min:10 }, input:{ crop_orange:1, p_sugar:1 },
    desc:'九十五号橘子熟那天，厨房多做了这一味。', tag:'点心' },
  { id:'dish_starlight', name:'星屑糖水', emoji:'✨', tier:3, price:480, stamina:46,
    buff:{ kind:'focus', val:0.35, min:20 }, input:{ p_sugar:2, gem_amethyst:1 },
    desc:'剧院散场后，后台永远温着一锅。', tag:'饮品' }
].forEach(d => { if (!DATA.DISHES.some(x => x.id === d.id)){ DATA.DISHES.push(d); DATA.FX14_FOOD_IDS.push(d.id); } });

/* =========================================================
   四、新宠物：仓鼠（命名「乐天」触发伊洛事件）
   ========================================================= */
DATA.PETS.push({
  id:'hamster', name:'仓鼠', emoji:'🐹', rarity:2, source:'egg', cost:0,
  minutes:6, prod:'prod_honey', coins:10,
  desc:'腮帮子能塞下整整一个橘子。有人说它听得懂人话。',
  like:'crop_orange'
});
DATA.petById = id => DATA.PETS.find(p => p.id === id) || null;   // 刷新闭包，纳入新宠物

/* =========================================================
   五、新增物品（武器 / 深渊道具 / 纪念 / 相册 / 专属戒）
   ========================================================= */
const FX14_ITEMS = [
  /* 谷底深渊：回合外成长 */
  { id:'abyss_blade',   name:'裂隙短刃',   emoji:'🗡️', kind:'weapon',   sell:0, rarity:2, collect:'abyss', desc:'铁匠崔师傅用深层星脉的边角料打的，越往下越亮。' },
  { id:'abyss_pick',    name:'回声矿镐',   emoji:'⛏️', kind:'weapon',   sell:0, rarity:3, collect:'abyss', desc:'敲在石壁上，会先听见三天后的回声。' },
  { id:'abyss_lantern', name:'提灯',       emoji:'🏮', kind:'relic',    sell:0, rarity:2, collect:'abyss', desc:'灯火只照脚下三格，深渊里没人劝你走快。' },
  { id:'abyss_charm',   name:'静音护符',   emoji:'🔕', kind:'relic',    sell:0, rarity:3, collect:'abyss', desc:'戴着它，剧院午夜多的那一声钟就听不见了。' },
  { id:'abyss_map',     name:'无刻度地图', emoji:'🗺️', kind:'relic',    sell:0, rarity:3, collect:'abyss', desc:'上面没有层数，只有一行行正字刻痕。' },
  { id:'abyss_core',    name:'深渊核',     emoji:'🟣', kind:'material', sell:900, rarity:4, collect:'abyss', desc:'第 10 层的守卫碎成的，拿在手里是温的。' },
  { id:'abyss_card',    name:'残页卡',     emoji:'🃏', kind:'material', sell:120, rarity:2, collect:'abyss', desc:'爬塔途中捡到的卡面，边缘磨损得看不出花色。' },
  /* 收集 / 剧情纪念 */
  { id:'fx_caibao_seal',name:'菜包之印',   emoji:'🥬', kind:'souvenir', sell:0, rarity:4, collect:'souvenir', desc:'五十个菜包换来的。背面写着「你通过了考验」。' },
  { id:'fx_maple_leaf', name:'不落的枫叶', emoji:'🍁', kind:'souvenir', sell:0, rarity:3, collect:'souvenir', desc:'整片林场都是枫树那天，它落下来却没枯。' },
  { id:'fx_hamster_bell',name:'乐天的铃',  emoji:'🔔', kind:'souvenir', sell:0, rarity:3, collect:'souvenir', desc:'仓鼠项圈上的，摇一摇钓鱼会有好运。' },
  { id:'fx_orange95',   name:'第九十五号橘子', emoji:'🍊', kind:'souvenir', sell:0, rarity:4, collect:'souvenir', desc:'数到它的时候，剧院多了一位嘉宾。' },
  { id:'fx_lore_page',  name:'无名残页',   emoji:'📄', kind:'relic',    sell:0, rarity:3, collect:'relic', desc:'字迹很像村志，但村志里没有这一页。' },
  { id:'fx_album',      name:'回忆相册',   emoji:'📔', kind:'souvenir', sell:0, rarity:4, collect:'souvenir', desc:'晟轩每年寄一封信，照片都夹在这里。' },
  { id:'fx_sx_letter',  name:'晟轩的信',   emoji:'✉️', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'字写得很挤，像怕纸不够用。' },
  { id:'ring_tianyi',   name:'天依的次元戒', emoji:'💍', kind:'gift',   sell:0, rarity:4, collect:'souvenir', desc:'和洛天依成婚用的戒指，泛着 #66CCFF 的光。' },
  { id:'ring_juzi',     name:'橘香戒',     emoji:'💍', kind:'gift',     sell:0, rarity:4, collect:'souvenir', desc:'晟轩托人打的，最后自己没收回去。' }
];
const _fx14NewItems = [];
FX14_ITEMS.forEach(it => {
  if (!DATA.ITEMS[it.id]){ DATA.ITEMS[it.id] = it; ITEM_LIST.push(it); _fx14NewItems.push(it.id); }
});
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;
DATA.FX14_ITEM_IDS = _fx14NewItems.slice();

/* 新图鉴分类 */
DATA.COLLECT_CATS.push(
  { id:'abyss', name:'深渊遗物', emoji:'🕳️', reward:{ coins:2600, exp:420, items:{ abyss_card:5 } } }
);

/* =========================================================
   六、作物/宠物对应的物品条目（必须在 CROPS 合并前登记）
   ========================================================= */
(function registerFX14Produce(){
  const adds = [
    { id:'crop_orange', name:'橘子', emoji:'🍊', kind:'crop', sell:210, rarity:2,
      collect:'crop', desc:'霜后更甜。数到第九十五个，山谷会记住。' },
    { id:'pet_hamster', name:'仓鼠', emoji:'🐹', kind:'pet', sell:0, rarity:2,
      collect:'pet', desc:'腮帮子能塞下整整一个橘子。' }
  ];
  const dishAdds = DATA.DISHES.filter(d => DATA.FX14_FOOD_IDS.indexOf(d.id) >= 0)
    .map(d => ({ id:d.id, name:d.name, emoji:d.emoji, kind:'cuisine', sell:d.price,
                 rarity:d.tier, collect:'cuisine',
                 desc:d.desc + '（+' + d.stamina + ' 体力，' + (d.buff ? d.buff.min : 8) +
                      ' 分钟' + DATA.BUFF_NAMES(d.buff ? d.buff.kind : 'stamina') + '）' }));
  adds.concat(dishAdds).forEach(it => {
    if (!DATA.ITEMS[it.id]){ DATA.ITEMS[it.id] = it; ITEM_LIST.push(it); }
  });
  DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;
})();

/* =========================================================
   七、谷底深渊：层数 / 敌人 / 卡牌 / 武器成长
   与 kubejs/server_scripts/card_battle_system.js 的
   CARD_LIBRARY / ENEMY_LIBRARY 同构，浏览器侧独立一份便于渲染
   ========================================================= */
DATA.ABYSS = {
  floors: 12,
  energyPerTurn: 3,
  handSize: 5,
  layerNames: ['回声阶','锈铁阶','枯井阶','无灯阶','刻痕阶','倒影阶','哑钟阶','合影阶','空席阶','正字阶','未名阶','谷底'],
  /* 武器：回合外成长，爬塔前在矿洞/铁匠/加工坊获得或升级 */
  weapons: [
    { id:'abyss_blade',   name:'裂隙短刃', lv:1, atk:0, hp:0, energy:0, draw:0, desc:'初始武器' },
    { id:'abyss_pick',    name:'回声矿镐', lv:1, atk:2, hp:0, energy:0, draw:0, desc:'每升 1 级，所有攻击 +1' },
    { id:'abyss_lantern', name:'提灯',     lv:1, atk:0, hp:8, energy:0, draw:0, desc:'每升 1 级，最大生命 +6' },
    { id:'abyss_charm',   name:'静音护符', lv:1, atk:0, hp:0, energy:1, draw:0, desc:'每 3 级 +1 起始能量' },
    { id:'abyss_map',     name:'无刻度地图',lv:1, atk:0, hp:0, energy:0, draw:1, desc:'每 2 级 +1 起始抽牌' }
  ],
  weaponMaxLv: 6,
  weaponUpgradeCost: { 'bar_copper':2, 'bar_iron':2, 'coal':3 },
  /* 卡牌：回合内卡组构建 */
  cards: [
    { id:'strike',      name:'打击',     cost:1, type:'ATTACK', rarity:1, target:'SINGLE', emoji:'⚔️', effects:[{type:'DAMAGE',value:6}], desc:'造成 6 点伤害。' },
    { id:'defend',      name:'防御',     cost:1, type:'SKILL',  rarity:1, target:'SELF',   emoji:'🛡️', effects:[{type:'BLOCK',value:5}], desc:'获得 5 点格挡。' },
    { id:'bash',        name:'易伤重击', cost:2, type:'ATTACK', rarity:1, target:'SINGLE', emoji:'🔨', effects:[{type:'DAMAGE',value:8},{type:'BUFF',name:'VULNERABLE',value:2,target:'ENEMY'}], desc:'造成 8 点伤害，给予 2 层易伤。' },
    { id:'cleave',      name:'横扫',     cost:1, type:'ATTACK', rarity:1, target:'ALL',    emoji:'🌊', effects:[{type:'DAMAGE_ALL',value:5}], desc:'对所有敌人造成 5 点伤害。' },
    { id:'quickstep',   name:'疾行',     cost:0, type:'SKILL',  rarity:2, target:'SELF',   emoji:'💨', effects:[{type:'DRAW',value:2}], desc:'抽 2 张牌。' },
    { id:'focus',       name:'凝神',     cost:0, type:'SKILL',  rarity:2, target:'SELF',   emoji:'✨', effects:[{type:'ENERGY',value:1}], desc:'获得 1 点能量，抽 1 张牌。' },
    { id:'ironwill',    name:'铁意',     cost:1, type:'POWER',  rarity:2, target:'SELF',   emoji:'💪', effects:[{type:'GAIN_STRENGTH',value:2}], desc:'获得 2 点力量。' },
    { id:'poisonvial',  name:'毒瓶',     cost:1, type:'SKILL',  rarity:2, target:'SINGLE', emoji:'🧪', effects:[{type:'APPLY_POISON',value:4}], desc:'给予 4 层中毒。' },
    { id:'twinstrike',  name:'双刺',     cost:1, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🗡️', effects:[{type:'MULTI_HIT',value:4,times:2}], desc:'造成 2 次 4 点伤害。' },
    { id:'mend',        name:'回响疗愈', cost:1, type:'SKILL',  rarity:2, target:'SELF',   emoji:'💚', effects:[{type:'HEAL',value:7}], desc:'回复 7 点生命。' },
    { id:'bulwark',     name:'壁垒',     cost:2, type:'SKILL',  rarity:3, target:'SELF',   emoji:'🏰', effects:[{type:'BLOCK',value:12},{type:'BUFF',name:'DEXTERITY',value:1,target:'SELF'}], desc:'获得 12 格挡与 1 层敏捷。' },
    { id:'starfall',    name:'星屑落',   cost:2, type:'ATTACK', rarity:3, target:'ALL',    emoji:'⭐', effects:[{type:'DAMAGE_ALL',value:10},{type:'DRAW',value:1}], desc:'对所有敌人造成 10 点伤害，抽 1 张。' },
    { id:'echo',        name:'回声',     cost:1, type:'SKILL',  rarity:3, target:'SELF',   emoji:'🔁', effects:[{type:'DRAW',value:3}], desc:'抽 3 张牌，消耗。', exhaust:true },
    { id:'abyssgaze',   name:'深渊凝视', cost:3, type:'POWER',  rarity:4, target:'SELF',   emoji:'🕳️', effects:[{type:'GAIN_STRENGTH',value:3},{type:'BUFF',name:'THORNS',value:3,target:'SELF'}], desc:'获得 3 力量与 3 荆棘。' }
  ],
  /* 敌人按层数缩放；intent 与 KubeJS 引擎同构 */
  enemies: [
    { id:'echo_rat',    name:'回声鼠',   emoji:'🐀', hp:22,  floor:[1,3],   intents:[{type:'ATTACK',value:6},{type:'DEFEND',value:4}] },
    { id:'rust_golem',  name:'锈铁傀儡', emoji:'🗿', hp:38,  floor:[2,5],   intents:[{type:'ATTACK',value:9},{type:'BUFF',name:'STRENGTH',value:2}] },
    { id:'well_shade',  name:'井影',     emoji:'🌑', hp:34,  floor:[3,6],   intents:[{type:'DEBUFF',name:'WEAK',value:2},{type:'ATTACK',value:8}] },
    { id:'bell_keeper', name:'守钟人',   emoji:'🔔', hp:48,  floor:[5,8],   intents:[{type:'ATTACK',value:11},{type:'DEBUFF',name:'FRAIL',value:2}] },
    { id:'tally_wall',  name:'刻痕墙',   emoji:'🧱', hp:62,  floor:[7,10],  intents:[{type:'DEFEND',value:12},{type:'ATTACK',value:14}] },
    { id:'no_name',     name:'未名者',   emoji:'👤', hp:96,  floor:[12,12], intents:[{type:'ATTACK',value:16},{type:'DEBUFF',name:'VULNERABLE',value:2},{type:'ATTACK',value:20}] }
  ],
  /* 伴侣加成：现实伴侣 / 剧院伴侣分别给不同 meta */
  companionBonus: {
    npc:  { maxHp:12, energy:0, strength:0, desc:'伴侣替你收拾了行囊 · 最大生命 +12' },
    diva: { maxHp:0,  energy:1, strength:0, desc:'歌声在阶壁间回响 · 起始能量 +1' },
    both: { maxHp:12, energy:1, strength:1, desc:'两个人都来了 · 生命 +12 / 能量 +1 / 力量 +1' }
  },
  floorReward: (f) => ({ coins: 60 + f * 35, exp: 20 + f * 12, abyss_card: 1 + Math.floor(f / 3) })
};

/* =========================================================
   八、八卦收集图鉴 / 隐故事线 / 回忆相册 的静态配置
   叙事正文在 data10.js，这里只放系统参数
   ========================================================= */
DATA.FX14 = {
  /* 八卦图鉴：集齐一组触发隐藏事件 */
  gossipSetRewardCoins: 260,
  /* 隐故事线：四条线索 */
  loreClues: [
    { id:'well',     name:'井',     emoji:'🪣', fragments:9 },
    { id:'bell',     name:'钟',     emoji:'🔔', fragments:9 },
    { id:'portrait', name:'合影',   emoji:'🖼️', fragments:9 },
    { id:'tally',    name:'刻痕',   emoji:'📏', fragments:9 }
  ],
  /* 回忆相册：每 40 天（一个游戏年）晟轩寄一封信 */
  albumYearDays: 40,
  /* 菜包彩蛋 */
  caibaoThreshold: 50,
  /* 橘子彩蛋 */
  orangeThreshold: 95,
  /* 晟轩追求线：鼓励后 N 天成婚 */
  courtshipDays: 3,
  /* 枫树满格 */
  mapleFullRequired: 'all'
};

/* 枫树：林场已有 maple，这里登记彩蛋用的判定键 */
DATA.FX14.MAPLE_KEY = 'maple';

/* =========================================================
   九、新角色展示元数据（供 UI 层统一生成卡片）
   注意：不写进 DATA.NPCS / DATA.ROMANCE，避免破坏既有数量断言；
   好感由 FX14.aff 独立管理，仅菜包姑娘可约会。
   ========================================================= */
DATA.FX14_NPCS = [
  { id:'caibao', name:'菜包',     emoji:'🥬', color:'#8FBF63', place:'广场',
    role:'自称菜包之神的使者', bio:'认真到有点荒诞，把吃菜包称作「通过考验」。每天都记着你吃了几个。',
    romance:true,  scene:'social' },
  { id:'caibao_god', name:'菜包之神', emoji:'✨', color:'#C7E39A', place:'井台',
    role:'只在第五十个菜包之后现身', bio:'没人见过，但井台边那只碗每天都是洗干净的。',
    romance:false, scene:'social' },
  { id:'juzi',  name:'橘子小黑', emoji:'🍊', color:'#F2A65A', place:'广场',
    role:'温柔大方的姑娘', bio:'笑起来不说话。晟轩为了她，第一次没拿村务当借口。',
    romance:false, scene:'social' },
  { id:'yiluo', name:'伊洛',     emoji:'🎣', color:'#7FB8D8', place:'钓场',
    role:'喜欢推理游戏和钓鱼', bio:'可爱善良，只记得住陪仓鼠玩、带鱼来的人。送礼物她是不收的。',
    romance:false, scene:'fishing' },
  { id:'fengge', name:'枫哥',    emoji:'🍁', color:'#C4593A', place:'林场',
    role:'两米高的战锤爱好者', bio:'嘴里常念「为了帝皇」，转头却会帮小孩把风筝从枝上摘下来。',
    romance:false, scene:'forest' },
  { id:'ju',    name:'鞠婧祎',   emoji:'🌸', color:'#F5A9B8', place:'星海剧院',
    role:'剧院特邀嘉宾', bio:'台上一贯齐整，台下肯把每个动作反复练到稳。只唱三首，不设应援色。',
    romance:false, scene:'theatre' }
];

/* 让 dishById 纳入新菜品（data4.js 的定义是闭包，刷新一次） */
DATA.dishById = id => DATA.DISHES.find(d => d.id === id) || null;
