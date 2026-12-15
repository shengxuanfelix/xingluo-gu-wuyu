# FX5.0 质量门报告

**结论：全绿，可交付。** 基线从 FX4.9 / v4.9.0 升到 FX5.0 / v5.0.0。这一版先按 Bug 医师的链路把股票和深渊跑了一遍最小复现，8 条真 Bug 全部证红、修复、证绿；再按系统设计的规矩把两套系统接起来，新增内容只产出见闻、手札、图鉴，金币产出恒 0。旧生产层一个字没改，硬断言表、歌词、数值基数全不动。双端产物都是最终源码构建，构建后做了 asar 实机校验与逐字节核对。

## 一、门禁总表

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | **42 套 / PASS 4354 / FAIL 0 / BAD: none**（`ALL TOTAL=4305` 少算 regression6 的 49，以 PASS 为准） |
| 新增 `regression50.js` | **73 / 73 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 加载冒烟 `_smoke50.js` | 全绿：8 处规则包装 + 3 处界面包装全生效、便签稳定、两处卡片可见、浮层开关正常、`CONSOLE_ERRORS=[]` |
| 最小复现 `_fx50_repro.js` | **8 条疑点全部实际跑红，修复后逐条跑绿**，`THROWN []` |
| 权威死按钮 `_actcheck.js` | 注册表 410 项 / 静态按钮名 353 种 / 静态未接 **0** / 渲染未接 **0**，`CONSOLE_ERRORS=[]` |
| 静态扫 `_actscan.js` | 疑似无响应按钮 **0**（纯 Node 脚本） |
| 全系统体检 `_diag41.js` | **`bugs=0 consoleErrors=0`** |
| 打包版 asar `_pkgcheck38.js` | **104 / 104 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 移动版六视口 `mobile/verify.js` | **344 / 344 / FAIL 0** |
| 双端产物 `_artifacts40.js` | **99 / 99 / FAIL 0**（asar + APK 逐字节一致） |
| 文案门禁 | `regression50 A.newTextClean` 扫 `data50.js` 全部字符串，零硬违规；`_fx49_style.js --gate` `GATE=PASS HARD=0` |
| 设计与诊断 | `test/FX5.0-系统设计.md`、`test/_fx50_repro.js` |
| 无 portable | `build-FX5.0/` 内只有 NSIS 安装包、blockmap、win-unpacked 与调试清单 |

## 二、版本与产物

| 项 | 值 |
|---|---|
| `package.json` / `package-lock.json` | `5.0.0` |
| `index.html` ver-chip / help-ver / `ui12.js` | `FX5.0` |
| `DATA.FX50_VERSION` | `5.0.0`（`FX49_VERSION` 仍 `4.9.0`，历史常量不动） |
| AndroidManifest | `versionCode=500` / `versionName=5.0.0` |
| NSIS | `build-FX5.0/星洛谷狂想曲-FX5.0-安装包.exe` — **99,693,148 B** |
| APK | `output/星洛谷狂想曲-FX5.0-Android.apk` — **13,136,229 B**（APK 233 条目 / `assets/www` 221，aapt2 实测 500 / 5.0.0，签名 v1/v2/v3 全 true） |
| 移动版副本 | `WWW rebuilt: 219 files`，缓存名 `xingluogu-mobile-98c9de91e55b`，14.46 MB，宽屏规则隔离 190 处 |
| asar | 225 条目，新四层齐全 |
| 四层体积 | `data50.js` 4,312 B / `world50.js` 16,181 B / `ui50.js` 7,505 B / `style50.css` 1,926 B |

`_bumpver.js 4.9.0 5.0.0 FX4.9 FX5.0` 连锁 39 个文件；手工同步 `AndroidManifest.xml`、`build-apk.sh` DELIVER、`_runall.sh` SUITES、`mobile/verify.js` 的 `verChip` 优先级与 14 条新断言、`_pkgcheck38.js` 的 `asarVersion` 优先级与 8 条新断言、`_artifacts40.js` 的 `FILES` / `index50` / `order50`。

