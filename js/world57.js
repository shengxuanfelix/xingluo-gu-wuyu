/* =========================================================
   world57.js —— FX5.7 规则层
   Lab 四人独立账本 w.fx57 + Lab 会议特殊入口。
   只读剧本、金币结晶恒 0、不碰硬断言表、不碰热路径 rollDay/endRun。
   ========================================================= */
'use strict';

const FX57 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const D = this.D(), c = (D && D.FX57_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX57_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  stxt(k, vars){
    const D = this.D(), t = (D && D.FX57B_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  roster(){ const D = this.D(); return (D && Array.isArray(D.FX57_ROSTER)) ? D.FX57_ROSTER : []; },
  def(id){ return this.roster().find(r => r.id === id) || null; },
  story(id){
    const D = this.D(), S = (D && D.FX57B_STORY) || {};
    return Array.isArray(S[id]) ? S[id] : [];
  },
  segOf(id, segId){ return this.story(id).find(s => String(s.id) === String(segId)) || null; },

  /* 独立账本：每人好感位 + 会议记录。只写 w.fx57，不碰任何主表资源。 */
  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx57;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx57 = f; }
    if (!f.people || typeof f.people !== 'object' || Array.isArray(f.people)) f.people = {};
    if (typeof f.sceneDay !== 'number' || !isFinite(f.sceneDay)) f.sceneDay = 0;
    const cap = this.num(this.cfg('affordMax', 10), 10);
    this.roster().forEach(r => {
      let p = f.people[r.id];
      if (!p || typeof p !== 'object' || Array.isArray(p)){ p = {}; f.people[r.id] = p; }
      if (typeof p.afford !== 'number' || !isFinite(p.afford)) p.afford = 0;
      p.afford = Math.max(0, Math.min(cap, Math.floor(p.afford)));
      if (typeof p.metDay !== 'number' || !isFinite(p.metDay)) p.metDay = 0;
      if (typeof p.lastMeet !== 'number' || !isFinite(p.lastMeet)) p.lastMeet = 0;
      if (!Array.isArray(p.seen)) p.seen = [];
      if (!p.marks || typeof p.marks !== 'object' || Array.isArray(p.marks)) p.marks = {};
    });
    if (!f.meeting || typeof f.meeting !== 'object' || Array.isArray(f.meeting)) f.meeting = {};
    if (typeof f.meeting.seen !== 'boolean') f.meeting.seen = false;
    if (!f.meeting.marks || typeof f.meeting.marks !== 'object' || Array.isArray(f.meeting.marks)) f.meeting.marks = {};
    return f;
  },

  afford(id){ const f = this.ensure(); if (!f) return 0; const p = f.people[id]; return p ? p.afford : 0; },

  nextScene(id){
    const f = this.ensure(); if (!f) return null;
    const p = f.people[id]; if (!p) return null;
    const seq = this.story(id);
    for (let i = 0; i < seq.length; i++){
      if (p.seen.indexOf(String(seq[i].id)) >= 0) continue;
      if (p.afford < this.num(seq[i].need, 0)) return null;
      return seq[i];
    }
    return null;
  },
  spentToday(id){
    const f = this.ensure(); if (!f) return false;
    const p = f.people[id]; return !!p && p.lastMeet === this.day();
  },

  /* 开场播片：首次注入约见/邀酒开场旁白；重读带当时的分支，不重复结算。 */
  makePlay(id, seg, isReplay, kind){
    let beats = (seg.beats || []).slice();
    let choice = isReplay ? null : (seg.choice || null);
    if (!isReplay){
      const intro = this.stxt(kind === 'drink' ? 'drinkIntro' : 'meetIntro');
      if (intro) beats.unshift({ t:'n', s:intro });
    }
    return { ok:true, id:String(id), seg:String(seg.id), label:seg.label || '',
      ending:!!seg.ending, replay:isReplay, beats, choice };
  },

  begin(id, segId, replay, kind){
    const f = this.ensure(); if (!f || !this.def(id)) return { ok:false, msg:this.txt('actSoon') };
    const p = f.people[id];
    let seg = segId ? this.segOf(id, segId) : this.nextScene(id);
    if (!seg) return { ok:false, msg:this.txt('done') };
    const isReplay = !!replay || p.seen.indexOf(String(seg.id)) >= 0;
    if (!isReplay){
      if (this.spentToday(id)) return { ok:false, msg:this.stxt('locked') };
      if (p.afford < this.num(seg.need, 0)) return { ok:false, msg:this.stxt('noAfford') };
    }
    const r = this.makePlay(id, seg, isReplay, kind);
    if (isReplay && seg.choice){
      const mark = p.marks[String(seg.id)];
      const opt = (seg.choice.opts || []).find(o => String(o.id) === String(mark));
      if (opt && Array.isArray(opt.after)) r.beats = r.beats.concat(opt.after);
    }
    r.mark = isReplay ? String(p.marks[String(seg.id)] || '') : '';
    return r;
  },

  /* 选完才写状态。全程不碰 coins / 结晶 / 主好感表。 */
  choose(id, segId, optId){
    const f = this.ensure(); if (!f || !this.def(id)) return { ok:false };
    const p = f.people[id], key = String(segId);
    if (p.seen.indexOf(key) >= 0) return { ok:false, done:true };
    const seg = this.segOf(id, key); if (!seg) return { ok:false };
    if (p.afford < this.num(seg.need, 0)) return { ok:false, need:true };
    const opt = (seg.choice && seg.choice.opts || []).find(o => String(o.id) === String(optId));
    if (!opt) return { ok:false };
    p.seen.push(key); p.marks[key] = String(opt.id);
    const cap = this.num(this.cfg('affordMax', 10), 10);
    p.afford = Math.max(0, Math.min(cap, p.afford + this.num(seg.aff, 0)));
    p.lastMeet = this.day();
    if (p.metDay === 0) p.metDay = this.day();
    return { ok:true, after:(opt.after || []).slice(), echo:String(opt.echo || ''),
      afford:p.afford, ending:!!seg.ending };
  },

  /* 无分支段播到底的兜底结算，避免卡段。 */
  settle(id, segId){
    const f = this.ensure(); if (!f || !this.def(id)) return { ok:false };
    const p = f.people[id], key = String(segId);
    if (p.seen.indexOf(key) >= 0) return { ok:false, done:true };
    const seg = this.segOf(id, key); if (!seg) return { ok:false };
    if (p.afford < this.num(seg.need, 0)) return { ok:false, need:true };
    p.seen.push(key);
    const cap = this.num(this.cfg('affordMax', 10), 10);
    p.afford = Math.max(0, Math.min(cap, p.afford + this.num(seg.aff, 0)));
    p.lastMeet = this.day();
    if (p.metDay === 0) p.metDay = this.day();
    return { ok:true, afford:p.afford, ending:!!seg.ending };
  },

  /* Lab 会议：四人都见过面后解锁，只播一次。回收伏笔，不发任何资源。 */
  meetingReady(){
    const f = this.ensure(); if (!f) return false;
    const need = this.num(this.cfg('meetingNeed', 4), 4);
    let ready = 0;
    this.roster().forEach(r => { const p = f.people[r.id]; if (p && p.seen.length > 0) ready++; });
    return ready >= need;
  },
  meeting(){
    const f = this.ensure(); if (!f) return { ok:false, msg:this.stxt('meetingLocked') };
    if (!this.meetingReady()) return { ok:false, msg:this.stxt('meetingLocked') };
    const seq = this.story('meeting'); if (!seq.length) return { ok:false };
    const seg = seq[0];
    if (f.meeting.seen) return { ok:false, msg:this.stxt('meetingDone') };
    const r = this.makePlay('meeting', seg, false, 'meet');
    r.beats = seq.reduce((a, s) => a.concat((s.beats || []).slice()), []);
    r.choice = seq[seq.length - 1].choice || null;
    r.ending = true;
    return r;
  },
  meetingChoose(optId){
    const f = this.ensure(); if (!f || f.meeting.seen) return { ok:false, done:true };
    const seq = this.story('meeting'); if (!seq.length) return { ok:false };
    const last = seq[seq.length - 1];
    const opt = (last.choice && last.choice.opts || []).find(o => String(o.id) === String(optId));
    if (!opt) return { ok:false };
    f.meeting.seen = true; f.meeting.marks[String(opt.id)] = this.day();
    return { ok:true, after:(opt.after || []).slice(), echo:String(opt.echo || '') };
  },

  visit(){ const f = this.ensure(); if (!f) return false; f.sceneDay = this.day(); return true; },
  meet(id){ return this.begin(id, null, false, 'meet'); },
  drink(id){ return this.begin(id, null, false, 'drink'); },

  init(){
    if (this._init) return this._init;
    const r = {};
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        const self = this;
        Hooks.on('loaded', () => { try { self.ensure(); } catch(e){} });
        Hooks.on('newDay', () => { try { self.ensure(); } catch(e){} });
        r.hooks = true;
      } else r.hooks = false;
    } catch(e){ r.hooks = false; }
    this._init = r; return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX57 = FX57;
try { FX57.init(); } catch(e){}
