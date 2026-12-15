/* =========================================================
   data5.js —— 第六轮内容配置
   矿石体系 / 深层矿脉 / 宠物陪伴 / 新角色 / 家园基建
   ---------------------------------------------------------
   加载顺序：data.js → data2.js → story.js → data3.js → data4.js
             → data5.js → core.js
   本文件只往 DATA / ITEM_LIST 追加，末尾重建索引。
   ========================================================= */
'use strict';

/* =========================================================
   一、矿石与锭
   ---------------------------------------------------------
   矿石是最稳的一条现金流：直接卖、熔成锭再卖、打成工具、
   或者拿去盖家园，四条路各有各的价。
   ========================================================= */
const ITEMS6 = [
  // ---- 新矿石 ----
  { id:'ore_tin',      name:'锡矿石',   emoji:'⚪', kind:'ore', sell:26,   rarity:1, collect:'mineral', desc:'浅层偏下的软矿，单卖不值钱，合铜炼成青铜就翻了倍。' },
  { id:'ore_silver',   name:'银矿石',   emoji:'🔘', kind:'ore', sell:95,   rarity:2, collect:'mineral', desc:'矿脉里泛冷光的一层，熔出的银锭既能卖也能打首饰。' },
  { id:'ore_platinum', name:'铂矿石',   emoji:'💠', kind:'ore', sell:240,  rarity:3, collect:'mineral', desc:'比金子更沉，掂在手里像一小块冷掉的月亮。' },
  { id:'ore_mythril',  name:'秘银矿石', emoji:'🟦', kind:'ore', sell:520,  rarity:3, collect:'mineral', desc:'敲开时会有很细的响声，崔师傅说那是矿在松口气。' },
  { id:'ore_starfall', name:'陨星铁',   emoji:'☄️', kind:'ore', sell:1200, rarity:4, collect:'mineral', desc:'从天上掉下来的铁，落地时把整片岩层都烧黑了。' },

  // ---- 新宝石 / 伴生矿 ----
  { id:'gem_moonstone', name:'月光石', emoji:'🌙', kind:'gem', sell:480, rarity:3, collect:'mineral', desc:'夜里放在窗台上，第二天早上会有一圈淡淡的水汽。' },
  { id:'gem_obsidian',  name:'黑曜石', emoji:'🖤', kind:'gem', sell:260, rarity:2, collect:'mineral', desc:'断口像玻璃，老矿工拿来当镜子，照不清人脸。' },
  { id:'gem_ember',     name:'焰晶',   emoji:'🔥', kind:'gem', sell:640, rarity:3, collect:'mineral', desc:'熔岩裂谷里结的晶，摸上去一直是温的。' },
  { id:'crystal_sand',  name:'晶砂',   emoji:'✨', kind:'material', sell:36, rarity:1, collect:'mineral', desc:'水晶洞窟地上的细砂，熔陨星铁时少不得它。' },
  { id:'flux',          name:'助熔剂', emoji:'🧂', kind:'material', sell:22, rarity:1, collect:'mineral', desc:'一撮下去，炉温就稳了，煤也能省一块。' },

  // ---- 锭 ----
  { id:'bar_bronze',   name:'青铜锭', emoji:'🟫', kind:'bar', sell:115,  rarity:1, desc:'铜加锡，比纯铜硬，做农具和建材都合适。' },
  { id:'bar_silver',   name:'银锭',   emoji:'⬜', kind:'bar', sell:290,  rarity:2, desc:'亮得能照见人。铁匠说银器不吉利，可订单一直没断。' },
  { id:'bar_platinum', name:'铂锭',   emoji:'🔷', kind:'bar', sell:720,  rarity:3, desc:'熔的时候几乎不冒烟，炉火会变成很浅的蓝。' },
  { id:'bar_mythril',  name:'秘银锭', emoji:'🟪', kind:'bar', sell:1560, rarity:3, desc:'轻得不像金属，敲一下会响很久。' },
  { id:'bar_starfall', name:'陨星锭', emoji:'🌠', kind:'bar', sell:3500, rarity:4, desc:'表面有细密的纹路，像一小段凝固的夜空。' },

  // ---- 宠物装备 ----
  { id:'pet_bell',  name:'铜铃铛',   emoji:'🔔', kind:'petgear', sell:10, rarity:1, desc:'挂在脖子上，走到哪儿都听得见。' },
  { id:'pet_scarf', name:'毛线围巾', emoji:'🧣', kind:'petgear', sell:14, rarity:1, desc:'雪团掉下来的毛织的，暖和。' },
  { id:'pet_hat',   name:'小尖帽',   emoji:'🎩', kind:'petgear', sell:18, rarity:2, desc:'戴上去就不肯摘，睡觉也戴着。' },
  { id:'pet_charm', name:'星纹护符', emoji:'🪬', kind:'petgear', sell:40, rarity:3, desc:'用一小片月光石磨的，据说能替它挡一次坏运气。' },

  // ---- 家园装饰 ----
  { id:'deco_lantern', name:'石灯笼',   emoji:'🏮', kind:'deco', sell:20, rarity:1, desc:'夜里亮一小团，够照见门口的台阶。' },
  { id:'deco_bench',   name:'木长椅',   emoji:'🪑', kind:'deco', sell:20, rarity:1, desc:'坐上去会吱一声，但很稳。' },
  { id:'deco_fountain',name:'小喷泉',   emoji:'⛲', kind:'deco', sell:30, rarity:2, desc:'水声不大，刚好盖住远处的虫鸣。' },
  { id:'deco_windmill',name:'风车模型', emoji:'🎡', kind:'deco', sell:40, rarity:2, desc:'风一来就转，转得比田里的作物还勤快。' },
  { id:'deco_arch',    name:'花藤拱门', emoji:'🌺', kind:'deco', sell:50, rarity:3, desc:'春天会自己爬满花，没人知道是谁种的。' }
];
ITEMS6.forEach(it => ITEM_LIST.push(it));

