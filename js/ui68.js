/* =========================================================
   ui68.js —— FX6.8 演绎增强：情绪氛围层
   把剧本文本里已有的 m（情绪）字段从死数据变成可见表演。
   希望峰目录只有 16 张基础立绘、无差分素材，所以不换图，
   改为把当前拍的 m/t 写进播片根节点属性，交给 style68.css
   做纯静态的氛围修饰（字幕色/引号/说话人标记）。

   安全约束：
   - 放在 ui67 之后，只做只读映射 + 写属性，不碰打字机/选项/称号。
   - 按 _idx 变化触发，避开「连点显示全文」那次早退（idx 不变）。
   - keep 继承 _fx 标记，_fx68Wrapped 幂等；挂 close 清自身状态。
   ========================================================= */
'use strict';

const UI68 = {
  U(){ return (typeof UI56 !== 'undefined' && UI56) ? UI56 : null; },
  _lastIdx:-1, _lastMood:'', _lastKind:'',
  diag:{ beats:0, writes:0, errors:0 },
  MOODS:{ calm:1, soft:1, shy:1, think:1 },

  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); }
    catch(e){ this.diag.errors++; }
    return dst;
  },

  /* 推进到新拍后，把情绪与台词类型写进播片根节点。 */
  decorate(){
    const U = this.U();
    const idx = U ? U._idx : -1;
    if (!isFinite(idx) || idx < 0) return;
    if (idx === this._lastIdx) return; /* 显示全文那次早退：idx 未变，不重复写 */
    this._lastIdx = idx;
    this.diag.beats++;
    const root = document.getElementById('fx56Cine');
    if (!root) return;
    const U2 = this.U(), beats = U2 ? U2._beats : null;
    const b = (beats && idx >= 0) ? beats[idx] : null;
    const mood = (b && this.MOODS[b.m]) ? b.m : '';
    const kind = (b && b.t === 'q') ? 'q' : 'n';
    if (mood !== this._lastMood){
      if (mood) root.setAttribute('data-mood', mood);
      else root.removeAttribute('data-mood');
      this._lastMood = mood; this.diag.writes++;
    }
    if (kind !== this._lastKind){
      root.setAttribute('data-kind', kind);
      this._lastKind = kind; this.diag.writes++;
    }
  },

  reset(){
    this._lastIdx = -1; this._lastMood = ''; this._lastKind = '';
  },

  diagnostics(){
    const o = {}; Object.keys(this.diag).forEach(k => { o[k] = this.diag[k]; }); return o;
  },

  init(){
    const U = this.U();
    if (!U || typeof U.nextBeat !== 'function' || U.nextBeat._fx68Wrapped) return false;
    const self = this;

    /* 包装 nextBeat：原函数推进后读新 idx 写属性。 */
    const prevBeat = U.nextBeat;
    const beat = function(){
      const r = prevBeat.apply(U, arguments);
      try { self.decorate(); } catch(e){ self.diag.errors++; }
      return r;
    };
    this.keep(beat, prevBeat);
    beat._fx68Wrapped = true;
    U.nextBeat = beat;

    /* 包装 open：每次开播重置状态（重读/切段都走 open）。 */
    if (typeof U.open === 'function' && !U.open._fx68OpenWrapped){
      const prevOpen = U.open;
      const opened = function(){
        self.reset();
        return prevOpen.apply(U, arguments);
      };
      this.keep(opened, prevOpen);
      opened._fx68OpenWrapped = true;
      U.open = opened;
    }

    /* 包装 close：清自身状态，避免残留到下一次播片。 */
    if (typeof U.close === 'function' && !U.close._fx68CloseWrapped){
      const prevClose = U.close;
      const closed = function(){
        const r = prevClose.apply(U, arguments);
        self.reset();
        return r;
      };
      this.keep(closed, prevClose);
      closed._fx68CloseWrapped = true;
      U.close = closed;
    }
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI68 = UI68;
try { UI68.init(); } catch(e){ if (typeof UI68 !== 'undefined') UI68.diag.errors++; }
