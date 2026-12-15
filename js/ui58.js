/* =========================================================
   ui58.js —— FX5.8 希望峰界面整理
   修入口：从任意页签进入都先收起弹层并切到世界页。
   内容：地点筛选、当日告示、顺路的人、单人速写卡。
   只包装冷路径，不改 FX5.6 / FX5.7 旧层文件。
   ========================================================= */
'use strict';

const UI58 = {
  SCENE:'hopepeak',
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  F(){ return (typeof FX58 !== 'undefined') ? FX58 : null; },
  H(){ return (typeof UI56 !== 'undefined') ? UI56 : null; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  clean(id){ return String(id == null ? '' : id).replace(/^f:/, '').replace(/^z:/, ''); },
  txt(k, vars){ const F = this.F(); return F ? F.txt(k, vars) : ''; },

  /* 弹层会盖住世界页。入口统一先收起，再切到世界页；两个动作都不写存档。 */
  prepare(switchTab){
    try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
    if (switchTab){
      const tab = document.querySelector('.tab[data-tab="world"]');
      if (tab && !tab.classList.contains('active')) tab.click();
    }
    return true;
  },

  btn(act, label, id, cls){
    return '<button class="fx58-btn ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      (id === undefined ? '' : ' data-id="f:' + this.esc(id) + '"') + '>' +
      this.esc(label) + '</button>';
  },

  boardHTML(){
    const F = this.F(); if (!F) return '';
    const lines = F.board(F.day());
    let h = '<div class="fx58-board"><div class="fx58-sec-t">' + this.esc(this.txt('boardTitle')) + '</div>';
    lines.forEach((line, i) => {
      h += '<div class="fx58-note" data-act="fx58Board" data-id="f:' + i + '">' +
        '<span class="fx58-note-dot">' + (i + 1) + '</span>' +
        '<span class="fx58-note-txt">' + this.esc(line) + '</span>' +
        (F.boardSeen(i) ? '<span class="fx58-note-seen">看过</span>' : '') +
        '</div>';
    });
    h += '</div>';
    return h;
  },

  planHTML(){
    const F = this.F(); if (!F) return '';
    const people = F.recommend();
    let h = '<div class="fx58-plan"><div class="fx58-sec-t">' + this.esc(this.txt('planTitle')) + '</div><div class="fx58-plan-row">';
    people.forEach(r => {
      h += '<div class="fx58-plan-card">' +
        '<div class="fx58-plan-name">' + this.esc(r.name) + '</div>' +
        '<div class="fx58-plan-place">' + this.esc(F.placeName(F.placeOf(r.id))) + ' · ' + this.esc(F.hint(r.id)) + '</div>' +
        this.btn('fx58Meet', this.txt('goMeet'), r.id, 'fx58-btn-mini') +
        '</div>';
    });
    h += '</div></div>';
    return h;
  },

  navHTML(){
    const F = this.F(), H = this.H(); if (!F || !H) return '';
    const cur = F.filter();
    let h = '<div class="fx58-nav">';
    F.places().forEach(p => {
      const on = cur === p.id;
      h += '<button class="fx58-chip' + (on ? ' on' : '') + '" data-act="fx58Filter" data-id="f:' +
        this.esc(p.id) + '">' + this.esc(p.icon) + ' ' + this.esc(p.name) + '</button>';
    });
    h += '</div>';
    return h;
  },

  cardHTML(r){
    const H = this.H(), F = this.F(); if (!H || !F) return '';
    const F56 = (typeof FX56 !== 'undefined') ? FX56 : null;
    const afford = F56 && F56.afford ? F56.afford(r.id) : 0;
    const ledger = F56 && F56.ensure ? F56.ensure() : null;
    const p = ledger && ledger.people ? ledger.people[r.id] : null;
    const seq = F56 && F56.story ? F56.story(r.id) : [];
    const seen = (p && Array.isArray(p.seen)) ? p.seen.length : 0;
    const doneAll = seq.length > 0 && seen >= seq.length &&
      seq.some(s => s.ending && p && Array.isArray(p.seen) && p.seen.indexOf(String(s.id)) >= 0);
    const place = F.placeOf(r.id);
    const affordLine = afford > 0 ? H.txt('afford', { n:afford }) : H.txt('affordNone');
    const progLine = doneAll
      ? '<div class="fx56-prog fx56-prog-done">' + this.esc(H.txt('cleared')) + '</div>'
      : '<div class="fx56-prog">' + this.esc(H.txt('progress', { n:seen, m:seq.length || 5 })) + '</div>';
    const acts = H.btn('fx56Meet', H.txt('actMeet'), r.id) +
      H.btn('fx56Drink', H.txt('actDrink'), r.id) +
      (seen > 0 ? H.btn('fx56Replay', H.txt('actReplay'), r.id) : '');
    return '<div class="fx56-card fx58-card" data-fx56-id="' + this.esc(r.id) + '">' +
      '<div class="fx56-no">' + r.no + '</div>' +
      '<div class="fx58-card-top">' +
        '<div class="fx56-art fx58-art"><img class="fx56-img" src="' +
          this.esc(F.D() && F.D().FX56_PORTRAIT ? F.D().FX56_PORTRAIT.src(r.id) : '') +
          '" alt="' + this.esc(r.name) + '" /></div>' +
        '<div class="fx58-card-side">' +
          '<div class="fx58-place">' + this.esc(F.placeIcon(place)) + ' ' + this.esc(F.placeName(place)) + '</div>' +
          '<div class="fx56-name">' + this.esc(r.name) + '</div>' +
          '<div class="fx56-title">' + this.esc(r.title) + '</div>' +
          '<div class="fx58-hint-k">' + this.esc(this.txt('hintLabel')) + '</div>' +
          '<div class="fx58-hint">' + this.esc(F.hint(r.id)) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="fx56-afford">' + this.esc(affordLine) + '</div>' +
      progLine +
      '<div class="fx56-acts">' + acts + '</div>' +
      '</div>';
  },

  gridHTML(){
    const F = this.F(); if (!F) return '';
    const list = F.people();
    return '<div class="fx56-grid fx58-grid">' + list.map(r => this.cardHTML(r)).join('') + '</div>';
  },

  sceneHTML(){
    const H = this.H(), F = this.F(); if (!H || !F) return '';
    const cur = F.placeName(F.filter());
    return '<div class="fx56-scene fx58-scene">' +
      '<div class="fx58-hero">' +
        '<div class="fx58-kicker">希望峰学园 · ' + this.esc(cur) + '</div>' +
        '<div class="fx58-title">' + this.esc(this.txt('sceneTitle')) + '</div>' +
        '<div class="fx58-sub">' + this.esc(this.txt('sceneNote')) + '</div>' +
        '<div class="fx58-hero-foot">' +
          '<button class="fx58-back" data-act="fx56Back">' + this.esc(H.txt('back')) + '</button>' +
        '</div>' +
      '</div>' +
      this.boardHTML() +
      this.planHTML() +
      this.navHTML() +
      '<div class="fx56-roster-t">' + this.esc(this.txt('rosterTitle')) + '</div>' +
      this.gridHTML() +
      '</div>';
  },

  /* ---------------- 包装 ---------------- */
  patchEntrances(){
    const H = this.H(); if (!H) return false;
    const self = this;
    if (H.enter && !H.enter._fx58Wrapped){
      const prev = H.enter;
      const w = function(){ self.prepare(true); return prev.call(H); };
      this.keep(w, prev); w._fx58Wrapped = true; H.enter = w;
    }
    if (H.open && !H.open._fx58Wrapped){
      const prevOpen = H.open;
      const wo = function(){ self.prepare(false); return prevOpen.apply(H, arguments); };
      this.keep(wo, prevOpen); wo._fx58Wrapped = true; H.open = wo;
    }
    if (H.sceneHTML && !H.sceneHTML._fx58Wrapped){
      const prevScene = H.sceneHTML;
      const ws = function(){
        let sc = '';
        try { sc = (typeof World !== 'undefined' && World.w) ? World.w().scene : ''; } catch(e){}
        if (sc !== self.SCENE) return prevScene.call(H);
        return self.sceneHTML();
      };
      this.keep(ws, prevScene); ws._fx58Wrapped = true; H.sceneHTML = ws;
    }
    const U57 = (typeof UI57 !== 'undefined') ? UI57 : null;
    if (U57 && U57.enter && !U57.enter._fx58Wrapped){
      const prev57 = U57.enter;
      const w57 = function(){ self.prepare(true); return prev57.call(U57); };
      this.keep(w57, prev57); w57._fx58Wrapped = true; U57.enter = w57;
    }
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    if (U.actions.fx58Filter && U.actions.fx58Filter._fx58Wrapped) return false;
    const self = this;
    U.actions.fx58Filter = function(id){
      const F = self.F(); if (!F || !F.setFilter(id)) return false;
      self.prepare(false);
      if (U && typeof U.renderWorld === 'function') U.renderWorld(true);
      return true;
    };
    U.actions.fx58Board = function(id){
      const F = self.F(); if (!F) return false;
      F.readBoard(self.clean(id));
      if (U && typeof U.renderWorld === 'function') U.renderWorld(true);
      return true;
    };
    U.actions.fx58Meet = function(id){
      const key = self.clean(id);
      if (U.actions.fx56Meet) return U.actions.fx56Meet.call(this, 'z:' + key);
      return false;
    };
    ['fx58Filter','fx58Board','fx58Meet'].forEach(k => {
      if (U.actions[k]) U.actions[k]._fx58Wrapped = true;
    });
    return true;
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.entrances = !!this.patchEntrances(); } catch(e){ r.entrances = false; }
    try { r.actions = !!this.patchActions(); } catch(e){ r.actions = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI58 = UI58;
try { UI58.init(); } catch(e){}
