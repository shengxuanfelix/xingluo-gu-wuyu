# FX5.5 实现说明（常客来信 · 三条证红 bug 修复 · GDD 语料对齐）

主版本仍为 5.4.0，**未 bump、未构建、未提交 git**（按主理人拍板）。生产层采用增量覆盖：只新增 `data55.js / world55.js / ui55.js / style55.css`，不改 `core.js / world*.js / ui*.js` 任何旧层生产文件，尤其未动 `ui54.js`。

## 一、本轮对齐拍板

- 语料逐字采用 `design/FX5.5-常客来信GDD.md` 第 6 节的 **27 条**（A1…J2），未改写、未扩到 45 条。
- 准备页「常客来信」卡与 FX5.4 回响手账卡**并排独立**：本层自己包 `UI22.prepCard` 尾部追加，两张卡各自成立；不合并、不读写 FX5.4 手账内容。
- 文案只写「现在在哪 / 常去地点」，不写触发条件与彩蛋线索；所有占位值替换后再过一次禁词与长度闸门。

## 二、落地文件

| 文件 | 作用 |
| --- | --- |
| `js/data55.js` | `DATA.FX55_VERSION='5.5.0'`；`FX55_CFG`（coinGain=0、lettersPerDay=1、recentKeep=4、letterMaxChars=40、salt、禁词表）；`FX55_TEXTS`；`FX55_LETTERS` 27 条逐字语料；`FX55_LETTER_IDS` 模板 id；`FX55_LETTER_GROUPS` 分组。全部独立常量，未 push 进任何硬断言表。 |
| `js/world55.js` | `const FX55`，末尾 `globalThis.FX55=FX55`，加载即 `init()`。三条 bug 清洗 + GDD §3 素材映射 + FNV 确定性选句 + 冷路径包装 + 两个 Hooks。 |
| `js/ui55.js` | `const UI55`，末尾 `globalThis.UI55=UI55`。准备页独立来信卡，卡内展开，不弹窗；`UI.actions` 两个 `z:` 按钮；`patchPrepare()` 继承 `_fx*` 标记。 |
| `style55.css` | 纯静态排布，零禁词；只控制卡内展开的 display，不含任何禁用属性。 |
| `index.html` | 4 个挂载点：`style55.css` 最后一张；`data55.js` 在 `core.js` 前；`world55.js` 在 `world54.js` 后；`ui55.js` 在 `ui54.js` 后 `boot.js` 前。 |
| `package.json` | `build.files` 追加 `style55.css`；version / artifactName 未改。 |
| `test/_fx55_eng_verify.js` | 工程侧真实页面自检脚本。 |
| `test/FX5.5-实现说明.md` | 本文件。 |

## 三、三条 bug 的修复方式

- **B1 `npc.hearts` → `RangeError`**：`FX55.cleanNpcHearts()` 遍历 `World.w().npc`，`Number()` + `isFinite` 判定，非数/NaN 归 0，其余 `Math.round` 后夹到 `[0,5]`，正常值原样保留；坏对象元素替换为 `{hearts:0}`。挂在 `sanitizeLoadedState` 包装尾部，读档与导入两条通道都覆盖。实测 `-1→0`、`99→5`、正常 3 保留。
- **B2 `aviary.follower.id` 无效 → `TypeError`**：兼容真实两种形状：正常档 `follower` 是 uid（回查 `aviary.birds[].id`），脏档是带 `id` 的对象（查 `DATA.BIRDS_BY_ID`）。查不到置 `null`，跟随鸟隐藏。实测脏档 → `null`。
- **B3 `daily.exchange` 跨天不清零**：`FX55.resetExchange()` 归零，`Hooks.on('newDay')` 注册（同处理器内再 `ensure()`）。不改 `Pets.exchange()` / `Quests.refresh()`。实测直接调用与 `Hooks.fire('newDay')` 均得 0。

包装链：`patchSanitize()` 先 `keep(wrapped, prev)` 继承旧函数所有 `_fx*` 键（`_fx54Wrapped` 实测仍在），再打 `_fx55Wrapped`；`UI22.prepCard` 同样先 keep 再打标，`_fx54Wrapped` 实测仍在。未包装 `rollDay` / `endRun` / `renderWorld`。

## 四、常客来信接口签名

配置层：

- `DATA.FX55_VERSION` → `'5.5.0'`
- `DATA.FX55_CFG` → `{coinGain:0, crystalGain:0, lettersPerDay:1, recentKeep:4, letterMaxChars:40, salt, seenMax, forbidden, ...}`
- `DATA.FX55_TEXTS` → 卡片标题、折角标记、天数、分组标签、按钮文案
- `DATA.FX55_LETTERS` → `string[27]`，GDD §6 逐字语料
- `DATA.FX55_LETTER_IDS` → `string[27]`，与语料一一对应的 A1…J2
- `DATA.FX55_LETTER_GROUPS` → 10 组元信息（A 作物 / B 鱼 / C 矿石 / D 料理 / E NPC 喜好 / F 场景 / G 中性 / H 七海 / I 剧场 / J 深渊）

规则层 `FX55`：

