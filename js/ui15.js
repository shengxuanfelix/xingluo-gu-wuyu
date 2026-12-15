/* =========================================================
   星洛谷狂想曲 FX1.8 · 谷底深渊扩展 · 界面层
   ---------------------------------------------------------
   准备页整块重写：不再是一张「开始下潜」的卡，
   改成一条可以选的路线 + 本次下潜的生命 / 遗物 / 分段进度。
   事件、营火、宝箱都用 picker 面板承载，选项带代价提示。
   ========================================================= */
const UI15 = {
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  },
  cfg(){ return DATA.FX18 || {}; },

  /* =========================================================
     一、准备页
     ========================================================= */
  prepHTML(){
    try { UI14.healStale(); } catch(e){}

    /* 战斗中就交给 UI14 的面板，不在这里动 */
    const a = FX14.abyss();
    const b = UI14.battleRef();
    if (b){
      try { return UI14.battleHTML(b); } catch(e){ console.error('[fx18 battle html]', e); }
    }

    const r = FX18.ensure();
    if (!r.active) return this.startHTML();
    return this.forkHTML();
  },

  hpBar(cur, mx, cls){
    const pct = mx > 0 ? Math.max(0, Math.min(100, cur / mx * 100)) : 0;
    const tone = pct <= 25 ? ' low' : (pct <= 55 ? ' mid' : '');
    return '<div class="fx18-hp' + tone + (cls ? ' ' + cls : '') + '">' +
      '<i style="width:' + pct.toFixed(1) + '%"></i>' +
      '<b>' + Math.max(0, Math.round(cur)) + ' / ' + Math.round(mx) + '</b></div>';
  },

  relicStrip(compact){
    const list = FX18.relicList();
    if (!list.length){
      return compact ? '' : '<div class="fx18-relics"><span class="fx18-rel-empty">还没有遗物 · 事件、宝箱、精英那里能找到</span></div>';
    }
    return '<div class="fx18-relics' + (compact ? ' compact' : '') + '">' +
      list.map(x => '<span class="fx18-relic r' + (x.rarity || 1) + '" title="' +
        this.esc(x.desc) + '"><i>' + x.emoji + '</i>' + this.esc(x.name) + '</span>').join('') +
      '</div>';
  },

  /* 未开始下潜：说明 + 流派选择 + 遗物 + 上次战绩 */
  startHTML(){
    const a = FX14.abyss();
    const f = Math.max(1, Math.min(FX18.floors(), a.floor || 1));
    const mx = FX18.maxHp();
    const preset = FX18.deckPreset();
    const decks = DATA.FX18_DECKS || [];

    let h = '<div class="fx18-start">' +
      '<div class="fx18-start-h"><span class="fx18-big">↓</span>' +
        '<div><b>第 ' + f + ' 层 · ' + this.esc(UI14.layerName(f)) + '</b>' +
        '<span>这次下去要连续走 ' + (this.cfg().nodesPerFloor || 3) + ' 段，生命不会自己回满</span></div></div>' +
      '<div class="fx18-start-meta">' +
        '<span>生命上限 <b>' + mx + '</b></span>' +
        '<span>起始能量 <b>' + (() => { try { return FX14.metaGrowth().energy + (FX18.relicBonus().energy || 0); } catch(e){ return 3; } })() + '</b></span>' +
        '<span>卡组 <b>' + (() => { try { return FX14.deck().length; } catch(e){ return 10; } })() + ' 张</b></span>' +
        '<span>遗物 <b>' + FX18.relicList().length + '/' + (this.cfg().relicMax || 6) + '</b></span>' +
      '</div>' +
      '<div class="fx18-start-note">每场小胜回 ' + Math.round((this.cfg().winHealPct || 0.08) * 100) +
        '% 生命，营火回 ' + Math.round((this.cfg().restHealPct || 0.32) * 100) +
        '%，守住一层再补 ' + Math.round(((this.cfg().guardHealPct || 0.18) +
          (this.cfg().floorClearHealPct || 0.22)) * 100) + '%。' +
        '路线自己选，走错了就是拿命填。</div>' +
      '<div class="fx18-start-act">' +
        '<button class="fx18-go" data-act="fx18Begin">🃏 从这里下去</button>' +
        ((a.best || 0) > 0 ? '<span class="fx18-best">最深 ' + (a.best || 0) + ' 层' +
          (a.cleared ? ' · 已抵谷底' : '') + '</span>' : '') +
      '</div>' +
    '</div>';

    /* 流派 */
    let d = '<div class="fx18-decks">';
    decks.forEach(x => {
      d += '<button class="fx18-deck' + (x.id === preset ? ' on' : '') + '" data-act="fx18Deck" data-id="' + x.id + '">' +
        '<span>' + x.emoji + '</span><b>' + this.esc(x.name) + '</b>' +
        '<em>' + this.esc(x.desc) + '</em></button>';
    });
    d += '</div>';
    h += '<div class="card"><div class="card-t">🃏 起始流派 <span class="ct-x">开局卡组决定这一趟怎么打</span></div>' +
      '<div class="card-d">换流派会整体替换卡组，只在开始下潜前可以改。之后靠事件、营火、精英往里加牌。</div>' +
      d + '</div>';

    h += '<div class="card"><div class="card-t">🗿 带下去的遗物</div>' + this.relicStrip() +
      '<div class="card-d">遗物跨下潜保留；力竭时会碎掉一件。</div></div>';

    /* 12 层进度 + 下一层奖励预告：玩家要知道再往下值不值 */
    try { h += UI14.floorTrack(a); } catch(e){ console.error('[fx18 track]', e); }
    try { h += UI14.lastResultLine(); } catch(e){}

    h += this.weaponCard();
    h += this.deckCard();
    return h;
  },

  /* 本次下潜进行中：状态 + 岔路 */
  forkHTML(){
    const a = FX14.abyss();
    const r = FX18.ensure();
    const f = Math.max(1, Math.min(FX18.floors(), a.floor || 1));
    const mx = FX18.maxHp();
    const hp = FX18.hp();
    const step = Math.max(1, Math.min(this.cfg().nodesPerFloor || 3, r.step || 1));
    const total = this.cfg().nodesPerFloor || 3;

    let dots = '';
    for (let i = 1; i <= total; i++){
      dots += '<span class="fx18-dot' + (i < step ? ' done' : '') + (i === step ? ' cur' : '') + '"></span>';
    }

    /* 场景头已经写了「第 N/12 层 · 层名 · 第 N/3 段」和血量，
       这里不再重复，只留一条醒目的生命条 + 分段圆点 + 撤退。 */
    let h = '<div class="fx18-status">' +
      '<div class="fx18-status-l">' +
        '<div class="fx18-status-t">本次下潜 · 生命</div>' +
        this.hpBar(hp, mx) +
      '</div>' +
      '<div class="fx18-status-r"><div class="fx18-dots">' + dots + '</div>' +
        '<button class="fx18-retreat" data-act="fx18Flee" title="离开这次下潜，层数不变，遗物保留">撤退</button></div>' +
    '</div>';

    h += this.relicStrip(true);

    /* 岔路 */
    const chs = r.choices || [];
    h += '<div class="fx18-fork"><div class="fx18-fork-h">这一步怎么走' +
      (step >= total ? ' <span class="fx18-warn">层末 · 出口被堵住了</span>' : '') + '</div>';
    if (!chs.length){
      h += '<div class="card-d">路线没有生成，点下面重新整理一次。</div>' +
        '<div class="fx18-fork-f"><button class="fx18-go small" data-act="fx18Restart">重新整理行装</button></div>';
    } else {
      h += '<div class="fx18-choices">';
      chs.forEach((c, i) => {
        const cls = c.type === 'elite' ? ' elite' : (c.type === 'guard' ? ' guard'
          : (c.type === 'event' ? ' event' : (c.type === 'rest' ? ' rest' : (c.type === 'treasure' ? ' chest' : ' battle'))));
        const tag = { battle:'战斗', guard:'守卫', elite:'精英', event:'事件', rest:'营火', treasure:'宝箱' }[c.type] || '';
        h += '<button class="fx18-ch' + cls + '" data-act="fx18Pick" data-id="' + i + '">' +
          '<span class="fx18-ch-k">' + (i + 1) + '</span>' +
          '<span class="fx18-ch-em">' + (c.emoji || '❓') + '</span>' +
          '<span class="fx18-ch-t">' + this.esc(c.title || '') + '</span>' +
          '<span class="fx18-ch-s">' + this.esc(c.sub || '') + '</span>' +
          '<span class="fx18-ch-tag">' + tag + '</span>' +
        '</button>';
      });
      h += '</div>';
      const foe = chs.find(c => c.foes && c.foes.length);
      if (foe){
        h += '<div class="fx18-foe-line">' + foe.foes.map(x =>
          '<span class="fx18-foe"><i>' + (x.emoji || '👤') + '</i>' + this.esc(x.name) +
          ' <b>' + x.hp + '</b></span>').join('') + '</div>';
      }
    }
    h += '</div>';

    try { h += UI14.lastResultLine(); } catch(e){}

    /* 最近流水 */
    if (r.log && r.log.length){
      h += '<div class="fx18-log">' + r.log.slice(-4).reverse().map(x =>
        '<div class="fx18-log-r">' + this.esc(x.t) + '</div>').join('') + '</div>';
    }

    h += this.weaponCard();
    return h;
  },

  weaponCard(){
    let w = '<div class="card-d">在铁匠铺 / 矿洞 / 加工坊找到武器，用矿石升级。等级会真实写进下一场战斗。</div>';
    const sources = FX14.weaponSources();
    (DATA.ABYSS.weapons || []).forEach(wp => {
      const lv = FX14.weaponLv(wp.id);
      const src = sources.find(s => s.id === wp.id);
      w += '<div class="fx-weap' + (lv ? ' on' : '') + '">' +
        '<span class="fxw-em">🗡️</span>' +
        '<div class="fxw-main"><div class="fxw-t">' + this.esc(wp.name) +
          ' <span class="ct-x">Lv.' + lv + '/' + DATA.ABYSS.weaponMaxLv + '</span></div>' +
        '<div class="fxw-d">' + this.esc(wp.desc) + (src ? ' · 出处：' + this.esc(src.from) : '') + '</div></div>' +
        (lv ? '<button class="fx18-mini" data-act="fx14WpnUp" data-id="' + wp.id + '">升级</button>'
            : '<button class="fx18-mini gold" data-act="fx14WpnGet" data-id="' + wp.id + '">取得</button>') +
      '</div>';
      if (src && !lv) w += '<div class="fxw-src">「' + this.esc(src.text) + '」</div>';
    });
    return '<div class="card"><div class="card-t">⚒️ 回合外 · 装备成长</div>' + w + '</div>';
  },

  deckCard(){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){}
    const counts = {};
    deck.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    let d = '<div class="card-d">共 ' + deck.length + ' 张，上限 30。重复的牌按张数合并显示。</div><div class="fx-deck">';
    Object.keys(counts).forEach(id => {
      const c = (DATA.ABYSS.cardById || {})[id] || DATA.ABYSS.cards.find(x => x.id === id) || { name:id, emoji:'🃏', cost:0 };
      d += '<span class="fx-card-mini" title="' + this.esc(c.desc || '') + '">' +
        (c.emoji || '🃏') + ' ' + this.esc(c.name) + ' <i>' + (c.cost || 0) + '</i>' +
        (counts[id] > 1 ? '<em>×' + counts[id] + '</em>' : '') + '</span>';
    });
    d += '</div>';
    return '<div class="card"><div class="card-t">🃏 卡组</div>' + d + '</div>';
  },

  /* =========================================================
     二、事件面板
     ========================================================= */
  openEvent(){
    const node = FX18.eventNode();
    if (!node) return false;
    const ev = FX18.eventDef(node.evId);
    if (!ev) return false;
    let h = '<div class="fx18-ev">' +
      '<div class="fx18-ev-em">' + ev.emoji + '</div>' +
      '<div class="fx18-ev-x" data-tw>' + this.esc(ev.text) + '</div></div>';
    h += '<div class="fx18-ev-opts">';
    ev.opts.forEach((o, i) => {
      const ok = FX18.optUsable(o);
      const risky = !!o.risk;
      h += '<button class="fx18-opt' + (ok ? '' : ' off') + (risky ? ' risky' : '') + '" ' +
        (ok ? 'data-act="fx18Opt" data-id="' + i + '"' : 'disabled') + '>' +
        '<b>' + this.esc(o.label) + '</b>' +
        '<span>' + this.esc(o.hint || '') + '</span>' +
        (risky ? '<em>不一定成</em>' : '') +
        (ok ? '' : '<em>条件不够</em>') +
      '</button>';
    });
    h += '</div>';
    h += '<div class="fx18-ev-foot">生命 ' + FX18.hp() + ' / ' + FX18.maxHp() +
      ' · 遗物 ' + FX18.relicList().length + ' · 金币 ' + state.coins + '</div>';
    UI.openPicker(ev.emoji + ' ' + ev.name, h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    return true;
  },

  showEventResult(res){
    if (!res || !res.ok){ toast('⚠️ ' + ((res && res.msg) || '这里什么也没发生')); return; }
    let h = '<div class="fx18-res">' +
      '<div class="fx18-res-em">' + (res.emoji || '🕯️') + '</div>' +
      '<div class="fx18-res-x" data-tw>' + this.esc(res.text || '') + '</div>';
    if (res.gains && res.gains.length){
      h += '<div class="fx18-res-g">' + res.gains.map(g => '<span>' + this.esc(g) + '</span>').join('') + '</div>';
    }
    h += '</div><div class="fx18-res-f"><button class="fx18-go small" data-act="fx18Close">继续往下走</button></div>';
    UI.openPicker((res.emoji || '🕯️') + ' ' + (res.title || '结果'), h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    try { Sound.play('level'); } catch(e){}
  },

  /* =========================================================
     三、营火 / 宝箱
     ========================================================= */
  openRest(){
    if (!FX18.restNode()) return false;
    const mx = FX18.maxHp();
    const hp = FX18.hp();
    const gain = Math.round(mx * (this.cfg().restHealPct || 0.3));
    let h = '<div class="fx18-ev">' +
      '<div class="fx18-ev-em">🔥</div>' +
      '<div class="fx18-ev-x" data-tw>火还在烧，柴是新添的。你可以歇一会儿再往下走。</div></div>';
    h += '<div class="fx18-ev-opts">' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="heal"><b>烤一会儿火</b>' +
        '<span>' + (mx - hp < 1
          ? '生命已经满了，选别的更划算'
          : '生命 +' + Math.min(gain, mx - hp) + '（' + hp + ' → ' + Math.min(mx, hp + gain) + '）') + '</span></button>' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="card"><b>在火边磨一张牌</b>' +
        '<span>随机得到一张稀有以上的卡</span></button>' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="remove"><b>烧掉一张牌</b>' +
        '<span>随机移除一张非基础牌，牌组更薄</span></button>' +
    '</div><div class="fx18-ev-foot">只能选一样</div>';
    UI.openPicker('🔥 阶角的火堆', h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    return true;
  },

  openTreasure(){
    if (!FX18.treasureNode()) return false;
    const f = FX14.abyss().floor || 1;
    const coins = (this.cfg().treasureCoins || (x => 50 + x * 10))(f);
    let h = '<div class="fx18-ev">' +
      '<div class="fx18-ev-em">📦</div>' +
      '<div class="fx18-ev-x" data-tw>箱子摔在阶边，锁已经坏了。盖子压着，能听见里面有东西滚了一下。</div></div>' +
      '<div class="fx18-ev-opts">' +
      '<button class="fx18-opt" data-act="fx18Treasure"><b>掀开盖子</b>' +
        '<span>至少 ' + coins + ' 金币，可能还有卡牌、遗物，或者一只手</span></button>' +
      '<button class="fx18-opt" data-act="fx18Close"><b>不动它</b>' +
        '<span>原路走开</span></button>' +
      '</div>';
    UI.openPicker('📦 翻倒的木箱', h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    return true;
  },

  /* =========================================================
     四、战斗页补一条遗物 / 路线提示
     ========================================================= */
  decorateBattle(){
    const hud = document.querySelector('.fx17-hud');
    if (!hud || hud.querySelector('.fx18-hud-relic')) return false;
    const list = FX18.relicList();
    const r = FX18.ensure();
    const step = Math.max(1, r.step || 1);
    const total = this.cfg().nodesPerFloor || 3;
    const el = document.createElement('div');
    el.className = 'fx18-hud-relic';
    el.innerHTML = '<span class="fx18-hud-step">第 ' + step + '/' + total + ' 段</span>' +
      list.map(x => '<span class="fx18-hr" title="' + this.esc(x.desc) + '">' + x.emoji + '</span>').join('');
    hud.appendChild(el);
    return true;
  },

  /* 目标高亮：选中的敌人描一圈金边，其余保持原样 */
  markTarget(){
    const b = UI14.battleRef();
    if (!b) return;
    let st = null;
    try { st = b.getState ? b.getState() : null; } catch(e){ return; }
    const foes = (st && st.enemies) || [];
    const nodes = document.querySelectorAll('.fx17-foe');
    let picked = -1;
    foes.forEach((e, i) => { if (e.uuid === this.targetUuid && e.hp > 0) picked = i; });
    if (picked < 0){
      for (let i = 0; i < foes.length; i++){ if (foes[i].hp > 0){ picked = i; break; } }
      if (picked >= 0) this.targetUuid = foes[picked].uuid;
    }
    nodes.forEach((n, i) => {
      n.classList.toggle('fx18-picked', i === picked && foes.length > 1);
      n.title = foes.length > 1 ? '点一下换目标' : '';
    });
  },

  bindFoeClick(){
    const body = document.getElementById('sceneBody');
    if (!body || body._fx18FoeBound) return;
    body._fx18FoeBound = true;
    body.addEventListener('click', function(e){
      const t = e.target && e.target.closest ? e.target.closest('.fx17-foe') : null;
      if (!t) return;
      const b = UI14.battleRef();
      if (!b) return;
      let st = null;
      try { st = b.getState ? b.getState() : null; } catch(err){ return; }
      const foes = (st && st.enemies) || [];
      if (foes.length < 2) return;
      const i = Number(t.dataset.foe);
      if (!foes[i] || foes[i].hp <= 0) return;
      UI15.targetUuid = foes[i].uuid;
      UI.renderWorld(true);
    });
  },

  /* =========================================================
     五、注册
     ========================================================= */
  bindKeys(){
    if (this._keys) return;
    this._keys = true;
    const self = this;
    document.addEventListener('keydown', function(e){
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = (e.target && e.target.tagName || '').toLowerCase();
      if (t === 'input' || t === 'textarea' || t === 'select') return;
      if (document.querySelector('.sheet:not(.hidden)')) return;
      if (document.querySelector('#picker:not(.hidden)')) return;
      /* 战斗里交给 UI14 的键位，这里只管岔路 */
      if (UI14.battleRef && UI14.battleRef()) return;
      const r = FX18.ensure();
      if (!r.active || !r.choices.length) return;
      if (e.key === '1' || e.key === '2'){
        const i = Number(e.key) - 1;
        if (r.choices[i]){
          e.preventDefault();
          if (UI.actions.fx18Pick) UI.actions.fx18Pick(String(i));
        }
      }
    });
  },

  patch(){
    const self = this;

    /* 准备页整块接管（含战斗页，内部转给 UI14） */
    if (typeof UI10 !== 'undefined'){
      UI10.abyssHTML = function(){ return self.prepHTML(); };
      UI10.abyssHead = function(){
        const a = FX14.abyss();
        const r = FX18.ensure();
        const b = UI14.battleRef();
        const total = FX18.floors();
        const floor = Math.max(1, Math.min(total, a.floor || 1));
        const layer = UI14.layerName(floor);
        if (b){
          let st = null;
          try { st = b.getState ? b.getState() : null; } catch(e){}
          const p = (st && st.player) || {};
          return '<div class="scene-head-inner"><span class="sh-em">🕳️</span>' +
            '<div class="sh-main"><div class="sh-t">谷底深渊</div>' +
            '<div class="sh-d">第 ' + floor + '/' + total + ' 层 · ' + UI14.esc(layer) + ' · 战斗中</div></div>' +
            '<div class="sh-r">❤ ' + Math.max(0, Math.round(p.hp || 0)) + '/' + Math.round(p.maxHp || 0) + '</div></div>';
        }
        const mx = FX18.maxHp();
        const best = Math.max(floor, a.best || 0);
        return '<div class="scene-head-inner"><span class="sh-em">🕳️</span>' +
          '<div class="sh-main"><div class="sh-t">谷底深渊</div>' +
          '<div class="sh-d">第 ' + floor + '/' + total + ' 层 · ' + UI14.esc(layer) +
            (r.active ? (' · 第 ' + (r.step || 1) + '/' + FX18.nodesPerFloor() + ' 段') : '') + '</div></div>' +
          /* 血量在下面的生命条里已经有了，这里放「最深记录」更有信息量 */
          '<div class="sh-r">最深 ' + best + ' 层</div></div>';
      };
    }

    /* 动作 */
    const A = UI.actions;
    A.fx18Begin = () => {
      const r = FX18.beginRun();
      if (r && r.ok === false) toast('⚠️ ' + r.msg);
      UI.renderWorld(true);
    };
    A.fx18Restart = () => {
      FX18.restartRun();
      toast('🕯️ 重新整理好了');
      UI.renderWorld(true);
    };
    A.fx18Pick = (i) => {
      const r = FX18.pick(i);
      if (!r || r.ok === false){ toast('⚠️ ' + ((r && r.msg) || '走不过去')); return; }
      try { Sound.play('ui'); } catch(e){}
      if (r.panel === 'event') self.openEvent();
      else if (r.panel === 'rest') self.openRest();
      else if (r.panel === 'treasure') self.openTreasure();
      UI.renderWorld(true);
    };
    A.fx18Opt = (i) => {
      const res = FX18.resolveEvent(i);
      self.showEventResult(res);
      UI.renderWorld(true);
    };
    A.fx18Rest = (k) => {
      const res = FX18.restAct(String(k));
      if (!res.ok){ toast('⚠️ ' + (res.msg || '做不了')); return; }
      hideSheets();
      toast('🔥 ' + res.text);
      try { FX.gain(res.text, 'gain'); } catch(e){}
      UI.renderWorld(true);
    };
    A.fx18Treasure = () => {
      const res = FX18.treasureOpen();
      if (!res || !res.ok){ toast('⚠️ 打不开'); return; }
      hideSheets();
      toast('📦 ' + res.text);
      try { FX.gain('金币 +' + res.coins, 'gain'); } catch(e){}
      UI.renderWorld(true);
    };
    A.fx18Close = () => { hideSheets(); UI.renderWorld(true); };
    A.fx18Deck = (id) => {
      const res = FX18.useDeckPreset(id);
      if (res && res.ok) toast('🃏 换成「' + res.name + '」');
      UI.renderWorld(true);
    };

    /* 敌人意图里的 buff 名要中文化：原来直接在意图行显示 WEAK / FRAIL */
    if (typeof UI10 !== 'undefined'){
      const BUFF_CN = {
        STRENGTH:'力量', WEAK:'虚弱', VULNERABLE:'易伤', POISON:'中毒',
        DEXTERITY:'敏捷', THORNS:'荆棘', REGEN:'再生', FRAIL:'脆弱'
      };
      UI10.intentText = function(i){
        if (!i) return '';
        const t = { ATTACK:'攻击', DEFEND:'防御', BUFF:'强化', DEBUFF:'削弱', HEAL:'回复' }[i.type] || i.type;
        const key = i.buff || i.name || '';
        const cn = BUFF_CN[String(key).toUpperCase()] || key;
        const val = (typeof i.value === 'number' && i.value) ? ' ' + i.value : '';
        return t + val + (cn ? ' · ' + cn : '');
      };
    }

    /* 胜负判定：引擎返回的是 VICTORY / DEFEAT，旧代码只认 WIN / LOSE，
       全靠「敌人全死」兜底才能结算。这里统一掉，避免边界上卡住。 */
    if (typeof UI10 !== 'undefined' && typeof UI10.checkBattleEnd === 'function'){
      UI10.checkBattleEnd = function(b){
        let st = null;
        try { st = (b && typeof b.getState === 'function') ? b.getState() : null; } catch(e){ return; }
        if (!st) return;
        const res = String(st.result || '').toUpperCase();
        const alive = (st.enemies || []).some(e => (e.hp || 0) > 0);
        if (res === 'VICTORY' || res === 'WIN' || ((st.enemies || []).length && !alive)){
          try { FX.gain('这一段清空了', 'win'); Sound.play('abyssWin'); } catch(e){}
          FX14.endRun(true); UI.renderWorld(true); return;
        }
        if (res === 'DEFEAT' || res === 'LOSE' || (st.player && st.player.hp <= 0)){
          try { FX.gain('力竭', 'lose'); } catch(e){}
          FX14.endRun(false); UI.renderWorld(true);
        }
      };
    }

    /* 多敌人时点敌人切换目标：引擎 playCard(idx, target) 本来就支持，
       之前一直传 null，等于永远打第一个。 */
    if (typeof UI10 !== 'undefined' && typeof UI10.playCard === 'function'){
      const prevPlay = UI10.playCard.bind(UI10);
      UI10.playCard = function(idx){
        const b = (FX14.abyss() || {}).battle;
        if (b && self.targetUuid){
          const t = (b.enemies || []).find(x => x.uuid === self.targetUuid && x.hp > 0);
          if (t){
            const r = b.playCard(parseInt(idx, 10), t);
            if (r && r.ok !== false){
              try { Sound.play('abyssHit'); } catch(e){}
            }
            if (r && r.ok === false) toast('⚠️ ' + (r.msg || r.reason || '打不出这张'));
            UI10.checkBattleEnd(b);
            UI.renderWorld(true);
            return;
          }
        }
        return prevPlay(idx);
      };
    }

    /* 撤退改成「结束本次下潜、层数不变」，不再是退一层 */
    A.fx14Flee = () => {
      const res = FX18.flee();
      if (res && res.ok === false) toast('⚠️ ' + res.msg);
      hideSheets();
      UI.renderWorld(true);
    };

    /* 场景重绘后：给战斗页补遗物条 + 结算面板按节点自动弹 */
    if (typeof UI !== 'undefined' && Array.isArray(UI.afterRender)){
      UI.afterRender.push(function(){
        try {
          const r = FX18.ensure();
          const body = document.getElementById('sceneBody');
          if (body) body.classList.toggle('fx18-on', !!r.active);
          if (UI14.battleRef()){
            self.decorateBattle();
            self.bindFoeClick();
            self.markTarget();
            /* 我方血条按比例换色：绿 → 金 → 红，一眼能看出还剩多少 */
            const meBar = document.querySelector('.fx17-me .fx17-hp');
            if (meBar){
              const m = (meBar.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
              if (m && Number(m[2]) > 0){
                const p0 = Number(m[1]) / Number(m[2]);
                meBar.classList.toggle('low', p0 <= 0.25);
                meBar.classList.toggle('mid', p0 > 0.25 && p0 <= 0.55);
              }
            }
          }
        } catch(e){}
      });
    }
    this.bindKeys();
  },

  nodeLabel(r){
    const n = r && r.node;
    if (!n) return '岔路口 · 选一条往下走';
    if (n.type === 'event') return '事件 · 有人在这里留下过什么';
    if (n.type === 'rest') return '营火 · 可以歇一会儿';
    if (n.type === 'treasure') return '宝箱 · 锁已经坏了';
    return '战斗中';
  },

  init(){
    try { this.patch(); } catch(e){ console.error('[fx18 ui]', e); }
  }
};

UI15.init();
