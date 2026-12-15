/* =========================================================
   ui21.js —— FX2.4 界面层（增量注册，不改旧文件）
   ---------------------------------------------------------
   1) 登场演出：一个不挂在 .sheet 上的浮层，自带入场动画，
      必须玩家点「打个招呼」才收，点完立刻播初见剧情。
      —— 不挂 .sheet，是为了让别的动作 hideSheets() 关不掉它。
   2) 修 UI10 事件队列：弹层被外部关掉后 _showing 永久卡 true。
   3) 掩盖词表接上 FX25.filterNames，菜名不再被写成「……」。
   4) 农庄·林场（forestry 子页）补一张找人卡。
   加载：ui20.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI25 = {
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  F(){ return (typeof FX25 !== 'undefined' && FX25) ? FX25 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  T(){ return (typeof FX25_TEXTS !== 'undefined' && FX25_TEXTS) ? FX25_TEXTS : null; },
  txt(k, dft){ const F = this.F(); return F ? F.text(k, dft) : dft; },

  /* ---------------- 立绘 ---------------- */
  portrait(id, size){
    if (!id) return '';
    try {
      if (typeof Portrait15 !== 'undefined' && Portrait15 && typeof Portrait15.frame === 'function'){
        const r = Portrait15.frame(id, { label:false, size:size || 'md' });
        if (r) return r;
      }
    } catch(e){}
    try {
      if (typeof Portrait14 !== 'undefined' && Portrait14 && typeof Portrait14.frame === 'function')
        return Portrait14.frame(id, { label:false });
    } catch(e){}
    return '';
  },

  /* =========================================================
     一、登场浮层
     ========================================================= */
  overlayEl(){ return document.querySelector('.fx25-arrival'); },
  cardHTML(key){
    const F = this.F();
    const d = (F ? F.arrivalOf(key) : null) || {};
    const ids = d.ids || [];
    const pt = this.portrait(ids[0] || '', 'md');
    const pts = ids.length > 1 ? this.portrait(ids[1], 'md') : '';
    return '<div class="fx25-arrival-in">' +
      '<div class="fx25-tag">' + this.esc(this.txt('arrivalTag', '✦ 有人来了')) + '</div>' +
      '<div class="fx25-pts">' + pt + pts + '</div>' +
      '<div class="fx25-name">' + this.esc(d.name || '') + '</div>' +
      '<div class="fx25-line">' + this.esc(d.line || '') + '</div>' +
      '<div class="fx25-where">📍 ' + this.esc(d.place || '') + '</div>' +
      '<div class="fx25-btns">' +
        '<button class="btn-s gold" data-act="fx25Greet" data-id="' + this.esc(key) + '">' +
          this.esc(this.txt('greeting', '✋ 打个招呼')) + '</button>' +
        '<button class="btn-s" data-act="fx25Defer" data-id="' + this.esc(key) + '">' +
          this.esc(this.txt('defer', '待会儿')) + '</button>' +
      '</div></div>';
  },
  show(key){
    if (!key || this.overlayEl()) return false;
    const host = document.getElementById('app');
    if (!host) return false;
    const box = document.createElement('div');
    box.className = 'fx25-arrival';
    box.setAttribute('data-fx25-key', String(key));
    box.setAttribute('data-extra', 'fx25-arrival');
    box.setAttribute('role', 'dialog');
    box.innerHTML = this.cardHTML(key);
    host.appendChild(box);
    return true;
  },
  hide(){
    const el = this.overlayEl();
    if (el && el.parentNode) el.parentNode.removeChild(el);
  },

  /* =========================================================
     二、初见剧情：打招呼 → 直接弹剧情，玩家非看不可
     ========================================================= */
  greet(key){
    key = String(key || (this.overlayEl() && this.overlayEl().getAttribute('data-fx25-key')) || '');
    this.hide();
    const F = this.F();
    if (F && key) F.greet(key);
  },
  defer(key){
    key = String(key || (this.overlayEl() && this.overlayEl().getAttribute('data-fx25-key')) || '');
    this.hide();
    const F = this.F();
    if (F && key) F.defer(key);
  },
  openIntro(p){
    const F = this.F();
    if (!F) return;
    const key = String((p && p.key) || '');
    const def = F.arrivalOf(key) || {};
    const payload = (p && p.payload) || {};
    const opts = payload.opts || {};
    const title = payload.title || def.title || this.txt('introBadge', '初见');
    const src = (Array.isArray(payload.lines) && payload.lines.length) ? payload.lines : (def.intro || []);
    const lines = src.map(x => this.esc(x));
    const pt = this.portrait((def.ids || [])[0] || '', 'md');
    const note = '<span class="fx-badge">' + this.esc(this.txt('introBadge', '初见')) + '</span>';
    const buttons = '<button class="btn-s gold" data-act="fx25IntroNext">' +
      this.esc(this.txt('introNext', '继续')) + '</button>';
    if (typeof FX !== 'undefined' && FX && typeof FX.say === 'function'){
      FX.say(title, lines, {
        speaker: opts.speaker || def.speaker || '',
        emoji: opts.emoji || def.emoji || '',
        portrait: pt, note: note, buttons: buttons
      });
    }
  },
  closeIntro(){
    try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
  },

  /* =========================================================
     三、修 UI10 队列：_showing 只由「继续」清，弹层被别的动作
        关掉后会永久卡 true，后续事件只入队不弹。
     ========================================================= */
  patchQueue(){
    const U10 = (typeof UI10 !== 'undefined' && UI10) ? UI10 : null;
    if (!U10 || typeof U10.pushEvent !== 'function' || U10.pushEvent._fx25Wrapped) return false;
    const orig = U10.pushEvent.bind(U10);
    const wrapped = function(p){
      if (this._showing){
        const el = document.getElementById('picker');
        if (el && el.classList.contains('hidden')) this._showing = false;
      }
      return orig(p);
    };
    wrapped._fx25Wrapped = true;
    U10.pushEvent = wrapped;
    return true;
  },

  /* =========================================================
     四、掩盖词表接豁免
     ========================================================= */
  patchMask(){
    const F = this.F();
    const U21 = (typeof UI21 !== 'undefined' && UI21) ? UI21 : null;
    if (!F || !U21 || typeof U21.maskNames !== 'function' || U21.maskNames._fx25Wrapped) return false;
    const orig = U21.maskNames.bind(U21);
    const wrapped = function(s, names){
      let list = names;
      if (!Array.isArray(list)){
        try {
          const f = this.F ? this.F() : null;
          list = (f && typeof f.lockedEggNames === 'function') ? (f.lockedEggNames() || []) : [];
        } catch(e){ list = []; }
      }
      list = F.filterNames(list);
      const out = String(s == null ? '' : s);
      if (!list.length) return out;
      return orig(out, list);
    };
    wrapped._fx25Wrapped = true;
    U21.maskNames = wrapped;
    return true;
  },

  /* =========================================================
     五、农庄·林子页补一张找人卡
     ---------------------------------------------------------
     玩家口中的「林场」是 grange 的 forestry 子页（UI5.hsub），
     而原 NPC 卡只挂在 forest 场景（苔原林场，要 Lv.3）。
     新档 Lv.1 两个林场都见不到枫哥 —— 这里补上。
     不写任何「怎么让他出现」的字：没登场过就整卡不渲染。
     ========================================================= */
  forestCardHTML(){
    const F = this.F();
    if (!F || !F.cfg('forestCard', true)) return '';
    if (!F.isUnlocked('fengge')) return '';
    const pt = this.portrait('fengge', 'md');
    return '<div class="card fx25-forest-card" data-extra="fx25-forest">' +
      '<div class="card-t">' + this.esc(this.txt('forestTitle', '🍁 林子里有人')) + '</div>' +
      '<div class="fx25-forest-row">' +
        '<div class="fx25-forest-pt">' + pt + '</div>' +
        '<div class="fx25-forest-m"><b>枫哥</b>' +
          '<span>' + this.esc(this.txt('forestLine', '他把册子合上，往你这边点了点头。')) + '</span></div>' +
        /* 故意不带 data-id：ui17.applyPlacement 会按在场与否藏掉带 data-id 的行 */
        '<button class="btn-s gold" data-act="fx25Fengge">' +
          this.esc(this.txt('forestBtn', '聊两句')) + '</button>' +
      '</div></div>';
  },
  injectForestCard(){
    const F = this.F();
    if (!F || !F.cfg('forestCard', true) || typeof document === 'undefined') return false;
    let w = null;
    try { w = (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return false; }
    if (!w || String(w.scene || '') !== 'grange') return false;
    let hsub = '';
    try { hsub = (typeof UI5 !== 'undefined' && UI5) ? String(UI5.hsub || '') : ''; } catch(e){}
    if (hsub !== 'forestry') return false;
    const body = document.getElementById('sceneBody');
    if (!body || body.querySelector('.fx25-forest-card')) return false;
    const html = this.forestCardHTML();
    if (!html) return false;
    body.insertAdjacentHTML('beforeend', html);
    return true;
  },
  openFengge(){
    try {
      if (typeof UI10 !== 'undefined' && UI10 && typeof UI10.openNpc === 'function') UI10.openNpc('fengge');
    } catch(e){}
  },

  /* =========================================================
     六、每帧巡检：待打招呼的登场，谁都关不掉
     ========================================================= */
  afterRender(){
    const F = this.F();
    if (!F || typeof document === 'undefined') return;
    try { this.injectForestCard(); } catch(e){}
    const picker = document.getElementById('picker');
    const pickerOpen = !!(picker && !picker.classList.contains('hidden'));
    /* 老队列的 _showing 若已经指向一个关掉的弹层，就地复位 */
    const U10 = (typeof UI10 !== 'undefined' && UI10) ? UI10 : null;
    if (U10 && U10._showing && !pickerOpen) U10._showing = false;
    const key = F.nextPending();
    if (!key) return;
    if (this.overlayEl()) return;
    if (pickerOpen) return;                       /* 别的剧情正在播，等它 */
    if (U10 && (U10._showing || (Array.isArray(U10._queue) && U10._queue.length))) return;
    this.show(key);
  },

  /* ---------------- 初始化 ---------------- */
  init(){
    this.patchQueue();
    this.patchMask();
    const U = this.U();
    if (U){
      if (!U.actions || typeof U.actions !== 'object') U.actions = {};
      U.actions.fx25Greet      = (id) => this.greet(id);
      U.actions.fx25Defer      = (id) => this.defer(id);
      U.actions.fx25IntroNext  = () => this.closeIntro();
      U.actions.fx25Fengge     = () => this.openFengge();
      U.actions.fx25Replay     = (id) => { const F = this.F(); if (F) F.replay(id); };
      if (Array.isArray(U.afterRender))
        U.afterRender.push(() => { try { this.afterRender(); } catch(e){} });
    }
    const self = this;
    try { Hooks.on('fx25Arrival', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 40)); } catch(e){}
    try { Hooks.on('fx25Intro', (p) => { try { self.openIntro(p); } catch(e){} }); } catch(e){}
    try { Hooks.on('loaded', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 260)); } catch(e){}
    try { Hooks.on('render', () => { try { self.afterRender(); } catch(e){} }); } catch(e){}
  }
};

UI25.init();
