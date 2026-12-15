# FX5.3 验收标准与测试策略
### 《星洛谷狂想曲》QA 诊断 · 可测验收条件 · Playtest 设计 · 质量门

| 项 | 内容 |
|---|---|
| 文档角色 | 质量保障与测试（quality-lead / 严守真） |
| 事实基线 | 工程主版本 5.2.0；FX5.3 增量层已落地源码与回归，**未 bump 版本、未打包** |
| 回归基线 | 44 套串行 / PASS ≈ 4417+ / FAIL 0（FX5.2 报告 43 套 4417；`_runall.sh` 现有 44 套含 regression53） |
| FX5.3 实测 | `_fx53_probe` 22/22、`regression53` 47/47、`_smoke53` 全绿、六视口 368/0、CSS 禁用属性 0 |
| 本文判定 | **源码层 PASS / 交付层 FAIL（未打包、未 bump）**；详见第 0 节 |
| 证据方式 | 断言与结论均来自实际源码阅读（`js/data53.js`、`js/world53.js`、`js/ui53.js`、`js/world50.js`、`js/world18.js`、`test/regression53.js`、`test/_runall.sh` 及各版质量门报告）；推理项明确标注「风险/待裁决」，不与实测混淆 |

---

## 0. 执行摘要与质量门判定

FX5.3「回响挑战」在**源码与测试层面是健康的**：47/47 回归、硬断言表零变动、热路径零触碰、金币守恒、隔离假档无污染。它补上了 FX5.0 质量门自己留的接缝（"通关即断裂"需另写奖励链）与 FX5.2 留的接缝（`.broken` 缺取回入口）。

但从**可交付性**看，当前状态是 **FAIL**：FX5.3 全部改动只在源码与回归里，主版本仍 5.2.0，`verChip` / `_pkgcheck38` / `_artifacts40` 未同步，无新 NSIS/APK 产物。**玩家侧拿不到任何一个已修复的东西**——包括最关键的"通关后还有事可做"。因此本版所有"已修复"结论只能记为「源码已证绿，交付未证」。

三个最高优先级质量风险（详见第 1 节）：

1. **P0｜FX5.3 未打包交付**——结构性空洞的修复对玩家零触达，质量门在交付层不成立。
2. **P0｜"通关即断裂"的填充效果无真人 Playtest**——机制绿 ≠ 长线动机成立；且满环后行为（ring 5 可无限复刷结晶）在设计与测试上都是未定义边界。
3. **P1｜APK 无真机验证 + 便签/语料读感无真人留存**——移动端与文案读感是系统性盲区，静态断言覆盖不到。

---

## 1. 影响完成度与可玩性的关键问题清单

严重度定义：**P0** = 阻塞交付或核心目标落空；**P1** = 显著影响体验/数据安全的已知缺口；**P2** = 边界未定义或覆盖缺口，需排期但不阻塞当前发版。

