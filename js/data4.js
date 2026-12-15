/* =========================================================
   data4.js —— 第五轮内容配置（二）
   二次加工作坊 / 饮食与饭店 / 杂货商店 / 赌场 / 藏品与成就
   ---------------------------------------------------------
   加载顺序：data3.js → data4.js → core.js
   ========================================================= */
'use strict';

/* =========================================================
   一、二次加工：8 座作坊 + 40 张配方
   minutes 为真实分钟；产出入背包；品质由加工技能与设备等级决定
   ========================================================= */
DATA.WORKSHOPS = [
  { id:'sugar',   name:'糖坊',   emoji:'🍯', unlock:null,          desc:'甘蔗、甜菜熬成糖，再熬成糖浆和蜜饯', slots:2, upgrade:900 },
  { id:'mill',    name:'磨坊',   emoji:'🌾', unlock:null,          desc:'稻谷小麦碾成粉，风大的日子出料更快', slots:2, upgrade:1100 },
  { id:'oil',     name:'榨油坊', emoji:'🫒', unlock:'ch:3',        desc:'大豆、油菜、棉籽压成油，渣还能喂鸡', slots:2, upgrade:1400 },
  { id:'preserve',name:'酱坊',   emoji:'🥫', unlock:'ch:4',        desc:'番茄草莓做酱，秋菜装罐，放得住', slots:2, upgrade:1700 },
  { id:'dairy',   name:'乳品坊', emoji:'🧀', unlock:'bundle:spring',desc:'牛奶做成奶酪黄油，饭馆抢着要', slots:2, upgrade:2100 },
  { id:'bakery',  name:'烘焙窑', emoji:'🥖', unlock:'bundle:river', desc:'面粉加糖和蛋，出炉就是钱', slots:2, upgrade:2600 },
  { id:'tea',     name:'茶灶',   emoji:'🍵', unlock:'ch:6',        desc:'清明白露两轮茶，炒青、发酵各不同', slots:2, upgrade:3200 },
  { id:'textile', name:'织坊',   emoji:'🧵', unlock:'bundle:craft', desc:'棉花羊毛纺成布，做衣服也做旗子', slots:2, upgrade:4000 }
];
DATA.workshopById = id => DATA.WORKSHOPS.find(w => w.id === id) || null;

/* 加工品（craft 图鉴） */
const CRAFT_DEFS = [
  ['p_sugar',    '粗砂糖',   '🍬',  90,  1], ['p_syrup',  '糖浆',   '🍯', 260, 2],
  ['p_caramel',  '焦糖块',   '🍮', 420,  2], ['p_candy',  '水果糖', '🍭', 340, 2],
  ['p_flour',    '面粉',     '🥣', 100,  1], ['p_rice',   '新米',   '🍚', 230, 1],
  ['p_noodle',   '挂面',     '🍜', 320,  2], ['p_bread',  '麦面包', '🥖', 480, 2],
  ['p_cake2',    '节庆蛋糕', '🎂', 980,  3], ['p_oil',    '菜籽油', '🫗', 190, 1],
  ['p_tofu',     '豆腐',     '🧊', 210,  1], ['p_soysauce','酱油',  '🍶', 480, 2],
  ['p_jam',      '草莓酱',   '🍓', 300,  1], ['p_ketchup','番茄酱', '🍅', 260, 1],
  ['p_pickle',   '腌菜',     '🥬', 240,  1], ['p_canned',  '秋菜罐头','🥫',390, 2],
  ['p_cheese',   '奶酪',     '🧀', 520,  2], ['p_butter',  '黄油',   '🧈', 360, 1],
  ['p_yogurt',   '酸奶',     '🥛', 280,  1], ['p_greentea','炒青',   '🍵', 620, 2],
  ['p_blacktea', '红茶',     '🫖', 700,  2], ['p_milktea', '奶茶',   '🧋', 880, 3],
  ['p_cloth',    '棉布',     '🧵', 340,  1], ['p_woolcloth','毛呢',  '🧶', 620, 2],
  ['p_coat',     '厚外套',   '🧥', 1450, 3], ['p_banner',  '山谷旗', '🚩', 1900, 4]
];
const CRAFT_ITEMS = CRAFT_DEFS.map(d => ({
  id:d[0], name:d[1], emoji:d[2], kind:'craft', sell:d[3], rarity:d[4],
  collect:'craft', desc:'作坊里做出来的，比直接卖原料划算。'
}));

