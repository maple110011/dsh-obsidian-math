> 类型：record
> 状态：historical（2026-12-16 检索与全文阅读快照；后续新增文献用追加更正，不改写本记录）
> 权威范围：只覆盖 **2026-10-01 至 2026-12-16**（含）提交的 agent 记忆文献；更早的文献见 `agent-memory-update-2026-12-15.md`
> 被替代：—（是 2026-12-15 全时段摘要的日期限定补充）
> 核对证据：2026-12-16 用 arXiv API 检索，下载 16 篇论文全文（`._work/papers/`，不入库）逐篇分段阅读；引用到章节/表号，未复现实验

# 2026 年 10 月以后 agent 记忆文献深读（2026-12-16）

## 1. 检索边界与筛选

检索日是 2026-12-16。用 arXiv API 对 `all:"agent memory"`、`all:"memory agent"`、`all:"LLM memory"`、`all:memory AND all:agents`、`all:"memory poisoning"` 加 `submittedDate:[202610010000 TO 202612162359]` 查询，共得到 **245 条去重记录**；按标题与摘要排除机器人、视频、纯硬件/系统、生物医药等方向后，再按“本地文本记忆 / 检索 / 更新 / 评测 / 安全”筛选出 16 篇下载全文。本文是**定向深读**，不是系统综述或 meta 分析；没有实验复现。

这 16 篇分为三组：效率与基线（5 篇）、时效/依赖/准入（5 篇）、预算/选择/评测（6 篇）。不是按标题挑选：`LongMemOS` 虽自报最高，但只有单作者/单公司且外部基线未同协议复跑；`Raw-RAG` 与 `RAG in a Trenchcoat` 则提供了相反方向的强证据，说明“更复杂的记忆结构不一定更好”。

## 2. 结论先看

1. **不变的基线是原始证据。** Raw-RAG 在 7 个 benchmark–model 设置中 6 个排第一，Bridge 的最小 RAG 在标准基准追平复杂系统；两者都指出应先调好原文检索的覆盖与呈现，而不是在写时做不可逆的 LLM 抽取。
2. **“检索到”不等于“用上/用对”。** Bridge 的探针中规则 20/20 被检索到，但 13 个失败里 12 个已经以原文到达读者；仅把 standing rules 放到最前的诊断使 RA+ 从 52.6 升到 94.7（另一 run、小样本，不能当方法结论）。DC-Bench 中单历史准确率 46.4% 的系统配对后只有 4.1%，79.2% 的配对在同答一条历史。
3. **旧版本不能与当前版本一起进入当前候选集，更不能靠再加大预算补救。** StaleBench 里同一个 rank-1 陈述、相同 current@1=0.989 的两个政策，读者准确率可相差 0.327 vs 0.983；When Retrieval Is Not Enough 在 6K 上下文下把证据预算 64→512 token 后准确率 45%→32%，且 100/100 检索集已含最新陈述。
4. **依赖修复要区分“可能受影响”与“确实需重算”。** 结构可达后代不是全部要修；保留能支持结论的最小父依据比记录完整闭包更有用。StateGraph 的 Current/Stale/Uncertain/Historical/Needs-Recompute 与 Strict/Weak 区分适合做设计词汇，但它的边验证要 LLM，不能直接搬进零 token 每日体检。
5. **更新 `note_recall` / 预算要先有成对反事实评测。** 只报“top-k 命中率”会掩盖旧值污染、全 gold 未回收与预算饱和；这次最可复用的不是模型，而是 DC-Bench 的成对样本、All-Gold EM、字段守恒与剂量曲线。
6. **强负结果同样重要。** SQE 的选择性 LLM 查询扩展只比 dense 多 0.9 R@5（Holm p=0.092），与随机门不可区分，oracle 上限也只有 +5.3；不要为此增加默认模型调用。

## 3. 效率与基础检索（5 篇）

