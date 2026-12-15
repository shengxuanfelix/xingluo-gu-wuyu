/* =========================================================
   data6.js —— 第七轮内容配置
   ---------------------------------------------------------
   六张新地图 / 地图限定作物 / 林场 / 牧场 / 禽舍 / 鱼塘
   鱼类尺寸 / 鱼饵与堆肥 / 账房 / 十二位新 NPC / 随机事件
   加载顺序：data5.js → data6.js → core.js
   ========================================================= */
'use strict';

/* =========================================================
   一、物品：地图作物 / 林牧渔禽产出 / 加工品 / 饵料
   ========================================================= */
const ITEMS7 = [
  /* --- 地图限定作物（新） --- */
  { id:'crop_fern',      name:'蕨芽',     emoji:'🥬', kind:'crop', sell:95,  rarity:1, collect:'crop', desc:'林下阴湿处冒出来的嫩芽，焯水后很清口。' },
  { id:'crop_lingzhi',   name:'赤芝',     emoji:'🍄', kind:'crop', sell:680, rarity:3, collect:'crop', desc:'守林人只在老树根上见过，磨粉能入药。' },
  { id:'crop_lotus',     name:'莲藕',     emoji:'🪷', kind:'crop', sell:240, rarity:2, collect:'crop', desc:'从河泥里整节拔出来，断口会拉丝。' },
  { id:'crop_waterchest',name:'菱角',     emoji:'🌰', kind:'crop', sell:180, rarity:1, collect:'crop', desc:'壳上有角，煮熟了粉粉的。' },
  { id:'crop_flax',      name:'亚麻',     emoji:'🌿', kind:'crop', sell:210, rarity:2, collect:'crop', desc:'纤维很长，草原人拿它织夏布。' },
  { id:'crop_oat',       name:'燕麦',     emoji:'🌾', kind:'crop', sell:150, rarity:1, collect:'crop', desc:'马和鸟都爱，磨粉也能烤饼。' },
  { id:'crop_coconut',   name:'椰子',     emoji:'🥥', kind:'crop', sell:260, rarity:2, collect:'crop', desc:'摇一摇能听见海。' },
  { id:'crop_seagrape',  name:'海葡萄',   emoji:'🍇', kind:'crop', sell:320, rarity:2, collect:'crop', desc:'长在潮间带的礁石上，自带咸味。' },
  { id:'crop_iceberry',  name:'冰莓',     emoji:'🫐', kind:'crop', sell:360, rarity:2, collect:'crop', desc:'雪化时才结果，摘下来不化。' },
  { id:'crop_snowwheat', name:'雪麦',     emoji:'🌾', kind:'crop', sell:280, rarity:2, collect:'crop', desc:'埋在雪下过冬，磨出的粉特别白。' },
  { id:'crop_date',      name:'椰枣',     emoji:'🌴', kind:'crop', sell:300, rarity:2, collect:'crop', desc:'晒干能放一年，商队按袋收。' },
  { id:'crop_prickly',   name:'仙人掌果', emoji:'🌵', kind:'crop', sell:220, rarity:2, collect:'crop', desc:'刺要刮干净，果肉却是凉的。' },
  { id:'crop_saffron',   name:'藏红花',   emoji:'🌺', kind:'crop', sell:900, rarity:4, collect:'crop', desc:'只取三根花丝，一亩地晒不出半两。' },

  /* --- 牧场 --- */
  { id:'prod_goatmilk', name:'羊奶',     emoji:'🥛', kind:'petprod', sell:55,  rarity:1, desc:'比牛奶更稠，腥气也轻。' },
  { id:'prod_fiber',    name:'羊驼绒',   emoji:'🧶', kind:'petprod', sell:140, rarity:2, desc:'轻得像一团云，织出来却极暖。' },
  { id:'prod_manure',   name:'厩肥',     emoji:'💩', kind:'material', sell:12, rarity:1, desc:'堆上几天就是最好的肥。' },
  { id:'prod_down',     name:'绒羽',     emoji:'🪶', kind:'petprod', sell:90,  rarity:2, desc:'天鹅换羽时落在岸边，只能捡。' },
  { id:'prod_peacock',  name:'孔雀翎',   emoji:'🦚', kind:'petprod', sell:260, rarity:3, desc:'每一根的眼斑都不一样。' },
  { id:'prod_pigeon',   name:'鸽信',     emoji:'✉️', kind:'gift', sell:0, rarity:2, desc:'不知从哪带回的短笺，落款总被雨糊掉。' },
  { id:'hay',           name:'干草',     emoji:'🌾', kind:'feed', sell:8,  rarity:1, desc:'牧场最硬的通货。' },
  { id:'bird_feed',     name:'谷粒饲料', emoji:'🥣', kind:'feed', sell:14, rarity:1, desc:'燕麦和玉米拌的，鸟舍每天都要。' },

  /* --- 林场 --- */
  { id:'resin',        name:'松脂',     emoji:'🫧', kind:'material', sell:45, rarity:1, desc:'割开树皮慢慢渗出来，黏手。' },
  { id:'maple_syrup',  name:'枫糖浆',   emoji:'🍁', kind:'material', sell:180, rarity:2, desc:'熬到挂勺才算好。' },
  { id:'bark',         name:'桦皮',     emoji:'🪵', kind:'material', sell:35, rarity:1, desc:'能写字，也能引火。' },
  { id:'bamboo',       name:'竹材',     emoji:'🎋', kind:'material', sell:60, rarity:1, desc:'中空有节，做架子最合适。' },
  { id:'hardwood',     name:'硬木',     emoji:'🪓', kind:'material', sell:120, rarity:2, desc:'老树心材，木匠见了眼睛发亮。' },

  /* --- 加工品 --- */
  { id:'p_plank',       name:'木板',       emoji:'🪵', kind:'craft', sell:180, rarity:1, collect:'craft', desc:'把原木锯齐压平，盖东西少不了。' },
  { id:'p_paper',       name:'竹纸',       emoji:'📄', kind:'craft', sell:220, rarity:1, collect:'craft', desc:'竹纤维打浆抄出来的，写字不洇。' },
  { id:'p_charcoal',    name:'木炭',       emoji:'⬛', kind:'craft', sell:90,  rarity:1, collect:'craft', desc:'窑里闷出来的，比柴耐烧。' },
  { id:'p_furniture',   name:'山谷家具',   emoji:'🪑', kind:'craft', sell:1600, rarity:3, collect:'craft', desc:'榫卯咬得死紧，不用一颗钉。' },
  { id:'p_maple_candy', name:'枫糖块',     emoji:'🍬', kind:'craft', sell:420, rarity:2, collect:'craft', desc:'雪地里滚一圈，就是童年。' },
  { id:'p_dried_mushroom', name:'干菌',    emoji:'🍄', kind:'craft', sell:520, rarity:2, collect:'craft', desc:'一串串挂在檐下，炖汤时抓一把。' },
  { id:'p_fern_pickle', name:'腌蕨菜',     emoji:'🥬', kind:'craft', sell:300, rarity:1, collect:'craft', desc:'酸得刚好，配粥能吃两碗。' },
  { id:'p_lingzhi_powder', name:'赤芝粉',  emoji:'✨', kind:'craft', sell:1500, rarity:3, collect:'craft', desc:'苦，但老人们都认。' },
  { id:'p_rice_wine',   name:'米酒',       emoji:'🍶', kind:'drink', sell:760, rarity:2, collect:'drink', desc:'河谷人家冬天温着喝。' },
  { id:'p_lotus_tea',   name:'莲叶茶',     emoji:'🍵', kind:'drink', sell:680, rarity:2, collect:'drink', desc:'清苦回甘，夏天最解暑。' },
  { id:'p_waterchest_starch', name:'菱粉', emoji:'🥣', kind:'craft', sell:380, rarity:1, collect:'craft', desc:'勾芡比淀粉透亮。' },
  { id:'p_oat_flour',   name:'燕麦粉',     emoji:'🥣', kind:'craft', sell:300, rarity:1, collect:'craft', desc:'粗粮细做，烤饼很香。' },
  { id:'p_flax_oil',    name:'亚麻籽油',   emoji:'🫗', kind:'craft', sell:420, rarity:2, collect:'craft', desc:'草原人拿它拌一切。' },
  { id:'p_yarn',        name:'毛线',       emoji:'🧶', kind:'craft', sell:360, rarity:1, collect:'craft', desc:'纺得匀，织什么都成。' },
  { id:'p_sea_salt',    name:'海盐',       emoji:'🧂', kind:'craft', sell:180, rarity:1, collect:'craft', desc:'晒足七天，粒粒分明。' },
  { id:'p_coconut_oil', name:'椰油',       emoji:'🥥', kind:'craft', sell:460, rarity:2, collect:'craft', desc:'冷压的，闻着像海风。' },
  { id:'p_rum',         name:'朗姆酒',     emoji:'🍾', kind:'drink', sell:1200, rarity:3, collect:'drink', desc:'甘蔗榨汁发酵再蒸馏，水手最爱。' },
  { id:'p_seagrape_jam',name:'海葡萄酱',   emoji:'🍯', kind:'craft', sell:560, rarity:2, collect:'craft', desc:'咸甜口，抹面包意外地搭。' },
  { id:'p_ice_wine',    name:'冰酒',       emoji:'🍷', kind:'drink', sell:1600, rarity:3, collect:'drink', desc:'雪后第一冻摘的葡萄才酿得出来。' },
  { id:'p_frozen_berry',name:'冻莓',       emoji:'🍧', kind:'craft', sell:480, rarity:2, collect:'craft', desc:'含在嘴里，能听见雪落。' },
  { id:'p_snow_flour',  name:'雪麦粉',     emoji:'🥣', kind:'craft', sell:480, rarity:2, collect:'craft', desc:'白得晃眼，做面点最好。' },
  { id:'p_date_syrup',  name:'椰枣糖浆',   emoji:'🍯', kind:'craft', sell:620, rarity:2, collect:'craft', desc:'不用加糖就甜得发腻。' },
  { id:'p_cactus_jelly',name:'仙人掌果冻', emoji:'🍮', kind:'craft', sell:500, rarity:2, collect:'craft', desc:'冰镇后是沙漠里最好的东西。' },
  { id:'p_spice',       name:'香料配方',   emoji:'🧂', kind:'craft', sell:880, rarity:3, collect:'craft', desc:'十二味配比，沙舟只告诉过你。' },
  { id:'p_quill',       name:'羽毛笔',     emoji:'🖋️', kind:'craft', sell:420, rarity:2, collect:'craft', desc:'翎羽削的笔尖，写起来沙沙响。' },
  { id:'p_pillow',      name:'羽绒枕',     emoji:'🛏️', kind:'craft', sell:980, rarity:3, collect:'craft', desc:'一躺下去就陷进云里。' },
  { id:'p_fan',         name:'孔雀羽扇',   emoji:'🪭', kind:'craft', sell:1300, rarity:3, collect:'craft', desc:'开合之间，眼斑像一排小窗。' },

  /* --- 饵料与堆肥 --- */
  { id:'bait_dough', name:'面团饵', emoji:'🟤', kind:'bait', sell:18, rarity:1, desc:'麦粉揉的，鲫鲤都认；大物率 +4%' },
  { id:'bait_corn',  name:'玉米饵', emoji:'🌽', kind:'bait', sell:22, rarity:1, desc:'煮熟的玉米粒，草鱼最爱；大物率 +5%' },
  { id:'bait_fruit', name:'果香饵', emoji:'🍓', kind:'bait', sell:40, rarity:2, desc:'果肉发酵的酸甜味，稀有鱼 +8%、大物率 +8%' },
  { id:'bait_meat',  name:'鱼糜饵', emoji:'🐟', kind:'bait', sell:55, rarity:2, desc:'拿小杂鱼剁的，肉食鱼挡不住；稀有鱼 +14%' },
  { id:'compost',      name:'堆肥',   emoji:'🟫', kind:'material', sell:30, rarity:1, desc:'作物秸秆沤成的，能让地力回升 4 天。' },
  { id:'compost_rich', name:'沃土肥', emoji:'✨', kind:'material', sell:90, rarity:2, desc:'加了厩肥与菌渣，肥力更久，长得更快。' },

  /* --- 鱼塘 --- */
  { id:'fish_fry',    name:'鱼苗',   emoji:'🐟', kind:'fish', sell:60, rarity:1, desc:'塘里捞的，可以再投回去，也可以卖。' },
  { id:'pond_pearl',  name:'塘珠',   emoji:'🫧', kind:'gem',  sell:700, rarity:3, collect:'mineral', desc:'蚌在塘底慢慢裹出来的，不圆，但亮。' },

  /* --- 地图纪念（与伴侣同行获得） --- */
  { id:'map_forest_ring',  name:'年轮片',   emoji:'🪵', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'守林人从雷击木上锯的，年轮密得数不清。' },
  { id:'map_valley_reed',  name:'芦笛',     emoji:'🎶', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'苇娘削的，吹起来像风穿过船篷。' },
  { id:'map_prairie_horse',name:'马鬃绳',   emoji:'🐎', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'巴特尔说，系在门把上，马就认这家。' },
  { id:'map_island_shell', name:'潮汐贝壳', emoji:'🐚', kind:'souvenir', sell:0, rarity:2, collect:'souvenir', desc:'汐在退潮时捡的，还带着海水的凉。' },
  { id:'map_snow_glass',   name:'霜花玻璃', emoji:'❄️', kind:'souvenir', sell:0, rarity:3, collect:'souvenir', desc:'雪见用温泉边的石英烧的，永远不化。' },
  { id:'map_desert_coin',  name:'沙海古币', emoji:'🪙', kind:'souvenir', sell:0, rarity:3, collect:'souvenir', desc:'沙舟在商道边捡的，一面已经磨平了。' }
];

