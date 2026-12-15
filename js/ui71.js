/* =========================================================
   ui71.js —— FX7.1 交互层：玩家牵引系统注入
   四条注入全部走 UI.afterRender（每次 renderWorld 后幂等刷新）：
     T1 新手四步引导条（page-farm orderbar 下）
     T2 成就「差一点」三行（社交页成就卡后）
     T3 连续回谷 + 今日心情签（noticeBar 下兄弟节点）
     T4 天气/节日氛围句（心情签内）
   全部 data-extra="fx71-*" 幂等，不改旧层，不碰硬断言与红线。
   ========================================================= */
'use strict';

const UI71 = {
  diag: { renders:0, guideShows:0, achShows:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  esc(s){
    try { if (typeof UI !== 'undefined' && typeof UI.esc === 'function') return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  },
  $(){ return (typeof document !== 'undefined') ? document : null; },

  /* ---- 时段（按小时，纯读 Date，不依赖游戏内钟） ---- */
  slot(){
    const h = new Date().getHours();
    if (h < 9) return 0;
    if (h < 15) return 1;
    if (h < 19) return 2;
    return 3;
  },

  /* ---- T1 新手引导条 ---- */
  renderGuide(){
    const doc = this.$(); if (!doc) return;
    const page = doc.getElementById('page-farm');
    if (!page) return;
    let bar = page.querySelector('[data-extra="fx71-guide"]');
    const active = (typeof FX71 !== 'undefined' && FX71.guideActive && FX71.guideActive());
    if (!active){
      if (bar) bar.parentNode.removeChild(bar);
      return;
    }
    const D = (typeof DATA !== 'undefined' && DATA.FX71_GUIDE) || [];
    const g = (typeof FX71 !== 'undefined') ? FX71.guide() : { step:0, steps:{} };
    const step = Math.min(g.step || 0, D.length - 1);
    const cur = D[step];
    if (!cur) return;
    if (!bar){
      bar = doc.createElement('div');
      bar.setAttribute('data-extra', 'fx71-guide');
      bar.className = 'fx71-guide';
      const order = page.querySelector('.orderbar');
      if (order && order.parentNode) order.parentNode.insertBefore(bar, order.nextSibling);
      else page.insertBefore(bar, page.firstChild);
    }
    let dots = '';
    for (let i = 0; i < D.length; i++) dots += '<span class="fx71-dot' + (i < (g.step||0) ? ' done' : (i === step ? ' cur' : '')) + '"></span>';
    bar.innerHTML = '<span class="fx71-gtxt">' + this.esc(cur.text) + '</span>' +
      '<button class="fx71-gbtn" data-act="fx71Go" data-id="' + this.esc(cur.act) + '" title="' + this.esc(cur.hint) + '">带我去 →</button>' +
      '<span class="fx71-dots">' + dots + '</span>';
    this.diag.guideShows++;
  },

  /* ---- T2 成就差一点 ---- */
  renderAch(){
    const doc = this.$(); if (!doc) return;
    const body = doc.getElementById('sceneBody') || doc.getElementById('pickerBody');
    if (!body) return;
    let host = body.querySelector('[data-extra="fx71-ach"]');
    // 找到成就卡（标题含 成就），在其后插；找不到则不插
    const cards = body.querySelectorAll('.card');
    let anchor = null;
    for (let i = 0; i < cards.length; i++){
      if ((cards[i].textContent || '').indexOf('成就') >= 0 && (cards[i].textContent || '').indexOf('/') >= 0){ anchor = cards[i]; break; }
    }
    const D = (typeof DATA !== 'undefined' && DATA.ACHIEVEMENTS) || [];
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    if (!anchor){ if (host) host.parentNode.removeChild(host); return; }
    const undone = D.filter(a => !(w && w.achievements && w.achievements[a.id])).slice(0, 3);
    if (!undone.length){ if (host) host.parentNode.removeChild(host); return; }
    if (!host){
      host = doc.createElement('div');
      host.setAttribute('data-extra', 'fx71-ach');
      host.className = 'fx71-ach';
      anchor.parentNode.insertBefore(host, anchor.nextSibling);
    }
    let h = '<div class="fx71-ach-t">' + this.esc((typeof DATA !== 'undefined' && DATA.FX71_ACH_TITLE) || '🏅 再差一点') + '</div>';
    undone.forEach(a => { h += '<div class="fx71-ach-i">' + this.esc(a.emoji || '·') + ' ' + this.esc(a.name) + ' <span>' + this.esc(a.desc || '') + '</span></div>'; });
    host.innerHTML = h;
    this.diag.achShows++;
  },

  /* ---- T3+T4 连续回谷 + 心情签 + 氛围句 ---- */
  renderMood(){
    const doc = this.$(); if (!doc) return;
    const nb = doc.getElementById('noticeBar');
    if (!nb || nb.parentNode === null) return;
    let host = doc.querySelector('[data-extra="fx71-mood"]');
    if (!host){
      host = doc.createElement('div');
      host.setAttribute('data-extra', 'fx71-mood');
      host.className = 'fx71-mood';
      nb.parentNode.insertBefore(host, nb.nextSibling);
    }
    const visit = (typeof FX71 !== 'undefined' && FX71.visit) ? FX71.visit() : { streak:1, best:1 };
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    const happy = (w && typeof w.happiness === 'number') ? w.happiness : 50;
    const moodSet = (typeof DATA !== 'undefined' && DATA.FX71_MOOD) || {};
    const band = happy >= 70 ? 'high' : (happy >= 40 ? 'mid' : 'low');
    const pool = moodSet[band] || [];
    const slot = this.slot();
    const mood = pool.length ? pool[slot % pool.length] : '今天也照常过。';
    // 氛围句
    let flavor = '';
    const F = (typeof DATA !== 'undefined' && DATA.FX71_FLAVOR) || {};
    try {
      const weather = (typeof state !== 'undefined' && state.weather) ? state.weather : '';
      const wx = (F.weather || {})[weather];
      const day = (typeof state !== 'undefined') ? state.day : 1;
      const fest = (typeof DATA !== 'undefined' && typeof DATA.festival === 'function') ? DATA.festival(day) : null;
      if (fest && (F.festival || {})[fest.id]) flavor = F.festival[fest.id];
      else if (wx) flavor = wx;
      else flavor = (F.day || [])[slot] || '';
    } catch(e){}
    host.innerHTML = '<span class="fx71-streak">🏡 回谷第 ' + visit.streak + ' 天</span>' +
      '<span class="fx71-mtxt">' + this.esc(mood) + '</span>' +
      (flavor ? '<span class="fx71-flavor">' + this.esc(flavor) + '</span>' : '');
  },

  afterRender(){
    try { this.renderGuide(); } catch(e){ this.diag.errors++; }
    try { this.renderMood(); } catch(e){ this.diag.errors++; }
    try { this.renderAch(); } catch(e){ this.diag.errors++; }
    this.diag.renders++;
  },

  /* 引导条「带我去」按钮：切到对应页/场景，并推进对应步骤 */
  go(id){
    try {
      if (typeof UI === 'undefined') return;
      if (id === 'focusTown'){
        // 切到世界页的小镇
        const tab = document.querySelector('.tab[data-tab="world"]');
        if (tab) tab.click();
        setTimeout(() => {
          try {
            if (typeof World !== 'undefined' && World.visit) World.visit('town');
            if (typeof UI !== 'undefined' && typeof UI.renderWorld === 'function') UI.renderWorld(true);
          } catch(e){}
        }, 60);
      } else if (id === 'focusSleep'){
        const b = document.getElementById('btnSleep'); if (b) b.click();
      } else {
        // focusSeed / focusFarm / focusTown 的页面已在农场，确保农场页可见
        const tab = document.querySelector('.tab[data-tab="farm"]');
        if (tab && id !== 'focusTown') tab.click();
      }
      if (typeof FX71 !== 'undefined' && FX71.step){
        if (id === 'focusSeed') FX71.step('seed');
        else if (id === 'focusFarm') FX71.step('plant');
        else if (id === 'focusSleep') FX71.step('sleep');
        else if (id === 'focusTown') FX71.step('town');
      }
      if (typeof UI !== 'undefined' && typeof UI.renderWorld === 'function') UI.renderWorld(true);
    } catch(e){ this.diag.errors++; }
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    if (typeof UI === 'undefined' || !UI.afterRender) return this._init;
    const self = this;
    UI.afterRender.push(() => self.afterRender());
    if (!UI.actions) UI.actions = {};
    if (!UI.actions.fx71Go){
      UI.actions.fx71Go = function(id){ return self.go(id); };
      UI.actions.fx71Go._fx71Wrapped = true;
    }
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('loaded', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 120));
    }
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI71 = UI71;
try { UI71.init(); } catch(e){}
