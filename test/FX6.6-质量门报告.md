# FX6.6 质量门报告

日期：2026-11-23
版本：6.6.0 / FX6.6 / versionCode 660
主题：希望峰剧情架构系统性重构（逐拍补丁双机制 → 段级完整定义），内容零退化

## 门禁结果

| 项 | 结果 |
|---|---|
| FX6.6 剧本门禁 `_hp66_story_check.js` | 155/155，BEATS=644（与 FX6.5 一致） |
| 旧剧本门禁 `_hp_story_check.js` | PASS（旧源文件零改动） |
| FX6.5 剧本门禁 `_hp65_story_check.js` | PASS（历史层保留） |
| 新回归 regression66 | 18/18 |
| 旧回归 regression65 | 18/18 |
| 全量回归（59 套，分两批） | FAIL=0，BAD: none |
| regression51 | 整批偶发超时，隔离单跑 63/63 |
| 六视口 mobile/verify | 414/0 |
| pkgcheck | 146/146 |
| artifacts | 241/241 |
| 体检 _diag41 | bugs=0 consoleErrors=0 |
| 文案风格门禁 / 按钮门禁 | PASS |
| CSS 禁词（style66） | 0 |

## 重构核心验证

- 数据层：`DATA.FX66_STORY` 用 55 段完整 beats 定义取代 FX6.5 的 961 个逐拍 key（其中 810 SAME、35 MISS 死 key）与 35 个插拍规则。零死 key、零拍号漂移。
- 规则层：world66 按段 id 整段覆盖，sig 只锁定结构字段（段 id/need/aff/ending/选项 id），拍数只增不减；覆盖前先做 runGuard 隔离。
- 演绎层：ui66 预计算说话人→称号映射（O(1) 查询），只在属性变化时写 DOM，取代 ui65 的线性查找 + 每次写属性。
- 内容零退化：`_hp66_story_check.js` 逐字比对 FX6.5 合成结果与 FX6.6 段级结果，BEATS 均为 644，仅 55 段有差异定义且差异内容与 FX6.5 完全一致。
- 视觉复核：探针确认播片才能标签、说话人、立绘、台词正常。

## 权衡说明

- 65 层文件保留在加载链（artifacts 历史断言锁定），FX6.6 作为权威层叠加在后：world66.build 直接读原始 `D.FX56B_STORY` 整段覆盖，不经过 FX65 的 patch 结果，避免二次叠加；ui66 与 ui65 都写相同 data-title，结果一致、仅少量冗余写。
- 55 段完整定义比逐拍补丁占更多源码行数（data66 约 968 行），换来结构自洽、无拍号脆弱性、可维护性提升。

## 交付

- NSIS：build-FX6.6/星洛谷狂想曲-FX6.6-安装包.exe — 109,867,220 B
- APK：output/星洛谷狂想曲-FX6.6-Android.apk — 23,427,232 B

⚠️ APK 本机无 adb/模拟器，未真机验证。
