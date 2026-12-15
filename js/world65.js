/* =========================================================
   world65.js —— FX6.5 希望峰剧情深度扩展 · 规则包装
   包装 FX56.story()，运行时改用 data65.js 的深度扩展剧本。
   段数 / need / aff / ending / choice / 选项 id 全部沿用旧剧本；
   文本可逐拍改写，并可在指定拍后插入新拍（真正的剧情扩展）。
   未列出的拍与测试锚点原样保留；异常时回退旧剧本。
   不碰 begin / choose / settle / nextScene，金币守恒交给旧层。
   ========================================================= */
'use strict';

const FX65 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  cache:{},
  keep(dst, src){
    if (!dst || !src) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* 文本替换：'h1.b0' → 段 beats[0].s；'h1.fill.b2' → 选项 after[2].s；
     'h1.fill.echo' → 选项 echo。第一个 part 是段 id。 */
  apply(seq, path, val){
    const parts = String(path || '').split('.');
    const seg = seq.find(s => s && String(s.id) === parts[0]);
    if (!seg) return false;
    const rest = parts.slice(1);
    if (!rest.length || typeof val !== 'string' || !val) return false;
    if (/^b\d+$/.test(rest[0])){
      const i = Number(rest[0].slice(1));
      if (!Array.isArray(seg.beats) || !seg.beats[i] || typeof seg.beats[i] !== 'object') return false;
      seg.beats[i].s = val;
      return true;
    }
    if (!seg.choice || !Array.isArray(seg.choice.opts)) return false;
    const opt = seg.choice.opts.find(o => o && String(o.id) === rest[0]);
    if (!opt) return false;
    if (rest[1] === 'echo'){ opt.echo = val; return true; }
    if (rest[1] && /^b\d+$/.test(rest[1])){
      const i = Number(rest[1].slice(1));
      if (!Array.isArray(opt.after) || !opt.after[i] || typeof opt.after[i] !== 'object') return false;
      opt.after[i].s = val;
      return true;
    }
    return false;
  },

  /* 插拍：INS[id][segId] = { beats:[[afterIndex,拍...],...], opts:{optId:[[idx,拍...]]} }
     在指定拍后插入新拍，实现真正的剧情扩展。倒序插入以免索引漂移。 */
  insert(seq, spec){
    if (!spec || typeof spec !== 'object') return;
    const seg = seq.find(s => s && String(s.id) === String(spec.segId));
    if (!seg) return;
    const doIns = (arr, rules) => {
      if (!Array.isArray(arr) || !Array.isArray(rules)) return;
      const sorted = rules.slice().sort((a,b)=>Number(b[0])-Number(a[0]));
      sorted.forEach(rule => {
        const at = Number(rule[0]);
        const beats = rule.slice(1).filter(b => b && (b.t==='n'||b.t==='q') && typeof b.s==='string' && b.s);
        if (!beats.length) return;
        const idx = Math.max(-1, Math.min(arr.length-1, at));
        arr.splice(idx+1, 0, ...beats);
      });
    };
    doIns(seg.beats, spec.beats);
    if (spec.opts && seg.choice && Array.isArray(seg.choice.opts)){
      Object.keys(spec.opts).forEach(optId => {
        const opt = seg.choice.opts.find(o => String(o.id) === optId);
        if (opt) doIns(opt.after, spec.opts[optId]);
      });
    }
  },

  build(id){
    if (Object.prototype.hasOwnProperty.call(this.cache, id)) return this.cache[id];
    const D = this.D();
    this.cache[id] = null;
    if (!D || !D.FX56B_STORY || !D.FX65_PATCH) return null;
    const old = D.FX56B_STORY[id];
    if (!Array.isArray(old)) return null;
    let copy;
    try { copy = JSON.parse(JSON.stringify(old)); } catch(e){ return null; }
    let hits = 0;
    Object.keys(D.FX65_PATCH).forEach(fullKey => {
      const dot = fullKey.indexOf('.');
      if (dot < 0 || fullKey.slice(0, dot) !== id) return;
      if (this.apply(copy, fullKey.slice(dot + 1), D.FX65_PATCH[fullKey])) hits++;
    });
    const INS = D.FX65_INSERT || {};
    if (Array.isArray(INS[id])) INS[id].forEach(spec => this.insert(copy, spec));
    if (!hits && !INS[id]) return null;
    this.cache[id] = copy;
    return copy;
  },

  story(id){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    const fallback = F ? F._fx65OldStory : null;
    const seq = (typeof fallback === 'function') ? fallback.call(F, id) : [];
    let ext = null;
    try { ext = this.build(id); } catch(e){ ext = null; }
    /* 结构守卫：段数 / need / aff / ending / 选项 id 必须一致；拍数只增不减。 */
    if (ext && Array.isArray(ext) && ext.length === seq.length){
      let ok = true;
      for (let i = 0; i < seq.length; i++){
        const a = seq[i], b = ext[i];
        if (!a || !b || String(a.id) !== String(b.id) ||
            Number(a.need) !== Number(b.need) || Number(a.aff) !== Number(b.aff) ||
            !!a.ending !== !!b.ending ||
            !Array.isArray(a.beats) || !Array.isArray(b.beats) || b.beats.length < a.beats.length){
          ok = false; break;
        }
        const ao = a.choice && a.choice.opts, bo = b.choice && b.choice.opts;
        if ((!!ao) !== (!!bo)){ ok = false; break; }
        if (ao){
          if (ao.length !== bo.length){ ok = false; break; }
          for (let j = 0; j < ao.length; j++){
            if (String(ao[j].id) !== String(bo[j].id) ||
                !Array.isArray(ao[j].after) || !Array.isArray(bo[j].after) ||
                bo[j].after.length < ao[j].after.length){ ok = false; break; }
          }
        }
      }
      if (ok) return ext;
    }
    return seq;
  },

  init(){
    const F = (typeof FX56 !== 'undefined') ? FX56 : null;
    if (!F || typeof F.story !== 'function' || F.story._fx65Wrapped) return false;
    const self = this;
    F._fx65OldStory = F.story;
    const wrapped = function(id){ return self.story(id); };
    this.keep(wrapped, F.story);
    wrapped._fx65Wrapped = true;
    F.story = wrapped;
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX65 = FX65;
try { FX65.init(); } catch(e){}
