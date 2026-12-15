
/* =========================================================
   星洛谷狂想曲 · 桌宠版
   ========================================================= */
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);

/* ---------- 常量 ---------- */
const SAVE_KEY = 'petfarm_save_v5';   // 保持不变，旧存档不丢失
const DAY_MS = 240000;              // 游戏内一天 = 4 分钟真实时间（原 2 分钟，稍许放慢节奏）
const COLS = 5, PLOT_N = 20;        // 初始地块；实际数量以 state.plots.length 为准
function plotCount(){ return state ? state.plots.length : PLOT_N; }

/* 轻量写入：值没变就不碰 DOM，避免无谓的重排 / 重绘 */
function setText(el, v){
  if (!el) return;
  v = String(v);
  if (el._lastText !== v){ el._lastText = v; el.textContent = v; }
}
function setHTML(el, v){
  if (!el) return;
  if (el._lastHTML !== v){ el._lastHTML = v; el.innerHTML = v; }
}
function setStyle(el, prop, v){
  if (!el) return;
  const k = '_s_' + prop;
  if (el[k] !== v){ el[k] = v; el.style[prop] = v; }
}
/* 当前可见页，供模块判断是否需要重绘 */
function activeTab(){
  const t = document.querySelector('.tab.active');
  return t ? t.dataset.tab : 'farm';
}

const CROPS = [
  { key:'parsnip', name:'萝卜',   emoji:'🥕', seed:20,  days:2, sell:44,   exp:8,   lv:1  },
  { key:'potato',  name:'土豆',   emoji:'🥔', seed:50,  days:3, sell:108,  exp:14,  lv:1  },
  { key:'tomato',  name:'番茄',   emoji:'🍅', seed:95,  days:4, sell:210,  exp:22,  lv:3  },
  { key:'corn',    name:'玉米',   emoji:'🌽', seed:170, days:5, sell:390,  exp:34,  lv:5  },
  { key:'pumpkin', name:'南瓜',   emoji:'🎃', seed:340, days:7, sell:800,  exp:58,  lv:7  },
  { key:'star',    name:'星之果', emoji:'⭐', seed:820, days:9, sell:2200, exp:120, lv:10 },
];
/* data3.js 在 core.js 之前加载，把新增作物挂到 DATA.NEW_CROPS 上 */
if (typeof DATA !== 'undefined' && DATA.NEW_CROPS) Array.prototype.push.apply(CROPS, DATA.NEW_CROPS);
const CROP_MAP = {};
CROPS.forEach(c => CROP_MAP[c.key] = c);
const LV_EXP = [0, 30, 80, 160, 280, 440, 650, 920, 1260, 1700,
                2200, 2800, 3500, 4300, 5200, 6200, 7300, 8500]; // 各等级起点
const MAX_LV = LV_EXP.length;

/* ---------- 状态 ---------- */
let state = null;

function defaultState(){
  const plots = [];
  for (let i = 0; i < PLOT_N; i++) plots.push({ crop:null, growth:0, watered:false });
  return {
    v: 6,
    coins: 150,
    day: 1,
    dayStart: Date.now(),
    clockMin: 360,
    stamina: 100,
    maxStamina: 100,
    exp: 0,
    level: 1,
    weather: 'sun',
    plots: plots,
    seeds: (function(){ const s = {}; CROPS.forEach(c => s[c.key] = (c.key === 'parsnip' ? 5 : 0)); return s; })(),
    selected: 'parsnip',
    harvestTotal: 0,
    harvestBy: {},
    order: null,
    soundOn: true,
    lastTick: Date.now(),
    // 专注统计
    pomoToday: 0, focusMinToday: 0, pomoTotal: 0, focusMinTotal: 0, statDate: todayStr(),
    pomoCycles: 0,
    chickens: [
      { x: 18, y: 60, cd: 0 }, { x: 62, y: 30, cd: 0 }, { x: 78, y: 72, cd: 0 }
    ],
    // 便签 / 待办
    notes: [],
    todos: [],
    doneLog: [],
    // 窗口设置
    settings: { onTop: true, autoLaunch: false },
    // 世界系统：场景 / 背包 / 收藏 / 剧情 / 成长（见 js/world.js）
    world: (typeof World !== 'undefined' ? World.defaultWorld() : null)
  };
}

function todayStr(){
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate();
}

/* ---------- 存档 ---------- */
let _lastSaved = null;
/* FX1.2：擦除存档期间禁止任何自动保存把旧状态写回（含 beforeunload 与 8 秒轮询） */
let wiping = false;
function save(){
  if (!state || wiping) return;
  try{
    state.lastTick = Date.now();
    const s = JSON.stringify(state);
    if (s !== _lastSaved){          // 内容没变就不写盘，省掉每 5 秒一次的大对象序列化 + 同步 IO
      localStorage.setItem(SAVE_KEY, s);
      _lastSaved = s;
    }
  }catch(e){ /* 忽略配额错误 */ }
}
let saveTimer = null;
function saveSoon(){
  if (wiping || saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; save(); }, 600);
}

/* 读档失败或结构认不出时，先把原始串另存一份再开新档。
   不存的话，下一次 save() 会把坏档覆盖成空档，玩家进度就彻底没了。 */
function stashBrokenSave(raw){
  if (!raw) return;
  try { localStorage.setItem(SAVE_KEY + '.broken', raw); } catch(e){}
}

/* =========================================================
   读档与导入共用的一套清洗。
   两条通道各写一份清洗，就会出现「load 能修的档，导入却失败」这种不一致，
   所以只留这一个入口。所有字段进来先归一成「不会让下游抛错」的形状。
   ========================================================= */
function sanitizeLoadedState(s){
  const src = (s && typeof s === 'object' && !Array.isArray(s)) ? s : {};
  state = Object.assign(defaultState(), src);

  /* 天数：非有限值 / 负数 / 小数一律归一。
     state.day 会被几十处直接拼进 HTML，脏值不只是显示「第 -3 天」，
     导入的存档还能借这个位置塞标签。归一化在这一处就治住全部输出点。 */
  const dayN = Math.floor(Number(state.day));
  state.day = (isFinite(dayN) && dayN >= 1) ? dayN : 1;

  /* 金币：先抹平原始值，避免「内存修好了、磁盘还写着 "abc"」的分裂。
     FX4.0 的钱包访问器只收有限数，但它拦不住磁盘上的旧值。 */
  const coinN = Math.round(Number(state.coins));
  state.coins = (isFinite(coinN) && coinN >= 0) ? coinN : 150;

  /* 体力 / 等级 / 经验同上。默认值只取一次，defaultState() 不该被反复调用。 */
  const def = defaultState();
  ['stamina','maxStamina','level','exp'].forEach(k => {
    const n = Number(state[k]);
    if (!isFinite(n) || n < 0) state[k] = (typeof def[k] === 'number') ? def[k] : 0;
  });

  // 老档平滑升级到 v6：补齐全部新系统字段，保留原有进度
  state.world = World.migrateWorld(src.world, src);
  state.v = 6;

  // 新增作物的种子格补齐（老档的 seeds 会覆盖默认值）
  state.seeds = Object.assign({}, src.seeds || {});
  CROPS.forEach(c => { if (typeof state.seeds[c.key] !== 'number') state.seeds[c.key] = 0; });

  /* 田地：只增不砍，但有上限。
     原来直接 plots.length = DATA.plotsFor(farmLevel||0)，一旦 farmLevel 丢失
     就按 0 级算成 20 块，把玩家已经种下的 30 块连作物一起砍掉（不写备份）。
     现在取「当前等级应有」与「实际已有」的较大者，再夹到全解锁上限。 */
  if (!Array.isArray(state.plots)) state.plots = [];
  const wantLv = DATA.plotsFor(state.world.farmLevel || 0);
  const capAll = Math.max(DATA.plotsFor(0), DATA.plotsFor(((DATA.EXPANSIONS || []).length)));
  const want = Math.min(capAll, Math.max(wantLv, state.plots.length));
  while (state.plots.length < want) state.plots.push({ crop:null, growth:0, watered:false });
  state.plots.length = want;
  /* 认不出的作物 id（旧档 / 降级档 / 手改档）会让 CROP_MAP[p.crop] 变成 undefined，
     之后 renderFarm、advanceDay、onPlotClick 一律抛错，睡觉都不推进天数。
     一个入口治住全部 11 处 CROP_MAP[p.crop]；空对象与数组也一并补成合法格子。 */
  state.plots = state.plots.map(p => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { crop:null, growth:0, watered:false };
    if (p.crop !== null && p.crop !== undefined && (typeof p.crop !== 'string' || !CROP_MAP[p.crop]))
      return { crop:null, growth:0, watered:false };
    if (!p.crop) p.crop = null;
    const g = Number(p.growth);
    p.growth = (isFinite(g) && g >= 0) ? g : 0;
    p.watered = !!p.watered;
    return p;
  });

  /* 便签 / 待办：元素必须是对象。
     renderNotes 里 a.pinned 会让 null 项抛错，一抛 boot() 就断在中间，
     标签页、设置、自动保存全部失效 —— 一条脏数据换整个界面不响应。 */
  const keepObjs = arr => Array.isArray(arr)
    ? arr.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : [];
  state.notes = keepObjs(state.notes);
  state.todos = keepObjs(state.todos);
  if (!Array.isArray(state.doneLog)) state.doneLog = [];
  state.doneLog = state.doneLog.filter(x => x !== undefined && x !== null);

  // 设置字段兼容
  state.settings = Object.assign({ onTop:true, autoLaunch:false },
    (state.settings && typeof state.settings === 'object' && !Array.isArray(state.settings)) ? state.settings : {});
  if (!state.order) makeOrder();
  return state;
}

