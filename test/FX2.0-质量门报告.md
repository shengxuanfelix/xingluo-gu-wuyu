# 《星洛谷狂想曲》FX2.0 补丁增量 质量门报告

- 编制：严守真（quality-lead）
- 项目真实工程：`D:\WorkBuddy\farm-pet`
- 阶段：**集成前**（T6/T7/T8 并行开发中，index.html 尚未挂载 FX2.0 新文件）
- 交付物：`test/regression21.js`、`test/FX2.0-质量门报告.md`（仅此两个文件）
- 门控性质：**建议性（advisory）**。判定由质量侧给出，最终放行由用户/主理人决定；发布签字须人工审批。

---

## 一、基线复核（FX2.0 / v2.0.0，15 套回归）

启动方式与现有体系一致：Electron `BrowserWindow({show:false})` + 独立 `partition` + `loadFile(index.html)` → 页面内 `executeJavaScript` 断言。

| # | 套件 | PASS | FAIL | 总数 | 控制台 | 退出码 |
|---|------|------|------|------|--------|--------|
| 1 | `regression.js` | 67 | 0 | 67 | `TEST_ERRS=[]` / `CONSOLE_ERRORS=[]` | 0 |
| 2 | `regression6.js` | 49 | 0 | 49 | `PAGE ERRORS none` | 0 |
| 3 | `regression7.js` | 83 | 0 | 83 | `CONSOLE_ERRORS=0` | 0 |
| 4 | `regression8.js` | 94 | 0 | 94 | `CONSOLE_ERRORS=0` | 0 |
| 5 | `regression9.js` | 67 | 0 | 67 | `CONSOLE_ERRORS=0` | 0 |
| 6 | `regression10.js` | 46 | 0 | 46 | `CONSOLE_ERRORS=0` | 0 |
| 7 | `regression11.js` | 44 | 0 | 44 | `CONSOLE_ERRORS=0` | 0 |
| 8 | `regression12.js` | 66 | 0 | 66 | `CONSOLE_ERRORS=0` | 0 |
| 9 | `regression13.js` | 128 | 0 | 128 | `CONSOLE_ERRORS=0` | 0 |
| 10 | `regression15.js` | 157 | 0 | 157 | `CONSOLE_ERRORS=0` | 0 |
| 11 | `regression16.js` | 81 | 0 | 81 | `CONSOLE_ERRORS=0` | 0 |
| 12 | `regression17.js` | 57 | 0 | 57 | `CONSOLE_ERRORS=0` | 0 |
| 13 | `regression18.js` | 104 | 0 | 104 | `CONSOLE_ERRORS=0` | 0 |
| 14 | `regression19.js` | 103 | 0 | 103 | 未输出该行（exit 0） | 0 |
| 15 | `regression20.js` | 26 | 0 | 26 | 未输出该行（exit 0） | 0 |
| | **合计** | **1172** | **0** | **1172** | **全部 0** | **全 0** |

**判定：PASS。** FX2.0 基线仍为 **1172 项全过、0 失败、0 控制台错误**，与任务书给定基线一字不差；无既有失败项，未改任何源码。

复核同时确认 FX2.0 数量常量（`regression15.js` 集成后 DBG）：
`SCENES=25 / ITEM_LIST=407 / DATA.ITEMS=383 / collectTotal=318 / CROPS=37 / PETS=16 / DIVAS=8 / SONG_TOTAL=33 / SX_GOSSIPS=15`。

另注：`regression15.js` 集成后 157/157 全过，其反跳星红线 `antiStarJump {before:0, after:0, pts:8, calls:5}` 成立（FX1.5 好感度门槛未被本轮破坏）。

---

## 二、FX2.0 新测试清单与断言数

脚本：`test/regression21.js`；`node --check` 通过；独立分区 `reg21`；分组级快照/恢复；全部新对象经 `S()/CALL()` 安全求值。

| 分组 | 覆盖契约 | 已执行断言数 |
|------|----------|--------------|
| A 数据契约 / 内容边界 / 一致性门禁 / 红线 | 四轮定稿 53 项（原 38 项（10 字段 region / EVENTS / RELICS / HOMES / LETTERS / HOME_STORIES / INTIMACY / KEYS / FAREWELL / GUIDE / TEXTS / TEXT_TARGETS + 逐字门 5 项 + 内容边界 5 项）；**本轮新增 11 项**：禁词表对齐 `tools/check_boundary21.js` BANNED、全文歌姬 id 0 命中、`HOME_STORIES` 108 条结构（`at/title/lines/tone`）、`caibao_god` 在 HOMES、HOME_STORIES key ↔ HOMES 一致性 + 显式例外白名单 `['tianyi','miku']`、反向缺失记 CONCERNS、tianyi 9 心剧情走剧院、**红线 `FX21.intimacyAllowed` 村民 true / 8 歌姬 false / 模拟已婚歌姬 married 不触发**；三轮新增 `isDivaId` 行为兜底与歌姬剧情走剧院；四轮新增 `A.divaStoryPlayableAt9Hearts`，用零污染副本构造 9 心验证歌姬剧情可播） | **53** |
| B 深渊第七区 / 功能退化 | 原 20 项；**本轮新增 11 项**：`MapFarm.growStep('abyss')` 不建格子（`w.mapFarm` 真实结构）、`crops:[]` 确认、`MapQuests.current('abyss')` 无主线、**atlas 分组 abyss 只出现一次** + 七地一致性、`MapSys.perkList()` 无 undefined、Lv.18 exp 钩子不发 abyss 解锁 toast、**`a7_maps` 六地旅人成就不受第七区影响**、`FX21_ABYSS_EVENTS(18)` / `RELICS(10)` 确实进节点池/掉落池；三轮新增 lv 双值 / 池规模 50·29 / 四处包装 / 可见 28 户等 15 项） | **46** |
| C NPC 归位与彩蛋隐藏 | `FX21.npcAt(id)` 白天(<1080)返回 where、夜间(≥1080)返回 `'home'`、切回白天恢复；未解锁彩蛋角色在**广场 / 关系 / 图鉴 / 相册 / 社区** HTML 均不出现；解锁后出现在社区且可交互；广场 NPC 卡明显少于全量；三轮新增 `fx21-hidden` 类名实际应用与非 DOM 名字过滤 | **19** |
| D 社区的家与好感门槛 | 原 15 项 + `communityHidesCaibaoGod` + 三轮类名桥接 5 项（`fx21-*` 与 `art21-*` 同时输出、修饰类与内联变量、第七区桥接、`eggExcluded`） | **21** |
| E 写信次日 / 钥匙 / 诀别信 | `UI.actions` 有 fx21 字条入口；写 `w.fx21.letters` 后 `dayStart` 钩子生成次日赴约（消费/resolved/入队三信号）；`Wedding.host` / `divorce` 的 `_fx21Wrapped` 标记与调用不抛；钥匙状态可观测；诀别信进队列/相册；**`saveNotPersisted` 不许落盘**（localStorage 快照还原）+ `dayStart` 监听存在 | **16** |
| F 引导与文案 | 原 12 项；`FX21_TEXT_TARGETS` 收紧为 **18 项 key 全部命中 TEXTS**；新增 `guideNoUIWords` + `oldHintNotRendered`（引用片段不得当显示值） | **14** |
| G 基线不破坏 | 9 个数量常量、`CardBattle.runSelfTest().ok`、`FX15.diagnostics()` / `FX21.diagnostics()`、版本 chip `FX2.0` / `package.json 2.0.0`、11 个全局对象、`petfarm_save_v5`、页面内 `console.error===0`；三轮新增 `UI21` / diagnostics 字段 / 11 个 action / 规模 50·29·35·10·12·8·18 / `replaceText` 回滚 / 第七区渲染共 14 项 | **41** |
| H 视觉与 CSS 纪律（Node 侧静态） | 原 18 项；**本轮新增 7 项**：选择器按逗号拆后逐个判定（对齐 art-director 67/67 基线）、括号平衡、`opacity:` / `transform:` 声明 0、`transition` 最长 ≤500ms、`animation` 仅值 `none` 豁免、`docs/art/FX2.0-视觉规格.md` 关键词；三轮 `!important` 精确白名单 + 3 列全屏规则 + 8 个裸类定义 | **29** |
| Node 侧 | `consoleClean`（渲染进程控制台错误为 0；立绘 404 噪音已白名单） | **1** |
| | **TOTAL** | **240** |

- 断言数 **240 ≥ 110**，达标；三轮净增 44 项（195 → 239），四轮净增 1 项（239 → 240），均为主理人裁决与 engineering-lead T7 交付清单 / 收口补丁要求。详见第十节。
- E 组「不许落盘」实现：每个分组快照备份 `localStorage['petfarm_save_v5']`，`finally` 中还原；`E.saveNotPersisted` 直接断言还原前后一致。使用独立内存 `partition:'reg21'`，本就不触碰 `%APPDATA%` 真实档。
- `Hooks` 只有 `on/fire` 没有 `off`：按 key 切片备份/恢复 `_m`，既移除测试期间临时监听又保留 FX21 自身注册。

### 集成前预跑（验证脚本健壮性，非质量放行依据）

```
node --check test/regression21.js            → SYNTAX_OK
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/electron/dist/electron.exe test/regression21.js
==== RESULT ====
TOTAL=240 PASS=97 FAIL=143
CONCERNS=0 SKIP=0
CONSOLE_ERRORS=0
NOTE=FX2.0 新文件尚未挂载；以上 FAIL 属「待集成后复测」预期项
```

