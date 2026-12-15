# 《星洛谷狂想曲》FX1.5 美术圣经与 UI 视觉升级规格

| 项 | 值 |
|---|---|
| 版本 | FX1.5 / 立绘与视觉升级层 |
| 视觉轨道 | 品牌轨（一眼看完的游戏界面）：无衬线、层级靠字重与面积、不堆廉价渐变 |
| 画风 | 日系半写实厚涂（用户拍板） |
| 单一变量 | 应援色：16 位角色共用同一构图 / 光线 / 背景 / 笔触语言，仅应援色、发色发型、配饰变化 |
| 立绘底 | 极浅暖白，便于叠在 `#FFF8E8` 一系的任意面板上 |
| 本层文件 | `docs/art/fx15-prompts.md`、`docs/art/fx15-art-bible.md`、`js/portrait15.js`、`style15-art.css` |
| 不修改 | `index.html`、`style.css`、`js/*`（除 `portrait15.js`）、`package.json`、`test/*` |

---

## 一、视觉身份九节

### 1. 定位
一款**小窗桌面养成游戏**的视觉，不是宣传海报、不是移动端大卡片。第一要务是「一眼看完」：118×154 的半身像卡、窄栏卡片、密集但不拥挤的信息。所有视觉决策以「缩小到 96×126 仍然认得出谁是谁」为准绳。立绘是**识别锚点**，不是插画作品；任何需要放大才能欣赏的细节都是浪费。

### 2. 色彩
- 界面底色：`#FFF8E8`（暖米白）；卡片底：`#FFFDF6`；次级面：`#F6EBD6`。
- 边框：`#E8D7B8` / `#E2CDA7`；结构线：`#D9BE8E`。
- 文字：主 `#5A3A18`（约 8.2:1 于 `#FFF8E8`）、次 `#8A7355`（约 4.6:1）、弱 `#A08A6A`（仅用于 ≥14px 或非关键刻度）。
- 阴影统一 `rgba(120,85,45,.08 ~ .16)`，不用纯黑、不用彩色投影。
- **应援色是唯一允许的高饱和变量**，且只做小面积点缀：描边 1~2px、领口/发带/徽标、进度条填充。单张立绘应援色覆盖面积建议 ≤12%。
- 16 色映射见 `portrait15.js` 的 `colors` 表；`#FFFF00`（墨清弦）与 `#00FFCC`（言和）在暖白底上对比弱，**必须同时有深色轮廓或文字**，不得单独承担信息。

### 3. 字体
- 一律无衬线：`"PingFang SC","Microsoft YaHei","Segoe UI",system-ui,sans-serif`。衬线字体全禁。
- 层级只靠**字重 + 字号 + 面积**：标题 800 / 12.5~17px；正文 600 / 9.5~11.5px；刻度 700 / 8.5~9px。
- 不用斜体、不用全大写中文、不用字间距超过 .18em 的装饰性排版（仅邀请函 kicker 例外）。
- 本层只在 `.art-*` 元素上声明字体，**不改全局 `body` / `.sheet` / `.card` 字体**。

### 4. 构图
- 立绘：半身像、正面微侧（约 10~15°）、头肩完整、视线略偏画面中心，**头顶部留 8~12% 空白**，左右留白干净。
- 三档尺寸严格对齐工程：`sm` 96×126（剧情弹层左侧）、`md` 118×154（小窗默认）、`lg` 132×172（全屏）。宽高比统一 ≈0.766。
- 卡片：内边距 10~14px、圆角 6~14px（邀请函用 6px 纸感，立绘/卡片用 10~14px）。
- 信息密度靠留白分区，不靠分隔线堆砌；同一屏内圆角不超过 2 种。

### 5. 光影
- 统一**左上 45° 柔和暖光 + 极弱右侧轮廓光**；16 张立绘光源方向必须一致，否则并排会出现「不同世界」的割裂。
- 阴影软、无硬边、无强高光点；厚涂笔触可见但不抢形。
- 界面层用 1~2 层极淡投影建立层级，**不用发光渐变背景**。

### 6. 材质
- 立绘：厚涂不透明笔触、干净线稿、皮肤哑光；不发塑料高光、不写实照片质感。
- 界面：纸感优先。邀请函允许**一条**极淡重复线性纹理（纸纹），除此之外禁止纹理叠加。
- 进度条用「内阴影 + 内高光 + 底色」模拟实体感，不用彩虹渐变、不用条纹动画。

