/* =========================================================
   ui94.js —— FX9.4 初见回顾（展示层，零经济改动）
   在世界页注入独立卡 data-extra="fx94-timeline"，不碰 FX83 足迹卡。
   包装 UI83.afterRender 后置注入；独立签名去重，内容没变不重建 DOM。
   点击地点展开"初见回顾"：首次游戏日 / 现实日期 / 回访次数。
   只用 x: 前缀 data-id，避免被摆放系统删。
   ========================================================= */
'use strict';

const UI94 = {
  diag: { renders:0, skipped:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  $(){ try { return (typeof UI !== 'undefined' && UI && UI.$) ? UI.$() : document; } catch(e){ return document; } },
  esc(s){
    try { if (typeof UI !== 'undefined' && UI.esc) return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  cfg(k, d){ return (typeof DATA !== 'undefined' && DATA.FX94 && DATA.FX94[k] != null) ? DATA.FX94[k] : d; },
  fmt(tpl, vars){
    let s = String(tpl == null ? '' : tpl);
    Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  },
  sig(){
    try {
      const doc = this.$();
      const host = doc && doc.querySelector('[data-extra="fx94-timeline"]');
      const open = host ? !!host._fx94Open : false;
      const detail = host && host._fx94Detail ? host._fx94Detail : '';
      const rows = (typeof FX94 !== 'undefined' && FX94.timeline) ? FX94.timeline() : [];
      let s = open + '/' + detail + '/' + rows.length;
      rows.forEach(r => { s += '/' + r.id + ':' + r.day + ':' + r.n + ':' + r.last; });
      return s;
    } catch(e){ return null; }
  },
  render(){
    try {
      const doc = this.$(); if (!doc) return;
      const page = doc.getElementById('page-world'); if (!page) return;
      const bar = doc.getElementById('sceneBar'); if (!bar) return;
      let host = page.querySelector('[data-extra="fx94-timeline"]');
      if (!host){
        host = doc.createElement('div');
        host.setAttribute('data-extra', 'fx94-timeline');
        host.className = 'fx94-timeline';
        if (bar.parentNode) bar.parentNode.insertBefore(host, bar.nextSibling);
        else page.insertBefore(host, page.firstChild);
      }
      const rows = (typeof FX94 !== 'undefined' && FX94.timeline) ? FX94.timeline() : [];
      const open = !!host._fx94Open;
      const detail = host._fx94Detail || '';
      let h = '<div class="fx94-hd"><span class="fx94-t">' + this.esc(this.cfg('cardTitle','🕰️ 初见回顾')) + '</span>' +
        '<span class="fx94-c">' + rows.length + '</span>' +
        '<button class="fx94-btn" data-act="fx94Toggle" data-id="x:tl" title="' + this.esc(open ? this.cfg('less','收起') : this.cfg('more','展开时间轴')) + '">' +
        (open ? this.esc(this.cfg('less','收起')) : (rows.length ? this.esc(this.cfg('more','展开时间轴')) : '···')) + '</button></div>';
      if (open){
        if (!rows.length){
          h += '<div class="fx94-empty">' + this.esc(this.cfg('empty','还没有记下的地方。')) + '</div>';
        } else {
          h += '<div class="fx94-list">';
          rows.forEach(r => {
            const dayTxt = this.esc(this.fmt(this.cfg('firstDay','第 {d} 天初到'), { d:r.day }));
            const sel = (detail === r.id) ? ' fx94-sel' : '';
            h += '<div class="fx94-row' + sel + '"><button class="fx94-item" data-act="fx94Detail" data-id="x:' + this.esc(r.id) + '">' +
              this.esc(r.emoji + ' ' + r.name) + '</button>' +
              '<span class="fx94-day">' + dayTxt + '</span></div>';
            if (detail === r.id){
              const d = (typeof FX94 !== 'undefined' && FX94.detail) ? FX94.detail(r.id) : null;
              if (d){
                h += '<div class="fx94-detail">' +
                  '<span>' + this.esc(this.fmt(this.cfg('firstDay','第 {d} 天初到'), { d:d.day })) + '</span>' +
                  '<span>' + this.esc(d.date && d.date >= '2000-01-01' ? d.date + ' 记下' : '') + '</span>' +
                  '<span>' + this.esc(this.fmt(this.cfg('revisit','来了 {n} 回'), { n:d.n })) + '</span>' +
                  (d.last > d.day ? '<span>' + this.esc(this.fmt(this.cfg('lastOn','最近第 {d} 天'), { d:d.last })) + '</span>' : '') +
                  '</div>';
              }
            }
          });
          h += '</div>';
        }
      } else if (rows.length){
        const peek = Number(this.cfg('peek', 3)) || 3;
        h += '<div class="fx94-peek">';
        rows.slice(0, peek).forEach(r => {
          h += '<span class="fx94-chip">' + this.esc(r.emoji) + '</span>';
        });
        h += '</div>';
      }
      host.innerHTML = h;
      this.diag.renders++;
    } catch(e){ this.diag.errors++; }
  },
  afterRender(){
    const s = this.sig();
    if (s !== null && s === this._last && this.$().querySelector('[data-extra="fx94-timeline"]')){
      this.diag.skipped++; return;
    }
    this.render();
    this._last = s;
  },
  injectStyle(){
    try {
      const doc = this.$(); if (!doc || !doc.head) return;
      if (doc.getElementById('fx94-style')) return;
      const st = doc.createElement('style');
      st.id = 'fx94-style';
      st.textContent = '.fx94-timeline{margin:0 10px 6px;padding:6px 8px;border:1px solid rgba(150,175,205,.25);border-radius:8px;background:rgba(30,42,56,.42)}' +
        '.fx94-hd{display:flex;align-items:center;gap:6px;font-size:12px}.fx94-t{color:#d8e6f2;font-weight:600}.fx94-c{color:#8fb2d0;margin-left:auto}' +
        '.fx94-btn{border:1px solid rgba(140,175,205,.35);background:rgba(60,90,120,.35);color:#cfe3f2;border-radius:6px;font-size:11px;padding:1px 7px;cursor:pointer}' +
        '.fx94-empty{color:#7f97ab;font-size:11px;padding:4px 2px 0}.fx94-peek{display:flex;gap:3px;margin-top:3px}.fx94-chip{font-size:12px}' +
        '.fx94-list{margin-top:4px;max-height:132px;overflow-y:auto}' +
        '.fx94-row{display:flex;align-items:center;gap:6px;font-size:11px;padding:2px 1px;border-bottom:1px solid rgba(120,150,180,.12)}' +
        '.fx94-item{border:0;background:transparent;color:#cfe0ee;font-size:11px;cursor:pointer;text-align:left;flex:1;padding:0}' +
        '.fx94-day{color:#8fb2d0;flex:0 0 auto}.fx94-sel .fx94-item{color:#ffe0a0}' +
        '.fx94-detail{display:flex;flex-wrap:wrap;gap:6px;font-size:10px;color:#a9c8a6;padding:3px 6px;background:rgba(60,100,70,.22);border-radius:5px;margin:2px 0}';
      doc.head.appendChild(st);
    } catch(e){ this.diag.errors++; }
  },
  install(){
    try {
      this.injectStyle();
      if (typeof UI83 === 'undefined' || !UI83.afterRender) return;
      const self = this;
      /* 包装 UI83.afterRender：prev 渲染足迹卡后，追加初见回顾卡 */
      const prev = UI83.afterRender;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        self.afterRender();
        return out;
      };
      wrapped._fx94Wrapped = true;
      wrapped._fx94Prev = prev;
      try { Object.keys(prev).forEach(k => { if (k.indexOf('_fx') === 0) wrapped[k] = prev[k]; }); } catch(e){}
      UI83.afterRender = wrapped;
      if (!UI.actions) UI.actions = {};
      if (!UI.actions.fx94Toggle){
        UI.actions.fx94Toggle = function(){
          const doc = self.$();
          const host = doc && doc.querySelector('[data-extra="fx94-timeline"]');
          if (host){ host._fx94Open = !host._fx94Open; self.afterRender(); }
        };
        UI.actions.fx94Toggle._fx94Wrapped = true;
      }
      if (!UI.actions.fx94Detail){
        UI.actions.fx94Detail = function(id){
          const doc = self.$();
          const host = doc && doc.querySelector('[data-extra="fx94-timeline"]');
          if (!host || typeof id !== 'string') return;
          const sceneId = id.replace(/^x:/, '');
          host._fx94Detail = (host._fx94Detail === sceneId) ? '' : sceneId;
          self.afterRender();
        };
        UI.actions.fx94Detail._fx94Wrapped = true;
      }
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.install();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI94 = UI94;
try { UI94.init(); } catch(e){}
