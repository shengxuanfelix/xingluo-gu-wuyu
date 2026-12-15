/* =========================================================
   world7.js —— 第八轮规则层
   ---------------------------------------------------------
   幸福指数 / 星海剧院与八位歌姬 / 伴侣陪伴 / 深聊增强
   不含 DOM；界面交给 ui6.js
   ========================================================= */
'use strict';

/* =========================================================
   零、幸福指数
   ---------------------------------------------------------
   听歌、约会、和伴侣待在一起都会涨；一个人闷头干活会慢慢掉。
   它不是摆设：体力上限、经验、售价都跟着走。
   ========================================================= */
const Happiness = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w) return { happiness:50, happyDay:'', happyLog:[] };
    if (typeof w.happiness !== 'number') w.happiness = 50;
    if (!w.happyDay) w.happyDay = '';
    if (typeof w.happyDayNum !== 'number') w.happyDayNum = -99;
    if (!Array.isArray(w.happyLog)) w.happyLog = [];
    return w;
  },
  get(){ return Math.max(0, Math.min(100, Math.round(this.ensure().happiness))); },
  set(n){
    const w = this.ensure();
    w.happiness = Math.max(0, Math.min(100, Math.round(n)));
    World.refresh();
  },
  add(n, quiet){
    if (!n) return this.get();
    const w = this.ensure();
    const before = this.get();
    w.happiness = Math.max(0, Math.min(100, before + n));
    const after = this.get();
    if (!quiet && after !== before){
      const d = after - before;
      toast((d > 0 ? '😊 幸福 +' + d : '😔 幸福 ' + d) + '　·　现在 ' + after);
    }
    if (after > before){ w.happyDay = todayStr(); w.happyDayNum = state.day; }
    if (typeof UI6 !== 'undefined' && UI6.updateHUD) UI6.updateHUD();
    return after;
  },
  lv(){ return Math.min(5, Math.floor(this.get() / 20)); },
  title(){
    return ['心里空落落', '还算安稳', '有点盼头', '过得不错', '心里是暖的', '满满当当'][this.lv()];
  },
  staminaBonus(){ return Math.floor(this.get() / 25) * 2; },   // 0 ~ 8
  expMul(){ return 1 + this.get() / 500; },                    // 1.00 ~ 1.20
  priceMul(){ return 1 + this.get() / 600; },                  // 1.00 ~ 1.17
  /* 每天结算：昨天有互动就不掉，否则 -3；有伴侣 +2；听歌会有额外留存 */
  daily(){
    const w = this.ensure();
    const touched = (w.happyDayNum || -99) >= state.day - 1;
    let d = touched ? 0 : -2;
    const pr = PartnerPresence.who();
    if (pr) d += 2;
    if (w.divaPartner) d += 1;
    if (d) this.add(d, true);
  }
};

/* 幸福指数接进体力 / 经验 / 售价 */
(function patchHappiness(){
  const ensure = World.ensureMaxStamina.bind(World);
  World.ensureMaxStamina = function(){
    ensure();
    const bonus = Happiness.staminaBonus();
    if (bonus){
      state.maxStamina += bonus;
      if (state.stamina > state.maxStamina) state.stamina = state.maxStamina;
    }
  };
  const basePrice = World.priceOf.bind(World);
  World.priceOf = function(id){
    return Math.max(1, Math.round(basePrice(id) * Happiness.priceMul()));
  };
  if (typeof addExp === 'function'){
    const baseExp = addExp;
    addExp = function(n){
      return baseExp(Math.max(1, Math.round((n || 0) * Happiness.expMul())));
    };
  }
})();

/* =========================================================
   一、星海剧院 · 八位歌姬
   ========================================================= */