- 脚本**不崩**、无 `EXCEPTION[...]` 项 → `typeof` 保护与 `S()/CALL()` 生效，符合「缺文件 FAIL 但不中断整套测试」。
- 143 项 FAIL 全部为集成前状态：FX2.0 新对象/字段缺失（index.html 未挂载，`MOUNTED` 五项为 false），以及数据源 18 与运行时 9999、类名桥接、运行时规模、包装标记、9 心可播等需挂载后才成立的断言。`!important` 已按裁决改为精确白名单并转为 PASS（第六节）；`style21.css` 的 3 列全屏规则与 8 个裸类定义已由工程侧补齐，**H 组零 FAIL**。
- 97 项 PASS 来自 FX2.0 既有对象（G 组基线、`style21-art.css` / `style20.css` 静态纪律、H 组 29 项 Node 侧静态纪律全部转绿、部分 B/C/D 结构断言）。
- 新增 `MOUNT_ORDER` 诊断行：输出 `data16/data17/core/ui16/world17/ui17/boot/style20/style21/style21-art` 在 index.html 中的索引（`-1` 即未挂载），供主理人核验挂载顺序；**不计入断言**。当前全部新文件为 `-1`。
- 复跑命令：
  `cd "D:/WorkBuddy/farm-pet" && env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/electron/dist/electron.exe test/regression21.js`

---

## 三、门控判定表

| 门控 | 判定 | 说明 / 阻塞项 |
|------|------|---------------|
| **设计评审**（验收标准可测性） | **CONCERNS** | 契约字段已锁定且可测；但 `FX21_GUIDE.shengxuan` 讨教池取法、`FX21.flags.guideInline` 消费点、社区「每家每户」/挡门文案的具体措辞、字条 action 名均未在契约中给死（见第七节）。`style21.css` 两处 `!important` 已按主理人裁决选项 B 书面批准功能性豁免（第六节），不再悬置。不阻塞开发。 |
| **架构评审**（测试隔离 / 可测性） | **PASS** | 独立 `partition:'reg21'`；分组级快照恢复 20 个 world 字段 + `state` 6 项 + `FX21.flags` + `UI.actions` key 集合 + `Hooks._m` 切片 + `localStorage` 存档值；E 组「不许落盘」有独立断言；全部新对象 `typeof` 保护；H 组 Node 侧静态纪律不依赖页面加载；`node --check` 通过；预跑无 EXCEPTION。 |
| **烟雾测试**（核心路径） | **CONCERNS** | FX2.0 基线 15 套 1172 项全过（PASS）；FX2.0 新文件尚未挂载，新脚本 143 项 FAIL 属「待集成后复测」，核心路径尚未可测。挂载后必须重跑并给明确 PASS/FAIL。 |
| **回归** | **CONCERNS** | 新回归脚本已就绪（240 项，≥110 达标），但尚未在集成态跑出全绿；且 `regression7.js:33` 的 `maps6` 必挂（见第四节），须由主理人在集成阶段同步。**放行条件**：T9 集成后重跑 `TOTAL≥240 且 FAIL=0`，同时 15 套旧回归复跑仍 1172 全过。 |
| **发布检查** | **FAIL（阻断）** | 阻塞项：① FX2.0 新文件未挂载、CSS/JS 挂载顺序未核验；② 新回归未跑出全绿；③ 旧回归 `maps6` 等断言未同步；④ 工程侧 `diagnostics()` 双 lv 字段 / `art21-*` 双类名桥接 / 运行时规模等裁决项尚待集成态验证；⑤ 15 套旧回归未在集成态复跑；⑥ 发布签字需人工审批。**建议本阶段不放行。** |

> 说明：以上为建议性门控。`FAIL（阻断）` 是质量侧判定，不阻止主理人按计划推进集成；集成完成后请重新出一次门控报告。

---

## 四、旧回归断言同步清单（主理人执行，quality-lead 未改任何 test/ 文件）

本轮 `DATA.MAPS.length` **6 → 7**。全量扫描 15 套回归后的精确清单：

### 4.1 必改（1 处）

| 文件:行 | 现状 | 建议改成 |
|---------|------|----------|
| `test/regression7.js:33` | `ok('maps6', DATA.MAPS.length === 6 && ['forest','valley','prairie','island','snow','desert'].every(id => !!DATA.mapById(id)));` | `DATA.MAPS.length === 7 && ['forest','valley','prairie','island','snow','desert','abyss'].every(id => !!DATA.mapById(id))`（断言名建议同步改 `maps7`） |

### 4.2 高风险，集成后须核实/同步（3 处）

| 文件:行 | 断言 | 风险与建议 |
|---------|------|------------|
| `test/regression7.js:71` | `mapUnlockedHigh`: `DATA.MAPS.every(m => World.sceneUnlocked(m.id))`（测试内 `state.level=15`） | `World.sceneUnlocked(id)`（`js/world.js:273-276`）**只查 `DATA.SCENES`**；第七区 `abyss` 在 SCENES 里 unlock 为 `ch:2`（`js/data11.js:14`），而该测试只设 level、不保证 chapter≥2。建议改为 `DATA.MAPS.filter(m => m.id !== 'abyss').every(...)`，或在断言前设 `state.world.story.chapter = 2`；需 engineering-lead 确认 `installRegion()` 是否影响 `sceneUnlocked`。 |
| `test/regression16.js:53-54` | `sevenLands7`: `groups.find(g => g.name === '远方七地')` 且 `seven.ids.length === 7` | `js/world17.js:238-249` **已包装 `UI5.atlasGroups`**（`_fx21Wrapped`）。若包装后把第七区并入该组会变 8，或改组名，两处都会挂。建议按集成后 `UI5.atlasGroups()` 实际输出同步组名与数量，或放宽为 `seven.ids.length >= 7 && seven.ids.indexOf('abyss') >= 0`。 |
| `test/regression16.js:55` | `abyssInSeven`: `seven.ids.indexOf('abyss') >= 0` | 同上，依赖「远方七地」组名；若组名改动需同步。 |

### 4.3 条件性，建议集成后按 DBG 核实（4 处）

| 文件:行 | 断言 | 说明 |
|---------|------|------|
| `test/regression7.js:34-35` | `mapCrops18`: `MAP_CROPS.length===13 && NEW_CROPS.filter(c=>c.map).length===18` | 只读核对 `js/data17.js` 未修改 `MAP_CROPS`/`NEW_CROPS`，`js/world17.js` 的第七区 `entry.crops=[]`（:156）也不新增作物 → **预期不变，无需改**；集成后按 DBG 复核。 |
| `test/regression7.js:40-41` | `newNpcs`: `NPCS.length===20 && NPCS.filter(n=>n.map).length===12` | `data17.js` 未改 `DATA.NPCS` → 预期不变。 |
| `test/regression16.js:128` | `memTotal7`: 回忆相册 7 项 | 需确认是否按 `MAPS` 生成；若按地图数生成会变 8，建议核实。 |
| `test/regression16.js:157` | `abyssUnlockedAtCh2`: `World.sceneUnlocked('abyss')===true` | 若 `world17.js` 改动 abyss 场景 unlock 会挂；建议核实。 |

### 4.4 确认不受影响：8 处 `SCENES.length === 25`

本轮第七区是 **MAP 项而非 SCENE**（`world17.js:165` `D.MAPS.push(entry)`），`DATA.SCENES` 保持 25，以下 8 处全部无需同步：

| # | 文件:行 | # | 文件:行 |
|---|---------|---|---------|
| 1 | `test/regression.js:43` | 5 | `test/regression9.js:37` |
| 2 | `test/regression6.js:31` | 6 | `test/regression13.js:93` |
| 3 | `test/regression7.js:32` | 7 | `test/regression16.js:46` |
| 4 | `test/regression8.js:35` | 8 | `test/regression15.js:904`（`if (nScenes === 25) ok('F.scenes25', true)`） |

### 4.5 已由工程侧解决、无需同步（2 项）

- **`DATA.MAP_TOTAL` 残留 6 的风险**：`js/data6.js:921` 是一次性赋值 `DATA.MAP_TOTAL = DATA.MAPS.length`（加载时为 6）。只读核对确认 `js/world17.js:137`（幂等分支）与 `:167`（push 后）**均显式重算** `D.MAP_TOTAL = D.MAPS.length`，注释也写明「push 后不会自动更新，必须运行时同步」→ 我的 `B.mapTotal7` 集成后应 PASS，无需改任何测试。
- **`visitedAll()` 成就可达性**：`js/world6.js:310` `MapSys.visitedAll()` 用 `DATA.MAPS.every(m => mapVisits[m.id] > 0)`，MAPS 7 后若 abyss 不产生 `mapVisits` 会永假。只读核对确认 `js/world17.js:205-213` **已包装 `MapSys.visitedAll`** 并设 `_fx21Wrapped = true` → 成就已处理，我的 `B.visitedAllReachable` 集成后应 PASS。

### 4.6 其余扫过、确认无关

`regression7.js:79`/`regression8.js:210`（`sceneBarCompact` ≤9，SCENES 不变）、`regression7.js:92`（`seedbarFiltered` 19，map 作物不进农场）、`regression7.js:75-78`（`goSceneVisit` 只测 forest）、`regression7.js:112`（`mapHTML('forest')`）、`regression9.js:39`（`npcs20`）、`regression8.js:42`（`everyNpcPersona`）、`regression17.js`（场景 chip 计数）、`regression6.js:34`（`mineLayers6`）、`regression13.js` 的 `gossipSets6`/`newFoods6` 等 — 均与 MAPS 数量无关。

