# FX2.9 集成同步清单（主理人执行 · 逐条勾）

项目：《星洛谷狂想曲》 · `D:\WorkBuddy\farm-pet`
本轮：FX2.8 / v2.8.0 → **FX2.9 / v2.9.0**
编制：quality-lead（T12-FX29-QA 并行准备任务）
配套文档：`test/FX2.9-质量门报告.md`（首阶段基线复核）、`test/FX2.9-回归日志.txt`（26 套基线，待汇总更新）

> **读法（重要）**：主理人在本轮会执行 `node test/_bumpver.js 2.8.0 2.9.0 FX2.8 FX2.9` 并同步移动版字段，**文件行号会随改动漂移**。本清单出现的「当前行号」仅是只读核查时的**参考坐标**，一律**以「目标态」描述为准**，不得依赖当前行号写精确断言。
> **状态标记**：`[已同步]` = 只读核查时已处于目标态（说明 `_bumpver.js` 或人工同步已生效）；`[待办]` = 集成阶段必须执行；`[勿改]` = 刻意保持历史值，改了反而会让回归 FAIL。
> **范围**：本任务只产出这一份文档，quality-lead 未修改任何源码 / 配置 / test 脚本。

---

## 0. 目标态总表（勾完这 12 项即视为版本统一完成）

| # | 目标态 | 值 | 状态 |
|---|--------|-----|------|
| 1 | package.json / package-lock.json 版本 | `2.9.0` | [已同步] |
| 2 | 全局 FX 标签（ver-chip / help-ver / desc / ui12 两处 / nsis 产物名） | `FX2.9` | [已同步] |
| 3 | Android `versionCode` / `versionName` | `290` / `2.9.0` | [已同步] |
| 4 | 桌面安装包产物名 | `星洛谷狂想曲-FX2.9-安装包.${ext}` | [已同步] |
| 5 | APK 交付名 | `output/星洛谷狂想曲-FX2.9-Android.apk` | [已同步] |
| 6 | 新增样式表 | `style32.css`（进 `build.files` + index.html 挂载） | 部分 [待办]：files 已含，挂载未加 |
| 7 | 新增脚本 | `data28.js` / `world28.js` / `ui28.js` 挂载 | [待办] |
| 8 | 新数据/对象版本常量 | `DATA.FX32_VERSION = '2.9.0'` | [待办]（T11 落盘后） |
| 9 | 新回归套件 | `regression32.js` 落盘 + 进 `_runall.sh` SUITES | 部分 [待办]：SUITES 已追加，脚本未落盘 |
| 10 | `win.target` 仍只 `nsis`，**不出 portable** | `portable` 字段不存在 | [已同步]（见 §1 注意事项） |
| 11 | `mobile/www` 重建后 SW 缓存名按内容 SHA-256 变化 | 新 hash | [待办] |
| 12 | FX2.9 双产物同时存在 | exe + apk | [待办]（发布检查，见 §5） |

---

## 1. `package.json`

| 字段 | 目标态 | 状态 / 参考 |
|------|--------|-------------|
| `version` | `2.9.0` | [已同步] 参考 `package.json:3` |
| `description` | 含 `FX2.9` | [已同步] 参考 `:4` |
| `build.nsis.artifactName` | `星洛谷狂想曲-FX2.9-安装包.${ext}` | [已同步] 参考 `:80` |
| `build.files` | 追加 `style32.css`（在 `style31.css` 之后） | [已同步] 参考 `:47`；与 `style30/31` 同序列 |
| `build.win.target` | **仍只 `nsis` / x64** | [已同步] 参考 `:60-68` |
| `build.portable` | **字段不存在** | [已同步]；8 处 `noPortable` 断言检查的就是它 |

**⚠️ 注意事项（请主理人裁定）**：`scripts.build`（参考 `:8`）目前仍是 `electron-builder --win portable --x64`，带 `--win portable` 字样；但 `build.win.target` 已明确为 `nsis`、`build.portable` 字段不存在，`build-FX2.8` 下也只有 nsis 安装包、无 portable 产物。实际产物符合「无 portable」永久规则。该 npm script 是否顺手清理由主理人定；**回归断言不检查它**，不改也不会让任何套件 FAIL，但为避免打包时误产 portable，建议改为 `--win nsis --x64` 或去掉 `--win portable`。

> `_bumpver.js` 会写 `p.version`、把 `description` 与 `build.nsis.artifactName` 里的 `FX2.8 → FX2.9`（`split(OF).join(NF)`）。`build.files` 追加 style32.css **不在脚本职责内**，是人工/工程侧操作，需勾。

