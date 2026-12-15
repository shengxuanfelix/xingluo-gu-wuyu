/* =========================================================
   ui67.js —— FX6.7 架构整合 · 演绎层单实例
   消掉 ui65 / ui66 每拍双 decorate 同一批 DOM 的问题。

   做法：保留 UI65/UI66 对象与其包装标记（历史门禁读它们），
   但把两者的 decorate 实现替换为 no-op；由本层统一做一次
   O(1) 映射 + 值比对的 decorate。视觉结果与 FX6.5/6.6 一致。
   不改 DOM 结构、不新增按钮、不碰打字机与选项逻辑。
   ========================================================= */
'use strict';

const UI67 = {
  U(){ return (typeof UI56 !== 'undefined' && UI56) ? UI56 : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  titleMap:null, nameMap:null, _lastWho:null, _lastTop:null,
  diag:{ decorates:0, writes:0, errors:0 },

  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); }
    catch(e){ this.diag.errors++; }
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

  /* 唯一的 decorate 实现：O(1) 映射 + 值比对，避免无谓写 DOM。 */
  decorate(){
    this.diag.decorates++;
    const root = document.getElementById('fx56Cine');
    if (!root){ this._lastWho = null; this._lastTop = null; return; }
    const U = this.U(), beats = U ? U._beats : null, idx = U ? U._idx : -1;
    const who = root.querySelector('.fx56-who');
    if (who){
      const b = (beats && idx >= 0) ? beats[idx] : null;
      const title = (b && b.t === 'q' && b.w) ? this.titleOf(b.w) : '';
      if (title !== this._lastWho){
        if (title) who.setAttribute('data-title', title);
        else who.removeAttribute('data-title');
        this._lastWho = title; this.diag.writes++;
      }
    }
    const top = root.querySelector('.fx56-top span');
    if (top){
      const reading = U ? U._reading : null;
      const id = reading ? reading.id : '';
      const title = id ? this.titleOf(this.nameMap[id] || '') : '';
      if (title !== this._lastTop){
        if (title) top.setAttribute('data-title', title);
        else top.removeAttribute('data-title');
        this._lastTop = title; this.diag.writes++;
      }
    }
  },

  /* 把旧层的 decorate 降级为 no-op，但保留函数对象（不删、不改包装标记）。 */
  neutralizeOld(){
    const targets = [];
    if (typeof UI65 !== 'undefined' && UI65 && typeof UI65.decorate === 'function') targets.push(['UI65', UI65]);
    if (typeof UI66 !== 'undefined' && UI66 && typeof UI66.decorate === 'function') targets.push(['UI66', UI66]);
    targets.forEach(pair => {
      try {
        if (pair[1].decorate._fx67Neutralized) return;
        const noop = function(){};
        noop._fx67Neutralized = true;
        noop._fx67Original = pair[1].decorate;
        pair[1].decorate = noop;
      } catch(e){ this.diag.errors++; }
    });
  },

  diagnostics(){
    const out = {};
    Object.keys(this.diag).forEach(k => { out[k] = this.diag[k]; });
    return out;
  },

  init(){
    const U = this.U();
    if (!U || typeof U.nextBeat !== 'function' || U.nextBeat._fx67Wrapped) return false;
    this.buildMap();
    this.neutralizeOld();
    const self = this, prev = U.nextBeat;
    const wrapped = function(){
      const r = prev.apply(U, arguments);
      try { self.decorate(); } catch(e){ self.diag.errors++; }
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx67Wrapped = true;
    U.nextBeat = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI67 = UI67;
try { UI67.init(); } catch(e){ if (typeof UI67 !== 'undefined') UI67.diag.errors++; }