**版本**：本轮版本号不变（FX2.0 / 2.0.0），故上轮 FX1.5 遇到的「24 项版本硬编码断言」问题**本轮不存在**，无需同步版本字符串。

---

## 五、集成前只读静态核对（校准依据）

T6/T7/T8 文件陆续落盘但 index.html 未挂载（`MOUNTED` 五项全 false）。在**不加载、不执行、不修改任何产品源码**的前提下只读核对，据此把断言从猜测校准为精确：

| 发现 | 依据 | 对 `regression21.js` 的校准 |
|------|------|------------------------------|
| 真实 API 名 | `js/world17.js:437` `npcAt(id)`、`:509` `enterHome(id)`、`:615` `sendLetter(id,templateId)`、`:660` `checkLetters()`、`:919` `diagnostics()`、`:915` `profile()` | D/E/G 组候选名与调用签名对齐；`E.weddingHostWrapped` 检查 `_fx21Wrapped`（:756/:792 确认） |
| `npcAt` 对未可见角色返回 `null`，且夜间阈值 18:00 | `world17.js:439-445` | C 组改为**遍历全部 homes、只对可见者断言**，避免用单一未解锁 id 造成假阴性 |
| `Wedding.host/divorce` 是对象方法 | `js/world8.js:279/337` 用 `this.w()`；`world17.js:731/762` 用 `bind(Wedding)` | 测试调用改为 `host.call(Wed)` / `divorce.call(Wed)`，否则 strict 下 `this.w()` 抛错（预跑已复现并修复） |
| `visitedAll` 属于 **`MapSys`** 不是 `MapStats` | `js/world6.js:271/310` | `B.visitedAllReachable` 改查 `MapSys` |
| `checkLetters` 只处理 `L.day < today` 且 `visible(id)` 为真，处理后 `pushStory` 并删除信件 | `world17.js:660-690` | E 组 probe 改用真实 home id + `day: state.day-1` + `templateId`，判据改为「被消费 / `lettersResolved` 增加 / 队列增长」三信号 OR |
| `FX21_HOMES` 是数组，字段确为 `id`/`where`/`needHearts`/`indoor`/`night` | `js/data17.js:78-91` | A/C 组 `h.id`/`h.where` 硬取成立（`world17.js` 的多键回退只是防御性） |
| **`FX21_INTIMACY` 是对象数组 `{id,title,lines}`，不是字符串数组** | `js/data17.js:396-415` | `A.boundaryMarriedStructure` 改查 `{title, lines[]}` 结构；禁词扫描仍用 `JSON.stringify` 覆盖全部字符串 |
| **`FX21_GUIDE.help`/`shengxuan` 是对象数组**（`{id,title,lines}` / `{id,topic,lines}`） | `js/data17.js:451-478` | F 组改扫 `title`/`topic`/`lines` 的文案值 |
| **`FX21_HOME_STORIES` 档位字段是 `at` 不是 `hearts`** | `js/data17.js:260-268` | `D.homeStoriesByHearts` 兼容 `at` 与 `hearts` |
| **`FX21_TEXT_TARGETS` 是对象数组 `{where, oldHint, key}`** | `js/data17.js:583-597` | F 组改为「每个 `key` 能在 `FX21_TEXTS` 解析」，不再 `querySelector` 对象 |
| 第七区 MAP 补齐 8 字段且 `lv:9999` | `js/world17.js:148-167`（`crops:[]`、`fishSpot:null`、`facility`、`local`、`localName`、`perk`、`climate`、`lv`） | `B.mapAbyssFields8` / `B.noFarmPlotsForAbyss` 契约成立；`lv:9999` 是为拦掉 `world6.js:1560` 的解锁 toast |
| `style21-art.css` 选择器全 `.art21-` 前缀、含 reduced-motion / contrast | `style21-art.css` | H 组 8 项静态纪律集成前即全绿 |

---

## 六、集成前发现的契约偏差（已按裁决闭环）

`style21.css` 已落盘，H 组初版 `H.style21NoImportant` 按「无 !important」硬扫曾 FAIL。主理人独立核实源码后裁定 **选项 B（书面批准功能性豁免）**，H 组已改为精确白名单并转为 **PASS**。两处规则如下：

| 行 | 内容 | 性质 |
|----|------|------|
| `style21.css:14` | `.fx21-hidden{ display:none !important; }` | 隐藏工具类。C 组「彩蛋隐藏」依赖它压过其它 display 规则 |
| `style21.css:162` | `@media (prefers-reduced-motion: reduce){ .fx21-route, ... { transition:none !important; } }` | 可访问性降级，必须压过其它 transition |

主理人 H 组契约原文为「`style21.css` 与 `style21-art.css` 无 `!important`」，故按严格契约记为 FAIL；其余 H 项（无 `@keyframes`、无 `animation-fill-mode:both`、无 opacity/transform 入场、`.art21-` 作用域、两个降级媒体查询、`style20.css` 加固）**全部 PASS**。

**裁决依据（主理人核实，报告留痕）**：`.fx21-hidden` 被 `ui17.js:358/397/401/416` 四处调用，是「彩蛋触发前连名字都不泄露」的唯一兜底，要压过十几个旧 UI 文件里各不相同的 `display` 声明；去掉 `!important` 会让 C 组彩蛋隐藏断言真实失败。第二处是 `prefers-reduced-motion` 无障碍降级，需无条件压过四条规则各自的 `transition`。且主理人给 T7（工程侧 `style21.css`）下的约束是「不许 opacity/transform 入场」，**并未禁止 `!important`**；禁 `!important` 是给 T8（art 层 `style21-art.css`）下的 —— H 组初版把两文件一起硬扫是 T9 规格写宽了，以本裁决为准。

**白名单实现（精确，非子串）**：按规则块 `/([^{}]+)\{([^{}]*)\}/g` 逐条提取所有含 `!important` 的声明，断言 **总数 === 2**，且两条分别精确匹配：① 选择器恰为 `.fx21-hidden` + 声明 `display:none !important`；② 位于 `@media (prefers-reduced-motion: reduce)` 括号内（用括号配对求范围） + 选择器含 `.fx21-route/.fx21-relic/.fx21-letter-tpl/.fx21-hud-btn` + 声明 `transition:none !important`。任何第三处或形态不符仍 FAIL。另加 `H.fx21HiddenIsImportant` 防止有人按选项 A 去掉后彩蛋隐藏失效却无人发现；`H.artNoImportant` 与 `H.artNoImportantStrict` 保持严格（art 层实测 0 处），两层纪律分开守。

---

## 七、已知风险、契约歧义与集成后预期失败点

### 7.1 已知风险与缓解

| # | 风险 | 缓解 |
|---|------|------|
| 1 | 新文件未挂载导致 143 项 FAIL | 脚本 `MOUNTED` 诊断 + `NOTE` 行标明「待集成后复测」；全部 `typeof` 保护，缺文件不崩 |
| 2 | 立绘 404 噪音污染 `CONSOLE_ERRORS` | `console-message` 白名单 `ERR_FILE_NOT_FOUND` / `Failed to load resource` / `net::ERR` / `portraits/` |
| 2b | `[fx17 scene bar]`（`ui14.js:625/:699` 的显式 `console.error`）在 **Node vm 的 DOM stub 下必现 3 条**，属**结构性假象**，真实页面不会以该成因复现 | **仍不加白名单**（严格无害），`node:consoleClean` / `G.noPageConsoleErrors` 照常严格；若集成后真捕获，**先读异常对象 `e.message` 的真实内容再定位**，那是另一类异常，不能沿用 `parentNode=null` 的解释。详见 10.6 |
| 3 | `Hooks` 无 `off`，临时监听污染 | `_m` 按 key 切片快照/恢复 |
| 4 | E 组 `dayStart` / `saveQuiet()` 落盘 | 分组快照备份并还原 `localStorage['petfarm_save_v5']`，`E.saveNotPersisted` 独立断言；独立内存 partition 不碰真实档 |
| 5 | `Wedding.host/divorce` 丢 `this` 抛错（预跑已复现） | 改 `.call(Wed)`，已修复 |
| 6 | 页面等待 2000ms，FX2.0 加载变慢致对象偶发读不到（flaky） | 全部断言同步、无 `setTimeout` 依赖；若集成后偶发「对象缺失」，优先把 wait 调到 2400ms（与 `regression20.js` 一致）再判缺陷；flaky 项须隔离 |
| 7 | 逐字门机器字段误报 | 按路径豁免 `id/where/key/requires/kind/tag/target/selector/src/href/act/action/emoji/place`，只扫文案字符串值 |
| 8 | 内容禁词表过宽（如「床」「吻」在其它语境） | 只扫 `FX21_INTIMACY.preMarriage/married`，不扫全数据包；禁词表在报告中可追溯，若 design-strategist 有合理用例可精确调整 |
| 9 | ~~`style21.css` 两处 `!important`~~（已闭环） | 见第六节：主理人裁决选项 B，H 组改为精确白名单（总数 === 2 且两条形态精确匹配），其余任何 `!important` 仍 FAIL；art 层保持 0 处严格 |

### 7.2 契约歧义（待主理人 / 对应成员确认）

