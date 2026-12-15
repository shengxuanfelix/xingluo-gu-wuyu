/* =========================================================
   data2.js —— 第三轮扩展的全部内容配置
   感情线 / 伴侣 / 宠物 / 钓鱼 / 委托 / 成就
   本文件在 data.js 之后、core.js 之前加载，只往 DATA 里追加内容
   ========================================================= */
'use strict';

/* =========================================================
   一、场景与居民
   ========================================================= */
DATA.SCENES.push(
  { id:'social',  name:'广场',   emoji:'💌', desc:'可攻略角色、约会与感情线',       unlock:null },
  { id:'fishing', name:'钓场',   emoji:'🎣', desc:'四季鱼池与时机判定钓鱼',         unlock:null },
  { id:'pethome', name:'宠物小屋', emoji:'🐾', desc:'领养、养成、产出与宠物秀',     unlock:null }
);

DATA.NPCS.push(
  { id:'mina',  name:'宠物店米娜', emoji:'🐾', role:'爪印小屋老板',
    likes:['prod_wool','prod_egg','pet_toy','crop_pumpkin'],
    hello:['小动物不会说谎，谁对它好它都知道。','爪印币只能在我这儿花，别拿去换金币呀。'] },
  { id:'zhou',  name:'渔具店老周', emoji:'🎣', role:'守了三十年河湾',
    likes:['fish_river_trout','drink_potato','quartz'],
    hello:['别急着收竿，鱼会告诉你什么时候。','星夜湖那家伙，我到现在也没钓上来。'] },
  { id:'robin', name:'木匠罗宾',   emoji:'🪚', role:'扩建铺',
    likes:['wood','bar_copper','crop_corn'],
    hello:['木料够了我就能动工。','你家那片地，我小时候还在上面放过风筝。'] }
);

DATA.COLLECT_CATS.push(
  { id:'fish', name:'鱼类图鉴', emoji:'🐟', reward:{ coins:900, exp:180 } },
  { id:'pet',  name:'伙伴图鉴', emoji:'🐾', reward:{ coins:1200, exp:240, petCoins:200 } }
);

DATA.SKILLS.push(
  { id:'fishing', name:'垂钓', emoji:'🎣', per:6, max:10, desc:'每级命中区 +1.5，稀有鱼概率 +1%' }
);

DATA.GROWTH.push(
  { id:'g9',  name:'有心人',   emoji:'💛', req:{ hearts:14 },           reward:{ coins:1800, exp:320 }, text:'居民好感合计 14 颗心' },
  { id:'g10', name:'一竿风月', emoji:'🐟', req:{ fish:12 },              reward:{ coins:2200, exp:380 }, text:'钓上 12 条鱼' },
  { id:'g11', name:'毛茸茸',   emoji:'🐾', req:{ petAdopt:4 },           reward:{ coins:2600, exp:460, petCoins:150 }, text:'领养 4 只宠物' },
  { id:'g12', name:'山谷的家', emoji:'🏡', req:{ hearts:24, fish:30, petAdopt:8 }, reward:{ coins:6000, exp:900, petCoins:400 }, text:'好感 24♥ · 钓 30 条 · 养 8 只' }
);

/* 追加节日：宠物日 / 垂钓大赛 */
DATA.FESTIVALS[4]  = { name:'爪印日',   emoji:'🐾', effect:'pet',  desc:'今天宠物产出与爪印币翻倍' };
DATA.FESTIVALS[33] = { name:'垂钓大赛', emoji:'🎣', effect:'fish', desc:'今天命中区更宽、稀有鱼更多' };
DATA.FESTIVALS[13] = { name:'花朝',     emoji:'🌷', effect:'love', desc:'今天送礼与约会好感翻倍' };

/* =========================================================
   二、可攻略角色与感情线
   ---------------------------------------------------------
   每人一条完整的叙事弧：一个「没说完的事」→ 玩家介入 → 转折 →
   她/他重新做出选择 → 10 心告白。心事件带选项，选项会真实影响好感。
   cond: season / weather / minDay / festival / found / place / item
   ========================================================= */
