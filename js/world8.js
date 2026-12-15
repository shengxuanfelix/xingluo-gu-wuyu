/* =========================================================
   world8.js —— 星洛谷狂想曲 FX1.4 规则层
   ---------------------------------------------------------
   晟轩 / 小知识 / 唯一伴侣 / 村长主持婚礼与离婚
   非天依结婚三天后，晟轩与洛天依的婚礼
   ========================================================= */
'use strict';

/* =========================================================
   零、晟轩
   ========================================================= */
const Shengxuan = {
  w(){ return state.world; },
  def(){ return DATA.shengxuan(); },
  rec(){ return World.npc('shengxuan'); },
  ensure(){
    const w = this.w();
    if (!w.sx || typeof w.sx !== 'object'){
      w.sx = { tips:[], lastInviteDay:'', lastTalkDay:'', lastTipDay:'', storyDone:[], meetings:0, decline:0 };
    }
    const s = w.sx;
    if (!Array.isArray(s.tips)) s.tips = [];
    if (!Array.isArray(s.storyDone)) s.storyDone = [];
    if (typeof s.meetings !== 'number') s.meetings = 0;
    if (typeof s.lastInviteNum !== 'number') s.lastInviteNum = -9;
    /* FX1.4 八卦：老档没有这两个字段，在这里懒补默认值 */
    if (!Array.isArray(s.gossipSeen)) s.gossipSeen = [];
    if (typeof s.gossipRing !== 'boolean') s.gossipRing = false;
    if (!w.sxInvite) w.sxInvite = null;
    return s;
  },
  hearts(){ return this.rec().hearts || 0; },
  addHearts(n){
    const r = this.rec();
    const before = r.hearts || 0;
    r.hearts = Math.max(0, Math.min(5, before + n));
    if (r.hearts > before){
      state.coins += 40 * (r.hearts - before);
      Sound.play('coin');
    }
    World.refresh();
  },
  tipCount(){ return this.ensure().tips.length; },
  tips(){ return this.ensure().tips.map(id => DATA.SX_TIP_MAP[id]).filter(Boolean); },
  unseen(){ return DATA.SX_TIPS.filter(t => this.ensure().tips.indexOf(t.id) < 0); },
  nextTip(){
    const pool = this.unseen();
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  },
  learn(tip, quiet){
    if (!tip) return null;
    const s = this.ensure();
    if (s.tips.indexOf(tip.id) >= 0) return tip;
    s.tips.push(tip.id);
    s.meetings++;
    if (tip.reward && World.applyReward){
      World.applyReward({
        coins:tip.reward.coins || 0,
        exp:tip.reward.exp || 0,
        toast: quiet ? '' : ('📓 记下了：' + tip.title)
      });
    }
    return tip;
  },
  /* 每天一次：讲一条没讲过的 */
  dailyTip(){
    const s = this.ensure();
    const key = todayStr();
    if (s.lastTipDay === key) return null;
    const tip = this.nextTip();
    if (!tip) return null;
    s.lastTipDay = key;
    this.learn(tip, true);
    this.addHearts(1);
    return tip;
  },
  line(pool){
    const arr = DATA.SX_LINES[pool] || DATA.SX_LINES.fan;
    return PlayerName.fill(arr[Math.floor(Math.random() * arr.length)]);
  },
  fanLine(){ return this.line('fan'); },
  /* 故事线：返回下一段可看的 */
  nextStory(){
    const s = this.ensure();
    const w = this.w();
    const married = !!(w.partner || w.divaPartner);
    const marriedOther = married && (w.partner || w.divaPartner) !== 'tianyi';
    for (const st of DATA.SX_STORY){
      if (s.storyDone.indexOf(st.id) >= 0) continue;
      const n = st.need || {};
      if (n.tips && this.tipCount() < n.tips) continue;
      if (n.day && state.day < n.day) continue;
      if (n.tianyiHeart && Diva.hearts('tianyi') < n.tianyiHeart) continue;
      if (n.married && !married) continue;
      if (n.marriedOther && !marriedOther) continue;
      return st;
    }
    return null;
  },
  finishStory(id){
    const s = this.ensure();
    if (s.storyDone.indexOf(id) < 0) s.storyDone.push(id);
    this.addHearts(1);
    World.applyReward({ coins:120, exp:60, toast:'📖 又听懂了一点' });
    World.refresh();
  },
  /* 邀请：每两天最多一次，六成概率 */
  maybeInvite(){
    const s = this.ensure();
    if (s.lastInviteDay === todayStr()) return null;
    if (state.day < 2) return null;
    if (state.day - (s.lastInviteNum || -9) < 2) return null;
    if (this.w().sxInvite) return null;
    if (Math.random() > 0.6) return null;
    s.lastInviteDay = todayStr();
    s.lastInviteNum = state.day;
    const w = this.w();
    w.sxInvite = {
      day: state.day,
      line: this.line('invite'),
      tip: this.nextTip()
    };
    return w.sxInvite;
  },
  takeInvite(){
    const w = this.w();
    const it = w.sxInvite;
    w.sxInvite = null;
    return it;
  },
  acceptInvite(){
    this.ensure().lastInviteDay = todayStr();
    const w = this.w();
    w.sxInvite = null;
    w.scene = 'villagehome';
    if (typeof UI5 !== 'undefined' && UI5.goScene) UI5.goScene('villagehome');
  },
  declineInvite(){
    const s = this.ensure();
    s.lastInviteDay = todayStr();
    s.decline++;
    this.w().sxInvite = null;
    toast('🎩 晟轩：得嘞，那改天。');
  },

  /* =======================================================
     FX1.4 · 聊八卦
     -------------------------------------------------------
     · 第一条固定是「洛天依 × 乐正绫 · 天生一对」
     · 读完第一条赠送一枚「次元戒」（虚拟歌姬结婚用），只发一次
     · 之后的八卦从没听过的里随机抽，全听完后可反复重听
     ======================================================= */
  gossips(){ return DATA.SX_GOSSIPS || []; },
  gossipSeen(){ return this.ensure().gossipSeen; },
  gossipCount(){ return this.gossipSeen().length; },
  /* 抽一条：seen 为空必定返回第一条；否则优先未听过的，全听完则随机重听 */
  nextGossip(){
    const all = this.gossips();
    if (!all.length) return null;
    const seen = this.gossipSeen();
    if (!seen.length) return all[0];
    const unseen = all.filter(g => seen.indexOf(g.id) < 0);
    const pool = unseen.length ? unseen : all;
    return pool[Math.floor(Math.random() * pool.length)];
  },
  gossipById(id){ return DATA.SX_GOSSIP_MAP ? DATA.SX_GOSSIP_MAP[id] : null; },
  /* 听一条八卦：记进 seen；首次读完第一条时发放次元戒 */
  tellGossip(id){
    const g = this.gossipById(id);
    if (!g) return null;
    const s = this.ensure();
    const firstTime = s.gossipSeen.indexOf(g.id) < 0;
    if (firstTime) s.gossipSeen.push(g.id);
    let reward = null;
    if (g.first && g.gift && !s.gossipRing){
      s.gossipRing = true;
      World.add(g.gift.id, g.gift.n || 1);
      reward = { id:g.gift.id, name:g.gift.name, emoji:g.gift.emoji, n:g.gift.n || 1,
                 quote:DATA.SX_GOSSIP_QUOTE };
      Sound.play('coin');
      World.refresh();
      /* 一次性奖励立刻落盘，避免刚领到就关窗时丢记录导致重复发放 */
      try{ if (typeof save === 'function') save(); }catch(e){}
    } else if (firstTime){
      World.refresh();
    }
    return { item:g, firstTime:firstTime, reward:reward,
             first:g.first === true, seen:this.gossipCount(), total:this.gossips().length };
  },
  hasGossipRing(){ return this.ensure().gossipRing === true; }
};

