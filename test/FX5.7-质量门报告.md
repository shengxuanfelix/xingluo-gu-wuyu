# FX5.7 质量门报告

运行日期 2026-11-19。工程主版本 5.7.0，标签 FX5.7，versionCode 570。本版把悬置的 FX5.5 / FX5.6 / FX5.7 三层一起收口交付。

## 一、改动范围

新增 `js/data55~57` 系列、`world55~57`、`ui55~57`、`style55~57`，其中 FX5.7 为 Lab 场景四名角色与剧本。`index.html` 挂载 data55~57 在 core 前、world/ui 在对应层后 boot 前、样式最后；`package.json.build.files` 含 style55~57。

未改任何旧生产层逻辑，未 push 任何硬断言表。所有新增内容金币产出恒 0。

## 二、剧本优化

两批剧本（希望峰 16 人 / Lab 4 人）先还原成纯台词逐段通读，再定点改写，改完再通读一遍。

- 希望峰批：通读后判定人设与弧光达标，上一轮已完成去套路润色，本轮不为改而改，维持原样。
- Lab 批：五处定点改动（桥田结局伏笔收半步、会议坦白拆节奏加停顿、桥田自我介绍改口吻、会议补认知桥、通用手势换具体动作）。改后自读抓出一处「跳」与「一动不动」矛盾的病句并修正。
- 两条回归断言因台词字面变化失配（`我撒了谎`→`是我撒的谎`、会议拍数 19→22），按新口径更新，属测试口径调整非产品缺陷。
- 详细问题与修改理由见 `design/FX5.7-剧本优化说明.md`。

## 三、门禁结果

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | 48 套，`FAIL=0`，`BAD: none` |
| regression57（Lab 全链路，隔离假档） | 68/68，控制台 0 |
| regression55 / 56（历史批次） | 50/50、30/30 |
| 剧本结构门禁 `_hp_story_check` | 1885/1885，615 拍 / 33 分支 |
| 移动版六视口 `mobile/verify.js` | 397/0 |
| 打包版 asar 实机校验 `_pkgcheck38` | 122/122 |
| 双端逐字节校验 `_artifacts40` | 169/169 |
| 死按钮 `_actcheck` / `_actscan` | 控制台 0 / 静态扫无新增 |
| 体检 `_diag41` | bugs=0，consoleErrors=0 |
| 文案门禁 `_fx49_style --gate` | PASS，硬禁令 0 |
| 语法全检（新层 + 校验脚本） | 0 错 |
| CSS 纪律（style55~57） | 禁用属性 0 |

## 四、版本链同步（六处）

`_bumpver.js` 从 5.4.0/FX5.4 连锁到 5.7.0/FX5.7，改了 20 个文件（version / package-lock / artifactName / index chip / 各回归版本断言等）。以下六处手工同步：

1. `AndroidManifest.xml` versionCode 540→570、versionName 5.4.0→5.7.0。
2. `mobile-apk/build-apk.sh` DELIVER 指向 FX5.7-Android.apk。
3. `mobile/verify.js` verChip 链首补 FX57/56/55，补 fx57Version 与 fx55/56/57 静态结构断言、labPortraits、fx57Order；fx54Version 锁历史 5.4.0。
4. `_pkgcheck38.js` asarVersion 链首补 FX57/56/55，fx54/55/56Version 锁历史号、fx57Version 断言当前，补 pkgStyle55/56/57。
5. `_artifacts40.js` FILES / groups 补 55/56/57 四层与两份剧本文件，新增 order55/56/57 顺序断言。
6. `mobile/www` 用 `python mobile/build.py` 重建，270 文件 / 270 precache，SW 缓存名按内容哈希。

## 五、过程中修掉的红项

| 红项 | 根因 | 处理 |
|---|---|---|
| regression53 `B.current` | bump 把历史层版本断言跟到 5.7.0，运行时 FX54_VERSION 恒为 5.4.0 | 锁历史号 5.4.0 |
| regression54 `B.data` | 同上，FX54_VERSION 被 bump 跟到 5.7.0 | 锁历史号 5.4.0 |

两条均为版本断言口径问题，无功能回归。

## 六、产物

| 产物 | 体积 |
|---|---|
| NSIS `build-FX5.7/星洛谷狂想曲-FX5.7-安装包.exe` | 109,814,161 B |
| APK `output/星洛谷狂想曲-FX5.7-Android.apk` | 23,327,003 B |

无 portable。NSIS 较上版增大约 10 MB，来自 20 张角色立绘与剧本层。

## 七、已知边界

- 本机无 adb 与模拟器，APK 未真机验证。
- 615 拍 + Lab 139 拍未做真人朗读，打字速度 22ms 待人耳确认。
- `need` / `aff` 门槛按剧本累计静态推算，未跑真实养成速度压测。
- 文案门禁脚本清单止于 data49，data55~57 的新文案由回归内的禁词直检补覆盖。
