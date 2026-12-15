# 星洛谷狂想曲 FX4.4 更新总览

版本：**FX4.4 / v4.4.0**　发布日期：2026-11-13

这一版是一轮体检。八个真 bug，其中一个能把玩家的图鉴永远卡在 94%。另外补了一个跟这次修复直接相关的新玩法。

---

## 一、先说最要紧的：图鉴永远集不齐

### 现象

图鉴分母写着 318，格子却只有 294 个。玩家把能拿的全拿了，进度条还是停在 92% 左右。

### 根因

同一条鱼被塞进了两次物品表。

- `js/data2.js:620` 把当时**全部**鱼并入 `ITEM_LIST`
- `js/data6.js:193` 又加了一批新鱼
- `js/data6.js:206` 又把 `DATA.FISH` **整表**并了一遍

后面这次把 data2 已经并过的 24 条又推了一遍，于是：

| 量 | 值 | 说明 |
|---|---|---|
| `ITEM_LIST.length` | 407 | 含 24 条重复 |
| `Object.keys(DATA.ITEMS).length` | 383 | 去重后的真实件数 |
| `DATA.collectTotal` | 318 | 按 407 数出来的分母 |
| `World.foundCount()` 的上限 | 294 | 按 id 记，重复只算一次 |

分母按「条目数」算，分子按「不同 id 数」算，中间差的正好是这 24 条。

### 修法

`js/data6.js` 改成只推本文件新增的鱼：

```js
const FX44_FISH_SEEN = {};
ITEM_LIST.forEach(i => { FX44_FISH_SEEN[i.id] = 1; });
DATA.FISH.forEach(f => {
  if (FX44_FISH_SEEN[f.id]) return;
  ITEM_LIST.push({ id:f.id, /* ... */ });
});
```

结果：`ITEM_LIST` 383 / `ITEMS` 383 / `collectTotal` 294，三者对齐，图鉴可以真正集齐。
连带修好的是陈列室里每个分类标签的分母（鱼的标签原来多算了 24）。

---

## 二、坏档会静默清空

### 现象

理论上：进游戏莫名其妙变成新档，进度全没了，也没任何提示。

### 根因

`js/core.js` 的 `load()` 有两个分支会开新档：

- `!Array.isArray(s.plots)` 直接 `state = defaultState()`
- 整个 try 块抛出的任何异常都落到 `catch` → `state = defaultState()`

而 `load()` 里调用了 `advanceDay(true)`（离线补算），`advanceDay` 会走 `CROP_MAP[p.crop].days`。**存档里只要有一个已经下架的作物 id，这一步就抛错** → catch → 空档 → 八秒后 `save()` 把空档写回同一个键。

### 修法

两处，都很小。

1. **认不出的作物按空地处理**。在 `load()` 补格子的地方把 `plots` 过一遍：

```js
state.plots = state.plots.map(p => {
  if (!p || typeof p !== 'object') return { crop:null, growth:0, watered:false };
  if (p.crop && !CROP_MAP[p.crop]) return { crop:null, growth:0, watered:false };
  return p;
});
```

   一个入口治住后面 11 处 `CROP_MAP[p.crop]`（`renderFarm` / `advanceDay` / `onPlotClick` / `harvest` 全在内）。原来只要有一条脏数据，睡觉按钮点了没反应、界面也停更。

2. **坏档不清空**。两个开新档的分支都先留一份原始串：

```js
function stashBrokenSave(raw){
  if (!raw) return;
  try { localStorage.setItem(SAVE_KEY + '.broken', raw); } catch(e){}
}
```

   下次 `save()` 覆盖主键时，坏档还在 `petfarm_save_v5.broken` 里，至少能捞回来。

---

## 三、七海之前的七处小问题

