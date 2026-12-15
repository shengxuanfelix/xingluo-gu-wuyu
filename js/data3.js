/* =========================================================
   data3.js —— 第五轮内容配置（一）
   二十四节气 / 自然天气 / 现实节日 / 新增作物 / 节令藏品
   ---------------------------------------------------------
   加载顺序：data.js → data2.js → story.js → data3.js → data4.js → core.js
   规则：本文件只往 DATA / ITEM_LIST 追加，末尾重建索引。
   ========================================================= */
'use strict';

/* =========================================================
   一、二十四节气（按公历真实日期判定，一年一轮）
   from = [月, 日]，取「大于等于该日期」的最后一个节气
   effect: grow 作物生长 / sale 售价 / fish 稀有鱼 / mine 古物
           luck 精灵 / craft 加工速度 / stamina 体力
   ========================================================= */
DATA.SOLAR_TERMS = [
  { id:'xiaohan',  name:'小寒', emoji:'❄️', from:[1,5],   season:3, phen:'雁北乡，鹊始巢', tip:'地里没什么活，把棚子加固一下，夜里上冻。',
    effect:{ stamina:0.2 }, crop:'radish',  item:'solar_xiaohan' },
  { id:'dahan',    name:'大寒', emoji:'🧊', from:[1,20],  season:3, phen:'鸡始乳，水泽腹坚', tip:'河面冻实了。窖里的菜别忘翻一遍。',
    effect:{ craft:0.15 },  crop:'spinach', item:'solar_dahan' },
  { id:'lichun',   name:'立春', emoji:'🌱', from:[2,4],   season:0, phen:'东风解冻，蛰虫始振', tip:'该翻地了。萝卜籽可以先撒一垄试试。',
    effect:{ grow:1 },      crop:'parsnip', item:'solar_lichun' },
  { id:'yushui',   name:'雨水', emoji:'🌧️', from:[2,19],  season:0, phen:'獭祭鱼，鸿雁来', tip:'雨多，不用早起浇水，去河湾看看。',
    effect:{ fish:0.15 },   crop:'pea',     item:'solar_yushui' },
  { id:'jingzhe',  name:'惊蛰', emoji:'🐛', from:[3,5],   season:0, phen:'桃始华，仓庚鸣', tip:'虫要出来了，菜畦边上撒点草木灰。',
    effect:{ grow:1 },      crop:'strawberry', item:'solar_jingzhe' },
  { id:'chunfen',  name:'春分', emoji:'🌸', from:[3,20],  season:0, phen:'玄鸟至，雷乃发声', tip:'昼夜一般长。育苗正合适，别下太密。',
    effect:{ sale:0.15 },   crop:'rapeseed', item:'solar_chunfen' },
  { id:'qingming', name:'清明', emoji:'🌿', from:[4,4],   season:0, phen:'桐始华，虹始见', tip:'采茶就这几天，晚一天叶子就老了。',
    effect:{ luck:0.2 },    crop:'tea',     item:'solar_qingming' },
  { id:'guyu',     name:'谷雨', emoji:'💧', from:[4,20],  season:0, phen:'萍始生，鸣鸠拂羽', tip:'雨生百谷，趁着湿气把豆子点下去。',
    effect:{ grow:1 },      crop:'soybean', item:'solar_guyu' },
  { id:'lixia',    name:'立夏', emoji:'☀️', from:[5,5],   season:1, phen:'蝼蝈鸣，蚯蚓出', tip:'日头开始毒了，中午别下地。',
    effect:{ stamina:0.15 },crop:'pepper',  item:'solar_lixia' },
  { id:'xiaoman',  name:'小满', emoji:'🌾', from:[5,21],  season:1, phen:'苦菜秀，麦秋至', tip:'麦粒灌浆，磨坊该备起来了。',
    effect:{ craft:0.2 },   crop:'wheat',   item:'solar_xiaoman' },
  { id:'mangzhong',name:'芒种', emoji:'🌻', from:[6,6],   season:1, phen:'螳螂生，鵙始鸣', tip:'忙，收麦和插秧挤在一块儿，先顾地里的。',
    effect:{ grow:1 },      crop:'corn',    item:'solar_mangzhong' },
  { id:'xiazhi',   name:'夏至', emoji:'🌞', from:[6,21],  season:1, phen:'鹿角解，蜩始鸣', tip:'白昼最长。西瓜得压蔓，不然满地爬。',
    effect:{ sale:0.2 },    crop:'watermelon', item:'solar_xiazhi' },
  { id:'xiaoshu',  name:'小暑', emoji:'🍉', from:[7,7],   season:1, phen:'温风至，蟋蟀居宇', tip:'雷阵雨说来就来，晒的东西盯着点。',
    effect:{ fish:0.15 },   crop:'sugarcane', item:'solar_xiaoshu' },
  { id:'dashu',    name:'大暑', emoji:'🔥', from:[7,23],  season:1, phen:'腐草为萤，土润溽暑', tip:'萤火虫多。夜里凉快，酒窖可以开工。',
    effect:{ craft:0.25 },  crop:'cotton',  item:'solar_dashu' },
  { id:'liqiu',    name:'立秋', emoji:'🍂', from:[8,7],   season:2, phen:'凉风至，白露降', tip:'早晚凉了，秋菜可以育苗。',
    effect:{ grow:1 },      crop:'eggplant', item:'solar_liqiu' },
  { id:'chushu',   name:'处暑', emoji:'🌾', from:[8,23],  season:2, phen:'鹰乃祭鸟，天地始肃', tip:'暑气到头。把晒的干货收进屋。',
    effect:{ sale:0.15 },   crop:'rice',    item:'solar_chushu' },
  { id:'bailu',    name:'白露', emoji:'💧', from:[9,7],   season:2, phen:'鸿雁来，玄鸟归', tip:'早上有露，采茶第二轮比春茶还香。',
    effect:{ luck:0.2 },    crop:'tea',     item:'solar_bailu' },
  { id:'qiufen',   name:'秋分', emoji:'🌕', from:[9,23],  season:2, phen:'雷始收声，蛰虫坯户', tip:'收成集中，先把能存的存起来。',
    effect:{ sale:0.2 },    crop:'pumpkin', item:'solar_qiufen' },
  { id:'hanlu',    name:'寒露', emoji:'🍁', from:[10,8],  season:2, phen:'鸿雁来宾，菊有黄华', tip:'露水重，腌菜坛子可以起封了。',
    effect:{ craft:0.2 },   crop:'beet',    item:'solar_hanlu' },
  { id:'shuangjiang',name:'霜降',emoji:'🧊',from:[10,23], season:2, phen:'豺乃祭兽，草木黄落', tip:'头场霜要来，怕冻的今晚盖一层。',
    effect:{ mine:0.15 },   crop:'radish',  item:'solar_shuangjiang' },
  { id:'lidong',   name:'立冬', emoji:'🏔️',from:[11,7],   season:3, phen:'水始冰，地始冻', tip:'该窖藏了。萝卜不拔会冻糠。',
    effect:{ craft:0.15 },  crop:'radish',  item:'solar_lidong' },
  { id:'xiaoxue',  name:'小雪', emoji:'🌨️',from:[11,22],  season:3, phen:'虹藏不见，天气上升', tip:'雪不大，正好给冬菜保温。',
    effect:{ grow:1 },      crop:'spinach', item:'solar_xiaoxue' },
  { id:'daxue',    name:'大雪', emoji:'⛄', from:[12,7],  season:3, phen:'鹖鴠不鸣，虎始交', tip:'封山了，多往矿洞跑两趟。',
    effect:{ mine:0.25 },   crop:'mushroom', item:'solar_daxue' },
  { id:'dongzhi',  name:'冬至', emoji:'🥟',from:[12,21],  season:3, phen:'蚯蚓结，麋角解', tip:'数九头一天。饺子得煮够，别省。',
    effect:{ stamina:0.3 }, crop:'wheat',   item:'solar_dongzhi' }
];
DATA.solarTermIndex = d => DATA.SOLAR_TERMS.findIndex(t => t.id === d);

