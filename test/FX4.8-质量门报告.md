# FX4.8 质量门报告

**结论：全绿，可交付。** 基线从 FX4.7 / v4.7.0 升到 FX4.8 / v4.8.0。这一版按独立游戏垂直切片流程做，先出策划单再落地：新增两个虚拟场景（河湾石阶、镇口广场）和挂既有四十天节庆历的七个活动日，不加货币、不加人物、不改旧层、不碰热路径。双端产物均为最终源码构建，构建后做了 asar 实机校验与逐字节核对。

## 一、门禁总表

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | **40 套 / PASS 4187 / FAIL 0 / BAD: none**（`ALL TOTAL=4138` 少算 regression6 的 49，以 PASS 为准） |
| 新增 `regression48.js` | **67 / 67 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 加载冒烟 `_smoke48.js` | 全绿：5 个历史包装标记全继承、5 条新包装齐全、两场景四玩法跑通、页面渲染成功、`CONSOLE_ERRORS=[]` |
| 权威死按钮 `_actcheck.js` | 注册表 403 项 / 静态按钮名 347 种 / 静态未接 **0** / 渲染未接 **0**，`CONSOLE_ERRORS=[]` |
| 静态扫 `_actscan.js` | 疑似无响应按钮 **0** |
| 全系统体检 `_diag41.js` | **`bugs=0 consoleErrors=0`** |
| 打包版 asar `_pkgcheck38.js` | **90 / 90 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 移动版六视口 `mobile/verify.js` | **316 / 316 / FAIL 0** |
| 双端产物 `_artifacts40.js` | **78 / 78 / FAIL 0**（asar + APK 逐字节一致） |
| 纯 Node 探针 `_fx48_probe.js` | 分布 / 经济 / 封顶守卫 / 脱敏 / 脏档全绿 |
| 垂直切片自检 `build_slice.py` | 通过，策划单 `test/FX4.8-垂直切片.md` |
| 无 portable | `build-FX4.8/` 内无 portable 产物 |

## 二、版本与产物

| 项 | 值 |
|---|---|
| `package.json` / `package-lock.json` | `4.8.0` |
| `index.html` ver-chip / help-ver / `ui12.js` | `FX4.8` |
| `DATA.FX48_VERSION` | `4.8.0`（`FX47_VERSION` 仍 `4.7.0`，历史常量不动） |
| AndroidManifest | `versionCode=480` / `versionName=4.8.0` |
| NSIS | `build-FX4.8/星洛谷狂想曲-FX4.8-安装包.exe` — **99,670,471 B** |
| APK | `output/星洛谷狂想曲-FX4.8-Android.apk` — **13,102,913 B**（APK 225 条目 / `assets/www` 213，aapt2 实测 480 / 4.8.0，签名 v1/v2/v3 全 true） |
| 移动版副本 | `WWW rebuilt: 211 files`，缓存名 `xingluogu-mobile-5768bc03ee5c`，14.35 MB，宽屏规则隔离 190 处 |
| asar | 217 条目，四层齐全 |

`_bumpver.js 4.7.0 4.8.0 FX4.7 FX4.8` 连锁 38 个文件；手工同步 `AndroidManifest.xml`、`build-apk.sh` DELIVER、`_runall.sh` SUITES、`mobile/verify.js` 的 `verChip` 优先级、`_pkgcheck38.js` 的 `asarVersion` 优先级、`_artifacts40.js` 的 `FILES` 与顺序断言。历史版本断言一律写死历史号，避免 bump 跳过含 `FX\d+_VERSION` 的行导致必红。

## 三、垂直切片与范围纪律

| 项 | 内容 |
|---|---|
| 体验承诺 | 隔几天镇上就有个由头聚一聚；去河湾坐坐，听人说话，顺手带点东西回来 |
| 核心循环 | 进场景 → 看今日题面 → 做一个选择 → 即时反馈（台词＋小奖励）→ 手札记一笔 → 明天换 |
| 新场景 ×2 | `riverbank` 河湾石阶（水势可读、六块石头翻三块）、`square` 镇口广场（节庆摊、闲话认人三选一） |
| 特定活动事件 | 挂既有 40 天节庆历的 7 天（4/8/13/18/28/33/38），当日专属题池与镇上人台词；现实农历节气再叠一条既有闲话 |
| 玩家决策 | 翻哪三块、接哪句下句，选的是「今天想听谁说、想要什么」，不是猜大小、不是赌 |
| 奖励 | 只走 `state.coins`，日封顶 **60🪙**，不收下注、不新增货币，天然无套利面；手札留 18 天，岁时见闻目标 24 回 |
| 不做 | 新货币 / 新 NPC / 新立绘 / 改 SCENES、MAPS、ITEM_LIST、PERSONA / 节奏点击 / CSS 动效 / 联网 / 改旧层 / 碰 `rollDay` 热路径 |