DATA.ROMANCE = [
{
  id:'kui', name:'林葵', emoji:'🌻', color:'#e8a13a', place:'花田',
  role:'守着母亲留下的花田', arc:'她以为「留下」是被困住，后来才明白那是选择。',
  bio:'总蹲在花垄边，指甲缝里永远有泥。说话轻，但从不逃开别人的目光。',
  loves:['flower_spring','crop_pumpkin','bouquet','prod_honey'],
  likes:['crop_parsnip','crop_tomato','cake','wood'],
  dislikes:['junk_can','coal','ore_gold'],
  events:[
    { h:2, title:'初见 · 别踩到它们', place:'花田', cond:{},
      lines:[
        { who:'📜', text:'花田边缘有几垄花耷拉着，她蹲在那里，像在等谁醒来。' },
        { who:'npc', text:'别踩到那一排……它们不是死了，只是累了。' },
        { who:'npc', text:'我妈以前也这么说。我那时候嫌她傻。' }
      ],
      choices:[
        { t:'蹲下来，陪她把土松一遍', delta:2, reply:'她愣了一下，然后把小铲子分给你一半：「……手别太用力，根很浅。」' },
        { t:'这地该翻了，种点能卖钱的', delta:-1, reply:'她没抬头，只是把那株花往自己那边挪了挪：「我知道。」' }
      ] },
    { h:4, title:'母亲的账本', place:'花田', cond:{ season:0 },
      lines:[
        { who:'npc', text:'这本账我记了七年。每一年，最后一行都是红的。' },
        { who:'npc', text:'可要是我把它合上，就等于承认她守错了。' }
      ],
      choices:[
        { t:'账本记的是钱，不是她', delta:2, reply:'她第一次把本子合上，很久才说：「……你再说一遍。」' },
        { t:'那我买下这些花吧', delta:1, reply:'她笑了一下，摇头：「送你可以，卖不行。」' }
      ] },
    { h:6, title:'雨后的旧花种', place:'花田', cond:{ weather:'rain' },
      lines:[
        { who:'📜', text:'雨把花田洗得发亮。她从围裙里摸出一小包发黄的纸袋。' },
        { who:'npc', text:'最后一包了。我一直不敢种，怕种出来还是老样子。' }
      ],
      choices:[
        { t:'那就一起种，坏了算我的', delta:3, reply:'她把纸袋撕开，倒了一半在你手心：「说好了，一起。」' },
        { t:'我替你收着，等你想好', delta:1, reply:'她把纸袋放回口袋，轻轻「嗯」了一声。' }
      ] },
    { h:8, title:'你会一直在这儿吗', place:'山顶', cond:{ minDay:12 },
      lines:[
        { who:'npc', text:'我以前最怕别人问我这句话。因为我自己答不上来。' },
        { who:'npc', text:'现在……我有点想听你怎么答。' }
      ],
      choices:[
        { t:'会。因为这片花田里有你', delta:3, reply:'她别过脸去，耳尖红得很明显：「那我明天不锁花田的门了。」' },
        { t:'看收成吧，农场说不准', delta:-2, reply:'「嗯。」她把话接得很轻，之后再没提过这件事。' }
      ] },
    { h:10, title:'花田重新开了', place:'花田', cond:{},
      lines:[
        { who:'📜', text:'那年雨后种下的花，居然全活了。她摘了第一朵，别在你衣襟上。' },
        { who:'npc', text:'我妈说过，留下不是被困住。我到现在才敢信。' }
      ],
      choices:[
        { t:'那我想每天都看见它', delta:3, reply:'她踮起脚把花正了正：「那你得每天都来。」' },
        { t:'真好看', delta:1, reply:'「花好看。」她看着你，补了一句，「你也是。」' }
      ] }
  ],
  confess:{ title:'花田里的回答', lines:[
    { who:'npc', text:'我不再问你会不会留下了。' },
    { who:'npc', text:'我改问：往后每一季，第一朵花，都留给我，好不好？' }
  ] },
  married:[ '今天风向对，花不会倒。', '早饭在锅里，别又忘了吃。', '我把那本账翻到新的一页了。' ]
},
{
  id:'lan', name:'阿岚', emoji:'🔧', color:'#6b8ba8', place:'修理铺',
  role:'从城里逃来的机械师', arc:'她觉得自己修不好任何东西，包括和父亲的关系；后来发现，肯修本身就够了。',
  bio:'说话像扳手，硬、短、不带缓冲。手上总有洗不掉的机油，却会把每颗螺丝按大小排好。',
  loves:['bar_iron','bar_gold','quartz','gem_ruby'],
  likes:['ore_iron','ore_copper','drink_potato','wood'],
  dislikes:['flower_spring','cake','junk_weed'],
  events:[
    { h:2, title:'拧不动的螺丝', place:'修理铺', cond:{},
      lines:[
        { who:'📜', text:'她把一台旧收音机拆得七零八落，听见脚步声也没回头。' },
        { who:'npc', text:'别碰。边角没打磨，会割手。' }
      ],
      choices:[
        { t:'递工具，不说话', delta:2, reply:'过了很久她才接过去：「……你倒是比城里那些人省心。」' },
        { t:'这玩意儿还能修？', delta:-1, reply:'扳手「咔」地一声停住：「不能。但我还是拆了。」' }
      ] },
    { h:4, title:'城里的来信', place:'修理铺', cond:{ minDay:6 },
      lines:[
        { who:'npc', text:'我爸让我回去。说铺子给我留着，条件是把这边的事了了。' },
        { who:'npc', text:'我没告诉他，我连水车都修不好。' }
      ],
      choices:[
        { t:'水车我陪你拆一遍', delta:2, reply:'她把信折了两折塞进抽屉：「……那就明天早上。」' },
        { t:'回去也挺好的', delta:-2, reply:'「是啊。」她把台灯关了，「你先出去吧。」' }
      ] },
    { h:6, title:'旧水车', place:'矿洞风口', cond:{ item:'bar_iron' },
      lines:[
        { who:'📜', text:'轴锈死了。你们轮着敲了整个下午，最后一下，它居然转了半圈。' },
        { who:'npc', text:'……半圈也算转。' }
      ],
      choices:[
        { t:'半圈就够让它记起来怎么转', delta:3, reply:'她用手背蹭了蹭脸，留下一道油印：「你这人，真会说话。」' },
        { t:'明天再敲，能转整圈', delta:1, reply:'「行。」她已经开始收工具了，「明天。」' }
      ] },
    { h:8, title:'她第一次说谢谢', place:'修理铺', cond:{},
      lines:[
        { who:'npc', text:'我不是不会修。我是怕修好了，过两天又坏。' },
        { who:'npc', text:'我爸那边也是这样……所以干脆别开始。' }
      ],
      choices:[
        { t:'坏了就再修，我又不会走', delta:3, reply:'她盯着你看了很久，最后憋出一句：「……谢谢。」声音小得几乎听不见。' },
        { t:'那就挑结实的东西修', delta:0, reply:'「嗯。」她低头继续拧螺丝，没再往下说。' }
      ] },
    { h:10, title:'留下来修下去', place:'修理铺', cond:{},
      lines:[
        { who:'📜', text:'铺子门口新挂了块木牌，字是她自己刻的，歪了一点。' },
        { who:'npc', text:'我给城里回了信。说这边有台水车，得有人看着。' },
        { who:'npc', text:'……你要是愿意，也算在「有人」里面。' }
      ],
      choices:[
        { t:'那木牌得刻两个名字', delta:3, reply:'她把刻刀塞给你：「自己刻，我不负责你的字丑。」' },
        { t:'水车我帮你看着', delta:1, reply:'「就知道你会这么说。」她笑了一下，很浅。' }
      ] }
  ],
  confess:{ title:'不退货的约定', lines:[
    { who:'npc', text:'我不擅长说这种话。' },
    { who:'npc', text:'但这回我不打算留退路了——你收不收？' }
  ] },
  married:[ '工具我归好了，别乱放。', '今天没东西坏，挺好。', '……晚饭我试着做了，别嫌弃。' ]
},
{
  id:'yan', name:'沈砚', emoji:'📚', color:'#7b6bb0', place:'图书馆',
  role:'图书管理员，也在写一本关于山谷的书', arc:'他一直在记录别人，从没参与过；最后一章终于写成了「我们」。',
  bio:'说话慢，句子完整得像写下来的。闭馆后会把每盏灯挨个关掉，不嫌麻烦。',
  loves:['relic_scroll','relic_doll','book','drink_tomato'],
  likes:['quartz','relic_glass','tea','crop_corn'],
  dislikes:['junk_can','coal','ore_copper'],
  events:[
    { h:2, title:'闭馆后的灯', place:'图书馆', cond:{},
      lines:[
        { who:'📜', text:'已经过了闭馆时间，他还在把书一本本归位。' },
        { who:'npc', text:'再等一会儿。最后一盏灯要等所有人都走了才关。' }
      ],
      choices:[
        { t:'留下来陪他关灯', delta:2, reply:'他递给你一盏：「从最里排开始，别漏了靠窗那格。」' },
        { t:'我先回去了', delta:-1, reply:'「好。」他点头，「路上慢些。」' }
      ] },
    { h:4, title:'写不出的最后一章', place:'图书馆', cond:{ found:5 },
      lines:[
        { who:'npc', text:'前九章我写得很快。山谷的地层、旧祭器、矿脉、每户人家的来历。' },
        { who:'npc', text:'最后一章空了半年。因为我发现自己从没在里面出现过。' }
      ],
      choices:[
        { t:'那从明天起，我带你去几处', delta:3, reply:'他合上手稿，第一次没有把笔盖回去：「……明天几点？」' },
        { t:'旁观者写得最清楚', delta:0, reply:'他轻轻笑了一下：「也许是。可我有点不甘心了。」' }
      ] },
    { h:6, title:'四季的手稿', place:'山顶', cond:{ minDay:20 },
      lines:[
        { who:'📜', text:'手稿厚了一倍。里面夹着花瓣、矿屑、一小片鱼鳞。' },
        { who:'npc', text:'这些都不是我查到的。是你带我去的。' }
      ],
      choices:[
        { t:'所以这章该用「我们」', delta:3, reply:'他笔尖停了很久，最后在页首写了两个字，没让你看。' },
        { t:'署我一个名字就行', delta:1, reply:'「那可不止一个名字。」他低声说。' }
      ] },
    { h:8, title:'借书卡上的名字', place:'图书馆', cond:{},
      lines:[
        { who:'npc', text:'我翻到最旧那张借书卡，最后一栏是你。' },
        { who:'npc', text:'忽然觉得，这本书其实早就开始了。' }
      ],
      choices:[
        { t:'那别写「完」字', delta:3, reply:'他把「完」划掉，在旁边写了个「续」：「听你的。」' },
        { t:'该有个结尾', delta:-1, reply:'「……嗯。」他慢慢把本子合上了。' }
      ] },
    { h:10, title:'最后一章', place:'图书馆', cond:{},
      lines:[
        { who:'📜', text:'新书放在柜台最显眼的位置。扉页只印了一行字。' },
        { who:'npc', text:'「献给那个把我写进故事里的人。」' },
        { who:'npc', text:'我念给你听，还是你自己看？' }
      ],
      choices:[
        { t:'你念，我听着', delta:3, reply:'他从第一句念起，声音比平时还慢，像舍不得念完。' },
        { t:'我自己看，你别走', delta:2, reply:'「我不走。」他把手放在书脊上，没收回去。' }
      ] }
  ],
  confess:{ title:'不设归还日期', lines:[
    { who:'npc', text:'馆里所有书都要写归还日期。' },
    { who:'npc', text:'只有这一本，我想留白。可以吗？' }
  ] },
  married:[ '新到的书我留了一本给你。', '灯我关了，你不用等我。', '今天写了两句，都是关于你的。' ]
},
{
  id:'che', name:'阿澈', emoji:'🎣', color:'#3e9bb5', place:'河湾',
  role:'总说要出海，却一直在岸边的渔夫', arc:'他怕的不是海，是回来时没人等；后来明白等待本身也是方向。',
  bio:'笑起来很大声，鞋永远湿着。鱼篓常常是空的，但他从不着急收竿。',
  loves:['fish_sea_bass','fish_star','shell','bait_shiny'],
  likes:['fish_river_trout','fish_sardine','drink_corn','cake'],
  dislikes:['junk_can','coal','book'],
  events:[
    { h:2, title:'空鱼篓', place:'河湾', cond:{},
      lines:[
        { who:'📜', text:'太阳快落了，他的鱼篓干干净净。' },
        { who:'npc', text:'今天水太清啦，鱼都看得见我。' },
        { who:'npc', text:'……要不要坐会儿？这儿风最好。' }
      ],
      choices:[
        { t:'坐下来，陪他等', delta:2, reply:'他把另一张小凳踢过来：「我就知道你不会赶时间。」' },
        { t:'换个钓点吧', delta:-1, reply:'「也行。」他站起来，拍了拍裤子上的沙，没再说风的事。' }
      ] },
    { h:4, title:'归港之鱼', place:'海岸', cond:{ fish:5 },
      lines:[
        { who:'npc', text:'老周说有种鱼，出海多远都会游回原来那块礁石。' },
        { who:'npc', text:'我一直不信。要是没人等，回去干嘛呢。' }
      ],
      choices:[
        { t:'那块礁石就是理由', delta:3, reply:'他愣了半天，忽然笑出声：「你这话说得比老周还像渔夫。」' },
        { t:'鱼只是认路', delta:0, reply:'「也许吧。」他把线抛得更远了一点。' }
      ] },
    { h:6, title:'雨天的岸边', place:'河湾', cond:{ weather:'rain' },
      lines:[
        { who:'📜', text:'雨把水面砸得全是圈。他没打伞，也没收竿。' },
        { who:'npc', text:'我爸走那年也是这样的雨。船开了，我就一直站在这儿。' },
        { who:'npc', text:'后来就……习惯了站着。' }
      ],
      choices:[
        { t:'我陪你站到雨停', delta:3, reply:'他没看你，只把伞往你那边推了一半：「别感冒，我可不会照顾人。」' },
        { t:'雨大，先回去吧', delta:-1, reply:'「你先走。」他笑了笑，「我再等一会儿。」' }
      ] },
    { h:8, title:'你不问我为什么吗', place:'海岸', cond:{ minDay:16 },
      lines:[
        { who:'npc', text:'所有人都问我什么时候出海。就你不问。' },
        { who:'npc', text:'……是不是你早就看出来了，我怕的不是海。' }
      ],
      choices:[
        { t:'你回来的时候，我在这儿', delta:3, reply:'他很久没说话，最后把鱼竿靠在肩上：「那我可真去了啊。」' },
        { t:'怕什么说出来就好了', delta:1, reply:'「说出来就得更认真了。」他低头笑了一下。' }
      ] },
    { h:10, title:'出一次海', place:'海岸', cond:{},
      lines:[
        { who:'📜', text:'他真出了趟海，只到看得见灯塔的地方。回来时鞋还是湿的，鱼篓还是空的。' },
        { who:'npc', text:'我一路都在想，岸上那盏灯会不会亮着。' },
        { who:'npc', text:'亮着。所以我掉头了。' }
      ],
      choices:[
        { t:'以后每次都亮着', delta:3, reply:'他把湿漉漉的手在衣角擦了又擦，才敢碰你：「说定了。」' },
        { t:'下次带我一起', delta:2, reply:'「下次」两个字他重复了好几遍，像在攒着。' }
      ] }
  ],
  confess:{ title:'不再一个人收竿', lines:[
    { who:'npc', text:'我不问你要不要跟我走。' },
    { who:'npc', text:'我就想每天收竿的时候，旁边有个人。行不行？' }
  ] },
  married:[ '今天风向好，我早点回。', '给你留了条最大的，别问在哪。', '灯我点上了，看得见吧？' ]
},
{
  id:'li', name:'唐梨', emoji:'🍰', color:'#d9818b', place:'面包房',
  role:'镇上面包房的老板，谁都照顾，唯独不照顾自己', arc:'她第一次说出「我想要什么」，而不是「你要什么」。',
  bio:'围裙上永远有面粉，记得全镇每个人的口味，却答不上来自己爱吃什么。',
  loves:['cake','prod_honey','drink_pumpkin','bouquet'],
  likes:['crop_pumpkin','crop_corn','prod_egg','tea'],
  dislikes:['junk_can','ore_iron','coal'],
  events:[
    { h:2, title:'第一炉面包', place:'面包房', cond:{},
      lines:[
        { who:'npc', text:'刚出炉的，你先拿。别烫着，我给你包了两层。' },
        { who:'📜', text:'她自己那一份，放在最里面凉了很久。' }
      ],
      choices:[
        { t:'掰一半塞回她手里', delta:2, reply:'她慌忙接住：「哎、我不用——」最后还是小口咬了。' },
        { t:'真香，明天还来', delta:1, reply:'「来呀。」她笑得眼睛弯起来，把最后一点面粉擦掉。' }
      ] },
    { h:4, title:'给别人的，给自己的', place:'面包房', cond:{},
      lines:[
        { who:'npc', text:'刘易斯少糖，克林特要硬的，冈纳不吃坚果……我都记着呢。' },
        { who:'npc', text:'……你爱吃什么来着？我居然想不起来了。' }
      ],
      choices:[
        { t:'那今天做你爱吃的，你想想', delta:3, reply:'她愣在原地，半天才小声说：「我得……想一会儿。」' },
        { t:'我什么都行', delta:-1, reply:'「那我照旧。」她转身去揉面，没再问。' }
      ] },
    { h:6, title:'打翻的面粉', place:'面包房', cond:{ festival:true },
      lines:[
        { who:'📜', text:'节日订单堆到屋顶，一袋面粉「啪」地摔在地上，白了一片。' },
        { who:'npc', text:'没事没事，我马上——' },
        { who:'npc', text:'……对不起，我好像有点站不住。' }
      ],
      choices:[
        { t:'把她按到椅子上，剩下我来', delta:3, reply:'她第一次没争，坐着看你收拾，眼眶红了一点：「就这一次。」' },
        { t:'先歇十分钟吧', delta:1, reply:'「十分钟就好。」她真的数着时间，一秒不多。' }
      ] },
    { h:8, title:'许一个愿望', place:'山顶', cond:{ minDay:14 },
      lines:[
        { who:'npc', text:'我许愿从来都是「希望大家平安」。今年想换个。' },
        { who:'npc', text:'可是真要说我想要什么……我说不出口。' }
      ],
      choices:[
        { t:'那我替你猜：有人陪你吃第一炉', delta:3, reply:'她猛地抬头，脸一下红透：「……你怎么知道。」' },
        { t:'慢慢想，不急', delta:1, reply:'「嗯。」她把愿望纸条折得很小，攥在手心。' }
      ] },
    { h:10, title:'清晨的两个人', place:'面包房', cond:{},
      lines:[
        { who:'📜', text:'天没亮，烤箱已经暖了。案板上摆着两副手套，一大一小。' },
        { who:'npc', text:'我今天没做少糖的、也没做硬的。' },
        { who:'npc', text:'就做了我想吃的那种。你……陪我吃吗？' }
      ],
      choices:[
        { t:'每天都陪', delta:3, reply:'她把小手套推给你：「那这副就放这儿了，不收。」' },
        { t:'先尝一口', delta:1, reply:'「慢慢吃。」她托着腮看你，「我等得起。」' }
      ] }
  ],
  confess:{ title:'第一炉留给你', lines:[
    { who:'npc', text:'我学会许愿了。' },
    { who:'npc', text:'往后每一炉的第一个，都不卖，留给你。这样算不算……说清楚了？' }
  ] },
  married:[ '早饭好了，先别看农场。', '今天我给自己也做了一份。', '手套还在老地方，别找了。' ]
},
{
  id:'lu', name:'白露', emoji:'🌙', color:'#8d7fc4', place:'夜里的山顶',
  role:'只在夜里出现的占卜师', arc:'她说看得见所有人的未来，唯独看不见自己的；最后把「预言」改成了「约定」。',
  bio:'摊子上一盏蓝灯，说话像在念别人的句子。白天从没人见过她。',
  loves:['gem_diamond','relic_star','crop_star','star_candy'],
  likes:['quartz','gem_amethyst','drink_star','flower_spring'],
  dislikes:['junk_weed','junk_can','coal'],
  events:[
    { h:2, title:'夜里的摊位', place:'山顶', cond:{ minDay:10 },
      lines:[
        { who:'📜', text:'蓝灯在风里晃。她没抬头，先把牌收拢了。' },
        { who:'npc', text:'这个时辰上山的人，通常都带着一个问题。' },
        { who:'npc', text:'你的我看见了……但今晚不说。' }
      ],
      choices:[
        { t:'那我明天再来听', delta:2, reply:'她终于抬眼：「明天……好。我会在。」' },
        { t:'现在说也不迟', delta:-1, reply:'她把灯调暗了一点：「太早了，你会不信。」' }
      ] },
    { h:4, title:'不给自己的预言', place:'山顶', cond:{ weather:'rain' },
      lines:[
        { who:'npc', text:'我替镇上每个人看过。谁会走，谁会留，谁会在第几年回来。' },
        { who:'npc', text:'轮到自己，牌面永远是空的。' }
      ],
      choices:[
        { t:'空的才好，能自己写', delta:3, reply:'她盯着牌看了很久：「……你倒是第一个不觉得可惜的人。」' },
        { t:'总会看得见的', delta:0, reply:'「也许。」她把牌扣回去，没再翻。' }
      ] },
    { h:6, title:'星夜节', place:'山顶', cond:{ festival:true },
      lines:[
        { who:'📜', text:'满山都是灯，只有她那盏是蓝的。' },
        { who:'npc', text:'我以前最怕今晚。人人都来问明年，没人问我今晚冷不冷。' }
      ],
      choices:[
        { t:'那我问问：冷不冷？', delta:3, reply:'她怔住，随后把披风往你那边拢了一角：「……有点。现在不了。」' },
        { t:'要不要去人多那边', delta:-1, reply:'「你去吧。」她把蓝灯又调暗了些。' }
      ] },
    { h:8, title:'如果明天不下雨', place:'山顶', cond:{},
      lines:[
        { who:'npc', text:'我从不说「如果」。我们这行，说出口就该是定数。' },
        { who:'npc', text:'可我最近总在想……如果明天不下雨，你会不会还上来。' }
      ],
      choices:[
        { t:'下刀子也上来', delta:3, reply:'她笑出了声，第一次不像在念别人的句子：「那我这句就不改了。」' },
        { t:'看天气吧', delta:-2, reply:'「嗯。」她把牌收进盒子，「那还是别说死的好。」' }
      ] },
    { h:10, title:'把预言改成约定', place:'山顶', cond:{},
      lines:[
        { who:'📜', text:'蓝灯旁边多了一盏小的，是她自己扎的。' },
        { who:'npc', text:'我把摊子收了。往后不算别人的命了。' },
        { who:'npc', text:'我只跟你约：每个有星星的晚上，都在这儿。' }
      ],
      choices:[
        { t:'阴天也算数', delta:3, reply:'她把两盏灯并在一起：「那就不看天了，看你。」' },
        { t:'有星星就来', delta:2, reply:'「够用了。」她轻声说，「比我原先敢要的多得多。」' }
      ] }
  ],
  confess:{ title:'不再看牌', lines:[
    { who:'npc', text:'我最后一次替自己看，牌还是空的。' },
    { who:'npc', text:'这回我不觉得可惜了——空的那格，留给你填。' }
  ] },
  married:[ '今晚有星星，灯我点好了。', '我不再算明天了。', '阴天也上来啦，真好。' ]
}
];

