# FX5.5 · 收口清单（发布运营 / release-ops-lead · 路远行）

> 用途：**改动完成、等用户发话即可一键收口**的执行清单。本轮只出方案，**不 bump、不构建、不改游戏源文件**。
> 版本口径：`FX5.5` ↔ `package.json.version = 5.5.0` ↔ Android `versionCode = 550` / `versionName = 5.5.0`。
> 已发布基线止于 **FX5.4 / v5.4.0**；FX5.5 尚未 bump、未打包。**当前判定：NO-GO（暂不发布）**，见第七节转 GO 前置条件。
> 生成日期：2026-11-17　依据：`package.json`、`test/_bumpver.js`、`test/_pkgcheck38.js`、`test/_artifacts40.js`、`mobile/verify.js`、`mobile-apk/{app/AndroidManifest.xml,build-apk.sh}`、`test/FX5.4-*` 基线、`output/FX5.4-更新总览.md`、`test/FX5.3-改动说明.md`、`production/FX5.3-版本路线图与任务拆分.md`、`design/FX5.3-内容诊断与扩展GDD.md`、`test/_fx55_repro.js`、`test/_runall.sh`。

---

## 一、现状快照

### 1.1 FX5.4 已发布基线（一切的对照锚点）

| 项 | 值 |
|---|---|
| 主版本 | `5.4.0`（`package.json` / `package-lock.json`） |
| NSIS 安装包 | `build-FX5.4/星洛谷狂想曲-FX5.4-安装包.exe` = **99,705,214 B** |
| Android APK | `output/星洛谷狂想曲-FX5.4-Android.apk` = **13,165,792 B** |
| Android 标识 | `versionCode 540` / `versionName 5.4.0`；APK 条目 246 / `assets/www` 234 |
| asar 条目 | 238；无 portable |
| 全量回归 | 45 套 / `ALL TOTAL=4450 PASS=4499 FAIL=0 / BAD: none` |
| 本版增量层 | `data54 / world54 / ui54 / style54` |

> 经验锚点（沿用路线图）：exe 掉到 90 MB 以下、apk 掉到 10 MB 以下 = 打包漏东西，`_artifacts40.js` 就是这么卡的。FX5.5 体积应贴近上表，异常缩小/暴涨都要查。

### 1.2 FX5.5 本轮改动（已出改动与回归，暂未 bump / 未打包）

- **三条证红 bug 修复**（源：`test/_fx55_repro.js`，隔离假档、走生产函数、只读证红）：
  - **R1 / R1b**：`npc.hearts` 为负数 → 镇上渲染 `.repeat(负数)` 抛错；导入脏档 `hearts=-1` 未被清洗。修法落点：读档清洗 + 渲染侧夹逼。
  - **R2**：`aviary.follower.id` 无效（`__bad_bird__`）→ `DATA.BIRDS_BY_ID[b.id]` 为 `undefined`，读 `d.emoji` 抛错。修法落点：跟随鸟记录合法性校验。
  - **R3**：交易所跨天不重置——连换 3 次后跨天，第 4 次仍被拦。修法落点：`Quests.refresh` 跨天链重置 `w.daily.exchange`。
- **常客来信扩展**（源：`design/FX5.3-内容诊断与扩展GDD.md` §3.2 方向 B）：每天首次进准备页，按确定性 FNV hash（禁 `Math.random`）从真实痕迹池（最深下潜 / 最长持仓 / 七海线已读段 / 天依线心数 / 上次下潜天气）挑一条生成短笺；一天一封、重复进不换；金币产出恒 0；6 类 × 3 句语料；空痕迹池走中性短笺，不得空白卡或报错；七海线仅用场景词、不碰红线；按钮 `z:` 前缀、包装 `_fx55Wrapped`。
- **新增层**：按每版惯例为 `js/data55.js` / `js/world55.js` / `js/ui55.js` / `style55.css`，挂在 FX5.4 之后（以 T2 工程实际落盘为准）。
- **状态**：工程（T2）与 GDD（T1）与 QA（T3）并行推进中；**主版本仍是 5.4.0，双端产物仍是 FX5.4 旧包**。本清单不制造新产物。

---

## 二、从改动完成到双端交付 · 标准步骤清单（阶段 0–5）

> 每步含「漏了会怎样」。勾选只在真实执行后打；本轮全部保持未勾。

