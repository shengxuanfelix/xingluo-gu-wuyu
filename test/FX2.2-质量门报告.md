# 星洛谷狂想曲 FX2.2 质量门报告

> 版本 `2.2.0` / 代号 FX2.2 / 窗口 480×720 / Electron 33.4.11
> 结论：**放行**。18 套回归 1627 项全过，打包版实机 111 项全过，真实存档未被写脏。

---

## 一、总览

| 项目        | 结果                                                            |
| --------- | ------------------------------------------------------------- |
| 回归套件      | 18 套                                                          |
| 回归项       | **1627**（FX2.1 为 1516）                                        |
| 失败        | **0**                                                         |
| 页面 console 报错 | 0                                                             |
| 打包版实机校验   | `_pkgcheck23` 49 + `_pkgcheck22` 35 + `_pkgcheck21` 27，共 **111** 项全过 |
| asar 资源   | 107 项，`data19.js / world19.js / ui19.js / style23.css` 均在包内    |
| 产物        | 便携 88,046,201 B / 安装包 95,259,610 B                            |

### 逐套明细

| 套件            | 项数      | 失败  | 说明                    |
| ------------- | ------- | --- | --------------------- |
| regression    | 67      | 0   | 初版基线                  |
| regression6   | 49      | 0   | 农场/物品基线（自身不打印 TOTAL）   |
| regression7   | 83      | 0   |                       |
| regression8   | 94      | 0   |                       |
| regression9   | 67      | 0   |                       |
| regression10  | 46      | 0   |                       |
| regression11  | 44      | 0   | 打包配置 / 版本标记           |
| regression12  | 66      | 0   |                       |
| regression13  | 130     | 0   |                       |
| regression15  | 157     | 0   |                       |
| regression16  | 81      | 0   |                       |
| regression17  | 57      | 0   |                       |
| regression18  | 104     | 0   |                       |
| regression19  | 103     | 0   |                       |
| regression20  | 26      | 0   |                       |
| regression21  | 211     | 0   |                       |
| regression22  | 131     | 0   | 深渊（FX2.1）             |
| regression23  | **111** | 0   | 新增：门口那张纸条             |

---

## 二、新增套件 regression23（111 项）

九组（合计 111 项；组内有些断言是循环产出的，所以静态调用数与项数不完全相等）：

| 组   | 看住什么                                    |
| --- | --------------------------------------- |
| A   | 数据形状：55 段、25 人、`min` 是心数、`gain` ≤ 8    |
| B   | 写纸条 / 模板合法性 / 读档                        |
| C   | 次日门口：纸条变约定、第二张作废、超期静默丢弃                |
| D   | 出门：好感真加、剧情真播、奖励真给                      |
| E   | 爽约：数值一分不动、空等 +1、台词不重复                  |
| F   | 心数门槛：0 心撞不到 4 心的段                      |
| G   | 界面：门口卡、两个按钮、名字在、文案对                    |
| H   | 存档往返：存进去读出来一样                          |
| I   | 兜底：没配到的人不崩、缺字段不炸                       |

### 这一轮修掉的四个实现偏差

这些是集成时我发现并驳回的，不是回归跑出来的：

**1. `meet()` 没有心数门槛**

原本只按 `min` 排序取第一条没看过的，不看心数。
后果：天依心数 0 的时候连约三天，第 4 天就能撞到「三张纸条」那段（`min:4`）。

改成：先进 `pool = hearts >= min` 的池子，池子空才回落 `min:0` 的段。
永远有一条能播，但不会跳级。

**2. `rollDoors()` 不结算过期的 `promise`**

`promise` 只在 `meet()` / `decline()` 里清。玩家什么都不做的话，
门口那个人会一直站着，`missed` 永远不涨，25 组失约台词一辈子出不来。

改成：结算顺序固定为「先结旧账，再处理纸条」——

```
5.1 昨天的约定还在（day < today）→ missed+1，播失望台词，清掉
5.2 再处理纸条：超期丢弃 → 可约的变 promise → 不可约的回一句
```

**3. `gain` 和 `min` 的语义与引擎对不上**

内容侧原本写 `gain: 10~18`、`min: 44~60`。
但 `FX15.addBond()` 内部封顶 `needPerHeart * 2 = 8`，写 18 和写 8 效果一样；
而 `min` 被引擎当成**心数**（0–8），写 44 永远够不上。

改：`gain` 全部压到 ≤ 8，`min` 全部改成心数。这条写进了 `data19.js` 注释。

**4. 占位符直接露在屏幕上**

两处：

- `FX23_TEXTS.note_title` 里没有 `{name}`，但代码在传 `{name}` —— 替换等于没发生
- `ui19.js` 的门前提示用 `T()` 取含 `{name}` 的文案 —— `T()` 不做替换

统一规则：**带占位符的文案必须走 `F.fmt(key, {name}, fallback)`，
用 `T(key, fallback)` 会把 `{name}` 原样显示给玩家。**

### 一处 CONCERN 转正

`regression23` 首跑留了一条 CONCERN：

```
G.doorWaitingText :: 文案是「有人在等你。石头被挪开了。」，设计稿写的是「{name} 说今天会来」
```

查了下，名字在卡片里已经用 `<b>` 单独占一行，文案再写一遍名字是重复的。
所以不是改文案去凑设计稿，而是改成不重复的表达：

```
🌸 洛天依
   说今天会来。石头被挪开了。
   剧院后门的台阶
```

然后把这条 CONCERN 降级成正式断言 `ok('G.doorWaitingText', ...)`。
110 项 → **111 项**，CONCERNS 归零。

---

## 三、打包版实机校验

