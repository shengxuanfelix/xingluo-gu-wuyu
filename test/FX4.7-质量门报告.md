# FX4.7 质量门报告

**结论：全绿，可交付。** 基线从 FX4.6 / v4.6.0 升到 FX4.7 / v4.7.0。这一版不加场景、不加货币、不加页签，只把 FX4.5（观星台）与 FX4.6（谷口夜市）的流程重新走了一遍，把能钻的空子堵上，并把界面上的回执补齐。双端产物均为最终源码构建，构建后做了逐字节核对。

## 一、门禁总表

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | **39 套 / PASS 4120 / FAIL 0 / BAD: none**（`ALL TOTAL=4071` 少算 regression6 的 49，以 PASS 为准） |
| 新增 `regression47.js` | **81 / 81 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 加载冒烟 `_smoke47.js` | 全绿：5 个历史包装标记全继承、5 条新包装齐全、三摊跑通、夜市与兑换页渲染成功、`CONSOLE_ERRORS=[]` |
| 权威死按钮 `_actcheck.js` | 注册表 398 项 / 静态按钮名 347 种 / 静态未接 **0** / 渲染未接 **0**，`CONSOLE_ERRORS=[]` |
| 全系统体检 `_diag41.js` | **`bugs=0 consoleErrors=0`** |
| 打包版 asar `_pkgcheck38.js` | **80 / 80 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 移动版六视口 `mobile/verify.js` | **298 / 298 / FAIL 0** |
| 双端产物 `_artifacts40.js` | **67 / 67 / FAIL 0**（asar 24 文件 + APK 24 文件逐字节一致） |
| 纯 Node 修复层验证 `_fx47_verify.js` | **38 / 38 / FAIL 0** |
| 无 portable | `build-FX4.7/` 内无 portable 产物 |

## 二、版本与产物

| 项 | 值 |
|---|---|
| `package.json` / `package-lock.json` | `4.7.0` |
| `index.html` ver-chip / help-ver / `ui12.js` | `FX4.7` |
| `DATA.FX47_VERSION` | `4.7.0`（`FX46_VERSION` 仍 `4.6.0`，历史常量不动） |
| AndroidManifest | `versionCode=470` / `versionName=4.7.0` |
| NSIS | `build-FX4.7/星洛谷狂想曲-FX4.7-安装包.exe` — **99,663,790 B** |
| APK | `output/星洛谷狂想曲-FX4.7-Android.apk` — **13,086,255 B**（APK 221 条目 / `assets/www` 209，aapt2 实测 470 / 4.7.0） |
| 移动版副本 | `WWW rebuilt: 207 files`，缓存名 `xingluogu-mobile-825b3f696d7e`，14.31 MB，宽屏规则隔离 190 处 |

`_bumpver.js 4.6.0 4.7.0 FX4.6 FX4.7` 连锁 38 个文件；手工同步了 `AndroidManifest.xml`、`build-apk.sh` DELIVER、`_runall.sh` SUITES、`mobile/verify.js` 的 `verChip` 优先级、`_pkgcheck38.js` 的 `asarVersion` 优先级、`_artifacts40.js` 的 `FILES` 与顺序断言。`_pkgcheck38` 里 `fx46Version === '${VER}'` 按老规矩改成写死历史号 `'4.6.0'`，另加一条 FX4.7 断言，否则 bump 会跳过含 `FX\d+_VERSION` 的行导致必红。

## 三、排查方法与误报排除

按「基线 → 静态扫雷 → 动态/经济审计 → 最小复现 → 红→绿 → 分层回归」走。FX4.6 基线先跑实：38 套 / PASS 4039 / FAIL 0。静态层 `node --check js/*.js` 全过、`_actscan.js` 疑似无响应按钮 0、`style44/45/46.css` 无违禁词、新层无裸 `data-id`。经济层用完整遍历而不是采样。

排除的误报（都没改生产代码）：

| 疑似 | 复核结论 |
|---|---|
| 三摊赔率公式不稳 | 完整遍历 萝卜杯 **0.9009**、滚球 **0.9249**、分注三格 **0.8763**；公式 `odds=payout/p` 健康，问题在「信息」不在「赔率」 |
| FX45 `rnd()` 裸 FNV 造成观星套利 | 三向胜向分布 0.337 / 0.3333 / 0.3297，亮星命中 **0.4997**，基础跟亮星返还 0.8994。不是套利源，真因是 `obsPay()` 随技艺涨 |
| 静态脚本报 340 个文案键没被引用 | 脚本只抓了首个 TEXTS 表。用 vm 精确核对 FX45 零缺失、FX46 仅 5 个 `journal*` 放错表 |
| `raceRandom=0.7859` | 押注位置与 seed 强相关的采样偏差，改成每个盘口每个选项各押一次 |
| `replayAtMax` 能连退 | 设计允许「今天玩过就能退一次」，不是 bug |
| 修复后 120 场返还 **1.1262** | 短样本波动（`leak=1.2259`）。同一策略 6000 场 **0.9047 / leak 0.9994**。守卫因此改成大定数样本 + 信息优势比双指标 |