1. **`FX21_GUIDE.shengxuan` 讨教池取法**：F 组目前尝试 `Shengxuan.dailyLines/lines/pool/gossipLines`，未确认 world17.js 是否把 12 条注入该池。若注入的是别的对象/方法，需给名字或允许用 `FX21.diagnostics()` 信号替代。
2. **社区「每家每户」与挡门文案的具体措辞**：D 组按字面检查「每家每户」/「解锁」/「点击」及克制词表，若 ui17.js 用别的措辞需同步。
3. **字条 action 名**：`E.actionsHaveLetter` 用 `/^fx21/ + /letter|note|write|字条|信/i` 猜，ui17.js 落盘后请给精确名。
4. **`FX21_HOME_STORIES` 消费信号**：D 组按 `at` 档位结构校验，未断言「被事件队列消费」的具体可观测信号；若需更严请给信号名。
5. **`FX21.flags.guideInline` 的运行时消费点**：F 组只断言可切换，未断言切换后 DOM 变化。
6. **`FX21_KEYS` / `FX21_FAREWELL` 的可观测状态字段**：E 组用 `w.fx21.keys` / `F21.storyQueue` / `w.album` 多信号 OR，若实际字段名不同需同步。
7. ~~**`style21.css` `!important` 裁决**~~ → **已闭环**（第六节）：选项 B 书面批准功能性豁免，精确白名单已落地并复跑 PASS。
8. **CSS/JS 挂载顺序**：`portrait15.js → ... → world17.js → ui17.js`、`style21.css → style21-art.css`（art-director 提醒颠倒会失效），由 T9 集成后核验，我未改 index.html。

### 7.3 集成后预期失败风险点（按优先级）

| 优先级 | 分组 / 项 | 原因 | 处置 |
|--------|-----------|------|------|
| 高 | `regression7.js:33` 等 4 处旧断言 | MAPS 6→7，见第四节 | **由主理人在集成阶段同步**，我不改 test/ 其它文件 |
| 高 | C 组彩蛋隐藏 5 项 + `C.unlockedAppearsInCommunity` | 依赖 ui17.js 的隐藏实现与社区家列表；`npcAt` 对未可见角色返回 null | 集成后按失败明细校准面板 HTML 源；若确为隐藏缺失转 engineering-lead |
| 中 | E 组 `dayStartGeneratesNextDay` / `farewellReachesQueueOrAlbum` | 依赖 `checkLetters` 的 `visible(id)` 与 `pushStory` 落点 | 用 `DBG` 的 consumed/resolved/queued 三信号定位 |
| 中 | F 组 `guideHelpInHelpBody` / `shengxuanPoolContainsGuide` | 依赖 ui17.js 是否把 guide 注入 `.help-body` 与讨教池 | 若注入路径不同，按真实 DOM/对象校准 |
| 中 | D 组 `communityHasEveryHome` / `gatedNoUnlockWord` / `highHeartsIndoorContent` | 依赖 ui17.js 措辞与 `FX21.enterHome` 返回值 | 按实际 HTML 校准；「解锁/点击」若为真实直白教学词则转 design-strategist 修 |
| 低 | ~~H 组 `style21NoImportant`~~（已闭环） | 第六节裁决选项 B 已落地，精确白名单 + `H.fx21HiddenIsImportant` 防回退 | 集成前已 PASS，无需处理 |
| 低 | G 组 `fx21Diagnostics` / `global_UI17` | 挂载后自然 PASS | 无需处理 |

**放行建议（集成后）**：先同步第四节旧断言 → 复跑 15 套旧回归确认仍 1172 全过 → 再跑 `regression21.js` 要求 `TOTAL≥240 且 FAIL=0`（第六节 `!important` 已按裁决选项 B 闭环，CONCERNS/SKIP 逐条书面批准）→ 复跑一次确认无 flaky → 由用户人工审批发布。

---

## 八、第二轮裁决落地（195 项定稿）

T6 定稿（`data17.js` 602 行）与 T8 视觉规格落盘后，主理人下发两轮精确口径、`art-director` 下发 CSS 静态基线。逐条响应如下，**仍只改两个交付文件**。

### 8.1 红线硬断言（主理人「最高优先，请务必加」）

| 裁决 | 落实的断言 |
|------|------------|
| `FX21.intimacyAllowed('clint')===true` | `A.intimacyAllowedVillager` |
| 8 位歌姬 `tianyi/miku/teto/ling/yanhe/qingxian/longya/moke` 全 false | `A.intimacyAllowedDivas` |
| 函数本身存在 | `A.intimacyAllowedExists` |
| 模拟 `w.divaPartner='tianyi'` 时 married 分支不触发（内存造状态、测完还原、不许落盘） | `A.intimacyDivaPartnerNoMarried`；用 `W.divaPartner` 备份 + localStorage 值还原双保险，分组快照另恢复 `divaPartner` |
| `FX21_INTIMACY` 全文禁词表 0 命中、8 位歌姬 id 0 命中 | `A.boundaryFullTextBanned0` / `A.boundaryFullTextDiva0`；禁词表**对齐 `tools/check_boundary21.js:30-32` 的 23 词 BANNED**（不再是首轮自拟 18 词） |

> **缺口已闭环**：首轮只读核对时 `FX21.intimacyAllowed` 尚未实现，我按契约写死三项红线并回传。T7 完成时 engineering-lead 已补 `js/world17.js:550` `intimacyAllowed(id)`，并在 `:675/:682` 让 `intimacyFor` 复用它、`:1048` 纳入 `diagnostics().api`。二次核对语义完全符合裁决：8 位歌姬直接 `false`、`xiangling` `true`、`NPCS ∪ ROMANCE ∪ FX14_NPCS` 及有家的 NPC `true`（故 `clint` 为 true）。**`A.intimacyAllowedExists` / `Villager` / `Divas` 集成后应 PASS**，不再是阻塞项。

### 8.2 一致性门禁（design-strategist 建议，主理人采纳）

| 裁决 | 落实的断言 |
|------|------------|
| `HOME_STORIES` 每个 key 必须有对应 HOMES 条目，或登记在显式白名单 `['tianyi','miku']` | `A.homeStoriesKeysHaveHomes` |
| 例外集合恰为两者（不多不少） | `A.homeStoriesExceptionExact` |
| 反向：`needHearts>0` 但无 HOME_STORIES 的角色记 **CONCERNS 而非 FAIL** | `A.homesNeedHeartsWithoutStory` → `concern()`，不进 FAIL、不虚增 PASS |
| 好感推到 9 心后 tianyi 剧情走星海剧院、不走社区门 | `A.tianyiStoryViaTheatre`（`HS.tianyi` 含 `at===9` + `FX21.npcsAt('community')` 不含 tianyi + `sceneRenderers.theatre()` 可调用） |
| `FX21_HOME_STORIES` 实际 108 条 / 12 key × 9，每条 `{at,title,lines,tone}`（是 `tone` 不是 `kind`） | `A.homeStories108` |
| `caibao_god` 在 HOMES（35 条之一）但「每家每户」不得列出「井台边没人住的那间」及其名字 | `A.caibaoGodInHomes` + `D.communityHidesCaibaoGod`（动态取 `name`/`homeName` 与 id 三个禁用串） |

### 8.3 MAPS 连锁功能退化（主理人「B 组必加」）

| 精确位置 | 落实的断言 |
|----------|------------|
| `ui5.js:192` `{name:'远方七地', ids:DATA.MAPS.map(m=>m.id).concat(['abyss'])}` | `B.atlasAbyssOnlyOnce`（全部分组累计 abyss 恰好 1 次）+ `B.atlasSevenConsistent`（不含「六地」；含「七地」时 ids 长度须为 7）。只读核对确认 `world17.js:236-253` 已包装 `UI5.atlasGroups` 做 `filter` 去重，集成后应 PASS |
| `world6.js:310` `MapSys.visitedAll()` | `B.visitedAllReachable`（已有） |
| `world6.js:313` `perkList()` | `B.perkListNoUndefined`（每项为对象且有 `name`） |
| `world6.js:1539/1611` `MapFarm.growStep/ensure` | `B.noFarmPlotsForAbyss` **改查真实结构 `w.mapFarm[map]`（`world6.js:389-392`），不是 `w.maps`**；新增 `B.growStepNoAbyssPlots` 显式调 `growStep('abyss')` 后仍无格子。快照字段已补 `mapFarm` |
| `world6.js:1544` `MapQuests.current('abyss')` | `B.mapQuestsNoAbyssMain` 改用 `MapQuests.current('abyss')`（不再猜 `forMap/chapters`） |
| `world6.js:1560` exp 钩子 Lv.18 不该发 abyss 解锁 toast | `B.expHookNoAbyssToast`（`state.level=18` + `Hooks.fire('exp')` 后 `w.mapUnlockedSeen.abyss !== true`；`entry.lv=9999` 在 `:1561` 拦截） |
| **`data6.js:880-881` 成就 `a7_maps`「六地旅人」** | `B.achievementA7Maps`：人为把六地 `mapVisits` 全置 1，调 `a7.check({world:{mapVisits}})` 须为 true。只读核对确认 `world17.js:256-277` 已包装该 `check` 排除 abyss，集成后应 PASS |
| `data6.js:921` `MAP_TOTAL` 加载期一次性赋值 | `B.mapTotal7`（已有），工程侧已重算 |
| `FX21_ABYSS_EVENTS(18)` / `FX21_ABYSS_RELICS(10)` 须接进节点池/掉落池，不是只存在数据里 | `B.abyssEventsInPool` / `B.abyssRelicsInPool`（查 `DATA.ABYSS_EVENTS` / `ABYSS_RELICS` 里的 `_fx21` 或 `fx21*` id）+ `B.abyssEvents18` / `B.abyssRelics10` 精确数量。只读核对确认 `world17.js:299-352` `installAbyssPools()` 已做 `title/lines/options/reply/reward → name/text/opts/hint/eff` 映射 |
| 深渊条目 `crops` 必须是空数组 | `B.mapAbyssCropsEmpty`（`world17.js:156` `crops: []` 已确认），据此第四节 `mapCrops18` 预期不受影响 |

