/**
 * mutation-entries — the mutation list behind `scripts/qa/mutation-sweep.mjs`.
 *
 * WHY IT IS A MODULE and not a literal inside the sweep. The sweep writes to tracked files and restores
 * them, so it can never be a CI gate (a crash would leave a mutated tree). But an un-run sweep rots: its
 * `from` anchors point at exact source text, and a later edit makes an entry silently `ANCHOR-MISSING` —
 * i.e. exactly the "guard that stopped looking" failure this repo keeps paying for.
 *
 * So the data lives here and ONE fast, read-only gate (`scripts/check-mutation-anchors.mjs`) asserts that
 * every `from` still occurs exactly once in its target file. The sweep keeps the exclusive right to
 * actually mutate.
 *
 * `expect`: the assertion text that must appear in a `[FAIL]` line when the mutation is applied. Omitting
 * it only proves "something failed", which is weaker — see the header of the sweep for the two real gaps
 * that a laxer criterion hid.
 */
export const MUTATION_ENTRIES = [
  {
    label: 'route table renamed (read-path authority broken)',
    file: 'dsh/host/math-memory-panel.mjs',
    from: '"/memory-panel/injection-budget": {',
    to: '"/memory-panel/injection-budget-RENAMED": {',
    gate: 'scripts/check-profile-contract.mjs',
    expect: 'PANEL_ROUTE_TABLE'
  },
  {
    label: 'contract lists a route the panel table does not serve',
    file: 'dsh/preset/profile-contract.mjs',
    from: "  '/memory-panel/injection-budget'",
    to: "  '/memory-panel/injection-budget-TYPO'",
    gate: 'scripts/check-profile-contract.mjs',
    expect: 'READ-3'
  },
  {
    label: 'client hand-writes a route path again',
    file: 'obsidian/main.template.js',
    from: "await writeOrNotice(panelRoute('config-flag'),",
    to: "await writeOrNotice('/memory-panel/config-flag',",
    gate: 'scripts/test-panel-routes.mjs',
    expect: 'named from the contract',
    rebuild: true
  },
  {
    label: 'panel read path falls back to the embedded engine',
    file: 'obsidian/main.template.js',
    from: 'const state = await fetchPanelState.call(this, this.vaultPath(), this.filter);',
    to: 'const state = collectMemoryState(this.vaultPath(), this.filter);',
    gate: 'scripts/test-panel-routes.mjs',
    expect: 'reads its state over the guarded route',
    rebuild: true
  },
  {
    label: 'vault-change subscription removed (panel stops noticing the audit)',
    file: 'obsidian/main.template.js',
    from: "this.registerEvent(this.app.vault.on('modify', this.vaultChangeHandler));",
    to: '// subscription removed for the mutation sweep',
    gate: 'scripts/test-panel-routes.mjs',
    expect: 'subscribes to vault changes',
    rebuild: true
  },
  {
    label: 'card buttons write in process again',
    file: 'obsidian/main.template.js',
    from: "    const path = action === 'forget' ? panelRoute('archive') : panelRoute('feedback');",
    to: "    const path = action === 'forget' ? '/memory-panel/archive' : '/memory-panel/feedback';",
    gate: 'scripts/test-panel-routes.mjs',
    expect: 'card buttons write through the guarded routes',
    rebuild: true
  },
  {
    label: 'stats reset loses its schemaVersion',
    file: 'dsh/preset/math-memory.mjs',
    from: 'const cleaned = { [RETRIEVAL_STATS_VERSION_KEY]: RETRIEVAL_STATS_SCHEMA_VERSION };',
    to: 'const cleaned = {};',
    gate: 'scripts/test-memory.mjs',
    expect: 'schemaVersion'
  },
  {
    // Was a REAL gap until 2026-10-15: identical content, different crash behaviour, so the suite
    // stayed green. The `.bak` trace (`stats protocol: the reset is ATOMIC`) is what closed it.
    label: 'stats reset is no longer atomic',
    file: 'dsh/preset/math-memory.mjs',
    from: 'writeFileAtomic(join(root, RETRIEVAL_STATS_FILE), JSON.stringify(cleaned, null, 2));',
    to: 'writeFileSync(join(root, RETRIEVAL_STATS_FILE), JSON.stringify(cleaned, null, 2), "utf8");',
    gate: 'scripts/test-memory.mjs',
    expect: 'ATOMIC',
    fixedBy: 'stats protocol: the reset is ATOMIC (a `.bak` with the pre-reset bytes exists afterwards)'
  },
  {
    // The other REAL gap: the earlier tests always started from a file the audit had already
    // versioned, so removing this stamp changed nothing they looked at.
    label: 'note_recall stops stamping the version on a fresh stats file',
    file: 'dsh/preset/note-tools.mjs',
    from: '  stats[RETRIEVAL_STATS_VERSION_KEY] = RETRIEVAL_STATS_SCHEMA_VERSION;',
    to: '  // version stamp removed for the mutation sweep',
    gate: 'scripts/test-memory.mjs',
    expect: 'version stamp',
    fixedBy: 'stats protocol: an unversioned/absent file written by note_recall gets the version stamp'
  },
  {
    label: 'unknown schema version is read anyway',
    file: 'dsh/preset/math-memory.mjs',
    from: '    return { stats: {}, version, usable: false };',
    to: '    return { stats: parsed, version, usable: true };',
    gate: 'scripts/test-memory.mjs',
    expect: 'unknown version is reported'
  },
  {
    label: 'auto-archive stops moving cards (the report/analysis dependency)',
    file: 'dsh/preset/math-memory.mjs',
    from: '  if (helpers.autoArchive === true && autoArchiveTargets.length > 0) {',
    to: '  if (false && autoArchiveTargets.length > 0) {',
    gate: 'scripts/test-memory.mjs',
    expect: 'autoArchive=true moves it'
  },
  {
    label: 'deferred card writer is ignored (in-process card writes return)',
    file: 'dsh/preset/math-memory.mjs',
    from: '  const cardWriter = helpers.cardWriter ?? makeCardWriter();',
    to: '  const cardWriter = makeCardWriter();',
    gate: 'scripts/test-memory.mjs',
    expect: 'deferred writer gets EVERY card write'
  },
  {
    label: 'unversioned stats file is treated as unknown instead of v1 (breaks every existing install)',
    file: 'dsh/preset/math-memory.mjs',
    from: '  if (raw === undefined || raw === null) return RETRIEVAL_STATS_VERSION_MIN;',
    to: '  if (raw === undefined || raw === null) return null;',
    gate: 'scripts/test-memory.mjs',
    // Deliberately checked as "some assertion fails" rather than a named one: this defect breaks the
    // whole stats pipeline, so TEN assertions redden at once (passive signal, merge, report lines…).
    // Pinning one name would make the entry look narrower than the evidence.
    expectAny: true
  },
  {
    label: 'hook-history loses its schemaVersion',
    file: 'dsh/preset/math-memory.mjs',
    from: '  return { schemaVersion: HOOK_HISTORY_SCHEMA_VERSION, generatedAt: Date.now(), maxPoints, snapshots };',
    to: '  return { generatedAt: Date.now(), maxPoints, snapshots };',
    gate: 'scripts/test-memory.mjs',
    expect: 'hook history'
  },
  {
    label: 'embedded loader allowlist offers a symbol the body no longer defines',
    file: 'obsidian/main.template.js',
    from: 'return { pathInside, parseMemoryFrontmatter,',
    to: 'return { probeService, pathInside, parseMemoryFrontmatter,',
    gate: 'scripts/check-embedded-loader.mjs',
    expect: 'does not evaluate under the loader'
  },
  {
    label: 'canonical engine-shared constant bumped (the two engine copies follow it)',
    file: 'dsh/preset/engine-shared.mjs',
    from: 'export const RETRIEVAL_STATS_SCHEMA_VERSION = 1;',
    to: 'export const RETRIEVAL_STATS_SCHEMA_VERSION = 2;',
    gate: 'scripts/test-memory.mjs',
    expectAny: true
  },
  {
    // THE GAP THIS EXTENSION WAS FOR. The shims exist as two copies in two layouts — the published file
    // and the string `build-obsidian.mjs` generates for the materialized bundle. They had drifted:
    // the generated hook-frontmatter shim was missing `HOOK_SCHEMA_VERSION` (fixed 2026-10-15), and
    // nothing noticed. `check-engine-sync.mjs` now asserts the two sets are EQUAL, in both directions.
    label: 'published engine-shared shim stops re-exporting a symbol the generated copy has',
    file: 'dsh/host/engine-shared.mjs',
    from: 'export { contentText, joinFrontmatterLines, setTopField, RETRIEVAL_STATS_SCHEMA_VERSION, RETRIEVAL_STATS_VERSION_KEY } from "../preset/engine-shared.mjs";',
    to: 'export { contentText, joinFrontmatterLines, setTopField, RETRIEVAL_STATS_VERSION_KEY } from "../preset/engine-shared.mjs";',
    gate: 'scripts/check-engine-sync.mjs',
    expect: 'SAME symbols'
  },
  {
    label: 'preset body list drops a file that the preset entry imports (closure no longer matches)',
    file: 'dsh/preset/profile-contract.mjs',
    from: "export const PRESET_BODY_FILES = ['math-memory.mjs', 'note-tools.mjs', 'hook-frontmatter.mjs', 'engine-shared.mjs'];",
    to: "export const PRESET_BODY_FILES = ['math-memory.mjs', 'note-tools.mjs', 'hook-frontmatter.mjs'];",
    gate: 'scripts/check-preset-body-lists.mjs',
    expect: 'relative-import closure'
  },
  {
    label: 'bootstrap stops being derived from the injected contract (hand-written list returns)',
    file: 'obsidian/main.template.js',
    from: 'const PROFILE_CONTRACT = JSON.parse("__PROFILE_CONTRACT_JSON__");',
    to: 'const PROFILE_CONTRACT = JSON.parse("{}");',
    gate: 'scripts/check-preset-body-lists.mjs',
    expect: 'derives DIRECT_PROFILE_FILES from the injected contract',
    rebuild: true
  },
  {
    // A REAL blind spot until 2026-10-15: the guard only looked for the generated MARKER block, so a
    // plain declaration row in the overlay — the exact B3 outage shape, erased by every service start —
    // passed every gate. `expect` names the assertion added for it.
    label: 'the flat channel re-declares the preset in plain form (the B3 outage shape)',
    file: 'dsh/profile/notes-assistant.patch.yml',
    from: '    - id: math-memory-client-panel',
    to: "    - id: preset-notes-assistant\n      name: '@deepseek-ai/dsh-agent-preset'\n    - id: math-memory-client-panel",
    gate: 'scripts/check-preset-body-lists.mjs',
    expect: 'BARE declaration row',
    fixedBy: '…and no BARE declaration row either (the row id, not just the marker block)'
  },
  {
    // ⚠️ The copy must land in a file the guard actually SCANS. `check-frontmatter-source.mjs` skips the
    // two canonical files by path (otherwise it would flag itself), so injecting the regex INTO
    // `hook-frontmatter.mjs` verified nothing — the first version of this entry did exactly that and was
    // reported as "not detected" (2026-10-15). Put it in a consumer instead.
    label: 'a consumer re-types the frontmatter delimiter regex',
    file: 'dsh/preset/note-tools.mjs',
    from: 'export const name = "note-tools";',
    to: 'const _copiedDelimiter = /^---\\r?\\n([\\s\\S]*?)\\r?\\n---/;\nexport const name = "note-tools";',
    gate: 'scripts/check-frontmatter-source.mjs',
    expect: 'COPY'
  },
  {
    // The strongest guard in the repo: it really `import()`s the built package, so a missing module in
    // the copied closure surfaces as an import error rather than a list mismatch.
    label: 'client-panel package copy skips one module of the entry closure',
    file: 'dsh/client-panel/install-into-profile.mjs',
    from: '      copyFileSync(join(repo, rel), dest);',
    to: '      if (!rel.endsWith("math-memory-workspace.mjs")) copyFileSync(join(repo, rel), dest);',
    gate: 'scripts/check-client-package-layout.mjs',
    expectAny: true
  },
  {
    label: 'contract row-id list drops a row the patch layers really carry (PINNED-3)',
    file: 'dsh/preset/profile-contract.mjs',
    from: "  'math-memory-client-panel',",
    to: "  'math-memory-client-panel-MISSING',",
    gate: 'scripts/check-profile-contract.mjs',
    expect: 'PINNED-3'
  },
  {
    // P5a follow-up: these two writes used to bypass the card-write seam entirely, so a deferred
    // writer still EDITED the vault (a report-only probe rewriting user content).
    label: 'promote writes the card directly again (bypasses the card-write seam)',
    file: 'dsh/preset/math-memory.mjs',
    from: '      card.status = "active";\n      effectiveWriter.setStatusActive(card.filePath);',
    to: '      const text = readFileSync(card.filePath, "utf8");\n      const block = frontmatterBlock(text);\n      if (block === null) continue;\n      const rewritten = setTopField(block, "status", "active");\n      if (rewritten !== block) writeFileSync(card.filePath, replaceFrontmatterBlock(text, rewritten), "utf8");',
    gate: 'scripts/test-memory.mjs',
    expect: 'promote (setStatusActive) goes through the writer'
  },
  {
    label: 'archive move bypasses the card-write seam (renames cards in a report-only pass)',
    file: 'dsh/preset/math-memory.mjs',
    from: '    const archiveResult = effectiveWriter.moveToArchive(root, autoArchiveTargets);',
    to: '    const archiveResult = moveCardsToArchive(root, autoArchiveTargets);',
    gate: 'scripts/test-memory.mjs',
    expect: 'archive MOVE goes through the writer'
  },
  {
    // P5b: `reportOnly` must be PURE. The origin ledger was the write this first version missed — an
    // append-only first-sight ledger, so a stray write there makes the following real run read a
    // `firstSeen` stamped by a run that changed nothing.
    label: 'reportOnly stops suppressing the origin ledger write (the observation is no longer pure)',
    file: 'dsh/preset/math-memory.mjs',
    from: '  const originWritable = helpers.maintainOrigin !== false && !reportOnly;',
    to: '  const originWritable = helpers.maintainOrigin !== false;',
    gate: 'scripts/test-memory.mjs',
    expect: 'a pure observation writes NOTHING'
  },
  {
    label: 'reportOnly consumes the pending retrieval hits (stats reset not suppressed)',
    file: 'dsh/preset/math-memory.mjs',
    from: '        if (reportOnly) {\n          // §4 P5b: a pure observation must not CONSUME the pending hits',
    to: '        if (false) {\n          // §4 P5b: a pure observation must not CONSUME the pending hits',
    gate: 'scripts/test-memory.mjs',
    expect: 'pending hits are NOT consumed'
  },
  {
    label: 'compareWithFound leaks a run artifact (usesMismatch) into the diff',
    file: 'dsh/preset/math-memory.mjs',
    from: '      unauthorizedOrigin: report.structural.unauthorizedOrigin,\n      originUnknown: report.structural.originUnknown\n    }',
    to: '      unauthorizedOrigin: report.structural.unauthorizedOrigin,\n      originUnknown: report.structural.originUnknown,\n      usesMismatch: report.structural.usesMismatch\n    }',
    gate: 'scripts/test-memory.mjs',
    expect: 'the diff is the ARCHIVE effect'
  },
  {
    // P5b's last mile: the report carried `found`, but only the TESTS read it — a user opening the panel
    // saw only the post-write view, so "this pass archived these cards" was invisible where it mattered.
    //
    // ⚠️ The FIRST version of this entry mutated the wrong thing: it emptied the local
    // (`const foundSummary = "";`), which leaves the call, the method definition and the `cls` string
    // all present — so the artifact assertion passed and the sweep reported NOT-DETECTED. The defect the
    // guard exists for is "renderBody never calls the summary", so the mutation removes the CALL.
    label: 'the panel stops rendering what the audit changed (the summary is never called)',
    file: 'obsidian/main.template.js',
    from: '    const foundSummary = this.foundChangeSummary(audit);\n    if (foundSummary !== \'\') body.createDiv({ cls: \'dsh-memory-audit-changes\', text: foundSummary });',
    to: '    // summary call removed for the mutation sweep',
    gate: 'scripts/test-panel-routes.mjs',
    expect: 'renders what the audit CHANGED',
    rebuild: true
  }
];
