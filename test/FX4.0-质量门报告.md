# 星洛谷狂想曲 FX4.0 · 质量门报告

> 版本：4.0.0 / FX4.0（Android `versionCode=400`）
> 门类：经济门 + 可玩性门 + 内容门（酒馆）+ 全系统体检门 + 多端发布门
> 判定：**PASS**

---

## 一、结论

| 门 | 结果 |
| --- | --- |
| 全量回归 | **36 套 / PASS 3791 / FAIL 0**（`ALL TOTAL=3742`，汇总少算 `regression6` 的 49 项，以 PASS 为准） |
| 新增回归 `regression41` | **123 项，全绿，控制台 0 报错** |
| 移动版六视口 | **230 / 230** |
| 打包版 asar 实机 | **45 / 45** |
| 双端产物字节级核对 | **26 / 26**（asar 与 APK 各 8 个新文件） |
| 权威死按钮扫描 | 注册表 378 / 静态 338 种 / 实渲染 116 种 → **静态 0、渲染 0** |
| 全系统实机体检 `_diag41` | **bugs=0 / consoleErrors=0** |
| 交付 | NSIS 安装包 + Android APK，**无 portable** |

---

## 二、经济门：日内套利被堵死

**问题**：分时价路径确定（`FX31.priceAt` 用 FNV-1a hash，无随机数），玩家可盯着盘面等低点买、高点卖，不承担隔夜风险。实测 `DEEP` 第 0 格 153.22 → 第 54 格 184.08，买 20 股同日平掉净赚 **704 🪙**。

**修复**：`FX40.patchSettlement()` 包装 `FX29.buy/sell`，用 `w.fx40.lot` 记当日买入均价；卖出时把「当天买进那部分」的价差扣回，隔夜仓不受影响。

| 断言 | 守什么 |
|------|--------|
| `D.noIntradayProfit`（reg40） | 最优低买高卖组合净收益 ≤ 0 |
| `D.sameDayMarked` / `D.lotCleared` | 交割标记与持仓台账同步 |
| `D.overnightNotClipped` | 隔夜仓照旧按市价，不误伤 |
| `D.logNotPolluted` | 不往成交日志塞假单 |

修复后同笔实测 **-32.8 🪙**；最终体检里最优组合 `DEEP` 净 **-35.8 🪙**。

**钱包**：`state.coins` 改访问器，拒收 `NaN` / `Infinity` / 非数字字符串、负数归零、小数四舍五入、上限 9,999,999，收支记流水。`reg40` 的 `C.*` 与打包版 `fx40NanRejected` / `fx40IntCoins` 都覆盖。`stateReset` 钩子补上导入存档后访问器重挂。

---

## 三、可玩性门：三个系统的核心动词

| 系统 | 核心动词 | 这版补的东西 |
| --- | --- | --- |
| 股票 | 押方向 | 久留美的「风声」指向次日偏置最大的产业，信息能换成判断；16 条文案确定性轮换 |
| 深渊 | 选路 | 「远征手记」：最深几层 / 上趟停在哪 / 下去几回，失败也留累积；不发结晶不刷钱 |
| 七海 | 碰面 | 「靠窗那张桌」八句氛围话；今天真有事才给按钮，不摆死按钮 |
| 货币 | 分配 | 今日进 / 出 / 净额可视，红涨绿跌沿用国内看盘习惯 |

文案统一按「短句、具体、不总结、不排比」写，不写小字提示，不解释规则。`reg40` 的 `G.noSpoiler` 先剥注释再扫禁用词。

---

## 四、内容门：路口小酒馆

虚拟场景 `tavern`，**不进 `DATA.SCENES`(25) / `NPCS`(20) / `MAPS`(9) / 立绘(16)**。

### 循环

调（基酒 × 加料 × 手法）→ 递（客人给口味暗示）→ 听（对上才解锁一段故事）

- 每晚 2～3 位常客，按天数做确定性排布（`FX29.hash`），刷新不换人；
- **口味固定挂在人身上**，不每天抽签——听懂一个人喝什么本身就是了解；
- 12 位常客 × 3 段故事，一次只给一段，听完不再重复；手札只记听过的，不列未登场者、不写「还有几位」；
- 对上三样给全价 + 故事，两样给半价，一样没对上也不训人；首次成功后显示「上回给他调的是」，是记忆而非提示。

### 经济约束

材料在**递出去时**才扣 14 🪙，客人留 8～30 🪙，一晚最多 3 杯，当日净收入封顶 60 🪙；钱不够买材料时这杯不做。体检连跑 12 天共 36 杯，净落 **576 🪙**，无小数、无负数、无异常。

### 入口

钉在滑动场景条**外面**的 `.fx17-bar-row` 常驻行，与「全部场景」并排；小镇门卡；小地图搜「酒馆 / 调酒 / 葛掌柜」可跳。

> 这里踩过一次坑：入口最初加进 `#sceneBar`，第十颗 chip 直接把 `regression7/8` 的 `sceneBarCompact ≤9` 顶破。没有放宽老断言，改成钉在常驻行里——顺带解决了「追加到横滑条末尾等于藏起来」的老问题。

### 断言

`regression41` 123 项分九组：A 静态（文件 / 顺序 / CSS 纪律 / 无随机 / 不 push 老表）、B 挂载（含 `_fx29Wrapped` / `_fx38Wrapped` 继承核对）、C 名单与确定性、D 调酒、E 递酒（含日封顶、钱不够、重复拦截）、F 故事推进与不重复、G 文本与不剧透、H 可见性与无死按钮、I 兼容与导入存档。

---

## 五、全系统体检门

