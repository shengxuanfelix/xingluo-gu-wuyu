# FX7.9 / 7.9.0 质量门报告

日期：2026-12-12
基线：7.8.0 / FX7.8（上一正式版）→ 7.9.0 / FX7.9

## 一、本版定位

7.8.0 之后积累了 16 个 versionless 增量层（world79–85/94、data83/94、ui83/87/88/94）以及本轮 FX9.4「初见回顾」。这些此前只在源码里，未进产物。7.9.0 是**汇总发版**：把全部源码增量纳入版本链与双端产物。

本轮先做一轮收口验证（R95），再做版本链升级与发版，未新增经济/剧情改动。

## 二、纳入本版的增量层（源码早已验证，本版首次打包）

| 层 | 职责 | 回归 |
|---|---|---|
| world79 | 七海普通故事误结算彩蛋、双伴侣被抹掉 | reg79 |
| world80 | 导入路径 statDate 跨日归零 | reg80 14/14 |
| world81 | 歌姬脏档崩溃（divas 非对象重建） | reg81 18/18 |
| world82 | 导入数值脏档清洗（skills/inv/economy/casino/season） | reg82 15/15、reg92 7/7、reg93 6/6 |
| world83/93 | 山谷足迹、足迹脏值上限、孤儿里程碑 | reg83 13/13、reg90 7/7、reg91 5/5 |
| ui83/87/88 | 足迹卡、伴侣舞台关态去重、足迹卡签名去重 | reg83/reg87 11/11/reg88 13/13 |
| world84/85 | FXDiag 诊断门面、FXMigrate 清洗契约 | reg84 12/12、reg85 9/9 |
| FX86（扩展 83） | 足迹里程碑 5/15/25 | reg86 11/11 |
| data94/world94/ui94 | **FX9.4 初见回顾**（本轮新增创新功能） | reg94 12/12 |

## 三、R95 收口验证（本轮）

验证 `_fx94Visits`（初见回顾重访数据）在导出/导入往返中完整保留。合法档往返后 visits/foot 全在、timeline 正确、零错误。一个探针用"day 超前"的非法档导致足迹被 R90 上限清洗——属探针构造问题，非产品缺陷。结论：**无新增 Bug，不改动**。

## 四、门禁结果

| 门禁 | 结果 |
|---|---|
| 全量回归 | 84 套，FAIL=0（reg51 前台 GPU crash，隔离 --disable-gpu 重跑 63/63） |
| 静态门禁 `_static79.js` | 253/253 |
| 打包校验 `_pkgcheck38.js` | 184/184 |
| 产物一致性 `_artifacts40.js` | 373/373（asar 与 APK 逐文件比对，stale=0 missing=0） |
| 六视口 `mobile/verify.js` | 446/0 |
| 剧本门禁 `_hp69_story_check.js` | 19/19，逐字零改动 |
| 体检 `_diag41.js` | bugs=0, consoleErrors=0 |
| 死按钮 `_actcheck.js` | 实际渲染 0（静态 1 项 ui70 注释历史误报） |
| 内容禁词 | FX94 新层零命中（注释里"触发条件"曾命中，改"解锁条件"） |

## 五、版本链同步（BUMP-KEEP 生效）

- package.json / package-lock / index.html ver-chip+help-ver / ui12：7.8.0→7.9.0、FX7.8→FX7.9
- AndroidManifest：versionCode 790、versionName 7.9.0
- build-apk.sh DELIVER：FX7.9-Android.apk
- 新增 `data79.js` 定义 `DATA.FX79_VERSION='7.9.0'` 作为当前版本常量
- reg78 的 A.version、pkgcheck fx78Version 锁回 7.8.0 并补 BUMP-KEEP 标记（历史层不误跟）
- pkgcheck asarVersion、mobile verChip 链首纳入 FX79_VERSION；新增 fx79Version/fx79Loaded/fx79NoErrors 断言
- `_artifacts40.js` FILES/groups/order79 纳入全部 16 个新层；`_runall.sh` 含 reg94

## 六、异常与处置

1. **NSIS 首打失败**：`main.js` 在源码根目录缺失（此前被误删），asar 校验报 entry corrupted。从 build-FX7.8 的 app.asar 提取 main.js 恢复（11,498 B，无版本字符串，node --check 通过），重打成功。
2. **pkgcheck fx79Loaded 首轮失败**：断言误写 `typeof FX79==='undefined'`（FX79 实为七海内容层对象），去掉该错误前提后 184/184。
3. **reg51 GPU 抖动**：前台跑两次均未汇总（network/GPU crash），隔离 `--disable-gpu` 63/63，确认环境问题非产品缺陷。

## 七、产物

- Windows NSIS：`build-FX7.9/星洛谷狂想曲-FX7.9-安装包.exe` — 109,896,929 B
- Android APK：`output/星洛谷狂想曲-FX7.9-Android.apk` — 23,246,228 B

已知限制：本机无 adb/模拟器，APK 未做真机验证；APK 内资源与工程源逐字节一致（artifacts 373/373）。