/* =========================================================
   二、深层矿脉
   ========================================================= */
DATA.MINE_LAYERS.push(
  {
    id:'crystal', name:'水晶洞窟', emoji:'🟪', cost:22, unlock:'layer:deep',
    desc:'银矿、铂矿与月光石，地上铺满晶砂',
    loot:[
      { id:'ore_silver', w:24, n:[1,3] }, { id:'ore_platinum', w:12, n:[1,2] },
      { id:'ore_tin', w:16, n:[2,4] }, { id:'gem_moonstone', w:8, n:[1,1] },
      { id:'gem_obsidian', w:12, n:[1,2] }, { id:'crystal_sand', w:18, n:[1,3] },
      { id:'quartz', w:10, n:[1,2] }, { id:'gem_emerald', w:5, n:[1,1] }
    ]
  },
  {
    id:'magma', name:'熔岩裂谷', emoji:'🟥', cost:30, unlock:'bundle:harvest',
    desc:'铂与秘银在岩缝里发蓝，焰晶烫手',
    loot:[
      { id:'ore_platinum', w:18, n:[1,3] }, { id:'ore_mythril', w:14, n:[1,2] },
      { id:'gem_ember', w:10, n:[1,1] }, { id:'gem_obsidian', w:10, n:[1,2] },
      { id:'flux', w:16, n:[1,3] }, { id:'crystal_sand', w:12, n:[1,2] },
      { id:'gem_ruby', w:8, n:[1,1] }, { id:'relic_jewel', w:4, n:[1,1] }
    ]
  },
  {
    id:'starfall', name:'陨星坑', emoji:'🌌', cost:40, unlock:'bundle:starlight',
    desc:'陨星铁与钻石，坑底还有没熄的星火',
    loot:[
      { id:'ore_starfall', w:14, n:[1,2] }, { id:'ore_mythril', w:18, n:[1,3] },
      { id:'ore_platinum', w:12, n:[1,2] }, { id:'gem_moonstone', w:10, n:[1,1] },
      { id:'gem_diamond', w:8, n:[1,1] }, { id:'gem_ember', w:6, n:[1,1] },
      { id:'crystal_sand', w:10, n:[2,4] }, { id:'relic_star', w:3, n:[1,1] }
    ]
  }
);

