# FX2.7 质量门报告

> 2026-11-11 · v2.7.0 / FX2.7 · 基线 FX2.6
> 结论：**全绿，可交付**。25 套回归 PASS 2498 / FAIL 0；打包版实机 70/70；双端产物齐备、无 portable。

---

## 一、本版模块清单（增量覆盖，未原地改旧文件）

| 层 | 文件 | 导出 | 职责 |
|---|---|---|---|
| 数据 | `js/data24.js` | `DATA.FX28_*` | 回响：承接台词、碎语、小事、地名映射 |
| 数据 | `js/data25.js` | `DATA.FX29_*` | 交易所：8 支股票、行情配置、久留美、地图别名/子页、文案 |
| 数据 | `js/data26.js` | `DATA.FX30_*` | 深渊：20 级进阶、6 精英、3 首领、曲线标定参数 |
| 规则 | `js/world24.js` | `FX28` | 只读抽事实、承接台词、包装 `Talk7.small` / `UI.openNpcTalk` / `FX23.meet` |
| 规则 | `js/world25.js` | `FX29` | 行情公式、买卖结算、久留美台词、地图搜索、速卖、鱼塘、赌场金币 |
| 规则 | `js/world26.js` | `FX30` | 进阶系数、商店限购、精英/首领注入、难度曲线模拟、深渊包装 |
| 界面 | `js/ui24.js` | `UI28` | 今日碎语 / 小事卡 / 回顾卡 / NPC「记得你」 |
| 界面 | `js/ui25.js` | `UI29` | 交易所场景、久留美、首次事件、小地图、速卖卡、滚动保持、赌场 UI、投鱼页 |
| 界面 | `js/ui26.js` | `UI30` | 深渊进阶卡（`UI.afterRender` 钩子 + `_busy` 防重入） |
| 样式 | `style28.css` / `style29.css` / `style30.css` | — | 纯静态排版；`style30.css` 最后加载 |
| 资源 | `assets/portraits/kurumi.png` `kurumi_face.png` | — | 512×720 / 512×512，投稿图裁黑条后加工 |
| 回归 | `test/regression28.js` `29` `30` | — | 119 / 185 / 114 |
| 工具 | `test/_abyss_curve.js` `_curve_sweep.js` `_probe28.js` | — | 曲线质量门 / 扫参 / 端到端探针 |
| 宿主 | `test/_cdp_stub27.js` `_pkgcheck28.js` | — | 打包版隔离实机校验 |

`index.html`：`data25/26` 在 `core.js` 前；`world25/26`、`ui25/26` 在依赖后、`boot.js` 前；`style30.css` 最后且已写入 `package.json.build.files`。

---

## 二、契约与硬断言（没有被撑破）

| 不变量 | 值 | 校验处 |
|---|---|---|
| `DATA.SCENES.length` | 25 | 全量老回归 + reg29 I + 打包版 |
| `DATA.NPCS.length` | 20 | 同上 |
| `DATA.PERSONA_TOTAL` | 28 | reg29 I |
| `Portrait15.ids().length` | 16 | reg29 I + 打包版 |
| `DATA.MAPS.length` | 7 | reg30 H |
| `DATA.FISH.length` | 34 | 打包版 `base.fishTable`，投鱼前后不变 |
| `ITEM_LIST 407 / ITEMS 383 / collectTotal 318 / 卡 60 / 遗物 29 / 事件 50 / 歌姬 8` | 不变 | 老回归全套 |
| `Casino.buyChips / chips / settle / redeem` | 未包装 | 老回归 + reg29 `F.casinoCasinoUntouched` |
| `FX23.rollDoors()` | 未包装（FX2.6 纪律延续） | 老回归 |

新增内容一律走独立常量 + 包装：`exchange` 是虚拟场景（`DATA.SCENES` 里没有它），久留美不在 `DATA.NPCS`（走 `DATA.npcById` 包装），立绘走 `Portrait15.images/faces/colors/names` 运行时注入而不动 `_idList`。

---

## 三、难度曲线（本版重点）

`test/_abyss_curve.js`：5 种子 `[3,11,29,57,101]` × 400 局 × 21 阶 = **42,000 局**。

```
进阶  通关率      进阶  通关率      进阶  通关率
  0   82.7%        7   51.6%       14   34.5%
  1   75.9%        8   47.4%       15   34.2%
  2   72.3%        9   47.0%       16   32.8%
  3   72.2%       10   46.2%       17   30.6%
  4   68.2%       11   39.4%       18   25.5%
  5   66.4%       12   39.4%       19   22.3%
  6   59.0%       13   35.5%       20   19.6%
```

`CURVE PASS`：`asc0 ∈ [70,92]`、`asc10 ∈ [32,62]`、`asc20 ∈ [6,28]`，单调无回升（阈值 +6），无断崖（相邻跌幅 ≤18）。

调参路径：

