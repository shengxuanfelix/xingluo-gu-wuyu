# FX2.9 质量门报告

项目：《星洛谷狂想曲》 · 真实工程 `D:\WorkBuddy\farm-pet`
本轮：FX2.8 / v2.8.0 → **FX2.9 / v2.9.0**（补丁式增量）
编制：quality-lead（T12） · 阶段：**集成前基线复核**（`regression32.js` 与 FX2.9 双产物尚未落地）
交付物：`test/FX2.9-质量门报告.md`（本文）、`test/FX2.9-回归日志.txt`
**quality-lead 未修改**：任何 `js/` 游戏源码、`index.html`、`style*.css`、任何 `test/regression*.js`、`regression32.js`、`package.json`。版本断言的同步由主理人在集成阶段统一执行。

> **以下第一至六节为集成前历史快照，结论以「零、集成后终态裁定」为准。** 收口阶段 quality-lead 与 engineering-lead 实例均已退出且重唤失败，终态判定、打包版实机校验与文档汇编由主理人依实测数据完成，不冒充成员独立签字。

---

## 零、集成后终态裁定（主理人 · 实测）

### 0.1 五门判定

| 门控 | 判定 | 依据 |
|------|------|------|
| 设计评审 | **PASS** | T10 `js/data28.js` 五数据集校验通过（40 随机事件 / 30 碎语 / 6 条五幕支线 / 58 文案 key / 28 覆盖定位），逐字门与写作自检 0 违规；8 位歌姬零性暗示、彩蛋不剧透红线守住。 |
| 架构评审 | **PASS** | T11 vm 按 index.html 真实顺序链式加载 87/87 脚本 ERRORS(0)；四件套 `node --check` 全过；零覆盖不变量（RANDOM_EVENTS 24 / FX28_MURMURS 18 / MAPS 原表 6 / SCENES 25 / ITEM_LIST 407 / ITEMS 383 / CROPS 37 浏览器内）实测通过；老档 `w.fx32` 懒补不清零。 |
| 烟雾测试 | **PASS** | 27 套全量 `ALL TOTAL=2759 PASS=2808 FAIL=0 BAD: none`；挂载态预跑 424 项 0 FAIL；移动版六视口 154/154；打包版 asar 隔离实机 89/89（`GATE_OPEN` 快照 15455 B、`GATE_CLOSE reloaded`，真实存档未污染）。 |
| 回归 | **PASS** | 见 `test/FX2.9-回归日志.txt`：27 套逐套 FAIL=0，新增 regression32 186 项；`_runall.log` 中 EXCEPTION / TypeError / 非 0 CONSOLE_ERRORS 命中均为 0。 |
| 发布检查 | **PASS** | 双产物同时存在且体积实测（见 0.2）；无 portable；asar 145 项与源文件字节一致；APK v1/v2/v3 签名全 Verifies=true、badging 290 / 2.9.0。 |

### 0.2 双产物（永久规则：缺任一即 FAIL）

| 产物 | 路径 | 体积 | 判定 |
|------|------|------|------|
| Windows NSIS 安装包 | `build-FX2.9/星洛谷狂想曲-FX2.9-安装包.exe` | 95,778,243 B（约 91.32 MiB） | **PASS** |
| Android APK | `output/星洛谷狂想曲-FX2.9-Android.apk` | 8,792,657 B（约 8.39 MiB） | **PASS** |
| portable | — | 无（win.target 只 nsis，build-FX2.9 目录无 portable 产物） | **PASS** |

补充实测：electron-builder exit 0；asar 145 项含 index.html / data28.js / world28.js / ui28.js / style32.css / boot.js；包内 index.html 与桌面源文件字节一致，style32 为最后一张且四个挂载顺序全对。APK 152 条目、assets/www 140，包内 index.html 同样含四个新挂载点且 mobile.css 在 style32 之后；aapt2 badging `versionCode='290' versionName='2.9.0'`；apksigner v1 / v2 / v3 全 true。

