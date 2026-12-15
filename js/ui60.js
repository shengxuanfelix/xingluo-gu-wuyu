/* =========================================================
   ui60.js —— FX6.0 全游戏界面体验修正
   1. 播片 ESC 可退出
   2. 播片提示与打字状态一致
   3. 常客来信展开态在重绘后保留
   4. 走完线的卡不再留无效「约见 / 邀一杯」
   5. Lab 会议未解锁时给差几人与直达入口
   6. 新层按钮键盘焦点可见（样式在 style60.css）
   只包装冷路径，不改剧本、规则与硬断言表。
   ========================================================= */
'use strict';

const UI60 = {
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  txt(k, vars){
    const D = this.D(), t = (D && D.FX60_TEXTS) || {};
    let s = String(t[k] || '');
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(String(vars[v])); });
    return s;
  },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  wrap(obj, name, fn){
    if (!obj || typeof obj[name] !== 'function' || obj[name]._fx60Wrapped) return false;
    const prev = obj[name];
    const w = fn(prev);
    if (typeof w !== 'function') return false;
    this.keep(w, prev);
    w._fx60Wrapped = true;
    obj[name] = w;
    return true;
  },

  /* 播片提示：打字中说「显示全文」，打完说「继续」。 */
  syncTip(kind){
    const H = (typeof globalThis !== 'undefined') ? globalThis['UI' + kind] : null;
    const root = document.getElementById(kind === '56' ? 'fx56Cine' : 'fx57Cine');
    if (!H || !root) return;
    const tip = root.querySelector('.fx56-tip') || root.querySelector('.fx57-tip');
    if (!tip) return;
    tip.textContent = H._tw ? this.txt('cineTyping') : this.txt('cineReady');
  },
  patchCineTips(){
    const self = this;
    ['56','57'].forEach(kind => {
      const H = (typeof globalThis !== 'undefined') ? globalThis['UI' + kind] : null;
      if (!H) return;
      this.wrap(H, 'nextBeat', function(prev){
        return function(){
          const r = prev.apply(H, arguments);
          try { self.syncTip(kind); } catch(e){}
          return r;
        };
      });
    });
  },

  patchEsc(){
    if (this._escBound) return;
    this._escBound = true;
    const self = this;
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      let closed = false;
      try {
        if (document.getElementById('fx56Cine') && typeof UI56 !== 'undefined' && UI56.close){
          UI56.close(false); closed = true;
        }
      } catch(err){}
      try {
        if (document.getElementById('fx57Cine') && typeof UI57 !== 'undefined' && UI57.close){
          UI57.close(false); closed = true;
        }
      } catch(err){}
      if (closed){ try { e.preventDefault(); } catch(err){} }
    });
  },

  patchLetter(){
    const U55 = (typeof UI55 !== 'undefined') ? UI55 : null;
    if (!U55) return;
    const self = this;
    this.wrap(U55, 'open', function(prev){
      return function(){ const r = prev.apply(U55, arguments); self._letterOpen = true; return r; };
    });
    this.wrap(U55, 'fold', function(prev){
      return function(){ const r = prev.apply(U55, arguments); self._letterOpen = false; return r; };
    });
    this.wrap(U55, 'letterCard', function(prev){
      return function(){
        let h = '';
        try { h = String(prev.apply(U55, arguments)); } catch(e){ h = ''; }
        if (self._letterOpen && h.indexOf('fx55-open') < 0)
          h = h.replace('class="card fx55-card"', 'class="card fx55-card fx55-open"');
        return h;
      };
    });
  },

  doneButtons(html, acts, doneClass){
    if (!html || html.indexOf(doneClass) < 0) return html;
    acts.forEach(a => {
      const re = new RegExp('<button[^>]*data-act="' + a + '"[^>]*>[\\s\\S]*?<\\/button>', 'g');
      html = html.replace(re, '');
    });
    return html;
  },
  patchDoneButtons(){
    const U58 = (typeof UI58 !== 'undefined') ? UI58 : null;
    const U57 = (typeof UI57 !== 'undefined') ? UI57 : null;
    const self = this;
    if (U58) this.wrap(U58, 'cardHTML', function(prev){
      return function(){
        const h = prev.apply(U58, arguments);
        return self.doneButtons(String(h || ''), ['fx56Meet','fx56Drink'], 'fx56-prog-done');
      };
    });
    if (U57) this.wrap(U57, 'cardHTML', function(prev){
      return function(){
        const h = prev.apply(U57, arguments);
        return self.doneButtons(String(h || ''), ['fx57Meet','fx57Drink'], 'fx57-prog-done');
      };
    });
  },

  patchMeeting(){
    const U57 = (typeof UI57 !== 'undefined') ? UI57 : null;
    if (!U57) return;
    const self = this;
    this.wrap(U57, 'meetingHTML', function(prev){
      return function(){
        let h = '';
        try { h = String(prev.apply(U57, arguments)); } catch(e){ h = ''; }
        const F = U57.F && U57.F();
        if (!F || !F.ensure || F.meetingReady && F.meetingReady()) return h;
        const f = F.ensure();
        let gap = 0, next = null;
        (F.roster ? F.roster() : []).forEach(r => {
          const p = f && f.people ? f.people[r.id] : null;
          if (!p || !Array.isArray(p.seen) || p.seen.length === 0){ gap++; if (!next) next = r; }
        });
        if (!gap || !next) return h;
        const gapLine = self.txt('meetingGap', { n:gap });
        const goLine = self.txt('meetingGo', { name:next.name });
        h = h.replace(/<div class="fx57-mt-d">[\s\S]*?<\/div>/,
          '<div class="fx57-mt-d">' + self.esc(gapLine) + '</div>');
        const btn = '<button class="btn-s fx57-btn fx57-meet-go" data-act="fx57Meet" data-id="z:' +
          self.esc(next.id) + '">' + self.esc(goLine) + '</button>';
        h = h.replace(/(<button[^>]*fx57-meet-btn[^>]*>[\s\S]*?<\/button>)/, '$1' + btn);
        return h;
      };
    });
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.tips = !!this.patchCineTips() || true; } catch(e){ r.tips = false; }
    try { this.patchEsc(); r.esc = true; } catch(e){ r.esc = false; }
    try { this.patchLetter(); r.letter = true; } catch(e){ r.letter = false; }
    try { this.patchDoneButtons(); r.done = true; } catch(e){ r.done = false; }
    try { this.patchMeeting(); r.meeting = true; } catch(e){ r.meeting = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI60 = UI60;
try { UI60.init(); } catch(e){}
