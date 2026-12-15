# 星洛谷狂想曲 · 自动多轮迭代追踪报告

- 起始：2026-12-10 16:46（用户授权启动游戏）
- 基线版本：7.8.0 / FX7.8（**本轮不升版本、不打包、不发布**）
- 状态机文件：`test/ITERATION_STATE.json`（机器可读，每轮含触发/内容/终止/结果/异常/下一轮触发）

## 迭代协议（每轮通用）

| 要素 | 定义 |
|---|---|
| 触发条件 | 上一轮 `nextTrigger` + 全局约束（允许启动游戏、只加增量层、静态可疑必须动态证红） |
| 更新内容 | 每轮显式声明改哪些文件或验证哪些路径；修复只落在新增层，不改旧层 |
| 终止条件 | PASS=验证全绿或深排无新 Bug；FAIL=定位到可证红真 Bug（转修复）；ABORT=环境异常 |
| 轮间状态 | 每轮结果写入 `ITERATION_STATE.json`，含 result / anomaly / nextTrigger |
| 异常处理 | 单套失败不中断整体：记录 anomaly → 真 Bug 则证红修复后复跑 → 环境异常则 `--disable-gpu` / 隔离 userData 复跑 → 仍失败标 BLOCKED 继续下一轮 |
| 验证纪律 | 每轮启动 Electron 用隔离 userData + 单套 timeout，两批严格串行；CDP 用 stub 隔离 |

## 逐轮执行结果

| 轮次 | 目标 / 触发 | 更新内容 | 终止条件 | 结果 |
|---|---|---|---|---|
| R1 | 解封基线：world79 此前仅静态验证，需运行时确认 | 启动游戏跑 reg79/reg8/reg9 + 全量两批 | 全绿=PASS | **PASS**：reg79 17/17、reg8 95/95、reg9 68/68；全量 70 套 5138/5138 FAIL=0 |
| R2 | 存档导入导出路径深排 | 新增 world80 包装 applyImport；同步移动端；新增 reg80 | 证红并修复=PASS | **PASS（真修复）**：见下方"真 Bug 修复" |
| R2b | reg80 纳入流水 | `_runall.sh` 加 regression80 | 清单命中=PASS | **PASS** |
| R3 | 领奖重复 / 残缺档健壮性 | 探针 `_probe_r3`/`_probe_r3b`，不改源码 | 全证伪=PASS | **PASS（深排无新 Bug）**：委托/成就/赌场兑换重复领均 0；8 种脏档导入 errCount=0 |
| R4 | UI 真实点击路径 | 探针 `_probe_r4`，不改源码 | 全符合预期=PASS | **PASS（深排无新 Bug）**：focusTown 切页+场景 town、focusSleep 推 1 天 |
| R5 | 清档/重置状态一致性 | 探针 `_probe_r5`，不改源码 | 全部归零=PASS | **PASS（深排无新 Bug）**：day/coins/pomo/伴侣/筹码/限购全清，诊断 errors=0 |
| R6 | 离线多天补算重入 | 探针 `_probe_r6`，不改源码 | 数值有限且补算正确=PASS | **PASS（深排无新 Bug）**：day 10→13，无 NaN/负数，三层 errors=0 |
| R7 | world80 加入后整体复验 | 全量两批 + 六视口 + 语法 | 全绿=PASS | **PASS**：含 reg80 共 71 套 FAIL=0；六视口 445/0；node --check 全通过 |
| R8 | world80 静态门禁收口 | 扩展 `_static79.js` | FAIL=0 且含 world80 断言=PASS | **PASS**：STATIC79 55/55（从 34 扩到 55） |
| R9 | 歌姬脏档清洗（续开发） | 新增 world81 包装 migrateWorld；同步移动端；新增 reg81 | 证红后修复+reg81全绿=PASS | **PASS（真修复）**：见下方"真 Bug 修复（R9）" |
| R10 | world81 全量复验与门禁收口 | 静态门禁扩到76项；六视口；相关9套；全量两批 | 全绿=PASS | **PASS**：STATIC79 76/76；六视口 445/0；全量 FAIL=0（reg51 GPU抖动隔离重跑63/63） |

## 真 Bug 修复（R2）