**版本断言口径**：`regression49 B.version` 与 `mobile/verify.js fx49Version` 原先拿历史常量和当前版本直接相等，bump 后必红。已统一改成「历史常量合法且不超过当前版本」/「历史常量等于历史号」，不写死当前版本号；`_pkgcheck38` 里含 `FX\d+_VERSION` 的断言行 bump 会跳过，历史号显式保留。

## 三、八条真 Bug 的诊断与红绿证据

诊断方式：隔离 partition `repro50` + 假档，构造最小复现实际运行，贴真实输出；修完同一脚本重跑。`test/_fx50_repro.js` 保留为证据。

| ID | 等级 | 根因位置 | 证红输出 | 修法 | 证绿输出 |
|---|---|---|---|---|---|
| B1 | **P0** | `world29.js:413`、`world25.js:247` | R1 持 10 股 → 挂卖单 10 → 直卖 +1061 → 挂单成交 +1492，合计 **2553**，`posAfter.n=0` | 包 `FX29.sell`，卖出前用 `shares - frozenShares` 算可用股数，冻结股不让直卖；`settleOrders` 前置撤掉持仓不足的卖单 | 直卖返回 `ok:false`，总收益 **1492**（只收一次），`posAfter.n=0` |
| B2 | **P0** | `world40.js:157`、`world29.js:449` | R2 挂买单成交 10 股，`lotKeyCount=0` | 包 `FX33.settleOrders`，成交后按持股增量补 `FX40.lotAdd` | `lotKeyCount=1`，`lotSnapshot={"AGRI":{"n":10,"avg":80}}` |
| B3 | **P0** | `world10.js:710-711` | R5 两次 `endRun(true)` 分别 +4580 / +480，`floor` 恒 12 | 包 `FX14.endRun`，`cleared && floor>=12` 时直接返回不再发奖 | `gain1=4580`（首次照发）、`gain2=0`、`cleared=true` |
| B4 | **P0** | `world18.js:727/759`、`world29.js:707` | R7 连调两次 `finishHook`，`runs 0→2`、`crystals 0→54` | 包 `FX18.beginRun/restartRun` 生成落盘 `runId` 与 `settled`；包 `FX22.finishHook` 一局只结算一次 | `h2={skipped:true}`，`runsDelta=1`、`crystalsDelta=16` |
| B5 | P1 | `world29.js:577-581` | R4 `frozen -500`，`coins` 未 `+500`，`coinsDelta=-2010` | 包 `FX33.checkShortCall`，前置记保证金，强平后退回 | `coinsDelta=-1510`，`frozen=0`，正好差一个 margin |
| B6 | P1 | `world10.js:703,710` | R6 `floor='3'` → `endRun` 后跳到 `12` | `endRun` 前置把 `floor/runs/best` 归一化成有限整数并夹 `[1,12]` | `floor=4`，`runs=5`，类型 number |
| B7 | P1 | `world25.js:99-106` | R8 `fx18.deep=9`、`wins=0` 时 `industry('DEEP')=0` | 包 `FX29.industry`，DEEP 分支改读 `FX18.run().deep`；深度 0 时零影响，历史价格不变 | `industryDEEP=0.54`，`deep=0` 时回到 0 |
| B8 | P2 | `world29.js:479 + 495` | R3 一张买单成交，`ordersFilled=2` | `settleOrders` 后置按 `before + r.filled` 重写计数 | `ordersFilled=1` |

**守恒不变量**：`short → cover` 与 `short → 强平` 两条路径上，`state.coins + w.fx33.frozen` 的差只应等于手续费与价差。`regression50 G.coverConserves` 用 `before - cost + margin` 精确核对，容差 2 金币。

### 已排除的误报

