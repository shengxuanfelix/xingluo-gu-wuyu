/* =========================================================
   data.js —— 全部游戏内容的配置表
   ---------------------------------------------------------
   想加内容？只改这个文件即可：
   · 加物品  → ITEMS
   · 加配方  → BREW / SMELT / FORGE
   · 加收集品 → COLLECT_CATS + ITEMS 里 collect 字段
   · 加献祭包 → BUNDLES（天然线性，后一个需要前一个完成）
   · 加剧情  → STORY
   · 加场景  → SCENES（配合 ui.js 里的 renderScene 分支）
   ========================================================= */
'use strict';

const Hooks = {
  _m: {},
  on(name, fn){ (this._m[name] || (this._m[name] = [])).push(fn); },
  fire(name, payload){
    const list = this._m[name] || [];
    for (let i = 0; i < list.length; i++){
      try { list[i](payload || {}); }
      catch (e){ console.error('[hook:' + name + ']', e); }
    }
  }
};

const DATA = {};

/* ---------- 场景 ---------- */
DATA.SCENES = [
  { id:'town',     name:'小镇',   emoji:'🏘️', desc:'公告板、居民、木匠与杂货铺', unlock:null },
  { id:'mine',     name:'矿洞',   emoji:'⛏️', desc:'往深处挖，矿石与古物都在下面', unlock:'ch:2' },
  { id:'forge',    name:'铁匠铺', emoji:'🔨', desc:'熔炼矿锭，打造更好的工具',   unlock:'ch:3' },
  { id:'cellar',   name:'酒窖',   emoji:'🍷', desc:'把作物酿成更值钱的佳酿',     unlock:'bundle:spring' },
  { id:'museum',   name:'陈列室', emoji:'🏛️', desc:'图鉴、陈列与山谷献祭包',     unlock:null },
];

