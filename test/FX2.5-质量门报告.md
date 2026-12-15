# 星洛谷狂想曲 FX2.5 质量门报告

版本 `2.5.0` / 标签 `FX2.5` / 2026-11-10

---

## 一、总览

| 质量门 | 结果 |
|---|---|
| 新增独立回归 `test/regression26.js` | **95 / 95** |
| 全量回归（`test/_runall.sh`，21 套） | **PASS 1945 / FAIL 0 / BAD none** |
| 打包版实机 CDP 校验（7 套） | **281 项全过** |
| 打包版专属 `_pkgcheck26.js` | **34 / 34** |
| asar 内容核对 | 119 项，FX2.4 的 4 个 + FX2.5 的 4 个文件全部入包 |
| 双产物 | 安装包 95,278,156 B / 便携 88,050,820 B |

---

## 二、逐套回归明细（`test/FX2.5-回归日志.txt`）

```
regression     TOTAL=67   PASS=67
regression6    PASS=49            （该套无 TOTAL 字段）
regression7    TOTAL=83   PASS=83
regression8    TOTAL=94   PASS=94
regression9    TOTAL=67   PASS=67
regression10   TOTAL=46   PASS=46
regression11   TOTAL=44   PASS=44
regression12   TOTAL=66   PASS=66
regression13   TOTAL=130  PASS=130
regression15   TOTAL=157  PASS=157
regression16   TOTAL=81   PASS=81
regression17   TOTAL=57   PASS=57
regression18   TOTAL=104  PASS=104
regression19   TOTAL=103  PASS=103
regression20   TOTAL=26   PASS=26
regression21   TOTAL=211  PASS=211
regression22   TOTAL=131  PASS=131
regression23   TOTAL=111  PASS=111
regression24   TOTAL=104  PASS=104
regression25   TOTAL=119  PASS=119
regression26   TOTAL=95   PASS=95
----------------------------------
ALL TOTAL=1896 PASS=1945 FAIL=0 / BAD: none
```

`CONSOLE_ERRORS=0` 覆盖所有输出该字段的套件。`TOTAL=1896` 少算 `regression6` 的 49 项（该套只输出 `PASS n / FAIL n`），以 `PASS=1945` 为准。相对 FX2.4（20 套 / PASS 1850）净增 `regression26` 的 95 项，老套无一退化。

---

## 三、新增套件 `regression26.js`（95 项）

分段：A 数据契约 / B 规则层 / C 缓存优化 / D 手札界面 / E 重读与跳转 / F 角色详情 / G 自我优化 / H 存档兜底 / I 挂载与 CSS 纪律。

### 首跑 3 项失败，均在测试侧或版本侧

| 失败项 | 真因 | 修法 |
|---|---|---|
| `G.throttleNoReentry` | 测试替换的是 `U25.injectBookCard`，但 `U25.afterRender()` 实际调 `injectForestCard`；且没制造重入 | 替换 `injectForestCard`，首次调用内部再调一次 `afterRender()`，断言 `calls === 1` |
| `I.noTriggerHints :: ["触发条件"]` | `data22.js` 注释里写了「不写任何触发条件」，静态检查扫到注释自己撞雷 | 新增 `d22body = strip(d22)`，只查正文不查注释 |
| `I.pkgVersion :: "2.4.0"` | 版本尚未升级 | `node test/_bumpver.js 2.4.0 2.5.0 FX2.4 FX2.5` |

复跑 `TOTAL=95 PASS=95 FAIL=0`。

### `_bumpver.js` 的一处加固

第一版只跳过 `DATA\.FX\d+_VERSION`，第二次 bump 会把 `regression25.js` 里 `D.FX25_VERSION === '2.4.0'` 误改成 `2.5.0`。改为跳过所有含 `FX\d+_VERSION|FX\d+\.version` 的断言行。核对结果：

```
test/regression25.js:119: ok('A.version', D.FX25_VERSION === '2.4.0', ...)
test/regression26.js:110: ok('A.version', D.FX26_VERSION === '2.5.0', ...)
```

历史模块常量保持各自发布时的版本，符合预期。

---

## 四、自我优化的实现与验证

| 优化 | 实现 | 验证点 |
|---|---|---|
| 名词表缓存 | `FX26.patchNounCache()` 包装 `FX25.nounSet()` / `collidedEggNames()`，以 `DATA` 引用作缓存版本号 | `nounSetCached`、`nounSetIdentity`（两次调用返回同一对象）、`collidedCached`、`filterStillCorrect` |
| `drain` 死代码 | `UI26.patchDrain()` 在队列非空且未展示时补 `this._lastEvent = this._queue[0]` | `drainWrapped` |
| 渲染重入 | `UI26.patchAfterRender()` 用 `_fx26Busy` 包住 `UI25.afterRender()`，`finally` 复位 | `afterRenderWrapped`、`G.throttleNoReentry` |

`filterStillCorrect` 专门确认缓存没有把 FX2.4 的词表豁免带歪：`FX25.filterNames(['菜包','枫哥']).join(',') === '枫哥'`。

### 手札的实机断言

`_pkgcheck26.js` 在打包版里造出四位已打招呼的人，检查：

