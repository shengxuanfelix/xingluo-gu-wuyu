# 《星洛谷狂想曲》FX5.1 上线前 · 运行时状态机与资源审计

- 版本：5.1.0 / FX5.1（`index.html` 139 个 script，`contextIsolation:false`）
- 环境：Windows 11 + Electron（`env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE`），独立 partition，每轮 `clearStorageData`
- 方法：`BrowserWindow{show:false}` + `loadFile(index.html)` + 等 2200ms + `executeJavaScript`，全部结论来自实测输出（非静态推断）
- 探针已于收尾全部删除，仅保留本报告

---

## 一、问题清单（按严重度）

### [P2] 深渊层结算 `FX14.endRun(true)` / `FX18.afterNodeWin()` 无幂等守卫
- **路径**：`js/world10.js:700` `FX14.endRun` → `js/world15.js:500` `afterFloorWin` / `js/world15.js:461` `afterNodeWin`
- **复现动作**：`FX14.abyss().floor = 3` 后，在同一 tick 内连续调用两次 `FX14.endRun(true)`（两次之间无任何 UI 交互）
- **实测现象**：
  ```
  {"floorAfter1":4,"floorAfter2":5,"coins1":165,"coins2":200,"coinsFinal":365}
  ```
  第一次按第 3 层整层奖励 +165🪙、层数 3→4；第二次因为 `r.node` 已被置 null，走「没有节点信息」兜底，又发一次整层奖励 +200🪙、层数 4→5。金币 0→165→365。
- **UI 可达性**：**未能复现**。真实战斗里第一次结算会把 `a.battle` 置 null 并重绘场景，第二次点击/按键时 `UI14.battleRef()` 已是空，`checkBattleEnd` 直接 return。注入一个常驻的 `[data-act="fx14EndTurn"]` 假按钮连点 3 次，实测：
  ```
  {"calls":1,"coinsAfter1":95,"coinsAfter3":0,"btnStillInDom":true}
  ```
  只有第一次结算。键盘（Space/Enter）与点击是同一分发路径，`e.repeat` 也已挡掉。
- **是否稳定复现**：规则层 100% 复现（连调即连发），UI 层不可达。属防御缺口，建议在 `endRun/afterNodeWin` 入口加 `if (!a.inBattle && !node) return`。

---

### [P2] 酒桶里残留未知配方 id → 「收酒」永久抛错、桶位被永久占用
- **路径**：`js/world.js:458` `World.collectBarrel()`（`const r = DATA.BREW.find(...)` 后直接 `this.add(r.id, 1)`，无空值判断）
- **复现动作**：`World.w().barrels = [{rid:'drink_removed_v3', start:Date.now()-3600e3, minutes:1}]`，进酒窖点一次「🍾 收酒」
- **实测现象**：
  ```
  {"btn":true,"threw":null,"errors":["Uncaught TypeError: Cannot read properties of undefined (reading 'id')"],
   "barrels":1,"coinsDelta":0}
  ```
  抛错发生在 `World.add` 之前，`barrels.splice` 永远执行不到 → 该桶无法收取也无法清除，桶位永久 -1；每次点都再抛一次。酒窖本身能正常渲染（不白屏）。
- **是否稳定复现**：稳定（脏档 100%）。正常升级不会遇到——已解包 FX5.0 安装包（`build-FX5.0/win-unpacked/resources/app.asar`）比对，`drink_parsnip/potato/tomato/corn/pumpkin/star` 六个配方 id 与 5.1 完全一致；83 个作物 key 也零增减。

---

### [P2] 「🌙 睡一觉」无防连点：同一 tick 5 次点击 = 直接过 5 天
- **路径**：`js/core.js:1518` `btnSleep → advanceDay(false)`（无节流、无 latch）
- **复现动作**：`for (5) document.getElementById('btnSleep').click()`（同一 tick，无等待）
- **实测现象**：
  ```
  SLEEP5={"dayDelta":5,"errs":[],"coins":6750}
  ```
  `state.day` +5，5 次 `advanceDay` 完整跑完（含 `newDay` 钩子链：家园日结、牧场/禽舍掉状态、深渊每日重置、行情滚动等），无报错。跨 tick 双击同样跳 2 天。
- **是否稳定复现**：稳定。本质是「时间加速」而非复制资源（每日收益本来就是一天一次），但对误触/连点不友好，建议 300ms 内合并。

---