/* 修正：白露 6 心事件里有一个手滑写错的选项 key，统一兜底 */
DATA.ROMANCE.forEach(r => r.events.forEach(e => {
  (e.choices || []).forEach(c => { if (typeof c.delta !== 'number') c.delta = 0; });
}));

DATA.npcById = id => DATA.NPCS.find(n => n.id === id) || DATA.ROMANCE.find(n => n.id === id) || null;
DATA.allNpcs = () => DATA.NPCS.concat(DATA.ROMANCE);

/* =========================================================
   三、宠物
   ========================================================= */
DATA.PET_SKILLS = [
  { id:'gather', name:'采集', emoji:'🧺', desc:'每级产出数量 +1' },
  { id:'luck',   name:'灵性', emoji:'🍀', desc:'每级稀有额外产出概率 +8%' },
  { id:'speed',  name:'勤快', emoji:'⚡', desc:'每级产出间隔 -6%' },
  { id:'fetch',  name:'寻回', emoji:'🎒', desc:'每级派遣收益 +15%' }
];

DATA.PETS = [
  { id:'cat_ginger', name:'橘座',   emoji:'🐈',   rarity:1, source:'adopt', cost:30,  minutes:12, prod:'prod_egg',      coins:5,  desc:'一来就霸占了最暖的那块地砖。', like:'fish_brook_minnow' },
  { id:'cat_black',  name:'夜蹄',   emoji:'🐈‍⬛', rarity:2, source:'adopt', cost:80,  minutes:10, prod:'prod_feather',  coins:8,  desc:'只在夜里有影子，白天总装作不认识你。', like:'fish_river_trout' },
  { id:'cat_white',  name:'雪团',   emoji:'🐱',   rarity:3, source:'egg',   cost:0,   minutes:9,  prod:'prod_wool',     coins:12, desc:'毛比新雪还白，掉毛量也惊人。', like:'prod_milk' },
  { id:'dog_shiba',  name:'柴豆',   emoji:'🐕',   rarity:1, source:'adopt', cost:40,  minutes:12, prod:'prod_bone',     coins:5,  desc:'每天准时在门口等你，从不多等一分钟。', like:'prod_egg' },
  { id:'dog_corgi',  name:'短腿',   emoji:'🐶',   rarity:2, source:'quest', cost:0,   minutes:10, prod:'prod_egg',      coins:9,  desc:'跑得很快，只是腿不太同意。', like:'cake' },
  { id:'dog_husky',  name:'雪橇',   emoji:'🐺',   rarity:3, source:'egg',   cost:0,   minutes:9,  prod:'ore_iron',      coins:12, desc:'从矿洞跟回来的，力气大得能拖走半车石头。', like:'fish_sea_bass' },
  { id:'rabbit',     name:'团绒',   emoji:'🐰',   rarity:2, source:'adopt', cost:70,  minutes:8,  prod:'crop_parsnip',  coins:8,  desc:'会把你刚种下的萝卜又刨出来。', like:'crop_parsnip' },
  { id:'rabbit_moon',name:'月兔',   emoji:'🐇',   rarity:4, source:'festival', cost:0, minutes:6, prod:'quartz',        coins:20, desc:'只在星夜节前后露面，据说它踩过的土会发光。', like:'crop_star' },
  { id:'bird',       name:'豆雀',   emoji:'🐦',   rarity:1, source:'fish',  cost:0,   minutes:12, prod:'crop_parsnip',  coins:4,  desc:'钓上来的一团湿羽毛，晾干后就不肯走了。', like:'fish_brook_minnow' },
  { id:'bird_owl',   name:'书鸮',   emoji:'🦉',   rarity:3, source:'story', cost:0,   minutes:8,  prod:'relic_scroll',  coins:14, desc:'在图书馆阁楼住了很久，会叼走书签。', like:'book' },
  { id:'fox',        name:'火尾',   emoji:'🦊',   rarity:3, source:'mine',  cost:0,   minutes:7,  prod:'prod_mushroom', coins:14, desc:'深层矿脉里跟出来的，尾巴扫过的地方会暖。', like:'drink_tomato' },
  { id:'dragon',     name:'星鳞',   emoji:'🐲',   rarity:5, source:'legend',cost:0,   minutes:5,  prod:'gem_diamond',   coins:40, desc:'传说里替山谷守着星辉的那一只，很小，很老。', like:'crop_star' }
];
DATA.petById = id => DATA.PETS.find(p => p.id === id) || null;

