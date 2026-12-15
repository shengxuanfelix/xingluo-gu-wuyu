# 《星洛谷狂想曲》FX2.0 视觉规格（补丁式增量 · 版本号不变）

| 项 | 值 |
|---|---|
| 基线 | FX2.0 / `v2.0.0`，本轮为补丁式增量，**版本号不变** |
| 本轮输出 | `docs/art/FX2.0-视觉规格.md`、`style21-art.css` |
| 窗口 | **480×720**（`main.js` `WIN_W=480` / `WIN_H=720`，`resizable:false`） |
| 挂载 | `style21.css` → `style21-art.css`（由 team-lead 挂到 `index.html`） |
| 命名空间 | 所有选择器以 `.art21-` 前缀开头 |
| 可访问性 | 维持 **Standard** |
| 不修改 | `index.html`、`style.css`、`style15/16/17/18/19/20.css`、`style15-art.css`、`style21.css`、任何 `js/`、`package.json`、`test/*` |

---

## 0. 两条铁律（本项目已踩过两次，写在最前面）

1. **窗口真实尺寸 480×720。** 所有尺寸、列数、留白按此计算；**不要按 456×900 或 980 宽设计**。窗口 `resizable:false`，媒体查询不能假设视口会变宽；全屏态的 3 列通过修饰类 `art21-homes-wide` 切换（见 2.1），不靠 `@media (min-width:...)` 猜宽度。
2. **禁止 opacity 入场动画。** 同时禁止 `transform` 入场、`animation-fill-mode: both`、`@keyframes` 入场。桌宠窗口常驻后台、rAF 被节流时，动画不推进会把元素钉死在 `opacity:0` / `translateY(100%)`，表现为「整块内容消失」。**默认态必须就是最终可见态**；本层只用 `filter` / `border-color` / `background-color` / `box-shadow` / `width` 的 ≤500ms `transition`。注：`style.css` 里 `.sheet` 自带的 `slideUp` 由基础层负责，本层不叠加、不覆盖、不新增任何入场动画。

---

## 1. 视觉身份延续说明

FX2.0 沿用 FX1.5 已确立的品牌轨，**不另起炉灶**：

- **品牌轨（一眼看完的游戏界面）**：480×720 小窗、信息密度高但层级清楚；层级只靠**字重 + 字号 + 面积**，不用衬线字体、不用廉价多色渐变堆砌、不用描边字/文字阴影。
- **单一变量 = 应援色**：四处新 UI 共用同一套构图/光线/边框语言，只有 `--art21-accent`（默认 `#C88A3C`）随场景/NPC 变化。深渊侧另用 `--art21-h` 做极小面积的色相点缀，不算第二个变量体系（见 2.3）。
- **无衬线**：`"PingFang SC","Microsoft YaHei","Segoe UI",system-ui,sans-serif`，只在本层容器上声明，不改全局字体。
- **克制装饰**：纸纹只用一条 `rgba(160,125,70,.028)` 的极淡重复渐变；进度条用「内阴影 + 内高光 + 纯色填充」，不用彩虹渐变、不用条纹动画；圆角全层收敛在 5~12px 两档。
- **浅奶油底上的深褐字**：picker 弹层底色为 `#fdf3dc`（`style.css` `.sheet`），`.picker-body` 文字 `#5a4a32`。FX1.9 踩过「浅字压浅底 / 深底深字不可读」的坑，本层所有文字一律 `#5A3A18`（约 8.2:1）/ `#8A7355`（约 4.6:1），**不给任何新 UI 加深色底**。

---

## 2. 四处规格表

### 2.1 社区「每家每户」卡片

`FX21_HOMES` 有 20+ 位 NPC 的家，由 `ui17.js` 在 `community` 场景追加区块。