### 阶段 0 — 冻结与前置（改动完成确认）

- [ ] **0.1** 三条 bug 修复逐条复跑 `test/_fx55_repro.js`，输出 `FX55REPRO` 三例均为「已修」态（R1 不再 `repThrew`、R2 `dMissing=false`、R3 `stillBlocked=false` 且 `dayReset=true`）。
  _漏了会怎样：把没修好的 bug 带进发布；证红脚本还在红就 bump，等于给坏版本贴新标签。_
- [ ] **0.2** 常客来信 GDD（T1）定稿，语料完成敏感性/红线评审（七海词表、彩蛋词表、空痕迹池中性句）。
  _漏了会怎样：文案门禁过不了；或上线后踩叙事红线，危机沟通成本远高于改文案。_
- [ ] **0.3** 确认新层四件套文件名与挂载顺序（data55 在 core 前、world55 在 world51 后、ui55 在 boot 前、style55 最后），硬断言表（场景 25 / NPCS 20 / PERSONA 28 / ITEM 383 / collect 294 / 卡 60 / 歌姬 8 / DIVAS.events 35）零变动。
  _漏了会怎样：加载顺序错 → _layer 未定义白屏；硬表被动 → 老玩家存档地基塌，直接 NO-GO。_
- [ ] **0.4** 字符串冻结：本轮要发布的文案/UI 字符串锁定，冻结后非热修不得再改。
  _漏了会怎样：打包后还在改字，双端 asar/APK 字节不一致，`_artifacts40.js` 红。_

### 阶段 1 — 版本 bump + 六处手工同步

- [ ] **1.1** 跑自动 bump：`node test/_bumpver.js 5.4.0 5.5.0 FX5.4 FX5.5`。
  _漏了会怎样：主版本没升，商店/玩家看到的还是旧号。_
- [ ] **1.2** 回读 bump 自动点（别只信 `BUMP ... 文件 N`）：`package.json`（version / description / artifactName / build.files 含 style55.css）、`package-lock.json` 两处、`index.html` 的 `.ver-chip` 与 `.help-ver`、`js/ui12.js` 的 `.sh-v` / `.fx15-hd-chip`。
  _漏了会怎样：UI 上版本小标还是 FX5.4，玩家反馈「我下的新包怎么是旧版」。_
- [ ] **1.3** 按第三节表逐项完成**六处手工同步**。
  _漏了会怎样：见第三节每处「漏了会怎样」——错版、覆盖旧产物、pkgcheck 必红、逐字节校验盲区。_
- [ ] **1.4** 自检：`grep -nE "5\.4\.0|FX5\.4" test/_pkgcheck38.js test/_artifacts40.js`，期望 `_pkgcheck38.js` 只剩 `fx54Version === '5.4.0'` 这一条历史断言，`_artifacts40.js` 一行都不该有（它按 `VER` 推导路径）。
  _漏了会怎样：残留旧号说明手工同步没做完，打包版门禁会在构建后才红，返工两轮。_
- [ ] **1.5** 版本一致性五处互相推导一致：`package.json` / `AndroidManifest` / `.ver-chip` / `DELIVER` / asar 内 `package.json`，`verify.js` 的 `apk35` 断言绿（`versionCode 550` / `versionName 5.5.0`）。
  _漏了会怎样：双端版本号打架，玩家分不清，商店审核可能驳回。_

### 阶段 2 — 门禁全绿（先写死标准，不事后追认）

- [ ] **2.1** 把 `regression55` 加进 `test/_runall.sh` 的 `SUITES`（45 → 46 套）。
  _漏了会怎样：本版新回归不在全量里，日志看着全绿却没测到新内容。_
- [ ] **2.2** 静态探针 `test/_fx55_probe.js`：PASS / FAIL 0，硬断言表数量不变，`FX55_CFG.coinGain === 0`，语料无禁用词。
  _漏了会怎样：硬表被悄悄改、来信偷偷产币，破坏经济信任。_
- [ ] **2.3** 新回归 `test/regression55.js`：FAIL 0，CONSOLE_ERRORS=0；覆盖三 bug 修复 + 来信四类边界（空痕迹 / 字段缺失 / 重复进入 / 红线）+ 历史包装链继承。
  _漏了会怎样：边界漏测，上线后脏档进准备页崩溃。_