/* =========================================================
   一、婚姻：唯一伴侣、村长主持、离婚
   ---------------------------------------------------------
   · 伴侣槽只有一个：w.partner（村民）或 w.divaPartner（歌姬）
   · 求婚只是「登记」，真正的婚礼在村长家由晟轩主持
   · 与天依以外的人结婚，三天后触发晟轩与天依的婚礼
   ========================================================= */
const Wedding = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.wedding || typeof w.wedding !== 'object'){
      w.wedding = { pending:null, tianyiDay:0, tianyiDone:false, history:[], divorceDay:0, divorceCount:0 };
    }
    const g = w.wedding;
    if (!Array.isArray(g.history)) g.history = [];
    if (g.pending === undefined) g.pending = null;
    if (g.tianyiDay === undefined) g.tianyiDay = 0;
    if (g.tianyiDone === undefined) g.tianyiDone = false;
    if (typeof g.divorceCount !== 'number') g.divorceCount = 0;
    /* 唯一伴侣：老存档如果两边都有，保留村里的伴侣 */
    if (w.partner && w.divaPartner){
      w.divaPartner = null;
      if (w.divas && w.divas.tianyi) w.divas.tianyi.confessed = false;
      if (w.divaLover && w.divaLover !== w.partner) w.divaLover = null;
    }
    return g;
  },
  partnerId(){
    const w = this.w();
    return w.partner || w.divaPartner || null;
  },
  partnerName(){
    const id = this.partnerId();
    if (!id) return '';
    const d = DATA.divaById(id) || DATA.ROMANCE.find(r => r.id === id);
    return d ? d.name : '';
  },
  kind(){
    const w = this.w();
    if (w.partner) return 'npc';
    if (w.divaPartner) return 'diva';
    return null;
  },
  pending(){ return this.ensure().pending; },
  /* 求婚：只是登记，不立刻成婚 */
  request(kind, id){
    const w = this.w();
    this.ensure();
    if (this.partnerId()){
      toast('💍 你已经有伴侣了。要换人，先去村长家把话说清楚');
      Sound.play('error');
      return { ok:false, msg:'你已经有伴侣了' };
    }
    if (w.wedding.pending){
      toast('💍 婚礼已经定下了，先去村长家把这场办完');
      Sound.play('error');
      return { ok:false, msg:'已经有一场婚礼等着办' };
    }
    if (kind === 'diva'){
      const d = Diva.def(id);
      if (!d) return { ok:false, msg:'找不到这个人' };
      if (w.tianyiLocked && id === 'tianyi'){
        toast('💔 天依已经嫁给晟轩了');
        Sound.play('error');
        return { ok:false, msg:'她已经嫁给晟轩了' };
      }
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
    w.wedding.pending = { kind:kind, id:id, day:state.day };
    Sound.play('level');
    toast('💍 去村长家找晟轩，婚礼由他主持');
    World.refresh();
    return { ok:true, pending:true, kind:kind, id:id };
  },
  /* 晟轩主持婚礼 */
  host(){
    const w = this.w();
    const g = this.ensure();
    const p = g.pending;
    if (!p) return { ok:false, msg:'今天没有要办的婚礼' };
    if (this.partnerId()) return { ok:false, msg:'你已经有伴侣了' };

    if (p.kind === 'diva'){
      const d = Diva.def(p.id);
      const r = Diva.rec(p.id);
      if (!d) return { ok:false, msg:'找不到这个人' };
      if (World.inv('diva_ring') < 1) return { ok:false, msg:'次元戒不见了' };
      if (w.tianyiLocked && p.id === 'tianyi') return { ok:false, msg:'她已经嫁给晟轩了' };
      World.take('diva_ring', 1);
      w.divaPartner = p.id;
      w.partner = null;
      r.marriedDay = state.day;
      r.confessed = true;
      w.divaLover = p.id;
      if (w.story && w.story.diary){
        w.story.diary.unshift({ at:Date.now(), text:'在村长家，和 ' + d.name + ' 举行了婚礼 · 晟轩主持' });
      }
    } else {
      const def = Romance.def(p.id);
      if (!def) return { ok:false, msg:'找不到这个人' };
      const r = Romance.rec(p.id);
      if (World.inv('ring') < 1) return { ok:false, msg:'星纹戒指不见了' };
      World.take('ring', 1);
      w.partner = p.id;
      w.divaPartner = null;
      w.divaLover = null;
      r.marriedDay = state.day;
      r.bond = Math.max(60, r.bond || 0);
      if (w.story && w.story.diary){
        w.story.diary.unshift({ at:Date.now(), text:'在村长家，和 ' + def.name + ' 举行了婚礼 · 晟轩主持' });
      }
    }

    g.history.push({ day:state.day, kind:p.kind, id:p.id });
    g.pending = null;
    World.add('sx_candy', 3);
    Happiness.add(12, true);
    Sound.play('level');

    /* 和天依以外的人结婚：三天后，晟轩去追天依 */
    if (p.id !== 'tianyi' && !g.tianyiDone){
      g.tianyiDay = state.day + 3;
    }
    World.refresh();
    return { ok:true, kind:p.kind, id:p.id };
  },
  cancel(){
    const g = this.ensure();
    g.pending = null;
    World.refresh();
    return { ok:true };
  },
  /* 离婚：也要在村长家 */
  divorce(){
    const w = this.w();
    const g = this.ensure();
    const id = this.partnerId();
    if (!id) return { ok:false, msg:'你现在没有伴侣' };
    const kind = this.kind();
    let name = '';
    if (kind === 'npc'){
      const def = Romance.def(id);
      const r = Romance.rec(id);
      name = def ? def.name : '';
      r.hearts = Math.max(0, (r.hearts || 0) - 3);
      r.marriedDay = 0;
      w.partner = null;
    } else {
      const def = Diva.def(id);
      const r = Diva.rec(id);
      name = def ? def.name : '';
      r.hearts = Math.max(0, (r.hearts || 0) - 3);
      r.marriedDay = 0;
      r.confessed = false;
      w.divaPartner = null;
      w.divaLover = null;
    }
    g.divorceDay = state.day;
    g.divorceCount++;
    Happiness.add(-8, true);
    if (w.story && w.story.diary){
      w.story.diary.unshift({ at:Date.now(), text:'在村长家，和 ' + name + ' 分开了 · 晟轩见证' });
    }
    World.refresh();
    return { ok:true, name:name, kind:kind };
  },
  /* 天依婚礼倒计时 */
  tianyiDaysLeft(){
    const g = this.ensure();
    if (g.tianyiDone || !g.tianyiDay) return 0;
    return Math.max(0, g.tianyiDay - state.day);
  },
  checkTianyiWedding(){
    const w = this.w();
    const g = this.ensure();
    if (g.tianyiDone || !g.tianyiDay) return null;
    if (state.day < g.tianyiDay) return null;
    g.tianyiDone = true;
    g._showPending = true;
    w.tianyiLocked = true;
    if (w.divaLover === 'tianyi') w.divaLover = null;
    const r = Diva.rec('tianyi');
    r.confessed = false;
    r.pending = null;
    r.marriedDay = state.day;
    r.hearts = Math.max(r.hearts, 10);
    w.tianyiWeddingDay = state.day;
    World.add('sx_photo', 1);
    if (w.story && w.story.diary){
      w.story.diary.unshift({ at:Date.now(), text:'晟轩和洛天依在村长家举行了婚礼' });
    }
    World.refresh();
    return { day:state.day };
  }
};