function load(){
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch(e){}
  if (!raw){ state = defaultState(); makeOrder(); Hooks.fire('loaded', {fresh:true}); return; }
  try{
    const s = JSON.parse(raw);
    /* 只把「什么都没有」的档当成空档开新局；缺字段的档走清洗，尽量保住进度 */
    const emptyish = !s || typeof s !== 'object' || Array.isArray(s) ||
      (s.day === undefined && s.plots === undefined && s.world === undefined);
    if (emptyish){
      stashBrokenSave(raw);
      state = defaultState(); makeOrder(); Hooks.fire('loaded', {fresh:true}); return;
    }
    sanitizeLoadedState(s);
    if (state.statDate !== todayStr()){
      state.statDate = todayStr();
      state.pomoToday = 0;
      state.focusMinToday = 0;
    }
    // 离线补算（最多 5 天）
    const elapsed = Date.now() - (s.lastTick || Date.now());
    const days = Math.min(5, Math.floor(elapsed / DAY_MS));
    for (let i = 0; i < days; i++) advanceDay(true);
    state.dayStart = Date.now();
    state.stamina = state.maxStamina;
    Hooks.fire('loaded', {fresh:false});
  }catch(e){
    console.error('[load]', e);
    stashBrokenSave(raw);
    state = defaultState();
    makeOrder();
    Hooks.fire('loaded', {fresh:true});
  }
}

/* ---------- 音效 ---------- */
const Sound = {
  on: true, ctx: null,
  init(){
    if (!this.ctx){
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, vol, when){
    if (!this.on || !this.ctx) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol || 0.06, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.06);
  },
  play(name){
    if (!this.on) return;
    this.init();
    switch(name){
      case 'plant':   this.tone(392,0.09,'square',0.05); this.tone(587,0.09,'square',0.04,0.07); break;
      case 'water':   this.tone(880,0.10,'sine',0.05); this.tone(660,0.13,'sine',0.035,0.05); break;
      case 'harvest':[523,659,784].forEach((f,i)=>this.tone(f,0.11,'triangle',0.055,i*0.06)); break;
      case 'coin':    this.tone(1046,0.06,'square',0.045); this.tone(1318,0.09,'square',0.035,0.055); break;
      case 'level':  [523,659,784,1046,1318].forEach((f,i)=>this.tone(f,0.17,'square',0.05,i*0.085)); break;
      case 'alarm':  [0,0.3,0.6,0.9].forEach(t=>{ this.tone(1046,0.18,'sine',0.09,t); this.tone(1568,0.18,'sine',0.05,t+0.02); }); break;
      case 'click':   this.tone(330,0.045,'square',0.03); break;
      case 'error':   this.tone(170,0.16,'sawtooth',0.045); break;
      case 'egg':     this.tone(700,0.07,'square',0.04); this.tone(1000,0.1,'square',0.035,0.06); break;
      case 'sleep':  [784,659,523,392].forEach((f,i)=>this.tone(f,0.22,'sine',0.05,i*0.11)); break;
      case 'mine':   this.tone(180,0.09,'sawtooth',0.05); this.tone(90,0.14,'square',0.035,0.06); break;
      case 'brew':   [392,523,659].forEach((f,i)=>this.tone(f,0.13,'sine',0.05,i*0.09)); break;
      case 'forge':  this.tone(140,0.08,'square',0.06); this.tone(880,0.12,'triangle',0.04,0.05); break;
      case 'rare':   [784,988,1318,1568].forEach((f,i)=>this.tone(f,0.15,'triangle',0.05,i*0.07)); break;
      case 'story':  [523,659].forEach((f,i)=>this.tone(f,0.1,'sine',0.045,i*0.1)); break;
      case 'sell':   [659,880].forEach((f,i)=>this.tone(f,0.08,'square',0.04,i*0.07)); break;
    }
  }
};

/* ---------- 工具 ---------- */
function toast(msg){
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2000);
}

