/* =========================================================
   ui36.js —— FX3.4「更远的地方」界面层（UI36）
   ========================================================= */
'use strict';

const UI36 = {
  S(){ return (typeof FX36 !== 'undefined') ? FX36 : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : n); },
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[c]));
  },
  txt(k, d){ const S = this.S(); return S ? S.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const S = this.S(); return S ? S.fmt(k, v, d) : (d || ''); },

  refresh(){
    let keep = 0;
    try { const b = document.getElementById('sceneBody'); keep = b ? b.scrollTop : 0; } catch(e){ keep = 0; }
    try { if (typeof UI !== 'undefined' && UI) UI.renderWorld(true); } catch(e){}
    try {
      const b2 = document.getElementById('sceneBody');
      if (b2){
        b2.scrollTop = keep;
        if (typeof requestAnimationFrame === 'function')
          requestAnimationFrame(() => {
            const b3 = document.getElementById('sceneBody');
            if (b3) b3.scrollTop = keep;
          });
      }
    } catch(e){}
  },

  /* ---------------- 新区域 ---------------- */
  regionHTML(id){
    const S = this.S(); if (!S) return '';
    const R = S.region(id); if (!R) return '';
    const f = S.ensure();
    const today = S.day();
    const visited = f ? (this.num(f.visits[id], 0) === today) : false;
    const times = f ? this.num((f.gifts || {})[id], 0) : 0;

    let h = '<div class="card fx36-region" data-extra="fx36-region">';
    h += '<div class="card-t">' + (R.emoji || '🌐') + ' ' + this.esc(R.name || '') + '</div>';
    h += '<div class="card-d">' + this.esc(R.desc || '') + '</div>';
    if (R.tagline) h += '<div class="card-d">' + this.esc(R.tagline) + '</div>';
    h += '<div class="pill-row"><span class="pill">' + this.esc(R.climate || '') + '</span>' +
      (times ? '<span class="pill">来过 ' + times + ' 回</span>' : '') + '</div>';
    if (R.perk){
      h += '<div class="card-d">' + this.esc(R.perk.name || '') + ' · ' + this.esc(R.perk.desc || '') + '</div>';
    }
    h += '<div class="fx36-foot">';
    if (visited){
      h += '<span class="card-d">' + this.esc(this.txt('walk_done', '走完了。')) + '</span>';
    } else {
      h += '<button class="btn gold" data-act="fx36Walk" data-id="' + this.esc(id) + '">' +
        this.esc(R.localName || this.txt('walk_title', '走一趟')) + '</button>';
    }
    h += '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 深渊：层数记录 ---------------- */
  abyssMilesHTML(){
    const S = this.S(); if (!S) return '';
    const f = S.ensure(); if (!f) return '';
    const miles = S.abyssMiles();
    if (!miles.length) return '';
    const got = Array.isArray(f.abyss.milestones) ? f.abyss.milestones : [];
    const best = this.num(f.abyss.bestFloor, 0);

    let h = '<div class="card fx36-abyss" data-extra="fx36-abyss">';
    h += '<div class="card-t">🕯️ 走到的层数</div>';
    h += '<div class="fx36-miles">';
    miles.forEach(M => {
      const n = this.num(M.floor, 0);
      const done = got.indexOf(n) >= 0;
      h += '<div class="fx36-mile' + (done ? ' done' : '') + '">' +
        '<span>第 ' + n + ' 层</span>' +
        '<span class="card-d">' + n + ' 层 · ' + this.num(M.coins, 0) + '🪙 · 结晶 ' + this.num(M.crystal, 0) + '</span>' +
        '<span class="' + (done ? 'on' : '') + '">' + (done ? '到过' : '没到') + '</span></div>';
    });
    h += '</div>';
    if (best > 0){
      h += '<div class="card-d">' + this.esc(this.fmt('abyss_forecast', { n:S.abyssForecast(best, true) }, '')) + '</div>';
    } else {
      h += '<div class="card-d">' + this.esc(this.txt('abyss_forecast_none', '')) + '</div>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 包装 ---------------- */
  patchRegions(){
    if (typeof UI === 'undefined' || !UI.sceneRenderers) return 0;
    const S = this.S(); if (!S) return 0;
    let n = 0;
    S.regions().forEach(R => {
      const id = String(R.id);
      if (UI.sceneRenderers[id] && UI.sceneRenderers[id]._fx36) return;
      const self = this;
      const fn = function(){ return self.regionHTML(id); };
      fn._fx36 = true;
      UI.sceneRenderers[id] = fn;
      n++;
    });
    return n;
  },

  patchAbyss(){
    if (typeof UI === 'undefined' || !UI.sceneRenderers || typeof UI.sceneRenderers.abyss !== 'function') return false;
    if (UI.sceneRenderers.abyss._fx36) return false;
    const self = this;
    const prev = UI.sceneRenderers.abyss;
    const wrapped = function(){
      let base = '';
      try { base = String(prev.apply(this, arguments)); } catch(e){ base = ''; }
      try { return base + self.abyssMilesHTML(); } catch(e){ return base; }
    };
    wrapped._fx36 = true;
    wrapped._fx33 = prev._fx33;
    UI.sceneRenderers.abyss = wrapped;
    return true;
  },

  /* ---------------- actions ---------------- */
  installActions(){
    if (typeof UI === 'undefined' || !UI.actions) return false;
    const A = UI.actions, self = this, S = this.S();
    A.fx36Walk = (id) => {
      const got = S.visitGift(id);
      try {
        if (typeof toast === 'function'){
          if (!got){
            toast('🌫️ ' + self.txt('gift_none', ''));
          } else if (got.coins){
            toast('🪙 ' + self.fmt('gift_coins', { n:got.coins }, ''));
          } else {
            toast('🎒 ' + (got.text || self.txt('gift_got', '')));
          }
        }
      } catch(e){}
      self.refresh();
    };
    return true;
  },

  init(){
    return {
      regions:this.patchRegions(),
      abyss:this.patchAbyss(),
      actions:this.installActions()
    };
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI36 = UI36;

try { UI36.init(); } catch(e){ try { console.error('[ui36 init]', e); } catch(e2){} }
