// Zero-cost deterministic regression check for the memory v2 pipeline.
// This is NOT a benchmark: it never calls a model and spends no tokens.
// It builds a tiny synthetic vault in a temp directory, runs the same pure
// functions the preset uses (hook parsing, two-stage retrieval scoring, and
// the daily audit pass), and asserts their observable behavior. Real-world
// quality is tracked through passive usage signals instead (see
// docs/memory/v2-proposal.md §6).

import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync, readdirSync, statSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { zstdCompressSync } from 'node:zlib';

import {
  apply as applyNotePlugin,
  parseHookFrontmatter,
  tokenize,
  computeDocFreq,
  weightedOverlap,
  cacheEntryFresh,
  bm25Score,
  computeCorpusStats,
  classifyVaultDoc,
  composePassage,
  composePassageViews,
  cjkCharOverlap,
  queryCoverage,
  hookPrior,
  recordRetrievalStats,
  strategyGuidance,
  resolveWorkspaceRoot,
  strategySurface,
  strategyMoves,
  strategyRetrieve,
  strategyAbstraction,
  isRecallEligible,
  buildRecallDoc,
  rankRecallDocuments,  rankStrategyCards,
  boundarySegments,
  boundaryHits
} from '../dsh/preset/note-tools.mjs';
import { HOOK_SCHEMA_VERSION } from '../dsh/preset/hook-frontmatter.mjs';
import {
  apply as applyMemoryPlugin,
  buildAuditReport,
  resolveBudgetTier,
  BUDGET_TIERS,
  budgetsFor,
  memoDigest,
  latestUserText,
  pairMessages,
  cacheIndexValid,
  buildMemorySection,
  parseCapturePolicy,
  parseMemoryConfig,
  memoryConfigText,
  buildHookHistory,
  MAX_TOTAL_MEMORY_CHARS,
  distillSession,
  planSessionDelta,
  renderConversationTail,
  localDateFromMs,
  runSessionCapture,
  findSessionLogs,
  sessionLogKey,
  selectAuthoritativeLogs,
  decodeZstdSessionLog,
  inconsistentWeakCards,
  indexDescriptionIssue,
  scanNoteClaims,
  scanNoteHygiene,
  collectNotation,
  clip,
  writeFileAtomic,
  AUDIT_SCHEMA_VERSION
} from '../dsh/preset/math-memory.mjs';
// The shared frontmatter primitives: `frontmatterBlock`/`replaceFrontmatterBlock`
// are the canonical implementations the preset now uses everywhere, and the
// "identical to the host's copy" property is asserted in
// scripts/check-frontmatter-source.mjs.
import { frontmatterBlock, replaceFrontmatterBlock, stripFrontmatter, readFrontmatter } from '../dsh/preset/hook-frontmatter.mjs';
import { applyFeedback, setSessionCapture, readSessionCaptureEnabled, countUncapturedSessions, archiveMemoryFile, setCapturePolicyMode, setMemoryBudget, frontmatterSpan, replaceFrontmatter, collectMemoryState, parseEpisodeIndex, readAuditReport, auditSchemaVersionOf, AUDIT_SCHEMA_VERSION_MIN, AUDIT_SCHEMA_VERSION_MAX, summaryOf } from '../dsh/host/memory-admin.mjs';
// The ONE implementation of the helpers both engines share (2026-09-26 merge). It
// used to exist twice with a silent behavioural difference, and the empty-body case
// below is exactly what differed — so it is pinned here, once.
import { setTopField, joinFrontmatterLines, contentText } from '../dsh/preset/engine-shared.mjs';
const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log((condition ? '[ok]' : '[FAIL]'), name, detail);
}

// ── shared engine helpers (dsh/preset/engine-shared.mjs) ────────────────────
//
// One implementation, imported by both engines through the flat-sibling/shim pair.
// The EMPTY-body case is the reason these are tested at all: the preset's old copy
// joined inline while the host's stripped the leading blank line, so the same card
// came out with or without a spare blank line depending on which side wrote it.
{
  check('shared setTopField: replaces a top-level field in place',
    setTopField('title: a\nstatus: draft', 'status', 'active') === 'title: a\nstatus: active');
  check('shared setTopField: leaves an INDENTED field alone and appends a top-level one',
    setTopField('hook:\n  status: x', 'status', 'y') === 'hook:\n  status: x\nstatus: y');
  check('shared setTopField: an EMPTY body appends without a leading blank line',
    setTopField('', 'sessionCapture', 'true') === 'sessionCapture: true',
    JSON.stringify(setTopField('', 'sessionCapture', 'true')));
  check('shared setTopField: keeps CRLF',
    setTopField('a: 1\r\nb: 2', 'a', '9') === 'a: 9\r\nb: 2');
  check('shared joinFrontmatterLines: drops only LEADING blank lines',
    joinFrontmatterLines(['', 'a: 1', '', 'b: 2'], false) === 'a: 1\n\nb: 2');
  check('shared contentText: joins text blocks and ignores reasoning blocks',
    contentText([{ type: 'reasoning', text: 'x' }, { type: 'text', text: ' a ' }, { type: 'text', text: 'b' }]) === 'a \nb');
  check('shared contentText: a non-array is empty text',
    contentText(null) === '' && contentText('nope') === '');
}

// ── fixture vault ───────────────────────────────────────────────────────────
const root = mkdtempSync(join(tmpdir(), 'dsh-memory-test-'));
const recordsDir = join(root, '.deepseek', 'memory', 'records');
const templatesDir = join(root, '.deepseek', 'memory', 'templates');
const cacheDir = join(root, '.deepseek', 'cache');
mkdirSync(recordsDir, { recursive: true });
mkdirSync(templatesDir, { recursive: true });
mkdirSync(cacheDir, { recursive: true });

const card = (lines) => lines.join('\n') + '\n';
writeFileSync(join(recordsDir, 'rec-a.md'), card([
  '---',
  'id: rec-a',
  'type: artifact',
  'status: active',
  'updated: 2026-01-01',
  'title: 子序列证明模式',
  'hook:',
  '  operator: probability',
  '  pattern: subsequence_argument',
  '  techniques:',
  '    - borel-cantelli',
  '    - subsequence-trick',
  '  applications: 证明 a.s. 收敛类问题',
  '  uses: 0',
  '  verified: single-source',
  '---',
  '',
  '# 子序列证明模式',
  '内容……'
]));
writeFileSync(join(recordsDir, 'rec-b.md'), card([
  '---',
  'id: rec-b',
  'type: artifact',
  'status: active',
  'updated: 2026-08-10',
  'title: 另一张子序列卡',
  'hook:',
  '  operator: probability',
  '  pattern: subsequence_argument',
  '  techniques:',
  '    - borel-cantelli',
  '  uses: 5',
  '  success_rate: 0.9',
  '  verified: user-confirmed',
  '---',
  '',
  '# 另一张子序列卡'
]));
writeFileSync(join(recordsDir, 'rec-c.md'), card([
  '---',
  'id: rec-c',
  'type: artifact',
  'status: active',
  'updated: 2026-08-11',
  'title: 又一张子序列卡',
  'hook:',
  '  operator: probability',
  '  pattern: subsequence_argument',
  '  techniques:',
  '    - borel-cantelli',
  '  uses: 3',
  '  success_rate: 0.3',
  '  verified: cross-referenced',
  '---',
  '',
  '# 又一张子序列卡'
]));
writeFileSync(join(recordsDir, 'rec-d.md'), card([
  '---',
  'id: rec-d',
  'type: fact',
  'status: active',
  'updated: 2026-01-01',
  'title: 数论小事实',
  'hook:',
  '  operator: number-theory',
  '  pattern: divisibility',
  '  uses: 0',
  '---',
  '',
  '# 数论小事实'
]));
writeFileSync(join(templatesDir, 'tpl-solution.md'), card([
  '---',
  'title: 子序列解法模板',
  'type: solution',
  'status: active',
  'updated: 2026-08-12',
  'hook:',
  '  operator: probability',
  '  pattern: subsequence_argument',
  '  techniques:',
  '    - borel-cantelli',
  '    - subsequence-trick',
  '  uses: 1',
  '  success_rate: 0.6',
  '  verified: single-source',
  '---',
  '',
  '# 子序列解法模板'
]));
writeFileSync(join(cacheDir, 'retrieval-stats.json'), JSON.stringify({
  '.deepseek/memory/records/rec-a.md': { uses: 1, last_used: '2026-08-16' },
  '__meta__': { calls: 5, empty: 1 }
}));

// ── 1. hook parsing ─────────────────────────────────────────────────────────
const fm = [
  'hook:',
  '  operator: probability',
  '  heuristics:',
  '    - decompose',
  '    - work_backwards',
  '  techniques: [borel-cantelli, subsequence-trick]',
  '  uses: 7',
  '  success_rate: 0.86'
].join('\n');
const hook = parseHookFrontmatter(fm);
check('parseHookFrontmatter: scalars', hook?.operator === 'probability' && hook?.uses === '7' && hook?.success_rate === '0.86');
check('parseHookFrontmatter: block list', Array.isArray(hook?.heuristics) && hook.heuristics.length === 2 && hook.heuristics[1] === 'work_backwards');
check('parseHookFrontmatter: flow list', Array.isArray(hook?.techniques) && hook.techniques.length === 2);
check('parseHookFrontmatter: non-hook text → null', parseHookFrontmatter('type: fact') === null);

// ── 2. tokenization ─────────────────────────────────────────────────────────
const tokens = tokenize('证明独立随机变量和 a.s. 收敛 子序列 Borel-Cantelli');
check('tokenize: ascii words', tokens.includes('borel-cantelli') && tokens.includes('a') && tokens.includes('s'));
check('tokenize: cjk bigram', tokens.includes('子序') && tokens.includes('子序列'));

// ── 3. scoring ──────────────────────────────────────────────────────────────
const query = tokenize('证明独立随机变量和 a.s. 收敛 子序列 Borel-Cantelli');
const relevantText = tokenize('子序列证明模式 subsequence_argument borel-cantelli subsequence-trick 证明 a.s. 收敛类问题 概率');
const irrelevantText = tokenize('矩阵谱半径估计 spectral_radius gelfand 分析');
const docFreq = computeDocFreq([relevantText, irrelevantText]);
const rel = weightedOverlap(query, relevantText, docFreq);
const irr = weightedOverlap(query, irrelevantText, docFreq);
check('scoring: relevant beats irrelevant', rel > irr && irr === 0, `rel=${rel.toFixed(3)} irr=${irr.toFixed(3)}`);

// ── 3b. hook prior (promote/demote) ──────────────────────────────────────
const priorHigh = hookPrior({ verified: 'user-confirmed', success_rate: '0.9', uses: '8' });
const priorLow = hookPrior({ verified: 'single-source', success_rate: '0.2', uses: '1' });
check('prior: confirmed+strong beats single+weak', priorHigh > priorLow, 'high=' + priorHigh.toFixed(3) + ' low=' + priorLow.toFixed(3));
check('prior: non-hook is neutral 0.5', hookPrior(null) === 0.5);
const recentDay = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
check('prior: fresh beats stale (recency)', hookPrior({ verified: 'user-confirmed', success_rate: '0.8', uses: '5' }, recentDay) > hookPrior({ verified: 'user-confirmed', success_rate: '0.8', uses: '5' }, '2020-01-01'));

// The plugin-owned stats fields arrive as text out of a user-editable file, so
// they are untrusted input: a hand-edit must not be able to push the prior off
// the [0,1] scale that the BM25 blend assumes. Conditions are constructed here
// (not read from the vault) so the assertion stays anchored on code behaviour.
const inScale = (v) => Number.isFinite(v) && v >= 0 && v <= 1;
check('prior: out-of-range success_rate stays in [0,1]',
  inScale(hookPrior({ verified: 'user-confirmed', success_rate: '5', uses: '3' }))
  && inScale(hookPrior({ verified: 'user-confirmed', success_rate: '-2', uses: '3' })),
  'high=' + hookPrior({ verified: 'user-confirmed', success_rate: '5', uses: '3' })
  + ' neg=' + hookPrior({ verified: 'user-confirmed', success_rate: '-2', uses: '3' }));
check('prior: a negative uses count cannot subtract from the prior',
  hookPrior({ verified: 'user-confirmed', success_rate: '0.9', uses: '-50' })
  >= hookPrior({ verified: 'user-confirmed', success_rate: '0.9', uses: '0' }),
  'neg=' + hookPrior({ verified: 'user-confirmed', success_rate: '0.9', uses: '-50' })
  + ' zero=' + hookPrior({ verified: 'user-confirmed', success_rate: '0.9', uses: '0' }));
check('prior: malformed plugin-owned values fall back to neutral, not NaN',
  inScale(hookPrior({ verified: 'user-confirmed', success_rate: 'abc', uses: '', last_used: 'not-a-date' })),
  String(hookPrior({ verified: 'user-confirmed', success_rate: 'abc', uses: '', last_used: 'not-a-date' })));

// ── 4. audit pass ───────────────────────────────────────────────────────────
const report = buildAuditReport(root, {
  parseHookFrontmatter,
  tokenize,
  maintainHookStats: true
});
check('audit: counts all 5 cards', report.counts.cards === 5, JSON.stringify(report.counts));
check('audit: strong detected', report.counts.strong >= 1);
check('audit: weak detected', report.counts.weak >= 1);
check('audit: unused detected', report.counts.unused >= 1);
check('audit: duplicate pair detected', report.counts.duplicates >= 1);
check('audit: unverified detected', report.counts.unverified >= 1);
// The bound is on the kept CONTENT; the truncation marker is deliberately NOT counted
// against it (2026-09-21). `clip` never silently returns "text that happens to be
// short": if it cut, the marker is there and says so, and the reader is told how much
// is missing. Asserting `report.length <= 1200` conflated the two and would have gone
// red for a 12-character LONGER marker even though nothing about the report changed.
const keptChars = (text) => text.replace(/ … ……［截断：省略 \d+ 字符，全文 \d+ 字符，此处非全文，用 read\/grep 取原文件］/u, "").length;
check('audit: report bounded', keptChars(report.report) <= 1200, `kept=${keptChars(report.report)} total=${report.report.length}`);

check('audit: antipatterns detected (weak card)', report.counts.antipatterns >= 1);
check('audit: archive candidates detected', report.counts.archiveCandidates >= 1);
check('audit: passive recall signal read', report.passive.calls === 5 && report.passive.empty === 1 && report.passive.emptyRate === 0.2, JSON.stringify(report.passive));
check('audit: report carries heat+antipattern+passive lines', report.report.includes('检索健康') && report.report.includes('反模式') && report.report.includes('归档候选'));

// ── 5. deterministic hook-stats sync ────────────────────────────────────────
const recA = readFileSync(join(recordsDir, 'rec-a.md'), 'utf8');
check('sync: stats merged into hook.uses', /uses:\s*1/.test(recA), recA.match(/uses:\s*\d+/)?.[0] ?? 'none');
check('sync: last_used from stats', recA.includes('last_used: 2026-08-16'));
const recD = readFileSync(join(recordsDir, 'rec-d.md'), 'utf8');
check('sync: never-used card gets no invented last_used', !recD.includes('last_used'));

// ── 6. navigation-only injection (retrieval v3 S5) ──────────────────────────
writeFileSync(join(root, '.deepseek', 'memory', 'notation.md'), card([
  '---',
  'type: memory/notation',
  '---',
  '# 记号体系',
  '',
  '## 已采纳',
  '',
  '| $W_p$ | Wasserstein 距离 |'
]) + '\n');
const navSection = buildMemorySection(
  { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
  'live-session', { sources: [], entries: [] }, undefined, '');
check('nav: static navigation layers present',
  navSection.includes('用户画像与偏好') && navSection.includes('研究主题索引') && navSection.includes('记忆记录摘要') && navSection.includes('近期事件时间线'));
// D3-A (2026-09-26): the whole-file layers are notes, not facts, and their own headings must say so —
// the injected meta layer already warns "不要当作完整证据", so a heading calling them 事实 contradicts it.
const headingOf = (prefix) => navSection.split('\n').find((line) => line.startsWith(prefix)) ?? '';
// The POSITIVE half of D3-A (every layer heading must warn "notes, not settled facts") needs those
// layers to EXIST — this fixture has none of them yet, so it lives in §9 below with a purpose-built
// fixture. What is asserted here is the negative half, which holds regardless.
check('nav: NO heading claims these are facts (the unqualified 稳定偏好 / 类型化原子事实 wording is gone)',
  !navSection.includes('稳定偏好') && !navSection.includes('类型化原子事实'));
check('nav: notation system injected', navSection.includes('记号体系') && navSection.includes('Wasserstein 距离'));
check('nav: no per-request recall section', !navSection.includes('本轮记忆召回'));
check('nav: total memory section is bounded', navSection.length <= MAX_TOTAL_MEMORY_CHARS, `len=${navSection.length}`);
check('nav: adaptive-mem applicability guard injected', navSection.includes('记忆是候选') && navSection.includes('任务边界') && navSection.includes('信念扭曲'));

// ── 6b. evidence markers in the injected map (P1+P2, 2026-09-26) ─────────────
//
// WHY: docs/note-noise-and-memory-fidelity-2026-09-26.md §1.3 measured that a single-source
// AI-written card scored 0.9363 and OUTRANKED a card the user had personally confirmed (0.9173),
// while the injected map said nothing about evidence at all (the panel already showed ✅/⚖️/❓).
// Now the injection carries the same three marks, and a card with NO `verified` field must read
// ❓ — fail-closed, because the least evidenced item must never look cleanest.
{
  const recordsIndex = join(recordsDir, 'index.md');
  const indexSeed = existsSync(recordsIndex) ? readFileSync(recordsIndex, 'utf8') : '# 记忆记录索引（按类型分组）\n';
  const evidenceCard = (title, verified) => card([
    '---',
    `title: ${title}`,
    'type: fact',
    'hook:',
    ...(verified === null ? [] : [`  verified: ${verified}`]),
    '  success_rate: 0.8',
    'needs_review: false',
    '---',
    `# ${title}`
  ]) + '\n';
  writeFileSync(join(recordsDir, 'ev-confirmed.md'), evidenceCard('证据-已确认', 'user-confirmed'));
  writeFileSync(join(recordsDir, 'ev-cross.md'), evidenceCard('证据-互证', 'cross-referenced'));
  writeFileSync(join(recordsDir, 'ev-single.md'), evidenceCard('证据-单源', 'single-source'));
  writeFileSync(join(recordsDir, 'ev-none.md'), evidenceCard('证据-未标', null));
  writeFileSync(recordsIndex, indexSeed
    + '- [[ev-confirmed|证据-已确认]]\n- [[ev-cross|证据-互证]]\n- [[ev-single|证据-单源]]\n- [[ev-none|证据-未标]]\n', 'utf8');

  const withMarks = buildMemorySection(
    { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
    'live-session', { sources: [], entries: [] }, undefined, '');
  const lineFor = (title) => withMarks.split('\n').find((line) => line.includes(title)) ?? '';
  check('evidence: a user-confirmed card is marked ✅ in the injected map', lineFor('证据-已确认').includes('✅'), lineFor('证据-已确认'));
  check('evidence: a cross-referenced card is marked ⚖️', lineFor('证据-互证').includes('⚖️'), lineFor('证据-互证'));
  check('evidence: a single-source card is marked ❓', lineFor('证据-单源').includes('❓'), lineFor('证据-单源'));
  check('evidence: a card with NO verified field reads ❓ (fail-closed, never unmarked)',
    lineFor('证据-未标').includes('❓') && !lineFor('证据-未标').includes('✅') && !lineFor('证据-未标').includes('⚖️'),
    lineFor('证据-未标'));
  check('wording: the tiered clause ships WITH the marks (marks alone would be decoration)',
    withMarks.includes('不得当作已核实事实') && withMarks.includes('❓ 的条目按'));
  check('wording: the unqualified "类型化原子事实" phrasing is gone from the injection',
    !withMarks.includes('类型化原子事实'));
}
// Layers added AFTER the injected header was first written (theorems / templates /
// strategy) used to be missing from it, so the model was told the memory was
// "五层" with no strategy layer at all (2026-09-10 iteration audit).
check('nav: the injected header and routes cover the layers added later',
  navSection.includes('theorems') && navSection.includes('templates') && navSection.includes('strategy')
  && navSection.includes('note_strategy') && navSection.includes('memory/templates/index.md')
  && navSection.includes('五个在五层之后长出来的检索面') === false
  && navSection.includes('三个在五层之后长出来的检索面'));

// working memory (strategy layer §5): injected only when non-empty.
writeFileSync(join(root, '.deepseek', 'working.md'), '---\nupdated: 2026-08-24\n---\n\n# 工作记忆（草稿）\n\n- 下一步：查反证法\n');
const navWorking = buildMemorySection(
  { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
  'live-session', { sources: [], entries: [] }, undefined, '');
check('nav: working memory injected when non-empty', navWorking.includes('工作记忆') && navWorking.includes('查反证法'));

// ── 6b. resolveWorkspaceRoot priority (config > env > cwd) ─────────────────
check('workspace: config wins over env and cwd', resolveWorkspaceRoot('/cfg', '/env', '/cwd') === resolve('/cfg'));
check('workspace: env wins over cwd', resolveWorkspaceRoot('', '/env', '/cwd') === resolve('/env'));
check('workspace: cwd fallback', resolveWorkspaceRoot('', '', '/cwd') === resolve('/cwd'));
check('workspace: empty when nothing set', resolveWorkspaceRoot('', '', '') === '');
check('workspace: relative config rejected', resolveWorkspaceRoot('relative/path', '/env', '/cwd') === '');

// ── 6c. hook-frontmatter dual-load parity (ESM import vs embedded loader) ──
// The Obsidian plugin loads hook-frontmatter.mjs by evaluating its source after
// stripping the trailing `export {…}` — verify that path yields the identical
// parser the preset uses via ESM import.
const hfSource = readFileSync(new URL('../dsh/preset/hook-frontmatter.mjs', import.meta.url), 'utf8');
const hfBody = hfSource.replace(/export\s*\{[^}]*\};?\s*$/, '') + '\nreturn { parseHookFrontmatter, stripQuotes };';
const hfLoaded = new Function(hfBody)();
const hfFixture = 'hook:\n  techniques:\n    - borel-cantelli\n  verified: single-source\n  uses: 3';
check('hook: embedded loader matches ESM import', JSON.stringify(hfLoaded.parseHookFrontmatter(hfFixture)) === JSON.stringify(parseHookFrontmatter(hfFixture)));
check('hook: embedded loader parses scalar', hfLoaded.parseHookFrontmatter('hook:\n  operator: number-theory').operator === 'number-theory');
check('hook: schema version is a positive integer', Number.isInteger(HOOK_SCHEMA_VERSION) && HOOK_SCHEMA_VERSION > 0);

const recallHelpers = { tokenize, weightedOverlap, computeDocFreq, bm25Score, computeCorpusStats };

// ── 7. latestUserText / pairMessages (C) ───────────────────────────────────
const fakeAgent = { session: { log: [
  { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '第一问' }] } },
  { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '答一' }] } } },
  { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '最终问题' }] } },
  { type: 'user/message', data: { source: { kind: 'runtime' }, content: [{ type: 'text', text: '注入快照' }] } }
] } };
check('latestUserText: last real user message', latestUserText(fakeAgent) === '最终问题');
const pairs = pairMessages([
  { role: 'user', text: 'u1', time: 1 },
  { role: 'assistant', text: '让我查一下', time: 2 },
  { role: 'assistant', text: '最终结论', time: 3 },
  { role: 'user', text: 'u2', time: 4 }
]);
check('pairMessages: final-assistant pairing', pairs.length === 2 && pairs[0].assistant?.text === '最终结论' && pairs[1].assistant === undefined);

// ── 8. memo relevance reminders (E) ────────────────────────────────────────
const inboxDir = join(root, '.deepseek', 'inbox');
mkdirSync(inboxDir, { recursive: true });
const todayIso = new Date().toISOString().slice(0, 10);
writeFileSync(join(inboxDir, 'optimal-transport.md'), [
  '---',
  'status: inbox',
  'updated: ' + todayIso,
  'title: 最优传输想法',
  '---',
  '',
  '# 最优传输想法',
  '',
  '## 想法',
  '用熵正则化处理最优传输问题，Sinkhorn 算法可以快速近似求解。'
].join('\n'));
const digest = memoDigest(root, 2200, '最优传输 Sinkhorn 熵正则', recallHelpers);
check('memo: fresh-but-relevant memo surfaces', digest.includes('最优传输想法') && digest.includes('提醒候选'));
check('memo: reminders off hides reminder candidates', !memoDigest(root, 2200, '最优传输 Sinkhorn 熵正则', recallHelpers, false).includes('提醒候选'));
// M1 regression: memoDigest must tolerate a missing helpers object (the
// buildMemorySection fallback calls it with no helpers/query).
check('memo: no-helpers fallback lists memos without crashing', (() => {
  const noHelpers = memoDigest(root, 2200);
  return noHelpers.includes('最优传输想法');
})());

// ── 9. B1: stats zeroed after merge ─────────────────────────────────────────
const statsAfter = JSON.parse(readFileSync(join(cacheDir, 'retrieval-stats.json'), 'utf8'));
check('B1: stats zeroed after merge', statsAfter['.deepseek/memory/records/rec-a.md']?.uses === 0);

// ── 10. D: cache freshness helper ───────────────────────────────────────────
check('cacheEntryFresh compares the host freshness token AND size (same-size change invalidates)',
  cacheEntryFresh({ version: 'v1', size: 2, raw: 'x' }, 'v1', 2) === true
  && cacheEntryFresh({ version: 'v1', size: 2, raw: 'x' }, 'v2', 2) === false
  && cacheEntryFresh({ version: 'v1', size: 2, raw: 'x' }, 'v1', 3) === false);

// DSH 0.3 FsDirEntry carries version+size, not mtimeMs. The note tool must use
// that token (and must not need one extra stat per note): a same-size edit is
// exactly the case an mtime-less size-only cache would return stale text for.
{
  const cacheRoot = mkdtempSync(join(tmpdir(), 'dsh-note-version-'));
  const absoluteRoot = resolve(cacheRoot);
  const rootTarget = { targetKey: 'root', displayPath: absoluteRoot };
  const noteTarget = { targetKey: 'note', displayPath: join(absoluteRoot, 'alpha.md') };
  let version = 'v1';
  let body = 'ALPHA token';
  let noteStatCalls = 0;
  const definitions = [];
  const ctx = {
    systemPrompt: { section: () => () => {} },
    tools: { register: (definition) => { definitions.push(definition); return () => {}; } },
    loader: { internal: { import: async () => ({ defineTool: (definition) => definition }) } },
    baseUrl: 'file:///dsh-note-version-test/',
    fs: {
      resolve: async () => rootTarget,
      stat: async (target) => target === rootTarget
        ? { version: 'root', type: 'directory', size: 0 }
        : (noteStatCalls += 1, { version, type: 'file', size: body.length }),
      contains: () => true,
      listDir: async () => [{ name: 'alpha.md', type: 'file', target: noteTarget, version, size: body.length }],
      readText: async () => body
    }
  };
  ctx[Symbol.for('cordis.root')] = { baseUrl: 'file:///root/' };
  await applyNotePlugin(ctx, { vaultRoot: absoluteRoot });
  const recall = definitions.find((definition) => definition.name === 'note_recall');
  const first = await recall.execute({ query: 'ALPHA' }, {});
  version = 'v2';
  body = 'BRAVO token';
  const second = await recall.execute({ query: 'BRAVO' }, {});
  check('note cache: dsh 0.3 fs version invalidates a same-size edit',
    first.matches.some((match) => match.snippet.includes('ALPHA'))
    && second.matches.some((match) => match.snippet.includes('BRAVO')));
  check('note cache: listDir version avoids a stat per note', noteStatCalls === 0);
  rmSync(cacheRoot, { recursive: true, force: true });
}

// DSH 0.3 prefers ordered prompt sections. Pin the provider registration that
// replaced the old system-prompt/assemble waterfall rewrite, and its dynamic text.
{
  const sections = [];
  const definitions = [];
  const ctx = {
    systemPrompt: { section: (definition) => { sections.push(definition); return () => {}; } },
    tools: { register: (definition) => { definitions.push(definition); return () => {}; } },
    loader: { internal: { import: async () => ({ defineTool: (definition) => definition }) } },
    baseUrl: 'file:///dsh-memory-section-test/'
  };
  ctx[Symbol.for('cordis.root')] = { baseUrl: 'file:///root/' };
  await applyMemoryPlugin(ctx, { enabled: true, vaultRoot: root, sessionsRoot: '', auditEnabled: false, dialogueIndex: false, reminders: true, sessionCapture: false });
  const section = sections.find((entry) => entry.name === 'dsh-math:memory');
  const text = typeof section?.text === 'function' ? section.text({ agent: { session: { id: 'test', header: { cwd: root }, log: [] } } }) : '';
  check('memory section: registered through ctx.systemPrompt.section with dynamic text',
    typeof section?.text === 'function' && section.order > 10200 && text.includes('## 分层长期记忆'));
}

// ── 15. BM25 scorer (memory v3 S2) ─────────────────────────────────────────
const bmDocs = [
  tokenize('子序列证明模式 subsequence_argument borel-cantelli subsequence-trick 证明 a.s. 收敛类问题 概率'),
  tokenize('矩阵谱半径估计 spectral_radius gelfand 分析'),
  tokenize('子序列 subsequence subsequence subsequence subsequence subsequence')
];
const bmStats = computeCorpusStats(bmDocs);
const bmQuery = tokenize('证明独立随机变量和 a.s. 收敛 子序列 Borel-Cantelli');
check('bm25: relevant beats irrelevant', bm25Score(bmQuery, bmDocs[0], bmStats) > bm25Score(bmQuery, bmDocs[1], bmStats));
check('bm25: idf favors rare terms', (() => {
  const stats = computeCorpusStats([tokenize('rare rare'), tokenize('common common'), tokenize('common')]);
  return bm25Score(tokenize('rare'), tokenize('rare'), stats) > bm25Score(tokenize('common'), tokenize('common'), stats);
})());
check('bm25: tf saturates (10x tf < 10x score)', (() => {
  const stats = computeCorpusStats([tokenize('t'), tokenize('t t t t t t t t t t'), tokenize('x')]);
  const s2 = bm25Score(tokenize('t'), tokenize('t t'), stats);
  const s10 = bm25Score(tokenize('t'), tokenize('t t t t t t t t t t'), stats);
  return s10 > s2 && s10 < s2 * 10;
})());
check('bm25: length norm penalizes long docs at equal tf', (() => {
  const stats = computeCorpusStats([tokenize('a b c d e f'), tokenize('a b'), tokenize('q')]);
  return bm25Score(tokenize('a'), tokenize('a b'), stats) > bm25Score(tokenize('a'), tokenize('a b c d e f'), stats);
})());
check('bm25: unseen term contributes zero', bm25Score(tokenize('nope'), tokenize('a b'), bmStats) === 0);

// ── 16. unified recall corpus (memory v3 S1) ───────────────────────────────
check('classify: memory kinds',
  classifyVaultDoc('.deepseek/memory/records/rec-a.md') === 'record' &&
  classifyVaultDoc('.deepseek/memory/templates/tpl.md') === 'template' &&
  classifyVaultDoc('.deepseek/inbox/memo.md') === 'memo' &&
  classifyVaultDoc('.deepseek/memory/topics/ot.md') === 'topic' &&
  classifyVaultDoc('.deepseek/memory/theorems/index.md') === 'theorem-index' &&
  classifyVaultDoc('.deepseek/memory/episodes/index.md') === 'episode-index' &&
  classifyVaultDoc('数学/实分析.md') === 'note');
check('classify: skip scaffolding and machine files',
  classifyVaultDoc('AGENTS.md') === 'skip' &&
  classifyVaultDoc('.deepseek/cache/dialogue-index.json') === 'skip' &&
  classifyVaultDoc('.deepseek/memory/records/index.md') === 'skip' &&
  classifyVaultDoc('.deepseek/memory/records/_README.md') === 'skip' &&
  classifyVaultDoc('.deepseek/memory/episodes/2026-08-15-selftest.md') === 'skip' &&
  classifyVaultDoc('.deepseek/capture-policy.md') === 'skip');
check('classify: strategy kind + working.md skip',
  classifyVaultDoc('.deepseek/strategy/definition-proof.md') === 'strategy' &&
  classifyVaultDoc('.deepseek/strategy/index.md') === 'skip' &&
  classifyVaultDoc('.deepseek/strategy/_README.md') === 'skip' &&
  classifyVaultDoc('.deepseek/working.md') === 'skip');
check('passage: hook card emphasizes hook fields and strips frontmatter',
  (() => { const passage = composePassage('record', { title: '子序列卡', hook: { operator: 'probability', techniques: ['borel-cantelli'] }, body: '---\ntitle: x\n---\n正文……' });
    return passage.includes('borel-cantelli') && passage.includes('probability') && !passage.includes('title: x') && passage.includes('正文……'); })());
check('passage: note includes tags and body head',
  (() => { const passage = composePassage('note', { title: '某笔记', tags: ['analysis'], body: '这是正文' + '长'.repeat(100) });
    return passage.includes('analysis') && passage.includes('这是正文'); })());
check('passage: index kinds keep line content',
  composePassage('theorem-index', { title: 't', body: '- [[A|定理A]] · 关键词:x' }).includes('定理A'));

// ── 17. dash normalization + CJK char containment (probe-driven) ───────────
check('tokenize: unicode dashes normalize to hyphen',
  JSON.stringify(tokenize('Borel–Cantelli a.s.')).includes('borel-cantelli') && JSON.stringify(tokenize('X—Y − Z')).includes('x-y') && JSON.stringify(tokenize('x−z')).includes('x-z'));
check('cjk: containment bridges 子列/子序列', cjkCharOverlap('子序列 收敛', '子列选取三步模板 收敛性') === 0.8);
check('cjk: no overlap → 0', cjkCharOverlap('子序列', '矩阵谱半径') === 0);
check('cjk: short query returns 0 (noise guard)', cjkCharOverlap('子', '子列') === 0);

// ── 18. audit structural integrity (retrieval v3 S6) ───────────────────────
mkdirSync(join(root, '.deepseek', 'memory', 'episodes'), { recursive: true });
writeFileSync(join(root, '.deepseek', 'memory', 'episodes', '2026-08-15-selftest.md'), '# 2026-08-15 事件卡\n\n内容……\n');
const recAPath = join(recordsDir, 'rec-a.md');
writeFileSync(recAPath, readFileSync(recAPath, 'utf8').replace('\n---\n', '\nsource: \'[[2026-08-15-selftest]]\'\n---\n'), 'utf8');
const recBPath = join(recordsDir, 'rec-b.md');
writeFileSync(recBPath, readFileSync(recBPath, 'utf8').replace('\n---\n', '\nsource: \'[[nonexistent-episode]]\'\n---\n'), 'utf8');
writeFileSync(join(recordsDir, 'index.md'), '- [[rec-a|子序列证明模式]]\n');
const s6Report = buildAuditReport(root, { parseHookFrontmatter, tokenize, maintainHookStats: true });
check('s6: missing source detected', s6Report.structural?.missingSource >= 2, JSON.stringify(s6Report.structural));
check('s6: broken link detected', s6Report.structural?.brokenLinks >= 1);
check('s6: not-in-index detected', s6Report.structural?.notInIndex >= 3);
check('s6: report carries 结构校验 line', s6Report.report.includes('结构校验'));

