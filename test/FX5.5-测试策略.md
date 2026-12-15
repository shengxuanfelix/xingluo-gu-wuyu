# FX5.5 测试策略与质量门清单

版本：FX5.5 / v5.5.0　主题：三条证红 Bug 修复（B1/B2/B3）+ 常客来信扩展
负责人：严守真（quality-lead）　产出物：`test/regression55.js`（50 条断言）

> 本轮 QA **只写脚本 + Node 层静态检查**，不跑 Electron 全量门禁。
> 原因：项目已知坑「两个 Electron 批次并发会挂死」，全量门禁由主理人在 QA 交付脚本后**单批串行**执行。

---

## 一、被测对象与契约

### 1.1 三条已证红 Bug（主理人亲跑复现，结果真实）

| 编号 | 严重度 | 脏档注入 | 证红后果 | 修复后验收点 |
|---|---|---|---|---|
| B1 | **P1** | `world.npc[id].hearts = -1` | `townHTML/openNpcTalk` 的 `'♥'.repeat(-1)` 抛 `RangeError`；sanitize 后 hearts 仍 -1 | hearts 被夹到 **[0,5] 整数**，渲染不抛 |
| B2 | **P2** | `world.aviary.follower.id` 无效 | `undefined.emoji` `TypeError`（`Aviary.follower()` 查不到鸟） | 无效 follower **被清掉**；合法 id 保留 |
| B3 | **P2** | `w.daily.exchange` 跨天不重置 | 终身只能换 3 次 | `newDay` 后 exchange 归 0，**可再换 3 次** |

### 1.2 接口契约（写测试时按此契约；缺失对象用 typeof 守卫记 FAIL，不抛异常中断）

- `DATA.FX55_VERSION === '5.5.0'`；`DATA.FX55_TEXTS` / `DATA.FX55_CFG` / `DATA.FX55_LETTERS` 存在
- `FX55.ensure()` 归一 `w.fx55`；`FX55.cleanNpcHearts()`；`FX55.cleanFollower()`；`FX55.resetExchange()`；`FX55.letter()` → `{title, body, day}`
- `UI55` 存在，按钮 `z:` 前缀
- `style55.css` 零禁词；`index.html` 挂载顺序 `data55 < core < world55 < ui55 < boot`，`style55` 最后；`package.json.build.files` 含 `style55.css`
- 硬断言表不动：`ITEM_LIST 383 / collect 294 / 卡 60 / 歌姬 8 / DIVAS.events 35`（另锁 `SCENES 25 / NPCS 20 / PERSONA_TOTAL 28`）
- 包装链继承：`sanitizeLoadedState` 上同时有 `_fx54Wrapped` 与 `_fx55Wrapped`

---

## 二、测试用例表（regression55.js，共 50 条）

> 隔离假档：脚本开头清 localStorage + 快照真实存档 + `window.save/saveSoon/World.save` 置 no-op，收尾同步写回。
> 每次 `sanitizeLoadedState` 都会重置全局 `state`，故每段脏档用例后都用 `STATE0` 深拷贝还原，避免用例互相污染。

### A 静态契约（9 条，Node 层，不进 CDP）

| 用例名 | 断言 | 边界/意图 |
|---|---|---|
| `A.fourFiles` | 四个产物文件都存在 | data55/world55/ui55/style55 |
| `A.cssDiscipline` | style55.css 零禁词 | `!important/@keyframes/opacity/animation/transition/transform/is-full` |
| `A.cssLast` | style55 是最后一个 CSS 且在 `</head>` 前 | 紧跟 style54 之后 |
| `A.pkgFiles` | `build.files` 含 `style55.css` | 防打包漏文件 |
| `A.mountOrder` | data55 < core < world55 < ui55 < boot；world54<55、ui54<55 | 增量挂载顺序 |
| `A.version` | `FX55_VERSION = '5.5.0'` | 版本号锁定 |
| `A.cfgCoinZero` | `FX55_CFG.coinGain: 0` | 新玩法不产金币 |
| `A.zPrefixedSrc` | ui55 源码含 `data-id="z:` | 按钮命名空间隔离 |
| `A.noCoreEdit` | world55 未重定义 `advanceDay` / `state.day++` | 不改核心日切逻辑 |