---

## 2. `package-lock.json`

| 字段 | 目标态 | 状态 / 参考 |
|------|--------|-------------|
| 根 `version` | `2.9.0` | [已同步] 参考 `:3` |
| `packages[""].version` | `2.9.0` | [已同步] 参考 `:9` |

`_bumpver.js` 只动这两处，依赖树原样保留（其余 `version` 如 `:17` 的 `3.4.1` 是第三方依赖版本，**不得改**）。7 处 `lockVersion` 断言同时校验这两个值。

---

## 3. `index.html`

### 3.1 版本标签（[已同步]）

| 元素 | 目标态 | 参考 |
|------|--------|------|
| `.ver-chip` | `FX2.9` | `:35` |
| `.help-ver` 内 `<b>` | `FX2.9` | `:187` |

`_bumpver.js` 只改含 `ver-chip|help-ver` 的行，其余历史注释不动。`helpVer` 断言（regression9/11/12/13）查的是 `.help-body` / `.help-ver` 文案含 `FX2.9`。

### 3.2 挂载点（[待办]，参考行号 = 只读核查时坐标）

| 顺序 | 目标态（严格按此顺序） | 参考坐标 |
|------|------------------------|----------|
| CSS | `style30.css` → `style31.css` → **`style32.css`** | 当前 CSS 链止于 `:26 style31.css`；在 `style31.css` 之后追加 `style32.css` |
| 数据 | `data27.js` → **`data28.js`** → `core.js` | 当前 `:425 data27.js` → `:426 core.js`；在两者之间插 `data28.js` |
| 规则/界面 | `ui27.js` → **`world28.js` → `ui28.js`** → `boot.js` | 当前 `:481 ui27.js` → `:482 boot.js`；在两者之间依次插 `world28.js`、`ui28.js`（`world27.js` 在 `:474` 保持原位） |

**硬约束**：`data28.js` 必须在 `core.js` 之前（数据层先行）；`world28.js` 必须在 `ui28.js` 之前（规则层先于界面层）；`style32.css` 必须在 `style31.css` 之后（层叠顺序颠倒会失效）。`package.json build.files` 已含 `style32.css`，部署口径一致。

> 只读核查时这 4 个新挂载点均**尚未出现**（index.html 全文 0 匹配 `style32.css` / `data28.js` / `world28.js` / `ui28.js`），属集成阶段必做项。

---

## 4. `js/ui12.js` 两处 FX 标签（[已同步]）

| 位置 | 目标态 | 参考 |
|------|--------|------|
| `.sh-v` span | `FX2.9` | `:79` |
| `.fx15-hd-chip` span | `FX2.9` | `:82` |

`_bumpver.js` 只改同时含旧 FX 标签且含 `sh-v|hd-chip` 的行。这两处是餐厅 head 渲染里的版本小标，`regression16.js:100 dinerHeadVer` 会检查 `dhead.indexOf('FX2.9')`（目标态，已随 `_bumpver` 同步）。

---

## 5. `test/` 下含 `ok(` 的版本断言行

`_bumpver.js` 的命中规则（`test/_bumpver.js:63-70`）：遍历 `/^(regression\d+|_pkgcheck\d+)\.js$/`，**只改含 `ok(` 的行**；遇 `FX\d+_VERSION|FX\d+\.version` 一律 `return line` 跳过；把行内 `2.8.0 → 2.9.0`、`FX2.8 → FX2.9` 全量 `split/join`。

### 5.1 会被命中的文件与行（目标态已生效，供复跑前核对）

