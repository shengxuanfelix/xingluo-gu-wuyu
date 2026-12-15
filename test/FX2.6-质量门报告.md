# 星洛谷狂想曲 FX2.6 质量门报告

> 2026-11-10 · v2.6.0 · 基线 FX2.5 / v2.5.0
> 覆盖：纸条上门与爽约判定、手机全屏改横屏、平板适配、双端交付规则变更。

---

## 一、总览

| 门 | 结果 |
|---|---|
| 全量回归（Electron） | **22 套 / PASS 2080 / FAIL 0 / BAD none**（汇总 `TOTAL=2031` 少算 regression6 的 49 项，以 PASS 为准） |
| 新增 `regression27` | 135 / 135 |
| 移动版实机冒烟 | **115 / 115**（六视口） |
| 打包版实机校验 | **8 套 318 项全过** |
| Windows 安装包 | 95,282,144 B，仅 NSIS，无 portable |
| Android APK | 8,250,442 B，v1/v2/v3 签名有效 |
| asar | 123 项，新增四文件全部入包 |
| 真实存档 / 用户进程 | **未触碰** |

---

## 二、逐套回归明细（`test/FX2.6-回归日志.txt`）

| 套件 | PASS | 套件 | PASS |
|---|---:|---|---:|
| regression | 67 | regression17 | 57 |
| regression6 | 49 | regression18 | 104 |
| regression7 | 83 | regression19 | 103 |
| regression8 | 94 | regression20 | 26 |
| regression9 | 67 | regression21 | 211 |
| regression10 | 46 | regression22 | 131 |
| regression11 | 44 | regression23 | 111 |
| regression12 | 66 | regression24 | 104 |
| regression13 | 130 | regression25 | 119 |
| regression15 | 157 | regression26 | 95 |
| regression16 | 81 | **regression27** | **135** |

`ALL TOTAL=2031 PASS=2080 FAIL=0`；`regression6` 只输出 `PASS 49 / FAIL 0`，汇总脚本的 `TOTAL` 会少算它，属既有格式差异。

**一处值得记录的变化**：多套老回归的 PASS 数比 FX2.5 高了 4~9 项。原因不是新增内容，而是以前 `pkg.build.portable.artifactName` 这一行会在 `try` 块里抛异常，被 `catch → ok('pkgRead', false)` 吞掉，**后面的断言整段没跑到**。本次改成 `nsisName` + `noPortable` 后，8 套恢复了完整覆盖。

---

## 三、新增套件 `regression27.js`（135 项）

分组：A 数据契约 / B 规则层 / C 日切保护（不自动爽约）/ D 唯一爽约路径 / E 待会儿与重开 / F 界面层 / G 存档兜底 / H 不剧透 / I 挂载、CSS 纪律、交付配置（Node 侧只读）。

核心断言：

- `FX23.dayGate._fx27Wrapped === true`，且 `FX23.rollDoors._fx27Wrapped` 为假——**只包装 dayGate，不碰 rollDoors**。
- 造一个过夜 `promise` → `dayGate()` → `promise` 仍在、`day` 刷成今天、`stats.missed === 0`、`missed` 映射为空、剧情队列无 `fx23:missed:`。
- 再跨 3 天，人还在门口，一次爽约都不记。
- `FX23.decline()` 之后 `missed.lewis === 1 && stats.missed === 1`；`FX23.meet()` 只加 outings、不新增爽约。
- `defer()` 后 `promise` 原样、`auto=false`、missed 不变；`reopen()` 后 `auto=true`。
- 浮层三按钮、常驻条挂 `#app`、每帧巡检幂等、四个 `UI.actions.fx27*` 已注册。
- 脏存档（`visits:null` / `stats:[]` / `deferredDay:'x'`）能被 `ensure()` 重建。
- 静态检查：`style27.css` 零 `!important`、零 `@keyframes`、零 `opacity:`、零 `animation`、零 `transition:all`；`style27.css` 为最后一张；`package.json` 无 `portable`、`win.target` 只 `nsis`；APK `versionCode=260`。
- 不剧透：strip 注释后检查 `触发条件 / 五十 / 九十五 / 仓鼠 / 乐天 / 枫树满格 / 数到` 等词表。

