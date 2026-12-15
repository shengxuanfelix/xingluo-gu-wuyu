/* =========================================================
   world56.js —— FX5.6 规则层（骨架）
   希望峰学园 16 名角色的独立好感账本 w.fx56。
   只建数据结构与入口空壳：不写剧情、不发资源、不碰热路径、
   不改硬断言表。金币产出恒 0。
   ========================================================= */
'use strict';

const FX56 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  day(){ try { return Math.max(1, Math.floor(this.num(state.day, 1))); } catch(e){ return 1; } },
  cfg(k, d){ const D = this.D(), c = (D && D.FX56_CFG) || {}; return c[k] === undefined ? d : c[k]; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX56_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  roster(){ const D = this.D(); return (D && Array.isArray(D.FX56_ROSTER)) ? D.FX56_ROSTER : []; },
  def(id){ return this.roster().find(r => r.id === id) || null; },

  /* 独立账本：每人一个好感位，字段先归好，后续版本直接往里填逻辑与剧情。
     只写 w.fx56，不碰 state.coins / 结晶 / 好感主表 / ROMANCE / 婚姻。 */
  ensure(){
    const w = this.W(); if (!w) return null;
    let f = w.fx56;
    if (!f || typeof f !== 'object' || Array.isArray(f)){ f = {}; w.fx56 = f; }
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
    return f;
  },

  /* 剧本读取：data56b*.js 三层的剧本文案。每人固定 5 段，门槛 0/2/4/6/8。 */
  story(id){
    const D = this.D();
    const S = (D && D.FX56B_STORY) || {};
    const seq = S[id];
    return Array.isArray(seq) ? seq : [];
  },
  segOf(id, segId){
    return this.story(id).find(s => String(s.id) === String(segId)) || null;
  },
  stxt(k, vars){
    const D = this.D(), t = (D && D.FX56B_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  storyCfg(k, d){
    const D = this.D(), c = (D && D.FX56B_CFG) || {};
    return c[k] === undefined ? d : c[k];
  },

  /* 下一段：取 seen 之后门槛已到的第一段。若全看完返回 null。
     newDay 只推进「天数」，同日再约同一人被 spent 挡住。 */
  nextScene(id){
    const f = this.ensure(); if (!f) return null;
    const p = f.people[id]; if (!p) return null;
    const seq = this.story(id);
    for (let i = 0; i < seq.length; i++){
      if (p.seen.indexOf(String(seq[i].id)) >= 0) continue;
      if (p.afford < this.num(seq[i].need, 0)) return null;   /* 门槛未到，等上一段给好感 */
      return seq[i];
    }
    return null;
  },
  spentToday(id){
    const f = this.ensure(); if (!f) return false;
    const p = f.people[id];
    return !!p && p.lastMeet === this.day();
  },

  /* 开一段：replay=true 时已看过也能重读（带当时的分支），不重复给好感。
     首次读受「当日已推进」与「门槛」双限制。 */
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
    let beats = (seg.beats || []).slice();
    let choice = isReplay ? null : (seg.choice || null);
    if (!isReplay){
      /* 约见用 meetIntro，邀酒用 drinkIntro，都是开场旁白，只在首次进入注入。 */
      const introKey = (kind === 'drink') ? 'drinkIntro' : 'meetIntro';
      const intro = this.stxt(introKey);
      if (intro) beats.unshift({ t:'n', s:intro });
    }
    if (isReplay && seg.choice){
      const mark = p.marks[String(seg.id)];
      const opt = (seg.choice.opts || []).find(o => String(o.id) === String(mark));
      if (opt && Array.isArray(opt.after)) beats = beats.concat(opt.after);
    }
    return { ok:true, id:String(id), seg:String(seg.id), label:seg.label || '',
      ending:!!seg.ending, replay:isReplay, beats, choice,
      mark:isReplay ? String(p.marks[String(seg.id)] || '') : '' };
  },

  /* 选完才写状态。中途收起不消耗次数、不涨好感、不改进度。
     好感只加一次（seen 去重），金币结晶一律不碰。 */
  choose(id, segId, optId){
    const f = this.ensure(); if (!f || !this.def(id)) return { ok:false };
    const p = f.people[id], key = String(segId);
    if (p.seen.indexOf(key) >= 0) return { ok:false, done:true };
    const seg = this.segOf(id, key); if (!seg) return { ok:false };
    if (p.afford < this.num(seg.need, 0)) return { ok:false, need:true };
    const opt = (seg.choice && seg.choice.opts || []).find(o => String(o.id) === String(optId));
    if (!opt) return { ok:false };
    p.seen.push(key);
    p.marks[key] = String(opt.id);
    const cap = this.num(this.cfg('affordMax', 10), 10);
    p.afford = Math.max(0, Math.min(cap, p.afford + this.num(seg.aff, 0)));
    p.lastMeet = this.day();
    if (p.metDay === 0) p.metDay = this.day();
    return { ok:true, after:(opt.after || []).slice(), echo:String(opt.echo || ''),
      afford:p.afford, ending:!!seg.ending };
  },

  /* 无分支段播到底时的结算：与 choose 同一套 seen/afford/lastMeet 写入，
     只是没有 mark。UI 在 close(true) 且未 pick 时调它，避免卡段。 */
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

  /* 好感展示值：骨架期恒为账本值，后续接入相处事件时再改Reading。 */
  afford(id){
    const f = this.ensure(); if (!f) return 0;
    const p = f.people[id]; return p ? p.afford : 0;
  },

  /* 场景进入记录：只记天数，不发任何资源。 */
  visit(){
    const f = this.ensure(); if (!f) return false;
    f.sceneDay = this.day();
    return true;
  },

  /* 约见 / 邀酒入口：标记来过，并把下一段剧情交给 UI 播片。
     不在这里发任何资源；好感由 choose() 在选完分支后统一结算。 */
  meet(id){ return this.begin(id, null, false, 'meet'); },
  drink(id){ return this.begin(id, null, false, 'drink'); },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { this.ensure(); r.ledger = true; } catch(e){ r.ledger = false; }
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        const self = this;
        Hooks.on('loaded', () => { try { self.ensure(); } catch(e){} });
        Hooks.on('newDay', () => { try { self.ensure(); } catch(e){} });
        r.hooks = true;
      } else r.hooks = false;
    } catch(e){ r.hooks = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX56 = FX56;
try { FX56.init(); } catch(e){}
