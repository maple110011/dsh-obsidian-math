> 类型：decision
> 状态：proposal（2026-12-16；待用户拍板，尚未实施；代码仍是 0.8.4）
> 权威范围：基于 2026-10-01 至 2026-12-16 文献深读的下一步记忆系统改进设计
> 被替代：—
> 核对证据：`agent-memory-deep-read-2026-12-16.md`；本文件中的百分比是文献自报或摘要里的原文数字，不是本插件的实测承诺

# Agent 记忆系统改进方案（2026-10 后文献依据，2026-12-16）

## 1. 目标与不变量

目标是提高**记忆用得上、答得对、查得省**，不是增加新存储黑箱。硬约束：插件默认仍不调模型、不接 embedding、不训练、不用图数据库；只改本地 Markdown / BM25 / 确定性体检；原有 55 条门禁与 487 条记忆回归仍必须通过；先加本地评测，再改排序与默认路径。

本轮建议按“读取正确性 → 评测 → 呈现 → 结构 → 优化实验”的顺序。P0 先做，P1 在 P0 的本地指标有证据后做，P2 仅列为实验。

## 2. P0：当前视图、污染度量与成对反事实 QA

### P0-1 当前/历史读取视图（零 token）

**现状与缺口**：`isRecallEligible` 已排除 `status: superseded`，但没有 `valid_from`/`valid_to`/`superseded_by`/`superseded_at`，也没有显式的历史查询入口。StaleBench 显示：同一版本政策的 `current@1` 完全相同，读者准确率却可差 0.327 vs 0.983；When Retrieval Is Not Enough 显示更多 token 预算会让旧版本干扰更大。

**设计**：
1. 为记录/模板/策略可选增加 `valid_from`、`valid_to`、`superseded_by`、`superseded_at`；无日期仍按当前有效，不改现有卡。保留 `status: superseded` 与 `depends_on`，**永不自动删除旧版本**。
2. `note_recall` 默认是今天的**当前视图**：版本/时效过滤在打分**之前**；返回结果不混入被取代、已过期或尚未生效的版本。显式 `asOf: YYYY-MM-DD` 返回那一天的视图；另设 `history: true` 只在显式历史考古时返回旧版并打标。日期非法、`valid_from > valid_to` 或 `superseded_by` 指向不存在对象时，体检报错而不是默默当有效。
3. 不静默改旧行为：默认只在无新字段时与今天一致；superseded 的默认过滤保持现有语义。若实现，必须同步 `note_recall` 输出 schema（`additionalProperties:false`，不能往对象里塞未声明字段）与现有测试夹具。
4. 本地指标加 `contamination@k`（当前视图返回旧版本的数量必须为 0）与 `staleLeak`（旧值仍进入最终答案的题数）。

**验收**：同一事实三个版本：无 `asOf` 只返回当前；`asOf` 返回正确历史版本；删掉当前记录后旧值不冒充当前；`valid_to` 边界日正确；非法日期有体检告警；非日期卡和全部旧回归不变。无 LLM/embedding。

### P0-2 成对反事实的本地 QA 基准（零 token）

**设计**：在 `scripts/qa` 的 seed vault 旁增加独立 fixture（如 `paired-history-probe.mjs`）：每对样本的当前观测与问题相同，过去只有一个字段不同（日期/数值/专名/否定/状态更新）；同时给 gold sources、必须命中的原文关键串、变更类型与距查询的距离。只测 L1 可恢复性，不冒充 L2 应用。

**最小指标集**：单历史 accuracy、`PairedAcc`（同一对两条历史都必须答对）、`OneCorrectSameAnswer`（DC-Bench 的 Same）、`AllGoldEM@k`（所有必需卡都在 top-k）、`contamination@k`、平均及 p95 注入字符/token、候选顺序反转的 Jaccard/Spearman/EM 漂移。输出确定性 JSON 报告，两次运行必须完全相同。

**验收**：删除关键卡或清空规则后 PairAcc 必须掉到 0（负对照）；基线无记忆版本必须失败；不新增模型调用；`npm test` 只跑引擎层。可把“成对检索”作为所有后续 P0/P1 改动的先导基准。