| 文件 | 命中断言（目标态值） | 参考行 |
|------|----------------------|--------|
| `regression9.js` | `verChip` `FX2.9`、`helpVer` `FX2.9` | 35, 36 |
| `regression11.js` | `pkgVersion` `2.9.0`、`lockVersion` 两处、`nsisName` `FX2.9`、`noPortable` detail、`desc` `FX2.9`、`verChip`、`helpVer`、`versionStill` | 39-43, 62-63, 185 |
| `regression12.js` | 同 11（8 处） | 40-44, 60-61, 230 |
| `regression13.js` | `pkgVersion`/`lockVersion`/`nsisName`/`noPortable`/`verChip`/`helpVer` | 29-32, 63-64 |
| `regression16.js` | `pkgVersion`/`lockVersion`/`nsisName`/`noPortable`/`dinerHeadVer` | 29-32, 100 |
| `regression17.js` | `pkgVersion`/`lockVersion`/`nsisName`/`noPortable`/`htmlVersionChip` | 33-36, 41 |
| `regression18.js` | `pkgVersion`/`lockVersion`（跨 2 行）/`nsisName`/`noPortable`/`htmlVersionChip` | 37-41, 49 |
| `regression19.js` | `pkgVersion`/`nsisName`/`noPortable` | 37-39 |
| `regression20.js` | `pkgVersion`/`lockVersion`（跨 2 行）/`nsisName`/`noPortable`/`desc` | 39-44 |
| `regression21.js` | `G.pkgVersion2`、`G.versionChipFX2` | 159, 773 |
| `regression22.js` / `24.js` / `25.js` / `26.js` / `27.js` | `J/I.pkgVersion` `2.9.0`；`27.js` 另有 `I.apkVersion` `290`/`2.9.0` | 66 / 93 / 84 / 77 / 82,88 |
| `regression28.js` | `G.pkgVersion`、`G.nsisName`、`G.apk280`（290）、`G.verChip`（同行**两个** `FX2.9` 字面量） | 85-86, 93-94 |
| `regression29.js` | `A.pkgVersion`、`A.nsisName`、`A.apk280`（290） | 94-95, 103 |
| `regression30.js` | `A.pkgVersion` | 102 |
| `regression31.js` | `A.pkgVersion`、`A.nsisName`、`A.apk280`（290） | 64-65, 70 |

**合计 19 个文件 / 67 行 ok() 断言**（其中 ★ 59 行是硬断言、8 行是 `noPortable` 的 detail 文案）。只读核查时全部已处于目标态。无版本断言的 7 套：`regression` / `6` / `7` / `8` / `10` / `15` / `23`。

### 5.2 [勿改] 被 `_bumpver.js` 故意跳过的行

| 位置 | 当前值 | 为什么不能改 |
|------|--------|--------------|
| `regression31.js:71` `A.fx31Version` | `strip(d27).indexOf("FX31_VERSION = '2.8.0'")` | 行内含 `FX31_VERSION`，命中脚本第 65 行跳过规则。它校验的是**历史模块常量** `js/data27.js:15 DATA.FX31_VERSION = '2.8.0'`。**两者当前都是 `2.8.0`，断言应 PASS**；若只改一侧（把 data27 升成 2.9.0 或把断言升成 2.9.0）就会 FAIL |
| `js/data2x.js` 全部历史 `FX\d+_VERSION` | `2.1.0` … `2.8.0` | 历史常量，按 `_bumpver.js` 注释「绝不改」。清单 `data22:'2.5.0'` / `data23:'2.6.0'` / `data24-26:'2.7.0'` / `data27:'2.8.0'` |
| `mobile/verify.js` 的 `fx26Version` / `fx27Version` / `fx28Version` / `fx29Version` 组 | `2.5.0` / `2.6.0` / `2.7.0` / `2.7.0` | 主理人明确「历史常量断言不要动」（见 §6） |

> **目标态新增**：`DATA.FX32_VERSION = '2.9.0'` 由 T11 数据层落盘时定义（新常量，非历史），`mobile/verify.js:223 fx32Version` 与 `test/regression32.js`（工程侧）会校验它。**不要把它和上面「勿改」的历史常量混为一谈**。

---

## 6. `mobile/verify.js`

| 断言 | 目标态 | 状态 / 参考 |
|------|--------|-------------|
| `pkg29` | `pk.version === '2.9.0' && !('portable' in pk.build)` | [已同步] `:162` |
| `apk29` | `versionCode="290"` 且 `versionName="2.9.0"` | [已同步] `:164` |
| `verChip` | `FX2.9` | [已同步] `:215` |
| `style32Isolated` | `w('style32.css').indexOf('is-full') < 0` | [已同步] `:154`（工程侧已加，与 `style27-31Isolated` 同组） |
| `fx32Loaded` | `typeof FX32 !== 'undefined' && typeof UI32 !== 'undefined'` | [已同步] `:222` |
| `fx32Version` | `DATA.FX32_VERSION === '2.9.0'` | [已同步] `:223` |

主理人建议新增的三条（`style32Isolated` / `fx32Loaded` / `fx32Version`）**只读核查时已全部存在**，无需再补；但 `fx32Loaded` / `fx32Version` 依赖 T11 四件套与 `FX32_VERSION` 落盘，汇总阶段才具备判据。

