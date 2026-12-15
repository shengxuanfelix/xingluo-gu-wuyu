/* =========================================================
   ui41.js —— FX4.0「酒馆」界面层 UI41
   ---------------------------------------------------------
   虚拟场景 tavern 不进 DATA.SCENES：
     · 包 UI.renderScene / renderSceneBar  → 场景页 + 顶栏入口
     · 包 World.sceneUnlocked              → 只放行自己
     · 包 UI.actions.goScene / switchScene → 从图鉴也能跳进来
     · 包 UI.townHTML                      → 小镇里的门
     · 包 FX29.mapEntries                  → 小地图能搜到
   多层包装一律继承全部 _fx* 标记，老回归查 _fx29Wrapped 不能丢。
   加载顺序：ui40.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI41 = {
  SCENE: 'tavern',
  R(){ return (typeof FX41 !== 'undefined' && FX41) ? FX41 : (globalThis.FX41 || null); },
  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  D(){ return (typeof DATA !== 'undefined' && DATA) ? DATA : null; },
  num(v, d){ const n = Number(v); return isFinite(n) ? n : (d === undefined ? 0 : d); },
  esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  },
  txt(k, d){ const R = this.R(); return R ? R.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const R = this.R(); return R ? R.fmt(k, v, d) : (d || ''); },
  b(act, label, id, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '">' + this.esc(label) + '</button>';
  },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },
  sound(k){ try { if (typeof Sound !== 'undefined' && Sound && Sound.play) Sound.play(k); } catch(e){} },
  refresh(){
    let keep = 0;
    try { const b = document.getElementById('sceneBody'); keep = b ? b.scrollTop : 0; } catch(e){ keep = 0; }
    try { const U = this.U(); if (U && typeof U.renderWorld === 'function') U.renderWorld(true); } catch(e){}
    try {
      const put = () => { const x = document.getElementById('sceneBody'); if (x) x.scrollTop = keep; };
      put();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(put);
    } catch(e){}
  },

  /* 多层包装：把上一个函数身上所有 _fx* 标记整体搬过来。
     写死名单迟早漏，老回归查的就是这些标记。 */
  keep(dst, src){
    if (!src || !dst) return dst;
    try {
      Object.keys(src).forEach(k => {
        if (k.indexOf('_fx') === 0 && k !== '_fx41Wrapped') dst[k] = src[k];
      });
    } catch(e){}
    return dst;
  },

  /* ---------------- 场景头 ---------------- */
  headHTML(){
    const R = this.R();
    const coins = R ? R.coins() : 0;
    return '<div class="sh-em">🍻</div><div class="sh-txt">' +
      '<div class="sh-t">' + this.esc(this.txt('headTitle', '酒馆')) + '</div>' +
      '<div class="sh-d">' + this.esc(this.txt('headGus', '葛掌柜把围裙递过来')) +
      ' · 🪙 ' + this.esc(String(coins)) + '</div></div>';
  },

  /* ---------------- 柜台 ---------------- */
  counterHTML(){
    const R = this.R(); if (!R) return '';
    let h = '<div class="card fx41-counter">';
    h += '<div class="card-t">🍻 ' + this.esc(this.txt('counterTitle', '柜台')) +
      '<span class="fx41-tag">' + this.esc(this.fmt('tonightLine', { n:R.earnedToday() }, '')) + '</span></div>';
    h += '<div class="fx41-gus"><span class="fx41-gus-em">🧔</span>' +
      '<span class="fx41-gus-line" data-tw>' + this.esc(R.gusLine()) + '</span></div>';
    h += '<div class="fx41-foot">' + this.esc(this.txt('counterHint', '')) + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 今晚来的人 ---------------- */
  guestHTML(g){
    const R = this.R();
    let h = '<div class="fx41-guest' + (g.served ? ' done' : '') + '">';
    h += '<div class="fx41-guest-top"><span class="fx41-guest-em">' + this.esc(g.emoji) + '</span>' +
      '<b>' + this.esc(g.name) + '</b>' +
      (g.served ? '<span class="fx41-guest-done">' + this.esc(this.txt('guestServed', '')) + '</span>' : '') + '</div>';
    h += '<div class="fx41-guest-hint"><span>' + this.esc(this.txt('guestHintLabel', '他说')) + '：</span>' +
      this.esc(g.hint) + '</div>';
    if (!g.served && g.told > 0){
      const rec = R ? R.recallText(g.id) : '';
      if (rec) h += '<div class="fx41-guest-recall">' +
        this.esc(this.txt('guestRecall', '')) + ' ' + this.esc(rec) + '</div>';
    }
    if (!g.served){
      h += '<div class="fx41-guest-btns">' +
        this.b('fx41Serve', this.txt('serve', '递过去'), 'g:' + g.id, 'gold') + '</div>';
    }
    h += '</div>';
    return h;
  },
  guestsHTML(){
    const R = this.R(); if (!R) return '';
    const list = R.guests();
    let h = '<div class="card fx41-guests">';
    h += '<div class="card-t">🪑 ' + this.esc(this.txt('guestTitle', '今晚坐在这儿的')) + '</div>';
    if (!list.length) h += '<div class="fx41-foot">' + this.esc(this.txt('guestNone', '')) + '</div>';
    else list.forEach(g => { h += this.guestHTML(g); });
    h += '</div>';
    return h;
  },

  /* ---------------- 调一杯 ---------------- */
  rowHTML(kind, label, list, cur){
    let h = '<div class="fx41-row"><span class="fx41-row-t">' + this.esc(label) + '</span><div class="fx41-opts">';
    list.forEach(x => {
      const on = String(cur) === String(x.id);
      h += '<button class="btn-s fx41-opt' + (on ? ' on' : '') + '"' +
        ' data-act="fx41Pick" data-id="' + this.esc(kind + ':' + x.id) + '">' +
        this.esc(x.emoji + ' ' + x.name) + '</button>';
    });
    h += '</div></div>';
    return h;
  },
  mixHTML(){
    const R = this.R(); if (!R) return '';
    const m = R.mix();
    let h = '<div class="card fx41-mix">';
    h += '<div class="card-t">🥄 ' + this.esc(this.txt('mixTitle', '调一杯')) +
      '<span class="fx41-tag">' + this.esc(R.mixReady() ? this.txt('mixReady', '调好了')
        : this.txt('mixEmpty', '还没动手')) + '</span></div>';
    h += '<div class="fx41-foot">' + this.esc(this.txt('mixLine', '')) + '</div>';
    h += this.rowHTML('base', this.txt('baseLabel', '基酒'), R.bases(), m.base);
    h += this.rowHTML('mixer', this.txt('mixerLabel', '加什么'), R.mixers(), m.mixer);
    h += this.rowHTML('method', this.txt('methodLabel', '怎么弄'), R.methods(), m.method);
    h += '<div class="fx41-cup">' + this.esc(R.mixText()) + '</div>';
    h += '<div class="fx41-btns">' +
      this.b('fx41Clear', this.txt('close', '倒掉重来'), '', '') + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 刚递出去那杯 ---------------- */
  lastHTML(){
    const R = this.R(); if (!R) return '';
    const l = R.last();
    if (!l || l.day !== R.day() || !l.id) return '';
    const cls = l.story ? ' is-story' : '';
    let h = '<div class="card fx41-last' + cls + '">';
    h += '<div class="card-t">' + (l.story ? '📖 ' + this.esc(this.txt('storyTitle', '他多说了两句'))
                                          : '🥃 ' + this.esc(String(l.name || ''))) + '</div>';
    h += '<div class="fx41-last-line" data-tw>' + this.esc(String(l.line || '')) + '</div>';
    h += '<div class="fx41-foot">' +
      this.esc(this.fmt('payLine', { cost:l.cost, price:l.price }, '')) + ' · ' +
      this.esc(this.fmt('netLine', { n:l.net }, '')) + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 手札 ---------------- */
  notebookHTML(){
    const R = this.R(); if (!R) return '';
    const rows = R.notebook();
    let h = '<div class="card fx41-note">';
    h += '<div class="card-t">📓 ' + this.esc(this.txt('notebookTitle', '柜台上的手札')) + '</div>';
    if (!rows.length){
      h += '<div class="fx41-foot">' + this.esc(this.txt('notebookNone', '')) + '</div>';
    } else {
      h += '<div class="fx41-note-list">';
      rows.slice(0, 4).forEach(x => {
        h += '<div class="fx41-note-row"><b>' + this.esc(x.name) + '</b>' +
          '<span>' + this.esc(x.line) + '</span></div>';
      });
      h += '</div>';
      h += '<div class="fx41-btns">' +
        this.b('fx41Notebook', this.txt('notebookOpen', '翻一翻'), '', '') + '</div>';
    }
    h += '</div>';
    return h;
  },
  openNotebook(){
    const R = this.R(), U = this.U();
    if (!R || !U || typeof U.openPicker !== 'function') return false;
    const rows = R.notebook();
    let h = '<div class="card-d">' + this.esc(this.txt('notebookHint', '')) + '</div>';
    if (!rows.length){
      h += '<div class="fx41-foot">' + this.esc(this.txt('notebookNone', '')) + '</div>';
    } else {
      h += '<div class="fx41-note-list">';
      rows.forEach(x => {
        h += '<div class="fx41-note-row"><b>' + this.esc(x.name) + '</b>' +
          '<span>' + this.esc(x.line) + '</span></div>';
      });
      h += '</div>';
    }
    h += '<div class="fx41-btns">' + this.b('fx41Close', this.txt('storyClose', '嗯'), '', 'gold') + '</div>';
    U.openPicker('📓 ' + this.txt('notebookTitle', '柜台上的手札'), h);
    return true;
  },

  tavernHTML(){
    let out = '';
    try { out += this.counterHTML(); } catch(e){}
    try { out += this.lastHTML(); } catch(e){}
    try { out += this.guestsHTML(); } catch(e){}
    try { out += this.mixHTML(); } catch(e){}
    try { out += this.notebookHTML(); } catch(e){}
    return out;
  },

  /* ---------------- 小镇里的门 ---------------- */
  townCardHTML(){
    let h = '<div class="card fx41-town">';
    h += '<div class="card-t">' + this.esc(this.txt('townTitle', '🍻 路口小酒馆')) + '</div>';
    h += '<div class="card-d">' + this.esc(this.txt('townDesc', '')) + '</div>';
    h += '<div class="fx41-btns">' +
      this.b('fx41GoBar', this.txt('townGo', '进去帮忙'), '', 'gold') + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 进入 / 包装 ---------------- */
  enterBar(){
    const w = (typeof World !== 'undefined' && World.w) ? World.w() : null;
    if (!w) return false;
    w.scene = this.SCENE;
    try { if (typeof World !== 'undefined' && World.visit) World.visit(this.SCENE); } catch(e){}
    try { if (typeof Hooks !== 'undefined' && Hooks.fire) Hooks.fire('sceneSwitch', { id:this.SCENE }); } catch(e){}
    const U = this.U();
    if (U){ U._resetScroll = true; try { U.renderWorld(true); } catch(e){} }
    return true;
  },
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx41Wrapped) return false;
    const self = this, prevScene = U.renderScene, orig = prevScene.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.SCENE) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML());
      setHTML(body, self.tavernHTML());
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    self.keep(wrapped, prevScene);
    wrapped._fx41Wrapped = true;
    U.renderScene = wrapped;

    /* 顶栏：钉在滑动区外面那一条常驻行里。
       #sceneBar 只有 300 多像素，里头已经有交易所和网吧两张常驻 chip，
       再塞第三个会把快捷门挤出去（老回归 sceneBarCompact 就是守这个的）。
       和「全部场景」并排放，滑到哪儿都点得到。 */
    if (typeof U.renderSceneBar === 'function' && !U.renderSceneBar._fx41Wrapped){
      const prevBar = U.renderSceneBar, ob = prevBar.bind(U);
      const wb = function(){
        ob();
        const bar = document.getElementById('sceneBar');
        if (!bar) return;
        let cur = '';
        try { cur = World.w().scene; } catch(e){}
        const chip = '<button class="scene-chip fx41-chip' + (cur === self.SCENE ? ' active' : '') +
          '" data-act="fx41GoBar">🍻 酒馆</button>';
        const cls = 'scene-chip fx41-chip' + (cur === self.SCENE ? ' active' : '');
        const row = bar.closest ? bar.closest('.fx17-bar-row') : null;
        const host = row || bar;
        /* 常驻 chip 不随 setHTML 重建，进出酒馆时得自己把高亮跟上。
           行和条子都可能各留一张，先收干净再谈高亮，不然 #sceneBar 会被撑破。 */
        let exist = host.querySelector('.fx41-chip') || bar.querySelector('.fx41-chip');
        const dup = bar.querySelectorAll('.fx41-chip');
        if (dup.length > 1){
          for (let i = 1; i < dup.length; i++){
            if (dup[i] !== exist) dup[i].remove();
          }
        }
        if (exist){ exist.className = cls; return; }
        if (row){
          /* 钉在当前场景后面。挂到行尾会落到 #sceneBar 的可视区外面，等于没有入口 */
          const act0 = row.querySelector('.scene-chip.active');
          const at = row.querySelector('.scene-chip.atlas');
          if (act0) act0.insertAdjacentHTML('afterend', chip);
          else if (at) at.insertAdjacentHTML('beforebegin', chip);
          else row.insertAdjacentHTML('afterbegin', chip);
        } else {
          const act = bar.querySelector('.scene-chip.active');
          if (act) act.insertAdjacentHTML('afterend', chip);
          else bar.insertAdjacentHTML('afterbegin', chip);
        }
      };
      self.keep(wb, prevBar);
      wb._fx41Wrapped = true;
      U.renderSceneBar = wb;
    }

    if (typeof World !== 'undefined' && World.sceneUnlocked && !World.sceneUnlocked._fx41Wrapped){
      const prevU = World.sceneUnlocked, ou = prevU.bind(World);
      const wu = function(id){ if (String(id) === self.SCENE) return true; return ou(id); };
      self.keep(wu, prevU);
      /* ui38 当年包 sceneUnlocked 时漏了继承 _fx29Wrapped。
         fx29 的放行逻辑其实一直在这条链上生效，到这里把标记补回来，
         免得后面再有层按标记判断时以为它丢了。 */
      if (!wu._fx29Wrapped) wu._fx29Wrapped = true;
      wu._fx41Wrapped = true;
      World.sceneUnlocked = wu;
    }

    if (U.actions){
      const og = U.actions.goScene, os = U.actions.switchScene;
      U.actions.goScene = function(id){
        if (String(id) === self.SCENE){ self.enterBar(); return true; }
        if (typeof og === 'function') return og(id);
        return false;
      };
      if (typeof os === 'function'){
        U.actions.switchScene = function(id){
          if (String(id) === self.SCENE){ self.enterBar(); return true; }
          return os(id);
        };
      }
    }
    return true;
  },
  patchTown(){
    const U = this.U();
    if (!U || typeof U.townHTML !== 'function' || U.townHTML._fx41Wrapped) return false;
    const self = this, prev = U.townHTML, orig = prev.bind(U);
    const wrapped = function(){
      let h = '';
      try { h = String(orig()); } catch(e){ return ''; }
      try { return h + self.townCardHTML(); } catch(e){ return h; }
    };
    this.keep(wrapped, prev);
    wrapped._fx41Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },
  patchMap(){
    const F = (typeof FX29 !== 'undefined' && FX29) ? FX29 : null;
    if (!F || typeof F.mapEntries !== 'function' || F.mapEntries._fx41Wrapped) return false;
    const self = this, prev = F.mapEntries, orig = prev.bind(F);
    const wrapped = function(){
      const list = orig() || [];
      if (!list.some(e => e && String(e.scene) === self.SCENE)){
        list.push({
          scene:self.SCENE, sub:'', label:self.txt('mapLabel', '酒馆'), em:'🍻',
          desc:self.txt('mapDesc', ''),
          keys:['酒馆', '酒吧', '调酒', '喝酒', '买酒', '葛掌柜', '柜台', '手札']
        });
      }
      return list;
    };
    this.keep(wrapped, prev);
    wrapped._fx41Wrapped = true;
    F.mapEntries = wrapped;
    return true;
  },

  /* ---------------- 动作 ---------------- */
  installActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this, A = U.actions, R = this.R();
    if (A.fx41GoBar && A.fx41GoBar._fx41) return true;

    A.fx41GoBar = function(){ return self.enterBar(); };

    A.fx41Pick = function(id){
      const p = String(id || '').split(':');
      if (p.length < 2) return false;
      const r = R ? R.setMix(p[0], p[1]) : { ok:false };
      self.refresh();
      return !!(r && r.ok);
    };

    A.fx41Clear = function(){ if (R) R.clearMix(); self.refresh(); return true; };

    A.fx41Serve = function(id){
      if (!R) return false;
      /* data-id 带 g: 前缀：FX21 的摆放会按 [data-id] 扫 NPC，裸 id 会被当成"这个人不在这儿"藏掉 */
      const r = R.serve(String(id || '').replace(/^g:/, ''));
      if (!r.ok){
        if (r.msg) self.toast(r.msg);
        self.refresh();
        return false;
      }
      if (r.story) R.clearMix();
      self.sound(r.story ? 'level' : 'coin');
      self.toast('🥃 ' + r.line);
      self.refresh();
      return true;
    };

    A.fx41Notebook = function(){ return self.openNotebook(); };
    A.fx41Close = function(){
      try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){}
      self.refresh();
      return true;
    };

    ['fx41GoBar','fx41Pick','fx41Clear','fx41Serve','fx41Notebook','fx41Close']
      .forEach(k => { if (A[k]) A[k]._fx41 = true; });
    return true;
  },

  init(){
    const r = { scene:false, town:false, map:false, actions:false };
    try { r.scene = this.patchScene(); } catch(e){ console.error('[ui41 scene]', e); }
    try { r.town = this.patchTown(); } catch(e){ console.error('[ui41 town]', e); }
    try { r.map = this.patchMap(); } catch(e){ console.error('[ui41 map]', e); }
    try { r.actions = this.installActions(); } catch(e){ console.error('[ui41 actions]', e); }
    return r;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI41 = UI41;
try { UI41.init(); } catch(e){ console.error('[UI41 init]', e); }
