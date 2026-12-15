# FX5.5 主理人汇编与决策清单

> 项目：星洛谷狂想曲 · 主理人：游承峰（工作室主理人）
> 阶段：Phase 6 打磨（排雷 + 内容深耕）
> 日期：2026-11-18
> 本轮范围：全面排查修复 bug + 深度扩展优化；**用户拍板：出改动与回归，暂不 bump / 不打包**

---

## 一、阶段诊断（Phase 0，主理人独占）

项目处于 **Phase 6 打磨 ↔ Phase 7 发布** 之间。FX5.4 已完整交付（46 套回归 PASS 4549 / FAIL 0、双端产物齐全、版本链 5.4.0 / versionCode 540），是成熟态项目。本轮是打磨期的「排雷 + 内容深耕」，不是从零搭建。

两路只读审查（Explore）+ 主理人最小复现实跑，从全工程中筛出 3 条「可直接构造复现」的真 bug；其余理论项按纪律排除。

## 二、三条证红 bug（主理人复现脚本 test/_fx55_repro.js）

| 编号 | 问题 | 证红结果 | 级别 |
|---|---|---|---|
| B1 | 脏档 `world.npc[id].hearts=-1` → `'♥'.repeat()` RangeError，sanitize 不修 | `RangeError: Invalid count value: -1`；sanitize 后仍 `-1` | P1 |
| B2 | 脏档 `world.aviary.follower.id` 无效 → `undefined.emoji` | `TypeError: Cannot read properties of undefined` | P2 |
| B3 | 金币→爪印币兑换 `w.daily.exchange` 跨天不重置 | 换 3 次后跨天仍 3 → 终身 3 次（文案写「今日 X/3」） | P2 |

**按纪律排除的理论项**：廿一点和局返水、做空押金链、交割封顶——均无正常操作路径稳定复现，不为假设改代码。

## 三、成员产出与一致性判定

| 成员 | 交付 | 路径 | 判定 |
|---|---|---|---|
| engineering-lead | 四层增量 + 三 bug 修复 + 常客来信 | js/data55.js / world55.js / ui55.js / style55.css | PASS |
| design-strategist | 常客来信 GDD + 27 条合规语料 | design/FX5.5-常客来信GDD.md | PASS |
| quality-lead | regression55（50 断言）+ 测试策略 | test/regression55.js / FX5.5-测试策略.md | PASS |
| release-ops-lead | FX5.5 收口清单（NO-GO） | production/FX5.5-收口清单.md | PASS |

### 跨成员一致性检查发现的唯一真问题（已闭环）

**问题**：工程首次交付的 `DATA.FX55_LETTERS` 只有 6 条自写通用模板，占位符 `{n}{c}{item}{who}{place}`（其中 `{n}` 当「天数」），与策划 27 条分 10 组的语料、占位符语义（`{n}`=名字）**双重冲突**。主理人中转过「逐字采用策划语料」的指令未被工程执行。

**影响**：七海线/剧场/深渊/中性兜底这些有专门红线约束的语料一条都没进游戏；letter() 读感是「第N天谁在何处留几份什么」的流水账，违背去 AI 味基调。

**处置**：主理人亲自比对源码抓到，未放行；给工程下发精确 spec（逐字采用 27 条、占位符统一为 `{n}{who}{place}{floor}`、按 GDD §7 素材映射填充、保持只读/幂等/确定性）。工程二次交付后，主理人正则逐字复核：`verbatim=true`（27/27 与 GDD 一一对应）、占位符集合仅 `{n}{who}{place}{floor}`、禁词 0。**已闭环**。

> 经验：并行协作时成员可能因上下文重叠而跳过主理人中转的上游产出，自行写「差不多」的版本。跨成员产出的一致性必须逐字比对源码，不能只看成员自检通过。

## 四、质量门判定（主理人统一执行，非成员自检）