ITEMS7.forEach(it => ITEM_LIST.push(it));

/* =========================================================
   二、地图限定作物
   ---------------------------------------------------------
   有 map 字段的作物不会出现在农场种子栏，
   只能在该地图的田块里种。原有的蘑菇/水稻/茶/棉花/甘蔗
   也一并迁回原产地。
   ========================================================= */
DATA.MAP_CROPS = [
  { key:'fern',       name:'蕨芽',     emoji:'🥬', seed:70,  days:3, sell:95,  exp:14, lv:1, seasons:[0,1], map:'forest',  desc:'林下阴湿处冒出来的嫩芽，焯水后很清口。' },
  { key:'lingzhi',    name:'赤芝',     emoji:'🍄', seed:520, days:6, sell:680, exp:70, lv:1, seasons:[1,2], map:'forest',  desc:'守林人只在老树根上见过，磨粉能入药。' },
  { key:'lotus',      name:'莲藕',     emoji:'🪷', seed:150, days:4, sell:240, exp:24, lv:1, seasons:[1,2], map:'valley',  desc:'从河泥里整节拔出来，断口会拉丝。' },
  { key:'waterchest', name:'菱角',     emoji:'🌰', seed:110, days:3, sell:180, exp:18, lv:1, seasons:[1,2], map:'valley',  desc:'壳上有角，煮熟了粉粉的。' },
  { key:'flax',       name:'亚麻',     emoji:'🌿', seed:130, days:4, sell:210, exp:22, lv:1, seasons:[0,1], map:'prairie', desc:'纤维很长，草原人拿它织夏布。' },
  { key:'oat',        name:'燕麦',     emoji:'🌾', seed:80,  days:3, sell:150, exp:15, lv:1, seasons:[0,2], map:'prairie', desc:'马和鸟都爱，磨粉也能烤饼。' },
  { key:'coconut',    name:'椰子',     emoji:'🥥', seed:220, days:5, sell:260, exp:28, lv:1, seasons:[0,1,2,3], map:'island', desc:'摇一摇能听见海。' },
  { key:'seagrape',   name:'海葡萄',   emoji:'🍇', seed:260, days:4, sell:320, exp:32, lv:1, seasons:[1,2], map:'island', desc:'长在潮间带的礁石上，自带咸味。' },
  { key:'iceberry',   name:'冰莓',     emoji:'🫐', seed:300, days:5, sell:360, exp:36, lv:1, seasons:[3], map:'snow', desc:'雪化时才结果，摘下来不化。' },
  { key:'snowwheat',  name:'雪麦',     emoji:'🌾', seed:180, days:4, sell:280, exp:26, lv:1, seasons:[2,3], map:'snow', desc:'埋在雪下过冬，磨出的粉特别白。' },
  { key:'date',       name:'椰枣',     emoji:'🌴', seed:190, days:5, sell:300, exp:30, lv:1, seasons:[1,2], map:'desert', desc:'晒干能放一年，商队按袋收。' },
  { key:'prickly',    name:'仙人掌果', emoji:'🌵', seed:140, days:3, sell:220, exp:22, lv:1, seasons:[0,1], map:'desert', desc:'刺要刮干净，果肉却是凉的。' },
  { key:'saffron',    name:'藏红花',   emoji:'🌺', seed:760, days:7, sell:900, exp:96, lv:1, seasons:[2], map:'desert', desc:'只取三根花丝，一亩地晒不出半两。' }
];
DATA.NEW_CROPS.push.apply(DATA.NEW_CROPS, DATA.MAP_CROPS);

/* 原有的原产地作物：不再在农场种植序列里出现 */
(function relocate(){
  const mapOf = { mushroom:'forest', rice:'valley', tea:'valley', cotton:'prairie', sugarcane:'island' };
  DATA.NEW_CROPS.forEach(c => { if (mapOf[c.key]) c.map = mapOf[c.key]; });
  // 兼容已经复制到 CROPS 的情况（data6 在 core 之前，这里主要防止重复加载）
  if (typeof CROPS !== 'undefined') CROPS.forEach(c => { if (mapOf[c.key]) c.map = mapOf[c.key]; });
})();

/* =========================================================
   三、六张地图
   ========================================================= */
DATA.MAPS = [
  { id:'forest', name:'苔原林场', emoji:'🌲', lv:3, climate:'湿润 · 常年有雾',
    desc:'老杉木一排排站着，菌子在背阴处冒头。守林人住在山脊上。',
    crops:['mushroom','fern','lingzhi'], fishSpot:'forest_brook',
    facility:'forestry', local:'forage', localName:'林下采菌',
    perk:{ id:'forest', name:'林场分红', desc:'每次伐木额外 +1 木材，家具售价 +10%' } },
  { id:'valley', name:'苇岸河谷', emoji:'🌾', lv:5, climate:'水汽重 · 芦苇白',
    desc:'水退下去就是田，水涨上来就是塘。摆渡人一天只来回两趟。',
    crops:['rice','lotus','waterchest','tea'], fishSpot:'valley_pool',
    facility:'pond', local:'ferry', localName:'跟船出河',
    perk:{ id:'valley', name:'水乡水路', desc:'鱼获售价 +8%，鱼塘繁育更快' } },
  { id:'prairie', name:'长风草原', emoji:'🌿', lv:7, climate:'风大 · 草浪高',
    desc:'天压得很低，牛羊走得比人慢。牧人说，风里能听见远处的事。',
    crops:['cotton','flax','oat'], fishSpot:null,
    facility:'ranch', local:'ride', localName:'骑马跑一圈',
    perk:{ id:'prairie', name:'牧人相赠', desc:'牧场产出有 20% 概率 +1，骑马不花体力' } },
  { id:'island', name:'潮汐岛', emoji:'🏝️', lv:9, climate:'咸风 · 日头毒',
    desc:'退潮时露出一条石路，涨潮就断了。灯塔晚上才亮。',
    crops:['sugarcane','coconut','seagrape'], fishSpot:'island_reef',
    facility:'salt', local:'beachcomb', localName:'退潮赶海',
    perk:{ id:'island', name:'海岛商路', desc:'海岛作物与加工品售价 +15%' } },
  { id:'snow', name:'霜岭雪原', emoji:'🏔️', lv:12, climate:'极冷 · 雪不化',
    desc:'雪线以上只有麦子和莓子肯长。温泉边的屋子整夜亮着灯。',
    crops:['iceberry','snowwheat'], fishSpot:'snow_lake',
    facility:'ice', local:'hotspring', localName:'泡一次温泉',
    perk:{ id:'snow', name:'冰窖陈酿', desc:'冰酒与冷饮加工品售价 +20%，体力上限 +5' } },
  { id:'desert', name:'赤沙绿洲', emoji:'🏜️', lv:15, climate:'干热 · 昼夜温差大',
    desc:'商队沿着旧河道走，绿洲只有一小片。陶匠的窑昼夜不熄。',
    crops:['date','prickly','saffron'], fishSpot:'desert_oasis',
    facility:'caravan', local:'caravanDeal', localName:'和商队做买卖',
    perk:{ id:'desert', name:'香料之路', desc:'香料与椰枣制品售价 +20%，商队价格更好' } }
];
DATA.mapById = id => DATA.MAPS.find(m => m.id === id) || null;

DATA.SCENES.push(
  { id:'forest',  name:'苔原林场', emoji:'🌲', desc:'林场、菌子与守林人',   unlock:'lv:3' },
  { id:'valley',  name:'苇岸河谷', emoji:'🌾', desc:'水稻、鱼塘与摆渡人',   unlock:'lv:5' },
  { id:'prairie', name:'长风草原', emoji:'🌿', desc:'牧场、羊毛与牧人',     unlock:'lv:7' },
  { id:'island',  name:'潮汐岛',   emoji:'🏝️', desc:'甘蔗、海货与灯塔',    unlock:'lv:9' },
  { id:'snow',    name:'霜岭雪原', emoji:'🏔️', desc:'雪麦、冰酒与温泉',    unlock:'lv:12' },
  { id:'desert',  name:'赤沙绿洲', emoji:'🏜️', desc:'椰枣、香料与商队',    unlock:'lv:15' },
  { id:'grange',    name:'农庄',   emoji:'🏡', desc:'牧场、禽舍、林场、鱼塘与加工坊', unlock:null },
  { id:'ledger',  name:'账房',     emoji:'📒', desc:'收支、结余与物品流水', unlock:null }
);

/* 地图作物只在本地图出现：给 UI 一个统一查询 */
DATA.cropsOfMap = id => DATA.NEW_CROPS.filter(c => c.map === id);
DATA.farmCrops = () => DATA.NEW_CROPS.filter(c => !c.map);