function popAt(clientX, clientY, text, color){
  const r = app.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'pop-text';
  el.textContent = text;
  el.style.left = (clientX - r.left) + 'px';
  el.style.top = (clientY - r.top) + 'px';
  el.style.color = color || '#fff6d0';
  app.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function seasonIdx(){ return Math.floor((state.day - 1) / 10) % 4; }
function seasonName(){ return ['春','夏','秋','冬'][seasonIdx()]; }

function expNeed(lv){
  if (lv >= MAX_LV) return Infinity;
  return LV_EXP[lv] - LV_EXP[lv-1];
}
function expHave(lv){
  if (lv >= MAX_LV) return 1;
  return state.exp - LV_EXP[lv-1];
}

function addExp(n){
  state.exp += n;
  while (state.level < MAX_LV && state.exp >= LV_EXP[state.level]){
    state.level++;
    Sound.play('level');
    toast('🎉 升级！Lv.' + state.level + ' 解锁了新作物');
    // 升级奖励种子
    const unlocked = CROPS.filter(c => c.lv === state.level);
    if (unlocked.length) state.seeds[unlocked[0].key] = (state.seeds[unlocked[0].key] || 0) + 2;
    burstConfetti();
  }
  Hooks.fire('exp', { n:n });
  saveSoon();
}

function burstConfetti(){
  for (let i = 0; i < 10; i++){
    const s = document.createElement('div');
    s.className = 'pop-text';
    s.textContent = ['✨','🌾','🌟','🍃'][i % 4];
    s.style.left = (30 + Math.random() * 340) + 'px';
    s.style.top = (120 + Math.random() * 160) + 'px';
    s.style.fontSize = '14px';
    app.appendChild(s);
    setTimeout(() => s.remove(), 1100);
  }
}

/* ---------- 订单 ---------- */
function makeOrder(){
  // 订单只挑农场能种的作物，避免出现「地图限定作物」的订单
  const avail = CROPS.filter(c => c.lv <= state.level && !c.map);
  const c = avail[Math.floor(Math.random() * avail.length)];
  const need = 3 + Math.floor(Math.random() * 4);
  const reward = Math.round(c.sell * need * 0.55 + 60);
  state.order = { crop: c.key, need: need, have: 0, reward: reward };
}

/* ---------- 天气（真实季节 + 节气由 Season 引擎接管，保留旧值兼容） ---------- */
function pickWeather(){
  if (typeof Season !== 'undefined' && Season.pickWeather) return Season.pickWeather();
  const r = Math.random();
  if (r < 0.26) return 'rain';
  if (r < 0.36) return 'cloud';
  return 'sun';
}
const WEATHER_ICON = {
  sun:'🌞', cloud:'☁️', overcast:'☁️', rain:'🌧️', storm:'⛈️',
  snow:'❄️', fog:'🌫️', wind:'🌬️', frost:'🧊', hail:'🌨️', rainbow:'🌈'
};
function isWetWeather(w){
  if (typeof Season !== 'undefined' && Season.isWet) return Season.isWet(w);
  return w === 'rain';
}

/* ---------- 种地 ---------- */
function onPlotClick(i, ev){
  const p = state.plots[i];
  const cx = ev ? ev.clientX : 0, cy = ev ? ev.clientY : 0;

  // 成熟 → 收获
  if (p.crop && p.growth >= CROP_MAP[p.crop].days){
    harvest(i, cx, cy);
    return;
  }
  // 生长中未浇水 → 浇水
  if (p.crop){
    if (!p.watered){
      if (state.stamina < 1){ toast('😵 体力不够了，去睡一觉'); Sound.play('error'); return; }
      p.watered = true;
      state.stamina -= 1;
      Sound.play('water');
      popAt(cx, cy, '💧', '#a8e6ff');
      renderAll(); saveSoon();
    } else {
      const c = CROP_MAP[p.crop];
      const left = c.days - p.growth;
      toast('🌱 ' + c.name + ' 还需 ' + left + ' 天（夜里会长）');
    }
    return;
  }
  // 空地 → 播种
  const key = state.selected;
  const c = CROP_MAP[key];
  if (!c) return;
  if (c.map){
    const m = DATA.mapById ? DATA.mapById(c.map) : null;
    toast('🌍 ' + c.name + ' 是' + (m ? m.name : '远方') + '的作物，只能在当地田里种');
    Sound.play('error'); return;
  }
  if (state.level < c.lv){ toast('🔒 Lv.' + c.lv + ' 才能种' + c.name); Sound.play('error'); return; }
  if ((state.seeds[key] || 0) <= 0){ toast('🌰 ' + c.name + '种子用完了，去种子店买'); Sound.play('error'); return; }
  const stMul = (typeof Season !== 'undefined') ? Season.staminaMul() : 1;
  const plantCost = Math.max(1, Math.ceil((2 - World.bonus('staminaOff')) * stMul));
  if (state.stamina < plantCost){ toast('😵 体力不够了，去睡一觉'); Sound.play('error'); return; }

  state.seeds[key] = state.seeds[key] - 1;
  p.crop = key;
  p.growth = 0;
  p.watered = true;
  state.stamina -= plantCost;
  Hooks.fire('plant', { crop:key });
  Sound.play('plant');
  popAt(cx, cy, '🌱 种下', '#d7ffb0');
  renderAll(); saveSoon();
}

function harvest(i, cx, cy){
  const p = state.plots[i];
  const c = CROP_MAP[p.crop];
  const harvCost = Math.max(1, Math.ceil((2 - World.bonus('staminaOff')) *
    ((typeof Season !== 'undefined') ? Season.staminaMul() : 1)));
  if (state.stamina < harvCost){ toast('😵 体力不够了，去睡一觉'); Sound.play('error'); return; }

  const autoSell = World.autoSellOn();
  const saleMul = (typeof Season !== 'undefined') ? Season.saleMul() : 1;
  const gain = autoSell ? Math.round(c.sell * World.sellMultiplier() * saleMul) : 0;
  state.coins += gain;
  state.stamina -= harvCost;
  state.harvestTotal++;
  state.harvestBy[c.key] = (state.harvestBy[c.key] || 0) + 1;

  p.crop = null; p.growth = 0; p.watered = false;
  Sound.play('harvest');
  popAt(cx, cy, autoSell ? '+' + gain + ' 🪙' : '+1 ' + c.emoji + ' 入库', autoSell ? '#ffd76a' : '#d7ffb0');
  addExp(c.exp);
  Hooks.fire('harvest', { crop:c.key, gain:gain, autoSell:autoSell, extra:World.bonus('extraCrop') });

  // 订单进度
  const o = state.order;
  if (o && o.crop === c.key){
    o.have++;
    if (o.have >= o.need){
      state.coins += o.reward;
      toast('📜 订单完成！+' + o.reward + ' 金币');
      Sound.play('coin');
      popAt(cx, cy - 26, '+' + o.reward + ' 🪙', '#ffe9a0');
      makeOrder();
    }
  }

  const el = plotEls[i];
  if (el){ el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 360); }
  renderAll(); saveSoon();
}

/* ---------- 一天结算 ---------- */
function advanceDay(silent){
  let grew = 0;
  const fest = DATA.festival(state.day);
  const bonusGrow = (fest && fest.effect === 'growth') ? 1 : 0;
  const autoWater = World.bonus('autoWater');
  if (autoWater > 0){
    let n = 0;
    state.plots.forEach(p => { if (p.crop && !p.watered && n < autoWater){ p.watered = true; n++; } });
  }
  state.plots.forEach(p => {
    if (!p.crop){ p.watered = false; return; }
    const c = CROP_MAP[p.crop];
    const termGrow = (typeof Season !== 'undefined') ? Season.growBonus() : 0;
    const inSeason = (typeof Season !== 'undefined' && Season.cropInSeason) ? Season.cropInSeason(c) : true;
    const fert = (p.fert || 0) > 0 ? 1 : 0;
    if (fert) p.fert--;
    const step = Math.max(0, 1 + bonusGrow + termGrow + fert) + (inSeason && termGrow > 0 ? 1 : 0);
    if (p.growth < c.days && p.watered){ p.growth = Math.min(c.days, p.growth + step); grew++; }
    p.watered = false;
  });

  // 日切之前先结旧账：这样夜里结算的最后一笔收入算在旧的一天
  Hooks.fire('dayEnd', { day:state.day });
  state.day++;
  Hooks.fire('dayStart', { day:state.day });
  // 天气由节气 / 季节引擎与「昨日预报」共同决定
  if (typeof Season !== 'undefined' && Season.onNewDay) Season.onNewDay();
  else state.weather = pickWeather();
  if (isWetWeather(state.weather)){
    state.plots.forEach(p => p.watered = true);
  }
  state.stamina = state.maxStamina;
  state.dayStart = Date.now();
  state.clockMin = 360;
  clearSparkle();

  if (!silent){
    const wx = (typeof Season !== 'undefined') ? Season.weatherName(state.weather) : '';
    toast('🌅 第 ' + state.day + ' 天 · ' + seasonName() + ' · ' + wx + (grew ? '　' + grew + ' 株作物长高了' : ''));
    Sound.play('sleep');
    if (Math.random() < 0.7 + World.bonus('luck')) spawnSparkle();
  }
  Hooks.fire('newDay', { day:state.day, silent:!!silent, grew:grew });
  renderAll();
  save();
}

/* ---------- 闪光小精灵 ---------- */
let sparkleEl = null;
function spawnSparkle(){
  clearSparkle();
  const farm = $('farm');
  const el = document.createElement('div');
  el.className = 'sparkle';
  el.textContent = '✨';
  el.style.left = (10 + Math.random() * 74) + '%';
  el.style.top = (12 + Math.random() * 70) + '%';
  el.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const r = Math.random();
    let msg = '';
    if (r < 0.5){
      const g = 40 + Math.floor(Math.random() * 90);
      state.coins += g;
      msg = '✨ +' + g + ' 金币';
      popAt(ev.clientX, ev.clientY, '+' + g + ' 🪙', '#ffe9a0');
    } else if (r < 0.85){
      const avail = CROPS.filter(c => c.lv <= state.level && !c.map);
      const c = avail[Math.floor(Math.random() * avail.length)];
      state.seeds[c.key] = (state.seeds[c.key] || 0) + 2;
      msg = '✨ 捡到 ' + c.name + '种子 ×2';
      popAt(ev.clientX, ev.clientY, c.emoji + ' ×2', '#d7ffb0');
    } else {
      state.stamina = Math.min(state.maxStamina, state.stamina + 30);
      msg = '✨ 体力 +30';
      popAt(ev.clientX, ev.clientY, '+30 ⚡', '#b9f0ff');
    }
    Sound.play('coin');
    toast(msg);
    clearSparkle();
    renderAll(); saveSoon();
  });
  farm.appendChild(el);
  sparkleEl = el;
}
function clearSparkle(){
  if (sparkleEl && sparkleEl.parentNode) sparkleEl.parentNode.removeChild(sparkleEl);
  sparkleEl = null;
}