/* 节令物候藏品：24 件，凑齐一整套 */
const SOLAR_ITEMS = DATA.SOLAR_TERMS.map(t => ({
  id:t.item, name:t.name + '·物候签', emoji:t.emoji, kind:'solar', sell:60, rarity:2,
  collect:'solar', desc:t.phen + '。' + t.tip
}));

/* =========================================================
   二、自然天气（按真实季节加权抽取，替换原来的三分法）
   weight 顺序对应 0春 1夏 2秋 3冬
   ========================================================= */
DATA.WEATHERS = [
  { id:'sun',      name:'晴',     emoji:'🌞', w:[30,38,32,26], wet:false, desc:'日头足，作物长得快',       grow:1,  sale:0.05, fish:0,    mine:0,    luck:0 },
  { id:'cloud',    name:'多云',   emoji:'⛅', w:[18,14,20,16], wet:false, desc:'不晒不淋，干活的舒服天',   grow:0,  sale:0,    fish:0.05, mine:0,    luck:0 },
  { id:'overcast', name:'阴',     emoji:'☁️', w:[10, 6,12,12], wet:false, desc:'云压得低，钓鱼的人少',     grow:0,  sale:0,    fish:0.1,  mine:0.05, luck:0 },
  { id:'rain',     name:'小雨',   emoji:'🌧️', w:[24,12,14, 4], wet:true,  desc:'省了浇水的力气',           grow:0,  sale:0,    fish:0.15, mine:0,    luck:0.05 },
  { id:'storm',    name:'雷阵雨', emoji:'⛈️', w:[ 6,16, 4, 0], wet:true,  desc:'雨急，河里的鱼往上翻',     grow:0,  sale:0,    fish:0.3,  mine:0.1,  luck:0.1 },
  { id:'fog',      name:'晨雾',   emoji:'🌫️', w:[ 8, 3,14, 4], wet:false, desc:'看不清路，倒容易捡着旧东西',grow:0, sale:0,    fish:0.12, mine:0.2,  luck:0.15 },
  { id:'wind',     name:'大风',   emoji:'🌬️', w:[ 4, 5, 8, 8], wet:false, desc:'风车转得欢，作坊出料快',   grow:0,  sale:0,    fish:-0.05,mine:0,    luck:0 },
  { id:'rainbow',  name:'彩虹',   emoji:'🌈', w:[ 0, 6, 0, 0], wet:false, desc:'雨后才有，山谷里运气最好的一天',grow:0,sale:0.15,fish:0.1, mine:0.05, luck:0.35 },
  { id:'snow',     name:'落雪',   emoji:'❄️', w:[ 0, 0, 2,24], wet:true,  desc:'雪盖着地，等于浇了一遍',   grow:0,  sale:0,    fish:0.05, mine:0.1,  luck:0.05 },
  { id:'frost',    name:'霜冻',   emoji:'🧊', w:[ 0, 0, 4, 8], wet:false, desc:'夜里结冰，没盖的苗要停一天',grow:-1,sale:0,    fish:0,    mine:0,    luck:0 },
  { id:'hail',     name:'冰雹',   emoji:'🌨️',w:[ 0, 0, 0, 2], wet:true,  desc:'砸坏了几垄，好在土还湿着', grow:-1,sale:0,    fish:0,    mine:0,    luck:0 }
];
DATA.weatherById = id => DATA.WEATHERS.find(w => w.id === id) || DATA.WEATHERS[0];
DATA.WEATHER_ALIASES = { sun:'sun', rain:'rain', cloud:'cloud' }; // 旧存档兼容