/* =========================================================
   四、渔场与鱼（含尺寸）
   ========================================================= */
DATA.FISHING_SPOTS.push(
  { id:'forest_brook', name:'林间溪', emoji:'🏞️', cost:5,  unlock:'lv:3',  desc:'水从树根下过，凉得刺手' },
  { id:'valley_pool',  name:'莲池',   emoji:'🪷', cost:7,  unlock:'lv:5',  desc:'荷叶底下常有动静' },
  { id:'island_reef',  name:'岛礁',   emoji:'🪸', cost:11, unlock:'lv:9',  desc:'退潮后礁石缝里全是鱼' },
  { id:'snow_lake',    name:'冰湖',   emoji:'🧊', cost:13, unlock:'lv:12', desc:'凿开一个洞，等很久' },
  { id:'desert_oasis', name:'绿洲',   emoji:'🌴', cost:12, unlock:'lv:15', desc:'沙包围着的一小片水' }
);

DATA.FISH.push(
  { id:'fish_forest_trout', name:'林溪鳟', emoji:'🐟', rarity:2, sell:180, diff:2, spots:['forest_brook'], seasons:[0,1,2,3], weather:'any', time:'any', size:[18,42], desc:'背上有苔色的斑点，离水就暗下去。' },
  { id:'fish_moss_carp',    name:'苔斑鲤', emoji:'🐠', rarity:3, sell:380, diff:3, spots:['forest_brook'], seasons:[1,2], weather:'rain', time:'day', size:[20,55], desc:'鳞片缝里真的长着细苔。' },
  { id:'fish_forest_king',  name:'林王·年轮', emoji:'👑', rarity:5, sell:2600, diff:5, spots:['forest_brook'], seasons:[2], weather:'fog', time:'night', size:[70,120], legend:true, desc:'守林人说，它比这片林子还老。' },
  { id:'fish_lotus_koi',    name:'莲池锦鲤', emoji:'🎏', rarity:3, sell:520, diff:3, spots:['valley_pool'], seasons:[1,2], weather:'sun', time:'day', size:[25,70], desc:'尾鳍像一匹摊开的绸。' },
  { id:'fish_knife',        name:'银鳞刀鱼', emoji:'🐟', rarity:2, sell:300, diff:3, spots:['valley_pool'], seasons:[0,3], weather:'any', time:'any', size:[30,80], desc:'薄得能透光，逆着水游。' },
  { id:'fish_clown',        name:'珊瑚小丑', emoji:'🐠', rarity:2, sell:260, diff:2, spots:['island_reef'], seasons:[0,1,2,3], weather:'sun', time:'day', size:[8,20], desc:'一直躲在海葵里，抓它得等。' },
  { id:'fish_grouper',      name:'岛礁石斑', emoji:'🐡', rarity:3, sell:620, diff:4, spots:['island_reef'], seasons:[1,2], weather:'any', time:'any', size:[40,110], desc:'力气大，第一下总往礁洞里钻。' },
  { id:'fish_snow_salmon',  name:'冰湖白鲑', emoji:'🐟', rarity:3, sell:680, diff:4, spots:['snow_lake'], seasons:[3], weather:'snow', time:'any', size:[35,90], desc:'在冰下也能闻到饵的味道。' },
  { id:'fish_sand_cat',     name:'沙洲鲶',   emoji:'🐋', rarity:3, sell:560, diff:4, spots:['desert_oasis'], seasons:[1,2,3], weather:'any', time:'night', size:[30,85], desc:'埋在沙底的坑里，等夜里凉下来。' },
  { id:'fish_desert_king',  name:'漠王·蜃楼', emoji:'👑', rarity:5, sell:4200, diff:5, spots:['desert_oasis'], seasons:[1], weather:'sun', time:'night', size:[80,150], legend:true, desc:'商队说看见过它在沙上飞。' }
);

/* 只补本文件新加的鱼。
   data2 已经把当时全部鱼并入过 ITEM_LIST，这里若整表再推一次，
   那 24 条会重复入列 —— 图鉴分母跟着虚高 24，而 foundCount 按 id 记，
   玩家永远集不齐（itemList 407 / ITEMS 383 / collectTotal 318 的差值就是这 24 条）。 */
const FX44_FISH_SEEN = {};
ITEM_LIST.forEach(i => { FX44_FISH_SEEN[i.id] = 1; });
DATA.FISH.forEach(f => {
  if (FX44_FISH_SEEN[f.id]) return;
  ITEM_LIST.push({
    id:f.id, name:f.name, emoji:f.emoji, kind:'fish', sell:f.sell, rarity:f.rarity,
    collect:'fish', desc:f.desc
  });
});

/* 作物饵料：补进可装备鱼饵表 */
DATA.TACKLE.baits.push(
  { id:'bait_dough', name:'面团饵', emoji:'🟤', rare:0.04, size:0.04, price:18, desc:'麦粉揉的，鲫鲤都认；大物率 +4%' },
  { id:'bait_corn',  name:'玉米饵', emoji:'🌽', rare:0.04, size:0.06, price:22, desc:'煮熟的玉米粒，草鱼最爱；大物率 +6%' },
  { id:'bait_fruit', name:'果香饵', emoji:'🍓', rare:0.08, size:0.09, price:40, desc:'果肉发酵的酸甜味；稀有鱼 +8%、大物率 +9%' },
  { id:'bait_meat',  name:'鱼糜饵', emoji:'🐟', rare:0.14, size:0.03, price:55, desc:'拿小杂鱼剁的，肉食鱼挡不住；稀有鱼 +14%' }
);
DATA.TACKLE.baits.forEach(b => {
  if (b.id === 'bait_shiny') b.size = 0.08;
  if (b.id === 'bait_star')  b.size = 0.18;
});

/* =========================================================
   五、牧场 / 禽舍 / 林场 / 鱼塘
   ========================================================= */
DATA.RANCH_ANIMALS = [
  { id:'cow',    name:'奶牛', emoji:'🐄', cost:1400, days:2, prod:'prod_milk',     qty:[1,2], desc:'温顺，挤奶时会自己站好。' },
  { id:'goat',   name:'山羊', emoji:'🐐', cost:1100, days:2, prod:'prod_goatmilk', qty:[1,2], desc:'爱爬高，什么都啃。' },
  { id:'sheep',  name:'绵羊', emoji:'🐑', cost:1600, days:3, prod:'prod_wool',     qty:[1,2], desc:'剪毛的时候一动不动。' },
  { id:'alpaca', name:'羊驼', emoji:'🦙', cost:3200, days:4, prod:'prod_fiber',    qty:[1,2], desc:'脾气大，但绒是真的好。' },
  { id:'horse',  name:'马',   emoji:'🐎', cost:4800, days:0, prod:null,            qty:[0,0], desc:'不产东西；骑着它出门不花体力，牧场整体产出 +5%。' }
];
DATA.RANCH_ANIMALS_BY_ID = {};
DATA.RANCH_ANIMALS.forEach(a => DATA.RANCH_ANIMALS_BY_ID[a.id] = a);
DATA.ANIMAL_NAMES = ['团子','栗子','阿灰','花卷','豆豆','二两','麦芽','阿黄','小满','雪球','铁蛋','棉花'];

DATA.BIRDS = [
  { id:'pigeon',     name:'灰鸽',   emoji:'🕊️', cost:600,  days:1, prod:'prod_pigeon', qty:[1,1], desc:'每天带回一封不知谁写的信。', perk:'鸽信：每天带回一份随机小礼' },
  { id:'pheasant',   name:'雉鸡',   emoji:'🐦', cost:900,  days:2, prod:'prod_egg',    qty:[1,2], desc:'尾羽很长，叫起来吵。', perk:'蛋产量稳定' },
  { id:'peacock',    name:'孔雀',   emoji:'🦚', cost:3600, days:3, prod:'prod_peacock',qty:[1,1], desc:'开屏看心情，掉翎不看心情。', perk:'家园舒适度 +2' },
  { id:'swan',       name:'天鹅',   emoji:'🦢', cost:2800, days:3, prod:'prod_down',   qty:[1,2], desc:'在水面滑过时一点声音都没有。', perk:'所有农产品售价 +2%' },
  { id:'kingfisher', name:'翠鸟',   emoji:'🦜', cost:2200, days:2, prod:'prod_feather',qty:[1,1], desc:'停在竹竿上，盯水能盯一下午。', perk:'钓鱼命中区 +6' },
  { id:'owl',        name:'雪鸮',   emoji:'🦉', cost:4200, days:4, prod:'prod_feather',qty:[1,1], desc:'夜里睁眼，白天装睡。', perk:'夜间稀有鱼与矿物概率提升' }
];
DATA.BIRDS_BY_ID = {};
DATA.BIRDS.forEach(b => DATA.BIRDS_BY_ID[b.id] = b);
DATA.BIRD_NAMES = ['小灰','阿羽','雪团','墨点','铜铃','白露','小满','阿信'];

DATA.TREES = [
  { id:'fir',    name:'杉木', emoji:'🌲', cost:120, days:5, wood:[6,9], extra:'resin',       extraN:[1,2], desc:'长得直，是盖房的主料。' },
  { id:'maple',  name:'枫树', emoji:'🍁', cost:180, days:6, wood:[4,6], extra:'maple_syrup', extraN:[1,1], desc:'秋天割糖，冬天烧火。' },
  { id:'birch',  name:'白桦', emoji:'🌳', cost:150, days:5, wood:[5,7], extra:'bark',        extraN:[1,2], desc:'皮能写字，木质也轻。' },
  { id:'bamboo', name:'竹林', emoji:'🎋', cost:100, days:3, wood:[2,3], extra:'bamboo',      extraN:[3,5], desc:'一丛一丛，砍了还会发。' }
];
DATA.TREES_BY_ID = {};
DATA.TREES.forEach(t => DATA.TREES_BY_ID[t.id] = t);

DATA.POND_CAP = [6, 9, 12];
DATA.POND_UPGRADE = [1200, 2600];
DATA.RANCH_SLOTS = [4, 6, 8];
DATA.RANCH_UPGRADE = [1800, 3600];
DATA.AVIARY_SLOTS = [3, 4, 6];
DATA.AVIARY_UPGRADE = [1600, 3200];
DATA.FOREST_SLOTS = [6, 8, 10];
DATA.FOREST_UPGRADE = [1400, 2800];

/* =========================================================
   六、加工配方（农庄加工坊 · 即时制作）
   ========================================================= */