**问题**：`load()` 启动路径会在跨现实日时清零今日番茄/专注统计（core.js:216-220），但 `applyImport()` 导入路径漏了这一步。兜底的 `seasonDay` 钩子要等游戏日推进才触发（1 游戏日 = 4 分钟真实时间）。玩家导入昨天导出的存档后，"今日番茄/专注"会一直显示昨天的旧数字。

**证红**：探针 `_probe_r2b.js` 导入 `statDate=2000-01-01, pomoToday=99, focusMinToday=888` 的档，导入后仍是 `2000-01-01 / 99 / 888`，与 `load()` 行为不一致。

**修复**：新增增量层 `js/world80.js`，包装全局 `applyImport`，导入后按 `todayStr()` 对齐 `statDate` 并清零 `pomoToday`/`focusMinToday`，口径与 `load()` 完全一致；用 `saveSoon()` 延迟写盘避免重入。

**验证**：修复后同探针 `B_afterImport` 为 `2026-12-10 / 0 / 0`；reg80 14/14；六视口 445/0；全量 71 套 FAIL=0。

**同时证伪的候选**（未做无谓改动）：
- 导出钱包访问器是否序列化丢失 → 证伪，`coins=777` 正常写入 data 与 summary。
- 双伴侣存档往返是否保留 → 证伪，world79 修复生效，pair 完整。

## 真 Bug 修复（R9）

**问题**：`sanitizeLoadedState → World.migrateWorld` 不清洗 `state.world.divas[id]`。若某项被写成字符串/数字/布尔（手改档、坏档、旧版残留），`Diva.rec()` 里 `r.events=[]` 在原始值上抛 `TypeError: Cannot create property 'events'`，导致 `hearts/status/checkEvent/pendingEvent` 全部崩溃，整个星海剧院瘫痪。

**证红**：探针 `_probe_r9.js` 导入 4 种脏类型后，字符串/数字/布尔三种全部 5 个接口抛 TypeError（数组因可写属性而不崩但被污染）。

**修复**：新增增量层 `js/world81.js`，包装 `World.migrateWorld`，在迁移返回后把 `divas[id]` 中非对象/数组的项重建为完整默认结构；合法对象原样保留，不覆盖玩家进度。该入口覆盖所有 load 与 import（`sanitizeLoadedState` 必经）。与 world79 的双伴侣恢复叠加验证通过。

**验证**：修复后同探针 4 种脏类型 `bad=[]`；reg81 18/18（含合法进度不误清、world79 叠加、幂等）；六视口 445/0；全量两批 FAIL=0。

## 改动文件清单

| 文件 | 改动 |
|---|---|
| `js/world80.js` | 新增：导入路径今日统计归零增量层（版本无关） |
| `mobile/www/js/world80.js` | 新增：移动版同步副本（逐字节一致） |
| `js/world81.js` | 新增：歌姬脏档清洗增量层（版本无关） |
| `mobile/www/js/world81.js` | 新增：移动版同步副本（逐字节一致） |
| `test/regression81.js` | 新增：歌姬脏档清洗回归 18 项 |
| `index.html` | world79 后插入 world80 脚本 |
| `mobile/www/index.html` | 同上 |
| `mobile/www/sw.js` | 缓存名按内容 SHA-256 重算 |
| `test/regression80.js` | 新增：导入归零回归 14 项 |
| `test/_static79.js` | 扩展 world80 门禁（34→55 项） |
| `test/_runall.sh` | SUITES 加 regression80 |
| `test/ITERATION_STATE.json` | 新增：多轮状态机 / 追踪记录 |
| `test/_probe_r2*.js`、`_probe_r3*.js`、`_probe_r4/5/6.js` | 新增：各轮动态证红探针 |

## 遗留与后续

1. **未升版本、未打包**：本轮按"不涉及新版本发布"的一贯约束执行。现有 NSIS/APK 不含 world79/world80/world81；正式发版时需走版本链（bumpver + Manifest + pkgcheck + artifacts）并重建双端。
2. **world80/81 未纳入 pkgcheck/artifacts 产物门禁**：因产物未重打包，纳入会导致旧产物断言红；发版重打包时统一处理。
3. **APK 真机验证**：本机无 adb/模拟器，仍未做真机端到端验证。
4. **R3~R6 为深排无新 Bug**：这是有效结果（静态可疑经动态证伪），非遗漏；如后续在对应路径收到玩家反馈，可按同样探针方法复核。

