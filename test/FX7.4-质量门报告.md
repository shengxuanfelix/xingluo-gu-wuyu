# FX7.4 质量门报告

版本：7.4.0 / FX7.4 / versionCode 740
日期：2026-11-25
性质：Bug 修复 + 伴侣模式重心扩展（零经济改动、零剧本改动）

## 一、本版修复的三处问题

### G1. FX72「去收」点击无反应
- 根因：FX72 面板常驻 HUD（任意 tab 可见），但「去收」用了旧 `switchScene`。该 action 只改 `w.scene` 并调 `renderWorld()`；而 `renderWorld()` 在非 world tab 时提前 return（`ui.js:108`），既不切 tab 也不重绘，界面毫无变化。
- 修复：`ui74` 包装 `UI.action`，仅当事件来自 `[data-extra="fx72-panel"]` 且 act 为 `switchScene` 时，补切 world tab + `renderWorld(true)`。不改 data-act/data-id（保 reg72:96 历史契约），不动 FX55/60 信件系统。
- 验证：farm 页点「去收」→ tab 自动切 world、场景变 pethome、goFixes=1。

### S1. 伴侣模式打开后下方 UI 消失
- 根因：`#page-focus` 是 flex 列布局、各子元素 `flex:none`。看板娘舞台插入后总高超出容器，而页面无滚动，下方预设时长与统计被挤出可视区。
- 修复：`ui74` 包装 `UI73.render`，开/关时切换 `#page-focus.fx74-mate-open` 标记；`style74` 给该标记加 `overflow-y:auto`。
- 验证：开启后 overflowY=auto、class 存在；关闭后标记清除。截图确认右侧出现滚动条，内容可滚动查看。

### E1/E2/E3. 彩蛋与剧院恋人伴侣模式
- 根因：`PartnerPresence.who()` 只识别 `w.partner`（山谷恋人）与 `w.divaPartner`（歌姬）。七海彩蛋恋人（FX38 的 `lover`/`married`）完全不在体系内，伴侣模式识别不到。
- 修复：
  - `world74` 包装 `PartnerPresence.who()/line()`：把彩蛋恋人纳入，重心顺序定为 彩蛋(egg) > 剧院歌姬(diva) > 山谷恋人(npc)；彩蛋说话复用 FX38 既有台词池（零副作用取句）。
  - `ui74` 包装 `UI73.avatarHTML`：彩蛋恋人用七海立绘头像（`chiaki_face.png` / `chiaki_shy_face.png`），歌姬仍用 SVG 头像，山谷恋人仍用 emoji。
- 验证：七海告白后识别为 egg、显示立绘头像与台词；剧院歌姬仍可用；两者同时在场时彩蛋优先；无恋人不崩。

## 二、包装继承（本版踩坑已修）

包装 `UI.action` 时未继承 prev 的 `_fx29Wrapped`，导致 regression29 的 `G.actionWrapped` 失败。修复：`UI74.inherit()` / `FX74.inherit()` 把所有 `_fx*` 标记从 prev 拷到新函数，三处 UI 包装 + 三处 world 包装均加。复跑 reg29 185/185 全绿。

## 三、验证结果

| 门禁 | 结果 |
|---|---|
| 新回归 reg74 | 30/30 FAIL=0 CONSOLE_ERRORS=0 |
| 相关旧回归 | reg29/38/39/55/56/64/72/73 全绿（含七海线、邮件线、伴侣线） |
| 全量回归 | 64 套 FAIL=0（reg51 整批 GPU 噪音超时，`--disable-gpu` 隔离单跑 63/63） |
| 六视口 | 429/0（较 7.3 的 427 +2 条 fx74 新断言） |
| pkgcheck | 169/169 FAIL=0 |
| artifacts | 309/309 FAIL=0 |
| 体检 | bugs=0 consoleErrors=0 |
| 死按钮 | 0 |

## 四、版本同步复核（bump 坑）

bump 7.3→7.4 又把 `regression73.js` 的版本断言从 7.3.0 跟成 7.4.0，而 FX73_VERSION 锁在 7.3.0。已锁回，并全量扫描 reg70~74 确认各锁各版本。**连续第四版踩同一坑，强烈建议根治 `_bumpver.js`。**

## 五、边界与限制

- 彩蛋恋人判定用 FX38 既有 `isLover()/isMarried()`，不新增婚姻路径、不碰七海红线（第二人称、禁词、不进 DATA.ROMANCE）。
- APK 本机无 adb/模拟器，未真机验证；双端产物已做字节一致性校验（APK 内 74 层与工程源逐字节相同）。
- 「去收」仅修跳转，不代领取——到 pethome 后仍需点对应收取按钮，与 FX7.2 纯读设计一致。