| 编号 | 级别 | 问题 | 证据来源 | 影响 |
|---|---|---|---|---|
| K-01 | **P0** | FX5.3 未 bump 版本、未打包；`verChip`/`_pkgcheck38`/`_artifacts40`/`_runall` 同步未完成，双端安装包仍是 FX5.2 旧产物 | `test/FX5.3-改动说明.md` §一、§六；`package.json` 主版本 5.2.0 | "通关即断裂"与".broken 无恢复入口"两个已修接缝对玩家**零触达**；交付层质量门 FAIL |
| K-02 | **P0** | "通关即断裂"长线空洞的填充效果无真人验证；机制绿不等于玩家愿意每天回来 | `test/FX5.0-系统设计.md` P4；`test/FX5.0-质量门报告.md` §七；`js/world50.js:180` 短路原文 | 若回响挑战动机不成立，则 5.2→5.3 的核心卖点落空，长线留存无改善 |
| K-03 | **P1** | 满环后行为未定义且未测：`settle()` 把 `ring` 夹到 `maxRing=5`，但 `start()`/`settle()` 都**不拦截已满环再进局**；ring 5 可每日 `start`+`settle` 拿 `12+(5-1)×4=28` ×赌注倍率的结晶，无终点 | `js/world53.js:74-82,92,99-100`；`regression53.js` 仅 `G.ringCap` 断言 `ring<=maxRing`（第 200 行） | "5 环累进"可能是软上限而非终点；既是设计口径问题，也是覆盖缺口（假绿） |
| K-04 | **P1** | 第 5 件遗物 `ring_coinrow` 的 `+2 结晶`在**首次** ring 5 结算时拿不到：增益在"本环解锁遗物入 `f.relics`"之前计算，故 `+2` 只在满环后复跑才生效 | `js/world53.js:99-116`（gain 计算先于 `earned` 入列）；`js/data53.js:27` | 遗物"带回即生效"的预期落空；与 K-03 叠加，遗物价值绑定在未定义的复跑行为上 |
| K-05 | **P1** | APK 从未真机验证（本机无 adb/模拟器），仅有静态签名与条目校验 | `test/FX5.2-质量门报告.md` §七；`test/FX5.0-质量门报告.md` §七 | 移动端启动/触控/存档在真实设备上无证据，双端交付一半无验证 |
| K-06 | **P1** | 便签文本池标 `[PLACEHOLDER]`、语料"读感/分寸"无真人留存；FX5.3 新增 10 条语料同样无真人验证 | `test/FX5.0-系统设计.md` "便签文本池大小 未 playtest"；`test/FX5.3-改动说明.md` §六；`js/data53.js` `FX53_LINES` | 机制生效但玩家读不懂/觉得机翻腔/剧透，P1 信息支柱（线索可读可验证）落空 |
| K-07 | **P2** | `restoreBroken()` 只做字符串搬运，不校验 `.broken` 内容合法性；截断/恶意 `.broken` 会覆盖主存档 | `js/world53.js:184-197`；`regression53.js` F 组仅用合法 JSON | 二次确认后"找回坏档"可能把主档换成不可解析内容（数据安全边界） |
| K-08 | **P2** | `patchMod` 的 `nodes` 是**加法**：在 `FX22.mod()` 已把 `nodes` 夹到 ≤6 之后再加（赌注 listen +1、遗物 lantern +1 可叠 +2），可突破历史不变量 `nodes≤6` | `js/world18.js:229`（`Math.min(6,...)`）；`js/world53.js:141-151`；`regression53.js E.modListen` 仅断言 `>=` 而非上界 | 段数可能到 8，超出原系统设计上界；现断言假绿风险 |
| K-09 | **P2** | 回归汇总存在已知少算：`_runall.sh` 只认 `TOTAL=` 开头行，FX5.2 报告记录 `ALL TOTAL=4368` 漏算 reg6 的 49 | `test/_runall.sh:19-22`；`test/FX5.2-质量门报告.md` §一 | 门禁若只读 grand total 会低估覆盖量；应以逐套行核对 |
| K-10 | **P2** | 历史层已有未修边界（做空无到期与借贷成本、离线 30 天行情只结一次、`f.frozen` 单标量、挂单口径、isBoss off-by-one、8 层/12 层口径、固定种子中断不恢复、战斗随机不受控） | `test/FX5.0-质量门报告.md` §七（8 项）；`test/FX5.2-质量门报告.md` §七 | 8 项经济边界留档未闭环；非本版引入，但属长期完成度欠账 |

> 说明：K-03/K-04/K-08 是本次 QA 源码审查**新发现**的边界问题，尚未写入任何质量门报告，建议作为 FX5.3 打包前的裁决项或 FX5.4 候选。

---

## 2. 扩展内容模块的验收标准（可测、有边界值）

以下标准从本项目既有纪律中蒸馏，适用于任何**新增玩法方向或内容模块**（FX5.4 起）。每条给出可测判据与边界值；「判定」栏区分**阻断门**（不过不得发版）与**建议门**（记录并排期）。

