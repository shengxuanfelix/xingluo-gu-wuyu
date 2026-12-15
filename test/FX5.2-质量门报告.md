# FX5.2 质量门报告

版本 FX5.2 / v5.2.0。本轮不加玩法，只做上线前第二轮体检：从存档迁移、输入注入、状态机资源三条线重扫，修 8 处，其中 2 处涉及数据安全与注入。

---

## 一、结论

| 门 | 结果 |
|---|---|
| 全量回归 | **43 套 / PASS 4417 / FAIL 0**（`ALL TOTAL=4368` 少算 reg6 的 49） |
| 移动版六视口 | MOBILE_VERIFY **362 / 0** |
| 打包 asar 实机 | PKG **112 / 112** |
| 修复复现 | `_verify52` **11 / 11** |
| 交付 | NSIS 99,697,940 B + APK 13,148,860 B |

三条审计线的覆盖量：

| 线 | 覆盖 |
|---|---|
| 存档与迁移 | 137 次 reload，约 120 种脏档形状，19 个 `fx*` 子树 × 4 种错误类型 |
| 输入与注入 | 12 个入口（7 文本 + 4 数字 + 1 导入），7 类载荷 24 组、11 种数值 42 组、25 份构造存档 |
| 状态机与资源 | 25 场景 411 个动作，18 条奖励路径连点，6 个边界日 + 24 个节日日 + 200 天连跑，6 种 lastTick |

---

## 二、P0 / P1 修复

### 1. 导入失败把坏档写进磁盘（P0，数据安全）

**链路**：`applyImport()` 在中段就 `save()`，之后 `Hooks.fire('stateReset')` / `buildFarm()` / `renderAll()` 任一步抛错 → `catch` 只回滚内存 → 磁盘留着导入内容 → 强杀重启读坏档。

**修法**：把 `save()` 挪到所有重建步骤之后；回滚也走统一清洗（`JSON.parse` 出来的对象没有 FX4.0 钱包访问器，直接赋值会丢访问器）。

**实测**：人为让导入在渲染阶段抛错 → 磁盘字节完全不变、内存回到导入前。

### 2. 玩家名 / 天数能往界面塞标签（P0，注入）

**链路**：`PlayerName.set()` 剔 `<>`，但 `get()` 返回原值，导入通道绕过 `set()`；`state.day` 无类型约束，`ui2.js:169` 等处裸拼。

**修法**：
- 清洗下沉到 `PlayerName.get()`（56 处调用点一次覆盖），补上 `"` 与 `&`
- `state.day` 在 `sanitizeLoadedState()` 里归一为有限整数 ≥ 1 → 全项目几十处拼接点自动安全

**实测**：注入 `playerName:'<img src=x onerror=window.__XSS=1>'` 后进农庄与账本，`__XSS` 保持 0，`img[src=x]` 数量 0。

### 3. 一条 null 便签让整个界面不响应（P1，可用性）

**链路**：`renderNotes()` 的 `a.pinned` 在 `a === null` 时抛错，而 `renderNotes` 在 `boot()` 同步链上 —— 它一抛，标签页事件、设置、定时保存全部不执行。

**修法**：`notes` / `todos` 过滤非对象元素（原来只校验容器是数组）。

**实测**：注入 `[null, 合法项]` → notes 剩 1 条、标签页可点。

### 4. `farmLevel` 一丢，田里 30 块作物连根拔（P1，数据丢失）

**链路**：`const want = DATA.plotsFor(farmLevel || 0)` → farmLevel 缺失按 0 级算 20 块 → `plots.length = want` 一刀切，且不写 `.broken`（没抛错）。

**修法**：取「当前等级应有」与「实际已有」的较大者，再夹到全解锁上限：

```js
const wantLv = DATA.plotsFor(state.world.farmLevel || 0);
const capAll = Math.max(DATA.plotsFor(0), DATA.plotsFor((DATA.EXPANSIONS || []).length));
const want = Math.min(capAll, Math.max(wantLv, state.plots.length));
```

**实测**：50 块全种 → 读档后 50 块、50 块都有作物。

---

## 三、P2 修复

| 位置 | 现象 | 修法 |
|---|---|---|
| `load()` 天数 | `day:0/-3/1.5/非数字` → HUD「第 -3 天 · undefined」、`#app` 挂 `season--1`、`Infinity` 睡一觉变 NaN 永不自愈 | 归一为 `Math.max(1, floor(Number))` |
| `load()` 金币/体力/等级 | 内存修好、磁盘还写 `"abc"` 的分裂 | 同类归一 |
| `load()` 地块元素 | `{}` 留下 `crop: undefined`（当前有守卫不崩，但归一漏一类） | 一并补成合法空地 |
| `world.js collectBarrel` | 桶里存已下架配方 id → `r.id` 抛错在 `splice` 之前 → 桶永久占位，每次点都报错 | 认不出配方就清桶并提示 |
| `core.js` 睡觉按钮 | 无防连点，一次双击推两天，作物/委托/体力全按天滚 | 同一次事件循环只算一次 |