### 7. 动效
- 全部 ≤500ms：hover 位移 `.22s ~ .24s`、进度条增长 `.42s`、立绘淡入 `.28s`。
- **禁止 `animation: ... both` 的入场动画**（上一版给 `.sheet` 加 `animation:...both` 导致弹层卡在 `opacity:0`）；立绘层只用 `transition`，初始状态永远是不透明度 1 的可见态。
- 默认态必须完整可读：任何动画不推进（后台窗口、低帧率、截图）时，内容依然是最终态。
- `prefers-reduced-motion: reduce` 下全部 transition/animation 归零，hover 位移取消。

### 8. 可访问性
详见第二节。本层定级 **Standard**，UX 规格须引用此分级。硬性要求：好感/状态**不得只靠颜色编码**（色值 + 数值文本 + 形状三重）；所有立绘 `<img>` 有 `alt` 且框有 `role="img" aria-label`；装饰层 `aria-hidden="true"`。

### 9. 禁用清单
1. 衬线字体、艺术字、描边字、文字阴影。
2. 廉价多色渐变、彩虹渐变、霓虹发光、玻璃拟态。
3. 全身像、复杂场景、透视背景、地面/家具入画。
4. 立绘上任何文字、水印、logo、签名、边框字。
5. `!important` 覆盖外部全局样式；覆盖 `.sheet` / `.card` / `.fx-*` 等已有全局类。
6. 给任何容器加 `animation-fill-mode: both` 的入场动画。
7. 只靠颜色传达状态；纯 CSS 计数导致 DOM 内读不到数值。
8. 写实照片质感、多余肢体、额外手指、畸形螺旋发卷。
9. 超过 500ms 的动效、循环呼吸动画、自动轮播。

---

## 二、可访问性分级与特性矩阵

| 特性 | Basic | **Standard（本项目定级）** | Comprehensive |
|---|---|---|---|
| 对比度 | 正文 ≥3:1 | 正文 ≥4.5:1；大字/图形 ≥3:1；`#5A3A18` on `#FFF8E8` ≈8.2:1 达标 | 正文 ≥7:1；大字 ≥4.5:1；全量色板复算 |
| 动效减弱 | 不提供 | `prefers-reduced-motion: reduce` 下本层所有 transition/animation 归零、hover 位移取消 | 另加应用内「减少动效」开关，可逐项关闭 |
| 色盲友好 | 不依赖颜色单通道 | 好感/状态同时用**应援色 + 数值文本 + 形状徽标**三重编码；`prefers-contrast: more` 加深描边与文字底 | 提供 deuteranopia / protanopia / tritanopia 三套替代色板 + 图案纹理 |
| 文字替代 | 图片有 `alt` | 立绘 `<img alt>` + 框 `role="img" aria-label`；图标 SVG `aria-label`；进度条数值始终存在于 DOM；纯装饰 `aria-hidden`；提供 `.art-sr-only` | 全量长描述 `aria-describedby`、剧情文本可朗读、焦点顺序审计 |
| 焦点可见 | 浏览器默认 | 本层交互元素 `:focus-visible` 2px 应援色描边 | 焦点顺序表 + 跳过链接 + 全键盘通关验收 |
| 文本缩放 | 跟随系统 | 容器不裁切，200% 缩放下信息不丢失（`text-overflow` 仅用于名字条且 `title` 保留全文） | 全套 rem + 200% / 400% 双档截图验收 |

**结论：Standard。** 理由：单窗口、无计时竞技、无高风险色觉判定，Standard 已覆盖主要风险；三套色盲色板与全键盘通关列入 FX1.6 候选。**UX 可访问性规格正文见第七节**（由文策渊提供、美术层收录维护于本文件；T1 交付清单仅 `js/data12.js`，不另行新建 UX 文档），分级为 Standard；好感 / 关系 / 菜品状态一律遵守三重编码。

---

## 三、UI 视觉升级规格（七处 · 可直接 CSS 落地）

> 所有类名以 `.art-` 前缀，挂在 `style15.css` 之后。应援色通过内联 `style="--art-accent:#XXXXXX"` 或 `--art-pt` 传入；未传时各规则有兜底默认值。立绘尺寸通过 `Portrait15.frame(id,{size})` 的 `sm|md|lg` 控制。

