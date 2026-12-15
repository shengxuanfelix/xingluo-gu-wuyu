/* =========================================================
   ui20.js —— FX2.3 「岔路」· 界面层
   ---------------------------------------------------------
   加载位置：js/ui19.js 之后、js/boot.js 之前。
   只拼 HTML 与注册动作，规则全部问 world20.js（FX24）。

   做三件事（全部包装，不改旧文件）：
     1. 门口上方插一张「岔路」卡：问题句 + 两个/三个选项
        （待选时才有；跨天自动消失）
     2. 门口下方补一行「上次：某人 · 某地 · 第 N 天」
     3. 注册 UI.actions.fx24Pick
   ========================================================= */
'use strict';

const UI24 = {
  F(){ return (typeof FX24 !== 'undefined' && FX24) ? FX24 : null; },
  F23(){ return (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; },
  U23(){ return (typeof UI23 !== 'undefined' && UI23) ? UI23 : null; },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  n(v, d){ const x = Number(v); return isFinite(x) ? x : (d || 0); },
  T(key, fallback){
    const F = this.F();
    if (F && typeof F.text === 'function'){
      try { return F.text(key, fallback); } catch(e){}
    }
    return fallback || '';
  },
  toast(msg){
    try { if (typeof toast === 'function') toast(msg); } catch(e){}
  },
  hide(){
    try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
  },
  refresh(){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} }
  },

  /* =========================================================
     一、岔路卡
     ========================================================= */
  branchCard(){
    const F = this.F(), F23 = this.F23();
    if (!F || !F23) return '';
    let p = null;
    try { p = F.pendingBranch(); } catch(e){ return ''; }
    if (!p) return '';

    const b = p.branch || {};
    const opts = Array.isArray(b.opts) ? b.opts : [];
    if (!opts.length) return '';

    const id = String(p.id || '');
    const name = F23.nameOf(id);
    const em = F23.emojiOf(id, p.kind);
    const q = String(b.q || '');

    let h = '<div class="card fx24-branch">' +
      '<div class="card-t">🚶 ' + this.esc(this.T('branch_title', '岔路')) +
        '<span class="ct-x">' + this.esc(name) + '</span></div>' +
      '<div class="fx24-who">' +
        '<span class="fx24-em" aria-hidden="true">' + this.esc(em) + '</span>' +
        '<div class="fx24-q">' + this.esc(q) + '</div>' +
      '</div>' +
      '<div class="fx24-hint">' + this.esc(this.T('branch_hint', '路上停了一下。选一个，事情就往那边走。')) + '</div>' +
      '<div class="fx24-opts">';
    opts.forEach((o, i) => {
      h += '<button class="fx24-opt" data-act="fx24Pick" data-id="' + this.esc(o.id) + '">' +
        '<span class="fx24-no">' + (i + 1) + '</span>' +
        '<span class="fx24-lb">' + this.esc(o.label || '') + '</span>' +
      '</button>';
    });
    h += '</div></div>';
    return h;
  },

  /* =========================================================
     二、门口下方「上次」
     ========================================================= */
  lastLine(){
    const F = this.F(), F23 = this.F23();
    if (!F || !F23) return '';
    let last = null;
    try { last = F.lastOuting(); } catch(e){ return ''; }
    if (!last || !last.id) return '';
    const name = F23.nameOf(last.id);
    const place = String(last.place || '');
    const day = this.n(last.day, 0);
    if (!name) return '';
    return '<div class="fx24-last">📖 ' +
      this.esc(this.T('last_label', '上次')) + '：' + this.esc(name) +
      (place ? ' · ' + this.esc(place) : '') +
      (day ? ' · 第 ' + day + ' 天' : '') +
      '</div>';
  },

  /* =========================================================
     三、包装门口卡
     ========================================================= */
  patchDoor(){
    /* doorCard 在 UI23 上（fx19/ui19.js），不在 FX23 上 */
    const U23 = this.U23();
    if (!U23 || typeof U23.doorCard !== 'function') return;
    if (U23.doorCard._fx24Wrapped) return;
    const self = this;
    const orig = U23.doorCard.bind(U23);
    const wrapped = function(){
      let mid = '';
      try { mid = orig.apply(U23, arguments) || ''; } catch(e){ mid = ''; }
      let head = '', tail = '';
      try { head = self.branchCard(); } catch(e){ console.error('[fx24 branchCard]', e); }
      try { tail = self.lastLine(); } catch(e){ console.error('[fx24 lastLine]', e); }
      return head + mid + tail;
    };
    wrapped._fx24Wrapped = true;
    U23.doorCard = wrapped;
  },

  /* =========================================================
     四、选完之后
     ========================================================= */
  pick(optId){
    const F = this.F();
    if (!F) return;
    const r = F.choose(optId);
    if (!r || !r.ok){ this.toast((r && r.msg) || '这一趟已经选过了。'); return; }
    this.hide();
    this.refresh();
    const got = Array.isArray(r.reward) ? r.reward : [];
    if (r.chain && r.chain.fired){
      this.toast('🚶 ' + (r.chain.title || '第三次') + (got.length ? '　·　' + got.join(' · ') : ''));
    } else if (got.length){
      this.toast('🚶 ' + got.join(' · '));
    }
  },

  /* =========================================================
     五、动作注册（fx24 前缀，不覆盖任何旧键）
     ========================================================= */
  registerActions(){
    const U = this.U();
    if (!U || !U.actions) return;
    U.actions.fx24Pick = function(optId){ UI24.pick(optId); };
  },

  init(){
    try { this.patchDoor(); } catch(e){ console.error('[fx24 ui door]', e); }
    try { this.registerActions(); } catch(e){ console.error('[fx24 ui actions]', e); }
  }
};

UI24.init();