| AC | 验收条件 | 可测判据（含边界值） | 验证脚本/方法 | 判定 |
|---|---|---|---|---|
| AC-1 | 挂载顺序正确 | `index.html` 中 `js/dataNN.js` 位置 < `js/core.js`；`js/worldNN.js` < 依赖 UI 层；`js/uiNN.js` < `js/boot.js`；`styleNN.css` 是最后一张样式表且位置 < `</head>` | 静态 `indexOf` 比较（不用正则，避开 CDP 串吃 `\s`）；`regression53 A.order/A.cssLast` | 阻断 |
| AC-2 | 交付清单同步 | `package.json build.files` 含新 css；`verChip`、`_pkgcheck38` asarVersion 链首、`_artifacts40` FILES/index/order 全部升到新版本 | `_pkgcheck38.js`、`_artifacts40.js` | 阻断 |
| AC-3 | 硬断言表零变动 | `SCENES=25`、`NPCS=20`、`PERSONA_TOTAL=28`、`Object.keys(ITEMS).length=383`、`collectTotal=294`、`DIVAS=8`、`DIVAS.events 合计=35`；**用数值比较，不写死当前版本号** | `regression53 B.hardTables`；`_fxNN_probe.js` | 阻断 |
| AC-4 | 金币守恒 | 新增模块结算前后 `state.coins` 严格相等；模块源码中 `state.coins` 无 `[+\-]?=` 赋值；配置 `coinGain=0` | `regression53 D.coinsUnchanged/G.noCoinMutation/A.coinZero` | 阻断 |
| AC-5 | 隔离假档无污染 | 测试开头把 `window.save`/`window.saveSoon`/`World.save` 置 no-op 并快照 `localStorage`；收尾同一同步块写回；跑前后玩家主档字节一致 | 人工核对测试源码 + 跑后检查 `petfarm_save_v5` | 阻断 |
| AC-6 | 包装幂等 + 历史标记继承 | 新包装函数带 `_fxNNWrapped`；`keep()` 复制 `prev` 上**所有** `_fx*` 标记；历史 `_fx50Wrapped`/`_fx36Wrapped` 不丢 | `regression53 B.wraps/B.historyKept` | 阻断 |
| AC-7 | 热路径不碰 | 不在 `FX29.rollDay`、`UI.renderWorld`、`FX22.endRun` 上做赋值包装；新 world 层去注释后无 `rollDay`、`endRun\s*=` | `regression53 A.noHotWrap/B.hotClean` | 阻断 |
| AC-8 | 按钮与动作接线 | 新按钮 `data-id` 一律 `z:` 前缀；`_actcheck` 静态未接=0、渲染未接=0；DOM 可打开/关闭浮层，选项数=配置数 | `_actcheck.js`/`_actscan.js`；`regression53 A.prefixedIds/H.*` | 阻断 |
| AC-9 | CSS 纪律 | 禁用属性命中 0：`!important`、`@keyframes`、`opacity`、`animation`、`transition`、`transform`、`is-full`（注释也不含） | `regression53 A.cssDiscipline`；`_fx49_style.js` | 阻断 |
| AC-10 | 状态懒建自愈 | `ensure()` 对脏类型自愈：`ring/best` 非有限数→0、`relics` 非数组→`[]`、`mode` 非布尔→false、`day/crystalTotal` 非有限数→0；构造 ≥6 种脏形状全过 | 单元探针（建议新增，见 3.4）；`world53.js:33-47` | 建议 |
| AC-11 | 结算幂等 | 同一局重复 `settle()` 第二次返回 `skipped===true` 且结晶不二次发放；失败态清 `mode` 不留悬挂 | `regression53 D.settleIdempotent/D.loseNoAdvance` | 阻断 |
| AC-12 | 确定性随机 | 经济/奖励路径只用 FNV+雪崩 hash，禁 `Math.random`；同输入同输出 | 静态 grep + 双跑比对 | 阻断 |
| AC-13 | 汇总行契约 | 新套输出以 `TOTAL=` 开头的唯一汇总行，含 `PASS`/`FAIL`/`CONSOLE_ERRORS`；可独立单跑且纳入 `_runall.sh SUITES`；单套 <240s | `regression53` 第 239 行；`_runall.sh` | 阻断 |
| AC-14 | 文案纪律 | 新文案零中英文冒号/破折号/翻案句/洞察路标/商业黑话/拔高词；不剧透（只写"现在在哪/物件状态"） | `_fx49_style.js`；`_smoke53.js`；真人读感见 4.2 | 建议 |
| AC-15 | 六视口与打包版 | `mobile/verify.js` 六视口 PASS/FAIL=PASS；`_pkgcheck38` 打包版 asar 校验全过；`_artifacts40` 双端逐字节一致 | `_diag41.js`、`_pkgcheck38.js`、`_artifacts40.js` | 阻断 |

**范围边界声明**：AC-1~AC-15 是"新增层不破坏存量"的**防御性验收**，不替代新玩法自身的**正向验收**。任何新增玩法方向必须另附"玩法契约表"（像第 3 节那样），明确解锁条件、累进规则、资源守恒、失败态与终局态，否则不予签收。

---

## 3. FX5.3 回响挑战 · 完整测试用例表

### 3.0 被测契约（跑前写死）

