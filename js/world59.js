/* =========================================================
   world59.js —— FX5.9 希望峰 / Lab 脏档 seen 自愈
   根因：world56 / world57 的 ensure() 只检查 seen 是数组，
   不清非法元素与重复项；UI 用 seen.length 显示进度，
   脏档里数字、null、空串、重复 id 都被算作已看过。
   修法：在源头归一 seen 为「当前剧本合法 id 的唯一字符串数组」。
   只包装 ensure 冷路径，不碰 choose / settle / rollDay 热路径。
   ========================================================= */
'use strict';

const FX59 = {
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  cleanSeen(mod){
    const prev = mod && mod.ensure;
    if (!prev || prev._fx59Wrapped) return false;
    const wrapped = function(){
      const f = prev.call(mod);
      if (f && f.people && typeof mod.story === 'function'){
        Object.keys(f.people).forEach(id => {
          const p = f.people[id];
          if (!p || typeof p !== 'object') return;
          const seq = mod.story(id);
          const valid = Array.isArray(seq) ? seq.map(s => String(s.id)) : [];
          const clean = [];
          if (Array.isArray(p.seen)){
            p.seen.forEach(x => {
              const k = String(x == null ? '' : x);
              if (valid.indexOf(k) >= 0 && clean.indexOf(k) < 0) clean.push(k);
            });
          }
          p.seen = clean;
        });
      }
      return f;
    };
    this.keep(wrapped, prev);
    wrapped._fx59Wrapped = true;
    mod.ensure = wrapped;
    return true;
  },
  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.hopepeak = this.cleanSeen(typeof FX56 !== 'undefined' ? FX56 : null); } catch(e){ r.hopepeak = false; }
    try { r.lab = this.cleanSeen(typeof FX57 !== 'undefined' ? FX57 : null); } catch(e){ r.lab = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX59 = FX59;
try { FX59.init(); } catch(e){}