| # | 位置 | 现象 | 修法 |
|---|---|---|---|
| 3 | `world41.js` | 酒馆「刚递出去那杯」卡片标题只有一个杯子图标，没有名字 | `f.last` 补 `name:this.nameOf(gid)` |
| 4 | `world32.js` | 每天头一回进雾港/盐碱滩的拾获用 `Math.random`，刷新能重抽，当天的晶洞可以刷到出 | 改确定性 hash `fx32gift:<day>:<region>` |
| 5 | `world7.js` | 天依海边剧情用现实日历判「今天刚说完」，同一个现实日连睡十天会一直压着不触发 | 统一到 `Diva.dayKey()`（游戏内天数） |
| 6 | `world12.js` | 婚礼与心事件奖励把 `rewardGiven = true` 写在 try 外面，发放失败也标记已发，奖励永久丢失 | 标记移进 try 内，catch 改成 `console.warn` 不再静默吞 |
| 7 | `ui8.js` / `ui9.js` | 两处 `sxAvatar` 都硬编码 `<radialGradient id="sx9g">`，同屏出现两个晟轩时后一个用前一个的渐变 | ui9 那一份改名 `sx9gB` |
| 8 | `world34.js` | 扫雷首点安全区外的空格不够时实际布雷少于配置值，胜利判定仍按配置数算，还剩安全格没翻就通关 | 记 `m.mineReal`，判定按实际数 |

---

## 四、新增：图鉴里程碑

修完第一条之后图鉴才真正能集齐，所以顺手给了它一个收尾。

四档，按完成度结算：25% / 50% / 75% / 100%，分别 600 / 1600 / 3600 / 9000 金币。
不发物品，不往 `ITEM_LIST` 里加东西，所有基数断言不受影响。

- 陈列室顶部多一条进度条和四个档位标记，达成的打勾
- 跨档时自动结算并给一行字，不用手动领，也就不存在死按钮
- 已达成的档位写在 `w.fx44.claimed`，旧档进来自动补默认值
- 结算挂在 `UI.renderWorld` 之后，包的时候继承历史包装标记（`_fx40Wrapped` 等），不影响别的层

新层四件套：`js/data44.js` / `js/world44.js` / `js/ui44.js` / `style44.css`，纯静态样式，无 `!important`、无关键帧、无动效。

---

## 五、验证

```
36 套 / PASS 3800 / FAIL 0
MOBILE_VERIFY 243 / 0
_pkgcheck38 45 / 0
```

六处修复各有独立复现探针（`_verify44.js` 10 项、`_verify44b.js` 13 项），全部实测转绿：

```
PASS V.atlasNoDup        list 383 / items 383 / total 294 / dup 0
PASS V.tavernLastHasName 纪师傅
PASS V.divaDayKeyWrite   d1
PASS V.tavernGiftDeterministic  三次结果一致
PASS V.mineRealMatchesLayout    9x9 配置 10 实际 10
PASS V.badCropSanitized  ghost_crop 与 null 格都被清成空地
PASS V.advanceDayNoThrow 无异常
PASS V.saveKept          金币 4321 保住
PASS F.crossTier25       30% 时发 600
PASS F.noDoublePay       重复检查不发钱
PASS F.fullPaid          100% 共发 14800
```

## 六、产物

| 产物 | 路径 | 体积 |
|---|---|---|
| NSIS 安装包 | `build-FX4.4/星洛谷狂想曲-FX4.4-安装包.exe` | 99,637,727 B（95.0 MB） |
| Android APK | `output/星洛谷狂想曲-FX4.4-Android.apk` | 13,040,377 B（12.4 MB） |

APK 条目 209、`assets/www` 197、`versionCode 440` / `versionName 4.4.0`。

### 实机截图确认

陈列室顶部：进度条 415×111、填充 174px（45%）、四个档位标签一行排开、达成项打勾，
下方分类分母同步变成 `作物 37/37`、`矿物 22/22`、`古物 9/9`、`佳酿 10/10`，
HUD 的图鉴计数从 `134/318` 变成 `134/294`。跨档那一刻的提示也拍到了
`🏛 图鉴 25% · 初见架子 · +600 🪙`。

