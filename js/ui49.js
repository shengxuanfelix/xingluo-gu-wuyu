/* =========================================================
   ui49.js —— FX4.9「夜谈与后台」界面层
   自带轻量播片（JS 逐字，不用 CSS 动画），两处卡片注入，五个动作。
   不改旧文件，不包 renderScene / renderWorld。
   加载顺序：ui48.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI49 = {
  F(){ return (typeof globalThis !== 'undefined' && globalThis.FX49) ? globalThis.FX49 :
              (typeof FX49 !== 'undefined' ? FX49 : null); },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  },
  txt(k, d){ const F = this.F(); return F ? F.txt(k, d) : (d || ''); },
  clean(id){ return String(id == null ? '' : id).replace(/^n:/, ''); },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  b(act, label, id, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="n:' + this.esc(id) + '"' : '') + '>' +
      this.esc(label) + '</button>';
  },

  /* ---------------- 场景里的卡片 ---------------- */
  cardHTML(chain){
    const F = this.F(); if (!F) return '';
    const key = chain === 'nanami' ? 'netTitle'
              : chain === 'tianyi' ? 'theatreTitle' : 'stageTitle';
    const sub = chain === 'nanami' ? 'netSub'
              : chain === 'tianyi' ? 'theatreSub' : 'stageSub';
    const c = F.next(chain);
    const read = F.readList(chain);
    const echo = F.echo(chain);
    const spent = F.spentToday(chain);
    let h = '<div class="card fx49-card fx49-' + chain + '">';
    h += '<div class="card-t">' + this.esc(this.txt(key, '')) + '</div>';
    h += '<div class="fx49-sub">' + this.esc(this.txt(sub, '')) + '</div>';
    if (echo){
      h += '<div class="fx49-echo"><span>' + this.esc(this.txt('echoTitle', '')) + '</span>' +
        this.esc(echo) + '</div>';
    }
    if (read.length){
      h += '<div class="fx49-list">' + read.map(x =>
        '<button class="fx49-read" data-act="fx49Again" data-id="n:' + this.esc(x.id) + '">' +
        this.esc(x.title) + '</button>').join('') + '</div>';
    }
    if (c && F.reachable(c) && !spent){
      h += '<div class="fx49-next">' + this.b('fx49Open', this.txt('next', ''), c.id, 'gold') +
        '<span>' + this.esc(c.title) + '</span></div>';
    } else if (c){
      h += '<div class="fx49-later">' +
        this.esc(spent ? this.txt('later', '') : this.txt('need', '')) + '</div>';
    } else {
      h += '<div class="fx49-later">' + this.esc(this.txt('noMore', '')) + '</div>';
    }
    if (chain === 'nanami'){
      const line = F.streetLine();
      if (line) h += '<div class="fx49-street"><span>' +
        this.esc(this.txt('streetTitle', '')) + '</span>' + this.esc(line) + '</div>';
    }
    h += '</div>';
    return h;
  },

  patchNetcafe(){
    const U38 = (typeof globalThis !== 'undefined') ? globalThis.UI38 : null;
    if (!U38 || typeof U38.netcafeHTML !== 'function' || U38.netcafeHTML._fx49Wrapped) return false;
    const self = this, prev = U38.netcafeHTML;
    const wrapped = function(){ return prev.call(this) + self.cardHTML('nanami'); };
    self.keep(wrapped, prev);
    wrapped._fx49Wrapped = true;
    U38.netcafeHTML = wrapped;
    return true;
  },
  patchTheatre(){
    const U = this.U();
    if (!U || !U.sceneRenderers || typeof U.sceneRenderers.theatre !== 'function') return false;
    if (U.sceneRenderers.theatre._fx49Wrapped) return false;
    const self = this, prev = U.sceneRenderers.theatre;
    const wrapped = function(){
      let base = '';
      try { base = prev(); } catch(e){}
      return base + self.cardHTML('tianyi') + self.cardHTML('theatre');
    };
    self.keep(wrapped, prev);
    wrapped._fx49Wrapped = true;
    U.sceneRenderers.theatre = wrapped;
    return true;
  },

  /* ---------------- 播片 ---------------- */
  ptFor(chain, b){
    const D = this.D(), m = (D && D.FX49_PORTRAITS) || {};
    const w = String((b && b.w) || '');
    if (!w || w === '日向') return '';
    let k = w;
    if (w === '七海'){
      const mood = String((b && b.m) || '');
      if (mood === 'shy' || mood === 'soft') k = '七海_shy';
      else if (mood === 'hood' || mood === 'think') k = '七海_hood';
    }
    return m[k] ? 'assets/portraits/' + m[k] : '';
  },
  whoName(w){
    const D = this.D(), t = (D && D.FX49_WHO) || {};
    return t[w] || w || '';
  },
  mount(r){
    const old = document.getElementById('fx49Cine');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const host = document.getElementById('app') || document.body;
    const html = '<div class="fx49-cine" id="fx49Cine" data-act="fx49Next">' +
      '<div class="fx49-top"><span>' + this.esc(r.tag || '') + '</span>' +
        '<button class="fx49-fold" data-act="fx49Fold">' + this.esc(this.txt('fold', '')) +
        '</button></div>' +
      '<div class="fx49-stage">' +
        '<img class="fx49-pt" alt="" src="" />' +
        '<div class="fx49-who"></div>' +
      '</div>' +
      '<div class="fx49-box">' +
        '<div class="fx49-txt" id="fx49Txt"></div>' +
        '<div class="fx49-tip">' + this.esc(this.txt('tip', '')) + '</div>' +
        '<div class="fx49-choices" id="fx49Choices"></div>' +
      '</div></div>';
    host.insertAdjacentHTML('beforeend', html);
    return true;
  },
  open(id, replay){
    const F = this.F(); if (!F) return false;
    const r = F.begin(this.clean(id), !!replay);
    if (!r.ok){ this.toast(r.msg || ''); return false; }
    this._reading = r;
    this._beats = r.beats.slice();
    this._idx = -1;
    this._picked = false;
    this._choiceShown = false;
    this._tw = null;
    this.mount(r);
    this.nextBeat();
    return true;
  },
  nextBeat(){
    const el = document.getElementById('fx49Txt');
    if (this._tw && el){
      clearInterval(this._tw); this._tw = null;
      el.textContent = el.getAttribute('data-full') || '';
      return true;
    }
    const beats = this._beats;
    if (!Array.isArray(beats)) return this.close(false);
    this._idx++;
    if (this._idx >= beats.length){
      if (this._reading && this._reading.choice && !this._picked){
        if (!this._choiceShown){ this.showChoice(); this._choiceShown = true; }
        return true;
      }
      return this.close(true);
    }
    const b = beats[this._idx] || {};
    const root = document.getElementById('fx49Cine');
    if (!root) return false;
    const who = root.querySelector('.fx49-who');
    const pt = root.querySelector('.fx49-pt');
    const isQ = b.t === 'q' || b.t === 'big';
    if (who){
      who.textContent = isQ ? this.whoName(b.w) : '';
      who.className = 'fx49-who' + (isQ ? ' is-on' : '');
    }
    if (pt){
      const src = this.ptFor(this._reading ? this._reading.chain : '', b);
      if (src) pt.src = src;
      pt.className = 'fx49-pt' + (isQ ? '' : ' is-dim');
    }
    if (el){
      el.className = 'fx49-txt' + (isQ ? '' : ' narr') + (b.t === 'big' ? ' big' : '');
      this.typeText(el, b.t === 'cg' ? (b.cap || '') : (b.s || ''));
    }
    return true;
  },
  typeText(el, text){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const full = String(text == null ? '' : text);
    el.setAttribute('data-full', full);
    el.textContent = '';
    if (typeof setInterval !== 'function'){ el.textContent = full; return; }
    const D = this.D();
    const speed = (D && D.FX49_CFG) ? Math.max(8, Number(D.FX49_CFG.typeSpeed) || 24) : 24;
    let i = 0;
    this._tw = setInterval(() => {
      i += 1;
      el.textContent = full.slice(0, i);
      if (i >= full.length){ clearInterval(this._tw); this._tw = null; }
    }, speed);
  },
  showChoice(){
    const box = document.getElementById('fx49Choices');
    const r = this._reading;
    if (!box || !r || !r.choice) return false;
    let h = '<div class="fx49-q">' + this.esc(r.choice.q || this.txt('choose', '')) + '</div>';
    (r.choice.opts || []).forEach(o => {
      h += '<button class="fx49-opt" data-act="fx49Pick" data-id="n:' + this.esc(o.id) + '">' +
        this.esc(o.label) + '</button>';
    });
    box.innerHTML = h;
    return true;
  },
  pick(id){
    const F = this.F(); if (!F || !this._reading) return false;
    const r = F.choose(this._reading.id, this.clean(id));
    if (!r.ok){ this.close(false); return false; }
    this._picked = true;
    this._choiceShown = false;
    const box = document.getElementById('fx49Choices');
    if (box) box.innerHTML = '';
    this._beats = r.after.slice();
    this._idx = -1;
    this.nextBeat();
    return true;
  },
  close(finished){
    if (this._tw){ clearInterval(this._tw); this._tw = null; }
    const el = document.getElementById('fx49Cine');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    const wasReplay = !!(this._reading && this._reading.replay);
    const wasNew = !!(this._reading && !this._reading.replay);
    this._reading = null; this._beats = null; this._idx = -1;
    this._picked = false; this._choiceShown = false;
    if (finished && wasNew) this.toast(this.txt('toastDone', ''));
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){
      try { U.renderWorld(true); } catch(e){}
    }
    return true;
  },
  toast(s){ try { if (typeof toast === 'function' && s) toast(s); } catch(e){} },

  installActions(){
    const U = this.U();
    if (!U || !U.actions) return false;
    const A = U.actions, self = this;
    A.fx49Open  = (id) => self.open(id, false);
    A.fx49Again = (id) => self.open(id, true);
    A.fx49Next  = () => self.nextBeat();
    A.fx49Fold  = () => self.close(false);
    A.fx49Pick  = (id) => self.pick(id);
    return true;
  },
  init(){
    const r = { netcafe:false, theatre:false, actions:false };
    try { r.netcafe = this.patchNetcafe(); } catch(e){ console.warn('[ui49 netcafe]', e); }
    try { r.theatre = this.patchTheatre(); } catch(e){ console.warn('[ui49 theatre]', e); }
    try { r.actions = this.installActions(); } catch(e){ console.warn('[ui49 acts]', e); }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI49 = UI49;
try { UI49.init(); } catch(e){ try { console.warn('[ui49 init]', e); } catch(e2){} }