/* ---------- 物品总表 ----------
   kind: crop | ore | material | bar | gem | relic | drink | souvenir
   collect: 属于哪个图鉴分类（不写则只进背包，不进图鉴）
   rarity: 1 普通 / 2 稀有 / 3 史诗 / 4 传说
*/
const ITEM_LIST = [
  // 作物（收获时若关闭「自动出售」则入库）
  { id:'crop_parsnip', name:'萝卜',       emoji:'🥕', kind:'crop', sell:44,   rarity:1, collect:'crop', desc:'春天最早熟的根菜，祖父最常种它。' },
  { id:'crop_potato',  name:'土豆',       emoji:'🥔', kind:'crop', sell:108,  rarity:1, collect:'crop', desc:'一株有时能挖出好几个。' },
  { id:'crop_tomato',  name:'番茄',       emoji:'🍅', kind:'crop', sell:210,  rarity:2, collect:'crop', desc:'多汁，酿成酒意外地香。' },
  { id:'crop_corn',    name:'玉米',       emoji:'🌽', kind:'crop', sell:390,  rarity:2, collect:'crop', desc:'秋日祭上必不可少的作物。' },
  { id:'crop_pumpkin', name:'南瓜',       emoji:'🎃', kind:'crop', sell:800,  rarity:3, collect:'crop', desc:'沉甸甸的，一个能顶半个月伙食。' },
  { id:'crop_star',    name:'星之果',     emoji:'⭐', kind:'crop', sell:2200, rarity:4, collect:'crop', desc:'只在山谷最安静的夜里成熟。' },

  // 矿洞产出
  { id:'ore_copper', name:'铜矿石', emoji:'🟠', kind:'ore', sell:18,  rarity:1, collect:'mineral', desc:'浅层常见，熔成铜锭能做基础工具。' },
  { id:'ore_iron',   name:'铁矿石', emoji:'⚙️', kind:'ore', sell:32,  rarity:1, collect:'mineral', desc:'中层开始多起来。' },
  { id:'ore_gold',   name:'金矿石', emoji:'🟡', kind:'ore', sell:70,  rarity:2, collect:'mineral', desc:'深层才有，锻高级工具要用到。' },
  { id:'coal',       name:'煤',     emoji:'⬛', kind:'material', sell:10, rarity:1, collect:'mineral', desc:'熔炉的燃料，也挺压秤。' },
  { id:'stone',      name:'石头',   emoji:'🪨', kind:'material', sell:6,  rarity:1, collect:'mineral', desc:'扩建田地要用一大批。' },
  { id:'wood',       name:'木材',   emoji:'🪵', kind:'material', sell:6,  rarity:1, collect:'mineral', desc:'后山砍来的，木匠按捆收。' },
  { id:'quartz',     name:'石英',   emoji:'🔮', kind:'gem', sell:55, rarity:2, collect:'mineral', desc:'透亮，馆长说它以前是祭器碎片。' },

  // 宝石
  { id:'gem_amethyst', name:'紫水晶', emoji:'🟣', kind:'gem', sell:120, rarity:2, collect:'mineral', desc:'浅层偶尔能捡到，居民很喜欢。' },
  { id:'gem_ruby',     name:'红宝石', emoji:'🔴', kind:'gem', sell:210, rarity:3, collect:'mineral', desc:'在火把下会发暗红的光。' },
  { id:'gem_emerald',  name:'祖母绿', emoji:'🟢', kind:'gem', sell:320, rarity:3, collect:'mineral', desc:'深层矿脉里的意外之喜。' },
  { id:'gem_diamond',  name:'钻石',   emoji:'💎', kind:'gem', sell:750, rarity:4, collect:'mineral', desc:'据说星辉献祭需要它。' },

  // 熔炼产物
  { id:'bar_copper', name:'铜锭', emoji:'🟤', kind:'bar', sell:70,  rarity:1, desc:'两块铜矿石加一块煤熔成。' },
  { id:'bar_iron',   name:'铁锭', emoji:'⬜', kind:'bar', sell:150, rarity:2, desc:'工具升级的主力材料。' },
  { id:'bar_gold',   name:'金锭', emoji:'🟨', kind:'bar', sell:380, rarity:3, desc:'金色洒水壶的核心。' },

  // 古物（收藏）
  { id:'relic_doll',    name:'古代玩偶', emoji:'🗿', kind:'relic', sell:90,  rarity:2, collect:'relic', desc:'泥烧的小人，眉眼还看得清。' },
  { id:'relic_scroll',  name:'矮人卷轴', emoji:'📜', kind:'relic', sell:110, rarity:2, collect:'relic', desc:'上面的字没人认得全。' },
  { id:'relic_arrow',   name:'史前箭头', emoji:'🏹', kind:'relic', sell:130, rarity:2, collect:'relic', desc:'打磨得异常锋利。' },
  { id:'relic_spoon',   name:'锈勺子',   emoji:'🥄', kind:'relic', sell:80,  rarity:1, collect:'relic', desc:'谁家的餐具会埋在矿里呢？' },
  { id:'relic_jewel',   name:'精灵饰件', emoji:'💠', kind:'relic', sell:260, rarity:3, collect:'relic', desc:'靠近时会微微发凉。' },
  { id:'relic_egg',     name:'恐龙蛋',   emoji:'🥚', kind:'relic', sell:340, rarity:3, collect:'relic', desc:'馆长见到它差点叫出声。' },
  { id:'relic_glass',   name:'古代玻璃', emoji:'🪟', kind:'relic', sell:150, rarity:2, collect:'relic', desc:'薄得像一片凝固的水。' },
  { id:'relic_star',    name:'星之碎片', emoji:'🌠', kind:'relic', sell:900, rarity:4, collect:'relic', desc:'只在最深处的夜里闪光。' },
  { id:'geode',         name:'晶洞',     emoji:'🪩', kind:'material', sell:40, rarity:2, desc:'拿去铁匠铺敲开，里面藏着古物。' },

  // 佳酿
  { id:'drink_parsnip', name:'春野白',   emoji:'🍶', kind:'drink', sell:160,  rarity:1, collect:'drink', desc:'清冽带一点土腥气，回甘意外地长。' },
  { id:'drink_potato',  name:'雾岭烈酒', emoji:'🥃', kind:'drink', sell:360,  rarity:1, collect:'drink', desc:'矿工们最认这一口。' },
  { id:'drink_tomato',  name:'红霞酿',   emoji:'🍷', kind:'drink', sell:700,  rarity:2, collect:'drink', desc:'颜色漂亮，酒馆愿意出高价。' },
  { id:'drink_corn',    name:'金穗威士忌',emoji:'🍾', kind:'drink', sell:1280, rarity:2, collect:'drink', desc:'要在桶里多放一阵才够味。' },
  { id:'drink_pumpkin', name:'南瓜陈酿', emoji:'🍯', kind:'drink', sell:2500, rarity:3, collect:'drink', desc:'丰收祭的指定用酒。' },
  { id:'drink_star',    name:'星辉蜜酒', emoji:'✨', kind:'drink', sell:6800, rarity:4, collect:'drink', desc:'喝下去像看见一整片夜空。' },

  // 剧情纪念品
  { id:'souvenir_letter', name:'祖父的信', emoji:'✉️', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'「把这块地交给你，我放心。」' },
  { id:'souvenir_key',    name:'旧酒窖钥匙',emoji:'🗝️', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'镇长从抽屉最底下翻出来的。' },
  { id:'souvenir_pick',   name:'矿工徽章', emoji:'⛏️', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'崔师傅拿边角料磨的，背面刻了个歪歪的「山」字。' },
  { id:'souvenir_cup',    name:'品鉴银杯', emoji:'🏆', kind:'souvenir', sell:0, rarity:3, collect:'souvenir', desc:'第一桶佳酿的纪念。' },
  { id:'souvenir_crown',  name:'山谷花冠', emoji:'👑', kind:'souvenir', sell:0, rarity:4, collect:'souvenir', desc:'献祭全部完成那天的礼物。' },
];

