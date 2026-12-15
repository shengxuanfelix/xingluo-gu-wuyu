# 星洛谷狂想曲 FX3.9 · 质量门报告

> 版本：3.9.0 / FX3.9
> 门类：叙事门（人称与代入）+ 内容门（事件·日常·纪念日）+ 美术门（主体抠图）+ 发布门
> 判定：**PASS**

---

## 一、叙事门：第二人称

### 判据

这条线玩家就是日向创，旁白必须是「你」。判据三条：

1. 旁白（`t:'n'`）里不出现「日向」这个第三人称主格。
2. 旁白大量使用「你」，且不是机械替换造成的病句。
3. 七海称呼不变——她叫「日向同学」，和旁白的「你」是两套系统。

### 改写

| 项 | 数 |
|----|----|
| 改写旁白 | **56 处** |
| 覆盖剧本 | 彩蛋正片 / 短版 / 婚礼 / 婚前故事 3 段 / 婚后约会 4 段 |
| 工具 | `tools/pov_fx39.js`（只动 `t:'n'`，对白与 CG 字幕不碰） |

替换不是简单 `日向→你`，同时处理了代词：`他→你`、`他们→你们`、`他肩侧→你肩侧`。
两处替换后读着重复的（`你看着那个画面。你见过这个连段。`）单独改写成 `这个连段你见过。`

### 断言

| 断言 | 守什么 |
|------|--------|
| `G.secondPerson`（reg39） | 全剧本旁白不含「日向」 |
| `G.youUsed`（reg39） | 旁白里「你」出现 ≥ 60 次（防回退） |
| `L.narrationSecondPerson`（reg38） | 同上，覆盖 FX3.8 的剧本 |
| `L.youPervasive`（reg38） | 「你」出现 ≥ 40 次 |

---

## 二、内容门

### 体量

| 内容 | 数量 | 拍数 |
|------|------|------|
| 互动事件 `FX39_EVENTS` | 12（9 常规 + 3 婚后） | 129 |
| 婚后日常 `FX39_LIFE` | 12（早 6 / 晚 6） | 73 |
| 纪念日 `FX39_ANNIV` | 3（7 / 30 / 100 天） | 35 |
| 新去处 `FX39_DATES` | 2 | 44 |
| 读招台词 `FX39_DUEL` | 开局 4 + 胜 2 + 负 2 | 8 |

全剧本合计 **621 拍**（含 FX3.8 原有），单拍最长 50 字，全部 ≤ 56。

### 规则

| 规则 | 实现 | 断言 |
|------|------|------|
| 一天一件事件 | `f.evPlayedDay === day` 拦截 | `C.oncePerDay` / `C.nextDay` |
| 当天事件不因刷新而变 | `f.evDay + f.evId` 定死 + `hash(day:aff:婚否)` | `C.todayStable` |
| 好感门槛 | `eventPool()` 过滤 `need` | `C.poolGate` / `C.poolGrows` |
| 婚后专属 | `wife:true` 需 `isMarried()` | `C.wifeLocked` / `C.wifeUnlocked` |
| 日常早晚各一次 | `f.life{am,pm}` + `f.lifeDay` | `D.openAm` / `D.bothDone` / `D.amOnce` |
| 纪念日只播一次 | `f.anniv[id]` 记天 | `E.once` / `E.due7` / `E.due30` |
| 读招确定性 | 一局开始时定死 `d.seed` | `F.deterministic` / `F.seedResets` |
| 读招奖励上限 | 同一天最多 3 次给奖励 | `F.rewardCap` |

### 读招规则

抢 > 等 > 防 > 抢，三局两胜。好感 ≥ 40 后她会针对你的上一手（`key += ':y' + last.you`），
但一局之内种子不变——中途加好感不会让她临时换手。

---

## 三、美术门：主体抠图

### 两条路

| | 晟轩 | 伊洛 |
|---|---|---|
| 源图特征 | 米色底 + Q 版贴纸 + 粉色爱心 | 实景书架 + 半身 + 比耶 |
| 做法 | rembg(u2netp) → 剔粉 → 填洞 → 最大连通块 | 裁到肩颈以上 → GrabCut + 冷色先验 |
| 产物 | 512×640，`shengxuan_cut.png` | 512×640，`yiluo_cut.png` |
| 底色 | 透明 | 透明 |

### 走过的弯路（都记在 `tools/portrait_cut.py` 注释里）

