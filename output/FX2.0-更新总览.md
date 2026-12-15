# 星洛谷狂想曲 FX2.0 更新总览

> 一句话：这一版没加新玩法，加的是"地基"。  
> 你说的「图片挡住文本」，查到最后不是某一页写错了，而是整个界面的层叠关系  
> 从来没有被规定过 —— 图片和文字谁在上面，全看谁后渲染。

---

## 一、这版改了什么

|      | FX1.9      | FX2.0                                                        |
| ---- | ---------- | ------------------------------------------------------------ |
| 立绘   | 15 位真实图    | **16 位**（新增枫哥）                                               |
| 脸特写  | 2 位（天依、晟轩） | **3 位**（+枫哥）                                                 |
| 样式表  | 8 张        | **11 张**（+`style20.css` 加固层、`style21.css`、`style21-art.css`） |
| 回归项  | 1145       | **1384**                                                     |
| 回归套件 | 14 套       | **16 套**（+`regression20.js`、`regression21.js`）               |
| 版本   | 1.9.0      | **2.0.0**                                                    |



---

## 二、「图片挡住文本」到底是怎么查出来的

我改了三次判定口径才敢下结论，过程值得写下来，因为它决定了最后是"打补丁"还是"改结构"。

### 第一版：矩形相交

取所有文字矩形的 `getBoundingClientRect()`，跟所有图片矩形做相交判定。

**结果：177 个状态报"遮挡"。** 明显不对 —— 面板弹出时，背后的整个页面都还在 DOM 里，  
它的文字当然跟弹层里的图片有相交。这个口径量的是"几何重叠"，不是"视觉遮挡"。

### 第二版：文字中心点

改成在每段文字的中心取一个点，看那个点上最上层是谁。

**结果：全部报在 `scrim` 上。** 遮罩层是半透明黑，它确实在文字上面，但那是**设计意图**  
（弹层后面的页面本来就该被蒙住）。而且这时候图片一个都没测出来。

### 第三版：让图片可命中 + 同层比较

找到第二版漏掉图片的原因：`.dva-img` 带着 `pointer-events:none`  
（这是设计如此 —— 头像不该挡住点击）。`elementFromPoint` 按定义跳过这类元素。

于是审计时**临时**把图片的 `pointerEvents` 改成 `auto`，测完还原；  
同时在文字矩形上取左中、中、右中三个采样点，**至少两个点**最上层是 `IMG` 才算遮挡；  
并且要求图片和文字落在**同一层**（同一个 `.sheet` 弹层，或同一个 `.page` 页面），跨层不算。

**结果：`PAIRS=0`。**

也就是说，在真实的 480×720 窗口尺寸下，25 个场景 + 42 个面板共 **67 个状态**里，  
没有一处图片真的画在文字上面。

---

## 三、那为什么你会看到"挡住"？

审计测不出，但截图里确实有东西压着字。我把截图逐张放大核对，找到了三类真问题 ——  
都不是"图片 z-index 太高"，而是**位置和层级没有约定**：

| 现象               | 真因                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 头像贴着文字，看起来像压上去   | 行内头像被 flex 压缩，`.dva` 没有 `flex:none`，文字列没有 `min-width:0`，两个人抢空间                                                                               |
| 右下角徽章凭空消失 / 被切一半 | `style17.css` 的 `.sx-av{overflow:hidden}` 把 `right/bottom` 为负的角标裁掉了                                                                          |
| 内容上挂着一个空胶囊       | `.toast{transition:.24s}` 里的 `.24s` 是 **`all`** 的简写，`visibility` 也在过渡列表里。桌宠窗口常驻后台时 rAF 被节流、过渡不推进 → 摘掉 `.show` 之后它仍然是 `visible`，一个透明胶囊就一直挂在那儿 |

第三条是**真的"盖住文字"**，而且截图里抓到了实证（压在「立冬·水始冰」那一行上）。

---

## 四、所以这版做的是结构性加固

新增 `style20.css`，五节，全部是"规定",不是"修补某个页面"。

### 1. 层级与溢出

```css
.dva, .sx-av, .fx17-face, .art-pt-frame{
  isolation:isolate;   /* 图片和徽章的 z-index 只在框内比较，不会窜到外面 */
  flex:none;           /* 任何 flex 行里都不被压缩 */
}
.dva .dva-img, .sx-av .dva-img, .fx17-face img, .art-pt-img{ z-index:1; }
.dva-badge, .sx-badge, .art-pt-aff, .art-pt-label{ z-index:6; }
.sx-av{ overflow:visible; }   /* 杠掉 style17，角标不再被裁 */
```

