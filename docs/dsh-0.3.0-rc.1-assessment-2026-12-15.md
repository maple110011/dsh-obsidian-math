# DSH 0.3.0-rc.1 适配与性能评估（2026-12-15）

> 类型：record（一次性适配评估与性能建议）
> 状态：current as of 0.8.3 (2026-12-15)
> 权威范围：`dsh-math-memory` 0.8.3 在 DSH `0.3.0-rc.1` 上的兼容性判定、已实施改动、验证覆盖和性能建议。
> 被替代：—（取代 [dsh-0.2.2-assessment-2026-11-04.md](dsh-0.2.2-assessment-2026-11-04.md) 对“当前宿主”的时效结论；旧文仍保留当时证据）
> 核对证据：本机安装的 `@deepseek-ai/dsh` 版本为 `0.3.0-rc.1`，Node 为 `v24.24.0`；安装包的 `docs/upgrade-guide/README.md`、门禁输出与合成探针读数见 §3–§4。

本评估的起点是 [dsh-0.2.2-assessment-2026-11-04.md](dsh-0.2.2-assessment-2026-11-04.md) 的目标版本 `0.2.2-rc.1`，终点是本机 DSH `0.3.0-rc.1`。按照安装包的升级指南索引，我从 `v0.2.2-rc.2` 的条目开始逐节核对到 `v0.3.0-alpha.1`（这个版本目录描述升级到 `0.3.0-rc.1`）。本机 Node `v24.24.0` 满足当前 DSH 的 `^24.22.3 || >=26.13.1` 要求。

## 0. 一页结论

| 项目 | 结论 |
|---|---|
| 实际阻断 | **1 个已复现的阻断**：插件在预设装载阶段读取 Cordis 已删除的 `ctx.root`，导致 `session/create` 返回 `ok:false`，并报 `failed to mount … cannot get property "root" without inject`。修复后真实 DSH 自建 profile 的 10 项断言与真实部署副本的 26 项断言全部通过。 |
| 已适配的契约变化 | 除 `ctx.root` 外，本轮还对齐了四项有实质影响的当前契约：Web 路由默认需要宿主鉴权、提示词章节使用有序 provider、文件元数据用不透明 `version` 令牌而非 mtime、客户端运行在 React 19。另显式关闭新默认开启的 `apply_patch`，避免静默扩大助手工具集。 |
| 没有交集的部分 | 插件的 `settings.section` 槽位、自建客户端包 `__ModuleLoader__.load` 封装、`ctx.loader.internal.import`、`defineTool` / `ctx.tools.register`、`workspaceRegistry`、`fs/observed` 事件签名和已携带的 YAML 配置仍与当前版本兼容。 |
| 声明范围 | 本轮保留 `engines.dsh: ">=0.1.7-rc.2"`，因为该范围接受当前 `0.3.0-rc.1`，且本轮改动保留了旧路径的回退。**更老的版本没有在本轮重新做实机验证**；是否把支持范围收紧到 `^0.3.0-rc.1` 是单独的支持矩阵决定。 |
| 验证结果 | 定向门禁：记忆回归 481/481、面板路由 70/70、真实 DSH 预设 26/26、从零自建真实 profile 10/10、补丁 YAML 28/28；文档一致性、声明生成、preset 体文件清单、版本一致性和 `main.js` 新鲜度均通过。完整 `npm test` 的环境边界见 §3.3。 |
| 性能结论 | 在一个含 240 张记录卡、80 张模板、120 条 episode、60 条备忘录、120 份会话日志和 300 篇普通笔记的合成库上，热身后一轮记忆章节生成耗时中位数 116.2 ms，单轮仍有 94 次 `readFileSync`、120 次 `statSync` 和 125 次 `readdirSync`。主要耗时来自每轮重读备忘录并分词（56.5 ms）、递归扫描会话日志（23.2 ms）和重读静态索引/卡片（35.6 ms）。 |