DATA.ITEMS = {};
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.item = id => DATA.ITEMS[id] || { id:id, name:id, emoji:'❔', kind:'misc', sell:0, rarity:1, desc:'' };

DATA.COLLECT_CATS = [
  { id:'crop',     name:'作物图鉴', emoji:'🌾', reward:{ coins:300, exp:60 } },
  { id:'mineral',  name:'矿物图鉴', emoji:'🪨', reward:{ coins:400, exp:80 } },
  { id:'relic',    name:'古物图鉴', emoji:'🏺', reward:{ coins:600, exp:120 } },
  { id:'drink',    name:'佳酿酒谱', emoji:'🍷', reward:{ coins:800, exp:160 } },
  { id:'souvenir', name:'旅途纪念', emoji:'🎖️', reward:{ coins:1000, exp:200 } },
];
DATA.collectIds = cat => ITEM_LIST.filter(i => i.collect === cat).map(i => i.id);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;

/* ---------- 矿洞 ---------- */
DATA.MINE_LAYERS = [
  {
    id:'shallow', name:'浅层矿道', emoji:'🟩', cost:6, unlock:null,
    desc:'铜矿、煤、木材与石头，偶尔有紫水晶',
    loot:[
      { id:'ore_copper', w:26, n:[1,3] }, { id:'coal', w:22, n:[1,3] },
      { id:'stone', w:20, n:[1,4] }, { id:'wood', w:14, n:[1,3] },
      { id:'geode', w:8, n:[1,1] }, { id:'gem_amethyst', w:6, n:[1,1] },
      { id:'relic_spoon', w:4, n:[1,1] }
    ]
  },
  {
    id:'mid', name:'中层矿脉', emoji:'🟧', cost:11, unlock:'ch:3',
    desc:'铁矿石、石英、古物开始出现',
    loot:[
      { id:'ore_iron', w:24, n:[1,3] }, { id:'ore_copper', w:14, n:[1,2] },
      { id:'coal', w:16, n:[2,4] }, { id:'quartz', w:12, n:[1,2] },
      { id:'geode', w:12, n:[1,2] }, { id:'gem_ruby', w:8, n:[1,1] },
      { id:'relic_doll', w:5, n:[1,1] }, { id:'relic_scroll', w:5, n:[1,1] },
      { id:'relic_arrow', w:4, n:[1,1] }
    ]
  },
  {
    id:'deep', name:'深层星脉', emoji:'🟥', cost:17, unlock:'bundle:mine',
    desc:'金矿、祖母绿、钻石与星之碎片',
    loot:[
      { id:'ore_gold', w:22, n:[1,3] }, { id:'ore_iron', w:14, n:[1,3] },
      { id:'quartz', w:12, n:[1,2] }, { id:'gem_emerald', w:12, n:[1,1] },
      { id:'gem_ruby', w:10, n:[1,1] }, { id:'geode', w:10, n:[1,2] },
      { id:'gem_diamond', w:7, n:[1,1] }, { id:'relic_jewel', w:5, n:[1,1] },
      { id:'relic_egg', w:4, n:[1,1] }, { id:'relic_glass', w:3, n:[1,1] },
      { id:'relic_star', w:1, n:[1,1] }
    ]
  }
];

