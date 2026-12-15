# FX7.0 全游戏 Bug 深度排查与修复规格

## 排查方法（Bug Doctor 7 步链路）

本轮不是"读代码挑刺"，而是**复现优先、证据驱动**：

1. **三路静态扫雷**（只读子代理）：核心规则层 / UI 交互层 / 存档跨天经济层，覆盖 187 个 js 层、46 个 CSS。
2. **运行时全流程**：真实启动 Electron（隔离 userData），逐 tab 遍历 + 18 个高频 sheet 交互 + 逐页截图，抓 console.error / window.onerror / unhandledrejection / DOM 异常文本。
3. **最小复现**：每个候选都用真实运行时注入构造场景，由红转绿确认。
4. **覆盖链追踪**：本项目 67 层增量覆盖，静态读旧文件极易误报——每个候选都查是否被后续层包装修复。

## 排查结论（诚实）

项目经 FX6.5~6.9 五轮系统性优化后，运行时非常干净：

- 主流程 4 页 + 18 个 sheet：零 console 错误、零 NaN/undefined 文本
- 跨 10 天结算：无 NaN、无负数、天数严格 +1、账本正常
- 奖励 action 压测 30 次：无暴涨
- 既有体检 `bugs=0`；`_actcheck` 仅 1 项死标记

### 被证伪的静态候选（不改）

| 候选 | 证伪证据 |
|---|---|
| 赌场赢局不下注扣款（子代理报 P1）| `world29.js:230` 注释明写已修，`settle` 被 `_fx33/_fx34` 包装；真跑押10押红净变化 +10（正确） |
| chickens 脏档崩溃 | `world54.js:39 cleanChickens()` 已修；注入 null 后输出 `[]` |
| tab 切换一次延迟 | 精确探针：activeTab 与 visiblePages 严格一致，是截图错位误判 |
| 账本 end=0 破产日错误 | `close()` 跨天瞬间调 settle，此时 state.coins 就是 0，结果恰好正确 |
| 延迟弹层切页竞态 | 静态可疑，18 sheet 遍历未触发；有 ui64 hideSheets 兜底 |
| keydown 空指针 / follower 空引用 | 节点/字段在当前层恒存在，静态可疑未复现 |

## 确证修复清单（5 项，全部真跑复现）

### F1 肥料在作物成熟/未浇水时仍被白扣（P2，正常玩会遇到）
- **根因**：`core.js advanceDay` 中 `if (fert) p.fert--` 在 `if (p.growth < c.days && p.watered)` 判定**之前**执行，作物已成熟或没浇水时肥照样扣，却没产生生长效果。
- **复现**：growth=2=days（成熟）+ watered + fert=3，跨一天 → fert=3→2，growth 不变。
- **修复**：把扣肥移进生长分支，只对真正发生生长的地块扣。
- **约束**：core.js 是旧层，按"只加新层不改旧层"纪律，本修复需以增量层包装 advanceDay 实现，不改 core.js 原文。

### F2 harvestBy 脏档击穿清洗（P2，导入坏档触发）
- **根因**：`core.js sanitizeLoadedState` 清洗了 notes/todos/doneLog，却漏了 `harvestBy`；`Object.assign(defaultState(), src)` 让 `harvestBy:null` 覆盖默认 `{}`，下游 `state.harvestBy[c.key]`（core.js:435）抛 TypeError。
- **复现**：注入 `harvestBy:null` → sanitize 输出仍为 null。
- **修复**：增量层包装 sanitizeLoadedState，补 harvestBy 归一（与 world54 cleanChickens 同款模式）。

### F3 fx64DotClose 死标记（P3，actcheck 唯一红项）
- **根因**：`ui64.js:48` 给圆点 2/3 绑了直接 click 监听实现关闭，却同时 `setAttribute('data-act','fx64DotClose')`，委托层无对应 handler，actcheck 判为"渲染但无人接"。
- **修复**：增量层在圆点上移除该 data-act（保留直接监听，功能不变），actcheck 归零。

### F4 save() 静默吞写盘失败（P2，健壮性/反模式6）
- **根因**：`core.js save()` catch 里完全吞掉 quota/隐私模式错误，玩家无感知丢进度。
- **修复**：增量层包装 save，失败时记录标志并节流 toast 提示（首次失败提示一次，成功写盘后重置），不在每次 8 秒轮询都打扰。

### F5 离线补算 elapsed 为负丢奖励（P2，时间回拨触发）
- **根因**：`core.js load()` 用原始 `s.lastTick`（未来值）算 elapsed，`Math.min(5, floor(负数))` 得负数 → 循环 0 次 → 离线奖励全丢，且随后 `dayStart=now` 清零当天进度。
- **复现**：注入 lastTick=now+999999999 → days=-12。
- **修复**：增量层包装 load 不易（内部状态），改为在 sanitize 包装阶段把未来/非有限的 lastTick 归一为 now（s 是同一对象引用，load 里读的是 s.lastTick，需在 sanitize 前处理）。若引用链不通，则记录为已知限制。

## 交付约束
- 版本 6.9.0 → 7.0.0 / FX7.0，versionCode 700。
- 增量层：data70.js（版本标记）、world70.js（F1/F2/F4/F5）、ui70.js（F3）。
- 老层 core.js/ui64.js/ui.js 一律不改；全部用包装/补偿实现，符合增量纪律。
- 新回归 regression70.js + 门禁；全量回归、六视口、pkgcheck、artifacts、体检全绿。
- NSIS + APK 双包，四件套齐全。
