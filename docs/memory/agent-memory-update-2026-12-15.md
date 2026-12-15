> 类型：record
> 状态：historical（2026-12-15 检索快照；后续文献/实现变化不改写，以追加更正为准）
> 权威范围：2024–2026 agent memory 文献对本插件的映射与提升方向评估；不定义当前实现
> 被替代：—
> 核对证据：2026-12-15 两路检索与 arXiv abs 等一手页面核对；仅元数据 + 摘要级核对，未逐篇读全文或复现

# Agent 记忆系统最新文献评估（2026-12-15）

## 1. 结论先说

1. **本轮不改变现有架构。** 文献中的 write–manage–read 闭环、类型化/分层记忆、外部可编辑存储都支持我们当前的 Markdown 分层与零 token 确定性维护；本轮把力气放在已证实的性能成本上。
2. **“被新证据取代”不等于“该删除”。** 删除被取代轮次的受控实验里准确率下降，保留、隔离与按查询准入优于删除；Zep 的旧边失效、CALM 的持久保留 + query-time 准入也指向同类语义。我们已有 `superseded` 保留、来源链和 `depends_on` 复查，应继续沿“保留历史证据、当前视图默认排除旧状态”的方向补，而不是加自动删除。
3. **下一步最值得做的是时效与冲突门控。** 2026 年的证据显示更大的证据预算/更多召回可让过期事实背离答案，问题不在召回数量本身。先在 `note_recall` 明确“当前视图/历史视图”、对 superseded 与冲突显式标注，再考虑更复杂的检索。
4. **要单独测“有没有被用上”，不能只测命中。** 多篇评测里系统能在 LoCoMo 取得高分，却在依赖记忆的多步工具任务、隐式冲突或遗忘请求上表现差；偏好被检索到后也未必被应用。我们应把“命中 → 引用 → 用户裁决/实际采用”接到已有 `hook.gain` 与使用统计，配本地可机检任务，不引入 LLM judge。
5. **来源可信是信任边界，不是真实性证明。** 记忆投毒可以用很低比例写入污染检索或“成功经验模板”，纯内容筛查/来源加权不能清零。继续把用户确认、单源/互证等级、隔离与可回滚当真，不把 verified 当客观真值。
6. **不要照搬昂贵写路径。** 逐轮 LLM 抽取/归并/反思、embedding、图数据库、RL 管理记忆、神经压缩器大多超本地、零 token、无训练约束。可借的是不变量与评测：版本化、保留历史、渐进披露、证据预算、预期行为门槛。

## 2. 检索范围、方法及证据强度

检索日为 2026-12-15。两路独立检索后合并去重：通用路线覆盖 4 篇 2025–2026 综述、9 个长期记忆基准、9 个读写管理/检索系统、4 个时效/利用度工作及若干经典基线；插件迁移路线覆盖写入/反思/遗忘、程序性记忆、查询与上下文压缩、来源验证、安全与隐私共 37 条主条目。下表的编号、标题与主要数字均来自 arXiv abs 页或会议/项目官方页；**只做元数据与摘要级核对，没有通读全文或复现实验**。预印本和 workshop 条目标弱证据，venue 以 arXiv Comments 或官方页为限。

本轮不重复 `docs/memory/references.md` 中已逐篇记录的四模块、NapMem、ISM、AgentIR、RaDeR、LeanSearch v2 等条目；该文件末尾已追加本次检索索引。

## 3. 文献地图（节选关键条目）

### 3.1 综述、系统与评测：把 memory 当闭环而不是一个向量库