### 3.1 餐厅前台卡 `.art-reception-card`（+ `.art-rc-title` / `.art-rc-sub`）
1. 容器 `padding:12px 14px 13px`、`border-radius:14px`、`1px solid #E8D7B8`、底 `#FFFDF6`、`box-shadow:0 2px 10px rgba(120,85,45,.08)`。
2. 顶部 3px 应援色细条（`::before`，`--art-accent`，透明底上不占文档流），左右各内收 14px，圆角 `0 0 3px 3px`。
3. 层级：标题 `12.5px / 800 / #5A3A18`，下距 6px；副文 `9.5px / 600 / #8A7355 / line-height 1.6`；卡间留白 ≥10px。
4. 悬停 `0 4px 16px rgba(120,85,45,.14)` + `translateY(-1px)`，`transition:.22s ease`（≤500ms）；reduced-motion 下取消位移。
5. 不使用入场动画，默认态完整可读。

### 3.2 香菱好感卡 `.art-aff-card`（+ `.art-aff-head` / `.art-aff-name` / `.art-aff-tag` / `.art-aff-heart`）
1. 双层描边：`1.5px solid var(--art-accent,#E8792B)` + `box-shadow:0 0 0 3px rgba(232,121,43,.10)`，圆角 14px，底 `#FFF8E8`。
2. `padding:12px 14px 14px`；头部 flex，下距 8px。
3. 名字 `13px/800/#5A3A18`；标签 `9px/700/#8A7355`；好感值 `11px/800/应援色` 右对齐（`margin-left:auto`）。
4. **好感值必须同时有 `♥ 50` 文字**，不得只用颜色条；`aria-label="好感 50"`。
5. 悬停仅阴影 `.22s`，无入场动画（避免 `opacity:0` 卡死）。

### 3.3 相处进度条 `.art-aff-bar` / `.art-aff-bar-fill` / `.art-aff-bar-scale`
1. 轨道 `height:9px`、`border-radius:999px`、底 `#EFE3CB`、`inset 0 1px 2px rgba(90,58,24,.13)`。
2. 填充 `width:var(--art-progress,0%)`、底 `var(--art-accent,#E8792B)`、内高光 `inset 0 1px 0 rgba(255,255,255,.45)` + 内暗边 `inset 0 -1px 0 rgba(90,58,24,.12)`。
3. 填充顶部 2px 白色高光条（`::after`，`.38` 透明），**不用彩虹渐变**。
4. 刻度 `8.5px/700/#A08A6A`，`justify-content:space-between`，距轨道 5px；数值文本始终在 DOM 中可读。
5. 增长 `transition:width .42s cubic-bezier(.22,.61,.36,1)`；reduced-motion 下 `none`。

### 3.4 每心剧情弹层立绘 `.art-story-portrait`
1. 立绘 `sm` 96×126（小窗）/ `lg` 132×172（全屏），外层 `padding:6px`、`border-radius:14px`。
2. 底 `rgba(255,248,232,.72)`、边 `1px solid rgba(226,205,167,.9)`、应援色光晕 `0 0 16px -6px var(--art-pt)`。
3. **禁止给弹层容器加 `animation:...both`**；立绘层只用 `transition:.28s`，初始态 `opacity:1`（真实图未加载时 SVG 兜底已可见）。
4. 立绘 `<img alt>` + 框 `role="img" aria-label`；`art-pt-fallback` 装饰层 `aria-hidden="true"`。
5. 弹层左侧立绘与右侧文字间距 ≥12px，不挤占打字机文本区。

### 3.5 婚礼邀请函 `.art-invite`（+ `.art-invite-kicker` / `.art-invite-title` / `.art-invite-rule`）
1. `padding:20px 22px`、`border-radius:6px`（纸感，不用大圆角）、底 `#FFFBF0`、外边 `1px solid #D9BE8E`。
2. 单一纸纹：`repeating-linear-gradient(0deg, rgba(160,125,70,.035) 0 1px, transparent 1px 5px)`；**仅此一条纹理，禁止再叠渐变**。
3. 双线内框 `inset 0 0 0 4px rgba(255,251,240,.9), inset 0 0 0 5px rgba(217,190,142,.55)` + 外阴影 `0 2px 14px rgba(120,85,45,.12)`。
4. 层级：kicker `9px/700/#A08A6A/字距 .18em`；标题 `17px/800/#5A3A18/字距 .06em`；分隔线 `1px #E3CDA4` 上下各 10px。
5. 无入场动画；文字对比度 ≥7:1（邀请函为阅读型内容）。

