# FX7.6 质量门报告

版本：7.5.0 → 7.6.0 / FX7.6 / versionCode 760
日期：2026-11-25
性质：真实缺陷修复（交互 2 项、文案展示 2 项、状态同步 1 项），零经济改动、零剧本改动、零新增按钮外观改动。

## 一、先证红，再动手

先用隔离 userData 的只读探针 `test/_probe76.js` 在 Electron 里逐项复现，五个候选全部证红：

| 探针字段 | 修复前实测 | 说明 |
|---|---|---|
| `c1_after` | `diva`（与 `c1_before` 相同） | 山谷 + 歌姬双恋人点「换一位」不换人；`_fx74Pick` 为空 |
| `c1_eggButton` / `c1_eggCanSwitch` | `false` / `false` | 七海 + 山谷伴侣时按钮根本不出现 |
| `c2_festId` / `c2_flavor` | `undefined` / 「太阳正好，影子短得像正午。」 | 第 8 天花舞节被当成普通晴天 |
| `c3_fog` | 「夜深了，山谷只剩几声虫鸣。」 | 晨雾落到通用时段句；11 种天气缺 6 种 |
| `c4_openAfterEmpty` / `c4_autoExpanded` | `true` / `true` | 空档后展开态残留，下一件可收项自己摊开 |
| `c5_mood` / `c5_visit` | 「回谷第 1 天」/ `2` | 农场页睡觉后数据已变、心情签没变 |

静态可疑没有直接当 Bug 修；每一条都跑出了可观察的错误结果才纳入本版。

## 二、修复内容

### M1 伴侣「换一位」真切换（world76）
FX7.4 已让 `FX74.current()` 读 `w._fx74Pick`，但全项目没有地方写这个字段；FX7.3 的切换仍只翻 `presencePick`，被 FX74 的优先级遮住。
- 包装 `FX73.canSwitch()`：以 `FX74.sources().length > 1` 判定，七海 + 山谷恋人也给按钮。
- 包装 `FX73.switchMate()`：按重心顺序 egg → diva → npc 轮换，写入 `_fx74Pick`，并在 npc/diva 时同步旧 `presencePick`、刷新旧挂件。
- 不碰 `PartnerPresence.switchPick()`，旧伴侣 HUD 行为原样。

### F1 节日氛围句（ui76 + data76）
旧 `FX71_FLAVOR.festival` 的键是 spring/summer/autumn/winter，而 `DATA.festival()` 返回的对象没有 `id`，只有中文名，所以节日句永远取不到。
- 新增按真实节日名的 7 条短句（爪印日、花舞节、花朝、月光宴、丰收祭、垂钓大赛、星夜节）。
- `UI71.renderMood` 后置覆写 `.fx71-flavor`，不改 `DATA.festival` 返回对象、不波及其它读节日数据的旧层。
- 节日优先于天气，实测第 8 天晴天出「街上挂了新布条」，不再出晴天句。

### F2 六种天气氛围句（data76 + ui76）
原表只覆盖 sun/cloud/rain/storm/snow；阴、晨雾、大风、彩虹、霜冻、冰雹 6 种退回通用时段句。新增 6 条独立句子，11 种天气全部有专属句。

### P1 归来面板展开态残留（ui76）
UI72 空态分支只加 `hidden`、清 `innerHTML`，没清 `open`/`hot`。包装 `UI72.render`：扫描为空时清掉两个类，并移除 `data-fx75sig` 强制重写空态。下一个可收项出现时保持折叠摘要，由玩家决定要不要展开。

### D1 农场页睡觉刷新牵引 UI（ui76）
`UI.renderWorld()` 在非 world 页早退，`UI71` 的刷新只挂在 `afterRender`。新增 `newDay` 钩子：非世界页时直接调 `UI71.afterRender()`，心情签、引导条、成就条一起跟新的一天走；世界页仍走原渲染，不重复刷。

## 三、验证结果

| 门禁 | 结果 |
|---|---|
| 新回归 reg76 | 31/31 FAIL=0 CONSOLE_ERRORS=0 |
| 相关旧回归 | reg9/11/12/13/16/17/18/20/21/28/29/45/46/47/70~75 全绿 |
| 全量回归 | 67 套、5074 条断言，PASS=5074 FAIL=0（主批次 62 套 + 尾批 5 套串行） |
| 六视口 | 434/0（FX7.5 为 431，+3 条 fx76 断言） |
| pkgcheck | 175/175 FAIL=0 |
| artifacts | 325/325 FAIL=0 |
| 体检 | bugs=0 consoleErrors=0 |
| 死按钮 | 实际渲染 0（静态扫描仍列 ui70 注释里的 `fx64DotClose`，历史已知误报） |
| 剧本门禁 hp69 | 19/19，差异仍为登记的 20 处，剧本零改动 |

## 四、版本链复核

- `_bumpver.js` 7.5→7.6 后，逐条复核 reg70~74 的 BUMP-KEEP 断言未变；reg75 的 `DATA.FX75_VERSION` 历史锁被 bump 误跟一次，已锁回 7.5.0 并补 BUMP-KEEP 标记。
- `_pkgcheck38.js` 的 `fx75Version` 从模板变量改为固定 7.5.0 + BUMP-KEEP；新增 fx76 版本与包装断言。
- `mobile/verify.js` 的版本链首位改为 `DATA.FX76_VERSION`；`_artifacts40.js` 新增 3 个文件、index76 分组与顺序断言；Manifest versionCode 760；APK 交付名随版本走。
- 所有包装都拷 `_fx*` 标记：reg75 的 `UI72.render._fx75Wrapped` 在 ui76 包装后仍为真，A.wraps 断言覆盖。

## 五、边界与限制

- 切换按钮只在两位及以上恋人时出现；单人时不渲染、调用切换返回 null。
- 节日句按 `DATA.festival()` 的中文名查表；后续若新增节日，需在 `DATA.FX76_FLAVOR.festival` 补一句，否则回落到天气句。
- 「换一位」只改伴侣展示重心，不改结婚/告白关系、好感、货币与存档结构。
- APK 本机无 adb/模拟器，未真机验证；APK 内 76 层文件与工程源逐字节一致。