| 项 | 规格 |
|---|---|
| 行容器 | `.art21-homes`，`display:grid`，`grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr))`，`gap:8px`，`align-items:start`。480 宽减去场景内边距后约 2 列；容器更窄时自动掉到 1 列（**每行 1~2 卡**） |
| 宽屏 3 列 | 全屏态给行容器加修饰类 `art21-homes-wide` → `repeat(3,minmax(0,1fr))`。备选：由 `style21.css` 写 `#app.is-full .art21-homes{grid-template-columns:repeat(3,minmax(0,1fr))}`（该文件不受本层 `.art21-` 前缀纪律约束）。**两种落法等价，选一即可** |
| 卡片 | `.art21-home`，`padding:9px 10px 10px`，`border:1px solid #E8D7B8`，`border-radius:12px`，底 `#FFFDF6`，阴影 `0 2px 8px rgba(120,85,45,.07)`；`isolation:isolate` 建立局部层叠上下文，`min-width:0` |
| 头部 | `.art21-home-head`，flex 行 `gap:6px`，下距 `7px`，名字 `10.5px/800/#5A3A18`，`z-index:2`，`min-width:0`，自然折行 |
| 门牌徽标 | `.art21-home-door`，`8px/800`，胶囊 `999px`，底 `#FBF6EC`，边 `#DFD2BB`，`flex:none` 靠右。`::before` 画 **7×7 圆**：默认空心（`1.5px solid #A08A6A` + 透明底）= 不在家；`.art21-home-open` 时实心应援色 = 在家。**形状 + HTML 文字「在家 / 不在家」+ 颜色三重编码，不单靠颜色** |
| 好感 | `.art21-home-meta`，`8.5px/700/#8A7355`，`padding-bottom:9px`；数值文本（如「好感 7/10」）必须在 DOM 里。`::after` 画 6px 轨道 `#EFE3CB` + 内阴影，`::before` 画填充 `width:min(var(--art21-progress,0%),100%)`、底 `var(--art21-accent)`，`transition:width .42s` |
| 未达标 | `.art21-home-locked`：边 `#DFD2BB`、底 `#FBF6EC`、`filter:saturate(.62)`、去阴影、去 hover 反馈。**克制，不用红色/锁形警示、不降透明度**；门槛文字（如「还需 2 心」）由 HTML 输出 |
| 夜间（18 点后） | 行容器加 `art21-homes-night`（或单卡加 `art21-home-night`）：底转 `#FFF3DF`、阴影转 `0 2px 10px rgba(160,100,40,.10)`。**只改底色与阴影**，不覆盖 locked 的边框/降饱和，保持克制 |
| 动效 | hover `border-color / box-shadow / filter` `.22s`；进度条 `.42s`。**无入场动画**，默认态完整可见 |

### 2.2 信纸与「留张字条」

| 项 | 规格 |
|---|---|
| 容器 | `.art21-letter`，`padding:2px 0`，`min-width:0` |
| 纸面 | `.art21-letter-paper`，`padding:13px 15px 14px`，`border:1px solid #D9BE8E`，`border-radius:6px`（纸感，不用大圆角），底 `#FFFBF0`；**极淡纸纹** `repeating-linear-gradient(180deg, rgba(160,125,70,.028) 0 1px, transparent 1px 22px)`；双线内框 `inset 0 0 0 4px rgba(255,251,240,.9), inset 0 0 0 5px rgba(217,190,142,.5)` + 外阴影 `0 2px 10px rgba(120,85,45,.10)`；正文 `10px/1.7/#5A3A18`，`white-space:normal` |
| 配色坑 | picker 弹层是浅奶油底，**纸面不许叠深色遮罩、不许用浅色字**。文字对比度 ≥4.5:1 |
| 8 条模板 | `.art21-letter-line` × 8，用原生 `<button aria-pressed="true|false">`。`display:block;width:100%`，`padding:7px 9px`，下距 `5px`，`9.5px/600/#5A3A18`，`line-height:1.55`，边 `#E8D7B8` + 左侧 `3px solid transparent`，圆角 `8px`，底 `#FFFDF6`，自然折行 |
| 选中态 | `[aria-pressed="true"]` 或 `art21-letter-line-on`：左侧竖条转 `var(--art21-accent)`、底转 `#FFF3DF`、字重转 800、内描边 `inset 0 0 0 1px rgba(200,138,60,.16)`。**形状（竖条）+ 字重 + 底色三重编码** |
| 已寄出 | `.art21-letter-sent`，`padding:8px 10px`，`1px dashed #C8B48F`，圆角 `8px`，底 `#FBF6EC`，`9px/700/#7A6242`，`filter:saturate(.65)`。**不降透明度** |
| 次日反馈 | `.art21-letter-next`，`padding:9px 11px 9px 24px`，边 `#C9A86A`，圆角 `9px`，底 `#FFF3DF`，`9.5px/800/#5A3A18`；`::before` 画 8×8 空心圆形状徽标（不生成文字），文字「次日赴约」由 HTML 输出 |
| 动效 | hover / 选中 `border-color / background-color / filter` `.22s`；**无入场动画** |

