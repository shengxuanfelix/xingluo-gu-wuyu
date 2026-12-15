# FX5.9 希望峰内容勘误说明

## 排查方式

按「复现优先、证据驱动」做批量扫雷。范围：`data56/data56b*`、`world56`、`ui56`、`data58/world58/ui58`，以及共用同一套 seen 机制的 Lab 层 `world57/ui57`。

实际跑了隔离探针 `test/_hp_content_probe.js`，输出证据：

```text
ROSTER 16
PLAY_BAD []
SPEAKER_MISS []
DIRTY_SEEN {"htmlHasProgress1":false,"htmlHasProgress5":true,"next":"h2"}
DIRTY_SEEN57 {"htmlHasProgress1":false,"htmlHasProgress5":false,"next":"o2"}
AFFORD_FINAL [..., {"id":"mioda","afford":9}, ..., {"id":"chiaki","afford":9}, ...]
UNUSED {"drank":true,"heartPerScene":2,"maxAffordB":10,"affordMax":10}
CONSOLE_ERRORS []
```

## 问题清单（按严重等级）

### P2 · 脏档 seen 让进度显示失真（已修）

- **位置**：`world56.js:46` / `world57.js:55`，`ui56.js:51`、`ui57.js:37`、`ui58.js:90`
- **根因**：`ensure()` 只判断 `p.seen` 是数组，不清洗元素与重复项；UI 直接用 `p.seen.length` 算进度。脏档里数字 `1`、`null`、空串、重复 `'h1'` 都被当成已看过。
- **实测**：构造 `seen=[1,null,'h1','h1','']` 后，希望峰卡片显示 `5/5`，但 `nextScene` 仍返回 `h2`；Lab 卡片误显示「这条线走完了」，实际下一段是 `o2`。
- **影响**：玩家被误导以为线已走完；状态机与资源未受影响，无金币损失。
- **修法**：新增 `world59.js` 包装 `FX56.ensure` 与 `FX57.ensure`，在源头把 `seen` 归一为「当前剧本合法 id 的唯一字符串数组」。UI 不改，所有调用方自动一致。

### P3 · 两个结局段好感漏配（已修）

- **位置**：`data56b.js:260` 澪田唯吹 `m5`、`data56b3.js:222` 七海千秋 `c5`
- **根因**：两段都是第 5 段相处，`need:8`，但 `aff:0`；其余 14 人第 5 段均为 `aff:3`。`data56b.js` 注释写明「aff 是过关后给的好感」，规则说明也写「好感只从剧情来」。
- **实测**：顺序走完 16 人，14 人终值 10，唯吹与七海停在 9；卡片却显示「已走完她的故事」。
- **修法**：新增 `data59.js`，在加载后把 `m5` / `c5` 的 `aff` 补为 3，不改拍子、分支与台词。修后 16 人终值全部 10。

### P3 · 非功能残留（已确认，未改）

| 项 | 证据 | 处理 |
|---|---|---|
| `FX56B_TEXTS.drank` | 仅定义，无生产代码引用 | 保留，删除属清理不属 Bug 修复 |
| `FX56B_CFG.heartPerScene` / `maxAfford` | 仅定义；`world56` 用 `FX56_CFG.affordMax` | 保留，避免跨层配置连带改动 |
| `FX58_TEXTS.placeLabel/more/doneTip/filterAll` | 定义后无 UI 引用 | 保留，不影响显示与交互 |

这几项不影响玩家可见行为，按「修 Bug 不夹带优化」没有本轮改掉。

## 修后复测

同一探针复跑（真实输出）：

```text
PLAY_BAD []
AFFORD_FINAL [ ..., {"id":"mioda","afford":10}, ..., {"id":"chiaki","afford":10}, ... ]
SPEAKER_MISS []
DIRTY_SEEN {"htmlHasProgress1":true,"htmlHasProgress5":false,"next":"h2"}
DIRTY_SEEN57 {"htmlHasProgress1":true,"htmlHasProgress5":false,"next":"o2"}
CONSOLE_ERRORS []
```

新增 `test/regression59.js` 固化这些边界：脏档自愈、进度显示、下一段正确、好感终值、金币结晶零变动、硬表守恒。回归实测 **16/16**。

## 防复发

- 这类 Bug 属于「数组字段只校验类型、不校验元素」的历史遗留模式。希望峰与 Lab 同根因已一起修掉。
- 后续若新增带 `seen[]` 的章节层，`ensure()` 必须对元素做白名单归一，UI 才能安全用 `length`。
- 不要在 UI 层用 `filter()` 掩盖脏数据；那只会让进度显示好看，状态机仍会读到不同结果。根因修复在规则层。