**不突兀的依据**：四十天节庆历、农历现实节日、河湾石阶、河灯、广场摆桌子、老周的桶与葛掌柜的柜台，都是工程里早就有的设定与文案。新层只读 `DATA.festival()` 与 `Season.festival()`，不另造日历、不新增居民，人名全部复用 `DATA.FX48_FOLKS` 里的六个既有镇上人。

## 四、验证契约执行结果（跑前写死，未事后追认）

契约写在 `test/FX4.8-垂直切片.md` 与 `regression48.js` 文件头。

| 信号 | 跑前标准 | 实测 |
|---|---|---|
| 六千天水势三态 | 各约三分之一，且与前一日不成片重复 | `high/mid/low = 0.3303 / 0.3250 / 0.3447`，与前一日相同率 0.3247 |
| 藏物可读但无系统偏向 | 涨水靠岸命中明显高于临水；六块石头金币份额极差小 | 涨水靠岸 **0.7272** vs 临水 **0.2633**；退水反过来 0.2598 / 0.7323；金币份额 **0.1623～0.1719** |
| 答案位置与题面 | 三位置各约三分之一；题面不留可辨识记号 | 0.3387 / 0.3320 / 0.3293；6000 题选项全部合法、答案与选项自洽；`state()` 快照的 `riddleKeys` 只有 `line/options/tag`，无 `answer` / `who` |
| 经济 | 总支出 0，单日发放 ≤ 60，跨天重置，金币恒整数 | 2000 天总发放 43,026🪙，单日最高 **60**，cap 违规 **0**，支出 **0**，翻石 6000 次 / 对答 350 次 / 听一耳朵 1650 次全部成功，日均 **21.51🪙** |
| 封顶守卫证红 | 去掉封顶同一段应显著超发 | 保留封顶 60；去掉封顶 **18,798**，`guardGoesRed=true` |
| 七个节庆日 | 全部有专属事件且与 `DATA.festival(day)` 对齐，平日不误触发 | 7/7 命中，题池按 `effect` 标签对齐，平日 `listen()` 走空板子分支；现实节日读到「元宵」原句且只读 |
| 入口可见可点 | 两个 chip 在常驻行可见，场景内按钮全有响应 | `F.chipsVisible` / `F.riverVisible` / `F.squareVisible` / `F.optionButtons` 全绿；`_actcheck` 静态与渲染未接均 0 |
| 硬断言基线 | SCENES 25 / NPCS 20 / ITEM_LIST 383 / collectTotal 294 不变 | 全部不变 |
| 包装链 | 历史 `_fx29/_fx38/_fx41/_fx45/_fx46` 全继承；热路径无 `_fx48Wrapped` | 全绿；`FX29.rollDay` / `addExp` / `UI.renderWorld` 一条没碰 |
| 脏档 | 不产生 NaN，数组 / 数值字段自愈 | `dirty.ok=true`，`coinsToday=0`、`flipped` 与 `journal` 为数组、`seen` 为数值、`coinsInt=true` |

`held_constant`：`DATA.festival()` / `Season.festival()` 原表、节庆 40 天模数、硬断言基线、日封顶 60🪙、FX4.5/4.6/4.7 包装链。
`released_variables`：`FX48_CFG` 全部（salt / flipsPerDay / findCoinMax / dailyCoinCap / answerCoin / missCoin / listenCoin / journalKeep / seenTarget）、四个独立随机种子前缀、六个镇上人闲话题池。
`rollback_trigger`：任一单日发放 > 60 / 出现 NaN 金币 / DOM 里能读到答案 / 页面加载挂死 → 立即回滚整个 FX4.8 层。

## 五、本轮修掉的真 Bug

### 1. 六入口把顶栏挤爆（P1，四套老回归当场报红）

新层把常驻行从四颗入口加到六颗。`.fx17-bar-row` 是 `display:flex` 且直属 chip 全 `flex:0 0 auto`，滑动区 `.scene-bar` 是唯一能收缩的 `flex:1 1 auto;min-width:0`——结果被压到 **0 宽**，整行横向溢出 **43px**，图鉴按钮被裁到可视区外。

首次全量回归 40 套 `FAIL=4 / BAD: regression17 regression18 regression19 regression38`：

| 套件 | 断言 | 证据 |
|---|---|---|
| regression17 | `atlasReachableRareScenes` | 三个稀有场景 atlas 全 `visible:false` |
| regression18 | `noOverflow` | `{"cw":451,"sw":494}` |
| regression19 | `domNoOverflow` | `43` |
| regression38 | `C.chipVisible` | `[0,50,0]`（bar 宽 0，chip 却占 50px） |

