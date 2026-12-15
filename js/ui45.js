/* =========================================================
   ui45.js —— FX4.5 界面层
   两处新去处（委托行 / 观星台）、星尘技艺、谷底路牌与遗物三选一。
   虚拟场景不进 DATA.SCENES；顶栏入口钉在 .fx17-bar-row 常驻行。
   所有按钮 data-id 带 x: 前缀，避开 FX21 摆放系统按裸 id 扫人。
   加载顺序：ui44.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI45 = {
  GUILD:'guild', OBS:'observatory',
  _stake:150,

  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  R(){ return (typeof FX45 !== 'undefined' && FX45) ? FX45 : ((typeof window !== 'undefined') ? window.FX45 : null); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  txt(k, d){ const R = this.R(); return R ? R.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const R = this.R(); return R ? R.fmt(k, v, d) : (d || ''); },
  esc(s){
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx45Wrapped') dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  b(act, label, id, cls){
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '"' +
      (id === undefined || id === null ? '' : ' data-id="x:' + this.esc(String(id)) + '"') +
      '>' + label + '</button>';
  },
  strip(id){ return String(id === undefined || id === null ? '' : id).replace(/^x:/, ''); },
  refresh(){
    try { if (typeof World !== 'undefined' && World && typeof World.refresh === 'function') World.refresh(); }
    catch(e){ try { if (typeof renderAll === 'function') renderAll(); } catch(e2){} }
  },
  card(title, inner, cls){
    return '<div class="card ' + (cls || 'fx45-card') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  tag(s, cls){ return '<span class="fx45-tag ' + (cls || '') + '">' + this.esc(s) + '</span>'; },
  row(label, right){
    return '<div class="fx45-row"><span>' + label + '</span><span>' + (right || '') + '</span></div>';
  },

  /* ---------------- 场景头 ---------------- */
  headHTML(sc){
    if (sc === this.GUILD)
      return '<div class="fx45-head">📜 ' + this.esc(this.txt('guildTitle', '委托行')) +
        '<span class="fx45-sub">' + this.esc(this.txt('guildHead', '')) + '</span></div>';
    return '<div class="fx45-head">🔭 ' + this.esc(this.txt('obsTitle', '观星台')) +
      '<span class="fx45-sub">' + this.esc(this.txt('obsHead', '')) + '</span></div>';
  },

  /* ---------------- 星尘与三条技艺 ---------------- */
  specHTML(){
    const R = this.R(); if (!R) return '';
    const left = R.starLeft(), total = this.esc(String(R.starMax()));
    const gotStar = R.ensure() ? R.ensure().starTotal : 0;
    let h = '<div class="fx45-spec">' +
      '<div class="card-t">✦ ' + this.esc(this.txt('starTitle', '星尘')) +
      this.tag(this.fmt('starLeft', { n:left }, ''), 'gold') + '</div>' +
      '<div class="fx45-note">' + this.esc(this.txt('starHead', '')) + '</div>' +
      this.row(this.esc(this.fmt('starTotal', { n:gotStar }, '')),
        '<span class="fx45-dim">上限 ' + total + '</span>');
    R.branches().forEach(br => {
      const lv = R.specLv(br.id), steps = R.steps(br.id);
      h += '<div class="fx45-branch"><div class="fx45-branch-t">' + this.esc(br.emoji + ' ' + br.name) +
        this.tag(lv + '/' + steps.length, lv >= steps.length ? 'gold' : '') + '</div>' +
        '<div class="fx45-note">' + this.esc(br.desc || '') + '</div>';
      steps.forEach((s, i) => {
        const learned = i < lv;
        const next = i === lv;
        const label = learned ? this.txt('specLearned', '会了')
          : next ? this.txt('specLearn', '学这一手') : this.txt('specLocked', '先学会前一阶');
        const can = next && left >= Math.max(1, Number(s.cost) || 1);
        h += '<div class="fx45-step' + (learned ? ' done' : '') + '">' +
          '<span class="fx45-step-n">' + this.esc(String(i + 1)) + '</span>' +
          '<span class="fx45-step-b"><b>' + this.esc(s.name) + '</b>' +
          '<i>' + this.esc(s.desc) + '</i></span>' +
          (next ? (can ? this.b('fx45Learn', this.esc(label) + ' · ' + s.cost + '✦', br.id, 'small gold')
                       : '<span class="fx45-dim">' + this.esc(this.fmt('specNeed', { n:(Number(s.cost) || 1) - left }, '')) + '</span>')
                : '<span class="fx45-dim">' + this.esc(label) + '</span>') +
          '</div>';
      });
      h += '</div>';
    });
    const cost = R.respecCost();
    h += '<div class="fx45-btns">' + this.b('fx45Respec', this.esc(this.fmt('specRespec', { n:cost }, '')), '', 'ghost') + '</div>';
    h += '</div>';
    return h;
  },

  /* ---------------- 委托行 ---------------- */
  guildHTML(){
    const R = this.R(); if (!R) return '';
    const boards = R.guildBoards();
    let h = '<div class="fx45-guild">' + this.specHTML();
    if (!boards.length) h += this.card('📋', '<div class="fx45-note">' + this.esc(this.txt('guildEmpty', '')) + '</div>');
    boards.forEach((b, i) => {
      let have = 0;
      try { have = (typeof World !== 'undefined' && World && World.inv) ? (World.inv(b.itemId) || 0) : 0; } catch(e){}
      const enough = have >= b.n;
      const right = b.done ? this.tag(this.txt('guildDone', '撕走了'), 'gold')
        : (enough ? this.b('fx45Deliver', this.esc(this.txt('guildDeliver', '交给他')), i, 'small gold')
                  : '<span class="fx45-dim">' + this.esc(this.txt('guildNeed', '还差')) + ' ' +
                    this.esc(String(b.n - have)) + '</span>');
      h += '<div class="fx45-board' + (b.done ? ' done' : '') + '">' +
        '<div class="fx45-board-t">' + this.esc(b.emoji + ' ' + b.name + ' ×' + b.n) + right + '</div>' +
        this.row(this.esc(this.txt('guildHave', '手上有')) + ' ' + have,
          this.esc(this.fmt('guildCoin', { n:b.coins }, '')) + ' · ' + b.star + '✦') +
        (b.done && b.line ? '<div class="fx45-line">' + this.esc(b.line) + '</div>' : '') +
        '</div>';
    });
    h += '</div>';
    return h;
  },

  /* ---------------- 观星台 ---------------- */
  obsHTML(){
    const R = this.R(); if (!R) return '';
    const st = R.obsState(), clues = R.obsClues();
    const c = R.cfg();
    const min = Number(c.obsBetMin) || 50, max = R.obsMaxBet();
    const stakes = [50, 150, 300, 600].filter(n => n >= min && n <= max);
    if (this._stake > max || stakes.indexOf(this._stake) < 0) this._stake = stakes.length ? stakes[0] : min;
    let h = '<div class="fx45-obs">';
    h += '<div class="fx45-note">' + this.esc(this.txt('obsHead', '')) + '</div>';
    if (st.last){
      h += '<div class="fx45-result' + (st.last.hit ? ' hit' : '') + '">' +
        '<div class="card-t">' + this.esc(this.txt('obsResult', '昨夜')) +
        this.tag(st.last.hit ? '+' + st.last.back + '🪙' : '−' + st.last.stake + '🪙',
                 st.last.hit ? 'up' : 'down') + '</div>' +
        '<div class="fx45-line">' + this.esc(st.last.line) + '</div></div>';
    }
    const canBet = st.pending.length < st.max;
    h += '<div class="fx45-stakes">' + stakes.map(n =>
      '<button class="fx45-stake' + (n === this._stake ? ' on' : '') + '" data-act="fx45Stake" data-id="x:' + n + '">' +
      n + '🪙</button>').join('') + '</div>';
    clues.forEach(cl => {
      h += '<div class="fx45-clue' + (cl.bright ? ' bright' : '') + '">' +
        '<div class="fx45-clue-t">' + this.esc(cl.emoji + ' ' + cl.name) +
        (cl.bright ? this.tag(this.txt('obsClue', '今晚') + '亮些', 'gold') : '') + '</div>' +
        '<div class="fx45-note">' + this.esc(cl.clue) + '</div>' +
        (cl.hint ? '<div class="fx45-line">' + this.esc(cl.hint) + '</div>' : '') +
        (canBet ? this.b('fx45Bet', this.esc(this.fmt('obsStake', { n:this._stake }, '')), cl.id, 'small')
                : '<span class="fx45-dim">' + this.esc(this.txt('obsAlready', '')) + '</span>') +
        '</div>';
    });
    if (st.history.length){
      h += '<details class="fx45-keep"><summary>' + this.esc(this.txt('obsKeepTitle', '台子上的旧账')) +
        '</summary>' + st.history.slice(0, 8).map(r =>
          '<div class="fx45-row"><span>第 ' + r.day + ' 夜 · ' + this.esc(r.dir) + '</span>' +
          '<span class="' + (r.hit ? 'fx45-net up' : 'fx45-net down') + '">' +
          (r.hit ? '+' : '−') + (r.hit ? r.back : r.stake) + '🪙</span></div>').join('') + '</details>';
    }
    h += '</div>';
    return h;
  },

  /* ---------------- 谷底路牌 / 遗物三选一 ---------------- */
  signpostHTML(f){
    const R = this.R(); if (!R || !f) return '';
    const sp = f.signpost;
    if (!sp || sp.chosen){
      const p = f.relicPick;
      if (p && !p.chosen){
        let h = '<div class="fx45-sign"><div class="card-t">🔮 ' + this.esc(this.txt('relicTitle', '摊开的三件')) + '</div>' +
          '<div class="fx45-note">' + this.esc(this.txt('relicHead', '')) + '</div>';
        const D = (typeof DATA !== 'undefined') ? DATA : null;
        p.ids.forEach(id => {
          const def = D && D.ABYSS_RELIC_MAP ? D.ABYSS_RELIC_MAP[id] : null;
          h += '<div class="fx45-relic"><span class="fx45-relic-t">' +
            this.esc((def && (def.emoji || '🔮')) + ' ' + ((def && def.name) || id)) + '</span>' +
            '<span class="fx45-dim">' + this.esc((def && def.desc) || '') + '</span>' +
            this.b('fx45Relic', this.esc(this.txt('relicTake', '拿这件')), id, 'small gold') + '</div>';
        });
        return h + '</div>';
      }
      return '';
    }
    const defs = R.signDefs();
    let h = '<div class="fx45-sign"><div class="card-t">🪧 ' + this.esc(this.txt('signTitle', '路口的牌')) + '</div>' +
      '<div class="fx45-note">' + this.esc(this.fmt('signHead', { n:sp.floor }, '')) + '</div>';
    sp.opts.forEach((id, i) => {
      const d = defs.find(x => x.id === id) || { name:id, emoji:'·', desc:'' };
      h += '<div class="fx45-opt">' + this.b('fx45Sign', this.esc(d.emoji + ' ' + d.name), i, 'small') +
        '<span class="fx45-dim">' + this.esc(d.desc) + '</span></div>';
    });
    h += '<div class="fx45-note fx45-dim">' + this.esc(this.txt('signSkip', '不挑了，走')) + '</div></div>';
    return h;
  },
  injectSignpost(){
    const body = document.getElementById('sceneBody');
    if (!body) return;
    const R = this.R();
    let sc = '';
    try { sc = this.W() ? this.W().scene : ''; } catch(e){}
    let html = '';
    if (sc === 'abyss' && R){
      try { html = this.signpostHTML(R.ensure()); } catch(e){ html = ''; }
    }
    let host = body.querySelector('.fx45-sign');
    if (!html){ if (host) host.remove(); return; }
    if (!host){
      body.insertAdjacentHTML('afterbegin', '<div class="fx45-sign"></div>');
      host = body.querySelector('.fx45-sign');
    }
    if (host && host._fx45 !== html){ host.innerHTML = html; host._fx45 = html; }
  },

  /* ---------------- 虚拟场景挂载 ---------------- */
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx45Wrapped) return false;
    const self = this, prev = U.renderScene, orig = prev.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.GUILD && sc !== self.OBS) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML(sc));
      setHTML(body, sc === self.GUILD ? self.guildHTML() : self.obsHTML());
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    U.renderScene = wrapped;
    return true;
  },
  patchBar(){
    const U = this.U();
    if (!U || typeof U.renderSceneBar !== 'function' || U.renderSceneBar._fx45Wrapped) return false;
    const self = this, prev = U.renderSceneBar, ob = prev.bind(U);
    const wrapped = function(){
      ob();
      const bar = document.getElementById('sceneBar');
      if (!bar) return;
      let cur = '';
      try { cur = World.w().scene; } catch(e){}
      const row = (bar.closest ? bar.closest('.fx17-bar-row') : null) || bar;
      const defs = [
        { k:'guild', cls:'fx45-chip-guild', sc:self.GUILD, txt:'📜 委托' },
        { k:'obs',   cls:'fx45-chip-obs',   sc:self.OBS,   txt:'🔭 观星' }
      ];
      defs.forEach(d => {
        const cls = 'scene-chip ' + d.cls + (cur === d.sc ? ' active' : '');
        const dup = row.querySelectorAll('.' + d.cls);
        if (dup.length > 1){ for (let i = 1; i < dup.length; i++) dup[i].remove(); }
        const exist = row.querySelector('.' + d.cls);
        if (exist){ exist.className = cls; return; }
        const html = d.k === 'guild'
          ? '<button class="' + cls + '" data-act="fx45GoGuild" data-id="x:guild">' + d.txt + '</button>'
          : '<button class="' + cls + '" data-act="fx45GoObs" data-id="x:observatory">' + d.txt + '</button>';
        const at = row.querySelector('.scene-chip.atlas');
        if (at) at.insertAdjacentHTML('beforebegin', html);
        else row.insertAdjacentHTML('afterbegin', html);
      });
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    U.renderSceneBar = wrapped;
    return true;
  },
  patchUnlock(){
    if (typeof World === 'undefined' || !World || typeof World.sceneUnlocked !== 'function' ||
        World.sceneUnlocked._fx45Wrapped) return false;
    const self = this, prev = World.sceneUnlocked, ou = prev.bind(World);
    const wu = function(id){
      const s = String(id);
      if (s === self.GUILD || s === self.OBS) return true;
      return ou(id);
    };
    this.keep(wu, prev);
    if (!wu._fx29Wrapped) wu._fx29Wrapped = true;
    wu._fx45Wrapped = true;
    World.sceneUnlocked = wu;
    return true;
  },
  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this, A = U.actions;
    if (A.fx45GoGuild && A.fx45GoGuild._fx45) return true;
    const og = A.goScene, os = A.switchScene;
    const enter = function(id){
      if (String(id) !== self.GUILD && String(id) !== self.OBS) return false;
      try { World.w().scene = String(id); } catch(e){ return false; }
      self.refresh();
      return true;
    };
    A.goScene = function(id){
      if (String(id) === self.GUILD || String(id) === self.OBS) return enter(id);
      return typeof og === 'function' ? og(id) : false;
    };
    self.keep(A.goScene, og);
    if (typeof os === 'function'){
      A.switchScene = function(id){
        if (String(id) === self.GUILD || String(id) === self.OBS) return enter(id);
        return os(id);
      };
      self.keep(A.switchScene, os);
    }
    A.fx45GoGuild = function(){ return enter(self.GUILD); };
    A.fx45GoObs   = function(){ return enter(self.OBS); };
    A.fx45Learn = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.learn(self.strip(id));
      if (r.ok) self.noteLine(r.name);
      self.refresh(); return !!(r && r.ok);
    };
    A.fx45Respec = function(){
      const R = self.R(); if (!R) return false;
      const r = R.respec();
      self.noteLine(r.ok ? self.txt('specRespecDone', '') : self.txt('specNoCoins', ''));
      self.refresh(); return !!(r && r.ok);
    };
    A.fx45Deliver = function(id){
      const R = self.R(); if (!R) return false;
      const i = Number(self.strip(id));
      const r = R.guildDeliver(Number.isFinite(i) ? i : -1);
      if (!r.ok && r.why === 'need') self.noteLine(self.txt('guildNeed', '还差') + ' ' + (r.name || '') + ' ×' + (r.n || 0));
      else if (r.ok) self.noteLine(r.line || self.fmt('guildCoin', { n:r.coins }, ''));
      self.refresh(); return !!(r && r.ok);
    };
    A.fx45Stake = function(id){
      const n = Number(self.strip(id));
      if (Number.isFinite(n) && n > 0) self._stake = Math.round(n);
      self.refresh(); return true;
    };
    A.fx45Bet = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.obsBet(self._stake, self.strip(id));
      if (!r.ok){
        self.noteLine(r.why === 'min' ? self.fmt('obsMinBet', { n:R.cfg().obsBetMin || 50 }, '')
          : r.why === 'max' ? self.fmt('obsMaxBet', { n:R.obsMaxBet() }, '')
          : r.why === 'coins' ? self.txt('obsNoCoins', '') : self.txt('obsAlready', ''));
      }
      self.refresh(); return !!(r && r.ok);
    };
    A.fx45Sign = function(id){
      const R = self.R(); if (!R) return false;
      const i = Number(self.strip(id));
      const r = R.chooseSignpost(Number.isFinite(i) ? i : -1);
      if (r.ok) self.noteLine(r.line || '');
      self.refresh(); return !!(r && r.ok);
    };
    A.fx45Relic = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.chooseRelic(self.strip(id));
      if (r.ok) self.noteLine(r.line || (r.name ? r.name : ''));
      self.refresh(); return !!(r && r.ok);
    };
    ['fx45GoGuild','fx45GoObs','fx45Learn','fx45Respec','fx45Deliver',
     'fx45Stake','fx45Bet','fx45Sign','fx45Relic'].forEach(k => { if (A[k]) A[k]._fx45 = true; });
    return true;
  },
  noteLine(msg){ try { if (msg && typeof toast === 'function') toast(String(msg)); } catch(e){} },
  patchTown(){
    const U = this.U();
    if (!U || typeof U.townHTML !== 'function' || U.townHTML._fx45Wrapped) return false;
    const self = this, prev = U.townHTML, orig = prev.bind(U);
    const wrapped = function(){
      let h = '';
      try { h = String(orig()); } catch(e){ return ''; }
      try {
        return h + '<div class="card fx45-town"><div class="card-t">🪧 ' +
          self.esc(self.txt('townCard', '')) + '</div>' +
          '<div class="fx45-btns">' +
          self.b('fx45GoGuild', '📜 ' + self.esc(self.txt('guildTitle', '委托行')), self.GUILD, 'small') +
          self.b('fx45GoObs', '🔭 ' + self.esc(self.txt('obsTitle', '观星台')), self.OBS, 'small') +
          '</div></div>';
      } catch(e){ return h; }
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },
  patchMap(){
    const F = (typeof FX29 !== 'undefined' && FX29) ? FX29 : null;
    if (!F || typeof F.mapEntries !== 'function' || F.mapEntries._fx45Wrapped) return false;
    const self = this, prev = F.mapEntries, orig = prev.bind(F);
    const wrapped = function(){
      const list = orig() || [];
      const add = [
        { scene:self.GUILD, label:self.txt('mapGuild', '委托行'), em:'📜', desc:self.txt('mapGuildDesc', ''),
          keys:['委托行','货单','木牌','撕单','星尘','手艺','委托'] },
        { scene:self.OBS, label:self.txt('mapObs', '观星台'), em:'🔭', desc:self.txt('mapObsDesc', ''),
          keys:['观星台','看星','押注','星象','方位','今晚'] }
      ];
      add.forEach(e => { if (!list.some(x => x && String(x.scene) === e.scene)) list.push(Object.assign({ sub:'' }, e)); });
      return list;
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    F.mapEntries = wrapped;
    return true;
  },
  patchSignpost(){
    const U = this.U();
    if (!U || typeof U.renderWorld !== 'function' || U.renderWorld._fx45Wrapped) return false;
    const self = this, prev = U.renderWorld, orig = prev.bind(U);
    const wrapped = function(){
      const r = orig.apply(U, arguments);
      try { self.injectSignpost(); } catch(e){}
      return r;
    };
    this.keep(wrapped, prev);
    wrapped._fx45Wrapped = true;
    U.renderWorld = wrapped;
    return true;
  },

  boot(){
    try { const R = this.R(); if (R) R.install(); } catch(e){ console.warn('[ui45 install]', e); }
    try { this.patchScene(); } catch(e){ console.warn('[ui45 scene]', e); }
    try { this.patchBar(); } catch(e){ console.warn('[ui45 bar]', e); }
    try { this.patchUnlock(); } catch(e){ console.warn('[ui45 unlock]', e); }
    try { this.patchActions(); } catch(e){ console.warn('[ui45 acts]', e); }
    try { this.patchTown(); } catch(e){ console.warn('[ui45 town]', e); }
    try { this.patchMap(); } catch(e){ console.warn('[ui45 map]', e); }
    try { this.patchSignpost(); } catch(e){ console.warn('[ui45 sign]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.UI45 = UI45;
try { UI45.boot(); } catch(e){ console.warn('[ui45 boot]', e); }
