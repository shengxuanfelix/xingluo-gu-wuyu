/* =========================================================
   星洛谷狂想曲 FX1.9 · 深渊「不确定性」扩展 · 界面层
   ---------------------------------------------------------
   新增三块界面：
     · 问号节点 —— 进去之前只给一句模糊提示
     · 商店     —— 三张牌 / 一件遗物 / 删牌 / 磨牌 / 一瓶药
     · 磨牌     —— 营火与商店共用的卡组选择面板
   另把岔路页的标签扩到八种，卡组面板标出 `+` 与诅咒。
   ========================================================= */
const UI16 = {
  esc(s){ return UI15.esc(s); },
  cfg(){ return DATA.FX19 || {}; },

  /* =========================================================
     一、岔路页（整块接管，多出未知 / 商店两种卡）
     ========================================================= */
  forkHTML(){
    const a = FX14.abyss();
    const r = FX18.ensure();
    const f = Math.max(1, Math.min(FX18.floors(), a.floor || 1));
    const mx = FX18.maxHp();
    const hp = FX18.hp();
    const step = Math.max(1, Math.min(this.cfg2().nodesPerFloor || 3, r.step || 1));
    const total = this.cfg2().nodesPerFloor || 3;

    let dots = '';
    for (let i = 1; i <= total; i++){
      dots += '<span class="fx18-dot' + (i < step ? ' done' : '') + (i === step ? ' cur' : '') + '"></span>';
    }

    let h = '<div class="fx18-status">' +
      '<div class="fx18-status-l">' +
        '<div class="fx18-status-t">本次下潜 · 生命</div>' +
        UI15.hpBar(hp, mx) +
      '</div>' +
      '<div class="fx18-status-r"><div class="fx18-dots">' + dots + '</div>' +
        '<button class="fx18-retreat" data-act="fx18Flee" title="离开这次下潜，层数不变，遗物保留">撤退</button></div>' +
    '</div>';

    h += UI15.relicStrip(true);

    /* 牌组被诅咒污染的时候，得让它显眼 */
    const curses = FX19.cursesInDeck();
    if (curses.length){
      const names = {};
      curses.forEach(id => { const n = FX19.displayOf(id).name; names[n] = (names[n] || 0) + 1; });
      h += '<div class="fx19-curse-line">☠️ 牌组里有 ' + curses.length + ' 张诅咒：' +
        Object.keys(names).map(n => this.esc(n) + (names[n] > 1 ? '×' + names[n] : '')).join('、') +
        '<span>诅咒不能打出，只会占手牌</span></div>';
    }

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
          : (c.type === 'event' ? ' event' : (c.type === 'rest' ? ' rest'
          : (c.type === 'treasure' ? ' chest' : (c.type === 'unknown' ? ' unknown'
          : (c.type === 'shop' ? ' shop' : ' battle'))))));
        const tag = { battle:'战斗', guard:'守卫', elite:'精英', event:'事件', rest:'营火',
          treasure:'宝箱', unknown:'未知', shop:'商店' }[c.type] || '';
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
          ' <b>' + x.hp + '</b>' +
          (x.affixName ? '<em class="fx19-af">' + this.esc(x.affixName) + '</em>' : '') +
          '</span>').join('') + '</div>';
      }
    }
    h += '</div>';

    try { h += UI14.lastResultLine(); } catch(e){}

    if (r.log && r.log.length){
      h += '<div class="fx18-log">' + r.log.slice(-4).reverse().map(x =>
        '<div class="fx18-log-r">' + this.esc(x.t) + '</div>').join('') + '</div>';
    }

    h += UI15.weaponCard();
    return h;
  },
  cfg2(){ return DATA.FX18 || {}; },

  /* =========================================================
     二、卡组面板：标出 `+` 与诅咒
     ========================================================= */
  deckCard(){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){}
    const counts = {};
    deck.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    const curseN = deck.filter(id => FX19.isCurse(id)).length;
    let d = '<div class="card-d">共 ' + deck.length + ' 张，上限 30。' +
      (curseN ? '<b class="fx19-warn">其中 ' + curseN + ' 张是诅咒。</b>' : '') +
      '名字后面带 + 表示已经磨过。</div><div class="fx-deck">';
    Object.keys(counts).forEach(id => {
      const c = FX19.displayOf(id);
      d += '<span class="fx-card-mini' + (c.curse ? ' curse' : '') + (c.upgraded ? ' up' : '') +
        '" title="' + this.esc(c.desc) + '">' +
        (c.emoji || '🃏') + ' ' + this.esc(c.name) + ' <i>' + (c.cost >= 90 ? '—' : (c.cost || 0)) + '</i>' +
        (counts[id] > 1 ? '<em>×' + counts[id] + '</em>' : '') + '</span>';
    });
    d += '</div>';
    return '<div class="card"><div class="card-t">🃏 卡组</div>' + d + '</div>';
  },

  /* =========================================================
     三、商店
     ========================================================= */
  openShop(){
    const r = FX18.ensure();
    if (!r.node || r.node.type !== 'shop') return false;
    const shop = FX19.ensure().shop || FX19.stock();
    const coins = state.coins;
    let h = '<div class="fx19-shop">';
    h += '<div class="fx19-shop-bar">金币 <b>' + coins + '</b>' +
      (FX19.shopDiscount() > 0 ? '<span class="fx19-tag">旧币 · 便宜 ' +
        Math.round(FX19.shopDiscount() * 100) + '%</span>' : '') + '</div>';

    /* 牌 */
    h += '<div class="fx19-sec">牌</div><div class="fx19-goods">';
    shop.cards.forEach((it, i) => {
      const c = FX19.displayOf(it.id);
      const can = !it.sold && coins >= it.price;
      h += '<button class="fx19-good' + (it.sold ? ' sold' : '') + (c.rarity >= 3 ? ' rare' : '') + '" ' +
        (can ? 'data-act="fx19BuyCard" data-id="' + i + '"' : 'disabled') + '>' +
        '<span class="fx19-g-em">' + (c.emoji || '🃏') + '</span>' +
        '<b>' + this.esc(c.name) + '</b>' +
        '<span class="fx19-g-d">' + (c.cost >= 90 ? '不可打出' : (c.cost || 0) + ' 费') + ' · ' +
          this.esc(c.desc) + '</span>' +
        '<em>' + (it.sold ? '已售出' : '🪙 ' + it.price) + '</em>' +
      '</button>';
    });
    h += '</div>';

    /* 遗物 */
    if (shop.relic){
      const rd = (DATA.ABYSS_RELIC_MAP || {})[shop.relic.id] || {};
      const can = !shop.relic.sold && coins >= shop.relic.price;
      h += '<div class="fx19-sec">遗物</div><div class="fx19-goods">' +
        '<button class="fx19-good wide' + (shop.relic.sold ? ' sold' : '') + '" ' +
        (can ? 'data-act="fx19BuyRelic"' : 'disabled') + '>' +
        '<span class="fx19-g-em">' + (rd.emoji || '🗿') + '</span>' +
        '<b>' + this.esc(rd.name || shop.relic.id) + '</b>' +
        '<span class="fx19-g-d">' + this.esc(rd.desc || '') + '</span>' +
        '<em>' + (shop.relic.sold ? '已售出' : '🪙 ' + shop.relic.price) + '</em></button></div>';
    }

    /* 服务 */
    h += '<div class="fx19-sec">服务</div><div class="fx19-goods">' +
      '<button class="fx19-good' + (shop.remove.used ? ' sold' : '') + '" ' +
        (!shop.remove.used && coins >= shop.remove.price ? 'data-act="fx19PickCard" data-id="remove"' : 'disabled') + '>' +
        '<span class="fx19-g-em">✂️</span><b>撕一张牌</b>' +
        '<span class="fx19-g-d">永久移除卡组里一张</span>' +
        '<em>' + (shop.remove.used ? '已用过' : '🪙 ' + shop.remove.price) + '</em></button>' +
      '<button class="fx19-good' + (shop.upgrade.used ? ' sold' : '') + '" ' +
        (!shop.upgrade.used && coins >= shop.upgrade.price ? 'data-act="fx19PickCard" data-id="upgrade"' : 'disabled') + '>' +
        '<span class="fx19-g-em">🪨</span><b>磨一张牌</b>' +
        '<span class="fx19-g-d">永久升级一张</span>' +
        '<em>' + (shop.upgrade.used ? '已用过' : '🪙 ' + shop.upgrade.price) + '</em></button>' +
      '<button class="fx19-good' + (shop.potion.used ? ' sold' : '') + '" ' +
        (!shop.potion.used && coins >= shop.potion.price ? 'data-act="fx19BuyPotion"' : 'disabled') + '>' +
        '<span class="fx19-g-em">🧪</span><b>喝一瓶</b>' +
        '<span class="fx19-g-d">回复 ' + Math.round(((this.cfg().shop || {}).potionHealPct || 0.28) * 100) +
          '% 最大生命</span>' +
        '<em>' + (shop.potion.used ? '已用过' : '🪙 ' + shop.potion.price) + '</em></button>' +
    '</div>';

    h += '<div class="fx19-shop-f"><button class="fx18-go small" data-act="fx19LeaveShop">空手出门</button></div>';
    h += '</div>';
    UI.openPicker('🛒 半开的铺子', h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    return true;
  },

  /* 二级面板：从卡组里挑一张 */
  openCardPick(mode){
    let deck = [];
    try { deck = FX14.deck(); } catch(e){}
    const cfg = this.cfg().shop || {};
    const title = { remove:'✂️ 撕掉哪一张', upgrade:'🪨 磨哪一张', smith:'🔥 在火边磨哪一张' }[mode] || '选一张';
    const shop = FX19.ensure().shop;
    const price = mode === 'remove' ? (shop ? shop.remove.price : 0)
      : mode === 'upgrade' ? (shop ? shop.upgrade.price : 0) : 0;

    let h = '<div class="fx19-pick-note">' +
      (mode === 'remove' ? '撕掉之后这张牌永久消失。基础牌也可以撕。'
        : '升级会强化数值或改名，一张牌只能升一次。') +
      (price ? '　价格 <b>🪙 ' + price + '</b>：' + state.coins + ' 金币' : '') + '</div>';
    h += '<div class="fx19-pick">';
    let any = false;
    deck.forEach((id, i) => {
      const c = FX19.displayOf(id);
      const bad = (mode !== 'remove' && (c.upgraded || c.curse)) || (deck.length <= 5 && mode === 'remove');
      if (!bad) any = true;
      h += '<button class="fx19-pick-row' + (c.curse ? ' curse' : '') + (c.upgraded ? ' up' : '') + '" ' +
        (bad ? 'disabled' : 'data-act="fx19DoPick" data-id="' + i + '" data-id2="' + mode + '"') + '>' +
        '<span class="fx19-p-em">' + (c.emoji || '🃏') + '</span>' +
        '<b>' + this.esc(c.name) + '</b>' +
        '<span class="fx19-p-cost">' + (c.cost >= 90 ? '—' : (c.cost || 0)) + '</span>' +
        '<span class="fx19-p-d">' + (bad
          ? (c.upgraded ? '已经磨过' : (c.curse ? '诅咒磨不亮' : '至少留 5 张'))
          : this.esc(c.desc)) + '</span>' +
      '</button>';
    });
    h += '</div>';
    if (!any) h += '<div class="fx19-empty">牌组里没有可以处理的牌。</div>';
    h += '<div class="fx19-shop-f"><button class="fx19-mini" data-act="fx19Cancel">算了</button></div>';
    UI.openPicker(title, h);
    return true;
  },

  /* =========================================================
     四、营火：加一个「磨牌」
     ========================================================= */
  openRest(){
    if (!FX18.restNode()) return false;
    const mx = FX18.maxHp();
    const hp = FX18.hp();
    const gain = Math.round(mx * ((DATA.FX18 || {}).restHealPct || 0.3));
    let upg = 0;
    try { upg = FX14.deck().filter(id => !FX19.isUpgraded(id) && !FX19.isCurse(id)).length; } catch(e){}
    let h = '<div class="fx18-ev">' +
      '<div class="fx18-ev-em">🔥</div>' +
      '<div class="fx18-ev-x" data-tw>火还在烧，柴是新添的。你可以歇一会儿再往下走。</div></div>';
    h += '<div class="fx18-ev-opts">' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="heal"><b>烤一会儿火</b>' +
        '<span>' + (mx - hp < 1 ? '生命已经满了，选别的更划算'
          : '生命 +' + Math.min(gain, mx - hp) + '（' + hp + ' → ' + Math.min(mx, hp + gain) + '）') + '</span></button>' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="smith"><b>把一张牌放进火里磨</b>' +
        '<span>' + (upg ? '选一张升级，永久变强（还有 ' + upg + ' 张可磨）'
          : '没有可以磨的牌了') + '</span></button>' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="card"><b>在火边捡一张牌</b>' +
        '<span>随机得到一张稀有以上的卡</span></button>' +
      '<button class="fx18-opt" data-act="fx18Rest" data-id="remove"><b>烧掉一张牌</b>' +
        '<span>随机移除一张非基础牌，牌组更薄</span></button>' +
    '</div><div class="fx18-ev-foot">只能选一样</div>';
    UI.openPicker('🔥 阶角的火堆', h);
    const body = document.getElementById('pickerBody');
    if (body){ try { FX.typeInto(body); } catch(e){} }
    return true;
  },

  /* =========================================================
     五、动作
     ========================================================= */
  bindActions(){
    const A = UI.actions;
    const self = this;

    /* 岔路：接住问号与商店 */
    A.fx18Pick = (i) => {
      const r = FX18.ensure();
      const ch = (r.choices || [])[Number(i)];
      const res = FX18.pick(i);
      if (!res || res.ok === false){ toast('⚠️ ' + ((res && res.msg) || '走不过去')); return; }
      try { Sound.play('ui'); } catch(e){}
      if (res.note) { try { FX.gain('❓ ' + res.note, 'gain'); } catch(e){ toast('❓ ' + res.note); } }
      if (res.panel === 'event') UI15.openEvent();
      else if (res.panel === 'rest') self.openRest();
      else if (res.panel === 'treasure') UI15.openTreasure();
      else if (res.panel === 'shop') self.openShop();
      UI.renderWorld(true);
      /* 问号抽到精英是唯一会立刻进战斗的情况，战斗页自己会重绘 */
      if (ch && ch.type === 'unknown' && res.battle){ /* no-op */ }
    };

    /* 营火：smith 要先选牌 */
    A.fx18Rest = (k) => {
      if (String(k) === 'smith'){ self.openCardPick('smith'); return; }
      const res = FX18.restAct(String(k));
      if (!res.ok){ toast('⚠️ ' + (res.msg || '做不了')); return; }
      hideSheets();
      toast('🔥 ' + res.text);
      try { FX.gain(res.text, 'gain'); } catch(e){}
      UI.renderWorld(true);
    };

    /* 商店 */
    A.fx19BuyCard = (i) => {
      const res = FX19.buyCard(i);
      if (!res.ok){ toast('⚠️ ' + res.msg); return; }
      toast('🛒 ' + res.text);
      try { Sound.play('coin'); } catch(e){ try { Sound.play('ui'); } catch(e2){} }
      self.openShop();
      UI.renderWorld(true);
    };
    A.fx19BuyRelic = () => {
      const res = FX19.buyRelic();
      if (!res.ok){ toast('⚠️ ' + res.msg); return; }
      toast('🛒 ' + res.text);
      self.openShop();
      UI.renderWorld(true);
    };
    A.fx19BuyPotion = () => {
      const res = FX19.buyPotion();
      if (!res.ok){ toast('⚠️ ' + res.msg); return; }
      toast('🧪 ' + res.text);
      self.openShop();
      UI.renderWorld(true);
    };
    A.fx19PickCard = (mode) => { self.openCardPick(String(mode)); };
    A.fx19DoPick = (idx, mode) => {
      const i = Number(idx);
      const m = String(mode || 'smith');
      let res;
      if (m === 'remove') res = FX19.buyRemove(i);
      else if (m === 'upgrade') res = FX19.buyUpgrade(i);
      else res = FX19.smithAct(i);
      if (!res || res.ok === false){ toast('⚠️ ' + ((res && (res.msg || res.text)) || '做不了')); return; }
      hideSheets();
      toast('✅ ' + (res.text || '好了'));
      try { FX.gain(res.text || '好了', 'gain'); } catch(e){}
      UI.renderWorld(true);
    };
    A.fx19Cancel = () => {
      hideSheets();
      const r = FX18.ensure();
      if (r.node && r.node.type === 'shop') self.openShop();
      else UI.renderWorld(true);
    };
    A.fx19LeaveShop = () => {
      FX19.leaveShop();
      hideSheets();
      toast('🛒 空手出门');
      UI.renderWorld(true);
    };
  },

  /* =========================================================
     六、包装 UI15
     ========================================================= */
  patch(){
    if (UI15._fx19Patched) return;
    const self = this;

    UI15.forkHTML = function(){ return self.forkHTML(); };
    UI15.deckCard = function(){ return self.deckCard(); };
    UI15.openRest = function(){ return self.openRest(); };

    /* 准备页补一张「这一版多了什么」的说明 */
    const origStart = UI15.startHTML.bind(UI15);
    UI15.startHTML = function(){
      let h = origStart();
      h += '<div class="card"><div class="card-t">❓ 这一版多了什么</div>' +
        '<div class="card-d">' +
        '<b>问号节点</b>：进去之前你不知道是什么 —— 可能是事件、战斗、商店、宝箱，也可能直接撞上精英。<br>' +
        '<b>商店</b>：三张牌、一件遗物、撕牌 / 磨牌 / 一瓶药，价格随层数涨，带「旧币」遗物能便宜四分之一。<br>' +
        '<b>诅咒</b>：有些选择会给牌组塞一张不能打出的废牌，占手牌位，回合结束还会掉血。<br>' +
        '<b>磨牌</b>：营火可以把一张牌永久升级成 +，卡组面板里名字后面带 + 就是磨过的。<br>' +
        '<b>精英词缀</b>：从第 3 层起，精英会带狂暴 / 荆棘 / 再生 / 坚甲 / 剧毒之一。' +
        '</div></div>';
      return h;
    };

    /* 卡牌面板：诅咒牌描红，不可打出的给个提示 */
    if (typeof UI10 !== 'undefined' && typeof UI10.playCard === 'function'){
      const prev = UI10.playCard.bind(UI10);
      UI10.playCard = function(idx){
        try {
          const b = (FX14.abyss() || {}).battle;
          const card = b && b.hand ? b.hand[parseInt(idx, 10)] : null;
          if (card){
            const def = (DATA.ABYSS.cardById || {})[card.id] || {};
            const isCurse = (card.tags || []).indexOf('CURSE') >= 0 ||
              (def.tags || []).indexOf('CURSE') >= 0;
            if (isCurse){
              toast('☠️ 「' + (card.name || '诅咒') + '」打不出去，它只会占着你的手');
              try { Sound.play('error'); } catch(e){}
              return;
            }
          }
        } catch(e){}
        return prev(idx);
      };
    }

    this.bindActions();
    UI15._fx19Patched = true;
  },

  init(){
    try { this.patch(); } catch(e){ console.error('[fx19 ui]', e); }
  }
};

UI16.init();
