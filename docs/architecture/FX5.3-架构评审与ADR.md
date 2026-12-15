# FX5.3 架构评审与技术可扩展性方案

| 项 | 内容 |
|---|---|
| 文档类型 | 架构评审 + 架构决策记录（ADR）+ 可扩展性方案 |
| 评审对象 | 《星洛谷狂想曲》Electron 桌宠，工程内增量层 FX53 / 主版本 5.2.0 |
| 评审人 | 程基岩（engineering-lead） |
| 证据基线 | 本机 `D:\WorkBuddy\farm-pet` 源码实读；生产层 `js/` 143 个脚本、`index.html`、`package.json`、`test/` 44 套回归与工具脚本、`mobile/verify.js`、`test/FX5.3-改动说明.md` |
| 方法 | 一手源码核对（文件路径 + 行号）+ 增量层实现反推约束；不改动任何游戏源文件 |
| 状态 | 方案待主理人/用户审批；本轮不含代码落地 |

> **阅读约定**：文中所有「证据」均为实读源码的 `文件:行号`，可逐条复查。主理人移交的技术债清单中，凡本轮未能逐条回溯的，均显式标注为「移交项 / 待 QA 定位」，不冒充已验证事实。

---

## 0. 执行摘要

这个项目的架构本质不是「模块化应用」，而是**一套用「只增不改」纪律维持的、按序号叠加的增量层堆栈**。47 个 data / 44 个 world / 45 个 ui / 39 个 style 表通过 `index.html` 顺序加载，靠 `wrapped` + `_fx<N>Wrapped` 标记串成一条继承链。这套纪律在 5.x 周期里是**有效的**——FX5.3 用纯新增四层、零改旧层、零碰硬断言的方式交付了回响挑战，44 套回归全绿。它的代价也很清楚：**每一层的接入成本不是常数，而是随层数线性增长的「手工同步税」**，且这笔税分散在至少 6 个互不知晓的文件里。

本轮评审的核心判断：

1. **不需要推倒重来，也不建议立即大重构。** 增量层纪律是可复用资产，FX53 已经把「独立结算链 + mod 注入」的范式跑通。
2. **最高优先级是「单一事实源缺失」**：没有统一层清单，导致挂载点、打包清单、移动校验、回归入口、产物校验各自手工维护，且 `_bumpver.js` 覆盖不到其中大部分。
3. **第二优先级是「包装链的隐式契约」**：`keep()` 继承 `_fx*` 标记、幂等守卫、`typeof` 守卫三条约定全靠人记住，漏一处就是历史回归红或静默失效。
4. **第三优先级是「版本一致性」**：`_pkgcheck38.js` 的浏览器内 `a(` 断言行不受 `_bumpver.js` 替换（后者只扫 `ok(` 行），其中 `fx52Version`/`asarVersion` 在 bump 后必红；`_artifacts40.js` 的 FILES/order 列表硬编码到 51 号层——FX53 的产物校验实际上是**盲区**。

给设计侧的答案：回响挑战独立结算链、遗物注入 mod **可以复用**，且复用成本很低；但复用有明确边界（不得触碰热路径、金币经济、八项硬断言表）。详见第 6 节。

---

## 1. 架构现状

### 1.1 物理分层与职责边界（实测）

| 层 | 实测文件数 | 代表文件 | 职责 | 明确禁止 |
|---|---:|---|---|---|
| **data** | 47（`js/data*.js`） | `data.js`、`data53.js` | 纯常量/配置/文案/配方表；`DATA.*` 命名空间 | 不读运行时状态、不做结算 |
| **world** | 44（`js/world*.js`） | `world.js`、`world50.js`、`world53.js` | 规则与结算；独立状态包 `w.fxN`；确定性 hash | 不直接操作 DOM |
| **ui** | 45（`js/ui*.js`） | `ui.js`、`ui53.js` | 渲染与 `UI.actions` 事件入口；`z:` 前缀按钮 | 不持有游戏状态（只读 `state`/`World`） |
| **style** | 39（根 `style*.css`） | `style.css`、`style53.css` | 静态排布 | 零禁用属性（无 `!important`/动画/透明度/`is-full`） |
| **core** | 1（`js/core.js`, 63 KB） | `core.js` | 状态、存档清洗、IO 调度、时钟、Hooks、渲染调度 | 承载全部横切关注点 |
| **entry** | 1（`js/boot.js`） | `boot.js` | 启动：读档 → `UI.renderWorld()`（`boot.js:11`） | — |

证据：`ls js/data*.js`=47、`js/world*.js`=44、`js/ui*.js`=45、`style*.css`=39；`package.json:25-71` 的 `build.files` 逐行登记了全部 CSS。

**边界的真实含义**：这不是编译期隔离，而是**约定隔离**。所有模块通过全局对象（`DATA`/`World`/`FXn`/`UIn`/`UI`/`state`）协作，跨模块访问一律 `typeof` 守卫。例如 `world53.js:10` 的 `D()`、`world53.js:11` 的 `W()`、`ui53.js:9-10` 的 `F()`/`U()`。