`overflow:visible` 之后角标能露出来了，但图片会不会溢出？不会 ——  
图片本身是 `width/height:100%` + `border-radius:50%`，尺寸由容器决定，不靠父级裁切。

### 2. 头像 + 文字同排：文字永远在上面

给 11 个"左头像右文字"的容器统一建层叠上下文：

```css
.dv-hero > .dv-hero-main,
.stage-card > .stage-main,
.sx-hero > *:not(.sx-av),
.gx-hero > *:not(.sx-av),
.pc-head > *:not(.dva):not(.art-pt-frame),
.dv-speak > .dvs-bubble,
.row > .r-main,
.art-rel-row > *:not(.dva),
.fx16-post .fx16p-main,
.fx16w-row .fx16w-main,
.fx-npc .fx17-face-txt{
  position:relative;
  z-index:2;
  min-width:0;
}
```

关键是 `min-width:0`。flex 子项默认 `min-width:auto`，长文本会把行撑宽、  
或者反过来被挤窄到文字跑到图底下；给 0 之后它才会老老实实换行。

另外给 `.dv-hero / .stage-card / .sx-hero / .gx-hero` 加了 9–10px 的 `gap` ——  
贴边太近本身就会被看成"压住"，留出一指的缝，观感问题就没了。

### 3. 圆里取景

方图脸特写（512×512）放进正圆时，原来的 `object-position:50% 14%` 会把头顶切掉：

```css
.dva .dva-img[src*="_face"], .sx-av .dva-img[src*="_face"], .fx17-face img[src*="_face"]{
  object-position:50% 20%;
}
```

全身立绘（512×720）保持原来的偏上取景不动。

### 4. 长文本换行

`.dv-hero-role`、`.gx-hero-t`、`.art-rel-meta` 原来是 `nowrap + ellipsis`，  
长名字会把后面的说明挤没。改成 `white-space:normal; overflow-wrap:anywhere`，  
只有"名字行"保留省略。

### 5. 浮层提示不留残影

```css
.toast{
  visibility:hidden;
  transition:opacity .24s ease, transform .24s ease;   /* 不再用 all */
}
.toast.show{ visibility:visible; }
.toast:empty{ display:none; }
```

`transition` 只列 `opacity` / `transform`，`visibility` 立即切换 ——  
后台窗口过渡不推进也不会留下残影。

---

## 五、枫哥立绘

原图 660×696，有两个坑：**底部 y654–695 是一条 42px 的纯黑条**（截图带进来的），  
右侧 `p` 字附近还有一道深蓝竖线。

处理分四步：

| 步骤   | 参数                                                           | 说明                    |
| ---- | ------------------------------------------------------------ | --------------------- |
| 裁掉黑边 | `crop((0,0,634,654))`                                        | 黑条和竖线一次性切掉            |
| 定尺   | 高 720（宽 698）居中裁 512 宽，`left=93`                              | 横向居中，不切角色             |
| 底部渐隐 | `fade_bottom(canvas, 676, 718)`                              | smoothstep，和另外 15 位统一 |
| 脸特写  | `crop((135,25,535,425))` → 512×512 + `UnsharpMask(1.0, 50%)` | 桂冠到下巴刚好一框             |

产物：

- `assets/portraits/fengge.png` —— 512×720，431,766 字节
- `assets/portraits/fengge_face.png` —— 512×512，310,051 字节
- 旧图备份在 `design/portraits-bak/fengge-FX1.9.png`（不进包）

`js/portrait15.js` 的 `faces` 映射加一行：

```js
faces: {
  tianyi:'assets/portraits/tianyi_face.png',
  shengxuan:'assets/portraits/shengxuan_face.png',
  fengge:'assets/portraits/fengge_face.png'
}
```

涉及枫哥的路径有四处，全部走 `faceOf`：  
林场 `fx-npc` 卡、关系网行、详情页大图（`Portrait14.frame` → `UI14.patchFrameDelegate`）、  
图鉴卡片。

---

## 六、测试

### 新增 `test/regression20.js`（26 项）

- **版本 / 打包 / 挂载（9 项）**：`2.0.0`、lock 两处、两个产物名、desc 含 FX2.0、  
  `build.files` 有 `style20.css`、`index.html` 有且排在 `style19.css` 之后、文件存在。
- **枫哥立绘（5 项）**：`Portrait15.images.fengge` 指向 `fengge.png`、`faceOf('fengge')` 返回 `_face`、  
  其他角色仍正确回落本体、PNG 头解析出 512×720 与 512×512。