/* 锡矿在浅层和中层就能挖到，青铜链才不会断 */
(function addTin(){
  const shallow = DATA.MINE_LAYERS.find(l => l.id === 'shallow');
  const mid = DATA.MINE_LAYERS.find(l => l.id === 'mid');
  if (shallow) shallow.loot.push({ id:'ore_tin', w:16, n:[1,2] });
  if (mid) mid.loot.push({ id:'ore_tin', w:12, n:[1,3] });
})();

/* =========================================================
   三、熔炼与锻造
   ========================================================= */
DATA.SMELT.push(
  { id:'bar_bronze',   input:{ ore_copper:2, ore_tin:1, coal:1 },       coins:0, unlock:null },
  { id:'bar_silver',   input:{ ore_silver:2, coal:1 },                  coins:0, unlock:'layer:deep' },
  { id:'bar_platinum', input:{ ore_platinum:2, coal:2 },                coins:0, unlock:'bundle:harvest' },
  { id:'bar_mythril',  input:{ ore_mythril:2, coal:3 },                 coins:0, unlock:'bundle:harvest' },
  { id:'bar_starfall', input:{ ore_starfall:2, crystal_sand:3, coal:3 },coins:0, unlock:'bundle:starlight' }
);

DATA.FORGE.push(
  { id:'tool_pick3', name:'秘银矿镐', emoji:'⛏️', coins:1500,
    input:{ bar_mythril:2, wood:6 }, unlock:'bundle:harvest',
    desc:'挖矿体力 -5，稀有掉落概率再涨一截', effect:{ mineOff:5, luck:0.3 } },
  { id:'tool_lamp', name:'矿工头灯', emoji:'🔦', coins:900,
    input:{ bar_silver:1, quartz:2 }, unlock:'layer:deep',
    desc:'矿洞里看得更清：稀有矿 +20%，精灵更常出现', effect:{ mineLuck:0.2, luck:0.1 } },
  { id:'ring_sell', name:'商会戒指', emoji:'💍', coins:1100,
    input:{ bar_silver:2, gem_moonstone:1 }, unlock:'bundle:craft',
    desc:'所有出售价格 +15%', effect:{ sale:0.15 } },
  { id:'ring_pet', name:'兽语铃', emoji:'🔔', coins:700,
    input:{ bar_bronze:2, prod_wool:3 }, unlock:null,
    desc:'宠物每日亲密 +2，跟着你时更安静', effect:{ petBond:2 } },
  { id:'tool_hoe4', name:'陨星犁', emoji:'🌠', coins:3200,
    input:{ bar_starfall:1, bar_mythril:1 }, unlock:'bundle:starlight',
    desc:'体力消耗 -2，收获额外 +1，作物每天多长一截', effect:{ staminaOff:2, extraCrop:1, grow:1 } },
  { id:'tool_home', name:'家园工具箱', emoji:'🧰', coins:1200,
    input:{ bar_bronze:2, wood:12, stone:8 }, unlock:null,
    desc:'建造与升级家园的材料需求 -15%', effect:{ buildOff:0.15 } }
);

/* =========================================================
   四、新伙伴
   ========================================================= */
DATA.PETS.push(
  { id:'hamster',  name:'团子',  emoji:'🐹', rarity:1, source:'adopt', cost:55, minutes:9,
    prod:'prod_egg', coins:7, desc:'腮帮子永远鼓着，谁也不知道里面存了什么。', like:'crop_parsnip' },
  { id:'deer',     name:'苔角',  emoji:'🦌', rarity:3, source:'mine',  cost:0,  minutes:7,
    prod:'prod_mushroom', coins:16, desc:'在水晶洞窟里跟出来的，角上还挂着一小片晶砂。', like:'crop_pumpkin' },
  { id:'squirrel', name:'松果',  emoji:'🐿️', rarity:2, source:'egg',   cost:0,  minutes:6,
    prod:'quartz', coins:13, desc:'把亮晶晶的东西全塞进树洞，包括你的钥匙。', like:'gem_moonstone' }
);
// 新伙伴也要进图鉴
DATA.PETS.filter(p => ['hamster','deer','squirrel'].indexOf(p.id) >= 0).forEach(p => {
  ITEM_LIST.push({ id:'pet_' + p.id, name:p.name, emoji:p.emoji, kind:'pet', sell:0,
    rarity:p.rarity, collect:'pet', desc:p.desc });
});