/* 配方：{ id, shop, out, input, minutes, lv, unlock, exp } */
DATA.PROCESS = [
  { id:'pr_sugar',   shop:'sugar', out:'p_sugar',   input:{ crop_sugarcane:2 }, min:3,  lv:1, exp:8 },
  { id:'pr_sugar2',  shop:'sugar', out:'p_sugar',   input:{ crop_beet:2 },      min:4,  lv:1, exp:8 },
  { id:'pr_syrup',   shop:'sugar', out:'p_syrup',   input:{ p_sugar:3 },        min:5,  lv:2, exp:14, unlock:'ch:3' },
  { id:'pr_caramel', shop:'sugar', out:'p_caramel', input:{ p_sugar:4, prod_milk:1 }, min:7, lv:4, exp:22, unlock:'ch:5' },
  { id:'pr_candy',   shop:'sugar', out:'p_candy',   input:{ p_sugar:2, crop_strawberry:1 }, min:5, lv:3, exp:16, unlock:'bundle:spring' },

  { id:'pr_flour',   shop:'mill', out:'p_flour', input:{ crop_wheat:1 },  min:3, lv:1, exp:8 },
  { id:'pr_rice',    shop:'mill', out:'p_rice',  input:{ crop_rice:2 },   min:3, lv:2, exp:9 },
  { id:'pr_noodle',  shop:'mill', out:'p_noodle',input:{ p_flour:2, prod_egg:1 }, min:5, lv:3, exp:15, unlock:'ch:4' },
  { id:'pr_bread',   shop:'mill', out:'p_bread', input:{ p_flour:2, p_butter:1 }, min:6, lv:4, exp:20, unlock:'bundle:river' },

  { id:'pr_oil',     shop:'oil', out:'p_oil',      input:{ crop_soybean:2 }, min:4, lv:1, exp:10 },
  { id:'pr_oil2',    shop:'oil', out:'p_oil',      input:{ crop_rapeseed:2 }, min:4, lv:1, exp:10 },
  { id:'pr_tofu',    shop:'oil', out:'p_tofu',     input:{ crop_soybean:2, prod_milk:1 }, min:5, lv:2, exp:14, unlock:'ch:4' },
  { id:'pr_soy',     shop:'oil', out:'p_soysauce', input:{ crop_soybean:3, p_sugar:1, p_rice:1 }, min:9, lv:5, exp:28, unlock:'ch:6' },

  { id:'pr_jam',     shop:'preserve', out:'p_jam',     input:{ crop_strawberry:2, p_sugar:1 }, min:5, lv:1, exp:12 },
  { id:'pr_ketchup', shop:'preserve', out:'p_ketchup', input:{ crop_tomato:2 }, min:4, lv:1, exp:10 },
  { id:'pr_pickle',  shop:'preserve', out:'p_pickle',  input:{ crop_radish:2, p_sugar:1 }, min:5, lv:2, exp:13, unlock:'ch:4' },
  { id:'pr_canned',  shop:'preserve', out:'p_canned',  input:{ crop_eggplant:2, crop_pepper:1 }, min:7, lv:3, exp:18, unlock:'bundle:craft' },

  { id:'pr_cheese',  shop:'dairy', out:'p_cheese', input:{ prod_milk:2 }, min:5, lv:1, exp:14 },
  { id:'pr_butter',  shop:'dairy', out:'p_butter', input:{ prod_milk:2 }, min:4, lv:1, exp:12 },
  { id:'pr_yogurt',  shop:'dairy', out:'p_yogurt', input:{ prod_milk:1, p_sugar:1 }, min:4, lv:2, exp:12, unlock:'ch:5' },

  { id:'pr_cake2',   shop:'bakery', out:'p_cake2',  input:{ p_flour:2, p_sugar:2, prod_egg:2 }, min:8, lv:4, exp:30 },
  { id:'pr_bread2',  shop:'bakery', out:'p_bread',  input:{ p_flour:2, p_butter:1, prod_honey:1 }, min:6, lv:3, exp:20 },
  { id:'pr_pie2',    shop:'bakery', out:'dish_pie', input:{ p_flour:1, crop_pumpkin:1, p_butter:1 }, min:7, lv:5, exp:26, unlock:'ch:7' },

  { id:'pr_greentea',shop:'tea', out:'p_greentea', input:{ crop_tea:2 }, min:5, lv:1, exp:18 },
  { id:'pr_blacktea',shop:'tea', out:'p_blacktea', input:{ crop_tea:3 }, min:7, lv:3, exp:24, unlock:'ch:6' },
  { id:'pr_milktea', shop:'tea', out:'p_milktea',  input:{ p_blacktea:1, prod_milk:1, p_sugar:1 }, min:6, lv:5, exp:30, unlock:'ch:8' },

  { id:'pr_cloth',   shop:'textile', out:'p_cloth',     input:{ crop_cotton:2 }, min:5, lv:1, exp:16 },
  { id:'pr_wool',    shop:'textile', out:'p_woolcloth', input:{ prod_wool:2 },   min:6, lv:2, exp:20 },
  { id:'pr_coat',    shop:'textile', out:'p_coat',      input:{ p_woolcloth:2, p_cloth:1 }, min:10, lv:4, exp:40, unlock:'bundle:harvest' },
  { id:'pr_banner',  shop:'textile', out:'p_banner',    input:{ p_cloth:3, gem_amethyst:1 }, min:12, lv:6, exp:55, unlock:'ending' }
];
DATA.processById = id => DATA.PROCESS.find(r => r.id === id) || null;