- `bookCardShown` / `bookCardBtn` / `bookCardOneOnly`：家园只出现一张手札卡，不重复插入。
- `bookOpened` / `fourEntries` / `replayBtns` / `goBtns`：4 条条目、4 个重读按钮、≥5 个去处按钮。
- `bookCardNoHint` / `bookNoHints`：卡片与册子正文都不出现「共 / 还有 / 剩余 / 五十 / 九十五 / 仓鼠 / 乐天 / 枫树满格 / 数到」。
- `replayOpensIntro` / `replayText`：替换 `f25.intros.fengge` 为带 `FX26-REPLAY-MARK` 的假剧情，按重读后 picker 打开且能读到标记，证明走的是真实初见链路。
- `jumpScene` / `jumpSub` / `forestCardAfterJump`：`fx26Go('fengge','grange')` 跳到 `grange` 且 `UI5.hsub === 'forestry'`，林场找人卡随之出现。
- `jumpBadRejected`：`FX26.jumpTo('caibao','grange')` 返回 `{ok:false}`，非法组合不会静默跳错场景。

---

## 五、打包版实机校验（7 套 / 281 项）

在 `build-FX2.5/win-unpacked/星洛谷狂想曲.exe` 上以 CDP 端口 9339 实测：

| 脚本 | 结果 | 关键输出 |
|---|---|---|
| `_pkgcheck19.js` | 44 / 44 | `SAVE_SNAPSHOT {"day":34,"coins":1301,"scene":"community",...}` |
| `_pkgcheck21.js` | 28 / 28 | `homes:35`、进度无关不变量通过 |
| `_pkgcheck22.js` | 35 / 35 | `nodes:3 / wrapped:17`，测后深渊状态还原 |
| `_pkgcheck23.js` | 49 / 49 | `letters:4 / outings:25 / people:33` |
| `_pkgcheck24.js` | 56 / 56 | `profile:{branches:4,chains:1}` |
| `_pkgcheck25.js` | 35 / 35 | `chip:"FX2.5"`、`sheetsTail:[style24,style25,style26]` |
| `_pkgcheck26.js` | 34 / 34 | `DBG {"chip":"FX2.5","sheetsTail":[...],"opened":1}` / `GATE_CLOSE reloaded` |

`_pkgcheck26.js` 完整输出：

```
GATE {"hasSnap":true,"len":26091}
PASS=34 FAIL=0
DBG {"chip":"FX2.5","sheetsTail":["style24.css","style25.css","style26.css"],"opened":1}
GATE_CLOSE reloaded
```

版本三连校验：`DATA.FX26_VERSION === '2.5.0'`、`FX25_VERSION === '2.4.0'`、`FX24_VERSION === '2.3.0'`，确认 `_bumpver.js` 没把历史常量一起改掉。

FX2.4 修复的回归保护断言：`dishNameIntact`（`dishById('dish_caibao').name === '菜包'`）、`maskExactKept`、`toastWrapped`、`queueWrapped`、`forestCardHelper` 全部通过。

### CSS 纪律

`style26.css` 静态排版：零 `!important`、零 `@keyframes`、零 `opacity` 声明、零 `animation`。`style25.css` 的 `fx25Pop` 仍只用 `transform`。新增样式表未打断任何老套的覆盖顺序断言。

---

## 六、存档安全与现状

七套脚本全部开头掐断 `window.save` / `saveSoon` / `World.save` 并快照 `petfarm_save_v5`，收尾同一同步块写回快照 + `o.lastTick = Date.now()` + `location.reload()`。校验前后各执行一次 `taskkill //F //IM "星洛谷狂想曲.exe"`，残留进程 0（后台启动任务因被 taskkill 正常终止而报 `exit code 1`，属预期）。

真实存档（校验时只读快照）：`day 34 / coins 1301 / scene community / abyssFloor 1 / inBattle false / homes 35`。天数沿 16 → 20 → 30 → 34 变化，主要来自离线补算（4 分钟 = 1 游戏日）与真实游玩；`ledger` 无断档、金币与场景为玩家实际进度。**一律未回滚**——回滚等于篡改玩家进度。存档本身没有损坏迹象，勿「修」。

`maskSkipped: 78625` 是内存态计数器在多次渲染中的累计值，不是落盘字段。

---

## 七、asar 与产物

```
ASAR FILES=119
OK  \js\data21.js   \js\world21.js  \js\ui21.js  \style25.css
OK  \js\data22.js   \js\world22.js  \js\ui22.js  \style26.css
OK  \style24.css    \index.html
```

样式表顺序 `… style23 → style24 → style25 → style26`，覆盖式加载正确。

```
95278156  build-FX2.5/星洛谷狂想曲-FX2.5-安装包.exe
88050820  build-FX2.5/星洛谷狂想曲-FX2.5.exe
```

按永久规则双产物交付（NSIS 安装包 + 便携版）。

---

## 八、文件清单

**新增**：`js/data22.js`、`js/world22.js`、`js/ui22.js`、`style26.css`、`test/regression26.js`、`test/_pkgcheck26.js`

**修改**：`index.html`（`style26.css`、4 个脚本、版本标签）、`package.json`（`2.5.0` / 两条 artifactName / `style26.css` 进 `build.files`）、`package-lock.json`、`js/ui12.js`、`test/_runall.sh`（加 `regression26`）、各套版本断言行（由 `_bumpver.js` 批量处理）

**文档**：`output/FX2.5-更新总览.md`、`test/FX2.5-质量门报告.md`、`test/FX2.5-回归日志.txt`；同时补齐 FX2.4 的三份文档。
