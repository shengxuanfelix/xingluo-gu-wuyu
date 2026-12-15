# 星洛谷狂想曲 FX3.6 · 质量门报告

> 版本：3.6.0 / FX3.6
> 门类：交付门（入口可达性）+ 内容门（人设）+ 发布门
> 判定：**PASS**（上一版的交付级 bug 已修，并补了量化断言）

---

## 一、上一版为什么会「找不到网吧」

FX3.5 的入口是这么加的：

```js
bar.insertAdjacentHTML('beforeend', '…🎮 网吧…');
```

场景条 `#sceneBar` 是横向滚动容器：量出来 **clientWidth 336px、scrollWidth 467px**。
追加到末尾的按钮 `offsetLeft = 430`，完全在可视区之外；条子上没有滚动提示，
玩家不会去横向拖动。地图的「全部场景」也搜不到它（`FX29.mapEntries` 里没有 netcafe）。

结论：元素存在 ≠ 玩家看得见。**这是交付级 bug，不是功能缺失。**

## 二、修法：三条路一起补

| # | 入口 | 实现 | 回归断言 |
|---|------|------|----------|
| 1 | 场景条 | 紧跟 `.scene-chip.active` 后面插入 | `C.chipInBar` + `C.chipVisible` |
| 2 | 地图搜索 | 包装 `FX29.mapEntries`，追加 netcafe 条目（10 个关键词） | `C.mapEntry` + `C.mapSearchKeys` |
| 3 | 镇子页面 | 包装 `UI.townHTML`，底部加一张入口卡 | `C.townCard` |

`C.chipVisible` 用的是 `getBoundingClientRect` 与条子矩形比对，不是「元素存在」：

```js
rc.left >= rb.left - 1 && rc.right <= rb.right + 2
```

实测 left 55 / right 106 / 条宽 336 —— 落在可视区里且有富余。

---

## 三、特殊婚礼

| 项 | 落地 |
|----|------|
| 触发条件 | `名字 === '日向创'` 且两件信物都在，且未婚 |
| 明确不管的 | 好感（aff 0 也能求）、戒指、老婚姻系统的任何字段 |
| 求婚入口 | 柜台卡「💍 求婚」→ 确认弹层 → 婚礼播片 |
| 婚礼播片 | 20 拍，晟轩 + 伊洛到场，「新婚快乐，日七99」各念一遍，切婚纱 CG，加粗居中「愿与你纵横七海，请伴我阅遍千秋。」，日向三段告白，她收尾 |
| 礼成 | `married = true`、`weddingDay` 记录、`tier()` 变 `wife`、柜台挂「♥ 妻子」、台词换新婚档 |
| 不可重复 | `canPropose()` 婚后恒 false；婚礼本没有「跳过」键 |

### 两件信物

| id | 名字 | 来源 |
|----|------|------|
| `nanami_console` | 七海千秋的游戏机 | 彩蛋正片结尾她塞给你 |
| `nanami_token` | 七海千秋的内裤 | 同上 |

**不进 `DATA.ITEMS`**（383 条 / collectTotal 318 是硬断言），走独立的 `DATA.FX38_KEEPSAKE`，
存在 `w.fx38.keepsake`。柜台卡里以「她给的两样东西」两个小胶囊展示。

婚礼账本同样只在 `w.fx38`：`DATA.ROMANCE`、`world.marriage`、戒指相关字段一个字没动。

---

## 四、人设与文案

婚礼台词沿用她的一贯语气：句子短、不确定时补一句、关键时刻反而干净。

> 「今日，山谷作证。」
> 「这一对，一个把日子过成了存档，一个把存档当成了日子。」——晟轩
> 「新婚快乐，日七99。」——伊洛 / 晟轩
> **愿与你纵横七海，请伴我阅遍千秋。**
> 「我爱你。以后我们要创造出很多回忆啊。」
> 「那我要先记一下。这个存档，我不想弄丢。」

「绝望 / 贾巴沃克岛 / 学级裁判」依旧只允许出现在旁白（`H.nanamiNoForbidden` 守着）。

---

## 五、回归覆盖（regression38，150 → 184 项）