### 1.2 加载顺序（`index.html`）

```mermaid
flowchart LR
  subgraph CSS["样式：顺序覆盖（index.html:7-45）"]
    C1["style.css"] --> C2["style15…51.css"] --> C3["style53.css"]
  end
  subgraph JS["脚本：分组装载（index.html:417-559）"]
    direction TB
    D["data.js → data2 … data53<br/>（data53 在 core 前，:464）"] --> Core["core.js<br/>（:465）"]
    Core --> W["world.js → world53<br/>（:466-551）"]
    W --> U["ui.js → ui53<br/>（:475-558）"]
    U --> B["boot.js（:559）"]
  end
  CSS -.层叠.-> JS
```

关键观察（均为实证）：

- **JS 不是严格按编号加载**：`world28/29/30/31/32 → ui36 → world33 → ui37 → world34 …`（`index.html:528-540`），说明挂载顺序由**依赖**决定而非由数字决定，不能用「按文件名排序」自动生成。
- **data 全部在 core 之前**（`data53.js` 在 `:464`，`core.js` 在 `:465`），因为 `sanitizeLoadedState()` 直接依赖 `DATA`（`core.js:159`、`core.js:166`）。
- **ui 在 boot 之前**，且新层 `ui53.js` 在 `:558`，紧贴 `boot.js`。
- **版本号仍写死 FX5.2**（`index.html:54`、`index.html:206`），但 53 号层已挂载——印证 FX5.3「已接入、未 bump、未打包」（`test/FX5.3-改动说明.md:3-4`）。

### 1.3 包装链机制

```mermaid
flowchart TB
  A["原始函数<br/>FX22.mod / UI.renderScene / World.migrateWorld"] --> B["第 N 层包装<br/>prev = A.mod"]
  B --> C["wrapped() { … prev.apply(...) … }"]
  C --> D["keep(wrapped, prev)<br/>复制全部 _fx* 标记"]
  D --> E["wrapped._fxNWrapped = true<br/>幂等守卫，防重复包装"]
  E --> F["FXN.mod = wrapped"]
  F --> G["第 N+1 层再包<br/>继承链继续"]
```

三条**隐式契约**（源码中反复出现，但无强制机制）：

1. **标记继承**：`keep(dst, src)` 只复制以 `_fx` 开头的键（`world53.js:49-53`、`ui53.js:14-18`）。漏掉 `keep()` → 历史标记丢失 → `_pkgcheck38.js:143-145/202-203` 等断言直接红。
2. **幂等守卫**：`if (A.mod._fx53Wrapped) return false`（`world53.js:134`），否则重复 `init()` 会形成套娃并重复结算。
3. **异常隔离**：每处包装都用 `try/catch` 包住新旧逻辑（`world53.js:137-153`、`ui53.js:115-116`），保证增量层坏了也不拖垮主链。

**FX53 的完整包装范式**（可直接作为模板）：

| 环节 | 实现 | 证据 |
|---|---|---|
| 全局导出 | `globalThis.FX53 = FX53` | `world53.js:208` |
| 跨模块守卫 | `typeof DATA/World/FX22/FX33 !== 'undefined'` | `world53.js:10-11,120,133` |
| 独立状态包 | `w.fx53{ring,best,relics,mode,bet,settled,day,…}` 逐字段归一 | `world53.js:33-47` |
| 确定性随机 | FNV-1a + 两次雪崩，`/4294967296` 归一 | `world53.js:22-31` |
| 冷路径包装 | `patchMod()` 包 `FX22.mod` | `world53.js:132-160` |
| 结算包装 | `patchFinishHook()` 包 `FX22.finishHook`，原链照跑后补发奖励 | `world53.js:164-181` |
| 结算幂等 | `f.settled` 一局一次；失败清 `mode` 不留悬挂态 | `world53.js:85-91` |
| 资源出口隔离 | 结晶走 `FX33.crystalAdd`；金币恒 0 | `data53.js:12`、`world53.js:118-123` |
| 硬表隔离 | 遗物为 `DATA.FX53_RELICS` 独立常量，不 push 进 `ABYSS_RELICS` | `data53.js:20-28` |
| UI 隔离 | 按钮 `data-id="z:…"`，运行时插节点不改 HTML | `ui53.js:19-22,91-107` |
| 初始化降级 | `init()` 逐项 `try/catch`，结果写 `_init` 供断言 | `world53.js:199-205` |

### 1.4 存档、时钟与 IO