/* =========================================================
   二、饮食系统：菜品有「饱腹」与「增益」，持续真实分钟
   buff: stamina 体力回复 / sale 售价 / luck 幸运 / craft 加工提速
         focus 经验 / fish 钓鱼 / mine 挖矿
   ========================================================= */
DATA.BUFF_NAMES = k => ({ stamina:'体力缓回', sale:'售价上浮', luck:'好运', craft:'手快', focus:'专心', fish:'鱼运', mine:'矿运' }[k] || '加成');
DATA.DISHES = [
  { id:'food_dumpling', name:'白菜猪肉饺', emoji:'🥟', tier:1, price:120, stamina:35, buff:{ kind:'stamina', val:0.15, min:8 },
    input:{ p_flour:1, crop_radish:1, prod_egg:1 }, desc:'冬至那天灶上就没断过。', tag:'家常' },
  { id:'food_noodle',   name:'清汤挂面', emoji:'🍜', tier:1, price:95,  stamina:28, buff:{ kind:'stamina', val:0.1, min:8 },
    input:{ p_noodle:1, prod_egg:1 }, desc:'赶集回来吃一碗，人就缓过来了。', tag:'家常' },
  { id:'food_rice',     name:'新米饭',   emoji:'🍚', tier:1, price:80,  stamina:24, buff:{ kind:'focus', val:0.2, min:10 },
    input:{ p_rice:1 }, desc:'刚碾的米，不用菜也能吃两碗。', tag:'主食' },
  { id:'food_tofu',     name:'家常豆腐', emoji:'🍲', tier:1, price:140, stamina:32, buff:{ kind:'craft', val:0.2, min:10 },
    input:{ p_tofu:1, crop_pepper:1, p_oil:1 }, desc:'崔师傅每回都多添一勺。', tag:'家常' },
  { id:'food_pickleplate',name:'腌菜拼盘',emoji:'🥗',tier:1,price:110,stamina:26, buff:{ kind:'sale', val:0.08, min:8 },
    input:{ p_pickle:1, crop_spinach:1 }, desc:'开胃，配粥正好。', tag:'小菜' },
  { id:'food_bread',    name:'烤麦包',   emoji:'🥖', tier:2, price:180, stamina:38, buff:{ kind:'stamina', val:0.2, min:12 },
    input:{ p_bread:1, p_butter:1 }, desc:'方小凤六点开炉，头一个总是这个。', tag:'点心' },
  { id:'food_jamtoast', name:'果酱吐司', emoji:'🍞', tier:2, price:210, stamina:40, buff:{ kind:'luck', val:0.2, min:12 },
    input:{ p_bread:1, p_jam:1 }, desc:'小孩放学最爱，渣掉一地。', tag:'点心' },
  { id:'food_fishsoup', name:'河湾鱼汤', emoji:'🐟', tier:2, price:260, stamina:46, buff:{ kind:'fish', val:0.25, min:12 },
    input:{ fish_river_trout:1, p_tofu:1 }, desc:'老周说水开之前别放盐。', tag:'汤' },
  { id:'food_cheese',   name:'奶酪焗菜', emoji:'🧀', tier:2, price:300, stamina:50, buff:{ kind:'mine', val:0.2, min:12 },
    input:{ p_cheese:1, crop_eggplant:1 }, desc:'下矿前吃这个，扛饿。', tag:'主菜' },
  { id:'food_milktea',  name:'山谷奶茶', emoji:'🧋', tier:2, price:240, stamina:30, buff:{ kind:'focus', val:0.3, min:15 },
    input:{ p_milktea:1 }, desc:'念书的时候手边总有一杯。', tag:'饮品' },
  { id:'food_mooncake', name:'手工月饼', emoji:'🥮', tier:3, price:520, stamina:55, buff:{ kind:'sale', val:0.25, min:20 },
    input:{ p_flour:2, p_sugar:1, prod_egg:1 }, desc:'中秋限定，一年就做这一回。', tag:'节令', festival:'zhongqiu' },
  { id:'food_zongzi',   name:'河湾粽子', emoji:'🍙', tier:3, price:480, stamina:52, buff:{ kind:'fish', val:0.35, min:20 },
    input:{ p_rice:2, crop_pea:1 }, desc:'端午限定，老周往水里也撒一份。', tag:'节令', festival:'duanwu' },
  { id:'food_tangyuan', name:'桂花汤圆', emoji:'🍡', tier:3, price:460, stamina:48, buff:{ kind:'luck', val:0.3, min:20 },
    input:{ p_flour:1, p_sugar:1, prod_honey:1 }, desc:'元宵限定，葛掌柜一人一碗。', tag:'节令', festival:'yuanxiao' },
  { id:'food_hotpot',   name:'冬至暖锅', emoji:'🔥', tier:3, price:680, stamina:70, buff:{ kind:'stamina', val:0.35, min:25 },
    input:{ p_tofu:1, crop_mushroom:1, crop_spinach:1, p_noodle:1 }, desc:'数九头一天，围着灶吃才对。', tag:'节令', festival:'dongzhi' },
  { id:'food_feast',    name:'山谷宴',   emoji:'🍱', tier:4, price:1280, stamina:100, buff:{ kind:'sale', val:0.4, min:30 },
    input:{ p_cheese:1, p_bread:1, p_greentea:1, dish_pie:1, p_candy:1 }, desc:'献祭墙上填满那天，全镇摆了三桌。', tag:'宴席', unlock:'ch:9' }
];
const DISH_ITEMS2 = DATA.DISHES.map(d => ({
  id:d.id, name:d.name, emoji:d.emoji, kind:'cuisine', sell:d.price, rarity:d.tier,
  collect:'cuisine', desc:d.desc + '（+' + d.stamina + ' 体力，' + d.buff.min + ' 分钟' + DATA.BUFF_NAMES(d.buff.kind) + '）'
}));
DATA.dishById = id => DATA.DISHES.find(d => d.id === id) || null;