/* 宠物装备：在宠物小屋用爪印币买，装上后长期生效 */
DATA.PET_GEAR = [
  { id:'pet_bell',  name:'铜铃铛',   emoji:'🔔', cost:80,  effect:{ bond:2 },          desc:'每天亲密 +2，走远了也找得到' },
  { id:'pet_scarf', name:'毛线围巾', emoji:'🧣', cost:120, effect:{ mood:3 },          desc:'每天心情 +3，冬天不缩成一团' },
  { id:'pet_hat',   name:'小尖帽',   emoji:'🎩', cost:160, effect:{ speed:0.06 },      desc:'产出间隔 -6%' },
  { id:'pet_charm', name:'星纹护符', emoji:'🪬', cost:300, effect:{ luck:0.05 },       desc:'稀有产出概率 +5%' }
];

/* 每只伙伴第一次见你时抽两个性子，之后一直不变 */
DATA.PET_TRAITS = [
  { id:'early',     name:'早起',     emoji:'🌅', desc:'清晨心情更好，产出略快' },
  { id:'night',     name:'夜猫',     emoji:'🌙', desc:'入夜后产出略快' },
  { id:'greedy',    name:'贪吃',     emoji:'🍖', desc:'饿得快，但亲密涨得快' },
  { id:'shy',       name:'怕生',     emoji:'🫣', desc:'一开始不亲近，熟了以后特别黏' },
  { id:'collector', name:'爱捡东西', emoji:'✨', desc:'带回小礼物的概率更高' },
  { id:'lazy',      name:'慢吞吞',   emoji:'😴', desc:'产出慢一点，心情不容易掉' },
  { id:'guard',     name:'会看家',   emoji:'🛡️', desc:'每天第一次收获有额外金币' },
  { id:'singer',    name:'爱哼歌',   emoji:'🎵', desc:'跟着你时体力恢复更快' }
];

/* =========================================================
   五、新角色
   ---------------------------------------------------------
   两位新的可攻略角色，各有五段心事件与一段告白。
   ========================================================= */
