/* =========================================================
   ui83.js —— FX8.3 山谷足迹（展示层，零经济改动）
   在世界页 sceneBar 后注入独立卡片，data-extra="fx83-foot" 幂等。
   不碰既有手札/场景卡；按钮用 x: 前缀 data-id 避免被摆放系统删。
   ========================================================= */
'use strict';

const UI83 = {
  diag: { renders:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  $(){ try { return (typeof UI !== 'undefined' && UI && UI.$) ? UI.$() : document; } catch(e){ return document; } },
  esc(s){
    try {
      if (typeof UI !== 'undefined' && UI.esc) return UI.esc(s);
    } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  cfg(k, d){ return (typeof DATA !== 'undefined' && DATA.FX83 && DATA.FX83[k] != null) ? DATA.FX83[k] : d; },
  total(){
    if (typeof DATA === 'undefined' || !Array.isArray(DATA.SCENES)) return 0;
    return DATA.SCENES.filter(s => s && s.id).length;
  },
  afterRender(){
    try {
      const doc = this.$(); if (!doc) return;
      const page = doc.getElementById('page-world'); if (!page) return;
      const bar = doc.getElementById('sceneBar'); if (!bar) return;
      let host = page.querySelector('[data-extra="fx83-foot"]');
      if (!host){
        host = doc.createElement('div');
        host.setAttribute('data-extra', 'fx83-foot');
        host.className = 'fx83-foot';
        if (bar.parentNode) bar.parentNode.insertBefore(host, bar.nextSibling);
        else page.insertBefore(host, page.firstChild);
      }
      const seen = (typeof FX83 !== 'undefined') ? FX83.seenCount() : 0;
      const total = this.total();
      const open = !!host._fx83Open;
      let h = '<div class="fx83-hd"><span class="fx83-t">' + this.esc(this.cfg('cardTitle','👣 山谷足迹')) + '</span>' +
        '<span class="fx83-c">' + seen + ' / ' + total + '</span>' +
        '<button class="fx83-btn" data-act="fx83Toggle" data-id="x:foot" title="展开清单">' +
        (open ? '收起' : (seen ? '看看' : '···')) + '</button></div>';
      /* 已解锁里程碑：持久小标记，消掉"只弹一次就没了"的断反馈 */
      const got = (typeof FX83 !== 'undefined' && FX83.milestonesGot) ? FX83.milestonesGot() : [];
      if (got.length){
        h += '<div class="fx83-badges">';
        got.forEach(m => {
          h += '<span class="fx83-badge" title="' + this.esc(m.text) + '">' + this.esc(this.cfg('badge','· ') + m.n + this.cfg('badgeUnit',' 处')) + '</span>';
        });
        h += '</div>';
      }
      if (open){
        const f = (typeof FX83 !== 'undefined') ? FX83.foot() : {};
        const list = Object.keys(f).filter(id => FX83.isScene(id));
        if (!list.length){
          h += '<div class="fx83-empty">' + this.esc(this.cfg('empty','还没怎么走动。')) + '</div>';
        } else {
          if (got.length){
            h += '<div class="fx83-mstones">';
            got.forEach(m => {
              h += '<div class="fx83-mstone" title="' + this.esc(m.text) + '">' + this.esc(m.text) +
                '<span class="fx83-msday">' + this.esc('第 ' + (m.day || 1) + ' 天') + '</span></div>';
            });
            h += '</div>';
          }
          h += '<div class="fx83-list">';
          list.forEach(id => {
            const s = (DATA.SCENES || []).find(x => x.id === id) || {};
            const v = f[id] || {};
            h += '<div class="fx83-row"><span class="fx83-n">' + this.esc((s.emoji || '·') + ' ' + (s.name || id)) + '</span>' +
              '<span class="fx83-d">' + this.esc(String(v.day || 1)) + ' 天</span></div>';
          });
          h += '</div>';
        }
      }
      host.innerHTML = h;
      this.diag.renders++;
    } catch(e){ this.diag.errors++; }
  },
  injectStyle(){
    try {
      const doc = this.$(); if (!doc || !doc.head) return;
      if (doc.getElementById('fx83-style')) return;
      const st = doc.createElement('style');
      st.id = 'fx83-style';
      st.textContent = '.fx83-foot{margin:0 10px 6px;padding:6px 8px;border:1px solid rgba(120,150,180,.25);border-radius:8px;background:rgba(30,42,56,.42)}' +
        '.fx83-hd{display:flex;align-items:center;gap:6px;font-size:12px}.fx83-t{color:#d8e6f2;font-weight:600;flex:0 0 auto}' +
        '.fx83-c{color:#8fb2d0;margin-left:auto}.fx83-btn{border:1px solid rgba(140,175,205,.35);background:rgba(60,90,120,.35);color:#cfe3f2;border-radius:6px;font-size:11px;padding:1px 7px;cursor:pointer}' +
        '.fx83-empty{color:#7f97ab;font-size:11px;padding:4px 2px 0}.fx83-list{margin-top:4px;max-height:96px;overflow-y:auto}' +
        '.fx83-row{display:flex;align-items:center;gap:8px;font-size:11px;padding:2px 1px;border-bottom:1px solid rgba(120,150,180,.12)}' +
        '.fx83-n{color:#cfe0ee}.fx83-d{color:#8fb2d0;margin-left:auto}' +
        '.fx83-badges{display:flex;gap:4px;flex-wrap:wrap;margin-top:3px}' +
        '.fx83-badge{border:1px solid rgba(150,190,150,.4);background:rgba(60,100,70,.3);color:#bfe0bd;border-radius:8px;font-size:10px;padding:0 6px}' +
        '.fx83-mstones{margin-top:4px;border-bottom:1px solid rgba(120,150,180,.18);padding-bottom:3px}' +
        '.fx83-mstone{font-size:10px;color:#a9c8a6;padding:1px 1px;display:flex;gap:6px}' +
        '.fx83-msday{color:#7f97ab;margin-left:auto;flex:0 0 auto}';
      doc.head.appendChild(st);
    } catch(e){ this.diag.errors++; }
  },
  install(){
    try {
      this.injectStyle();
      if (typeof UI === 'undefined' || !UI.afterRender) return;
      const self = this;
      UI.afterRender.push(() => self.afterRender());
      if (!UI.actions) UI.actions = {};
      if (!UI.actions.fx83Toggle){
        UI.actions.fx83Toggle = function(id){
          const doc = self.$();
          const host = doc && doc.querySelector('[data-extra="fx83-foot"]');
          if (host){ host._fx83Open = !host._fx83Open; self.afterRender(); }
        };
        UI.actions.fx83Toggle._fx83Wrapped = true;
      }
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.install();
    if (typeof Hooks !== 'undefined' && Hooks.on){
      Hooks.on('loaded', () => setTimeout(() => { try { this.afterRender(); } catch(e){} }, 140));
    }
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI83 = UI83;
try { UI83.init(); } catch(e){}