/* 饭店：等级、客人、订单模板 */
DATA.DINER_LEVELS = [
  { lv:1, name:'路边摊',  need:0,   orders:2, bonus:1.0,  desc:'两张凳子一口锅' },
  { lv:2, name:'小饭铺',  need:8,   orders:3, bonus:1.15, desc:'门口挂了块木牌' },
  { lv:3, name:'山谷食堂',need:24,  orders:3, bonus:1.32, desc:'赶集的人会绕进来' },
  { lv:4, name:'老字号',  need:60,  orders:4, bonus:1.55, desc:'过节得提前订位' },
  { lv:5, name:'听说过的那家', need:140, orders:4, bonus:1.8, desc:'外镇也有人专程来' }
];
DATA.DINER_GUESTS = [
  { id:'g_sun',   name:'孙叔',   emoji:'🎩', fav:'food_dumpling', line:'来碗热的，别放香菜。' },
  { id:'g_cui',   name:'崔师傅', emoji:'🧔', fav:'food_tofu',     line:'打铁费力气，来份顶饿的。' },
  { id:'g_ge',    name:'葛掌柜', emoji:'🍻', fav:'food_fishsoup', line:'尝尝你这儿的汤，跟我那锅比比。' },
  { id:'g_meng',  name:'孟先生', emoji:'📚', fav:'food_milktea',  line:'一杯就好，我坐着看会儿书。' },
  { id:'g_zhou',  name:'老周',   emoji:'🎣', fav:'food_rice',     line:'简单点，吃完还得下河。' },
  { id:'g_xiang', name:'阿香姐', emoji:'🐾', fav:'food_jamtoast', line:'给店里小猫带一块回去，行不？' },
  { id:'g_ji',    name:'纪师傅', emoji:'🪚', fav:'food_noodle',   line:'快点，下午还有个棚子要上梁。' },
  { id:'g_hu',    name:'胡三娘', emoji:'🌙', fav:'food_tangyuan', line:'甜的，别的都行，别问我要算什么。' }
];
DATA.FOOD_TAGS = ['家常','主食','小菜','点心','汤','主菜','饮品','节令','宴席'];