- **存档**：`SAVE_KEY='petfarm_save_v5'` 保持不变（`core.js:9`），读入经 `sanitizeLoadedState()` 单一入口清洗，`World.migrateWorld()` 升到 `state.v=6`（`core.js:131-159`）。坏档另存 `SAVE_KEY+'.broken'`（`core.js:119-124`），FX53 新增「找回坏档」入口（`world53.js:183-197`、`ui53.js:91-107`）。
- **IO 安全闸**：`save()` 先比对 `_lastSaved` 再写盘（`core.js:102-112`）；`saveSoon()` 600 ms 防抖（`core.js:113-117`）。这意味着**任何触发渲染的测试都必须在隔离档 + no-op 写盘下跑**，否则 600 ms 后污染真实存档。
- **时钟多轨**（比「两套」更准确，实为三套基准）：
  | 基准 | 定义 | 使用方 |
  |---|---|---|
  | 真实日历日 | `todayStr()`（`core.js:93-95`） | 世界日常、宠物、地图、赌场（`world2/5/6/8…` 数十处） |
  | 游戏内日 key | `Diva.dayKey()`（`world7.js:97`） | 歌姬相处（`world12.js:103-106`）、聊天去重（`ui6.js:262`） |
  | 游戏内整数天 | `state.day` | 天数显示、`dayKeyNow()`（`core.js:1025`）、FX53 每日一环（`world53.js:13,76`） |

### 1.5 架构现状图（逻辑视图）

```mermaid
flowchart TB
  subgraph L4["入口 / 调度"]
    BOOT["boot.js"] --> CORE["core.js<br/>state · 存档 · Hooks · 时钟 · saveSoon"]
  end
  subgraph L3["UI 层（45）"]
    UI["UI.renderWorld / renderScene / prepCard<br/>UI.actions[z:*]"]
  end
  subgraph L2["World 层（44）"]
    W["World.migrateWorld / sceneUnlocked<br/>FXn 规则与独立状态包 w.fxN"]
  end
  subgraph L1["Data 层（47）"]
    D["DATA.* 常量表 / 配置 / 文案"]
  end
  subgraph L0["Style（39）"]
    S["style.css → style53.css"]
  end
  CORE -->|调度| UI
  UI -->|读状态/调规则| W
  W -->|读配置| D
  S -.层叠.-> UI
  CORE -->|清洗| W
  BOOT --> CORE
  W -.包装链.-> W
  UI -.包装链.-> UI
```

---

## 2. 可扩展性瓶颈诊断

按对「每版接入成本」的影响排序，共 8 条。每条给出**证据 → 机理 → 影响**。

### B1（S1）无统一层注册清单，挂载点分散且互不知晓
- **证据**：新增 FX53 需手工改 `index.html`（4 处）、`package.json`（1 处）、`mobile/verify.js`（6 条断言）、`test/_runall.sh`（SUITES +1），见 `test/FX5.3-改动说明.md:18-28`；而 `package.json` 的 `build.files` 对 JS 用通配 `js/**/*`（`:66`）、对 CSS 必须逐行登记（`:27-65`），两者规则不一致。
- **机理**：没有单一事实源声明「第 N 层有哪些文件、挂在哪、依赖谁、验什么」。每个消费方各存一份副本。
- **影响**：漏挂一层 → 该层静默不生效（无报错）；漏登记 CSS → 打包后样式丢失；漏加 SUITES → 该版回归根本没跑却显示全绿。

### B2（S1）包装链靠人记规则，无任何强制
- **证据**：`keep()` 实现在 `world53.js:49-53` 与 `ui53.js:14-18` 各抄一份；`_fxNWrapped` 守卫逐层手写（`world53.js:134,166`、`ui53.js:111,126,152`）；`_pkgcheck38.js:82,101-104,125-127,143-145,153-155,202-203` 用大量断言事后兜底。
- **机理**：「继承标记 / 幂等 / try-catch / typeof 守卫」是约定，不是框架。新工程师写第 54 层时没有任何机制阻止他漏 `keep()`。
- **影响**：历史回归红（可发现）或包装静默失效（难发现，最危险）。

### B3（S1）热路径是禁区，但禁区没有机器可读的名单
- **证据**：`FX29.rollDay`、`FX14.endRun`（`ui14.js:427` 已有包装）、`UI.renderWorld`（`ui.js:105`，被 `_fx40/_fx44/_fx45` 多层包装，见 `_pkgcheck38.js:202-203`）都是高频重入点；`_pkgcheck38.js:90` 专门断言 `!FX29.rollDay._fx41Wrapped`——说明历史上确实有人试图包它。FX53 明确声明「只包冷/中频路径，不碰 FX29.rollDay 重入链」（`world53.js:3`）。
- **机理**：热路径被 `Hooks.on('render', …)`（`ui.js:65`）和计时器反复触发；包装它容易导致死循环或一天结算多次。
- **影响**：踩中即「重复发资源」或「卡死」，属于数据性事故而非 UI bug。

### B4（S2）测试隔离成本高，且隔离失效会污染真实存档
- **证据**：`saveSoon()` 600 ms 防抖（`core.js:113-117`）；`_runall.sh:9-16` 必须为每套分配独立 `userDataDir` 并设 240 s 超时，注释明记「历史 regression51 偶发卡在启动」；FX53 采用 Electron 隔离假档 + 47 项断言（`test/FX5.3-改动说明.md:50`）。
- **机理**：渲染即触发 `saveSoon()`；测试若未置 no-op，600 ms 后写盘到 `%APPDATA%\stardew-pet-farm`。
- **影响**：测试结果不可复现；最坏情况损坏玩家真实存档。

