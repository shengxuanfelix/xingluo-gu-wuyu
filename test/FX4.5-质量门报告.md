# FX4.5 质量门报告

**结论：全绿，可交付。** 37 套回归 / 打包版 / 六视口 / 双端字节 / 死按钮 / 全系统体检全部通过，无 console error，无 portable。

---

## 一、验收汇总

| 检查项 | 结果 |
|---|---|
| 全量回归（`test/_runall.sh`） | **37 套 · ALL TOTAL=3872 · PASS 3921 · FAIL 0 · BAD: none** |
| 新套 `regression45` | **121 / 121 / FAIL 0**（A 静态 / B 挂载 / C 成长 / D 技艺 / E 谷底 / F 委托 / G 观星 / H 可见性 / I 兼容） |
| 权威死按钮 `_actcheck.js` | 注册表 387 项，静态 0、实际渲染 0 未接 |
| 全系统体检 `_diag41.js` | `bugs=0 consoleErrors=0`（28 场景渲染 + 股票 / 深渊 / 七海 / 赌场 / 钱包 / 导入存档） |
| 加载冒烟 `_smoke45.js` | 层加载、热路径不递归、历史标记继承、9 个动作注册、2 个常驻 chip，全通过 |
| 打包版 asar `_pkgcheck38.js` | **56 / 56 / FAIL 0 / CONSOLE_ERRORS=0** |
| 移动版六视口 `mobile/verify.js` | **262 / 262 / FAIL 0** |
| 双端产物字节 `_artifacts40.js` | **45 / 45 / FAIL 0**（asar 16 文件 + APK 16 文件逐字节一致） |
| 无 portable | `build-FX4.5/` 下无 portable 产物 |

> `ALL TOTAL` 比 `PASS` 少 49 是 `regression6` 只输出 PASS/FAIL 的既有口径，**以 PASS 为准**。

---

## 二、双端产物

| 产物 | 路径 | 体积 |
|---|---|---|
| Windows NSIS | `build-FX4.5/星洛谷狂想曲-FX4.5-安装包.exe` | **99,649,153 B** |
| Android APK | `output/星洛谷狂想曲-FX4.5-Android.apk` | **13,061,131 B** |

APK：`versionCode=450` / `versionName=4.5.0`，213 条目，`assets/www` 201 个文件，`APK_BUILD_OK`，签名 1 位签署者。

---

## 三、验证契约执行结果

| 信号 | 跑前判定条件 | 实测 |
|---|---|---|
| `pass` | 全量 FAIL 0 / 新套全绿 / 六视口 / 打包版 / 字节 / 死按钮 0 / 体检 0 / 无 console error | **全部满足** |
| `fail` | 任一断言红、热路径递归、老基线被改、金币小数或 NaN | 未触发 |
| `confounded` | 同段改 2 个以上变量 → 结论作废 | 未触发；E 段递减守卫严格单变量（只改 `dayNet`） |
| `stop` | 加载挂死或落盘异常 → 回滚包装 | 未触发 |

**守卫证红→转绿**（`E` 段）：
- 坏样本「当日已刷满 6000」+ 本层 1000 → 扣回 **650**，留 350（`E.decayGuardRed` / `E.decayKeptTail`）。
- 首趟样本 → 扣 **0**，金币不误伤（`E.firstRunUntouched`）。
- 远征 3 阶把软上限抬到 9000 → 同样样本扣 **0**（`E.decayGuardGreen`）。
- 递减只碰金币：声望 / 遗物 / 阅历三项前后不变（`E.progressNotClipped`）。

**经济采样**：亮星命中率 **0.500**（200 天）；跟亮星押 300 天返还率 **0.900** < 1；委托工钱 < 1.05×货值，无套利；账本收支与落盘金币差额一致。

---

## 四、本轮发现并修掉的问题

| # | 问题 | 处理 |
|---|---|---|
| 1 | 新套汇总行带 `regression45 ` 前缀，`_runall.sh` 只认 `^TOTAL=` → 被标 `NO-TOTAL` | 汇总行去掉前缀，重跑全量日志干净 |
| 2 | `renderWorld(force)` 在世界页不可见时早退，可见性测试全红 | 测试改 `renderWorld(true)`；生产代码不动 |
| 3 | `ITEM_LIST` 是全局裸常量，误写成 `DATA.ITEM_LIST` | 断言改裸名并加 `Array.isArray` 保护 |
| 4 | 静态扫描把拼接的 `data-act="fx45Go…"` 读成半截 `fx45Go` | 改成两条完整字面量，死按钮归零 |
| 5 | 移动版 `verChip` 与打包版 `asarVersion` 仍优先读 `DATA.FX44_VERSION` | 两处都加 `DATA.FX45_VERSION` 优先 |
| 6 | `_artifacts40.js` 写死 `build-FX4.0` / `4.0.0`，且去 asar 内读 `build.files` | 改为按 `package.json` 推导版本目录；打包清单改读工程根（electron-builder 会剥掉 asar 内的 `build` 段） |
| 7 | APK 构建脚本图标步骤缺 `PIL`（PATH 里是 WorkBuddy 自带 3.13） | 不改脚本，调用时把带 Pillow 的系统 Python 3.11 放到 PATH 前面 |

**归因记录**：早期版本曾包装 `FX29.rollDay` 治行情日超前，破坏 FX3.7 重入闸导致加载挂死。本版所有包装都避开重入热路径，只落在 `addExp` / `FX18.afterFloorWin` / `UI.renderWorld` 这类冷路径，冒烟与 37 套回归均未出现递归或卡死。

---

## 五、保持不变的硬基线

`SCENES 25 / NPCS 20 / PERSONA 28 / 立绘 16 / MAPS 9 / ITEM_LIST 383 / ITEMS 383 / collectTotal 294 / 卡 60 / 遗物 29 / 事件 50 / 歌姬 8 / 深渊路线 4 / 契约 5`。

`LV_EXP` 查表、既有掉落 / 声望 / 行情公式、钱包访问器、历史包装标记（`_fx29Wrapped` / `_fx30Wrapped` / `_fx31Wrapped` / `_fx40Wrapped` / `_fx44Wrapped`）全部原样保留并逐项断言。

---

## 六、遗留与风险

- **本机仍无 adb / 模拟器**，APK 从未真机验证；已通过 WebView 六视口、清单、签名、字节一致性校验。
- 观星台与委托行的手感属于 L3 证据（机制生效、经济自洽），**未做真人留存测试**，不能断言「玩家一定更爱玩」。
- 星尘累计上限 36 若后续要加第四条技艺，需同步调整 `starMax`，否则会变成必然点不满反而失去取舍。
