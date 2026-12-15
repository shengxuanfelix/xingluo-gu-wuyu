/* =========================================================
   world66.js —— FX6.6 希望峰剧情深度扩展 · 规则包装（重构版）
   取代 FX6.5 的逐拍 patch + 插拍双机制。
   DATA.FX66_STORY 按「段 id」给出完整段对象，本层整段覆盖旧剧本。
   不再有拍号定位、死 key、插拍漂移三类问题。

   安全约束：
   1) 段数 / 段顺序 / need / aff / ending / 选项 id 与旧剧本逐项一致；
      任一不符，该角色整段回退旧剧本，绝不改结构、绝不发资源。
   2) 只覆盖 DATA.FX66_STORY 里显式列出的段，其余沿用旧剧本。
   3) 不改 begin / choose / settle / nextScene；金币守恒交给 FX56。
   ========================================================= */
'use strict';

const FX66 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cache:{},
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 单段结构签名：只锁结构契约字段，不锁拍数。
     段级定义允许增拍（这才是剧情扩展），故 beats 长度不参与比对；
     拍数下限由 textOK + 旧剧本基线在门禁里校验。 */
  sig(sc){
    if (!sc || typeof sc !== 'object') return '';
    const opts = (sc.choice && Array.isArray(sc.choice.opts)) ? sc.choice.opts : [];
    return [ String(sc.id), Number(sc.need), Number(sc.aff), !!sc.ending,
      opts.length, opts.map(o => String(o && o.id)).join('|')
    ].join('#');
  },

  /* 文本合法性：beats / after 的 t 只能是 n|q，q 必须有 w，s 非空字串。 */
  textOK(sc){
    const okBeat = b => b && (b.t === 'n' || b.t === 'q') &&
      typeof b.s === 'string' && b.s.length > 0 && (b.t !== 'q' || (typeof b.w === 'string' && b.w));
    if (!Array.isArray(sc.beats) || !sc.beats.every(okBeat)) return false;
    if (sc.choice){
      if (!Array.isArray(sc.choice.opts)) return false;
      for (const o of sc.choice.opts){
        if (!o || typeof o.echo !== 'string' || !Array.isArray(o.after) || !o.after.every(okBeat)) return false;
      }
    }
    return true;
  },

  build(id){
    if (Object.prototype.hasOwnProperty.call(this.cache, id)) return this.cache[id];
    const D = this.D();
    this.cache[id] = null;
    if (!D || !D.FX56B_STORY || !D.FX66_STORY) return null;
    const old = D.FX56B_STORY[id], extMap = D.FX66_STORY[id];
    if (!Array.isArray(old) || !extMap || typeof extMap !== 'object') return null;
    let copy;
    try { copy = JSON.parse(JSON.stringify(old)); } catch(e){ return null; }
    let applied = 0;
    Object.keys(extMap).forEach(sid => {
      const i = old.findIndex(s => String(s.id) === String(sid));
      if (i < 0) return;
      const ext = extMap[sid];
      /* 结构契约必须一致；拍数只增不减（支持剧情扩展，禁止删拍）。 */
      if (this.sig(old[i]) !== this.sig(ext)) return;
      if (!Array.isArray(ext.beats) || ext.beats.length < old[i].beats.length) return;
      const ao = (old[i].choice && old[i].choice.opts) || [];
      const bo = (ext.choice && ext.choice.opts) || [];
      let shrink = false;
      ao.forEach((o, j) => { if (!bo[j] || !Array.isArray(bo[j].after) ||
        bo[j].after.length < (Array.isArray(o.after) ? o.after.length : 0)) shrink = true; });
      if (shrink) return;
      if (!this.textOK(ext)) return;
      copy[i] = JSON.parse(JSON.stringify(ext));
      applied++;
    });
    if (!applied) return null;
    this.cache[id] = copy;
    return copy;
  },

  story(id){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    const fallback = F ? F._fx66OldStory : null;
    const seq = (typeof fallback === 'function') ? fallback.call(F, id) : [];
    let ext = null;
    try { ext = this.build(id); } catch(e){ ext = null; }
    if (!ext) return seq;
    /* 整段覆盖已由 build 的逐段 sig 保证结构一致，这里做一次总长度复核即可。 */
    return ext.length === seq.length ? ext : seq;
  },

  /* 供门禁/诊断读取：某角色有多少段被真正覆盖。 */
  coverage(id){
    const D = this.D();
    if (!D || !D.FX56B_STORY || !D.FX66_STORY) return 0;
    const old = D.FX56B_STORY[id], extMap = D.FX66_STORY[id];
    if (!Array.isArray(old) || !extMap) return 0;
    let n = 0;
    Object.keys(extMap).forEach(sid => {
      const i = old.findIndex(s => String(s.id) === String(sid));
      if (i >= 0 && this.sig(old[i]) === this.sig(extMap[sid])) n++;
    });
    return n;
  },

  init(){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    if (!F || typeof F.story !== 'function' || F.story._fx66Wrapped) return false;
    const self = this;
    F._fx66OldStory = F.story;
    const wrapped = function(id){ return self.story(id); };
    this.keep(wrapped, F.story);
    wrapped._fx66Wrapped = true;
    F.story = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX66 = FX66;
try { FX66.init(); } catch(e){}
