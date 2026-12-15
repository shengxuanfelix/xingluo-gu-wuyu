/* =========================================================
   ui19.js —— FX2.2 「门口那张纸条」· 界面层
   ---------------------------------------------------------
   加载位置：js/ui18.js 之后、js/boot.js 之前。
   只拼 HTML 与注册动作，规则全部问 world19.js（FX23）。

   做四件事（全部用包装，不改任何旧文件）：
     1. 家园场景顶上插一张「🚪 门口」卡：
          有 promise → 「有人来了」+ 一起出门 / 今天不去了
          没有      → 「门口没人」+ 一句去哪留纸条的提示
     2. 村民 / 彩蛋卡（ui17 homesCardHTML 出来的 .fx21-home）
        与歌姬卡（ui6 theatreHTML 出来的 .diva-card）各加一个
        「✍️ 留张纸条」按钮，data-act="fx23Note" data-kind="{kind}"
     3. 纸条弹层复用 UI.openPicker（项目现成的 picker sheet），
        四条模板点一条就落库
     4. 注册 UI.actions.fx23Note / fx23Tpl / fx23Meet / fx23Skip

   样式见 style23.css（零 !important / 零 @keyframes / 零 opacity）。
   ========================================================= */
'use strict';

const UI23 = {
  _pending: null,          /* 正在给谁写纸条：{ id, kind } */

  /* ---------------- 依赖与小工具 ---------------- */
  F(){ return (typeof FX23 !== 'undefined' && FX23) ? FX23 : null; },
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
  day(){ try { return (typeof state !== 'undefined' && state) ? (this.n(state.day, 1) || 1) : 1; } catch(e){ return 1; } },

  /* =========================================================
     一、家园「门口」卡
     ========================================================= */
  doorCard(){
    const F = this.F();
    if (!F) return '';
    const st = F.doorState();
    const f = F.ensure();
    const today = this.day();
    const T = (k, fb) => this.T(k, fb);

    let h = '';
    if (st.promise){
      const id = String(st.promise.id || '');
      const kind = String(st.promise.kind || 'npc');
      const name = F.nameOf(id);
      const em = F.emojiOf(id, kind);
      const place = String(st.promise.place || '');
      h += '<div class="fx23-door-body">' +
          '<span class="fx23-door-em" aria-hidden="true">' + this.esc(em) + '</span>' +
          '<div class="fx23-door-txt">' +
            '<b>' + this.esc(name) + '</b>' +
            '<span>' + this.esc(st.text) + '</span>' +
            (place ? '<i>' + this.esc(place) + '</i>' : '') +
          '</div>' +
        '</div>' +
        '<div class="fx23-acts">' +
          '<button class="fx23-go" data-act="fx23Meet">' + this.esc(T('meet_btn', '一起出门')) + '</button>' +
          '<button class="fx23-go ghost" data-act="fx23Skip">' + this.esc(T('skip_btn', '今天不去了')) + '</button>' +
        '</div>';
    } else {
      h += '<div class="fx23-door-empty">' + this.esc(st.text || T('door_empty', '门口没人。')) + '</div>' +
        '<div class="fx23-door-hint">' +
          this.esc(T('door_hint', '去村子或剧院找个人，留张纸条压在门口。')) +
        '</div>';
    }
    if (st.noteYday){
      /* 这句带 {name}，必须走 fmt；直接用 T() 会把占位符原样露在屏幕上 */
      const nid = String(st.noteYday.id || '');
      const nname = F ? F.nameOf(nid) : '';
      h += '<div class="fx23-door-note">📝 ' +
        this.esc(F.fmt('door_note_pending', { name:nname }, nname + ' 的纸条还压在石头底下。')) +
        '</div>';
    }
    const stats = (f && f.stats) ? f.stats : null;
    if (stats && (stats.outings || stats.missed)){
      h += '<div class="fx23-door-foot">一起出过 ' + this.n(stats.outings, 0) + ' 次门' +
        (stats.missed ? ' · 空等 ' + this.n(stats.missed, 0) + ' 次' : '') + '</div>';
    }
    return '<div class="card fx23-door">' +
      '<div class="card-t">🚪 ' + this.esc(T('door_title', '门口')) +
        '<span class="ct-x">第 ' + today + ' 天</span></div>' + h + '</div>';
  },

  /* =========================================================
     二、人物卡上的「留张纸条」
     ---------------------------------------------------------
     位置一律靠「在旧按钮后面补一个」实现，旧按钮本身不动：
       村民 / 彩蛋卡 —— 跟在 fx21LetterOpen 后面
       歌姬卡       —— 跟在 divaDate 后面
     ========================================================= */
  noteBtn(id, kind){
    const k = String(kind || 'npc');
    return '<button class="fx23-note-btn" data-act="fx23Note" data-id="' + this.esc(id) +
      '" data-kind="' + this.esc(k) + '">' + this.esc(this.T('note_btn', '✍️ 留张纸条')) + '</button>';
  },
  /* 在 html 里每个指定 data-act 按钮之后插入一段 HTML（找不到就原样返回） */
  injectAfter(html, actName, makeExtra){
    const src = String(html || '');
    const needle = 'data-act="' + actName + '"';
    if (src.indexOf(needle) < 0) return src;
    let out = '', i = 0, guard = 0;
    while (guard++ < 400){
      const at = src.indexOf(needle, i);
      if (at < 0) break;
      const tagEnd = src.indexOf('>', at);
      if (tagEnd < 0) break;
      const close = src.indexOf('</button>', tagEnd);
      if (close < 0) break;
      /* data-id 必须和 data-act 在同一个标签里 */
      const idAt = src.indexOf('data-id="', at);
      let id = '';
      if (idAt > 0 && idAt < tagEnd){
        const idEnd = src.indexOf('"', idAt + 9);
        if (idEnd > idAt) id = src.slice(idAt + 9, idEnd);
      }
      const end = close + '</button>'.length;
      out += src.slice(i, end);
      if (id) out += makeExtra(id);
      i = end;
    }
    out += src.slice(i);
    return out;
  },

  patchHomestead(){
    const U = this.U();
    if (!U || !U.sceneRenderers || typeof U.sceneRenderers.homestead !== 'function') return;
    const prev = U.sceneRenderers.homestead;
    if (prev._fx23Wrapped) return;
    const self = this;
    const wrapped = function(){
      let mid = '';
      try { mid = prev.apply(this, arguments) || ''; } catch(e){ mid = ''; }
      let door = '';
      try { door = self.doorCard(); } catch(e){ console.error('[fx23 door]', e); }
      return door + mid;
    };
    wrapped._fx23Wrapped = true;
    U.sceneRenderers.homestead = wrapped;
  },

  patchHomes(){
    if (typeof UI21 === 'undefined' || !UI21 || typeof UI21.homesCardHTML !== 'function') return;
    if (UI21.homesCardHTML._fx23Wrapped) return;
    const self = this;
    const F = this.F();
    const orig = UI21.homesCardHTML.bind(UI21);
    const wrapped = function(){
      let html = '';
      try { html = orig.apply(UI21, arguments) || ''; } catch(e){ return ''; }
      try {
        return self.injectAfter(html, 'fx21LetterOpen', (id) => self.noteBtn(id, F ? F.kindOf(id) : 'npc'));
      } catch(e){ return html; }
    };
    wrapped._fx23Wrapped = true;
    UI21.homesCardHTML = wrapped;
  },

  patchTheatre(){
    if (typeof UI6 === 'undefined' || !UI6 || typeof UI6.theatreHTML !== 'function') return;
    if (UI6.theatreHTML._fx23Wrapped) return;
    const self = this;
    const orig = UI6.theatreHTML.bind(UI6);
    const wrapped = function(){
      let html = '';
      try { html = orig.apply(UI6, arguments) || ''; } catch(e){ return ''; }
      try {
        return self.injectAfter(html, 'divaDate', (id) => self.noteBtn(id, 'diva'));
      } catch(e){ return html; }
    };
    wrapped._fx23Wrapped = true;
    UI6.theatreHTML = wrapped;
  },

  /* =========================================================
     三、纸条弹层（复用 picker）
     ========================================================= */
  openNote(id, kind){
    const F = this.F(), U = this.U();
    if (!F || !U || typeof U.openPicker !== 'function') return;
    const key = String(id || '');
    if (!key) return;
    const k = kind || F.kindOf(key);
    const c = F.canNote(key, k);
    if (!c.ok){ this.toast(c.msg || '这会儿不方便。'); return; }
    this._pending = { id:key, kind:k };
    const tpls = F.letters();
    const name = F.nameOf(key);
    let h = '<div class="card-d fx23-note-intro">' +
      this.esc(F.fmt('note_intro', { name:name }, '字条压在门口石头底下就行。明天的事，明天再说。')) +
      '</div>';
    if (!tpls.length){
      h += '<div class="card-d">' + this.esc(F.text('note_no_tpl', '手边没有纸。')) + '</div>';
    } else {
      h += '<div class="fx23-tpls">';
      tpls.forEach(t => {
        h += '<button class="fx23-tpl' + (t.date ? ' date' : '') + '" data-act="fx23Tpl" data-id="' +
          this.esc(t.id) + '" aria-pressed="false">' +
          '<b>' + this.esc(t.label) + (t.date ? ' <em>· 算约定</em>' : '') + '</b>' +
          '<span>' + this.esc(t.text) + '</span>' +
        '</button>';
      });
      h += '</div>';
    }
    U.openPicker(F.fmt('note_title', { name:name }, '给 ' + name + ' 留张纸条'), h);
  },

  pickTemplate(tplId){
    const F = this.F();
    if (!F) return;
    const p = this._pending;
    if (!p || !p.id){ this.toast('先挑个人。'); return; }
    const r = F.note(p.id, p.kind, tplId);
    if (!r.ok){ this.toast(r.msg || '没写成。'); return; }
    this._pending = null;
    this.hide();
    this.toast(F.text('note_sent', '纸条压到石头底下了。'));
    this.refresh();
  },

  /* =========================================================
     四、门口两个按钮
     ========================================================= */
  doMeet(){
    const F = this.F();
    if (!F) return;
    const r = F.meet();
    if (!r.ok){ this.toast(r.msg || '今天出不了门。'); return; }
    const got = Array.isArray(r.reward) ? r.reward : [];
    const line = F.text('door_met', '你们一起走了一段。');
    this.toast('🚪 ' + line + (got.length ? '　·　' + got.join(' · ') : ''));
    this.refresh();
  },

  doSkip(){
    const F = this.F();
    if (!F) return;
    const r = F.decline();
    if (!r.ok){ this.toast(r.msg || '门口没人。'); return; }
    this.toast('🚪 ' + F.text('missed_line', '人来过了，没等到你，走了。'));
    this.refresh();
  },

  /* =========================================================
     五、动作注册（全部 fx23 前缀，不覆盖任何旧键）
     ========================================================= */
  registerActions(){
    const U = this.U();
    if (!U || !U.actions) return;
    U.actions.fx23Note = function(id, id2, el){
      const kind = (el && el.dataset && el.dataset.kind) ? String(el.dataset.kind) : '';
      UI23.openNote(id, kind);
    };
    U.actions.fx23Tpl = function(tplId){ UI23.pickTemplate(tplId); };
    U.actions.fx23Meet = function(){ UI23.doMeet(); };
    U.actions.fx23Skip = function(){ UI23.doSkip(); };
  },

  init(){
    try { this.patchHomestead(); } catch(e){ console.error('[fx23 ui homestead]', e); }
    try { this.patchHomes(); } catch(e){ console.error('[fx23 ui homes]', e); }
    try { this.patchTheatre(); } catch(e){ console.error('[fx23 ui theatre]', e); }
    try { this.registerActions(); } catch(e){ console.error('[fx23 ui actions]', e); }
  }
};

UI23.init();