**最优先的三条性能建议**：① 在按宿主文件 `version` 失效的缓存里保存 `memoDigest` 的解析/分词结果与静态章节；② 把递归会话日志扫描移出提示词组装，改为宿主会话投影/事件订阅或带失效信号的增量索引；③ 给 `note_recall` 按文件 `version` 缓存已分词文档和文档频率，避免每次查询重分词整库。详细读数和验收判据见 §4。

## 1. 升级范围与判定

### 1.1 有交集、必须处理的升级指南

| 升级条目（从旧到新） | 变更 | 本插件的处理 |
|---|---|---|
| `v0.2.2-rc.2/cordis-root-and-intercept-metadata` | Cordis 4.2 删除 `ctx.root`，改用 `ctx[Context.root]`。 | `note-tools.mjs` 的 `loadDefineTool` 改用全局符号 `Symbol.for("cordis.root")`，并保留 `ctx.loader?.ctx?.baseUrl` 与 `ctx.baseUrl` 回退。这个问题会在预设装载时直接失败。 |
| `v0.2.2-rc.2/connection-page-peer` | WebServer 的命名路由默认 `auth: "required"`。未声明准入的路由需要宿主 cookie/Peer。 | `/memory-panel` 路由显式声明 `auth: "anonymous"`，继续由插件自己的 loopback、Origin、共享令牌和服务端 root 白名单负责鉴权；路由测试固定这个声明。 |
| `v0.2.2-rc.2/client-module-metadata` | 自定义客户端 bundle 可携带样式元信息；无编译 CSS 的产物可以省略。 | 客户端产物没有 CSS Modules 或生成的样式节点，仍然通过 `window.__ModuleLoader__.load({ id, factory })` 登记；本轮清理了构建配置里已经不存在且从未被引用的运行时外部依赖。 |
| `v0.2.2-rc.4/workspace-write-boundary-follows-root` | `workspace-write` 的边界跟随会话工作目录。 | 仓库的 sandbox / fs 配置已经在 YAML 中把相对路径展开成绝对路径；本轮没有改变这一策略。 |
| `v0.2.2-rc.3/cordis-loader-entry-validation` | Loader 校验条目选项，Include 改用 YAML 1.2。 | 重新生成两份预设声明后实际启动通过；补丁 YAML 的 28 项校验通过。 |
| `v0.2.2-rc.5/system-prompt-integrations`（配合当前 DSH 的提示词实践） | 系统章节是可增量更新的来源；当前实践要求用 `ctx.systemPrompt.section()` 添加文本，不监听 `system-prompt/assemble` 改写整段文本。 | 把记忆章节从对整段提示词的改写迁移为具名、有序的 `ctx.systemPrompt.section` provider；章节名 `dsh-math:memory`、顺序 `10300`，没有 Agent 时返回空字符串。 |
| `v0.2.3-alpha.1/node-24-22-3` | 当前 DSH 要求 Node.js 24.22.3+（24.x）或 26.13.1+。 | 没有修改插件自己的 `engines.node (>=22.5)`，但 README 已如实改成当前宿主要求；本机 `v24.24.0` 满足。 |
| `v0.2.3-alpha.2/apply-patch-default-on` | `apply_patch` 默认跟随 `edit` 的开启状态。 | 在预设的 `tool-fs` 行显式设置 `applyPatch: false`，并重新生成包内与平铺两处声明，保持原有最小工具集。 |
| `v0.2.3-alpha.2/react-19-client-runtime` | 客户端运行在 React 19 上；peer 依赖应为 `^19.3.1`。 | 客户端包模板和安装时生成的清单都把 `react` peer 改为 `^19.3.1`。代码只使用 `useState`/`useEffect` 等兼容 API，没有已移除的 React 18 API。 |
| `v0.2.3-alpha.2/tool-registry-roots` | 工具执行器改为根注册表，每次执行携带工具定义；作用域注册仍然可用。 | 插件只用 `ctx.tools.register(defineTool(...))`，不调用被移除的 `register(tool, { when })`、`resolve()` 或 `schemas()`；真实 DSH 会话建得起来，说明注册路径可用。 |
| `v0.2.3-alpha.2/client-packages-dynamic-plugins` | ui-slots、ui-primitives、ui-dockkit 改为立即加载的动态客户端插件包。 | 插件源码不直接 `import` 这三个包的值，只通过上下文注入的 `slots` 服务注册 `settings.section`；标准 Web 组合已经提供这些行。 |
| `v0.2.3-alpha.4/exec-host-rename` 等 0.2.3 后期条目 | 工具执行环境、会话投影、子 agent 等 API 改名或迁移。 | 本插件没有声明这些服务或导入这些包；逐项对照源码后无交集。 |

