# FX6.2 质量门报告

版本：6.2.0 / versionCode 620 / FX6.2
范围：按钮可见性与布局（data62 / style62）——修 1 个 P0 裁切回归 + 1 个 P1 布局拥挤。全部几何经隔离存档探针实拍，非静态猜测。

## 一、门禁结果汇总

| 门禁 | 结果 | 说明 |
|---|---|---|
| 新层回归 regression62 | 23/23 PASS，控制台 0 | 含几何可见性断言（按钮在卡内、sceneBar 宽度、分层、提示不裁切） |
| 场景栏相关旧回归 7/16/17/38/41/45/46/48 | 全 PASS | chip 归属/数量断言未受影响 |
| 新增场景回归 56/57/58/59/60/61 | 全 PASS | 版本断言锁历史后全绿 |
| 全量回归 _runall | 53 套 FAIL=0；BAD 仅 regression51(timeout) | 总 4659 项 |
| regression51 隔离单跑 | 63/63 PASS，控制台 0 | 整批串行超时是已知环境限制 |
| 剧本门禁 | 1885/1885 PASS，BEATS=615，CHOICES=33 | 剧本一字未动 |
| 文案门禁 | GATE=PASS，硬禁令 0 | — |
| CSS 禁词扫描 style62 | 0 | — |
| 按钮门禁 _actscan | 疑似无响应按钮 0 | — |
| 六视口 mobile/verify | 406/406 PASS，FAIL=0 | 见 FX6.2-移动版验证.txt |
| 打包版校验 _pkgcheck38 | 135/135 PASS | — |
| 双端产物 _artifacts40 | 207/207 PASS | NSIS + APK 逐字节校验 |
| 体检 _diag41 | bugs=0，consoleErrors=0 | — |

## 二、版本连锁

- package.json version → 6.2.0；AndroidManifest versionCode 620 / versionName 6.2.0
- build-apk.sh DELIVER、_runall.sh 套件表（+reg62）、mobile/verify.js verChip 与 fx62 断言
- _pkgcheck38 asarVersion 前缀链、fx62 断言；fx61Version 锁回 6.1.0（历史层）
- _artifacts40 FILES、index62 分组、order62 顺序断言
- regression61 / _pkgcheck38 / mobile/verify 中 fx61 版本断言锁回 6.1.0，避免 bump 跟到当前版本

## 三、修复证据（实测修前→修后）

| 项 | 修前 | 修后 |
|---|---|---|
| 角色卡按钮溢出 | actsBottomVsCard=+23，btnOverflowCount=2（按钮被裁） | -7，0（完整在卡内） |
| 角色卡高度 | 固定 188px | min-height 214 / 实测 218px |
| 16 卡按钮全在卡内 | — | allIn=true |
| sceneBar 宽（400px 窗） | 83px | 367px |
| sceneBar 宽（480/720px 窗） | 139px | 423px |
| 常驻 chip 排布 | 挤在滑动区旁，滑动区被压窄 | 独占第二行，与滑动区分层 |

详细数据与方案选型见 `design/FX6.2-按钮可见性与布局规格.md`、`design/FX6.2-按钮可见性修复说明.md`。

## 四、边界与风险

- 不删 chip、不改 DOM 归属、`#sceneBar` chip 数不变（9），所有现有功能与动作保持。
- 剧本、硬断言表、歌词、彩蛋线原样；金币结晶零变动。
- `height:auto` 让卡片按内容撑高，页面行数不变（网格布局），仅卡片更高。
- 保留全部 hover / focus 反馈，新增间距与最小点击高度不引入禁用属性。
- APK 本机无 adb / 模拟器，仍未真机验证。

## 五、交付物

- NSIS：`build-FX6.2/星洛谷狂想曲-FX6.2-安装包.exe` — 109,823,382 B
- APK：`output/星洛谷狂想曲-FX6.2-Android.apk` — 23,348,441 B
- 四件套：`output/FX6.2-更新总览.md`、`test/FX6.2-质量门报告.md`、`test/FX6.2-回归日志.txt`、`test/FX6.2-移动版验证.txt`
- 设计文档：`design/FX6.2-按钮可见性与布局规格.md`、`design/FX6.2-按钮可见性修复说明.md`
