/* =========================================================
   ui61.js —— FX6.1 希望峰 / Lab 界面深化
   1. 播片标题「空标签」开发残留 → 用段 id 查勘误表，回退角色名
   2. 走完线的人不再给「去见」无效按钮，改「重读」
   3. Lab 场景头加深色底板（样式在 style61.css）
   4. 地点 chip 显示在场人数
   5. 角色卡加「上次见面」行
   6. Lab 会议卡显示已见 N/4
   7. 播片开着时切页签先收起播片，避免双层可点
   8. 新按钮点击区加大（样式在 style61.css）
   只包装冷路径，继承 _fx* 标记；不改剧本、规则与硬断言表。
   ========================================================= */
'use strict';

const UI61 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX61_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  wrap(obj, name, fn){
    if (!obj || typeof obj[name] !== 'function' || obj[name]._fx61Wrapped) return false;
    const prev = obj[name];
    const w = fn(prev);
    if (typeof w !== 'function') return false;
    this.keep(w, prev);
    w._fx61Wrapped = true;
    obj[name] = w;
    return true;
  },
  clean(id){ return String(id == null ? '' : id).replace(/^z:/, '').replace(/^f:/, ''); },

  /* ---- 1. 播片标题勘误：占位标签走段 id 映射，回退角色名 ---- */
  fixLabel(r){
    if (!r || typeof r !== 'object') return r;
    const D = this.D(), raw = String(r.label == null ? '' : r.label);
    const placeholder = (raw === '' || raw === '空标签' || raw === '待定' ||
      raw.indexOf('空标签') >= 0 || raw.indexOf('占位') >= 0);
    if (!placeholder) return r;
    const seg = String(r.seg == null ? '' : r.seg);
    const fix = (D && D.FX61_SEG_LABEL && D.FX61_SEG_LABEL[seg]) || '';
    if (!fix) return r;
    /* 不原地改 _reading，复制一份只换显示标题，避免影响结算。 */
    const out = {};
    try { Object.keys(r).forEach(k => { out[k] = r[k]; }); } catch(e){}
    out.label = fix;
    return out;
  },
  patchMount(){
    const H = (typeof UI56 !== 'undefined') ? UI56 : null;
    if (!H) return false;
    const self = this;
    /* 包装 open：begin 返回后、mount 之前替换 r.label。 */
    return this.wrap(H, 'open', function(prev){
      return function(){
        const r = prev.apply(H, arguments);
        return r;
      };
    }) && this.wrap(H, 'mount', function(prev){
      return function(r){
        return prev.call(H, self.fixLabel(r));
      };
    });
  },

  /* ---- 2. 走完线的人改「重读」：只处理 FX58 推荐卡，不碰 FX60 的 FX56/57 卡 ---- */
  doneOf(id){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    if (!F) return false;
    const f = F.ensure && F.ensure();
    const p = f && f.people ? f.people[id] : null;
    const seq = F.story ? F.story(id) : [];
    const seen = (p && Array.isArray(p.seen)) ? p.seen.length : 0;
    return seq.length > 0 && seen >= seq.length;
  },
  patchPlan(){
    const U = (typeof UI58 !== 'undefined') ? UI58 : null;
    if (!U) return false;
    const self = this;
    return this.wrap(U, 'planHTML', function(prev){
      return function(){
        let h = '';
        try { h = String(prev.apply(U, arguments)); } catch(e){ h = ''; }
        if (!h || h.indexOf('data-act="fx58Meet"') < 0) return h;
        const F = (typeof FX58 !== 'undefined') ? FX58 : null;
        const people = F && F.recommend ? F.recommend() : [];
        const D = self.D();
        const go = (D && D.FX58_TEXTS && D.FX58_TEXTS.goMeet) || '去见';
        const replay = self.txt('replayShort') || '重读';
        /* 每个推荐卡按钮带唯一 data-id="f:<id>"，据此精确替换 act 与文案。 */
        people.forEach(r => {
          if (!self.doneOf(r.id)) return;
          const needle = 'data-act="fx58Meet" data-id="f:' + self.esc(r.id) + '">' +
            self.esc(go) + '</button>';
          const repl = 'data-act="fx56Replay" data-id="z:' + self.esc(r.id) + '">' +
            self.esc(replay) + '</button>';
          h = h.split(needle).join(repl);
        });
        return h;
      };
    });
  },

  /* ---- 4. 地点 chip 显示在场人数 ---- */
  patchNav(){
    const U = (typeof UI58 !== 'undefined') ? UI58 : null;
    if (!U) return false;
    const self = this;
    return this.wrap(U, 'navHTML', function(prev){
      return function(){
        let h = '';
        try { h = String(prev.apply(U, arguments)); } catch(e){ h = ''; }
        const F = (typeof FX58 !== 'undefined') ? FX58 : null;
        if (!F || !h) return h;
        F.places().forEach(p => {
          const n = F.people(p.id).length;
          const count = self.txt('chipCount', { n:n });
          const needle = '>' + self.esc(p.icon) + ' ' + self.esc(p.name) + '</button>';
          h = h.split(needle).join('>' + self.esc(p.icon) + ' ' + self.esc(p.name) +
            self.esc(count) + '</button>');
        });
        return h;
      };
    });
  },

  /* ---- 5. 角色卡「上次见面」行 ---- */
  lastLine(id){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    if (!F || !id) return '';
    const f = F.ensure && F.ensure();
    const p = f && f.people ? f.people[id] : null;
    const last = p && typeof p.lastMeet === 'number' ? p.lastMeet : 0;
    const day = F.day ? F.day() : 1;
    let s = '';
    if (!last) s = this.txt('lastNone');
    else if (last === day) s = this.txt('lastToday');
    else if (last === day - 1) s = this.txt('lastYesterday');
    else s = this.txt('lastDaysAgo', { n:Math.max(2, day - last) });
    return '<div class="fx61-last">' + this.esc(s) + '</div>';
  },
  patchCards(){
    const U58 = (typeof UI58 !== 'undefined') ? UI58 : null;
    const U57 = (typeof UI57 !== 'undefined') ? UI57 : null;
    const self = this;
    let n = 0;
    if (U58) n += this.wrap(U58, 'cardHTML', function(prev){
      return function(r){
        let h = '';
        try { h = String(prev.apply(U58, arguments)); } catch(e){ h = ''; }
        if (!h || !r) return h;
        const line = self.lastLine(r.id);
        if (line) h = h.replace('<div class="fx56-acts">', line + '<div class="fx56-acts">');
        return h;
      };
    }) ? 1 : 0;
    if (U57) n += this.wrap(U57, 'cardHTML', function(prev){
      return function(r){
        let h = '';
        try { h = String(prev.apply(U57, arguments)); } catch(e){ h = ''; }
        if (!h || !r) return h;
        const line = self.lastLine(r.id);
        if (line) h = h.replace('<div class="fx57-acts">', line + '<div class="fx57-acts">');
        return h;
      };
    }) ? 1 : 0;
    return n > 0;
  },

  /* ---- 6. Lab 会议已见 N/4 ---- */
  patchMeeting(){
    const U = (typeof UI57 !== 'undefined') ? UI57 : null;
    if (!U) return false;
    const self = this;
    return this.wrap(U, 'meetingHTML', function(prev){
      return function(){
        let h = '';
        try { h = String(prev.apply(U, arguments)); } catch(e){ h = ''; }
        const F = (typeof FX57 !== 'undefined') ? FX57 : null;
        if (!F || !h) return h;
        const f = F.ensure && F.ensure();
        const roster = F.roster ? F.roster() : [];
        let seen = 0;
        roster.forEach(r => {
          const p = f && f.people ? f.people[r.id] : null;
          if (p && Array.isArray(p.seen) && p.seen.length) seen++;
        });
        const badge = '<div class="fx61-mt-seen">' +
          self.esc(self.txt('meetSeen', { n:seen, m:roster.length })) + '</div>';
        h = h.replace('</div><button', badge + '</div><button');
        if (h.indexOf('fx61-mt-seen') < 0) h = h + badge;
        return h;
      };
    });
  },

  /* ---- 7. 播片开着时切页签：先收起播片，避免播片层盖在别的页上 ---- */
  patchTab(){
    if (this._tabBound) return true;
    this._tabBound = true;
    document.addEventListener('click', (e) => {
      let tab = null;
      try { tab = e && e.target && e.target.closest ? e.target.closest('.tab') : null; } catch(err){}
      if (!tab) return;
      let closed = false;
      try {
        const c56 = document.getElementById('fx56Cine');
        if (c56 && typeof UI56 !== 'undefined' && UI56.close){ UI56.close(false); closed = true; }
      } catch(err){}
      try {
        const c57 = document.getElementById('fx57Cine');
        if (c57 && typeof UI57 !== 'undefined' && UI57.close){ UI57.close(false); closed = true; }
      } catch(err){}
      return closed;
    }, true);
    return true;
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.label = !!this.patchMount(); } catch(e){ r.label = false; }
    try { r.plan = !!this.patchPlan(); } catch(e){ r.plan = false; }
    try { r.nav = !!this.patchNav(); } catch(e){ r.nav = false; }
    try { r.cards = !!this.patchCards(); } catch(e){ r.cards = false; }
    try { r.meeting = !!this.patchMeeting(); } catch(e){ r.meeting = false; }
    try { r.tab = !!this.patchTab(); } catch(e){ r.tab = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI61 = UI61;
try { UI61.init(); } catch(e){}