### 3.6 人物关系网卡 `.art-rel-card`（+ `.art-rel-name` / `.art-rel-meta` / `.art-rel-dot`）
1. `padding:10px 12px`，左竖条 `3px solid var(--art-accent,#C88A3C)`，其余 `1px solid #E8D7B8`，圆角 10px，底 `#FFFDF6`。
2. 节点圆点 `7px` 绝对定位 `left:-5px; top:16px`，`box-shadow:0 0 0 2px #FFFDF6` 形成连线断口感。
3. 名字 `11.5px/800/#5A3A18`；元信息 `9px/600/#8A7355`，上距 3px。
4. 关系强度**同时用文字数值与色条**，不靠颜色单通道。
5. 悬停 `translateY(-1px)` + `0 3px 12px rgba(120,85,45,.13)`，`.22s`；reduced-motion 下取消位移。
6. **长文本容行**（T1 实测）：`lines` 平均 30.9 字、最长 42 字（rl04 首句），`.art-rel-meta` 必须允许 **3~4 行**自然折行（`line-height:1.65`、按句折行），**禁止固定高度 / `nowrap` / 省略号 / 裁字**——故事线全靠它。详见 7.2 行数预算表。

### 3.7 菜品卡 `.art-dish-card`（+ `.art-dish-thumb` / `.art-dish-name` / `.art-dish-price`）
1. `padding:8px`、圆角 12px、`1px solid #E8D7B8`、`overflow:hidden`、底 `#FFFDF6`。
2. 缩略图 `width:100%; height:76px; object-fit:cover; border-radius:8px`，占位底 `#F6EBD6`（图缺失也不空白）。
3. 名字 `10.5px/800/#5A3A18`（上距 6px）；价格 `9px/700/#A0713A`。
4. 悬停 `translateY(-2px)` + `0 6px 18px rgba(120,85,45,.16)` + 边框转应援色，`.24s`。
5. 不使用 `opacity:0` 入场；reduced-motion 下去除位移，仅保留边框色变化。
6. **横向菜单行变体（T2 集成确认）**：点单列表是「图标 + 名字/价格 + 操作」单行排布，`76px` 竖版缩略图会把每行撑高、破坏小窗信息密度。给 `.art-dish-thumb` 额外加 `art-dish-thumb-icon` 类即收成 **34×34** 图标框（只改尺寸、不改布局）；竖版 `100%×76px` 保留给图鉴 / 网格展示卡。集成层若已用高特异性选择器（如 `.fx15-menu .fx15-dish .art-dish-thumb`）做同等收缩，效果等价、可保留，二选一即可；不必把菜单改成竖版菜品卡。

---

## 四、立绘资产规格（16 张）

| 项 | 规格 |
|---|---|
| 文件 | `assets/portraits/<id>.png`，id 严格等于提示词清单的 16 个段落名 |
| 格式 | PNG，sRGB，**不透明**极浅暖白 / 浅米底（无 alpha、无深色底、无渐变遮罩） |
| 交付尺寸 | **512×720**。主理人统一后处理：裁掉底部 6.5% 去水印 → resize 512×720 → PNG optimize；`tianyi.png` 已生成（512×720 / 561KB），作为画风基准，不重复出图 |
| 体积 | 单张 ≤2MB，16 张合计 ≤24MB（Electron 打包预算；实测 `tianyi.png` 约 549KB） |
| 显示适配 | 图源比 0.711 与立绘框 0.766 有差，由 `.art-pt-img` 的 `object-fit:cover` + `object-position:50% 18%` 吸收，优先保护头顶 8~12% 留白；**不得**在框上叠深色底或渐变遮罩（会与不透明图底打架） |
| 内容 | 半身像 / 正面微侧 / 头肩完整 / 简洁浅暖白背景 / 干净留白；无文字无水印 |
| 提示词 | `docs/art/fx15-prompts.md`，每段含固定风格锚点句（主理人已实测出图通过），不得改写 |
| 加载 | `Portrait15.frame(id, opts)`，`js/portrait15.js`；缺失或失败回落 `Portrait14.frame` |
| 命名 | 小写蛇形，16 个 id：`tianyi miku teto ling yanhe qingxian longya moke xiangling caibao juzi yiluo fengge ju shengxuan caibao_god` |