/* 用村长家的流程替换掉旧的直接求婚 */
(function patchProposal(){
  if (typeof Romance !== 'undefined'){
    Romance.propose = function(npcId){
      return Wedding.request('npc', npcId);
    };
  }
  if (typeof Diva !== 'undefined'){
    const baseCanMarry = Diva.canMarry.bind(Diva);
    Diva.canMarry = function(id){
      const w = World.w();
      if (w.tianyiLocked && id === 'tianyi') return false;
      if (w.partner || w.divaPartner) return false;
      return baseCanMarry(id);
    };
    Diva.marry = function(id){
      const d = this.def(id); if (!d) return null;
      const r = this.rec(id);
      const w = this.ensure();
      if (w.tianyiLocked && id === 'tianyi') return { ok:false, msg:'天依已经嫁给晟轩了。' };
      if (w.divaPartner === id) return { ok:false, msg:'你们已经结婚了' };
      if (w.partner) return { ok:false, msg:'你已经有伴侣了。要换人，先去村长家把话说清楚。' };
      if (!r.confessed) return { ok:false, msg:'先告白，再谈结婚。' };
      if (r.hearts < 10) return { ok:false, msg:'好感还没到 10 心。' };
      if (World.inv('diva_ring') < 1) return { ok:false, msg:'需要一枚次元戒（加工坊：银锭 + 晶砂 + 月光石）' };
      const req = Wedding.request('diva', id);
      if (!req || !req.ok) return req || { ok:false, msg:'现在还不行' };
      return { ok:true, pending:true, def:d };
    };
    /* 天依嫁人后不能再约会 / 告白 */
    const baseDate = Diva.date.bind(Diva);
    Diva.date = function(id){
      const w = World.w();
      if (w.tianyiLocked && id === 'tianyi'){
        toast('💔 天依已经嫁给晟轩了，有些地方不能再一起去');
        Sound.play('error');
        return null;
      }
      return baseDate(id);
    };
    const baseConfess = Diva.confess.bind(Diva);
    Diva.confess = function(id){
      const w = World.w();
      if (w.tianyiLocked && id === 'tianyi') return { ok:false, msg:'天依已经嫁给晟轩了。' };
      if (w.partner || w.divaPartner) return { ok:false, msg:'你已经有伴侣了。要换人，先去村长家把话说清楚。' };
      return baseConfess(id);
    };
    const baseStatus = Diva.status.bind(Diva);
    Diva.status = function(id){
      if (World.w().tianyiLocked && id === 'tianyi') return '晟轩的新娘';
      return baseStatus(id);
    };
    const baseCheck = Diva.checkEvent.bind(Diva);
    Diva.checkEvent = function(id, quiet){
      if (World.w().tianyiLocked && id === 'tianyi') return;
      return baseCheck(id, quiet);
    };
  }
})();

