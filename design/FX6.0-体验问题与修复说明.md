# FX6.0 体验问题与修复说明

## 方法

用隔离探针 `test/_ux_probe.js` 实际跑，先记录修前现象，再改，再跑同一探针。下面两段都是真实输出，不是纸面推导。

## 修前（真实输出）

```json
{
  "cine": {
    "tip": "点一下继续",
    "typing": true,
    "afterFirstClick": { "typing": false, "idx": 0 },
    "afterSecondClick": { "idx": 1 },
    "afterEsc": true
  },
  "letter": { "cardExists": true, "opened": true, "afterRender": false },
  "done": { "hopepeak": { "hasMeet": true, "hasDrink": true, "hasReplay": true, "cleared": true } },
  "meeting": {
    "html": "Lab 会议 四个人都在的时候，有些话才说得完。 先把四个人的面都见一遍。",
    "hasNext": false
  }
}
```

## 问题、根因、修复

### 1. 播片 ESC 关不掉（P1）

- **根因**：全局 keydown 只处理空格；`UI56/UI57` 没有为自己注册 ESC 退出，只有「收起」按钮能关。
- **修复**：`ui60.js` 注册 keydown，检测到 `fx56Cine` 或 `fx57Cine` 存在时调用对应 `close(false)`。不改其他模块的 ESC 行为。
- **修后**：`afterEsc: false`、`labEscClosed: true`。

### 2. 「点一下继续」第一次只补全文（P2）

- **根因**：`nextBeat()` 在打字中会先 `clearInterval` 并补完文本，不推进拍子；tip 是 mount 时写死的静态文案，和当前状态脱节。
- **修复**：包装 `UI56.nextBeat` / `UI57.nextBeat`，每拍后根据 `_tw` 更新 tip。打字中显示「点一下显示全文」，补完后显示「点一下继续」。
- **修后**：`tipTyping: "点一下显示全文"`、`tipReady: "点一下继续"`。

### 3. 来信展开态被重绘冲掉（P2）

- **根因**：`UI55.open()` 只给当前 DOM 节点加 `fx55-open`；`UI22.prepCard()` 重绘后生成全新 HTML，class 不在字符串里。
- **修复**：`UI60` 记住展开意图，`UI55.letterCard()` 生成 HTML 时若意图为展开则带上 class。这是临时 UI 状态，不入存档，重载后回到收起。
- **修后**：`letter.afterRender: true`。

### 4. 走完线还留无效按钮（P2）

- **根因**：`UI58.cardHTML` / `UI57.cardHTML` 不管 `doneAll`，始终生成「约见 / 邀一杯」；点下去只由规则层回一句「这一段走完了」。
- **修复**：包装两个 `cardHTML`，完成态移除 meet/drink 按钮，只留「重读」。规则层没动，只是界面不再摆无效入口。
- **修后**：`hasMeet: false`、`hasDrink: false`、`hasReplay: true`。

### 5. 会议没解锁时没有下一步（P3）

- **根因**：`UI57.meetingHTML()` 未就绪时只展示一段说明和一个 disabled 按钮；玩家知道「见完四个人」，但不知道先见谁。
- **修复**：包装 `meetingHTML()`，扫一遍 `w.fx57.people`，算还没见过的人数，显示「还差 N 人」，并追加「先去见<第一个未见过的人>」直达按钮。
- **修后**：`html` 变为「Lab 会议 还差 4 人 先把四个人的面都见一遍。 先去见冈部伦太郎」，`hasNext: true`。

### 6. 键盘焦点不可见（P3）

- **根因**：基础样式里多处 `outline:none`，新增场景按钮没有 `:focus-visible` 兜底。
- **修复**：`style60.css` 给新层按钮、筛选 chip、选项统一 2px 琥珀色轮廓。零动画、零禁用属性。

## 没有改的

- 没改任何剧本、台词、分支、角色名册和硬断言表。
- 没碰 FX5.5/FX5.6/FX5.7/FX5.8/FX5.9 的生产文件；全部走独立层 `data60/ui60/style60`。
- 没让 ESC 影响其他弹层：监听只在希望峰/Lab 播片存在时生效。