新增 / 改动的断言：

| 组 | 断言 | 用途 |
|----|------|------|
| A | `A.asset_wedding` | 婚纱 CG 入库 |
| C | `C.chipInBar` / `C.chipVisible` / `C.mapEntry` / `C.mapSearchKeys` / `C.townCard` | 三条入口都真的能用 |
| H | `H.eggFinish`（改为读 `.ok`）/ `H.eggGivesKeepsake` | 彩蛋收尾发信物 |
| J | 24 项：`keepsakeList` / `keepsakeNames` / `noPropWithout` / `givenAll` / `nameStillBlocks` / `canPropose` / `ignoreAff` / `proposed` / `wifeTier` / `weddingDay` / `noDouble` / `weddingLen` / `weddingShengxuan` / `weddingYiluo` / `weddingBless`×2 / `weddingVow` / `weddingHinata` / `weddingHinata2` / `weddingCg` / `overlay` / `noSkipOnWedding` / `cgSrc` / `bigCls` / `bigText` / `closed` / `stillMarried` / `eggNotBumped` | 信物与婚礼全链路 |

---

## 六、实机验证（`test/_probe39.js`）

| 检查 | 结果 |
|------|------|
| 场景条可见性 | chip left 55 / right 106 / 条宽 336 → visible |
| 地图 | `search('网吧')` 命中 1 条，label「网吧」 |
| 镇内卡片 | `.fx38-town` 存在且带「进去坐坐」 |
| 从卡片进入 | `scene === 'netcafe'` |
| 彩蛋收尾 | 两件信物 true/true，`canPropose()` true |
| 求婚按钮 | 存在，柜台两个信物胶囊 |
| 婚礼播片 | 20 拍，`_kind='wedding'`，无「跳过」键 |
| 婚纱 CG | `assets/portraits/chiaki_wedding.jpg`，display flex 居中 |
| 加粗台词 | `class="fx38-cine-txt big"`，文本完全一致 |
| 礼成 | `married=true`、`weddingDay=1`、`tier='wife'`、tag「♥ 妻子」、求婚按钮消失 |
| 控制台 | 0 报错 |

截图：`test/_shot39-towncard.png`、`_shot39-keepsake.png`、`_shot39-wedding-cg.png`、`_shot39-wedding-vow.png`。

---

## 七、门判定

| 门 | 结论 | 依据 |
|----|------|------|
| 交付门（可达性） | **PASS（复检）** | 三条入口 + 量化可见性断言；上一版 FAIL 的根因写进报告 |
| 内容门（人设） | PASS | 婚礼台词与彩蛋台词同源同语气；违禁词仍只在旁白 |
| 静态红线 | PASS | 硬断言表全未变；信物不进 `DATA.ITEMS` |
| 回归 | PASS | 33 套 / PASS 3429 / FAIL 0 |
| 移动版 | PASS | 205/205；175 文件 / 13.30 MB |
| 打包 | PASS | `_pkgcheck38` 27/27 |

### CONCERNS

1. **婚礼不可重看。** 礼成后 `canPropose()` 恒 false，想看第二遍只能读旧档。
   缓解：这是刻意的——婚礼是一次性的落点；播片没有跳过键，也不会因为误触而错过。
2. **七海不进老婚姻系统。** 她不会出现在村里的婚姻流程、`DATA.ROMANCE` 或村长册子的其他分支里。
   缓解：这条线独立记账（`w.fx38.married`），不影响任何老规则与老存档；柜台有「♥ 妻子」标。
3. **场景条仍然放不下全部入口**（条宽 336、内容 467）。这次只保证「网吧」在可视区内，
   再往后加入口就会再次挤出去。
   缓解：把地图搜索做成了主入口（`FX29.mapEntries`），场景条只当快捷方式。

---

## 八、遗留

- 婚礼播片没有配音与 BGM 切换（项目暂无这条管线）。
- 婚纱 CG 是静态一张；如果以后要「抱起来转一圈」这类演出，得改成多帧。
- `_bumpver.js` 仍不处理 `versionCode` 与 `_pkgcheck` 里的 `DATA.FXxx_VERSION`，每次改版都要手工补两处。