## 3. P0：读取呈现与可核验证据

### P0-3 `activeRules` 置顶（零 token，先 A/B）

**依据**：Bridge 的规则探针中 20/20 规则被检索到，但 13 个失败里的 12 个规则已经以原文到达；只把 standing rules 放在最前，另一 run 的 RA+ 从 52.6→94.7（小样本诊断，不是方法结论）。

**设计**：每次从现有 `instruction`/`preference` 记录确定性派生只读的 `activeRules`：`status=active`、非 superseded/duplicate、`valid_from<=今天<=valid_to`（若 P0-1 已做）；每条一行“规则原文 + source 定位 + verified 标签”，按 verified 与 updated 排序。放在注入块最前；**只从现有 profile 预算内划出上限**（建议先做 20–40 条数学记号/偏好/课堂约定 fixture，不拍脑袋设 600 字符）。每条冲突并列显示与来源/日期，不静默覆盖。

**验收**：把 ask 改成不重述既定记号或偏好的任务；比较有/无 activeRules 的 applied 通过率，不以 note_recall 命中率当成功；若没有显著提升就不改默认。无新存储、无 LLM。

### P0-4 可核验回执（来源定位 + 内容摘要）

**依据**：LongMemOS 的字节 `[a,b)` + SHA-256 verify 与 `source oracle`；当前仓库的“source 链”在记忆 README 里仍标未交付，文件/行号定位能防止引用过长或记忆已漂移。

**设计**：写记录/索引时保留 `source_path`、标题 anchor 或 `[lineStart,lineEnd]`、`sha256(content)`（仅文本，不引入加密/许可/多租户）。`note_recall` 的命中以独立结构字段（或 schema 允许的展示方式）给出定位；每日体检发现源文件不存在、内容 digest 不匹配或范围越界时报告“来源漂移”，不自动降级/升级 verified。不改“verified 不能自动升级为 user-confirmed”的规则。

**验收**：篡改来源后 digest 告警；换行/移动行号后 anchor 仍可定位；`verified:user-confirmed` 必须有可核验 source；所有 schema 校验与现有真实工具形状测试通过。无 LLM。

## 4. P1：依赖支持分级与最小依据

**依据**：When Does a Memory Descendant Need Repair 的 value-agreement/LLM 支持覆盖约 0.97–1.00 vs matched random 0.66–0.68；少做 44–57% 重推而精度近 oracle。StateGraph 的 `Current/Stale/Uncertain/Historical/Needs-Recompute` 与 Strict/Weak 可作词汇，但它的边验证、alt-support 都要 LLM（50 例、无显著性），不能进每日体检。

**设计**：
1. 先做**只读的依赖检查**：`depends_on` 悬空、自环、非预期环、时间倒置（父的 `valid_from` 晚于子等）进体检，全部只报不改。
2. 在现有 `depends_on` 之外增加可选的**支持声明**（字段名待拍板）：父卡、`strict|weak`、是否存在备用支持/`alt_support`；只由人/写入模型在明显时填，不由体检猜。
3. 体检把“上游已 superseded/过期”的下游只分成两层：**疑似需复核**（弱/未知）与**依赖严格且无备选支持、建议优先复核**；不自动改状态或写“已修复”。可跑多层可达（深度 2–3）但标“仅结构下游”，不要把全部后代都叫 stale。
4. 用 `certificate_refs` 记录“哪些父合起来足以支持本卡”的最小集合（文本卡只能是人工/模型填的候选，不是自动证明）；测试悬空、循环、重复与时间一致性。

**验收**：构造“父变更+独立备选支持”的夹具，确认已备选的下游不被报成确定失效；循环/悬空在审计中可重现；现有 `downstreamReview` 不改自动写入。

## 5. P1：记忆被应用的度量与字段守恒