DATA.PET_SHOP = [
  { id:'feed',   name:'一把饲料',   emoji:'🥣', cost:2,   desc:'喂食：饱食 +30、亲密 +3（免费，直接扣爪印币）', kind:'action' },
  { id:'toy',    name:'绒线球',     emoji:'🧶', cost:15,  desc:'玩耍：心情 +25、经验 +8', kind:'action' },
  { id:'train',  name:'训练课',     emoji:'🎓', cost:10,  desc:'随机提升一项技能 1 级', kind:'action' },
  { id:'egg_c',  name:'普通蛋',     emoji:'🥚', cost:60,  desc:'孵 3 分钟，出 1~2 星宠物', kind:'egg', tier:1 },
  { id:'egg_r',  name:'花纹蛋',     emoji:'🪺', cost:150, desc:'孵 5 分钟，出 2~4 星宠物', kind:'egg', tier:2 },
  { id:'egg_l',  name:'星纹蛋',     emoji:'🌟', cost:400, desc:'孵 8 分钟，有机会出传说伙伴', kind:'egg', tier:3 },
  { id:'house',  name:'扩建小屋',   emoji:'🏠', cost:120, desc:'同时饲养上限 +2（最高 9 只）', kind:'house' },
  { id:'exchange',name:'金币换爪印', emoji:'💱', cost:100, desc:'100🪙 → 10🐾，每天最多 3 次', kind:'exchange' }
];