### 8.4 其余口径校准

- **逐字门豁免**扩为 `MACHINE_KEYS` 字符串包含判断（不再用模板字符串里的正则反斜杠，避免 `\.` 被吞成通配符误豁免）：`id/where/key/keys/requires/kind/tag/target/selector/src/href/act/action/emoji/place/topic/oldHint/hint/at/tone/stage/tpl/templateId`。`where`（`ui2.js:531`）与 `oldHint`（含「解锁」「提示」的现有硬编码引用片段）均豁免冒号。
- **`FX21_TEXT_TARGETS` 18 项**：`F.textTargetsResolveToTexts` 由「≥1 项命中」收紧为「`ttArr.length===18 && targetHit===18`」。
- **`FX21_GUIDE` 不含界面词**：新增 `F.guideNoUIWords`，扫 help/shengxuan 全部 `lines`，禁 `点击/按钮/界面/小字说明/请按`。
- **`FX21_KEYS` 不新增物品**（只有 `itemName/desc/giveLines/doorLines`，复用 `sx_photo`）：由 G 组 `ITEM_LIST 407 / ITEMS 383 / collectTotal 318` 三项守住。
- **H 组选择器解析**（art-director 提醒「多行逗号列表逐行 indexOf 会漏检」）：改为 `/([^{}]+)\{/g` 取声明前选择器文本 → 剥注释 → 按逗号拆 → 逐个判 `.art21-` 前缀；另加括号平衡、`opacity:`/`transform:` 声明 0、`transition` 最长 ≤500ms、`animation` 仅值 `none` 豁免、`docs/art/FX2.0-视觉规格.md` 关键词。对齐 art-director 实测基线（选择器 67/67 合规、`transition` 6 条 max 420ms、`animation` 1 条值 none）。
- **挂载顺序诊断**：新增 `MOUNT_ORDER` 输出行（不计入断言），列出 `data16/data17/core/ui16/world17/ui17/boot/style20/style21/style21-art` 在 index.html 中的索引，供主理人核验「data17 在 data16 后/core 前、world17→ui17 在 ui16 后/boot 前、style21.css→style21-art.css 在 style20 之后」。当前全部新文件为 `-1`（未挂载）。
- **旧断言同步清单修正**：主理人已独立扫过 15 套，**只有 `test/regression7.js:33` 一处**写死 `MAPS.length===6`；改成 `===7` 且六地仍在 + `mapById('abyss')` 存在（断言名 `maps6`/`maps7` 皆可，报告说明即可）。`MAP_TOTAL`/`visitedAll`/`mapVisits` 在 `regression7.js:75-78` 只涉及 forest，不受影响；`mapCrops18` 因 `crops:[]` 不影响两个计数（已由 `B.mapCropsEmpty` 验证工程侧）。第四节的 4.2/4.3 高风险与条件性条目仍有效。

### 8.5 定稿复跑

`node --check` 通过；`TOTAL=195 PASS=88 FAIL=107`、`CONCERNS=0 SKIP=0`、`CONSOLE_ERRORS=0`、无 `EXCEPTION`；`MOUNT_ORDER` 全部新文件 `-1`。107 项 FAIL 中 106 项为待集成后复测，1 项为第六节 `!important` 真实偏差。

门控判定不变：设计评审 CONCERNS / 架构评审 PASS / 烟雾 CONCERNS / 回归 CONCERNS / **发布检查 FAIL（阻断）**。`intimacyAllowed` 缺口已由 T7 闭环；`!important` 偏差已按裁决选项 B 闭环。该轮（195 项）仅为历史追溯，最终口径见第九节。

---

## 九、第三轮裁决落地（239 项最终定稿）

主理人五条增量裁决 + `engineering-lead` T7 交付清单 + `art-director` CSS 基线复核，逐条响应。仍只改两个交付文件。

### 9.1 `!important` 选项 B 精确白名单（已落地）

见第六节：`H.style21NoImportant` 改为按规则块提取、总数 === 2、两条形态精确匹配；新增 `H.fx21HiddenIsImportant`、`H.artNoImportantStrict`。**其余任何 `!important` 仍 FAIL**，art 层保持 0 处严格。复跑确认 `H.style21NoImportant` 已 PASS。

### 9.2 类名桥接（不是重命名）

工程侧 `ui17.js` 用 `fx21-*` 自成体系，主理人要求**同时输出两套类名**而非改名。新增：`D.bridgeBothClassSets`（社区 HTML 同时含 `fx21-` 与 ≥4 个 `art21-*` 类）、`D.bridgeNoWideClass`（`art21-homes-wide` 已弃用，不得断言它）、`D.bridgeModifierAndVars`（`art21-home-open/locked` + `--art21-progress/--art21-accent/--art21-h`）、`D.bridgeAbyssClasses`（第七区 HTML 同时含两套 + `art21-abyss-*`）、`H.style21Fullscreen3Col`（静态：`#app.is-full .art21-homes` 3 列 `repeat(3,minmax(0,1fr))`）。

### 9.3 lv 双值与 MAPS 精确口径

主理人裁决保留运行时 `9999`（`world6.js:1560` exp 钩子已注册且 Hooks 无 off，用 9999 从源头跳过，避免 toast 字符串耦合），数据源 `18` 不改。新增：`B.abyssLvEffective9999`、`B.regionLvSource18`、`B.diagnosticsLvDual`（`regionLvSource===18 && regionLvEffective===9999`）、`B.mapSysDefNullButMapById`（`MapSys.def('abyss')===null` 是刻意的，让 `ui5.js:214` 走第七区分支；但 `mapById` 仍完整，两者都断言）、`B.fourMapWrappers`（`MapSys.visitedAll` / `a7_maps.check` / `World.growthValue` / `UI5.atlasGroups` 四处 `_fx21Wrapped`）、`B.atlasSevenIdsUnique`（「远方七地」7 项且无重复）。**未把「lv 应为 18」写成 FAIL**。

### 9.4 运行时规模（不是只看独立数组）

`B.abyssEventsPool50` / `B.abyssRelicsPool29`（`DATA.ABYSS_EVENTS` 50 条、`ABYSS_RELICS` 29 条）、`B.relicMapRegistered`、`B.eventTranslationFields`（翻译后 `name/text/opts`）、`B.relicFallbackNeutral`（`rarity:1` / `bonus:{}` 中性）、`B.fx21Floors12` / `B.fx21FloorLine4`（含「灯芯」）、`B.visibleHomes28` / `B.excludedHomesCaibaoGod`（35 户 - 6 彩蛋 - 1 显式排除 = 28）。G 组另加 `engineering-lead` 实测口径：`UI21` 全局、diagnostics 16 个字段、`api` ≥60、11 个 `fx21*` action、`eventCount/relicCount/homes/guideHelp/guideShengxuan/letterTemplates/textTargets` 规模、`replaceText` + `guideInline=false` 原样返回回滚、第七区渲染含「第七处」+`fx21ChooseRoute`、abyss head 非空。

### 9.5 红线行为兜底与名字过滤

- `A.intimacyDivaPartnerNoMarried` **收紧为检查返回数组的 `kind`**：模拟 `w.divaPartner='tianyi'` 后 `FX21.intimacyFor(id)` 不得含 `kind==='married'` 或 `'preMarriage'`（原实现只查字符串 `married`）；新增 `A.isDivaIdTianyi` / `A.isDivaIdClint` 直接断言既有 `isDivaId`，不完全依赖 `intimacyAllowed` 别名；`A.divaStoryAtTheatre` 断言 `diagnostics().divaStoryIds` 含 tianyi/miku 且剧院入口可用。
- `C.fx21HiddenApplied`：断言 `fx21-hidden` 类名**确实被加到未解锁彩蛋节点**（DOM 节点数或面板 HTML 命中），不再只测「页面里没有名字」。
- `C.lockedNamesNotInNonDom`：`FX21.lockedEggNames()` 的名字不得出现在 `toast` / 日记 / 相册 / 图鉴等非 DOM 路径。
- `D.eggExcludedCaibaoGod`：`FX21.eggExcluded()` 含 `caibao_god`；`D.communityHidesCaibaoGod` 已覆盖「井台边没人住的那间」与「菜包之神」。
- `F.oldHintNotRendered`：`FX21_TEXT_TARGETS[].oldHint` 是定位用的引用片段（含「解锁/提示」），断言其原文**没有被渲染进 DOM**；`F.guideNoUIWords` 继续守「并入玩法页/讨教页后不补小字说明」。

### 9.6 H 组静态补充

`H.fx21ClassesDefined`：主理人列出的 8 个裸类（`fx21-indoor-desc/placed/placement/egg-gate/help/guide/tip/text`）都需在 `style21.css` 有定义。`H.style21Fullscreen3Col` 见 9.2。

### 9.7 定稿复跑与剩余待办

`node --check` 通过；**`TOTAL=239 PASS=97 FAIL=142`**、`CONCERNS=0 SKIP=0`、`CONSOLE_ERRORS=0`、无 `EXCEPTION`。

**H 组 29 项 Node 侧静态纪律现已全部 PASS**。定稿复跑前一轮曾有 `H.style21Fullscreen3Col`（`#app.is-full .art21-homes` 3 列规则）与 `H.fx21ClassesDefined`（8 个裸类最小规则）两项 FAIL，当时属「主理人已要求工程侧补齐、尚未落盘」；**工程侧随后已落盘**（`style21.css:166` 补 3 列规则、`:188-195` 补齐 8 个裸类，文件 163 → 199 行），两项转 PASS，PASS 由 95 → 97、FAIL 由 144 → 142。这一轮也验证了 H 组断言能真实捕捉到工程侧补齐动作，非摆设。

