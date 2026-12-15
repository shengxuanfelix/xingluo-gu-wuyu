# 《星洛谷狂想曲》FX5.1 上线前 · 输入与安全审计报告

- 审计对象：`D:\WorkBuddy\farm-pet`，version 5.1.0 / FX5.1（Electron 33.2.0，`contextIsolation:false`、`nodeIntegration:false`）
- 审计方式：**只读**。未修改 `js/`、`index.html`、`style*.css`、`package.json`、`test/regression*.js`。
- 探针：`test/_ix_*.js`，每个用例独立 `partition`（`ix1`…`ixB`），用例前 `session.clearStorageData({storages:['localstorage']})`，`480×720 useContentSize show:false`，`loadFile(index.html)`，等 2200ms 后 `executeJavaScript`，全部 `.catch(e=>'ERR:'+e.message)`，并挂 170s 硬超时。**收尾已删除全部探针与日志。**
- 判定口径：P0 = 任意脚本执行 / 掉档 / 白屏；P1 = 功能不可用或可刷资源；P2 = 显示或体验异常。

---

## 一、结论（按严重度排序）

### [P0] 导入存档 · `notes` 数组含 null — 提示「导入失败，已保留原存档」，但磁盘存档已被覆盖；强杀后重启 → 掉档 + 启动中断

- 入口：`applyImport()`（`js/core.js:1229`），存档槽 `petfarm_save_v5`
- 载荷：`{"v":6,"coins":1,"day":200,"plots":[{}],"notes":[null],"todos":[],"world":{}}`（合法 JSON，仅把 notes 的一个元素写成 null）
- 实测（探针 `_ix_12`，先造出「玩家真实进度」再导入）：

```
步骤1 玩家真实进度已存盘 {"mem":{"day":30,"coins":777},"disk":{"day":30,"coins":777}}
步骤2 导入坏档（内存回滚，磁盘被写）
      {"mem":{"day":30,"coins":777,"notes":0},
       "disk":{"day":200,"coins":1,"notes":"[null]"}}
步骤3 重启后 {"diskDay":200,"memDay":200,"memCoins":1,
              "tabBefore":"page","tabClick":"page hidden",
              "saveTimer":"null","canOpenSettings":"sheet hidden"}
控制台 ["Uncaught TypeError: Cannot read properties of null (reading 'pinned')"]
```

- 成因链：
  1. `js/core.js:1255` 先 `save()`，`js/core.js:1257` 才 `renderNotes()`；
  2. `renderNotes()` 对 `null` 取 `n.pinned` 抛错（`js/core.js:1038` 起），进入 `catch`；
  3. `catch`（`js/core.js:1260`）只把**内存** `state` 回滚到 `backup`，**磁盘没回滚**，却仍弹 `'❌ 导入失败，已保留原存档'`（`js/core.js:1262`）；
  4. 此后只要进程被强杀/断电（没走到 `beforeunload` 的 `save()`，`js/core.js:1539`），下次启动就读进这份坏档，第 30 天 / 777 金币的玩家原档消失，且不产生 `.broken` 备份。
- 稳定复现：**是，3/3**（另见 `_ix_7` E1：导入后 `mem.day=1 / disk.day=3` 的内存-磁盘分裂）。

### [P0] 导入存档 · `day` 任意字符串 — 裸拼接进 innerHTML，执行任意脚本；写盘且重启后仍在

- 载荷：`day: "<img src=x onerror=window.__XSS=2>"`
- 实测（探针 `_ix_5`）：

```
== day 导入→进村镇 ==
afterImport {"dayType":"string","day":"<img src=x onerror=window.__XSS=2>",
             "xss":2,"lsHasPayload":true}
afterGo     {"xss":2,"imgs":1,
             "dayLabel":"第 <img src=x onerror=window.__XSS=2> 天 · undefined"}
== 重启后 ==
boot        {"dayType":"string","coins":150,"plots":20}
afterGo     {"xss":2,"imgs":1,"dayLabel":"第 <img src=x onerror=window.__XSS=2> 天 · undefined"}
```