### 1.2 按索引摘要筛掉、没有交集的指南

我按升级指南索引的摘要筛掉了以下类别，原因是插件源码没有引用对应的包、服务、槽位、配置键或持久化字段：Computer Use 与桌面授权（macOS、Windows、显式系统输入、活动窗口）、Forge 与 GitHub/GitLab 查询、pi-ai 模型目录与路由默认值、Office 与 `document_*` 工具、PTC bootstrap 协议、会话状态与 `sessionData`/投影、Array Session 数据与测试工具、子 agent 提供方、语音输入、worktree、应用内预览、设置页内置插件分区、模型选择默认值。唯一在 0.3 新版本目录里的条目是移除 `@deepseek-ai/dsh-client-ui-rewind`，本插件没有引用它。

## 2. 已实施改动与证据

### 2.1 恢复预设装载：不再读取 `ctx.root`

- **根因**：当前 Cordis 去掉了 `ctx.root` getter。插件在 `loadDefineTool` 里读取这个属性时会抛错，导致整个 `math-memory` 预设挂载失败，用户表现为新建会话失败。
- **改法**：用 `ctx[Symbol.for("cordis.root")]` 取得根上下文，再读取 `rootContext?.baseUrl`；找不到时继续尝试 `ctx.loader?.ctx?.baseUrl` 和 `ctx.baseUrl`。这个改法不需要静态导入 Cordis，仍然适用于 Node 找不到宿主 `node_modules` 的安装位置。
- **证据**：基线门禁在修复前真实返回 `session/create ok:false`；修复后 `test-real-profile-accept.mjs` 10/10，`test-agent-preset.mjs` 26/26，两个测试都实际启动了 `0.3.0-rc.1` 并创建会话。

### 2.2 显式声明记忆面板路由的鉴权归属

- **根因**：当前 WebServer 的命名路由默认要求宿主认证。插件此前依靠自己实现的 loopback、同源、共享令牌和 root 白名单，因此没有声明路由级策略。
- **改法**：在 `math-memory-panel.mjs` 的注册项中增加 `auth: "anonymous"`，让宿主把请求交给插件自己的鉴权检查。插件仍然只接受 loopback 访问、拒绝外部 Origin、执行共享令牌检查，并限制 root 必须位于服务端允许的 workspace 集合中。
- **证据**：路由测试在第 70 项断言里固定 `kind/path/auth`；真实 DSH 的端到端检查也验证了“带插件允许的 root 时返回 200，带不属于服务器的 root 时返回 403”。在修复前的旧读取路径上，同一请求在未带宿主 cookie 时会得到 401，正好说明这个声明不能省略。

### 2.3 使用当前推荐的提示词章节注册

- **根因**：旧实现监听 `system-prompt/assemble` 并返回一个扩展后的整段对象。当前 DSH 把系统提示建模为可增量更新的有序章节，并在插件实践中要求用 `ctx.systemPrompt.section()` 添加文本，避免覆盖其他插件的贡献。
- **改法**：注册 `dsh-math:memory` 章节，顺序设为 `10300`，排在当前 DSH 内置章节的最大值 `10200` 之后；provider 在没有 Agent 的诊断组装中返回空字符串，在有 Agent 时调用原本的同步生成逻辑。`MemoryEngine.sectionForAgent` 也相应去掉不必要的 `async` 包装。
- **证据**：在 `test-memory.mjs` 中直接调用插件入口，断言注册的是 `ctx.systemPrompt.section` 提供者、顺序大于 `10200`、动态文本包含记忆章节标题；真实 DSH profile 则覆盖了完整启动路径。