- **PASS**：主线未通关不可解锁；通关后每环累进、结晶走 `FX33.crystalAdd`、金币 0；专属遗物独立不进 `ABYSS_RELICS`；赌注真实影响 `mod()`；坏档可取回；历史包装标记全继承；硬断言表不动；热路径不碰；结算幂等。
- **FAIL**：未通关可进 / 同日重复刷环 / 金币变动 / 遗物污染硬表 / 旧包装标记丢失 / 按钮裸 `data-id` / 结算重复发结晶 / 满环后可无限刷（待裁决项，见 TC-N1）。

结晶期望值公式（来自 `js/world53.js:99-106` + `js/data53.js`）：
`gain = max(0, round( (12 + (ring-1)×4) × betMul + Σ已入列遗物crystalBonus ))`

### 3.1 A/B 静态与接线（已覆盖：A 组 10 项 + B 组 5 项）

| TC-ID | 场景 | 前置 | 步骤 | 预期（可测） | 对应断言 |
|---|---|---|---|---|---|
| A-01 | 四层文件存在 | — | 检查 `data53/world53/ui53/style53` | 四文件均存在 | `A.fourFiles` |
| A-02 | CSS 纪律 | — | 正则扫 `style53.css` | 7 类禁用属性命中 0 | `A.cssDiscipline` |
| A-03 | CSS 最后挂载 | — | 比较 `indexOf` | `style51 < style53 < </head>` | `A.cssLast` |
| A-04 | 打包清单 | — | 查 `package.json` | 含 `"style53.css"` | `A.pkgFiles` |
| A-05 | 脚本顺序 | — | 比较 `indexOf` | data53<core、world53<ui46、ui53<boot | `A.order` |
| A-06 | 版本标记 | — | 静态匹配 | `FX53_VERSION = '5.3.0'` | `A.version` |
| A-07 | 金币配置 | — | 静态匹配 | `coinGain: 0` | `A.coinZero` |
| A-08 | 遗物隔离 | — | 静态匹配 | 有 `FX53_RELICS`，无 `ABYSS_RELICS.push` | `A.relicsIsolated` |
| A-09 | 热路径静态 | — | 去注释后匹配 | 无 `rollDay`、无 `endRun\s*=` | `A.noHotWrap` |
| A-10 | 按钮前缀 | — | 静态匹配 | 有 `data-id="z:`，无裸 `data-id` | `A.prefixedIds` |
| B-01 | 模块挂载 | 页面加载 | `typeof` 守卫读 `FX53.settle`/`UI53.echoCard`/`DATA.FX53_VERSION` | 全存在且版本=5.3.0 | `B.modules` |
| B-02 | 两层包装 | 加载后 | 读 `_fx53Wrapped` | `FX22.mod` 与 `FX22.finishHook` 均已包装 | `B.wraps` |
| B-03 | 历史继承 | 加载后 | 读 `_fx50Wrapped`/`_fx36Wrapped` | 均在 | `B.historyKept` |
| B-04 | 热路径运行 | 加载后 | 读 `FX29.rollDay._fx53Wrapped`/`UI.renderWorld._fx53Wrapped` | 均为 false | `B.hotClean` |
| B-05 | 硬断言表 | 加载后 | 数值比较七个表 | 25/20/28/383/294/8/35 全等 | `B.hardTables` |

> **CDP/模块陷阱提醒**：注入串会吃掉 `\s`/`\d`，故静态断言用 `indexOf`/字面量或 `Number()`；模块内 `const` 不挂 `window`，运行时断言必须用 `typeof FX53!=='undefined'` 守卫，否则 `ReferenceError` 假红。

### 3.2 C/D 解锁、累进、金币、每日、幂等、失败态（已覆盖：C 3 项 + D 11 项）