- `ensure()` → `w.fx55 | null`；契约三字段 `{day, seen, last}` 逐字段校验，另补齐 GDD 用的 `letterDay / letter / recent / readDay`，同样做有限数与数组校验
- `cleanNpcHearts()` → 修复条数；`cleanFollower()` → `0|1`；`resetExchange()` → `boolean`；`markRead()` → `boolean`
- `letter()` → `{title, body, day} | null`；以 `todayStr() + '|' + state.day` 为键，同日重复调用命中缓存；FNV-1a 确定性选句，不引入任何随机源；只读真实 state，**金币/结晶/好感/解锁/婚姻零写入**
- `init()` → `{sanitize, hooks}`；注册 `newDay`、`loaded`

素材映射按 GDD §3：`w.collection.found` ∩ `collectIds('crop'|'mineral'|'relic')`、`DATA.FISH` + `fishById`、`DATA.DISHES` + `dishById`、`w.fx38.seen` + `DATA.NPCS` / `DATA.SCENES`、已解锁矿层名、`w.fx22.stats.bestFloor` / `w.fx32.abyss.bestFloor` / `w.fx18.deep`。每类各自 `try/catch`，任一类缺失只跳过该类；全空时走 G 组中性兜底，卡片仍显示。

安全闸门：`{n}/{who}/{place}/{floor}` 缺真实值整条不入池；替换后含禁词、中文冒号或破折号、或超过 40 字整条不入池；非中性模板 id 进 `recent`，最多保留 4 条，同模板重复间隔 ≥ 5 天（G 组豁免）。UI 侧所有动态文本都经过 `UI55.esc()` 再进 DOM。

界面层 `UI55`：`letterCard()` / `open()` / `fold()` / `patchPrepare()` / `patchActions()` / `init()`。卡面「今天有你的信」，卡内展开全文，仅 `z:fx55Open`（看看）/ `z:fx55Fold`（收起）两个按钮，不弹窗、不飘字、不计数。`init()` 幂等，重复调用不重复包装。

## 五、自检结果

静态：

- `node --check js/data55.js && node --check js/world55.js && node --check js/ui55.js` → 全部通过
- `style55.css` 禁词计数：`!` 0、`important` 0、`@keyframes` 0、`opacity` 0、`animation` 0、`transition` 0、`transform` 0、`is-full` 0
- `index.html` 四个挂载点齐全；`package.json` 的 `build.files` 含 `style55.css`
- 语料 27 条、模板 id 27 条、分组 10 组；禁用词与七海禁词命中 0；`coinGain=0`

运行时（真实页面，`test/_fx55_eng_verify.js`）：

```text
corpus {version:5.5.0, count:27, ids:27, groups:10,
        groupCounts:{A:3,B:3,C:3,D:3,E:3,F:3,G:2,H:3,I:2,J:2},
        placeholders:["floor","n","place","who"], forbidden:[], coinGain:0, maxChars:40,
        verbatim:true, gddRows:27}
pools {items:383, collect:294, npcs:20}
wrap {fx55:true, fx54:true, prepFx55:true, prepFx54:true}
sanitize {negHearts:0, bigHearts:5, follower:null}
exchange 0 / exchangeHook 0
letter {shape:"body,day,title", same:true, bodyLen:26, readonly:true,
        recentLen:3, recent:[E1,E2,E3], seenLen:8,
        sample:"崔师傅收下立冬·物候签的时候，先看了看，才放进兜里。"}
ui {twoCards:true, order:true, zPrefix:true, tease:true, idempotent:true,
    wrapped:true, actions:true, opened:true, noPopup:true, folded:true}
empty {ok:true, id:"G1", body:"今天镇上很静。井边的绳子还搭着。", len:16, card:true}
samples {
  crop:"集市西头那筐萝卜，今早又摆出来了。没人问是谁种的。",
  npc:"孙叔收下萝卜的时候，先看了看，才放进兜里。",
  neutral:"今天镇上很静。井边的绳子还搭着。",
  nanami:"你上次那局没存。我替你留着，位置没动。",
  abyss:"谷底到过第 4 层。回来的人说，墙上的刻痕认得你。"
}
```

`verbatim:true` 是自检脚本直接从 `design/FX5.5-常客来信GDD.md` 第 6 节表格抽取 27 行，与 `DATA.FX55_LETTERS` / `DATA.FX55_LETTER_IDS` 逐条逐 id 比较的结果，不依赖人工抄写。占位符集合实测只有 `floor / n / place / who` 四种，无 `{c}` 或 `{item}`。

附加回归（同环境复跑旧层门禁，确认增量层无副作用）：`regression54.js` 30/30、`regression53.js` 52/52，均无 console error。

复跑命令（本机 `ELECTRON_RUN_AS_NODE=1`，需清除后 Electron 才以 GUI 运行时启动）：

```bash
cd D:/WorkBuddy/farm-pet
env -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_fx55_eng_verify.js
```

## 六、待审批 / 下一步

- 未执行 `npm run build`、未改版本号、未提交 git，按主理人要求收口。
- GDD 验收 #15（5–8 人朗读测试）属发布前闸门，本轮不打包，留给后续版本；语料已逐字锁定，朗读未通过前不得改写。
- 质量门禁请由 quality-lead 的 `regression55` 覆盖；本层自检只证工程侧接口与三条 bug，不替代全量回归与六视口检查。
- 素材池取自真实 `ITEM_LIST` / `DATA.NPCS`，运行时实测 383 / 294 / 20，与硬断言一致；本层未向这些表添加任何条目。