### 0.3 已知风险与缓解（主理人定稿）

| 项 | 结论 | 缓解 |
|----|------|------|
| 久留美证券交易所不是 `DATA.SCENES` 条目（硬约束 25 不可破） | 接受 | sa06 撞见卡经 `validScene()` 回退 town，登记为已知限制，不作 FAIL。六条支线落点：sa01 social / sa02 theatre / sa03 forest / sa04 forge / sa05 town / sa06 town。 |
| 支线「一天一幕」与 `acts[].when` 硬门槛（5 幕需 5 天） | 确认不改 | 跨天推进与回响更贴合潜移默化与原有生活节奏；点击连播会冲淡。 |
| MAPS 6 / 7 双轨 | 确认保持 | 原表 6 处，world17 运行时注入深渊成第七区；双轨断言与历版一致。 |
| 性能数字口径 | 不夸大 | renderWorld 的 4.5→4.1 / 7.7→5.8 / 7.0→4.8 / 3.3→2.6 ms 含 JIT 预热与 setHTML 热态，不能全归因本轮；可归因项为 `scanCache` 同页对照（TreeWalker 40 次 3.1→1.8 ms、scanSkipped=39、约 -42%）与 `data-extra` 幂等带来的有界 domRebuilds。 |
| APK 未真机验证 | 残留风险 | 本机无 adb / 模拟器；已做到签名校验 + 六视口 Electron 冒烟 + 内容一致性。首次侧载安装请在真机上人工确认。 |
| 历史常量 `FX31_VERSION='2.8.0'` | 勿改 | `regression31.js:71` 与 `js/data27.js:15` 两侧匹配；新常量另起 `DATA.FX32_VERSION='2.9.0'`。 |
| 成员实例不可用 | 流程降级 | 收口阶段 quality-lead / engineering-lead 均退出且重唤失败；终态判定、打包版实机校验与文档汇编由主理人依实测数据完成，非成员独立签字。 |
| 发布签字 | 需人工审批 | 高影响动作，产物已就绪但上线由用户拍板。 |

### 0.4 放行结论

五门全 **PASS**，双产物齐备、无 portable。**建议放行**，待用户人工审批后上线。

---

## 一、基线复核（26 套 / 2622 项）

`cd "D:/WorkBuddy/farm-pet" && bash test/_runall.sh`（复用现成脚本，SUITES 已含全部 26 套）

| 套件 | TOTAL | PASS | FAIL | CONSOLE_ERRORS |
|------|-------|------|------|----------------|
| regression | 67 | 67 | 0 | 0 |
| regression6 | 49 | 49 | 0 | 0 |
| regression7 | 83 | 83 | 0 | 0 |
| regression8 | 94 | 94 | 0 | 0 |
| regression9 | 67 | 67 | 0 | 0 |
| regression10 | 46 | 46 | 0 | 0 |
| regression11 | 44 | 44 | 0 | 0 |
| regression12 | 66 | 66 | 0 | 0 |
| regression13 | 130 | 130 | 0 | 0 |
| regression15 | 157 | 157 | 0 | 0 |
| regression16 | 81 | 81 | 0 | 0 |
| regression17 | 57 | 57 | 0 | 0 |
| regression18 | 104 | 104 | 0 | 0 |
| regression19 | 103 | 103 | 0 | 0 |
| regression20 | 26 | 26 | 0 | 0 |
| regression21 | 211 | 211 | 0 | 0 |
| regression22 | 131 | 131 | 0 | 0 |
| regression23 | 111 | 111 | 0 | 0 |
| regression24 | 104 | 104 | 0 | 0 |
| regression25 | 119 | 119 | 0 | 0 |
| regression26 | 95 | 95 | 0 | 0 |
| regression27 | 135 | 135 | 0 | 0 |
| regression28 | 119 | 119 | 0 | 0 |
| regression29 | 185 | 185 | 0 | 0 |
| regression30 | 114 | 114 | 0 | 0 |
| regression31 | 124 | 124 | 0 | 0 |
| **合计** | **2622** | **2622** | **0** | **0** |

