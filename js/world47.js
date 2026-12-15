/* =========================================================
   world47.js —— FX4.7「流程收口」规则层（无 DOM）
   只包装三个冷路径方法，不碰重入闸、不改旧文件：
   1) raceCard.gossip  三句都提人，人名与赢家独立 -> 无可读出的胜者信息
   2) obsPay           商路技艺不再把观星赔率抬成正期望
   3) boothRedeem      白名单、幂等、脏值规整，扣印花前先确认真会给东西
   加载顺序：world46.js 之后、ui47.js 之前。
   ========================================================= */
'use strict';

const FX47 = {
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  R46(){ return (typeof FX46 !== 'undefined' && FX46) ? FX46 : ((typeof window !== 'undefined') ? window.FX46 : null); },
  R45(){ return (typeof FX45 !== 'undefined' && FX45) ? FX45 : ((typeof window !== 'undefined') ? window.FX45 : null); },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  cfg(){ const D = this.D(); return (D && D.FX47_CFG) || {}; },
  txt(k, d){ const R = this.R46(); return R ? R.txt(k, d) : (d || ''); },
  day(){ const R = this.R46(); return R ? R.day() : 1; },

  /* 独立哈希：与 FX46.rnd('win:...') 完全分开，做完雪崩再取模。
     两边种子不同源，八卦里的名字就不带任何胜者信息。 */
  hash(s){
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++){
      h ^= s.charCodeAt(i);
      h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0;
    }
    h ^= h >>> 16; h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 3266489909) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  },
  av(salt){ return this.hash('fx47:' + String(this.cfg().gossipSalt || 'fx47fair') + ':' + salt); },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx47Wrapped') dst[k] = src[k]; }); } catch(e){}
    return dst;
  },

  /* ---------------- 1 赛前闲话 ----------------
     洗牌取前三位选手，各填进一条模板。洗牌用独立雪崩哈希，
     与 winnerOf 的 'win:race:...' 不同源。
     任挑一句押：P(该名==冠军)=1/N，赔率=0.90/p，
     对冠军取期望 = Σ p·(1/N)·(0.90/p) = N·0.90/N = 0.90。 */
  gossipFor(seed, card){
    const D = this.D(), tpl = (D && Array.isArray(D.FX47_GOSSIP)) ? D.FX47_GOSSIP : [];
    const runners = (card && Array.isArray(card.runners)) ? card.runners : [];
    const names = runners.map(r => r && r.name).filter(Boolean);
    if (!tpl.length || names.length < 2) return null;
    const order = [];
    for (let i = 0; i < names.length; i++) order.push(i);
    for (let i = order.length - 1; i > 0; i--){
      const j = this.av('name:' + seed + ':' + i) % (i + 1);
      const t = order[i]; order[i] = order[j]; order[j] = t;
    }
    const start = this.av('tpl:' + seed) % tpl.length;
    const out = [];
    for (let k = 0; k < 3; k++){
      const line = String(tpl[(start + k) % tpl.length] || '');
      out.push(line.split('{n}').join(names[order[k % names.length]]));
    }
    return out;
  },
  patchGossip(){
    const R = this.R46();
    if (!R || typeof R.raceCard !== 'function' || R.raceCard._fx47Wrapped) return false;
    const self = this, prev = R.raceCard;
    const wrapped = function(day, idx){
      const card = prev.call(this, day, idx);
      if (!card) return card;
      try {
        const g = self.gossipFor(String(card.seed || (day + ':' + idx)), card);
        if (g) card.gossip = g;
      } catch(e){ /* 出错就沿用原闲话，绝不让渲染断掉 */ }
      return card;
    };
    this.keep(wrapped, prev);
    wrapped._fx47Wrapped = true;
    R.raceCard = wrapped;
    return true;
  },

  /* ---------------- 2 观星台赔率封顶 ----------------
     亮星五成命中、商路四阶起输退两成，原 pay=1.8+0.08·lv
     到三阶就翻正。赔率钉在 1.6 后，满级跟亮星押的期望
     = 0.5·1.6 + 0.5·0.2 = 0.90，与摊子同价。
     技艺仍有用：下注上限与每日注数照旧随商路成长。 */
  obsCap(){ return Math.max(0, Math.min(2, this.num(this.cfg().obsPayCap, 1.6))); },
  patchObs(){
    const R = this.R45();
    if (!R || typeof R.obsPay !== 'function' || R.obsPay._fx47Wrapped) return false;
    const self = this, prev = R.obsPay;
    const wrapped = function(){
      const raw = self.num(prev.call(this), 1.8);
      return Math.min(raw, self.obsCap());
    };
    this.keep(wrapped, prev);
    wrapped._fx47Wrapped = true;
    R.obsPay = wrapped;
    return true;
  },

  /* ---------------- 3 印花兑换 ----------------
     原实现三处漏：k in costs 命中原型链；已换过的东西仍扣印花；
     脏档 stamps 被写成 NaN。这里在扣之前把三样都拦住。 */
  boothDone(k, f){
    if (k === 'theme') return f.theme === true;
    if (k === 'replay') return this.num(f.claw && f.claw.plays, 0) <= 0;
    if (k === 'note'){
      const d = this.day();
      return Array.isArray(f.journal) && f.journal.some(j => j && j.kind === 'booth' && j.day === d);
    }
    return true;
  },
  cleanStamps(v){
    const n = this.num(v, 0);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(Math.floor(n), Math.max(1, this.num(this.cfg().stampCeiling, 100000000))));
  },
  patchBooth(){
    const R = this.R46();
    if (!R || typeof R.boothRedeem !== 'function' || R.boothRedeem._fx47Wrapped) return false;
    const self = this, prev = R.boothRedeem, allow = ['note', 'theme', 'replay'];
    const wrapped = function(kind){
      const k = String(kind === undefined || kind === null ? '' : kind);
      /* 显式白名单，绕开 in / 原型链 */
      if (allow.indexOf(k) < 0) return { ok:false, why:'bad' };
      const f = this.ensure(); if (!f) return { ok:false };
      try { this.tickDay(); } catch(e){}
      f.stamps = self.cleanStamps(f.stamps);
      const costs = this.boothCosts();
      const cost = this.num(costs[k], 0);
      if (f.stamps < cost) return { ok:false, why:'stamps', need:cost };
      if (self.boothDone(k, f)) return { ok:false, why:'done', kind:k };
      return prev.call(this, k);
    };
    this.keep(wrapped, prev);
    wrapped._fx47Wrapped = true;
    R.boothRedeem = wrapped;
    return true;
  },

  install(){
    let n = 0;
    try { if (this.patchGossip()) n++; } catch(e){ console.warn('[fx47 gossip]', e); }
    try { if (this.patchObs()) n++; } catch(e){ console.warn('[fx47 obs]', e); }
    try { if (this.patchBooth()) n++; } catch(e){ console.warn('[fx47 booth]', e); }
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        const again = () => { try { this.patchGossip(); this.patchObs(); this.patchBooth(); } catch(e){} };
        Hooks.on('loaded', again);
        Hooks.on('stateReset', again);
      }
    } catch(e){ console.warn('[fx47 hooks]', e); }
    return n;
  }
};

if (typeof window !== 'undefined') window.FX47 = FX47;