---

## 五、画风一致性验收清单（主理人生图后逐张目检）

对每张 `assets/portraits/<id>.png` 打勾；**16 张全部通过后再集成**。

- [ ] 1. 是**半身像**（腰以上），不是全身、不是大头贴式极端裁切。
- [ ] 2. **正面微侧**（约 10~15°），没有背身、侧脸过半、俯仰角过大。
- [ ] 3. **头肩完整**：头顶未被裁、双肩都在画面内、头顶留 8~12% 空白。
- [ ] 4. 背景为**极浅暖白 / 简洁纯底**，无场景、无地面、无家具、无装饰元素堆砌。
- [ ] 5. 四周**留白干净**，主体不贴边，缩小到 96×126 仍能一眼识别。
- [ ] 6. 光源统一为**左上 45° 柔和暖光**，无强硬阴影、无彩色环境光、无照片级高光。
- [ ] 7. 笔触为**日系半写实厚涂**，与其余 15 张质感一致；不是平涂赛璐璐、不是写实照片、不是 3D 渲染。
- [ ] 8. **应援色点缀存在且面积 ≤12%**，色相与 `colors` 表一致；黄色/薄荷绿等浅色有深色轮廓托底。
- [ ] 9. 发色、发型、配饰与外形契约逐条对应（如天依八字辫、Teto 钻头双马尾、晟轩猫耳圆眼镜）。
- [ ] 10. 表情符合人设（枫哥**温和非凶相**、菜包姑娘荒诞认真、菜包之神疏离温和）。
- [ ] 11. **无文字、无水印、无 logo、无签名、无边框字**；无多余肢体、额外手指、畸形螺旋发卷。
- [ ] 12. 16 张**并排看**构图 / 光线 / 笔触 / 背景完全同一套语言，只有应援色与发色发型在变；任意一张不「跳」出去。

> 任一项不通过：只用同一段提示词重生成该 id（**不要改锚点句**），最多重试 2 次；仍失败则保留 `Portrait14` SVG 兜底并在交付报告标注，不强行替换。

---

## 六、集成与降级说明

1. **加载顺序**：`js/portrait14.js` → `js/portrait15.js` → 调用方；样式 `style15.css` → `style15-art.css`（本层必须挂在后面）。
2. **替换方式**：把调用点从 `Portrait14.frame(id, opts)` 换成 `Portrait15.frame(id, opts)`；原有 `opts.label:false`、`opts.aff` 全部兼容，新增 `opts.size:'sm'|'md'|'lg'`、`opts.mood`。
3. **绝不空白**：`frame()` 同步输出 `Portrait14.svg` 兜底层，`<img>` 初始 `opacity:0`，`onload` 后 `.is-ready` 淡入；`onerror` 隐藏图片并把兜底层替换为 `Portrait14.frame(id,opts)` 输出。
4. **A/B 校验**：`Portrait15.useRealImages = false` 时全部走 `Portrait14.frame(id, opts)`；`Portrait15.hasImage(id)` 供测试断言。
5. **无 DOM / 无 Portrait14**：`frame / ids / hasImage / icon / preload` 均不抛异常，退化为极简 emoji 框。
6. **每张新增图**：把 `portrait15.js` 的 `images` 映射中对应项保留；未生成某张时删掉该 id 的映射即可避免 404（`hasImage` 返回 false → 直接回落 SVG）。`tianyi.png` 已由主理人生成落盘（512×720，已裁水印），`hasImage('tianyi')` 为 `true`；其余 15 张按 `fx15-prompts.md` 逐张生成，产物后处理（裁底部 6.5% → resize 512×720 → PNG optimize）由主理人统一执行，`portrait15.js` 直接按 `<id>.png` 引用，不处理水印与尺寸。
7. **不透明图底**：所有立绘为不透明暖白 / 浅米底，`style15-art.css` 的立绘框只用应援色描边 + 极轻内阴影 / 光晕，无深色底、无渐变遮罩；唯一一处渐变是 `.art-invite` 的邀请函纸纹，与立绘无关。
8. **`caibao_god` 使用边界**：该立绘只在转述 / 井台彩蛋中出现，不参与好感剧情（`HEART_STORIES` 无该 key），弹层按 key 取 id 不会空帧；详见 7.3。