---

## 四、结构性改进：读档与导入共用一套清洗

原来 `load()` 与 `applyImport()` 各写一套字段兼容，行为还不一致（`load()` 能修好的档，导入会失败）。现在抽成 `sanitizeLoadedState(s)`，两条通道共用。

附带行为变化，需要明确记录：

- **只把「什么都没有」的档当空档开新局**（`day`/`plots`/`world` 三者皆无）。原来缺 `plots` 就整档丢弃，现在走清洗尽量保住进度。
- **清洗会修掉脏字段而不是丢弃整档**。这是有意的：脏档里九成字段是好的，丢整档等于判死刑。

---

## 五、改动文件

| 文件 | 改动 |
|---|---|
| `js/core.js` | 新增 `sanitizeLoadedState()`；`load()` 与 `applyImport()` 改用它；`applyImport()` 的 `save()` 挪到最后；睡觉按钮防连点 |
| `js/world6.js` | `PlayerName` 新增 `clean()`，`get()` / `set()` 共用 |
| `js/world.js` | `collectBarrel` 未知配方守卫 |
| `js/data52.js` | 新增，只放 `DATA.FX52_VERSION` |
| `index.html` | 挂 `js/data52.js` |
| `test/_runall.sh` | 每套独立 `--user-data-dir`；单套超时 `SUITE_TIMEOUT`（默认 240s） |
| `test/regression51.js` | 历史层常量锁 `5.1.0`，当前版本一致性交给 `FX52` |
| `test/_pkgcheck38.js` | `asarVersion` 链首加 `FX52`；`fx51Version` 锁 5.1.0，新增 `fx52Version` |
| `test/_verify52.js` | 新增，本轮 11 项复现探针 |

**为什么直接改 `core.js` 而不是新增层**：`load()` 与 `applyImport()` 的内部流程无法用包装替掉（包装只能接管入口，改不了中段 `save()` 的位置），`PlayerName.get()` 包了会漏掉 56 个内部调用点。这三处属于核心路径，直接改并在报告里留档。

---

## 六、工具链修复（为什么这次值得单独说）

**问题**：`regression51` 单跑与全量跑都开始偶发挂住（>7 分钟不返回），日志只有 `Network service crashed` / `GPU process exited`。

**定位**：反复 SIGTERM 强杀 Electron 后，`%APPDATA%\stardew-pet-farm` 下的 GPU/Network 缓存处于坏状态，Electron 卡在启动阶段，`loadFile` 永不完成。

**修法**：
1. 每套回归用独立 `--user-data-dir`（顺带彻底隔离玩家真实存档 —— 原来所有套共用玩家 userData）
2. 单套超时 `SUITE_TIMEOUT`（默认 240s），超时标 `TIMEOUT` 继续跑，不让一套拖死整批

**结果**：`regression51` 独立跑 63/63 全绿、全量跑 63/63 全绿，未再挂住。

**注意**：`--user-data-dir` 指向 `${TMPDIR:-/tmp}`，Git Bash 下 `rm -rf` 会被 safe-delete 拦一次（输出 `SAFE_DELETE_INVALID_PATH` 警告），已加 `2>/dev/null || true` 压掉，不影响结果。

---

## 七、已知风险 / 边界

| 项 | 说明 |
|---|---|
| 基数与存档兼容 | 本轮未动 `ITEM_LIST` / `collectTotal` / `SCENES` 等任何硬断言表，老档不需要迁移动作 |
| `.broken` 仍无恢复入口 | 坏档备份写在 `petfarm_save_v5.broken`，但玩家没有界面入口取回（数据在，缺一个按钮）。本轮按"不做新功能"原则未加，已列入下轮 |
| 导入类型校验 | 现在靠 `sanitizeLoadedState()` 归一（day/coins/plots/notes 等），不是白名单式严格校验。目标是"导进来能玩"，不是"拒绝一切非预期档" |
| 深渊 `endRun` 幂等 | 规则层连调两次会重复发整层奖励，但 UI 层不可达（首结算即置 `a.battle=null`），按 P2 未改，避免动 FX5.0 已修的重入链 |
| 数值输入 `parseInt` 截断 | `1e9` 输入会被截成 1，属输入框行为（有 `max`），不会造成刷资源 |
| 无真机验证 | 本机无 adb / 模拟器，APK 只做静态签名与条目校验 |

---

## 八、产物

```
build-FX5.2/星洛谷狂想曲-FX5.2-安装包.exe   99,697,940 B
output/星洛谷狂想曲-FX5.2-Android.apk      13,148,860 B
```

APK 条目 239、`assets/www` 226、`versionCode 520`、`versionName 5.2.0`、五档 mipmap 齐全。