### 3.1 LongMemOS（arXiv:2612.04831，12-03）
- **机制**：单 Rust 可执行、写入零 LLM/零 learned embedding；不可变 append-only 账本，32 KiB UTF-8 边界分块、单调序号、UTC commit 时间与 SHA-256 字节核验；`supersedes` 保留旧版，先用 scope/`as_of` 过滤再检索，读取路径可用可选语义插件但默认词法/轻量索引。
- **自报结果**：10,957 条评测；LongMemEval-S 95.40%、M 92.40%，LoCoMo Cat1–4 92.86%，MemoryAgentBench micro-avg 75.92%。
- **审读**：单作者/公司自评；外部基线来自不同 reader/协议，没有同协议复跑；MAB 的 five-bucket 63.67%、paper-grouped 64.75% 与 headline 75.92% 差很大。值得借的是**字节锚点、`as_of`、版本链、scope 过滤**，不是 95% 这个数。
- **对本插件**：支持继续做本地确定性维护；可设计版本链与带摘要的证据回执，但不采用 Rust 服务端、多租户加密/许可那一整套。

### 3.2 GrepMem（arXiv:2611.25123，11-18）
- **机制**：GrepMem = 完整历史的 append-only 纯文本日志 + 正则搜索 `grep_history`；无 embedding、无提取、无额外模型。为使用该策略，作者对 Qwen3.5-9B 做 RL 训练。
- **结果**：ContextBench 95–97%，lossy 基线≤21%；BCP-Multi 比 SUPO 高 8.8 点；但 AMA stream 上约用 2.3× token 仅获得小幅提升。训练约 6K H100 小时。
- **审读/映射**：不能把 RL 训练搬进插件；**精确日期、数字、原话**可以用受限 grep/count 回看作为 BM25 的补充，但不要全局替代语义检索；原文已有 episodes 层，缺的是“何时走精确回看、如何限预算”的协议。

### 3.3 When Does Query Expansion Help Agent Memory?（arXiv:2611.40323，11-30）
- **机制**：SQE 只在 top-1 检索分低时让 LLM 生成伪执行轨迹/改写并做 RRF，意图减少 always-on expansion 的 token。
- **结果**：69.4% R@5 但只扩大 48% 查询；相对 dense-only 仅 +0.9（95% CI [+0.1,+1.7]，Holm 调整 p=0.092）；与同预算随机门 +0.5、CI 跨 0；oracle 门最多 +5.3。R@1 还会下降。
- **结论**：不增加默认 LLM 查询扩展；若将来实验，必须把**随机门**当对照并验证真实查询分布。

### 3.4 Is Complex Agentic Memory Always Needed?（Raw-RAG，arXiv:2610.30755，10-22）
- **机制/结果**：用 dense retrieval + rerank 直接在原始历史上检索的 Raw-RAG，在 7 个 benchmark–model 设置中 6 个排第一，比最强 agentic memory 高 0.13–5.53 点；作者还审查 14 个弱 RAG 基线。MAB 上 atomic-fact、summary、graph 三类写时增强分别掉 19.62、5.81、5.78 点，另花约 21.6–109.3M token。
- **审读**：它是 dense/rerank 基线，不是本地 BM25，且部分数据集只有 Raw-RAG-only 公平预算对照；但“覆盖了必要证据”的解释仍强：先把检索覆盖与证据路径做好，再谈写时结构。
- **映射**：把“原始笔记/原文检索”设为所有新记忆层必须超过的基线；已保存的笔记全文不应被卡片摘要替代。

### 3.5 RAG in a Trenchcoat / Bridge（arXiv:2611.22179，11-17）
- **机制/结果**：BRIDGE 用最简的 chained observation notes + hybrid BM25/cosine + 时间顺序渲染；在 LongMemEval-S 与 BEAM 落在与之前 SOTA 的 bootstrap CI 内，EverMemBench 高 5.7–6.3 点，读者 prompt 约 5–7K token/query；更复杂的抽取/反思/图原语几乎没有收回成本。
- **应用探针**：规则 20/20 被检索到；13 个失败中 12 个规则以原文到达仍未被使用；改“standing rules 置顶”使另一 run 的 RA+ 从 52.6→94.7，作者自己标为 diagnostic，非方法。
- **映射**：先做 A/B 检验“把当前必须遵守的 instruction/preference 规则放在注入最前”的零 token 呈现变化；不要宣称通用收益。

## 4. 时效、依赖与准入（5 篇）