- 直击点（未走 `esc()` 的手工拼接）：
  - `js/ui2.js:168` `card('📋 公告板 · 今日委托 <span class="ct-x">第 ' + state.day + ' 天</span>', …)` ← **触发点**，进入「村镇」场景即执行
  - 同型还有 `js/ui4.js:47`、`js/ui5.js:637`、`js/ui2.js:168` 之外的 `第 + state.day` 文本
- 前置条件：玩家导入外部 `.json`（`js/core.js:1208` → `main.js:359` 直接 `readFileSync`，无 schema 校验）；`applyImport` 只做 `Object.assign(defaultState(), data)`，对 `day` 无类型检查（对比 `load()` 里有 plots 消毒，`applyImport` 没有）。
- 稳定复现：**是**（两次启动各触发 1 次，`imgs=1`）。

### [P0] 导入存档 · `world.playerName` — 同上，账本页执行

- 载荷：`world.playerName: "<img src=x onerror=window.__XSS=3>"`
- 实测（探针 `_ix_5`）：

```
afterImport {"name":"<img src=x onerror=window.__XSS=3>","xss3":0}
goScene('ledger') → {"xss3":3,"imgs":1}
chip → "👤 <img src=x onerror=window.__XSS=3>"   // textContent，只显示不执行
```

- 直击点：`js/ui5.js:51`（`'<span class="sh-v">' + PlayerName.get() + ' 的农庄'`）、`js/ui5.js:727`（账本 `… 的账本`）
- 关键：`PlayerName.set()` 会剔 `<>`（`js/world6.js:21`），**UI 输入路径打不进去**；但导入绕过 `set()`，`World.migrateWorld` 只做 `out.playerName = out.playerName || '阿禾'`（`js/world6.js:1420`），原样保留。
- 稳定复现：**是**。

### [P1] 存档数组元素不消毒 + `boot()` 无保护 — 标签页、设置、自动保存全部失效

- 入口：`load()`（`js/core.js:128`）→ `boot()`（`js/core.js:1369`）→ `renderNotes()`（`js/core.js:1383`）
- 载荷：磁盘 `notes:[null]`（可由上条 P0 写入，也可来自手改档 / 半写档）
- 实测（探针 `_ix_10`，以坏档启动）：

```
{"before":"page",
 "afterTabClick":{"farm":"page","notes":"page hidden"},   // 点「便签」页签没反应
 "todoEnterBound":0,                                       // 待办回车添加无效
 "setBtn":"sheet hidden",                                  // 点设置没反应
 "saveTimer":"null"}                                       // 8 秒轮询/卸载保存没装上
控制台 ["Uncaught TypeError: Cannot read properties of null (reading 'pinned')"]
```

- 成因：`load()` 只保证 `Array.isArray(state.notes)`，不校验元素；`boot()` 无 try/catch，`renderNotes()` 抛错后 `boot()` 余下的绑定（标签页 1391、便签页签 1405、待办 1419、设置 1457、`setInterval(save, 8000)` 1540）全部没执行。
- 稳定复现：**是**（`notes:[null]` 与 `todos:[null]` 均可，后者在 `renderTodos` 处崩）。

### [P2] 导入 `day` 为负数 / 小数 — 天数与季节直接烂掉

- 载荷：`{"coins":-999999,"day":-5}`、`{"day":1.5}`
- 实测：

```
C8  {"after":{"coins":0,"day":-5},"hud":{"coins":"0","day":"第 -5 天 · undefined"},
     "savedCoinsType":{"coins":-999999,"day":-5}}
D5  {"day":1.5,...,"savedDay":1.5}      // HUD 显示「第 1.5 天」
```

- 说明：`seasonName()` 拿到 -5 / 1.5 返回 `undefined`，HUD 直接显示 `undefined`；负天数还会进 `Ledger.monthOf(-5)`、节气与节日判定。金币被钱包钳到 0（见下条），天数无人管。
- 稳定复现：**是**。

### [P2] 导入 `coins` 非数字 — 内存被救回 150，磁盘却先写入了 `"abc"`

- 载荷：`coins:"abc"` / `coins:"<img …>"`
- 实测（C2 / C3）：