### 2.4 使用当前文件系统的 `version` 令牌作为笔记缓存键

- **根因**：当前 DSH 的 `FsInfo` 只公开 `version`、`type`、`size`，不再提供 `mtimeMs`/`mtime`。旧代码把这些字段读成 0，结果缓存实际上只比较大小：文件被改成相同长度时，后续 `note_recall` / `note_links` 会返回旧内容。这是一处静默正确性问题，不一定会报错。
- **改法**：缓存条目改为保存宿主的不透明 `version` 令牌和 `size`；读取时先使用 `FsDirEntry.version`，缺失时才调用 `ctx.fs.stat` 并读取 `FsInfo.version`。仍然保留对旧字段的检测回退，但不再用 0 伪造“时间未变”。
- **性能收益**：目录枚举已经返回 `version` 和 `size`，所以插件不再对每篇笔记额外调用一次 `ctx.fs.stat`。在 688 篇文档的合成夹具里，插件级 stat 调用数为 0。
- **证据**：新增测试把同一篇文档从相同长度的 `ALPHA token` 改为 `BRAVO token`，第二次检索必须看到新内容；同时断言没有额外的逐篇 stat。记忆回归因此从 478 项增加到 481 项。

### 2.5 保持预设与客户端契约

- 在 `agent.cordis.yml` 的 `tool-fs` 中设置 `applyPatch: false`，然后运行生成器刷新包内和 profile 两处声明。
- 把客户端包与安装模板中的 `react` peer 改为 `^19.3.1`，并从浏览器构建配置移除已经不存在的 `@deepseek-ai/dsh-client-runtime/client` 外部依赖声明（客户端源码没有导入它）。
- 这些改动没有改变用户可见的工具名称、提示词章节的内容预算或客户端槽位。

### 2.6 测试夹具的修正（仅测试代码）

- Windows 沙箱拒绝创建 `node_modules` junction，原测试会把“bundle 未被解析所以路由 404”误判成插件路由回归。隔离环境现在在 junction 失败时复制两个插件包；仅在这个临时副本路径上，再用当前检出覆盖宿主的 `dsh/` 文件，以便验证当前源码。真实用户的 `node_modules` 不会被写入。
- 路由测试在清除环境变量之前恢复服务端 registry 的测试工作区，避免前面的状态残留导致“没有 env root”分支错误写到 `D:/notes`。
- 两个依赖当前日期的记忆测试夹具改为相对 `Date.now()` 的日期，避免 2026 年 12 月后固定日期自动老化。

## 3. 验证记录与边界

### 3.1 定向验证（本轮实际执行）