/* ---------- 酿酒 ----------
   minutes 用真实分钟；ready 之后继续陈酿会升品质（银/金），最多再加 2 倍时间
*/
DATA.BREW = [
  { id:'drink_parsnip', name:'春野白',     input:{ crop_parsnip:2 }, minutes:3,  unlock:null,          lv:1 },
  { id:'drink_potato',  name:'雾岭烈酒',   input:{ crop_potato:2 },  minutes:4,  unlock:null,          lv:2 },
  { id:'drink_tomato',  name:'红霞酿',     input:{ crop_tomato:2 },  minutes:5,  unlock:'ch:4',        lv:3 },
  { id:'drink_corn',    name:'金穗威士忌', input:{ crop_corn:2 },    minutes:6,  unlock:'bundle:river',lv:5 },
  { id:'drink_pumpkin', name:'南瓜陈酿',   input:{ crop_pumpkin:2 }, minutes:8,  unlock:'bundle:craft',lv:7 },
  { id:'drink_star',    name:'星辉蜜酒',   input:{ crop_star:1, quartz:1 }, minutes:10, unlock:'ch:8', lv:9 },
];

/* ---------- 熔炼 ---------- */
DATA.SMELT = [
  { id:'bar_copper', input:{ ore_copper:2, coal:1 }, coins:0,   unlock:null },
  { id:'bar_iron',   input:{ ore_iron:2, coal:1 },   coins:0,   unlock:'ch:3' },
  { id:'bar_gold',   input:{ ore_gold:2, coal:2 },   coins:0,   unlock:'bundle:mine' },
];

/* ---------- 锻造 / 工具 ----------
   effect 由 world.js 的 bonus() 读取
*/
DATA.FORGE = [
  { id:'tool_water2', name:'铜制洒水壶', emoji:'🚿', coins:220,  input:{ bar_copper:2 }, unlock:null,
    desc:'每天清晨自动浇好 6 块地', effect:{ autoWater:6 } },
  { id:'tool_water3', name:'金色洒水壶', emoji:'🌊', coins:1200, input:{ bar_gold:2, bar_iron:2 }, unlock:'bundle:harvest',
    desc:'每天清晨全场自动浇水', effect:{ autoWater:999 } },
  { id:'tool_hoe2',   name:'精铁锄头',   emoji:'🪓', coins:260,  input:{ bar_iron:1, wood:4 }, unlock:'ch:3',
    desc:'播种 / 收获体力消耗 -1', effect:{ staminaOff:1 } },
  { id:'tool_hoe3',   name:'星纹农具',   emoji:'🌠', coins:900,  input:{ bar_gold:1, quartz:2 }, unlock:'ch:7',
    desc:'体力消耗再 -1，收获额外 +1 作物', effect:{ staminaOff:1, extraCrop:1 } },
  { id:'tool_pick2',  name:'强化矿镐',   emoji:'⛏️', coins:300,  input:{ bar_iron:2 }, unlock:'ch:3',
    desc:'挖矿体力 -3，稀有掉落概率提升', effect:{ mineOff:3, luck:0.15 } },
  { id:'ring_luck',   name:'幸运指环',   emoji:'💍', coins:480,  input:{ gem_amethyst:2, bar_copper:1 }, unlock:null,
    desc:'✨ 精灵更常出现，古物掉率提升', effect:{ luck:0.25 } },
  { id:'barrel_up',   name:'增设酒桶',   emoji:'🛢️', coins:400,  input:{ wood:8, bar_copper:1 }, unlock:null,
    desc:'酒窖桶位 +1（可重复打造，最多 6 个）', effect:{ barrel:1 }, repeat:true, maxRepeat:4 },
  { id:'bag_up',      name:'大容量背篓', emoji:'🎒', coins:520,  input:{ wood:10, bar_iron:1 }, unlock:null,
    desc:'每日体力上限 +30（可重复 2 次）', effect:{ maxStamina:30 }, repeat:true, maxRepeat:2 },
];