### B5（S1）版本连锁工具覆盖不完整，浏览器内断言行绕过 bump
- **证据**：`_bumpver.js:3-6` 自述只改 package.json / package-lock / index.html 两处 / ui12.js 两处 / 测试断言行；**不覆盖** Manifest、`build-apk.sh`、`mobile/verify.js`、`_pkgcheck38.js`、`_artifacts40.js`、`_runall.sh`。发布侧 dry-run 实证推翻了「`:223`/`:228` 写死必红」的早期判断：这两处是 `ok(` 行（`pkgVersion` / `pkgNsisName`），不含 `FX\d+_VERSION` / `FX\d+\.version` 模式，`_bumpver.js:65` 的例外规则不命中，替换会覆盖到，**不会红**（自检命令：`sed -n '120,124p;222,230p' test/_pkgcheck38.js`）。真正 bump 后必红的是另外两处：`:122` 的 `a('fx52Version', DATA.FX52_VERSION === '${VER}', …)`——`${VER}` 是模板变量会跟到新版本号，而 `DATA.FX52_VERSION` 是历史层常量被 `_bumpver.js:65` 显式跳过，两者错配；`:35` 的 `asarVersion` `||` 链首没补 `FX53_VERSION`，新版本解析取不到 5.3.0，且该链每版增长一项。这两处都是浏览器内 `executeJavaScript` 模板里的 `a(` 行，不在 `_bumpver.js:64` 的 `ok(` 扫描范围内。
- **影响**：版本 bump 后必须人肉记住至少 6 处；漏一处出现「源码新、产物旧」的静默错配。

### B6（S1）双端产物校验列表硬编码，FX53 处于校验盲区
- **证据**：`_artifacts40.js:30-41` 的 `FILES` 列到 `data51/world51/ui51/style51`；`:55-66` 的 `indexNN` groups 到 51；`:68-95` 的 `order51…order45` 逐条写死；`:99-103` 的 `filesStyleNN` 到 51。**没有一项包含 53**。相较之下 `_pkgcheck38.js:12,14` 已从 package.json 推导 `VER` 与 `build-FX<VER>` 目录（注释明记「写死 build-FX4.3 会静默校验上一版」），是正确做法但未推广。
- **影响**：FX53 即使打包，字节级核对也不会发现它漏进 asar / APK；双端一致性无门禁。

### B7（S2）确定性随机是增量层约定，历史层存量未清
- **证据**：实测 `Math.random` 分布在 **31 个生产文件**（`core.js` 22 处、`world6.js` 30、`world7.js` 25、`world2.js` 17、`world15.js` 9、`world16.js` 17…）。新增层用 FNV+雪崩（`world53.js:22-31`），且 `world53.js:22` 注释明确「禁 Math.random」。
- **修正主理人描述**：不是全局「禁 Math.random」，而是**新层禁用、旧层存量保留**。
- **影响**：涉及旧层随机的回归无法完全确定性复现；新增玩法若误用 `Math.random` 会与既有回放/断言基线冲突。

### B8（S2）八项硬断言表是事实上的 schema，扩展只能绕开
- **证据**：`_fx53_probe.js:24-31` 锁定 `SCENES=25 / NPCS=20 / PERSONA_TOTAL=28 / ITEMS=383 / ITEM_LIST=383 / collectTotal=294 / DIVAS=8 / divaEvents=35`。FX53 的应对是「独立常量、不进硬表」（`data53.js:20-28`）。
- **机理**：硬断言表用「锁规模」代替「锁内容」，成本低但使任何合法扩表都变成红项。
- **影响**：设计侧想扩充图鉴/NPC/角色时，工程侧第一反应是「会红」，而非评估内容合理性——约束反过来影响设计决策。

> **移交项（本轮未逐条回溯源码，需 QA 侧定位）**：主理人清单中的经济留档 8 项——做空无到期、离线补算欠结算、frozen 单标量、挂单价口径、isBoss off-by-one、每日 8 层口径、RNG 中断不恢复、战斗内部随机。本轮仅抽查到 `world50.js:299-343` 的 `frozenShares[sym]` 与 `:376-390` 的 `shorts` 逻辑，确认这些债务确实位于结算链上。**架构层面的判断是：这 8 项的共性是「结算口径不一致」，应在 ADR-002 中用隔离策略处理，而非在本轮逐条修复。**

---

## 3. 架构决策记录（ADR）

### ADR-001：引入统一层注册清单（Layer Manifest）

