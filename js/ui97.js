/* =========================================================
   ui97.js —— FX9.7 农场体检卡（展示层，零经济改动）
   在世界页注入独立卡 data-extra="fx97-health"，不碰 FX83/FX94 卡。
   包装 UI83.afterRender 后置注入（叠加在 ui94 之上，继承 _fx* 标记）；
   独立签名去重，内容没变不重建 DOM。
   只读 FXHealth.summary()，不写状态、不发货币、不剧透。
   ========================================================= */
'use strict';

const UI97 = {
  diag: { renders:0, skipped:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  $(){ try { return (typeof UI !== 'undefined' && UI && UI.$) ? UI.$() : document; } catch(e){ return document; } },
  cfg(k, d){ return (typeof DATA !== 'undefined' && DATA.FX97 && DATA.FX97[k] != null) ? DATA.FX97[k] : d; },
  esc(s){
    try { if (typeof UI !== 'undefined' && UI.esc) return UI.esc(s); } catch(e){}
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  fmt(tpl, vars){
    let s = String(tpl == null ? '' : tpl);
    Object.keys(vars || {}).forEach(k => { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  },
  summary(){
    try { if (typeof FXHealth !== 'undefined' && FXHealth.summary) return FXHealth.summary(); } catch(e){}
    return { fixed:0, errors:0, status:'ok', modules:0 };
  },
  sig(){
    try {
      const doc = this.$();
      const host = doc && doc.querySelector('[data-extra="fx97-health"]');
      const open = host ? !!host._fx97Open : false;
      const s = this.summary();
      return open + '/' + s.status + '/' + s.fixed + '/' + s.errors + '/' + s.modules;
    } catch(e){ return null; }
  },
  injectStyle(){
    try {
      const doc = this.$(); if (!doc || !doc.head) return;
      if (doc.getElementById('fx97-style')) return;
      const st = doc.createElement('style');
      st.id = 'fx97-style';
      st.textContent = '.fx97-health{margin:0 10px 6px;padding:6px 8px;border:1px solid rgba(130,165,190,.25);border-radius:8px;background:rgba(28,40,54,.4)}' +
        '.fx97-hd{display:flex;align-items:center;gap:6px;font-size:12px}' +
        '.fx97-t{color:#d8e6f2;font-weight:600;flex:0 0 auto}' +
        '.fx97-st{border-radius:8px;font-size:10px;padding:0 6px;border:1px solid transparent}' +
        '.fx97-st.ok{color:#b6dcb2;border-color:rgba(140,190,140,.4);background:rgba(60,100,70,.25)}' +
        '.fx97-st.att{color:#e2c48f;border-color:rgba(200,165,100,.4);background:rgba(100,80,50,.25)}' +
        '.fx97-btn{border:1px solid rgba(140,175,205,.35);background:rgba(60,90,120,.35);color:#cfe3f2;border-radius:6px;font-size:11px;padding:1px 7px;cursor:pointer;margin-left:auto}' +
        '.fx97-sub{color:#8fb2d0;font-size:11px;padding-top:3px}' +
        '.fx97-detail{font-size:11px;color:#a9bfd0;padding-top:4px;line-height:1.5}' +
        '.fx97-foot{color:#7790a4;font-size:10px;padding-top:3px}';
      doc.head.appendChild(st);
    } catch(e){ this.diag.errors++; }
  },
  render(){
    try {
      const doc = this.$(); if (!doc) return;
      const page = doc.getElementById('page-world'); if (!page) return;
      const bar = doc.getElementById('sceneBar'); if (!bar) return;
      let host = page.querySelector('[data-extra="fx97-health"]');
      if (!host){
        host = doc.createElement('div');
        host.setAttribute('data-extra', 'fx97-health');
        host.className = 'fx97-health';
        /* sceneBar 的父节点可能是 .fx17-bar-row（常驻 chip 行）。
           fx83/fx94 卡已占了 row 里 chip 前两个位次，fx41-chip 的 index
           压线为 3。再往 row 里插一张卡就会把它推到 4，撑破历史契约。
           所以卡一律放在 row 之外、作为 row 的前一个兄弟节点，
           完全不占 row.children 的位次。 */
        const row = (bar.closest && bar.closest('.fx17-bar-row')) ||
          (bar.parentNode && bar.parentNode.classList && bar.parentNode.classList.contains('fx17-bar-row') ? bar.parentNode : null);
        if (row && row.parentNode) row.parentNode.insertBefore(host, row);
        else if (bar.parentNode) bar.parentNode.insertBefore(host, bar.nextSibling);
        else page.insertBefore(host, page.firstChild);
      }
      const before = this.sig();
      if (host._fx97Sig === before){ this.diag.skipped++; return; }
      host._fx97Sig = before;
      const s = this.summary();
      const open = !!host._fx97Open;
      const att = s.status !== 'ok';
      const stTxt = att ? this.cfg('attention','有几处要看看') : this.cfg('ok','一切正常');
      const stCls = att ? 'att' : 'ok';
      let sub = '';
      if (s.fixed > 0) sub = this.fmt(this.cfg('fixedTpl','整理了 {n} 处存档小毛病'), { n:s.fixed });
      else sub = this.cfg('clean','存档干干净净，没什么要整理的。');
      let h = '<div class="fx97-hd">' +
        '<span class="fx97-t">' + this.esc(this.cfg('title','农场体检')) + '</span>' +
        '<span class="fx97-st ' + stCls + '">' + this.esc(stTxt) + '</span>' +
        '<button type="button" class="fx97-btn" data-id="x:fx97Toggle">' +
        this.esc(open ? this.cfg('close','收起') : this.cfg('open','看详情')) + '</button></div>' +
        '<div class="fx97-sub">' + this.esc(sub) + '</div>';
      if (open){
        h += '<div class="fx97-detail">';
        if (s.fixed > 0) h += '<div>' + this.esc(this.cfg('detailFixed','')) + '</div>';
        if (s.errors > 0) h += '<div>' + this.esc(this.fmt(this.cfg('errTpl','{n} 处异常待查'), { n:s.errors })) +
          ' · ' + this.esc(this.cfg('detailErr','')) + '</div>';
        if (s.fixed === 0 && s.errors === 0) h += '<div>' + this.esc(this.cfg('detailOk','')) + '</div>';
        h += '</div><div class="fx97-foot">' + this.esc(this.cfg('footnote','')) + '</div>';
      }
      host.innerHTML = h;
      this.diag.renders++;
    } catch(e){ this.diag.errors++; }
  },
  afterRender(){
    try { this.render(); } catch(e){ this.diag.errors++; }
  },
  install(){
    try {
      this.injectStyle();
      if (typeof UI83 === 'undefined' || !UI83.afterRender) return;
      const self = this;
      /* 包装 UI83.afterRender（此刻 UI94 已包过）：prev 渲染后追加体检卡 */
      const prev = UI83.afterRender;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        self.afterRender();
        return out;
      };
      wrapped._fx97Wrapped = true;
      wrapped._fx97Prev = prev;
      try { Object.keys(prev).forEach(k => { if (k.indexOf('_fx') === 0) wrapped[k] = prev[k]; }); } catch(e){}
      UI83.afterRender = wrapped;
      if (!UI.actions) UI.actions = {};
      if (!UI.actions.fx97Toggle){
        UI.actions.fx97Toggle = function(){
          const doc = self.$();
          const host = doc && doc.querySelector('[data-extra="fx97-health"]');
          if (host){ host._fx97Open = !host._fx97Open; host._fx97Sig = null; self.afterRender(); }
        };
        UI.actions.fx97Toggle._fx97Wrapped = true;
      }
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.injectStyle();
    this.install();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI97 = UI97;
try { UI97.init(); } catch(e){}