三套都在**真实存档**上跑，都带存档安全闸（快照 → 内存造状态 → 还原 → reload）。

### `_pkgcheck23.js`（49 项）

```
GATE {"hasSnap":true,"len":18767}
PASS=49 FAIL=0
DBG {"letters":4,"outings":25,"people":31,"sheets":12,
     "got":[{"id":"tianyi_o1","min":0,"hearts":0},
            {"id":"tianyi_o2","min":0,"hearts":0},
            {"id":"tianyi_o2","min":0,"hearts":0}]}
GATE_CLOSE reloaded
```

三次指名天依、心数 0，拿到的都是 `min:0` 的段 —— 门槛生效。
`people:31` 是当前存档里能写纸条的人数：村民 + 已解锁彩蛋（走 `FX21.visibleHomes()`，
未解锁的会被滤掉）+ 已开演的歌姬。**这个数会随存档进度变，不是固定值。**

### `_pkgcheck22.js`（35 项）

```
GATE {"hasSnap":true,"len":18766}
PASS=35 FAIL=0
DBG {"nodes":3,"route":"","vault":0,"sheets":12,"wrapped":17}
GATE_CLOSE reloaded
```

### `_pkgcheck21.js`（27 项）

```
GATE {"hasSnap":true}
PASS=27 FAIL=0
GATE_CLOSE reloaded
```

### 存档安全

三套跑完，落盘存档仍是同一个玩家档：

```
coins 2350 / level 1 / ledger.days 16 条（第 1–16 天） / 31 个顶层键
```

没有多出 `1234567` 金币、没有 25 场景、没有把 `fx21/fx22/fx23` 的实验数据留下。

---

## 四、这一轮挖出来的存档漂移问题

**这是本版最重要的一条，虽然它不是功能 bug。**

### 现象

收尾时我误报过「存档 `day` 从 34 变成 15、`ledger` 为空」。
一路查下来发现：24 和 34 都是**脚本跑到一半时的内存值**，
不是落盘值；而 `ledger.days` 从不裁剪，只有 16 条 —— 这份存档从没到过 24/34。

### 真问题

`core.js:148`：

```js
const elapsed = Date.now() - (s.lastTick || Date.now());
const days = Math.min(5, Math.floor(elapsed / DAY_MS));   // DAY_MS = 240000 = 4 分钟
for (let i = 0; i < days; i++) advanceDay(true);
```

游戏内一天 = 4 分钟真实时间，每次载入按真实经过时间补最多 5 天。
安全闸的收尾是「写回快照 → reload」—— reload 又要载入，
补算再来一次，**天数白涨**。每关一次闸涨一次。

### 修法

三套 `_pkgcheck*` 收尾时把 `lastTick` 钉到当下：

```js
const o = JSON.parse(snap);
o.lastTick = Date.now();        // elapsed ≈ 0 → 补 0 天
localStorage.setItem('petfarm_save_v5', JSON.stringify(o));
```

`lastTick` 只用于离线补算，不是游戏进度，钉住它不动任何玩家数据。

### 没做的事

**没有回滚存档的天数。** 因为「开着游戏就过天数」是这个游戏本来的设计
（一天 4 分钟），回滚等于篡改玩家进度；而这 16 天的 `ledger` 是完整连续的，
不存在断档。

---

## 五、CSS 纪律

`style23.css`（5.6 KB）逐条过：

| 检查项                | 结果                    |
| ------------------ | --------------------- |
| `!important`       | **0 处**                |
| `@keyframes`       | **0 处**                |
| `opacity`          | **0 处**                |
| `animation`        | **0 处**                |
| `transition` 里的 `all` | 0 处（`all` 会带上 `visibility`，后台留残影） |

为什么这么较真：后台窗口的 rAF 会被 Chromium 节流，
带 `fill-mode:both` 的入场动画会把元素永久钉在 `opacity:0` —— 这是 FX2.0 踩过的坑。
`style23.css` 里一个动画都没有，所以不存在这个问题。

---

## 六、遗留与观察

| 项                       | 状态  | 说明                                        |
| ----------------------- | --- | ----------------------------------------- |
| 财宝神只有 2 段               | 待补  | 其余彩蛋角色 3 段，他 2 段 —— 这版唯一没铺满的人             |
| 出门剧情「看完就完了」            | 设计  | 没有跨天连续性。下一版可以接成三天约定                       |
| 空等次数只是显示               | 设计  | 目前不进任何判定。可以加成语气变化，仍不扣数值                    |
| 纸条被第二张顶掉时无提示           | 已知  | 门口的约定只有一个位置，第二张静默作废。玩家可能以为自己写了两张         |
| `_probe23.js` 已删        | 完成  | 工程侧一次性探针，保留 `_pkgcheck23.js`              |

---

## 七、文件清单

新增：

```
js/data19.js            4 张纸条 / 55 段出门剧情 / 25 组失约与回音 / 14 条文案
js/world19.js           写纸条、次日结算、赴约、爽约、心数挑段（纯规则，无 DOM）
js/ui19.js              家园门口卡 + 两个「留张纸条」注入点
style23.css             门口卡样式（无 !important / 无动画）
test/regression23.js    111 项
test/_pkgcheck23.js     49 项（含存档安全闸 + lastTick 冻结）
```

改动：

```
index.html              data19 挂 core 前；world19/ui19 在依赖后；style23 最后
package.json            2.2.0 / description / 两条 artifactName / build.files
package-lock.json       根节点两处版本号（依赖版本未动）
js/ui12.js              版本号两处
test/regression9~22.js  版本断言同步到 2.2.0
test/_pkgcheck21/22.js  版本断言 + 闸内 lastTick 冻结
test/_runall.sh         SUITES 加 regression23
```