- **Status**：Proposed（待审批）
- **Context**：B1/B5/B6 的根因是同一份「层信息」被复制进 6 个文件。FX53 接入要改 4 处、bump 要再改 6 处，且 `_pkgcheck38.js` 有 `a(` 断言行（`:35`/`:122`）绕过 bump 工具，升级后必红。层数已到 53，线性增长不可持续。
- **Decision**：新增 `docs/architecture/layers.manifest.json` 作为**唯一事实源**，逐层声明：
  ```jsonc
  {
    "schema": 1,
    "layers": [{
      "num": 53, "tag": "FX5.3", "kind": "content",
      "files": { "data": "js/data53.js", "world": "js/world53.js", "ui": "js/ui53.js", "style": "style53.css" },
      "mount": { "dataBefore": "js/core.js", "worldAfter": "js/world51.js", "uiBefore": "js/boot.js", "styleLast": true },
      "wraps": ["FX22.mod", "FX22.finishHook", "UI22.prepCard"],
      "hotPathsTouched": [],
      "hardTablesTouched": [],
      "suites": ["regression53"],
      "coinGain": 0
    }]
  }
  ```
  所有消费方（index.html 挂载段、build.files 的 style 段、mobile/verify.js、_runall.sh、_artifacts40.js）改为**从 manifest 生成**，而不是反过来从文件反推。生成物用显式标记包裹（如 `<!-- LAYERS:BEGIN -->` / `<!-- LAYERS:END -->`），生成器只改标记区间。
- **Consequences**
  - 正：新增一层从「改 6 处」降为「改 1 个 manifest + 跑 1 条生成命令」；漏挂/漏登记在结构上不可能发生；`hotPathsTouched`/`hardTablesTouched` 成为机器可读的红线。
  - 负：引入构建期依赖（Node 脚本）；历史 53 层需一次性回填 manifest（估计 1 人日）；生成物被手改会被下次生成覆盖，需文档警示。
- **Alternatives**
  - *维持手工 + 清单文档*：成本最低，但清单会腐烂，无法防漏。拒绝。
  - *改成 ES Module + 打包器*：根治加载顺序问题，但要改 143 个文件的全局符号假设，风险与 FX53「不碰旧层」纪律冲突。本周期拒绝，列为长期选项。

---

### ADR-002：经济债务采用「隔离冻结」而非「就地修复」

- **Context**：8 项经济债务都位于结算重入链上（做空、离线补算、frozen、挂单价、isBoss、每日层口径、RNG 中断、战斗内随机）。这些链被 `_pkgcheck38.js` 的包装标记断言与多版回归锁定。就地修复任一处，都极可能同时改变历史回归基线与存档语义。
- **Decision**：
  1. **冻结旧链**：8 项债务逐条登记为 `economy-debt.json`，标记「现象 / 影响金额上限 / 触发条件 / 关联测试」，不改代码。
  2. **新玩法走旁链**：新增经济相关玩法一律复用 FX53 范式——独立状态包、独立资源出口、金币产出恒 0（`data53.js:12`）、结算幂等（`/world53.js:85-91`）。
  3. **确需修正时走 ADR 单条审批**：一次只动一项，附前后回归对照与存档迁移方案。
- **Consequences**
  - 正：保住 44 套回归与硬断言基线；新玩法不必等待债务清理；风险被限定在「已知且已登记」的 8 项。
  - 负：债务不会自动消失；需要纪律防止「旁链」变成第二套经济系统。必须要求旁链只发非金币资源或经 `FX33` 统一出口。
- **Alternatives**
  - *全面重构经济层*：一次性消除债务，但触及重入链 + 存档兼容 + 全部历史断言，失败成本高。拒绝。
  - *完全无视*：新玩法直接复用 `FX22.finishHook` 金币账，会重演 FX5.0 质量门报告留下的接缝（`test/FX5.3-改动说明.md:8-10`）。拒绝。

---

### ADR-003：以「层脚手架 + 单命令门禁」降低接入成本

- **Context**：即便有 manifest，人写四层骨架仍会重复犯同类错误（漏 `keep`、漏幂等守卫、按钮忘加 `z:`、误用 `Math.random`、碰硬表）。FX53 花了 47 项回归才把这些兜住。
- **Decision**：提供两个工具与一套约定：
  - `tools/new-layer.js <N> <标题>`：生成 data/world/ui/style 四层骨架，模板内置 `globalThis.FXn` 导出、`typeof` 守卫、`keep()`、`_fxNWrapped`、`try/catch`、`z:` 前缀按钮、FNV hash（**不含 `Math.random`**）、`_init` 结果对象；同时生成探针与回归骨架。
  - `npm run gate:layers`：一条命令串起 ① manifest↔挂载点一致性 ② 八项硬断言零变动 ③ CSS 禁用属性扫描 ④ `_fx53_probe` 类静态探针 ⑤ `_runall.sh` 全量回归。
  - **约定**：`hotPathsTouched` 非空必须附重入分析；`hardTablesTouched` 非空必须走设计侧变更单；任何层不得直接写 `localStorage[SAVE_KEY]`（统一走 `core.js` 入口）。
- **Consequences**
  - 正：新层从「照抄上一层再改」变为「填空」；常见错误在生成时消除；门禁失败原因可定位到具体约定。
  - 负：模板若落后于架构演进，会批量复制错误，需随 ADR 同步维护模板。
- **Alternatives**
  - *仅写文档规范*：FX53 已有详细注释仍靠人记，证明文档不足。拒绝作为唯一手段。
  - *引入 TypeScript 改造*：能静态防错，但 143 个全局脚本迁移成本远超本周期收益。长期评估。

---