/* =========================================================
   三、现实节日（公历固定 + 农历按年份换算表）
   每个节日：加成 / 限定货架 / 限定菜 / 限定藏品 / 小镇闲话
   ========================================================= */
DATA.REAL_FESTIVALS = [
  { id:'newyear', name:'元旦', emoji:'🎍', date:'01-01', effect:'sale', val:0.3,
    desc:'新的一年，货架上摆了平时不进的东西', item:'fest_newyear',
    line:'孙叔把公告板擦了一遍，说今年也照旧，谁有难处就往上贴。' },
  { id:'spring',  name:'春节', emoji:'🧨', lunar:'chunjie', effect:'coins', val:1,
    desc:'镇上放了鞭炮，饭馆从早忙到晚', item:'fest_spring',
    line:'崔师傅把炉子封了三天，说这活儿一年就歇这一回。' },
  { id:'yuanxiao',name:'元宵', emoji:'🏮', lunar:'yuanxiao', effect:'luck', val:0.3,
    desc:'河湾漂着灯，夜里精灵比平时多', item:'fest_yuanxiao',
    line:'葛掌柜煮了一大锅汤圆，谁进店都给盛一碗。' },
  { id:'qingming',name:'清明', emoji:'🌿', date:'04-04', span:3, effect:'grow', val:1,
    desc:'雨细，茶正好，地里的苗蹭蹭长', item:'fest_qingming',
    line:'孟先生把图书室门口那棵树的落叶扫干净了，没说什么。' },
  { id:'labor',   name:'劳动节', emoji:'🛠️', date:'05-01', effect:'stamina', val:0.5,
    desc:'体力消耗减半，适合下矿或者清地', item:'fest_labor',
    line:'纪师傅一早就在敲棚子，说假期正好把活干完。' },
  { id:'duanwu',  name:'端午', emoji:'🛶', lunar:'duanwu', effect:'fish', val:0.35,
    desc:'河里热闹，鱼王也爱凑这个日子', item:'fest_duanwu',
    line:'老周往水里撒了把粽叶，说这是老规矩，鱼也过节。' },
  { id:'qixi',    name:'七夕', emoji:'💌', lunar:'qixi', effect:'love', val:2,
    desc:'送礼和约会的好感翻倍', item:'fest_qixi',
    line:'阿香姐把店里的小猫都系了红绳，说是图个喜气。' },
  { id:'zhongqiu',name:'中秋', emoji:'🥮', lunar:'zhongqiu', effect:'sale', val:0.5,
    desc:'月饼和佳酿都卖得上价', item:'fest_zhongqiu',
    line:'方小凤烤了一整炉，最后留了两个没摆出来。' },
  { id:'national',name:'国庆', emoji:'🇨🇳', date:'10-01', span:3, effect:'sale', val:0.3,
    desc:'镇口挂了旗，游客多，什么都好卖', item:'fest_national',
    line:'孙叔把广播修好了，放了一上午的老歌。' },
  { id:'chongyang',name:'重阳',emoji:'🍂', lunar:'chongyang', effect:'mine', val:0.3,
    desc:'登高的人多，山上顺带能捡到老东西', item:'fest_chongyang',
    line:'胡三娘把摊子挪到了坡上，说今天风好。' },
  { id:'halloween',name:'万圣',emoji:'🎃', date:'10-31', effect:'luck', val:0.3,
    desc:'小孩挨家要糖，南瓜卖得特别快', item:'fest_halloween',
    line:'孟先生在图书室门口摆了盘糖，自己躲进去了。' },
  { id:'dongzhi', name:'冬至', emoji:'🥟', date:'12-21', span:3, effect:'stamina', val:0.4,
    desc:'数九第一天，热饭管够，体力回得快', item:'fest_dongzhi',
    line:'葛掌柜的灶从早上就没熄过，屋里全是热气。' },
  { id:'christmas',name:'圣诞',emoji:'🎄', date:'12-25', effect:'gift', val:1,
    desc:'镇上互送小礼，居民今天格外好说话', item:'fest_christmas',
    line:'阿香姐给每只猫都戴了铃铛，屋里叮当响了一天。' },
  { id:'chuxi',   name:'除夕', emoji:'🏮', lunar:'chuxi', effect:'coins', val:1,
    desc:'年夜饭、压岁钱，一年到头最热闹的一晚', item:'fest_chuxi',
    line:'崔师傅把最后一炉铁水浇完，拍拍手说：过年了。' }
];