| 命令 | 结果与覆盖 |
|---|---|
| `node scripts/test-memory.mjs` | **481/481**。覆盖缓存 version 令牌对同大小改写的失效、目录枚举版本避免逐篇 stat、`ctx.systemPrompt.section` 注册与动态文本。 |
| `node scripts/test-panel-routes.mjs` | **70/70**。新增前缀路由的匿名准入断言并验证 200/400/403 等边界。 |
| `node scripts/test-agent-preset.mjs` | **26/26**。用真实 DSH `0.3.0-rc.1` 启动隔离的 `notes-assistant` profile，成功创建会话；当前检出源码副本的记忆面板路由返回 200，外部 root 返回 403。 |
| `node scripts/test-real-profile-accept.mjs` | **10/10**。从仓库源码离线物化全新 bundle profile，首次启动、会话创建和 token 打印都通过。 |
| `node scripts/check-patch-yaml.mjs` | **28/28**。相对 vault 路径在 `workspaceRoot`/`cwd` 中都会求值成绝对路径。 |
| `node scripts/check-engine-sync.mjs` | OK（23 个共享符号：17 同步、6 个有记录的偏离；2/2 重命名配对，0 个过期）。 |
| `node scripts/build-preset-declaration.mjs --check` | OK：两个通道各只在所属层声明一次预设。 |
| `node scripts/check-preset-body-lists.mjs` | OK：相对行清单、入口闭包和三条安装通道一致。 |
| `node scripts/check-version-consistency.mjs` | OK：所有版本声明为 0.8.3。 |
| `node scripts/check-plugin-manifest-meta.mjs` | OK：当前 DSH 的 reader 接受本地化标题、描述和图标。 |
| `node scripts/check-doc-consistency.mjs` | OK：13 个可比较计数锚点全部匹配；认证计数因该套件在本环境未运行而按设计跳过。 |
| `node scripts/check-bundle-freshness.mjs` | OK：已提交的 `main.js` 与全新构建逐字节一致。 |
| `node scripts/check-client-bundle.mjs` | 形制检查通过（入口存在、非空、使用 ModuleLoader 且声明的 client id 正确）；本环境禁止 esbuild 启动子进程（`spawn EPERM`），所以没有做逐字节重建比较。这是环境边界。 |

### 3.2 未运行或有环境限制的项目

- 本轮没有运行带真实模型 token 的 `npm run qa:e2e`，也没有在真实 Obsidian 窗口里重载插件做人工 UI 验收。
- 本机的 Windows 沙箱禁止部分捕获型子进程和图形界面测试：历史上 `installer e2e` 的 `spawnSync` 管道、`link server` 的无头浏览器 CDP 检查、`panel auth e2e` 的独立状态写入会失败或跳过。完整 `npm test` 的最终结果见下一条；这些失败都应与代码回归分开看待。
- 客户端源码本轮没有改动；`lib/client.js` 没有重新生成。构建参数只去掉了从未被导入的外部包，因此产物应保持不变，但本环境的 esbuild 子进程限制使逐字节对比无法执行；CI 的 Linux 任务会实际重跑这项比较。
- 本机已部署的 `notes-assistant` profile 仍装着上一次安装的文件。按设计，插件的代码变化要等用户重新安装或 Obsidian 重启时的引导刷新才落到该 profile；本轮没有改真实 vault 或用户的真实 profile。

### 3.3 全量门禁结果

本轮最终运行 `npm test`（即 `node scripts/run-gates.mjs`）得到 **52/55 通过、1 条 SKIP、2 条 FAIL**，耗时 169.9 秒。

- **FAIL `test: installer e2e`**：16 条断言因 `spawnSync` 子进程返回 `status=null` 而连锁失败，随后又因没有生成 profile 而报 `notes-assistant.patch.yml` ENOENT。同一环境在改动前的基线也失败；这符合本机沙箱禁止捕获型 Node 子进程的环境说明，不能当作安装器功能已经通过。
- **FAIL `test: link server port+token stability`**：21/22，仅“⑤ 真浏览器验证”因 Chromium 没有暴露 page target 而失败；端口、令牌、`/open`、`/feedback` 的其余断言通过。
- **SKIP `test: panel auth e2e (real dsh)`**：环境不允许 dsh 子进程写自身状态文件。

其余 52 条门禁全部 ok，包括本轮相关的 481/481、70/70、26/26、10/10、文档一致性、声明生成和 bundle 新鲜度。改动前同一环境的基线是 **47/55 通过、1 条 SKIP**；本轮覆盖了其中 5 条失败（记忆回归、面板路由、文档一致性、真实预设装载、自建 profile 接受会话），只剩与代码无关的环境边界。安装器的环境失败并不否定 10/10 的真实新 profile 测试，但那项测试也没有覆盖带 `pnpm` 的 CLI 安装路径；CI 仍需要补跑安装器 e2e。