### ADR-004（补充）：版本单一事实源，消除校验脚本内写死值

- **Status**：Proposed（与 ADR-001 强耦合）
- **Context**：`_bumpver.js:3-6` 覆盖面有限，且只扫 `ok(` 行（`:64`），`_pkgcheck38.js` 的浏览器内 `a(` 断言绕过它：`:122` 的 `DATA.FX52_VERSION === '${VER}'`（历史层常量被 `:65` 跳过，模板变量却跟到新版本）与 `:35` 的 `asarVersion` `||` 链（链首未补 `FX53_VERSION`）在 bump 后必红。注意 `:223`/`:228` 是 `ok(` 行、会被正确替换，**不是故障源**（dry-run 自检：`sed -n '120,124p;222,230p' test/_pkgcheck38.js`）。`_artifacts40.js:30-95` 则硬编码到 51 层。版本 bump 后「源码新、产物旧」只能靠人眼发现。
- **Decision**：`package.json.version` 为唯一版本源；`tag = 'FX' + version.major + '.' + version.minor` 推导（沿用 `_artifacts40.js:13-18` 的正确做法）；所有校验脚本的期望版本改为**运行时推导**：`_pkgcheck38.js:35` 的 `FXn_VERSION` OR 链改为遍历 manifest 断言「当前 tag 对应的 DATA.FXn_VERSION === VER」，`:122` 的 `fx52Version` 固定断言改为「当前 tag 对应的历史层常量」动态取值（或随 manifest 生成），从而消除 `a(` 行与 bump 的口径错配。
- **Consequences**
  - 正：bump 只需改一处；校验脚本不再随版本腐化；FX53 类「已接入未打包」状态可被显式检测（`DATA.FX53_VERSION` 存在但 `VER` 仍 5.2.0）。
  - 负：需改动 4 个工具脚本，改完必须跑一次完整打包门禁验证。
- **Alternatives**
  - *扩充 `_bumpver.js` 的替换规则*：治标，仍会在新脚本出现时再次遗漏。拒绝作为主方案。

---

## 4. 落地效率优化方案（不破坏硬断言）

**总原则：生成器只写「标记区间」，硬断言基线只读不写。**

| 环节 | 现状成本 | 优化工具/约定 | 硬断言保护 |
|---|---|---|---|
| 层挂载 | 手改 `index.html` 4 处 | manifest → `tools/gen-mounts.js` 生成 `LAYERS:BEGIN/END` 区间 | 生成器不触碰区间外任何行 |
| 打包清单 | 手加 `build.files` 的 CSS 行 | 同一生成器输出 CSS 段 | 仅生成 `style<n>.css` 字面量，不改 `js/**/*` 通配 |
| 移动校验 | 手加 6 条静态断言 | 从 manifest 的 `files`/`mount` 字段生成结构断言 | 断言模板固定，不含规模数字 |
| 回归入口 | 手改 `test/_runall.sh` SUITES | 生成器按 `suites` 字段重写 SUITES 一行 | 只重写该行 |
| 产物校验 | 手加 FILES/groups/order | 生成器从 manifest 生成 `_artifacts40.js` 的数据段 | 生成后与基线 diff，确认 8 项数字未变 |
| 版本 bump | 人肉同步 6 处 | ADR-004 单一版本源 + `_bumpver.js` 保留历史常量例外 | 历史 `FXn_VERSION` 由 bump 显式跳过（`_bumpver.js:65`） |
| 新层骨架 | 复制上一层 | `tools/new-layer.js` 模板 | 模板内置「禁改硬表」注释与 `hotPathsTouched` 字段 |
| 门禁 | 多条命令分别跑 | `npm run gate:layers` 一条命令 | 八项硬断言在门禁最前置执行，红则立即停 |

**建议分阶段落地**（每阶段独立可回滚）：

- **P0（只读记账，零风险）**：建 `layers.manifest.json` 回填现有 53 层；建 `economy-debt.json` 登记 8 项。不改任何生产文件与工具。
- **P1（生成挂载）**：引入 `gen-mounts.js`，先只生成 `index.html` 标记区间与 `package.json` CSS 段，人工 diff 确认与现状字节一致后再启用。
- **P2（生成断言）**：接入 verify / runall / artifacts 三段生成器；此时 FX53 自动进入产物校验，消除 B6 盲区。
- **P3（脚手架 + 门禁）**：`new-layer.js` + `gate:layers`；版本单一源改造。

**验收口径**：每阶段完成后，`_fx53_probe.js` 的八项数字、`_pkgcheck38.js` 的包装标记断言、44 套回归必须全绿；任一红项即为该阶段失败，不得带病进入下一阶段。

---

## 5. 风险清单（按严重度）