### 首跑 2 项失败

| 失败 | 性质 | 处理 |
|---|---|---|
| `D.meetNoMissed` | 测试断言写错 | FX2.4 起 `FX24` 包装 `meet()` 会让「空等次数」衰减，这是既有设计；改成只断言「不新增爽约」 |
| `G.dirtyRebuild` | **真 bug** | `FX27.ensure()` 只判 `typeof === 'object'`，数组 `[]` 和字符串 `deferredDay:'x'` 会漏网；补 `Array.isArray` 与类型/有限数校验 |

修完 135/135。

---

## 四、移动版六视口验证（`mobile/verify.js`，115 项）

自带临时 HTTP 服务，随进程起停，不依赖常驻预览服务（主理人已取消 `node mobile/serve.js 8123`，本轮未重启）。

| 视口 | scale | 画布 | 判定 |
|---|---:|---|---|
| 手机竖屏 398×852 | 0.8728 | 398×600 | 居中、无溢出 |
| 手机横屏 916×414 | 0.6017 | 274×414 | 高度撑满、左右居中 |
| 横屏全屏开 | 0.6017 | 274×414 | `fx-mob-full`、`UI4.full`、`settings.full` 同步，退出浮标可见 |
| 横屏全屏关 | 0.6017 | 274×414 | 状态复位、浮标隐藏 |
| 平板竖屏 800×1280 | 1.7544 | 800×1207 | 宽度铺满、`data-device=tablet` |
| 平板横屏 1280×800 | 1.1628 | 530×800 | 高度撑满、`data-orient=landscape` |

每个视口都验 `canvasCentered`、`bodyFlex`（直接抓 `body.is-full{display:block}` 这个老 bug）、`noOverflow`、`noDesktopFullClass`、`noBrowserFullscreen`。

### 验证侧踩的坑（均已修）

1. 首跑 113/115：`tabletLandscape` 的 `orientLandscape` / `noOverflow` 失败——`show:false` 的 Electron 窗口连续改尺寸时没派发 resize，`fit()` 没重算。真实设备由 window resize + 原生 `onConfigurationChanged` 双触发，不受影响；验证里加 `resize(win,w,h)` 显式刷一次。
2. helper 定义在顶层却引用了闭包内的 `win` → `win is not defined`，改成传参。
3. 静态检查里误写了一句 Python 语法 `(WWW / f).exists()` 到 JS 中，改成 `fs.existsSync(path.join(...))`。
4. `mobile.js` 的 `screen.orientation.unlock()` 返回非 Promise 时不该把 `locked` 置真，已修正。

### 构建期隔离

`mobile/build.py` 复制桌面样式表后，把 **183 处** `is-full` 类名整体替换为 `desk-full-off`，并断言替换后所有桌面副本里 `is-full` 归零；`mobile.css` 手写覆盖表跳过替换，只保留两行防御性反覆盖。SW 缓存名改成按 www 内容算 SHA-256 指纹（本次 `xingluogu-mobile-070e631b6028`），不再写死 `'FX25'`。

---

## 五、打包版实机校验（8 套 / 318 项）

| 套件 | PASS | 套件 | PASS |
|---|---:|---|---:|
| `_pkgcheck19` | 44 | `_pkgcheck24` | 56 |
| `_pkgcheck21` | 28 | `_pkgcheck25` | 35 |
| `_pkgcheck22` | 35 | `_pkgcheck26` | 34 |
| `_pkgcheck23` | 49 | `_pkgcheck27` | 37 |

合计 **318 项全过**。`_pkgcheck27` 在打包版上重建了完整链路：过夜约定不被自动结算 → 浮层与常驻条出现 →「待会儿」不结算 → 点条重开 →「今天不去了」才记爽约并清场。

`_pkgcheck26` 首跑 `forestCardAfterJump` 失败：隔离假档里枫哥未解锁，林场找人卡本就不该出现；真实存档里他已解锁所以 FX2.5 时能过。按项目规矩改成进度无关不变量「卡出现与否 === 解锁与否」，复跑 34/34。

### 为什么这次没启动 win-unpacked 的 exe