### 2.3 深渊第七区地图卡与场景头

| 项 | 规格 |
|---|---|
| 协调原则 | `style17/18/19.css` 的深渊**战斗面板**是深紫底 + `--h` 换色相（1→12 层：196/206/216/228/240/252/266/278/292/306/318/334）。但**地图卡在浅色地图列表里**，照搬深底会造成「浅列表里嵌一块深板」的割裂，也会让深褐字不可读。本层只把色相收敛成小面积点缀：`--art21-h`（默认 `266` = 第七区），用在 3px 左边框与当前层高亮 |
| 12 层色相 | 由 `ui17.js` 在 `.art21-abyss-card` 上写内联 `style="--art21-h:<值>"`，取值表：1=196、2=206、3=216、4=228、5=240、6=252、**7=266**、8=278、9=292、10=306、11=318、12=334。与 `style17.css` 的 `--h` 一一对应，不改它 |
| 地图卡 | `.art21-abyss-card`，`padding:9px 10px`，`border:1px solid #E8D7B8` + `border-left:3px solid hsl(var(--art21-h,266) 38% 56%)`，圆角 `11px`，底 `#FFFDF6`，阴影 `0 2px 8px rgba(120,85,45,.07)`，`isolation:isolate` |
| 当前层 | `.art21-abyss-card-now`：边 `hsl(var(--art21-h) 34% 68%)`、底 `#FFFCF3`、内描边 `hsl(var(--art21-h) 40% 84%)`。层号同时加 `art21-abyss-floor-now`，并**必须有文字「当前」**，不靠颜色 |
| 场景头 | 由 `.art21-abyss-floor`（层号，20px 高，`min-width:26px`，`8.5px/900`，圆角 `5px`）+ `.art21-abyss-tagline`（层标语，`11px/800/#5A3A18`，自然折行）组合，不新增类名。两者 `z-index:2`/`min-width:0` |
| 12 层标题 | 每层一个 `.art21-abyss-floor`（`第 N 层`）+ 紧跟 `.art21-abyss-tagline`；容器用列表/网格排布，480 宽下每行 1~2 条，不裁字 |
| 下潜前 prep | `.art21-abyss-prep`，回合外选路线 / 带遗物：`display:grid`，`repeat(auto-fill,minmax(min(140px,100%),1fr))`，`gap:6px`，`padding:8px`，边 `#E8D7B8`，圆角 `10px`，底 `#FFFBF0`。子项用 `<button aria-pressed>`，选中态同 2.2（左竖条 + 字重 + 底色） |
| 动效 | hover `border-color / box-shadow / background-color` `.22s`；**无入场动画** |

### 2.4 遮挡与可访问性复查

见第 3、4 节（口径 + 四处自检清单 + 矩阵）。

---

## 3. 遮挡自检清单（沿用 FX2.0 三点采样口径）

### 3.1 判定口径（不得简化）

```
1) 采样前：临时 img.style.pointerEvents = 'auto'；
   测完必须在 finally 里还原原值（不能永久改 DOM）。
2) 同层比较：IMG 与文字必须 closest('.sheet') 一致，
   或 closest('.page') 一致；不同弹层 / 不同页签的元素互不算遮挡。
3) 三点采样：取文字矩形的「左中 / 中 / 右中」三点，
   ≥2 点命中同一 IMG 才判为遮挡；单点命中不算。
4) 判为遮挡时优先修 z-index 与 min-width:0（同 style20.css 思路），
   不要靠裁图、降透明度或改 visibility 规避。
```