1. 初版 `[99.2%, 51.5%, 4.7%]` —— 0 阶几乎必过、20 阶几乎不可能，斜率过陡。
2. 把 `simulate()` 的玩家侧常量显式化成 `FX30_CFG.sim*` 旋钮（只影响推演模型，不参与结算）。
3. `test/_curve_sweep.js` 两轮扫参：粗扫 96 组（120 局）、细扫 80 组（260 局），评分函数含三个锚点距离 + 单调性/断崖惩罚。
4. 取 `ascScale≈0.45 / simDpsBase=9.5 / simHurt=0.40`，把 0.45 直接固化进 `DATA.FX30_ASCENSION` 的 20 条 `fx` 数值（不是给模拟器开后门），并同步改写 `desc` 里的百分比，让界面数字与实际一致。
5. 全量 42,000 局复核通过。

副作用处理：进阶系数叠加后 `strength/thorns` 是小数，而战斗引擎 buff 层数必须是整数 → `FX30.applyFoe()` 与 `patchScale()` 统一 `Math.max(1, Math.round(...))`，保证「20 阶全场带刺」不会被四舍五入抹掉。

---

## 四、回归结果

### 4.1 全量（`test/_runall.sh`，25 套）

```
ALL TOTAL=2449 PASS=2498 FAIL=0
BAD: none
```

`regression6` 只输出 `PASS n / FAIL n`，汇总 `TOTAL` 少算它 49 项，**以 PASS 2498 为准**。

| 套 | PASS | 套 | PASS | 套 | PASS |
|---|---|---|---|---|---|
| regression | 67 | regression15 | 157 | regression24 | 104 |
| regression6 | 49 | regression16 | 81 | regression25 | 119 |
| regression7 | 83 | regression17 | 57 | regression26 | 95 |
| regression8 | 94 | regression18 | 104 | regression27 | 135 |
| regression9 | 67 | regression19 | 103 | regression28 | 119 |
| regression10 | 46 | regression20 | 26 | **regression29** | **185** |
| regression11 | 44 | regression21 | 211 | **regression30** | **114** |
| regression12 | 66 | regression22 | 131 | | |
| regression13 | 130 | regression23 | 111 | | |

`CONSOLE_ERRORS` 全为 0（GPU cache / `GPU state invalid` 属环境噪音，在允许名单里）。

### 4.2 新增两套

- `regression29`（185 项）：A 静态契约 / B 行情规则 / C 买卖结算 / D 久留美 / E 小地图 / F 速卖·鱼塘·赌场 / G 界面与动作 / H 存档兜底 / I 全局不变量。含 PNG IHDR 尺寸校验、确定性行情、超额卖出夹取、日下单上限、脏存档修复、首次事件逐字台词。
- `regression30`（114 项）：Node 侧独立重跑 42,000 局曲线 + 浏览器内 A 静态 / B 进阶 / C 精英首领 / D 商店经济 / E 包装层 / F 曲线互证 / G 界面 / H 存档兜底。

### 4.3 打包版实机（`_pkgcheck28`，70/70）

走 `test/_cdp_stub27.js` 隔离宿主，直接加载 `build-FX2.7/win-unpacked/resources/app.asar/index.html`，代码字节与安装包一致。覆盖：版本链、模块挂载、最后一张样式表、老表不变量、首次进交易所逐字台词、8 支报价、确定性行情、金币结算、久留美人设、小地图 + 老图鉴「纪念柜」、速卖滚动保持、1 条鱼起塘、赌场金币、深渊包装与进阶卡、`enemyId` 保留。

安全闸：开头 `window.save/saveSoon/World.save` 置 no-op + 快照 `petfarm_save_v5`；收尾同一同步块写回快照 + `lastTick=Date.now()` + `location.reload()`。宿主用临时 userData + 独立 partition，**没有碰真实存档，没有按进程名清理用户游戏**，收尾只停自己的后台任务 ID。

截图：`output/FX2.7-打包版实机截图.png`。

### 4.4 移动版

- `python mobile/build.py`：132 文件 / 9.90 MB，183 处 `is-full` 全量替换为 `desk-full-off`，副本归零；SW 缓存名 `xingluogu-mobile-c0aeb1d49ffd`（内容 SHA-256）。
- `mobile/verify.js` 六视口 **139/139**：手机竖 0.8728×、手机横 0.6017×、全屏开/关、平板竖 1.7544×、平板横 1.1628×；横屏沉浸、桌面全屏规则隔离、新模块加载、久留美立绘全部断言通过。
- 未重启用户已取消的 8123 预览服务；验证脚本自带临时 HTTP 服务。

---

## 五、构建与产物

```
Windows: NODE_OPTIONS=--max-old-space-size=4096 CSC_IDENTITY_AUTO_DISCOVERY=false \
  ./node_modules/.bin/electron-builder --win --x64 \
  -c.directories.output=build-FX2.7 -c.electronDist=node_modules/electron/dist
Android: bash mobile-apk/build-apk.sh   (aapt2 → javac --release 8 → d8 → zipalign → apksigner)
```

