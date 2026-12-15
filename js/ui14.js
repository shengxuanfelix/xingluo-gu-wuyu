/* =========================================================
   ui14.js —— FX1.7 界面层（增量 / 包装）
   ---------------------------------------------------------
   一、立绘补全：晟轩 / 伊洛 / 枫哥 / 菜包 / 橘子小黑 / 鞠婧祎
       这几位的图早就生成了，一直没换上的原因是「渲染路径不同」：
       · 晟轩走 UI9.sxAvatar，输出的是 <span class="sx-av">，
         而 FX1.6 的 wrapAvatar 只认 class="dva"，所以永远不叠图。
       · 新面孔的详情页直接调 Portrait14.frame()，绕过了
         Portrait15（真实图加载层），所以只出 SVG。
       这里把两条路径都接上，不改旧文件。
   二、深渊：战斗界面重做 + 行动点可视化 + 键盘操作 + 飘字 + 背景
   三、深渊场景页：下潜进度轨道、氛围背景、操作提示
   加载顺序：ui13.js 之后、boot.js 之前。
   ========================================================= */
'use strict';

const UI14 = {
  /* =========================================================
     零、基础
     ========================================================= */
  esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  },
  btn(act, label, id, id2, cls, disabled){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + this.esc(id2) + '"' : '') +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  },
  card(title, inner, cls){
    return '<div class="card ' + (cls || '') + '"><div class="card-t">' + title + '</div>' + inner + '</div>';
  },

  /* 小圆头像：真实图优先，emoji 永远在底下兜着（不会出空白圆） */
  face(id, size, emoji, dim, noImg){
    const px = Math.max(18, Number(size) || 40);
    const has = !noImg && (typeof Portrait15 !== 'undefined' && Portrait15 &&
                 typeof Portrait15.hasImage === 'function' && Portrait15.hasImage(String(id)));
    const em = emoji || '👤';
    const src = has ? ((typeof Portrait15.faceOf === 'function') ? Portrait15.faceOf(id) : Portrait15.images[String(id)]) : '';
    return '<span class="fx17-face' + (dim ? ' is-dim' : '') + '" style="--s:' + px + 'px" aria-hidden="true">' +
      '<i class="fx17-face-em">' + em + '</i>' +
      (src ? '<img class="fx17-face-img" src="' + this.esc(src) + '" alt="" decoding="async" ' +
        'onload="this.classList.add(\'is-ready\')" onerror="this.style.display=\'none\'">' : '') +
      '</span>';
  },

  /* =========================================================
     一、立绘补全
     ========================================================= */

  /* 1.1 Portrait14.frame 兜底委托：所有「直接画 SVG」的调用点
         自动改用 Portrait15（真实图 + SVG 兜底层）。
         _p15Busy 防止 Portrait15 回落时再次进入本函数造成递归。 */
  patchFrameDelegate(){
    if (typeof Portrait14 === 'undefined' || !Portrait14 || typeof Portrait14.frame !== 'function') return false;
    if (Portrait14._fx17Delegate) return true;
    const orig = Portrait14.frame.bind(Portrait14);
    Portrait14.frame = function(id, opts){
      const key = String(id);
      const can = (typeof Portrait15 !== 'undefined' && Portrait15 &&
                   Portrait15.useRealImages !== false &&
                   typeof Portrait15.frame === 'function' &&
                   typeof Portrait15.hasImage === 'function' &&
                   Portrait15.hasImage(key));
      if (can && !Portrait14._p15Busy){
        Portrait14._p15Busy = true;
        try { return Portrait15.frame(key, opts); }
        catch(e){ /* 掉回 SVG，绝不让界面空掉 */ }
        finally { Portrait14._p15Busy = false; }
      }
      return orig(id, opts);
    };
    Portrait14._fx17Delegate = true;
    return true;
  },

  /* 1.2 晟轩：sx-av 容器也要能叠真实图 */
  patchShengxuan(){
    if (typeof UI9 === 'undefined' || typeof UI9.sxAvatar !== 'function' || UI9._fx17Sx) return false;
    const prev = UI9.sxAvatar;
    UI9.sxAvatar = function(size){
      const html = prev.call(UI9, size);
      if (typeof html !== 'string' || html.indexOf('sx-av') < 0) return html;
      if (html.indexOf('dva-img') >= 0) return html;         /* 已经叠过，不重复 */
      if (typeof Portrait15 === 'undefined' || !Portrait15.hasImage || !Portrait15.hasImage('shengxuan')) return html;
      /* 圆形小窗优先取 1:1 脸特写，全身体例塞进圆圈会缩成小人 */
      const src = (typeof Portrait15.faceOf === 'function')
        ? (Portrait15.faceOf('shengxuan') || Portrait15.images.shengxuan)
        : Portrait15.images.shengxuan;
      if (!src) return html;
      const i = html.lastIndexOf('</span>');
      if (i < 0) return html;
      const tag = '<img class="dva-img sx17-img" src="' + UI14.esc(src) + '" alt="" aria-hidden="true" ' +
        'decoding="async" onload="this.classList.add(\'is-ready\')" onerror="this.remove()">';
      return html.slice(0, i) + tag + html.slice(i);
    };
    UI9._fx17Sx = true;
    return true;
  },

  /* 1.3 山谷新面孔：emoji 方块 → 真实头像 */
  patchNpcFaces(){
    if (typeof UI10 === 'undefined' || UI10._fx17Faces) return false;
    const self = this;
    UI10.npcHTML = function(scene){
      const f = FX14.ensure();
      const list = (DATA.FX14_NPCS || []).filter(n => n.scene === scene);
      if (!list.length) return '';
      let h = '<div class="fx-npcs">';
      list.forEach(n => {
        const locked = !f.unlocked[n.id] && n.id !== 'caibao_god';
        const aff = locked ? 0 : FX14.aff(n.id);
        const married = locked ? '' : FX14.marriedStatus(n.id);
        h += '<div class="fx-npc' + (locked ? ' locked' : '') + '" style="--npc:' + n.color + '">' +
          /* 没解锁的人不给看图，否则「？？？」下面露着脸，等于剧透 */
          self.face(n.id, 40, locked ? '❔' : n.emoji, locked, locked) +
          '<div class="fxn-m"><b>' + self.esc(locked ? '？？？' : n.name) + '</b>' +
            '<span>' + self.esc(locked ? '还没在山谷出现过' : n.role) + '</span>' +
            (!locked && aff ? '<div class="fxn-aff"><i style="width:' + aff + '%"></i></div>' +
              '<span class="fxn-av">好感 ' + aff + '</span>' : '') +
            (married ? '<span class="fxn-married">' + self.esc(married) + '</span>' : '') +
          '</div>' +
          (!locked ? '<div class="fxn-b">' + self.btn('fx14Npc', '互动', n.id, undefined, 'gold') + '</div>' : '') +
          '</div>';
      });
      h += '</div>';
      return this.card('✨ 山谷新面孔', h);
    };
    UI10._fx17Faces = true;
    return true;
  },

  /* =========================================================
     二、深渊：状态读取
     ========================================================= */
  abyssState(){
    try { return (typeof FX14 !== 'undefined' && FX14.abyss) ? FX14.abyss() : null; } catch(e){ return null; }
  },
  battleRef(){
    const a = this.abyssState();
    if (!a || !a.inBattle || !a.battle) return null;
    return a.battle;
  },
  battleState(){
    const b = this.battleRef();
    if (!b || typeof b.getState !== 'function') return null;
    try { return b.getState(); } catch(e){ return null; }
  },
  layerName(floor){
    const names = (DATA.ABYSS && DATA.ABYSS.layerNames) || [];
    if (!names.length) return '';
    const i = Math.max(0, Math.min(names.length - 1, (Number(floor) || 1) - 1));
    return names[i];
  },
  maxFloors(){ return (DATA.ABYSS && DATA.ABYSS.floors) || 12; },

  /* 重开游戏时 a.inBattle 还是 true，但战斗对象没进存档 —— 会卡在
     「战斗状态异常」死页里出不来。这里把它就地修掉，退回准备页。 */
  healStale(){
    const a = this.abyssState();
    if (!a) return false;
    if (!a.inBattle) return false;
    /* 判定标准是「战斗能不能读」，不是「有没有 battle 对象」：
       存档恢复出来的是个空壳，getState 会抛，界面会退化成错误卡。 */
    let ok = false;
    try {
      const b = a.battle;
      ok = !!(b && typeof b.getState === 'function' && b.getState());
    } catch(e){ ok = false; }
    if (ok) return false;
    a.inBattle = false;
    a.battle = null;
    a.battleId = null;
    try { World.refresh(); } catch(e){}
    return true;
  },

  /* =========================================================
     三、深渊：战斗界面（重做）
     ========================================================= */
  intentIcon(type){
    return ({ ATTACK:'⚔️', DEFEND:'🛡️', BUFF:'⬆️', DEBUFF:'⬇️', HEAL:'💚' })[type] || '❔';
  },
  intentText(i){
    const map = { ATTACK:'攻击', DEFEND:'防御', BUFF:'强化', DEBUFF:'削弱', HEAL:'回复' };
    const label = map[i.type] || i.type;
    return label + (i.value ? ' ' + i.value : '') + (i.name ? ' · ' + i.name : '');
  },
  buffChips(buffs){
    if (!buffs) return '';
    const names = { STRENGTH:'力量', WEAK:'虚弱', VULNERABLE:'易伤', POISON:'中毒',
                    DEXTERITY:'敏捷', THORNS:'荆棘', REGEN:'再生', FRAIL:'脆弱' };
    const keys = Object.keys(buffs).filter(k => (buffs[k] || 0) > 0);
    if (!keys.length) return '';
    return '<span class="fx17-buffs">' + keys.map(k =>
      '<b class="fx17-buff b-' + k.toLowerCase() + '">' + (names[k] || k) + ' ' + buffs[k] + '</b>').join('') + '</span>';
  },
  hpBar(hp, maxHp, cls){
    const pct = maxHp > 0 ? Math.max(0, Math.min(100, hp / maxHp * 100)) : 0;
    return '<div class="fx17-hp' + (cls ? ' ' + cls : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i>' +
      '<span>' + Math.max(0, Math.round(hp)) + '/' + Math.round(maxHp) + '</span></div>';
  },

  battleHTML(b){
    const st = (b && typeof b.getState === 'function') ? b.getState() : null;
    if (!st){
      this.healStale();
      return this.card('⚠️ 战斗状态异常',
        '<div class="card-d">这一场的战斗对象没存住（多半是打到一半退出了游戏）。已经帮你退回准备页，重新下潜就行。</div>' +
        '<div style="margin-top:6px">' + this.btn('fx14Flee', '🕳️ 回到准备页') + '</div>');
    }
    const p = st.player || {};
    const foes = st.enemies || [];
    const maxE = Math.max(1, Math.round(p.maxEnergy || (DATA.ABYSS && DATA.ABYSS.energyPerTurn) || 3));
    const en = Math.max(0, Math.round(st.energy || 0));
    const floor = st.floor || 1;
    const total = this.maxFloors();
    const draw = (st.drawPile || []).length;
    const disc = (st.discardPile || []).length;
    const exh = (st.exhaustPile || []).length;

    let pips = '';
    for (let i = 0; i < maxE; i++) pips += '<i class="' + (i < en ? 'on' : '') + '"></i>';

    let h = '<div class="fx17-battle" data-floor="' + floor + '">';
    /* 背景层（纯 CSS：缝隙里的光 + 浮尘） */
    h += '<div class="fx17-bg" aria-hidden="true"><span class="fx17-bg-glow"></span>' +
      '<span class="fx17-bg-dust"></span><span class="fx17-bg-veil"></span></div>';

    /* 顶部状态条：层数 / 回合 / 行动点 / 三牌堆 */
    h += '<div class="fx17-hud">' +
      '<div class="fx17-loc"><b>第 ' + floor + '<em>/' + total + '</em> 层</b>' +
        '<span>' + this.esc(this.layerName(floor)) + '</span></div>' +
      '<div class="fx17-turn">回合 <b>' + (st.turn || 1) + '</b></div>' +
      '<div class="fx17-ap">' +
        '<span class="fx17-ap-l">行动点 <b>' + en + '</b>/' + maxE + '</span>' +
        '<span class="fx17-pips">' + pips + '</span>' +
      '</div>' +
      '<div class="fx17-piles">' +
        '<span title="抽牌堆">抽 ' + draw + '</span>' +
        '<span title="弃牌堆">弃 ' + disc + '</span>' +
        '<span title="消耗堆">耗 ' + exh + '</span>' +
      '</div>' +
    '</div>';

    /* 敌人 */
    h += '<div class="fx17-foes">';
    foes.forEach((e, i) => {
      const dead = e.hp <= 0;
      const intent = (e.intents && e.intents[0]) ? e.intents[0] : null;
      const meta = (b.enemies && b.enemies[i]) || {};
      const name = e.name || meta.name || '？';
      /* 引擎实体不带 emoji，按 id 回查 DATA.ABYSS.enemies 拿原画 */
      const eid = e.enemyId || meta.enemyId || meta.id || '';
      const edef = ((DATA.ABYSS && DATA.ABYSS.enemies) || []).find(x => x.id === eid) || {};
      const emoji = edef.emoji || meta.emoji || '👤';
      h += '<div class="fx17-foe' + (dead ? ' dead' : '') + '" data-foe="' + i + '">' +
        '<div class="fx17-foe-h"><span class="fx17-foe-em">' + emoji + '</span>' +
          '<div class="fx17-foe-n"><b>' + this.esc(name) + '</b>' +
            (intent && !dead ? '<span class="fx17-intent i-' + String(intent.type || '').toLowerCase() + '">' +
              this.intentIcon(intent.type) + ' ' + this.esc(this.intentText(intent)) + '</span>'
              : '<span class="fx17-intent idle">已倒下</span>') +
          '</div>' +
        '</div>' +
        this.hpBar(e.hp, e.maxHp) +
        '<div class="fx17-foe-tags"><span class="fx17-block">🛡 ' + Math.max(0, Math.round(e.block || 0)) + '</span>' +
          this.buffChips(e.buffs) + '</div>' +
      '</div>';
    });
    h += '</div>';

    /* 玩家 */
    h += '<div class="fx17-me">' +
      '<div class="fx17-me-l"><b>你</b>' + this.hpBar(p.hp, p.maxHp, 'big') + this.buffChips(p.buffs) + '</div>' +
      '<div class="fx17-me-r"><span class="fx17-block">🛡 ' + Math.max(0, Math.round(p.block || 0)) + '</span></div>' +
    '</div>';

    /* 手牌：引擎的 toData() 不带 emoji，描述也可能是空的，
       所以按 id 回到 DATA.ABYSS.cards 取「原画定义」补上。 */
    h += '<div class="fx17-hand">';
    const hand = st.hand || [];
    const defs = {};
    ((DATA.ABYSS && DATA.ABYSS.cards) || []).forEach(c => { defs[c.id] = c; });
    hand.forEach((c, i) => {
      const def = defs[c.id] || {};
      const cost = c.cost != null ? c.cost : (def.cost || 0);
      /* 诅咒牌用 cost>=90 当「不可打出」的哨兵值（引擎没有 unplayable 概念），
         界面上不能把这个哨兵当费用显示，否则手牌里会出现「99 费」。 */
      const isCurse = (String(c.type || def.type || '').toUpperCase() === 'CURSE') ||
                      ((def.tags || []).indexOf('CURSE') >= 0);
      const poor = cost > en;
      const kind = String(c.type || def.type || 'SKILL').toLowerCase();
      const name = c.name || def.name || c.id;
      const emoji = def.emoji || c.emoji || '🃏';
      const desc = c.description || def.desc || def.description || '';
      const keyNum = i + 1;                    /* 与键盘 1–9 的映射一致 */
      h += '<button class="fx17-card k-' + kind + (poor ? ' no-pay' : '') +
        (isCurse ? ' is-curse' : '') + '"' +
        ' data-act="fx14PlayCard" data-id="' + i + '"' +
        ' title="' + this.esc(desc) + (isCurse ? '（不可打出）' : (poor ? '（行动点不够）' : '')) + '">' +
        '<span class="fx17-cost">' + (isCurse ? '—' : cost) + '</span>' +
        '<span class="fx17-key">' + (keyNum <= 9 ? keyNum : '') + '</span>' +
        '<span class="fx17-card-em">' + emoji + '</span>' +
        '<b>' + this.esc(name) + '</b>' +
        '<span class="fx17-card-d">' + this.esc(desc) + '</span>' +
      '</button>';
    });
    if (!hand.length) h += '<div class="fx17-empty">手牌空了 · 结束回合重新抽</div>';
    h += '</div>';

    /* 操作 */
    h += '<div class="fx17-ctl">' +
      '<button class="fx17-end" data-act="fx14EndTurn">结束回合 ▸' +
        (en > 0 ? '<em>剩 ' + en + ' 点</em>' : '') + '</button>' +
      '<button class="fx17-flee" data-act="fx14Flee" title="离开这次下潜：层数不变，遗物保留">撤退 · 结束本次</button>' +
    '</div>';
    h += '<div class="fx17-keys' + (en <= 0 ? ' empty' : '') + '">' +
      (en > 0 ? '1–9 出牌 · 空格 结束回合 · Esc 撤退'
              : '行动点用完了 · 空格 结束回合') + '</div>';

    /* 事件日志（引擎 EventBus） */
    let log = [];
    try { log = (b.getLog ? b.getLog() : []).slice(-5).reverse(); } catch(e){}
    if (log.length){
      h += '<div class="fx17-log">';
      log.forEach(ev => {
        const brief = this.eventBrief(ev);
        if (!brief) return;
        const tag = this.eventTag(ev);
        h += '<div class="fx17-log-r"><i class="k-' + tag.cls + '">' + this.esc(tag.label) + '</i>' + this.esc(brief) + '</div>';
      });
      h += '</div>';
    }
    h += '</div>';
    return h;
  },

  eventTag(ev){
    switch (ev.event){
      case 'CARD_PLAYED':   return { label: '出牌', cls: 'play' };
      case 'DAMAGE_DEALT':  return { label: '伤害', cls: 'dmg'  };
      case 'BLOCK_GAINED':  return { label: '格挡', cls: 'blk'  };
      case 'CARD_DRAWN':    return { label: '抽牌', cls: 'draw' };
      case 'BUFF_APPLIED':  return { label: '状态', cls: 'buff' };
      case 'ENTITY_DIED':   return { label: '倒下', cls: 'dead' };
      case 'TURN_START':    return { label: '回合', cls: 'turn' };
      case 'BATTLE_END':    return { label: '结束', cls: 'turn' };
      default:              return { label: '—',    cls: 'draw' };
    }
  },

  eventBrief(ev){
    const d = ev.data || {};
    switch (ev.event){
      case 'CARD_PLAYED': return '打出「' + (d.name || d.card_id || '') + '」' + (d.damage ? ' · ' + d.damage + ' 伤害' : '');
      case 'DAMAGE_DEALT': return (d.target || '') + ' 受到 ' + (d.hp_loss || 0);
      case 'BLOCK_GAINED': return (d.entity || '') + ' +' + (d.amount || 0) + ' 格挡';
      case 'CARD_DRAWN': return '抽到 ' + (d.name || d.card_id || '');
      case 'BUFF_APPLIED': return (d.buff || d.buffName || '') + ' +' + (d.stacks || d.value || 0);
      case 'ENTITY_DIED': return (d.name || d.target || '') + ' 倒下';
      case 'TURN_START': return (d.side === 'enemy' ? '敌方' : '你的') + '回合开始';
      case 'BATTLE_END': return (d.result || '');
      default: return '';
    }
  },

  /* =========================================================
     四、深渊：场景页（下潜进度轨道 + 提示）
     ========================================================= */
  floorTrack(a){
    const total = this.maxFloors();
    const cur = Math.max(1, Math.min(total, a.floor || 1));
    const best = Math.max(0, Math.min(total, a.best || 0));
    const mile = [3, 6, 9, 12];
    let nodes = '';
    for (let i = 1; i <= total; i++){
      const cls = (i < cur || best >= i ? ' done' : '') + (i === cur ? ' cur' : '') + (mile.indexOf(i) >= 0 ? ' mile' : '');
      nodes += '<span class="fx17-node' + cls + '" title="第 ' + i + ' 层 · ' + this.esc(this.layerName(i)) + '"><i>' + i + '</i></span>';
    }
    let mem = '';
    if (typeof FX16 !== 'undefined' && FX16.memCount){
      try { mem = ' · 纪念品 ' + FX16.memCount() + '/' + FX16.memTotal(); } catch(e){}
    }
    /* 下一层奖励预告：让玩家知道再往下走值不值 */
    let next = '';
    try {
      const rw = (typeof DATA.ABYSS.floorReward === 'function') ? DATA.ABYSS.floorReward(cur) : null;
      if (rw) next = '<div class="fx17-track-n">下一层奖励 ≈ 金币 ' + rw.coins + ' · 阅历 ' + rw.exp +
        (rw.abyss_card ? ' · 卡牌 ×' + rw.abyss_card : '') + '</div>';
    } catch(e){}
    const last = this.lastResultLine();
    return '<div class="fx17-track">' +
      '<div class="fx17-track-h"><b>🕳️ 下潜进度</b>' +
        '<span>当前第 ' + cur + ' 层 · 最深 ' + best + ' 层' + (a.cleared ? ' · 已抵谷底' : '') + mem + '</span></div>' +
      '<div class="fx17-nodes">' + nodes + '</div>' +
      next + last +
      '<div class="fx17-track-f">第 3 / 6 / 9 层各有一块无名残页，第 12 层守卫碎成深渊核。' +
        '爬得越深，敌人越硬，但纪念品只在深处。</div>' +
    '</div>';
  },
  /* 上一场结算：只在本次运行内保留（不进存档，重开就当没发生） */
  _lastWin: null,
  itemName(id){
    try {
      const d = (DATA.ITEMS && DATA.ITEMS[id]) || (DATA.dishById && DATA.dishById(id));
      if (d && d.name) return d.name;
    } catch(e){}
    return id;
  },
  lastResultLine(){
    const w = this._lastWin;
    if (!w || !w.at || Date.now() - w.at > 1000 * 60 * 20) return '';
    const bits = [];
    if (w.coins) bits.push('金币 +' + w.coins);
    if (w.exp) bits.push('阅历 +' + w.exp);
    if (w.items && w.items.length) bits.push(w.items.map(x => this.itemName(x)).join(' · '));
    if (w.newCard) bits.push('新卡 +1');
    if (!bits.length) return '';
    return '<div class="fx17-track-w">上一层（第 ' + w.floor + ' 层）带回来：' + this.esc(bits.join(' · ')) + '</div>';
  },
  wrapEndRun(){
    if (typeof FX14 === 'undefined' || FX14._fx17EndRun) return false;
    const self = this;
    const orig = FX14.endRun.bind(FX14);
    FX14.endRun = function(win){
      const a = self.abyssState() || {};
      const floor = a.floor || 1;
      const coins0 = (typeof state !== 'undefined' && state) ? state.coins : 0;
      let deck0 = 0;
      try { deck0 = FX14.deck().length; } catch(e){}
      const r = orig(win);
      try {
        if (win){
          const rw = (DATA.ABYSS && typeof DATA.ABYSS.floorReward === 'function') ? DATA.ABYSS.floorReward(floor) : {};
          const coins1 = (typeof state !== 'undefined' && state) ? state.coins : 0;
          let deck1 = deck0;
          try { deck1 = FX14.deck().length; } catch(e){}
          self._lastWin = {
            floor: floor,
            coins: Math.max(0, coins1 - coins0),
            exp: rw.exp || 0,
            items: Object.keys(rw).filter(k => k !== 'coins' && k !== 'exp').map(k => k),
            newCard: deck1 > deck0,
            at: Date.now()
          };
        } else {
          self._lastWin = null;
        }
      } catch(e){}
      return r;
    };
    FX14._fx17EndRun = true;
    return true;
  },

  prepBanner(a){
    this.healStale();
    const b = this.battleRef();
    if (b) return '';
    return '<div class="fx17-prep">' + this.floorTrack(a) + '</div>';
  },

  /* 四张「有新面孔」的场景里，ui10 当初只包到了加载时就存在的渲染器。
     苔原林场（forest）的渲染器是地图模块在 boot 之后才注册的，于是
     枫哥这一整张卡从来没在游戏里出现过。这里在每次重绘后补一次，
     用 DOM 标记去重，已经有的不重复插入。 */
  npcScenes(){ return ['social', 'fishing', 'forest', 'theatre']; },
  ensureNpcCard(){
    const sc = (World.w() || {}).scene;
    if (this.npcScenes().indexOf(sc) < 0) return false;
    const body = document.getElementById('sceneBody');
    if (!body || body.querySelector('.fx-npcs')) return false;
    const list = (DATA.FX14_NPCS || []).filter(n => n.scene === sc);
    if (!list.length) return false;
    /* 场景本身还没解锁时别硬塞（林场要 Lv.3） */
    try { if (typeof World.sceneUnlocked === 'function' && !World.sceneUnlocked(sc)) return false; } catch(e){}
    if (typeof UI10 === 'undefined' || typeof UI10.npcHTML !== 'function') return false;
    body.insertAdjacentHTML('beforeend', UI10.npcHTML(sc));
    return true;
  },

  /* =========================================================
     五、深渊：交互手感（防连点 / 飘字 / 键盘）
     ========================================================= */
  _busy: false,
  _last: null,
  snap(){
    const st = this.battleState();
    if (!st) return null;
    return {
      hp: (st.player || {}).hp,
      block: (st.player || {}).block,
      energy: st.energy,
      foes: (st.enemies || []).map(e => ({ hp: e.hp, block: e.block || 0 }))
    };
  },
  popFloat(sel, text, kind){
    const host = document.querySelector(sel);
    if (!host) return;
    const s = document.createElement('span');
    s.className = 'fx17-pop ' + (kind || '');
    s.textContent = text;
    host.appendChild(s);
    setTimeout(() => { try { s.remove(); } catch(e){} }, 980);
  },
  flushFloats(before, after){
    if (!before || !after) return;
    (after.foes || []).forEach((f, i) => {
      const b = (before.foes || [])[i];
      if (!b) return;
      if (f.hp < b.hp) this.popFloat('.fx17-foe[data-foe="' + i + '"]', '-' + Math.round(b.hp - f.hp), 'dmg');
      else if ((f.block || 0) > (b.block || 0)) this.popFloat('.fx17-foe[data-foe="' + i + '"]', '+' + Math.round(f.block - b.block), 'blk');
    });
    if (after.hp < before.hp) this.popFloat('.fx17-me', '-' + Math.round(before.hp - after.hp), 'dmg');
    else if ((after.block || 0) > (before.block || 0)) this.popFloat('.fx17-me', '+' + Math.round(after.block - before.block), 'blk');
  },

  wrapActions(){
    if (typeof UI === 'undefined' || !UI.actions || UI.actions._fx17Wrapped) return false;
    const self = this;
    const wrap = (name) => {
      const orig = UI.actions[name];
      if (typeof orig !== 'function') return;
      UI.actions[name] = function(){
        /* 防连点只拦「同一个动作」在 150ms 内的重复触发：
           出牌之后立刻结束回合是正常操作，不能被一起拦掉。 */
        const now = Date.now();
        self._lastAct = self._lastAct || {};
        if (now - (self._lastAct[name] || 0) < 150) return;
        self._lastAct[name] = now;
        const before = self.snap();
        let r;
        try { r = orig.apply(this, arguments); }
        catch(e){ throw e; }
        const after = self.snap();
        try { self.flushFloats(before, after); } catch(e){}
        return r;
      };
    };
    wrap('fx14PlayCard');
    wrap('fx14EndTurn');
    UI.actions._fx17Wrapped = true;
    return true;
  },

  bindKeys(){
    if (this._keyBound) return;
    this._keyBound = true;
    const self = this;
    document.addEventListener('keydown', function(e){
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!self.battleRef()) return;
      const t = (e.target && e.target.tagName || '').toLowerCase();
      if (t === 'input' || t === 'textarea' || t === 'select') return;
      /* 弹层打开时不抢键：只认玩家在战斗面板上的按键 */
      if (document.querySelector('.sheet:not(.hidden)')) return;
      if (document.querySelector('#picker:not(.hidden)')) return;
      const k = e.key;
      if (k >= '1' && k <= '9'){
        e.preventDefault();
        if (UI.actions.fx14PlayCard) UI.actions.fx14PlayCard(String(Number(k) - 1));
      } else if (e.code === 'Space' || k === ' ' || k === 'Enter'){
        e.preventDefault();
        if (UI.actions.fx14EndTurn) UI.actions.fx14EndTurn();
      } else if (k === 'Escape'){
        e.preventDefault();
        if (UI.actions.fx14Flee) UI.actions.fx14Flee();
      }
    });
  },

  /* =========================================================
     六、注册
     ========================================================= */
  /* 场景栏：「🗺 全部场景」必须永远点得到。
     当前场景不在六个快捷里时，UI 会往栏首插一个 chip，原来正好把
     「全部场景」挤出可视区，而这条栏又滑不动 —— 等于 25 个场景的
     后半个（深渊 / 社区 / 远处的六地）全都没有入口。
     做法：把「全部场景」从滑动区里搬出来，钉在右侧常驻。 */
  fixSceneBar(){
    const bar = document.querySelector('.scene-bar');
    if (!bar) return false;
    /* 用 closest 判断：容器就是这么一层，别再层层嵌套 */
    let row = bar.closest('.fx17-bar-row');
    if (!row){
      row = document.createElement('div');
      row.className = 'fx17-bar-row';
      bar.parentNode.insertBefore(row, bar);
      row.appendChild(bar);
    }
    /* 全页只允许有一个容器：之前渲染残留的（里面只剩旧按钮）直接丢掉 */
    Array.prototype.slice.call(document.querySelectorAll('.fx17-bar-row')).forEach(function(r){
      if (r !== row) r.remove();
    });
    const at = bar.querySelector('.scene-chip.atlas');
    if (!at) return false;
    /* 每次渲染都会生成一个新的「全部场景」，旧的留在容器里会堆成一排，先清掉 */
    Array.prototype.slice.call(row.querySelectorAll('.scene-chip.atlas')).forEach(function(el){
      if (el !== at) el.remove();
    });
    if (at.parentElement !== row) row.appendChild(at);
    /* 被插到栏首的当前场景要能看见（只在真的溢出时才滚，免得抢走页面滚动） */
    if (bar.scrollWidth > bar.clientWidth + 1){
      const cur = bar.querySelector('.scene-chip.active') || bar.querySelector('.scene-chip.cur');
      if (cur && cur.scrollIntoView){
        try { cur.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch(e){}
      }
    }
    return true;
  },

  init(){
    try { this.patchFrameDelegate(); } catch(e){ console.error('[fx17 frame]', e); }
    try { this.patchShengxuan(); } catch(e){ console.error('[fx17 sx]', e); }
    try { this.patchNpcFaces(); } catch(e){ console.error('[fx17 faces]', e); }

    /* 场景栏单独重画时（切场景 / 测试直接调）也要把入口搬回去，
       否则会短暂出现两个「全部场景」 */
    if (typeof UI !== 'undefined' && typeof UI.renderSceneBar === 'function'){
      const prevBar = UI.renderSceneBar.bind(UI);
      UI.renderSceneBar = function(){
        const r = prevBar();
        try { UI14.fixSceneBar(); } catch(e){ console.error('[fx17 scene bar]', e); }
        return r;
      };
    }

    /* 场景头：战斗中直接显示回合 / 行动点 / 生命，不再挂着「最深 N 层」 */
    if (typeof UI10 !== 'undefined'){
      UI10.abyssHead = function(){
        const a = UI14.abyssState() || { floor:1, best:0 };
        const b = UI14.battleRef();
        const total = UI14.maxFloors();
        const floor = Math.max(1, Math.min(total, a.floor || 1));
        const layer = UI14.layerName(floor);
        if (b){
          const st = (typeof b.getState === 'function') ? b.getState() : null;
          const p = (st && st.player) || {};
          const hp = Math.max(0, Math.round(p.hp || 0));
          const mx = Math.round(p.maxHp || 0);
          /* 层数/回合/行动点全部由下方 HUD 负责，这里不再重复一遍，
             只留「在哪一层」和一条命，避免同一屏出现两套一样的数字 */
          return '<div class="scene-head-inner"><span class="sh-em">🕳️</span>' +
            '<div class="sh-main"><div class="sh-t">谷底深渊 <span class="ct-x">' + UI14.esc(layer) + '</span></div>' +
            '<div class="sh-d">战斗中 · 敌方的下一步已经亮在它头顶</div></div>' +
            '<div class="sh-r">❤ ' + hp + '/' + mx + '</div></div>';
        }
        const meta = FX14.metaGrowth();
        return '<div class="scene-head-inner"><span class="sh-em">🕳️</span>' +
          '<div class="sh-main"><div class="sh-t">谷底深渊 <span class="ct-x">第 ' + floor + '/' + total + ' 层 · ' + UI14.esc(layer) + '</span></div>' +
          '<div class="sh-d">回合外攒装备，回合内组卡组 · 最深 ' + Math.max(0, a.best || 0) + ' 层</div></div>' +
          '<div class="sh-r">⚔ ' + meta.damageBonus + ' · ❤ +' + (meta.maxHp - 80) + ' · ⚡ ' + meta.energy + '</div></div>';
      };
    }

    /* 战斗面板整块重画（旧版只有一个小小的 ⚡ 数字） */
    if (typeof UI10 !== 'undefined'){
      UI10.battleHTML = function(b){ return UI14.battleHTML(b); };
      UI10.intentText = function(i){ return UI14.intentText(i); };
      UI10.eventBrief = function(ev){ return UI14.eventBrief(ev); };
      /* 场景页：在前面插入下潜进度轨道 */
      const prevPage = UI10.abyssHTML.bind(UI10);
      UI10.abyssHTML = function(){
        let h = '';
        try { UI14.healStale(); } catch(e){}          /* 先把半途退出的死状态修掉，再画 */
        try { h = prevPage(); } catch(e){ console.error('[fx17 abyss page]', e); }
        try {
          const a = UI14.abyssState();
          if (!a) return h;
          if (a.inBattle) return h;
          return UI14.prepBanner(a) + h;
        } catch(e){ return h; }
      };
    }

    try { this.healStale(); } catch(e){}
    try { this.wrapEndRun(); } catch(e){ console.error('[fx17 endrun]', e); }
    try { this.wrapActions(); } catch(e){ console.error('[fx17 actions]', e); }
    try { this.bindKeys(); } catch(e){ console.error('[fx17 keys]', e); }

    /* 每次重绘后：给战斗容器补一个层级标记（CSS 用它上背景） */
    if (typeof UI !== 'undefined' && Array.isArray(UI.afterRender)){
      UI.afterRender.push(function(){
        try {
          const bt = document.querySelector('.fx17-battle');
          const body = document.getElementById('sceneBody');
          if (body) body.classList.toggle('fx17-abyss', !!bt);
          /* 换场景时把滚动位置归零：从林场（滚了很远）切到深渊，
             战斗面板的顶部会被顶到视野外，看起来像「面板缺了一截」。 */
          const sc = (World.w() || {}).scene;
          if (sc !== UI14._lastScene){
            UI14._lastScene = sc;
            if (body) body.scrollTop = 0;
          }
        } catch(e){}
        try { UI14.ensureNpcCard(); } catch(e){ console.error('[fx17 npc card]', e); }
        try { UI14.fixSceneBar(); } catch(e){ console.error('[fx17 scene bar]', e); }
      });
    }
  }
};

UI14.init();