DATA.CRAFT6 = [
  /* 饵料 */
  { id:'c_bait_dough', name:'揉面团饵', out:'bait_dough', qty:3, input:{ crop_wheat:2 }, lv:1, exp:4, tag:'饵料' },
  { id:'c_bait_corn',  name:'煮玉米饵', out:'bait_corn',  qty:3, input:{ crop_corn:2 },  lv:1, exp:5, tag:'饵料' },
  { id:'c_bait_fruit', name:'发酵果饵', out:'bait_fruit', qty:2, input:{ crop_strawberry:2, prod_honey:1 }, lv:3, exp:9, tag:'饵料' },
  { id:'c_bait_meat',  name:'剁鱼糜饵', out:'bait_meat',  qty:2, input:{ fish_brook_minnow:3 }, lv:2, exp:7, tag:'饵料' },
  /* 堆肥 */
  { id:'c_compost',      name:'沤一堆肥', out:'compost',      qty:2, input:{ prod_manure:1, crop_parsnip:2, crop_wheat:1 }, lv:1, exp:6, tag:'堆肥' },
  { id:'c_compost_rich', name:'配沃土肥', out:'compost_rich', qty:1, input:{ compost:2, crop_mushroom:1, prod_manure:1 }, lv:4, exp:14, tag:'堆肥' },
  /* 牧场 */
  { id:'c_cheese',  name:'压一块奶酪', out:'p_cheese',  qty:1, input:{ prod_milk:2 }, lv:1, exp:8, tag:'牧场' },
  { id:'c_butter',  name:'搅一罐黄油', out:'p_butter',  qty:1, input:{ prod_milk:2 }, lv:1, exp:7, tag:'牧场' },
  { id:'c_yogurt',  name:'发一坛酸奶', out:'p_yogurt',  qty:2, input:{ prod_goatmilk:2 }, lv:2, exp:9, tag:'牧场' },
  { id:'c_yarn',    name:'纺一轴毛线', out:'p_yarn',    qty:2, input:{ prod_wool:2 }, lv:2, exp:10, tag:'牧场' },
  { id:'c_woolcloth', name:'织一匹毛呢', out:'p_woolcloth', qty:1, input:{ p_yarn:2, prod_fiber:1 }, lv:4, exp:18, tag:'牧场' },
  { id:'c_hay',     name:'扎一捆干草', out:'hay',       qty:4, input:{ crop_wheat:2, crop_oat:1 }, lv:1, exp:4, tag:'牧场' },
  { id:'c_birdfeed',name:'拌谷粒饲料', out:'bird_feed', qty:4, input:{ crop_oat:2, crop_corn:1 }, lv:1, exp:5, tag:'牧场' },
  /* 林场 */
  { id:'c_plank',    name:'锯一批木板', out:'p_plank',     qty:2, input:{ wood:6 }, lv:1, exp:7, tag:'林场' },
  { id:'c_paper',    name:'抄一刀竹纸', out:'p_paper',     qty:2, input:{ bamboo:4 }, lv:2, exp:11, tag:'林场' },
  { id:'c_charcoal', name:'烧一窑木炭', out:'p_charcoal',  qty:3, input:{ wood:5, bamboo:1 }, lv:2, exp:9, tag:'林场' },
  { id:'c_furniture',name:'打一件家具', out:'p_furniture', qty:1, input:{ p_plank:4, resin:2, hardwood:1 }, lv:5, exp:30, tag:'林场' },
  { id:'c_maplecandy',name:'熬枫糖块',  out:'p_maple_candy',qty:2,input:{ maple_syrup:2 }, lv:2, exp:10, tag:'林场' },
  { id:'c_dried',    name:'晒一串干菌', out:'p_dried_mushroom', qty:2, input:{ crop_mushroom:3 }, lv:2, exp:10, tag:'林场' },
  { id:'c_fernpickle',name:'腌一坛蕨菜',out:'p_fern_pickle', qty:2, input:{ crop_fern:3, p_sea_salt:1 }, lv:2, exp:10, tag:'林场' },
  { id:'c_lingzhi',  name:'磨赤芝粉',   out:'p_lingzhi_powder', qty:1, input:{ crop_lingzhi:2 }, lv:4, exp:22, tag:'林场' },
  /* 河谷 */
  { id:'c_ricewine', name:'酿一坛米酒', out:'p_rice_wine', qty:1, input:{ crop_rice:3, p_rice:1 }, lv:2, exp:16, tag:'河谷' },
  { id:'c_lotustea', name:'窨莲叶茶',   out:'p_lotus_tea', qty:2, input:{ crop_lotus:2, crop_tea:1 }, lv:3, exp:16, tag:'河谷' },
  { id:'c_starch',   name:'澄菱粉',     out:'p_waterchest_starch', qty:2, input:{ crop_waterchest:3 }, lv:1, exp:8, tag:'河谷' },
  /* 草原 */
  { id:'c_oatflour', name:'磨燕麦粉',   out:'p_oat_flour', qty:2, input:{ crop_oat:3 }, lv:1, exp:8, tag:'草原' },
  { id:'c_flaxoil',  name:'榨亚麻籽油', out:'p_flax_oil',  qty:1, input:{ crop_flax:3 }, lv:2, exp:12, tag:'草原' },
  /* 海岛 */
  { id:'c_salt',     name:'晒一板海盐', out:'p_sea_salt',  qty:3, input:{ crop_seagrape:1, stone:1 }, lv:1, exp:8, tag:'海岛' },
  { id:'c_coconut',  name:'冷压椰油',   out:'p_coconut_oil', qty:1, input:{ crop_coconut:2 }, lv:2, exp:12, tag:'海岛' },
  { id:'c_rum',      name:'蒸馏朗姆酒', out:'p_rum',       qty:1, input:{ crop_sugarcane:4, p_sugar:1 }, lv:4, exp:26, tag:'海岛' },
  { id:'c_seajam',   name:'熬海葡萄酱', out:'p_seagrape_jam', qty:1, input:{ crop_seagrape:3, p_sugar:1 }, lv:2, exp:14, tag:'海岛' },
  /* 雪地 */
  { id:'c_icewine',  name:'酿一瓶冰酒', out:'p_ice_wine',  qty:1, input:{ crop_iceberry:3, p_sugar:1 }, lv:5, exp:34, tag:'雪地' },
  { id:'c_frozen',   name:'做一份冻莓', out:'p_frozen_berry', qty:2, input:{ crop_iceberry:2, prod_milk:1 }, lv:2, exp:12, tag:'雪地' },
  { id:'c_snowflour',name:'磨雪麦粉',   out:'p_snow_flour', qty:2, input:{ crop_snowwheat:3 }, lv:2, exp:12, tag:'雪地' },
  /* 沙地 */
  { id:'c_datesyrup',name:'熬椰枣糖浆', out:'p_date_syrup', qty:1, input:{ crop_date:3 }, lv:2, exp:12, tag:'沙地' },
  { id:'c_cactus',   name:'凝仙人掌果冻',out:'p_cactus_jelly', qty:2, input:{ crop_prickly:3, p_sugar:1 }, lv:2, exp:12, tag:'沙地' },
  { id:'c_spice',    name:'配十二味香料',out:'p_spice',    qty:1, input:{ crop_saffron:2, crop_prickly:2, p_sea_salt:1 }, lv:5, exp:30, tag:'沙地' },
  /* 禽舍 */
  { id:'c_quill',    name:'削一支羽毛笔', out:'p_quill',   qty:1, input:{ prod_feather:2, p_paper:1 }, lv:2, exp:12, tag:'禽舍' },
  { id:'c_pillow',   name:'缝一只羽绒枕', out:'p_pillow',  qty:1, input:{ prod_down:3, p_cloth:1 }, lv:3, exp:22, tag:'禽舍' },
  { id:'c_fan',      name:'扎一把羽扇',   out:'p_fan',     qty:1, input:{ prod_peacock:2, bamboo:2 }, lv:4, exp:24, tag:'禽舍' },
  /* 林场补充：桦皮也能抄纸 */
  { id:'c_barkpaper',name:'抄一张桦皮纸', out:'p_paper',   qty:1, input:{ bark:2, bamboo:1 }, lv:2, exp:9, tag:'林场' }
];

/* =========================================================
   七、地图主线（每张地图三章）
   ========================================================= */