主理人本机正开着安装版游戏（5 个进程，15:24 启动），而 `main.js` 把 userData 硬编码到 `%APPDATA%\stardew-pet-farm` 且有单实例锁。直接起第二个 exe 会撞锁，按进程名清理又会误杀玩家正在玩的游戏。

改用 `test/_cdp_stub26.js`：让 Electron 以**临时 userData + 独立 partition** 直接加载 `build-FX2.6/win-unpacked/resources/app.asar/index.html`。代码字节与安装包一致，存档完全隔离；校验结束用后台任务 ID 单独停掉宿主，CDP 9339 已关闭。全程**没有执行任何按进程名的清理命令**。

---

## 六、存档安全与现状

- 本轮所有打包版校验都在临时假档上进行，`GATE` 快照写回 + `lastTick` 钉当下 + `location.reload()` 的安全闸保持不变。
- 桌面版全量回归一律用独立 `partition`（含新增 `reg27`），页面内掐断 `save / saveSoon / World.save`。
- **真实存档未被读写、未回滚**。`day 34 / coins 1301 / community` 等状态保持原样（离线补算 4 分钟 = 1 游戏日是既有机制，不是存档损坏）。
- 主理人的 5 个游戏进程保持运行，未清理。

---

## 七、产物与结构校验

### Windows

- `build-FX2.6/星洛谷狂想曲-FX2.6-安装包.exe` — 95,282,144 B。
- 构建日志只有 `building target=nsis`，`build-FX2.6` 下无便携版 exe；`package.json` 已删 `build.portable`，`win.target` 只 `nsis`。
- asar 123 项：`\js\data23.js`、`\js\world23.js`、`\js\ui23.js`、`\style27.css` 全部命中，`\style26.css` 等前序文件齐全。
- `style27.css` 是最后一张样式表；`data23.js` 在 `core.js` 前，`world23.js`/`ui23.js` 在 `boot.js` 前且位于各自前序模块之后。

### Android

- `output/星洛谷狂想曲-FX2.6-Android.apk` — 8,250,442 B，130 条目，`assets/www` 118 文件。
- `aapt2 dump badging`：`versionCode='260' versionName='2.6.0'`、`sdkVersion:'21'`、`targetSdkVersion:'29'`，五档 launcher 图标齐全（160/240/320/480/640）。
- 签名 `Verifies` + v1/v2/v3 全 true；zip 无损坏，无 `header mismatch` 警告。
- dex 由 `javac --release 8 → d8` 生成，新增 `@JavascriptInterface`、`setOrientation`、`onConfigurationChanged`、`IMMERSIVE_STICKY` 编译通过。

---

## 八、文件清单

**新增（桌面 FX2.6）**
`js/data23.js`、`js/world23.js`（FX27）、`js/ui23.js`（UI27）、`style27.css`、`test/regression27.js`、`test/_pkgcheck27.js`

**新增（移动 / 校验）**
`test/_cdp_stub26.js`、`mobile/www/mobile.css`（重写）、`mobile/www/mobile.js`（重写）、`mobile/verify.js`（重写）、`mobile/build.py`（构建期隔离 + 缓存指纹）、`mobile-apk/app/src/.../MainActivity.java`（旋转桥 + 沉浸）、`mobile-apk/build-apk.sh`（多档图标 + 产物名）、`mobile-apk/app/AndroidManifest.xml`（平板声明）

**版本连锁**
`package.json` / `package-lock.json` / `index.html` / `js/ui12.js` / 各套回归版本断言行，全部走 `node test/_bumpver.js 2.5.0 2.6.0 FX2.5 FX2.6`；历史模块常量 `DATA.FX2x_VERSION` 保持不变。

**文档**
`output/FX2.6-更新总览.md`、`test/FX2.6-质量门报告.md`、`test/FX2.6-回归日志.txt`

---

## 九、未覆盖 / 已知限制

- 本机无 adb / 模拟器，APK **未做真机安装验证**；真机 WebView 行为需侧载实测。
- 浏览器/PWA 版无法强制旋转时，`screen.orientation.lock` 会失败并提示「请把手机横过来」；APK 走原生桥不受影响。
- 桌面窗口专属的「置顶 / 开机自启 / 托盘」在移动版仍隐藏。
