/* =========================================================
   ui28.js —— FX2.9「扩充与流畅」· 界面层 UI32
   ---------------------------------------------------------
   加载位置：js/world28.js 之后、js/boot.js 之前。
   只拼 HTML / 注册动作 / DOM 幂等注入；规则全问 world28.js（FX32）。

   · 包装 UI.sceneRenderers[sceneId]：保留原 HTML 后追加一张「撞见」卡，
     根节点带 data-extra="fx32-arc"，不新建场景、不 push DATA.SCENES。
   · 文案覆盖沿用 FX21 已验证的 TreeWalker + 缓存：同一份 innerHTML
     只扫一次、每帧最多一次、只改 nodeValue 不改结构。
   · 支线播放走 FX.say 队列 + 弹层互斥，不覆盖同帧其它弹层。
   · 包装层同步恢复 scrollTop（ui.js 的 renderScene 已自带，这里只管
     afterRender 追加节点造成的高度变化，不重复读强制布局属性）。
   ========================================================= */
'use strict';

const UI32 = {
  _arcQueue: [],
  _drainRetries: 0,
  _textMark: '',
  _textHTML: '',
  _busy: false,

  /* ---------------- 基础 ---------------- */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  },
  F(){
    if (typeof FX32 !== 'undefined' && FX32) return FX32;
    return (typeof globalThis !== 'undefined' && globalThis.FX32) ? globalThis.FX32 : null;
  },
  U(){
    if (typeof UI !== 'undefined' && UI) return UI;
    return (typeof globalThis !== 'undefined' && globalThis.UI) ? globalThis.UI : null;
  },
  D(){
    if (typeof DATA !== 'undefined' && DATA) return DATA;
    return (typeof globalThis !== 'undefined' && globalThis.DATA) ? globalThis.DATA : null;
  },
  FX(){
    if (typeof FX !== 'undefined' && FX) return FX;
    return (typeof globalThis !== 'undefined' && globalThis.FX) ? globalThis.FX : null;
  },
  body(){ return (typeof document !== 'undefined') ? document.getElementById('sceneBody') : null; },
  scene(){ try { return String(World.w().scene || ''); } catch(e){ return ''; } },
  toast(s){ try { if (typeof toast === 'function') toast(s); } catch(e){} },
  hide(){ try { if (typeof hideSheets === 'function') hideSheets(); } catch(e){} },
  refresh(){
    const U = this.U();
    if (U && typeof U.renderWorld === 'function'){ try { U.renderWorld(true); } catch(e){} }
  },
  card(title, inner, cls, extra){
    return '<div class="card ' + (cls || '') + '"' +
      (extra ? ' data-extra="' + this.esc(extra) + '"' : '') + '>' +
      '<div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  b(act, label, id, id2, cls){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + this.esc(act) + '"' +
      ' data-id="' + this.esc(id == null ? '' : id) + '"' +
      ' data-id2="' + this.esc(id2 == null ? '' : id2) + '">' + this.esc(label) + '</button>';
  },

  /* =========================================================
     一、支线「撞见」卡：包装场景渲染器，保留原 HTML
     ========================================================= */
  patchScenes(){
    const U = this.U(), F = this.F();
    if (!U || !F || !U.sceneRenderers) return;
    const self = this;
    Object.keys(U.sceneRenderers).forEach(sc => {
      const fn = U.sceneRenderers[sc];
      if (typeof fn !== 'function' || fn._fx32Wrapped) return;
      const orig = fn;
      const wrapped = function(){
        let html = '';
        try { html = orig ? orig() : ''; } catch(e){ html = ''; }
        let add = '';
        try { add = self.arcCardHTML(sc); } catch(e){ add = ''; }
        return html + add;
      };
      wrapped._fx32Wrapped = true;
      U.sceneRenderers[sc] = wrapped;
    });
    if (F._wrapped) F._wrapped.push('UI.sceneRenderers.*');
  },
  arcCardHTML(scene){
    const F = this.F();
    if (!F || !F.flags.arcs) return '';
    const list = F.arcsForScene(scene).filter(a => F.arcVisible(String(a.id)));
    if (!list.length) return '';
    let h = '';
    list.forEach(a => {
      const id = String(a.id);
      const at = F.arcAt(id);
      if (!at) return;
      const name = this.esc(at.name || id);
      if (at.done){
        h += '<div class="fx32-arc-echo">' +
          '<b>🕯️ ' + name + ' · 回响</b>' +
          '<div class="fx32-arc-line">' + this.esc(at.lines[0] || '') + '</div>' +
          '<div class="fx32-arc-acts">' + this.b('fx32ArcEcho', '再听一遍', id) + '</div></div>';
        return;
      }
      const gate = F.arcDef(id) && F.arcDef(id).gate;
      const gateText = gate && String(gate.type) !== 'always'
        ? ('<span class="fx32-arc-gate">' + this.esc(String(gate.type)) + '</span>') : '';
      const whenText = at.whenOk ? '' : '<span class="fx32-arc-when">这会儿不是时候，换天再来</span>';
      h += '<div class="fx32-arc">' +
        '<div class="fx32-arc-t"><b>🕯️ 撞见 · ' + name + '</b>' + gateText + '</div>' +
        '<div class="fx32-arc-meta">第 ' + (at.act + 1) + '/' + at.total + ' 幕 · ' +
          this.esc(at.title || '') + '</div>' +
        '<div class="fx32-arc-line">' + this.esc(at.lines[0] || '') + '</div>' +
        whenText +
        '<div class="fx32-arc-acts">' +
          this.b('fx32ArcOpen', '进去看看', id, '', 'gold') +
          this.b('fx32ArcNext', '往下走一幕', id) +
        '</div></div>';
    });
    if (!h) return '';
    return this.card('🕯️ 路上撞见的事', h, 'fx32-arc-card', 'fx32-arc');
  },

  /* =========================================================
     二、FX.say 队列 + 弹层互斥
     ========================================================= */
  patchSay(){
    const FX = this.FX(), F = this.F();
    if (!FX || typeof FX.say !== 'function' || FX.say._fx32Wrapped || !F) return;
    const orig = FX.say.bind(FX);
    const wrapped = function(title, lines, opts){
      const o = opts || {};
      const next = Object.assign({}, o);
      if (o.note && typeof o.note === 'string') next.note = F.polish(o.note);
      return orig(F.polish(title), F.polishLines(lines), next);
    };
    wrapped._fx32Wrapped = true;
    FX.say = wrapped;
    F._wrapped.push('FX.say');
  },
  pickerBusy(){
    if (typeof document === 'undefined') return true;
    try {
      const p = document.getElementById('picker');
      if (p && !p.classList.contains('hidden')) return true;
    } catch(e){}
    try {
      if (typeof UI10 !== 'undefined' && UI10 &&
          (UI10._showing || (Array.isArray(UI10._queue) && UI10._queue.length))) return true;
    } catch(e){}
    return false;
  },
  enqueueArc(item){
    if (!item) return;
    /* 同 key 去重，避免同帧连点把同一幕排两遍 */
    if (this._arcQueue.some(x => x.key === item.key)) return;
    this._arcQueue.push(item);
    const self = this;
    setTimeout(() => self.drainArc(), 0);
  },
  drainArc(){
    if (this._busy || !this._arcQueue.length) return;
    if (this.pickerBusy()){
      if (this._drainRetries > 24){ this._drainRetries = 0; return; }
      this._drainRetries++;
      const self = this;
      setTimeout(() => self.drainArc(), 200);
      return;
    }
    this._drainRetries = 0;
    const item = this._arcQueue.shift();
    const FX = this.FX();
    if (!FX || typeof FX.say !== 'function') return;
    let buttons = '';
    (item.choice || []).forEach((c, i) => {
      buttons += '<button class="btn-s gold" data-act="fx32ArcChoice" data-id="' +
        this.esc(item.id) + '" data-id2="' + i + '">' + this.esc(c.t || '') + '</button>';
    });
    buttons += '<button class="btn-s" data-act="fx32ArcNext" data-id="' +
      this.esc(item.id) + '">' + (item.choice && item.choice.length ? '先不接话' : '继续') + '</button>';
    try {
      FX.say('🕯️ ' + (item.title || ''), item.lines,
        { speaker: item.who || '', note: item.note || '', buttons: buttons });
    } catch(e){}
  },
  openArc(id){
    const F = this.F();
    if (!F) return;
    const at = F.arcAt(id);
    if (!at) return;
    this.hide();
    this.enqueueArc({
      key: 'arc:' + id + ':' + at.act + ':' + F.day(),
      id: String(id), title: at.name + ' · ' + at.title,
      lines: at.lines, choice: at.choice, who: at.who,
      note: at.echo ? '这段已经走完了。' : ('第 ' + (at.act + 1) + '/' + at.total + ' 幕')
    });
  },
  advanceArc(id, choiceIdx, fromChoice){
    const F = this.F();
    if (!F) return;
    const before = F.arcAt(id);
    const r = F.arcAdvance(id, choiceIdx);
    if (!r.ok){
      const msg = r.reason === 'same_day' ? '今天到这儿，明天再来。' :
                  r.reason === 'when' ? '这会儿不是时候，换个时辰。' :
                  r.reason === 'done' ? '这段已经走完了。' :
                  r.reason === 'gate' ? '还没到能撞见的时候。' : '这会儿没什么好说的。';
      this.toast('🕯️ ' + msg);
      return;
    }
    this.hide();
    if (r.reply) this.toast('↳ ' + r.reply);
    const at = F.arcAt(id);
    if (at && !at.done && !fromChoice){
      this.enqueueArc({
        key: 'arc:' + id + ':' + at.act + ':' + F.day(),
        id: String(id), title: at.name + ' · ' + at.title,
        lines: at.lines, choice: at.choice, who: at.who,
        note: '第 ' + (at.act + 1) + '/' + at.total + ' 幕'
      });
    } else if (at && at.done){
      this.toast('🕯️ ' + (before && before.name ? before.name : '') + ' · 记下了');
    }
    this.refresh();
  },
  replayEcho(id){
    const F = this.F();
    if (!F) return;
    const at = F.arcAt(id);
    if (!at || !at.done) return;
    this.hide();
    this.enqueueArc({
      key: 'echo:' + id + ':' + F.day(),
      id: String(id), title: at.name + ' · 回响',
      lines: at.lines, choice: [], who: at.who, note: '后来'
    });
  },

  /* =========================================================
     三、afterRender：幂等注入 + 文案覆盖 + 空 opts 兜底 + scrollTop
     ========================================================= */
  afterRender(){
    if (typeof document === 'undefined') return;
    const body = this.body();
    if (!body) return;
    const F = this.F();
    let keep = 0;
    try { keep = body.scrollTop; } catch(e){}
    try { this.injectArcFallback(body); } catch(e){}
    try { this.applyNoOpts(body); } catch(e){}
    try { this.applyTextTargets(body); } catch(e){}
    try {
      if (body.scrollTop !== keep){
        body.scrollTop = keep;
        if (F) F._profile.scrollRestores++;
      }
    } catch(e){}
  },

  /* 兜底：某些场景没有 sceneRenderers（走 ui.js switch 分支），
     此时用 DOM 追加，签名比对保持幂等，根节点带 data-extra */
  injectArcFallback(body){
    const F = this.F();
    if (!F || !F.flags.arcs) return;
    const sc = this.scene();
    if (!sc) return;
    if (!F.arcsForScene(sc).length) return;
    if (body.querySelector('[data-extra="fx32-arc"]')) return;
    const html = this.arcCardHTML(sc);
    if (!html) return;
    body.insertAdjacentHTML('beforeend', html);
    F._profile.domRebuilds++;
  },

  /* 主理人裁决 3：碎语空 opts 照常渲染为「无选项」，不丢弃 */
  applyNoOpts(body){
    const nodes = body.querySelectorAll('[data-fx28-kind="murmur"]');
    Array.prototype.forEach.call(nodes, el => {
      if (el.querySelector('[data-extra="fx32-no-opts"]')) return;
      const hasChoice = el.querySelector('[data-act="fx28MurmurPick"]');
      if (hasChoice) return;
      const d = document.createElement('div');
      d.className = 'fx32-no-opts';
      d.setAttribute('data-extra', 'fx32-no-opts');
      d.textContent = '自言自语，不用接话。';
      el.appendChild(d);
    });
  },

  /* TreeWalker 文案覆盖：只按 key / 全等映射，绝不子串替换、绝不渲染 oldHint。
     同一份 innerHTML 只扫一次，每帧最多一次，只改 nodeValue。 */
  applyTextTargets(body){
    const F = this.F();
    if (!F || !F.flags.textPolish) return;
    const html = body.innerHTML || '';
    if (F.flags.scanCache && body._fx32Mark === html && this._textHTML === html){
      F._profile.scanSkipped++;
      return;
    }
    this._textHTML = html;
    body._fx32Mark = html;
    body.setAttribute('data-extra', 'fx32-text');
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let walker = null;
    try {
      walker = document.createTreeWalker(body, 4 /* NodeFilter.SHOW_TEXT */, null, false);
    } catch(e){ return; }
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    for (let i = 0; i < nodes.length; i++){
      const t = nodes[i];
      if (!t || !t.nodeValue) continue;
      const parent = t.parentNode;
      if (!parent || parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') continue;
      /* 按 key 的纯 DOM 通道（新节点可挂 data-fx32-key） */
      let next = t.nodeValue;
      try {
        if (parent.getAttribute){
          const key = parent.getAttribute('data-fx32-key');
          if (key) next = F.text(key, next);
          else next = F.polish(next);      /* 完整旧串 → 新串，全等匹配 */
        } else next = F.polish(next);
      } catch(e){ next = F.polish(next); }
      if (next !== t.nodeValue) t.nodeValue = next;
    }
    const t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    F._profile.scanMs += (t1 - t0);
    F._profile.scanRuns++;
  },

  /* =========================================================
     四、注册
     ========================================================= */
  init(){
    const U = this.U(), F = this.F();
    if (!U || !U.actions || !U.afterRender || !F) return;
    const A = U.actions, self = this;
    try { this.patchScenes(); } catch(e){}
    try { this.patchSay(); } catch(e){}

    A.fx32ArcOpen      = (id) => self.openArc(id);
    A.fx32ArcNext      = (id) => self.advanceArc(id, -1, false);
    A.fx32ArcChoice    = (id, idx) => self.advanceArc(id, Number(idx), true);
    A.fx32ArcEcho      = (id) => self.replayEcho(id);
    A.fx32TextPolish   = () => {
      const on = F.setPolish(!F.flags.textPolish);
      self.toast('📝 文案润色：' + (on ? '开' : '关（已回滚）'));
      self.refresh();
    };
    A.fx32Diagnostics  = () => {
      const p = F.profile();
      self.toast('FX32 事件 ' + p.eventsCount + ' · 碎语 ' + p.murmurCount +
                 ' · 支线 ' + p.arcsCount + ' · 覆盖 ' + p.textsCovered);
    };

    U.afterRender.push(() => self.afterRender());
    try {
      if (typeof Hooks !== 'undefined' && Hooks && typeof Hooks.on === 'function'){
        Hooks.on('loaded', () => setTimeout(() => { try { self.afterRender(); } catch(e){} }, 80));
        Hooks.on('fx32Arc', (p) => { if (p && p.id) self.openArc(p.id); });
      }
    } catch(e){}
    return true;
  }
};

if (typeof globalThis !== 'undefined') globalThis.UI32 = UI32;
try { UI32.init(); } catch(e){ try { console.error('[UI32 init]', e); } catch(e2){} }