- [ ] **2.4** 加载冒烟 `test/_smoke55.js`：四层加载、包装 `_fx55Wrapped` 生效、历史 `_fx*` 继承、热路径（`FX29.rollDay` 等）未碰。
  _漏了会怎样：包装断链，旧功能被新层截断。_
- [ ] **2.5** 全量回归 `bash test/_runall.sh`：46 套 FAIL=0，`BAD: none`。**注意老格式套件**（regression18/19/20/40 输出 `PASS n / FAIL n / TOTAL n` 而非 `TOTAL=` 开头）——`_runall.sh` 已兼容两种格式，人工读日志时别把老格式误判为 NO-TOTAL/超时。
  _漏了会怎样：把格式差异当失败误报，或真失败被格式噪声盖过去。_
- [ ] **2.6** 打包版 asar `test/_pkgcheck38.js`：全绿，且**先逐行确认** `fx54Version === '5.4.0'`（历史）、`fx55Version === '${VER}'`（当前）、`asarVersion` 链首为 `FX55_VERSION`、`pkgNsisName === '…FX5.5…'`、`pkgStyle55` 存在，再看 TOTAL。
  _漏了会怎样：模板变量 + 链首漏改导致「bump 完以为绿、pkgcheck 红」，见第六节坑位。_
- [ ] **2.7** 移动版六视口 `mobile/verify.js`：`MOBILE_VERIFY FAIL=0`，verChip 对上 FX5.5（`FX55_VERSION` 在链首）。
  _漏了会怎样：手机端显示 FX5.4 或视口错位上线。_
- [ ] **2.8** 文案门禁：新层字符串零硬违规，CSS 禁用属性（`!important` / 动画 / 透明度 / `is-full`）命中 0。
  _漏了会怎样：样式污染热路径，或违规词流出。_
- [ ] **2.9** 死按钮 / 体检：`_actcheck.js` 静态 0 / 渲染 0，`_actscan.js` 疑似无响应 0，`_diag41.js` bugs=0 / consoleErrors=0。
  _漏了会怎样：准备页新来信卡出现「点了没反应」的死按钮。_
- [ ] **2.10** 责任角色：QA（严守真）出数，发布运营（本人）核对；数字贴进 `test/FX5.5-质量门报告.md`。
  _漏了会怎样：口头「应该没问题」，无证据无法 go/no-go。_

### 阶段 3 — 双端构建（构建后才做有效校验）

- [ ] **3.1** `python mobile/build.py` 重建 `mobile/www`：数与源一致、含 55 四件套、ver-chip 为 FX5.5、precache 条目更新。
  _漏了会怎样：APK 里没有新层，移动版还是 FX5.4 内容。_
- [ ] **3.2** `npm run build` → NSIS：`build-FX5.5/星洛谷狂想曲-FX5.5-安装包.exe`。
- [ ] **3.3** `bash mobile-apk/build-apk.sh` → APK：`output/星洛谷狂想曲-FX5.5-Android.apk`，`APK_BUILD_OK`，versionCode 550 / versionName 5.5.0。
  _漏了会怎样：DELIVER 没改会覆盖 FX5.4 交付物（见 1.2 表），旧包被新内容顶掉无法回滚。_
- [ ] **3.4** 构建后再跑 `test/_pkgcheck38.js` + `node test/_artifacts40.js`（此时 asar 目录才存在，才是有效校验；阶段 2 的 artifacts 只校验源文件一致性）。
  _漏了会怎样：漏跑 = 打包后的真实产物没被校验，`_artifacts40` 在阶段 2 因 asar 缺失必红被误当环境问题。_
- [ ] **3.5** 体积与条目登记：exe 贴近 99.7 MB、apk 贴近 13.17 MB（下限 90 / 10 MB）；APK 条目 / `assets/www` 文件数 / versionCode / versionName / mipmap 分档、asar 条目数、无 portable，全登记进质量门报告。
  _漏了会怎样：漏打包资源无声发生，玩家装完发现缺内容。_
- [ ] **3.6** 责任角色：工程（程基岩）+ 发布运营（本人）。

### 阶段 4 — 四件套文档 + 玩家日志