DATA.ROMANCE.push(
{
  id:'suhe', name:'苏禾', emoji:'🌿', color:'#6f9e6a', place:'药圃',
  role:'药圃的看诊人', arc:'她替所有人记着该吃什么药，唯独不肯给自己留一味。',
  bio:'说话慢，抓药准。袖口永远有草药味，诊箱底下压着一张没寄出去的方子。',
  loves:['prod_honey','tea','flower_spring'],
  likes:['crop_parsnip','crop_pumpkin','drink_parsnip','gem_amethyst'],
  dislikes:['coal','junk_can','ore_iron'],
  events:[
    { h:2, title:'初见 · 晒药架下', place:'药圃', cond:{},
      lines:[
        { who:'📜', text:'药圃的竹架上摊着一层浅绿的叶子，她正一片片翻面，动作比风还轻。' },
        { who:'npc', text:'脚边那筐别踩。不是贵重东西，就是晒了三天，踩了要重来。' },
        { who:'npc', text:'你是新来的农场主吧？脸色不太好，最近是不是没睡够。' }
      ],
      choices:[
        { t:'蹲下来帮她一起翻', delta:2, reply:'她把一半竹匾推给你：「翻的时候别捏梗，会苦。」' },
        { t:'我没事，你先顾自己吧', delta:0, reply:'她看了你一会儿，把手里那片叶子放下了：「都这么说。」' }
      ] },
    { h:4, title:'空着的那一格', place:'药圃', cond:{},
      lines:[
        { who:'📜', text:'药柜有一百二十个小抽屉，每一格都贴着名字。最下面一格是空的。' },
        { who:'npc', text:'那格本来是我的。后来想想，我大概用不上。' }
      ],
      choices:[
        { t:'为什么用不上', delta:2, reply:'她停了一下：「因为轮到自己，就不知道该怎么开方子了。」' },
        { t:'那我替你记着', delta:3, reply:'她笑了一声，很轻：「你连甘草和黄芪都分不清。」' }
      ] },
    { h:6, title:'雨夜出诊', place:'药圃', cond:{ weather:'rain' },
      lines:[
        { who:'📜', text:'雨下得很密。她背着诊箱站在门口，鞋已经湿了一只。' },
        { who:'npc', text:'后山有人发烧。路不好走，你不用跟。' }
      ],
      choices:[
        { t:'我提灯，你走里面', delta:3, reply:'她把伞往你那边偏了偏：「那你走慢点，我脚程不快。」' },
        { t:'等雨小一点再去', delta:1, reply:'她摇头：「等不了。烧起来很快的。」' }
      ] },
    { h:8, title:'没寄出的方子', place:'药圃', cond:{ minDay:14 },
      lines:[
        { who:'📜', text:'诊箱夹层里掉出一张纸，字迹和她的一样，收信人却写着外地。' },
        { who:'npc', text:'写了三年，一直没寄。寄出去，就得知道结果。' }
      ],
      choices:[
        { t:'不管结果，你写的是真心', delta:3, reply:'她把纸折好，放回夹层：「等我哪天不那么怕了。」' },
        { t:'我帮你寄', delta:1, reply:'她按住你的手：「别。再等等。」' }
      ] },
    { h:10, title:'苦味回甘', place:'药圃', cond:{},
      lines:[
        { who:'📜', text:'她煮了两碗药，一碗推给你。颜色很深，闻着却有一点甜。' },
        { who:'npc', text:'你那碗多加了一味甘草。我自己的……就不加了。' }
      ],
      choices:[
        { t:'换过来，我喝你那碗', delta:3, reply:'她愣了愣，把碗护住，耳朵却红了：「你怎么这样。」' },
        { t:'那我陪你一起苦', delta:3, reply:'她低头喝了一口，半天才说：「其实也没那么苦。」' }
      ] }
  ],
  confess:{ title:'以后你的药我亲手抓', lines:[
    { who:'npc', text:'我想了很久，那一格空着不是因为它没用。' },
    { who:'npc', text:'是因为一直没人替我填。你要是愿意，就写你的名字吧。' }
  ] },
  married:[ '药煎好了，凉一点再喝。', '今天风向不对，晒的药我收进来了。', '你昨晚又熬夜了，我看得出来。' ]
},
{
  id:'jiangchi', name:'江迟', emoji:'🍶', color:'#9b6b4a', place:'酒窖',
  role:'守了二十年酒窖的人', arc:'他酿的酒从不给自己留一杯，怕尝出父亲当年的味道。',
  bio:'手上总有橡木塞的气味，说话像在报年份。酒窖最里面那桶，谁也没见他开过。',
  loves:['drink_tomato','drink_corn','bar_bronze'],
  likes:['crop_pumpkin','drink_parsnip','prod_honey','crop_corn'],
  dislikes:['junk_can','ore_copper','crop_parsnip'],
  events:[
    { h:2, title:'第一桶', place:'酒窖', cond:{},
      lines:[
        { who:'📜', text:'酒窖里比外面凉。他拔开桶塞，一股酸甜的气味涌出来。' },
        { who:'npc', text:'今年的头一桶，还嫩。你尝尝，别客气。' }
      ],
      choices:[
        { t:'说实话：有点薄', delta:2, reply:'他眼睛亮了一下：「终于有人肯说实话。再放两个月。」' },
        { t:'挺好喝的', delta:1, reply:'他笑，把塞子按回去：「你这话，跟镇上的人一样。」' }
      ] },
    { h:4, title:'最里面那桶', place:'酒窖', cond:{},
      lines:[
        { who:'📜', text:'最里面那桶上积了很厚的灰，桶身用粉笔写着一个年份，早得不像这个年代。' },
        { who:'npc', text:'那桶别动。谁问都一样。' }
      ],
      choices:[
        { t:'好，我不动', delta:2, reply:'他松了口气，把抹布搭回肩上：「谢谢。」' },
        { t:'里面是你父亲酿的？', delta:1, reply:'他没答，只是把那桶往阴影里挪了挪。' }
      ] },
    { h:6, title:'封坛', place:'酒窖', cond:{ season:2 },
      lines:[
        { who:'📜', text:'秋收后的第一批果子堆了半间屋子。他一个人搬了一整夜。' },
        { who:'npc', text:'封坛得赶在天亮前。温度一变，味道就跑了。' }
      ],
      choices:[
        { t:'留下帮他搬', delta:3, reply:'搬到最后一筐，他递给你一碗水：「你没问为什么，我记着。」' },
        { t:'去给他弄点吃的', delta:2, reply:'他接过还热着的饼，怔了一下才咬：「……我一天没吃了。」' }
      ] },
    { h:8, title:'桶底的字', place:'酒窖', cond:{ minDay:14 },
      lines:[
        { who:'📜', text:'搬桶时你看见桶底刻着一行小字：今年也没能留住。' },
        { who:'npc', text:'他写的。每一年都刻一句。我小时候以为是记账。' }
      ],
      choices:[
        { t:'那不是给你的评语', delta:3, reply:'他盯着那行字看了很久，最后拿布把它擦掉了：「嗯。」' },
        { t:'你也可以刻一句新的', delta:2, reply:'他愣了愣：「刻什么？」你没答，他就自己笑了。' }
      ] },
    { h:10, title:'留一杯', place:'酒窖', cond:{},
      lines:[
        { who:'📜', text:'他把那桶陈了二十年的酒打开了。气味很淡，像下过雨的木头。' },
        { who:'npc', text:'我从来没给自己倒过。今天想试试。' }
      ],
      choices:[
        { t:'那就倒两杯', delta:3, reply:'他倒得很慢，推给你一杯：「敬以后。」' },
        { t:'敬你父亲', delta:2, reply:'他举了举杯，没说话。喝完之后，眼睛有点红。' }
      ] }
  ],
  confess:{ title:'这一杯，往后都留给你', lines:[
    { who:'npc', text:'我守了二十年，守的其实不是酒。' },
    { who:'npc', text:'往后每一桶开出来，第一杯都给你。你要是不嫌苦，就留下来。' }
  ] },
  married:[ '新酒封好了，坛口我压了石头。', '今天别下窖，地滑。', '给你留了一杯，在窗台上。' ]
}
);