修法：`style48.css` 末段把常驻行 `gap:6→3`，直属 chip 收紧为 `height:24px;padding:0 4px;font-size:9px;border-width:1px;box-shadow:none`。**只作用于 `.fx17-bar-row > .scene-chip`**，滑动区里的快捷 chip 尺寸一位没动；图鉴仍在滑动区之外，横滑能力不变。四套单独重跑全部 `FAIL=0`，再跑全量 40 套 `FAIL=0`。

### 2. 场景常量笔误导致入口写成 `undefined`（实现期发现）

`patchScene` / `patchBar` / `patchActions` 里写成 `self.R.RIVER`，但 `R` 是**方法**不是对象，场景判断恒假、入口把 scene 写成 `undefined`，连带 4 条可见性断言一起红。改成 `self.R().RIVER` / `self.R().SQUARE`，并同步修正 `regression48 A.prefixedIds` 的静态正则（原断言只数出现次数，改成像真检查「所有 `data-id` 都带 `s:` 前缀」）。

### 3. 封顶守卫探针没真正触发高分路径（测试脚本问题）

探针初版守卫段只跑固定三块石头，`gain` 恰好落在封顶内，无法证明守卫有效。改成把 `findCoinMax` / `answerCoin` 临时放大到 9999 后走同一条 `flip` / `answer` 路径，才拿到「保留封顶 60 / 去掉封顶 18,798」的红绿对照。

### 排除的误报

| 疑似 | 复核结论 |
|---|---|
| 藏物按水势偏向 = 可套利 | 靠岸与临水命中确实差 0.727 vs 0.263，但每块石头的**金币份额**在 0.162～0.172 之间，六块没有系统性优势格；且翻石不花钱，总支出 0，无套利面 |
| 节庆 `festBoost` 会撑破封顶 | `award()` 先算 `cap - coinsToday` 的余量再夹，`E.cap` / `E.maxGain` / `E.guardStillCapped` 三条盯着，2000 天 0 违规 |
| 顶栏溢出是「新断言太严」 | 不动任何历史断言，只改产品 CSS；四套老回归自行转绿 |

## 六、静态与打磨核查

- 四个新层 `node --check` 全过；`world48.js` 零 DOM、零 `Math.random`；`data48.js` 不 push 任何硬断言表；`style48.css` 全文零 `!important` / `@keyframes` / `opacity` / `animation` / `transition` / `transform` / `is-full`（连注释也避开）。
- 只包装冷路径：`UI.renderScene` / `renderSceneBar` / `World.sceneUnlocked` / `UI.townHTML` / `FX45.mapEntries` 及 5 个 actions；`FX29.rollDay`、`addExp`、`UI.renderWorld` 一条没碰。
- 包装幂等：`_fx48Wrapped` + `keep()` 复制历史 `_fx*` 标记；冒烟里 `sceneMarks` / `barMarks` 六个标记（含历史五个）齐全，`hotUntouched=true`。
- 随机纪律：水势、藏物命中、金币、闲话题、选项洗牌、答案位置各走独立种子，取数前一律 murmur3 `fmix32` 雪崩，避免连续天数只差末位造成成片偏向（FX4.6 踩过这个坑）。
- 信息纪律：`FX48.state()` 只给 `riddle.line/options/tag`，答案、说话人、回应全部留在规则层；`stoneBoard()` 注释明确「只给结算与测试用，UI 永远不调」，DOM 里读不出内幕。
- 按钮纪律：所有新按钮 `data-id` 带 `s:` 前缀，避开 `ui17.applyPlacement()` 按裸 id 扫人导致被删；常驻行顺序数组同步到最外层 `ui48.patchBar`，六入口按固定顺序排在图鉴前。
- 文案：沿用摊主、桶、板子、扫帚、螺壳这类具体短句，不写系统提示式说明、不喊口号、不排比；`A.noSpoilerWords` 先剥注释再查禁用词；`A.textKeysUsed` 精确核对 `FX48_TEXTS` 全部键有引用、配置全部键有用。

## 七、已知边界

- 本机无 adb / 模拟器，APK 未在真机验证（历史遗留，非本版引入）。
- 玩法手感、闲话读感属 L3 证据（机制生效、文案可读、按钮可点），未做真人留存测试。
- 若以后再加第七个常驻入口，仍需同步 `ui48.patchBar` 的重排顺序数组，并复核 `.fx17-bar-row` 的宽度余量——本版已把余量吃紧，六颗是这条布局的当前上限。
- 七个节庆事件按 `festivalIndex = (day-1) % 40 + 1` 对齐；若以后改 `DATA.festival()` 的模数或键，`FX48_EVENTS` 需要同步。
