/* =========================================================
   ui48.js —— FX4.8「岁时 · 河湾与广场」界面层
   两个虚拟场景，不进 DATA.SCENES；顶栏钉两个短 chip 在 .fx17-bar-row。
   所有按钮 data-id 带 s: 前缀，避开摆放系统按裸 id 扫人。
   renderScene / renderSceneBar 在最外层接管，非本层场景一律交回旧链。
   只从 FX48.state() 读脱敏快照：题面里没有正确答案。
   加载顺序：ui47.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI48 = {
  _last:'',

  R(){ return (typeof FX48 !== 'undefined' && FX48) ? FX48 : ((typeof window !== 'undefined') ? window.FX48 : null); },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  txt(k, d){ const R = this.R(); return R ? R.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const R = this.R(); return R ? R.fmt(k, v, d) : (d || ''); },
  esc(s){
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx48Wrapped') dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  b(act, label, id, cls){
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '"' +
      (id === undefined || id === null ? '' : ' data-id="s:' + this.esc(String(id)) + '"') +
      '>' + label + '</button>';
  },
  strip(id){ return String(id === undefined || id === null ? '' : id).replace(/^s:/, ''); },
  tag(s, cls){ return '<span class="fx48-tag ' + (cls || '') + '">' + this.esc(s) + '</span>'; },
  refresh(){
    try { if (typeof World !== 'undefined' && World && typeof World.refresh === 'function') World.refresh(); }
    catch(e){ try { if (typeof renderAll === 'function') renderAll(); } catch(e2){} }
  },
  noteLine(msg){ try { if (msg && typeof toast === 'function') toast(String(msg)); } catch(e){} },
  whyLine(r){
    if (!r) return '';
    if (r.why === 'day') return this.txt('whyDay', '今天够了，明早再来。');
    if (r.why === 'done') return this.txt('whyDone', '这块翻过了。');
    if (r.why === 'none') return this.txt('whyNone', '今天这儿没摊子。');
    return '';
  },

  /* ---------------- 场景头 ---------------- */
  headHTML(sc){
    const R = this.R(); if (!R) return '';
    const S = R.state(); if (!S) return '';
    if (sc === R.RIVER){
      return '<div class="fx48-head"><div class="fx48-head-t">🌊 ' +
        this.esc(this.txt('riverTitle', '河湾石阶')) +
        this.tag(this.txt('waterTitle', '今日水势'), 'gold') + '</div>' +
        '<div class="fx48-water">' + this.esc(S.waterLine) + '</div></div>';
    }
    let h = '<div class="fx48-head"><div class="fx48-head-t">🎊 ' +
      this.esc(this.txt('squareTitle', '镇口广场')) +
      (S.event ? this.tag(S.event.emoji + ' ' + S.event.name, 'gold')
               : this.tag(this.txt('quietTitle', '今天没会'))) + '</div>' +
      '<div class="fx48-sub">' + this.esc(this.txt('squareHead', '')) + '</div>';
    if (S.real) h += '<div class="fx48-line">🗓 ' +
      this.esc(this.fmt('realFest', { n:S.real.name }, '')) +
      (S.real.line ? ' · ' + this.esc(S.real.line) : '') + '</div>';
    return h + '</div>';
  },

  /* ---------------- 河湾：六块石阶翻三块 ---------------- */
  riverHTML(){
    const R = this.R(); if (!R) return '';
    const S = R.state(); if (!S) return '';
    let h = '<div class="fx48-river"><div class="card-t">' +
      this.esc(this.txt('waterTitle', '今日水势')) + '</div>' +
      '<div class="fx48-note">' + this.esc(this.txt('riverHead', '')) + '</div>' +
      '<div class="fx48-stones">';
    S.stones.forEach(s => {
      const done = S.flipped.indexOf(s.i) >= 0;
      const r = S.results[String(s.i)] || S.results[s.i];
      h += '<div class="fx48-stone' + (done ? ' open' : '') + '">' +
        '<div class="fx48-stone-n">' + this.esc(s.em + ' ' + s.name) + '</div>';
      if (done){
        h += '<div class="fx48-find">' + this.esc(r ? r.text : '') +
          (r && r.coin ? '<b>+' + this.esc(String(r.coin)) + '🪙</b>' : '') + '</div>';
      } else if (S.flipsLeft > 0){
        h += this.b('fx48Flip', this.esc(this.txt('flipHint', '翻开')), s.i, 'small');
      } else {
        h += '<div class="fx48-dim">—</div>';
      }
      h += '</div>';
    });
    h += '</div>';
    h += '<div class="fx48-foot">' +
      (S.flipsLeft > 0 ? this.esc(this.fmt('flipLeft', { n:S.flipsLeft }, ''))
                       : this.esc(this.txt('flipFull', ''))) +
      this.tag(this.fmt('capLine', { n:S.coinsToday }, '')) + '</div></div>';
    return h;
  },

  /* ---------------- 广场：节庆摆摊，平日空板 ---------------- */
  squareHTML(){
    const R = this.R(); if (!R) return '';
    const S = R.state(); if (!S) return '';
    let h = '<div class="fx48-square">';
    if (S.event){
      const e = S.event;
      h += '<div class="fx48-event"><div class="card-t">' +
        this.esc(e.emoji + ' ' + e.name) + '</div>' +
        '<div class="fx48-note">' + this.esc(e.desc) + '</div>' +
        '<div class="fx48-line">' + (e.who ? this.tag(e.who) : '') + this.esc(e.say) + '</div>' +
        (e.gift ? '<div class="fx48-line">' +
          this.esc(this.fmt('eventGift', { n:e.gift }, '')) + '</div>' : '') + '</div>';
      if (S.riddle){
        h += '<div class="fx48-riddle"><div class="card-t">' +
          this.esc(this.txt('riddleTitle', '这句话是谁说的')) + '</div>' +
          '<div class="fx48-note">' + this.esc(this.txt('riddleHint', '')) + '</div>' +
          '<div class="fx48-quote">' + this.esc(S.riddle.line) + '</div>' +
          '<div class="fx48-opts">' + S.riddle.options.map((n, i) =>
            this.b('fx48Answer', this.esc(n), i, 'small')).join('') + '</div></div>';
      } else {
        h += '<div class="fx48-dim">' + this.esc(this.txt('answerDone', '')) + '</div>';
      }
    } else {
      h += '<div class="card-t">' + this.esc(this.txt('quietTitle', '今天没会')) + '</div>' +
        '<div class="fx48-line">' + this.esc(S.quietLine || this.txt('listenDone', '')) + '</div>' +
        '<div class="fx48-btns">' +
        (S.answersLeft > 0 ? this.b('fx48Listen', this.esc(this.txt('listenBtn', '听一耳朵')), '', 'small')
                           : '<span class="fx48-dim">' + this.esc(this.txt('listenDone', '')) + '</span>') +
        '</div>';
    }
    if (S.last){
      h += '<div class="fx48-last' + (S.last.hit ? ' hit' : '') + '">' +
        this.esc(S.last.text) +
        (S.last.coin ? '<b>+' + this.esc(String(S.last.coin)) + '🪙</b>' : '') + '</div>';
    }
    return h + '</div>';
  },

  /* ---------------- 手札 ---------------- */
  journalHTML(){
    const R = this.R(); if (!R) return '';
    const S = R.state(); if (!S) return '';
    let h = '<div class="fx48-journal"><div class="card-t">📓 ' +
      this.esc(this.txt('journalTitle', '岁时手札')) +
      this.tag(this.esc(this.fmt('seenCount', { n:S.seen, m:S.seenTarget }, ''))) + '</div>';
    if (!S.journal.length) h += '<div class="fx48-note">' + this.esc(this.txt('journalEmpty', '')) + '</div>';
    else S.journal.forEach(x => {
      h += '<div class="fx48-line"><span class="fx48-dim">第 ' + this.esc(String(x.day)) + ' 天 · ' +
        (x.scene === R.RIVER ? '河湾' : '广场') + ' · </span>' + this.esc(x.text) +
        (x.coin ? ' +' + this.esc(String(x.coin)) + '🪙' : '') + '</div>';
    });
    return h + '</div>';
  },
  sceneHTML(sc){
    const R = this.R(); if (!R) return '';
    return '<div class="fx48-wrap">' + this.headHTML(sc) +
      (sc === R.RIVER ? this.riverHTML() : this.squareHTML()) +
      this.journalHTML() + '</div>';
  },

  /* ---------------- 虚拟场景挂载 ---------------- */
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx48Wrapped) return false;
    const self = this, prev = U.renderScene, orig = prev.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.R().RIVER && sc !== self.R().SQUARE) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML(sc));
      setHTML(body, self.sceneHTML(sc));
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    this.keep(wrapped, prev);
    wrapped._fx48Wrapped = true;
    U.renderScene = wrapped;
    return true;
  },
  patchBar(){
    const U = this.U();
    if (!U || typeof U.renderSceneBar !== 'function' || U.renderSceneBar._fx48Wrapped) return false;
    const self = this, prev = U.renderSceneBar, ob = prev.bind(U);
    const wrapped = function(){
      ob();
      const bar = document.getElementById('sceneBar');
      if (!bar) return;
      let cur = '';
      try { cur = World.w().scene; } catch(e){}
      const row = (bar.closest ? bar.closest('.fx17-bar-row') : null) || bar;
      const defs = [
        { cls:'fx48-chip-river',  act:'fx48GoRiver',  sc:self.R().RIVER,  txt:self.txt('chipRiver', '🌊 河湾') },
        { cls:'fx48-chip-square', act:'fx48GoSquare', sc:self.R().SQUARE, txt:self.txt('chipSquare', '🎊 广场') }
      ];
      defs.forEach(d => {
        const cls = 'scene-chip ' + d.cls + (cur === d.sc ? ' active' : '');
        const dup = row.querySelectorAll('.' + d.cls);
        if (dup.length > 1){ for (let i = 1; i < dup.length; i++) dup[i].remove(); }
        const exist = row.querySelector('.' + d.cls);
        if (exist){ exist.className = cls; return; }
        const html = '<button class="' + cls + '" data-act="' + d.act +
          '" data-id="s:' + self.esc(d.sc) + '">' + self.esc(d.txt) + '</button>';
        const at = row.querySelector('.scene-chip.atlas');
        if (at) at.insertAdjacentHTML('beforebegin', html);
        else row.insertAdjacentHTML('afterbegin', html);
      });
      /* 各层各自往常驻行插 chip，多入口并存时位置会跟着场景漂。
         最外层把六个入口按固定顺序排到图鉴前，谁也不挤谁。 */
      const anchor = row.querySelector('.scene-chip.atlas');
      if (anchor){
        ['.fx41-chip', '.fx45-chip-guild', '.fx45-chip-obs', '.fx46-chip-festival',
         '.fx48-chip-river', '.fx48-chip-square'].forEach(sel => {
          const el = row.querySelector(sel);
          if (el && el !== anchor){ try { row.insertBefore(el, anchor); } catch(e){} }
        });
      }
    };
    this.keep(wrapped, prev);
    wrapped._fx48Wrapped = true;
    U.renderSceneBar = wrapped;
    return true;
  },
  patchUnlock(){
    if (typeof World === 'undefined' || !World || typeof World.sceneUnlocked !== 'function' ||
        World.sceneUnlocked._fx48Wrapped) return false;
    const self = this, prev = World.sceneUnlocked, ou = prev.bind(World);
    const wu = function(id){
      const s = String(id);
      if (s === self.R().RIVER || s === self.R().SQUARE) return true;
      return ou(id);
    };
    this.keep(wu, prev);
    if (!wu._fx29Wrapped) wu._fx29Wrapped = true;
    wu._fx48Wrapped = true;
    World.sceneUnlocked = wu;
    return true;
  },
  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this, A = U.actions;
    if (A.fx48GoRiver && A.fx48GoRiver._fx48) return true;
    const og = A.goScene, os = A.switchScene;
    const enter = function(id){
      const s = String(id);
      if (s !== self.R().RIVER && s !== self.R().SQUARE) return false;
      try { World.w().scene = s; } catch(e){ return false; }
      self.refresh();
      return true;
    };
    A.goScene = function(id){
      const s = String(id);
      if (s === self.R().RIVER || s === self.R().SQUARE) return enter(id);
      return typeof og === 'function' ? og(id) : false;
    };
    self.keep(A.goScene, og);
    if (typeof os === 'function'){
      A.switchScene = function(id){
        const s = String(id);
        if (s === self.R().RIVER || s === self.R().SQUARE) return enter(id);
        return os(id);
      };
      self.keep(A.switchScene, os);
    }
    A.fx48GoRiver  = function(){ return enter(self.R().RIVER); };
    A.fx48GoSquare = function(){ return enter(self.R().SQUARE); };
    A.fx48Flip = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.flip(self.strip(id));
      if (!r.ok) self.noteLine(self.whyLine(r));
      self.refresh(); return !!(r && r.ok);
    };
    A.fx48Answer = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.answer(self.strip(id));
      if (!r.ok) self.noteLine(self.whyLine(r));
      self.refresh(); return !!(r && r.ok);
    };
    A.fx48Listen = function(){
      const R = self.R(); if (!R) return false;
      const r = R.listen();
      if (!r.ok) self.noteLine(self.whyLine(r));
      self.refresh(); return !!(r && r.ok);
    };
    ['fx48GoRiver','fx48GoSquare','fx48Flip','fx48Answer','fx48Listen']
      .forEach(k => { if (A[k]) A[k]._fx48 = true; });
    return true;
  },
  patchTown(){
    const U = this.U();
    if (!U || typeof U.townHTML !== 'function' || U.townHTML._fx48Wrapped) return false;
    const self = this, prev = U.townHTML, orig = prev.bind(U);
    const wrapped = function(){
      let h = '';
      try { h = String(orig()); } catch(e){ return ''; }
      try {
        return h + '<div class="card fx48-town"><div class="card-t">🌊 ' +
          self.esc(self.txt('townCard', '')) + '</div>' +
          '<div class="fx48-note">' + self.esc(self.txt('townDesc', '')) + '</div>' +
          '<div class="fx48-btns">' +
          self.b('fx48GoRiver', self.esc(self.txt('chipRiver', '🌊 河湾')), 'riverbank', 'small') +
          self.b('fx48GoSquare', self.esc(self.txt('chipSquare', '🎊 广场')), 'square', 'small') +
          '</div></div>';
      } catch(e){ return h; }
    };
    this.keep(wrapped, prev);
    wrapped._fx48Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },
  patchMap(){
    const F = (typeof FX29 !== 'undefined' && FX29) ? FX29 : null;
    if (!F || typeof F.mapEntries !== 'function' || F.mapEntries._fx48Wrapped) return false;
    const self = this, R = this.R(), prev = F.mapEntries, orig = prev.bind(F);
    const wrapped = function(){
      const list = orig() || [];
      const add = [
        { scene:R.RIVER,  label:self.txt('mapRiver', '河湾石阶'),  em:'🌊',
          desc:self.txt('mapRiverDesc', ''),  keys:['河湾','石阶','翻石','水势','溪螺','河灯'] },
        { scene:R.SQUARE, label:self.txt('mapSquare', '镇口广场'), em:'🎊',
          desc:self.txt('mapSquareDesc', ''), keys:['广场','节庆','过节','花舞','丰收祭','星夜','灯谜','岁时'] }
      ];
      add.forEach(x => {
        if (!list.some(e => e && String(e.scene) === x.scene)){
          x.sub = '';
          list.push(x);
        }
      });
      return list;
    };
    this.keep(wrapped, prev);
    wrapped._fx48Wrapped = true;
    F.mapEntries = wrapped;
    return true;
  },

  boot(){
    try { const R = this.R(); if (R) R.install(); } catch(e){ console.warn('[ui48 install]', e); }
    try { this.patchScene(); } catch(e){ console.warn('[ui48 scene]', e); }
    try { this.patchBar(); } catch(e){ console.warn('[ui48 bar]', e); }
    try { this.patchUnlock(); } catch(e){ console.warn('[ui48 unlock]', e); }
    try { this.patchActions(); } catch(e){ console.warn('[ui48 acts]', e); }
    try { this.patchTown(); } catch(e){ console.warn('[ui48 town]', e); }
    try { this.patchMap(); } catch(e){ console.warn('[ui48 map]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.UI48 = UI48;
try { UI48.boot(); } catch(e){ console.warn('[ui48 boot]', e); }