| 工作 | 一手来源 | 可借结论 |
|---|---|---|
| Memory in the Age of AI Agents（综述） | [arXiv:2512.13564](https://arxiv.org/abs/2512.13564) | forms / functions / dynamics 三个透镜；把参数记忆、外部记忆、工作记忆与可信性放在同一地图里。 |
| A Survey of Agent Memory in the Second Half（TMLR） | [arXiv:2602.06052](https://arxiv.org/abs/2602.06052) | 外部存储、认知机制、user-centric / agent-centric 三分法；memory utility 要与成本一起报。 |
| Memory for Autonomous LLM Agents | [arXiv:2603.07670](https://arxiv.org/abs/2603.07670) | write–manage–read 闭环、时间范围/载体/控制策略分类；写路径过滤、冲突与延迟预算属于工程现实。 |
| MemoryOS | [arXiv:2506.06326](https://arxiv.org/abs/2506.06326) | 分层短/中/长时、热度与分页；实现依赖模型/系统调度，不能直接搬。 |
| MemGPT | [arXiv:2310.08560](https://arxiv.org/abs/2310.08560) | 把 context 当操作系统的虚拟内存；提示了“分层导航 + 按需分页”的方向。 |
| A-MEM | [arXiv:2502.12110](https://arxiv.org/abs/2502.12110) | Zettelkasten 式原子笔记、链接与演化；演化靠 LLM，我们只借原子记录与链接不变量。 |
| Zep | [arXiv:2501.13956](https://arxiv.org/abs/2501.13956) | 时序知识图谱：旧边失效但保留历史关系；对应“保留 superseded + query-time 当前视图”。 |
| MemoryOS / Mem0 / MemOS / Memory-R1 等 | [Mem0](https://arxiv.org/abs/2504.19413), [MemOS](https://arxiv.org/abs/2507.03724), [Memory-R1](https://arxiv.org/abs/2508.19828) | 生产系统常用 LLM 抽取、向量/图库或 RL 调用；可借生命周期、评估与成本口径，不照搬运行方式。 |
| MemoryAgentBench | [arXiv:2507.05257](https://arxiv.org/abs/2507.05257) | 四能力：准确检索、测试时学习、长程理解、选择性遗忘；有助于我们补“更新/遗忘”测试。 |
| LongMemEval | [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) | 五能力：信息抽取、多会话、时间推理、知识更新、拒答；评测从静态问答转向长程交互。 |
| MemBench / MemoryBench | [arXiv:2506.21605](https://arxiv.org/abs/2506.21605) / [arXiv:2510.17281](https://arxiv.org/abs/2510.17281) | effectiveness / efficiency / capacity 等维度可转成我们的本地指标。 |
| Mem2ActBench | [arXiv:2601.19935](https://arxiv.org/abs/2601.19935) | 400 个工具任务、强依赖长期记忆；用任务结果测记忆是否转化为行动。 |
| MemoryArena | [arXiv:2602.16313](https://arxiv.org/abs/2602.16313) | 相互依赖的多会话 agentic 任务；LoCoMo 近饱和不代表能完成这类任务。 |
| BEMULA | [arXiv:2610.18052](https://arxiv.org/abs/2610.18052) | “按要求遗忘”的基准，系统端到端成功率很低；先做保留/隔离/可恢复，不把自动删除当省事方案。 |
| STALE | [arXiv:2605.06527](https://arxiv.org/abs/2605.06527) | 相当于“隐式冲突 + 过时前提 + 下游行为”的 400 场景；最好模型总体约 55.2%，说明检索到更新不等于会按它行动。 |

### 3.2 写入、失效、检索与安全：哪些证据改变我们下一步排序

| 工作 | 一手来源 | 对我们的含义 |
|---|---|---|
| Keep the Receipts（NeurIPS 2026 AgenticOS Workshop poster） | [官方页](https://neurips.cc/virtual/2026/loc/sydney/166766)（未见 arXiv） | 删除被取代轮次伤及总体与多会话；token-matched refill 不能补回主要缺口，隔离优于删除。workshop/单作者，弱证据。 |
| CALM | [arXiv:2610.38573](https://arxiv.org/abs/2610.38573) | 持久保留与查询时准入解耦；保留旧状态利于历史问答。 |
| In Sight, But Out of Mind | [arXiv:2607.29433](https://arxiv.org/abs/2607.29433) | 16 个系统/1000 偏好；最好的记忆利用率约三分之二，oracle 近九成，检索不是主因；偏好需要被显式化。 |
| From Recall to Forgetting（ACL 2026 Findings） | [arXiv:2604.20006](https://arxiv.org/abs/2604.20006) | FAMA 指标惩罚对失效/过期记忆的依赖；把“作废旧值后还答旧值”纳入评测。 |
| When Retrieval Is Not Enough（NeurIPS 2026 PALM Workshop） | [arXiv:2610.36308](https://arxiv.org/abs/2610.36308) | 证据预算增加时准确率会降；过期陈述的干扰与预算/排序有关，不能只加召回。 |
| APDMem（EMNLP 2026 Industry） | [arXiv:2610.02472](https://arxiv.org/abs/2610.02472) | progressive disclosure 分层按需展开；只需访问小部分原文。 |
| MemMachine | [arXiv:2604.04853](https://arxiv.org/abs/2604.04853) | 摘要报告检索阶段调参的收益可大于写入阶段的整理；我们的体检/检索调参要先有本地基准。 |
| Memp（ACL 2026 Findings） | [arXiv:2508.06433](https://arxiv.org/abs/2508.06433) | 程序性记忆的步骤级/脚本级、更新、纠正、弃用；支持 strategy/template 的版本化字段。 |
| ReasoningBank | [arXiv:2509.25140](https://arxiv.org/abs/2509.25140) | 成功与失败都可沉淀为可检索策略；失败样本与已验证标签要对称保存。 |
| ACE | [arXiv:2510.04618](https://arxiv.org/abs/2510.04618) | 增量 playbook 当生长证据，需防 brevity bias/context collapse；反思放体检而非每轮。 |
| From Interaction Traces to Persistent Skills | [arXiv:2609.04869](https://arxiv.org/abs/2609.04869) | 版本化技能库 + frozen snapshot；更新需可回滚并明确适用范围。 |
| How Memory Management Impacts LLM Agents | [arXiv:2505.16067](https://arxiv.org/abs/2505.16067) | 错误经验会沿 subsequent retrieval 传播，experience-following 的收益与风险同源。 |
| Utility Under Attack | [arXiv:2608.21230](https://arxiv.org/abs/2608.21230) | 内容筛查与 provenance 加权无法完全阻断投毒；要限占用、隔离、来源/确认边界。 |
| MemoryGraft | [arXiv:2512.16962](https://arxiv.org/abs/2512.16962) | “成功经验模板”本身就是持久攻击面；strategy 层要有来源与回滚。 |
| AgentPoison / MEXTRA | [arXiv:2407.12784](https://arxiv.org/abs/2407.12784) / [arXiv:2502.13172](https://arxiv.org/abs/2502.13172) | 低比例记忆投毒可影响行为；黑盒记忆抽取是隐私风险，检索输出与来源显示要最小化。 |

## 4. 映射到本插件：已经做对的地方与不能误读的“先进”

- **已经同向**：五层 + strategy/templates 分层、原始证据留盘、`superseded` 不删除、`source`/`verified`/`origin` 台账、每日确定性体检、hook 使用统计与本地 BM25 检索。它们分别对应 write–manage–read、来源追踪、失效保留与低 token 维护。
- **需要补的语义**：`isRecallEligible` 当前会直接把 superseded 排除出普通召回。这保护了当前视图，但用户明确问历史时缺少显式入口；下一步应把“当前视图 / 历史视图”做成参数或由 query 显式触发，而不是删除旧记录。`depends_on` 与体检的待复查清单可承载过时状态的下游传播。
- **不能误读**：文献中的高效系统大量依赖 LLM 记忆管理器、embedding、图数据库或 RL，那些不是“免费”的。我们保留纯 Markdown、无训练、零 token 确定性维护作为设计边界，只借字段、语义与离线评测。

## 5. 进一步提升的方向（按建议优先级）

1. **P1：非破坏性时间有效性 + 查询时准入。** 给有时效的记录/模板增加可选 `valid_from`、`valid_to`、`learned_at`；`note_recall` 默认当前视图，显式历史参数才能召回被取代对象，并在结果中标注状态；利用 `depends_on` 输出受影响下游供体检复核。依据：Keep the Receipts、CALM、Zep、STALE。**零 token**，纯 frontmatter/排序/体检变更。验收：更新前后问题分别答对；历史问题能取到旧证据；删除/隐藏不能是唯一实现方式。
2. **P2：把记忆利用率做成闭环指标。** 在 `hook.gain`、`verified`、`uses`/`success_rate` 上加入“命中 → 答复引用/采纳 → 用户裁决或任务通过”的本地计数；构造 10–20 条不重述背景、但必须使用先前记号/模板/适用条件的数学任务，脚本核对期望，不调用 LLM judge。依据：In Sight, But Out of Mind、Mem2ActBench、STALE、FAMA。**零 token / 本地 fixtures**。在数据不足前只报告，不自动改排序。
3. **P2：扩充“能力 × 指标”的本地评测 harness。** 在现有 `scripts/qa` 增加：更新后旧值干扰、时间推理、拒答、选择性遗忘（用“按请求归档/隔离”的版本）、隐式冲突、跨 episode 综合、预算/字符效率；同时报召回 hit、证据正确路径、注入字符、查询轮次与延迟。参考 LongMemEval、MemoryAgentBench、MemBench、STALE、BEMULA。**不引入新线上模型调用**；先测再谈改实现。
4. **P2：写入治理和来源/投毒边界继续加固。** 继续用已存在的 origin/verified 台账，不另造第二套；写操作保留 `NOOP`（没有新信息就不写）审计、追加/新版本/归档/不删除，并在检索结果中显示来源等级；把 strategy/template 的“成功经验”当高价值投毒面，冲突显式交用户。依据：MemoryGraft、Utility Under Attack、AgentPoison、ACE、C6。**零 token，复用现有字段优先**。
5. **P3：预算感知的渐进披露与程序性记忆版本化。** 先量现有章节/检索的字符与命中，再决定是否按查询压缩导航、增加 strategy/template 的版本、适用边界、失败样本与可回滚字段（Memp、ReasoningBank、APDMem、MemMachine）。不要引入神经压缩器，也不要把 embedding、图数据库或 RL 记忆管理当默认下一步；它们与本地零 token 约束冲突。

## 6. 本轮不做的方向

- 逐轮 LLM 抽取/归并/反思、自动重写用户笔记：增加 token 和失败面，且写错会传播；必须用户确认，放体检/提案。
- embedding、图数据库、重排服务、RL 管理记忆：部署与训练成本不符合本插件，现有 BM25 + hook 的本地收益仍需先量。
- 自动删除/遗忘：BEMULA、Keep the Receipts 与 STALE 都不支持把删除当安全或高分的捷径；保留、隔离、归档、显式当前/历史视图更稳。
- 用来源加权宣称“真实性”：Utility Under Attack 和 MemoryGraft 明确指出来源与内容筛查的决定边界。

## 7. 证据边界

- 本轮是摘要级文献梳理，不是系统综述/meta 分析，也没有复现实验；数字仅是检索所得论文摘要或官方页面，不等于本插件的效益承诺。
- Keep the Receipts 是 NeurIPS 2026 AgenticOS Workshop poster，单作者、未见 arXiv；仅用官方页核对，作弱证据。LongMemEval-V2 的 ICML 2026 venue、Mem0 的 ECAI 2025 等存在二手/索引证据，正文只采用 arXiv 确认信息。
- 所有“建议优先级”仅是依据本轮证据与本地成本约束的判断，不代表已实施。已实施项与当前测试计数见 `docs/dsh-0.3.0-rc.1-assessment-2026-12-15.md` 的后续落实段和 `docs/changelog.md`。
