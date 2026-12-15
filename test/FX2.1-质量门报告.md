# 星洛谷狂想曲 FX2.1 质量门报告

> 版本 `2.1.0` / 代号 FX2.1 / 窗口 480×720 / Electron 33.4.11  
> 结论：**放行**。17 套回归 1516 项全过，打包版实机 62 项全过，真实存档未被写脏。

---

## 一、总览

| 项目 | 结果 |
| --- | --- |
| 回归套件 | 17 套 |
| 回归项 | **1516**（FX2.0 为 1384） |
| 失败 | **0** |
| 页面 console 报错 | 0 |
| 打包版实机校验 | `_pkgcheck22` 35 项 + `_pkgcheck21` 27 项，全过 |
| asar 资源 | 103 项，`data18.js / world18.js / ui18.js / style22.css` 均在包内 |
| 产物 | 便携 88,028,207 B / 安装包 95,243,745 B |

### 逐套明细

| 套件 | 项数 | 失败 | 说明 |
| --- | --- | --- | --- |
| regression | 67 | 0 | 初版基线 |
| regression6 | 49 | 0 | 农场/物品基线（自身不打印总数） |
| regression7 | 83 | 0 | |
| regression8 | 94 | 0 | |
| regression9 | 67 | 0 | |
| regression10 | 46 | 0 | |
| regression11 | 44 | 0 | 打包配置 / 版本标记 |
| regression12 | 66 | 0 | |
| regression13 | 130 | 0 | HUD 数字 / 社交 |
| regression15 | 157 | 0 | 深渊 FX1.5 |
| regression16 | 81 | 0 | 餐厅 / 社交 |
| regression17 | 57 | 0 | 立绘 |
| regression18 | 104 | 0 | 深渊 FX1.8 三段式 |
| regression19 | 103 | 0 | 深渊 FX1.9 不确定性 |
| regression20 | 26 | 0 | FX2.0 遮挡审计 |
| regression21 | 211 | 0 | FX2.0 社区 / 剧院 |
| **regression22** | **131** | **0** | **FX2.1 新增** |

---

## 二、新增套件 regression22（131 项）

| 组 | 内容 | 覆盖点 |
| --- | --- | --- |
| A | 数据契约 | 4 路线 / 5 契约 / 6 级声望 / 2 件兜底旧物 / 每日配置 / 文案键 |
| B | 路线真的改规则 | 段数 4·2·3·3、敌人生命与伤害倍率、事件权重、`nodesPerFloor` 随路线走 |
| C | 旧物第七件 | 从 vault 挑、不占六件名额、已在六件里不重复加成、vault 记账 |
| D | 契约 | 每条契约的 mod 生效、金币/声望系数、deckCap、carryOff |
| E | 声望 | 六级阈值、`awardRun` 计分、升级事件、`metaGrowth` 并入 |
| F | 今日深渊 | 种子稳定/换日变化、进出快照还原、`Math.random` 还原、奖励只发一次 |
| G | 血量夹紧 | 负上限后不越界、不为负、计数器递增 |
| H | 基线不破坏 | 4 条路线各跑一整局到第 12 层 + 老基线数值不变 |
| I | 界面契约 | 准备页四按钮、规则条、圆点数量、旧路线卡已撤、区域卡下潜中隐藏 |
| J | CSS 纪律 | `style22.css` 无 `!important` / 无 `@keyframes` / 无入场动画 / 括号配平 / 挂载顺序 / build.files |

### 整局模拟（H 组实测）

| 路线 | 步数 | 到第几层 | 事件节点 | 战斗节点 | 遗物 |
| --- | --- | --- | --- | --- | --- |
| 不选 | 36 | 12 | 3 | 14 | 1 |
| 稳着走 | **48** | 12 | 7 | 14 | 1 |
| 抄近路 | **23** | 12 | 2 | 6 | 1 |
| 听一听 | 36 | 12 | **16** | 4 | 6 |

四条路线都走通 12 层，无血量越界、无异常退出。

---

## 三、修掉的 bug

