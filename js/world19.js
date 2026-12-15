/* =========================================================
   world19.js —— FX2.2 「门口那张纸条」· 规则层
   ---------------------------------------------------------
   加载位置：js/data19.js 之后、js/world18.js 之后、js/ui19.js 之前、js/boot.js 之前。
   本文件不改任何旧文件，需要接的地方一律「保存原始实现 + 重新赋值」包装。

   这一轮把 FX2.0 的「写信约次日」从装饰接成真流程：
     1. 写一张纸条（DATA.FX23_LETTERS 里挑一条）→ 存档 w.fx23.note
     2. 日切时 rollDoors() 把「约会型」纸条翻成门口约定 promise，
        非约会型的直接回一句话（pushStory）然后清掉
     3. 第二天家园「门口」卡上：meet() 一起出门 / decline() 今天不去
     4. meet() 会加相处值 + 发 reward；decline() 一分不扣，只留痕迹

   存档只加一个新字段 w.fx23：
     { note:null, promise:null, seen:{}, missed:{},
       stats:{ notes:0, promises:0, outings:0, missed:0 } }
     note    = { id, kind, day, tplId, date:Boolean }
     promise = { id, kind, day, tplId, place }

   规则层不拼 HTML、不碰 DOM。所有文案从 DATA.FX23_TEXTS 取，
   data19.js 缺席时逐项兜底，绝不抛异常。
   ========================================================= */
'use strict';