## 4. 性能评估

### 4.1 方法

我写了一个不进入仓库版本控制的零 token 探针（当时位于仓库外 `._dsh030-assessment/perf-probe.mjs`），它创建临时合成 vault，注入真实的 `math-memory.mjs` / `note-tools.mjs` 入口，并在调用结束后清理临时目录。夹具包含：240 张记录卡、80 张模板卡、120 条 episode 索引、60 条 inbox 备忘录、120 份 zstd 会话日志、300 篇普通笔记；配置打开 `dialogueIndex` 与 `reminders`、关闭 `audit`，以隔离每日体检的偶发成本。Node 版本为 `v24.24.0`，系统时间为 2026-12-15。

下表的毫秒值是本机合成的实际耗时中位数或单次值；I/O 计数由对同步文件系统函数加计数器得到，代表一次真实调用会触发的插件级文件操作。它们不是生产 SLA，但足以定位稳定存在的重复工作。

| 工作单元 | 读数 |
|---|---|
| 热身后的 `memorySection.text({ agent })`（一轮记忆章节生成） | 中位 **116.2 ms**；12 次调用中位；每次 **94 次 `readFileSync`、120 次 `statSync`、125 次 `readdirSync`、10 次 `existsSync`**；生成的章节 9,603 字符。 |
| 其中 `memoDigest`（读取 60 条备忘录并按查询分词） | 中位 **56.5 ms**，约占上轮成本的一半。 |
| 其中 `findSessionLogs(120 份日志, 上限 20)` | 中位 **23.2 ms**；每轮都要递归遍历会话目录并 stat 日志文件。 |
| 其中 `buildMemorySection`（无对话索引/体检，且提前算好 memo） | 中位 **35.6 ms**；仍会读取配置、索引、卡片元数据等。 |
| `note_recall` 首次调用（688 篇文档，缓存冷） | **1,099.3 ms**；读 688 个文档，枚举 20 个目录，插件级额外 stat 为 0。 |
| `note_recall` 热调用（同一查询，连续 5 次） | 中位 **178.6 ms**；不再读文档原文，但每次仍有 20 次 `listDir`，每次都要重新分词和排序全部候选。 |

### 4.2 主要瓶颈及原因

1. **每轮提示词组装都重新做同质的文件读取与派生计算。** 记忆章节是本插件的核心热路径，但当前的缓存只有对话索引构建结果和每日体检报告等局部层次：`memoDigest` 每次重读全部备忘录并重新分词，`buildMemorySection` 每次重读索引与卡片元数据，`memoryConfigText` 也每次读取配置。一次热身后调用仍有 94 次同步读文件，这与查询是否变化无关。
2. **会话日志发现每轮都做递归目录扫描。** 即使索引已经命中内存缓存，`getDialogueIndex` 仍先调用 `vaultSessionLogs` → `findSessionLogs` 来验证日志指纹。夹具里的 120 份日志产生 120 次 `statSync` 和 125 次 `readdirSync`，时间约 23 ms；真实环境的会话总数与文件数越大，这项成本按日志目录规模增长。
3. **`note_recall` 只缓存原文，不缓存可分词的文档索引。** 本轮修复用宿主 `version` 令牌做新鲜度比较，并用 `listDir` 返回的令牌消除了逐篇 `ctx.fs.stat`；但热调用仍会在每次查询时重新对整个候选集做分词、文档频率统计和排序。冷调用约 1.1 秒、热调用约 179 ms 的差说明原文缓存有效，而剩余成本主要是重复计算。
4. **体检和面板属于低频/交互路径，但值得下一步量。** `/memory-panel/state` 处理函数每次请求都同步调用 `collectMemoryState`；每日一次的 `buildAuditReport` 已知会对卡片多读一遍文本（见 backlog 的“hook 卡审计重复读”）。它们不是每轮对话的主要成本，适合排在提示词热路径之后。

### 4.3 改进建议（按优先级）

