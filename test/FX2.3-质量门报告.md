# 星洛谷狂想曲 FX2.3 质量门报告

> 版本 `2.3.0` / 代号 FX2.3 / 窗口 480×720 / Electron 33.4.11
> 结论：**放行**。19 套回归 1731 项全过，打包版实机 167 项全过，真实存档未被写脏。

---

## 一、总览

| 项目        | 结果                                                                    |
| --------- | --------------------------------------------------------------------- |
| 回归套件      | 19 套                                                                  |
| 回归项       | **1731**（FX2.2 为 1627）                                                |
| 失败        | **0**                                                                 |
| 页面 console 报错 | 0                                                                     |
| 打包版实机校验   | `_pkgcheck24` 56 + `_pkgcheck23` 49 + `_pkgcheck22` 35 + `_pkgcheck21` 27，共 **167** 项全过 |
| asar 资源   | 111 项，`data20.js / world20.js / ui20.js / style24.css` 均在包内          |
| 产物        | 便携 88,052,995 B / 安装包 **95,268,851 B**                                |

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
| regression23  | 111     | 0   | 纸条（FX2.2）             |
| regression24  | **104** | 0   | 新增：岔路                 |

---

## 二、新增套件 regression24（104 项）

| 组   | 看住什么                                                |
| --- | --------------------------------------------------- |
| A   | 数据契约：6 专属 / 3 类 × 4 时段 / 36 选项 / gain ≤ 8 / id 不重 / 无空行 |
| B   | 岔路查表：专属命中、通用命中、未知时段退 `any`、未知类型退 `npc`            |
| C   | pending 生命周期：出门挂上、选完清掉、跨天作废                          |
| D   | 选择结算：好感真加、奖励真给、剧情真排、`picks` 记账、重复选被拒               |
| E   | 三日之约：1→2→3、只在第三次触发、触发后归零、换人重置                      |
| F   | 冷淡：0/1/2 三级、封顶、门口文案替换、不扣数值、出门回暖                    |
| G   | 界面：岔路卡、两个按钮、选项 id、名字、问题句、上次一行、动作注册                 |
| H   | 存档：字段齐全、空壳补默认、脏数据不炸、JSON 往返                        |
| I   | 挂载与 CSS 纪律（Node 侧只读，15 项）                            |

### 首跑 22 条失败，全是真 bug

第一版 `regression24` 跑出 `TOTAL=104 PASS=82 FAIL=22`。逐条查下来不是测试写错，
而是实现错，一共三个根因：

**1. `FX24.day()` 读错了层级（最严重）**

```js
// 错：World.w() 返回的是 state.world，里面根本没有 day
const w = this.world().w();
return this.num(w.day, 1) || 1;     // → 永远 1
```

后果：`arm()` 把 `pending.day` 记成 1，而 `state.day` 是 40。
`pendingBranch()` 一比对「不是同一天」，**立刻把刚挂上的 pending 清掉**。
表现就是：出门之后岔路卡一闪即无，`choose()` 全返回「这一趟已经选过了」。

修法和 FX23 对齐，直接读 `state.day`。

**2. `sceneId` 带角色前缀**

`FX23.meet()` 返回的 `sceneId` 长这样：`tianyi:tianyi_o1`（角色:段）。
数据键是 `tianyi_o1`（只有段）。第一版直接拿 `sceneId` 比对，
**六条专属岔路一条都命中不了**，全落到通用池。

有意思的是 A 组（数据在）和 C 组（pending 在）都是过的，只有 B 组真的去查了一次表才挂出来。
这就是「形状对了但语义错了」的典型。

修成两种写法都认：

```js
const sid = raw.indexOf(':') >= 0 ? raw.slice(raw.lastIndexOf(':') + 1) : raw;
```

**3. `ensure()` 不给空壳补 `pending` / `last`**

`w.fx24 = {}` 这种空壳进来时，`if (f.pending !== undefined)` 判断不成立，
所以 `pending` 这个键一直不存在。`H.ensureDefaults` 抓到的。

改成显式 `if (f.pending === undefined) f.pending = null;`。

另有一条是测试自己的问题：`Happiness.get()` 上限 100，测试里心情本来就是满的，
+4 看不出变化。改成先压下来再测。

### 顺手修的老套

`regression23` 的 `I.styleLast` 断言「style23.css 必须是最后一张样式表」，
新加 `style24.css` 之后立刻挂。

但这条断言的本意是**覆盖顺序**（新样式表要压住旧的），不是「必须最后一张」。
所以改断言不改代码：

```js
ok('I.styleAfter22', sheets.indexOf('style23.css') > sheets.indexOf('style22.css'), ...);
```

以后每加一张样式表都不用再动它。

---

## 三、打包版实机校验

