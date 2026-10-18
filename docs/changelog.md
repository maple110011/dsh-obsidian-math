# 变更账本：为什么改、怎么改、踩了什么坑

> **范围**：**整个仓库**，不只是记忆子系统（本文原名「记忆系统变更日志」、位于 `docs/memory/`，2026-09-11 提升到 `docs/changelog.md`——因为它的内容早已超出记忆子系统，而目录位置在说"这是记忆那摊事"）。
> **与根 `CHANGELOG.md` 的分工**：根文件是**发布摘要**（每个版本面向用户「改了什么」）；本文是**维护者细账**（为什么这么改、排查过程、实测数字、被否决的方案）。**最新在上。**

## 2026-10-18 · 文档清理（第一批）：修漂移、建索引、README 说人话（**已实现**）

**触发**：用户对文档冗余/漂移的审计（四路只读审计，报告在仓库外 `.docaudit/`）结论是「数字被门禁守住了，但入口与生命周期没管」：91 份文档 3.04 MB，历史/评估/提案/决策占 **62.4% 字节**，现状规格只占 4.9%；`AGENTS.md` 入口表指向 1.42 MB、其中 **87% 是历史**；5 条 tracked 断链、60% 的 docs 文档没有任何入口。用户要求开工清理，并把维护方式落成规范/工作流、面向人类的文档说人话。

### 改动

- **入口层**：新增 [`docs/README.md`](README.md)（总索引 + 30 秒现状 + 写文档规则 + 维护流程 + 类型/头部模板）；`AGENTS.md` §1 拆成「当前权威 / 查历史查决策」两张表，§3.3 的写死数字（3225/3803）改为「跑 `--sweep` 看实跑值」，§5 补文档身份与入口规则；README 中英重写为普通读者说明（删内部术语、历史取证与兼容性长段，细节移入 docs），结构继续由 `check-readme-pair` 保障。
- **漂移修正**：`docs/handoff.md` 顶部删掉「当前版本 0.8.0」、手写门禁/回归计数与 2026-09 的「最后更新」；6 处「当前 0.7.x」改为 0.x（当前 0.8.2）；`ARCHITECTURE.md` 的模板名与 docs/memory 清单；`docs/installation.md` 的 `.agent-presets` 自相矛盾、不存在的全局 patch 标记与示例输出；`docs/release.md` 的「五处」→九处与 versions.json 规则；`docs/env-vars.md` 的读取方与历史计数；`docs/literature.md` 的 `.raw` 目录数；`docs/dsh-0.1.7-adaptation.md` 与 `docs/archive/REFACTOR-PLAN.md` 的断链。
- **记忆文档语义**：`docs/memory/design.md` 的捕获默认值（`ask`，不是 `auto`）与 `verified_by` 写入者（feedback 写 `user` / 体检写 `corroboration`）；`self-correction.md` 的 `autoArchive` 默认值统一为「2026-09-18 起 on」；`docs/memory/README.md` 的「当前状态（2026-08）」改为截至 0.8.2，并补 0.8.1 三项机制（`origin` / AI 补全标记 / 固化闸门）；benchmark、retrieval-v3、v2-proposal、testing 的状态与数字对齐当前实现。
- **旧台账**：`pending-decisions-2026-09-26`、`bundle-channel-plan-2026-09-26`、`decoupling-assessment-2026-09-26`、`coupling-assessment-2026-10-15`、`settings-surfaces-2026-09-26`、`design-intake-2026-09-21` 各加 3–5 行日期化状态块（不改正文，历史保留）。
- **产品模板**（`dsh/templates/`）：`vault-AGENTS.md` 删掉「面板有恢复动作」的假承诺、补候选卡 promote 的事实边界、删仓库内部路径引用、版本行改 0.x；`strategy-readme.md` 同步；`inbox-readme.md` 把装进 vault 后不存在的相对链接改成行内路径。`dsh/profile/*.patch.yml` 的 junction 镜像旧注释改为现状。`main.js` 已按 `build-obsidian.mjs` 重建（**894146 字节**）。
- **防复发**：新增门禁 `scripts/check-doc-layout.mjs`（相对 md 链接可达、禁止链到 gitignored 证据、`docs/README.md` 必须覆盖所有 docs 文档且直达当前权威入口）；注册后门禁 **54 → 55**，`AGENTS.md` 的计数由 `check-doc-counts` 自动比对。
- **根 CHANGELOG**：`[Unreleased]` 补两条用户可见的更正（助手不再承诺「面板可恢复」「候选卡自动晋升」）。

### 验证（覆盖范围）

- 文档门禁单跑（当前工作树）：`check-doc-layout` ok（76 份 md、293 条相对链接、51 份 docs 文档 ≤2 跳可达）；`check-doc-counts` ok（121 陷阱 / 55 门禁）；`check-version-consistency` ok（0.8.2 九处）；`check-readme-pair` ok（10 节 / 14 条目 / 3 围栏）；`check-rename` ok；`check-doc-constants` ok；`check-env-vars` ok（20 名 / 106 文件）；`check-bundle-freshness` ok（`main.js` 与全新构建逐字节一致）；`check-embedded-writers` / `check-embedded-loader` / `check-config-scaffold` ok。
- 全量 `node scripts/run-gates.mjs`：**49/55 通过、1 SKIP、5 FAIL**。5 条 FAIL 均分类为**本会话沙箱的环境结果，不是本次文档改动**：`test: panel routes`（写本机 `D:/notes` 被 `EPERM`，既有环境红）、`check: doc consistency`（其连带）、`test: installer e2e`（子进程 `status=null`，沙箱禁管道 stdio）、`test: link server`（无头 Edge 的 CDP `Page.enable` 超时）、`test: agent preset mounts`（临时 home 的 `node_modules` junction 建不起来 `EPERM`，随后 `/memory-panel/state` 404；与陷阱 121 同环境族）。SKIP 是 `test: panel auth e2e`（缺 dsh 子进程状态权限）。
- 未跑：真实 token 的 `npm run qa:e2e`、Obsidian 本机部署验收（都是用户动作）。

### 未做（第二批，已登记 handoff §7）

`docs/handoff.md` §4/§7 物理拆分（traps / backlog）、`docs/changelog.md` 按季切分、一次性评估移入 `docs/archive/`、旧评估补状态头。这些会改变文档路径与门禁锚点，单独一批做。

## 2026-10-18 · 修：探针清理不再跟随 Windows junction 删掉真实 `node_modules`（**已实现**）

**触发**：验证"移除拖拽引用"时跑全量门禁，`test: agent preset mounts` 结束后真实 profile 的 `node_modules` 被清空（**6 → 0 项**），同一门禁随即报 `GET /memory-panel/state → 404`。查证为陷阱 121：本机 Node 24 对 `symlinkSync(..., 'junction')` 建出的目录联接，`lstatSync().isSymbolicLink()` 返回 **false**（`isDirectory: true`），而 `readdirSync(..., {withFileTypes:true})` 的 dirent 返回 **true**。

### 改动

`scripts/lib/isolated-dsh-home.mjs` 的 `removeIsolatedHome()`：walk 改用 **dirent 判定链接**（链接只摘链接本身），不再在 lstat 判定为"普通目录"后递归进入；注释写明本机实测差异与后果。

### 验证

- **修复前**：跑 `--only 'agent preset mounts'`，真实 `node_modules` **6 项 → 0 项**（门禁本身仍 **26/26**——它先读后删，这正是"门禁绿但环境被破坏"的形状）。
- **修复后**：同一门禁 **26/26**，前后 `node_modules` 均为 **6 项**，`dsh-math-memory` 仍可解析。
- 全量 **54** 条门禁：**51/54**（3 条仍是本机环境红：`panel routes` 的 `/config-flag` 写真实 vault 分支、其连带 `doc consistency`、`link server` ⑤ 真浏览器 CDP）；`agent preset mounts` 恢复 **26/26**。
- 被旧代码清空的依赖用 `pnpm install --offline`（profile 内）恢复两次（现场一次、对照实验后一次）；陷阱 121 与计数 121 已同步 `docs/handoff.md` / `AGENTS.md`。

## 2026-10-18 · 移除拖拽引用（drop-to-mention）整条链路（**已实现**）

**触发**：用户判断该功能冗余——"我完全可以打笔记名字就好了，笔记检索 tool 会自己找到笔记的"，要求从插件中去掉拖拽引用。

### 删除面

- **客户端半个**：删除 `dsh/client-panel/src/drop-mention/`（`parse.drop.mjs` / `composer-drop.mjs` / `mention-inbox.mjs`，共 3 个文件）；`src/index.jsx` 不再安装 drop 监听、不再导出 mention 诊断入口，也不再发布 `window.__dshMentionInsert` 或订阅 `/mention-stream`。`lib/client.js` 重建（**22618 → 15328 字节**）。
- **Obsidian 侧**：`obsidian/main.template.js` 删除拖拽落点（`installDropZone`）、`sendMention`、`insertMentionIntoFrame`、`mentionChannelMeta`，以及 LinkServer 的 `/mention`、`/mention-stream`、`/mention-report` 三条路由与推送队列；`styles.css` 删除 `.dsh-math-assistant-dropzone` 与承载它的定位样式。`main.js` 重建（**911882 → 892991 字节**）。
- **测试与探针**：删除 `scripts/test-drop-mention.mjs` 及其门禁 `test: drop-to-mention`（门禁总数 **55 → 54**）；删除 `scripts/lib/extract-bundle-function.mjs`（唯一调用方就是拖拽 e2e 探针）；删除 `scripts/qa/` 下 10 个专属探针（`drag-payload-probe`、`iframe-drop-probe`、`composer-drop-probe`、`composer-selector-probe`、`drop-to-mention-e2e`、`mention-insert-probe`、`mention-insert-live-probe`、`mention-stream-delivery-probe`、`mention-handler-probe`、`mention-pipe-probe`）。共删除 15 个文件。
- **文档**：两份专题文档保留为存档并在首部标注"功能已移除"（避免历史引用断链）；`AGENTS.md` 入口表、`ARCHITECTURE.md` 模块表、`handoff.md` §2/§7 与陷阱 89/90 同步；`docs/design-intake-2026-09-21.md` 与 `docs/dsh-0.2.1-assessment-2026-10-17.md` 的对应结论标注已关闭。

### 为什么删而不是修

这条链路的装配面与它带来的收益不成比例：拖拽事件在 Obsidian 文档里、落笔在跨源 iframe 的 dsh 页面里，需要"透明落点 + 直插 webview + loopback SSE"三套送达机制，落笔还依赖上游未承诺的合成 `ClipboardEvent('paste')`（装配教训见陷阱 89/90）。用户的真实用法是直接输入笔记名，`note_recall` 的统一检索已覆盖；拖拽的边际收益不足以继续承担这些跨边界契约的维护成本。

### 验证（覆盖范围）

- `node scripts/build-obsidian.mjs` 重建 `main.js`（17 个内嵌源）；`node dsh/client-panel/build-client.mjs` 重建 `lib/client.js`。
- 全量 `node scripts/run-gates.mjs`：**51/54 ok + 3 FAIL**，逐条对照**干净 HEAD 的同一门禁**后确认三条都是本机环境结果、不是本次改动的回归：
  - `test: panel routes` **68/69**（唯一红 `/config-flag` 无 env root 分支：本机低完整性进程写不了配置的 vault；stash 后同红）；
  - `check: doc consistency` 是上一条的连带（它读套件的失败计数）；
  - `test: link server port+token` 的 ①–④/④b 全绿，⑤ 真浏览器 CDP 在 `Page.enable` 超时（本机 headless Edge 不可用；stash 后同红）。
- 与本次改动直接相关的守卫均绿：`check: client bundle freshness`、`check: main.js bundle freshness`、`check: client package layout`、`check: doc counts (traps/gates)`、`check: version consistency`、`check: preset declaration is current`、`check: embedded loader/writers`。
- **本机部署**：`scripts/deploy-local.mjs` 要写真实 vault `D:\Obsidian笔记数据库`，而本会话的 shell 被宿主限制在 **Low 完整性**（`whoami /groups` = Low；另起子会话同样 Low，实测写 D: 为 `EPERM`），无法直接执行整条脚本。改为**等价写入本次改动实际影响的三处文件**：vault `main.js`、`styles.css`，以及 profile 的 `.dsh-client-panel/client.js`；并用**归一化后逐字节比较**证明与重建产物完全一致（`main.js` 809859 字符、`styles.css` 9080 字符全等；`client.js` SHA256 相等）。部署后 `main.js` **892991 字节**、`node --check` 通过，三个文件里 `__dshMentionInsert` / `mention-stream` / `mention-report` / `dropzone` / `installDropZone` 均**零残留**。deploy-local 的其余步骤（备份、模板、manifest）与本次改动无关；用户仍可在普通终端重跑该脚本（幂等，结果应完全相同）。

## 2026-10-18 · dsh 0.2.1-rc.2 适配：兼容声明字段修正；P1"跟随 cwd"结论已回退（**已实现**）

**触发**：用户要求按 [`dsh-0.2.1-assessment-2026-10-17.md`](dsh-0.2.1-assessment-2026-10-17.md) 落地。上游 0.2.0-rc.2 → 0.2.1-rc.2 的审计结论是**无破坏性变更**；真正要动的是 P2（兼容声明字段 + 文档）。

### 落地：P2 兼容声明

`package.json` 的范围从嵌套 `dsh.engines.dsh` 迁到**顶层 `engines.dsh`**（dsh 0.2.1 门禁读的字段，且声明后忽略 peers），并与 `peerDependencies` 同值保留（0.1.7–0.2.0 门禁读）。物化清单（`local-bundle.mjs`、`main.template.js`）同步写两处；`install.mjs` / `test-real-profile-accept.mjs` / `check-doc-consistency.mjs` 的取值顺序改为 engines.dsh 优先；`check-version-consistency.mjs` 与 `check-plugin-manifest-meta.mjs` 断言两字段同值。

### P1 结论修正：vault 锚点**不**跟随 `workingDirectory`（代码已回退，见陷阱 120）

第一版按审计建议加了 `effectiveSessionCwd()`（优先 0.2.1 的 session projection、回退 `header.cwd`），并在 `note-tools.mjs` / `math-memory.mjs` 使用。**部署前自查发现这是错的，已整体回退**：

- `session.header.cwd` 是"**会话创建时**的工作目录"，`workingDirectory` 只是"当前目录"；上游 README 明说"当前目录消失时…恢复到**原始项目**"——原始项目 = 工作区。
- 本插件的 vault 是**工作区级**的，历史会话归属（`isVaultSessionLog`）也按日志头 `header.cwd` 判定；若跟随投影，`cd` 进 vault 子目录会把**子目录**当 vault（`.deepseek/` 找不到 ⇒ 注入退化成"未配置"），比"停在原 vault"更糟。
- **Obsidian 模式不受影响**：侧栏启动总是注入 `DSH_OBSIDIAN_VAULT`（`obsidian/main.template.js:1689`），env 优先级高于 cwd ⇒ `cd` 不可能改变 vault。
- 教训写进陷阱 120：下"是否跟随新状态"的结论前，先确认它属于**工作区**还是**工作区内位置**。

### 文档

本文件 + 根 `CHANGELOG.md`（本无用户可见变化，`[Unreleased]` 保持空）；`handoff.md` 陷阱 119（顶层 `engines.dsh`）与 120（不要跟随 `cd`），并按 0.2.1 口径更新陷阱 112；`dsh-0.2.0-adaptation.md` §4.4 更正；`installation.md` 三处"必须重启"改为"通常重启即可（0.2.1 HMR）"；评估文档 §2/§3 标注实施与修正。

### 验证（覆盖范围）

- `node scripts/test-memory.mjs` → **478/478**（回退后与适配前一致；此前跟随方案的 8 条断言已删除）。
- **变异验证（M122）**：把 `package.json` 的 `engines.dsh` 改成 `>=0.2.0` ⇒ `check-version-consistency` 与 `check-plugin-manifest-meta` **同时红**；恢复后通过。
- `node scripts/build-obsidian.mjs` 重建 `main.js`；`check-bundle-freshness` **逐字节一致**。
- 断言计数锚点保持 **478**（跟随方案期间曾改到 486，已全部回退）；README 对已重录。
- 全量 `node scripts/run-gates.mjs`：**49/55 ok + 1 SKIP + 5 FAIL**，逐条归因后**无代码缺陷**——`panel routes`（唯一红 `/config-flag` 要写本机真实 vault，进程沙箱 EPERM）、`installer e2e`（捕获型 `spawnSync` 管道 EPERM，干净 HEAD 上同样复现）、`agent preset mounts`（临时 home 的 `node_modules` junction 被拒 ⇒ bundle 跳过 ⇒ 2 条 404）、`link server`（第 ⑤ 条要 Chromium page target）、`panel auth`（SKIP：禁止子进程写真实 home）；`doc consistency` 的那条红就是 `panel routes` 的连带。用 runtime 轮的沙箱 shim 复跑两条关键套件：`agent preset mounts` **26/26 ok**、`installer e2e` **ok**。


## 2026-10-16 · 0.8.2 摘要：把"写长"从风格问题变成可指认的违规（**已实现**）

**触发**：发版前用户指出摘要"还是太长"，要求像 dsh 官方 Release 那样简洁。§5 里其实早就有"不写内部过程"的规则——**这已是第四次返工**（0.7.8、0.8.1 两稿、本次）。

**问题不是缺规则，是缺形式**：前三次都靠"再写一条规则"，而规则本来就在上面。所以这次**把形式写死**：

1. **`[Unreleased]` 收成 `[0.8.2]` 并按新形式重写**。量化前后：那条"每次打开 Obsidian 弹红字"的 Fixed 条目 **~300 字 → 40 字**（根因、连带影响、两条分支全删）；"助手不会再上来就让你选" **~260 字 → 28 字**。**删掉的内容没有丢**——根因与证据本来就在本文（见 `047318a` / `488d9bd` 两节），这正是"摘要写结果、账本写原因"的分工。
2. **`docs/release.md` 新增 §5.1「形式」**：四类小节（`新增功能`/`问题修复`/`体验优化`/`其他变更`，**空的不写**）、**一条一句话**（实测 dsh 在 20–50 字）、**不写"此前→现在"**、不出现内部说法、**维护者收益不进摘要**（"功能解耦，以便后续开发"是明写的反例）。§5 自检第 3 步从旧的 `Added`/`Changed`/`Fixed` 改指新形式。
3. **`AGENTS.md` 加指针**：§1 文档路由表与 §5 记录纪律表两处都指向 §5。理由写在 §5.1 末尾——规则放在子文档里 ≠ 下次会读到它，而 `AGENTS.md` 是 harness 自动注入的那份。
4. **修一处指向性漂移**：`CHANGELOG.md` 开头把 `docs/user-visible-changes-2026-09-26.md` 说成"只想看这次我能看到什么变化"，但那份是 2026-09-26 那批的**当时**走查、不随版本更新。改为明确标注"不随版本更新"，并把"这次能看到什么"指向最新一版本身。

**版本 0.8.1 → 0.8.2**（**九处**，以 `check-version-consistency.mjs` 的逐条输出为准）：`package.json` / `package-lock.json` / `manifest.json` / `versions.json` / `CHANGELOG.md` + `README.md` 与 `README.zh.md` 的版本行 + `docs/handoff.md` 与 `docs/memory/design.md` 的 `> 当前版本：` 横幅。⚠️ 顺带更正：`AGENTS.md` §3.4 原本写"版本号**五处**必须一致"，而门禁实际强制**九处**——该行已改成"几处由门禁说了算，不要手写清单"。**讽刺的是这句话的第一版我把九写成了八**（`AGENTS.md` 与本节各一处），写门禁验证时才抓到；已按门禁输出更正，并把"以门禁输出为准"写进该行。这正是本仓库"手写计数必腐烂"那条纪律的又一次实证——**连"不要写数"这句话本身都不该带数**。

**用户可见内容的完整性**：除用户列的三项（修弹窗 / 助手先解释再弹选项 / 面板读写走服务）外，本轮补上一条**用户可见、但此前不在 `[Unreleased]` 里**的改动——记忆面板显示"本次体检把哪些卡移入了归档目录"（`47b2f20`）。它归入「体验优化」而非单列「新增功能」，因为触发条件很窄（零使用 + >90 天 + 非用户确认），多数用户可能永远看不到。用户拍板的另两项：小节名改用 dsh 四类中文；「解耦」只写用户可见后果。

**体检会改动什么**（用户追问后查实的口径，供下次写摘要复用）：① **归档移动**（唯一让卡从库里消失的写，预设 `autoArchive` 默认开；判据 = `active` 且非 `user-confirmed` 且 `uses === 0` 且 >90 天且非保留侧）；② 命中统计回写 `hook.uses`/`hook.last_used`；③ 给老卡补 `origin`；④ 台账/历史。面板那行**只点名①**。

**未做**：`git tag` 与 `git push` 是用户的动作，本轮不碰。

## 2026-10-16 · 取证更正批次：Obelisk 的「Litestream / MCP」说法是错的 ＋ 登记惯例立规（**已实现**，纯文档）

**触发**：为「要不要给插件引入 SQLite 存对话、能不能直接复用别人做好的」做取证时，发现本仓库对 Obelisk 的两条**"能确认"级**陈述都是错的；而 `docs/memory/obelisk-comparison.md` 已在 GitHub 上，社区插件索引把它标成了 **「the source of the Litestream claim」**——**别人在引用我们这条未经核实的说法**。同一轮还查出两处"指错章节"的引用与一处 arXiv id 写错。

### 一、Obelisk：三条更正（按一手来源重核）

**怎么查的**：本机实装 `@obelisk-apps/cli@0.2.6`（读 `dist/**`：`node:sqlite` 的 `DatabaseSync` ＋ `better-sqlite3` 回退、`schema.sql`、四个动词、**零 URL 零 `fetch`**）＋ 上游 `README` / `CONTEXT.md` / `schema.md` / ADR 索引 ＋ 本机已装的 docs-only skill `~/.agents/skills/obelisk`。

1. **存储 ≠ SQLite + Litestream**。实际是**单个本地 SQLite 文件** ＋ WAL ＋ 跨进程 writer lease（`BEGIN IMMEDIATE` on `writer.lock.sqlite`）；检索是 **FTS5**。上游文档全无 Litestream·S3·复制·备份字样，旧说法的唯一出处是一篇第三方文章（`it-boltwise.de`）。**影响不只是措辞**：对照表里「**跨机备份**」这一栏是凭空的，而它当时是"部分追（只动缓存层）"这个结论的论据之一。
2. **不是 MCP server**。它是 daemon-free CLI ＋ docs-only skill；上游 `CONTEXT.md` 原话：「CLI and a **future** MCP server are transports over this same shape」。**影响**：`plugin-family-assessment` 的形态决策树第 1 步（"外部已有 MCP server ⇒ 一行 config 零代码"）**对 Obelisk 不成立**；官方 dsh 集成（ADR-0012）是**插件自带 skill ＋ 让模型用 Bash 工具跑 `obelisk --query`** ⇒ 它在**不挂 shell 的 fail-closed preset 里够不着**（`dsh/preset/agent.cordis.yml:12-13`）。
3. **无 embedding**（"推断、未核实"里的一半可以关掉）。schema 无向量表/列、无 `sqlite-vec`；glossary 把 "vector memory" 列为避免用词。

**同轮补记两条对判断有用的事实**（进 `references.md` §11 第 5 条与许可行）：它**分层与我们同构**（会话证据＝可重建的派生索引；记忆层明写"`path` 的 markdown 才是持久记忆，`summary` 只是紧凑检索面"），且检索文本与工具 JSON **截断 10k 字符** ⇒ **它本身不是事实源**；许可是 **AGPL-3.0-only** ⇒ 可当外部程序用，**不可 vendor**（本仓库 dsh 侧是 MIT，AGPL §13 有网络提供源码义务）。

### 二、两处"指错章节"的引用（会制造重复讨论）

`literature/reading/verymathOrg2026.md` 与 `literature/reading/wangMemForestEfficientAgent2026.md` 都写「把『已评估、不采纳』**记进 `docs/handoff.md` §7**」。但 §7 是**「未做 / 下一步候选」**（表头 `项 | 说明 | 优先级`，装着"待决（最高）"这类**开放**项）——**把已关闭的决定写进去，下一个人会当成未处理项重捡**，正是这两句话想防的事。已改指 **§5「用户决策记录（不要推翻）」**（lemmalog 先例就在 §5）。

### 三、arXiv id 写错一处

Louck 那篇在 `docs/memory/design.md:180` 与本文 2026-10-01 那条 `origin` 条目里写作 **2606.34591**，而卡片 frontmatter 的 `doi`/`url`、`literature/reading/louckSecuringLLMAgentLongTerm2026.md:7`、`library.bib:557-565` 三处都是 **2606.24322**。四处对两处 ⇒ 统一为 **2606.24322**。历史条目只改数字、不加注（更正记录就在本节）。

### 四、立一条登记惯例（补上文档自己承认的缺口）

**缺口**：本仓库对"从外部系统/仓库引入的机制"**没有登记惯例**——由文档自己写下（`literature/cards/yangOptSkillsLearningGeneralizable2026.md:38`、`literature/notes/improvement-details-2026-09-17.md:452`），且第 10 项长期挂着"未做"。后果是决策散落在**五个地方**（`handoff.md` §5 / `design-intake-*-§3` / `references.md` 的"不适用"段 / `plugin-family-assessment` §3.1 台账 / `pending-decisions-*`），**谁都不是权威**。

**新规矩**（写进 `handoff.md` §5）：引入外部系统/机制 = ① 一份专项评估文 `docs/<tool>-assessment-<date>.md`（先例 `lemmalog-assessment-2026-10-01.md`）＋ ② `handoff.md` **§5** 一行决策记录；**不要记进 §7**。`improvement-details-2026-09-17.md` 第 10 项据此收口，并记录一处**刻意偏离**：未照抄 `SOURCES.md` 的"快照 commit"字段——本仓库登记的是**机制/结论的采纳与否**（可复核的是评估文里的出处与证据强度），不是二进制来源。

### 五、顺带修掉一处过期状态

`obelisk-comparison.md` 头部写「已定案，**实现中**」，而该文 §7 早已列 0.7.3 三项全 ✅。改为「已定案，**已实现**（0.7.3）」。发现同类"状态页眉过期"是这份仓库重复踩过的坑（2026-09-26 的核实 sweep 就改掉过 3 份）。

### 六、`ctx.sessionQuery` 可达性探针（只读，**未实测**）

**问题**：能否用 dsh 自带的 `ctx.sessionQuery` 替掉 preset/host **两份手写的会话日志扫描 + zstd 解码**（`math-memory.mjs:452` `decodeZstdSessionLog` ↔ `memory-admin.mjs` 的 `decodeSessionLog`——**`check-engine-sync.mjs` 里最后一对 `KNOWN_ESCAPES`**）与每轮指纹扫描（`cacheTtlMs: 0` ⇒ `math-memory.mjs:5020`）。

**结论：两个半都可达**（读声明 ＋ 读上游 cordis 源码机制 ＋ 现成先例；**未实测**）。

**⚠️ 本节第一版的机制写错了，此处更正**——初版拿 `dsh-scope` 的"作用域向下继承"（`README.md:12/:73`）当理由。**跨平面可见与 fiber 祖先关系无关**：Cordis 的服务解析按 **isolate 标签查根级进程全局 store**——`cordis/src/reflect.ts:237-239` `const key = this.ctx[symbols.isolate][name]; const impl = key && this.store[key]`，`:286-292` 用 `ctx.root[symbols.isolate][name] ??= Symbol(name)` 且重复注册即 throw。而 `dsh-scope` 管的是 **scope-aware 注册表与事件**，它自己 `README.md:101` 就写着「**an arbitrary Cordis service remains context-global** merely because it is called through a scoped context」⇒ 初版是**张冠李戴**。真正的证据是三条：

1. **官方声明**：`dsh-agent-preset-registry/README.md:58`「**A row waiting for a Host service stays mounted** … so startup order does not decide the outcome」；`:95`「**Presets are not security sandboxes**」。
2. **现成先例，且不必外求**：本仓库 preset 半**今天就在消费 host 平面服务**——`dsh/preset/math-memory.mjs:68` `export const inject = ["tools","fs","systemPrompt","loader"]`（`loader` 由 `cordis-plugin-loader` 提供，`tools`/`systemPrompt` 由 `dsh-base` 行提供）；另有 `dsh-persona` **只**挂 preset，而 `lib/index.js:21` `inject = ["systemPrompt"]` 的 provider 在 host 平面。
3. `sessionQuery` 是 Cordis 服务：`dsh-session-query/lib/index.js` 的 `super(ctx,"sessionQuery")` ＋ `lib/types/index.d.ts:23-27` 的模块增强。

**⚠️ 一个会把改动做成"静默半死"的形状（本轮新查出）**：`inject` 是**硬门**，而挂载只对 `failed` 抛错、**容忍 `pending`**（`dsh-agent-preset-registry/lib/types/mount.js:236-241`）⇒ 若服务其实够不着，把 `sessionQuery` 加进 `math-memory.mjs:68` 只会留下 `waiting for sessionQuery` 一行，**记忆系统整体不动**。所以首探必须用 `ctx.get()`（`cordis/src/reflect.ts:9-19`：不需要 inject 声明，因此探针不会门住插件）。另两条硬约束：preset 半**不能用静态 bare import**（`--direct` 通道只铺 `PRESET_BODY_FILES`，`note-tools.mjs:46-76` 有现成规避写法）；**`--dump-config` 不是只读**（会重写 profile 的 `cordis.yml`，`dsh/preset/profile-contract.mjs:59-60` 已实测），不要拿它取证。细节与证伪条件见 `handoff.md` §7。

**⚠️ 同轮查到一个更有用的红利**：`dsh-base` 与 `dsh-web-app` 都以 **`openAt: never`** 挂 `session-query-sqlite`（`dsh-base/cordis.patch.yml:143-153`、`dsh-web-app/cordis.patch.yml:27-30`，两个 profile 都未覆盖），而 `never` **只关掉 `searchSessions`/`searchEvents`**——**精确读 / 过滤 / trace 照常可用**。⇒ **替换手写扫描不必打开 SQLite 索引**（`listSessions` / `filterSessions({cwd})` / `filterEvents(id,{text})` 足够）；开 `openAt` 只为拿 FTS5 排名。这把"要不要数据库"与"能不能别再手写解码器"**拆成了两个独立决定**——后者不依赖 P4。

**未做**：本轮只改文档取证与登记惯例，**未改任何代码、未运行探针**；探针的结论、机制与证伪条件见 `handoff.md` §7。（注：机制段初版写在 `af2df21` 里、引错了 `dsh-scope`，由紧随其后的那次只读取证更正——同一次调查，第二次读的是上游 `cordis` 源码与官方 README，而不是推断。）

## 2026-10-15 · P5b 的最后一里：面板现在真的显示"本趟改了什么"（**已实现**）

**(b) 落地后我发现它其实还没到用户眼前。** `report.found` 被算出来了、也随报告落进 `cache/memory-audit.json`，但**全仓只有测试在读它**：数据通路是通的（`normalizeAuditForPanel` 用 `{ ...audit, … }` 透传，`collectMemoryState` 返回完整 `audit`），**缺的是渲染**——用户体验到的仍是 `auditHuman`，而它描述的是**写回之后**的库：一张刚被归档的卡在里面就是"不存在"，读者无从知道数字是**因为本趟**动了。

### 改了什么

- `MemoryView.foundChangeSummary(audit)`：从 `audit.found` 生成一行"本次体检改动了 N 张卡：…（已移入 .deepseek/archive/，移动而非删除）"；
- 在体检区、`auditHuman` 之下渲染（`cls: 'dsh-memory-audit-changes'`）。

**两处刻意的限制**：
- **只点名归档**。它是读者**必须**知道的那一项改动（它把卡移出库，可逆但是真移动）；`found.changed` 的其余字段都是它的后果，把字段名列出来是日志、不是信息；
- **没有 `found` 就什么都不渲染**（2026-10-15 之前的 schema v2 报告没有这个字段），而不是显示"什么都没改"——后者会在旧报告上撒谎。

### 验证

- `test-panel-routes` **68 → 69**：`artifact: the panel renders what the audit CHANGED (reads audit.found, not just the post-state)`；
- `foundChangeSummary` 的**边界逐个验过**（直接从模板抽出方法做独立求值）：无 `found` ⇒ `''`；`found` 但零改动 ⇒ `''`；1 张 ⇒ 点名；5 张 ⇒ 点名前 3 + "等 5 张"；`audit` 为 `null` ⇒ `''`；
- **变异验证**：把那次**调用**删掉 ⇒ 该条红（见下）。
- 文档计数 68 → 69 route（README 中英 + ARCHITECTURE + handoff）+ README 对重录。

### 又一处"变异没长成守卫要抓的形状"（第四次，已记进清单注释）

这条变异我**第一版写错了**：我把 `const foundSummary = "";`（清空局部变量），而守卫的四个探针（方法定义、方法里的 `audit.found`/`found.archivedByThisPass`、`cls` 字符串）**全都还在** ⇒ 断言照绿、扫描器报 `NOT-DETECTED`。**这个缺陷的形状是"`renderBody` 再也不调用那个摘要"**，所以变异改成**删掉调用**，随即红。

**扫描清单 28 → 29 条，29/29 检出。**

**验证汇总**：`test-panel-routes` 69/69；`test-memory` 478/478；全量门禁 **55/55**；`check-bundle-freshness` OK（`main.js` 911 549 B）；`check-mutation-anchors` ok（29 锚点）。

## 2026-10-15 · P5 按 (b) 落地：体检报告现在能说"我发现时是什么样、我做了什么"（**已实现**）

**用户拍板选 (b)**，并明确"这个改动对用户影响不大，如果能实现解耦那是最好的"。于是 (b) 不是"跑两遍分析"，而是**给体检加一个真正纯观察的模式**，再由它派生"发现时 vs 写回后"的对照。

### 实现的形态

| 机制 | 作用 |
|---|---|
| `helpers.reportOnly` | 跑完整趟分析、**一个字节都不写** |
| `helpers.compareWithFound` | 先跑一趟 `reportOnly`（"发现时"），再跑真的那一趟，把**差异**挂到报告上 |
| `report.found` | `{ archivedByThisPass, changed }`——本趟归档了谁、哪些字段因此变了 |

**为什么两趟可比**：`reportOnly` **不改变"算什么"**——合并、检测、排序、所有计数都照跑，只是跳过写。所以逐字段 diff 是有意义的，而那个 diff **就是"本趟改了什么"**。

### 必须抑制的写入（一处是我第一版漏掉的）

`reportOnly` 要抑制的不只是卡片写：

- 卡片写（四条，走 `effectiveWriter` 的 deferred 分支）；
- **归档移动**；
- **检索统计的整文件重置**——它是"消费待处理命中"，只读那趟若重置，后面真跑就丢了这批命中；
- **hook 历史快照**——派生状态，且会同一天写两次；
- **审计台账**（只追加、按天计）与 **notation 块**；
- **`cache/card-origin.jsonl`（C7 首见台账）** ← **这一处是第一版漏掉的**，由新测试抓到。

漏掉最后一处的后果很具体：它按 `firstSeen` 记录"宿主首次见到这张卡"，只读那趟写一笔，**后面真跑就会读到由一趟"什么都没改"的运行盖下的时间戳**。

### 两处 artifact，必须从 diff 里排除（都实测确认过）

拿两份隔离库做对照实验后发现，有两类字段在两次运行之间不同，但**不是"本趟改了什么"**：

- **`generatedAt`** —— 第二趟的时间戳；
- **`status` / `warnings`** —— 只读那趟合法地报 `degraded`（"没有写可确认"），所以它那些"未确认项"警告不是发现；
- **`structural.usesMismatch`** —— 它比的是**盘上声明的 `uses` vs 内存合并值**，所以任何只读趟都会把**每一笔待写**报成不一致：**它是观察行为的产物，不是库的事实**。

实测：把这三类算进 diff，会凭空多出 5 个字段。**排除后，diff 恰好是归档的效应**（11 个字段：`counts.cards` 2→1、`decisions.total` 2→1、`sections.unused`/`unverified` 1→0 等），而在**一个不需要改动的库上 diff 为空**——这正是让这个对照可信的性质。

### 验证（`test-memory` 471 → **478**，+7）

- `reportOnly` 是**纯的**：`reportOnly: a pure observation writes NOTHING (not even the origin ledger)`——逐文件字节比对，**零文件变化**；
- 它**仍然算完整报告**（`cards: 2`、目标 1 张、`archived: 0`），且**待处理命中没被消费**（`calls` 仍为 3）；
- `compareWithFound` **点名本趟归档了谁**，diff **恰是归档效应（11 字段）**；
- **run artifact 不进 diff**（`generatedAt`/`status`/`warnings` 都不在 changed 里）；
- **不需要改动的库 ⇒ 空 diff**。

**变异验证三条**（各自退回旧写法）：① 不抑制 origin 台账 ⇒ 报 `changed: .deepseek/cache/card-origin.jsonl`；② 不抑制统计重置 ⇒ 报两个文件变化 + 命中被消费；③ 把 `usesMismatch` 塞回 diff ⇒ 报"diff 不是归档效应"。三条都**点名了预期断言**，并已登记进 `mutation-entries`（**25 → 28 条**）。

### 代价与边界

- **代价**：每日体检的文件读取翻倍。报告本身缓存 `auditIntervalMs`（默认 24h），所以是**每次体检一次**，不是每次提示一次。用户判断"对用户影响不大"与本实现一致。
- **边界**：`buildAuditReport` **仍然是一个大函数**。本刀建立的是**语义边界**（"发现时 vs 写回后"两个视图），不是物理拆分；`compareWithFound` 是**按调用点 opt-in** 的（`auditReportFor` 打开，单元测试默认关闭，避免套件跑两遍）。真要做物理拆分，现在有了这个对照作为**行为等价的验收工具**——这正是 (b) 的长期价值。

**验证汇总**：`test-memory` 471 → **478**；`main.js` 重建（909 207 B）；全量门禁 **55/55**；`check-mutation-anchors` ok（28 锚点）；文档计数 471 → 478（7 处）+ README 对重录。

## 2026-10-15 · P5 按 (a) 落地：归档移动挪到分析之后；顺带发现接缝有两处"绕过"（**已实现**）

**用户拍板选了 (a)**（"归档挪到分析之后，按'这个 id 被移走了'重算那些 section"）。做完之后有一件事必须先说：**我此前对 (a) 的描述是错的**。

### 我的结论错了一半

上一节我写：把归档挪到分析之后、重算那些 section 会"**改变体检报告**"，所以 (a) 是一个需要产品决策的取舍。**实测：行为完全没变，469 条断言一条没过。**

原因很简单，也值得记住：**"22/122 个字段不同"描述的是"归档改变了什么"，不是"把那次调用挪个位置改变了什么"。** `archivedRels`/`live` 仍在原来那个位置构造，过滤的是**同一个集合**——移动的只是 `moveCardsToArchive` 的**调用时机**。把这两件事混为一谈，才让 (a) 看起来像行为变更。

⇒ **真正需要决策的只剩 (b)**（跑两遍分析再 diff：每天两次、且"两次体检"会变成可观察行为）。(a) 不需要任何人拍板。

### 那 (a) 的价值是什么

不是"少 22 个字段差异"，而是：**"体检先分析、再写回"这句话现在能说出口了。**

此前那次移动是分析后半段的**输入**，所以读者无法判断哪些结论描述"发现时的库"、哪些描述"写回后的库"。现在边界明确，且**为什么可以延后是核实过的**（不是假设）：

- 旧位置到新位置之间**没有任何代码消费** `archived`/`archiveFailures`；
- 这段区间里唯一读盘的 pass 是 promote 循环，它要求 `status === "candidate"`，而归档目标要求 `status === "active"` ⇒ **不可能同一张卡**，所以移动删不掉那个循环正要读的文件；
- `moveCardsToArchive` 的索引副作用是**重标链接**（`[[stem|` → `[[archive/stem|`），不是删行，而索引解析发生在更早处。

### 顺带抓到的真缺陷：接缝有两处"绕过"

`makeCardWriter` 的承诺是"注入 deferred 写者 ⇒ 不碰 vault"。实测**有两处违反它**：

| 绕过点 | 旧写法 | 后果 |
|---|---|---|
| promote 晋升 | 裸 `writeFileSync(card.filePath, …)` | 注入 deferred 写者后**仍改写用户卡片** |
| 归档移动 | 直调 `moveCardsToArchive(root, …)` | 注入 deferred 写者后**仍把卡片移出库** |

后果不只是"接缝不完整"：它意味着**任何"只报告"的探针都会真改用户的库**——正是这条接缝存在的理由。接缝自己的注释也承认了归档移动没被覆盖（"widening this seam … would be the next step"），promote 那处则连注释都没提。

**修法**：给接缝加 `setStatusActive(filePath)` 与 `moveToArchive(root, targets)`，两处调用改走接缝。promote 那条**同时在内存里更新 `card.status`**——deferred 模式下报告仍须描述"这趟的判定"，否则"只报告"会变成"丢失结论"。

**验证（471 条，+2）**：

- `card-write seam: promote (setStatusActive) goes through the writer, not a bare writeFileSync`
- `card-write seam: the archive MOVE goes through the writer (a report-only pass renames nothing)`

两条都做了**变异验证**（把代码退回旧写法）：分别报 `unchanged:false` 与 `staleStillThere:false`——**正是缺陷本身**，且都点名了对应该条断言。两条已登记进 `scripts/lib/mutation-entries.mjs`，**扫描清单 23 → 25 条，25/25 检出**。

**边界**：本刀**没有**拆函数、**没有**改报告语义；`buildAuditReport` 仍是那个大函数，只是边界可指认了。真正的"物理拆分"仍需要 (b) 那类决策或另一次设计。

**验证汇总**：`test-memory` **469 → 471**；`main.js` 重建（900 892 B）；全量门禁 **55/55**；`check-mutation-anchors` ok（25 锚点）；文档计数 469 → 471（7 处）+ README 对重录。

## 2026-10-15 · loader 判据**定论**：路线 (2) 已排除，而且"需要真机"这个结论也是错的（**已实现**）

**上一节我留了一个尾巴**："宿主运行时是否支持 `require(esm)` —— 本机无法判定，**需要真机证据**"。这一节把它查清了：**它不是真机题，是有权威来源的事实题**，而且答案让结论变硬。

**查到的事实（两条出处）**

- `require(esm)` **默认开启始于 Node 20.19.0**（2025-03-13；此前 v20 需要 `--experimental-require-module`，v22/v23 默认）—— [Node.js 20.19.0 发布说明](https://nodejs.org/en/blog/release/v20.19.0)
- **Electron 25.0.0 捆的是 Node.js 18.15.0** —— [Electron 25.0.0 发布说明](https://www.electronjs.org/blog/electron-25-0)
- 本插件 `minAppVersion` = **1.4.0**（2023-07 推出的版本，对应用户可能仍在跑旧 Electron）

⇒ **在其支持的运行时上 `require(esm)` 根本不存在**，"路线 (2)：真模块解析"**被排除**。所以 loader 保留是**定论**，不是权衡。

**同一处我栽了两次，都写进陷阱 118**

| 次数 | 我写的 | 实测/查证结果 |
|---|---|---|
| 一 | "CJS 里 `require()` 一个 `.mjs` 会抛 `ERR_REQUIRE_ESM`" | 本机 Node 24.14.1 下 `require('./mod.mjs')` **成功**，被推翻 |
| 二 | "宿主是否支持 `require(esm)`，**本机无法判定，需要真机证据**" | **也是错的**：查两条官方发布说明即可定论 |

**新增的第二条纪律（比第一条更有价值）**：**"本机实测"证明的是开发机，不是交付目标**；决定能不能用的是**宿主/目标运行时**的版本，而它通常可以从**权威发布说明**查到。把"需要真机证据"当结论下得太早，会**挡住一个其实能查清的问题**——这次就是如此。所以"这需要真机"这个判断本身也要先查一遍，它不是免于取证的通行证。

**顺带留下的真失败模式**（探针给出，仍有价值）：把兄弟依赖 `./dep.mjs` 删掉 ⇒ **`ERR_MODULE_NOT_FOUND`**，即"能不能 require 取决于相对 import 闭包是否都躺在可解析的磁盘路径上"——这正是 loader 把 `engine-shared.mjs` 拼进同一求值体的理由。

**验证**：`doc-counts` ok（118 陷阱、55 门禁）；`doc-consistency` 13 锚点一致；全量门禁 **55/55**。本刀**不动代码、不动生成物**（纯文档 + 陷阱 118 重写）。

## 2026-10-15 · loader 的最终判据：删不掉，但**理由要换**（含一处被实测推翻的说法）

**这一刀回答的是 J1=B 最后那个开放问题**："嵌入 loader 到底能不能退役？"——结论是**在现有交付形态下不能**，但**我原先给的理由有一半是错的**，所以两件事都要记。

**查清了什么（可复核的实测）**

- 插件是 **CommonJS**：`obsidian/main.template.js` 用 `require('obsidian')`/`require('fs')`…，全文件**零静态 import、零动态 `import()`**（实测：require 说明符 9 个，import 语句 0）。
- 宿主模块 `dsh/host/memory-admin.mjs` 是 **ESM**。⇒ 交进这个进程只有两条路：**(1) 运行时求值**（现在的 `new Function(body)(注入 fs/path/zlib)`，即 loader）；**(2) 真模块解析**（`require`/`import` 磁盘上那个文件）。

**我说错的那半句（实测推翻）**：我写的是"CJS 里 `require()` 一个 `.mjs` 会抛 `ERR_REQUIRE_ESM`"。**本机 Node 24.14.1 实测 `require('./mod.mjs')` 成功**（`require(esm)` 早已可用）。所以"ESM 不能被 require"**不是**理由。

**实测给出的真失败模式**：把那 6 行探针里的兄弟依赖 `./dep.mjs` 删掉 ⇒ **`ERR_MODULE_NOT_FOUND`**。也就是说真正的约束是"**相对 import 闭包是否都躺在可解析的磁盘路径上**"——而 loader 存在的理由之一，正是它把 `engine-shared.mjs` **拼接进同一个求值体**，让那次 import 根本不必解析。

**于是它从"一句结论"变成两个可判定的问题**：**(a)** 宿主模块及其相对闭包是否保证在磁盘上以可解析路径存在（`dsh/` 树会被铺进 profile，但插件侧不保证那个铺法）；**(b)** 宿主运行时是否支持 `require(esm)`——本插件 `minAppVersion` 是 **1.4.0**，用户可能跑在**不支持**的 Electron/Node 上，而这一点**本机无法判定，需要真机证据**。⇒ 在拿到真机证据前，删 loader 不安全。

**顺带一个更根本的发现**：把 loader 的导出从 10 减到 8、6、4 **都不会让它消失**——它替的是"这个进程没有模块系统"这件事。所以 §4 里"退役 loader"这个目标名应当改成"**把注入面压到最小 + 名字诚实**"（它是"嵌入源码的运行时求值"，不是"模块加载器"）。

**记录纪律**：这也是"理由会随运行时版本腐烂"这一族。已写成陷阱 **118**（陷阱条数 117 → **118**）：凡是要写"运行时为什么做不到 X"，**先在当前运行时上跑一次那个操作**；版本相关的断言要**写明它依赖哪个版本**，判不了的就写"需要真机证据"，不能写成结论。

**验证**：全量门禁 **55/55**；`doc-counts` ok（118 陷阱、55 门禁）；`doc-consistency` 13 锚点一致。本刀**不动代码、不动生成物**（纯文档 + 一条陷阱）。

## 2026-10-15 · 变异清单 21 → 23 条：一条"看着像盲区、其实覆盖充足"的记录（**已实现**）

**这次加的两条，都是仓库里强度最高的守卫**

| 变异 | 守卫 | 为什么它强 |
|---|---|---|
| 客户端包的拷贝**漏掉一个模块** | `check-client-package-layout` | 它**真的 `import()` 一次产物**，所以"闭包少一个文件"表现为 import 失败，而不是"清单对不上" |
| 契约的行 id 清单**少一行** | `check-profile-contract` PINNED-3 | 契约与三个 patch 层的行 id 双向核对 |

清单 **21 → 23 条，23/23 检出**。

**一条重要的"否"：看着是盲区，其实是覆盖充足**

我先试的变异是"**overlay 源文件里把 `math-memory-client-panel` 行改名**"。结果：

| 门禁 | 结果 |
|---|---|
| `check-overlay-bundle-rows` | **绿（22/22）** ← 我原本以为的守卫 |
| `check-patch-yaml` | **红**（"客户端半个的 loader 行在所有 patch 层里恰好出现一次"） |
| `check-profile-contract` | **红**（PINNED-3 missing + PINNED-3b undeclared） |

⇒ **覆盖是充足的**，只是不在我以为的那条门禁里。两条独立门禁各自报出**准确**的原因（一条说"拖拽引用将没有接收方"，一条说契约与层不一致）。**这条因此不进清单**——把它登记成"变异"只会让清单去测别的门禁，反而掩盖真相。

（`check-overlay-bundle-rows` 的 22 条断言确实不管**源文件**的行集合，它管的是**运行时 strip 行为**：带 bundle 注册时哪些行被移除、客户端行必须存活、标记缺失时整个文本不变。那是它的职责边界，不是缺口。写在这里是为了让下一个读它的人不要把它当成"行 id 的守卫"。）

**一条方法论上的修正**：这条"否"第一次是被我在**只跑一家门禁**的探针里判成"未检出"的。**判"盲区"之前要把相关门禁都跑一遍**——单家门禁的绿不等于无人看守。这与前几轮"判据错"是同一类错误的另一面，一并记下。

**验证**：`mutation-sweep` **23/23**；`check-mutation-anchors` ok（23 锚点各一次，3 条已治愈盲区仍被点名）；全量门禁 **55/55**；`main.js` 无变化；文档计数未动（本刀无新断言、无新门禁）。

## 2026-10-15 · 变异清单再扩 5 条：抓到 B3 那个形状的第三个入口（**已实现**）

**为什么再扩**：这一批盯的是**本次解耦依赖的另外几条守卫**——preset 体文件清单、bootstrap 是否真从契约派生、overlay 不得带声明、frontmatter 单一来源。清单 **17 → 21 条，21/21 检出**。

**抓到的真盲区（B3 事故形状的第三个入口）**

`dsh/profile/notes-assistant.patch.yml` 的"不得带声明"那条断言，实现是 `blockOf(rel) === null`——`blockOf` **只找生成标记块**。于是**一句无标记的 `- id: preset-notes-assistant`** 可以安然住在 overlay 里，**所有门禁全绿**。

而 overlay 正是**插件每次起服务都重写**的那份文件（从内嵌副本重新生成）：声明住在这里 ⇒ 下一次启动就被擦掉 ⇒ 每个会话报 `agent-preset/not-found`。**这就是 2026-09-26 B3 那次真机事故的形状**，B3 把声明搬走了，但只把"标记块"这条路堵上，**没堵"裸声明行"那条**。

已补断言：按**行 id** 判（`/^\s*-\s*id:\s*['"]?preset-notes-assistant['"]?\s*$/m`），不再只看标记块。变异：插入那句裸声明 ⇒ 该条红。

**两条"我的变异没长成守卫要抓的形状"**（同样记下来，因为它们会让扫描器谎报覆盖）

- **frontmatter 拷贝**：我把复制来的分隔符正则塞进 `dsh/preset/hook-frontmatter.mjs`——而那正是守卫**按路径跳过**的两个规范文件之一（不跳过它就会把自己判违规）。⇒ 变异放进了白名单，什么都没验到。已改放进消费者 `note-tools.mjs`，并**当场被 `check-mutation-anchors` 抓到锚点写错**（那个门禁做对了它该做的事）。
- **overlay 声明**：同上，第一版变异插的行不带标记，而判据只认标记。

**顺带修掉扫描器自己的第三处判据缺口**：`check-frontmatter-source` 的报错行是 `[COPY] file:line` 加一行汇总，**根本没有 `FAIL` 字样**（它靠 exit 1 表达失败）。我的失败行过滤只认 `[FAIL]` 与 `^FAIL`，于是把它误判成"判据不符"。现在认"任何 `[XXX]` 前缀或行首 FAIL"。

**验证**：`mutation-sweep` **21/21**；`check-mutation-anchors` ok（21 锚点各一次，**3 条已治愈盲区**仍被点名——新增的 B3 那条也进了 `fixedBy`）；`check-preset-body-lists` 绿（新增 1 条断言）；全量门禁 **55/55**；`main.js` 无变化（本刀不碰生成物）。

**边界**：清单仍是"本次解耦动过的守卫"，不是全仓 57 条断言级的覆盖；本次 5 条里 **1 条是真盲区**、4 条是判据/形状修正。

## 2026-10-15 · 变异清单首次扩展：抓到一个真 bug（两份 shim 早已漂移）与一处零覆盖（**已实现**）

**为什么扩展**：上一刀的清单只覆盖"本次会话单独改过的守卫"（12 条）。这一次补上**同一批语义里我漏掉的**五条，结果两条有价值、三条暴露的是**我的判据写错了而不是代码有问题**——两种都要如实记。

**抓到的真问题**

1. **两份 shim 已经漂移（真 bug）**：`dsh/host/hook-frontmatter.mjs`（发布包里的那份）re-export 三个符号，而 `build-obsidian.mjs` **生成**给物化包的那份只有两个——**少了 `HOOK_SCHEMA_VERSION`**。两份文件头都写着"Same role as the file the published package ships"，**没有任何门禁比过它们**。今天没有消费者 import 那个符号，所以是**潜伏**的：一旦 bundle 布局里有代码 import 它，就是启动期 `SyntaxError`。已把生成侧补齐，并让 `check-engine-sync.mjs` 断言"发布侧与生成侧 re-export **同一组**符号（双向相等）"，不再靠注释。

2. **`hook-history.json` 的 schemaVersion 零覆盖**：上一刀给它加了格式标记，**没有断言**。删掉那一行，469 条断言**全绿**。已补：`buildHookHistory` 的返回值必须带 `schemaVersion`（返回值就是 `writeHookHistory` 落盘的内容）。

**三条"其实是我判据错"的**（写下来是因为它们同样会误导人）

- **v1 基线**（把"缺版本 ⇒ v1"改成"⇒ 未知"）：我给的期望断言名不在失败列表里，于是被标成"未检出"。实际它**触发 10 条断言**（passive 信号、merge、报告行…全部塌）。⇒ 这种"一改动整条管线全塌"的变异，**钉一个名字反而低估了证据**；条目改成显式 `expectAny: true`。
- **权威常量被改**：同理，触发 3 条（含 v1 那条）。
- **嵌入 loader 名单多一个符号**：判据漏了——本仓库的守卫有**两种失败前缀**，`[FAIL] label` 与 `FAIL  message`（后者是较早那批独立守卫）。我只匹配了带方括号的那种。已改成两种都认。

**新增的五条又暴露出一处"判据依赖注释"**：那份新检查第一次跑就红了——**但红的是我的检查**：我原本断言"shim 镜像权威文件的全部导出"，而 `hook-frontmatter` 的 shim **有意只 re-export 三个**（宿主只 import 一个）。已改成正确判据：① shim 覆盖`dsh/host/*` 真正 import 的符号；② 发布侧与生成侧**同一组**。第二条正是抓到真 bug 的那条。

**验证**：`mutation-sweep` **16 条 → 17 条，17/17 全部检出**（都点名预期断言）；`check-engine-sync` 绿（新增 4 条 shim 断言）；`test-memory` **468 → 469**；全量门禁 **55/55**；文档计数 468 → 469（7 处）+ README 对重录。

**边界**：清单仍只覆盖`本次解耦动过的守卫`，不是全仓 55 条门禁；本次新增的 5 条里 3 条是"判据修正"而非"新覆盖"。

## 2026-10-15 · 第一次成体系跑变异扫描：找到 2 条"守卫盯着的其实是别的东西"（**已实现**）

**为什么做**：本仓库的规矩是"加守卫必须做变异验证"（`AGENTS.md` §6）。本次解耦改动过的每条守卫**都**这样验过——但**一次一条、在会话草稿目录里手动跑**，那个目录现在不存在了 ⇒ **证据不可复现**：读者能看到提交与账本里的声称，却重跑不出那份验证。这一刀把它做成可重跑的。

**做法**：`scripts/qa/mutation-sweep.mjs` —— 逐条**反转一个守卫**（在内存里改、`finally` 还原）、跑**那条守卫自己的门禁**、要求输出里出现 `[FAIL]`，并且**点名预期的那条断言**。判据严格这一条是刻意的：第一版判据是"输出里出现 failed"，于是两条**门禁其实瞎**的变异被算成"已检出"——它们的门禁只是打印了含 failed 的描述文字。

**结果（12 条，12/12 检出，且都点名了预期断言）**，其中**两条是真盲区**：

| 变异 | 第一版判据 | 真相 |
|---|---|---|
| 统计重置**不再原子**（`writeFileAtomic` → `writeFileSync`） | 算"检出" | **瞎**：两者**内容相同**，差别只在"写一半崩了会怎样"。套件**全绿** |
| `note_recall` **不再盖章 schemaVersion** | 算"检出" | **瞎**：既有断言**总是从体检已经盖过章的文件出发**，所以删掉这次盖章它们什么都看不到。套件**全绿** |

**两条都补上了断言**（`test-memory` **463 → 468**）：

- **原子性有了可观察痕迹**：`writeFileAtomic` 在目标存在时留下一份 `.bak`（内容是**重置前**的字节），而 `writeFileSync` 什么都不留。断言实测：`{"bak":{"uses":1,...},"tmp":false}`。这是本机不杀进程就能看到"原子与非原子之别"的唯一办法。
- **盖章从"空文件"起测**：先删掉 stats 文件，再调 `recordRetrievalStats`，于是**只有那个写者**能把版本标记放进去；断言它确实放了。

**顺带的结构改动**：清单抽成 `scripts/lib/mutation-entries.mjs`，由一个**快且只读**的新门禁 `scripts/check-mutation-anchors.mjs` 盯住——每条变异的 `from` 锚点必须在目标文件里**恰好出现一次**，且两条"已治愈的盲区"所指的断言必须**还在**（删掉断言就等于重新打开那个洞）。扫描器本身**永远不能当门禁**（它写被跟踪的文件，崩了会留下被改过的树），所以"能进 CI 的那一半"就是锚点新鲜度。门禁总数 **54 → 55**。

**验证**：`mutation-sweep` **12/12**（每条都点名预期断言）；`check-mutation-anchors` ok（12 锚点各命中一次，2 条盲区仍被点名）；`test-memory` **468/468**；全量门禁 **55/55**；文档计数 463 → 468、门禁 54 → 55（各 7 处/1 处）+ README 对重录。

**边界（如实说明）**：12 条覆盖的是**本次会话改动过的**守卫，不是全仓 55 条门禁；`test-agent-preset` 的两条真 dsh 断言、`check-engine-sync` 的 `KNOWN_ESCAPES` 到期检查等**未纳入**本轮清单（前者需要真 dsh 起停，后者需要造出"已一致却仍登记"的重复）。清单是可扩展的，不是穷尽。

## 2026-10-15 · 把"归档那一刀改变体检报告"从断言变成数字，并钉住它（**已实现**）

**来源**：耦合评估 §4 P5。上一刀把体检的卡片写盘收进 `makeCardWriter` 接缝后，我判断"把 1 537 行的 `buildAuditReport` 劈成分析 / 写回"**不能机械做**，理由是**归档那一刀会改变体检自己的输出**。那次只有一句断言，没有数字。这次先量它。

**怎么量的**（隔离实验，两份临时库、只改 `autoArchive` 开关、逐字段 diff）：

| | autoArchive=false | autoArchive=true |
|---|---|---|
| `sections.autoArchiveTargets` | 1 | 1 |
| `sections.archived` | 0 | **1** |
| 卡片仍在 `records/` | 是 | **否**（移到 `.deepseek/archive/records/`） |
| `counts.cards` | 2 | **1** |
| `decisions.total` | 2 | **1** |
| `sections.unused` / `.unverified` | 1 / 1 | **0 / 0** |

**整份报告 122 个字段里有 22 个不同**（含 `checklist`、`human`、`report`、`ledger.newCount`、`counts.archiveCandidates`）。根因是 `moveCardsToArchive` 在**函数中段**执行，而其后构建的每个 section 都按 `live(card)` 过滤——**那次写不是分析的副作用，而是分析后半段的输入**。

**因此劈法只有两种，各有代价**（这是本次真正的结论，写进测试注释）：

- **(a) 把归档挪到分析之后**，再重算那些 section ⇒ **改变体检报告**（被归档的卡会留在 live 区）；
- **(b) 跑两遍分析再 diff** ⇒ 每天的体检跑两次，且"两次体检"会变成可观察的行为。

**改了什么**：不劈，而是**把依赖关系钉成断言**（`scripts/test-memory.mjs` 新增 3 条，**463 → 466**）：

1. `autoArchive=false`：卡片被列为 `autoArchiveTargets`，但**一个都没移动**；
2. `autoArchive=true`：确实移动了（**移动而非删除**，落在 `.deepseek/archive/records/`），且报告如实写出 `sections.archived` 与 `counts.autoArchived`；
3. **依赖本身**：同一份库在开关两态下报告**必须不同**（`counts.cards` 2→1、`decisions.total` 2→1、`unused`/`unverified` 1→0、`checklist` 含"已自动归档"）。⇒ 未来若有人"顺手"把归档挪到分析之后，这三条会红，而不是静默改变体检报告。

**验证**：`test-memory` **463 → 466** 全绿；`main.js` 重建（897 738 B，字节无变化）；全量门禁 **54/54**；文档计数 463 → 466（7 处）+ README 对重录。

**边界**：本刀**没有**拆函数——接缝（`makeCardWriter`）已在，拆的两种代价也已量化，但选择哪一种属于**产品取舍**（要不要让体检报告反映归档后的世界），需要用户拍板，我不替他定。

## 2026-10-15 · 第 6 步第三刀：面板卡片按钮的写路径也搬进守卫路由（**已实现**）

**来源**：J1=B / 耦合评估 §3 C4-1。上一刀搬走读路径后，`applyFeedback` 与 `archiveMemoryFile` 还剩**两处**消费者：① 面板自己卡片上的 ✅/❌/**忘掉** 按钮（`MemoryView.feedback()`，进程内直接改卡）；② **agent 渲染的 `/feedback` 链接**（LinkServer 的落地页）。① 是**唯一一条没有 token 墙、没有 Origin 校验、没有服务端锚定 root 的写路径**——正是 D2（2026-09-26）在设置页已经消灭的那种形状，只是当时漏了面板按钮。

**改了什么**

1. **请求/回执两个助手提升到模块作用域**：`panelRequest(plugin, path, body)` 与 `panelRequestWithReceipt(plugin, path, body, okText)`（原来只在设置页里，叫 `panelWrite`/`writeOrNotice`）。设置页改成两行委托，**行为不变**。
2. **`MemoryView.feedback(rel, action)` 改 async、走守卫路由**：`forget` ⇒ `/memory-panel/archive`，其余动作 ⇒ `/memory-panel/feedback`；回执取自服务端 JSON（原先用本地 `FEEDBACK_MESSAGES` 文案，现在服务端的 `applyFeedback` 自己返回消息，前端文案只作兜底）。body 里的 `root` **不是信任输入**——路由会用服务端自己的 workspace 注册表再校验一次（`resolveAllowedRoot`），客户端那段 `parts` 检查只是提前退出。
3. **`LinkServer` 的 `/feedback` 落地页刻意保持进程内**，并在 allowlist 注释里写明理由：它是 **agent 渲染的链接的落地页**，由 LinkServer 直接服务；那条路上**没有**代理端口可用（反代可能没绑），交给 HTTP 会是"服务没起来时点反馈链接彻底无响应"。这是一次**有意的例外**，不是遗漏。
4. 因此 allowlist **仍是 10**（`applyFeedback`/`archiveMemoryFile` 为这一处保留），但"面板写卡绕过守卫"这条不一致消失了。

**顺带修掉一条自查失效**：`test-panel-routes` 里"设置页不再手写路由路径"那条断言，锚点是 `const panelWrite = async (path, body) => {`。助手提升后这行不再以 `async` 开头 ⇒ `indexOf` 返回 −1 ⇒ 断言在**空字符串**上比对，**它自己在无内容可查的情况下"通过"了**。这与上一刀 `appendedHelper` 的标记歧义是同一形态（守卫锚在会变的文本上），锚点已改为形如 `const panelWrite = (path, body) =>` 的搜索。

**验证**

- `test-panel-routes` **67 → 68**：新增"面板卡片按钮走守卫路由（非进程内）"断言（要求 `async feedback(rel, action)` + `panelRoute('archive') : panelRoute('feedback')` + `await panelRequestWithReceipt(...)`）。
- **变异验证**：把 `feedback()` 退回进程内（`archiveMemoryFile`/`applyFeedback`）⇒ 该条红；恢复后重建、归绿。
- 全量门禁 **54/54**；文档路由计数 67 → 68（5 处）。

**剩余**：loader 仍未退役——它现在服务的是**恰好 10 个导出**，其中 `applyFeedback`/`archiveMemoryFile` 只服务 `/feedback` 落地页，`pathInside` 是反代自己的包含性检查，`parseMemoryFrontmatter` 服务设置页两处只读文本。**"删掉 loader" 不是一个纯机械动作**：要么给这三类各找一个不依赖嵌入求值的归宿（其中 `/feedback` 需要真机验证），要么接受"loader 保留、但缩到最小注入面"。这一判断已写进评估报告 §4 的状态表。

## 2026-10-15 · 第 6 步第二刀：内存面板的**读路径**改走服务端，并补上 vault 变更订阅（**已实现**）

**来源**：J1=B。上一刀把 `probeService` 移出 loader 后，剩下的导出里最大的一块是**读路径**：面板用它自己的数据靠 `MEMORY_ADMIN.collectMemoryState` **同步、进程内**读盘——也就是把 `dsh/host/memory-admin.mjs` 求值进 `main.js` 再调。同一份读取逻辑因此存在两份，引擎一改就得重建插件。

**改了什么**

1. **`fetchPanelState`**（模板作用域新函数）：面板改从 `/memory-panel/state` 取数据——那是 dsh 宿主**本来就提供**的同一份数据，且在 loopback + Origin + token 边界之后；token 与 settings 端口沿用设置页写入那套（已验证的路径）。失败**报错**（"服务没起来" 与 "你还没有记忆" 必须在界面上看得出区别），绝不渲染成空面板。
2. **`render()` / `renderBody()` 改 async**：`body.empty()` 与错误兜底留在 `render()`，数据获取在 `renderBody()`。调用点里 `this.render()` 不 await（工具栏与定时器保持响应），拒绝在 `render()` 内部处理。
3. **补上 vault 变更订阅**（`modify`/`create`/`delete`，400 ms 去抖，`onClose` 清理定时器）：这是评估报告 §C6.5 记下的那个缺口——体检与 agent 都在面板背后写卡，而**此前没有任何东西会重新渲染**，用户看到的数字一直是旧的。也正是它让"把同步读改成异步取"在体验上不失分。
4. **清掉 13 个零调用者导出**：读路径一走，`collectMemoryState`/`readAuditText`/`titleOf` 随之失去唯一调用者；另有 9 个是 D2（2026-09-26）把设置页写入改走路由后**遗留的别名**（`setHookField`/`setTopField`/`setCapturePolicyMode`/`setMemoryBudget`/`setMemoryConfigFlag`/`setSessionCapture`/`readSessionCaptureEnabled`/`frontmatterSpan`/`replaceFrontmatter`）。loader 的 allowlist **23 → 10**。

**顺带修掉三处守卫缺陷**（都是这次改动暴露的）

- `check-embedded-loader` 的"模板消费了什么"**扫到了注释**：我写的说明注释里提到 `MEMORY_ADMIN.collectMemoryState`，守卫就要求 allowlist 保留它——**退役一个符号后注释还在，allowlist 就永远缩不掉**。现在先剥注释行再扫（与陷阱 65 同族：锚在代码上，不锚在散文上）。
- `check-embedded-writers` 的 `required` 列表**钉住了一个已经消失的形状**（4 个已退役的写者），且把非函数的 `FEEDBACK_MESSAGES` 也按 `typeof === 'function'` 断言。现在列表与模板实际消费者一致，并把"可调用"与"存在"分开断言。
- 该守卫的 prologue **仍把 `http` 当第 14 个注入绑定**，而上一刀已把它从 loader 参数表删掉（多传的实参被忽略，静默）。已在注释里标明；参数表派生留作下一刀（与陷阱 116 的"手工镜像模板常量"同族）。

**验证**

- `check-embedded-loader`：`allowlist covers all 10 MEMORY_ADMIN.* consumers`、`all 10 allowlisted symbols resolve`、两条自检绿；`check-embedded-writers` 绿。
- `test-panel-routes` **65 → 67**：新增两条 artifact 断言——①面板经 `await fetchPanelState` 取数且 `renderBody` 是 async（旧的同步读在这条断言下红），②订阅了 vault 变更且带去抖与清理。
- **变异验证 ①**：把读路径退回 `collectMemoryState` ⇒ 红（"reads its state over the guarded route"）；**变异验证 ②**：删掉 `vault.on('modify')` 订阅 ⇒ 红（"subscribes to vault changes"）；两次都恢复后重建、归绿。
- 全量门禁 **54/54**；文档计数随路由数 65 → 67 更新（5 处）。

**剩余**：loader 还剩 **10 个导出**（`applyFeedback`/`archiveMemoryFile` 是最后一条**进程内写路径**，`/feedback` 的 CSRF 守卫与 `test-link-server.mjs` 的抽取夹具要一起改；`pathInside` 是反代自己的包含性检查，可能永远留在插件侧）。这三件做完 loader 才能整体删除。

## 2026-10-15 · 第 6 步第一刀：把 `probeService` 移出嵌入 loader（**已实现**）

**来源与目标**：J1=B（退役 Obsidian 侧嵌入 loader）的第一小步。loader 的 23 个导出里，`probeService` 是**唯一当初没有理由待在体内**的那个——它进体内只因"体内能拿到 `http`"（注释原文如此），而 `obsidian/main.template.js` 顶层本来就 `const http = require('http')` 给反代用。把它搬出去，同时让 loader 的**注入参数表少一项**（`http` 不再注入），是本仓库"减少注入面"的直接收益。

**改了什么**

1. `obsidian/main.template.js`：`probeService` 从 `new Function` 的体内**移到模板作用域**（紧邻反代），`probeServiceStatus` 改成一行薄包装；loader 的 `return { … }` 去掉它，`new Function(...)` 的参数表与实参表同时去掉 `http`。`main.js` 891 026 B（+176）。
2. `scripts/check-embedded-loader.mjs`：**该守卫自己有两处结构性缺陷，被这次改动暴露并修掉**——
   - **标记歧义**：`appendedHelper()` 用 `'    + `'` 找"体内追加的 helper"。模板里**本来就有别的地方**（HTML `<meta>` 构造器）是同样的缩进 + 反引号，helper 在时它只是**恰好最先出现**；helper 一删，守卫就撞上无关的那个、报"unterminated"。现在改成**标记与终止符一起匹配**（`/\n    \+ `([\s\S]*?)`;/`），只会命中追加惯用法，不存在时返回空串。
   - **哨兵腐烂**：那个"锚点是不是最近的前一个 loader"的自检**硬编码** `probeService` 当哨兵。退役一个导出就会让自检假红——这与本仓库反复记录的"数字/名字写进守卫会腐烂"同族。现在哨兵取自**本次实际读到的 allowlist 的第一项**，不再硬编码。
3. 新增模块级注释说明"为什么它以前在体内、现在不在"，以及**剩下那些导出各自需要什么归宿**（读路径去服务端、写路径去面板路由）之后 loader 才能整体退役。

**验证**

- `check-embedded-loader`：`loader injects 13 bindings`（原 14，少了 `http`）、`allowlist 22 symbols`（原 23）、`all 22 allowlisted symbols resolve`、两条自检均绿。
- **变异验证**：把 `probeService` 塞回 allowlist（它已不在体内）⇒ 红，报 `ReferenceError: probeService is not defined`（即"名单与体内实际定义脱节"这件事仍然会被抓到）；恢复后绿。
- 全量门禁 **54/54**；`check-embedded-writers` 绿。

**剩余（第 6 步未完成的部分，如实列出）**：内存面板的**读路径**仍是同步、进程内读盘（`renderBody` → `collectMemoryState`），要改成异步经 `/memory-panel/state` + 订阅 vault 变更刷新；`/feedback` 的**写入**（`applyFeedback`/`archiveMemoryFile`）仍走进程内；`/feedback` 的 CSRF 守卫与 `test-link-server.mjs` 的抽取夹具都要跟着改。这三件做完，loader 才能整体删除。

## 2026-10-15 · 体检的"写回"变成一条可注入的接缝（**已实现，第一步**）

**来源**：耦合度重测（[`docs/coupling-assessment-2026-10-15.md`](coupling-assessment-2026-10-15.md) §3 C1 的 F7 / §4 P5）实测：`buildAuditReport` 是**一个 1 537 行的单函数**，前半分析、后半**直接写盘**（hook 统计、`gain`、卡片 origin、归档移动、notation 块、账本、快照）。由此两件事既**说不清也测不了**：

- **"体检只报不改"这条不变量看不见边界**——写盘与分析在同一函数体里，读者无法指出"从哪一行开始改东西"；
- **无法回答"这一趟会对库做什么"**——没有"注入一个不写盘的写者"的口子。

**改了什么（本次只做接缝，不做整体搬家）**

1. **`makeCardWriter()`**：把体检的**四处卡片写盘**收成一个对象——`syncHookStats` / `syncTopLevelStats` / `setOrigin`——默认由同一批既有函数构造（**行为一字不变**），调用方可以经 `helpers.cardWriter` 覆盖它。
2. **体检三处写盘点全部改走这条接缝**：hook 统计合并、`gain` 落盘、origin 声明落盘。`gain` 那处仍先用 `rewriteHookStats` 判断"是否真有变化"，无变化就不调用写者（保住"没东西要存就一个字节都不动"的既有性质）。
3. **`__deferred` 标记**：接缝上新增一个显式字段，表示"这个写者**故意没写盘**"。体检的后置条件原本是"写完回读文件比对"，对不写盘的写者毫无意义，把它当失败会让每一次 report-only 探测都报 `degraded`；现在按写者自己的返回值判定（默认写者不设该字段，行为不变）。
4. **没做的事，以及为什么**：没有把 1 537 行函数整体劈成 `buildAuditReport`（纯）+ `applyAuditReport`（写）。原因是**归档那一刀会改变体检自己的输出**（`sections.archived` / `downstreamReview` 都依赖"这一趟哪些卡被移走了"），要忠实拆分就得让"写"回传一个被改写的报告，或在报告里塞私有上下文——那是**等价行为的风险**，不该和"建接缝"挤在同一步。接缝到位后，那一步可以在有对照断言的前提下单独做。

**验证**（`scripts/test-memory.mjs` 新增 2 条断言，**461 → 463**）

- **注入一个 deferred 写者**跑完整体检：断言 ①写者收到**每一次**卡片写入意图（实测 3 次：`setOrigin` + 两次 `syncHookStats`，其中合并后的 `uses` 为 5），②**卡片文件字节完全不变**（`after === before`），③`postconditions.statsFailures` 为空。
- 同一趟的报告仍然**完整**，而且**明说它没落盘**：`status === 'degraded'` 且 warning 为"声明 uses 与合并值不一致"——即"只报告"这件事在报告里可见，而不是伪装成一次成功的写回。
- 全量门禁 54/54；`check-engine-sync` 绿（23 共享符号未变）；`main.js` 重建 890 292 B。

**边界（如实说明）**：本次**未**覆盖 **归档移动**（`moveCardsToArchive`）、**notation 块**（`syncNotationBlock`）、**账本/快照** 这三类写盘——按接缝注释里写的理由，它们属于"引擎自己的簿记"与"报告之外的副作用"，扩接缝是下一步而不是这一步。

## 2026-10-15 · `retrieval-stats.json` 的双写者协议写成契约，重置改成原子写（**已实现**）

**来源**：耦合度重测（[`docs/coupling-assessment-2026-10-15.md`](coupling-assessment-2026-10-15.md) §3 C4-1 / §4 P4）实测：`cache/retrieval-stats.json` 是**唯一一个两个写者共写**的派生文件，而两侧的**锁不一样**——`note-tools.mjs` 用模块级 promise 队列串行化自己的读改写，体检的重置却在队列之外直接 `writeFileSync`。它当时**没有任何门禁覆盖**。

**改了什么**

1. **重置改成原子写**：体检的 `writeFileSync(…, JSON.stringify(cleaned))` → `writeFileAtomic(…)`（写 `.tmp-<pid>` 再 `rename`）。理由不是"并发更好看"，而是**截断写入的后果无界**：文件被读成"没有统计"⇒ 那一窗的命中全被静默丢弃。原子化把这条路径的失败模式收窄成"旧值仍在"。
2. **协议写成三行契约**（`note-tools.mjs` 队列上方 + 体检重置处，两处各写一份、互相引用）：谁记录（增量：`uses` 与 `__meta__.calls/empty`，文件是 **delta 不是总数**）、谁消费（合并进卡片后归零）、未知版本**两侧都停手**。并**如实写下它不保证什么**：队列只排本写者自己的更新，**不是分布式锁**，体检不取它；落在"体检读→写"窗口内的一次命中仍可能丢——可接受，因为计数是建议性的，且丢失上界是一个体检窗口。
3. **不新增机制**：没有加文件锁、没有改 IPC、没有让体检去 import `note-tools` 的队列（那会把"预设侧两模块"变成新的硬依赖）。协议靠**文档 + 原子写 + 断言**钉住。

**验证**（`scripts/test-memory.mjs` 新增 1 条断言，**460 → 461**）

- **双写者顺序**：先 `buildAuditReport`（合并 + 重置），**再** `recordRetrievalStats` 记一次命中；断言重置后的文件仍带 `__schemaVersion__: 1`、`__meta__.calls === 0`（可被下一个写者直接接上），且随后的命中写进 `uses: 1` 与 `last_query`。实测输出：
  `reset={"__schemaVersion__":1,…,"__meta__":{"calls":0,"empty":0}}` →
  `hit={…,"uses":1,"last_query":"版本测试"},__meta__:{calls:1,empty:0}`。
- 前一条改动的三条断言（缺版本=v1 / 未知版本拒绝改写 / 保留键不作为卡片）仍绿。
- 全量门禁 54/54；`check-engine-sync` 绿（23 共享符号未变）。

**边界（如实说明）**：本次**没有**构造真正的并发交错（两条写路径分别位于体检与工具调用里，进程内无法稳定复现"体检读到一半时一次命中落下"）。因此"丢一次命中"那半只有**静态论证**（锁不互斥），没有实测断言；被断言的是**原子性与可续写性**那半。

## 2026-10-15 · 派生缓存补上 schemaVersion：兼容基线只有两半——"缺版本=v1"与"不认识的版本拒绝改写"（**已实现**）

**来源**：耦合度重测（[`docs/coupling-assessment-2026-10-15.md`](coupling-assessment-2026-10-15.md) §3 C4）实测：10 类知识格式里 **4 类连版本字段都没有**，且**全部零迁移机制**。其中 `cache/retrieval-stats.json` 是唯一一个**两个写者**共写的派生缓存（`note-tools.mjs` 记命中、体检合并后重置），而它连"形状变了"都表达不出来。

**拍板与范围**（用户 2026-10-15 选定 **B + D**）：只做"缺版本 = v1 的向上兼容"与"未知版本 ⇒ 拒绝写入并报告"，**不做**一跳一个迁移包（C）。理由是这 6 个 cache 全是**可重建的派生件**，迁移机制对它们没有意义；而且当时**没有任何历史版本需要迁移**，建迁移器只是空壳。保留原件（不变量 2）只对**有损**的两类有意义——卡片 frontmatter 与 `captured-sessions.json` 的捕获水位线——它们不进本次改动。

**改了什么**

1. **共享常量下沉到 `dsh/preset/engine-shared.mjs`**（`RETRIEVAL_STATS_VERSION_KEY` / `RETRIEVAL_STATS_SCHEMA_VERSION`）。第一版把它们分别写在 `math-memory.mjs`、`memory-admin.mjs`、`note-tools.mjs` 三处，`check-engine-sync.mjs` 立刻报"共享符号清单新增一项"（23 → 24）——它抓对了：这是**同一批事实的第三份手抄**。下沉后清单一字未动（17 同步 + 6 偏离）。宿主 shim `dsh/host/engine-shared.mjs` 与 `build-obsidian.mjs` 的 `SHIM_SOURCES` 同步加了两个导出（两者都是"手抄导出列表"，必须一起改）。

2. **`cache/retrieval-stats.json` 带版本**：`__schemaVersion__` 与 `__meta__` 同属**引擎保留键**（卡片路径永不与之相撞）。`note-tools` 每次写入盖章；`math-memory` 的体检在读取时判版本、在重置时**保留**该键并回读校验（新后置条件 `statsVersionLost`）。消费该文件的两处宿主代码（`collectMemoryState` 的待合并命中、boundary phrases 的 `last_query`）都把保留键排除。

3. **兼容基线的两半，逐条可执行**：
   - **缺版本 ⇒ v1**：读到没有键的文件按 v1 解释，计数照常消费；下一次写入补上键。**旧文件不需要被改写**（这是"纯加法"的可执行含义）。
   - **未知版本 ⇒ 不动它**：版本越界时 `readRetrievalStats` 返回 `{ usable:false }`，体检把命中计数当**"无数据"而不是 0**（`passive.calls === 0`）、在 `warnings` 里点名、**跳过重置**（否则会把更新引擎写的东西覆盖掉），并在报告里新增 `retrievalStats: { version, usable }` 供面板显示"统计文件来自更新版本"。`note-tools` 侧遇到未知版本**直接不记录**（retrieval 本身不受影响）。

4. **`cache/hook-history.json` 带版本**：`buildHookHistory` 返回值加 `schemaVersion`。宿主读者按字段挑，无需改（旧文件 = v1）。

**验证**（`scripts/test-memory.mjs` 新增 3 条断言，**457 → 460**）

- ① 无版本文件读出 v1，且下一次重置**盖上版本并保留计数**（实测输出 `{"__schemaVersion__":1,…,"__meta__":{"calls":0,"empty":0}}`）。
- ② `__schemaVersion__: 99` 的文件：报告 `{version:99, usable:false}`、`passive.calls === 0`、warning 点名、且**文件与改写前逐字节相同**（用 `readFileSync === foreign` 断言）。
- ③ 保留键不会作为"一张卡"出现在面板数据里。
- `check-engine-sync` 绿（23 共享符号未变）、`check-frontmatter-source` 绿、全量门禁 54/54。

**顺带修掉一个由本次改动暴露的坑（handoff 陷阱 117）**：`engine-shared.mjs` 过去只有宿主半用，所以 `scripts/test-agent-preset.mjs` 里那份**手写**的探针 staging 清单没有它；preset 现在也要 import 它 ⇒ 探针 home 少一个文件 ⇒ 那条真 dsh 门禁报 `agent-preset/invalid / math-memory (./math-memory.mjs): never started`（本仓库第一类静默故障）。**五条 `preset body lists` 门禁全绿也没抓到**，因为它们比的是契约与 import 闭包，不看这份探针拷贝。已把该断言改成**对契约（`PRESET_BODY_FILES`）断言**，少一项就报出名字。

## 2026-10-15 · 面板路由与客户端写作路径不再各抄一份（**已实现**）

**来源**：耦合度重测（[`docs/coupling-assessment-2026-10-15.md`](coupling-assessment-2026-10-15.md) §3 C2）把 `PANEL_ROUTES` 判为**契约幻觉**——`profile-contract.mjs` 里那两个字段（`panelRoutes` / `overlayRows`）**没有任何运行时读者**，真值仍在面板的 `if (method === … && pathname === …)` 链、三份 yml 和客户端字面量里；门禁只能拿正则**从源码里抠**这些字符串来比对，所以"改了契约就生效"是假的。

**改了什么**

1. **`dsh/host/math-memory-panel.mjs`：把 11 条 `if` 分支换成一个导出的数据表 `PANEL_ROUTE_TABLE`**（`{ methods, root, handler }`），`apply()` 迭代它。顺序**刻意与 if 链逐条一致**，因为它是承重的：
   - `root: false` 的路由（只有 `/workspaces`）必须在**根校验闸门之前**服务——它服务的是工作区注册表而不是 vault，而客户端半个**不带 `root`** 取它；要求 root 会让下拉框永久为空（实测过的旧故障）。
   - 其余路由必须在闸门之后。运行时因此加了一条**形状断言**：`PANEL_ROUTE_TABLE` 必须**恰好一条** `root: false` 且**排在第一位**，否则插件启动即抛错——防的是"未来编辑悄悄把闸门挪走"这类结构性回退（与"约束根永远来自服务端"那条陷阱同族）。
- 非 200 的响应从"在每个分支里自己 `json(res, …, 400)`"改为返回 `{ __status, __envelope }`，由唯一的派发点写响应；语义逐条不变（`/feedback` 的 `rel/action required` 仍是 400、`outside root` 仍是 403）。

2. **`scripts/check-profile-contract.mjs`：PINNED-4 → READ-3 + READ-3b。** 现在 `import` 那张表，断言**它的键集合 == 契约的 `PANEL_ROUTES`**（双向，多一个少一个都红），并断言每条都有 `methods` + `handler` + boolean `root`。契约自报从 `3 read + 7 pinned` 变成 **`4 read + 6 pinned`**。

3. **`obsidian/main.template.js`：设置页不再手写路由路径。** 新增 `panelRoute(name)`，从构建期注入的 `PROFILE_CONTRACT.panelRoutes` 里取；4 处 `panelWrite/writeOrNotice` 改为 `panelRoute('config-flag' | 'capture-policy' | 'session-capture-toggle' | 'injection-budget')`。契约里没有那个名字就**在插件加载时抛错**，而不是 POST 到一个没人服务的路径。

4. **`scripts/test-panel-routes.mjs`：把"钉字面量"换成"钉查找名"。** 原先那三条断言比对的是**本文件里的字面量**（等于自己跟自己比）：契约与服务端一起改、忘了客户端时，门禁仍绿而设置页 404。现在断言 ①4 个查找名都在、②**设置页那个代码块里**不再出现 `'/memory-panel/…'` 字面量、③未知名字会抛错。负向断言只扫设置页那一段——`main.js` 里还嵌着契约模块自身的源码（`PANEL_ROUTES = [...]`），那些字符串是**合法存在**的。

**验证**

- `node scripts/check-profile-contract.mjs` → ok（4 read + 6 pinned；READ-3 `table=10`）。
- `node scripts/test-panel-routes.mjs` → **65/65**（原 62/62；含"路由回归"整段未改仍全绿，证明派发语义等价）。
- **变异验证 ①**（路由权威）：把表里 `/memory-panel/injection-budget` 改名 ⇒ `READ-3` 红，报 `missing=/memory-panel/injection-budget undeclared=/memory-panel/injection-budget-RENAMED`；恢复后归零。
- **变异验证 ②**（客户端契约）：把 `panelRoute('config-flag')` 退回字面量 ⇒ 重建后 `test-panel-routes` 64/65，红的正是"named from the contract"那条；恢复后 65/65。
- `main.js` 重建：870 609 → **874 952** 字节（表 + 注入的查找函数）；`check-bundle-freshness` 绿。

**边界（如实说明）**：`overlayRows` **仍未解决**——它同样零运行时读者，真要让它成为权威得把 `notes-assistant.patch.yml` 的那三行改成生成物（与 preset 声明同一套生成器形状）。本次只做了 `panelRoutes` 这一半，另一半记在耦合评估 §4 P2 里。

## 2026-10-15 · 一条"真 dsh"门禁在所有装成 bundle 的机器上崩溃（**已实现**）

**怎么发现的**：重测耦合度时跑了**全量**门禁（`node scripts/run-gates.mjs`），得到 53/54。唯一失败是**代码缺陷**而非环境结果：

```
ReferenceError: deployedIsBundle is not defined
    at scripts/test-agent-preset.mjs:285:39
```

**缺口在哪**：`const deployedIsBundle = …` 在 145–163 行的 `{ }` 块里声明，285 行在**另一个**块里引用它。该引用位于三元表达式的**求值**位置（`packageOwnsIt ? !profileOwnsIt || deployedIsBundle : profileOwnsIt`），于是它只在 `packageOwnsIt` 为真时求值——也就是**bundle 通道的 profile**。

**为什么一直没被发现**（比 bug 本身更值得记）：这条分支要求
`$DSH_HOME/profiles/<id>/node_modules/dsh-math-memory/dsh/cordis.patch.yml` 存在且声明了 preset。本机实测为**真**（本地包安装留下的），所以在"装成 bundle"的机器上**必然崩**；而在崩溃点上求值失败 ⇒ **284 行那句「preset 声明恰好在一处（bundle ⇒ 包内；平铺 ⇒ profile 自己那层）」从未真正评估过**。这与仓库自己的陷阱族同形（"没有用例走到的分支，不算被测过"）。

**引入点与时间线**：`5f5b949`（"bundle 通道的完整性基线写早了"）把变量放进了块内；其后的 4 个提交（含 0.8.1 发版 `126d181`）都没有跑过全量门禁 ⇒ **发版时这条门禁是崩的**。

**改了什么**：`scripts/test-agent-preset.mjs` —— 把"这个 profile 是不是 bundle 通道"抽成一个模块级辅助函数 `deployedProfileIsBundle()`（带注释说明为什么它必须能在两处被调用），第 172 行与第 285 行**各自调用**它，而不是共享一个块作用域常量。

**验证**：`node scripts/test-agent-preset.mjs` → **24/24**，其中那句此前从未跑到的断言现在**真的执行并通过**（输出：`包内 patch 声明；profile 层也声明了（bundle 通道应为空）`）。随后全量门禁 **54/54**（原 53/54）。

**残留（如实说明）**：本机该 profile 的 `postureDigests` 记录里 `math-memory.mjs`/`note-tools.mjs` 落后仓库（"落后 2/7"），门禁按设计只提示不失败；重新引导一次即可追上。本次未动用户的 `$DSH_HOME`。

**边界**：这是**门禁自身**的缺陷，产品代码与行为均未变，所以不进面向用户的 `CHANGELOG.md`（无版本号改动）。

## 2026-10-14 · 弹窗必须先解释（用户报障；**已实现**）

**用户的话**：「我还发现一个问题，现在有时候会出现 agent 思考完了不先回答，而是马上让用户选择，我认为 agent 应该先解释再让用户选择，用户都不知道有什么东西，怎么去做决策呢，需要约束一下这个」。

**缺口在哪**：协议里本来只有一条 `**少弹窗（ask_user 节制）**`（`dsh/templates/vault-AGENTS.md`，紧跟在「数学交流风格」之后）：它管的是**少弹**——真需要抉择才弹、一次一个问题、选项 ≤3——**没有**要求弹窗前先给解释。所以"弹窗是一轮里的第一件事"在字面上并不违规。

**为什么不能只改模板（这次的关键）**：vault 的 `AGENTS.md` 是**安装进用户库的副本**，由 `bootstrapVaultTemplates` 以 `ensureFile(overwrite=false)` 铺——**用户内容零覆盖是刻意的**（2026-10-05 那次部署实测 19 个模板全部 `[skip] exists`）。因此**存量 vault 永远吃不到改过的模板**。管"每轮行为"的规则必须同时进**注入文本**（`math-memory.mjs` 的 `buildMemorySection`），那条路每个会话都重算。
⇒ 采用与 13b「固化闸门」**同一套两处同押**写法：注入文本管存量、模板管新装，`scripts/test-memory.mjs` 同时钉两处。

**改了什么**：

- `dsh/preset/math-memory.mjs`：新增一节「### 提问与抉择（ask_user 纪律）」，两条——**先回答，再让人选**（正文必须先给出：你看到了什么/结论是什么、为什么这件事需要用户拍板、每个选项分别意味着什么与代价是什么；**弹窗不能是一轮里的第一件事**）、**选项要自解释**（写「做什么 + 后果」，不要「方案 A / 方案 B」；推荐项排第一并给一句理由）。
- `dsh/templates/vault-AGENTS.md`：同一句话（给新安装的库）。
- `scripts/test-memory.mjs`：新增 2 条断言，把这条声称钉在两处文案上（**改文案必须同时改两处**，否则红）。

**验证**：`test-memory` **455 → 457**，两处断言全绿。变异验证 **D**：只把注入那处的关键词拿掉 ⇒ 只有"INJECTED"那条红、模板那条仍绿——守卫确实分得清两处，而不是同一条断言被满足两次；恢复后 457/457。

**收尾（2026-10-14 补完，教训）**：加断言这一步做完了，**但扫文档那一步漏了**——`check-doc-consistency.mjs` 是**按套件实跑数**（`__CHECKS__`，不是正则数调用点）比对全仓计数声明的，所以 `455 → 457` 一落地，门禁立刻红：`README.md`、`README.zh.md`、`ARCHITECTURE.md`（2 处）、`docs/memory/README.md`、`docs/handoff.md`（2 处）共 **7 处**仍写 455，已全部改为 **457**。**历史记录里的 455 保持原样**——`docs/handoff.md` 里的「断言 427 → 455」「发布前零 token 回归 455」是**当时的实测值**，改它才是篡改；这条区分（"当前声明" vs "历史快照"）是手改计数时唯一要判的东西。改后该门禁的 7 条计数锚点全绿。**变异验证 D 复跑**：只拿掉注入侧关键词 ⇒ **456/457**，红的正是 INJECTED 那条、模板那条仍绿。

**边界（如实说明）**：这条约束是**提示词级**的，不是硬闸门——模型仍可能违反，区别只是违规现在**在字面上可被指出**（有原文可对）。要变成硬约束就得进 `ask_user_question` 的调用路径（host 侧拦一道），那是产品决策，本次未做。

## 2026-10-14 · 插件启动守卫拒绝了自己写下的配置（用户报障；**已实现**）

**用户的话**：「打开 Obsidian 时右上角会弹出 `dsh-math-assistant: Error: dsh 配置由「npm」通道安装……`，不过 Obsidian 内的 dsh 倒是可以正常打开」。

**形状**：侧栏那条引导**成功**走过 A′ 的"机会式包化"后，会把 profile 的 `.install-manifest.json` 写成 `owner: npm` + `bundleSource: local`（`obsidian/main.template.js` 自己的最后一次写入）。而**下一次**启动时，同一函数的冲突守卫只比 `owner` 一个字段：`npm !== direct` ⇒ 判定"别的通道拥有此 profile"并抛错。**插件拒绝了自己上一轮写下的配置**——每次开 Obsidian 弹一条红字，而 dsh 本身照常可用（配置早已铺好，只是不再被引导）。

**附带损害（比弹窗更该修）**：抛错点在 `onLayoutReady` 的**同一个 `try`** 里，`bootstrapVaultTemplates()` 排在 `bootstrapDshConfig()` 之后 ⇒ 只要归属是 `npm`，**vault 模板自愈从此全程不执行**，且静默无声。用户看得见的是一条噪声，看不见的是自愈已经死了。

**为什么门禁是绿的**：`scripts/check-bundle-recovery.mjs` §7 只跑**一次** bootstrap 就断言 `owner=npm`；§3 的幂等用例跑在平铺通道上（`owner` 始终 `direct`）⇒「包化成功之后的第二次启动」这一格**从没被测过**。

**真机证据**：`~/.dsh/profiles/notes-assistant/.install-manifest.json` = `owner:"npm"` + `bundleSource:"local"` + `staging:".dsh-math-memory"`，与 `main.template.js` 那次写入逐字段一致；`docs/handoff.md` §7 记录的 2026-10-05 `install --direct --force` 部署留下了它（CLI 的 `directInstallProfile` 会写同一个形状）。

**判据（按已拍板的 A4 落地，不是新决策）**：`docs/pending-decisions-2026-09-26.md` §1 的 **A4 = ①**，其代价一栏写的就是「三处守卫改判据」。所以守卫改成按 **(owner, bundleSource) 二元组**判：`direct`、或 `npm` + `bundleSource: local`（同通道、同本地来源、同一份产物）⇒ 放行；`npm` **没有** `bundleSource`（从注册表正式装的）⇒ 照旧拒绝——"用内嵌副本修好一个已经发布的包"正是这条守卫要拦的事。

**另外两条纪律**：

- **不静默换通道**：本次若没能重跑包化（设置里关了 / pnpm 不在），归属**保持 `npm`**，不回落写成 `direct`。CLI 早就划了这条线（`dsh/install.mjs` → `directInstallProfile`：npm ⇒ direct 属于 `--force`）。平铺文件照常刷新，它们确实存在，所以 manifest 的 posture 清单仍是真话。
- **红字只在用户主动要的时候出现**：拒绝现在带 `channelConflict` 标记，启动路径据此**只写日志**（设置页可见），真失败仍弹 `Notice`；设置页那两个按钮照旧显示原文，因为那才是用户要求重装的地方。

**门禁**：断言 **41 → 51（+10）**。变异验证 3 条：①守卫判据退回只比 `owner` ⇒ **5 条红**（含 §7 二次启动）；②去掉"不降级"规则 ⇒ **1 条红**（`owner=direct`）；③两个自愈退回共用一个 `try` ⇒ **§8 两条红**。门禁本体（`check-bundle-recovery.mjs`，门禁名 `test: channel ownership anchor`）实测绿，重建的 `main.js` 与已认证产物**逐字节相同**；本条原记的 3 条变异验证本次复核未重跑。

**⚠️ 更正（2026-10-14 复核）**：本节原写「恢复后 `npm test` **54/54 绿、零 SKIP**」，**复核不成立**——本机实测 **48/54 + 1 SKIP**。5 条红**全部与本条改动无关**：把本条改动 `git stash` 后，在它之前的 HEAD 上逐字复现——`test: panel routes` 61/62、`test: installer e2e`（16 条断言 + `notes-assistant.patch.yml` ENOENT）、`test: link server port+token stability`（`⑤ 真浏览器验证 | Chromium 没有暴露 page target`）、`test: agent preset mounts`（`ReferenceError: deployedIsBundle is not defined`）。SKIP 的是 `test: panel auth e2e`（环境不允许子进程写自身状态）。**「零 SKIP」这个断言本身就是错的读法**：那条套件在本机一直声明 SKIP、汇总也一直单独列出它——写成 54/54 且零 SKIP，等于把"跑不动"读成了"通过"（坑 69/98 同族）。其中 `test-agent-preset.mjs` 那条是**真缺陷**：`deployedIsBundle` 声明在第 145–163 行的块内，却在块外的第 285 行被引用 ⇒ 门禁在**它本该报错的那种形态**下抛异常，而不是报错。

**诚实边界**：§7 需要本机有 pnpm；没有它时该节**大声 SKIP**（不假装通过），而不依赖 pnpm 的那两条（§4 判据 / §6b 不降级）照常跑。另：`check-bundle-recovery.mjs` 的 `HARNESS_PRELUDE` **手工镜像**模板顶层常量，本次新增 `NPM_CHANNEL` / `LOCAL_BUNDLE_SOURCE` 必须同步镜像——漏了就是每个用例 `NPM_CHANNEL is not defined`（实测：拿 HEAD 版门禁跑新版 `main.js`，6 条红）。

## 2026-10-05 · CHANGELOG 写法返工（第三次）：用户说明不是维护者细账（**已修正**）

**用户的话**：「发布摘要版的 changelog 写得不好，要像 0.7.8 那样简洁，不要说太多关于修改过程的细节，只要说清楚改了什么就好」。

**这是同一类返工的第三次**——`docs/release.md` §5 里已经写着规则（2026-09-18 用户明确要求）：开头**只写一段 3–4 个方面**的摘要；**不要在段落里写内部过程**（累计多少提交、哪个版本漏发、门禁/断言数从多少涨到多少）；细节归 `docs/changelog.md`。**规则写在手册里了，我仍然没读就动笔**——发版时只看了上一版的标题结构，没读 §5。这条比规则本身更值得记：**手册里有规则 ≠ 下次会读到它**。

**我这一版具体错在哪**（对照 §5 逐条）：

| 我写的 | 属于 | 为什么不该进 Release 正文 |
|---|---|---|
| 「门禁 **54/54**、零 token 回归 **455**」 | 内部计数 | §5 明文：门禁/断言数属维护者细账 |
| 「第一次直查是 404……坑 73 那个窗口」 | 流水线过程 | 用户不需要知道 registry 可见性延迟 |
| 「陷阱 115」「陷阱 107」 | 内部编号 | 编号对用户无意义，且会腐烂 |
| 「(Zhang et al., arXiv:2605.12978 Table 5)」 | 论证 | 摘要里点出机制即可，出处归细账 |
| 「本批含 0.8.0 之后未提交的全部改动（56 项）」 | 版本交代 | **第一次返工（0.7.8）就是被这句否掉的** |

**修正**：按 §5 重写 0.8.1 段落——一段摘要（四个方面）+ `Added`/`Changed`/`Fixed`/`Docs` 各条一句"改了什么、你为什么在意"，**只留一条给维护者的反向提醒**（不要把 dsh 版本范围收紧成 `>=0.2.0`，否则插件被静默跳过）。段落 **2640 → 2097 字符**、条目 15 → 12。

**归档与"不漂移"**：线上 Release `0.8.1` 的正文是打 tag 时抽走的**旧版**（含上面那些内部细节），**已发布的 Release 正文不会自动更新**。按 0.7.8 的先例存了 [`docs/archive/release-notes-0.8.1.md`](archive/release-notes-0.8.1.md)；该文件**由脚本从 `CHANGELOG.md` 抽取生成、不手工转录**（我第一次手抄时链接就少了一层 `../`），并核验过"CHANGELOG 的该段逐字包含在归档里"。

**下次怎么防**：发版前**先读 `docs/release.md` §5**，并把摘要当"给用户看的十秒版"来写——凡是要写数字、编号、流水线状态的地方，问一句"这条对用户意味着什么"，答不上来就删。

## 2026-10-01 · 固化改成显式动作（用户拍板；文献处方）**已实现**

**用户的话**：「只加个提示会不会太单薄了，文献又指出如何改善吗」。**问得对**——`［…·不宜当结论］` 那个前缀本质是 P2 那一档（"用记忆时降级引用"），而文献里真正的大头在**写路径**。

**文献给的是什么（引原文，不是我的转述）**：Zhang et al.（arXiv:2605.12978）Table 5 的组件剥离，准确率逐档：**默认就地改写 43.2 → append-only 且旧库可见 50.0 → 加剪枝不去就地编辑 64.0 → append-only 且旧库隐藏 70.0 → 原始轨迹 76.6**。两条直接结论：① **"就地重写旧条目"是单项最伤**；② **"旧抽象在写/用时可见 vs 隐藏"是同一批里最大的一跳**。它的处方（§5）是「episodic 与 schema 两个角色不要塌进同一条重写回路；**abstraction 应 opt-in 且被证据设闸，而不是每次交互后触发**」。卡片里的映射（`literature/cards/zhangUsefulMemoriesBecome2026.md:35`）写得很直接：*"与 P2 互补：P2 管'用记忆时降级引用'，隔离管'写记忆时不受旧抽象影响'"*，并且*"对 P5「单源老化降权」的修正：Zhang 的处方是'原始证据优先'，**不是**'给旧抽象打低权重'"*。

**查档发现的病灶比预想更具体**：写入**其实已经被门控**——`capture-policy.md` 默认 `idea=ask / fact=ask / preference=ask`（要同意），只有 `structure=auto`，而且捕获提问有「**每轮最多一次**」纪律。**但 `vault-AGENTS.md` §2 的"每轮收尾按需三写"是另一套、且没有闸门** ⇒ 「每轮自动固化」不是协议允许的，而是**模型自愿多做的**——恰好落在文献点名最伤的那一格上。

**做法**（两处，缺一不可）：

1. **注入文本**（`math-memory.mjs` 的捕获策略段）：新增一条明确规则——**没有用户同意，不要把本轮内容固化成 records/topics/templates/strategy 的卡或行**；默认执行方式＝**先问**（与既有捕获提问**合并成一次，因此不增加弹窗次数**）；例外只有两个：① 用户当场明确要求记录/整理，② 捕获档位/profile 给过长期授权。并写明 **「没写」不是失败**（整场对话原文由确定性会话捕获进 episodes，跳过固化不丢信息）。
2. **vault 协议模板**（`dsh/templates/vault-AGENTS.md` §2）：同一规则，给新安装的库。

**为什么必须两处**：vault 里那份 `AGENTS.md` 是**安装时的副本**——老 vault 不重装就吃不到新协议，而这条规则管的是**每轮**行为。所以注入侧是主路径，模板侧管新库。**两处由断言钉住**（`test-memory.mjs` 的 `consolidation gate:` 三条），改一处忘另一处会红。

**验证**：断言 **452 → 455**（3 条）。**变异验证 2 条**：删掉注入侧那条 ⇒ **2 红**；只改模板侧 ⇒ **1 红**。恢复后 455/455。

**证据边界（不声称的）**：① 该实验全部在**程序化 agent benchmark** 上（记忆是 LLM 自写的 lesson bank），**没有**测过"人类笔记 + AI 补全"的混合库 ⇒ 可迁移的是**机制**，**不能**换算成你这篇笔记能降多少；② 这条闸门只约束**模型写入行为**（由提示词执行，**不**由确定性层强制），所以它是"降低频率"，不是"禁止"；③ 我**没有**做 A/B 实测（要打真实 API、花钱，需用户点头）——这正是文献的 Table 5 形态，也是唯一能给出真实数字的路。

## 2026-10-01 · 混写笔记：AI 补全段落可见（N-a，**已实现**）

**用户的问题**（2026-10-01 原话）：「如果有一些笔记是 AI 和用户混写的呢，比如 AI 在某篇用户笔记中补全了一些内容，它其实也类似于脏记忆，这个该怎么解决」。

**查档结论：协议早就要求标，真实库也确实在标，但系统三处没接上。**

- 协议要求：`dsh/templates/vault-AGENTS.md` §3 第 2 条「补细节：补证明/例子/定义，标注 `<!-- AI 补全 -->`」——**这条从 0.x 就在**。
- 真实库实测（只读扫描）：`统计学/方法论/数据压缩.md` 里确实有 `> <!-- AI 补全 -->`，另有笔记在正文里自报"其中两处……已单独标注为**待核对**"。⇒ **标记习惯是存在的，缺的是消费者。**
- 三处断裂：
  1. `scanNoteHygiene` 的 gap 正则只数 `待补|待核对|待证明|TODO|待完成`（`math-memory.mjs`）——**不含 AI 标记**，所以标了也不进报告；
  2. `note_recall` 把 AI 补全段落与用户原文**同权返回**，结果行里没有任何提示；
  3. 该标记只在 `scanNoteClaims`（"定理索引写已证、载体自己承认 AI 补全"）那一条**很窄**的路上被消费过。

**为什么文件级的 `origin`（C7）救不了它**：C7 的字段描述**整张卡**是谁写的，而这里是**同一篇笔记里逐段混写**——一个 frontmatter 字段表达不了"第 3 段是 AI 补的、第 5 段是我写的"。按段归属**无法自动判定**（让模型判"哪段像 AI 写的"是语义判断，撞"插件不调模型"红线，而且会误报），所以**唯一出路是把已有标记接进系统**。

**做法**（纯增量、不动排序）：

- `scanNoteHygiene` 新增 `aiMarked` / `aiMarkedTotal`，与 `noteGaps` **分开报**：未闭合是"待做的活"，AI 补全是"不是你说的话"，动作不同，合在一起会让后者消失在"TODO 计数"里。
- 标记识别用**一条**交替正则（注释式在前）⇒ 字面 `<!-- AI 补全 -->` **只计一次**；裸写 `AI 补全`（体检既有的标记词表）仍认得。
- `buildRecallDoc` 给 note 记 `aiCompletions`；`note_recall` 把 `［含 N 处 AI 补全·非用户原话］` **前缀到 snippet**。
  - **为什么前缀到 snippet 而不是加字段**：match 项在 output schema 里是 `additionalProperties: false`，加字段会被 dsh 严格校验拒绝并**打死整次工具调用**——2026-09-14 已经这样挂过一次（`hook`/`boundary` 那次）。这与既有"归档"标签用的是同一条通道、同一个理由。
  - **为什么放 snippet 不放元数据行**：标记的含义是"**这段文字**里有不是用户写的部分"，读者看的就是 snippet。
- 体检清单给一条**带引用规则**的发现（"标记覆盖的段落不是用户本人写的……不得当作用户原话或已核实结论"），人类摘要给一条讲清"你复核后可以删标记，删了就等于认可"。
- `vault-AGENTS.md` §3 把标记从一行注释扩成读写纪律：**一段一个标记、放在段落之前**；读到标记覆盖的段落按"笔记里的说法"引用；用户删标记＝认可，**模型不得替用户删**。

**刻意不做**：**不检测"未标记的补全"**。那是语义判断（红线）、且必然误报；漏标的责任放在协议上（"漏标就等于把 AI 写的话伪装成用户原话"）。

**验证**：断言 **440 → 450**（10 条，含成对否定性断言：混写笔记有计数 / 全自写笔记**不报**；snippet 有前缀 / 干净笔记**没有**前缀；并断言 match 项**没有**多出未声明字段——正是 2026-09-14 的失败形态）。

**遵守 `agent-experience` skill 的一处自我修正**：第一版把"这个前缀是什么意思"同时写进了 snippet 与工具描述（**同一个事实说两遍**），并把标记语法（**实现细节**）写进了模型可见的工具描述。已改成：结果里只出现前缀本身，工具描述只说行为一句，**规则与语法写在 vault 协议侧**。

### 追加：临时标记 `［…·不宜当结论］`（2026-10-01，用户指出真实症状后）

用户在 N-a 之后纠正了我对"干扰"的理解：**不是排序错，是"回复被那篇笔记同化、每次都差不多"**。这条纠正把病因从检索层搬到了**模型行为**层，而且它是对的——`note-interference-probe`（新增只读探针）实测：

- 那篇 61,341 字符的笔记在 **5/5 相关查询**里 rank 1–2（最高 0.93）；
- **0/5 无关查询**侵入 top-8（Borel-Cantelli / Wasserstein / 矩阵打洞 / 不动点 / 数学归纳法）。

⇒ **排序是准的**。真正的机制是 **experience-following**：高分命中被当成结论复述。而仓库里早就有这条失效形态的名字（`note_recall` 描述里的 "fixation trap"）与针对**卡片层**的防御（`inbox/` 带「待打磨」、记录层当已沉淀）——**用户自己的笔记两边都不占**。

**做法**：`buildRecallDoc` 给 note 另外记 `openMarkers`（`待核对/待补/待证明/存疑`），与 `aiCompletions` **合并成一个** snippet 前缀 `［AI 补全 ×11·待核对 ×14·不宜当结论］`；工具描述补一句行为（见到该前缀 ⇒ 重新推导而不是复述，且不得说成用户原话）。

**为什么合并**：两个计数给同一句裁决，两个前缀会在 snippet 窗口里收两次费——第一版 58 字符的长前缀吃掉约 19% 窗口。

**实测（真实库那篇笔记）**：`aiCompletions=11`、`openMarkers=14`，前缀出现在**每一次**取回它的结果里。**它正文第 6 行自己写着的"不是我的原稿、两处待核对"，过去永远不进检索语料**（passage 只取正文前 1500 字符），现在在检索那一刻就被看到。

**不声称的**：这只降低"被复述为结论"的概率；模型行为不由确定性层保证。要根治仍需把"讨论存档"与"可引用的知识"分开——那篇的本质是**逐次追加型活文档**（`§3.6/§3.7/§2.7/§1.6/§2.1.1` 全是过去讨论的存档，标题里就写着"增补/附/错在哪"）。**我没有动用户的笔记**。

## 2026-10-01 · 脏记忆：来源（`origin`）+ 互证判据收紧（C7/C8，**已实现**）

**这一批来自第七批文献**（跨论文评估 [`../literature/notes/memory-fidelity-papers-2026-10-01.md`](../literature/notes/memory-fidelity-papers-2026-10-01.md)，
决策 [`pending-decisions-2026-09-26.md`](pending-decisions-2026-09-26.md) §3.1 的 **C7=A / C8=A**，用户 2026-10-01 拍板）。
**范围是"只加字段 + 收紧一处判据"**：不排序、不权限、不改注入体积——文献 §8 的顺序 1+2。

### 一、`origin`：谁写的，与"验过没有"分开记（C7/N1）

**缺口**：`hook.verified` 回答的是「验过没有」，而「**这话是谁说的**」根本没被记录。Louck（arXiv:2606.24322）
机检证明"以内容、或以内容可导出的血缘边为判决依据的信任信号可被洗白"（T1），要求"写入时绑来源"（T3）；
我们的 `verified` 是**标签**——任何人（含模型）都能打，所以它从来不是 T1 要的那个"来源"。

**做法**（与 `verified`/`verified_by`/`unjustifiedUpgrade` 同一形状：**承诺 + 唯一写入者 + 检测者**，即 `handoff.md:249` 记的范本）：

- 卡片 frontmatter **顶格** `origin: agent|user|imported`；**缺席＝来源未知**（老卡不静默降级）。
- **唯一写入者是每日体检**（`auditMaintainOrigin`，默认开）；模型不可写。
- **凭据**：`.deepseek/cache/card-origin.jsonl`，只追加、只有体检写，每行 `{ v, rel, firstSeen, origin, evidence, updated }`。
  `firstSeen` 是**宿主自己第一次见到这张卡的日期**——内容可以编，日期不行；这就是"绑定"的那一半。
- **检测者**：`structural.unauthorizedOrigin`（照 `unjustifiedUpgrade`：**只报不改**）。`origin: user` **永远**进这一列——
  本地 vault 是纯文本、无认证通道，Louck 的前提 A1 在这里只能退化为"通道推断"（该文献 §5.2 自己写明），
  所以"这是用户原话"**无法被证实**，只能由用户本人确认。
- **取值来源**：`AUDIT_CARD_DIRS` 扫的三层按协议保留给 agent ⇒ 路径判定只会得出 `agent`；`user`/`imported` **不会被路径判出**。
  这是刻意的：本库没有任何通道能区分"剪藏的文章"与"用户自己的散文"，硬猜就是 T1 点名的"用内容派生可信度"。
- **幂等**：值与原记录一致时不更新 `firstSeen`、不改 `updated`。第一版无条件写 `today`，于是**每天都会重写一遍**
  `updated`——把"这张卡的内容变过没有"这个信息抹掉（凭据就废了）。这条由新测例推出（见下）。

**为什么不做排序**：C7=A 明确"只显示不排序"。动排序要过 `engine-probe` 的门槛（`retrieval-v3.md:229`），
而加字段是纯增量——先把"谁说的"记下来，才谈得上按它调权。

**边界（不要过度声称）**：`origin` 只覆盖**体检扫得到的层**（即 AI 自己写的卡）。用户手写的笔记不在 `AUDIT_CARD_DIRS` 里，
所以系统**不给用户的笔记盖来源章**——"你的笔记"这一侧仍然只靠层来区分。

### 二、`cross-referenced` 判据收紧：共享上游不算第二票（C8/N4）

**缺口**：`findCorroboration` 此前只问"别处有没有出现同一个 pattern"。Louck 的 L-c「制造共证」与 Dash 的
Salience（**重复 ≥3 次被当成重要性**）说明"重复出现"是**可以被制造**的信号：把同一次对话的结论抄进两份文档，
就能从零铸出 `cross-referenced`。既有文 §5 曾把它算作"系统自己能降噪"，**本条改口**。

**做法**：匹配到的文档若与本卡**共用同一个 `source`/`depends_on` 出处** ⇒ **同一来源的复述**，**不升级**，
进 `sections.corroborationRepetitions`（"相关重复、不计票"）+ 人类摘要一行。独立性用**候选文档自己声明的链接**观测
（"卡链到了它"是这对匹配成立的原因，不能当独立性证据）；而**一份被污染的文档不否决后面那份独立文档**。

**实现时被自己的测例抓到的两个真缺陷**（都属于"守卫看不见自己的输入"这一族）：

1. **同源集合在 `depends_on` 上是瞎的**——`extractLinks` 是 `buildAuditReport` 里的闭包，而喂给 `findCorroboration`
   的访问器只读 `source`/`related`。已提为**模块级**函数、两处共用同一提取，`depends_on` 一并纳入。
2. **候选文档的出处根本没被读**——证据池条目是 `{ rel, text }`，所以 `other.source` 永远是 `""` ⇒ 新判据
   **结构上不可能**发现同源，却能"通过自己的测试"。已补 `provenanceOfDocument`。
   另有第三个：`structural` 对象在来源 pass **之后**才初始化，于是 `originBlocked` 收集的越权声明被丢进另一个数组，
   `counts.originUnauthorized` 恒为 0——现在 `structural.unauthorizedOrigin` 直接引用那个数组。

**不声称的**：两个**没有**共享链接的文档被当作独立，这是**推断不是证明**（vault 没有认证通道，A1 不成立）。

### 三、验证与覆盖

- `node scripts/test-memory.mjs` **440/440**（427 → 440：来源 8 条 + 互证 5 条）。
- 断言选择：`C8` 组含**否定性断言**（同源不升级 + 独立来源仍升级，两条成对，防"把判据调死"）；
  `C7` 组含**幂等断言**（第二遍不重写卡、不改台账）与 **`maintainOrigin:false` 不写**的配置可达性断言（陷阱 80 的同形）。
- **变异验证**（人工确认，做完即恢复；`math-memory.mjs` 与变异前**逐字节相同**）：
  1. **M-C8**：让 `findCorroboration` 在发现共享上游时**照样**返回独立来源（＝回到 2026-10-01 之前的行为）⇒ C8 组 **4 条红**
     （同源卡被升成 `cross-referenced`）——这条判据确实在管那次升级。
  2. **M-origin-idempotence**：把台账的 `settled` 判定改成恒 `false`（＝每轮都重记一遍）⇒ **2 条红**，
     且输出直接给出证据：`firstSeen` 从 `2026-10-04` 变成 `2026-10-05`（**每跑一次体检，凭据的日期就往后挪一天**）。
  - ⚠️ **这条变异第一次跑时是绿的**——当时的断言只检查"卡片没被重写"，而台账的抖动**看不见**（同一形态：断言没在测它声称的东西）。
     补上"第二遍之后台账逐字节不变"这条断言，变异才转红。**这就是先让变异证明断言有效的价值**：绿的那一次暴露的是断言太弱，不是代码对。
- 文档计数锚点（`check-doc-consistency`）与生成物（`check: main.js bundle freshness`）已随之更新。

### 四、明确不做（本批）

- **不动排序**：`origin` 不进 `hookPrior`（C7=A）。
- **不改注入措辞**：注入层仍按原样；文献 §8 顺序 3/4（固化输入隔离 A/B、诊断基线）与顺序 5（"每轮固化"设闸 = P4/D1-A）
  **仍未拍板**，`pending-decisions-2026-09-26.md` §3.1 保持"待用户决定"。

## 2026-10-01 · dsh 0.2.0-rc.2 适配：审计无破坏 + 三处收口（**已实现**）

**口径先说清**：上一轮（0.1.7）是"插件在宿主上是坏的"（新建会话直接失败）。**本轮没有找到任何破坏**——
逐接口核对下来，插件调用的每个宿主面都还在、签名未变，profile 的 5 条 patch 行 id 全部仍命中
（`dsh --profile notes-assistant --dump-config` = **exit 0、1377 行、零 `not found` 警告**），
依赖面**只增不减**（0.1.7-rc.2 → 0.2.0-rc.2 只多了 `@deepseek-ai/dsh-experimental-schedule-bundle`，**没有任何包被移除**，
而插件对 dsh 的 schedule 服务零依赖——它的"提醒"是注入文本 + memo frontmatter 的 `last_reminded` 自述式，
`math-memory.mjs:3995-4000`/`:4076`）。变更面也窄：npm 上 `0.1.7-rc.2 → 0.2.0-rc.1 → 0.2.0-rc.2`，
**中间没有 alpha/rc.3**，所以口径就是那两份 release notes；其中与本项目有交点的只有 3 条（兼容提示文案、
配置保存更快、pi-ai 0.87.1 移旧模型 ID），逐条判"不改"。完整逐接口表见
[`dsh-0.2.0-adaptation.md`](dsh-0.2.0-adaptation.md)。

⇒ **所以本轮的价值不在"迁移"，而在"把以为验证过、其实跳过了的那条补成真验证"**，外加两处契约/静默失效收口。

### 一、工具 schema 的动态校验此前是**假的绿**（陷阱 110）

两个套件（`test-tool-schemas.mjs` ②、`test-tool-shape.mjs` ②b）里**唯一**调用 dsh 校验器的断言，
都 gate 在同一个硬编码路径上：`<DSH_HOME>/profiles/node_modules/@deepseek-ai/dsh-tools/lib/index.js`。
**本机实测三种形态**：`~/.dsh/profiles/node_modules/…` **False**、`…/profiles/notes-assistant/node_modules/…` **False**、
`%APPDATA%\npm\node_modules\@deepseek-ai\dsh\node_modules\@deepseek-ai\dsh-tools\lib\index.js` **True**
（`npm i -g` 装的 dsh 把内置包放在**全局安装内部**）。⇒ 断言**整块跳过**，而门禁汇总仍打 `9/9`。

**为什么这条在本轮特别要命**：`output.schema` 还能过**宿主自带的**校验器，正是"宿主升级后工具契约仍然成立"的
**唯一动态证据**。一个会静默跳过的检查**无法为 0.2.0-rc.2 作证**——它是 `AGENTS.md` §4 里那种
"绿覆盖的断言比它看起来少"的形态，与坑 98 同族。

**做法**：新增**一个共享解析器** `scripts/lib/dsh-tools-validator.mjs`（两个套件都用它，不写第二份清单）：
候选顺序 = `DSH_TOOLS_PATH` → `$DSH_HOME/profiles/node_modules` → 三个 profile 各自的 `node_modules`
→ **npm 全局安装内部** → `./node_modules`；找不到返回 `null`，调用方**大声 SKIP 并打印试过的路径**。
新变量已登记进 `docs/env-vars.md`（那条守卫双向：代码读了没写下来也红——本次实测确实先红了一次）。

**修后实测**：`test-tool-schemas` **22/22**、`test-tool-shape` **11/11**（修前各 `9/9` 且动态块整块跳过）；
即 4 个工具的 `output.schema` / 9 条代表性 fixture 对 **0.2.0-rc.2 自带**的校验器**零违规**，
反向证明（给 matches 加未声明字段必须被判违规）也是拿那个校验器跑的。

### 二、posture 契约拆分：安装器私有 vs 共享（陷阱 108）

**缺陷**：安装清单给**每一个** posture 文件记 sha256 并当硬校验（"第三份完整性基线"）。
其中 `cordis.patch.yml` 被同一个安装器在 650 行之外定义为"用户的层、永不重写"（`ensurePosture` 注释），
而 **dsh 自己的设置面板按设计就重写它**：`@deepseek-ai/dsh-config-editor` 把整份文件重新序列化后追加自己那一行
（`documentPath === profileContext.patchPath`，`:23-26`；`document.add(...)`，`:105-109`；`writeFileAtomic`，`:123`）。
**逐字节复现**（用 dsh 自己的 `yaml` 包）：安装器写的 `3738 B` → 重序列化 `3749 B`（只有 2 行长 `!!js`
标量被折成 4 行，YAML 默认 80 列）+ 追加 `774 B` 的 3 行 —— **不是人手编辑能产生的形态**。
本机记录 `733715c9…`、现存 `69ea710a…`，13 个文件里**只此一个**不符。

⇒ **门禁把"按插件自己的指示去 `cordis.patch.yml` 改配置"判成了故障，而且永久**：
插件自己在 `notes-assistant.patch.yml:1-4` 就写着 *"user edits belong in `cordis.patch.yml`"*。
**它不是 0.2.0 引入的**：该文件 mtime `2026-09-28 15:26`（早于 rc.2 发布），0.1.7 上同样会红；
且 `dsh --dump-config` 在 0.2.0-rc.2 上实测**只重写 `cordis.yml`**（字节相同、mtime 每次变）、
**完全不碰 `cordis.patch.yml`**。

**判据**（写进契约）：**谁还会写这个文件**，而不是"谁创建了它"。
`dsh/preset/profile-contract.mjs` 的新 `POSTURE_SHARED_FILES` 逐条带实测到的第二写入方：

| 文件 | 第二写入方 | 处置 |
|---|---|---|
| `package.json` | dsh 的插件管理器（`dsh plugin add` 写 bundles/dependencies） | 共享：不冻结、不删 |
| `cordis.yml` | dsh **每次**组合 profile 都重写成 `[]`（`--dump-config` 就会写） | 共享：不冻结、不删 |
| `cordis.patch.yml` | 用户（按设计）+ dsh-config-editor | 共享：不冻结、不删 |
| 模块 `.mjs` / `notes-assistant.patch.yml` / `pnpm-workspace.yaml` | 目前只有我们 | **继续硬基线** |

**做法**：`postureDigests()` 跳过共享文件；`verifyPostureDigests()` 新增 `shared` 桶（**不是** drifted）；
**卸载时共享文件无条件保留**（旧的"仅在漂移时保留"会在**未改动**时把它们删掉——那正是 2026-09-26
那次丢配置的同一类）；旧清单里记了共享文件摘要的条目**重新归类**而非报 drift ⇒ **不用重装即转绿**。
Obsidian 那半个（模板 `postureDigestsOf`）不能 import，过滤来自构建期注入的契约。

**门禁**：`check-profile-contract.mjs` 新增 `PINNED-7`（此前**两个写入方没有任何守卫比对**）——
它把模板那个函数**从 `main.js` 里取出来真求值**，拿同一份临时 profile 与 CLI 实现逐文件比对摘要，
不比对源码文本（那只能钉住写法）。`test-installer` 相应重写：硬基线只数安装器私有文件、
自变异受害者由 `cordis.patch.yml` 换成 `hook-frontmatter.mjs`（否则那条断言在拆分后**变成不可能失败**，
正是坑 68/81 的形状），并新增"共享文件在**未改动**时也必须活过卸载"的夹具。
**变异验证 3 条**（均实测报红 + 恢复后字节级一致）：CLI 侧漏过滤 ⇒ `PINNED-7b/7c` 红
（`bootstrap=10 cli=13`）；模板侧漏过滤（重建 `main.js` 后）⇒ 同样红（`bootstrap=13 cli=10`）；
卸载丢掉共享跳过 ⇒ "kept 0/3" 红。**结果**：`test: agent preset mounts` 由 **23/24 → 24/24**，
且**没有碰用户真实的 profile**（`$DSH_HOME/profiles/notes-assistant` 一字节未改）。

### 三、已死的 `agent-presets` 行不再静默丢失默认 preset（陷阱 108 同族，但独立）

0.2.0 里 `- id: agent-presets` **全库零命中**（逐包 grep），`includeUserRoot` 同样。
而 patch 行的 id 匹配不到任何行时 dsh **只 warn 并跳过** ⇒ 老版本插件装过的 profile 会静默失去
"默认 preset = notes-assistant"。`ensurePresetDeclaration()` 只认自己那段 `BEGIN/END` 块，**不会**迁移它。

**做法**：新增 `migrateRetiredPresetRow()` 并在 `ensurePresetDeclaration()` 里调用。判据刻意收窄（它改的是用户文件）：
只认**顶层**序列项、id **恰好** `agent-presets`（`agent-presets-*` 不碰）；丢掉 `includeUserRoot`；
其余内容与**行尾**逐字节保留；**幂等**。
**门禁**：`test-installer` 新增 9 条，含**调用点**两条（覆盖"有/没有生成块"两个分支）——
只测 helper 的话，未来重构把调用删掉仍会全绿。**变异验证**：把调用换成 `const migrated = false;` ⇒ 两条调用点断言红。

**踩到的自己的坑（记为陷阱 111）**：第一版用 `/…(\r?\n)?$/` 去匹配**仍带 `\n` 的行**。
JS 里 `$` 在**没有 `m` 标志**时也会匹配"尾随换行之前"的位置 ⇒ `(\r?\n)?` 组可以不被消费，
`replace` 于是**悄悄吞掉行尾**。实测症状：断言 detail 打印 `renamed`（函数确实改了文件），
但行数从 14 变 12（**该少 1 行却少了 2 行**）。修法：**在剥掉终止符的行体上匹配**。

### 四、宿主新增风险（记录，不改）

1. **`$DSH_HOME/cordis.patch.yml`（home 层）在 0.2.0 里压过 profile 自己的层**（陷阱 109）。
   本机 home 层只有一条 `- insert:` 的 `pretooluse-guard` 行，**当前无冲突**；但若用户在 home 层写与插件同 id 的
   `permission`/`approval`/`sandbox-policy`/`fs-sandbox` 行，那些行会被**静默覆盖**。属产品决策，已记 §7。
2. **配置编辑器现在会拒绝**保存被 home patch 覆盖的行（`dsh-config-editor/lib/index.js:122`）——
   它**堵住了**上一轮列的 C1（把 Obsidian 开关搬到插件 `Config`），C1 本就未拍板，现在多一条反对理由。
3. **`dsh-base` 的 approval 默认值反了**（`:248` 是 `danger-full-access ? 'never' : 'ask'`，插件的 profile 层给的是相反映射）。
   插件层赢，且启动检查（`dsh-permission-presets/lib/index.js:178-181`）目前由 `defaultPreset: math-memory-locked` 保证通过；
   **改安全配置不属于"顺手做"**，只记录：若哪天去掉 `defaultPreset`，这条会红。
4. **版本范围不许"顺手整理"**（陷阱 112）：`>=0.2.0` / `^0.2.0` 在 **prerelease** 运行时上**不匹配**，
   dsh 会把 bundle 层**静默跳过**（**exit 0**，只有一行 stderr）。隔离 `DSH_HOME` 实测：
   `>=0.2.0` ✗、`^0.2.0` ✗、`>=0.2.0-rc.2` ✓、`>=0.1.7-rc.2` ✓；**不声明 `peerDependencies` 整个 key ⇒ 完全不检查**。
   另记：兼容门禁的失败信号是 **stderr + 组合结果被掏空**，**不是**非零退出（只有 `--dump-config-schema` 会 exit 1），
   且真实启动时还有**第二道更严的按行门禁**（`dsh: disabling profile plugin row …`）——`--dump-config` 看不到它。

### 五、版本声明与"明确不改"

**用户拍板**：版本下限**保持 `>=0.1.7-rc.2`**（`dsh.engines.dsh` 与 `peerDependencies` 两处一致，
由 `check-version-consistency.mjs` 钉住），在两个 README 的宿主要求行后**写明"0.2.0-rc.2 已实测"**。
理由：0.2.0-rc.2 上没发现破坏 ⇒ 收紧下限会把还能用的 0.1.7-rc.2 用户挡在门外。
README 的宿主要求**锚在 `package.json` 的 peer 范围上**（`check-doc-consistency.mjs:148-169`，派生而非字面量），
所以改范围必须同时改 README；`check-readme-pair.mjs --write` 已重录。

**明确不改**（防止过度适配）：`ctx.fs.readText` **没有被 `readBytes` 取代**——两者在
`dsh-fs/lib/types/index.d.ts:162` 与 `:183` 区段**并列声明**（上一轮列为【待取证】，本轮确证）；
`session.log` 仍是真实运行时字段（`dsh-session/lib/index.js:1249`），`.messages` 不存在（原有的良性 fallback）；
`snapshotEvents`/`eventAt`/`ownEvents` 仍未使用；`!!js` patch 方言未变（且 0.2.0 **没有** `remove:` 操作，插件不用它）；
会话仍是 V4（本机 26/26 `session.v4.jsonl.zstd`）。

### 六、同批：lemmalog 评估 —— **不引入**

`JordyZomer/lemmalog` 是真实的（Rust、MIT、326 stars、双时态 Datalog、半朴素增量、`why()` 证明树、MCP 服务），
但它是 **fit failure 而非质量问题**：四个彼此独立的阻断项（要新增一层记忆 / 打破"vault = 唯一持久化、纯 Markdown" /
三条安装通道没有一条能交付 `cargo build` 产物 / 主用法是 MCP 而 preset 刻意不挂那个面），
每条在本仓库都有**书面决定**。它许诺的两个好处也已被覆盖或**有意拒绝**
（传递式级联 `design.md:130` 拒绝；来源链已设计为纯 JS 的 V0–V9 计划；图检索实测 **flat > graph**）。
详见 [`lemmalog-assessment-2026-10-01.md`](lemmalog-assessment-2026-10-01.md)。**决策已登记进 `handoff.md` §5。**

### 七、本轮**不属于**本轮的一条红（分类而非"修"）

`check: doc constants` 曾报 `docs/literature.md claims 30 papers, but literature/.raw holds 34 directories`。
取证：`literature/.raw` 下多了 4 个目录（mtime `2026-10-01 13:22`），卡片/研读笔记/`index.md`/`.index.json`/`library.bib`
都已生成 ⇒ **是另一次文献导入的产物**，与本插件、与 0.2.0 无关；而该文件的计数是一串相互关联的数字（30/27/26），
只改一个会更糊涂。**按 `AGENTS.md` §4 的纪律不去改断言掩盖**。⇒ 随后该次导入的负责人**自己**把
`docs/literature.md` 更新成 34/31，门禁自行转绿。**这正是"先分类再动手"该有的结果。**


## 2026-09-27 · `--force` 不再覆写 profile 的 `package.json`：**已实现**（同类最后一处）

**这是陷阱 103 那一类的第二处，也是最后一处**：`<profile>/package.json` 是 profile 的清单，
`dsh.profile.bundles` 正是用户加 bundle 的地方，`repairProfileManifest` 的注释早就把它称作
"the one file a user may have edited by hand" 并为它守住了 `--dry-run`，卸载路径也守住"手改过的文件不删"。
但三处调用点（`nativeInstall` / `tryBundleInstall` / `directInstallProfile`）把
`firstRun || options.force` 当 `copyFile` 的 overwrite 标志传给它 ⇒ **`install --force` 整份替换**。

**实测**（构造一个用户改过的 profile，跑 `install --direct --flat --force`）：
`dsh.profile.bundles` 里用户加的 `user-custom-bundle`、`dependencies` 的 `some-user-plugin`、`scripts`、
一个自定义顶层键**全部消失**（`371 → 304` 字符）；`name` 还变成了脚手架里写死的
`dsh-profile-notes-assistant`——往 `web` 装也自称是 notes-assistant 那个 profile。

**关键实测（这是修复安全的依据，也值得记住方法）**：模板拷贝对**已有** profile 是**多余**的。
在"今天本来就会跳过拷贝"的那条路径上（已有 profile、不加 `--force`、走**真** bundle 通道 + pnpm）实测：
`dsh-math-memory` 照样被注册进 `dsh.profile.bundles`，用户那条 `user-custom-bundle` 也还在。
⇒ 去掉 `|| options.force` 只是让 `--force` 与**已经正确**的路径行为一致。

**做法**：新增 `ensureProfileManifest()`（与 `ensurePosture` 同形，导出供门禁直调）——**缺失才铺脚手架，
存在则保留并打 `[keep]`**；三处调用点共用它，其返回值天然就是原来的 `firstRun`（`pnpm-workspace.yaml`
等仍按"是否首次"来决定）。顺带修掉写死的 `name`：新建时按 `dsh-profile-<profile 目录名>` 推导，
与 `repairProfileManifest` 已有的规则一致（默认 profile 结果不变，实测 `web` 由
`dsh-profile-notes-assistant` 变为 `dsh-profile-web`）。`--help` 与文件头注释都写明 `--force` 不动这两个文件。

**门禁**：`test-installer` 新增 11 条——真 CLI `--force` 后用户四项**全在** / 仍自称自己 /
安装器自己的 client 依赖**仍被追加**（证明不是"什么都不写"）/ 出声 / 缺失时仍铺且 name 按目录推导 /
`--dry-run` 不写 / **源码里不许再出现 `package.json` 与 `options.force` 同行** /
三个调用点都走 `ensureProfileManifest`。
**变异验证**：还原成原始形态（去掉 keep-guard **且**标志位改回 `options.force`）⇒ **3 条红**
（两条数据丢失 + 一条结构性）。⚠️ **只**去掉 keep-guard 是**测不出来**的——真正防住的是
`copyFile(..., false)` 这个标志位（与陷阱 103 记的同一条教训，这里第二次撞到）。

**这一类到此为止**：`install.mjs` 里仅存的 `options.force` 文件写入就是这三处；其余
（`assertChannelOwnership`、卸载判定）都不碰用户文件。

## 2026-09-27 · 只在 Windows 成立的测试缝 / 报不出失败的报告：**已实现**（Ubuntu 连续三轮一条红）

**症状**：行尾那条修好之后，**Windows CI 转绿、Ubuntu 仍然红**，而且连续三轮都只有**一条**：
`[FAIL] S4 fallback: it SAYS it fell back, with the reason`，细节是
`[fallback] 本地包化未成功（dsh not found on PATH）⇒ 回落到平铺通道（--direct 形态）。`

**根因一（真缺陷）：测试缝排在了环境相关的提前返回之后。**
`tryBundleInstall` 先判 `result.error`，再判 `DSH_TEST_UNREGISTER_BUNDLE`。
而 `spawnSync("dsh", …, { shell: process.platform === "win32" })` 报"工具缺失"的**形态按平台不同**：
Linux 上 `shell:false` ⇒ 返回 `result.error`（ENOENT）；Windows 上 `shell:true` ⇒ cmd 起得来，只有退出码非零。
于是**在没有 `dsh` 的机器上，Linux 走 ENOENT 提前返回，永远到不了那条缝** ——
它本来要用变异证明"判定来自文件系统而不是退出码"，在 Linux 上**一次都没比过**；而断言又要求理由里出现
`DSH_TEST_UNREGISTER_BUNDLE|not registered`，于是 Linux 红、Windows 绿。
这正是 AGENTS.md §6 反复删掉的"空过"形状（**没有用例走到的分支，不算被测过**）。
**修复**：把 `const forcedUnregistered = …` 提到 spawn 之前，判据改成 `if (result.error && !forcedUnregistered)`。

**根因二（报告缺陷）：失败报告说不出是哪条失败。**
`run-gates.mjs` 失败时只打该门禁输出的**尾 25 行**，而这条红排在约 **470** 条通过断言之前 ⇒
本地与 CI 都只看到 `installer: 1 check(s) failed`；连 workflow 的 `::error::` 注解也救不了
（截断发生在 run-gates **内部**，`[FAIL]` 行从未到达 stdout）。**报告失败却报不出失败是什么，这才是缺陷。**
**修复**：run-gates 改为**先摘出所有 `[FAIL]` 行打印**（≤40 条，超出报数量），再打尾部；
workflow 的注解窗口 2500 → 6000 字符。这条改动让"下一轮 CI 说得出是哪条"成为可能——它也确是本次定位的关键。

**复现办法（本机就能做，不必等 Linux，值得记住）**：把三处
`shell: process.platform === "win32"` 全改成 `shell: false`（= 模拟 Linux 分支），
并把 `Roaming\npm` 从 `PATH` 去掉（= 模拟 CI 没有 `dsh`/`pnpm`）。实测：
**修复前 ⇒ 恰好 1 条红，细节字符串与 Ubuntu 注解逐字相同；修复后 ⇒ 全绿。**

**门禁**：`test-installer.mjs` 的 `S4 fallback: it SAYS it fell back, with the reason` 原样保留
（它是这次唯一冒出问题的那条断言，正是它把缝失效暴露出来的）；`run-gates` 的新报告路径用一条临时塞入的
必败断言自证过（打印出 `1 failing assertion line(s): [FAIL] DELIBERATE REPORTING PROBE | probe`），
随后 `git checkout` 还原、`git diff` 为空。

**纪律**：① 测试缝必须排在**任何**环境相关的提前返回之前；② 判据别依赖 `spawnSync` 的**形态**
（`error` vs `status`）——那是平台方言；③ 见 `docs/handoff.md` §4 陷阱 105。

## 2026-09-27 · 声明修复改为**行尾保真**：**已实现**（CI 红倒逼出来，且红是预存的）

**先分清归因**：这一条**不是**上一条修复引入的。把积压的 129 个提交推上去后 CI 红，但
① workflow 自己打印的失败尾部里，我新增的 11 条 `posture:` 断言**全部通过**；
② 唯一失败的是 `test: installer e2e` 里的 `no drift …\profiles\notes-assistant\cordis.patch.yml`；
③ 用 `git archive` 取出受版本控制的树（= CI 拿到的文件集合）后，在**父提交 `01d86b4`** 上**同样失败**。
——那 129 个提交从未进过 CI（上次 push 是 2026-09-18），红一直在，只是没被发布出来。

**根因**：`stripPresetDeclaration()` / `ensurePresetDeclaration()` **写死了 `"\n"`**。
仓库里 `dsh/profile/cordis.patch.yml` 的行尾是 **CRLF**（无 `.gitattributes`；实测 267 个受控文件在 blob 里都是 CRLF），
而本机工作副本里它恰是 **LF**。本机 `core.autocrlf=true` ⇒ **比较时两侧都被规范化**，于是工作副本字节不同而
`git status` 依然干净 —— **本地绿、CI 红的全部原因就在这一个字节差异上**。写死 `\n` 的后果是实测的：
`stripPresetDeclaration` 的空行折叠匹配不到 CRLF 连续空行，append 又把 LF 块接到 CRLF 文档上 ⇒
脚手架 `9849 → 9726` 字符、**行尾混用**（79 CRLF + 123 LF）。它同时也在**改写用户自己的配置文件**。

**做法**：新增 `lineEndingOf()`（探测该文件的主导行尾）与 `withLineEnding()`（把取自脚手架的块重新按目标行尾终止），
两处修复函数改为行尾保真；`strip` 的空行折叠改为 `(?:\r?\n){3,}`。**LF 文件下结果逐字节不变**
（`replace(/\s*$/, "") + eol + eol + block + eol` 在 LF 时等价于原来的 `replace(/\s*$/, "\n") + "\n" + block + "\n"`）。

**门禁**：`test-installer.mjs` 新增 6 条，**显式喂 CRLF 内容**（LF / CRLF 两组各 3 条：往返逐字节相同 / 结果不混行尾 /
重新追加块保持原行尾）。⚠️ 这一条是关键设计：**不能拿仓库自带的文件当夹具**——它会跟着 checkout 的行尾漂移，
而那正是本次撒谎的数据。顺带记下**复现 CI 的办法**：`git archive` 出受控树 + 复制 `node_modules` 后在其中跑套件
（本机 `git clone --local` 因硬链接失败不可用）。

**变异验证**：把 `lineEndingOf()` 改回写死 `"\n"` ⇒ **恰好 3 条 CRLF 断言红**（LF 三条仍绿），
报出的数字与事故现场一致（`9849 → 9726`、`crlf 202 → 79`）；恢复后 `test-installer` 全绿，
并在 **fresh CRLF 树**里复跑确认 `no drift …cordis.patch.yml` 转 `[ok]`。

**纪律（已写进 `docs/handoff.md` 陷阱 104）**：本地工作副本的行尾**不是**事实；生成/改写配置的函数不许写死行尾；
"本地绿、CI 红"优先怀疑**文件集合与字节**的差异，而不是代码逻辑。

## 2026-09-27 · 安装器不再覆写 profile 自己的 patch 层：**已实现**（真机数据丢失驱动）

**起因是一次真机事故，不是设计讨论**：用户让 agent 把本插件装进 3080 的 `web` profile，之后报
"自定义模型信息消失了"。排查确认**没有删库**（`~/.dsh` 顶层全天只有 `.credentials.yaml` 被原子改写，且内容与各份
备份逐字节相同），丢的是 **`web` profile 自己的 patch 层**里的自定义 provider 块。

**根因**：`<profile>/cordis.patch.yml` 是 dsh 给 **profile 自己的、用户可编辑的** patch 层，用户把
`llm-pi-ai` / `agent-default-model` 写在那里。`install.mjs` 有**四处**把
`!existsSync(target) || options.force` 当作 `copyFile` 的 overwrite 标志传给 `PROFILE_DIR/cordis.patch.yml`。
而 `--force` 的**本职是通道归属接管**（`assertChannelOwnership`：`if (owner.owner === channel || options.force) return null`），
与这个文件毫无关系 ⇒ **任何** `install --force` 都会整份替换它。

**实测（两处，同一天）**：`web` 的层 `988 B → 3738 B`（`15:13:18`，sha `D6E851341519 → 733715C9A519`），
用户的 `llm-pi-ai` 块随之消失；`notes-assistant` 的层 `11720 B → 3738 B`（其 `installedAt` = `14:27:45`）。
3738 这个数可**逐字节复现**：仓库 `dsh/profile/cordis.patch.yml`（11150 B）经 `stripPresetDeclaration()` 切掉
7411 B 的生成声明块即得，且与 `.install-manifest.json` 里记的 `postureDigests["cordis.patch.yml"]` 一致
——**安装器自己把这份文件登记为它的产物**。全程取证见兄弟工作区的
`.dsh-snapshots/PRESERVE-20260927-1513-overlay-clobber/INCIDENT-REPORT.md`。

**这条契约我们早就写下来了**，而且是**安装器自己种进那个文件的注释**
（`dsh/client-panel/install-into-profile.mjs`）："这一层是 profile 自己的 patch 层，**没有任何人会重写它**。
删掉本行即等于在面板里卸掉客户端半个。" 所以这不是设计分歧，是**自己违反自己写下的承诺**。

**做法**：新增 `ensurePosture(options, profileRoot)`（导出，便于门禁直接调），四处调用点
（`nativeInstall` / `tryBundleInstall` / `directInstallProfile` / `writePosture`）全部改走它：

- **缺失** ⇒ 铺脚手架（与旧行为一致，冷启动/首次安装不受影响）；
- **已存在** ⇒ **原样保留**，并打一行 `[keep] posture exists — preserving the user's own patch layer: …`
  （静默保留是这类问题下次继续潜伏的方式，所以必须出声）；
- 通道需要的声明增删**仍照旧**由 `stripPresetDeclaration` / `ensurePresetDeclaration` 精确完成
  ——这两个函数本来就只切/补标记块、保留用户自己的行，且各自已有断言。

`--force` 从此**只**是归属标志：`--help` 与文件头注释都写明了它不动这个文件。

**一个反直觉的实测细节（值得单独记）**：真正防住数据丢失的是 **`copyFile(..., false)` 这个标志位**，
不是那句 `if (existsSync) { return false }` 提前返回。变异验证时把提前返回去掉，文件**依然安全**
（只是不再出声，被"必须出声"那条断言逮住）；把标志位改回 `options.force` 才会真的丢数据。

**门禁**：`test-installer.mjs` 新增 11 条 —— helper 在 `--force` 下不改写 / 用户行逐字节不变 / 出声 /
**真 CLI 端到端**（`install --direct --flat --force --profile web`，用户块仍在**且**声明照旧补上）/
缺失时仍铺且与仓库源逐字节一致 / `--dry-run` 不写文件 / **源码里不许再出现 `cordis.patch.yml` 与 `options.force` 同行** /
四个调用点都走 `ensurePosture`。
**变异验证**（按 AGENTS.md §6 要求）：把 helper 还原成原始形态（`!existsSync(target) || options.force`
且去掉提前返回）⇒ **5 条红**，含两条数据丢失断言与 CLI 端到端；恢复后 `test-installer` 全绿、
`run-gates` **54/54**（本轮实测 120.4s，无 SKIP）。

**未做（别当成已解决）**：同一批 `copyFile` 对 **`package.json`** 也传了 `firstRun || options.force`（3 处）。
profile 的 `dsh.profile.bundles` 里可能有用户自己加的行，**属于同一类风险的候选**；本轮没查也没改，
已记进 `docs/handoff.md` §4 陷阱 103 的末条。

## 2026-09-26 · A′ S4 的 Obsidian 半个：**已实现**（并纠正上一轮"结构性不可行"的错判）

**先纠正我自己的错**：上一轮我写下"从 `main.js` 物化一个完整包**结构性不可行**"，理由是内嵌表以
basename 为键、且 `hook-frontmatter.mjs` / `engine-shared.mjs` 在 `dsh/host/` 与 `dsh/preset/` 下**同名不同文件**。
**这个结论是错的**，两处都错：
1. **同名不等于同内容冲突**：那两处 host 文件是**一行 re-export shim**，可以**生成**，根本不需要内嵌两份；
2. **代价我算错了**：真正缺失的只有 **9 个文件 / 24 KB**（`dsh/cordis.patch.yml`、`dsh/host/{index,channel-owner}.mjs`、
   `dsh/templates/config.md`、`icon.svg`、`locale/{en,zh}.json` + 两个生成的 shim），其余 7 个文件**本来就在内嵌表里**。
   我上一轮用"文件内容比对"判定缺失，但内嵌值是**双重转义**的，比较因而失败 —— 于是把已内嵌的文件也算成了缺失。

**做法**：`scripts/build-obsidian.mjs` 从**与 CLI 同一个函数** `localBundleSourceFiles()` 派生一份
**按包内相对路径**编键的两半计划（`payload` = 现有键装不下的；`fromPreset` = 复用现有 basename 键），
注入模板；模板用自己的一小段代码物化它（模板是 `new Function` 求值的 bundle，不能 `import`）。
**关键设计**：不重复内嵌。第一版把 16 个文件全塞进 payload ⇒ `main.js` **780 KB → 1.28 MB**；
改成两半后 **814 KB**（真正的成本只有那 24 KB）。

**接线序与 CLI 完全一致**：物化 → `dsh plugin add file:<abs>`（不联网）→ **按文件系统核验**（不看退出码）→
**最后**才翻转 `owner: npm` + `bundleSource: local`；失败 ⇒ 打印**具体原因**并回落平铺。另加
**回滚**（见下）。设置页按钮的回执会说明最终是哪条通道。

**本轮实测抓到的两个真 bug**（都不是猜测）：
1. **物化清单不能只用 import 闭包**：第一版让模板走 import 闭包，于是**没有任何模块 import 的 7 个文件**
   （首当其冲 `dsh/cordis.patch.yml`）被静默丢掉，`dsh plugin add` 直接报
   `failed to read overlay …/dsh/cordis.patch.yml: ENOENT` 并**整体回滚**。已改为**以计划为准**
   （`localBundleFiles()` 返回全部 16 个），import 闭包只留作门禁里的自检。**这一条是端到端跑真 dsh 才发现的** ——
   只检查 payload 内容的门禁会放过它。
2. **核验失败但登记成功 ⇒ 半迁移**：核验为假时若直接回落，包可能**已经**登记好了，于是 profile 处于
   "manifest 说 direct、`dsh.profile.bundles` 里有我们、而 overlay 已为它剥掉两行"的分裂状态。已加
   **回滚**：核验失败时执行一次 `dsh plugin --profile <id> remove dsh-math-memory`（best-effort），让 profile
   整体回到平铺通道。这条是**变异验证的副产物**：为了能确定性地测"核验"这一行，我加了测试缝
   `DSH_TEST_UNREGISTER_BUNDLE=1`，它恰好构造出上面那个状态。

**门禁与变异**：`check: plugin rebuilds a wiped $DSH_HOME` 从 22 条扩到 **40 条**，包含
① "计划必须含**没有模块 import** 的文件"（专门钉住 bug 1）、② 计划覆盖出厂 import 闭包、
③ 同名 basename 解析到 **host shim / preset 原文件各自**（不是同一个文件两次）、
④ **端到端**：真跑 `bootstrapDshConfig` + 真 `dsh plugin add`，断言 `bundles` 含本包、`owner=npm`+`bundleSource=local`、
16 个文件全部落盘、overlay 剥掉包提供的两行而**保留 client-panel 行**；⑤ 核验-失败路径的 4 条。
**变异验证**：
| 变异 | 结果 |
|---|---|
| 计划退回"只含 import 闭包" | **7 条红**（含真 `dsh plugin add` 失败、`owner=direct` 时仍报成功） |
| 核验退回 `exit code == 0` | **4 条红**（含 `manifest does NOT claim the npm channel \| npm`） |

**证据边界**：本轮跑的是**真 dsh + 真 pnpm**（本机），终态 `owner=npm` + `bundleSource=local`、`bundles` 含
`dsh-math-memory`、`node_modules/dsh-math-memory/package.json` 存在。**没有**验证"装完之后 dsh 能冷启动这个
profile"——那条由 `test: self-provisioned profile accepts a session` 负责（同一套物化模块，S2 实测 10/10）。


## 2026-09-26 · A′ 的 Obsidian 侧：**判定结构性不可行**，改为"诚实告知"（含根因实测）

**背景**：A′ 的 S4 只做完了 CLI 那一半。剩下的"让 Obsidian 侧栏那条安装路径也产出管理页可见的包"看起来只是
"把物化器也内嵌进去"，本轮去查了它到底需要什么 —— 结论是**它需要结构性改造，不是补一段代码**。

**根因（实测，不是推断）**：
1. 物化出来的包必须**保持子目录**：包入口 `dsh/host/index.mjs` 用 `./channel-owner.mjs` 与
   `./math-memory-panel.mjs` 引用同级文件（实测 `dsh/host/index.mjs:28-29`）。
2. 而 `main.js` 的内嵌表 `EMBEDDED_PRESET` 是**以 basename 为键**的（实测 17 个键，`preset.yml`、
   `host-memory-admin.mjs` …），平铺存放、**不带目录信息**。
3. 更硬的一条：`hook-frontmatter.mjs` 与 `engine-shared.mjs` **在 `dsh/host/` 与 `dsh/preset/` 下同名但不同文件**
   （host 那两份是给**已发布包布局**用的 re-export shim，实测 `dsh/host/hook-frontmatter.mjs` 开头就写着这一点）。
   这正是它们被列进 `NOT_EMBEDDED` 的理由 —— 注释原文："would collide on materialization"。
4. `dsh/host/index.mjs` 也**不在**内嵌表里（`NOT_EMBEDDED`，理由"npm package entry … never inside the Obsidian bundle"）。

⇒ 从 `main.js` 物化出一个**功能完整**的包，必须**同时**改：内嵌表的键（改成子目录相对路径）+ 模板的寻址方式 +
物化器的路径模型。这是**架构改动**，而且改的是**每次起服务都会跑**的活路径。

**本轮实际交付（可行且诚实的那一半）**：
· `bootstrapDshConfig` 现在返回 `notice` / `bundled` 两个字段，并在**设置页两个按钮**的回执里用 `Notice`
  （12 秒）明确告知："这条路径写入的是**平铺**形态 ⇒ **不会**出现在 dsh 的「插件」页 —— 这是**设计取舍，不是故障**；
  想要管理页可见（可启用/禁用/移除）请改用 CLI `dsh-math-memory install --direct`（它会优先装成真包）；
  两条路互不冲突（各自认自己的 profile 归属）。"
· 门禁 `check: plugin rebuilds a wiped $DSH_HOME` 新增 **3 条**断言钉住这个承诺（22/22），变异验证：
  把提示语换成"安装完成。" ⇒ **1 条红**。
· `main.js` 重建（777854 → 780483 字节）。

**为什么"诚实告知"本身值得做**：用户最初的问题就是"插件为什么不出现在 dsh 插件管理页"。在这条路径上它**永远
不会出现**（平铺形态没有包名/版本/`dsh.bundle.patch`，那一页没有可列的东西），而设置页原来是**静默成功**的 ——
用户只能自己猜。说清"这是取舍 + 替代方案在哪"，比留一条含糊的欠账有用。

**证据边界**：本条断言的是"插件会**告诉**用户这件事"，**不是**"插件现在能产出管理页可见的包"（它不能）。
可行性判断基于上面 4 条实测事实（文件内容与内嵌表实读），**没有**试图真的去构造那个改造。


## 2026-09-26 · A′ S5：迁移与回滚（三个方向都实测了）

**为什么 S5 几乎不需要新代码**：能自愈不是因为写了恢复逻辑，而是因为 S4 把**写 owner 放在最后**。
所以本节主要是**把三个方向钉成断言**，并验证那个顺序真的在承重。

**三个方向**：
1. **平铺 → 本地包（升级已装用户）**：先 `--flat` 装一份（`owner: direct`），再跑默认安装 ⇒
   `owner=npm` + `bundleSource=local`、`bundles` 含本包、overlay 已剥 —— **三者两两一致**；且**旧的平铺文件保留**
   （不再被引用，但删它们不在本节范围）。
2. **中途中断（在 add 与写 manifest 之间）→ 自愈**：用测试缝让核验失败，模拟"包已 `add`、owner 尚未翻转"——
   这次运行**留在 direct 通道**；**再跑一次默认安装就完成迁移**（owner=npm + 已登记 + overlay 已剥），
   不会停在半迁移状态。
3. **反向：本地包 → registry 通道**：native 安装（`--force` 接管）会**移除直接通道留下的暂存包**
   `LOCAL_BUNDLE_DIR` ⇒ 一个 profile 里不会同时存在暂存包与 registry 包两份同一插件。

**变异验证（两条）**：
| 变异 | 结果 |
|---|---|
| native 路径不再移除暂存包 | **1 条红**（`the local staging copy is removed \| staging still present`） |
| **删掉核验**（等价于判据恒真） | **5 条红**，其中 `S5 recovery: it left the profile on the direct channel \| npm` 直接证明"owner 最后翻转"在承重 —— 判据一旦失效，中断那次运行就会把 owner 写成 `npm` |
⚠️ **未做的变异**：把"写 owner"提前到核验之后（即真的反转发号顺序）——它需要在同一函数里移动一段代码，用字符串替换做不干净，
**我没有用不可靠的替换去凑这条**，如实记为未做。上面第二条变异（删核验）**间接**覆盖了同一后果。

**测试条数**：`test-installer.mjs` 新增 **13 条**（0f 节）。全部实测在本机（有 dsh + pnpm）真跑，含真 `dsh plugin add`。


## 2026-09-26 · A′ S4：离线通道真的会装包了（机会式包化 + 回落 + `--flat`）

**改了什么**：`install --direct` 现在默认**先试本地包化**——物化 → `dsh plugin --profile <id> add file:<abs>`
→ **按文件系统核验** → 写 posture/overlay → **最后**才翻转 owner；失败就**回落平铺并明说原因**（A1 ①）。
新增 `--flat` 强制旧形态。

**三个关键设计点（都不是随手写的）**：
1. **判据是文件系统，不是 exit code**：核验"`<profile>/node_modules/dsh-math-memory/package.json` 存在**且**
   名字在 `dsh.profile.bundles` 里"。这正是陷阱 89 的教训（`includes(包名)` 式子串判据不算数）。
2. **owner 最后翻转**：中途崩溃（在 `add` 与写 manifest 之间）留下的是 `owner: direct` + 包已登记 —— 下一次运行
   会**重试包化并自愈**；反过来若先写 `owner: npm`，崩了就成了"声称 npm 却没有包"（S5 要防的坏形态）。
3. **子进程退出码非 0 但核验通过时以文件系统为准**，只打一行提示（pnpm 在某些环境下会返回非 0 却其实成功）。

**顺带修掉的两个真问题**：
· **`tryBundleInstall` 起初不写 `cordis.patch.yml`** ⇒ 客户端半个报 `没有 cordis.patch.yml` 并让整个安装
  **exit 1**（虽然包已装好）。已按 native 路径的做法补上：写 posture **并** `stripPresetDeclaration`
  （bundle 层已经声明同一个 id，profile 层再声明一次就是两个同 id 行）。
· `writePosture`（native 路径）现在会**移除直接通道留下的本地暂存包** `LOCAL_BUNDLE_DIR` —— 否则从
  `--direct` 换到 registry 通道后，profile 里会同时躺着一份暂存包与一份 registry 包（S5 的一致性要求）。

**测试**：新增 **16 条**断言（`test-installer.mjs` 新的 0e 节），覆盖三种结局
（`--flat` / 回落 / 真包化）以及"成功行必须说清是哪条通道赢了"。既有 1–6 节改为**显式 `--flat`**：它们断言的是
平铺通道的文件与卸载行为，而默认现在是"先试包化"，所以它们要明确要求那条通道（在有/无 dsh 的机器上都确定）。

**变异验证（两条，都按方案原文要求）**：
| 变异 | 结果 |
|---|---|
| 判据退回 `exit code == 0`（陷阱 89 形态） | **3 条红**，其中一条直接报 `the manifest does NOT claim the npm channel \| npm` —— 即"包没登记却写成 owner=npm" |
| 不再剥 overlay 里包已提供的行 | **1 条红** |

为此新增测试缝 `DSH_TEST_UNREGISTER_BUNDLE=1`（已登记 `docs/env-vars.md`）：让核验强制失败，从而能确定性地
断言"回落确实发生且不谎报通道"，而不必伪造子进程。

**证据边界**：本节在**本机**（有 dsh + pnpm）实测了真包化路径：`owner=npm` + `bundleSource=local`、
`bundles` 里含 `dsh-math-memory`、暂存目录 `.dsh-math-memory` 已记录、overlay 里那两行被剥掉而
**client-panel 行留下**、退出码 0、成功行是 `Done (direct → local bundle)`。**没有**验证"装完之后 dsh 能真的
冷启动这个 profile"——那条由 `test: self-provisioned profile accepts a session` 负责（它用同一套物化模块，
S2 实测 10/10），本轮未重跑。


## 2026-09-26 · A′ S3：overlay 状态机 + 归属语义（让"装成包"之后不再自己撞自己）

**要防的是什么（这不是整洁问题，是"整个 profile 起不来"）**：`dsh-math-memory` 的入口
（`dsh/host/index.mjs`）会注册 `/memory-panel/*` **并**自动登记 vault 工作区；而插件拥有的 overlay
（`notes-assistant.patch.yml`）里的 `math-memory-workspace` / `math-memory-panel` 两行**做同样两件事**。
两者同时生效时 dsh 拒绝启动**整个 profile**：

    dsh: plugin tree failed to load: … duplicate prefix route "/memory-panel"

即**侧栏完全打不开**，与 2026-09-21 那次 duplicate-loader-id 事故同类（陷阱 89）。

**改动一：overlay 变成有状态的。**
`dsh/profile/notes-assistant.patch.yml` 里给那两行加了成对标记
（`# >>> bundle-owned rows >>>` / `# <<< bundle-owned rows <<<`），`buildNotesAssistantPatch()` 现在问
"这个 profile 有没有把本包登记成 bundle"（复用既有的 `profileBundles(home)`，读的正是 dsh 插件管理页
用的那一份 `dsh.profile.bundles`）：**有**就把标记之间整块删掉，**没有**则**逐字节不变**。

**必须留下、不能一起删的**：`math-memory-client-panel` —— 浏览器半个是**单独装进 `node_modules`** 的，
**不在** bundle 的 patch 里，overlay 是它在这个 profile 里**唯一**的声明；删了就是拖拽引用静默失效。

**fail-safe 而不是半删**：标记缺失或顺序颠倒时**原样返回**（保持删之前的行为）。半删（删一行留一行）
比不删更糟：仍然冲突，却看起来像是有意为之。

**改动二：host 守卫认得"本地 bundle"。**
`dsh/host/index.mjs` 原来只接受 `owner === "npm"`，于是**本地 bundle**（A′ 用 `dsh plugin add file:…`
装的，owner 同样是 npm，但早期标记可能写着 `direct`）会被当成**外来通道**而跳过 ⇒ 面板路由与工作区
登记全不挂，而其他所有信号都说"装好了"。现在判据是
`owner === null || owner.owner === "npm" || packageIsRegisteredBundle(profileDir)`，且**注册与否按
`dsh.profile.bundles` 实查**（不靠标签推断，这样陈旧标记无法让守卫变松）。判据不一致时会**打一行日志说明**
（"标记说 direct，但这个 profile 登记了本包 ⇒ 按 bundle 通道激活"）。

**验证**：
· 新门禁 `check: overlay drops bundle-owned rows`（**22 条**，门禁总数 53→**54**）：把**出厂**的
  `buildNotesAssistantPatch` / `stripBundleOwnedRows` 从 `main.js` 抽出执行（acorn 取函数节点），验
  "无包时逐字节不变 / 有包时那两行消失 / client-panel 行两种情况下都留下 / 两种形态都能被 YAML 解析且
  仍是**单根节点 + insert 列表** / 标记缺失或颠倒时 fail-safe / 仓库源文件与内嵌副本带同一对标记"。
· `test-channel-owner` 18 → **25**：新增"登记了 bundle 就不再因标记写着 direct 而跳过"与
  **四条控制用例**（无 bundle 要跳过 / 登记了要激活 / 可读但**不含**本包的 manifest 视为未登记 /
  **解析不了**的 manifest 也视为未登记且不抛）。变异验证：把谓词改成恒 `true` ⇒ 1 条红；恒 `false` ⇒ **4 条红**。

**过程里我自己修掉的三个测试缺陷**（都属"控制用例其实没在控制"）：
1. 控制用例断言"无 bundle ⇒ 仍跳过"，但**变异成恒 `true` 时它没红** —— 因为探针与索引用的是**同一个 home**，
   断言匹配到的是**前面用例遗留的旧警告**。改为**独立 profile 目录**。
2. 改成独立目录后**仍然没红**：文件不存在时函数在 `try` 之前就返回了，**变异根本走不到那个分支**。
   最终补上"**manifest 可读、只是不含本包**"这一条，恒 `true` 才被抓住。
3. 期间为了定位，我往 `index.mjs` 插了临时 `console.log` 并**确认已清干净**（`DBG` 残留 0）。
   ⇒ 教训与陷阱 68 同族：**控制用例必须能把警告归因到它自己那一次运行**。

**顺带被仓库门禁抓到的两处**（都按设计工作）：`check: plugin rebuilds a wiped $DSH_HOME` 因为 bootstrap 现在
会调用新助手而报 `mathMemoryBundled is not defined`（已把**真实实现**补进它的提取范围，而不是塞个常量）；
`check-doc-counts` 因为门禁总数变了而报红（已同步 `AGENTS.md`）。

**证据边界**：本步验的是**组合逻辑**（该删的删、该留的留、解析得动、变异能抓）。方案原文要求的
**两条真 dsh 变异验证**（overlay 与 bundle 同时声明时的 `duplicate loader entry id` / 保留
`./math-memory-panel.mjs` 时的 `duplicate prefix route`）**尚未做** —— 它们要真装配一个 bundle 形态的
profile 并启动 dsh，属 S4/S6 的收口范围，这里如实记为未做。


## 2026-09-26 · S0：安装器拒绝"把 OS 主目录当成 harness home"（A′ 的安全前置）

**缘起**：用户看到"`$home` 静默保持用户主目录"之后担心 A′ 会不会重演删库。查证后我必须把话说准：
**这条守卫防的是"写错地方"，不是"删错地方"。** 依据（来自仓库外的防灾交接，§2/§4/§7 缺口 8）：

- **没有"删掉 home"的代码路径。** 我把 `install.mjs` 的删除点全列了，只有五处：`presetRoot`（`<home>/.agent-presets/<preset>`）、
  循环里的单个文件、`<profileRoot>/.install-manifest.json`、**已空的** `profileRoot`、`<vault>/.deepseek/cache`。
  全仓搜"把 `home`/`dshHome` 当删除目标"的调用 = **零命中**；`remove()` 只删它被传入的那一个路径（`rmSync(target)`），
  **不向上走、不清理父目录**。⇒ 声称这条守卫能防删库会是**夸大**。
- **那四次清空也不是"递归删错一层"的形态。** 第 4 次是"<600 ms 内**有序清空** `~\.dsh` 全部顶层项**以及** `%LOCALAPPDATA%\dsh-guard`，
  随后 `.dsh` 本身是 `RENAME_OLD`（**改名**）"——执行者**一次都没被点名**。把四次清空归因于 `$home` 算错**与证据不符**。
- **真实后果是散落写入。** 第 3、4 次的 `installedAt` 与事故时刻**毫秒级重合**，写出者是 `install.mjs --direct`，
  留下的形态是 `~\profiles\notes-assistant` 与 `~\skins\orca-link` —— **home 少一段 `\.dsh`**。难看、要清理，但**不丢数据**。

**改法**：新增 `assertHarnessHome()`，拒绝两种形态并**打印实际路径**（这个失效模式的本质就是"操作者以为用的是另一个路径"）：
① 解析出的 home **就是** OS 主目录；② 它**包含**一个 harness home（`<raw>/.dsh` 存在）——后者正是那两次事故的签名。
显式逃生口 `--any-home` / `DSH_ALLOW_ANY_HOME=1`（沙箱与探针用临时目录时必须放行，否则真机上存在 `~/.dsh` 时会误伤）。
**刻意没做成"路径必须以 `.dsh` 结尾"**：本仓库所有安装测试都用 `mkdtempSync` 的临时目录当 home，硬性要求会把门禁全搞红；
守卫只抓**已实测的那个失败形态**。

**验证（7 条断言，两条分支各自变异验证）**：
| 变异 | 结果 |
|---|---|
| 拆掉"包含 `.dsh`"那一半 | **3 条红**，其中一条原样记录事故损害：`status=0` ⇒ 它**确实**往父目录写了 |
| 拆掉"等于 OS 主目录"那一半 | **1 条红**（`refusing to use C:\Users\… as the harness home`） |

守卫的"窄"也**被断言钉住**（普通临时目录不得被拒），否则它会变成无条件阻碍。

**顺带被仓库自己的门禁抓到两次**（都按设计工作）：① `check-env-vars` 要求把新读的 `DSH_ALLOW_ANY_HOME` 登记进
`docs/env-vars.md`；② `check-release-paths` **拒绝我注释里的本机绝对路径**——那条注释引用了仓库外的防灾交接文档路径，
而 `dsh/` 是**发布物**，不能带本机路径。已改写为中性描述（这正说明"别在发布物里写本机路径"这条守卫是活的）。

**证据边界**：①"等于 OS 主目录"那条分支**走不到默认路径**（默认是 `join(homedir(), '.dsh')`，永远不等于 OS 主目录），
只有 `DSH_HOME`/`--dsh-home` 被设成主目录本身时才触发 ⇒ 我把它**导出并直接单测**，而不是留一条未验证的分支；
②这**不是**删库防护（见上），删库那类由仓库外的防灾栈（USN 取证 + 对象审计 + 备份）负责。


## 2026-09-26 · 新增门禁：**插件的"从零重建"能力此前从未被执行过**（结构性空洞）

**缘起**：用户说 `$DSH_HOME`（`.dsh`）**被清空过四次**，想知道插件在这种情况下会不会有恶性 bug。查下去发现
一个结构性空洞 —— 而不是某个具体缺陷。

**空洞是什么**：插件号称"每次服务启动都会从内嵌副本重建 profile"，靠的是 `bootstrapDshConfig()`
（`main.template.js`，在服务启动路径上调用，`ensureFile` 幂等）。**但在本轮之前，没有任何门禁执行过这个函数**：

| 看起来覆盖了它的门禁 | 实际执行的是什么 |
|---|---|
| `check-embedded-writers.mjs` | 内嵌的 **`memory-admin.mjs`** 里的写入器（`applyFeedback` 等）—— 与 bootstrap 无关 |
| `check: profile contract is the single source` | 断言**写入清单是派生的**（不是手写第二份），**不验真的写** |
| `test: self-provisioned profile accepts a session` | 它**自己**铺 profile（`materializeLocalBundle`），**绕过**插件引导 |

所以"清空之后能自愈"一直是个**假设**。这正是坑 69 那类形态（套件自报"全绿"，而被测代码从没被跑到）。

**新增 `scripts/check-bundle-recovery.mjs`（19 条断言，已注册为门禁，总数 52 → 53）**。它把**出厂
`main.js` 里真正的 `bootstrapDshConfig`** 抽出来执行（抽取用 **acorn 真解析器**，不是手数括号 —— 见下），
在四种现场上验：

1. **整个 `$DSH_HOME` 不存在**（真删掉，不是空目录）⇒ 不抛异常；契约里**每个**文件都真的出现；
   manifest 记 `owner: direct`；**manifest 声称的文件没有一个是缺的**（不让 manifest 说谎）；
   每个 `postureDigests` 都与磁盘内容一致。
2. **半清空**：manifest 还在、正文被删、另有一个人手改过的代码文件 ⇒ 全部重建；
   **手改的代码文件被还原成出厂内容**（它用 `overwrite=true`）；**清除后的基线描述的是清空后的磁盘状态**。
3. **幂等**：第二次 bootstrap **不动**用 `overwrite=false` 写的用户文件（实测用户在
   `cordis.patch.yml` 里的编辑原样保留），同时照常报告它刷新的代码文件。
4. **归属守卫**：`owner: npm` 的 profile 被**拒绝**接管（错误信息里带 `npm`）；`force=true`
   （设置页那个按钮）**真的**接管 —— 连"提示里承诺的强制手段确实有效"也一起钉住。

**变异验证（三条，都在独立路径上）**：
| 变异 | 结果 |
|---|---|
| 少刷新一个 body 文件（`math-memory.mjs`） | 4 条红，报 `planned but never written: math-memory.mjs` |
| 少刷新 `engine-shared.mjs`（同样是"清单说写了、其实没写"） | 4 条红，报同一个后置条件 |
| 把 `postureDigests` 记成 `{}` | 红（基线不再描述磁盘） |

**过程中我自己的三个错（都是"写的时候以为对"）**：
1. **用手数括号来抽函数** ⇒ `ensureProfileDeclaration` 被切成 411 行（实际 41 行），拼出来的脚本报
   `Unexpected token ')'`。**改用 acorn 解析器的 node 偏移**，五个函数全部切对（并把拼接结果也解析一遍验证）。
   这正是坑 82 的教训：**不要手写解析器**。
2. **用一个模板字符串包住被抽出的源码** ⇒ 那几段代码自带 **12 与 44+2 个反引号/`${`**，直接把模板串提前
   结束（`missing ) after argument list`）。改成**字符串拼接**。
3. **一条断言写反了**：我最初断言"清空后的 digest 基线必须**不同于**清空前的记录"，它红了 ——
   而且**它红了才对**：bootstrap 还原的是**出厂字节**，digest 理应回到原值。已改成三条有意义的断言
   （基线描述当前磁盘、清空前的损坏确实消失、还原是逐字节的）。

**顺带查实的两件事（都不是缺陷，但都是"你以为会发生"的反面）**：
- **插件不可能删掉用户的 vault 数据**：全仓只有**一处**破坏性调用 —— `math-memory.mjs` 里对**内部临时文件**
  的 `try { rmSync(temp, { force: true }) } catch {}`。归档走 `renameSync`（移动），不是删除。
- **上次四次清空没有污染侧栏**：`$DSH_HOME/storages/workspace.json` 里**只有 2 条**（`default-workspace`
  与仓库本身），**stray = 0** —— 与 2026-09-25 那次累计 38 条垃圾工作区不同。

**证据边界（重要）**：这条门禁证明的是"插件能从零**写出**一个完整自洽的 profile（含诚实的 manifest）"。
它**不启动 dsh**，所以"写出来的 profile 能被 dsh 冷启动"仍由
`test: self-provisioned profile accepts a session` 负责（那条本轮实测 10/10）。两者互补，不要互相替代。
另外它**刻意桩掉**了 `skinCenterMountable` / `buildSkinFallbackBlock`（可选的第三方皮肤中心，且在被清空的
home 上真值就是 `false` / `''`）—— 桩在代码里有说明，若哪天重建开始依赖它们，这些断言就不再充分。


## 2026-09-26 · A′ S2：**物化出的包真的能冷启动真 dsh**（离线、不碰 pnpm）—— 这是 A′ 的生死题

**为什么这一步最重要**：A′ 的整个方向建立在"离线通道也能物化出一个**真包**"这个前提上。如果物化包冷启动
不了真 dsh，那么后面接线两个调用方（S3/S4）全是白做。所以这一条**必须在接线之前**验，而且它**离线就能跑**
（`test-real-profile-accept.mjs` 自建隔离 `$DSH_HOME`），不需要网络也不需要 pnpm。

**改法**：该门禁的 `provisionProfile()` 原本是 `cpSync` 整个仓库 `dsh/` 目录（等于"假设装进去的就是整棵树"），
现在改为**调用 `materializeLocalBundle` 物化到 `<profile>/.dsh-math-memory/`，再放成
`node_modules/dsh-math-memory`**（＝ `dsh plugin add` 的 `file:` 链接等价物）。物化这一跳**刻意留在路径里**：
它就是要被验的代码。

**实测结果：`__CHECKS__ 10/10` 全绿**，其中
- `agentPresets/list` 在**名为 `bundle-accept-probe` 的 profile** 上列出了 preset `notes-assistant`（显示名"数学笔记助手"）；
- **没有任何 preset 行是 `broken`**（整条组合真的挂上了）；
- `session/create` 返回 **`ok:true`**；
- 启动日志里**没有** preset/patch 诊断。

**变异验证（两条，都用新加的测试缝）**：
| 变异 | 结果 |
|---|---|
| 物化包**少一个 preset 体文件**（`DSH_TEST_DROP_BUNDLE_FILE=dsh/preset/note-tools.mjs`） | **8/10**，`no preset row is broken` 与 `session/create` 两条红 |
| 物化包**少了 bundle patch 本身**（`…=dsh/cordis.patch.yml`） | **8/10**，roster 与 `session/create` 两条红 |

测试缝 `DSH_TEST_DROP_BUNDLE_FILE` 已登记 `docs/env-vars.md` §2 —— 加进来时 `check-env-vars` **当场报红**并
指名"被 `test-real-profile-accept.mjs` 读取但表里没有行"，这条双向守卫按设计工作了。

**顺带查到一处原稿与实现的偏差（以代码为准）**：方案原稿 S1 写的是"从 `LOCAL_BUNDLE_FILES` 里删掉
`note-tools.mjs` ⇒ 闭包断言必红"，但按实际实现那条断言**两边同源、在构造上恒真**（实测删掉仍全绿）。
能真正抓住的是"生成的 manifest 指向的文件不在清单里"，已按此重写断言（见上一节 S1）。原稿的这半句已就地更正。

**仍未做**：原稿要求的第三条变异（让 patch 里的 preset 行退回 `./` 形态 ⇒ 冷启动必须红）**没做** ——
那要改 `dsh/cordis.patch.yml` 的**生成块**，而生成器有 `--check` 门禁挡着，属 S3/S6 范围。

## 2026-09-26 · A′ S1：离线通道"包化"的物化模块（纯函数、暂无调用方，但已被门禁执行）



**背景**：用户问"为什么插件不出现在 dsh 的插件管理页"。机制已在
[`docs/bundle-channel-plan-2026-09-26.md`](bundle-channel-plan-2026-09-26.md) §1 查清：那一页的候选名字是
`dsh.profile.bundles ∪ profile.dependencies ∪ installation.dependencies`，且**只有声明了 `dsh.bundle.patch`
的包才会被列出**。离线通道（Obsidian 引导 / `install --direct`）只把文件**平铺**进 profile，从不产生
包 ⇒ 它**连"not-bundle"项都不会出现**。这是记录在案的后果，不是缺陷。

**本步做什么**：新增 `dsh/profile/local-bundle.mjs` —— 把本插件**物化成一个真正的 dsh bundle 包**
（`<profile>/.dsh-math-memory/`）。它是**纯函数模块**：不 spawn、不联网、不依赖 dsh，只写树并报告写了什么。
安装与否、跑不跑 `dsh plugin add`、怎么改写 overlay 属调用方（S3/S4）。

**两条看着像洁癖、实际不是的约束**：
1. **物化树必须镜像仓库布局**（`dsh/host/…`、`dsh/preset/…`、`dsh/profile/…`），**不能平铺** ——
   `dsh/host/index.mjs` 里是 `../profile/math-memory-workspace.mjs`，平铺会让这个 specifier 解析失败，
   而 dsh 对"模块解析不了"只报 `never started`、启动日志里什么都没有（坑 93）。
2. **不写第二份清单**：来源与内容都是**注入**的（`files` + `read`），与 `deployPresetBody({ read })` 同形状；
   清单本身由调用方从**已有的权威**拼出 —— 宿主入口的相对 import 闭包（`collectDshImportClosure`）＋
   契约的 `PRESET_BODY_FILES`。手写部分只剩 5 个 `LOCAL_BUNDLE_EXTRA_FILES`（bundle patch、config 模板、
   icon、两个 locale），每条都有理由且**必须有对应文件**。

**实跑中发现并修掉的三个自己的错**（都属于"写的时候以为对，跑起来才知道"）：
1. **分隔符没归一化**：`collectDshImportClosure` 用 `path.join` 造路径，在 Windows 上返回 `dsh\host\…`，
   而契约派生的名字是 `dsh/preset/…` ⇒ 去重失效、同一个文件以两种写法各出现一次（**实测 18 项里只有 12 项是真的**）。
   已在拼装处统一归一化 ⇒ 16 项、16 unique。
2. **在 ESM 里写了 `require`**（`localBundleInstalledIn`），已改为 `readFileSync`。
3. **第一版用正则去"解析"契约源码**取 body 清单 —— 既脆又没必要（契约是 `.mjs`，`dsh/preset/profile-contract.mjs` 里那句
   `export const PRESET_BODY_FILES = […]` 本来就能被 import）。改成**注入**，模块不再假设任何布局。

**门禁（这一步就配，不留到 S4 —— 坑 95 的形态是"零调用方的导出会腐烂"）**：
· `scripts/lib/gates.mjs` 新增 `syntax: dsh/profile/local-bundle.mjs`（**52** 条，`AGENTS.md` 的计数同批更新 ——
  `check-doc-counts` 当场报红并指出"claims 51 but registers 52"，这条守卫按设计工作了）；
· `dsh/profile/local-bundle.mjs` 必须进 `build-obsidian.mjs` 的 `EMBEDDED_SOURCES`（否则 build 直接抛错），
  `main.js` 已重建（17 个内嵌源）；
· `check-preset-body-lists.mjs` 新增 7 条 A′ 断言：派生清单 == 宿主闭包 ∪ 契约体文件 ∪ 声明的 extras、无重复、
  每个 extra 都真实存在、extras 不与闭包/契约重复，**以及**生成的 manifest 里 `icon` / `dsh.bundle.patch` / `main`
   三个字段指向的文件**必须在清单里**。

**变异验证（这一步比实现更值钱）**：我先后发现自己的断言有**两个**漏洞并都补上了 ——
① 用了 `sameSet`（`a.length === b.length && every(x => b.includes(x))`），它**对重复不敏感**：往 extras 里塞一条
`dsh/host/index.mjs` **照样通过**。改成集合比较后，重复被抓住（并单独加一条"无重复条目"断言）。
② "派生 == 期望"这条**在构造上恒真**（两边都来自同一次调用）⇒ 把 `icon.svg` 从 extras 里**删掉仍然全绿**。
真正的风险是"生成的 manifest 指向一个不在清单里的文件"，于是加了上面那三条字段交叉断言 —— 之后删 `icon.svg`
与删 `dsh/cordis.patch.yml` **都立刻红**。**一条在构造上恒真的断言等于没有断言**（坑 68/81 的又一实例）。

**证据边界**：本步只证明"物化出的包**结构正确**"（16 源文件 + 生成的 manifest=17 个文件；`dsh/host/index.mjs`
的 `../profile/…` 目标在物化树内存在；`add` 参数是绝对路径的 `file:` 形式）。**没有**证明 `dsh plugin add`
会接受它、也没证明它出现在插件管理页 —— 那是 S3/S4 的事，且需要真机。


## 2026-09-26 · `uninstall --dry-run` 逐条核对：确实是刻意的 no-op（并把它钉住）

**背景**：`uninstall` **默认就是 dry-run**（要执行得加 `--yes`），所以这是用户敲一条裸 `uninstall` 时
拿到的模式。此前它只被断言过一句话——"keeps the deployed preset body"——而删除动作有六类
（退役的 `.agent-presets/`、posture、manifest、vault 骨架、vault cache、记忆内容）。**没核对的那些
一旦漏掉 `options.dryRun`，用户就会在一个号称"只是演练"的命令里丢东西。**

**先做静态排查**：`commandUninstall` 里所有删除都走 `remove(options, path, …)`（它内部检查
`options.dryRun`），没有绕过它的裸 `rmSync`/`writeFileSync`。**再实测**：造出"有东西可删"的现场
（含 `.deepseek/cache`，好让 `--purge*` 的每条分支都被走到），对 `profile` 与 `vault` **各做一次整棵树
的 sha256 快照**，跑 `uninstall --purge --purge-data`（**不加 `--yes`**）→ 计划删除 **44 行**，
而两棵树 **changed=0 / added=0 / removed=0**。随后真跑一次（加 `--yes`）profile 从 **36 → 22** 个文件，
证明前置条件成立、断言不是空洞的（坑 68）。

**守卫**（`test-installer.mjs` 新增 4 条）：把"整棵树快照 + 比对"做成常驻断言，覆盖 `--purge
--purge-data` 的每条删除分支；将来任何忘记 `options.dryRun` 的写入者都会在这里以**字节差异**现形。
**变异验证**：把 `remove(options, join(vault, ".deepseek", "cache"), true)` 换成裸 `rmSync(...)` ⇒
立刻红并报 `removed=1`；恢复后 `installer: all checks passed`。


## 2026-09-26 · M7：id 冲突是"写完之后才拒绝" ⇒ 留下一个半改的 profile

**形态**：`installClientIntoProfile` 里那条冲突检查的注释写着"**先**查 id 冲突，**再**下结论 …… 「写进去
之后才发现」意味着用户已经拿到一个坏 profile"，但它自己的位置就在**所有写入之后**：包已经拷进
`node_modules/`、`.dsh-client-panel/` 暂存目录已写、profile 的 `package.json` 已被加上 `file:` 依赖
—— 然后才因为 id 被别的包占用而 `return`。于是拒绝之后留下的是一个**半改的 profile**：东西都在，却
没有那一行来解释它们为什么在。**注释描述的是意图，代码做的是另一件事**（坑 80 的形态）。

**修法**：把决策**上移到任何写入之前**。`findIdOwners()` 只读 profile 的 `*.yml`，不依赖下面任何写入
产生的东西 ⇒ 完全可以提前。两个分支各自的规则保持不变：
· overlay 层（本模块**不写**它）：行必须已经来自内嵌 overlay，缺了就报错（"包在、行不在"正是拖拽
  静默失效的形状）；
· profile 自己的层：插入，**但仅当没有别的包占用该 id**（此时在任何写入前就拒绝，并明说 profile
  保持原样）。

**顺带删掉死代码**：原位置那段保留了 overlay 缺失的分支，而上移之后它**不可能再被走到**（那条路径
已经提前返回）。留着它等于"第二份能互相矛盾的判断"——正是本仓库一直在删的形状。插入分支改为复用
上移时算出的 `earlyHasRow`。

**守卫**（`check-client-package-layout.mjs` 新增 branch 4b，6 条）：造一个"id 已被**别的包**占用"的
profile，断言 ① 被拒绝 ② 错误里说明"在任何写入之前就拒绝" ③ **`node_modules/` 不存在** ④ **暂存目录
不存在** ⑤ **profile `package.json` 不存在** ⑥ 那个冲突的 patch 层**逐字节未变**。
判据刻意不是"它会报错"（那在修之前就已经成立），而是"**它什么都没写**"。

**变异验证**：把 `conflictOwners` 改成空数组（＝恢复旧行为）⇒ 5 条红，其中三条直接点出
`node_modules/`、暂存目录与 `package.json` 被留下了；恢复后 `client-package-layout: ok`。


## 2026-09-26 · M6：`--purge-data` 的清单是手抄的第二份 ⇒ 新模板会被静默留下

**形态**：卸载的 `--purge-data` 用两张**手写**清单（`contentFiles` / `contentDirs`）决定删什么，而它们
是 `dsh/templates-manifest.json` 的第二份拷贝 —— 仓库自己的协议（AGENTS.md §3.2）明令禁止再加一份
（"安装器与插件引导都按清单遍历，所以只需改清单、不要另加硬编码列表"）。它们恰好覆盖了那一天的 19 项
⇒ **新增一个模板，它会在安装时被铺进 vault，然后在 `--purge-data` 时静默存活**：用户以为"我把记忆
删了"，而那句话是假的，且没有任何东西会失败。

**修法：从清单派生，**不是再写一份更全的清单：
· `templateTargets` = 清单的全部 target；`contentRel` = 去掉"故意保留的骨架"（`index.md` / `_README`，
  那是 `--purge` 的事）；
· **容器目录也派生**：取每个 target 的父目录（外加 `archive`，它从不被铺、只装用户数据）。
  为什么容器也要派生 —— 我的**第一版**仍留着一条手写 `containers`，实测"种一个未来的层
  `futuredir/card.md`"时，**命名的那个文件被删、它自己的目录却活了下来**，正是这个缺陷的半删形态。
  取父目录之后，未来新层不可能漏；
· 逐项判断是文件还是目录用 `statSync(...).isDirectory()`（而不是再维护第三张分类表），目录递归删。

**过程里的两个自纠**（都属于"别靠读、要靠跑"）：
1. 第一版我复用了外层作用域的 `manifest` 变量，运行时抛 `rel.endsWith is not a function` —— 该变量
   在那个作用域里不是本模板清单的字符串映射。改成**就地读清单 + `typeof rel === "string"` 过滤**。
2. 我加的第一条守卫**是装饰**：它只断言"清单里的 target 都不在了"，而那条在**把清单改回手写子集时
   依然通过** —— 因为递归删容器那一趟顺手把它们删了。**一条无法失败的守卫等于没有守卫**（坑 68/81）。
   重写成：在**独立的一次性 vault** 里种一个"清单命名、且位于 vault 根"的内容文件
   （`AGENTS.md`，没有任何容器能覆盖它），断言它被删；**同时**种一个清单未命名的同目录文件，断言它
   **存活**（证明是"按清单删"而不是"全删"）。

**实测**：正常路径下 `--purge --purge-data` 之后该 vault **完全为空**（只剩空目录，且空目录也被清掉）；
种一个未来的清单条目 `futurelayer.md` + 同目录 `card.md` ⇒ 两者都被删、`(vault empty)`。
**变异验证**：把 `contentRel` 换回手写子集 ⇒ 三条红，其中两条直指 `AGENTS.md` 幸存
（`a manifest-named content file at the vault root is removed …`）；恢复后 `installer: all checks passed`。


## 2026-09-26 · 陷阱表：注释一直承诺"1..N 有序"，断言只查了集合 —— 补上顺序断言并修好真实乱序

`check-doc-counts.mjs` 的文件头写着它断言"the trap numbering must be **1..N** with no repeats and
no gaps"，但第 66-79 行**只查重复与缺口**，不查顺序。于是 `docs/handoff.md` §4 的实际状态是
**73 排在 72 之前**，而门禁是绿的 —— 集合完整、顺序全错。

为什么这不只是洁癖：仓库各处都写"见坑 N"，读者（人和 agent）会**按编号定位**。一个唯一但错位的
编号，等于每条"见坑 73"都指向读者预期里的另一个位置。**"唯一"不等于"可导航"。**

**修法两半，缺一不可**：
· 断言：新增顺序检查 —— `traps[i] !== i + 1` 即失败，并报出**位置与值**（
  `position 72 holds 73; position 73 holds 72`），便于直接定位；
· 数据：把 §4 里那两条**真的对调**（72 排到 73 前面）。只改注释不改数据，就是"注释比断言强"
  那个毛病的镜像。

**变异验证**：把那两条再对调回去 ⇒ 立刻红并原样打印 `not in ascending order: position 72 holds 73…`；
恢复后 `doc-counts: ok (100 traps — numbering 1..100, …)`。

**教训（同族，已写进本文件同日 §①）**：本轮我一开始报了**两条"门禁必红"，实跑后两条都是误报**
—— 因为我在"读"正则/断言的行为，而不是"跑"它。这一次正相反：顺序这条是我**先跑出新断言的红**、
再去修数据的。**判据的权威在运行结果里。**


## 2026-09-26 · M3：客户端半个装不上却报成功 —— 现在它非零退出

**形态**：`installClientIntoProfile` 的失败在**两条**安装路径上都只走一行日志
（`if (!client.ok) log(…)`），随后照常 `Done` + exit 0。而客户端半个正是**用户看得见的那一半**
（记忆面板；以及把拖进来的笔记变成 `@引用` 的接收端）⇒ 面板可以完全不存在，而所有信号都说
"装好了"。这是本仓库反复吃过的同一个形态：**靠退出码而不是靠结构宣布成功**
（坑 44「写完就当成功」、坑 89「包装进了 node_modules 却没有任何 loader 挂载它」）。

**修法**：抽出 `stageClientHalf(options, profileRoot)`，两条路径共用，返回布尔：
· `--dry-run` ⇒ 只打印、返回 true（不调它仍然是正确行为，见 M1/M2）；
· 调用抛异常 / `ok:false` ⇒ **返回 false**；
· **后置校验**：`ok:true` 也不轻信 —— 必须"行所指向的包真的带着 `client.js`"才算装上
  （一行指向一个没有入口的包 = 什么都不加载，面板永远不出现）；
· 两条路径把 false 往上传：`nativeInstall` 直接 `return stageClientHalf(...)`；
  `directInstallProfile` 在写完 manifest 后 `if (!clientStaged) return false`
  —— 此时"面板其余部分已写入"是事实，所以同时打印一句说明，让退出码与日志都不撒谎。

**为什么不做成"安装前失败"**：native 通道的 `dsh plugin add` 已经跑完、副作用已经产生，
在那之后再拒绝执行并不能回滚任何东西；**能回滚的是"不要谎报成功"**，所以判据放在最后一步、
并如实说明当前状态。

**测试缝**（`DSH_TEST_FORCE_CLIENT_FAIL=1`）：在门禁里制造一个真实的客户端失败需要磁盘上一个
刻意损坏的 profile；这个开关让该函数确定性地报 `ok:false`，于是"退出码契约"可以**不依赖
dsh / pnpm / 网络**地被断言。生产路径永不设置它。**它一加进来就被本仓库自己的门禁抓住了**：
`check: env vars vs docs/env-vars.md` 报
`DSH_TEST_FORCE_CLIENT_FAIL is read by … but has no row in docs/env-vars.md`
—— 这正是那条守卫该有的行为（读了就必须登记）。已补进 `docs/env-vars.md` §2 开发/验收变量表。

**守卫**（`test-installer.mjs` 新增 4 条，都在最前、用测试缝）：
① 客户端失败 ⇒ 直接安装**非零退出**；② 输出里说明"记忆面板不会出现"；③ **不打印** `Done (direct)`
（这条是把"谎报"本身钉住）；④ **反恒真**：不带测试缝的同一命令仍 exit 0。
**变异验证**：把 `if (!clientStaged)` 改成 `if (false && !clientStaged)` ⇒ 前三条红，第一条原样报
`status=0`（正是修前的行为）；恢复后 `installer: all checks passed`。


## 2026-09-26 · 发版前验收：与 dsh 0.1.7-rc.2 的**安装/管理**适配实测（用户提问驱动）

**问题**：「插件当前与 dsh 的插件安装和管理是否适配」。**做法：全部用已安装的 dsh 实测，不读文档猜接口。**

**先厘清 dsh 真实的接口面（读 `dsh --help`，不是猜的）**：
`dsh plugin --profile <name> <pnpm-args...>` —— **`dsh plugin` 是 pnpm 的薄封装**，只有
add/rm 这类透传；**没有** `list` / `enable` / `disable` 子命令。所谓"插件管理"是**客户端页面**，
它的数据来自 `dsh-plugin-manager` + `dsh-app-boot` 的读取器。所以"是否适配"要分三层验：
①命令行安装/卸载闭合 ②管理页卡片素材被**真读取器**接受 ③装出来的 profile 真能起、preset 真能挂。

**实测结果（全部通过）**：

| 层次 | 手段 | 结果 |
|---|---|---|
| 命令行全流程 | `node scripts/qa/release-accept.mjs`（隔离 `DSH_HOME`，本仓库自带探针） | **13/13**：`dsh plugin add` exit 0 → `dsh.profile.bundles` 含本包 → `dependencies` 声明 → 包真在 `node_modules` → 装出来的副本带 `dsh.bundle.patch: ./dsh/cordis.patch.yml` → **插件管理页卡片三样（icon + locale）都在** → 真启动 dsh → 认证握手拿到 cookie → `agentPresets/list` 列出 `notes-assistant`（**中文名「数学笔记助手」生效**）→ **无 `broken` 行**（组合整体挂上）→ `session/create` **ok:true** → `dsh plugin rm` exit 0 → bundle 行消失（残留仅 profile 自己的脚手架） |
| 管理页素材 | `scripts/check-plugin-manifest-meta.mjs`（跑 dsh **自己的** `readPluginMeta`） | en/zh 标题**不同**（证明 `locale/zh.json` 真被读，而不是回退英文）、两侧描述非空、图标被读成与仓库字节一致的 data URL |
| 反代与握手 | `scripts/test-panel-auth.mjs`（对真实 dsh） | **8/8**（详见下一节：这条此前在本机整条 SKIP，现已能真跑） |
| preset 挂载 | `scripts/test-agent-preset.mjs` | **24/24**（含 `session/create` ok:true、失败原因不是 preset 挂载错误） |

**发现并修掉的一处不适配（真缺陷，不是噪声）**：每次 `dsh plugin add` 都打印
`[WARN] Issues with peer dependencies found`，`pnpm peers check` 报 `missing peer @deepseek-ai/dsh`。
根因：dsh 是**全局 CLI**、不是 profile 依赖，profile 里永远解析不到它 ⇒ pnpm 每次都报"缺 peer"。
读者极易把这条**安装期**警告误读成"插件与 dsh 不兼容"。

**修法及其安全性依据（读 dsh 源码得出，不是推断）**：加
`peerDependenciesMeta["@deepseek-ai/dsh"].optional = true`。安全的原因是 dsh 的兼容性门禁
`evaluatePluginCompatibility()`（`dsh-app-boot/lib/index.js`，实测行 286-313）**直接读
`manifest.peerDependencies`**（`Object.hasOwn(fields, "peerDependencies")`），而
**全仓 grep `peerDependenciesMeta` 在 dsh 里 0 命中** ⇒ 元数据只影响 pnpm，门禁仍然求值那个范围。
实测对照：改前有 WARN、`pnpm peers check` 退出 1；改后**无 WARN**、`No peer dependency issues
found`，且 `release-accept` **仍 13/13**（门禁没被放松）。守卫两条（范围必须在 + 必须标 optional），
变异各自只红一条 —— 见提交 `4287d3b`。

**第二个发现：一条门禁在本机"整条跳过"，而它恰好是唯一覆盖反代的**（见下一节）。

## 2026-09-26 · 门禁自证：把"没有已部署 profile"从 SKIP 改成**自己满足的前置条件**

`scripts/test-panel-auth.mjs` 是唯一覆盖**反代那一半**（`DshWebProxy`：401 透传、启动令牌兑换
公开权威、iframe 拿到 shell、真实 asset bundle、`/api` 载体、websocket 升级）的套件。它的门是
"本机必须有 `$DSH_HOME/profiles/notes-assistant/notes-assistant.patch.yml`"，没有就 `__SKIP__`
并 exit 0 ⇒ **在 `$DSH_HOME` 被重置过的机器、全新克隆与 CI 上，这 8 条断言静默变成 0 条**
（正是坑 98 点名的形态）。

**修法**：把该 profile 变成**我们满足的前置条件** —— 有已部署的就用现场的（那是用户真在跑的
东西），没有就离线在临时 `$DSH_HOME` 里铺一份等价的；脚手架取自 `PROFILE_SCAFFOLD_FILES`、
体文件走 `deployPresetBody()`（**都用权威清单**，不新增第四份手写列表，坑 96）；只有连 dsh 都
没装才仍 SKIP。结束时只删自己建的 home，已部署的 profile 一字不动。

**实测两条路径**：真实 `.dsh`（无该 profile）⇒ 打印 `note … provisioned an offline one` 后
`__CHECKS__ 8/8`；有已部署 profile 的 home ⇒ **无** `note` 行、同样 `8/8`。跑完检查真实
`.dsh\profiles` 仍只有 `web` ⇒ 没往用户家里写东西。整体从 **49 ok / 2 SKIP** 变成
**50 ok / 1 SKIP**（见提交 `2ecc492`）。

**剩下那条 SKIP 为什么留着**：`test: agent preset mounts` 有一半断言在读**真实已部署** profile
的清单与 overlay（坑 100 那类事故的静态前置），没有现场就没有可比对象；而它的动态那一半
（bundle 冷启动建会话）已由自带的 `test: self-provisioned profile accepts a session` 覆盖。


## 2026-09-26 · 环境修复：让 workspace-write 沙箱能在工作区根上写 DACL（`SetNamedSecurityInfoW` Win32 5）

**这不是代码缺陷，但它让「跑一遍门禁」变得不可能**，所以按维护者细账记在这里。

**症状**：本机**任何** `pwsh` 调用都在建立沙箱前失败，命令从未执行：

```
Error: SetNamedSecurityInfoW failed (Win32 5): grantWrite(E:\software\ss\Deepseek-Harness)
```

Win32 5 = `ERROR_ACCESS_DENIED`。这条来自 `@deepseek-ai/dsh-sandbox-windows-acl`：它是
**fail-closed** 的 —— `init()` 在任何 Win32 失败时抛错，**子进程绝不会不受限制地 spawn**，
所以「沙箱起不来」表现为「一条命令都跑不了」，而不是「沙箱被绕过」。

**为什么需要写 DACL**：该沙箱给工作区根写一条**能力 SID** 的允许 ACE
（`S-1-4-<…>`，实测形态 `DeleteSubdirectoriesAndFiles, Write, Delete, Synchronize`）＋一条对
world SID 的 `FILE_DELETE_CHILD` 拒绝 ＋ Low 完整性标签，**三处编辑在同一个
`SetNamedSecurityInfoW` 调用里**完成。而「修改对象的 DACL」需要对象上的 **`WRITE_DAC`**。

**根因**：该根的属主是 `LAPTOP-20RLLBTM\air15`（当前身份），但当时**没有任何显式 ACE** ——
权限全部继承自 `Authenticated Users:(M)`。**`Modify` 不包含 `WRITE_DAC`**，所以那次调用被拒。
（Windows 对**属主**会隐式授予 `WRITE_DAC`，这也是为什么修法不需要提权。）

**修法（无需提权，因为当前身份就是属主）**：

```
icacls "E:\software\ss\Deepseek-Harness" /grant "air15:(OI)(CI)F"
```

**实测结果**：根上出现显式 ACE `LAPTOP-20RLLBTM\air15 | Allow | FullControl`（`FullControl`
包含 `ChangePermissions`，即 `WRITE_DAC`）；`(OI)(CI)` 让它对 `dsh-obsidian-math\` 与
`…\scripts\` 都**继承**（两处实测 `inherited=True`）；沙箱自己那条能力 SID ACE **仍然在**
（没有被这次编辑冲掉）。原始安全描述符已备份为 SDDL，放在仓库**之外**
（`%TEMP%\workspace-root-acl-SDDL-before-fix.txt`），需要回退时用它。

**⚠️ 证据边界（必须说明）**：修好之后我**没能**在本会话里重新触发「`workspace-write` 模式下跑一条
命令」来复验 —— 本会话的文件策略被设成了 `danger-full-access`，那条路径**根本不走 ACL 授予**。
所以我确认的是**修法所需的权限条件已经成立**（`WRITE_DAC` 经显式 ACE 与继承都具备，
且能力 ACE 未被破坏），**不是**「我亲眼看到 workspace-write 模式跑通了」。复验方式：把策略切回
`workspace-write` 再跑任意一条命令即可（失败发生在 `init()`，与命令内容无关）。

**顺带一条纪律**：遇到「门禁全跑不了」时，先分清**环境结果**与**代码缺陷**（坑 59 的教训）。
本轮正是先把它判成环境、再去修环境，才没有掉进「改断言/改文档去迎合一个假的红」的坑。


## 2026-09-26 · 发版前审计（第三轮）：卸载会删掉**用户的** dsh 配置 + 让 Release 正文说实话

### ① 真缺陷：`uninstall` 无条件删除 `manifest.posture` 里的每个文件 ⇒ 可能删掉与插件无关的用户配置

**形态**：`manifest.posture` 读起来像"我们写的文件、可以删"，但它**不是**那个意思。native 通道记录的 posture 恰好就是 **`cordis.patch.yml` 一个文件**（`install.mjs:518`），而在 `web` profile 里那正是**用户自己的 dsh patch 层**——provider、默认模型等设置都住在里面，而且 **dsh 自己的 config editor 也会写它**（`docs/dsh-0.1.7-adaptation.md:374` 实测过）。旧实现在卸载时对 `manifest.posture` 逐项 `remove()`，于是"卸载一个笔记插件"可以**静默销毁毫不相关的 dsh 配置**。

**最刺的地方**：`verifyPostureDigests(profileRoot, manifest)` **早就存在**，它的文档注释写的正是这件事——*"a profile whose files no longer match the manifest that claims to have written them has been hand-edited, half-written, or clobbered"*——但卸载路径**从未调用它**。这与坑 95（`presetBodyDeployed()` 里未 import 的 `existsSync`、零调用方）是同一族：**已经建好的安全设施没有被接上**。

**修法**：卸载前先 `verifyPostureDigests`；**漂移过的文件不删**，改为打印
`[keep] … 已被手工或 dsh 自己改过（与安装时的记录不一致）——不删。确认不需要时请手动删除。`
其余（未漂移的）照旧删除，`.install-manifest.json` 仍然删掉。`writeManifest` 顺带改为导出，好让测试能造出"安装时记录过摘要"的真实夹具。

**守卫**：`test-installer.mjs` 新增 5 条（独立临时 home，不碰主流程）——
① 用**产品的** `writeManifest` 造出带 `postureDigests` 的真实 manifest；② 断言摘要确实被记录了；
③ 然后模拟用户/dsh 编辑该文件，并**先断言这次编辑被判定为 drift**（否则第 ④ 条会空洞通过——坑 68 的"前置条件不成立"）；④ 卸载后断言文件**仍在**且用户的 `user-llm` 行还在；⑤ 清理。

**变异验证**：把 `if (drifted.has(rel))` 改成 `if (false)` ⇒ 那条立刻红并报 `survived=false`；恢复后 `installer: all checks passed`。

**⚠️ 代价（要写清）**：这会让卸载"不那么干净"——被 dsh editor 改过的 profile 会留下 `cordis.patch.yml` 并提示手工删除。这是**刻意**的取舍：**宁可留下一个文件并说明，也不要静默删掉用户的配置**。同一天那次事故（把 `临时.md` 归档）已经证明了这类"顺手删/顺手改"的代价（坑 25）。

### ② 文档：`CHANGELOG.md` 的 `[Unreleased] → Added` 把"未完成的功能"写成了已交付

**形态**：拖拽引用在 `[Unreleased] → Added` 里有一条**正面陈述**（"从 Obsidian 的文件树把笔记拖进 dsh 输入框，直接变成一次 `@引用`"），只在括号里留了一句"本版仍不可用，见下方 Fixed 最后一条"。而 `[Unreleased]` 发布时会被 `release.yml` **原样抽成 Release 正文**（`awk` 取 `## [<tag>]` 段落）⇒ 用户会先读到"能拖了"，再读到"但也可能不行"。

**为什么危险**：Release 正文是**用户唯一会读的那一版说明**。把"改好了接收端"写成"功能上线"，会让用户在下一个版本里报一个我们**已经知道**的 bug 并被当成回归。

**修法**：
- 在 `[Unreleased]` 标题**正下方**加一条块级警告（`> ⚠️ 拖拽引用在本版仍不可用…`），并把 Added 那条改名为**「（半个修复，整体仍不可用）」**，正文只描述"客户端半个此前从未被加载、现在会加载了"这个**确实完成**的事实；"松手后草稿为空、尚未判定"单独成条。
- Fixed 里那条重复的警告改为**只补证据**（修前 0 次 / 修后出现 bundle、`__dshMentionInsert` 存在但草稿仍空），不再重复"仍不可用"的结论，并去掉对"下方 Fixed 最后一条"的交叉引用（它已随结构改动失效）。

### ③ 文档：`handoff.md` 的版本横幅会把"工作区版本"读成"线上版本是好的"

`handoff.md` 的横幅写着 `> 当前版本：0.7.8`，而**已发布的 0.7.8 是 dsh 0.1.7 适配之前的形态**（bundle 补丁里没有 preset 声明）⇒ 装它之后**每次新建会话都失败**。此前**只有 `docs/installation.md` 一处**警告"已发布的 0.7.8 不要用"，而 `handoff.md`/`design.md`/`AGENTS.md` 都用"当前版本 0.7.8"的语气描述这批**未发布**的修复 ⇒ 维护者（或 agent）会以为"侧栏新建会话已修好并已发出去"。

**修法**：在横幅下加一段显式说明——**"当前版本 0.7.8"是仓库工作区的版本号，不等于商店/npm 上那份是好的**；并点明本文件与 `CHANGELOG.md` 的 `[Unreleased]` 描述的修复**都还没有发布**，附上 `installation.md` 的用户侧警告。`check-version-consistency` 的横幅锚点不受影响（它只认 `^>当前版本：` 那一行）。

### ④ 文档：三份"活文档"把已完成的事记成待办（更正，不改写正文）

发版前审计发现三处**同族**漂移，都是"一次改动改了代码、没回头改所有引用点"（坑 42）：

- **`handoff.md` §7 内部自相矛盾**：一条写「`web` profile 不会自动装客户端半个…3080 上那个入口从来没被装上过」并给"中"优先级，而同一份清单另一条已标 ✅ 说"native 路径也装客户端半个"。**代码站在后者**：`nativeInstall()` 与 `directInstallProfile()` 两条路径**都**调用 `installClientIntoProfile()`。已把前者改成"已完成（插件引导侧刻意不做）"，并写明它**曾与另一条互相矛盾**——让别人知道这条曾被改过。
- **`pending-decisions-2026-09-26.md` 把已落地的决策列为"待你拍板"**：B2（嵌入 loader 退役）与 B3（声明搬家）当天就已执行，B4/B5 也已选定，而"下一刀建议顺序"还把 B2/B3 列成待做。已加**文档级状态说明**并把对应行改为 ✅，**同时如实写明 B4/B5 实际选的不是"我的建议"那个选项**（B4 选了 `.mjs` 可 import 契约而非纯 `.json`；B5 没把百分比写进 §4）。**刻意不改写正文**：当时建议 X、实际做 Y，本身就是记录。
- **`dsh-0.1.7-adaptation.md` 的 header 说"已落地"、而它的 A1b 验收③ 从未实施**，且 header 第 3 行（44/44）与第 11 行（45/45）**自相矛盾**。已加更正块：门禁总数现为 **51**、"本机跑绿几条刻意不写进文档"、**A1b③ 实测不存在**（`check-patch-yaml.mjs` 只有六类断言，没有 schema 存在性断言）；另点出该文**多处代码锚点已失效**（`preset-sync.mjs` → `channel-owner.mjs`；`syncGlobalPackageLinks` 已删；`decodeZstdSessionLog`/`decodeSessionLog` 现**在** `KNOWN_ESCAPES` 里）。并在 A1b 表格行后就地补了一条"❌ 从未实施"的状态说明——**因为一个指向上游已删除 id 的 patch 行至今仍无任何门禁能拦**。

### ⑤ 本轮实况


`node scripts/run-gates.mjs` → **49/51 ok、2 SKIP、0 FAIL**（两条 SKIP 仍是本机没有已安装 dsh 的 auth e2e 与 agent preset mounts，**不是通过**）。`node scripts/test-installer.mjs` 单独跑：`all checks passed`。


## 2026-09-26 · 发版前审计（第二轮）：loader 行被追加到 `[]` 之后 ⇒ profile 起不来 + `--dry-run` 其实会改盘

### ① 真缺陷：往 dsh 自己的 `[]` 空文档后面追加 patch 行，产生两个根节点

**形态**：dsh 给新 profile 写的 `cordis.patch.yml` 模板（`dsh-app-boot` 的 `initProfile`）以**空根数组**结尾：

```yaml
# Your patch layer for this dsh profile, applied after every bundle layer:
# …
[]
```

而 `install-into-profile.mjs` 插入客户端行时是在**文件末尾追加**。`[]` 是**一个完整的文档节点**，在它后面再写 `- insert:` 就是**同一文档里的第二个根节点**、且没有 `---` 分隔 ⇒ 硬 YAML 错误。

**实测（用仓库自己的 js-yaml，2026-09-26）**：
```
load()    → YAMLException: end of the stream or a document separator is expected (9:1)
loadAll() → 同样的错（不是"多文档"，是语法错）
对照组：同样的行追加到"只有注释"的文件 → OK，解析为 [{insert:[{id:…,name:…}]}]
```

这就是 `dsh/profile/cordis.patch.yml:15-22` 记为**致命**的那个形状（`整个 profile 拒绝启动`），与坑 88（一行被注释吞掉让整个 profile 起不来）同族。触发面是 **`web` 这类"没有 overlay、只能写自己那一层"的 profile**——正是 2026-09-26 那轮为了"两侧通用"新开的路径。

**为什么没有任何门禁发现**：唯一的守卫 `check-client-package-layout.mjs` 当时断言的是
`check('the scaffold content survives the insert', layer.includes('[]'))` —— 它**要求那个 `[]` 留下来**，也就是说**把缺陷当成了期望**（同族：坑 89 的"把 bug 写成期望"、坑 96 的"门禁给坏通道盖章"）。它只做子串检查，**从不解析**这一层。

**修法**：新增 `spliceIntoPatchLayer(current, row)` —— **替换**空文档而不是追加：
- 找 `[]` 所在行；只有**它前面全是空行/注释**时才认定为"空文档"（避免误伤后面某处的 `[]`），此时丢掉该行、把 row 接在它前面，**模板的注释说明因此保留**；
- 否则（已存在真实 op，即别人编辑过的 profile）按原样追加。

**守卫改成解析**：`check-client-package-layout.mjs` 的副标题断言换成两条——`load(layer)` **必须不抛**、并断言解析出来是**顶层数组**且其中 `insert` 真的带 `CLIENT_INSERT_ID`/`CLIENT_PKG`。为此该守卫新增 `js-yaml` 依赖（仓库已有，devDependency）。

**变异验证**：把 `spliceIntoPatchLayer` 中的替换分支改回 `current.replace(/\s*$/, "\n") + row` ⇒ 两条断言立刻红，报的正是 `end of the stream or a document separator is expected (7:1)`；恢复后 `client-package-layout: ok`。

### ② 真缺陷：`--dry-run` 承诺"不碰文件系统"，实际会改两处

- `repairProfileManifest()` **无条件写入**。它修的是"有 `name` 缺 `version`"的 manifest —— 而这正是**用户手改过**的 profile 才会出现的形状。于是 `install --dry-run` 会把它改写掉。修法：函数接收 `options`，`options.dryRun` 时不写、只打印 `[dry-run] 会补上缺失的 name/version`。
- `--direct` 通道在 dry-run 下**真的调用** `installClientIntoProfile()`：拷包进 `node_modules/`、写 `.dsh-client-panel/`、改 `package.json` 的 `dependencies`。它没有自己的 dry-run 模式，所以唯一正确的做法是**不调用**。

**守卫**：`test-installer.mjs` 新增三条，判据是**整棵树的字节**而不是某一个文件（因为这个缺陷的形态就是"变的是别的东西"）：先给 profile 造出"缺 version"这个可修状态（否则 no-op 会**空洞通过**——坑 68 的"前置条件不成立"），快照 → 跑 `--dry-run` → 再快照，断言**零改动、零新增**，并断言那个 manifest **仍然是缺 version 的**（证明夹具真的能失败）。

**变异验证**：把 `options.dryRun` 的早退改回写入 ⇒ 两条红，第一条明确指出 `changed=1 first=…\package.json`；恢复后 `installer: all checks passed`。

### ③ 本轮实况

`node scripts/run-gates.mjs` → **49/51 ok、2 SKIP、0 FAIL**（两条 SKIP 仍是"本机没有已安装的 dsh"的 auth e2e 与 agent preset mounts，**不是通过**）。修 ① 之后 `check: client package layout` 从"钉着缺陷的绿"变成"解析通过的绿"。


## 2026-09-26 · 发版前审计：声明标记被截断（真缺陷，已复现）+ 冷启动 native install 丢客户端半个 + 两处**误报**的自我更正

**起因**：发版前按"潜在 bug 与文档漂移"过一遍。本轮最大的收获不是找到缺陷，而是**区分了"我推断门禁会红"与"门禁真的红"**——我起初报了两条门禁红，实跑后**两条都是我误报**。先把更正写在前面，因为它们比结论更重要。

### ① 更正：两处门禁红是我误报，代码没错、文档也没错

- **版本横幅**：我曾判定 `check-version-consistency.mjs` 必然红，理由是它的正则 `/^>\s*当前版本：…/m` 会取到 `docs/handoff.md:159` 里**示例**代码块的 `0.7.5`（缩进三空格）。**错在"允许前置空格"这个前提**：`^>` 要求 `>` 就是行的第一个字符，三空格缩进的行**根本不匹配**，所以它取到的是真实的 `handoff.md:4`（`> 当前版本：0.7.8`）。实跑：`EXIT=0`，四处 `当前版本`/`版本` 全部 OK。
- **陷阱计数**：我曾判定 `check-doc-counts.mjs` 会因为陷阱 63 里那个顶格编号行而把"陷阱 1"算两遍（101 项 + 重复）。**实测抽取结果是 100 项、1..100 无重无缺**。实跑：`EXIT=0`。我从这个错里学到一条可复用的纪律：**要判断一个正则的行为，就把它跑一遍，不要靠读**——我用同一个正则写了个 6 行的复现脚本，一次就把两个错误都推翻了。

**残留的真问题（低危，未改）**：`check-doc-counts.mjs` 的文件头声称它断言"numbering must be **1..N** with no repeats and no gaps"，而第 66–79 行实际只查**重复与缺口**、**不查顺序**。实测陷阱表里 **73 排在 72 之前**（1..100 的集合完整，所以门禁绿）。要么把注释改成"集合完整"、要么补一条顺序断言——**不要**只改其中一半。

### ② 真缺陷 1：生成声明的 END 标记被截断 ⇒ 第二次 `install --direct` 往 YAML 里写进一行裸 `<<<`

**形态**：`scripts/lib/preset-declaration.mjs:45` 的权威常量是
`'# <<< END GENERATED agent-preset declaration <<<'`（**带尾部 ` <<<`**），而 `dsh/install.mjs` 与
`obsidian/main.template.js` 各硬编码了一份**截断拷贝**（`…declaration`，无尾部 ` <<<`）。
`stripPresetDeclaration()` 用 `to + DECL_END.length` 来切块 ⇒ 少切 ` <<<` 四个字符 ⇒
写回时把 ` <<<` 留成**一行裸的根级 YAML token**。第二次 `install --direct` 还会用短标记**重新写入**声明。

**实测复现（本机，2026-09-26）**：连做两次 `install --direct`，同一份 `cordis.patch.yml` 的尾部从

```
            excludePatterns: ['.obsidian', '.trash', '.git', 'node_modules']]
# <<< END GENERATED agent-preset declaration <<<
```

变成

```
            excludePatterns: ['.obsidian', '.trash', '.git', 'node_modules']]
# <<< END GENERATED agent-preset declaration
 <<<                                  ← 裸 token
```

而 `dsh/profile/cordis.patch.yml:15-22` 恰好把这个形状记为**致命**（`YAMLException: end of the stream or a document separator is expected`，整个 profile 拒绝启动）。触发面：**任何 native install**，以及**第二次 `--direct`**（第一次是干净的，这解释了为什么它长期没被发现）。

**为什么"全绿"没拦住**：`scripts/test-installer.mjs` 的 `no drift … cordis.patch.yml`（第 160 行那对、第 165 行断言）**本来就是红的**——本轮开始时 `node scripts/test-installer.mjs` → `installer: 1 check(s) failed`，唯一红项正是它。所以这不是"加一条新守卫"，而是**一条早已存在的守卫在报一个没人跑的真缺陷**。

**修法（两处，都改成引用权威常量）**：
- `dsh/install.mjs`：`import { DECLARATION_BEGIN, DECLARATION_END } from "../scripts/lib/preset-declaration.mjs"`，`DECL_END`/`ensurePresetDeclaration` 的局部 `begin`/`end` 全部改用导入值。**不再有第二份字面量可以漂移**。
- `obsidian/main.template.js`：模板在插件 bundle 里求值、**不能 import**，所以保留字面量，但补成完整形态**并写明"必须与 `preset-declaration.mjs` 的两个常量相同；要改一起改"**。它是**运行期**路径（插件每次起服务刷新声明），与安装器同一形状 ⇒ 同一个坑。
- `scripts/test-installer.mjs`：**它的夹具也硬编码了截断标记**（第 285 行），于是 `staleBlock` 比真块短一个 ` <<<`。修完 `install.mjs` 后这条立刻变成**假失败**（`returned false`）——这正是"标记字面量在测试里和生产代码里一样会漂移"。现在同样从 `./lib/preset-declaration.mjs` 导入。
- `main.js` 已按 §3.1 重建并提交。

**变异验证**：把 `install.mjs` 的 `DECL_END` 改回截断字面量 ⇒ `test-installer` 立刻红且**只红那一条**（`[FAIL] no drift …cordis.patch.yml`）；恢复后 `installer: all checks passed`。

**一度想走的错路（记下来）**：那条断言红了之后，最省事的"修复"是把它放宽成前缀匹配（`repo content is a prefix`——第 152 行那段注释记录的旧做法）。那会**重新盖住**这个 YAML 损坏。**红的第一假设是缺陷，不是夹具太严。**

### ③ 真缺陷 2：冷启动 native install 装不上记忆面板的客户端半个（静态判定，**未经运行时验证**）

**形态**：`commandInstall` 里 `nativeInstall(...)`（第 678 行）**先于** `writePosture(...)`（第 679 行）执行，而 native 通道**只有** `writePosture` 会创建 `<profile>/cordis.patch.yml`；`nativeInstall` 内部在 dsh `plugin add` 之后才调用 `installClientIntoProfile`。于是**冷启动**时那个文件还不存在 ⇒ `install-into-profile.mjs:184-188` 直接早退（`没有 cordis.patch.yml`）⇒ 客户端半个（记忆面板 + 拖拽引用的接收端）**根本没装**，而命令照常打印 `Done (native)`、`exit 0`。只有**第二次**安装才补上。这与坑 97（冷启动第一次必坏、第二次就好）是同一族。

**修法**：把"写 manifest 锚点 + 铺 `cordis.patch.yml`"前移到 `nativeInstall` 内、`installClientIntoProfile` **之前**（`if (!options.dryRun)` 保护，dry-run 语义不变）。这样**取消前置条件**，而不是把它写进注释。`--direct` 通道不受影响（它在更早的 `directInstallProfile` 里铺 `notes-assistant.patch.yml`，所以那条路径本来就是好的——这也是为什么这个缺陷只在 native 冷启动出现）。

**证据边界（必须说明）**：本机没有可用的 pnpm/dsh 来跑真正的 native 安装（`dsh plugin add` 需要它们），所以这条**只做了代码与顺序的静态确认**：
- 顺序是显式的（678 行 vs 679 行，`writePosture` 是 native 通道唯一的 `cordis.patch.yml` 写入点）；
- 早退分支是显式的（`install-into-profile.mjs:184-188`）；
- 失败只记日志（`install.mjs:513-517` 只 `log`，随后 `return true`）。
⇒ 判定为真，但**修法的运行时验证尚未取得**。下一次在装了 pnpm 的机器上，验收动作是：**清空一个临时 `DSH_HOME`，跑一次 `node dsh/install.mjs install --profile web`，检查 `<home>/profiles/web/node_modules/@dsh-math-memory/` 存在且 `cordis.patch.yml` 里有客户端行**。在没有这一步之前，不要把它记成"已验证"。

### ④ 真缺陷 3：用户文档教了一个**不存在**的 flag，且它会静默装错 profile

`docs/installation.md:85` 曾写 `dsh-math-memory install --native`。`--native` 在全仓**只有这一处**（`dsh/install.mjs` 的参数解析没有它、`--help` 也没有），而且那个解析循环**没有 else、不报错** ⇒ 未知参数被静默忽略，`--profile` 缺省为 `notes-assistant` ⇒ 命令把客户端半个装进**侧栏那个 profile**，而 `web` 依旧没有面板——正好是那一节想解决的反面且毫无提示。已改成 `node dsh/install.mjs install --profile web` 并就地写明理由。

**顺带记一条**：这个缺陷的真正放大器是"未知参数静默忽略"。给 `parseArgs` 加未知参数报错是独立且值得做的加固（今天踩到的是 `--native`，下次是别的）——**未做**，登记在 `handoff.md` §7。

### ⑤ 本轮同时发现（更严重）：**工作区里本来就有 14 个文件未提交**

`git diff --stat` 在本轮改动之前就显示 `dsh/host/memory-admin.mjs`、`scripts/test-memory.mjs`、`scripts/check-doc-consistency.mjs`、`scripts/test-panel-routes.mjs`、`README.md`、`README.zh.md`、`ARCHITECTURE.md`、`README.i18n.yaml`、`docs/handoff.md`、`docs/memory/README.md` 等已被修改。**这些不是本轮的改动**，本轮只碰了 `dsh/install.mjs`、`obsidian/main.template.js`、`main.js`、`scripts/test-installer.mjs`、`docs/installation.md` 与本文。提交前请先确认那 14 个文件的意图，别把它们与本轮修复混进同一个提交。

### ⑥ 门禁实况（本机，2026-09-26）

`node scripts/run-gates.mjs` → **48/51 ok、2 SKIP、1 FAIL（即 ②，已修）**。修完 ② 后 `test-installer` 单独复跑为 `all checks passed`。
- **2 条 SKIP 都不是通过**：`test: panel auth e2e` 与 `test: agent preset mounts` 都因"本机没有已安装的 dsh + notes-assistant profile"声明跳过 ⇒ 它们**一条都没比**（坑 98 的三态汇总在这里救了场）。
- **427 项有守卫背书**：本机 `test: memory regression (427/427 checks)` 实测通过，5 处文档锚点由 `check-doc-consistency.mjs` 与该运行期计数比对，所以 `handoff.md` §3 里的 `240/240`、§1 banner 里的 `376` 是**过期数字**（要改成 427 或改成不写数字），但 427 本身是对的。


## 2026-09-26 · 0.1.7 适配收口：三条激活形态全坏，而"全绿"里含一条 0/0 断言的门禁

**状态**：已实施，三个新门禁 + 两个重写门禁，全部做过变异验证。
**背景**：09-25 那一轮把 preset 迁成"声明 + 把体文件铺进 profile 目录"（见下一节）。本轮做的是
**真机复验**——而它发现：**仓库全绿、发布面却是坏的，而且坏的不止一处**。

**① 三条激活形态，只有一条是好的（实测）。**

| 形态 | 结果 | 根因 |
|---|---|---|
| Obsidian 引导（profile 名 = `notes-assistant`） | ✅ 好的（唯一） | 硬编码的 profile 名恰好等于它自己创建的那个 |
| `dsh plugin --profile web add dsh-math-memory`（`docs/installation.md` 推荐的那条） | ❌ `agent-preset/invalid` | 宿主把体文件铺进 `profiles/notes-assistant/`（常量），声明却活在 `profiles/web/` |
| 任意 profile 的**冷启动第一次** | ❌ 同上；**第二次就好** | registry 在**宿主行还在 import 自己**时就挂载了 preset 的 `plugins` 行 |
| `dsh-math-memory install --direct` | ❌ 同上 | 体文件清单四份，这一份**缺两个文件** |
| npm `latest`（0.7.8，发布件） | ❌ `agent-preset/not-found` | 适配只在工作区，没发版 |

四种失败的**症状完全一样**（`session/create` → `agent-preset/invalid` 或 `not-found`，**启动日志零输出**），
所以只能靠差分实验区分。关键测量：把体文件手工补进 profile 目录 → 立刻 `ok:true`（确立 `--direct` 的因果）；
把 preset 入口行从 `./math-memory.mjs` 改成包内 specifier → **冷启动一次就通**（确立冷启动那条的因果）。

**② 为什么"45/45 全绿"没拦住。** 09-25 的 `$DSH_HOME` 事故把现场清掉之后，
`test: deployed profile accepts a session` 的前置条件永久不成立 ⇒ 打印 SKIP 并 `exit 0`、**0/0 断言**；
而 `run-gates.mjs` 只按退出码统计，把它算成通过。同时 `test-installer.mjs` 断言的是**已退役**的
`.agent-presets/notes-assistant/*` 布局 ⇒ **它守着一个已经没人读的目录**，并给坏的 `--direct` 通道盖章。
"清单与声明对得上"那条断言只比对两个字符串，看不见 `install.mjs` 那份缺项。

**③ 修法：一个组合、两种 name 形态，各配一条通道。**
- **bundle 通道改用包内 specifier**（`dsh-math-memory/dsh/preset/math-memory.mjs`）。包本来就是
  `dsh plugin add` 装进 `profile/node_modules` 的，**不需要任何东西先存在** ⇒ 冷启动无竞态；
  同时它对 profile 名**完全免疫**（那条硬编码路径随之删掉，宿主插件不再铺体文件）。
- **离线通道保留 `./name`**（Obsidian 引导、`install --direct`）：这两条**在 dsh 启动前**就把体文件写进
  profile 目录，相对形态反而更直接。
- 两种形态由**同一次生成**产出（`build-preset-declaration.mjs` 的 `localPrefix` 参数），
  由 `check: preset body lists agree` 分别钉住；**手改生成块会红**。

**④ 体文件清单收敛到一处 + 客户端包的传递闭包。**
- 权威清单 = `preset-deploy.mjs` 的 `PRESET_BODY_FILES`，而判定它是否**完备**的判据是
  `dsh/preset/math-memory.mjs` 的**相对 import 闭包**；`install.mjs` 与 `main.template.js` 的清单
  由同一条门禁比对（这次漂移就发生在这两份里）。
- 记忆面板客户端半个的包，原来把宿主入口拷到包根 + 手挑四个兄弟文件；`host/index.mjs` 在 0.1.7 多了
  一个 `../preset/preset-deploy.mjs` 之后，**包根本 import 不起来**（`ERR_MODULE_NOT_FOUND`），
  而安装器打印的是"包已就位"。现在按 `collectDshImportClosure()` 复制整条闭包、入口落在 `host/index.mjs`，
  门禁**真的 `import()` 一次产物**（两个宿主半分支各一次）。
- 顺带修掉 `presetBodyDeployed()` 里未 import 的 `existsSync`（零调用方 ⇒ 没有任何门禁执行过它，见坑 95）。

**⑤ 门禁自证：三态汇总 + 自带前置条件。**
`run-gates.mjs` 现在区分 `ok` / `SKIP` / `FAIL`，并**列出被跳过的门禁名与原因**（`__SKIP__` 是套件声明的
唯一标记）。`test: deployed profile accepts a session` 被换成
`test: self-provisioned profile accepts a session`：它**离线**装一份 bundle 形态的 profile
（`node_modules` 也是拷的，不用 pnpm、不联网），profile 名**故意不叫** `notes-assistant`，
冷启动一次再建会话 —— 上面三条坏形态一网打尽。变异验证：把 bundle 声明改回相对形态 → 该门禁 8/10 红、
`session/create` 报 `agent-preset/invalid`；把 `install.mjs` 清单去掉体文件 → `check-preset-body-lists` 红；
把闭包截断成只剩入口 → `check-client-package-layout` 红。三条都恢复后全绿。

> **与 09-25 那一节的关系**：那一节的"模块铺进 profile 目录（npm 宿主插件与 Obsidian 引导共用）"
> 只对离线通道继续成立；bundle 通道改成 specifier，理由就是本节的冷启动测量。历史记录不改写。

**⑥ 记录纪律的欠账也还了。**
[`dsh-0.1.7-adaptation.md`](dsh-0.1.7-adaptation.md) 的 A1b 验收③（让 `check-patch-yaml` 断言 patch 行 id
在当前 schema 里存在）**从未实施**，仍列为未做；`build-preset-declaration.mjs` 与
`lib/preset-declaration.mjs` 的注释引用了一个**不存在**的 `check-preset-declaration.mjs`——现在真正的守卫是
生成器自己的 `--check`，并已注册为门禁。

**⑦ 插件管理页的卡片素材（icon / locale）。**
0.1.7 的插件管理页用三样东西画一张卡片：`package.json.icon` 与 `<pkg>/locale/<lang>.json` 的
`meta.title`/`meta.description`。本插件此前**一样都没声明** ⇒ 卡片只有包名、没有图标。
三种错法全是**静默降级**（locale 缺失 → 回退英文；字段类型不对 → 一条 `metadataError`；
图标不合格 → 保留默认图），"文件在不在"式的检查一个都抓不到。落地：`locale/en.json` +
`locale/zh.json` + `icon.svg`，并把它们加进 `package.json` 的 `files`
（发布集由 `check-release-paths.mjs` 钉住，所以那条守卫的 `EXPECTED_FILES` 同批改并写了理由）。
新增门禁 `check: plugin manifest meta (icon/locale)`：跑 **dsh 自己的读取器**
（`dsh-app-boot` 的 `readPluginMeta`）并断言**中英标题不同**（证明 `zh.json` 真的被读了，而不是
回退成英文也算过）。变异验证：移走 `locale/zh.json` → 两条本地化断言红；`icon` 改成绝对路径 →
4 条红，含 dsh 原文 `icon must be a relative file path`。

> **一处刻意不改**：`dsh.engines.dsh` 留着。0.1.7 的兼容门禁只读 `peerDependencies`，
> 所以它确实是**惯例元数据**；但生态里的插件（`@linxin666/*`、`@deepseek-ai/dsh-web-app`）
> 都同时声明两者，而本仓的 `check-version-consistency.mjs` **刻意断言两者都存在且相等**。
> 为了"纯"而删掉一个全生态都在写的字段，换不来任何可判定性的提升，反而会让那条一致性守卫
> 失去一半断言目标。误读风险改由文档承担（`dsh-0.1.7-adaptation.md` §4.4(a) 已写明门禁读的是
> `peerDependencies`）。

**守卫**（2026-09-26 补）：`test-agent-preset.mjs` 从 16 项增到 **19** 项——它此前只"建会话"、
**从不发一轮消息**，所以"请求准备阶段失败"对它完全不可见（这个故障期间它在 50/50 里是**绿的**）。
新增两条**静态**前置断言，覆盖今晚这类里可静态判定的两种形态：
① 已部署 profile 的清单必须声明非空 `name` **和** `version`（缺 version = 每轮请求准备阶段就炸）；
② 已部署 overlay 里每个**相对行**都必须有对应文件（"行在、文件不在"是同一族事故，`session/create`
回 `agent-preset/invalid` 而启动时不打印任何东西）。
**变异验证**（临时 home 造坏形态，不碰真实 profile）：M21 删掉清单的 `version` ⇒ 那条红，
其余仍绿；M22 塞一行指向不存在文件的相对行 ⇒ 那条红。还原后 19/19 绿。
⚠️ 这两条**不能**替代"真发一轮消息"的端到端验证（那要真 API、会花 token）。

## 2026-09-26 · 发版验收：用 dsh 推荐的方式（`dsh plugin add`）真装一遍 —— 新增可复用探针

**为什么**：已有的 `test-real-profile-accept.mjs` 是**离线复刻** bundle 形态（把包拷进 `node_modules`），
它证明"包内的东西对不对"；**推荐路径本身**（pnpm 装完 profile 的 `bundles`/`dependencies`/`dsh.bundle.patch`
是否闭合、起不起得来、preset 挂不挂得上、卸载干不干净）此前**没有门禁覆盖**。

**新增** `scripts/qa/release-accept.mjs`（全部在临时 `DSH_HOME` 里做，不碰真实环境）：
1. `dsh plugin --profile web add file:<repo>`（`dsh plugin` 是 pnpm 的薄封装）；
2. 逐条断言：profile 的 `dsh.profile.bundles` 含本包、`dependencies` 声明了它、包真的进了 `node_modules`、
   包内声明了 `dsh.bundle.patch`、插件管理页卡片要的三样（`icon` + `locale/zh.json` + `locale/en.json`）都在；
3. 起 dsh（`--no-open --port 0`）→ 握手拿 cookie → `agentPresets/list` → `session/create`；
4. `dsh plugin rm` → 断言 bundle 行消失，并**列出卸载后仍存在的条目**。

**实测结果（本机）**：**全部通过** ✓ —— `bundles = [@deepseek-ai/dsh-base, @deepseek-ai/dsh-web-app,
dsh-math-memory]`、`session/create` 返回 `ok:true`；卸载后只剩 profile 自己的脚手架
（`cordis.yml` / `cordis.patch.yml` / `package.json`，那是 dsh 的 pocfile init 产物，不是本插件的东西）。
顺带在 roster 里看到**精简后的新描述**已经生效 ✓。

**踩到并值得写进文档的一点**：**profile 名很重要**。第一次我用自定义名（`--profile release-accept`）跑，
`dsh plugin add` 成功、bundles 也写了，但启动日志说
`2 entries did not activate / math-memory-host … pending (waiting for services: webServer, workspaceRegistry) /
preset-notes-assistant … pending (waiting for service: agentPresets)` —— 因为自定义 profile 没有 web 栈
（缺 `@deepseek-ai/dsh-web-app`）。改成文档里那条命令用的 `web` 之后一切正常。所以探针固定用 `web`，
并把这条写进 `docs/installation.md`。

## 2026-09-26 · 发版准备：preset 描述精简 + 顺手挖出"存量安装的声明永不更新"

**（1）preset 描述精简**（`dsh/preset/preset.yml`）：原来是一整句把全部功能与实现细节都塞进去的长描述
（BM25 排序、tag 枚举、`note_create` 拒绝覆盖、ISM 式维护…），在 preset 选择器里读起来很累。改为一句：
「面向数学类笔记的最小 agent：专用笔记工具（note_recall 统一检索）+ 跨会话分层记忆 + 每日记忆体检。
试做型，记忆架构仍在演进。」细节留给 README 与文档。

**（2）顺手挖出的真 bug**：`preset.yml` 的描述会进**生成的声明块**，而 B3 的修复是**只增不改**
（"已声明 ⇒ 一律不动"）⇒ **已装用户的声明永远停留在旧文本**，改了描述也升不上去。这次一改描述，
`check: preset declaration is current` 与 `test: agent preset mounts` **立刻把这件事指出来**
（后者读的是**真实部署**的 profile 层 ⇒ 它说"profile 层没有声明"——其实是**旧**声明）。
修法：两块标记之间是生成物 ⇒ **原位替换**；块外的用户自有行不动。两个写入方（`dsh/install.mjs` 的
`ensurePresetDeclaration`、插件的 `ensureProfileDeclaration`）都改了。

**守卫与变异**：`test-installer.mjs` 加 3 条——**旧块被刷新**（含"块外用户行必须活下来"与"第二次调用是
no-op"）。**变异 M44**：把"块已存在就返回 false"（= 旧的只增不改）打回去 ⇒ 刷新那条立刻红。
实测：`node dsh/install.mjs install --direct` 打印 `[preset] 已把 preset 声明补进 profile 自己的 patch 层`，
之后 `51/51` 全绿。

**教训**：声明生成物住在"我们不重写的文件"里（B3 的正确决定）之后，**"生成物会过期"这件事必须有更新路径**，
否则"只增不改"会从保护变成冻结。这一条以后遇到同类结构（生成的块 + 用户可编辑的宿主文件）都适用。

## 2026-09-26 · D2（第二步）：设置页的写操作改走 HTTP——一条写路径、一个信任边界

**为什么**：第一步把服务端路由补齐后，设置页的五个记忆类写入**仍在进程内**直接调 `MEMORY_ADMIN.*`：
同一个动作两条写路径、两个信任边界，而**进程内那条没有 token 墙、没有 Origin 检查**（面板那条有）。
D2 折中案要的正是：设置页**只读留进程内**（读文件不产生副作用 ✓），**写全部走 HTTP**。

**做法**（`obsidian/main.template.js`）：
- 删掉模块级四个进程内写包装（`setCapturePolicyMode` / `setSessionCaptureMode` / `setMemoryBudgetMode` /
  `setMemoryFlagMode` —— 查证后确认只有设置页在用）。
- 设置页里新增 `panelWrite(path, body)`：POST `http://127.0.0.1:<settings.port><path>`，
  带 `x-dsh-token: linkServer.token`（与侧栏反代为 `/memory-panel/*` 盖的是同一个 token）；非 2xx 或
  `ok !== true` 一律**报错**，空响应明说"服务可能没起来"。另加 `writeOrNotice()`：成功给 Notice，
  失败给一条**点名路由与原因**的 Notice ⇒ **绝不假装写入成功**（坑 44 的同族）。
- 五处改走路由：`/config-flag`（记忆总开关、体检自动归档）、`/capture-policy`（四个策略档）、
  `/session-capture-toggle`、`/injection-budget`。三处调用点原本就有 `try/catch` + Notice ⇒ 只换调用行。

**守卫与变异**（`test-panel-routes.mjs` 59 → **62**，产物级断言，因为这段在生成的 `main.js` 里，测不了 import）：
① 设置页确实走四条路由；② **插件里不许再有任何 `MEMORY_ADMIN.set*` 进程内写调用**；③ 写路径确实 POST 到
loopback 且带 token。**变异 M43**：把 `/injection-budget` 那处改回 `MEMORY_ADMIN.setMemoryBudget(...)`
⇒ ② 立刻红 ✓。

**代价（诚实说）**：现在设置页改记忆设置**要求 dsh 服务在运行**（以前进程内写入在服务没起来时也能生效）。
换来的是：一条写路径、同一个 token/Origin/root 锚定，且失败**会说出来**——服务没起来时你会看到
"改动没生效 —— /memory-panel/config-flag HTTP 0：空响应 —— 服务可能没起来"，而不是改了却毫无效果。

`node scripts/run-gates.mjs` = **51/51**；`main.js` 重建（761,115 B）。

## 2026-09-26 · D2（第一步）：写操作的服务端路由——`/config-flag` 与 `/injection-budget`

**为什么**：D2 选的是折中案（设置页**只读留进程内**、**写操作全走 HTTP**）。现状是设置页的记忆类
写入**在进程内**直接调 `MEMORY_ADMIN.*`，于是同一个动作有两条写路径、两个信任边界，而只有一条被测过。
第一步先把服务端补齐（第二步再改设置页，见下）。

**新增两条路由**（照抄面板既有的守卫形状：loopback + Origin + token + **服务端锚定的 root**）：
- `POST /memory-panel/config-flag`：`{ field, enabled }`，字段走**白名单**（`enabled` / `autoArchive`，
  在 `setMemoryConfigFlag` 里判），越界字段是 **400**，绝不插值；
- `POST /memory-panel/injection-budget`：`{ tier }`，只接受 `compact` / `standard` / `rich`。

契约 `profile-contract.mjs` 的 `PANEL_ROUTES` 同步加这两条（门禁 PINNED-4 会比对契约与面板源码 ✓）。

**测试**（`test-panel-routes.mjs` **53 → 59**）：允许字段能翻、越界字段 400、**调用方自带 root 无效**、
已知档位能写、未知档位 400、**未配置 root 时拒绝**（AGENTS.md §6 明确要求"未配置"分支必须有测试）。

**一个诚实的覆盖边界（M42 没红）**：我把新路由改成 `String(body.root ?? root)` 想让它红，结果仍 59/59 ——
因为调用方给的 root 在**共享的上游门**（`resolveAllowedRoot` + `root === ''`）就被 403 拒了，路由根本没执行。
**这正是想要的架构：锚定一处，而不是每个路由各锚一次**（per-route 锚定才是"漏一个就破防"的形状）。
所以这条测试锁的是**性质**（外部 root 不产生任何写入），而"把锚定改坏"的变异由 §2 那组既有断言负责。

`node scripts/run-gates.mjs` = **51/51**；`main.js` 重建（759,658 B）。

**流程失误（记一笔，防复发）**：路由断言从 53 增到 59 之后，`check-doc-counts` **先报了红**，而我**在修文档之前
就提交了** —— 那一步的提交事实上处于"门禁红"状态，违反了我自己给这个目标定的"每步全绿"。修的时候还漏了
`ARCHITECTURE.md` 与 `docs/handoff.md`（后者两处、措辞不同）⇒ 连续三次"提交后才修"。**教训**：计数类连带的
正确顺序是 `跑门禁 → 看它点名的每一处 → 全改 → 再跑一次确认 51/51 → 才提交`，而不是"先提交再补票"。
顺带把 `handoff.md` 里"四条写入型端点"这种会腐烂的表述改成"写入型端点"。

## 2026-09-26 · P5-A：卡级矛盾检测（只报不改）——先做判据与体检接线

**为什么先做这一半**：`docs/note-noise-and-memory-fidelity-2026-09-26.md` 的 P5 有两半——① 卡级矛盾检测
（只报不改）；② 单源老化降权（要动 `hookPrior`，会移动既有排序，必须先过 `retrieval-v3 §7.5` 的门槛
"Direct 数不降且排名均值不升"）。先做①：它**零排序风险**，且正对"越看越乱"那个症状；②等你拍板单独做。

**判据**（`findContradictions`，纯函数）：
- **同一 signature**（`hook.pattern` / `hook.techniques`，≥6 字符 —— 与既有的 `findCorroboration` 同一门槛）；
- 两条卡的一行结论（索引里那个 `|一句话` = 卡片的 `title`）**极性相反**（一边含 不要/不用/避免/禁止/
  不能/不应/不得/并非/不是）；
- 且两者**共享至少一个 2-gram**（汉字 bigram / ≥3 字母的拉丁词）—— 这条是防"同一 signature 下的无关一行"
  被凑成一对（宁可漏报不误报）。
- **只报不改**：不重写任何卡、不动任何排序。报告里进 `sections.conflicting`（≤10 对）与清单
  「互相矛盾（只报不改，需你判断信哪条）」，位置与 `unverified`/`待重审` 同族（都在改进类清单之前）。

**踩到的三个坑（都记下来）**：
1. 我一次"空编辑"（本意是插入、结果删掉了行尾换行）把 `hubs:` 吞进了上一行注释 ⇒ 语法错误。教训：
   编辑失败后不要用"无害的小改"重试，要看清楚再动。
2. 第一次测试写 `buildAuditReport(root, {})` ⇒ 函数返回 `sections.conflicting: []`。根因：审计里的
   `hook` 来自**注入的** `helpers.parseHookFrontmatter`（`math-memory.mjs:2267`），`{}` 会让所有卡的 hook
   为 null ⇒ 一切依赖 hook 的 section 都是空的。传真解析器即通过 —— 这条写进了测试注释。
3. 断言写成 `a.rel === 'c-a.md'`，而真实 `rel` 是完整路径 `.deepseek/memory/records/c-a.md`。

**变异**：**M39**（拿掉极性检查 ⇒ 两条否定性断言红）、**M40**（删掉清单里的矛盾行 ⇒ 该断言红）。

**日记**：`topic` 其实不是卡片字段（那是 memo 的）⇒ 判据锚在 signature 上，比原方案更窄（正是我们要的）。

**注入侧（第三步，同一天）**：records 索引行会在**两条都标**上 `⚠️与[[另一张]]矛盾` —— 模型于是知道
"这两条打架"，而不是被同时喂两条都当真的结论。实现上把每行的元信息读**一次**（`indexLineCardInfo`：
证据等级 + 这句话 + `hook` signature）供证据标记与矛盾检测共用；矛盾标记加在**预算走完之后**（成对关系要
等所有保留行都确定），所以矛盾行可能比该档超约 15 字符 —— 这是刻意的：硬上限 18000 离得很远（实测 4088），
且对数上限 10，而坑 47 说边界门控**要说话、不能悄悄丢**。

**这一步暴露的判据问题（很有价值）**：负例断言当场抓到我的规则**太松** ✗ ——
`不要用洛必达处理不定式` 与 `先用洛必达化简再求极限` 只共享「洛必+必达」（=**一个词**）就被判成矛盾。
于是把共享门槛从"≥1 个 2-gram"提到**"≥3 个 2-gram"**（一个三字词正好产生两个 2-gram ⇒ 两个 2-gram 只等于
"共享一个词"，太弱；三个意味着至少两个词或更长的共同片段）。收紧后：真阳性保留、近似项不误报 ✓。

**变异**：**M39**（拿掉极性检查 ⇒ 否定性断言红）、**M40**（删掉清单里的矛盾行 ⇒ 红）、
**M41**（关掉注入侧的标记 ⇒ 正向注入断言红）。

**踩到的第四个坑**：`pattern` 的正则我写了 `$` 却**没有 `m` 标志** ⇒ `$` 只匹配整串末尾，于是中间那行
`pattern:` 静默不匹配、注入侧一条标不出 ✗（注入测试抓到的）。

`node scripts/run-gates.mjs` = **51/51**（测试 418 → **426**）。

## 2026-09-26 · 设置页：补上两个"只能手改文件"的开关 + 描述瘦身

**背景**：`docs/settings-surfaces-2026-09-26.md` 取证时发现两件事——(a) `enabled`（记忆总开关）与
`autoArchive`（体检是否自动归档低效用卡）**没有 UI 入口**，只能手改 `.deepseek/config.md`；(b) 用户反馈
设置页有些项的描述"像把更新改动都放进去了"。

**(a) 新增两个开关**（提交 `feb6768`）
- 宿主新增 `setMemoryConfigFlag(root, field, on, fallback)`：照 `setMemoryBudget` 的形状（缺失时用模板
  兜底、只改 frontmatter 一行、**写完读回校验**——坑 44）。
- **字段走白名单**（`MEMORY_CONFIG_FLAGS = enabled / autoArchive`）：`field` 会进
  `setTopField` 的 `new RegExp("^" + field + ":")`，元字符或换行能改到无关行 —— 与 capture-policy 路由防的
  是同一个东西 ⇒ 不插值，直接拒绝。变异 **M38**：拿掉白名单检查 ⇒ 两条拒绝类断言红。
- 登记进**内嵌加载器的宿主绑定白名单**（模板里那条 `return { … }`）——这一步我漏了，被
  `check: embedded loader` 当场点名（"the allowlist is missing template-consumed symbols"）⇒ 又一次
  "门禁替我兜住"。
- 测试 414 → 418（往返 + 白名单拒绝 + 拒绝后文件不被改动）。踩坑记录：第一版测试把 config.md 写在
  `.deepseek/memory/config.md`（深了一层）然后断言那个文件 ⇒ 断言失败而代码是对的。

**(b) 描述瘦身**（提交 `1917dac`）
- 最长的一条（皮肤中心）**633 → 106 字符**，其余 39–93。删掉的是**更新记录与实测数字**（"自
  dsh-web-all 0.3.20 起…""已于 2026-09-26 退役…""6 次点击里 3 帧超过 50ms（最差 84ms）…"），保留的是
  **用户做决定需要的那一句**（它做什么 / 代价是什么 / 要不要重启）。
- 方法：按行号整体替换（保留缩进、保持 LF —— CRLF 重写会让 diff 变成整文件 ✗）。改前先量"描述文字"
  长度而不是整行长度（整行含 ~90 字符的 JS 包装，量整行会误判）。
- 提交信息里我第一次写的"633 → 90"不准确（实测 106），已 `--amend` 更正 —— 记录数字就得是实测的。

`node scripts/run-gates.mjs` = **51/51**；`main.js` 重建（750,706 B）。

## 2026-09-26 · 三个设置面的归属：查证结论 + 设置页加一句指引

**问题（用户提出）**："Obsidian 里有一个插件设置，dsh 里还有一个插件设置，这两个的功能怎么融洽处理？"

**查证**（`docs/settings-surfaces-2026-09-26.md`）：其实是**三个面**——① Obsidian 插件设置页（连接与进程 +
三组常用记忆开关）、② 记忆面板（**同一份 React 代码**，Obsidian 侧栏与 dsh 3080 都是它）、③ vault 里的
`.deepseek/config.md` / `capture-policy.md`。重叠的三组键（捕获策略 / 自动保存对话 / 注入预算档位）
**不是双写者**：① 的三项都只是转发到 `MEMORY_ADMIN.*`（都带内嵌兜底模板），② 的面板走
`POST /memory-panel/*` 调同一批函数 ⇒ **同名键只有一个执行点**。所以缺的是**归属说明**，不是代码。

**处置**（纯增量，零行为变化）：设置页在捕获策略之前加「记忆相关」一节，说明完整面板在侧栏「记忆」、
它与 3080 是同一份代码、下面几项与面板同实现同文件；并列出**六个只能在 config.md 里改的开关**
（`enabled`/`dialogueIndex`/`reminders`/`audit`/`autoArchive`/`captureSubagents`）——这是"没有 UI 入口"
那半边的可发现性补偿。新增文档 + `AGENTS.md` §1 索引。

**过程记录（又一次"先取证"生效）**：我据**被 grep 截断的半行**写下"设置页少传兜底 ⇒ 策略文件不存在时会
抛错、面板却成功"的结论，看完整行（`main.template.js:365-367`）后推翻 —— 三个包装函数**都**传了兜底。

**通用判据（写进文档）**：**执行点唯一 + 文件权威 + 多入口同实现**。缺第三点时就是 B3 那个
"两个人写同一份文件"的根因。

**待定（新增 UI，不是修 bug）**：要不要把那六个只能手改文件的开关也做进设置页或面板。

## 2026-09-26 · D3-A 收尾：注入里的层标题不再把"笔记里的说法"说成事实

**为什么**：注入的元层已经写着"不要当作完整证据"，而各层小标题却写「用户画像与**稳定偏好**」
「**类型化原子事实**」——两者互相矛盾，而且**模型读的是小标题**。D3 的三个选项里选 A（改小标题）；
records 段在 P1 已改，这次补上其余三层。

**改了什么**（`math-memory.mjs` 的 `buildMemorySection`）：
- `### 用户画像与偏好（…profile.md；**是笔记里的说法，不是事实**…）`（同时去掉"稳定偏好"这个承诺）
- `### 记号体系（…notation.md；**是笔记里采纳的记号，不是外部事实**…）`
- `### 研究主题索引（…topics/index.md；**是笔记里的说法，不是事实**…）`
- "尚未建立"的那三个 else 分支也去掉了 `稳定偏好` —— 它们不注入内容，但**照样是模型读到的小标题**。

**与文档预估的出入（值得记）**：评估文档当时预估"会牵动约 47 处 `includes('中文文案')` 断言"。实测**只有
一条**既有断言受影响（`nav: static navigation layers present` 里的旧标题串）。所以那一族的规模被高估了；
真正要做的是**给这四层补一条正向断言**，而不是改一堆断言。

**守卫与变异**：
- 新增正向断言 `D3-A: every layer heading that injects content declares "notes, not settled facts"`
  —— 它需要那几层**真的存在**，而导航段的 fixture 里一层都没有（都走"尚未建立"分支），所以它放在第 9 节、
  用**专门造的四层夹具**来验（第一次写成了在导航段硬断言 ⇒ 三条假红，正是"夹具不满足前提"的教训）。
- 既有否定性断言保留：注入里不得出现无保留的 `稳定偏好` / `类型化原子事实`。
- **变异 M37**：把任一标题的诚实措辞换回无保留 ⇒ 三条（正向 + 两条否定）同时红；还原后 **414/414**。
- 文档计数连带：7 处 412 → 414；中英 README 已重记。`node scripts/run-gates.mjs` = **51/51**。

## 2026-09-26 · A′ 第二刀：堵死"列了不写"的静默失败 + 契约真的被写进盘

**这一刀是被 B2 的实验逼出来的**。B2 我把 `profile-contract.mjs` 列进 scaffold 清单后，安装器**照旧报
`Done (direct)`，而盘上没有那个文件**。追下去发现根因比"少写一行"更值得记：

> **两个写入方都只把 `DIRECT_PROFILE_FILES` 喂给 manifest，真正写文件的是一行行手写的
> `copyFile` / `ensureFile` 调用。** 于是"契约里加了名字、写入调用没跟上"会产出一个**自己的 manifest
> 在说谎**的 profile —— 而这比直接失败更糟：之后每一个检查都拿 manifest 当事实。

**修法**：
1. **契约文件真的被铺**（`install.mjs` 的 `copyFile` + 引导的 `ensureFile`）。它是唯一一个必须按名字铺的
   文件（其他一切从它派生），所以它也在契约的 scaffold 集合里、也在 manifest 里。
2. **两个写入方都加后置条件**：铺完之后逐个核对 `DIRECT_PROFILE_FILES` 是否真在盘上，缺一个就**抛错**、
   拒绝写 manifest。实测：把安装器那一行 `copyFile` 拿掉 ⇒ `Error: direct install: planned but never
   written: profile-contract.mjs — the manifest would claim files that do not exist`。
3. **门禁补 `PINNED-6`**：契约里每个文件都必须在两个写入方的源码里有一条写入路径（`copyFile` /
   `ensureFile` / 明确登记的生成函数）。这条在 PR 阶段就能拦住同一类问题，不必等到真装一次。
   它当场又抓到一个真实情况：`notes-assistant.patch.yml` 是 `writeNotesAssistantPatch()` **生成**的，
   不是逐字拷贝 ⇒ 显式登记该机制（顺带钉住那个调用本身）。

**变异 M36**：删掉安装器里契约的 `copyFile` ⇒ 门禁 `PINNED-6`（installer 缺它）与**运行时后置条件**
同时报错；还原后 ok。

**顺带修掉一处"锚在会腐烂的数字上"**：`test-installer.mjs` 原来断言 `manifest.posture.length === 12`，
契约一加文件就红（正是坑 81 那类）。改为**从契约派生**："manifest 列出的正是契约说一个 profile 需要的
文件"。

**没做，以及为什么**：原计划这一刀还要把**面板路由链**表化，让 `PANEL_ROUTES` 从"钉住"变成"读"。查证后
发现它在当前布局下做不到：面板是**内嵌并平铺**进 profile 的，而契约在 `dsh/preset/` 下——平铺后
`./profile-contract.mjs` 能找到，包内布局则要 `../preset/…`，两种布局的 import 名冲突。要让它成立必须
动"三份来源的布局"本身（方案 B/D 的范畴，评估文档 §5 方案 D）。所以这一项**如实留在 PINNED**，而不是
造一个在某一侧必然失败的 import。

`node scripts/run-gates.mjs` = **51/51**；`main.js` 重建（747,790 B）。

## 2026-09-26 · A′ 第一刀：引导的 staging 清单改为**构建期注入契约**（B2 的 PINNED-5 → READ-2）

**为什么**：B2 落地时，把"往 profile 里放什么"收敛成契约后还剩**三处只能被钉住**的地方，其中一处是
Obsidian 引导里那份手写的 `DIRECT_PROFILE_FILES`——而它正是当初 `--direct` 断掉时"四份拷贝里少两个名字"
的那一份。引导没法在运行期 import 契约（它必须在**铺任何文件之前**就知道文件清单），所以按文档原方案
走**构建期注入**。

**做法**：`scripts/build-obsidian.mjs` 复用既有的占位符机制（`__PRESET_JSON__` 那一套），把契约
（body / scaffold / overlayRows / panelRoutes）注入模板里的 `"__PROFILE_CONTRACT_JSON__"`；模板改为
`JSON.parse("__PROFILE_CONTRACT_JSON__")` 后拼出清单 ⇒ 引导**不再持有**任何清单字面量。

**守卫与变异**：门禁那条从 `PINNED-5` 升级为 `READ-2` + 新增 `READ-2b`——后者断言**生成物 `main.js` 里
注入的契约与当前契约逐字节一致**，于是"改了契约忘了重建"这一族也被这条抓住（不必等到
`check-bundle-freshness`）。**变异 M35**：往契约里加一个并不存在的 `probe.mjs` 且不重建 ⇒
`PINNED-2`（文件不存在）与 `READ-2b`（生成物与契约不一致）同时红，重建后恢复。门禁自述从
"1 read + 6 pinned"改为"**3 read + 6 pinned**"（数字写错本身就是它要防的那类漂移）。

**仍剩两处 PINNED**：面板的路由链（表化属于后续）、契约里的 `env` 字段。`main.js` 重建（746,374 B）。

## 2026-09-26 · B2 契约化：`profile-contract.mjs` 成为"往 profile 里放什么"的唯一陈述

**为什么**：解耦评估 §3.7 把 46 起跨边界事故归簇，其中 **10 起**是"契约/枚举未同步"——一侧改了形状，
另一侧的清单没跟上。而"哪些文件要铺进 profile、插哪些行、服务哪些路由"这件事原本**手写在四处**
（仓库 deployer、CLI 安装器、Obsidian 引导、面板路由链），且实测本机出过"其中一处少两个名字 ⇒
`--direct` 装出来的 profile 每轮会话都失败"。

**新增**：`dsh/preset/profile-contract.mjs`——`PRESET_BODY_FILES` / `PROFILE_SCAFFOLD_FILES` /
`OVERLAY_ROWS` / `OWN_ROW_ID_PATTERN` / `PANEL_ROUTES`。**刻意放在 `dsh/preset/` 下**并登记进
`EMBEDDED_SOURCES`：它会被内嵌进 `main.js`、在 profile 里物化成平铺的 `./profile-contract.mjs`，所以
消费者必须用平铺名 import（放进子目录会让内嵌后的相对路径失效）。

**谁真的读它（READ）**：`preset-deploy.mjs` re-export `PRESET_BODY_FILES`（4 处既有 import 不动）、
`install.mjs` 的 `DIRECT_PROFILE_BASE` = `PROFILE_SCAFFOLD_FILES`。**谁还只能被钉住（PINNED）**：
Obsidian 引导里那份手写 staging 清单、面板里的 `if (pathname === …)` 路由链——门禁从源码提取事实与
契约比对，并在输出里**逐条标明哪条是读、哪条是钉**（否则"契约化"会退化成多一份文档）。

**新门禁** `check: profile contract is the single source`（第 51 条）：1 条 READ + 6 条 PINNED。
它第一次实跑就抓到一个**我漏登记的自家行 id `math-memory`**（preset 引擎那一行，出现在包内 patch 与
profile 层里）——正是它要抓的那类漂移。

**变异验证（4 次）**：① 契约删一个 body 文件 ⇒ PINNED-5 与**既有的闭包门禁**同时红（契约不是唯一防线）；
② 契约加一个仓库里不存在的文件名 ⇒ PINNED-2 红；③ 偷偷往 overlay 加一个 `math-memory-probe` 行 ⇒
PINNED-3b 红；④ 只改模板清单 ⇒ PINNED-5 红。还原后 `profile-contract: ok`。

**一处实测踩到的坑**：把 `profile-contract.mjs` 自己也列进 scaffold 清单后，安装器**一声不响地跳过了它**
（它的 name→source 映射只认自己知道的名字）⇒ 平铺 profile 少一个文件而安装照旧"成功"。PINNED-2/2b 就是
为这一类加的；契约因此**不自列**（平铺通道里没有任何模块 import 它——只有不铺的 `preset-deploy.mjs` 与 CLI 用）。

**仍未做（本方案剩余）**：契约里还没有 `env` 字段（`check-env-vars.mjs` 的提取逻辑要先能复用）；引导与
面板仍是"钉住"而非"读契约"（把路由表化属于 A′ 范围）。`node scripts/run-gates.mjs` = **51/51**。

## 2026-09-26 · B3：preset 声明搬出"每次启动都被重写"的 overlay

**为什么**：解耦评估把"分发层"列为最危险的一类，并点名这条：声明住在
`dsh/profile/notes-assistant.patch.yml`，而插件**每次起服务**都用内嵌副本重写那份 overlay
（`buildNotesAssistantPatch`）⇒ **插件比 profile 旧一点，声明就被无声擦掉**，症状是"新建会话报
agent-preset/not-found"或"每一轮回复都失败而日志一行不说"——今天已经真实发生过一次（今晚第一个故障）。

**搬去哪**：`<profile>/cordis.patch.yml` —— profile **自己**的 patch 层。它由安装器/引导**只在缺失时**写、
此后**没有任何人会重写**，所以声明与插件版本解耦。行名形态不变（仍是 `./math-memory.mjs`：dsh 解析
preset 行名时锚在 **profile 目录**，这一层也是从 profile 目录生效的）。

**改了四处**：
1. `scripts/build-preset-declaration.mjs` 的 `TARGETS` 改成 `dsh/profile/cordis.patch.yml`，并新增
   `RETIRED_TARGETS` + `withoutDeclarationBlock()` **在同一趟里删掉旧家的块**——搬不是拷：同一个 preset id
   出现在两个生效层是**硬失败**（`duplicate loader entry id`），所以这一步**不能拆成两个提交**。
2. `dsh/install.mjs` 新增并导出 `ensurePresetDeclaration()`，`directInstallProfile()` 调用：存量 profile 的
   `cordis.patch.yml` 是旧的（没有声明），而 `copyFile` 刻意不覆盖用户可编辑文件 ⇒ 只能**只增不改**地补
   （已声明则一字不动）。
3. `obsidian/main.template.js` 加同款 `ensureProfileDeclaration()`（从内嵌脚手架里取块）⇒ Obsidian
   单独引导的 profile 也能自愈。
4. 门禁与探针：`check-preset-body-lists` 与 `test-agent-preset` 的断言从"overlay 带着声明"改成
   "**profile 层带着** + **overlay 里不许有**"；`test-real-profile-accept`（bundle 形态探针）不再拷扁平
   posture——它现在带着扁平声明，会让 bundle profile 以 `math-memory (./math-memory.mjs): never started`
   起不来（**这条是门禁 50 抓出来的**，说明那条门禁真的在验装配）。

**变异 M32**：把声明塞回 overlay ⇒ `carries NO declaration any more` 与 `overlay 不再带声明` 两条同时红；
跑一次生成器即还原（生成器负责清除旧家 ✓）。

**实机**：真实 profile 已自愈（安装器打印 `[preset] 已把 preset 声明补进 profile 自己的 patch 层`），
真 dsh 门禁的部署态断言通过（profile 层有声明、overlay 干净）；`main.js` 重建（741,157 B）并部署。
`node scripts/run-gates.mjs` = 50/50。

## 2026-09-26 · P2 剩余（段级声明）+ P3（体检清单前置 + 台账开关成真）

**① 段级声明**（P2 的第 3 项）：`profile.md` / `notation.md` / `topics/index.md` 是**整段注入**，没法像索引行
那样逐卡标 ✅/⚖️/❓。新增 `unconfirmedSectionNote(text)`：文件里**不存在**任何用户确认痕迹
（`verified: user-confirmed` 或 `verified_by: user`）时，给段标题加
「；其中含 AI 归纳，未经你逐条确认，按"笔记里的说法"引用」；有痕迹就不加。三个标题都接上。

**② 体检清单前置**（P3a）：`unverified` 原本排在 `strong/weak/unused` **最后**，而清单在
`MAX_AUDIT_CHARS` 处截断 ⇒ 库一大就被**静默吃掉**——偏偏它是唯一"防误信"的那类（单源卡、待重审），
而强/弱/未用只是"改进"。现在 `unverified` 与 `待重审` 紧跟 `负反馈` 之后、所有改进列表之前。
（`listOf` 助手相应上移。）

**③ 台账开关成真**（P3b）：清单一直会打印「台账已关闭（auditMaintainLedger: false）」，但**没有任何配置
能触发它**——审计读的是 `helpers.maintainLedger`（只有测试注入），`normalizeConfig` 从不产出该字段
⇒ 这条分支不可达（坑 80：文档里的承诺没有执行点）。现按旁边 `auditMaintainHookStats` 的既有模式接线：
`config.auditMaintainLedger` → 返回对象 → `buildAuditReport(..., { maintainLedger: config.auditMaintainLedger })`，
同时保留 `helpers.maintainLedger` 作为测试缝合点。

**守卫与变异**：`test-memory.mjs` **404 → 412**。
- 段级声明：**只看 profile 自己那一行**（整段里 notation/topics 也带同样声明，`includes` 分不出来——我第一版就
  这么写错了，被"有痕迹时不该有"那条抓出来）；成对断言（无痕迹 ⇒ 有声明；有痕迹 ⇒ 无声明）。
- 清单顺序：**fixture 实测跨过阈值**（`len=1235 > 1200`、`truncated=true`）并断言 `unverified` 在截断后**仍在**
  —— 这正是坑 81 要求的那种夹具。
- 台账：`maintainLedger: false` 必须打印事实行、默认不打印；另加一条**源码接线**断言
  （`maintainLedger: config.auditMaintainLedger`）。
- **变异 M28/M29/M31**（三处同时改坏）：分别让「unverified 存活」「无痕迹段的声明」「台账关闭行」变红，
  另外还连带两条**既有的**台账用例 ⇒ 读侧确实被覆盖。**M30（接线那条源码断言）未单独变异**，覆盖边界如实
  写在测试注释里。
- 文档计数连带：7 处 404 → 412；中英 README 已重记。`node scripts/run-gates.mjs` = 50/50。

## 2026-09-26 · P1+P2：证据分级进注入（可信度不再是"面板上有、模型看不见"）

**为什么**：保真度评估（`docs/note-noise-and-memory-fidelity-2026-09-26.md` §1.3）用合成夹具实测到
**单源 AI 卡 0.9363 > 用户亲手确认卡 0.9173**，而注入的地图里**一个证据字段都没有**——面板早就在显示
✅/⚖️/❓，模型却看不到。方案 P1（措辞）与 P2（标记）**必须成对**：只改措辞就是口号（坑 80：纪律要能
指出代码执行点）。

**做法**（`dsh/preset/math-memory.mjs`，单实现，host 侧没有同名函数所以不需要镜像）：

- **P2 标记**：新增 `INDEX_EVIDENCE_MARK`（**与面板同一套词表** `user-confirmed/cross-referenced/
  single-source` ⇒ ✅/⚖️/❓）与 `indexLineEvidenceMark()`：从索引行里的 `[[stem|…]]` 取 stem、
  **一次遍历**该层的卡（卡可能在类型子目录里，猜 `<stem>.md` 会把全部行误标 ❓）、用
  `readFrontmatter()` 读 `verified`（**不新写 frontmatter 正则** —— 坑 65 的纪律）。
  `appendOnlyIndexDigest()` 增 `withEvidenceMarks` 开关，`recordIndexDigest`/`templateIndexDigest` 打开；
  标记**计入行预算**（它是注入文本，不是元数据）。
- **fail-closed**：缺失/读不到/不认识的 `verified` ⇒ **❓**。最弱证据绝不能看起来最干净（面板的既有纪律，
  `index.jsx` 的 `VERIFIED_BADGES` 兜底也是这么写的）。
- **P1 措辞**：records 段标题改为「…每行尾的 ✅ 你确认过 / ⚖️ 与他处互证 / ❓ 单次来源是你的证据分级，
  **❓ 的条目按"笔记里的说法"引用，不得当作已核实事实**」，路由行同步改；**删掉无保留的
  「类型化原子事实」**（它和头部那句"不要当作完整证据"自相矛盾，而模型会读小标题）。

**守卫与变异**：`test-memory.mjs` **398 → 404**（6 条）——三张不同 `verified` 的卡各带对应标记；
**缺 `verified` 的卡必须 ❓ 且不得出现 ✅/⚖️**；措辞两条（含那条款**必须**在、无保留那句**必须**不在）。
**变异 M27**：把 `?? "❓"` 改成 `?? ""` ⇒ 否定性那条红（输出正好是"未标记"的行）✓，还原后 404/404。
**踩到的坑**：我的测试 fixture 漏了 frontmatter 收尾的 `---` ⇒ 全部落回 ❓ 而"单源=❓"那条**假通过**；
正向断言（✅/⚖️ 两条）把它抓了出来——这正是"正向 + 否定性必须成对"的理由。

**连带**：文档里"398 项回归/断言"的 **7 处**由 `check-doc-consistency` 逼着一起改成 404；顺手修掉一处
**它没抓到的**陈旧计数（`README.md:62` 还写着"47 项路由回归"——上一轮的替换只覆盖了另外两种措辞）。

**仍未做（本方案剩余）**：P2 的第 3 项（profile/notation/topics 的**段级**声明：文件内不存在任何
`verified: user-confirmed` 痕迹时给段标题加"其中含 AI 归纳，未经你逐条确认"）；P3（体检清单把
`unverified` 前置到 1200 字符截断之前 + 修 `auditMaintainLedger` 名存实亡）；P4/P5/P6/P7 按文档待决。

## 2026-09-26 · 面板不再把"空体 404"报成 JSON 解析错误

**背景**：3080 那次故障的**可诊断性**问题。客户端半个每个调用点都写 `await res.json()`；而"路由没挂"
时 dsh 回的是 **404 + 空体** ⇒ 面板显示 `加载失败：SyntaxError: Unexpected end of JSON input`
——把注意力引向 JSON 解析器，而真问题是路由不存在（排查时我也是靠直接 curl 那条路由才看见 404）。
响应里的**状态**与**体**是两件事，应当分别报告。

**做法**：新增纯模块 `dsh/client-panel/src/http-json.mjs` 的 `readJson(res, what)`——先读文本，能解析
才解析，然后：

- 非 2xx：报 `HTTP <status>` + 服务端自己的 `error` 文案；**空体**时明说
  「空响应 —— 路由可能没挂上（宿主半个没激活？）」；有体但不是 JSON 就截前 200 字符带上；
- 2xx 但体不是 JSON（空体/HTML）：明说「返回了非 JSON 内容（HTTP 200）—— 这条路径可能被别的处理器
  接管了」。

6 个调用点全部改用它，并各自带**中文语境标签**（记忆状态 / 工作区列表 / 会话捕获状态 / 保存本轮对话 /
归档 / 反馈 / 捕获策略），于是失败信息会说清"是谁失败了"。刻意做成独立模块而不是内联 JSX，是为了让
Node 测试能直接驱动它（面板自己的失败模式也值得被测，而不是靠撞见）。

**守卫与变异**：`check-client-package-layout.mjs` 增 **6 条**——200+JSON 原样返回；**空体 404 必须报
状态并提示路由可能没挂（且不得出现 "JSON input"）**；JSON 错误体透出服务端原文；空 200 与 HTML 200
都判为非 JSON；以及一条**形态**断言：源码里不得再有裸 `res.json()`（`readJson` 调用点 ≥5）。
**变异 M26**：把 `if (!res.ok)` 的判断拿掉 ⇒ 恰两条红（空体 404、JSON 错误体），还原后全绿。
另：客户端 bundle 已重建（`lib/client.js` 22,618 B，`check: client bundle freshness` OK），并重装进
`notes-assistant` 与 `web` 两个 profile（幂等，行未重复插入）。

## 2026-09-26 · 3080 里记忆面板"加载失败：Unexpected end of JSON input"

**症状**：把引擎装进 `web` profile 之后，3080 侧**能**看到「数学笔记助手」模式（bundle 补丁声明的，
不受影响），但记忆面板报 `SyntaxError: Unexpected end of JSON input`。

**取证**：直接探测 `http://127.0.0.1:3080/memory-panel/workspaces` ⇒ **404 且响应体为空**。客户端半个
`res.json()` 解析空体 ⇒ 那句话 ✓（"空体 404" 在浏览器里长得像 JSON 解析 bug，其实是没有路由）。

**根因（读代码 + 变异复现确认）**：宿主半 `dsh/host/index.mjs` 有一道通道归属守卫——
`owner !== null && owner.owner !== "npm"` ⇒ 打印 `skipping bundle activation` 并 **return**（面板路由与
工作区注册都跳过）。而 `readChannelOwner()` 的第二来源是 **home 级**的退役标记
`$DSH_HOME/.agent-presets/notes-assistant/.owner.json`——**它按 "preset" 索引，却被当成"任意 profile"的
归属**。你机器上那个标记写着 `owner: "direct"`（2026-09-25 的旧安装留下的）⇒ `web` profile 被误判成
"归 direct 通道"，于是**静默跳过激活**；`preset` 由 bundle 补丁声明、不走这道守卫，所以模式照常出现，
症状看着像面板的 bug。

**两个真 bug 与修法**：
1. **退役标记的适用范围**（`dsh/host/channel-owner.mjs`）：只有当被问的 profile **就是该 preset 自己的
   profile**（目录同名）时才读它；否则忽略。这样侧栏（`notes-assistant`）的原保护不变，别的 profile
   不再继承这个判定。
2. **native 通道不写归属锚点**（`dsh/install.mjs` 的 `nativeInstall()`）：现在会写 profile 自己的
   `.install-manifest.json`（`owner: "npm"`）。三个通道都写锚点，回退路径就不再需要被用到。

**守卫与变异**：`scripts/test-channel-owner.mjs` **14 → 18** 项——新增"**不同名 profile 不得继承退役
标记**"（读侧）+ 两条**运行时**用例（真的调用 `dsh/host/index.mjs`，断言不出现
`skipping bundle activation` 且确实去挂面板路由）。**变异 M25**：把限定改回去 ⇒ **4 条红**，并原样打出
根因句 `this profile is owned by "direct" (legacy .agent-presets marker) — skipping bundle activation`；
还原后 18/18 ✓。

**实机修复（用户机器）**：给 `<web>/.install-manifest.json` 写入 `owner: "npm"`；把修好的
`channel-owner.mjs` 覆盖进已安装包（bundle 用的是**已安装那份**，不重建就还是旧逻辑）。就地验证（用
**已安装的**那份代码）：`web → owner=npm/manifest` ✓、`notes-assistant → owner=direct/manifest` ✓
（侧栏不受影响）。**需再重启一次 3080** 才会重新执行激活。

**留下的粗糙面（已记 §7）**：客户端半个把"空体 404"报成 JSON 解析错误 ⇒ 应改成先看 `res.ok`/空体并显示
HTTP 状态；这是纯客户端改动（要重建 `client.js` 并重装到两个 profile）。

## 2026-09-26 · "两侧通用"：让主 dsh web（3080）也有笔记助手模式与记忆面板

**用户的观察**：侧栏（`notes-assistant` profile，3180）里能看到"数学笔记助手"模式和记忆面板，
但主 dsh web（`web` profile，3080）里都没有。**这不是 bug 而是安装范围**：引擎 + preset + 面板宿主
路由由**我们的 bundle** 提供，而客户端半个由 `installClientIntoProfile()` 单独装 —— 后者此前
**硬要求** profile 里有 `notes-assistant.patch.yml`（那是插件用 `--patch` 传的 overlay，`web` 启动时
根本不读它），而且 `nativeInstall()` 路径**从不调用**它。于是 3080 侧一件都没有。

**修法（三处代码 + 一次实机装配）**：

1. **挂行落在"该 profile 真正会被读到的层"**：有 overlay ⇒ 仍要求行来自内嵌 overlay（那份每次起服务
   会被重写，自己写等于白写）；没有 overlay（如 `web`）⇒ **插入到 profile 自己的 `cordis.patch.yml`**
   （没有任何人会重写它，所以行留得住），幂等。
2. **native 路径也装客户端半个**：`nativeInstall()` 在 `dsh plugin add` 成功后调用
   `installClientIntoProfile()`。
3. **⚠️ 修掉一个会炸的重复注册**：`web` 装 bundle 之后，**两个**宿主半个都会注册
   `/memory-panel/*` —— bundle 的 `math-memory-host` 行（→ 包根 → `dsh/host/index.mjs`，**它就是**
   注册路由的那个模块）**和**客户端包里的真宿主半个 ⇒ 重启即 `duplicate prefix route`（2026-09-21
   那次事故的同族）。判据补上第二种来源：独立文件 `math-memory-panel.mjs` **或**
   `node_modules/dsh-math-memory` 存在，都算"已有真宿主"⇒ 客户端包的宿主半写**空实现**。
   **这条是在让用户重启之前抓到的**：`--dump-config` 看不见路由注册，只有读懂"包根 main 就是宿主半"
   才看得出来。

**守卫**：`check-client-package-layout.mjs` 增**两条分支**——分支 3（只有 `cordis.patch.yml` 的
web 形态：行必须被插入到该层、脚手架内容不丢、幂等、宿主半用真的）与分支 4（**bundle 在场** ⇒
宿主半必须空）。**变异 M24**：把安装器改回旧硬编码 ⇒ 分支 3 精确报出
`没有 notes-assistant.patch.yml… 它是唯一允许挂载本包 loader 行的文件`。

**实机装配结果（`web` profile）**：组合里 `preset-notes-assistant` 1 次、`math-memory-host` 1 次、
`math-memory-client-panel` 1 次、引擎行 1 次，`dsh-web` 原有 42 处未受影响，`--dump-config` 无报错。
**注意**：`dsh plugin add` 会把依赖写进 `web/package.json`，本次用的是**本地目录**（`file:E:/…`）——
因为**已发布的 0.7.8 是 0.1.7 适配之前的形态，它的 bundle 补丁里只有宿主行、没有 preset 声明**
（实测：装它之后 `preset-notes-assistant` 在组合里 0 次）。换成下一版发布后应改用发布包。

**数据天然共享**：记忆文件在 vault 的 `.deepseek/memory/**`，两个 profile 用同一个 vault 就看见同一份
记忆；3080 侧只需在面板里把该 vault 选为工作区（下拉来自 `ctx.workspaceRegistry`，第一次用之前要先有
一个以该 vault 为工作区的会话）。

## 2026-09-26 · B0：给"第三份"（装好后的 profile 平铺文件）装上护栏

**背景**：解耦评估（`docs/decoupling-assessment-2026-09-26.md` §2.3）实测：现场 profile 的 12 项
posture 文件里 **4 项已与仓库不一致，而没有任何门禁会红**。根因是这"第三份"由**上一次**安装写下，
此后没人知道磁盘上的东西是否还是当初写的那份。

**落地（两件不同严格度的事，刻意分开）**：

- **硬检查——完整性基线**：`.install-manifest.json` 新增 `postureDigests`（每个 posture 文件一条
  sha256），两个安装器都写（CLI 的 `dsh/install.mjs` → `postureDigests()`；Obsidian 引导的
  `main.template.js` → `postureDigestsOf()`，同一形状）。校验用导出的
  `verifyPostureDigests()`：**磁盘与 manifest 记录的摘要必须一致**。不一致 = 有人绕过安装器改了
  profile、或写入被截断/被旧代码覆盖——这正是 2026-09-26 两次实机故障的同一族。
- **提示行——落后于仓库**：profile 的**代码文件**与仓库当前源码逐项比，差异打印成提示但**不失败**。
  **为什么不做成硬失败**：改动要等下一次安装/引导才落盘，滞后是**正常的**；做成硬失败会让每个没重装的
  用户永久飘红，那种门禁活不过一天。比较对象**派生**自仓库布局（只比 `dsh/preset|host` 下的同名文件），
  **不新增第四份文件名清单**（坑 96 的病根）。
  实测输出：`落后 2/6 个：math-memory.mjs (dsh/preset), note-tools.mjs (dsh/preset)` ✓ 与解耦文档
  独立测得的漂移一致（另两项 `cordis.patch.yml`/`package.json` 属 profile 专有文件，按设计排除）。

**踩到的坑（值得记）**：第一版落后提示写成"遍历 `postureDigests` 的键"——而现场的 manifest 是旧版本
写的、**没有** `postureDigests` ⇒ 遍历空集合、打印"与仓库一致"：**一个什么都没比的假绿**。改成从
`posture` 名单派生后立刻报出真实的 2 项落后。**空集合上的"通过"比没有检查更糟**（坑 69/98 同族）。

**守卫与变异验证**：
- `test-installer.mjs` 增 **4 条**：每个 posture 文件都有摘要；新装即验证通过；**自我变异**（测试内
  故意改动一个文件 ⇒ 必须报 drifted，还原后必须清零）；**旧 manifest 必须报 `unrecorded`，不能报
  clean**（否则等于把"没记录"当成"没问题"）。
- 真 dsh 门禁 `test-agent-preset.mjs` 增 **2 条**：完整性硬检查 + 落后提示（后者恒绿、只报数字）。
- **变异 M23**（临时 home，不碰真实 profile）：manifest 摘要与磁盘不符 ⇒
  `[FAIL] …完整性基线 | {"checked":3,"drifted":["cordis.patch.yml"],"missing":[]}` ✓，恰一条红。

## 2026-09-26 · 侧栏面板 403 与"vault 路径变成文本框"是同一个缺口：客户端半个不带 token

**两个症状**（实机同一时刻）：
1. 侧栏里打开记忆面板，报 `错误：forbidden: bad or missing token`；
2. 「笔记 vault」字段是个**自由文本框**，填了路径也不生效。

**一个根因**：面板的**客户端半个**（`dsh/client-panel/src/index.jsx`，跑在被代理的 dsh web 前端里）
**从来不发送 token**——它不可能知道：token 是**每次插件加载时随机生成**的，通过
`DSH_MATH_MEMORY_FEEDBACK_TOKEN` 注入 dsh 子进程，宿主半个（`dsh/host/math-memory-panel.mjs`）
据此校验（未设置时放行；设置了就必须带对，见该文件的 `panelToken`/`tokenMatches`）。
于是客户端半个的每一次 `/memory-panel/*` 都是 403 ✓。

第 2 个症状是这个 403 的**隐蔽后果**：客户端半个本来就有下拉分支——
```jsx
const res = await fetch("/memory-panel/workspaces");
if (json && json.ok && Array.isArray(json.workspaces)) setWorkspaces(json.workspaces);
…
{workspaces.length > 0 ? (<select …>) : (<input …>)}
```
`/memory-panel/workspaces` 被 403 掉 ⇒ `workspaces` 恒为空 ⇒ 退化成文本框。
（宿主半个**早就有**这个路由，且按仓库规矩从 `ctx.workspaceRegistry` 取根，不用请求里的 `root` ✓。）

**修法**：由**代理**替客户端半个盖章。代理（`DshWebProxy`）就在中间、构造时拿着 plugin 引用，
`plugin.linkServer.token` 就是注入子进程的那个值 ⇒ 在 `upstreamOptions()` 里对
`/memory-panel/*` 的请求加 `x-dsh-token`。这样密钥**不进 URL、不进页面 JS**，客户端半个一行都不用改。
路径判定抽成 `isMemoryPanelPath(url)`（接受裸前缀与子路径、忽略 query，明确"token 不从 URL 取"）。

**守卫**：`test-panel-routes.mjs` 从 47 项增到 **53** 项——行为侧断言 `/workspaces` 返回工作区列表
（下拉的数据源）且同样在 token 墙后；产物侧断言路径判定与代理盖章存在、客户端半个确有下拉分支。
断言先剥掉整行 `//` 注释（否则"把注入注释掉"这种最常见的退化会骗过正则——`check-plugin-unload.mjs`
2026-09-26 刚踩过同一个坑）。**变异验证 M20**：把产物里的 `headers['x-dsh-token'] = panelToken;`
注释掉 ⇒ 53 → 52，恰好那一条红；还原后 53/53。

**顺带收获**：这几条读 `main.js` 的断言**同时也是"改了模板必须重建"的守卫**——`git checkout -- main.js`
回到旧构建时它们立刻红（50/53）。

**真机状态**：新 `main.js`（732,080 字节）已部署到 vault；重启 Obsidian 后侧栏面板应不再 403，
且「笔记 vault」应变成**从工作区列表里选**的下拉。

## 2026-09-26 · 面板客户端包"只拷不声明"（真缺口，但**不是**下面那次故障的病因）

⚠️ **因果更正**：本节最初把"每一轮回复都失败"归因于这个缺口。**错了**——真正的原因是 profile 清单缺
`version`（见下一节）。这个缺口是在排查途中发现的**独立真问题**，修法保留：dsh 的运行时解析图由
`dsh-app-boot` 的 `installedProfilePackageNames()` 构建，判据是
> profile 的 `package.json` 的 **`dependencies` ∪ `peerDependencies`**，**且**该名字在
> profile 的 `node_modules/<name>/package.json` 真的存在。

我们的面板客户端半个此前只满足后半条（安装器把它**拷进** `node_modules` 却**从不声明**）⇒ 那一行是
"激活的、裸包名、不在图里"，而默认开启的清单扩展正是对"不在图里的活动行"抛错的那种消费者。
修法：安装器拷贝之后**同时声明**——同一棵树再放一份到 profile 内的稳定目录 `.dsh-client-panel/`，
并在 profile 的 `package.json` 里写
`"@dsh-math-memory/client-ui-memory-panel": "file:.dsh-client-panel"`。
`file:` 指向 profile 内、目标目录真实存在 ⇒ pnpm 也认（用版本号会去 registry 取；用 `node_modules`
里那份自己会成自引用）。两份内容一致：`node_modules` 那份负责"立即可加载 + 满足图的存在性判据"，
`.dsh-client-panel` 那份只作为 pnpm 可解析的来源。

**踩到的坑**：第一版用 `fs.cpSync` 拷贝，在真实 `$DSH_HOME` 下报 `EIO, Access is denied`（同一调用在
`%TEMP%` 下成功 ⇒ 环境/杀软产物而非权限规则）。改成显式 `readdir + mkdir + copyFile` 的朴素实现，
并把原因写进注释。

**守卫**：`check-client-package-layout.mjs` 增 4 条断言——profile **声明**了它、`file:` 目标目录真实存在、
`node_modules` 里存在（图的存在性判据）、重复安装不会反复改写声明（幂等）。

**排查途中被作废的两个"像真凶"的假设**（留着免得重踩）：
1. headless profile 里插一行"存在但未声明"的裸包名 —— **没触发**：那一行 inject
   `webServer`/`workspaceRegistry`，headless 里没有这些服务 ⇒ 它**从未被激活**，而该扩展只看活动行
   （`fiber.state === 2`）。这个"看似证伪"的实验其实什么都没测。
2. 用真 profile 的插件集 + 无头 app 复现 —— 也没触发（缺 web app 的那些服务）。
最终靠**探针插件**拿到里层 cause 才定案（见下一节）。

## 2026-09-26 · 实机测试抓到的第三个缺陷：每一轮回复都失败（profile 清单缺 `version`）

**症状**：侧栏里每一轮回复都失败，报
`本轮运行失败 DeepSeek request extension preparation failed`。会话日志显示它在 `request/context`
之后约 30 ms 就 `turn/end: error` ⇒ **HTTP 之前**、**没花任何 token**。

**定位过程**（每一步都排除了一个看起来很像的嫌疑）：
1. 上游只有一处抛这句话：`@deepseek-ai/dsh-llm-deepseek` 的 `prepareRequestExtensions`，它把真正的
   `cause` 包在里层，UI 与会话日志**只留外层**；
2. 贡献请求字段的插件只有两个，都在 `dsh-base`：`session-log-deepseek`（opt-in，默认关）与
   `plugin-package-inventory-deepseek`（**默认开**）；后者的 `resolve()` 是唯一会抛的地方；
3. 三次"端到端复现"都没触发（原因见上一节的两条作废假设）；
4. 改用**探针插件**：在真 profile 里挂一行，把 `deepseekLlmApiExtensions.prepare` 包起来，捕获时把
   `message`/`code`/`cause`/`aggregate`/活动行列进文件，并**临时吞掉**失败让用户先能用；
5. 日志第一行就是铁证：
   `plugin-package-inventory-deepseek: …\profiles\notes-assistant\package.json must declare non-empty name and version`。

**根因**：profile 自己的 `package.json` **有 `name` 却缺 `version`**。链路是：该扩展解析**每一个活动行**
的"归属清单"；**相对路径行**（`./math-memory.mjs`，正是离线通道的形态）走
`nearestManifest()` 一路向上，落到 **profile 自己的 `package.json`**，然后上游
`identityFromManifest(path, allowAnonymous = true)` 是这么写的：
```js
if (allowAnonymous && manifest.name === undefined) return undefined;   // 没有 name = loose module，放行
if (!name || !version) throw new Error('… must declare non-empty name and version');
```
⇒ **有 name、缺 version 就抛**，而它在请求**准备**阶段抛，所以请求根本没发出去。
`web` profile 从不触发，因为它所有行都是裸包名，压根不走那次向上查找——这解释了"为什么只有侧栏 profile 坏"。

**修法**（三处，缺一不可）：
- `dsh/profile/package.json` 补 `"version": "0.0.0"`（私有 profile 不需要真实版本号）；
- `dsh/install.mjs` 新增并导出 `repairProfileManifest()`，在 `nativeInstall` 与
  `directInstallProfile` 两条路径都调用——**因为 `copyFile` 默认保留用户可编辑文件，光改脚手架救不了
  已装用户**；
- `obsidian/main.template.js` 的引导里加同款 `repairProfileManifestFile()`，让 Obsidian 侧自愈。

**守卫**：`test-installer.mjs` 新增 5 条断言——脚手架必须声明非空 `name`/`version`、装出来的清单两者
都在、以及**变异式前置**（把 `version` 删掉再跑一次安装器，必须被补回，且 `dsh`/`dependencies` 不变）。

**教训**：症状指向"上游适配"时，先想办法拿到**里层 cause**（这里是一个自建探针 + 一次真机复现），
比端到端猜三轮都值；"没复现"不等于"不是它"——先确认实验真的压到了那条路径（本次两次假阴性都是
"那一行压根不是活动行"）。

## 2026-09-26 · 实机测试抓到的第二个缺陷：卸载插件时漏掉代理监听

**症状**（用户机器上）：重载插件后侧栏报 `dsh 服务未能在端口 3180 上启动`，而日志同时显示 dsh 子进程
其实起来了（`dsh web: http://127.0.0.1:62796/?token=…`）；插件 debug.log 里每秒一条
`[auth] 代理无法监听 3180：Error: listen EADDRINUSE`，重试约 20 次后放弃，并且**每次重试又拉一个 dsh
子进程**（本机当场累积到 2 个）。`netstat` 显示 3180 的持有者是 **Obsidian 进程自己**。

**根因**：`onunload()` 的清理被挂在 `this.service?.child !== null` 上，而子进程**一退出**
`start()` 的 exit/error 处理器就把 `this.child` 置空（`this.child = null`）。于是"子进程曾经失败过、
或被人为结束过"之后，插件卸载时**整段 `stop()` 都被跳过**——而 `DshWebProxy` 的监听 socket 是**在
Obsidian 进程里**的，它不会随插件实例一起消失。下一次启用时新实例 `listen(3180)` 永远 EADDRINUSE。

这条路径平时不容易撞上，是"**旧模块仍在内存里 + 我把它的两个子进程杀了**"两件事叠出来的：
子进程被杀 → `child` 置空 → 卸载不清理 → socket 泄漏。也就是说，**"重载插件"这个动作对旧版本而言
是危险操作**，而当时的建议正是它。

**修法**：`onunload()` **无条件**释放：不再看 child 状态；`keepAliveOnUnload` 为真时只关渲染进程这一侧
的 proxy（保留子进程），否则整条 `service.stop()`（它内部会 `await this.proxy.close()`）。用户设置的
`keepAliveOnUnload=false`，所以走后者。

**守卫**：新增第 **50** 条门禁 `check: plugin unload cleanup`，断言 `onunload()` 直接关代理**或**调用
`service.stop()`、不再以 `service.child` 为条件、且仍停 LinkServer。模板只能在 Obsidian 里运行，
所以这是源码形态断言（与皮肤那两条同一风格）。写它时踩了两次自己的坑，都记在门禁的注释里：
① 断言匹配到了**自己写的说明注释**（注释里引用了旧代码原文）⇒ 改为按行丢弃注释行；
② 第一版"去注释"用贪婪的 `/*…*/` 正则**把中间代码整段吃掉**，于是正确代码也报"没有清理" ⇒ 改成按行过滤。
变异验证：**M17** 旧 child 守卫放回 ⇒ 精确报 child 那条；**M18** 两处释放删掉 ⇒ 精确报 neither 那条；
**M19** 不停 LinkServer ⇒ 精确报 linkServer 那条。

**同时确认的一件好事**：门禁 `test: agent preset mounts` 里有一条会读**真实部署**的 overlay 并断言
preset 声明在场——旧模块每起一次服务就重写 overlay（把声明擦掉），这条就会红。它是对的，不是误报；
本轮它也真的抓到了（`15/16`，红的那条写着"侧栏会报 agent-preset/not-found"）。

**验证**：`node scripts/run-gates.mjs` = **50/50 passed, 0 skipped**；`main.js` 已重建（728,214 字节）。

## 2026-09-26 · 实机测试抓到的第一个缺陷：皮肤中心行会被插两遍

**怎么发现的**：本机 `$DSH_HOME` 里**没有 `notes-assistant` profile**（2026-09-25 那次全损删掉了，
之后一直没重建），所以两条最该真跑的门禁长期 SKIP。把 profile 用离线通道铺出来之后：

1. 两条 SKIP 变成真跑：`test: agent preset mounts` **16/16**、`test: panel auth e2e` **8/8**
   ⇒ 全量 **49/49 passed, 0 skipped**（这是本轮第一次没有 SKIP）；
2. 顺手把 P2-D 那个按钮干的活（`dsh plugin --profile notes-assistant add` 两个皮肤中心包）
   在真机上跑了一遍——**这是 P2-D 里唯一没有被任何自动化覆盖的一步**；
3. 跑完看组合结果才发现问题：`dsh plugin add` 把两个包登记进了 profile 的
   `dsh.profile.bundles`，于是**它们自带的 patch**（`dsh.bundle.patch` → `cordis.patch.yml`）
   已经把 `ui-skin-center` / `ui-web-ui-settings` 两行插进去了——
   `dsh --dump-config` 里这两行标着 `# == @linxin666/dsh-client-ui-skin-center`，即**来自包本身**。

而用户的设置里 `enableSkinCenter: true`，插件还会往 overlay **再插一次同样的 id**。

**为什么必须修**：同 id 插两次在语义上就是错的（能不能被 dsh 容忍是另一回事——我没能用
`--dump-config` 证伪，因为它不渲染 preset 组合体内的行）。而这条路径以前不会被触发，因为
"包在、且已登记成 bundle"这个状态**只有在用那个按钮之后才会出现**，而按钮是 2026-09-26 才有的。

**修法**：把判据拆成三个，各司其职——
- `skinCenterInstalled(home)`：这两个包在**本 profile** 里可解析（按钮与状态行用它）；
- `skinCenterBundled(home)`：本 profile 的 `dsh.profile.bundles` 里已经有它们（读
  `profiles/<name>/package.json`）；
- `skinCenterMountable(settings, home)`：开关开 **且** 已安装 **且** 未登记成 bundle
  ——只有这种情况才轮到插件插入挂载行。
连带的用户可见变化：**点过按钮之后那个开关就不再控制皮肤中心了**（行由包自己的 patch 提供），
所以设置页文案与提示都改了，按钮的成功提示也分两种情形如实说明。
（按钮的完成判据必须用 `skinCenterInstalled` 而不是 `skinCenterMountable`——装成 bundle 之后
后者**故意**是 false，用错会让一次成功的安装被报成失败。）

**守卫**：`check-skin-fallback.mjs` 新增"挂载判据必须读 profile bundles"这条断言；
并把上一轮那条"必须检查本 profile 的 scope"改成**跟随委托关系**（判据下沉到 `skinCenterInstalled`
之后，旧断言在一个正确的树上误报了——这本身也是它该被改写的信号，而不是放宽它）。
变异验证：**M15** 拿掉 bundle 判据 ⇒ 精确报那一条；**M16** 判据退回 web scope ⇒ 报
mirror-era + bundle 两条；恢复后绿。

**验证**：真 profile 组合结果里 `id: ui-skin-center` 与 `id: ui-web-ui-settings` **各出现 1 次**；
`node scripts/run-gates.mjs` = **49/49 passed, 0 skipped**。

## 2026-09-26 · 第二对重复实现合并，且扫描覆盖共享模块（P2-B 第三步）

**合并 `setTopFieldText`（preset）/ `setTopField`（host）。** 与上一对不同，这一对**不是同义代码**：
host 经 `joinFrontmatterLines` 会**剥掉开头的空行**，preset 内联 join 不会 ⇒ 空 frontmatter 体
（`---\n\n---`）下前者产出 `key: value`、后者产出 `\nkey: value`。我原先在守卫表里写的理由是错的
（"差别在调用方传的是原值还是转义值"），**读代码才发现的**。合并取 **host 那一侧**：它是被修过的一侧
（多出来的空行只是噪声），而且已经有一条既有断言钉着（`check-embedded-writers` 的
"keeps an EMPTY frontmatter block well-formed"）。

**行为变更的交代**：preset 侧写出来的卡片在"frontmatter 体以空行开头"时少一个空行。preset 只有三处调用
（`rewriteHookStats` 的 uses/last_used、`duplicate_of`、`status`），都是改写已有卡片，正常路径完全一致；
新增 7 条断言把它钉住（`scripts/test-memory.mjs`，含空体、缩进字段不动、CRLF 保持、缺字段追加）。

**合并后出现的新盲区，一并补上**：共享助手被**拷回某一个引擎**时，两两引擎扫描**看不见**它（那一侧已经
不再声明同名符号，另一个引擎也没有对应物）⇒ 扫描改为**三集合**：`engine-shared.mjs` ×（preset ∪ host），
任意名字、超阈值即失败，**且这里没有豁免表**——命中就意味着"这个助手现在有两份"。
变异验证 **M14**：把 `contentText` 拷贝回 host 并改名 ⇒ 红（0.804），恢复后绿。

**顺带**：`scripts/test-memory.mjs` 的断言数 391 → 398，`check-doc-counts` 立刻抓出 5 处文档计数
（`ARCHITECTURE.md` ×2、`docs/memory/README.md`、`docs/handoff.md` ×2、中英 README 各 1）——
这正是那条门禁存在的理由，逐处按"实际 398"更新，README 对已重新记录。

**验证**：三个布局仍然实测——离线扁平（真 dsh 自举 profile 门禁 10/10 绿）、package（`import()` 成功且
`setTopField('', 'k', 'v') === 'k: v'`）、内嵌求值（捕获扫描 29 ms；空 frontmatter 体断言绿）；
`node scripts/check-engine-sync.mjs` = 绿（23 共享符号，2/2 改名重复已承认）；`node scripts/run-gates.mjs`
= **47/49 passed, 2 skipped, 0 failed**。

**还剩 1 对**：`decodeZstdSessionLog`/`decodeSessionLog`——合并要把**解压器参数化**（host 用的是嵌入加载器
注入的 `zstdDecompressSync`，见 `KNOWN_DIVERGENT` 为 `readSessionHeader` 记下的同一偏离）。

## 2026-09-26 · 第一对重复实现真的合并了（P2-B 第二步）

**做了什么**：把 `contentText`（preset）/ `captureContentText`（host）——**逐字同义、只差引号风格**——合并成
一份实现，放进新的规范文件 `dsh/preset/engine-shared.mjs`。

**为什么现在能合，而以前"两个产物不能共享 import"**：那句话成立的场景是 preset 体文件住在
`$DSH_HOME/.agent-presets/<id>/`（一个没有 `node_modules` 的扁平目录）。**同一个相对 specifier 要在两种
布局下都能解析**这件事，仓库里早有解法：`dsh/host/hook-frontmatter.mjs` 那个"规范文件 + 同名 re-export shim"。
于是：

- 规范文件 `dsh/preset/engine-shared.mjs`（离线通道**扁平**铺进 profile 目录）；
- `dsh/host/engine-shared.mjs` = `export { contentText } from "../preset/engine-shared.mjs"`（package 布局下
  让 `./engine-shared.mjs` 也能解析），并记进 `NOT_EMBEDDED`（内嵌会与规范文件同名冲突，理由与 hook-frontmatter 同源）；
- 两侧都写 `import { contentText } from "./engine-shared.mjs"`：preset 侧解析到同目录规范文件、host 侧在
  package 里解析到 shim、离线扁平布局解析到规范文件、内嵌产物解析到被内嵌的那份。

**连带必须一起改的地方（都是门禁逼出来的，逐条都有价值）**：
1. `PRESET_BODY_FILES` 加一项 ⇒ `check-preset-body-lists` 立刻报"闭包 == 清单"通过，但**同时抓到 Obsidian 模板
   侧漏了两处**：`DIRECT_PROFILE_FILES` 没这项、也没写这个文件。这正是那条门禁存在的理由。
2. `EMBEDDED_SOURCES` 加 `engine-shared.mjs`（构建是显式白名单，不加就抛错）。
3. **内嵌加载器**：模板求值 `memory-admin.mjs` 时是把 `node:` import 剥掉、用注入的绑定求值的，它没有模块系统
   ⇒ 现在把规范文件的源码**拼在模块体之前**（函数声明会提升）并剥掉那行相对 import，模拟"加载器把两个文件
   物化到同一个目录"。`check-embedded-loader.mjs` 镜像着这条变换链，同步改（这是有意维护的"被检验的重复"）。
4. `test-installer.mjs` 的 posture 计数 11 → 12，并把 `engine-shared.mjs` 加进存在性断言。

**验证（三个布局都实测）**：
- **离线扁平**：真 dsh 自举 profile 的门禁绿（`test: self-provisioned profile accepts a session`，10/10）——
  它就是把 `PRESET_BODY_FILES` 铺进一个临时 profile 再启动的；
- **package 布局**：`import('./dsh/host/memory-admin.mjs')` 与 `import('./dsh/host/math-memory-panel.mjs')`
  都成功（31 / 5 个导出）⇒ shim 真的被解析到；
- **内嵌求值**：`node scripts/check-embedded-loader.mjs <vault>` 跑到了捕获扫描（56 ms）——那条路径会调用
  `contentText`，所以不是"只求值没执行"；
- `node scripts/run-gates.mjs` = **47/49 passed, 2 skipped, 0 failed**。

**守卫随合并自动收口**：那一对从 `KNOWN_ESCAPES` 里删掉（`--sweep` 里它不再出现，留着会因"条目过期"报红）。
**读代码而不是信分数**还带出一个发现：`setTopFieldText`/`setTopField` 那对 0.836 的**并不是同义代码**——
host 经 `joinFrontmatterLines` 会**剥掉开头空行**，preset 内联 join 不会（空 frontmatter 体时前者产出
`key: value`、后者产出 `\nkey: value`）。我原先在守卫表里写的理由是错的，已改成 `action: 'divergent'` 并写明：
合并它等于把 host 的行为（被修好的那一侧）搬给 preset，那是**行为变更**，要单独一条提交加测试。

## 2026-09-26 · 引擎守卫补上"改名逃逸"检测（P2-B 第一步）

**问题**：`check-engine-sync.mjs` 的每一条判据都**按符号名配对**，所以"同一份代码换了名字"是它的
盲区。这个盲区已经吃过一次亏：`pathIsInside`（preset）/ `pathInside`（host）是同一个
**安全相关**（vault 边界判断）的助手，却因为名字不同而长期不被守卫看见（陷阱 64，2026-09-11 才
统一改名）。2026-09-26 用"同一套 span 抽取器 + token bigram 全量比对"手工扫出**还有 3 对**在盲区里，
外加一处结构性逃逸。

**这一步只做守卫，不动引擎**（改引擎是另一条提交、另一类风险）。新增与名字无关的
**token-shape 扫描**：

- 把 preset 的每个顶层声明与 host 的每个顶层声明两两比对（本次实测 **3537 对**），用
  **Sørensen–Dice 的 token-bigram 重叠度**打分——近似重复（差几个标识符，正是改名的样子）接近 1，
  无关函数远低；
- 超过阈值就必须登记在 `KNOWN_ESCAPES` 并写明理由与处置（`dedup` / `structural`），
  与 `KNOWN_DIVERGENT` 同一套纪律：**条目过期也是失败**（去重之后不删条目 ⇒ 红），
  这样"豁免表"不会退化成"随便漂移的通行证"；
- `--sweep` 打印最高分的跨名对与阈值，供重新定标（像 `run-gates --list`、`check-env-vars --list`）。

**阈值是量出来的，不是拍的**：已知 4 对落在 **0.792–0.844**，第 5 名是 **0.662**
（`parseLocalDay` ↔ `daysSinceText` —— 两个短日期助手仅仅"长得像"）。0.70 落在这道断层里，
所以既抓得住真重复，也不必让人去承认巧合。把它定在 0.62 会多报两对假阳性，定在 0.85 会漏掉
最低那对真重复。

**当前被守住（并与 `KNOWN_DIVERGENT` 的分工写清）的 4 对**：

| preset | host | 分数 | 处置 |
|---|---|---|---|
| `decodeZstdSessionLog` | `decodeSessionLog` | 0.844 | `dedup` |
| `setTopFieldText` | `setTopField` | 0.836 | `dedup` |
| `contentText` | `captureContentText` | 0.804 | `dedup` |
| `runSessionCapture` | `scanSessionCapture` | 0.792 | `structural` |

最后一对是**结构性**逃逸：host 把 112 行捕获循环从 `runSessionCapture` 里拆了出去（留下一个 10 行
包装），而名字判据登记的正是那个包装 ⇒ 真正的循环体从未被比对。现在它由这个扫描比对，于是那段
代码的漂移第一次有了足迹。

**变异验证（两个方向都必须红）**：
- **M11**：把 host 的 `setTopField` 改名为 `setTopFieldValue`（= 制造一个改名重复）⇒
  新对与"条目过期"**两条同时红**；
- **M13**：名字不变、给白名单那一对灌入约 90 个独特 token 使其相似度掉到 **0.598** ⇒
  "条目过期"红。
恢复后逐字节一致、exit 0。

**这一步之后仍待做（P2-B 的去重本体）**：把 3 对标记 `dedup` 的重复实现合并成一份。合并的可行形态
已在 `dsh/host/hook-frontmatter.mjs` 立过先例（规范实现 + 同相对 specifier 的 shim：package 布局解析到
shim、离线扁平布局解析到规范文件本身，shim 记在 `NOT_EMBEDDED`）。**已探明的障碍**：
`decodeSessionLog` 那一对不能简单合并——host 侧解压走的是**嵌入加载器注入的**
`zstdDecompressSync`（这正是 `KNOWN_DIVERGENT` 为 `readSessionHeader` 记下的偏离），所以合并要把
解压器**参数化**，而不是复制一份实现。

**验证**：`node scripts/check-engine-sync.mjs` = 绿（23 个共享符号：17 同步 + 6 有记录偏离；
4/4 改名重复已承认、0 过期、0 新增）；`node scripts/run-gates.mjs` = **47/49 passed, 2 skipped,
0 failed**。

## 2026-09-26 · `.deepseek/config.md` 的创建口径统一（P2-A3）

**先说我为什么没做原计划的 P2-A（把设置搬进 dsh `Config`）**：dsh 0.1.7 确实自带
`dsh-config-editor`（*"Persist plugin configuration through profile patches and Loader
reconciliation"*）+ Settings→Plugins 表单，收益是真的。但声明 `Config` 需要静态
`import z from "@deepseek-ai/schemastery"`，而我们的 preset 体文件住在 profile 目录里。
用 Node 的真实解析器实测：

```
从离线 notes-assistant profile 解析  @deepseek-ai/schemastery -> MODULE_NOT_FOUND
从 web profile 解析                  @deepseek-ai/schemastery -> .../web/node_modules/... ✓
```

`$DSH_HOME/profiles/node_modules`（app-boot 在 pnpm 装机时"heal"的那层）在离线装机上**不存在**
⇒ 静态裸 import 一旦加上，离线通道的 preset 就挂不上，**每次新建会话都失败**（陷阱 70 的形态）。
仓库自己的 `note-tools.mjs` 就为此写过动态加载（且那段注释还是按已退役的老路径写的）。
⇒ 原计划的 A 在**主通道**上不成立，已按此结论收口；改为做 A3（口径统一）。

**A3 修的是一处真实的语义漂移**：同一个"没有 `config.md` 就从脚手架创建"的操作有两个前端，
它们给的内容不一样——

| 键 | `dsh/templates/config.md`（权威） | 面板的字面量 |
|---|---|---|
| `autoArchive` | `true` | `false` |
| `captureSubagents` | `false` | **缺失** |

`autoArchive: true` 正是"体检把低效用卡移进 `.deepseek/archive/`"的开关，所以这不是文案差异而是
**行为差异**：同一个 vault 的默认值取决于你先点了哪个 UI 创建那个文件。

**改法**：
- `math-memory-panel.mjs` 新增 `configScaffold()`：**优先读真模板**（`../templates/config.md`，npm/bundle
  通道下可用，创建出的文件连字段说明都一致），读不到才退回字面量；字面量已按模板改正并 `export`。
  路由从 `CONFIG_FALLBACK` 改为传 `configScaffold()`。
- 新门禁 `check-config-scaffold.mjs`（**第 49 条**）：直接 `import()` 面板模块取**真实常量**（不是 grep
  源码），与真模板比对 frontmatter 的**键集合、顺序、每个值**和标题行；再断言 `configScaffold()` 在模板
  可达时确实返回模板本身。用共享的 `frontmatterSpan` 取块——重打分隔符正则会被
  `check-frontmatter-source.mjs` 拒绝（这条门禁第一次跑就抓到了我自己犯的这个错）。
- 变异验证：**M9** 把回退里的 `autoArchive` 改回 `false` ⇒ 红；**M10** 删掉 `captureSubagents` 行 ⇒
  键集合与缺失值两条同时红；恢复后 exit 0。

**验证**：`node scripts/run-gates.mjs` = **47/49 passed, 2 skipped, 0 failed**（门禁 48 → 49，AGENTS §4
的计数由 `check-doc-counts.mjs` 守住）；`main.js` 已重建（720,829 字节）。

## 2026-09-26 · junction 镜像退役：侧栏皮肤中心改为显式安装（P2-D）

**问题（先取证，因为它推翻了原计划）**：插件在 `onLayoutReady` 无条件调用
`syncGlobalPackageLinks(home)`，用**目录链接**把 web profile 的整片 `@linxin666`
镜像进笔记 profile（本机 **18 条**）。它存在的理由是：

> 皮肤管理器把活动皮肤写进全局 `$DSH_HOME/cordis.patch.yml`，而全局层作用于**每一个**
> profile，所以侧栏 profile 也必须能解析 `@linxin666`。

取证发现**这个前提已经不成立**：`@linxin666/dsh-client-ui-skin-center@0.4.2` 的 README 原文是
*"no reload, no **cordis.patch.yml rewrite**, no restart"*——皮肤 v2 是"纯资源目录 + 浏览器半
实时切换"，v1 写进 home 根 `cordis.patch.yml` 的受管段还会被它的 legacy bridge **清掉**
（issue #788）。本机实测：`$DSH_HOME/cordis.patch.yml` 里**只有 pretooluse-guard，一行 skin 都没有**。

也就是说，**镜像的全部理由是历史**，而它留下的只是副作用：在本机（2026-09-25 全损过一次 harness
home、目录链接是疑似载体、全局守卫此后禁止 agent shell 工具建链接）每次启动建 18 条链接，
**而且守卫看不见**——它拦得住 `pwsh`/`node` 的 `mklink`/junction，拦不住 Obsidian 插件进程里的
`symlinkSync`。

**现在还需要 `@linxin666` 的只剩一处**：设置项 `enableSkinCenter` 往 overlay 追加
`ui-skin-center` + `ui-web-ui-settings` 两行，让侧栏里也有那个选择器。这两个包带**真实运行时依赖**
（`jpeg-js`、`lightningcss` + 其原生包、`yaml`、`schemastery`，共约 1.9 MB），所以"像客户端半个
那样拷进 `node_modules`"会解析不了依赖——**`dsh plugin add` 是唯一正确的安装器**。

**改法（用户选定"显式安装"）**：
- **删除** `syncGlobalPackageLinks` 及其反向清理、`readSkinFallbackBlock` / `stripSkinFallbackBlock`，
  以及 `onLayoutReady` 里那次无条件调用；`fs` 里 `lstatSync` / `rmSync` / `symlinkSync` 随之从
  require 列表移除（它们在本文件已无其它用途）。
- **新增** `installSkinCenterPackages(home, done)`：跑
  `dsh plugin --profile notes-assistant add @linxin666/dsh-client-ui-skin-center @linxin666/dsh-client-ui-web-ui-settings`，
  `stdio: 'ignore'`（受限环境禁止管道捕获子进程输出），**成功与否由文件系统判定**——
  `close` 后重新检查那两个包在**本 profile**里是否真的存在，从不只看退出码。
- **`skinCenterMountable()` 改为纯文件系统判据**（本 profile 里装着这两个包才挂那两行）：
  `writeNotesAssistantPatch()` 每次启动都跑，而它**不能有副作用**——一旦把"顺带装个包"塞进去，
  就变成在渲染进程里同步等一次 pnpm。
- 设置页新增一个按钮「把皮肤中心装进侧栏 profile」，并显示当前状态（已装 / 有可装版本 / 无来源）；
  开关打开但包没装时给出**指向那个按钮**的提示，而不是含糊的"未检测到皮肤包"。
- **`SKIN_FALLBACK` 保留**，但它现在有了独立的理由：它读机器级 patch 里仍被引用的 `ui-skin-*` id
  并写成 `disabled: true`。这件事**不依赖镜像**（对手工写过 v1 行的机器仍是有效防御），而且从
  "只在 web profile 缺失时降级"变成**每次启动重算**（旧实现里那块内容是"被刷新擦掉再重放"，
  时序上曾经失效过一次——见 CHANGELOG 2026-09-11 那条）。

**删掉的门禁**：`check: mirror cleanup (dangling @linxin666 junctions)`（7 项、做过变异验证）——
它测的是"镜像清理得干不干净"，而**被测代码整段退役了**。保留它只会养一段死代码，与本轮 B2 同一
条纪律。门禁总数 **49 → 48**（由 `check-doc-counts.mjs` 守住）。

**保留/更新的防御**：`check: skin fallback` **保留**（它断言 base profile 里不得硬挂任何
`@linxin666`——在"包必须真装进本 profile"的新形态下，这条比过去更重要），只更新了头部注释。

**首次启用成本要说清**：`enableSkinCenter` 在本机 `data.json` 里是 `true`，但这两个包**从未**装进
笔记 profile（过去靠镜像"看起来装着"）。这次改动之后侧栏皮肤中心在**点一次按钮之前不生效**——
为了避免用户以为功能坏了，开关的提示直说要点那个按钮。

**新增的两条不变量断言**（都加进 `check-skin-fallback.mjs`，因为这个文件本来就在守"base profile 不得硬挂
`@linxin666`"）：
1. **挂载判据必须是本 profile 的 scope**（`skinCenterMountable` 里出现 `obsidianSkinScope(home)`、且
   不再出现 `webSkinScope(home)`）——判据退回 web scope 就正好恢复了"镜像时代的条件"；
2. **插件源码里不得出现建链接的调用**（`symlinkSync(` 与 `'junction'` 字面量）。注意用**调用形态**
   而不是裸词匹配：本文件的注释里就写着这两个名字（解释它们为什么被删掉），裸词匹配会自伤。

**变异验证**（新守卫必须证明它在该报错时确实报错）：
- **M7** 把 `skinCenterMountable` 的判据改回 `webSkinScope(home)` ⇒ 两条断言红、exit 1；
- **M8** 重新插入一行 `symlinkSync('a','b','junction')` ⇒ 两条断言红、exit 1；恢复后 exit 0。

**验证**：`node scripts/run-gates.mjs` = **46/48 passed, 2 skipped, 0 failed**（两次 SKIP 仍是本机
没有已部署的 `notes-assistant` profile）；`npm run qa` = seed-probe 8/8。
`node --check obsidian/main.template.js` 通过；`main.js` 已重建（718,895 字节，14 个内嵌源），
`check-bundle-freshness` 逐字节确认提交的 `main.js` == 用当前模板的全新构建。

## 2026-09-26 · 退役 `.agent-presets/`（步骤 B2：删掉死代码并改名）

**状态**：已实施。这一步**不改变任何行为**，只把 B1 之后确定无人调用/无人读的东西清掉。

**删了什么，凭什么说它无人调用**：
- `syncPresetTree`（及其 `filesUnder` / `sameFile` / `pruneExtras`）：生产代码零调用——
  `grep syncPresetTree` 只剩它与测试自己。它做的"目录式 preset 同步"在 0.1.7 被
  bundle 里的**声明**取代了（模块按包内路径或 profile 目录里的 `./name` 解析）。
  它此前还被 `gates.mjs` 的 `syntax` 与 `test: preset sync` 两条门禁"养着"——
  **门禁在保护一个已退役的机制**，这正是本轮要拆掉的东西。
- 连带删掉当轮新增门禁里那句"它已无生产调用方，仅测试在跑"的注释所指的状态。

**改名**：`dsh/host/preset-sync.mjs` → `dsh/host/channel-owner.mjs`
（它现在只回答"这个 profile 归哪条通道"，`preset-sync` 已经是它的历史）;
配套 `scripts/test-preset-sync.mjs` → `scripts/test-channel-owner.mjs`（同理由），
门禁名 `test: preset sync` → `test: channel ownership anchor`。
用 `git mv` 保留历史；`scripts/build-obsidian.mjs` 的 `NOT_EMBEDDED` 条目、
`gates.mjs` 的 syntax 条目、`dsh/host/index.mjs` 与 `dsh/install.mjs` 的 import 同步更新。

**联动更新**（都是"引用了刚被删掉的东西"的地方）：`check-patch-yaml.mjs` 与
`gates.mjs` 里"别的门禁把这些文件当文本读"的举例（原先举 `test-preset-sync.mjs` 的
逐字节比对，现改举 `test-installer.mjs` 的漂移比对）、`test-installer.mjs` 的注释指向、
`main.template.js` 的注释指向（⇒ 重建 `main.js`）、`ARCHITECTURE.md` 的入口地图与
`npm test` 行。

**验证**：`node scripts/test-channel-owner.mjs` = **15 passed, 0 failed**（锚点优先级 8 +
`profileDirFromCtx` 3 + 运行时守卫对照 4——最后一段用 cache-busting 的 in-process `import()`
直接调**真的** `dsh/host/index.mjs`，因此这几条断言不是"复制一份逻辑来测"）；
`node scripts/run-gates.mjs` = **47/49 passed, 2 skipped, 0 failed**。

## 2026-09-26 · 退役 `.agent-presets/`（步骤 B1：停止写入）

**状态**：已实施。步骤 A（锚点迁移 + 回退读取）见下一节；**B2（删掉 `syncPresetTree` 与它那两条门禁）待做**。

**为什么现在能停写**：`.agent-presets/<id>/` 的**唯一**剩余意义是通道归属标记，而归属已经在步骤 A
迁到 `<profile>/.install-manifest.json`（三条通道本来就都在写它）。preset 实体自 0.1.7 起由
bundle patch 里的声明提供，模块按包内路径或（离线通道）profile 目录里的相对路径解析——那个目录
**没有任何读者**。

**做了什么**：
- `dsh/install.mjs`：删掉 `directInstallPreset()`（它把 5 个 preset 文件 + `.owner.json` 写进旧目录）
  ，`--direct` 只走 `directInstallProfile`；`--force` 也不再补写旧 marker（profile 清单已经写了
  `owner=npm`，而 `readChannelOwner` 优先读它，陈旧 marker 因此无害）。
  `uninstall` 保留**迁移清理**分支：旧目录还在就删掉，没有就什么都不做；`status` 在发现旧目录时
  打印一行 `retired: [present] …`，让残留状态可见而不是静静躺着。
- `obsidian/main.template.js` 的 `bootstrapDshConfig`：不再写旧目录（5 个 `ensureFile` + 一个 marker
  写入），**冲突守卫改成先读 profile 清单、再回退旧 marker**——模板不能 import `preset-sync.mjs`
  （那是 `NOT_EMBEDDED`），所以这里是同一套优先级的一份内联实现，与宿主那份行为一致。
  连带的 `writeOwnerMarker` 随之删除（零调用方）。**重建了 `main.js`**。
- `scripts/lib/isolated-dsh-home.mjs`：删掉 `withPreset` 分支（探针不再需要种那个目录）。
- `scripts/test-installer.mjs`：断言反过来——**旧目录不得被创建**、不得写旧 marker；而卸载时
  **测试自己造一个**（模拟 2026-09-26 之前的装机）并断言它被清掉；冲突用例保留"只有旧锚点"的
  迁移路径。

> **保留回退是有意的，不是没删干净**：把回退也删掉，2026-09-26 之前装的机器会变成"无主"，
> 另一条通道就会静默接管——那正是这一轮要修的缺陷本身。回退的寿命至少到下一次大版本。

## 2026-09-26 · 通道归属锚点从退役目录迁到 profile 目录（步骤 A/两步）

**状态**：步骤 A 已实施（新锚点 + 旧锚点回退 + 三处读写归一）；步骤 B（删旧目录的写入与
`syncPresetTree`）待做。

**问题**：npm / direct 两条通道的冲突守卫，**唯一**能查的锚点是
`$DSH_HOME/.agent-presets/<notes-assistant>/.owner.json`——而那个目录自 dsh 0.1.7 起
**没有任何代码读它**。也就是说「把死目录清掉」这个看起来最顺手的动作，会让守卫
**静默失效**：两条通道此后互相覆盖、一句提示都没有。讽刺的是，文档里到处写着"这个目录已经死了"。

**修法（步骤 A）**：锚点换成 `<profile>/.install-manifest.json` 的 `owner`——**三条通道本来
就都在写它**（`install.mjs` 的两条路、Obsidian 引导），所以这次不需要新增任何写入，只需要
规定**读的优先级**：

- `dsh/host/preset-sync.mjs` 新增 `readChannelOwner({profileDir, home, presetId})`：
  **profile manifest 优先，退役的 `.owner.json` 仅作回退**（旧装机只有后者；把它当成
  "无人拥有"正是这条函数要防的静默接管）与 `profileDirFromCtx(ctx)`（`ctx.baseUrl` 实测锚点）。
- `dsh/host/index.mjs` 的运行时守卫、`install.mjs` 的三处冲突检查/`status`/`uninstall`
  全部改走它；**一次查询**取代了原先"分别读两个 marker、可能各自得出不同结论"的写法。
- `install.mjs` 原本自己写了一遍 `.owner.json` / `.install-manifest.json` 两个**文件名字面量**，
  现在从 `preset-sync.mjs` 导入——第二份字面量正是两个锚点会各自漂移的入口。

**验证**：
- `test-preset-sync.mjs` 从 20 项扩到 **35 项**：锚点优先级 8 项（含"两个锚点冲突时 manifest 赢"、
  "manifest 坏 JSON 不致命"、"没有 owner 的 manifest 不算拥有"、"没有任何锚点 ⇒ 无人拥有"）、
  `profileDirFromCtx` 3 项，以及**运行时守卫的对照实验 4 项**——用带 cache-busting 的
  in-process `import()` 起两份 `host/index.mjs` 实例（`apply` 有模块级 `mounted` 旗标，同进程只能
  跑一次），差分条件是"manifest 说 direct、旧 marker 说 npm"：守卫必须跳过**并点名 manifest**，
  且面板/工作区**一次都没被尝试**；无锚点的那份必须正常激活。
- `test-installer.mjs` 的冲突用例拆成两条：**只有旧锚点**（旧装机）必须拒绝；
  **两个锚点冲突**时 manifest 说了算，也必须拒绝；`--force` 之后**两个锚点都**变成 direct。
- 端到端：把 manifest 改成 `npm` 后 `--direct` 装拒绝（exit 1）；**再把 `.agent-presets/` 整个删掉，
  仍然拒绝** —— 这正是本次迁移的目的。
- 变异验证：守卫退回"只读旧 marker" ⇒ 运行时那两条断言红（33/35）。

## 2026-09-25 · dsh 0.1.7 适配（P0 preset 断代 + V4 日志选择 + 悬空镜像）

**状态**：P0 与两条 P1 已实施并有回归。完整评估、逐条证据与剩余项见
[`dsh-0.1.7-adaptation.md`](dsh-0.1.7-adaptation.md)。本轮口径：`@deepseek-ai/dsh`
`0.1.5-rc.3` → **`0.1.7-rc.2`**（本机实装），`@linxin666/dsh-web-all` `0.3.20` → **`0.4.2`**。

**为什么这次不能"只补几个字段"**：上游在 0.1.7 把两件**结构性**的东西换掉了 ——
agent preset 的载体，与会话日志的世代命名。前者让侧栏**完全起不来**（不是降级，是新建会话必失败），
后者是**静默**的（读旧日志 ⇒ 新轮次永不落盘，界面一切正常）。

**① P0：preset 从"目录"改成"声明"，而解析锚点不是直觉里的那个位置。**
0.1.7 起 `.agent-presets/` 不再被读（`.agent-presets` / `preset.yml` / `includeUserRoot`
三个字符串在全库 0 命中），preset 变成一条普通 Cordis 行
`name: '@deepseek-ai/dsh-agent-preset'`、`config.plugins` 放组合。落地形状：

- **声明是生成的**：`scripts/build-preset-declaration.mjs` 从 `dsh/preset/agent.cordis.yml`
  + `preset.yml` 生成带标记的 `- insert:` 块，写进**两个通道**的 patch
  （`dsh/cordis.patch.yml` = npm bundle；`dsh/profile/notes-assistant.patch.yml` = Obsidian `--patch`）。
  生成而不是手抄，是因为这等于把组合复制一份；`test: agent preset mounts` 里有一条
  **逐字对比**的漂移断言，手改任一侧就会红。
- **模块铺进 profile 目录**：`dsh/preset/preset-deploy.mjs`（npm 宿主插件与 Obsidian 引导共用）。
  **这是本轮最容易搞错的一点**：相对 `name:` 的锚点是 **profile 目录**，不是声明它的 patch 文件所在目录
  —— 见 handoff §4 陷阱 92（含差分实验与代码依据：registry 的 `register()` 捕获的是服务自己的 ctx）。
- **默认预设行也修了**：`dsh/profile/cordis.patch.yml` 里那条 `- id: agent-presets` 在 0.1.7 上
  **匹配不到任何行**（发行 id 已改为 `agent-preset-registry`，`includeUserRoot` 也随之消失）。
  patch 匹配不到只 warn 并跳过，所以它不仅没配成默认预设，连"这条 patch 存在"都是假象。
  实测判据：`dsh --profile notes-assistant --dump-config` 现在**不再打印**
  `patch: entry "agent-presets" not found`，且 registry 行 `default: notes-assistant` 生效。
- **证**：门禁 `test: agent preset mounts (real dsh)` 由
  `agent-preset/not-found`（`available=["standard","ptc","minimal","cordis"]`）变为
  **`{"ok":true,"value":{"sessionId":"session-probe-…","agentPreset":"notes-assistant"}}`**（16/17 → 17/17；
  剩下那条是"用户真实 home 的工作区表没有临时登记"，属历史残留，见下）。

> **诊断陷阱（已记 handoff 陷阱 93）**：模块解析失败时**看不到** `ERR_MODULE_NOT_FOUND` ——
> loader 的 `_init()` 把 import 异常记进 logger 后直接 return（fiber 不创建），preset 审计只有
> `math-memory (./math-memory.mjs): never started`。所以门禁**不能**锚错误文本，要锚
> `agentPresets/list` 无 `broken` + `session/create` 是否 `ok:true`。

**② P1：V4 日志的权威版本判据（静默数据陈旧）。** 会话格式升到 V4，新文件名
`session.v4.jsonl.zstd`，且迁移**保留旧代**。旧判据是
`/\.v3\./.test(path)` 二选一 ⇒ `isNewerArtifact(v4, v3)` 返回 `false` ⇒ **选旧 V3**。
后果两条：对话索引落后；自动捕获的 `fingerprint`/`lastSeq` 锚在不再写入的 V3 上 ⇒ 新轮次永不落盘。
本机实测当时 **2 个会话目录 v3+v4 并存且 V4 更新**。修法：`artifactGeneration(path)` 取世代号
（无标记 = 0，`.vN.` = N），**先比世代号、mtime 只作同代兜底**；两份实现同步，
并把新符号**钉进** `check-engine-sync.mjs` 的共享清单（23 个符号：17 同步 + 6 有记录的偏离）——
这是照着坑 64（改名即逃出守卫）刻意做的。

> **测试纪律**：新断言**先在旧代码上跑红**（386/391，5 条红），再修，再绿（391/391）。
> 夹具的 mtime 是**故意交叉**的（V4 更新但文件更旧），这样"按世代号"与"按 mtime"不会互相冒充。

**③ P1：`dsh-web-all` 0.4.x 之后的悬空镜像。** 0.4.0 把 `dsh-perf` / `dsh-doctor` / `dsh-skins`
/ `dsh-web-ui-all` 等并入聚合包。而 `syncGlobalPackageLinks` 的镜像循环只遍历 **web 侧现存**的包
⇒ 被删掉的包**永远不会被回头处理**，链接一直指着不存在的目标；`existsSync` 会跟随 junction，
把断链也报成"不存在"，所以这个缺陷长期不可见。本机实测 **9 条**悬空链接。
修法：多一趟**反向**遍历（只删 junction，真实目录与文件一律不碰），新增门禁
`check: mirror cleanup (dangling @linxin666 junctions)`（7 项，**做过变异验证**：去掉第二趟 ⇒ 5/7 红）。

**顺带（非上游变更）**：清掉了本机工作区表里 10 条 2026-09-24 的探针残留
（`scripts/qa/clean-probe-workspaces.mjs --apply`，先写 `.bak`），`test: agent preset mounts`
由 16/17 回到 17/17。**这条断言锚在用户环境数据上**，见到它红先跑一次 dry-run 确认是不是旧垃圾，
**不要**改断言（已补进 handoff 陷阱 91 的补充条）。

**④ 阶段 3 真机验收抓到一个仓库门禁看不见的缺口（已是 handoff 陷阱 94）。** 上面三条做完、
`npm test` 全绿之后，**从现场**（真实 `$DSH_HOME/profiles/notes-assistant`）再验一次仍然
`agent-preset/not-found`：声明在 `cordis.patch.yml` 里，**却不在真正作为 `--patch` 传入的
`notes-assistant.patch.yml` 里**。仓库侧门禁是"自己铺自己验"，证明的是**仓库**对；真机上那份是
安装/引导写出来的，两者可以不一致而不被任何仓库门禁发现。修完把它固化成新门禁
`test: deployed profile accepts a session (real dsh)`（8 项）——从**已部署**的 profile 起隔离副本、
只回填引导会写的东西，再真建一个会话；与 `test: agent preset mounts`（仓库侧）分工互补，两条都绿
才算两条路都对。**教训**：交付"配置类"改动时，必须从现场再验一次，不能只信"从仓库重建"的夹具。

**⑤ B1：补上 dsh 兼容性声明。** 0.1.7 的插件兼容性门禁读 **`peerDependencies`**（不是
`engines.dsh`——这是本轮探针纠正的误解之一），而本仓此前什么都没声明 ⇒ 等于跳过检查。
现在 `peerDependencies["@deepseek-ai/dsh"]` 与 `dsh.engines.dsh` 同时声明 `>=0.1.7-rc.2`
（实际验证过的版本），并在 `check-version-consistency.mjs` 里加了"两者必须一致"的断言
（**变异验证**：把 peerDeps 改成别的范围 ⇒ 该门禁报错）。

**结论**：`node scripts/run-gates.mjs` **45/45**（门禁总数由 43 → 44 → 45）。
本轮**未做**：把 Obsidian 侧插件开关搬到 dsh 插件 `Config`（0.1.7 的 `meta.volatile` 免重载能力）；
客户端包的 `locale/<lang>.json` 多语言标题与 `package.json.icon`；
`decodeZstdSessionLog` / `decodeSessionLog` 的名字统一（双份守卫的盲区）。三项都在
`dsh-0.1.7-adaptation.md` §5/§9 挂着，都不影响可用性。

> ⚠️ **工具纪律（本轮真踩到）**：更新文档计数时我用 PowerShell `Get-Content -Raw` +
> `[IO.File]::WriteAllText` 往返，把 `AGENTS.md` 与 `handoff.md` 的中文整篇变成 mojibake
> ——文件仍是合法 UTF-8，所以**没有任何门禁发现**，是 `git diff` 里满屏 `鈥?` 才暴露的。
> ⇒ **改仓库文本一律用 read/edit/write 工具**；`git diff` 里中文的显示也不可信（控制台编码）。

## 2026-09-25 · 落笔路径自述诊断 + 探针改动了用户持久状态（拖拽仍未完成）

**状态**：拖拽「从文件树拖进输入框」**仍未完成**。本条只记两件当天真正落地的事，接续入口是
[`docs/drag-to-mention-progress-2026-09-25.md`](drag-to-mention-progress-2026-09-25.md)。

**① 落笔路径自述诊断（提交 `9790420`）。** `insertMentionText` 的契约是布尔 —— 插进去了 `true`，
否则 `false`，**没有"为什么"**。于是现场"拖进去没反应"时日志里一个字节都没有，而当天排查正好卡在
这里：SSE 在进程层面完全正常（POST 204 → `data: "路径"`）、页面也确实订阅着、composer 是页面上
**唯一**的 `[contenteditable="true"]`、直调 `__dshMentionInsert` 就能落笔 —— 可草稿是空的。
修法是让**静默的失败分支自述**：

- `describeMentionInsert()` 把落笔拆成可观察步骤（`step` / `ok` / `editable`（可编辑元素个数）/
  `target`（命中的元素）/ `textLen` / `error`）；
- `reportMentionDiagnostic()` 把诊断 fire-and-forget 发回 Obsidian 那侧（`fetch` + `mode:'no-cors'`：
  跨源写、不需要读响应），写进插件日志；
- **每一次落笔都上报**（成功与失败都报）。不留"只在失败时报"：那要先判断返回值，而"处理器到底
  有没有被调用"本身正是最容易丢的一环 —— 当天现场就是它；
- `LinkServer` 新增 `/mention-report`（只用查询参数、白名单字段、逐值截断：这是**页面可控输入**，
  不能往日志里灌任意内容），地址由 `mentionChannelMeta` 作为第二个 meta 注入；
- 服务端补两条**永久留痕**：`/mention-stream` 连接时记**订阅者数量**、`/mention` 收到时**先记订阅者
  数量再推送**。"推给了 0 个订阅者"与"推了但没落笔"此前在日志里长得一模一样，而这两种的修法完全不同。

**② 探针改动了用户的持久状态（我自己造成的，已清）。** `dsh/profile/math-memory-workspace.mjs` 会把
`DSH_WORKSPACE_ROOT` **登记**进 `$DSH_HOME/storages/workspace.json`，而所有 QA 探针都为"不碰真实
vault"用 `mkdtempSync` 造临时 vault 起 dsh ⇒ **每跑一次探针，用户侧栏的「工作区」列表里就多一条**
`C:\Windows\Temp\dsh-*-probe-*/vault`。反复调试那几天累计 **38 条**，列表被同名 `vault` 填满之后
页面会先显示"选择工作区"而不是直接给输入框 —— **看起来像功能坏了**，实际是我弄脏了用户环境。
清理脚本 `scripts/qa/clean-probe-workspaces.mjs`（只删系统临时目录下的登记、先写 `.bak`、默认
dry-run）已入库；教训写进 `docs/handoff.md` §4 陷阱 91。

**③ 一条被误用的观察（陷阱 90）。** 我用"日志里没有诊断行"推断"处理器没执行" —— 而当时线上跑的
客户端包是**旧构建**（页面加载时取的，服务重启前一直是旧的），它**根本没有**那段诊断代码。
**"我没观察到" ≠ "它没发生"**：用一条"还没被部署的代码"的沉默当证据，等于拿空气当证据。
纪律：判定"某段代码有没有被执行"之前，先证明那段代码**在运行的构建里**。

**夹具坑（都表现为"产品像坏了"，实际是夹具缺件，已写进接续文档）**：改写正文的反代必须禁掉上游
压缩（否则 gunzip 纯文本失败、页面永远 `loading`，而 curl/node 自测看不到）；反代必须代理
WebSocket `upgrade`（否则页面停在"重新连接中"）；夹具 vault 要用唯一名字；假 DOM 缺
`querySelectorAll` 会让落笔路径走 `query-threw` 分支造成假红。

**④ dsh 0.1.7 的 preset 断代（环境结果，不是本仓回归）。** 用户机器的 dsh 于当天 10:28 升到
`0.1.7-rc.2`，它**不再读** `$DSH_HOME/.agent-presets/<id>/`（内置技能 `editing-cordis-compositions`
原文：*"Nothing reads that directory any more."*），preset 改为 `@deepseek-ai/dsh-agent-preset` 的
插件行声明。于是 `notes-assistant` preset 认不出来、**会话完全起不来**。判据：门禁
`test: agent preset mounts` 红，且**在纯净 HEAD 上一样红** ⇒ 按 AGENTS.md §4，这是环境结果，
**不要**改断言或文档去"修"。已登记进 handoff §7，用户决定新开会话专门适配。


## 2026-09-21（续）· 拖拽引用的**装配**缺口：包在 `node_modules` 里，却没有任何 loader 挂载它

**用户实测**：「有提示条了，但是松手后文件并没有进对话框」——拖拽被接住了（提示条是 Obsidian 那侧的
落点），但草稿始终为空。**上一节记的是"代码怎么写"，这一节记的是"代码为什么没被加载"**，两者是同一个
功能的两半，而坏掉的是后一半。

**故障区间由插件日志夹死**（`<vault>/.obsidian/plugins/dsh-math-assistant/debug.log`）：

```
[drop] 收到拖拽，解析结果="抄书/最优传输/最优传输2"
[drop] 直插=false
[drop] /mention 响应 204（抄书/最优传输/最优传输2）      ← 连续 5 次，全部如此
```

即：**Obsidian 侧完全正常**（解析对了、服务端也收下了）。断点在"送进页面之后由谁落笔"。

**两个独立成因，缺一都修不好**：

1. **直插那条路结构性不存在**：`insertMentionIntoFrame` 调 `frame.executeJavaScript` —— 那是 Electron
   `<webview>` 的方法，而侧栏里放的是**跨源 `<iframe>`**（`app://obsidian.md` 与 `http://127.0.0.1:3180`
   不同源），没有这个方法 ⇒ 按设计返回 `false`。**日志里的 `直插=false` 是正确行为，不是 bug。**
2. **兜底那条路没有接收方**：`/mention` → SSE `/mention-stream` 那半边要求页面里跑着**客户端的客户端
   半个**（它才 `window.__dshMentionInsert` + 订阅 SSE），而那个包**只躺在 `node_modules` 里，没有任何
   loader 行挂载它**。于是 `pushMention` 每次都落进空队列（`mentionClients.size === 0`）后被挤掉：
   **204 是真的，送达是假的。**

**根因（"装好了"却"没挂上"）**：安装器 `install-into-profile.mjs` 把 loader 行**追加到
`profiles/<profile>/cordis.patch.yml`**。但 Obsidian 插件在**每次启动服务时**都用内嵌副本重写
`notes-assistant.patch.yml`（`obsidian/main.template.js` 的 `buildNotesAssistantPatch`），而启动命令是
`dsh --profile notes-assistant --patch …/notes-assistant.patch.yml` —— **`cordis.patch.yml` 压根不在这条
启动路径上**。两头都错：追加到 A 的行会被覆盖，追加到 B 的行同样会被覆盖。

| # | 谁在说谎 | 真相 |
|---|---|---|
| 1 | 安装器的成功判据 `patch.includes(PKG)` | **子串**检查：证明"文件里出现过包名"，证明不了"有一行 id 挂载了它" |
| 2 | `test-installer.mjs` 的"仓库内容是**前缀**、追加块含包名" | 这条断言**把 bug 写成了期望** —— 等于给故障盖章 |
| 3 | `check-patch-yaml.mjs` 的"id **不冲突**" | 不冲突 ≠ 存在。**只证明了没有撞车，证明不了它在那儿** |
| 4 | `drop-to-mention-e2e.mjs` 那条"该 profile 自己加载了客户端半个" | 探针起实例时**没传 `--patch`** ⇒ 那台 profile 本来就不加载它 ⇒ **长期为红，等于没有断言**（同族：坑 56/59/69） |

**修法与纪律**：
1. **那一行必须是发布物的一部分**：写进权威源 `dsh/profile/notes-assistant.patch.yml`（由 build 内嵌进
   `main.js`，每次启动重写时自然带上）。**"安装期写文件 + 运行期重写同一文件"的地方，必须先问谁是权威。**
2. 安装器只做"**装包 + 校验行在**"，不再往任何 patch 文件写行；并把 `OVERLAY_FILE` 作为唯一权威写进注释。
3. 门禁从"不冲突"改成**"恰好出现一次"**：零次＝静默失效，两次＝`duplicate loader entry id`（整个 profile
   起不来）。**变异验证两种红都做过**（删行 → 红；在另一层加同 id → 红），恢复后 20/20。
4. `test-installer.mjs` 的"前缀"断言**删除**，改为"`cordis.patch.yml` 也必须逐字节等于仓库源"（它不再是
   例外）+ 断言 overlay 里真的解析出那一行、且 `name` 指向安装器会装的包、且该 id 全 profile 只出现一次。
5. 探针改为照抄插件真实启动参数（含 `--patch`），于是 `present:true, handlers:5` 第一次由探针自己验到，
   端到端 **14/14**。
6. **判据要锚在结构上，不要锚在子串上**："装好了"必须由"能解析出一行 id、且它指向的包确实存在"来证。

**为什么这条值得单独记**：拖拽功能**每一段代码都测过、每一段也都是对的**（载荷解析、合成 paste、SSE、
CSRF、门禁），坏的是**装配** —— 而装配恰好落在"安装器"与"插件每次启动重写 overlay"这两个各自都很合理的
设计的**接缝**上。**"装进 profile"不等于"界面里加载了它"。** 已记进 `docs/handoff.md` §4 陷阱 89。


## 2026-09-21 · 拖拽引用落地：从 Obsidian 文件树拖一篇笔记进输入框

**用户诉求**（原话）：「我就是希望能够从 Obsidian 左侧的文件夹中拖拽文件到 dsh 对话框里」。
规格与落地记录在 `docs/drag-drop-design-2026-09-21.md`；这里只记**为什么这么实现、以及验证是怎么被
自己的夹具骗了三次**。

**链路**：文件树拖拽 → 跨源 iframe 内 `document` 的 `drop` → 解析
`obsidian://open?vault=…&file=<库内路径>` → 在 composer 上派发一次**合成 `paste`**（文本
`@库内路径 `）→ 宿主自己的 paste 处理器插到光标处。

**为什么用合成 paste，而不是官方 `SessionInput.setDraft`**：
`setDraft` 需要**会话作用域的 ctx 或会话 id**（客户端根上下文里没有"当前会话"的公开读法），
而且它**整体替换**草稿 —— 用户拖进来时草稿里往往已经有半句话。而 dsh 的 composer 自己注册了
paste 处理器（`dsh-client-ui-conversation/lib/client.js:15259-15273` 读
`clipboardData.getData("text/plain")` 再走 `pasteText`），于是"把文本递给宿主、让宿主决定插到哪儿"
改动面最小。代价：**它依赖宿主行为而非公开契约** ⇒ 由端到端探针钉住（下面第 2 条）。

**验证的三层 + 两次变异**：
1. 零 token 回归 `test-drop-mention.mjs`（**47 项**，新门禁 `test: drop-to-mention`）：
   **用宿主的 ModuleLoader 协议求值真产物**（`lib/client.js`），再驱动它产出的真处理器。
   变异验证两次：去掉 `//` 空段拒绝 → 红；去掉 `drop` 的 `preventDefault` → 红。
2. 端到端探针 `scripts/qa/drop-to-mention-e2e.mjs`（**9/9**）：独立 dsh + headless 浏览器，
   CDP `Input.dispatchDragEvent` 投递**与实测一致的载荷** → 断言草稿里出现 `@库内路径`。
3. 接缝探针 `scripts/qa/composer-drop-probe.mjs`（7/7）：输入框是 Lexical `contenteditable`、
   `document` 冒泡阶段收得到 drop、合成 paste 能落进草稿。

**客户端半个的安装路径（同日补上，否则前端功能等于没装；过程中把用户侧栏搞挂过两次）**：本功能
（以及记忆面板的 Settings 面板）在 **dsh web 客户端半个插件**里，而它此前**只被装进 `web` profile**
—— Obsidian 侧栏跑的 `notes-assistant` profile 只有宿主半个 ⇒ **侧栏里根本不会加载它**。这正是
"代码对、测试绿、用户却用不上"的典型形态。修法：`dsh/client-panel/install-into-profile.mjs` 把安装
逻辑抽成导出函数 `installClientIntoProfile()`（CLI 行为不变），`dsh/install.mjs` 的 `--direct` 分支
装完 profile 后调用它（幂等），`scripts/deploy-local.mjs` 走的正是这条安装器路径；
`commandInstall`/`directInstallProfile`/`main` 因此改为 `async`。

**但这一步连撞两个 cordis 硬失败，用户的侧栏真的起不来了**（报错原文：
`dsh: plugin tree failed to load: … duplicate loader entry id: math-memory-panel`，随后还有
`webserver: duplicate prefix route "/memory-panel"`）：

| # | 现象 | 根因 | 修法 |
|---|---|---|---|
| 1 | `duplicate loader entry id: math-memory-panel` | 插入行 id 用了 `math-memory-panel`，而 `notes-assistant.patch.yml` 里**已经**有一个同 id 的宿主半个 —— 两个 patch 层各插一个同 id | 插入 id 改为 `math-memory-client-panel`；安装**前**扫全部 `*.yml` 查 id 冲突，冲突即中止且**不写任何文件**；门禁 `check-patch-yaml` 断言该 id 不与任何已发布行 id 冲突（做过变异验证） |
| 2 | `webserver: duplicate prefix route "/memory-panel"` | 包的 `index.mjs` 用的是 `host/math-memory-panel.mjs` —— **正是注册路由的那个模块**；而 profile 里已有独立宿主半个 ⇒ 两个条目注册同一前缀 | **profile 已有独立宿主半个时，本包的宿主半写成空实现**，只交付客户端半个；没有独立宿主半个的 profile（如 `web`）才用真宿主 `host/index.mjs` |

**教训**：`id` 与**路由前缀**是跨文件、跨 patch 层共享的命名空间，而这两个风险此前**没有任何东西**
在写之前检查。现在安装时（`findIdOwners`）与门禁里（`check-patch-yaml`）各有一份检查，且都在**写之前**。
另一条：**"文件里多了几行"与"整个应用起不来"之间只隔一个命名冲突**，所以这类改动必须**真的启动一次**
才算验证过 —— `test-installer.mjs` 因此补了"安装后 row id 唯一"的断言，`drop-to-mention-e2e.mjs`
补了"profile 自己加载了客户端半个"的直接判据。

**元教训：这一轮的"红"几乎全是探针自己造的（三次）。** 写得清楚，因为每一种都会让一个**正确**的
实现看起来坏掉，而人的第一反应是去改产品：
- **假 DOM 的 `createElement` 每次返回新元素** ⇒ 安装器 `querySelector` 找到的落点与探针观察的
  不是同一个节点，paste 派发到了没人看的地方 → 症状"产品没递数据"。
- **`DataTransfer` 替身缺 `getData`** ⇒ 断言读到 `getData is not a function` → 症状同前。
- **断言看的是外层数组，而实现递的是事件** ⇒ 数组当然是空的。

**AST 切片的三个坑**（要跑"仓库那份产物"就得从压缩代码里取片段，宿主没给 react 的读取通道）：
1. **自己写括号配平不可行**：压缩后的正则字符类 `[\u0000-\u001f\u007f-\u009f"]` 里的 `"]` 被当成
   字符串收尾，配平直接失衡。改用 **acorn 解析 + 按节点范围切片**。
2. **按"标记名字符串"找安装器永远找不到**：`"__dshMathMemoryDropMention"` 在产物里只出现一次
   （`var j="…"`），安装器体内用的是**变量名**（`s[j]`）。改为按**导出表**定位
   （`installComposerDropMention: () => N`）——语义锚点，不随压缩改名。
3. **正则扫"引用名"会把 `\u0000` 转义当成名字 `u`**，于是去外面找别人函数体里的
   `let u = await fetch(…)` 并当作声明抽出来，报错是 `missing ) after argument list`。
   改为由 **AST 收集 `Identifier`**，并排除属性名/键/参数/局部声明。

**刻意不做**（写进 `handoff.md` §7）：多选拖拽、文件夹、编辑器里选中文字 —— 这三种载荷形态
**没有实测**。载荷认不出来时**什么都不做**（不是"猜一个"），因为猜错会往提示词里塞一个指向
可能越界路径的 `@` 引用（`@` 是接受绝对路径的）。

## 2026-09-21 · 一行被注释吞掉的 YAML，让整个 profile 起不来——而 41 条门禁全绿

**怎么发现的（这一节的价值全在"发现方式"上）**：本轮为回答用户"你部署了吗"而跑了
`node scripts/deploy-local.mjs`，之后**顺手**重跑门禁做确认，发现 `test: agent preset mounts`
从绿转红。手工启动 dsh 读它的 stderr，拿到真因：

```
Error: dsh: failed to parse overlay C:\Users\…\.dsh\profiles\notes-assistant\cordis.patch.yml:
YAMLException: end of the stream or a document separator is expected (16:1)
  16 | - id: sandbox-policy
```

`dsh/profile/cordis.patch.yml` 的**第一行与上一条注释拼在了同一行**：

```yaml
# …plus the cross-session memory plugin.- id: agent-presets
```

那一行因此**整体是注释** ⇒ 顶层序列从未开始 ⇒ 后面第一个裸 `- id:` 就是语法错误。
真 dsh 会**拒绝启动整个 `notes-assistant` profile**——Obsidian 侧栏、`dsh --profile notes-assistant`、
以及依赖它的门禁全部一起坏掉。

**为什么 41 条门禁没发现它（三种失效叠在一起）**：
1. 除 preset 门禁外，**所有门禁都把这些文件当文本读**。`test-preset-sync.mjs` 逐字节比对两份
   拷贝——而被改坏的行仍然是**完全合法的文本**，两份还**一模一样**，所以它比得越严格越是绿的;
2. 唯一会发现的 preset 门禁靠**真的启动一个 dsh**，而它需要写 `$DSH_HOME`：在受限环境里它会
   先因"写不了"失败（或 SKIP）⇒ **恰好在看不到真相的环境里，这个 YAML 错误是不可见的**；
3. `check-embedded-*` 系列校验的是**嵌入**（`main.js` 里那份），不是 profile 目录里那份。

**改动**：
1. 修好那一行（并在源文件里写下"这个空行不是装饰"的注释，免得下次又被合并掉）。
2. **新增门禁 `scripts/check-patch-yaml.mjs`**：对随包发出的 5 个 YAML **真的解析**，并断言——
   解析通过；`*.patch.yml` / `*.cordis.yml` 顶层是**op 序列**；每个 op 带 `id` 或 `insert`；
   以及**直接断言那条陷阱**（没有注释行吞掉一个 `- id:`）。它不需要 dsh、不需要子进程、不需要
   可写状态 ⇒ 在**boot 门禁跑不动的环境里它照样有效**，这正是补上缺口的关键。
   `!!js` 是 dsh 自己的标量标签，解析前按结构等价地剥掉（不为它仿造 schema）。
3. 门禁数 41 → **42**；`AGENTS.md` §4 的计数同步（由 `check-doc-counts.mjs` 守着）。
4. 新增 `js-yaml` 为 devDependency（只给这条门禁用）。

**验证**：`node scripts/check-patch-yaml.mjs` **15/15**；修好后
`node scripts/run-gates.mjs --only "agent preset"` **10/10**（真 dsh 又能启动了）；
全量门禁 **42/42**。这条门禁对"第一行被注释吞掉"是**承重**的——`.md` 之外唯一会报错的就是它
（变异形态见下：把源文件那一行改回去 → 该门禁立刻红）。

## 2026-09-21 · 拖拽引用的两个前提：实测掉了（载荷形态 + 跨源 iframe 收不收得到）

**起因**：评估文档把「Obsidian 拖拽的 `dataTransfer` 形态」和「跨源 iframe 里的 drop 监听收不收得到」
都列为**未验证的前提**。用户直接问「你能不能自动实测」。能——本轮补了两个探针，两条前提都成了实测。

**A. 载荷真值**（`scripts/qa/drag-payload-probe.mjs`）。

不猜的做法：启动一个**隔离**的 Obsidian（独立 `--user-data-dir` + 临时 vault，不碰用户实例），
用 CDP 的 `Input.setInterceptDrags` 拦下 Chromium **真实**的 `DragData`——那是页面在 `dragstart`
里 `setData()` 之后、投递之前的真值，而不是我们伪造的 `DataTransfer`。结果：

```
文件树拖一篇笔记：
  dragOperationsMask: -1
  mime="text/plain"     data="obsidian://open?vault=vault&file=%E6%A0%B9%E7%AC%94%E8%AE%B0"
  mime="text/uri-list"  data="obsidian://open?vault=vault&file=%E6%A0%B9%E7%AC%94%E8%AE%B0"
```

⇒ 不是 vault 相对路径，是 **`obsidian://open?vault=…&file=<URL 编码的库内路径>`**，两个 MIME 同值。

**B. 跨源 iframe 收不收得到**（`scripts/qa/iframe-drop-probe.mjs`）。三个临时 HTTP 服务做**真跨源**
（源 / 宿主 / 目标 iframe 各一个端口），用 `Input.dispatchDragEvent` 把 A 的同款载荷分别投给
**同源对照区**与**跨源 iframe**：

```
[ok] 对照：宿主文档收到了 drop            hostDrops=1 dragenters=1
[ok] 跨源 iframe 的 drop 监听收到了 drop   drops=1
[ok] 跨源 iframe 能读到 dataTransfer 内容  text="obsidian://open?vault=vault&file=…"
__CHECKS__ 4/4  结论：路径 A 可行，不需要透明遮罩。
```

**探针自己踩的三个坑（每个都会让结论反过来，所以都写进文件注释了）**：
1. **同源夹具会证明一个不存在的场景是对的** ⇒ 三个角色必须三个端口（与坑 85 同族）。
2. **一次拖拽只能在一个 CDP target 的输入管线里完成** ⇒ 第一版把"源"放在另一个 tab，
   结果连**同源对照**都没收到 drop（0 事件）。差一点就把这个 0 读成"跨源 iframe 不行"——
   **对照失败时结论无效**这条纪律救了它。
3. **父页面读不到跨源 iframe 的内部状态**（实测 `SecurityError: Blocked a frame …`）⇒ 目标 iframe
   改用 `postMessage` 回报；顺带一个事实：`Input.setInterceptDrags` 不是"观察并放行"，它会**暂停**
   拖拽，必须用 `Input.dispatchDragEvent` 续上，否则投递根本不会发生。

**仍未实测**：**文件夹**与**编辑器里选中文字**两种拖拽（前者要先把文件夹展开、后者要真实鼠标
划选，探针里都没跑通）。按同一条 `dragstart` 处理器推测同形，已在 `handoff.md` §7 标注为待测，
并要求实现时把"解不出 `file=` 的拖拽"当作忽略而不是异常。

**结论对实现的影响**：路径从"遮罩 + 回环"收敛为**一条**——在 dsh 客户端插件里挂 document 级
`drop` 监听，从 `text/plain` 解出 `file=`，`setDraft('@' + 库内路径)`。本轮**只登记不改代码**。

**顺带**：本轮把两项改动部署进了用户本机 vault（`node scripts/deploy-local.mjs`）——此前
部署副本是 2026-09-20 的旧构建，**不包含**本轮的 `/open` 分流与协议模板。部署后逐字节比对通过，
但**运行中的 Obsidian 与 dsh 服务需要重载/重启才会用上**。

## 2026-09-21 · 回复里的记忆引用点不开：两处根因，一处从未登记

**起因**：用户问「dsh 回复里引用了它自己记忆库里的东西，似乎无法在 Obsidian 中打开查看」。取证后确认这不是一个 bug，而是**两个独立缺口叠在一起**，而且第二个从未被登记、也**不可能被现有测试发现**。

**根因 ①（缺陷）：`/open` 把 `.deepseek/**` 交给了对它无效的 API。**

`obsidian/main.template.js` 的 `/open` 分支无条件执行 `app.workspace.openLinkText(notePath, '', openInNewPane)`。而 Obsidian 的 vault 索引**排除所有以 `.` 开头的路径段**——插件自己在 `MemoryPreviewModal` 的注释里早就写明了这条（「so .deepseek files cannot be opened through openLinkText or any TFile-based API」），`/feedback` 也早就绕开了（面板走 node `fs` 直读 + 预览 Modal），**只有 `/open` 没有**。真实症状记在 `docs/changelog.md` 另一处：「点击会变成"创建文件"→ `Folder already exists`」。而且失败**全程静默**：注入的拦截脚本把点击改成 `fetch(...).catch(function(){})`，`/open` 成功也只回 204。

**根因 ②（缺口）：协议层从没给记忆卡一个「可打开」的链接模板。**

注入里的链接模板只教了「引用**笔记**用 `/open`」；对**记忆卡**只给了 `/feedback`（✅/❌）与验证徽标。于是模型引用卡时只有两条路，两条都不通：
- 写纯文本/反引号路径 → dsh 前端不可点（`chatFileMentions` 只收录本轮 `write`/`edit` 成功产出的路径 + `present` 申报，只读出来的卡永远不进词表）；
- 把笔记规则推广成 `/open?path=.deepseek/…` → 撞上根因 ①，静默失效。
后者比前者更糟：**看起来可点**。

**为什么长期潜伏（两条都要记）**：
1. `docs/handoff.md` §7（唯一权威未做清单）**没有这一条**——它是未登记的缺口；
2. `scripts/test-link-server.mjs` 的 `/open` 用例**全部只用普通笔记路径**，而假 workspace 的 `openLinkText` 是一个**永远成功的桩**，`.deepseek` 只出现在 `/feedback` 用例里 ⇒ 这个缺陷在该套件里**结构上不可能被发现**（与本仓库坑 69「守卫 exit 0 不代表它比过」、坑 81「断言在变异下照样通过」同族）。

**改动**（`obsidian/main.template.js` + `dsh/preset/math-memory.mjs` + `vault-AGENTS.md`）：

1. **抽出 `normalizeVaultRelPath`**，`/open` 与 `/feedback` 共用。它原来是 `/feedback` 的行内逻辑，两条路由各写一份正是它们此前漂移的形态。顺带修掉一个**判断对象错误**：`..` 原来在**规范化之前**的字符串上判，于是 `a/../b.md` 被当成"段里没有 `..`"放行——检查的路径与实际解析的路径不是同一个。
2. **`/open` 对 `.deepseek/` 前缀分流**到 `plugin.openMemoryPreview(rel)`（与记忆面板点卡片**同一个 Modal**）。分派只认这个前缀：索引内的普通笔记保持"在编辑器里打开"的既有语义，不让 `/open` 变成一个语义含糊的万能入口。文件不存在时回 **404**（不再静默）。
3. **预览能力搬到插件上**（`DshObsidianMathPlugin.openMemoryPreview`）。原因是结构性的：`LinkServer` 够不到 `MemoryView` 实例（面板是用户打开时才创建的），而把读取逻辑在 `LinkServer` 里复制一份，就是把「隐藏文件只能 node fs 直读」这条规则变成两份——正是根因 ① 的成因本身。`MemoryView.openNote` 保留为面板入口（留住"保存后重渲染"的行为）并补上同一条路径校验。
4. **协议补上卡的 `/open` 模板**：系统提示与 `vault-AGENTS.md` 各加一句「卡标题也写成可点击链接」，并要求末尾反馈行里的卡标题用链接而不是纯文本。顺手统一了 `vault-AGENTS.md` 里互相打岔的两句（回复正文用 `/open` vs 写进文件用 `[[wikilink]]`）——现在写成一条「两种场合不要混用」。

**验证与覆盖范围**：
- `test-link-server.mjs` 新增 **6 项**（§④b，共 22 → 28 项）：记忆卡 `/open` → 204；**走插件预览而不是 `openLinkText`**；`openLinkText` 没有被 `.deepseek` 路径碰到；不存在的卡 → 404；`.deepseek/../../etc/passwd` 被拒且**没有真的去开文件**；普通笔记的穿越也被同一条规则拦住。
- **夹具加固（这是本轮的元教训）**：假 workspace 的 `openLinkText` 从「永远成功」改成**对 `.deepseek` 路径留痕**，`existsSync` 从恒真改成**真查磁盘**（并为此建一个用完即删的真夹具文件），`pathInside` 从恒真换成真实现。理由：**夹具在证明一个不存在的场景是对的**——它此前正是这样放走了根因 ①。
- **变异验证**：把 `/open` 的 `.deepseek` 分派去掉（`if (false && …)`）→ 3 项立刻红，失败信息里直接打出 `{"path":".deepseek/…","impossible":true}`，即"它确实把记忆卡交给了那个对它无效的 API"。
- `test-memory.mjs` 新增 **2 项**（卡 `/open` 模板存在、反馈行要求用链接），共 384 → 386 项。

**刻意没做**：不动 dsh 前端、不给 `notes-assistant` preset 挂 `present`。理由：`present` 的定义是「交付本轮**产出**」，把"读过的卡"申报成交付会污染每个 turn 的 deliverables 行，而且它打开的是 dsh 右栏预览而**不是 Obsidian**——与用户诉求不符。完整的方案对比与三处否决见 `docs/design-intake-2026-09-21.md` §2.2/§3。

## 2026-09-21 · 注入的截断方向是反的：最新的内容先被砍掉

**起因**：用户问「记忆系统的上下文注入是怎么做的，能不能专门优化」。取证时顺手量了一下真实输入，结果与预期相反：**这个缺陷有两个独立成因，而且现有测试结构上不可能发现它。**

**实测（零 token，直调 `buildMemorySection`）**：

用 `scripts/qa/benchmark-vault` 作输入时，整段注入 **4088 字符，一条截断都没有**：

```
 1366 (header)      456 捕获策略    295 画像      196 记号
  431 主题索引        216 记录摘要    183 模板索引   117 事件时间线
   63 备忘录         314 工作记忆
```

也就是说：**本仓库所有夹具都远低于各自预算，`clip()` 从不触发**。靠现有夹具永远测不到截断行为——这正是这个缺陷能长期潜伏的原因。

构造「增长型」夹具（与真实写入协议一致：最旧在前、最新在后）后立刻现形：

| 夹具 | 结果 |
|---|---|
| `records/index.md` 40 条索引行（1452 字符，预算 800） | 保住了 `rec-1`（最旧），**丢掉了 `rec-40`（最新）** |
| `topics/index.md` 5033 字符（头为 alpha、尾为 omega） | 保住了 `alpha`，**丢掉了 `omega`** |

**两个成因**：

1. **`clip()` 只保头部。** 这对本系统的每一个被注入文件都是错的方向：vault 是 append-only 的（新的写在文件下方），所以**尾部才是自上次读取以来唯一变化的部分**；而头部是定义性的（身份、记号约定），也不能丢。只保一侧必然是另一侧的静默丢失。标记还只写「全文 N 字符」，读者知道缺了东西，但**不知道缺了多少**。
2. **三个 append-only 层索引有两份各自为政的实现。** `episodeIndexDigest` 一直保尾部（对），而 `recordIndexDigest` / `templateIndexDigest` 把头部的行拼起来再 `clip`（错）。同一个规则写三遍，两份是对的、一份是错的——这正是「共享助手用同一个名字」那条纪律要防的形态（坑 64 的同族）。

**改动**（`dsh/preset/math-memory.mjs` + 回归）：

1. `clip()` 改为**头 + 显式标记 + 尾**，标记写出**被略去的字符数**与原文总长（`省略 M 字符，全文 N 字符`）。ASCII 边界才回退到词边界——数学 vault 正文以 CJK 为主，那里没有词边界，裁了就是从词中间咬掉几个字，正是这条标记要防的「读起来像完整证据的残片」。
2. 三个摘要器合并为一个 `appendOnlyIndexDigest`（按行保尾部），`episodeIndexDigest` / `recordIndexDigest` / `templateIndexDigest` 都调它。
3. **`notation` 预算进 `BUDGET_TIERS`**：它此前是读取点上的硬编码 800（`:3716`），于是档位旋钮**管不到它**——一个声称给「记忆段」定尺寸的旋钮，却有一个段不归它管。`standard` 仍是 **800**（选择档位不得改变不选档位者的行为）。

**验证与覆盖范围**：① 新断言成对写「**头**存活」与「**尾**存活」——只保一侧即红；② 端到端用 40 行的 records/templates 索引断言「保最新、弃最旧」；③ notation 真按档位变化（`compact` 段 < `rich` 段）+ 超预算时自报截断；④ **两次变异验证都做过**：把 `appendOnlyIndexDigest` 改回 `clip(join)` → 2 项红；把 `clip` 改回头截断 → 「TAIL survives」红（这两条正是要防的形态）。零 token 回归 **376 → 384**。

**顺带修掉一个会把正确报告判红的断言**：`test-memory.mjs` 的 `audit: report bounded` 原本断言 `report.length <= 1200`，而被截断的报告长度 = 内容 + 标记；标记变长 12 个字符就会让**内容一字未变**的报告报红。改为断言**被保留的内容** ≤ 1200，并在失败信息里同时打出两者。

**刻意没做**：不动注入**结构**（把增长型索引从逐轮注入挪走、按 query 注入 top-k）。方向认可，但它改的是注入语义，需要先量真实 vault 的逐段长度与命中率——先修纯缺陷（本次），结构问题另起一轮。

**记录**：`docs/memory/design.md` §3/§3.1 同步（含「为什么两端都保」与实测数字）；未做清单新增三条（`working.md` 的 500 上限、拖拽引用、`CHANGELOG.md:230` 与当前前端不符），见 `docs/handoff.md` §7。

## 2026-09-20 · `note_search` 退役：它和 `note_recall`、grep 都重复

**起因**：用户读了上一节的改动后问——「grep 是不是和 note_search 工具重复了」。这是个该被问的问题：如果 grep 与 `note_search` 重复，那上一节把 grep 降为"核对工具"就等于**留下一半的重复没处理**。

**核对（读代码，不凭印象）**：

| 能力 | `note_search` | `note_recall` | grep |
|---|---|---|---|
| tag 过滤 | 有 | **同一套实现**（`noteTags` / `matchesTagFilter`，含 `math/analysis` 嵌套匹配） | 做不到 |
| 文本查找 | 字面子串（不排序） | BM25 排序 | 正则/字面，任意文件 |
| 语料 | 仅用户笔记（刻意排除 `.deepseek`） | 笔记 + 全部记忆层 | 任意文件/目录 |
| 只按 tag 枚举 | **可以**（`query` 可省） | **原先不行**（`query` 必填） | 做不到 |

⇒ 结论：重复是真的，而且是**两边都重复**——tag 过滤与 `note_recall` 完全重合，字面文本查找与 grep 重合。它唯一不可替代的能力是「只按 tag 枚举」。

**更关键的一处历史事实（这决定了处置方式）**：`docs/memory/retrieval-v3.md` §5 原本就写着迁移方案——「**search 取代 note_search 与 note_retrieve 的查询职责**」，§6 的 S3 也把 `note_retrieve` 标成「已退役」。也就是说 **`note_search` 当初就是要退役的**，只是它的"查询职责"迁进了 `note_recall`、**工具本身没被摘掉**，于是 vault 里同时留着三个"找东西"的入口（`note_recall` / `note_search` / grep）。上一节的 grep 问题与这一节是同一个病根的两面：**同一件事有多个入口，模型就会自己挑**。

**真实用法佐证它没在被当回事用**：本机真实 vault 会话里 `note_search` 共 15 次调用，**15 次都带 `query`、0 次只按 tag**。它实际被当成"低精度的字面子串搜索"在用——而 `note_recall` 是 BM25 排序，字面命中反而更弱（`docs/memory/assessment.md` §5 早就记过"纯子串对 LaTeX/中文同义改写命中差"）。

**改动**：

1. **`note_recall` 新增 tag-only 枚举模式**（承接 `note_search` 唯一不可替代的能力）：`query` 改为可选，**只给 `tag` 不给 `query`** ⇒ `rankRecallDocuments` 走枚举分支——不评分、不算 coverage，按 frontmatter `updated` 降序（无日期排最后，并列按路径字典序稳定排序），`mode: "enumeration"`、`score: 0`、`coverage: 0`。渲染时**不打印 score、`覆盖:—（枚举模式不计分）`**，并在结果头写明"这是枚举不是相关性排序，需要找相关内容请带 query 再检索"——**不能让它看起来像一次排序检索**。枚举模式**不做适用边界门控**（那套判据依赖查询词），也**不写 hook 命中统计**（枚举不是"为某个查询取回了卡"）。
2. **摘掉 `note_search` 的注册**（不保留同名壳工具；老会话/旧基线里的历史记录不需要兼容），原位留下一段注记说明"为什么退役、验过什么、替代路径是什么"。
3. 同步：`vault-AGENTS.md`（§0 工具清单与分工、§5 路由表"精确 tag 过滤"行）、`math-memory.mjs`/`agent.cordis.yml`/`cordis.patch.yml`/`preset.yml` 的注释与描述、两个 README 的"检索"与"安全/工具面"两节、`design.md`（检索路由 + 工具面计数）、`ARCHITECTURE.md` §2 文件地图、`handoff.md` §2 文件地图、`scripts/fixtures/tool-outputs.json`（删 `note_search` 两项、给 `note_recall` 补一条枚举 fixture）。
4. `main.js` 重建（未改版本号）。

**验证与覆盖范围**：① 用一个只调真管线的临时探针跑枚举分支：3 篇带 `math/analysis` 的笔记 → 顺序为 `updated` 降序（09-19 → 01-05 → 无日期）、无日期的排最后、`.deepseek/memory/records/*.md` **不出现**（枚举只返回 `kind: "note"`）、嵌套 tag `math/analysis` 同样命中 3 篇、带 `query`+`tag` 时仍是排序检索且 tag 仍限制语料——**这条是变异可验的**：去掉枚举分支，同样的输入会按语料顺序返回并给出伪造的 score/coverage。② 枚举请求在 `query` 为空时**必须报错**（工具边界保留 `provide query, tag, or both`）。③ `test-tool-schemas` 22/22、`test-tool-shape` 11/11（工具数从源码自动发现，删工具后 fixture 与 schema 同步一致）。④ `check-doc-constants` 由红转绿——它自己报出三处"claims 5 note tools, but registers 4"，我按它指的位置逐条改（这正是"锚点在代码、不在记忆"的价值）。⑤ `npm test` 见下节记录。

**刻意没做**：① 不给枚举模式加 `operator`/`kind` 之类的额外过滤参数（用不上就先不加，`operator` 目前只在评分路径里被消费）；② 不把 grep 从工具面摘掉——它仍能干 tag 覆盖不到的事（非 markdown、点目录、`.deepseek` 深层、正则），只是被限制在"已知文件后核对"这一种用法；③ 不动 `scripts/qa/benchmark-vault/vault-AGENTS.md`（**冻结基准语料**，仍需一次有意的刷新 + 新 baseline）。

**验证与覆盖范围**：① 用一个只调真管线的临时探针跑枚举分支：3 篇带 `math/analysis` 的笔记 → 顺序为 `updated` 降序（09-19 → 01-05 → 无日期）、无日期排最后、`.deepseek/memory/records/*.md` **不出现**（枚举只返回 `kind: "note"`）、嵌套 tag `math/analysis` 同样命中 3 篇、带 `query`+`tag` 时仍是排序检索且 tag 仍限制语料——**这条是变异可验的**：去掉枚举分支，同样的输入会按语料顺序返回并给出伪造的 score/coverage。② 枚举模式在 `query` 为空、`tag` 也为空时**仍然报错**（工具边界保留 `provide query, tag, or both`）。③ `test-tool-schemas` 22/22、`test-tool-shape` 11/11（工具数从源码自动发现，删工具后 fixture 与 schema 同步一致）。④ `check-doc-constants` 由红转绿——它自己报出三处「claims 5 note tools, but registers 4」，按它指的位置逐条改（这正是"锚点在代码、不在记忆"的价值）；`check-readme-pair` 也红了一次并指出**两侧 README 都被改过**，确认结构对齐（14 节 / 29 条目 / 3 围栏一致）后 `--write` 重新记录。⑤ `npm test` = **39/41**，两条红是**与本次无关的环境结果**：`link server`（无头浏览器 CDP `timeout Page.enable`）与 `agent preset mounts`（dsh 未打印带 token 的启动地址）——上一节已用 A/B 基线证过它们在 HEAD 上同样红。⑥ 零 token 探针：`npm run qa` 的 seed-probe **8/8**；真实 vault 的 engine-probe **11/12**，唯一红项「定理索引命中」是**既有的 vault 漂移**（`git stash` 后在 HEAD 上复现同一红：期望 `.deepseek/memory/theorems/index.md`，而该文件不在真实 vault 里——探针的 ground truth 绑定本机 vault，需随 vault 变化维护，见 `retrieval-v3.md` §6 末）。未跑 `qa:e2e`（烧 token，按纪律先问用户）。

**记录**：新增 `docs/handoff.md` 陷阱 83（"迁移只迁职责、没摘旧工具 ⇒ 一个能力多个入口"）与 84（"冻结 fixture 不能顺手同步"），陷阱条数 82 → **84**；`AGENTS.md` §1/§6 两处引用由 `check-doc-counts` 逼着一起改——它当场报出「claims 82 traps, but §4 holds 84」。

## 2026-09-20 · 检索分工写死：grep 从「备用检索」降为「已定位文件的字面核对」

**起因**：用户观察——「笔记助手模式有时候还是会调用 grep，它不应该只调用 `note_recall` 吗？毕竟这个专门做了 BM25 等优化」。要判断这是"模型不听话"还是"协议就是这么写的"，所以先去读**真实会话日志**再动手。

**排查（只读真实 vault 会话日志）**：**32 个会话**出现过检索类工具调用（`note_recall` 25 次、`note_search` 16 次、**grep 50 次**，其中 14 个会话用过 grep；样本含探针/基准残留会话，按会话去重、v2/v3 双份日志只取 v3）。关键结论有三条，都推翻了"grep 在抢答"的直觉：

1. **近期没有一场是 grep 起手的**。8 场"grep 先于一切检索工具"的会话**全部是 2026-08-15/16 的**——那时 `note_recall` 统一入口尚未上线（检索 v3 之前），所以那不是当前形态的回归。最近的会话（09-07 起）形态固定为「`note_recall` → 读命中 → **grep 按正则/行号在已知文件或已知层里定位**」：例如 09-16 那场先 `note_search` 命中了目标文件，再 grep 该文件里的具体句子。
2. **一次真实的空转出现在 2026-09-20**：查询「高维空间距离集中 欧氏距离失效 最近邻 相对对比度 维数灾难 concentration of distances」→ `note_recall` 返回 15 条，**排第一的就是正确笔记**（`1备忘录合集/待整理或扩展杂记.md`，score 0.902），但**15 条的 coverage 全 < 0.35**，于是工具在结果头上写「15 条 coverage<0.35 属弱信号，多为词面巧合」，模型据此判定"弱命中"，接着用 grep 扫了三遍（`.deepseek` → episodes → 该笔记）。
3. **根因是"协议与工具描述在多个位置暗示 grep 也是检索路径"**，不是模型无视纪律：`AGENTS.md` 路由表有两行直接写「grep `memory/episodes/`」「`note_recall` + grep episodes/records」，§0 只说"能用 `note_recall` 不用裸 grep"（暗示 grep 可用）；`math-memory.mjs` 每轮的注入段里同样有「先 grep episodes/」「再 grep 笔记全文」「细节请 grep episodes」；`note-tools.mjs` 的系统提示段写着「ordinary file read/write/edit/glob/grep … keep using the generic file tools」，`note_search` 的 description 还写着「use grep/read for memory files」。

**改动（A 方案：收紧协议 + 改工具描述，检索实现不动）**：

1. `dsh/templates/vault-AGENTS.md`：§0 新增一条**写死的分工**——「找内容 = `note_recall`（方法层再叠 `note_strategy`），是唯一的内容发现入口；**grep 不是检索器**，只在『已定位到某个文件之后』核对该文件的**原话/字面字符串/行号**；**禁止**用 grep/glob 对 vault 或 `.deepseek` 做全库扫描找内容（既慢又漏——grep 默认跳过点目录——且绕开 hook 加权、coverage、验证等级、适用边界这些只有 `note_recall` 才有的信号）；一次没搜到不要马上换 grep，先按 §5 改写查询重试一次。」§1 会话开始处补一句同向提示；§5 路由表两行改写（精确事实/用户原话 → `note_recall` 先定位再读命中，**确认某文件里是否真有这句话时**才在该文件上 grep；跨会话分散证据 → `note_recall` 先粗后细 + `includeArchived` 兜底 + 读 `source` 链）；精读纪律补上**「整批 coverage 都弱 ≠ 库里没有」**（长查询/中英混排会把覆盖率整体压低，先读排第一的那篇全文核实），并把"能用 `note_recall` 不用裸 grep"改成"能 `note_recall` 就不换工具"。
2. `dsh/preset/math-memory.mjs`（系统提示的每轮注入段）：三条 grep 路由改成 `note_recall` 起手，段首新增一条与 §0 同义的分工句；「近期跨会话问答线索（细节请 grep episodes）」改为「细节请 `note_recall` 定位后读文件，必要时再 grep 该文件」。两处注释同步（`grep/read` → `note_recall` 发现 + 定向 grep/read 核验）。
3. `dsh/preset/note-tools.mjs`：系统提示段把「glob/grep 继续用通用文件工具」改成**明确的分工句**（grep 是"已知路径后核对字面字符串/行号"的精确工具，glob 只管按路径模式找文件，都不做内容发现）；`note_search` 的 description 去掉「use grep/read for memory files」，改为「记忆内容用 `note_recall` / `note_strategy`」；`note_recall` 的 description 去掉"prefer it over grep"这种**并列比较**（那读起来像两个可选检索器），改成「这是**找内容**的入口，grep 不是发现工具」。
4. **`note_recall` 结果头里的"整批弱信号"改为有条件措辞**（这是把模型推出 recall 的直接诱因）：coverage 按**全部查询 token**算，一条长查询或中英混排会**同时**压低所有命中，而旧文案对"15 条全弱"和"3 条里 1 条弱"用的是同一句"多为词面巧合"。现在整批都弱时改说「多为长查询/中英混排把覆盖率整体压低，不等于库里没有：先读排第一的那篇全文核实，再决定是否改写查询（**不要改用 grep 全库搜**）」，只有部分弱时才保留原判断。
5. `main.js` 重建（内嵌 preset 与全部模板；未改版本号，等发版）。

**验证与覆盖范围**：`node scripts/build-obsidian.mjs` → `check-bundle-freshness` **逐字节**与全新构建一致；`check-agent-instructions` 1 个自动注入文件（仍是根 `AGENTS.md`，未新增/改名模板）；`check-doc-counts` 82 条陷阱 + 41 条门禁自洽。`npm test` = **39/41**，两条红**与本次改动无关**，且做了 A/B 基线：把改动 `git stash` 后在 HEAD `834357a` 上**单独重跑这两条门禁，复现完全相同的错误**——① `test: link server port+token stability`：前 15 项全 ok，红在无头浏览器 CDP 的 `timeout Page.enable`；② `test: agent preset mounts (real dsh, no tokens)`：6/7，唯一红项「dsh 启动并打印了带 token 的启动地址」。两条都是环境结果（本机浏览器/子进程环境），不是本次回归。**覆盖范围的边界**：本次改的是**文本（协议 + 工具描述 + 一处渲染文案）**，没有代码路径可被单测覆盖；"模型下次真的少用 grep"只能靠真实会话观察，或烧 token 的 `npm run qa:e2e`（本次未跑，按仓库纪律需先问用户）。

**刻意没做**：① 没有把 grep 从工具面摘掉（那会失去"核对某文件是否真有某句话/行号定位"这类合法用途，且 `tool-fs-search` 里 grep 与 glob 是同一个插件、无单独开关，摘 grep 得自写一个只为 glob 的本地插件）；② 没有改 `coverage` 的算法本身（那是 B 方案的活：只按"库里存在的 token"计算，属检索实现改动，风险与验收面都更大）；③ 没有同步 `scripts/qa/benchmark-vault/vault-AGENTS.md`——它是**冻结的基准语料**（`handoff.md` §7 明确"一次有意的刷新 + 新 baseline"才能动），顺手改会改变基准所测的东西。

**实测数据的口径（写给复核者）**：会话日志是 `session[.v3].jsonl.zstd`，**多帧 zstd**，逐帧解压；同一会话目录可能同时存在 v2 与 v3 两份（v3 是迁移产物、v2 被保留），统计时**优先 v3**否则会双计；真实工具调用是 `{"type":"tool/call","data":{"name",…,"arguments"}}`，按 `"note_recall"` 之类的字符串在整行里 grep 会把**系统提示与工具描述里的提及**也算进去，必须按事件类型过滤。

## 2026-09-18 · 文献库第六批（验证类 4 篇）+ 一个"同一论文两张卡"的重复条目 + 数学笔记验证机制评估

**起因**：用户提出一个设计问题——「我在笔记里写的定理和方法是错的怎么办？靠让 AI 审查会有细节错漏吗？有没有稳健的审查方法？」并给了 4 篇验证类文献（Danus / SAFE / LeanTutor / LeanDojo）与真实笔记库路径。要求按仓库文献处理流程研读记录，并评估如何改进。

**改动**：

1. **导入并蒸馏 4 篇**（`lit-import.mjs --source "D:\临时\agent记忆" --bib "…/导出的条目.bib"`，dry-run 先核对；4 篇 `full.md` 均洁净，`<sub>` 计数 ≤2）：`liuDanusOrchestratingMathematical2026` / `liuSafeEnhancingMathematical2025` / `patelLeanTutorVerifiedAI2026` / `yangLeanDojoTheoremProving2023`，各配 14 节研读记录（共 1,243 行）。
2. **`docs/literature.md` 的篇数 26 → 30**（`.raw/` 实际目录数，`check-doc-constants.mjs` 当场报红——它锚的正是这个数）。
3. **发现并处置一个真实的重复条目**：Danus 在 2026-09-17 已作为**网页源**导入（`danusFactGraphMemory2026`），本批拿到 PDF/全文后又按 citekey 生成了新卡。**根因：`lit-import.mjs` 按 citekey 去重、不按 DOI/标题去重**（`.index.json` 里两条记录 `doi` 完全相同）。处置：旧卡标 `status: superseded` + 正文顶部加指向新卡的说明（**不删除**——它保留了全文没有的网页来源与 pin commit 证据；`note_recall` 默认排除 superseded）。逐条差异（12 条证实 / 10 条需补精确 / 16 条新增）见 `reading/liuDanusOrchestratingMathematical2026.md` §13.1。
4. **`status: superseded` 现在是一个真实的文献卡状态**，因此 `scripts/lib/lit-index.mjs` 的 `statusLabel()` 补了映射（否则中文索引表会直接印出英文 token）。断言 10 → 11，**并做了变异验证**（撤掉映射 ⇒ 新断言红，恢复 ⇒ 11/11）。
5. **评估文档两篇**：`literature/notes/verification-design-2026-09-18.md`（机制设计：四态 × 五级瀑布、claim 台账、缝检查、落地清单 V0–V9）与 `literature/notes/math-note-fault-taxonomy-2026-09-18.md`（对真实 vault 的只读实证：7 类笔记、12 类错误形态、逐条文件+行号+计数）。

**评估给出的、值得记下来的三条**：

- **缺口是"范围"而非"没有机制"**：`AUDIT_CARD_DIRS` 只含 `records/templates/strategy`，`theorems/index.md` 与用户笔记**既不入体检也不入级联**（`math-memory.mjs:155, 1939-1943`）——而它们恰是唯一没有 verifier 的写入者。
- **实测里最贵的错不是算错，是"等级盖错章"**：`theorems/index.md` 把 Cramér–Rao 记为 `状态:已证`，而载体文件自称"由 AI 依口述骨架撰写……不是我的原稿"、正文标注"请勿当作已证"。**文内警告挡不住下游按索引使用**；这类错纯文本可查。
- **两个"机制存在但从未运行"的实例**：`notation.md` 三张表全是「（示例）」占位行（而协议举的冲突示例在库内出现 0 次）；体检记录停在两天前、`unverified = 0`。⇒ 修法必须是"体检多一段报告"的被动形状，不能是"每轮必做"（用户已在 `docs/handoff.md` §5 否决后者）。

**验证与覆盖范围**：`npm test` = **39/41**（211.9s）。**两条红都是环境结果，不是本次回归**——① `test: link server port+token stability`：前 15 项全 ok，红在无头浏览器 CDP 的 `timeout Page.enable`（本机无浏览器环境）；② `test: agent preset mounts (real dsh, no tokens)`：6/7，唯一红项是"dsh 启动并打印启动地址"（本机子进程/端口环境）。两条**单独重跑均复现同一错误**，且本次改动**不含任何代码路径**（`git diff` 只有 markdown/JSON 与一处 `lit-index.mjs` 映射 + 一处断言）。定向复核：`run-gates --only doc` 4/4 绿（含 doc-constants 的篇数锚）、`--only lit-import` 2/2 绿（11/11）。

**未做（留给下一轮，均已写进评估文档 §7 并带判据）**：V1/V2（等级章对账、体检纳入笔记层）、V3–V5（级联穿笔记、内容指纹作废、断链扩到笔记且把过滤规则本身当被测对象）、V6（初始化 `notation.md`）、导入器的 DOI/标题去重检查。

## 2026-09-18 · 更新说明改回"用户视角"：正文只写摘要（用户明确要求）

**起因**：用户读 0.7.8 的 Release 正文后指出——段首那段「本版是 0.7.7 之后累积的全部用户可见改动（43 个提交）。0.7.7 发布时 `[Unreleased]` 是空的，其后的两批……都没进过任何 Release，所以这些能力是你升级到 0.7.8 才会第一次拿到的」**不需要**；更新说明**只要一段"本版主要包含哪些方面"的摘要**。

**判断：这是同一类返工的第二次**。第一次是 0.7.8 摘要本身（我当时把"提交数/哪个版本漏发"当成读者需要的信息）；本次是它的延续——根因相同：**把维护者视角写进了用户说明**。这类信息对维护者有用（它解释"为什么这一版装的东西比一版多"），但读者只关心"这版给我什么"。⇒ 它不是措辞问题，而是**视角问题**。

**改动**：

1. `CHANGELOG.md` 的 `[0.7.8]` 段首摘要重写为四个方面（治理闭环 / 记录纪律 / 写入的诚实性 / 预算档位与文献库与探针），另附一句"修掉会让适用边界静默失效的缺陷"。段落 4,536 → **4,497 字符**，五个小节不变。
2. **规则写进手册**（`docs/release.md` 新增 §5「版本更新说明的写法」）：正文开头只写 3–4 个方面的摘要；**不写**提交数、哪个版本漏发、曾长期躺在 `[Unreleased]`、门禁/断言数变化（后者属 `Internal` 小节，可留但不进摘要）——这些是维护者细账，去处是本文。
3. 线上 Release 正文用 `PATCH /releases/391229993` 同步替换；`docs/archive/release-notes-0.7.8.md` 重建为修正后的段落（其头部也去掉了此前我误加的一段元说明）。

**为什么把规则写进手册而不是只改这一次**：这类返工已经发生两次；把规则留在某次对话里，下一次发版的人（包括我自己）不会知道。

**验证**：`check-doc-consistency` / `check-doc-counts` / `check-version-consistency --tag 0.7.8` 全绿；段落内旧措辞（"43 个提交"、"都没进过任何 Release"）抽样计数为 0；线上正文更新后与 `CHANGELOG.md` 段落逐字一致。

## 2026-09-18 · 发版 0.7.8 的收尾与一次 CHANGELOG 编辑事故

**先说事故（我自己造成的，且它泄漏到了线上 Release 正文）**。0.7.8 的准备提交里，我用一次「只替换标题行」的编辑把根 `CHANGELOG.md` 的 `## [Unreleased]` 改成 `## [0.7.8] - 2026-09-18`，并**在其下插入**新写的发布段落。当时我核对过「`[0.7.8]` 段不含 `## [0.7.7]` 标题、结构正确」，**但没检查旧 `[Unreleased]` 的正文是否被我插入的段落挤成了孤儿**——结果是：旧内容的**尾巴**（一条破损的半句 + 重复的 `### Fixed` / `### Added`）留在 `[0.7.8]` 段落内部。

- **后果**：`release.yml` 按设计抽取 `## [0.7.8]` 到下一个 `## [` 之间的全文当 Release notes，于是**线上 Release 正文里有重复段落**（10,064 字符里约 4.3K 是重复内容）。
- **为什么当时没发现**：我只验了"边界正确"，没验"**内容无重复**"。这与本仓库反复出现的形态同族：**验证了格式，没验证语义**。另外，若当时把抽取出的正文**打印出来读一遍**（而不是只数行数与长度），重复段落一眼可见——`release.yml` 本就有一句 `head -5 release-notes.md` 的调试输出，我一次都没用过。
- **修法**：删掉 `[0.7.8]` 段内第 54–78 行的孤儿块（内容全部已在上面各节写过），段落从 10,064 → **5,708 字符**，小节恢复为 `Added / Changed / Fixed / Docs / Internal` 五个；`check-doc-consistency` 与 `check-version-consistency --tag 0.7.8` 全绿。
- **线上正文**：Release 正文是**一次性快照**，改文件不会回改它。已记入 `docs/handoff.md` §7 的 0.7.8 行作为遗留手工事：**若要修好线上正文，删掉该 Release 后用同一 tag 重建即可**（正文会按修好的段落重新抽取；资产会重新上传）。**本次未做**——它需要写权限，且不影响插件/npm 的可用性。
- **教训（写给下一次发版）**：**发版前把 Release 正文抽出来读一遍**，而不只是校验它的长度或边界。抽取命令等价于 `awk` 那 5 行，本地跑一次即可。

**同时补记的两处文档**：

1. `docs/release.md` §2 第三种情况（registry 可见性延迟）补上第三次实测（**0.7.8 = 92 秒**）与一条更重要的处置原则：**先用只读方式独立核实 registry 的真实状态，再决定动作**——本次有效的查法是直接取 `https://registry.npmjs.org/dsh-math-memory/latest`（回应里的 `"version"` 即真值）；本机 `npm view` 在受限环境会因 `EPERM` 写不了缓存而失败，**失败 ≠ 未发布**。另记下：失败路径会 `skip` 掉"关历史 issue"那一步，所以这类**假失败每次都留一件手工事**。
2. `docs/handoff.md` §7 新增「发布 0.7.8（推 tag）」行：tag `0.7.8` / commit `d813a67` / Release 4 个资产 / npm `latest` = 0.7.8（带 provenance，`gitHead` 对得上）；并按手册 §4 记录两处遗留（关 issue、线上 Release 正文重复）。

**验证**：`check-doc-consistency` 13 锚点全绿；`check-version-consistency --tag 0.7.8` 通过；`[0.7.8]` 段无重复三项抽样计数均为 0。

## 2026-09-18 · WikiSkill 研读后的文档收口（设计正当性 + 探针方法学）

**这一节只动文档**，把本轮从 WikiSkill（arXiv:2608.27454）读出来的两条**判断**写成可引用的规格，防止后来者反向重做：

1. `docs/memory/design.md` §2.1 **知识层 / 产物层分离**：我们有同样的分离（`records/topics/theorems/notation` vs `strategy/templates`），但此前只写在实现里、没写成原则。现在写明三条推论——`superseded` 而非删除、策略卡改写不带走支撑它的事实、两边各自的写入纪律；并引它的三层与"wiki 永不回滚"当外部论据。**同时写明我们刻意不学的一点**：它训练期禁读知识层（-2.8 分）是因为它度量"技能本身够不够好"，我们度量"这一轮答得对不对"，所以**全注入是有意的**；要保留的是它的判据（读原始素材会降低蒸馏产物质量 ⇒ 反对把 `episodes/` 原文塞进上下文）。
2. `docs/memory/design.md` §10 补两条**"我们领先"的自我认知**（也来自它的 Limitations 自陈）：它**不评估检索**（那是我们 `note_recall`/`note_strategy` 的地盘 ⇒ 不要因为"三层级联"去重写检索）、**无裁剪机制**（我们有 archive/superseded/上限 ⇒ 方向正确，要补的是裁得准）。
3. `docs/memory/testing.md` §4.1 **探针方法学：2×2 消融 + 重复 3 次（状态：提案，未实现）**——照它 §5.1 的消融形状：把"关掉一个开关"换成「注入该特性 × 库里有/没有对应内容」的四格，因为单开关消融**区分不了"没读到"与"没有可读"**（两个原因同一个红/绿）。明确**不做** bootstrap 显著性（我们几十条合成用例，样本量支撑不了这个统计量；它有 18–280 条真实测试集才用），也**不进 CI**（需要真实 vault）。

**为什么只是文档**：这三条要么是既有实现的**理由**（改写它不影响行为），要么需要**真实 vault** 才能落地（探针的格子与重复）。规格先立，实现留给有真实 vault 的那一轮——这比先写一个跑不起来的探针更符合本仓库对"状态标注"的要求（§0.5 第七荣辱）。

## 2026-09-18 · 卡片尺寸上限 + 三条 move 纪律（把"不要写小作文"变成可检查）

**起因**：WikiSkill（arXiv:2608.27454 Appendix E.2）把模式页**硬性限制在 10–30 行**。我们的模板写了很久的"原子化、不要整段对话总结"——**没有数字的纪律无法检查**，所以它一直只是建议。同一篇的 §4.2.2 还把负迁移的两个诱因（**底层 workaround 硬化**、**碎片化前置检查耗尽交互预算**）写成实证结论，这两条正好对应我们策略卡的写法。

**数字不凭空定**：先量语料——种子 vault 的 records 正文 **7–8 行**、策略卡 **2–6 行**、move **≤ 3**。上限定在**正文 ≤ 20 行**、**move ≤ 5**（宽于实测分布 ⇒ 抓囤积，不给正常写作添堵）。

**实现**：`AUDIT_BODY_MAX_LINES = 20` / `AUDIT_MAX_MOVES = 5`；进 `sections.tooLong` / `sections.tooManyMoves`，清单**说清该做什么**（拆卡 / 把过程挪进 episode / 按触发条件排序并移出不触发的 move），进体检台账（`split-card` / `split-or-prioritize-moves`）；**只报告不自动改**。

**模板纪律**（`records-readme.md` 第 6 条、`strategy-readme.md` 第 9 条）：卡片要短；**每个 move 写清触发条件**（检索步数是硬预算，无条件清单会挤掉真正解决问题的检索）；**不写语法级 workaround**（`concrete` 段不写死具体算子/记号/结论，那属于 `theorems`/`notation` 层）。

**★ 第三个由自己抓出来的实现错误（记下来，因为它是同一族）**：第一版 move 计数写在**正文**上，**恒为 0**。原因是 `strategies:` 是 **frontmatter 字段**——move 写在头块里，`stripFrontmatter` 把整块剥掉。这一条与前面 `cardRef` 缺 `uses`/`successRate` 是同一族病：**判据看不见自己的输入**。定位它花了远超预期的时间，而且中间我被自己的探针结果误导了一轮（探针脚本在改过内容与没改过内容之间切换，先后输出互相矛盾的数字）。**教训值得写进 §6：探针脚本要一次成型、改一次就重跑，否则它会像假守卫一样骗人。**

**验证**：`test-memory.mjs` **331 → 335 项**（超长卡被点名且带行数、正常卡不被误报、move 过多单独成一条 finding、清单给出处置动作）；`npm run qa` seed-probe 8/8。

## 2026-09-18 · 破坏性写入：原子替换 + 失败要报（旧版把错误全吞了）

**起因**：WikiSkill（arXiv:2608.27454）用 staging + checkpoint + 原子 `rename` 保证"被否决/中断的更新不会毁掉已接受的东西"。对照我们的 `moveCardsToArchive`：它**把每一个错误都吞掉**（`catch { /* leave in place */ }`、索引改写 `catch { /* best-effort */ }`），于是重命名因文件被占用而失败、或索引写不进去时，报告照样说"自动归档 N 张"——**报告与 vault 不一致，而且没人知道**。这正是本仓库记过的那类病：**静默成功比报错更贵**。

**实现**（`math-memory.mjs`）：

1. **`writeFileAtomic(path, content)`**：写 `.tmp` → **读回校验** → 备份旧内容到 `.bak` → `renameSync` 原子替换 → 再读回校验。任一步失败 ⇒ 清掉自己的临时文件、**原文件一字不动**、返回 `{ok:false, reason}`。读回校验是刻意的：满盘/只读挂载会在**原文件还完好时**就暴露。
2. **`moveCardsToArchive` 返回 `{moved, failures}`**；失败进 `warnings` ⇒ `status: degraded`，并写进 `postconditions.archiveFailures`。索引改写失败时卡片**已经移动了**，所以报告写的是"卡片已移动，可据 `.bak` 修复"，**不假装整件事失败或整件事成功**。
3. **不设 known-good 快照**（有意）：WikiSkill 那份实现每次构造工作区都用当前磁盘状态覆盖快照，崩溃后的中间态会被"追认"成 good。我们改的是**用户可编辑的 markdown**（不是可重建的生成物），所以只要"失败不动原文件"，多一层快照只会带来"哪份才算数"的歧义。

**验证**：`test-memory.mjs` **326 → 331 项**：3 项原子写（成功落盘且 `.bak` 是旧内容；**失败时原文件内容逐字不变**并给出 reason；占用临时路径的外来目录不被误删）+ 2 项归档降级（用"占住 index.md.tmp"逼索引改写失败 ⇒ 断言 `status: degraded`、`postconditions.archiveFailures` 有一条、卡片确实已移走）。

## 2026-09-18 · 预算截断必须自报（并撤回一处做不到的标记）

**起因**：WikiSkill（arXiv:2608.27454 Appendix C）对每条注入日志的上限写法是**显式的 `[TRUNCATED: Exceeded 15,000 characters limit]`**。我们的注入层有九档预算（profile 4000 / topics 1800 / …），截断只用结尾一个 `…`——而**散文本来就常以省略号结尾**（审计的人读摘要里就有 `count > 3 ? " …" : ""`），所以「以 `…` 结尾」区分不了"被预算截断"与"原文如此"。把残片当完整证据，比没有证据更糟。

**实现**（`math-memory.mjs` 的 `clip`）：截断处追加 `……［截断：全文 N 字符，此处非全文，用 read/grep 取原文件］`，**N 是原文长度**（读者由此知道缺了多少，而不只是"缺了东西"）。标记**不计入预算**，内容仍是 `maxChars`；原有的 `…` 结尾保留，旧读者不受影响。`clip` 已导出，便于直接断言这条契约——它在组装后的提示里是**看不见的**：静默截断的段落看起来仍像一个完整段落。

**★ 一处按"做不到"撤回的改动（记录在案，防止后人重做）**：我最初把标记做在 `note_tools` 的检索片段上（`snippetIsTruncated` + 提示语），写了两版实现、两次被自己的探针打回：
① 用 `source.includes(文本)` 判截断 → **重复字符会让它误判**（`"x".repeat(400)` 包含任意 `xxxx…` 片段，于是"被截断"判成 false）；
② 改用长度判据（窗口 ≤ `maxLen+180`，达到 3/4 即算截断）→ 仍然错，因为**它读到的 passage 在 `composePassage` 里已被截到 800–2000 字符，原始长度在那里根本不可知**。
⇒ 结论：**这一层做不出诚实的标记**，所以撤回全部实现，只在工具描述里写清片段性质（"snippets are short WINDOWS around the query terms, not the full card"）。**留下的是一个可判定的说明，不是一个可能撒谎的标记。**

**验证**：`test-memory.mjs` **321 → 326 项**（4 项单元 + 1 项端到端：构造超预算的 topics 索引，断言**组装后的注入段里出现截断标记**）。变异验证：把 `clip` 改回只加 `…` ⇒ 两条断言报错（**324/326**），还原后 326/326。

## 2026-09-18 · 索引行说明下限：在索引里 ≠ 说了什么

**起因（同上一条，仍来自 WikiSkill）**：它的模式索引每行必须写全 **PROBLEM + ROOT CAUSE + FIX**，理由是**这一行决定读者要不要打开整页**。我们的索引行格式本来就是 `- [[stem|一句话]] · topic · updated: …`，但**没有东西检查那句"一句话"说了什么**：`- [[x]]` 与 `- [[x|?]]` 照样满足体检的"卡在索引里"检查。

**规格先行**：`docs/memory/design.md` §8.2（状态标已实现）。

**实现**：`indexDescriptionIssue(line, minChars)`（导出、纯函数）+ 体检三层索引扫描（`records/` / `templates/` / `strategy/`），下限 `AUDIT_INDEX_DESC_MIN = 8` 字符。两条 finding 分开：**说明过弱**（`indexWeak`）与**行不合契约**（`indexNotAnEntry`，行首不是 `[[` 链接——读者与旧解析器都从链接取 stem，形式不对的卡按名字找不到）。清单里写明该写什么；**只报告、不自动改写**（措辞质量归模型，机器只声明"空的/太短"）。同一张卡**不会**同时被报"未入索引"与"说明过弱"。

**★ 自己的断言抓出我自己两处实现 bug**（都不是先有 bug 再补测试，而是写完断言跑出来的）：

1. **元数据把长度凑够了**：描述原先取"第一个 `|` 之后的全部文本"，于是 `- [[rec-thin|?]] · 数论 · updated: 2026-01-01` 的 `?·数论·updated:…` 有 20+ 字符、**不触发下限**。已改为**只取链接内的显示文本**。
2. **`]]` 被算进长度**：一个字符的描述被算成三个。两处各补一条断言。

**变异验证**：把描述提取改成"没有 `|` 时也从链接里取描述" → `[FAIL] index lint: a bare link with no description is an empty description`，**320/321**；还原后 **321/321**，并核对该行回到原文。

**验证范围**：`test-memory.mjs` **311 → 321 项**（6 项单元 + 4 项端到端）；`npm run qa` seed-probe 8/8；全量门禁结果见本节末尾的统一说明。**索引行 lint 是"能把纪律写成 lint"的一个实例**（`agent-repo-maintenance.md` §0.6 第 6 条）。

## 2026-09-18 · 体检台账（跨次判定史）：让"报了十一天"不再读起来像"今天新报"

**起因（来自文献，不是来自报错）**：研读 WikiSkill（arXiv:2608.27454，卡片 `literature/cards/tangWikiSkillCompilingAgent2026.md`）时，它的 `skill-impact.md` 给出了一条我们没有的机制——**每条改动的 diff + 验证分 + Accept/Reject 由框架程序化追加、且永不回滚**，作者明列用途之一是「**被拒过的干预不再重复提出**」。对照我们自己的日常形态：体检**每天从同样的文件重新推出同样的建议**，而"这张卡上周被报过、当时决定先不动"没有任何地方记录。于是同一张 weak 卡可以连续多周被报，每次都被当成新发现重新判断一遍——**用户与 agent 都在为同一件事反复付注意力**。

**这条同时也补上了一个已记账的缺口**：`improvement-details-2026-09-17.md` 第 5 项把「增量回执符号 `+ ~ ! ⚠`」延后，理由是"只比数量会在'解决一对又新增一对'时误判为无变化"。它需要的正是**身份级的上一份记录**——台账就是那份记录。

**规格先行**：`docs/memory/design.md` 新增 §8.1（状态标 `已实现`），把文件位置、每行字段、**身份定义**、两个有界性上限、"只报事实不要求动作"、以及有意不做的部分一次写清。**先写规格再写代码**，因为这条机制的风险不在实现难度，而在语义：一旦把"历史条目"也当成动作要求，它就从"回执"退化成"每天多一段噪音"。

**实现**（`dsh/preset/math-memory.mjs`，新增常量 5 个 + 函数 5 个）：

1. `cache/audit-ledger.jsonl`，**append-only、只由体检写**，每行 `{at, today, object, action, criterion, evidence, firstSeen, count}`；与 `cache/memory-audit.json` 的分工是**快照 vs 判定史**。
2. **身份 = `object` + `action` + `criterion`，刻意不含 `evidence` 的数值**——否则 `uses`/相似度/天数一变就会被记成"新问题"，而这恰恰是台账要消灭的噪声。
3. **反向回执**：新条目与"此前已在账、今日仍成立"的条目**分开报**，后者只带 `firstSeen`/`count` 两个数字、**不要求动作**；模型清单里写明「不是新问题」。
4. **两个有界上限**：单次最多入账 200 条、文件最多 2000 行（超出丢最旧）。WikiSkill 的自陈短板正是"wiki 无裁剪机制"，这条不重蹈。
5. 开关 `auditMaintainLedger`（默认开，与 `autoArchive` 同形）；关闭时报告形状不变，仍报历史但**不消费**它。

**★ 实现中查出的两个自身缺陷（都由自己写的断言抓出来，不是先有 bug 再补测试）**：

- **守卫看不见自己的输入**：`sections` 的条目由 `cardRef()` 投影，而它原先**只带 `rel`/`title`/`gain`**。于是我为 weak 段写的一致性自检读到的 `uses`/`successRate` 是 `undefined` → **在每张 weak 卡上都会触发**（"狼来了"），台账里也写出 `uses=undefined,success_rate=none`。这正是本仓库反复出现的形态（断言在变异下照样通过 / 夹具不超过上限所以测不出上限）。已让 `cardRef()` 带上这两个字段；自检因此变成真判据（删掉它 → 「台账 evidence 读不到数字」的断言会红）。
- **同日重跑丢掉历史**：台账每天由体检写入、每份报告带一个 `today`。原先的读取逻辑**跳过 `today === 今天` 的行**来避免"同日行把 `firstSeen` 锚到今天"；但**跨日延续的行在重写时 `firstSeen` 是旧日期、`today` 是新日期**——于是同一天第二次审计又把它当新条目。修法是按 `firstSeen` 取**最早**、`count` 取**最大**来恢复延续状态，而不是按行日期过滤。抓出它的是断言「a disabled run did not consume the history」（我先写的断言、后发现的缺陷）。

**变异验证（做了两轮，做了才知道断言是假的）**：

1. **第一轮抓到一条假守卫**：把 `ledgerSignature` 改成**含 `evidence`** → **断言照样全绿（311/311）**。原因是那两条"身份不含数字"的断言只检查 `signature` 的前三个元素，而变异把 `evidence` 追加到**第四个**——它根本没在测它声称测的东西。这正是本仓库最贵的教训（"断言在变异下照样通过"）的又一实例，**由变异验证自己抓出来**。
2. **改用可观察行为重写断言**（改卡片让 `uses` 从 4 变 6、`success_rate` 从 0.2 变 0.35，两者不参与身份 ⇒ 该条建议必须仍算"延续"），再跑同一条变异 → **`[FAIL] ledger: changing only the evidence numbers keeps the item carried over … {"newCount":2,"carriedCount":2,…}`，308/311**。**这次它在该报错时确实报错了。** 还原后复跑 **311/311**，并核对了那行已回到原文（无变异残留）。

**验证范围**：`scripts/test-memory.mjs` **297 → 311 项**（新增 11 项台账 + 3 项 weak 自检），311/311 通过；`docs` 六处断言数锚点同步为 311（`check-doc-consistency` 13 个可比锚点全绿）；`npm run qa` seed-probe **8/8 PASS**（真实 vault 探针本机未设 `DSH_WORKSPACE_ROOT`，按设计 SKIP）；全量门禁 **38/41**——三条红中 `check: doc consistency` 是本轮**尚未同步文档**时的中间态（同步后转绿），另两条（`test: link server` 的 headless CDP、`test: agent preset mounts` 的真实 dsh）**在干净 HEAD 上以 `git stash` 复跑逐字同样失败**，属本机环境结果。**"39/41"或"38/41"都不等于"全绿"，两条红的性质是在动手前就已在案的环境项**（`AGENTS.md` §4：先分类，再动手）。

**有意不做**（已写进 §8.1）：台账的面板/CLI 渲染、"首次出现"接进面板「⚠️ 待处理」计数、按天数升级提醒强度、任何形式的自动关闭或"视为已处理"。**台账只记录；判定归用户与模型**（插件不调模型是设计红线）。

## 2026-09-18 · 手写数字收进守卫（陷阱条数 + 门禁总数）+ 两处会把人带偏的活文档 + 成本基准存档

**起因**：上一轮把 §7 的未做清单补齐后，它自己留下了三条「低优先」项。逐条评估「影响 vs 收益」后动手的是**三类**：**会腐烂的手写计数**（两处，同一族）、**会把读者带向已证伪结论的措辞**，以及用户当轮决定的**成本基准存档**。判定标准沿用本仓库的既有教训——**收益不在"多一个守卫"，而在"下次有人改这里时不会静默改错"**。

**① 陷阱条数不再手写（新门禁第 41 条）**

`AGENTS.md` §1/§6 要引用"这个仓库有多少条历史陷阱"，而那个数字**手写并已腐烂**：写着 69，实际 81（`docs/handoff.md` §4 的最后一个编号）。它落在 **agent 的首读路径**上（`AGENTS.md` 是 harness 自动注入的那个文件），所以错的那个数字会被优先读到。

- **改法不是改一个数字，而是让它可判定**：`docs/handoff.md` §4 顶部新增一行标记 `> 陷阱条数：81`（**单一事实源**），`AGENTS.md` 两处引用都指回它。
- **新守卫 `scripts/check-doc-counts.mjs`** 数出 §4 的真值（本节内 `^N. ` 的顶层编号），核对 ①标记行 ②`AGENTS.md` 两处引用；并额外断言**编号必须是 1..N 无重无缺**——重号会让"见坑 62"这类引用指向两处，而总量看起来仍然正确。
- **申报式失败**：措辞变了导致匹配不到引用时**报错**而不是静默通过（否则锚点会腐烂成装饰，同 `check-doc-constants.mjs` 的规则）。

**变异验证三项**（做完全部还原）：① 两处计数都改成 80 → 报 `declares 80 traps but holds 81` + `§1 table claims 80`；② 把陷阱 79 改成 45（造重号）→ 报 `repeats 45` + `skips 79`（正好是"总量不变但编号坏了"的形态）；③ 删掉标记行 → 报 `must declare its own size in a marker line`。

> 过程留痕：第 ③ 项之后我用 `git checkout -- docs/handoff.md` 想还原，但那份文件当时**整个都是未提交的改动**（标记行 + §7 收尾），于是把本轮对它的全部编辑一起还原了。教训与仓库既有纪律同族（**先看 `git status`，再选还原手段**）：对未提交的文件，`git checkout` 不是"撤销上一步"，而是"撤销这个文件的一切"。

**② 两处会把人带向已证伪结论的措辞**

- `docs/memory/README.md` 的文档导航把 `sidebar-performance.md` 概括成「**跨帧 `backdrop-filter` 主因**」——而那份文档自己测出的结论是**主因 = 皮肤客户端脚本 `hooks.mjs` 持续改 DOM**，`backdrop-filter` **是第二轮就被 A/B 否掉的错误推断**（`handoff.md` 坑 49 的原话是"『看起来很贵』不等于『测得出来贵』——先 A/B，再改代码"）。照导航那句话去找原因，就会重走一遍已经走错的路。改为写明真因、并标明 backdrop-filter **已被实测否掉**；顺带把"12 条候选"改为与正文一致的 **11 条**。
- 同一表里 `benchmark.md` 的更新时机写着「**拍板后实现**」，而 benchmark 的引擎探针早已实现并实测（零 token）——只有端到端那半需要真实 token。改为按事实区分两半。

**未做（本轮有意不碰）**：`improvement-details-2026-09-17.md` 的落地状态总览、审计对每张 hook 卡多读一遍文件（`writeGain`）、陷阱 77 的两项遗留（链接模板运行时注入 / 代理自愈）、侧栏性能的三项未解决。

**验证**：`check-doc-counts`（原 `check-trap-count`，含上面三项变异验证）、`check-doc-consistency` 13 个锚点全绿、`check-doc-constants`、`check-readme-pair`（重新记录后）；全量门禁 **41 条跑到 39 绿**——另两条（`test: link server port+token stability` 的 `timeout Page.enable`、`test: agent preset mounts` 的 `dsh 启动并打印了带 token 的启动地址`）在**干净 HEAD 上用 `git stash -u` 复跑后逐字同样失败**，属本机环境结果（无头 Chromium CDP 超时、真实 dsh 起不来），与本次改动无关。**"39/41"不等于"全绿"，两条红的性质是在动手前就已在案的环境项**（`AGENTS.md` §4：先分类，再动手）。

**③ 门禁总数也收进同一个守卫（同轮追加）**

同一个病：`AGENTS.md` §4 写着「本机当前 **34/34**」，而门禁已经 **41** 条。**手写计数落在 agent 的首读路径上**，与陷阱条数是同一族。

- **清单本身成为单一事实源**：`GATES` 从 `run-gates.mjs` 抽到 **`scripts/lib/gates.mjs`**，`run-gates.mjs` 与守卫**导入同一份**。守卫因此不需要跑子进程，也不需要解析 `--list` 的输出（沙箱禁止捕获管道 stdio，所以"能 import 就不 spawn"是本仓库的既有教训）。
- **文档改为写"注册总数"，不再写"本机跑绿几条"**：跑绿的数量是**环境结果**（本机常有两三条因无头浏览器/无 dsh 而红或 SKIP），钉进文档只会不断制造假漂移。所以守卫钉的是 `GATES.length`。
- **变异验证两项**：④ 文档改 40、清单仍 41 → `claims 40 gates, but … registers 41`；⑤ **真的把一条门禁注释掉** → `claims 41 gates, but … registers 40`（这才是要防的方向：加/删门禁却忘了改文档）。

**④ 成本基准（单题 tokens 对照）按用户决定存档**

用户指示：「那个成本基准可以存档了，目前不需要它」。查清它**是什么**再动手——它不是一套套件，而是**一道题的一次实测**（旧系统约 17 万计费 tokens → 新系统约 2.5 万，缓存命中 68%），作为「验收记录」写在两个 README 里，另有推广稿复述一次。**没有任何脚本、用例或 baseline 与它绑定**：无法重跑、无法验证。

- **活跃声明移除**：两个 README 的验收记录里那句删掉（其余 E2E 5 用例的声明保留，它们有套件支撑）。删完 `check: readme pair` 如实报红（"两侧都被改过，请确认它们说同样的话，然后重新记录"）——这是该守卫的设计行为，**结构比对本身是通过的**（14 节 / 29 条目 / 3 围栏一致），只是两侧哈希记录需刷新；按提示跑 `node scripts/check-readme-pair.mjs --write` 重新记录（`README.i18n.yaml` 两行哈希）。**注意顺序**：先确认两侧说得一致，再 `--write`，否则就是把不一致"记录"成一致。
- **证据存档、原文不删**：`docs/archive/cost-benchmark-2026-08.md` 保存数字、三处出处与**证据边界**。
- **历史推广稿不改写**（本仓库的既有约定：改历史记录等于毁掉"当时是什么样"的证据）：`推文-0.7.1.md` 保留原文，顶部加状态横幅并指向存档。
- **顺带查出一条与它有关的旧账，已按纪律记成陷阱**：当时 **E2E 的 token 计量恒为 0**（`project-assessment-2026-09-10.md` §2 第 11 条：只读了会话格式 V3 里**已被移除**的 `assistant/chunk` usage 事件），而 `benchmark.md` §5 恰恰把"从 `assistant/chunk` 取 tokens"写成成本记录的设计 ⇒ **"成本怎么量"这件事本身当时是坏的**，而**没有任何门禁会发现"计量恒为 0"**（0 是合法数字）。这才是"停用口径"而非"修好再用"的直接理由。已记入 **`handoff.md` §4 陷阱 82**（连带修正标记行 81 → **82**），存档里写明证据边界与恢复条件。

## 2026-09-17 · 预算档位的用户入口：走库内 `.deepseek/config.md`（第三批收尾）

**背景**：上一节记了「设置页下拉框卡在一条不存在的通道上」。用户拍板选**通道 2（库内文件承载）**，本轮落地。

**★ 查档少造了一个文件**：我本打算新建 `.deepseek/memory/config.md`，但查档发现**已经存在** `.deepseek/config.md`，而且它的注释就写着「vault overrides preset, field by field；缺失则 preset 生效」，并且 `setSessionCapture` 已经在写它。**所以复用它，只加一个 `budget` 字段**——与原本的设计意图完全一致，但少一个文件、少一套约定。

**改动**：

1. `parseMemoryConfig` 增加 `budget`（字符串，非布尔）——**只记录已知档位**；无法识别的值**保持字段缺失**，从而让 preset 配置继续生效，而不是静默钉死 `standard`。
2. 新增 `budgetsFor(config, ws)`，把**优先级**写成一行可读代码：**显式 preset 设置 > 库内配置 > standard**。之所以没在 `normalizeConfig` 里定案，是因为库内读取需要 vault root，而那是 per-agent、构造插件时还不知道的。
3. `dsh/host/memory-admin.mjs` 新增 `setMemoryBudget(root, tier, template)`，照 `setSessionCapture` 的形状（最小 frontmatter diff、缺失时用模板建文件、没有 frontmatter 就拒绝猜）。
4. 设置页新增「注入预算」下拉框（compact / standard / rich），并说明**它只限制导航层、不限制正文**；`main.js` 的 `MEMORY_ADMIN` 导出表补上 `setMemoryBudget`。

**验证**：`test-memory` **290 → 295**（+5：库内档位被读回、库内决定 budgets、**显式 preset 胜出**、未知档位被忽略、写入器保留原字段）。**两次变异验证**：① 优先级反转 ⇒ 「显式预设胜出」失败（294/295）；② 未知档位被记录 ⇒ 「未知被忽略」失败（294/295）；恢复后 295/295。`build-obsidian` 重建（578327 字节）、`bundle-freshness` / `embedded-writers` / `engine-sync` / `check-doc-constants` 全通过。

**顺带登记**：文献索引逻辑门禁 `scripts/test-lit-import.mjs` 已登记进 `scripts/run-gates.mjs`（用户确认 README 配对守卫工作已完成、该文件不再被占用）。

## 2026-09-17 · 检索分层：分层取用与失败回退（第三批之二，只补协议文本）

**约定**：**只补协议文本，不动检索核心**（检索改动属 `retrieval-v3.md` 的地盘，单独评）。

**依据**：MSCE（arXiv:2607.16621 §4.3）的三层级联——技能优先 → 命中的环境认知**只提供参数、不覆盖技能过程** → **技能不命中或失败就回退证据层**。

**改动**：`dsh/templates/vault-AGENTS.md` §5 其后新增五条：

1. **先方法、后证据**——方法与结论**分属两层**，别指望方法卡里带着答案；
2. **方法是候选不是判决**——`matches` 可依据、`candidates`（`status: candidate`）只能当线索；
3. **方法不奏效就回退证据层**——回退是**正常路径**，不是在方法层反复换措辞；
4. **层级只提供参数、不覆盖方法**——`profile`/`notation`/`topics` 用于实例化方法卡里的占位；
5. **一次失败要留下痕迹**——写进 `not_applicable_when` 或 `decision_guidance.avoid`。

**验证**：`main.js` 重建（572607 字节）、`bundle-freshness` 通过；`agent-instructions` 通过（仍只有根 `AGENTS.md` 一个自动发现文件——本仓库中过两次这个坑，改 vault 模板时必须复查）；`test-memory` **290/290**。本项**无代码改动**，因此没有变异验证对象——协议文本约束的是模型行为，其机制面由既有断言间接覆盖（适用边界门控、`candidates` 分流）。

## 2026-09-17 · 注入预算档位（第三批之一，preset 侧；设置页未做）

**依据**：MemForest（arXiv:2609.08273）把压缩率做成**显式旋钮**（30/50/70%），并从那条曲线读出准确率–成本关系，而不是让"注入多少"成为实现的隐藏副作用。我们的注入预算是 `math-memory.mjs` 里一组写死的常量。

**改动（preset 侧）**：
- 新增 `BUDGET_TIERS`：`compact` / `standard` / `rich` 三档 × 七个键（profile / topics / records / templates / episodes / inbox / dialogue）。
- **`standard` 与既有常量逐字相同**——这是本项最关键的**否定性**性质：仅仅"提供一个选择"绝不能改变**没有选择**的人的行为。断言直接钉住这一点。
- 导出 `resolveBudgetTier()`：**未设置或取值无法识别一律回落到 `standard`，不抛错**（配置文件里一个拼写错误不该把整个 preset 拖垮，安全方向就是"回到档位存在之前的行为"）。这条也有断言。
- `buildMemorySection` 新增 `budgets` 参数并**默认 `standard`**：既有调用点（含 6 处测试调用）不传也保持原行为。
- `agent.cordis.yml` 侧可以通过 `budget: compact|rich` 配置——**预设配置本来就把自定义项传进插件**（`maxHistoryChars` 等），所以这条路不需要动设置页。

**验证**：`test-memory` 284 → **289**（+5：standard 逐字等于旧常量、三档键集一致、三档严格递增、未知值回落不抛错、档位被正确穿进 section builder）。

**★ 一条我试了、发现不成立、于是如实登记而没有硬改断言的事（已结案，且结论是我错了）**：「档位真的改变注入体积」这条当时**在夹具下不成立**——`compact` 与 `rich` 得到**完全相同**的 2120 字符。我当时把它记为"中间有什么在缩短 profile 段，我连猜两次都没对"。

**下一轮查清了，是夹具的问题，不是代码的问题**：我把同一段 profile 用**不同预算**量了一遍——`budgets.profile = 100 → 渲染 354 字符`、`2500 → 2453`、`99999 → 2453`。**上限一直是生效的**；我那个夹具的实际内容只有约 350 字符，**远小于 compact 档的 2500**，所以两档都够装、长度自然相同。
> 教训比结论更值钱：**一个不超过上限的夹具，无法用来测上限**。而且我上一轮"登记异常、不硬改断言"的做法虽然方向对（没有把测试调绿），但**结论下早了**——"我查不出来"与"那里有问题"是两件事，我写成了后者。现在断言是真的：`compact 4600 < standard 6096 < rich 8102`，并另有一条"上限是**被强制**的而非仅仅被接近"（rich 8102 < 原始文件 10205）。**变异验证**：① `resolveBudgetTier` 恒返回 `standard` ⇒ 回落断言失败；② 把 compact 换成 standard 的值 ⇒ 递增断言与体积断言同时失败。

**未做（第三批剩余）：Obsidian 设置页的档位下拉框——查档后发现它卡在一条不存在的通道上，不是"还没写"。**

设置项在这套架构里只写插件自己的 `data.json`（`DEFAULT_SETTINGS` → `loadData()`），而**预算档位是 preset 层的配置**（`agent.cordis.yml` 的 `config:` 段，由 `dsh/preset/math-memory.mjs` 的 `normalizeConfig` 读取）。查了两处，**插件里没有任何把它写回 preset 的路径**：

- `agent.cordis.yml` 是**嵌入生成物**（`main.js` 里的 `EMBEDDED_PRESET`），bootstrap 时按它写入；`dsh/host/preset-sync.mjs` 的 `syncPresetTree` 是幂等字节同步，但**插件侧没有调用它**（grep `syncPreset|presetSync|PRESET_SYNC` 在 `main.template.js` 里无命中）。
- 所以一个只改 `data.json` 的下拉框会**写进一个没人读的地方**——那种"看起来能用但什么都不做"的控件比没有更糟。

**当时列出的三条候选通道（用户已选第 2 条，其余两条保留作决策依据）**：

1. **插件写 `$DSH_HOME/<profile>/preset/agent.cordis.yml` 的 `config.budget` 并触发一次 preset 同步**——但这会让插件去改一个当前属于 bootstrap 生成物的文件，需处理"用户手改过怎么办"与字节门禁。**未采用。**
2. **✅ 采用：改由库内文件承载**，与 `capture-policy.md` 同一套路——**用户在设置页改，插件把结果写进库内的文件，preset 读那个文件**。（落地时发现 `.deepseek/config.md` **已经存在**且注释就写着"vault overrides preset, field by field"，所以复用它、只加 `budget` 一个字段，而不是新建文件。）
3. 也可以只写文档让用户改 `agent.cordis.yml`。**未采用**（功能上等价，但对用户不可达）。

**结论（已于同日收口，用户选通道 2）**：档位功能当时**已经可用且已被断言**（改 preset 配置即可生效），缺的只是用户可达的入口，而入口需要先定通道。**用户拍板选通道 2**，同日实现并提交（`44ddb47`）——走库内 `.deepseek/config.md` 的 `budget`，设置页下拉框与 `setMemoryBudget` 均已落地，优先级为**显式 preset > 库内 > standard**。**本条已不再是待办。** 实现细节见本文上一节「预算档位的用户入口」。

## 2026-09-17 · 探针新增 §3 检索成本 Avg-R（第二批之五，第二批收尾）

**依据**：MemForest（arXiv:2609.08273 §5.3.2）用**平均检索轮数**（Avg-R）证明它的压缩把轮数从 3.10 压到 2.6，而不是只报准确率。**命中率把「第一个结果就对」和「翻到第 7 个才找到」记成同一个分数**——后者意味着要连读多条才拿到答案，而这正是用户体验的差别。

**改动**（`scripts/qa/engine-probe.mjs` 新增 §3，**只报告、不做断言**）：

```
Avg-R = Σ(未找到 ? 10 : 目标排名) / 可排名用例数
```

另报中位数、最差名次、名次分布（1 / 2-3 / 4-8 / >8 位各几例）、「排名首位」与「只读前 3 条可覆盖」两个计数，并点名未进 top-8 的用例。

**两个刻意的口径选择**：

1. **未命中按上限 10 计入，而不是从分母剔除**——丢掉找不到的用例会让平均值看起来更好，正是 MSCE 提醒过的"低成本可能来自提前终止"。
2. **不做断言，只做基线**。没有阈值可比，硬编一个会把"当前水平"固化成"正确水平"。它的用途是**改检索前后各跑一次**：Avg-R 下降且命中数不降才算改进（沿用 §2 的门槛口径）。

**实测基线（真实 vault，2026-09-17）**：Avg-R **2.45**、中位数 **1**、最差 **10**、**11 例**；**7 例排首位**、**9 例在前 3**、1 例未进 top-8。那条未进 top-8 的正是 §2 里同为 `Recoverable` 的「定理索引命中」——**两个互相独立的口径指向同一条用例，说明这个数字没有凭空造出问题**。

**附带说明**：`npm run qa` 的引擎探针按设计需要 `DSH_WORKSPACE_ROOT` / `DSH_OBSIDIAN_VAULT`（`qa/run.mjs` 第 2/3 步标题已写明），本机未设时显示 SKIP；本次是显式设好 vault 路径跑的。指标读法已写进 `docs/memory/testing.md`。

**未做**：计划里的「高/低冗余双场景对照」与 §3 的两场景口径——留待后续（现有合成 benchmark vault 与真实 vault 的用例集不同，直接并列比较**不是**"同一机制在两个场景下"的对照，需要先统一用例集）。

## 2026-09-17 · 文献库：索引显示真实状态 + 陈旧提醒（第二批之四）

**问题（文档自己承认过的已知现象）**：`literature/index.md` 的「状态」列是**生成**的，取的是条目里的**机器默认值**（首次建卡时写的 `unread`）；而 `cards/*.md` 跨导入是**保留**的。于是本库的卡片其实**全都 `distilled`**，索引却对全部显示「未读」。`docs/literature.md` 把它记为已知现象，但**不会有任何门禁因此失败**——这正是「文档承诺与实际不符且无人看守」的典型。

**改动**：
- 索引状态**优先读卡片**；卡片不存在（全新导入）才回落到机器默认。
- **陈旧提醒**：卡片 `研读状态` 节新增人工维护的 `- 状态更新：YYYY-MM-DD`，索引据此标注「已停 N 天」，并在有陈旧项时附一段处置建议（未读/待转换 ≥ 7 天、研读中 ≥ 30 天）。**没有这一行就不提醒**——凭空造日期等于凭空造提醒；也**不用文件 mtime**（mtime 会在 `git checkout` 时整体变化，而 `.raw/` 是 gitignore 的再生语料，都无法为一次研读定日期）。
- 已用真实库重跑导入：索引里 25 条现在显示各自真实状态（`已蒸馏` 等）而非「未读」。

**★ 一次环境边界迫使我改了实现方式（值得记）**：第一版把索引逻辑留在 `lit-import.mjs` 内，用一个 `scripts/test-lit-import.mjs` **包装脚本 `spawnSync` 去跑 `--self-test`**。它在本机直接失败：`spawnSync ... EPERM`——**本仓库的沙箱禁止捕获子进程的管道输出**，`execFileSync` 同样 EPERM。按 `docs/agent-repo-maintenance.md` 的规矩，这类"子进程根本没起来"必须与"检查失败"分开报（我确实分了），但**根本问题是这个门禁在本环境里不可能运行**。
> 修法不是想办法绕（指引也明确说不要），而是**改结构**：把索引逻辑抽成 `scripts/lib/lit-index.mjs`（唯一实现），导入器与新门禁**都 import 它**，因此测试**进程内运行、无子进程**。副产品是索引逻辑有了单一真相源——原来那段内联在导入器里，只有跑真实导入才能间接看到。

**验证**：新门禁 `node scripts/test-lit-import.mjs` **10/10**；**两次变异验证**：① `cardProgress` 恒返回空 ⇒ 4 条断言失败；② `isStalled` 恒 false ⇒ 4 条断言失败；恢复后 10/10。真实导入未受影响（`cards 新建 0 / 保留 2`）。

**待办**：把它登记进 `scripts/run-gates.mjs`——**该文件当前被另一项未提交的工作占用**（同那条文档计数漂移），所以本次不越界改动。登记方式是在门禁列表加一行 `{ name: 'test: lit-import index logic', args: ['scripts/test-lit-import.mjs'] }`。

## 2026-09-17 · 否决即收窄适用边界 + 成对的对比指导（第二批之三）

**依据**：MSCE（arXiv:2607.16621 §4.3 生命周期）里"用户否决 ⇒ **shrink**（收窄适用边界 B）"；以及它的决策指导 `D = (context, a⁺, a⁻, evidence, ξ)`——只写"该怎么做"记不住教训，成对写出"该做/该避免"才能把一次失败固化成可迁移的判断。

### ① 否决即收窄边界

**问题**：用户点了「🔁 本次场景不适用」之后，那张卡**下次同类查询还是会被检索出来**（只是权重低一点），因为边界没变。"否决应当收窄适用面，而不只是降低成功率"。

**改动**：
- `note_recall` / `note_strategy` 命中的**查询**现在写进 `cache/retrieval-stats.json` 的 `last_query`。这是必需的：用户点的那条链接**只带路径和动作**，没有查询；不在命中时记住，上下文就永久丢了。
- `applyFeedback` 的 **`inapplicable`** 分支把**本次查询里、且确实出现在本卡中的**短片段（≤2 条，每条 2–12 字）追加进 `not_applicable_when`。只提议"已经在本卡里出现过的词"——那正是**匹配到它的那些词**，也就是它被宣告不覆盖的那个场景。片段必须符合边界语法（`boundarySegments` 的 2–12 字、无标点），否则门控切不准。
- 回执里明说改了什么（「适用边界已收窄：+谱半径（下次这类查询会直接排除这张卡并说明原因）」），用户看得见适用范围变了。

**★ 一处比原计划更精确的语义选择**：原方案写的是"❌ 反馈时收窄边界"。我改成挂在 **`inapplicable`** 上，**`wrong` 不动边界**——`wrong` 说的是**内容错**（该降级），`inapplicable` 说的是**内容对但此场景超出适用范围**，后者才正是边界所记录的东西。挂在 `wrong` 上会**静默改写一张其适用范围从未被投诉过的卡**。

### ② 成对的对比指导 `decision_guidance`

策略卡新增 `decision_guidance.prefer` / `.avoid`（各**一行**、多条用 `;` 分隔），`note_strategy` 把它读出来并渲染成「✔ 建议 / ✘ 避免」。**刻意用单行字符串而非嵌套数组**：卡片里保持可读，且避开本仓库反复踩到的内联 flow 列表陷阱（`[a b]` 会被解析成**一个** token）。

**验证**：`test-memory` 276 → **284**（+8 条）。**四次变异验证**全部被抓住：① 收窄改挂 `wrong` ⇒ 干净卡上边界被写（281/284）；② 去掉"片段必须在卡里"⇒ 凭空造出边界词（280/284）；③ 不再记录 `last_query` ⇒ 写入侧断言失败（281/284）；④ guidance 的 `avoid` 恒空 ⇒ 提取器断言失败（283/284）。

**★ 两处我自己的假断言，都是变异验证抓出来的**：
1. **「`wrong` 不动边界」第一版写在已被 `inapplicable` 收窄过的卡上**——那个词已在边界里，"不重复添加"这行让 `wrong` 什么也没改，**删掉语义约束它照样通过**。改成在**干净卡**上单独跑 `wrong` 才可证伪。
2. **`last_query` 完全没有断言覆盖**：我的测试是手写 stats 文件，所以**删掉记录那行照样全绿**。为此把 `recordRetrievalStats` 导出（调用点在工具处理器内、写入走串行 promise 队列，没有公共纯函数能到达它），直接断言写入。

**★ 一处我自己引入又清掉的噪音**：用 PowerShell 的 `Set-Content -Encoding UTF8` 改 `note-tools.mjs` / `memory-admin.mjs` 时**被写入了 UTF-8 BOM**（`HEAD` 里没有）。它会污染 diff 并可能干扰下游解析。已用 `UTF8Encoding($false)` 清除并复查两个文件均无 BOM。**教训：改这些源文件不要用 `Set-Content -Encoding UTF8`。**

## 2026-09-17 · 第二批的 QA 验证：seed 8/8，以及一条「不是本次回归」的实测结论

按目标要求，第二批跑零 token 的 `npm run qa`。

**① seed 探针先报 7/8，我一度当成回归——查档后确认不是 bug，是真实行为改变暴露了探针的盲点。** `策略召回: 定义层证明` 变成 rank 0：seed vault 里的 `strat-definition-proof.md` **本身就是 `status: candidate`**，而探针只读 `.matches`；note_strategy 分流候选后，那张卡（正确地）进了 `candidates`，探针就看不见它了。**修法是改探针，不是改产品**：把两个分桶合并回按分数排序的一个列表——探针问的是"这个技巧找不找得到"（检索问题），候选策略卡仍是合法检索结果（它是线索，不是已确立技巧），而"是否已确立"由归属表达。修后 **8/8 PASS**（提交 `d54dbb0`）。**教训**：把某个分桶从输出里搬走时，必须同时查谁在读它。

**② 真实 vault 探针 11/12，`定理索引命中` 失败——但这不是本次改动引入的。** 判据不是推理而是实测：用 `git worktree` 在**动手之前的提交** `c12e0c4` 上跑同一条探针，得到**完全相同的 11/12 与同一条失败**。所以这与本批改动无关，而是 **README 记载的 12/12 已经过期**——该 vault 的 `theorems/index.md` 在 **2026-09-16 14:50** 被改过，晚于那条验收记录。
> 本次**没有**去改 README 的那句 12/12：它属于上面那条待办（README/docs 断言数与验收数字需要与另一项未提交的 README 守卫工作一起收口）。**记在这里，避免下次有人重新把它当成本批的回归去查。**

## 2026-09-17 · 晋升的接地门：够格但缺证据的候选不晋升，并点名（第二批之二）

**依据**：MSCE（arXiv:2607.16621 §4.3）只在策略**仍保留证据**、且近期证据仍吻合其触发/过程时才结晶成技能；支持集同时用正证据与反证据。

**改动**：`promote` 增加第三道门——**候选策略卡若无可回溯的 `source`，即使 `uses ≥ 3` 且 `success_rate ≥ 0.6` 也不晋升**，并被点名进 `structuralDetail.promoteBlocked` 与体检清单（措辞说明"补上 source 后会自行晋升"，避免用户以为这张卡被判死了）。

**★ 这里我做了一个比原计划更保守的选择，理由要写清楚**：原计划这一项还包含"跨场合独立支撑门"（`n_min` 个不同 episode）。**我把它否掉了**，因为——

- 本轮的跨场合计数是**按 record 的 `hook.techniques` + `source`** 算的；而策略卡的 `moves` 指向的是 `retrieve` 目标，**不是 episode**。两者不是同一个东西。
- 拿"record 的技巧跨了几个场合"去卡"某张策略卡能不能晋升"，**等于用不描述这张卡的数据改变它的状态**。而且每个候选都会因此被静默改动，既没有测试覆盖也没有数据支撑。

所以本步**只落地能可靠判定的那一半**（来源接地），跨场合的**建议**仍由体检报告给出、决定权留给读者。门控本身也刻意设计成**只能"因为缺来源"而阻断，绝不额外索要字段**——否则会索要诚实卡片本来就不该有的字段，把它们变成永远无法晋升。

**验证**：`test-memory` 272 → **276**（新增 4 条：缺 source 不晋升、被点名且给出原因、清单说明补 source 会自行晋升、补上 source 后同一张卡确实晋升——**后半条同样重要**，它证明这门是"阻断"而不是"惩罚"）。同时把三处候选策略夹具补上 `source`（真实模板本就要求 `provenance`/`source`，补上是让夹具更真实，不是削弱断言）。**变异验证**：把门控条件改成恒假 ⇒ 无来源的候选被晋升、`promoteBlocked` 为空，3 条断言失败（273/276）；恢复后 276/276。

## 2026-09-17 · 跨场合支持计数：一次是轶事，多次才是方法（第二批之一，数据层）

**依据**：MSCE（arXiv:2607.16621 §4.2）在同一个签名桶凑齐 `n_min` 个**不同 episode** 的证据之前**拒绝归纳策略**，理由写得很直白——否则一条长轨迹自己就能铸出一条过专的规则。MemForest（arXiv:2609.08273 §3.2）把"同一个事件"定义为**语义相近 + 时间相邻**，权重 0.8/0.2。

**★ 查档纠正了立项时的一个前提**：原方案假设策略卡记录了"哪些 episode 用过它的 move"。**它没有**——`strategy` 卡与 episode 之间**没有任何链接**，`card.uses` 数的是被**检索**的次数，所以回答不了"这个招数在几个不同场合奏效过"。按「以臆猜接口为耻」，改用**真实存在的那条链路**：`records.hook.techniques` + `records.source` → 指向的 episode。最终用户要的答案（哪些技巧是方法、哪些只是一次性）不变，只是数据源换了。

**改动**（只报告，**不改任何卡的状态**）：

- 统计每个技巧出现在几个**独立场合**。"同一场合" = 同一 episode 桶，其中**相隔 ≤ `OCCASION_WINDOW_DAYS = 3` 天**的 episode 合并为一个桶（跨天完成的推导是一次使用，不是几次）。**无日期的证据自成一桶、绝不与其它无日期证据合并**——凭空制造邻近就是凭空制造支持。
- **无可用 `source` 的卡不计入**：没有溯源的证据不能声称任何场合。
- 达标（`≥ OCCASION_MIN = 2`）的技巧进 `sections.independentTechniques` 并在体检清单里单列，措辞点明区别：「这些可以当方法用，一次性的只能当线索」。只列达标的——把每个一次性技巧都倒出来就是数据倾倒。

**验证**：`test-memory` 266 → **272**（新增 6 条：相隔 10 天算两个场合、同日算一个、相隔 2 天仍在窗内、只出现一次不入列、无 source 不能制造第二个场合、清单给出区别说明）。**两次变异验证**：① `OCCASION_WINDOW_DAYS` 设为 −1 ⇒ 同日与邻近都被算成独立场合，2 条断言失败（270/272）；② 去掉"无 source 不计入"的保护 ⇒ `once` 被凑成 2 个场合而入列，2 条断言失败（270/272）；恢复后 272/272。

**★ 第二次变异验证暴露了我自己的一个假断言**：第一版夹具给这张无源卡起了一个**独有的技巧名**，于是删掉那行保护后**什么都不会变**（空 source 自成一桶，计数仍是 1），断言在变异下照样通过——**它没有在测那行保护**。把无源卡改成与"只出现一次"的卡**共用同一技巧名**后才真正可证伪（空 source 被当独立 episode ⇒ 凑够 2 个场合 ⇒ 入列 ⇒ 报错）。这是本项目第二次出现"断言不可证伪"，两次都靠变异验证抓出来。

**下一步（未完成）**：把该计数接进 `promote` 作为跨场合门（本步刻意只交付数据层，让行为改动可单独审阅/回退）。

## 2026-09-17 · 净增益 `gain`：把「被检索到」和「真帮上忙」分开（第一批改进之五，第一批收尾）

**问题**：`uses` 数的是**被检索出来**的次数，不是**帮上忙**的次数——一张卡被检索 20 次、其中 18 次读了就弃用，和一张真解决了 20 个问题的卡，在 `uses` 上完全一样，排序却因此奖励"被提到"。`harmed` 更弱：它只出现在体检报告里、**不参与排序**，而且是单侧计数，表达不了净收益。

**依据**：MSCE（arXiv:2607.16621）用 `G = V̄_with − V̄_blend(S_without)` 做全部治理决策，并且**在负面证据稀薄时向保守基线收缩**（`N_0 = 5, b = 0.5`）而不是让单个样本决定；GraphMemix 的净回收带符号（−6/−36）；MemForest 的 Minimum 对照比随机更差。三篇都在警告：**只统计单侧会系统性高估**。

**改动**：

- 新增机器维护的 `hook.gain` ∈ {−1, 0, +1}：**只由用户显式反馈推出**——❌（`harmed`/`needs_review`）⇒ −1，✅（`verified_by: user`）⇒ +1，无反馈或缺席 ⇒ 0 中性。**冲突裁决（先❌后✅）取中性**，不猜。
- **刻意不采纳的信号**：「用户继续追问」——追问可能只是好奇，噪音负分比没有负分更糟（这正是用户拍板时认同的那条）。「卡片被 superseded」也排除：它说的是**过时**，不是**用了更差**。
- 排序消费它：权重**从「使用次数」里划出**（`0.25 → 0.15 + 0.10`），总量不变、可回退。**负值会把卡压到未评级卡之下**——这才让它不只是装饰。`gain` 与其它专有字段一样做**脏值钳制**。
- 缺席即中性、**不写 `gain: 0`**；裁决被后续 ✅ 解决时**删掉那一行**（留着就是系统已不再主张的声明）。

**一处设计修正（自查发现）**：`gain` 的写回最初被我挂在 `maintainHookStats` 开关下，结果关掉统计维护时**用户的 ❌ 会静默丢失**。已解耦：`gain` 是**结果裁决**、不是使用统计，无论该开关如何都要落盘。同时把它移到统计合并**之后**写，避免用合并前的 `uses` 覆盖（第一版正是这样引入了两条回归）。

**验证**：`test-memory` 260 → **266**（新增 6 条：三种裁决、写回 hook 块、无反馈不留行、✅ 清除过期负裁决、排序消费且负值低于未评级、越界值仍钳制）。**两次变异验证**：① `hookPrior` 去掉 gain 项 ⇒ 三张卡先验全变 0.375，断言失败（265/266）；② `cardGain` 的负分支恒返回 0 ⇒ 裁决与写回断言失败（264/266）；恢复后 266/266。`auditReport.structuralDetail.gains` 现给出**权威的逐卡裁决清单**（含 0），面板与测试共用。

## 2026-09-17 · 依赖方向 + 失效级联：某张卡的依据变了，谁知道？（第一批改进之四）

**问题**：卡片之间只有 `related`（无方向的「另见」）。于是有一个很实际的问题**没有任何东西能回答**：当一张卡被标 `superseded`、或被用户点 ❌ 标成 `needs_review` 时，**哪些卡是踩在它上面的、需要重读？** 你只能靠自己记得。

**依据（三篇文献指向同一处，是本批最集中的共识）**：Danus（arXiv:2607.06447）的每条已验证事实**连同依赖它的入边一起保存**，事实图**可级联撤销**；MSCE（arXiv:2607.16621）要求每个技能保留**证据锚点**以便回溯「这条凭什么可信」；MemForest（arXiv:2609.08273）在边权里给高连接节点降权，理由同样是**影响面**。

**改动**：

- 新增**有方向**的 frontmatter 字段 `depends_on`（「本卡建立在这些卡之上」），写入 `records` 与 `templates` 模板，并在 `records/_README.md` 与 `vault-AGENTS.md`（体检响应）写明纪律。**关键区分**：`related` 是无方向「另见」，`depends_on` 是有方向「依据」——两者的区别不是格式，而是**能不能回答上面那个问题**。
- 体检新增「**下游待复查**」段：依据变动的卡（`superseded` / `needs_review`）⇒ 列出**直接**依赖它的卡，**两端都点名**并给出变动原因（"已被取代" vs "被标为待重审"——读者对这两种原因的处理不同）。进入 `sections.downstreamReview`、`structural.downstream`、体检清单与人类摘要，并计入 `decisions.total`（**每张下游卡各算一件**：每一张都是独立判断，合并计数会掩盖一张错前提的影响范围）。
- **只报不改**：与 `usesMismatch` 同一条纪律（"报出来，绝不自动重试"）——依据被改写后下游是否仍成立，只有读原文才能判断。

**两个刻意划下的边界**（都有断言守住）：

1. **不追传递链**。A ← B ← C 中 A 失效时只报 B，不报 C。追下去需要置信度传播模型，而对人来说"整条链下游全都列出来"是噪音。C 会在 B 自己被标记时再被报出。
2. **无方向的 `related` 不参与级联**。把 `related` 当依赖会让清单立刻失去可信度（这是变异 1 专门验证的行为）。

**验证**：`test-memory` 252 → **260**（新增 8 条：空态不报、直接下游被点名、原因被说明、`related` 不级联、不算自我依赖、计入 decisions、清单点名两端、`needs_review` 同样级联且有各自原因）。**两次变异验证**：① 级联改读 `related` ⇒ 对照组「仅相关丁」被误报，3 条断言失败（257/260）；② 去掉「依据变动」判定 ⇒ 空态就报出下游，4 条断言失败（256/260）；恢复后 260/260。`check-engine-sync` 通过（本项只动 preset 那一份）。

## 2026-09-17 · 疑似重复按相似度排序 + 结构枢纽保护（第一批改进之三）

**依据**：MemForest（arXiv:2609.08273）的两组对照——它的消融显示**合并"最不相似"的一对（89.0%）比随机挑一对（91.7%）还差**，而合并"最相似"的一对是 96.0%；理论侧 Eq. 15 给出原因（两节点越相似，幸存者与查询相似度的下界越高）。它同时把**高度数节点**在边权里降权，理由是"高度数节点通常是核心，不应被过早合并"。

**改动**（`dsh/preset/math-memory.mjs`）：

1. **重复对先收集、后按 Jaccard 降序排序**。原实现把 `duplicates.length < 3` 放**内层循环条件**里，扫描到 3 对就停 —— 所以"前 3 对"实际是"最先遇到的 3 对"，排序会被这个提前退出吃掉。现在收集全部再 `sort`，再在渲染时 `slice(0,3)`。
2. **结构枢纽**：用**零成本的反链计数**（`related`/`source` 里指向本卡的链接数，未知目标不计），≥2 处引用的卡进 `sections.hubs` 与 `structural.hubs`，并在体检清单与人类摘要里单列。它**不删除任何建议**：重复对照样报告，只是在含枢纽的那一对上标注"不要覆盖枢纽那一侧"。
3. 重复对现在**携带 `jaccard` 分数**（原先只用它做过滤，报告里看不到证据强度）。

**★ 写这条断言时踩的坑（值得记，因为全是"夹具错、不是代码错"）**：

- **流式数组按逗号分隔**：`techniques: [gamma x]` 被解析成**一个** token `"gamma x"`，不是两个。
- **`pattern` 无论写几个词都只算一个 token**（`hookText` 把数组 join 成空格后整体 tokenize，`pattern` 是字符串 ⇒ 一个 token）。
- **`0.75` 需要每侧 3 个 token（2 共享 / 1 独有）**，不是"2 个共享 token"——我连着算错三次，两次把 0.6、0.5 当成了 0.75。
- **最关键的坑：断言一开始不可证伪**。卡片按**文件名**顺序被收集，所以我把强组写成 `dup-b*`、弱组写成 `dup-c*` 时，扫描序恰好就是降序 —— **去掉排序断言照样通过**（第一次变异验证就这样失败地"通过"了）。把强组改写到 `dup-c*`、弱组写到 `dup-b*` 之后，去掉排序会得到 `[0.75, 1.00]` 并如实报错。

结论与 `docs/agent-repo-maintenance.md` §1 的老教训同源：**变异验证不是形式，它是唯一能证明"这条断言真的在测东西"的手段**；而**手算替代不了测量**——所有夹具分值最后都是跑真实 tokenizer 量出来的。

**验证**：`test-memory` 246 → **252**（新增 6 条：排序、最强对领先、分数被携带、枢纽计数、非枢纽不被误报、清单点出枢纽）。**两次变异验证**：① 去掉 `sort` ⇒ 顺序变 `[0.75,1.00]`，两条断言报错（250/252）；② `HUB_BACKLINKS` 抬到 3 ⇒ 枢纽被漏掉，两条断言报错（250/252）；恢复后 252/252。`check-engine-sync` 通过（本项只动 preset 那一份，`structural` 不在 22 个共享符号内）。

**⚠️ 连带未完成项**：断言数 240 → **266**，`check-doc-consistency.mjs` 因此报**六处**数字漂移——`README.md`、`README.zh.md`、`ARCHITECTURE.md`（两处）、`docs/memory/README.md`、`docs/handoff.md`（两处）。这些文件当时**已被另一项未提交的工作（`scripts/check-readme-pair.mjs` + `README.i18n.yaml` 的中英配对守卫）修改**，故本次**故意不改**它们（避免把别人的半成品一并提交、并让 `README.i18n.yaml` 的 blob hash 立刻失效）。**这是待办，不是已修**：那项工作落定后把这些数字从 240 改成 266（或跑一次守卫提供的更新方式）即可。

## 2026-09-17 · `status: candidate` 变成权限：`note_strategy` 分组返回

**问题**：`strategy-readme.md` 与 `vault-AGENTS.md` 一直写着「策略卡是**候选**不是**指令**」，但代码层面**没有任何东西**阻止一张 `status: candidate` 卡被当成已确立的技巧使用——`rankStrategyCards` 只排除 `superseded`，而且**输出里根本没有 `status` 字段**，模型拿到的 `matches` 里 `active` 与 `candidate` 完全无法区分。这正是「文档承诺的纪律没有落到机制上」。

**改动**（外部依据：VeryMath 的 Co-Mathematician 把门控做成可程序检查的状态机——"草稿目标不可执行，只有 `approved` 才能接收工作流"）：

- `rankStrategyCards` 新增 `candidates` 桶，把**显式** `status: candidate` 的卡从 `matches` 分流出去；`matches` 与 `candidates` 的每一项新增 `status` 字段。
- `note_strategy` 的输出 schema 同步新增 `candidates`（并给两个数组的 item 加 `status`）；渲染时把候选单列，并写明「可以把 moves 当线索试用，但**不得当作已验证技巧引用**」。
- 工具描述补一句：`matches` = 现在可依据；`candidates` = 仍是线索。

**一个刻意的边界**：**只有显式声明的 `candidate` 才被分流**。status **缺失**或取值未知的卡**留在 `matches`**，行为与改动前完全一致——因为每日体检读的是 `meta.status ?? "active"`（`math-memory.mjs:1255`），若在这里静默把老卡降级，等于**改变了模型被允许依赖什么**，而"权限只在该库真的声明了的地方收窄"才是可预期的规则。这条差异有专门断言守住。

**验证**：`test-memory` 240 → **246**（新增 3 条状态权限断言，其中一条专测"未声明 status 仍在 matches"）；`test-tool-schemas` 的 fixture 被守卫如实拦下（`missing required property "value.candidates"`）→ 更新 fixture → 26/26；`test-tool-shape` 11/11（它断言"实际返回值没有未声明字段"）。**变异验证**：把 `matches` 的分流表达式改回 `eligible.slice(...)` ⇒ 断言如期报错（候选同时出现在两个桶里，245/246）⇒ 恢复 ⇒ 246/246。

## 2026-09-17 · 八荣八耻入档 + 字段所有权显式化（第一批改进之一）

### ① 八荣八耻：放进已有的维护方法文档，不新建文件

`docs/agent-repo-maintenance.md` 本来就是「给 agent 的仓库维护方法（通用）」，AGENTS.md §1 已把它登记为入口 ⇒ 按「复用存量」原则新增为 **§0.5**（用小数编号是为了**不给现有 1–10 节重新编号**——重编号会让所有交叉引用瞬间腐烂）。`AGENTS.md` 只加一行「§0.5 = 八荣八耻，动手前先读」，不把正文抄进这份**每个 agent 都会被注入**的协议（它已 107 行，继续膨胀会稀释真正关键的铁律）。

每条都映射到本仓库的可观察动作，例如：臆猜接口 → 先 `read` 到定义再 `grep` 全部调用点，且**注意两份同名实现**；省略校验 → 变异验证 + 断言锚在代码不锚在数据；乱改架构 → 改 `dsh/**` 必须重建 `main.js`；批量乱改 → 一次提交一件事、**别顺手带上别人未提交的半成品**。

### ② 字段所有权：从「多处提醒」收敛成一张表

**触发**：读代码时发现原先的评估不够精确——插件专有字段其实是**不可信输入**。

`uses` / `success_rate` / `last_used` / `harmed` / `verified_by` 的写入者是插件，但它们的**读取路径**是「从用户可编辑的 markdown 解析文本 → `hookPrior` 打分」。也就是说：模型不该写它们，可**用户手改、模型违规改、插件回写失败**三种情况都会让脏值进入排序。

**三处实证（先查档再动手的收获）**：

1. `structural`（结构校验）住在 **preset 那一份** `math-memory.mjs`，**不在** `check-engine-sync.mjs` 的 22 个共享符号里 ⇒ 这项改动只动一处，**不受双份实现约束**（若按"改一处必改两处"的直觉行事，会白改 `memory-admin.mjs`）。
2. `structural.usesMismatch` 的语义**不是**"模型篡改统计数字"，而是**回写是否落地**的事后校验（只读文件 / 并发编辑 / 解析意外），注释明确「报出来，绝不自动重试」——原评估把它误读成"没有覆盖统计字段越权"，实际是两件事，不该合并。
3. `hookPrior` **已经**消费 `verified` / `success_rate` / `uses` / `last_used`（`note-tools.mjs:501`），所以"让统计字段参与排序"**不需要新机制**，缺的只是**文档契约**。

**改动**：

- `docs/memory/design.md` 新增 **§5.1 字段所有权**表（谁有权写哪个字段 + 数据流 + 两条守卫）。**所有权以该表为准**，模板里"不要手写"的措辞是它的面向用户副本。
- `hookPrior` 改为对每个专有字段钳制取值、并对最终结果整体钳制到 `[0,1]`。**量纲内行为不变，故既有排序不移动**；只把手改 `success_rate: 5` / `uses: -3` 这类值挡在量纲外。
- `scripts/test-memory.mjs` 新增 3 条断言（超范围成功率、负 uses、畸形值退化），**240 → 243**。

**变异验证（AGENTS.md §6 要求）**：把 `uses` 的钳制还原成旧的 `Math.min(...)`（允许负数）⇒ 断言如期报错 `neg=0 zero=0.655`（242/243）⇒ 恢复 ⇒ `git diff` 只剩本次有意改动。**验收标准是"它在该报错时确实报错"**，不是"跑了没报错"。

**重建产物**：`note-tools.mjs` 在 `EMBEDDED_SOURCES` 里 ⇒ 跑 `build-obsidian.mjs`（main.js 529488 字节），`check-bundle-freshness.mjs` 字节级通过。


## 2026-09-14（第二轮）· 用户实测两问：`note_recall` 报 schema 错、回复里的双链不能跳

用户原话：①「模型回复说 note_recall 目前返回结构不合 schema（工具侧报错），我改用 note_search/grep 走同样的路由」；②「现在 dsh 回复中的双链依旧无法跳转对应笔记」。

### ① 三个真实的工具契约缺陷（其中一个把 `note_recall` 整个打死）

dsh ≥0.1.5 会对**成功返回值**做严格校验（`validateJsonSchemaValue`），而我们的 output schema 是 `additionalProperties: false` ⇒ **多一个字段就整次失败**。查出来的三处：

| 位置 | 缺陷 | 后果 |
|---|---|---|
| `rankRecallDocuments().matches[]` | 多带 `hook` / `boundary`，被原样返回给 `note_recall` | 每次 `note_recall` 都可能报 schema 错 |
| `boundaryHitsOf(entry)` 与 `excluded` 的 map | 写成 `entry.doc.X`，而 `entry` **本身就是** `{ doc, … }` | **只要有一张卡被适用边界排除，`note_recall` 直接抛 TypeError** |
| `note_create` / `note_strategy` | `rel` 不是声明里的 `path`；`excluded` 多带 `kind`/`score`；`note_strategy` 少必填的 `title` | 调用报 schema 错 / 字段缺失 |

`entry.doc` 那条是**零覆盖分支**：记忆回归测的是打分与排名，从不读 `excluded` —— 坑 68 那族（没有用例走到的分支不算被测过）。

**修法**：在工具边界收窄返回值（管线内部保留 rich 值），补齐 `note_strategy` 的 `title`。**新增两个门禁**：`test-tool-schemas.mjs`（静态"声明了却没出现" + 用 dsh 真校验器跑 fixture + `--mutate` 变异验证）、`test-tool-shape.mjs`（**真调管线**、递归比对声明与实际，并留一条"直通值必须被判违规"的反证）。

**一条设计教训**：静态文本检查**不能**用来找"多字段"。第一版用"逗号/冒号切 token"读键，把 `path: a ?? "all"` 里的 `:` 当成键分隔符，报出 `all`/`rel`/`null` 等 **4 条假阳性**；**假阳性比不检查更糟**（它会教人忽略这个套件）。现在静态只报"缺"，"多"交给真值测试。

### ② 双链不能跳：链接服务的端口/令牌一重载就变

模型回复里的链接是 `http://127.0.0.1:<LinkServer 端口>/open?path=…&t=<令牌>`，**写进系统提示**；而提示只在 dsh 子进程启动时生成一次。原先端口 `listen(0)` 随机、令牌每次加载重新生成 ⇒ **插件一重载，此前所有回复里的链接立刻失效**（端口没人听，或令牌对不上 403）。

实测证据：把最近的 vault 会话（V3 多帧 zstd，逐帧解开 1.25 MB 文本）里的真实链接抽出来，指向 `127.0.0.1:52269`；`netstat` 显示该端口早已不存在，同一时刻**任何**回环端口上都没有 LinkServer 在听。

**修法**：端口与令牌进 `data.json`（`linkServerPort` 默认 39217 / `linkServerToken`），启动时复用；被占则回落随机端口并写一行日志。**新增门禁** `test-link-server.mjs`（12 项：固定端口、重载后端口/令牌不变、占用时回落不抛、两端点的令牌与路径穿越判定）。**旧的已生成链接仍然打不开**——要有新回复才会带上新地址，所以"把链接模板改成运行时注入"是明确的下一步。

## 2026-09-14 · 「新建会话」静默失效（preset schema 漂移）+ 卡顿随文档规模增长的实测

用户报两件事：① Obsidian 侧栏里的 dsh「新建对话按钮无法新建对话了」；② 卡顿不是一启动就有，**用久了才出现**，怀疑是"什么东西一直在堆积"。

### ① 新建会话失效：不是前端，是 preset 挂载失败（HTTP 200 + `ok:false`）

**排查路径**（值得复用）：不猜前端，直接把**真实 dsh** 跑起来、用 headless Chromium 经**插件自己的反代**打开，用 CDP 真实鼠标点那个按钮，然后把 `Runtime.consoleAPICalled` 与 `Network.getResponseBody` 都读出来。第一次运行就拿到完整错误链：

```
new session failed: SessionCreateError: session create failed: agent-preset/invalid:
  agent-presets: preset "notes-assistant" failed to mount:
  failed to apply loader entry persona (@deepseek-ai/dsh-persona): invalid config:
  - $.prefix missing required value (at prefix) (…/.agent-presets/notes-assistant/agent.cordis.yml)
```

**根因**：`dsh/preset/agent.cordis.yml` 的 persona 行的配置字段写的是 `text:`，而 `@deepseek-ai/dsh-persona` 0.1.5-rc.1 的 `Config` 是 `prefix: z.string().required()`（+ `suffix` 默认空）。字段不认识 ⇒ 校验失败 ⇒ preset 挂不掉 ⇒ 每次建会话都失败。响应体是 `{"type":"server-response","result":{"ok":false,"error":{"code":"agent-preset/invalid",…}}}`，**HTTP 是 200**，前端只 `console.warn`，所以用户侧表现为"点了没反应"。

**为什么"以前能用"**：本机 dsh 于 2026-09-10 14:02 升级到 0.1.5-rc.1，而 `bootstrapDshConfig` 对 `agent.cordis.yml` 用 `force=false`（保护用户手改），所以升级后 preset **不会自动跟上新 schema**。这是坑 70。

**修法**：仓库与已安装 preset 的 `text:` → `prefix:`（不改文案；`{{model}}`/`{{cwd}}` 仍是 prompt variable，照旧解析），重建 `main.js`。

**守卫（新门禁）**：`scripts/test-agent-preset.mjs`（零 token，需要本机 dsh 否则 SKIP）。9 项断言：仓库 preset 用 `prefix`、不含 `text`；**已安装** preset 同样；真的调 `/api/session/create` 并断言 `ok:true` 且错误里没有 `failed to mount`。
**变异验证**：把已安装 preset 改回 `text:` → **5/9 红**并打印上面那条原始错误；改回 `prefix` → **9/9 绿**。

### ② 卡顿：随"当前会话的渲染树规模"增长（同轮同 harness，`sidebar-newchat-probe.mjs`）

| 文档元素数 | 每次样式重算 | 帧 >50ms | 最差帧 | LoAF |
|---|---|---|---|---|
| 730（空会话 hero） | **1.2 ms/op** | 0–1 | 50–67 ms | 1–3 |
| 12 731（注入 3000 行占位内容） | **19.9 ms/op（16.6×）** | 52 | **533 ms** | 54 |

与 2026-09-11 真实 Obsidian 的读数（13 102 元素、410 次重算 22.76 s = **55 ms/op**）同一量级——真实的会话节点比注入的纯 div 还贵。⇒ 用户在"关掉其他程序 + 重启 Obsidian"后连续 2 小时流畅，是因为**换了新会话**（文档从 13k 节点回到几百），不是"关程序"本身；关闭其他程序只是让内存压力这个**放大器**消失，而已经变大的文档不会因此变小（所以当时"没有马上恢复"）。详见 `handoff.md` 坑 71 与 `docs/memory/sidebar-performance.md` §0.3。

### 发布 0.7.6：又一条"红得没有道理"的 npm 流水线（坑 72）

`git push origin main`（CI 双平台绿）→ `git push origin 0.7.6`。Release 一次成功（4 个资产、notes 正确取到 `## [0.7.6]` 段）。npm 那条**判红，但包其实发出去了**：`Publish (trusted publishing)` 步 **success**、日志有 `+ dsh-math-memory@0.7.6` 与 provenance 上链记录，可紧接着的 `Confirm the registry state` 在 **60 秒**内查到的还是 missing ⇒ 开了 issue #3 并 fail job。

实测 **约 60–80 秒后** registry 才出现 0.7.6（`latest` 才翻过去）。**处置 = Re-run failed jobs**（`POST /actions/runs/<id>/rerun-failed-jobs`）：第二次跑确认到版本、job 转绿、issue #3 自动关闭。**这条红不需要改任何代码**。与坑 58 的两种情形同族但方向相反：那两条讲"退出码在撒谎"，这条讲"**registry 的可见性有延迟，查早了就是假红**"。

## 2026-09 · 新守卫的第一次 CI 运行就红：换行，以及"本地全绿"是假的

用户报「npm test 好像有一个出问题了」。是 GitHub Actions 的 `CI`（run 65，我推的 `3ce0835`）：**上一次 run 64 是绿的**——因为出问题的这道门禁（`check-client-bundle.mjs`，客户端产物新鲜度）正是这 22 个提交里新加的，**它从未在 CI 上通过过**，我这一推才把它暴露出来。GitHub API 确认：`test (windows-latest)` failure、`test (ubuntu-latest)` success（含 ubuntu 的 `npm test` 步骤）。

**现象**：`committed 14456 bytes vs fresh 14445 bytes`——两个数字只差 11。

**根因：11 恰好是这个文件的换行数。** 守卫用 `readFileSync(..., 'utf8')` 读提交进仓库的产物，与一次全新构建**逐字节**比较。Windows runner 的检出带 `core.autocrlf=true`，产物到手是 **CRLF（14456 字节）**，而构建输出是 **LF（14445 字节）**，差值正好等于文件里 **11 个 LF**。注意 `git ls-files --eol` 显示 `i/lf`（blob 是 LF）——**blob 的换行不等于检出后的换行**，后者由 `core.autocrlf` 决定。ubuntu 上两侧都是 LF，所以同一次 push 两个 job 一红一绿。

**这是坑 57 的复发**：`check-bundle-freshness.mjs`（main.js）早就用 `s.replace(/\r\n/g, '\n')` 修过同一件事，注释里也写了原因；后写的守卫没照做。

**更值得记的是它为什么在我的机器上连显都不显**：本机沙箱禁止 esbuild 的**子进程**（`spawn EPERM`），守卫**如实打印了 SKIP**、只跑形状检查，然后 **exit 0**；而 `run-gates.mjs` 只按退出码判成败，于是汇总照打 **34/34**。我连续几轮把"34/34"读成"全部验证过"——**其实第 26 条什么都没比**。这与坑 68（"守卫看起来在工作"）同族，但主体不同：**守卫没撒谎，是汇总把 SKIP 抹平了**。

**修法**：比较前两侧都做 `\r\n → \n` 归一化（与 main.js 那道守卫一致）。

**变异验证（三步全部实做）**：

1. 把产物强制检出成 CRLF（注意：`git checkout -- <file>` 在内容未变时是 **no-op**，必须 `Remove-Item` 之后再检出；实测 `bytes=14456 CRLF=11`）→ **修前**的输出与 CI **逐字一致**，修后 5 项全 ok；
2. 故意追加 7 字节让产物过期 → 仍然 FAIL（`14452 vs 14445`），证明没有把守卫改成恒真；
3. 重建（`node dsh/client-panel/build-client.mjs`）→ OK。

**副产品两条**：

- `core.autocrlf=true` 会让"LF 工作区 vs LF blob"在 `git status` 里显示成 `M`，但 `git diff --quiet` 退出 0、`git hash-object -- <file>` 与 `git rev-parse HEAD:<file>` 相同（实测 `f2e2bfbc…`）⇒ 那是 stat 假象。判断"到底改了没有"要用哈希，不要用 status。
- 已记录为**坑 69**；`AGENTS.md` §4 里"若它绿，你是真的绿"那句**已就地更正**（补上"绿只等于退出码 0、门禁内部的 SKIP 不被汇总区分"）。**未做、登记为后续**：让 `run-gates.mjs` 把门禁内部的 SKIP 显示出来（需要一个 `__SKIP__` 约定），以及加 `.gitattributes` 把换行钉死——两者都属另一次改动。

**验证范围**（按 §4 的要求写清）：`node scripts/check-client-bundle.mjs` 单独跑了 4 次（CRLF 修前 / CRLF 修后 / 变异 / 恢复），另跑全量 `npm test` = **34/34**——其中该条在本机仍然 SKIP，**这正是本文的主题**。

## 2026-09 · 独立端口：哪一半是必要的，哪一半只是习惯

用户问：「就实现 dsh 其他使用与笔记使用互不干扰这一点来说，独立 3180 端口有必要吗？独立端口相比其他方案优劣如何？」本文记录**结论与依据**，全文见 [`port-and-isolation.md`](port-and-isolation.md)。**只做了研究，没有改代码。**

**结论一：独立的 authority（=独立端口）是结构必要的，不是设计偏好。** 推理链只有三步，但每一步都有硬证据：① dsh 一个进程只能挂一个 profile —— 已安装包 `@deepseek-ai/dsh/lib/bin.js` 里 `--profile <name>` 是**单值**参数，`dsh web` 只是 `--profile web` 的别名，所以"编程用的"与"笔记用的"必然是**两个进程**；② 每个进程都要对外提供 web UI ⇒ 两个监听端点；③ 端点 = (地址, 端口)，两者都绑 `127.0.0.1` ⇒ **端口必须不同**。想绕开只有两条路：换回环地址（`127.0.0.2`，可行但更怪）或让一个进程挂两个 profile（**上游不支持**）。换 hostname 没用——`localhost:3180` 与 `127.0.0.1:3180` 是**两个 origin**却不构成**两个端点**，第二个进程照样绑不上。

**结论二：3180 这个固定数字不必要——而且它自己制造了一个干扰。** 机制上没有任何地方依赖它：反代 `listen()` 后立刻用 `server.address().port` 反推 authority（`main.template.js:685-689`），兑换 cookie 时把该 authority 当 `Host` 送出去（`:715-743`）。**只要"实际绑定的端口"与"兑换时声称的 authority"是同一个值，0 号端口（OS 分配）也完全成立。** 反过来，固定默认值有一个真实代价：设置存在 **vault 内**的插件数据里（`loadData`/`saveData`，`:2640-2644`），每个 vault 各自一份、默认都是 3180；第二个 vault 的实例预检到"端口不是 down"就**直接抛错**（`:1056-1059`），`resolveAuth` 也没有回退（`:969-989`），而 Notice 的措辞是"被**其他服务**占用"——不会告诉用户那是**另一个 vault 的自己**。**这是当前唯一由端口引发的干扰。**

**结论三：端口不是"互不干扰"的主要杠杆。** 端口买到的是独立 origin 与独立生命周期；可下列干扰**一条都不受端口影响**：会话列表两侧共享（`DSH_SESSIONS_ROOT` 不是这个开关，见 `main.template.js:1081-1084` 的注释）、归档状态写在全局 `$DSH_HOME/storages/workspace.json`（`session-scope.md` §2.3，且"收窄会话列表"已被用户否决）、同一会话不能两边同开（dsh ≥0.1.5 会话写锁）、皮肤走全局 `cordis.patch.yml`、`$DSH_HOME` 本身共享。**另外记了一条未经证实的假设**：两端写 `.deepseek/memory/**` 都是就地 `writeFileSync`、没有锁（只有索引缓存用了 staging+`renameSync`），因此面板的归档/改名与笔记侧的捕获/蒸馏**理论上**可能丢更新——**按本仓库的教训，先实测再当结论**，不要从"两端都写"直接推出"会丢"。

**一个反直觉的自证**：插件里**早就**在用动态端口——给 agent 回复用的 `DSH_MATH_MEMORY_LINK_URL` 指向 `LinkServer`，它 `listen(0)`、每次启动换端口且换 token（`:267-271`、注入点 `:1074`）。它照样好用，因为那个地址是**写进 prompt** 的，不是**被人记住**的。也就是说"稳定端口"从来只是给人看的便利，不是机制的必需。

**建议（未实施）**：保留 3180 作首选，把"占用即失败"改成"占用即回退到 OS 分配"，并在状态栏/Notice 显示**实际地址**；实现时注意 `resolveAuth` 用 `proxy.port !== wanted` 判断是否需要重听，直接把 `wanted` 设为 0 会导致每 300 ms 反复重绑、每次换端口并让已兑换的 cookie 失效——需要一个"请求端口"字段。**明确不做**：同端口 + 路径路由（两种 UI 同 origin 会互相污染界面状态，且侧栏变成依赖用户的实例在跑）、另一个回环地址、复用 3080 那台。**记录在案等触发条件**：同源 iframe + `postMessage` 桥（唯一能同时消灭 SameSite 反代与端口的路子，但要改 dsh web 的客户端传输层）。

## 2026-09 · 附着到真实 Obsidian：把"侧栏卡顿"从未测量的那一半量出来

用户问「侧栏性能是不是查错了对象」。要在**真实 Obsidian** 里量这一层，先得能驱动它；而这件事本身踩了三个坑，值得完整记下来。

**方法**：给 Obsidian 开 `--remote-debugging-port=9222`（它也是 Electron，Chromium 内核，因此接受 Chromium 的调试开关），于是 `/json/list` 直接给出两个 target：宿主 `app://obsidian.md/index.html` 与 **iframe `http://127.0.0.1:3180/`**（就是侧栏里的 dsh 面板）。用与既有探针**同一套 CDP 代码**连它们即可。

**坑 1：开关"没生效"其实是单实例**。Electron 应用是单实例的——Obsidian 已经开着时，再启动一次 exe 只会把旧窗口切到前台，`--remote-debugging-port` 被丢弃。**必须先彻底退出再从终端启动**；验证办法是浏览器打开 `http://127.0.0.1:9222/json/version`。

**坑 2：被遮挡的窗口不渲染，`frames=0` 会被误读成"零掉帧"**。第一次采样两侧都报 `frames=0`、`Task=0.003 s`，看起来"极其流畅"——实际是 `document.visibilityState === 'hidden'`（窗口最小化/被完全遮挡），Chromium 停掉了渲染循环，**rAF 一次都不触发**。工具因此改为**先等 `visible` 再记录**，并在结果里报告 `visibilityEnd`。
**注意为什么既有数字仍然有效**：那些是 `--headless=new` 跑的——headless 的合成器照常运行、不被遮挡节流。**只有"附着到真实窗口"才会遇到这个节流。**

**坑 3（最贵的）：串行采样让"两侧对比"完全无效**。第一版脚本 `for (const [side, …])` 顺序执行：宿主的 60 秒窗口（T+0→T+60）跑完才开始 iframe 的（T+60→T+150）；而用户实际在 T+89 才点击。于是**宿主的窗口里一次点击都没有**，"宿主很干净"这个结论在那次运行里**根本不成立**。第二版改为 `Promise.all` **并发**采样、各自返回 `epochAtStart`，分析时按绝对时间取**共同窗口**（实测偏差 26 ms）。

**坑 4（读数，不是流程）**：ResizeObserver **在 observe 时必然回调一次**（实测 `panel=888x740 @t≈0`），那不是用户操作；把它当"用户点了宿主侧"就会误判。

**结果**（同一段 90 秒，`visibilityEnd=visible`；Obsidian 1.13.7 / Electron 32.2.5；皮肤启用）：

| 指标 | 宿主 Obsidian | iframe（dsh 面板） |
|---|---|---|
| >33ms / >50ms 帧 | **0 / 0** | 63 / 37 |
| 最差帧 / LoAF | **18 ms / 0** | **2183 ms / 37** |
| `TaskDuration` | 2.11 s（2.3%） | **35.54 s（39%）** |
| `RecalcStyleDuration`（次数） | 0.067 s（96） | **22.76 s（410）** ⇒ 55 ms/次 |

iframe 的 6 个属性翻转精确对应**三次开合**（+3.6→12.7、+18.5→26.2、+29.6→37.3 s），掉帧秒逐个落在这些区间；**最后一次开合后（+40→90 s）回到 60 fps / 17 ms / 零 LoAF**。

⇒ **卡顿 100% 在 dsh 侧**（宿主 0 掉帧）；**主成本是布局与样式重算**（22.76 s 重算 + 2.31 s 布局，而 JS 只有 2.04 s），发生在 **13 102 个元素**的文档上。此前"宿主也贵"只是**没测过**，不是测出来贵。

**固化成工具，而不是留在临时脚本里**：新增 `scripts/qa/sidebar-attach-probe.mjs`（**按需运行**，不进门禁），把方法、两条测量纪律（先等可见、两侧必须并发）与已知限制（ResizeObserver 首次回调；收起时 leaf 若被卸载则宿主侧收不到回调）都写进注释。原始帧数组不再入库——90 秒即可复现，文档里的数字就是记录。

**下一步（唯一的剩余 A/B）**：关掉插件设置里的「侧栏加载皮肤动态装饰」，用同一条命令再跑一次，以分离"皮肤脚本"与"上游布局"的贡献。

## 2026-09 · 三问：两个 changelog 是否重复、指令文件如何不干扰、侧栏性能查错了没有

### 一、`CHANGELOG.md` 与 `docs/changelog.md` **不是重复**，是两层记录

用户问「内容是不是重复、是否只留一个」。先量再答：两个文件 74.6 KB / 132.2 KB，**结构完全不相交**——根文件的二级标题全是 `## [x.y.z]`（**0** 个日期式标题），本文的二级标题全是 `## 2026-09 · <主题>`（**0** 个版本式标题）：

| | 组织方式 | 读者 | 回答的问题 |
|---|---|---|---|
| `CHANGELOG.md` | 按**版本** | 用户 / 发布 | 这个版本**改了什么** |
| `docs/changelog.md` | 按**日期主题** | 维护者 / agent | **为什么**这么改、怎么查出来的、否决了什么 |

这正是一般维护指南 §5.2 说的**两层记录**。**不能合并**：并进根文件会把发布摘要变成 200 KB 的叙事（`[0.7.5]` 刚刚才从这种状态里被拆出来）；并进本文则会让用户看不到"这个版本改了什么"。

**但重复的*风险*是真的**：同一事实被两处复述就可能长出两个数字（P2-1 就是这么发现的）。所以本轮把"分工"变成**可机检**的：`check-doc-constants.mjs` 新增三条断言——① 本文**不得**出现版本式标题（一旦出现，说明它开始重复发布说明、并把"为什么"埋进版本流水里）；② 根文件必须指向本文；③ 本文必须指向根文件。**变异验证两项**：往本文追加 `## [0.7.4]` → 失败；把根文件的指向改掉 → 失败。

**记忆系统要不要单独记录？** 不需要**第三份**：本文就是那份记录（按日期主题分节，内容仍以记忆系统为主，因为仓库主体就是它）；记忆系统的**规格**另有 `docs/memory/design.md` 等。**什么时候才该再分**：当某子系统的历史对"改这个仓库"不再有普遍参考价值时——那时按同一判据（读者是谁）分出去，不要预先分。

### 二、把「会被 harness 自动注入的文件」当成一类风险来守

用户的观察准确：这类文件"有点多"。实测全仓只有**两个**自动发现名的文件（根 `AGENTS.md`、合成基准 vault 里的 `AGENTS.md`），但**两个都真的注入过**：

- `dsh/templates/AGENTS.md`（给用户 vault 的教学协议）——已改名 `vault-AGENTS.md`，安装名由模板清单映射（坑 60）。
- `scripts/qa/benchmark-vault/AGENTS.md`（合成基准 vault 的协议）——**本会话又一次被注入**：只要碰那个目录，harness 就把它的全文当"本仓库指令"发给我。已改名 `vault-AGENTS.md`，**harness 随即报告 `Instructions removed: …`**——这是修复生效的直接证据。

**为什么不能只靠"记得别打开它"**：注入按**名字与位置**触发，与"谁打算读它"无关；而"写给别人的文档"恰恰最容易被放进这些名字。

**修法三层**：
1. **改名/移位**，消费方按清单映射（源码一个名字、安装另一个名字）。
2. **加守卫** `check-agent-instructions.mjs`（第 34 个门禁）：自动发现的名字列成清单，除仓库根 `AGENTS.md` 外一律拒绝，且**"一个都没找到"也算失败**（遍历一坏就变成静默通过）。变异验证：fixture 里放回 `AGENTS.md`、根放一个 `CLAUDE.md` → 各报出路径与原因。
3. **配套的行为一致性**：改 fixture 的文件名会改变**检索语料**——`classifyVaultDoc` 原本只跳过 `AGENTS.md`，改名后 `vault-AGENTS.md` 会**进入语料**。已把两个名字都跳过（模板源名本来也可能出现在用户 vault 里），实测合成探针仍 **8/8**。**顺序也验证过**：先只改名、不改分类器，探针仍 8/8（说明这条 ground truth 不敏感），但语料确实变了——所以该修还是修，只是不能拿"探针全绿"当作"没影响"。

### 三、侧栏性能：方向**大体正确**，但有一个从未测量的半边

用户怀疑"查错了对象"——他指的是 **Obsidian 内 dsh 插件里 dsh 的侧栏**，不是 Obsidian 自己的侧栏。核对结论：

- **探针测的确实是 dsh 的侧栏**（`sidebar-performance.md` §4：headless Chromium + CDP，真实鼠标事件点的是**dsh 自己**的「收起/展开侧边栏」按钮），所以**方向没跑偏**。
- **但文档把两个"侧栏"混用了**，读者无法判断每条证据属于哪一侧；而且——
- **Obsidian 侧栏面板那一侧从未被测过**：探针跑在**独立浏览器页**里，看不到也点不到 Obsidian 的 Electron 界面。原因 3/4（iframe 与宿主隔离、收起时挂起）属于**推理后处置**，不是测量结论；原因 8 只排除了"宿主空闲 CPU"，不等于"面板开合时的宿主渲染成本已测"。

**处置**（文档层，不改结论）：§0.1 新增术语表与**证据归属**（1/2/5/6/9/10/11 属于 dsh 侧栏；3/4 属于 Obsidian 侧；8 只排除空闲 CPU）；§6 新增 **Obsidian 侧的量法**——给 Obsidian 开 `--remote-debugging-port`（它也是 Electron），**同一套 CDP 代码换 target**，既能量真正的面板展开/收起，也能读到 iframe 内部；§9 第 5 项登记为"下次接着做"，并注明**在量到之前不要声称"侧栏卡顿已定位"覆盖了 Obsidian 侧**。

## 2026-09 · 三份文档移位：第二次应用「目录即接口」

用户判断三份文档的位置与其角色不符，逐一移位。**移位不是"移动文件"，而是"改一批引用 + 加一条守卫"**——路径和文件名一样是接口，而失效的路径**不会报错**，只会让人点空。

| 从 | 到 | 为什么 |
|---|---|---|
| `REFACTOR-PLAN.md`（仓库根） | **`docs/archive/REFACTOR-PLAN.md`** | 已退役的规划稿占着根目录——根目录是**入口文档**（README / ARCHITECTURE / CHANGELOG / AGENTS）的地盘，归档件不该混在里面 |
| `推文-0.7.1.md`（仓库根） | **`docs/promotion/推文-0.7.1.md`** | 发布宣传稿，同属归档而非入口；给它一个专门的存档目录 |
| `docs/memory/changelog.md` | **`docs/changelog.md`** | 它**事实上已经是整个仓库的变更账本**（打包/发布/皮肤/面板都记在里面），却放在记忆子系统下 |

**第三份为什么不是仓库根**：用户本来倾向于放根目录，但根目录已有 `CHANGELOG.md`——在 Windows/macOS 的**大小写不敏感**文件系统上，`changelog.md` 与 `CHANGELOG.md` 是同一个文件名，git 与检出都会坏。所以落到 `docs/` 顶层，与上一轮刚提升的 `docs/handoff.md` 并列：两个「仓库级维护文档」现在在同一层。

**执行要点（都是可复用的）**：
- **逐类替换，不用一条正则通吃**：引用分「仓库根相对路径」「从 `docs/` 写的相对路径」「从 `docs/memory/` 写的相对链接」三种形态；还要区分**链接目标**（必须改）与**散文里提到文件名**（不必改）。
- **文档自己的出链最容易漏**：`docs/memory/changelog.md` 上移一层后，它原来的 `../handoff.md`、`../literature.md` 会指到仓库根去——单独检查它内部的全部相对链接。
- **踩到一个真错误**：第一遍改引用时用了 `String.replace(字符串, …)`，它**只替换每处文件的第一处匹配**（要 `replaceAll` 或用带 `g` 的正则）。症状很隐蔽：`AGENTS.md` 的表格里**文字标签更新了、链接目标没更新**——看起来像改好了。是残留检查把 15 处旧路径揪出来的。
- **`docs/memory/README.md` 的索引行**同步更新为「仓库级变更账本（2026-09-11 提升）」；`ARCHITECTURE.md` 里"记忆系统细账"的说法也改成"仓库级细账"。
- **守卫**：`check-rename.mjs` 第三条规则从"一个旧路径"扩成**一张表**（`docs/memory/handoff.md`、`docs/memory/changelog.md`、以及 `](REFACTOR-PLAN.md)` 这种裸链接形态），每条都给出新位置与理由。**根目录两份的裸文件名不设规则**：文件名本身仍是引用一个文件的正确方式，而 `推文-*.md` 被 `.gitignore:23` 忽略（是维护者本地的宣传稿，**刻意不入库**）——给一个"在新克隆里本来就不存在"的文件加路径守卫只会制造误报。

**顺带核实的一件事**：`推文-0.7.1.md` **不在版本控制里**，所以 `git mv` 报 `not under version control`——这不是缺陷。`.gitignore` 的 `推文-*.md` 规则在任何目录层级都命中，移动后依然命中；三份文档里对它只有**散文引用、没有 markdown 链接**（已实测：0 处链接），所以新克隆里不会出现死链。移动它只是整理了工作副本，**跟踪状态不变**。

## 2026-09 · 「守卫看起来在工作」：读了一个从未赋值的变量 / 前置条件永远不成立

第八轮（同日）：审查 P3 里两条"守卫看起来在工作、实际条件失效"的实例（与 P1-7 同类）。它们值得单独成节，因为**这类缺陷不会被任何门禁抓到**——它本身就是门禁。

- **① `check-embedded-loader.mjs` 的 `fnAt` 从未被赋值**。`loaderCall()` 明明算出了偏移 `at`，却写成 `return { params, args, fnAt }` —— 返回的是**模块级那个还没赋值的 `let fnAt`**。后果不是崩溃，而是**悄悄地锚错位置**：`String.prototype.lastIndexOf(search, undefined)` 按规范等价于 `position = +∞`，也就是**从模板末尾往回搜**，于是守卫永远取到**最后一个** `\nreturn { `，而不是注释里写的"最近的前一个 allowlist"。**它今天是对的，纯属运气**：memory-admin 的 loader 恰好排在最后；再加一个 loader，它就会去校验**别的名单**并照样打印 OK。
  - **修法**：`fnAt: at`。同时把提取函数**参数化**（`loaderAllowlist(fnAt, text = template)`、`loaderCall(text = template)`），这样自测才能在**合成模板**上跑同一份提取逻辑。
  - **自测**：往合成模板**末尾再接一个 loader**（自带一个 only-in-synthetic 的 allowlist），断言提取到的仍是 memory-admin 的名单（含 `probeService`、不含合成名）。失败信息直接点根因：`loaderCall() returned a non-integer fnAt (undefined) — … (the fnAt bug is back)`。
  - **变异验证**：把 `fnAt: at` 改回 `fnAt` → 自测立刻失败（这是"证明守卫会失败"的又一次实践）。
  - **顺带修好一处被我改坏的注释**：本会话早前给这个守卫加 hook-frontmatter 检查时，误删了自测注释的第一行（"The extraction above must actually be load-bearing: if the template drops a"），句子从半截开始。已补回。
- **② `test-installer.mjs` 的"vault cache removed"恒真**。断言 `!existsSync(vault/.deepseek/cache)`，可**安装器从不创建**该目录、夹具里也没有 ⇒ 这条断言删掉或注释掉都没人会发现。它是一条**装饰**。
  - **修法不是删断言，而是让前置条件成立**：夹具先造出真实 vault 跑过插件后才会有的 `.deepseek/cache/captured-sessions.json`，再断言 `--purge` 把它删掉。修完立刻证明该行为**确实实现了**（安装器日志打出 `[remove] …\.deepseek\cache`）——反过来说，这条断言过去既没保护代码，也没保护"`--purge` 会清缓存"这个**文档承诺**。
- **两条判据（写完任何断言/守卫都问）**：① 「**它读到的东西真的被赋过值吗？**」——`fnAt` 这种"用了但没赋值"的变量不会报错，只会静默改变搜索范围；② 「**让它失败的那个输入真的可能出现吗？**」——前置条件不存在时，断言测的是"什么都没有"。两句都答不上来，这条断言就是装饰。已写进 §4 陷阱 68。
- **同族坑**：44（写完就当成功）、56（守卫把"没跑起来"当失败）、67（grep 跳过隐藏目录）。共同点都是**验证动作本身失效，而输出仍然是"通过"**。


## 2026-09 · 呈现层第一次被测：找到接缝，而不是搬来 Obsidian

第七轮（同日）：P1-3。审查的原话是"最大、也是用户真正安装的文件（`main.js` 呈现层）零自动化测试"。

- **先找接缝，再谈测试**。`main.template.js` 有 2959 行、8 个 class、依赖 Obsidian API 与 DOM——直接"给它写测试"会变成造一个假 Obsidian，测的是假件而不是产品。查过之后发现 `MemoryView` 恰好把**决策**留在四个**纯**方法里：`layerEntries`（state → 层列表）、`pendingItems`（audit → 待处理项与计数）、`cardMeta`（card → 一行元信息）、`trendText`（card → 趋势串）。**DOM 调用全在它们的调用方**（`pendingBlock`/`cardRow`/`memoRow`）。所以可以完全不碰 Obsidian 就把"显示什么、什么顺序、什么时候不显示"测掉。
- **方法：从源码文本里提取，而不是复制一份**。`scripts/test-panel-present.mjs` 读 `main.template.js`，按两空格缩进切出方法体、按花括号平衡切出常量，再 `new Function(..., 'daysSinceText', ...)` 求值——`daysSinceText` 注入的是 `memory-admin.mjs` 的**真实实现**（正是模板里 `const daysSinceText = MEMORY_ADMIN.daysSinceText` 所别名的那一个），所以连**接线**一起测了。
  - **关键设计：接缝挪走要报错**。若 `cardMeta` 改名或挪窝，提取阶段直接抛 `the presentation seam moved; update this test`。**一个悄悄停止测试的测试比没有测试更糟**——这也是本轮变异验证的第二项。
  - 第二处一致性的保险：切出来的方法体做一次花括号平衡检查，不平衡即报错（防止格式变化导致"测了半个方法"）。
- **测试当场抓到一个真实缺陷**：那六个可选字段用 `!== ''` 守卫，`undefined` 会漏过去，残缺卡片渲染成 `❓ · 从未用过 · 上次 undefined`。数据层目前总给字符串，所以它一直是**潜伏**的——而这正是呈现层该有的那种 bug（"其他都对，就是显示了不该显示的东西"）。已改成 `typeof === 'string' && !== ''`，并补一条"残缺卡片不得出现 `undefined`"的断言。
- **覆盖的是"可以错而其他都对"的部分**：五层渲染与字段缺失降级、无 `layers` 时回退 records+templates、「⚠️ 待处理」的计数规则（`decisions.total` 更大时胜出 / **过期的更小 total 不得隐藏已列出的行** / sections 缺失时整块不显示）、元信息分段与顺序（无 hook 块也必须有徽标、`harmed: 0` 不显示倒忙段）、趋势显示条件（<2 点、全 0、只取最后 5 点、非对象项忽略）。20 项。
- **没测什么，写清**：DOM 调用（`createDiv`/`createEl`）、Obsidian API、`daysSinceText` 的日期算术（后者属 `memory-admin.mjs`，记忆套件已覆盖）。**边界写明白，比多测几条更重要**——否则下一个人会以为"呈现层全测了"。
- **变异验证两项**：把待处理计数改成"declared 无条件胜出" → 精确失败（`total=1`，正是要防的"过期小数藏掉已列出的行"）；把 `cardMeta` 改名 → 提取阶段报错。


## 2026-09 · 散文里的数字要有出处；以及一次「没读原文就下结论」的自我更正

第六轮（同日）：P2-1 + P2-11 + **P2-2 的补做**。

- **P2-1「同一事实五个数字」——数字要从代码取**：① README 中英写「四个 / four note tools」，而 `note-tools.mjs` 实际注册 **5** 个（我第一次 grep 只看到 4 个，因为**命中了结果上限**；`note_strategy` 在第 1429 行——**"grep 没看到"不等于"不存在"**，凡是要下计数结论都得用能穷举的手段）；② `design.md` 写捕获策略「默认 ask/ask/ask」，而 `DEFAULT_CAPTURE_POLICY` 是 `structure: auto`（**文档漏掉了后来长出来的第四个档位**，与坑 42「设计迭代忘记适配」同族）；③ 论文数被写出 **14/15/19/20** 四个版本 → 不再各处复述，**收敛到单一来源 `docs/literature.md`**（现 20 篇，与 `.raw` 的 20 个目录一致），其余地方改成指向它、历史数字标「当时」；④ `sessionCapture` 默认关的**版本**两说并存——用 `git log -S` 定位：功能由 `cc177da`（2026-08-30）引入（0.7.3），改动落在 `75422f6`，而那个提交**把 0.7.4 与 0.7.5 打成一件事**、且 **0.7.2–0.7.4 从未打 tag**（`git tag` 只有 0.6.x/0.7.0/0.7.1/0.7.5）⇒ 无法用 tag 复核。**采信发布当时写下的 0.7.4 条目**，把两处「0.7.5 起」改掉，并在记录里写明判据是"发布时写下的那一份"而不是"少数服从多数"。
- **加守卫：把语义常量锚到代码**（`check-doc-constants.mjs`，第 32 个门禁）。`check-doc-consistency` 只锚测试套件的断言数，审查的建议是把「工具数」「论文数」这类**散文常量**也锚上——它们会静默漂移而读者无从核对。两条设计要点：① `.raw` 是 gitignore 的语料，缺失时**声明 SKIP**，不静默通过；② **措辞变了导致解析不到锚点也算失败**，否则锚点会腐烂成装饰（这条比"数字对不对"更重要）。变异验证三项：README 改回 four、`design.md` 改七个、`literature.md` 改 21 篇 → 各报精确差异。
- **P2-11「验收声明超出证据」**：`benchmark.md` 与 `handoff.md` 写真实 token E2E「8/8 通过」，而唯一一份完整运行的 baseline 是 **7/8**，另外两份是**单用例重跑**的 1/1——**把一次子集重跑和一次完整运行拼成了一个总数**。改为证据支持的说法，并点明 `baseline.json` **只写不读**（所以 `testing.md` 的"CI 可比对"是目标而非现状）。**没有删掉已提交的证据**：`baseline.json` 的去留（消费它做阈值 vs 移出 git）登记成 §7 的工作项——**删证据比留着一个待决问题更糟**。
- **★ 自我更正：第五轮我把 P2-2 打错了勾。** 当时我按**条目名**推断"发布物里残留维护者本机路径"指的是 gitignore 的 `deploy-local.mjs`，查证"当前树上不可达"后就记为 ✅——**但我没有回去读报告原文**。报告 P2-2 的证据其实是**用户可见文档里的示例 vault 路径**（`README.md:66` / `README.zh.md:64` / `ARCHITECTURE.md:23` / `docs/installation.md:124` 都写着 `D:\Obsidian笔记数据库`，而 npm README 是包主页、读者是陌生人）。**我修了一个相邻但不相同的问题，还打了勾**——这正是 P2-11 描述的那种失败模式，只是这次犯错的是我自己。第六轮按原文修复，并把它写进台账的显眼位置。
  - 更值得记的是**守卫为什么没抓到**：`check-release-paths.mjs` 只认英文目录名（`Users`/`Documents`/…），于是 `D:\Obsidian笔记数据库` 一路通过。现在增加「**具体的盘符路径**」规则：`X:\` 之后紧跟占位符标记（`<` `$` `%` `*` `…`）才放行，其余按真实路径处理——**`D:` 不在任何名单里，它也不需要**。教训：**白名单式的检测器只能抓到你想得到的东西；要么改成"默认可疑 + 显式豁免"，要么承认它有盲区。**
  - **流程教训（最重要的一条）**：审查报告是**清单**，不是**标题集合**。给每一条打勾之前，先回去读那一条的**证据段**——标题常常比正文宽或窄，凭标题推断范围就会像这次一样"修错了东西还自认为完成"。


## 2026-09 · 发布面：先证伪报告的结论，再把"可达性"钉住

第五轮（同日）：P2-2。报告写的是"发布物里残留维护者本机路径"。**先查它到底可不可达**，再决定修什么：

- npm 包只发 `dsh/` + `README*` + `LICENSE`（`package.json` 的 `files`），**不含 `scripts/`**；
- GitHub Release 只附 `main.js` / `manifest.json` / `styles.css`；
- 全仓唯一硬编码本机路径是 `scripts/deploy-local.mjs` 的 `C:/Users/<name>/.dsh`，而它**被 gitignore，且落在两个发布面之外**。

⇒ **报告描述的泄漏在当前树上不可达。** 这一条以后会反复出现：审计在**某个 HEAD** 上写结论，而"不可达"往往靠的是**别处的清单恰好没变**。所以正确的收尾既不是"照报告去删文件"，也不是"确认没事就关掉"，而是：

- **把可达性所依赖的清单本身钉住**：`scripts/check-release-paths.mjs` 把 `package.json` 的 `files` **pin 成显式清单**——改它必须改守卫并写下理由（与 `check-engine-sync.mjs` 钉共享符号清单同一手法）；并显式拒绝 `scripts/`（那里有机器特定文件）。
- **加扫描**：对实际发布面（`files` ∪ Obsidian 三件）扫**本机标识**（`os.homedir()`、登录名作为**路径段**）与通用绝对路径。只 pin 不扫，会漏掉"合法发布但内含路径"；只扫不 pin，会漏掉"还没发布但将被发布"的文件。
- **变异验证三项**：把 `scripts/` 加进 `files`、给某发布文件塞通用绝对路径、塞**本机真实 home** → 各触发一条。**注意第一次做这个验证时我改错了锚点**（`package.json` 是缩进多行格式，我按紧凑格式去 replace）→ 什么都没改，守卫当然通过 ⇒ **"没报错"被当成了"验证通过"**。改用 JSON 解析后写入才真正触发。**这条要记住：变异验证失败的第一步是确认变异真的发生了。**
- **顺带清掉一个误报源**：`main.template.js` 里有一句注释示例 `(e.g. E:\software\deepseek-harness)`。它不是泄漏（是举例），但**读起来像真路径**，会让每个审阅者重查一次、也让守卫的误报更难判断。零价值的例子不该长得像事实，改成中性写法。

## 2026-09 · 半途改名的收尾：两侧各读各的名字，等于把"偏好顺序"变成隐式契约

第五轮（同日）。上一轮把"反馈 token 改名只做一半"登记成缺口，这轮修掉：

- **症状**：preset 读 `新 ?? 旧`，面板**只读旧名**。于是无论插件注入哪个名字，**总有一侧看不见它**——插件注入新名则面板拒掉自己的 token，注入旧名则 preset 侧的新名分支永远走不到。
- **修法**：两侧读**同一对、同一顺序**（新名优先），并且 **Obsidian 插件同时注入两个名字**。为什么两个都注入而不是只发新名？因为 **Obsidian 插件与 npm 包可以分别升级**——只发新名会打断所有旧消费者，只发旧名则让改名永远完不成。双注入 + 两侧同序，使"顺序"在线上不再重要。
- **回归 3 项**（`test-panel-routes.mjs` §4b）：新名单独生效、只设新名时被强制（无 token → 403）、**两个都设时新名优先**。**变异验证**：把面板改回只读旧名 → 2 项失败并报 `{"newName":403,"oldName":200}`——**偏好顺序被反转，正是要防的那个形态**，诊断信息直接把它印出来。
- **老实记一笔**：3 项里有 1 项（"新名单独被接受"）在旧代码下**也通过**（因为旧代码此时没配置任何 token，请求本来就放行），所以它**不承重**；承重的是另外两项。**验收时要分清哪条断言真的能失败**，否则"全绿"会掺水。
- **教训**：别名/改名要一次改完**所有读取点**，并让写入方同时提供新旧两个名字；只改一半时，**偏好顺序**就成了只有运行时才知道的隐式契约——而它没有任何测试或文档在守。

## 2026-09 · 环境变量收进一份参考，并让守卫**双向**核对

第四轮（同日）：P2-8。审查报告的措辞是"10 个环境变量没有单一参考文档，含别名对与一个死开关"。**先数清楚再说**：写了一个脚本遍历文件系统、用 `process\.env\.([A-Za-z_]\w*)` 提取，结果是 **11 个 `DSH_*` 真有读取方**（分布在 9 个文件）+ 4 个平台/开发变量——**报告的数字本身就偏了一位**，而"从代码里提取"比争论数字便宜。

- **为什么需要这份文档**：这些变量此前只活在代码里。维护者要回答三件事只能靠 grep，而 grep 只回答你已经想到要问的问题：① 这个变量干嘛的？② 新旧名哪个优先？③ 能不能删？
- **三对别名的规则写成了纪律**：`DSH_WORKSPACE_ROOT` ↔ `DSH_OBSIDIAN_VAULT`、`DSH_MATH_MEMORY_LINK_URL` ↔ `DSH_OBSIDIAN_LINK_URL`、`DSH_MATH_MEMORY_FEEDBACK_TOKEN` ↔ `DSH_OBSIDIAN_FEEDBACK_TOKEN`，一律"**新名优先、旧名回退**"。这条不是描述而是**警告**：这个顺序**被写反过**——两个 QA 探针曾写成旧名优先，于是在"给产品设了新名"的机器上，探针在给**另一个 vault** 打分（P1-8）。**新增读取点时照抄现有写法，不要自己重排。**
- **死开关的正确处置不是删，是记账**：`DSH_MATH_MEMORY_ENABLED` 被 `docs/archive/REFACTOR-PLAN.md` 描述成"进程级最后兜底开关"，全仓**零读取方**。删掉那句描述的代价大于收益（那是历史档案，已就地加更正）；真正的风险是**下一个人实现它并以为早就生效**。所以它单列一节，写明"设了没用""真要生效的总开关在哪"，并让守卫在它第一次被读取时**失败**。
- **守卫是双向的**（这是本轮最值得复用的部分）：
  1. 代码里读了、文档没写 → 失败；
  2. 文档写了、代码没读 → 失败（**反向腐烂**：清单会变成"曾经存在过的东西"的墓地）；
  3. **标成死开关却又被读 → 失败**——把"实现死开关"这件未来可能发生的事，变成一次**必须同时改文档**的动作。
  三条都做了**变异验证**（删一行文档 / 加一行幽灵变量 / 真去实现那个开关，各触发一条，随后全部还原）。
- **两个自己踩到的细节**：① 守卫最初**把自己的头注释判定成一次读取**——注释里写了模式 `process.env.X`，于是它要求文档里有一行 `X`。修法与 `check-rename.mjs` 一致：**显式跳过自己**。② 新文档里为了说明"另一个守卫禁止旧产品名"，把那个**字面量**写进了表格 → `check-rename` 立刻失败。修法不是给守卫加豁免，而是**改文档措辞**（"旧产品名（字面量由该守卫持有）"）。**两个守卫互相咬合、并在真实改动上立刻生效**，这比它们各自单独通过更能说明问题。
- **顺带查出一处真实缺口（未修，已登记 §7）**：反馈 token 的改名只做了一半——preset 侧读 `新 ?? 旧`，而 `math-memory-panel.mjs` 的校验**只读旧名**，所以插件现在必须注入旧名。这条以前没人能一眼看出来，正是因为变量散在代码里。

## 2026-09 · 文档漂移排查：`dsh web ui` → `dsh web`，以及「历史档案」与「当下声明」的分界

用户指出：产品已更名，但 README 里仍写 `dsh web ui`，并要求顺带查一遍**其他可能的漂移**。先取**事实**再改：读本机 `~/.dsh/profiles/web/package.json`，得到权威现状——聚合包是 **`@linxin666/dsh-web-all`**（`dsh.profile.bundles` 里与 `@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app` 并列），子包为 `dsh-client-ui-*`；`dsh-web-ui-all` 是 **0.3.20 之前的已退役名字**。**先读真实安装，而不是照着旧文档猜**——这正是"消费真实值"那条纪律。

- **产品名与家族名分开处理**：产品一律写 `dsh web`；插件家族**不写口头的家族名**，改称「`@linxin666/dsh-web-all` 聚合的那一族 UI 插件」。理由是**可核对性**：包名能在 `package.json` / npm 上验证，家族名只能靠记忆，而它已经错过一次。
- **区分「当下的声明」与「历史的记录」**（这是 §5 文档腐烂类型学的又一次实战）：
  - **改**：README 中英、ARCHITECTURE、`handoff.md` 入口表、`testing.md` 小节标题、`design.md`、`control-panel.md` 方案表、vault 模板 `config.md`、插件与 profile 的代码注释——它们都在描述**现在**。
  - **不改**：已发布的 CHANGELOG 段落、日期化审计（`maintainability-review-*`、`project-assessment-*`）、已退役的 `docs/archive/REFACTOR-PLAN.md`、`docs/dsh-0.1.5-adaptation.md`（它记录的**就是**这次改名）、`docs/dsh-panel-research.md`（2026-08 快照）、`docs/changelog.md` 自身的历史条目。
  - **折中**：快照类文档（`dsh-panel-research.md`）**不动正文**，在开头加**日期化更正块**并指向权威依据——正文是"当时的证据"，改写它会毁掉证据价值。
- **顺带查出三类真实漂移**（都是"当下的声明"，所以都改）：
  1. `docs/archive/REFACTOR-PLAN.md` 横幅称「Phase 4（web ui 适配）未做」——**半对半错**：面板后来换形态交付了（独立客户端包 + 官方 `settings.section` + 宿主路由），未做的只是**自挂右侧 DOM 列**那种形态。按事实改写，而不是简单反转结论；同处「15 个模板」改为**不写数字**（实际 19，且真值属于 `templates-manifest.json`）。
  2. `docs/dsh-0.1.5-adaptation.md` 状态停在「计划已定，实施中」，而三条适配与 §7 的两个待决问题都已落地/已决定 → 改为**已实施**并列结论。
  3. `docs/memory/obelisk-comparison.md` 仍引用 `pathIsInside`——P2-6 已把它改名成 `pathInside`。**这是"改名之后靠 grep 补文档"漏掉的一处**，也说明改名必须配守卫。
- **加了守卫而不是只改文本**：`check-rename.mjs` 增加第二条规则，活文件里再出现 `dsh web ui` / `dsh-web-ui` 即失败（**排除**真实退役包名 `dsh-web-ui-all`）；历史档案必须在守卫里以「**路径 + 理由**」白名单豁免。**要改历史记录，得先写下理由**——这条设计让"不改历史"从习惯变成需要显式决定的事。变异验证：把 README 那行改回去 → 立刻报出 `README.md:9`。
- **两个新坑**：
  - **坑 66**：脚本按行拼接 CRLF 文件时 `split("\n")` + `join("\r\n")` 会产生 `\r\r\n`，而且门禁照过、只有**行号会整体偏移**（.NET `ReadLine` 把多余的 `\r` 当换行）。
  - **坑 67**：**`grep` 会跳过点目录**——本轮 grep 报 28 处，而遍历文件系统的守卫多报出一处 `scripts/qa/benchmark-vault/.deepseek/config.md`（`.deepseek/` 是隐藏目录，但该文件**是 git 跟踪的**）。结论：**要声称"全仓没有 X"，必须用自己遍历文件系统的守卫**；grep 只用于定位，不用于证明不存在。
- **刻意不改的一处（记在 `handoff.md` §7）**：`scripts/qa/benchmark-vault/` 是**冻结的基准语料**（整座合成 vault，含"试做型 0.6.x"这类刻意的旧状态）。改它的文字会改变基准测的东西，所以守卫按**目录前缀**豁免它，并写明"要靠一次有意的刷新 + 新 baseline 来更新，不能顺手改"。这是"明确记录刻意没改的东西"那条纪律的实例。

## 2026-09 · 重编 `CHANGELOG.md` 的 `[0.7.5]` 节：把「做过什么」从这里移出去

用户判定：**已发布的 `[0.7.5]` 节写混了**——排查过程、前后反复（"第一轮修的不是真因，第二轮才修对"）、实测数字、外部论文的采纳/不采纳论证，全都和"修了什么"混在一起；而且各轮各自记了一遍回归计数（`200 → 207`、`165 → 207`、`138 → 155`、`118 → 138`），同一份文档里互相矛盾，读者无法判断哪个是最终值。

- **两份记录的职责被重新划清**（其实 §5 记录纪律早就写好了，是执行时没守住）：
  - `CHANGELOG.md` = **面向用户的版本变更**：修了什么 / 改了什么 / 加了什么，一条一件，可扫读；
  - `docs/changelog.md`（本文件）= **面向维护者的细账**：为什么这么改、排查过程、实测数字、被否决的方案。
- **重编前先确认"移出去的东西确实在别处"**：本文件里 0.7.5 时期的对应小节都在（侧栏卡顿排查 + GraphMemix 决策、外部设计吸纳 5 机制、设计迭代专项审计、面板第二轮打磨、体检报告与呈现重做、探针改调真管线、侧栏 401 真根因、安全修复、V3 适配、会话扫描不再全量解码、首次推 tag 暴露的三个流水线缺陷）。所以 `CHANGELOG` 里那些叙述是**重复**，不是唯一副本——**这一步没做就删，等于真的删信息**。
- **`[0.7.5]` 已发布，所以不能悄悄改**：节首加了一行「本节于 2026-09-11 重编 … 版本内容本身未变，只是换了记录层次」，并指向本文件。改的是**记录层次**，不是版本内容。
- **删掉的具体是**：用户原话引用、"第 N 轮修的不是真因"式叙事、A/B 实验数字表、论文分析与"实现了/测过了/不采纳"决策（后者属于 `retrieval-v3.md` §7 与本文件的决策记录）、以及全部跨轮回归计数。**留下的是**：每条修复的现象 + 机制 + 现状一行，安全项标 `（安全）`，新增的脚本/文档进 `Added`。
- **结果**：`[0.7.5]` 从 118 行降到 72 行，结构从「Fixed / Changed / Changed」变成「Fixed / Changed / Added」，并用脚本核对了 30 个特征关键词全部仍在（确认没有误删条目）。
- **顺带记一条操作坑（坑 66）**：用脚本按行拼接 CRLF 文件时，`split("\n")` 会把 `\r` 留在每行末尾，再 `join("\r\n")` 就产生 `\r\r\n`。这种文件**看起来正常**、门禁也照过（守卫按 `\r?\n` 切分），但 .NET 的 `ReadLine` 会把多出来的 `\r` 当成一次换行，于是**所有行号偏移**——排查时一度以为拼接错位。

## 2026-09 · 可维护性审查落地：把「agent 能不能长期维护」变成可守卫的东西

审查报告 `docs/maintainability-review-2026-09-11.md`，台账 `docs/maintainability-fixes-2026-09-11.md`。**版本仍是 0.7.5，未发版**（发版动作留给维护者）。通用经验另见 `docs/agent-repo-maintenance.md`。

**诊断**：这个仓库对**人类**维护者约 8/10（CI 双平台、五处版本门禁、`main.js` 字节级重建门禁、232 项零 token 回归、模板清单完整性门禁都在），但对 **agent** 约 4/10。缺的不是纪律，而是三样东西：**给 agent 的入口**、**可信的验证信号**、**唯一的一份实现**。下面按这三条记录落地理由。

### 一、验证信号不可信（P0-2）——本轮最重要的一件

**现象**：本机 `npm test` 必红，且**红得和真回归一模一样**。

- `test-panel-auth.mjs` 用 `stdio: ['ignore','pipe','pipe']` spawn dsh。在禁止子进程管道 stdio 的环境里子进程**根本没起来**（`spawn EPERM`）。它排在第 5 位，`&&` 链由此断开，**其后 16 条命令一次都没跑**——"npm test 失败"因此不携带任何关于其余门禁的信息。
- 更隐蔽的第二层：`check-doc-consistency.mjs` 真跑各套件并解析 `__CHECKS__`，拿不到输出就把计数读成 **0**，于是报出 **18 条「文档漂移：文档写 232、实际 0」**。文档全是对的——**而 agent 最自然的反应就是照着去"修"正确的文档**，这才是真正的损失。
- 第三层：`__CHECKS__` 的分母是**手写常量**（proxy 写 31、实际 32；auth 写 7、实际 8）。于是"全绿"是**算术**，不是覆盖证据；而文档锚点盯着这些自报数，把错数字抄进了 5 处文档。

**修法**（关键实验：`pipe → error EPERM, stdout=undefined`；**fd 重定向 → status 0 且输出完整**）：

1. `scripts/run-node.mjs`：子进程 stdio 指向**真实文件描述符**（不是管道）。两种环境都能跑，照旧捕获输出；stdout/stderr 合流到一个文件，保留发生顺序。
2. `scripts/run-gates.mjs`：`npm test` 不再用 `&&`，改为**跑完全部门禁再汇总**，逐条报告状态 + 套件自报计数，失败时附该门禁输出的末尾；"子进程没起来"单独标为**环境结果**。
3. `check-doc-consistency.mjs` 改**三态**：真计数 / 声明的 SKIP / **套件跑不起来**（报 SKIP，锚点不比较）——绝不再把"没跑"当成"文档错了"。
4. `check()` 内部计数，套件末尾打印真实值；文档同步为 44 路由 / 32 反代 / 8 握手。
5. `test-panel-auth.mjs` 在环境不允许子进程写自身状态（实测：dsh 子进程写 `~/.dsh/profiles/notes-assistant/cordis.yml` 被拒）时**声明 SKIP 并说明路径**，而不是断言一个从未存在的进程。

**结果**：本机 `npm test` **27/27 全绿**（原为 2 处红 + 静默跳过 16 条）。

### 二、入口错位（P0-1）

仓库根**没有** `AGENTS.md`，唯一的 `AGENTS.md` 是 `dsh/templates/AGENTS.md`——那是**安装进用户 vault 的教学协议**。agent harness 只要在仓库里读到它，就把它当作**本仓库的指令**自动注入（实测约 200 行"你是本 vault 的数学学习伙伴"，其中含"永不申请权限升级"这类与仓库维护冲突的硬约束）。**冷启动 agent 拿到的是教学纪律，不是"这是什么仓库、改哪里、怎么验证"。**

修法（两半都要）：

1. 仓库根新增 `AGENTS.md`：两个产物与数据流、文件地图、五条铁律、验证纪律（**受限环境的红不是回归**）、记录纪律、已知陷阱。
2. `dsh/templates/AGENTS.md` → **`dsh/templates/vault-AGENTS.md`**：安装后的名字仍由 `templates-manifest.json` 映射为 `AGENTS.md`，但**源文件不再占用会被自动发现的文件名**。三条安装路径都按 `source → target` 遍历，所以只需改清单（+ `test-installer.mjs` 的一处漂移断言）。模板顶部另加「文件身份」说明，在 vault 内读也成立。

### 三、唯一实现：双份记忆引擎（P0-3）

两份引擎无法共享 import（宿主那份在 Obsidian bundle 里，`fs`/`zlib` 由嵌入加载器注入，不能自己 import）。代价是：`dsh/preset/math-memory.mjs`（115 个顶层声明）与 `dsh/host/memory-admin.mjs`（56 个）**共享 21 个同名符号**，而唯一的同步机制是其中一处的注释 `keep the two in sync`；`main.template.js` 里还有第三条捕获路径。

**彻底去重（抽共享模块 + 两侧薄封装）留作下一步**（已记入 `handoff.md` §7）。本轮先做**守卫** `scripts/check-engine-sync.mjs`，把"静默漂移"换成"显式决定"：

- 比对**词法流**而不是原始字节——注释、引号风格、`export`、空白都不算漂移（否则 21 个里有 9 个会被误报为偏离）。
- 共享清单**钉住**（21 个）：增删都必须是有意的。
- 逐符号要求"一致 **或** 有记录的偏离"。现状 **15 一致 + 6 有据偏离**，6 条各自写明理由（如 `readSessionHeader` 在宿主侧走加载器注入的 `zstdDecompressSync`、`runSessionCapture` 在 preset 侧是 103 行完整实现而宿主侧是 `scanSessionCapture` + `persistCaptureState` 的薄封装）。
- 反向也要管：**已登记的偏离如果已经一致了，同样失败**——否则豁免清单会腐烂成"随便漂移"的通行证。
- 自带提取器自测（含"参数默认值里的 `{}` 不能提前结束 span"这个真实踩过的坑）。**变异验证**：改宿主副本里一个字符即失败。

### 四、安全：约束根必须锚在服务端（P0-0，本轮唯一的安全发现）

`/memory-panel` 的约束根在**两个环境变量都没设**时退回"请求里带的 `root`"——下游 `pathInside(root, target)` 的两端就都由调用方决定。上一轮（2026-09-10）的修复只覆盖了"已配置"的一半；而套件在它之前的**每个**用例都设了环境变量，**恰好绕过这条分支**。

修法：允许的根 = 环境变量 ∪ `ctx.workspaceRegistry`（服务端自己的状态），**两者都空则拒绝一切带 root 的请求**。补 5 项断言（35 项；P2-9 又补 9 项，现 44 项）。**变异验证**：还原旧逻辑，新断言失败且报 `status: 200`。教训写进 `handoff.md` 坑 62：**"未配置/空值"分支如果没有用例走到，它就不算被测过。**

### 五、其余落地

- **`client.js` 新鲜度门禁**（P1-4）：那是**提交进仓库**的构建产物、也是真正下发给 dsh web 面板的代码，此前**没有任何门禁引用它**。现在与一次全新构建逐字节比对；构建需要 esbuild 子进程，环境不允许时 SKIP 并仍做形状检查。`build-client.mjs` 因此重构为导出 `buildClient()`——守卫复用同一份 esbuild 配置，避免第二份配置漂移。
- **嵌入清单完备性门禁**（P2-10）：`EMBEDDED_SOURCES` 改为数据 + 三条门禁（未声明的可嵌入文件必须写出理由 / 嵌入源 basename 不得撞车 / 模板 `.md` 必须在清单里）。此前"新增模块忘了嵌入"会产出一个**静默缺文件**的 bundle。
- **文档事实**：`capture-policy.md` 的 `sessionCapture` 默认值改为默认关（与代码、`config.md` 一致，坑 42 早有记载）；`strategy-layer.md` 状态改为已实现（§11 仍 2 项待定）；`design.md` 去掉过期的 "v0.6.x"；活文档加 `> 当前版本：x.y.z` 精确标记并由版本守卫比对（P1-1/P1-2）。
- 构建日志报告的 "bytes" 实为 UTF-16 码元数（中文密集文本少约 10%），改为 `Buffer.byteLength`。

### 六、死代码、只写不读的常量，以及「删之前先核对报告」

第二轮（同日）：P2-5 / P2-7。

- **`AUDIT_SCHEMA_VERSION` 只写不读**（P2-5）。本项目最有效的既有防御之一是「**缓存语义变更必须带版本**」（坑 9），而这个常量**看起来**在守护体检报告格式、实际不设防：改报告结构后旧缓存会被当作新格式解析，而坑 38 说明这种事故真的发生过（v1 缓存 / v2 读取方）。修法不是删常量，而是**让读侧真的读它**：声明兼容范围（v1 = 无字段、v2 = 双渲染），范围外返回 null。**fail-closed 优于半解析**——"没有可用报告"用户能理解，"格式不对但装作读懂了"不能。
- **捕获路径的三处静默失败**（P2-7）。episode 落盘 / `episodes/index.md` 索引行 / 捕获 marker 写入失败此前全部被吞掉，于是**"持续写失败的 vault"与"空闲的 vault"完全无法区分**（都是 `captured: []`）。现在 `runSessionCapture` 返回 `warnings`（两份实现都改），marker 与索引判定改成**读回校验**（不是"没抛异常"，坑 44）。顺带修掉一个**潜在的真实缺陷**：索引行写失败过去会让该会话整个重试，而 episode 正文是**追加**写的 ⇒ 同一段对话会被写进同一个文件两遍。现在"正文已落盘"即算捕获成功，只报索引缺失。
- **`pathIsInside` vs `pathInside`**（P2-6 的第一项）。同一个"路径包含"助手在两个引擎里名字不同，于是 `check-engine-sync.mjs` **根本看不到这一对**——一个**安全相关**（面板约束根、vault 过滤都靠它）的命名分叉，正好落在守卫的盲区里。改名 + 给宿主侧补上 preset 独有的类型守卫后，两份逐 token 相同并纳入守卫；共享清单 21 → 22，而守卫**强制**这个决定被显式做出（清单一变就失败）。
- **死代码**（P2-7）。`RETRIEVE_TARGETS`、`MEMORY_SCAFFOLD_FILES` 已删（各自先 grep 确认零读取方）。前者更值得记：它让 `strategy-layer.md` 的「加取值 = 改常量」成为**假承诺**——维护者改常量、门禁全绿、行为不变。**删掉一个无人读取的常量，比留着一个"看起来很关键"的常量更安全。**

**方法教训：审计报告本身也会过期。** 报告点名 `math-memory.mjs:1294` 是"静默吞掉写入失败"，实测该处**已经**记录了 `statsResetFailed` 并进入 `warnings`（报告写于更早的 HEAD）。逐条 grep 核对之后再动手，省下了一次"修一个不存在的问题"。**照报告删代码之前，先自己确认它真的没人读。**

### 七、frontmatter 的边界规则：一份规范，加一份**被证明等价**的拷贝

第三轮（同日）：P1-6，也是 P2-6「同一概念多份会各自漂移的定义」的主要来源。

- **症状**：判断「元数据块从哪到哪」的正则 `/^---\r?\n([\s\S]*?)\r?\n---/` 在仓里被复制 **15 次**，落在 6 个解析器里（`math-memory.mjs` 12、`memory-admin.mjs` 1、`note-tools.mjs` 2）。本仓库历史上最严重的三次数据损坏（坑 21/22/43）**是同一个形状**：写入方的"块内"和读取方的"块内"不一致，闭合 `---` 就落到文件中间。注意这**不是**"某几处偷懒"——每处复制当初都合理（就地解析、不引依赖），累积起来才成为最危险的东西。
- **关键约束决定了修法**：宿主树**不能** `import` 规范实现。Obsidian 插件用 `new Function(params, body)` 求值 `memory-admin.mjs`，靠**注入绑定**而不是解析 import（`check-embedded-loader.mjs` 就是钉这件事的）。所以目标不是"删到只剩一份"，而是**一份规范 + 一份必要拷贝 + 一条证明两者等价的守卫**；硬凑成一份要改 loader 的注入契约，风险大于收益。
- **守卫按语义配对，不按名字、也不按文本**。`check-engine-sync.mjs` 比的是同名符号的**词法流**；这里两份实现的注释与风格**本来就不该强求相同**，必须相同的是"它认为块在哪"。所以新守卫把两份跑过 13 个 fixture（空 body / CRLF / 行尾空格 / 无尾随换行 / `$$`+`$&` / 非首块 / 未闭合 / `---body`）并比较结果。**配对的依据应当是"这个守卫要防哪种分歧"，而不是"有没有同名"或"文本像不像"。**
- **文档引用规则不算复制**。守卫只扫代码文件并跳过注释行——否则它会把自己"解释这条规则"的注释、审查报告、`handoff.md` 条目一起判违规（第一版就误报了 4 处）。真正的判据是"**运行时能不能与另一个副本分歧**"。
- **要动一条没人测的路径，先给它加测试**。`hook-frontmatter.mjs` 在插件里的求值路径（剥掉 `export {...}` 再 `new Function`）**此前零覆盖**，而这一轮正好把它的导出从 3 个改成 9 个、还变成多行——最容易静默坏掉的一类改动。所以先给 `check-embedded-loader.mjs` 补上这段（并让它真的解析一个 hook 块），再动代码。
- **行为保持的证据**：15 处替换后记忆回归仍 **240/240**（含 `$$`/`$&` 那条病理用例），`npm test` **29/29**。

### 还剩什么

- **面板路由读取分支补测**（P2-9）：`collectMemoryState` / 搜索 / 捕获策略 / 归档旧 episode 等仍未逐条断言。
- **引擎去重目标态**：把共享引擎抽成一个模块，两侧薄封装（现在是"有守卫的重复"）。
- **大函数拆分**（P1-5）：`buildAuditReport` 582 行 / `MemoryView` 537 / `apply` 471 / `DshWebProxy` 387。
- 这些都记在 `handoff.md` §7。


## 2026-09 · 0.7.5 首次推 tag 暴露的三个流水线缺陷（已修）

推 tag 后 **Release 成功、npm 失败、CI 在 Windows 上失败**——三件都在本机不可见：

1. **守卫把「本机不跑」当失败**：`check-doc-consistency.mjs` 会真跑各套件并解析 `__CHECKS__`，而 `test-panel-auth.mjs` 在没有本地 dsh 时按设计 SKIP（CI runner 正是如此）⇒ 守卫报 `no __CHECKS__ line` 并把文档里的 7 项认证断言与 0 比较。改为：`runSuite(rel, { optional: true })` 识别 SKIP 返回 null，认证锚点只报告不比较；其它套件缺行仍算失败。
2. **守卫不容忍 CRLF**：Windows runner 检出 CRLF，两个嵌入守卫用多行字面量/逐字节比较 ⇒ 误报「appended loader helper is unterminated」与「embedded memory-admin 是旧版」。改为读入即归一化到 LF（与 `build-obsidian.mjs` 一致），比较两侧都归一化。复现：`git -c core.autocrlf=true archive <commit>` 解出的 CRLF 检出。
3. **`npm publish` 无诊断，而且 token 路线本身正在被 npm 废弃**：token 缺失/过期/无发布权/2FA 都只有非零退出码。**已改为 trusted publishing（OIDC）**：workflow 不设 `NODE_AUTH_TOKEN`、显式 `npm install -g npm@11`（要求 ≥11.5.1；**钉 11 不钉 12**——npm 12 默认不跑依赖 lifecycle 脚本，会静默跳过 esbuild 的 `postinstall`）、publish 前加只读诊断（npm 版本 / id-token 端点 / `whoami`）。npm 侧一次性配置（Trusted Publisher → GitHub Actions，填仓库 + workflow 文件名 `npm-publish.yml`）是人工动作。依据：[2026-07-08](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/) 与 [2026-07-31](https://github.blog/changelog/2026-07-31-restricting-npm-bypass-2fa-granular-access-tokens/) 的公告；详见 `docs/release.md` §1 与 `handoff.md` 坑 58。

另：为了拿到 CI 的真实报错，临时加过一个 `ci-debug.yml`（把失败命令的输出发到 job summary + 一个 issue）——已随分支删除，issue 也已自动关闭。教训写进 `handoff.md` 坑 56-58 与 `docs/release.md`。**推 tag 前确认 `ci.yml` 的 ubuntu 与 windows 两个 job 都绿。**

> 记忆系统专属的“为什么改、改了什么”。比仓库根 CHANGELOG 更细，面向后续维护者与改造 agent。最新在上。交接文档见 [handoff.md](handoff.md)。

## 2026-09 · 侧栏卡顿排查 + GraphMemix 吸纳决策（0.7.5）

### 一、侧栏卡顿（用户报告「展开左侧边栏很卡顿，其他按钮也类似地卡」）

- **第一轮（错误方向，保留作教训）**：只看了静态资源，从皮肤 `patches.css` 的 4 处 `backdrop-filter`（含一处 `:before { inset: 0 }` 覆盖整个侧栏区域）+ 7 处 `infinite` 动画推断「跨帧毛玻璃让宿主动画每帧重算模糊」，上线了 CSS 注入 + iframe 隔离 + 挂起 + 去掉渲染线程同步 IO。**用户复测仍然卡，且 3080 也卡。**
- **第二轮（用 CDP 实测定位）**：headless Chromium + 真实 dsh + 真实皮肤，用真实鼠标事件做 6 次侧栏开合，采集帧间隔 / LoAF / Task·Layout·RecalcStyle 指标 + V8 采样 profile。对照实验（同轮同代码）：

  | 配置 | 帧 >50ms | 最差帧 | RecalcStyle | LoAF |
  |---|---|---|---|---|
  | 皮肤 JS + CSS 都在（现状） | 3 | 84 ms | 1172 ms（960 ops） | 8 |
  | 皮肤 **CSS 全部移除**（JS 仍在） | 4 | 83 ms | 1165 ms | 8 |
  | 皮肤 **JS 停用**（CSS 仍在） | **0** | **33 ms** | 743 ms（663 ops） | **0** |

  **CSS 那一行毫无变化，JS 那一行全面改善** ⇒ 真因是皮肤 `orca-link` 的**客户端脚本 `hooks.mjs`**：约 14 个 subtree MutationObserver、一个约 5 次/秒改 `DIV.orca-ch-statusCharacterSprite` 内联样式的角色循环、一个跟着侧栏动画每帧触发的 ResizeObserver（读布局 → 写 body 级 CSS 变量 → 翻 `body[data-orca-sidebar-wide]`，每次都是全文档样式重算）。同一个皮肤在 3080 也跑，所以两边一起卡——这解释了「为什么 CSS 修完还卡」。
- **处置（两档，都在代理里，不改皮肤文件）**：性能模式现在除样式表外还**改写 `hooks.mjs` 的两处热循环**（ResizeObserver 180 ms 尾边沿防抖；角色循环下限 1 s），锚点全中才改、否则原样返回并记日志；另有新开关**「侧栏加载皮肤动态装饰」**（默认开），关掉后直接把模块换成空实现（保持 `export default function defineSkinHooks()` 契约）。经**已发布代理**端到端复测：性能模式开（装饰保留）帧 >50ms 从 2 → 0、最差帧 67 → 34ms、LoAF 5 → 1；关装饰后 Task −18%、RecalcStyle ops −34%、LoAF 0。
- 回归：`test-panel-proxy.mjs` 24 → **31** 项（新增皮肤脚本改写 5 项 + 之前的注入 9 项），含「补丁锚点变化时原样返回」「空实现仍满足导出契约」。完整清单与自查用的 DevTools 片段见 `docs/memory/sidebar-performance.md`。

### 二、GraphMemix（Li et al. 2026，arXiv:2608.26983）吸纳决策

论文精读记录 `literature/reading/liGraphMemixQueryAwareEvidence2026.md`（MinerU 的 md 有 5613 个 `<sub>` 标签、3954 处词中断裂，改用 `pdftotext -layout` 重读，SOP 补进 `docs/literature.md` §8）。可吸纳点逐条落成决策，写在 **`retrieval-v3.md` §7**：

1. **已吸收（上一轮落地，本轮只登记）**：适用边界硬门控 + 带原因排除、`harmed`、`verified_by`、声明值 vs 有效值、`degraded`。
2. **多视图 max-pool：实现为可测选项，实测后不采纳**。`composePassageViews()` 拆 `title`/`keywords`/`body`（字段集合与单袋**一致**，保证 A/B 只比较池化方式），`rankRecallDocuments(…, { viewPool: "max" })` 按视图各自长度统计打分取最大；`viewPool` 默认 `"bag"`，返回值如实回报本次池化。真实 vault A/B（11 条 ground truth，top-8）：**Direct 11 → 11、排名均值 1.73 → 2.27、0 改善 / 2 变差**（Fubini-Tonelli 1→5、Helly 3→5）、**Δ = +0 − 0 = 0**。原因：我们的袋已按 kind 截断且有界，稀释本来就小；max 反而丢掉了"查询词分散在标题与正文时两视图分数相加"的信号。**保持单袋默认**，触发复测的条件写在 §7.2。
3. **可达性分层 + 有符号净恢复 Δ 成为常驻测量**：引擎探针新增 §2，从原文抽 `related`/`source`/`[[wikilink]]` 边（**断链不算可达**），分 Direct / Recoverable / No access 三层，并**同时报告目标排名**——本轮 11/11 全是 Direct，只看分层会误判"两种池化一样"。读法约定：改检索必须「Direct 数不降**且**排名均值不升」。
4. **不采纳通用多样性重排**：论文自己的冻结候选实验（Top-K 56.87 / MMR 56.84 / DPP 52.69；净恢复 +43 vs −6 / −36）就是反例，`AGENTS.md` §5 已写纪律。
5. **记录在案不实现（带触发条件）**：查询条件化关系信任 + 锚点槽位（我们的 `related` 边还没有可信度信号）、按打开成本自适应 k（语义设计需拍板）、两阶段适用性判定（等于新增每轮必做步骤，与实测失败模式冲突）。
6. **形态差异（为何不能整包照搬）**：论文靠图数据库多跳找证据路径；我们靠"选候选 → 模型读全文核实"，图是人可读的十几个文件。见 §7.6。

## 2026-09 · 外部设计吸纳：5 个机制 + 当场抓出的一个写坏文件缺陷（0.7.5）

- **背景**：用户指定两个外部项目做吸纳评估（`zy839971925-zyy/Agent--deep-research-Workflow-Skills`、`DeusData/codebase-memory-mcp`），评估存档见 `docs/design-intake-2026-09-10.md`。元结论是「少吸收、多印证」：R1 的多数规则我们**已经在做**（不得自升 verified、导航式注入、验证凭据、fail-closed），R2 的价值是**写入契约的纪律**而不是它的引擎（C + SQLite + 图 + embedding 全套与我们的规模/约束不符）。准入规则：**只吸收「卡片上的字段 + 少量确定性检查」，凡是新增"每轮必做步骤"的一律拒**——理由是实测失败模式是"机制没人用"（真实 vault 里整套反馈面全为 0），不是"机制不够多"。
- **落地 5 件（全部确定性、零新依赖、零模型调用）**：
  1. **适用边界进检索**（R1 `anti_conditions`）：`not_applicable_when` 从注释变成**硬门控**。`note_recall` / `note_strategy` 命中边界短语时不返回该卡，但在 `excluded[]` 里**带命中短语**列出——刻意不做静默丢弃（不可见的假阴性会让用户以为"库里没有"）。实现细节：边界按标点拆成 ≤12 字短片段再做**子串包含**判定；评估时设想的"token 重叠比例"在散文式边界上阈值永不触发（实测），故改为此法，并要求协议把边界写成短句/关键词列表。
  2. **负反馈计数 `harmed`**（R1 `usage.harmed`）：用户点 ❌ 时累加。`uses`/`success_rate` 表达不了"用过且误导"，而体检 weak 桶要求"成功率低**且**用过 ≥3 次"，真实 vault 从未达到 ⇒ 这类卡此前完全不可见。两个面板显示 `⚠️ 倒忙 N 次`（仅 >0 时），体检新增 `counts.harmed`/`sections.harmed`/人话行/清单行。
  3. **验证等级凭据 `verified_by`**（R1 provenance 阶梯）：把「升级必须用户参与」变成**可机检**的不变量——✅ 时由插件写 `user`；❌ 若等级仍在 single-source 之上则写 `none` 作废旧确认；体检把「等级高于 single-source 却无凭据」列入 `structural.unjustifiedUpgrade`（只报告，不自动改：自动改写可能覆盖用户手改）。
  4. **声明值 vs 有效值**（R1 declared/effective）：`retrieval-stats.json` 是**增量**而非总量（体检合并后清零）——评估时误以为它"与 frontmatter 打架"，实际风险是**两次体检之间面板少报**。`collectMemoryState` 现在返回有效 `uses` + `usesDeclared`/`usesPending`；体检回写后**读回核对**，不一致进 `structural.usesMismatch`。
  5. **`degraded` 取代静默成功**（R2 `status:"degraded"`）：三处确定性写入（hook 统计回写、顶层统计回写、hook 历史）全部返回布尔，体检累计 `postconditions` 并输出 `status` + `warnings`，写进人话摘要与模型清单。
- **★ 第 5 条上线当轮就抓出两个真实缺陷**（它的价值证明）：
  - **`syncTopLevelStatsToCard` 把字段写到 frontmatter 之外**：它把**含首尾 `---` 的整块**交给只认"行"的 `setTopFieldText`，所以当策略卡没有 `uses:` 行时，追加的 `uses: N` 落在**闭合分隔符之后**（正文里），且每次体检再追加一行。**这正是此前在 `strategy/strat-ot-structure-proof.md` 里发现并清理掉的那两行游离 `uses: 0` 的成因**——脏数据与缺陷源在同一轮里闭环。现改为在分隔符**内部**拼接，并由读回验证保证落点。
  - **命中无处可写时被静默清零**：既无 `hook` 块又不是策略卡的卡片若累积了命中，旧代码直接把增量清零；现在进 `postconditions.unmergeableStats` 并报警。
- **零代码两条也落进文档**：评审独立性（评审者拿产物+证据、不拿求解者推理；分歧不表决，去找判别性证据）写进协作约定；「不要做通用去冗余/多样化重排」写进 `AGENTS.md` §5，论据是 GraphMemix 的控制实验（MMR 56.84 / DPP 52.69 不优于 top-k 56.87，净回收 −6 / −36；已验证关系 +12/+14，联合森林 +43）。
- **回归**：`test-memory.mjs` 207 → **224**（新增 §33 共 17 项：边界拆词与命中、两条检索路径的排除、无边界卡不误伤、`harmed` 累加与体检计数、凭据写入与作废、越权升级检出、有效 uses 与 pending、同步读回验证、`degraded` 与「无处可写」告警）。

## 2026-09 · 「设计迭代忘记适配」专项审计（0.7.5）

起因：用户问「是否还有别的像『旧 ask 不适配新层』那样、迭代后忘了同步的地方」。做法是按**轴**搜而不是按文件读——把每个"后来才长出来的东西"（层、动作、开关、皮肤、插件包、产物）拿去比对所有向它枚举消费点的地方。找到 6 处，全部修复；另有 3 处判定为**有意为之**并补上说明。

### 真实缺陷（已修）

1. **归档目的地与索引回写写死在 `records`**（`memory-admin.mjs` `archiveMemoryFile` + `math-memory.mjs` `moveCardsToArchive`）。两者都写于"只有记录层可归档"的年代：任何层的卡都移进 `.deepseek/archive/records/`，而且只回写 `records/index.md`。后果：归档一张**策略卡**会把它塞进记录层的归档目录，并让 `strategy/index.md` 里那行变成**悬空链接**。现在按卡自己的层走（`.deepseek/memory/<layer>/x.md` 与 `.deepseek/<layer>/x.md` → `.deepseek/archive/<layer>/`），每个受影响的层各自回写自己的索引；`records` 的映射与从前完全一致（已有归档仍然可找回）。回归 §32 六项钉住。
2. **web 面板的「自动保存对话」勾选状态与引擎相反**：面板写 `checked={cap?.enabled !== false}`，而 `readSessionCaptureEnabled` 对**缺失的键返回 false**（默认关）。于是真正关闭时界面显示"已开启"——用户以为在自动保存，实际什么都没存。改为 `=== true`；路由回归补 2 项把"缺键 = OFF / 写了 true = ON"钉在 `/memory-panel/session-capture` 的返回值上。
3. **文档说 `sessionCapture` 默认开、实际默认关**：0.7.3 发布时确实默认 `true`，后来按"写入记忆先征得同意"的原则改成 `false`（`config.md` 模板与 `agent.cordis.yml` 都有注释），但 `handoff.md` 的历史增量与 `CHANGELOG` 0.7.3 条目没跟着改。CHANGELOG 是发布级文档，留着错话会误导，已就地更正并在 handoff 决策记录里写明这是**有意的默认值变更**。
4. **注入给模型的"分层长期记忆"说明停留在五层**：它说"组织为五层：profile/topics/records/episodes/inbox"，路由清单里只有 theorems，**没有 templates 与 strategy**——而这两层早就在注入里各有一段（模板索引）或至少有一个工具（`note_strategy`）。模型因此拿不到"策略层存在"的提示（AGENTS.md 里有，但注入段自称是完整的分层说明）。现在写明"五层 + 三个在五层之后长出来的检索面"，并补上模板与 `note_strategy` 的路由行。回归 +1。
5. **AGENTS.md 三写第 3 步的清单漏了 `strategy/`**：写的是 `topics/profile/theorems/templates`——策略层是后加的，只出现在 §2 的正文和策略卡纪律里，不在收尾清单里，于是"每轮该写什么"的清单本身不完整。已补入并注明它归 `structure` 档位。
6. **机器本地的 `scripts/deploy-local.mjs`（gitignored）只部署 8/19 个模板**：它手写清单，漏了 `config.md` 与 `strategy/_README.md`——后者是**后加的层**，意味着改 `strategy/_README.md` 永远不会进 vault。改为读 `dsh/templates-manifest.json`，并对用户自有的文件（config / capture-policy / notation）改成**只在缺失时创建**，避免部署脚本冲掉用户设置。⚠️ 该文件被 gitignore，此修复只作用于本机，不随仓库分发。

### 判定为有意为之（补说明，不改）

- **审计只扫 records/templates/strategy**（`AUDIT_CARD_DIRS`）：topics/theorems 是导航与索引卡，没有 hook 统计、也不该被"低效用→建议归档"。代价是 `counts.cards` 与面板状态条的层计数不是同一个口径（体检说"3 张卡"而面板显示"记录 2 · 主题 2 · 策略 1"）。已在 control-panel.md 写明体检口径，不扩大扫描范围。
- **`structural` 的缺 source / 未入索引只对 records 生效**：`source` 证据链是记录层的纪律；话题/策略卡不从 episode 派生，强制它会制造噪音。
- **`notation.md` 在检索语料里按普通笔记（`note`）分类**：它既是注入段又是可检索内容，按笔记处理不会出错（重复出现在两处只是多一点点注入预算）。

### 顺手清掉的脏数据

`strategy/strat-ot-structure-proof.md` 里两行**游离在 frontmatter 之外**的 `uses: 0`（早期写入缺陷留下的真实物证）。用户批准后按最小 diff 删除（只删这两行，frontmatter 分隔符仍为 2 个、正文标题与 source 链接不变），这也是 `summaryOf` 必须跳过"记账行"的原因。

## 2026-09 · 面板第二轮打磨 + 捕获策略扩到四档 + 项目定位（0.7.5）

- **背景（用户五点反馈）**：① 记忆面板同时有「选择路径」和「输入路径」两个框；② 部分浅色文字在当前皮肤下看不清；③ 各条记忆的名称让人 get 不到内容；④ 仓库里"把会话分开"的设计备忘（`docs/session-scope.md`）现在看是不必要的；⑤ 捕获策略的 ask 还适配新长出来的记忆层吗；另加一条定位要求——把「已解决什么、离 1.0 差什么」写进项目。

- **② 的根因值得记住：跨皮肤写样式只能用各皮肤都保证存在的 token**。次级文字用的 `--dsw-alias-label-dimmed` 在用户当前皮肤 `orca-link` 里**根本没有定义**（该皮肤只定义 `primary/secondary/tertiary/caption`），于是那条 `color` 声明在计算值阶段失效、颜色回退到继承值——不是"颜色偏淡"，是"这条样式没生效"。改用 `var(--dsw-alias-label-secondary, var(--dsw-alias-label-tertiary, …))`。Obsidian 侧同批把 `--text-faint`（出了名的低对比）换成 `--text-muted`。
- **③ 的做法：数据层给出「这是什么」的一行**。新增 `summaryOf(text, meta, hook)`（`memory-admin.mjs`）：frontmatter `summary/description/abstract/one_liner` → 正文第一段有效行 → 策略卡的 `abstraction.principle` → `hook.pattern`。跳过的行包括标题/引用/表格/代码围栏，以及**记账行**——这一步是实测逼出来的：导航层卡片的正文首行是 `- 标签：#…`，而真实策略卡里有两行游离在 frontmatter 之外的 `uses: 0`（早期写入缺陷留下的），两者都会变成毫无信息量的"摘要"。修好后真实 vault 上 5 张卡的摘要全是可读的一句话。两个面板把它显示为标题下的一行。
- **①**：dsh web 面板默认只保留工作区下拉（选项显示工作区名、完整路径进悬停提示，下方一行「当前 vault」）；只有工作区列表为空时才退化为手动输入。
- **⑤ 的答案：不适配，已补齐**。原策略的 idea/fact/preference 是"内容类别"，而协议把效力描述成「三写第 2/3 步先问」——于是**在协议之后才长出来的层**（topics / theorems / templates / strategy）只能靠读者推断归属，`strategy/` 甚至不在三写清单里；记号「收集」的豁免、事件层（episodes）由 `sessionCapture` 管辖这两件事也从没在同一处写清。新增第四个档位 `structure`（topics / 定理索引 / 模板 / 策略）默认 `auto`，并在 AGENTS.md、系统提示注入、策略模板里给出一张**层 → 档位**的对照表；`structure` 缺行等同 `auto`（升级不改变行为）。
- **④ 会话隔离否决**：见 `docs/session-scope.md` 顶部否决块。一句话理由——需求本身来自"面板信息量太低"的错觉，而 P1 要包住被会话搜索 / lineage / 按 URL 打开共用的 `sessionPersistence.list()`，代价与收益不成比例。
- **定位**：记忆系统已解决「agent 记不住用户问过什么」；「辅助用户打磨一套数学理解、并建立对理解/技巧的调用体系」远未解决，**真正实现它才是 1.0**。写进 README 中英 + `docs/memory/README.md` + `handoff.md` 决策记录。
- **回归**：`test-memory.mjs` 193 → **207**（摘要提取 5 项：正文首行、frontmatter 覆盖、无正文时为空、游离 `uses:` 行被跳过、记账行不进摘要；结构层档位与注入表 2 项）。

## 2026-09 · 体检报告与面板呈现重做 + 反馈三选项分层（0.7.5）

- **背景**：用户提出四个问题——① 体检报告「展示的几乎是 ds 的输出记录，令人不知所云」；② 记录层「对、错、归档」三选项「令人不明所以，从日常使用来看感觉意义不大」；③ 记忆面板信息显示待优化；④ Release 没更新版本，Obsidian 插件商店拿不到新信息。先做两份**只读取证**调研（面板呈现 / 反馈设计意图），再动手。

- **取证的关键结论（决定改法）**：
  1. **数据层早就把信息算好了，是呈现层丢掉的**，而且两个面板丢的不是同一批：`collectMemoryState` 只收集 records+templates ⇒ 文档承诺的「五层」里有三层（topics/theorems/strategy，真实 vault 里确有卡）在两个面板**都不可达**；`topic` 可搜索却从不显示；episode 只返回 `{rel,name,mtimeMs}`。
  2. **体检报告只有一根字符串**，同时被注入模型提示、写进 JSON、并被两个面板原样显示 ⇒ 用户读到的是 `[[.deepseek/memory/records/…|最优耦合 … $c$-循环单调集…]](0.327)——向用户建议处置，不自行删除`。
  3. **反馈机制从未被使用过**（全库普查：`last_wrong`/`needs_review`/`last_not_applicable`/`status: superseded`/`verified: user-confirmed`/`success_rate` 全为 0，`.deepseek/archive/` 不存在，🔁 字符 0 个）。机制本身是好的（`confirm` 是验证等级升级的**唯一**确定性通道；`wrong` 的杠杆主要在徽标降级），坏的是**分层与回执**。
  4. **dsh web 面板的 `run()` 丢弃响应体**，点任何按钮界面上什么都不发生；而面板唯一显示的 `success=` 对真实卡永远是 `—`。等于让人对一个不存在的数字表态。

- **改 1：体检报告拆成两个渲染、一份数据**（`dsh/preset/math-memory.mjs`）。`buildAuditReport` 现在返回 `{ schemaVersion: 2, generatedAt, today, counts, decisions, thresholds, sections, structural, passive, checklist, human, checklistChars/Truncated, humanChars, report }`：`checklist` 给模型（路径、阈值、`[[wikilink]]` 都在这里），`human` 给人（计数式标题 + 每条「你能做什么」，不含内部字段名与路径），`sections` 是两者共同的结构化来源。同时修掉一个排序缺陷：`moveCardsToArchive` 在报告行构建**之前**执行，而报告从移动前的数组取数 ⇒ `autoArchive` 打开时报告会建议归档一张**刚被归档、文件已不在库里**的卡；现在用 `archivedRels` 统一过滤全部 section 与 `decisions`，`counts.cards` 同步扣减。
- **改 2：数据层补齐**（`dsh/host/memory-admin.mjs`）。新增 `CARD_LAYERS`（记录/模板/主题/定理/策略）并返回 `layers`（`records`/`templates` 保留为同数组的别名）；新增 `parseEpisodeIndex`（解析 `episodes/index.md` 的 `- [[stem|标题]] — 主题`）与 `episodeDateOf`，episode 现在带 `title`/`topic`/`date`；卡片带 `topic`（一直有）与 `layer`；新增 `readAuditReport`（`readAuditText` 只取字符串，把 `generatedAt`/`counts`/`structural` 全丢了——面板因此显示 09-09 的「共 3 张卡」而实时摘要写「记录 2」，同屏两个卡数）。搜索改为大小写不敏感（haystack 转小写、needle 原样比较 ⇒ `De Finetti` 一条也搜不到）并覆盖 episode。
- **改 3：反馈三选项分层**。
  - 回复行的反馈链接改为**每张卡一行、写明卡标题**：`依据的记忆：<卡标题> — [✅ 这条对] [❌ 这张卡有错]`（`math-memory.mjs` + `AGENTS.md`）。旧模板给 N 张卡发 N 行一模一样的链接，且「这条」读作"这个回答对不对"而实现是**对该卡的永久判定**。
  - **`🔁 不适用` 退出所有 UI**：它只写 `last_not_applicable`，全仓库**无读取方**、排序影响为零——"看起来像 ❌、实际什么都不发生"是最坏的一种选项。宿主保留该 action 与文案（旧对话里的历史链接仍可用），删除会让它们 404。
  - **`归档` 从评估行移出**：它是 `renameSync` 到 `.deepseek/archive/records/`，会让卡同时退出检索与面板列表；摆在 ✅/❌ 旁边等于暗示它是第三种评价。现在它是面板的生命周期动作，带二次确认与危险样式。
  - **回执**：`applyFeedback` 返回的 `message` 由**实际写入**生成（旧文案在没有 `success_rate` 的卡上写「成功率减半」，实际是"无" → 0.25）；两个面板都显示它。
  - **`❌` 不再凭空发明 `success_rate`**：只有卡上已有该字段才改它；无评级卡只降 `verified` 一级并写 `needs_review`。
  - **无 `hook:` 块的卡自动补块**（`ensureHookBlock`）：此前直接返回「该卡片没有 hook 块」且面板把 ✅/❌ 藏起来——**证据最弱的卡反而最不能纠错**（`handoff.md` 早已登记为未做项）。行内 flow 写法仍明确拒绝而不是盲改。
- **改 4：发布链路**。新增 `scripts/check-version-consistency.mjs`（`package.json`/`manifest.json`/`package-lock.json`/`versions.json`/`CHANGELOG.md` 五处同号，`--tag` 时还要求 tag 等于版本且是纯 `x.y.z`）、`versions.json`、`docs/release.md`；三方版本对齐 **0.7.5**；`release.yml` 从「推 tag 零门禁」变成 `npm ci` + 版本一致性 + 重建 `main.js` + `git diff --exit-code` + `npm test`，Release notes 用 `awk -v v="$GITHUB_REF_NAME"` 抽该版本段落（原来取的是 `## [Unreleased]`）。
- **回归**：`scripts/test-memory.mjs` 165 → **207**（§30 面板数据层 22 项：五层收集、episode 索引解析、大小写不敏感搜索、hookless 卡的 ✅/❌、无评级卡不发明 `success_rate`、`audit`/`auditHuman` 分离、v1 旧体检文件的降级摘要、缺文件时 `audit=null`；§31 体检归档一致性 6 项）；`scripts/test-panel-routes.mjs` 25 → **30**（`/state` 必须交付面板真正渲染的字段：五层、episode 标题/主题/日期、无体检文件时优雅降级）。变异验证：把 `parseEpisodeIndex` 的分隔符从 `[ \t]` 改回 `\s`，§30 立刻失败（`\s` 吞掉换行，下一条 episode 的链接被塞进上一条的 `topic`）。文档断言数同步 165 → 224、25 → 28。

## 2026-09 · 修好"验收网自己"：探针改调产品真管线 + 导航索引降权 + 四项决策落地

- **背景**：三路审计的元结论是——138 条断言守卫的是"grep 看得见的东西"和良构夹具上的纯函数，而这次缺陷属于它一条断言都没有的四类（信任边界／输入类性质／资源上限／CI 内的真实端到端）；其中"验收网自己在骗人"有两例：探针手抄打分公式、接受记录无凭据（[../project-assessment-2026-09-10.md](project-assessment-2026-09-10.md) §2 P1-4/P1-10）。
- **修 1：探针改调产品管线**。`note-tools.mjs` 新增三个导出——`buildRecallDoc(rel, raw)`、`rankRecallDocuments(docs, query, opts)`、`rankStrategyCards(cards, query, opts)`，把原先内联在 `note_recall` / `note_strategy` 里的"过滤 → passage → BM25 → 权重融合 → 排序"抽成唯一实现；两个工具改调它，`scripts/qa/engine-probe.mjs` 与 `seed-probe.mjs` 也改调它。**结果：探针测的就是产品跑的**（含 `isRecallEligible` 排除、operator 硬过滤、hook prior、maxResults）。旧探针的 `0.85*BM25 + 0.10*cjk` 与产品的 `0.75*BM25 + 0.10*cjk + 0.15*hookPrior` 分叉自此不可能再发生。
- **修 2：导航索引降权**。`episodes/index.md` 列出全部 episode 标题+主题，对任意中文查询都有很高的字符覆盖率——实测 `矩阵谱半径 Gelfand 估计`（库里确实没有）它给 score 0.95 / coverage 0.86，把"无答案应弱信号"控制项顶掉，并挤占 Fubini-Tonelli、子序列记法的名次。新增 `KIND_CORPUS_WEIGHT = { "episode-index": 0.4, "theorem-index": 0.7 }`：**导航层仍可被检索命中**（它是"这里有什么"的地图，设计上就该在语料里），但排在内容之后。同时把弱信号判据落在**内容文档**上（导航索引天然高覆盖，让它代表"库里有答案"是假警报）。
- **结果**：真实 vault 探针 **9/12 → 12/12**，且**一条 ground truth 都没改**：Fubini-Tonelli rank 2 → 1、子序列记法 rank 7 → 5、谱半径控制项通过。仿真探针保持 8/8。
- **修 3：四项决策落地**（评估 §3 的推荐）：
  1. **皮肤中心开关**保持默认 `false`，改名为「挂载皮肤中心 UI（高级 / 通常无需开启）」，并把"聚合包已自带、关掉它不会关掉皮肤"写进设置页描述；
  2. **junction 镜像自愈**：`existsSync` 跟随链接，悬空 junction 被判"不存在"→ `symlinkSync` EEXIST → 裸 catch 吞掉，这段"持久修复"会永久失效且无日志（本机实测 7 个死链接）。改为 `lstatSync` 判别 + 只在"是 junction 且目标消失"时删除重建 + 记录失败；
  3. **`captureSubagents`（默认 false）**：子代理会话重放父会话前缀，保存它等于重复入库。V3 头部新增的 `origin: subagent` / `delegationDepth` 让判定第一次可行（V2 无此字段 ⇒ 无法区分 ⇒ 一律保留）；`distillSession` 记录 `isSubagent`，preset 捕获与 host 面板计数用同一规则，避免角标报告"捕获永远不会做的工作"。config.md / agent.cordis.yml 已加开关；
  4. **导航索引降权**见上（即决策 4 的落地）。
- **回归**：`scripts/test-memory.mjs` 160 → **165**（新增 §29 子代理过滤 5 项：V3 头部标记、父卡入库而子卡不入、不写子卡 episode、`captureSubagents: true` 可回选、面板计数同规则）；文档断言数同步（`check-doc-consistency` 13 → 15 个锚点，四套件运行期计数：165 记忆 + 25 路由 + 7 握手 + 15 反代（第三批后为 191 + 28））。

## 2026-09 · 侧栏 401 的真正根因：SameSite=Strict cookie + 跨站 iframe → 主进程反代

- **上一轮没修好，原因是判断错了**。抓到 token 并让 iframe 加载带 token 的地址之后，实测（`debug.log`）证明导航确实发生了：
  `[render] iframe src -> http://127.0.0.1:3180/?token=…` 紧跟 `[iframe] load`，**但界面仍是 401 文本**。
- **根因**：dsh 的会话 cookie 是 `SameSite=Strict`（`sessionCookie()` 原文：`…; HttpOnly; SameSite=Strict`）。Obsidian 的侧栏是 **iframe**，顶层站 `app://obsidian.md`、框架 `http://127.0.0.1:3180` —— **跨站**。跨站子框架里 `SameSite=Strict` 的 cookie 既不会被存储也不会被发送，所以 303 之后的 `/` 请求依旧 401。这不是插件能靠"把 token 放进 URL"解决的（`authorizeIndex` 只在带 token 的那一次请求上生效，其余一律 401）。
- **解法：把 dsh 藏到内部端口，插件在主进程做反代**（`class DshWebProxy`）：
  1. dsh 以 `--port 0` 启动 → OS 分配内部端口；**代理监听用户配置的端口**（默认 3180），浏览器只跟代理说话，于是 cookie 的权威（`dsh-auth-<sha256(host:port)>`）稳定且"第一方"；
  2. 代理用 `http.request`（**不能用 `fetch`**——Host 是 forbidden header，会被忽略）以**公共权威**兑换启动 token，保存 cookie；
  3. 每个转发请求注入 `cookie` 并**把 `host` 改写成公共权威**（dsh 的 `requestAuthority` 取 `Host` 定 cookie 名与签名受众）；同时剥掉 `set-cookie`/`x-frame-options`/`content-security-policy`；
  4. `/api/` 前缀的 WebSocket 升级同样转发（客户端用 `new WebSocket(new URL('/api/remote.mux', location.origin))`，所以走代理自然成立）；
  5. `stop()` 关代理并清 cookie（token 随进程消亡）。
- **落地前先做了可行性实测**（一次性探针，全部通过）：权威匹配、首页 200 / 28884 字节含 `__DSH_BOOT__`、静态资源 200 / 516675 字节、`/api` 不再 401/403、`/api/remote.mux` 升级 **101**。
- **回归**：新增 `scripts/test-panel-proxy.mjs`（**15** 项：stub 上游复刻 dsh 的权威命名与 cookie 规则 → 兑换前 401 透传、兑换后 200、静态资源、上游看到的 Host 是公共权威、cookie 注入、升级 101、非 mux 路径拒绝、close 释放端口、外加 5 条"接线"断言）与重写 `scripts/test-panel-auth.mjs`（**7** 项**对真实 dsh**：内部端口 + token → 代理兑换 → 界面/资源/API/WebSocket 全通；未装 dsh 时 SKIP 退出 0）。
- **教训**：第一次诊断止步于"token 没传到位"，而日志显示 token 传到位了；**是 cookie 的 SameSite 语义**在跨站 iframe 里失效。判断"401 是鉴权问题"之后，必须继续问"凭证在这一层到底能不能带到"。

## 2026-09 · 侧栏认证握手：修掉 dsh 0.1.5 的 401 文本页

- **症状**：升级到 dsh 0.1.5 后，Obsidian 右侧栏里的 dsh 界面变成一行英文 `dsh web authentication required; reopen the URL printed by dsh web.`，而插件状态栏仍显示「服务已在端口 3180 就绪」——失败被"端口有响应就算好"的探测掩盖。
- **根因**：0.1.5 的 web carrier 引入了浏览器会话鉴权（`requestRejection`：先 Host/Origin 栅栏 403，再会话校验 401；`/api` 与根路径一视同仁）。只有用启动时打印的 `…/?token=…` 打开过、从而种下 `dsh-auth-<sha256(authority)>` cookie 的会话才能拿到 index。插件把 iframe 指向裸 root，全插件**不消费 token**，而 token URL 只出现在子进程 stdout。
- **修法**（`obsidian/main.template.js` 的 `DshService`）：
  1. `captureAuthUrl` 在 stdout 的 `data` 事件里**流式**匹配 token URL（不能事后翻 `logLines`——600 行环形缓冲会把早期 URL 挤掉），并忽略端口不匹配的 URL；
  2. `iframeSrc` = 持有 token 时用带 token 的地址，否则裸 root（兼容 0.1.5 之前 / cookie 已在 jar 中）；地址变化时 `plugin.refreshViews()` 让已打开视图重渲染；
  3. `resolveAuth(waitForToken)` 用**三态探测**（`ready`/`unauthorized`/`down`）判定就绪：401 不再算健康；`stop()` 清空地址（token 随进程消亡）；
  4. 视图新增 `unauthorized` 状态与专门的提示文案 + **「重启服务」**按钮（token 只能由重新 spawn 取得）。
- **`probeService` 的落点**：它必须访问 `http`，而 `new Function` 里的嵌入代码没有模板作用域闭包，所以实现放在嵌入 loader 的 body 内（多注入一个 `http` 绑定）并随 `return {…}` 白名单导出为 `MEMORY_ADMIN.probeService`；模板侧只做转发。
- **回归**：新增 `scripts/test-panel-auth.mjs`（**13** 项）。它把模板里**真实的** `captureAuthUrl`/`resolveAuth`/`iframeSrc` 抽出来求值（不是复刻），对着一台行为与 dsh 一致的 stub 服务打：裸 root 401 → token URL 303+Set-Cookie → 带 cookie 200 且含 `__DSH_BOOT__`；另测端口不匹配的 token 被忽略、无 token 需求的旧 dsh 仍走裸 root、死端口不报 ready。
- **对真实 dsh 0.1.5 的端到端验证**（一次性，已归档结论）：spawn 真进程 → 抓到 `?token=` → 裸 root **401** → 该 URL **303** + `dsh-auth-…` cookie → 带 cookie 拿到 **200 / 27 659 字节**含 `__DSH_BOOT__` → 去掉 cookie 仍 **401**（对照）。`main.js` 已重建并 `deploy-local`。
- **顺带修 `check-embedded-loader.mjs` 的自证问题**：改为从模板读取真实参数表与 `return {…}` 白名单、断言"白名单覆盖模板消费的每个 `MEMORY_ADMIN.*`"、并**自测**"抽掉任一被消费符号必须被发现"（此前它比对自己抄的那份名单，删掉模板里 5 个符号仍 exit 0）。

## 2026-09 · 安全修复：面板路由的信任边界与记忆卡片的静默损坏（评估 P0）

- **来源**：三路独立代码审计（[../project-assessment-2026-09-10.md](project-assessment-2026-09-10.md)）。审计的元结论是：**138 条断言测的是"grep 看得见的东西"和良构夹具上的纯函数**，而这次的四类缺陷（信任边界／输入类性质／资源上限／CI 内的真实端到端）恰好一条断言都没有；凡是它试图检查边界的地方，期望值往往是从实现自身推导出来的（自指式 oracle）。
- **P0-1 面板路由无鉴权 + 约束根由调用方指定**：`body.root` 直接就是约束根 ⇒ `pathInside(root, target)` 恒真；loopback 不是授权边界（任意网页可发 CORS 简单请求）。修复三件套：root 只在重启述 profile 的 vault（不同路径 403 `root not allowed`）；非 loopback `Origin` 一律 403（含 `Origin: null`）；配置了 `DSH_OBSIDIAN_FEEDBACK_TOKEN` 的实例要求 token（`X-DSH-Token`／`?t=`／body，定时安全比较）。**token 是可选的**：Obsidian 插件给 3180 实例设了它，用户自己的 3080 实例通常没有——那里由 Origin + root 锚定承担。
- **P0-2 `archiveMemoryFile` 零校验**：现在只接受 `.deepseek/<层>/…` 下 `.md` 常规文件，拒绝非 `.md`／目录／配置文件／`..`／vault 根；归档目录改为校验通过后才建（此前被拒请求会留下空 `.deepseek/archive/records/`，是实测验收时发现的）。
- **P0-3 frontmatter 写入的两个静默损坏模式**：`replace(span, text)` 的**替换字符串语义**会展开 `$$`／`$&`／`$'`／`` $` ``（`title: 关于 $$ 的表示` → `关于 $ 的表示`；`$&` 把整段 frontmatter 注入标题），而**空 frontmatter 体**让 `replace("", x)` 在偏移 0 插入、收尾 `---` 被推到文件中央。两者都由面板 ✅/❌ 按钮触发、都报"成功"。改为 `frontmatterSpan` + `replaceFrontmatter` 按**偏移量拼接**（两份自包含副本同步），空体／CRLF 均保持良构；`setHookField`／`setTopField` 不再给空体留空行。
- **P1-15 `install-into-profile.mjs` 静默 no-op**：insert 锚在 flow 风格的收尾 `]`，而仓库三个 patch 都是 block 风格 ⇒ 唯一的面板安装途径从未生效。改为末尾追加 block 项 + 写后断言。
- **P1-3 `/memory-panel/workspaces` 不可达**：root 门禁在路由分发之前，而面板裸 fetch 它 ⇒ 工作区下拉框永远为空。该分支前移。
- **P1-2 LinkServer 二次解码**：`URLSearchParams` 已解码，再解一次让含 `%` 的路径抛 `URIError` 且异常逃出请求监听器 ⇒ 点击永久挂起。删掉两处二次解码 + 整个 handler 包 try/catch。
- **回归**：`scripts/test-memory.mjs` 138 → **155**（新增 §26 写入器矩阵：`$$`／`$&`／`$'`／`` $` `` 四种 `$` 模式 × ✅、空 frontmatter、CRLF、无 frontmatter、span 精确性；§27 归档校验：笔记／目录／vault 根／配置文件／非 `.md`／`..` 全部被拒 + 真卡仍可归档）。新增 `scripts/test-panel-routes.mjs`（**25** 项路由断言）与 `scripts/check-embedded-writers.mjs`（求值 main.js 里**嵌入的那份** `memory-admin.mjs` 并跑真实写入，同时断言嵌入源码 == 仓库源码）。变异验证：拆掉两道守卫，6 条断言立刻失败；注入嵌入漂移，stale-bundle 断言失败。
- **`check-doc-consistency.mjs` 升级**：改为读各套件**运行期**打印的 `__CHECKS__ <passed>/<total>`，不再正则数源码调用点（实测 152 调用点 vs 155 执行，且看不到提前退出）。
- **现场记录（本次实施期间发生并已复原）**：首轮真实验收跑在**尚未部署修复**的已安装 profile 上，把 vault 根目录的 `临时.md` 真归档了一次（已搬回原位、时间戳不变）；被拒请求留下的空 `.deepseek/archive/records/` 已删除；误把 `dsh/host/hook-frontmatter.mjs`（re-export 文件）覆盖到 profile 的扁平副本导致 boot 失败，已用 `dsh/preset/hook-frontmatter.mjs` 复原并随 `deploy-local` 对齐。**教训**：验收必须跑在已部署的新代码上，或先显式记录"当前部署版本"。

## 2026-09 · 适配 dsh 0.1.5 会话格式 V3（同一会话两份日志）

- **触发**：宿主升级 dsh 0.1.1-rc.2 → **0.1.5-rc.1**，web 插件升级到 `@linxin666/dsh-web-all@0.3.20`（旧 `dsh-web-ui-all` 已废弃改名）。上游 release notes 明确：*「会话数据格式升级至 V3……自定义日志读取器需适配 V3」*。完整评估与取证见 [../dsh-0.1.5-adaptation.md](dsh-0.1.5-adaptation.md)。
- **格式事实（本机实测）**：迁移**按需触发**（会话被打开/恢复时），产出 `session.v3.jsonl.zstd` 并**保留** `session.jsonl.zstd`；新会话只写 V3。所以"同目录两份日志"是长期状态。V3 仍是多帧拼接、无字典的 zstd；会话头行仍是第一帧的 `{type,id,cwd,createdAt}`（多一个 `version: 3`）；`user/message`／`assistant/message`／`session/title` 事件名与 `data.source.kind === "user"` 判据不变；逐块流事件（`assistant/chunk`、`*-chunks`）被 `assistant/message.data.stream[]` 取代，事件量更小。⇒ `scanZstdFrames`／`decodeZstdSessionLog`／`distillSession`／`pairMessages` **均无需改动**。
- **真实缺陷**：`findSessionLogs` 的判据只有 `endsWith('.jsonl.zstd')`，两份日志都命中。捕获路径会把同一会话扫两次，并让 `sessions[id].fingerprint` 在 V2/V3 之间来回覆盖（`lastSeq` 增量与面板角标失真）；索引路径让同一会话占掉「最新 20 份」的两个名额、问答对重复进注入预算。
- **修法**：`findSessionLogs` 内新增两步——`sessionLogKey(path)` 取会话身份（**上溯到第一个非 `sessions` 根祖先目录**，即 `<projectKey>/<session-id>/` 里的会话目录；扁平 `<id>.jsonl.zstd` 布局回落到文件名），`selectAuthoritativeLogs(logs)` 每个会话只留权威版本：**先显式优先 `.v3.` 变体**（迁移件才是活的；两者 mtime 可能落在**同一时间戳刻度**上，只看 mtime 会在同刻写入时选错——这正是回归测试第一次跑出来的失败），再按 mtime 取新。去重在 `slice(0, maxFiles)` **之前**完成，`maxFiles` 语义仍是"至多 N 个会话"。结果列表保持 mtime 降序。两份自包含副本（`math-memory.mjs` 与 `memory-admin.mjs`）同步修改，`countUncapturedSessions` 与 `runSessionCapture` 自动共用同一判据。
- **回归**：`scripts/test-memory.mjs` 126 → 138 项（新增 12 项 V3 断言：键推导与 V2/V3 一致、成对折叠、`maxFiles` 按会话计数、V3 事件蒸馏、捕获以迁移件为准且落盘有序、删掉 V3 后回落到 V2 原件）。既有 capture/capture-scan 夹具改为真实 `<session-id>/session.jsonl.zstd` 目录布局（此前是扁平文件，会与新判据撞键）。
- **顺带（非记忆系统）**：客户端面板 `dsh.client.inject` 声明改用 0.1.5 实际存在的包名；皮肤中心可选挂载补注释说明其在聚合包时代已冗余（行为不变）。
- **既有失败（非本次引入）**：`npm run qa` 真实 vault 探针 9/12——探针只读 vault 的 markdown、只用 `note-tools.mjs` 纯函数，不读会话日志；失败源于 vault 内容漂移（`episodes/index.md` 成为高分命中并顶掉"弱信号"控制项）。详见 adaptation 文档 §3.6/§6。

## 2026-09 · 会话扫描不再全量解码（修「整机卡顿/打字几秒才显示」）

- **症状与定位**：用户报「界面很卡，打字要几秒才显示」。插件 `debug.log` 里 `[memory-view] onOpen start` 到 `render start` 之间有 **45.4 s** 空档——`onOpen` 中同步调用 `refreshCaptureBadge()` → `countUncapturedSessions`。Obsidian 插件运行在渲染进程，`readFileSync`/`zstdDecompressSync` 全是同步的，于是整个界面（含编辑器输入）在这段时间完全冻结。
- **根因**：`countUncapturedSessions`/`runSessionCapture`（`memory-admin.mjs` 与 `math-memory.mjs` 各有一份）先用 `findSessionLogs(sessionsRoot, CAPTURE_SCAN_LIMIT=100000)` 取**全部**日志，再对每份都 `readFileSync` + `decodeSessionLog`（全量 zstd 解压 + 逐行 JSON.parse），**之后**才比对 `sessions[id].fingerprint`——本该最先起作用的廉价跳过被放在了最贵的工作之后。而会话归档按 `<cwd 编码>/<session-id>/` 分目录，本机 389 份日志里只有 40 份属于本 vault：**约 98% 的解码结果被 vault 过滤直接丢弃**。实测单次 count **48 641 ms**、capture **51 416 ms**。
- **修法（三处）**：
  1. `readSessionHeader(path)`：只读头部 64 KiB、只解压第一个 zstd 帧，取出会话头行 `{type,id,cwd}` 做归属判定。同一存储读全部头部 **591 ms** vs 全量解码 **34 078 ms**；且它对路径写法差异（`D:\…` 与 `D:/…` 都会出现）天然免疫，比按 `projectKey` 反推目录名更稳。
  2. marker 增加 `scanned`：`日志绝对路径 → {fp, inVault, pending}`，与 `sessions` 并存（`schemaVersion` 保持 1，故旧 marker 无损迁移）。未变化的日志只 `stat`、永不重读；外部工作区日志特征化一次后永久跳过。`capture` 路径遇到 `pending:true` 记录会**照常解码**，所以缓存绝不会吞掉一次待写增量。
  3. `count` 路径会把 `scanned` 写回（它是会话日志的纯函数缓存），但 `persistCaptureState(..., keepDiskSessions=true)` 会重读磁盘并让**磁盘上的 `sessions` 胜出**——Obsidian 与 dsh host 路由可能并发写同一文件，而 `sessions.lastSeq` 一旦丢失会导致对话尾巴被重复追加。
- **兜底**：头部读不到时（首帧 > 64 KiB、文件被截断）**不缓存** `inVault:false`，改为回退全文解码判定——错误缓存会让该会话永久漏捕。
- **顺带修 `buildDialogueIndex`**：原先在**全局最新 20 份**里筛本 vault（先解码后过滤），既白解码别的工作区，又可能让索引几乎为空。改为先按头部筛出本 vault 最新 N 份再解码：3 974 ms → **590 ms**，本 vault 会话真正进索引（15 来源 / 39 问答）。`getDialogueIndex` 的失效指纹同步改为对**同一筛选结果**计算，避免别的工作区变化无法触发重建。
- **插件侧**：`main.template.js` 的嵌入 loader 需多注入 `openSync/readSync/closeSync`（`new Function` 参数表 + 实参 + `require('fs')` 三处，缺一处即运行期 ReferenceError）；未保存角标改到 `setTimeout(…, 0)`，冷启动扫描不挡首绘。
- **回归**：`scripts/test-memory.mjs` 118 → 126 项（扫描缓存不变量 + 超大首帧回退；本轮 V3 适配再增至 138 项）；断言数与 7 处文档锚点同步。`main.js` 已重建。

## 2026-08 · 自动保存对话落地（obelisk-comparison.md §5，版本 0.7.3）

- **背景**：对照 Obelisk 定位最大差距「该记的没记」——episodes 证据层此前只靠模型三写自觉，会漏。实证解码真实会话日志确认：思考（reasoning）是独立事件 + assistant 内容块，`contentText` 天然排除；会话有稳定 `id` + 每事件单调 `seq`。
- **`distillSession`**（`math-memory.mjs`）：加 `seq`/`createdAt` 字段 + `opts.userClip/assistantClip`（dialogue index 维持 500/320，capture 用 4000/4000）。
- **新增对话保存**（`math-memory.mjs`）：`localDateFromMs` / `planSessionDelta`（按 seq 算增量）/ `renderConversationTail`（尾截断）/ `readCaptureState` / `runSessionCapture`（扫 sessions → 解码 → vault 过滤 → 增量 → 写 `episodes/<date>-<sessionId>.md` → 更新 index → 写 marker）+ `appendEpisodeIndex`。
- **配置贯通**：`sessionCapture`（默认 true）进 `config.md`/`agent.cordis.yml`/`parseMemoryConfig`/`normalizeConfig`；`MemoryEngine.captureNow()`（节流 60s、fail-closed），在 `apply` 启动时 + `system-prompt/assemble` 时 `setTimeout` fire-and-forget 触发。
- **粒度**：整场对话（user + assistant 正文，reasoning 排除）；单消息 ≤4000、单会话 ≤24000，尾截断保留最新。
- **幂等/续接**：marker = `cache/captured-sessions.json`（`schemaVersion` + `session.id → { lastSeq, fingerprint, file }`），只追加 `seq > lastSeq` 的 delta；文件指纹变化即重扫（续接旧会话也补新尾巴）。
- **回归**：`scripts/test-memory.mjs` 104 → 118 项（distill 排除思考/带 seq、planSessionDelta、尾截断、日期格式、真实 zstd 端到端、vault 过滤、marker、续接增量、capture-toggle 开关往返）；断言数与 README/ARCHITECTURE/handoff/docs-memory-README 同步；版本 0.7.2 → 0.7.3。
- **双面板 UI 落地**：`memory-admin.mjs` 新增 host-agnostic 捕获核心（`runSessionCapture`/`countUncapturedSessions`/`readCaptureState`/`setSessionCapture`/`readSessionCaptureEnabled`，含 zlib 解码，与 math-memory 同步）；Obsidian 侧 `main.template.js`（MEMORY_ADMIN 加载器注入 `zstdDecompressSync`/`dirname`，设置页「自动保存对话」toggle，MemoryView「立即保存对话」按钮 + 未保存角标）；dsh web 侧 `math-memory-panel.mjs`（`/memory-panel/session-capture` GET/POST + toggle 路由）+ `client-panel`（开关/按钮/角标）。`main.js` 与 `lib/client.js` 已重建。

## 2026-08 · Obelisk 对照与「捕获确定性」提案（obelisk-comparison.md，待拍板）

- **背景**：调研成熟 agent 记忆系统 [Obelisk](https://github.com/tommy0103/obelisk)（SQLite+Litestream 的持久化活动记忆 + 确定性工作流），对照我们的数学语义记忆，定位最大差距。
  > ⚠️ **2026-10-16 更正（原文不改写，只加此注）**：其中的 **Litestream** 说法是错的——Obelisk 无 S3 / 复制 / 备份机制，实际是单个本地 SQLite ＋ WAL ＋ writer lease。更正与证据见 `memory/references.md` §11、`memory/obelisk-comparison.md` §1。
- **产出**：新建 `docs/memory/obelisk-comparison.md`（未改代码）：对照表 + 「捕获确定性钩子」具体方案——把「按需三写」补一个确定性会话落盘（复用已有 `$DSH_HOME/sessions/*.jsonl.zstd` 全量日志 → append 进 episodes），幂等 + 三触发候选（session-close 钩子 / Obsidian 启动 sweep / system-prompt 组装增量），评估为 P0。
- **入库**：`references.md` §11 新增 Obelisk（URL、机制、映射、不适用部分）。
- **登记**：`README.md` 导航/状态表、`handoff.md` §7 下一步候选同步。
- **待办**：三点待用户拍板（触发时机 / 落盘粒度 / 是否默认开），拍板后再动代码。

## 2026-08 · 记忆纠错与确定性自维护落地（self-correction.md P1–P5，版本 0.7.2）

- **P1a**（`note-tools.mjs`）：新增 `isRecallEligible()`，`note_recall` 排除 `status: superseded` 与 `duplicate_of` 非空的卡（旧卡只留作证据、不再当活跃候选）；`classifyVaultDoc` 补 `.deepseek/archive` 跳过。
- **P1b**（`memory-admin.mjs`）：`wrong` 反馈改为 `success_rate = min(×0.5, 0.35)` + 降一级 `verified`（user-confirmed→cross-referenced→single-source）+ 写 `last_wrong`/`needs_review`。
- **P1c**（`note-tools.mjs`）：检索打分 `0.85/0.10/0.05 → 0.75/0.10/0.15`（命名常量 `RECALL_BM25/CJK/PRIOR_WEIGHT`），纠错信号对排序影响从 ~3% 提到 ~10%。
- **P2**（`math-memory.mjs`）：体检新增「待重审」段（`needs_review`/`last_wrong` 卡），返回 `pendingReview`。
- **P3**（`math-memory.mjs` + 配置）：新增 `autoArchive` 开关（默认 off，`config.md`/`agent.cordis.yml`/`parseMemoryConfig`/`normalizeConfig` 贯通）；体检确定性把「零使用 + >90 天陈旧 + 非确认」卡移入 `archive/records/`（`moveCardsToArchive`，移动非删除，索引链接同步改写）。
- **P4**（`math-memory.mjs`）：体检给重复对的冗余侧确定性写 `duplicate_of: [[保留方]]`（`setTopFieldText`），检索据此去重。
- **P5**（`note-tools.mjs` + `math-memory.mjs`）：`note_strategy` 加 verified 先验、跳过 superseded、记录命中统计；体检读取策略卡顶层 `uses/success_rate/verified`（hook 缺省回退到顶层）、回写顶层 uses/last_used（`syncTopLevelStatsToCard`）、确定性 `candidate→active`（uses≥3 且 rate≥0.6）。
- **回归**：`scripts/test-memory.mjs` 90 → 104 项；断言数与 README/ARCHITECTURE/handoff/docs-memory-README 同步；版本 0.7.1 → 0.7.2（package/manifest/package-lock/README/README.zh/handoff/CHANGELOG）。
- **待办**：真实 E2E 与 Obsidian 本机部署验收仍留用户侧；`autoArchive` 默认 off，用户可自行在 `config.md` 开启。

## 2026-08 · 记忆纠错与确定性自维护提案（self-correction.md，待拍板）

- **背景**：逐行审查记忆系统的纠错链路后，确认四个具体缺口——`superseded` 卡不降权、`❌` 反馈惩罚弱且不降 `verified`、纠错信号在检索里权重只有 5%、语义纠错无确定性兜底；并调研 OpenViking（Volcengine 开源「Self-evolving Context Database」）的强度/遗忘/巩固模型。
- **产出**：新建 `docs/memory/self-correction.md`（提案，未改代码），五条改动方案 + 评估与取舍：P1 纠错进检索三件套（superseded 排除 / wrong 降 verified+惩罚更陡 / hookPrior 权重 0.05→0.15）、P2 待重审清单、P3 低效用卡确定性自动归档（默认 off）、P4 duplicate_of 标记 + 检索去重、P5 strategy 卡纳入统一生命周期。
- **入库**：`references.md` §10 新增 OpenViking（URL、机制、映射、不适用部分）。
- **登记**：`handoff.md` §7 下一步候选、`README.md` 导航/状态表、`design.md` §10 已知局限同步。
- **待办**：两条争议点待用户拍板（`❌` 是否降 `verified`、自动归档默认开关），拍板后再动代码。

## 2026-08 · 基准 E2E 实测 + 两处修复

- **实测**：基准套 B（8 维度）用 deepseek-v4-flash 跑通，**8/8 PASS**（总 ~256K tokens：input/output 分项 + cacheRead 都记入 baseline）；基线快照与 session log 归档在 `scripts/qa/runs/run-*/`。
- **修 `e2e.mjs` OOM**：原 `DSH_SESSIONS_ROOT` 指向用户真实 `$DSH_HOME/sessions`，对话索引扫描/解码真实会话日志（含长会话）触发 `JavaScript heap out of memory`；改为指向临时空目录 `tmpDir/sessions`，基准不再扫真实会话（对话索引不属于基准考察范围）。
- **修 `e2e.mjs` spawn stdio**：从文件 fd（`openSync`）改为 pipe + 事件回写 service.log（更稳；排查 OOM 时顺带）。
- **修 `benchmark-cases.json` 案例 6 断言**：`mustNotContain ["子列","对角线"]` 过严——agent 用 Egorov 定理正确回答"a.s. 蕴含依测度"，其证明合法提到"子列"，被误判 FAIL；改为 `mustNotContain ["不蕴含","不一定"]`（只拦错误方向）。
- 实测发现（记录，非阻塞）：案例 1 agent 会先 `ask_user_question`（捕获策略 idea 档 ask 触发），harness 按"合法终态"处理、断言在提问前已满足——后续可考虑在基准中禁用 ask 或给"捕获档位 off"的专用 config。

## 2026-08 · 策略层落地（strategy-layer.md 实现）

- 实现策略层（`strategy-layer.md`）：strategy 模板（`strategy/_README.md` + `strategy/index.md`）+ working.md 模板 + `note_strategy` 工具 + working.md 注入 + AGENTS.md 策略层路由 / iterative retrieval / 策略卡纪律（templates-manifest 注册三份新模板）。
- `note-tools.mjs`：新增 `RETRIEVE_TARGETS` 枚举、`classifyVaultDoc` 的 strategy 分支（+ working.md skip）、`composePassage` 的 strategy 分支、`strategySurface`/`strategyMoves`/`strategyRetrieve`/`strategyAbstraction` 解析器、`note_strategy` 工具（difficulty 主匹配 + BM25 对 difficulty/move/abstraction 打分）。
- `math-memory.mjs`：`buildMemorySection` 注入 working.md（≤500 字符、空则跳过）；`AUDIT_CARD_DIRS` 纳入 `strategy/`。
- 回归 85→90（classify strategy / working 注入 / strategy 解析 ×3）；main.js 重建。

## 2026-08 · 基准搭建（benchmark.md 部分实现）

- 建**仿真 vault** `scripts/qa/benchmark-vault/`（15 文件：抄书式/方法卡/stub/备忘四种风格 + .deepseek 的 records/hook/theorems/templates/episodes/strategy/inbox/notation/profile，冻结 ground truth，只留数学统计）。
- 新增 `scripts/qa/seed-probe.mjs`（零 token 套 A）：note_recall + note_strategy 双路 ground-truth 断言（8/8 PASS）。
- 新增 `scripts/qa/benchmark-cases.json`（套 B，6 维度各 1 题：换说法/抽象层级/策略召回/溯源/防幻觉/适用性陷阱）；`e2e.mjs` 扩展写 `qa/runs/<runId>/baseline.json`（git commit + 逐用例 verdict/trace/cost + summary）。
- `run.mjs` 改为「seed-probe → engine-probe（可选）→ e2e（可选）」。
- `e2e.mjs` 扩展：多轮（`followup`）+ 会话后 vault 检查（`vaultCheck`）+ session log 归档（复制本次运行新产生的 `.jsonl.zstd` 到 `qa/runs/<runId>/sessions/`）；8 维度用例齐（维度 7 多轮续接、维度 8 写回 vaultCheck）。**待做**：真实 token E2E 实测（留用户本机跑）。

## 2026-08 · 策略层设计规格（strategy-layer.md，提案）

- 入库并蒸馏 4 篇检索对齐文献（Dual RAG / QueryLink / HyPE / MemSearcher，共 19 篇、19 篇全蒸馏），跨论文综合见 `literature/notes/retrieval-alignment-2026-08.md`。
- 与用户讨论收敛出「策略层」设计，写 `docs/memory/strategy-layer.md`（**提案，待拍板**）：方法层（strategy 卡：difficulty 主轴 + domain 软轴 + move→retrieve + 抽象阶梯 + not_applicable_when）+ 工作记忆（working.md 覆写草稿）+ iterative retrieval（≤1 次 note_strategy + ≤4 步）+ 审计驱动 promote/demote（复用现有 hookPrior）。
- 核心结论：现有 note_recall 是 document-level retrieval，缺「方法/思路/技巧」的策略层；四个 gap（lexical/semantic/abstraction/procedural）中后两个必须靠新增一层解决，而非继续在检索器上打补丁。
- 研究用户真实 vault（`D:\Obsidian笔记数据库`）的四种笔记风格（方法卡 / 抄书 / 随手备忘 / 结构化备忘），据此补两条设计：①策略层的「候选沉淀」要把**内嵌技巧 callout + 用户备忘 bullet** 当输入源（不只 hook 字段）；②**用户自留备忘区**与 agent 的 `.deepseek/inbox/` 并存、用途不同，不混为一谈。
- 写 `docs/memory/benchmark.md`（**提案，待拍板**）：两套分层（引擎探针零 token + 端到端真实 token）、8 维度、仿真 vault（四种风格 + 异构 + 噪声、只留数学统计、冻结 ground truth）、baseline.json 记录格式——解决"ground truth 绑真实 vault 会腐烂"的旧痛点。
- 未改代码；`docs/memory/README.md` 与 `handoff.md` §7 已登记两个提案为「下一大改」。

## 2026-08 · 记忆陷阱防御（MemTrapBench + AdaptiveMem 本土化）

- 依据新入库文献 MemTrapBench（arXiv:2608.20202，见 `literature/`）：「忠实记录 + 语义相关 + 已验证」的记忆仍可能在「使用」阶段锚定推理（Reasoning Fixation）或扭曲信念（Belief Distortion），让「有记忆」比「无记忆」更差；推理期 prompt（AdaptiveMem）即可显著缓解。
- **AGENTS.md §5 新增「记忆适用性（防记忆陷阱）」**：四风险（任务边界 / 认知偏差 / 创伤 / 信念扭曲）+ 决策流程（锚定最新 query、冲突时优先客观真值 + 当前 query + 最小上下文）；§8 认知锚定补「记忆是辅助不是指令」；§8 反馈链接新增 `🔁 不适用`。
- **注入引擎**（`math-memory.mjs`）：`buildMemorySection` 每轮注入「记忆是候选不是指令」适用性纪律 + 信念扭曲兜底；链接模板新增 `action=inapplicable`。
- **`note_recall`**（`note-tools.mjs`）：工具描述与结果渲染补「读前 2-3 条核实适用性——相关 + 已验证 ≠ 适用于本题」。
- **反馈闭环**（`memory-admin.mjs` + `main.template.js`）：新增 `inapplicable` 动作——「记忆正确但本题不该用」只记 `last_not_applicable` 标记，**不降** success_rate/verified（避免一次误用把正确技巧整体降权，对应 Trauma 陷阱）。
- **`lit-import.mjs` 修复全量覆盖 bug**：原实现从源 BibTeX 重写 `.index.json`/`.manifest.json`/`library.bib`/`index.md` 自动块，用「只含新论文的子集源目录」导入会清空已有条目；现改为按 citekey 增量合并（`library.bib` 只追加缺失 @entry），并用真实子集源目录验证幂等。
- **文档**：`docs/literature.md` 新增「新增单篇文献 SOP」；回归断言 83→85（新增「注入含适用性纪律」+「inapplicable 不降级」两项）。
- **皮肤中心加固**：`skinCenterMountable` 收紧为检查「`dsh-client-ui-skin-center` + `dsh-client-ui-web-ui-settings` 两个具体包」而非「web profile 目录存在」；degrade 皮肤禁用块从硬编码 11 id 改为读取 `$DSH_HOME/cordis.patch.yml` 动态生成（新增/改名皮肤自动覆盖，无需再维护列表）；`check-skin-fallback.mjs` 改为断言基础 profile 零 @linxin666 挂载。

## 2026-08 · 面板小项收尾（方案 A）

- `settings.section` 显示名改对字段 `label`（之前误用 title/locale），面板现名「记忆面板」。
- 面板顶部增加「工作区下拉」（宿主新增 `GET /memory-panel/workspaces`，注入 workspaceRegistry）+ 手动输入。
- Obsidian 插件（方案 A：保持两实例）新增命令「在 dsh web 打开记忆面板」与设置 `memoryPanelUrl`（默认 3080），用 electron.shell.openExternal 打开主 dsh web；notes profile 仍保持独立/fail-closed。
- `npm test` 82/82 全绿，main.js 重建。

## 2026-08 · Phase 2b（dsh web 记忆面板）

- 客户端包 `dsh/client-panel/`：`src/index.jsx`（React 面板，settings.section 槽位：vault 路径输入 + 记录/模板/备忘录/体检 + ✅/❌/归档）+ `build-client.mjs`（esbuild → `window.__ModuleLoader__.load`）+ `install-into-profile.mjs`（装进 web profile + insert cordis.patch.yml）。
- 装配机制：web profile 的 `dsh.profile.bundles` 里 `dsh-web-ui-all` 聚合各 `dsh-client-ui-*`；本面板作为独立包 insert 进 `profiles/web/cordis.patch.yml`（host 半 index.mjs 挂 /memory-panel/*，client 半 client.js 挂 settings.section）。
- 已实测：主 dsh web（3080）Settings 出现记忆面板，填 vault 路径后能拉取 `/memory-panel/state`。
- 遗留小项：settings.section 的显示名未接 i18n（按钮无名字，纯外观）。

## 2026-08 · Phase 2a（host 面板路由）

- 新增 `dsh/host/math-memory-panel.mjs`：host-plane 插件（inject webServer），挂 `/memory-panel/*` 路由（loopback-only + pathInside 门控），复用 `memory-admin.mjs`：state / feedback / archive / capture-policy / archive-episodes。
- 接线：`install.mjs` 与 Obsidian bootstrap 把 `memory-admin.mjs` + `math-memory-panel.mjs` + `hook-frontmatter.mjs` 写进 profile 目录；`notes-assistant.patch.yml` 挂载 `math-memory-panel`；`npm test` 增语法检查。
- 冒烟：profile 启动后 `GET /memory-panel/state` 返回 `{ok:true,state:{...}}`。
- 剩余：Phase 2b 客户端面板（settings.section 槽位）。

## 2026-08 · Phase 1 解耦（host-agnostic core）

- 新建 `dsh/host/memory-admin.mjs`：把 Obsidian 插件里的确定性记忆操作 + 面板数据层抽成纯 node:fs/path 函数（pathInside/setHookField/setTopField/setCapturePolicyMode/applyFeedback/archiveMemoryFile/archiveOldEpisodes/parseMemoryFrontmatter/titleOf/daysSinceText/collectMemoryState/readAuditText/FEEDBACK_MESSAGES），hook 解析器与 capture-policy 模板改为注入。
- 接入构建：`build-obsidian.mjs` 嵌入该文件；插件 `MEMORY_ADMIN` 加载器（import/export 剥离 + 注入 fs/path）；插件本地同名函数全部改为别名/薄封装，消除重复。
- 冒烟验证：加载器 eval 后 13 个导出可用；`npm test` 82/82 全绿；main.js 重建。

## 2026-08 · 记忆系统强化第二轮（recency + 模板/记录 schema + QA 验收）

- `hookPrior` 增加新近度项（90 天线性衰减，Belief Memory λ^τ 推广到 records），权重 0.45/0.25/0.20/0.10。
- records 模板新增 `confidence` 字段与「可修订记录（置信与备选）」规则；templates 维护规则补定理表聚合/按定理重选模板/解题步骤为实质性推理；profile 补静态/动态标注；AGENTS.md §8 环境变量旧名改 `DSH_MATH_MEMORY_LINK_URL`，三写补去重与备选、§4 补定理表聚合与条件演化门。
- 回归 81 → 82；main.js 重建。
- QA 验收：`npm test` 82/82 全绿；引擎探针 12/12 PASS（真实 vault `D:/Obsidian笔记数据库`）；`qa:e2e` 尝试运行但 dsh 服务启动即退（exit code 1）——需用户侧模型凭据/余额/环境，复跑命令见下。

## 2026-08 · 记忆系统强化第一轮（promote/demote + 热度归档 + 反模式 + 被动信号）

- 依据 14 篇文献综合评估（literature/notes/memory-system-review.md）落实高优先级改进。
- note_recall：hook 先验改为 verified/success_rate/uses 三因素（`hookPrior`，promote/demote）；检索统计新增 `__meta__`（总调用/空结果）。
- 体检：新增 反模式（weak + artifact 失败卡）、低效用归档候选（热度三因素排序）、检索健康（空结果率）；stats 重置同步清 `__meta__`。
- AGENTS.md：三写补自动链接、Refine 步、promote/demote 说明、反模式/归档候选/检索健康处理规则、检索粒度纪律。
- 回归 75 → 81；main.js 重建。

## 2026-08 · 仓库文档大改（结构收敛 + 漂移清零 + 一致性守卫）

- 背景：审查发现根目录与 `docs/memory/` 两份文档集存在事实漂移（测试断言数在 README/ARCHITECTURE/TESTING 各写 63/70/75）、导航缺口（`docs/memory/README.md` 漏列 control-panel/testing/handoff）、两个孤儿文档（根 `docs/archive/REFACTOR-PLAN.md`、根 `TESTING.md`），以及双 changelog 的双写负担。
- 改动：断言数统一为真实值 75（以 `scripts/test-memory.mjs` 的 `check()` 数为准）；README 双语旧身份 `obsidian`→`notes-assistant`；design.md 注入段名改 `dsh-math:memory`、删除「hook schema 无版本常量」这一已失效局限；env 旧名改新名并注明兼容。
- 结构：`docs/archive/REFACTOR-PLAN.md` 加历史档案横幅退役；根 `TESTING.md` 并入 `docs/memory/testing.md`（新增「本地验收手册」节）；`docs/memory/README.md` 导航补齐 3 份；根 CHANGELOG 定位为发布摘要，记忆细账只进本文件。
- 守卫：新增 `scripts/check-doc-consistency.mjs`（断言数与代码实测自动比对），接入 `npm test`，从机制上防止数字漂移复发。

## 2026-08 · 皮肤中心在 obsidian 界面不可见（挂载宿主补齐）

- 症状：用户实测 obsidian 内嵌 dsh 界面找不到皮肤中心与透明度调节；boot manifest 里 `ui-skin-center` 正常加载。
- 根因：皮肤卡片向 `web-ui.plugin.item` 槽注入，而渲染该槽的「Web UI 插件」分组卡由 `ui-web-ui-settings` 提供——profile 只挂了 `ui-skin-center`，卡片注入了槽却无人渲染（主 web 界面能见是因为 web-ui-all 全家桶带着宿主）。
- 修复：`cordis.patch.yml` 补挂 `ui-web-ui-settings`（纯 UI：设置页分组卡 + loopback 设置桥，无 agent 工具）；无 web profile 可镜像时，降级 fallback 块同步禁用该条目保证可启动。入口：设置 → 插件 → Web UI 插件 → 皮肤中心。
- 教训：dsh-web-ui 家族插件卡片不自我渲染——挂卡片前先确认「渲染该槽的宿主」也在 profile 里。

## 2026-08 · 记号体系（notation system）：收集 → 统一 → 维护

- 背景：此前记号只被「被动保留」（§0 一句），profile 的记号节长期空置；用户指出「用户一开始未必有统一习惯，需要 agent 协助打磨」。
- 载体：`memory/notation.md`（已采纳/候选/已否决三表 + 修订历史；每条带出处；同符号跨领域分表）；模板三路安装（Obsidian bootstrap / npm 安装器 / deploy-local）。
- 协议（AGENTS.md §2）：收集不打扰（新用法即记，带出处）；统一是核心——发现不一致提「现状两例 + 推荐记号 + 取舍理由」，ask_user 确认后入已采纳；用户无统一习惯时先观察多次用法再提、不过早强制；维护——偏离温和提醒一次、换记号走 ~~旧~~→新（日期）。
- 注入：`buildMemorySection` 新增「记号体系」段（≤800 字符，缺失时不注入）；回归 +1（fixture 断言注入）。

## 2026-08 · 回复质量原则与捕获策略补强（prompt 层 + 设置页 UI）

- **学习对话原则**（AGENTS.md §8）：直觉先行、认知锚定（新内容与用户已有笔记挂钩并点明关系）、难度自适应（拿不准就问「直觉版还是严格版」）、苏格拉底式纠错（先反问引导一轮再直接纠正）、学习场景适度展示思路、低频检查性收尾、陌生记号定义；persona 同步「学习伙伴」定位。
- **捕捉协议补强**（AGENTS.md §6）：ask 档提案必须含「一句话想法 + 为什么值得捕捉 + 拟写入类型与关联条目」；auto 档写入后回复末尾注明「已捕捉：<标题>」（用户可见 auto 写了什么）；fact/preference 的 ask 档与想法提问合并，每轮最多一次。
- **设置页捕获策略 UI**（main.template.js）：三个下拉框（idea/fact/preference × ask/auto/off，含效果说明文案）→ `setCapturePolicyMode` 主机侧最小 diff 写回 `capture-policy.md`（刷新 updated 日期；文件缺失时以内嵌模板补建）。设置页与面板编辑、文件直改三入口等效。

## 2026-08 · 检索 v3 自动探针与真实会话端到端验收

- 零 token 引擎探针 `scripts/qa/engine-probe.mjs`（本机脚本，12 组 ground-truth）：发现并修复「无答案查询仍得 0.9+ 自信分」缺陷——`note_recall` 命中新增 `coverage`（查询词覆盖率，<0.35 判弱信号），AGENTS.md 同步；修复后 12/12 PASS。
- 真实会话 E2E（真实 web 服务 + obsidian preset，4 题）：note_recall 均为首选入口；蒸馏查询格式正确；「读前 2-3 篇核实」执行；「改写重试一次」在无答案题真实发生；模型自行引用 coverage 阈值判弱命中并**明说没有、不编造**。4/4 通过（证据详见 retrieval-v3.md 验收节）。
- 教训：dsh-headless 不装配 agent preset，不能作为本插件的验收路径。

## 2026-08 · 检索 v3 S6：审计结构校验

- `buildAuditReport` 新增确定性结构检查（只查 records 卡）：① 缺 `source`；② `source`/`related` 里的 wikilink 目标在 vault 内不存在（断链，候选路径含 episodes/records/topics/templates/inbox）；③ `records/index.md` 存在但缺该卡行（未入索引）。
- 报告注入「结构校验：缺 source N 张（…）；断链 M 处（…）；未入索引 K 张（…）」行（前三名，有界），返回对象新增 `structural` 计数；AGENTS.md 体检段增兜底规则——三写第 2 步从纯自律变成「自律+体检兜底」。
- 回归 +4（缺 source/断链/未入索引/报告行），总数 55 → 59。

## 2026-08 · 检索 v3 S5：导航式注入（移除逐轮召回）

- 删除「本轮记忆召回」段（2200 字符/轮）与全部召回语料机制：`buildRecallIndex`/`rankRecall`/`recallDocsFor`/`recallTextFor` 及 `recallEnabled/recallTopK/recallMaxChars` 配置、`#recallCache`；
- 系统提示只保留导航层（profile/topics/records/templates/episodes/inbox 摘要 + dialogue 线索 + 体检），「相关内容」全部按需用 `note_recall` 拉取——注入语义与工具检索同一套排序，不再有两套打分；
- memo 相关性提醒（memoDigest 的 relevance 阈值）保留——那是提醒机制而非召回；
- 回归：召回排序断言退役（被 note_recall 的 BM25 测试取代），新增导航断言 3 项（导航层存在/无召回段/总长有界 ≤18000 字符）。

## 2026-08 · 检索 v3 第一批（S1 统一入口 + S2 BM25 + S3 精读协议）

### 背景

依据 AgentIR/RaDeR/LeanSearch v2 三篇论文与端到端审视（retrieval-v3.md v2 提案），用户确认「现状可推倒重来，优先正确且快速，token 花在刀刃上」。

### S2 BM25 打分器

- `bm25Score`/`computeCorpusStats`/`rankBm25`（k1=1.2, b=0.75）：词频饱和、IDF、长度归一；note_retrieve 打分与召回注入排序两处替换 overlap 系数（`weightedOverlap` 仅保留给 memo 相关性阈值——需要 [0,1] 有界刻度）。

### S1 统一入口 note_recall

- 一次 `listNotes` 遍历同时覆盖用户笔记与 `.deepseek` 记忆层；`classifyVaultDoc`（note/record/template/memo/topic/theorem-index/episode-index/skip——episode 正文与脚手架不进语料，证据仍走 grep/read）；
- `composePassage` kind-aware 组装（LeanSearch structured passage 本土化）：hook 卡强调 hook 字段+正文头 800，memo/note 强调正文头，索引类保留行内容，frontmatter 一律剔除；
- 打分 = 0.85×BM25 池内归一 + 0.10×CJK 字符包含 + 0.05×成功/使用先验；hook 命中统计（uses/last_used）迁移到 note_recall，体检回写闭环不变；
- 真实 vault 探针发现并修复两个词法缺口：Unicode 连字符归一（Borel–Cantelli≡borel-cantelli）、`cjkCharOverlap`（桥接 子列/子序列）；探针结果：Wasserstein 查询命中 topic+memo+相关笔记混排正确，「子列选取 紧性 加强」备忘录 #1；
- `note_retrieve` 工具退役（解析/打分纯函数保留供体检复用）；旧统计注释与文档全部同步。

### S3 精读挑选协议（AGENTS.md 重写）

- 查询蒸馏强制格式：挑战描述 + 2~3 候选技巧；多步问题先写步骤草图、逐步检索；
- 精读挑选：读 top 2-3 全文逐条判适用/不适用；空结果=信号，改写查询重试最多一次，仍无则明说没有；
- 精读纪律：同一轮最多 2 次 note_recall、每次读全文 ≤3 篇；顺链扩读（related/source 邻域）；
- 路由表从「四路分裂 + 手写决策树」收敛为 note_recall 默认首选 + 精确场景专用路由。

### 回归

- 测试 47 → 56（BM25 5 + 统一语料 5 + 连字符/CJK 4 + 缓存门控 4 + 链接 token 3 等）全绿；npm test exit 0。

## 2026-08 · 低危清单清理（handoff 序 4）

- **note_search 排除 .deepseek**：`listNotes` 增加 `extraExcludeDirs` 参数，note_search 传入 `['.deepseek']`——用户笔记语义与记忆树彻底分开（note_links/note_retrieve 不排除，前者需要记忆卡的反链、后者靠记忆卡检索）；工具描述、系统提示段与 AGENTS.md §5 同步。
- **归档同步 records source**：`archiveOldEpisodes` 移动 episode 后，除更新 episodes/index.md 外，现在扫描 `.deepseek/memory/records/*.md` 并把 `[[旧stub]]` 改写为 `[[archive/新stub]]`（有改动才写，best-effort）——溯源链跨归档不断。
- **端口占用提示**：`DshService.warnPortOccupied()` 一次性 Notice——端口有响应但本插件从未 spawn 过子进程时提示检查端口；`keepAliveOnUnload` 场景（重启后旧服务仍在）自动豁免，避免误报。
- **权限措辞**：README 中英与 cordis.patch.yml 注释改为准确描述——`DSH_PERMISSION_MODE=danger-full-access` 只重开交互式提权（approval: ask），沙箱仍是 workspace-write。

## 2026-08 · hook 趋势可视化（handoff 序 3）

- **历史记录**：`buildAuditReport` 在每日体检末尾调用 `writeHookHistory`——纯函数 `buildHookHistory`（导出，可测）按“同日更新原位、新日追加”把 `{date, uses, successRate}` 写入 `cache/hook-history.json`；每卡 30 点、全局 500 卡有界；只记带 block-style hook 的卡。
- **面板渲染**：`collectMemoryState` 读历史并挂到卡片条目；`cardRow` 有 ≥2 点历史时在 meta 行渲染近 5 点迷你趋势 `📈 4@0.8→6@0.9`（uses@成功率）。
- **回归**：第 14 节新增 4 断言（追加/新日追加/同日原位/容量上限），总数 38 → 42，全绿。

## 2026-08 · 捕获策略分级（控制面 1c）落地

### 背景

control-panel.md 阶段 1c（捕获策略分级）是控制面三阶段里的最后一个未做项：让用户按对象类型决定助手“写不写、要不要先问”。

### 设计

- **策略载体**：`vault/.deepseek/capture-policy.md`（frontmatter `idea/fact/preference: auto|ask|off`），用户维护，模型不得修改；默认档位（idea=ask、fact=auto、preference=auto）与既有行为完全一致，因此是纯增量、零迁移。
- **执行方式**：确定性表面化 + 模型执行——obsidian-memory 解析策略文件并把档位注入系统提示（与三写协议同一种执行哲学）；AGENTS.md §2 增“捕获档位”条款、§6 想法捕获改按 `idea` 档位执行、§7 目录树登记新文件。
- **配套**：模板随 Obsidian 插件 bootstrap、npm 安装器、deploy-local 三路安装（缺文件才创建，不覆盖用户修改）；记忆面板摘要行展示当前档位（如 `捕获 ask/auto/auto`）。

### 回归

- `scripts/test-memory.mjs` 新增第 13 节（默认档位 / 合法值解析 / 非法值回落默认 / 注入段 / 缺失提示语义），总数 33 → 38，全绿。

### 待办

- 面板内直接编辑策略文件 → 已随 handoff 序 2 落地（预览弹窗编辑 + 策略链接）。

## 2026-08 · 面板内编辑记忆（handoff 序 2）

- **预览弹窗编辑**：`MemoryPreviewModal` 新增「编辑」→ textarea +「保存/取消」；保存前做 mtime 冲突检查（打开时快照 vs 保存前 stat，不一致则拒绝覆盖并提示重新打开）；保存后回调刷新面板。适用于 records/templates/memos/episodes 卡与 capture-policy.md。
- **策略快捷入口**：面板摘要行下新增 `⚙️ 捕获 ask/auto/auto（点击编辑策略）` 链接，直接打开 `.deepseek/capture-policy.md` 的编辑弹窗。
- 样式：`.dsh-memory-preview-editor` / `.dsh-memory-policy-link`。UI 代码无法进零 token 回归，验证 = `--check` + 构建 + 部署 + 用户点击实测。

## 2026-08 · 推送前修复轮（feedback token 接线 / 缓存 schemaVersion / 皮肤 fallback 时序）

### 背景

上一轮全面评估在本机部署实测后给出三个必修项：feedback 链接断裂（CSRF 修复不完整）、dialogue-index 缓存语义失效、皮肤降级 fallback 时序错误。全部修复并回归：`npm test` 33/33 全绿（新增 7 项断言），安装器 e2e + 漂移检测通过。

### 改动

1. **feedback 链接 token 接线**：A 轮给 `/feedback` 加 CSRF token 时，注入给模型的链接模板没有同步带 `t=`——回复里的 `[✅ 这条对] [❌ 这条错]` 点击必 403，纠错闭环实际断开。`obsidian-memory.mjs` 读取 `DSH_OBSIDIAN_FEEDBACK_TOKEN`，把 `&t=<token>` 拼进 `/open` 与 `/feedback` 链接模板；`/open` 端点同步加 token 校验（此前任意网页 GET 即可触发 openLinkText，包括创建不存在的笔记——vault 污染面）；AGENTS.md §8 更新链接模板与“照抄完整模板，不得省略 t=”纪律。
2. **dialogue-index 缓存 schemaVersion**：0.4.0 的 vault 过滤修复对“旧代码写出的磁盘缓存”无效（指纹命中直接复用），跨工作区会话内容会继续注入。索引带 `schemaVersion: 2`，导出 `cacheIndexValid` 做版本门控，旧缓存一律重建；本机残留的 08-15 旧缓存（含编码工作区会话源）随部署清理。
3. **皮肤降级 fallback 时序**：fallback 块追加发生在 autoStart 的 `ensureObsidianPatch`（overwrite）之前，必被擦除。刷新现在提取并重放 fallback 块；两处 marker 收拢为共享常量 `SKIN_FALLBACK_START/END`。
4. **卸载清理**：全局 error/unhandledrejection 监听与 `Notice.prototype.setMessage` 补丁在 onunload 移除/恢复（补丁仅在仍属本插件时恢复，不覆盖他人补丁）。
5. **文档漂移修复**：design.md 标题回到 0.4.x，§2 各层预算与 §3/代码对齐（topics 1800 / records 800 / templates 600 / episodes 1200 / inbox 1200 字符）。

### 回归

- `scripts/test-memory.mjs` 新增第 11 节（缓存版本门控 4 断言）与第 12 节（链接模板 token 3 断言），总数 26 → 33，全绿；
- main.js 重建（207,592 bytes），嵌入内容验证通过；
- 教训入档：**给端点加防护时，必须同步更新所有渲染该端点的提示词模板**（见 handoff.md §4 新坑）。

## 2026-08 · A→F 全面修复轮（发布前最后一批）

- **A（必修 bug）**：`hook.uses` 双计（stats 合并后清零）；AGENTS.md weak 规则与 hook 纪律矛盾（success_rate 归插件）；主视图 activateView 补 null-leaf 兜底；/feedback 加 CSRF token（`DSH_OBSIDIAN_FEEDBACK_TOKEN`）；debug.log 1MB 轮转；stats 写入串行队列；安装器漂移检测（11 对文件内容比对）。
- **B（检索式注入落地）**：静态预算瘦身（topics 1800/records 800/templates 600/episodes 1200/inbox 1200 字符）+ 每轮按最近用户消息对卡片/备忘录/主题/事件做 IDF 加权召回 top-k（默认 6 条/2200 字符，mtime 指纹缓存）；`latestUserText` 从 `agent.session.log` 取最后一条真实用户消息。
- **C（dialogue 修复）**：只保留 cwd 在本 vault 内的会话；问答配对改为取轮次**最后一条** assistant 回复（`pairMessages` 可测）。
- **E（相关性提醒）**：提醒候选 = 陈旧 **或** relevance ≥ 0.15，排序 0.7×相关性 + 0.3×新鲜度。
- **D（增量缓存）**：note_search/note_links/note_retrieve 用 mtime+size 校验的原文缓存（`readNoteTextCached`），避免每次全库重读。
- **F（加固）**：皮肤 web profile 缺失时自动往 --patch overlay 追加禁用块；`cacheEntryFresh` 等纯函数进回归（**26/26 全绿**）。
- **交接**：新增 [handoff.md](handoff.md)。

## 2026-08 · 0.4.0 部署与调试收尾（本机 Obsidian 实测）

### 部署过程中的真实坑（全部已修复并留档）

1. **cpSync 原生崩溃**：本机 Node 24.14.1 上 `fs.cpSync`（递归目录拷贝）触发 0xC0000409（栈溢出），连 1 文件小目录都必崩，且会把托管进程一起带走（此前 dsh web 进程被杀的元凶）。规避：部署脚本改用「手动遍历 + copyFileSync」，禁止 cpSync。
2. **皮肤管理器全局 patch**：`$DSH_HOME/cordis.patch.yml` 把当前皮肤 insert 进所有 profile，obsidian profile 无皮肤包 → 启动崩。修复：插件启动时把 web profile 的 `@linxin666/*` 全部 junction 镜像进 obsidian profile（`syncGlobalPackageLinks`），并按用户偏好让皮肤直接生效——任何现有/未来皮肤都自动适配，零清单维护。
3. **readdirSync 未导入**（历史 bug）：`archiveOldEpisodes` 一直静默失败，>90 天事件归档从未生效；补导入修复。
4. **视图方法名冲突**：记忆面板的「打开笔记」方法曾命名 `open`，与 Obsidian 1.13.7 视图生命周期的 `view.open(containerEl)` 冲突——面板空白、onOpen 不执行、容器对象被送进 openLinkText 导致 `e.toLowerCase is not a function` toast（那 toast 还是自己 catch 弹的）。修复：改名 `openNote` + 类型守卫。教训：ItemView 子类不得定义 `open/close/load` 等方法名。
5. **隐藏目录进不了 Obsidian 索引**：vault 排除所有点号开头的路径段（已核对 1.13.7 源码），`.deepseek` 文件无法用 openLinkText/TFile 打开，点击会变成“创建文件”→ `Folder already exists`。方案：面板内预览 Modal（node fs 直读 + 复制/资源管理器/默认应用打开）。
6. **Obsidian 1.13.7 Notice 不走 setMessage**：构造函数直接 `createDiv({text})`，给 setMessage 打补丁无效——调试期改用 DOM MutationObserver + 文件日志（`debug.log`，维护者直读）才抓到第 4 条的真凶。

### 版本策略（用户约定）

- 本地调试用 0.4.1~0.4.6 小版本滚动；**对外发布（GitHub）统一为 0.4.0**，仓库 manifest/package 已复位为 0.4.0。

### 面板入口（最终形态）

- 设置页「打开记忆面板」按钮 + 命令面板命令；视图标签 brain 图标；无独立 ribbon 按钮；
- 点击卡片 = 预览弹窗（隐藏目录限制下的最优解）；✅/❌/过期/归档按钮 = 与回复内反馈链接同一套确定性写回。

## 2026-08 · 部署事故：皮肤管理器全局 patch 导致 obsidian profile 启动失败

### 现象与根因

- obsidian profile 启动报 `Cannot find package '@linxin666/dsh-client-ui-skin-blue-fantasy'`；
- 根因：web 皮肤管理器在 `$DSH_HOME/cordis.patch.yml`（全局层）里 insert 当前皮肤，**作用于所有 profile**，且该层应用在 profile 自己的 `cordis.patch.yml` 之后——所以在 `cordis.patch.yml` 写 disabled 无效（补丁匹配不到、warn-and-skip）；
- 唯一能盖过全局层的层是启动命令的 `--patch` 覆盖层（`profiles/obsidian/obsidian.patch.yml`，最后应用）；而该文件被 Obsidian 插件每次加载时强制刷新（bootstrap overwrite=true），机器本地手工加的行会被冲掉。

### 修复（最终版：皮肤适配而非禁用）

- **持久机制**：插件启动时把 web profile 的 `node_modules/@linxin666/*` 全部包用 junction 镜像到 obsidian profile（`syncGlobalPackageLinks`），任何当前/未来皮肤都能解析，该故障模式不再可能复发；
- **按用户偏好**：`obsidian.patch.yml` 不再禁用皮肤——obsidian 内嵌 web UI **直接应用**主 web 界面所选的皮肤，无需维护任何 id 清单；
- 验证：皮肤实际加载的备用端口启动测试 15 秒存活；`npm test` 全绿。

## 2026-08 · v2 控制面阶段 1b：Obsidian 记忆面板

### 改动

- **MemoryView ItemView**（`obsidian/main.template.js`，view 类型 `dsh-memory-panel`）：五层记忆浏览（画像存在性、records、templates、memos、episodes 最近 30 条）+ 体检报告展示；每张卡显示类型/算子/状态/验证徽标（✅/⚖️/❓）/uses/成功率/last_used/更新天数；搜索框按标题/算子/类型/主题过滤；逐卡操作按钮 ✅确认、❌错误、过期（superseded）、归档（移入 archive/records/，永不硬删），全部复用 1a 的确定性 frontmatter 手术；顶部「归档 >90 天事件」按钮。
- **入口**（按用户偏好调整）：设置页按钮「打开记忆面板」+ 命令「打开 DSH 记忆面板」；视图标签用 brain 图标，不占用独立 ribbon 按钮。
- **修复既有隐藏 bug**：`readdirSync` 未从 `node:fs` 导入，导致 `archiveOldEpisodes` 的目录扫描抛 ReferenceError 被 try/catch 吞掉——**事件归档（>90 天）实际上从未生效过**，一直静默返回 moved: 0。本次补上导入，归档与记忆面板扫描同时恢复。
- **测试**：stub-Obsidian 集成验证新增 13 项断言（frontmatter/hook 解析、title 提取、collectMemoryState 五层收集与过滤、面板内 wrong 反馈改写），全部通过；`npm test` 全绿。

### 设计要点

- 面板只做**读 + 确定性写**：读走 `collectMemoryState`（node fs 直读 vault），写走 1a 的 `applyFeedback`/归档，不经模型、不经 dsh；
- 面板的 ✅/❌ 与回复内的反馈链接是**同一套函数**，两个入口行为一致；
- 体检报告（memory-audit.json）直接在面板可见——“记忆哪里需要打理”从此有可视入口。

## 2026-08 · v2 控制面阶段 1a：验证徽标 + 反馈链接

### 背景

control-panel.md 定稿后评估了三种注入方案（dsh 客户端自挂列 / Obsidian 侧视图 + loopback 反馈 / 混合），选定混合方案 C：先用 loopback 反馈链接拿到纠错闭环，记忆视图留到阶段 1b。

### 改动

- **`/feedback` 端点**（`obsidian/main.template.js` LinkServer）：`confirm`（verified→user-confirmed、success_rate 提到 ≥0.9）/ `wrong`（success_rate 减半，≥0.05）/ `stale`（status→superseded）/ `forget`（移入 `.deepseek/archive/records/`，永不硬删）；确定性 frontmatter 行手术（setHookField/setTopField），安全约束：仅 vault 相对路径、必须在 `.deepseek/` 下、解析后必须落在 vault 内（win32 大小写不敏感）、action 白名单、只绑 127.0.0.1。
- **徽标与反馈链接渲染规则**：`obsidian-memory.mjs` 的链接指令新增验证徽标（✅/⚖️/❓）与末尾反馈链接模板；AGENTS.md §8 同步纪律（不要自行改 verified/success_rate/status，不为凑反馈引用未用到的卡）。
- **测试**：对构建产物 main.js 做 stub-Obsidian 集成验证（confirm/wrong/stale 改写、路径包含判断、归档移动），全部通过。

### 设计要点

- 反馈是**验证等级升级的唯一确定性通道**（模型无权自升 verified）；
- `wrong` 直接喂给次日体检的 weak 检测（Demote 信号源），形成闭环；
- 阶段 1b（Obsidian ItemView 记忆视图）与阶段 2（dsh 客户端列，待官方右侧槽位）见 control-panel.md。

## 2026-08 · v2 第一批落地：hook 检索 + 记忆体检

### 背景

两轮系统评估（见 assessment.md）确认三大瓶颈：全量注入、模型自律写回、零透明控制面。结合 Dual RAG（EMNLP 2025 Findings 1162）与 ISM（arXiv:2606.31191）两篇论文，把 P0 改造从方向升级为规格。

### 改动

- **新增 `note_retrieve` 工具**（`dsh/preset/obsidian-notes.mjs`）：解析记忆卡 `hook:` frontmatter，执行 ISM 式两级检索——算子硬过滤 + 加权软打分（lexical 0.55 / structure 0.15 / heuristics 0.15 / quantity 0.05 / prior 0.10），prior 项含 success_rate 与 uses；无 hook 卡片时退化为全库 token 加权匹配。
- **hook 字段正反馈**：note_retrieve 命中时插件直接更新该卡 `hook.uses` / `hook.last_used`（确定性写回，不走模型）。
- **新增记忆体检（audit pass）**（`dsh/preset/obsidian-memory.mjs`）：确定性扫描 records/templates/inbox 的 frontmatter 与 hook，产出 `cache/memory-audit.json`，每 vault 每天最多重扫一次；报告随系统提示注入（≤1200 字符），列出 unused / weak / duplicate candidates / strong / unverified 清单。
- **协议同步**：AGENTS.md 新增 note_retrieve 纪律、hook 字段维护规则、体检报告行动规则（merge/reinforce/demote 的模型执行版）；records/templates README 模板加 hook 块与 verified 等级说明。
- **零 token 回归检查**：新增 `scripts/test-memory.mjs`（17 项断言：hook 解析 / 分词 / 打分排序 / 体检五类分类 / hook 统计回写语义），接入 `npm test`；`obsidian-memory.mjs` 补入 `--check` 链。
- **文档基建**：新建 `docs/memory/` 知识库（README / design / assessment / v2-proposal / references / changelog）。

### 未做（明确留待后续）

- embedding 后端（当前 lexical 加权；接口已预留替换点）；
- 记忆控制面板与反馈按钮（依赖 Web GUI 面板能力）；
- 记忆 benchmark：**明确不做 token 消耗型基准**（无现成对口基准、烧 token、标注成本高），改为零 token 回归检查 + 被动信号 + 未来一次性手动探针（决策见 v2-proposal §6）；
- dialogue index 的 vault 过滤与“最后一条 assistant 回复”配对质量改进。

### 影响与兼容性

- 对既有安装：obsidian-notes.mjs / obsidian-memory.mjs 随升级刷新（agent.cordis.yml 保留用户编辑的机制不变），工具自动出现；
- 对既有记忆数据：hook 块为可选字段，旧记录卡无 hook 时 note_retrieve 走 fallback，体检报告给出“建议补 hook”提示；
- 安全边界不变：新工具同样走 ctx.fs 沙箱，插件唯一新增写文件是 `cache/memory-audit.json` 与 hook 字段的 uses 更新。