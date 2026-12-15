# FX6.7 架构整合与门禁升级规格

日期：2026-11-23
基线：FX6.6 / 6.6.0

## 诊断结论（先定性再动手）

子代理静态审查报"25 段剧情回退"P0。用脚本逐字比对 FX6.5 合成结果与 FX6.6 结果的全部 80 段：
**80/80 逐字相同，差异 0**。回退是误报——它把 data65 里照抄原文的 SAME key 当成"改写"。内容零退化成立，不动剧本文本。

但审查暴露出 6 个**真实**的结构问题（均已用代码/数据确认）：

| # | 问题 | 证据 | 级别 |
|---|---|---|---|
| 1 | world65 的 961-key patch + 结构守卫每次 story() 白跑 | world66.build 直读 D.FX56B_STORY，不读 FX65_PATCH；FX65.story 结果只被用来比一次 length 就丢弃 | P1 性能 |
| 2 | ui65/ui66 每拍双 decorate 同一批 DOM | 两层都包装 UI56.nextBeat、都写 .fx56-who 的 data-title；ui65 每拍线性遍历 16 人 + 无条件 setAttribute | P1 性能 |
| 3 | 62KB 备份文件进包 | js/_data65.backup.js 被 build.py 全量 glob 复制进 mobile/www，并写入 APK 的 sw.js 预缓存清单 | P1 交付污染 |
| 4 | 缓存 null 固化 | world65/66 的 build() 在校验 DATA 前写 cache[id]=null，数据未就绪时永久固化 | P2 可靠性 |
| 5 | 恒真守卫 | world66.story 的 `ext.length===seq.length?ext:seq`，因 build 不增删段恒为 true，是无效守卫 | P2 可靠性 |
| 6 | 门禁只验签名不验文本 | coverage()/allApplied 只比 sig（段id/need/aff/选项id），不校验文本是否真写入——这正是"回退疑云"查不出的原因 | P1 门禁盲区 |

另有 10 处空 catch 静默吞异常（world65×2/world66×2/ui65×3/ui66×3）。

## 约束（不可越界）

- artifacts 锁定 65/66 八文件必须在 index.html 且顺序固定 → 不删文件、不改加载顺序。
- regression65 要求 FX65.story 输出含"你从山谷来"与"你写什么都行"锚点、拍数扩展、_fx65Wrapped 标记。
- regression66 要求 55 段覆盖、_fx66Wrapped 标记。
- 硬断言表、内容红线、歌词、七海线禁词、金币守恒全部不动。
- CSS 禁词、按钮前缀纪律不动。

## 优化方案（增量新层 FX6.7，不改旧层文件）

### 数据层 data67.js
只放版本号 `FX67_VERSION`。不新增剧本文本——剧本已在 data66，无需第三份。

### 规则层 world67.js —— 单源化 + 去白跑
- `build(id)`：直接基于 `D.FX56B_STORY`（原文）+ `D.FX66_STORY`（55 段）构建完整 80 段。这是唯一权威路径。
- `story(id)`：**不调用** FX65/FX66 的包装链取中间结果（那两步白跑）。直接 `build` 后做文本级自校验；失败才回退原始 `FX56._fx*OldStory` 链。
- 缓存：key = `id + '|' + 内容指纹`（FX66_VERSION + 段数 + 文本 hash），修 null 固化（校验通过后才写缓存）。
- 守卫：段级 sig + **逐拍文本 hash** 双校验（真正验文本，不是只验签名）；拍数只增不减。
- 健康度：`FX67.diagnostics()` 暴露 `{built覆盖, 守卫拒绝数, 异常数, cache命中}` 供门禁读取。
- 空 catch 改成计数 + 保留回退，异常可见。

### 演绎层 ui67.js —— 去双 decorate
- init 时把 `UI65.decorate` 与 `UI66.decorate` 替换为 no-op（保留函数对象与 `_fx*` 标记，满足 reg65/66 断言），彻底消除每拍双写。
- 自己包装 `UI56.nextBeat`，复用 ui66 的 O(1) map + 值比对 decorate（一份实现）。
- 空 catch 改成计数。

### 样式层 style67.css
不需要新样式（沿用 style65/66 的 ::after）。为满足 artifacts 新增层登记，写一个仅含版本注释的空壳？——不，无样式就不建 CSS 层，避免无意义文件。artifacts 不要求 67 层。

### 构建清理（就地，非增量层）
- 删除 `js/_data65.backup.js`（我上一轮的临时备份，无门禁引用）。
- 修 `mobile/build.py`：`js_src.glob('*.js')` 过滤下划线开头文件，防止备份/临时文件再进包。
- 重建 mobile/www，确认 sw.js 清单无 backup。

### 门禁升级 test/_hp67_story_check.js
在 66 门禁基础上新增：
- **文本级校验**：最终 80 段每段每个 beat 的 `s` 逐字等于期望（data66 段用段定义、其余段用 data56b 原文）。
- 缓存指纹存在、null 固化已修（源码扫描）。
- 恒真守卫已消除（story() 不再有 `length===length` 模式）。
- 无死 key、无重复句、七海红线/禁词/锚点全过。
- 异常计数接口存在。

### 回归 test/regression67.js
- 新层生效、包装标记齐全、旧契约（门槛/去重/金币守恒）不变。
- 双 decorate 消除：连推 N 拍，统计 data-title 写入次数（用 MutationObserver 或属性 setter 计数）应 ≤ 每拍 1 次。
- 最终文本与 FX6.6 逐字一致（内容零退化）。
- 备份文件不在 index/包内。

## 验收
- 三套剧本门禁（旧/65/66）+ 新 67 门禁全绿
- reg65/66/67 全绿，相关旧回归全绿，全量 59 套 FAIL=0
- 六视口/pkgcheck/artifacts/体检全绿
- 双包交付，四件套齐全