- [ ] **4.1** `output/FX5.5-更新总览.md`：玩家视角、第二人称、画面感，附产物表（模板见第五节）。
- [ ] **4.2** `test/FX5.5-质量门报告.md`：门禁总表、三 bug 证红证绿、版本连锁记录、产物、已知边界（含「无 adb 未真机验证」沿用）。
- [ ] **4.3** `test/FX5.5-回归日志.txt`：`_runall.sh` 原始输出逐套抄录，末尾 `ALL TOTAL / PASS / FAIL / BAD`。
- [ ] **4.4** `test/FX5.5-移动版验证.txt`：六视口数据、www 重建信息、APK 校验信息。
- [ ] **4.5** 更新日志总表（`output/星洛谷狂想曲-更新日志.html` / PDF）追加 FX5.5 行与段落；`_make_changelog_pdf.js` 重新导出 PDF。
  _漏了会怎样：历史漏记，玩家在新版面板看不到本版说明（FX5.2 的教训：PDF 漏更新）。_

### 阶段 5 — GO / NO-GO 决策（人工审批）

- [ ] **5.1** 逐门复核质量门报告，任一 Blocker（P0/P1 未修、全量有红、六处有残留、双端产物缺失）→ **NO-GO**。
- [ ] **5.2** 全部绿 + 四件套齐 + 用户明确发话「发布」→ 转 GO。
- [ ] **5.3** 上线、热修、回滚均为**高影响动作，须用户人工审批**；发布运营只备清单、不擅自执行。
  _漏了会怎样：用户没拍板就发出去，或该回滚没人敢动。_

---

## 三、版本链六处手工同步表（`_bumpver.js` 不处理，逐处手工）

> 命令：`node test/_bumpver.js 5.4.0 5.5.0 FX5.4 FX5.5`。下表六处 bump 一概不碰，必须手工改并回读。

| # | 位置 | 字段 | 当前值（FX5.4） | 目标值（FX5.5） | 漏了会怎样 |
|---|---|---|---|---|---|
| 1 | `mobile-apk/app/AndroidManifest.xml` | `android:versionCode` / `android:versionName` | `540` / `5.4.0` | `550`（=5×100+5×10+0）/ `5.5.0` | `verify.js` 的 `apk35` 断言红；用户分不清版本 |
| 2 | `mobile-apk/build-apk.sh` | `DELIVER` | `…/output/星洛谷狂想曲-FX5.4-Android.apk` | `…/output/星洛谷狂想曲-FX5.5-Android.apk` | 新 APK **覆盖上一版交付物**，回滚无旧包 |
| 3 | `mobile/verify.js` | `verChip` 优先级链 + 本版静态断言 | 链首 `DATA.FX54_VERSION`；`fx54Version === '5.4.0'` | 链首加 `DATA.FX55_VERSION`；`fx54Version` **保留历史断言 `'5.4.0'`**；新增 `fx55Version === '5.5.0'` / `fx55DataModule` / `fx55WorldModule` / `fx55UiModule` / `fx55StyleIsolated` | ver-chip 已是 FX5.5，断言却拿 FX54 的值比 → 必红；或新层没断言，移动版漏测 |
| 4 | `test/_pkgcheck38.js` | `asarVersion` 链首、`fx54Version`、`fx55Version`、`pkgNsisName`、`pkgStyle55`、`pkgVersion` | 链首 `FX54_VERSION`；`fx54Version === '${VER}'`（**模板变量，bump 够不着**）；`pkgNsisName === '…FX5.4…'` | 链首加 `FX55_VERSION`；`fx54Version` 改历史断言 `=== '5.4.0'`；新增 `fx55Version === '${VER}'`；`pkgNsisName → '…FX5.5…'`；新增 `pkgStyle55`；`pkgVersion === VER` 保持（ASAR 路径按 `VER` 推导自动指向 `build-FX5.5`） | **最经典的坑**：bump 完以为绿，pkgcheck 红——`${VER}` 是模板变量，字符串替换够不着；链首不补 FX55 也红 |
| 5 | `test/_artifacts40.js` | `FILES` / `groups` / `order` | 到 `data54` / `index54` / `order54` 为止 | `FILES` 加 `js/data55.js`、`js/world55.js`、`js/ui55.js`、`style55.css`；`groups` 加 `index55`；补 `asar.order55`（style55 > style54、ui55 在 boot 前、data55 在 core 前） | 55 四件套处于**双端逐字节校验盲区**，等于 FX5.5 这一版没核 |
| 6 | `mobile/www` 副本 | 整棵重建 | 含 54 四层 | `python mobile/build.py` 重建，55 四层逐字节与源一致、ver-chip FX5.5 | APK 打进旧 www，手机上没有新内容 |

