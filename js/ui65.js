/* =========================================================
   ui65.js —— FX6.5 希望峰演绎增强
   在播片台词行的说话人后补一行小字「超高校级的 XX」，
   让才能标签在演绎中可见，贴合弹丸论破的世界观内核。
   旁白行不显示。不改 DOM 结构、不新增按钮、不碰打字机与选项。
   包装 UI56.nextBeat，用 keep 继承，_fx65Wrapped 防重复。
   ========================================================= */
'use strict';

const UI65 = {
  U(){ return (typeof UI56 !== 'undefined' && UI56) ? UI56 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  F(){ return (typeof FX56 !== 'undefined' && FX56) ? FX56 : null; },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c])); },

  /* 按说话人短名找 roster 里的才能称号。w 可能是全名或短名。 */
  titleOf(w){
    const D = this.D(), F = this.F();
    if (!D || !F) return '';
    const name = String(w == null ? '' : w);
    const roster = (typeof D.FX56_ROSTER === 'object' && D.FX56_ROSTER) ? D.FX56_ROSTER : [];
    const r = roster.find(x => x && x.name && (name === x.name || name.indexOf(x.name.slice(0,2)) >= 0));
    if (!r || !r.title) return '';
    return String(r.title).indexOf('超高校级') === 0 ? r.title : ('超高校级的' + r.title);
  },

  /* 每拍推进后，把才能标签写进说话人行的 data 属性；
     真正的显示交给 style65.css 的 ::after，避免改 DOM 结构。 */
  decorate(){
    const root = document.getElementById('fx56Cine');
    if (!root) return;
    const who = root.querySelector('.fx56-who');
    if (!who) return;
    const reading = this.U() ? this.U()._reading : null;
    const beats = this.U() ? this.U()._beats : null;
    const idx = this.U() ? this.U()._idx : -1;
    const b = (beats && idx >= 0) ? beats[idx] : null;
    if (b && b.t === 'q' && b.w){
      who.setAttribute('data-title', this.titleOf(b.w));
    } else {
      who.removeAttribute('data-title');
    }
    /* 播片段的 label 也带才能标签，点明「这一页写的是谁的才能」。 */
    const top = root.querySelector('.fx56-top span');
    if (top && reading){
      const title = this.titleOf(reading.id ? this.nameOf(reading.id) : '');
      if (title) top.setAttribute('data-title', title);
      else top.removeAttribute('data-title');
    }
  },
  nameOf(id){
    const D = this.D();
    const r = (D && Array.isArray(D.FX56_ROSTER)) ? D.FX56_ROSTER.find(x => x && x.id === id) : null;
    return r ? r.name : '';
  },

  init(){
    const U = this.U();
    if (!U || typeof U.nextBeat !== 'function' || U.nextBeat._fx65Wrapped) return false;
    const self = this, prev = U.nextBeat;
    const wrapped = function(){
      const r = prev.apply(U, arguments);
      try { self.decorate(); } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx65Wrapped = true;
    U.nextBeat = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI65 = UI65;
try { UI65.init(); } catch(e){}