| 门禁 | 结果 | 说明 |
|---|---|---|
| regression55（隔离假档） | **50 / 50**，console 0 | 三 bug 修复（含 `advanceDay(true)` 真跨天路径）、来信只读/同日幂等/确定性、包装链双标记 `_fx54Wrapped`+`_fx55Wrapped`、硬表零变动 |
| 全量回归（46 套） | **PASS 4549 / FAIL 0 / BAD none** | 历史 45 套 + regression55，无功能回归 |
| 移动版六视口 | **377 / 0** | 现有移动版未被新层破坏（本轮未重建 www，符合暂不打包边界） |
| 文案门禁 | **GATE=PASS HARD=0** | 新层零违规 |
| 新语料禁词直检 | **0 命中** | 主理人补盲区：文案门禁脚本清单只到 data49，未自动覆盖 data55，此项为人工直检补上 |
| 死按钮静态扫 | 无新增死按钮 | 输出为历史层 button 模板，非红项 |
| 体检 | **bugs=0 consoleErrors=0** | — |
| 语法 / CSS 纪律 | 四 js node --check 全过；style55 禁词 0 | — |

**已知盲区**（不得写成「已验证」）：① APK 无真机验证；② 27 条语料读感无真人朗读；③ 文案门禁脚本未自动纳入 data55（已人工直检补盲）；④ pkgcheck / artifacts 打包版校验本轮不跑（无新构建产物）。

**质量门总判定**：源码层 **PASS** / 交付层 **NO-GO**（用户拍板暂不打包）。

## 五、实现要点（供后续发布参考）

- **B1**：`FX55.cleanNpcHearts()` 挂在 `sanitizeLoadedState` 包装尾部，读档/导入两通道覆盖；hearts 经 Number+isFinite+Math.round 夹到 [0,5]，非数归 0。
- **B2**：`FX55.cleanFollower()` 兼容正常档 follower=uid 与脏档 `{id}`，查不到置 null，跟随鸟隐藏。
- **B3**：`FX55.resetExchange()` 挂 `Hooks.on('newDay')`，真跨天后归零，每天可换 3 次。
- **包装链**：`keep(wrapped, prev)` 继承全部 `_fx*`，`sanitizeLoadedState` 同时带 `_fx54Wrapped` 与 `_fx55Wrapped`；未碰 rollDay / endRun / renderWorld 热路径。
- **常客来信**：`FX55.letter()` 按 `todayStr()+'|'+state.day` 为键，FNV-1a 确定性、同日同封、只读 state、零资源写入；27 条语料分 10 组，按真实 state 映射填充；空档走 G 组中性兜底。UI55 准备页独立卡，与 FX5.4 手账卡并排不合并，未动 ui54.js。

## 六、决策清单（供用户拍板）

1. **发布 GO/NO-GO**：本轮 NO-GO（用户已拍板暂不打包）。转 GO 前置条件见 production/FX5.5-收口清单.md 第七节。
2. **下一版主题**：发布侧建议的路线图候选待用户从后续版本选择；本轮不预设。
3. **语料朗读验证**：27 条语料读感未经真人验证，建议在发布前排一次朗读测试。
4. **文案门禁脚本覆盖**：建议后续把 data55（及未来新层）纳入 `_fx49_style.js` 的自动扫描清单，消除人工补盲的遗漏风险。

## 七、本轮产物清单

四层源码：js/data55.js、js/world55.js、js/ui55.js、style55.css
方案文档：design/FX5.5-常客来信GDD.md、production/FX5.5-收口清单.md
测试资产：test/regression55.js、test/FX5.5-测试策略.md、test/_fx55_repro.js、test/FX5.5-回归日志.txt
实现说明：test/FX5.5-实现说明.md
挂载改动：index.html（4 挂载点）、package.json（build.files 追加 style55.css）
**未动**：core.js / world*.js / ui*.js 旧层生产文件、版本链（仍 5.4.0 / versionCode 540）、双端产物（无新构建）。
