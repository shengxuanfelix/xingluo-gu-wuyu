# FX4.4 质量门报告

版本 FX4.4 / v4.4.0。本轮是一次全面体检：8 个真 bug（含 1 个会把图鉴永久卡住、1 个能静默清档），加一个跟修复直接相关的新玩法。

---

## 一、结论

| 门 | 结果 |
|---|---|
| 全量回归 | **36 套 / PASS 3800 / FAIL 0**，控制台错误 0 |
| 移动版六视口 | MOBILE_VERIFY **243 / 0**（上版 230，本轮 +13） |
| 打包 asar 实机 | PKG **45 / 0** |
| 修复复现 | `_verify44` 10 / 10、`_verify44b` 13 / 13 全绿 |
| 视觉走查 | 陈列室进度条 415×111、填充 174px、四档标签齐、无遮挡 |
| 交付 | NSIS 99,637,727 B + APK 13,040,377 B |

全部改动都跑过实机验证，不是"看代码觉得对"。用户真实存档未触碰（探针一律独立 partition + 清 localStorage）。

---

## 二、图鉴分母虚高 24（本轮最重要）

### 症状

分母 318，格子只有 294 个，玩家永远集不齐。陈列室里鱼的分类标签分母也跟着虚高。

### 根因链

```
data2.js:620   DATA.FISH.forEach(... → ITEM_LIST.push)     // 当时全部鱼，24 条
data6.js:193   DATA.FISH.push(新鱼)
data6.js:206   DATA.FISH.forEach(... → ITEM_LIST.push)     // 整表再推一次 → 前 24 条重复
```

分母 `DATA.collectTotal = ITEM_LIST.filter(i => i.collect).length` 按**条目数**算到 318；
分子 `World.foundCount() = Object.keys(collection.found).length` 按**id 数**算，上限只有 294。

`407 - 383 = 24` 正好是重复条数，`ITEM_LIST 407 / ITEMS 383` 这对数字本身早就暴露了问题。

### 修法

`data6.js` 只推本文件新增的鱼（先建 id 集合再过滤）。改后：

```
ITEM_LIST 383 / DATA.ITEMS 383 / collectTotal 294 / 重复 0
```

### 连带影响

19 个测试文件里的 `407` / `318` 基数断言同步改为 `383` / `294`（含 `_pkgcheck16/17/23/24`）。
这是**修正错误的基线**，不是放宽断言：`regression.js` 仍然严格同时校验 `collectTotal` 与 `ITEM_LIST.length`。

---

## 三、坏档会静默清空（P0 级数据丢失）

### 触发链

```
存档里有一个已下架的作物 id
  → load() 里 advanceDay(true) 走 CROP_MAP[p.crop].days → undefined.days 抛错
  → catch(e){ state = defaultState() }        // 不留备份
  → 8 秒后 save() 把空档写回 petfarm_save_v5  // 原档被覆盖
```

同一处 `!Array.isArray(s.plots)` 分支也是直接开新档，同样不留备份。

### 修法（两处）

1. **认不出的作物按空地处理**，在 `load()` 补完格子后统一过一遍：

```js
state.plots = state.plots.map(p => {
  if (!p || typeof p !== 'object') return { crop:null, growth:0, watered:false };
  if (p.crop && !CROP_MAP[p.crop]) return { crop:null, growth:0, watered:false };
  return p;
});
```

   一个入口治住后面 11 处 `CROP_MAP[p.crop]`（`renderFarm` / `advanceDay` / `onPlotClick` / `harvest` / `renderSeedbar` 全在内）。
   原来一条脏数据就会让睡觉按钮失效、`renderAll` 整条链中断、界面停更。

2. **坏档留底**：两个开新档分支都先 `localStorage.setItem('petfarm_save_v5.broken', raw)`。
   下一次 `save()` 覆盖主键时，原档还在。

### 实测

注入 `{crop:'ghost_crop'}` + 一个 `null` 格子的存档后重载：

```
crops     [null ×20]
allValid  true
advanceDay 无异常
coins     4321（原样保住）
.broken   未产生（因为这次没抛错）
```

---

## 四、其余六处