| # | 现象 | 根因 | 修法 |
| --- | --- | --- | --- |
| 1 | 当前生命 80 / 上限 74 | 三条改上限的路径只堵了一条：事件有夹紧，遗物与契约没有 | 把夹紧挂到 `FX18.maxHp()` 取值处，任何来源降上限都立刻回落；`giveRelic` 对削上限遗物再补一次「显式夹紧 + 计数」 |
| 2 | 路线/旧物选了不生效 | FX2.0 只写了 UI 与存档字段，引擎侧没人读 | `nodesPerFloor / scaleEnemy / genChoices / relicBonus / metaGrowth` 全部接 `mod()` |
| 3 | 旧物列表列的是全库前六件 | `relicOptions()` 拿运行中的 `relics` 当池子，下潜一开始就是空 → 回落到全库 | 新增 `w.fx22.vault` 记账，从「拿到过的」里挑，排除本局六件已有的 |
| 4 | 重开后事件池变浅 | `restartRun()` 没清 `seen` | 重开时一并清空 |

### 为什么 bug 1 值得单独说

它不是显示错误。`w.fx18.hp` 是会被写进存档的字段，80 会跟着存档活到下一次启动。  
而且它只在「血满 + 摸到削上限遗物」时出现，正常玩很容易漏。

因此没有选择「再补一个 `normalize()` 调用点」，而是把不变量放在取值的地方：

```js
F18.maxHp = function(){
  const mx = self._orig.maxHp();
  if (!self.flags.hpFix) return mx;
  const r = F18.ensure();
  if (typeof r.hp === 'number' && isFinite(r.hp) && r.hp > mx){
    r.hp = mx;
    self._profile.clampFixed++;
  }
  return mx;
};
```

幂等、无递归（`normalize()` 调 `maxHp()`，`maxHp()` 不再回调 `normalize()`）。

---

## 四、打包版实机校验

### `_pkgcheck22.js`（35 项）

样式表真的加载（`style22.css` 在 `document.styleSheets` 里）、`FX22/UI22` 存在、
4 路线 5 契约 6 声望、`_wrapped` 17 处包装、段数随路线变、血量夹紧、旧物从 vault 挑、
声望三级映射（0→Lv1 / 70→Lv3 / 999→Lv6）、今日深渊种子稳定且进出还原、
准备页四个按钮注册齐、规则条与圆点数量、旧路线卡已撤、区域卡下潜中隐藏。

### `_pkgcheck21.js`（27 项）

FX2.0 的 7 张地图 / 12 层 / 50 事件 / 29 遗物 / 3 条老路线 / 35 个家 / 37 条小贴士、
初音解锁、HUD 数字千分位 —— 全部仍然成立，未被 FX2.1 打歪。

### 存档安全

两套脚本都走安全闸：

```js
window.save = window.saveSoon = window.World.save = no-op;   // 开口
... 内存里造状态、渲染、断言 ...
localStorage.setItem(快照); location.reload();               // 同一同步块收口
```

跑完读回真实存档：`coins 2350 / day 34 / weather snow / 场景 14 个`，与跑之前一致。

---

## 五、CSS 纪律

`style22.css` 全部满足：

- 无 `!important`
- 无 `@keyframes`、无入场动画（后台 `rAF` 被节流，`fill-mode:both` 会把元素钉死在 `opacity:0`）
- 无 `opacity:` 声明
- 花括号配平
- `.scene-head{flex-wrap:wrap}` 保底，避免「谷底深渊」被压成竖排

---

## 六、遗留与观察

| 项 | 说明 | 处置 |
| --- | --- | --- |
| FX2.0 的 `relicOptions` 返回全库前六件 | 语义不理想，但那张卡在 FX2.1 已撤（`UI21.routeCardHTML` 返回空），无用户可见路径 | 保留原样，避免动老回归契约 |
| FX2.0 的 3 条路线表 | `FX21.routeOptions()` 仍返回 3 条，FX2.1 的 4 条走自己的 `FX22.routes()` | 有意保留，只桥接「当前选的是哪条」 |
| 深渊后期数值曲线 | 12 层通关在 Lv.1 声望下仍偏难 | 观察，留给下一版 |