- **style20 真生效（7 项）**：`.dva` 的 `isolation` 是 `isolate`、`flex` 是 `0/0`、  
  `.sx-av` 的 `overflow` 不是 `hidden`、徽章不被裁、toast 显示时 `visible` / 隐藏后 `hidden`、  
  `style20.css` 在 `document.styleSheets` 里。
- **契约（3 项）**：`auditStatesCovered ≥ 55`（实际 67）、  
  **`noImageOverText`**（图片不许画在文字上方）、**`noAvatarSpill`**（图片不许超出自己的框）。
- **横向不溢出 / 控制台干净（2 项）**。

`noImageOverText` 扫的是 25 个场景 + 42 个 `open*` 面板，**全量枚举，不是抽样**。  
以后谁再往卡片里塞图片，这一条会直接红。

### 全量

**16 套 / 1384 项 / 0 失败 / 控制台 0 报错。**

`regression17.js` 顺手从 56 项涨到 57：枫哥那条断言原来只认 `fengge.png`，  
加脸特写后放宽成正则，同时新增 `facesForestFenggeFace` 钉住 `faceOf` 真的指向特写。

---

## 七、验证过的地方

- 480×720 真实窗口（`main.js` 的 `WIN_W=480 / WIN_H=720`，`resizable:false`）下逐场景截图。
- 枫哥详情页：新立绘＝桂冠金瞳白衣角色，无黑边、无压字。
- 立绘卡三档尺寸（132×172 / 88 / 56）＋ 圆形头像三档（132 / 88 / 56），  
  构图完整、桂冠没被切、脸居中。
- 晟轩圆形头像：角标不再被裁（改 `overflow` 之前 4 倍放大能明显看到被切一半）。

截图（`test/` 下）：

| 文件                      | 内容                                  |
| ----------------------- | ----------------------------------- |
| `_f20_pack_card.png`    | 立绘卡 132/88/56 三档 + 圆头像 132/88/56 三档 |
| `_f20_pack_theatre.png` | 星海剧院：头像与文字同排                        |
| `_f20_pack_forest.png`  | 苔藓林场：场景栏 + 农田                       |
| `_f20_pack_detail2.png` | 枫哥详情弹层（打字机播放完毕后的最终态）                |

---

## 八、打包与实机

| 项        | 结果                                                                 |
| -------- | ------------------------------------------------------------------ |
| 便携版      | `星洛谷狂想曲-FX2.0.exe` **87.97 MB**                                    |
| 安装包      | `星洛谷狂想曲-FX2.0-安装包.exe` **95.19 MB**                                |
| 输出目录     | `build-FX2.0`（根目录同名副本）                                             |
| asar 白名单 | `style20.css` / `fengge.png` / `fengge_face.png` 均在包内，与本地**逐字节一致** |
| 实机校验     | `test/_pkgcheck19.js` **44 / 44 PASS**                             |
| 真实存档     | **被截图脚本写过一次，已按游戏规则重建**（见下方说明）                                      |

实机校验里有三条是本轮新增的：`style20Loaded`、`toastNoGhost`（摘掉 `.show` 后  
`visibility` 必须立刻是 `hidden`）、`noImgOverText`（在真实运行的打包版里做一次同样的三点采样）。

> **关于真实存档（如实记录）**
>
> `test/_pkgshot21.js` 早期版本为了让初音在截图里出现，直接改了内存态：  
> `state.coins = 12345`、`state.day`、`Diva.rec('tianyi').hearts = 2`、  
> `w.unlockedScenes = DATA.SCENES.map(...)`，随后 `UI.renderWorld(true)`。  
> `renderWorld` 会触发 `saveSoon`，600ms 后把这份内存态写进了真实存档。
>
> 已按游戏自身规则重建并落盘，现在盘上是：  
> `coins 2350`（`_pkgcheck19` 首轮实测的原值）、`unlockedScenes` 14 个  
> （只保留 `World.reqMet(s.unlock)` 为真的）、`divas.tianyi.hearts 0`  
> （`pts 4 / interactions 1 / 只有一天` 按 FX1.5 三条件算出来就是 0 心，  
> 同时把 `fx15.bonds.tianyi.hearts` 一起对齐到 0，避免两层不一致）、  
> 删掉探针顺手建出来的空 `miku` 档。`day 24` / `scene theatre` / `story.chapter 0`  
> 与存档里其它字段（`season.today 2026-11-09`、`ledger` 记到 23 天）自洽，判定为原值。
>
> 根因已修：`_pkgshot20.js` / `_pkgshot21.js` 现在开头先 `save = saveSoon = no-op`  
> 并把 `localStorage` 快照存下来，收尾把快照原样写回再 `location.reload()`。  
> 已复跑验证：截图脚本跑完，盘上仍是 `2350 / day 24 / 14 个场景 / tianyi 0`，  
> 没有被写成 `12345 / 25 个场景`。