「信息优势比」= 实际命中数 / Σ p(所押选手)。无内幕≈1，完全剧透≈选手数（本作 4 位）。它比返还率稳得多，不会被几个冷门命中骗到。

## 四、本轮修掉的六个真 bug

### 1. 赛前闲话剧透冠军（P0，可无限刷钱）

`FX46.raceCard()` 把唯一带 `{n}` 的 `tip` 填成冠军名，另外两句不含人名，顺序打乱也藏不住。`UI46.raceHTML()` 在下注按钮之前就把三句摆出来。玩家「找那句提名字的照着押」即可。

`_fx47_probe.js` 复现：900 场 **900 场可辨识**，投入 360000🪙 收回 **1,295,291🪙**，返还 **3.598**，每天净赚 **3117.6🪙**。这不是纸面推演，走的是真实 `raceCard → raceBet` 路径。

修法：`FX47.gossipFor()` 用独立哈希（FNV-1a + murmur3 雪崩，种子前缀与 `rnd('win:race:...')` 不同源）洗牌取人名，九条同质模板三句都提人。名字与胜者独立后，`p_pick × odds_pick` 仍恒为 0.90。只包装 `raceCard` 这一条冷路径，赔率通式与 `payout=0.90` 一位没动。

红→绿（`_fx47_range.js`，同一段 6000 场，只换闲话生成器）：

| | 返还率 | 信息优势比 |
|---|---|---|
| 修复版 | **0.9047** | **0.9994** |
| 坏样本（点名冠军） | 3.6089 | 3.7453 |

### 2. 观星台商路 3 阶起稳定套利（P1）

`FX45.obsPay() = 1.8 + 0.08×商路阶`，商路 4 阶起输了还退 0.2。亮星约五成命中，于是跟亮星押的返还率随技艺涨成正期望。`_fx47_obs.js`：

| 商路阶 | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| pay | 1.80 | 1.88 | 1.96 | 2.04 | 2.12 | 2.20 |
| 返还率 | 0.90 | 0.94 | 0.98 | **1.02** | **1.16** | **1.20** |

修法：`FX47.patchObs()` 把 `obsPay()` 钉在 `obsPayCap = 1.6`（`0.5×1.6 + 0.5×0.2 = 0.90`，与摊子同价）。**没有削掉成长**：下注上限仍 600→1100、每日注数 1→2，`D.growthElsewhere` 专门盯这条，防止「一刀切赔率」把技艺也废了。

### 3. 印花兑换命中原型链，存档被写成 NaN（P1）

`boothRedeem()` 用 `if (!(k in costs))`，`__proto__` / `constructor` / `toString` / `valueOf` 都能命中原型链并进入扣印花分支。`_fx47_booth.js` 里 `stamps` 最终变成 `NaN`（JSON 输出 `null`），存档脏了。

修法：显式白名单 `['note','theme','replay']`，`String(kind)` 后比较；扣印花前先用 `cleanStamps()` 把 `NaN` / 字符串 / 负数 / 无穷 / 超大值夹回 `[0, 1e8]` 的整数。回归里 10 种非法 kind 全拒、5 种脏值全部有限。

### 4. 重复/无效兑换白扣印花（P2）

扣印花发生在「确认真会给内容」之前。`_fx47_booth.js`：

- `note` 连点两次：印花 100→92→84，手札条数 0→1→1（`journalPush` 按 kind+day 去重，第二次什么也没写）
- `theme` 连点两次：100→80→60，第二次无效果
- `replay` 在今天没玩过布偶机时：100→96→92，`plays` 0→0→0

修法：`FX47.boothDone(k, f)` 在扣之前判断 `theme` 已开、`replay` 当日次数为 0、`note` 当天已记过，一律返回 `why:'done'`；`UI47.patchWhy()` 给一句明确回执（「今晚这页记过了。」），`UI47.patchBooth()` 把已换过的按钮换成一行说明，不再摆一个能点却没反应的东西。

### 5. 五类手札文案永远写不进去（P2）

`journalFirst / journalPity / journalSet / journalLong / journalSplit` 被写进 `DATA.FX46_LINES`，但 `world46.journalPush()` 走 `txt()` 读的是 `DATA.FX46_TEXTS`，`fmt` 的空 fallback 让缺失键静默变空。结果保底、集齐、冷门、分注、头一回带东西回家全都没进手札。