DATA.MAP_QUESTS = {
  forest:[
    { title:'第一章 · 林下的规矩', goal:{ type:'harvest', n:6 },
      desc:'先在林场田里收 6 次作物，守林人才肯跟你说话。',
      story:['祁砚蹲在树桩边数年轮，头也没抬。','「林子不怕人进来，怕人进来不认路。」','他递给你一把旧柴刀：「先收六垄，再谈别的。」'],
      reward:{ coins:700, exp:110, items:{ wood:10, bait_dough:5 } } },
    { title:'第二章 · 第一车木料', goal:{ type:'wood', n:20 },
      desc:'从林场砍下 20 份木材。',
      story:['第一车木料推出山口时，阿棠在山道上等你。','「木头要晒够日子才不会裂。」','她往车辕上系了一截红绳：「图个吉利。」'],
      reward:{ coins:1400, exp:180, items:{ p_plank:4, maple_syrup:2 } } },
    { title:'第三章 · 守林人的托付', goal:{ type:'npc', id:'qiyan', n:3, extra:{ type:'craft', n:3 } },
      desc:'和祁砚处到 3 心，并在加工坊做 3 次东西。',
      story:['祁砚把那枚年轮片放在你手心。','「这片林子我看了四十年，总得有人接着看。」','「不用天天来。记得路就行。」'],
      reward:{ coins:2600, exp:320, items:{ p_furniture:1, map_forest_ring:1 } } }
  ],
  valley:[
    { title:'第一章 · 水退下去的地方', goal:{ type:'harvest', n:8 },
      desc:'在河谷田里收 8 次作物。',
      story:['老霁把船篙往泥里一插，船就停住了。','「水退下去是田，涨上来是塘，你别跟水较劲。」','他指了指岸边的秧田：「先插八垄，站稳了再说。」'],
      reward:{ coins:900, exp:130, items:{ crop_rice:4, p_rice:2 } } },
    { title:'第二章 · 莲池里有东西', goal:{ type:'fish', n:5 },
      desc:'在莲池钓上 5 条鱼。',
      story:['莲池的浮萍被什么东西顶开，又合上。','苇娘在岸上编席，头也不抬：「它每天都来，就看谁等得住。」','第五竿下去时，水面终于翻了个身。'],
      reward:{ coins:1600, exp:200, items:{ p_lotus_tea:3, bait_fruit:4 } } },
    { title:'第三章 · 摆渡人的旧事', goal:{ type:'npc', id:'laoji', n:3, extra:{ type:'craft', n:3 } },
      desc:'和老霁处到 3 心，并在加工坊做 3 次东西。',
      story:['老霁从船板底下摸出一支芦笛。','「年轻时候吹的，现在气不够了。」','「你拿着。哪天想过河，吹一声。」'],
      reward:{ coins:3000, exp:360, items:{ p_rice_wine:2, map_valley_reed:1 } } }
  ],
  prairie:[
    { title:'第一章 · 牧场第一天', goal:{ type:'ranch', n:6 },
      desc:'从牧场收 6 次产出。',
      story:['巴特尔把一捆干草扔到你脚边。','「牛不看你说什么，看你会不会起早。」','天还没亮，牧场已经全是白汽。'],
      reward:{ coins:1000, exp:150, items:{ hay:8, prod_milk:2 } } },
    { title:'第二章 · 羊毛与奶', goal:{ type:'craft', n:4 },
      desc:'在加工坊做 4 次东西。',
      story:['温宁把刚剪下的羊毛摊在篱笆上晒。','「别嫌它膻。洗干净、纺成线，就是另一回事了。」','你试着纺了第一轴线，粗细不匀，她笑了很久。'],
      reward:{ coins:1800, exp:220, items:{ p_yarn:3, p_cheese:2 } } },
    { title:'第三章 · 巴特尔的马', goal:{ type:'npc', id:'bateer', n:3, extra:{ type:'ranch', n:6 } },
      desc:'和巴特尔处到 3 心，再收 6 次牧场产出。',
      story:['巴特尔把那根马鬃绳系在你门把上。','「马认家，人也认。」','他翻身上马，又回头：「下次跑远点。」'],
      reward:{ coins:3400, exp:400, items:{ map_prairie_horse:1, p_woolcloth:2 } } }
  ],
  island:[
    { title:'第一章 · 潮水退去', goal:{ type:'local', n:3 },
      desc:'在潮汐岛赶海 3 次。',
      story:['退潮后那条石路露出来，湿淋淋地通向灯塔。','南舟在塔顶喊：「别捡太满，留点给下一次潮！」','你弯腰时，一只小蟹从指缝溜走了。'],
      reward:{ coins:1100, exp:160, items:{ p_sea_salt:4, fish_fry:2 } } },
    { title:'第二章 · 灯塔的账', goal:{ type:'fish', n:4 },
      desc:'在岛礁钓上 4 条鱼。',
      story:['汐从水里冒出来，头发贴在脸上。','「礁石缝里有石斑，力气大，别硬拉。」','她把护目镜推上去：「钓到了分我一条。」'],
      reward:{ coins:2000, exp:260, items:{ p_coconut_oil:2, bait_meat:3 } } },
    { title:'第三章 · 南舟的航线', goal:{ type:'npc', id:'nanzhou', n:3, extra:{ type:'craft', n:3 } },
      desc:'和南舟处到 3 心，并在加工坊做 3 次东西。',
      story:['南舟把旧海图铺在塔顶，用铅笔描了一条线。','「这条航线我走了三十年，现在交给你。」','「别弄丢。海上没有路，只有记性。」'],
      reward:{ coins:3800, exp:460, items:{ p_rum:1, map_island_shell:1 } } }
  ],
  snow:[
    { title:'第一章 · 雪线下种', goal:{ type:'harvest', n:6 },
      desc:'在雪原田里收 6 次作物。',
      story:['雪见把一碗热汤塞给你，汤面浮着几颗冰莓。','「雪底下是活的，你别不信。」','她指了指温室：「拔六垄，手就不会冻僵了。」'],
      reward:{ coins:1300, exp:190, items:{ p_frozen_berry:2, hay:6 } } },
    { title:'第二章 · 冰窖', goal:{ type:'craft', n:3 },
      desc:'在加工坊做 3 次东西。',
      story:['冰窖的门一开，冷气顺着裤脚往上爬。','白戍把一坛酒搬进去：「冻过的葡萄才甜。」','「等第一场大雪，再来开。」'],
      reward:{ coins:2400, exp:300, items:{ p_snow_flour:2, p_ice_wine:1 } } },
    { title:'第三章 · 雪见的温泉', goal:{ type:'npc', id:'xuejian', n:3, extra:{ type:'local', n:2 } },
      desc:'和雪见处到 3 心，再泡 2 次温泉。',
      story:['雪见把一块霜花玻璃挂在你窗前。','「温泉不是用来洗的，是用来把话说完的。」','她笑起来，眼角的细纹里都是热气。'],
      reward:{ coins:4200, exp:520, items:{ map_snow_glass:1, p_ice_wine:2 } } }
  ],
  desert:[
    { title:'第一章 · 绿洲引水', goal:{ type:'harvest', n:6 },
      desc:'在绿洲田里收 6 次作物。',
      story:['沙舟把水囊递给你，皮子上全是划痕。','「在沙里，水比金子贵。别浪费。」','你拧开木闸，细水顺着沟渠爬进田里。'],
      reward:{ coins:1500, exp:210, items:{ p_date_syrup:2, bait_corn:4 } } },
    { title:'第二章 · 商队货源', goal:{ type:'craft', n:4 },
      desc:'在加工坊做 4 次东西。',
      story:['泥青把刚出窑的陶罐排成一排。','「商队收香料，也收罐子。装得住的才值钱。」','她敲了敲罐壁，声音很脆。'],
      reward:{ coins:2600, exp:340, items:{ p_cactus_jelly:3, p_spice:1 } } },
    { title:'第三章 · 泥青的陶', goal:{ type:'npc', id:'niqing', n:3, extra:{ type:'local', n:2 } },
      desc:'和泥青处到 3 心，再和商队做 2 次买卖。',
      story:['泥青把那枚沙海古币嵌进一只小陶盘里。','「沙埋了它几百年，又被你捡回来。」','「东西只要还有人记得，就不算丢。」'],
      reward:{ coins:5000, exp:620, items:{ map_desert_coin:1, p_spice:2 } } }
  ]
};

/* =========================================================
   八、十二位新 NPC
   ---------------------------------------------------------
   对话带 {name} 占位符，会替换成玩家自定义的名字。
   ========================================================= */
