/**
 * ============================================================================
 * 《星洛谷狂想曲 / Starfall Valley Rhapsody》
 * card_battle_system.js — 纯逻辑卡牌战斗引擎（零渲染、零 KubeJS 专有 API）
 * ============================================================================
 * 运行目标：Minecraft 1.20.1 Forge + KubeJS server_scripts / Node.js / 浏览器 <script>
 * 语法上限：ES2017（不使用可选链 ?.、空值合并 ??、class fields、顶层 await、对象展开）
 * 硬约束：不引用 window / document / Canvas / DOM；不生成原版 Chest GUI、tellraw、ItemStack 展示逻辑。
 *         本文件只负责「状态 + 规则 + 事件」，UI 由外部订阅 dispatchUIEvent 自行渲染。
 *
 * ---------------------------------------------------------------------------
 * 【UI 事件协议】所有事件信封（envelope）结构
 * ---------------------------------------------------------------------------
 *   {
 *     "event":    "CARD_PLAYED",              // 事件类型，见 EVENT_TYPES
 *     "data":     { ... },                    // 具体 payload（下方示例）
 *     "ts":       1710000000000,              // Date.now()，可注入 setClock
 *     "seq":      42,                          // 全局单调递增序号
 *     "battleId": "battle_3_1f"               // 当前战斗 ID；战前事件为 null
 *   }
 *   下方示例只展示 event / data 两个核心字段，其余字段由 dispatchUIEvent 自动补齐。
 *   默认投递：globalThis.__CARD_UI_BUS__ 数组 + CardBattle.onEvent(fn) 注册的回调；
 *   可注入：setTransport(function (envelope, jsonString) { ... }) 用于 KubeJS 侧转发。
 *
 * ---------------------------------------------------------------------------
 * 【Payload JSON 示例（14 个）】
 * ---------------------------------------------------------------------------
 * 1) BATTLE_START
 * { "event": "BATTLE_START", "data": { "battle_id": "battle_1_1", "floor": 1, "turn": 0,
 *   "player": { "uuid": "player", "name": "星洛旅人", "hp": 70, "maxHp": 70, "block": 0 },
 *   "enemies": [ { "uuid": "enemy_slime_1", "name": "史莱姆", "hp": 28, "maxHp": 28 } ],
 *   "deck_size": 11, "hand_size": 0, "hand_limit": 10, "starting_draw": 5, "starting_energy": 3 } }
 *
 * 2) CARD_DRAWN
 * { "event": "CARD_DRAWN", "data": { "card_id": "strike", "name": "打击", "cost": 1,
 *   "uuid": "card_7", "hand_size": 6, "draw_pile": 5, "discard_pile": 0 } }
 *
 * 3) CARD_PLAYED  ★ 指定格式
 * { "event": "CARD_PLAYED", "data": { "card_id": "strike", "source": "player", "target": "enemy", "damage": 6 } }
 *
 * 4) DAMAGE_DEALT
 * { "event": "DAMAGE_DEALT", "data": { "source": "player", "source_uuid": "player",
 *   "target": "史莱姆", "target_uuid": "enemy_slime_1", "amount": 6, "blocked": 0,
 *   "hp_loss": 6, "hp": 22, "block": 0, "tag": "CARD", "card_id": "strike", "lethal": false,
 *   "breakdown": { "base": 6, "strength": 0, "meta_bonus": 0, "after_strength": 6,
 *                  "weak_multiplier": 1, "after_weak": 6, "vulnerable_multiplier": 1,
 *                  "after_vulnerable": 6, "floor": 6 } } }
 *
 * 5) BLOCK_GAINED
 * { "event": "BLOCK_GAINED", "data": { "entity": "星洛旅人", "entity_uuid": "player",
 *   "base": 5, "dexterity": 1, "frail": false, "amount": 6, "block": 6, "card_id": "defend" } }
 *
 * 6) BUFF_APPLIED
 * { "event": "BUFF_APPLIED", "data": { "entity": "史莱姆", "entity_uuid": "enemy_slime_1",
 *   "buff": "VULNERABLE", "label": "易伤", "delta": 2, "before": 0, "stacks": 2,
 *   "decay": "TURN_END", "timing": "DAMAGE_CALC", "action": "GAIN" } }
 *
 * 7) BUFF_REMOVED（Buff 减少 / 层数归零）
 * { "event": "BUFF_REMOVED", "data": { "entity": "史莱姆", "buff": "VULNERABLE",
 *   "delta": -1, "before": 2, "stacks": 1, "fully_removed": false, "action": "REDUCE" } }
 *
 * 8) ENTITY_DIED
 * { "event": "ENTITY_DIED", "data": { "entity_uuid": "enemy_slime_1", "entity": "史莱姆",
 *   "is_player": false, "killer": "player", "hp": 0, "turn": 3 } }
 *
 * 9) TURN_START
 * { "event": "TURN_START", "data": { "side": "player", "turn": 2, "energy": 3,
 *   "max_energy": 3, "block_reset_from": 5, "block": 0, "draw_count": 5,
 *   "buffs": { "settled": [], "decayed": [] } } }
 *
 * 10) TURN_END
 * { "event": "TURN_END", "data": { "side": "player", "turn": 2, "hand_size": 4,
 *   "discarded": [ "defend", "defend", "strike", "quick_draw" ] } }
 *
 * 11) SHUFFLE
 * { "event": "SHUFFLE", "data": { "reason": "RESHUFFLE_DISCARD", "pile_size": 9,
 *   "rng_seed": 20240501, "rng_injected": false } }
 *
 * 12) BATTLE_END
 * { "event": "BATTLE_END", "data": { "battle_id": "battle_1_1", "result": "VICTORY",
 *   "floor": 1, "turn": 3, "player": { "hp": 61, "maxHp": 70 },
 *   "rewards": { "rewardId": "reward_9", "gold": 18, "cardChoices": [ "cleave", "inflame" ] } } }
 *
 * 13) ERROR
 * { "event": "ERROR", "data": { "code": "NOT_ENOUGH_ENERGY", "message": "能量不足",
 *   "card_index": 0, "card_id": "bash", "phase": "PLAYER_TURN", "energy": 1 } }
 *
 * 14) WARNING
 * { "event": "WARNING", "data": { "code": "UNKNOWN_EFFECT_TYPE", "type": "LASER_BEAM",
 *   "card_id": "custom_probe", "effect_index": 0 } }
 *
 * 其它事件：CARD_DISCARDED / CARD_EXHAUSTED / HAND_OVERFLOW / BUFF_TICKED /
 *          ENTITY_HEALED / ENERGY_GAINED / PHASE_CHANGED / INTENT_RESOLVED /
 *          META_APPLIED / FLOOR_RESOLVED / REWARD_GRANTED / BATTLE_RESTORED。
 * ============================================================================
 */

