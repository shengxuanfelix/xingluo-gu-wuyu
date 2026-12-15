/* =========================================================
   world72.js —— FX7.2 归来状态聚合（纯读）
   只读四类手动领取的状态，不调用任何领取函数、不发货币：
     pets 产出 / 孵箱蛋 / 派遣归来 / 酒桶
   委托与成就自动到账、作坊自动出队，读不到"可领"，不纳入。
   ========================================================= */
'use strict';

const FX72 = {
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  diag: { ticks:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  /* 返回聚合状态数组，每项 {key,ready,n,left,scene} */
  scan(){
    const out = [];
    const w = this.W();
    if (!w) return out;
    const now = Date.now();
    try {
      /* 宠物产出 */
      if (w.pets && typeof w.pets === 'object' && typeof Pets !== 'undefined' && Pets.ready){
        let ready = 0, minLeft = Infinity;
        Object.keys(w.pets).forEach(id => {
          if (!Pets.rec(id)) return;
          if (Pets.ready(id)) ready++;
          else { const l = Pets.leftMin(id); if (l < minLeft) minLeft = l; }
        });
        if (ready > 0) out.push({ key:'petReady', ready:true, n:ready, left:0 });
        else if (isFinite(minLeft)) out.push({ key:'petLeft', ready:false, n:0, left:minLeft });
      }
    } catch(e){ this.diag.errors++; }
    try {
      /* 孵箱 */
      if (Array.isArray(w.eggs)){
        let ready = 0, minLeft = Infinity;
        w.eggs.forEach(e => {
          if (!e || typeof e !== 'object') return;
          const end = (e.start || 0) + (e.minutes || 0) * 60000;
          if (now >= end) ready++;
          else { const l = (end - now) / 60000; if (l < minLeft) minLeft = l; }
        });
        if (ready > 0) out.push({ key:'eggReady', ready:true, n:ready, left:0 });
        else if (isFinite(minLeft)) out.push({ key:'eggLeft', ready:false, n:0, left:minLeft });
      }
    } catch(e){ this.diag.errors++; }
    try {
      /* 派遣 */
      if (w.pets && typeof w.pets === 'object'){
        let ready = 0, minLeft = Infinity;
        Object.keys(w.pets).forEach(id => {
          const r = w.pets[id];
          if (!r || !r.job || typeof r.job !== 'object') return;
          if (r.job.ready || (r.job.end && now >= r.job.end)) ready++;
          else if (r.job.end){ const l = (r.job.end - now) / 60000; if (l < minLeft) minLeft = l; }
        });
        if (ready > 0) out.push({ key:'jobReady', ready:true, n:ready, left:0 });
        else if (isFinite(minLeft)) out.push({ key:'jobLeft', ready:false, n:0, left:minLeft });
      }
    } catch(e){ this.diag.errors++; }
    try {
      /* 酒桶 */
      if (Array.isArray(w.barrels) && typeof World !== 'undefined' && World.barrelState){
        let ready = 0, minLeft = Infinity;
        w.barrels.forEach(b => {
          const s = World.barrelState(b);
          if (s.ready) ready++;
          else if (s.left < minLeft) minLeft = s.left;
        });
        if (ready > 0) out.push({ key:'barrelReady', ready:true, n:ready, left:0 });
        else if (isFinite(minLeft)) out.push({ key:'barrelLeft', ready:false, n:0, left:minLeft });
      }
    } catch(e){ this.diag.errors++; }
    return out;
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    this.diag.ticks++;
    return this._init;
  }
};

if (typeof window !== 'undefined') window.FX72 = FX72;
try { FX72.init(); } catch(e){}