/* ---------- 小鸡 ---------- */
function buildCritters(){
  const box = $('critters');
  box.innerHTML = '';
  state.chickens.forEach((ch, i) => {
    const el = document.createElement('div');
    el.className = 'critter';
    el.textContent = ['🐔','🐤','🐓'][i % 3];
    el.style.left = ch.x + '%';
    el.style.top = ch.y + '%';
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const now = Date.now();
      if (ch.cd > now){
        toast('🐔 它还没下蛋呢…');
        return;
      }
      ch.cd = now + 45000;
      const g = 8 + Math.floor(Math.random() * 18);
      state.coins += g;
      Sound.play('egg');
      popAt(ev.clientX, ev.clientY, '🥚 +' + g, '#fff0b8');
      renderAll(); saveSoon();
    });
    box.appendChild(el);
  });
}

function wanderChickens(){
  const box = $('critters');
  state.chickens.forEach((ch, i) => {
    ch.x = 6 + Math.random() * 84;
    ch.y = 6 + Math.random() * 80;
    const el = box.children[i];
    if (el){
      el.style.left = ch.x + '%';
      el.style.top = ch.y + '%';
    }
  });
}

/* ---------- 渲染 ---------- */
let plotEls = [];

function buildFarm(){
  const farm = $('farm');
  // 移除旧地块（保留 critters）
  plotEls.forEach(el => el.remove());
  plotEls = [];
  for (let i = 0; i < plotCount(); i++){
    const el = document.createElement('div');
    el.className = 'plot';
    el.dataset.i = i;
    el.innerHTML = '<div class="crop"></div>';
    el._cropEl = el.firstChild;
    el.addEventListener('click', (ev) => onPlotClick(i, ev));
    farm.insertBefore(el, $('critters'));
    plotEls.push(el);
  }
}

function renderFarm(){
  for (let i = 0; i < plotCount(); i++){
    const p = state.plots[i], el = plotEls[i];
    if (!el) continue;
    let cls = 'plot';
    if (p.watered) cls += ' wet';
    if (p.crop && p.growth >= CROP_MAP[p.crop].days) cls += ' ready';
    if (el._lastCls !== cls){ el._lastCls = cls; el.className = cls; }

    let cropHTML = '';
    if (p.crop){
      const c = CROP_MAP[p.crop];
      if (p.growth >= c.days) cropHTML = '<span class="em">' + c.emoji + '</span>';
      else {
        const ratio = c.days <= 1 ? 1 : p.growth / (c.days - 1);
        cropHTML = '<span class="sprout" style="transform:scale(' + (0.5 + 0.5 * ratio).toFixed(2) + ')">🌱</span>';
      }
    }
    if (el._cropEl._lastHTML !== cropHTML){
      el._cropEl._lastHTML = cropHTML;
      el._cropEl.innerHTML = cropHTML;
    }
    // 肥力标记
    if (el._fert !== (p.fert || 0)){
      el._fert = p.fert || 0;
      let fm = el.querySelector('.fertmark');
      if (el._fert > 0){
        if (!fm){ fm = document.createElement('span'); fm.className = 'fertmark'; fm.textContent = '✨'; el.appendChild(fm); }
      } else if (fm) fm.remove();
    }
    // 水滴标记：只在状态变化时增删节点
    if (el._wet !== !!p.watered){
      el._wet = !!p.watered;
      const oldMark = el.querySelector('.dropmark');
      if (oldMark) oldMark.remove();
      if (p.watered){
        const m = document.createElement('span');
        m.className = 'dropmark'; m.textContent = '💧';
        el.appendChild(m);
      }
    }
  }
}

function renderSeedbar(){
  const bar = $('seedbar');
  // 事件委托只绑一次，之后靠 innerHTML diff 更新，避免每次重建节点与监听器
  if (!bar._delegated){
    bar._delegated = true;
    bar.addEventListener('click', (ev) => {
      const b = ev.target.closest('.seed');
      if (!b) return;
      const c = CROP_MAP[b.dataset.key];
      if (!c) return;
      if (state.level < c.lv){ toast('🔒 到 Lv.' + c.lv + ' 解锁' + c.name); Sound.play('error'); return; }
      state.selected = c.key;
      Sound.play('click');
      renderSeedbar();
    });
  }
  let html = '';
  CROPS.forEach(c => {
    if (c.map) return; // 地图限定作物只在本地种子栏出现
    const locked = state.level < c.lv;
    const seasonTag = (typeof Season !== 'undefined' && Season.cropTag) ? Season.cropTag(c) : '';
    html += '<button class="seed' + (state.selected === c.key ? ' active' : '') + (locked ? ' locked' : '') +
      '" data-key="' + c.key + '" title="' + c.name + (seasonTag ? ' · ' + seasonTag : '') + '">' +
      '<span class="se-em">' + (locked ? '🔒' : c.emoji) + '</span>' +
      '<span class="se-name">' + c.name + '</span>' +
      '<span class="se-cnt">' + (locked ? 'Lv' + c.lv : (state.seeds[c.key] || 0)) + '</span></button>';
  });
  setHTML(bar, html);
}

function renderHUD(){
  setText($('coins'), state.coins);
  setText($('clock'), fmtClock(state.clockMin));
  setText($('weatherIcon'), WEATHER_ICON[state.weather] || '☀️');
  setText($('dayLabel'), '第 ' + state.day + ' 天 · ' + seasonName());
  setStyle($('staminaFill'), 'transform', 'scaleX(' + Math.max(0, state.stamina / state.maxStamina) + ')');
  setText($('staminaTxt'), '体力 ' + Math.max(0, Math.round(state.stamina)));
  const need = expNeed(state.level);
  const pct = state.level >= MAX_LV ? 1 : Math.min(1, Math.max(0, expHave(state.level) / need));
  setStyle($('expFill'), 'transform', 'scaleX(' + pct + ')');
  setText($('lvTxt'), state.level >= MAX_LV ? 'MAX' : 'Lv.' + state.level);

  // 注意：只改季节类，不能整体覆盖 className，
  // 否则全屏（is-full）等由其它模块挂上的类会被一起清掉，
  // 表现为「全屏下睡一觉就弹回小窗」。
  const cls = 'season-' + seasonIdx() + (typeof Season !== 'undefined' && Season.appClass ? ' ' + Season.appClass() : '');
  const keepFull = app.classList.contains('is-full') ? ' is-full' : '';
  if (app.className !== cls + keepFull) app.className = cls + keepFull;
  Hooks.fire('hud');
}

function renderOrder(){
  const o = state.order;
  if (!o) return;
  const c = CROP_MAP[o.crop];
  $('orderText').textContent = '订单：收获 ' + o.need + ' 个' + c.name;
  $('orderProg').textContent = o.have + '/' + o.need;
  $('orderReward').textContent = '+' + o.reward;
}

function renderAll(){
  renderHUD();
  renderFarm();
  renderSeedbar();
  renderOrder();
  renderStats();
  updateEnvironment();
  Hooks.fire('render');
}

function fmtClock(min){
  const h = Math.floor(min / 60) % 24;
  const m = Math.floor(min % 60);
  return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
}

/* ---------- 环境（昼夜 / 雨 / 萤火虫） ---------- */
let rainBox = null, fireflyBox = null, lastNight = false;

function updateEnvironment(){
  const p = Math.min(1, (Date.now() - state.dayStart) / DAY_MS);
  // 18:00 之后逐步变暗（dayProgress 0.666）
  let darkness = 0;
  if (p > 0.66) darkness = Math.min(1, (p - 0.66) / 0.3);
  setStyle($('nightMask'), 'opacity', (darkness * 0.62).toFixed(2));

  // 雨雪粒子：只在天气种类变化时重建一次，之后交给 CSS 循环动画
  const wet = isWetWeather(state.weather);
  const kind = wet ? state.weather : 'none';
  if ((rainBox && rainBox._kind) !== kind){
    if (rainBox){ rainBox.remove(); rainBox = null; }
    if (wet){
      const snowy = (state.weather === 'snow' || state.weather === 'hail');
      rainBox = document.createElement('div');
      rainBox.className = 'rain' + (snowy ? ' snowy' : '');
      rainBox._kind = state.weather;
      const N = snowy ? 16 : 20;
      for (let i = 0; i < N; i++){
        const d = document.createElement('i');
        d.style.left = (Math.random() * 100) + '%';
        d.style.animationDuration = (0.55 + Math.random() * 0.5) + 's';
        d.style.animationDelay = (-Math.random() * 1.2) + 's';
        d.style.opacity = 0.5 + Math.random() * 0.5;
        rainBox.appendChild(d);
      }
      $('farm').appendChild(rainBox);
    }
  }

  // 夜晚萤火虫（状态切换时才操作 DOM，避免边界抖动）
  const isNight = darkness > 0.4;
  if (isNight !== lastNight){
    lastNight = isNight;
    if (isNight){
      fireflyBox = document.createElement('div');
      fireflyBox.style.position = 'absolute';
      fireflyBox.style.inset = '0';
      fireflyBox.style.pointerEvents = 'none';
      fireflyBox.style.zIndex = '7';
      for (let i = 0; i < 7; i++){
        const f = document.createElement('div');
        f.className = 'firefly';
        f.style.left = (Math.random() * 92) + '%';
        f.style.top = (20 + Math.random() * 70) + '%';
        f.style.animationDelay = (Math.random() * 5) + 's';
        fireflyBox.appendChild(f);
      }
      $('farm').appendChild(fireflyBox);
    } else if (fireflyBox){
      fireflyBox.remove();
      fireflyBox = null;
    }
  }
}

