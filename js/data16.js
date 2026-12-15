/* =========================================================
   星洛谷狂想曲 FX1.9 · 深渊「不确定性」扩展 · 数据层
   ---------------------------------------------------------
   参考《杀戮尖塔》的三件事：
     1. 路上的问号 —— 你不知道下一步是什么
     2. 会污染牌组的诅咒 —— 好牌不一定敢拿
     3. 局内成长（升级 / 遗物 / 商店）—— 每一局都要临场决定
   本文件只放静态配置，规则在 world16.js，界面在 ui16.js。
   ========================================================= */
(function FX19Data(){
  if (typeof DATA === 'undefined' || !DATA.ABYSS) return;

  /* =======================================================
     一、诅咒牌
     -------------------------------------------------------
     不可打出（cost 99 + tags:['CURSE']），进牌堆后占手牌位。
     curse 字段交给 world16 在回合结束时结算。
     ======================================================= */
  const CURSES = [
    { id:'cur_regret', name:'悔恨', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'💔',
      tags:['CURSE'], curse:{ hp:-2 }, effects:[],
      desc:'不能打出。每回合结束失去 2 点生命。' },
    { id:'cur_doubt',  name:'疑虑', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'🌀',
      tags:['CURSE'], curse:{ buff:'WEAK', stacks:1 }, effects:[],
      desc:'不能打出。每回合结束获得 1 层虚弱。' },
    { id:'cur_shame',  name:'羞惭', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'🫥',
      tags:['CURSE'], curse:{ buff:'FRAIL', stacks:1 }, effects:[],
      desc:'不能打出。每回合结束获得 1 层脆弱。' },
    { id:'cur_decay',  name:'腐朽', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'🦠',
      tags:['CURSE'], curse:{ hpPct:-0.05 }, effects:[],
      desc:'不能打出。每回合结束失去 5% 最大生命。' },
    { id:'cur_parasite', name:'寄生', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'🐛',
      tags:['CURSE'], curse:{ drain:1 }, effects:[],
      desc:'不能打出。每回合结束抽牌数 -1（本回合）。' },
    { id:'cur_void',   name:'虚空', cost:99, type:'CURSE', rarity:0, target:'SELF', emoji:'🕳️',
      tags:['CURSE'], curse:{}, effects:[],
      desc:'不能打出。它只是占着你的手牌。' }
  ];

  /* =======================================================
     二、新卡牌 20 张 + 1 张衍生牌
     -------------------------------------------------------
     用到的效果类型由 world16.js 注册进引擎：
       RANDOM_DAMAGE / RANDOM_HITS / DAMAGE_BY_BLOCK / DOUBLE_BLOCK
       BLOCK_BY_HAND / SACRIFICE / LOSE_HP / ADD_CARD_TO_HAND
       DISCARD_RANDOM / DISCARD_ALL_DRAW / EXECUTE / RANDOM_BUFF / HEAL_PCT
     ======================================================= */
  const NEW_CARDS = [
    /* --- 靠运气的牌：StS 里最刺激的一类 --- */
    { id:'gamble',      name:'掷骰',   cost:0, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🎲',
      effects:[{type:'RANDOM_DAMAGE',min:6,max:14}], desc:'掷一次骰子：造成 6–14 点伤害。' },
    { id:'gamblersfall',name:'赌徒之坠', cost:1, type:'ATTACK', rarity:4, target:'SINGLE', emoji:'☄️',
      effects:[{type:'RANDOM_DAMAGE',min:2,max:30}], desc:'造成 2–30 点伤害。这一下全看命。' },
    { id:'wildswing',   name:'乱挥',   cost:1, type:'ATTACK', rarity:1, target:'SINGLE', emoji:'🌀',
      effects:[{type:'RANDOM_HITS',min:2,max:4,value:4}], desc:'随机挥击 2–4 次，每次 4 点伤害。' },
    { id:'chaosbless',  name:'混沌祝福', cost:1, type:'SKILL', rarity:3, target:'SELF', emoji:'🔮',
      effects:[{type:'RANDOM_BUFF',pool:['STRENGTH','DEXTERITY','REGEN','THORNS','ENERGY2']}],
      desc:'随机得到一样好处，力量、敏捷、再生、荆棘，或者两格能量。' },

    /* --- 格挡转化：守势流的第二条路 --- */
    { id:'bodyslam',    name:'撞身',   cost:1, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🪨',
      effects:[{type:'DAMAGE_BY_BLOCK'}], desc:'造成等同于当前格挡的伤害。' },
    { id:'entrench',    name:'深垒',   cost:2, type:'SKILL', rarity:3, target:'SELF', emoji:'🧱',
      effects:[{type:'DOUBLE_BLOCK'}], desc:'当前格挡翻倍。' },
    { id:'shieldbash',  name:'盾击',   cost:1, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🛡️',
      effects:[{type:'BLOCK_BY_HAND',value:3},{type:'DAMAGE',value:5}],
      desc:'每张手牌获得 3 点格挡，造成 5 点伤害。' },
    { id:'icewall',     name:'冰墙',   cost:2, type:'SKILL', rarity:2, target:'SELF', emoji:'🧊',
      effects:[{type:'BLOCK',value:14},{type:'BUFF',buff:'DEXTERITY',stacks:1,target:'SELF'}],
      desc:'获得 14 点格挡与 1 层敏捷。' },

    /* --- 用血换东西 --- */
    { id:'bloodprice',  name:'血偿',   cost:0, type:'ATTACK', rarity:3, target:'SINGLE', emoji:'🩸',
      effects:[{type:'LOSE_HP',value:4},{type:'DAMAGE',value:14}], desc:'失去 4 点生命，造成 14 点伤害。' },
    { id:'painfuel',    name:'痛觉燃料', cost:1, type:'SKILL', rarity:2, target:'SELF', emoji:'🔥',
      effects:[{type:'LOSE_HP',value:3},{type:'DRAW',value:2},{type:'ENERGY',value:1}],
      desc:'失去 3 点生命，抽 2 张，获得 1 点能量。' },
    { id:'overload',    name:'过载',   cost:2, type:'ATTACK', rarity:4, target:'SINGLE', emoji:'⚡',
      effects:[{type:'MULTI_HIT',hits:3,value:6},{type:'LOSE_HP',value:5}],
      desc:'造成 3 次 6 点伤害，自己失去 5 点生命。' },

    /* --- 弃牌 / 重抽 --- */
    { id:'scavenge',    name:'拾荒',   cost:1, type:'SKILL', rarity:2, target:'SELF', emoji:'🧺',
      effects:[{type:'DISCARD_RANDOM',value:1},{type:'DRAW',value:2}], desc:'随机弃 1 张，抽 2 张。' },
    { id:'allin',       name:'全押',   cost:0, type:'SKILL', rarity:3, target:'SELF', emoji:'🃏',
      effects:[{type:'DISCARD_ALL_DRAW',value:5}], desc:'弃掉所有手牌，然后抽 5 张。' },
    { id:'echo',        name:'回响',   cost:1, type:'SKILL', rarity:3, target:'SELF', emoji:'🔁',
      effects:[{type:'DRAW',value:1},{type:'ENERGY',value:1}], exhaust:true,
      desc:'抽 1 张，获得 1 点能量。消耗。' },

    /* --- 斩杀 / 铺场 --- */
    { id:'executioner', name:'处刑',   cost:3, type:'ATTACK', rarity:4, target:'SINGLE', emoji:'🪓',
      effects:[{type:'EXECUTE',pct:0.25},{type:'DAMAGE',value:8}],
      desc:'若目标生命低于 25% 直接斩杀，否则造成 8 点伤害。' },
    { id:'summonwisp',  name:'引魂',   cost:1, type:'SKILL', rarity:3, target:'SELF', emoji:'🕯️',
      effects:[{type:'ADD_CARD_TO_HAND',id:'wisp',value:1}], desc:'往手里塞一张「鬼火」。' },
    { id:'brittle',     name:'碎骨',   cost:2, type:'ATTACK', rarity:2, target:'SINGLE', emoji:'🦴',
      effects:[{type:'DAMAGE',value:9},{type:'BUFF',buff:'VULNERABLE',stacks:3,target:'ENEMY'}],
      desc:'造成 9 点伤害，给予 3 层易伤。' },
    { id:'mark',        name:'标记',   cost:0, type:'SKILL', rarity:2, target:'ALL', emoji:'🎯',
      effects:[{type:'BUFF',buff:'VULNERABLE',stacks:2,target:'ALL_ENEMIES'},{type:'DRAW',value:1}],
      desc:'所有敌人获得 2 层易伤，抽 1 张。' },
    { id:'siphon',      name:'汲取',   cost:1, type:'ATTACK', rarity:3, target:'SINGLE', emoji:'🩹',
      effects:[{type:'DAMAGE',value:6},{type:'HEAL',value:4}], desc:'造成 6 点伤害，回复 4 点生命。' },
    { id:'secondwind',  name:'再生息', cost:2, type:'SKILL', rarity:2, target:'SELF', emoji:'🌬️',
      effects:[{type:'HEAL_PCT',value:0.15},{type:'BLOCK',value:8}], desc:'回复 15% 最大生命，获得 8 点格挡。' },

    /* --- 衍生牌：不由奖励池产出 --- */
    { id:'wisp',        name:'鬼火',   cost:0, type:'ATTACK', rarity:0, target:'SINGLE', emoji:'👻',
      token:true, exhaust:true, effects:[{type:'DAMAGE',value:8}], desc:'造成 8 点伤害。消耗。' }
  ];

  const ALL_NEW = NEW_CARDS.concat(CURSES);
  ALL_NEW.forEach(c => {
    if (!DATA.ABYSS.cards.some(x => x.id === c.id)) DATA.ABYSS.cards.push(c);
  });
  DATA.ABYSS.cardById = {};
  DATA.ABYSS.cards.forEach(c => { DATA.ABYSS.cardById[c.id] = c; });

  /* 奖励池：衍生牌 / 诅咒不参与随机掉落 */
  DATA.FX19_CURSE_IDS = CURSES.map(c => c.id);
  DATA.FX19_TOKEN_IDS = NEW_CARDS.filter(c => c.token).map(c => c.id);
  DATA.FX19_REWARD_POOL = DATA.ABYSS.cards.filter(c =>
    DATA.FX19_TOKEN_IDS.indexOf(c.id) < 0 && DATA.FX19_CURSE_IDS.indexOf(c.id) < 0);

  /* =======================================================
     三、遗物 +6
     ======================================================= */
  const NEW_RELICS = [
    { id:'r_dicebone',  name:'骰骨',   emoji:'🎲', rarity:2, desc:'起始抽牌 +1，攻击 ±2 浮动',
      bonus:{ draw:1 }, chaos:{ damage:2 } },
    { id:'r_bloodvial', name:'血瓶',   emoji:'🧪', rarity:2, desc:'开战时回复 12% 生命', bonus:{ maxHp:8 }, onBattle:'healPct' },
    { id:'r_thornring', name:'棘环',   emoji:'💍', rarity:3, desc:'开战自带 4 层荆棘', bonus:{ strength:1 }, startBuffs:{ THORNS:4 } },
    { id:'r_pactink',   name:'契约墨', emoji:'🖋️', rarity:3, desc:'能量 +1，开局塞一张「疑虑」', bonus:{ energy:1 }, startCurse:'cur_doubt' },
    { id:'r_glassheart',name:'玻璃心', emoji:'💠', rarity:4, desc:'攻击 +5，最大生命 -12', bonus:{ damage:5, maxHp:-12 } },
    { id:'r_oldcoin',   name:'旧币',   emoji:'🪙', rarity:1, desc:'商店价格 -25%', bonus:{}, shopDiscount:0.25 }
  ];
  NEW_RELICS.forEach(r => {
    if (!DATA.ABYSS_RELICS.some(x => x.id === r.id)) DATA.ABYSS_RELICS.push(r);
  });
  DATA.ABYSS_RELIC_MAP = {};
  DATA.ABYSS_RELICS.forEach(r => { DATA.ABYSS_RELIC_MAP[r.id] = r; });

  /* =======================================================
     四、层内事件 +14
     -------------------------------------------------------
     沿用 FX1.8 的 k/v 效果词表，另加两个：
       curse        往卡组塞一张随机诅咒
       cardSel      从三张里挑一张（界面层处理）
     ======================================================= */
  const EVENTS = [
    { id:'ev_dice', name:'骨骰', emoji:'🎲', weight:10,
      text:'阶上摊着一副骨骰，骰子还热。旁边压着一张字条：「押上你的血，赢了归你。」',
      opts:[
        { label:'押一点血', hint:'赌一把：赢了拿两倍，输了掉血', risk:{ chance:0.5,
            win:[{k:'coins',v:120},{k:'hp',v:-4}], lose:[{k:'hpPct',v:-0.18}] },
          resultWin:'骰子停在六点。钱和血都算你的。', resultLose:'三点。血被抽走一截，骰子冷了。' },
        { label:'把骰子揣起来', hint:'不赌，直接拿走能卖钱的东西', eff:[{k:'coins',v:40}] },
        { label:'一脚踢开', hint:'什么都不发生，但心里舒服点', eff:[] }
      ] },
    { id:'ev_mirror', name:'石镜', emoji:'🪞', weight:8,
      text:'一面半人高的石镜嵌在墙里。你在镜子里看见自己的牌组，其中一张被擦得发亮。',
      opts:[
        { label:'把手伸进去', hint:'复制卡组里一张随机非基础牌', eff:[{k:'copyCard',v:1}] },
        { label:'看镜子里的自己', hint:'回一点血，什么也不拿', eff:[{k:'hpPct',v:0.12}] },
        { label:'砸碎它', hint:'拿一件遗物，但会被记恨', risk:{ chance:0.6,
            win:[{k:'relicRandom',v:1}], lose:[{k:'curse',v:1},{k:'hp',v:-10}] },
          resultWin:'镜子裂开，里面掉出一件不属于你的东西。',
          resultLose:'碎片扎进手里，还跟着一句不属于你的声音。' }
      ] },
    { id:'ev_wish', name:'许愿池', emoji:'⛲', weight:9,
      text:'一汪黑水，水面浮着铜锈。有人往里丢过很多次硬币。',
      opts:[
        { label:'投 60 金币', hint:'许一个愿：换一件遗物', need:{ coins:60 },
          eff:[{k:'coins',v:-60},{k:'relicRandom',v:1}] },
        { label:'投 30 金币', hint:'换一张稀有牌', need:{ coins:30 },
          eff:[{k:'coins',v:-30},{k:'cardRandom',v:3}] },
        { label:'把手伸进水里', hint:'免费，但水底下有东西', risk:{ chance:0.45,
            win:[{k:'coins',v:150}], lose:[{k:'hpPct',v:-0.22}] },
          resultWin:'捞上来一把湿透的金币。',
          resultLose:'水底的手抓住了你。挣脱时少了一块皮。' }
      ] },
    { id:'ev_spring', name:'遗忘之泉', emoji:'💧', weight:8,
      text:'泉水清得能照见井底的石头。你弯腰，水面里那张脸先忘了你是谁。',
      opts:[
        { label:'喝一大口', hint:'移除一张随机非基础牌，回 25% 生命', eff:[{k:'remove',v:1},{k:'hpPct',v:0.25}] },
        { label:'只漱漱口', hint:'回 10% 生命', eff:[{k:'hpPct',v:0.10}] },
        { label:'灌满水袋', hint:'拿到一张回血牌', eff:[{k:'card',id:'secondwind'}] }
      ] },
    { id:'ev_debt', name:'血债', emoji:'🩸', weight:8,
      text:'一个没有脸的人递来一支笔：「签了，你就有力量。不签，你什么也不会失去。」',
      opts:[
        { label:'签', hint:'力量 +3、能量 +1，但塞两张诅咒进牌组', eff:[
            {k:'temp',bonus:{strength:3,energy:1},name:'血债'},
            {k:'curse',v:2},{k:'hp',v:-8}] },
        { label:'把笔折断', hint:'什么也不签，回一点血', eff:[{k:'hpPct',v:0.08}] },
        { label:'反手刺他', hint:'掉血换一张稀有牌', risk:{ chance:0.7,
            win:[{k:'cardRandom',v:4},{k:'hp',v:-6}], lose:[{k:'hpPct',v:-0.25},{k:'curse',v:1}] },
          resultWin:'笔尖扎进去的地方流出墨水。你捡起一张牌。',
          resultLose:'他连动都没动。你手上多了一道字。' }
      ] },
    { id:'ev_caravan', name:'无灯的商队', emoji:'🐫', weight:10,
      text:'三匹瘦骆驼排成一列，商人不抬头：「看看，不买也行。」',
      opts:[
        { label:'买他的牌', hint:'花 50 金币拿一张好牌', need:{ coins:50 },
          eff:[{k:'coins',v:-50},{k:'cardRandom',v:3}] },
        { label:'买他的消息', hint:'花 25 金币，下次战斗中生命上限 +8', need:{ coins:25 },
          eff:[{k:'coins',v:-25},{k:'maxHp',v:8}] },
        { label:'帮他推车', hint:'不花钱，回一点血换人情', eff:[{k:'hpPct',v:0.15},{k:'exp',v:8}] }
      ] },
    { id:'ev_blade', name:'双刃', emoji:'⚔️', weight:8,
      text:'石缝里卡着一柄双刃剑。左边那道刃烫手，右边那道结着薄霜。',
      opts:[
        { label:'握暖的那一边', hint:'获得一张强力攻击牌', eff:[{k:'card',id:'overload'}] },
        { label:'握冷的那一边', hint:'获得一张防守牌，回血', eff:[{k:'card',id:'icewall'},{k:'hpPct',v:0.08}] },
        { label:'把两边都握住', hint:'攻击 +4 但最大生命 -15', eff:[{k:'temp',bonus:{damage:4},name:'双刃'},{k:'maxHp',v:-15}] }
      ] },
    { id:'ev_grave', name:'无名墓碑', emoji:'🪦', weight:7,
      text:'碑上没有名字，只有一列刻痕，数到第十三层就断了。',
      opts:[
        { label:'数完它', hint:'阅历大涨', eff:[{k:'exp',v:25}] },
        { label:'擦掉刻痕', hint:'回 20% 生命', eff:[{k:'hpPct',v:0.20}] },
        { label:'在下面刻自己的名字', hint:'生命上限 +12，但会引来东西', risk:{ chance:0.5,
            win:[{k:'maxHp',v:12}], lose:[{k:'maxHp',v:6},{k:'curse',v:1}] },
          resultWin:'刻刀很顺。碑好像认了你。', resultLose:'刻完最后一笔，你的手开始发抖。' }
      ] },
    { id:'ev_pendulum', name:'钟摆', emoji:'⏳', weight:7,
      text:'一只钟摆在半空自己晃，没有绳子。每摆一下，你能听见自己心跳慢一拍。',
      opts:[
        { label:'跟着它呼吸', hint:'回满能量上限（本次下潜能量 +1）', eff:[{k:'temp',bonus:{energy:1},name:'钟摆'}] },
        { label:'抓住它', hint:'拿一张抽牌牌，掉一点血', eff:[{k:'card',id:'allin'},{k:'hp',v:-5}] },
        { label:'等它停', hint:'什么都不做，但回一点血', eff:[{k:'hpPct',v:0.06}] }
      ] },
    { id:'ev_gambler', name:'赌命的人', emoji:'🎰', weight:7,
      text:'一个人坐在阶边抛硬币，正反面都磨平了。「你要不要替我抛一次？」',
      opts:[
        { label:'替他抛', hint:'五成概率：拿 200 金币，或者掉 25% 生命', risk:{ chance:0.5,
            win:[{k:'coins',v:200}], lose:[{k:'hpPct',v:-0.25}] },
          resultWin:'硬币立着落地。他笑了，把钱全推给你。',
          resultLose:'反面。他把你的一半血收走了，说是「本钱」。' },
        { label:'拿他的钱走人', hint:'拿 70 金币，塞一张诅咒', eff:[{k:'coins',v:70},{k:'curse',v:1}] },
        { label:'坐下来陪他抛', hint:'什么都不拿，但心情好（幸福 +4）', eff:[{k:'happy',v:4}] }
      ] },
    { id:'ev_forge', name:'熄了的炉', emoji:'🔨', weight:8,
      text:'一座小铁炉还散着余温。炉边有半桶水和一把缺口的锤。',
      opts:[
        { label:'把牌放进去烧', hint:'随机升级一张牌', eff:[{k:'upgradeRandom',v:1}] },
        { label:'淬一下手', hint:'生命上限 +6，回 8% 生命', eff:[{k:'maxHp',v:6},{k:'hpPct',v:0.08}] },
        { label:'把锤子带走', hint:'攻击 +3（本次下潜）', eff:[{k:'temp',bonus:{damage:3},name:'缺口的锤'}] }
      ] },
    { id:'ev_child', name:'数阶的孩子', emoji:'🧒', weight:7,
      text:'一个小孩坐在台阶上数数，数到三百多还在数。他抬头看你：「你也来数吗？」',
      opts:[
        { label:'陪他数', hint:'回血，幸福 +6', eff:[{k:'hpPct',v:0.14},{k:'happy',v:6}] },
        { label:'问他下面有什么', hint:'得到一张侦查用的牌', eff:[{k:'card',id:'mark'}] },
        { label:'把他带上去', hint:'生命上限 -4，但拿一件遗物', eff:[{k:'maxHp',v:-4},{k:'relicRandom',v:1}] }
      ] },
    { id:'ev_echo2', name:'另一个你', emoji:'👤', weight:6,
      text:'阶下站着一个人，穿着和你一样的衣服，手里拿着和你一样的牌。他先开口：「换吗？」',
      opts:[
        { label:'换一张牌', hint:'拿走他一张强牌，塞给你一张诅咒', eff:[{k:'cardRandom',v:4},{k:'curse',v:1}] },
        { label:'换血', hint:'生命上限 +20，当前生命减半', eff:[{k:'maxHp',v:20},{k:'hpPct',v:-0.4}] },
        { label:'不换', hint:'他点点头就走了，回一点血', eff:[{k:'hpPct',v:0.10}] }
      ] },
    { id:'ev_coin', name:'会走的硬币', emoji:'🪙', weight:7,
      text:'一枚金币在地上自己滚，滚两步停一下，像在等你。',
      opts:[
        { label:'跟着它走', hint:'不知道会走到哪，但肯定有东西', risk:{ chance:0.55,
            win:[{k:'relicRandom',v:1},{k:'coins',v:80}], lose:[{k:'hpPct',v:-0.2},{k:'coins',v:40}] },
          resultWin:'它停在一件旧东西旁边，然后不动了。',
          resultLose:'它把你带到一窝东西中间，然后滚走了。' },
        { label:'一脚踩住', hint:'拿 35 金币，什么都不发生', eff:[{k:'coins',v:35}] }
      ] }
  ];

  EVENTS.forEach(e => {
    if (!(DATA.ABYSS_EVENTS || []).some(x => x.id === e.id)) DATA.ABYSS_EVENTS.push(e);
  });

  /* =======================================================
     五、精英词缀
     -------------------------------------------------------
     buff 类词缀直接写进敌人 buffs；特殊词缀由 world16 开局处理。
     ======================================================= */
  DATA.FX19_AFFIX = [
    { id:'af_rage',   name:'狂暴', emoji:'💢', buffs:{ STRENGTH:2 }, hp:1.05,
      desc:'力量 +2' },
    { id:'af_thorn',  name:'荆棘', emoji:'🌵', buffs:{ THORNS:3 }, hp:1.0,
      desc:'每次被攻击反弹 3 点' },
    { id:'af_regen',  name:'再生', emoji:'♻️', buffs:{ REGEN:3 }, hp:1.0,
      desc:'每回合回复 3 点生命' },
    { id:'af_guard',  name:'坚甲', emoji:'🛡️', buffs:{ DEXTERITY:2 }, hp:1.08,
      desc:'格挡 +2' },
    { id:'af_venom',  name:'剧毒', emoji:'☠️', buffs:{}, hp:0.95, poisonPlayer:3,
      desc:'开战给你 3 层中毒' }
  ];

  /* =======================================================
     六、商店 / 未知节点 / 难度微调
     ======================================================= */
  DATA.FX19 = {
    /* 问号节点：进去才知道是什么 */
    unknownWeights: [
      { type:'event',    w:30 },
      { type:'battle',   w:18 },
      { type:'treasure', w:14 },
      { type:'shop',     w:12 },
      { type:'rest',     w:12 },
      { type:'elite',    w:6  }
    ],
    /* 商店 */
    shop:{ cardCount:3, removePrice:75, potionPrice:45, potionHealPct:0.28,
      priceByRarity:[0, 45, 72, 105, 150], relicByRarity:[0, 90, 125, 170, 240],
      jitter:0.18, floorMarkup:0.02 },
    /* 精英词缀：几层之后开始出现 */
    affixFromFloor:3,
    affixChance:0.62,
    /* 战斗结束掉诅咒的概率（精英 / 守卫） */
    curseOnElite:0.22,
    curseOnBoss:0.35,
    /* 卡牌升级：营火免费一次，商店可花钱再升 */
    upgradeShopPrice:85,
    /* 未知节点的额外提示，进节点前只给这么点 */
    unknownHints:['看不清里面是什么','风从那边吹过来','有声音，但不确定是什么','地上有脚印，来回走过很多次']
  };

  /* 节点权重里插入问号与商店：靠事件的位置分一点出来 */
  if (DATA.FX18 && Array.isArray(DATA.FX18.nodeWeights)){
    DATA.FX18.nodeWeights = [
      { type:'battle',   w:34 },
      { type:'event',    w:22 },
      { type:'unknown',  w:16 },
      { type:'rest',     w:16 },
      { type:'treasure', w:8  },
      { type:'shop',     w:8  }
    ];
  }
})();