/* ---------- 田地扩建 ---------- */
DATA.EXPANSIONS = [
  { lv:1, plots:25, coins:600,   input:{ wood:8,  stone:8 },               unlock:'ch:2',  name:'开垦东边一角' },
  { lv:2, plots:30, coins:1600,  input:{ wood:14, stone:16, bar_copper:1 }, unlock:'ch:6',  name:'清出果树旧址' },
  { lv:3, plots:40, coins:4200,  input:{ wood:24, stone:30, bar_iron:2 },   unlock:'bundle:craft', name:'推平南坡' },
  { lv:4, plots:50, coins:11000, input:{ wood:40, stone:50, bar_gold:2 },   unlock:'bundle:harvest', name:'整片山谷都是你的' },
];
DATA.plotsFor = lv => lv <= 0 ? 20 : (DATA.EXPANSIONS[lv-1] ? DATA.EXPANSIONS[lv-1].plots : 50);

/* ---------- 献祭包（线性成长收集主线） ---------- */
DATA.BUNDLES = [
  { id:'spring', name:'春日献祭包', emoji:'🌱', desc:'把第一批收成留给山谷',
    need:{ crop_parsnip:1, crop_potato:1, wood:2 },
    reward:{ coins:260, exp:60, items:{ souvenir_key:1 }, unlock:'scene:cellar', toast:'旧酒窖的钥匙到手了！' } },
  { id:'mine', name:'矿工献祭包', emoji:'⛏️', desc:'崔师傅说，头一炉得留一块在矿口',
    need:{ bar_copper:1, coal:2, stone:3 },
    reward:{ coins:420, exp:100, items:{ souvenir_pick:1 }, unlock:'layer:deep', toast:'深层星脉开放了' } },
  { id:'river', name:'河谷献祭包', emoji:'💧', desc:'河湾里捞上来的小东西',
    need:{ gem_amethyst:1, relic_doll:1, crop_tomato:1 },
    reward:{ coins:700, exp:160, effect:{ barrel:1 }, toast:'酒馆送来一只旧酒桶 · 桶位 +1' } },
  { id:'craft', name:'工匠献祭包', emoji:'🔨', desc:'手艺人们凑的一份礼',
    need:{ drink_parsnip:1, bar_iron:1, wood:5 },
    reward:{ coins:1300, exp:260, items:{ souvenir_cup:1 }, unlock:'expand:3', toast:'木匠愿意帮你推平南坡了' } },
  { id:'harvest', name:'丰收献祭包', emoji:'🎃', desc:'秋祭桌上不能空着',
    need:{ crop_corn:1, crop_pumpkin:1, drink_corn:1 },
    reward:{ coins:2600, exp:420, unlock:'expand:4', toast:'整片山谷的地契都归你了' } },
  { id:'starlight', name:'星辉献祭包', emoji:'🌌', desc:'最后，把星光也还给它',
    need:{ drink_star:1, gem_diamond:1, relic_star:1 },
    reward:{ coins:8000, exp:900, items:{ souvenir_crown:1 }, unlock:'ending', toast:'山谷的春天回来了' } },
];

/* ---------- 生涯阶梯（动作型线性成长） ---------- */
DATA.GROWTH = [
  { id:'g1', name:'初来乍到', emoji:'🌱', req:{ harvest:3 },                 reward:{ coins:120, exp:30 },  text:'收获 3 次作物' },
  { id:'g2', name:'下矿的人', emoji:'⛏️', req:{ mine:5 },                    reward:{ coins:220, exp:50 },  text:'挖矿 5 次' },
  { id:'g3', name:'第一炉火', emoji:'🔥', req:{ smelt:2 },                   reward:{ coins:320, exp:70 },  text:'熔炼 2 次' },
  { id:'g4', name:'藏家',     emoji:'🏺', req:{ found:8 },                   reward:{ coins:500, exp:110 }, text:'发现 8 件收藏品' },
  { id:'g5', name:'酿酒师',   emoji:'🍷', req:{ brew:3 },                    reward:{ coins:700, exp:150 }, text:'酿出 3 桶酒' },
  { id:'g6', name:'山谷名人', emoji:'🤝', req:{ hearts:6 },                  reward:{ coins:1000, exp:220 },text:'居民好感合计 6 颗心' },
  { id:'g7', name:'田野主人', emoji:'🌾', req:{ plots:40 },                  reward:{ coins:1600, exp:300 },text:'田地扩建到 40 块' },
  { id:'g8', name:'四季轮回', emoji:'🎪', req:{ harvest:60, brew:8, mine:20 },reward:{ coins:3000, exp:500 }, text:'收获 60 次 · 酿 8 桶 · 挖矿 20 次' },
];