| 项 | 结果 |
|---|---|
| NSIS 安装包 | `build-FX2.7/星洛谷狂想曲-FX2.7-安装包.exe` · **95,735,852 B** |
| Android APK | `output/星洛谷狂想曲-FX2.7-Android.apk` · **8,730,669 B** |
| portable | **无**（`build-FX2.7/` 只有 exe、blockmap、win-unpacked、builder-debug.yml） |
| asar | **137 项**；`data25/26`、`world25/26`、`ui25/26`、`style29/30`、`kurumi.png`、`kurumi_face.png` 全部入包 |
| APK 结构 | 144 条目，`assets/www` 132；`AndroidManifest.xml` / `classes.dex` / `resources.arsc` / `index.html` / `boot.js` / `mobile.css` / `mobile.js` 全在 |
| APK 签名 | v1 / v2 / v3 全 true，1 signer |
| 版本链 | `package.json` 2.7.0、`package-lock` 2.7.0、`index.html` ver-chip/help-ver FX2.7、`js/ui12.js` 两处、APK 2.7.0 / 270、nsis.artifactName FX2.7 |
| 样式纪律 | `style28/29/30` 零 `!important` / `@keyframes` / `opacity` / `animation` / `transition:all`，花括号配平 |

---

## 六、本轮发现并修掉的 5 个失败

全量首轮为 `PASS=2493 FAIL=5 BAD: regression16/17/18/19`。逐条定位后**没有放宽任何老断言**：

| 失败项 | 真因 | 处置 |
|---|---|---|
| `reg16 page:atlasTextMemory` | `UI29.patchScene()` 把 `UI.actions.atlasOpen` 换成小地图，弹层里没有「纪念柜」 | `UI29.atlasHTML()` 临时接管 `UI.openPicker` 截下原图鉴 HTML（同步块内还原），空查询时接在搜索结果下面；老图鉴全部信息保留 |
| `reg17 page:atlasStillOpens` | 同上，`.atlas-group` 归零 | 同上，一次修复同时解决 |
| `reg18 node:floor12GuardIsBoss` | `FX30.applyFoe()` 把 `foe.enemyId` 改成新 boss id，老断言认 `no_name` | 新身份改存 `foe.id` / `foe.fx30Def`，`enemyId` 保留原型（战斗引擎也要用它查立绘/意图） |
| `reg19 node:buyRemoveOk` / `buyPotionOk` | 老回归在一个夹具里连做 5 笔成功交易，触发 FX2.7 新增「每节点限 3 件」 | 夹具在撕牌前推进 `FX18.run().step`，模拟进入下一家铺子；断言严格程度不变（仍要求成功 + 一次性） |
| `reg18 node:hpSeriesSane`（复跑时偶发） | 精英随机注入让基础怪血量曲线出现 56→27 波动 | 夹具临时把 `eliteBase=0` / `eliteFloors=[]` / `asc=0`，测完还原；测的是「基础怪曲线」，隔离随机变量 |

另有一处主动修的产品 bug：`FX29.mapEntries()` 里虚拟交易所卡与别名表交易所行撞成两条，导致小地图出现两个「证券交易所」→ 按 `scene + sub` 去重（31 条入口，原 32）。

---

## 七、内容红线检查

- **不剧透彩蛋**：`data25/26`、`world25/26`、`ui25/26`、`style29/30` 先 strip 注释再查，禁用词 `触发条件 / 五十 / 九十五 / 仓鼠 / 乐天 / 枫树满格 / 数到` 全部为 0；交易所文案另查 `请先 / 必须先 / 连续 / 第 50` 等玩法说明书式表述。
- **久留美逐字台词**：`老实种地，很枯燥吧，来试试炒FX，来钱快速。` 在 `data25.js`、reg29 静态、reg29 运行时首次事件、打包版首次事件四处断言。
- **人设**：`FX 到底是什么` / `十六岁就会看这两串数字`（爱炒 FX）、`我妈那套老账本` / `她最后那阵子还盯着盘`（母亲因炒 FX 离世）、`一垄土要等一季`（坐不住）均有断言。
- 歌词、应援色、8 位歌姬线性解锁、八卦首条 `sg01`、婚礼主持人、与非天依结婚锁死等老红线由全量回归守住。

---

## 八、如实说明 / 残留风险

- 本机无 adb / 模拟器，**APK 未做真机安装验证**；zip、dex、资源引用、四档签名静态验过。
- 深渊难度曲线是**规则层推演模型**（玩家 DPS/承伤/回复的抽象），不是真人试玩统计；`simDpsBase` / `simHurt` 是模型标定值，实际手感仍需真人跑几轮再校准。
- 打包版实机校验没有启动第二个游戏主进程，也没读写 `%APPDATA%` 真实存档；真实存档自 FX2.5 只读快照 `day 34 / coins 1301` 起一律未回滚。
- 移动版「窗口置顶 / 开机自启 / 托盘」仍隐藏（无对应能力）。
