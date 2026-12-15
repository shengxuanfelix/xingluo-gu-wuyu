# 星洛谷狂想曲 FX5.2 更新总览

版本：**FX5.2 / v5.2.0**　发布日期：2026-11-16

这一版不加玩法，只做上线前的第二轮体检。**八处修复，其中两处是数据安全与注入。**

上一版（FX5.1）已经做过脏档自愈和挂单价区间，这一轮换个角度从三条线重扫：
存档与迁移、输入与注入、状态机与资源。三条线共注入 137 种脏档、7 类注入载荷、
18 条奖励路径连点、25 个场景 411 个动作全集点击。

---

## 一、导入存档失败会把坏档写进磁盘（最要命）

### 现象

导入一份「看着合法、实际会炸」的存档：界面提示「导入失败，已保留原存档」，
但**磁盘上已经是导入内容了**。此时强杀进程再启动，读进来的就是那份坏档。

### 根因

`applyImport()` 里的 `save()` 写在整个流程的**中段**：

```
state = 导入内容
...
save();                        ← 磁盘在这一步就被覆盖了
Hooks.fire('stateReset')
buildFarm()
renderAll() / renderNotes() ...  ← 任何一步抛错
catch → 只回滚了内存
```

`catch` 里 `state = JSON.parse(backup)` 只把内存还原，磁盘已经是导入内容。
而回滚后的内存不会主动写盘，所以下次启动读的是坏档。

### 修法

先把界面全部重建完，**最后**才落盘；回滚也走同一套清洗（`JSON.parse` 出来的对象
没有 FX4.0 钱包访问器，直接赋值会把访问器丢掉）。

```js
Hooks.fire('stateReset', { import:true });
buildFarm();
renderAll(); renderTodos(); renderNotes(); renderSettings(); renderTimer();
save();                                  // ← 挪到最后
```

实测：人为让导入流程在渲染阶段抛错，磁盘字节完全不变，内存回到导入前。

---

## 二、导入的存档能往界面里塞标签

### 现象

`world.playerName` 写一段 `<img src=x onerror=...>`，进农庄和账本页会执行。
`day` 写一段 HTML，进村镇执行，而且写盘、重启后仍在。

### 根因

这两处都在**输出点裸拼**：

| 位置 | 代码 |
|---|---|
| `ui5.js:51` / `ui5.js:727` | `'... ' + PlayerName.get() + ' 的农庄'` |
| `ui2.js:169` | `'第 ' + state.day + ' 天'` |

`PlayerName.set()` 会把 `<>` 剔掉，但**`get()` 直接返回原值**——导入通道绕过了 `set()`，
于是过滤形同虚设。`state.day` 更没有类型约束，存档里写什么就拼什么。

### 修法（两层，各一处）

1. **清洗放在 `PlayerName.get()`**。它被 56 处调用，改这一处等于全站生效：

```js
clean(raw){
  return String(raw == null ? '' : raw).replace(/[<>"&\n\r\t]/g, '').trim().slice(0, 8);
},
get(){
  if (!state || !state.world) return this.DEFAULT;
  const name = this.clean(state.world.playerName);   // 导入的也一起洗
  return name || this.DEFAULT;
}
```

2. **把 `state.day` 归一成有限整数**（见下一条）。它变成数字之后，
   全项目几十处 `'第 ' + state.day + ' 天'` 的拼接点自动安全。

实测：注入 `playerName:'<img src=x onerror=window.__XSS=1>'` 后进农庄与账本，
`window.__XSS` 保持 0，页面里 `img[src=x]` 数量为 0。

---

## 三、读档脏值：第 -3 天、第 Infinity 天、季节配色失效

### 现象

存档里 `day` 是 `0` / `-3` / `1.5` / 非数字时：

- HUD 显示「第 0 天 · undefined」，季节名变 `undefined`
- `#app` 挂上 `season--1`，整页配色失效
- `day:1e999` 时睡一觉后 `day` 变 NaN，**永不自愈**

### 根因

`load()` 直接把存档字段并进 `state`，只补缺失项，不做类型归一。
`core.js` 里 `state.season` 靠 `(day-1)%40` 算，负数和 NaN 都会算进非法区间。

### 修法

在 `sanitizeLoadedState()` 里一处归一：

```js
const dayN = Math.floor(Number(state.day));
state.day = (isFinite(dayN) && dayN >= 1) ? dayN : 1;
```

金币、体力、等级、经验同理（金币不归一还会造成「内存修成 150、磁盘写着 `"abc"`」的分裂）。

---

## 四、一条 null 便签能让整个界面不响应

### 现象

`notes:[null]` 的存档读进来后，标签页点不动、设置打不开、自动保存也不跑了。

### 根因

`renderNotes()` 里 `state.notes.slice().sort((a,b) => a.pinned - b.pinned)`——
`a` 是 `null` 时抛 TypeError。`renderNotes` 在 `boot()` 的同步链上，
它一抛，**后面所有初始化都不执行**（标签页事件、设置、定时保存）。

