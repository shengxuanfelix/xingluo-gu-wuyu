/* =========================================================
   ui23.js —— FX2.6「第二天，人来敲门」· 界面层
   ---------------------------------------------------------
   加载位置：js/ui22.js 之后、js/boot.js 之前。
   只拼 HTML 与注册动作，规则全部问 world23.js（FX27）。

   做三件事（全部用包装，不改任何旧文件）：
     1) 有人上门时，主动弹一层「赴约」浮层，直接挂 #app 不挂 .sheet，
        玩家必须选：一起出门 / 待会儿 / 今天不去了。
     2) 顶部常驻一条「🚪 XX 来找你了」，任何场景都点得到，
        彻底解决「第二天找不到触发剧情的地方」。
     3) 「待会儿」只收起浮层；只有「今天不去了」才走 UI23.doSkip()
        → FX23.decline()，这是唯一记爽约的路径。

   样式见 style27.css（纯静态排版，零动画）。
   ========================================================= */
'use strict';

const UI27 = {
  _busy: false,

  F(){ return (typeof FX27 !== 'undefined' && FX27) ? FX27 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  U23(){ return (typeof UI23 !== 'undefined' && UI23) ? UI23 : null; },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  T(k, dft){ const F = this.F(); return F ? F.text(k, dft) : (dft || ''); },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },
  refresh(){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} }
  },
  layerEl(){ return document.getElementById('fx27VisitLayer'); },
  barEl(){ return document.getElementById('fx27VisitBar'); },
  appEl(){ return document.getElementById('app'); },

  /* ---------------- 一、常驻条 ---------------- */
  barHTML(v){
    const F = this.F();
    const label = F ? F.fmt('bar', { name:v.name }, '🚪 ' + v.name + ' 来找你了') : ('🚪 ' + v.name);
    return '<div class="fx27-visit-bar" id="fx27VisitBar" data-act="fx27Open" data-id="' +
      this.esc(v.id) + '">' +
      '<span class="fx27-bar-em">' + this.esc(v.em) + '</span>' +
      '<span class="fx27-bar-txt"><b>' + this.esc(label) + '</b>' +
        '<i>' + this.esc(this.T('bar_sub', '还在门口等着')) + '</i></span>' +
      '<span class="fx27-bar-arrow">›</span>' +
    '</div>';
  },
  syncBar(){
    if (typeof document === 'undefined') return;
    const F = this.F();
    const v = F ? F.nextVisit() : null;
    const old = this.barEl();
    const app = this.appEl();
    if (!v || !v.bar){
      if (old && old.parentNode) old.parentNode.removeChild(old);
      return;
    }
    if (!app) return;
    if (old && String(old.dataset.id || '') === String(v.id)) return;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    app.insertAdjacentHTML('afterbegin', this.barHTML(v));
  },

  /* ---------------- 二、上门浮层 ---------------- */
  layerHTML(v){
    const lines = Array.isArray(v.lines) ? v.lines : [String(v.lines || '')];
    let h = '<div class="fx27-visit-layer" id="fx27VisitLayer" data-id="' + this.esc(v.id) + '">' +
      '<div class="fx27-visit-in">' +
        '<div class="fx27-visit-head">' +
          '<span class="fx27-badge">' + this.esc(this.T('badge', '赴约')) + '</span>' +
          '<span class="fx27-day">第 ' + this.esc(v.day) + ' 天</span>' +
        '</div>' +
        '<div class="fx27-visit-who">' +
          '<span class="fx27-em">' + this.esc(v.em) + '</span>' +
          '<span class="fx27-who-txt"><b>' + this.esc(v.name) + '</b>' +
            '<i>' + this.esc(this.T('who_sub', '昨天那张纸条，他记着呢')) + '</i></span>' +
        '</div>' +
        '<div class="fx27-visit-lines">';
    lines.forEach(s => { h += '<p>' + this.esc(s) + '</p>'; });
    h += '</div>' +
      '<div class="fx27-visit-acts">' +
        '<button class="fx27-go" data-act="fx27Meet">' + this.esc(this.T('meet_btn', '一起出门')) + '</button>' +
        '<button class="fx27-go ghost" data-act="fx27Later">' + this.esc(this.T('later_btn', '待会儿')) + '</button>' +
        '<button class="fx27-go quiet" data-act="fx27Decline">' + this.esc(this.T('decline_btn', '今天不去了')) + '</button>' +
      '</div>' +
      '<div class="fx27-visit-tip">' + this.esc(this.T('later_tip', '人还等在门口，想好了随时点上面的条子。')) + '</div>' +
      '</div></div>';
    return h;
  },
  hideLayer(){
    const el = this.layerEl();
    if (el && el.parentNode) el.parentNode.removeChild(el);
  },
  showLayer(v, force){
    if (!v || typeof document === 'undefined') return false;
    if (this.layerEl()) return false;
    if (!force && !v.auto) return false;
    /* 剧情 picker / 登场浮层正开着时先让位，等下一帧再弹 */
    const picker = document.getElementById('picker');
    if (picker && !picker.classList.contains('hidden')) return false;
    if (document.querySelector('.fx25-arrival')) return false;
    const U10 = (typeof UI10 !== 'undefined' && UI10) ? UI10 : null;
    if (U10 && (U10._showing || (Array.isArray(U10._queue) && U10._queue.length))) return false;
    const app = this.appEl();
    if (!app) return false;
    app.insertAdjacentHTML('beforeend', this.layerHTML(v));
    return true;
  },

  /* ---------------- 三、每帧巡检 ---------------- */
  afterRender(){
    if (this._busy || typeof document === 'undefined') return false;
    this._busy = true;
    try {
      const F = this.F();
      const v = F ? F.nextVisit() : null;
      /* 人已经赴约/婉拒走了，浮层跟着收 */
      if (!v){ this.hideLayer(); this.syncBar(); return true; }
      this.syncBar();
      if (!this.layerEl()) this.showLayer(v, false);
      return true;
    } finally { this._busy = false; }
  },

  /* ---------------- 四、动作 ---------------- */
  doMeet(){
    const U23 = this.U23();
    this.hideLayer();
    if (U23 && typeof U23.doMeet === 'function') U23.doMeet();
    else { const F23 = (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; if (F23) F23.meet(); }
    this.afterRender();
  },
  doDecline(){
    const U23 = this.U23();
    this.hideLayer();
    if (U23 && typeof U23.doSkip === 'function') U23.doSkip();
    else { const F23 = (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; if (F23) F23.decline(); }
    this.afterRender();
  },
  doLater(){
    const F = this.F();
    if (F) F.defer();
    this.hideLayer();
    this.toast(this.T('later_toast', '🚪 先忙，人还等在门口。'));
    this.afterRender();
  },
  doOpen(){
    const F = this.F();
    if (!F) return;
    const v = F.reopen();
    if (!this.layerEl()) this.showLayer(v, true);
  },

  registerActions(){
    const U = this.U();
    if (!U || !U.actions) return;
    U.actions.fx27Meet = function(){ UI27.doMeet(); };
    U.actions.fx27Decline = function(){ UI27.doDecline(); };
    U.actions.fx27Later = function(){ UI27.doLater(); };
    U.actions.fx27Open = function(){ UI27.doOpen(); };
  },

  init(){
    try { this.registerActions(); } catch(e){ console.error('[fx27 actions]', e); }
    const self = this;
    const tick = () => { try { self.afterRender(); } catch(e){} };
    try { Hooks.on('render', tick); } catch(e){}
    try { Hooks.on('loaded', () => setTimeout(tick, 300)); } catch(e){}
    try { Hooks.on('newDay', () => setTimeout(tick, 120)); } catch(e){}
    try {
      const U = this.U();
      if (U && Array.isArray(U.afterRender)) U.afterRender.push(tick);
    } catch(e){}
  }
};

UI27.init();