---

## 七、UX 可访问性规格（Standard）与文案行数预算

> **归属说明**：本节规格正文与实测数据由文策渊（design-strategist）提供，美术层收录维护于 `docs/art/fx15-art-bible.md`。T1 交付清单仅 `js/data12.js`（纯数据文件，不含 DOM / CSS / 类名），**不另行新建 UX 规格文档**；若主理人裁决需要独立 UX 文档，由文策渊落盘，本节保留为美术层的引用副本。类名到卡片的映射由 T2 落地。

### 7.1 UX 可访问性规格正文（原文收录）

```
可访问性分级：Standard
依据：docs/art/fx15-art-bible.md 第二节 Basic / Standard / Comprehensive 矩阵
三重编码：好感值、关系强度、菜品状态一律「应援色 + 数值文本 + 形状徽标」同时呈现，禁止单靠颜色区分。
数据源（data12.js）：FX15_AFFINITY.label「相处值」与 heart 数值 1..10（juzi 1..6）作数值文本；HEART_STORIES 的 mood 四态 warm / quiet / playful / melancholy 作形状徽标映射；FX15_XIANGLING 的 emoji 🍳 与 role chef 作文字替代；FX15_TEXTS 全为中文短句，无颜色单通道。
立绘：<img alt> 加框 role="img" aria-label；纯装饰层 aria-hidden="true"；文字替代用 .art-sr-only；prefers-contrast: more 时加深描边与文字底。
动效：仅 ≤500ms transition，禁用 animation:...both 入场。
类名：.art-reception-card / .art-aff-card / .art-aff-bar(+fill/scale) / .art-story-portrait / .art-invite(+kicker/title/rule) / .art-rel-card / .art-dish-card。
```

注：规格正文中的 `animation:...both` 是**禁用条款的引用**，非实现；`style15-art.css` 实测 0 处该写法。

### 7.2 文案长度实测 → 行数预算（data12.js 实测，直接约束 CSS）

| 位置 | 实测长度 | 行数预算 / CSS 落地 |
|---|---|---|
| 婚礼邀请函 `.art-invite` | title 6 字；`inviteLines` 27/31/32/25 字；`reminder` 24/25 字；`ceremony` 33/32/32/36 字；`albumText` 36 字；按钮标签各 7 字 | 数组天然一句一行，正文按 9~11.5px **允许 2~3 行、不截断**；`.art-invite` 已设 `white-space:normal` + `line-height:1.7`，无固定高度 |
| 人物关系网 `.art-rel-card` | title 6~8 字；`lines` 平均 30.9 字、**最长 42 字**（rl04 首句） | `.art-rel-meta` **必须容 3~4 行**、按句折行、`line-height:1.65`；**禁止固定高度 / `nowrap` / 省略号 / 裁字**，故事线全靠它 |
| 每心剧情弹层 `.art-story-portrait` | title 8~10 字；`lines` 平均 19.6 字、最长 31 字 | 右侧 1~2 行够用；title 走弹层标题元素，**不要塞进 `.art-pt-label`**（该条是角色名专用，`nowrap` + ellipsis，已补 `title` 属性保留全文以兑现 200% 缩放承诺） |
| HUD / toast（`FX15_TEXTS`） | 64 句平均 18.8 字、最长 27 字 | 允许两行；不要用单行 `nowrap` 容器 |
| 餐厅前台卡 `.art-reception-card` | 副文短句 | `.art-rc-sub` 允许 2~3 行，`line-height:1.7` |

### 7.3 `caibao_god` 立绘的使用边界（与 T1 / T2 共识）

`caibao_god` 有立绘（`assets/portraits/caibao_god.png`）与应援色 `#C7E39A`，但 **T1 契约明确「不参与」**：`FX15_HEART_STORIES` 只有 15 个 key，无 `caibao_god`，它只在转述 / 井台彩蛋中出现。因此弹层左侧若按 `HEART_STORIES` 的 key 取 id，**永远取不到它，不会空帧**；请勿为它套用「每心剧情弹层」模板。若要单独给它做弹层，需补一条无 heart 的彩蛋文本，或复用 `caibao` 立绘兜底。
