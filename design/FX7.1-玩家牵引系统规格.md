# FX7.1 玩家牵引系统 —— 规格与落地清单

## 一、诊断来源

两路只读调研（玩家全流程体验 + 内容扩展机会）交叉验证，收敛出一条完整的体验断点链：

- 新玩家：序章后回农场是一片空田 + 一排种子，**没人告诉第一步干嘛**（空转流失）
- 老玩家：主线卡材料后，成就/收集/委托各自为政，**没有统一的"下一步"牵引**
- 回访玩家：酒桶/委托/成就攒了东西，**HUD 一片安静**，没有"回来看看"的理由
- 全程：天气/节日只有数值提示，**缺活人感**

## 二、本版范围（4 条，一个内聚系统）

全部为增量层，**不改旧层、不碰硬断言表、不碰内容红线、零数值经济改动**。

### T1 新手四步引导条
- 条件：`World.w()._fx71Tutorial` 未标记完成，且玩家处于早期（day<=3 且未达成某里程碑）
- 四步：①选种子 ②点空地种下 ③睡一觉 ④去小镇看看
- 落地：在农场 `page-farm` 的 `orderbar` 下方注入一条引导条（`data-extra="fx71-guide"` 幂等），带文案 + 直达按钮；每步检测对应行为完成后打勾推进，四步完成后写入 `w._fx71Tutorial.done=true`，引导条消失
- 行为检测：用 `Hooks.on('harvest'/'plant'/'newDay'/'sceneSwitch')` 等现有钩子，无需改 core
- 入口：`UI.afterRender` 注入（每次 renderWorld 后幂等刷新）

### T2 成就「差一点」牵引
- 落地：在成就卡（`sceneRenderers.social` 或 `ui2.js` 成就 pill 区）后方注入"差一点"三行
- 取未达成成就中前 3 个，展示 `emoji + name + desc`（desc 本身即目标描述，如"钓上 10 条鱼"），零进度同步风险
- 数据来源：`DATA.ACHIEVEMENTS` 只读 + `World.w().achievements` 读已达成；**不 push、不改表**

### T3 连续回谷天数 + 今日心情签
- 连续天数：`Hooks.on('newDay')` 里按 `state.day` 连续判定（day 差 1 则 streak+1，否则重置），写 `w._fx71Visit={last,streak,best}`，存 world 独立字段不碰 `w.daily`
- 心情签：`World.w().happiness` + `state.weather` + 时段组合成一句短签，纯展示
- 落地：noticeBar 下方独立元素（noticeBar 每次被 setHTML 覆盖，故新建兄弟节点），`data-extra="fx71-mood"`

### T4 天气·节日氛围句
- 落地：`data71.js` 独立常量 `FX71_FLAVOR`（按 weather / festival / 普通 索引，纯文本短句）
- 注入到委托卡头或心情签下方，`UI.afterRender` 幂等
- 不碰事件 50 条表，不碰七海线禁词

## 三、工程纪律（自检门禁）

- 增量层：`data71.js` / `world71.js` / `ui71.js` / `style71.css`，插入 index.html 与 package.json build.files
- 硬断言全部不碰：SCENES/NPCS/ITEM_LIST/ACHIEVEMENTS 等只读不改
- 新 CSS 无 `!important/@keyframes/opacity/animation/transition/transform/is-full`（注释也不写）
- 幂等：所有 DOM 注入带 `data-extra="fx71-*"` 标记，afterRender 每次先删旧再建或检测存在
- 跨层包装用 `keep()` 继承 `_fx*` 标记，`_fx71Wrapped` 防重
- 所有注入串用 `typeof` 守卫裸名，不在模块外直接引用 const
- 文案去 AI 味：短句、具体、不总结、不排比；不用中文冒号/破折号（写成 \uFF1A/\u2014 如需）

## 四、验证清单

- 语法 `node --check` 四层全过
- 运行时探针：引导条四步推进、成就牵引、连续天数、氛围句都出现且幂等（重复 renderWorld 不叠加）
- 新回归 regression71.js：锁上述行为 + 旧契约（金币不因这些功能变动、硬断言表不变）
- 全量回归 62+ 套、六视口、pkgcheck、artifacts、体检、actcheck
- 双包 NSIS + APK，四件套，bump 7.0.0→7.1.0 全链路