/* 生日：按游戏内季节与天数走（每季 10 天） */
DATA.BIRTHDAYS = {
  lewis:{ season:0, day:3 },  clint:{ season:1, day:5 },  gus:{ season:2, day:7 },
  gunther:{ season:3, day:2 }, mina:{ season:0, day:8 },  zhou:{ season:1, day:9 },
  robin:{ season:2, day:4 },
  kui:{ season:0, day:2 },    lan:{ season:1, day:6 },    yan:{ season:0, day:7 },
  che:{ season:2, day:3 },    li:{ season:3, day:5 },     lu:{ season:3, day:9 },
  suhe:{ season:2, day:8 },   jiangchi:{ season:3, day:6 }
};
DATA.birthdayOf = id => DATA.BIRTHDAYS[id] || null;
DATA.isBirthday = (id, day) => {
  const b = DATA.birthdayOf(id);
  if (!b) return false;
  return Math.floor((day - 1) / 10) % 4 === b.season && ((day - 1) % 10) + 1 === b.day;
};

/* 婚后纪念日：新角色同样有三段（30 / 60 / 100） */
DATA.BOND_SCENES.suhe = [
  { at:30, title:'两个药碗', lines:[
    { who:'npc', text:'灶上现在总温着两只碗，一只苦一点，一只不苦。' },
    { who:'npc', text:'你每次都端错，我也没提醒。' } ] },
  { at:60, title:'寄出去的信', lines:[
    { who:'npc', text:'那封信终于寄了。回信还没来，我却不太怕了。' },
    { who:'npc', text:'因为不管写什么，回家都有人在。' } ] },
  { at:100, title:'名字填上了', lines:[
    { who:'npc', text:'药柜最下面那格，我写了你的名字。' },
    { who:'npc', text:'以后我要是病了，就有人替我开方子。' } ] }
];
DATA.BOND_SCENES.jiangchi = [
  { at:30, title:'窗台那杯', lines:[
    { who:'npc', text:'每天开一桶，我都先倒一杯放窗台。' },
    { who:'npc', text:'你回来得晚，酒就凉了，味道倒还在。' } ] },
  { at:60, title:'新的年份', lines:[
    { who:'npc', text:'那桶上我重新写了年份，旁边添了你的字。' },
    { who:'npc', text:'两个人写，笔画挤在一起，倒也看得清。' } ] },
  { at:100, title:'不锁的窖门', lines:[
    { who:'npc', text:'酒窖的门我不上锁了。' },
    { who:'npc', text:'反正最里面那桶，现在有两个人知道在哪。' } ] }
];

