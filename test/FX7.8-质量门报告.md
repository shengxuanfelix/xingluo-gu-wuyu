# FX7.8 质量门报告

版本：7.7.0 → 7.8.0 / FX7.8 / versionCode 780
日期：2026-11-28
性质：上线前最后一轮深度排查与修复（零剧本改动、零数值上调、只堵漏洞与修状态错配）。

## 一、排查方法

四路并行静态深排（规则/经济、UI 交互、存档与时间边界、移动版差异），得到 15 个候选；每个候选逐条动态证红，只有跑出可观察错误结果的才纳入本版。`test/_probe78.js` 与 `_probe78b.js` 保留为复核探针。

| 探针 | 修复前 | 修复后 |
|---|---|---|
| 宠物秀爪印币 | `+280`（金币另发 900） | `0`（金币照发） |
| 会员当日限购 | `{}`（被清空） | `{"0":2}` |
| 宠物秀下次日 | `10`（第 9 天参赛） | `19` |
| 农场种下后引导条 | 仍显示「挑一包种子」 | 「去睡一觉」 |
| 带我去小镇 | `w.scene=pethome` | `w.scene=town` |
| 归来面板底部 | 有 1 件可收却写「都安顿好了」 | 空 |
| 小费按钮 | 已领仍显示可领 | 「今日小费已领」且禁用 |
| 时钟回拨 | `0-15:00` | `06:00` |
| 跨现实日统计 | `pomoToday=5` | `0` |
| 短时离线日内进度 | 剩 2 秒 | 剩约 122 秒 |

## 二、修复清单

### 规则与货币（world78）
- **宠物秀重复发币**：奖励表 `DATA.PET_SHOW.rewards` 只有 `coins`，代码却同时 `Pets.coins(coins)`（爪印币）和 `applyReward({coins})`。包装 `Pets.show`，调用后撤回爪印币增量，金币/经验/第一名送狗原样保留。
- **会员清空当日限购**：`joinMember()` 把 `w.shop.day=''` 强制重刷货架，`boughtToday` 跟着清零。包装后保留已购计数，折扣与多一格仍生效。
- **下次参赛日口径**：`nextDay` 原来按 10 天整数倍上取整，与 `lastDay + interval` 的 `can` 判定冲突；改为同口径。

### 时间边界（world78）
- **短时离线吞日内进度**：`load()` 在 `elapsed < DAY_MS` 时不补天，却把 `dayStart` 重置为当前时刻。包装 `load`，把离线余数还给 `dayStart`；跨天补算路径 untouched。
- **时钟回拨冻结**：`gameTick()` 用 `(now - dayStart)/DAY_MS`，回拨后进度为负，日切永不到来且时钟显示负数。包装 `gameTick`，`dayStart` 落在未来时拉回当前。

### UI 与交互（ui78）
- 非世界页 `plant`/`harvest` 不走 `afterRender`，引导条状态与显示脱节；补两个钩子的直接刷新。
- 「带我去小镇」改为走 `UI5.goScene('town')`，真正切场景后再推进引导。
- 归来面板底部文案按实际条目写入，不再在有条目时显示空态句。
- 小费按钮跟随 FX7.7 的当日锁，已领即禁用并改文案。
- 跨现实日的 `seasonDay` 信号先到时重置专注统计，不再等待游戏日。

### 移动与交付
- 触屏 tooltip：桌面只听 `mouseover`，手机上点 HUD 看不到说明。移动版加 `pointerdown` 委托，短暂屏蔽 `hideTip` 防止合成 click 立刻收起。
- PWA 更新：新 SW 接管后当前文档不刷新；加 `controllerchange` 重载，首次安装不重载，避免验证期自我刷新。
- APK 残留：`build-apk.sh` 用 `dirs_exist_ok=True` 只加不删，历史残留 3 个文件（备份 JS + 2 张卡图，约 296 KB）。现在逐文件清理源里已删除的项，并在交付校验里断言 `stale=0 missing=0`。

## 三、验证结果

| 门禁 | 结果 |
|---|---|
| 新回归 reg78 | 22/22 FAIL=0 CONSOLE_ERRORS=0 |
| 全量回归 | 69 套、5119 条断言，PASS=5119 FAIL=0 |
| 六视口 | 443/0（FX7.7 为 437，+6 条 fx78 断言） |
| pkgcheck | 181/181 FAIL=0 |
| artifacts | 341/341 FAIL=0（含 APK `noStale`/`noMissing`） |
| 体检 | bugs=0 consoleErrors=0 |
| 死按钮 | 实际渲染 0（静态仍列 ui70 注释里的 `fx64DotClose`，历史已知误报） |
| 剧本门禁 hp69 | 19/19，剧本逐字零改动 |

## 四、版本链与边界

- bumpver 7.7→7.8 后，reg75/76/77 的 `BUMP-KEEP` 历史版本锁逐字未变；pkgcheck 的 `fx77Version` 固定 7.7.0 + 标记。
- 新增包装全部继承 `_fx*` 标记：`toggleTodo._fx64Wrapped`、`UI72.render._fx75Wrapped`/`_fx76PanelWrapped` 均保留，旧回归全绿。
- APK 与 `mobile/www` 逐文件一致；本机无 adb/模拟器，未真机验证。PWA 的 `controllerchange` 重载无法在无真机环境端到端验证，已做首次安装免重载保护与静态门禁。
- 商店会员修复只保留当日已购数量，不改变九折与货架格数；宠物秀修复只撤销误发的爪印币。