### 3.2 本轮新增 4 处 UI 的自检清单

| 处 | 检查点 | 通过条件 |
|---|---|---|
| **① 每家每户卡片** | 门牌徽标 `.art21-home-door` 与名字文字同排；头像/立绘若插入 head，文字是否被压 | head 文字列 `z-index:2` + `min-width:0`；三点采样 ≥2 点命中 IMG 才算遮挡，实测 0 处；门牌 `flex:none` 不被挤压 |
| ① | 好感数值文本 vs `.art21-home-meta::before` 进度填充 | 数值文本在 DOM 文本节点里可读（不是纯 CSS 计数）；伪元素是装饰、不覆盖文字；轨道 `padding-bottom:9px` 留白足够，文字与 6px 条不重叠 |
| ① | `art21-home-locked` / 夜间 `art21-homes-night` 两态 | 两态下文字仍 ≥4.5:1、不被 `filter:saturate()` 削弱可读性；夜间不覆盖 locked 的边框；无元素因动效消失 |
| ① | 480 宽 2 列 / 全屏 3 列 | 两种列数下卡片不横向溢出，长 NPC 名自然折行；`min(210px,100%)` 保证窄容器掉 1 列 |
| **② 信纸与字条** | 纸纹渐变 vs 文字可读性 | `rgba(...,.028)` 极淡，不形成深色块；三点采样文字矩形不命中任何 IMG；浅奶油底 + 深褐字 ≥4.5:1 |
| ② | 8 条模板列表与选中态 | 8 条全部可见、无 `max-height`/`overflow:hidden` 裁切；`aria-pressed` 切换后选中项仍有左侧竖条 + 字重 + 文字三重编码 |
| ② | `.art21-letter-sent` / `.art21-letter-next` | `filter:saturate(.65)` 不吞文字；`::before` 形状徽标不压住文字（左内边距 24px 留位） |
| **③ 深渊地图卡与场景头** | 12 层标题 + 当前层高亮 | 长层标语自然折行不裁字；层号 `white-space:nowrap` 仅用于 2~4 字编号且 `flex:none`；当前层有文字「当前」 |
| ③ | 浅色列表里不出现深底块 | 卡片底恒为 `#FFFDF6`，只有 3px 左边框用 `hsl(--art21-h)`；文字 `#5A3A18` 对比达标 |
| **④ 下潜前 prep** | 路线 / 遗物选项与文字 | 子项 `min-width:0` + `white-space:normal`；三点采样不命中 IMG；选中态三重编码；480 宽下 1~2 列不溢出 |
| ④ | 四处通用 | `prefers-reduced-motion` 下所有 transition 归零后，四处 UI 仍为最终可见态（无元素消失）；`prefers-contrast: more` 下描边加深、locked 的降饱和关闭 |

---

## 4. 可访问性矩阵（维持 Standard）