DATA.PET_SHOW = { interval:10, rewards:[ {rank:1, coins:300}, {rank:2, coins:180}, {rank:3, coins:100} ] };

/* =========================================================
   四、钓鱼
   ========================================================= */
DATA.FISHING_SPOTS = [
  { id:'brook',    name:'溪流',   emoji:'🏞️', cost:4,  unlock:null,        desc:'水浅，鱼小，但从不空手' },
  { id:'river',    name:'河湾',   emoji:'🌊', cost:6,  unlock:'ch:2',      desc:'雨后鱼口最好，也有河蟹' },
  { id:'sea',      name:'海岸',   emoji:'🏖️', cost:9,  unlock:'expand:2',  desc:'海鱼价高，风大时难收竿' },
  { id:'starlake', name:'星夜湖', emoji:'✨', cost:14, unlock:'ch:8',      desc:'只在夜里开口，传说住着归港之鲸' }
];

DATA.FISH = [
  { id:'fish_brook_minnow', name:'溪小鱼', emoji:'🐟', rarity:1, sell:28,   diff:1, spots:['brook'], seasons:[0,1,2,3], weather:'any',  time:'any',   size:[5,14],  desc:'小到不好意思称它为一「条」。' },
  { id:'fish_brook_trout',  name:'溪鳟',   emoji:'🐟', rarity:1, sell:55,   diff:1, spots:['brook','river'], seasons:[0,3], weather:'any', time:'day', size:[12,30], desc:'喜欢凉水，春天最肥。' },
  { id:'fish_brook_shrimp', name:'溪虾',   emoji:'🦐', rarity:1, sell:40,   diff:1, spots:['brook'], seasons:[0,1], weather:'rain', time:'any', size:[3,9], desc:'下雨才肯从石头缝里出来。' },
  { id:'fish_brook_loach',  name:'泥鳅',   emoji:'🐍', rarity:2, sell:90,   diff:2, spots:['brook','river'], seasons:[1,2], weather:'rain', time:'night', size:[10,26], desc:'滑得像一句没说完的话。' },
  { id:'fish_brook_carp',   name:'春鲤',   emoji:'🐠', rarity:2, sell:130,  diff:2, spots:['brook'], seasons:[0], weather:'sun', time:'day', size:[22,48], desc:'花朝前后的溪流里才有。' },
  { id:'fish_brook_king',   name:'溪王·银线',emoji:'👑', rarity:5, sell:1200,diff:5, spots:['brook'], seasons:[0], weather:'rain', time:'night', size:[55,92], legend:true, desc:'老周钓了三十年，只见过两回。' },

  { id:'fish_river_perch',  name:'河鲈',   emoji:'🐟', rarity:1, sell:70,   diff:2, spots:['river'], seasons:[0,1,2,3], weather:'any', time:'any', size:[15,38], desc:'河湾最常见的一口。' },
  { id:'fish_river_trout',  name:'虹鳟',   emoji:'🐟', rarity:2, sell:160,  diff:2, spots:['river','starlake'], seasons:[0,2], weather:'rain', time:'any', size:[24,55], desc:'侧身有一道雨后的虹。' },
  { id:'fish_river_catfish',name:'河鲶',   emoji:'🐋', rarity:2, sell:190,  diff:3, spots:['river'], seasons:[1], weather:'rain', time:'night', size:[35,80], desc:'夏夜最沉的一竿。' },
  { id:'fish_river_crab',   name:'河蟹',   emoji:'🦀', rarity:2, sell:210,  diff:3, spots:['river'], seasons:[2], weather:'any', time:'night', size:[8,20], desc:'夹住鱼钩就不松，得连它一起拎上来。' },
  { id:'fish_river_eel',    name:'青鳗',   emoji:'🐍', rarity:3, sell:340,  diff:4, spots:['river','sea'], seasons:[2,3], weather:'rain', time:'night', size:[40,90], desc:'雨天会顺流游到很浅的地方。' },
  { id:'fish_river_king',   name:'河王·旧灯',emoji:'👑', rarity:5, sell:2200,diff:5, spots:['river'], seasons:[2], weather:'rain', time:'night', size:[70,120], legend:true, desc:'传说它背上有一盏不会灭的灯。' },

  { id:'fish_sardine',  name:'沙丁鱼', emoji:'🐟', rarity:1, sell:85,   diff:2, spots:['sea'], seasons:[1,2], weather:'sun', time:'day', size:[10,22], desc:'一来就是一群，桶也跟着晃。' },
  { id:'fish_mackerel', name:'鲭鱼',   emoji:'🐟', rarity:1, sell:110,  diff:2, spots:['sea'], seasons:[0,1], weather:'any', time:'day', size:[18,40], desc:'银亮亮的，得趁新鲜卖。' },
  { id:'fish_sea_bass', name:'海鲈',   emoji:'🐟', rarity:2, sell:260,  diff:3, spots:['sea'], seasons:[0,3], weather:'any', time:'any', size:[30,70], desc:'阿澈说，钓到它那天值得多坐一会儿。' },
  { id:'fish_squid',    name:'鱿鱼',   emoji:'🦑', rarity:2, sell:240,  diff:3, spots:['sea'], seasons:[2,3], weather:'any', time:'night', size:[20,50], desc:'上岸之后还会喷你一手墨。' },
  { id:'fish_octopus',  name:'章鱼',   emoji:'🐙', rarity:3, sell:480,  diff:4, spots:['sea'], seasons:[1], weather:'sun', time:'night', size:[25,60], desc:'八条腿各怀心思。' },
  { id:'fish_pearl',    name:'珍珠贝', emoji:'🦪', rarity:3, sell:620,  diff:4, spots:['sea'], seasons:[3], weather:'any', time:'any', size:[8,18], desc:'撬开常有惊喜，馆长很想要。' },
  { id:'fish_seahorse', name:'海马',   emoji:'🐡', rarity:3, sell:540,  diff:4, spots:['sea'], seasons:[1,2], weather:'sun', time:'day', size:[6,16], desc:'小得能放进信封，米娜不让卖。' },
  { id:'fish_sea_king', name:'海王·归港',emoji:'👑', rarity:5, sell:3600,diff:5, spots:['sea'], seasons:[1], weather:'sun', time:'night', size:[90,160], legend:true, desc:'阿澈讲了七年的那条，真的存在。' },

  { id:'fish_star',     name:'星纹鱼', emoji:'✨', rarity:3, sell:760,  diff:4, spots:['starlake'], seasons:[0,1,2,3], weather:'any', time:'night', size:[15,40], desc:'鳞片会映出当天没有的星座。' },
  { id:'fish_mooncarp', name:'月鲤',   emoji:'🌙', rarity:4, sell:1400, diff:5, spots:['starlake'], seasons:[2,3], weather:'sun', time:'night', size:[35,80], desc:'只在湖面能照出月亮时咬钩。' },
  { id:'fish_lantern',  name:'灯笼鱼', emoji:'🏮', rarity:4, sell:1800, diff:5, spots:['starlake','sea'], seasons:[3], weather:'rain', time:'night', size:[20,55], desc:'自己带灯，所以从不迷路。' },
  { id:'fish_whale',    name:'归港之鲸', emoji:'🐳', rarity:5, sell:8800, diff:5, spots:['starlake'], seasons:[3], weather:'rain', time:'night', size:[160,300], legend:true, desc:'山谷最老的传说。钓到它的人，据说再也不会一个人收竿。' }
];
DATA.fishById = id => DATA.FISH.find(f => f.id === id) || null;