/* =========================================================
   番茄钟 / 计时器
   ========================================================= */
const P = {
  kind: 'pomo',            // pomo | timer
  phase: 'focus',          // focus | short | long（仅 pomo）
  total: 25 * 60,
  left: 25 * 60,
  running: false,
  endAt: 0,
  focusMin: 25,            // 番茄专注时长
  timerMin: 5,             // 计时器时长
};
const CIRC = 540.35;

function pomoPresets(){ return [15, 25, 45]; }
function timerPresets(){ return [1, 3, 5, 10, 25]; }

function setPomoPhase(phase){
  P.phase = phase;
  if (phase === 'focus') P.total = P.focusMin * 60;
  else if (phase === 'short') P.total = 5 * 60;
  else P.total = 15 * 60;
  P.left = P.total;
  P.running = false;
}

function resetTimer(){
  P.running = false;
  if (P.kind === 'pomo'){
    setPomoPhase(P.phase);
  } else {
    P.total = P.timerMin * 60;
    P.left = P.total;
  }
  renderTimer();
}

function startTimer(){
  if (P.running){
    // 暂停
    P.left = Math.max(0, (P.endAt - Date.now()) / 1000);
    P.running = false;
  } else {
    if (P.left <= 0.2){
      if (P.kind === 'pomo') P.left = P.total;
      else { P.total = P.timerMin * 60; P.left = P.total; }
    }
    P.endAt = Date.now() + P.left * 1000;
    P.running = true;
    Sound.init();
    requestNotify();
  }
  renderTimer();
}

function pomoTick(){
  // 空闲时完全不碰 DOM；开始 / 暂停 / 结束 / 重置都会显式调 renderTimer()
  if (!P.running) return;
  const left = (P.endAt - Date.now()) / 1000;
  if (left <= 0){
    P.left = 0;
    P.running = false;
    onTimerDone();
  } else {
    P.left = left;
  }
  renderTimer();
}

function onTimerDone(){
  Sound.play('alarm');

  if (P.kind === 'timer'){
    notify('⏰ 计时结束', '你设定的 ' + P.timerMin + ' 分钟到啦');
    toast('⏰ 计时结束！' + P.timerMin + ' 分钟到了');
    P.left = 0;
    renderTimer();
    return;
  }

  if (P.phase === 'focus'){
    rewardPomodoro();
    P.phase = 'short';
    P.total = 5 * 60;
    P.left = P.total;
    notify('🍅 番茄完成', '休息 5 分钟吧，田里的作物长高了一截');
  } else {
    const wasLong = P.phase === 'long';
    P.phase = 'focus';
    P.total = P.focusMin * 60;
    P.left = P.total;
    notify('☕ 休息结束', '开始下一个 ' + P.focusMin + ' 分钟专注');
    toast(wasLong ? '☕ 长休息结束，继续加油' : '☕ 休息结束，开始下一轮');
  }
  renderTimer();
}

function rewardPomodoro(){
  const mins = Math.round(P.total / 60);
  const coins = mins * 3;
  state.coins += coins;
  state.pomoToday++;
  state.pomoTotal++;
  state.focusMinToday += mins;
  state.focusMinTotal += mins;
  state.pomoCycles++;

  // 全田浇水 + 每株作物生长 +1
  let grew = 0;
  state.plots.forEach(p => {
    if (!p.crop) return;
    p.watered = true;
    const c = CROP_MAP[p.crop];
    if (p.growth < c.days){ p.growth++; grew++; }
  });

  addExp(mins);
  Hooks.fire('pomodoro', { mins:mins });
  toast('🍅 番茄完成！+' + coins + ' 金币' + (grew ? '，' + grew + ' 株作物长高' : ''));
  burstConfetti();
  Sound.play('coin');
  renderAll();
  save();
}

let lastStatsKey = '';

function renderTimer(){
  const left = Math.max(0, P.left);
  const mm = Math.floor(left / 60);
  const ss = Math.floor(left % 60);
  const timeStr = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  setText($('ringTime'), timeStr);

  const prog = P.total > 0 ? Math.max(0, Math.min(1, left / P.total)) : 0;
  const ring = $('ringProg');
  setStyle(ring, 'strokeDashoffset', (CIRC * (1 - prog)).toFixed(1));

  // 颜色
  let color = '#e76f51';
  if (P.kind === 'timer') color = '#4a90d9';
  else if (P.phase !== 'focus') color = '#5aa83c';
  setStyle(ring, 'stroke', color);

  // 文案
  if (P.kind === 'pomo'){
    setText($('ringMode'), P.phase === 'focus' ? '专注时间' : (P.phase === 'long' ? '长休息' : '休息时间'));
    setText($('ringSub'), P.running
      ? (P.phase === 'focus' ? '保持专注，作物正在悄悄长大…' : '站起来伸个懒腰 🌿')
      : (P.phase === 'focus' ? '完成一个番茄，作物全部长一截' : '点开始进入休息'));
    setText($('btnStart'), P.running ? '暂停' : (P.phase === 'focus' ? '开始专注' : '开始休息'));
  } else {
    setText($('ringMode'), '计时器');
    setText($('ringSub'), P.running ? '计时中…' : '设定 ' + P.timerMin + ' 分钟后提醒');
    setText($('btnStart'), P.running ? '暂停' : '开始计时');
  }
  $('btnStart').classList.toggle('pause', P.running);
  const title = (P.running ? timeStr + ' · ' : '') + '星洛谷狂想曲';
  if (document.title !== title) document.title = title;

  // 在「专注」标签上同步倒计时，回到农场页也能看到进度（缓存元素引用）
  if (!renderTimer._focusTab) renderTimer._focusTab = document.querySelector('.tab[data-tab="focus"]');
  if (renderTimer._focusTab){
    setText(renderTimer._focusTab, P.running ? ((P.kind === 'pomo' ? '🍅 ' : '⏱ ') + timeStr) : '🍅 专注');
  }

  const skey = state.pomoToday + '|' + state.focusMinToday + '|' + state.pomoTotal + '|' + state.focusMinTotal + '|' + state.harvestTotal;
  if (skey !== lastStatsKey){ lastStatsKey = skey; renderStats(); }
}

function renderStats(){
  setHTML($('stats'),
    '今日 🍅 <b>' + state.pomoToday + '</b> 个 · 专注 <b>' + state.focusMinToday + '</b> 分钟<br>' +
    '累计 🍅 <b>' + state.pomoTotal + '</b> 个 · <b>' + Math.round(state.focusMinTotal) + '</b> 分钟 · 收获 🌾 <b>' + state.harvestTotal + '</b> 次');
}

function renderPresets(){
  const row = $('presetRow');
  row.innerHTML = '';
  const list = P.kind === 'pomo' ? pomoPresets() : timerPresets();
  list.forEach(m => {
    const b = document.createElement('button');
    const on = P.kind === 'pomo' ? (P.focusMin === m && P.phase === 'focus') : (P.timerMin === m);
    b.className = on ? 'on' : '';
    b.textContent = m + '分';
    b.addEventListener('click', () => {
      Sound.play('click');
      if (P.kind === 'pomo'){
        P.focusMin = m;
        if (P.phase === 'focus'){ P.total = m * 60; P.left = m * 60; P.running = false; }
      } else {
        P.timerMin = m;
        P.total = m * 60;
        P.left = m * 60;
        P.running = false;
      }
      renderPresets();
      renderTimer();
    });
    row.appendChild(b);
  });
}