**自动 bump 会处理、但也要回读的四处**（`_bumpver.js` 覆盖范围）：`package.json`（含 `build.nsis.artifactName` / `build.files` 需手工确认 style55.css 在列）、`package-lock.json`、`index.html`（`.ver-chip` / `.help-ver`）、`js/ui12.js`（`.sh-v` / `.fx15-hd-chip`）。测试里含 `ok(` 的版本断言行会被替换，**但含 `FX\d+_VERSION` / `FX\d+\.version` 的行一律跳过**——这正是历史常量锁历史号、当前版本另写断言的由来。

---

## 四、门禁清单（含执行命令）

> 工作目录 `D:\WorkBuddy\farm-pet`（Git Bash / PowerShell 均可，路径按 shell 习惯调整）。

| 门 | 执行命令 | 通过标准 | 本轮状态 |
|---|---|---|---|
| 静态探针 | `env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_fx55_probe.js` | PASS / FAIL=0；硬断言表不变；`FX55_CFG.coinGain===0`；无禁用词 | 待跑 |
| 本版回归 | `env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/regression55.js --user-data-dir=/tmp/fxrun-regression55` | FAIL=0 / CONSOLE_ERRORS=0 | 待跑 |
| 加载冒烟 | `env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_smoke55.js` | 四层加载 / 包装生效 / 热路径未碰 | 待跑 |
| 全量回归 | `bash test/_runall.sh` | 46 套 FAIL=0 / `BAD: none`；老格式套件按 `PASS n / FAIL n / TOTAL n` 读 | 待跑 |
| 打包版 asar | `env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_pkgcheck38.js` | `PKG_TOTAL` 全绿 / CONSOLE_ERRORS=0；版本断言按阶段 2.6 逐行确认 | 待跑（构建后有效） |
| 移动六视口 | `env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron mobile/verify.js` | `MOBILE_VERIFY PASS=n FAIL=0`；verChip = FX5.5 | 待跑 |
| 双端逐字节 | `node test/_artifacts40.js` | `ARTIFACT40 … FAIL=0`；asar/APK 均含 55 四件套；体积达标 | 待跑（构建后有效） |
| 死按钮 | `node test/_actcheck.js` + `node test/_actscan.js` | 静态 0 / 渲染 0 / 疑似无响应 0 | 待跑 |
| 体检 | `node test/_diag41.js` | bugs=0 / consoleErrors=0 | 待跑 |
| 文案门禁 | 新层字符串扫描 + CSS 禁用属性扫描 | 硬违规 0 / 禁用属性 0 | 待跑 |
| NSIS 构建 | `npm run build` | 产物存在、>90 MB、无 portable | 待执行 |
| APK 构建 | `bash mobile-apk/build-apk.sh` | `APK_BUILD_OK`、>10 MB、versionCode 550 | 待执行 |
| www 重建 | `python mobile/build.py` | 含 55 四层、precache 更新、ver-chip FX5.5 | 待执行 |

---

## 五、四件套文档模板（骨架，待填实测值）

### 5.1 `output/FX5.5-更新总览.md`

```
# FX5.5 · 三处暗礁，一封来信

这一版不铺新地图，只做两件事：把三个会绊倒你的小坑填平，再给准备页添一封每天只写一封的短笺。

## 坏档里的三处暗礁
（R1：好感度负数 → 镇上打不开；R2：鸟舍跟错了鸟 → 点开就卡；R3：交易所次数跨天不刷新 → 第二天还不让换。写玩家能碰到、能看见的后果，不写函数名。）

## 准备页多了一封你的信
（素材来自你真实做过的事；一天一封、重复进不换；不给钱，只让你想起自己走过哪儿。空档案也有一句中性话。）

## 验证
四十六套回归全绿 / 六视口 / 打包实机 / 双端逐字节 / 死按钮 / 体检 / 文案门禁，均过。历史版本断言红灯为测试脚本写死旧号，非功能回归，已改为推导或锁历史号，未放宽产品断言。

## 工程
新增 data55/world55/ui55/style55 一层，挂在 FX5.4 之后。硬断言表零变动，来信金币产出恒零。
（附产物表：NSIS / APK 路径与体积，登记实测值。）
```