const NEW_NPCS = [
  {
    id:'qiyan', name:'祁砚', emoji:'🌲', role:'守林人', map:'forest',
    likes:['wood','bark','crop_fern'], loves:['crop_lingzhi','p_furniture'], dislikes:['junk_can','p_charcoal'],
    hello:['林子不怕人进来，怕人进来不认路。','你听，西边那棵老杉在响。','别把火带进山。'],
    talk:{
      daily:['今天雾大，别往山脊那边走，容易转不回来。','新栽的杉苗要压一脚土，不然风一吹就歪。','{name}，你鞋底的泥是林场的，我认得。'],
      heart:['我数了四十年年轮，还是数不清这一片。','以前有个伐木队来过，走的时候山秃了一半。我把路口封了。','你要真想学，明早跟我走一趟北坡。'],
      gossip:['阿棠那丫头，采药不要命，你替我看着她点。','山下木匠罗宾来收木料，给价还算实在。'],
      ask:{ q:'你说，林子该不该砍？', opts:[
        { t:'该砍的砍，该留的留', d:2, reply:'他点点头：「你这话，像干过活的。」' },
        { t:'一棵都不动最好', d:0, reply:'「那你就别吃饭了。」他难得笑了一下。' }
      ] }
    },
    event:{ h:4, title:'北坡的雷击木', lines:[
      '祁砚带你走到北坡，一棵焦黑的老杉横在地上。',
      '「去年雷劈的。我本想让它在原地烂掉。」',
      '「可你上回说，木头要晒够日子才不会裂。」'
    ], choices:[
      { t:'那就锯开，做成能用的东西', d:2, reply:'他把锯子递给你：「年轮密，费力气。慢慢来。」' },
      { t:'让它留在原地吧', d:1, reply:'「也行。」他蹲下来，摸了摸焦黑的树皮。' }
    ] }
  },
  {
    id:'atang', name:'阿棠', emoji:'🌿', role:'采药人', map:'forest',
    likes:['crop_mushroom','crop_fern','flower_spring'], loves:['crop_lingzhi','p_lingzhi_powder'], dislikes:['ore_gold','junk_boot'],
    hello:['别踩那丛，它还没长好。','你身上有股木头味，刚从北坡回来？','药不苦，苦的是等它长。'],
    talk:{
      daily:['今天露水重，正好掐蕨芽。','菌子要看根，白根才有毒，别问我怎么知道的。','{name}，你手稳，帮我扶一下这根藤。'],
      heart:['我爹说采药的人不能贪，采三留七。','有一年我把一片赤芝采绝了，第二年那面坡什么都没长。','从那以后我就只采一半。'],
      gossip:['祁砚看着冷，其实谁家缺柴他都记得。','我上次去镇上，米娜说想要一株活的赤芝。'],
      ask:{ q:'要是有人出高价买你采的赤芝，你卖吗？', opts:[
        { t:'留够种，剩下的卖', d:2, reply:'「你懂。」她把一株小苗塞进你手里，「这个拿回去种。」' },
        { t:'高价当然全卖', d:-1, reply:'她看了你一眼，把背篓往上提了提，没接话。' }
      ] }
    },
    event:{ h:4, title:'雨后的赤芝', lines:[
      '雨停后，阿棠带你去看一面背阴的石壁。',
      '「今年只出了三株。我打算留两株。」',
      '「剩下一株……你要是想要，就拿去。」'
    ], choices:[
      { t:'我不急，先让它长着', d:2, reply:'她眼睛亮起来：「那我给你留着，等它开伞。」' },
      { t:'那我就不客气了', d:0, reply:'她把最小的一株递给你：「喏。」' }
    ] }
  },
  {
    id:'laoji', name:'老霁', emoji:'⛵', role:'摆渡人', map:'valley',
    likes:['p_rice','fish_river_perch','crop_lotus'], loves:['p_rice_wine','fish_lotus_koi'], dislikes:['junk_can','coal'],
    hello:['水涨了，今天只走两趟。','坐稳，别把手伸出去。','河记性比人好。'],
    talk:{
      daily:['早上水凉，鱼都沉底，过了晌午才好钓。','南边浅滩别去，底下有暗流。','{name}，你上回坐船落下的斗笠，我收在船篷里。'],
      heart:['我撑了三十年船，送走过很多人。','有个姑娘每年清明都来，坐到对岸又坐回来。','她不说找谁，我也不问。'],
      gossip:['苇娘嘴上厉害，编的席子却是全镇最好的。','祁砚年轻时也在河上待过，你不信吧？'],
      ask:{ q:'你说，人为什么总想渡到对岸去？', opts:[
        { t:'因为对岸有没见过的', d:2, reply:'他慢慢点头：「年轻时候我也这么想。」' },
        { t:'可能只是坐不住', d:1, reply:'他笑出声，船身跟着晃了一下。' }
      ] }
    },
    event:{ h:4, title:'船篷里的旧照片', lines:[
      '老霁从船篷夹层摸出一张发黄的照片。',
      '「年轻时候的船，比现在这条大。」',
      '「那时候我以为，河的对岸一定有更好的东西。」'
    ], choices:[
      { t:'现在觉得呢？', d:2, reply:'「现在觉得，能来回就挺好。」他把照片收回去。' },
      { t:'要是有更好的，我帮你去看', d:1, reply:'他摆摆手：「你先把自己的田种好。」' }
    ] }
  },
  {
    id:'weiniang', name:'苇娘', emoji:'🧺', role:'织席人', map:'valley',
    likes:['bamboo','crop_waterchest','fish_river_perch'], loves:['p_cloth','p_lotus_tea'], dislikes:['junk_weed','prod_manure'],
    hello:['别踩席子，刚晒的。','手上有活，嘴上就不闲。','芦苇要挑直的，人也一样。'],
    talk:{
      daily:['今天风干，席子晒一下午就能收。','你田里的水别放太满，根会烂。','{name}，你袖口破了，坐下我给你缝两针。'],
      heart:['我十六岁就会织席，织了半辈子。','有人说这手艺迟早没人要。','没人要就没要吧，我织给自己睡。'],
      gossip:['老霁一天只走两趟船，其实是在等一个人。','镇上那个木匠，上次来收席子，多给了我十个铜板。'],
      ask:{ q:'你说，老手艺还有用吗？', opts:[
        { t:'有用，只是要换个卖法', d:2, reply:'她停下手里的活：「怎么换？你说说。」' },
        { t:'没用就歇着呗', d:-1, reply:'「歇着？」她冷笑一声，「你倒是想得开。」' }
      ] }
    },
    event:{ h:4, title:'一匹旧夏布', lines:[
      '苇娘从柜底翻出一匹灰白的夏布。',
      '「我娘织的，放了二十年。」',
      '「你摸摸，比现在机器织的透气。」'
    ], choices:[
      { t:'做成衣服穿出去', d:2, reply:'她愣了一下，随即笑开：「行，我给你裁。」' },
      { t:'收起来，别弄坏了', d:1, reply:'「也是。」她重新包好，动作很轻。' }
    ] }
  },
  {
    id:'bateer', name:'巴特尔', emoji:'🐎', role:'牧人', map:'prairie',
    likes:['hay','prod_milk','crop_oat'], loves:['p_cheese','p_rum'], dislikes:['junk_boot','fish_clown'],
    hello:['马不骗人，人骗马。','风从北边来，今天要下。','起这么晚？牛都挤完奶了。'],
    talk:{
      daily:['草场往北挪了半里，羊自己知道路。','你牧场那几头，毛色不错。','{name}，你敢不敢跟我跑一圈？'],
      heart:['我阿爸说，牧人一辈子只做两件事：看天，看牲口。','有一年雪灾，我丢了七匹马。','找到最后一匹的时候，它站在我帐篷外头。'],
      gossip:['温宁给牲口看病不要钱，自己倒总忘了吃饭。','木匠罗宾来收羊毛，说我的羊养得好。'],
      ask:{ q:'牲口病了，治还是卖？', opts:[
        { t:'治，治到好为止', d:2, reply:'他用力拍你肩膀：「对！这才叫养。」' },
        { t:'看值不值', d:0, reply:'他皱起眉，但没反驳：「……也有人这么算。」' }
      ] }
    },
    event:{ h:4, title:'夜里的马群', lines:[
      '半夜起了风，马群在栅栏里打转。',
      '巴特尔提着灯站在风里，像一截树桩。',
      '「它们怕。你听，风里有狼。」'
    ], choices:[
      { t:'留下一起守到天亮', d:2, reply:'他把一件旧袍子扔给你：「穿上。别冻死。」' },
      { t:'狼不会真来吧？', d:0, reply:'他没回头：「你回去睡。门关好。」' }
    ] }
  },
  {
    id:'wenning', name:'温宁', emoji:'🩺', role:'兽医', map:'prairie',
    likes:['prod_goatmilk','prod_egg','hay'], loves:['p_yogurt','p_yarn'], dislikes:['ore_gold','junk_can'],
    hello:['它不咬人，别怕。','手先暖一暖再碰它。','你身上有干草味。'],
    talk:{
      daily:['小羊今天肯吃东西了，昨天还蔫着。','你牧场的牛蹄该修了，别拖。','{name}，你昨晚又没睡好吧？眼睛都红了。'],
      heart:['我救过很多牲口，也有救不回来的。','每回有牲口死，我都会记下它的名字。','记着，心里就有数了。'],
      gossip:['巴特尔看着粗，给马刷毛比谁都细。','米娜那边有只老猫，最近咳得厉害，你有空带点奶去。'],
      ask:{ q:'救不回来的，还有必要拼命救吗？', opts:[
        { t:'有，至少它知道自己被救过', d:2, reply:'她低下头，很久才说：「你说得对。」' },
        { t:'算了吧，省点力气', d:-1, reply:'她把手套摘下来，动作慢了下来。' }
      ] }
    },
    event:{ h:4, title:'难产的那一夜', lines:[
      '母羊难产，温宁守了一整夜。',
      '天亮时小羊终于落地，她坐在地上，手还在抖。',
      '「每次这种时候，我都想不干了。」'
    ], choices:[
      { t:'递杯热水，陪她坐一会儿', d:2, reply:'她接过杯子，低声说：「谢谢。别走。」' },
      { t:'不是救活了吗，别想了', d:0, reply:'「嗯。」她站起来去洗手，水声很久。' }
    ] }
  },
  {
    id:'nanzhou', name:'南舟', emoji:'🕯️', role:'灯塔守', map:'island',
    likes:['fish_sardine','p_sea_salt','crop_coconut'], loves:['p_rum','fish_sea_bass'], dislikes:['junk_weed','coal'],
    hello:['灯亮着，船就找得到家。','今天浪大，别下礁。','你听见汽笛了吗？'],
    talk:{
      daily:['灯塔的油要换了，下午你帮我搬一下。','退潮那条石路，走一半就得回头，别贪。','{name}，你在岛上住几天了？我记性不好。'],
      heart:['我在海上跑了二十年，才来这里守灯。','有一年台风，灯灭了半夜，第二天海上漂来一块船板。','从那以后我每天擦三遍灯罩。'],
      gossip:['汐那丫头水性好得吓人，我总怕她不上来。','镇上老周钓了一辈子鱼，没见过真正的海。'],
      ask:{ q:'海和河，你更喜欢哪个？', opts:[
        { t:'海，因为它不讲道理', d:2, reply:'他大笑：「说得好！海就是不跟你讲道理。」' },
        { t:'河，安稳', d:1, reply:'「安稳好啊。」他望着海面，「安稳难得。」' }
      ] }
    },
    event:{ h:4, title:'台风夜', lines:[
      '半夜台风过境，灯塔的灯闪了两下。',
      '南舟披着雨衣往外走，回头冲你喊。',
      '「灯不能灭！」'
    ], choices:[
      { t:'跟他一起上去', d:2, reply:'你们在塔顶守到天亮，他递给你一杯烈酒：「暖一暖。」' },
      { t:'在屋里等他', d:1, reply:'他回来时浑身湿透，看见你还醒着，笑了一下。' }
    ] }
  },
  {
    id:'xi', name:'汐', emoji:'🤿', role:'潜水员', map:'island',
    likes:['fish_clown','crop_seagrape','fish_pearl'], loves:['pond_pearl','fish_grouper'], dislikes:['junk_can','bait_meat'],
    hello:['底下比上面好看。','别踩珊瑚，会长回来的。','你要不要跟我下去看看？'],
    talk:{
      daily:['今天水清，能看见十几米。','礁石缝里有只小章鱼，认人了。','{name}，你憋气能多久？'],
      heart:['我第一次下水的时候，怕得直哭。','可一低头，看见那么多东西活着，就不怕了。','海不会安慰人，但它也不骗人。'],
      gossip:['南舟嘴上凶，上次我晚回来，他在礁石上坐了一夜。','你说镇上米娜的猫，会不会也想看海？'],
      ask:{ q:'要是有一天海里的东西都没了怎么办？', opts:[
        { t:'那就从今天少拿一点', d:2, reply:'她点头：「对。少拿一点，它就能长回来。」' },
        { t:'那就趁现在多拿点', d:-2, reply:'她沉默了一会儿，把护目镜戴上，转身下了水。' }
      ] }
    },
    event:{ h:4, title:'海底的石门', lines:[
      '汐带你潜到礁盘深处，一指石门。',
      '门上刻着看不懂的纹路，被珊瑚盖了一半。',
      '「我从没跟别人说过这里。」'
    ], choices:[
      { t:'不下去，就在这儿看一会儿', d:2, reply:'她眼睛弯起来：「好。有些地方，看着就够了。」' },
      { t:'走，进去看看', d:0, reply:'她拉住你的手腕：「不行。里面太窄。」' }
    ] }
  },
  {
    id:'baishu', name:'白戍', emoji:'🏹', role:'猎人', map:'snow',
    likes:['crop_iceberry','wood','prod_feather'], loves:['drink_potato','prod_bone'], dislikes:['junk_weed','cake'],
    hello:['雪里有脚印，不是我的。','别出声。','冷就多穿，别硬撑。'],
    talk:{
      daily:['北坡有鹿，今天没来。','你的靴子底太薄，雪地里要走不动。','{name}，你手别一直揣兜里，冻僵了更麻烦。'],
      heart:['我打猎不为卖钱，是为了知道这山还活着。','有一年我放过一只带崽的母鹿。','第二年冬天，它带着崽子从我的陷阱边绕过去了。'],
      gossip:['雪见总往我门口放热汤，我装作没看见。','祁砚那边林子密，冬天别一个人去。'],
      ask:{ q:'你为什么不打那只带崽的鹿？', opts:[
        { t:'因为它还有要照顾的', d:2, reply:'他嗯了一声：「你也懂这个。」' },
        { t:'打了能卖更多吧', d:-1, reply:'他把弓弦松了，没再看你。' }
      ] }
    },
    event:{ h:4, title:'雪洞里的狐狸', lines:[
      '暴雪封山，你和白戍挤在一个雪洞里。',
      '洞口外面有团火红的东西，冻得发抖。',
      '「狐狸。可能是闻着干粮来的。」'
    ], choices:[
      { t:'分它一点', d:2, reply:'他把半块饼掰开，扔过去：「你倒是心软。」语气却不冷。' },
      { t:'赶走吧，别招来狼', d:0, reply:'他照做了，但一直听着外头的动静。' }
    ] }
  },
  {
    id:'xuejian', name:'雪见', emoji:'♨️', role:'温泉老板娘', map:'snow',
    likes:['crop_snowwheat','prod_egg','flower_spring'], loves:['p_ice_wine','p_yogurt'], dislikes:['junk_boot','coal'],
    hello:['进来暖暖，别客气。','水刚换过，热得很。','你这脸色，冻了多久？'],
    talk:{
      daily:['今天雪大，温泉的水温刚好。','你泡完别马上出去，先喝碗姜汤。','{name}，把湿衣服换下来，我给你烤着。'],
      heart:['这间屋子是我男人留下的，他走的时候雪还没化。','我一个人烧了七年的水。','后来想通了，水是烧给活人的。'],
      gossip:['白戍那人不爱说话，但每年都给我送柴。','南边的雪麦今年长得好，你可以多种点。'],
      ask:{ q:'一个人守着温泉，不冷清吗？', opts:[
        { t:'有人来就不冷清', d:2, reply:'她笑着给你添了碗汤：「那就常来。」' },
        { t:'换我早走了', d:0, reply:'「走？走去哪儿。」她摇摇头，没再说。' }
      ] }
    },
    event:{ h:4, title:'雪夜的客人', lines:[
      '雪夜里来了个赶路的人，冻得说不出话。',
      '雪见把最后一间房让了出去，自己坐在灶边。',
      '「今晚得挤一挤了。」'
    ], choices:[
      { t:'我陪你守灶', d:2, reply:'她往你手里塞了个热红薯：「那就别睡着了。」' },
      { t:'我去柴房凑合一晚', d:1, reply:'「柴房漏风。」她想了想，还是给你抱了床被子。' }
    ] }
  },
  {
    id:'shazhou', name:'沙舟', emoji:'🐪', role:'商队领队', map:'desert',
    likes:['crop_date','p_sea_salt','crop_tea'], loves:['p_spice','gem_ruby'], dislikes:['junk_can','wood'],
    hello:['货是好货，价是活的。','沙里走三天，见水就是亲。','你要不要看看我的账？'],
    talk:{
      daily:['今天香料紧俏，你要是有货我全收。','商队明天往北，走之前可以给你留点东西。','{name}，你这人实在，我喜欢跟实在人做买卖。'],
      heart:['我十六岁跟着商队走，走了三十年。','有一年赔光了本钱，在绿洲躺了半个月。','泥青给我送了碗粥，没要钱。'],
      gossip:['泥青的陶罐，装香料最合适，商队都认。','镇上那个罗宾，木料给价太低，你别急着卖。'],
      ask:{ q:'做生意，最要紧的是什么？', opts:[
        { t:'说话算数', d:2, reply:'他拍了下桌子：「对！账可以亏，话不能亏。」' },
        { t:'低买高卖', d:0, reply:'「那是本事，不是根。」他抿了口茶。' }
      ] }
    },
    event:{ h:4, title:'沙暴里的商队', lines:[
      '沙暴来得突然，商队的骆驼跪成一圈。',
      '沙舟把最后一囊水递给你。',
      '「省着喝。明天就能出去。」'
    ], choices:[
      { t:'分给骆驼一半', d:2, reply:'他愣住，随即大笑：「你比我像个领队。」' },
      { t:'先顾人吧', d:1, reply:'「也对。」他点点头，把水囊塞回你手里。' }
    ] }
  },
  {
    id:'niqing', name:'泥青', emoji:'🏺', role:'陶匠', map:'desert',
    likes:['stone','crop_prickly','wood'], loves:['map_desert_coin','p_spice'], dislikes:['junk_can','p_charcoal'],
    hello:['泥要醒，人也要。','别碰那排，还没干。','窑火不能断。'],
    talk:{
      daily:['今天窑温够了，能出一批好罐。','绿洲的泥细，掺点沙才不裂。','{name}，你手上有劲，帮我揉一团泥。'],
      heart:['我做过一只罐，装水能凉三天。','后来碎了，我留着碎片。','东西碎了不要紧，知道它为什么碎就行。'],
      gossip:['沙舟那人抠门，但从不欠账。','雪见托人带话，想要一只装冰酒的坛子。'],
      ask:{ q:'碎了的罐子，还留着做什么？', opts:[
        { t:'留着记住它怎么碎的', d:2, reply:'她把碎片放进你手心：「你懂。」' },
        { t:'碎了就扔了吧', d:0, reply:'「也是。」她把碎片收进抽屉，没再说话。' }
      ] }
    },
    event:{ h:4, title:'开窑', lines:[
      '窑门打开，热浪扑面。',
      '泥青蹲下去，一只只往外捧。',
      '有一只裂了，她捧在手里很久。'
    ], choices:[
      { t:'裂的那只给我吧', d:2, reply:'她抬头看你：「你要它做什么？」「种花。」她笑了。' },
      { t:'再做一只就是了', d:0, reply:'「再做一只。」她重复了一遍，把裂罐放下。' }
    ] }
  }
];

