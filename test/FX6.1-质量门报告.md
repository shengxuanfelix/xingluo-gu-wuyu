# FX6.1 质量门报告

版本：6.1.0 / versionCode 610 / FX6.1
范围：希望峰与 Lab 界面深化（data61 / ui61 / style61），修 4 个确证 Bug + 3 处信息增强 + 1 处层级修正。

## 一、门禁结果汇总

| 门禁 | 结果 | 说明 |
|---|---|---|
| 新层回归 regression61 | 25/25 PASS，控制台 0 | 覆盖标题勘误、完成态按钮、地点人数、上次见面、会议计数、切页关播片、静态 |
| 相关旧回归 56/57/58/59/60 | 30/30、68/68、34/34、16/16、26/26 全 PASS | 版本断言锁历史后全绿 |
| 全量回归 _runall | 52 套 FAIL=0；BAD 仅 regression51(timeout) | 总 4636 项 |
| regression51 隔离单跑 | 63/63 PASS，控制台 0 | 整批串行超时是已知环境限制，单跑通过 |
| 剧本门禁 _hp_story_check | 1885/1885 PASS，BEATS=615，CHOICES=33 | 剧本一字未动 |
| 文案门禁 _fx49_style --gate | GATE=PASS，硬禁令 0 | 去 AI 味与禁用词检查通过 |
| 按钮门禁 _actscan | 疑似无响应按钮 0 | 新按钮均有处理器 |
| 六视口 mobile/verify | 405/405 PASS，FAIL=0 | 见 FX6.1-移动版验证.txt |
| 打包版校验 _pkgcheck38 | 133/133 PASS | 版本链、包装标记、文件存在 |
| 双端产物 _artifacts40 | 201/201 PASS | NSIS + APK 逐字节校验 |
| 按钮动作 _actcheck | 无死按钮 | — |
| 体检 _diag41 | bugs=0，consoleErrors=0 | — |
| CSS 禁词 | 0 | style61 无禁用属性 |

## 二、版本连锁

- package.json version → 6.1.0；AndroidManifest versionCode 610 / versionName 6.1.0
- build-apk.sh DELIVER、_runall.sh 套件表、mobile/verify.js verChip 与 fx61 断言
- _pkgcheck38 asarVersion 前缀链、fx61 版本/加载断言
- _artifacts40 FILES、index61 分组、order61 顺序断言
- regression60 / _pkgcheck38 / mobile/verify 中 fx60 版本断言锁回 6.0.0（历史层，避免 bump 跟到当前版本）

## 三、修复证据（实测，非静态猜测）

诊断探针 `test/_deep_probe.js`，修后复核 `test/_deep_verify.js`，隔离存档实跑。

| 项 | 修前 | 修后 |
|---|---|---|
| 播片标题 | 「空标签」 | 「名牌还空着」 |
| Lab 头背景 | 透明（浅绿底浅字） | rgb(44,38,54) 深色底板 |
| 推荐卡按钮 | data-act=fx58Meet「去见」 | fx56Replay「重读」 |
| 角色按钮尺寸 | 32×18 / 42×18 | 40×26 / 60×26 |
| 地点 chip | 「全部」 | 「全部 · 16」 |
| 角色卡信息行 | 无 | 16 张卡均有「还没见过」 |
| 会议计数 | 无 | fx61-mt-seen 存在 |

详细修前修后与设计规格见 `design/FX6.1-UI规格与落地清单.md`、`design/FX6.1-体验问题与修复说明.md`。

## 四、边界与风险

- 剧本 615 拍 / 33 分支、硬断言表、歌词、彩蛋线、七海线规则全部原样；金币与结晶产出恒 0。
- 所有包装冷路径、继承 `_fx*` 标记；未碰重入热路径。
- 「上次见面」在 day=1 不显示「昨天见过」，边界正确。
- APK 本机无 adb / 模拟器，仍未真机验证。

## 五、交付物

- NSIS：`build-FX6.1/星洛谷狂想曲-FX6.1-安装包.exe` — 109,823,218 B
- APK：`output/星洛谷狂想曲-FX6.1-Android.apk` — 23,348,304 B
- 四件套：`output/FX6.1-更新总览.md`、`test/FX6.1-质量门报告.md`、`test/FX6.1-回归日志.txt`、`test/FX6.1-移动版验证.txt`
- 设计文档：`design/FX6.1-UI规格与落地清单.md`、`design/FX6.1-体验问题与修复说明.md`