/* =========================================================
   六、家园基建
   ---------------------------------------------------------
   家园不是一块地，而是「你打算在这里过多久」。
   每座建筑给一条被动，舒适度决定访客与每日结算。
   ========================================================= */
DATA.HOME_BUILDINGS = [
  { id:'house', name:'农舍', emoji:'🏡', max:5, desc:'屋顶不漏了，才谈得上安顿。',
    base:{ coins:900, items:{ wood:10, stone:12 } },
    effect:'体力上限 +10 / 级', per:{ stamina:10, comfort:8 } },
  { id:'barn', name:'谷仓', emoji:'🌾', max:5, desc:'存得下粮，才敢多种两垄。',
    base:{ coins:700, items:{ wood:14, stone:8 } },
    effect:'作物与矿石售价 +3% / 级', per:{ sale:0.03, comfort:5 } },
  { id:'greenhouse', name:'温室', emoji:'🌿', max:3, desc:'玻璃棚里没有冬天。',
    base:{ coins:1600, items:{ wood:18, stone:10, bar_copper:2 } },
    effect:'作物每天额外生长 +1 / 级', per:{ grow:1, comfort:6 } },
  { id:'kitchen', name:'厨房', emoji:'🍳', max:3, desc:'灶上有热气，家里就像有人。',
    base:{ coins:1200, items:{ wood:12, stone:14, bar_bronze:2 } },
    effect:'每天做出便当与食材 / 级', per:{ comfort:6 } },
  { id:'workshop', name:'工坊', emoji:'⚙️', max:3, desc:'工具顺手，活就少一半。',
    base:{ coins:1800, items:{ wood:16, stone:16, bar_iron:2 } },
    effect:'作坊加工速度 +8% / 级', per:{ craft:0.08, comfort:5 } },
  { id:'petpark', name:'宠物乐园', emoji:'🐾', max:3, desc:'它们也需要一块能撒欢的地方。',
    base:{ coins:1400, items:{ wood:10, stone:10, prod_wool:2 } },
    effect:'宠物每日心情 +5 / 级，产出更快', per:{ petMood:5, petSpeed:0.04, comfort:7 } },
  { id:'observatory', name:'观星台', emoji:'🔭', max:3, desc:'夜里看得远，白天心里也亮堂。',
    base:{ coins:2600, items:{ wood:12, stone:20, bar_silver:2 } },
    effect:'幸运 +6% / 级，每日可能捡到宝石', per:{ luck:0.06, comfort:8 } },
  { id:'dock', name:'木码头', emoji:'⛵', max:3, desc:'水边的木头，踩上去会响。',
    base:{ coins:2200, items:{ wood:24, stone:6, bar_bronze:2 } },
    effect:'钓鱼命中区 +2 / 级，鱼价 +3% / 级', per:{ fishWidth:2, fishSale:0.03, comfort:5 } },
  { id:'garden', name:'花园', emoji:'🌷', max:4, desc:'花不产粮，但让人愿意多待一会儿。',
    base:{ coins:500, items:{ wood:6, stone:4 } },
    effect:'舒适度 +10 / 级，居民好感涨得更快', per:{ comfort:10 } }
];

