# AGENTS.md — 星洛谷狂想曲（给任何 AI 工具 / 新协作者的入口）

> 这个文件是**跨工具协作的单一入口**。无论用 WorkBuddy、dsh、Cursor、Claude Code 还是手改，
> 开工前先读完这一页。细节在 `docs/PROJECT-MEMORY.md`（项目记忆）与 `test/FX*-质量门报告.md`（各版验收）。
>
> 工程根目录：`D:\WorkBuddy\farm-pet`（Windows / Git Bash）。**不要用 workspace 下的旧副本。**

---

## 1. 项目是什么

Electron 桌面养成游戏《星洛谷狂想曲 · 山谷物语》。纯静态前端：`index.html` + `js/*.js` + `style*.css`，
无打包步骤、无框架、无构建产物依赖。同时有移动版（`mobile/www/`，纯浏览器代码）与 Android APK。

当前版本看 `package.json` 的 `version` 与 `index.html` 里的 `ver-chip`，两者必须一致。

---

## 2. 架构铁律（违反会红，别试探）

**增量分层，只加不改。**

| 层 | 职责 | 约束 |
|---|---|---|
| `data*.js` | 纯配置 | 只往全局 `DATA` 追加新字段；不含 DOM / 定时器 / 副作用 |
| `world*.js` | 规则 | 无 DOM；包装旧函数时必须继承 `_fx*` 标记 |
| `ui*.js` | 界面 | 注册 `UI.actions` 或包装渲染函数；同样继承标记 |
| `style*.css` | 样式 | 纯静态；**禁** `!important / @keyframes / animation / transition / transform / opacity / is-full`（注释里也别写） |

- 新 `data*` 挂在 `core.js` 之前；新 `world*/ui*` 挂在依赖之后、`boot.js` 之前；新 CSS 放最后并写进 `package.json` 的 `build.files`。
- **包装必须继承标记**：`Object.keys(prev).forEach(k => { if (k.indexOf('_fx') === 0) wrapped[k] = prev[k]; })`，然后置自己的 `_fxNNWrapped = true`。不继承会打红 `regression40` 等老套。
- 桌面与移动必须**逐字节一致**：改 `js/` 后跑 `python mobile/build.py` 重建 `mobile/www/`。
- 按钮不要裸 `data-id`，会进摆放系统被删；统一 `g: / f: / x: / s: / n: / z:` 前缀。
- 新层注释里**不要出现 `window.` 字样**（`_wrapscan.js` 会当违规抓）。

**硬断言表不许 push**：`SCENES 25 / NPCS 20 / PERSONA 28 / 立绘 16 / MAPS 9 / ITEM_LIST 383 / ITEMS 383 / collect 294 / 卡 60 / 遗物 29 / 事件 50 / 歌姬 8 / 深渊路线 4 / 契约 5 / DIVAS.events 35`。
新内容一律独立常量 + 包装。

---

## 3. 验收命令（改动后跑这些，全绿才算完）

纯 Node，秒级，**每次改完先跑这三个**：

```bash
node test/_static79.js     # 静态门禁（语法/加载序/SW/禁词/双端一致）
node test/_wrapscan.js     # 包装标记自动发现
node test/_designcheck.js  # 设计令牌与禁用属性
```

Electron 门禁，串行，别并发（两个批次同时跑会挂死）：

```bash
SUITE_TIMEOUT=180 bash test/_runall.sh                    # 87 套回归
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron mobile/verify.js   # 六视口
env -u NODE_OPTIONS -u ELECTRON_RUN_AS_NODE ./node_modules/.bin/electron test/_pkgcheck38.js  # 打包 asar 实机
node test/_artifacts40.js                                  # 产物清单
```

`_runall.sh` 已内置：每套独立 `--user-data-dir`（不碰真实存档）+ 单套超时。
汇总行只认 `TOTAL=` 开头；`regression6` 只输出 `PASS n / FAIL n`，算总数时少 49 项，以 PASS 为准。

---

## 4. 版本与打包（每版必做，双端）