```
C2 after {"coins":150,"coinsType":"number"}      // world40 installWallet 把非有限数落回 150
   disk  {"coinsType":"string","coins":"abc"}    // save() 发生在 stateReset 之前
C3 after 同上；disk {"coins":"<img src=x onerror=window.__XSS=1>"}
```

- 成因：`js/core.js:1255` `save()` → `1256` 才 `Hooks.fire('stateReset')` → `js/world40.js:57` `installWallet()` 才把 `state.coins` 换成只收有限数的访问器。所以脏值已落盘，内存却是干净的；若在下次保存前崩溃，下回启动再读一次脏值再修一次（不崩、不刷钱，但内存/磁盘长期不一致）。
- 稳定复现：**是**。

### [P2] 数量输入统一 `parseInt` 截断 — `1e9` 只当 1 股 / 1 号，`0x10` 当 0，全角 `１` 当 0

- 入口：`js/ui29.js:326`（挂单数量）、`js/ui29.js:338`（做空数量）、`js/ui3.js:63`（轮盘单号）
- 实测（挂单现价 87.23，挂价 79）：

```
qty "1e9"                   → n=1,   coins 150→70 ( -80)
qty "0x10"                  → n=1,   coins 150→70 ( -80)
qty "１"                    → n=1,   coins 150→70 ( -80)
qty "999999999999999999999" → n=9999 → 金币不足被拒, 0 扣
qty "abc" / "" / "1.5"      → n=1（兜底 1）
```

```
轮盘单号 "-1"→0, "0"→0, "1.5"→1, "1e9"→1, "999…"→36, "abc"→0,
        ""→0, "  7  "→7, "0x10"→0, "１"→0, "36"→36, "37"→36, "+5"→5
```

- 结论：**钱不会算错**（模型层先夹取再乘，见下节），但「输入 1e9 股」实际成交 1 股，提示语与用户预期不符，属误导型 P2。
- 稳定复现：**是**。

### [P2] 玩家名里的 `$&` `$'` `` $` `` `{name}` `{partner}` 经 `PlayerName.fill()` 串台

- 实测（`partner=陈小满`，原句 `早上好，{name}。{partner}说今天有集。`）：

```
name "$&"         → "早上好，{name}。陈小满说今天有集。"        // 名字退化成字面 {name}
name "$'"         → "早上好，。陈小满说今天有集。。陈小满说今天有集。"  // 整句复读
name "$`"         → "早上好，【【"…                              // 复读匹配点之前文本
name "{name}"     → "早上好，{name}。"                          // 永不替换
name "{partner}"  → "早上好，{partner。陈小满说今天有集。"       // slice(0,8) 截断 + 二次 replace 吃掉
name "阿禾"       → "早上好，阿禾。陈小满说今天有集。"           // 正常
```

- 成因：`js/world6.js:39-43` `fill()` 用 `String.replace(/\{name\}/g, this.get())` 把用户数据当**替换串**，`$&`/`` $` ``/`$'` 被当成替换语法；且随后 `{partner}` 的二次替换会命中名字里携带的占位符。
- 影响：全游戏 NPC 对话、事件、婚礼、账本抬头都会跟着错（`fill()` 被 30+ 处调用）。纯显示问题，不涉及脚本。
- 稳定复现：**是**。

### [P2] 玩家名可包含 `\u0000`

- 载荷/实测：`PlayerName.set('a\u0000b')` → `stored "a\u0000b"`、HUD `"👤 a\u0000b"`。
- 说明：`js/world6.js:21` 只剔 `<> \n \r \t`，没有剔控制字符；会被原样写进存档并在对话/系统通知里显示（部分字体下截断）。
- 稳定复现：**是**。

### [P2] 待办超长串把单条撑到 18,490px（仅程序化赋值可复现）

- 载荷：`'A'.repeat(50000)`；`#todoInput` 有 `maxlength="60"`，键盘输入与粘贴都会被浏览器截断，因此**真实用户键入/粘贴到不了 5 万**。
- 实测（`_ix_2a`，便签页可见状态）：