// ── 19. query coverage weak-signal indicator (probe finding) ───────────────
check('coverage: full hit = 1', queryCoverage(tokenize('子列 收敛'), tokenize('子列选取 收敛性')) === 1);
check('coverage: partial hit', (() => { const q = tokenize('谱半径 gelfand 估计'); const d = tokenize('矩阵 估计 杂想'); const cov = queryCoverage(q, d); return cov > 0 && cov < 0.5; })());
check('coverage: no hit = 0', queryCoverage(tokenize('gelfand'), tokenize('矩阵')) === 0);

// ── 11. dialogue-index cache schema gate (pre-filter caches must rebuild) ──
check('cacheIndexValid: current version accepted', cacheIndexValid({ schemaVersion: 2, generatedAt: 1, sources: [], entries: [] }) === true);
check('cacheIndexValid: pre-filter cache (no version) rejected', cacheIndexValid({ generatedAt: 1, sources: [], entries: [] }) === false);
check('cacheIndexValid: older version rejected', cacheIndexValid({ schemaVersion: 1, generatedAt: 1, sources: [], entries: [] }) === false);
check('cacheIndexValid: malformed rejected', cacheIndexValid(null) === false && cacheIndexValid({ schemaVersion: 2 }) === false);

// ── 12. loopback link templates carry the CSRF token ───────────────────────
const prevLinkUrl = process.env.DSH_OBSIDIAN_LINK_URL;
const prevFeedbackToken = process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN;
process.env.DSH_OBSIDIAN_LINK_URL = 'http://127.0.0.1:39999';
process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN = 'test-token-42';
const linkSection = buildMemorySection(
  { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
  'live-session', { sources: [], entries: [] }, undefined, '', '');
check('links: /open template carries t=', linkSection.includes('/open?path=<vault 相对路径，原样放入>&t=test-token-42)'));
check('links: /feedback confirm carries t=', linkSection.includes('action=confirm&t=test-token-42)'));
check('links: /feedback wrong carries t=', linkSection.includes('action=wrong&t=test-token-42)'));
// 记忆卡也需要一个「可打开」的模板（2026-09-21）。此前只教了「笔记」用 /open，对记忆卡只给
// /feedback 链接，于是模型引用卡时要么写纯文本（点不开）、要么把笔记规则推广成
// `/open?path=.deepseek/…`（在 Obsidian 里静默失败）。这条断言钉住那个缺口：
check('links: memory cards get an /open template too (not just notes)',
  linkSection.includes('/open?path=<卡路径>&t=test-token-42)'),
  linkSection.slice(linkSection.indexOf('记忆卡'), linkSection.indexOf('记忆卡') + 200));
check('links: the card feedback row is told to link the card title, not write a bare path',
  linkSection.includes('把「依据的记忆：」后面的卡标题写成上面那个链接'),
  linkSection.slice(linkSection.indexOf('依据的记忆'), linkSection.indexOf('依据的记忆') + 160));
if (prevLinkUrl === undefined) delete process.env.DSH_OBSIDIAN_LINK_URL; else process.env.DSH_OBSIDIAN_LINK_URL = prevLinkUrl;
if (prevFeedbackToken === undefined) delete process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN; else process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN = prevFeedbackToken;

// ── 13. capture policy (control surface 1c) ────────────────────────────────
check('policy: defaults when missing/empty (all ask)',
  parseCapturePolicy('').idea === 'ask' && parseCapturePolicy('').fact === 'ask' && parseCapturePolicy('').preference === 'ask');
check('policy: parses valid modes',
  (() => { const pol = parseCapturePolicy('---\nidea: ask\nfact: ask\npreference: off\n---'); return pol.fact === 'ask' && pol.preference === 'off'; })());
check('policy: invalid values keep defaults',
  (() => { const pol = parseCapturePolicy('---\nidea: auto\nfact: maybe\npreference: off\n---'); return pol.idea === 'auto' && pol.fact === 'ask' && pol.preference === 'off'; })());
check('config: parses standalone settings', (() => { const c = parseMemoryConfig('---\nenabled: false\ndialogueIndex: false\n---'); return c.enabled === false && c.dialogueIndex === false; })());
check('config: missing/empty → null', parseMemoryConfig('') === null && parseMemoryConfig('no frontmatter') === null);
writeFileSync(join(root, '.deepseek', 'config.md'), '---\nenabled: false\nreminders: false\n---\n# 说明\n');
check('config: reads workspace config.md and disables', (() => { const c = parseMemoryConfig(memoryConfigText(root)); return c !== null && c.enabled === false && c.reminders === false; })());
writeFileSync(join(root, '.deepseek', 'capture-policy.md'), card([
  '---',
  'idea: ask',
  'fact: ask',
  'preference: off',
  '---',
  '# 捕获策略'
]));
const policySection = buildMemorySection(
  { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
  'live-session', { sources: [], entries: [] }, undefined, '', '');
check('policy: section injected with modes',
  policySection.includes('想法 idea: ask') && policySection.includes('事实 fact（事实/事件/指令/工作产物）: ask')
  && policySection.includes('偏好 preference（画像/记号）: off')
  && policySection.includes('结构 structure（主题/定理索引/问题模板/策略卡）: auto'));
check('policy: the section names which layers each gate owns',
  policySection.includes('fact→records') && policySection.includes('structure→topics/'));
check('policy: file present → no missing-file hint', !policySection.includes('策略文件缺失'));

// ── 13b. 固化闸门（2026-10-01，用户拍板；证据 Zhang et al. arXiv:2605.12978 Table 5）──
// 让模型**每轮**把对话固化成抽象条目会让记忆越写越差（"就地改写旧条目"单项最伤、
// "写新内容时旧抽象可见"是同一批最大一跳），所以固化必须是**被请求的**动作。
// 这条规则必须同时活在**两处**：注入文本（管老 vault，协议副本不会更新）与
// `dsh/templates/vault-AGENTS.md`（管新安装的库）。钉住两处，是防"改一处忘另一处"——
// 而这个仓库恰好有 15 处正则被复制、最后靠守卫才拦住的先例（坑 65）。
check('consolidation gate: the injected capture-policy section states it explicitly',
  policySection.includes('固化是显式动作') && policySection.includes('不是每轮例行动作')
  && policySection.includes('没有用户同意') && policySection.includes('「没写」不是失败'),
  policySection.split('\n').filter((line) => line.includes('固化')).join(' || '));
{
  // Path anchored on THIS FILE's location (`scripts/`), not on `process.cwd()`: a suite
  // that only reads the right file when run from the repo root is a suite that silently
  // checks nothing when run from anywhere else (the "empty/missing fixture ⇒ assertion
  // passes" family this repo keeps hitting).
  const templateText = readFileSync(join(resolve(import.meta.dirname, '..'), 'dsh', 'templates', 'vault-AGENTS.md'), 'utf8');
  check('consolidation gate: the vault protocol template states the SAME rule (two homes, both pinned)',
    templateText.includes('固化是显式动作，不是每轮收尾的例行动作')
    && templateText.includes('没有用户同意')
    // The template keeps the ASCII quotes around 没写 (the injected copy uses 「」 to avoid
    // nested double quotes inside a JS string); both spellings are asserted so a future
    // reword of either home has to update both.
    && (templateText.includes('"没写"不是失败') || templateText.includes('「没写」不是失败')),
    templateText.split('\n').filter((line) => line.includes('固化是显式动作')).join(' || ').slice(0, 120));
  // 两处必须说的是同一件事：注入文本里点名了这条闸门的**默认档位**（先问）与两个例外。
  check('consolidation gate: both homes name the same default (ask) and the same two exceptions',
    policySection.includes('先问') && policySection.includes('当场明确要求记录')
    && templateText.includes('默认执行方式是"先问"') && templateText.includes('当场明确'),
    JSON.stringify({
      injectedHasDefault: policySection.includes('先问'),
      templateHasDefault: templateText.includes('默认执行方式是"先问"')
    }));
}

// ── 13c. 弹窗的硬前置（2026-10-14，用户报障）────────────────────────────────
// 用户原话：「agent 思考完了不先回答，而是马上让用户选择……用户都不知道有什么东西，怎么去
// 做决策呢」。同一套"两处同押"纪律见 13b：**注入文本管存量 vault**（协议副本不重装就不更新），
// 模板管新安装的库。断言锚在这两条文案上——它们就是约束本身，改文案必须同时改两处。
{
  const templateText = readFileSync(join(resolve(import.meta.dirname, '..'), 'dsh', 'templates', 'vault-AGENTS.md'), 'utf8');
  const asked = (text) => text.includes('先回答，再让人选')
    && text.includes('弹窗不能是一轮里的第一件事') && text.includes('选项要自解释');
  check('ask-before-answering: the INJECTED section makes explaining a hard precondition',
    asked(policySection),
    policySection.split('\n').filter((line) => line.includes('先回答，再让人选')).join(' || ').slice(0, 140));
  check('ask-before-answering: the vault protocol template states the SAME rule (two homes, both pinned)',
    asked(templateText),
    templateText.split('\n').filter((line) => line.includes('先回答，再让人选')).join(' || ').slice(0, 140));
}

// ── 14. hook usage history (panel trend, handoff item 3) ───────────────────
const hookCards = [
  { rel: '.deepseek/memory/records/rec-a.md', hook: { uses: '1' }, uses: 4, successRate: 0.8 },
  { rel: '.deepseek/memory/records/rec-b.md', hook: { uses: '5' }, uses: 6, successRate: 0.9 },
  { rel: '.deepseek/memory/records/no-hook.md', hook: null, uses: 1, successRate: null }
];
const h1 = buildHookHistory({}, hookCards, '2026-08-15');
check('history: appends one point per hook card', h1.snapshots['.deepseek/memory/records/rec-a.md']?.length === 1 && h1.snapshots['.deepseek/memory/records/no-hook.md'] === undefined);
const h2 = buildHookHistory(h1, hookCards, '2026-08-16');
check('history: new day appends', h2.snapshots['.deepseek/memory/records/rec-a.md']?.length === 2);
const h3 = buildHookHistory(h2, hookCards, '2026-08-16');
check('history: same day updates in place', h3.snapshots['.deepseek/memory/records/rec-a.md']?.length === 2 && h3.snapshots['.deepseek/memory/records/rec-a.md'][1].date === '2026-08-16');
const h4 = buildHookHistory(h3, hookCards, '2026-08-17', 3);
check('history: per-card cap respected', h4.snapshots['.deepseek/memory/records/rec-a.md']?.length <= 3);
// The file's own format marker (2026-10-15, coupling assessment §4 P3). Without it a reader cannot
// tell "the shape changed" from "there is no history", and the assertion is cheap: the builder's
// return value IS what `writeHookHistory` persists. A mutation sweep found this had NO coverage —
// deleting the field left the whole suite green.
check('hook history: every snapshot carries the file format marker (schemaVersion)',
  h1.schemaVersion === 1 && h4.schemaVersion === 1,
  JSON.stringify({ first: h1.schemaVersion, later: h4.schemaVersion }));

// ── 21. strategy layer (strategy-layer.md) ─────────────────────────────────
const stratFm = [
  'difficulty: definition-level-proof',
  'domain: [analysis, probability]',
  'problem_type: proof',
  'strategies:',
  '  - move: 等价刻画',
  '    retrieve: [similar-problem, theorem]',
  '  - move: 反证法',
  '    retrieve: [similar-problem, proven-path]',
  'abstraction:',
  '  concrete: "定义层证明 → 等价刻画"',
  '  principle: "定义难证时先找等价刻画"',
  '  generalize: "任何逐点展开繁琐的场景"',
  'verified: single-source'
].join('\n');
check('strategy: surface carries difficulty + moves + abstraction',
  (() => { const s = strategySurface(stratFm);
    return s.includes('definition-level-proof') && s.includes('等价刻画') && s.includes('反证法') && s.includes('定义难证时先找等价刻画'); })());
check('strategy: moves + retrieve + abstraction parsed',
  (() => { const m = strategyMoves(stratFm); const r = strategyRetrieve(stratFm); const a = strategyAbstraction(stratFm);
    return m.length === 2 && m[0] === '等价刻画' && r.includes('similar-problem') && r.includes('proven-path') && a.includes('定义层证明 → 等价刻画'); })());
check('strategy: composePassage uses strategy surface',
  (() => { const p = composePassage('strategy', { title: '定义层证明破局', strategy: strategySurface(stratFm), body: '# 一句话' });
    return p.includes('定义层证明破局') && p.includes('等价刻画'); })());

// ── 20. feedback: inapplicable must not degrade the card (MemTrapBench Trauma) ─
const fbCard = join(recordsDir, 'fb-card.md');
writeFileSync(fbCard, card([
  '---',
  'id: fb-card',
  'type: artifact',
  'status: active',
  'updated: 2026-08-01',
  'title: 反馈测试卡',
  'hook:',
  '  operator: probability',
  '  success_rate: 0.8',
  '  verified: user-confirmed',
  '---',
  '',
  '# 反馈测试卡'
]));
const fbResult = applyFeedback(fbCard, 'inapplicable');
const fbAfter = readFileSync(fbCard, 'utf8');
check('feedback: inapplicable marks context but keeps success_rate/verified',
  fbResult.ok === true && /success_rate:\s*0.8/.test(fbAfter) && /verified:\s*user-confirmed/.test(fbAfter) && fbAfter.includes('last_not_applicable'));

// ── 21b. boundary narrowing: a rejection must SHRINK the scope (item 8) ──────
//
// MSCE's `shrink`: a user rejection narrows the applicability boundary rather than
// only lowering a success rate. Hanging it off `inapplicable` (not `wrong`) is the
// semantic line: `wrong` means the content is bad, `inapplicable` means the content
// is fine but this context is outside its scope — which is what a boundary records.
{
  const narrowRoot = mkdtempSync(join(tmpdir(), 'dsh-shrink-'));
  const relPath = '.deepseek/memory/records/shrink-me.md';
  const abs = join(narrowRoot, ...relPath.split('/'));
  mkdirSync(join(abs, '..'), { recursive: true });
  mkdirSync(join(narrowRoot, '.deepseek', 'cache'), { recursive: true });
  writeFileSync(abs, [
    '---', 'title: 可收窄卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    "source: '[[ep-1]]'", 'hook:', '  operator: analysis', '  verified: single-source',
    '---', '', '# 可收窄卡', '', '正文讨论 谱半径 与 紧算子 的关系。', ''
  ].join('\n'), 'utf8');
  // A recent retrieval told us which query surfaced this card. Fragments are taken
  // from it only when they already appear in the card.
  writeFileSync(join(narrowRoot, '.deepseek', 'cache', 'retrieval-stats.json'), JSON.stringify({
    [relPath]: { uses: 1, last_used: '2026-09-10', last_query: '谱半径 与 无关词' }
  }), 'utf8');

  const beforeNarrow = readFileSync(abs, 'utf8');
  const narrowed = applyFeedback(abs, 'inapplicable', narrowRoot);
  const afterNarrow = readFileSync(abs, 'utf8');
  check('shrink: an inapplicable verdict appends the rejected context to not_applicable_when',
    afterNarrow.includes('谱半径') && /not_applicable_when:/.test(afterNarrow) && !/not_applicable_when:/.test(beforeNarrow),
    JSON.stringify(afterNarrow.split('\n').filter((l) => l.includes('not_applicable_when'))));
  check('shrink: words absent from the card are NOT invented into its boundary',
    !afterNarrow.includes('无关词'),
    JSON.stringify(afterNarrow.split('\n').filter((l) => l.includes('not_applicable_when'))));
  check('shrink: the receipt names what was added, so the user sees the scope change',
    narrowed.ok === true && String(narrowed.message ?? '').includes('收窄'),
    JSON.stringify(narrowed));

  // And the narrowed boundary must actually gate: the very query that was rejected
  // now withholds the card and says why (that is the point of narrowing at all).
  const shrinkDoc = buildRecallDoc(relPath, readFileSync(abs, 'utf8'));
  const gatedByBoundary = rankRecallDocuments([shrinkDoc], '谱半径 的问题', {});
  check('shrink: the rejected query is now WITHHELD by the boundary, with the matched phrase',
    gatedByBoundary.matches.length === 0
    && gatedByBoundary.excluded.length === 1
    && gatedByBoundary.excluded[0].boundaryHits.includes('谱半径'),
    JSON.stringify({ matches: gatedByBoundary.matches.length, excluded: gatedByBoundary.excluded }));

  // `wrong` must NOT move the boundary: it is a verdict about content, not scope.
  // Probed on a CLEAN card (no prior narrowing), because re-running it on the card
  // that `inapplicable` already narrowed proves nothing: the phrase is already in
  // the boundary, so "do not duplicate" would hide a wrongly-placed shrink. An
  // earlier version of this assertion did exactly that and survived the mutation.
  const wrongOnlyPath = '.deepseek/memory/records/shrink-wrong-only.md';
  const wrongOnlyAbs = join(narrowRoot, ...wrongOnlyPath.split('/'));
  writeFileSync(wrongOnlyAbs, [
    '---', 'title: 只判错卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    "source: '[[ep-1]]'", 'hook:', '  operator: analysis', '  verified: single-source',
    '---', '', '# 只判错卡', '', '正文也谈 谱半径。', ''
  ].join('\n'), 'utf8');
  writeFileSync(join(narrowRoot, '.deepseek', 'cache', 'retrieval-stats.json'), JSON.stringify({
    [wrongOnlyPath]: { uses: 1, last_used: '2026-09-10', last_query: '谱半径 与 无关词' }
  }), 'utf8');
  applyFeedback(wrongOnlyAbs, 'wrong', narrowRoot);
  check('shrink: a `wrong` verdict on a CLEAN card leaves the boundary untouched',
    !/not_applicable_when:/.test(readFileSync(wrongOnlyAbs, 'utf8')),
    JSON.stringify(readFileSync(wrongOnlyAbs, 'utf8').split('\n').filter((l) => l.includes('not_applicable_when'))));

  // ── the QUOTED boundary form the template actually recommends ─────────────
  // Found 2026-09-17 by probing `not_applicable_when: "…"` (templates write it with
  // quotes): the old code split the raw line, so the opening quote stayed attached to
  // the first segment and the value became `"等价刻画…时"、谱半径`. The gate matches by
  // substring, so a quoted segment almost never fires — the boundary would silently
  // stop working while looking healthy.
  {
    const quotedRoot = mkdtempSync(join(tmpdir(), 'dsh-quoted-'));
    const quotedRel = '.deepseek/memory/records/quoted.md';
    const quotedAbs = join(quotedRoot, ...quotedRel.split('/'));
    mkdirSync(join(quotedAbs, '..'), { recursive: true });
    mkdirSync(join(quotedRoot, '.deepseek', 'cache'), { recursive: true });
    writeFileSync(quotedAbs, [
      '---', 'title: 带引号边界的卡', 'type: fact', 'status: active', "source: '[[ep-1]]'",
      'hook:', '  operator: analysis', '  verified: single-source',
      '  not_applicable_when: "等价刻画不存在或更繁时"',
      '---', '', '# 带引号边界的卡', '', '正文谈 谱半径。', ''
    ].join('\n'), 'utf8');
    writeFileSync(join(quotedRoot, '.deepseek', 'cache', 'retrieval-stats.json'), JSON.stringify({
      [quotedRel]: { uses: 1, last_used: '2026-09-10', last_query: '谱半径 与 无关词' }
    }), 'utf8');
    applyFeedback(quotedAbs, 'inapplicable', quotedRoot);
    const quotedText = readFileSync(quotedAbs, 'utf8');
    const quotedValue = /^\s*not_applicable_when:\s*(.*)$/m.exec(quotedText)?.[1] ?? '';
    check('shrink: a QUOTED boundary is unwrapped, not turned into a quoted segment',
      !quotedValue.includes('"') && quotedValue.includes('等价刻画不存在或更繁时') && quotedValue.includes('谱半径'),
      JSON.stringify(quotedValue));
    const quotedDoc = buildRecallDoc(quotedRel, quotedText);
    check('shrink: both the pre-existing boundary and the added one actually gate',
      rankRecallDocuments([quotedDoc], '谱半径 的问题', {}).excluded.length === 1
      && rankRecallDocuments([quotedDoc], '等价刻画不存在 的情况', {}).excluded.length === 1,
      JSON.stringify({
        added: rankRecallDocuments([quotedDoc], '谱半径 的问题', {}).excluded.length,
        original: rankRecallDocuments([quotedDoc], '等价刻画不存在 的情况', {}).excluded.length
      }));
    rmSync(quotedRoot, { recursive: true, force: true });
  }

  // The recording side, asserted directly. Without this the write could be deleted
  // and every other assertion would still pass (it did — that is why the function
  // is exported).
  recordRetrievalStats(narrowRoot, [relPath], '谱半径 上下文查询');
  await new Promise((resolve) => setTimeout(resolve, 0));
  const recorded = JSON.parse(readFileSync(join(narrowRoot, '.deepseek', 'cache', 'retrieval-stats.json'), 'utf8'));
  check('shrink: a retrieval records the query as last_query, so a later rejection can name the context',
    recorded[relPath]?.last_query === '谱半径 上下文查询',
    JSON.stringify(recorded[relPath]));
  rmSync(narrowRoot, { recursive: true, force: true });
}

// ── 22. self-correction (P1a/P1b/P2/P3/P4/P5) ───────────────────────────────
// P1a/P4: superseded and duplicate_of cards are evidence only, not candidates.
check('eligible: superseded card excluded', isRecallEligible('superseded', '') === false);
check('eligible: duplicate_of card excluded', isRecallEligible('active', '[[rec-b]]') === false);
check('eligible: normal card eligible', isRecallEligible('active', '') === true && isRecallEligible('', '') === true);
check('classify: archive tree skipped', classifyVaultDoc('.deepseek/archive/records/rec-x.md') === 'skip');
// ── archive is a MOVE, not a deletion (2026-09-18) ─────────────────────────
// The default above was the whole bug: `archive/` is out of the corpus AND out of
// the injected timeline, so archiving meant forgetting. Recovered evidence has to
// keep its UNDERLYING kind (so passages/hooks/gates keep working) and be reachable
// on request.
check('archive: an archived card classifies as its underlying kind when asked for',
  classifyVaultDoc('.deepseek/archive/records/rec-x.md', { includeArchived: true }) === 'record'
  && classifyVaultDoc('.deepseek/archive/strategy/s.md', { includeArchived: true }) === 'strategy',
  classifyVaultDoc('.deepseek/archive/records/rec-x.md', { includeArchived: true }));
check('archive: asking for archives does NOT change the default (skip stays skip)',
  classifyVaultDoc('.deepseek/archive/records/rec-x.md') === 'skip'
  && classifyVaultDoc('.deepseek/archive/records/rec-x.md', {}) === 'skip');
{
  // Retrieval level: an archived card is returned only with includeArchived, carries
  // the visible marker, and is demoted below a live card of equal relevance.
  const archivedDoc = buildRecallDoc('.deepseek/archive/records/arch.md', card([
    '---', 'title: 归档的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'hook:', '  operator: probability', '  pattern: archived_pattern_here',
    '  verified: single-source', '---', '', '# 归档内容 borel cantelli'
  ]), { includeArchived: true });
  const liveDoc = buildRecallDoc('.deepseek/memory/records/live.md', card([
    '---', 'title: 在用的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'hook:', '  operator: probability', '  pattern: archived_pattern_here',
    '  verified: single-source', '---', '', '# 在用内容 borel cantelli'
  ]));
  check('archive: the archived doc is built (not skipped) when explicitly included',
    archivedDoc !== null && archivedDoc.archived === true && liveDoc.archived === false,
    JSON.stringify({ archived: archivedDoc?.archived, live: liveDoc?.archived }));
  const withoutFlag = rankRecallDocuments([archivedDoc, liveDoc], 'archived_pattern_here', {});
  check('archive: an archived card never outranks a live card of the same relevance',
    withoutFlag.matches.findIndex((m) => m.path.includes('live.md')) < withoutFlag.matches.findIndex((m) => m.path.includes('arch.md')),
    JSON.stringify(withoutFlag.matches.map((m) => m.path)));
  check('archive: the recovered snippet is LABELLED, so evidence is not read as current knowledge',
    withoutFlag.matches.some((m) => m.path.includes('arch.md') && m.snippet.startsWith('［已归档')),
    withoutFlag.matches.find((m) => m.path.includes('arch.md'))?.snippet.slice(0, 30) ?? '');
}

// P4: duplicate_of written deterministically on the redundant side (rec-c is
// the lower-uses side of the rec-b/rec-c pair detected in section 4).
const recCAfter = readFileSync(join(recordsDir, 'rec-c.md'), 'utf8');
check('audit: duplicate_of written on redundant card', recCAfter.includes('duplicate_of:') && recCAfter.includes('rec-b'));

// P1b: wrong feedback demotes harder and flags re-review.
const wrongCard = join(recordsDir, 'wrong-card.md');
writeFileSync(wrongCard, card([
  '---',
  'id: wrong-card',
  'type: fact',
  'status: active',
  'updated: 2026-08-10',
  'title: 待重审错误卡',
  'hook:',
  '  operator: probability',
  '  success_rate: 0.9',
  '  verified: user-confirmed',
  '---',
  '',
  '# 待重审错误卡'
]));
const wrongRes = applyFeedback(wrongCard, 'wrong');
const wrongAfter = readFileSync(wrongCard, 'utf8');
check('feedback: wrong caps success_rate at 0.35', wrongRes.ok === true && /success_rate:\s*0.35/.test(wrongAfter));
check('feedback: wrong downgrades verified one level', /verified:\s*cross-referenced/.test(wrongAfter) && !/verified:\s*user-confirmed/.test(wrongAfter));
check('feedback: wrong flags needs_review + last_wrong', wrongAfter.includes('needs_review: true') && wrongAfter.includes('last_wrong:'));

// P2: pending-re-review list in the audit.
const p2Report = buildAuditReport(root, { parseHookFrontmatter, tokenize, maintainHookStats: false });
check('audit: pending review lists needs_review card', (p2Report.pendingReview ?? []).includes('.deepseek/memory/records/wrong-card.md'));
check('audit: report carries 待重审 line', p2Report.report.includes('待重审'));
// confirm resolves a prior ❌ (clears the re-review flag).
const confirmRes = applyFeedback(wrongCard, 'confirm');
const confirmAfter = readFileSync(wrongCard, 'utf8');
check('feedback: confirm clears needs_review', confirmRes.ok === true && /needs_review:\s*false/.test(confirmAfter));

// P5: strategy cards read top-level uses/success_rate and get promoted. `source` is
// present because promotion now also requires traceable evidence (grounding gate):
// a candidate that met the usage bar but has no provenance stays a candidate.
mkdirSync(join(root, '.deepseek', 'strategy'), { recursive: true });
writeFileSync(join(root, '.deepseek', 'strategy', 'strat-x.md'), card([
  '---',
  'type: strategy',
  'status: candidate',
  'difficulty: definition-level-proof',
  'domain: [analysis]',
  'provenance: agent',
  'source: \'[[2026-08-01-episode-proof]]\'',
  'verified: single-source',
  'uses: 5',
  'success_rate: 0.8',
  'updated: 2026-08-10',
  '---',
  '',
  '# 定义层证明破局'
]));
buildAuditReport(root, { parseHookFrontmatter, tokenize, maintainHookStats: false });
const stratXAfter = readFileSync(join(root, '.deepseek', 'strategy', 'strat-x.md'), 'utf8');
check('strategy: candidate promoted to active at uses>=3 + rate>=0.6', /^status:\s*active/m.test(stratXAfter));

// P3: auto-archive moves the strict safe subset (off unless autoArchive:true).
const archCard = join(recordsDir, 'arch-card.md');
writeFileSync(archCard, card([
  '---',
  'id: arch-card',
  'type: fact',
  'status: active',
  'updated: 2026-01-01',
  'title: 应归档卡',
  'hook:',
  '  operator: number-theory',
  '  uses: 0',
  '---',
  '',
  '# 应归档卡'
]));
const p3Report = buildAuditReport(root, { parseHookFrontmatter, tokenize, maintainHookStats: false, autoArchive: true });
check('auto-archive: target detected in report', (p3Report.autoArchiveTargets ?? []).some((t) => t.rel.includes('arch-card.md')));
check('auto-archive: card moved out of records/', !existsSync(archCard) && existsSync(join(root, '.deepseek', 'archive', 'records', 'arch-card.md')));

// ── 23. dialogue capture (obelisk-comparison.md) ────────────────────────────
// Pure helpers first.
const fakeEvents = [
  { type: 'session', id: 's1', cwd: root, createdAt: 1787600000000 },
  { type: 'user/message', seq: 1, time: 1000, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Q1' }] } },
  { type: 'assistant/message', seq: 2, time: 2000, data: { message: { content: [{ type: 'reasoning', text: '思考' }, { type: 'text', text: 'A1' }] } } },
  { type: 'user/message', seq: 3, time: 3000, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Q2' }] } },
  { type: 'assistant/message', seq: 4, time: 4000, data: { message: { content: [{ type: 'text', text: 'A2' }] } } }
];
const capEntry = distillSession(fakeEvents, { userClip: 4000, assistantClip: 4000 });
check('capture: distill keeps full conversation, drops reasoning, carries seq',
  capEntry.messages.length === 4 && !capEntry.messages.map((m) => m.text).join('|').includes('思考') && capEntry.messages.every((m) => Number.isFinite(m.seq)) && capEntry.createdAt === 1787600000000);
check('capture: planSessionDelta returns only seq > lastSeq', (() => {
  const p = planSessionDelta(capEntry, { lastSeq: 2 });
  return p !== null && p.delta.length === 2 && p.delta[0].seq === 3 && p.lastSeq === 4;
})());
check('capture: planSessionDelta null when nothing new', planSessionDelta(capEntry, { lastSeq: 4 }) === null);
check('capture: renderConversationTail keeps the tail', (() => {
  const t = renderConversationTail([{ role: 'user', text: '早' }, { role: 'assistant', text: '中' }, { role: 'user', text: '晚' }], 10);
  return t !== null && t.includes('晚') && t.includes('中') && !t.includes('早');
})());
check('capture: localDateFromMs formats local date', /^\d{4}-\d{2}-\d{2}$/.test(localDateFromMs(1787600000000)));

// End-to-end: real zstd session logs → episode files + marker.
// Artifacts live in their own `<session-id>` directory, matching the harness
// layout (and the V2/V3 pairing rule the selection logic in §25 relies on).
const sessionsDir = join(root, 'sessions');
mkdirSync(join(sessionsDir, 's1'), { recursive: true });
mkdirSync(join(sessionsDir, 's2'), { recursive: true });
const mkLog = (id, cwd, events) => zstdCompressSync(Buffer.from(events.map((e) => JSON.stringify(e)).join('\n') + '\n', 'utf8'));
const captureBase = (id) => ({ type: 'session', id, cwd: root, createdAt: Date.now() - 86400000 });
writeFileSync(join(sessionsDir, 's1', 'session.jsonl.zstd'), mkLog('session-cap-1', root, [
  captureBase('session-cap-1'),
  { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '如何从依测度收敛到 a.s.' }] } },
  { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'reasoning', text: '内部思考' }, { type: 'text', text: '用子列论证' }] } } }
]));
writeFileSync(join(sessionsDir, 's2', 'session.jsonl.zstd'), mkLog('session-cap-2', join(root, '..'), [
  { type: 'session', id: 'session-cap-2', cwd: join(root, '..'), createdAt: Date.now() },
  { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '不该进来的会话' }] } }
]));

const capResult = runSessionCapture(root, sessionsDir);
const capState = JSON.parse(readFileSync(join(root, '.deepseek', 'cache', 'captured-sessions.json'), 'utf8'));
const epDir = join(root, '.deepseek', 'memory', 'episodes');
const epFiles = readdirSync(epDir).filter((f) => f.includes('session-cap-1'));
check('capture: in-vault session persisted to its own episode file', epFiles.length === 1);
check('capture: full conversation stored, reasoning excluded', (() => {
  const t = epFiles.length === 1 ? readFileSync(join(epDir, epFiles[0]), 'utf8') : '';
  return t.includes('依测度收敛') && t.includes('子列论证') && !t.includes('内部思考');
})());
check('capture: marker records lastSeq', capState.sessions?.['session-cap-1']?.lastSeq === 2);
check('capture: outside-vault session skipped', !('session-cap-2' in (capState.sessions ?? {})) && !capResult.captured.some((c) => c.id === 'session-cap-2'));

// Resume: same session grows → only the delta is appended.
writeFileSync(join(sessionsDir, 's1', 'session.jsonl.zstd'), mkLog('session-cap-1', root, [
  captureBase('session-cap-1'),
  { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '如何从依测度收敛到 a.s.' }] } },
  { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '用子列论证' }] } } },
  { type: 'user/message', seq: 3, time: 3, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '再问：反例呢？' }] } },
  { type: 'assistant/message', seq: 4, time: 4, data: { message: { content: [{ type: 'text', text: '反例见测度收敛不蕴含 a.s.' }] } } }
]));
const capResult2 = runSessionCapture(root, sessionsDir);
const capState2 = JSON.parse(readFileSync(join(root, '.deepseek', 'cache', 'captured-sessions.json'), 'utf8'));
const epText2 = readFileSync(join(epDir, epFiles[0]), 'utf8');
check('capture: resume appends only the delta', capState2.sessions?.['session-cap-1']?.lastSeq === 4 && capResult2.captured.length === 1);
check('capture: resume adds new turn without duplicating old', epText2.includes('反例见测度收敛') && epText2.split('用子列论证').length === 2);

// ── 23b. session-capture scan cache (the fix for the frozen-panel bug) ──────
// The capture pass and the panel badge used to fully zstd-decode EVERY session
// log before consulting the marker that would have skipped it, on Obsidian's
// renderer main thread: on a real 389-log / 367 MB store that froze the whole
// UI for ~48 s on every panel open. The scan now (a) reads only a log's 64 KiB
// header frame to decide whether it belongs to this vault, and (b) memoises the
// verdict per file revision, so an unchanged log is never read again.
const scanKey1 = join(sessionsDir, 's1', 'session.jsonl.zstd');
const scanKey2 = join(sessionsDir, 's2', 'session.jsonl.zstd');
const scanStat1 = statSync(scanKey1);
check('capture-scan: cache records a verdict for every scanned session',
  Object.keys(capState2.scanned ?? {}).length === 2);
check('capture-scan: foreign-workspace log cached as irrelevant (never decoded again)',
  capState2.scanned?.[scanKey2]?.inVault === false && capState2.scanned?.[scanKey2]?.pending === false);
check('capture-scan: captured log cached as settled',
  capState2.scanned?.[scanKey1]?.inVault === true && capState2.scanned?.[scanKey1]?.pending === false);