DATA.HOME_DECOR = [
  { id:'deco_lantern',  name:'石灯笼',   emoji:'🏮', coins:260, items:{ stone:6 },              comfort:4, desc:'门口一盏，回家就不算摸黑。' },
  { id:'deco_bench',    name:'木长椅',   emoji:'🪑', coins:220, items:{ wood:8 },                comfort:3, desc:'坐着看田，什么也不干。' },
  { id:'deco_fountain', name:'小喷泉',   emoji:'⛲', coins:900, items:{ stone:14, bar_copper:2 },comfort:8, desc:'水声能把一天里的杂音压下去。' },
  { id:'deco_windmill', name:'风车模型', emoji:'🎡', coins:1200, items:{ wood:10, bar_iron:1 },  comfort:9, desc:'风一来就转，像有人在替山谷数拍子。' },
  { id:'deco_arch',     name:'花藤拱门', emoji:'🌺', coins:1600, items:{ wood:8, flower_spring:4 }, comfort:12, desc:'春天会自己爬满花。' }
];

DATA.HOME_MATS = [
  { id:'wood', price:24 }, { id:'stone', price:20 }, { id:'coal', price:26 },
  { id:'bar_copper', price:160 }, { id:'bar_bronze', price:240 },
  { id:'bar_iron', price:320 }, { id:'bar_silver', price:640 }
];
DATA.HOME_TITLES = [
  { at:0,  name:'荒地小院' },   { at:6,  name:'像样的家' },
  { at:14, name:'山谷人家' },   { at:24, name:'富庶庄园' },
  { at:30, name:'山谷地标' }
];

/* =========================================================
   七、矿市（每日浮动报价）
   ========================================================= */
DATA.ORE_MARKET_KINDS = ['ore','bar','gem','material'];
DATA.ORE_MARKET_IDS = ITEM_LIST
  .filter(i => (i.kind === 'ore' || i.kind === 'bar' || i.kind === 'gem') && i.sell > 0)
  .map(i => i.id);

/* =========================================================
   八、成就与生涯补充
   ========================================================= */
DATA.ACHIEVEMENTS.push(
  { id:'a_ore_hunter', name:'矿脉猎手', emoji:'⛏️', desc:'累计挖矿 40 次',
    check:s => (s.world.stats.mine || 0) >= 40, reward:{ coins:1600, petCoins:80 } },
  { id:'a_ore_dex', name:'石头记', emoji:'🪨', desc:'矿物图鉴收集 20 件',
    check:s => World.categoryCount('mineral') >= 20, reward:{ coins:2200, exp:300 } },
  { id:'a_home', name:'安顿下来', emoji:'🏡', desc:'家园总等级达到 8',
    check:s => World.homeLevels() >= 8, reward:{ coins:2000, exp:240 } },
  { id:'a_family', name:'毛茸茸的家人', emoji:'🐾', desc:'有伙伴亲密达到 100',
    check:s => World.bestPetBond() >= 100, reward:{ coins:1800, petCoins:200 } },
  { id:'a_friend_all', name:'山谷熟人', emoji:'🤝', desc:'七位村民好感都到 3 心',
    check:s => DATA.NPCS.every(n => (s.world.npc[n.id] ? s.world.npc[n.id].hearts : 0) >= 3),
    reward:{ coins:2400, exp:260 } }
);

DATA.GROWTH.push(
  { id:'g13', name:'深井',     emoji:'🕳️', req:{ mine:40 },      reward:{ coins:2400, exp:400 }, text:'挖矿 40 次' },
  { id:'g14', name:'家园初成', emoji:'🏡', req:{ home:6 },        reward:{ coins:2000, exp:320 }, text:'家园总等级 6' },
  { id:'g15', name:'心意相通', emoji:'🐾', req:{ petBond:80 },    reward:{ coins:2600, exp:420, petCoins:150 }, text:'伙伴亲密达到 80' }
);

/* =========================================================
   九、新场景
   ========================================================= */
DATA.SCENES.push(
  { id:'homestead', name:'家园', emoji:'🏡', desc:'盖房子、修码头、把日子过起来', unlock:null }
);

/* =========================================================
   十、重建索引（前面的模块各自推过物品，这里统一收口）
   ========================================================= */
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;