const Diva = {
  w(){ return state.world; },
  /* 歌姬系统的「今天」用游戏内天数，不用现实日历。
     剧院的开演条件（第几天）走 state.day，若每日次数与相处值的「隔一天」
     仍按今天日期算，玩家在同一个现实日里连睡十天也涨不了一点相处值——
     条件全亮、人却永远锁着。两套时钟必须统一到游戏内日历。 */
  dayKey(){
    const n = (typeof state !== 'undefined' && state) ? Math.max(1, Number(state.day) || 1) : 1;
    return 'd' + n;
  },
  ensure(){
    const w = this.w();
    if (!w) return {};
    if (!w.divas || typeof w.divas !== 'object') w.divas = {};
    if (w.divaPartner === undefined) w.divaPartner = null;
    if (w.divaLover === undefined) w.divaLover = null;
    if (!Array.isArray(w.divaMomentQueue)) w.divaMomentQueue = [];
    if (!w.divaSeen) w.divaSeen = {};
    if (!w.divaListens) w.divaListens = {};
    if (typeof w.divaListenDay !== 'string') w.divaListenDay = '';
    if (typeof w.divaListenCount !== 'number') w.divaListenCount = 0;
    return w;
  },
  def(id){ return DATA.divaById(id); },
  list(){ return DATA.DIVAS; },
  rec(id){
    const w = this.ensure();
    if (!w.divas[id]){
      w.divas[id] = {
        hearts:0, events:[], pending:null, confessed:false,
        lastListenDay:'', lastChatDay:'', lastGiftDay:'', lastDateDay:'',
        listenCount:0, chatCount:0, songs:{}, marriedDay:0, lastSay:'', meetDay:state.day
      };
    }
    const r = w.divas[id];
    if (!Array.isArray(r.events)) r.events = [];
    if (!r.songs || typeof r.songs !== 'object') r.songs = {};
    return r;
  },
  hearts(id){ return this.rec(id).hearts; },
  maxHearts(){ return 10; },
  status(id){
    const r = this.rec(id);
    if (this.w().divaPartner === id) return '跨越次元';
    if (r.confessed) return '恋人';
    if (r.hearts >= 10) return '等一个回答';
    if (r.hearts >= 7) return '快要说出口';
    if (r.hearts >= 4) return '常客';
    if (r.hearts >= 1) return '认识的人';
    return '第一次见面';
  },
  unlockText(id){
    const d = this.def(id);
    if (!d) return '';
    if (!d.unlock) return '随时可以进剧院';
    let base = '';
    if (d.unlock.day) base = '第 ' + d.unlock.day + ' 天起开演';
    else if (d.unlock.happy) base = '累计幸福到 ' + d.unlock.happy + ' 后开演';
    const idx = DATA.DIVAS.findIndex(x => x.id === id);
    const prev = idx > 0 ? DATA.DIVAS[idx - 1] : null;
    if (prev && this.hearts(prev.id) < 2) base += ' · 先和' + prev.name + '熟到 2♥';
    return base || '还没到开演的时候';
  },
  /* 解锁条件拆开返回：UI 需要把「还差什么」写清楚，
     否则第 14 天看到「第 2 天起开演」的进度条是满的、卡却还锁着。 */
  unlockState(id){
    const d = this.def(id);
    if (!d) return { ok:false, reasons:['没有这个人'], prev:null, prevHearts:0, prevName:'' };
    const idx = DATA.DIVAS.findIndex(x => x.id === id);
    const prev = idx > 0 ? DATA.DIVAS[idx - 1] : null;
    const ph = prev ? this.hearts(prev.id) : 0;
    /* 卡点文案会显示在「？？？」的卡上：前一位还没见过面就把名字说出来，
       等于提前把阵容抖了。没解锁之前只写「上一位」。 */
    const prevShown = prev ? (this.unlocked(prev.id) ? prev.name : '上一位') : '';
    const reasons = [];
    if (!d.unlock) return { ok:true, reasons:reasons, prev:null, prevHearts:0, prevName:'' };
    if (prev && ph < 2) reasons.push('先和' + prevShown + '熟到 2♥（现在 ' + ph + '/2）');
    if (d.unlock.day && state.day < d.unlock.day){
      reasons.push('第 ' + d.unlock.day + ' 天开演（现在第 ' + state.day + ' 天）');
    }
    if (d.unlock.happy && Happiness.get() < d.unlock.happy){
      reasons.push('幸福攒到 ' + d.unlock.happy + '（现在 ' + Happiness.get() + '）');
    }
    return { ok:reasons.length === 0, reasons:reasons,
             prev:prev ? prev.id : null, prevHearts:ph, prevName:prevShown };
  },
  unlocked(id){
    const d = this.def(id);
    if (!d) return false;
    if (!d.unlock) return true;
    return this.unlockState(id).ok;
  },
  unlockedList(){ return DATA.DIVAS.filter(d => this.unlocked(d.id)); },
  unlockedCount(){ return this.unlockedList().length; },
  addHearts(id, n, quiet){
    const d = this.def(id); if (!d) return;
    const r = this.rec(id);
    const before = r.hearts;
    r.hearts = Math.max(0, Math.min(10, r.hearts + n));
    if (r.hearts === before) return;
    if (n > 0){
      Sound.play('coin');
      this.checkEvent(id, quiet);
    }
    World.refresh();
  },
  checkEvent(id, quiet){
    const d = this.def(id); if (!d) return;
    const r = this.rec(id);
    if (r.pending !== null && r.pending !== undefined) return;
    const list = d.events || [];
    for (let i = 0; i < list.length; i++){
      if (r.events.indexOf(i) >= 0) continue;
      const e = list[i];
      if (r.hearts < e.h) continue;
      if (e.cond && e.cond.weather && state.weather !== e.cond.weather) continue;
      if (e.cond && e.cond.day && state.day < e.cond.day) continue;
      r.pending = i;
      if (!this.w()._loading && Hooks){
        if (!quiet) toast('🎭 ' + d.name + ' 好像有话想跟你说');
        Hooks.fire('divaEvent', { id:id, idx:i });
      }
      return;
    }
  },
  pendingEvent(id){
    const r = this.rec(id);
    if (r.pending === null || r.pending === undefined) return null;
    return (this.def(id).events || [])[r.pending] || null;
  },
  finishEvent(id, choiceIdx){
    const r = this.rec(id);
    if (r.pending === null || r.pending === undefined) return null;
    const e = (this.def(id).events || [])[r.pending];
    if (!e) return null;
    const c = e.choices[choiceIdx];
    r.events.push(r.pending);
    r.pending = null;
    if (c && c.delta) this.addHearts(id, c.delta, true);
    if (c && c.special === 'rain'){
      const w = this.ensure();
      w.divaSeen.tianyiRain = true;
    }
    this.checkEvent(id);
    World.refresh();
    return c || null;
  },

  /* ---------- 听歌 ---------- */
  todaySong(id){
    const d = this.def(id);
    if (!d || !d.songs || !d.songs.length) return null;
    const idx = (state.day + id.length) % d.songs.length;
    return d.songs[idx];
  },
  listen(id, songIdx){
    const d = this.def(id); if (!d) return null;
    if (!this.unlocked(id)){ toast('🔒 ' + this.unlockText(id)); Sound.play('error'); return null; }
    const r = this.rec(id);
    const w = this.ensure();
    const key = this.dayKey();
    if (w.divaListenDay !== key){ w.divaListenDay = key; w.divaListenCount = 0; }
    const firstForDiva = r.lastListenDay !== key;
    if (!firstForDiva){
      toast(d.name + '：这首今天唱过啦，先让她歇歇嗓子');
      Sound.play('error');
      return null;
    }
    if (w.divaListenCount >= 4){
      toast('今天已经听了四场，耳朵也该歇歇了');
      Sound.play('error');
      return null;
    }
    const song = d.songs[songIdx] || this.todaySong(id);
    if (!song) return null;
    w.divaListenCount++;
    r.lastListenDay = key;
    r.listenCount++;
    r.songs[song.t] = (r.songs[song.t] || 0) + 1;

    const eff = song.eff || {};
    let happy = eff.happy || 6;
    let stam = eff.stamina || 8;
    const encore = Math.random() < 0.12;
    if (encore){ happy += 4; stam += 4; }
    Happiness.add(happy, true);
    state.stamina = Math.min(state.maxStamina, state.stamina + stam);
    const heartsBefore = r.hearts;
    this.addHearts(id, 1, true);
    Sound.play('level');
    return {
      song:song, happy:happy, stamina:stam, encore:encore,
      hearts:r.hearts, dh:r.hearts - heartsBefore, total:r.listenCount,
      line:PlayerName.fill(d.greet[Math.floor(Math.random() * d.greet.length)])
    };
  },

  /* ---------- 聊天 ---------- */
  topics(id){
    const r = this.rec(id);
    return [
      { id:'daily', name:'聊近况', emoji:'🍵', ok:true, tip:'每天一次，稳定涨好感' },
      { id:'heart', name:'说心里话', emoji:'💗', ok:r.hearts >= 3, tip:r.hearts >= 3 ? '会问到她在意的事' : '好感 3♥ 后解锁' },
      { id:'song',  name:'聊那首歌', emoji:'🎵', ok:r.hearts >= 1, tip:r.hearts >= 1 ? '聊聊她唱过的曲子' : '先听一场再说' }
    ];
  },
  chat(id, topic){
    const d = this.def(id); if (!d) return null;
    if (!this.unlocked(id)){ toast('🔒 ' + this.unlockText(id)); return null; }
    const r = this.rec(id);
    const key = this.dayKey();
    if (r.lastChatDay === key){ toast(d.name + '：今天已经聊过了，她还要练声'); return null; }
    const t = this.topics(id).find(x => x.id === topic);
    if (!t || !t.ok){ toast('还不到说这个的时候'); Sound.play('error'); return null; }
    r.lastChatDay = key;
    r.chatCount++;
    const pool = (d.chat && d.chat[topic]) || d.chat.daily;
    let line = pool[Math.floor(Math.random() * pool.length)];
    line = PlayerName.fill(line);
    const q = d.quirk && d.quirk.length;
    if (q && Math.random() < 0.4){
      const qq = d.quirk[Math.floor(Math.random() * d.quirk.length)];
      line = (Math.random() < 0.5 ? qq + '，' : '') + line;
    }
    r.lastSay = line.slice(0, 24);
    const gain = topic === 'heart' ? 2 : 1;
    const heartsBefore = r.hearts;
    this.addHearts(id, gain, true);
    Happiness.add(1, true);
    return { line:line, gained:r.hearts - heartsBefore, wanted:gain, hearts:r.hearts };
  },

  /* ---------- 送礼 ---------- */
  gift(id, itemId){
    const d = this.def(id); if (!d) return null;
    if (!this.unlocked(id)){ toast('🔒 ' + this.unlockText(id)); return null; }
    const r = this.rec(id);
    const key = this.dayKey();
    if (r.lastGiftDay === key){ toast(d.name + '：今天已经收过礼物啦'); return null; }
    if (World.inv(itemId) < 1){ toast('背包里没有这件东西'); Sound.play('error'); return null; }
    World.take(itemId, 1);
    r.lastGiftDay = key;
    let delta = 1, word = '收下了';
    if ((d.likes || []).indexOf(itemId) >= 0){ delta = 3; word = '眼睛亮了一下'; }
    else if ((d.dislikes || []).indexOf(itemId) >= 0){ delta = -1; word = '愣了一下，还是接了'; }
    else if (DATA.item(itemId).kind === 'gift'){ delta = 2; word = '笑出了声'; }
    const heartsBefore = r.hearts;
    this.addHearts(id, delta, true);
    Happiness.add(delta > 0 ? 2 : 0, true);
    return { delta:delta, dh:r.hearts - heartsBefore, word:word, hearts:r.hearts };
  },

  /* ---------- 约会 ---------- */
  dateLines:{
    tianyi:['她把话筒留在台上，跟你走到剧院后面的河堤。风把她的头发吹到脸上，她也不拨。',
      '她买了两笼小笼包，坐在台阶上，一个接一个地吃，偶尔抬头看你一眼。'],
    miku:['她把节拍器揣在口袋里，走路的时候一直在响。她说这样走路都有节奏。',
      '她拉着你绕剧院跑了三圈，说这叫热身。第三圈的时候她开始唱歌。'],
    teto:['她把法棍掰成两半，大的那半塞给你，自己咬小的那半，还说她吃不了那么多。',
      '她带你绕到剧院后门，指给你看她小时候涂在墙上的一个歪歪扭扭的音符。'],
    ling:['她带你去吃最辣的那家，辣得你直吸气，她在对面笑到拍桌子。',
      '她坐在台阶上弹吉他，弹到一半停下来，说要听你唱。'],
    yanhe:['她没说什么，只是带你去剧院天台，两个人坐着看灯一盏盏灭。',
      '她把薄荷糖分你一颗，自己也含一颗，然后说：「这样说话都是凉的。」'],
    qingxian:['她把贝斯靠在墙边，坐在台阶上很久才说了一句：「今天风很好。」',
      '她带你去旧书店，站在书架前忘了时间，最后买了一本送给你，没说为什么。'],
    longya:['他嫌排队麻烦，还是陪你把整条街走完，一路都在替你拎东西。',
      '他带你去码头看船，说年轻时在这儿送过人，然后就不说话了。'],
    moke:['他把耳机分你一只，屏幕上的波形一跳一跳：「这段是我昨晚写的，还没给人听过。」',
      '他拉你去看夜里亮着的信号塔，说那是他最喜欢的地方，因为「一直有人在」。']
  },
  date(id){
    const d = this.def(id); if (!d) return null;
    if (!this.unlocked(id)){ toast('🔒 ' + this.unlockText(id)); return null; }
    const r = this.rec(id);
    const key = this.dayKey();
    if (r.lastDateDay === key){ toast(d.name + '：今天已经一起出去过了'); return null; }
    if (r.hearts < 2){ toast('还不熟，先多听几场吧'); Sound.play('error'); return null; }
    const cost = 120;
    if (state.coins < cost){ toast('💰 约会要 ' + cost + ' 金币，先去挣点'); Sound.play('error'); return null; }
    if (state.stamina < 8){ toast('😵 体力不够了'); Sound.play('error'); return null; }
    state.coins -= cost;
    state.stamina -= 8;
    r.lastDateDay = key;
    const heartsBefore = r.hearts;
    this.addHearts(id, 2, true);
    Happiness.add(8, true);
    const scene = this.dateLines[id] || this.dateLines.tianyi;
    const text = scene[Math.floor(Math.random() * scene.length)];

    /* 洛天依专属的两个瞬间：第一次去海岛、下雨天 */
    let moment = null;
    if (id === 'tianyi'){
      moment = this.tianyiMoment();
    }
    World.refresh();
    return { text:text, moment:moment, hearts:r.hearts, dh:r.hearts - heartsBefore };
  },

  /* 第一次看海：船靠岸先落雨，她把那句话说在雨里 */
  seaMoment(){
    return {
      id:'tianyi_island', title:'第一次看见海', emoji:'🌧️', color:'#66CCFF',
      text:'船靠岸的时候，天忽然阴了。雨点砸在船舷上，她把鞋脱下来拎在手里，回头看你，眼睛亮得反常。',
      line:'走吧，就算我们无法让大雨停下，还有我，陪你在雨里放肆奔跑啊',
      note:'你们在雨里跑过整条沙滩。到了海边她停下来，喘着气说：「原来海是这个声音。比我唱过的任何一首都大。」',
      happy:14
    };
  },

  /* 「带她去潮汐岛」按钮的确定入口：不走钩子，不受好感/伴侣/天气拦截 */
  firstSea(){
    const w = this.ensure();
    if (w.divaSeen.tianyiIsland) return null;
    w.divaSeen.tianyiIsland = true;
    w.divaSeen.tianyiRain = true;
    /* 用游戏内天数（Diva.dayKey），不用现实日历 —— 见 dayKey 上的注释 */
    w.divaSeen.tianyiSeaDay = Diva.dayKey();
    /* 雨先来：第一次看海这天一定是雨 */
    state.weather = 'rain';
    Happiness.add(14, true);
    this.addHearts('tianyi', 2, true);
    return this.seaMoment();
  },

  /* 洛天依：雨里 / 海岛（第一次看海优先，别被通用雨剧情抢走） */
  tianyiMoment(){
    const w = this.ensure();
    /* 今天刚在海边把话说完，别再冒出别的雨剧情叠窗 */
    if (w.divaSeen.tianyiSeaDay === Diva.dayKey()) return null;
    const raining = state.weather === 'rain' || state.weather === 'storm';
    const onIsland = state.world && state.world.scene === 'island';
    if (onIsland && !w.divaSeen.tianyiIsland){
      w.divaSeen.tianyiIsland = true;
      w.divaSeen.tianyiRain = true;
      /* 第一次看海：雨先来 */
      state.weather = 'rain';
      return this.seaMoment();
    }
    if (raining && !w.divaSeen.tianyiRain){
      w.divaSeen.tianyiRain = true;
      return {
        id:'tianyi_rain', title:'雨落在舞台外面', emoji:'🌧️', color:'#66CCFF',
        text:'雨突然大起来，剧院的门被吹开。她站在门口，回过头，眼睛亮得反常。',
        line:'走吧，就算我们无法让大雨停下，还有我，陪你在雨里放肆奔跑啊',
        note:'她说完就冲进了雨里，回头朝你伸手。',
        happy:10
      };
    }
    if (raining && w.divaSeen.tianyiRain && Math.random() < 0.25){
      return {
        id:'tianyi_rain2', title:'雨里的第二首歌', emoji:'🌧️', color:'#66CCFF',
        text:'又下雨了。她不用你提醒，已经站在门口等着。',
        line:'这次换一首。反正雨也不会停。',
        note:'她拉着你跑出去，鞋踩进水里，笑得很大声。',
        happy:6
      };
    }
    return null;
  },

  /* ---------- 告白 / 结婚 ---------- */
  confess(id){
    const d = this.def(id); if (!d) return null;
    const r = this.rec(id);
    if (r.confessed) return { ok:false, msg:'你们已经在一起了' };
    if (r.hearts < 10) return { ok:false, msg:'好感还不够。她还没准备好听这句话。' };
    if (World.inv('diva_pass') < 1) return { ok:false, msg:'需要「次元通行证」才能到后台去说这句话（剧院小卖部有售）' };
    const w = this.ensure();
    if (w.divaLover && w.divaLover !== id){
      const other = this.def(w.divaLover);
      return { ok:false, msg:'你已经和' + (other ? other.name : '另一个人') + '在一起了。先去把话说清楚。' };
    }
    World.take('diva_pass', 1);
    r.confessed = true;
    w.divaLover = id;
    Happiness.add(10, true);
    Sound.play('level');
    return { ok:true, def:d, confess:d.confess };
  },
  /* 说清楚：告白后仍可改选，但会伤人 */
  part(id){
    const d = this.def(id); if (!d) return null;
    const r = this.rec(id);
    const w = this.ensure();
    if (w.divaPartner === id) return { ok:false, msg:'已经结婚了，不能说散就散。' };
    if (!r.confessed) return { ok:false, msg:'你们还没在一起。' };
    r.confessed = false;
    if (w.divaLover === id) w.divaLover = null;
    r.hearts = Math.max(0, r.hearts - 2);
    Happiness.add(-4, true);
    return { ok:true, def:d };
  },
  canMarry(id){
    const d = this.def(id); if (!d) return false;
    const r = this.rec(id);
    const w = this.ensure();
    return r.confessed && r.hearts >= 10 && w.divaPartner !== id && World.inv('diva_ring') >= 1;
  },
  marry(id){
    const d = this.def(id); if (!d) return null;
    const r = this.rec(id);
    const w = this.ensure();
    if (w.divaPartner === id) return { ok:false, msg:'你们已经结婚了' };
    if (!r.confessed) return { ok:false, msg:'先告白，再谈结婚。' };
    if (r.hearts < 10) return { ok:false, msg:'好感还没到 10 心。' };
    if (World.inv('diva_ring') < 1) return { ok:false, msg:'需要一枚「次元戒」（加工坊：银锭 + 星砂 + 月光石）' };
    if (w.divaPartner) {
      const other = this.def(w.divaPartner);
      return { ok:false, msg:'你已经和' + (other ? other.name : '另一位歌姬') + '结婚了。' };
    }
    World.take('diva_ring', 1);
    w.divaPartner = id;
    r.marriedDay = state.day;
    Happiness.add(15, true);
    Sound.play('level');
    return { ok:true, def:d, vow:d.vow || '感谢你跨越次元壁来见我。' };
  },

  /* ---------- 星海夜：每 7 天一次全员合唱 ---------- */
  starNight(){
    const w = this.ensure();
    if (state.day % 7 !== 0) return { ok:false, msg:'星海夜每 7 天一次，下一次在第 ' + (Math.floor(state.day / 7) * 7 + 7) + ' 天' };
    if (w.starNightDay === this.dayKey()) return { ok:false, msg:'今晚已经唱过了' };
    w.starNightDay = this.dayKey();
    const list = this.unlockedList();
    list.forEach(d => this.addHearts(d.id, 1, true));
    Happiness.add(12, true);
    Sound.play('level');
    return { ok:true, n:list.length };
  },

  /* ---------- 每日 ---------- */
  daily(){
    const w = this.ensure();
    DATA.DIVAS.forEach(d => this.checkEvent(d.id));
    /* 解锁提示 */
    DATA.DIVAS.forEach(d => {
      if (w.divaSeen['unlock_' + d.id]) return;
      if (!this.unlocked(d.id)) return;
      w.divaSeen['unlock_' + d.id] = true;
      if (d.id !== 'tianyi' && !w._loading){
        toast('🎭 星海剧院来了新的歌姬 · ' + d.name);
        Sound.play('level');
      }
    });
  },
  queueMoment(m){
    const w = this.ensure();
    if (!m) return;
    w.divaMomentQueue.push(m);
  },
  takeMoment(){
    const w = this.ensure();
    return w.divaMomentQueue.shift() || null;
  },
  peekMoment(){
    const w = this.ensure();
    return w.divaMomentQueue[0] || null;
  }
};