| TC-ID | 场景 | 前置 | 步骤 | 预期（可测） | 对应断言 |
|---|---|---|---|---|---|
| C-01 | 未通关锁 | 干净未通关：`fx53.ring=0`、`echo.clearedDay=0`、`abyss().cleared=false` | 调 `unlocked()` / `start('steady')` | `false` / `ok===false` | `C.lockedBeforeClear`、`C.startDeniedBefore` |
| C-02 | 通关解锁 | `echo.clearedDay=7` | 调 `unlocked()` | `true` | `C.unlockedAfterClear` |
| D-01 | 开环 | 已解锁、当日未推进 | `start('steady')` | `ok=true`、`bet='steady'`、`mode=true`、`settled=false` | `D.startOk` |
| D-02 | 首环结算 | D-01 后 | `settle(true)` | `ring=1`、`ok=true`、`crystal=12`（基础 12×1） | `D.ring1`、`D.crystalPositive` |
| D-03 | 结晶走 FX33 | 记录 `FX33.crystals()` 前后 | `settle(true)` | 增量 === 返回值 `gain` | `D.crystalViaFx33` |
| D-04 | 金币守恒 | 记录 `state.coins` | 全流程 | `state.coins` 前后严格相等（边界：0 变动） | `D.coinsUnchanged` |
| D-05 | 每日一次 | 同日已结算 1 环 | 再 `start('steady')` | `ok=false`（`msg=dailyDone`） | `D.dailyBlock` |
| D-06 | 跨日 + 深赌注 | `state.day+1` | `start('deep')`+`settle(true)` | `ring=2`、`crystal=(12+4)×1.5=24` | `D.startDeep`、`D.ring2`、`D.deepMoreCrystal` |
| D-07 | 结算幂等 | ring 2 已结算、`mode=false` | 再 `settle(true)` | 第二次 `skipped===true`、结晶不再增 | `D.settleIdempotent` |
| D-08 | 失败不推进 | `state.day+1`，`start('steady')` | `settle(false)` | `ok=false`、`crystal=0`、`ring` 保持 2、`mode=false`（无悬挂） | `D.loseNoAdvance` |

**结晶边界值速查表**（首通路径，遗物 `crystalBonus` 尚未入列时不加 `+2`）：

| 环 | 赌注 | 计算 | 期望结晶（首通） |
|---|---|---|---|
| 1 | steady | `12 × 1` | 12 |
| 2 | deep | `(12+4) × 1.5` | 24 |
| 3 | listen | `(12+8) × 0.85` | 17 |
| 4 | steady | `(12+12) × 1` | 24 |
| 5 | deep | `(12+16) × 1.5`（`coinrow +2` 此时尚未入列） | 42 |

### 3.3 E/F/G/H 遗物、赌注、坏档、守恒、可见性（已覆盖：E 4 + F 4 + G 4 + H 5 + Z 1）

| TC-ID | 场景 | 预期（可测） | 对应断言 |
|---|---|---|---|
| E-01 | 遗物解锁 | `ring=2` 时 `relics.length>=2` | `E.relicsUnlocked` |
| E-02 | 不污染硬表 | `FX53_RELICS` 每个 id 都不在 `ABYSS_RELICS` | `E.noAbyssPollution` |
| E-03 | 深赌注 mod | deep 局 `hpMul>m0.hpMul`、`dmgMul>m0.dmgMul` | `E.modDeep` |
| E-04 | 听赌注 mod | listen 局 `nodes>=m0.nodes`（**仅下界**，上界缺口见 TC-N3） | `E.modListen` |
| F-01 | 空坏档 | `.broken` 为空 → `brokenRaw()===''`、`restoreBroken().ok===false` | `F.noneWhenEmpty` |
| F-02 | 有坏档 | 写入 `.broken` → `brokenRaw().length>0` | `F.hasRaw` |
| F-03 | 取回写回 | `restoreBroken().ok===true` | `F.restored` |
| F-04 | 内容正确 | 主 key 的 `day` == 坏档的 `day`（9） | `F.dayRestored` |
| G-01 | 数值有限 | `ring/crystalTotal/best` 均 `isFinite` | `G.allFinite` |
| G-02 | 遗物唯一 | `new Set(relics).size === relics.length` | `G.relicsUnique` |
| G-03 | 环上限 | `ring <= FX53_CFG.maxRing(5)` | `G.ringCap` |
| G-04 | 无金币赋值 | `String(settle)` 中无 `state.coins` 赋值 | `G.noCoinMutation` |
| H-01 | 浮层打开 | `fx53Open('z:open')` → `#fx53Sheet` 存在 | `H.sheetOpened` |
| H-02 | 三条赌注 | `#fx53Sheet .fx53-bet` 数量=3 | `H.threeBets` |
| H-03 | 浮层收起 | `fx53Fold()` → `#fx53Sheet` 不存在 | `H.sheetFolded` |
| H-04 | 准备页卡 | `UI22.prepCard()` 含 `fx53-card`、含 `data-id="z:` | `H.cardInPrep`、`H.cardPrefixed` |
| Z-01 | 控制台干净 | 过滤白名单后 `CONSOLE_ERRORS=0` | `Z.consoleClean` |