(function () {
  'use strict';

  /* ==========================================================================
   * 0. 全局根对象与常量
   * ========================================================================== */

  // 兼容 globalThis / 浏览器 self / Node global / Rhino-Nashorn 无 globalThis 的情况。
  // 注意：这里只做「全局对象探测」，不读取任何 DOM、document 或渲染 API。
  function detectGlobal() {
    if (typeof globalThis !== 'undefined') { return globalThis; }
    if (typeof self !== 'undefined') { return self; }
    if (typeof global !== 'undefined') { return global; }
    try { return Function('return this')(); } catch (e) { /* 极端沙箱，退回私有对象 */ }
    return {};
  }
  var _global = detectGlobal();

  var VERSION = '1.0.0';
  var SAVE_VERSION = 1;
  var _idCounter = 0;

  // 事件类型总表：任何 dispatchUIEvent 的 event 都应在此登记，未登记会补发 WARNING。
  var EVENT_TYPES = {
    BATTLE_START:     '战斗开始',
    BATTLE_END:       '战斗结束',
    BATTLE_RESTORED:  '存档恢复',
    TURN_START:       '回合开始',
    TURN_END:         '回合结束',
    PHASE_CHANGED:    '阶段切换',
    CARD_DRAWN:       '抽牌',
    CARD_PLAYED:      '打牌',
    CARD_DISCARDED:   '弃牌',
    CARD_EXHAUSTED:   '消耗牌',
    HAND_OVERFLOW:    '手牌溢出',
    DAMAGE_DEALT:     '伤害结算',
    BLOCK_GAINED:     '获得格挡',
    BUFF_APPLIED:     'Buff 增加',
    BUFF_REMOVED:     'Buff 减少',
    BUFF_TICKED:      'Buff 回合结算',
    ENTITY_DIED:      '单位死亡',
    ENTITY_HEALED:    '单位回复',
    ENERGY_GAINED:    '获得能量',
    SHUFFLE:          '洗牌',
    INTENT_RESOLVED:  '敌人意图执行',
    ERROR:            '非法操作 / 内部异常',
    WARNING:          '可恢复告警',
    META_APPLIED:     '局外成长应用',
    FLOOR_RESOLVED:   '楼层生成',
    REWARD_GRANTED:   '奖励发放'
  };

  function makeId(prefix) {
    _idCounter += 1;
    return (prefix || 'id_') + _idCounter.toString(36);
  }

  function deepClone(value) {
    if (value === null || value === undefined || typeof value !== 'object') { return value; }
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return value; }
  }

  /* ==========================================================================
   * 模块四（基础设施）：UI 通信事件总线
   * --------------------------------------------------------------------------
   * dispatchUIEvent(eventType, payloadData) -> { event, data, ts, seq, battleId }
   * 投递顺序：内部日志 -> onEvent 订阅回调 -> transport（自定义）或默认
   *           globalThis.__CARD_UI_BUS__ 数组 + CardBattle.onEventHook 钩子。
   * ========================================================================== */

  var EventBus = (function () {
    var listeners = [];
    var transport = null;
    var seq = 0;
    var log = [];
    var battleId = null;
    var clock = function () { return Date.now(); };
    var maxLog = 4000;
    var maxBus = 4000;

    function ensureBusArray() {
      if (!_global.__CARD_UI_BUS__ || !Array.isArray(_global.__CARD_UI_BUS__)) {
        _global.__CARD_UI_BUS__ = [];
      }
      return _global.__CARD_UI_BUS__;
    }

    function build(type, data) {
      seq += 1;
      return {
        event: String(type),
        data: data || {},
        ts: clock(),
        seq: seq,
        battleId: battleId
      };
    }

    function safeJson(env) {
      try { return JSON.stringify(env); } catch (e) {
        return JSON.stringify({
          event: env.event,
          data: { code: 'UNSERIALIZABLE_PAYLOAD' },
          ts: env.ts, seq: env.seq, battleId: env.battleId
        });
      }
    }

    function deliver(env) {
      log.push(env);
      if (log.length > maxLog) { log.splice(0, log.length - maxLog); }

      var json = safeJson(env);
      var i;
      // 1) 订阅回调（CardBattle.onEvent(fn) 注册）
      for (i = 0; i < listeners.length; i++) {
        try { listeners[i](env, json); } catch (e) { /* 隔离订阅者异常，保证事件流不中断 */ }
      }
      // 2) 可注入 transport；未注入时回落到全局数组 + 可选钩子
      if (typeof transport === 'function') {
        try { transport(env, json); } catch (e) { /* 隔离 transport 异常 */ }
      } else {
        var bus = ensureBusArray();
        bus.push(env);
        if (bus.length > maxBus) { bus.splice(0, bus.length - maxBus); }
        var hook = _global.CardBattle && _global.CardBattle.onEventHook;
        if (typeof hook === 'function') {
          try { hook(env, json); } catch (e) { /* 隔离钩子异常 */ }
        }
      }
      return env;
    }

    return {
      build: build,
      deliver: deliver,
      currentSeq: function () { return seq; },
      getBattleId: function () { return battleId; },
      setBattleId: function (id) { battleId = id || null; },
      getLog: function () { return log; },
      clearLog: function () { log = []; },
      addListener: function (fn) { listeners.push(fn); },
      removeListener: function (fn) {
        var i = listeners.indexOf(fn);
        if (i !== -1) { listeners.splice(i, 1); }
      },
      getListeners: function () { return listeners.slice(); },
      setTransport: function (fn) { transport = typeof fn === 'function' ? fn : null; },
      getTransport: function () { return transport; },
      setClock: function (fn) { if (typeof fn === 'function') { clock = fn; } },
      getClock: function () { return clock; },
      ensureBusArray: ensureBusArray
    };
  })();

  function dispatchUIEvent(eventType, payloadData) {
    var type = String(eventType);
    if (!Object.prototype.hasOwnProperty.call(EVENT_TYPES, type)) {
      // 不静默吞掉未知事件类型，但仍照常投递原事件。
      EventBus.deliver(EventBus.build('WARNING', {
        code: 'UNKNOWN_EVENT_TYPE',
        attempted_type: type,
        note: '事件仍被投递；请改用 CardBattle.EVENT_TYPES 中声明的类型'
      }));
    }
    return EventBus.deliver(EventBus.build(type, payloadData || {}));
  }

  function onEvent(fn) {
    if (typeof fn !== 'function') { return function () {}; }
    EventBus.addListener(fn);
    return function () { offEvent(fn); };
  }
  function offEvent(fn) { EventBus.removeListener(fn); }
  function setTransport(fn) {
    if (fn === null || fn === undefined) { EventBus.setTransport(null); return true; }
    if (typeof fn === 'function') { EventBus.setTransport(fn); return true; }
    dispatchUIEvent('WARNING', { code: 'INVALID_TRANSPORT' });
    return false;
  }
  function getTransport() { return EventBus.getTransport(); }
  function setClock(fn) { EventBus.setClock(fn); }
  function getEventLog() { return EventBus.getLog(); }
  function clearEventLog() { EventBus.clearLog(); }
  function getUIEventBus() { return EventBus.ensureBusArray(); }

  /* --------------------------------------------------------------------------
   * 可注入随机数（种子 RNG）：默认 LCG，setRNG(fn) 可整体替换，便于测试复现。
   * -------------------------------------------------------------------------- */
  var _rngFn = null;
  var _seed = 20240501;
  var _rngState = _seed >>> 0;

  function random() {
    if (typeof _rngFn === 'function') {
      var v = _rngFn();
      if (typeof v !== 'number' || isNaN(v)) { return 0; }
      return v < 0 ? 0 : (v > 1 ? 1 : v);
    }
    _rngState = (_rngState * 1664525 + 1013904223) >>> 0;
    return _rngState / 4294967296;
  }
  function randInt(n) {
    if (!n || n <= 0) { return 0; }
    return Math.min(n - 1, Math.max(0, Math.floor(random() * n)));
  }
  function setRNG(fn) {
    if (fn === null || fn === undefined) { _rngFn = null; return true; }
    if (typeof fn === 'function') { _rngFn = fn; return true; }
    dispatchUIEvent('WARNING', { code: 'INVALID_RNG' });
    return false;
  }
  function getRNG() { return _rngFn; }
  function setSeed(n) {
    _seed = (Number(n) || 0) >>> 0;
    _rngState = _seed;
    return _seed;
  }
  function getSeed() { return _seed; }
  function getRNGState() { return _rngState; }
  function setRNGState(n) { _rngState = (Number(n) || 0) >>> 0; }
  function isRNGInjected() { return typeof _rngFn === 'function'; }

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = randInt(i + 1);
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  /* ==========================================================================
   * 模块一：数据结构与初始化数据
   * ========================================================================== */

  // Buff 定义表：decay = 回合末是否 -1；timing = 生效时机；纯数据，可被 JSON 覆盖。
  var BUFF_DEFS = {
    STRENGTH:   { key: 'STRENGTH',   label: '力量', decay: 'NONE',     timing: 'DAMAGE_CALC', desc: '每次攻击额外 +N 伤害（不衰减）' },
    WEAK:       { key: 'WEAK',       label: '虚弱', decay: 'TURN_END', timing: 'DAMAGE_CALC', desc: '造成的攻击伤害 -25%，回合末 -1' },
    VULNERABLE: { key: 'VULNERABLE', label: '易伤', decay: 'TURN_END', timing: 'DAMAGE_CALC', desc: '受到的攻击伤害 +50%，回合末 -1' },
    POISON:     { key: 'POISON',     label: '中毒', decay: 'TURN_END', timing: 'TURN_START',  desc: '回合开始损失 N 生命（无视格挡），回合末 -1' },
    DEXTERITY:  { key: 'DEXTERITY',  label: '敏捷', decay: 'NONE',     timing: 'BLOCK_GAIN',  desc: '每次获得格挡额外 +N（不衰减）' },
    THORNS:     { key: 'THORNS',     label: '荆棘', decay: 'NONE',     timing: 'ON_ATTACKED', desc: '被攻击时向攻击者反弹 N 伤害（不衰减）' },
    REGEN:      { key: 'REGEN',      label: '再生', decay: 'TURN_END', timing: 'TURN_START',  desc: '回合开始回复 N 生命，回合末 -1' },
    FRAIL:      { key: 'FRAIL',      label: '脆弱', decay: 'TURN_END', timing: 'BLOCK_GAIN',  desc: '获得格挡 -25%，回合末 -1' }
  };

  /** 卡牌：纯数据对象，不含任何逻辑函数；效果由 EffectResolver 的策略表解析。 */
  class Card {
    constructor(def) {
      var d = def || {};
      this.id = d.id || makeId('card_def_');
      this.name = d.name || this.id;
      this.cost = typeof d.cost === 'number' ? d.cost : 0;
      this.type = d.type || 'SKILL';                       // ATTACK / SKILL / POWER
      this.description = d.description || '';
      this.effects = Array.isArray(d.effects) ? deepClone(d.effects) : [];
      this.targetType = d.targetType || (d.type === 'ATTACK' ? 'SINGLE' : 'SELF'); // SINGLE / ALL / SELF
      this.rarity = d.rarity || 'COMMON';
      this.exhaust = !!d.exhaust;
      this.upgraded = !!d.upgraded;
      this.upgradeDef = d.upgradeDef ? deepClone(d.upgradeDef) : null; // 升级增量（纯数据）
      this.tags = Array.isArray(d.tags) ? d.tags.slice() : [];
      this.uuid = d.uuid || makeId('card_');              // 牌堆内实例唯一 ID
    }

    toData() {
      return {
        id: this.id, name: this.name, cost: this.cost, type: this.type,
        description: this.description, effects: deepClone(this.effects),
        targetType: this.targetType, rarity: this.rarity,
        exhaust: this.exhaust, upgraded: this.upgraded,
        upgradeDef: this.upgradeDef ? deepClone(this.upgradeDef) : null,
        tags: this.tags.slice(), uuid: this.uuid
      };
    }

    clone() { return new Card(this.toData()); }

    describe() {
      return '[' + this.name + '] ' + this.cost + '能量 ' + this.type + '/' + this.targetType +
        ' | ' + this.description + ' | ' + this.rarity +
        (this.upgraded ? ' | 已升级' : '') + (this.exhaust ? ' | 消耗' : '');
    }

    upgrade() {
      if (this.upgraded) { return { ok: false, reason: 'ALREADY_UPGRADED' }; }
      var u = this.upgradeDef;
      if (u) {
        if (u.name) { this.name = u.name; }
        if (u.description) { this.description = u.description; }
        if (Array.isArray(u.effects)) { this.effects = deepClone(u.effects); }
        if (typeof u.cost === 'number') { this.cost = u.cost; }
        if (typeof u.exhaust === 'boolean') { this.exhaust = u.exhaust; }
        if (u.targetType) { this.targetType = u.targetType; }
        if (!u.name) { this.name = this.name + '+'; }
      } else {
        // 无增量定义时的通用兜底：把 effects 里的 value 小幅提升并标记 '+'
        for (var i = 0; i < this.effects.length; i++) {
          var e = this.effects[i];
          if (typeof e.value === 'number') {
            e.value += (e.type === 'BLOCK' || e.type === 'HEAL') ? 3 : 2;
          }
        }
        this.name = this.name + '+';
        this.description = this.description + '（已强化）';
      }
      this.upgraded = true;
      return { ok: true, card: this.toData() };
    }
  }

  /** 战斗单位：只做数值变更与事件上报，不持有任何 UI / 渲染状态。 */
  class Entity {
    constructor(def) {
      var d = def || {};
      this.uuid = d.uuid || makeId('ent_');
      this.name = d.name || '未知单位';
      this.maxHp = typeof d.maxHp === 'number' ? d.maxHp : (typeof d.hp === 'number' ? d.hp : 1);
      this.hp = typeof d.hp === 'number' ? d.hp : this.maxHp;
      this.block = typeof d.block === 'number' ? d.block : 0;
      this.buffs = (d.buffs && typeof d.buffs === 'object') ? deepClone(d.buffs) : {};
      this.isPlayer = !!d.isPlayer;
      this.maxEnergy = typeof d.maxEnergy === 'number' ? d.maxEnergy : 3;
      this.energy = typeof d.energy === 'number' ? d.energy : this.maxEnergy;
      this.damageBonus = typeof d.damageBonus === 'number' ? d.damageBonus : 0; // 局外武器成长
      this.enemyId = d.enemyId || null;
      this.intents = Array.isArray(d.intents) ? deepClone(d.intents) : [];
      this.intentIndex = typeof d.intentIndex === 'number' ? d.intentIndex : 0;
    }

    snapshot() {
      return {
        uuid: this.uuid, name: this.name, hp: this.hp, maxHp: this.maxHp, max_hp: this.maxHp,
        block: this.block, buffs: deepClone(this.buffs), isPlayer: this.isPlayer,
        energy: this.energy, maxEnergy: this.maxEnergy, damageBonus: this.damageBonus,
        enemyId: this.enemyId, intents: deepClone(this.intents), intentIndex: this.intentIndex
      };
    }
    toData() { return this.snapshot(); }
    isDead() { return this.hp <= 0; }

    gainBlock(value, meta) {
      var m = meta || {};
      var base = Math.max(0, Math.floor(Number(value) || 0));
      var dex = Number(this.buffs.DEXTERITY) || 0;
      var frail = this.buffs.FRAIL ? 0.75 : 1;
      var gained = Math.max(0, Math.floor((base + dex) * frail));
      this.block += gained;
      dispatchUIEvent('BLOCK_GAINED', {
        entity: this.name, entity_uuid: this.uuid, is_player: this.isPlayer,
        base: base, dexterity: dex, frail: !!this.buffs.FRAIL,
        amount: gained, block: this.block,
        source: m.sourceLabel || null, card_id: m.cardId || null, tag: m.tag || null
      });
      return gained;
    }

    takeDamage(amount, meta) {
      var m = meta || {};
      var raw = Math.max(0, Math.floor(Number(amount) || 0));
      var absorbed = 0;
      var hpLoss = raw;
      if (!m.ignoreBlock) {
        absorbed = Math.min(this.block, raw);
        this.block -= absorbed;
        hpLoss = raw - absorbed;
      }
      this.hp = Math.max(0, this.hp - hpLoss);
      var dead = this.isDead();
      dispatchUIEvent('DAMAGE_DEALT', {
        source: m.sourceLabel || (m.source ? m.source.name : 'unknown'),
        source_uuid: m.source ? m.source.uuid : null,
        target: this.name, target_uuid: this.uuid, target_is_player: this.isPlayer,
        amount: raw, damage: raw, blocked: absorbed, hp_loss: hpLoss,
        hp: this.hp, max_hp: this.maxHp, block: this.block,
        tag: m.tag || 'CARD', card_id: m.cardId || null,
        hit_index: typeof m.hitIndex === 'number' ? m.hitIndex : null,
        breakdown: m.breakdown || null, lethal: dead
      });
      return { amount: raw, blocked: absorbed, hpLoss: hpLoss, hp: this.hp, dead: dead };
    }

    heal(value, meta) {
      var m = meta || {};
      var amt = Math.max(0, Math.floor(Number(value) || 0));
      var before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + amt);
      var healed = this.hp - before;
      dispatchUIEvent('ENTITY_HEALED', {
        entity: this.name, entity_uuid: this.uuid, is_player: this.isPlayer,
        requested: amt, healed: healed, hp: this.hp, max_hp: this.maxHp,
        card_id: m.cardId || null, tag: m.tag || null
      });
      return healed;
    }
  }

  /* --------------------------------------------------------------------------
   * CARD_LIBRARY：17 张纯数据卡牌。新增卡牌 = 往这里加一条 JSON，或调用
   * registerCard({...})；逻辑完全由 EFFECT_HANDLERS 解析，无需改引擎代码。
   * -------------------------------------------------------------------------- */
  var CARD_LIBRARY = {
    strike: {
      id: 'strike', name: '打击', cost: 1, type: 'ATTACK', description: '造成 6 点伤害。',
      effects: [{ type: 'DAMAGE', value: 6 }], targetType: 'SINGLE', rarity: 'COMMON', exhaust: false,
      upgradeDef: { name: '打击+', description: '造成 9 点伤害。', effects: [{ type: 'DAMAGE', value: 9 }] }
    },
    defend: {
      id: 'defend', name: '防御', cost: 1, type: 'SKILL', description: '获得 5 点格挡。',
      effects: [{ type: 'BLOCK', value: 5 }], targetType: 'SELF', rarity: 'COMMON', exhaust: false,
      upgradeDef: { name: '防御+', description: '获得 8 点格挡。', effects: [{ type: 'BLOCK', value: 8 }] }
    },
    bash: {
      id: 'bash', name: '易伤重击', cost: 2, type: 'ATTACK', description: '造成 8 点伤害，施加 2 层易伤。',
      effects: [{ type: 'DAMAGE', value: 8 }, { type: 'BUFF', buff: 'VULNERABLE', stacks: 2, target: 'ENEMY' }],
      targetType: 'SINGLE', rarity: 'COMMON', exhaust: false,
      upgradeDef: {
        name: '易伤重击+', description: '造成 10 点伤害，施加 3 层易伤。',
        effects: [{ type: 'DAMAGE', value: 10 }, { type: 'BUFF', buff: 'VULNERABLE', stacks: 3, target: 'ENEMY' }]
      }
    },
    cleave: {
      id: 'cleave', name: '横扫', cost: 1, type: 'ATTACK', description: '对所有敌人造成 8 点伤害。',
      effects: [{ type: 'DAMAGE_ALL', value: 8 }], targetType: 'ALL', rarity: 'COMMON', exhaust: false,
      upgradeDef: { name: '横扫+', description: '对所有敌人造成 11 点伤害。', effects: [{ type: 'DAMAGE_ALL', value: 11 }] }
    },
    quick_draw: {
      id: 'quick_draw', name: '急抽', cost: 0, type: 'SKILL', description: '抽 2 张牌。',
      effects: [{ type: 'DRAW', value: 2 }], targetType: 'SELF', rarity: 'COMMON', exhaust: false,
      upgradeDef: { name: '急抽+', description: '抽 3 张牌。', effects: [{ type: 'DRAW', value: 3 }] }
    },
    adrenaline: {
      id: 'adrenaline', name: '肾上腺素', cost: 0, type: 'SKILL', description: '获得 2 点能量，抽 1 张牌。消耗。',
      effects: [{ type: 'ENERGY', value: 2 }, { type: 'DRAW', value: 1 }],
      targetType: 'SELF', rarity: 'RARE', exhaust: true
    },
    poison_stab: {
      id: 'poison_stab', name: '毒刃', cost: 1, type: 'ATTACK', description: '造成 4 点伤害，施加 3 层中毒。',
      effects: [{ type: 'DAMAGE', value: 4 }, { type: 'APPLY_POISON', value: 3, target: 'ENEMY' }],
      targetType: 'SINGLE', rarity: 'COMMON', exhaust: false,
      upgradeDef: {
        name: '毒刃+', description: '造成 6 点伤害，施加 5 层中毒。',
        effects: [{ type: 'DAMAGE', value: 6 }, { type: 'APPLY_POISON', value: 5, target: 'ENEMY' }]
      }
    },
    inflame: {
      id: 'inflame', name: '燃血', cost: 1, type: 'POWER', description: '获得 2 层力量。',
      effects: [{ type: 'GAIN_STRENGTH', value: 2 }], targetType: 'SELF', rarity: 'UNCOMMON', exhaust: false,
      upgradeDef: { name: '燃血+', description: '获得 3 层力量。', effects: [{ type: 'GAIN_STRENGTH', value: 3 }] }
    },
    twin_strike: {
      id: 'twin_strike', name: '双重打击', cost: 1, type: 'ATTACK', description: '造成 2 次 5 点伤害。',
      effects: [{ type: 'MULTI_HIT', hits: 2, value: 5 }], targetType: 'SINGLE', rarity: 'COMMON', exhaust: false,
      upgradeDef: { name: '双重打击+', description: '造成 3 次 5 点伤害。', effects: [{ type: 'MULTI_HIT', hits: 3, value: 5 }] }
    },
    bandage: {
      id: 'bandage', name: '星绒绷带', cost: 1, type: 'SKILL', description: '回复 6 点生命，获得 2 点格挡。',
      effects: [{ type: 'HEAL', value: 6 }, { type: 'BLOCK', value: 2 }],
      targetType: 'SELF', rarity: 'COMMON', exhaust: false,
      upgradeDef: {
        name: '星绒绷带+', description: '回复 9 点生命，获得 3 点格挡。',
        effects: [{ type: 'HEAL', value: 9 }, { type: 'BLOCK', value: 3 }]
      }
    },
    iron_wave: {
      id: 'iron_wave', name: '铁流斩', cost: 1, type: 'ATTACK', description: '造成 5 点伤害，获得 5 点格挡和 1 层敏捷。',
      effects: [
        { type: 'DAMAGE', value: 5 }, { type: 'BLOCK', value: 5 },
        { type: 'BUFF', buff: 'DEXTERITY', stacks: 1, target: 'SELF' }
      ], targetType: 'SINGLE', rarity: 'COMMON', exhaust: false
    },
    glass_cannon: {
      id: 'glass_cannon', name: '琉璃大炮', cost: 2, type: 'ATTACK', description: '造成 16 点伤害，自身获得 2 层脆弱。消耗。',
      effects: [{ type: 'DAMAGE', value: 16 }, { type: 'BUFF', buff: 'FRAIL', stacks: 2, target: 'SELF' }],
      targetType: 'SINGLE', rarity: 'RARE', exhaust: true
    },
    toxic_burst: {
      id: 'toxic_burst', name: '孢雾爆发', cost: 1, type: 'SKILL', description: '给所有敌人施加 3 层中毒。',
      effects: [{ type: 'BUFF', buff: 'POISON', stacks: 3, target: 'ALL_ENEMIES' }],
      targetType: 'ALL', rarity: 'UNCOMMON', exhaust: false
    },
    regen: {
      id: 'regen', name: '星露再生', cost: 1, type: 'POWER', description: '获得 4 层再生。',
      effects: [{ type: 'BUFF', buff: 'REGEN', stacks: 4, target: 'SELF' }],
      targetType: 'SELF', rarity: 'UNCOMMON', exhaust: false
    },
    thorn_mail: {
      id: 'thorn_mail', name: '荆棘星甲', cost: 1, type: 'POWER', description: '获得 3 层荆棘。',
      effects: [{ type: 'BUFF', buff: 'THORNS', stacks: 3, target: 'SELF' }],
      targetType: 'SELF', rarity: 'UNCOMMON', exhaust: false
    },
    sacrifice: {
      id: 'sacrifice', name: '燃命一击', cost: 0, type: 'ATTACK', description: '造成 12 点伤害，随后消耗自身。',
      effects: [{ type: 'DAMAGE', value: 12 }, { type: 'EXHAUST_SELF' }],
      targetType: 'SINGLE', rarity: 'UNCOMMON', exhaust: false
    },
    custom_echo: {
      id: 'custom_echo', name: '回声试炼', cost: 1, type: 'SKILL', description: '触发自定义效果 echo_pulse。',
      effects: [{ type: 'CUSTOM', handler: 'echo_pulse', params: { value: 3 } }],
      targetType: 'SELF', rarity: 'SPECIAL', exhaust: false
    }
  };

  /* --------------------------------------------------------------------------
   * ENEMY_LIBRARY：7 个敌人（含基础敌人 slime 与 Boss）。intents 为循环意图序列。
   * -------------------------------------------------------------------------- */
  var ENEMY_LIBRARY = {
    slime: {
      name: '史莱姆', hp: 28, buffs: {}, tags: ['BASIC'],
      intents: [
        { type: 'ATTACK', value: 6 },
        { type: 'DEBUFF', value: 1, buff: 'WEAK' },
        { type: 'ATTACK', value: 8 }
      ]
    },
    cave_bat: {
      name: '洞穴蝙蝠', hp: 18, buffs: {}, tags: ['BASIC', 'SWARM'],
      intents: [
        { type: 'ATTACK', value: 4 },
        { type: 'ATTACK', value: 4 },
        { type: 'BUFF', value: 1, buff: 'STRENGTH' }
      ]
    },
    bandit: {
      name: '星洛盗匪', hp: 34, buffs: {}, tags: ['ELITE'],
      intents: [
        { type: 'ATTACK', value: 7 },
        { type: 'DEFEND', value: 6 },
        { type: 'ATTACK', value: 10 }
      ]
    },
    spore_fungus: {
      name: '孢子菇', hp: 24, buffs: {}, tags: ['POISON'],
      intents: [
        { type: 'DEBUFF', value: 2, buff: 'POISON' },
        { type: 'DEFEND', value: 5 },
        { type: 'ATTACK', value: 7 }
      ]
    },
    stone_golem: {
      name: '石傀儡', hp: 52, buffs: {}, tags: ['ELITE', 'TANK'],
      intents: [
        { type: 'DEFEND', value: 8 },
        { type: 'ATTACK', value: 12 },
        { type: 'BUFF', value: 2, buff: 'STRENGTH' },
        { type: 'ATTACK', value: 14 }
      ]
    },
    shadow_wolf: {
      name: '影狼', hp: 30, buffs: {}, tags: ['SWARM'],
      intents: [
        { type: 'ATTACK', value: 5 },
        { type: 'ATTACK', value: 5 },
        { type: 'DEBUFF', value: 1, buff: 'VULNERABLE' },
        { type: 'ATTACK', value: 9 }
      ]
    },
    boss_void_serpent: {
      name: '虚空星蛇', hp: 90, buffs: {}, tags: ['BOSS'],
      intents: [
        { type: 'ATTACK', value: 10 },
        { type: 'BUFF', value: 2, buff: 'STRENGTH' },
        { type: 'DEBUFF', value: 2, buff: 'FRAIL' },
        { type: 'ATTACK', value: 16 },
        { type: 'DEFEND', value: 10 }
      ]
    }
  };

  // 遗物：局外成长来源，纯数据，可在 JSON 配置里扩展。
  var RELIC_LIBRARY = {
    bronze_scale:    { label: '青铜鳞片', maxHp: 8, energy: 0, strength: 0, draw: 0, damage: 0 },
    energy_core:     { label: '星能核心', maxHp: 0, energy: 1, strength: 0, draw: 0, damage: 0 },
    swift_quill:     { label: '疾风羽笔', maxHp: 0, energy: 0, strength: 0, draw: 1, damage: 0 },
    iron_ring:       { label: '铁誓之环', maxHp: 0, energy: 0, strength: 1, draw: 0, damage: 0 },
    sharpened_edge:  { label: '磨刃石',   maxHp: 0, energy: 0, strength: 0, draw: 0, damage: 1 }
  };

  var STARTER_DECK_IDS = [
    'strike', 'strike', 'strike', 'strike', 'strike',
    'defend', 'defend', 'defend', 'defend',
    'bash', 'quick_draw'
  ];

  function getCard(id) {
    var key = String(id);
    var def = CARD_LIBRARY[key];
    if (!def) {
      dispatchUIEvent('WARNING', { code: 'UNKNOWN_CARD', card_id: key });
      return null;
    }
    return new Card(def);
  }

  function registerCard(def) {
    if (!def || !def.id) {
      dispatchUIEvent('WARNING', { code: 'INVALID_CARD_DEFINITION' });
      return false;
    }
    // deepClone 保证注册进来的只能是纯数据（不允许夹带函数逻辑）。
    CARD_LIBRARY[def.id] = deepClone(def);
    return true;
  }

  function getStarterDeck() {
    var out = [];
    for (var i = 0; i < STARTER_DECK_IDS.length; i++) {
      var c = getCard(STARTER_DECK_IDS[i]);
      if (c) { out.push(c); }
    }
    return out;
  }

  /** 按层数缩放敌人 hp / 意图数值，返回全新 Entity。 */
  function createEnemy(id, floor) {
    var key = String(id || 'slime');
    var def = ENEMY_LIBRARY[key] || ENEMY_LIBRARY.slime;
    var f = Math.max(1, Math.floor(Number(floor) || 1));
    var hpScale = 1 + 0.12 * (f - 1);
    var dmgScale = 1 + 0.08 * (f - 1);
    var debuffScale = 1 + 0.04 * (f - 1);
    var maxHp = Math.max(1, Math.round(def.hp * hpScale));

    var intents = [];
    var src = def.intents || [];
    for (var i = 0; i < src.length; i++) {
      var it = deepClone(src[i]);
      if (typeof it.value === 'number') {
        if (it.type === 'ATTACK' || it.type === 'DEFEND') {
          it.value = Math.max(1, Math.round(it.value * dmgScale));
        } else if (it.type === 'BUFF' || it.type === 'DEBUFF') {
          it.value = Math.max(1, Math.round(it.value * debuffScale));
        }
      }
      intents.push(it);
    }

    return new Entity({
      uuid: makeId('enemy_' + key + '_'),
      name: def.name,
      maxHp: maxHp, hp: maxHp, block: 0,
      buffs: deepClone(def.buffs || {}),
      isPlayer: false, maxEnergy: 0, energy: 0, damageBonus: 0,
      enemyId: key, intents: intents, intentIndex: 0
    });
  }

  /* ==========================================================================
   * 模块三：EffectResolver 与 Buff 系统
   * ========================================================================== */

  function applyBuff(target, buffName, stacks) {
    var key = String(buffName || '').toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(BUFF_DEFS, key)) {
      dispatchUIEvent('WARNING', {
        code: 'UNKNOWN_BUFF', buff: buffName, entity: target ? target.name : null
      });
      return false;
    }
    if (!target || typeof target !== 'object' || !target.buffs) {
      dispatchUIEvent('ERROR', { code: 'INVALID_BUFF_TARGET', buff: key });
      return false;
    }
    var delta = Math.floor(Number(stacks) || 0);
    if (delta === 0) { return true; }
    var before = Number(target.buffs[key]) || 0;
    var after = Math.max(0, before + delta);
    if (after === 0) { delete target.buffs[key]; } else { target.buffs[key] = after; }

    var common = {
      entity: target.name, entity_uuid: target.uuid, is_player: !!target.isPlayer,
      buff: key, label: BUFF_DEFS[key].label,
      delta: delta, before: before, stacks: after,
      decay: BUFF_DEFS[key].decay, timing: BUFF_DEFS[key].timing
    };
    if (delta > 0) {
      dispatchUIEvent('BUFF_APPLIED', Object.assign({}, common, { action: 'GAIN' }));
    } else {
      dispatchUIEvent('BUFF_REMOVED', Object.assign({}, common, {
        action: 'REDUCE', fully_removed: after === 0
      }));
    }
    return true;
  }

  /**
   * tickBuffs(entity, phase)
   *   TURN_START：结算 POISON（无视格挡扣血）/ REGEN（回血）——「回合开始 Buff」。
   *   TURN_END  ：对 decay === 'TURN_END' 的 Buff 统一 -1（含 POISON / REGEN 层数衰减）。
   * 两个阶段的汇总都会发 BUFF_TICKED 事件。
   */
  function tickBuffs(entity, phase) {
    var report = {
      entity: entity.uuid, entity_name: entity.name, phase: phase, settled: [], decayed: []
    };
    if (phase !== 'TURN_START' && phase !== 'TURN_END') {
      dispatchUIEvent('WARNING', { code: 'UNKNOWN_BUFF_PHASE', phase: phase });
      return report;
    }

    // 1) POISON / REGEN 结算：由 BUFF_DEFS[k].timing 决定在哪个 phase 生效。
    //    默认表把两者设为 TURN_START；把某条 timing 改成 TURN_END 即变为回合末结算。
    var keys = Object.keys(entity.buffs);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var def = BUFF_DEFS[k];
      if (!def || def.timing !== phase) { continue; }
      var stacks = Number(entity.buffs[k]) || 0;
      if (stacks <= 0) { continue; }
      if (k === 'POISON') {
        var res = entity.takeDamage(stacks, { tag: 'POISON', sourceLabel: 'buff', ignoreBlock: true });
        report.settled.push({ buff: k, stacks: stacks, kind: 'DAMAGE', value: res.hpLoss, hp: entity.hp });
      } else if (k === 'REGEN') {
        var healed = entity.heal(stacks, { tag: 'REGEN' });
        report.settled.push({ buff: k, stacks: stacks, kind: 'HEAL', value: healed, hp: entity.hp });
      }
    }

    // 2) 回合末衰减：decay === 'TURN_END' 的 Buff 统一 -1（含 POISON / REGEN 层数衰减）。
    if (phase === 'TURN_END') {
      var decayKeys = Object.keys(entity.buffs);
      for (var j = 0; j < decayKeys.length; j++) {
        var dk = decayKeys[j];
        var dDef = BUFF_DEFS[dk];
        if (dDef && dDef.decay === 'TURN_END') {
          applyBuff(entity, dk, -1);
          report.decayed.push({ buff: dk, stacks: Number(entity.buffs[dk]) || 0 });
        }
      }
    }

    dispatchUIEvent('BUFF_TICKED', report);
    return report;
  }

  /**
   * calculateDamage(source, target, baseDamage)
   * 顺序固定：基础 + STRENGTH(+局外 damageBonus) -> WEAK x0.75 -> VULNERABLE x1.5 -> floor -> clamp(>=0)
   * 返回带 breakdown 明细的对象，便于 UI 显示浮动伤害数字与来源。
   */
  function calculateDamage(source, target, baseDamage) {
    var s = source || { buffs: {}, damageBonus: 0 };
    var t = target || { buffs: {} };
    var sb = s.buffs || {};
    var tb = t.buffs || {};
    var base = Math.max(0, Number(baseDamage) || 0);
    var strength = Number(sb.STRENGTH) || 0;
    var metaBonus = Number(s.damageBonus) || 0;
    var weak = Number(sb.WEAK) || 0;
    var vulnerable = Number(tb.VULNERABLE) || 0;

    var afterStrength = base + strength + metaBonus;
    var afterWeak = weak > 0 ? afterStrength * 0.75 : afterStrength;
    var afterVulnerable = vulnerable > 0 ? afterWeak * 1.5 : afterWeak;
    var finalDamage = Math.max(0, Math.floor(afterVulnerable));

    return {
      base: base, strength: strength, metaBonus: metaBonus,
      weak: weak, vulnerable: vulnerable,
      afterStrength: afterStrength, afterWeak: afterWeak, afterVulnerable: afterVulnerable,
      final: finalDamage,
      breakdown: {
        base: base, strength: strength, meta_bonus: metaBonus,
        after_strength: afterStrength,
        weak_multiplier: weak > 0 ? 0.75 : 1, after_weak: afterWeak,
        vulnerable_multiplier: vulnerable > 0 ? 1.5 : 1, after_vulnerable: afterVulnerable,
        floor: finalDamage
      }
    };
  }

  /** 统一伤害入口：先结算目标受伤，再处理 THORNS 反弹（reflected 标记防止无限递归）。 */
  function applyDamage(source, target, amount, meta) {
    var m = meta || {};
    var result = target.takeDamage(amount, m);
    if (!m.reflected && m.enableThorns !== false && source && target && source !== target) {
      var thorns = Number(target.buffs.THORNS) || 0;
      if (thorns > 0 && result.amount > 0) {
        applyDamage(target, source, thorns, {
          source: target,
          sourceLabel: target.isPlayer ? 'player' : 'enemy',
          tag: 'THORNS', reflected: true, enableThorns: false
        });
      }
    }
    return result;
  }

  /* --------------------------------------------------------------------------
   * 效果策略表：每个 type 一个独立纯函数，注册进 EFFECT_HANDLERS。
   * 未知 type 不静默忽略，统一发 WARNING。CUSTOM 走 CUSTOM_HANDLERS 注册表。
   * -------------------------------------------------------------------------- */
  var EFFECT_HANDLERS = {};
  var CUSTOM_HANDLERS = {};

  function registerEffect(type, fn) {
    if (typeof type !== 'string' || !type) { return false; }
    if (typeof fn !== 'function') {
      dispatchUIEvent('WARNING', { code: 'INVALID_EFFECT_HANDLER', type: type });
      return false;
    }
    EFFECT_HANDLERS[type] = fn;
    return true;
  }
  function registerCustomHandler(name, fn) {
    if (typeof name !== 'string' || !name || typeof fn !== 'function') {
      dispatchUIEvent('WARNING', { code: 'INVALID_CUSTOM_HANDLER', handler: name });
      return false;
    }
    CUSTOM_HANDLERS[name] = fn;
    return true;
  }

  function aliveEnemies(ctx) {
    var out = [];
    var list = ctx.enemies || [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!(e && typeof e.isDead === 'function' && e.isDead())) { out.push(e); }
    }
    return out;
  }

  function resolveTargets(spec, target, ctx) {
    var s = String(spec || 'SELF').toUpperCase();
    if (s === 'SELF') { return [ctx.source]; }
    if (s === 'ALL_ENEMIES') { return aliveEnemies(ctx); }
    if (s === 'ALL') { return [ctx.source].concat(aliveEnemies(ctx)); }
    if (s === 'ENEMY') { return [target || (ctx.battle && ctx.battle.enemy)]; }
    return [target || (ctx.battle && ctx.battle.enemy)];
  }

  function effectDamage(eff, target, ctx) {
    var t = target || (ctx.battle && ctx.battle.enemy);
    if (!t || (typeof t.isDead === 'function' && t.isDead())) {
      return { ok: false, type: 'DAMAGE', reason: 'NO_VALID_TARGET' };
    }
    var base = typeof eff.value === 'number' ? eff.value : (typeof eff.damage === 'number' ? eff.damage : 0);
    var calc = calculateDamage(ctx.source, t, base);
    applyDamage(ctx.source, t, calc.final, {
      source: ctx.source, sourceLabel: ctx.source.isPlayer ? 'player' : 'enemy',
      cardId: ctx.card.id, tag: 'CARD', breakdown: calc.breakdown
    });
    return { ok: true, type: 'DAMAGE', damage: calc.final, breakdown: calc.breakdown, target_uuid: t.uuid };
  }

  function effectBlock(eff, target, ctx) {
    var gained = ctx.source.gainBlock(Number(eff.value) || 0, {
      sourceLabel: ctx.source.isPlayer ? 'player' : 'enemy', cardId: ctx.card.id, tag: 'CARD'
    });
    return { ok: true, type: 'BLOCK', block: gained };
  }

  function effectBuff(eff, target, ctx) {
    var spec = eff.target || 'SELF';
    var list = resolveTargets(spec, target, ctx);
    var stacks = Math.floor(Number(typeof eff.stacks === 'number' ? eff.stacks : eff.value) || 0);
    var key = eff.buff || eff.name;
    var applied = [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) { continue; }
      applied.push({ entity_uuid: list[i].uuid, ok: applyBuff(list[i], key, stacks) });
    }
    return { ok: applied.length > 0, type: 'BUFF', buff: String(key).toUpperCase(), stacks: stacks, targets: applied };
  }

  function effectDraw(eff, target, ctx) {
    if (!ctx.battle || typeof ctx.battle.drawCards !== 'function') {
      dispatchUIEvent('WARNING', { code: 'NO_BATTLE_CONTEXT', effect: 'DRAW', card_id: ctx.card.id });
      return { ok: false, type: 'DRAW', reason: 'NO_BATTLE_CONTEXT' };
    }
    var n = Math.max(0, Math.floor(Number(eff.value) || 0));
    var drawn = ctx.battle.drawCards(n);
    return {
      ok: true, type: 'DRAW', count: drawn.length,
      drawn: drawn.map(function (c) { return c.id; })
    };
  }

  function effectEnergy(eff, target, ctx) {
    var v = Math.floor(Number(eff.value) || 0);
    ctx.source.energy += v;
    if (ctx.battle) { ctx.battle.energy = ctx.source.energy; }
    dispatchUIEvent('ENERGY_GAINED', {
      entity: ctx.source.name, entity_uuid: ctx.source.uuid,
      amount: v, energy: ctx.source.energy, max_energy: ctx.source.maxEnergy,
      card_id: ctx.card.id, tag: 'CARD'
    });
    return { ok: true, type: 'ENERGY', amount: v, energy: ctx.source.energy };
  }

  function effectHeal(eff, target, ctx) {
    var t = (eff.target && String(eff.target).toUpperCase() === 'ENEMY')
      ? (target || (ctx.battle && ctx.battle.enemy)) : ctx.source;
    var healed = t.heal(Number(eff.value) || 0, { cardId: ctx.card.id, tag: 'CARD' });
    return { ok: true, type: 'HEAL', healed: healed, target_uuid: t.uuid };
  }

  function effectMultiHit(eff, target, ctx) {
    var hits = Math.max(1, Math.floor(Number(eff.hits) || 1));
    var per = Number(typeof eff.value === 'number' ? eff.value : eff.damage) || 0;
    var t = target || (ctx.battle && ctx.battle.enemy);
    var total = 0;
    var done = 0;
    for (var i = 0; i < hits; i++) {
      if (!t || (typeof t.isDead === 'function' && t.isDead())) { break; }
      var calc = calculateDamage(ctx.source, t, per);
      applyDamage(ctx.source, t, calc.final, {
        source: ctx.source, sourceLabel: ctx.source.isPlayer ? 'player' : 'enemy',
        cardId: ctx.card.id, tag: 'CARD_MULTI_HIT', hitIndex: i + 1, breakdown: calc.breakdown
      });
      total += calc.final;
      done += 1;
    }
    return { ok: true, type: 'MULTI_HIT', hits: done, damage: total };
  }

  function effectApplyPoison(eff, target, ctx) {
    var spec = eff.target || 'ENEMY';
    var list = String(spec).toUpperCase() === 'ALL_ENEMIES'
      ? aliveEnemies(ctx) : resolveTargets(spec, target, ctx);
    var stacks = Math.floor(Number(eff.value) || 0);
    var applied = [];
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) { continue; }
      applied.push({ entity_uuid: list[i].uuid, ok: applyBuff(list[i], 'POISON', stacks) });
    }
    return { ok: true, type: 'APPLY_POISON', stacks: stacks, targets: applied };
  }

  function effectExhaustSelf(eff, target, ctx) {
    return { ok: true, type: 'EXHAUST_SELF', exhaust: true };
  }

  function effectDamageAll(eff, target, ctx) {
    var list = aliveEnemies(ctx);
    var v = Number(eff.value) || 0;
    var total = 0;
    for (var i = 0; i < list.length; i++) {
      var calc = calculateDamage(ctx.source, list[i], v);
      applyDamage(ctx.source, list[i], calc.final, {
        source: ctx.source, sourceLabel: ctx.source.isPlayer ? 'player' : 'enemy',
        cardId: ctx.card.id, tag: 'CARD_AOE', breakdown: calc.breakdown
      });
      total += calc.final;
    }
    return { ok: true, type: 'DAMAGE_ALL', damage: total, targets: list.length };
  }

  function effectGainStrength(eff, target, ctx) {
    var v = Math.floor(Number(eff.value) || 0);
    var ok = applyBuff(ctx.source, 'STRENGTH', v);
    return { ok: ok, type: 'GAIN_STRENGTH', stacks: v };
  }

  function effectCustom(eff, target, ctx) {
    var name = eff.handler || eff.name;
    var fn = CUSTOM_HANDLERS[name];
    if (typeof fn !== 'function') {
      dispatchUIEvent('WARNING', {
        code: 'CUSTOM_HANDLER_NOT_FOUND', handler: name, card_id: ctx.card.id
      });
      return { ok: false, type: 'CUSTOM', reason: 'CUSTOM_HANDLER_NOT_FOUND' };
    }
    var result = fn(eff, target, ctx);
    return { ok: true, type: 'CUSTOM', handler: name, result: result || null };
  }

  registerEffect('DAMAGE', effectDamage);
  registerEffect('BLOCK', effectBlock);
  registerEffect('BUFF', effectBuff);
  registerEffect('DRAW', effectDraw);
  registerEffect('ENERGY', effectEnergy);
  registerEffect('HEAL', effectHeal);
  registerEffect('MULTI_HIT', effectMultiHit);
  registerEffect('APPLY_POISON', effectApplyPoison);
  registerEffect('EXHAUST_SELF', effectExhaustSelf);
  registerEffect('DAMAGE_ALL', effectDamageAll);
  registerEffect('GAIN_STRENGTH', effectGainStrength);
  registerEffect('CUSTOM', effectCustom);

  // 内置 CUSTOM 示例：证明 CUSTOM 不是空话，而是可执行的扩展点。
  registerCustomHandler('echo_pulse', function (eff, target, ctx) {
    var pulse = (eff.params && typeof eff.params.value === 'number') ? eff.params.value : 1;
    ctx.source.energy += 1;
    if (ctx.battle) { ctx.battle.energy = ctx.source.energy; }
    dispatchUIEvent('ENERGY_GAINED', {
      entity: ctx.source.name, entity_uuid: ctx.source.uuid, amount: 1,
      energy: ctx.source.energy, max_energy: ctx.source.maxEnergy,
      card_id: ctx.card.id, tag: 'CUSTOM'
    });
    if (ctx.battle && typeof ctx.battle.drawCards === 'function') { ctx.battle.drawCards(1); }
    return { pulse: pulse, energy: ctx.source.energy };
  });

  /** resolveEffects(card, target, ctx)：逐条查策略表执行；未知 type 发 WARNING。 */
  function resolveEffects(card, target, ctx) {
    var context = ctx || {};
    if (!context.battle) { context.battle = _currentBattle; }
    if (!context.source) { context.source = context.battle ? context.battle.player : null; }
    if (!context.enemies) { context.enemies = context.battle ? context.battle.enemies : []; }
    if (!context.emit) { context.emit = dispatchUIEvent; }
    if (!context.random) { context.random = random; }
    if (!context.results) { context.results = []; }
    if (typeof context.totalDamage !== 'number') { context.totalDamage = 0; }
    context.card = card;

    var effects = (card && card.effects) || [];
    for (var i = 0; i < effects.length; i++) {
      var eff = effects[i] || {};
      var handler = EFFECT_HANDLERS[eff.type];
      var res;
      if (typeof handler !== 'function') {
        context.emit('WARNING', {
          code: 'UNKNOWN_EFFECT_TYPE', type: eff.type,
          card_id: card ? card.id : null, effect_index: i
        });
        res = { ok: false, type: eff.type || null, reason: 'UNKNOWN_EFFECT_TYPE' };
      } else {
        try {
          res = handler(eff, target, context);
        } catch (e) {
          context.emit('ERROR', {
            code: 'EFFECT_EXCEPTION', card_id: card ? card.id : null,
            effect_index: i, type: eff.type, message: String(e)
          });
          res = { ok: false, type: eff.type, reason: 'EFFECT_EXCEPTION' };
        }
      }
      context.results.push(res || { ok: true, type: eff.type });
      if (res && typeof res.damage === 'number') { context.totalDamage += res.damage; }
      if (res && res.exhaust) { context.exhaust = true; }
    }
    return context;
  }

  /* ==========================================================================
   * 模块二：BattleManager 状态机
   * ========================================================================== */

  class BattleManager {
    constructor(opts) {
      var o = opts || {};
      this.battleId = null;
      this.phase = 'IDLE';                 // IDLE / PLAYER_TURN / ENEMY_TURN / BATTLE_END
      this.result = null;                  // VICTORY / DEFEAT
      this.turn = 0;
      this.floor = Math.max(1, Math.floor(Number(o.floor) || 1));
      this.energy = 0;
      this.drawPile = [];
      this.hand = [];
      this.discardPile = [];
      this.exhaustPile = [];
      this.player = null;
      this.enemies = [];
      this.enemy = null;
      this.drawCount = 5;
      this.handLimit = 10;
      this.metaBonuses = {};
      this.metaSnapshot = null;
      this._deadReported = {};
      this._started = false;
      this._startSeq = 0;
    }

    _fail(code, message, cardIndex, card) {
      dispatchUIEvent('ERROR', {
        code: code, message: message || code,
        card_index: typeof cardIndex === 'number' ? cardIndex : null,
        card_id: card ? card.id : null,
        phase: this.phase, energy: this.energy, battle_id: this.battleId
      });
      return { ok: false, reason: code, message: message || code };
    }

    _setPhase(next) {
      if (this.phase === next) { return; }
      var from = this.phase;
      this.phase = next;
      dispatchUIEvent('PHASE_CHANGED', {
        from: from, to: next, battle_id: this.battleId, turn: this.turn
      });
    }

    /** Fisher-Yates，使用可注入 RNG；每次洗牌都发 SHUFFLE 事件。 */
    shuffle(arr, reason) {
      var list = arr || [];
      shuffleArray(list);
      dispatchUIEvent('SHUFFLE', {
        reason: reason || 'UNSPECIFIED', pile_size: list.length,
        rng_seed: getSeed(), rng_injected: isRNGInjected()
      });
      return list;
    }

    /** 抽牌：抽牌堆空自动把弃牌堆洗回；手牌上限 10，溢出进弃牌堆并发事件。 */
    drawCards(count) {
      var n = Math.max(0, Math.floor(Number(count) || 0));
      var drawn = [];
      for (var i = 0; i < n; i++) {
        if (this.drawPile.length === 0) {
          if (this.discardPile.length === 0) {
            dispatchUIEvent('WARNING', {
              code: 'NO_CARDS_TO_DRAW', requested: n, drawn: drawn.length,
              hand_size: this.hand.length
            });
            break;
          }
          this.drawPile = this.shuffle(this.discardPile.slice(), 'RESHUFFLE_DISCARD');
          this.discardPile = [];
        }
        var card = this.drawPile.pop();
        if (!card) { break; }
        if (this.hand.length >= this.handLimit) {
          this.discardPile.push(card);
          dispatchUIEvent('HAND_OVERFLOW', {
            card_id: card.id, uuid: card.uuid, hand_limit: this.handLimit
          });
          dispatchUIEvent('CARD_DISCARDED', {
            card_id: card.id, uuid: card.uuid, reason: 'HAND_OVERFLOW',
            discard_pile: this.discardPile.length
          });
          continue;
        }
        this.hand.push(card);
        dispatchUIEvent('CARD_DRAWN', {
          card_id: card.id, name: card.name, cost: card.cost, uuid: card.uuid,
          hand_size: this.hand.length, draw_pile: this.drawPile.length,
          discard_pile: this.discardPile.length
        });
        drawn.push(card);
      }
      return drawn;
    }

    /** 初始化战斗：应用局外成长、洗牌、发 BATTLE_START，随后进入第一个玩家回合。 */
    startBattle(enemy, opts) {
      var self = this;
      var o = opts || {};
      try {
        this.floor = Math.max(1, Math.floor(Number(o.floor) || Number(_meta.floor) || 1));
        if (typeof o.seed === 'number') { setSeed(o.seed); }

        this.battleId = o.battleId || ('battle_' + this.floor + '_' + makeId('b'));
        EventBus.setBattleId(this.battleId);
        this._startSeq = EventBus.currentSeq() + 1;
        _currentBattle = this;

        this.turn = 0;
        this.result = null;
        this.phase = 'IDLE';
        this.drawPile = []; this.hand = []; this.discardPile = []; this.exhaustPile = [];
        this._deadReported = {};
        this._started = true;
        this.handLimit = typeof o.handLimit === 'number' ? Math.max(1, o.handLimit) : 10;

        // ---- 局外成长（回合外道具 / 武器 / 伴侣）实际写入玩家数值 ----
        var computed = computeMetaBonuses(_meta);
        this.metaSnapshot = deepClone(_meta);
        this.metaBonuses = deepClone(computed.totals);

        var po = o.player || {};
        var baseMaxHp = typeof po.maxHp === 'number' ? po.maxHp : 70;
        var maxHp = baseMaxHp + computed.totals.maxHp;
        var maxEnergy = 3 + computed.totals.energy;
        this.player = new Entity({
          uuid: po.uuid || 'player',
          name: po.name || '星洛旅人',
          maxHp: maxHp,
          hp: typeof po.hp === 'number' ? Math.min(po.hp, maxHp) : maxHp,
          block: 0, buffs: {}, isPlayer: true,
          maxEnergy: maxEnergy, energy: maxEnergy,
          damageBonus: computed.totals.damage
        });
        if (computed.totals.strength > 0) {
          applyBuff(this.player, 'STRENGTH', computed.totals.strength);
        }
        this.energy = this.player.maxEnergy;
        this.drawCount = 5 + computed.totals.draw;

        dispatchUIEvent('META_APPLIED', {
          phase: 'APPLIED', battle_id: this.battleId,
          meta: deepClone(_meta), totals: deepClone(computed.totals),
          sources: deepClone(computed.sources),
          applied: {
            player_max_hp: this.player.maxHp,
            starting_energy: this.player.maxEnergy,
            starting_strength: computed.totals.strength,
            starting_draw: this.drawCount,
            card_damage_bonus: computed.totals.damage
          }
        });

        // ---- 敌人（支持单个 Entity / id 字符串 / 快照对象 / 数组） ----
        var list = Array.isArray(enemy) ? enemy : [enemy];
        this.enemies = [];
        for (var i = 0; i < list.length; i++) {
          var e = list[i];
          if (e instanceof Entity) { this.enemies.push(e); }
          else if (typeof e === 'string') { this.enemies.push(createEnemy(e, this.floor)); }
          else if (e && typeof e === 'object') { this.enemies.push(new Entity(e)); }
        }
        if (this.enemies.length === 0) { this.enemies.push(createEnemy('slime', this.floor)); }
        this.enemy = this.enemies[0];

        // ---- 牌堆 ----
        var deck;
        if (o.deck) {
          deck = o.deck.map(function (c) {
            return (c instanceof Card) ? c.clone() : new Card(c);
          });
        } else {
          deck = getStarterDeck();
        }
        this.drawPile = this.shuffle(deck, 'INITIAL_DECK');

        dispatchUIEvent('BATTLE_START', {
          battle_id: this.battleId, floor: this.floor, turn: 0,
          player: this.player.snapshot(),
          enemies: this.enemies.map(function (x) { return x.snapshot(); }),
          deck_size: this.drawPile.length, hand_size: 0, hand_limit: this.handLimit,
          starting_draw: this.drawCount, starting_energy: this.energy,
          meta: deepClone(_meta), seed: getSeed(), version: VERSION
        });

        this.startPlayerTurn();
        return { ok: true, battleId: this.battleId, state: this.getState() };
      } catch (e) {
        return this._fail('START_BATTLE_EXCEPTION', String(e));
      }
    }

    /** 玩家回合开始：重置能量与格挡 -> 结算回合开始 Buff -> 发 TURN_START -> 抽牌。 */
    startPlayerTurn() {
      if (this.phase === 'BATTLE_END') {
        return this._fail('BATTLE_ENDED', '战斗已结束，无法开始新回合');
      }
      this.turn += 1;
      this._setPhase('PLAYER_TURN');
      var prevBlock = this.player.block;
      this.player.block = 0;
      this.player.energy = this.player.maxEnergy;
      this.energy = this.player.maxEnergy;

      var startBuffs = tickBuffs(this.player, 'TURN_START');
      dispatchUIEvent('TURN_START', {
        side: 'player', turn: this.turn, battle_id: this.battleId,
        energy: this.energy, max_energy: this.player.maxEnergy,
        block_reset_from: prevBlock, block: this.player.block,
        draw_count: this.drawCount, buffs: startBuffs,
        player: this.player.snapshot()
      });
      var drawn = this.drawCards(this.drawCount);
      this._checkDeaths();
      return {
        ok: true, turn: this.turn,
        drawn: drawn.map(function (c) { return c.id; })
      };
    }

    _resolveTarget(card, target) {
      var tt = card.targetType;
      if (tt === 'SELF') { return { ok: true, target: this.player, label: 'player' }; }
      if (tt === 'ALL') {
        if (aliveEnemies({ enemies: this.enemies }).length === 0) {
          return { ok: false, reason: 'NO_ENEMY' };
        }
        return { ok: true, target: this.enemy, label: 'enemy', all: true };
      }
      var t = target;
      if (typeof t === 'string') {
        if (t === 'enemy' || t === 'player') {
          t = (t === 'enemy') ? this.enemy : this.player;
        } else {
          t = null;
          for (var i = 0; i < this.enemies.length; i++) {
            if (this.enemies[i].uuid === target) { t = this.enemies[i]; break; }
          }
        }
      }
      if (!t) { t = this.enemy; }
      if (t.isPlayer) { return { ok: false, reason: 'INVALID_TARGET' }; }
      if (typeof t.isDead === 'function' && t.isDead()) { return { ok: false, reason: 'TARGET_DEAD' }; }
      if (this.enemies.indexOf(t) === -1) { return { ok: false, reason: 'INVALID_TARGET' }; }
      return { ok: true, target: t, label: 'enemy' };
    }

    /** 打牌：校验 -> 扣能量 -> resolveEffects -> 进弃牌/消耗堆 -> 检查死亡 -> 发事件。 */
    playCard(cardIndex, target) {
      try {
        if (this.phase !== 'PLAYER_TURN') {
          return this._fail('INVALID_PHASE', '当前不是玩家回合', cardIndex);
        }
        if (this._started !== true) {
          return this._fail('BATTLE_NOT_STARTED', '战斗尚未开始', cardIndex);
        }
        var idx = Math.floor(Number(cardIndex));
        if (isNaN(idx) || idx < 0 || idx >= this.hand.length) {
          return this._fail('INVALID_CARD_INDEX', '手牌下标越界', cardIndex);
        }
        var card = this.hand[idx];
        if (card.cost > this.energy) {
          return this._fail('NOT_ENOUGH_ENERGY', '能量不足', idx, card);
        }
        var resolved = this._resolveTarget(card, target);
        if (!resolved.ok) {
          return this._fail(resolved.reason, '目标不合法', idx, card);
        }

        this.energy -= card.cost;
        this.player.energy = this.energy;
        this.hand.splice(idx, 1);

        var ctx = {
          battle: this, source: this.player, target: resolved.target,
          enemies: this.enemies, card: card,
          random: random, emit: dispatchUIEvent,
          results: [], totalDamage: 0, exhaust: !!card.exhaust
        };
        resolveEffects(card, resolved.target, ctx);

        var totalDamage = 0;
        for (var r = 0; r < ctx.results.length; r++) {
          if (ctx.results[r] && typeof ctx.results[r].damage === 'number') {
            totalDamage += ctx.results[r].damage;
          }
        }

        dispatchUIEvent('CARD_PLAYED', {
          card_id: card.id, name: card.name, cost: card.cost, type: card.type,
          source: 'player', target: resolved.label,
          target_uuid: resolved.target ? resolved.target.uuid : null,
          damage: totalDamage,
          energy_left: this.energy, hand_size: this.hand.length,
          upgraded: card.upgraded, results: deepClone(ctx.results)
        });

        var exhausted = !!(ctx.exhaust || card.exhaust);
        if (exhausted) {
          this.exhaustPile.push(card);
          dispatchUIEvent('CARD_EXHAUSTED', {
            card_id: card.id, uuid: card.uuid, exhaust_pile: this.exhaustPile.length
          });
        } else {
          this.discardPile.push(card);
          dispatchUIEvent('CARD_DISCARDED', {
            card_id: card.id, uuid: card.uuid, reason: 'PLAYED',
            discard_pile: this.discardPile.length
          });
        }

        var deaths = this._checkDeaths();
        return {
          ok: true, cardId: card.id, damage: totalDamage,
          exhausted: exhausted, battleEnded: deaths.ended, result: deaths.result
        };
      } catch (e) {
        return this._fail('PLAY_CARD_EXCEPTION', String(e), cardIndex);
      }
    }

    /** 敌人按 intents 序列行动。 */
    _resolveEnemyIntent(enemy, intent) {
      var it = intent || { type: 'DEFEND', value: 0 };
      var detail = {
        enemy: enemy.name, enemy_uuid: enemy.uuid,
        intent_type: it.type, value: typeof it.value === 'number' ? it.value : 0,
        buff: it.buff || null, turn: this.turn
      };
      if (it.type === 'ATTACK') {
        var calc = calculateDamage(enemy, this.player, Number(it.value) || 0);
        applyDamage(enemy, this.player, calc.final, {
          source: enemy, sourceLabel: 'enemy', tag: 'ENEMY_INTENT', breakdown: calc.breakdown
        });
        detail.damage = calc.final;
        detail.breakdown = calc.breakdown;
      } else if (it.type === 'DEFEND') {
        detail.block = enemy.gainBlock(Number(it.value) || 0, {
          sourceLabel: 'enemy', tag: 'ENEMY_INTENT'
        });
      } else if (it.type === 'BUFF') {
        detail.applied = applyBuff(enemy, it.buff || 'STRENGTH', Number(it.value) || 1);
      } else if (it.type === 'DEBUFF') {
        detail.applied = applyBuff(this.player, it.buff || 'WEAK', Number(it.value) || 1);
      } else {
        dispatchUIEvent('WARNING', { code: 'UNKNOWN_INTENT', intent: it, enemy: enemy.name });
        detail.unknown = true;
      }
      dispatchUIEvent('INTENT_RESOLVED', detail);
      return detail;
    }

    /** 结束玩家回合：弃手牌 -> 玩家衰减 -> 敌人意图 -> 敌人衰减 -> 判胜负 -> 下一回合。 */
    endPlayerTurn() {
      if (this.phase !== 'PLAYER_TURN') {
        return this._fail('INVALID_PHASE', '当前不是玩家回合');
      }
      var discarded = [];
      while (this.hand.length > 0) {
        var c = this.hand.pop();
        this.discardPile.push(c);
        discarded.push(c.id);
        dispatchUIEvent('CARD_DISCARDED', {
          card_id: c.id, uuid: c.uuid, reason: 'END_TURN',
          discard_pile: this.discardPile.length, discarded: discarded.slice()
        });
      }
      tickBuffs(this.player, 'TURN_END');
      dispatchUIEvent('TURN_END', {
        side: 'player', turn: this.turn, battle_id: this.battleId,
        hand_size: discarded.length, discarded: discarded.slice()
      });
      var afterPlayer = this._checkDeaths();
      if (afterPlayer.ended) { return { ok: true, ended: true, result: afterPlayer.result }; }

      this._setPhase('ENEMY_TURN');
      dispatchUIEvent('TURN_START', {
        side: 'enemy', turn: this.turn, battle_id: this.battleId,
        enemies: this.enemies.map(function (e) { return e.snapshot(); })
      });

      for (var i = 0; i < this.enemies.length; i++) {
        var enemy = this.enemies[i];
        if (enemy.isDead()) { continue; }
        enemy.block = 0;                       // 敌人回合开始清空自身格挡
        tickBuffs(enemy, 'TURN_START');
        var pre = this._checkDeaths();
        if (pre.ended) { return { ok: true, ended: true, result: pre.result }; }
        if (enemy.isDead()) { continue; }

        var len = enemy.intents.length;
        var intent = len ? enemy.intents[enemy.intentIndex % len] : { type: 'DEFEND', value: 0 };
        enemy.intentIndex = (enemy.intentIndex + 1) % (len || 1);
        this._resolveEnemyIntent(enemy, intent);

        var mid = this._checkDeaths();
        if (mid.ended) { return { ok: true, ended: true, result: mid.result }; }
        tickBuffs(enemy, 'TURN_END');
      }

      dispatchUIEvent('TURN_END', {
        side: 'enemy', turn: this.turn, battle_id: this.battleId
      });
      var post = this._checkDeaths();
      if (post.ended) { return { ok: true, ended: true, result: post.result }; }

      return this.startPlayerTurn();
    }

    _buildVictoryReward() {
      var ids = Object.keys(CARD_LIBRARY);
      var choices = [];
      for (var i = 0; i < 3; i++) { choices.push(ids[randInt(ids.length)]); }
      return {
        rewardId: makeId('reward_'), floor: this.floor,
        gold: 12 + this.floor * 6,
        cardChoices: choices,
        relics: this.floor % 5 === 0 ? ['energy_core'] : [],
        source: 'BATTLE_VICTORY'
      };
    }

    _endBattle(result) {
      if (this.phase === 'BATTLE_END') {
        return { ended: true, result: this.result };
      }
      this.result = result;
      this._setPhase('BATTLE_END');
      var rewards = result === 'VICTORY' ? this._buildVictoryReward() : null;
      dispatchUIEvent('BATTLE_END', {
        battle_id: this.battleId, result: result, floor: this.floor, turn: this.turn,
        player: this.player.snapshot(),
        enemies: this.enemies.map(function (e) { return e.snapshot(); }),
        rewards: rewards,
        piles: {
          draw: this.drawPile.length, hand: this.hand.length,
          discard: this.discardPile.length, exhaust: this.exhaustPile.length
        }
      });
      _currentBattle = this;
      return { ended: true, result: result };
    }

    _checkDeaths() {
      var playerDead = this.player.isDead();
      if (playerDead && !this._deadReported[this.player.uuid]) {
        this._deadReported[this.player.uuid] = true;
        dispatchUIEvent('ENTITY_DIED', {
          entity_uuid: this.player.uuid, entity: this.player.name,
          is_player: true, killer: 'enemy', hp: 0, turn: this.turn
        });
      }
      var alive = 0;
      for (var i = 0; i < this.enemies.length; i++) {
        var e = this.enemies[i];
        if (e.isDead()) {
          if (!this._deadReported[e.uuid]) {
            this._deadReported[e.uuid] = true;
            dispatchUIEvent('ENTITY_DIED', {
              entity_uuid: e.uuid, entity: e.name,
              is_player: false, killer: 'player', hp: 0, turn: this.turn
            });
          }
        } else {
          alive += 1;
        }
      }
      if (this.phase !== 'BATTLE_END' && (playerDead || alive === 0)) {
        this._endBattle(playerDead ? 'DEFEAT' : 'VICTORY');
        return { ended: true, result: this.result, playerDead: playerDead, enemiesDead: alive === 0 };
      }
      return {
        ended: this.phase === 'BATTLE_END', result: this.result,
        playerDead: playerDead, enemiesDead: alive === 0
      };
    }

    /** 完整、可 JSON 序列化的状态快照。 */
    getState() {
      return {
        version: SAVE_VERSION,
        battleId: this.battleId, phase: this.phase, result: this.result,
        turn: this.turn, floor: this.floor, energy: this.energy,
        player: this.player ? this.player.snapshot() : null,
        enemies: this.enemies.map(function (e) { return e.snapshot(); }),
        drawPile: this.drawPile.map(function (c) { return c.toData(); }),
        hand: this.hand.map(function (c) { return c.toData(); }),
        discardPile: this.discardPile.map(function (c) { return c.toData(); }),
        exhaustPile: this.exhaustPile.map(function (c) { return c.toData(); }),
        drawCount: this.drawCount, handLimit: this.handLimit,
        started: this._started, deadReported: deepClone(this._deadReported),
        meta: deepClone(_meta), metaSnapshot: deepClone(this.metaSnapshot),
        metaBonuses: deepClone(this.metaBonuses),
        rng: { seed: getSeed(), state: getRNGState(), injected: isRNGInjected() },
        startSeq: this._startSeq
      };
    }

    /** 本场战斗的事件流（从 startBattle 起，按 seq 过滤）。 */
    getLog() {
      var start = this._startSeq || 0;
      var all = EventBus.getLog();
      var out = [];
      for (var i = 0; i < all.length; i++) {
        if (all[i].seq >= start) { out.push(deepClone(all[i])); }
      }
      return out;
    }

    /** 存档：JSON 字符串，含状态 + 最近 200 条事件。 */
    serialize() {
      return JSON.stringify({
        type: 'CARD_BATTLE_SAVE', version: SAVE_VERSION, saved_at: Date.now(),
        state: this.getState(), log: this.getLog().slice(-200)
      });
    }

    /** 读档：接受 JSON 字符串或已解析对象；非法输入返回 {ok:false,reason}，不抛异常。 */
    restore(json) {
      try {
        var obj = typeof json === 'string' ? JSON.parse(json) : json;
        if (!obj || obj.type !== 'CARD_BATTLE_SAVE' || !obj.state || !obj.state.player) {
          return this._fail('INVALID_SAVE', '存档格式不合法');
        }
        var s = obj.state;
        this.battleId = s.battleId;
        EventBus.setBattleId(this.battleId);
        this._startSeq = typeof s.startSeq === 'number' ? s.startSeq : EventBus.currentSeq() + 1;
        this.phase = s.phase || 'IDLE';
        this.result = s.result || null;
        this.turn = s.turn || 0;
        this.floor = s.floor || 1;
        this.energy = s.energy || 0;
        this.player = new Entity(s.player);
        var self = this;
        this.enemies = (s.enemies || []).map(function (e) { return new Entity(e); });
        this.enemy = this.enemies[0] || null;
        this.drawPile = (s.drawPile || []).map(function (c) { return new Card(c); });
        this.hand = (s.hand || []).map(function (c) { return new Card(c); });
        this.discardPile = (s.discardPile || []).map(function (c) { return new Card(c); });
        this.exhaustPile = (s.exhaustPile || []).map(function (c) { return new Card(c); });
        this.drawCount = s.drawCount || 5;
        this.handLimit = s.handLimit || 10;
        this._deadReported = s.deadReported || {};
        this._started = !!s.started;
        this.metaSnapshot = s.metaSnapshot ? deepClone(s.metaSnapshot) : null;
        this.metaBonuses = s.metaBonuses ? deepClone(s.metaBonuses) : {};
        if (s.meta) { _meta = deepClone(s.meta); }
        if (s.rng && !isRNGInjected()) {
          setSeed(s.rng.seed);
          setRNGState(s.rng.state);
        }
        _currentBattle = this;
        dispatchUIEvent('BATTLE_RESTORED', {
          battle_id: this.battleId, phase: this.phase, turn: this.turn,
          state_bytes: JSON.stringify(this.getState()).length,
          events_in_save: obj.log ? obj.log.length : 0
        });
        return { ok: true, state: this.getState() };
      } catch (e) {
        return this._fail('RESTORE_EXCEPTION', String(e));
      }
    }
  }

  /* ==========================================================================
   * 局外成长 / 楼层 / 奖励 / 全局战斗实例与存档 API
   * ========================================================================== */

  var _meta = {
    weaponLevel: 0,
    relics: [],
    companionBonus: { maxHp: 0, energy: 0, strength: 0, draw: 0, damage: 0 },
    floor: 1
  };

  var _profile = { gold: 0, cards: [], relics: [], floorsCleared: 0, lastRewardId: null };
  var _currentBattle = null;

  function snapshotProfile() { return deepClone(_profile); }
  function getMeta() { return deepClone(_meta); }
  function getProfile() { return snapshotProfile(); }
  function setProfile(p) {
    if (!p || typeof p !== 'object') { return false; }
    _profile = {
      gold: Math.max(0, Math.floor(Number(p.gold) || 0)),
      cards: Array.isArray(p.cards) ? p.cards.slice() : [],
      relics: Array.isArray(p.relics) ? p.relics.slice() : [],
      floorsCleared: Math.max(0, Math.floor(Number(p.floorsCleared) || 0)),
      lastRewardId: p.lastRewardId || null
    };
    return true;
  }

  /** 把局外配置折算成 5 项实际战斗加成，并保留逐项来源用于 META_APPLIED 事件。 */
  function computeMetaBonuses(meta) {
    var m = meta || _meta;
    var totals = { maxHp: 0, energy: 0, strength: 0, draw: 0, damage: 0 };
    var sources = [];

    var w = Math.max(0, Math.floor(Number(m.weaponLevel) || 0));
    var wHp = w * 2;
    var wDmg = Math.floor(w / 2);
    totals.maxHp += wHp; totals.damage += wDmg;
    sources.push({
      key: 'weaponLevel', label: '武器等级 Lv.' + w,
      effects: { maxHp: wHp, damage: wDmg }
    });

    var relics = Array.isArray(m.relics) ? m.relics : [];
    for (var i = 0; i < relics.length; i++) {
      var rid = relics[i];
      var def = RELIC_LIBRARY[rid];
      if (!def) {
        dispatchUIEvent('WARNING', { code: 'UNKNOWN_RELIC', relic: rid });
        sources.push({ key: 'relic:' + rid, label: '未知遗物 ' + rid, effects: {}, ignored: true });
        continue;
      }
      var eff = {
        maxHp: def.maxHp || 0, energy: def.energy || 0,
        strength: def.strength || 0, draw: def.draw || 0, damage: def.damage || 0
      };
      totals.maxHp += eff.maxHp; totals.energy += eff.energy;
      totals.strength += eff.strength; totals.draw += eff.draw; totals.damage += eff.damage;
      sources.push({ key: 'relic:' + rid, label: def.label, effects: eff });
    }

    var cb = m.companionBonus;
    if (typeof cb === 'number') {
      var flat = Math.floor(cb);
      totals.maxHp += flat;
      sources.push({ key: 'companionBonus', label: '伴侣加成（数值）', effects: { maxHp: flat } });
    } else if (cb && typeof cb === 'object') {
      var cEff = {
        maxHp: Math.floor(Number(cb.maxHp) || 0),
        energy: Math.floor(Number(cb.energy) || 0),
        strength: Math.floor(Number(cb.strength) || 0),
        draw: Math.floor(Number(cb.draw) || 0),
        damage: Math.floor(Number(cb.damage) || 0)
      };
      totals.maxHp += cEff.maxHp; totals.energy += cEff.energy;
      totals.strength += cEff.strength; totals.draw += cEff.draw; totals.damage += cEff.damage;
      sources.push({ key: 'companionBonus', label: '伴侣加成', effects: cEff });
    }

    var f = Math.max(1, Math.floor(Number(m.floor) || 1));
    sources.push({
      key: 'floor', label: '第 ' + f + ' 层',
      effects: {
        enemy_hp_scale: Number((1 + 0.12 * (f - 1)).toFixed(3)),
        enemy_damage_scale: Number((1 + 0.08 * (f - 1)).toFixed(3))
      },
      note: '影响 createEnemy 的敌人强度，不直接加成玩家'
    });

    return { totals: totals, sources: sources, floor: f };
  }

  /**
   * setMetaGrowth({weaponLevel, relics[], companionBonus, floor})
   * 影响 startBattle 时：玩家 maxHp / 起始能量 / 起始力量 / 起始抽牌数 / 卡牌伤害加成。
   * 立即发 META_APPLIED{phase:'CONFIGURED'}；startBattle 内再发 {phase:'APPLIED'} 含每项来源。
   */
  function setMetaGrowth(cfg) {
    var c = cfg || {};
    var cb = c.companionBonus;
    var next = {
      weaponLevel: Math.max(0, Math.floor(Number(c.weaponLevel) || 0)),
      relics: Array.isArray(c.relics) ? c.relics.slice() : [],
      companionBonus: (cb === undefined)
        ? { maxHp: 0, energy: 0, strength: 0, draw: 0, damage: 0 }
        : (typeof cb === 'number' ? Math.floor(cb) : Object.assign({}, cb)),
      floor: Math.max(1, Math.floor(Number(c.floor) || 1))
    };
    _meta = next;
    var computed = computeMetaBonuses(_meta);
    dispatchUIEvent('META_APPLIED', {
      phase: 'CONFIGURED', meta: deepClone(_meta),
      totals: deepClone(computed.totals), sources: deepClone(computed.sources)
    });
    return {
      ok: true, meta: deepClone(_meta),
      totals: deepClone(computed.totals), sources: deepClone(computed.sources)
    };
  }

  /** 根据层数生成敌人与奖励（纯数据，可直接交给 UI 或 startBattle）。 */
  function resolveFloor(floor) {
    var f = Math.max(1, Math.floor(Number(floor) || 1));
    var boss = f % 5 === 0;
    var pool = boss
      ? ['boss_void_serpent']
      : (f <= 2 ? ['slime', 'cave_bat', 'spore_fungus'] : ['bandit', 'shadow_wolf', 'stone_golem', 'spore_fungus']);
    var count = boss ? 1 : (f >= 4 && random() > 0.55 ? 2 : 1);
    var enemies = [];
    for (var i = 0; i < count; i++) {
      var id = pool[randInt(pool.length)];
      var e = createEnemy(id, f);
      enemies.push({
        id: id, uuid: e.uuid, name: e.name, hp: e.maxHp, maxHp: e.maxHp,
        intents: deepClone(e.intents), snapshot: e.snapshot()
      });
    }
    var ids = Object.keys(CARD_LIBRARY);
    var choices = [];
    for (var j = 0; j < 3; j++) { choices.push(ids[randInt(ids.length)]); }
    var reward = {
      rewardId: makeId('reward_'), floor: f,
      gold: 10 + f * 5 + randInt(8),
      cardChoices: choices,
      relics: boss ? ['energy_core'] : [],
      potion: boss ? 'star_elixir' : null
    };
    var payload = {
      floor: f, isBoss: boss, enemyCount: count,
      enemies: enemies, rewards: reward, rng_seed: getSeed()
    };
    dispatchUIEvent('FLOOR_RESOLVED', payload);
    return payload;
  }

  /** 发放战利品并产出 JSON 快照（会写入全局 profile）。 */
  function grantReward(reward) {
    if (!reward || typeof reward !== 'object') {
      dispatchUIEvent('ERROR', { code: 'INVALID_REWARD' });
      return { ok: false, reason: 'INVALID_REWARD' };
    }
    var before = snapshotProfile();
    var gold = Math.max(0, Math.floor(Number(reward.gold) || 0));
    _profile.gold += gold;
    var cards = reward.cards || reward.cardChoices || [];
    for (var i = 0; i < cards.length; i++) {
      if (_profile.cards.indexOf(cards[i]) === -1) { _profile.cards.push(cards[i]); }
    }
    var relics = reward.relics || [];
    for (var j = 0; j < relics.length; j++) {
      if (_profile.relics.indexOf(relics[j]) === -1) { _profile.relics.push(relics[j]); }
    }
    var rf = Math.max(0, Math.floor(Number(reward.floor) || 0));
    if (rf > _profile.floorsCleared) { _profile.floorsCleared = rf; }
    _profile.lastRewardId = reward.rewardId || null;

    var after = snapshotProfile();
    var snapJson = JSON.stringify({
      type: 'CARD_BATTLE_PROFILE_SNAPSHOT',
      saved_at: Date.now(), reward: reward, profile: after
    });
    dispatchUIEvent('REWARD_GRANTED', {
      reward: deepClone(reward), before: before, profile: after,
      gold_gained: gold, snapshot_json: snapJson
    });
    return { ok: true, profile: after, snapshot: snapJson, reward: deepClone(reward) };
  }

  function createBattle(opts) {
    var b = new BattleManager(opts || {});
    _currentBattle = b;
    return b;
  }
  function getBattle() { return _currentBattle; }

  /** 顶层便捷存档：作用于当前战斗实例。 */
  function serialize() {
    if (!_currentBattle) {
      dispatchUIEvent('ERROR', { code: 'NO_ACTIVE_BATTLE' });
      return null;
    }
    return _currentBattle.serialize();
  }
  function restore(json) {
    var target = _currentBattle || createBattle({});
    return target.restore(json);
  }

  /* ==========================================================================
   * runSelfTest：完整战斗回归自测（不会自动执行，需显式调用）
   * Node：node -e "const CB=require('./card_battle_system.js'); console.log(CB.runSelfTest())"
   * ========================================================================== */

  function runSelfTest(options) {
    var o = options || {};
    var checks = [];
    var failures = 0;
    function check(name, cond, detail) {
      var pass = !!cond;
      checks.push({ name: name, pass: pass, detail: detail === undefined ? null : detail });
      if (!pass) { failures += 1; }
    }

    // 保存并隔离环境，测完恢复，避免污染调用方。
    var prevTransport = getTransport();
    var prevRng = getRNG();
    var prevSeed = getSeed();
    var prevState = getRNGState();
    var prevBattleId = EventBus.getBattleId();
    var prevMeta = deepClone(_meta);
    var prevProfile = snapshotProfile();
    var prevBattle = _currentBattle;
    var bus = [];

    setRNG(null);
    setSeed(20240501);
    setTransport(function (env, json) { bus.push(env); });

    try {
      // --- 静态数据完整性 ---
      check('CARD_LIBRARY >= 14 张', Object.keys(CARD_LIBRARY).length >= 14, Object.keys(CARD_LIBRARY).length);
      check('ENEMY_LIBRARY >= 6 个', Object.keys(ENEMY_LIBRARY).length >= 6, Object.keys(ENEMY_LIBRARY).length);
      check('EVENT_TYPES >= 8 类', Object.keys(EVENT_TYPES).length >= 8, Object.keys(EVENT_TYPES).length);
      check('EFFECT_HANDLERS 覆盖 12 种 type', Object.keys(EFFECT_HANDLERS).length >= 12, Object.keys(EFFECT_HANDLERS));
      check('必含 打击 / 防御 / 易伤重击',
        !!(CARD_LIBRARY.strike && CARD_LIBRARY.defend && CARD_LIBRARY.bash));

      // --- 伤害公式：6 + STRENGTH2 = 8 -> WEAK x0.75 = 6 -> VULNERABLE x1.5 = 9 ---
      var src = new Entity({ name: '公式测试者', maxHp: 50, hp: 50, isPlayer: true,
        buffs: { STRENGTH: 2, WEAK: 1 } });
      var dst = new Entity({ name: '公式木桩', maxHp: 50, hp: 50,
        buffs: { VULNERABLE: 1 } });
      var calc = calculateDamage(src, dst, 6);
      check('伤害公式 STRENGTH/WEAK/VULNERABLE => 9', calc.final === 9, calc.breakdown);
      check('伤害结果向下取整且不小于 0',
        calculateDamage(new Entity({ name: 'A', maxHp: 10, hp: 10 }),
                        new Entity({ name: 'B', maxHp: 10, hp: 10 }), -100).final === 0 &&
        calculateDamage(new Entity({ name: 'A', maxHp: 10, hp: 10 }),
                        new Entity({ name: 'B', maxHp: 10, hp: 10, buffs: { VULNERABLE: 1 } }), 5).final === 7);

      // --- Buff 结算 / 衰减 / 荆棘反弹 ---
      var buffEntity = new Entity({
        name: 'Buff 测试桩', maxHp: 20, hp: 20,
        buffs: { POISON: 3, REGEN: 2, WEAK: 2 }
      });
      tickBuffs(buffEntity, 'TURN_START');   // 中毒 -3、再生 +2 => hp 19
      tickBuffs(buffEntity, 'TURN_END');     // POISON 2 / REGEN 1 / WEAK 1
      check('tickBuffs：POISON/REGEN 结算 + 回合末衰减',
        buffEntity.hp === 19 && buffEntity.buffs.POISON === 2 &&
        buffEntity.buffs.REGEN === 1 && buffEntity.buffs.WEAK === 1,
        buffEntity.snapshot());
      var thornA = new Entity({ name: '攻击者', maxHp: 30, hp: 30, isPlayer: true });
      var thornB = new Entity({ name: '荆棘体', maxHp: 30, hp: 30, buffs: { THORNS: 2 } });
      applyDamage(thornA, thornB, 5, { source: thornA, sourceLabel: 'player', tag: 'TEST' });
      check('THORNS 被攻击时反弹且不递归', thornA.hp === 28 && thornB.hp === 25,
        { attacker: thornA.hp, defender: thornB.hp });

      // --- 卡牌数据 API ---
      var strike = getCard('strike');
      var copy = strike.clone();
      check('Card.clone 为独立实例', copy !== strike && copy.id === strike.id && copy.effects !== strike.effects);
      var up = copy.upgrade();
      check('Card.upgrade 生效', up.ok && copy.upgraded && copy.effects[0].value === 9, copy.describe());
      check('Card.upgrade 幂等', copy.upgrade().ok === false);
      check('registerCard 可纯数据加卡',
        registerCard({ id: 'probe_card', name: '探针', cost: 0, type: 'SKILL',
          description: '测试', effects: [{ type: 'ENERGY', value: 1 }], targetType: 'SELF' }));
      delete CARD_LIBRARY.probe_card; // 还原，保持卡牌库计数干净

      // --- 局外成长 ---
      setMetaGrowth({
        weaponLevel: 4,
        relics: ['bronze_scale', 'energy_core', 'swift_quill', 'iron_ring'],
        companionBonus: { maxHp: 5, damage: 1 },
        floor: 3
      });
      var mb = computeMetaBonuses(getMeta());
      check('setMetaGrowth 产出 5 项加成',
        mb.totals.maxHp > 0 && mb.totals.energy > 0 && mb.totals.strength > 0 &&
        mb.totals.draw > 0 && mb.totals.damage > 0, mb.totals);
      check('META_APPLIED 含逐项来源', bus.some(function (ev) {
        return ev.event === 'META_APPLIED' && ev.data.sources && ev.data.sources.length >= 4;
      }));

      // --- 楼层与奖励 ---
      var fl = resolveFloor(3);
      check('resolveFloor 生成敌人与奖励',
        fl.enemies.length >= 1 && fl.rewards.gold > 0 && fl.rewards.cardChoices.length === 3);
      var rw = grantReward(fl.rewards);
      check('grantReward 产出 JSON 快照',
        rw.ok && typeof rw.snapshot === 'string' && getProfile().gold >= fl.rewards.gold);

      // --- 一场完整战斗 ---
      var battle = createBattle({ floor: 3 });
      // 用高血量 Boss 拉长战斗，确保 endPlayerTurn / 敌人意图 / 回合衰减 / 洗回都被跑到。
      var enemy = createEnemy('boss_void_serpent', 1);
      var started = battle.startBattle(enemy, { floor: 3, seed: 20240501 });
      check('startBattle 成功', started.ok === true, started.battleId);

      var guard = 0;
      while (battle.phase === 'PLAYER_TURN' && guard < 120) {
        guard += 1;
        var acted = true;
        var inner = 0;
        while (acted && battle.phase === 'PLAYER_TURN' && inner < 40) {
          inner += 1;
          acted = false;
          for (var i = battle.hand.length - 1; i >= 0; i--) {
            var c = battle.hand[i];
            if (c.cost <= battle.energy) {
              var pr = battle.playCard(i, battle.enemy);
              if (pr.ok) { acted = true; }
            }
          }
        }
        if (battle.phase === 'PLAYER_TURN') { battle.endPlayerTurn(); }
      }

      var names = bus.map(function (ev) { return ev.event; });
      check('战斗在守卫次数内结束', battle.phase === 'BATTLE_END',
        { guard: guard, phase: battle.phase, result: battle.result, turns: battle.turn });
      check('事件流含 BATTLE_START', names.indexOf('BATTLE_START') !== -1);
      check('事件流含 CARD_PLAYED', names.indexOf('CARD_PLAYED') !== -1);
      check('事件流含 BATTLE_END', names.indexOf('BATTLE_END') !== -1);
      check('战斗结果有效', battle.result === 'VICTORY' || battle.result === 'DEFEAT', battle.result);
      check('抽/打/伤/挡/Buff/死亡/回合/洗牌事件齐备',
        ['CARD_DRAWN', 'CARD_PLAYED', 'DAMAGE_DEALT', 'BLOCK_GAINED', 'BUFF_APPLIED',
         'ENTITY_DIED', 'TURN_START', 'TURN_END', 'SHUFFLE', 'BATTLE_START', 'BATTLE_END']
          .every(function (n) { return names.indexOf(n) !== -1; }),
        names.filter(function (n, idx, arr) { return arr.indexOf(n) === idx; }));
      check('所有事件带 event/data/ts/seq/battleId', bus.every(function (ev) {
        return typeof ev.event === 'string' && ev.data && typeof ev.data === 'object' &&
          typeof ev.ts === 'number' && typeof ev.seq === 'number' &&
          Object.prototype.hasOwnProperty.call(ev, 'battleId');
      }));
      check('CARD_PLAYED 结构含 card_id/source/target/damage', bus.some(function (ev) {
        return ev.event === 'CARD_PLAYED' && ev.data.card_id && ev.data.source &&
          ev.data.target && typeof ev.data.damage === 'number';
      }));
      check('getState / getLog 可 JSON 序列化', (function () {
        try { JSON.stringify(battle.getState()); JSON.stringify(battle.getLog()); return true; }
        catch (e) { return false; }
      })());
      check('getLog 含本场事件', battle.getLog().length > 0, battle.getLog().length);

      // --- 存档往返 ---
      var saved = battle.serialize();
      var restored = createBattle({ floor: 3 });
      var rr = restored.restore(saved);
      check('serialize / restore 往返一致',
        rr.ok && restored.phase === battle.phase && restored.turn === battle.turn &&
        restored.player.hp === battle.player.hp && restored.battleId === battle.battleId,
        { before: battle.phase, after: restored.phase, bytes: saved.length });

      // --- 扩展点与错误路径 ---
      registerCustomHandler('self_test_pulse', function (eff, target, ctx) {
        return { ok: true, value: eff.value };
      });
      var customCard = new Card({
        id: 'custom_probe', name: '探针', cost: 0, type: 'SKILL',
        effects: [{ type: 'CUSTOM', handler: 'self_test_pulse', value: 7 }], targetType: 'SELF'
      });
      var ctxProbe = {
        battle: battle, source: battle.player, enemies: battle.enemies,
        results: [], emit: dispatchUIEvent, random: random
      };
      resolveEffects(customCard, battle.enemy, ctxProbe);
      check('CUSTOM handler 被执行',
        ctxProbe.results.length === 1 && ctxProbe.results[0].ok === true &&
        ctxProbe.results[0].result.value === 7);

      var warnBefore = bus.filter(function (ev) { return ev.event === 'WARNING'; }).length;
      var unknownCard = new Card({
        id: 'unknown_probe', name: '未知', cost: 0, type: 'SKILL',
        effects: [{ type: 'NOT_A_REAL_EFFECT', value: 1 }], targetType: 'SELF'
      });
      resolveEffects(unknownCard, battle.enemy, {
        battle: battle, source: battle.player, enemies: battle.enemies,
        results: [], emit: dispatchUIEvent, random: random
      });
      check('未知 effect 发 WARNING（不静默忽略）',
        bus.filter(function (ev) { return ev.event === 'WARNING'; }).length > warnBefore);

      var illegal = battle.playCard(999, battle.enemy);
      check('非法打牌返回 {ok:false,reason}，不抛异常',
        illegal && illegal.ok === false && typeof illegal.reason === 'string', illegal);

      // --- UMD / 全局注入点 ---
      check('UMD: CardBattle 挂到全局根对象', _global.CardBattle !== undefined);
      check('dispatchUIEvent 为全局方法', _global.dispatchUIEvent === dispatchUIEvent);
      check('UMD: module.exports 兼容', typeof module === 'undefined' || module.exports !== undefined);
      check('注入点齐全',
        typeof onEvent === 'function' && typeof offEvent === 'function' &&
        typeof setTransport === 'function' && typeof setRNG === 'function' &&
        typeof setClock === 'function');

      var distinct = [];
      for (var k = 0; k < names.length; k++) {
        if (distinct.indexOf(names[k]) === -1) { distinct.push(names[k]); }
      }
      return {
        ok: failures === 0,
        engine: 'CardBattle ' + VERSION,
        passed: checks.length - failures,
        failed: failures,
        checks: checks,
        cards: Object.keys(CARD_LIBRARY).length,
        enemies: Object.keys(ENEMY_LIBRARY).length,
        eventTypes: Object.keys(EVENT_TYPES).length,
        effectHandlers: Object.keys(EFFECT_HANDLERS).length,
        buffs: Object.keys(BUFF_DEFS).length,
        distinctEventsEmitted: distinct.length,
        totalEvents: bus.length,
        battleResult: battle.result,
        turns: battle.turn,
        playerHp: battle.player.hp,
        enemyHp: battle.enemy.hp
      };
    } catch (e) {
      checks.push({
        name: '未捕获异常', pass: false,
        detail: String(e && e.stack ? e.stack : e)
      });
      failures += 1;
      return {
        ok: false, engine: 'CardBattle ' + VERSION,
        passed: checks.length - failures, failed: failures, checks: checks
      };
    } finally {
      setTransport(prevTransport);
      setRNG(prevRng);
      setSeed(prevSeed);
      setRNGState(prevState);
      EventBus.setBattleId(prevBattleId);
      _meta = prevMeta;
      _profile = prevProfile;
      _currentBattle = prevBattle;
    }
  }

  /* ==========================================================================
   * UMD 风格导出：globalThis.CardBattle + module.exports（Node 回归测试用）
   * ========================================================================== */

  var CardBattle = {
    VERSION: VERSION,
    SAVE_VERSION: SAVE_VERSION,

    // 事件协议
    EVENT_TYPES: EVENT_TYPES,
    dispatchUIEvent: dispatchUIEvent,
    onEvent: onEvent,
    offEvent: offEvent,
    setTransport: setTransport,
    getTransport: getTransport,
    setClock: setClock,
    getEventLog: getEventLog,
    clearEventLog: clearEventLog,
    getUIEventBus: getUIEventBus,

    // RNG 注入
    setRNG: setRNG,
    getRNG: getRNG,
    setSeed: setSeed,
    getSeed: getSeed,
    setRNGState: setRNGState,
    getRNGState: getRNGState,

    // 模块一
    Card: Card,
    Entity: Entity,
    CARD_LIBRARY: CARD_LIBRARY,
    ENEMY_LIBRARY: ENEMY_LIBRARY,
    RELIC_LIBRARY: RELIC_LIBRARY,
    BUFF_DEFS: BUFF_DEFS,
    STARTER_DECK_IDS: STARTER_DECK_IDS,
    getCard: getCard,
    registerCard: registerCard,
    getStarterDeck: getStarterDeck,
    createEnemy: createEnemy,

    // 模块二
    BattleManager: BattleManager,
    createBattle: createBattle,
    getBattle: getBattle,

    // 模块三
    EFFECT_HANDLERS: EFFECT_HANDLERS,
    CUSTOM_HANDLERS: CUSTOM_HANDLERS,
    registerEffect: registerEffect,
    registerCustomHandler: registerCustomHandler,
    resolveEffects: resolveEffects,
    calculateDamage: calculateDamage,
    applyDamage: applyDamage,
    applyBuff: applyBuff,
    tickBuffs: tickBuffs,
    shuffleArray: shuffleArray,

    // 游戏融合 / 存档
    setMetaGrowth: setMetaGrowth,
    computeMetaBonuses: computeMetaBonuses,
    getMeta: getMeta,
    resolveFloor: resolveFloor,
    grantReward: grantReward,
    getProfile: getProfile,
    setProfile: setProfile,
    serialize: serialize,
    restore: restore,

    // 回归自测（不自动执行）
    runSelfTest: runSelfTest
  };

  _global.CardBattle = CardBattle;
  if (typeof globalThis !== 'undefined') { globalThis.CardBattle = CardBattle; }
  _global.dispatchUIEvent = dispatchUIEvent;
  if (!Array.isArray(_global.__CARD_UI_BUS__)) { _global.__CARD_UI_BUS__ = []; }

  if (typeof module !== 'undefined' && module.exports) {
    // ----------------------------------------------------------------------
    // Node 自测示例（不会自动执行，需显式调用 runSelfTest）：
    //   const CardBattle = require('./card_battle_system.js');
    //   const result = CardBattle.runSelfTest();
    //   console.log(result.ok, result.passed + '/' + (result.passed + result.failed));
    //   if (!result.ok) process.exitCode = 1;
    // 命令行：node --check card_battle_system.js
    //        node -e "const CB=require('./card_battle_system.js');const r=CB.runSelfTest();console.log(JSON.stringify(r,null,2));process.exitCode=r.ok?0:1"
    // ----------------------------------------------------------------------
    module.exports = CardBattle;
    module.exports.runSelfTest = runSelfTest;
  }
})();