const FX23 = {
  version: '2.3.0',

  /* 逐项开关：出问题单独关掉，diagnostics() 里能看到 */
  flags: {
    note: true,      /* 写纸条 */
    door: true,      /* 日切翻 promise */
    outing: true,    /* 一起出门 */
    reply: true      /* 非约会纸条的回话 */
  },

  _wrapped: [],
  _profile: { notes:0, promises:0, outings:0, missed:0, replies:0, dropped:0 },

  _rolling: false,      /* rollDoors 重入保护 */
  _rolledDay: -1,       /* 这一天已经滚过了，World.refresh 每次调用不必再算 */
  _fbLetters: null,     /* data19 缺席时的兜底模板（只算一次） */
  _fbOutings: null,

  /* =========================================================
     0. 环境守卫 / 宽容读取
     ========================================================= */
  data(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cfg(name){ const D = this.data(); return (D && D[name]) ? D[name] : null; },
  world(){ return (typeof World !== 'undefined' && World) ? World : null; },
  hooks(){ return (typeof Hooks !== 'undefined' && Hooks) ? Hooks : null; },
  fx21(){ return (typeof FX21 !== 'undefined' && FX21) ? FX21 : null; },
  fx15(){ return (typeof FX15 !== 'undefined' && FX15) ? FX15 : null; },
  fx18(){ return (typeof FX18 !== 'undefined' && FX18) ? FX18 : null; },
  num(v, d){ const x = Number(v); return isFinite(x) ? x : (d === undefined ? 0 : d); },
  arr(v){ return Array.isArray(v) ? v : []; },
  field(o, names, d){
    if (!o || typeof o !== 'object') return d;
    for (let i = 0; i < names.length; i++){
      const v = o[names[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return d;
  },
  /* 台词数组：字符串 / 数组都认，空行滤掉 */
  lines(v){
    if (Array.isArray(v)) return v.map(x => String(x == null ? '' : x)).filter(x => !!x);
    if (typeof v === 'string' && v) return [v];
    return [];
  },
  /* 界面文案：data19 缺字段时用中文兜底 */
  text(key, fallback){
    const T = this.cfg('FX23_TEXTS');
    const s = T && T[key];
    return (typeof s === 'string' && s) ? s : (fallback || '');
  },
  fmt(key, vars, fallback){
    let s = this.text(key, fallback);
    const v = vars || {};
    Object.keys(v).forEach(k => { s = s.split('{' + k + '}').join(String(v[k])); });
    return s;
  },
  day(){
    try { return (typeof state !== 'undefined' && state) ? (this.num(state.day, 1) || 1) : 1; } catch(e){ return 1; }
  },
  saveQuiet(){
    try { if (typeof saveSoon === 'function'){ saveSoon(); return true; } } catch(e){}
    try { if (typeof save === 'function'){ save(); return true; } } catch(e){}
    return false;
  },

  /* =========================================================
     1. 存档：懒补默认值，绝不整块覆盖旧档
     ========================================================= */
  ensure(){
    const W = this.world();
    if (!W || typeof W.w !== 'function') return null;   /* 加载期 state === null */
    let w;
    try { w = W.w(); } catch(e){ return null; }
    if (!w || typeof w !== 'object') return null;
    if (!w.fx23 || typeof w.fx23 !== 'object' || Array.isArray(w.fx23)) w.fx23 = {};
    const f = w.fx23;

    /* note / promise：只认对象或 null，别的值一律当没有 */
    if (f.note === undefined || (f.note !== null && typeof f.note !== 'object')) f.note = null;
    if (f.promise === undefined || (f.promise !== null && typeof f.promise !== 'object')) f.promise = null;

    if (!f.seen || typeof f.seen !== 'object' || Array.isArray(f.seen)) f.seen = {};
    if (!f.missed || typeof f.missed !== 'object' || Array.isArray(f.missed)) f.missed = {};
    if (!f.stats || typeof f.stats !== 'object' || Array.isArray(f.stats)) f.stats = {};
    const s = f.stats;
    ['notes','promises','outings','missed'].forEach(k => {
      if (typeof s[k] !== 'number' || !isFinite(s[k])) s[k] = 0;
    });

    /* 老档 / 手改档的字段逐个补齐，不让界面读到 undefined */
    if (f.note){
      const n = f.note;
      if (typeof n.id !== 'string') n.id = String(n.id == null ? '' : n.id);
      if (typeof n.kind !== 'string' || !n.kind) n.kind = 'npc';
      if (typeof n.day !== 'number' || !isFinite(n.day)) n.day = this.num(n.day, 0);
      if (typeof n.tplId !== 'string') n.tplId = String(n.tplId == null ? '' : n.tplId);
      n.date = !!n.date;
      if (!n.id){ f.note = null; }
    }
    if (f.promise){
      const p = f.promise;
      if (typeof p.id !== 'string') p.id = String(p.id == null ? '' : p.id);
      if (typeof p.kind !== 'string' || !p.kind) p.kind = this.kindOf(p.id);
      if (typeof p.day !== 'number' || !isFinite(p.day)) p.day = this.num(p.day, 0);
      if (typeof p.tplId !== 'string') p.tplId = String(p.tplId == null ? '' : p.tplId);
      if (typeof p.place !== 'string') p.place = String(p.place == null ? '' : p.place);
      if (!p.id){ f.promise = null; }
    }
    return f;
  },

  /* =========================================================
     2. 纸条模板 / 出门段子 / 回话 / 痕迹（全部带兜底）
     ========================================================= */
  letters(){
    const raw = this.arr(this.cfg('FX23_LETTERS'));
    const out = [];
    raw.forEach((t, i) => {
      const id = String(this.field(t, ['id','key'], 'note_' + i));
      if (!id) return;
      out.push({
        id: id,
        label: String(this.field(t, ['label','title','name'], '留一句话')),
        text: String(this.field(t, ['text','line','body'], this.text('letter_default', '明天见。'))),
        date: !!this.field(t, ['date','isDate','dateKind'], false)
      });
    });
    if (out.length) return out;
    /* data19.js 没挂上也不许白屏：给四条能用的模板 */
    if (!this._fbLetters){
      this._fbLetters = [
        { id:'fb_hello',    label:'就问一句', text:'今天路过，看你门没关。', date:false },
        { id:'fb_small',    label:'说件小事', text:'你说的那件事，我记着了。', date:false },
        { id:'fb_tomorrow', label:'约明天',   text:'明早我在门口等你，天亮就走。', date:true },
        { id:'fb_again',    label:'再问一句', text:'要是有空，明天一起走一段。', date:false }
      ];
    }
    return this._fbLetters;
  },
  letterDef(id){
    const key = String(id || '');
    return this.letters().find(t => String(t.id) === key) || null;
  },

  /* 一个人的出门段子表：没有他的就退到 default，再没有就退到内置一条 */
  outingsFor(id){
    const map = this.cfg('FX23_OUTINGS');
    const key = String(id || '');
    let raw = null;
    if (map && typeof map === 'object'){
      raw = map[key] || map.default || null;
    }
    const list = this.arr(raw).map((s, i) => this.sceneOf(s, i));
    if (list.length) return list;
    if (!this._fbOutings){
      this._fbOutings = [
        { id:'fb_out', min:0, hours:'morning', place:'谷口那条路', title:'顺路',
          lines:[
            '路口有人等着，看见你就往这边走了两步。',
            '「顺路。一起走一段吧。」',
            '走了一段，谁也没多说话。',
            '岔路口停下，等你先选方向。'
          ], gain:6, reward:{ happy:5 } }
      ];
    }
    return this._fbOutings.map((s, i) => this.sceneOf(s, i));
  },
  sceneOf(s, i){
    const reward = this.field(s, ['reward','rewards'], {});
    return {
      id: String(this.field(s, ['id','key'], '') || ('out' + i)),
      min: this.num(this.field(s, ['min','minutes','mins'], 0), 0),
      hours: String(this.field(s, ['hours','hour','time'], 'morning')),
      place: String(this.field(s, ['place','where','scene'], '村子里')),
      title: String(this.field(s, ['title','name'], '一起走走')),
      lines: this.lines(this.field(s, ['lines','text'], [])),
      gain: this.num(this.field(s, ['gain','bond'], -1), -1),
      reward: (reward && typeof reward === 'object') ? reward : {}
    };
  },

  missedFor(id){
    const map = this.cfg('FX23_MISSED');
    let raw = null;
    if (map && typeof map === 'object') raw = map[String(id || '')] || map.default || null;
    const l = this.lines(raw);
    if (l.length) return l;
    return [this.text('missed_line', '人来过了，没等到你，走了。')];
  },
  replyFor(id){
    const map = this.cfg('FX23_REPLY');
    let raw = null;
    if (map && typeof map === 'object') raw = map[String(id || '')] || map.default || null;
    const l = this.lines(raw);
    if (l.length) return l;
    return [this.text('note_reply', '「条子收到了。这两天腾不出时候，回头我找你。」')];
  },

  /* =========================================================
     3. 人物：这一档能约谁
     ---------------------------------------------------------
     三路合并：村民 / 歌姬（已解锁）/ 彩蛋（已解锁），按 id 去重。
     ========================================================= */
  kindOf(id){
    id = String(id || '');
    if (!id) return 'npc';
    try {
      const D = this.data();
      const eggs = this.arr(D && D.FX14_NPCS);
      if (eggs.some(n => String(n && n.id) === id)) return 'egg';
    } catch(e){}
    try {
      if (typeof Diva !== 'undefined' && Diva && typeof Diva.def === 'function' && Diva.def(id)) return 'diva';
    } catch(e){}
    try {
      const D = this.data();
      const ds = this.arr(D && D.DIVAS);
      if (ds.some(d => String(d && d.id) === id)) return 'diva';
    } catch(e){}
    return 'npc';
  },
  divaUnlocked(id){
    try {
      if (typeof Diva === 'undefined' || !Diva || typeof Diva.def !== 'function') return false;
      if (!Diva.def(id)) return false;
      if (typeof Diva.unlocked === 'function') return !!Diva.unlocked(id);
      return true;
    } catch(e){ return false; }
  },
  visibleEgg(id){
    const F21 = this.fx21();
    if (F21 && typeof F21.visible === 'function'){
      try { return !!F21.visible(id); } catch(e){ return false; }
    }
    /* 没有 FX21 就退回 FX14 的解锁表 */
    try {
      const F14 = (typeof FX14 !== 'undefined' && FX14) ? FX14 : null;
      if (F14 && typeof F14.ensure === 'function'){
        const f = F14.ensure();
        return !!(f && f.unlocked && f.unlocked[String(id)] === true);
      }
    } catch(e){}
    return false;
  },
  nameOf(id){
    id = String(id || '');
    if (!id) return '';
    try {
      const D = this.data();
      const all = this.arr(D && D.ROMANCE).concat(this.arr(D && D.DIVAS), this.arr(D && D.NPCS), this.arr(D && D.FX14_NPCS));
      const hit = all.find(x => String(x && x.id) === id);
      if (hit && hit.name) return String(hit.name);
    } catch(e){}
    try {
      const F21 = this.fx21();
      const h = (F21 && typeof F21.homeOf === 'function') ? F21.homeOf(id) : null;
      if (h && h.name) return String(h.name);
    } catch(e){}
    return id;
  },
  emojiOf(id, kind){
    const k = kind || this.kindOf(id);
    try {
      if (k === 'diva'){
        if (typeof Diva !== 'undefined' && Diva && typeof Diva.def === 'function'){
          const d = Diva.def(String(id));
          if (d && (d.glyph || d.emoji)) return String(d.glyph || d.emoji);
        }
      }
      const F21 = this.fx21();
      const h = (F21 && typeof F21.homeOf === 'function') ? F21.homeOf(String(id)) : null;
      if (h && h.emoji) return String(h.emoji);
      const D = this.data();
      const all = this.arr(D && D.DIVAS).concat(this.arr(D && D.FX14_NPCS), this.arr(D && D.NPCS));
      const hit = all.find(x => String(x && x.id) === String(id));
      if (hit && (hit.glyph || hit.emoji)) return String(hit.glyph || hit.emoji);
    } catch(e){}
    return k === 'diva' ? '🎤' : (k === 'egg' ? '🥚' : '💛');
  },
  whereOf(id){
    try {
      const F21 = this.fx21();
      const h = (F21 && typeof F21.homeOf === 'function') ? F21.homeOf(String(id)) : null;
      if (h){
        const w = String(this.field(h, ['where','scene','place','dayScene'], ''));
        if (w) return w;
      }
    } catch(e){}
    return this.kindOf(id) === 'diva' ? 'theatre' : 'home';
  },

  people(){
    const out = [];
    const seen = {};
    const push = (id, kind) => {
      const key = String(id || '');
      if (!key || seen[key]) return;
      seen[key] = 1;
      out.push({ id:key, name:this.nameOf(key), emoji:this.emojiOf(key, kind),
                 kind:kind || this.kindOf(key), where:this.whereOf(key) });
    };
    const F21 = this.fx21();
    /* 1) 村民 + 已解锁彩蛋：都挂在 FX21_HOMES 上，visibleHomes() 已经滤过未解锁彩蛋 */
    if (F21 && typeof F21.visibleHomes === 'function'){
      this.arr(F21.visibleHomes()).forEach(h => {
        const id = String(this.field(h, ['id','npc','npcId'], ''));
        if (!id) return;
        push(id, this.kindOf(id));
      });
    }
    /* 2) 歌姬：只列已开演的 */
    try {
      const D = this.data();
      this.arr(D && D.DIVAS).forEach(d => {
        const id = String(d && d.id || '');
        if (!id || !this.divaUnlocked(id)) return;
        push(id, 'diva');
      });
    } catch(e){}
    /* 3) 彩蛋：FX14_NPCS 里 visible() 为真的；caibao_god 只留痕、不露面 */
    try {
      const D = this.data();
      const F21b = this.fx21();
      const excluded = (F21b && typeof F21b.eggExcluded === 'function')
        ? this.arr(F21b.eggExcluded()) : ['caibao_god'];
      this.arr(D && D.FX14_NPCS).forEach(n => {
        const id = String(n && n.id || '');
        if (!id || excluded.indexOf(id) >= 0) return;
        if (!this.visibleEgg(id)) return;
        push(id, 'egg');
      });
    } catch(e){}
    return out;
  },
  personOf(id){
    const key = String(id || '');
    return this.people().find(p => p.id === key) || null;
  },

  /* =========================================================
     4. 写纸条
     ========================================================= */
  canNote(id, kind){
    const key = String(id || '');
    if (!key) return { ok:false, msg:'不知道写给谁。' };
    const k = kind || this.kindOf(key);
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    if (k === 'diva' && !this.divaUnlocked(key)){
      return { ok:false, msg:this.text('note_locked', '这位还没开演，纸条送不进去。') };
    }
    if (k === 'egg' && !this.visibleEgg(key)){
      return { ok:false, msg:this.text('note_hidden', '这会儿找不到人。') };
    }
    if (f.promise){
      return { ok:false, msg:this.text('note_full', '今天已经约过一个人了。门口只能留一张。') };
    }
    return { ok:true, msg:'' };
  },

  note(id, kind, tplId){
    if (!this.flags.note) return { ok:false, msg:'今天写不了纸条。' };
    const c = this.canNote(id, kind);
    if (!c.ok) return c;
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const tpl = this.letterDef(tplId) || this.letters()[0];
    if (!tpl) return { ok:false, msg:this.text('note_no_tpl', '手边没有纸。') };
    const k = kind || this.kindOf(id);
    const today = this.day();
    /* 每天只允许 1 个门口约定：已经占着名额就不再写第二张约会型纸条 */
    if (tpl.date && f.promise){
      return { ok:false, msg:this.text('note_full', '今天已经约过一个人了。门口只能留一张。') };
    }
    f.note = { id:String(id), kind:k, day:today, tplId:String(tpl.id), date:!!tpl.date };
    f.stats.notes = (f.stats.notes || 0) + 1;
    this._profile.notes++;
    this.saveQuiet();
    return { ok:true, note:f.note, tpl:tpl, date:!!tpl.date };
  },

  /* =========================================================
     5. 日切：过期约定 → 纸条 → 门口约定 / 回话 / 丢弃
     ---------------------------------------------------------
     时序（noteKeepDays = 2）：
       第 D 天写纸条        note.day = D
       第 D+1 天 rollDoors  date:true 转成 promise（门口出现人）
       第 D+2 天 rollDoors  promise 还挂着 → 记一次失约 + 出台词 + 清空
       纸条压超过 noteKeepDays 还没处理 → 静默丢弃，不计失约
     幂等：处理完就把 note / promise 清掉，同一天连调十次结果一样。
     ========================================================= */
  rollDoors(){
    if (!this.flags.door) return { ok:true, moved:0, replied:0, dropped:0, missed:0 };
    if (this._rolling) return { ok:true, skipped:true, moved:0, replied:0, dropped:0, missed:0 };
    const f = this.ensure();
    if (!f) return { ok:false, moved:0, replied:0, dropped:0, missed:0 };
    this._rolling = true;
    const res = { ok:true, moved:0, replied:0, dropped:0, missed:0 };
    try {
      const today = this.day();

      /* ---- 5.1 先结旧账：昨天的人在门口等到今天，算一次失约 ---- */
      const p = f.promise;
      if (p && p.id && this.num(p.day, 0) < today){
        const pid = String(p.id);
        /* 仍然一分不扣：只记次数 + 出台词 */
        f.missed[pid] = (this.num(f.missed[pid], 0) || 0) + 1;
        f.stats.missed = (f.stats.missed || 0) + 1;
        this._profile.missed++;
        this.pushStory({
          key: 'fx23:missed:' + pid + ':' + today,
          priority: 13,
          title: this.text('missed_title', '🚪 门口的约定'),
          lines: this.missedFor(pid),
          opts: { speaker:pid, portraitId:String(pid), badge:'没去', kind:'outing' },
          id: pid
        });
        f.promise = null;
        res.missed++;
      }

      /* ---- 5.2 再处理纸条 ---- */
      const keep = Math.max(1, this.num((this.cfg('FX23_CFG') || {}).noteKeepDays, 2));
      const n = f.note;
      if (n && typeof n === 'object' && n.id){
        const day = this.num(n.day, 0);
        if (!day || today - day > keep){
          /* 压太久没人管：直接丢掉，不结算、不提醒 */
          f.note = null;
          res.dropped++;
          this._profile.dropped++;
        } else if (day < today){
          if (n.date){
            if (!f.promise){
              f.promise = {
                id: String(n.id),
                kind: String(n.kind || this.kindOf(n.id)),
                day: today,
                tplId: String(n.tplId || ''),
                place: ''
              };
              f.stats.promises = (f.stats.promises || 0) + 1;
              this._profile.promises++;
              res.moved++;
            } else {
              /* 门口已经站着一个人：这张纸条作废，不叠加第二个约定 */
              res.dropped++;
              this._profile.dropped++;
            }
            f.note = null;
          } else if (this.flags.reply){
            this.replyTo(n);
            f.note = null;
            res.replied++;
            this._profile.replies++;
          } else {
            f.note = null;
            res.dropped++;
          }
        }
      }
    } catch(e){
      console.error('[fx23 rollDoors]', e);
    } finally {
      this._rolling = false;
    }
    if (res.moved || res.replied || res.dropped || res.missed) this.saveQuiet();
    return res;
  },

  replyTo(n){
    const id = String(n && n.id || '');
    if (!id) return null;
    const lines = this.replyFor(id);
    return this.pushStory({
      key: 'fx23:reply:' + id + ':' + this.num(n && n.day, 0),
      priority: 13,
      title: this.text('note_reply_title', '📝 门边的回音'),
      lines: lines,
      opts: { speaker:id, portraitId:String(id), badge:'字条', kind:'letter' },
      id: id
    });
  },

  /* 按天判定一次，World.refresh 每次都会走这里，但同一天只算一次 */
  dayGate(){
    const f = this.ensure();
    if (!f) return { ok:false };
    const d = this.day();
    if (d === this._rolledDay) return { ok:true, cached:true };
    const res = this.rollDoors();
    if (res && res.ok) this._rolledDay = d;
    return res;
  },

  /* =========================================================
     6. 门口：赴约 / 爽约 / 门口状态
     ========================================================= */
  meet(){
    if (!this.flags.outing) return { ok:false, msg:'今天出不了门。' };
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const p = f.promise;
    if (!p || !p.id) return { ok:false, msg:this.text('door_empty', '门口没人。石头还压在原处。') };
    const id = String(p.id);
    const kind = String(p.kind || this.kindOf(id));
    const list = this.outingsFor(id);
    if (!list.length) return { ok:false, msg:this.text('door_empty', '门口没人。石头还压在原处。') };
    /* min 的语义是「需要的最低心数」（DATA.FX23_OUTINGS 注释 + 主理人校正）。
       bond() 内部会把真实心数同步进来（world12.js bond()），所以直接读 .hearts。
       人选段规则：
         1. 先在心数够的段里挑，按 min 升序取第一条没见过
         2. 心数够的段全看过 → 重播其中 min 最高的那条
         3. 一条都够不上（新面孔 / 心数为 0 但连 min:0 都没有）→ 退回 min:0 的段 */
    const b15 = (() => {
      try {
        const F15 = this.fx15();
        if (F15 && typeof F15.bond === 'function') return F15.bond(id, kind);
      } catch(e){}
      return null;
    })();
    const hearts = b15 ? this.num(b15.hearts, 0) : 0;
    const sorted = list.slice().sort((a, b) => this.num(a.min, 0) - this.num(b.min, 0));
    const pool = sorted.filter(x => hearts >= this.num(x.min, 0));
    let avail = pool.length ? pool : sorted.filter(x => this.num(x.min, 0) === 0);
    if (!avail.length) avail = sorted.slice();
    const pick = avail.find(x => !f.seen[id + ':' + x.id]) || avail[avail.length - 1];
    const sceneId = id + ':' + pick.id;
    const gain = (pick.gain >= 0) ? pick.gain : this.gainOf(kind);
    const lines = pick.lines.length ? pick.lines : [this.text('door_met', '你们一起走了一段。')];
    this.pushStory({
      key: 'fx23:' + sceneId,
      priority: 14,
      title: String(pick.title || this.text('door_title', '门口')),
      lines: lines,
      opts: { speaker:id, portraitId:String(id), badge:'出门', kind:'outing' },
      id: id
    });
    let bond = null;
    try {
      const F15 = this.fx15();
      if (F15 && typeof F15.addBond === 'function') bond = F15.addBond(id, kind, gain, 'outing');
    } catch(e){ console.error('[fx23 addBond]', e); }
    const got = this.giveReward(pick.reward);
    /* seen 只影响下一次挑哪段，不阻止重播 */
    f.seen[sceneId] = 1;
    f.stats.outings = (f.stats.outings || 0) + 1;
    this._profile.outings++;
    f.note = null;
    f.promise = null;
    this.saveQuiet();
    return { ok:true, id:id, kind:kind, scene:pick, sceneId:sceneId, hearts:hearts,
             min:this.num(pick.min, 0), gain:gain, bond:bond, reward:got };
  },

  decline(){
    const f = this.ensure();
    if (!f) return { ok:false, msg:'还没读档' };
    const p = f.promise;
    if (!p || !p.id) return { ok:false, msg:this.text('door_empty', '门口没人。石头还压在原处。') };
    const id = String(p.id);
    /* 爽约一分不扣：只记一笔痕迹，数值原样不动 */
    f.missed[id] = (this.num(f.missed[id], 0) || 0) + 1;
    f.stats.missed = (f.stats.missed || 0) + 1;
    this._profile.missed++;
    this.pushStory({
      key: 'fx23:missed:' + id + ':' + this.day(),
      priority: 13,
      title: this.text('missed_title', '🚪 门口的约定'),
      lines: this.missedFor(id),
      opts: { speaker:id, portraitId:String(id), badge:'没去', kind:'outing' },
      id: id
    });
    f.note = null;
    f.promise = null;
    this.saveQuiet();
    return { ok:true, id:id, missed:f.missed[id] };
  },

  doorState(){
    const f = this.ensure();
    const today = this.day();
    const p = (f && f.promise && f.promise.id) ? f.promise : null;
    const n = (f && f.note && this.num(f.note.day, 0) < today) ? f.note : null;
    let text = this.text('door_empty', '门口没人。石头还压在原处。');
    if (p){
      const name = this.nameOf(p.id);
      text = this.fmt('door_waiting', { name:name }, '说今天会来。石头被挪开了。');
    } else if (n){
      const name = this.nameOf(n.id);
      text = this.fmt('door_note', { name:name }, name + ' 那边的纸条还没回话。');
    }
    return { promise:p, noteYday:n, text:text };
  },

  /* =========================================================
     7. 奖励 / 相处值
     ========================================================= */
  /* 兜底值必须和 DATA.FX23_CFG 一致（gainNpc:6 / gainDiva:8 / gainEgg:8），
     否则「数据缺字段时反而加得更多」。addBond 内部封顶 needPerHeart*2=8，
     所以 6/8/8 是安全值，别往上抬。 */
  gainOf(kind){
    const c = this.cfg('FX23_CFG') || {};
    if (kind === 'diva') return this.num(c.gainDiva, 8);
    if (kind === 'egg') return this.num(c.gainEgg, 8);
    return this.num(c.gainNpc, 6);
  },
  /* reward 只认 happy / coins / stamina，返回一句给人看的小结 */
  giveReward(rw){
    const out = [];
    const r = (rw && typeof rw === 'object') ? rw : {};
    const happy = this.num(r.happy, 0);
    const coins = this.num(r.coins, 0);
    const stam = this.num(r.stamina, 0);
    if (happy > 0){
      try {
        if (typeof Happiness !== 'undefined' && Happiness && typeof Happiness.add === 'function'){
          Happiness.add(happy, true);
          out.push('😊 幸福 +' + happy);
        }
      } catch(e){ console.error('[fx23 happy]', e); }
    }
    if (coins > 0){
      try { state.coins += Math.round(coins); out.push('🪙 金币 +' + Math.round(coins)); } catch(e){}
    }
    if (stam > 0){
      try {
        const max = this.num(state.maxStamina, 100) || 100;
        state.stamina = Math.min(max, this.num(state.stamina, 0) + stam);
        out.push('⚡ 体力 +' + stam);
      } catch(e){}
    }
    return out;
  },

  /* =========================================================
     8. 统一入队：和 FX2.0 的 letter:* 分属不同 key，不互相顶掉
     ========================================================= */
  pushStory(p){
    if (!p) return null;
    const F21 = this.fx21();
    if (F21 && typeof F21.pushStory === 'function'){
      try { return F21.pushStory(p); } catch(e){ console.error('[fx23 pushStory]', e); }
    }
    const F15 = this.fx15();
    if (F15 && typeof F15.pushStory === 'function'){
      try { return F15.pushStory(p); } catch(e){ console.error('[fx23 pushStory15]', e); }
    }
    return null;
  },

  /* =========================================================
     9. 包装：把这一步接进引擎
     ---------------------------------------------------------
     只包装，不改旧文件：
       FX21.checkLetters  —— 老流程照跑，跑完顺手滚一次门口（老回归在测它）
       World.refresh      —— 同一天只滚一次，日切永远不漏
     ========================================================= */
  patch(){
    const self = this;
    const F21 = this.fx21();
    if (F21 && typeof F21.checkLetters === 'function' && !F21.checkLetters._fx23Wrapped){
      const orig = F21.checkLetters.bind(F21);
      const wrapped = function(){
        const res = orig.apply(F21, arguments);
        try { self.dayGate(); } catch(e){ console.error('[fx23 after letters]', e); }
        return res;
      };
      wrapped._fx23Wrapped = true;
      F21.checkLetters = wrapped;
      this._wrapped.push('FX21.checkLetters');
    }

    const W = this.world();
    if (W && typeof W.refresh === 'function' && !W.refresh._fx23Wrapped){
      const origRefresh = W.refresh.bind(W);
      const wrappedRefresh = function(){
        const out = origRefresh.apply(W, arguments);
        try { self.dayGate(); } catch(e){ console.error('[fx23 refresh]', e); }
        return out;
      };
      wrappedRefresh._fx23Wrapped = true;
      W.refresh = wrappedRefresh;
      this._wrapped.push('World.refresh');
    }
  },

  /* =========================================================
     10. 诊断
     ========================================================= */
  diagnostics(){
    const f = this.ensure();
    return {
      version: this.version,
      flags: Object.assign({}, this.flags),
      hasData: {
        cfg: !!(this.cfg('FX23_CFG')),
        letters: this.arr(this.cfg('FX23_LETTERS')).length,
        outings: !!(this.cfg('FX23_OUTINGS')),
        missed: !!(this.cfg('FX23_MISSED')),
        reply: !!(this.cfg('FX23_REPLY')),
        texts: !!(this.cfg('FX23_TEXTS'))
      },
      note: f ? f.note : null,
      promise: f ? f.promise : null,
      seen: f ? Object.keys(f.seen).length : 0,
      missed: f ? f.missed : {},
      stats: f ? f.stats : null,
      people: this.people().length,
      wrapped: this._wrapped.slice(),
      profile: JSON.parse(JSON.stringify(this._profile))
    };
  },

  /* =========================================================
     11. 初始化
     ========================================================= */
  init(){
    if (this._inited) return;
    this._inited = true;
    try { this.patch(); } catch(e){ console.error('[fx23 patch]', e); }
    const self = this;
    if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
      /* 读档：先把字段补齐，再滚一次门口（跨天关掉游戏也接得上） */
      Hooks.on('loaded', () => {
        try { self.ensure(); self.dayGate(); } catch(e){ console.error('[fx23 loaded]', e); }
      });
      Hooks.on('dayStart', () => { try { self.dayGate(); } catch(e){} });
      Hooks.on('newDay', () => { try { self.dayGate(); } catch(e){} });
    }
  }
};

if (typeof FX18 !== 'undefined' || typeof FX21 !== 'undefined' || typeof FX15 !== 'undefined') FX23.init();