---

## 九、说明一下没做的

1. **没有给每个页面单独写补丁。** 层叠关系统一在 `style20.css` 里规定一次，  
   以后新页面只要用同样的类名，自动受保护。
2. **没有把立绘做成 CSS 背景图。** 换成 background 能彻底避免 `img` 遮挡，  
   但会丢掉 `alt`、丢掉 `faceOf` 的回落逻辑，也会让 `is-ready` 那套防"后台不推进"  
   的机制失效。不划算。
3. **`visibility` 立即切换，所以 toast 消失没有淡出。** 这是有意的取舍 ——  
   淡出的代价是"可能留下残影"，而你反馈的正是残影。
4. **角色详情弹层左侧立绘右边留白没有重排。** 那是"立绘卡 + 台词行"的既有结构，  
   把它改成左右两栏要动 6 个 `openNpc` 分支，风险大于收益。本轮只保证不压字、不溢出。

---

## 十、补丁增量（data17 / world17 / ui17 / style21）

上一轮交付的是「地基」，这一轮把内容接了上去。四个新文件全部走增量约定：  
`data17.js` 只放配置、`world17.js` 只放规则、`ui17.js` 只包旧函数，  
`style21*.css` 排在 `style20.css` 之后覆盖。

### 1. 深渊变成第七个山谷外区域

`DATA.MAPS` 从 6 张变 7 张，`abyss` 直接进地图表。顺手补了两个坑：

- `MapSys.def('abyss')` 被包了一层守卫，返回 `null` —— 否则同一张图会被算两次到访，  
  「远方七地」成就按 8 个地图判定，永远差一格。
- `a7_maps` 的 `check` 重写为「排除 abyss 后其余六张都到过」。

### 2. 事件与遗物

|      | FX1.9 | FX2.0       |
| ---- | ----- | ----------- |
| 深渊事件 | 32    | **50**（+18） |
| 深渊遗物 | 19    | **29**（+10） |

`data17` 的事件写的是 `{kind, lines, options[{label, reply}]}`，  
进池子前要翻译成 `{text, opts[{label, result}]}` —— 少了 `opts` 的事件点了没反应。  
遗物这轮补了 `rarity` 与 `bonus`（词表跟 `data15` 一致：energy / draw / damage /  
maxHp / strength），描述末尾带上数值，捡到手里才知道有什么用。

### 3. 社区的家

35 间屋子（可见 29 间），白天按 `where` 归位、18 点后一律回家；  
好感不够时门是「虚掩着，里头有人走动」，不写「好感 X 心解锁」。  
留白亲密对 8 位虚拟歌姬是硬排除 —— 白名单在 `intimacyAllowed` 里，  
不是靠调用方自觉。

### 4. 写信约次日

8 个模板、次日结算、成婚发钥匙、离婚发诀别信。信只存 `{day, templateId}`，  
`checkLetters` 只处理「昨天及更早」，所以当天写的信当天不会响。

### 5. 引导收编

帮助页 10 条老规矩 + 晟轩攻略本 12 条。12 条攻略并进了 `DATA.SX_TIPS`  
（25 → 37，id 为 `g21_*`），走既有的「今日一句」流程，听过才进已听列表。

### 6. 彩蛋门

6 位彩蛋角色没解锁之前，场景卡、关系网、图鉴、记录、社区公告板 /  
贡献榜 / 墙上的名字都不出现 —— 连「？」占位都不给。  
`FX16.posts / board / wall` 是在**数据出口**过滤的，不是改模板。

---

## 十一、这一轮修掉的真 bug

### 1. 星海剧场：洛天依之外的人「达到条件仍然锁着」

这是你报的那条。查下来不是解锁表写错，是**两套时钟在打架**：

| 用的是谁               | 谁在用                              |
| ------------------ | -------------------------------- |
| `state.day`（游戏内天数） | 剧院开演条件、`unlockState`             |
| `todayStr()`（现实日期） | 听歌 / 聊天 / 送礼 / 约会的每日次数、相处值的「隔一天」 |

