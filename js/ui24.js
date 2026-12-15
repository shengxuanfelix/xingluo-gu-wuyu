/* =========================================================
   ui24.js —— FX2.7「回响」· 界面层
   ---------------------------------------------------------
   加载位置：js/ui23.js 之后、js/boot.js 之前。
   只拼 HTML 与注册动作，规则全部问 world24.js（FX28）。

   三块内容，都用场景内联卡片，不新开弹层：
     1) 「今日」卡：一段村里碎语 + 一件路过的小事，
        各自能展开、能接一句 / 动一下手，回应原地出现。
     2) 家园「还记得的事」：只列已经发生过的事，可以翻开细看。
     3) 包装 UI.openNpcTalk：聊天面板里补一段「记得你」，
        把上次那句原话回指出来。

   卡全部挂 #sceneBody，不挂 .sheet，不抢剧情 picker / 上门浮层。
   样式见 style28.css（纯静态，零动画）。
   ========================================================= */
'use strict';

const UI28 = {
  _busy: false,

  F(){ return (typeof FX28 !== 'undefined' && FX28) ? FX28 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  T(k, dft){ const F = this.F(); return F ? F.text(k, dft) : (dft || ''); },
  refresh(){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} }
  },
  body(){ return (typeof document !== 'undefined') ? document.getElementById('sceneBody') : null; },

  /* ---------------- 一、碎语 ---------------- */
  murmurHTML(m){
    if (!m || !m.entry) return '';
    const e = m.entry;
    const who = Array.isArray(e.who) ? e.who : [];
    let h = '<div class="fx28-sec" data-fx28-kind="murmur">' +
      '<div class="fx28-sec-h"><span>🫖</span><b>' + this.esc(this.T('murmurCard', '🫖 听见两句')) +
        '</b><i>' + this.esc(this.T('murmurHint', '边上有人正聊着')) + '</i></div>' +
      '<p class="fx28-lead">' + this.esc(e.lead || '') + '</p>';
    if (!m.opened){
      h += '<div class="fx28-acts"><button class="btn-s gold" data-act="fx28MurmurOpen" data-id="' +
        this.esc(m.id) + '">' + this.esc(this.T('murmurListen', '听一耳朵')) + '</button></div>';
    } else {
      h += '<div class="fx28-lines">';
      (Array.isArray(e.lines) ? e.lines : []).forEach((s, i) => {
        h += '<div class="fx28-line"><b>' + this.esc(who[i % (who.length || 1)] || '') +
          '</b><span>' + this.esc(s) + '</span></div>';
      });
      h += '</div>';
      if (m.picked < 0){
        h += '<div class="fx28-acts">';
        (Array.isArray(e.opts) ? e.opts : []).forEach((o, i) => {
          h += '<button class="btn-s" data-act="fx28MurmurPick" data-id="' + this.esc(m.id) +
            '" data-id2="' + i + '">' + this.esc(o.label || '') + '</button>';
        });
        h += '</div><div class="fx28-hint">' +
          this.esc(this.T('murmurReplyHint', '想接一句就接，不接也没人怪你。')) + '</div>';
      } else {
        h += '<div class="fx28-answer"><span>↳</span>' + this.esc(m.answer || '') + '</div>' +
          '<div class="fx28-acts"><button class="btn-s quiet" data-act="fx28MurmurClose" data-id="' +
          this.esc(m.id) + '">' + this.esc(this.T('echoClose', '收起来')) + '</button></div>';
      }
    }
    return h + '</div>';
  },

  /* ---------------- 二、小事 ---------------- */
  smallHTML(s){
    if (!s || !s.entry) return '';
    const e = s.entry;
    let h = '<div class="fx28-sec" data-fx28-kind="small">' +
      '<div class="fx28-sec-h"><span>' + this.esc(e.em || '🍃') + '</span><b>' +
        this.esc(e.title || this.T('smallCard', '🍃 路过的小事')) +
        '</b></div>' +
      '<p class="fx28-lead">' + this.esc((Array.isArray(e.lines) ? e.lines[0] : '') || '') + '</p>';
    if (!s.opened){
      h += '<div class="fx28-acts"><button class="btn-s" data-act="fx28SmallOpen" data-id="' +
        this.esc(s.id) + '">' + this.esc(this.T('smallOpen', '看看')) + '</button></div>';
    } else {
      h += '<div class="fx28-lines">';
      (Array.isArray(e.lines) ? e.lines : []).slice(1).forEach(t => {
        h += '<p class="fx28-lead sub">' + this.esc(t) + '</p>';
      });
      h += '</div>';
      if (s.picked < 0){
        h += '<div class="fx28-acts">';
        (Array.isArray(e.opts) ? e.opts : []).forEach((o, i) => {
          h += '<button class="btn-s gold" data-act="fx28SmallPick" data-id="' + this.esc(s.id) +
            '" data-id2="' + i + '">' + this.esc(o.label || '') + '</button>';
        });
        h += '</div>';
      } else {
        h += '<div class="fx28-answer"><span>↳</span>' + this.esc(s.answer || '') + '</div>' +
          '<div class="fx28-acts"><button class="btn-s quiet" data-act="fx28SmallClose" data-id="' +
          this.esc(s.id) + '">' + this.esc(this.T('echoClose', '收起来')) + '</button></div>';
      }
    }
    return h + '</div>';
  },

  dayCardHTML(){
    const F = this.F();
    if (!F || !F.cfg('enabled', true)) return '';
    const sc = F.scene();
    /* 谷底是卡牌回合，别在中途插闲话 */
    if (sc === 'abyss') return '';
    const m = F.entryFor('murmur', sc);
    const s = F.entryFor('small', sc);
    if (!m && !s) return '';
    return '<div class="card fx28-day-card" data-fx28-scene="' + this.esc(sc) + '">' +
      this.murmurHTML(m) + this.smallHTML(s) + '</div>';
  },

  /* ---------------- 三、家园回顾 ---------------- */
  echoCardHTML(){
    const F = this.F();
    if (!F || F.scene() !== F.cfg('echoScene', 'homestead')) return '';
    const list = F.log();
    let h = '<div class="card fx28-echo-card">' +
      '<div class="fx28-sec-h"><span>📻</span><b>' + this.esc(this.T('echoTitle', '📻 还记得的事')) +
        '</b></div>' +
      '<p class="fx28-lead">' + this.esc(this.T('echoCard', '有人把说过的话留着呢。')) + '</p>';
    if (!list.length){
      h += '<div class="fx28-empty">' + this.esc(this.T('echoEmpty', '这阵子还安静，慢慢来。')) + '</div>';
    } else {
      h += '<div class="fx28-echo-list">';
      list.slice(0, F.cfg('logShow', 3)).forEach(r => {
        h += '<div class="fx28-echo-row"><i>第 ' + this.esc(r.day) + ' 天</i><span>' +
          this.esc(String(r.title || '').slice(0, 22)) + ' · ' +
          this.esc(String(r.label || '').slice(0, 18)) + '</span></div>';
      });
      h += '</div>';
    }
    h += '<div class="fx28-acts"><button class="btn-s" data-act="fx28Echo">' +
      this.esc(this.T('echoOpen', '翻一翻')) + '</button></div></div>';
    return h;
  },
  openEcho(){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return false;
    const list = F.log();
    let h = '<div class="fx28-book"><p class="fx28-book-intro">' +
      this.esc(this.T('echoHint', '只记已经发生过的事。')) + '</p>';
    if (!list.length){
      h += '<div class="fx28-empty">' + this.esc(this.T('echoEmpty', '这阵子还安静，慢慢来。')) + '</div>';
    } else {
      list.forEach(r => {
        h += '<div class="fx28-book-row"><div class="fx28-book-t"><i>第 ' + this.esc(r.day) +
          ' 天</i><b>' + this.esc(r.title || '') + '</b></div>' +
          '<div class="fx28-book-do">你' + this.esc(r.label || '') + '</div>' +
          '<div class="fx28-book-ans">' + this.esc(r.answer || '') + '</div></div>';
      });
    }
    h += '</div>';
    U.openPicker(this.T('echoTitle', '📻 还记得的事'), h);
    const b = document.getElementById('pickerBody');
    if (b && typeof FX !== 'undefined' && FX && typeof FX.typeInto === 'function'){
      try { FX.typeInto(b); } catch(e){}
    }
    return true;
  },

  /* ---------------- 四、注入 / 每帧巡检 ----------------
     坑：core.js 的 setHTML 带 _lastHTML 缓存，场景 html 没变时不会重建
     sceneBody。若只在「卡不存在」时插入，玩家点了「听一耳朵」后状态
     改了、卡片却还是旧的那一份，看起来就像按钮失灵。
     所以这里按生成串比对，内容变了就整块换掉；节点上记一份签名，
     不依赖浏览器对 outerHTML 的规范化结果。 */
  syncCard(sel, html){
    const body = this.body();
    if (!body) return false;
    const old = body.querySelector(sel);
    if (!html){
      if (old && old.parentNode){ old.parentNode.removeChild(old); return true; }
      return false;
    }
    if (old && old._fx28HTML === html) return false;
    if (old) old.outerHTML = html;
    else body.insertAdjacentHTML('beforeend', html);
    const fresh = body.querySelector(sel);
    if (fresh) fresh._fx28HTML = html;
    return true;
  },
  injectCards(){
    if (!this.body()) return false;
    const a = this.syncCard('.fx28-day-card', this.dayCardHTML());
    const b = this.syncCard('.fx28-echo-card', this.echoCardHTML());
    return a || b;
  },
  refreshCards(){
    const body = this.body();
    if (!body) return;
    ['.fx28-day-card', '.fx28-echo-card'].forEach(sel => {
      const el = body.querySelector(sel);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    this.injectCards();
  },
  afterRender(){
    if (this._busy || typeof document === 'undefined') return false;
    this._busy = true;
    try { this.injectCards(); return true; }
    finally { this._busy = false; }
  },

  /* ---------------- 五、聊天面板里的「记得你」 ---------------- */
  patchNpcTalk(){
    const U = this.U(), F = this.F();
    if (!U || !F || typeof U.openNpcTalk !== 'function' || U.openNpcTalk._fx28Wrapped) return false;
    const self = this;
    const orig = U.openNpcTalk.bind(U);
    const wrapped = function(id){
      const r = orig(id);
      try {
        const rec = F.recallFor(String(id));
        if (!rec || !rec.line) return r;
        const body = document.getElementById('pickerBody');
        if (body && !body.querySelector('.fx28-recall')){
          body.insertAdjacentHTML('beforeend',
            '<div class="fx28-recall"><div class="fx28-recall-t">📻 ' +
              self.esc(self.T('recallTitle', '记得你')) + '</div>' +
            '<div class="fx28-recall-line">' + self.esc(rec.line) + '</div>' +
            '<div class="fx28-recall-sub">' + self.esc(self.T('recallHint', '上次那句话，他也没忘。')) +
              '</div></div>');
        }
      } catch(e){}
      return r;
    };
    wrapped._fx28Wrapped = true;
    U.openNpcTalk = wrapped;
    return true;
  },

  /* ---------------- 六、动作 ---------------- */
  registerActions(){
    const U = this.U();
    if (!U) return;
    if (!U.actions || typeof U.actions !== 'object') U.actions = {};
    const A = U.actions;
    A.fx28MurmurOpen  = () => { const F = this.F(); if (F) F.open('murmur', F.scene()); this.refresh(); };
    A.fx28MurmurClose = () => { const F = this.F(); if (F) F.close('murmur', F.scene()); this.refresh(); };
    A.fx28MurmurPick  = (id, idx) => {
      const F = this.F();
      if (F){ F.open('murmur', F.scene()); F.choose('murmur', id, idx); }
      this.refresh();
    };
    A.fx28SmallOpen   = () => { const F = this.F(); if (F) F.open('small', F.scene()); this.refresh(); };
    A.fx28SmallClose  = () => { const F = this.F(); if (F) F.close('small', F.scene()); this.refresh(); };
    A.fx28SmallPick   = (id, idx) => {
      const F = this.F();
      if (F){ F.open('small', F.scene()); F.choose('small', id, idx); }
      this.refresh();
    };
    A.fx28Echo = () => this.openEcho();
  },

  init(){
    try { this.registerActions(); } catch(e){ console.error('[fx28 actions]', e); }
    try { this.patchNpcTalk(); } catch(e){ console.error('[fx28 npcTalk]', e); }
    const self = this;
    const tick = () => { try { self.afterRender(); } catch(e){} };
    try { Hooks.on('render', tick); } catch(e){}
    try { Hooks.on('loaded', () => setTimeout(tick, 320)); } catch(e){}
    try { Hooks.on('newDay', () => setTimeout(tick, 160)); } catch(e){}
    try { Hooks.on('sceneSwitch', () => setTimeout(tick, 120)); } catch(e){}
    try {
      const U = this.U();
      if (U && Array.isArray(U.afterRender)) U.afterRender.push(tick);
    } catch(e){}
  }
};

UI28.init();
