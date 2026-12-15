# FX6.4 缺陷修复说明

结论先行：本轮先做静态审查列出候选，再用隔离存档动态探针逐条实跑定性——两条静态 P0 被证伪、一条静态可疑未确证，只修动态确证的 5 条。修前修后数据逐条对应。

## 一、方法

- 静态审查子代理：全页面结构、core.js 清洗/日期/异常、增量层坏模式，列出 11 条候选。
- `test/_full_probe.js`：构造脏档走真实 `sanitizeLoadedState` + 渲染路径，实测每条是否真触发。
- `test/_visual_probe.js` / `_smallbtn_probe.js`：三尺寸测四页按钮几何、溢出、字号。
- `test/_flow_probe.js`：端到端业务流程，覆盖核心操作链路。

## 二、证伪的候选（不改）

| 候选 | 静态说法 | 动态实测 | 判定 |
|---|---|---|---|
| chickens 未清洗致启动崩溃 | 脏 chickens 使 `buildCritters()` 抛错，boot 中断 | 5 种脏输入全部返回合法数组，`ok:true` | 证伪：`buildCritters()` 自行重建 |
| order.crop 未校验致 renderOrder 崩溃 | 脏 order 使 `CROP_MAP[o.crop].name` 抛错 | 6 种脏输入全部归一为合法订单 | 证伪：迁移层重建订单 |
| 暂停遮罩盖弹层 | 暂停后所有入口点了没反应 | 未确证触发链，可能是「暂停即锁定 UI」设计意图 | 待定，不改 |

这三条若按静态结论改，属于无谓改动，反而引入回归风险。「静态可疑必须真实输入跑过」是本轮守住的纪律。

## 三、确证并修复的 5 条

### FIX-1 便签脏字段 NaN（P3）

- **修前实测**：`notes:[{id:'x',title:'y'},{id:'z',at:'bad'}]` 经 `renderNotes()` 后 HTML 含 `NaN`（`b.at-a.at` 排序与 `fmtTime(n.at)` 脚注）。
- **修法**：`world64.js` 包装 `sanitizeLoadedState`，把每条 note 的 `at` 归一为有限正数（非法取当前时间）、`title/body` 归一为字符串并截到 30/600、`pinned` 归一为布尔。
- **修后**：`HAS_NaN` → `clean`；所有 note 的 `at` 有限为正、标题正文均为字符串。

### FIX-2 待办反复勾选刷经验（P2，经济漏洞）

- **修前实测**：金币 0、exp 0 起，勾选→取消→勾选→取消，金币 `[8,0,8,0]`、经验 `[3,3,6,6]`——取消退金币但不退经验，每轮净赚 3 经验，可无限升级。
- **修法**：`world64.js` 包装全局 `toggleTodo`，在 todo 对象上记 `rewarded`：首次勾选走原函数发奖并标记；取消时回滚 3 经验、保留标记；已标记过的再次勾选只补 8 金币并写完成记录，跳过会重复给经验的原函数。每个待办一生只发一次经验。
- **修后**：金币 `[8,0,8,0]` 正常，经验 `[3,0,0,0]`——首次给 3、取消回滚、再勾不再给。首次正常奖励仍保留（回归 B.firstReward 守着）。
- **边界**：不依赖 `doneLog`（只有 80 条会滚动丢失），标记挂在 todo 本身，稳定。

### FIX-3 切页签不关 sheet（P2）

- **修前实测**：打开 `shop` sheet 后点农场页签，sheet `after=true`、scrim `scrimAfter=true`，遮住新页面。
- **修法**：`ui64.js` 在 document click 捕获阶段检测 `.tab`，若有可见 `.sheet` 先 `hideSheets()` 再放行切页，与 FX6.1「切页先收播片」同类。
- **修后**：`before=true → after=false`，scrim 同步关闭。

### FIX-4 跨现实日专注统计不重置（P2）

- **修前实测**：`statDate='2000-01-01'`、`pomoToday=9` 经读档后仍是 9——重置只在 `load()` 内联检查，常驻进程跨午夜不触发。
- **修法**：`world64.js` 在 `Hooks.on('newDay')` 比对 `state.statDate` 与现实日期，不同则清零 `pomoToday/focusMinToday` 并更新标记。不动 `pomoTotal/focusMinTotal`。
- **修后**：`pomoToday 9→0`、`focusMinToday 999→0`、`statDate` 更新为今天。

### FIX-5 标题栏第 2/3 圆点无处理器（P3）

- **修前实测**：三个 `.dots i` 仅第一个 `cursor:pointer` 且有关闭 title，另两个 `cursor:auto`、无 title。
- **修法**：`ui64.js` 给第 2/3 个圆点补与第一个一致的关闭动作（先保存再关闭，`petAPI` 缺失走 `window.close()`）、pointer 与 title。
- **修后**：三个圆点全部 `cursor:pointer`、全部有 title。

## 四、明确不改的项（待定 / 全局债务）

| 项 | 原因 |
|---|---|
| `.btn-s` 19px 小按钮（世界页 17 个、记录页 1 个） | 历史通用基线，全局改高波及几十套回归；列入全局一致性债务 |
| 暂停遮罩盖弹层 | 静态可疑，可能是设计意图，未确证触发链 |
| 播片图无 onerror 兜底 | 当前引用资源全部存在，未触发；防御性缺失非当前缺陷 |
| fishgame/pauseVeil 不在 hideSheets 管理 | 未发现同屏调用链，无实际触发 |

## 五、端到端业务流程（实测）

`test/_flow_probe.js` 一条链路走完，全程 `ok:true`、控制台 0 错误：

农场种植→浇水→跨天推进→收获 → 卖库存 → 订单渲染与交单 → 专注计时启停 → 世界页切场景 → 希望峰播片 → Lab 真由理对话（立绘正确为 mayuri.png）→ 存档序列化往返（天数/金币/田块数保留）→ 便签增改渲染。

## 六、边界与风险

- 增量新层，core.js / ui.js / 既有 ui*.js 一行未动。
- 待办反刷只影响「同一待办反复勾选」，正常一次完成奖励不变。
- 便签清洗只归一类型与长度，不删除用户的真实内容。
- 统计重置只清「今日」，总累计保留；与 load() 内联重置不冲突（同条件幂等）。
- 剧本、硬断言表、歌词、彩蛋线、角色名册原样。