NEW_NPCS.forEach(n => DATA.NPCS.push(n));

/* 生日：散布在四季，和原有角色错开 */
DATA.BIRTHDAYS = Object.assign(DATA.BIRTHDAYS || {}, {
  qiyan:{ season:0, day:6 },   atang:{ season:1, day:3 },
  laoji:{ season:0, day:9 },   weiniang:{ season:2, day:2 },
  bateer:{ season:1, day:7 },  wenning:{ season:3, day:4 },
  nanzhou:{ season:2, day:8 }, xi:{ season:1, day:2 },
  baishu:{ season:3, day:9 },  xuejian:{ season:3, day:6 },
  shazhou:{ season:2, day:5 }, niqing:{ season:0, day:3 }
});

/* =========================================================
   九、随机事件
   ========================================================= */
DATA.RANDOM_EVENTS = [
  { id:'ev_stray', title:'门口的小东西', w:12, cond:{}, text:'早上开门，门槛边蹲着一只脏兮兮的小狗，正看着你。',
    choices:[
      { t:'给它点吃的', coins:-20, hearts:{ mina:1 }, rep:{}, log:'你分给它半块面包，它摇着尾巴跟了你半条街。' },
      { t:'抱去爪印小屋', coins:-40, items:{ prod_egg:2 }, log:'米娜接过去，塞给你两个蛋：「算我谢你的。」' },
      { t:'关上门', log:'你关上门。它在外头坐了一会儿，走了。' }
    ] },
  { id:'ev_rainybook', title:'雨里的旧书', w:10, cond:{ weather:'rain' }, text:'屋檐下积了一小滩水，水上浮着一本泡胀的册子。',
    choices:[
      { t:'捞起来晒干', items:{ book:1 }, exp:20, log:'字迹糊了大半，扉页上还能认出一个名字。' },
      { t:'让它漂走', exp:0, log:'册子打了个转，顺着水沟流走了。' }
    ] },
  { id:'ev_market', title:'路边摊', w:12, cond:{}, text:'镇口多了个摆摊的货郎，摊上东西乱七八糟，价也乱。',
    choices:[
      { t:'花 80 淘一件', coins:-80, randomItem:true, log:'你挑了半天，货郎神秘兮兮地塞给你一样东西。' },
      { t:'花 240 买他压箱底的', coins:-240, randomItem:'rare', log:'他从箱底摸出个布包：「识货。」' },
      { t:'看看就走', log:'货郎也不恼，继续低头理他的货。' }
    ] },
  { id:'ev_wolf', title:'夜里的脚印', w:8, cond:{ map:'forest' }, text:'林场边缘有一串新鲜的脚印，比狗大，比狼小。',
    choices:[
      { t:'跟上去看看', stamina:-15, items:{ prod_bone:2 }, rep:{ forest:2 }, log:'你追到溪边，只捡到两根被啃干净的骨头。' },
      { t:'回屋把门关好', stamina:5, log:'你退回屋里，把门闩上。夜里听见外头有东西走过。' }
    ] },
  { id:'ev_ferryman', title:'对岸的灯', w:9, cond:{ map:'valley' }, text:'天黑了，对岸亮起一盏灯，一晃一晃的。',
    choices:[
      { t:'划船过去看看', coins:120, stamina:-8, log:'船上没人，只有一盏挂在竹竿上的灯和一小袋铜钱。' },
      { t:'在岸边等', hearts:{ laoji:1 }, log:'老霁把船靠过来：「等久了吧？上来。」' }
    ] },
  { id:'ev_horse', title:'跑出去的马', w:8, cond:{ map:'prairie' }, text:'牧场栅栏开了，一匹马正站在草坡上看你。',
    choices:[
      { t:'骑马追一圈', stamina:-10, items:{ prod_wool:2 }, rep:{ prairie:2 }, log:'你把它赶回来时，天已经擦黑，马背上还挂着两团羊毛。' },
      { t:'拿草引它回来', items:{ hay:2 }, log:'它慢悠悠跟在你身后，像什么都没发生过。' }
    ] },
  { id:'ev_tide', title:'退潮的石路', w:9, cond:{ map:'island' }, text:'退潮了，一条石路从岸边伸向海里，尽头看不清。',
    choices:[
      { t:'走到尽头', items:{ map_island_shell:1, fish_pearl:1 }, stamina:-12, log:'尽头是一块刻着字的礁石，你捡到一枚贝壳和一颗珠子。' },
      { t:'只在岸边捡', items:{ p_sea_salt:2 }, log:'潮水开始回了，你抱着两板盐往回走。' }
    ] },
  { id:'ev_snowstorm', title:'白毛风', w:8, cond:{ map:'snow' }, text:'雪突然大起来，三步外看不见人。',
    choices:[
      { t:'往温泉那边走', stamina:-6, buff:{ id:'warm', name:'暖透', days:2, sale:0.05 }, log:'雪见把你拉进屋：「命比什么都重要。」' },
      { t:'原地等雪停', stamina:-15, coins:80, log:'你在雪里蹲了半个时辰，雪停后捡到一副被遗落的皮手套。' }
    ] },
  { id:'ev_caravan', title:'商队的邀请', w:9, cond:{ map:'desert' }, text:'沙舟的商队要连夜赶路，问你要不要跟一段。',
    choices:[
      { t:'跟去下一个绿洲', stamina:-18, coins:260, items:{ p_spice:1 }, log:'来回三天，你带回一小包香料和一身沙。' },
      { t:'留下看家', items:{ crop_date:3 }, log:'沙舟留给你一袋椰枣：「看家也算本事。」' }
    ] },
  { id:'ev_letter', title:'没有落款的信', w:10, cond:{}, text:'门缝里塞进来一封信，字迹很陌生，只写了一句：「谢谢你还记得。」',
    choices:[
      { t:'收进抽屉', items:{ souvenir_letter:1 }, exp:10, log:'你把它和祖父的信放在一起。' },
      { t:'拿去问人', hearts:{ yan:1 }, log:'图书馆的颜山看了半天：「这笔迹……我好像见过。」' }
    ] },
  { id:'ev_harvest_fair', title:'临时集市', w:8, cond:{}, text:'镇上临时开了个集市，人人都在卖东西。',
    choices:[
      { t:'把背包里的作物摆出去', coins:180, items:{ crop_parsnip:-2 }, log:'你蹲了一下午，嗓子都喊哑了，钱袋却鼓了。' },
      { t:'只逛不卖', coins:-60, items:{ cake:1 }, log:'你买了一块刚出炉的蛋糕，站在路边吃完了。' }
    ] },
  { id:'ev_pet_follow', title:'伙伴的礼物', w:10, cond:{ partner:false }, text:'你的伙伴不知从哪儿叼回来一样东西，放在你脚边，等你夸它。',
    choices:[
      { t:'摸摸头，收下', items:{ quartz:1 }, hearts:{}, log:'它得意地转了两圈，尾巴差点扫翻水桶。' },
      { t:'跟它去看看', items:{ gem_amethyst:1 }, stamina:-6, log:'它带你钻过篱笆，在一棵老树下刨出一块紫色的石头。' }
    ] },
  { id:'ev_partner_breakfast', title:'多出来的一副碗筷', w:12, cond:{ partner:true }, text:'桌上多摆了一副碗筷，人却没在屋里。',
    choices:[
      { t:'等他/她回来一起吃', stamina:10, partnerBond:4, log:'你们把那顿饭吃了很久，谁都没提农场的事。' },
      { t:'先吃，给他/她留一半', coins:50, partnerBond:2, log:'回来看见碗底下压着一张字条：「知道了。」' }
    ] },
  { id:'ev_old_mine', title:'塌了一角的矿道', w:7, cond:{}, text:'矿洞口塌了一小片，露出一个黑黢黢的岔道。',
    choices:[
      { t:'钻进去看看', stamina:-18, items:{ geode:2, ore_silver:2 }, log:'岔道尽头只有一堆碎石，但碎石里有东西。' },
      { t:'报告给铁匠铺', coins:100, hearts:{ clint:1 }, log:'克林特带人把洞口封了，塞给你一袋铜钱。' }
    ] },
  { id:'ev_lost_child', title:'走丢的孩子', w:8, cond:{}, text:'镇口有个孩子蹲在地上哭，说找不到回家的路。',
    choices:[
      { t:'送他回去', stamina:-8, hearts:{ mina:1 }, exp:30, log:'孩子的母亲连声道谢，硬塞给你一篮鸡蛋。' },
      { t:'给他点钱让他自己走', coins:-30, log:'孩子捏着钱跑远了，你有点不放心。' }
    ] },
  { id:'ev_big_fish', title:'水面上的影子', w:8, cond:{}, text:'水面下有个很大的影子，慢慢地贴着岸边游过去。',
    choices:[
      { t:'拿竿来试试', stamina:-10, buff:{ id:'bigfish', name:'大物预感', days:1, rare:0.15 }, log:'它没咬钩，但你记住了那个位置。' },
      { t:'看着它游走', exp:10, log:'影子消失在深水里，水面重新平静下来。' }
    ] },
  { id:'ev_name', title:'有人叫你的名字', w:10, cond:{}, text:'走在路上，背后有人喊了一声「{name}」。你回头，却没人。',
    choices:[
      { t:'站一会儿', exp:15, log:'风穿过屋檐。你忽然想起刚来山谷的那天。' },
      { t:'继续走', coins:20, log:'你低头继续走，脚边不知谁掉了一枚铜板。' }
    ] },
  { id:'ev_recipe', title:'夹在门缝里的配方', w:8, cond:{}, text:'门缝里夹着一张油纸，上面写着一道没见过的菜。',
    choices:[
      { t:'照着做一次', coins:-40, items:{ cake:2 }, log:'成品卖相一般，但味道出乎意料。' },
      { t:'收进食谱盒', exp:20, log:'你把它抄进本子里，字比原稿工整。' }
    ] },
  { id:'ev_fox', title:'偷鸡的狐狸', w:8, cond:{}, text:'鸡窝那边一阵乱叫，你冲出去，看见一只狐狸正叼着蛋往外跑。',
    choices:[
      { t:'追上去', stamina:-10, items:{ prod_egg:1 }, log:'蛋抢回来了，狐狸在远处回头看了你一眼。' },
      { t:'算了，让它叼走', hearts:{ atang:1 }, log:'阿棠听说后笑：「它比你懂过日子。」' }
    ] },
  { id:'ev_star', title:'流星', w:7, cond:{ time:'night' }, text:'天上划过一道很亮的流星，快得来不及许愿。',
    choices:[
      { t:'还是许一个', buff:{ id:'starwish', name:'星愿', days:2, luck:0.1 }, log:'你闭上眼睛。风停了一瞬。' },
      { t:'继续干活', exp:25, log:'你低头继续忙，流星已经不见了。' }
    ] },
  { id:'ev_neighbor', title:'邻居来借东西', w:10, cond:{}, text:'有人敲门，说家里缺点盐，问你能不能匀一点。',
    choices:[
      { t:'给他一瓶', items:{ p_sea_salt:-1 }, hearts:{ robin:1 }, log:'第二天门口多了一小捆木料。' },
      { t:'说自己也不够', log:'他说了声「没事」，转身走了。' }
    ] },
  { id:'ev_lost_ring', title:'泥里的戒指', w:6, cond:{}, text:'翻地时锄头碰到一个硬东西，是一枚旧戒指。',
    choices:[
      { t:'拿去镇上问问', coins:200, hearts:{ robin:1 }, log:'是罗宾家丢的，他硬塞给你两百个铜板。' },
      { t:'留着', items:{ ring:1 }, log:'戒指有点变形，但擦干净还能戴。' }
    ] },
  { id:'ev_dream', title:'一个很长的梦', w:9, cond:{}, text:'你梦见自己站在一片没见过的田里，田埂上有人朝你招手。',
    choices:[
      { t:'走过去', exp:40, stamina:10, log:'醒来时天刚亮，你觉得浑身是劲。' },
      { t:'站在原地看', stamina:15, log:'你看了很久。醒来时枕头是湿的。' }
    ] },
  { id:'ev_festival_prep', title:'节前的忙乱', w:8, cond:{}, text:'镇上在准备节日，人人都在搬东西，缺人手。',
    choices:[
      { t:'去帮半天', stamina:-12, coins:160, hearts:{ lewis:1 }, log:'镇长拍着你肩膀：「今年热闹。」' },
      { t:'送点自家产的东西', items:{ crop_pumpkin:-1 }, hearts:{ kui:1 }, log:'林葵收下南瓜，说要做一盏灯。' }
    ] }
];