```
addMs 0；.ti-text 高 18490px；#todoList scrollHeight 18541px；
txtW 346 / scrollW 346（正常换行）；bodyScrollW 480 = winW（无横向溢出）
```

- 对照：便签正文 5 万字符 → textarea 高 44px、卡片 96px（`autoGrow` 上限 150），不撑破；地图搜索框 5 万字符 → `openMs 1ms`、列表 HTML 48 字节、无溢出。
- 稳定复现：**是**（但只有 devtools/程序化赋值能造出该输入）。

---

## 二、实测无问题（逐项说明查了什么）

### A. 文本输入 → innerHTML

**入口清单（全量，`grep -n "<input\|<textarea\|contentEditable\|prompt(" js/*.js index.html`）**：共 7 个可输入点，无 `prompt()`、无 `contenteditable`：

| # | 入口 | 定义处 | 渲染方式 | 结论 |
|---|---|---|---|---|
| 1 | `#todoInput` | `index.html:171`（maxlength 60） | `textContent`（`js/core.js:992`） | 安全 |
| 2 | `#noteInput`（便签标题） | `index.html:183`（30） | `input.value`（`js/core.js:1063`） | 安全 |
| 3 | `.nc-title`（卡内改标题） | `js/core.js:1053`（30） | `input.value` | 安全 |
| 4 | `.nc-body`（便签正文） | `js/core.js:1057`（600） | `textarea.value` | 安全 |
| 5 | `#nameInput`（玩家名） | `js/ui5.js:1057`（8） | `PlayerName.set()` 先剔 `<>`；chip 用 `textContent` | UI 路径安全（导入绕过 → 见 P0） |
| 6 | `#petNameInput`（宠物名） | `js/ui2.js:690`（8） | `Pets.rename()` `slice(0,8)`（`js/world2.js:334`），列表/详情走 `esc()` | 安全 |
| 7 | `#fx29MapInput`（地图搜索） | `js/ui25.js:244` | `this.esc(query)` + `this.esc(e.label/desc)`，重渲染同 | 安全 |

- 载荷矩阵：`"><img src=x onerror=window.__XSS=1>`、`</div><script>window.__XSS2=1</script>`、5 万字符、纯 emoji、`\n\t\t`、`\u0000`、`{name}{0}{1}` 共 7 类，做 24 组用例。**所有 UI 路径 `window.__XSS=0`、`__XSS2=0`，DOM 内 `img[src="x"]` / `script` 计数均为 0。**
- 说明：`</div><script>` 载荷在所有界面都是「被转义后显示」，Chromium 也不会执行 `innerHTML` 插入的 `<script>`；只有 `<img onerror>` 这类惰性事件才是真威胁，而它只在导入路径成立。
- 佐证：全项目只有 `esc()`（`js/ui.js:7`），**没有 `escAttr()`**；`btn()` 拼 `data-id="' + esc(id) + '"`（`js/ui.js:22`）会把引号转成 `&quot;`，未发现属性逃逸。
- 未找到的入口（按要求确认）：酒馆/网吧输入框（不存在）、赠送数量（按物品选择，无数字框）、钓饵数量（固定「买 2」，`js/ui2.js:482`）、作物名（`DATA.CROPS` 静态数据，非用户输入）、存档「粘贴框」（只有文件选择，`js/core.js:1208`）。

### B. 数值输入

- 4 个 `type="number"` 输入：`#fx33Qty`、`#fx33Price`、`#fx33ShortQty`（`js/ui29.js:147/148/192`）、`#casNumInput`（`js/ui3.js:457`）；无其它数字输入（其余「数量」都是 `data-id` 按钮）。
- 11 种值 × 4 入口，实跑 42 组：`-1`、`0`、`1.5`、`1e9`、`999999999999999999999`、`abc`、空串、`  7  `、`0x10`、`１`、外加 `+5`/`36`/`37`。
- **无崩溃、无白屏、无 NaN 入库、无负数扣钱、无「买入变卖出」**。关键扣钱路径都是「先夹取再乘」：
  - `js/world29.js:399-401` `n = Math.max(1, Math.min(9999, Math.floor(num(n,1))))` → 再 `amount = price * n`
  - `js/world25.js:222/249` 买卖股数同样先 `Math.max(1, Math.min(maxShares, …))`
  - `js/world29.js:517` 做空 `n` 先夹到 `shortMaxShares(60)`，再算保证金/卖得款
  - `js/world4.js:367-372` 下注 `bet()` 先 `parseInt` 再夹到 `[min, max]`；`js/ui3.js:63` 单号夹到 `[0,36]`
  - `js/core.js:1603` `buySeed()`：`cost = c.seed * n`，`n` 只来自按钮固定 1/5