### 5.2 `test/FX5.5-质量门报告.md`

```
# FX5.5 质量门报告
版本：FX5.5 / v5.5.0　日期：2026-11-XX
主题：三 bug 修复（R1/R2/R3）+ 常客来信

## 一、结论
PASS / NO-GO 原因（本轮按用户拍板：只出改动与回归，暂不打包；转 GO 条件见收口清单第七节）。

## 二、门禁总表
| 门 | 结果 |
（逐项抄第四节通过标准与实测数字：全量 46 套 / regression55 / 六视口 / pkgcheck / artifacts / 死按钮 / 体检 / 文案。）

## 三、三 bug 证红→证绿
| 编号 | 问题 | 严重度 | 证红 | 证绿 | 复现脚本 |
（R1/R1b、R2、R3 各一行，数据来自 _fx55_repro.js 与 regression55。）

## 四、新增内容
常客来信：痕迹读取器 + 6 类×3 句；空档案中性句；金币 0；红线词表。

## 五、版本连锁
六处手工同步逐项确认（见收口清单第三节）；历史断言从 package.json 推导或锁历史号；${VER} 模板变量坑已规避。

## 六、产物
NSIS 路径/体积、APK 路径/体积、versionCode 550 / versionName 5.5.0、条目数、无 portable。

## 七、已知边界
本机无 adb / 模拟器，APK 未真机验证（历史遗留）；语料读感未真人朗读测试。
```

### 5.3 `test/FX5.5-回归日志.txt`

```
FX5.5 全量回归日志
运行日期 2026-11-XX
===================
regression     TOTAL=…  PASS=…  FAIL=0
regression6    TOTAL=…  PASS=…  FAIL=0
…（46 套逐套抄录；regression18/19/20/40 用老格式 PASS n / FAIL n / TOTAL n，照抄勿改）…
regression55   TOTAL=…  PASS=…  FAIL=0   CONSOLE_ERRORS=0
===================
ALL TOTAL=… PASS=… FAIL=0
BAD: none
```

### 5.4 `test/FX5.5-移动版验证.txt`

```
FX5.5 移动版验证　2026-11-XX

mobile/build.py 重建 www：… files / … precache entries，cache=…
FX5.5 四层 data55/world55/ui55/style55 均已进 mobile/www/

mobile/verify.js 六视口结果：
  MOBILE_VERIFY PASS=… FAIL=0
视口覆盖：手机竖屏 / 手机横屏 / 全屏开 / 全屏关 / 平板竖屏 / 平板横屏
本版新增静态断言：fx55DataModule / fx55WorldModule / fx55UiModule / fx55StyleIsolated / fx55Version / fx55Loaded
APK：… B / 条目 … / assets/www … / versionCode 550 / versionName 5.5.0
签名 v1/v2 校验随构建脚本通过（本机无 adb，未做真机运行验证）
```

---

## 六、历史实证坑（写进清单，收口时逐条对照）

1. **`${VER}` 模板变量 bump 够不着**：`_pkgcheck38.js` 中 `fx54Version === '${VER}'` 是浏览器端模板变量，bump 的字符串替换碰不到。FX5.5 收口时必须把 `fx54Version` 改成**历史断言 `=== '5.4.0'`**，当前版本另写 `fx55Version === '${VER}'`。
2. **`asarVersion` 链首要补新常量**：链首不把 `DATA.FX55_VERSION` 放最前，会 fallback 到旧层、拿旧值比当前 `VER` → 必红。
3. **历史常量锁历史号，当前版本另写断言**：含 `FX\d+_VERSION` / `FX\d+\.version` 的断言行 bump 会跳过。FX52=5.2.0、FX53=5.3.0、FX54=5.4.0 保持历史值不动；FX5.5 当前值用 FX55 断言。
4. **批量 bump 从错误旧标签起算 → 大面积历史断言红**：FX5.3 当年从未 bump、主版本停在 5.2.0，从 5.3 起算导致大批历史版本断言红——那是**测试脚本写死旧号，不是功能回归**。修法：改成从 `package.json` 推导，或锁历史号；**不靠放宽产品断言过关**。本轮从真实基线 `5.4.0` 起算，不要从 5.3/5.2 起算。
5. **老格式套件输出 `PASS n / FAIL n / TOTAL n`**：regression18/19/20/40 不是 `TOTAL=` 开头，人工 grep 会误判 NO-TOTAL/超时。`_runall.sh` 已兼容两种格式，读日志时按两种格式识别。
6. **每加一层的三处必改**：`verify.js` 的 `verChip` 链、`_pkgcheck38.js` 的 `asarVersion` 链首、`_artifacts40.js` 的 `FILES` + `groups.index` + `order` 断言。FX5.5 是 55 层，一处不补就等于这版没核。
7. **PDF 更新日志另跑**：HTML 追加 FX5.5 段落后，`node test/_make_changelog_pdf.js` 重新导出 PDF，别让发布面板停在旧版（FX5.2 教训）。
8. **无真机验证沿用**：本机无 adb/模拟器，APK 只做到构建与签名校验，质量门报告按历史惯例登记此边界，不谎称真机通过。

