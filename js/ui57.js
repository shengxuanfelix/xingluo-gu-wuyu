/* =========================================================
   ui57.js —— FX5.7 界面层
   Lab 场景 + 4 名 LabMem 卡位 + 会议按钮 + 播片演绎。
   入口嵌在希望峰页尾（不新增顶栏 chip，避免挤压历史回归）。
   播片机制移植 UI56 已验证链路，数据走 FX57/FX57B_STORY。
   按钮 data-id 一律 z: 前缀；包装 keep() 继承 _fx* 标记。
   ========================================================= */
'use strict';

const UI57 = {
  SCENE:'lab',
  F(){ return (typeof FX57 !== 'undefined') ? FX57 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  txt(k, vars){ const F = this.F(); return F ? F.txt(k, vars) : ''; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  btn(act, label, id, cls){
    return '<button class="btn-s fx57-btn' + (cls ? ' ' + cls : '') + '" data-act="' +
      this.esc(act) + '" data-id="z:' + this.esc(id) + '">' + this.esc(label) + '</button>';
  },
  clean(id){ return String(id == null ? '' : id).replace(/^z:/, ''); },

  cardHTML(r){
    const F = this.F(); if (!F) return '';
    const afford = F.afford(r.id);
    const D = this.D();
    const src = (D && D.FX57_PORTRAIT) ? D.FX57_PORTRAIT.src(r.id) : '';
    const f = F.ensure();
    const p = f && f.people ? f.people[r.id] : null;
    const seq = F.story(r.id);
    const seen = (p && Array.isArray(p.seen)) ? p.seen.length : 0;
    const doneAll = seq.length > 0 && seen >= seq.length;
    const noLabel = this.txt('noLabel', { n:r.no });
    const affordLine = afford > 0 ? this.txt('afford', { n:afford }) : this.txt('affordNone');
    const progLine = doneAll
      ? '<div class="fx57-prog fx57-prog-done">' + this.esc(this.txt('cleared')) + '</div>'
      : '<div class="fx57-prog">' + this.esc(this.txt('progress', { n:seen, m:seq.length })) + '</div>';
    const acts = this.btn('fx57Meet', this.txt('actMeet'), r.id) +
      this.btn('fx57Drink', this.txt('actDrink'), r.id) +
      (seen > 0 ? this.btn('fx57Replay', this.txt('actReplay'), r.id) : '');
    return '<div class="fx57-card" data-fx57-id="' + this.esc(r.id) + '">' +
      '<div class="fx57-no">' + this.esc(noLabel) + '</div>' +
      '<div class="fx57-art"><img class="fx57-img" src="' + this.esc(src) +
        '" alt="' + this.esc(r.name) + '" /></div>' +
      '<div class="fx57-name">' + this.esc(r.name) + '</div>' +
      '<div class="fx57-alias">' + this.esc(r.alias) + '</div>' +
      '<div class="fx57-title">' + this.esc(r.title) + '</div>' +
      '<div class="fx57-afford">' + this.esc(affordLine) + '</div>' +
      progLine +
      '<div class="fx57-acts">' + acts + '</div>' +
      '</div>';
  },

  gridHTML(){
    const F = this.F(); if (!F) return '';
    return '<div class="fx57-grid">' + F.roster().map(r => this.cardHTML(r)).join('') + '</div>';
  },

  meetingHTML(){
    const F = this.F(); if (!F) return '';
    const ready = F.meetingReady();
    const done = F.ensure().meeting.seen;
    const label = !ready ? this.txt('meetLocked') : (done ? this.stxt('meetingDone') : this.txt('meetBtn'));
    const btn = (ready && !done)
      ? this.btn('fx57Meeting', label, 'meeting', 'fx57-meet-btn')
      : '<button class="btn-s fx57-btn fx57-meet-btn" disabled>' + this.esc(label) + '</button>';
    return '<div class="fx57-meeting">' +
      '<div class="fx57-mt-t">' + this.esc(this.txt('meetTitle')) + '</div>' +
      '<div class="fx57-mt-d">' + this.esc(this.txt('meetDesc')) + '</div>' +
      btn + '</div>';
  },

  sceneHTML(){
    return '<div class="fx57-scene">' +
      '<div class="fx57-head">' +
        '<div class="fx57-h-t">' + this.esc(this.txt('sceneName')) + '</div>' +
        '<div class="fx57-h-s">' + this.esc(this.txt('sceneSub')) + '</div>' +
        '<div class="fx57-h-d">' + this.esc(this.txt('sceneDesc')) + '</div>' +
      '</div>' +
      this.gridHTML() +
      this.meetingHTML() +
      '<div class="fx57-back">' + this.btn('fx57Back', this.txt('back'), 'village') + '</div>' +
      '</div>';
  },

  /* 嵌在希望峰页尾的入口卡。复用 UI56 的场景 HTML，末尾追加一段。 */
  hopepeakEntryHTML(){
    return '<div class="fx57-entry">' +
      '<div class="fx57-entry-t">' + this.esc(this.txt('goTitle')) + '</div>' +
      '<div class="fx57-entry-d">' + this.esc(this.txt('goDesc')) + '</div>' +
      this.btn('fx57Go', this.txt('goBtn'), 'lab', 'fx57-entry-btn') +
      '</div>';
  },

  enter(){
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    if (w) w.scene = this.SCENE;
    try { if (typeof World !== 'undefined' && World.visit) World.visit(this.SCENE); } catch(e){}
    try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('sceneSwitch', { id:this.SCENE }); } catch(e){}
    const U = this.U();
    if (U){ U._resetScroll = true; try { U.renderWorld(true); } catch(e){} }
    try { if (this.F()) this.F().visit(); } catch(e){}
  },

  toast(msg){ try { if (typeof toast === 'function') toast(msg); } catch(e){} },
  stxt(k, vars){ const F = this.F(); return F ? F.stxt(k, vars) : ''; },

  /* ---------------- 播片演绎（移植 UI56） ---------------- */
  ptFor(id, b){
    const D = this.D();
    if (!D || !D.FX57_PORTRAIT) return '';
    const w = String((b && b.w) || '');
    if (!w) return '';
    const r = (D.FX57_ROSTER || []).find(x => x.name && w.indexOf(x.name.slice(0,2)) >= 0);
    if (r) return D.FX57_PORTRAIT.src(r.id);
    return '';
  },
  whoName(w){ return String(w == null ? '' : w); },

  mount(r){
    const old = document.getElementById('fx57Cine');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const host = document.getElementById('app') || document.body;
    const def = this.F() ? this.F().def(r.id) : null;
    const who = def ? def.name : (r.id === 'meeting' ? this.txt('meetTitle') : '');
    const html = '<div class="fx57-cine" id="fx57Cine" data-act="fx57Next">' +
      '<div class="fx57-top"><span>' + this.esc(r.label || who) + '</span>' +
        '<button class="fx57-fold" data-act="fx57Fold">' + this.esc(this.txt('fold')) + '</button></div>' +
      '<div class="fx57-stage"><img class="fx57-pt" id="fx57Pt" alt="" src="" /></div>' +
      '<div class="fx57-box">' +
        '<div class="fx57-who" id="fx57Who"></div>' +
        '<div class="fx57-txt" id="fx57Txt"></div>' +
        '<div class="fx57-tip">' + this.esc(this.txt('tip')) + '</div>' +
        '<div class="fx57-choices" id="fx57Choices"></div>' +
      '</div></div>';
    host.insertAdjacentHTML('beforeend', html);
    const first = (r.beats || []).find(b => b && b.t === 'q');
    const pt = document.getElementById('fx57Pt');
    if (pt && first){ const src = this.ptFor(r.id, first); if (src) pt.src = src; }
    return true;
  },

  openResult(r){
    if (!r || !r.ok){ this.toast((r && r.msg) || ''); return false; }
    this._reading = r;
    this._beats = r.beats.slice();
    this._idx = -1;
    this._picked = false;
    this._choiceShown = false;
    this._tw = null;
    this._ending = !!r.ending;
    this.mount(r);
    this.nextBeat();
    return true;
  },
  open(id, kind, replay, segId){
    const F = this.F(); if (!F) return false;
    return this.openResult(F.begin(this.clean(id), segId || null, !!replay, kind || 'meet'));
  },
  openMeeting(){ const F = this.F(); if (!F) return false; return this.openResult(F.meeting()); },

  nextBeat(){
    const el = document.getElementById('fx57Txt');
    if (this._tw && el){
      clearInterval(this._tw); this._tw = null;
      el.textContent = el.getAttribute('data-full') || '';
      return true;
    }
    const beats = this._beats;
    if (!Array.isArray(beats)) return this.close(false);
    this._idx++;
    if (this._idx >= beats.length){
      if (this._reading && this._reading.choice && !this._picked){
        if (!this._choiceShown){ this.showChoice(); this._choiceShown = true; }
        return true;
      }
      return this.close(true);
    }
    const b = beats[this._idx] || {};
    const root = document.getElementById('fx57Cine');
    if (!root) return false;
    const who = root.querySelector('.fx57-who');
    const pt = root.querySelector('.fx57-pt');
    const isQ = b.t === 'q';
    if (who){
      who.textContent = isQ ? this.whoName(b.w) : '';
      who.className = 'fx57-who' + (isQ ? ' is-on' : '');
    }
    if (pt){
      const src = this.ptFor(this._reading ? this._reading.id : '', b);
      if (src) pt.src = src;
      pt.className = 'fx57-pt' + (isQ ? '' : ' is-dim');
    }
    if (el){
      el.className = 'fx57-txt' + (isQ ? '' : ' narr');
      this.typeText(el, b.s || '');
    }
    return true;
  },

  typeText(el, text){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const full = String(text == null ? '' : text);
    el.setAttribute('data-full', full);
    el.textContent = '';
    if (typeof setInterval !== 'function'){ el.textContent = full; return; }
    const D = this.D();
    const cfg = (D && D.FX57B_CFG) || {};
    const speed = Math.max(8, Number(cfg.typeSpeed) || 22);
    let i = 0;
    this._tw = setInterval(() => {
      i += 1; el.textContent = full.slice(0, i);
      if (i >= full.length){ clearInterval(this._tw); this._tw = null; }
    }, speed);
  },

  showChoice(){
    const box = document.getElementById('fx57Choices');
    const r = this._reading;
    if (!box || !r || !r.choice) return false;
    let h = '<div class="fx57-q">' + this.esc(r.choice.q || this.txt('choose')) + '</div>';
    (r.choice.opts || []).forEach(o => {
      h += '<button class="fx57-opt" data-act="fx57Pick" data-id="z:' +
        this.esc(o.id) + '">' + this.esc(o.label) + '</button>';
    });
    box.innerHTML = h;
    return true;
  },

  pick(optId){
    const F = this.F(); if (!F || !this._reading) return false;
    const rid = this._reading.id;
    const isMt = rid === 'meeting';
    const r = isMt ? F.meetingChoose(this.clean(optId))
                   : F.choose(rid, this._reading.seg, this.clean(optId));
    if (!r.ok){ this.close(false); return false; }
    this._picked = true; this._choiceShown = false;
    const box = document.getElementById('fx57Choices');
    if (box) box.innerHTML = '';
    const beats = [];
    if (r.echo) beats.push({ t:'n', s:r.echo });
    beats.push.apply(beats, (r.after || []).slice());
    this._beats = beats; this._idx = -1;
    this.nextBeat();
    return true;
  },

  close(finished){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const el = document.getElementById('fx57Cine');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    const wasReplay = !!(this._reading && this._reading.replay);
    const isEnd = !!this._ending;
    const rid = this._reading ? this._reading.id : '';
    if (finished && !wasReplay && !this._picked && rid && rid !== 'meeting'){
      try { const F = this.F(); if (F) F.settle(rid, this._reading.seg); } catch(e){}
    }
    this._reading = null; this._beats = null; this._idx = -1;
    this._picked = false; this._choiceShown = false; this._ending = false;
    if (finished && !wasReplay) this.toast(isEnd ? this.txt('doneEnd') : this.txt('done'));
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} }
    return true;
  },

  /* ---------------- 包装与动作 ---------------- */
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx57Wrapped) return false;
    const self = this, prev = U.renderScene, orig = prev.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc === self.SCENE){
        const body = document.getElementById('sceneBody');
        if (body && typeof setHTML === 'function'){
          setHTML(body, self.sceneHTML());
          if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
          return;
        }
        return;
      }
      const out = orig();
      /* 希望峰页尾追加 Lab 入口。UI56 已把内容写进 sceneBody，这里在其后追加。 */
      if (sc === 'hopepeak'){
        try {
          const body = document.getElementById('sceneBody');
          if (body && !body.querySelector('.fx57-entry')){
            body.insertAdjacentHTML('beforeend', self.hopepeakEntryHTML());
            if (Array.isArray(self.U().afterRender)) self.U().afterRender.forEach(fn => { try { fn(); } catch(e){} });
          }
        } catch(e){}
      }
      return out;
    };
    this.keep(wrapped, prev);
    wrapped._fx57Wrapped = true;
    U.renderScene = wrapped;

    if (typeof World !== 'undefined' && World.sceneUnlocked && !World.sceneUnlocked._fx57Wrapped){
      const ou = World.sceneUnlocked.bind(World);
      const wu = function(id){ if (String(id) === self.SCENE) return true; return ou(id); };
      this.keep(wu, World.sceneUnlocked);
      wu._fx57Wrapped = true;
      World.sceneUnlocked = wu;
    }
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    if (U.actions.fx57Go && U.actions.fx57Go._fx57Wrapped) return false;
    const self = this;
    U.actions.fx57Go = function(){ self.enter(); return true; };
    U.actions.fx57Meet = function(id){ return self.open(self.clean(id), 'meet', false); };
    U.actions.fx57Drink = function(id){ return self.open(self.clean(id), 'drink', false); };
    U.actions.fx57Replay = function(id){
      id = self.clean(id);
      const F = self.F(), f = F && F.ensure ? F.ensure() : null;
      const p = f && f.people ? f.people[id] : null;
      const last = (p && Array.isArray(p.seen) && p.seen.length) ? p.seen[p.seen.length - 1] : null;
      return self.open(id, 'meet', true, last);
    };
    U.actions.fx57Meeting = function(){ return self.openMeeting(); };
    U.actions.fx57Next = function(){ return self.nextBeat(); };
    U.actions.fx57Fold = function(){ return self.close(false); };
    U.actions.fx57Pick = function(id){ return self.pick(id); };
    U.actions.fx57Back = function(){
      try { World.w().scene = 'hopepeak'; } catch(e){}
      try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('sceneSwitch', { id:'hopepeak' }); } catch(e){}
      const U2 = self.U(); if (U2){ U2._resetScroll = true; try { U2.renderWorld(true); } catch(e){} }
      return true;
    };
    ['fx57Go','fx57Meet','fx57Drink','fx57Replay','fx57Meeting','fx57Next','fx57Fold','fx57Pick','fx57Back'].forEach(k => {
      if (U.actions[k]) U.actions[k]._fx57Wrapped = true;
    });
    return true;
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.scene = !!this.patchScene(); } catch(e){ r.scene = false; }
    try { r.actions = !!this.patchActions(); } catch(e){ r.actions = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI57 = UI57;
try { UI57.init(); } catch(e){}