### B 挂载 / 硬表（7 条，浏览器层）

| 用例名 | 断言 | 边界/意图 |
|---|---|---|
| `B.modules` | FX55 五个方法齐全 + UI55 存在 + 版本 5.5.0 | 缺失记 FAIL 不中断 |
| `B.dataObjects` | TEXTS / CFG / LETTERS 三对象存在且 LETTERS 非空 | 语料契约 |
| `B.cfgCoinZero` | 运行时 `FX55_CFG.coinGain === 0` | 双保险 |
| `B.wrapChain` | `sanitizeLoadedState` 同时带 `_fx55Wrapped` + `_fx54Wrapped` | **包装链继承** |
| `B.hotClean` | `FX29.rollDay` / `UI.renderWorld` 未被 FX55 污染 | 只包冷路径 |
| `B.historyKept` | FX54 的 `recordLine` 仍存活 | 增量不破坏历史层 |
| `B.hardTables` | ITEM 383 / collect 294 / 卡 60 / 歌姬 8 / events 35 + SCENES 25 / NPCS 20 / PERSONA 28 | **硬表零变动** |

### C 三条 Bug 修复（19 条）

**C1 B1 hearts（8 条）**：`-1→0`、`99→5`、`2.8→合法整数`、`'x'→合法整数`、边界 `5→5`、`'♥'.repeat(h)` 不抛、内存直连 `World.npc().hearts` 被夹、`town()` 渲染不抛。

**C2 B2 follower（5 条）**：脏档无效 id 被清、合法 id 保留、内存直连清理、`bird()`+`updateBird()` 渲染不抛、合法 follower 不被误删。

**C3 B3 exchange（6 条）**：`resetExchange()` 直接归零、连换 3 次计数=3、第 4 次被拦、`advanceDay(true)` 真跨天、`newDay` 后第 4 次成功（exchange=1）、`w.daily.day` 跟随时钟。

> 跨天测试**显式走生产路径** `advanceDay(true)`（内部 fire `newDay`），覆盖 Hooks 订阅 / 包装 `Quests.refresh` / 包装 exchange 三种实现；不靠直接改 `state.day` 假装跨天。

### D 常客来信（8 条）

| 用例名 | 断言 | 边界/意图 |
|---|---|---|
| `D.shape` | 返回 `{title:string, body:string, day:int}` 且非空 | 只读短笺结构 |
| `D.day` | `L.day === state.day` | 日字段对齐 |
| `D.sameDayIdempotent` | 同日两次调用结果逐字节相同 | 同日幂等 |
| `D.coinZero` | 调用后金币不变 | 不发钱 |
| `D.deterministic` | 清空 `w.fx55` 后同一天仍拿到同一封 | **确定性** |
| `D.nextDay` | 跨到 401 天后 `L.day===401` | 一天一封 |
| `D.backSameDay` | 回到 400 天仍拿到原信 | 日粒度缓存 |
| `D.economyConserved` | coins/petCoins/crystal/gems/petFood/bank 全不变 | 金币结晶守恒 |

### E 守恒与稳定性（3 条）+ F UI（3 条）+ Z（1 条）

- `E.cleanNoEconomy / E.longRunNoEconomy / E.allFinite`：清洗不产币、连跑 12 天不产币、无 NaN/Infinity。
- `F.ui55Exists / F.cardRenders / F.zPrefix`：UI55 存在、卡片能渲染、按钮 `z:` 前缀（源码 + 动态双验）。
- `Z.consoleClean`：全程无 console error。

---

## 三、运行方式与输出约定

