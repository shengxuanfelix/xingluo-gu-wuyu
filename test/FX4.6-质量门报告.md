# FX4.6 质量门报告

**结论：全绿，可交付。** 基线从 FX4.5 / v4.5.0 升到 FX4.6 / v4.6.0，双端产物均为最终源码构建（改完源文件后做了覆盖式重建，字节核对一致）。

## 一、门禁总表

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | **38 套 / PASS 4039 / FAIL 0 / BAD: none**（`ALL TOTAL=3990` 少算 regression6 的 49，以 PASS 为准） |
| 新增 `regression46.js` | **118 / 118 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 加载冒烟 `_smoke46.js` | 全绿：5 个历史包装标记全继承、11 个动作注册、三摊跑通、夜市场景渲染成功、`CONSOLE_ERRORS=[]` |
| 权威死按钮 `_actcheck.js` | 注册表 398 项 / 静态按钮名 346 种 / 静态未接 **0** / 渲染未接 **0**，`CONSOLE_ERRORS=[]` |
| 全系统体检 `_diag41.js` | **`bugs=0 consoleErrors=0`** |
| 打包版 asar `_pkgcheck38.js` | **68 / 68 / FAIL 0**，`CONSOLE_ERRORS=0` |
| 移动版六视口 `mobile/verify.js` | **284 / 284 / FAIL 0** |
| 双端产物 `_artifacts40.js` | **56 / 56 / FAIL 0**（asar 20 文件 + APK 20 文件逐字节一致） |
| 无 portable | `build-FX4.6/` 内无 portable 产物 |

## 二、版本与产物

| 项 | 值 |
|---|---|
| `package.json` / `package-lock.json` | `4.6.0` |
| `index.html` ver-chip / help-ver / `ui12.js` | `FX4.6` |
| `DATA.FX46_VERSION` | `4.6.0` |
| AndroidManifest | `versionCode=460` / `versionName=4.6.0` |
| NSIS | `build-FX4.6/星洛谷狂想曲-FX4.6-安装包.exe` — **99,660,831 B** |
| APK | `output/星洛谷狂想曲-FX4.6-Android.apk` — **13,081,885 B**（APK 217 条目 / `assets/www` 205） |
| 移动版副本 | `WWW rebuilt: 203 files`，缓存名 `xingluogu-mobile-5bd6271444f2` |

`_bumpver.js 4.5.0 4.6.0 FX4.5 FX4.6` 连锁 37 个文件；手工同步了 Manifest、`build-apk.sh` DELIVER、`mobile/verify.js`、`_pkgcheck38.js`、`_artifacts40.js`、`_runall.sh`。

## 三、验证契约执行结果

跑前写死在 `regression46.js` 文件头，未事后追认。

| 信号 | 跑前标准 | 实测 |
|---|---|---|
| 竞速返还率（1400 场） | `[0.85, 0.95]` | 通过 |
| 滚球返还率（1400 场） | `[0.85, 0.95]` | 通过 |
| 守卫证红 | 赔率源拨到 1.20，区间守卫必须报红 | **红**（`bad > 1.0`） |
| 守卫转绿 | 拨回 0.90 后必须转绿 | **绿** |
| 生产侧夹逼 | `CFG.payout=1.20` 时 `payout()` 仍返回 1 | 通过 |
| 真实下注 k=1 / k=3 | 各 700 场，返还率 `(0.75, 1.05)` 且两者差 `< 0.16` | 通过 |
| 夹机金币返还 | 恒 0（连玩 10 次只扣 `10×30`） | 通过 |
| 保底 | 连败 8 次第 9 次必中，最长连败 `< 9` | 通过 |
| 每日封顶 | 注额到 1200 后再下注返回 `why:'cap'` | 通过 |
| 印花换不出金币 | 三种兑换前后 `state.coins` 不变 | 通过 |
| 确定性 | 同日同场 `raceCard/tossCard` 两次 JSON 相同，不同场次结果不同 | 通过 |
| 硬断言基线 | SCENES 25 / NPCS 20 / ITEM_LIST 383 / collectTotal 294 | 全部不变 |

