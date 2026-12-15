/* =========================================================
   world96.js —— FX9.6 计数型字段脏档清洗（零经济改动）
   根因：world82 只清了 skills/inv/casino.plays 与部分世界数值，
        但仍有一整类"计数/统计型"字段没被任何清洗层覆盖。
        这些字段普遍以 (x||0)+n 累加、以 x>=limit 判定门槛，
        导入脏档里的字符串会被拼成 "abc1"、数字串 "991" 会越过门槛，
        造成限购失效、等级判定错乱、统计栏拼接。
   证红(_probe_r96 / r96b)：
        casino.boughtToday="abc" -> 连买60枚筹码突破每日40上限
        shop.boughtToday={0:"abc"} -> 每格限购失效
        diner.lv="99" -> 等级被钉在路边摊
        diner.rep/rev/served 脏串 -> "991"/"10010"/"51" 拼接
        casino.won/lost 脏串 -> 统计拼接
   只包装 World.migrateWorld，继承全部 _fx* 标记；合法值(含0)原样保留。
   ========================================================= */
'use strict';

const FX96 = {
  diag: { countersFixed:0, mapFixed:0, lvFixed:0, wraps:0, errors:0 },
  diagnostics(){ return Object.assign({}, this.diag); },
  contract(){
    return { layer:'fx96', versionless:true, wrappers:1, noEconomy:true,
      counters:[
        'casino.boughtToday','casino.won','casino.lost','casino.streak',
        'casino.pityWins','shop.bought','diner.rep','diner.rev','diner.served',
        'daily.exchange'
      ],
      maps:['shop.boughtToday'],
      bounded:['diner.lv']
    };
  },
  W(){ try { return (typeof World !== 'undefined' && World && World.w) ? World.w() : null; } catch(e){ return null; } },
  inherit(dst, src){
    try { Object.keys(src).forEach(k => { if (k.indexOf('_fx') === 0) dst[k] = src[k]; }); } catch(e){}
    return dst;
  },
  install(dst, name, wrapped, marker){
    wrapped[marker] = true;
    wrapped._fx96Prev = dst[name];
    this.inherit(wrapped, dst[name]);
    dst[name] = wrapped;
    this.diag.wraps++;
  },
  /* 非负整数计数：一律归一为 number。
     关键：数字字符串("99")虽能转数值，但 (x||0)+n 仍会字符串拼接 -> "991"，
     所以 typeof !== 'number' 也必须转成真正的 number；转不了/负数/小数 -> def。 */
  num(obj, key, def, tag){
    if (!obj || typeof obj !== 'object') return;
    const raw = obj[key];
    const n = Number(raw);
    const bad = raw === null || raw === '' || raw === undefined ||
                !isFinite(n) || n < 0 || Math.floor(n) !== n;
    if (bad){
      obj[key] = def;
      this.diag.countersFixed++;
    } else if (typeof raw !== 'number'){
      obj[key] = n;  // "99" -> 99，杜绝后续 + 拼接
      this.diag.countersFixed++;
    }
  },
  /* 有界整数：限制在 [min,max]，非 number 一律归位/转换 */
  bounded(obj, key, def, min, max){
    if (!obj || typeof obj !== 'object') return;
    const raw = obj[key];
    const n = Number(raw);
    const bad = raw === null || raw === '' || raw === undefined ||
                !isFinite(n) || Math.floor(n) !== n || n < min || n > max;
    if (bad){
      obj[key] = def;
      this.diag.lvFixed++;
    } else if (typeof raw !== 'number'){
      obj[key] = n;
      this.diag.lvFixed++;
    }
  },
  clean(w){
    try {
      if (!w || typeof w !== 'object') return;
      // 赌场计数
      if (w.casino && typeof w.casino === 'object'){
        this.num(w.casino, 'boughtToday', 0, 'casino.boughtToday');
        this.num(w.casino, 'won', 0, 'casino.won');
        this.num(w.casino, 'lost', 0, 'casino.lost');
        this.num(w.casino, 'streak', 0, 'casino.streak');
        this.num(w.casino, 'pityWins', 0, 'casino.pityWins');
      }
      // 商店买数（累加统计）
      if (w.shop && typeof w.shop === 'object'){
        this.num(w.shop, 'bought', 0, 'shop.bought');
        // 每格当日已购 map：值必须是非负整数，key 保留（格子索引）
        if (w.shop.boughtToday && typeof w.shop.boughtToday === 'object' &&
            !Array.isArray(w.shop.boughtToday)){
          const m = w.shop.boughtToday;
          Object.keys(m).forEach(k => {
            const raw = m[k], n = Number(raw);
            if (raw === null || raw === '' || !isFinite(n) || n < 0 || Math.floor(n) !== n){
              delete m[k];
              this.diag.mapFixed++;
            } else if (typeof raw !== 'number'){
              m[k] = n;  // 数字串归一为 number，避免 used+1 拼接
              this.diag.mapFixed++;
            }
          });
        } else if (w.shop.boughtToday !== undefined){
          w.shop.boughtToday = {};
          this.diag.mapFixed++;
        }
      }
      // 饭店计数 + 等级有界（合法 lv=1..5，取 DATA.DINER_LEVELS 长度）
      if (w.diner && typeof w.diner === 'object'){
        this.num(w.diner, 'rep', 0, 'diner.rep');
        this.num(w.diner, 'rev', 0, 'diner.rev');
        this.num(w.diner, 'served', 0, 'diner.served');
        let maxLv = 5;
        try { if (typeof DATA !== 'undefined' && Array.isArray(DATA.DINER_LEVELS) && DATA.DINER_LEVELS.length) maxLv = DATA.DINER_LEVELS.length; } catch(e){}
        this.bounded(w.diner, 'lv', 1, 1, maxLv);
      }
      // 每日兑换次数：非负整数（world55 的 newDay 负责跨日归零，这里只修脏值）
      if (w.daily && typeof w.daily === 'object'){
        this.num(w.daily, 'exchange', 0, 'daily.exchange');
      }
    } catch(e){ this.diag.errors++; }
  },
  patchMigrate(){
    try {
      if (typeof World === 'undefined' || typeof World.migrateWorld !== 'function' || World.migrateWorld._fx96Wrapped) return;
      const prev = World.migrateWorld;
      const wrapped = function(){
        const out = prev.apply(this, arguments);
        if (out && typeof out === 'object') FX96.clean(out);
        return out;
      };
      this.install(World, 'migrateWorld', wrapped, '_fx96Wrapped');
    } catch(e){ this.diag.errors++; }
  },
  init(){
    if (this._init) return this._init;
    this._init = true;
    this.patchMigrate();
    return this._init;
  }
};

if (typeof globalThis !== 'undefined') globalThis.FX96 = FX96;
try { FX96.init(); } catch(e){}