`load()` 里原来只有 `if (!Array.isArray(state.notes)) state.notes = []`，
只校验容器不校验元素。

### 修法

```js
const keepObjs = arr => Array.isArray(arr)
  ? arr.filter(x => x && typeof x === 'object' && !Array.isArray(x)) : [];
state.notes = keepObjs(state.notes);
state.todos = keepObjs(state.todos);
```

实测：注入 `[null, 合法项]` 后 notes 剩 1 条，标签页点击正常。

---

## 五、`farmLevel` 一丢，田里 30 块作物连根拔

### 现象

存档有 50 块地、每块都种着东西，但 `world.farmLevel` 缺失时，读档后只剩 20 块，
**30 块已种作物直接消失**，而且不写 `.broken` 备份（因为没抛错）。

### 根因

```js
const want = DATA.plotsFor(state.world.farmLevel || 0);   // farmLevel 丢 = 0 级 = 20 块
state.plots.length = want;                                // 一刀切到 20
```

`want` 只按「当前等级应该有多少地」算，从不考虑「玩家实际有多少地」。

### 修法

取「当前等级应有」与「实际已有」的较大者，再夹到全解锁上限：

```js
const wantLv = DATA.plotsFor(state.world.farmLevel || 0);
const capAll = Math.max(DATA.plotsFor(0), DATA.plotsFor((DATA.EXPANSIONS || []).length));
const want = Math.min(capAll, Math.max(wantLv, state.plots.length));
```

- 正常档：`length === wantLv`，结果不变
- `farmLevel` 丢失：保住 50 块
- 脏档塞 1000 块：夹到上限，渲染不会爆

实测：50 块全种 → 读档后 50 块、50 块都有作物。

---

## 六、读档与导入各写一份清洗（结构性）

原来 `load()` 和 `applyImport()` 各有一套字段兼容代码，行为还不一致：
`load()` 能把带 null 地块的档修好，导入却直接失败。

现在抽成 `sanitizeLoadedState(s)`，两条通道共用。附带效果：

- 只把「什么都没有」的档当空档开新局（原来缺 `plots` 就整档丢弃）
- 缺字段的档走清洗，尽量保住进度

---

## 七、两处小问题

| 位置 | 现象 | 修法 |
|---|---|---|
| `world.js collectBarrel` | 桶里存着已下架的配方 id 时，`r.id` 抛错在 `splice` 之前 → 桶永久占位，每次点都报同一个错 | 认不出配方就清桶并提示，不再拿 `r.id` |
| `core.js` 睡觉按钮 | 没有防连点，一次快速双击直接推两天，作物/委托/体力全按天滚 | 同一次事件循环只算一次（`setTimeout(0)` 解锁） |

---

## 八、验证

```
43 套 / PASS 4417 / FAIL 0
MOBILE_VERIFY 362 / 0
_pkgcheck    112 / 112
_verify52     11 / 11
```

`_verify52.js` 是这一轮的复现探针，11 项全部实测转绿：

```
PASS A1.dayString      day:"x"   → 1（number）
PASS A2.dayZero        day:0     → 1
PASS A3.dayFloat       day:1.5   → 1（整数）
PASS A4.notesFiltered  [null,合法] → 1 条
PASS A4.tabAlive       标签页可点
PASS A5.plotsKept      50 块全种 → 50 块全留
PASS A6.noXss          名字塞 HTML → __XSS 0、img[src=x] 0
PASS B1.sleepOnce      连点 5 次 → 只推 1 天
PASS B2.barrelCleared  未知配方 → 桶清空、不抛错
PASS B3.importNoDiskPollute  导入中途炸 → 磁盘字节不变
PASS B3.importRollback       内存回到导入前
```

## 九、产物

| 产物 | 路径 | 体积 |
|---|---|---|
| NSIS 安装包 | `build-FX5.2/星洛谷狂想曲-FX5.2-安装包.exe` | 99,697,940 B（95.1 MB） |
| Android APK | `output/星洛谷狂想曲-FX5.2-Android.apk` | 13,148,860 B（12.5 MB） |

APK 条目 239、`assets/www` 226、`versionCode 520` / `versionName 5.2.0`。

## 十、顺手修的工具链

回归脚本本身也治了两处，否则"跑一遍全绿"这件事不可信：

1. **每套独立 userData**（`--user-data-dir`）。原来所有套共用玩家真实的
   `%APPDATA%\stardew-pet-farm`，既是污染风险，也会被上一次跑残留的 GPU/Network
   缓存拖垮——缓存坏掉时 Electron 卡在启动，整套挂住不返回。
2. **单套超时**（默认 240s，`SUITE_TIMEOUT` 可覆盖）。一套卡住原来会让整批出不了
   结论，现在标 `TIMEOUT` 继续跑，其余套的结论仍然有效。