/* =========================================================
   二、伴侣陪伴
   ---------------------------------------------------------
   村里的伴侣和跨次元的伴侣都走这一套：
   头像 + 好感 + 随机发言 + 随机小事件
   ========================================================= */
const PartnerPresence = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w) return {};
    if (!w.presence || typeof w.presence !== 'object'){
      w.presence = { bubble:'', at:0, cat:'', lastLineDay:'', together:0, mood:72, giftDay:'' };
    }
    const p = w.presence;
    if (!Array.isArray(w.partnerMomentQueue)) w.partnerMomentQueue = [];
    return p;
  },
  who(){
    const w = this.w();
    if (!w) return null;
    if (w.presencePick === 'diva' && w.divaPartner) return this.divaWho(w.divaPartner);
    if (w.partner){
      const def = DATA.ROMANCE.find(r => r.id === w.partner);
      if (def){
        const rec = Romance.rec(w.partner);
        return { kind:'npc', id:def.id, name:def.name, emoji:def.emoji, color:def.color || '#e8a13a',
          hearts:rec.hearts, max:Romance.maxHearts(def.id), status:'伴侣', def:def, rec:rec };
      }
    }
    if (w.divaPartner) return this.divaWho(w.divaPartner);
    return null;
  },
  divaWho(id){
    const def = Diva.def(id);
    if (!def) return null;
    const rec = Diva.rec(def.id);
    return { kind:'diva', id:def.id, name:def.name, emoji:def.glyph, color:def.color,
      hearts:rec.hearts, max:10, status:'跨越次元', def:def, rec:rec };
  },
  both(){ const w = this.w(); return !!(w && w.partner && w.divaPartner); },
  switchPick(){
    const w = this.w();
    if (!this.both()) return null;
    w.presencePick = w.presencePick === 'diva' ? 'npc' : 'diva';
    if (typeof UI6 !== 'undefined') UI6.updatePresence();
    return this.who();
  },
  name(){ const p = this.who(); return p ? p.name : ''; },
  has(){ return !!this.who(); },
  line(cat){
    const p = this.who();
    if (!p) return '';
    if (p.kind === 'diva' && p.def.vow && Math.random() < 0.12) return p.def.vow;
    let pool;
    if (p.kind === 'diva') pool = DATA.DIVA_PARTNER_LINES[cat] || DATA.DIVA_PARTNER_LINES.harvest;
    else pool = DATA.PARTNER_LINES[cat] || DATA.PARTNER_LINES.idle;
    if (!pool || !pool.length) pool = DATA.PARTNER_LINES.idle;
    return PlayerName.fill(pool[Math.floor(Math.random() * pool.length)]);
  },
  say(cat, force){
    const p = this.who();
    if (!p) return '';
    const s = this.ensure();
    if (!force && s.lastLineDay === todayStr() && Math.random() < 0.5) return '';
    const text = this.line(cat);
    s.bubble = text;
    s.at = Date.now();
    s.cat = cat || '';
    s.lastLineDay = todayStr();
    if (typeof UI6 !== 'undefined' && UI6.updatePresence) UI6.updatePresence();
    return text;
  },
  bubble(){
    const s = this.ensure();
    if (!s.bubble) return '';
    if (Date.now() - s.at > 9000){ s.bubble = ''; return ''; }
    return s.bubble;
  },
  react(cat, chance){
    const p = this.who();
    if (!p) return;
    const c = chance === undefined ? 0.42 : chance;
    if (Math.random() < c) this.say(cat);
    if (Math.random() < 0.09) this.rollMoment(cat);
  },
  rollMoment(cat){
    const p = this.who();
    if (!p) return null;
    const pool = DATA.PARTNER_MOMENTS.filter(m => m.when === cat || m.when === 'any');
    if (!pool.length) return null;
    const m = pool[Math.floor(Math.random() * pool.length)];
    const w = this.w();
    w.partnerMomentQueue.push({ id:m.id, moment:m, partner:p.name });
    if (typeof UI6 !== 'undefined' && UI6.flushMoment) UI6.flushMoment();
    return m;
  },
  takeMoment(){
    const w = this.w();
    if (!Array.isArray(w.partnerMomentQueue)) return null;
    return w.partnerMomentQueue.shift() || null;
  },
  peekMoment(){
    const w = this.w();
    if (!Array.isArray(w.partnerMomentQueue)) return null;
    return w.partnerMomentQueue[0] || null;
  },
  daily(){
    const p = this.who();
    if (!p) return;
    const s = this.ensure();
    s.together = (s.together || 0) + 1;
    s.mood = Math.max(0, Math.min(100, (s.mood || 70) + 2));
    if (s.bubble) s.bubble = '';
    /* 伴侣会留一份小东西在门口 */
    if (s.giftDay !== todayStr() && Math.random() < 0.45){
      s.giftDay = todayStr();
      const pool = ['flower_spring','cake','p_lotus_tea','p_maple_candy','prod_egg','fiber'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (DATA.ITEMS[id]){
        World.add(id, 1);
        s.bubble = '门口放了一份' + DATA.item(id).name + '。我路过看见的。';
        s.at = Date.now();
      }
    }
  },
  /* 好感度变化：村里的走 Romance，歌姬走 Diva */
  addHearts(n){
    const p = this.who();
    if (!p) return;
    if (p.kind === 'diva') Diva.addHearts(p.id, n);
    else Romance.addHearts(p.id, n);
  }
};