/* ---------- 通知 ---------- */
function requestNotify(){
  try{
    if ('Notification' in window && Notification.permission === 'default'){
      Notification.requestPermission();
    }
  }catch(e){}
}
function notify(title, body){
  try{
    if ('Notification' in window && Notification.permission === 'granted'){
      new Notification(title, { body: body, silent: true });
    }
  }catch(e){
    // 部分环境不支持桌面通知，静默忽略
  }
}

/* =========================================================
   便签 / 待办 / 任务记录
   ========================================================= */
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

function fmtTime(ts){
  const d = new Date(ts);
  const p = n => (n < 10 ? '0' : '') + n;
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function dayKeyNow(){
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function todayDoneCount(){
  const k = dayKeyNow();
  return state.doneLog.filter(x => x.dayKey === k).length;
}

function renderTodos(){
  const box = $('todoList');
  if (!box) return;
  box.innerHTML = '';
  if (!state.todos.length){
    box.innerHTML = '<div class="empty">还没有待办<br>写一件小事，完成后会记进今天的战绩</div>';
  }
  state.todos.forEach(t => {
    const el = document.createElement('div');
    el.className = 'todo-item' + (t.done ? ' done' : '');
    el.innerHTML = '<button class="chk" title="完成">✓</button>' +
                   '<span class="ti-text"></span>' +
                   '<button class="del" title="删除">✕</button>';
    el.querySelector('.ti-text').textContent = t.text;
    el.querySelector('.chk').addEventListener('click', () => toggleTodo(t.id));
    el.querySelector('.del').addEventListener('click', () => removeTodo(t.id));
    box.appendChild(el);
  });
  const done = state.todos.filter(t => t.done).length;
  const today = todayDoneCount();
  $('todoStat').textContent = done + ' / ' + state.todos.length + ' 完成' + (today ? ' · 今日战绩 ' + today + ' 件' : '');
}

function addTodo(){
  const inp = $('todoInput');
  const text = (inp.value || '').trim();
  if (!text){ toast('先写点什么吧'); return; }
  state.todos.unshift({ id: uid(), text: text, done: false, at: Date.now() });
  inp.value = '';
  Sound.play('click');
  renderTodos(); saveSoon();
}

function toggleTodo(id){
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  if (t.done){
    state.doneLog.unshift({ id: t.id, text: t.text, at: Date.now(), dayKey: dayKeyNow() });
    state.doneLog = state.doneLog.slice(0, 80);
    state.coins += 8;
    addExp(3);
    Sound.play('coin');
    toast('✅ 完成一件 · +8 金币');
  } else {
    state.doneLog = state.doneLog.filter(x => x.id !== t.id);
    state.coins = Math.max(0, state.coins - 8);
  }
  renderTodos(); renderHUD(); saveSoon();
}

function removeTodo(id){
  state.todos = state.todos.filter(x => x.id !== id);
  Sound.play('click');
  renderTodos(); saveSoon();
}

function renderNotes(){
  const box = $('noteList');
  if (!box) return;
  box.innerHTML = '';
  const list = state.notes.slice().sort((a, b) => {
    const pa = a.pinned ? 1 : 0, pb = b.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return b.at - a.at;
  });
  if (!list.length){
    box.innerHTML = '<div class="empty">还没有便签<br>随手记点想法、灵感、账号都行</div>';
  }
  list.forEach(n => {
    const card = document.createElement('div');
    card.className = 'note-card' + (n.pinned ? ' pinned' : '');
    card.innerHTML =
      '<div class="nc-head">' +
        '<input class="nc-title" maxlength="30" placeholder="标题">' +
        '<button class="nc-pin" title="置顶">📌</button>' +
        '<button class="nc-del" title="删除">✕</button>' +
      '</div>' +
      '<textarea class="nc-body" maxlength="600" placeholder="写点什么…"></textarea>' +
      '<div class="nc-foot"></div>';

    const titleEl = card.querySelector('.nc-title');
    const bodyEl = card.querySelector('.nc-body');
    titleEl.value = n.title || '';
    bodyEl.value = n.body || '';
    card.querySelector('.nc-foot').textContent = fmtTime(n.at) + (n.pinned ? ' · 已置顶' : '');

    titleEl.addEventListener('input', () => { n.title = titleEl.value; saveSoon(); });

    function autoGrow(){
      bodyEl.style.height = 'auto';
      bodyEl.style.height = Math.min(bodyEl.scrollHeight + 2, 150) + 'px';
    }
    bodyEl.addEventListener('input', () => { n.body = bodyEl.value; n.at = Date.now(); autoGrow(); saveSoon(); });
    requestAnimationFrame(autoGrow);

    const pinBtn = card.querySelector('.nc-pin');
    if (n.pinned) pinBtn.classList.add('on');
    pinBtn.addEventListener('click', () => {
      n.pinned = !n.pinned;
      Sound.play('click');
      renderNotes(); saveSoon();
    });
    card.querySelector('.nc-del').addEventListener('click', () => {
      state.notes = state.notes.filter(x => x.id !== n.id);
      Sound.play('click');
      renderNotes(); saveSoon();
      toast('便签已删除');
    });

    box.appendChild(card);
  });
  $('noteStat').textContent = state.notes.length + ' 条便签';
}

function addNote(){
  const inp = $('noteInput');
  const title = (inp.value || '').trim();
  if (!title){ toast('给便签起个标题'); return; }
  state.notes.unshift({ id: uid(), title: title, body: '', pinned: false, at: Date.now() });
  inp.value = '';
  Sound.play('click');
  renderNotes(); saveSoon();
  const box = $('noteList');
  if (box && box.firstChild){
    const ta = box.firstChild.querySelector('.nc-body');
    if (ta) ta.focus();
  }
}

/* =========================================================
   设置 / 存档打包
   ========================================================= */
function renderSettings(){
  $('swTop').dataset.on = state.settings.onTop ? '1' : '0';
  $('swAuto').dataset.on = state.settings.autoLaunch ? '1' : '0';
  $('saveHint').textContent = window.petAPI
    ? '一个 .json 含：农场、金币、专注统计、便签待办，以及场景解锁、背包、图鉴、献祭包、剧情进度、工具与好感度。换电脑后点「导入存档」即可原样接着用。'
    : '当前是浏览器预览模式：点导出会下载到下载文件夹，导入时选择那个 .json 文件即可。全部新系统的数据也都在里面。';
}

async function initSettings(){
  renderSettings();
  if (!window.petAPI) return;
  try{
    // 置顶以本地保存的设置為准，同步给窗口
    const real = await window.petAPI.setAlwaysOnTop(!!state.settings.onTop);
    state.settings.onTop = !!real;
    // 开机自启以系统真实状态为准
    state.settings.autoLaunch = !!(await window.petAPI.getAutoLaunch());
    renderSettings();
  }catch(e){ /* 忽略 */ }
}

async function toggleTop(){
  state.settings.onTop = !state.settings.onTop;
  if (window.petAPI){
    try{ state.settings.onTop = await window.petAPI.setAlwaysOnTop(state.settings.onTop); }catch(e){}
  }
  renderSettings(); saveSoon();
  toast(state.settings.onTop ? '📌 窗口已置顶' : '窗口不再置顶');
}

async function toggleAuto(){
  if (!window.petAPI){ toast('⚠️ 开机自启只在桌面版可用'); return; }
  state.settings.autoLaunch = !state.settings.autoLaunch;
  try{
    const real = await window.petAPI.setAutoLaunch(state.settings.autoLaunch);
    state.settings.autoLaunch = !!real;
  }catch(e){}
  renderSettings(); saveSoon();
  toast(state.settings.autoLaunch ? '🚀 已加入开机自启' : '已关闭开机自启');
}

function saveFileName(){
  const d = new Date();
  const p = n => (n < 10 ? '0' : '') + n;
  return '星洛谷狂想曲存档-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) +
         '-' + p(d.getHours()) + p(d.getMinutes()) + '.json';
}

function buildSaveText(){
  return JSON.stringify({
    app: 'stardew-pet-farm',
    version: 6,
    exportedAt: new Date().toISOString(),
    summary: {
      day: state.day, coins: state.coins, level: state.level,
      todos: state.todos.length, notes: state.notes.length,
      pomoTotal: state.pomoTotal, harvestTotal: state.harvestTotal,
      scenes: state.world.unlockedScenes.length,
      collection: Object.keys(state.world.collection.found).length,
      bundles: DATA.BUNDLES.filter(b => state.world.bundles[b.id] && state.world.bundles[b.id].done).length,
      chapter: state.world.story.chapter,
      solarTerms: Object.keys(state.world.season.seen || {}).length,
      crafts: state.world.stats.craft || 0,
      dishes: state.world.stats.cook || 0,
      dinerLevel: state.world.diner.lv || 1,
      shopBought: state.world.shop.bought || 0,
      chips: state.world.casino.chips || 0,
      casinoPlays: state.world.casino.plays || 0
    },
    data: state
  }, null, 2);
}

async function exportSave(){
  const text = buildSaveText();
  const name = saveFileName();

  if (window.petAPI && window.petAPI.saveFile){
    const r = await window.petAPI.saveFile(name, text);
    if (r && r.ok) toast('📦 已导出到 ' + String(r.path).split(/[\\/]/).pop());
    else if (r && r.canceled) toast('已取消导出');
    else toast('❌ 导出失败');
    return;
  }

  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast('📦 存档已下载，换设备时导入它');
}

async function importSave(){
  if (window.petAPI && window.petAPI.openFile){
    const r = await window.petAPI.openFile();
    if (!r || r.canceled) return;
    if (r.error){ toast('❌ 文件读取失败'); return; }
    applyImport(r.content);
    return;
  }
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => applyImport(String(fr.result));
    fr.readAsText(f);
  });
  inp.click();
}