### 3.4 建议新增用例（QA 补齐覆盖缺口，当前 47 项未含）

| TC-ID | 优先级 | 场景 | 步骤 | 预期（可测） | 动机 |
|---|---|---|---|---|---|
| TC-N1 | P1 | 满环后再进局 | 推到 ring 5 → 次日 `start('steady')`+`settle(true)` | **待设计裁决**：若 ring 5 为终点，应 `ok===false` 且结晶 0；若为日常结晶来源，应明确日上限与文案 | K-03 |
| TC-N2 | P1 | 第 5 遗物生效时点 | ring 4 结算后查 `crystalBonus` 是否计入；ring 5 首通查是否计入 | 期望"解锁当次即生效"则首通 ring 5 应含 `+2`；否则须在 UI 说明"下次起生效" | K-04 |
| TC-N3 | P2 | nodes 上界不变量 | 构造 `FX22.mod().nodes=6` + listen(+1) + lantern(+1) | 断言 `nodes<=6`（若保留原不变量）或显式提升上界并同步 `world18.js:229` | K-08 |
| TC-N4 | P2 | 恶意/截断 `.broken` | 写入 `'{bad json'` 到 `.broken` → 调 `restoreBroken()` | 应拒绝（不覆盖主档）或清洗后再写；主档字节不变 | K-07 |
| TC-N5 | P2 | 二次确认取消 | stub `window.confirm` 返回 false → 触发 `fx53Restore` | 不写主档、不 reload | K-07 |
| TC-N6 | P2 | 未解锁 UI 不剧透 | 未通关调 `echoCard()` | 含 `locked` 文案，**不含** `fx53Open` 按钮、不含"第 12 层"等条件细节 | AC-14 |
| TC-N7 | P2 | 时钟回拨 | 记录 `f.day` → 把 `state.day` 调小 → `start()` | 不应因回拨绕过每日一次（用 `best`/最大日 比较而非纯相等） | D-05 边界 |
| TC-N8 | P2 | win 参数严格性 | `settle(1)` / `settle('true')` | 非严格 `true` 一律视为失败（`win !== true` 分支），不推进、不发结晶 | `world53.js:89` |

---

## 4. Playtest 设计

> 两个空洞：「通关即断裂」（机制绿但长线动机未证）、「文本读感无验证」（文案可读/分寸未证）。以下为**待执行方案**，当前状态为 **NOT RUN（缺真人样本）**；执行后据观测指标签收。

### 4.1 Playtest A —— "通关即断裂"填充效果验证

**目标**：验证 FX5.3 回响挑战是否真的让玩家在 12 层通关后"还有事可做、还愿意明天回来"，而非仅是机制上存在。

**参与者**：6–8 人，两组——
- 老玩家组 3–4 人：构造存档到已通关态（`echo.clearedDay>0`、`abyss().cleared=true`、`fx53.ring=0`）。
- 新玩家组 3–4 人：加速到解锁态，避免 12 层手动通关耗时。

**方法**：出声思维（think-aloud）+ 任务脚本 + 半结构化访谈；全程录屏与计时。

**任务脚本**：
1. 不提示，请玩家"看看游戏里有没有什么新东西可以玩"——记录是否发现回响卡、耗时。
2. 请进入回响，选一条赌注并说明理由——记录三条赌注是否都被考虑、理由是否对应"性质差异"而非"数值大小"。
3. 完成一环——记录是否理解"结晶、不产金币、每日一环"。
4. 询问"明天还想再来一环吗"——5 分量表 + 理由。
5. 直接问"打通 12 层之后，你觉得接下来还能玩什么？"——记录是否自发提到回响。

**观测指标与通过线**：

| 指标 | 定义 | 通过线 |
|---|---|---|
| 入口发现率 | 无提示 60s 内找到回响卡的人数比 | ≥ 75% |
| 首环完成率 | 无提示完成第 1 环的人数比 | ≥ 80% |
| 赌注理由可复述率 | 能说出≥2 条赌注"性质差异"的人数比 | ≥ 70% |
| 次日回访意愿 | 第 4 步 5 分量表均分 | ≥ 4.0 |
| 断裂感出现数 | 访谈中主动提及"通关后没事干/没目标"的人数 | ≤ 1 / 8 |
| P0 卡点 | 任一步 >90s 无进展 | 0 个 |

**判定**：全部达标且无 P0 卡点 → PASS；出现任一 P0 卡点 → FAIL；指标部分不达标 → CONCERNS + 迭代项。

