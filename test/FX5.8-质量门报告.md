# FX5.8 质量门报告

运行日期 2026-11-19。工程主版本 5.8.0，标签 FX5.8，versionCode 580。本版只收口希望峰 UI 与内容整理，不新增剧情拍子。

## 一、改动范围

新增 `js/data58.js`、`js/world58.js`、`js/ui58.js`、`style58.css`、`test/regression58.js`。`index.html` 挂载 data58 在 core 前、world58/ui58 在对应依赖后 boot 前、style58 最后；`package.json.build.files` 含 style58。

未改任何旧生产层文件。未 push 任何硬断言表。新增玩法金币产出恒 0。

## 二、问题与处理

1. 希望峰入口只切世界数据，不切可见页签，也不收起弹层。农场页点入口后角色按钮不可达。新层包装 hopepeak 与 Lab 的 enter，以及 hopepeak 的 open，先 `hideSheets()` 再点世界页标签。
2. 角色卡右上角的「已有立绘」是搭建期标签，16 人全部落位后仍留在界面。新层把旧文本键置空，新卡结构不再渲染该标签。
3. 16 人只有一张名册网格，缺少今天先看谁、人在哪的入口。新层加入三条按天轮换的走廊告示、两名顺路角色、七个地点筛选，以及带地点与短线索的紧凑角色卡。
4. Lab 入口从希望峰页尾进入，原本也会继承同样的弹层遮挡问题，已一并修掉。

详细理由见 `design/FX5.8-希望峰整理说明.md`。

## 三、门禁结果

| 门禁 | 结果 |
|---|---|
| 全量回归 `_runall.sh` | 49 套，`FAIL=0`；`ALL TOTAL=4569 PASS=4618 FAIL=0` |
| regression58（希望峰整理） | 34/34，控制台 0 |
| regression56 / 57（希望峰、Lab 历史批次） | 30/30、68/68 |
| regression51 单套复测 | 63/63；全量批次里串行超时，单独跑绿 |
| 剧本结构门禁 `_hp_story_check` | 1885/1885，615 拍 / 33 分支，未改剧本 |
| 移动版六视口 `mobile/verify.js` | 399/0 |
| 打包版 asar 实机校验 `_pkgcheck38` | 125/125 |
| 双端逐字节校验 `_artifacts40` | 179/179 |
| 死按钮 `_actcheck` / `_actscan` | 0 / 0 |
| 体检 `_diag41` | bugs=0，consoleErrors=0 |
| 文案门禁 `_fx49_style --gate` | PASS，新层硬禁令 0 |
| 语法全检 | 新层与改动校验脚本 0 错 |
| CSS 纪律 style58 | 禁用属性 0 |

说明：`_runall.sh` 的统计口径少算 regression6 的 49 项，故 PASS 高于 TOTAL；regression51 在整批串行时偶发启动超时，已在隔离 userData 下单独复测通过，非功能红。

## 四、版本链同步（六处）

1. `_bumpver.js` 从 5.7.0/FX5.7 连锁到 5.8.0/FX5.8，改 package、package-lock、index chip、ui12 与回归版本断言。
2. `AndroidManifest.xml` versionCode 570→580、versionName 5.7.0→5.8.0。
3. `mobile-apk/build-apk.sh` DELIVER 指向 FX5.8-Android.apk。
4. `mobile/verify.js` verChip 链首补 FX58，新增 fx58Version / fx58Loaded，fx57Version 锁历史号。
5. `_pkgcheck38.js` asarVersion 链首补 FX58，fx57Version 锁历史号，fx58Version 断言当前，补 fx58Loaded / fx58Wrap。
6. `_artifacts40.js` FILES / groups 补 58 四层，新增 order58；`_runall.sh` SUITES 补 regression58；`mobile/www` 用 `python mobile/build.py` 重建，274 文件 / 274 precache。

## 五、产物

| 产物 | 体积 |
|---|---|
| NSIS `build-FX5.8/星洛谷狂想曲-FX5.8-安装包.exe` | 109,818,170 B |
| APK `output/星洛谷狂想曲-FX5.8-Android.apk` | 23,335,469 B |

无 portable。

## 六、已知边界

- 本机无 adb 与模拟器，APK 未真机验证。
- 新场景文案未做真人朗读；打字速度沿用已验证的 22ms。
- 地点筛选只改展示，不改变 FX5.6 原有好感门槛与每日一次限制。
