# 星洛谷狂想曲 FX2.4 质量门报告

版本 `2.4.0` / 标签 `FX2.4` / 2026-11-10

---

## 一、总览

| 质量门 | 结果 |
|---|---|
| 三 bug 复现探针 `test/_probe24.js` | 3 项全部复现，另有 2 项补充探针 |
| 端到端修复验证 `test/_verify24.js` | **38 / 38** |
| 新增独立回归 `test/regression25.js` | **119 / 119** |
| 全量回归（`test/_runall.sh`，20 套） | **PASS 1850 / FAIL 0 / BAD none** |
| 打包版实机 CDP 校验（6 套） | **247 项全过** |
| asar 内容核对 | 115 项，4 个新增文件全部入包 |
| 双产物 | 安装包 95,275,054 B / 便携 88,063,111 B |

---

## 二、三个 bug 的复现与真因

### bug 1 · 彩蛋出场剧情没有弹出

探针 `_probe24.js` 第 4 项输出：

```
queueLen=1 / showing=true / pickerOpen=false
```

真因不在事件本身，而在 **`UI10._showing` 这个闸门**：它只由弹层的「继续」按钮清零。一旦弹层被别的动作 `hideSheets()` 关掉（切场景、开面板、渲染重入都会），`_showing` 就永久卡在 `true`，此后所有 `fx14Event` 只入队、永不出队。表象是「剧情没弹」，实际是「队列被锁死」。

修复分两层：

- `UI25.patchQueue()` 包装 `UI10.pushEvent`：入队前发现 `_showing=true` 但 `#picker` 已 `hidden`，就地复位。
- `UI25.afterRender()` 每帧巡检做同样复位，兜住「已经卡住、还没新事件进来」的情况。

同时把出场这件事从队列里拿出来：`FX25.patchToastEvent()` 包装 `FX14.toastEvent`，识别 `onDone` 为 `caibao` / `yiluo` / `orange95` 与 `leaves:true`（枫哥）的事件，改触发 `fx25Arrival`，走独立登场浮层。**非彩蛋事件（婚礼、八卦、相册）仍原样走 `fx14Event`**，不改动老链路。

契约变更导致老套 `regression13` 的 `page:caibaoEventFired :: 0` 失败。这不是回归，是断言过期：改为监听 `fx25Arrival`，断言名 `caibaoArrivalFired`。

### bug 2 · 菜包变「……」，连带菜品也变「……」

探针第 5 项：

```
lockedNames: ["菜包","菜包之神","橘子小黑","伊洛","鞠婧祎"]
ellipsisCount: 5
aroundEllipsis: "...🥬…… · 45🪙..."
maskExact: "……"
```

真因：`UI21.maskNames()` 配 `TreeWalker` 扫全页文本节点，把未解锁角色名一律替换为省略号；「菜包」既是角色名又是菜品名，纯字面匹配分不出来。

修复不是给餐厅加白名单（会漏掉别处），而是在词表入口做**通用名词豁免**：

- `FX25.nounSet()` 汇总 `DISHES` / `NEW_FOODS` / `CROPS` / `NEW_CROPS` / `TREES` / `RANCH_ANIMALS` / `FISH` / `DATA.ITEMS` / `DATA.FX25_COMMON_NOUNS`。
- `FX25.collidedEggNames()` 找出与通用名词撞名的角色名。
- `FX25.filterNames()` 从掩盖词表剔除撞名项，**并剔除包含撞名通用词的长名字**——否则「菜包之神」留在表里，会把「奉菜包之神的意思」改成「奉……的意思」，坏得比原来更隐蔽。
- `UI25.patchMask()` 包装 `UI21.maskNames`，让所有调用方（含 TreeWalker）统一走过滤后的词表。

结果：`UI21.maskNames('菜包') === '菜包'`，餐厅 `……` 计数归零，该盖住的名字照旧盖住。

### bug 3 · 林场找不到枫哥

探针第 3 项：`forest` 场景需 Lv.3 未开放，`grange`/`forestry` 子页没有 `.fx-npcs`。

真因：玩家口语里的「林场」是 **农庄 `grange` 的 `UI5.hsub === 'forestry'` 子页**，而 NPC 卡只挂在 `social` / `fishing` / `forest` / `theatre` 四个场景；`forest` 还是另一个需 Lv.3 的「苔原林场」。两条路都走不通。

修复：`UI25.injectForestCard()` 在 `grange` + `forestry` 且 `FX25.isUnlocked('fengge')` 时，向 `#sceneBody` 插一张 `.fx25-forest-card`，卡上按钮调 `UI10.openNpc('fengge')`。卡片**故意不带 `data-id`**，避开 `UI17.applyPlacement()` 按「人在不在场」隐藏元素的规则。

---

## 三、登场演出与初见剧情

- 浮层 `.fx25-arrival` **直接挂 `#app`，不挂 `.sheet`**。`.sheet` 是 FX2.0 起的共用组件，挂上去会被 `hideSheets()` 一起关掉，等于没修。
- 动画 `fx25Pop` 只用 `transform`（位移 + 缩放），**不用 `opacity`、不用 `animation-fill-mode:both`**。后台窗口 rAF 被节流时，基于透明度的 `fill-mode:both` 会把元素钉死在 `opacity:0`，这是本项目踩过的老坑。
- 玩家必须做选择：「✋ 打个招呼」→ `FX25.greet(key)` → `fx25Intro` → `UI25.openIntro()` → `FX.say()`；「待会儿」→ 当天不再提醒。
- **初见剧情用的是原剧情，不是新编的**：`patchToastEvent()` 把原 `title / lines / opts` 存进 `w.fx25.intros[key]`，`FX25.introFor()` 优先取它，找不到才回落 `DATA.FX25_ARRIVALS[key].intro`。这样「触达初见剧情」是真正接到原有内容，不是拿一句话糊弄。
- `UI25.openIntro()` 的 badge 固定「初见」，不再沿用「隐藏事件」。