`test/_diag41.js` 在隔离 partition 里实跑，不碰用户真实存档。

| 检查 | 结果 |
| --- | --- |
| 28 个场景逐个 `renderWorld(true)` | 0 抛错、0 重复 DOM id、0 脏金币、127 种动作被渲染 |
| 钱包 / 真走一遍 `applyImport` | 钱包重挂、`fx41` 仍在、金币仍整数 |
| 股票 | 分时价确定、极端天数不炸、日内套利净 -35.8、股息落整数 |
| 深渊 | 血量步数无非法状态、路线恒 3 条、失败结晶 +1、重开清干净 |
| 七海 | 事件 12 / 日常 12 / 纪念 3 池子非空、播片说话人齐全 |
| 赌场 | 换 5 枚扣 5 🪙、账本对得上、金币整数 |
| 酒馆 | 12 天连跑不刷钱、不抛错、HTML 无 `NaN` |
| 序列化 | `JSON.stringify(state)` 不含 `__fx40` 私有字段，`fx41` 可序列化 |

诊断里 12 个「未注册动作」是 `ui.js` 的 switch 兜底路径（`openStory` / `npcTalk` / `sellCrops` 等），不是死按钮；权威 `_actcheck.js` 已确认静态 0 / 渲染 0。

### 本轮修掉的真问题

1. **行情日跑到当前天数前面会卡死**：`FX29.rollDay` 的 `from = f.day` 补算在 `f.day > state.day` 时写成 `f.day+1`，永远追不上，此后每个 `price()` 都触发一整套跨天结算。修法是在**读档 / 跨天 / 导入**三个钩子把日子拉回来。
   - **为什么不直接包 `rollDay`**：那条链被 FX31 / FX33 / FX34 / FX37 包了四层且带重入闸。实测再加一层会让 `regression29` 在 `rollFresh()` 里无限递归卡死（A/B 验证：去掉包装立刻 185/185 通过）。所以最终方案完全不碰热路径，`regression41` 专门断言 `I.rollDayUntouched` 与 `I.rollDayMarksKept`。
2. **场景条被挤爆**：见上，改钉常驻行，老断言未放宽。
3. **常驻 chip 不跟高亮**：钉住的 chip 不随 `setHTML` 重建，进出酒馆不会自己变亮；现在每次渲染同步 class，`H.chipActive` 守着。
4. **`World.sceneUnlocked` 的 `_fx29Wrapped` 标记在 FX3.5 那层漏继承**：逻辑一直在链上生效，只是标记丢了；新层补回，没动旧文件。
5. **完美匹配却播「没对上」台词**：故事听完后调对口味会落进 miss 池，改走「他今天没多说」。
6. **调酒卡在没动手时挂「调好了」**：改成随三轴选择实时切。
7. **`NaN` 行情日被 `num()` 抹成 0 而漏检**：改读原值 `Number(f.day)` 再判，`I.nanMarketDaySynced` 守着。

---

## 六、多端发布门

### 交付清单

| 产物 | 路径 | 体积 |
| --- | --- | --- |
| Windows NSIS 安装包 | `build-FX4.0/星洛谷狂想曲-FX4.0-安装包.exe` | 见交付说明 |
| Android APK | `output/星洛谷狂想曲-FX4.0-Android.apk` | 见交付说明 |

`build-FX4.0/` 下无 portable 产物；`package.json.build.win.target` 只有 `nsis`；窗口 480×720、`resizable:false`。

### 工程纪律

- 新增 8 个文件：`data40/world40/ui40/style40`（交割）、`data41/world41/ui41/style41`（酒馆）。全部增量包装，旧版本文件只做版本号连锁，不动逻辑。
- `index.html`：新 data 在 `core.js` 前；新 world/ui 在依赖后、`boot.js` 前；`style41.css` 放最后并写进 `package.json.build.files`。
- **`style41.css` 纯静态**：无强制标记、关键帧、淡入、动效、位移，不碰桌面全屏规则；连注释里都不留禁用词（`A.styleRawClean` 直接扫原文）。
- 多层包装一律继承全部 `_fx*` 标记；`regression29` 的 `G.sceneWrapped` / `G.barWrapped` / `G.townWrapped` 仍为 `true`。
- 版本号 `4.0.0` 未变（本版是同一版本的收口，不做第二次 bump）；`versionCode=400`、Manifest、APK 输出名、移动版与打包版校验路径保持一致，版本断言从 `package.json` 推导。
- `mobile/build.py` 重建 `mobile/www`：190 个文件、190 条 precache、缓存名按内容 SHA-256；桌面 `is-full` 全量隔离（190 处），副本断言为 0。
- `_artifacts40.js` 扩到双端各 8 个文件逐字节比对，另查 asar 内 `index.html` 加载顺序与 `package.json.build.files`。

### 校验命令

```bash
# 全量回归
bash test/_runall.sh
# 全系统体检
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_diag41.js
# 权威死按钮
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_actcheck.js
# 六视口
python mobile/build.py
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron mobile/verify.js
# 打包版 / 产物（Node 22）
node test/_pkgcheck38.js
node test/_artifacts40.js
```

---

## 七、遗留与边界

- Android 端**从未真机验证**（本机无 adb / 模拟器），APK 只做过构建链校验、条目核对与 WebView 六视口仿真。
- 校验一律走隔离 partition / 隔离假档，用户真实存档（`%APPDATA%\stardew-pet-farm`）只读快照，未回滚、未改动。
- 酒馆故事目前 12 位常客 × 3 段；后续要加人，走 `DATA.FX41_GUESTS` 独立常量，别 push `DATA.NPCS`。
