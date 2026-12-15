# DSH 0.2.2-rc.1 适配评估（2026-11-04）

> 类型：record（一次性适配评估） · 状态：current as of 2026-11-04 —— 结论「0 条破坏性变更」，无需改代码。
> 权威范围：`dsh-math-memory` 0.8.3 在 dsh `0.2.2-rc.1` 上的兼容性判定与实证读数。
> 被替代：—（本文取代 2026-10-17 那份评估的时效；后者仍有效的地方在文中引用）
> 核对证据：`npm test` 双版本对照（53/55 通过、2 SKIP、0 失败）、真 dsh 冷启动 × 3 条安装通道、`--dump-config` 行树逐行 diff、真 stub-LLM 工具派发、11 条 `/memory-panel/*` 路由探测。工作证据落盘在仓库外 `E:\software\ss\Deepseek-Harness\._dsh022-assessment\`（`run021/`、`run022/`），不随版本控制。

> **判定口径**：**破坏** = 不改就坏；**静默失效** = 不报错但功能/声明悄悄退化；**机会** = 0.2.2 新接口；**无交点** = 逐条核对后确认用不到或上游未变。
> **对照基线**：`0.2.1-rc.5`（npm `latest`）→ **目标**：`0.2.2-rc.1`（npm `next`）。变更面 = 这两份 tgz 的实测差异 + 0.2.2 release notes。
> **通道说明**：`0.2.2-rc.1` 只在 `next` 通道；`latest` 仍是 `0.2.1-rc.5`。跟 `latest` 的用户本轮不受影响。

---

## 0. 一页结论

| 结论 | 读数 |
|---|---|
| **破坏性变更** | **0 条** |
| **需要动手的适配** | **上游适配 0 条**。评估提出的 3 条**非上游**问题已于 2026-11-05 全部落地（§3.1 绝对化 + 升级修复、§3.2 门禁三态、§3.3 README 记录 Node 前提）；`engines.node` 本身按支持矩阵留给用户拍板 |
| **运行时回归** | **三条安装通道全部通过**（bundle / `--direct` 包化 / `--flat` 平铺）；冷启动 `--dump-config` **stderr 0 字节、`not found` 0 条**；`session/create` **ok:true**（`agentPreset: notes-assistant`）；4 个笔记工具挂载并**真实派发执行**（`tool_result is_error:false`）；11 条面板路由全部命中；客户端半包在 shell 模块表内且 HTTP 200 |
| **门禁回归** | `npm test` **双版本 53/55 通过、2 SKIP、0 失败，逐条一致**；`test-tool-schemas` **22/22**、`test-tool-shape` **11/11**（均指向 **0.2.2 自带校验器**）、`check-plugin-manifest-meta` 全绿（指向 0.2.2 的 `dsh-app-boot` 阅读器）；`test-agent-preset` 在**隔离的 packaged 通道 profile** 上原为 25/26（「代码滞后」那条噪声，双版本相同，§3.2 已修，现 **25/25** + `[skip]`），**本仓库已部署 flat profile** 为 **26/26** |
| **最需要盯的上游改动** | `@deepseek-ai/dsh-tools` 重写（`ToolRuntime`→`ToolsService`，执行器拆成 scope 级插件）、`system-prompt/assemble` 参数降级为 `PromptPresentation`、`tools.mode` 变 `z.never()`、`fs-observation-policy` 默认关闭、Node 下限抬到 24.9 —— **逐条核对后对插件均无影响**（§2） |
| **npm 通道** | 只跟 `latest` 的用户不受影响；本轮是给 `next` 通道/尝鲜用户的适配 |

**一句话**：0.2.2 把 `dsh-tools` 重写、把执行器拆成 scope 级插件、把 `tools.mode` 设成非法值，这三件合起来是本轮最像「会弄坏插件」的改动 —— 但插件对 `@deepseek-ai/*` 的**静态 import 数为 0**，只经 `ctx.loader.internal.import("@deepseek-ai/dsh-tools", base)` 动态取 `defineTool`，而该 loader API 与 `defineTool` 选项集在两版之间**逐字未变**；执行器缺失也不影响自带 preset（回落到 root 的 native 执行器）。所以**不需要为 0.2.2 改任何代码**；本轮真正落地的是三条独立于上游的健康度修复：vault 路径绝对化（含升级修复）、门禁三态、README 的 Node 前提说明。

---

## 1. 判定总表（上游变更 → 本插件）

| # | 0.2.2 变更（release notes / 实测） | 对本插件 | 动作 |
|---|---|---|---|
| 1 | 兼容门禁：`evaluatePluginCompatibility` → `unmetRequirements`，**优先顶层 `engines.dsh`**，声明了就不看 peers；`semver.satisfies(..., {includePrerelease:true})` | 两版该函数**逐字节相同**（`dsh-app-boot/lib/index.js` 0.2.1 `:276-343` → 0.2.2 `:1094-1163`）。实测 `satisfies("0.2.2-rc.1", ">=0.1.7-rc.2", {includePrerelease:true})` = **true** ⇒ 门禁放行 | **不改**（陷阱 112：范围不得收紧成 `>=0.2.0`，prerelease 会失配） |
| 2 | **Node 最低版本抬到 24.9**（`dsh/package.json` `engines.node: ">=24.9.0"`） | 0.2.1 的 `dsh/package.json` **无 `engines`**。全树唯一运行时版本判断仍是 `cordis-plugin-loader/lib/index.js:35-36` 的 `if (major < 22) return` ⇒ **dsh 启动不校验 Node**，只有 npm 安装期警告。本机 Node **v24.14.1** 满足 | **P2**：插件 `engines.node` 仍是 `">=22.5"`（`package.json:61`），与宿主下限不一致（§3.3） |
| 3 | **`@deepseek-ai/dsh-tools` 重写**：`ToolRuntime` → `ToolsService`；类型拆成 `contracts.ts` / `executor.ts` / `pipeline.ts`；根导出 `projectToolSchema`、`ToolsService` 新增、`ToolRuntime` 保留为别名 | 插件经 loader 动态取 `defineTool` 并 `ctx.tools.register(defineTool({...}))`（4 处：`dsh/preset/note-tools.mjs:1429,1480,1561,1705`）。`register(def)` 签名只多一个可选 `options.when`；`DefineToolOptions` 字段全集**未变**；插件实际用的 `name/description/parameters/output{schema,render}/execute/presentCall/isConcurrencySafe` 全部仍在 | **不改**（实测 4 工具注册 + 真实派发成功） |
| 4 | **执行器拆成 Agent 作用域插件**：`tool-executor-native`（dsh-base 挂载且启用）/ `tool-executor-ptc`（`disabled: true`）；`tools.mode` 与 `DSH_TOOLS_MODE` 退役 | `@deepseek-ai/dsh-tools` 的 `Config` 变成 `{mode: z.never(), maxParallelSubCalls: z.never()}`（`lib/index.js:407-408`）——**给 `tools` 行写任何 `mode` 都直接让该 fiber 失败**。`selectExecutor` 沿 scope 链找，找不到再 `record ??= this.root`，根执行器由 dsh-base 的 `tool-executor-native` 行提供 ⇒ preset 自己不挂执行器**照样执行** | **不改**，但记一条硬约束：**永远不要往 `tools` 行加 `config.mode`**（当前插件没有，维持现状即正确） |
| 5 | `system-prompt/assemble` 的 waterfall 参数由 `PromptAssembly` 降级为 **`PromptPresentation`**（去掉了 `tools`；`tools` 在 waterfall 之后由 `SystemPrompt.assemble` 补回） | 插件监听器 `dsh/preset/math-memory.mjs:5148-5165` 做的是 `{...assembled, sections:[...]}` —— **纯 spread，不读 `tools`** ⇒ 天然兼容。`AssembledSection` 仍是 `{name,text,interpolate?}`（无新增必填）；`context.agent` 仍在（0.2.2 只**新增** `modelSelection`） | **不改**。⚠️ 将来任何想从 `assembly.tools` 读工具表的代码会拿到 `undefined` |
| 6 | 模型在 **prompt 组装与 pre-step 前固定**；`agent/request` 不再允许改路由；插件应通过 `agent.model` 选模型 | 插件的 prompt 变量只用了 `{{model}}`；`provider`/`model` 仍在 `dsh-agent-loop` 注册（0.2.2 `:1345-1346`，取值改为 `context.modelSelection?.model ?? agent.options.model`）。插件不碰 `agent/request` | **不改**（`{{cwd}}` 两版都未注册 —— 这是 0.2.1 的教训，未复发） |
| 7 | **`fs-observation-policy` 默认关闭**（dsh-base 0.2.2 该行 `disabled: true`） | 插件 `note_create` 用 `{kind:"createIfAbsent"}` 直接调 `ctx.fs.writeText`（`note-tools.mjs:1462`）。观测策略只提供 `fs/write-intent` 的**默认意图**；**独占性由 provider 自身保证**：`dsh-fs-local` 的 `writeTarget` 在 `expected.kind==="createIfAbsent" && existing` 时抛 `FS_NOT_OBSERVED`（0.2.2 `lib/index.js:1025`，0.2.1 `:871` 同）⇒ 防覆盖语义**不依赖**该策略 | **不改**。附注：`note-tools.mjs:1464` 的 `catch (FS_NOT_OBSERVED)` 分支**仍可达**（竞态兜底），不是死代码 |
| 8 | `dsh-fs` 新增 `patchText` / `deleteFile` / `moveFile` 与 `FS_ERROR_CODES`、`FS_PATCH_MISMATCH`、`FS_SAME_TARGET`、`fs/delete-intent` | 插件调用的 6 个方法（`resolve/stat/contains/listDir/readText/writeText`）签名**逐字未变**；`FsWriteIntent`、`FsObservation`、`fs/observed` 事件签名也未变（`math-memory-panel.mjs:407`、`note-tools.mjs:1467`） | **不改**（纯增量） |
| 9 | Cordis Core **4.1.0**、Loader **1.1.0**、Include **1.1.0** | `ctx.effect` / `ctx.on` / `ctx.emit` / `Service` / `inject` 签名未变；`!!js` 标签仍由 loader 的 `evaluate = new Function("ctx","expr",'with(ctx){return eval(expr)}')` 求值（0.2.2 `lib/index.js:359-364` 与 0.2.1 逐字相同）；`insert` 补丁语义（多块、`{id,name,config,disabled}`、重复 id）未变；`loader.internal`（ModuleLoader V1/V2）`internal.d.ts` **逐字相同** | **不改** |
| 10 | `webServer` 新增 `resource` 路由形态与 `readResource`；`registerFallback` 接受 handler 或 `{resource}` | 插件用 `ctx.webServer.register({kind:"prefix", path:"/memory-panel", handler})`（`math-memory-panel.mjs:407`）。`WebRoute` 类型逐字相同，`register` 是**放宽**（`WebRoute \| WebResourceRoute`），handler 调用点仍是 `await responder.handler(req, res)` | **不改**（实测 11 条路由全部命中） |
| 11 | 静态资源加 **ETag / 304**、前端静态改 resource 形态 | Obsidian 侧代理重写 HTML 时已 `delete headers.etag` 并改 `content-length`（`obsidian/main.template.js:1157-1159`）；非注入响应原样透传 ⇒ 304 语义不受影响 | **不改**（代理侧的既有处理仍然正确） |
| 12 | `agent-preset-registry` **注册改异步**（`Service.init` + `await sessionProjections.register`），新增 `presetForSession`、`inject: ["agents"]`；`tree.write()`→`commit()` | `@deepseek-ai/dsh-agent-preset` 的 `Config` **逐字节相同**（`{id 必填, name, description, order, plugins 必填}`）；registry 的 `Config` 也相同（`{default 必填, selectedDefault volatile}`）；`order` 仍被排序读取 | **不改**（实测 preset 挂载 + `session/create ok:true`） |
| 13 | Session Projection 注册 API 调整为异步 | 插件**不碰** `sessionProjections`（全仓 0 命中）；只读磁盘上的会话日志文件 | **不改**（零交点） |
| 14 | `permission-presets` 的「组合默认值必须命中某个 preset」校验 | 该校验**两版都在**（0.2.1 `:180` / 0.2.2 `:183`），且只在**推断出的** default 落为 `custom` 时触发。插件显式给了 `defaultPreset: math-memory-locked` 且表里有该项 | **不改**（实测 patch 命中、config 生效） |
| 15 | 官方组合包列表改由 `@deepseek-ai/dsh-official-bundles` 导出；`RETIRED_BUNDLES` 只含 `dsh-experimental-schedule-bundle` | 插件**不 import** app-boot（只有门禁脚本 `check-plugin-manifest-meta.mjs` 读它的 `readPluginMeta`，两版该函数逐字相同）；`dsh-math-memory` 不在 `RETIRED_BUNDLES` 里 | **不改** |
| 16 | 新增 `dsh.bundle.platforms` 校验（`assertBundlePlatform`） | 字段**缺席 = 允许所有平台**（`if (platforms === void 0) return;`）⇒ 本插件不受影响 | **不改**（机会：见 §4） |
| 17 | 工具激活条件 `tools.resolve` / `tools.executable`、`ToolRegistrationOptions.when` | 插件不按步启用工具，`register(def)` 单参数形态仍合法 | **不改**（零交点） |
| 18 | 「自定义插件市场」→「自定义插件索引」；插件管理页支持更新第三方包、失败回滚 | 插件安装器**以文件系统为准、不信退出码**（`dsh/install.mjs:1082-1098`），回滚面（`package.json` + lockfile）与 `.plugin-manager/` 布局未变 | **不改**（安装器已「以文件系统为准」；新诊断不改变该判据，属观察项） |
| 19 | `tool-fs` 新增可选 `applyPatch`（默认 `false`）；`sandbox-policy` 新增可选 `additionalWritableRoots` | 插件 preset 的 `tool-fs` 行不写 config ⇒ `apply_patch` 默认不出现（与 0.2.1 一致）；`sandbox-policy` 的 `{mode, workspaceRoot}` 仍合法 | **不改**（机会：见 §4） |
| 20 | `agent-instructions` 全局/项目链**分别**用 `maxBytes` 预算 | 插件只配 `maxBytes: 65536`（`dsh/preset/agent.cordis.yml:52-55`），仍合法；语义变化是**放宽** | **不改** |

---

## 2. 为什么「看起来最危险的三处」实际不危险（读码 + 实测）

### 2.1 `dsh-tools` 重写：插件不静态 import 任何 `@deepseek-ai/*`

`grep -rn "@deepseek-ai" dsh/ obsidian/` 在**运行时代码**里只命中三处，且全部是注释或字符串：`note-tools.mjs:65` 的 `internal.import("@deepseek-ai/dsh-tools", base, {})`、`build-client.mjs:32` 的 esbuild `external`、`install-into-profile.mjs:334` 的 `dsh.client.inject` 名单。**没有一个静态 `import ... from "@deepseek-ai/..."`**。

这条设计（`note-tools.mjs:44-70` 的注释解释过：预设模块住在 `$DSH_HOME/.agent-presets/` 时 Node 的普通 ESM 解析看不到宿主的 `node_modules`）在本轮**恰好**把一次大重写挡在了外面：`defineTool` 是从宿主运行时取的，取到的就是宿主自己那版。

### 2.2 执行器拆分：自带 preset 不需要挂执行器

0.2.2 的 `ToolsService.selectExecutor`（`dsh-tools/lib/index.js:624-633`）：

```js
let record;
for (const key of scopeChainOf(scope)) { record = this.scoped.get(key); if (record !== void 0) break; }
record ??= this.root;
const executor = record?.executor;
if (executor === void 0) throw new ToolExecutorUnavailableError();
return executor;
```

`root` 由 dsh-base 的 `tool-executor-native` 行（`:501-502`，**未 disabled**）`setExecutor` 写入。所以「preset 的 `plugins:` 里没有执行器行」不构成缺省失败 —— 落到 root 即可。实测证据：stub-LLM 造出的一次真实请求里挂载了 12 个工具（含 4 个 `note_*`），并**真实派发了 `note_recall` 且拿回 `is_error:false` 与 5 条候选**。

反向约束同样重要：`tools` 行的 `Config` 现在是 `{mode: z.never(), maxParallelSubCalls: z.never()}`，所以**任何**给该行写 `mode` 的 patch 都会让 fiber 直接失败。插件当前没有这种行（`grep tools.mode` / `DSH_TOOLS_MODE` 全仓 0 命中），保持现状即可。

### 2.3 `system-prompt/assemble` 参数降级：spread 写法天然兼容

插件监听器只做「`await next()` → 若 `context.agent` 为空则原样返回 → 否则往 `sections` 追加一段」。0.2.2 去掉的是 waterfall 参数上的 `tools` 字段，而插件从不读它。`AssembledSection` 也仍是 `{name, text, interpolate?}`，追加纯 `{name, text}` 仍合法。实测：捕获到的真实请求里 system prompt 含 `## 分层长期记忆（由 math-memory 自动注入…）` 与 `### 记忆记录摘要 / ### 记忆体检 / ### 工作记忆` 三个子段 —— 注入链路完整。

---

## 3. 建议改（4 条，均非「不改就坏」）

### 3.1 【既有地雷，优先】把 vault 路径落成**绝对路径**

`dsh/profile/cordis.patch.yml:33` 与 `:38` 把环境变量**原样**透传给两个要求绝对路径的配置：

```yaml
- id: sandbox-policy
  config:
    workspaceRoot: !!js process.env.DSH_WORKSPACE_ROOT ?? process.env.DSH_OBSIDIAN_VAULT ?? process.cwd()
- id: fs-sandbox
  config:
    cwd: !!js process.env.DSH_WORKSPACE_ROOT ?? process.env.DSH_OBSIDIAN_VAULT ?? process.cwd()
```

`sandbox-policy` 要求「absolute execution-world path」，0.2.2 报得更明确（`dsh-sandbox-policy/lib/index.js:69`：`workspace root must be an absolute execution-world path without NUL bytes`；0.2.1 同址 `:68` 是同一句、少了 NUL 后半句）。

**实测后果**（本次评估中我自己踩到并做了双版本对照）：传相对路径时，0.2.2 打印 `dsh: warning: 16 entries did not activate`，`sandbox-policy` 直接 Error，连锁 `fs` / `workingDirectory` / `pwsh-sandbox` / `session-controller` 等行 pending；0.2.1 相同输入 `17 entries` + 同一条错误。**而 boot 仍然成功打印带 token 的地址、web UI 照常打开** —— 用户看到的是「能用，但没有文件能力」。这正是本仓库反复记的「看退出码而非结构」形态（陷阱 89 同类）。

**已实施（2026-11-05）**，最终方案与上文最初设想不同——落点选在 **YAML 表达式**，而不是安装器 `resolve()`：

1. **`dsh/profile/cordis.patch.yml` 的两行改写成同一个绝对化表达式**（空 ⇒ `process.cwd()`；绝对 ⇒ 原样；相对 ⇒ 拼到 `process.cwd()`）。选这里是因为它是**唯一**能同时覆盖三个写入方的地方：安装器的脚手架拷贝、Obsidian 引导注入的 `DSH_OBSIDIAN_VAULT`、以及用户自己手敲相对路径。写在安装器里只能覆盖第一条。
2. **升级修复**：`ensurePosture` 有意**保留**已存在的 posture 文件（用户自己的层），所以光改脚手架只对新装生效。新增 `absolutizePosturePaths()`（`dsh/install.mjs`）在安装路径上、以及 `ensureAbsolutizedPosturePaths()`（`obsidian/main.template.js`）在每次引导时，把**旧的裸表达式**替换成新表达式。窄口径：只匹配那串 token、用户自己写的绝对字面量不动、幂等。折叠形态（dsh 的 config-editor 会把这些长 `!!js` 标量折到 ~80 列）也认。
3. **守卫**：`check-patch-yaml.mjs` 真的求值那两个表达式并喂相对输入（+3 断言）；`test-installer.mjs` 覆盖同线/折叠/用户字面量/幂等/缺文件五种形态（+7 断言）；`check-bundle-recovery.mjs` 断言**两份实现用同一个 stale 模式并产出同一个值**（+3 断言，因为模板不能 import，只能靠断言防止漂移）。
4. `docs/env-vars.md` 补了「路径类别名必须绝对化」纪律段。

**实证（真 dsh 0.2.2-rc.1，三分支）**：全新安装 + 相对 vault ⇒ 干净启动（0 pending）；**未修复的旧 profile ⇒ 复现 `15 pending` + 同一条 sandbox 错误，且照样打印 token**（证明「UI 能开」不是通过判据）；旧 profile + 升级修复 ⇒ 干净启动。变异验证：把表达式改回裸形式、把折叠形态放过、把修复变成 no-op、让两份实现分叉——对应断言全部变红。

> 为什么这条值得写进评估而不是当作环境问题：它**不是 0.2.2 的回归**（0.2.1 一模一样），但 0.2.2 把错误消息写得更明确之后，再留着「静默降级 + 照常进 UI」的形态就越发像是我们自己的疏忽。

### 3.2 【门禁噪声】bundle 通道下 `test-agent-preset` 的「代码滞后」应 SKIP

`scripts/test-agent-preset.mjs:217-237` 有一条检查「已部署 profile 的代码文件与仓库当前源码的差异」。它的判据是 `compared > 0`，而 `compared` 的算法是「遍历 `manifest.posture`，看其中有多少名字能在 `dsh/preset/` 或 `dsh/host/` 里找到源文件」。

**通道差异（2026-11-05 实测两份 `.install-manifest.json`）**：

| 通道 | `manifest.posture` | `compared` | 该检查结果 |
|---|---|---|---|
| bundle（`dsh plugin add`） | `["cordis.patch.yml"]` | 0 | `[FAIL] 没有可比较的代码文件（profile 形态变了？）` |
| `--direct` 包化 | `["package.json","cordis.yml","cordis.patch.yml","pnpm-workspace.yaml","notes-assistant.patch.yml"]` | 0 | 同上 |
| `--flat` 平铺 | 含 `math-memory.mjs` / `note-tools.mjs` 等 preset 体 | >0 | `[ok] 全部一致（比较了 N 个）` |

原因：packaged 通道按设计**不把 preset 体 `.mjs` 平铺进 profile**（bundle 走包内子路径、`--direct` 物化成 `.dsh-math-memory/` 包），所以 `posture` 里根本没有这些名字。结果是一条**只在 flat 通道才有意义**的检查，在另外两条通道上稳定红。

这是 `AGENTS.md` 警惕的「教人忽略红」形态：一条永远红的检查，会让下一个人对真正的红麻木。

**已实施（2026-11-05）**：改成三态，但**不是** `__SKIP__`（那是**整套**套件级别的声明，而同一轮里别的断言都真的比过）。改成套件内的一行 `[skip]` + 原因。**通过条件仍是 `compared > 0` 而非 `lagging.length === 0`** —— 滞后是正常的，做成硬失败会让每个没重装的用户永久飘红；实现时先写错过一次（flat profile 立刻 26→25），已改回并在注释里写明。实测：packaged profile **25/25** + 一行 `[skip]`；flat profile **26/26**（滞后 2/7 只提示）。变异验证：还原本的三态形态 ⇒ packaged profile 重新出现 `[FAIL]`、25/26。

（注：本仓库**当前已部署**的 profile 是 flat 形态，所以 `npm test` 在本机是 **26/26 全绿**；只有在隔离的 packaged 通道 profile 上才会看到这条噪声。这也解释了为什么它一直没被发现——本机跑不出来。）

### 3.3 【元数据】`engines.node` 与宿主下限不一致

`package.json:61` 写 `"node": ">=22.5"`，而 dsh 0.2.2 起要求 `>=24.9.0`。插件自身代码没有 24.9+ 依赖，所以**不是功能问题**；但 npm 会把「装在本机 Node 22.x 上」判为合格，而宿主 dsh 装不上/跑不起 —— 由 npm 的 engines 归因会指错对象。两个选项：

- 抬到 `">=24.9.0"`（会让仍在 22/23 上跑 0.2.1 的用户收到 npm 警告，但那是实话）；
- 或保持 `>=22.5`，在 `README`/`CHANGELOG` 明说「dsh 0.2.2 起需 Node ≥ 24.9」。

**已实施（2026-11-05）**：选了后者的**半条** —— `engines.node` **保持 `>=22.5`**（支持矩阵是产品决策，`engines` 不动），但两侧 README 各加一句「dsh 0.2.2 起宿主自己把下限抬到 Node 24.9，本插件无此要求」，并 `--write` 重记双语文档一致记录。抬不抬 `engines.node` 已登记 `docs/backlog.md`「等用户拍板」。

### 3.4 【观察】`agents` 行/`sessionProjections` 的机会留到下次

0.2.2 把 `sessionProjections.register` 改成异步、并新增独立 Session API（快照订阅 + 事件日志订阅）。插件现在的会话捕获是**扫磁盘日志文件**（`dsh/preset/math-memory.mjs:673` 的 `findSessionLogs`），能工作但绕过了宿主的事实源。改用投影/事件订阅属于重构，**不在本轮范围**，已作为观察项进 `docs/backlog.md`。

---

## 4. 明确不改（防止为「适配」而适配）

| 项 | 为什么不动 | 证据 |
|---|---|---|
| `defineTool` 的 9 个选项 | 两版逐字相同；插件只用到其中 7 个 | `dsh-tools/lib/types/schema.d.ts` 0.2.1 / 0.2.2 `DefineToolOptions` 同 |
| `ctx.fs` 6 个方法 + `createIfAbsent` 语义 | 签名逐字相同；独占性由 provider 保证，与观测策略无关 | `dsh-fs/lib/types/index.d.ts`；`dsh-fs-local/lib/index.js:1025` |
| `ctx.loader.internal.import(spec, parentURL, {})` | `internal.d.ts` 逐字相同（V1/V2 两形态都在） | `cordis-plugin-loader/lib/types/internal.d.ts` |
| `!!js` 标签与其求值作用域（`ctx` / `dshHomePath` / `process`） | 求值函数逐字相同 | `cordis-plugin-loader/lib/index.js:359-364` |
| 三份 patch 层（bundle / profile / overlay）的行形状与 `insert` 语义 | `applyPatches` 语义未变，多 `insert` 块仍合法 | `cordis-plugin-include/lib/index.js` 两版对照 |
| CLI 旗标（`plugin add/remove`、`--profile`、`--patch`、`--dump-config`、`--no-open`、`--port`） | `bin.js` 两版仅 chunk 文件名 3 行差异；`startup.js` 完全相同 | 逐字节 diff |
| `dsh.client` 契约（`inject` / `platform`）、`settings.section` 的 `id/order/label`、`locale.register(ns, dict)` | 三处注册选项表两版一致 | `dsh-client-modules/lib/index.js`；`dsh-cordis-client-runner/lib/client.js` |
| 会话日志格式（V4、`session.jsonl.zstd`、62 种事件类型） | `SESSION_FORMAT_VERSION` 两版都是 4；已知事件类型集合**完全一致** | `dsh-session/lib/index.js:56` + 事件类型枚举比对 |
| 插件 UI 的 CSS 变量（`--dsw-alias-label-*`） | 两版都还在（命中文件数还略有增加） | 全树 grep 计数 |

---

## 5. 未核实（明确留给下一次）

1. **浏览器里的面板 DOM**：客户端半包已在 shell 模块表内且 `HTTP 200`（2.59 MB），但**没有用真实 Chromium 打开页面确认渲染**。做到的是「模块被下发并注册」这一层。
2. **HMR 热替换**：0.2.2 的 `hmr` 行仍在，但「升级后不重启、直接热替换 bundle」这条路径未测；`docs/installation.md:112,134,215` 的「通常重启即可」措辞仍按 0.2.1 的证据写的。
3. **真实 DeepSeek API 的多轮行为**：工具派发用本地 stub 验证（`tool_use` → `tool_result`），未接真实模型 ⇒ 长会话下 `captureNow()` 定时任务、注入随轮次增长的表现未验证。
4. **`npm i -g` 0.2.2 的真实目录布局**：门禁用 `APPDATA` junction 指向受控安装跑的；`scripts/lib/dsh-tools-validator.mjs` 与 `check-plugin-manifest-meta.mjs:43` 都硬编码了嵌套 `dsh/node_modules/@deepseek-ai/` 布局，0.2.2 全局安装是否仍是该布局未确认。
5. **`dsh plugin remove` 的卸载残留**：只跑了 `uninstall` 的 dry-run 计划输出。
6. **`tool-executor-ptc` 与 PTC 模式**：插件不用 PTC（`tools.mode` 全仓 0 命中），未验证插件工具在 PTC 模式下的表现；本轮不涉及。

---

## 6. 复现指引（给下一个做适配的人）

```bash
# 1. 取两份运行时（不要污染本机全局安装）
mkdir -p ._dsh022-assessment/{pkgs-021,pkgs-022}
(cd ._dsh022-assessment/pkgs-021 && npm init -y && npm i @deepseek-ai/dsh@0.2.1-rc.5)
(cd ._dsh022-assessment/pkgs-022 && npm init -y && npm i @deepseek-ai/dsh@0.2.2-rc.1)

# 2. 隔离 home + 隔离 vault，三条通道各装一次
export PATH="E:/…/pkgs-022/node_modules/.bin:$PATH"   # ⚠️ Windows 下 spawnSync(shell:true) 只认 Windows 风格 PATH
node dsh/install.mjs install --dsh-home <tmp>/home --vault <tmp>/vault
node dsh/install.mjs install --direct … --vault <tmp>/vault
node dsh/install.mjs install --direct --flat … --vault <tmp>/vault

# 3. 冷启动行树（断言：stderr 空、`not found` 0）
dsh --profile notes-assistant --dump-config > dump.log 2> dump.err

# 4. 门禁指向被测版本的校验器（不要让它自动发现）
DSH_TOOLS_PATH="<pkgs-022>/node_modules/@deepseek-ai/dsh-tools/lib/index.js" \
  node scripts/test-tool-schemas.mjs && node scripts/test-tool-shape.mjs

# 5. 全局门禁（与版本无关）
npm test
```

> 关键教训（本轮踩到）：**Windows 上 `node` 的 `spawnSync(..., {shell:true})` 只认 Windows 风格 `PATH`**。用 bash 的 `/e/...` 形式注入 `PATH` 时，子进程里的 `dsh` 会命中**全局安装的旧版本**，于是「0.2.2 的结论」其实是 0.2.1-rc.4 跑出来的。两种形式同时注入（`/e/...` 与 `E:\...`），并用 `dsh --version` 在子进程语义下复核，再开始记录结论。
