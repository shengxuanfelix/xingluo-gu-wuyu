/* =========================================================
   ui73.js —— FX7.3 番茄钟伴侣模式（看板娘舞台）
   舞台挂在 #page-focus 内：tab 切换随页面 hidden 自动显隐，全屏靠 #app 父容器。
   签名比对避免每 250ms 的 renderTimer 重复写 DOM；气泡每秒 tick 刷新。
   交互走 UI.actions 委托，不改 core 计时逻辑。
   ========================================================= */
'use strict';

const UI73 = {
  diag: { renders:0, talks:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  esc(s){
    try { if (typeof UI !== 'undefined' && typeof UI.esc === 'function') return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  },

  text(k){
    const T = (typeof DATA !== 'undefined' && DATA.FX73_TEXT) || {};
    return T[k] || '';
  },

  page(){
    return (typeof document !== 'undefined') ? document.getElementById('page-focus') : null;
  },

  /* 开关条：控制按钮下方插一次（避开顶部 segmented 与心情签） */
  ensureSwitch(){
    const page = this.page(); if (!page) return null;
    let bar = page.querySelector('[data-extra="fx73-switch"]');
    if (!bar){
      bar = document.createElement('div');
      bar.setAttribute('data-extra', 'fx73-switch');
      bar.className = 'fx73-switch';
      const ctrl = page.querySelector('.focus-ctrl');
      if (ctrl && ctrl.parentNode) ctrl.parentNode.insertBefore(bar, ctrl.nextSibling);
      else page.insertBefore(bar, page.firstChild);
    }
    return bar;
  },

  /* 舞台：开关条之后插一次（顺序 ring→ctrl→switch→stage→preset） */
  ensureStage(){
    const page = this.page(); if (!page) return null;
    let stage = page.querySelector('[data-extra="fx73-stage"]');
    if (!stage){
      stage = document.createElement('div');
      stage.setAttribute('data-extra', 'fx73-stage');
      stage.className = 'fx73-stage hidden';
      const sw = this.ensureSwitch();
      if (sw && sw.parentNode) sw.parentNode.insertBefore(stage, sw.nextSibling);
      else page.appendChild(stage);
    }
    return stage;
  },

  /* 恋人形象：歌姬用 SVG 头像放大，NPC 用大号 emoji + 主题色 */
  avatarHTML(p){
    if (!p) return '';
    try {
      if (p.kind === 'diva' && typeof UI6 !== 'undefined' && typeof UI6.avatar === 'function'){
        return UI6.avatar(p.id, 96);
      }
    } catch(e){ this.diag.errors++; }
    return '<span class="fx73-emoji" style="--c:' + this.esc(p.color || '#e8a13a') + '">' + this.esc(p.emoji || '💞') + '</span>';
  },

  bubble(){
    try {
      if (typeof PartnerPresence !== 'undefined' && PartnerPresence.bubble) return PartnerPresence.bubble();
    } catch(e){}
    return '';
  },

  render(){
    try {
      const on = (typeof FX73 !== 'undefined' && FX73.isOn && FX73.isOn());
      const bar = this.ensureSwitch(), stage = this.ensureStage();
      if (!bar || !stage) return;

      /* 开关条（签名比对） */
      const swSig = on ? 'on' : 'off';
      if (bar.getAttribute('data-sig') !== swSig){
        bar.setAttribute('data-sig', swSig);
        bar.innerHTML = '<span class="fx73-slabel">' + this.esc(this.text('switchOn')) +
          '</span><button class="fx73-toggle' + (on ? ' on' : '') + '" data-act="fx73Toggle">' +
          this.esc(on ? this.text('on') : this.text('off')) + '</button>' +
          '<span class="fx73-shint">' + this.esc(this.text('switchHint')) + '</span>';
      }

      // 仅专注页 + 伴侣模式开时隐藏旧挂件，避免与看板娘重复
      try {
        const app = document.getElementById('app');
        const focusPage = this.page();
        const inFocus = !!(focusPage && !focusPage.classList.contains('hidden'));
        if (app) app.classList.toggle('fx73-mate-on', !!(on && inFocus));
      } catch(e){}
      if (!on){
        stage.classList.add('hidden');
        stage.innerHTML = '';
        stage.setAttribute('data-sig', '');
        return;
      }
      stage.classList.remove('hidden');
      const who = (typeof FX73 !== 'undefined' && FX73.who) ? FX73.who() : null;
      if (!who){
        const noSig = 'nomate';
        if (stage.getAttribute('data-sig') !== noSig){
          stage.setAttribute('data-sig', noSig);
          stage.innerHTML = '<div class="fx73-nomate">' + this.esc(this.text('noMate')) + '</div>';
        }
        return;
      }
      const bubble = this.bubble();
      const sig = [who.id, who.hearts, who.max, who.kind, bubble].join('|');
      if (stage.getAttribute('data-sig') === sig) return;
      stage.setAttribute('data-sig', sig);
      const canSwitch = (typeof FX73 !== 'undefined' && FX73.canSwitch && FX73.canSwitch());
      stage.innerHTML =
        '<div class="fx73-mate" data-act="fx73Talk" style="--c:' + this.esc(who.color || '#e8a13a') + '" title="' + this.esc(this.text('talkTip')) + '">' +
          this.avatarHTML(who) +
          '<div class="fx73-meta"><b>' + this.esc(who.name) + '</b><span class="fx73-heart">' +
            this.esc('♥ ' + who.hearts + '/' + who.max) + '</span><span class="fx73-status">' + this.esc(who.status || '') + '</span></div>' +
        '</div>' +
        (bubble ? '<div class="fx73-bubble">' + this.esc(bubble) + '</div>' : '<div class="fx73-bubble quiet">' + this.esc(this.text('footer')) + '</div>') +
        '<div class="fx73-acts">' +
          (canSwitch ? '<button data-act="fx73Switch" title="' + this.esc(this.text('switchTip')) + '">🔄 换一位</button>' : '') +
          '<button data-act="fx73Close" title="' + this.esc(this.text('closeTip')) + '">收起</button>' +
        '</div>';
      this.diag.renders++;
    } catch(e){ this.diag.errors++; }
  },

  toggle(){
    if (typeof FX73 === 'undefined') return;
    const turningOn = !FX73.isOn();
    FX73.setOn(turningOn);
    if (turningOn && FX73.hasMate()) FX73.speak('pomodoro');
    this.render();
  },

  talk(){
    if (typeof FX73 === 'undefined') return;
    FX73.speak('pomodoro');
    this.diag.talks++;
    this.render();
  },

  switchMate(){
    if (typeof FX73 === 'undefined') return;
    FX73.switchMate();
    FX73.speak('pomodoro');
    this.render();
  },

  close(){
    if (typeof FX73 === 'undefined') return;
    FX73.setOn(false);
    this.render();
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    if (typeof UI === 'undefined' || !UI.actions) return this._init;
    const self = this;
    const acts = {
      fx73Toggle:  () => self.toggle(),
      fx73Talk:    () => self.talk(),
      fx73Switch:  () => self.switchMate(),
      fx73Close:   () => self.close()
    };
    Object.keys(acts).forEach(k => {
      if (!UI.actions[k]){ UI.actions[k] = acts[k]; UI.actions[k]._fx73Wrapped = true; }
    });
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('tab', () => self.render());
      Hooks.on('tick', () => self.render());
      Hooks.on('loaded', () => setTimeout(() => { try { self.render(); } catch(e){} }, 120));
    }
    if (typeof UI.afterRender !== 'undefined') UI.afterRender.push(() => self.render());
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI73 = UI73;
try { UI73.init(); } catch(e){}