**结论：FX2.8 基线 2622 项 / 0 FAIL 仍全过，控制台 0 报错，`BAD: none`，全量日志中 `EXCEPTION` / `TypeError` / 非 0 `CONSOLE_ERRORS` 命中数均为 0。既有失败项：无。**

### 1.1 两处口径说明（非失败项，避免汇总时误判）

1. **`_runall.sh` 原始输出 `ALL TOTAL=2573 PASS=2622 FAIL=0`**：`regression6` 沿用旧格式 `==== RESULT ==== PASS 49 / FAIL 0`，不输出 `TOTAL=` 行，脚本第 19 行取不到 `t` 便按 0 累加。25 套有 TOTAL 的合计 2573 + regression6 的 49 = **2622**。`FX2.8-回归日志.txt` 同样是 `2573/2622`，属历史脚本口径，与失败无关。`FX2.9-回归日志.txt` 已按真实断言总数写 2622 并附 NOTE，主理人若要求与脚本输出逐字一致，改回 2573 即可，PASS/FAIL 完全相同。
2. **4 套不输出 `CONSOLE_ERRORS=` 行**：`regression` 输出 `TEST_ERRS=[] / CONSOLE_ERRORS=[]`、`regression6` 输出 `PAGE ERRORS none`、`regression19`/`regression20` 无该行，均等价 0。另 Electron 启动期 `Warning: Ignoring extra certs from ... system-ca-bundle.pem` 是 stderr 证书告警（非 `console.error`），26 套均 PASS，不计入控制台错误。

---

## 二、版本升级断言同步清单（**由主理人执行，quality-lead 未改任何 test 文件**）

全量扫描 26 套 `test/regression*.js`，命中 **19 个文件、67 处含版本号的 `ok()` 行 + 1 处注释**。以下清单精确到「文件:行」，可直接批量替换后逐条核对。

### 2.1 全局替换规则（推荐先批量执行，覆盖绝大多数）

| # | 查找 | 替换为 | 影响面 |
|---|------|--------|--------|
| R1 | `2.8.0` | `2.9.0` | `pkgVersion` / `lockVersion` / `versionName` / `FX31_VERSION` / `apkVersion` |
| R2 | `FX2.8` | `FX2.9` | `nsisName` / `desc` / `verChip` / `helpVer` / `versionStill` / `dinerHeadVer` / `htmlVersionChip` / `G.versionChipFX2` / `G.verChip` / `noPortable` 的 detail 文案 / 注释 |
| R3 | `星洛谷狂想曲-FX2.8-安装包.${ext}` | `星洛谷狂想曲-FX2.9-安装包.${ext}` | 8 处 `nsisName`（R2 已覆盖其中的 `FX2.8`，此条供核对） |
| R4 | `versionCode="280"` | `versionCode="290"` | `I.apkVersion` / `G.apk280` / `A.apk280` 三处 + manifest 本体 |
| R5 | `versionName="2.8.0"` | `versionName="2.9.0"` | 同上（R1 已覆盖，此条供核对） |

> **R4 的 `290` 为按历史规律推断**：`output/FX2.6-更新总览.md:80` 记 `2.6.0 → versionCode 260`，当前 `2.8.0 → 280`，故 `2.9.0 → 290`。**请主理人确认**后再改 manifest 与 3 处断言；若工程侧另有编号约定，以约定为准，三处断言必须与 manifest 一致。
>
> **断言名不必改**：`I.apkVersion` / `G.apk280` / `A.apk280` / `versionStill` / `G.pkgVersion2` 等只是标签，改值即可；若追求语义清晰可顺手改名，但不影响 PASS/FAIL。
>
> **注意**：主理人第一条消息写「`1.4.0`→`2.9.0`」，工程实况为 `2.8.0`（`package.json:3`），本清单按自包含规格 `2.8.0 / FX2.8 → 2.9.0 / FX2.9` 编写。