/* =========================================================
   三、商店：每日货架 / 特惠 / 稀有货 / 会员 / 收购
   ========================================================= */
DATA.SHOP_TIERS = [
  { id:'common', name:'常备', weight:52, discount:1.0 },
  { id:'season', name:'当令', weight:28, discount:1.0 },
  // 稀有档稍加权：节令限定货由 SHOP_FEST_ITEMS 单独生成，随机池不再留空档
  { id:'rare',   name:'稀罕', weight:20, discount:1.0 }
];
DATA.SHOP_POOL = [
  { id:'crop_parsnip', tier:'common', price:30 }, { id:'crop_potato',  tier:'common', price:70 },
  { id:'crop_pea',     tier:'common', price:50 }, { id:'crop_spinach', tier:'common', price:75 },
  { id:'crop_radish',  tier:'common', price:120 },{ id:'crop_soybean', tier:'common', price:110 },
  { id:'crop_wheat',   tier:'common', price:62 },{ id:'crop_rice',    tier:'common', price:290 },
  { id:'wood',         tier:'common', price:12 }, { id:'stone',        tier:'common', price:12 },
  { id:'coal',         tier:'common', price:20 }, { id:'prod_milk',    tier:'common', price:60 },
  { id:'prod_egg',     tier:'common', price:45 }, { id:'prod_wool',    tier:'common', price:90 },
  { id:'p_sugar',      tier:'common', price:130 },{ id:'p_flour',      tier:'common', price:140 },
  { id:'p_oil',        tier:'common', price:260 },{ id:'p_rice',       tier:'common', price:320 },
  { id:'crop_strawberry', tier:'season', price:155 },{ id:'crop_watermelon', tier:'season', price:450 },
  { id:'crop_sugarcane',  tier:'season', price:255 },{ id:'crop_cotton',  tier:'season', price:215 },
  { id:'crop_tea',        tier:'season', price:340 },{ id:'crop_mushroom',tier:'season', price:250 },
  { id:'crop_pumpkin',    tier:'season', price:1100 },{ id:'crop_beet',   tier:'season', price:180 },
  { id:'gem_amethyst', tier:'rare', price:220 },  { id:'gem_ruby',     tier:'rare', price:380 },
  { id:'geode',        tier:'rare', price:90 },   { id:'quartz',       tier:'rare', price:110 },
  { id:'relic_doll',   tier:'rare', price:260 },  { id:'bouquet',      tier:'rare', price:330 },
  { id:'star_candy',   tier:'rare', price:240 },  { id:'cake',         tier:'rare', price:130 },
  { id:'p_cheese',     tier:'rare', price:780 },  { id:'p_greentea',   tier:'rare', price:900 },
  { id:'p_cloth',      tier:'rare', price:520 },  { id:'p_coat',       tier:'rare', price:2200 }
];
/* 节令限定货：仅在对应节气 / 节日出现 */
DATA.SHOP_FEST_ITEMS = [
  { id:'fest_spring',   term:null,        fest:'spring',   price:600 },
  { id:'fest_qingming', term:'qingming',  fest:'qingming', price:420 },
  { id:'fest_zhongqiu', term:'qiufen',    fest:'zhongqiu', price:660 },
  { id:'fest_dongzhi',  term:'dongzhi',   fest:'dongzhi',  price:580 },
  { id:'solar_lichun',  term:'lichun',    fest:null,       price:320 },
  { id:'solar_dongzhi', term:'dongzhi',   fest:null,       price:360 }
];
DATA.SHOP_MEMBER = { price:1800, name:'赊账木牌', desc:'全场九折，每天多刷一格稀有货' };