- 负数余额：`state.coins` 被 `js/world40.js:57` 的访问器钳在 `[0, 9999999]`（导入 `-999999` → 内存 0，`1e21` → 9999999），未出现负金币可消费。
- 遗留的体验问题见上文 P2（`parseInt` 截断）。另：`js/world51.js:236-247` 会把挂单价夹到「现价 0.5×–2×」，`0.001` 会变成半价（实测 `0.001 → 43.57`），但会在交易页 `notices` 里显示 `价压得太低了，久留美按半价替你记上。`（`js/ui51.js:25`），属已告知行为，不计缺陷。

### C. 导入通道

- 入口只有一个：`applyImport()`（`js/core.js:1229`），结构校验仅 `if (!data || !Array.isArray(data.plots))`（`js/core.js:1235`）。
- 构造 25 份合法 JSON / 异常档实测：
  - `plots` 非数组 → 拒绝（`❌ 存档内容不完整`），安全
  - `plots` 元素为 `null` / 未知作物 `__evil__` / `growth:"x"`（C6）→ 渲染期抛错并整体回滚，`mem.day` 回到导入前（C6: `after.day=1`，`disk.day=3`），**不会白屏**
  - `plots` 5000 条（C10）→ 截断到 20，1 秒内完成
  - `world:null`（C7）→ `migrateWorld` 兜底，正常启动
  - `todos`/`notes`/`doneLog` 非数组 → 兜底为 `[]`，安全
  - `notes:[null]` / `todos:[null]` → **元素级不校验**（P0/P1 的根因）
  - `world.farmLevel:9999`（D8）→ 直接开 50 块地（导入本就信任进度，不计缺陷）
  - `level` 为 HTML（D4）→ 渲染期抛错回滚，未执行
- 结论：**容器级校验合格，元素级/标量级校验缺失**。`day`、`coins`、`playerName`、`notes[]`、`todos[]` 这 5 个字段是当前所有 P0/P1 的来源。

---

## 三、总览

- **输入点**：7 个文本输入 + 4 个数字输入 + 1 个文件导入通道（共 12 个入口）
- **载荷**：7 类文本载荷（img/onerror、div+script、5 万字符、纯 emoji、换行制表、NUL、`{name}{0}`），24 组文本用例；11 种数字值，42 组数值用例；25 份构造存档（含 3 组「导入 → 重启」端到端）
- **执行结果**：UI 输入路径 **0 次脚本执行**；导入路径 **2 处脚本执行**（`day`、`world.playerName`），均在重启后仍可复现
- **数据安全**：1 条完整掉档链路（导入失败 → 覆盖磁盘 → 重启读坏档 → 第 30 天进度变第 200 天且界面半瘫）
- **建议优先级**：① `applyImport` 把 `save()` 挪到「渲染验证通过」之后，并在 catch 里连磁盘一起回滚；② 给 `day`/`coins`/`playerName`/`notes[]`/`todos[]` 加白名单式类型与元素校验（复用 `load()` 已有的 plots 消毒写法）；③ `boot()` 包 try/catch，`renderNotes`/`renderTodos` 跳过非法元素；④ 两处裸拼（`ui5.js:51`、`ui5.js:727`）改 `esc()`，`ui2.js:168` 等处给 `state.day` 走 `Number()`；⑤ 应用启动时加 `Content-Security-Policy`（当前 Electron 控制台已告警 `Insecure Content-Security-Policy`，无 CSP 时内联 `onerror` 可直接执行）。

---

*本报告所有结论均来自上述探针的真实输出；探针文件与日志已按约定删除，未修改任何产品代码。*