- **`uses` 不是应用。** 在现有 `hook.gain`/`harmed`/`verified` 上明确“被检索”与“被采用”的区别：增加只有用户显式 ✅/❌ 才写入的 applied 成功/失败计数（或沿用现有 gain 语义，但先统一文档与字段名，禁止 recall 命中自动增加 applied）。统计按规则类型/来源的 `applied_rate`。数据不足时 `unknown`，不制造 0。
- **字段守恒回归**：列出 `note_recall`/`hookPrior` 读取的全部字段，测试 archive、merge、rewrite、import 路径不得静默丢 `verified`、`verified_by`、`uses`、`success_rate`、`last_used`、`harmed`、`gain`、`origin`、`status`、`tags`、`superseded`；合并时计数之和守恒；未知字段不被重写。`altk-evolve` 的部署事故正来自 support 被静默丢掉和重复计数。
- **剂量曲线与噪声地板**：`compact/standard/rich` × top-k × 注入字符× R1 指标都报；引擎确定性重复应 0 方差，真实模型 3 次重复并报翻转；≤5 题差异只当噪声。不得以“uses 高”代替可信或用“检索多”代替有效。

## 6. P2：只列为实验，不改默认路径

- **确定性预算打包**：固定候选集，对比现有 top-k、长度裁剪、按边际分/长度的精确 0/1 背包；加日期/说话人与截断上限 A/B。Vernier 的 τ=0 使 token +110%、LME −1.95/−2.50，说明预算阈值重要；但我们的 BM25 分不是已训练概率，**预期可能无增益**，需 R1 指标先过关。
- **受限 grep/count 精确回看**：只在精确日期/数字/原话时，对候选原文按字面/正则搜索，返回行号+1–3 行上下文+total count，分页；硬上限字符数/结果数/时长；优先复用已有 read/grep 与协议，不新造没有量化的工具。GrepMem 的 95–97% 是 RL 策略结果，不能当本插件免费收益。
- **条件性二次读取**：仅在现有 `coverage` 弱/多视图分歧时，用已有源文件多读一个 view，再决定是否重试（DGMA 的提示，不是照搬其每轮 15–22K token 仲裁）。需先测有没有区分力。
- **`MemFolder` 式确定性折叠候选**：先只找重复/过时且可回滚的归档候选，压缩注入量；不自动 LLM 合并/总结。验收是记录数、总字符、R1 全 gold 不降同时无源证据丢失。

## 7. 明确不采纳（本轮）

1. SQE / 默认 LLM 查询扩展（Holm 后不显著，与随机门不可区分）。
2. 写时 LLM 抽取/摘要/图扩展或自动改写（Raw-RAG 上较 raw 掉 5.8–19.6 分，另花 21.6–109.3M token）。
3. GrepMem 式 RL、Vernier 1.7B 选择器训练、默认 embedding/reranker、图数据库。
4. 自动删除、自动把下游标成 superseded，或把 verified 升级当用户确认。
5. LongMemOS 的 95% 头条数字不能作为压倒性证据：单作者/公司自评、外部基线未同协议复跑；只借字节锚点/`as_of`/版本链/scope 过滤的设计。

## 8. 实施顺序与门槛（建议）

| 阶段 | 交付 | 完成门槛 |
|---|---|---|
| 1 | P0-2 成对本地 QA fixture + 小报告 | 负对照掉到 0、确定性重复一致、不调用模型；先测出当前若干失效样例 |
| 2 | P0-1 当前/历史视图 | 日期/版本边界、旧值污染为 0；全量 55 门禁与 487 记忆回归通过 |
| 3 | P0-3 activeRules（先 A/B） | 20–40 条应用任务有增益；无增益则不合入默认 |
| 4 | P0-4 来源回执 + P1 字段守恒 | schema 校验通过；来源漂移可发现；合并/归档不丢字段 |
| 5 | P1 依赖分级/最小支持 | 只报不改；严格/弱/备选夹具通过 |
| 6 | P2 预算/精确回看/二次读取 | 受控实验，无显著正收益不进默认 |

先请用户拍板 P0-1 + P0-2（本地视图与成对基准）。实现前按仓库纪律补 `docs/memory/design.md`、`docs/backlog.md`、`docs/changelog.md` 与测试；这份方案本身不改代码。