1. **整张抠伊洛**：GrabCut 把书架当主体，rembg(u2netp) 把手臂判成半透明。两种都不行——缝在手臂与头之间，任何阈值都会留色块。改成「裁到肩颈以上再抠」，缝消失。
2. **爱心**：只按粉色削会剩一圈白描边，因为爱心的填充是浅粉、外圈是白、中间还有渐变。而且 `fill_holes` 会把白边围出的区域重新填成实心。最终顺序是「先填洞 → 用膨胀 20px 的粉色掩码削掉填充+渐变+描边 → 再补回小于 2600px 的误削洞（嘴）」。
3. **通道顺序**：PIL 给 RGBA，`cv2.imwrite` 要 BGRA，不转整张发蓝。

### 断言

| 断言 | 值 |
|------|-----|
| `J.guestPtShengxuan` | `shengxuan_cut.png` |
| `J.guestPtShengxuanShown` | `display:block` |
| `J.guestPtYiluo` | `yiluo_cut.png` |
| `J.guestPtYiluoShown` | `display:block` |
| `J.noCardFrame` | 带框卡片全程不再出现 |
| `A.asset_*_cut`（reg39） | 两张 cut 图存在且 > 20KB |

---

## 四、工程门

### 新模块

| 文件 | 行数量级 | 约束 |
|------|----------|------|
| `js/data39.js` | ~500 行 | 纯数据，无 DOM / 无 push |
| `js/world39.js` | ~330 行 | 无 DOM / 无 `Math.random` |
| `js/ui39.js` | ~340 行 | 包装 `UI38.netcafeHTML` / `counterHTML`，独立播片外壳 |
| `style39.css` | ~60 行 | 零 `!important` / `@keyframes` / `animation` / `transition` / `transform` / `opacity` / `is-full` |

### 关键设计

- **不复用 `closeEgg`**：那个在 `kind !== 'wedding'` 时会调 `eggFinish()` 发信物，复用会串味。FX3.9 自己一套 `fx39Cine`。
- **`UI38` 和 `FX38` 分清**：`netcafeHTML` / `counterHTML` / `refresh` 都在 UI38 上，初版包错对象，reg39 直接 `X.crash`。
- **action 签名**：`UI.actions[act].call(this, id, id2, el)`，不是 `(el)`。

### 又修了一批写死的版本号

| 位置 | 原来 | 现在 |
|------|------|------|
| `regression30/31` | `sheets[last] === 'style38.css'` | 编号在加载顺序里单调不减 |
| `mobile/verify.js` | 从 `FX38_VERSION` 推 | `FX39_VERSION \|\| FX38_VERSION` |
| `_pkgcheck38` | `FX38_VERSION === VER` | 同上 + 从 `package.json` 推 |

---

## 五、回归门

```
34 套 / PASS 3570 / FAIL 0
regression39：新增 99 项（A 静态 21 / B 挂载 12 / C 事件 9 / D 日常 8 /
                        E 纪念日 6 / F 读招 9 / G 文本 6 / H 兼容 9 / I·J 界面 6）
regression38：226 项（客座断言改为透明立绘）
MOBILE_VERIFY：205 / 0（六视口）
_pkgcheck38：27 / 0（打包版 asar 实机，188 项）
```

---

## 六、发布门

| 产物 | 路径 | 体积 |
|------|------|------|
| NSIS 安装包 | `build-FX3.9/星洛谷狂想曲-FX3.9-安装包.exe` | 99,537,502 B |
| Android APK | `output/星洛谷狂想曲-FX3.9-Android.apk` | 12,920,678 B |

`versionCode 390` / `versionName 3.9.0`；asar 188 项；`assets/www` 182 个文件。无 portable。

---

## 七、已知风险与缓解

| 风险 | 等级 | 缓解 |
|------|------|------|
| 伊洛少了比耶的双手 | 中 | 为了让书架缝彻底消失做的取舍；要全手需换纯净背景源图 |
| 晟轩 Q 版画风与七海半写实不同调 | 中 | 只在婚礼出场，同一立绘位，读作「另一个人」；根源在源图 |
| 读招策略深度有限，偏猜 | 低 | 好感 ≥40 会针对上一手；定位是日常小玩法，不做重度 |
| 新卡仍在首屏以下 | 低 | 已加首屏入口条（`.fx39-bar`），5 个 chip 直接进 |
| APK 未真机验证 | 中 | 本机无 adb/模拟器；六视口 205/205，WebView 资源路径未改动 |
| `regression6` 汇总 `TOTAL` 少算 49 | 低 | 沿用既有口径，以 `PASS` 为准 |