| # | 风险 | 严重度 | 证据 | 触发条件 | 缓解 | 验证 |
|---|---|---|---|---|---|---|
| R1 | 包装重入链：热路径被包 → 死循环 / 重复结算 | **S1** | `ui.js:65` Hooks 触发渲染；`ui14.js:427` 已包 `endRun`；`_pkgcheck38.js:90` 专门断言 rollDay 未被包 | 新层包装 `FX29.rollDay`/`FX14.endRun`/`UI.renderWorld` | manifest 的 `hotPathsTouched` 非空强制重入分析；FX53 范式只包冷/中频钩子 | `_pkgcheck38.js` 标记断言 + 全量回归 |
| R2 | 存档兼容：`state.v=6` 迁移引入字段污染或坏档覆盖 | **S1** | `core.js:131-159` 单点清洗；`core.js:119-124` 坏档另存；`World.migrateWorld._fx49Wrapped`（`_pkgcheck38.js:155`） | 新层写 `w.fxN` 未走 `ensure()` 归一；绕过 `SAVE_KEY` 直接写盘 | 强制 `ensure()` 逐字段归一；新层不得直接写 `localStorage` | 迁移测试 + 坏档取回回归（FX53 已覆盖） |
| R3 | 包装标记丢失：漏 `keep()` → 历史回归红 / 静默失效 | **S1** | `world53.js:49-53`、`ui53.js:14-18`；`_pkgcheck38.js:82,101-104,125-127,143-145,202-203` | 新层包装时复制实现但漏 `keep` | 脚手架模板内置 `keep()`；门禁扫描包装函数是否含标记复制 | 包装标记断言（已有） |
| R4 | 双端版本一致性：源码新、产物旧 | **S1** | `_pkgcheck38.js:35/:122` 的 `a(` 断言绕过 bump、bump 后必红（`:223/:228` 为 `ok(` 行可被替换，非故障源）；`_artifacts40.js:30-95` 停在 51 层 | bump 后漏改任一手工点；FX53 打包后无校验 | ADR-004 单一版本源；生成器覆盖 artifacts 数据段 | `gate:layers` + 双端字节级核对 |
| R5 | 测试隔离失效污染真实存档 | **S2** | `core.js:113-117` 600 ms 写盘；`_runall.sh:9-16` 独立 userData | 新回归未置 no-op 或未隔离 userData | 回归模板内置隔离档 + no-op saveSoon | 单套独立 `userDataDir` + 240 s 超时 |
| R6 | 硬断言表被意外触碰 | **S2** | `_fx53_probe.js:24-31` 八项数字 | 设计侧要求扩充 SCENES/NPCS/ITEMS 等 | `hardTablesTouched` 声明 + 门禁前置断言 | 八项数字 diff |
| R7 | 确定性破坏：新层误用 `Math.random` | **S2** | 31 个历史文件存量；`world53.js:22-31` 新层用 FNV | 复制旧层代码到新层 | 模板不含 `Math.random`；门禁扫描新层文件 | 静态扫描 |
| R8 | 经济旁链发散：多套发资源出口 | **S2** | FX53 走 `FX33.crystalAdd`；`world50.js:299-390` 旧经济链 | 新玩法自建发币/发结晶逻辑 | ADR-002 要求统一出口、金币恒 0 | 结算幂等 + 经济回归 |
| R9 | APK 无真机验证（历史遗留） | **S3** | `test/FX5.3-改动说明.md:62` | 发布移动版 | 保持标注，列入发布检查单 | 字节级核对仅保证一致，不保证运行 |

---

## 6. 对设计侧新增玩法的技术可行性评估

### 6.1 回响挑战「独立结算链」——**可复用，范式已验证**

FX53 本身就是这个模式的完整实现，且已通过 47 项回归（`test/FX5.3-改动说明.md:50`）。复用前提：

| 前提 | 源码依据 | 不满足时的后果 |
|---|---|---|
| 有可包装的冷/中频钩子 | `FX22.finishHook`（`world53.js:164`） | 无钩子则必须改旧层，破坏「只增不改」 |
| 有独立状态包且可逐字段归一 | `w.fx53` + `ensure()`（`world53.js:33-47`） | 坏档/旧档进入时抛错 |
| 有独立资源出口 | `FX33.crystalAdd`（`world53.js:118-123`） | 混入旧金币账，牵动经济债务 |
| 结算幂等标志 | `f.settled`（`world53.js:85-91`） | 一局多次结算、重复发奖 |
| 不碰热路径 | `world53.js:3` 明示 | 重入死循环 / 重复结算 |

**结论**：只要新玩法能挂在某个 `FXn` 钩子上、只发非金币资源、每天/每局可幂等判定，就能复制该范式。**估算接入成本：1 名工程师约 0.5–1 人日（含四层 + 探针 + 回归）**，在脚手架落地后可降至 0.5 人日以内。

### 6.2 遗物注入 mod——**可复用，但需先固化字段契约**

FX53 的做法是：数据层用 `mod:{nodes,hpMul,dmgMul,healMul,crystalBonus,eventMul}` 声明效果（`data53.js:22-39`），规则层 `patchMod()` 在 `FX22.mod()` 返回值上叠加（`world53.js:132-160`）：

- 数值字段相乘（`hpMul/dmgMul/healMul`）；
- `nodes` 特殊处理为加法（`:145`）；
- `crystalBonus` 在 mod 阶段跳过、在结算阶段单独加（`:144`、`:104`）；
- 全部效果仅在 `f.mode` 为真时生效（`:140`），不污染主线。