DATA.TACKLE = {
  rods:[
    { id:'rod_wood', name:'木钓竿', emoji:'🎣', w:18, rare:0,    desc:'老周借你的，够用' },
    { id:'rod_iron', name:'铁制钓竿', emoji:'🪝', w:26, rare:0.05, cost:{ coins:600, items:{ bar_iron:2, wood:6 } }, desc:'命中区 +8' },
    { id:'rod_gold', name:'星纹钓竿', emoji:'✨', w:34, rare:0.12, cost:{ coins:2400, items:{ bar_gold:1, quartz:3 } }, desc:'命中区 +16，稀有鱼更多' }
  ],
  baits:[
    { id:'bait_basic', name:'普通鱼饵', emoji:'🪱', rare:0.05, price:20,  desc:'稀有鱼概率 +5%' },
    { id:'bait_shiny', name:'亮片饵',   emoji:'💫', rare:0.12, price:60,  desc:'稀有鱼概率 +12%' },
    { id:'bait_star',  name:'星屑饵',   emoji:'🌟', rare:0.25, price:180, desc:'传说鱼才有机会看它一眼' }
  ]
};
DATA.rodById = id => DATA.TACKLE.rods.find(r => r.id === id) || DATA.TACKLE.rods[0];

/* =========================================================
   五、每日委托 / 成就 / 支线收集包
   ========================================================= */
DATA.QUESTS = [
  { id:'q_harvest', type:'harvest', target:4,  coins:120, petCoins:15, text:'收获 4 次作物' },
  { id:'q_mine',    type:'mine',    target:3,  coins:140, petCoins:18, text:'下矿 3 趟' },
  { id:'q_fish',    type:'fish',    target:3,  coins:160, petCoins:20, text:'钓上 3 条鱼' },
  { id:'q_gift',    type:'gift',    target:2,  coins:100, petCoins:22, text:'送出 2 份礼物' },
  { id:'q_feed',    type:'petFeed', target:2,  coins:80,  petCoins:25, text:'喂宠物 2 次' },
  { id:'q_brew',    type:'brew',    target:1,  coins:180, petCoins:20, text:'酿出 1 桶酒' },
  { id:'q_sell',    type:'sell',    target:5,  coins:150, petCoins:16, text:'卖出 5 件东西' },
  { id:'q_pomo',    type:'pomodoro',target:1,  coins:200, petCoins:30, text:'完成 1 个番茄钟' },
  { id:'q_date',    type:'date',    target:1,  coins:180, petCoins:30, text:'约会 1 次' },
  { id:'q_pet',     type:'petCollect',target:2,coins:100, petCoins:35, text:'收 2 次宠物产出' }
];

DATA.ACHIEVEMENTS = [
  { id:'a_first_fish', name:'第一竿',   emoji:'🎣', desc:'钓上第一条鱼', check:s=>s.world.stats.fish>=1, reward:{petCoins:20} },
  { id:'a_fish10',     name:'识水性',   emoji:'🐟', desc:'钓上 10 条鱼', check:s=>s.world.stats.fish>=10, reward:{petCoins:60, coins:300} },
  { id:'a_all_spots',  name:'四处下竿', emoji:'🗺️', desc:'在四个钓点各钓一次', check:s=>{const f=s.world.fishingSpots||{};return ['brook','river','sea','starlake'].every(x=>f[x]);}, reward:{coins:600, petCoins:80} },
  { id:'a_perfect5',   name:'稳准狠',   emoji:'🎯', desc:'5 次完美收竿', check:s=>s.world.stats.perfect>=5, reward:{petCoins:50} },
  { id:'a_legend',     name:'传说之竿', emoji:'👑', desc:'钓上一条鱼王', check:s=>Object.keys(s.world.fish||{}).some(k=>{const f=DATA.fishById(k);return f&&f.legend;}), reward:{coins:2000, petCoins:200} },
  { id:'a_pet1',       name:'有新成员', emoji:'🐾', desc:'领养第一只宠物', check:s=>Object.keys(s.world.pets||{}).length>=1, reward:{petCoins:30} },
  { id:'a_pet5',       name:'一屋子',   emoji:'🏠', desc:'同时养 5 只宠物', check:s=>Object.keys(s.world.pets||{}).length>=5, reward:{petCoins:120} },
  { id:'a_petlv5',     name:'老搭档',   emoji:'🎓', desc:'一只宠物练到 Lv.5', check:s=>Object.values(s.world.pets||{}).some(p=>p.lv>=5), reward:{coins:500, petCoins:100} },
  { id:'a_show',       name:'冠军',     emoji:'🏆', desc:'宠物秀拿过第一名', check:s=>(s.world.petShow||{}).best>=1, reward:{coins:800, petCoins:150} },
  { id:'a_heart4',     name:'有点在意', emoji:'💛', desc:'有人到 4 颗心', check:s=>Object.values(s.world.romance||{}).some(r=>r.hearts>=4), reward:{petCoins:40} },
  { id:'a_heart10',    name:'十颗心',   emoji:'💖', desc:'有人到 10 颗心', check:s=>Object.values(s.world.romance||{}).some(r=>r.hearts>=10), reward:{coins:1000, petCoins:100} },
  { id:'a_partner',    name:'山谷的家', emoji:'💍', desc:'结为伴侣', check:s=>!!s.world.partner, reward:{coins:2000, petCoins:200} },
  { id:'a_date5',      name:'常常见面', emoji:'🌇', desc:'约会 5 次', check:s=>s.world.stats.date>=5, reward:{petCoins:60} },
  { id:'a_diary',      name:'故事讲完', emoji:'📖', desc:'主线全章完成', check:s=>s.world.ending, reward:{coins:3000, petCoins:300} },
  { id:'a_collect',    name:'藏家',     emoji:'🏛️', desc:'图鉴发现 30 件', check:s=>Object.keys((s.world.collection||{}).found||{}).length>=30, reward:{coins:1200, petCoins:150} }
];

