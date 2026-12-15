/* =========================================================
   ui66.js —— FX6.6 希望峰演绎增强（重构版）
   台词行的说话人后显示「超高校级的 XX」，旁白行不显示。
   相对 FX6.5 的改进：
   - 说话人→称号映射在 init 时预计算一次，播片中 O(1) 命中，
     不再每拍线性遍历 16 人名册。
   - DOM 写入前比对当前值，避免每拍重复 setAttribute 触发重排。
   - 段标题的称号只在开播时写一次，不随每拍刷新。
   不改 DOM 结构、不新增按钮、不碰打字机与选项逻辑。
   ========================================================= */
'use strict';

const UI66 = {
  U(){ return (typeof UI56 !== 'undefined' && UI56) ? UI56 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  titleMap:null, nameMap:null, _lastWho:null, _lastTop:null,
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  buildMap(){
    if (this.titleMap) return;
    const D = this.D();
    const roster = (D && Array.isArray(D.FX56_ROSTER)) ? D.FX56_ROSTER : [];
    const t = {}, n = {};
    roster.forEach(r => {
      if (!r || !r.name) return;
      n[String(r.id)] = r.name;
      const raw = String(r.title || '');
      const title = raw.indexOf('超高校级') === 0 ? raw : ('超高校级的' + raw);
      /* 全名与姓氏前两字都映射，覆盖剧本里的简称说话人。 */
      t[r.name] = title;
      const short = r.name.slice(0, 2);
      if (!t[short]) t[short] = title;
    });
    this.titleMap = t; this.nameMap = n;
  },
  titleOf(w){
    this.buildMap();
    const name = String(w == null ? '' : w);
    if (this.titleMap[name]) return this.titleMap[name];
    for (const k in this.titleMap){ if (name.indexOf(k) >= 0) return this.titleMap[k]; }
    return '';
  },

  decorate(){
    const root = document.getElementById('fx56Cine');
    if (!root) { this._lastWho = null; this._lastTop = null; return; }
    const who = root.querySelector('.fx56-who');
    if (who){
      const U = this.U(), beats = U ? U._beats : null, idx = U ? U._idx : -1;
      const b = (beats && idx >= 0) ? beats[idx] : null;
      const title = (b && b.t === 'q' && b.w) ? this.titleOf(b.w) : '';
      if (title !== this._lastWho){
        if (title) who.setAttribute('data-title', title);
        else who.removeAttribute('data-title');
        this._lastWho = title;
      }
    }
    const top = root.querySelector('.fx56-top span');
    if (top){
      const U = this.U(), reading = U ? U._reading : null;
      const id = reading ? reading.id : '';
      const title = id ? this.titleOf(this.nameMap[id] || '') : '';
      if (title !== this._lastTop){
        if (title) top.setAttribute('data-title', title);
        else top.removeAttribute('data-title');
        this._lastTop = title;
      }
    }
  },

  init(){
    const U = this.U();
    if (!U || typeof U.nextBeat !== 'function' || U.nextBeat._fx66Wrapped) return false;
    this.buildMap();
    const self = this, prev = U.nextBeat;
    const wrapped = function(){
      const r = prev.apply(U, arguments);
      try { self.decorate(); } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx66Wrapped = true;
    U.nextBeat = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI66 = UI66;
try { UI66.init(); } catch(e){}
