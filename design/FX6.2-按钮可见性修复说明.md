# FX6.2 按钮可见性与布局修复说明

结论先行：一处 P0 回归（按钮被裁到看不见）+ 一处 P1 布局拥挤，都用隔离存档探针量过几何，不是靠看代码猜。修前修后数据逐条对应，功能一个没删。

## 一、诊断方法

- `test/_card_probe.js`：量角色卡每一层的 y / 高 / 底，确认按钮是否被 `overflow:hidden` 裁切。
- `test/_btn_probe.js`：在 400 / 480 / 720 三档窗口量 `.fx17-bar-row`、`#sceneBar`、常驻 chip 的真实几何。
- `test/_cine_probe.js`：确认播片提示、Lab 卡片按钮是否正常（结论：正常，未动）。
- `test/_layout_try.js`：在页面里临时注入三种布局方案，实测几何后再定案，不靠想象。

## 二、BUG-1 角色卡按钮被裁切（P0）

**修前**（480×760，第一张卡）：

| 层 | 顶 y | 高 | 底 y |
|---|---|---|---|
| `.fx58-card`（overflow:hidden） | 789 | 188 | 977 |
| `.fx56-afford` | 921 | 17 | 938 |
| `.fx56-prog` | 940 | 17 | 957 |
| `.fx61-last` | 960 | 13 | 972 |
| `.fx56-acts`（约见/邀一杯） | 975 | 26 | **1001** |

按钮底部超出卡片 24px，两个按钮完全被裁掉。`actsBottomVsCard=23`、`btnOverflowCount=2`。

**根因**：FX6.1 加了 13px「上次见面」行、按钮从 18px 加到 26px，而卡片高度写死 188px。历史回归 58 只断言按钮 DOM 存在，不断言几何可见，漏掉了这个回归。

**修法**：`style62.css` 覆盖 `.fx58-card` 为 `min-height:214px; height:auto`。实测内容需要 212px，留 2px 余量；`min-height` 保证同行等高，`height:auto` 保证以后内容再涨也不会顶破。

**修后**：卡片高 188→218px，按钮底部 1026、卡片底 1033，`actsBottomVsCard=-7`、`btnOverflowCount=0`；16 张卡全部 `allIn=true`。三档窗口下角色按钮 `heroBtnInCard=true`。

## 三、BUG-2 场景栏 chip 堆叠拥挤（P1）

**修前**（三档窗口一致）：

| 窗口宽 | `#sceneBar` 可视宽 | 内容宽 | 常驻行 |
|---|---|---|---|
| 400 | 83px | 532px | 7 张 chip 各 35px、字号 8px |
| 480 | 139px | 532px | 同上 |
| 720 | 139px | 532px | 同上（`#app` 固定 456，窗口再宽不涨） |

7 张常驻 chip（酒馆/委托/观星/夜市/河湾/广场/全部场景）吃掉整行，把主场景滑动区压到 83–139px，希望峰/网吧入口要横滑很远。

**约束**：历史回归锁住 chip 归属（fx41/45/46/48 必须在 `.fx17-bar-row`）、`#sceneBar` 内 chip ≤9、`fx56-chip` 必须存在。因此不能删 chip、不能搬 DOM。

**方案选型**（`_layout_try.js` 实测）：

| 方案 | sceneBar 宽 | 行高 | 判定 |
|---|---|---|---|
| 原状 | 83px | 35 | ✗ |
| A 仅 flex-wrap | 138px | 60 | △ 只把 1 张 chip 换行，改善有限 |
| B 滑动区独占首行 | 367px | 60 | ✓ 采用 |

**修法**：`.fx17-bar-row{flex-wrap:wrap;}`、`#sceneBar{flex:1 1 100%;min-width:100%;order:-1;}`。主场景滑动区独占第一行铺满，7 张常驻 chip 整齐落到第二行。

**修后**：400px 下 sceneBar 83→367px，常驻 chip 全部同一行（y=230），主导航与快捷入口分层清楚。三档窗口 sceneBar 宽 367 / 423 / 423px，`barAndChipSeparate=true`。

## 四、已验证正常、未改动的部分

- Lab 角色卡按钮：`labBtnOverflow=-9`，完整在卡内。
- 播片提示 `.fx57-tip`：`tipInBox=-22`，不裁切；播片层 `cineOverflowV=0`，不溢出视口。
- 常驻 chip 不横向溢出窗口（`rowOverflow.right < innerWidth`）。

## 五、可用性与功能保持

- chip 一个没删、DOM 归属没变：`fx56-chip` / `fx38-chip` / `fx41-chip` / 农场页签都在，回归 D 组全过。
- 角色卡按钮点击仍正常打开播片；金币结晶零变动。
- 保留 `:hover` 上浮与 `:focus-visible` 焦点圈；常驻 chip 第二行加 2px 间距、统一 22px 最小点击高度。
- 剧本 615 拍 / 33 分支、硬断言表、歌词、彩蛋线全部原样。
- 新 CSS 无禁用属性；CSS 禁词扫描 0。