### 4.2 Playtest B —— 文本读感与分寸验证

**目标**：验证便签语料（含 FX5.0 的 `[PLACEHOLDER]` 池与 FX5.3 的 `FX53_LINES` 10 条）是否"读得懂、不剧透、不机翻腔"，支撑 P1 信息支柱。

**参与者**：5–6 人，含 2 名非玩家（测纯读感，排除老玩家脑补）。

**材料**：`FX53_LINES` 10 条、`FX53_TEXTS` 关键条、便签 18 条（按 FX5.0 设计的 6 类×3 句）。

**方法**：朗读复述 + 三问卡 + 5 分量表。每条文本问：(a) 这句在说什么？(b) 它暗示你该做什么/触发条件吗？(c) 有没有不通顺或像在说教？

**观测指标与通过线**：

| 指标 | 定义 | 通过线 |
|---|---|---|
| 复述准确率 | 能正确说出"现在在哪/物件状态"的比例 | ≥ 85% |
| 误读为条件/次数率 | 把文本理解成触发次数或剧透的比例 | ≤ 10% |
| 语感差评分 | 不通顺/拔高/机翻腔 5 分量表均分 | ≤ 2.0 |
| 与 state 矛盾数 | 构造 60 天轮转对照，文本声称与真实 state 矛盾数 | = 0 |
| 重复间隔 | 60 天轮转中同一句重复的最小间隔 | ≥ 5 天 |

**判定**：复述准确率、矛盾数、重复间隔三项必达；语感差评分超标 → CONCERNS 并列出待改句。

> 与自动化的衔接：`重复间隔≥5天` 与 `与 state 矛盾数=0` 可先由构造性单测过滤（对齐 FX5.0 的 PLACEHOLDER 验证路径），真人测试聚焦"读感/分寸"这两项静态断言覆盖不到的维度。

---

## 5. 回归与质量门策略

### 5.1 新增内容如何不破坏 44 套历史回归

**ADD-ONLY 原则**（FX5.3 已示范，后续沿用）：
1. **独立常量**：新配置/语料放 `dataNN.js` 独立常量，绝不 push 进 `DATA.ABYSS_RELICS`/`ITEM_LIST`/`SCENES` 等硬表。硬表只做数值断言（AC-3）。
2. **包装而非改写**：新规则层用 `_fxNNWrapped` + `keep()` 继承全部 `_fx*` 标记，历史包装链（fx36/fx50…）不断裂（AC-6）。
3. **热路径不碰**：不改 `FX29.rollDay`/`UI.renderWorld`/`FX22.endRun` 的赋值；只包冷/中频入口（AC-7）。
4. **按钮 z: 前缀**：避开 `ui17.applyPlacement()` 按裸 id 删元素（AC-8）。
5. **隔离假档**：每套 no-op save + 快照写回；每套独立 `--user-data-dir`；单套 240s 超时（AC-5）。
6. **CDP 纪律**：静态断言用 `indexOf`/字面量/`Number()`；运行时模块用 `typeof` 守卫；汇总行以 `TOTAL=` 开头（AC-13）。

**flaky 处理**：`regression51` 历史偶发卡启动已由"独立 userData + 240s 超时"隔离（FX5.2 §六）。新增任何 flaky 套必须**隔离**（标记 TIMEOUT 继续跑、不写回玩家档、不重试到假绿），不得污染 CI 信号；连续 3 次非 flaky 才准解除隔离。

### 5.2 每版门禁清单（Checklist）

11.  `test/_fxNN_probe.js` 纯 Node 静态探针全绿、硬断言表零变动
12.  新回归套（如 `regression53`）独立单跑：TOTAL=PASS、FAIL=0、CONSOLE_ERRORS=0
13.  全量 44 套串行（`_runall.sh`）：逐套核对 FAIL=0 / NO-TOTAL=0 / TIMEOUT=0（**不只读 grand total**，见 K-09）
14.  加载冒烟（`_smokeNN.js`）：新层加载、包装生效、历史标记继承、热路径未碰
15.  六视口 `mobile/verify.js`：MOBILE_VERIFY FAIL=0
16.  死按钮 `_actcheck.js`/`_actscan.js`：静态未接 0、渲染未接 0
17.  CSS 纪律 `_fx49_style.js`：禁用属性命中 0
18.  文案门禁 `_fx49_style.js`：新文案零禁用词/不剧透
19.  体检 `_diag41.js`、打包版 `_pkgcheck38.js`、双端逐字节 `_artifacts40.js` 全过（**版本 bump 后**）
20.  硬断言表数值核对：25/20/28/383/294/8/35
21.  新增玩法方向时：Playtest A/B 按 4.x 指标签收（涉及长线动机或文案时必跑）