### 4.1 When Does a Memory Descendant Need Repair?（arXiv:2611.35443，11-26）
- **机制**：区分结构后代、更新敏感的后代、已存错值的陈旧状态；提出 **certificate**（足以迫使当前结论的父值子集）。不要求完整 lineage；保留支持证书的父边即可。
- **结果**：同边数/同 precision-recall 的随机图陈旧覆盖仅 0.66–0.68，value-agreement/LLM 归因约 0.97–1.00；闭环重推少 44–57% 而精度接近 oracle。LLM 归因约 102K token/episode，仅省约 2K 修复 token，成本不对称。
- **映射**：`depends_on` 应记录“哪些父合起来足够推出本卡”而非所有 related；体检报告应区分“确定需复核”和“仅结构下游”；但数学卡没有可判定的布尔规则，不能自动算证书或判定 stale。

### 4.2 StateGraph（arXiv:2611.02912，11-02）
- **机制**：状态词表 `Current / Stale / Uncertain / Historical / Needs-Recompute`，依赖边分 Strict/Weak/None，BFS 只沿已验证边；有备选支持时允许 re-ground。
- **结果**：自建 StateChangeBench 50 例；Impact-F1 79.5 vs CUPMem 64.3（D3+ 75.1 vs 49.1）；CVR 7.6% vs 35.1%。代价约 12.5K token/例。
- **审读**：小样本、无显著性、单模型、代码/运行次数未完整保留；候选边发现、反事实验证和备选支持判定都调 LLM。适合借**词汇与分级报告**，不适合让体检自动推断“严格依赖”。

### 4.3 StaleBench（arXiv:2611.19752，11-15）
- **机制**：892 条来自 Wikidata/TempLAMA 的真实更新事实，标签为来源有效年份；引入 `contamination@5`，专门看与当前版本比较的旧版本是否拉低答案。
- **关键数字**：retention 与 retain-everything 两种政策 current@1 都是 0.989，但读者准确率分别只有 0.327 与 0.983（qwen2.5:14b）；另一个读者 0.684 vs 0.979。当前版本必须显式成为**唯一候选**，光排前不够。
- **映射**：`note_recall` 应先硬过滤 superseded/过期再排序；本地基准加入 `contamination@k`、旧值泄漏率，而非只看 recall。

### 4.4 DISCERN（arXiv:2611.15729，11-11）
- **机制**：ENT-310 企业 bench；声称 recall 已接近饱和，未解的是实体消歧、哪个时间态当前、证据不足时是否拒答。写时“只增不消”的双时态来源图，读时用 zero-LLM 工具循环在 answer/update/clarify/abstain 四个终态中选一。
- **结果**：macro 0.861、实体解析 0.800、abstention F1 0.924。
- **映射**：把“当前/历史/待澄清/拒答”作为记忆读取流程的显式状态；不直接复制它的 LLM 抽取图。

### 4.5 When Retrieval Is Not Enough（arXiv:2610.36308，10-26，NeurIPS 2026 PALM Workshop）
- **结果**：6K 历史下证据预算 64→512 token，准确率 45%→32%；32K 设置 69%→58%。作者审计每个检索集都含最新陈述（100/100），所以不是“没检索到”；把无关句替换成一条过期竞争句后，Qwen2.5 从 100%→44.6%、Qwen3-14B 100%→87.8%。
- **映射**：先解决版本选择/冲突，再谈加预算；注意本论文是 workshop 预印证据，具体数字不外推到本插件，但机制结论与 StaleBench 同向。

## 5. 预算、选择与评测（6 篇）

### 5.1 Compare Before You Pack / Vernier（arXiv:2611.40954，11-30）
- **机制**：冻结检索后的单次 prefill；用 1.7B LoRA 模型 + 双向集合头比较 32 个候选，学习阈值 τ 与预算内 0/1 背包选择。需要 BGE-M3、Provence、H800 训练与合成数据，不能直接落地。
- **结果**：LME-S +7.7 pp（三读者平均）、LME-M +2.5–2.8 pp，同时 50–57% token；不设阈值时 token +110% 且 LME 掉 1.95–2.5 点。
- **可借**：All-Gold EM、预算–token 曲线、候选顺序反转稳定性、阈值/预算消融；“把所有候选填满”不是免费。

### 5.2 MemFolder（arXiv:2611.26427，11-19）
- **机制**：同时压记录数 N 与每条长度 ℓ：RecordFolder 合并兼容记录、ContextFolder 压原文。依赖 LLM 的实体抽取/合并/压缩。
- **结果**：在 Mem0 等系统上保留 99.0% 平均性能且记录减半（如 LoCoMo/PersonaMem/LongMemEval）；三基准平均；报道没有充分报压缩一次性成本。
- **映射**：评估要同时报记录数、总注入字符/token；可先做确定性的重复候选/低效长期未用项归档，而非自动 LLM 合并。