check('capture-scan: cache is keyed by the exact file revision',
  capState2.scanned?.[scanKey1]?.fp === `${scanKey1}|${scanStat1.mtimeMs}|${scanStat1.size}`);
check('capture-scan: unchanged store stays settled', countUncapturedSessions(root, sessionsDir) === 0);

// A grown log must invalidate its own record and re-enter the pending state.
writeFileSync(scanKey1, mkLog('session-cap-1', root, [
  captureBase('session-cap-1'),
  { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '如何从依测度收敛到 a.s.' }] } },
  { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '用子列论证' }] } } },
  { type: 'user/message', seq: 3, time: 3, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '再问：反例呢？' }] } },
  { type: 'assistant/message', seq: 4, time: 4, data: { message: { content: [{ type: 'text', text: '反例见测度收敛不蕴含 a.s.' }] } } },
  { type: 'user/message', seq: 5, time: 5, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '第三轮追问' }] } },
  { type: 'assistant/message', seq: 6, time: 6, data: { message: { content: [{ type: 'text', text: '第三轮回答' }] } } }
]));
check('capture-scan: a grown log re-enters the pending state',
  countUncapturedSessions(root, sessionsDir) === 1);
check('capture-scan: growth is captured as a delta',
  runSessionCapture(root, sessionsDir).captured.length === 1
  && readFileSync(join(epDir, epFiles[0]), 'utf8').includes('第三轮回答'));

// A log whose FIRST frame exceeds the 64 KiB head cannot be judged from its
// header. It must fall back to a full decode, not be cached as "irrelevant" —
// a wrong cached verdict would hide that session from capture forever.
mkdirSync(join(sessionsDir, 's3'), { recursive: true });
writeFileSync(join(sessionsDir, 's3', 'session.jsonl.zstd'), zstdCompressSync(Buffer.from([
  JSON.stringify({
    type: 'session', id: 'session-cap-big', cwd: root, createdAt: Date.now() - 3600000,
    // High-entropy padding: defeats compression, so the first frame really is
    // larger than the header window.
    pad: Array.from({ length: 70000 }, () => String.fromCharCode(33 + Math.floor(Math.random() * 94))).join('')
  }),
  JSON.stringify({ type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '大帧提问' }] } }),
  JSON.stringify({ type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '大帧回答' }] } } })
].join('\n') + '\n', 'utf8')));
const bigCapture = runSessionCapture(root, sessionsDir);
const bigState = JSON.parse(readFileSync(join(root, '.deepseek', 'cache', 'captured-sessions.json'), 'utf8'));
check('capture-scan: oversized first frame is still captured, not skipped',
  bigCapture.captured.some((c) => c.id === 'session-cap-big')
  && bigState.scanned?.[join(sessionsDir, 's3', 'session.jsonl.zstd')]?.inVault === true);

// ── 24. session-capture toggle (UI round-trip through config.md) ────────────
check('capture-toggle: defaults off when field absent', readSessionCaptureEnabled(root) === false);
setSessionCapture(root, false);
check('capture-toggle: writes false', readSessionCaptureEnabled(root) === false && readFileSync(join(root, '.deepseek', 'config.md'), 'utf8').includes('sessionCapture: false'));
setSessionCapture(root, true);
check('capture-toggle: writes true back', readSessionCaptureEnabled(root) === true);

// ── 25. dsh 0.1.5 session data format V3 (docs/dsh-0.1.5-adaptation.md) ──────
// The V3 migration writes `session.v3.jsonl.zstd` NEXT TO the V2 original it
// reaps, and keeps the original — so one session owns two artifacts whose names
// both end in `.jsonl.zstd`. Everything that walks the store must therefore
// count SESSIONS, not files, or a single conversation enters the dialogue index
// and the capture marker twice. The pure selection helpers are asserted first,
// then the real capture pass.
check('v3: sessionLogKey keys on the session directory, not the artifact name',
  sessionLogKey('C:\\s\\sessions\\proj-a\\session-abc\\session.v3.jsonl.zstd') === 'session-abc'
  && sessionLogKey('/home/u/.dsh/sessions/proj-a/session-abc/session.jsonl.zstd') === 'session-abc'
  // The V2 and V3 artifacts of one session must agree — that is the whole point.
  && sessionLogKey('C:\\s\\sessions\\proj-a\\session-abc\\session.v3.jsonl.zstd')
     === sessionLogKey('C:\\s\\sessions\\proj-a\\session-abc\\session.jsonl.zstd'));

check('v3: a V2/V3 pair collapses to the newest artifact (the migrated V3 file)', (() => {
  const kept = selectAuthoritativeLogs([
    { path: join(sessionsDir, 'p', 'session-abc', 'session.v3.jsonl.zstd'), mtimeMs: 200 },
    { path: join(sessionsDir, 'p', 'session-abc', 'session.jsonl.zstd'), mtimeMs: 100 }
  ]);
  return kept.length === 1 && kept[0].path.endsWith('session.v3.jsonl.zstd');
})());
check('v3: distinct sessions both survive the collapse', (() => {
  const kept = selectAuthoritativeLogs([
    { path: join(sessionsDir, 'p', 'session-a', 'session.v3.jsonl.zstd'), mtimeMs: 200 },
    { path: join(sessionsDir, 'p', 'session-b', 'session.jsonl.zstd'), mtimeMs: 100 }
  ]);
  return kept.length === 2;
})());

// Real store: the migrated V3 file is authoritative and only ONE artifact per
// session is ever returned, both under a loose and a tight `maxFiles`.
const v3Root = join(root, 'sessions-v3');
mkdirSync(join(v3Root, 'v3proj', 'session-v3-1'), { recursive: true });
const v2Path = join(v3Root, 'v3proj', 'session-v3-1', 'session.jsonl.zstd');
const v3Path = join(v3Root, 'v3proj', 'session-v3-1', 'session.v3.jsonl.zstd');
writeFileSync(v2Path, zstdCompressSync(Buffer.from([
  JSON.stringify({ type: 'session', version: 2, id: 'session-v3-1', cwd: root, createdAt: Date.now() - 7200000 }),
  JSON.stringify({ type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V2 原件里的旧提问' }] } }),
  JSON.stringify({ type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: 'V2 旧回答' }] } } })
].join('\n') + '\n', 'utf8')));
writeFileSync(v3Path, zstdCompressSync(Buffer.from([
  JSON.stringify({ type: 'session', version: 3, id: 'session-v3-1', cwd: root, createdAt: Date.now() - 7200000, isSeeded: false, delegationDepth: 0, agentPreset: 'notes-assistant' }),
  // V3-only surface: the system prompt became a message, and per-token chunk
  // events are gone (they live in assistant/message.data.stream[]).
  JSON.stringify({ type: 'system/message', seq: 1, time: 1, data: { source: { kind: 'plugin', plugin: '@deepseek-ai/dsh-system-prompt' }, content: [] }, surfaceOp: 'append' }),
  JSON.stringify({ type: 'user/message', seq: 2, time: 2, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V2 原件里的旧提问' }] }, surfaceOp: 'append' }),
  JSON.stringify({ type: 'assistant/message', seq: 3, time: 3, data: { message: { content: [{ type: 'reasoning', text: '内部思考' }, { type: 'text', text: 'V2 旧回答' }] }, stream: [] }, surfaceOp: 'append' }),
  JSON.stringify({ type: 'user/message', seq: 4, time: 4, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V3 迁移后的新提问' }] }, surfaceOp: 'append' }),
  JSON.stringify({ type: 'assistant/message', seq: 5, time: 5, data: { message: { content: [{ type: 'text', text: 'V3 新回答' }] }, stream: [] }, surfaceOp: 'append' })
].join('\n') + '\n', 'utf8')));

const v3Logs = findSessionLogs(v3Root, 20);
check('v3: one session pair yields exactly one log', v3Logs.length === 1);
check('v3: the migrated V3 file is the one selected', v3Logs[0]?.path === v3Path);
check('v3: maxFiles counts sessions, not files', findSessionLogs(v3Root, 1).length === 1);

// The V2 original is decoded only when its V3 successor is gone. Deleting the
// successor is the sharpest proof that the pair really collapsed to one entry
// instead of the V2 file merely being skipped for another reason.
const v3Decoded = decodeZstdSessionLog(readFileSync(v3Path));
check('v3: V3 log decodes across frames (header + appended frames)',
  v3Decoded.length >= 6 && v3Decoded[0]?.version === 3);
const v3Entry = distillSession(v3Decoded, { userClip: 4000, assistantClip: 4000 });
check('v3: distill reads V3 events (title/source/reasoning rules unchanged)',
  v3Entry.id === 'session-v3-1' && v3Entry.cwd === root
  && v3Entry.messages.length === 4
  && v3Entry.messages[1].text === 'V2 旧回答'
  && !v3Entry.messages.map((m) => m.text).join('|').includes('内部思考'));

const v3Captured = runSessionCapture(root, v3Root);
check('v3: capture takes the migrated artifact as authoritative',
  v3Captured.captured.some((c) => c.id === 'session-v3-1')
  && v3Captured.captured.find((c) => c.id === 'session-v3-1')?.lastSeq === 5);
check('v3: the migrated conversation lands in episode order (old turn, then new)', (() => {
  const files = readdirSync(epDir).filter((f) => f.includes('session-v3-1'));
  if (files.length !== 1) return false;
  const t = readFileSync(join(epDir, files[0]), 'utf8');
  return t.includes('V2 旧回答') && t.includes('V3 迁移后的新提问') && t.includes('V3 新回答')
    && !t.includes('内部思考')
    && t.indexOf('V2 旧回答') < t.indexOf('V3 新回答');
})());
check('v3: the session pair is scanned once, so nothing stays pending',
  countUncapturedSessions(root, v3Root) === 0);

rmSync(v3Path, { force: true });
check('v3: with the successor gone the V2 original is read again',
  findSessionLogs(v3Root, 20)[0]?.path === v2Path
  && runSessionCapture(root, v3Root).captured.some((c) => c.id === 'session-v3-1'));

// ── 25b. dsh 0.1.7 session data format V4 (docs/dsh-0.1.7-adaptation.md) ────
// V4 adds a THIRD artifact name, `session.v4.jsonl.zstd`, and the migration
// keeps the V3 original next to it — so v3+v4 coexistence is a long-lived state
// (measured on this machine: 2 session directories, V4 newer in both). The
// authority rule must therefore compare the GENERATION NUMBER, not a single
// `.v3.` label: the old rule returned `false` for `isNewerArtifact(v4, v3)`,
// which made the stale V3 file win every time. Fixtures below use V4 shapes
// captured from real 0.1.7-rc.2 logs (see .scratch-adapter-probe.md §A2), and
// the mtimes are DELIBERATELY CROSSED (v4 older, v3 newer) so generation
// preference is proven independently of mtime.
const v4Root = join(root, 'sessions-v4');
const v4SessionDir = join(v4Root, 'v4proj', 'session-v4-1');
mkdirSync(v4SessionDir, { recursive: true });
const v4V3Path = join(v4SessionDir, 'session.v3.jsonl.zstd');
const v4Path = join(v4SessionDir, 'session.v4.jsonl.zstd');
writeFileSync(v4V3Path, zstdCompressSync(Buffer.from([
  JSON.stringify({ type: 'session', version: 3, id: 'session-v4-1', cwd: root, createdAt: Date.now() - 7200000, isSeeded: false, delegationDepth: 0, agentPreset: 'notes-assistant' }),
  JSON.stringify({ type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V3 代里的旧提问' }] } }),
  JSON.stringify({ type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: 'V3 代旧回答' }] }, stream: [] } })
].join('\n') + '\n', 'utf8')));
writeFileSync(v4Path, zstdCompressSync(Buffer.from([
  JSON.stringify({ type: 'session', version: 4, id: 'session-v4-1', cwd: root, createdAt: Date.now() - 7200000, isSeeded: false, delegationDepth: 0, agentPreset: 'notes-assistant' }),
  JSON.stringify({ type: 'permission/preset', seq: 0, time: 0, data: { preset: 'math-memory-locked' } }),
  JSON.stringify({ type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V3 代里的旧提问' }] } }),
  JSON.stringify({ type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'reasoning', text: '内部思考' }, { type: 'text', text: 'V3 代旧回答' }] }, stream: [] } }),
  JSON.stringify({ type: 'user/message', seq: 3, time: 3, data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'V4 继任代的新提问' }] } }),
  JSON.stringify({ type: 'assistant/message', seq: 4, time: 4, data: { message: { content: [{ type: 'text', text: 'V4 新回答' }] }, stream: [] } })
].join('\n') + '\n', 'utf8')));
// Cross the mtimes on purpose: V3 is the NEWER file on disk.
const now = Date.now();
utimesSync(v4Path, new Date(now - 60000), new Date(now - 60000));
utimesSync(v4V3Path, new Date(now), new Date(now));

check('v4: the higher generation wins even when the older generation is the newer FILE',
  (() => {
    const kept = selectAuthoritativeLogs([
      { path: v4V3Path, mtimeMs: now },
      { path: v4Path, mtimeMs: now - 60000 }
    ]);
    return kept.length === 1 && kept[0].path === v4Path;
  })());
check('v4: a v2/v3/v4 triple collapses to the V4 artifact',
  (() => {
    const kept = selectAuthoritativeLogs([
      { path: join(v4SessionDir, 'session.jsonl.zstd'), mtimeMs: now },
      { path: v4V3Path, mtimeMs: now },
      { path: v4Path, mtimeMs: now }
    ]);
    return kept.length === 1 && kept[0].path === v4Path;
  })());
check('v4: the store scan selects the V4 file and counts one session',
  findSessionLogs(v4Root, 20).length === 1 && findSessionLogs(v4Root, 20)[0]?.path === v4Path);

// Real capture pass: the V4 artifact is what advances, so its lastSeq (4) is
// what the capture state must record — anchoring on the stale V3 file would
// pin `lastSeq` at 2 and make every later turn look like "no delta".
const v4Captured = runSessionCapture(root, v4Root);
check('v4: capture takes the V4 artifact as authoritative (lastSeq = 4, not 2)',
  v4Captured.captured.some((c) => c.id === 'session-v4-1')
  && v4Captured.captured.find((c) => c.id === 'session-v4-1')?.lastSeq === 4);
check('v4: the V4-only turn lands in the episode (and reasoning stays out)', (() => {
  const files = readdirSync(epDir).filter((f) => f.includes('session-v4-1'));
  if (files.length !== 1) return false;
  const t = readFileSync(join(epDir, files[0]), 'utf8');
  return t.includes('V4 继任代的新提问') && t.includes('V4 新回答') && !t.includes('内部思考');
})());

// ── 26. frontmatter writers: offsets, not replacement strings ───────────────
// The 2026-09-10 audit found two silent-corruption modes in the writers that
// back the panel's ✅/❌ buttons (docs/project-assessment-2026-09-10.md §2 P0):
//   (a) `text.replace(spanText, newText)` treats newText as a REPLACEMENT
//       STRING, so `$$`/`$&`/`$'`/`` $` `` in AGENT-AUTHORED frontmatter are
//       expanded — a math vault is exactly where `$$` appears in a title;
//   (b) an EMPTY frontmatter body makes the search string "", and
//       `replace("", x)` inserts at offset 0, pushing the closing `---` into the
//       middle of the file while the caller is told the write succeeded.
// Both are asserted here against a matrix of degenerate shapes.
const fmRoot = join(root, 'fm-writers');
mkdirSync(join(fmRoot, '.deepseek', 'memory', 'records'), { recursive: true });
const cardPath = (name) => join(fmRoot, '.deepseek', 'memory', 'records', name);
const CARD_TEMPLATE = (fm) => `---\n${fm}---\nbody line\n`;
const HOOK_SECTION = 'title: t\nhook:\n  verified: single-source\n';

for (const dollar of ['$$', '$&', "$'", '$`']) {
  const rel = `dollar-${dollar.replace(/[^a-z$&'`]/gi, '_')}.md`;
  const abs = cardPath(rel);
  const original = CARD_TEMPLATE(`title: 关于 ${dollar} 的表示\n${HOOK_SECTION}`);
  writeFileSync(abs, original, 'utf8');
  const res = applyFeedback(abs, 'confirm');
  const after = readFileSync(abs, 'utf8');
  check(`writers: frontmatter containing ${JSON.stringify(dollar)} survives a ✅ (no $-expansion)`,
    res.ok === true
    && after.includes(`title: 关于 ${dollar} 的表示`)
    && after.includes('verified: user-confirmed')
    && after.split('\n').filter((l) => l === '---').length === 2
    && after.trimEnd().endsWith('body line'));
}

// Empty frontmatter body: still a valid file, and the write lands INSIDE the
// block instead of before it.
{
  const abs = cardPath('empty-fm.md');
  writeFileSync(abs, '---\n\n---\nbody\n', 'utf8');
  const res = applyFeedback(abs, 'inapplicable');
  const after = readFileSync(abs, 'utf8');
  const lines = after.split('\n');
  check('writers: an EMPTY frontmatter block stays well-formed after a write',
    res.ok === true
    && lines[0] === '---'
    && lines[1].startsWith('last_not_applicable: ')
    && lines[2] === '---'
    && lines.slice(3).join('\n').includes('body'));
}
{
  // capture-policy.md goes through the same helper (setCapturePolicyMode also
  // refreshes `updated`, so assert the block shape rather than one exact line).
  const policyDir = join(fmRoot, 'policy-empty');
  mkdirSync(join(policyDir, '.deepseek'), { recursive: true });
  writeFileSync(join(policyDir, '.deepseek', 'capture-policy.md'), '---\n\n---\n# 捕获策略\n', 'utf8');
  setCapturePolicyMode(policyDir, 'fact', 'ask', '');
  const after = readFileSync(join(policyDir, '.deepseek', 'capture-policy.md'), 'utf8');
  const block = after.split('\n').slice(0, after.split('\n').indexOf('---', 1) + 1).join('\n');
  check('writers: empty-frontmatter capture-policy stays well-formed',
    after.startsWith('---\n')
    && block.includes('fact: ask')
    && block.includes('updated: ')
    && after.split('\n').filter((l) => l === '---').length === 2
    && after.includes('# 捕获策略'));
}

// CRLF and a frontmatter-free file: the span helper must not be fooled by
// either, and a file without frontmatter is refused rather than mangled.
{
  const abs = cardPath('crlf.md');
  writeFileSync(abs, '---\r\ntitle: t\r\nhook:\r\n  verified: single-source\r\n---\r\nbody\r\n', 'utf8');
  const res = applyFeedback(abs, 'confirm');
  const after = readFileSync(abs, 'utf8');
  check('writers: CRLF frontmatter keeps CRLF and only changes the target keys',
    res.ok === true && after.includes('\r\n') && after.includes('verified: user-confirmed') && !after.includes('\n\n'));
}
check('writers: a file with no frontmatter is refused, not rewritten', (() => {
  const abs = cardPath('no-fm.md');
  writeFileSync(abs, 'plain note\n', 'utf8');
  const res = applyFeedback(abs, 'confirm');
  return res.ok === false && readFileSync(abs, 'utf8') === 'plain note\n';
})());
check('writers: replaceFrontmatter returns null without frontmatter',
  replaceFrontmatter('plain\n', 'x') === null && frontmatterSpan('plain\n') === null);
check('writers: frontmatterSpan covers exactly the block body', (() => {
  const raw = '---\na: 1\n---\nbody\n';
  const span = frontmatterSpan(raw);
  return span !== null && span.text === 'a: 1' && raw.slice(span.start, span.end) === 'a: 1';
})());

// ── 27. archiveMemoryFile validates its source ─────────────────────────────
// It used to move whatever it was handed: a plain note, a whole directory, even
// the vault root. The route is loopback-reachable, so this is the last gate.
const archRoot = join(root, 'archive-guard');
mkdirSync(join(archRoot, '.deepseek', 'memory', 'records'), { recursive: true });
mkdirSync(join(archRoot, '.deepseek', 'archive'), { recursive: true });
writeFileSync(join(archRoot, 'IMPORTANT-NOTE.md'), '# user note\n', 'utf8');
writeFileSync(join(archRoot, '.deepseek', 'capture-policy.md'), '---\nfact: ask\n---\n', 'utf8');
writeFileSync(join(archRoot, '.deepseek', 'memory', 'records', 'card.md'), '---\n---\n', 'utf8');
const throws = (fn) => { try { fn(); return false; } catch { return true; } };
check('archive: a note outside the memory tree is refused',
  throws(() => archiveMemoryFile(archRoot, ['IMPORTANT-NOTE.md']))
  && existsSync(join(archRoot, 'IMPORTANT-NOTE.md')));
check('archive: a directory is refused',
  throws(() => archiveMemoryFile(archRoot, ['.deepseek', 'memory', 'records']))
  && existsSync(join(archRoot, '.deepseek', 'memory', 'records')));
check('archive: the vault root (".") is refused', throws(() => archiveMemoryFile(archRoot, ['.'])));
check('archive: config/capture-policy.md is refused (not a card)',
  throws(() => archiveMemoryFile(archRoot, ['.deepseek', 'capture-policy.md'])));
check('archive: a non-markdown target is refused',
  throws(() => archiveMemoryFile(archRoot, ['.deepseek', 'memory', 'records', 'x.txt'])));
check('archive: ".." segments are refused',
  throws(() => archiveMemoryFile(archRoot, ['.deepseek', 'memory', '..', '..', 'IMPORTANT-NOTE.md'])));
check('archive: a real memory card is still archived',
  archiveMemoryFile(archRoot, ['.deepseek', 'memory', 'records', 'card.md']).replace(/\\/g, '/')
    .endsWith('.deepseek/archive/records/card.md')
  && !existsSync(join(archRoot, '.deepseek', 'memory', 'records', 'card.md')));

// ── 28. the PRESET's own frontmatter writers (same $-expansion class) ───────
// dsh/preset/math-memory.mjs writes cards too: the daily audit syncs hook usage
// stats, marks duplicates and promotes strategy cards, and all four sites used
// `text.replace(fmMatch[1], rewritten)` — the same replacement-string hazard
// fixed in memory-admin.mjs. The audit scans records/ templates/ strategy/, so
// the fixture needs a real card in records/ (index.md is scaffold, skipped) and
// an ISOLATED vault: nesting it under the shared test root makes the audit walk
// that root's cards as well.
{
  const presetRoot = mkdtempSync(join(tmpdir(), 'dsh-preset-writers-'));
  for (const dir of ['.deepseek/memory/records', '.deepseek/memory/templates', '.deepseek/strategy', '.deepseek/memory/episodes']) {
    mkdirSync(join(presetRoot, dir), { recursive: true });
  }
  writeFileSync(join(presetRoot, '.deepseek', 'memory', 'profile.md'), '---\ntitle: p\n---\n', 'utf8');
  for (const scaffold of ['.deepseek/memory/records/index.md', '.deepseek/memory/templates/index.md', '.deepseek/memory/episodes/index.md']) {
    writeFileSync(join(presetRoot, scaffold), '# 索引\n', 'utf8');
  }

  const cardAbs = join(presetRoot, '.deepseek', 'memory', 'records', 'dollar-card.md');
  const original = [
    '---',
    'title: 关于 $$ 的表示 与 $& 的含义',
    'type: fact',
    'status: active',
    'verified: single-source',
    'updated: 2026-01-01',
    'source: 讨论',
    'hook:',
    '  operator: probability',
    '  pattern: exchangeable_sequence',
    // `uses: 0` makes the sync rewrite the block, which is what exercises the
    // offset splice (with a non-zero value the rewrite can be a no-op).
    '  uses: 0',
    '---',
    'body',
    ''
  ].join('\n');
  writeFileSync(cardAbs, original, 'utf8');

  const report = buildAuditReport(presetRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
  const after = readFileSync(cardAbs, 'utf8');
  check('preset writers: the audit actually saw the card',
    report?.counts?.cards === 1, `cards=${report?.counts?.cards}`);
  check('preset writers: a $$/$& title survives the audit stats sync',
    after.includes('title: 关于 $$ 的表示 与 $& 的含义'));
  check('preset writers: the file keeps exactly one frontmatter block',
    after.split('\n').filter((l) => l === '---').length === 2 && after.trimEnd().endsWith('body'));

  // The pathological case, asserted directly: the OLD formulation
  // (`text.replace(matched, rewritten)`) expands `$`-patterns inside the
  // rewritten frontmatter, the new one splices by offset. Compare both so the
  // property is explicit rather than incidental.
  const pathological = [
    '---',
    'title: 关于 $$ 的表示 与 $& 的含义',
    'hook:',
    '  uses: 0',
    '---',
    'body',
    ''
  ].join('\n');
  // The block now comes from the shared `frontmatterBlock` helper rather than a
  // literal regex: since 2026-09-11 that literal may not appear anywhere outside
  // the canonical implementation (scripts/check-frontmatter-source.mjs).
  const matched = frontmatterBlock(pathological);
  const rewrittenBlock = matched.replace('uses: 0', 'uses: 3');
  const oldWay = pathological.replace(matched, rewrittenBlock);
  const newWay = replaceFrontmatterBlock(pathological, rewrittenBlock);
  // oldWay becomes `title: 关于 $ 的表示 与 <the matched block> 的含义` with
  // `uses: 0` restored and `uses: 3` appended: `$$` lost a `$`, `$&` injected
  // the block, and the file GROWS. Those three are the corruption.
  // The corruption is observable as a broken TITLE LINE plus a block leak:
  //   oldWay[1] === 'title: 关于 $ 的表示 与 ---'   (the `$&` expansion inserted
  //   the matched block, so the original title text now sits on a new line and
  //   the block appears twice). `$$` still occurs somewhere inside that leaked
  //   copy, so it is NOT a usable signal — assert the leak instead.
  check('preset writers: the old replace() form really did corrupt `$$`/`$&` (control)',
    oldWay !== pathological
    && oldWay.split('\n')[1] === 'title: 关于 $ 的表示 与 ---'
    && oldWay.split('---').length > pathological.split('---').length,
    `bytes ${pathological.length} -> ${oldWay.length}; title ${JSON.stringify(oldWay.split('\n')[1])}`);
  check('preset writers: the offset splice preserves the title AND lands the change',
    newWay.includes('title: 关于 $$ 的表示 与 $& 的含义') && newWay.includes('uses: 3')
    && newWay.split('\n').filter((l) => l === '---').length === 2,
    JSON.stringify(newWay.split('\n').slice(0, 4)));
  rmSync(presetRoot, { recursive: true, force: true });
}

// ── 29. delegated child sessions are skipped by default ────────────────────
// A subagent session replays its parent's prefix, so capturing it stores the
// same conversation again under a second id. V3 headers mark it (`origin`,
// `delegationDepth`), which is what makes the decision possible at all; a V2
// header carries neither and stays indistinguishable (kept).
{
  const subRoot = mkdtempSync(join(tmpdir(), 'dsh-subagent-'));
  const sessions = join(subRoot, 'sessions');
  const parentDir = join(sessions, 'proj', 'session-parent-1');
  const childDir = join(sessions, 'proj', 'session-child-1');
  mkdirSync(parentDir, { recursive: true });
  mkdirSync(childDir, { recursive: true });
  const log = (events) => zstdCompressSync(Buffer.from(events.map((e) => JSON.stringify(e)).join('\n') + '\n', 'utf8'));
  const turns = [
    { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '父会话提问' }] } },
    { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '父会话回答' }] } } }
  ];
  writeFileSync(join(parentDir, 'session.v3.jsonl.zstd'), log([
    { type: 'session', version: 3, id: 'session-parent-1', cwd: subRoot, createdAt: Date.now(), isSeeded: false, delegationDepth: 0 },
    { type: 'session/title', seq: 1, time: 1, data: { title: '父会话' } },
    ...turns
  ]));
  writeFileSync(join(childDir, 'session.v3.jsonl.zstd'), log([
    { type: 'session', version: 3, id: 'session-child-1', cwd: subRoot, createdAt: Date.now(), isSeeded: true, origin: 'subagent', delegationDepth: 1, parentSession: 'session-parent-1' },
    { type: 'session/title', seq: 1, time: 1, data: { title: '子代理' } },
    ...turns
  ]));

  const entryParent = distillSession(decodeZstdSessionLog(readFileSync(join(parentDir, 'session.v3.jsonl.zstd'))));
  const entryChild = distillSession(decodeZstdSessionLog(readFileSync(join(childDir, 'session.v3.jsonl.zstd'))));
  check('subagent: a V3 header marks a delegated child',
    entryChild.isSubagent === true && entryChild.origin === 'subagent' && entryParent.isSubagent === false);

  const firstPass = runSessionCapture(subRoot, sessions);
  check('subagent: the parent is captured and the child is not',
    firstPass.captured.some((c) => c.id === 'session-parent-1')
    && !firstPass.captured.some((c) => c.id === 'session-child-1'),
    JSON.stringify(firstPass.captured.map((c) => c.id)));

  const episodes = readdirSync(join(subRoot, '.deepseek', 'memory', 'episodes')).filter((f) => f.endsWith('.md'));
  check('subagent: no episode file is written for the child',
    episodes.some((f) => f.includes('session-parent-1')) && !episodes.some((f) => f.includes('session-child-1')),
    episodes.join(','));

  // Opt-in path: captureSubagents: true stores it after all.
  const optedIn = runSessionCapture(subRoot, sessions, undefined, { captureSubagents: true });
  check('subagent: `captureSubagents: true` opts the child back in',
    optedIn.captured.some((c) => c.id === 'session-child-1'),
    JSON.stringify(optedIn.captured.map((c) => c.id)));

  // Host-side badge must use the SAME rule, or it reports work capture never does.
  check('subagent: countUncapturedSessions ignores the child too',
    countUncapturedSessions(subRoot, sessions) === 0);
  rmSync(subRoot, { recursive: true, force: true });
}

// ── 29b. capture failures are REPORTED, not swallowed ──────────────────────
// Every write on the capture path used to fail silently, so a vault whose
// episode writes kept failing looked exactly like a vault with nothing to
// capture (`captured: []` either way). Trap 44 names "treating a write as done
// because no error surfaced" as this repo's most recurrent defect shape
// (2026-09-11 review, P2-7). These checks drive REAL write failures.
{
  const warnRoot = mkdtempSync(join(tmpdir(), 'dsh-capture-warn-'));
  const sessions = join(warnRoot, 'sessions');
  const logDir = join(sessions, 'proj', 'session-warn-1');
  mkdirSync(logDir, { recursive: true });
  const log = (events) => zstdCompressSync(Buffer.from(events.map((e) => JSON.stringify(e)).join('\n') + '\n', 'utf8'));
  writeFileSync(join(logDir, 'session.v3.jsonl.zstd'), log([
    { type: 'session', version: 3, id: 'session-warn-1', cwd: warnRoot, createdAt: Date.now(), isSeeded: false, delegationDepth: 0 },
    { type: 'session/title', seq: 1, time: 1, data: { title: '会写失败的会话' } },
    { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '提问' }] } },
    { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '回答' }] } } }
  ]));

  // (a) A clean vault must produce NO warnings — otherwise the signal is noise.
  const clean = runSessionCapture(warnRoot, sessions);
  check('capture warnings: a successful capture reports none',
    clean.warnings.length === 0 && clean.captured.length === 1,
    JSON.stringify({ warnings: clean.warnings, captured: clean.captured.length }));

  // (b) Index row unwritable (index.md replaced by a directory): the episode body
  // IS written, so the session must still count as captured — aborting would
  // re-append the same delta on the next pass and duplicate its content.
  const episodeRel = join('.deepseek', 'memory', 'episodes');
  const episodeStem = clean.captured[0].rel.split(/[\\/]/).pop().replace(/\.md$/, '');
  const indexPath = join(warnRoot, episodeRel, 'index.md');
  rmSync(indexPath, { force: true });
  rmSync(join(sessions, 'proj', 'session-warn-1', 'session.v3.jsonl.zstd'), { force: true });
  mkdirSync(indexPath, { recursive: true });
  const logDir2 = join(sessions, 'proj', 'session-warn-2');
  mkdirSync(logDir2, { recursive: true });
  writeFileSync(join(logDir2, 'session.v3.jsonl.zstd'), log([
    { type: 'session', version: 3, id: 'session-warn-2', cwd: warnRoot, createdAt: Date.now(), isSeeded: false, delegationDepth: 0 },
    { type: 'session/title', seq: 1, time: 1, data: { title: '索引写不进去' } },
    { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '提问' }] } },
    { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '回答' }] } } }
  ]));
  const indexFail = runSessionCapture(warnRoot, sessions);
  check('capture warnings: an unconfirmable index line is reported, and the session still counts',
    indexFail.warnings.some((w) => w.includes('index.md'))
    && indexFail.captured.some((c) => c.id === 'session-warn-2')
    && existsSync(join(warnRoot, episodeRel, `${indexFail.captured.find((c) => c.id === 'session-warn-2').rel.split(/[\\/]/).pop()}`)),
    JSON.stringify({ warnings: indexFail.warnings }));
  rmSync(indexPath, { recursive: true, force: true });

  // (c) Marker unwritable (`.deepseek/cache` replaced by a file): the episodes are
  // on disk but capture cannot record that it happened, so the next pass would
  // re-append them. That must be a warning, not silence.
  const cacheDir = join(warnRoot, '.deepseek', 'cache');
  rmSync(cacheDir, { recursive: true, force: true });
  writeFileSync(cacheDir, 'not a directory\n', 'utf8');
  const logDir3 = join(sessions, 'proj', 'session-warn-3');
  mkdirSync(logDir3, { recursive: true });
  writeFileSync(join(logDir3, 'session.v3.jsonl.zstd'), log([
    { type: 'session', version: 3, id: 'session-warn-3', cwd: warnRoot, createdAt: Date.now(), isSeeded: false, delegationDepth: 0 },
    { type: 'session/title', seq: 1, time: 1, data: { title: 'marker 写不进去' } },
    { type: 'user/message', seq: 1, time: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '提问' }] } },
    { type: 'assistant/message', seq: 2, time: 2, data: { message: { content: [{ type: 'text', text: '回答' }] } } }
  ]));
  const markerFail = runSessionCapture(warnRoot, sessions);
  check('capture warnings: an unconfirmable marker is reported (duplicate-risk, not silence)',
    markerFail.warnings.some((w) => w.includes('marker')) && markerFail.captured.some((c) => c.id === 'session-warn-3'),
    JSON.stringify({ warnings: markerFail.warnings }));
  rmSync(warnRoot, { recursive: true, force: true });
}

// ── 30. panel data layer: what the memory panels actually render ────────────
// The panels showed a different subset of this JSON each, and neither showed
// the layers the docs promise (topics/theorems/strategy) or the human title of
// an episode. These checks pin the data layer the two panels share.
{
  const panelRoot = mkdtempSync(join(tmpdir(), 'dsh-panel-state-'));
  const write = (rel, text) => {
    const abs = join(panelRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  write('.deepseek/memory/records/index.md', '# 索引\n');
  write('.deepseek/memory/records/rec-one.md', [
    '---', 'title: 记录一', 'type: fact', 'status: active', 'updated: 2026-09-01', 'topic: 概率论',
    'hook:', '  operator: probability', '  verified: single-source', '  uses: 2', '---', '',
    '# 记录一', '', '第一行正文就是它的说明。', ''
  ].join('\n'));
  write('.deepseek/memory/topics/opt.md', [
    '---', 'title: 最优传输', 'type: topic', 'updated: 2026-08-30', '---', '', '# 最优传输', '',
    '- 标签：#最优传输 #概率论', '- 状态：活跃', '',
    '## 概述', '', '抄书笔记系列，主线是存在性与结构定理。', ''
  ].join('\n'));
  write('.deepseek/strategy/strat-one.md', '---\ntitle: 结构证明策略\ntype: strategy\nstatus: candidate\nupdated: 2026-08-29\n---\n\n# 结构证明策略\n');
  write('.deepseek/capture-policy.md', '---\nidea: ask\nfact: ask\npreference: ask\n---\n\n# 捕获策略\n');
  write('.deepseek/memory/episodes/2026-09-07-definetti.md', '# 事件\n');
  write('.deepseek/memory/episodes/2026-09-07-other.md', '# 事件\n');
  write('.deepseek/memory/episodes/index.md', [
    '# 事件时间索引', '',
    '- [[2026-09-07-definetti|De Finetti 表示定理：可交换 ⇔ 条件 IID]] — 可交换性、概率论',
    '- [[2026-09-07-other]]'
  ].join('\n'));
  write('.deepseek/inbox/memo-one.md', '---\ntitle: 一个想法\nstatus: inbox\ntopic: 方法论\nupdated: 2026-09-02\n---\n\n# 一个想法\n');
  write('.deepseek/memory/profile.md', '# 画像\n');
  write('.deepseek/cache/memory-audit.json', JSON.stringify({
    schemaVersion: 2, generatedAt: Date.now(), today: '2026-09-09',
    counts: { cards: 1 }, decisions: { total: 0 },
    sections: { pendingReview: [], archiveCandidates: [] },
    human: '记忆体检 2026-09-09 · 1 张卡', report: '记忆体检（2026-09-09，共 1 张卡）'
  }));

  const indexed = parseEpisodeIndex([
    '- [[2026-09-07-definetti|De Finetti 表示定理]] — 可交换性、概率论',
    '* [[2026-09-07-other]]',
    '- [[archive/2026-01-01-old|旧事件]] — 归档主题'
  ].join('\n'));
  check('panel: episodes/index.md parsing keeps title and topic',
    indexed.get('2026-09-07-definetti')?.title === 'De Finetti 表示定理'
    && indexed.get('2026-09-07-definetti')?.topic === '可交换性、概率论',
    JSON.stringify([...indexed.entries()]));
  check('panel: an index line without a title/topic does not fabricate them',
    indexed.get('2026-09-07-other')?.title === '' && indexed.get('2026-09-07-other')?.topic === '');
  check('panel: archived episodes are keyed by stem, not by `archive/…`',
    indexed.get('2026-01-01-old')?.title === '旧事件');

  const state = collectMemoryState(panelRoot, '', parseHookFrontmatter);
  check('panel: every card layer is collected (records/templates/topics/theorems/strategy)',
    Object.keys(state.layers).join(',') === 'records,templates,topics,theorems,strategy',
    Object.keys(state.layers).join(','));
  check('panel: a topics-layer card is reachable (the old collector returned 2 layers only)',
    state.layers.topics.cards.length === 1 && state.layers.strategy.cards.length === 1
    && state.layers.topics.cards[0].title === '最优传输'
    && state.layers.topics.cards[0].layer === 'topics');
  check('panel: back-compat `records`/`templates` still point at the same arrays',
    state.records.length === 1 && state.records === state.layers.records.cards);
  check('panel: topic is exported for the card row', state.records[0].topic === '概率论');
  check('panel: every card carries a one-line summary (titles alone say too little)',
    state.records[0].summary === '第一行正文就是它的说明。'
    && state.layers.topics.cards[0].summary === '抄书笔记系列，主线是存在性与结构定理。',
    JSON.stringify({ record: state.records[0].summary, topic: state.layers.topics.cards[0].summary }));
  check('panel: bookkeeping lines (标签/状态) are never used as a card summary',
    !state.layers.topics.cards[0].summary.includes('标签') && !state.layers.topics.cards[0].summary.includes('状态'));
  check('panel: a frontmatter `summary:` wins over the body',
    summaryOf('---\nsummary: 一句话说明\n---\n\n# 标题\n\n正文第一行\n', { summary: '一句话说明' }, null) === '一句话说明');
  check('panel: a body-less card yields an empty summary instead of a stray field',
    summaryOf('---\ntitle: x\n---\n\n# x\n', { title: 'x' }, null) === '');
  check('panel: a frontmatter-shaped line left in the body is skipped',
    summaryOf('---\ntitle: x\n---\n\nuses: 0\n\n真正的说明\n', { title: 'x' }, null) === '真正的说明');
  check('panel: the capture policy exposes one gate per layer, with `structure` defaulting to auto',
    state.capturePolicy.structure === 'auto' && state.capturePolicy.idea === 'ask'
    && parseCapturePolicy('---\nidea: auto\nstructure: ask\n---\n')?.structure === 'ask',
    JSON.stringify(state.capturePolicy));

  const definetti = state.episodes.find((e) => e.stem === '2026-09-07-definetti');
  check('panel: an episode carries its human title, topic and date',
    definetti?.title === 'De Finetti 表示定理：可交换 ⇔ 条件 IID'
    && definetti?.topic === '可交换性、概率论'
    && definetti?.date === '2026-09-07',
    JSON.stringify(definetti));
  check('panel: an unindexed episode falls back to its stem, never an empty title',
    state.episodes.find((e) => e.stem === '2026-09-07-other')?.title === '2026-09-07-other');
  check('panel: the search filter reaches episodes by title (case-insensitively)',
    collectMemoryState(panelRoot, 'finetti 表示', parseHookFrontmatter).episodes.length === 1
    && collectMemoryState(panelRoot, 'Finetti 表示', parseHookFrontmatter).episodes.length === 1
    && collectMemoryState(panelRoot, '不存在的词', parseHookFrontmatter).episodes.length === 0);

  check('panel: the structured audit object reaches the client',
    state.audit?.today === '2026-09-09' && state.auditHuman.includes('记忆体检')
    && state.auditText.includes('记忆体检'),
    JSON.stringify({ audit: state.audit?.today, human: state.auditHuman }));
  check('panel: auditText stays the MODEL checklist, auditHuman the human one',
    state.auditText === state.audit.report && state.auditText !== state.auditHuman);
  // A pre-split (schema v1) audit file has only `report`. The panel must not
  // claim there is no report at all, must not dump the model checklist, and
  // must say the text is the old format.
  write('.deepseek/cache/memory-audit.json', JSON.stringify({
    generatedAt: Date.parse('2026-09-09T10:00:00'),
    counts: { cards: 3, strong: 1, weak: 0, unused: 2, pendingReview: 0, archiveCandidates: 2 },
    pendingReview: [],
    archiveCandidates: [{ rel: '.deepseek/memory/records/a.md', title: '低效用卡', utility: 0.33 }],
    passive: { calls: 3, empty: 2, emptyRate: 0.67 },
    report: '- 低效用归档候选: [[.deepseek/memory/records/a|低效用卡]](0.33)——向用户建议处置，不自行删除。'
  }));
  const legacy = collectMemoryState(panelRoot, '', parseHookFrontmatter);
  check('panel: a v1 audit file is summarized instead of dumped (never "no report")',
    legacy.auditHuman.includes('旧版报告') && legacy.auditHuman.includes('3 张卡')
    && legacy.auditHuman.includes('低效用卡') && legacy.auditHuman.includes('检索 3 次')
    && !legacy.auditHuman.includes('[[.deepseek/') && !legacy.auditHuman.includes('0.33'),
    JSON.stringify(legacy.auditHuman));
  check('panel: the v1 summary still routes the user to the archive button',
    legacy.auditHuman.includes('归档'));
  check('panel: a v1 audit cache still feeds the ⚠️ 待处理 block (sections + decisions synthesized)',
    legacy.audit.sections.archiveCandidates.length === 1
    && legacy.audit.sections.archiveCandidates[0].title === '低效用卡'
    && legacy.audit.sections.pendingReview.length === 0
    && legacy.audit.decisions.total === 1
    && legacy.audit.today === '2026-09-09',
    JSON.stringify({ sections: legacy.audit.sections, today: legacy.audit.today }));
  check('panel: a missing audit file yields audit=null instead of throwing',
    collectMemoryState(join(panelRoot, 'nope'), '', parseHookFrontmatter).audit === null);
  check('panel: readAuditReport returns the parsed object (readAuditText keeps the string)',
    readAuditReport(join(panelRoot, '.deepseek', 'cache', 'memory-audit.json'))?.counts?.cards === 3
    && readAuditReport(join(panelRoot, 'missing.json')) === null);

  // The audit schema version used to be written and never read, so the constant
  // guarded nothing (2026-09-11 review, P2-5). These pin the read-side gate.
  const auditSchemaDir = mkdtempSync(join(tmpdir(), 'dsh-audit-schema-'));
  const writeAudit = (name, obj) => {
    const p = join(auditSchemaDir, name);
    writeFileSync(p, JSON.stringify(obj), 'utf8');
    return p;
  };
  check('audit schema: a report with no schemaVersion is read as v1',
    auditSchemaVersionOf({}) === 1 && readAuditReport(writeAudit('v1.json', { report: 'x' }))?.report === 'x');
  check('audit schema: the declared range matches the WRITER constant',
    AUDIT_SCHEMA_VERSION_MIN === 1 && AUDIT_SCHEMA_VERSION_MAX === AUDIT_SCHEMA_VERSION,
    JSON.stringify({ min: AUDIT_SCHEMA_VERSION_MIN, max: AUDIT_SCHEMA_VERSION_MAX, writer: AUDIT_SCHEMA_VERSION }));
  check('audit schema: a current-version report is accepted',
    readAuditReport(writeAudit('v2.json', { schemaVersion: AUDIT_SCHEMA_VERSION, human: 'ok' }))?.human === 'ok');
  check('audit schema: a NEWER report is refused instead of half-parsed (trap 38 in reverse)',
    readAuditReport(writeAudit('v99.json', { schemaVersion: 99, human: 'from the future' })) === null);
  check('audit schema: a malformed version falls back to v1 rather than crashing',
    auditSchemaVersionOf({ schemaVersion: 'two' }) === 1 && auditSchemaVersionOf(null) === 1);
  rmSync(auditSchemaDir, { recursive: true, force: true });

  // Feedback on a card with NO hook block: the panels used to hide the buttons,
  // so the least-evidenced cards were the only ones that could never be fixed.
  const bare = write('.deepseek/memory/records/bare.md', '---\ntitle: 无 hook 卡\ntype: fact\n---\n\n# 无 hook 卡\n');
  const confirmed = applyFeedback(bare, 'confirm');
  const afterConfirm = readFileSync(bare, 'utf8');
  check('panel: ✅ on a hookless card appends a hook block instead of failing',
    confirmed.ok === true && /hook:\n(\s+.*\n)*\s+verified: user-confirmed/.test(afterConfirm)
    && afterConfirm.includes('success_rate: 0.9')
    && afterConfirm.split('\n').filter((l) => l === '---').length === 2,
    JSON.stringify(afterConfirm.split('\n').slice(0, 8)));
  check('panel: the ✅ receipt names the consequence, not an internal field',
    confirmed.message.includes('用户确认') && !confirmed.message.includes('success_rate'));

  const bare2 = write('.deepseek/memory/records/bare2.md', '---\ntitle: 无 hook 卡 2\ntype: fact\n---\n\n# 无 hook 卡 2\n');
  const wronged = applyFeedback(bare2, 'wrong');
  const afterWrong = readFileSync(bare2, 'utf8');
  check('panel: ❌ on an UNRATED card does not invent a success_rate',
    wronged.ok === true && !afterWrong.includes('success_rate')
    && afterWrong.includes('needs_review: true') && afterWrong.includes('verified: single-source')
    && wronged.message.includes('重审'),
    JSON.stringify(afterWrong.split('\n').slice(0, 8)));
  const rated = write('.deepseek/memory/records/rated.md', '---\ntitle: 有评级卡\nhook:\n  verified: user-confirmed\n  success_rate: 0.9\n---\n\n# 有评级卡\n');
  applyFeedback(rated, 'wrong');
  const afterRated = readFileSync(rated, 'utf8');
  check('panel: ❌ on a RATED card halves it under the weak threshold and demotes one step',
    afterRated.includes('success_rate: 0.35') && afterRated.includes('verified: cross-referenced'),
    JSON.stringify(afterRated.split('\n').slice(0, 8)));
  check('panel: an unknown feedback action is refused, not silently ignored',
    applyFeedback(rated, 'nonsense').ok === false);

  rmSync(panelRoot, { recursive: true, force: true });
}

// ── 31. the audit never recommends archiving what it just archived ──────────
{
  const archRoot = mkdtempSync(join(tmpdir(), 'dsh-audit-archive-'));
  const dir = join(archRoot, '.deepseek', 'memory', 'records');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.md'), '# 索引\n');
  // Zero uses + very old + not user-confirmed ⇒ an auto-archive target AND a
  // low-utility archive candidate at the same time.
  writeFileSync(join(dir, 'stale-card.md'), [
    '---', 'title: 陈旧卡', 'type: fact', 'status: active', 'updated: 2020-01-01',
    'hook:', '  operator: analysis', '  verified: single-source', '  uses: 0', '---', '', '# 陈旧卡', ''
  ].join('\n'));
  writeFileSync(join(dir, 'kept-card.md'), [
    '---', 'title: 保留卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: user-confirmed', '  uses: 4', '  success_rate: 0.9', '---', '', '# 保留卡', ''
  ].join('\n'));
  const moved = buildAuditReport(archRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true, autoArchive: true });
  check('audit: auto-archive really moved the stale card',
    moved.counts.autoArchived === 1 && moved.archived.includes('.deepseek/memory/records/stale-card.md'),
    JSON.stringify(moved.archived));
  check('audit: an archived card is no longer listed as an archive candidate',
    !moved.sections.archiveCandidates.some((c) => c.rel.includes('stale-card'))
    && !moved.archiveCandidates.some((c) => c.rel.includes('stale-card')),
    JSON.stringify(moved.archiveCandidates));
  check('audit: an archived card is no longer counted as a live card',
    moved.counts.cards === 1 && !moved.sections.strong.some((c) => c.rel.includes('stale-card')));
  check('audit: decisions never point at a card that is already gone',
    moved.decisions.total === moved.sections.pendingReview.length + moved.sections.archiveCandidates.length + moved.sections.duplicates.length);
  check('audit: the human summary and the model checklist are both present and different',
    moved.human.includes('记忆体检') && moved.checklist.includes('记忆体检') && moved.human !== moved.checklist);
  check('audit: schemaVersion is declared (a reader can detect the split)',
    moved.schemaVersion === 2 && moved.decisions !== undefined && moved.thresholds !== undefined);
  rmSync(archRoot, { recursive: true, force: true });
}

// ── 32. archiving keeps the card's OWN layer (iteration-audit finding) ──────
// Both archive paths were written when records were the only archivable layer:
// the destination and the rewritten index were hardcoded to `records`, so a
// strategy/topics/templates card was filed under `archive/records/` and its line
// in its own index was never updated (leaving a dangling link).
{
  const layerRoot = mkdtempSync(join(tmpdir(), 'dsh-archive-layer-'));
  const write = (rel, text) => {
    const abs = join(layerRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  const card = (title) => `---\ntitle: ${title}\ntype: strategy\nstatus: candidate\n---\n\n# ${title}\n`;

  // (a) the panel path
  write('.deepseek/strategy/panel-card.md', card('面板归档卡'));
  const target = archiveMemoryFile(layerRoot, ['.deepseek', 'strategy', 'panel-card.md']);
  check('archive: a strategy card is filed under its OWN layer, not archive/records/',
    target.replace(/\\/g, '/').endsWith('.deepseek/archive/strategy/panel-card.md')
    && existsSync(join(layerRoot, '.deepseek', 'archive', 'strategy', 'panel-card.md'))
    && !existsSync(join(layerRoot, '.deepseek', 'archive', 'records')),
    target);
  write('.deepseek/memory/topics/panel-topic.md', card('面板主题卡'));
  const topicTarget = archiveMemoryFile(layerRoot, ['.deepseek', 'memory', 'topics', 'panel-topic.md']);
  check('archive: a topics card keeps the same rule (memory/<layer> → archive/<layer>)',
    topicTarget.replace(/\\/g, '/').endsWith('.deepseek/archive/topics/panel-topic.md'), topicTarget);
  write('.deepseek/memory/records/panel-rec.md', card('面板记录卡'));
  const recTarget = archiveMemoryFile(layerRoot, ['.deepseek', 'memory', 'records', 'panel-rec.md']);
  check('archive: records still land in archive/records/ (existing archives stay valid)',
    recTarget.replace(/\\/g, '/').endsWith('.deepseek/archive/records/panel-rec.md'), recTarget);

  // (b) the audit path, including the index rewrite
  write('.deepseek/strategy/index.md', '# 策略索引\n\n- [[stale-strategy|陈旧策略卡]]\n- [[live-strategy|在用策略卡]]\n');
  write('.deepseek/strategy/stale-strategy.md', [
    '---', 'title: 陈旧策略卡', 'type: strategy', 'status: active', 'updated: 2020-01-01',
    'hook:', '  operator: analysis', '  verified: single-source', '  uses: 0', '---', '', '# 陈旧策略卡', ''
  ].join('\n'));
  write('.deepseek/strategy/live-strategy.md', [
    '---', 'title: 在用策略卡', 'type: strategy', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: user-confirmed', '  uses: 5', '  success_rate: 0.9', '---', '', '# 在用策略卡', ''
  ].join('\n'));
  const audit = buildAuditReport(layerRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true, autoArchive: true });
  const strategyIndex = readFileSync(join(layerRoot, '.deepseek', 'strategy', 'index.md'), 'utf8');
  check('audit: auto-archived strategy card goes to archive/strategy/',
    audit.counts.autoArchived === 1
    && existsSync(join(layerRoot, '.deepseek', 'archive', 'strategy', 'stale-strategy.md')),
    JSON.stringify(audit.archived));
  check('audit: the strategy index link is rewritten to the archive path (no dangling link)',
    strategyIndex.includes('[[archive/stale-strategy|') && strategyIndex.includes('[[live-strategy|'),
    JSON.stringify(strategyIndex));
  check('audit: the archived notice no longer promises a hard-coded records subdirectory',
    !audit.human.includes('archive/records/'), audit.human.split('\n').filter((l) => l.includes('📦')).join(''));
  rmSync(layerRoot, { recursive: true, force: true });
}