1. **P1：为每轮记忆章节增加按文件 `version` 失效的分层缓存。** 先缓存 `memoDigest` 的“解析+分词”结果，以及 `buildMemorySection` 的静态章节；每轮只对参与缓存的源文件做低成本的版本比较，再组合当前查询相关的部分。验收可以用本报告的合成夹具：注入文本逐字节不变，而每轮 `readFileSync` 从 94 次降到个位数。缓存失效键应使用宿主 Fs 的 `version` 令牌而不是文件名，避免重新引入同大小 edit 的陈旧结果。
2. **P1：把会话日志扫描移出 `systemPrompt.section` 的同步路径。** 优先接入 DSH 的会话投影/事件订阅；如果历史跨会话日志暂时没有对应投影，则由宿主插件在后台维护增量索引，提示词 provider 只读内存快照。至少应把递归扫描改成按目录/文件版本增量缓存，或使用节流、事件驱动的刷新，并保留“当前会话不进索引”的规则。
3. **P2：为 `note_recall` 缓存已分词文档和文档频率。** 以每篇文档的 `version()+size` 为键保存 token 列表与统计量，查询时只做打分、边界检查和取 snippet；hook 权重与排序逻辑保持不变。需要先补一份确定性基准并跑 `engine-probe`，确认排序结果不回归。
4. **P2：把性能探针纳入 `scripts/qa`，但把回归阈值定在计数而非单机毫秒。** 合成夹具可以固定为 240/80/120/60/120/300 的规模；稳定断言“每轮组装读取文件数”“每轮日志扫描次数”“热召回是否仍有读文件”等可直接复现的计数，再用中位数作为观察指标，避免 CI 机器忙时误报。
5. **P3：体检和面板只做低风险整理。** 复用审计已读的卡片文本（现有 backlog 已记），为 `/memory-panel/state` 的结果加按 vault 版本的短时缓存或分页；不要在没有真实 UI 测量前引入持久化索引或复杂虚拟列表。

### 4.4 本轮已实施的低风险性能改进

本轮在修正 `FsInfo` 契约的同时，删除了 `note_recall` 每个文件一次的多余 `ctx.fs.stat`：目录枚举已经返回 `version` 与 `size`，现在直接把这两个字段传给缓存。这个改动既恢复了同大小改写的正确失效，也减少了文件系统调用；性能探针在 688 篇文档夹具上测得插件级 stat 调用数为 0（2026-12-15 晚复核：该数字来自探针，不是回归套件断言）。它不改变排序权重或输出字段。

## 5. 仍开放的风险与决定

- **支持范围仍然很宽。** `engines.dsh` 仍是 `>=0.1.7-rc.2`。当前版本能通过，是因为范围内采用 `includePrerelease` 且本轮保留了对旧 API 的回退；但更老版本本轮没有实机回归。若团队希望只承诺当前系列，可按 DSH 的版本声明规范收紧为 `^0.3.0-rc.1`，这会拒绝比 0.3.0-rc.1 更老的安装，属于支持矩阵决定，不应在适配补丁里悄悄完成。
- **Node 引擎字段尚未抬到宿主下限。** 插件 `engines.node` 还是 `>=22.5`；当前 DSH 自己要求 `^24.22.3 || >=26.13.1`。README 已说明“宿主才是这个下限的来源”，但是否把插件清单也抬高仍记录在 [backlog.md](backlog.md) 的“等用户拍板”表里。
- **`latestUserText` 读取的是实现字段。** 它使用 `agent.session.log`，并在当前 DSH 的公开 `Session` 类型中没有这个成员（运行时对象仍有该字段）；旧的 `session.messages` 分支则永远不会命中。本轮没有删除/重写它，因为这会需要异步事件读取或会话投影。建议在后续版本改用公开事件 API，并在改动时补“真实 Session 对象”的测试，而不是只用手造的 `log` 数组。
- **完整的性能改进需要产品取舍。** 分层缓存和增量索引会增加缓存失效与调试面，尤其是用户可以在另一窗口直接改 vault、或切换到另一个包版本时。建议按 §4.3 的顺序分步实施，每一步都用文本等价和计数回归作为门禁，不一次性推翻现有的注入行为。