142 项 FAIL 全部为集成前状态：index.html 未挂载导致的新对象/字段缺失（`MOUNTED` 五项 false、`MOUNT_ORDER` 新文件全 `-1`），以及需挂载后才成立的运行时规模 / 类名桥接 / 包装标记 / lv 双值等断言。按组分布：A 52 / B 26 / G 15 / C 14 / D 13 / F 12 / E 10，**H 组零 FAIL**，与「集成前静态纪律即可回归」的设计一致。

**待办收敛**：① 主理人执行旧断言同步（已收下，只有 `regression7.js:33` 必改 + 3 处高风险核实）；② 工程侧补齐 3 列规则与 8 个裸类**已完成**（H 组转绿），剩余 `diagnostics()` 的 `regionLvSource/regionLvEffective`、`art21-*` 双类名桥接、运行时规模等属挂载后才可验证；③ T9 挂载后统一跑放行门控。门控判定不变：设计评审 CONCERNS / 架构评审 PASS / 烟雾 CONCERNS / 回归 CONCERNS / **发布检查 FAIL（阻断）**。该轮（239 项）数字为历史追溯，最终口径见第十节。

---

## 十、第四轮：T7 收口补丁响应与最终定稿（240 项）

`engineering-lead` 完成 T7 收口补丁（`js/ui17.js` 674→827 行、`style21.css` 163→199 行，`world17.js` 一行未动），并同步三处**运行时状态前提**与一处**未决裁决**。逐条核实与响应如下，仍只改两个交付文件。

### 10.1 三处状态前提核实（两条无需改，一条补强）

| 提醒 | 只读核实 | 对我断言的影响 | 处置 |
|------|----------|----------------|------|
| `art21-home-open` 只在达标态出现，默认 `defaultState()` 全员 0 心故全为 `art21-home-locked`；两者互斥 | `ui17.js:258` `modCls = opened ? ' art21-home-open' : ' art21-home-locked'`；`opened = !!gate.ok`，默认 false | `D.bridgeModifierAndVars` 本就是 `['open','locked'].filter(...).length>=1` 的 **OR 逻辑**，默认态 `locked` 必命中 → **不假阴性** | 无需改；同时确认「在家 / 不在家」是门徽 `.art21-home-door` 文字，与两修饰类非同一维度，测试未混淆 |
| `FX21.divaStories()` 默认返回 0，星海剧院 18 个剧情按钮全 `disabled`；入口本身 18 条全输出，按 3/6/9 心分档 | `world17.js:636` `divaStories()` 复用 `homeStories(id)` 的 `at<=hearts` 过滤；`diagnostics().divaStoryIds = divaIds()` **恒返回 `['tianyi','miku']`，不受 hearts 影响**；`ui17.js:400-433` 剧院卡按钮恒输出 | `A.divaStoryAtTheatre` / `A.tianyiStoryViaTheatre` 依赖的是 `divaStoryIds` 与 `theatre()` 可调用、剧院 HTML 非空（disabled 按钮仍在 DOM）→ **不假阴性** | 无需改；但主理人裁决明确要求「**9 心时能在剧院拿到剧情**」，原断言只验入口存在，属覆盖缺口 → **新增 `A.divaStoryPlayableAt9Hearts`** |
| 新增 action `fx21DivaStory`，`UI.sceneRenderers.theatre` 带 `_fx21Wrapped` | `ui17.js:381-392` 包装、`ui17.js:794` `A.fx21DivaStory=(id,key)=>playDivaStory(id,key)`、`ui17.js:421` `data-act="fx21DivaStory"` | 未纳入原断言 | 记入 10.2 的运行时规模口径，不单独新增（避免断言数膨胀）；集成后由 G 组 `fx21Actions11` 的计数口径一并覆盖 |

### 10.2 新增 `A.divaStoryPlayableAt9Hearts`（零污染构造 9 心）

主理人裁决原文「把好感推到 9 心后，tianyi 的 9 心剧情能在**星海剧院场景**触发（而不是社区进家门）」。前几轮只做到「`HS.tianyi` 含 `at===9` + `npcsAt('community')` 不含 tianyi + `theatre()` 可调用」，**未验证运行时可播**。本轮补齐：

```js
const probe = Object.create(F21);   // 原型链继承真实方法
probe.heartsOf = () => 9;           // 只影响副本
probe.ensure  = () => ({ homes:{} });
const list = F21.divaStories.call(probe);
// 断言 list 含 id==='tianyi' && at===9 与 id==='miku' && at===9 各 ≥1
```

**零污染四重保障**：① `Object.create` 副本不改写真实 `FX21`；② `ensure` 被覆盖为返回纯字面量，不触碰 `World.w().fx21`；③ 不调 `saveQuiet()`，不落盘；④ 全链路包在 `CALL()` 里，异常不中断整套。`engineering-lead` 逐行复核调用链确认：`homeStories()`(`world17.js:616-633`) 里的 `cfg/arr/num/field/lines/text` 全部走原型链读真实 `DATA`，只有被覆盖的 `heartsOf` 与 `ensure` 落在副本上；`ensure()=>({homes:{}})` 使 `seen` 恒为空数组，全程不碰 `World.w()`。

> **状态依赖约束（重要，防止后改测试时误踩）**：`ensure()=>({homes:{}})` 不只是「零污染」，还**隔离了 `seen` 去重对真实存档的依赖**。`homeStories()` 的 `seen` 取自 `ensure().homes[id].stories`（`world17.js:621`），而 `playHomeStory()`(`:643-651`) 会把播过的 `st.key` push 进该数组，`playDivaStory()`(`ui17.js:445-446`) 会先初始化 `f.homes[sid]={entered:0,stories:[],intimacy:[]}` 再播。因此**真实存档**里若 9 心且 at9 三条全播过，`divaStories()` 的 `at===9` 子集会归 0 —— 若把本断言改成「直接调真实 `FX21.divaStories()`」，就会因「玩家播过剧情」产生**假阴性 / flaky**，且随存档状态漂移。本断言用副本让 `seen` 恒空，正是为隔离这条依赖。后续若需改写此断言，**必须保留 `ensure` 覆盖或等价的状态隔离**，不得直接读真实存档的 `homes[id].stories`。

**实验数字口径（engineering-lead 复核后校准，避免把模拟数据当成产品规模）**：集成前的独立 Node 小实验复刻了 `divaStories/homeStories` 调用链，但用的是**每人 3 条**（at3/at6/at9 各 1 条）的**模拟数据**，故当时记「默认 0 心返回 0 条、9 心返回 6 条、各 1 条 `at===9`」—— 这 6 是模拟集的总返回数，**不是 `data17.js` 的真实规模**。真实数据（`data17.js:370-394`）tianyi / miku **各 9 条**（at3×3 + at6×3 + at9×3），且 `homeStories()` **无数量上限**、过滤条件仅 `at <= hearts && seen.indexOf(key) < 0`（`:622-625`），因此：

| 口径 | 模拟数据（实验用） | 真实 `data17.js` |
|------|--------------------|------------------|
| 默认 0 心 `divaStories()` | 0 | 0 |
| 9 心总返回 | 6 | **18**（每人 9 条） |
| 其中 `at===9` 子集 | 2（每人 1 条） | **6**（每人 3 条） |

已按真实规模重跑同一实验验证：默认 0 心 = 0、9 心总返回 = 18、`tianyi@9 = 3` / `miku@9 = 3`、at9 子集 = 6，且真实 `F21.ensure/heartsOf` 未被改写。断言取的是 `各 ≥1 条 at===9`，在两种规模下都稳过，**不依赖具体条数、不假阴性**。另核实 `world17.js:64-70` `field()` 取「第一个非 undefined/null/'' 的候选」，故 `mood: field(s,['mood','kind','tone'],'quiet')` 在当前数据下正确落到 `tone`（值 warm/playful/quiet），主理人「把 `tone` 放首位」的裁决是防将来加 `mood` 字段的语义漂移、**零行为变更**，不影响 A 组任何断言。

### 10.3 `regionLvSource/regionLvEffective` 未决项 → 双轨判定（不假阴性、不放宽红线）

**冲突来源**：主理人早一条裁决要求 `FX21.diagnostics()` 暴露 `regionLvSource:18` / `regionLvEffective:9999` 并「据此断言」；最新裁决「别再动 `world17.js` 已验收的部分」。`engineering-lead` 因此未加（只读核实 `grep -c` 为 **0**），已回传主理人请裁决，并明确「先别当成实现缺陷」。

若我保留原硬 FAIL 断言 `B.diagnosticsLvDual`，集成后必然挂，且属**误报**（裁决未定，非实现缺陷）。改为双轨：

- **字段已暴露** → 严格校验 `===18 && ===9999`（红线原样保留，任何错值仍 FAIL）；
- **字段未暴露** → 按**实质双值回退**：`DATA.FX21_ABYSS_REGION.lv===18`（数据源未改）且 `DATA.mapById('abyss').lv===9999`（运行时），这两条已由 `B.regionLvSource18` / `B.abyssLvEffective9999` 两条**独立硬断言**守住；回退成立则记 `B.diagnosticsLvDualPending` 为 **CONCERNS**（非 FAIL、不虚增 PASS），把「诊断字段未实现」这一未决项透明上报，待主理人书面批准。

