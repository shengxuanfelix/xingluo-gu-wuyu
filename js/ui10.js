/* =========================================================
   ui10.js —— FX1.4 界面层
   ---------------------------------------------------------
   通过 UI.sceneRenderers / UI.headRenderers / UI.actions /
   UI.afterRender 增量注册，不改动任何旧文件。
   场景：谷底深渊（爬塔卡牌）；餐厅新菜品；广场/钓场/林场/剧院新 NPC；
   八卦图鉴；隐故事线；回忆相册；歌姬事件；晟轩追求线。
   ========================================================= */
'use strict';

const UI10 = {
  _queue: [],
  _showing: false,
  _leavesTimer: null,

  esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); },
  card(title, inner, cls){ return '<div class="card ' + (cls || '') + '"><div class="card-t">' + title + '</div>' + inner + '</div>'; },
  btn(act, label, id, id2, cls, disabled){
    return '<button class="btn-s ' + (cls || '') + '" data-act="' + act + '"' +
      (id !== undefined ? ' data-id="' + this.esc(id) + '"' : '') +
      (id2 !== undefined ? ' data-id2="' + this.esc(id2) + '"' : '') +
      (disabled ? ' disabled' : '') + '>' + label + '</button>';
  },
  prog(v, max){ const p = max > 0 ? Math.max(0, Math.min(100, v / max * 100)) : 0;
    return '<div class="prog fx-bar" style="--fx-bar:' + p.toFixed(1) + '%"><i style="width:' + p.toFixed(1) + '%"></i></div>'; },

  /* =========================================================
     事件队列：所有隐藏事件 / 剧情统一打字机播放
     ========================================================= */
  pushEvent(p){
    this._queue.push(p);
    this.drain();
  },
  /* speaker 名字 → 立绘 id；也认 p.actor 显式指定 */
  actorId(p){
    if (p.actor && Portrait14.cfg[p.actor]) return p.actor;
    const name = String(p.speaker || '');
    if (!name) return null;
    const hit = Object.keys(Portrait14.cfg).find(k => Portrait14.cfg[k].name === name ||
      name.indexOf(Portrait14.cfg[k].name) >= 0 || Portrait14.cfg[k].name.indexOf(name) >= 0);
    if (hit) return hit;
    const n = (DATA.DIVAS || []).find(d => d.name === name || name.indexOf(d.name) >= 0);
    return n ? n.id : null;
  },
  drain(){
    if (this._showing || !this._queue.length) return;
    const p = this._queue.shift();
    this._showing = true;
    const lines = (p.lines || []).filter(Boolean);
    const buttons = '<div class="fxd-btns">' + this.btn('fx14EventNext', '继续', undefined, undefined, 'gold') + '</div>';
    /* 立绘：按 speaker 名字反查角色 id，命中就挂半身像 */
    const charId = p.actor || this.actorId(p);
    const portrait = charId ? Portrait14.frame(charId, { label:false }) : '';
    FX.say(p.title || '山谷来信', lines, {
      speaker:p.speaker || '', emoji:p.emoji || '', badge:p.badge || '',
      portrait:portrait,
      note:p.badge ? '<span class="fx-badge">' + this.esc(p.badge) + '</span>' : '',
      buttons:buttons, cls:p.quiet ? 'quiet' : ''
    });
    if (p.badge) FX.gain(p.badge, 'event');
    if (p.leaves) this.spawnLeaves();
  },
  nextEvent(){
    hideSheets();
    this._showing = false;
    const p = this._lastEvent;
    this._lastEvent = null;
    setTimeout(() => this.drain(), 120);
  },
  spawnLeaves(){
    const host = document.getElementById('app');
    if (!host || this._leavesTimer) return;
    const box = document.createElement('div');
    box.className = 'fx-leaves';
    for (let i = 0; i < 18; i++){
      const s = document.createElement('i');
      s.textContent = '🍁';
      s.style.left = (Math.random() * 100) + '%';
      s.style.animationDelay = (Math.random() * 3).toFixed(2) + 's';
      s.style.animationDuration = (4 + Math.random() * 3).toFixed(2) + 's';
      s.style.fontSize = (12 + Math.random() * 12).toFixed(0) + 'px';
      box.appendChild(s);
    }
    host.appendChild(box);
    this._leavesTimer = setTimeout(() => { box.remove(); this._leavesTimer = null; }, 7500);
  },

  /* =========================================================
     一、谷底深渊场景
     ========================================================= */
  abyssHead(){
    const a = FX14.abyss();
    const meta = FX14.metaGrowth();
    return '<div class="scene-head-inner"><span class="sh-em">🕳️</span>' +
      '<div class="sh-main"><div class="sh-t">谷底深渊 <span class="ct-x">第 ' + a.floor + '/' + DATA.ABYSS.floors + ' 层 · ' +
      this.esc(DATA.ABYSS.layerNames[Math.min(a.floor - 1, DATA.ABYSS.layerNames.length - 1)]) + '</span></div>' +
      '<div class="sh-d">回合外攒装备，回合内组卡组 · 最深 ' + (a.best || 0) + ' 层</div></div>' +
      '<div class="sh-r">⚔ ' + meta.damageBonus + ' · ❤ +' + (meta.maxHp - 80) + ' · ⚡ ' + meta.energy + '</div></div>';
  },
  abyssHTML(){
    const a = FX14.abyss();
    const meta = FX14.metaGrowth();
    let html = '';

    /* 战斗进行中：渲染战斗面板 */
    if (a.inBattle && a.battle){
      html += this.battleHTML(a.battle);
      return html;
    }

    /* 爬塔准备 */
    html += this.card('🕳️ 下潜准备 <span class="ct-x">' + (a.cleared ? '已抵谷底' : '第 ' + a.floor + ' 层') + '</span>',
      '<div class="card-d">带上武器与卡组往下走。每 3 层有一块无名残页，' +
      '第 ' + DATA.ABYSS.floors + ' 层的守卫碎成深渊核。</div>' +
      '<div class="fx-meta">' +
        '<span>最大生命 <b>' + meta.maxHp + '</b></span>' +
        '<span>起始能量 <b>' + meta.energy + '</b></span>' +
        '<span>攻击加成 <b>+' + meta.damageBonus + '</b></span>' +
        '<span>额外抽牌 <b>+' + meta.drawBonus + '</b></span>' +
      '</div>' +
      (meta.companionBonus ? '<div class="card-d fx-comp">💞 ' + this.esc(meta.companionBonus) + '</div>' : '') +
      '<div class="fx-acts">' + this.btn('fx14StartRun', '🃏 开始下潜', undefined, undefined, 'gold') +
        this.btn('fx14CardShop', '🛒 卡组 ' + FX14.deck().length + '/30', undefined, undefined) +
        this.btn('fx14AbyssLore', '🕯️ 残页 ' + Object.keys(FX14.ensure().loreFound).length + '/36') + '</div>');

    /* 回合外：武器成长 */
    let w = '<div class="card-d">在铁匠铺 / 矿洞 / 加工坊找到武器，用矿石升级。等级会真实写进下一场战斗。</div>';
    const sources = FX14.weaponSources();
    (DATA.ABYSS.weapons || []).forEach(wp => {
      const lv = FX14.weaponLv(wp.id);
      const src = sources.find(s => s.id === wp.id);
      w += '<div class="fx-weap' + (lv ? ' on' : '') + '">' +
        '<span class="fxw-em">' + (DATA.ABYSS.weapons.find(x => x.id === wp.id) ? '🗡️' : '⚙️') + '</span>' +
        '<div class="fxw-main"><div class="fxw-t">' + this.esc(wp.name) + ' <span class="ct-x">Lv.' + lv + '/' + DATA.ABYSS.weaponMaxLv + '</span></div>' +
        '<div class="fxw-d">' + this.esc(wp.desc) + (src ? ' · 出处：' + this.esc(src.from) : '') + '</div></div>' +
        (lv ? this.btn('fx14WpnUp', '升级', wp.id, undefined, '') :
              this.btn('fx14WpnGet', '取得', wp.id, undefined, 'gold')) + '</div>';
      if (src && !lv) w += '<div class="fxw-src">「' + this.esc(src.text) + '」</div>';
    });
    html += this.card('⚒️ 回合外 · 装备成长', w);

    /* 卡组预览 */
    const deck = FX14.deck();
    let d = '<div class="card-d">基础 10 张，每爬一层按层数补卡。点开卡组可移除旧卡、加入新卡。</div><div class="fx-deck">';
    deck.slice(0, 14).forEach(id => {
      const c = DATA.ABYSS.cards.find(x => x.id === id) || { name:id, emoji:'🃏', cost:0 };
      d += '<span class="fx-card-mini" title="' + this.esc(c.desc || '') + '">' + c.emoji + ' ' + this.esc(c.name) + ' <i>' + c.cost + '</i></span>';
    });
    if (deck.length > 14) d += '<span class="fx-card-mini more">+' + (deck.length - 14) + '</span>';
    d += '</div>';
    html += this.card('🃏 回合内 · 卡组', d);
    return html;
  },

  battleHTML(b){
    const st = b.getState ? b.getState() : null;
    if (!st) return this.card('⚠️ 战斗状态异常', '<div class="card-d">请重新下潜。</div>');
    const p = st.player || {}, foes = st.enemies || [];
    let html = '<div class="fx-battle">';
    html += '<div class="fxb-top"><span>🕳️ 第 ' + st.floor + ' 层 · 回合 ' + st.turn + '</span>' +
      '<span class="fxb-energy">⚡ ' + st.energy + '</span></div>';
    /* 敌人 */
    html += '<div class="fxb-foes">';
    foes.forEach((e, i) => {
      const hpPct = e.maxHp ? (e.hp / e.maxHp * 100) : 0;
      const intent = (e.intents && e.intents[0]) ? e.intents[0] : null;
      html += '<div class="fxb-foe' + (e.hp <= 0 ? ' dead' : '') + '" data-foe="' + i + '">' +
        '<div class="fxbf-em">' + (b.enemies && b.enemies[i] && b.enemies[i].emoji ? b.enemies[i].emoji : '👤') + '</div>' +
        '<div class="fxbf-n">' + this.esc(e.name) + '</div>' +
        '<div class="fxbf-hp"><i style="width:' + hpPct.toFixed(1) + '%"></i><span>' + Math.max(0, e.hp) + '/' + e.maxHp + '</span></div>' +
        '<div class="fxbf-block">🛡 ' + (e.block || 0) + '</div>' +
        (intent ? '<div class="fxbf-intent">意图：' + this.esc(this.intentText(intent)) + '</div>' : '') +
        this.fxBuffs(e.buffs) + '</div>';
    });
    html += '</div>';
    /* 玩家 */
    const php = p.maxHp ? (p.hp / p.maxHp * 100) : 0;
    html += '<div class="fxb-player"><div class="fxbp-l"><b>你</b>' +
      '<div class="fxbf-hp"><i style="width:' + php.toFixed(1) + '%"></i><span>' + Math.max(0, p.hp) + '/' + p.maxHp + '</span></div>' +
      this.fxBuffs(p.buffs) + '</div><div class="fxbp-r">🛡 ' + (p.block || 0) + '</div></div>';
    /* 手牌 */
    html += '<div class="fxb-hand">';
    (st.hand || []).forEach((c, i) => {
      html += '<button class="fxb-card ' + (c.type || 'SKILL').toLowerCase() + '" data-act="fx14PlayCard" data-id="' + i + '">' +
        '<span class="fxbc-cost">' + (c.cost != null ? c.cost : 0) + '</span>' +
        '<span class="fxbc-em">' + (c.emoji || '🃏') + '</span>' +
        '<b>' + this.esc(c.name) + '</b>' +
        '<span class="fxbc-d">' + this.esc(c.description || c.desc || '') + '</span></button>';
    });
    if (!st.hand || !st.hand.length) html += '<div class="fxb-empty">手牌空了，结束回合再抽</div>';
    html += '</div>';
    html += '<div class="fxb-ctl">' +
      '<span>抽牌 ' + (st.drawPile || []).length + ' · 弃牌 ' + (st.discardPile || []).length + ' · 消耗 ' + (st.exhaustPile || []).length + '</span>' +
      this.btn('fx14EndTurn', '结束回合 ▸', undefined, undefined, 'gold') +
      this.btn('fx14Flee', '撤退') + '</div>';
    /* 事件日志（引擎 EventBus 推送） */
    const log = (b.getLog ? b.getLog() : []).slice(-6).reverse();
    if (log.length){
      html += '<div class="fxb-log">';
      log.forEach(ev => { html += '<div class="fxbl"><i>' + this.esc(ev.event) + '</i> ' + this.esc(this.eventBrief(ev)) + '</div>'; });
      html += '</div>';
    }
    html += '</div>';
    return html;
  },
  intentText(i){
    const map = { ATTACK:'攻击', DEFEND:'防御', BUFF:'强化', DEBUFF:'削弱', HEAL:'回复' };
    return (map[i.type] || i.type) + (i.value ? ' ' + i.value : '') + (i.name ? ' · ' + i.name : '');
  },
  fxBuffs(buffs){
    if (!buffs) return '';
    const keys = Object.keys(buffs).filter(k => (buffs[k] || 0) > 0);
    if (!keys.length) return '';
    const names = { STRENGTH:'力量', WEAK:'虚弱', VULNERABLE:'易伤', POISON:'中毒',
                    DEXTERITY:'敏捷', THORNS:'荆棘', REGEN:'再生', FRAIL:'脆弱' };
    return '<div class="fx-buffs">' + keys.map(k =>
      '<span class="fx-buff b-' + k.toLowerCase() + '">' + (names[k] || k) + ' ' + buffs[k] + '</span>').join('') + '</div>';
  },
  eventBrief(ev){
    const d = ev.data || {};
    switch(ev.event){
      case 'CARD_PLAYED': return (d.card_id || '') + (d.damage ? ' · ' + d.damage + ' 伤害' : '');
      case 'DAMAGE_DEALT': return (d.target || '') + ' -' + (d.hp_loss || 0);
      case 'BLOCK_GAINED': return '+' + (d.amount || 0) + ' 格挡';
      case 'CARD_DRAWN': return (d.name || d.card_id || '');
      case 'BUFF_APPLIED': return (d.buff || d.buffName || '') + ' +' + (d.stacks || d.value || 0);
      case 'ENTITY_DIED': return (d.name || d.target || '');
      case 'TURN_START': return (d.side === 'enemy' ? '敌方' : '你的') + '回合';
      case 'BATTLE_END': return (d.result || '');
      default: return '';
    }
  },
  playCard(idx){
    const a = FX14.abyss();
    const b = a.battle;
    if (!b) return;
    const r = b.playCard(parseInt(idx, 10), null);
    if (r && r.ok !== false) Sound.play('abyssHit');
    if (r && r.ok === false) toast('⚠️ ' + (r.msg || r.reason || '打不出这张'));
    this.checkBattleEnd(b);
    UI.renderWorld(true);
  },
  endTurn(){
    const a = FX14.abyss();
    const b = a.battle;
    if (!b) return;
    b.endPlayerTurn();
    this.checkBattleEnd(b);
    UI.renderWorld(true);
  },
  checkBattleEnd(b){
    const st = b.getState ? b.getState() : null;
    if (!st) return;
    if (st.result === 'WIN' || st.phase === 'BATTLE_END' && st.result === 'WIN'){
      FX.gain('通关！', 'win');
      Sound.play('abyssWin');
      FX14.endRun(true); UI.renderWorld(true); return;
    }
    if (st.result === 'LOSE' || (st.player && st.player.hp <= 0)){
      FX.gain('力竭', 'lose');
      FX14.endRun(false); UI.renderWorld(true); return;
    }
    const alive = (st.enemies || []).some(e => e.hp > 0);
    if (!alive && (st.enemies || []).length){
      FX.gain('通关！', 'win');
      FX14.endRun(true); UI.renderWorld(true);
    }
  },

  /* =========================================================
     二、餐厅新菜品 / 新 NPC 卡 / 图鉴 / 相册
     ========================================================= */
  foodHTML(){
    const f = FX14.ensure();
    let h = '<div class="card-d">新菜可以现吃回体力，也能买进背包当礼物。' +
      '每个人都有自己的口味，送对了好感涨得更多。' +
      (f.caibaoToday ? ' <b>今日菜包 ' + f.caibaoToday + '/' + (DATA.FX14.caibaoThreshold || 50) + '</b>' : '') + '</div>';
    h += '<div class="fx-foods">';
    (DATA.FX14_FOOD_IDS || []).forEach(id => {
      const d = DATA.dishById(id); if (!d) return;
      h += '<div class="fx-food"><span class="fxf-em">' + d.emoji + '</span>' +
        '<div class="fxf-m"><b>' + this.esc(d.name) + '</b><span>' + d.price + '🪙 · +' + d.stamina + ' 体力 · 持有 ' + World.inv(id) + '</span></div>' +
        '<div class="fxf-b">' + this.btn('fx14Eat', '吃', id, undefined, 'gold') +
        this.btn('fx14BuyFood', '买', id, undefined) + this.btn('fx14GiftFood', '送', id, undefined) + '</div></div>';
    });
    h += '</div>';
    return this.card('🥬 今日新菜', h);
  },
  npcHTML(scene){
    const f = FX14.ensure();
    const list = (DATA.FX14_NPCS || []).filter(n => n.scene === scene);
    if (!list.length) return '';
    let h = '<div class="fx-npcs">';
    list.forEach(n => {
      const locked = !f.unlocked[n.id] && n.id !== 'caibao_god';
      const aff = FX14.aff(n.id);
      const married = FX14.marriedStatus(n.id);
      h += '<div class="fx-npc' + (locked ? ' locked' : '') + '" style="--npc:' + n.color + '">' +
        '<span class="fxn-em">' + (locked ? '❔' : n.emoji) + '</span>' +
        '<div class="fxn-m"><b>' + this.esc(locked ? '？？？' : n.name) + '</b>' +
          '<span>' + this.esc(locked ? '还没在山谷出现过' : n.role) + '</span>' +
          (!locked && aff ? '<div class="fxn-aff"><i style="width:' + aff + '%"></i></div><span class="fxn-av">好感 ' + aff + '</span>' : '') +
          (married ? '<span class="fxn-married">' + this.esc(married) + '</span>' : '') + '</div>' +
        (!locked ? '<div class="fxn-b">' + this.btn('fx14Npc', '互动', n.id, undefined, 'gold') + '</div>' : '') +
        '</div>';
    });
    h += '</div>';
    return this.card('✨ 山谷新面孔', h);
  },
  openNpc(id){
    const n = FX14.npcDef(id);
    if (!n) return;
    const f = FX14.ensure();
    if (id === 'juzi'){
      /* 仅可互动不可攻略 + 晟轩追求线 */
      let h = '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>';
      h += '<div class="card-d">她只是温和地跟你聊几句，别的话不说。</div>';
      if (FX14.courtshipAvailable()){
        h += '<div class="fx-court" data-tw>晟轩今天把本子合上又打开，末了憋出一句：「我很喜欢橘子小黑，但是怕她只是把我当朋友。」</div>' +
          '<div class="fxd-btns">' +
          this.btn('fx14Court', '喜欢就去尝试，万一她也喜欢你呢', 'encourage', undefined, 'gold') +
          this.btn('fx14Court', '再等等吧', 'wait', undefined, '') + '</div>';
      } else if (f.courtship.done){
        h += '<div class="card-d">他们的婚礼办完了。晟轩念誓词一遍就过。</div>';
      }
      h += '<div style="margin-top:8px">' + this.btn('fx14GiftFood', '送份吃的', 'dish_caibao', undefined) + '</div>';
      h = Portrait14.frame('juzi', { label:false }) + h;
      UI.openPicker('🍊 ' + n.name, h);
      const b = $('pickerBody'); if (b) FX.typeInto(b);
      return;
    }
    if (id === 'yiluo'){
      const L = DATA.YILUO_LINES || {};
      let h = '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>' +
        '<div class="card-d">好感 ' + FX14.aff('yiluo') + ' · 只靠陪仓鼠和钓上来的鱼增长，礼物她不收。</div>';
      (L.greet || []).slice(0, 2).forEach(t => h += '<div class="fx-line" data-tw>' + this.esc(t) + '</div>');
      h = Portrait14.frame('yiluo', { aff:FX14.aff('yiluo'), label:false }) + h;
      UI.openPicker('🎣 ' + n.name, h);
      const b = $('pickerBody'); if (b) FX.typeInto(b);
      return;
    }
    if (id === 'ju'){
      let h = '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>';
      (DATA.JU_SONGS.songs || []).forEach((s, i) => {
        h += '<div class="fx-song"><b>' + this.esc(s.name) + '</b>' +
          this.btn('fx14JuSong', '▶ 播放', String(i), undefined, 'gold') + '</div>';
      });
      h = Portrait14.frame('ju', { label:false }) + h;
      UI.openPicker('🌸 ' + n.name, h);
      return;
    }
    if (id === 'fengge'){
      const L = DATA.FENGGE_LINES || {};
      let h = '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>';
      ((L.daily || []).concat(L.greet || [])).slice(0, 3).forEach(t => h += '<div class="fx-line" data-tw>' + this.esc(t) + '</div>');
      h = Portrait14.frame('fengge', { label:false }) + h;
      UI.openPicker('🍁 ' + n.name, h);
      const b = $('pickerBody'); if (b) FX.typeInto(b);
      return;
    }
    if (id === 'caibao'){
      let h = '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>' +
        '<div class="card-d">好感 ' + FX14.aff('caibao') + ' · 已走过的日常 ' +
        FX14.caibaoEvents.filter(e => f.eventSeen[e.id]).length + '/' + FX14.caibaoEvents.length + '</div>';
      h += '<div class="fxd-btns">' + this.btn('fx14CaibaoDate', '💐 约会', undefined, undefined, 'gold') +
        this.btn('fx14GiftFood', '送菜包', 'dish_caibao', undefined) + '</div>';
      h = Portrait14.frame('caibao', { aff:FX14.aff('caibao'), label:false }) + h;
      UI.openPicker('🥬 ' + n.name, h);
      const b = $('pickerBody'); if (b) FX.typeInto(b);
      return;
    }
    UI.openPicker(n.emoji + ' ' + n.name, Portrait14.frame(n.id, { label:false }) +
      '<div class="fx-npc-detail" data-tw>' + this.esc(n.bio) + '</div>');
    const b = $('pickerBody'); if (b) FX.typeInto(b);
  },
  playJuSong(i){
    const s = (DATA.JU_SONGS.songs || [])[parseInt(i, 10)];
    if (!s) return;
    let h = '<div class="fx-lyrics">';
    (s.lines || []).forEach(l => h += '<div class="fx-lyric" data-tw>' + this.esc(l) + '</div>');
    h += '</div><div class="card-d">🎤 ' + this.esc(DATA.JU_SONGS.name) + ' · ' + this.esc(s.name) + '</div>';
    UI.openPicker('🌸 ' + s.name, Portrait14.frame('ju', { label:false }) + h);
    const b = $('pickerBody'); if (b) FX.typeInto(b);
    if (typeof Stage !== 'undefined' && Stage.play){ try { Stage.play(s.name, s.lines); } catch(e){} }
  },

  /* 八卦图鉴 + 隐故事 + 相册 三合一「记录」面板 */
  openRecords(){
    const f = FX14.ensure();
    let h = '<div class="fx-tabs-note">八卦 / 残页 / 相册 · 都在村长家那本册子里</div>';
    /* 八卦图鉴 */
    h += this.card('📓 八卦图鉴', (DATA.GOSSIP_SETS || []).map(set => {
      const p = FX14.gossipSetProgress(set.id);
      const done = !!f.gossipSets[set.id];
      return '<div class="fx-gs' + (done ? ' done' : '') + '"><span>' + set.emoji + '</span>' +
        '<div class="fxgs-m"><b>' + this.esc(set.name) + '</b><span>' + p.have + '/' + p.need + ' 条' +
        (done ? ' · 隐藏事件已触发' : '') + '</span>' + this.prog(p.have, p.need) + '</div></div>';
    }).join(''));
    /* 隐故事线 */
    h += this.card('🕯️ 无名残页', '<div class="card-d">四条线索散在八卦、深渊和年信里。集齐一条，只多一句考证注，不给答案。</div>' +
      (DATA.FX14.loreClues || []).map(c => {
        const n = FX14.loreCount(c.id);
        const rv = f.loreRevealed[c.id] ? (DATA.LORE_REVEALS || {})[c.id] : null;
        return '<div class="fx-lore' + (rv ? ' done' : '') + '" data-act="fx14LoreRead" data-id="' + c.id + '">' +
          '<span>' + c.emoji + '</span><div class="fxl-m"><b>' + this.esc(c.name) + '</b>' +
          '<span>' + n + '/' + c.fragments + ' 片' + (rv ? ' · 已收束' : '') + '</span></div>' +
          this.btn('fx14LoreRead', rv ? '重读' : '翻看', c.id, undefined) + '</div>';
      }).join(''));
    /* 回忆相册 */
    const albums = Object.keys(f.album).sort((a, b) => (f.album[a].day || 0) - (f.album[b].day || 0));
    h += this.card('📔 回忆相册', albums.length ? albums.map(k => {
      const a = f.album[k];
      return '<div class="fx-album"><span>' + (a.emoji || '📔') + '</span><div class="fxa-m">' +
        '<b>' + this.esc(a.title) + '</b><span>第 ' + a.day + ' 天</span>' +
        '<div class="fxa-t" data-tw>' + this.esc(a.text) + '</div></div></div>';
    }).join('') : '<div class="card-d">还没有照片。每过 40 天，晟轩会寄一封信来。</div>');
    UI.openPicker('📔 山谷记录', h);
    const body = $('pickerBody'); if (body) FX.typeInto(body);
  },
  openLore(clue){
    const f = FX14.ensure();
    const list = FX14.loreClue(clue);
    const rv = f.loreRevealed[clue] ? (DATA.LORE_REVEALS || {})[clue] : null;
    let h = '<div class="card-d">已找到 ' + FX14.loreCount(clue) + '/' + list.length + ' 片。读过的才摊开。</div>';
    list.forEach(x => {
      const got = !!f.loreFound[x.id];
      h += '<div class="fx-frag' + (got ? '' : ' locked') + '"><b>' + this.esc(got ? x.title : '？？？') + '</b>' +
        '<span class="fxf-src">' + this.esc(got ? x.source : '尚未找到') + '</span>' +
        '<div class="fxf-t" data-tw>' + this.esc(got ? x.text : '这一页还空着。') + '</div>' +
        (got ? '<div class="fxf-hint">考证注：' + this.esc(x.hint) + '</div>' : '') + '</div>';
    });
    if (rv) h += '<div class="fx-reveal"><b>' + this.esc(rv.title) + '</b><div data-tw>' + this.esc(rv.text) + '</div></div>';
    UI.openPicker('🕯️ ' + ((DATA.FX14.loreClues.find(c => c.id === clue) || {}).name || '残页'), h);
    const b = $('pickerBody'); if (b) FX.typeInto(b);
  },
  openCardShop(){
    const deck = FX14.deck();
    let h = '<div class="card-d">卡组 ' + deck.length + '/30 · 点卡牌移除。每爬一层会自动补一张。</div><div class="fx-deck edit">';
    deck.forEach((id, i) => {
      const c = DATA.ABYSS.cards.find(x => x.id === id) || { name:id, emoji:'🃏', cost:0 };
      h += '<button class="fx-card-mini" data-act="fx14DeckDel" data-id="' + i + '">' + c.emoji + ' ' +
        this.esc(c.name) + ' <i>' + c.cost + '</i> ✕</button>';
    });
    h += '</div><div class="card-sep"></div><div class="card-d">加入新卡：</div><div class="fx-deck">';
    (DATA.ABYSS.cards || []).forEach(c => {
      h += '<button class="fx-card-mini" data-act="fx14DeckAdd" data-id="' + c.id + '" title="' + this.esc(c.desc) + '">' +
        c.emoji + ' ' + this.esc(c.name) + ' <i>' + c.cost + '</i> +</button>';
    });
    h += '</div>';
    UI.openPicker('🛒 整理卡组', h);
  },
  openGiftPicker(foodId){
    const f = FX14.ensure();
    const ids = (DATA.FX14_NPCS || []).filter(n => n.id !== 'caibao_god' && f.unlocked[n.id]).map(n => n.id);
    /* 也允许送给现有可攻略角色 */
    const all = ids.concat((DATA.ROMANCE || []).map(r => r.id));
    let h = '<div class="card-d">送 ' + this.esc((DATA.dishById(foodId) || {}).name || '') + ' 给谁？' +
      '名字后面标了口味，送对了好感更高。</div>';
    all.forEach(id => {
      const n = FX14.npcDef(id) || (DATA.ROMANCE || []).find(r => r.id === id);
      if (!n) return;
      const taste = FX14.foodTaste(id, foodId);
      const mark = ({ love:'💚 最爱', like:'🙂 喜欢', dislike:'😅 不太合', neutral:'· 一般' })[taste];
      h += '<div class="fx-gift-row">' + this.btn('fx14GiftTo', (n.emoji || '🙂') + ' ' + this.esc(n.name || ''),
        id, foodId, taste === 'love' ? 'gold' : '') + '<span class="fx-taste t-' + taste + '">' + mark + '</span></div>';
    });
    UI.openPicker('🎁 送一份吃的', h);
  },

  /* =========================================================
     三、注册
     ========================================================= */
  init(){
    const self = this;
    const A = UI.actions;

    /* --- 谷底深渊场景 --- */
    UI.headRenderers.abyss = () => this.abyssHead();
    UI.sceneRenderers.abyss = () => this.abyssHTML();

    /* --- 追加到既有场景（包装，不覆盖） --- */
    const wrap = (id, fn) => {
      const prev = UI.sceneRenderers[id];
      UI.sceneRenderers[id] = () => (prev ? prev() : '') + fn();
    };
    if (UI.sceneRenderers.diner) wrap('diner', () => this.foodHTML());
    ['social','fishing','forest','theatre'].forEach(sc => {
      if (UI.sceneRenderers[sc]) wrap(sc, () => this.npcHTML(sc));
    });

    /* --- 动作 --- */
    A.fx14EventNext   = () => this.nextEvent();
    A.fx14StartRun    = () => { FX14.startRun(); UI.renderWorld(true); };
    A.fx14EndTurn     = () => this.endTurn();
    A.fx14PlayCard    = (idx) => this.playCard(idx);
    A.fx14Flee        = () => { FX14.endRun(false); UI.renderWorld(true); };
    A.fx14WpnUp       = (id) => { const r = FX14.upgradeWeapon(id); toast(r.ok ? '⚒️ 升到 Lv.' + r.lv : '⚠️ ' + r.msg); UI.renderWorld(true); };
    A.fx14WpnGet      = (id) => { const r = FX14.grantWeapon(id); if (r.ok) toast('⚒️ 得到了 ' + (DATA.item(id).name || id)); UI.renderWorld(true); };
    A.fx14CardShop    = () => this.openCardShop();
    A.fx14DeckAdd     = (id) => { FX14.addCard(id); this.openCardShop(); };
    A.fx14DeckDel     = (i) => { FX14.removeCard(parseInt(i, 10)); this.openCardShop(); };
    A.fx14AbyssLore   = () => this.openRecords();
    A.fx14LoreRead    = (id) => this.openLore(id);
    A.fx14Records     = () => this.openRecords();
    A.fx14Eat         = (id) => { const r = FX14.eatFood(id);
      toast(r.ok ? '🍽️ ' + r.name + ' · 体力 +' + r.gain : '⚠️ ' + r.msg);
      if (r.ok) FX.gain('体力 +' + r.gain, 'gain'); UI.renderWorld(true); };
    A.fx14BuyFood     = (id) => {
      const d = DATA.dishById(id); if (!d) return;
      if (state.coins < d.price){ toast('🪙 金币不够'); return; }
      state.coins -= d.price; World.add(id, 1); World.discover(id);
      toast('🛍️ 买下 ' + d.name); FX.gain('获得 ' + d.name, 'gain'); renderHUD(); UI.renderWorld(true);
    };
    A.fx14GiftFood    = (id) => this.openGiftPicker(id);
    A.fx14GiftTo      = (id, food) => {
      if (id === 'yiluo'){ toast(FX14.yiluoForbidGift().msg); return; }
      const r = FX14.giftFood(id, food);
      if (!r.ok){ toast('⚠️ ' + r.msg); return; }
      toast('🎁 ' + r.name + ' · ' + r.text + (r.delta ? '（好感 +' + r.delta + '）' : ''));
      FX.gain(r.delta > 0 ? '好感 +' + r.delta : r.text, r.delta > 0 ? 'love' : 'gain');
      hideSheets(); UI.renderWorld(true);
    };
    A.fx14Npc         = (id) => this.openNpc(id);
    A.fx14CaibaoDate  = () => { const r = FX14.dateCaibao();
      if (!r.ok) toast(r.msg); else FX.gain('好感 +' + (r.event.hearts + 2), 'love');
      hideSheets(); UI.renderWorld(true); };
    A.fx14Court       = (key) => { const r = FX14.courtshipAnswer(key);
      if (r.ok){ hideSheets(); FX.say('🎩 晟轩', [r.reply], { speaker:'晟轩', emoji:'🎩' }); } };
    A.fx14JuSong      = (i) => this.playJuSong(i);
    A.fx14DivaEvent   = (id) => { const r = FX14.playDivaEvent(id, id); if (!r.ok) toast(r.msg); };
    A.fx14MapleCheck  = () => FX14.checkMapleFull();

    /* --- 事件钩子 --- */
    Hooks.on('fx14Event', (p) => self.pushEvent(p));
    Hooks.on('fx14Leaves', () => self.spawnLeaves());
    Hooks.on('fx14Aff', (p) => { if (!p.quiet) FX.gain('好感 +' + p.delta + (p.source ? ' · ' + p.source : ''), 'love'); });
    Hooks.on('fx14Unlock', (p) => { const n = FX14.npcDef(p.id); if (n) FX.gain(n.emoji + ' ' + n.name + ' 出现了', 'event'); });
    Hooks.on('fx14Wedding', () => FX.gain('💐 婚礼完成', 'event'));
    Hooks.on('fx14Abyss', (p) => {
      if (p.phase === 'start' && !p.ok) toast('⚠️ 战斗引擎未就绪，请重试');
      if (p.phase === 'win') FX.gain('第 ' + p.floor + ' 层通过', 'win');
      if (p.phase === 'lose') FX.gain('退到第 ' + p.floor + ' 层', 'lose');
    });

    /* --- 记录入口：挂到村长家卡片后 --- */
    if (UI.sceneRenderers.villagehome) wrap('villagehome', () =>
      this.card('📔 山谷记录', '<div class="card-d">八卦图鉴、无名残页和晟轩寄来的信，都收在这儿。</div>' +
        '<div class="fx-acts">' + this.btn('fx14Records', '📔 打开记录', undefined, undefined, 'gold') + '</div>'));

    /* --- 歌姬事件入口：挂到剧院 --- */
    if (UI.sceneRenderers.theatre) wrap('theatre', () => {
      const divas = (DATA.DIVAS || []).filter(d => FX14.nextDivaEvent(d.id));
      if (!divas.length) return '';
      return this.card('🎤 后台日常', '<div class="card-d">散场后她们还在。点一位，走一段没写进曲目单的相处。</div>' +
        '<div class="fx-divas">' + divas.slice(0, 8).map(d =>
          this.btn('fx14DivaEvent', d.emoji + ' ' + this.esc(d.name), d.id, undefined)).join('') + '</div>');
    });

    /* --- 宠物改名钩子：仓鼠「乐天」 --- */
    Hooks.on('petRenamed', (p) => { try { FX14.onPetRename(p && p.id, p && p.name); } catch(e){} });
    if (typeof Pets !== 'undefined' && Pets.rename && !Pets._fx14Patched){
      const origR = Pets.rename.bind(Pets);
      Pets.rename = function(id, name){ origR(id, name); try { FX14.onPetRename(id, name); } catch(e){} };
      Pets._fx14Patched = true;
    }
    /* 仓鼠照料 → 伊洛好感（只认这只，且必须在她出现之后） */
    if (typeof Pets !== 'undefined' && !Pets._fx14CarePatched){
      ['feed','play','train','collect'].forEach(fn => {
        if (typeof Pets[fn] !== 'function') return;
        const orig = Pets[fn].bind(Pets);
        Pets[fn] = function(id){ const r = orig.apply(Pets, arguments);
          if (id === 'hamster'){ try { FX14.onHamsterCare(fn); } catch(e){} }
          return r; };
      });
      Pets._fx14CarePatched = true;
    }
    /* 钓鱼成功 → 伊洛夸奖（包装 Fishing.strike，能拿到鱼对象） */
    if (typeof Fishing !== 'undefined' && Fishing.strike && !Fishing._fx14Patched){
      const origStrike = Fishing.strike.bind(Fishing);
      Fishing.strike = function(cfg, pos){
        const r = origStrike(cfg, pos);
        if (r && r.ok){
          const fish = cfg && cfg.fish ? cfg.fish : { rarity:1 };
          try { FX14.onFishCaught({
            rarity: fish.rarity || (fish.tier || 1),
            name: fish.name || ''
          }); } catch(e){}
        }
        return r;
      };
      Fishing._fx14Patched = true;
    }
    Hooks.on('fishCaught', (p) => { try { FX14.onFishCaught(p && p.fish); } catch(e){} });
    Hooks.on('fx14Fish', (p) => { try { FX14.onFishCaught(p && p.fish); } catch(e){} });
    /* 林场种树 → 枫树满格检测 */
    if (typeof Forestry !== 'undefined' && Forestry.plant && !Forestry._fx14Patched){
      const origPlant = Forestry.plant.bind(Forestry);
      Forestry.plant = function(i, type){
        const r = origPlant(i, type);
        if (type === 'maple'){ try { FX14.checkMapleFull(); } catch(e){} }
        return r;
      };
      Forestry._fx14Patched = true;
    }
    /* 收获橘子钩子已在 world10 内注册；这里补一个林场收割后的复检 */
    Hooks.on('newDay', () => { try { FX14.checkMapleFull(); } catch(e){} });

    /* --- 已婚状态标记：人际关系面板增强（afterRender 幂等） --- */
    UI.afterRender.push(() => this.markMarried());
  },

  /* 在广场给已婚/不可攻略角色打标记，防止玩家白刷好感 */
  markMarried(){
    const f = FX14.ensure();
    const body = $('sceneBody');
    if (!body || World.w().scene !== 'social') return;
    const w = World.w();
    const ids = [w.partner, w.divaPartner, w.tianyiLocked ? 'tianyi' : null, 'juzi'].filter(Boolean);
    ids.forEach(id => {
      const label = FX14.marriedStatus(id);
      if (!label) return;
      const rows = body.querySelectorAll('[data-act="rDetail"][data-id="' + id + '"]');
      rows.forEach(row => {
        const host = row.closest ? (row.closest('.row') || row.parentElement) : row.parentElement;
        if (!host || host.querySelector('.fx-married-tag')) return;
        const tag = document.createElement('span');
        tag.className = 'fx-married-tag';
        tag.textContent = label;
        host.appendChild(tag);
      });
    });
  }
};

/* 脚本在 ui9.js 之后、fx14.js 之后加载；UI 对象已就绪 */
UI10.init();
