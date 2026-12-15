# 星洛谷狂想曲 FX8.0 · 质量门报告（2026-12-15）

> 本轮任务：完整排查（静态 + 动态）→ 证红才修 → 全量回归 → 双端打包。
> 结论先行：静态抓到一组打包配置债，动态证红 1 类真 Bug（buffs 元素脏值导致 HUD/render 每次崩 + 离线补偿瘫），均已修复；全部门禁与回归绿，NSIS + APK 双端产物已出。

## 一、静态检查（代码/配置/依赖一致性）

| 检查项 | 结果 |
|---|---|
| 全量语法 `node --check js/*.js + main.js + preload.js` | 234 模块全 OK |
| 三门禁基线 | static 330 / wrapscan 277 / design 35 全绿 |
| 双端 index 本地引用存在性 | 桌面 291 / 移动 295 项，零缺失 |
| 双端核心加载链顺序 | 289 条一致（差 `mobile.css/js` 属移动版专有） |
| SW 缓存哈希 | 一致（每轮改动后重算） |
| **`build.files` CSS 覆盖** | **❌ 漏 style98/99/100.css** |
| **`_artifacts40.js` FILES** | **❌ 漏全部 9 个新层** |
| **`_pkgcheck38.js` / `verify.js` 版本链** | **❌ 未登记新层，版本仍 7.9.0（已发版号）** |

**根因**：前几轮按用户要求"不打包"，源码增量（world96/97/101、ui97/100、data97、style98/99/100）有意未进打包链。本轮要打包，这组配置债必须在发版前同步，否则产物缺层、版本倒退。

## 二、动态排查（关键流程 / 边界 / 异常场景）

沿用老猎假设树法，脏值全部走 `applyImport(JSON)` 真实导入 + 对照档，隔离 userData，静态可疑一律不动手。

| 假设 | 若成立应观察到 | 实测 | 判定 |
|---|---|---|---|
| H6 `buffs=[null]` | `Season.buffVal()` 读 `b.kind` 抛错，`Game.shiftTime()` 读 `b.until` 抛错 | 双抛 TypeError；console `[hook:hud]`/`[hook:render]` 各 2 条 error（每次渲染都崩）；对照档 buffVal=0.05/shift=ok | **证红 P1** |
| H7 `pets[id]=null` | 离线补偿读 `r.produceAt` 抛错 | 导入时 `Pets.rec()` 懒初始化已重建为合法对象；隔离复测 shift=ok | **证伪（self-heal），不修** |
| H8 `ledger[]` 含 null | 账本渲染崩 | `FX40.todayFlow()` 有 `if(!r) return` 保护 | **证伪（已有保护），不挖** |

> 探针：`test/_probe_hunt3.js`。H7 初次测受 H6 残留串扰（同进程 buffs=null 未清），隔离重测后证伪——记录此教训避免后续误判。

## 三、修复（最小 diff，只改必要逻辑）

**新增 `js/world102.js`**（增量层，不改旧层，桌面/移动逐字节一致）：包装 `World.migrateWorld`，继承全部 `_fx*` 标记（含 FX79/82/96/101）。

```diff
+ cleanBuffs(w):
+   if (!Array.isArray(w.buffs)) -> 归空
+   逐元素校验:
+     - null/非对象/数组      -> 删
+     - kind 非非空字符串     -> 删
+     - val/until 非有限数    -> 删
+     - 数字串 val/until      -> 归一为 number
+     - name 非字符串         -> 补 ''
+   合法元素（含负 val 减益、已过期 until）原样保留
```

- **为什么原写法会错**：`migrate` 只对 `buffs` 做 `Array.isArray`，玩法侧 `Season.buffVal()`/`Game.shiftTime()` 无条件信任元素字段；一个 null 元素就让 HUD 渲染和离线补偿同时抛错。
- **零经济**：不新增/删除合法增益，只清客观非法元素；不 push 硬断言表，不动玩法逻辑。
- 配套 `test/regression102.js` 10/10（H6 修复 + 合法保留 + 数字串归一 + 包装继承 + 零经济）。

## 四、发版同步（静态债清偿）

1. `bumpver 7.9.0→8.0.0 / FX7.9→FX8.0`（18 文件自动改）。
2. 新建 `js/data103.js` 定义 `DATA.FX103_VERSION='8.0.0'` 作当前版本标记；`FX79_VERSION` 锁 7.9.0 不动（历史层）。
3. `build.files` 补 style98/99/100.css；`_artifacts40.js` FILES + 顺序断言纳入全部 9 新层；`pkgcheck38`/`verify.js`/六视口 verChip 与 asarVersion 链取 FX103 优先。
4. 移动 index 版本显示同步 FX8.0；AndroidManifest versionCode 790→800、versionName 8.0.0；SW 缓存重算。
5. 坑与修正：① `asar.order103` 断言写成 `world96<world97<world101`，实际加载序是 `world96→101→102→97`，按真实顺序修正断言（不改加载链迁就断言）；② `fx79Loaded`/`fx79Version` 的历史层断言改锁 7.9.0，不再跟随 `${VER}`。

## 五、回归清单

- [x] 全量回归 88 套 FAIL=0（第一批 42 套、第二批 45 套 + reg51 隔离复跑 63/63）
- [x] 新增 `regression102.js` 10/10、`regression101.js` 12/12
- [x] 静态门禁 `_static79.js` 339/339
- [x] 自动发现门禁 `_wrapscan.js` 297/297（自动纳入 data103）
- [x] 设计门禁 `_designcheck.js` 35/35
- [x] 六视口 `mobile/verify.js` 448/0（含 FX103 版本标记 2 项）
- [x] 剧本门禁 `_hp69_story_check.js` 19/19
- [x] 实机体检 `_diag41.js` bugs=0 / consoleErrors=0
- [x] 死按钮扫描 `_actscan.js` 实际 0（1 项 ui70 历史注释误报）
- [x] 产物门禁 `_pkgcheck38.js` 185/185、`_artifacts40.js` 397/397

## 六、打包结果

| 产物 | 路径 | 体积 |
|---|---|---|
| NSIS 安装包 | `build-FX8.0/星洛谷狂想曲-FX8.0-安装包.exe` | 109,906,875 B |
| Android APK | `output/星洛谷狂想曲-FX8.0-Android.apk` | 23,267,469 B |

APK：versionCode=800 / versionName=8.0.0，372 条目、assets/www 360 文件，stale=0 missing=0；11 个新层逐个确认在包内。无 portable（符合硬规矩）。

## 七、已知限制与下一步

- 本机无 adb/模拟器，**APK 从未真机验证**（只做了构建产物结构与内容校验）。
- H7 的 self-heal 依赖 `Pets.rec()` 懒初始化；若将来有绕过 `rec()` 直接读 `w.pets[id]` 的新路径，需重新评估。
- 田地贴图阶段质感、卡牌/播片/弹层逐层评审仍未做（按需另立批次）。