---

## 七、GO / NO-GO 判定与转 GO 前置条件

### 7.1 本轮判定

> **NO-GO（暂不发布）**。用户已拍板：本轮出改动与回归，**暂不 bump / 不打包**。当前主版本仍是 5.4.0，双端产物仍是 FX5.4 旧包。本清单只做「等发话即可一键收口」的准备，不执行任何高影响动作。

### 7.2 转 GO 的全部前置条件（缺一不可）

1. **改动完成**：T2 三条 bug 修复 + 常客来信落盘，`_fx55_repro.js` 三例证绿，T1 GDD 定稿且语料过红线评审。
2. **门禁全绿**：第二阶段全部通过——46 套全量回归 `FAIL=0 / BAD: none`、`regression55 FAIL=0`、六视口 `FAIL=0`、pkgcheck 全绿且版本断言逐行确认、死按钮/体检/文案门禁 0 违规。
3. **版本链六处同步完毕**：第三节表逐项打勾并回读，`grep -nE "5\.4\.0|FX5\.4" test/_pkgcheck38.js test/_artifacts40.js` 只剩 `fx54Version === '5.4.0'` 一条历史断言、`_artifacts40.js` 无残留。
4. **www 重建 + 双端构建完成**：`python mobile/build.py` 含 55 四层；`npm run build` 产出 NSIS、`bash mobile-apk/build-apk.sh` 产出 APK；构建后 `_pkgcheck38.js` + `_artifacts40.js` 重跑全绿；体积在合理区间、无 portable。
5. **四件套 + 更新日志完成**：`output/FX5.5-更新总览.md`、`test/FX5.5-{质量门报告.md,回归日志.txt,移动版验证.txt}` 四份填实测值；HTML/PDF 更新日志追加 FX5.5。
6. **无遗留 Blocker**：无 P0/P1 未修、无红门、无错版残留；已知边界（无真机、语料未朗读）已书面登记并获用户接受。
7. **用户明确发话**：由用户拍板「发布 FX5.5」。上线 / 热修 / 回滚均为高影响动作，**须人工审批**，发布运营不擅自执行。

### 7.3 回滚预案（供审批时一并确认）

- 保留 FX5.4 双端产物（`build-FX5.4/…exe`、`output/…FX5.4-Android.apk`）**不删不覆盖**——这是第 2 处 DELIVER 同步的全部意义。
- 若发布后发现 Blocker：先冻结点亮/分发，走热修简化流程（保留完整审计与回滚预案），或按用户审批回滚到 FX5.4 产物；字符串冻结期间只允许热修改字符串。
- 回滚后核对：版本号显示 FX5.4、`apk35` 断言对 540 / 5.4.0、玩家存档未被破坏（FX5.5 来信只写 `w.fx55` 独立状态、金币 0，不污染旧档）。

---

## 附：内部变更日志（供 changelog 结构参考，非玩家文案）

| 类别 | 内容 |
|---|---|
| Fix | R1/R1b 坏档负好感导致镇上渲染崩溃 + 导入未清洗 |
| Fix | R2 鸟舍跟随伙伴 id 无效导致 emoji 读取抛错 |
| Fix | R3 交易所兑换次数跨天不重置 |
| Add | 常客来信：痕迹读取器 + 6 类×3 句短笺 + 准备页来信卡（金币 0） |
| Build | 新增 data55/world55/ui55/style55 层；版本链 5.4.0→5.5.0 / FX5.4→FX5.5 / versionCode 540→550 |
| Test | regression55 / _fx55_probe / _smoke55；六处版本断言同步；四件套文档 |
