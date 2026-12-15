# FX6.4 质量门报告

版本：6.4.0 / versionCode 640 / FX6.4
范围：第二轮全页面界面优化与缺陷修复（data64 / world64 / ui64）。静态审查 + 动态探针定性，只修动态确证的 5 条，2 条静态 P0 经实测证伪未改。

## 一、门禁结果汇总

| 门禁 | 结果 | 说明 |
|---|---|---|
| 新层回归 regression64 | 19/19 PASS，控制台 0 | 便签/待办/切页/跨日/圆点/证伪项/标记/静态 |
| 全量回归 _runall | 55 套 FAIL=0，BAD: none | 总 4758 项；本轮 reg51 未超时，全绿 |
| 核心与存档旧回归 | regression 67、reg9 67、reg54 30、reg55 50 等全 PASS | 待办反刷未破坏正常经济 |
| 剧本门禁 | 1885/1885 PASS，BEATS=615，CHOICES=33 | 剧本一字未动 |
| 文案门禁 | GATE=PASS，硬禁令 0 | — |
| 按钮门禁 _actscan / _actcheck | 疑似无响应按钮 0 / 无死按钮 | — |
| 六视口 mobile/verify | 410/410 PASS，FAIL=0 | 见 FX6.4-移动版验证.txt |
| 打包版校验 _pkgcheck38 | 141/141 PASS | 含 fx64 版本/加载/包装断言 |
| 双端产物 _artifacts40 | 221/221 PASS | NSIS + APK 逐字节校验 |
| 体检 _diag41 | bugs=0，consoleErrors=0 | — |

## 二、版本连锁（本轮踩坑重点）

- package.json version → 6.4.0；AndroidManifest versionCode 640 / versionName 6.4.0
- build-apk.sh DELIVER → FX6.4；_runall.sh 套件表（+reg64）
- mobile/verify.js verChip 与 fx64 断言；fx63Version 锁回 6.3.0（历史层）
- _pkgcheck38 asarVersion 前缀链、fx64 版本/加载/包装断言；fx63Version 锁回 6.3.0
- _artifacts40 FILES、index64 分组、order64 顺序断言
- regression63 的 FX63_VERSION 断言锁回 6.3.0

**踩坑记录**：首轮全量出现 regression27/28/29/31/40/63 共 8 个红项，逐个单跑定位后确认**全部是版本同步遗漏**——Manifest 误留 630、build-apk DELIVER 误留 FX6.3、pkgcheck fx63Version 被 bump 跟到当前版本、reg63 版本断言被跟、_runall 漏加 reg64。修正后全量转绿。这些不是功能破坏，但说明每版必须完整走一遍版本连锁清单。

## 三、修复证据（动态实测）

| 项 | 修前 | 修后 |
|---|---|---|
| 便签脏档 HTML | 含 NaN | clean，at 有限正、title/body 字符串 |
| 待办勾选 4 次经验 | [3,3,6,6]（刷） | [3,0,0,0]（首次给、取消退、再勾不给） |
| 切页后 sheet / scrim | after=true / scrim=true | 全 false |
| 跨日 pomo/focus | 9 / 999 保留 | 0 / 0，statDate 更新 |
| 标题栏圆点 | 1 个 pointer、2 个 auto | 3 个全 pointer + title |

证伪项：脏 chickens（5 种）、脏 order（6 种）动态实测全部安全，未改。

## 四、端到端业务流程

`test/_flow_probe.js` 串起：农场种植→浇水→跨天→收获→卖货→订单→专注→希望峰播片→Lab 真由理对话（立绘 mayuri.png 正确）→存档往返（天数/金币/田块保留）→便签增改。全程 ok:true、控制台 0 错误。

## 五、边界与风险

- 增量新层，core.js / ui.js / 既有 ui*.js 一行未动；剧本、硬断言表、歌词、彩蛋线、角色名册原样。
- 待办反刷只堵「同一待办反复勾选」，正常一次完成奖励不变；标记挂 todo 本身，不依赖 80 条滚动的 doneLog。
- 便签清洗只归一类型与长度，不删真实内容；统计重置只清「今日」，总累计保留。
- 未改项：19px 小按钮全局一致性（历史基线）、暂停遮罩（设计意图待定）、播片图 onerror（当前资源存在）、fishgame/pauseVeil 管理（无同屏调用链）。
- APK 本机无 adb / 模拟器，仍未真机验证。

## 六、交付物

- NSIS：`build-FX6.4/星洛谷狂想曲-FX6.4-安装包.exe` — 109,827,018 B
- APK：`output/星洛谷狂想曲-FX6.4-Android.apk` — 23,356,975 B
- 四件套：`output/FX6.4-更新总览.md`、`test/FX6.4-质量门报告.md`、`test/FX6.4-回归日志.txt`、`test/FX6.4-移动版验证.txt`
- 设计文档：`design/FX6.4-第二轮界面与缺陷规格.md`、`design/FX6.4-缺陷修复说明.md`