/* =========================================================
   四、赌场：筹码经济 + 6 种玩法 + 保底 + 兑换
   chip 为独立货币，与金币单向兑换（买筹码有限额，防止刷爆经济）
   ========================================================= */
DATA.CASINO = {
  chipPrice: 100,          // 1 筹码 = 100 金币
  dailyBuyLimit: 40,       // 每日最多买 40 枚，防止上头
  minBet: 1, maxBet: 20,
  pityAt: 8,               // 连输 8 局后下一局好运加成
  vip: [ { lv:1, name:'生客', need:0,   rebate:0 },
         { lv:2, name:'熟脸', need:20,  rebate:0.02 },
         { lv:3, name:'常客', need:70,  rebate:0.05 },
         { lv:4, name:'贵宾', need:180, rebate:0.09 },
         { lv:5, name:'镇上名人', need:400, rebate:0.14 } ]
};
DATA.CASINO_GAMES = [
  { id:'slots',  name:'三转铃', emoji:'🎰', desc:'三格同图赔得最多，两个也算', min:1, max:10,
    symbols:[ { id:'cherry', em:'🍒', pay:3 }, { id:'lemon', em:'🍋', pay:4 }, { id:'bell', em:'🔔', pay:8 },
              { id:'clover', em:'🍀', pay:14 }, { id:'star', em:'⭐', pay:30 } ] },
  { id:'dice',   name:'猜大小', emoji:'🎲', desc:'三颗骰子，猜大 / 小 / 豹子', min:1, max:15 },
  { id:'blackjack', name:'廿一点', emoji:'🃏', desc:'比庄家接近 21 点，别爆', min:2, max:20 },
  { id:'roulette', name:'转盘', emoji:'🎡', desc:'押红黑 / 单双 / 单号', min:1, max:20 },
  { id:'memory', name:'翻牌配', emoji:'🂡', desc:'翻开成对的牌，全配完拿奖', min:2, max:10 },
  { id:'racing', name:'赛鸡',  emoji:'🐔', desc:'押一只，看谁先到谷仓', min:1, max:12 }
];
/* 赌场兑换：筹码换稀有物 / 收藏 / 装饰，不回流金币 */
DATA.CASINO_PRIZES = [
  { id:'chip_lantern', name:'彩灯挂串', emoji:'🏮', cost:8,   item:'cas_lantern' },
  { id:'chip_cup',     name:'镀金骰盅', emoji:'🥇', cost:18,  item:'cas_cup' },
  { id:'chip_poster',  name:'旧海报',   emoji:'🖼️', cost:30,  item:'cas_poster' },
  { id:'chip_jacket',  name:'庄家马甲', emoji:'🎩', cost:48,  item:'cas_jacket' },
  { id:'chip_trophy',  name:'常胜银杯', emoji:'🏆', cost:80,  item:'cas_trophy' },
  { id:'chip_crown',   name:'运气之冠', emoji:'👑', cost:160, item:'cas_crown' },
  { id:'chip_star',    name:'星之果种子', emoji:'⭐', cost:24, crop:'star', n:2 },
  { id:'chip_geode',   name:'晶洞×3',   emoji:'🪩', cost:12,  item:'geode', n:3 },
  { id:'chip_diamond', name:'钻石',     emoji:'💎', cost:36,  item:'gem_diamond' }
];
const CASINO_ITEMS = [
  ['cas_lantern','彩灯挂串','🏮',2], ['cas_cup','镀金骰盅','🥇',3],
  ['cas_poster','旧海报','🖼️',2],   ['cas_jacket','庄家马甲','🎩',3],
  ['cas_trophy','常胜银杯','🏆',4], ['cas_crown','运气之冠','👑',4]
].map(d => ({ id:d[0], name:d[1], emoji:d[2], kind:'casino', sell:d[3]*160, rarity:d[3],
  collect:'casino', desc:'从赌场换回来的，摆在家里挺显眼。' }));

/* =========================================================
   五、更多可收集物品：杂物、家具、标本
   ========================================================= */