// ── 33. design-intake items (docs/design-intake-2026-09-10.md §1) ───────────
// Five mechanisms absorbed from two external projects; each is deterministic and
// model-free, so each gets a direct assertion here.
{
  const intakeRoot = mkdtempSync(join(tmpdir(), 'dsh-intake-'));
  const write = (rel, text) => {
    const abs = join(intakeRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };

  // ── item 1: applicability boundary gate (R1 anti_conditions) ──────────────
  write('.deepseek/strategy/bounded.md', [
    '---', 'title: 结构定理证明链', 'type: strategy', 'status: active',
    'difficulty: 结构定理 循环单调 内积化 证明',
    'not_applicable_when: "成本非二次（无内积化）或 μ 非绝对连续（映射形式不成立）时，第 3-4 格需改"',
    'strategies:', '  - move: 先证存在性（紧性 + 下半连续）', '    retrieve: [theorem]',
    'abstraction:', '  principle: "结构定理分两层：先建立弱性质，再升级成显式形式"',
    '---', '', '# 结构定理证明链', '', '正文说明循环单调与内积化的关系。', ''
  ].join('\n'));
  write('.deepseek/strategy/open.md', [
    '---', 'title: 通用策略', 'type: strategy', 'status: active', 'difficulty: 通用 结构定理 证明',
    'strategies:', '  - move: 通用 结构定理 证明 走法', '    retrieve: [theorem]',
    'abstraction:', '  principle: "通用 结构定理 证明 原则"',
    '---', '', '# 通用策略', '', '正文。', ''
  ].join('\n'));

  const boundedDoc = buildRecallDoc('.deepseek/strategy/bounded.md', readFileSync(join(intakeRoot, '.deepseek', 'strategy', 'bounded.md'), 'utf8'));
  check('intake1: the boundary is read from the card (top-level not_applicable_when)',
    boundedDoc.boundary.includes('非绝对连续'), JSON.stringify(boundedDoc.boundary));
  check('intake1: boundary segments keep the short discriminative phrases only',
    boundarySegments(boundedDoc.boundary).includes('μ 非绝对连续')
    && boundarySegments(boundedDoc.boundary).every((s) => s.length <= 12),
    JSON.stringify(boundarySegments(boundedDoc.boundary)));
  check('intake1: the gate fires on the boundary phrase and not on an unrelated query',
    boundaryHits('证明 μ 非绝对连续 时的结构定理', boundedDoc.boundary).length === 1
    && boundaryHits('证明 a.s. 收敛 子列技巧', boundedDoc.boundary).length === 0);
  const gated = rankRecallDocuments([boundedDoc], 'μ 非绝对连续 的结构定理 证明', {});
  check('intake1: an excluded card is withheld WITH its matched boundary, not silently dropped',
    gated.matches.length === 0 && gated.excluded.length === 1
    && gated.excluded[0].boundaryHits.includes('μ 非绝对连续'),
    JSON.stringify(gated.excluded));
  const openNow = rankRecallDocuments([boundedDoc], '结构定理 证明 循环单调', {});
  check('intake1: a card with no boundary is never excluded (no false positive)',
    openNow.excluded.length === 0, JSON.stringify(openNow.excluded));
  const strategyRanked = rankStrategyCards([boundedDoc], 'μ 非绝对连续 结构定理 证明', {});
  check('intake1: note_strategy applies the same gate',
    strategyRanked.matches.length === 0 && strategyRanked.excluded.length === 1);

  // ── status is a permission, not a label (improvement-details item 4) ───────
  // `status: candidate` means the audit has not promoted the card yet (it needs
  // uses >= 3 and success_rate >= 0.6), so it must not be presented as an
  // established technique. Both cards below say the SAME thing; only the status
  // differs, so the assertion isolates the status rule and nothing else.
  const sameSurface = (status) => [
    '---', `title: 换元路线(${status})`, 'type: strategy', `status: ${status}`,
    'difficulty: 换元 结构定理 证明',
    'strategies:', '  - move: 换元 结构定理 证明 走法', '    retrieve: [theorem]',
    'abstraction:', '  principle: "换元 结构定理 证明 原则"',
    '---', '', '# 换元路线', '', '正文。', ''
  ].join('\n');
  write('.deepseek/strategy/promoted.md', sameSurface('active'));
  write('.deepseek/strategy/unpromoted.md', sameSurface('candidate'));
  const statusDocs = [
    buildRecallDoc('.deepseek/strategy/promoted.md', readFileSync(join(intakeRoot, '.deepseek', 'strategy', 'promoted.md'), 'utf8')),
    buildRecallDoc('.deepseek/strategy/unpromoted.md', readFileSync(join(intakeRoot, '.deepseek', 'strategy', 'unpromoted.md'), 'utf8'))
  ];
  const statusRanked = rankStrategyCards(statusDocs, '换元 结构定理 证明', {});
  const inMatches = statusRanked.matches.some((m) => m.path.endsWith('promoted.md'));
  const candidateInMatches = statusRanked.matches.some((m) => m.path.endsWith('unpromoted.md'));
  const inCandidates = statusRanked.candidates.some((m) => m.path.endsWith('unpromoted.md'));
  check('status: a promoted card lands in matches, a candidate does not',
    inMatches && !candidateInMatches && inCandidates,
    JSON.stringify({ matches: statusRanked.matches.map((m) => [m.path, m.status]), candidates: statusRanked.candidates.map((m) => [m.path, m.status]) }));
  // Both buckets must carry `status`, otherwise the model cannot tell WHY a card
  // is only a lead (the pre-2026-09-17 shape carried no status at all).
  check('status: matches carry their status for the agent to read',
    statusRanked.matches.every((m) => typeof m.status === 'string' && m.status !== '')
    && statusRanked.candidates.every((m) => m.status === 'candidate'));
  // An UNSPECIFIED status must keep the old behaviour (stays in matches): the
  // daily audit reads it as `meta.status ?? "active"`, and silently demoting
  // older hand-written cards would narrow what the model may rely on.
  write('.deepseek/strategy/unstated.md', sameSurface('active').replace('status: active\n', ''));
  const unstatedDoc = buildRecallDoc('.deepseek/strategy/unstated.md', readFileSync(join(intakeRoot, '.deepseek', 'strategy', 'unstated.md'), 'utf8'));
  const unstatedRanked = rankStrategyCards([unstatedDoc], '换元 结构定理 证明', {});
  check('status: a card with no status field keeps its old place in matches',
    unstatedRanked.matches.length === 1 && unstatedRanked.candidates.length === 0,
    JSON.stringify({ matches: unstatedRanked.matches.map((m) => m.status), candidates: unstatedRanked.candidates.length }));

  // ── item 2: negative-transfer counter (R1 usage.harmed) ───────────────────
  const harmedCard = write('.deepseek/memory/records/harmed.md', [
    '---', 'title: 会误导的卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: single-source', '  uses: 4', '---', '', '# 会误导的卡', ''
  ].join('\n'));
  applyFeedback(harmedCard, 'wrong');
  const afterOne = readFileSync(harmedCard, 'utf8');
  applyFeedback(harmedCard, 'wrong');
  const afterTwo = readFileSync(harmedCard, 'utf8');
  check('intake2: ❌ increments hook.harmed (0 → 1 → 2)',
    /harmed: 1/.test(afterOne) && /harmed: 2/.test(afterTwo.split('needs_review')[0]),
    JSON.stringify(afterTwo.split('\n').slice(0, 10)));

  // ── item 3: provenance witness (R1 ladder) ────────────────────────────────
  const witnessCard = write('.deepseek/memory/records/witness.md', [
    '---', 'title: 待确认卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: single-source', '---', '', '# 待确认卡', ''
  ].join('\n'));
  applyFeedback(witnessCard, 'confirm');
  check('intake3: ✅ writes the provenance witness `verified_by: user`',
    /verified_by: user/.test(readFileSync(witnessCard, 'utf8')));
  applyFeedback(witnessCard, 'wrong');
  const demoted = readFileSync(witnessCard, 'utf8');
  check('intake3: ❌ on a confirmed card demotes one step AND invalidates the witness',
    /verified: cross-referenced/.test(demoted) && /verified_by: none/.test(demoted),
    JSON.stringify(demoted.split('\n').slice(0, 10)));

  // ── items 3 + 4 (audit side): witness check + declared/effective state ────
  write('.deepseek/memory/records/index.md', '# 索引\n');
  write('.deepseek/memory/records/unjustified.md', [
    '---', 'title: 越权升级卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: cross-referenced', '  uses: 0', '---', '', '# 越权升级卡', ''
  ].join('\n'));
  write('.deepseek/memory/records/legit.md', [
    '---', 'title: 合法升级卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  verified: user-confirmed', '  verified_by: user', '  uses: 0', '---', '', '# 合法升级卡', ''
  ].join('\n'));
  const auditNoSync = buildAuditReport(intakeRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('intake3: a level above single-source without the witness is flagged (never auto-fixed)',
    auditNoSync.structural.unjustifiedUpgrade >= 1
    && auditNoSync.structuralDetail.unjustifiedUpgrade.some((t) => t.includes('越权升级卡'))
    && auditNoSync.human.includes('验证等级高于'),
    JSON.stringify(auditNoSync.structuralDetail.unjustifiedUpgrade));
  check('intake3: a witnessed user-confirmed card is NOT flagged, and ❌ invalidates the witness',
    !auditNoSync.structuralDetail.unjustifiedUpgrade.some((t) => t.includes('合法升级卡'))
    && auditNoSync.structuralDetail.unjustifiedUpgrade.some((t) => t.includes('待确认卡')));

  // ── item 4: declared vs effective uses ───────────────────────────────────
  write('.deepseek/cache/retrieval-stats.json', JSON.stringify({
    '.deepseek/memory/records/harmed.md': { uses: 2, last_used: '2026-09-10' },
    '__meta__': { calls: 1, empty: 0 }
  }, null, 2));
  const stateWithPending = collectMemoryState(intakeRoot, '', parseHookFrontmatter);
  const harmedEntry = stateWithPending.records.find((card) => card.rel.endsWith('harmed.md'));
  check('intake4: the panel shows the EFFECTIVE uses (declared + not-yet-merged hits)',
    harmedEntry.uses === harmedEntry.usesDeclared + harmedEntry.usesPending
    && harmedEntry.usesPending === 2,
    JSON.stringify({ uses: harmedEntry.uses, declared: harmedEntry.usesDeclared, pending: harmedEntry.usesPending }));
  // Recomputed AFTER the pending stats exist: this is the no-sync pass that sees
  // the declared value disagreeing with the merged one.
  const auditWithPending = buildAuditReport(intakeRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('intake4: the audit reports the mismatch instead of pretending it is consistent',
    auditWithPending.status === 'degraded'
    && auditWithPending.warnings.some((w) => w.includes('uses'))
    && auditWithPending.structural.usesMismatch >= 1,
    JSON.stringify({ status: auditWithPending.status, warnings: auditWithPending.warnings }));

  // ── item 5: degraded instead of silent success ───────────────────────────
  const synced = buildAuditReport(intakeRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
  const harmedAfterSync = readFileSync(join(intakeRoot, '.deepseek', 'memory', 'records', 'harmed.md'), 'utf8');
  check('intake5: the stats sync is verified by reading the file back (declared = merged value)',
    synced.postconditions.statsWrites > 0 && synced.postconditions.statsFailures.length === 0
    && /uses: 6/.test(harmedAfterSync) && synced.structural.usesMismatch === 0,
    JSON.stringify({ post: synced.postconditions, file: harmedAfterSync.split('\n').slice(0, 10), mismatch: synced.structural.usesMismatch }));
  check('intake5: after a successful sync the report is `ok`, with no leftover mismatch',
    synced.status === 'ok' && synced.warnings.length === 0 && synced.structural.usesMismatch === 0,
    JSON.stringify({ status: synced.status, warnings: synced.warnings, mismatch: synced.structural.usesMismatch }));
  check('intake5: a card file that disappears mid-audit degrades the report instead of claiming success', (() => {
    const probeRoot = mkdtempSync(join(tmpdir(), 'dsh-degraded-'));
    const dir = join(probeRoot, '.deepseek', 'memory', 'records');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.md'), '# 索引\n');
    // A card with pending hits but nowhere to write them (no hook block, not a
    // strategy card): the old code zeroed the delta silently; now it must warn.
    writeFileSync(join(dir, 'gone.md'), ['---', 'title: 无 hook 卡', 'type: fact', 'updated: 2026-09-01', '---', '', '# x', ''].join('\n'), 'utf8');
    mkdirSync(join(probeRoot, '.deepseek', 'cache'), { recursive: true });
    writeFileSync(join(probeRoot, '.deepseek', 'cache', 'retrieval-stats.json'), JSON.stringify({
      '.deepseek/memory/records/gone.md': { uses: 3, last_used: '2026-09-10' }, '__meta__': { calls: 1, empty: 0 }
    }), 'utf8');
    const report = buildAuditReport(probeRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
    rmSync(probeRoot, { recursive: true, force: true });
    return report.status === 'degraded'
      && report.postconditions.unmergeableStats.length === 1
      && report.warnings.some((w) => w.includes('无处可写'));
  })());
  const harmedCount = synced.counts.harmed;
  check('intake2: the audit counts cards with negative transfer',
    harmedCount === 2 && synced.sections.harmed.some((card) => card.title === '会误导的卡' && card.harmed === 2),
    JSON.stringify(synced.sections.harmed));

  // ── net gain: the audit must decide it from EXPLICIT outcomes only, and write
  // it back into the machine-owned `gain` line (improvement-details item 1).
  // The assertion is on the audit's own output, so it cannot pass by the ranking
  // and the verdict drifting apart.
  {
    const gainRoot = mkdtempSync(join(tmpdir(), 'dsh-gain-'));
    const gainWrite = (rel, text) => {
      const abs = join(gainRoot, ...rel.split('/'));
      mkdirSync(join(abs, '..'), { recursive: true });
      writeFileSync(abs, text, 'utf8');
      return abs;
    };
    mkdirSync(join(gainRoot, '.deepseek', 'memory', 'records'), { recursive: true });
    writeFileSync(join(gainRoot, '.deepseek', 'memory', 'records', 'index.md'), '# 索引\n', 'utf8');
    const hookCard = (title) => [
      '---', `title: ${title}`, 'type: fact', 'status: active', 'updated: 2026-09-01',
      `source: '[[ep-1]]'`, 'hook:', '  operator: analysis', '  verified: single-source', '---', '', `# ${title}`, ''
    ].join('\n');
    const wrongAbs = gainWrite('.deepseek/memory/records/gain-wrong.md', hookCard('被否定的卡'));
    const okAbs = gainWrite('.deepseek/memory/records/gain-ok.md', hookCard('被确认的卡'));
    const plainAbs = gainWrite('.deepseek/memory/records/gain-plain.md', hookCard('没有反馈的卡'));

    applyFeedback(wrongAbs, 'wrong');
    applyFeedback(okAbs, 'confirm');
    const gainReport = buildAuditReport(gainRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
    // Read the verdicts off the audit's own output. `structuralDetail.gains` is the
    // authoritative per-card list (it includes the zeros), so the assertion cannot
    // pass while the file and the verdict drift apart.
    const verdictOf = (rel) => gainReport.structuralDetail.gains.find((entry) => entry.rel === rel)?.gain;
    const WRONG = '.deepseek/memory/records/gain-wrong.md';
    const OK = '.deepseek/memory/records/gain-ok.md';
    const PLAIN = '.deepseek/memory/records/gain-plain.md';
    check('gain: ❌ ⇒ −1, ✅ ⇒ +1, and a card with no feedback stays at the neutral 0',
      verdictOf(WRONG) === -1 && verdictOf(OK) === 1 && verdictOf(PLAIN) === 0,
      JSON.stringify({ wrong: verdictOf(WRONG), ok: verdictOf(OK), plain: verdictOf(PLAIN) }));
    const wrongText = readFileSync(wrongAbs, 'utf8');
    const okText = readFileSync(okAbs, 'utf8');
    const plainText = readFileSync(plainAbs, 'utf8');
    check('gain: the audit writes the machine-owned verdict into the hook block',
      /gain:\s*-1/.test(wrongText) && /gain:\s*1/.test(okText),
      JSON.stringify({ wrong: wrongText.split('\n').filter((l) => l.includes('gain')), ok: okText.split('\n').filter((l) => l.includes('gain')) }));
    check('gain: a card with no outcome feedback carries no gain line at all',
      !/gain:/.test(plainText),
      JSON.stringify(plainText.split('\n').filter((l) => l.includes('gain'))));
    // A ✅ resolving a earlier ❌ must clear the verdict again, not leave a stale one.
    applyFeedback(okAbs, 'wrong');
    applyFeedback(okAbs, 'confirm');
    const resolved = readFileSync(okAbs, 'utf8');
    check('gain: a later ✅ clears a stale negative verdict instead of leaving it behind',
      !/gain:\s*-1/.test(resolved),
      JSON.stringify(resolved.split('\n').filter((l) => l.includes('gain'))));
    // Ranking must actually consume it, and a negative verdict must fall BELOW an
    // unrated card — otherwise the field is decoration.
    const negative = hookPrior({ verified: 'single-source', gain: '-1' });
    const neutral = hookPrior({ verified: 'single-source' });
    const positive = hookPrior({ verified: 'single-source', gain: '1' });
    check('gain: ranking consumes it, and a rejected card ranks below an unrated one',
      negative < neutral && positive > neutral && inScale(negative) && inScale(positive),
      JSON.stringify({ negative, neutral, positive }));
    check('gain: an out-of-range hand-edited gain cannot escape the [0,1] scale',
      inScale(hookPrior({ verified: 'single-source', gain: '99' }))
      && inScale(hookPrior({ verified: 'single-source', gain: '-99' })),
      'clamped');
    rmSync(gainRoot, { recursive: true, force: true });
  }

  rmSync(intakeRoot, { recursive: true, force: true });
}

// ── 33g. data-contract version baseline (2026-10-15, coupling assessment §4 P3) ──
//
// The derived caches had no version field, so "the shape changed" was indistinguishable from "the
// counts changed" and the only possible failure mode was a silent misread. `retrieval-stats.json` is
// the load-bearing one: TWO writers (note_recall records, the audit merges+resets) and two readers.
// The baseline is deliberately additive: a file with NO marker is v1, and an UNKNOWN version must be
// reported and left alone rather than guessed at or overwritten.
{
  const versionRoot = (() => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-stats-version-'));
    mkdirSync(join(dir, '.deepseek', 'memory', 'records'), { recursive: true });
    writeFileSync(join(dir, '.deepseek', 'memory', 'records', 'index.md'), '# 索引\n', 'utf8');
    writeFileSync(join(dir, '.deepseek', 'memory', 'records', 'v-card.md'), [
      '---', 'title: 版本测试卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
      'source: \'[[ep-1]]\'', 'hook:', '  operator: probability', '  verified: single-source', '---', '', '# 卡', ''
    ].join('\n'), 'utf8');
    return dir;
  })();
  const statsPath = join(versionRoot, '.deepseek', 'cache', 'retrieval-stats.json');

  // (a) legacy file, no marker: must read as v1 and must be UPGRADED on the next write, with the
  //     existing counts preserved (that is the whole "additive" claim).
  mkdirSync(dirname(statsPath), { recursive: true });
  writeFileSync(statsPath, JSON.stringify({
    '.deepseek/memory/records/v-card.md': { uses: 2, last_used: '2026-09-10' },
    '__meta__': { calls: 1, empty: 0 }
  }, null, 2), 'utf8');
  const legacyRead = buildAuditReport(versionRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
  const upgraded = JSON.parse(readFileSync(statsPath, 'utf8'));
  check('stats version: an unversioned file reads as v1 and the reset stamps the version',
    legacyRead.retrievalStats.usable === true && legacyRead.retrievalStats.version === 1
    && upgraded.__schemaVersion__ === 1 && upgraded['__meta__'].calls === 0,
    JSON.stringify({ report: legacyRead.retrievalStats, file: upgraded }));

  // (b) unknown version: the audit must SAY SO, treat the counts as absent, and leave the file
  //     byte-identical (a reset here would destroy what the newer engine wrote).
  const foreign = JSON.stringify({
    '__schemaVersion__': 99,
    '.deepseek/memory/records/v-card.md': { uses: 7, last_used: '2026-10-01' },
    '__meta__': { calls: 3, empty: 1 }
  }, null, 2);
  writeFileSync(statsPath, foreign, 'utf8');
  const unknownRead = buildAuditReport(versionRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
  check('stats version: an unknown version is reported, the counts read as absent, the file untouched',
    unknownRead.retrievalStats.usable === false && unknownRead.retrievalStats.version === 99
    && unknownRead.passive.calls === 0
    && unknownRead.warnings.some((w) => w.includes('schemaVersion'))
    && readFileSync(statsPath, 'utf8') === foreign,
    JSON.stringify({ report: unknownRead.retrievalStats, passive: unknownRead.passive, warnings: unknownRead.warnings }));

  // (c) the reserved key is not a card: `collectMemoryState` must not surface it as one.
  const reservedState = collectMemoryState(versionRoot, '', parseHookFrontmatter);
  check('stats version: the reserved key never shows up as a card in the panel data',
    reservedState.records.every((card) => !card.rel.includes('__schemaVersion__') && !card.rel.includes('__meta__')),
    JSON.stringify(reservedState.records.map((c) => c.rel)));

  // (d) the TWO-WRITER protocol (coupling assessment §4 P4). The audit reset is a whole-file
  //     rewrite using `writeFileAtomic`, and a hit recorded right after it must still be counted —
  //     i.e. the reset leaves a parsable, correctly-versioned base for the next writer rather than a
  //     truncated file that reads as "no stats".
  writeFileSync(statsPath, JSON.stringify({
    '__schemaVersion__': 1,
    '.deepseek/memory/records/v-card.md': { uses: 1, last_used: '2026-10-01' },
    '__meta__': { calls: 1, empty: 0 }
  }, null, 2), 'utf8');
  buildAuditReport(versionRoot, { parseHookFrontmatter, tokenize, maintainHookStats: true });
  const afterReset = JSON.parse(readFileSync(statsPath, 'utf8'));
  recordRetrievalStats(versionRoot, ['.deepseek/memory/records/v-card.md'], '版本测试');
  // The recorder appends to a module-level promise queue; one macrotask lets that chain settle
  // (same idiom as the `shrink:` block above).
  await new Promise((resolve) => setTimeout(resolve, 0));
  const afterHit = JSON.parse(readFileSync(statsPath, 'utf8'));
  check('stats protocol: the reset leaves a versioned, parsable base and the next hit is recorded on it',
    afterReset.__schemaVersion__ === 1 && afterReset['__meta__'].calls === 0
    && afterHit.__schemaVersion__ === 1 && afterHit['__meta__'].calls === 1
    && afterHit['.deepseek/memory/records/v-card.md']?.uses === 1
    && afterHit['.deepseek/memory/records/v-card.md']?.last_query === '版本测试',
    JSON.stringify({ reset: afterReset, hit: afterHit }));

  // (d2) ATOMICITY, made observable (2026-10-15, found by a mutation sweep). Reverting the reset to a
  // plain `writeFileSync` left the whole suite GREEN, because both writers produce identical CONTENT —
  // what differs is what survives a crash. `writeFileAtomic` leaves a `.bak` holding the pre-write
  // bytes; a plain write leaves none. That is the trace this asserts, and it is the only local way to
  // see the difference without killing a process mid-write.
  const bakPath = `${statsPath}.bak`;
  let bakContent = null;
  try { bakContent = JSON.parse(readFileSync(bakPath, 'utf8')); } catch { bakContent = null; }
  check('stats protocol: the reset is ATOMIC (a `.bak` with the pre-reset bytes exists afterwards)',
    bakContent !== null
    && bakContent['.deepseek/memory/records/v-card.md']?.uses === 1 // the value BEFORE the reset
    && !existsSync(`${statsPath}.tmp`), // the temp file was consumed by the rename
    JSON.stringify({ bak: bakContent === null ? null : bakContent['.deepseek/memory/records/v-card.md'], tmp: existsSync(`${statsPath}.tmp`) }));

  // (d3) The HIT WRITER stamps the version too (same sweep): removing `stats[RETRIEVAL_STATS_VERSION_KEY] = …`
  // from `note-tools.mjs` also left the suite green, because the tests above always started from a file
  // the audit had already versioned. Start from a file with NO stats at all, so the recorder is the only
  // thing that can put the marker there.
  rmSync(statsPath, { force: true });
  recordRetrievalStats(versionRoot, ['.deepseek/memory/records/v-card.md'], '从零开始');
  await new Promise((resolve) => setTimeout(resolve, 0));
  const fromScratch = JSON.parse(readFileSync(statsPath, 'utf8'));
  check('stats protocol: an unversioned/absent file written by note_recall gets the version stamp',
    fromScratch.__schemaVersion__ === 1 && fromScratch['__meta__'].calls === 1
    && fromScratch['.deepseek/memory/records/v-card.md']?.uses === 1,
    JSON.stringify(fromScratch));
  rmSync(versionRoot, { recursive: true, force: true });
}

// ── 33h. the card-write seam: an injected writer is the ONLY card write path ──
//
// `buildAuditReport` analyses AND writes back, which made "the audit only reports" unstatable and
// "what would this pass do to the vault?" untestable. The seam (`helpers.cardWriter`) fixes both:
// with a deferred writer the pass still COMPUTES the writes (so it can report them) and touches no
// card file. What this pins is exactly that — bytes unchanged + the intents observed — because a
// regression here belongs to the "silently rewrote user content" family, not a cosmetic one.
{
  const seamRoot = mkdtempSync(join(tmpdir(), 'dsh-card-seam-'));
  const write = (rel, text) => {
    const abs = join(seamRoot, ...rel.split('/'));
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  write('.deepseek/memory/records/index.md', '# 索引\n');
  const seamCard = write('.deepseek/memory/records/seam-card.md', [
    '---', 'title: 接缝卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'source: \'[[ep-1]]\'', 'hook:', '  operator: probability', '  verified: single-source', '  uses: 1', '---', '', '# 卡', ''
  ].join('\n'));
  write('.deepseek/cache/retrieval-stats.json', JSON.stringify({
    '__schemaVersion__': 1,
    '.deepseek/memory/records/seam-card.md': { uses: 4, last_used: '2026-10-10' },
    '__meta__': { calls: 1, empty: 0 }
  }, null, 2));
  // (2026-10-15) Two MORE write paths that used to bypass this seam entirely — see
  // `makeCardWriter.setStatusActive` / `.moveToArchive`. With a deferred writer BOTH used to hit the
  // real filesystem, so the seam's own promise ("a deferred writer touches no card") was false:
  //   · a promotable strategy card, which the promote loop rewrote with a bare `writeFileSync`;
  //   · a stale zero-use card, which the archive move renamed out of the vault.
  // The regression this pins is severe: a report-only probe would EDIT the user's vault.
  const promoteCard = write('.deepseek/strategy/promote-me.md', [
    '---', 'title: 可晋升', 'type: strategy', 'status: candidate', 'updated: 2026-10-01',
    'source: \'[[ep-9]]\'', 'uses: 5', 'success_rate: 0.9', '---', '', '# 卡', ''
  ].join('\n'));
  write('.deepseek/strategy/index.md', '# 索引\n');
  const staleCard = write('.deepseek/memory/records/stale-seam.md', [
    '---', 'title: 久未使用的低效用卡', 'type: fact', 'status: active', 'updated: 2020-01-01',
    'source: \'[[ep-1]]\'', 'hook:', '  operator: probability', '  verified: single-source', '  uses: 0', '---', '', '# 卡', ''
  ].join('\n'));
  const promoteBefore = readFileSync(promoteCard, 'utf8');

  const observed = [];
  const before = readFileSync(seamCard, 'utf8');
  const seamReport = buildAuditReport(seamRoot, {
    parseHookFrontmatter,
    tokenize,
    maintainHookStats: true,
    autoArchive: true,
    cardWriter: {
      __deferred: true,
      syncHookStats: (filePath, uses, lastUsed, gain) => { observed.push({ kind: 'hook', filePath, uses, lastUsed, gain }); return true; },
      syncTopLevelStats: (filePath, uses, lastUsed) => { observed.push({ kind: 'top', filePath, uses, lastUsed }); return true; },
      setOrigin: (filePath, origin) => { observed.push({ kind: 'origin', filePath, origin }); return true; },
      setStatusActive: (filePath) => { observed.push({ kind: 'promote', filePath }); return true; },
      moveToArchive: (root, targets) => { observed.push({ kind: 'archive', count: targets.length }); return { moved: [], failures: [] }; }
    }
  });
  const after = readFileSync(seamCard, 'utf8');
  check('card-write seam: a deferred writer gets EVERY card write and no card file changes',
    observed.length > 0 && after === before
    && observed.some((call) => call.kind === 'hook' && call.uses === 5)
    && seamReport.postconditions.statsFailures.length === 0,
    JSON.stringify({ calls: observed.length, uses: observed.map((c) => c.uses), unchanged: after === before, failures: seamReport.postconditions.statsFailures }));
  // …and the two paths that used to bypass the seam are covered by it now.
  check('card-write seam: promote (setStatusActive) goes through the writer, not a bare writeFileSync',
    observed.some((call) => call.kind === 'promote' && String(call.filePath).endsWith('promote-me.md'))
    && readFileSync(promoteCard, 'utf8') === promoteBefore,
    JSON.stringify({ calls: observed.filter((c) => c.kind === 'promote').length, unchanged: readFileSync(promoteCard, 'utf8') === promoteBefore }));
  check('card-write seam: the archive MOVE goes through the writer (a report-only pass renames nothing)',
    observed.some((call) => call.kind === 'archive' && call.count >= 1)
    && existsSync(staleCard),
    JSON.stringify({ archiveCalls: observed.filter((c) => c.kind === 'archive'), staleStillThere: existsSync(staleCard) }));
  // The pass must still be usable as a REPORT: the merged value has to be visible in the report even
  // though nothing was written — otherwise "defer the write" would silently mean "lose the finding".
  //
  // ⚠️ It is legitimately `degraded` HERE, and the warning is the interesting part: a deferred writer
  // leaves the card's declared `uses` disagreeing with the merged value, and the audit says exactly
  // that ("声明 uses 与合并值不一致") instead of pretending the merge landed. A report-only run is
  // therefore explicitly marked, not silently identical to a successful one.
  check('card-write seam: the report is complete and NAMES the work it did not persist',
    seamReport.counts !== undefined && seamReport.sections !== undefined
    && seamReport.status === 'degraded'
    && seamReport.warnings.some((w) => w.includes('不一致')),
    JSON.stringify({ status: seamReport.status, counts: seamReport.counts && Object.keys(seamReport.counts).length, warnings: seamReport.warnings }));
  rmSync(seamRoot, { recursive: true, force: true });
}

// ── 33i. the archive write is a separate STEP, and what it changes ──
//
// WHY THIS IS PINNED (2026-10-15, coupling assessment §4 P5). Splitting `buildAuditReport` into
// "analysis" and "write-back" looked mechanical, but one write is not a side effect of the analysis —
// it is an INPUT to everything after it: `moveCardsToArchive` used to run mid-function, and every
// section built afterwards filters by `live(card)`, so an archived card left `counts.cards`,
// `decisions.total`, `sections.unused`/`unverified`/`archiveCandidates` and the ledger's action count.
// Measured on this fixture: autoArchive off vs on differ in 22 of 122 report fields.
//
// ⚠️ CORRECTION (later the same day, P5a chosen and implemented): that measurement was used to argue
// the split had to either (a) move the archive after the analysis and recompute those sections —
// "changing what the audit reports" — or (b) run the analysis twice. **(a) turned out to be a NO-OP for
// the report**: moving the `moveCardsToArchive` CALL later, while `archivedRels`/`live` are still built
// at the same point, filters the SAME set, so all 469 assertions passed unchanged. The coupling was
// STRUCTURAL (a move hidden in the middle of the analysis), not semantic. The teachable part: the
// "22 of 122 fields" figure describes what ARCHIVING changes, not what MOVING THE CALL changes —
// conflating the two is what made option (a) look like a behaviour change. Option (b) remains
// available and would change the report, which is why it still needs a decision; (a) needed none.
//
// What this test pins is the dependency as it now stands: with `autoArchive` on, one card leaves the
// vault and the report's live lists shrink accordingly, while the SAME vault with it off keeps the card
// and reports it as a candidate. If a future refactor makes those two runs agree, the audit's output
// changed silently — that is what these assertions exist to prevent.
{
  const archiveHelpers = (autoArchive) => ({ parseHookFrontmatter, tokenize, maintainHookStats: false, autoArchive });
  const buildArchiveFixture = () => {
    const root = mkdtempSync(join(tmpdir(), 'dsh-archive-dep-'));
    const dir = join(root, '.deepseek', 'memory', 'records');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.md'), '# 索引\n', 'utf8');
    writeFileSync(join(dir, 'stale.md'), [
      '---', 'title: 久未使用的低效用卡', 'type: fact', 'status: active', 'updated: 2020-01-01',
      "source: '[[ep-1]]'", 'hook:', '  operator: probability', '  verified: single-source', '  uses: 0', '---', '', '# 卡', ''
    ].join('\n'), 'utf8');
    writeFileSync(join(dir, 'fresh.md'), [
      '---', 'title: 常用卡', 'type: fact', 'status: active', 'updated: ' + recentDay,
      "source: '[[ep-2]]'", 'hook:', '  operator: analysis', '  verified: single-source', '  uses: 5', '---', '', '# 卡', ''
    ].join('\n'), 'utf8');
    return root;
  };

  const offRoot = buildArchiveFixture();
  const reportOff = buildAuditReport(offRoot, archiveHelpers(false));
  const staleKept = existsSync(join(offRoot, '.deepseek', 'memory', 'records', 'stale.md'));
  rmSync(offRoot, { recursive: true, force: true });

  const onRoot = buildArchiveFixture();
  const reportOn = buildAuditReport(onRoot, archiveHelpers(true));
  const staleMoved = !existsSync(join(onRoot, '.deepseek', 'memory', 'records', 'stale.md'));
  const movedIntoArchive = existsSync(join(onRoot, '.deepseek', 'archive', 'records', 'stale.md'));
  rmSync(onRoot, { recursive: true, force: true });

  check('archive dependency: autoArchive=false flags the card but moves nothing',
    staleKept && reportOff.sections.autoArchiveTargets.length === 1 && reportOff.sections.archived.length === 0);
  check('archive dependency: autoArchive=true moves it (never deletes) and the report says what it did',
    staleMoved && movedIntoArchive
    && reportOn.sections.archived.length === 1
    && reportOn.counts.autoArchived === 1);
  // The dependency itself, stated as numbers: the SAME vault audits to a DIFFERENT report once the
  // archive move has happened. If a future refactor makes these equal, it changed the audit's output
  // (the archived card came back into the live sections) — which is exactly the silent outcome this
  // check exists to prevent.
  check('archive dependency: the move CHANGES the report (cards / decisions / unused / unverified)',
    reportOff.counts.cards === 2 && reportOn.counts.cards === 1
    && reportOff.decisions.total === 2 && reportOn.decisions.total === 1
    && reportOff.sections.unused.length === 1 && reportOn.sections.unused.length === 0
    && reportOff.sections.unverified.length === 1 && reportOn.sections.unverified.length === 0
    && reportOn.checklist.includes('已自动归档'),
    JSON.stringify({
      off: { cards: reportOff.counts.cards, decisions: reportOff.decisions.total, unused: reportOff.sections.unused.length },
      on: { cards: reportOn.counts.cards, decisions: reportOn.decisions.total, unused: reportOn.sections.unused.length }
    }));
}

// ── 33j. `reportOnly` is PURE, and `compareWithFound` states what the pass changed (§4 P5b) ──
//
// The audit analyses and writes back in one pass, so its report described only the POST-write vault.
// These two helpers are the (b) implementation the user chose: run the same pass as a pure observation,
// then compare it with the real run — the difference IS "what this pass changed".
//
// What matters is that the observation is REALLY pure. Two writes had to be suppressed beyond the card
// seam, and the first version of this test caught one of them: the origin ledger (`card-origin.jsonl`,
// append-only first-sight state) was still written by a reportOnly run. A stray write there is not
// cosmetic — it stamps `firstSeen` from a run that changed nothing, so the following real run reads that
// stamp as "the host already saw this then".
{
  const foundRoot = mkdtempSync(join(tmpdir(), 'dsh-found-view-'));
  const put = (rel, text) => { const abs = join(foundRoot, ...rel.split('/')); mkdirSync(dirname(abs), { recursive: true }); writeFileSync(abs, text, 'utf8'); };
  const staleRel = '.deepseek/memory/records/stale-found.md';
  put('.deepseek/memory/records/index.md', '# 索引\n');
  put('.deepseek/memory/records/fresh-found.md', [
    '---', 'title: 常用卡', 'type: fact', 'status: active', 'updated: 2026-10-01',
    'source: \'[[ep-2]]\'', 'hook:', '  operator: analysis', '  verified: single-source', '  uses: 5', '---', '', '# 卡', ''
  ].join('\n'));
  put(staleRel, [
    '---', 'title: 久未使用的低效用卡', 'type: fact', 'status: active', 'updated: 2020-01-01',
    'source: \'[[ep-1]]\'', 'hook:', '  operator: probability', '  verified: single-source', '  uses: 0', '---', '', '# 卡', ''
  ].join('\n'));
  put('.deepseek/cache/retrieval-stats.json', JSON.stringify({
    '__schemaVersion__': 1,
    '.deepseek/memory/records/fresh-found.md': { uses: 7, last_used: '2026-10-12' },
    '__meta__': { calls: 3, empty: 1 }
  }, null, 2));
  const snapshot = () => {
    const out = {};
    const walk = (dir, rel = '') => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const abs = join(dir, entry.name);
        const key = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (entry.isDirectory()) walk(abs, key);
        else out[key] = readFileSync(abs, 'utf8');
      }
    };
    walk(foundRoot);
    return out;
  };
  const auditHelpers = { parseHookFrontmatter, tokenize, maintainHookStats: true, autoArchive: true };

  const beforePreview = snapshot();
  const preview = buildAuditReport(foundRoot, { ...auditHelpers, reportOnly: true });
  const afterPreview = snapshot();
  const touched = Object.keys({ ...beforePreview, ...afterPreview }).filter((key) => beforePreview[key] !== afterPreview[key]);
  check('P5b reportOnly: a pure observation writes NOTHING (not even the origin ledger)',
    touched.length === 0,
    touched.length === 0 ? 'no file changed' : `changed: ${touched.join(', ')}`);
  check('P5b reportOnly: it still computes the full report (found, not empty)',
    preview.counts.cards === 2 && preview.sections.archived.length === 0
    && preview.sections.autoArchiveTargets.length === 1
    && existsSync(join(foundRoot, ...staleRel.split('/'))),
    JSON.stringify({ cards: preview.counts.cards, archived: preview.sections.archived.length, targets: preview.sections.autoArchiveTargets.length }));
  check('P5b reportOnly: the pending hits are NOT consumed (a following real run sees them once)',
    JSON.parse(afterPreview['.deepseek/cache/retrieval-stats.json']).__meta__.calls === 3);

  // Now the real double run on the untouched vault.
  const report = buildAuditReport(foundRoot, { ...auditHelpers, compareWithFound: true });
  check('P5b compareWithFound: the report names what the pass archived',
    Array.isArray(report.found?.archivedByThisPass) && report.found.archivedByThisPass.length === 1
    && report.found.archivedByThisPass[0] === staleRel,
    JSON.stringify(report.found?.archivedByThisPass));
  check('P5b compareWithFound: the diff is the ARCHIVE effect (cards / decisions / unused), and nothing else',
    report.found.changed['counts.cards']?.found === 2 && report.found.changed['counts.cards']?.actual === 1
    && report.found.changed['sections.archived']?.found.length === 0
    && report.found.changed['sections.archived']?.actual.length === 1
    // 11 = the archive's effect on the compared fields. `usesMismatch` is excluded on purpose (it is a
    // consequence of observing without writing, not a finding) — see `summarizeFoundView`.
    && Object.keys(report.found.changed).length === 11,
    JSON.stringify(Object.keys(report.found.changed)));
  // The artifact guard: these differ BETWEEN RUNS for reasons that are not findings, so leaking them
  // into the diff would make the comparison unreadable (measured: they added 5 spurious fields).
  check('P5b compareWithFound: run artifacts (generatedAt / status / warnings) are NOT reported as changes',
    Object.keys(report.found.changed).every((key) => !/generatedAt|status|warnings/.test(key)),
    JSON.stringify(Object.keys(report.found.changed).filter((key) => /generatedAt|status|warnings/.test(key))));
  // …and on a vault that needs nothing, the two views must AGREE. This is the property that makes the
  // whole comparison trustworthy: no diff where there is no change.
  rmSync(foundRoot, { recursive: true, force: true });
  const cleanRoot = mkdtempSync(join(tmpdir(), 'dsh-found-clean-'));
  mkdirSync(join(cleanRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  writeFileSync(join(cleanRoot, '.deepseek', 'memory', 'records', 'index.md'), '# 索引\n', 'utf8');
  writeFileSync(join(cleanRoot, '.deepseek', 'memory', 'records', 'only.md'), [
    '---', 'title: 唯一卡', 'type: fact', 'status: active', 'updated: 2026-10-01',
    'source: \'[[ep-2]]\'', 'hook:', '  operator: analysis', '  verified: user-confirmed', '  uses: 5', '---', '', '# 卡', ''
  ].join('\n'), 'utf8');
  const cleanReport = buildAuditReport(cleanRoot, { ...auditHelpers, compareWithFound: true });
  check('P5b compareWithFound: a vault that needs no changes yields an EMPTY diff',
    Object.keys(cleanReport.found.changed).length === 0 && cleanReport.found.archivedByThisPass.length === 0,
    JSON.stringify(cleanReport.found));
  rmSync(cleanRoot, { recursive: true, force: true });
}

// ── 33b. duplicate ordering + structural hubs (improvement-details item 13) ──
//
// Two decisions lifted from MemForest (arXiv:2609.08273):
//   1. order matters more than the cap — it shows merging the LEAST similar pair
//      (89.0%) is worse than a random pair (91.7%), while the most similar pair
//      wins (96.0%), and its Eq. 15 explains why. So the report must lead with the
//      highest-Jaccard pair, not with whichever pair the scan happened to reach.
//   2. a high-degree node is a hub and must not be merged early — MemForest
//      down-weights high-degree nodes in its edge score for exactly this reason.
// Both are asserted on a vault built here, so the assertions stay anchored on code
// behaviour instead of on whatever the real vault happens to contain.
{
  const dupRoot = mkdtempSync(join(tmpdir(), 'dsh-dup-'));
  const writeCard = (rel, text) => {
    const abs = join(dupRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  const cardText = (title, operator, pattern, techniques, related = '[]') => [
    '---', `title: ${title}`, 'type: fact', 'status: active', 'updated: 2026-09-01',
    `source: '[[ep-1]]'`, `related: ${related}`, 'hook:',
    `  operator: ${operator}`, `  pattern: ${pattern}`,
    `  techniques: [${techniques}]`, '  verified: single-source', '---', '', `# ${title}`, ''
  ].join('\n');

  // Three DISJOINT pairs in ONE operator bucket. The FILE NAMES are what set the
  // scan order (cards are collected by directory read), and they are deliberately
  // assigned so the WEAKER reported pair is scanned FIRST:
  //   dup-b*.md holds group C (0.75), dup-c*.md holds group B (1.00).
  // That is what makes the ordering assertion falsifiable — with the sort removed
  // the report leads with 0.75 and the assertion fails. An earlier version wrote
  // the strong pair to the earlier filenames, so the scan order was already
  // descending and the assertion PASSED with the sort removed: it was not testing
  // the sort at all.
  //
  // Crafted scores, each MEASURED against the real tokenizer and the 0.7
  // `AUDIT_DUP_JACCARD` threshold rather than reasoned about. Five hand-computed
  // attempts were wrong before measuring — the fixture, never the code, was at
  // fault each time. Two traps: `pattern` contributes ONE token whatever it says,
  // and a Jaccard of 0.75 needs three tokens per side (2 shared / 1 distinct), not
  // two shared tokens:
  //   B: {patb,va,vb} vs {patb,va,vb}    = 3/3 = 1.000 -> reported
  //   C: {patc,m,n}   vs {patc,m,n,o}    = 3/4 = 0.750 -> reported
  //   A: {pata,pa}    vs {pata,pa,pb}    = 2/3 = 0.667 -> BELOW 0.7, not reported
  // A is kept as a below-threshold control: it proves the list is a threshold
  // result, not "every pair in the bucket". Distinct patterns keep every
  // cross-group pair at 0.000.
  const group = (tag, ta, tb) => ({
    a: cardText(`${tag}甲`, 'duptest', `pat${tag}`, ta),
    b: cardText(`${tag}乙`, 'duptest', `pat${tag}`, tb)
  });
  const [ga, gb, gc] = [
    group('A', 'pa', 'pa, pb'),
    group('B', 'va, vb', 'va, vb'),
    group('C', 'm, n', 'm, n, o')
  ];
  writeCard('.deepseek/memory/records/dup-b1.md', gc.a);
  writeCard('.deepseek/memory/records/dup-b2.md', gc.b);
  writeCard('.deepseek/memory/records/dup-c1.md', gb.a);
  writeCard('.deepseek/memory/records/dup-c2.md', gb.b);
  writeCard('.deepseek/memory/records/dup-a1.md', ga.a);
  writeCard('.deepseek/memory/records/dup-a2.md', ga.b);

  // A hub: two other cards hang off it. Own operator bucket so it cannot itself
  // form a duplicate pair and confound the ordering assertion.
  writeCard('.deepseek/memory/records/hub-card.md',
    cardText('枢纽依据', 'hubtest', 'hubpat', 'hubtech'));
  writeCard('.deepseek/memory/records/dep-one.md',
    cardText('依赖一', 'depone', 'p1', 't9', '[[hub-card]]'));
  writeCard('.deepseek/memory/records/dep-two.md',
    cardText('依赖二', 'deptwo', 'p2', 't8', '[[hub-card]]'));

  const dupReport = buildAuditReport(dupRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const pairs = dupReport.sections.duplicates;
  check('dup: pairs are ordered by similarity, highest first (and the sub-threshold pair is absent)',
    pairs.length === 2 && pairs.map((p) => p.jaccard).join(',') === '1,0.75'
    && !pairs.some((p) => p.a.title === 'A甲' || p.b.title === 'A甲'),
    JSON.stringify(pairs.map((p) => [p.a.title, p.b.title, p.jaccard])));
  check('dup: the most similar pair leads even though a weaker one is scanned first',
    pairs[0].jaccard === 1
    && [pairs[0].a.title, pairs[0].b.title].sort().join('|') === ['B甲', 'B乙'].sort().join('|'),
    JSON.stringify(pairs.map((p) => [p.a.title, p.b.title, p.jaccard])));
  check('dup: the similarity score is carried into the report, not just used for sorting',
    pairs.every((p) => typeof p.jaccard === 'number'),
    JSON.stringify(pairs.map((p) => p.jaccard)));
  check('hub: a card other cards link to is reported as a structural hub with its backlink count',
    dupReport.structural.hubs === 1
    && dupReport.sections.hubs[0].title === '枢纽依据'
    && dupReport.sections.hubs[0].backlinks === 2,
    JSON.stringify(dupReport.sections.hubs));
  check('hub: a card with no incoming links is NOT reported as a hub',
    !dupReport.sections.hubs.some((card) => card.title === 'B甲'),
    JSON.stringify(dupReport.sections.hubs.map((c) => c.title)));
  check('hub: the checklist names the hub so a merge of the shared premise is a deliberate act',
    dupReport.report.includes('结构枢纽') && dupReport.report.includes('枢纽依据'),
    dupReport.report.split('\n').filter((l) => l.includes('枢纽')).join(' / '));
  rmSync(dupRoot, { recursive: true, force: true });
}

// ── 33c. dependency direction + cascade (improvement-details item 2) ─────────
//
// `related` is undirected, so it cannot answer "what is standing on this card?".
// `depends_on` records the direction. The audit must then name the dependents of a
// premise that moved (superseded, or flagged needs_review) — and must NOT invent a
// cascade from undirected `related`, or the list fills with noise.
{
  const depRoot = mkdtempSync(join(tmpdir(), 'dsh-dep-'));
  const writeDep = (rel, text) => {
    const abs = join(depRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  const depCard = (title, extra = []) => [
    '---', `title: ${title}`, 'type: fact', 'status: active', 'updated: 2026-09-01',
    `source: '[[ep-1]]'`, ...extra, '---', '', `# ${title}`, ''
  ].join('\n');

  // A ← B ← C : B says it is built on A, C says it is built on B.
  writeDep('.deepseek/memory/records/chain-a.md', depCard('链条甲'));
  writeDep('.deepseek/memory/records/chain-b.md', depCard('链条乙', ["depends_on: ['[[chain-a]]']"]));
  writeDep('.deepseek/memory/records/chain-c.md', depCard('链条丙', ["depends_on: ['[[chain-b]]']"]));
  // Control: D merely "sees also" A. An undirected link must not cascade.
  writeDep('.deepseek/memory/records/chain-d.md', depCard('仅相关丁', ["related: ['[[chain-a]]']"]));

  const before = buildAuditReport(depRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('dep: nothing is reported for review while every premise is still active',
    before.sections.downstreamReview.length === 0,
    JSON.stringify(before.sections.downstreamReview));

  // The premise moves. Rewrite A as superseded: B (and only B) now stands on
  // something that changed. C is two hops away and stays quiet — we deliberately
  // do not chase transitive chains (that would need a confidence propagation
  // model, and reporting every descendant is noise for a human to act on).
  writeDep('.deepseek/memory/records/chain-a.md', depCard('链条甲').replace('status: active', 'status: superseded'));
  const after = buildAuditReport(depRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const rows = after.sections.downstreamReview;
  check('dep: superseding a premise names its direct dependent',
    rows.length === 1 && rows[0].title === '链条乙' && rows[0].via.title === '链条甲',
    JSON.stringify(rows.map((r) => [r.title, r.via.title, r.reason])));
  check('dep: the reason is stated, so the reader knows what moved',
    rows.length === 1 && String(rows[0].reason).includes('取代'),
    JSON.stringify(rows.map((r) => r.reason)));
  check('dep: an undirected `related` link is NOT treated as a dependency',
    !rows.some((r) => r.title === '仅相关丁'),
    JSON.stringify(rows.map((r) => r.title)));
  check('dep: a superseded card is not reported as depending on itself',
    !rows.some((r) => r.title === '链条甲'),
    JSON.stringify(rows.map((r) => r.title)));
  check('dep: the cascade counts as a decision for the panel headline',
    after.decisions.downstreamCards === 1 && after.decisions.total >= 1,
    JSON.stringify(after.decisions));
  check('dep: the checklist names both ends of the dependency',
    after.report.includes('下游待复查') && after.report.includes('链条乙') && after.report.includes('链条甲'),
    after.report.split('\n').filter((l) => l.includes('下游待复查')).join(' / '));

  // The other way a premise moves: the user marked it wrong. Same cascade, and the
  // reason must reflect it (a reader acts differently on "wrong" vs "replaced").
  writeDep('.deepseek/memory/records/chain-a.md', depCard('链条甲'));
  writeDep('.deepseek/memory/records/chain-b.md', depCard('链条乙', ["depends_on: ['[[chain-a]]']", 'needs_review: true']));
  const flagged = buildAuditReport(depRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('dep: a needs_review premise also cascades, with its own reason',
    flagged.sections.downstreamReview.length === 1
    && flagged.sections.downstreamReview[0].title === '链条丙'
    && String(flagged.sections.downstreamReview[0].reason).includes('重审'),
    JSON.stringify(flagged.sections.downstreamReview.map((r) => [r.title, r.reason])));
  rmSync(depRoot, { recursive: true, force: true });
}

// ── 33d. cross-occasion support (improvement-details item 6) ─────────────────
//
// MSCE refuses to induce a policy until the same signature has evidence from
// `n_min` DISTINCT episodes. The approved plan assumed a strategy card records
// which episodes exercised its moves; it does not, so this reads the link that
// exists (records.hook.techniques + records.source) and counts distinct OCCASIONS,
// where episodes a few days apart are one occasion and undated evidence never
// merges with anything.
{
  const occRoot = mkdtempSync(join(tmpdir(), 'dsh-occ-'));
  const occWrite = (rel, text) => {
    const abs = join(occRoot, ...rel.split('/'));
    mkdirSync(join(abs, '..'), { recursive: true });
    writeFileSync(abs, text, 'utf8');
    return abs;
  };
  const occCard = (title, episode, techniques) => [
    '---', `title: ${title}`, 'type: fact', 'status: active', 'updated: 2026-09-01',
    `source: '[[${episode}]]'`, 'hook:', '  operator: analysis',
    `  techniques: [${techniques}]`, '  verified: single-source', '---', '', `# ${title}`, ''
  ].join('\n');
  mkdirSync(join(occRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  writeFileSync(join(occRoot, '.deepseek', 'memory', 'records', 'index.md'), '# 索引\n', 'utf8');

  // `widely` appears on two episodes 10 days apart -> two occasions.
  occWrite('.deepseek/memory/records/occ-1.md', occCard('宽用甲', '2026-08-01-a', 'widely'));
  occWrite('.deepseek/memory/records/occ-2.md', occCard('宽用乙', '2026-08-11-b', 'widely'));
  // `sameday` appears on two episodes the same day -> ONE occasion.
  occWrite('.deepseek/memory/records/occ-3.md', occCard('同日甲', '2026-08-02-a', 'sameday'));
  occWrite('.deepseek/memory/records/occ-4.md', occCard('同日乙', '2026-08-02-b', 'sameday'));
  // `nearby` appears 2 days apart -> still ONE occasion (inside the window).
  occWrite('.deepseek/memory/records/occ-5.md', occCard('邻近甲', '2026-08-03-a', 'nearby'));
  occWrite('.deepseek/memory/records/occ-6.md', occCard('邻近乙', '2026-08-05-b', 'nearby'));
  // `once` appears once -> an anecdote, never listed.
  occWrite('.deepseek/memory/records/occ-7.md', occCard('单次', '2026-08-06-a', 'once'));
  // `orphan` has NO `source` but names the SAME technique as a card that does. Its
  // empty source must not be counted as an episode of its own: if the provenance
  // guard is removed, `once` gains a second "occasion" and gets listed — which is
  // what makes the guard's assertion falsifiable (a first version used a technique
  // name unique to this card, so dropping the guard changed nothing observable).
  occWrite('.deepseek/memory/records/occ-8.md', [
    '---', 'title: 无源卡', 'type: fact', 'status: active', 'updated: 2026-09-01',
    'hook:', '  operator: analysis', '  techniques: [once]', '  verified: single-source',
    '---', '', '# 无源卡', ''
  ].join('\n'));

  const occReport = buildAuditReport(occRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const rows = new Map(occReport.sections.independentTechniques.map((entry) => [entry.techniques, entry.occasions]));
  check('occasion: two episodes far apart count as two occasions and are listed',
    rows.get('widely') === 2, JSON.stringify([...rows]));
  check('occasion: the same day is ONE occasion, not two',
    !rows.has('sameday'), JSON.stringify([...rows]));
  check('occasion: evidence a couple of days apart is still ONE occasion (window)',
    !rows.has('nearby'), JSON.stringify([...rows]));
  check('occasion: a technique seen once is an anecdote, never listed',
    !rows.has('once'), JSON.stringify([...rows]));
  check('occasion: evidence with no usable source cannot manufacture a second occasion',
    !rows.has('once'), JSON.stringify([...rows]));
  check('occasion: the checklist explains the distinction instead of dumping every technique',
    occReport.report.includes('跨场合验证过的技巧') && occReport.report.includes('widely'),
    occReport.report.split('\n').filter((l) => l.includes('跨场合')).join(' / '));
  rmSync(occRoot, { recursive: true, force: true });
}

// ── 33f. injection budget tiers (batch 3: item 11) ──────────────────────────
//
// MemForest treats its compression ratio as an explicit dial and reads its
// accuracy/cost curve off that dial, instead of leaving the size a hidden side effect
// of the implementation. Same idea here: the memory section's size becomes a knob.
//
// The load-bearing property is the NEGATIVE one: `standard` must be byte-for-byte the
// values that existed before tiers did, or merely offering a choice would change
// behaviour for everyone who does not make one.
{
  // `notation: 800` joined the table on 2026-09-21 (it had been a hard-coded 800 at
  // its read site, so the dial did not cover it). It is listed here at exactly the
  // value it already had, which is the point: adding it to the dial must not change
  // what anyone who does not pick a tier sees.
  const OLD_CONSTANTS = { profile: 4000, notation: 800, topics: 1800, records: 800, templates: 600, episodes: 1200, inbox: 1200, dialogue: 3000 };
  check('budget: `standard` is exactly the values that predate tiers',
    JSON.stringify(BUDGET_TIERS.standard) === JSON.stringify(OLD_CONSTANTS),
    JSON.stringify(BUDGET_TIERS.standard));
  const keys = Object.keys(OLD_CONSTANTS);
  check('budget: all three tiers cover the same eight keys',
    ['compact', 'standard', 'rich'].every((t) => keys.every((k) => Number.isFinite(BUDGET_TIERS[t][k]))),
    JSON.stringify(Object.keys(BUDGET_TIERS)));
  check('budget: compact < standard < rich on every key (the dial actually turns)',
    keys.every((k) => BUDGET_TIERS.compact[k] < BUDGET_TIERS.standard[k] && BUDGET_TIERS.standard[k] < BUDGET_TIERS.rich[k]),
    JSON.stringify(keys.map((k) => [k, BUDGET_TIERS.compact[k], BUDGET_TIERS.standard[k], BUDGET_TIERS.rich[k]])));
  check('budget: an unset or unknown tier resolves to standard, it does not throw',
    resolveBudgetTier(undefined) === 'standard'
    && resolveBudgetTier('') === 'standard'
    && resolveBudgetTier('nonsense') === 'standard'
    && resolveBudgetTier('compact') === 'compact'
    && resolveBudgetTier('rich') === 'rich'
    && resolveBudgetTier(null) === 'standard',
    JSON.stringify([resolveBudgetTier(undefined), resolveBudgetTier('nonsense'), resolveBudgetTier('compact')]));

  // The dial must actually turn the section size, or the tiers are just a data
  // structure. The fixture has to be LARGER than the biggest tier's profile budget:
  // an earlier version of this check used a fixture of ~350 chars, so BOTH `compact`
  // (2500) and `rich` (6000) could hold it whole and the lengths came out identical.
  // I first recorded that as "some unknown mechanism shortens the profile" — wrong,
  // and measuring the profile block against a spread of budgets (100 → 354 chars,
  // 2500 → 2453, 99999 → 2453) showed the cap working all along. A fixture that does
  // not exceed the cap cannot test the cap.
  const budgetRoot = mkdtempSync(join(tmpdir(), 'dsh-budget-'));
  mkdirSync(join(budgetRoot, '.deepseek', 'memory'), { recursive: true });
  writeFileSync(join(budgetRoot, '.deepseek', 'memory', 'profile.md'),
    '# 偏好\n' + '这条偏好很长，用来把注入预算撑满，必须长过最大档位的 6000 字。'.repeat(300), 'utf8');
  const sectionFor = (tier) => buildMemorySection(
    { vaultRoot: budgetRoot, sessionsRoot: budgetRoot, maxHistoryEntries: 0, maxHistoryChars: 0, cacheTtlMs: 0, budgets: BUDGET_TIERS[tier] },
    'session-x', null, null, ''
  );
  const compactSection = sectionFor('compact');
  const standardSection = sectionFor('standard');
  const richSection = sectionFor('rich');
  check('budget: a bigger tier really does inject more when the content exceeds the cap',
    compactSection.length < standardSection.length && standardSection.length < richSection.length,
    JSON.stringify({ compact: compactSection.length, standard: standardSection.length, rich: richSection.length }));
  // And the cap is enforced, not merely approached: rich must stay bounded well below
  // the raw file size, or "budget" would be a suggestion.
  const rawProfile = readFileSync(join(budgetRoot, '.deepseek', 'memory', 'profile.md'), 'utf8').length;
  check('budget: the cap is enforced rather than merely approached',
    richSection.length < rawProfile,
    JSON.stringify({ richSection: richSection.length, rawProfile }));
  rmSync(budgetRoot, { recursive: true, force: true });

  // ── the vault-side channel for the tier (settings page → .deepseek/config.md) ──
  // Precedence is the property here that is invisible at a glance and easy to break by
  // "simplifying": explicit preset config > vault config.md > standard.
  const budgetCfgRoot = mkdtempSync(join(tmpdir(), 'dsh-budgetcfg-'));
  const cfgText = (value) => ['---', `budget: ${value}`, '---', '', '# config', ''].join('\n');
  check('budget: the tier written into .deepseek/config.md is read back',
    parseMemoryConfig(cfgText('rich'))?.budget === 'rich',
    JSON.stringify(parseMemoryConfig(cfgText('rich'))));
  check('budget: the vault tier decides the budgets when the preset says nothing',
    JSON.stringify(budgetsFor({}, { budget: 'rich' })) === JSON.stringify(BUDGET_TIERS.rich)
    && JSON.stringify(budgetsFor({}, {})) === JSON.stringify(BUDGET_TIERS.standard),
    JSON.stringify({ vault: budgetsFor({}, { budget: 'rich' }).profile, none: budgetsFor({}, {}).profile }));
  check('budget: an EXPLICIT preset setting beats the vault choice',
    JSON.stringify(budgetsFor({ budgetExplicit: true, budgetTier: 'compact' }, { budget: 'rich' })) === JSON.stringify(BUDGET_TIERS.compact),
    JSON.stringify(budgetsFor({ budgetExplicit: true, budgetTier: 'compact' }, { budget: 'rich' }).profile));
  check('budget: an unknown tier in config.md is ignored rather than pinned to standard',
    parseMemoryConfig(['---', 'budget: enormous', '---', ''].join('\n')) === null,
    JSON.stringify(parseMemoryConfig(['---', 'budget: enormous', '---', ''].join('\n'))));
  // The settings page writes through this; it must create the file when absent and
  // leave unrelated fields alone when present.
  const budgetWriteRoot = mkdtempSync(join(tmpdir(), 'dsh-budgetwrite-'));
  mkdirSync(join(budgetWriteRoot, '.deepseek'), { recursive: true });
  setMemoryBudget(budgetWriteRoot, 'compact', ['---', 'sessionCapture: true', '---', '', '# config', ''].join('\n'));
  const writtenCfg = readFileSync(join(budgetWriteRoot, '.deepseek', 'config.md'), 'utf8');
  check('budget: the writer adds `budget` and preserves the fields already there',
    /budget:\s*compact/.test(writtenCfg) && /sessionCapture:\s*true/.test(writtenCfg),
    JSON.stringify(writtenCfg.split('\n').slice(0, 6)));
  rmSync(budgetCfgRoot, { recursive: true, force: true });
  rmSync(budgetWriteRoot, { recursive: true, force: true });
}

// ── 33d-2. paired decision guidance (item 8, second half) ───────────────────
//
// MSCE keeps `D = (context, a⁺, a⁻, evidence, reliability)`: "what to do" alone does
// not carry the lesson, so a strategy card records the pair. Asserted on the real
// extractor only — no vault needed, and the wire shape is already covered by
// test-tool-shape (which fails on any declared-but-missing field).
{
  const guidanceFm = [
    'title: 有对比指导的策略卡', 'type: strategy', 'status: active',
    'difficulty: 换元 结构定理 证明',
    'strategies:', '  - move: 换元 结构定理 证明 走法', '    retrieve: [theorem]',
    'abstraction:', '  principle: "换元原则"',
    'decision_guidance:',
    '  prefer: "先试等价刻画；必要时换元"',
    '  avoid: "别直接展开定义"',
    '---', '', '# 有对比指导的策略卡', ''
  ].join('\n');
  const guidance = strategyGuidance(guidanceFm);
  check('guidance: prefer/avoid are read from the card as a pair',
    guidance.prefer === '先试等价刻画；必要时换元' && guidance.avoid === '别直接展开定义',
    JSON.stringify(guidance));
  check('guidance: a card with no decision_guidance yields empty strings, not undefined',
    JSON.stringify(strategyGuidance('title: x\ntype: strategy\n')) === JSON.stringify({ prefer: '', avoid: '' }),
    JSON.stringify(strategyGuidance('title: x\ntype: strategy\n')));
}

// ── 33e. the grounding gate on promotion (improvement-details item 7, part 1) ──
//
// MSCE promotes a policy to a skill only when it still retains evidence. The
// deterministic half of that available here is provenance: a candidate that met the
// usage/success bar but has no traceable `source` must stay a candidate, and must be
// NAMED so "why is this still a candidate?" has an answer. The gate may only block
// when provenance is absent — never demand more — or honest cards become un-promotable.
{
  const gateRoot = mkdtempSync(join(tmpdir(), 'dsh-gate-'));
  const strategyCard = (withSource) => [
    '---', 'title: 缺证据候选', 'type: strategy', 'status: candidate',
    'difficulty: definition-level-proof', 'provenance: agent',
    ...(withSource ? ["source: '[[2026-08-01-episode-proof]]'"] : []),
    'verified: single-source', 'uses: 5', 'success_rate: 0.8', 'updated: 2026-08-10',
    '---', '', '# 缺证据候选', ''
  ].join('\n');
  mkdirSync(join(gateRoot, '.deepseek', 'strategy'), { recursive: true });
  const gatePath = join(gateRoot, '.deepseek', 'strategy', 'gate-candidate.md');
  writeFileSync(gatePath, strategyCard(false), 'utf8');

  const blocked = buildAuditReport(gateRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const blockedText = readFileSync(gatePath, 'utf8');
  check('gate: a candidate that clears uses+rate but has no source is NOT promoted',
    /^status:\s*candidate/m.test(blockedText),
    blockedText.split('\n').slice(0, 9).join('|'));
  check('gate: the blocked candidate is named, with the reason',
    blocked.structuralDetail.promoteBlocked.length === 1
    && blocked.structuralDetail.promoteBlocked[0].title === '缺证据候选'
    && String(blocked.structuralDetail.promoteBlocked[0].reason).includes('source'),
    JSON.stringify(blocked.structuralDetail.promoteBlocked));
  check('gate: the checklist explains that adding the source will self-promote it',
    blocked.report.includes('暂不晋升') && blocked.report.includes('缺证据候选'),
    blocked.report.split('\n').filter((l) => l.includes('晋升')).join(' / '));

  // Now give it provenance: the very same card must promote on the next audit.
  writeFileSync(gatePath, strategyCard(true), 'utf8');
  const promoted = buildAuditReport(gateRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const promotedText = readFileSync(gatePath, 'utf8');
  check('gate: adding the source lets the same card promote (the gate blocks, it does not punish)',
    /^status:\s*active/m.test(promotedText) && promoted.structuralDetail.promoteBlocked.length === 0,
    JSON.stringify({ status: promotedText.split('\n').slice(0, 9).join('|'), blocked: promoted.structuralDetail.promoteBlocked }));
  rmSync(gateRoot, { recursive: true, force: true });
}

// §34 multi-view pooling (GraphMemix intake, docs/memory/retrieval-v3.md §7.2).
//
// The product default stays the single bag; the max-pool exists so the QA probe
// can A/B it. What MUST hold either way: the views carry exactly the bag's
// fields, the default is unchanged, empty views never throw, and the boundary
// gate keeps working under both poolings.
{
  const card = {
    kind: 'record',
    rel: '.deepseek/memory/records/rec-multiview.md',
    title: '唯一标题词',
    topic: '主题词',
    tags: [],
    hook: { operator: 'probability', techniques: ['技巧词'], success_rate: 1, uses: 2, verified: 'user-confirmed' },
    boundary: '',
    status: '',
    duplicateOf: '',
    difficulty: '',
    updated: '2026-09-10',
    body: '正文词 '.repeat(20)
  };
  const views = composePassageViews('record', card);
  check('multiview: a record splits into title / keywords / body',
    views.length === 3 && views.map((v) => v.name).join(',') === 'title,keywords,body',
    JSON.stringify(views.map((v) => v.name)));
  check('multiview: the views carry the same fields as the bag (title + topic + hook + body)',
    views[0].text === card.title
    && views[1].text.includes('主题词')
    && views[2].text.includes('技巧词')
    && views[2].text.includes('正文词'),
    JSON.stringify(views.map((v) => v.text.slice(0, 20))));
  check('multiview: every bag token still exists somewhere in the views (no evidence dropped)', (() => {
    const bag = new Set(tokenize(composePassage('record', card)));
    const pooled = new Set(views.flatMap((view) => tokenize(view.text)));
    const missing = [...bag].filter((token) => !pooled.has(token));
    return missing.length === 0;
  })(), JSON.stringify(views.map((v) => v.text.length)));

  const docs = [
    buildRecallDoc('.deepseek/memory/records/rec-multiview.md', [
      '---', 'title: 唯一标题词', 'type: fact', 'topic: 主题词', 'updated: 2026-09-10',
      'hook:', '  operator: probability', '  techniques: [技巧词]', '  verified: user-confirmed', '---', '', '正文词 正文词 正文词'
    ].join('\n')),
    buildRecallDoc('数学/普通笔记.md', ['---', 'tags: [analysis]', '---', '', '正文词 '.repeat(50)].join('\n'))
  ].filter((doc) => doc !== null);
  const bagRanking = rankRecallDocuments(docs, '唯一标题词', { limit: 5 });
  const maxRanking = rankRecallDocuments(docs, '唯一标题词', { limit: 5, viewPool: 'max' });
  check('multiview: the default pooling is still the single bag',
    bagRanking.viewPool === 'bag' && maxRanking.viewPool === 'max',
    `${bagRanking.viewPool} / ${maxRanking.viewPool}`);
  check('multiview: a request for max-pooling never has to be assumed (the answer reports it)',
    rankRecallDocuments(docs, '唯一标题词', { limit: 5, viewPool: 'nonsense' }).viewPool === 'bag');
  check('multiview: both poolings put the exact-title card first',
    bagRanking.matches[0]?.path === '.deepseek/memory/records/rec-multiview.md'
    && maxRanking.matches[0]?.path === '.deepseek/memory/records/rec-multiview.md',
    JSON.stringify([bagRanking.matches[0]?.score, maxRanking.matches[0]?.score]));
  check('multiview: a document with an empty title/keywords view is scored, not skipped',
    maxRanking.matches.some((m) => m.path === '数学/普通笔记.md'));
  check('multiview: the boundary gate still excludes under max-pooling', (() => {
    const bounded = docs.map((doc) => (doc.rel.endsWith('rec-multiview.md') ? { ...doc, boundary: '成本非二次、非绝对连续' } : doc));
    const gated = rankRecallDocuments(bounded, '非绝对连续 唯一标题词', { limit: 5, viewPool: 'max' });
    return gated.matches.every((m) => m.path !== '.deepseek/memory/records/rec-multiview.md')
      && gated.excluded.some((entry) => entry.path === '.deepseek/memory/records/rec-multiview.md' && entry.boundaryHits.includes('非绝对连续'));
  })());
}

// ── the audit ledger: a cross-run record, not a second report ───────────────
// WikiSkill (arXiv:2608.27454 §3.2.4; spec docs/memory/design.md §8.1). The point
// of the ledger is that "flagged for eleven days" must not read like "new today",
// so these assertions are about the IDENTITY of a recommendation across runs.
{
  const ledgerRoot = mkdtempSync(join(tmpdir(), 'dsh-ledger-'));
  const ledgerCache = join(ledgerRoot, '.deepseek', 'cache');
  const ledgerRecords = join(ledgerRoot, '.deepseek', 'memory', 'records');
  mkdirSync(ledgerRecords, { recursive: true });
  mkdirSync(ledgerCache, { recursive: true });
  writeFileSync(join(ledgerRecords, 'weak-card.md'), card([
    '---',
    'title: 弱卡',
    'type: artifact',
    'status: active',
    'updated: 2026-01-01',
    'hook:',
    '  operator: probability',
    '  pattern: weak_pattern',
    '  uses: 4',
    '  success_rate: 0.2',
    '  verified: single-source',
    '---',
    '',
    '# 弱卡'
  ]));
  const ledgerHelpers = { parseHookFrontmatter, tokenize, maintainHookStats: false };
  const ledgerPath = join(ledgerCache, 'audit-ledger.jsonl');
  const readLedger = () => readFileSync(ledgerPath, 'utf8').trim().split('\n').filter((l) => l !== '').map((l) => JSON.parse(l));

  const first = buildAuditReport(ledgerRoot, ledgerHelpers);
  const firstLines = readLedger();
  check('ledger: the first audit records its recommendations',
    first.ledger.newCount >= 1 && firstLines.length === first.ledger.written && firstLines.length >= 1,
    JSON.stringify(first.ledger));
  check('ledger: a recommendation carries object+action+criterion+firstSeen+count',
    firstLines.every((entry) => typeof entry.object === 'string' && typeof entry.action === 'string'
      && typeof entry.criterion === 'string' && typeof entry.firstSeen === 'string' && entry.count >= 1),
    JSON.stringify(firstLines[0]));
  // Identity must EXCLUDE the evidence numbers: a changed `uses` count is the SAME
  // recommendation. This is asserted through observable behaviour, NOT by inspecting
  // the signature array — an earlier version of this assertion looked at the
  // signature's first three elements, so a mutation that appended `evidence` to the
  // signature passed it unchanged (a guard that could not fail, found by mutation
  // verification). Identity is asserted through OBSERVABLE behaviour in the
  // "changing only the evidence numbers" case below.
  // Same day, second audit: still "new today" (nothing has had time to carry over).
  const again = buildAuditReport(ledgerRoot, ledgerHelpers);
  check('ledger: a second same-day audit still reports the item as new, not carried over',
    again.ledger.newCount === first.ledger.newCount && again.ledger.carriedCount === 0,
    JSON.stringify(again.ledger));
  check('ledger: a same-day re-run does not grow the file',
    readLedger().length === firstLines.length,
    `${readLedger().length} vs ${firstLines.length}`);

  // Simulate an earlier day by backdating the file (the audit stamps `today` from
  // the local clock; the ledger's own `today` field is what the reader trusts).
  writeFileSync(ledgerPath, readLedger().map((entry) => JSON.stringify({ ...entry, today: '2026-01-01', firstSeen: '2026-01-01' })).join('\n') + '\n', 'utf8');
  const nextDay = buildAuditReport(ledgerRoot, ledgerHelpers);
  check('ledger: a recommendation already on the ledger is reported as carried over, not new',
    nextDay.ledger.newCount === 0 && nextDay.ledger.carriedCount >= 1,
    JSON.stringify(nextDay.ledger));
  check('ledger: the carried-over item keeps its original firstSeen (the point of the ledger)',
    nextDay.ledger.firstSeenMin === '2026-01-01' && nextDay.report.includes('此前已在账'),
    `${nextDay.ledger.firstSeenMin}`);
  check('ledger: the model checklist states it is not a new problem',
    nextDay.report.includes('不是新问题'), nextDay.report.slice(0, 200));

  // The identity property, through observable behaviour: rewrite the card so the
  // EVIDENCE numbers change while (object, action, criterion) stay the same. The
  // recommendation must remain a carry-over — this is what a signature that included
  // `evidence` would break, which is exactly the mutation the old assertion missed.
  writeFileSync(join(ledgerRecords, 'weak-card.md'), card([
    '---', 'title: 弱卡', 'type: artifact', 'status: active', 'updated: 2026-01-01',
    'hook:', '  operator: probability', '  pattern: weak_pattern',
    '  uses: 6', '  success_rate: 0.35', '  verified: single-source', '---', '', '# 弱卡'
  ]), 'utf8');
  const evidenceChanged = buildAuditReport(ledgerRoot, ledgerHelpers);
  check('ledger: changing only the evidence numbers keeps the item carried over (a changed uses count is not a new problem)',
    evidenceChanged.ledger.newCount === 0 && evidenceChanged.ledger.carriedCount >= 1
    && evidenceChanged.ledger.firstSeenMin === nextDay.ledger.firstSeenMin,
    `${JSON.stringify(evidenceChanged.ledger)} vs firstSeen ${nextDay.ledger.firstSeenMin}`);

  // The off switch must be a real switch, and it must NOT consume history: with the
  // ledger disabled the audit still reports the same carried-over facts (they come
  // from reading the file, not from the write path), writes nothing, and a later
  // enabled run still sees the item as carried over.
  const disabled = buildAuditReport(ledgerRoot, { ...ledgerHelpers, maintainLedger: false });
  check('ledger: maintainLedger:false reports the same judgements but writes nothing',
    disabled.ledger.disabled === true && disabled.ledger.written === 0
    && disabled.ledger.carriedCount === nextDay.ledger.carriedCount
    && disabled.ledger.newCount === nextDay.ledger.newCount,
    JSON.stringify(disabled.ledger));
  const afterDisabled = buildAuditReport(ledgerRoot, ledgerHelpers);
  check('ledger: a disabled run did not consume the history (the next enabled run still sees it carried)',
    afterDisabled.ledger.carriedCount === nextDay.ledger.carriedCount && afterDisabled.ledger.newCount === 0,
    JSON.stringify(afterDisabled.ledger));
  check('ledger: the disabled notice reaches the model checklist',
    disabled.report.includes('台账已关闭'), disabled.report.slice(0, 160));
  rmSync(ledgerRoot, { recursive: true, force: true });
}

// ── the weak-section self-check must be able to FAIL ────────────────────────
// Extracted so it can be fed the inconsistent shape the audit's own filter cannot
// produce: `weak` is built from `uses >= 3 && rate <= 0.4`, so an inline check had
// no reachable failing input.
{
  check('audit self-check: a weak card with uses below the threshold is reported as inconsistent',
    inconsistentWeakCards([{ rel: 'a.md', uses: 0, successRate: 0.1 }]).join(',') === 'a.md');
  check('audit self-check: a weak card above the rate threshold is reported as inconsistent',
    inconsistentWeakCards([{ rel: 'b.md', uses: 5, successRate: 0.9 }]).join(',') === 'b.md');
  check('audit self-check: a genuinely weak card is not flagged (the check does not cry wolf)',
    inconsistentWeakCards([{ rel: 'c.md', uses: 5, successRate: 0.2 }]).length === 0);
}

// ── index-line descriptions: "in the index" is not enough ───────────────────
// WikiSkill (arXiv:2608.27454 Appendix E.2) calls the index line the most important
// part of the knowledge base: it is what decides whether a reader opens the card.
// The floor is about LENGTH (a machine cannot judge whether a sentence explains WHY).
{
  check('index lint: a bare link with no description is an empty description',
    indexDescriptionIssue('- [[rec-a]]') === 'empty-description');
  check('index lint: a link with an empty piped summary is an empty description',
    indexDescriptionIssue('- [[rec-a|]] · topic · updated: 2026-01-01') === 'empty-description');
  check('index lint: a one-character summary is too short to judge relevance by',
    indexDescriptionIssue('- [[rec-a|?]] · topic') === 'short-description');
  check('index lint: a summary that states the method passes',
    indexDescriptionIssue('- [[rec-a|用 Borel-Cantelli 子列法证 a.s. 收敛]] · probability') === null);
  check('index lint: the README line that documents the format is not itself an entry',
    indexDescriptionIssue('> 格式：`- [[rec-slug|一句话]] · topic · updated: YYYY-MM-DD`') === 'not-an-entry');
  check('index lint: prose and headings are not entries',
    indexDescriptionIssue('## fact（事实）') === 'not-an-entry' && indexDescriptionIssue('- 暂无') === 'not-an-entry');

  // End to end: a card listed with a useless one-liner must be reported as a weak
  // index line — and NOT also as "missing from the index" (one finding per card).
  const idxRoot = mkdtempSync(join(tmpdir(), 'dsh-indexlint-'));
  mkdirSync(join(idxRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  writeFileSync(join(idxRoot, '.deepseek', 'memory', 'records', 'rec-thin.md'), card([
    '---', 'title: 说明过短的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', '---', '', '# 说明过短的卡'
  ]));
  writeFileSync(join(idxRoot, '.deepseek', 'memory', 'records', 'index.md'), card([
    '# 记忆记录索引（按类型分组）',
    '',
    '> AI 维护：每条记录一行；格式：`- [[rec-slug|一句话]] · topic · updated: YYYY-MM-DD`',
    '',
    '## fact（事实）',
    '',
    '- [[rec-thin|?]] · 数论 · updated: 2026-01-01',
    ''
  ]));
  const idxReport = buildAuditReport(idxRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('index lint: the audit reports a card whose index line says nothing',
    idxReport.structural.indexWeak === 1 && idxReport.sections.indexWeak[0]?.rel === '.deepseek/memory/records/rec-thin.md',
    JSON.stringify(idxReport.structural));
  check('index lint: that card is NOT also reported as missing from the index',
    idxReport.structural.notInIndex === 0, JSON.stringify(idxReport.structural));
  check('index lint: the model checklist names the problem and how to fix it',
    idxReport.report.includes('索引行说明过弱') && idxReport.report.includes('什么困难'), idxReport.report.slice(0, 240));
  check('index lint: the finding enters the audit ledger like any other recommendation',
    idxReport.ledger.newCount >= 1
    && readFileSync(join(idxRoot, '.deepseek', 'cache', 'audit-ledger.jsonl'), 'utf8').includes('improve-index-line'),
    JSON.stringify(idxReport.ledger));
  rmSync(idxRoot, { recursive: true, force: true });
}

// ── a budget cut must be announced, not silent ───────────────────────────────
// The trailing `…` alone cannot carry this: prose legitimately ends with an ellipsis
// (the audit's own human lines do), so "ends with …" cannot distinguish "budget cut
// this" from "the text is like that". WikiSkill (arXiv:2608.27454 Appendix C) caps
// every injected log at 15,000 characters and writes an explicit truncation marker.
//
// 2026-09-21: the marker also names the ELIDED count, and `clip` now keeps BOTH ends.
// The head-only rule was invisible here for two years because every fixture in this
// file sits far below every budget, so `clip` never fired; the assertions below are
// written against a fixture that is specifically growth-shaped (oldest first, newest
// last) because "which end survives" is the property that was actually broken.
{
  const short = 'y'.repeat(100);
  const long = `论证 ${'z'.repeat(400)}`;
  check('clip: text within the budget is returned byte-for-byte unchanged',
    clip(short, 140) === short);
  check('clip: a cut is announced, with the ORIGINAL length (not just "something was cut")',
    clip(long, 140).includes(`全文 ${long.length} 字符`), clip(long, 140).slice(0, 40));
  check('clip: the announcement also names HOW MUCH was elided',
    clip(long, 140).includes('省略 ') && clip(long, 140).includes('字符'),
    clip(long, 140).slice(0, 60));
  check('clip: the kept CONTENT stays within the budget (only the marker is added)',
    clip(long, 140).length - ` … ……［截断：省略 ${long.length - 140} 字符，全文 ${long.length} 字符，此处非全文，用 read/grep 取原文件］`.length <= 140,
    `${clip(long, 140).length} vs budget 140 + fixed marker`);
  check('clip: the ellipsis convention is preserved for existing readers',
    clip(long, 140).includes(' …'), clip(long, 140).slice(0, 60));

  // ── the property that was actually broken: NEITHER END may be the only survivor ──
  // A math vault is append-only, so the tail is the newest material; the head carries
  // the definitions everything else depends on. Keeping one end loses the other
  // silently, which is why these two assertions exist as a pair.
  {
    const headText = 'HEAD-最先写下的定义与约定。';
    const tailText = 'TAIL-最新追加的一条结论。';
    const grown = headText + '填充内容，用来说明来龙去脉。'.repeat(200) + tailText;
    const cut = clip(grown, 200);
    check('clip: the HEAD survives a cut (the definitions live there)',
      cut.includes(headText), cut.slice(0, 40));
    check('clip: the TAIL survives a cut too (append-only files put the newest there)',
      cut.includes(tailText), cut.slice(-40));

    // End to end on a real layer index: 40 appended lines against a budget of 800
    // used to keep `rec-1` and drop `rec-40` — the newest card vanished from the map.
    const idxRoot = mkdtempSync(join(tmpdir(), 'dsh-idx-'));
    mkdirSync(join(idxRoot, '.deepseek', 'memory', 'records'), { recursive: true });
    mkdirSync(join(idxRoot, '.deepseek', 'memory', 'templates'), { recursive: true });
    const recLines = Array.from({ length: 40 }, (_, i) => `- [rec-${i + 1}] 第${i + 1}张卡的索引行，带一点长度以撑过预算`);
    writeFileSync(join(idxRoot, '.deepseek', 'memory', 'records', 'index.md'),
      `# 记录索引\n\n${recLines.join('\n')}\n`, 'utf8');
    const tplLines = Array.from({ length: 40 }, (_, i) => `- [tpl-${i + 1}] 第${i + 1}个模板的索引行，带一点长度以撑过预算`);
    writeFileSync(join(idxRoot, '.deepseek', 'memory', 'templates', 'index.md'),
      `# 模板索引\n\n${tplLines.join('\n')}\n`, 'utf8');
    const idxSection = buildMemorySection(
      { vaultRoot: idxRoot, sessionsRoot: join(idxRoot, 'sessions'), maxHistoryEntries: 0, maxHistoryChars: 0, cacheTtlMs: 0 },
      null, null, undefined, ''
    );
    const recBlock = idxSection.slice(idxSection.indexOf('记忆记录摘要'), idxSection.indexOf('问题模板索引'));
    const tplBlock = idxSection.slice(idxSection.indexOf('问题模板索引'), idxSection.indexOf('近期事件时间线'));
    check('digest: the records index keeps the NEWEST lines within budget',
      recBlock.includes('rec-40') && !/\brec-1\]/.test(recBlock),
      JSON.stringify(recBlock.slice(-80)));
    check('digest: the templates index keeps the NEWEST lines within budget',
      tplBlock.includes('tpl-40') && !/\btpl-1\]/.test(tplBlock),
      JSON.stringify(tplBlock.slice(-80)));
    rmSync(idxRoot, { recursive: true, force: true });
  }

  // The notation layer used to be a hard-coded 800 outside BUDGET_TIERS, so the tier
  // dial silently did not cover it. It is part of the table now, and it must actually
  // be READ from the table — a constant that merely exists in the table proves nothing.
  {
    const tierKey = (tier) => BUDGET_TIERS[tier].notation;
    check('budget: the notation layer is covered by the tier table',
      Number.isFinite(tierKey('compact')) && Number.isFinite(tierKey('standard')) && Number.isFinite(tierKey('rich')),
      JSON.stringify({ compact: tierKey('compact'), standard: tierKey('standard'), rich: tierKey('rich') }));
    const noteRoot = mkdtempSync(join(tmpdir(), 'dsh-note-'));
    mkdirSync(join(noteRoot, '.deepseek', 'memory'), { recursive: true });
    // A notation ledger far past every tier's notation budget: the marker must appear
    // under all three, and the smallest budget must inject the least.
    writeFileSync(join(noteRoot, '.deepseek', 'memory', 'notation.md'),
      '# 记号体系\n\n' + '| $W_p$ | Wasserstein 距离，用来测量测度之间的距离 |\n'.repeat(200), 'utf8');
    const noteSection = (tier) => {
      const s = buildMemorySection(
        { vaultRoot: noteRoot, sessionsRoot: join(noteRoot, 'sessions'), maxHistoryEntries: 0, maxHistoryChars: 0, cacheTtlMs: 0, budgets: BUDGET_TIERS[tier] },
        null, null, undefined, ''
      );
      return s.slice(s.indexOf('记号体系'), s.indexOf('研究主题索引'));
    };
    const compactNote = noteSection('compact');
    const richNote = noteSection('rich');
    check('budget: notation really is sized by the tier, not by a constant',
      compactNote.length < richNote.length,
      JSON.stringify({ compact: compactNote.length, rich: richNote.length }));
    check('budget: an over-budget notation ledger announces its truncation',
      compactNote.includes('截断：省略 ') && richNote.includes('截断：省略 '),
      JSON.stringify({ compact: compactNote.slice(-60) }));
    rmSync(noteRoot, { recursive: true, force: true });
  }

  // End to end: a card body larger than the injected tier budget must carry the
  // marker in the assembled memory section — a rejected budget silently pretending
  // to be the whole document is the failure this guards.
  const clipRoot = mkdtempSync(join(tmpdir(), 'dsh-clip-'));
  mkdirSync(join(clipRoot, '.deepseek', 'memory', 'topics'), { recursive: true });
  writeFileSync(join(clipRoot, '.deepseek', 'memory', 'topics', 'index.md'),
    `# 主题索引\n\n${'主题正文 '.repeat(1200)}\n`, 'utf8');
  const section = buildMemorySection({ vaultRoot: clipRoot, sessionsRoot: join(clipRoot, 'sessions') }, null, null, undefined, undefined);
  check('clip: the assembled memory section announces that a layer was truncated',
    section.includes('截断：省略 '), section.slice(0, 120));
  rmSync(clipRoot, { recursive: true, force: true });
}

// ── destructive writes: the vault is the only copy ───────────────────────────
// WikiSkill (arXiv:2608.27454) keeps a checkpoint and stages replacements so a
// rejected or interrupted update cannot destroy previously accepted work. This is the
// single-file version of that idea, and the property that matters is observable: after
// ANY outcome the previous content is still on disk.
{
  const wRoot = mkdtempSync(join(tmpdir(), 'dsh-atomic-'));
  const target = join(wRoot, 'card.md');
  writeFileSync(target, 'ORIGINAL\n', 'utf8');

  const ok = writeFileAtomic(target, 'UPDATED\n');
  check('atomic write: a successful replace lands, and the previous content is kept as .bak',
    ok.ok === true && readFileSync(target, 'utf8') === 'UPDATED\n'
    && readFileSync(`${target}.bak`, 'utf8') === 'ORIGINAL\n',
    JSON.stringify({ ok: ok.ok, body: readFileSync(target, 'utf8') }));

  // Force the temp write to fail by occupying its path with a DIRECTORY. The write
  // must then leave the current file exactly as it was and report the failure —
  // "degraded, not silent" rather than a half-written card.
  writeFileSync(target, 'SECOND\n', 'utf8');
  mkdirSync(`${target}.tmp`, { recursive: true });
  // NOTE the local name: this once shadowed the suite's `failed` counter at module
  // scope, so the summary line threw `ReferenceError: failed is not defined` AFTER
  // every assertion had passed — i.e. a green suite reported as a crash. Keep it
  // distinct from the counter.
  const failedWrite = writeFileAtomic(target, 'THIRD\n');
  check('atomic write: a failed write leaves the original untouched and reports why',
    failedWrite.ok === false && typeof failedWrite.reason === 'string' && failedWrite.reason !== ''
    && readFileSync(target, 'utf8') === 'SECOND\n',
    JSON.stringify({ ok: failedWrite.ok, reason: failedWrite.reason, body: readFileSync(target, 'utf8') }));
  check('atomic write: a foreign object at the temp path is not deleted (only our own temp is cleaned up)',
    existsSync(`${target}.tmp`) && statSync(`${target}.tmp`).isDirectory(),
    'the occupied directory belongs to the caller');

  // The archive path must not be able to report success it did not have: a failure
  // has to reach `warnings`/`status`, because "自动归档 3 张" is a CLAIM.
  const archiveRoot = mkdtempSync(join(tmpdir(), 'dsh-atomic-archive-'));
  mkdirSync(join(archiveRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  writeFileSync(join(archiveRoot, '.deepseek', 'memory', 'records', 'stale.md'), card([
    '---', 'title: 陈旧卡', 'type: fact', 'status: active', 'updated: 2020-01-01',
    'hook:', '  uses: 0', '---', '', '# 陈旧卡'
  ]));
  // Make the index rewrite impossible by occupying its temp path.
  mkdirSync(join(archiveRoot, '.deepseek', 'memory', 'records', 'index.md.tmp'), { recursive: true });
  writeFileSync(join(archiveRoot, '.deepseek', 'memory', 'records', 'index.md'), '# 索引\n\n- [[stale|?]]\n', 'utf8');
  const archiveAudit = buildAuditReport(archiveRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false, autoArchive: true });
  check('archive: an index rewrite that cannot land is reported as degraded, not as success',
    archiveAudit.status === 'degraded'
    && archiveAudit.postconditions.archiveFailures.length === 1
    && archiveAudit.warnings.some((w) => w.includes('自动归档')),
    JSON.stringify({ status: archiveAudit.status, failures: archiveAudit.postconditions.archiveFailures }));
  check('archive: the card itself still moved (the failure is reported, not silently rolled forward)',
    existsSync(join(archiveRoot, '.deepseek', 'archive', 'records', 'stale.md')),
    JSON.stringify(archiveAudit.archived));
  rmSync(wRoot, { recursive: true, force: true });
  rmSync(archiveRoot, { recursive: true, force: true });
}

// ── size ceilings: "原子化，不要写小作文" needs a number to be checkable ────────
// WikiSkill (arXiv:2608.27454 Appendix E.2) caps pattern pages at 10–30 lines. Our
// advice had no number, so it could not be checked; the corpus that fixed the numbers
// is the seed vault (records bodies 7–8 lines, strategy cards 2–6, moves ≤ 3), so the
// ceilings are set to flag hoarding, not normal writing.
{
  const sizeRoot = mkdtempSync(join(tmpdir(), 'dsh-size-'));
  mkdirSync(join(sizeRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  mkdirSync(join(sizeRoot, '.deepseek', 'strategy'), { recursive: true });
  const longBody = Array.from({ length: 25 }, (_, i) => `正文第 ${i + 1} 行`).join('\n');
  writeFileSync(join(sizeRoot, '.deepseek', 'memory', 'records', 'fat.md'), card([
    '---', 'title: 过长卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', '---', '', longBody
  ]));
  const slimBody = Array.from({ length: 8 }, (_, i) => `正文第 ${i + 1} 行`).join('\n');
  writeFileSync(join(sizeRoot, '.deepseek', 'memory', 'records', 'slim.md'), card([
    '---', 'title: 正常卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', '---', '', slimBody
  ]));
  const manyMoves = Array.from({ length: 6 }, (_, i) => `  - move: 方法${i + 1}\n    retrieve: [theorem]`).join('\n');
  writeFileSync(join(sizeRoot, '.deepseek', 'strategy', 'many-moves.md'), card([
    '---', 'title: move 过多的策略卡', 'type: strategy', 'status: candidate',
    'difficulty: definition-level-proof', 'provenance: agent', 'source: "[[2026-01-01-ep]]"',
    'verified: single-source', 'strategies:', manyMoves, '---', '', '# 六招'
  ]));
  writeFileSync(join(sizeRoot, '.deepseek', 'strategy', 'few-moves.md'), card([
    '---', 'title: 正常策略卡', 'type: strategy', 'status: candidate',
    'difficulty: definition-level-proof', 'provenance: agent', 'source: "[[2026-01-01-ep]]"',
    'verified: single-source', 'strategies:', '  - move: 等价刻画\n    retrieve: [theorem]', '---', '', '# 一招'
  ]));
  const sizeReport = buildAuditReport(sizeRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('size: a card body over the ceiling is reported, with its line count',
    sizeReport.structural.tooLong === 1 && sizeReport.sections.tooLong[0]?.rel === '.deepseek/memory/records/fat.md'
    && sizeReport.sections.tooLong[0]?.lines === 25,
    JSON.stringify(sizeReport.structural));
  check('size: a normal card is not flagged (the ceiling does not cry wolf)',
    !sizeReport.sections.tooLong.some((card) => card.rel.endsWith('slim.md')));
  check('size: a strategy card with too many moves is reported separately from body length',
    sizeReport.structural.tooManyMoves === 1
    && sizeReport.sections.tooManyMoves[0]?.rel === '.deepseek/strategy/many-moves.md'
    && sizeReport.sections.tooManyMoves[0]?.moves === 6,
    JSON.stringify({ moves: sizeReport.sections.tooManyMoves, structural: sizeReport.structural, body: stripFrontmatter(readFileSync(join(sizeRoot, '.deepseek', 'strategy', 'many-moves.md'), 'utf8')).slice(0, 200) }));
  check('size: the checklist says what to DO about it (split), not just that it is long',
    sizeReport.report.includes('卡片过长') && sizeReport.report.includes('move 过多')
    && sizeReport.report.includes('拆'), sizeReport.report.slice(0, 300));
  rmSync(sizeRoot, { recursive: true, force: true });
}

// ── note scope: `theorems/index.md` vs the notes it points at (2026-09-18) ───
// The card audit covers records/templates/strategy. The user's own notes and the
// theorem index were covered by NOTHING, which is backwards: that is where the
// claims nobody verifies live. The real instance driving this check:
// `theorems/index.md` labelled Cramér–Rao 已证 while its carrier note said "written
// by AI from a dictated outline, not my draft" and carried a "do not treat as
// proved" marker in the body. In-note honesty did not stop the index from being
// trusted downstream.
{
  const noteRoot = mkdtempSync(join(tmpdir(), 'dsh-note-claims-'));
  mkdirSync(join(noteRoot, '.deepseek', 'memory', 'theorems'), { recursive: true });
  mkdirSync(join(noteRoot, '笔记', '概率'), { recursive: true });
  const theoremIndex = [
    '# 定理索引',
    '',
    '- 好集原理 · 领域:测度论 · 关键词:最小封闭类 · 状态:引用(技巧) · 讨论载体:[[笔记/概率/好集原理]]',
    '- Cramér–Rao 不等式 · 领域:数理统计 · 关键词:Fisher信息 · 状态:已证(矩阵序版) · 讨论载体:[[笔记/概率/统计随笔]]',
    '- π-λ 定理 · 领域:测度论 · 状态:已证 · 讨论载体:[[笔记/概率/好集原理]]',
    '- 幽灵定理 · 领域:分析学 · 状态:已证 · 讨论载体:[[笔记/分析/不存在]]'
  ].join('\n');
  writeFileSync(join(noteRoot, '.deepseek', 'memory', 'theorems', 'index.md'), theoremIndex);
  // The carrier that declines to vouch for itself, exactly like the real one.
  writeFileSync(join(noteRoot, '笔记', '概率', '统计随笔.md'), [
    '# 高等数理统计随笔',
    '',
    '> 本篇由 AI 依口述骨架撰写，不是我的原稿。',
    '',
    '第三步的严格化是本篇最不可靠的一处（`<!-- AI 补全：待核对 -->`），请勿当作已证。',
    '',
    Array.from({ length: 40 }, (_, i) => `正文第 ${i + 1} 行，用来把它撑过存根长度下限。`).join('\n')
  ].join('\n'));
  // A carrier that is honest AND complete: must NOT be flagged.
  writeFileSync(join(noteRoot, '笔记', '概率', '好集原理.md'), [
    '# 好集原理', '',
    Array.from({ length: 40 }, (_, i) => `正文第 ${i + 1} 行，完整的证明与例子。`).join('\n')
  ].join('\n'));

  const scan = scanNoteClaims(noteRoot);
  check('note claims: an index line saying 已证 whose carrier declines to vouch is reported',
    scan.contradictions.length === 1 && scan.contradictions[0].name.includes('Cramér')
    && scan.contradictions[0].carrier === '笔记/概率/统计随笔.md',
    JSON.stringify(scan.contradictions));
  check('note claims: the reason names the marker found in the carrier, not just "suspicious"',
    /待核对/.test(scan.contradictions[0]?.reason ?? ''), scan.contradictions[0]?.reason ?? '');
  check('note claims: an honest, complete carrier is NOT flagged (the check does not cry wolf)',
    !scan.contradictions.some((item) => item.carrier.includes('好集原理')),
    JSON.stringify(scan.contradictions.map((item) => item.carrier)));
  check('note claims: `状态:引用` is not treated as a claim of proof (no false positive)',
    scan.total === 4 && scan.contradictions.length === 1,
    JSON.stringify({ total: scan.total, contradictions: scan.contradictions.length }));
  check('note claims: an index line pointing at a missing note is reported separately',
    scan.unresolved.length === 1 && scan.unresolved[0].target === '笔记/分析/不存在',
    JSON.stringify(scan.unresolved));

  // The second trigger: the carrier exists but is a stub. Kept as its own fixture
  // because the taxonomy study showed a length filter CAN be wrong (a 2,059-char note
  // with a full proof was once misjudged as a stub) — so the wording stays a
  // suspicion ("疑似存根"), and the check must fire on a genuinely tiny carrier.
  mkdirSync(join(noteRoot, '笔记', '分析'), { recursive: true });
  writeFileSync(join(noteRoot, '笔记', '分析', '存根.md'), '# 存根\n');
  mkdirSync(join(noteRoot, '.deepseek', 'memory', 'theorems'), { recursive: true });
  writeFileSync(join(noteRoot, '.deepseek', 'memory', 'theorems', 'index.md'), theoremIndex + '\n- 空壳定理 · 领域:分析学 · 状态:已证 · 讨论载体:[[笔记/分析/存根]]');
  const stubScan = scanNoteClaims(noteRoot);
  check('note claims: a 已证 line whose carrier is a stub is reported, as a SUSPICION',
    stubScan.contradictions.some((item) => item.carrier === '笔记/分析/存根.md' && /疑似存根/.test(item.reason)),
    JSON.stringify(stubScan.contradictions.map((i) => i.reason)));
  writeFileSync(join(noteRoot, '.deepseek', 'memory', 'theorems', 'index.md'), theoremIndex);

  // Reach the report too: a finding nobody reads is not a finding.
  const noteReport = buildAuditReport(noteRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('note claims: the finding reaches the HUMAN summary too (not only the model checklist)',
    noteReport.sections.noteClaims.length === 1 && noteReport.counts.noteClaims === 1
    && noteReport.human.includes('定理索引') && noteReport.human.includes('Cramér'),
    JSON.stringify({ section: noteReport.sections.noteClaims.length, human: noteReport.human.slice(0, 160) }));
  check('note claims: the finding reaches the model checklist with an action',
    noteReport.report.includes('定理索引与载体矛盾') && noteReport.report.includes('定理索引指向不存在的笔记'),
    noteReport.report.slice(0, 200));
  check('note claims: it counts as something needing a decision',
    noteReport.decisions.noteClaimCards === 2 && noteReport.decisions.total >= 2,
    JSON.stringify(noteReport.decisions));

  // A vault with no theorem index must not error or manufacture findings.
  const bareRoot = mkdtempSync(join(tmpdir(), 'dsh-note-bare-'));
  const bare = scanNoteClaims(bareRoot);
  check('note claims: no theorem index ⇒ empty result, not a throw',
    bare.indexPresent === false && bare.contradictions.length === 0 && bare.unresolved.length === 0,
    JSON.stringify(bare));
  rmSync(noteRoot, { recursive: true, force: true });
  rmSync(bareRoot, { recursive: true, force: true });
}

// ── corroboration upgrade: `cross-referenced` is decided by the plugin (2026-09-18)
// `cross-referenced` means "somewhere else in this vault names the same pattern or
// technique" — a fact about files. Requiring a user click for it made every card
// start at single-source and stay there, so the "single-source for 60+ days" list
// reported the same cards forever. The plugin may fill in THIS grade only;
// `user-confirmed` still needs the user.
{
  const corrRoot = mkdtempSync(join(tmpdir(), 'dsh-corroborate-'));
  mkdirSync(join(corrRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  mkdirSync(join(corrRoot, '笔记'), { recursive: true });
  const cardPath = join(corrRoot, '.deepseek', 'memory', 'records', 'corroborated.md');
  const lonelyPath = join(corrRoot, '.deepseek', 'memory', 'records', 'lonely.md');
  writeFileSync(cardPath, card([
    '---', 'title: 有互证的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', 'related: "[[笔记/子列方法]]"',
    'hook:', '  operator: probability', '  pattern: subsequence_argument',
    '  techniques:', '    - borel-cantelli', '  verified: single-source', '---', '', '# 内容'
  ]));
  writeFileSync(lonelyPath, card([
    '---', 'title: 无互证的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', 'hook:', '  operator: analysis',
    '  pattern: some_unique_pattern_nobody_else_names', '  verified: single-source', '---', '', '# 内容'
  ]));
  // The corroborating note NAMES the pattern.
  writeFileSync(join(corrRoot, '笔记', '子列方法.md'), '# 子列方法\n\n这里的 subsequence_argument 模式可以这样用。\n');
  // A README that documents an EXAMPLE hook must not corroborate anything: it is
  // scaffold, not evidence. Linked from the lonely card so the exclusion is exercised.
  writeFileSync(join(corrRoot, '.deepseek', 'memory', 'records', '_README.md'),
    'hook:\n  pattern: some_unique_pattern_nobody_else_names\n');

  const first = buildAuditReport(corrRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const after = readFileSync(cardPath, 'utf8');
  check('corroboration: a linked document naming the same pattern raises the level to cross-referenced',
    /verified:\s*cross-referenced/.test(after), after.split('\n').slice(0, 20).join(' | '));
  check('corroboration: the witness is written in the same edit (no level without provenance)',
    /verified_by:\s*corroboration/.test(after), after.split('\n').slice(0, 20).join(' | '));
  check('corroboration: the report says which document corroborated it',
    first.sections.corroborated.length === 1 && first.sections.corroborated[0].via === '笔记/子列方法.md'
    && first.counts.corroborated === 1,
    JSON.stringify(first.sections.corroborated));
  check('corroboration: a card nothing else names is left alone (no promotion on a shared topic)',
    /verified:\s*single-source/.test(readFileSync(lonelyPath, 'utf8'))
    && !first.sections.corroborated.some((item) => item.rel.endsWith('lonely.md')),
    readFileSync(lonelyPath, 'utf8').split('\n').slice(0, 14).join(' | '));
  check('corroboration: a layer README is not evidence (its example hook corroborates nothing)',
    /verified:\s*single-source/.test(readFileSync(lonelyPath, 'utf8')),
    'README documents pattern: some_unique_pattern_nobody_else_names');
  // Two agent-written cards agreeing must NOT mint a `cross-referenced` grade: that is
  // the "it gets more wrong as it accumulates" failure. Evidence has to be the user's
  // own note.
  {
    const twoCardsRoot = mkdtempSync(join(tmpdir(), 'dsh-corr-cards-'));
    mkdirSync(join(twoCardsRoot, '.deepseek', 'memory', 'records'), { recursive: true });
    writeFileSync(join(twoCardsRoot, '.deepseek', 'memory', 'records', 'peer.md'), card([
      '---', 'title: 另一张卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
      'hook:', '  pattern: shared_guess_pattern', '  verified: single-source', '---', '',
      '# 我也这么猜 shared_guess_pattern'
    ]));
    writeFileSync(join(twoCardsRoot, '.deepseek', 'memory', 'records', 'subject.md'), card([
      '---', 'title: 待互证的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
      'related: "[[peer]]"', 'hook:', '  pattern: shared_guess_pattern',
      '  verified: single-source', '---', '', '# 内容'
    ]));
    const peerReport = buildAuditReport(twoCardsRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
    check('corroboration: another agent-written CARD cannot vouch for a card (two guesses ≠ evidence)',
      peerReport.sections.corroborated.length === 0
      && /verified:\s*single-source/.test(readFileSync(join(twoCardsRoot, '.deepseek', 'memory', 'records', 'subject.md'), 'utf8')),
      JSON.stringify(peerReport.sections.corroborated));
    rmSync(twoCardsRoot, { recursive: true, force: true });
  }
  check('corroboration: the upgrade is reported to the user, not applied silently',
    first.human.includes('与他处互证') && first.report.includes('cross-referenced'),
    first.human.slice(0, 200));

  // Idempotency: the second daily pass must see `cross-referenced` already and do
  // nothing — otherwise every audit would rewrite the same card forever, and the
  // stats-sync postcondition (which compares declared vs merged) would keep failing.
  const beforeSecond = readFileSync(cardPath, 'utf8');
  const second = buildAuditReport(corrRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('corroboration: a second pass is a no-op (no repeated rewrite)',
    readFileSync(cardPath, 'utf8') === beforeSecond && second.sections.corroborated.length === 0,
    JSON.stringify(second.sections.corroborated));
  check('corroboration: an already cross-referenced card is not reported as needing corroboration',
    !second.sections.unverified.some((card) => card.rel.endsWith('corroborated.md')),
    JSON.stringify(second.sections.unverified.map((c) => c.rel)));
  rmSync(corrRoot, { recursive: true, force: true });
}

// ── corroboration INDEPENDENCE (C8/N4, 2026-10-01) ──────────────────────────
// A document that names the same pattern but shares an upstream with the card is the
// same source restated, not a second witness (Louck L-c "manufactured corroboration";
// Dash Salience "repeated ⇒ read as important"). It must be REPORTED and must NOT raise
// the level. The repo had already refused "another card agreeing" for exactly this
// reason; this closes the remaining path (a note derived from the same episode).
{
  const sharedRoot = mkdtempSync(join(tmpdir(), 'dsh-corr-shared-'));
  mkdirSync(join(sharedRoot, '.deepseek', 'memory', 'records'), { recursive: true });
  mkdirSync(join(sharedRoot, '笔记'), { recursive: true });
  mkdirSync(join(sharedRoot, '.deepseek', 'memory', 'episodes'), { recursive: true });
  // The card stands on one episode.
  const sameSourcePath = join(sharedRoot, '.deepseek', 'memory', 'records', 'same-source.md');
  writeFileSync(sameSourcePath, card([
    '---', 'title: 同源复述', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', 'related: "[[笔记/同源笔记]]"',
    'hook:', '  operator: probability', '  pattern: shared_upstream_pattern',
    '  verified: single-source', '---', '', '# 内容'
  ]));
  // The corroborating NOTE stands on the SAME episode.
  writeFileSync(join(sharedRoot, '笔记', '同源笔记.md'),
    '---\nsource: "[[2026-01-01-ep]]"\n---\n\n这里的 shared_upstream_pattern 模式可以这样用。\n');
  // Control: a note on a DIFFERENT episode must still corroborate the same card.
  const independentPath = join(sharedRoot, '.deepseek', 'memory', 'records', 'independent.md');
  writeFileSync(independentPath, card([
    '---', 'title: 独立来源', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'source: "[[2026-01-01-ep]]"', 'related: "[[笔记/独立笔记]]"',
    'hook:', '  operator: probability', '  pattern: independent_witness_pattern',
    '  verified: single-source', '---', '', '# 内容'
  ]));
  writeFileSync(join(sharedRoot, '笔记', '独立笔记.md'),
    '---\nsource: "[[2026-02-02-ep]]"\n---\n\n这里的 independent_witness_pattern 模式可以这样用。\n');

  const sharedReport = buildAuditReport(sharedRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const sameSourceText = readFileSync(sameSourcePath, 'utf8');
  check('C8: a document sharing an upstream does NOT raise the level (same source restated ≠ second witness)',
    /verified:\s*single-source/.test(sameSourceText)
    && !sharedReport.sections.corroborated.some((item) => item.rel.endsWith('same-source.md')),
    sameSourceText.split('\n').slice(0, 12).join(' | '));
  check('C8: the refused match is REPORTED as related repetition, with the shared source named',
    sharedReport.sections.corroborationRepetitions.length === 1
    && sharedReport.sections.corroborationRepetitions[0].rel.endsWith('same-source.md')
    && sharedReport.sections.corroborationRepetitions[0].sharedWith.includes('2026-01-01-ep')
    && sharedReport.counts.corroborationRepetitions === 1
    && sharedReport.report.includes('相关重复'),
    JSON.stringify(sharedReport.sections.corroborationRepetitions));
  check('C8: the user is told why a match did not count (a hidden refusal is indistinguishable from a bug)',
    sharedReport.human.includes('没有算作'),
    sharedReport.human.slice(0, 400));
  check('C8: a document on a DIFFERENT upstream still corroborates (the rule narrows independence, not promotion)',
    /verified:\s*cross-referenced/.test(readFileSync(independentPath, 'utf8'))
    && sharedReport.sections.corroborated.some((item) => item.rel.endsWith('independent.md')),
    readFileSync(independentPath, 'utf8').split('\n').slice(0, 12).join(' | '));
  // Idempotency for the refused card: every daily pass re-derives the same match, so the
  // repetition list must not turn into a second "new finding every day" surface.
  const sharedAgain = buildAuditReport(sharedRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('C8: the refusal is stable across passes (the card was never rewritten)',
    readFileSync(sameSourcePath, 'utf8') === sameSourceText
    && sharedAgain.sections.corroborationRepetitions.length === 1,
    JSON.stringify(sharedAgain.sections.corroborationRepetitions));
  rmSync(sharedRoot, { recursive: true, force: true });
}

// ── card ORIGIN (C7/N1, 2026-10-01) ─────────────────────────────────────────
// WHO wrote a card, bound by the host, kept separate from HOW WELL it is verified. The
// host writes it (the model must not), and it never overwrites a value the user typed.
// "origin: user" is reported rather than believed: this vault is plain editable markdown
// with no authenticated channel, so "the user said this" cannot be established — only the
// user can confirm it (the same asymmetry `verified: user-confirmed` already has).
{
  const originRoot = mkdtempSync(join(tmpdir(), 'dsh-origin-'));
  const originRecords = join(originRoot, '.deepseek', 'memory', 'records');
  mkdirSync(originRecords, { recursive: true });
  mkdirSync(join(originRoot, '.deepseek', 'memory', 'templates'), { recursive: true });
  const freshPath = join(originRecords, 'fresh.md');
  const claimedPath = join(originRecords, 'claimed.md');
  const pretypedPath = join(originRoot, '.deepseek', 'memory', 'templates', 'pretyped.md');
  writeFileSync(freshPath, card([
    '---', 'title: 宿主标注的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'hook:', '  pattern: origin_probe_pattern', '  verified: single-source', '---', '', '# 内容'
  ]));
  writeFileSync(claimedPath, card([
    '---', 'title: 声称是用户说的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'origin: user', 'hook:', '  pattern: origin_claim_pattern',
    '  verified: single-source', '---', '', '# 内容'
  ]));
  writeFileSync(pretypedPath, card([
    '---', 'title: 已手写 agent 的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'origin: agent', 'hook:', '  pattern: origin_pretyped_pattern',
    '  verified: single-source', '---', '', '# 内容'
  ]));

  const originReport = buildAuditReport(originRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const freshText = readFileSync(freshPath, 'utf8');
  const claimedText = readFileSync(claimedPath, 'utf8');
  const pretypedText = readFileSync(pretypedPath, 'utf8');
  check('C7: the host labels a card the protocol reserves for the agent as origin: agent',
    /^origin:\s*agent$/m.test(freshText) && originReport.sections.originUnknown.length === 0,
    freshText.split('\n').slice(0, 12).join(' | '));
  check('C7: the label is only written once (a second pass is a no-op, not a rewrite)',
    (() => {
      const ledgerBefore = readFileSync(join(originRoot, '.deepseek', 'cache', 'card-origin.jsonl'), 'utf8');
      const secondOrigin = buildAuditReport(originRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
      // The ledger is a CREDENTIAL, so its stability is the property under test: rewriting
      // it every pass would keep moving `updated` and destroy the one fact it exists to
      // hold ("did this card change since the host first saw it?"). Asserting only the CARD
      // was not rewritten let a "write every pass" mutation pass — the ledger churn was
      // invisible until this line existed.
      const ledgerAfter = readFileSync(join(originRoot, '.deepseek', 'cache', 'card-origin.jsonl'), 'utf8');
      return readFileSync(freshPath, 'utf8') === freshText && secondOrigin.status === 'ok'
        && secondOrigin.sections.originUnknown.length === 0 && ledgerAfter === ledgerBefore;
    })(),
    readFileSync(join(originRoot, '.deepseek', 'cache', 'card-origin.jsonl'), 'utf8'));
  check('C7: the ledger records the host-first-sight fact, not a guess from the card text',
    (() => {
      const rows = readFileSync(join(originRoot, '.deepseek', 'cache', 'card-origin.jsonl'), 'utf8')
        .split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line));
      const row = rows.find((entry) => String(entry.rel).endsWith('fresh.md'));
      // Only AUTHORIZED origins are recorded: the card claiming `user` and any card the
      // host could not place get no row (a ledger row is the host vouching for a value).
      return row !== undefined && row.origin === 'agent' && row.evidence === 'memory-layer-path'
        && /^\d{4}-\d{2}-\d{2}$/.test(String(row.firstSeen))
        && !Object.prototype.hasOwnProperty.call(row, 'text')
        && rows.length === 2;
    })(),
    readFileSync(join(originRoot, '.deepseek', 'cache', 'card-origin.jsonl'), 'utf8'));
  check('C7: a card claiming the user as its source is NOT overwritten, and is REPORTED',
    /^origin:\s*user$/m.test(claimedText)
    && originReport.counts.originUnauthorized === 1
    && originReport.report.includes('来源声明越权')
    && originReport.human.includes('无法证实'),
    JSON.stringify({ structural: originReport.structural, human: originReport.human.slice(0, 300) }));
  check('C7: a hand-typed origin the host can observe is left byte-identical (never rewritten)',
    /^origin:\s*agent$/m.test(pretypedText)
    && pretypedText.split('origin: agent').length - 1 === 1
    && originReport.counts.originUnauthorized === 1,
    pretypedText.split('\n').slice(0, 12).join(' | '));
  check('C7: every card reference carries origin, so a reader can never mistake it for the user\'s words',
    originReport.sections.unverified.every((entry) => typeof entry.origin === 'string')
    && originReport.structural.originUnknown === 0,
    JSON.stringify(originReport.sections.unverified));
  // The switch has to be reachable from config, not only from a test (trap 80: a
  // documented promise with no execution point). The fixture card lives OUTSIDE every
  // layer the host can place, so this also pins the fail-closed direction: an unplaceable
  // card is reported as 来源未知, never stamped as the user's.
  const originOffRoot = mkdtempSync(join(tmpdir(), 'dsh-origin-off-'));
  mkdirSync(join(originOffRoot, '随笔'), { recursive: true });
  const offPath = join(originOffRoot, '随笔', 'off.md');
  writeFileSync(offPath, card([
    '---', 'title: 不在记忆层里的卡', 'type: fact', 'status: active', 'updated: 2026-01-01',
    'hook:', '  pattern: origin_off_pattern', '  verified: single-source', '---', '', '# 内容'
  ]));
  const offReport = buildAuditReport(originOffRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false, maintainOrigin: false });
  check('C7: maintainOrigin:false writes nothing into the card and no ledger',
    !/^origin:/m.test(readFileSync(offPath, 'utf8'))
    && !existsSync(join(originOffRoot, '.deepseek', 'cache', 'card-origin.jsonl')),
    readFileSync(offPath, 'utf8').split('\n').slice(0, 10).join(' | '));
  // The path rule is what makes "未知" unreachable for audited cards, and that is the
  // fail-closed direction stated as a property: every layer `AUDIT_CARD_DIRS` scans is
  // reserved for the agent, so the host never has to guess between user and agent — it
  // only ever declines to certify "the user said this". A mutation that dropped the path
  // rule would turn this into a pile of 来源未知 instead of the agent label.
  check('C7: a card inside a scanned memory layer is attributable by path (not 未知)',
    offReport.counts.originUnknown === 0 && offReport.structural.originUnknown === 0
    && offReport.human.length > 0,
    JSON.stringify({ counts: offReport.counts, structural: offReport.structural }));
  rmSync(originRoot, { recursive: true, force: true });
  rmSync(originOffRoot, { recursive: true, force: true });
}

// ── methodology that hardened into the RECORD layer (2026-09-18) ─────────────
// The protocol gives one kind of content two homes: general methodology goes to
// `inbox/` (injected as 待打磨) or, as "提取到的证明模式", to `records/` as an artifact
// (injected as settled). Both are legal, so nothing caught the difference. The user's
// worry is exactly this: an agent's own gloss, possibly slightly off, hardening into
// "fact" and being reused from there.
{
  const mroot = mkdtempSync(join(tmpdir(), 'dsh-methodology-'));
  mkdirSync(join(mroot, '.deepseek', 'memory', 'records'), { recursive: true });
  mkdirSync(join(mroot, '笔记'), { recursive: true });
  // `front` = frontmatter fields (AFTER the opening `---`); `body` = the card's prose.
  // An earlier version of this helper put the prose INSIDE the frontmatter and left the
  // body empty, so the "concrete artifact" fixture was itself a formula-less card and
  // the negative assertion failed for the wrong reason.
  const record = (front, body) => card(['---', ...front, '---', '', body]);
  // ① general methodological talk, bound to nothing, no formula → must be reported.
  writeFileSync(join(mroot, '.deepseek', 'memory', 'records', 'loose.md'), record([
    'type: artifact', 'status: active', 'updated: 2026-01-01',
    'title: 一条通用梳理', 'hook:', '  pattern: general_gloss', '  verified: single-source',
    'source: "[[2026-01-01-ep]]"'
  ], '# 遇到这类问题可以先看结构再选工具'));
  // ② same kind of card, but CONCRETE (has a formula) → not reported.
  writeFileSync(join(mroot, '.deepseek', 'memory', 'records', 'concrete.md'), record([
    'type: artifact', 'status: active', 'updated: 2026-01-01',
    'title: 带公式的产物', 'hook:', '  pattern: concrete_one', '  verified: single-source',
    'source: "[[2026-01-01-ep]]"'
  ], '# 反例：$f_n(x)=nx$ 在 $[0,1]$ 上不一致收敛'));
  // ③ bound to a USER NOTE → not reported (it belongs to a problem).
  mkdirSync(join(mroot, '笔记', '分析'), { recursive: true });
  writeFileSync(join(mroot, '笔记', '分析', '某题.md'), '# 某题\n');
  writeFileSync(join(mroot, '.deepseek', 'memory', 'records', 'bound.md'), record([
    'type: artifact', 'status: active', 'updated: 2026-01-01',
    'title: 与某题绑定的产物', 'related: "[[笔记/分析/某题]]"', 'hook:',
    '  pattern: bound_one', '  verified: single-source', 'source: "[[2026-01-01-ep]]"'
  ], '# 这道题的分解计划'));
  // ④ a `fact` record with no formula → NOT reported: this check is about the
  // artifact/methodology route only, and observations are legitimately prose.
  writeFileSync(join(mroot, '.deepseek', 'memory', 'records', 'observation.md'), card([
    '---', 'type: fact', 'status: active', 'updated: 2026-01-01', 'title: 一条观察',
    'hook:', '  pattern: observation_one', '  verified: single-source',
    'source: "[[2026-01-01-ep]]"', '---', '', '# 用户说他在读 Tao 的实分析第三章'
  ]));
  const mreport = buildAuditReport(mroot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const flagged = mreport.sections.methodologyInRecords.map((item) => item.rel);
  // Assert per FIXTURE, not on the total: the shared audit fixtures above legitimately
  // contain methodology-shaped artifacts too, so "exactly one finding" would be
  // asserting a property of the whole test file rather than of this check.
  check('methodology: general methodology in the RECORD layer is reported',
    flagged.some((rel) => rel.endsWith('loose.md')),
    JSON.stringify(flagged));
  check('methodology: a concrete artifact (has a formula) is NOT reported',
    !flagged.some((rel) => rel.includes('concrete.md')),
    JSON.stringify(flagged) + ' | concrete body: ' + JSON.stringify(stripFrontmatter(readFileSync(join(mroot, '.deepseek', 'memory', 'records', 'concrete.md'), 'utf8'))));
  check('methodology: an artifact bound to a user note is NOT reported',
    !flagged.some((rel) => rel.includes('bound.md')), JSON.stringify(flagged));
  check('methodology: a prose `fact` observation is NOT reported (the check knows its scope)',
    !flagged.some((rel) => rel.includes('observation.md')), JSON.stringify(flagged));
  // The reason must say WHY, so a reader can disagree with the classification.
  check('methodology: the finding carries its reason (not an opaque flag)',
    mreport.sections.methodologyInRecords.every((item) => item.reason.includes('笔记') && item.reason.includes('公式')),
    JSON.stringify(mreport.sections.methodologyInRecords.map((item) => item.reason)));
  check('methodology: the finding is explained with the fix, not just listed',
    mreport.report.includes('落在了记录层') && mreport.report.includes('移进'),
    mreport.report.slice(0, 160));
  check('methodology: the user-facing summary says it too',
    mreport.human.includes('一般性梳理') && mreport.counts.methodologyInRecords === flagged.length,
    JSON.stringify(mreport.counts.methodologyInRecords));
  rmSync(mroot, { recursive: true, force: true });
}

// ── mixed-authority notes: AI-written passages must be VISIBLE (N-a, 2026-10-01) ──
// The user's worry: an AI completion inside one of THEIR notes is dirty memory too, and
// the file-level `origin` (memory cards) cannot describe per-paragraph authorship. The
// protocol already required the marker (`<!-- AI 补全 -->`); nothing consumed it on the
// retrieval path, so agent-written prose came back looking exactly like the user's own.
{
  const aroot = mkdtempSync(join(tmpdir(), 'dsh-ai-completion-'));
  mkdirSync(join(aroot, '笔记'), { recursive: true });
  // Real shape measured in the user's vault: the marker on its own line as a blockquote,
  // followed by the AI-written content.
  writeFileSync(join(aroot, '笔记', '混写.md'), [
    '# 数据压缩',
    '',
    '## 我的思路',
    '压缩的本质是找充分统计量。',
    '',
    '> <!-- AI 补全 -->',
    '',
    '## 补充：Fisher 信息的推导',
    '（这一段是 AI 补的证明细节。）'
  ].join('\n'));
  // The bare spelling (no comment) is the marker vocabulary the audit already knew.
  writeFileSync(join(aroot, '笔记', '裸标记.md'), '# 草稿\n\n此处 AI 补全 了定义。\n');
  // Negative control: a note the user wrote entirely on their own.
  writeFileSync(join(aroot, '笔记', '全自写.md'), '# 自写\n\n这份笔记从头到尾都是我自己写的。\n');
  // A note that admits its own conclusions are unsettled (the shape that made one real
  // note dominate every related answer: no AI marker, but explicit 待核对 markers).
  writeFileSync(join(aroot, '笔记', '待核对.md'), [
    '# 未定稿',
    '',
    '这一段先记下来：结论甲。',
    '',
    '这里有一处待核对：甲和乙是不是等价。',
    '',
    '还有一处待补：乙的证明。'
  ].join('\n'));

  const ahyg = scanNoteHygiene(aroot);
  check('N-a: a note marking an AI completion is reported with its count',
    ahyg.aiMarked.some((n) => n.rel === '笔记/混写.md' && n.count === 1)
    && ahyg.aiMarked.some((n) => n.rel === '笔记/裸标记.md' && n.count === 1),
    JSON.stringify(ahyg.aiMarked));
  check('N-a: the comment form counts ONCE (not once per spelling inside it)',
    ahyg.aiMarkedTotal === 2,
    String(ahyg.aiMarkedTotal));
  check('N-a: a fully self-written note is not reported (the check does not cry wolf)',
    !ahyg.aiMarked.some((n) => n.rel === '笔记/全自写.md'),
    JSON.stringify(ahyg.aiMarked.map((n) => n.rel)));
  // The two marker families are SEPARATE findings: an unfinished step is work to do, an
  // AI-written passage is a passage that must not be quoted as the user's own words.
  check('N-a: AI completions are not folded into the 未闭合处 count',
    !ahyg.gaps.some((n) => n.rel === '笔记/混写.md'),
    JSON.stringify(ahyg.gaps));

  const adoc = buildRecallDoc('笔记/混写.md', readFileSync(join(aroot, '笔记', '混写.md'), 'utf8'), {});
  const cleanDoc = buildRecallDoc('笔记/全自写.md', readFileSync(join(aroot, '笔记', '全自写.md'), 'utf8'), {});
  check('N-a: the recall document carries the count, and zero for a clean note',
    adoc.aiCompletions === 1 && cleanDoc.aiCompletions === 0,
    JSON.stringify({ marked: adoc.aiCompletions, clean: cleanDoc.aiCompletions }));
  // The label must reach the READER, not just the document object. It rides on the snippet
  // because dsh validates match items with `additionalProperties: false` — adding a field
  // there kills the whole tool call (the 2026-09-14 failure).
  const arank = rankRecallDocuments([adoc, cleanDoc], '数据压缩 充分统计量 推导', {});
  const marked = arank.matches.find((m) => m.path === '笔记/混写.md');
  const clean = arank.matches.find((m) => m.path === '笔记/全自写.md');
  check('N-a: the retrieval result labels the AI-written part on the snippet itself',
    marked !== undefined && marked.snippet.includes('AI 补全') && marked.snippet.includes('不宜当结论'),
    marked === undefined ? '(混写.md 未进结果)' : marked.snippet);
  // The provisional marks are MERGED into one bracket: two prefixes would spend the
  // snippet window twice for the same verdict, and the label must stay terse enough not to
  // crowd out the text it is warning about (the first version cost ~19% of a window).
  check('N-a: the provisional marks share ONE bracket, not one prefix each',
    marked !== undefined
    && marked.snippet.startsWith('［')
    && (marked.snippet.match(/［/g) ?? []).length === 1
    && !marked.snippet.includes('非用户原话'),
    marked === undefined ? '(no match)' : marked.snippet.slice(0, 60));
  check('N-a: an unmarked note carries no such label (the prefix is not boilerplate)',
    clean !== undefined && !clean.snippet.includes('AI 补全') && !clean.snippet.includes('不宜当结论'),
    clean === undefined ? '(全自写.md 未进结果)' : clean.snippet);
  // The user's real complaint is "the answer keeps coming out the same" — an uncertain note
  // must be labelled as such even when it carries NO AI marker, because the note's own
  // 待核对 markers are exactly what turns it into a recited conclusion.
  const openDoc = buildRecallDoc('笔记/待核对.md', readFileSync(join(aroot, '笔记', '待核对.md'), 'utf8'), {});
  const openRank = rankRecallDocuments([openDoc], '甲 乙 等价 证明', {});
  check('N-a: a note admitting its conclusions are unsettled is labelled 不宜当结论',
    openDoc.openMarkers === 2
    && openRank.matches[0] !== undefined
    && openRank.matches[0].snippet.includes('待核对 ×2')
    && openRank.matches[0].snippet.includes('不宜当结论'),
    openRank.matches[0] === undefined ? '(待核对.md 未进结果)' : openRank.matches[0].snippet.slice(0, 60));
  // ...and it must be in the match item's DECLARED schema keys only (a new key here was
  // exactly what broke note_recall before).
  check('N-a: no undeclared field is added to the match item',
    marked !== undefined && Object.keys(marked).every((key) =>
      ['path', 'kind', 'title', 'verified', 'hookOperator', 'uses', 'successRate', 'score', 'snippet', 'coverage'].includes(key)),
    marked === undefined ? '(no match)' : JSON.stringify(Object.keys(marked)));

  const areport = buildAuditReport(aroot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  check('N-a: the finding reaches the model checklist WITH the quoting rule',
    areport.counts.noteAiCompletions === 2
    && areport.report.includes('AI 补全')
    && areport.report.includes('不得当作用户原话'),
    areport.report.split('\n').filter((l) => l.includes('AI 补全')).join(' || '));
  check('N-a: the finding reaches the human summary too',
    areport.human.includes('AI 补全') && areport.human.includes('不是你自己写的'),
    areport.human.split('\n').filter((l) => l.includes('AI 补全')).join(' || '));
  rmSync(aroot, { recursive: true, force: true });
}

// ── notation collection + gap markers (B3 观察版, 2026-09-18) ────────────────
// `notation.md` had been an empty template since it was created, because the user was
// asked to fill a table FIRST so a checker would have input. This inverts the order:
// the plugin reads the definition sentences the notes already contain, writes them into
// a generated block, and only ASKS when one name carries several symbols.
{
  const nroot = mkdtempSync(join(tmpdir(), 'dsh-notation-'));
  mkdirSync(join(nroot, '.deepseek', 'memory'), { recursive: true });
  mkdirSync(join(nroot, '笔记'), { recursive: true });
  writeFileSync(join(nroot, '笔记', '收敛.md'), [
    '# 收敛',
    '',
    '$\\leadsto$ 表示依分布收敛，在概率语境下也写作 $\\xrightarrow{d}$。',
    '$\\stackrel{as}{\\to}$ 表示依分布收敛（另一种写法）。',
    '$\\xrightarrow{P}$ 表示依概率收敛。',
    '这里还有一处待核对：弱收敛与依分布收敛是否等同。'
  ].join('\n'));
  // The user's OWN hand-written rows must survive the generated block.
  const handWritten = ['---', 'type: memory/notation', '---', '', '# 记号体系', '', '## 已采纳（adopted）', '', '| 记号 | 含义 |', '|---|---|', '| $\\sigma$ | 标准差 |'].join('\n');
  writeFileSync(join(nroot, '.deepseek', 'memory', 'notation.md'), handWritten);

  const hyg = scanNoteHygiene(nroot);
  check('notation: definition sentences are collected as symbol → name pairs',
    hyg.notation.length >= 3 && hyg.notation.some((e) => e.symbol.includes('leadsto') && e.name.includes('依分布收敛')),
    JSON.stringify(hyg.notation));
  check('notation: one NAME carried by several symbols is reported as a conflict',
    hyg.conflicts.some((c) => c.name.includes('依分布收敛') && c.symbols.length >= 2),
    JSON.stringify(hyg.conflicts));
  check('notation: the 记号 hygiene scan and the gap scan share one pass',
    hyg.gaps.some((g) => g.rel === '笔记/收敛.md' && g.count === 1),
    JSON.stringify(hyg.gaps));
  // The protocol file documents the marker vocabulary (`待补` appears in backticks as an
  // instruction), so scanning it invented a gap in the vault's own AGENTS.md — found by
  // running this scan on the real vault before shipping.
  writeFileSync(join(nroot, 'AGENTS.md'), '# 协议\n\n- 结论：标注未闭合点（`待补：…`）\n');
  check('notation: the protocol file is not treated as a note (no phantom gap in AGENTS.md)',
    !scanNoteHygiene(nroot).gaps.some((g) => g.rel === 'AGENTS.md'),
    JSON.stringify(scanNoteHygiene(nroot).gaps.map((g) => g.rel)));

  const nreport = buildAuditReport(nroot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const notationText = readFileSync(join(nroot, '.deepseek', 'memory', 'notation.md'), 'utf8');
  check('notation: the generated block lands in notation.md between its markers',
    notationText.includes('BEGIN AUTO-NOTATION') && notationText.includes('END AUTO-NOTATION')
    && notationText.includes('依分布收敛'),
    notationText.slice(0, 120));
  check('notation: the hand-written rows are preserved (generated block never overwrites them)',
    notationText.includes('| $\\sigma$ | 标准差 |') && notationText.includes('## 已采纳'),
    notationText.includes('标准差') ? 'kept' : 'LOST');
  check('notation: a second audit does not duplicate the block',
    (() => {
      buildAuditReport(nroot, { parseHookFrontmatter, tokenize, maintainHookStats: false });
      const again = readFileSync(join(nroot, '.deepseek', 'memory', 'notation.md'), 'utf8');
      return again.split('BEGIN AUTO-NOTATION').length - 1 === 1;
    })(), 'block count');
  check('notation: the finding reaches the human summary and the counts',
    nreport.counts.notationCollected >= 2 && nreport.counts.noteGaps === 1
    && (nreport.human.includes('记号') || nreport.human.includes('待补')),
    JSON.stringify({ collected: nreport.counts.notationCollected, gaps: nreport.counts.noteGaps }));

  // The switch must be able to turn the WRITE off without turning the FINDING off.
  const quietRoot = mkdtempSync(join(tmpdir(), 'dsh-notation-off-'));
  mkdirSync(join(quietRoot, '.deepseek', 'memory'), { recursive: true });
  mkdirSync(join(quietRoot, '笔记'), { recursive: true });
  writeFileSync(join(quietRoot, '笔记', 'x.md'), '$\\alpha$ 表示显著性水平。');
  const offReport = buildAuditReport(quietRoot, { parseHookFrontmatter, tokenize, maintainHookStats: false, maintainNotation: false });
  check('notation: auditMaintainNotation:false does not write, but still reports',
    !existsSync(join(quietRoot, '.deepseek', 'memory', 'notation.md')) && offReport.counts.notationCollected >= 1,
    JSON.stringify({ file: existsSync(join(quietRoot, '.deepseek', 'memory', 'notation.md')), collected: offReport.counts.notationCollected }));

  // An empty collection must SAY so rather than leaving the block blank or absent.
  const bare2 = mkdtempSync(join(tmpdir(), 'dsh-notation-empty-'));
  mkdirSync(join(bare2, '.deepseek', 'memory'), { recursive: true });
  mkdirSync(join(bare2, '笔记'), { recursive: true });
  writeFileSync(join(bare2, '笔记', 'y.md'), '这篇笔记里没有任何定义句。');
  buildAuditReport(bare2, { parseHookFrontmatter, tokenize, maintainHookStats: false });
  const emptyText = readFileSync(join(bare2, '.deepseek', 'memory', 'notation.md'), 'utf8');
  check('notation: finding nothing is stated explicitly (not silence)',
    emptyText.includes('本次没有抽到任何记号'),
    emptyText.includes('BEGIN AUTO-NOTATION') ? 'block written' : 'NO BLOCK');
  rmSync(nroot, { recursive: true, force: true });
  rmSync(quietRoot, { recursive: true, force: true });
  rmSync(bare2, { recursive: true, force: true });
}

// ── 9. P3 + P2-remainder (2026-09-26): section notes, checklist order, ledger switch ──
// Runs while the fixture still exists (the rmSync below owns its lifetime).
{
  // P2-remainder: whole-file layers cannot carry per-card marks, so the TITLE must say when a file
  // has no user-confirmation trace at all — otherwise AI summaries read as the user's own position.
  const profilePath = join(root, '.deepseek', 'memory', 'profile.md');
  const sectionWith = () => buildMemorySection(
    { vaultRoot: root, sessionsRoot: join(root, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
    'live-session', { sources: [], entries: [] }, undefined, '');
  // Assert on the PROFILE'S OWN title line: the whole section also carries notes for the other
  // whole-file layers (notation/topics), so a section-wide `includes` cannot tell them apart.
  const profileTitle = () => sectionWith().split('\n').find((line) => line.startsWith('### 用户画像与偏好')) ?? '';
  writeFileSync(profilePath, '# 画像\n\n- 喜欢简洁\n', 'utf8');
  check('section note: a profile with NO user-confirmation trace is declared as AI-summarized',
    profileTitle().includes('其中含 AI 归纳'), profileTitle());
  writeFileSync(profilePath, '---\nverified_by: user\n---\n# 画像\n\n- 喜欢简洁\n', 'utf8');
  check('section note: a witnessed profile does NOT carry that note',
    !profileTitle().includes('其中含 AI 归纳'), profileTitle());
  // D3-A positive half: with the layers actually present, EVERY layer heading that injects content must
  // warn that it is notes rather than settled facts (two honest phrasings are accepted).
  writeFileSync(join(root, '.deepseek', 'memory', 'notation.md'), '# 记号\n\n| $W_p$ | Wasserstein |\n', 'utf8');
  mkdirSync(join(root, '.deepseek', 'memory', 'topics'), { recursive: true });
  writeFileSync(join(root, '.deepseek', 'memory', 'topics', 'index.md'), '# 主题\n\n- [[convergence]]\n', 'utf8');
  const headings = sectionWith().split('\n').filter((line) => line.startsWith('### '));
  const honesty = ['### 用户画像与偏好', '### 记号体系', '### 研究主题索引', '### 记忆记录摘要']
    .map((prefix) => headings.find((line) => line.startsWith(prefix)) ?? '')
    .filter((line) => line !== '');
  check('D3-A: every layer heading that injects content declares "notes, not settled facts"',
    honesty.length === 4 && honesty.every((line) => /不是(外部)?事实|不得当作已核实事实/.test(line)),
    honesty.map((line) => line.slice(0, 26)).join(' | '));
}
{
  // P3(a): evidence findings are listed BEFORE the improvement lists, because the checklist is
  // truncated at MAX_AUDIT_CHARS. This fixture's checklist is >1200 chars (measured below), so the
  // ORDER assertion here is the threshold-crossing case the trap-81 rule asks for: `unverified`
  // must still be present after the cut.
  const audit = buildAuditReport(root, {});
  const checklist = audit.checklist;
  const at = (label) => checklist.indexOf(label);
  check('audit order: the fixture actually crosses MAX_AUDIT_CHARS (otherwise this proves nothing)',
    checklist.length > 1200 && audit.checklistTruncated === true, `len=${checklist.length} truncated=${audit.checklistTruncated}`);
  check('audit order: unverified survives the truncation', at('unverified') >= 0, `len=${checklist.length}`);
  check('audit order: unverified is listed before the improvement lists (strong/weak/unused)',
    ['strong', 'weak', 'unused'].every((label) => at(label) < 0 || at('unverified') < at(label)),
    `unverified@${at('unverified')} strong@${at('strong')} weak@${at('weak')} unused@${at('unused')}`);
}
{
  // P3(b): `auditMaintainLedger: false` is now a REAL switch (config → helpers). Before this the
  // checklist printed a "台账已关闭" line that NO configuration could trigger (trap 80).
  check('ledger switch: disabled prints the fact line',
    buildAuditReport(root, { maintainLedger: false }).checklist.includes('台账已关闭'));
  check('ledger switch: enabled does not',
    !buildAuditReport(root, {}).checklist.includes('台账已关闭'));
  check('ledger switch: the config field is wired to the audit (config → helpers)',
    /maintainLedger: config\.auditMaintainLedger/.test(readFileSync(new URL('../dsh/preset/math-memory.mjs', import.meta.url), 'utf8')));
}

{
  // config flags (2026-09-26): `enabled` and `autoArchive` gained a UI, so the writer must be correct
  // and — more importantly — must REFUSE any field it was not built for: the field name reaches
  // `setTopField`'s `new RegExp("^" + field + ":")`, where a metacharacter or newline rewrites
  // unrelated lines. An allowlist is the fix; this asserts it is really there.
  const { setMemoryConfigFlag } = await import('../dsh/host/memory-admin.mjs');
  // `.deepseek/config.md` — NOT `.deepseek/memory/config.md`: the first version of this test wrote its
  // own file one directory too deep and then asserted on it, so it "failed" while the code was right.
  const configPath = join(root, '.deepseek', 'config.md');
  if (!existsSync(configPath)) {
    mkdirSync(join(root, '.deepseek'), { recursive: true });
    writeFileSync(configPath, '---\nenabled: true\nautoArchive: true\n---\n\n# 配置\n', 'utf8');
  }
  setMemoryConfigFlag(root, 'enabled', false);
  check('config flag: enabled is written and read back as false',
    /^\s*enabled:\s*false\s*$/m.test(readFileSync(configPath, 'utf8')));
  setMemoryConfigFlag(root, 'autoArchive', false);
  const afterBoth = readFileSync(configPath, 'utf8');
  check('config flag: a second flag flips without disturbing the first',
    /^\s*enabled:\s*false\s*$/m.test(afterBoth) && /^\s*autoArchive:\s*false\s*$/m.test(afterBoth));
  let refused = '';
  try {
    setMemoryConfigFlag(root, 'enabled2: x\nfoo', true);
  } catch (error) {
    refused = String(error?.message ?? error);
  }
  check('config flag: a field outside the allowlist is REFUSED, never interpolated',
    refused.includes('not allowed'), refused);
  check('config flag: the refusal left the file untouched',
    !/enabled2/.test(readFileSync(configPath, 'utf8')));

  // F1 (bug audit 2026-09-26, MEASURED): on a vault that has no `.deepseek/` yet, all four settings
  // writers threw ENOENT and the routes answered 500 — a brand-new vault could not use any of the
  // settings toggles. The writers now create the directory.
  const freshRoot = mkdtempSync(join(tmpdir(), 'dsh-memory-fresh-'));
  let freshError = '';
  try {
    const { setMemoryBudget } = await import('../dsh/host/memory-admin.mjs');
    setMemoryConfigFlag(freshRoot, 'enabled', false, '---\nenabled: true\n---\n');
    setMemoryBudget(freshRoot, 'compact', '---\nbudget: standard\n---\n');
  } catch (error) {
    freshError = String(error?.message ?? error);
  }
  check('config writers create `.deepseek/` on a vault that has none (used to be ENOENT → HTTP 500)',
    freshError === '' && existsSync(join(freshRoot, '.deepseek', 'config.md')), freshError);
  rmSync(freshRoot, { recursive: true, force: true });
}

{
  // P5-A (2026-09-26): card-level contradiction detection. Pure function, so the fixture is built
  // inline from the code's contract (never from a vault-shaped file): same signature + opposite
  // polarity + a shared 2-gram.
  const { findContradictions } = await import('../dsh/preset/math-memory.mjs');
  const probeCard = (rel, title, pattern) => ({ rel, title, status: 'active', hook: { pattern } });
  const pairs = findContradictions([
    probeCard('a.md', '不要用 洛必达 处理不定式', 'l hopital rule for limits'),
    probeCard('b.md', '洛必达 可以直接处理不定式', 'l hopital rule for limits'),
    probeCard('c.md', '不要用 换元 处理不定式', 'substitution for limits'),
    probeCard('d.md', '完全无关的另一条标题', 'l hopital rule for limits'),
    probeCard('e.md', '不要在这里套用那个技巧', 'l hopital rule for limits')
  ]);
  check('contradictions: opposite polarity on a SHARED signature is reported',
    pairs.length === 1 && pairs[0].a === 'a.md' && pairs[0].b === 'b.md', JSON.stringify(pairs));
  check('contradictions: a negation on a DIFFERENT signature is not a pair',
    !pairs.some((pair) => pair.a === 'c.md' || pair.b === 'c.md'), JSON.stringify(pairs));
  check('contradictions: same signature but no shared words is not a pair',
    !pairs.some((pair) => pair.a === 'd.md' || pair.b === 'd.md'), JSON.stringify(pairs));
  check('contradictions: two cards that agree in polarity are not a pair',
    !pairs.some((pair) => pair.a === 'e.md' || pair.b === 'e.md'), JSON.stringify(pairs));
}

{
  // P5-A wiring (2026-09-26): the detector must actually reach the audit. Fresh mini-vault so the
  // cards are contradictory from the start (the main fixture is shared with dozens of assertions).
  const conflictRoot = mkdtempSync(join(tmpdir(), 'dsh-memory-conflict-'));
  const conflictRecords = join(conflictRoot, '.deepseek', 'memory', 'records');
  mkdirSync(conflictRecords, { recursive: true });
  const cardText = (title) => [
    '---', `title: ${title}`, 'type: fact', 'status: active', 'hook:',
    '  pattern: l hopital rule for limits', '  verified: single-source', '---', '', `# ${title}`
  ].join('\n') + '\n';
  writeFileSync(join(conflictRecords, 'c-a.md'), cardText('不要用 洛必达 处理不定式'));
  writeFileSync(join(conflictRecords, 'c-b.md'), cardText('洛必达 可以直接处理不定式'));
  writeFileSync(join(conflictRecords, 'index.md'),
    '# 索引\n\n- [[c-a|不要用 洛必达 处理不定式]]\n- [[c-b|洛必达 可以直接处理不定式]]\n', 'utf8');
  // ⚠️ The audit parses hooks through an INJECTED helper (math-memory.mjs: `helpers.parseHookFrontmatter`),
  // so a bare `{}` leaves every card's `hook` null and hook-derived sections (including this one) come
  // back empty — which is exactly how this test failed the first time. Pass the real parser.
  const { parseHookFrontmatter } = await import('../dsh/preset/hook-frontmatter.mjs');
  const conflictReport = buildAuditReport(conflictRoot, { parseHookFrontmatter });
  const pairsReported = conflictReport.sections?.conflicting ?? [];
  check('audit: a contradictory pair reaches sections.conflicting (只报不改)',
    pairsReported.length === 1
    && pairsReported[0].a.rel.endsWith('c-a.md') && pairsReported[0].b.rel.endsWith('c-b.md'),
    JSON.stringify(pairsReported.map((pair) => [pair.a.rel, pair.b.rel])));
  check('audit: the checklist says contradictions are YOUR call, not a rewrite',
    conflictReport.checklist.includes('互相矛盾') && conflictReport.checklist.includes('只报不改'));
  // …and the INJECTED map must say it too. That is P5-A's whole point: the model is handed both
  // cards, so the text itself has to say "these two disagree".
  writeFileSync(join(conflictRecords, 'c-c.md'), cardText('先用 洛必达 化简再求极限'));
  writeFileSync(join(conflictRecords, 'c-d.md'), cardText('洛必达 之前先化简再求极限'));
  writeFileSync(join(conflictRecords, 'index.md'),
    '# 索引\n\n- [[c-a|不要用 洛必达 处理不定式]]\n- [[c-b|洛必达 可以直接处理不定式]]\n- [[c-c|先用 洛必达 化简再求极限]]\n- [[c-d|洛必达 之前先化简再求极限]]\n', 'utf8');
  const conflictSection = buildMemorySection(
    { vaultRoot: conflictRoot, sessionsRoot: join(conflictRoot, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 },
    'live-session', { sources: [], entries: [] }, undefined, '');
  const lineOf = (stem) => conflictSection.split('\n').find((line) => line.includes(`[[${stem}|`)) ?? '';
  check('injection: both sides of a contradiction carry "⚠️与[[另一张]]矛盾"',
    lineOf('c-a').includes('⚠️与[[c-b]]矛盾') && lineOf('c-b').includes('⚠️与[[c-a]]矛盾'),
    `${lineOf('c-a')} || ${lineOf('c-b')}`);
  check('injection: cards that AGREE carry no contradiction mark (narrow rule, no crying wolf)',
    lineOf('c-c') !== '' && !lineOf('c-c').includes('⚠️') && !lineOf('c-d').includes('⚠️'),
    `${lineOf('c-c')} || ${lineOf('c-d')}`);
  rmSync(conflictRoot, { recursive: true, force: true });
}


// ── 17. memory path caches: same text, same scores, still invalidated by edits ──
{
  const memoCacheRoot = mkdtempSync(join(tmpdir(), 'dsh-memo-cache-'));
  const memoCacheInbox = join(memoCacheRoot, '.deepseek', 'inbox');
  mkdirSync(memoCacheInbox, { recursive: true });
  const memoPath = join(memoCacheInbox, 'same-size.md');
  const memoBody = (word) => ['---', 'status: inbox', 'updated: 2020-01-01', 'title: 缓存测试', '---', '', '## 想法', word + ' token 讨论'].join('\n');
  writeFileSync(memoPath, memoBody('ALPHA'));
  const older = new Date(Date.now() - 5000);
  utimesSync(memoPath, older, older);
  const memoCache = { files: new Map(), docFreqKey: '', docFreq: null };
  memoDigest(memoCacheRoot, 2200, 'ALPHA token', recallHelpers, true, memoCache);
  const firstMemoEntry = memoCache.files.get('same-size.md');
  memoDigest(memoCacheRoot, 2200, 'ALPHA token', recallHelpers, true, memoCache);
  check('memo cache: a warm call reuses the parsed/tokenized entry',
    memoCache.files.get('same-size.md') === firstMemoEntry && firstMemoEntry.tokenized !== undefined);
  writeFileSync(memoPath, memoBody('BRAVO'));
  memoDigest(memoCacheRoot, 2200, 'BRAVO token', recallHelpers, true, memoCache);
  const secondMemoEntry = memoCache.files.get('same-size.md');
  check('memo cache: a same-size edit invalidates the tokenized entry',
    secondMemoEntry !== firstMemoEntry && secondMemoEntry.text.includes('BRAVO')
    && secondMemoEntry.tokenized !== firstMemoEntry.tokenized);
  rmSync(memoCacheRoot, { recursive: true, force: true });
}

{
  const docA = buildRecallDoc('cache-a.md', '# 谱半径估计\n\n用 Gelfand 公式估计矩阵谱半径。\n');
  const docB = buildRecallDoc('cache-b.md', '# 极限交换\n\n一致收敛保证极限与积分交换。\n');
  const docs = [docA, docB].filter((doc) => doc !== null);
  const derived = new WeakMap();
  for (const doc of docs) {
    const passage = composePassage(doc.kind, doc);
    const tokens = tokenize(passage);
    const tokenFreq = new Map();
    for (const token of tokens) tokenFreq.set(token, (tokenFreq.get(token) ?? 0) + 1);
    derived.set(doc, { passage, tokens, tokenSet: new Set(tokens), tokenFreq });
  }
  const plain = rankRecallDocuments(docs, 'Gelfand 谱半径', { limit: 5 });
  const cached = rankRecallDocuments(docs, 'Gelfand 谱半径', { limit: 5, derived });
  check('recall token cache: derived passages/tokens keep the exact ranking and scores',
    JSON.stringify(plain.matches) === JSON.stringify(cached.matches)
    && cached.docTokens[0] === derived.get(docs[0]).tokens);
  const stats = computeCorpusStats(cached.docTokens);
  const queryTokens = tokenize('Gelfand 谱半径');
  const queryFreq = new Map();
  for (const token of queryTokens) queryFreq.set(token, (queryFreq.get(token) ?? 0) + 1);
  const rebuilt = bm25Score(queryTokens, cached.docTokens[0], stats);
  const reused = bm25Score(queryTokens, cached.docTokens[0], stats, 1.2, 0.75, {
    queryFreq, docFreq: derived.get(docs[0]).tokenFreq, docLen: derived.get(docs[0]).tokens.length
  });
  check('recall token cache: precomputed term frequencies keep the exact BM25 score', rebuilt === reused && rebuilt > 0);
}


// Static sections reuse unchanged file text; a same-size profile edit must invalidate it.
{
  const sectionCacheRoot = mkdtempSync(join(tmpdir(), 'dsh-section-cache-'));
  mkdirSync(join(sectionCacheRoot, '.deepseek', 'memory'), { recursive: true });
  const profileCachePath = join(sectionCacheRoot, '.deepseek', 'memory', 'profile.md');
  writeFileSync(profileCachePath, '# 画像\n\n第一次缓存文本\n', 'utf8');
  const older = new Date(Date.now() - 5000);
  utimesSync(profileCachePath, older, older);
  const sectionOpts = { vaultRoot: sectionCacheRoot, sessionsRoot: join(sectionCacheRoot, 'no-sessions'), maxHistoryEntries: 1, maxHistoryChars: 1, cacheTtlMs: 0 };
  const sectionCache = { texts: new Map(), cards: new Map() };
  const sectionOne = buildMemorySection(sectionOpts, 'sid', { sources: [], entries: [] }, undefined, '', sectionCache);
  const sectionTwo = buildMemorySection(sectionOpts, 'sid', { sources: [], entries: [] }, undefined, '', sectionCache);
  check('section cache: repeated build is byte-identical and reuses cached text',
    sectionOne === sectionTwo && sectionOne.includes('第一次缓存文本') && sectionCache.texts.size > 0);
  writeFileSync(profileCachePath, '# 画像\n\n第二次缓存文本\n', 'utf8');
  const sectionThree = buildMemorySection(sectionOpts, 'sid', { sources: [], entries: [] }, undefined, '', sectionCache);
  check('section cache: a same-size edit invalidates cached profile text',
    sectionThree.includes('第二次缓存文本') && !sectionThree.includes('第一次缓存文本'));
  rmSync(sectionCacheRoot, { recursive: true, force: true });
}

rmSync(root, { recursive: true, force: true });
// The counter must be DERIVED here, not tracked incrementally: a local `failed`
// variable inside one of the fixture blocks silently shadowed it, so this line threw
// `ReferenceError: failed is not defined` after every assertion had passed — a fully
// green suite reported as a crash.
const failed = results.filter((result) => !result.ok).length;
console.log(`__CHECKS__ ${results.length - failed}/${results.length}`);
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);