修法：`data47.js` 按 **key** 补齐到 `FX46_TEXTS`（`T[k] === undefined` 才写，不覆盖旧值），另加 `boothDone*` 与 `boothBadKind`。禁子串替换，`regression47 A.textKeysByKey` 与 `G.textKey.*` 双向盯着。

### 6. 非法 kind 的回执说错话（P2）

`UI47.patchWhy()` 初版把 `why:'bad'` 接到 `boothNoStamp`（「印花不够。」），与 `why:'stamps'` 撞车。改成独立键 `boothBadKind`（「柜台上没这一样。」），`F.whyBadKindDistinct` 断言两条回执不同且不含「印花不够」。

## 五、验证契约执行结果

跑前写死在 `regression47.js` 文件头，未事后追认。

| 信号 | 跑前标准 | 实测 |
|---|---|---|
| 三句闲话都提人、无可辨识真话 | `allNamed === total` 且 `uniqueNamedLeak === 0` | 通过 |
| 跟读闲话下注 | 返还率 `< 1.0` 且 `> 0.70`，信息优势比 `< 1.20` | 通过 |
| 守卫证红 | 同 6000 场换坏样本，返还率 `≥ 2.0` 且 leak `≥ 2.0` | **红**（3.6089 / 3.7453） |
| 守卫转绿 | 换回修复版，`< 1.0` 且 leak `< 1.15` | **绿**（0.9047 / 0.9994） |
| 观星 6 个商路阶 | 每阶返还率都 `< 1.0` 且 `> 0.5` | 通过 |
| 原型链 kind | 10 种全拒，`stamps` 保持有限 | 通过 |
| 无效兑换 | 不扣印花、给 `why:'done'` 回执 | 通过 |
| 五类手札 | 键存在且首条 `first` 真能写进 journal | 通过 |
| 旧包装链 / 硬断言基线 | `_fx29/_fx38/_fx41/_fx45/_fx46` 全继承；SCENES 25 / NPCS 20 / ITEM_LIST 383 / collectTotal 294 | 全部不变 |
| 三摊没被打歪 | 900 场全选项遍历返还率 `≈ 0.90 ± 0.02` | 通过 |
| 热路径 | `FX29.rollDay` / `UI.renderWorld` 无 `_fx47Wrapped` | 通过 |

`held_constant`：`DATA.FX46_CFG.payout=0.90`、`dailyStakeCap=1200`、硬断言基线、FX4.5/4.6 包装链。
`released_variables`：`gossipSalt`、`obsPayCap`、`stampCeiling`（三个都在新层配置，不碰旧表）。
`rollback_trigger`：任一返还率 ≥ 1.0 / 出现 NaN 印花 / 页面加载挂死 → 立即回滚三个包装。

## 六、静态与打磨核查

- 四个新层 `node --check` 全过；`world47.js` 零 DOM、零 `Math.random`；`data47.js` 不 push 任何硬断言表；`style47.css` 全文零 `!important` / `@keyframes` / `opacity` / `animation` / `transition` / `transform` / `is-full`（连注释也没有）。
- 只包装 5 个冷路径：`FX46.raceCard` / `FX45.obsPay` / `FX46.boothRedeem` / `UI46.whyLine` / `UI46.boothHTML`。`FX29.rollDay`、`addExp`、`UI.renderWorld` 一条没碰。
- 包装幂等：`_fx47Wrapped` + `keep()` 复制历史 `_fx*` 标记，`FX47.install()` 二次调用返回 0；`Hooks.on('loaded'/'stateReset')` 重新挂载。冒烟里 `sceneMarks` / `barMarks` 五个历史标记齐全。
- 文案按 key 覆盖、无子串替换；新增闲话沿用摊主、跑道、桩边、擦杯子的口语短句，不写系统提示式说明；`A.noSpoilerWords` 先剥注释再查禁用词。
- 守卫证红/转绿用同一段定数样本，只换闲话生成器，`payout` 与下注路径不动，避免混淆变量；坏样本用 `try/finally` 还原。

## 七、已知边界

- 本机无 adb / 模拟器，APK 未在真机验证（历史遗留，非本版引入）。
- 闲话手感、兑换回执的读感属 L3 证据（机制生效、文案可读），未做真人留存测试。
- 若以后改 `gossipFor` 的哈希或模板，别把守卫缩回小样本：120 场曾把 0.90 的正常波动读成 1.1262。
- 若以后再加第五个常驻入口，仍需同步 `ui46.patchBar` 的重排顺序数组，否则 `regression41 H.chipNearFront` 会再次漂移。