**[勿改]** `fx26Version`(`:212`, `2.5.0`) / `fx27Version`(`:214`, `2.6.0`) / `fx28Version`(`:217`, `2.7.0`) / `fx29Version`(`:221`, `FX29_VERSION==='2.7.0' && FX30_VERSION==='2.7.0'`) 这一组历史常量断言保持原值。

---

## 7. `mobile-apk/app/AndroidManifest.xml`

| 字段 | 目标态 | 状态 / 参考 |
|------|--------|-------------|
| `android:versionCode` | `"290"` | [已同步] `:4` |
| `android:versionName` | `"2.9.0"` | [已同步] `:5` |

与 `mobile/verify.js apk29`、`regression27 I.apkVersion`、`regression28/29/31 A/G.apk280`（断言名含 280 是历史标签，**值已是 290**）三处口径必须一致。`290` 按历史规律 `2.6.0→260` / `2.8.0→280` 推出，已落地。

---

## 8. `mobile-apk/build-apk.sh` 第 15 行 `DELIVER`

| 目标态 | 状态 / 参考 |
|--------|-------------|
| `DELIVER="$ROOT/output/星洛谷狂想曲-FX2.9-Android.apk"` | [已同步] `:15` |

主理人提醒该行**曾硬编码 `星洛谷狂想曲-FX2.7-Android.apk`**（FX2.7 遗留），只读核查时已改为 FX2.9。脚本 `:129 cp "$OUT/signed.apk" "$DELIVER"` 与 `:130 echo 交付` 都依赖此变量，改漏会导致 APK 仍以旧名交付 → 发布检查「FX2.9 APK 不存在」FAIL。这是**双产物门控最易漏的一环**，汇总前务必再确认一次。

---

## 9. `test/_runall.sh` 第 4 行 `SUITES`

| 目标态 | 状态 / 参考 |
|--------|-------------|
| 26 套 + `regression32` = **27 套** | [已同步] `:4`（末尾已追加 `regression32`） |

`regression31.js:68 A.runallHas31` 只查 `regression31` 子串，追加 32 不影响它。**但 `regression32.js` 脚本本身尚未落盘**，此时直接跑 `_runall.sh` 会因找不到 `test/regression32.js` 在该套上报错/`NO-TOTAL`；须等 T11 四件套 + 工程侧 regression32 落地后再跑全量。

---

## 10. `python3 mobile/build.py` 重建 `mobile/www`

| 检查项 | 目标态 | 说明 |
|--------|--------|------|
| 重建命令 | `python3 mobile/build.py` | 每次 CSS/JS 变更后执行 |
| 新 CSS 无 `is-full` | `mobile/www/*.css`（除 `mobile.css`）全部不含 `is-full` | `build.py:49-57` 遍历所有 CSS 副本，把 `is-full` 替换为 `desk-full-off`（`DESK_FULL`），并 `assert 'is-full' not in ...` 逐文件校验；`mobile/verify.js:154 style32Isolated` 再查一次 `style32.css` |
| 隔离断言 | `disabled > 100`（`:55`） | 桌面板 `is-full` 规则约 175 条，替换数须过阈值，否则说明源文件没带上全屏规则 |
| SW 缓存名按内容变化 | `CACHE = 'xingluogu-mobile-' + sha256(...)[:12]`（`:99-105,122`） | 对 `WWW` 全部文件（跳过 `sw.js` / `mobile.css.map`）算 SHA-256；**新增 `style32.css` / `data28.js` 等内容后 hash 必然变化**，PWA 才会拉新缓存。勿改回写死的版本名 |
| 预缓存清单 | `sw.js` 的 `FILES` 自动收集 `WWW.rglob('*')`（`:86-95`） | 新增文件会自动进 precache，无需手工登记 |

**注意**：`DESK_FULL` 隔离只改 `mobile/www` 的**副本**，桌面 `style*.css` 原文件不动（`mobile/verify.js:167 desktopStyleUntouched` 断言桌面 `style.css` 的 `is-full` 仍 >100 条）。汇总阶段请确认重建后 `mobile/www/style32.css` 存在且不含 `is-full`。

---

## 11. 发布前必核（T10 遗留核对项 + 门控口径）

### 11.1 两条 T10 遗留核对项（登记，非阻断但须核对）