FX1.5 的相处值门槛是三条件缺一不可：攒够 4 点、互动满 3 次、**至少隔一天**。  
玩家在同一个现实日里连睡十天，前两条都满了，第三条永远不成立 ——  
相处值涨不动 → 天依停在 0 心 → 后面七位全部锁着，而卡片上写着「第 14/2 天」，  
看着条件早就够了。

改法是把歌姬这条链统一到游戏内日历：新增 `Diva.dayKey()`（`'d' + state.day`），  
`listen / chat / gift / date / starNight` 与 `FX15.bondDay('diva')` 全部改读它。  
村民仍按现实日，不动全站社交节奏。

顺带把假提示修了：以前每个结果页都硬写「好感 +1♥」，但真实心数只在攒够相处值时 +1。  
现在 `listen/chat/gift/date` 都返回真实增量 `dh`，结果页附一行  
「相处值 2/4 · 今日已聊 1 次 · 还差 1 回相处」。  
锁定卡也从「只显示一个维度」改成把真正卡住的那条写在最前面。

### 2. 顶栏数字不动

`FX.refreshNumbers()` 把第一次读到的值写进 `data-raw`，**之后永远拿这个缓存算**。  
`renderHUD()` 刚把新金币写进 `textContent`，紧接着 `Hooks.fire('hud')` 触发它，  
它按陈旧的 `data-raw` 格式化后又写回去 —— 金币就停在开局那一笔。  
更糟的是 `setText` 的 `_lastText` 已经更新过，同一个值之后再也不会重写，  
于是这个数字彻底不动了。幸福指数、爪印币、背包数同理。

改成每次以当前文本为准（先剥掉已有的千分位），缓存随之前移。  
`regression13` 加了两条断言钉住：`1,234,567 → 7,654,321` 必须跟着变。

### 3. 好感/约会行被「归位」误藏

`applyPlacement` 按 `[data-id]` 找节点，把不在当前场景的人藏掉。  
但好感列表的「约会 / 聊 / 礼」行也带 `data-id` —— 白天进社交页，  
整个好感列表只剩当前场景的一两个人，约会和花束进度一起消失。  
现在先判断这一行是不是菜单（`rDetail / rTalk / rGift / rEvent / rBouquet /
rPropose / rDate / rHelp`），是菜单就不参与在场判定。

### 4. 攻略本同一页出现两遍

12 条攻略并进 `SX_TIPS` 之后，`patchGuide` 还在往攻略本后面追加一块，  
同一页出现两次，而且追加的那块把没讲过的标题提前亮了出来。  
现在检测到池子里已有 `g21_*` 就跳过追加。

---

## 十二、集成后同步的旧回归口径

FX2.0 的增量会改掉一批 FX1.x 的硬数字，逐条核对后同步（不是放宽，是口径过期）：


| 套件 | 原口径 | 现在的口径 | 原因 |
|---|---|---|---|
| `regression7` | `maps6` = 6 | `maps7` = 7（含 abyss） | 深渊进地图表 |
| `regression7` | 满级即全图开 | 满级 + `story.chapter = 2` | abyss 场景解锁是 `ch:2` |
| `regression8` | 每日上限用 `todayStr()` | 用 `Diva.dayKey()` | 计日键统一 |
| `regression9` | `tips25` = 25 | `tips37` = 37 | 攻略 12 条入池 |
| `regression9` | tip.tag 白名单 12 项 | +「攻略」 | 新分类 |
| `regression16` | `fx16Posts ≥ 3` | `≥ 2` | 彩蛋门滤掉未解锁角色的动态 |
| `regression17` | 未解锁彩蛋给「？」占位 | 完全不出现 | FX2.0 的彩蛋门更严 |
| `regression18/19` | 遗物 19 / 事件 32 | 29 / 50 | 增量内容 |
| `regression18` | 事件每个选项必须有 hint | 迁移事件（`_fx21`）豁免 | 原文只有 label + reply，不替作者编提示 |
| `regression13` | — | 新增 HUD 数字跟随、千分位稳定 2 项 | 钉住本轮修复 |

`regression21.js` 的分组在这一轮被重写过（B 深渊 / C 归位 / D 的家 /
E 写信 / F 引导 / I 两套时钟），断言从 240 收敛到 210 —— 旧稿里有一批是
围绕同一个 helper 变量的重复读取，重建时按「一个真实契约一条」重写，
并补了 12 条专门盯本轮 bug 的断言（含 `I.bondGrowsNextGameDay`、
`I.mikuUnlocksAtTwoHearts`、`B.relicBonusEffective`）。