- 每套输出 `TOTAL=n PASS=n FAIL=n CONSOLE_ERRORS=n`，`_runall.sh` **只认 `TOTAL=` 开头行**；失败项以 `  ✗ ` 前缀打印，便于日志抓取。
- `regression55` 已加入 `test/_runall.sh` 的 `SUITES`（Edit 追加，未动其他套）。
- 单套独立 `user-data-dir`，不碰玩家 `%APPDATA%\stardew-pet-farm`。

---

## 四、已知盲区（写进报告，不假装覆盖）

1. **QA 侧未跑 Electron 全量门禁**：本轮受「两批 Electron 并发挂死」约束，50 条断言的**运行时结果由主理人统一执行后确认**。QA 只完成 `node --check`（已通过）。
2. **无真机 APK 验证**：移动端（Android）构建与六视口视觉未在 QA 侧执行；若本轮涉及移动版，需发布侧补做。
3. **无人工 Playtest 签收**：来信文案的语气、可读性、剧透边界由设计侧（design-strategist）把关，QA 只验结构 determinism/幂等/守恒，不做主观文案评审。
4. **生产代码尚未就位**：脚本编写时 `data55/world55/ui55/style55` 由工程侧并行落地，QA 按契约先写测试；若工程实现与契约存在命名偏差（如来信卡片方法名），`F.cardRenders` 可能报错，属契约对齐问题而非产品缺陷，需与主理人确认后调整测试。
5. **打包版 asar 未在 QA 侧验证**：`A.pkgFiles` 只做静态包含检查，真正的 `pkgcheck` 全量由发布侧执行。
6. **脏档形状假设**：B2 按契约假设脏档 `follower` 为 `{id:...}` 对象；若工程侧用 uid 字符串存储，`C2.sanitizeValidKept` 的合法样本断言需同步调整。

---

## 五、最终门禁清单（供主理人执行）

> ⚠️ **必须单批串行**：不要同时开两个 Electron 批次（已知挂死坑）。

### 5.1 单套快速验证（先看 regression55 是否全绿）

```bash
cd D:/WorkBuddy/farm-pet
./node_modules/.bin/electron test/regression55.js --user-data-dir=/tmp/fxrun-reg55 2>&1 | grep -E "^(TOTAL=|FAILED:|  ✗ )"
```

判定：`TOTAL=50 PASS=50 FAIL=0 CONSOLE_ERRORS=0` → PASS；任一 FAIL → 按失败名定位（C1/C2/C3 对应三条 Bug）。

### 5.2 全量门禁（主理人统一执行）

```bash
cd D:/WorkBuddy/farm-pet
bash test/_runall.sh
```

签收条件：
- [ ] `ALL TOTAL` 行的 `FAIL=0`、`BAD: none`
- [ ] `regression55 TOTAL=50 PASS=50 FAIL=0 CONSOLE_ERRORS=0`
- [ ] `regression54`（历史包装链）仍全绿，`_fx54Wrapped` 未被冲掉
- [ ] `B.hardTables` 硬表零变动（ITEM 383 / collect 294 / 卡 60 / 歌姬 8 / events 35）
- [ ] CSS 纪律零禁词、挂载顺序正确、`style55.css` 在 `build.files`
- [ ] 打包版 `pkgcheck`（含 style55.css）与 asar 双端逐字节一致（发布侧）
- [ ] 无真机 APK 时，报告里明确标注该盲区（不得写成"已验证"）

### 5.3 质量门判定口径（advisory）

- **PASS**：以上全绿，可进入发布收口（release-ops-lead）。
- **CONCERNS**：仅盲区项未覆盖（如无 APK），功能断言全绿 → 由用户决定是否放行。
- **FAIL**：任一 B1/B2/B3 证红复现、来信发钱 / 非幂等 / 非确定性、硬表被污染、包装标记丢失 → **不得放行**，退回工程侧。

> 质量门是建议性门控（advisory）。最终发布签字由用户决定。