| 疑似 | 复核结论 |
|---|---|
| `Math.random` 出现在 `core.js` | 只在装饰特效、天气粒子、宠物位置；经济层仍走 FNV-1a 确定性 hash，不是 bug |
| 诅咒 `cost:99` 会被当可支付 | `card_engine.js:1400` + `ui16.js:373` + `ui14.js:289` 三重守卫，能量上限远低于 99 |
| `MULTI_HIT` 的 `hits` 为 0/负/NaN | `card_engine.js:998` 用 `Math.max(1, Math.floor(Number(eff.hits)||1))` 兜底 |
| 撤退被当成 lose 掉遗物 | `ui15.js:532` 覆盖 `fx14Flee`，主流入口都走 `FX18.flee()` |
| 旧档缺字段会抛错 | 各层 `ensure()` 逐字段懒补；挡不住的是「字段类型脏」，已由 B6 修 |
| 回归里 3 条红 = 产品坏了 | 全是断言写错。便签该验「不出现相反天气词」而非「必须提天气」；按钮前缀只该扫新卡片；做空守恒该验押金退回而非总额不变。改断言后 73/73 |

## 四、系统设计与范围纪律

设计单在 `test/FX5.0-系统设计.md`。中心命题是「你做的事会留在别处」，五条支柱：信息比运气重要、一条行为两处回响、不给第二条刷钱通道、终局有落脚处、不新增世界观。

| 项 | 内容 |
|---|---|
| 今日盘面便签 | 每天一条，从 `state.weather` / `DATA.festival(day)` / `FX18.run().deep` / 持仓天数拼出可读线索。只给信息，0 金币，确定性 hash 轮转 |
| 谷底刻痕 | 修 B7 后，下潜深度真正进 DEEP 基本面，且便签里看得见 |
| 按敌给晶 | 接通 `data29.js:78-80` 既有的 `perFoe=1 / perElite=3 / perBoss=6`；包 `FX18.afterNodeWin/afterFloorWin` 记真实击杀，结算走既有 `FX33.crystalAdd` |
| 通关回响 | 12 层通关后关闭重复发奖，改只读回响页，记通关日、最深一次、见过敌人数，每日最多记一次，0 金币 |
| 常客手札 | 最长持有天数、最深下潜、见过敌人数、回响次数，只写不发钱 |
| 路线提示 | 把四条路线已有的实际影响写在准备页，制造「今天走哪条」的可读决策 |
| 不做 | 新货币 / 新场景 / 新 NPC / 新立绘 / 改五张硬断言表 / 碰 `FX29.rollDay` 重入链 / CSS 动效 / 联网 / 改歌词与告白 / 批量文案替换 |

**数值 rationale**：便签 1 条/天（对齐 FX4.9 一天一段）、结晶三个系数沿用既有配置、DEEP 深度系数沿用 `world25.js:105` 的 0.06、回响 1 次/天且 0 金币、图鉴 4 类沿用 `FX33_BESTIARY_KINDS`。唯一未 playtest 的是便签文本池读感，标 `[PLACEHOLDER]`，验证路径为连续 60 天轮转检查无矛盾句（`regression50 D.noteNoContradiction` 已跑 0 冲突、≥6 种不同句）。

## 五、验证契约执行结果（跑前写死，未事后追认）

契约写在 `test/FX5.0-系统设计.md` 第八节与 `regression50.js` 文件头。

| 信号 | 跑前标准 | 实测 |
|---|---|---|
| A 资金守恒 | `short→强平` 后不少一个 margin | `coinsDelta -2010 → -1510`，`frozen=0` ✅ |
| B 双花 | 挂卖单后冻结股不可直卖，同一批股只入账一次 | 直卖被拒，总收益 1492 ✅ |
| C 终局刷钱 | 通关后 `endRun(true)` 不再产金币 | 首次 4580，第二次 0 ✅ |
| D 重复结算 | `finishHook` 连调两次 `bestiary.runs` 只增 1 | `runsDelta=1`，第二次 `skipped` ✅ |
| E 回归红 | 42 套全量任一 FAIL | `FAIL=0 / BAD none` ✅ |
| F 信息矛盾 | 便签不得出现与当前天气相反的词 | 60 天轮转 `conflicts=0`，不同句 ≥6 ✅ |
| 八条 Bug | 全部由红转绿 | `_fx50_repro.js` 两段输出逐条对照 ✅ |
| 硬断言 | `DIVAS.events` 35 / `storyList` 3 / `dateList` 6 / `ITEM_LIST` 383 / 歌词不动 | `B.hardTables`、`B.lyricsIntact` 全绿 ✅ |
| 包装链 | 8 处规则 + 3 处界面包装幂等；历史 `_fx*` 标记全继承；热路径无 `_fx50Wrapped` | `B.patches` 8/8、`B.uiPatches` 3/3、`B.historicalMarksKept`、`B.hotUntouched` 全绿 ✅ |
| 新增玩法 | 金币产出恒 0 | `D.noteNoCoin`、`D.echoNoCoin`、`G.newFeaturesNoCoin` 全绿 ✅ |