/* =========================================================
   二、钩子
   ========================================================= */
(function wire(){
  const migrate = World.migrateWorld.bind(World);
  World.migrateWorld = function(w, old){
    const out = migrate(w, old);
    if (!out.sx || typeof out.sx !== 'object'){
      out.sx = { tips:[], lastInviteDay:'', lastTalkDay:'', lastTipDay:'', storyDone:[], meetings:0, decline:0 };
    }
    if (!out.wedding || typeof out.wedding !== 'object'){
      out.wedding = { pending:null, tianyiDay:0, tianyiDone:false, history:[], divorceDay:0, divorceCount:0 };
    }
    if (!Array.isArray(out.sx.tips)) out.sx.tips = [];
    if (!Array.isArray(out.sx.storyDone)) out.sx.storyDone = [];
    if (typeof out.sx.lastInviteNum !== 'number') out.sx.lastInviteNum = -9;
    if (!Array.isArray(out.wedding.history)) out.wedding.history = [];
    if (out.wedding.pending === undefined) out.wedding.pending = null;
    if (out.wedding.tianyiDay === undefined) out.wedding.tianyiDay = 0;
    if (out.wedding.tianyiDone === undefined) out.wedding.tianyiDone = false;
    if (out.tianyiLocked === undefined) out.tianyiLocked = false;
    if (!out.sxInvite) out.sxInvite = null;
    /* 唯一伴侣：两边都有时保留村里的 */
    if (out.partner && out.divaPartner) out.divaPartner = null;
    return out;
  };

  Hooks.on('loaded', () => {
    Shengxuan.ensure();
    Wedding.ensure();
    Wedding.checkTianyiWedding();
    /* 老存档里同时有两位伴侣：写成一段日记，避免突兀 */
    const w = World.w();
    if (w.partner && !w.divaPartner && w.divas && w.divas.tianyi &&
        w.divas.tianyi.marriedDay && !w.wedding._migratedOne){
      w.wedding._migratedOne = true;
      if (w.story && w.story.diary){
        w.story.diary.unshift({ at:Date.now(), text:'村规改了：一个人只能有一位伴侣。你和剧院那位，回到了朋友。' });
      }
    }
  });

  Hooks.on('newDay', () => {
    Wedding.checkTianyiWedding();
    const inv = Shengxuan.maybeInvite();
    if (inv && typeof UI7 !== 'undefined' && UI7.openInvite){
      setTimeout(() => UI7.openInvite(), 1100);
    }
  });
})();
