# FX7.3 质量门报告 —— 番茄钟伴侣模式

## 一、需求与关键发现

需求：番茄钟新增伴侣模式，可选游戏内恋人变成看板娘陪伴工作，可交互。

动手前只读调研，最关键结论：**不重造恋人系统**。项目已有完整底座：
- `PartnerPresence.who()` 返回当前恋人（NPC 伴侣 or 次元歌姬，含 name/emoji/color/hearts/kind）
- `say(cat, force)` / `bubble()` 台词气泡机制
- `PARTNER_LINES.pomodoro` 与 `DIVA_PARTNER_LINES.pomodoro` 台词分类**已存在**
- `world7.js:815` 已监听 `Hooks.on('pomodoro')`

设计早预留了专注场景陪伴，只是缺一个"看板娘舞台"呈现出来。本版就是补这个舞台，全部复用现成接口。

## 二、交付内容（data73/world73/ui73/style73）

| 模块 | 内容 | 实现 |
|---|---|---|
| M1 开关 | 专注页控制按钮下方加"伴侣模式 开/关"，默认关（尊重只想静静计时的人）| 状态存 `w._fx73PomoMate`，UI actions 委托 |
| M2 看板娘 | 恋人形象 + 名字 + 心数 + 状态 + 气泡；NPC 用大 emoji+主题色，歌姬复用 `UI6.avatar` SVG 头像 | 挂 `#page-focus` 内，tab 切换随页面 hidden 自动显隐；签名比对避免 250ms tick 重复写 DOM |
| M3 互动 | 点看板娘说话（`say('pomodoro',true)`）；双恋人可切换；收起 | 全走 `UI.actions`，纯展示零经济改动 |
| M4 边界 | 无恋人显示引导不崩；非 focus 页隐藏；番茄完成时自动说一句 | `Hooks.on('pomodoro'/'tab'/'tick')` |

另修两处视觉问题（截图走查发现）：
1. FX7.1 心情签让专注页 `#page-focus{justify-content:center}` 把 segmented 顶进 HUD 重叠 → style73 改 flex-start
2. 伴侣模式开启时旧的小伴侣挂件 `.pdock` 与看板娘重复遮挡 → 仅 focus tab 且有恋人时隐藏

## 三、验证结果

| 项目 | 结果 |
|---|---|
| 新回归 regression73 | 22/22 PASS |
| 相关旧回归（reg7 番茄钟 83/83、reg64-72） | 全绿，计时逻辑未受影响 |
| 全量回归 65 套 | FAIL=0（本轮 reg51 未超时） |
| 六视口 | 427/0（+2）|
| pkgcheck | 166/166 |
| artifacts | 299/299 |
| 体检 diag41 | bugs=0 consoleErrors=0 |
| actcheck 死按钮 | 0 |

真跑验证覆盖：默认关、无恋人引导、设恋人后显示形象/名字/心数、点击说话气泡、切 tab 显隐与旧挂件 class 同步、收起、幂等、番茄钟函数完好、零 console 错误。截图走查确认看板娘不挤进度环、布局无重叠。

## 四、权衡与踩坑

- **NPC 恋人无立绘**：ROMANCE 恋人只有 emoji + color，没有立绘资源。看板娘用大号 emoji + 主题色氛围；歌姬有 SVG 头像生成器则复用放大。不硬造没有的素材。
- **开关默认关**：有人只想安静计时，不希望恋人一直说话。开启才出现。
- **气泡 9 秒过期**：复用 `PartnerPresence.bubble()` 的既有语义，过期显示静态 footer，不自己造新计时。
- **bump 连续三版踩同一坑**：`_bumpver` 把 regression72.js 的 `7.2.0` 跟成 `7.3.0`，但 FX72_VERSION 锁 7.2.0，导致 reg72 误红。已锁回并扫描 reg65~73 各锁各的版本。这个坑 FX7.1/7.2/7.3 连续三版出现，强烈建议后续改造 bumpver 脚本本身。
- **APK 未真机验证**：本机无 adb/模拟器。