/* =========================================================
   三、深聊增强：口癖、闲聊、人设
   ========================================================= */
const Talk7 = {
  smallCount(id){
    const w = state.world;
    if (!w.talkSmall) w.talkSmall = {};
    const s = w.talkSmall[id];
    if (!s || s.day !== todayStr()) return 0;
    return s.n || 0;
  },
  small(id){
    const def = DATA.npcById(id);
    if (!def) return null;
    const p = DATA.personaOf(id);
    const w = state.world;
    if (!w.talkSmall) w.talkSmall = {};
    const key = todayStr();
    if (!w.talkSmall[id] || w.talkSmall[id].day !== key) w.talkSmall[id] = { day:key, n:0 };
    const rec = w.talkSmall[id];
    if (rec.n >= 4){ return { line:def.name + '：今天话说得够多了，去干活吧。', gained:0, capped:true }; }
    rec.n++;

    const pool = (def.talk && def.talk.daily && def.talk.daily.length)
      ? def.talk.daily
      : (def.hello || ['今天天气还行。']);
    let line = pool[Math.floor(Math.random() * pool.length)];
    line = PlayerName.fill(line);
    const quirk = p && p.quirk && p.quirk.length ? p.quirk[Math.floor(Math.random() * p.quirk.length)] : '';
    if (quirk && Math.random() < 0.55){
      line = (Math.random() < 0.5 ? quirk + '，' : '') + line;
    }
    /* 顺手带一句天气或季节，避免复读 */
    if (Math.random() < 0.4){
      const wx = Talk.weatherLine();
      line += '　' + wx + '，' + (Math.random() < 0.5 ? '你出门记得看着点。' : '这种事急不来。');
    }
    let gained = 0;
    if (rec.n === 1 || Math.random() < 0.3){
      gained = 1;
      Talk.gain(id, 1);
    }
    Happiness.add(1, true);
    return { line:line, gained:gained, capped:false, persona:p };
  },
  personaCard(id){
    const p = DATA.personaOf(id);
    const def = DATA.npcById(id);
    if (!def) return '';
    if (!p) return '<div class="card-d">这个人话不多，还没什么人写过他。</div>';
    return '<div class="persona">' +
      '<div class="persona-tag">' + esc(p.tag) + '</div>' +
      '<div class="persona-row"><b>说话</b><span>' + esc(p.speak) + '</span></div>' +
      '<div class="persona-row"><b>口癖</b><span>' + (p.quirk || []).map(q => '<i class="quirk">' + esc(q) + '</i>').join('') + '</span></div>' +
      '<div class="persona-row"><b>日常</b><span>' + esc(p.habit) + '</span></div>' +
      '<div class="persona-row"><b>软肋</b><span>' + esc(p.soft) + '</span></div>' +
      '<div class="persona-row"><b>底线</b><span>' + esc(p.bottom) + '</span></div>' +
      '</div>';
  }
};

