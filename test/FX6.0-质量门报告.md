# FX6.0 质量门报告

运行日期 2026-11-20。工程主版本 6.0.0，标签 FX6.0，versionCode 600。本版是全游戏界面体验优化与新增场景深度排查，不新增剧情拍子。

## 一、改动范围

新增 `js/data60.js`、`js/ui60.js`、`style60.css`、`test/regression60.js`、`test/_ux_probe.js`，以及两份设计文档。未改任何旧生产层文件，未 push 硬断言表。

设计过程按 frontend-design 两遍法：`design/FX6.0-界面体验设计计划.md` 先定 token（ink/paper/moss/iris/night/amber）与版式，再逐条对照「通用默认」清单自检；`design/FX6.0-体验问题与修复说明.md` 记录修前/修后探针真实输出。

## 二、修复的问题

| 等级 | 问题 | 根因 | 处理 |
|---|---|---|---|
| P1 | 希望峰/Lab 播片不能用 ESC 退出 | 全局 keydown 只处理空格，播片层无 ESC 绑定 | `ui60.js` 在播片存在时接管 ESC 关闭 |
| P2 | 提示写「点一下继续」，第一次点只补全文 | tip 是 mount 时写死的静态文案，与 `_tw` 状态脱节 | 包装 `nextBeat`，按打字状态切换「点一下显示全文 / 点一下继续」 |
| P2 | 常客来信展开后重绘自己合上 | UI 状态只写在 DOM class，重绘生成新 HTML 时丢失 | `UI60` 记住展开意图，`UI55.letterCard` 生成时带上 class |
| P2 | 走完线仍显示「约见 / 邀一杯」，点了只弹提示 | `cardHTML` 不看 doneAll，始终生成主按钮 | 包装希望峰/Lab 的 `cardHTML`，完成态只留「重读」 |
| P3 | Lab 会议未解锁只说「见完四个人」，没说先见谁 | `meetingHTML` 只有说明和 disabled 按钮 | 显示「还差 N 人」并追加「先去见<第一个未见过的人>」直达按钮 |
| P3 | 新层按钮键盘焦点不可见 | 基础样式多处 `outline:none`，新层无兜底 | `style60.css` 给按钮/chip/选项加 2px 焦点轮廓 |

## 三、修前 / 修后证据

修前（`_ux_probe.js`）：

```text
tip "点一下继续" · afterFirstClick.idx 0 · afterEsc true
letter.afterRender false
done.hopepeak hasMeet true / hasDrink true / hasReplay true
meeting.hasNext false
```

修后：

```text
tip "点一下显示全文" → "点一下继续" · afterEsc false
letter.afterRender true
done.hopepeak hasMeet false / hasDrink false / hasReplay true
meeting.html "Lab 会议 还差 4 人 … 先去见冈部伦太郎"
```

## 四、门禁结果

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | 51 套，`FAIL=0`；`ALL TOTAL=4611 PASS=4660 FAIL=0` |
| regression60 | 26/26，控制台 0 |
| regression59 / 58 / 56 / 57 | 16/16、34/34、30/30、68/68 |
| regression51 单套复测 | 63/63；整批串行超时，隔离单跑绿 |
| 体验探针 `_ux_probe.js` | 6 项问题全部由红转绿 |
| 剧本结构门禁 `_hp_story_check` | 1885/1885，615 拍 / 33 分支 |
| 移动版六视口 `mobile/verify.js` | 403/0 |
| 打包版 asar 实机校验 `_pkgcheck38` | 131/131 |
| 双端逐字节校验 `_artifacts40` | 193/193 |
| 死按钮 `_actcheck` / `_actscan` | 0 / 0 |
| 体检 `_diag41` | bugs=0，consoleErrors=0 |
| 文案门禁 `_fx49_style --gate` | PASS |
| CSS 纪律 style60 | 禁用属性 0 |
| 语法全检 | 新增与改动脚本 0 错 |

过程中抓到并修掉一个自己引入的红项：首版把 `index.html` 里的 `style58.css` 链接替换成了 `style60.css`，导致希望峰 FX5.8 样式未加载，`regression58 S.cssLast` 变红。已改为两条链接并存、style60 最后，并重跑全量转绿。

## 五、版本链同步（六处）

1. `_bumpver.js 5.9.0 6.0.0 FX5.9 FX6.0`：改 package、package-lock、index chip、ui12 与回归版本断言。
2. `AndroidManifest.xml` versionCode 590→600、versionName 5.9.0→6.0.0。
3. `mobile-apk/build-apk.sh` DELIVER 指向 FX6.0-Android.apk。
4. `mobile/verify.js` verChip 链首补 FX60，新增 fx60Version / fx60Loaded；fx59Version 锁历史号。
5. `_pkgcheck38.js` asarVersion 链首补 FX60，fx59Version 锁历史号，fx60Version 断言当前，补 fx60Loaded / fx60Wrap。
6. `_artifacts40.js` FILES / groups 补 data60 + ui60 + style60，新增 order60；`_runall.sh` SUITES 补 regression60；`mobile/www` 重建 279 文件 / 279 precache；`package.build.files` 加 style60.css。

## 六、产物

| 产物 | 体积 |
|---|---|
| NSIS `build-FX6.0/星洛谷狂想曲-FX6.0-安装包.exe` | 109,820,912 B |
| APK `output/星洛谷狂想曲-FX6.0-Android.apk` | 23,344,004 B |

无 portable。

## 七、已知边界

- 本机无 adb 与模拟器，APK 未真机验证。
- 焦点轮廓按桌面键盘习惯设计，触屏上不可见；触屏用户仍靠点击反馈。
- 台词、打字速度、养成门槛未做真人体验测试。