**阻断门（1–10）** 不过不得发版；**11（Playtest）** 为建议门，但涉及"新增玩法方向"时升级为阻断门（需用户/主理人签字豁免方可放行）。

### 5.3 发布签字前置项（FX5.3 专属）

按 `test/FX5.3-改动说明.md` §六，打包前必须完成：版本 bump 到 5.3.0 → 手工同步 `Manifest`/`DELIVER`/`mobile verify` 的 `verChip`/`_pkgcheck38`/`_artifacts40`/`_runall` → 重建 www → 构建 NSIS + APK → 跑 5.2 节全部门禁 → 出四件套文档。任一遗漏则交付层判定维持 FAIL。

---

## 6. 已知测试盲区与缓解

| 盲区 | 现状 | 缓解措施 | 残余风险 |
|---|---|---|---|
| **APK 无真机** | 本机无 adb/模拟器；仅静态签名与条目校验（239 条目 / www 226 / versionCode 520） | 借真机或 CI 云真机跑冷启动、触控、存档重启；至少人工核对触控热区与六视口截图 | 中高（移动端半数无验证） |
| **无真人留存/读感** | Playtest A/B 为 NOT RUN；文本池 `[PLACEHOLDER]` | 按第 4 节执行 6–8 人测试并留档；把"重复间隔/矛盾数"先用构造单测过滤 | 中高（P1/P4 支柱未证） |
| **CDP 注入串吃 `\s`/`\d`** | 注入字符串经 CDP 后正则字符类失效 | 静态断言用 `indexOf`/字面量/`Number()`，已写入 3.1 提醒 | 低（已有纪律） |
| **模块 `const` 不挂 window** | 直接引用模块名会 `ReferenceError` | 运行时断言一律 `typeof X!=='undefined'` 守卫（`regression53` B 组示范） | 低 |
| **Electron 两批次并发挂死** | 历史证据：并发会挂 | 强制串行；每套独立 userData；240s 超时标 TIMEOUT 继续 | 低 |
| **回归汇总少算** | `_runall.sh` 只认 `TOTAL=`，FX5.2 漏算 reg6 的 49 | 门禁读逐套行核对，不信 grand total；必要时修 `_runall.sh` 兼容 `PASS n / FAIL n` 格式 | 低 |
| **历史层断言写死版本** | 旧套易把当前版本号写死，升级即假红 | AC-3 明确"用数值比较"，版本一致性交给独立 `FXNN_VERSION` 常量 | 低 |
| **满环/遗物时序未测** | K-03/K-04/K-08 为本次新发现 | 补 TC-N1/N2/N3 并由设计裁决终局口径 | 中 |
| **视觉回归无基线** | 仅人工截图（`_cal5.png`/`_casino5.png` 等），无像素基线比对 | 关键页面留存截图基线；六视口结构断言补位 | 低中 |
| **FX5.3 打包版未验** | 未 bump、未打包，`_pkgcheck38`/`_artifacts40` 未覆盖新层 | 执行 5.3 节前置后再跑门禁 9 | 高（当前交付层 FAIL 主因） |

---

## 附：证据索引（本次实际阅读）

- `test/FX5.3-改动说明.md`、`test/FX5.2-质量门报告.md`、`test/FX5.0-质量门报告.md`、`test/FX5.0-系统设计.md`、`test/FX5.1-运行时状态机与资源审计报告.md`
- `test/_runall.sh`、`test/regression53.js`
- `js/data53.js`、`js/world53.js`、`js/ui53.js`、`js/world50.js`、`js/world18.js`
- 门脚本清单：`_fx53_probe.js`、`_smoke53.js`、`_verify52.js`、`_pkgcheck38.js`、`_artifacts40.js`、`_actcheck.js`、`_actscan.js`、`_diag41.js`、`_fx49_style.js`
- 44 套回归实存：`regression{1,6..13,15..41,45..51,53}.js`（编号有跳号，套数为 44）

> 本文件为方案文档，未修改任何游戏源文件；所有验收标准均可测、有边界值。裁决项（K-03/K-04/K-08）需主理人/设计确认口径后转化为断言。
