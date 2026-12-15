/* =========================================================
   ui63.js —— FX6.3 Lab 立绘匹配勘误
   修真由理 / 桶子 / 红莉栖立绘在对话中不显示：
   旧 ptFor 只按 name 前两字（姓）匹配说话人，剧本却用「名 / 昵称」,
   只有冈部（w='冈部'）命中。这里用显式别名表精确匹配，覆盖 4 名 LabMem。
   只包装冷路径 UI57.ptFor，继承 _fx* 标记；不改剧本、规则与硬断言表。
   ========================================================= */
'use strict';

const UI63 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  wrap(obj, name, fn){
    if (!obj || typeof obj[name] !== 'function' || obj[name]._fx63Wrapped) return false;
    const prev = obj[name];
    const w = fn(prev);
    if (typeof w !== 'function') return false;
    this.keep(w, prev);
    w._fx63Wrapped = true;
    obj[name] = w;
    return true;
  },

  /* 说话人 → roster id。先查显式别名表（精确相等），再兜底姓/全名。 */
  speakerId(w){
    const s = String(w == null ? '' : w).trim();
    if (!s) return '';
    const D = this.D();
    const roster = (D && Array.isArray(D.FX57_ROSTER)) ? D.FX57_ROSTER : [];
    const aliasMap = (D && D.FX63_SPEAKER_ALIAS) || {};
    for (let i = 0; i < roster.length; i++){
      const r = roster[i];
      if (!r || !r.hasArt) continue;
      const list = aliasMap[r.id] || [];
      for (let j = 0; j < list.length; j++){
        if (s === String(list[j])) return r.id;
      }
    }
    /* 兜底：原行为兼容（姓前两字 / 全名相等）。 */
    for (let i = 0; i < roster.length; i++){
      const r = roster[i];
      if (!r || !r.name) continue;
      if (s === r.name || s.indexOf(String(r.name).slice(0, 2)) >= 0) return r.id;
    }
    return '';
  },

  patchPortrait(){
    const U = (typeof UI57 !== 'undefined') ? UI57 : null;
    if (!U) return false;
    const self = this;
    return this.wrap(U, 'ptFor', function(prev){
      return function(id, b){
        const w = String((b && b.w) || '');
        if (!w) return '';                       /* 旁白不切立绘，保留上一张 */
        const D = self.D();
        if (!D || !D.FX57_PORTRAIT) return '';
        const sid = self.speakerId(w);
        if (sid) return D.FX57_PORTRAIT.src(sid);
        /* 未命中任何角色时回退原逻辑，保持历史行为不变。 */
        return prev.call(U, id, b);
      };
    });
  },

  init(){
    if (this._init) return this._init;
    const r = {};
    try { r.portrait = !!this.patchPortrait(); } catch(e){ r.portrait = false; }
    this._init = r;
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI63 = UI63;
try { UI63.init(); } catch(e){}
