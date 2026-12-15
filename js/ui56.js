/* =========================================================
   ui56.js —— FX5.6 界面层（骨架）
   希望峰学园虚拟场景 + 16 名角色卡位网格。
   11 名有立绘、5 名扩展位占位，尺寸/位置/样式完全一致，便于后续替换。
   包装 UI.renderScene / renderSceneBar 并 keep() 继承 _fx* 标记；
   按钮 data-id 一律 z: 前缀；不改任何旧层生产文件。
   ========================================================= */
'use strict';

const UI56 = {
  SCENE:'hopepeak',
  F(){ return (typeof FX56 !== 'undefined') ? FX56 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, vars){ const F = this.F(); return F ? F.txt(k, vars) : ''; },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  btn(act, label, id){
    return '<button class="btn-s fx56-btn" data-act="' + this.esc(act) +
      '" data-id="z:' + this.esc(id) + '">' + this.esc(label) + '</button>';
  },

  /* 单张角色卡：有图与占位走同一套结构、同一套 class，只有内容和标记不同。
     扩展位图区放明确的占位盒（含序号 + 待补说明），尺寸与有图卡一致。 */
  cardHTML(r){
    const F = this.F();
    const afford = (F && F.afford) ? F.afford(r.id) : 0;
    const art = r.hasArt;
    const D = this.D();
    const src = (D && D.FX56_PORTRAIT) ? D.FX56_PORTRAIT.src(r.id) : '';
    const artBox = art
      ? '<div class="fx56-art"><img class="fx56-img" src="' + this.esc(src) +
        '" alt="' + this.esc(r.name) + '" /></div>'
      : '<div class="fx56-art fx56-art-empty">' +
          '<div class="fx56-empty-mark">扩展位 ' + r.no + '/16</div>' +
          '<div class="fx56-empty-hint">' + this.esc(this.txt('emptyTitle')) + '</div>' +
          '<div class="fx56-empty-hint2">' + this.esc(this.txt('emptyDesc')) + '</div>' +
        '</div>';
    const tag = art ? this.txt('builtTag') : this.txt('emptyTag');
    const name = art ? r.name : this.txt('emptyName');
    const title = art ? r.title : this.txt('emptyTitle');
    const affordLine = afford > 0 ? this.txt('afford', { n:afford }) : this.txt('affordNone');
    /* 剧情进度：已读段数 / 该人总段数，通关结局单独标。 */
    const f = F && F.ensure ? F.ensure() : null;
    const p = f && f.people ? f.people[r.id] : null;
    const seq = F && F.story ? F.story(r.id) : [];
    const seen = (p && Array.isArray(p.seen)) ? p.seen.length : 0;
    const doneAll = seq.length > 0 && seen >= seq.length && seq.some(s => s.ending && (p && p.seen.indexOf(String(s.id)) >= 0));
    const progLine = !art ? '' : (doneAll
      ? '<div class="fx56-prog fx56-prog-done">' + this.esc(this.txt('cleared')) + '</div>'
      : '<div class="fx56-prog">' + this.esc(this.txt('progress', { n:seen, m:seq.length || 5 })) + '</div>');
    const acts = art
      ? this.btn('fx56Meet', this.txt('actMeet'), r.id) + this.btn('fx56Drink', this.txt('actDrink'), r.id) +
        (seen > 0 ? this.btn('fx56Replay', this.txt('actReplay'), r.id) : '')
      : '';
    return '<div class="fx56-card' + (art ? '' : ' fx56-card-empty') + '" data-fx56-id="' +
      this.esc(r.id) + '">' +
      '<div class="fx56-no">' + r.no + '</div>' +
      artBox +
      '<div class="fx56-tag ' + (art ? 'fx56-tag-built' : 'fx56-tag-empty') + '">' + this.esc(tag) + '</div>' +
      '<div class="fx56-name">' + this.esc(name) + '</div>' +
      '<div class="fx56-title">' + this.esc(title) + '</div>' +
      '<div class="fx56-afford">' + this.esc(affordLine) + '</div>' +
      progLine +
      '<div class="fx56-acts">' + acts + '</div>' +
      '</div>';
  },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },

  gridHTML(){
    const F = this.F(); if (!F) return '';
    const cards = F.roster().map(r => this.cardHTML(r)).join('');
    return '<div class="fx56-grid">' + cards + '</div>';
  },

  sceneHTML(){
    return '<div class="fx56-scene">' +
      '<div class="fx56-head">' +
        '<div class="fx56-h-t">' + this.esc(this.txt('sceneName')) + '</div>' +
        '<div class="fx56-h-s">' + this.esc(this.txt('sceneSub')) + '</div>' +
        '<div class="fx56-h-d">' + this.esc(this.txt('sceneDesc')) + '</div>' +
      '</div>' +
      '<div class="fx56-roster-t">' + this.esc(this.txt('cardTitle')) + '</div>' +
      this.gridHTML() +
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

  toast(msg){
    try { if (typeof toast === 'function') toast(msg); } catch(e){}
  },

  /* ---------------- 播片演绎（移植 UI49 已验证机制） ---------------- */
  clean(id){ return String(id == null ? '' : id).replace(/^z:/, ''); },
  ptFor(id, b){
    const D = this.D();
    if (!D || !D.FX56_PORTRAIT) return '';
    const w = String((b && b.w) || '');
    if (!w) return '';                       /* 旁白不切立绘，保留上一张 */
    const r = (D.FX56_ROSTER || []).find(x => x.name && (w === x.name || w.indexOf(x.name.slice(0,2)) >= 0));
    if (r && r.hasArt) return D.FX56_PORTRAIT.src(r.id);
    return '';
  },
  whoName(w){ return String(w == null ? '' : w); },

  mount(r){
    const old = document.getElementById('fx56Cine');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const host = document.getElementById('app') || document.body;
    const def = this.F() ? this.F().def(r.id) : null;
    const who = def ? def.name : '';
    const html = '<div class="fx56-cine" id="fx56Cine" data-act="fx56Next">' +
      '<div class="fx56-top"><span>' + this.esc(r.label || who) + '</span>' +
        '<button class="fx56-fold" data-act="fx56Fold">' + this.esc(this.txt('fold')) + '</button></div>' +
      '<div class="fx56-stage"><img class="fx56-pt" id="fx56Pt" alt="" src="" /></div>' +
      '<div class="fx56-box">' +
        '<div class="fx56-who" id="fx56Who"></div>' +
        '<div class="fx56-txt" id="fx56Txt"></div>' +
        '<div class="fx56-tip">' + this.esc(this.txt('tip')) + '</div>' +
        '<div class="fx56-choices" id="fx56Choices"></div>' +
      '</div></div>';
    host.insertAdjacentHTML('beforeend', html);
    /* 首帧先摆好当前角色的立绘，避免第一次台词时图闪一下。 */
    const first = (r.beats || []).find(b => b && b.t === 'q');
    const pt = document.getElementById('fx56Pt');
    if (pt && first){ const src = this.ptFor(r.id, first); if (src) pt.src = src; }
    return true;
  },

  open(id, kind, replay, segId){
    const F = this.F(); if (!F) return false;
    const r = F.begin(this.clean(id), segId || null, !!replay, kind || 'meet');
    if (!r.ok){ this.toast(r.msg || ''); return false; }
    this._reading = r;
    this._beats = r.beats.slice();
    this._idx = -1;
    this._picked = false;
    this._choiceShown = false;
    this._tw = null;
    this.mount(r);
    this.nextBeat();
    return true;
  },

  nextBeat(){
    const el = document.getElementById('fx56Txt');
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
    const root = document.getElementById('fx56Cine');
    if (!root) return false;
    const who = root.querySelector('.fx56-who');
    const pt = root.querySelector('.fx56-pt');
    const isQ = b.t === 'q';
    if (who){
      who.textContent = isQ ? this.whoName(b.w) : '';
      who.className = 'fx56-who' + (isQ ? ' is-on' : '');
    }
    if (pt){
      const src = this.ptFor(this._reading ? this._reading.id : '', b);
      if (src) pt.src = src;
      pt.className = 'fx56-pt' + (isQ ? '' : ' is-dim');
    }
    if (el){
      el.className = 'fx56-txt' + (isQ ? '' : ' narr');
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
    const cfg = (D && D.FX56B_CFG) || {};
    const speed = Math.max(8, Number(cfg.typeSpeed) || 22);
    let i = 0;
    this._tw = setInterval(() => {
      i += 1;
      el.textContent = full.slice(0, i);
      if (i >= full.length){ clearInterval(this._tw); this._tw = null; }
    }, speed);
  },

  showChoice(){
    const box = document.getElementById('fx56Choices');
    const r = this._reading;
    if (!box || !r || !r.choice) return false;
    let h = '<div class="fx56-q">' + this.esc(r.choice.q || this.txt('choose')) + '</div>';
    (r.choice.opts || []).forEach(o => {
      h += '<button class="fx56-opt" data-act="fx56Pick" data-id="z:' +
        this.esc(o.id) + '">' + this.esc(o.label) + '</button>';
    });
    box.innerHTML = h;
    return true;
  },

  pick(optId){
    const F = this.F(); if (!F || !this._reading) return false;
    const r = F.choose(this._reading.id, this._reading.seg, this.clean(optId));
    if (!r.ok){ this.close(false); return false; }
    this._picked = true;
    this._choiceShown = false;
    const box = document.getElementById('fx56Choices');
    if (box) box.innerHTML = '';
    /* echo 作为即时旁白接在分支前。 */
    const beats = [];
    if (r.echo) beats.push({ t:'n', s:r.echo });
    beats.push.apply(beats, (r.after || []).slice());
    this._beats = beats;
    this._idx = -1;
    if (r.ending) this._ending = true;
    this.nextBeat();
    return true;
  },

  close(finished){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const el = document.getElementById('fx56Cine');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    const wasReplay = !!(this._reading && this._reading.replay);
    const isEnd = !!this._ending;
    /* 无分支段播到底：这里结算，避免 seen/好感不写导致卡段。
       有分支段在 pick() 里已结算（_picked=true），不重复。 */
    if (finished && !wasReplay && !this._picked && this._reading){
      try {
        const F = this.F();
        if (F && typeof F.settle === 'function') F.settle(this._reading.id, this._reading.seg);
      } catch(e){}
    }
    this._reading = null; this._beats = null; this._idx = -1;
    this._picked = false; this._choiceShown = false; this._ending = false;
    if (finished && !wasReplay) this.toast(isEnd ? this.txt('doneEnd') : this.txt('done'));
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){
      try { U.renderWorld(true); } catch(e){}
    }
    return true;
  },

  /* 包装 renderScene：只在 hopepeak 场景接管；其余原样透传。 */
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx56Wrapped) return false;
    const self = this, prev = U.renderScene, orig = prev.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.SCENE) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head,
        '<div class="fx56-head-small">' + self.esc(self.txt('sceneName')) + '</div>');
      if (typeof setHTML === 'function') setHTML(body, self.sceneHTML());
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    this.keep(wrapped, prev);
    wrapped._fx56Wrapped = true;
    U.renderScene = wrapped;

    if (typeof U.renderSceneBar === 'function' && !U.renderSceneBar._fx56Wrapped){
      const pb = U.renderSceneBar, ob = pb.bind(U);
      const wb = function(){
        ob();
        const bar = document.getElementById('sceneBar');
        if (!bar || bar.querySelector('.fx56-chip')) return;
        const chip = '<button class="scene-chip fx56-chip" data-act="fx56Go">🏫 希望峰</button>';
        const act = bar.querySelector('.scene-chip.active');
        if (act) act.insertAdjacentHTML('afterend', chip);
        else bar.insertAdjacentHTML('afterbegin', chip);
      };
      this.keep(wb, pb);
      wb._fx56Wrapped = true;
      U.renderSceneBar = wb;
    }

    if (typeof World !== 'undefined' && World.sceneUnlocked && !World.sceneUnlocked._fx56Wrapped){
      const ou = World.sceneUnlocked.bind(World);
      const wu = function(id){ if (String(id) === self.SCENE) return true; return ou(id); };
      this.keep(wu, World.sceneUnlocked);
      wu._fx56Wrapped = true;
      World.sceneUnlocked = wu;
    }
    return true;
  },

  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    if (U.actions.fx56Go && U.actions.fx56Go._fx56Wrapped) return false;
    const self = this;
    U.actions.fx56Go = function(){ self.enter(); return true; };
    U.actions.fx56Meet = function(id){ return self.open(self.clean(id), 'meet', false); };
    U.actions.fx56Drink = function(id){ return self.open(self.clean(id), 'drink', false); };
    /* 重读：从账本最后看过的一段进 replay，带当时的分支，不重复给好感。 */
    U.actions.fx56Replay = function(id){
      id = self.clean(id);
      const F = self.F(), f = F && F.ensure ? F.ensure() : null;
      const p = f && f.people ? f.people[id] : null;
      const last = (p && Array.isArray(p.seen) && p.seen.length) ? p.seen[p.seen.length - 1] : null;
      return self.open(id, 'meet', true, last);
    };
    U.actions.fx56Next  = function(){ return self.nextBeat(); };
    U.actions.fx56Fold  = function(){ return self.close(false); };
    U.actions.fx56Pick  = function(id){ return self.pick(id); };
    U.actions.fx56Back = function(){
      try { World.w().scene = 'village'; } catch(e){}
      try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('sceneSwitch', { id:'village' }); } catch(e){}
      const U2 = self.U(); if (U2){ U2._resetScroll = true; try { U2.renderWorld(true); } catch(e){} }
      return true;
    };
    ['fx56Go','fx56Meet','fx56Drink','fx56Replay','fx56Next','fx56Fold','fx56Pick','fx56Back'].forEach(k => {
      if (U.actions[k]) U.actions[k]._fx56Wrapped = true;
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

if (typeof globalThis !== 'undefined') globalThis.UI56 = UI56;
try { UI56.init(); } catch(e){}