function applyImport(text){
  let obj;
  try{ obj = JSON.parse(text); }catch(e){ toast('❌ 不是合法的存档文件'); return; }
  const data = obj && obj.data ? obj.data : obj;
  if (!data || !Array.isArray(data.plots)){ toast('❌ 存档内容不完整'); return; }

  const backup = JSON.stringify(state);
  try{
    sanitizeLoadedState(data);
    // 以导入时刻为起点，避免离线补算把作物一次长完
    state.dayStart = Date.now();
    state.lastTick = Date.now();
    state.stamina = state.maxStamina;

    /* 先把界面全部重建完，最后才落盘。
       原来 save() 写在这一步之前 —— 后面任何一步抛错（脏 notes、脏地块、钩子异常）
       都会让磁盘留着导入内容，而 catch 只回滚了内存，强杀重启就把坏档读进来了。 */
    Hooks.fire('stateReset', { import:true });
    buildFarm();
    renderAll(); renderTodos(); renderNotes(); renderSettings(); renderTimer();
    save();
    toast('📥 导入成功：第 ' + state.day + ' 天 · ' + state.coins + ' 金币');
  }catch(err){
    console.error('[import]', err);
    /* 回滚也走同一套清洗：JSON.parse 出来的对象没有钱包访问器，直接赋值会把访问器丢掉 */
    try{ sanitizeLoadedState(JSON.parse(backup)); }catch(e2){}
    try{ renderAll(); renderTodos(); renderNotes(); }catch(e3){}
    toast('❌ 导入失败，已保留原存档');
  }
}

/* =========================================================
   FX1.2 · 清除全部存档数据
   ---------------------------------------------------------
   旧版的两个按钮都叫 btnReset（番茄钟「重置」+ 设置「清空全部数据」），
   getElementById 只取第一个，导致设置按钮从未绑上事件；而番茄钟重置
   反而会弹清档确认。另外原生 confirm 在 Electron 无边框置顶小窗里容易被
   主窗挡住，看起来也像「点了没反应」。现在改为：独立 id + 游戏内二次
   确认 + 全量擦除 + 重载，让所有模块按全新存档重新初始化。
   ========================================================= */
let _cfAction = null, _cfBack = null;

function confirmSheet(opts){
  _cfAction = opts.onOk || null;
  _cfBack = opts.back || null;
  $('cfTitle').textContent = opts.title || '确认操作';
  $('cfWarn').textContent = opts.warn || '';
  $('cfWarn').style.display = opts.warn ? '' : 'none';
  $('cfText').innerHTML = opts.text || '';
  $('cfOk').textContent = opts.okText || '确认';
  showSheet('confirmSheet');
}
function closeConfirm(){
  const back = _cfBack;
  _cfAction = null; _cfBack = null;
  hideSheets();
  if (back) showSheet(back);
}

/* 擦掉本作用过的所有 localStorage 键（含历史版本档），返回被删的键名 */
function wipeStorage(){
  const keys = [];
  try{
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (k && (k.indexOf('petfarm') === 0 || k === SAVE_KEY)) keys.push(k);
    }
  }catch(e){}
  if (keys.indexOf(SAVE_KEY) < 0) keys.push(SAVE_KEY);
  keys.forEach(k => { try{ localStorage.removeItem(k); }catch(e){} });
  return keys;
}

/* 重载不可用时的兜底：在当前页面内重建全新 state */
function resetInPlace(){
  wiping = false;
  _lastSaved = null;
  state = defaultState();
  makeOrder();
  Hooks.fire('stateReset', { reset:true });
  buildFarm(); buildCritters();
  renderAll(); renderTodos(); renderNotes(); renderSettings(); renderTimer();
  hideSheets();
  save();
  toast('🌱 已重新开始');
}

function wipeSaveNow(){
  wiping = true;
  if (saveTimer){ clearTimeout(saveTimer); saveTimer = null; }
  /* 停掉剧院正在播放的曲子，避免重载后音频节点残留 */
  try{ if (typeof Stage !== 'undefined' && Stage.stop) Stage.stop(); }catch(e){}
  const keys = wipeStorage();
  try{ sessionStorage.setItem('petfarm_wiped', '1'); }catch(e){}
  try{
    location.reload();
  }catch(e){
    resetInPlace();
  }
  return keys;
}

function resetAll(){
  Sound.play('click');
  confirmSheet({
    title: '清除全部存档数据',
    warn: '⚠️ 此操作非常危险，可能导致不可逆的数据丢失！',
    text: '将永久删除第 ' + (state ? state.day : 1) + ' 天的全部进度：农场与金币、背包与图鉴、' +
          '剧情与好感度、伴侣与婚礼、点播记录、便签与待办、专注统计。<br>' +
          '此操作<b>无法撤销</b>，建议先点「📦 打包导出存档」备份。',
    okText: '确认清除并重新开始',
    back: 'settings',
    onOk: wipeSaveNow
  });
}

/* =========================================================
   主循环 & 初始化
   ========================================================= */
function gameTick(){
  // 暂停时游戏世界完全静止：日进度、宠物、作坊、酒桶都不往前推
  if (typeof Game !== 'undefined' && Game.isPaused()) return;
  const now = Date.now();
  const prog = (now - state.dayStart) / DAY_MS;
  if (prog >= 1){
    advanceDay(false);
  } else {
    state.clockMin = 360 + prog * 1080;
  }
  $('clock').textContent = fmtClock(state.clockMin);
  updateEnvironment();
  Hooks.fire('tick');
}