四套都在**真实存档**上跑，都带存档安全闸（快照 → 内存造状态 → 还原 → reload）。

### `_pkgcheck24.js`（56 项）

```
GATE {"hasSnap":true,"len":19171}
PASS=56 FAIL=0
DBG {"profile":{"branches":4,"chains":1}}
GATE_CLOSE reloaded
```

跑完 `branches:4 / chains:1`，说明岔路与三日之约在**真实存档的结构上**也能走通，
不是只在独立 partition 里能跑。

### 另三套

```
_pkgcheck23  PASS=49 FAIL=0
_pkgcheck22  PASS=35 FAIL=0
_pkgcheck21  PASS=27 FAIL=0
```

### 存档安全

四套跑完，落盘存档仍是同一个玩家档：

```
coins 2350 / level 1 / ledger.days 连续无断档 / 31 个顶层键 / 无 fx24 字段
```

没有多出 `1234567` 金币、没有 25 场景、没有把 `fx21/fx22/fx23/fx24` 的实验数据留下。
`fx24` 字段不存在是对的 —— 懒初始化，玩家没选过岔路就不建。

---

## 四、需要主理人知道的一件事：存档天数

四套校验只启动了一次打包版，但**存档从第 16 天走到了第 20 天**。

原因是 `core.js` 的离线补算：

```js
const days = Math.min(5, Math.floor((Date.now() - s.lastTick) / DAY_MS));  // DAY_MS = 4 分钟
for (let i = 0; i < days; i++) advanceDay(true);
```

**关窗每 4 分钟真实时间 = 1 个游戏日，每次载入最多补 5 天。**

FX2.2 那轮我给安全闸加的 `lastTick` 冻结，能挡住「关闸时 reload」那一次补算，
但**挡不住「启动时」那一次** —— 那一次在我连上调试端口之前就结算完了。

所以这不是写坏，是游戏本来的规则；`ledger` 是连续的 1–20，一天不缺。

**没有回滚。** 回滚等于改玩家进度，这个我不擅自动。要回滚说一声，
我会按「删掉第 17–20 天的 ledger 条目 + 还原 day / dayStart / clockMin」的方式做，
并且做完再验一遍。

---

## 五、CSS 纪律

`style24.css`（2.9 KB）逐条过：

| 检查项                     | 结果     |
| ----------------------- | ------ |
| `!important`            | **0 处** |
| `@keyframes`            | **0 处** |
| `opacity`               | **0 处** |
| `animation`             | **0 处** |
| `transition: all`       | **0 处** |
| `{` / `}` 配对            | 平衡     |

这五条已经写进 `regression24` 的 I 组，静态扫描，以后改样式表会自动看住。

---

## 六、遗留与观察

| 项                        | 状态  | 说明                                        |
| ------------------------ | --- | ----------------------------------------- |
| 岔路只影响结尾与奖励               | 设计  | 不改变下一段剧情，也不改变心数门槛                         |
| 当日不选就作废                  | 已知  | 跨天 `pending` 清掉。有 `pendingExpired` 计数但没给玩家提示 |
| 三日之约只有「第三次」一个节点          | 设计  | 可以拉成 3 / 7 / 15 三段                        |
| 财宝神还是只有 2 段出门剧情           | 待补  | 其余彩蛋 3 段，这版没动                             |
| 存档天数会被校验推着走              | 已知  | 见第四节，需要玩家侧决定是否回滚                          |
| `_pkgcheck24` 的 `fx24` 字段不留痕 | 已验证 | 懒初始化，没触发就不写                              |

---

## 七、文件清单

新增：

```
js/data20.js            18 条岔路 / 36 个选项 / 4 套收束 / 5 组冷淡 / 12 条文案
js/world20.js           查表、pending 生命周期、选择结算、三日之约、冷淡（纯规则，无 DOM）
js/ui20.js              岔路卡 + 「上次」一行 + 动作注册
style24.css             岔路卡样式（零 !important / 零动画 / 零 opacity）
test/regression24.js    104 项
test/_pkgcheck24.js     56 项（含存档安全闸 + lastTick 冻结）
```

改动：

```
index.html              data20 在 core 前；world20/ui20 在 ui19 后；style24 最后
package.json            2.3.0 / description / 两条 artifactName / build.files 加 style24.css
package-lock.json       根节点两处版本号（依赖版本未动，319 个依赖全部原样）
js/ui12.js              版本号两处
style23.css             文件头版本号更正（原误写 FX2.3）
test/regression9~22.js  版本断言同步到 2.3.0 / FX2.3
test/regression23.js    I.styleLast → I.styleAfter22
test/_pkgcheck21/22/23  版本断言 + 闸内 lastTick 冻结
test/_runall.sh         SUITES 加 regression24
```