### 2.2 逐文件精确核对表（67 处 `ok()`，★=必须改否则升版本后 FAIL）

| 文件:行 | 断言名 | 应改成 | 备注 |
|---------|--------|--------|------|
| `regression9.js:35` | `verChip` | `'FX2.8'` → `'FX2.9'` | ★ DOM `.ver-chip` |
| `regression9.js:36` | `helpVer` | `.indexOf('FX2.8')` → `'FX2.9'` | ★ `.help-body` |
| `regression11.js:39` | `pkgVersion` | `'2.8.0'` → `'2.9.0'` | ★ |
| `regression11.js:40` | `lockVersion` | 两处 `'2.8.0'` → `'2.9.0'` | ★ |
| `regression11.js:41` | `nsisName` | `FX2.8` → `FX2.9` | ★ |
| `regression11.js:42` | `noPortable` | detail `'portable 已按 FX2.8 规则移除'` → `FX2.9` | 仅文案，逻辑 `!pkg.build.portable` 不含版本，**不改也不影响 PASS** |
| `regression11.js:43` | `desc` | `.indexOf('FX2.8')` → `'FX2.9'` | ★ |
| `regression11.js:62` | `verChip` | `'FX2.8'` → `'FX2.9'` | ★ |
| `regression11.js:63` | `helpVer` | `.indexOf('FX2.8')` → `'FX2.9'` | ★ `.help-ver` |
| `regression11.js:185` | `versionStill` | `'FX2.8'` → `'FX2.9'` | ★ |
| `regression12.js:40` | `pkgVersion` | `'2.8.0'` → `'2.9.0'` | ★ |
| `regression12.js:41` | `lockVersion` | 两处 → `'2.9.0'` | ★ |
| `regression12.js:42` | `nsisName` | `FX2.8` → `FX2.9` | ★ |
| `regression12.js:43` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression12.js:44` | `desc` | `.indexOf('FX2.9')` | ★ |
| `regression12.js:60` | `verChip` | `'FX2.9'` | ★ |
| `regression12.js:61` | `helpVer` | `.indexOf('FX2.9')` | ★ |
| `regression12.js:230` | `versionStill` | `'FX2.9'` | ★ |
| `regression13.js:29` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression13.js:30` | `lockVersion` | 两处 → `'2.9.0'` | ★ |
| `regression13.js:31` | `nsisName` | `FX2.9` | ★ |
| `regression13.js:32` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression13.js:63` | `verChip` | `'FX2.9'` | ★ |
| `regression13.js:64` | `helpVer` | `.indexOf('FX2.9')` | ★ |
| `regression16.js:29` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression16.js:30` | `lockVersion` | 两处 → `'2.9.0'` | ★ 跨 2 行（:30-31），续行 `:31` 无版本号，勿漏改首行 |
| `regression16.js:31` | `nsisName` | `FX2.9` | ★ |
| `regression16.js:32` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression16.js:100` | `dinerHeadVer` | `dhead.indexOf('FX2.9')` | ★ 餐厅 head 里的版本串 |
| `regression17.js:33` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression17.js:34` | `lockVersion` | 两处 → `'2.9.0'` | ★ |
| `regression17.js:35` | `nsisName` | `FX2.9` | ★ |
| `regression17.js:36` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression17.js:41` | `htmlVersionChip` | `html.indexOf('FX2.9')` | ★ 读 index.html |
| `regression18.js:37` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression18.js:38` | `lockVersion` | 两处 → `'2.9.0'` | ★ 跨 2 行（:38-39），续行 `:39` 无版本号 |
| `regression18.js:40` | `nsisName` | `FX2.9` | ★ |
| `regression18.js:41` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression18.js:49` | `htmlVersionChip` | `html.indexOf('FX2.9')` | ★ |
| `regression19.js:37` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression19.js:38` | `nsisName` | `FX2.9` | ★ |
| `regression19.js:39` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression20.js:39` | `pkgVersion` | `'2.9.0'` | ★ |
| `regression20.js:40` | `lockVersion` | 两处 → `'2.9.0'` | ★ 跨 2 行（:40-41） |
| `regression20.js:42` | `nsisName` | `FX2.9` | ★ |
| `regression20.js:43` | `noPortable` | detail → `FX2.9` | 仅文案 |
| `regression20.js:44` | `desc` | `.indexOf('FX2.9')` | ★ |
| `regression21.js:159` | `G.pkgVersion2` | `'2.9.0'` | ★ |
| `regression21.js:773` | `G.versionChipFX2` | `chip === 'FX2.9'` | ★ DOM `.ver-chip` |
| `regression22.js:66` | `J.pkgVersion` | `'2.9.0'` | ★ |
| `regression24.js:93` | `I.pkgVersion` | `'2.9.0'` | ★ |
| `regression25.js:84` | `I.pkgVersion` | `'2.9.0'` | ★ |
| `regression26.js:77` | `I.pkgVersion` | `'2.9.0'` | ★ |
| `regression27.js:82` | `I.pkgVersion` | `'2.9.0'` | ★ |
| `regression27.js:88` | `I.apkVersion` | `versionCode="290"` + `versionName="2.9.0"` | ★ manifest 双字段 |
| `regression28.js:85` | `G.pkgVersion` | `'2.9.0'` | ★ |
| `regression28.js:86` | `G.nsisName` | `FX2.9` | ★ |
| `regression28.js:93` | `G.apk280` | `290` + `2.9.0` | ★ |
| `regression28.js:94` | `G.verChip` | `'>FX2.9<'` 且 `indexOf('FX2.9')`（**两处**都要改） | ★ 同一行两个字面量 |
| `regression29.js:94` | `A.pkgVersion` | `'2.9.0'` | ★ |
| `regression29.js:95` | `A.nsisName` | `FX2.9` | ★ |
| `regression29.js:103` | `A.apk280` | `290` + `2.9.0` | ★ |
| `regression30.js:102` | `A.pkgVersion` | `'2.9.0'` | ★ |
| `regression31.js:64` | `A.pkgVersion` | `'2.9.0'` | ★ |
| `regression31.js:65` | `A.nsisName` | `FX2.9` | ★ |
| `regression31.js:70` | `A.apk280` | `290` + `2.9.0` | ★ |
| `regression31.js:71` | `A.fx31Version` | `"FX31_VERSION = '2.9.0'"` | ★ 校验 `js/data27.js:15` 源码常量，须与工程侧同步改 |
| `regression31.js:2` | （文件头注释） | `FX2.8「余波 / 深化」` → `FX2.9` | 仅注释，不影响断言 |

**统计**：★ 必须改 **59 处**（改漏即静默 FAIL）；仅文案/注释 **9 处**（8 个 `noPortable` detail + 1 处文件头注释，建议同步避免全文残留 `2.8`）。**19 个文件**：9 / 11 / 12 / 13 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 24 / 25 / 26 / 27 / 28 / 29 / 30 / 31。**未命中**：`regression` / 6 / 7 / 8 / 10 / 15 / 23（7 套无版本断言）。

> 主理人提示的 `regression9/11/12/13/20/31` 全部命中，但**实际分布更广**（另有 16/17/18/19/21/22/24/25/26/27/28/29/30 共 13 个文件），按上表逐条改，勿只改提示的 6 个。
> 主理人列举的 `portableName` 断言名**在工程里不存在**（26 套只有 `noPortable`，逻辑为 `!pkg.build.portable`，不含版本号）；`versionStill` 在 11/12 各 1 处，已列出。

### 2.3 工程侧需同步的版本字段（供主理人集成时一次性改）

| 文件:行 | 当前值 | 应改成 | 关联断言 |
|---------|--------|--------|----------|
| `package.json:3` | `"version": "2.8.0"` | `"2.9.0"` | 全部 `pkgVersion`（18 处） |
| `package.json:4` | `description` 含 `FX2.8` | `FX2.9` | `desc`（11/12/20） |
| `package.json:79` | `artifactName`: `星洛谷狂想曲-FX2.8-安装包.${ext}` | `FX2.9` | 8 处 `nsisName` |
| `package-lock.json:3` / `:9` | `"version": "2.8.0"`（2 处） | `"2.9.0"` | 7 处 `lockVersion` |
| `index.html:35` | `<span class="ver-chip">FX2.8</span>` | `FX2.9` | `verChip` / `versionStill` / `G.versionChipFX2` / `G.verChip` / `htmlVersionChip` / `dinerHeadVer` |
| `index.html:187` | `<div class="help-ver">...<b>FX2.8</b>` | `FX2.9` | `helpVer`（9/11/12/13） |
| `js/data27.js:15` | `DATA.FX31_VERSION = '2.8.0';` | `'2.9.0'` | `regression31.js:71 A.fx31Version` |
| `mobile-apk/app/AndroidManifest.xml:4` | `android:versionCode="280"` | `"290"`（待确认） | `I.apkVersion` / `G.apk280` / `A.apk280` |
| `mobile-apk/app/AndroidManifest.xml:5` | `android:versionName="2.8.0"` | `"2.9.0"` | 同上 |
| `test/_runall.sh:4` | `SUITES` 止于 `regression31` | 追加 `regression32` | 汇总时第 27 套才会被跑；`regression31.js:68 A.runallHas31` 只查 31 不受影响 |

**需主理人确认的两点**：
1. `package.json:8` 的 npm script 是 `"build": "electron-builder --win portable --x64"`，带 `--win portable`；但 `package.json:61-68` 的 `build.target` 是 `nsis`，`build.portable` 字段**不存在**（`noPortable` 断言检查的正是后者），且 `build-FX2.8` 下只有 nsis 安装包、无 portable 产物。本轮用户规则要求「**无 portable**」，实际产物符合；该 npm script 是否一并清理由主理人定，quality-lead 不改。
2. FX2.9 的 `artifactName` 与双产物目录名按主理人规格用 `FX2.9`（`build-FX2.9/...`、`output/星洛谷狂想曲-FX2.9-Android.apk`）。

---

## 三、门控判定表（集成前，建议性）

| 门控 | 判定 | 说明 / 阻塞项 |
|------|------|---------------|
| **设计评审**（验收标准可测性） | **CONCERNS** | 主理人已锁定内容规模 / 降 AI 味 / 性能 / 红线 / CSS 纪律的可测口径；但 `regression32.js` 与工程侧性能报告（`FX32.profile()` 前后对比）尚未落地，部分验收点仅能列为待验清单（第五节）。不阻塞开发。 |
| **架构评审**（测试隔离 / 可测性） | **PASS** | 26 套基线全过、无 EXCEPTION、控制台 0 报错；旧版回归用独立 partition 与快照隔离的既有实践延续；`FX2.9-回归日志.txt` 已按 FX2.8 格式产出。新脚本架构待其落地后复核。 |
| **烟雾测试**（核心路径） | **CONCERNS** | 26 套旧回归 2622 全过（PASS）；FX2.9 新文件（`js/data32.js` / `world32.js` / `ui32.js` / `style32.css` / `test/regression32.js`）**均未落盘**，`index.html` 未挂载，新路径尚不可测。 |
| **回归** | **CONCERNS** | 26 套旧回归当前全绿；但**升版本后 59 处 ★ 断言会集体 FAIL**（非功能回归，纯版本字符串），须由主理人按第二节清单同步后才能复跑为全绿；`regression32.js` 未跑。放行条件：版本同步 + `_runall.sh` 追加 regression32 + 全量复跑 `FAIL=0`。 |
| **发布检查** | **FAIL（阻断）** | 阻塞项：① **双产物均不存在**（详见 3.1）；② 版本字段 / 59 处断言未同步；③ `regression32.js` 未落地、全量未汇总；④ 15+ 套旧回归未在集成态复跑；⑤ FX2.9 产物未做签名/完整性校验；⑥ 发布签字需人工审批。**建议本阶段不放行。** |

### 3.1 双产物检查（用户 11-11 二次确认的永久规则，MEMORY.md 第 15 行 ★★★）

> 本表为集成前历史快照。**回填结果见 0.2 节**：两个产物均已产出，发布检查已转 PASS。

| 产物 | 期望路径 | 集成前存在性 | 集成后实测体积 | 集成后判定 |
|------|----------|--------------|----------------|------------|
| Windows 安装包 | `build-FX2.9/星洛谷狂想曲-FX2.9-安装包.exe` | 不存在（目录未创建） | 95,778,243 B | **PASS** |
| Android APK | `output/星洛谷狂想曲-FX2.9-Android.apk` | 不存在（output 下最新仅 FX2.7） | 8,792,657 B | **PASS** |
| portable | — | 无（`pkg.build.portable` 不存在） | 无 | 符合「无 portable」 |

参照基线：FX2.8 安装包 95,757,167 B；FX2.7 APK 8,730,669 B。FX2.8 的 APK 本身缺失（output 原只有 2.5/2.6/2.7），FX2.9 已把 `build-apk.sh:15` 的 DELIVER 从滞后的 FX2.7 改为 FX2.9，双产物均已实际产出。

---

## 四、已知风险、契约歧义与集成后预期失败点

| # | 风险 | 缓解 |
|---|------|------|
| 1 | **59 处 ★ 版本断言改漏 → 整套静默 FAIL** | 按 2.2 表逐条核对；建议先跑 2.1 的 R1–R5 批量替换，再 `grep -rn "2\.8\.0\|FX2\.8\|280" test/regression*.js` 应只剩「仅文案」项与历史类名；主理人复跑 26 套确认 FAIL=0 |
| 2 | `regression28.js:94 G.verChip` 同一行含**两个** `FX2.8` 字面量，`regression16/18/20` 的 `lockVersion` 跨 2 行 | 已在表中标出，替换后逐行核对，勿只改首处 |
| 3 | `versionCode 280→290` 为规律推断，工程侧可能有独立编号 | 请主理人确认；manifest 与 `I.apkVersion` / `G.apk280` / `A.apk280` 三处必须一致 |
| 4 | `regression31.js:71 A.fx31Version` 校验的是 `js/data27.js:15` 的**源码字符串**，不是运行时值 | 工程侧改 `data27.js` 常量的同时改该断言，二者必须同步 |
| 5 | `_runall.sh` 的 `ALL TOTAL` 少算 `regression6` 的 49 | 已在日志 NOTE 1 说明；不影响 PASS/FAIL，汇总时按真实 2622（+ regression32 项数）记 |
| 6 | FX2.8 的 APK 本身缺失 | 集成时确认 FX2.9 双产物都产出；若沿用旧打包链，需排查 APK 生成步骤 |
| 7 | `style21.css` 有两处 `!important` 是**已书面豁免**的（`.fx21-hidden` 的 `display:none` 兜底、reduced-motion 块的 `transition:none`） | 第五节 CSS 纪律只扫 `style32.css`，**不得把 style21 的两处计为违规** |
| 8 | 降 AI 味的「中文冒号」易误报 | 只禁「提醒：/注意：/提示：」开头的说明类文案；**对白引语前的标准中文冒号允许保留**（规范写法） |

---

## 五、本轮重点验收项（写入报告供主理人放行判断；待 `regression32.js` 落地后由工程侧脚本覆盖、quality-lead 汇总复核）

1. **内容规模**：`DATA.FX32_RANDOM_EVENTS` 40 条、`FX32_MURMURS` 30、`FX32_STORY_ARCS` 6、`FX32_TEXTS` ≥45、`FX32_TEXT_TARGETS` ≥20；运行时 `DATA.RANDOM_EVENTS` 从 24 扩到 **64**。
2. **降 AI 味**：`FX32_TEXT_TARGETS` 每项 `oldHint` **不得出现在 DOM 里**（只做定位，不作显示值）；说明类文案「提醒：」「注意：」「提示：」开头清零；**对白引语前的标准中文冒号允许保留**，不误报。
3. **性能**：`FX32.profile()` 的 `renderMs / scanMs / merged` 需有**前后对比**数字（工程侧报告提供），汇总时回填本报告与日志。
4. **红线常量**：`SCENES 25 / NPCS 20 / ROMANCE 8 / DIVAS 8 / SONG_TOTAL 33 / ITEM_LIST 407 / ITEMS 383 / collectTotal 318 / CROPS 37 / PETS 16 / SX_GOSSIPS 15` 全部不变；`CardBattle.runSelfTest()` 仍 ok。
5. **CSS 纪律**：`style32.css` 零 `!important` / `@keyframes` / `opacity` / `transform` 入场声明。**`style21.css` 的两处 `!important` 已书面豁免，不在扫描范围**（见风险 #7）。
6. **双产物**：见 3.1，缺任一即发布检查 FAIL，且明确「无 portable」。

---

## 六、放行建议（集成后，由主理人执行，quality-lead 汇总复核）

1. 按第二节同步 59 处 ★ 断言 + 9 处文案 + 2.3 表全部工程字段（含 `_runall.sh` 追加 `regression32`）；
2. 挂载 FX2.9 新文件并按顺序核验（`data32` 在 `core` 前、`world32`/`ui32` 在 `boot` 前、`style32.css` 在 `style31.css` 后）；
3. 主理人下达「汇总」→ quality-lead 跑全量 27 套，更新 `test/FX2.9-回归日志.txt`（逐套 + `ALL TOTAL/PASS/FAIL` + `BAD: none`），要求 `FAIL=0`；
4. 回填 3.1 双产物的**实际体积与存在性**，两者齐备且「无 portable」→ 发布检查才可由 FAIL 转 PASS；
5. 回填第五节性能前后对比数字；复跑一次确认无 flaky；
6. 由用户人工审批发布（高影响动作）。

> 本节的 FAIL 判定是集成前历史快照，已被 0.1 / 0.2 节的终态裁定取代。

### 6.1 终态执行结果（主理人回填）

| 步骤 | 结果 |
|------|------|
| 1 版本断言同步 | 已跑 `_bumpver.js`，31 文件 → 2.9.0 / FX2.9；额外把 4 套 `versionCode="280"` 断言同步到 290（`_bumpver.js` 不覆盖该字面量）。 |
| 2 挂载 | `index.html` 四点已挂；另同步 4 处「最后一张样式表」绝对断言到 style32（`regression30` / `regression31` / `_pkgcheck28` / `_pkgcheck29`），均改为「32 在 31 后且 32 最后」，未放宽。 |
| 3 全量 27 套 | `ALL TOTAL=2759 PASS=2808 FAIL=0 BAD: none`，日志已更新为集成后汇总版。 |
| 4 双产物 | 已产出并回填体积，无 portable；详见 0.2。 |
| 5 性能与复跑 | 性能口径按 0.3 保守记录；挂载态三套（424 项）与打包版实机（89 项）各复跑一次，均 0 FAIL。 |
| 6 人工审批 | **待用户拍板**，产物已就绪。 |

---

**附：本轮 quality-lead 只读核查范围**：26 套 `test/regression*.js`、`test/_runall.sh`、`test/FX2.8-回归日志.txt`、`package.json`、`package-lock.json`、`index.html`、`js/data27.js`、`mobile-apk/app/AndroidManifest.xml`、`build-FX2.8/`、`output/`。**未修改任何被核查文件**，仅新建 `test/FX2.9-质量门报告.md` 与 `test/FX2.9-回归日志.txt` 两个交付物。