/* 支线收集包：不影响主线 6 包的线性顺序，可任意顺序完成 */
DATA.SIDE_BUNDLES = [
  { id:'river2', name:'河川献祭包', emoji:'🐟', desc:'水里的东西也该有一格',
    need:{ fish_river_perch:1, fish_brook_trout:1, fish_sardine:1 },
    reward:{ coins:900, petCoins:120, items:{ egg_r:1 }, toast:'河湾送来一枚花纹蛋' } },
  { id:'warm', name:'温暖献祭包', emoji:'🧶', desc:'毛茸茸的那部分山谷',
    need:{ prod_wool:2, prod_egg:2, prod_mushroom:1 },
    reward:{ coins:1200, petCoins:200, items:{ egg_l:1 }, toast:'得到了星纹蛋' } },
  { id:'heart', name:'心意献祭包', emoji:'💐', desc:'把没说出口的话摆出来',
    need:{ bouquet:1, cake:1, shell:1 },
    reward:{ coins:1600, petCoins:260, items:{ star_candy:2 }, toast:'广场的钟响了一下' } }
];

/* =========================================================
   六、追加物品（统一进 ITEM_LIST，图鉴总数自动重算）
   ========================================================= */
const NEW_ITEMS = [
  // 宠物产出
  { id:'prod_egg',      name:'暖蛋',     emoji:'🥚', kind:'petprod', sell:32,  rarity:1, desc:'还带着体温，唐梨说做蛋糕最好。' },
  { id:'prod_wool',     name:'软毛',     emoji:'🧶', kind:'petprod', sell:48,  rarity:1, desc:'米娜会把它纺成线。' },
  { id:'prod_feather',  name:'夜羽',     emoji:'🪶', kind:'petprod', sell:65,  rarity:2, desc:'在灯下会泛一点蓝。' },
  { id:'prod_bone',     name:'磨牙骨',   emoji:'🦴', kind:'petprod', sell:22,  rarity:1, desc:'柴豆藏了三天又叼回来给你。' },
  { id:'prod_milk',     name:'鲜奶',     emoji:'🥛', kind:'petprod', sell:40,  rarity:1, desc:'清晨的第一份。' },
  { id:'prod_mushroom', name:'火尾菇',   emoji:'🍄', kind:'petprod', sell:88,  rarity:2, desc:'只在暖过的土里长。' },
  { id:'prod_honey',    name:'花田蜜',   emoji:'🍯', kind:'petprod', sell:110, rarity:2, desc:'林葵每年只留两罐。' },
  // 蛋 / 消耗品
  { id:'egg_c', name:'普通蛋', emoji:'🥚', kind:'egg', sell:0, rarity:1, desc:'孵一会儿看看。' },
  { id:'egg_r', name:'花纹蛋', emoji:'🪺', kind:'egg', sell:0, rarity:2, desc:'壳上有没见过的花纹。' },
  { id:'egg_l', name:'星纹蛋', emoji:'🌟', kind:'egg', sell:0, rarity:4, desc:'凑近能听见很轻的呼吸。' },
  { id:'pet_toy', name:'绒线球', emoji:'🧶', kind:'toy', sell:0, rarity:1, desc:'没有一只猫能拒绝。' },
  { id:'pet_feed',name:'饲料',   emoji:'🥣', kind:'feed', sell:0, rarity:1, desc:'宠物小屋的日常口粮。' },
  // 感情相关
  { id:'bouquet',    name:'山谷花束', emoji:'💐', kind:'gift', sell:0, rarity:2, desc:'8 心之后，只有它能让关系再往前一步。' },
  { id:'ring',       name:'星纹戒指', emoji:'💍', kind:'gift', sell:0, rarity:4, desc:'克林特打的，全山谷只有一枚。' },
  { id:'flower_spring',name:'春野花', emoji:'🌷', kind:'gift', sell:24,  rarity:1, desc:'花田第一朵，林葵会记得谁摘的。' },
  { id:'cake',       name:'第一炉蛋糕', emoji:'🍰', kind:'gift', sell:60,  rarity:1, desc:'唐梨不肯卖，只送。' },
  { id:'tea',        name:'夜读茶',   emoji:'🍵', kind:'gift', sell:35,  rarity:1, desc:'图书馆闭馆后的味道。' },
  { id:'book',       name:'旧诗册',   emoji:'📖', kind:'gift', sell:70,  rarity:2, desc:'扉页空着，像在等人写。' },
  { id:'shell',      name:'海螺',     emoji:'🐚', kind:'gift', sell:45,  rarity:1, desc:'贴着耳朵能听见很远的浪。' },
  { id:'star_candy', name:'星糖',     emoji:'🍬', kind:'gift', sell:120, rarity:3, desc:'白露说，吃了会做很准的梦。' },
  // 渔具
  { id:'bait_basic', name:'普通鱼饵', emoji:'🪱', kind:'bait', sell:10, rarity:1, desc:'稀有鱼概率 +5%。' },
  { id:'bait_shiny', name:'亮片饵',   emoji:'💫', kind:'bait', sell:30, rarity:2, desc:'稀有鱼概率 +12%。' },
  { id:'bait_star',  name:'星屑饵',   emoji:'🌟', kind:'bait', sell:90, rarity:3, desc:'传说鱼才肯看它一眼。' },
  { id:'rod_iron',   name:'铁制钓竿', emoji:'🪝', kind:'rod', sell:0, rarity:2, desc:'命中区更宽。' },
  { id:'rod_gold',   name:'星纹钓竿', emoji:'✨', kind:'rod', sell:0, rarity:4, desc:'老周看了都想借去用一天。' },
  // 钓上来的杂物
  { id:'junk_weed',  name:'水草',     emoji:'🌿', kind:'junk', sell:4,  rarity:1, desc:'米娜说兔子挺爱吃。' },
  { id:'junk_can',   name:'空罐子',   emoji:'🥫', kind:'junk', sell:6,  rarity:1, desc:'洗干净还能换两个爪印币。' },
  { id:'junk_boot',  name:'旧靴子',   emoji:'🥾', kind:'junk', sell:8,  rarity:1, desc:'里头居然没有鱼。' }
];
NEW_ITEMS.forEach(it => ITEM_LIST.push(it));

// 鱼与宠物也进图鉴（用各自的源表生成，避免两处维护）
DATA.FISH.forEach(f => ITEM_LIST.push({
  id:f.id, name:f.name, emoji:f.emoji, kind:'fish', sell:f.sell, rarity:f.rarity,
  collect:'fish', desc:f.desc
}));
DATA.PETS.forEach(p => ITEM_LIST.push({
  id:'pet_' + p.id, name:p.name, emoji:p.emoji, kind:'pet', sell:0, rarity:p.rarity,
  collect:'pet', desc:p.desc
}));