### 5.3 DC-Bench（arXiv:2612.01503，12-01）
- **机制**：800 对轨迹，成对历史只在过去某信息不同、当前观测相同且正确下一步不同。分别测 L1 可恢复性与 L2 决定使用。
- **结果**：12 个现有方法最高 paired accuracy 57.5%（L1）与 27.9%（L2）；DC-Ledger 64.6%/37.5%；很多系统单历史准确率 46.4% 但配对只有 4.1%，且 79.2% 配对同答一条历史。
- **映射**：把 `scripts/qa` 升级为成对反事实检索基准，主指标 Paired Accuracy 与 All-Gold EM，不以单历史 accuracy 代替。

### 5.4 Memory Matters, but Retrieval Is Not Enough（arXiv:2611.35997，11-26）
- 40 个 MemoryArena 相互依赖任务 × 3 模型 × 3 次 = 1,440 观测；Mem0/Hindsight 把平均 progress 从 0.238 提到 0.316/0.311，但 strict completion 接近地板。检索量本身不解释差异：检索更多未必答得更好。
- **映射**：记录“检索到→被答复引用/用于行动→用户裁决”，不要用 `uses` 或检索命中代替效用。

### 5.5 How Much Should an Agent Remember?（arXiv:2611.26361，11-19）
- 在 AppWorld 上，某弱模型用全组 199 条 guideline 仅 51.2%，用约 29 条选中子集 55.4%；强模型 DeepSeek-V3.2 则随全量 191 条 +9.5 点。部署还遇到来源被合并静默丢失、重复 guideline 翻转、API 错误吞掉等问题。
- **映射**：记忆预算与筛选强度是模型相关变量；不能把更少或更多当普遍正确；需要按 host 模型做剂量曲线，并加“来源字段守恒”回归。

### 5.6 A Second Opinion for Memory（DGMA，arXiv:2612.21999，12-14）
- **机制**：同一冻结存储的三条读取视图（结构化事实、对白窗口、整段会话）误差不同；只在两视图不一致时做 selective repair/仲裁/重试，训练零、记忆零写入；高分歧层错误率 70.9%、高一致层 14.5%。
- **结果**：LoCoMo 72.6→80.3，22.6K token/题；label-free 的记忆改写反而掉 3.5–3.9 点。
- **映射**：我们已有一个 `coverage` 弱信号；可在现有 fixture 上审计哪些结构信号真有区分力，再考虑只对弱信号做额外查询；不要把自评仲裁升级成新的每轮 LLM 调用。

## 6. 最值得设计的改进方向（详见改进方案）

优先级（按证据强度 × 本地可行性）：
1. **读取时当前视图与污染度量**：当前/历史视图、失效版本在评分前硬剔除、`valid_from/valid_to`、`contamination@k`。
2. **成对反事实本地 QA 基准**：Paired Accuracy / All-Gold EM / 预算曲线 / 字段守恒；先测后改。
3. **主动规则置顶 + 可核验回执**：从现有 current instruction/preference 派生 `activeRules`，只读、不复制存储；命中附来源定位与字节/行摘要。
4. **依赖分级与最小支持依据**：`depends_on` 加 strict/weak/alt_support，体检只报不改；先做本地结构检查，避免 LLM 归因成本。
5. **精确回看与确定性预算打包**：受限 grep/count；DP 只做受控实验，不默认替换 BM25。

## 7. 证据边界与已排除的选项

- 预印本占绝大多数（DeepSeek 检索到 2026-12；`NeurIPS 2026 PALM Workshop` 与 `arXiv` 均非独立复现证据）。LongMemOS 还要标：单作者、自评、外部基线未同协议复跑，MAB 应同时报 63.67/64.75/75.92 三个口径。
- 不采纳（本轮）：默认 LLM 查询扩展（SQE 阴性）、写时 LLM 抽取/摘要/图扩展、GrepMem 式 RL、LongMemOS Rust/加密整套、Vernier 训练型 1.7B 选择器、默认 embedding/reranker、图数据库、自动改写依赖。
- 这就是设计依据，不是实施承诺；本轮没有改记忆实现。完整可执行步骤、数据契约与验收门槛见 [agent-memory-improvement-plan-2026-12-16.md](agent-memory-improvement-plan-2026-12-16.md)。