| # | 项 | 目标态 / 核对方法 |
|---|-----|-------------------|
| 1 | **`CROPS 37` 在 data 层取不到** | `CROPS` 是 `js/core.js:35` 的 `const`（`core.js` 加载后才运行时绑定），**不能只靠 `DATA.CROPS` / data 层静态读取**。须在**真实 DOM / 页面上下文**里核对 `CROPS.length === 37`（`regression32.js` 或汇总时页面内断言）。data 层 `DATA.NEW_CROPS`（`js/data3.js:163`）**31 条未变**，别把 31 误当成 37，也别因 data 层读不到就判 FAIL |
| 2 | **`kurumi` / `xiangling` 不在 `NPCS(20) ∪ ROMANCE(8) ∪ FX14_NPCS`** | 两者游戏内真实存在：`xiangling`（香菱）定义于 `js/data12.js:527`、`js/data17.js:228` 等；`kurumi`（久留美）定义于 `js/data25.js:78`、`js/data27.js:37+`。做「who / 角色 id 白名单」一致性门禁时**必须登记为显式例外**，否则会把它们误判为「引用了不存在的 id」。建议写法：白名单 = 三集合 ∪ `['xiangling','kurumi']`（若还有别的例外，一并列全） |

> 这两条属**验收口径陷阱**，不是缺陷；汇总阶段写「已知风险与缓解」时也要带上。

### 11.2 发布检查门（提前写明判定口径，**等汇总时填结果**）

**用户 11-11 二次确认的永久规则（MEMORY.md 第 15 行 ★★★），优先级最高：**

| 产物 | 目标路径 | 判定口径 |
|------|----------|----------|
| Windows 安装包 | `build-FX2.9/星洛谷狂想曲-FX2.9-安装包.exe` | 必须**存在**且记录体积（字节 + MiB） |
| Android APK | `output/星洛谷狂想曲-FX2.9-Android.apk` | 必须**存在**且记录体积（字节 + MiB） |
| portable | 任意 `*-portable*.exe` / `build.portable` | **不得出现** |

- **双产物缺任一 → 发布检查直接 FAIL（阻断）**，不因其它四门 PASS 而放宽。
- 必须**同时存在**，只出 exe 或只出 apk 都不算。
- 汇总阶段 quality-lead 回填两者实际体积与存在性后才把判定改为 PASS。
- 参照（只读核查时）：`build-FX2.8/星洛谷狂想曲-FX2.8-安装包.exe` 95,757,167 B（约 91.3 MiB）；`output/` 下最新仅 `星洛谷狂想曲-FX2.7-Android.apk` 8,730,669 B（约 8.3 MiB）。**注意 FX2.8 的 APK 本身也缺失**（output 只有 2.5 / 2.6 / 2.7），集成时须确认 FX2.9 的 APK 打包链确实产出并交付（`build-apk.sh:15 DELIVER` 是常见漏点）。
- 只读核查时 **FX2.9 的 exe 与 apk 均不存在**（`build-FX2.9` 目录未创建），故当前发布检查为 **FAIL（阻断）**。

---

## 12. 集成执行顺序建议（供主理人勾）

1. 跑 `node test/_bumpver.js 2.8.0 2.9.0 FX2.8 FX2.9` → 勾 §1 / §2 / §3.1 / §4 / §5.1；确认 §5.2 的历史常量**未被改**。
2. 人工同步 `mobile/verify.js`（§6）、`AndroidManifest.xml`（§7）、`build-apk.sh:15 DELIVER`（§8）、`package.json build.files` 追加 `style32.css`（§1）、`_runall.sh` 追加 `regression32`（§9）。
3. 等 T11 四件套落盘后，按 §3.2 顺序加 4 个挂载点；确认 `DATA.FX32_VERSION='2.9.0'`。
4. 跑 `python3 mobile/build.py` 重建 `mobile/www`，勾 §10（新 CSS 无 `is-full`、SW 缓存名变化）。
5. 打包双产物（exe + apk），勾 §0 第 12 项 / §11.2。
6. 主理人下达「汇总」→ quality-lead 跑 27 套全量、更新 `test/FX2.9-回归日志.txt`、写 `test/FX2.9-质量门报告.md` 五门判定 + 已知风险与缓解（含 §11.1 两条遗留核对项）。

---

**只读核查范围**：`package.json` / `package-lock.json` / `index.html` / `js/ui12.js` / `js/data2x.js` / `js/core.js` / `test/regression*.js` / `test/_bumpver.js` / `test/_runall.sh` / `mobile/verify.js` / `mobile/build.py` / `mobile-apk/app/AndroidManifest.xml` / `mobile-apk/build-apk.sh` / `build-FX2.8/` / `output/`。**本任务只新建 `test/FX2.9-集成同步清单.md`，未修改上述任何文件。**