| 特性 | Standard 要求 | 本轮落地 |
|---|---|---|
| 对比度 | 正文 ≥4.5:1；大字/图形 ≥3:1 | `#5A3A18` on `#FFF8E8`/`#fdf3dc` ≈8.2:1；次文 `#8A7355` ≈4.6:1；弱文 `#A08A6A` 仅用于 8~8.5px 徽标旁的非关键装饰，不承载唯一信息 |
| 三重编码 | 好感 / 状态不得只靠颜色 | 门牌「实心圆+在家 / 空心圆+不在家」；好感「应援色条 + 数值文本 + 轨道形状」；选中态「左竖条 + 字重 + 底色 + `aria-pressed`」；当前层「高亮 + 文字『当前』」 |
| 动效减弱 | `prefers-reduced-motion` 全量降级 | 第 6 节：本层所有 `transition` / `animation` 归零，hover 的 `filter` 归零；默认态本就可见，降级不会让任何元素消失 |
| 高对比 | `prefers-contrast: more` 加深描边 | 第 5 节：所有卡片/按钮/纸面边框转 `#8A7355`，meta 与 sent 文字转 `#3A2410`，关闭 locked 的 `filter:saturate()` |
| 文字替代 | 立绘 `alt` + `role="img" aria-label`；装饰层 `aria-hidden` | 本层新增纯装饰 `::before/::after`（门牌圆点、进度条、次日圆点）一律 `content:''`，不生成可访问文本；若 `ui17.js` 插入头像/立绘，须带 `alt` 与框 `role="img" aria-label`，装饰层 `aria-hidden="true"` |
| 焦点可见 | 自定义 `:focus-visible` 2px 应援色描边 | 第 4 节覆盖 `.art21-home` / `.art21-letter-line` / `.art21-letter-next` / `.art21-abyss-card` / `.art21-abyss-floor` / `.art21-abyss-prep [aria-pressed]`，`outline-offset:2px` |
| 文本缩放 | 200% 缩放信息不丢失 | 所有文字容器 `white-space:normal` + `overflow:visible`；仅层号/门牌等 2~5 字徽标用 `nowrap` 且 `flex:none`；无固定高度裁切 |
| 动效时长 | ≤500ms | hover/选中 `.22s`，进度条 `.42s`；无入场、无循环动画 |

> 定位：Basic 只保证「不靠颜色单通道」，Comprehensive 需三套色盲色板 + 全键盘通关，本项目维持 **Standard**（与 FX1.5 一致），不升级也不降级的理由：单窗口、无计时竞技、无高风险色觉判定。

---

## 5. 禁用清单

1. 任何 `opacity` / `transform` **入场动画**、`animation-fill-mode: both`、`@keyframes` 入场（本项目已踩过两次，会导致后台窗口内容永久不可见）。
2. 用 `!important` 或高特异性选择器覆盖外部全局样式。
3. 裸覆盖 `.sheet` / `.card` / `.fx-*` / `.fx15-*` / `.fx17-*` / `.fx19-*` 等已有类。
4. 给任何容器加 `max-height` + `overflow:hidden` 裁长文本（关系网 42 字、邀请函 36 字、字条模板 8 条的教训）。
5. 在浅奶油 picker 底上叠深色底 / 深色遮罩 / 浅色字（FX1.9 配色坑）。
6. 把深渊战斗面板的深紫底照搬到浅色地图列表。
7. 只靠颜色区分在家/不在家、选中/未选中、当前层/其他层。
8. 用降透明度表达「未达标 / 已寄出 / 不可选」（一律用 `filter:saturate()` + 边框 + 文字）。
9. 衬线字体、艺术字、描边字、文字阴影、廉价多色渐变、霓虹发光、玻璃拟态。
10. 纯 CSS 计数导致好感数值不在 DOM 文本里；`content` 生成承载信息的文字。
11. 超过 500ms 的动效、循环呼吸动画、自动轮播。
12. 按 456×900 或 980 宽做布局假设；依赖 `@media (min-width:...)` 猜全屏宽度。

---

## 6. 与 style20 / style21 的层叠边界说明

### 6.1 与 `style20.css`（UI 结构加固）

`style20.css` 已做：头像 `isolation:isolate` + `flex:none`、文字列 `z-index:2;min-width:0`、`[src*="_face"]` 取景 `50% 20%`、`.sx-av{overflow:visible}`、toast 去残影。**本层不修改其中任何一条规则**，只在新卡片内部**同向**加固：

- `.art21-home` / `.art21-abyss-card` 自己 `isolation:isolate`，层叠比较局限在卡片内；
- `.art21-home-head` / `.art21-home-meta` / `.art21-abyss-floor` / `.art21-abyss-tagline` 给 `z-index:2` + `min-width:0`；
- **不用 `overflow:hidden` 裁角标**（门牌徽标、层号都有负向或外扩风险，裁掉就是 style20 修过的老问题）；
- 不触碰 `.dva` / `.sx-av` / `.fx17-face` / `.art-pt-frame` / `[src*="_face"]` / `.toast` 任何选择器。

