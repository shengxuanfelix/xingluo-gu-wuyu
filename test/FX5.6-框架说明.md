# FX5.6「希望峰学园」框架说明

> 本轮只搭基础结构与布局，不展开剧情文案、不做立绘精修、不打包。
> 版本仍 5.4.0（本层 FX5.6 已挂载未 bump）。

## 一、16 人编制（总人数 16，不是 11）

| 分组 | 人数 | 角色 | 状态 |
|---|---|---|---|
| 第一批 | 5 | 日向创、狛枝凪斗、澪田唯吹、罪木蜜柑、边古山边古 | 设定图已到 |
| 第二批 | 5 | 九头龙冬彦、贰大猫丸、花村辉辉、十神白夜、左右田和一 | 设定图已到 |
| 第三批 | 5 | 小泉真昼、西园寺日寄子、七海千秋、索妮亚·内瓦麦、终里赤音 | 设定图已到（本轮补入） |
| 扩展位 | 0 | — | 16 人已全部落位 |

合计 16 名可攻略角色，全部已落位、零占位。名册固定顺序，后续补文案只按 id 填，不重排位置。七海千秋已另有 FX38 网吧独立剧情线，希望峰里只加展示卡位与好感骨架，不动其原有线。

**立绘↔人名对照表**：`output/希望峰学园-立绘对照表.pdf`（含内嵌缩略立绘，供目视核对）。重出命令：`env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_make_roster_pdf.js`。

## 二、本轮做了什么

- **希望峰场景**：虚拟场景 id `hopepeak`，顶栏加「🏫 希望峰」入口，可进入。包装 `UI.renderScene` / `renderSceneBar` / `World.sceneUnlocked`，`keep()` 继承 `_fx*` 标记，不碰热路径。
- **16 卡位网格**：11 名有立绘、5 名占位，用同一个 `cardHTML` 渲染。实测 16 张卡全部 `168×236`、图区 `100%×150px`，有图卡与占位卡尺寸位置样式完全一致。
- **好感度账本**：`w.fx56.people[id] = {afford, metDay, lastMeet, seen}` 逐字段归一，只写独立命名空间，金币/结晶零产出。约见/邀酒入口先给"框架就位、剧情待补"提示。
- **立绘**：11 张设定图按统一比例裁中间立绘区，缩放进 512×720 透明画布，落在 `assets/portraits/hopefpeak/<id>.png`。已逐张目视核对，无接错、无混入表情框或文字区。

## 三、占位符与后续替换方法

- 扩展位在名册里是 `{ id:'slot12'…slot16, hasArt:false }`。
- 占位卡显示「扩展位 N/16 → 设定图待提供」，图区为灰底虚线盒，与有图卡同尺寸。
- **替换步骤**（下批图到了）：
  1. 把新立绘裁成 512×720，命名 `assets/portraits/hopefpeak/<新id>.png`；
  2. 在 `data56.js` 的 `FX56_ROSTER` 里把对应 `slotN` 改为 `{ id:'<新id>', name:'…', title:'…', hasArt:true, no:N }`；
  3. 其余不用动——卡位、布局、好感账本、场景入口全自动适配。

## 四、剧情扩展位（下轮填）

每人预留 5 段相处 + 多分支攻略链的结构。当前 `world56.js` 的 `meet(id)` / `drink(id)` 是空壳入口，`w.fx56.people[id].seen[]` 已留好记录位。下轮按七海式逐字演绎（script 拍子 + 打字机 + 关键选项）填内容，只改 world56/ui56 的对应函数，架构不用动。

## 五、改动文件

新增：`js/data56.js`、`js/world56.js`、`js/ui56.js`、`style56.css`、`assets/portraits/hopefpeak/*.png`（11 张）、`test/_hp_probe.js`（骨架探针）
修改：`index.html`（4 挂载点）、`package.json`（build.files）、`test/regression55.js`（cssLast 改相对顺序，与新表共存）、`style56.css`（顶栏 chip 收紧）

## 六、验证

- 骨架探针：16 卡 / 11 图 / 5 占位、账本 16 人全零、场景接管与动作注册在位、包装链 `_fx54/_fx55` 继承、金币结晶零变动 —— 全绿。
- 几何核对：16 卡 `168×236`、图区 `100%×150px`，全部一致。
- 硬断言表零变动：SCENES 25 / NPCS 20 / ROMANCE 8 / PERSONA 28 / ITEMS 383 / collect 294 / events 35。
- 全量回归：见 `test/FX5.6-回归日志.txt`。
