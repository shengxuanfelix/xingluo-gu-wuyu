# FX6.3 质量门报告

版本：6.3.0 / versionCode 630 / FX6.3
范围：Lab 立绘匹配勘误（data63 / ui63）——修真由理等 3 名 LabMem 立绘不显示。修前修后均经隔离存档探针实测。

## 一、门禁结果汇总

| 门禁 | 结果 | 说明 |
|---|---|---|
| 新层回归 regression63 | 17/17 PASS，控制台 0 | 四人映射、四人播片真实立绘、旁白不切、未知安全、功能保持 |
| 播片/场景相关旧回归 49/56/57/58/59/60/61/62 | 全 PASS | 立绘机制与新增场景无回归 |
| 全量回归 _runall | 54 套 FAIL=0；BAD 仅 regression51(timeout) | 总 4676 项 |
| regression51 隔离单跑 | 63/63 PASS，控制台 0 | 整批串行超时是已知环境限制 |
| 剧本门禁 | 1885/1885 PASS，BEATS=615，CHOICES=33 | 剧本一字未动 |
| 文案门禁 | GATE=PASS，硬禁令 0 | — |
| 按钮门禁 _actscan | 疑似无响应按钮 0 | — |
| 六视口 mobile/verify | 408/408 PASS，FAIL=0 | 见 FX6.3-移动版验证.txt |
| 打包版校验 _pkgcheck38 | 138/138 PASS | 含 fx63 版本/加载/包装断言 |
| 双端产物 _artifacts40 | 213/213 PASS | NSIS + APK 逐字节校验 |
| 体检 _diag41 | bugs=0，consoleErrors=0 | — |
| 新文件禁词 | 0 | data63/ui63 无禁用属性 |

## 二、版本连锁

- package.json version → 6.3.0；AndroidManifest versionCode 630 / versionName 6.3.0
- build-apk.sh DELIVER、_runall.sh 套件表（+reg63）、mobile/verify.js verChip 与 fx63 断言
- _pkgcheck38 asarVersion 前缀链、fx63 版本/加载/包装断言；fx62Version 锁回 6.2.0（历史层）
- _artifacts40 FILES、index63 分组、order63 顺序断言
- regression62 / _pkgcheck38 / mobile/verify 中 fx62 版本断言锁回 6.2.0，避免 bump 跟到当前版本

## 三、修复证据（实测修前→修后）

| 说话人 | 修前 ptFor | 修后 ptFor |
|---|---|---|
| 冈部 | okarin.png | okarin.png |
| 真由理 | `""` | mayuri.png |
| 桶子 | `""` | darwin.png |
| 红莉栖 | `""` | kurisu.png |

真由理播片：首帧 `""`→`mayuri.png`，第一条台词 `""`→`mayuri.png`，class 正常（非 is-dim）。

根因：旧 `ptFor` 用 `name.slice(0,2)`（姓）匹配，剧本用名/昵称；74 处台词只有冈部 25 处命中。希望峰剧本用姓，无此问题，未改。

## 四、边界与风险

- 只覆盖 Lab 4 名 LabMem；旁白不切立绘的原有行为保留。
- 别名表精确相等匹配，未知说话人回退原逻辑，不会误命中或抛错。
- 剧本、roster、world 规则、硬断言表、歌词、彩蛋线原样；金币结晶零变动。
- APK 本机无 adb / 模拟器，仍未真机验证。

## 五、交付物

- NSIS：`build-FX6.3/星洛谷狂想曲-FX6.3-安装包.exe` — 109,824,735 B
- APK：`output/星洛谷狂想曲-FX6.3-Android.apk` — 23,352,673 B
- 四件套：`output/FX6.3-更新总览.md`、`test/FX6.3-质量门报告.md`、`test/FX6.3-回归日志.txt`、`test/FX6.3-移动版验证.txt`
- 修复说明：`design/FX6.3-Lab立绘修复说明.md`