/* =========================================================
   十、和伴侣去地图（每张地图一段）
   ========================================================= */
DATA.MAP_DATES = {
  forest:{ title:'雾里的两串脚印', item:'map_forest_ring', third:'第三次来，守林人远远朝你们点了点头，像认下了一门亲戚。',
    lines:[
      '雾把杉木都吞了，只看得见脚边一小块地。',
      '走在前面的人时不时回头，确认你还在。',
      '「这条路我记住了。下一次，换你带我。」'
    ] },
  valley:{ title:'船上的一天', item:'map_valley_reed', third:'老霁把船停在河心，说这条路以后你们自己也能走。',
    lines:[
      '船慢慢往下漂，两岸的芦苇擦着船帮响。',
      '有一只手伸进水里，说这水比镇上卖的甜。',
      '「以后每年这时候，都来坐一次船吧。」'
    ] },
  prairie:{ title:'草浪里的午睡', item:'map_prairie_horse', third:'巴特尔教你们辨认风里的方向，说以后跑再远也丢不了。',
    lines:[
      '草长得比人高，风一过就是一片浪。',
      '你们躺在坡上，谁也不说话，听远处马铃。',
      '「你听，风在替我们说话。」'
    ] },
  island:{ title:'灯塔下的潮声', item:'map_island_shell', third:'南舟在灯塔日志上添了你们的名字，写在「常来的人」那一栏。',
    lines:[
      '夜里潮水涨上来，把白天那条石路淹了。',
      '灯塔的光一圈一圈扫过海面，也扫过你们。',
      '「回不去了。」「那就多待一晚。」'
    ] },
  snow:{ title:'雪停之前', item:'map_snow_glass', third:'雪见留你们吃了饭，说这间屋子很久没这么热闹过。',
    lines:[
      '雪把脚印填平，世界安静得像一张纸。',
      '一只手塞进你口袋，说这样就暖和了。',
      '「雪停之前，我们哪儿也别去。」'
    ] },
  desert:{ title:'绿洲边的星子', item:'map_desert_coin', third:'沙舟把一小袋香料塞给你们，说是「给新人的份子」。',
    lines:[
      '沙漠的夜冷得很快，篝火却烧得很旺。',
      '有人数着天上的星，数着数着就笑了。',
      '「沙会把它埋掉，明天我们再来画一次。」'
    ] }
};

/* =========================================================
   十一、成就 / 生涯 / 技能 / 账目分类
   ========================================================= */
DATA.ACHIEVEMENTS.push(
  { id:'a7_ranch', name:'牧场主', emoji:'🐄', desc:'牧场里养 3 头牲口',
    check:s => (s.world.ranch.animals || []).length >= 3, reward:{ coins:1600, exp:280 } },
  { id:'a7_forest', name:'林场主', emoji:'🌲', desc:'林场种满 4 棵树',
    check:s => (s.world.forestry.plots || []).filter(Boolean).length >= 4, reward:{ coins:1600, exp:280 } },
  { id:'a7_aviary', name:'鸟语者', emoji:'🕊️', desc:'禽舍里养 3 只鸟',
    check:s => (s.world.aviary.birds || []).length >= 3, reward:{ coins:1800, exp:300 } },
  { id:'a7_pond', name:'半亩方塘', emoji:'🐟', desc:'两口鱼塘都投了鱼',
    check:s => (s.world.ponds || []).filter(p => p.fish).length >= 2, reward:{ coins:1800, exp:300 } },
  { id:'a7_maps', name:'六地旅人', emoji:'🗺️', desc:'走遍六张新地图',
    check:s => DATA.MAPS.every(m => (s.world.mapVisits[m.id] || 0) > 0), reward:{ coins:4200, exp:600 } },
  { id:'a7_bigfish', name:'巨物', emoji:'🐳', desc:'记录一条「巨」级以上的鱼',
    check:s => Object.keys(s.world.fish || {}).some(k => {
      const f = DATA.fishById(k); const r = s.world.fish[k];
      return f && r && r.maxSize >= f.size[1] * 0.8;
    }), reward:{ coins:2600, exp:380 } },
  { id:'a7_ledger', name:'账房先生', emoji:'📒', desc:'记满 10 天账',
    check:s => Object.keys(s.world.ledger.days || {}).length >= 10, reward:{ coins:2200, exp:320 } },
  { id:'a7_talk', name:'交心', emoji:'💬', desc:'和邻居深聊 20 次',
    check:s => (s.world.talkCount || 0) >= 20, reward:{ coins:2400, exp:360 } }
);
DATA.GROWTH.push(
  { id:'g18', name:'农牧兼营', emoji:'🐄', req:{ ranch:3, forest:3 }, reward:{ coins:3200, exp:480 }, text:'牧场 3 头 · 林场 3 棵' },
  { id:'g19', name:'六地风声', emoji:'🗺️', req:{ maps:6 }, reward:{ coins:5000, exp:700, petCoins:200 }, text:'走遍六张新地图' },
  { id:'g20', name:'水陆通吃', emoji:'🐟', req:{ fish:20, pond:2 }, reward:{ coins:4200, exp:600 }, text:'钓 20 条 · 两口鱼塘' },
  { id:'g21', name:'山谷大户', emoji:'🏘️', req:{ ranch:6, forest:6, aviary:4 }, reward:{ coins:9000, exp:1400, petCoins:300 }, text:'牧场 6 · 林场 6 · 禽舍 4' }
);
DATA.SKILLS.push(
  { id:'ranching',    name:'牧养', emoji:'🐄', per:6, max:10, desc:'每级牧场产出数量 +3%、生病概率 -4%' },
  { id:'forestry',    name:'林业', emoji:'🌲', per:7, max:10, desc:'每级伐木额外产出概率 +5%' },
  { id:'aquaculture', name:'水产', emoji:'🐟', per:8, max:10, desc:'每级鱼塘繁育更快、鱼更大' }
);

DATA.WORKSHOP_SHOPS = DATA.WORKSHOP_SHOPS || {};
DATA.LEDGER_INC = {
  sale:'出售', harvest:'收成', fish:'渔获', ore:'矿石', reward:'奖励', quest:'委托',
  gift:'人情', casino:'赌场', diner:'饭馆', ranch:'牧场', forest:'林场',
  pond:'鱼塘', bird:'禽舍', travel:'旅行', other:'其他'
};
DATA.LEDGER_EXP = {
  shop:'采购', build:'家园', material:'建材', seed:'种子', ranch:'牧场', forest:'林场',
  tackle:'渔具', date:'约会', diner:'饮食', casino:'娱乐', craft:'加工', travel:'旅行',
  pond:'鱼塘', other:'其他'
};

/* 重建索引：物品 / 图鉴 */
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;

/* 供 UI 使用的汇总 */
DATA.MAP_TOTAL = DATA.MAPS.length;
DATA.NEW_NPC_IDS = NEW_NPCS.map(n => n.id);