### CSS 纪律校验

`style25.css` 是本版唯一允许 `@keyframes` 的样式表（需求要弹出动画），红线为：零 `opacity` 声明、零 `!important`、零 `animation-fill-mode:both`。`style24.css` 继续零 `!important` / 零 `@keyframes` / 零 `opacity` / 零 `animation` / 零 `transition:all`。

---

## 四、不剧透约束的落实

用户明确要求「不要介绍暗示彩蛋角色怎么触发，让玩家自己找」。落实方式：

- `data21.js` 只写「现在人在哪」「初见台词」「常去地点」，不写任何数字、次数、作物名、宠物名、条件描述。
- `regression25.js` 的静态检查对 `data21.js` / `world21.js` / `ui21.js` 正文做关键词扫描，禁用 `第五十 / 五十个 / 九十五 / 仓鼠 / 乐天 / 枫树满格 / 橘子数 / 吃满 / 触发条件` 等。
- 手札（FX2.5）不显示未登场者、不显示总数、不显示「还有 N 位」。

---

## 五、打包版实机校验（6 套 / 247 项）

在 `build-FX2.4/win-unpacked/星洛谷狂想曲.exe` 上以 CDP 端口 9339 实测：

| 脚本 | 结果 |
|---|---|
| `_pkgcheck19.js` | 44 / 44 |
| `_pkgcheck21.js` | 28 / 28 |
| `_pkgcheck22.js` | 35 / 35 |
| `_pkgcheck23.js` | 49 / 49 |
| `_pkgcheck24.js` | 56 / 56 |
| `_pkgcheck25.js` | 35 / 35 |

`_pkgcheck25.js` 关键输出：

```
GATE {"hasSnap":true,"len":25363}
PASS=35 FAIL=0
DBG {"chip":"FX2.4","sheetsTail":["style23.css","style24.css","style25.css"],"maskSkipped":6953}
GATE_CLOSE reloaded
```

### 两处老校验的进度无关化

- `_pkgcheck19.js` 原先写死 `FX2.0`，改为「版本标签格式合法 + 帮助页与之一致」。CDP 模板字符串会吃掉 `\d`，正则再改成 `chip.slice(0,2)==='FX' && indexOf('.')>2 && isFinite(Number(chip.slice(2)))`。
- `_pkgcheck21.js` 原先写死 `visibleHomes29` / `lockedEggNames6`；真实存档已解锁 `yiluo` / `fengge`，实测 31 / 4。这**是玩家进度不是产品缺陷**，改成不变量 `vh === 29 + u`、`locked.length === 6 - u`、`vh + locked.length === 35`。存档未回滚。

### 存档安全

所有脚本开头 `window.save = window.saveSoon = window.World.save = no-op` + 快照 `petfarm_save_v5`，收尾同一同步块写回快照、钉 `lastTick = Date.now()`、`location.reload()`。校验前后各执行一次 `taskkill //F //IM "星洛谷狂想曲.exe"`，残留进程 0。

CDP 校验期间只读看到真实存档 `day 30 / fx25:true / unlocked:{yiluo:true, fengge:true} / caibaoGodSeen:false / mapleSeen:true / orange95:false / yiluoSeen:true`。天数增长来自离线补算（4 分钟 = 1 游戏日）与真实游玩，**未回滚**——回滚等于篡改玩家进度。

---

## 六、过程中修掉的测试自身问题

- `_verify24.js` 的 `F.otherPassThrough` 错在检查 `UI10._queue.length > 0`，但 `pushEvent` 会立即把事件消费进 picker，队列本就为空。改查 picker 文本包含 `L-X`。修正后 38/38（初跑 37/1）。
- `regression25.js` 初跑 `TOTAL=119 PASS=118 FAIL=1`，唯一失败是 `I.pkgVersion` 当时 `package.json` 还是 `2.3.0`；执行版本升级后全绿。
- `require('asar')` 报 `Cannot find module 'asar'`，实际模块名是 `@electron/asar`。
- 全量回归 `regression24.I.styleLast` 因新增 `style25.css` 失败，改为相对顺序断言 `I.styleAfter23`。

---

## 七、文件清单

**新增**：`js/data21.js`、`js/world21.js`、`js/ui21.js`、`style25.css`、`test/_probe24.js`、`test/_verify24.js`、`test/regression25.js`、`test/_pkgcheck25.js`、`test/_bumpver.js`

**修改**：`index.html`、`package.json`、`package-lock.json`、`js/ui12.js`、`test/regression13.js`（契约升级）、`test/regression24.js`（顺序断言）、`test/_pkgcheck19.js`、`test/_pkgcheck21.js`、`test/_runall.sh`

**产物**：`build-FX2.4/星洛谷狂想曲-FX2.4-安装包.exe`、`build-FX2.4/星洛谷狂想曲-FX2.4.exe`