/* 农历节日公历日期表（2026—2032），超出范围按最近一年近似 */
DATA.LUNAR_DATES = {
  2026:{ chunjie:'02-17', yuanxiao:'03-03', duanwu:'06-19', qixi:'08-19', zhongqiu:'09-25', chongyang:'10-18', chuxi:'02-16' },
  2027:{ chunjie:'02-06', yuanxiao:'02-20', duanwu:'06-09', qixi:'08-08', zhongqiu:'09-15', chongyang:'10-08', chuxi:'02-05' },
  2028:{ chunjie:'01-26', yuanxiao:'02-09', duanwu:'05-28', qixi:'07-28', zhongqiu:'10-03', chongyang:'10-26', chuxi:'01-25' },
  2029:{ chunjie:'02-13', yuanxiao:'02-27', duanwu:'06-16', qixi:'08-16', zhongqiu:'09-22', chongyang:'10-16', chuxi:'02-12' },
  2030:{ chunjie:'02-03', yuanxiao:'02-17', duanwu:'06-05', qixi:'08-06', zhongqiu:'09-12', chongyang:'10-06', chuxi:'02-02' },
  2031:{ chunjie:'01-23', yuanxiao:'02-06', duanwu:'05-26', qixi:'07-26', zhongqiu:'10-01', chongyang:'10-25', chuxi:'01-22' },
  2032:{ chunjie:'02-11', yuanxiao:'02-25', duanwu:'06-13', qixi:'08-13', zhongqiu:'09-19', chongyang:'10-13', chuxi:'02-10' }
};

