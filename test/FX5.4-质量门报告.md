# FX5.4 质量门报告

版本：FX5.4 / v5.4.0　日期：2026-11-17
主题：读档加固（崩溃修复）+ 回响手账（长线）+ FX5.3 满环漏洞修复

## 一、结论

**PASS**。全部门禁转绿，可以发布。

| 门 | 结果 |
|---|---|
| 全量回归 | 45 套 / ALL TOTAL=4450 / PASS=4499 / FAIL=0 / BAD=none |
| regression54（本版） | 30/30 / CONSOLE_ERRORS=0 |
| regression53（FX5.3） | 52/52（含满环修复新增 5 条） |
| 移动版六视口 | PASS=377 / FAIL=0 |
| pkgcheck 打包版 asar | 116/116 / CONSOLE_ERRORS=0 |
| artifacts 双端逐字节 | PASS=129 / FAIL=0 |
| _actcheck 死按钮 | 静态 0 / 渲染 0 |
| _actscan 静态扫 | 疑似无响应 0 |
| _diag41 体检 | bugs=0 / consoleErrors=0 |
| 文案门禁 | GATE=PASS / 硬禁令 0 |

## 二、本版修复的真 Bug（全部最小复现证红→证绿）

| 编号 | 问题 | 严重度 | 证红 | 证绿 |
|---|---|---|---|---|
| B1 | FX5.3 满环后仍可开局领结晶 | P0 | startOk=true，gain=30 | startOk=false，gain=0 |
| B2 | 第 5 件遗物 crystalBonus 首次满环拿不到 | P1 | 首次 gain=28（应 30） | 首次 gain=30 |
| B3 | chickens 含 null → buildCritters 抛 TypeError 白屏 | P1 | `Cannot read properties of null (reading 'x')` | 清洗后 3/3 合法对象，renderOk=true |
| B4 | order.crop 无效 → renderOrder 抛错 | P1 | `Cannot read properties of undefined (reading 'name')` | 重出订单，renderOk=true |
| B5 | mode 悬挂跨局 → 普通局误推进回响环 | P2 | ring 1→2、白拿结晶 | ring 保持 1、每日锁拦截 |

复现脚本：`test/_fx54_repro.js`（B1/B2）、`test/_fx54_audit.js`（B3/B4/B5），均隔离假档、走生产函数。端到端另验脏存档写盘后重载：`/tmp/e2e54.js` 得 `appAlive:true / chickens 全清洗 / orderOk:true / renderOk:true`。

**排除项**：QA 侧疑点「patchMod nodes 可突破 ≤6」——实测基础 nodes=3，加遗物与赌注后为 5，历史层从未把 nodes 顶到 6，该路径不可达，属静态可疑而非真 Bug，不改代码。

## 三、新增内容

- 回响手账：一天一笔、12 笔一页、5 页封顶；满页继续写但只翻看批注，金币 0、结晶仍走 FX33 原链。数据存 `w.fx54.lines`，FX53.settle 成功后以 typeof 守卫联动记账。
- 两个读档清洗函数（cleanChickens / cleanOrder）包在 `sanitizeLoadedState` 返回后，load 与 applyImport 两条通道共用。

## 四、改动文件

新增 `js/data54.js` / `js/world54.js` / `js/ui54.js` / `style54.css`；改 `index.html`（挂载 + ver-chip）、`package.json`（version/artifactName/description/build.files）、`js/world53.js`（B1/B2/B5 修复 + 手账联动）、`js/ui12.js`（版本标签同步）、`mobile-apk/app/AndroidManifest.xml`、`mobile-apk/build-apk.sh`、各校验与历史回归脚本的版本断言。

**架构约束遵守**：不动任何硬断言表（SCENES 25 / NPCS 20 / PERSONA 28 / ITEM 383 / collect 294 / 卡 60 / 歌姬 8 / DIVAS.events 35）；不碰 FX29.rollDay 等热路径；新增按钮 z: 前缀；包装继承 `_fx*` 标记；CSS 零禁用属性。

## 五、版本连锁（本版的特殊坑）

FX5.3 从未 bump，主版本停在 5.2.0。本次从 5.2.0 起做版本同步，因 `bumpver` 以旧标签匹配文件，多数含 5.2/FX5.2 的文件未被自动改到，逐一手改：package.json version/artifactName/description、index.html ver-chip/help-ver、Manifest(versionCode 540/versionName 5.4.0)、build-apk.sh DELIVER、mobile/verify.js verChip 链、_pkgcheck38（asarVersion 链首、pkgVersion、nsisName）、_artifacts40（FILES/groups/order 53+54）、_runall SUITES。

历史回归中一批版本断言写死 5.2.0/FX5.2，全部改成从 package.json 推导或锁历史号；含 `FX\d+_VERSION` 的断言行 bump 会跳过，历史层常量锁死自己的号（FX52=5.2.0、FX53=5.3.0），当前版本由 FX54 断言。没有一处是靠放宽产品断言过的。

## 六、产物

| 产物 | 路径 | 体积 |
|---|---|---|
| NSIS 安装包 | `build-FX5.4/星洛谷狂想曲-FX5.4-安装包.exe` | 99,705,214 B |
| Android APK | `output/星洛谷狂想曲-FX5.4-Android.apk` | 13,165,792 B |

APK 条目 246 / assets/www 234 / versionCode 540 / versionName 5.4.0；asar 条目 238；无 portable。

## 七、已知边界

- 本机无 adb / 模拟器，APK 未做真机验证（历史遗留）。
- 回响手账语料按 FX5.0 惯例用确定性句子，未做真人朗读测试。
- 静态审查另列的「经济 8 项债务」按工程 ADR-002 冻结登记、本版不修（改动会牵动重入链，风险大于收益）。
- `patchMod` nodes 突破项为不可达假设，已排除，未改。