```bash
# 1) 版本连锁（会改 30~40 个文件；含 FX数字_VERSION 的行会被跳过，需手工处理，见下）
node test/_bumpver.js <旧ver> <新ver> <旧标签> <新标签>

# 2) 手工同步（bumpver 不管这些）
#    mobile-apk/app/AndroidManifest.xml  versionCode / versionName
#    mobile-apk/build-apk.sh             DELIVER 文件名
#    mobile/verify.js                    verChip 链 + 新层断言
#    test/_pkgcheck38.js                 asarVersion 链 + 版本断言
#    test/_static79.js / _artifacts40.js 新层文件清单
#    test/_runall.sh                     新套件登记

# 3) 重建移动版
python mobile/build.py

# 4) APK（需要 Pillow）
PATH="/c/Users/11152/AppData/Local/Programs/Python/Python311:$PATH" bash mobile-apk/build-apk.sh

# 5) NSIS
NODE_OPTIONS=--max-old-space-size=4096 CSC_IDENTITY_AUTO_DISCOVERY=false \
  ./node_modules/.bin/electron-builder --win --x64 \
  -c.directories.output=build-FX<版本> -c.electronDist=node_modules/electron/dist
```

产物路径固定：
- `build-FX<版本>/星洛谷狂想曲-FX<版本>-安装包.exe`
- `output/星洛谷狂想曲-FX<版本>-Android.apk`

**不发 portable。禁止 `rm -rf build-*`。** 本机无 adb / 模拟器，APK 从未真机验证，报告里必须如实写。

---

## 5. 调试与验证的硬规矩

- **静态可疑 ≠ 真 Bug**。必须构造真实输入跑过。历史上多次"静态 P0"被实测证伪。
- **探针报错先怀疑探针自己**：方法名、字段名、选择器写错是常态（`Romance` 不是 `Pets`，`b.start` 不是 `b.started`，作物 id 是 `parsnip` 不是 `crop_parsnip`）。
- 验证清洗逻辑，必须把脏值放进 JSON 走 `applyImport()` / `load()`，**直接写内存会绕过清洗链，得到假阴性**。
- 注入存档后 reload 前，要把 `save` / `saveSoon` 掐成空函数，否则 `beforeunload` 一次保存就把注入内容覆盖回去。
- 换 DOM 帧用 CDP（`Page.captureScreenshot`），`capturePage()` 抓的是合成缓存首帧。
- 真实玩家存档在 `%APPDATA%\stardew-pet-farm`，**只读快照，绝不回滚**。校验一律用隔离 partition / 临时 userData。

---

## 6. 协作约定（多工具同时开工时）

1. **同一时间只让一个工具改 `js/` 与 `index.html`。** 没有 git 的自动合并，两边同时写就是静默覆盖。
2. 交接前跑完第 3 节的门禁，把结果（PASS/FAIL 数字）写进 `docs/PROJECT-MEMORY.md` 或当日日志。
3. 接手方第一件事：`package.json` 版本 + `ver-chip` + 跑三道纯 Node 门禁 + 看最近一份 `test/FX*-质量门报告.md`。
4. 版本号只由一个人 bump。bump 前确认工作树干净（或已用 git 提交）。
5. 交付文档四件套：`output/FX<n>-更新总览.md`、`test/FX<n>-质量门报告.md`、`test/FX<n>-回归日志.txt`、`test/FX<n>-移动版验证.txt`。

---

## 7. 上下文指针

| 想知道 | 看 |
|---|---|
| 项目长期规则、踩过的坑 | `docs/PROJECT-MEMORY.md` |
| 某一版修了什么、怎么验证的 | `test/FX<版本>-质量门报告.md` |
| 美术风格与 UI 令牌 | `design/星洛谷狂想曲-美术风格提案与UI评审.md` |
| 优化路线图与待办 | `design/FX8.x-优化与创新路线图.md` |
| 内部迭代轮次状态 | `test/ITERATION_STATE.json` |
| 存档结构 | `js/core.js` 的 `defaultState()` / `sanitizeLoadedState()` |