const FEST_ITEMS = DATA.REAL_FESTIVALS.map(f => ({
  id:f.item, name:f.name + '·纪念', emoji:f.emoji, kind:'festival', sell:120, rarity:3,
  collect:'festival', desc:f.desc + '。' + f.line
}));

/* =========================================================
   四、新增作物（15 种，分季节，多数可作加工原料）
   seasons 表示当令季节（0春 1夏 2秋 3冬），空数组 = 四季皆可
   ========================================================= */
DATA.NEW_CROPS = [
  { key:'pea',       name:'豌豆',   emoji:'🫛', seed:35,   days:2, sell:78,   exp:10,  lv:1, seasons:[0],   desc:'立春前后点下去，出得齐。' },
  { key:'strawberry',name:'草莓',   emoji:'🍓', seed:110,  days:3, sell:190,  exp:20,  lv:2, seasons:[0],   desc:'做酱最好，别放隔夜。' },
  { key:'rapeseed',  name:'油菜',   emoji:'🌼', seed:60,   days:3, sell:120,  exp:14,  lv:2, seasons:[0],   desc:'花能看，籽能榨油。' },
  { key:'tea',       name:'茶芽',   emoji:'🍃', seed:240,  days:4, sell:340,  exp:32,  lv:5, seasons:[0,2], desc:'清明和白露两轮，晚一天叶子就老。' },
  { key:'pepper',    name:'辣椒',   emoji:'🌶️', seed:95,   days:3, sell:205,  exp:22,  lv:3, seasons:[1],   desc:'晒干了磨面，能存一冬。' },
  { key:'watermelon',name:'西瓜',   emoji:'🍉', seed:320,  days:5, sell:620,  exp:50,  lv:6, seasons:[1],   desc:'压蔓，不然满地爬。' },
  { key:'sugarcane', name:'甘蔗',   emoji:'🎋', seed:180,  days:4, sell:300,  exp:30,  lv:4, seasons:[1],   desc:'糖坊的原料，砍了就送过去。' },
  { key:'cotton',    name:'棉花',   emoji:'☁️', seed:150,  days:4, sell:270,  exp:28,  lv:5, seasons:[1],   desc:'轧了能纺线，晒的时候别沾雨。' },
  { key:'soybean',   name:'大豆',   emoji:'🫘', seed:80,   days:3, sell:150,  exp:18,  lv:3, seasons:[2],   desc:'榨油、点豆腐、做酱，都用得上。' },
  { key:'eggplant',  name:'茄子',   emoji:'🍆', seed:200,  days:4, sell:330,  exp:32,  lv:5, seasons:[2],   desc:'腌着吃比炒着吃耐久。' },
  { key:'rice',      name:'水稻',   emoji:'🌾', seed:210,  days:5, sell:400,  exp:40,  lv:6, seasons:[2],   desc:'碾成米，饭馆天天要。' },
  { key:'beet',      name:'甜菜',   emoji:'🟥', seed:130,  days:3, sell:230,  exp:24,  lv:4, seasons:[2],   desc:'熬糖比甘蔗慢，但出得多。' },
  { key:'radish',    name:'白萝卜', emoji:'🥬', seed:90,   days:3, sell:175,  exp:20,  lv:3, seasons:[3],   desc:'霜降前后最甜，窖里能放到开春。' },
  { key:'spinach',   name:'菠菜',   emoji:'🥗', seed:55,   days:2, sell:105,  exp:14,  lv:2, seasons:[3],   desc:'冻一冻反倒更甜。' },
  { key:'mushroom',  name:'菌菇',   emoji:'🍄', seed:170,  days:3, sell:290,  exp:28,  lv:6, seasons:[],    desc:'背阴的棚子，四季都能出。' },
  /* 小麦：面粉链的起点（磨坊 2 麦 → 1 面粉），春、秋两季 */
  { key:'wheat',     name:'小麦',   emoji:'🌾', seed:45,   days:3, sell:60,   exp:12,  lv:2, seasons:[0,2], desc:'割下来要晒两天，磨成粉才耐久。' }
];

