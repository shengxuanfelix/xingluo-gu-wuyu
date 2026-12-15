/* =========================================================
   world10.js —— FX1.4 规则层（无 DOM）
   ---------------------------------------------------------
   1) 菜包 / 餐厅 / 50 次彩蛋 → 菜包姑娘感情线
   2) 枫树满格 → 枫哥；仓鼠「乐天」→ 伊洛钓鱼好感
   3) 第 95 个橘子 → 鞠婧祎嘉宾 / 橘子小黑 / 晟轩追求线
   4) 双伴侣婚姻改制（1 现实 + 1 剧院），天依婚礼事件不变
   5) 八卦收集图鉴 / 隐故事线碎片 / 回忆相册
   6) 谷底深渊爬塔：回合外武器成长、伴侣加成、回合内卡组
   状态统一挂在 World.w().fx14，老档懒补默认值。
   ========================================================= */
'use strict';

const FX14 = {
  /* ---------------- 状态 ---------------- */
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.fx14 || typeof w.fx14 !== 'object') w.fx14 = {};
    const f = w.fx14;
    const def = {
      /* 菜包 */
      caibaoToday: 0, caibaoDay: 0, caibaoTotal: 0, caibaoGodSeen: false,
      /* 新角色好感 / 解锁 / 事件 */
      aff: {}, unlocked: {}, eventSeen: {}, dates: {},
      /* 橘子 / 枫树 / 仓鼠 / 伊洛 */
      orangeCount: 0, orange95: false, mapleFull: false, mapleSeen: false,
      hamsterNamed: false, yiluoSeen: false, fishPraised: {},
      /* 晟轩追求线 */
      courtship: { hinted:false, answered:'', day:0, done:false },
      /* 八卦收集 / 隐故事 / 相册 */
      gossipSets: {}, loreFound: {}, loreRevealed: {}, album: {}, albumLastYear: 0,
      /* 深渊 */
      abyss: { floor:1, best:0, runs:0, weapons:{}, deck:[], pendingReward:null,
               inBattle:false, battle:null, lastDay:0, cleared:false },
      /* 歌姬事件 */
      divaEventsSeen: {},
      /* 食物口味送礼记录 */
      tasteGifts: {}
    };
    Object.keys(def).forEach(k => { if (f[k] === undefined) f[k] = def[k]; });
    if (!f.aff || typeof f.aff !== 'object') f.aff = {};
    if (!f.unlocked || typeof f.unlocked !== 'object') f.unlocked = {};
    if (!f.eventSeen || typeof f.eventSeen !== 'object') f.eventSeen = {};
    if (!f.dates || typeof f.dates !== 'object') f.dates = {};
    if (!f.gossipSets || typeof f.gossipSets !== 'object') f.gossipSets = {};
    if (!f.loreFound || typeof f.loreFound !== 'object') f.loreFound = {};
    if (!f.album || typeof f.album !== 'object') f.album = {};
    if (!f.abyss || typeof f.abyss !== 'object') f.abyss = def.abyss;
    if (!Array.isArray(f.abyss.deck)) f.abyss.deck = [];
    if (!f.abyss.weapons || typeof f.abyss.weapons !== 'object') f.abyss.weapons = {};
    return f;
  },

  /* ---------------- 通用小工具 ---------------- */
  today(){ return todayStr(); },
  toastEvent(title, lines, opts){
    /* 交给 UI 层排队展示，规则层不碰 DOM */
    Hooks.fire('fx14Event', Object.assign({ title:title, lines:lines }, opts || {}));
  },
  addItem(id, n){
    World.add(id, n || 1);
    if (typeof World.discover === 'function') { try { World.discover(id); } catch(e){} }
  },
  npcDef(id){ return (DATA.FX14_NPCS || []).find(n => n.id === id) || null; },
  aff(id){ return this.ensure().aff[id] || 0; },
  addAff(id, n, quiet){
    const f = this.ensure();
    const before = f.aff[id] || 0;
    f.aff[id] = Math.min(100, before + n);
    if (!quiet) Hooks.fire('fx14Aff', { id:id, delta:n, value:f.aff[id] });
    return f.aff[id];
  },
  unlock(id){
    const f = this.ensure();
    if (f.unlocked[id]) return false;
    f.unlocked[id] = true;
    Hooks.fire('fx14Unlock', { id:id });
    return true;
  },

  /* =========================================================
     一、菜包 / 餐厅 / 「我是菜包的到来」
     一天内吃 50 次菜包触发；菜包姑娘进广场，可约会+感情线
     ========================================================= */
  foodTaste(npcId, foodId){
    const t = (DATA.NPC_FOOD_TASTE || {})[npcId];
    if (!t) return 'neutral';
    if ((t.love || []).indexOf(foodId) >= 0) return 'love';
    if ((t.like || []).indexOf(foodId) >= 0) return 'like';
    if ((t.dislike || []).indexOf(foodId) >= 0) return 'dislike';
    return 'neutral';
  },
  foodTasteText(kind){
    return ({ love:'眼睛亮了一下', like:'接过去道了谢', dislike:'愣了愣，还是收下了', neutral:'客气地收下' })[kind] || '收下了';
  },
  giftFood(npcId, foodId){
    const d = DATA.dishById(foodId);
    if (!d) return { ok:false, msg:'这不是能送的食物' };
    if (World.inv(foodId) < 1) return { ok:false, msg:'背包里没有 ' + d.name };
    const kind = this.foodTaste(npcId, foodId);
    const delta = ({ love:5, like:2, dislike:-1, neutral:1 })[kind];
    World.take(foodId, 1);
    const f = this.ensure();
    f.tasteGifts[npcId] = (f.tasteGifts[npcId] || 0) + 1;
    if (DATA.FX14_NPCS && DATA.FX14_NPCS.some(n => n.id === npcId)) this.addAff(npcId, delta);
    else if (typeof World.npc === 'function'){
      try { const r = World.npc(npcId); if (r) r.hearts = Math.max(0, (r.hearts || 0) + (kind === 'love' ? 1 : 0)); } catch(e){}
    }
    World.refresh();
    return { ok:true, kind:kind, delta:delta, text:this.foodTasteText(kind), name:d.name };
  },
  eatFood(foodId){
    const d = DATA.dishById(foodId);
    if (!d) return { ok:false, msg:'没有这道菜' };
    const f = this.ensure();
    const cost = d.price || 0;
    if (World.inv(foodId) < 1){
      if (state.coins < cost) return { ok:false, msg:'金币不够，也可以去餐厅点一份' };
      state.coins -= cost;
    } else World.take(foodId, 1);
    const before = state.stamina;
    state.stamina = Math.min(state.maxStamina, state.stamina + (d.stamina || 20));
    const gain = Math.round(state.stamina - before);
    const st = this.w().stats; if (st) st.dine = (st.dine || 0) + 1;
    if (foodId === 'dish_caibao') Sound.play('chew'); else Sound.play('coin');
    if (typeof Buffs !== 'undefined' && Buffs.add && d.buff){
      try { Buffs.add(d.buff.kind, d.buff.val, d.buff.min); } catch(e){}
    }
    renderHUD();
    /* 菜包计数：按真实日重置 */
    const today = this.today();
    if (f.caibaoDay !== today){ f.caibaoDay = today; f.caibaoToday = 0; }
    if (foodId === 'dish_caibao'){
      f.caibaoToday++;
      f.caibaoTotal = (f.caibaoTotal || 0) + 1;
      if (f.caibaoToday >= (DATA.FX14.caibaoThreshold || 50) && !f.caibaoGodSeen){
        this.summonCaibaoGod();
      }
    }
    World.refresh();
    return { ok:true, gain:gain, name:d.name, stamina:state.stamina };
  },
  summonCaibaoGod(){
    const f = this.ensure();
    if (f.caibaoGodSeen) return;
    f.caibaoGodSeen = true;
    this.addItem('fx_caibao_seal', 1);
    this.unlock('caibao');
    const L = DATA.CAIBAO_LINES || {};
    this.toastEvent('🥬 我是菜包的到来', (L.summon || [
      '第五十个菜包咽下去的时候，柜台对面多了一个人。',
      '她说自己是菜包，是菜包之神派来的。',
      '「你通过了考验，」她很认真地说，「从今天起我住在广场。」'
    ]), { speaker:'菜包', emoji:'🥬', badge:'隐藏事件', onDone:'caibao' });
    World.refresh();
  },
  /* 菜包姑娘感情线：与现有可攻略角色均值对齐（8 段事件 + 每日约会） */
  caibaoEvents: [
    { id:'cb01', title:'第一份', lines:['「你又来买菜包。」她把纸袋推过来，没抬眼。','「菜包之神说过，认得出同一双手的人，得记下来。」'], hearts:2 },
    { id:'cb02', title:'井台边', lines:['井台边那只碗还是干净的。','「别问。」她说，「问了就不算数了。」'], hearts:2 },
    { id:'cb03', title:'两笼', lines:['她一次买了两笼，推给你一笼。','「考验不是一次的事，」她说，「是每天都得算。」'], hearts:2 },
    { id:'cb04', title:'雨', lines:['下雨天广场没人，她把伞往你那边偏了偏。','「菜包怕淋，」她解释，「我也怕。」'], hearts:2 },
    { id:'cb05', title:'名字', lines:['「你为什么叫菜包？」','她想了很久：「因为叫别的，神会听不见。」'], hearts:2 },
    { id:'cb06', title:'第五十一天', lines:['「今天你只吃了三个。」她记着数。','「这样也好，」她说，「说明你不是只为通过考验才来的。」'], hearts:2 },
    { id:'cb07', title:'广场的夜', lines:['收摊后她还坐着，膝盖上放着一个没拆的菜包。','「这个留给你，」她说，「明天见也算今天见过了。」'], hearts:2 },
    { id:'cb08', title:'约定', lines:['「我要在广场多待一阵，」她说，「至少待到你不想吃菜包为止。」','「那大概要很久。」','「嗯，」她点头，「我也是这么算的。」'], hearts:3 }
  ],
  dateCaibao(){
    const f = this.ensure();
    if (!f.unlocked.caibao) return { ok:false, msg:'先去广场认识她' };
    const key = 'caibao_' + this.today();
    if (f.dates[key]) return { ok:false, msg:'今天已经约过了，明天再来' };
    const ev = this.caibaoEvents.find(e => !f.eventSeen[e.id]) || this.caibaoEvents[7];
    f.dates[key] = true;
    if (!f.eventSeen[ev.id]) f.eventSeen[ev.id] = true;
    this.addAff('caibao', ev.hearts + 2);   /* 事件心数 + 每日固定小涨 */
    this.toastEvent('🥬 ' + ev.title, ev.lines, { speaker:'菜包', emoji:'🥬' });
    World.refresh();
    return { ok:true, event:ev };
  },

  /* =========================================================
     二、枫树满格 → 枫哥
     ========================================================= */
  checkMapleFull(){
    const f = this.ensure();
    if (f.mapleFull) return false;
    const forest = this.w().forestry;
    if (!forest || !Array.isArray(forest.plots)) return false;
    const plots = forest.plots;
    if (!plots.length) return false;
    /* 林场格子结构：{ type:'maple', day }，空格为 null */
    const all = plots.every(p => p && p.type === 'maple');
    if (!all) return false;
    f.mapleFull = true;
    if (!f.mapleSeen){
      f.mapleSeen = true;
      this.unlock('fengge');
      this.addItem('fx_maple_leaf', 1);
      const L = DATA.FENGGE_LINES || {};
      this.toastEvent('🍁 枫哥来了', (L.summon || [
        '整片林场都是枫树，风一过，叶子落得像慢了一拍。',
        '树底下站着一个两米高的身影，正小心地把一只风筝从枝上摘下来。',
        '「为了帝皇，」他喃喃了一句，转头冲你笑，「这叶子，好看吧。」'
      ]), { speaker:'枫哥', emoji:'🍁', badge:'隐藏事件', leaves:true });
      Hooks.fire('fx14Leaves');
      World.refresh();
    }
    return true;
  },

  /* =========================================================
     三、仓鼠「乐天」→ 伊洛；好感只靠仓鼠养成 + 钓鱼
     ========================================================= */
  onPetRename(id, name){
    const f = this.ensure();
    if (id !== 'hamster' || String(name).trim() !== '乐天' || f.hamsterNamed) return false;
    f.hamsterNamed = true;
    f.yiluoSeen = true;
    this.unlock('yiluo');
    this.addItem('fx_hamster_bell', 1);
    const L = DATA.YILUO_LINES || {};
    this.toastEvent('🐹 原来你也喜欢仓鼠', (L.summon || [
      '你刚把名字念出口，钓场那边有人回过头。',
      '「你也养仓鼠？」她蹲下来看笼子，眼睛弯起来。',
      '「我叫伊洛。以后我常在钓场，带鱼来给我看看嘛。」'
    ]), { speaker:'伊洛', emoji:'🎣', badge:'隐藏事件', onDone:'yiluo' });
    World.refresh();
    return true;
  },
  onHamsterCare(kind){
    if (!this.ensure().yiluoSeen) return;
    this.addAff('yiluo', kind === 'feed' ? 2 : 1, true);
    Hooks.fire('fx14Aff', { id:'yiluo', delta:1, value:this.aff('yiluo'), source:'仓鼠' });
  },
  onFishCaught(fish){
    const f = this.ensure();
    if (!f.yiluoSeen || !fish) return;
    const rarity = Math.max(1, Math.min(4, fish.rarity || 1));
    const key = ['', 'common','rare','epic','legend'][rarity];
    const L = DATA.YILUO_LINES || {};
    const line = (L.fishPraise || {})[key] || '「哇，这条好厉害！」';
    const delta = ({ common:1, rare:2, epic:3, legend:5 })[key] || 1;
    this.addAff('yiluo', delta, true);
    Hooks.fire('fx14Aff', { id:'yiluo', delta:delta, value:this.aff('yiluo'), source:'钓鱼' });
    f.fishPraised[key] = (f.fishPraised[key] || 0) + 1;
    this.toastEvent('🎣 伊洛', [line, '（好感 +' + delta + '，只有仓鼠和鱼能让她记住你）'],
      { speaker:'伊洛', emoji:'🎣', quiet:true });
  },
  yiluoForbidGift(){ return { ok:false, msg:'伊洛不接受礼物。她说，陪仓鼠玩、带鱼来，就够了。' }; },

  /* =========================================================
     四、第 95 个橘子 → 鞠婧祎 / 橘子小黑 / 晟轩追求线
     ========================================================= */
  onHarvest(cropKey){
    const f = this.ensure();
    if (cropKey === 'orange' && !f.orange95){
      f.orangeCount = (f.orangeCount || 0) + 1;
      if (f.orangeCount >= (DATA.FX14.orangeThreshold || 95)) this.summonOrange95();
    }
    if (cropKey === 'maple') this.checkMapleFull();
  },
  summonOrange95(){
    const f = this.ensure();
    if (f.orange95) return;
    f.orange95 = true;
    this.unlock('ju');
    this.unlock('juzi');
    this.addItem('fx_orange95', 1);
    this.toastEvent('🍊 九十五号橘子的成熟', [
      '数到第九十五个的时候，你发现枝上还挂着一个，比别的都小。',
      '摘下来那一刻，剧院那盏没点过的灯自己亮了。',
      '后台多了一位客人，说她只是路过，顺便唱三首。',
      '广场边上还站着一个姑娘，冲你笑了笑，没说话。'
    ], { speaker:'山谷', emoji:'🍊', badge:'隐藏事件', onDone:'orange95' });
    World.refresh();
  },
  juSongs(){ return (DATA.JU_SONGS || { songs:[] }).songs; },
  /* 晟轩追求线：聊一聊里出现 hint，玩家鼓励后 N 天成婚 */
  courtshipAvailable(){
    const f = this.ensure();
    return f.unlocked.juzi && !f.courtship.hinted && !f.courtship.done;
  },
  courtshipAnswer(key){
    const f = this.ensure();
    const C = DATA.SX_COURTSHIP || {};
    const opt = (C.options || []).find(o => o.key === key);
    if (!opt) return { ok:false };
    f.courtship.hinted = true;
    f.courtship.answered = key;
    if (key === 'encourage') f.courtship.day = state.day + (DATA.FX14.courtshipDays || 3);
    World.refresh();
    return { ok:true, reply:opt.reply };
  },
  checkCourtshipWedding(){
    const f = this.ensure();
    const c = f.courtship;
    if (!c.day || c.done || state.day < c.day) return false;
    c.done = true;
    c.day = 0;
    Sound.play('wedding');
    this.unlock('sx_married');
    this.addItem('fx_sx_letter', 1);
    const C = DATA.SX_COURTSHIP || {};
    this.toastEvent('💐 村长的婚礼', (C.wedding || [
      '三天后，村长家的红布又铺上了。',
      '这回站在晟轩旁边的是橘子小黑。',
      '他念誓词一遍就过，念完退到门边给人让路。'
    ]), { speaker:'晟轩', emoji:'🎩', badge:'剧情', onDone:'sxwedding' });
    this.addAlbum('村长的婚礼', '晟轩终于没再拿村务当借口。', '💐');
    World.refresh();
    return true;
  },

  /* =========================================================
     五、双伴侣婚姻改制
     1 名现实伴侣（w.partner）+ 1 名剧院伴侣（w.divaPartner）
     与天依以外的人结婚 → 三天后天依与晟轩成婚，此设定不变
     ========================================================= */
  partnerSlots(){
    const w = this.w();
    return { npc:w.partner || null, diva:w.divaPartner || null, both:!!(w.partner && w.divaPartner) };
  },
  canTakePartner(kind){
    const w = this.w();
    if (kind === 'npc') return !w.partner;
    if (kind === 'diva') return !w.divaPartner;
    return false;
  },
  /* 包装 Wedding.request / host：按类别放行，不再一刀切互斥 */
  patchWedding(){
    if (typeof Wedding === 'undefined' || Wedding._fx14Patched) return;
    const self = this;
    const origRequest = Wedding.request.bind(Wedding);
    Wedding.request = function(kind, id){
      const w = self.w();
      self.ensure();
      /* 只检查同类别是否已有伴侣，不再检查「已有任一伴侣」 */
      if (!self.canTakePartner(kind === 'diva' ? 'diva' : 'npc')){
        const msg = kind === 'diva' ? '你已经有一位剧院伴侣了' : '你已经有一位现实伴侣了';
        toast('💍 ' + msg + '。要换人，先去村长家把话说清楚');
        Sound.play('error');
        return { ok:false, msg:msg };
      }
      /* 沿用原有校验，但临时绕开 partnerId 互斥 */
      if (w.wedding && w.wedding.pending){
        toast('💍 婚礼已经定下了，先去村长家把这场办完');
        return { ok:false, msg:'已经有一场婚礼等着办' };
      }
      if (kind === 'diva'){
        const d = Diva.def(id);
        if (!d) return { ok:false, msg:'找不到这个人' };
        if (w.tianyiLocked && id === 'tianyi'){ toast('💔 天依已经嫁给晟轩了'); return { ok:false, msg:'她已经嫁给晟轩了' }; }
        const r = Diva.rec(id);
        if (!r.confessed) return { ok:false, msg:'先告白，再谈结婚。' };
        if (r.hearts < 10) return { ok:false, msg:'好感还没到 10 心。' };
        if (World.inv('diva_ring') < 1) return { ok:false, msg:'需要一枚次元戒。' };
      } else {
        const def = Romance.def(id);
        if (!def) return { ok:false, msg:'找不到这个人' };
        const r = Romance.rec(id);
        if (r.hearts < 10) return { ok:false, msg:'要到 10 颗心才能求婚' };
        if (World.inv('ring') < 1) return { ok:false, msg:'需要一枚星纹戒指' };
      }
      Wedding.ensure();
      w.wedding.pending = { kind:kind, id:id, day:state.day };
      Sound.play('level');
      toast('💍 去村长家找晟轩，婚礼由他主持');
      World.refresh();
      return { ok:true, pending:true, kind:kind, id:id };
    };
    const origHost = Wedding.host.bind(Wedding);
    Wedding.host = function(){
      const w = self.w();
      const g = Wedding.ensure();
      const p = g.pending;
      if (!p) return { ok:false, msg:'今天没有要办的婚礼' };
      if (!self.canTakePartner(p.kind === 'diva' ? 'diva' : 'npc')) return { ok:false, msg:'这个位置已经有伴侣了' };
      if (p.kind === 'diva'){
        const d = Diva.def(p.id), r = Diva.rec(p.id);
        if (!d) return { ok:false, msg:'找不到这个人' };
        if (World.inv('diva_ring') < 1) return { ok:false, msg:'次元戒不见了' };
        if (w.tianyiLocked && p.id === 'tianyi') return { ok:false, msg:'她已经嫁给晟轩了' };
        World.take('diva_ring', 1);
        w.divaPartner = p.id;
        r.marriedDay = state.day; r.confessed = true; w.divaLover = p.id;
        if (w.story && w.story.diary) w.story.diary.unshift({ at:Date.now(), text:'在村长家，和 ' + d.name + ' 举行了婚礼 · 晟轩主持' });
      } else {
        const def = Romance.def(p.id), r = Romance.rec(p.id);
        if (!def) return { ok:false, msg:'找不到这个人' };
        if (World.inv('ring') < 1) return { ok:false, msg:'星纹戒指不见了' };
        World.take('ring', 1);
        w.partner = p.id;
        r.marriedDay = state.day; r.bond = Math.max(60, r.bond || 0);
        if (w.story && w.story.diary) w.story.diary.unshift({ at:Date.now(), text:'在村长家，和 ' + def.name + ' 举行了婚礼 · 晟轩主持' });
      }
      g.history.push({ day:state.day, kind:p.kind, id:p.id });
      g.pending = null;
      World.add('sx_candy', 3);
      Happiness.add(12, true);
      Sound.play('level');
      /* 关键：与天依以外的人结婚，三天后晟轩×天依婚礼 —— 保持不变 */
      if (p.id !== 'tianyi' && !g.tianyiDone) g.tianyiDay = state.day + 3;
      FX14.addAlbum('婚礼', '红布、烛台、晟轩念错的誓词，还有一张多出来的合影。', '💐');
      Sound.play('wedding');
      if (Sound.play._fx14Wrapped) setTimeout(() => Sound.play('applause'), 700);
      Hooks.fire('fx14Wedding', { kind:p.kind, id:p.id });
      World.refresh();
      return { ok:true, kind:p.kind, id:p.id };
    };
    /* ensure 里「老档两边都有就清掉剧院伴侣」的兼容逻辑要停用 */
    Wedding._fx14Patched = true;
  },
  marriedStatus(id){
    const w = this.w();
    if (w.partner === id) return '已婚 · 现实伴侣';
    if (w.divaPartner === id) return '已婚 · 剧院伴侣';
    if (w.tianyiLocked && id === 'tianyi') return '已嫁晟轩 · 仅可交互';
    if (id === 'juzi') return '仅可互动 · 晟轩的心上人';
    return '';
  },

  /* =========================================================
     六、八卦收集图鉴 / 隐藏事件 / 隐故事线
     ========================================================= */
  allGossips(){
    return (DATA.SX_GOSSIPS || []).concat(DATA.SX_GOSSIPS_EXTRA || []);
  },
  gossipById(id){ return this.allGossips().find(g => g.id === id) || null; },
  /* 听八卦：与 Shengxuan.tellGossip 串联，额外解锁图鉴词条与碎片 */
  onGossipHeard(id){
    const f = this.ensure();
    const g = this.gossipById(id);
    if (g && g.clue) this.foundLore(g.clue, 'gossip');
    this.checkGossipSets();
  },
  gossipSetProgress(setId){
    const set = (DATA.GOSSIP_SETS || []).find(s => s.id === setId);
    if (!set) return { have:0, need:0, done:false };
    const seen = (typeof Shengxuan !== 'undefined' && Shengxuan.gossipSeen) ? Shengxuan.gossipSeen() : [];
    const have = set.subjectIds.filter(id => seen.indexOf(id) >= 0).length;
    return { have:have, need:set.subjectIds.length, done:have >= set.subjectIds.length };
  },
  checkGossipSets(){
    const f = this.ensure();
    (DATA.GOSSIP_SETS || []).forEach(set => {
      if (f.gossipSets[set.id]) return;
      const p = this.gossipSetProgress(set.id);
      if (!p.done) return;
      f.gossipSets[set.id] = true;
      const r = set.reward || {};
      if (r.item){
        /* gs01 与首聊都会给次元戒：已持有则改发通行证 + 金币，避免重复 */
        if (r.item === 'diva_ring' && World.inv('diva_ring') >= 1){
          this.addItem('diva_pass', 1);
          state.coins += 300;
        } else this.addItem(r.item, r.n || 1);
      }
      const coins = (r.coins || 0) + (DATA.FX14.gossipSetRewardCoins || 0);
      if (coins) state.coins += coins;
      this.toastEvent('📓 ' + (set.unlockTitle || '隐藏事件'),
        [set.unlockText || '', '（图鉴词条解锁 · ' + set.name + '）'],
        { speaker:'晟轩', emoji:set.emoji || '🎩', badge:'隐藏事件' });
      World.refresh();
    });
  },
  /* 隐故事线：碎片按线索收集，集齐 9 条给一条 reveal */
  loreClue(clue){ return (DATA.LORE_FRAGMENTS || []).filter(x => x.clue === clue); },
  loreCount(clue){ const f = this.ensure(); return this.loreClue(clue).filter(x => f.loreFound[x.id]).length; },
  foundLore(clue, source){
    const f = this.ensure();
    const list = this.loreClue(clue).filter(x => !f.loreFound[x.id]);
    if (!list.length) return null;
    const frag = list[0];
    f.loreFound[frag.id] = { at:Date.now(), source:source || 'explore' };
    this.addItem('fx_lore_page', 1);
    Hooks.fire('fx14Lore', { id:frag.id, clue:clue });
    const total = this.loreCount(clue);
    const need = (DATA.FX14.loreClues.find(c => c.id === clue) || {}).fragments || 9;
    if (total >= need && !f.loreRevealed[clue]){
      f.loreRevealed[clue] = true;
      const rv = (DATA.LORE_REVEALS || {})[clue];
      if (rv) this.toastEvent('🕯️ ' + rv.title, [rv.text], { speaker:'考证注', emoji:'📄', badge:'隐故事' });
      this.addAlbum(rv ? rv.title : clue, '四条线索都写完了，还是没人说破。', '🕯️');
    }
    return frag;
  },
  /* 谷底深渊 / 剧情节点也能掉碎片 */
  rollLore(clue){
    if (!clue) return null;
    return this.foundLore(clue, 'abyss');
  },

  /* =========================================================
     七、回忆相册：每 40 天（一个游戏年）晟轩寄一封信
     ========================================================= */
  addAlbum(title, text, emoji){
    const f = this.ensure();
    const key = 'y' + state.day + '_' + Object.keys(f.album).length;
    f.album[key] = { day:state.day, title:title, text:text, emoji:emoji || '📔', at:Date.now() };
    return key;
  },
  checkAlbumLetter(){
    const f = this.ensure();
    const year = Math.floor((state.day - 1) / (DATA.FX14.albumYearDays || 40)) + 1;
    if (year <= 1 || f.albumLastYear >= year) return false;
    f.albumLastYear = year;
    this.addItem('fx_sx_letter', 1);
    const letters = [
      '「今年山谷没出什么大事。井台那只碗还在，谁也没动。你要是路过，替我看一眼就行。」',
      '「相册又厚了一点。有几张照片背面写着早三天的日期，我一直没敢改。你别去数。」',
      '「剧院散场后我数过钟，十二下，跟账上一样。今年也这样。挺好的。」',
      '「橘子今年结得多。数到九十五我就停了，后面的留给明年。」',
      '「仓鼠还是爱把橘子塞满腮帮子。伊洛钓上来的鱼一年比一年大。」',
      '「红布收进柜子了。要是哪天再铺出来，我还是会念错第一遍。」'
    ];
    const text = letters[Math.min(year - 2, letters.length - 1)];
    const key = this.addAlbum('第 ' + year + ' 年 · 晟轩的信', text, '✉️');
    this.toastEvent('✉️ 晟轩寄来一封信', [text, '（已收进回忆相册）'], { speaker:'晟轩', emoji:'🎩', quiet:true });
    World.refresh();
    return key;
  },

  /* =========================================================
     八、歌姬事件扩充（48 条）与剧院嘉宾
     ========================================================= */
  nextDivaEvent(divaId){
    const f = this.ensure();
    const list = (DATA.DIVA_EVENTS_EXTRA || []).filter(e => e.diva === divaId);
    return list.find(e => !f.divaEventsSeen[e.id]) || null;
  },
  playDivaEvent(divaId, actor){
    const f = this.ensure();
    const ev = this.nextDivaEvent(divaId);
    if (!ev) return { ok:false, msg:'这一位的日常都走过了，明天再来看看' };
    const d = (Diva.def ? Diva.def(divaId) : null) || { name:divaId };
    f.divaEventsSeen[ev.id] = true;
    if (Diva.addHearts) Diva.addHearts(divaId, ev.hearts || 1, true);
    this.toastEvent((ev.kind === 'date' ? '💐 ' : '☕ ') + ev.title, ev.lines,
      { speaker:d.name, emoji:'🎤', actor:actor || divaId, badge:ev.kind === 'date' ? '约会' : '日常' });
    World.refresh();
    return { ok:true, event:ev };
  },

  /* =========================================================
     九、谷底深渊：回合外成长 / 伴侣加成 / 回合内卡组
     ========================================================= */
  abyss(){ return this.ensure().abyss; },
  weaponLv(id){ return this.abyss().weapons[id] || 0; },
  /* 武器从矿洞 / 铁匠 / 加工坊获得，材料升级 */
  weaponSources(){
    return [
      { id:'abyss_blade',   from:'铁匠铺',   text:'崔师傅把裂隙短刃留给你时说，别拿它对着自己影子。' },
      { id:'abyss_pick',    from:'矿洞',     text:'深层星脉那面刻满正字的墙后，插着一把回声矿镐。' },
      { id:'abyss_lantern', from:'加工坊',   text:'提灯是作坊用旧灯罩改的，只照脚下三格。' },
      { id:'abyss_charm',   from:'村长家',   text:'晟轩给的护符，说戴着它午夜那声钟就听不见了。' },
      { id:'abyss_map',     from:'陈列室',   text:'馆长说这地图没有层数，只有刻痕，别问谁刻的。' }
    ];
  },
  grantWeapon(id){
    const a = this.abyss();
    if (a.weapons[id]) return { ok:false, msg:'已经有了' };
    a.weapons[id] = 1;
    this.addItem(id, 1);
    World.refresh();
    return { ok:true };
  },
  upgradeWeapon(id){
    const a = this.abyss();
    const lv = a.weapons[id] || 0;
    if (!lv) return { ok:false, msg:'先找到这件装备' };
    if (lv >= (DATA.ABYSS.weaponMaxLv || 6)) return { ok:false, msg:'已经到顶了' };
    const cost = DATA.ABYSS.weaponUpgradeCost || {};
    const scaled = {};
    Object.keys(cost).forEach(k => scaled[k] = cost[k] * lv);
    if (!World.has(scaled)) return { ok:false, msg:'材料不够（需要 ' + World.costText(scaled) + '）' };
    World.pay(scaled);
    a.weapons[id] = lv + 1;
    Sound.play('level');
    World.refresh();
    return { ok:true, lv:lv + 1 };
  },
  /* 回合外 meta：武器等级 + 伴侣加成 */
  metaGrowth(){
    const a = this.abyss();
    const slots = this.partnerSlots();
    const bkey = slots.both ? 'both' : (slots.diva ? 'diva' : (slots.npc ? 'npc' : null));
    const cb = bkey ? (DATA.ABYSS.companionBonus[bkey] || {}) : {};
    let atk = 0, hp = 0, energy = 0, draw = 0;
    const parts = [];
    (DATA.ABYSS.weapons || []).forEach(w => {
      const lv = a.weapons[w.id] || 0;
      if (!lv) return;
      atk += (w.atk || 0) * lv;
      hp += (w.hp || 0) * lv;
      energy += Math.floor((w.energy || 0) * lv / 3);
      draw += Math.floor((w.draw || 0) * lv / 2);
      parts.push(w.name + ' Lv.' + lv);
    });
    const bonus = {
      maxHp: 80 + hp + (cb.maxHp || 0),
      energy: (DATA.ABYSS.energyPerTurn || 3) + energy + (cb.energy || 0),
      strength: (cb.strength || 0) + Math.floor(atk / 2),
      damageBonus: atk,
      drawBonus: draw,
      floor: a.floor,
      relics: parts,
      companionBonus: cb.desc || '',
      partnerKind: bkey || 'none'
    };
    return bonus;
  },
  /* 卡组构建：基础 10 张，爬塔中可加卡 */
  baseDeck(){
    return ['strike','strike','strike','strike','defend','defend','defend','defend','bash','quickstep'];
  },
  deck(){
    const a = this.abyss();
    if (!a.deck.length) a.deck = this.baseDeck();
    return a.deck;
  },
  addCard(id){
    const a = this.abyss();
    this.deck();
    if (a.deck.length >= 30) return { ok:false, msg:'卡组最多 30 张' };
    a.deck.push(id);
    World.refresh();
    return { ok:true };
  },
  removeCard(idx){
    const a = this.abyss();
    this.deck();
    if (idx < 0 || idx >= a.deck.length) return { ok:false };
    if (a.deck.length <= 5) return { ok:false, msg:'至少留 5 张' };
    a.deck.splice(idx, 1);
    World.refresh();
    return { ok:true };
  },
  enemyForFloor(floor){
    const list = DATA.ABYSS.enemies.filter(e => floor >= e.floor[0] && floor <= e.floor[1]);
    const pool = list.length ? list : [DATA.ABYSS.enemies[0]];
    const e = pool[floor % pool.length];
    const scale = 1 + Math.max(0, floor - 1) * 0.16;
    return Object.assign({}, e, {
      maxHp: Math.round(e.hp * scale),
      hp: Math.round(e.hp * scale),
      intents: e.intents.map(i => Object.assign({}, i, {
        value: i.value ? Math.round(i.value * (1 + (floor - 1) * 0.09)) : i.value
      }))
    });
  },
  /* 把 DATA.ABYSS.cards 的 id 列表翻译成引擎认识的卡牌数据对象 */
  deckData(){
    return this.deck().map(id => DATA.ABYSS.cards.find(c => c.id === id)).filter(Boolean);
  },
  startRun(){
    const a = this.abyss();
    a.inBattle = true;
    a.runs = (a.runs || 0) + 1;
    const meta = this.metaGrowth();
    const enemy = this.enemyForFloor(a.floor);
    let battle = null, started = null;
    if (typeof CardBattle !== 'undefined' && CardBattle.createBattle){
      try {
        /* 引擎的 meta 是模块级：先 setMetaGrowth，再 createBattle/startBattle */
        CardBattle.setMetaGrowth({
          weaponLevel: (DATA.ABYSS.weapons || []).reduce((s, w) => s + (a.weapons[w.id] || 0), 0),
          relics: meta.relics || [],
          companionBonus: {
            maxHp: meta.maxHp - 80,
            energy: meta.energy - (DATA.ABYSS.energyPerTurn || 3),
            strength: meta.strength,
            draw: meta.drawBonus,
            damage: meta.damageBonus
          },
          floor: a.floor
        });
        battle = CardBattle.createBattle({ floor:a.floor, rng:Math.random });
        /* 敌人转成引擎结构：保留 intents 意图序列 */
        const foe = {
          id: enemy.id, name: enemy.name, emoji: enemy.emoji,
          hp: enemy.hp, maxHp: enemy.maxHp, block:0, buffs:{},
          intents: enemy.intents
        };
        started = battle.startBattle(foe, {
          floor:a.floor,
          deck:this.deckData(),
          player:{ maxHp:80, hp:Math.min(80, Math.round(80 * (0.7 + 0.3 * (1 - (a.floor - 1) / 40)))) },
          handLimit:10
        });
        if (started && started.ok === false) battle = null;
      } catch(e){ console.error('[fx14 abyss]', e); battle = null; }
    }
    a.battle = battle;
    a.battleId = battle && battle.battleId ? battle.battleId : null;
    Hooks.fire('fx14Abyss', { phase:'start', floor:a.floor, meta:meta, enemy:enemy, ok:!!battle });
    return { meta:meta, enemy:enemy, battle:battle, started:started };
  },
  endRun(win){
    const a = this.abyss();
    a.inBattle = false;
    const floor = a.floor;
    if (win){
      const r = (typeof DATA.ABYSS.floorReward === 'function') ? DATA.ABYSS.floorReward(floor) : { coins:100 };
      if (r.coins) state.coins += r.coins;
      if (r.exp && typeof addExp === 'function') addExp(r.exp);
      Object.keys(r).forEach(k => { if (k !== 'coins' && k !== 'exp') this.addItem(k, r[k]); });
      a.best = Math.max(a.best || 0, floor);
      a.floor = Math.min(DATA.ABYSS.floors, floor + 1);
      if (floor >= DATA.ABYSS.floors && !a.cleared){
        a.cleared = true;
        this.addItem('abyss_core', 1);
        this.rollLore('tally');
        this.addAlbum('谷底', '第十二层的守卫碎成一个温热的核心，墙上的正字少了一笔。', '🕳️');
      }
      if (floor % 3 === 0) this.rollLore(['well','bell','portrait','tally'][(floor / 3) % 4]);
      this.addCard(floor % 2 === 0 ? 'cleave' : 'ironwill');
      Hooks.fire('fx14Abyss', { phase:'win', floor:floor, reward:r });
    } else {
      a.floor = Math.max(1, floor - 1);
      Hooks.fire('fx14Abyss', { phase:'lose', floor:floor });
    }
    World.refresh();
    return { win:win, floor:a.floor };
  },

  /* =========================================================
     十、每日 / 收获钩子
     ========================================================= */
  onNewDay(){
    const f = this.ensure();
    const today = this.today();
    if (f.caibaoDay !== today){ f.caibaoDay = today; f.caibaoToday = 0; }
    this.checkCourtshipWedding();
    this.checkAlbumLetter();
    this.checkGossipSets();
    /* 剧院嘉宾每日可在剧院点播；伊洛每日刷新夸奖计数 */
    f.fishPraised = {};
    World.refresh();
  },
  init(){
    const self = this;
    this.patchWedding();
    /* 八卦：包装 Shengxuan.tellGossip，听到就解锁图鉴 */
    if (typeof Shengxuan !== 'undefined' && !Shengxuan._fx14Patched){
      const orig = Shengxuan.tellGossip.bind(Shengxuan);
      Shengxuan.tellGossip = function(id){
        const r = orig(id);
        try { self.onGossipHeard(id); } catch(e){}
        return r;
      };
      Shengxuan._fx14Patched = true;
    }
    Hooks.on('newDay', () => { try { self.onNewDay(); } catch(e){ console.error('[fx14 newDay]', e); } });
    Hooks.on('harvest', (p) => { try { self.onHarvest(p && p.crop); } catch(e){ console.error('[fx14 harvest]', e); } });
    Hooks.on('fx14Fish', (p) => { try { self.onFishCaught(p && p.fish); } catch(e){} });
    Hooks.on('loaded', () => { self.ensure(); });
  }
};

/* world 层在 core 之后、ui 之前加载，立即注册钩子 */
FX14.init();
