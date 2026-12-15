# FX7.3 番茄钟伴侣模式 —— 规格与落地清单

## 一、需求

给番茄钟新增"伴侣模式"：玩家可选游戏内恋人变成看板娘陪伴工作，并与之交互。

## 二、关键发现（先摸家底再动手）

只读调研确认：**不重造恋人系统**。项目已有 `PartnerPresence`（world7.js）恋人陪伴底座：
- `PartnerPresence.who()` 返回当前恋人（NPC 伴侣 or 次元歌姬），含 name/emoji/color/hearts/kind
- `say(cat, force)` / `bubble()` 已有的台词与气泡机制
- `PARTNER_LINES.pomodoro` 与 `DIVA_PARTNER_LINES.pomodoro` **台词分类已存在**
- `PARTNER_MOMENTS` 有 `when:'pomodoro'` 的瞬间事件
- `world7.js:815` 已监听 `Hooks.on('pomodoro')` 让恋人反应

设计上早预留了专注场景陪伴，缺的是一个"看板娘舞台"把它呈现出来。

番茄钟模块：
- 页面是 `index.html:147-174` 静态 DOM，渲染在 `core.js renderTimer()`，计时 `P` 对象 + `pomoTick()`（250ms）
- 开关与按钮走 `UI.actions` 委托（`ui.js:49-55`），不改 core 计时逻辑
- tab 切换 fire `Hooks.on('tab', {key})`，挂 `#app` 的看板娘要跟随

## 三、交付内容（增量层 data73/world73/ui73/style73）

### M1 伴侣模式开关
- `state.world._fx73PomoMate = { on:false, pick:null }`（world 独立字段，不碰锁字段）
- 专注页 `segmented` 下方注入一行开关条（"💞 伴侣模式 开/关"），`data-extra="fx73-switch"`
- 默认关（尊重只想静静计时的人）；无恋人时开启给提示"还没有恋人，去广场认识一个人吧"，不崩

### M2 看板娘舞台
- 专注页 `ring-wrap` 之后注入舞台 `data-extra="fx73-stage"`，仅 tab=focus 且开关开时显示
- 恋人形象：
  - NPC 恋人 → 大号 emoji + 主题色光晕氛围（无立绘，资源现实）
  - 歌姬恋人 → 复用 `UI6.avatar(id, size)` 放大的 SVG 头像（有形象）
- 名字 + 心数 + 状态气泡（复用 `PartnerPresence.bubble()`）
- 舞台随 tab 切换显隐（`Hooks.on('tab')`），全屏时靠 `#app` 父容器跟随

### M3 说话与互动
- 时机说话：开始专注、番茄完成 `Hooks.on('pomodoro')`、休息阶段，调 `PartnerPresence.say('pomodoro', true)`（force 保证有反应）
- 点击看板娘 → `fx73MateTalk` action：`say('pomodoro', true)` 说一句
- 两个恋人（伴侣+歌姬）时 → `fx73MateSwitch` 按钮调 `PartnerPresence.switchPick()`
- 收起 → `fx73MateClose` 关开关
- 所有交互纯展示，不发货币、不改好感、不碰 Hooks pomodoro payload `{mins}`

### M4 边界
- 无恋人：开关可开但舞台显示"还没有恋人"引导，不崩
- 无 DATA.partner 但有 divaPartner：正常显示歌姬
- 非 focus tab：舞台隐藏
- 开关关闭：舞台隐藏，不再说话

## 四、工程纪律

- 增量层四层，插入 index.html 与 package.json build.files
- 不改 core.js / ui.js / world7.js 旧层，不改番茄钟计时逻辑
- 不碰硬断言表（SCENES/NPCS/ROMANCE/DIVAS 等只读）
- 七海线禁词、歌词、应援色逐字不碰
- 新 CSS 零动效属性（含注释）；DOM 注入 `data-extra="fx73-*"` 幂等
- 跨层裸名 typeof 守卫；包装用 keep 继承 `_fx*`

## 五、验证清单

- 语法 + 运行时探针：开关/舞台/说话/切换/无恋人/非focus隐藏/幂等
- 新回归 regression73.js；全量回归、六视口、pkgcheck、artifacts、体检
- bump 7.2→7.3 全链路，**复核 reg65~73 各锁各的版本**（bump 连续两版误改历史断言）
- 双包 + 四件套 + 记忆更新