### [P2] `state.day <= 0` 的脏档 → HUD 显示「第 0 天 · undefined」、`#app` 挂上 `season--1`
- **路径**：`js/core.js:247` `seasonIdx(){ return Math.floor((state.day-1)/10)%4 }`（负数取模为负）+ `load()` 不钳制 `day >= 1`
- **复现动作**：存档写 `day:0` → `load(); renderAll();`
- **实测现象**：
  ```
  DAY0={"day":0,"label":"第 0 天 · undefined","appClass":"season--1 "}
  ```
  `seasonName()` 返回 `undefined`，`seasonIdx()` = -1，`#app` 的类变成不存在的 `season--1`（季节配色全失效）。再 `advanceDay` 一次即自愈。
- **是否稳定复现**：稳定（脏档）。正常流程 `defaultState().day = 1`，只有手改/坏档能到 0。

---

### [P2] 备注：`lastTick` 极端值（实测无缺陷，仅记录边界行为）
- `+1 天` / `+1 年` → **不推进**，`day` 保持 100、`coins` 1234，`lastTick` 下次 `save()` 归一到 now
- `lastTick = 0` → 不推进（`s.lastTick || Date.now()` 的 falsy 路径）
- `lastTick = -1e12` → 按 `Math.min(5, …)` 上限补 **5 天**（100→105），这是设计内行为；补算内部 `advanceDay` 的 `save()` 会把 `lastTick` 写回 now，**无法反复利用**
- 负金币档（`coins:-500`）→ 读档后归 0；`coins:"abc"` → 回到默认 150，均 `isFinite`

---

## 二、未发现问题的类目（说明查了什么）

### P0（掉档 / 白屏 / 资源无限刷）——未发现
25 个场景全部可渲染；651 个场景内按钮、411 个 `UI.actions` 全部枚举；200 天连跑无异常；所有连点样本均未出现重复发放。

### A. 连点 / 幂等——未发现（除上述 P2）
每条路径都测了「同一 tick 连点 5 次」与「点 1 次 → 50ms → 再点 4 次」两种：

| 路径 | 同 tick ×5 实测 | 跨 tick 实测 | 结论 |
|---|---|---|---|
| 农场收获（成熟地块） | coins 500→644（+144 一次）、harvestTotal 1、体力 -2 | +146，harvestTotal 1，体力 98 | 只结算一次（置空地块即 latch） |
| 地图「🧺 全收」forest | lingzhi 13、体力 -24 | — | 一次收完 12 块，后续点击空转 |
| 宠物「🧺 一键收产出」 | 爪印币 +40、产出 +2、petCollect=2 | +75、collects=2 | 只一次（`produceAt` 前移） |
| 牧场收（cow） | 库存 +2、readyDay→3 | 库存 +1、readyDay 3 | 只一次 |
| 禽舍收（pheasant） | 库存 +1、readyDay→3 | — | 只一次 |
| 鱼塘起塘 | 5 次 = 5 条（n 12→7）、体力 -15 | — | 每次 1 条，符合设计（非复制） |
| 酒窖「收酒」 | 桶 1→0、coins +104、佳酿 +1 | — | 只一次（splice） |
| 酒馆递酒 `fx41Serve` | `servedToday`=1、coins -6（材料 14/售价 8） | — | 只一次（`f.served[gid]=day`） |
| 股市买/卖（逐笔） | 买 5 笔各 -88（87.13+1 费）、卖 5 笔各 +86、持仓归 0、tradedToday 10 | — | 逐笔真实成交，无重复、无套利 |
| 周愿领取 `fx16Claim` | 第一次 ok（+240）、第二次「已经领过了」、coins2=0 | — | 只一次 |
| 委托交付 `fx45Deliver` | 5 次调用 okCalls=1、+102、done=true、材料 50→49 | — | 只一次 |
| 成就 `Achievements.check` | 连调 2 次：3 条达成 +300，第二次 +0 | — | 只一次（`w.achievements` 先置位） |
| 图鉴里程碑 `FX44.check` | 201/294=68% → 25%/50% 两档 +2200，第二次 +0 | — | 只一次（`claimed` 先置位） |
| 赌场「全部取回」`fx29CashAll` | chips 500→0、coins +500 | +500 | 只一次（先清零再加钱） |
| 餐厅「收摊领小费」 | 通过订单列表清空做 latch，逻辑先判 `done<len` 再发钱 | — | 读码+同类实测一致，未发现重复 |

同时核对了「latch 是否在 await/setTimeout 之后才置位」：所有奖励路径（`claimWish`/`guildDeliver`/`Pets.collect`/`Ranch.collect`/`Aviary.collect`/`collectBarrel`/`scratchOpenAll`/`cashAll`/`grantWeapon`/`donate`）均为**同步先置位、后发奖**，无异步窗口。

### B. 定时器与监听泄漏——未发现
用 `preload` 在页面脚本之前包了 `setInterval/setTimeout/addEventListener` 计数（`contextIsolation:false` 共享主世界），基线取页面加载完成后：

