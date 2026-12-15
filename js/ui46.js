/* =========================================================
   ui46.js —— FX4.6「谷口夜市」界面层
   一个虚拟场景 festival，里头四个摊位页签。
   不进 DATA.SCENES；顶栏只钉一个短 chip 在 .fx17-bar-row。
   所有按钮 data-id 带 f: 前缀，避开摆放系统按裸 id 扫人。
   renderScene 在最外层直接接管夜市场景，不进下层链。
   加载顺序：ui45.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI46 = {
  FEST:'festival',
  _tab:'claw',
  _machine:0,
  _raceStake:100,
  _tossStake:90,
  _last:'',

  U(){ return (typeof UI !== 'undefined' && UI) ? UI : null; },
  R(){ return (typeof FX46 !== 'undefined' && FX46) ? FX46 : ((typeof window !== 'undefined') ? window.FX46 : null); },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  txt(k, d){ const R = this.R(); return R ? R.txt(k, d) : (d || ''); },
  fmt(k, v, d){ const R = this.R(); return R ? R.fmt(k, v, d) : (d || ''); },
  esc(s){
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  },
  keep(dst, src){
    if (!src || !dst) return dst;
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0 && k !== '_fx46Wrapped') dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  b(act, label, id, cls){
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '"' +
      (id === undefined || id === null ? '' : ' data-id="f:' + this.esc(String(id)) + '"') +
      '>' + label + '</button>';
  },
  strip(id){ return String(id === undefined || id === null ? '' : id).replace(/^f:/, ''); },
  refresh(){
    try { if (typeof World !== 'undefined' && World && typeof World.refresh === 'function') World.refresh(); }
    catch(e){ try { if (typeof renderAll === 'function') renderAll(); } catch(e2){} }
  },
  noteLine(msg){ try { if (msg && typeof toast === 'function') toast(String(msg)); } catch(e){} },
  card(title, inner, cls){
    return '<div class="card ' + (cls || 'fx46-card') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
  },
  tag(s, cls){ return '<span class="fx46-tag ' + (cls || '') + '">' + this.esc(s) + '</span>'; },
  row(label, right){
    return '<div class="fx46-row"><span>' + label + '</span><span>' + (right || '') + '</span></div>';
  },

  /* ---------------- 场景头：今晚哪摊热闹 ---------------- */
  headHTML(){
    const R = this.R(); if (!R) return '';
    const b = R.buzz(R.day()), st = R.boothState(), ec = R.econState();
    const hotName = b.hot === 'claw' ? this.txt('tabClaw', '布偶机')
      : b.hot === 'race' ? this.txt('tabRace', '萝卜杯') : this.txt('tabToss', '滚球摊');
    const stalls = [
      { k:'claw', n:this.txt('tabClaw', '布偶机') },
      { k:'race', n:this.txt('tabRace', '萝卜杯') },
      { k:'toss', n:this.txt('tabToss', '滚球摊') }
    ];
    const buzzRow = this.txt('buzzTitle', '今晚') + ' · ' + stalls.map(s =>
      s.n + ' ' + (b.levels[s.k] === 2 ? this.txt('buzzHot', '热闹') : this.txt('buzzQuiet', '清静'))).join(' · ');
    const net = ec.net < 0 ? this.fmt('netDown', { n:Math.abs(ec.net) }, '−' + Math.abs(ec.net) + '🪙')
      : this.fmt('netUp', { n:ec.net }, '+' + ec.net + '🪙');
    return '<div class="fx46-head">' +
      '<div class="fx46-head-t">🎪 ' + this.esc(this.txt('festTitle', '谷口夜市')) +
        this.tag(this.txt('buzzHot', '热闹') + ' · ' + hotName, 'gold') + '</div>' +
      '<div class="fx46-sub">' + this.esc(this.txt('festHead', '')) + '</div>' +
      '<div class="fx46-buzz">' + this.esc(buzzRow) + '</div>' +
      (b.line ? '<div class="fx46-line">' + this.esc(b.line) + '</div>' : '') +
      '<div class="fx46-head-n">' +
        this.tag(this.fmt('stampLeft', { n:st.stamps }, '攒了 ' + st.stamps + ' 枚')) +
        this.tag(this.fmt('stampToday', { n:st.today, m:st.max }, '')) +
        this.tag(this.txt('netToday', '') + ' ' + this.esc(net), ec.net < 0 ? 'down' : 'up') +
      '</div></div>';
  },
  tabsHTML(){
    const keys = [
      { k:'claw',  t:this.txt('tabClaw', '布偶机'),   e:'🧸' },
      { k:'race',  t:this.txt('tabRace', '萝卜杯'),   e:'🥕' },
      { k:'toss',  t:this.txt('tabToss', '滚球摊'),   e:'🎳' },
      { k:'booth', t:this.txt('tabBooth', '换点东西'), e:'🎟' }
    ];
    return '<div class="fx46-tabs">' + keys.map(x =>
      '<button class="fx46-tab' + (this._tab === x.k ? ' on' : '') +
      '" data-act="fx46Tab" data-id="f:' + x.k + '">' + x.e + ' ' + this.esc(x.t) + '</button>').join('') + '</div>';
  },

  /* ---------------- 布偶机 ---------------- */
  clawHTML(){
    const R = this.R(); if (!R) return '';
    const st = R.clawState(), ms = R.machines(R.day());
    if (this._machine < 0 || this._machine >= ms.length) this._machine = 0;
    let h = '<div class="fx46-claw">' +
      '<div class="card-t">' + this.esc(this.txt('clawTitle', '布偶机')) +
      this.tag(st.plays + '/' + st.max) + '</div>' +
      '<div class="fx46-note">' + this.esc(this.fmt('clawHead', { n:st.cost }, '')) + '</div>' +
      (R.coins() < st.cost ? '<div class="fx46-dim">' + this.esc(this.txt('clawNoCoins', '')) + '</div>' : '');
    if (this._last) h += '<div class="fx46-last">' + this.esc(this._last) + '</div>';
    h += '<div class="fx46-machines">';
    ms.forEach(m => {
      const on = m.i === this._machine;
      h += '<div class="fx46-machine' + (on ? ' on' : '') + '">' +
        '<div class="fx46-machine-t">' + this.esc(m.name) +
          (m.seriesName ? this.tag(m.seriesName) : '') + '</div>' +
        '<div class="fx46-note">' + this.esc(m.hint) + '</div>' +
        (on ? '<div class="fx46-dim">' + this.esc(this.txt('clawOn', '')) + '</div>'
            : this.b('fx46Machine', this.esc(this.txt('clawMachine', '换一台')), m.i, 'small')) +
        '</div>';
    });
    h += '</div>';
    const pityLeft = Math.max(0, st.pity - 1 - st.miss);
    h += '<div class="fx46-streak">' + this.esc(this.fmt('clawStreak', { n:st.miss }, '')) +
      (pityLeft <= 0 ? this.tag(this.txt('clawPityHint', ''), 'gold') : '') + '</div>';
    const can = st.plays < st.max;
    h += '<div class="fx46-btns">' +
      (can ? this.b('fx46Claw', this.esc(this.fmt('clawPlay', { n:st.cost }, '')), '', 'gold')
           : '<span class="fx46-dim">' + this.esc(this.txt('clawDayFull', '')) + '</span>') +
      '</div>';
    /* 柜子 */
    const col = R.collection(), plushes = R.plushes();
    const owned = plushes.filter(p => R.owned(p.id) > 0);
    h += '<div class="fx46-cabinet' + (R.boothState().theme ? ' themed' : '') + '">' +
      '<div class="card-t">🗄 ' + this.esc(this.txt('clawCabinet', '柜子里的')) +
      this.tag(owned.length + '/' + plushes.length) + '</div>';
    if (!owned.length) h += '<div class="fx46-note">' + this.esc(this.txt('clawEmpty', '')) + '</div>';
    else {
      h += '<div class="fx46-plush-grid">';
      owned.forEach(p => { h += '<div class="fx46-plush" title="' + this.esc(p.line) + '">' +
        '<span class="fx46-plush-e">' + this.esc(p.emoji) + '</span>' +
        '<span class="fx46-plush-n">' + this.esc(p.name) +
        (R.owned(p.id) > 1 ? this.esc(this.fmt('clawOwned', { n:R.owned(p.id) }, '')) : '') +
        '</span></div>'; });
      h += '</div>';
    }
    R.series().forEach(s => {
      if (R.seriesDone(s.id)) h += '<div class="fx46-line">' +
        this.tag(this.txt('clawSetDone', ''), 'gold') + this.esc(s.emoji + ' ' + s.done) + '</div>';
    });
    h += '</div></div>';
    return h;
  },

  /* ---------------- 萝卜杯 ---------------- */
  raceHTML(){
    const R = this.R(); if (!R) return '';
    const st = R.raceState(), card = st.card;
    const stakes = [50, 100, 200, 400].filter(n => n >= st.min && n <= st.maxBet);
    if (stakes.indexOf(this._raceStake) < 0) this._raceStake = stakes.length ? stakes[0] : st.min;
    let h = '<div class="fx46-race">' +
      '<div class="card-t">' + this.esc(this.txt('raceTitle', '萝卜杯')) +
      this.tag(st.bets + '/' + st.max) + '</div>' +
      '<div class="fx46-note">' + this.esc(this.txt('raceHead', '')) + '</div>';
    if (st.last){
      h += '<div class="fx46-result' + (st.last.hit ? ' hit' : '') + '">' +
        '<div class="card-t">' + this.esc(this.txt('raceResult', '上一场')) +
        this.tag(st.last.hit ? '+' + st.last.back + '🪙' : '−' + st.last.stake + '🪙',
                 st.last.hit ? 'up' : 'down') + '</div>' +
        '<div class="fx46-line">' + this.esc(st.last.line) + '</div>' +
        '<div class="fx46-beats"><div class="fx46-dim">' +
        this.esc(this.txt('raceBeatLine', '')) + '</div>' + st.last.beats.map(x =>
          '<div>' + this.esc(x) + '</div>').join('') + '</div></div>';
    }
    h += '<div class="fx46-gossip"><div class="card-t">🗣 ' + this.esc(this.txt('raceGossip', '')) + '</div>' +
      card.gossip.map(g => '<div class="fx46-line">' + this.esc(g) + '</div>').join('') + '</div>';
    h += '<div class="fx46-stakes">' + this.esc(this.txt('raceStake', '')) + ' ' + stakes.map(n =>
      '<button class="fx46-stake' + (n === this._raceStake ? ' on' : '') +
      '" data-act="fx46RaceStake" data-id="f:' + n + '">' + n + '🪙</button>').join('') + '</div>';
    const can = st.bets < st.max;
    h += '<div class="fx46-runners"><div class="card-t">🐾 ' + this.esc(this.txt('raceRunners', '')) + '</div>';
    card.runners.forEach(r => {
      const long = r.odds >= 3;
      h += '<div class="fx46-runner">' +
        '<span class="fx46-runner-n">' + this.esc(r.emoji + ' ' + r.name) +
          (long ? this.tag(this.txt('raceLongshot', '冷门')) : '') + '</span>' +
        '<span class="fx46-dim">' + this.esc(r.trait) + '</span>' +
        '<span class="fx46-odds">' + this.esc(this.fmt('raceOdds', { n:r.odds.toFixed(2) }, '')) + '</span>' +
        (can ? this.b('fx46RaceBet', this.esc(this.fmt('raceBet', { n:this._raceStake }, '')), r.id, 'small')
             : '<span class="fx46-dim">' + this.esc(this.txt('raceDayFull', '')) + '</span>') +
        '</div>';
    });
    h += '</div></div>';
    return h;
  },

  /* ---------------- 滚球摊 ---------------- */
  tossHTML(){
    const R = this.R(); if (!R) return '';
    const st = R.tossState(), card = st.card;
    const stakes = [30, 90, 180, 300].filter(n => n >= st.min && n <= st.maxBet);
    if (stakes.indexOf(this._tossStake) < 0) this._tossStake = stakes.length ? stakes[0] : st.min;
    const picks = st.picks, k = Math.max(1, picks.length);
    const unit = Math.floor(this._tossStake / k);
    let h = '<div class="fx46-toss">' +
      '<div class="card-t">' + this.esc(this.txt('tossTitle', '滚球摊')) +
      this.tag(st.bets + '/' + st.max) + '</div>' +
      '<div class="fx46-note">' + this.esc(this.txt('tossHead', '')) + '</div>';
    if (st.last){
      h += '<div class="fx46-result' + (st.last.hit ? ' hit' : '') + '">' +
        '<div class="card-t">' + this.esc(this.txt('tossResult', '上一球')) +
        this.tag(st.last.hit ? '+' + st.last.back + '🪙' : '−' + st.last.stake + '🪙',
                 st.last.hit ? 'up' : 'down') + '</div>' +
        '<div class="fx46-line">' + this.esc(st.last.line) + ' ' +
        this.esc(st.last.winnerName) + '</div></div>';
    }
    h += '<div class="fx46-stakes">' + stakes.map(n =>
      '<button class="fx46-stake' + (n === this._tossStake ? ' on' : '') +
      '" data-act="fx46TossStake" data-id="f:' + n + '">' + n + '🪙</button>').join('') + '</div>';
    h += '<div class="fx46-grid">';
    card.cells.forEach(c => {
      const on = picks.indexOf(c.id) >= 0;
      h += '<button class="fx46-cell' + (on ? ' on' : '') +
        '" title="' + this.esc(on ? this.txt('tossPicked', '') : this.txt('tossPick', '')) +
        '" data-act="fx46TossPick" data-id="f:' + c.id + '">' +
        '<span class="fx46-cell-e">' + this.esc(c.emoji) + '</span>' +
        '<span class="fx46-cell-n">' + this.esc(c.name) + '</span>' +
        '<span class="fx46-cell-o">' + this.esc(c.odds.toFixed(1)) + '</span></button>';
    });
    h += '</div>';
    h += '<div class="fx46-row"><span>' + this.esc(this.fmt('tossSplit', { k:k, n:unit }, '')) + '</span>' +
      this.b('fx46TossClear', this.esc(this.txt('tossClear', '重选')), '', 'small ghost') + '</div>';
    const can = st.bets < st.max;
    h += '<div class="fx46-btns">' +
      (can ? this.b('fx46TossBet', this.esc(this.fmt('tossBet', { n:this._tossStake }, '')), '', 'gold')
           : '<span class="fx46-dim">' + this.esc(this.txt('tossDayFull', '')) + '</span>') +
      '</div></div>';
    return h;
  },

  /* ---------------- 印花兑换 + 手札 ---------------- */
  boothHTML(){
    const R = this.R(); if (!R) return '';
    const st = R.boothState(), costs = st.costs;
    let h = '<div class="fx46-booth">' +
      '<div class="card-t">' + this.esc(this.txt('boothTitle', '换点东西')) +
      this.tag(this.txt('stampTitle', '印花')) + '</div>' +
      '<div class="fx46-note">' + this.esc(this.txt('boothHead', '')) + '</div>' +
      '<div class="fx46-note fx46-dim">' + this.esc(this.txt('stampNote', '')) + '</div>';
    h += this.row(this.esc(this.fmt('stampLeft', { n:st.stamps }, '')),
      this.b('fx46Redeem', this.esc(this.fmt('boothNote', { n:costs.note }, '')), 'note', 'small'));
    h += this.row(this.esc(st.theme ? this.txt('boothThemeOn', '') : ''),
      this.b('fx46Redeem', this.esc(this.fmt('boothTheme', { n:costs.theme }, '')), 'theme', 'small'));
    h += this.row('', this.b('fx46Redeem',
      this.esc(this.fmt('boothReplay', { n:costs.replay }, '')), 'replay', 'small'));
    const j = R.journal();
    h += '<div class="fx46-journal"><div class="card-t">📓 ' +
      this.esc(this.txt('journalTitle', '')) + '</div>';
    if (!j.length) h += '<div class="fx46-note">' + this.esc(this.txt('journalEmpty', '')) + '</div>';
    else j.slice(0, 10).forEach(x => {
      h += '<div class="fx46-line"><span class="fx46-dim">第 ' + this.esc(String(x.day)) + ' 晚 · </span>' +
        this.esc(x.text) + '</div>';
    });
    h += '</div></div>';
    return h;
  },
  festivalHTML(){
    const R = this.R();
    return '<div class="fx46-fest">' + (R ? this.headHTML() : '') + this.tabsHTML() +
      (this._tab === 'race' ? this.raceHTML()
       : this._tab === 'toss' ? this.tossHTML()
       : this._tab === 'booth' ? this.boothHTML() : this.clawHTML()) + '</div>';
  },

  /* ---------------- 虚拟场景挂载 ---------------- */
  patchScene(){
    const U = this.U();
    if (!U || typeof U.renderScene !== 'function' || U.renderScene._fx46Wrapped) return false;
    const self = this, prev = U.renderScene, orig = prev.bind(U);
    const wrapped = function(){
      let sc = '';
      try { sc = World.w().scene; } catch(e){}
      if (sc !== self.FEST) return orig();
      const body = document.getElementById('sceneBody');
      if (!body) return orig();
      const keep = this._resetScroll ? 0 : body.scrollTop;
      this._resetScroll = false;
      const head = document.getElementById('sceneHead');
      if (head && typeof setHTML === 'function') setHTML(head, self.headHTML());
      setHTML(body, self.festivalHTML());
      body.scrollTop = keep;
      if (Array.isArray(this.afterRender)) this.afterRender.forEach(fn => { try { fn(); } catch(e){} });
    };
    this.keep(wrapped, prev);
    wrapped._fx46Wrapped = true;
    U.renderScene = wrapped;
    return true;
  },
  patchBar(){
    const U = this.U();
    if (!U || typeof U.renderSceneBar !== 'function' || U.renderSceneBar._fx46Wrapped) return false;
    const self = this, prev = U.renderSceneBar, ob = prev.bind(U);
    const wrapped = function(){
      ob();
      const bar = document.getElementById('sceneBar');
      if (!bar) return;
      let cur = '';
      try { cur = World.w().scene; } catch(e){}
      const row = (bar.closest ? bar.closest('.fx17-bar-row') : null) || bar;
      const cls = 'scene-chip fx46-chip-festival' + (cur === self.FEST ? ' active' : '');
      const dup = row.querySelectorAll('.fx46-chip-festival');
      if (dup.length > 1){ for (let i = 1; i < dup.length; i++) dup[i].remove(); }
      const exist = row.querySelector('.fx46-chip-festival');
      if (exist){ exist.className = cls; }
      else {
        const html = '<button class="' + cls + '" data-act="fx46GoFest" data-id="f:festival">🎪 夜市</button>';
        const anchor = row.querySelector('.scene-chip.atlas');
        if (anchor) anchor.insertAdjacentHTML('beforebegin', html);
        else row.insertAdjacentHTML('afterbegin', html);
      }
      /* 各层各自往常驻行插 chip：酒馆那层是「插在当前 active 后面」，
         多个常驻入口并存时位置会跟着场景漂，酒馆会被挤到队尾。
         最外层统一排一次，图鉴永远在最后，前四个入口位置不再跳。 */
      const anchor = row.querySelector('.scene-chip.atlas');
      if (anchor){
        ['.fx41-chip', '.fx45-chip-guild', '.fx45-chip-obs', '.fx46-chip-festival']
          .forEach(sel => {
            const el = row.querySelector(sel);
            if (el && el !== anchor){ try { row.insertBefore(el, anchor); } catch(e){} }
          });
      }
    };
    this.keep(wrapped, prev);
    wrapped._fx46Wrapped = true;
    U.renderSceneBar = wrapped;
    return true;
  },
  patchUnlock(){
    if (typeof World === 'undefined' || !World || typeof World.sceneUnlocked !== 'function' ||
        World.sceneUnlocked._fx46Wrapped) return false;
    const self = this, prev = World.sceneUnlocked, ou = prev.bind(World);
    const wu = function(id){
      if (String(id) === self.FEST) return true;
      return ou(id);
    };
    this.keep(wu, prev);
    if (!wu._fx29Wrapped) wu._fx29Wrapped = true;
    wu._fx46Wrapped = true;
    World.sceneUnlocked = wu;
    return true;
  },
  patchActions(){
    const U = this.U(); if (!U || !U.actions) return false;
    const self = this, A = U.actions;
    if (A.fx46GoFest && A.fx46GoFest._fx46) return true;
    const og = A.goScene, os = A.switchScene;
    const enter = function(id){
      if (String(id) !== self.FEST) return false;
      try { World.w().scene = self.FEST; } catch(e){ return false; }
      self.refresh();
      return true;
    };
    A.goScene = function(id){
      if (String(id) === self.FEST) return enter(id);
      return typeof og === 'function' ? og(id) : false;
    };
    self.keep(A.goScene, og);
    if (typeof os === 'function'){
      A.switchScene = function(id){
        if (String(id) === self.FEST) return enter(id);
        return os(id);
      };
      self.keep(A.switchScene, os);
    }
    A.fx46GoFest = function(){ return enter(self.FEST); };
    A.fx46Tab = function(id){
      const k = self.strip(id);
      if (['claw','race','toss','booth'].indexOf(k) >= 0){ self._tab = k; self._last = ''; }
      self.refresh(); return true;
    };
    A.fx46Machine = function(id){
      const n = Number(self.strip(id));
      if (Number.isFinite(n)) self._machine = Math.max(0, Math.floor(n));
      self.refresh(); return true;
    };
    A.fx46Claw = function(){
      const R = self.R(); if (!R) return false;
      const r = R.clawPlay(self._machine);
      self._last = r.ok ? (r.line + (r.plush ? ' ' + r.plush.emoji + ' ' + r.plush.name : '') +
        (r.setDone ? ' ' + r.setDone : '')) : self.whyLine(r);
      self.refresh(); return !!(r && r.ok);
    };
    A.fx46RaceStake = function(id){
      const n = Number(self.strip(id));
      if (Number.isFinite(n) && n > 0) self._raceStake = Math.round(n);
      self.refresh(); return true;
    };
    A.fx46RaceBet = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.raceBet(self._raceStake, self.strip(id));
      self._last = r.ok ? (r.beats.join(' ') + ' ' + r.line) : self.whyLine(r);
      self.refresh(); return !!(r && r.ok);
    };
    A.fx46TossStake = function(id){
      const n = Number(self.strip(id));
      if (Number.isFinite(n) && n > 0) self._tossStake = Math.round(n);
      self.refresh(); return true;
    };
    A.fx46TossPick = function(id){
      const R = self.R(); if (!R) return false;
      R.tossToggle(self.strip(id));
      self.refresh(); return true;
    };
    A.fx46TossClear = function(){
      const R = self.R(); if (R) R.tossClear();
      self.refresh(); return true;
    };
    A.fx46TossBet = function(){
      const R = self.R(); if (!R) return false;
      const r = R.tossBet(self._tossStake, R.tossState().picks);
      self._last = r.ok ? (r.line + ' ' + (r.winnerName || '')) : self.whyLine(r);
      self.refresh(); return !!(r && r.ok);
    };
    A.fx46Redeem = function(id){
      const R = self.R(); if (!R) return false;
      const r = R.boothRedeem(self.strip(id));
      self._last = r.ok ? (r.line || self.txt('boothGot', '')) : self.whyLine(r);
      self.refresh(); return !!(r && r.ok);
    };
    ['fx46GoFest','fx46Tab','fx46Machine','fx46Claw','fx46RaceStake','fx46RaceBet',
     'fx46TossStake','fx46TossPick','fx46TossClear','fx46TossBet','fx46Redeem']
      .forEach(k => { if (A[k]) A[k]._fx46 = true; });
    return true;
  },
  whyLine(r){
    if (!r) return '';
    const R = this.R();
    if (r.why === 'coins') return this.txt('noCoins', '兜里不够。');
    if (r.why === 'stamps') return this.txt('boothNoStamp', '印花不够。');
    if (r.why === 'cap') return this.txt('dailyCap', '今天在摊子上花得够多了。');
    if (r.why === 'day') return this.txt('clawDayFull', '今天玩得够久了，明晚再来。');
    if (r.why === 'need') return this.txt('tossNeedPick', '先挑一格');
    if (r.why === 'pickMax') return this.fmt('tossPickMax', { n:r.max }, '');
    if (r.why === 'min') return this.fmt('betMin', { n:r.min }, '');
    if (r.why === 'max') return this.fmt('betMax', { n:r.max }, '');
    return R ? '' : '';
  },
  patchTown(){
    const U = this.U();
    if (!U || typeof U.townHTML !== 'function' || U.townHTML._fx46Wrapped) return false;
    const self = this, prev = U.townHTML, orig = prev.bind(U);
    const wrapped = function(){
      let h = '';
      try { h = String(orig()); } catch(e){ return ''; }
      try {
        return h + '<div class="card fx46-town"><div class="card-t">🎪 ' +
          self.esc(self.txt('townCard', '')) + '</div>' +
          '<div class="fx46-note">' + self.esc(self.txt('townDesc', '')) + '</div>' +
          '<div class="fx46-btns">' +
          self.b('fx46GoFest', '🎪 ' + self.esc(self.txt('festTitle', '谷口夜市')), self.FEST, 'small') +
          '</div></div>';
      } catch(e){ return h; }
    };
    this.keep(wrapped, prev);
    wrapped._fx46Wrapped = true;
    U.townHTML = wrapped;
    return true;
  },
  patchMap(){
    const F = (typeof FX29 !== 'undefined' && FX29) ? FX29 : null;
    if (!F || typeof F.mapEntries !== 'function' || F.mapEntries._fx46Wrapped) return false;
    const self = this, prev = F.mapEntries, orig = prev.bind(F);
    const wrapped = function(){
      const list = orig() || [];
      if (!list.some(x => x && String(x.scene) === self.FEST))
        list.push({ scene:self.FEST, sub:'', label:self.txt('mapFest', '谷口夜市'),
          em:'🎪', desc:self.txt('mapFestDesc', ''),
          keys:['谷口夜市','夜市','布偶机','萝卜杯','滚球','印花','摊子','柜子'] });
      return list;
    };
    this.keep(wrapped, prev);
    wrapped._fx46Wrapped = true;
    F.mapEntries = wrapped;
    return true;
  },

  boot(){
    try { const R = this.R(); if (R) R.install(); } catch(e){ console.warn('[ui46 install]', e); }
    try { this.patchScene(); } catch(e){ console.warn('[ui46 scene]', e); }
    try { this.patchBar(); } catch(e){ console.warn('[ui46 bar]', e); }
    try { this.patchUnlock(); } catch(e){ console.warn('[ui46 unlock]', e); }
    try { this.patchActions(); } catch(e){ console.warn('[ui46 acts]', e); }
    try { this.patchTown(); } catch(e){ console.warn('[ui46 town]', e); }
    try { this.patchMap(); } catch(e){ console.warn('[ui46 map]', e); }
    return true;
  }
};

if (typeof window !== 'undefined') window.UI46 = UI46;
try { UI46.boot(); } catch(e){ console.warn('[ui46 boot]', e); }