`held_constant`：`payout = 0.90`、`dailyStakeCap = 1200`、硬断言基线。
`released_variables`：`buzz`（只改非金币产出）、`pity`。
说明：**单日净额可能因方差为正**（冒烟里出现过 `net:+114`），契约验的是「任意下注组合的期望为 `0.90×stake`」与「无确定性套利路径」，不是「每天必亏」。

## 四、本轮修掉的两个真 bug

### 1. 连续局号随机源雪崩不足 → 可稳定套利（严重）

第一版 `regression46` 报 `C.liveK1 = 1.294` / `C.liveK3 = 1.243`，而纯计算大样本是 0.90。归因探针 `_probe46b.js` 打印 `rnd('win:toss:'+day+':'+i)` 前 20 个值：8 个挤在 0.96~0.99、接着 0.01/0.006、然后一整段 0.371~0.414。FNV-1a 对「只有末位数字变化」的 seed 高位几乎不动。

后果：同一天连开几场，赢格系统性偏向「当中」那格（实测 221/700 = **31.6%**，理论 22.0%），玩家固定押它的返还率约 1.3 —— 真实可刷钱路径。

修法：`FX46.rnd()` 取数前补 murmur3 `fmix32` 雪崩。修完 700 场赢格分布回到理论附近（当中 138/700 = 19.7%），`meanOver9 = 0.922`。`clawPlay()` 的命中判定共用 `rnd()`，一并受益。**没有调阈值**：区间仍是跑前写死的 `[0.85,0.95]`。

### 2. 常驻行多入口顺序漂移 → 老回归报红

第一次全量回归唯一 FAIL：`regression41 H.chipNearFront :: 4`。`ui41.js` 把酒馆 chip 插在「当前 active chip 后面」，当常驻行已有 4 个自定义 chip 时，切场景会让酒馆被挤到队尾（实测 `[滑动区, 委托, 观星, 夜市, 酒馆, 图鉴]`）。

修法：**不动旧文件**，在最外层 `ui46.patchBar()` 末尾统一按固定顺序把四个 chip `insertBefore` 到 `.scene-chip.atlas` 前。酒馆索引回到 1，`regression41` 123/123、`regression46` 118/118、`regression7` 83/83。老断言一条没放宽。

## 五、静态与打磨核查

- 四个新层 `node --check` 全过；`world46.js` 零 DOM；`data46.js` 不 push 任何硬断言表；`style46.css` 全文零 `!important` / `@keyframes` / `animation` / `transition` / `opacity` / `transform` / `is-full`。
- `world46.js` 零 `Math.random`；所有随机走确定性散列。
- 所有 `data-act` 为完整字面量（静态扫描可读全名），所有 `data-id` 带 `f:` 前缀（避开摆放系统按裸 id 扫人）。
- `DATA.FX46_TEXTS` **72 个键全部有代码引用**（零冗余），占位符 `{n}/{k}/{m}` 与 `fmt` 变量一一对应，无空提示路径。
- 包装链：`UI.renderScene` / `renderSceneBar` / `townHTML`、`World.sceneUnlocked`、`FX29.mapEntries` 的 `_fx29/_fx38/_fx41/_fx45/_fx46` 标记全部继承；`FX29.rollDay` / `addExp` / `FX18.afterFloorWin` 三条热路径**没有被本层包装**。

## 六、已知边界

- 本机无 adb / 模拟器，APK 未在真机验证（历史遗留，非本版引入）。
- 布偶藏品与摊主闲话的手感属 L3 证据（机制生效、经济自洽），未做真人留存测试。
- 若以后再加第五个常驻入口，记得同步 `ui46.patchBar` 的重排顺序数组，否则 `H.chipNearFront` 会再次漂移。
