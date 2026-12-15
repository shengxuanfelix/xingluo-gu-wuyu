# FX5.9 质量门报告

运行日期 2026-11-19。工程主版本 5.9.0，标签 FX5.9，versionCode 590。本版是希望峰内容的排雷与勘误，不新增剧情拍子。

## 一、问题清单与处理

批量扫雷范围：`data56/data56b*`、`world56`、`ui56`、`data58/world58/ui58`，以及共用 seen 机制的 Lab 层 `world57/ui57`。用隔离探针 `test/_hp_content_probe.js` 实际跑出证据，不靠静态猜测。

| 等级 | 问题 | 根因 | 处理 |
|---|---|---|---|
| P2 | 脏档 `seen` 混入数字/null/空串/重复 id 时，希望峰卡片显示 `5/5`，实际下一段仍是 h2；Lab 误显示「这条线走完了」 | `world56.ensure` / `world57.ensure` 只校验数组类型，不清元素；UI 直接用 `seen.length` | 新增 `world59.js` 包装两个 ensure，在源头归一为合法 id 唯一数组 |
| P3 | 澪田唯吹 m5、七海千秋 c5 结局段 `aff:0`，其余 14 人 `aff:3`；走完后亲近度停在 9/10 | 数据未按「第 5 段相处给好感」规则配置 | 新增 `data59.js` 把两段补为 3 |
| P3 | `drank`、`heartPerScene`、`maxAfford`、FX58 四个未用文本键 | 非功能残留 | 已登记，未改；删除属清理，不是 Bug 修复 |

修前探针输出：

```text
DIRTY_SEEN {"htmlHasProgress1":false,"htmlHasProgress5":true,"next":"h2"}
DIRTY_SEEN57 {"htmlHasProgress1":false,"htmlHasProgress5":false,"next":"o2"}
AFFORD_FINAL [..., {"id":"mioda","afford":9}, ..., {"id":"chiaki","afford":9}, ...]
```

修后同一探针输出：

```text
PLAY_BAD []
AFFORD_FINAL [ ..., {"id":"mioda","afford":10}, ..., {"id":"chiaki","afford":10}, ... ]
SPEAKER_MISS []
DIRTY_SEEN {"htmlHasProgress1":true,"htmlHasProgress5":false,"next":"h2"}
DIRTY_SEEN57 {"htmlHasProgress1":true,"htmlHasProgress5":false,"next":"o2"}
CONSOLE_ERRORS []
```

## 二、改动范围

新增 `js/data59.js`、`js/world59.js`、`test/regression59.js`、`design/FX5.9-希望峰内容勘误说明.md`。`index.html` 挂载 data59 在 core 前、world59 在 world58 后、ui46 前。没有新 CSS，没有改旧生产层文件，没有 push 硬断言表。

## 三、门禁结果

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | 50 套，`FAIL=0`；`ALL TOTAL=4585 PASS=4634 FAIL=0` |
| regression59（内容勘误） | 16/16，控制台 0 |
| regression58 / 56 / 57 | 34/34、30/30、68/68 |
| regression51 单套复测 | 63/63；整批串行超时，隔离单跑绿 |
| 内容探针 `_hp_content_probe.js` | 16 人全通、说话人立绘零空路径、脏档归零、好感终值全 10 |
| 剧本结构门禁 `_hp_story_check` | 1885/1885，615 拍 / 33 分支 |
| 移动版六视口 `mobile/verify.js` | 401/0 |
| 打包版 asar 实机校验 `_pkgcheck38` | 128/128 |
| 双端逐字节校验 `_artifacts40` | 185/185 |
| 死按钮 `_actcheck` / `_actscan` | 0 / 0 |
| 体检 `_diag41` | bugs=0，consoleErrors=0 |
| 文案门禁 `_fx49_style --gate` | PASS |
| 语法全检 | 新增与改动脚本 0 错 |

`_runall.sh` 统计口径少算 regression6 的 49 项，故 PASS 高于 TOTAL；regression51 是整批串行启动超时，单独复测通过。首轮全量里 regression58 的 `V.version` 因 bump 后未把 FX58_VERSION 锁为历史号而红，已改为 5.8.0 并重跑全量转绿。

## 四、版本链同步（六处）

1. `_bumpver.js 5.8.0 5.9.0 FX5.8 FX5.9`：改 package、package-lock、index chip、ui12 与回归版本断言。
2. `AndroidManifest.xml` versionCode 580→590、versionName 5.8.0→5.9.0。
3. `mobile-apk/build-apk.sh` DELIVER 指向 FX5.9-Android.apk。
4. `mobile/verify.js` verChip 链首补 FX59，新增 fx59Version / fx59Loaded；fx58Version 锁历史号。
5. `_pkgcheck38.js` asarVersion 链首补 FX59，fx58Version 锁历史号，fx59Version 断言当前，补 fx59Loaded / fx59Wrap。
6. `_artifacts40.js` FILES / groups 补 data59 + world59，新增 order59；`_runall.sh` SUITES 补 regression59；`mobile/www` 重建 276 文件 / 276 precache。

## 五、产物

| 产物 | 体积 |
|---|---|
| NSIS `build-FX5.9/星洛谷狂想曲-FX5.9-安装包.exe` | 109,818,988 B |
| APK `output/星洛谷狂想曲-FX5.9-Android.apk` | 23,339,704 B |

无 portable。

## 六、已知边界

- 本机无 adb 与模拟器，APK 未真机验证。
- 非功能残留键未删，已在设计说明中登记，后续如要清理应作为独立任务。
- 脏档修复只覆盖希望峰与 Lab 两个 use 了数组 seen 的场景层；其他历史模块的 seen 结构不同，不在本版范围。