/* ---------- 技能 ---------- */
DATA.SKILLS = [
  { id:'farming', name:'农耕', emoji:'🌾', per:12, max:10, desc:'每级收获售价 +2%' },
  { id:'mining',  name:'采矿', emoji:'⛏️', per:8,  max:10, desc:'每级挖矿额外掉落概率 +3%' },
  { id:'brewing', name:'酿酒', emoji:'🍷', per:5,  max:10, desc:'每级佳酿售价 +3%' },
  { id:'forging', name:'锻造', emoji:'🔨', per:5,  max:10, desc:'每级熔炼额外产出概率 +4%' },
];

/* ---------- 居民 ---------- */
DATA.NPCS = [
  { id:'lewis',  name:'孙叔', emoji:'🎩', role:'村长，兼管公告板和钥匙',
    likes:['crop_parsnip','drink_tomato','gem_amethyst'],
    hello:['地契在我抽屉里搁了半年，你可算来了。','东头那块地的草比我人还高，慢慢收拾吧。'] },
  { id:'clint',  name:'崔师傅', emoji:'🧔', role:'打铁、修农具，也修自行车',
    likes:['ore_iron','bar_copper','gem_ruby','drink_potato'],
    hello:['炉子生着呢，有矿石就搁窗台上。','别站太近，火星子不认人。'] },
  { id:'gus',    name:'葛掌柜', emoji:'🍻', role:'路口小酒馆，柜台后面那张桌',
    likes:['drink_parsnip','drink_corn','crop_pumpkin'],
    hello:['自酿的拿一碗来，我尝尝给你个价。','天冷了，灶上一直温着水。'] },
  { id:'gunther',name:'孟先生', emoji:'📚', role:'图书室，兼管那半屋子旧东西',
    likes:['relic_doll','geode','quartz','relic_scroll'],
    hello:['架子空着可惜，挖到什么就送过来。','登记本在右手边，自己写，字丑没关系。'] },
];

/* ---------- 节日（40 天一轮回） ---------- */
DATA.FESTIVALS = {
  8:  { name:'花舞节',   emoji:'🌸', effect:'sale',     desc:'今天出售作物/佳酿，价格翻倍' },
  18: { name:'月光宴',   emoji:'🌕', effect:'stamina',  desc:'今天挖矿不消耗体力' },
  28: { name:'丰收祭',   emoji:'🎃', effect:'growth',   desc:'今天夜里所有作物额外长 1 天' },
  38: { name:'星夜节',   emoji:'✨', effect:'rare',     desc:'今天古物与宝石掉率翻倍' },
};
DATA.festival = day => DATA.FESTIVALS[((day - 1) % 40) + 1] || null;

