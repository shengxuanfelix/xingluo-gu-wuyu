/* =========================================================
   星洛谷狂想曲 FX1.8 · 谷底深渊扩展 · 数据层
   ---------------------------------------------------------
   本文件只放静态配置：
     · DATA.ABYSS.cards 追加 20 张新卡（总计 34 张）
     · DATA.FX18_DECKS  四套起始流派
     · DATA.ABYSS_RELICS 遗物（只写成 meta 数值，不进引擎遗物表）
     · DATA.ABYSS_EVENTS 层内事件（每个 2–3 个可选项）
     · DATA.FX18 节点流程与难度参数
   规则在 world15.js，界面在 ui15.js。
   ========================================================= */
(function FX18Data(){
  if (typeof DATA === 'undefined') return;

  /* =======================================================
     一、新卡牌 20 张
     -------------------------------------------------------
     效果字段必须与 card_engine.js 的注册表严格一致：
       DAMAGE / BLOCK / DRAW / ENERGY / HEAL / MULTI_HIT
       DAMAGE_ALL / APPLY_POISON / GAIN_STRENGTH / BUFF
     BUFF 用 { buff:'VULNERABLE', stacks:2, target:'ENEMY' }，
     target 支持 SELF / ENEMY / ALL_ENEMIES。
     MULTI_HIT 读的是 hits（不是 times）—— 旧卡「双刺」写成了
     times，引擎按 1 次结算，这里顺手修正。
     ======================================================= */
  const ADD_CARDS = [
    /* 低费铺节奏 */
    { id:'shiv',        name:'碎刃',   cost:0, type:'ATTACK', rarity:1, target:'SINGLE', emoji:'🔪',
      effects:[{type:'DAMAGE',value:3},{type:'DRAW',value:1}], desc:'造成 3 点伤害，抽 1 张。' },
    { id:'frenzy',      name:'狂乱',   cost:0, type:'POWER',  rarity:2, target:'SELF',   emoji:'😵',
      effects:[{type:'GAIN_STRENGTH',value:1}], exhaust:true, desc:'获得 1 点力量。消耗。' },
    { id:'warcry',      name:'号令',   cost:0, type:'SKILL',  rarity:3, target:'SELF',   emoji:'📢',
      effects:[{type:'ENERGY',value:2}], exhaust:true, desc:'获得 2 点能量。消耗。' },

    /* 中费主力 */
    { id:'heavyblow',   name:'沉坠',   cost:2, type:'ATTACK', rarity:1, target:'SINGLE', emoji:'🪨',
      effects:[{type:'DAMAGE',value:15}], desc:'造成 15 点伤害。' },
    { id:'pierce',      name:'穿凿',   cost:1, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'📍',
      effects:[{type:'DAMAGE',value:7},{type:'BUFF',buff:'VULNERABLE',stacks:2,target:'ENEMY'}], desc:'造成 7 点伤害，给予 2 层易伤。' },
    { id:'doubletap',   name:'连凿',   cost:2, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'⛏️',
      effects:[{type:'MULTI_HIT',hits:2,value:8}], desc:'造成 2 次 8 点伤害。' },
    { id:'lastword',    name:'遗言',   cost:2, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🗯️',
      effects:[{type:'DAMAGE',value:11},{type:'DRAW',value:2}], exhaust:true, desc:'造成 11 点伤害，抽 2 张。消耗。' },

    /* 防御 / 状态 */
    { id:'guardstance', name:'立势',   cost:2, type:'SKILL',  rarity:2, target:'SELF',   emoji:'🧍',
      effects:[{type:'BLOCK',value:11},{type:'BUFF',buff:'THORNS',stacks:3,target:'SELF'}], desc:'获得 11 点格挡与 3 层荆棘。' },
    { id:'aegis',       name:'屏障',   cost:3, type:'SKILL',  rarity:3, target:'SELF',   emoji:'🛡️',
      effects:[{type:'BLOCK',value:19}], desc:'获得 19 点格挡。' },
    { id:'stoneskin',   name:'石肤',   cost:1, type:'SKILL',  rarity:2, target:'SELF',   emoji:'🪶',
      effects:[{type:'BLOCK',value:7},{type:'BUFF',buff:'DEXTERITY',stacks:1,target:'SELF'}], desc:'获得 7 点格挡与 1 层敏捷。' },
    { id:'mirrorstance',name:'镜势',   cost:1, type:'SKILL',  rarity:3, target:'SELF',   emoji:'🪞',
      effects:[{type:'DRAW',value:2},{type:'BUFF',buff:'DEXTERITY',stacks:2,target:'SELF'}], desc:'抽 2 张，获得 2 层敏捷。' },
    { id:'regrowth',    name:'抽芽',   cost:1, type:'SKILL',  rarity:2, target:'SELF',   emoji:'🌱',
      effects:[{type:'BLOCK',value:5},{type:'BUFF',buff:'REGEN',stacks:3,target:'SELF'}], desc:'获得 5 点格挡与 3 层再生。' },
    { id:'battleplan',  name:'布阵',   cost:1, type:'SKILL',  rarity:2, target:'SELF',   emoji:'🗺️',
      effects:[{type:'DRAW',value:3}], exhaust:true, desc:'抽 3 张牌。消耗。' },

    /* 高风险高回报 */
    { id:'reckless',    name:'硬碰',   cost:1, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'💥',
      effects:[{type:'DAMAGE',value:12},{type:'BUFF',buff:'VULNERABLE',stacks:1,target:'SELF'}], desc:'造成 12 点伤害，自身获得 1 层易伤。' },
    { id:'glassedge',   name:'玻璃刃', cost:3, type:'ATTACK', rarity:3, target:'SINGLE', emoji:'💎',
      effects:[{type:'DAMAGE',value:24},{type:'BUFF',buff:'FRAIL',stacks:2,target:'SELF'}], desc:'造成 24 点伤害，自身获得 2 层脆弱。' },
    { id:'abysspact',   name:'深渊契', cost:2, type:'POWER',  rarity:3, target:'SELF',   emoji:'📜',
      effects:[{type:'GAIN_STRENGTH',value:3},{type:'BUFF',buff:'VULNERABLE',stacks:2,target:'SELF'}], desc:'获得 3 点力量，自身获得 2 层易伤。' },

    /* 毒 / 削弱流派 */
    { id:'venomcloud',  name:'毒雾',   cost:2, type:'SKILL',  rarity:2, target:'ALL',    emoji:'☁️',
      effects:[{type:'APPLY_POISON',value:4,target:'ALL_ENEMIES'}], desc:'给予所有敌人 4 层中毒。' },
    { id:'battlecry',   name:'战吼',   cost:1, type:'SKILL',  rarity:2, target:'ALL',    emoji:'📣',
      effects:[{type:'BUFF',buff:'WEAK',stacks:2,target:'ALL_ENEMIES'}], desc:'给予所有敌人 2 层虚弱。' },
    { id:'hexbrand',    name:'烙印',   cost:2, type:'SKILL',  rarity:3, target:'ALL',    emoji:'🔖',
      effects:[{type:'BUFF',buff:'VULNERABLE',stacks:2,target:'ALL_ENEMIES'},
               {type:'BUFF',buff:'WEAK',stacks:2,target:'ALL_ENEMIES'}], desc:'所有敌人获得 2 层易伤与 2 层虚弱。' },
    { id:'soulrend',    name:'断魂',   cost:3, type:'ATTACK', rarity:4, target:'SINGLE', emoji:'🌑',
      effects:[{type:'DAMAGE',value:16},{type:'APPLY_POISON',value:3,target:'ALL_ENEMIES'}], desc:'造成 16 点伤害，所有敌人获得 3 层中毒。' }
  ];

  /* 旧卡「双刺」的 times 字段引擎不认，改成 hits，避免打一次就当两次 */
  const oldTwin = DATA.ABYSS.cards.find(c => c.id === 'twinstrike');
  if (oldTwin && oldTwin.effects){
    oldTwin.effects.forEach(e => {
      if (e.type === 'MULTI_HIT' && !e.hits) { e.hits = e.times || 2; delete e.times; }
    });
  }

  ADD_CARDS.forEach(c => {
    if (!DATA.ABYSS.cards.some(x => x.id === c.id)) DATA.ABYSS.cards.push(c);
  });
  DATA.ABYSS.cardById = {};
  DATA.ABYSS.cards.forEach(c => { DATA.ABYSS.cardById[c.id] = c; });

  /* =======================================================
     二、四套起始流派
     -------------------------------------------------------
     换流派会整体替换卡组（只在准备页、未下潜时允许），
     这样「开局卡组」本身成了一个决定，而不是永远那 10 张。
     ======================================================= */
  DATA.FX18_DECKS = [
    { id:'balance', name:'均衡', emoji:'⚖️', desc:'4 打击 4 防御 1 重击 1 疾行。什么都不缺，也什么都不强。',
      deck:['strike','strike','strike','strike','defend','defend','defend','defend','bash','quickstep'] },
    { id:'aggro',   name:'攻势', emoji:'⚔️', desc:'7 张攻击牌，2 张防御。三回合内解决，否则被解决。',
      deck:['strike','strike','strike','strike','strike','heavyblow','shiv','shiv','defend','defend'] },
    { id:'bulwark', name:'守势', emoji:'🛡️', desc:'荆棘与格挡堆到敌人自己撞死，伤害只靠耸肩。',
      deck:['defend','defend','defend','defend','defend','guardstance','stoneskin','bash','bash','strike'] },
    { id:'venom',   name:'毒流', emoji:'🧪', desc:'不急着打，先让毒替你算时间。对高血量敌人尤其有效。',
      deck:['poisonvial','poisonvial','venomcloud','defend','defend','defend','strike','strike','quickstep','mend'] }
  ];

  /* =======================================================
     三、遗物
     -------------------------------------------------------
     只累加成 meta 数值（最大生命 / 能量 / 力量 / 抽牌 / 攻击），
     不写进引擎的 RELIC_LIBRARY —— 那边遇到不认识的 id 会发
     UNKNOWN_RELIC 警告，且不改引擎文件是本项目的纪律。
     ======================================================= */
  DATA.ABYSS_RELICS = [
    { id:'r_ember',      name:'不灭余烬',   emoji:'🔥', rarity:1, desc:'起始能量 +1',            bonus:{ energy:1 } },
    { id:'r_shard',      name:'碎镜',       emoji:'🪞', rarity:1, desc:'起始抽牌 +1',            bonus:{ draw:1 } },
    { id:'r_ironnail',   name:'锈钉',       emoji:'🔩', rarity:1, desc:'所有攻击 +2',            bonus:{ damage:2 } },
    { id:'r_lanternoil', name:'灯油',       emoji:'🛢️', rarity:1, desc:'最大生命 +10',           bonus:{ maxHp:10 } },
    { id:'r_bellclapper',name:'钟舌',       emoji:'🔔', rarity:2, desc:'起始力量 +1',            bonus:{ strength:1 } },
    { id:'r_tallystick', name:'刻痕尺',     emoji:'📏', rarity:2, desc:'最大生命 +6，攻击 +1',   bonus:{ maxHp:6, damage:1 } },
    { id:'r_tornmap',    name:'残图',       emoji:'🗺️', rarity:2, desc:'起始抽牌 +1',            bonus:{ draw:1 } },
    { id:'r_bitterroot', name:'苦根',       emoji:'🌱', rarity:2, desc:'最大生命 +14',           bonus:{ maxHp:14 } },
    { id:'r_blackcoin',  name:'黑币',       emoji:'🪙', rarity:2, desc:'起始能量 +1，最大生命 -4', bonus:{ energy:1, maxHp:-4 } },
    { id:'r_whetstone',  name:'磨石',       emoji:'🪨', rarity:3, desc:'所有攻击 +3',            bonus:{ damage:3 } },
    { id:'r_choirbook',  name:'合唱谱',     emoji:'🎼', rarity:3, desc:'能量 +1、抽牌 +1',       bonus:{ energy:1, draw:1 } },
    { id:'r_emptychair', name:'空座',       emoji:'🪑', rarity:3, desc:'力量 +2，最大生命 -6',   bonus:{ strength:2, maxHp:-6 } },
    { id:'r_core',       name:'深渊核',     emoji:'🕳️', rarity:4, desc:'能量 +1、力量 +1、生命 +20', bonus:{ energy:1, strength:1, maxHp:20 } }
  ];
  DATA.ABYSS_RELIC_MAP = {};
  DATA.ABYSS_RELICS.forEach(r => { DATA.ABYSS_RELIC_MAP[r.id] = r; });

  /* =======================================================
     四、层内事件
     -------------------------------------------------------
     每个事件 2–3 个选项，选项可以带 risk（概率成功）；
     效果统一用 k/v：
       hp      本次下潜的生命（正回负伤，上限看 maxHp）
       maxHp   本次下潜的最大生命
       coins   真实金币
       exp     真实阅历
       card    往持久卡组加一张（id）
       relic   获得遗物（id）
       remove  随机移除一张非基础卡
       item    真实背包物品（可带 v 数量）
     ======================================================= */
  DATA.ABYSS_EVENTS = [
    { id:'mirror', name:'井边的镜子', emoji:'🪞', weight:10,
      text:'井壁上嵌着一面镜子，边缘被水啃得发毛。你走近，里面的人比你慢了半拍才抬头。',
      opts:[
        { label:'盯住它', hint:'最大生命 +4', eff:[{ k:'maxHp', v:4 }],
          result:'你盯着自己的眼睛看很久，镜子里的人也一直看着你。走开时，胸口像多了一层薄壳。' },
        { label:'砸碎它', hint:'失去 6 生命，得到「碎镜」', eff:[{ k:'hp', v:-6 }, { k:'relic', id:'r_shard' }],
          result:'镜子碎成一把亮片。你捡起其中一片，它映出的不是你的脸，是你背后的路。' },
        { label:'绕过去', hint:'什么也不发生', eff:[], result:'你贴着另一侧井壁走过去。镜子里的人没有跟上来。' }
      ] },
    { id:'bell', name:'哑钟', emoji:'🔔', weight:10,
      text:'一口钟挂在阶顶，钟舌被人取走了。你伸手一推，它晃了晃，没有一点声音。',
      opts:[
        { label:'用力撞它', hint:'五成得一张牌，五成被声浪掀倒', 
          risk:{ chance:0.5, win:[{ k:'card', id:'battlecry' }], lose:[{ k:'hp', v:-12 }] },
          resultWin:'钟自己响了，声音从你骨头里出来。你听见一句话，记不住，但手已经会了。',
          resultLose:'没有声音，可你的耳朵里炸开一记闷雷。你跪在阶上缓了很久。' },
        { label:'找钟舌', hint:'得到「钟舌」', eff:[{ k:'relic', id:'r_bellclapper' }],
          result:'钟舌卡在钟顶的缝里。你把它拔出来，沉得像一段没说完的话。' },
        { label:'绕开', hint:'什么也不发生', eff:[], result:'你从钟下面走过去，尽量不看它。' }
      ] },
    { id:'tally', name:'刻满正字的墙', emoji:'📏', weight:11,
      text:'整面墙都是「正」字，一笔一笔，深浅不一。最后一行只写了四笔，第五笔断在石头里。',
      opts:[
        { label:'补上第五笔', hint:'金币 +70', eff:[{ k:'coins', v:70 }],
          result:'你用小刀把那一笔补完。转身时，墙根的碎石里露出一小把旧币。' },
        { label:'数清它们', hint:'阅历 +40', eff:[{ k:'exp', v:40 }],
          result:'一千一百四十七个。你数到一半就知道数不清，但还是数完了。' },
        { label:'伸手去摸', hint:'一半得到卡牌，一半被割伤',
          risk:{ chance:0.5, win:[{ k:'card', id:'tallystick' }], lose:[{ k:'hp', v:-10 }] },
          resultWin:'指腹划过刻痕，那些字忽然在你脑子里排成了阵型。',
          resultLose:'石头比看上去锋利。你收回手，血珠在「正」字里积成一小滩。' }
      ] },
    { id:'lantern', name:'卖灯的商人', emoji:'🏮', weight:9,
      text:'一个裹着厚布的人蹲在阶角，面前摆了十几盏灯。他说：这些灯都照过别人的路，你要不要挑一盏。',
      opts:[
        { label:'买一盏（120 金）', hint:'得到「灯油」', eff:[{ k:'coins', v:-120 }, { k:'relic', id:'r_lanternoil' }],
          need:{ coins:120 }, result:'你付了钱。他挑了一盏最旧的给你，说这盏没照到底过。' },
        { label:'抢一盏', hint:'金币 +90、得遗物，但失去 14 生命', eff:[{ k:'coins', v:90 }, { k:'relic', id:'r_lanternoil' }, { k:'hp', v:-14 }],
          result:'你伸手抓了最近的一盏。他没有拦，只是在你背后笑了一声，那笑像被灯油泡过。' },
        { label:'不买', hint:'什么也不发生', eff:[], result:'你摇摇头。他继续低头擦灯，一盏一盏，像在擦别人的脸。' }
      ] },
    { id:'crate', name:'沉在水里的箱子', emoji:'📦', weight:9,
      text:'水面上浮着一只木箱，绳子还系在阶边的铁环上。水是黑的，看不见底。',
      opts:[
        { label:'下水去捞', hint:'失去 8 生命，金币 +150，得一张牌',
          eff:[{ k:'hp', v:-8 }, { k:'coins', v:150 }, { k:'card', id:'mirrorstance' }],
          result:'水比你想象的冷。箱子拖上来时，里面是一叠泡烂的册页，还有一枚镜子碎片。' },
        { label:'拉绳子', hint:'金币 +60', eff:[{ k:'coins', v:60 }],
          result:'绳子一拉就断。箱子沉下去，只浮上来一些旧币，你捞到了几枚。' },
        { label:'不管它', hint:'什么也不发生', eff:[], result:'你绕过水面。走了几步，听见背后「咚」的一声。' }
      ] },
    { id:'choir', name:'回声合唱', emoji:'🎼', weight:9,
      text:'阶壁的缝里传出很多人的声音，在同一个小节上反复。你听出那是有人在练一首唱不完的歌。',
      opts:[
        { label:'跟着唱', hint:'得到「合唱谱」', eff:[{ k:'relic', id:'r_choirbook' }],
          result:'你一开口，所有声音都停下来给你让了一个声部。唱完，缝里掉出一本薄薄的谱子。' },
        { label:'捂住耳朵', hint:'得到一张防御牌', eff:[{ k:'card', id:'defend' }],
          result:'你捂紧耳朵快步走过。歌没停，但你学会了怎么在噪音里站住。' },
        { label:'大声唱错', hint:'一半得遗物与卡牌，一半被拖进去',
          risk:{ chance:0.5, win:[{ k:'relic', id:'r_choirbook' }, { k:'card', id:'warcry' }], lose:[{ k:'hp', v:-16 }] },
          resultWin:'你故意唱错了半个音。所有声音都笑了，笑得很好听，然后送了你两样东西。',
          resultLose:'你唱错的音被它们接住，然后整个合唱压到你身上。你在阶上趴了很久。' }
      ] },
    { id:'bonfire', name:'无主的篝火', emoji:'🔥', weight:11,
      text:'阶中央有一堆火，柴是新添的，人不在。火苗很稳，像有人刚刚还在。',
      opts:[
        { label:'烤一会儿火', hint:'回复 30% 生命', eff:[{ k:'hpPct', v:0.3 }],
          result:'你在火边坐下，把湿透的袖子翻过来烤。走的时候，手是热的。' },
        { label:'抽一根柴', hint:'得到「不灭余烬」，但不回血', eff:[{ k:'relic', id:'r_ember' }],
          result:'你抽走了一根还在烧的柴火，用布裹住。剩下的火暗了一截。' },
        { label:'添一把柴', hint:'最大生命 +6', eff:[{ k:'maxHp', v:6 }],
          result:'你往火里添了柴，火旺起来。你忽然觉得，身上某个地方也跟着结实了一点。' }
      ] },
    { id:'shadow', name:'影子交易', emoji:'🌑', weight:8,
      text:'你的影子忽然停下来，转过来面对你。它开口时，声音是你自己的。',
      opts:[
        { label:'交出一段记忆', hint:'随机移除一张牌，得到「空座」', eff:[{ k:'remove' }, { k:'relic', id:'r_emptychair' }],
          result:'它从你身上抽走一件东西，轻得像抽走一根线。你忘了自己刚才在想什么。' },
        { label:'拒绝', hint:'金币 +40', eff:[{ k:'coins', v:40 }],
          result:'你不说话，继续走。影子跟上来，落回脚边，像什么也没发生。走远后你发现口袋沉了点。' }
      ] },
    { id:'thirteenth', name:'第十三阶', emoji:'🪜', weight:7,
      text:'第十二层本该是谷底。但台阶还在往下，数到第十三级时，光已经完全没有了。',
      opts:[
        { label:'再下一阶', hint:'金币 +200，最大生命 -8', eff:[{ k:'coins', v:200 }, { k:'maxHp', v:-8 }],
          result:'你在黑暗里下了一阶，脚下踩到的全是旧币。再往上走时，你觉得胸口空了一块。' },
        { label:'停在这里', hint:'什么也不发生', eff:[], result:'你站在第十二层的平台上，没有再往下。有些台阶不该数到底。' }
      ] },
    { id:'photo', name:'合影', emoji:'🖼️', weight:8,
      text:'墙上挂着一张合影，十几个人站成一排。你数了两遍，照片里的人比墙上刻的正字少一个。',
      opts:[
        { label:'仔细看', hint:'阅历 +60，得到「刻痕尺」', eff:[{ k:'exp', v:60 }, { k:'relic', id:'r_tallystick' }],
          result:'你认出最边上那个人的衣角和你一样。照片下钉着一把磨亮的尺子。' },
        { label:'取下相框', hint:'金币 +180，失去 10 生命', eff:[{ k:'coins', v:180 }, { k:'hp', v:-10 }],
          result:'相框后面藏着一叠压平的旧钞。取下来的时候，钉子划破了你的手。' }
      ] },
    { id:'counter', name:'正字计数员', emoji:'🧮', weight:8,
      text:'一个人坐在阶边，膝盖上摊着账本，正在给每一个路过的人记一笔。他抬头问：你第几次下来。',
      opts:[
        { label:'如实报数', hint:'阅历 +80', eff:[{ k:'exp', v:80 }],
          result:'他写完，把本子转过来给你看。你的名字后面已经有一长串正字，比你记得的多。' },
        { label:'说谎', hint:'金币 +160，五成会挨一下',
          risk:{ chance:0.5, win:[{ k:'coins', v:160 }], lose:[{ k:'hp', v:-12 }, { k:'coins', v:160 }] },
          resultWin:'他信了，从抽屉里取出一小袋钱，说是给「第一次下来的人」的补贴。',
          resultLose:'他没抬头，笔尖在纸上顿了一下。你背后被人推了一把。' },
        { label:'沉默', hint:'回复 18 生命', eff:[{ k:'hp', v:18 }],
          result:'你不说话。他等了一会儿，低头继续写。你靠着墙坐了一会儿，竟然缓过来了。' }
      ] },
    { id:'vein', name:'铁矿脉', emoji:'⛏️', weight:8,
      text:'阶壁上裂开一道口子，里面是发亮的矿脉。纹路是斜的，得从下面撬。',
      opts:[
        { label:'老实挖', hint:'铁锭 ×2', eff:[{ k:'item', id:'bar_iron', v:2 }],
          result:'你挖了半个时辰，得到两块成色不错的铁。指甲缝里全是黑的。' },
        { label:'砸开它', hint:'失去 12 生命，铁锭 ×4、金币 +80', eff:[{ k:'hp', v:-12 }, { k:'item', id:'bar_iron', v:4 }, { k:'coins', v:80 }],
          result:'你用锤子砸裂了矿脉。碎石把手臂划开一道，但露出来的铁比上面多一倍。' }
      ] },
    { id:'musician', name:'失语的乐师', emoji:'🎻', weight:8,
      text:'一个人抱着琴坐在阶上，琴弦断了一根。他张了张嘴，没有声音。他指了指自己的喉咙，又指了指琴。',
      opts:[
        { label:'给他水', hint:'回复 22 生命', eff:[{ k:'hp', v:22 }],
          result:'他喝得很慢。喝完，他为你拉了一段没有声音的曲子，你听完，觉得不那么累了。' },
        { label:'拿走他的琴', hint:'得到「号令」，失去 10 生命', eff:[{ k:'card', id:'warcry' }, { k:'hp', v:-10 }],
          result:'他没有拦，只是看着你把琴抱走。走出去很远，你听见背后终于响了一个音。' },
        { label:'坐下来听', hint:'得到「不灭余烬」，失去 6 生命', eff:[{ k:'relic', id:'r_ember' }, { k:'hp', v:-6 }],
          result:'你听了很久。他的手指在空弦上动，你却能听见每一个音。走的时候天已经更暗了。' }
      ] },
    { id:'gift', name:'深渊的馈赠', emoji:'🕳️', weight:7,
      text:'阶下的黑里浮起一样东西，看不清形状。它没有靠近，也没有退开，只是在那里等着。',
      opts:[
        { label:'伸手接住', hint:'力量 +3（本次），最大生命 -10', eff:[{ k:'temp', name:'深渊馈赠', emoji:'🕳️', bonus:{ strength:3 } }, { k:'maxHp', v:-10 }],
          result:'它落进你手里，凉得不像东西。你握住的那一刻，手臂上多了一股不属于你的力气。' },
        { label:'退开', hint:'金币 +120', eff:[{ k:'coins', v:120 }],
          result:'你后退，它慢慢沉回黑里。地上留下几枚硬币，像是它掉的。' }
      ] },
    { id:'friend', name:'旧友的回声', emoji:'👥', weight:7,
      text:'有人在前面的拐角叫你的名字，用的是你很熟的语气。你走过去，那里只有阶壁。',
      opts:[
        { label:'应一声', hint:'回复 25% 生命（有伴侣时更多）', eff:[{ k:'hpPct', v:0.25 }], effWithPartner:[{ k:'hpPct', v:0.45 }],
          result:'你应了一声。回声撞在壁上又回来，听起来像有人在说「我在」。' },
        { label:'不应', hint:'得到「锈钉」', eff:[{ k:'relic', id:'r_ironnail' }],
          result:'你没有出声，蹲下来摸了摸阶壁。缝里嵌着一枚锈得厉害的钉子，你把它抠了出来。' }
      ] },
    { id:'seat', name:'空座位', emoji:'🪑', weight:7,
      text:'阶边摆着一张椅子，椅面被磨得发亮。四周没有人，也没有别的家具。',
      opts:[
        { label:'坐一会儿', hint:'得到「空座」', eff:[{ k:'relic', id:'r_emptychair' }],
          result:'你坐下，发现高度刚好。椅背上刻着一行很小的字：给下一个走到这里的人。' },
        { label:'站着不动', hint:'金币 +90', eff:[{ k:'coins', v:90 }],
          result:'你站着看了它一会儿。椅脚下垫着几枚硬币，不知道谁放的。' }
      ] },
    { id:'letter', name:'未署名的信', emoji:'✉️', weight:8,
      text:'一张纸卡在阶缝里，折得很整齐。展开，上面只有一句话：如果你读到这里，说明我也没走通。',
      opts:[
        { label:'读下去', hint:'阅历 +50，得一张牌', eff:[{ k:'exp', v:50 }, { k:'card', id:'battleplan' }],
          result:'纸背面画着一张很粗的层图，标了几个拐角。你把图记住了，纸留在原地。' },
        { label:'烧掉它', hint:'最大生命 +5', eff:[{ k:'maxHp', v:5 }],
          result:'你用火折子点着它。纸烧得很快，灰落在手心里还是热的。' }
      ] },
    { id:'names', name:'十二个名字', emoji:'📖', weight:6,
      text:'谷底的石门上刻着十二个名字，第十二个被人凿掉了。门缝里有风出来。',
      opts:[
        { label:'念出来', hint:'力量 +3（本次），失去 20% 生命', eff:[{ k:'temp', name:'名字的重量', emoji:'📖', bonus:{ strength:3 } }, { k:'hpPct', v:-0.2 }],
          result:'你一个一个念下去，念到第十二个时卡住了——那里没有字。门后传来一声很轻的应答。' },
        { label:'不念', hint:'回复 25% 生命', eff:[{ k:'hpPct', v:0.25 }],
          result:'你把嘴闭上，转身靠在门上。风从背后吹过来，像有人替你松了一口气。' }
      ] }
  ];

  /* =======================================================
     五、节点流程与难度
     -------------------------------------------------------
     每层 3 步：2 个普通节点 + 1 个层末守卫。
     生命跨节点、跨层连续，只在营火 / 事件 / 胜利时少量回复
     —— 这是本轮难度上升的主要来源。
     ======================================================= */
  DATA.FX18 = {
    nodesPerFloor: 3,
    /* 每场普通战斗胜利后回复（占最大生命比例） */
    winHealPct: 0.08,
    /* 层末守卫胜利回复 */
    guardHealPct: 0.18,
    /* 打通一层再额外回一次（不然连打十二层必死） */
    floorClearHealPct: 0.22,
    /* 营火回复 */
    restHealPct: 0.32,
    /* 失败后重新开始的生命比例 */
    retryHealPct: 0.60,
    /* 节点类型权重（第 1、2 步） */
    nodeWeights: [
      { type:'battle',   w:38 },
      { type:'event',    w:30 },
      { type:'treasure', w:12 },
      { type:'rest',     w:20 }
    ],
    /* 层末守卫类型 */
    guardPool: [
      { type:'guard',  w:66 },
      { type:'elite',  w:34 }
    ],
    /* 敌人强度：层末守卫 / 精英 */
    guardScale: { hp:1.20, dmg:1.05 },
    eliteScale: { hp:1.35, dmg:1.18 },
    /* 敌人血量 / 伤害的层数曲线
       hp  = (hpBase + floor*hpPerFloor) * (0.78 + 0.36*池内强度比) * kindMul
       dmg = 原意图 * (0.78 + 0.022*floor) * kindMul
       旧版是 hp*(1+0.16f)，第 12 层 Boss 血量接近 300，
       连续生命下根本打不完；这组数值让普通战稳在 3–4 回合内。 */
    hpBase: 20, hpPerFloor: 3.8, hpRatioMin: 0.78, hpRatioSpan: 0.36,
    dmgBase: 0.78, dmgPerFloor: 0.022,
    /* 从第 N 层起普通战可能出现 2 个敌人 */
    groupFromFloor: 4,
    groupChance: 0.42,
    /* 遗物上限 */
    relicMax: 6,
    /* 节点奖励 */
    battleReward: (f, kind) => ({
      coins: 18 + f * 9 + (kind === 'elite' ? 55 : 0),
      exp: 6 + f * 3 + (kind === 'elite' ? 18 : 0),
      card: kind === 'elite' ? 1 : 0
    }),
    /* 宝箱 */
    treasureCoins: (f) => 45 + f * 16,
    /* 通一层给的一点额外阅历 */
    floorClearExp: (f) => 10 + f * 4
  };
})();
