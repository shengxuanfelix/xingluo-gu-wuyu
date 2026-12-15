/* =========================================================
   world101.js —— FX10.1 结构型脏档清洗（workshops.queue / barrelSlots / daily.quests）
   老猎体检探针 _probe_hunt1.js / _probe_hunt2.js 证红（走真实 applyImport 路径）：
     H2 queue=[null] -> Workshop.used()/tick() 抛 TypeError，
        ui3.js:216/219/224 渲染加工坊直接崩；合法档对照 used=0。
     H3 barrelSlots=-5 -> cellarHTML() 渲染 0 个酒桶（合法档 2 个），
        酿造入口 barrels.length>=-5 恒真，酒窖功能全废。
     H4 daily.quests=[null] -> Quests.check()/ui2.afterRender 双崩；
        start=-99999 凭空领 500 金币+10 宠物币（合法档 gain=0）；
        coins='9999' 让金币从 650 变 6509999（字符串拼接污染货币）。
   根因：migrateWorld 对这三个字段只做 Array.isArray / typeof check，
        挡类型不挡元素脏值、负数与字符串数值。本层包装 migrateWorld，继承全部 _fx* 标记。
   合法值原样保留；零经济规则改动、不 push 硬断言表、不动玩法逻辑。
   ========================================================= */
'use strict';

const FX101 = {
  diag: { queueFixed:0, slotsFixed:0, questFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx101', versionless:true, wrappers:1, noEconomy:true,
      queueShape:true, slotsBounded:true, questShape:true, migrateSanitize:true };
  },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx101Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* queue 元素必须是结构完整的加工任务：shop/out 字符串 id、min 正数有限、startAt 正数。
     脏元素删除（等同没有该任务）。合法任务（含已完成待收）原样保留。 */
  cleanQueue(w){
    try {
      if (!w.workshops || typeof w.workshops !== 'object') return;
      if (!Array.isArray(w.workshops.queue)){ w.workshops.queue = []; this.diag.queueFixed++; return; }
      const before = w.workshops.queue.length;
      w.workshops.queue = w.workshops.queue.filter(q => {
        if (!q || typeof q !== 'object' || Array.isArray(q)){ this.diag.queueFixed++; return false; }
        if (typeof q.shop !== 'string' || !q.shop ||
            typeof q.out !== 'string' || !q.out){
          this.diag.queueFixed++; return false;
        }
        const min = Number(q.min), at = Number(q.startAt);
        if (!isFinite(min) || min <= 0 || !isFinite(at) || at <= 0){
          this.diag.queueFixed++; return false;
        }
        return true;
      });
      if (w.workshops.queue.length !== before) this.diag.queueFixed += 0; // 计数已在 filter 内逐条累加
    } catch(e){ this.diag.errors++; }
  },
  /* barrelSlots：非负整数，合理上限 12（默认 2，正常扩建远达不到）。
     脏值（负数/NaN/小数/null/超大）归一到默认 2。 */
  cleanSlots(w){
    try {
      const raw = w.barrelSlots;
      const n = Number(raw);
      if (raw === null || raw === '' || raw === undefined || !isFinite(n) ||
          n < 1 || Math.floor(n) !== n || n > 12){
        w.barrelSlots = 2;
        this.diag.slotsFixed++;
      } else if (typeof raw !== 'number'){
        w.barrelSlots = n; // 数字串归一为 number，避免后续比较/循环异常
        this.diag.slotsFixed++;
      }
    } catch(e){ this.diag.errors++; }
  },
  /* daily.quests：元素必须是结构完整的委托任务。
     关键约束：start 非负（它是 refresh() 时 value() 快照，不可能为负；
     负数会让 check() 的 cur=value-start 巨大必触发领奖 -> 白嫖）；
     coins/petCoins 非负整数（字符串会 + 拼接污染货币）；
     target 正整数；id/type 字符串。脏元素删除，合法任务（含已完成）原样保留。 */
  cleanQuests(w){
    try {
      if (!w.daily || typeof w.daily !== 'object') return;
      if (!Array.isArray(w.daily.quests)){ w.daily.quests = []; this.diag.questFixed++; return; }
      w.daily.quests = w.daily.quests.filter(q => {
        if (!q || typeof q !== 'object' || Array.isArray(q)){ this.diag.questFixed++; return false; }
        if (typeof q.id !== 'string' || !q.id ||
            typeof q.type !== 'string' || !q.type){ this.diag.questFixed++; return false; }
        const target = Number(q.target), start = Number(q.start);
        if (!isFinite(target) || target < 1 || Math.floor(target) !== target ||
            !isFinite(start) || start < 0 || Math.floor(start) !== start){
          this.diag.questFixed++; return false;
        }
        // 奖励数值：非法归 0（不删任务，避免玩家日常委托凭空消失）
        ['coins','petCoins'].forEach(k => {
          const raw = q[k], n = Number(raw);
          if (raw === null || raw === '' || !isFinite(n) || n < 0 || Math.floor(n) !== n){
            q[k] = 0; this.diag.questFixed++;
          } else if (typeof raw !== 'number'){
            q[k] = n; this.diag.questFixed++;  // "500" -> 500，杜绝 + 拼接
          }
        });
        if (typeof q.done !== 'boolean'){ q.done = false; this.diag.questFixed++; }
        if (typeof q.text !== 'string'){ q.text = ''; this.diag.questFixed++; }
        return true;
      });
    } catch(e){ this.diag.errors++; }
  },
  clean(w){
    if (!w || typeof w !== 'object') return;
    this.cleanQueue(w);
    this.cleanSlots(w);
    this.cleanQuests(w);
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx101Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX101.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx101Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX101 = FX101;
try { FX101.init(); } catch(e){}