**风险**：字段语义分散在「数据层注释 + 规则层 `apply()`」两处，新设计若发明新字段（如 `critMul`），`apply()` 默认会把它当**乘法**处理（`:146`），可能造成与设计意图相反的强度。

**建议**：把 mod 字段契约固化为 `docs/architecture/mod-fields.md`（数值字段清单 + 加法/乘法归类 + 允许范围 + 单位），并在 `apply()` 中对未知字段改为**忽略并告警**，而非默认乘法。这是 P1 阶段可顺带完成的小改动，不涉及硬断言表。

### 6.3 通用化建议：沉淀 EchoHarness 模板

把 FX53 的「独立状态 + 独立结算 + mod 注入 + 幂等守卫」抽成 `tools/templates/echo-harness/`，新玩法只需填：

1. 状态包名与字段（对应 `w.fx53`）；
2. 钩子名（对应 `FX22.finishHook`）；
3. 资源出口与是否产金币（默认 0）；
4. mod 字段（从契约表选取）；
5. 解锁条件（只读历史痕迹，不改 `a.cleared`——`world53.js:55-64`）。

### 6.4 明确不建议复用的场景

| 场景 | 原因 |
|---|---|
| 需要修改 `SCENES/NPCS/ITEMS/DIVAS` 等八项硬表 | 直接红 `_fx53_probe.js:24-31`；须走设计侧变更单 + 基线更新审批 |
| 需要产金币或改金币口径 | 牵动 8 项经济债务与重入链，须走 ADR-002 单条审批 |
| 需要包 `FX29.rollDay` / `FX14.endRun` / `UI.renderWorld` | 重入风险，须附专门分析且默认拒绝 |
| 需要跨天累计但用 `todayStr()` | 与游戏内 `state.day` 口径不一致；应与 FX53 统一用 `state.day`（`world53.js:13`） |

---

## 7. 结论与待审批项

**结论**：FX5.3 的增量层架构是健康的、可继续沿用的；当前问题不是「架构错了」，而是「纪律依赖人而非工具」。优先补单一事实源与生成门禁，而不是重构分层。

**待用户/主理人审批**：

1. 是否批准 ADR-001 引入 `layers.manifest.json` 并进入 P0/P1 落地；
2. 是否批准 ADR-002 将 8 项经济债务冻结登记、暂不修复；
3. 是否批准 ADR-004 改造 `_pkgcheck38.js:35/:122` 的浏览器内 `a(` 版本断言（`:223/:228` 无需改，bump 已覆盖；需重新打包验证）；
4. 是否将「mod 字段契约文档 + 未知字段忽略告警」纳入 P1；
5. FX5.3 正式发布前，是否按 `test/FX5.3-改动说明.md:60` 完成版本 bump 到 5.3.0 与双端重建（本轮**未执行任何版本或产物改动**）。

**下一轮建议**：T3（QA）可基于本清单 R1/R3/R5 设计「包装链继承回归」与「测试隔离检查表」；T4（发布）可基于第 4 节 P0–P3 与 R4 排期版本连锁治理。

---

## 附录 A：证据索引（关键文件:行号）

| 主题 | 位置 |
|---|---|
| 层规模 47/44/45/39 | `js/data*.js`、`js/world*.js`、`js/ui*.js`、`style*.css` 实测 |
| 加载顺序 | `index.html:7-45`（CSS）、`:417-559`（JS） |
| 版本仍 5.2.0 | `index.html:54,206`；`package.json:3,98` |
| build.files CSS 逐行 / JS 通配 | `package.json:27-65` / `:66` |
| FX5.3 改动面与未打包 | `test/FX5.3-改动说明.md:3-4,18-28,60` |
| FX53 数据/规则/UI | `js/data53.js:9-39`；`js/world53.js:9-209`；`js/ui53.js:8-170` |
| 包装 keep / 幂等 | `world53.js:49-53,134,166`；`ui53.js:14-18,111,126` |
| 硬断言八项 | `test/_fx53_probe.js:24-31` |
| bump 覆盖不足 | `test/_bumpver.js:3-6,55-73` |
| 回归 44 套 / 隔离 | `test/_runall.sh:4,9-16` |
| bump 后必红的浏览器内断言 / OR 链 | `test/_pkgcheck38.js:35,122`（`:223/:228` 为 `ok(` 行，bump 可正确覆盖） |
| 产物校验停在 51 层 | `test/_artifacts40.js:30-41,55-95,99-103` |
| 存档 / 迁移 / 坏档 | `js/core.js:9,102-124,131-159` |
| 三套时钟 | `core.js:93-95,1025`；`world7.js:97`；`world12.js:103-106` |
| Math.random 存量 | 31 个生产文件（count 实测） |
| 热路径 | `ui.js:65,105`；`ui14.js:427`；`_pkgcheck38.js:90,202-203` |
| 经济债务抽查 | `world50.js:299-343`（frozenShares）、`:376-390`（shorts） |