**效果**：三条 lv 相关断言中，数据源 18 与运行时 9999 的红线一条未放宽；诊断字段这一形式契约不制造假阴性；主理人若裁决「补 3 行字段」，双轨自动走严格分支、CONCERNS 归零、测试无需再改；若裁决「书面豁免」，CONCERNS 逐条批准即可放行。**集成前** `dgl=null` → 走回退分支且实质双值也未成立 → 仍为待复测 FAIL，`CONCERNS=0` 不受影响。

### 10.4 源码格式修复（零行为变更，已严格验证）

前几轮 Edit 在 `test/regression21.js` 第 611 / 1019 行遗留 **104 处字面 `\n`**（B 组与 G 组整段被压成单行，各 4358 / 3556 字符）。与报告 `.md` 中的 `\n` 性质**不同**：页面内断言代码整体包在 `executeJavaScript(\`...\`)` 的**模板字符串**里，这些 `\n` 在模板求值时变为真实换行，`node --check` 通过且 240 项断言全部实际执行 —— 功能正确，只是可读性差。另有第 149 / 245 行各 1 处 `\n` 是正则 / 字符串内的**合法转义**，不能动。

处置：仅对这两行做二进制级 `字面 \n → 真实换行` 精确替换，保留另两处合法转义。**严格验证零行为变更**：
- 用备份脚本跑一次完整对照，还原前后 `TOTAL=239 PASS=97 FAIL=142`、`CONCERNS=0`、`CONSOLE_ERRORS=0` 完全一致；
- FAILED 明细逐条 `diff`，唯一差异是 `C.squareHidesEggNames` 的 detail 里广场 HTML 长度 `11711/11710/11708`（**运行时动态文本长度波动**，连跑三次各不相同），断言名与 PASS/FAIL 判定完全一致；
- 611/1019 行内 29 个新增断言名在还原后结果中全部命中，分组分布 A52/B26/G15/C14/D13/F12/E10 不变，H 组零 FAIL，无 `EXCEPTION`。

### 10.5 本轮定稿数字与门控

`node --check` 通过；**`TOTAL=240 PASS=97 FAIL=143`**、`CONCERNS=0 SKIP=0`、`CONSOLE_ERRORS=0`、无 `EXCEPTION`。较第三轮净增 1 项（`A.divaStoryPlayableAt9Hearts`），集成前为新对象缺失导致的预期 FAIL；143 项 FAIL 全属「待集成后复测」，H 组零 FAIL。

**门控判定不变**：设计评审 CONCERNS / 架构评审 PASS / 烟雾测试 CONCERNS / 回归 CONCERNS / **发布检查 FAIL（阻断）**。新增一条**待主理人裁决项**：`diagnostics()` 的 `regionLvSource/regionLvEffective` 是否补实现（10.3）；已按双轨处理，不阻塞挂载，但 CONCERNS 需书面批准。其余待办（旧断言同步 `regression7.js:33`、挂载顺序核验、集成态复跑 15 套旧回归 + 新回归全绿）不变。

### 10.6 `[fx17 scene bar]` 控制台噪音的精确归属（含一次错误推论的撤回）

`engineering-lead` 先纠偏归因、随后**主动撤回其中一条外推判断**；我读源码并做真实 DOM 实验独立复核，最终结论如下。**本报告保留正确的打印点与前缀切分，撤下「真实页面因渲染时机仍会打印」的错误成因**。

| 项 | 精确事实（复核后） |
|----|----------|
| 打印点 | `ui14.js:625`（`UI.renderSceneBar` 包装内）与 `ui14.js:699`（`afterRender` 内）各一处 `try { UI14.fixSceneBar(); } catch(e){ console.error('[fx17 scene bar]', e); }` —— 是 **catch 内的显式 `console.error`**，不是未捕获异常 |
| 抛出点与早退 | `ui14.js:583-584` `const bar = document.querySelector('.scene-bar'); if (!bar) return false;`，`:590` `bar.parentNode.insertBefore(row, bar)` 是**唯一**抛点。即「`bar` 非 null 且 `parentNode` 为 null」才可能抛 |
| 与 `ui.js:112` 的关系 | **无关**。`ui.js:112` 兜的是 `this.afterRender.forEach(fn => ...)`，其打印前缀是 `[afterRender]`（FX1.5 轮次 `ui2.js:149 appendExtras` 那条噪音才是它兜的），与本条是两条不同噪音，不可混为一谈 |
| Node vm 为何必现 | `fx21_chain.js` 的 DOM stub 把 `El().parentNode` 硬编码为 `null`，而 `document.querySelector()` 恒返回非 null Proxy，于是「bar 非 null + parentNode 恒 null」结构性地必抛 → 显式打印 3 次 |

**已撤回的错误推论（原写在本节与风险表 2b，现更正）**：先前据「显式 `console.error` 而非被吞异常」外推出「若 `renderSceneBar()` 在 `.scene-bar` 尚未插入文档时被调用（渲染时机 / 挂载顺序问题），真实页面仍会打印同前缀」—— **该推论不成立**：

- `document.querySelector()` 只返回**文档树内**的节点；文档树内任何元素都有**非 null** 的 `parentNode`（`document.documentElement.parentNode === document`），因此 `bar` 一旦被命中，`:590` 不可能因 `parentNode === null` 抛错。
- 若 `.scene-bar` 尚未插入文档，`querySelector` 返回 null，`:584` 直接 `return false`，**根本到不了 `:590`**。渲染时机无法制造「既脱离文档、又被 querySelector 命中」的中间态。

**独立验证**（集成前用 Electron 真实 DOM 跑的最小实验，非 Node vm stub）：`querySelector` 命中的节点 `parentNode` 为 `BODY`（非 null）；`documentElement.parentNode.nodeName === "#document"`；游离节点 `parentNode === null` 但 `document.querySelector('.scene-bar-detached') === null`（不可被查到）。DOM 规范层面证实这 3 条是**纯 vm stub 结构性假象**，真实页面不会以该成因复现。此为把 stub 实现细节误外推到真实 DOM 的教训，已纠正。

**质量侧处置（严格，不放宽、不改断言）**：
- `console-message` 过滤白名单**只豁免** Security / deprecated / Autofill / GPU / 404 类资源噪音（`regression21.js:28`），**不含 `[fx17 scene bar]`**；白名单继续不豁免是**严格无害**的，保持不变。`G.noPageConsoleErrors` 与 `node:consoleClean` 照常严格。
- 若 T9 挂载后 `CONSOLE_ERRORS` 非 0 且原文为 `[fx17 scene bar]`，**先读异常对象 `e.message` 的真实内容再定位** —— 那会是另一类异常，不能沿用 `parentNode=null` 的解释；把原文发 `engineering-lead` 联合排查。**排查方向不再写死为「渲染时机 / 挂载顺序」**。
- `engineering-lead` 原先承诺的「从 `ui17.js` 的 `afterRender` 时机侧错开」**已撤销**：没有需要错开的东西；`ui14.js`（红线）与 `ui17.js` 均不改。
- 集成前 `CONSOLE_ERRORS=0`（新文件未挂载，该路径不执行），与基线一致。

### 10.7 挂载状态独立交叉证据（engineering-lead 只读核对）

对 `index.html` 全文检索，与 `regression21.js` 的 `MOUNTED` / `MOUNT_ORDER` 诊断构成**两条独立路径**的交叉验证：已挂载的 FX1.5 文件为 `style15-art.css`(:9) / `data12.js`(:399) / `world12.js`(:428) / `ui12.js`(:429)；FX2.0 五个文件 `data17.js` / `world17.js` / `ui17.js` / `style21.css` / `style21-art.css` **全文 0 匹配**，与 `MOUNTED` 五项 false、`MOUNT_ORDER` 新文件全 `-1` 完全吻合。**143 项 FAIL 纯属 T5/T9 未挂载**，非脚本缺陷、非实现缺陷；挂完才有判据。本轮未改 `index.html`。

**门控数字不变**：`TOTAL=240 PASS=97 FAIL=143`、`CONCERNS=0 SKIP=0`、`CONSOLE_ERRORS=0`、无 `EXCEPTION`。10.6 为一次**错误推论的主动撤回与更正**（含真实 DOM 实验复核），10.7 为只读挂载交叉证据；两者均为文档校准，**未改任何测试断言、未改白名单、未改产品源码**。白名单不豁免 `[fx17 scene bar]` 的严格处置保持不变。

---

## 十三、集成后收口（挂载完成后的实测）

前面二～十章都是**集成前**的建议性判定。T9 把 `data17.js` / `world17.js` / `ui17.js` /
`style21.css` / `style21-art.css` 挂进 `index.html` 之后，这一节记录**实跑结果**，
以及集成过程中暴露出来的真问题。

### 13.1 十六套全量

| # | 套件 | PASS | FAIL | 总数 |
|---|------|------|------|------|
| 1 | `regression.js` | 67 | 0 | 67 |
| 2 | `regression6.js` | 49 | 0 | 49 |
| 3 | `regression7.js` | 83 | 0 | 83 |
| 4 | `regression8.js` | 94 | 0 | 94 |
| 5 | `regression9.js` | 67 | 0 | 67 |
| 6 | `regression10.js` | 46 | 0 | 46 |
| 7 | `regression11.js` | 44 | 0 | 44 |
| 8 | `regression12.js` | 66 | 0 | 66 |
| 9 | `regression13.js` | 130 | 0 | 130 |
| 10 | `regression15.js` | 157 | 0 | 157 |
| 11 | `regression16.js` | 81 | 0 | 81 |
| 12 | `regression17.js` | 57 | 0 | 57 |
| 13 | `regression18.js` | 104 | 0 | 104 |
| 14 | `regression19.js` | 103 | 0 | 103 |
| 15 | `regression20.js` | 26 | 0 | 26 |
| 16 | `regression21.js` | 211 | 0 | 211 |
| | **合计** | **1385** | **0** | **1385** |

