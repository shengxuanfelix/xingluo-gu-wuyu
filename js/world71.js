/* =========================================================
   world71.js —— FX7.1 规则层：连续回谷 + 新手引导进度
   只写 world 独立字段 _fx71Visit / _fx71Tutorial，不碰 w.daily 锁字段，
   不发货币、不改数值、不碰硬断言表。包钩子，不改 core/world 旧层。
   ========================================================= */
'use strict';

const FX71 = {
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  diag: { visits:0, guideSteps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },

  /* 连续回谷：按 state.day 判连续（游戏内天，不按现实日历），跨 1 天 streak+1 */
  touchVisit(){
    try {
      const w = this.W(); if (!w || typeof state === 'undefined') return;
      const day = Math.max(1, Math.floor(Number(state.day) || 1));
      let v = w._fx71Visit;
      if (!v || typeof v !== 'object'){ v = { last:day, streak:1, best:1 }; w._fx71Visit = v; this.diag.visits++; return; }
      if (v.last === day) return;
      if (day === v.last + 1) v.streak = (v.streak || 0) + 1;
      else if (day > v.last) v.streak = 1;       // 跳天，重新计
      // day < last（读旧档/回拨）不动 streak
      v.last = day;
      v.best = Math.max(v.best || 0, v.streak || 1);
      this.diag.visits++;
    } catch(e){ this.diag.errors++; }
  },

  visit(){
    const w = this.W();
    if (!w) return { streak:0, best:0 };
    const v = w._fx71Visit || {};
    return { streak:Math.max(1, v.streak || 1), best:Math.max(1, v.best || 1) };
  },

  /* 新手引导：四步进度，存在 world 独立字段 */
  guide(){
    const w = this.W();
    if (!w) return { done:true, step:4, steps:{} };
    let g = w._fx71Tutorial;
    if (!g || typeof g !== 'object'){
      g = { done:false, step:0, steps:{} };
      w._fx71Tutorial = g;
    }
    return g;
  },

  step(id){
    const D = (typeof DATA !== 'undefined' && DATA.FX71_GUIDE) || [];
    const g = this.guide();
    if (g.done) return;
    const idx = D.findIndex(x => x.id === id);
    if (idx < 0) return;
    g.steps[id] = true;
    // 推进到第一个未完成的步骤
    let s = 0;
    while (s < D.length && g.steps[D[s].id]) s++;
    g.step = s;
    if (s >= D.length) g.done = true;
    this.diag.guideSteps++;
  },

  guideActive(){
    // 早期玩家才显示：day<=3 且未完成
    const g = this.guide();
    if (g.done) return false;
    try { if (Math.floor(Number(state.day) || 1) > 3) return false; } catch(e){}
    return true;
  },

  init(){
    if (this._init) return this._init;
    this._init = true;
    if (typeof Hooks === 'undefined' || !Hooks.on) return this._init;
    const self = this;
    // 首次进入与每天推进都记一次回谷
    Hooks.on('loaded', () => { try { self.touchVisit(); } catch(e){} });
    Hooks.on('newDay', () => { try { self.touchVisit(); } catch(e){} });
    // 引导四步绑定现有钩子
    Hooks.on('plant',  () => { try { self.step('seed'); self.step('plant'); } catch(e){} });
    Hooks.on('harvest',() => { try { self.step('plant'); } catch(e){} });
    Hooks.on('newDay', () => { try { self.step('sleep'); } catch(e){} });
    Hooks.on('sceneSwitch', p => { try { if (p && (p.id === 'town' || p.id === 'village')) self.step('town'); } catch(e){} });
    return this._init;
  }
};

if (typeof window !== 'undefined') window.FX71 = FX71;
try { FX71.init(); } catch(e){}
