/* =========================================================
   ui22.js —— FX2.5 界面层（增量注册，不改旧文件）
   ---------------------------------------------------------
   1) 新面孔手札：家园一张卡 → 已见过的人可「重读初见」「去看看」
   2) 角色详情里补一个「再听一次初见」
   3) 自我优化：修 UI10.drain 的 _lastEvent 死代码；
      UI25.afterRender 同一调用栈只跑一次（原来 render 钩子 +
      afterRender 双注册，一帧跑两遍）
   加载：world22.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI26 = {
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  F(){ return (typeof FX26 !== 'undefined' && FX26) ? FX26 : null; },
  F25(){ return (typeof FX25 !== 'undefined' && FX25) ? FX25 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, d){ const F = this.F(); return F ? F.text(k, d) : d; },
  portrait(id){
    try {
      if (typeof Portrait15 !== 'undefined' && Portrait15 && typeof Portrait15.frame === 'function'){
        const r = Portrait15.frame(id, { label:false, size:'sm' });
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
     一、手札卡（家园）
     ========================================================= */
  bookCardHTML(){
    const F = this.F();
    if (!F) return '';
    const t = this.txt('cardTitle', '📖 新面孔手札');
    const line = this.txt('cardLine', '见过谁、第一次说了什么，都收在这儿。');
    return '<div class="card fx26-book-card" data-extra="fx26-book">' +
      '<div class="card-t">' + this.esc(t) + '</div>' +
      '<div class="card-d">' + this.esc(line) + '</div>' +
      '<div class="fx26-book-acts">' +
        '<button class="btn-s gold" data-act="fx26Book">' + this.esc(this.txt('open', '翻开')) + '</button>' +
      '</div></div>';
  },
  injectBookCard(){
    const F = this.F();
    if (!F || typeof document === 'undefined') return false;
    let w = null;
    try { w = (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return false; }
    if (!w || String(w.scene || '') !== String(F.cfg('bookScene', 'homestead'))) return false;
    const body = document.getElementById('sceneBody');
    if (!body || body.querySelector('.fx26-book-card')) return false;
    const html = this.bookCardHTML();
    if (!html) return false;
    body.insertAdjacentHTML('beforeend', html);
    return true;
  },

  /* =========================================================
     二、翻开手札
     ========================================================= */
  bookHTML(){
    const F = this.F();
    if (!F) return '';
    const A = F.album();
    let h = '<div class="fx26-book"><div class="card-d fx26-book-intro">' +
      this.esc(A.intro || '') + '</div>';
    const list = F.entries();
    if (!list.length){
      h += '<div class="fx26-book-empty">' + this.esc(A.empty || '还没有记下谁。') + '</div>';
    } else {
      list.forEach(e => {
        const pt = this.portrait((e.ids || [])[0] || '');
        h += '<div class="fx26-entry" data-fx26-key="' + this.esc(e.key) + '">' +
          '<div class="fx26-entry-pt">' + pt + '</div>' +
          '<div class="fx26-entry-m">' +
            '<b>' + this.esc(e.name) + '</b>' +
            '<span>' + this.esc(this.txt('place', '常去')) + ' · ' + this.esc(e.place) + '</span>' +
            '<div class="fx26-entry-btns">' +
              '<button class="btn-s" data-act="fx26Replay" data-id="' + this.esc(e.key) + '">' +
                this.esc(this.txt('replay', '重读初见')) + '</button>' +
              (e.go || []).map(g =>
                '<button class="btn-s gold" data-act="fx26Go" data-id="' + this.esc(e.key) +
                '" data-id2="' + this.esc(g.scene) + '">' +
                this.esc(this.txt('goPrefix', '去') + g.label) + '</button>').join('') +
            '</div>' +
          '</div></div>';
      });
    }
    h += '</div>';
    return h;
  },
  openBook(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return false;
    F.opened();
    U.openPicker(F.album().title || this.txt('cardTitle', '📖 新面孔手札'), this.bookHTML());
    const b = document.getElementById('pickerBody');
    if (b && typeof FX !== 'undefined' && FX && typeof FX.typeInto === 'function'){
      try { FX.typeInto(b); } catch(e){}
    }
    return true;
  },
  replay(key){
    key = String(key || '');
    const F = this.F(), F25 = this.F25();
    if (!F || !F25 || !key) return false;
    if (!F25.ensure().greeted[key]) return false;
    F.notedReplay();
    return !!F25.replay(key);
  },
  go(key, scene){
    const F = this.F();
    if (!F) return false;
    return !!F.jumpTo(key, scene).ok;
  },

  /* =========================================================
     三、角色详情里补「再听一次初见」
     ========================================================= */
  patchNpcDetail(){
    const U10 = (typeof UI10 !== 'undefined' && UI10) ? UI10 : null;
    const F = this.F(), F25 = this.F25();
    if (!U10 || !F || !F25 || typeof U10.openNpc !== 'function' ||
        U10.openNpc._fx26Wrapped) return false;
    const self = this;
    const orig = U10.openNpc.bind(U10);
    const wrapped = function(id){
      const r = orig(id);
      try {
        const key = F.keyForId(id);
        if (!key || !F25.ensure().greeted[key]) return r;
        const body = document.getElementById('pickerBody');
        if (body && !body.querySelector('[data-act="fx26Replay"]')){
          body.insertAdjacentHTML('beforeend',
            '<div class="fxd-btns fx26-npc-replay">' +
            '<button class="btn-s" data-act="fx26Replay" data-id="' + self.esc(key) + '">' +
            self.esc(self.txt('npcReplay', '📖 再听一次初见')) + '</button></div>');
        }
      } catch(e){}
      return r;
    };
    wrapped._fx26Wrapped = true;
    U10.openNpc = wrapped;
    return true;
  },

  /* =========================================================
     四、自我优化
     ========================================================= */
  patchDrain(){
    const U10 = (typeof UI10 !== 'undefined' && UI10) ? UI10 : null;
    if (!U10 || typeof U10.drain !== 'function' || U10.drain._fx26Wrapped) return false;
    const orig = U10.drain.bind(U10);
    const wrapped = function(){
      /* 原来 nextEvent() 读的 _lastEvent 从来没人赋值，是段死代码 */
      if (!this._showing && Array.isArray(this._queue) && this._queue.length)
        this._lastEvent = this._queue[0];
      return orig();
    };
    wrapped._fx26Wrapped = true;
    U10.drain = wrapped;
    return true;
  },
  patchAfterRender(){
    const U25 = (typeof UI25 !== 'undefined' && UI25) ? UI25 : null;
    const F = this.F();
    if (!U25 || !F || !F.cfg('throttle', true) || typeof U25.afterRender !== 'function' ||
        U25.afterRender._fx26Wrapped) return false;
    const orig = U25.afterRender.bind(U25);
    const wrapped = function(){
      /* render 钩子 + UI.afterRender 双注册，同一调用栈会连跑两遍 */
      if (this._fx26Busy) return false;
      this._fx26Busy = true;
      try { return orig(); } finally { this._fx26Busy = false; }
    };
    wrapped._fx26Wrapped = true;
    U25.afterRender = wrapped;
    return true;
  },

  afterRender(){
    try { this.injectBookCard(); } catch(e){}
  },

  /* ---------------- 初始化 ---------------- */
  init(){
    this.patchNpcDetail();
    this.patchDrain();
    this.patchAfterRender();
    const U = this.U();
    if (U){
      if (!U.actions || typeof U.actions !== 'object') U.actions = {};
      U.actions.fx26Book   = () => this.openBook();
      U.actions.fx26Replay = (id) => this.replay(id);
      U.actions.fx26Go     = (id, scene) => this.go(id, scene);
      if (Array.isArray(U.afterRender))
        U.afterRender.push(() => { try { this.afterRender(); } catch(e){} });
    }
    const self = this;
    try { Hooks.on('render', () => { try { self.afterRender(); } catch(e){} }); } catch(e){}
    try { Hooks.on('loaded', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 260)); } catch(e){}
  }
};

UI26.init();