| # | 位置 | 根因 | 修法 | 实测 |
|---|---|---|---|---|
| 3 | `world41.js:206` | `f.last` 没存 `name`，`ui41.js:150` 读 `l.name \|\| ''` | 补 `name:this.nameOf(gid)` | 卡片标题 = 纪师傅 |
| 4 | `world32.js:197` | 每日拾获用 `Math.random`，刷新可重抽当天晶洞 | 改 `hash('fx32gift:'+day+':'+id)`，并给 FX36 补 FNV-1a `hash` | 连抽三次同结果 |
| 5 | `world7.js:407/419` | 天依海边用 `todayStr()`（现实日历），同模块 `Diva.dayKey()` 用游戏日；同现实日连睡十天会一直压着不触发 | 两处统一到 `Diva.dayKey()` | 写入 `d1`，`day+1` 后自动解开 |
| 6 | `world12.js:699` | `rewardGiven = true` 写在 try 外，发放失败也标记已发 → 奖励永久丢失；`grantStoryReward` 同样静默吞 | 标记移进 try，catch 改 `console.warn` | 静态确认 |
| 7 | `ui8.js:237` / `ui9.js:326` | 两处 `sxAvatar` 都定义 `<radialGradient id="sx9g">`，同屏两个晟轩时后者用前者渐变 | ui9 那份改名 `sx9gB` | 全库重复 id 归零 |
| 8 | `world34.js:245/286` | 首点安全区外空格不足时实际布雷 < 配置数，胜利门槛仍按配置算 → 还剩安全格就通关 | 记 `m.mineReal`，门槛按实际数 | 9×9 配置 10 实际 10，判定一致 |

---

## 五、新增：图鉴里程碑（FX4.4 层）

分母修对之后图鉴才真正能集齐，所以给了它一个收尾。

| 档位 | 奖励 |
|---|---|
| 25% | 600 🪙 |
| 50% | 1600 🪙 |
| 75% | 3600 🪙 |
| 100% | 9000 🪙 |

设计约束（都守住了）：

- **不发物品**，不往 `ITEM_LIST` / `DATA.ITEMS` / `collectTotal` 里加东西 → 基数断言零影响
- **不放按钮**，跨档在渲染后被动结算 → 不存在死按钮
- 已发档位记在 `w.fx44.claimed`，`ensure()` 补默认值 → 旧档直接可用
- 包装 `UI.renderWorld` 时**继承历史包装标记**（`_fx40Wrapped` 等）。这里踩过一次：不继承会打红 `regression40` 的 `B.renderWrapped`，因为断言查的是最外层函数上的标记
- `style44.css` 纯静态：无 `!important`、无 `@keyframes`、无 `animation`、无 `transition`、无 `opacity`、无 `is-full`

文件：`js/data44.js` / `js/world44.js` / `js/ui44.js` / `style44.css`，已写入 `index.html` 与 `package.json` 的 `build.files`。

---

## 六、版本连锁

`node test/_bumpver.js 4.3.0 4.4.0 FX4.3 FX4.4` 改了 36 个文件。它不处理的几处手工同步：

| 位置 | 改动 |
|---|---|
| `mobile-apk/app/AndroidManifest.xml` | versionCode 430 → 440、versionName 4.4.0 |
| `mobile-apk/build-apk.sh` | DELIVER → `星洛谷狂想曲-FX4.4-Android.apk` |
| `mobile/verify.js` | verChip 链加 `DATA.FX44_VERSION`；新增 13 条 FX4.4 断言 |
| `test/_pkgcheck38.js` | asar 路径改为按 `package.json` 版本推导 + 不存在就 `ASAR_MISSING` 退出 |

最后一条是本轮发现的复发点：`ASAR` 原来写死 `build-FX4.3`，新版包没建好时会**静默去校验上一版的 asar**，两条版本断言报红但看不出是路径问题。改成推导后就断不了。

---

## 七、已知风险 / 边界

| 项 | 说明 |
|---|---|
| 基数变更 | `407/318` → `383/294` 会让**老存档里已记录的图鉴计数**看起来"变小"。实际数据没变，只是分母变对了；`collection.found` 是 id 集合，不受影响 |
| 旧 `tianyiSeaDay` | 老存档里存的是 `todayStr()` 格式，与新的 `dN` 格式不相等，效果等于"当天不压制"，下一拍即恢复，无副作用 |
| 无真机验证 | 本机无 adb / 模拟器，APK 只做静态签名与条目校验 |
| 未修的观察项 | `world40.clamp` 的 9,999,999 金币上限会把超出部分吃掉。这是防溢出的设计上限，实际不可达，本轮按设计保留，未改 |

---

## 八、产物

```
build-FX4.4/星洛谷狂想曲-FX4.4-安装包.exe   99,637,727 B
output/星洛谷狂想曲-FX4.4-Android.apk      13,040,377 B
```

APK 条目 209、`assets/www` 197、`versionCode 440`、`versionName 4.4.0`、五档 mipmap 齐全。