控制台：16 套全部 `CONSOLE_ERRORS=0`（`regression19/20` 不打印该行，退出码 0）。
基线常量未动：`SCENES=25 / ITEM_LIST=407 / DATA.ITEMS=383 / collectTotal=318 /
CROPS=37 / PETS=16 / DIVAS=8 / SONG_TOTAL=33 / SX_GOSSIPS=15`（`G` 组逐条断言）。

### 13.2 `regression21.js` 重写说明（240 → 211）

集成过程中，编辑脚本按字符串切片替换时把 B～F 五个分组（含 A 组尾段）一起切掉了，
`TOTAL` 从 240 掉到 99。没有备份、也没有 git，因此五个分组按**真实 API 重建**：

- 分组：`A` 数据契约 / `B` 深渊第七区 / `C` NPC 归位与彩蛋门 / `D` 社区的家与好感门槛 /
  `E` 写信次日·钥匙·诀别信 / `F` 引导与文案 / `G` 基线不破坏 / `H` 视觉与 CSS 纪律 /
  `I` 星海剧场两套时钟（新增）。
- 断言数从 240 收敛到 211：旧稿里有一批围绕同一 helper 变量（`helpArr`/`sxArr`/`helpBody`）
  的重复读取，重建时按「一个真实契约一条」重写。
- 新增 13 条专盯本轮 bug 的断言，例如
  `I.bondNeedsCrossGameDay` / `I.bondGrowsNextGameDay` / `I.mikuUnlocksAtTwoHearts` /
  `I.mikuCardPlayable` / `I.lockedReasonHidesName` / `B.relicBonusEffective` /
  `B.relicBonusKeysKnown`。
- 重建时修正了 4 处**旧口径本身写错**的地方：`visibleHomes28`（实为 29，`caibao_god`
  被重复扣了一次）、`eggIds` 硬编码把常驻的晟轩/香菱当彩蛋、关系面板断言的是配置表
  而非渲染内容、`fx21Actions11`（`fx21DivaStory` 加入后实为 12）。

### 13.3 集成后暴露并修掉的产品缺陷

以下都不是测试口径问题，是真实玩家会看到的：

| # | 现象 | 根因 | 修法 |
|---|------|------|------|
| 1 | 星海剧场：洛天依之外的后续角色「达到条件仍然锁着」 | 开演用游戏内 `state.day`，每日次数与相处值「隔一天」用现实 `todayStr()`；同一现实日连睡多天 → 相处值永不增长 → 天依 0 心 → 后续全锁 | 统一到 `Diva.dayKey()`；`FX15.bondDay('diva')` 同步；村民保持现实日 |
| 2 | 结果页硬写「好感 +1♥」，心数其实没动 | UI 无脑 +1，真实心数只在攒够相处值时 +1 | 四个交互方法返回真实 `dh`，结果页附相处值进度 |
| 3 | 顶栏金币/幸福/爪印币数字永远不动 | `FX.refreshNumbers()` 只写一次 `data-raw`，之后永远按旧缓存格式化回写；`setText._lastText` 已更新 → 再也不重写 | 每次以当前文本为准（剥千分位），缓存随之前移 |
| 4 | 新遗物捡起来什么也不发生 | `data17` 的 10 件遗物只有叙事 `desc`，没有 `bonus` | 补 `rarity` / `bonus`（energy·draw·damage·maxHp·strength 词表）并把数值写进 desc |
| 5 | 攻略本同一页出现两遍，且提前亮出没讲过的标题 | 12 条攻略并进 `SX_TIPS` 后，`patchGuide` 仍往本子后追加一块 | 池子里已有 `g21_*` 就跳过追加 |
| 6 | 白天进社交页，好感列表只剩当前场景的一两人 | `applyPlacement` 把带 `data-id` 的**菜单行**也按在场与否藏掉 | 先判 `rDetail/rTalk/rGift/rEvent/rBouquet/rPropose/rDate/rHelp` 菜单行，跳过归位判定 |
| 7 | 未解锁歌姬的卡名是「？？？」，卡点却把下一位名字写出来 | `unlockState` 直接用 `prev.name` | 前一位未解锁时写「上一位」 |

### 13.4 旧回归口径同步（10 处，均为口径过期，非放宽）

见 `output/FX2.0-更新总览.md` 第十二节的对照表。要点：`MAPS 6→7`、`MAP_TOTAL 7`、
`SX_TIPS 25→37`、`ABYSS_RELICS 19→29`、`ABYSS_EVENTS 32→50`、
彩蛋门由「？」占位改为完全不出现、迁移事件的 `hint` 允许为空。

### 13.5 打包版实机

| 项 | 结果 |
|---|---|
| 便携版 | `build-FX2.0\星洛谷狂想曲-FX2.0.exe` **88,013,126 B** |
| 安装包 | `build-FX2.0\星洛谷狂想曲-FX2.0-安装包.exe` **95,229,402 B** |
| `_pkgcheck19.js` | **44 / 44 PASS**（遗物/事件计数已同步为 29/50） |
| `_pkgcheck21.js` | **27 / 27 PASS**（新挂载 5 文件、深渊第七区、彩蛋门、引导池、剧院解锁、HUD 数字） |
| 真实存档 | **被截图脚本写过一次，已按规则重建**（详见 13.7）；重建后 `coins 2350 / day 24 / unlockedScenes 14 / tianyi 0`，复跑截图脚本验证不再落盘 |
| 截图 | `test/_f21_miku.png`（初音已开演、顶栏 12,345 跟随） |

启动方式备忘：打包版必须 `env -u ELECTRON_RUN_AS_NODE -u NODE_OPTIONS` 再带
`--remote-debugging-port=9339`，否则 Electron 以 Node 模式解析参数，直接报
`bad option: --remote-debugging-port=9339` 并 exit 9。

### 13.6 本轮结论

**门控 PASS。** 16 套 1385 项全过、0 控制台错误、打包版两套实机校验 71 项全过。
修掉的 7 个缺陷里，1 / 2 是用户直接反馈的（剧院解锁、头顶数字），其余 5 个是集成后
按契约核对时发现并当场修的。

**但过程里有一次真实的存档事故，不算 PASS 的一部分，单独记在 13.7。**

### 13.7 存档事故与修复（如实记录）

**事故**：`test/_pkgshot21.js` 早期版本为了把初音截进画面，直接改内存态
（`state.coins = 12345`、`state.day`、`Diva.rec('tianyi').hearts = 2`、
`w.unlockedScenes = DATA.SCENES.map(...)`），随后调 `UI.renderWorld(true)`。
`renderWorld` 内部会 `saveSoon()` —— 600ms 后把这份内存态写进真实存档。
第二轮 `_pkgcheck19` 读到的 `coins` 从 2350 变成 12345，才暴露出来。

**为什么差点救不回来**：leveldb 里更早的历史记录被 Snappy 压缩，本机没有
`snappy / cramjam / zstandard / lz4`，解不开；`000005.ldb` 是更早格式，也不能用。
所以「从磁盘还原原值」这条路是断的，只能按游戏自身规则反推。

**修复**（`_pkgrestore.js` + 一次补丁，两个脚本用完已删）：

| 字段 | 处理 | 依据 |
|---|---|---|
| `coins` | 2350 | `_pkgcheck19` 首轮打印的快照值 |
| `unlockedScenes` | 14 个 | `DATA.SCENES.filter(s => World.reqMet(s.unlock))`，游戏自己的解锁规则 |
| `divas.tianyi.hearts` | 0 | `pts 4 / interactions 1 / days 只有 1 天`，FX1.5 三条件（`needPerHeart 4 / crossDay 1 / minInteractions 3`）算不出心 |
| `fx15.bonds.tianyi.hearts` | 0 | `bond()` 里 `real > hearts` 才抬升，被污染时抬到 2；对齐回 0 才能和 `divas` 一致 |
| `fx15.bonds.miku` / `divas.miku` | 删（`divas.miku` 会被 boot 重建为空档） | `pts 0 / interactions 0 / events 空`，是探针顺手建的 |
| `day 24` / `scene theatre` / `story.chapter 0` | 保留 | 与 `season.today 2026-11-09`、`ledger` 记到第 23 天、`weather snow` 自洽，判定为原值 |

**根因修复**：`_pkgshot20.js` / `_pkgshot21.js` 开头加安全闸 ——
`window.save = window.saveSoon = no-op`，并把 `localStorage['petfarm_save_v5']`
快照到 `window.__shotSnap`；收尾在**同一个同步块**里把快照写回并 `location.reload()`
（reload 会重建 JS 上下文，no-op 的 save 随之丢弃，不会残留）。

**验证**：改完后重跑 `_pkgshot21.js` → `GATE {"hasSnap":true}` /
`GATE_CLOSE reloaded`，盘上仍为 `coins 2350 / day 24 / unlockedScenes 14 / tianyi 0`，
没有被写成 `12345 / 25 个场景`。

**规矩**：以后任何要在真实 userData 下改内存态再渲染的脚本，
必须先掐 `save`，或者干脆用独立 `partition` 起一个假档。
「改内存 → 渲染」等于「写盘」，中间只隔 600ms。
