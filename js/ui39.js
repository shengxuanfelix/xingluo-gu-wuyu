/* =========================================================
   ui39.js —— FX3.9「七海千秋 · 婚后与日常」界面层
   只追加，不改 FX38 既有渲染：包一层 UI38.netcafeHTML 往后挂卡。
   播片用独立外壳 fx39Cine，不复用 closeEgg（那个会发信物）。
   加载顺序：ui38.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI39 = {
  S(){ return (typeof FX39 !== 'undefined') ? FX39 : null; },
  F(){ return (typeof FX38 !== 'undefined') ? FX38 : null; },
  C(){ return (typeof UI38 !== 'undefined') ? UI38 : null; },
  U(){ return (typeof UI !== 'undefined') ? UI : null; },
  D(){ return (typeof DATA !== 'undefined') ? DATA : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },
  b(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '"' +
      (id2 === undefined || id2 === '' ? '' : ' data-id2="' + this.esc(id2) + '"') + '>' +
      this.esc(label) + '</button>';
  },
  refresh(){ const C = this.C(); if (C && typeof C.refresh === 'function') C.refresh(); },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },

  /* ---------------- 卡片 ---------------- */

  annivHTML(){
    const S = this.S(); if (!S) return '';
    const a = S.annivDue();
    if (!a) return '';
    let h = '<div class="card fx39-anniv">';
    h += '<div class="card-t">🎂 ' + this.esc(this.txt('annivTitle', '纪念日')) +
      '<span class="fx38-tag">' + this.esc(this.fmt('annivHint', { n:S.daysIn() }, '')) + '</span></div>';
    h += '<div class="fx39-row"><b>' + this.esc(a.label || '') + '</b>' +
      '<span class="fx39-sub">入籍第 ' + S.daysIn() + ' 天</span></div>';
    h += '<div class="fx39-btns">' + this.b('fx39Anniv', this.txt('annivGo', '去看看'), a.id, '', 'gold') + '</div>';
    h += '</div>';
    return h;
  },

  eventsHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure(); if (!f) return '';
    const e = S.eventToday();
    const played = this.num(f.evPlayedDay, 0) === S.day();
    let h = '<div class="card fx39-ev">';
    h += '<div class="card-t">✨ ' + this.esc(this.txt('evTitle', '今天有件事')) +
      (e && e.icon ? '<span class="fx38-tag">' + this.esc(e.icon) + '</span>' : '') + '</div>';
    if (!e){
      h += '<div class="card-d">' + this.esc(this.txt('evEmpty', '她今天没什么特别想说的。明天再来。')) + '</div></div>';
      return h;
    }
    h += '<div class="fx39-row"><b>' + this.esc(e.label || '') + '</b>' +
      '<span class="fx39-sub">♥ +' + this.num(e.aff, 0) + '</span></div>';
    h += '<div class="fx39-btns">' +
      (played
        ? '<span class="fx39-done">✓ ' + this.esc(this.txt('evDone', '这件事过去了。')) + '</span>'
        : this.b('fx39Event', this.txt('evGo', '看看'), e.id, '', 'gold')) +
      '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('evHint', '')) + '</div>';
    h += '</div>';
    return h;
  },

  lifeHTML(){
    const S = this.S(); if (!S) return '';
    if (!S.married()) return '';
    const p = S.lifeProgress();
    const am = S.lifeToday('am'), pm = S.lifeToday('pm');
    let h = '<div class="card fx39-life">';
    h += '<div class="card-t">🏠 ' + this.esc(this.txt('lifeTitle', '过一天')) +
      '<span class="fx38-tag">' + (p.am ? '1' : '0') + '/2</span></div>';
    h += '<div class="fx39-btns">';
    h += p.am
      ? '<span class="fx39-done">✓ ' + this.esc(this.txt('lifeAm', '早上')) + '</span>'
      : this.b('fx39Life', '☀️ ' + (am ? am.label : this.txt('lifeAm', '早上')), 'am', '', 'gold');
    h += p.pm
      ? '<span class="fx39-done">✓ ' + this.esc(this.txt('lifePm', '晚上')) + '</span>'
      : this.b('fx39Life', '🌙 ' + (pm ? pm.label : this.txt('lifePm', '晚上')), 'pm', '', '');
    h += '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('lifeHint', '')) + '</div>';
    h += '</div>';
    return h;
  },

  duelHTML(){
    const S = this.S(); if (!S) return '';
    const st = S.duelState();
    const cfg = S.duelCfg();
    let h = '<div class="card fx39-duel">';
    h += '<div class="card-t">🃏 ' + this.esc(this.txt('duelTitle', '读招')) +
      (st.plays ? '<span class="fx38-tag">赢 ' + st.wins + ' / ' + st.plays + '</span>' : '') + '</div>';
    if (st.on){
      h += '<div class="fx39-duel-score">' +
        this.esc(this.fmt('duelScore', { a:st.you, b:st.her }, '')) + '</div>';
      h += '<div class="fx39-duel-moves">';
      (S.duelMoves() || []).forEach(m => {
        h += '<button class="fx39-move" data-act="fx39DuelPick" data-id="' + this.esc(m.id) + '">' +
          '<span class="fx39-move-e">' + this.esc(m.emoji || '') + '</span>' +
          '<span class="fx39-move-n">' + this.esc(m.name || '') + '</span></button>';
      });
      h += '</div>';
    } else {
      h += '<div class="fx39-btns">' + this.b('fx39Duel', this.txt('duelGo', '来一局'), '', '', 'gold') + '</div>';
    }
    h += '<div class="card-d">' + this.esc(this.txt('duelHint', '')) + '</div>';
    h += '</div>';
    return h;
  },

  /* 首屏入口条：卡片都在柜台下面，一进来先给一排小按钮，不用先滚 */
  barHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure(); if (!f) return '';
    const chips = [];
    const ev = S.eventToday();
    const played = this.num(f.evPlayedDay, 0) === S.day();
    if (ev) chips.push({ act:'fx39Event', id:ev.id, txt:'✨ ' + (ev.label || this.txt('evTitle', '')),
      on:!played });
    if (S.married()){
      const p = S.lifeProgress();
      const am = S.lifeToday('am'), pm = S.lifeToday('pm');
      if (!p.am && am) chips.push({ act:'fx39Life', id:'am', txt:'☀️ ' + (am.label || '早上'), on:true });
      if (!p.pm && pm) chips.push({ act:'fx39Life', id:'pm', txt:'🌙 ' + (pm.label || '晚上'), on:true });
    }
    const a = S.annivDue();
    if (a) chips.push({ act:'fx39Anniv', id:a.id, txt:'🎂 ' + (a.label || ''), on:true });
    chips.push({ act:'fx39Duel', id:'', txt:'🃏 ' + (this.txt('duelTitle', '读招')), on:true });
    if (!chips.length) return '';
    let h = '<div class="fx39-bar">';
    chips.forEach(c => {
      h += '<button class="fx39-chip' + (c.on ? '' : ' is-off') + '" data-act="' +
        this.esc(c.act) + '" data-id="' + this.esc(c.id) + '">' + this.esc(c.txt) + '</button>';
    });
    h += '</div>';
    return h;
  },

  patchCounter(){
    const C = this.C();
    if (!C || typeof C.counterHTML !== 'function') return false;
    if (C.counterHTML._fx39Wrapped) return true;
    const self = this;
    const prev = C.counterHTML, orig = prev.bind(C);
    const wrapped = function(){
      const base = orig();
      let extra = '';
      try { extra = self.barHTML(); } catch(e){}
      return base + extra;
    };
    wrapped._fx39Wrapped = true;
    C.counterHTML = wrapped;
    return true;
  },

  /* ---------------- 播片外壳 ---------------- */
  play(o){
    const old = document.getElementById('fx39Cine');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    this._beats = (o && o.beats) || [];
    this._idx = -1;
    this._mood = 'calm';
    this._cg = (o && o.cg) || '';
    this._onDone = (o && o.onDone) || null;
    if (!this._beats.length){ if (this._onDone) this._onDone(); return false; }
    const host = document.getElementById('app') || document.body;
    const html = '<div class="fx38-cine fx39-cine" id="fx39Cine" data-act="fx39CineNext">' +
      '<div class="fx38-cine-top"><span>' + this.esc((o && o.tag) || '') + '</span>' +
        '<button class="btn-s fx38-cine-skip" data-act="fx39CineSkip">' +
        this.esc(this.txt('skip', '跳过')) + '</button></div>' +
      '<div class="fx38-cine-stage">' +
        '<img class="fx38-cine-pt" alt="七海千秋" src="assets/portraits/chiaki_cine.png" />' +
      '</div>' +
      '<div class="fx38-cine-cg"><img alt="CG" src="" /></div>' +
      '<div class="fx38-cine-box">' +
        '<div class="fx38-cine-who"></div>' +
        '<div class="fx38-cine-txt" id="fx39CineTxt"></div>' +
        '<div class="fx38-cine-tip">' + this.esc(this.txt('eggContinue', '点一下继续')) + '</div>' +
      '</div></div>';
    host.insertAdjacentHTML('beforeend', html);
    this.next();
    return true;
  },
  cineSrc(mood){
    const D = this.D() || {};
    const map = D.FX38_PORTRAIT || {};
    const id = map[mood] || map.calm || 'chiaki';
    return 'assets/portraits/' + id + '_cine.png';
  },
  next(){
    const beats = this._beats;
    if (!beats) return false;
    const el = document.getElementById('fx39CineTxt');
    if (this._tw && el){
      clearInterval(this._tw); this._tw = null;
      el.textContent = el.getAttribute('data-full') || '';
      return true;
    }
    this._idx++;
    if (this._idx >= beats.length) return this.close(true);
    const b = beats[this._idx] || {};
    const root = document.getElementById('fx39Cine');
    if (!root) return false;
    const stage = root.querySelector('.fx38-cine-stage');
    const cg = root.querySelector('.fx38-cine-cg');
    const pt = root.querySelector('.fx38-cine-pt');
    const who = root.querySelector('.fx38-cine-who');
    const isCG = b.t === 'cg';
    const isBig = b.t === 'big';
    const name = String(b.w || '');
    if (b.m) this._mood = b.m;
    if (cg) cg.style.display = isCG ? 'flex' : 'none';
    if (stage){
      stage.style.display = isCG ? 'none' : 'flex';
      stage.className = 'fx38-cine-stage' + ((b.t === 'n' || isBig) ? ' dim' : '');
    }
    if (isCG && cg){
      const im = cg.querySelector('img');
      if (im && this._cg) im.src = this._cg;
    }
    if (pt){
      pt.style.display = 'block';
      pt.src = this.cineSrc(this._mood);
    }
    if (who){
      who.textContent = (b.t === 'q' || isBig) ? (name === '七海' ? '七海千秋' : name) : '';
      who.style.display = (b.t === 'q' || isBig) ? 'block' : 'none';
    }
    if (el){
      el.className = 'fx38-cine-txt' + (b.t === 'n' ? ' narr' : '') +
        (isCG ? ' cap' : '') + (isBig ? ' big' : '');
      this.typeText(el, isCG ? (b.cap || '') : (b.s || ''));
    }
    return true;
  },
  typeText(el, text){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const full = String(text || '');
    el.setAttribute('data-full', full);
    el.textContent = '';
    if (typeof setInterval !== 'function'){ el.textContent = full; return; }
    let i = 0;
    this._tw = setInterval(() => {
      i += 1;
      el.textContent = full.slice(0, i);
      if (i >= full.length){ clearInterval(this._tw); this._tw = null; }
    }, 26);
  },
  close(finished){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const el = document.getElementById('fx39Cine');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    this._beats = null; this._idx = 0;
    const cb = this._onDone; this._onDone = null;
    if (finished && cb){ try { cb(); } catch(e){} }
    this.refresh();
    return true;
  },

  /* ---------------- 挂载 ---------------- */
  patchNetcafe(){
    const C = this.C();
    if (!C || typeof C.netcafeHTML !== 'function') return false;
    if (C.netcafeHTML._fx39Wrapped) return true;
    const self = this;
    const prev = C.netcafeHTML, orig = prev.bind(C);
    const wrapped = function(){
      const base = orig();
      let extra = '';
      try { extra = self.annivHTML() + self.eventsHTML() + self.lifeHTML() + self.duelHTML(); } catch(e){}
      return base + extra;
    };
    if (typeof C._keep === 'function') C._keep(wrapped, prev);
    else wrapped._fx38Wrapped = C.netcafeHTML._fx38Wrapped;
    wrapped._fx39Wrapped = true;
    C.netcafeHTML = wrapped;
    return true;
  },

  installActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this;
    const A = U.actions;
    if (A.fx39Event && A.fx39Event._fx39) return true;

    A.fx39Event = (id) => {
      const S = self.S(); if (!S) return false;
      const r = S.openEvent(id || '');
      if (!r.ok){ if (r.msg) self.toast(r.msg); self.refresh(); return false; }
      self.play({
        beats:r.script, tag:r.label, cg:'assets/portraits/chiaki_hug.jpg',
        onDone: () => { if (r.aff) self.toast(self.txt('evAff', '') ? self.fmt('evAff', { n:r.aff }, '') : ''); }
      });
      return true;
    };
    A.fx39Event._fx39 = true;

    A.fx39Life = (id) => {
      const S = self.S(); if (!S) return false;
      const slot = String(id || 'am');
      const r = S.openLife(slot);
      if (!r.ok){ if (r.msg) self.toast(r.msg); self.refresh(); return false; }
      self.play({
        beats:r.script, tag:(slot === 'am' ? '☀️ ' : '🌙 ') + (r.label || ''),
        cg:'assets/portraits/chiaki_hug.jpg',
        onDone: () => { if (r.aff) self.toast(self.fmt('lifeAff', { n:r.aff }, '')); }
      });
      return true;
    };
    A.fx39Life._fx39 = true;

    A.fx39Anniv = (id) => {
      const S = self.S(); if (!S) return false;
      const r = S.openAnniv(id || '');
      if (!r.ok){ if (r.msg) self.toast(r.msg); self.refresh(); return false; }
      self.play({
        beats:r.script, tag:'🎂 ' + (r.label || ''), cg:'assets/portraits/chiaki_wedding.jpg',
        onDone: () => { if (r.aff) self.toast(self.fmt('evAff', { n:r.aff }, '')); }
      });
      return true;
    };
    A.fx39Anniv._fx39 = true;

    A.fx39Duel = () => {
      const S = self.S(); if (!S) return false;
      const r = S.duelStart();
      if (!r.ok) return false;
      self.play({ beats:r.script, tag:'🃏 ' + self.txt('duelTitle', '读招'), cg:'' });
      return true;
    };
    A.fx39Duel._fx39 = true;

    A.fx39DuelPick = (id) => {
      const S = self.S(); if (!S) return false;
      const r = S.duelPick(String(id || ''));
      if (!r.ok) return false;
      const tagY = self.esc(r.you), tagH = self.esc(r.her);
      const head = {
        t:'n',
        s:'你出「' + self.moveName(r.you) + '」，她出「' + self.moveName(r.her) + '」。' +
          (r.r > 0 ? '这一手你赢了。' : (r.r < 0 ? '这一手她赢了。' : '撞在一起，平。'))
      };
      const beats = [head];
      if (r.done){
        if (r.win) self.toast(self.txt('duelWin', ''));
        else if (r.you === r.her) self.toast(self.txt('duelTie', ''));
        else self.toast(self.txt('duelLose', ''));
        (r.tail || []).forEach(b => beats.push(b));
      }
      self.play({ beats:beats, tag:'🃏 ' + self.fmt('duelRound', { n:r.round }, ''), cg:'' });
      return true;
    };
    A.fx39DuelPick._fx39 = true;

    A.fx39CineNext = () => { self.next(); return true; };
    A.fx39CineNext._fx39 = true;
    A.fx39CineSkip = () => { self.close(true); return true; };
    A.fx39CineSkip._fx39 = true;
    return true;
  },

  moveName(id){
    const S = this.S();
    const m = S ? S.duelMove(id) : null;
    return m ? String(m.name || id) : String(id);
  },

  init(){
    this.patchCounter();
    this.patchNetcafe();
    this.installActions();
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI39 = UI39;

try { UI39.init(); } catch(e){ try { console.error('[ui39 init]', e); } catch(e2){} }