/* ---------- 剧情 ----------
   goal.check(s) 返回 true 即完成；reward 由 world.js 统一发放
*/
DATA.STORY = [
  {
    id:'ch0', title:'序章 · 祖父的信', npc:'lewis',
    lines:[
      { who:'📜', text:'「等你读到这封信，农场就是你的了。别急着发财，先种点什么。」' },
      { who:'lewis', text:'欢迎回来，孩子。这封信我替你祖父保管了很久。' },
      { who:'lewis', text:'先去地里收一茬吧，山谷会认得勤快的人。' }
    ],
    goal:{ label:'收获 1 次作物', check:s => s.harvestTotal >= 1 },
    reward:{ coins:100, exp:20, items:{ souvenir_letter:1 } }
  },
  {
    id:'ch1', title:'第一章 · 公告板', npc:'lewis',
    lines:[
      { who:'lewis', text:'镇上的老矿洞荒了好些年，你要是缺材料，可以去看看。' },
      { who:'lewis', text:'不过先去小镇转转，跟大伙儿打个招呼。' }
    ],
    goal:{ label:'到小镇访问一次', check:s => !!(s.world.flags.visitedTown) },
    reward:{ coins:180, exp:30, unlock:'scene:town' }
  },
  {
    id:'ch2', title:'第二章 · 重开矿洞', npc:'clint',
    lines:[
      { who:'clint', text:'矿洞的灯还亮着？……那我先把炉子生起来。' },
      { who:'clint', text:'下去挖三趟，带点铜矿回来，我教你熔炼。' }
    ],
    goal:{ label:'挖矿 3 次', check:s => s.world.stats.mine >= 3 },
    reward:{ coins:260, exp:60, unlock:'scene:mine' }
  },
  {
    id:'ch3', title:'第三章 · 第一炉火', npc:'clint',
    lines:[
      { who:'clint', text:'两块铜矿加一块煤，火候别太大。' },
      { who:'clint', text:'熔出一块铜锭，剩下的工具就好说了。' }
    ],
    goal:{ label:'熔炼 2 次', check:s => s.world.stats.smelt >= 2 },
    reward:{ coins:340, exp:80, unlock:'scene:forge', items:{ wood:5 } }
  },
  {
    id:'ch4', title:'第四章 · 旧酒窖', npc:'lewis',
    lines:[
      { who:'lewis', text:'社区中心那面墙后头，藏着老酒窖。' },
      { who:'lewis', text:'先完成「春日献祭包」，钥匙我给你。' }
    ],
    goal:{ label:'完成春日献祭包', check:s => !!(s.world.bundles.spring && s.world.bundles.spring.done) },
    reward:{ coins:520, exp:120, unlock:'scene:cellar' }
  },
  {
    id:'ch5', title:'第五章 · 馆长的请求', npc:'gunther',
    lines:[
      { who:'gunther', text:'博物馆空了太久了。你挖到的那些旧东西……' },
      { who:'gunther', text:'陈列 3 件收藏品吧，让山谷记起自己。' }
    ],
    goal:{ label:'陈列 3 件收藏品', check:s => Object.keys(s.world.collection.displayed || {}).length >= 3 },
    reward:{ coins:700, exp:160, unlock:'scene:museum' }
  },
  {
    id:'ch6', title:'第六章 · 第一桶佳酿', npc:'gus',
    lines:[
      { who:'gus', text:'酒窖那批桶还能用。收成别全卖光，留两颗给我。' },
      { who:'gus', text:'酿出一桶，我就替你挂在酒馆的菜单上。' }
    ],
    goal:{ label:'酿出 1 桶酒', check:s => s.world.stats.brew >= 1 },
    reward:{ coins:1000, exp:220, effect:{ barrel:1 }, items:{ souvenir_cup:1 } }
  },
  {
    id:'ch7', title:'第七章 · 更大的田', npc:'lewis',
    lines:[
      { who:'lewis', text:'木匠说东边那块荒地能清出来，就是费些木料。' },
      { who:'lewis', text:'把田扩到 25 块，会有更多人愿意搬来。' }
    ],
    goal:{ label:'田地扩建 1 次', check:s => s.world.farmLevel >= 1 },
    reward:{ coins:1400, exp:280, items:{ bar_iron:1 } }
  },
  {
    id:'ch8', title:'第八章 · 星之果', npc:'gunther',
    lines:[
      { who:'gunther', text:'古籍里写过：星之果只在山谷被人认真对待时才结。' },
      { who:'gunther', text:'种出一颗来，再酿成星辉蜜酒吧。' }
    ],
    goal:{ label:'收获 1 颗星之果', check:s => (s.harvestBy.star || 0) >= 1 },
    reward:{ coins:2600, exp:420, items:{ quartz:2 } }
  },
  {
    id:'ch9', title:'终章 · 山谷的春天', npc:'lewis',
    lines:[
      { who:'lewis', text:'献祭墙上的最后一格，也亮起来了。' },
      { who:'gunther', text:'你把这些东西留在这里，它们就不再是旧物了。' },
      { who:'📜', text:'「别急着发财，先种点什么。」——你做到了。' }
    ],
    goal:{ label:'完成全部 6 个献祭包', check:s => DATA.BUNDLES.every(b => s.world.bundles[b.id] && s.world.bundles[b.id].done) },
    reward:{ coins:9000, exp:1000, items:{ souvenir_crown:1 }, ending:true }
  }
];

/* ---------- 小工具 ---------- */
DATA.effects = {
  apply(eff, s){
    if (!eff) return;
    if (eff.barrel) s.world.barrelSlots = Math.min(6, s.world.barrelSlots + eff.barrel);
    if (eff.maxStamina){ s.world.bonusMaxStamina = (s.world.bonusMaxStamina || 0) + eff.maxStamina; }
  }
};
