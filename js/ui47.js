/* =========================================================
   ui47.js —— FX4.7「兑换回执」界面层
   两件事：
   1) whyLine 补上 'done' 的回执，玩家点了不会什么都不说
   2) 已经换过的那几样，在页子上直接写明，不再摆一个能点的按钮
   只包装 UI46 的两个方法，不改旧文件、不挂新按钮。
   加载顺序：ui46.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI47 = {
  R(){ return (typeof FX47 !== 'undefined' && FX47) ? FX47 : ((typeof window !== 'undefined') ? window.FX47 : null); },
  U(){ return (typeof UI46 !== 'undefined' && UI46) ? UI46 : ((typeof window !== 'undefined') ? window.UI46 : null); },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx47Wrapped') dst[k] = src[k]; }) ; } catch(e){}
    return dst;
  },
  esc(s){
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  },

  patchWhy(){
    const U = this.U();
    if (!U || typeof U.whyLine !== 'function' || U.whyLine._fx47Wrapped) return false;
    const self = this, prev = U.whyLine;
    const wrapped = function(r){
      if (r && r.why === 'done'){
        const k = r.kind === 'theme' ? 'boothDoneTheme'
                : r.kind === 'replay' ? 'boothDoneReplay' : 'boothDoneNote';
        const t = this.txt(k, '');
        return t || '今晚换过了。';
      }
      if (r && r.why === 'bad') return this.txt('boothBadKind', '没这一样。');
      return prev.call(this, r);
    };
    this.keep(wrapped, prev);
    wrapped._fx47Wrapped = true;
    U.whyLine = wrapped;
    return true;
  },

  /* 已换过的项：把那颗按钮换成一行说明。
     只认 UI46.b() 生成的固定形状，匹配不到就原样留着，不冒险改别的。 */
  patchBooth(){
    const U = this.U();
    if (!U || typeof U.boothHTML !== 'function' || U.boothHTML._fx47Wrapped) return false;
    const self = this, prev = U.boothHTML;
    const wrapped = function(){
      let h = prev.call(this);
      try {
        const R = (typeof FX46 !== 'undefined' && FX46) ? FX46 : null;
        const F = self.R();
        if (!R || !F || typeof h !== 'string') return h;
        const f = R.ensure(); if (!f) return h;
        const map = {
          note:   F.boothDone('note', f)   ? 'boothDoneNote'   : '',
          theme:  F.boothDone('theme', f)  ? 'boothDoneTheme'  : '',
          replay: F.boothDone('replay', f) ? 'boothDoneReplay' : ''
        };
        Object.keys(map).forEach(k => {
          if (!map[k]) return;
          const re = new RegExp('<button[^>]*data-act="fx46Redeem"[^>]*data-id="f:' + k +
                                '"[^>]*>[^<]*</button>');
          const label = self.esc(this.txt(map[k], '今晚换过了。'));
          h = h.replace(re, '<span class="fx47-done">' + label + '</span>');
        });
      } catch(e){ /* 渲染不容许因为一行说明断掉 */ }
      return h;
    };
    this.keep(wrapped, prev);
    wrapped._fx47Wrapped = true;
    U.boothHTML = wrapped;
    return true;
  },

  boot(){
    try { const F = this.R(); if (F) F.install(); } catch(e){ console.warn('[ui47 install]', e); }
    try { this.patchWhy(); } catch(e){ console.warn('[ui47 why]', e); }
    try { this.patchBooth(); } catch(e){ console.warn('[ui47 booth]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.UI47 = UI47;
try { UI47.boot(); } catch(e){ console.warn('[ui47 boot]', e); }
