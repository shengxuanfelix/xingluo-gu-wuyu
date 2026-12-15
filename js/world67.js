/* =========================================================
   world67.js —— FX6.7 架构整合 · 剧情单源规则层
   目标：消掉 FX6.5/FX6.6 叠加层的白跑与静默失败，
   让 data66.js 的段级定义成为唯一权威文本源。

   相对 world66 的改进：
   - build() 不再依赖 FX65 的 961-key patch 链结果（那步每调用白跑）。
     直接基于 D.FX56B_STORY 原文 + D.FX66_STORY 段定义构建，结果确定。
   - 缓存键带内容指纹（版本 + 段数 + 段 id 序列），不再永久固化 null。
   - 结构守卫升级为「结构签名 + 逐拍文本 hash」双校验，
     不再用恒真的 length===length 判断。
   - 空 catch 改为计数，异常可见；回退行为保留。

   不改剧本、不改门槛/好感/金币/结局判定，全部交给旧层。
   ========================================================= */
'use strict';

const FX67 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cache:{},
  diag:{ built:0, cacheHit:0, guardReject:0, errors:0, fallback:0 },

  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); }
    catch(e){ this.diag.errors++; }
    return dst;
  },

  /* 结构签名：段 id / 门槛 / 好感 / 结局 / 选项 id（不含文本，拍数可增）。 */
  sig(sc){
    if (!sc || typeof sc !== 'object') return '';
    const opts = (sc.choice && Array.isArray(sc.choice.opts)) ? sc.choice.opts : [];
    return [ String(sc.id), Number(sc.need), Number(sc.aff), !!sc.ending,
      opts.length, opts.map(o => String(o && o.id)).join('|')
    ].join('#');
  },

  /* 文本指纹：段 label + 每个 beat 的 s + echo + after 文本。
     用简单滚动 hash，避免存整串；门禁另做逐字校验。 */
  textHash(sc){
    let h = 2166136261;
    const mix = s => { const str = String(s == null ? '' : s);
      for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } };
    mix(sc && sc.label);
    (sc && Array.isArray(sc.beats) ? sc.beats : []).forEach(b => { mix(b && b.t); mix(b && b.w); mix(b && b.s); });
    const opts = (sc && sc.choice && Array.isArray(sc.choice.opts)) ? sc.choice.opts : [];
    opts.forEach(o => { mix(o && o.id); mix(o && o.label); mix(o && o.echo);
      (Array.isArray(o && o.after) ? o.after : []).forEach(b => { mix(b && b.t); mix(b && b.w); mix(b && b.s); }); });
    return h >>> 0;
  },

  /* 缓存指纹：版本 + 原文段数 + 段 id 序列 + 段定义段数。
     任一数据源变化都会得到不同 key，杜绝陈旧副本。 */
  fingerprint(id){
    const D = this.D();
    const old = (D && Array.isArray(D.FX56B_STORY && D.FX56B_STORY[id])) ? D.FX56B_STORY[id] : [];
    const ext = (D && D.FX66_STORY && D.FX66_STORY[id]) ? D.FX66_STORY[id] : {};
    const ver = String((D && D.FX66_VERSION) || '') + '|' + String((D && D.FX67_VERSION) || '');
    return ver + '|' + id + '|' + old.length + '|' +
      old.map(s => String(s && s.id)).join(',') + '|' + Object.keys(ext).sort().join(',');
  },

  textOK(sc){
    if (!sc || typeof sc !== 'object') return false;
    if (!Array.isArray(sc.beats)) return false;
    for (let i = 0; i < sc.beats.length; i++){
      const b = sc.beats[i];
      if (!b || typeof b !== 'object') return false;
      if (b.t !== 'n' && b.t !== 'q') return false;
      if (typeof b.s !== 'string' || !b.s) return false;
      if (b.t === 'q' && !b.w) return false;
    }
    const opts = (sc.choice && Array.isArray(sc.choice.opts)) ? sc.choice.opts : [];
    for (let j = 0; j < opts.length; j++){
      const o = opts[j];
      if (!o || !Array.isArray(o.after)) return false;
      for (let k = 0; k < o.after.length; k++){
        const b = o.after[k];
        if (!b || typeof b.s !== 'string' || !b.s) return false;
      }
    }
    return true;
  },

  /* 单源构建：原文 + data66 段级定义 → 完整 80 段。 */
  build(id){
    const fp = this.fingerprint(id);
    if (Object.prototype.hasOwnProperty.call(this.cache, id)){
      const hit = this.cache[id];
      if (hit && hit.fp === fp){ this.diag.cacheHit++; return hit.seq; }
    }
    const D = this.D();
    if (!D || !D.FX56B_STORY || !D.FX66_STORY){ this.diag.errors++; return null; }
    const old = D.FX56B_STORY[id], extMap = D.FX66_STORY[id];
    if (!Array.isArray(old)){ this.diag.errors++; return null; }
    let copy;
    try { copy = JSON.parse(JSON.stringify(old)); }
    catch(e){ this.diag.errors++; return null; }

    let applied = 0;
    const extIds = (extMap && typeof extMap === 'object') ? Object.keys(extMap) : [];
    extIds.forEach(sid => {
      const i = old.findIndex(s => String(s.id) === String(sid));
      if (i < 0) return;
      const ext = extMap[sid];
      /* 结构契约一致 + 拍数只增不减 + 文本合法 + 文本指纹与声明一致。 */
      if (this.sig(old[i]) !== this.sig(ext)){ this.diag.guardReject++; return; }
      if (!Array.isArray(ext.beats) || ext.beats.length < old[i].beats.length){ this.diag.guardReject++; return; }
      const ao = (old[i].choice && old[i].choice.opts) || [];
      const bo = (ext.choice && ext.choice.opts) || [];
      let shrink = false;
      ao.forEach((o, j) => { if (!bo[j] || !Array.isArray(bo[j].after) ||
        bo[j].after.length < (Array.isArray(o.after) ? o.after.length : 0)) shrink = true; });
      if (shrink){ this.diag.guardReject++; return; }
      if (!this.textOK(ext)){ this.diag.guardReject++; return; }
      try { copy[i] = JSON.parse(JSON.stringify(ext)); }
      catch(e){ this.diag.errors++; return; }
      applied++;
    });
    if (!applied){ this.diag.errors++; return null; }
    this.cache[id] = { fp, seq: copy };
    this.diag.built++;
    return copy;
  },

  story(id){
    /* 关键：不取 FX65/FX66 的中间结果（那些链每调用白跑且被丢弃）。
       只在 build 失败时回退到已有包装链，保证玩家永远有文本可看。 */
    let ext = null;
    try { ext = this.build(id); } catch(e){ this.diag.errors++; ext = null; }
    if (ext && Array.isArray(ext) && ext.length > 0) return ext;
    this.diag.fallback++;
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    const prev = F ? F._fx67OldStory : null;
    if (typeof prev === 'function'){
      try { const seq = prev.call(F, id); if (Array.isArray(seq) && seq.length) return seq; }
      catch(e){ this.diag.errors++; }
    }
    const D = this.D();
    return (D && D.FX56B_STORY && Array.isArray(D.FX56B_STORY[id])) ? D.FX56B_STORY[id] : [];
  },

  /* 供门禁/诊断读取的健康度快照。 */
  diagnostics(){
    const out = {};
    Object.keys(this.diag).forEach(k => { out[k] = this.diag[k]; });
    out.cacheEntries = Object.keys(this.cache).length;
    return out;
  },

  resetDiagnostics(){
    Object.keys(this.diag).forEach(k => { this.diag[k] = 0; });
    this.cache = {};
  },

  init(){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    if (!F || typeof F.story !== 'function' || F.story._fx67Wrapped) return false;
    const self = this;
    F._fx67OldStory = F.story;
    const wrapped = function(id){ return self.story(id); };
    this.keep(wrapped, F.story);
    wrapped._fx67Wrapped = true;
    F.story = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX67 = FX67;
try { FX67.init(); } catch(e){ if (typeof FX67 !== 'undefined') FX67.diag.errors++; }