### 6.2 与 `style21.css`（engineering-lead 的 FX2.0 规则层）

- 挂载顺序 `style21.css` → `style21-art.css`，本层在其后。
- 本层**所有选择器以 `.art21-` 开头**，不写 `.fx21-*` 或任何裸全局类；不使用优先级强制覆盖；两文件不定义同签名规则，因此**实际效果与加载顺序无关**（幂等）。
- 唯一的跨文件协作点是全屏态 3 列：主路径由 `ui17.js` 加 `art21-homes-wide` 修饰类；若改由 `style21.css` 写 `#app.is-full .art21-homes{grid-template-columns:repeat(3,minmax(0,1fr))}`，该文件不受本层前缀纪律约束，效果等价。**不要两边都写同签名规则**（FX1.5 出现过幂等重复，虽无害但会制造审计噪音）。

### 6.3 与 `style17/18/19.css`（深渊深底体系）

- 不复用、不覆盖它们的深紫底与 `--h` 变量名；本层另起 `--art21-h`，默认 `266`（第七区），按 2.3 的 12 层映射由内联变量覆盖，色相值一一对应。
- 深渊战斗面板内部若需要本层卡片，仍保持浅底 + 深褐字，不随深底反转；若产品要求深底版本，属新需求，需另行定规格。

---

## 附录 A：`ui17.js` 类名与数据属性契约（交付 engineering-lead）

| 类名 / 属性 | 用在哪 | 触发条件 / 取值 |
|---|---|---|
| `.art21-homes` | 每家每户行容器 | 固定 |
| `art21-homes-wide` | 同上，附加修饰类 | 全屏态时加 → 3 列 |
| `art21-homes-night` | 同上，附加修饰类 | 18 点后加 → 夜间暖色 |
| `.art21-home` | 每户卡片 | 固定；20+ 张 |
| `art21-home-open` | 卡片附加修饰类 | 该 NPC 在家 |
| `art21-home-locked` | 卡片附加修饰类 | 好感未达标 |
| `art21-home-night` | 卡片附加修饰类（可选） | 单卡级夜间，与行容器级二选一 |
| `.art21-home-head` | 头部行（名字 + 门牌） | 固定 |
| `.art21-home-door` | 门牌徽标 | **必须输出文字「在家」/「不在家」**，CSS 只画形状 |
| `.art21-home-meta` | 好感文字行 | **必须输出数值文本**（如「好感 7/10」） |
| `--art21-progress` | `.art21-home-meta` 内联 | `0%`~`100%`，如 `style="--art21-progress:70%"` |
| `--art21-accent` | 行容器 / 卡片内联 | 该 NPC 应援色，缺省回退 `#C88A3C` |
| `.art21-letter` | 写信 UI 外层 | 固定 |
| `.art21-letter-paper` | 信纸纸面 | 固定 |
| `.art21-letter-line` | 字条模板 × 8 | 用 `<button aria-pressed="true|false">`，或加 `art21-letter-line-on` |
| `.art21-letter-sent` | 已寄出反馈 | 寄出后显示 |
| `.art21-letter-next` | 次日赴约反馈 | 次日显示；左内边距 24px 给形状徽标留位 |
| `.art21-abyss-card` | 第七区地图卡 | 固定；内联 `--art21-h`（12 层色相见 2.3） |
| `art21-abyss-card-now` | 卡片附加修饰类 | 当前所在层 |
| `.art21-abyss-floor` | 12 层编号 | 每层一个；当前层加 `art21-abyss-floor-now` **并输出文字「当前」** |
| `.art21-abyss-tagline` | 层标语 / 场景头 | 固定，允许长文本自然折行 |
| `.art21-abyss-prep` | 下潜前回合外选择容器 | 固定；子项用 `<button aria-pressed>` |

**通用要求**：所有新增 `<img>` 带 `alt`，立绘框带 `role="img" aria-label`，纯装饰层 `aria-hidden="true"`；`aria-pressed` 必须真实反映选中态（可访问性 Standard 的焦点/状态语义）。