## 6. 复现与验证入口

- 适配验证的入口：`node scripts/test-memory.mjs`、`node scripts/test-panel-routes.mjs`、`node scripts/test-agent-preset.mjs`、`node scripts/test-real-profile-accept.mjs`、`node scripts/check-patch-yaml.mjs`、`node scripts/run-gates.mjs`。
- 本机安装的当前 DSH 是 `0.3.0-rc.1`；升级指南索引在安装目录的 `docs/upgrade-guide/README.md`，安装文档路径为 `docs/upgrade-guide/v…/guide.zh.md`。
- 合成性能探针的代码在本次会话时位于仓库外 `._dsh030-assessment/perf-probe.mjs`，不在版本控制中；它只使用临时目录，已清理临时 vault 和 sessions 目录。若要把 §4 的数字变成长期门禁，应按 §4.3 第 4 条把夹具移入 `scripts/qa` 并重新设计计数断言。

## 7. 2026-12-15 晚追加：性能建议已落地，当前测试为 487 项

本节记录上一轮报告的后续落实；前六节保留当时的读数与判断，不把旧计划改写成已发生的事实。

- **性能已改动**：`MemoryEngine` 增加按文件 revision 校验的文本/卡片/备忘录缓存；`getDialogueIndex` 首次或切换 vault 时同步扫描，之后最多每 15 秒用 timer 后台复核，提示词组装只读快照；`note_recall` 按宿主 `version+size` 缓存解析结果、passage、tokens、tokenSet、tokenFreq，BM25 共享查询词频。实现细节与理由见 [docs/changelog.md](changelog.md) 的 2026-12-15 第二条同日期记录与 [docs/memory/design.md](memory/design.md) §7。
- **同夹具复测**：预热后 `memorySection.text` 12 次中位 **12.4 ms**（原 116.2 ms），每次读文件 **0** 次（原 94）、`statSync` 95 次（原 120）、`readdirSync` 3 次（原 125）、`existsSync` 1 次（原 10），注入文本仍 9,603 字符并与预热一致。独立的 688 文档排序微基准从 23.98 ms 降到 11.11 ms，前三名/分数一致。`note_recall` 端到端热调用 184.0 ms，原 178.6 ms，**没有观测到可靠改善**；模拟 `listDir` 的逐项 stat 主导端到端成本，不能把微基准收益当端到端结果。
- **回归**：`test-memory` **487/487**（新增 6 条缓存复用/同大小失效/排序等价断言），仿真 vault QA 探针 8/8 PASS；`main.js` 重建为 889,875 字节。全量 `npm test` **52/55 通过、1 SKIP、2 FAIL**，失败原因与第 3.3 节相同，仍是本机环境边界。
- **文献评估**：新增 [memory/agent-memory-update-2026-12-15.md](memory/agent-memory-update-2026-12-15.md)，并更新 [memory/references.md](memory/references.md)、backlog 与索引；证据只到摘要级，五条提升方向仍是候选，未实施。
- **部署刷新（2026-12-16 复核）**：2026-12-15 尝试时受沙箱限制未成功；2026-12-16 恢复完全权限后已把 `notes-assistant` 更新到 0.8.4（bundle 包与 staging 都包含修复后的 0.8.4，`node_modules` 通过 pnpm 重新链接；真实预设回归 26/26，`session/create` 成功且 `/memory-panel/state` 不再 401）。因此 preset 界面不再应出现旧 `ctx.root` 报错。
- **仍然开放**：`engines.dsh` 的宽支持范围、`engines.node` 的抬升、`latestUserText` 依赖的 `agent.session.log` 实现字段、真实 Obsidian 窗口人工验收与真实 token E2E，均见第 5 节及当前 backlog。