function boot(){
  // Electron 透明窗口适配
  if (navigator.userAgent.indexOf('Electron') >= 0){
    document.body.classList.add('is-electron');
  }

  load();
  buildFarm();
  buildCritters();
  buildCritterLoop();
  renderAll();
  renderPresets();
  renderTimer();
  renderTodos();
  renderNotes();
  initSettings();
  if (!state.order) { makeOrder(); renderOrder(); }

  Sound.on = state.soundOn;
  $('soundBtn').classList.toggle('off', !Sound.on);

  // ---- 标签页 ----
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      const key = t.dataset.tab;
      ['farm', 'world', 'focus', 'notes'].forEach(k => {
        $('page-' + k).classList.toggle('hidden', k !== key);
      });
      Hooks.fire('tab', { key:key });
      Sound.play('click');
    });
  });

  // ---- 便签 / 待办 子页切换 ----
  document.querySelectorAll('.seg[data-notes]').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('.seg[data-notes]').forEach(x => x.classList.remove('active'));
      s.classList.add('active');
      const isTodo = s.dataset.notes === 'todo';
      $('pane-todo').classList.toggle('hidden', !isTodo);
      $('pane-note').classList.toggle('hidden', isTodo);
      Sound.play('click');
      if (isTodo) $('todoInput').focus();
      else $('noteInput').focus();
    });
  });

  // ---- 待办 ----
  $('todoAdd').addEventListener('click', addTodo);
  $('todoInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){ e.preventDefault(); addTodo(); }
  });
  $('todoClear').addEventListener('click', () => {
    const n = state.todos.filter(t => t.done).length;
    if (!n){ toast('还没有已完成的事项'); return; }
    state.todos = state.todos.filter(t => !t.done);
    Sound.play('click');
    renderTodos(); saveSoon();
    toast('清理了 ' + n + ' 条已完成');
  });

  // ---- 便签 ----
  $('noteAdd').addEventListener('click', addNote);
  $('noteInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){ e.preventDefault(); addNote(); }
  });
  $('noteClear').addEventListener('click', () => {
    if (!state.notes.length){ toast('还没有便签'); return; }
    Sound.play('click');
    confirmSheet({
      title: '📝 清空全部便签',
      text: '将删除全部 ' + state.notes.length + ' 条便签，无法撤销。',
      okText: '确认清空',
      onOk: () => {
        state.notes = [];
        renderNotes(); saveSoon();
        toast('便签已清空');
      }
    });
  });

  // ---- 标题栏按钮 ----
  $('hideBtn').addEventListener('click', () => {
    if (window.petAPI) window.petAPI.hide();
    else toast('浏览器内无法收起，桌面版可以');
  });
  $('setBtn').addEventListener('click', () => { Sound.play('click'); showSheet('settings'); });
  document.querySelector('.dots i').addEventListener('click', () => {
    save();
    if (window.petAPI) window.petAPI.close();
    else window.close();
  });
  document.querySelector('.dots i').style.cursor = 'pointer';
  document.querySelector('.dots i').title = '关闭（会自动保存）';

  // ---- 设置项 ----
  $('swTop').addEventListener('click', toggleTop);
  $('swAuto').addEventListener('click', toggleAuto);
  $('btnExport').addEventListener('click', exportSave);
  $('btnImport').addEventListener('click', importSave);
  /* FX1.2：清除全部存档数据（独立 id，不再与番茄钟重置冲突） */
  $('btnWipe').addEventListener('click', resetAll);
  $('cfCancel').addEventListener('click', () => { Sound.play('click'); closeConfirm(); });
  $('cfOk').addEventListener('click', () => {
    Sound.play('click');
    const fn = _cfAction;
    _cfAction = null; _cfBack = null;
    hideSheets();
    if (fn) fn();
  });

  document.querySelectorAll('.seg[data-mode]').forEach(s => {
    s.addEventListener('click', () => {
      document.querySelectorAll('.seg[data-mode]').forEach(x => x.classList.remove('active'));
      s.classList.add('active');
      P.kind = s.dataset.mode;
      P.running = false;
      if (P.kind === 'pomo'){ setPomoPhase(P.phase); }
      else { P.total = P.timerMin * 60; P.left = P.total; }
      renderPresets();
      renderTimer();
      Sound.play('click');
    });
  });

  $('btnStart').addEventListener('click', () => { Sound.play('click'); startTimer(); });
  $('btnTimerReset').addEventListener('click', () => { Sound.play('click'); resetTimer(); });

  $('soundBtn').addEventListener('click', () => {
    Sound.on = !Sound.on;
    state.soundOn = Sound.on;
    $('soundBtn').classList.toggle('off', !Sound.on);
    $('soundBtn').textContent = Sound.on ? '🔔' : '🔕';
    if (Sound.on) Sound.play('coin');
    saveSoon();
  });
  $('soundBtn').textContent = Sound.on ? '🔔' : '🔕';

  // 商店 / 帮助 / 弹层（统一关闭按钮，方便以后继续加弹层）
  $('btnShop').addEventListener('click', () => { Sound.play('click'); openShop(); });
  $('btnHelp').addEventListener('click', () => { Sound.play('click'); showSheet('help'); });
  $('scrim').addEventListener('click', () => { Sound.play('click'); hideSheets(); });
  document.querySelectorAll('.sheet-x').forEach(b => {
    b.addEventListener('click', () => { Sound.play('click'); hideSheets(); });
  });

  // 睡觉
  /* 睡一觉：同一次事件循环里的连点只算一次。
     按钮没有防连点，一次快速双击就能连推两天，作物/委托/体力全按天滚。 */
  let _sleepGuard = false;
  $('btnSleep').addEventListener('click', () => {
    if (_sleepGuard) return;
    _sleepGuard = true;
    setTimeout(() => { _sleepGuard = false; }, 0);
    Sound.play('click');
    advanceDay(false);
    P.running = false;
  });

  // 首次点击解锁音频
  document.addEventListener('pointerdown', () => Sound.init(), { once: true });

  // 窗口失焦 / 隐藏时暂停装饰动画，回来自动恢复（时间轴不受影响）
  const setPaused = (v) => document.body.classList.toggle('pet-paused', v);
  window.addEventListener('blur', () => setPaused(true));
  window.addEventListener('focus', () => setPaused(false));
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));

  // 主循环分层：世界逻辑 1 秒一跳，番茄钟 250ms 一跳且空闲时不碰 DOM
  // 原来 120ms 全量重绘（含每晚重建整个世界页 DOM）是卡顿主因
  setInterval(() => { if (state) gameTick(); }, 1000);
  setInterval(() => { if (state) pomoTick(); }, 250);

  // 存档
  window.addEventListener('beforeunload', () => { if (state) save(); });
  setInterval(() => { if (state) save(); }, 8000);

  // 快捷键：空格开始/暂停（专注页）
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !$('page-focus').classList.contains('hidden')){
      e.preventDefault();
      startTimer();
    }
  });

  // FX1.2：清档重载后给一个明确的成功反馈
  try{
    if (sessionStorage.getItem('petfarm_wiped') === '1'){
      sessionStorage.removeItem('petfarm_wiped');
      setTimeout(() => toast('🌱 存档已清空，山谷重新开始了'), 500);
    }
  }catch(e){}
}

function buildCritterLoop(){
  setInterval(() => {
    wanderChickens();
  }, 3200);
}

function openShop(){
  const list = $('shopList');
  list.innerHTML = '';
  CROPS.forEach(c => {
    if (c.map) return; // 地图限定作物不在农场商店出售
    const locked = state.level < c.lv;
    const item = document.createElement('div');
    item.className = 'shop-item';
    item.innerHTML =
      '<span class="si-em">' + (locked ? '🔒' : c.emoji) + '</span>' +
      '<div class="si-info">' +
        '<div class="si-name">' + c.name + '种子' + (locked ? '（Lv.' + c.lv + ' 解锁）' : '') + '</div>' +
        '<div class="si-meta">种子 ' + c.seed + '🪙 · ' + c.days + ' 天成熟 · 卖 ' + c.sell + '🪙 · 持有 ' + (state.seeds[c.key] || 0) + '</div>' +
      '</div>' +
      '<button class="si-buy" ' + (locked || state.coins < c.seed ? 'disabled' : '') + '>买 1</button>' +
      '<button class="si-buy" ' + (locked || state.coins < c.seed * 5 ? 'disabled' : '') + '>买 5</button>';
    const btns = item.querySelectorAll('.si-buy');
    btns[0].addEventListener('click', () => buySeed(c, 1));
    btns[1].addEventListener('click', () => buySeed(c, 5));
    list.appendChild(item);
  });
  Hooks.fire('shopRender', { list:list });
  showSheet('shop');
}

function showSheet(id){
  document.querySelectorAll('.sheet').forEach(s => s.classList.add('hidden'));
  $('scrim').classList.remove('hidden');
  $(id).classList.remove('hidden');
  Hooks.fire('sheet', { id:id });
}
function hideSheets(){
  $('scrim').classList.add('hidden');
  document.querySelectorAll('.sheet').forEach(s => s.classList.add('hidden'));
  _cfAction = null; _cfBack = null;   // 取消待执行的确认动作
}

function buySeed(c, n){
  const cost = c.seed * n;
  if (state.coins < cost){ toast('💰 金币不够'); Sound.play('error'); return; }
  state.coins -= cost;
  state.seeds[c.key] = (state.seeds[c.key] || 0) + n;
  Sound.play('coin');
  toast('🌰 买了 ' + c.name + '种子 ×' + n);
  renderAll();
  openShop();
  saveSoon();
}

/* boot() 由最后加载的 js/boot.js 调用，确保所有扩展模块已注册完毕 */