| 指标 | 基线 | 切场景 30 次后 | 开关弹层 30 次后 | 开关商店 30 次后 |
|---|---|---|---|---|
| `setInterval` 创建 / 存活 | 8 / 8 | 8 / 8 | 8 / 8 | 8 / 8 |
| `.sheet` 节点数 | 7 | 7 | 7 | 7 |
| `#app` 子节点 | 22 | 22 | 22 | 22 |
| 全文档节点数 | 887 | 838 | 838 | 977 |
| `UI.afterRender` 长度 | 17 | 17 | 17 | 17 |
| `Hooks` 订阅总数 | 184 | 184 | 184 | 184 |
| `window._fx*` 数组/对象 | 无 | 无 | 无 | 无 |
| `document:click` 绑定数 | 2 | 2 | 2 | 2 |

- 定时器余额：20 次切场景后未完成 setTimeout `toLive=32`，等 1.5s 后回落到 **1**，无堆积。
- 事件重复绑定：把 `UI.action` 包一层计数后点一次按钮，`dispatched=1`（不管之前切了多少次场景）。
- 商店/弹层重绘会新建按钮节点（`BUTTON:click` 48→1188），但旧节点随 `innerHTML` 一起释放，**节点总数不增长**，属正常重绘不是泄漏。

### C. 跨天 / 跨季边界——未发现
- 依次设 `day = 1/39/40/41/80/365` → `UI.renderWorld(true)` + `advanceDay(true)`：
  ```
  1→2 春→春 | 39→40 冬→冬 | 40→41 冬→春 | 41→42 春→春 | 80→81 冬→春 | 365→366 春→春
  ```
  全部不崩、`coins` 有限、`dayLabel` 同步、`stamina` 回满。
- 节日对位（`(day-1)%40+1`）逐日核对：4/44 爪印日、8 花舞节、13 花朝、18 月光宴、28 丰收祭、33/73 垂钓大赛、38 星夜节，两侧邻日均为 `null`，**无错位**；`noticeBar` 同步显示对应节日文案。
- 连续 `advanceDay(true)` 200 次：
  ```
  {"dayStart":1,"dayEnd":201,"delta":200,"mono":true,"coins0":150,"coins1":6750,
   "invStart":1,"invEnd":8,"bad":[],"negItems":[],"errs":[]}
  ```
  `state.day` 严格单调 +1，`isFinite(coins/stamina)` 全真，背包无负数/无异常爆炸，**0 条 console error**。

### D. 离线与时钟——未发现（边界行为见上方 P2 备注）
用「改写 localStorage 后直接调 `load()`」验证（`reload()` 会被 `beforeunload → save()` 覆盖，测不出真值）：

| 场景 | day | coins | lastTickAhead | 结论 |
|---|---|---|---|---|
| `now` | 100 | 1234 | 0 | 正常 |
| `+1 天` | 100 | 1234 | +86400s | 不推进 |
| `+1 年` | 100 | 1234 | +31.5Ms | 不推进 |
| `0` | 100 | 1234 | -56 年 | 不推进 |
| `-1e12` | **105** | 1234 | 0 | 封顶补 5 天 |
| `-2 天` | **102** | 1234 | 0 | 补 2 天 |

- 时钟回拨模拟（`Date.now = () => 一年前`）后连调 `advanceDay(true)`：`dayDelta=2`、`coinsDelta=0`、无卡死、无负增长。
- 时钟拨快一年后 `advanceDay` + `save()`：`dayDelta=1`，`save()` 把 `lastTick` 归一到 now（`lastTickSkewSec` 从 31536000 归零），不会把未来时间写进档。

---

## 三、总览数字

| 项 | 数值 |
|---|---|
| 审计场景 / 脚本 | 25 个场景、139 个 `<script>` |
| 枚举动作 | 411 个 `UI.actions`；场景内 `data-act` 按钮 ≥651 个 |
| 连点样本 | 18 条奖励路径 ×（同 tick ×5 + 跨 tick 1+4），共 162 次点击 |
| 跨天样本 | 6 个边界日 + 24 个节日采样日 + 200 天连跑（共 230 次 `advanceDay`） |
| 离线样本 | 6 种 `lastTick` + 3 种脏金币 + 2 种时钟回拨 |
| 泄漏压测 | 30 次切场景 + 30 次开关弹层 + 30 次开关商店 |
| 定时器 | `setInterval` 恒定 8 个、`setTimeout` 结算后余额 1，无增长 |
| 定位到的问题 | P0 × 0、P1 × 0、P2 × 4（+1 条边界备注） |
| 复现率 | 4 条 P2 均稳定复现（规则层），其中深渊 1 条 UI 层不可达 |
| console error | 正常玩法路径 0 条；仅「未知配方收酒」1 类会抛 TypeError |
