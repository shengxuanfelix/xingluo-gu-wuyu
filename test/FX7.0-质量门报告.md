# FX7.0 质量门报告 —— 全游戏 Bug 深度排查与修复

## 一、排查方法（Bug Doctor 7 步链路）

本轮以「复现优先、证据驱动根因」为铁律，不做表面修补：

1. **三路静态扫雷**（只读子代理）：核心规则层 / UI 交互层 / 存档跨天经济层，覆盖 187 个 js 层、46 个 CSS。
2. **运行时全流程**：真实启动 Electron（隔离 userData）+ 逐 tab 遍历 + 18 个高频 sheet 交互 + 逐页截图，抓 console.error / window.onerror / unhandledrejection / DOM 的 NaN·undefined 文本。
3. **最小复现**：每个候选都在真实运行时构造场景，由红转绿确认。
4. **覆盖链追踪**：本项目 67 层增量覆盖，静态读旧文件极易误报——每个候选都查是否被后续层包装修复。

## 二、排查结论（诚实）

项目经 FX6.5~6.9 五轮系统性优化后，运行时很干净：

- 主流程 4 页 + 18 个 sheet：零 console 错误、零 NaN/undefined 文本
- 跨 10 天结算：无 NaN、无负数、天数严格 +1、账本正常
- 奖励 action 压测 30 次：无暴涨
- 既有体检 bugs=0；actcheck 仅 1 项死标记

### 被证伪的静态候选（不改，附证伪证据）

| 候选 | 证伪证据 |
|---|---|
| 赌场赢局不下注扣款（子代理报 P1）| world29.js:230 注释明写已修，settle 被 _fx33/_fx34 包装；真跑押 10 押红净变化 +10（正确） |
| chickens 脏档崩溃 | world54.js:39 cleanChickens() 已修；注入 null 后输出 [] |
| tab 切换一次延迟 | 精确探针：activeTab 与 visiblePages 严格一致，是截图错位误判 |
| 账本 end=0 破产日错误 | close() 跨天瞬间调 settle，此时 state.coins 就是 0，结果恰好正确 |
| 延迟弹层切页竞态 | 静态可疑，18 sheet 遍历未触发；有 ui64 hideSheets 兜底 |
| keydown 空指针 / follower 空引用 | 节点/字段在当前层恒存在，未复现 |

## 三、确证修复清单（5 项，全部真跑复现）

| 编号 | 问题 | 严重度 | 根因 | 修复 |
|---|---|---|---|---|
| F1 | 肥料在作物成熟/未浇水时仍被白扣 | P2 | core.js advanceDay 中 `if(fert) p.fert--` 在生长判定之前 | 包装 advanceDay，对「growth 没变」地块恢复 fert |
| F2 | harvestBy 脏档击穿清洗 | P2 | sanitizeLoadedState 漏字段，null 覆盖默认 {} | 包装 sanitize，归一 harvestBy 为纯对象 |
| F3 | fx64DotClose 死标记（actcheck 唯一红项）| P3 | ui64 直接监听实现关闭，却多打 data-act | ui70 移除该标记，直接监听不变 |
| F4 | save() 静默吞写盘失败 | P2 | core.js save catch 完全吞错，玩家无感知 | boot 后做存储健康检查，不可用则提示一次 |
| F5 | 离线补算 elapsed 为负丢奖励 | P2 | load 用原始 s.lastTick（未来值）| sanitize 包装里归一未来/非有限 lastTick 为 now |

全部用增量层包装实现，**不改 core.js/ui64.js 旧层**；只包冷路径（读档/跨天/写盘），不碰热路径，金币产出恒 0。

### F1 副作用验证（关键）

| 场景 | 修复前 | 修复后 | 期望 |
|---|---|---|---|
| 成熟地块 fert | 3→2（白扣）| 3→3 | 不扣 ✓ |
| 未浇水地块 fert | 3→2（白扣）| 3→3 | 不扣 ✓ |
| 正常生长地块 fert | 3→2 | 3→2 | 照常扣 ✓ |
| 正常生长地块 growth | 0→2 | 0→2 | 正常长 ✓ |

## 四、验证结果

| 项目 | 结果 |
|---|---|
| 新回归 regression70 | 17/17 PASS |
| 相关旧回归（主/reg54-69） | 全绿 |
| 全量回归 62 套 | FAIL=0；reg51 整批 GPU 崩溃超时，隔离单跑 63/63 |
| 六视口 | 421/0 |
| pkgcheck | 157/157 |
| artifacts | 269/269 |
| 体检 diag41 | bugs=0 consoleErrors=0 |
| actcheck 死按钮 | 1 → 0 |
| 文本门禁（六套 hp）| 全绿（剧本零改动） |

## 五、权衡与已知限制

- **F4 用存储健康检查而非覆写 save**：覆写全局 save 会破坏 core.js 的 wiping 保护与 _lastSaved 去重，风险高。改为 boot 后探测 localStorage 可写性，不可用时明确提示——能覆盖"隐私模式/配额满"主场景，但无法捕获运行中途才发生的偶发写盘失败。
- **F1 事后补偿而非改 core.js**：严格遵循"只加新层不改旧层"纪律。补偿只在 growth 未变时恢复 fert，已用对照测试证明不影响正常生长。
- **静态扫雷误报率高**：67 层覆盖链导致只读旧文件会误报 P1。本轮 6 个高价值候选证伪 5 个，证明"动态复现"不可省。
- **APK 未真机验证**：本机无 adb/模拟器。