`held_constant`：硬断言表、歌词 `lines[0]`、告白与誓约、FX4.5~4.9 包装链、日封顶 60🪙、原有金币与好感数值。
`released_variables`：`FX50_CFG`、`FX50_NOTES` 七个线索池、`FX50_TEXTS`、`FX50_ROUTE_HINTS`。
`rollback_trigger`：任一守恒破裂 / 双花复通 / 通关再发奖 / 结算重复计数 / 42 套任一红 → 回滚整个 FX5.0 层。

## 六、静态与打磨核查

- 四个新层 `node --check` 全过；`world50.js` 零 DOM、零 `Math.random`（便签用 FNV-1a + 雪崩）；`data50.js` 不 push 任何硬断言表；`style50.css` 1,926 B 全文零 `!important` / `@keyframes` / `opacity` / `animation` / `transition` / `transform` / `is-full`（连注释也避开）。
- 只包冷/中频路径：`FX14.endRun`、`FX18.beginRun/restartRun/afterNodeWin/afterFloorWin`、`FX22.finishHook`、`FX29.industry/sell`、`FX33.settleOrders/checkShortCall`；`FX29.rollDay`、`addExp`、`UI.renderWorld`、`Diva.addHearts` 一条没碰。
- 包装幂等：`_fx50Wrapped` + `keep()` 复制 `prev` 上所有 `_fx*` 标记，`_fx40Wrapped`、`_fx45` 等历史标记全继承，42 套老回归无一条红。
- 按钮纪律：新按钮 `data-id` 带 `z:` 前缀，避开 `ui17.applyPlacement()` 按裸 id 删元素；静态与 DOM 双向断言。
- 状态纪律：`w.fx50` 用 `ensure()` 懒建，字段类型全错也能就地自愈（`F.dirtySafe`）；新增玩法不写 `state.coins`。
- 文案纪律：新层零中文/英文冒号、破折号、翻案句、洞察路标、商业黑话、拔高词；`A.newTextClean` 用 vm 加载后逐字符串扫。
- 顺序纪律：`style50.css` 是最后一张样式表且写进 `package.json.build.files`；新 data 在 `core.js` 前、新 world/ui 在依赖后 `boot.js` 前；`index50` / `asar.order50` 双端都验过。

## 七、已知边界

- 本机无 adb / 模拟器，APK 未在真机验证（历史遗留，非本版引入）。
- 便签文本读感、路线提示的分寸属 L3 证据（机制生效、文案可读、按钮可点），未做真人留存测试；文本池标 `[PLACEHOLDER]`。
- 静态审查还列出若干未修项，本版按「不扩大范围」原则留档：`world29.js` 做空所得无到期与借贷成本、离线 30 天行情只结一次账务、`f.frozen` 单标量承载两类负债、挂单触发价与计价价口径、FX19 `isBoss` off-by-one、每日深渊 8 层与主进度 12 层口径、固定种子 RNG 在中断路径不恢复、战斗内部随机不受固定种子控制。这些不造成已复现的资金损失或无限刷，改动会牵动重入链与历史断言，留待后续单独切片。
- 第 12 层通关后不再重复发奖，若以后要开放「回响挑战」并发资源，需另写一套不与 `endRun` 共用结算通道的奖励链。
- 便签按 `state.day` 轮转；若以后改时钟口径，`FX50.day()` 与 `noteText()` 要同步。