/* =========================================================
   七、婚后纪念日剧情（亲密度 30 / 60 / 100 各一段）
   ========================================================= */
DATA.BOND_SCENES = {
  kui:[
    { at:30, title:'两把铲子', lines:[
      { who:'npc', text:'花田门口现在有两把铲子了。我一开始还总把你的收进屋里。' },
      { who:'npc', text:'后来想想，就让它靠在门边吧，反正你明天还要来。' } ] },
    { at:60, title:'账本的新一行', lines:[
      { who:'npc', text:'我把母亲的账本翻到最后一页，写了今年第一笔黑的。' },
      { who:'npc', text:'后面还有好多空行。够我们慢慢写了。' } ] },
    { at:100, title:'不必再问', lines:[
      { who:'npc', text:'我现在不问「你会不会留下」了。' },
      { who:'npc', text:'你在这儿，这就是全部答案。' } ] }
  ],
  lan:[
    { at:30, title:'两副手套', lines:[
      { who:'npc', text:'工具柜里多了一副手套，我嘴上说顺手买的。' },
      { who:'npc', text:'……别拆穿我。' } ] },
    { at:60, title:'回信', lines:[
      { who:'npc', text:'我给城里又写了封，说水车转得挺好，铺子也开着。' },
      { who:'npc', text:'这次没写「暂时」。' } ] },
    { at:100, title:'不退货', lines:[
      { who:'npc', text:'这回我不留退路、也不留备用零件了。' },
      { who:'npc', text:'坏了就一起修，反正你在。' } ] }
  ],
  yan:[
    { at:30, title:'两盏灯', lines:[
      { who:'npc', text:'闭馆以后，我现在只关到倒数第二盏。' },
      { who:'npc', text:'最后那盏……留给你找书。' } ] },
    { at:60, title:'续卷', lines:[
      { who:'npc', text:'那本山谷志出了续卷。扉页还是那行字。' },
      { who:'npc', text:'只是「我们」后面，多了一个逗号。' } ] },
    { at:100, title:'不写「完」', lines:[
      { who:'npc', text:'编辑催我收尾，我没答应。' },
      { who:'npc', text:'有些书本来就不该有最后一页。' } ] }
  ],
  che:[
    { at:30, title:'两张小凳', lines:[
      { who:'npc', text:'岸边那张凳子我修了修，又添了一张。' },
      { who:'npc', text:'风还是那个风，就是不用一个人坐着了。' } ] },
    { at:60, title:'灯塔', lines:[
      { who:'npc', text:'我出海那回，看见灯塔就掉头了。' },
      { who:'npc', text:'其实不是灯亮着，是我知道你在点灯。' } ] },
    { at:100, title:'一起收竿', lines:[
      { who:'npc', text:'鱼篓还是常常空的。' },
      { who:'npc', text:'但收竿的时候旁边有人，这就够了。' } ] }
  ],
  li:[
    { at:30, title:'两副手套', lines:[
      { who:'npc', text:'案板上那副小手套，我每天都会摆回原处。' },
      { who:'npc', text:'哪怕你那天没来。' } ] },
    { at:60, title:'许愿的纸条', lines:[
      { who:'npc', text:'我把那张愿望纸条夹进账本了。' },
      { who:'npc', text:'上面写的是「每天都有人陪我吃第一炉」。实现了。' } ] },
    { at:100, title:'不用再许', lines:[
      { who:'npc', text:'今年我一个愿望都没许。' },
      { who:'npc', text:'想要的都在桌上了。' } ] }
  ],
  lu:[
    { at:30, title:'两盏灯', lines:[
      { who:'npc', text:'蓝灯旁边那盏小的，我每晚都点。' },
      { who:'npc', text:'以前觉得点灯是等，现在觉得是招呼。' } ] },
    { at:60, title:'牌收起来了', lines:[
      { who:'npc', text:'牌盒我放到柜子最底层了，好久没开。' },
      { who:'npc', text:'不用算的日子，比算得准的日子好。' } ] },
    { at:100, title:'约定', lines:[
      { who:'npc', text:'我还是看不见自己的未来。' },
      { who:'npc', text:'但每个有星星的晚上，你都在。那就够了。' } ] }
  ]
};

/* =========================================================
   八、料理：把作物 / 鱼获 / 宠物产出变成体力与礼物
   ========================================================= */
DATA.RECIPES = [
  { id:'dish_stew',    name:'暖心炖菜', emoji:'🍲', input:{ crop_parsnip:1, prod_egg:1 },            stamina:28, sell:120, desc:'唐梨教的第一道，冷天最管用。' },
  { id:'dish_soup',    name:'溪鱼汤',   emoji:'🐟', input:{ fish_brook_minnow:1, junk_weed:1 },      stamina:22, sell:95,  desc:'水草也放一点，据说提鲜。' },
  { id:'dish_sandwich',name:'花田三明治',emoji:'🥪', input:{ flower_spring:1, prod_egg:1, crop_tomato:1 }, stamina:35, sell:180, desc:'林葵说花也能吃，别怕。' },
  { id:'dish_pie',     name:'南瓜派',   emoji:'🥧', input:{ crop_pumpkin:1, prod_milk:1 },           stamina:45, sell:420, desc:'丰收祭那天整个山谷都是这个味。' },
  { id:'dish_wine',    name:'温酒',     emoji:'🍶', input:{ drink_parsnip:1, prod_honey:1 },         stamina:30, sell:260, desc:'格斯说冬天该这么喝。' },
  { id:'dish_bento',   name:'河边便当', emoji:'🍱', input:{ fish_river_perch:1, crop_corn:1, prod_egg:1 }, stamina:50, sell:380, desc:'阿澈总会多装一份。' },
  { id:'dish_pudding', name:'星夜布丁', emoji:'🍮', input:{ crop_star:1, prod_milk:1, star_candy:1 },stamina:80, sell:1800,desc:'吃完整个人像被夜空洗过一遍。' },
  { id:'dish_petmeal', name:'伙伴特餐', emoji:'🥣', input:{ prod_mushroom:1, prod_egg:1 },           stamina:20, sell:110, desc:'其实人和小动物都能吃。' }
];
const DISH_ITEMS = DATA.RECIPES.map(r => ({
  id:r.id, name:r.name, emoji:r.emoji, kind:'dish', sell:r.sell, rarity:2,
  desc:r.desc + '（食用恢复 ' + r.stamina + ' 点体力）'
}));
DISH_ITEMS.forEach(it => ITEM_LIST.push(it));
DATA.recipeById = id => DATA.RECIPES.find(r => r.id === id) || null;

DATA.SKILLS.push({ id:'cooking', name:'料理', emoji:'🍳', per:4, max:10, desc:'每级料理额外产出概率 +5%' });

/* 花店礼品（送礼/求婚/支线包都要用） */
DATA.GIFT_SHOP = [
  { id:'flower_spring', price:30 }, { id:'cake',      price:80 },
  { id:'tea',           price:45 }, { id:'book',      price:90 },
  { id:'shell',         price:55 }, { id:'star_candy',price:150 },
  { id:'bouquet',       price:220 }
];

/* 求婚戒指走锻造台，打造后作为道具进背包 */
DATA.FORGE.push({
  id:'forge_ring', name:'星纹戒指', emoji:'💍', coins:1800,
  input:{ bar_gold:1, gem_diamond:1, quartz:2 }, unlock:'ch:6',
  desc:'向 10 颗心的人求婚 · 打造后进背包', effect:{}, grant:'ring', once:true
});

// 重建索引与总数
ITEM_LIST.forEach(it => DATA.ITEMS[it.id] = it);
DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length;