const EXTRA_ITEMS = [
  { id:'misc_kite',    name:'旧风筝',   emoji:'🪁', kind:'misc', sell:80,  rarity:2, collect:'festival', desc:'纪师傅小时候扎的，骨架还结实。' },
  { id:'misc_thermos', name:'搪瓷缸',   emoji:'☕', kind:'misc', sell:60,  rarity:1, collect:'festival', desc:'河湾石阶上那个，缺了个口。' },
  { id:'misc_almanac', name:'老黄历',   emoji:'📆', kind:'misc', sell:140, rarity:2, collect:'solar',    desc:'孙叔翻它定播种日子，比天气预报还准。' },
  { id:'misc_seedbox', name:'种子木匣', emoji:'📦', kind:'misc', sell:180, rarity:2, collect:'craft',    desc:'分了十几格，每格贴着手写的标签。' },
  { id:'misc_scarecrow',name:'稻草人',  emoji:'🌾', kind:'misc', sell:220, rarity:2, collect:'craft',    desc:'戴了顶破草帽，鸟不太怕它。' },
  { id:'misc_windbell',name:'风铃',     emoji:'🎐', kind:'misc', sell:260, rarity:3, collect:'solar',    desc:'大风天响得整个院子都听得见。' },
  { id:'misc_lantern', name:'河灯',     emoji:'🏮', kind:'misc', sell:150, rarity:2, collect:'festival', desc:'元宵那晚放到水里的，第二天捞回来一只。' },
  { id:'misc_stamp',   name:'图章',     emoji:'🔖', kind:'misc', sell:190, rarity:2, collect:'cuisine',  desc:'孟先生盖在每本登记本上，字已经磨浅了。' }
];

/* =========================================================
   六、成就 / 每日委托新增类型
   ========================================================= */
const NEW_ACHIEVEMENTS = [
  { id:'a_solar6',  name:'看天的人',   emoji:'🌦️', check:s => ((s.world.stats.solar||0) >= 6),  reward:{ coins:600, exp:100 } },
  { id:'a_craft20', name:'作坊常客',   emoji:'⚗️', check:s => ((s.world.stats.craft||0) >= 20), reward:{ coins:900, exp:160 } },
  { id:'a_dish10',  name:'开火了',     emoji:'🍜', check:s => ((s.world.stats.cook||0) >= 10),  reward:{ coins:700, exp:120 } },
  { id:'a_diner3',  name:'回头客',     emoji:'🍽️', check:s => (s.world.diner ? s.world.diner.served >= 12 : false), reward:{ coins:1200, exp:200 } },
  { id:'a_shop30',  name:'逛街的人',   emoji:'🛒', check:s => (s.world.shop ? s.world.shop.bought >= 30 : false), reward:{ coins:800, exp:140 } },
  { id:'a_chip100', name:'一把好手',   emoji:'🎲', check:s => (s.world.casino ? s.world.casino.won >= 100 : false), reward:{ coins:1500, exp:240, petCoins:60 } },
  { id:'a_pity',    name:'转运',       emoji:'🍀', check:s => (s.world.casino ? s.world.casino.pityWins >= 1 : false), reward:{ coins:400, exp:80 } },
  { id:'a_allterm', name:'二十四番',   emoji:'🗓️', check:s => (s.world.solar ? Object.keys(s.world.solar.seen||{}).length >= 24 : false), reward:{ coins:3000, exp:600, petCoins:150 } }
];
DATA.NEW_ACHIEVEMENTS = NEW_ACHIEVEMENTS;
DATA.ACHIEVEMENTS = (DATA.ACHIEVEMENTS || []).concat(NEW_ACHIEVEMENTS);

/* 追加物品并重建索引（data3 已重建过一次，这里再重建以覆盖全部） */
CRAFT_ITEMS.concat(DISH_ITEMS2, CASINO_ITEMS, EXTRA_ITEMS).forEach(it => ITEM_LIST.push(it));
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;

/* 新增场景 */
DATA.SCENES.push(
  { id:'workshop', name:'作坊街', emoji:'⚗️', desc:'糖坊磨坊榨油坊，原料进，成品出', unlock:null },
  { id:'diner',    name:'餐厅',   emoji:'🍜', desc:'星洛谷餐厅 · 香菱掌勺，吃饭回体力',   unlock:null },
  { id:'market',   name:'集市',   emoji:'🏪', desc:'每日货架、节令限定与收购',     unlock:null },
  { id:'casino',   name:'娱乐室', emoji:'🎲', desc:'六种玩法，筹码换纪念品',       unlock:'ch:5' }
);