const NEW_CROP_ITEMS = DATA.NEW_CROPS.map(c => ({
  id:'crop_' + c.key, name:c.name, emoji:c.emoji, kind:'crop',
  sell:c.sell, rarity: c.lv >= 6 ? 3 : (c.lv >= 4 ? 2 : 1),
  collect:'crop', desc:c.desc
}));

/* 新图鉴分类 */
DATA.COLLECT_CATS.push(
  { id:'solar',    name:'节令物候', emoji:'🗓️', reward:{ coins:1600, exp:300, petCoins:120 } },
  { id:'festival', name:'岁时纪念', emoji:'🎊', reward:{ coins:1200, exp:240 } },
  { id:'craft',    name:'加工图鉴', emoji:'⚗️', reward:{ coins:1400, exp:260 } },
  { id:'cuisine',  name:'食谱图鉴', emoji:'🍜', reward:{ coins:1800, exp:320 } },
  { id:'casino',   name:'赌场纪念', emoji:'🎲', reward:{ coins:2200, exp:400 } }
);

/* 追加物品，重建索引 */
SOLAR_ITEMS.concat(FEST_ITEMS, NEW_CROP_ITEMS).forEach(it => ITEM_LIST.push(it));
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;

/* 追加生涯阶梯与技能 */
DATA.GROWTH.push(
  { id:'g13', name:'看天吃饭', emoji:'🌦️', req:{ solar:6 },  reward:{ coins:1600, exp:280 }, text:'经历 6 个节气' },
  { id:'g14', name:'作坊老板', emoji:'⚗️', req:{ craft:12 },  reward:{ coins:2200, exp:380 }, text:'完成 12 次二次加工' },
  { id:'g15', name:'下厨的人', emoji:'🍜', req:{ cook:10 },   reward:{ coins:2400, exp:420 }, text:'做 10 道菜' },
  { id:'g16', name:'坐上牌桌', emoji:'🎲', req:{ gamble:20 }, reward:{ coins:2800, exp:480 }, text:'玩 20 局赌场游戏' },
  { id:'g17', name:'山谷百事通', emoji:'🏅', req:{ found:60, harvest:120, fish:40, craft:30 },
    reward:{ coins:9000, exp:1500, petCoins:500 }, text:'图鉴 60 · 收获 120 · 钓 40 · 加工 30' }
);
DATA.SKILLS.push(
  { id:'processing', name:'加工', emoji:'⚗️', per:7, max:10, desc:'每级加工额外产出概率 +4%、耗时 -2%' },
  { id:'gambling',   name:'牌运', emoji:'🎲', per:9, max:10, desc:'每级赌场返利 +1.5%、保底触发更快' }
);
// 厨艺沿用 data2.js 已有的 cooking 技能，补充它的作用说明
const _cookSkill = DATA.SKILLS.find(s => s.id === 'cooking');
if (_cookSkill) _cookSkill.desc = '每级菜品售价 +3%、额外出菜概率 +5%';
