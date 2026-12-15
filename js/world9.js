/* =========================================================
   world9.js —— FX1.4 剧院扩展（第 10 轮）规则层
   ---------------------------------------------------------
   Stage    点播台的合成器与歌词时间轴（无 DOM）
   Jukebox  点播记录、每日奖励判定
   迁移     清理已下线歌姬的存档引用
   ========================================================= */
'use strict';

/* =========================================================
   一、合成器
   ---------------------------------------------------------
   不加载任何外部音频：按每首歌的动机即兴合成一段旋律，
   配低音与和声铺底。歌词时间轴跟着这段旋律走。
   ========================================================= */
const Stage = {
  NOTE:{ C:0, 'C#':1, Db:1, D:2, 'D#':3, Eb:3, E:4, F:5, 'F#':6, Gb:6, G:7,
         'G#':8, Ab:8, A:9, 'A#':10, Bb:10, B:11 },
  SCALES:{
    major:[0, 2, 4, 5, 7, 9, 11],
    minor:[0, 2, 3, 5, 7, 8, 10],
    penta:[0, 2, 4, 7, 9],
    jp:[0, 1, 5, 7, 8]
  },
  PROG:{ major:[0, 4, 5, 3], minor:[0, 5, 3, 4] },
  state:{ playing:false, song:null, divaId:'', startedAt:0, dur:0, lines:[], idx:-1, token:0 },
  _nodes:[],

  midi(name){
    const m = /^([A-G][#b]?)(-?\d)$/.exec(String(name || 'C4'));
    if (!m) return 60;
    return 12 * (parseInt(m[2], 10) + 1) + (this.NOTE[m[1]] || 0);
  },
  freq(midi){ return 440 * Math.pow(2, (midi - 69) / 12); },
  /* 音阶级数 → 半音（可跨八度） */
  degree(scale, n){
    const arr = this.SCALES[scale] || this.SCALES.major;
    const len = arr.length;
    const oct = Math.floor(n / len);
    const i = ((n % len) + len) % len;
    return arr[i] + 12 * oct;
  },
  parseMotif(str){
    return String(str || '0 - 4 -').split(/\s+/).filter(x => x && x !== '|').map(t => {
      if (t === '-' || t === '_') return null;
      const n = parseInt(t, 10);
      return isNaN(n) ? null : n;
    });
  },

  /* 生成音符表 */
  compose(song){
    const m = song.m || {};
    const bpm = m.bpm || 108;
    const scale = m.scale || 'major';
    const bars = Math.min(8, m.bars || 8);
    const beat = 60 / bpm;
    const bar = beat * 4;
    const rootMidi = this.midi((m.root || 'C') + '4');
    const motif = this.parseMotif(m.motif);
    const prog = this.PROG[scale === 'minor' || scale === 'jp' ? 'minor' : 'major'];
    const notes = [];
    let bass = [];
    let pad = [];

    for (let b = 0; b < bars; b++){
      const ch = prog[b % prog.length];
      const t0 = b * bar;
      const step = bar / Math.max(1, motif.length);
      motif.forEach((deg, i) => {
        if (deg === null) return;
        const semi = rootMidi + 12 + this.degree(scale, ch + deg);
        notes.push({
          t: t0 + i * step, f: this.freq(semi),
          d: step * 0.92, wave: m.wave || 'triangle', vol: 0.05
        });
        /* 每四拍加一个高八度的点缀 */
        if (i % 4 === 0 && deg % 2 === 0){
          notes.push({
            t: t0 + i * step + step * 0.5, f: this.freq(semi + 12),
            d: step * 0.4, wave: 'sine', vol: 0.018
          });
        }
      });
      const bassNote = rootMidi - 12 + this.degree(scale, ch);
      bass.push({ t:t0, f:this.freq(bassNote), d:bar * 0.94, wave:'sine', vol:0.055 });
      [0, 2, 4].forEach(k => {
        pad.push({
          t:t0, f:this.freq(rootMidi + this.degree(scale, ch + k)),
          d:bar * 0.98, wave:'sine', vol:0.012
        });
      });
    }

    const dur = bars * bar;
    return { notes:notes.concat(bass, pad), dur:dur, bpm:bpm, bar:bar, bars:bars };
  },

  /* 歌词时间轴：均匀铺在旋律里 */
  timeline(song, dur){
    const lines = song.lines || (song.line ? [song.line] : []);
    if (!lines.length) return [];
    const lead = Math.min(1.6, dur * 0.08);
    const tail = Math.min(1.8, dur * 0.09);
    const span = Math.max(0.5, dur - lead - tail);
    const step = lines.length > 1 ? span / (lines.length - 1) : 0;
    return lines.map((text, i) => ({ at:lead + i * step, text:text }));
  },

  play(divaId, song){
    this.stop();
    const music = this.compose(song);
    const lines = this.timeline(song, music.dur);
    const token = ++this.state.token;
    const ctx = (typeof Sound !== 'undefined') ? (Sound.init(), Sound.ctx) : null;
    const on = !!(ctx && Sound.on);

    if (on){
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      const t0 = ctx.currentTime + 0.05;
      music.notes.forEach(n => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = n.wave;
        o.frequency.setValueAtTime(n.f, t0 + n.t);
        g.gain.setValueAtTime(0.0001, t0 + n.t);
        g.gain.linearRampToValueAtTime(n.vol, t0 + n.t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.t + n.d);
        o.connect(g); g.connect(master);
        o.start(t0 + n.t); o.stop(t0 + n.t + n.d + 0.08);
      });
      this._nodes.push(master);
    }

    this.state = {
      playing:true, song:song, divaId:divaId,
      startedAt:(typeof performance !== 'undefined' ? performance.now() : Date.now()),
      dur:music.dur, lines:lines, idx:-1, token:token, audio:on
    };
    return { ok:true, dur:music.dur, lines:lines, audio:on, bpm:music.bpm };
  },

  elapsed(){
    if (!this.state.playing) return this.state.dur;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    return Math.min(this.state.dur, (now - this.state.startedAt) / 1000);
  },

  /* 返回当前应该高亮的行号，变了才返回，方便 UI 省事 */
  tick(){
    const s = this.state;
    if (!s.playing) return -1;
    const t = this.elapsed();
    let idx = -1;
    for (let i = 0; i < s.lines.length; i++){ if (t >= s.lines[i].at) idx = i; }
    if (idx !== s.idx){ s.idx = idx; return idx; }
    return -1;
  },

  done(){ return this.state.playing && this.elapsed() >= this.state.dur - 0.05; },

  stop(){
    if (this._nodes && this._nodes.length){
      this._nodes.forEach(n => { try { n.disconnect(); } catch(e){} });
      this._nodes = [];
    }
    if (this.state.playing) this.state.playing = false;
    this.state.token++;
  }
};

/* =========================================================
   二、点播台
   ========================================================= */
const Jukebox = {
  w(){ return state.world; },
  ensure(){
    const w = this.w();
    if (!w.songBook || typeof w.songBook !== 'object') w.songBook = {};
    const b = w.songBook;
    if (!b.heard || typeof b.heard !== 'object') b.heard = {};
    if (typeof b.plays !== 'number') b.plays = 0;
    if (!Array.isArray(b.last)) b.last = [];
    return b;
  },
  songsOf(id){
    const d = Diva.def(id);
    return (d && d.songs) || [];
  },
  heard(key){ return this.ensure().heard[key] || 0; },
  markHeard(key){
    const b = this.ensure();
    b.heard[key] = (b.heard[key] || 0) + 1;
    b.plays++;
    b.last = [key].concat(b.last.filter(k => k !== key)).slice(0, 8);
  },
  heardTotal(){ return Object.keys(this.ensure().heard).length; },
  /* 今天还能不能拿奖励（和每天四场共享额度） */
  canReward(id){
    if (!Diva.unlocked(id)) return false;
    const r = Diva.rec(id);
    const key = (typeof Diva.dayKey === 'function') ? Diva.dayKey() : todayStr();
    if (r.lastListenDay === key) return false;
    const w = this.w();
    const used = w.divaListenDay === key ? (w.divaListenCount || 0) : 0;
    return used < 4;
  },
  /* 点播：有额度就顺手结算，没有就纯听 */
  play(id, idx){
    const d = Diva.def(id);
    if (!d) return null;
    if (!Diva.unlocked(id)){
      toast('🔒 ' + Diva.unlockText(id));
      Sound.play('error');
      return null;
    }
    const song = (d.songs || [])[idx];
    if (!song) return null;
    let reward = null;
    if (this.canReward(id)) reward = Diva.listen(id, idx);
    this.markHeard(id + '|' + song.t);
    const audio = Stage.play(id, song);
    return { diva:d, song:song, reward:reward, audio:audio, canReward:!!reward };
  },
  /* 今日推荐：按天数轮换八个人 */
  todayPick(){
    const list = DATA.DIVAS.filter(d => Diva.unlocked(d.id));
    if (!list.length) return null;
    const d = list[state.day % list.length];
    const songs = d.songs || [];
    if (!songs.length) return null;
    return { diva:d, song:songs[state.day % songs.length], idx:state.day % songs.length };
  }
};


/* =========================================================
   二·五、两位主推的礼物偏好与专属剧情
   ---------------------------------------------------------
   小笼包 → 洛天依；大葱 → 初音未来
   第一次送对东西，会有一段专门的戏，好感额外 +2
   ========================================================= */
(function favoriteGifts(){
  const miku = Diva.def('miku');
  if (miku && miku.likes && miku.likes.indexOf('crop_scallion') < 0) miku.likes.push('crop_scallion');

  const SCENES = {
    tianyi:{
      key:'tianyiBaozi',
      items:['g_tianyi'],
      title:'两笼小笼包',
      text:'她把蒸笼抱在怀里，热气糊了她一脸。她低头数了数，一共八个，然后很郑重地分给你四个。',
      line:'我排了很久的队。汤要是凉了，你就怪我吧。',
      note:'她咬第一口就被烫到了，吸着气说没事。你说慢点，她摇头：「凉了就不好吃了。」',
      bonus:2
    },
    miku:{
      key:'mikuScallion',
      items:['g_miku', 'crop_scallion'],
      title:'一根正经的葱',
      text:'她接过葱，先举起来对着灯看了一遍，像在验货。',
      line:'你居然真的去种了。……我以为你会在小卖部随便买一把。',
      note:'她把葱插进后台的花瓶里，跟话筒摆在一起：「这样它就也是演出的人了。」',
      bonus:2
    }
  };

  const baseGift = Diva.gift.bind(Diva);
  Diva.gift = function(id, itemId){
    const r = baseGift(id, itemId);
    if (!r) return r;
    const sc = SCENES[id];
    if (!sc) return r;
    const w = World.w();
    if (!w.divaSeen) w.divaSeen = {};
    if (w.divaSeen[sc.key]) return r;
    if (sc.items.indexOf(itemId) < 0) return r;
    w.divaSeen[sc.key] = true;
    this.addHearts(id, sc.bonus, true);
    r.delta += sc.bonus;
    r.hearts = this.rec(id).hearts;
    r.special = sc;
    return r;
  };
})();

/* =========================================================
   三、存档迁移：清掉已下线歌姬的引用
   ========================================================= */
(function migrate9(){
  const alive = {};
  DATA.DIVAS.forEach(d => alive[d.id] = true);
  const fix = w => {
    if (!w || typeof w !== 'object') return w;
    if (w.divaPartner && !alive[w.divaPartner]) w.divaPartner = null;
    if (w.divaLover && !alive[w.divaLover]) w.divaLover = null;
    if (w.presencePick === 'diva' && !w.divaPartner && !w.divaLover) w.presencePick = 'npc';
    if (w.divas && typeof w.divas === 'object'){
      Object.keys(w.divas).forEach(k => { if (!alive[k]) delete w.divas[k]; });
    }
    if (w.songBook && w.songBook.heard){
      Object.keys(w.songBook.heard).forEach(k => {
        if (!alive[k.split('|')[0]]) delete w.songBook.heard[k];
      });
    }
    return w;
  };

  const base = World.migrateWorld.bind(World);
  World.migrateWorld = function(w, old){ return fix(base(w, old)); };

  Hooks.on('loaded', () => {
    fix(World.w());
    Jukebox.ensure();
    /* 存档里挂着已下线歌姬的婚礼：写成一段日记 */
    const w = World.w();
    if (w._divaRemovedNote) return;
    w._divaRemovedNote = true;
  });
})();