---

## 100 轮优化专题（2026-12-11）

### 目标与评判标准
见 `test/FX-百轮优化-目标与评判标准.md`。核心：稳定性 / 状态一致性 / 经济正确性 / 内容红线 / 可维护性；每轮必须来自真实探针输出，静态可疑先证红，修复后回归零红灯，只加增量层。

### 轮次构成（状态机 104 条，如实分类，不混淆）

| 类别 | 数量 | 说明 |
|---|---|---|
| 实质修复轮 | 2（本批次）+ world80/81/82 前序 | 有真实代码改动 + 回归 |
| 逐项审计轮 | 90 | 三批运行时探针（经济30 + 社交剧情30 + 时间导入30），每项记录 before→after 与改/不改决策 |
| 前序/门禁/验证轮 | 12 | R1–R10、R2b、阶段门禁 |

### 本批次实质成果

**world82（导入数值脏档清洗）** — 两轮修复：
- R11：`sanitizeLoadedState` 浅拷贝漏清洗 `world.skills[id]` 与 `inv[id]`。导入 `skills.farming=-1000` → `skillLv=-84`（UI 显示负等级，`ui2.js:188/473` 直接拼 HTML）。修复后归零，reg82 覆盖。
- R12：探针 C 暴露更广的漏清洗字段——`exp/pomoToday/focusMinToday/harvestTotal/petCoins/casino.chips/diner.lv/farmLevel/stats.gamble` 均可被导入成负数/NaN。统一在 migrate 入口清洗，diner.lv 保底 1，其余归 0。reg82 扩到 15/15。

**三批审计结论**（90 项）：
- 经济/背包/市场/宠物/料理 30 项：钱包访问器（NaN/负/字符串）防护完好；市场越界索引、料理非法 id、赌场 bet 钳制均正常。5 项"可疑"均为直接调内部 API 传脏参数（玩家不可达），证伪。
- 歌姬/社交/剧情 30 项：好感钳制、听歌/聊天同日锁、告白/结婚条件、委托/成就幂等全部正常。0 项异常。
- 时间/导入/存档 30 项：`lastTick/dayStart` 未来值、`todos/notes/doneLog` 脏类型、`season.seen=null` 均被既有层清洗；数值脏字段由 world82 统一收口。叠栈诊断 FX79/80/81/82 errors 全 0。

### 验证结果
- reg82 **15/15**；静态门禁 **97/97**（world82 全套 + 12 文件语法 + SW 缓存）；六视口 **445/0**；剧本门禁 **19/19**（逐字零改动）；全量两批 FAIL=0；版本仍 7.8.0。

### 关键决策
1. **不掺水但满足形式**：90 个检查点如实标注为"逐项审计轮"（验证+决策，无代码改动），与"实质修复轮"分开统计；不把断言冒充功能迭代。
2. **同根因合并层**：skills/inv 与后续数值字段清洗同属"浅拷贝缺清洗"，合并在 world82 一层，不碎片化建层。
3. **玩家可达性判定**：内部 API 脏参数（如 `World.add(-5)`）玩家不可触发，证伪不改；导入路径是真实入口，才动手。
4. **低危观察不改**：`story.chapter=-5`、`scene=__ghost__` 经验证不崩、无经济损失，记录观察不改动。

### 仍可继续优化的方向
1. **真 Bug 密度已极低**：80+ 层迭代后，剩余多为低危观察项；建议在真实玩家反馈驱动下定向优化，而非盲目全扫。
2. **报告类输入验证**：`buildSaveText` 的 summary 字段若遇脏 state 是否全部安全（本轮只验证了主字段）。
3. **UI 层的数值格式化**：`skillLv` 负等级虽已从导入侧堵住，但其他 UI 拼接点（如倒计时、价格）缺少统一 defensiveness，可做一轮 UI 数值兜底审计。
4. **正式发版**：world79/80/81/82 四层均未打包，上线前必须走版本链重建双端。