/* 给 Talk 加口癖：只影响显示，不改数值 */
(function patchTalk(){
  if (typeof Talk === 'undefined') return;
  const base = Talk.line.bind(Talk);
  Talk.line = function(id, topic){
    let line = base(id, topic);
    const p = DATA.personaOf(id);
    if (p && p.quirk && p.quirk.length && Math.random() < 0.32){
      const q = p.quirk[Math.floor(Math.random() * p.quirk.length)];
      if (line.indexOf(q) < 0) line = q + '，' + line;
    }
    return line;
  };
  const oldTopics = Talk.topics.bind(Talk);
  Talk.topics = function(id){
    const list = oldTopics(id);
    list.push({ id:'small', name:'唠两句', emoji:'💬', ok:true, tip:'不限次数，随口聊聊' });
    return list;
  };
})();

/* =========================================================
   四、钩子：把新系统接进旧流程
   ========================================================= */
(function wire(){
  /* 老存档补齐第八轮字段 */
  const migrate = World.migrateWorld.bind(World);
  World.migrateWorld = function(w, old){
    const out = migrate(w, old);
    if (typeof out.happiness !== 'number') out.happiness = 50;
    if (!out.divas || typeof out.divas !== 'object') out.divas = {};
    if (out.divaPartner === undefined) out.divaPartner = null;
    if (out.divaLover === undefined) out.divaLover = null;
    if (!Array.isArray(out.divaMomentQueue)) out.divaMomentQueue = [];
    if (!out.divaSeen) out.divaSeen = {};
    if (!out.divaListens) out.divaListens = {};
    if (!out.presence) out.presence = { bubble:'', at:0, cat:'', lastLineDay:'', together:0, mood:72, giftDay:'' };
    if (!Array.isArray(out.partnerMomentQueue)) out.partnerMomentQueue = [];
    if (!out.talkSmall) out.talkSmall = {};
    return out;
  };

  Hooks.on('loaded', () => {
    Happiness.ensure();
    Diva.ensure();
    PartnerPresence.ensure();
    Diva.daily();
    World.ensureMaxStamina();
  });

  Hooks.on('newDay', () => {
    Happiness.daily();
    Diva.daily();
    PartnerPresence.daily();
    PartnerPresence.say('morning');
  });

  Hooks.on('harvest', () => {
    Happiness.add(1, true);
    PartnerPresence.react('harvest', 0.34);
  });

  Hooks.on('mine', () => {
    PartnerPresence.react('mine', 0.4);
  });

  Hooks.on('pomodoro', (p) => {
    Happiness.add(3, true);
    PartnerPresence.react('pomodoro', 0.5);
  });

  /* 钓鱼：包一层结算，顺便让伴侣说句话 */
  if (typeof Fishing !== 'undefined' && Fishing.strike){
    const strike = Fishing.strike.bind(Fishing);
    Fishing.strike = function(cfg, pos){
      const ret = strike(cfg, pos);
      if (ret && ret.ok){
        Happiness.add(1, true);
        PartnerPresence.react('fish', 0.3);
      }
      return ret;
    };
  }

  /* 下雨 / 夜里 / 场景切换时的伴侣发言 */
  Hooks.on('weather', () => {
    if (state.weather === 'rain' || state.weather === 'storm') PartnerPresence.say('rain');
  });
  Hooks.on('sceneSwitch', (p) => {
    if (p && p.id === 'theatre' && !PartnerPresence.who()) return;
    const h = Math.floor(state.clockMin / 60);
    if (h >= 21) PartnerPresence.say('night');
  });

  /* 洛天依的雨中海岛：进岛 / 下雨都可能触发 */
  function tianyiCheck(){
    if (!Diva.def('tianyi')) return;
    const r = Diva.rec('tianyi');
    if (r.hearts < 2) return;
    const m = Diva.tianyiMoment();
    if (m) Diva.queueMoment(m);
  }
  const baseSwitch = null;
  Hooks.on('sceneSwitch', (p) => {
    if (!p || p.id !== 'island') return;
    const w = World.w();
    // 和别的伴侣同行时，不要突然冒出洛天依的剧情
    if (!w.partner || w.divaPartner === 'tianyi' || w.divaLover === 'tianyi') tianyiCheck();
  });
  Hooks.on('newDay', () => {
    if (state.weather === 'rain' || state.weather === 'storm') tianyiCheck();
  });
})();
