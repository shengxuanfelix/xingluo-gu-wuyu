# FX6.4 第二轮界面优化与缺陷修复规格

结论先行：这一轮覆盖全页面与异常/边界状态。静态审查列出的两条 P0（脏档 chickens / order 致启动崩溃）**经动态探针实测被证伪**——`buildCritters()` 与订单迁移会自行重建合法结构，不崩溃。本轮只修动态确证的 5 条问题，不把静态可疑当真 Bug 改。

## 一、诊断方法

- 静态审查子代理：全页面结构、core.js 清洗/日期/异常、增量层坏模式，列出 11 条候选。
- 动态探针 `test/_full_probe.js`：构造脏档走真实 `sanitizeLoadedState` + 渲染路径，实测每条候选是否真的触发。
- 动态探针 `test/_visual_probe.js` / `_smallbtn_probe.js`：三尺寸测四页按钮几何、溢出、字号。

## 二、关键判定：证伪的两条 P0

| 候选 | 静态说法 | 动态实测 | 判定 |
|---|---|---|---|
| chickens 未清洗致启动崩溃 | `null`/字符串/含 null 数组使 `buildCritters().forEach` 抛错 | 5 种脏输入全部返回合法数组，`ok:true`，无异常 | **证伪**，`buildCritters()` 自行重建 |
| order.crop 未校验致 renderOrder 崩溃 | `{}`/`bogus` 使 `CROP_MAP[o.crop].name` 抛错 | 6 种脏输入全部归一为合法订单，`ok:true` | **证伪**，迁移层重建订单 |

不修改这两处，避免无谓改动引入风险。这正是「静态可疑必须真实输入跑过」的纪律。

## 三、动态确证的问题与修法

### FIX-1 便签脏字段显示 NaN（P3）

- **实测**：`notes:[{id:'x',title:'y'},{id:'z',at:'bad',title:'t'}]` 经 `renderNotes()` 后 HTML 含 `NaN`（排序 `b.at-a.at`、脚注 `fmtTime(n.at)`）。
- **修法**：新增 world 层包装 `sanitizeLoadedState`，在归一化后把每条 note 的 `at` 归一为有限正数（非法取 Date.now()）、`title/body` 归一为字符串、`pinned` 归一为布尔。
- **边界**：只在读档/导入时清洗一次，不改运行时输入；`title/body` 截断到原 maxlength（30/600）防止超长。

### FIX-2 待办反复勾选无限刷金币与经验（P2，经济漏洞）

- **实测**：金币 0、exp 0 起，勾选→取消→勾选→… 得金币 `[8,0,8]`、exp `[3,3,6]`——取消退金币但**不退经验**，每轮净赚经验。
- **修法**：新增 world 层包装 `toggleTodo`，取消勾选时按该待办的完成记录回滚经验；用 `doneLog` 中 `id` 作唯一凭据，保证每个待办 id 的奖励（金币+经验）一生只发一次。
- **边界**：不破坏已完成待办的显示与 doneLog 历史；金币仍按 `Math.max(0, ...)` 保护；`addExp` 是全局裸名，用 `typeof` 守卫。

### FIX-3 切页签不关闭已打开的 sheet（P2）

- **实测**：打开 `shop` sheet 后点农场页签，sheet 仍 `after=true`、scrim 仍 `scrimAfter=true`，遮住新页面。
- **修法**：新增 ui 层在 document click 捕获阶段检测 `.tab`，若有可见 `.sheet` 则先 `hideSheets()` 再放行切页。与 FX6.1「切页先收播片」同类，共用一处监听。
- **边界**：`hideSheets()` 不写存档、不改变游戏状态；不影响 sheet 内部的页签式切换（只在 `.tab` 上触发）。

### FIX-4 跨现实日专注统计不重置（P2）

- **实测**：`statDate='2000-01-01'`、`pomoToday=9` 读档后仍是 9——重置只在 `load()` 内联检查，常驻进程跨午夜不触发。
- **修法**：新增 world 层在 `Hooks.on('newDay')`（或运行时轻量检查点）比对 `state.statDate !== todayStr()`，命中则清零 `pomoToday/focusMinToday` 并更新 `statDate`。
- **边界**：不动 `pomoTotal/focusMinTotal`（总累计保持不变）；不改 load() 内联逻辑，避免双份重置冲突。

### FIX-5 标题栏第 2/3 个圆点无处理器（P3）

- **实测**：三个 `.dots i` 中仅第一个有 `cursor:pointer` 与 title「关闭（会自动保存）」，另两个 `cursor:auto`、无 title。
- **修法**：新增 ui 层给第 2、3 个圆点绑定与第一个相同的关闭动作（保存后关闭），补 `cursor:pointer` 与相同 title。消除「三个看起来一样的点只有一个能点」。
- **边界**：不改变第一个圆点行为；浏览器无 `petAPI` 时走 `window.close()` 兜底，与第一个一致。

## 四、明确不改的项（待定 / 全局债务）

| 项 | 原因 |
|---|---|
| `.btn-s` 19px 小按钮（世界页 17 个、记录页 1 个） | 历史通用基线，全局改高会波及几十套回归；本轮不动，列入全局一致性债务 |
| 暂停遮罩盖弹层 | 静态可疑，可能是「暂停即锁定 UI」的设计意图，未确证前不改 |
| 播片图无 onerror | 当前引用资源全部存在，未触发；防御性缺失非当前缺陷 |
| fishgame/pauseVeil 不在 hideSheets 管理 | 未发现同屏调用链，无实际触发，待后续按需处理 |

## 五、硬约束自检

- [x] 增量新层，不改任何旧生产文件（core.js / ui.js / 既有 ui*.js 一行不动）
- [x] 不删按钮、不改 DOM 归属、不动硬断言表
- [x] 新 CSS 若有则无禁用属性；按钮 data-id 前缀纪律
- [x] 剧本、歌词、彩蛋线、角色名册原样；金币漏洞修的是"无限刷"而非正常奖励
- [x] 每条修复都有动态实测证据，静态可疑不落地
