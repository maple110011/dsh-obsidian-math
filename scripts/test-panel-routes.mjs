// Route-level regression for the /memory-panel/* host routes.
//
// The 2026-09-10 audit found that NOTHING in the suite ever called a route, and
// that the routes were unauthenticated with a caller-chosen confinement root —
// a web page could move a user's note. These checks boot the real handler with
// a stub webServer and drive it with synthetic requests, so the trust boundary
// itself is asserted instead of assumed.
//
// The handler is injection-based (apply(ctx) registers one prefix handler), so
// no socket is needed and nothing on this machine is touched.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { apply as applyPanel } from '../dsh/host/math-memory-panel.mjs';

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log((condition ? '[ok]' : '[FAIL]'), name, detail);
}

// ── harness: capture the registered handler, then drive it ──────────────────
let handler = null;
let route = null;
// Mutable on purpose: section 2b needs an empty registry and then one that
// points at the test vault (the registry is the server-side root anchor).
const registry = { items: [{ id: 'w1', path: 'D:/notes', title: 'notes' }] };
const ctx = {
  workspaceRegistry: { list: () => registry.items },
  logger: { warn: () => {} },
  effect: (fn) => { fn(); },
  webServer: { register: (registered) => { route = registered; handler = registered.handler; } }
};
applyPanel(ctx);
check('routes: the /memory-panel prefix handler is registered', typeof handler === 'function');
check('routes: the prefix row explicitly opts into the plugin-owned anonymous gate',
  route?.kind === 'prefix' && route?.path === '/memory-panel' && route?.auth === 'anonymous',
  JSON.stringify({ kind: route?.kind, path: route?.path, auth: route?.auth }));

/** One synthetic request; returns { status, body, json }. */
async function call({ method = 'GET', path = '/memory-panel/state', body, headers = {}, peer = '127.0.0.1' }) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  const req = {
    method,
    url: path,
    headers: { ...(payload === '' ? {} : { 'content-type': 'application/json' }), ...headers },
    socket: { remoteAddress: peer },
    async *[Symbol.asyncIterator]() { if (payload !== '') yield Buffer.from(payload, 'utf8'); }
  };
  let status = 0;
  let text = '';
  const res = {
    writeHead: (code) => { status = code; return res; },
    end: (chunk) => { if (chunk !== undefined) text += String(chunk); return res; }
  };
  await handler(req, res);
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON body */ }
  return { status, body: text, json };
}

// ── fixtures ────────────────────────────────────────────────────────────────
const vault = mkdtempSync(join(tmpdir(), 'dsh-routes-vault-'));
const other = mkdtempSync(join(tmpdir(), 'dsh-routes-other-'));
mkdirSync(join(vault, '.deepseek', 'memory', 'records'), { recursive: true });
mkdirSync(join(vault, '.deepseek', 'memory', 'topics'), { recursive: true });
mkdirSync(join(vault, '.deepseek', 'memory', 'episodes'), { recursive: true });
writeFileSync(join(vault, 'IMPORTANT-NOTE.md'), '# user note\n', 'utf8');
writeFileSync(join(vault, '.deepseek', 'memory', 'records', 'card.md'), '---\ntitle: t\n---\nbody\n', 'utf8');
writeFileSync(join(vault, '.deepseek', 'memory', 'topics', 'topic-one.md'), '---\ntitle: 主题卡\n---\nbody\n', 'utf8');
writeFileSync(join(vault, '.deepseek', 'memory', 'episodes', '2026-09-01-ep.md'), '# 事件\n', 'utf8');
writeFileSync(join(vault, '.deepseek', 'memory', 'episodes', 'index.md'), '- [[2026-09-01-ep|被索引的事件]] — 主题甲\n', 'utf8');
writeFileSync(join(other, 'NOT-MINE.md'), '# other\n', 'utf8');

const savedEnv = {
  token: process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN,
  newToken: process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN,
  vaultEnv: process.env.DSH_OBSIDIAN_VAULT,
  wsEnv: process.env.DSH_WORKSPACE_ROOT
};
const setEnv = (token, root) => {
  if (token === undefined) delete process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN; else process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN = token;
  // Clearing the NEW name too keeps the sections isolated: it wins over the old
  // one, so a leftover value would silently satisfy §4b's "no token -> 403".
  delete process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN;
  if (root === undefined) delete process.env.DSH_OBSIDIAN_VAULT; else process.env.DSH_OBSIDIAN_VAULT = root;
  delete process.env.DSH_WORKSPACE_ROOT;
};

try {
  // ── 1. cross-origin POST is refused before anything else ──────────────────
  setEnv(undefined, vault);
  const xo = await call({
    method: 'POST', path: '/memory-panel/archive',
    headers: { origin: 'https://evil.example' },
    body: { root: vault, rel: 'IMPORTANT-NOTE.md' }
  });
  check('routes: a foreign Origin is refused (the drive-by CSRF vector)',
    xo.status === 403 && existsSync(join(vault, 'IMPORTANT-NOTE.md')));
  const xoNull = await call({
    method: 'POST', path: '/memory-panel/archive',
    headers: { origin: 'null' },
    body: { root: vault, rel: 'IMPORTANT-NOTE.md' }
  });
  check('routes: `Origin: null` (sandboxed iframe / file://) is refused too',
    xoNull.status === 403 && existsSync(join(vault, 'IMPORTANT-NOTE.md')));
  const okOrigin = await call({
    method: 'GET', path: '/memory-panel/state',
    headers: { origin: 'http://127.0.0.1:3080' }
  });
  check('routes: a loopback Origin is accepted', okOrigin.status === 200 && okOrigin.json?.ok === true);

  // The state payload IS the panel's contract. Two regressions it must catch:
  // (a) only records/templates were collected, so a vault whose memory lived in
  // topics/theorems/strategy rendered as empty; (b) episodes arrived as bare
  // file names + capture mtime, so the "timeline" had neither title nor date.
  const stateful = await call({ method: 'GET', path: '/memory-panel/state' });
  const st = stateful.json?.state ?? {};
  check('routes: /state delivers every card layer the panels browse',
    Object.keys(st.layers ?? {}).join(',') === 'records,templates,topics,theorems,strategy'
    && st.layers.topics.cards.length === 1
    && st.records.length === st.layers.records.cards.length
    && st.records[0].rel === st.layers.records.cards[0].rel,
    JSON.stringify({ keys: Object.keys(st.layers ?? {}), topics: st.layers?.topics?.cards?.length }));
  check('routes: /state episodes carry the index title/topic/date, not just a filename',
    st.episodes?.[0]?.title === '被索引的事件' && st.episodes?.[0]?.topic === '主题甲'
    && st.episodes?.[0]?.date === '2026-09-01',
    JSON.stringify(st.episodes?.[0]));
  check('routes: /state degrades gracefully with no audit file (audit=null, auditHuman="")',
    st.audit === null && st.auditHuman === '' && st.auditText === '');

  // The web panel renders its checkbox from `enabled === true`, so the route's
  // value IS the UI. It used to render `enabled !== false`, which showed
  // 「自动保存对话 ✓」 while the engine captured nothing — a config without the
  // key means OFF (`readSessionCaptureEnabled` returns false).
  const capture = await call({ method: 'GET', path: '/memory-panel/session-capture' });
  check('routes: session-capture reports OFF for a config without the key (the panel must not show it as ON)',
    capture.json?.ok === true && capture.json.enabled === false, JSON.stringify(capture.json));
  writeFileSync(join(vault, '.deepseek', 'config.md'), '---\nenabled: true\nsessionCapture: true\n---\n', 'utf8');
  const captureOn = await call({ method: 'GET', path: '/memory-panel/session-capture' });
  check('routes: session-capture reports ON when config.md says so',
    captureOn.json?.enabled === true, JSON.stringify(captureOn.json));
  rmSync(join(vault, '.deepseek', 'config.md'), { force: true });

  // ── 2. the caller may not CHOOSE the confinement root ────────────────────
  const foreign = await call({
    method: 'POST', path: '/memory-panel/archive',
    body: { root: other, rel: 'NOT-MINE.md' }
  });
  check('routes: a root outside the configured vault is refused',
    foreign.status === 403 && existsSync(join(other, 'NOT-MINE.md')));
  const spoof1 = await call({ method: 'POST', path: '/memory-panel/archive', body: { root: other, rel: 'NOT-MINE.md' } });
  check('routes: the foreign root stays untouched after the refusal',
    spoof1.status === 403 && existsSync(join(other, 'NOT-MINE.md')));
  const escaping = await call({
    method: 'POST', path: '/memory-panel/archive',
    body: { root: vault, rel: '../' + 'dsh-routes-other-' + other.split('dsh-routes-other-')[1] + '/NOT-MINE.md' }
  });
  check('routes: a `..` escape in rel cannot reach outside the vault',
    escaping.status >= 400 && existsSync(join(other, 'NOT-MINE.md')));

  // ── 2b. with NOTHING configured the server must refuse, not trust the caller
  // Every check above sets one of the two env vars, which is exactly how the
  // unconfigured branch stayed untested while the code fell back to the
  // request's own `root` (2026-09-11 review). The root anchor is now this
  // instance's own state: the env value and the registered workspaces, never
  // the request.
  writeFileSync(join(vault, '.deepseek', 'memory', 'records', 'unanchored.md'), '---\ntitle: u\n---\nbody\n', 'utf8');
  const unanchoredPath = join(vault, '.deepseek', 'memory', 'records', 'unanchored.md');
  setEnv(undefined, undefined);
  registry.items = [];
  const noAnchor = await call({
    method: 'POST', path: '/memory-panel/archive',
    body: { root: vault, rel: '.deepseek/memory/records/unanchored.md' }
  });
  check('routes: no configured root + empty registry -> the caller-supplied root is refused',
    noAnchor.status === 403 && existsSync(unanchoredPath), JSON.stringify({ status: noAnchor.status }));
  const noAnchorRead = await call({ method: 'GET', path: '/memory-panel/state?root=' + encodeURIComponent(vault) });
  check('routes: an unanchored READ is refused too (no caller-chosen root at all)',
    noAnchorRead.status === 403, JSON.stringify({ status: noAnchorRead.status }));

  registry.items = [{ id: 'w1', path: vault, title: 'vault' }];
  const viaRegistry = await call({ method: 'GET', path: '/memory-panel/state?root=' + encodeURIComponent(vault) });
  check('routes: an unconfigured instance accepts a workspace it registered (the registry is the anchor)',
    viaRegistry.status === 200 && viaRegistry.json?.ok === true, JSON.stringify({ status: viaRegistry.status }));
  const unregistered = await call({
    method: 'POST', path: '/memory-panel/archive',
    body: { root: other, rel: 'NOT-MINE.md' }
  });
  check('routes: a registered instance still refuses an unregistered root',
    unregistered.status === 403 && existsSync(join(other, 'NOT-MINE.md')));
  registry.items = [{ id: 'w1', path: 'D:/notes', title: 'notes' }];
  setEnv(undefined, vault);

  // ── 3. non-memory targets are refused by archiveMemoryFile through the route
  const note = await call({ method: 'POST', path: '/memory-panel/archive', body: { root: vault, rel: 'IMPORTANT-NOTE.md' } });
  check('routes: archiving a plain note is refused (500 from the guard)',
    note.status === 500 && existsSync(join(vault, 'IMPORTANT-NOTE.md')));
  const dir = await call({ method: 'POST', path: '/memory-panel/archive', body: { root: vault, rel: '.deepseek/memory/records' } });
  check('routes: archiving a whole directory is refused',
    dir.status === 500 && existsSync(join(vault, '.deepseek', 'memory', 'records')));
  check('routes: a refused archive leaves no archive directory behind',
    !existsSync(join(vault, '.deepseek', 'archive')));
  const legit = await call({ method: 'POST', path: '/memory-panel/archive', body: { root: vault, rel: '.deepseek/memory/records/card.md' } });
  check('routes: a real memory card still archives',
    legit.status === 200 && !existsSync(join(vault, '.deepseek', 'memory', 'records', 'card.md')));

  // ── 4. token, when configured, is required and compared in constant time ──
  setEnv('s3cret-token', vault);
  const noToken = await call({ method: 'GET', path: '/memory-panel/state' });
  check('routes: a configured token is required (no token -> 403)', noToken.status === 403 && noToken.json?.ok === false);
  const badToken = await call({ method: 'GET', path: '/memory-panel/state', headers: { 'x-dsh-token': 'wrong' } });
  check('routes: a wrong token is refused', badToken.status === 403);
  const headerToken = await call({ method: 'GET', path: '/memory-panel/state', headers: { 'x-dsh-token': 's3cret-token' } });
  check('routes: the right token in a header is accepted', headerToken.status === 200 && headerToken.json?.ok === true);
  const queryToken = await call({ method: 'GET', path: '/memory-panel/state?t=s3cret-token' });
  check('routes: the right token in `?t=` is accepted', queryToken.status === 200);
  const foreignWithToken = await call({
    method: 'POST', path: '/memory-panel/archive', headers: { origin: 'https://evil.example' },
    body: { root: vault, rel: '.deepseek/memory/records/card.md', token: 's3cret-token' }
  });
  check('routes: a valid token does NOT re-open the cross-origin path', foreignWithToken.status === 403);
  setEnv(undefined, vault);

  // ── 4b. the token's NEW name works, and WINS when both are set ────────────
  // Until 2026-09-11 `panelToken()` read ONLY the legacy name while the preset
  // preferred the new one, so whichever spelling the plugin injected, one side
  // could not see it (docs/env-vars.md §4). Both spellings are now accepted in
  // the documented order, and these two checks are what keeps that true.
  savedEnv.newToken = process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN;
  process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN = 'new-name-token';
  const newOnlyNoToken = await call({ method: 'GET', path: '/memory-panel/state' });
  check('routes: the NEW token name is enforced on its own (no token -> 403)', newOnlyNoToken.status === 403);
  const newOnlyOk = await call({ method: 'GET', path: '/memory-panel/state', headers: { 'x-dsh-token': 'new-name-token' } });
  check('routes: the NEW token name is accepted on its own', newOnlyOk.status === 200 && newOnlyOk.json?.ok === true);
  process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN = 'old-name-token';
  const preferNew = await call({ method: 'GET', path: '/memory-panel/state', headers: { 'x-dsh-token': 'new-name-token' } });
  const oldLoses = await call({ method: 'GET', path: '/memory-panel/state', headers: { 'x-dsh-token': 'old-name-token' } });
  check('routes: with BOTH names set the new one wins (the documented alias order)',
    preferNew.status === 200 && oldLoses.status === 403,
    JSON.stringify({ newName: preferNew.status, oldName: oldLoses.status }));
  delete process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN;
  setEnv(undefined, vault);

  // ── 5. workspaces needs no root (the panel fetches it bare) ──────────────
  const ws = await call({ method: 'GET', path: '/memory-panel/workspaces' });
  check('routes: /workspaces answers WITHOUT ?root= (dropdown can populate)',
    ws.status === 200 && Array.isArray(ws.json?.workspaces) && ws.json.workspaces[0]?.path === 'D:/notes');
  const wsForeign = await call({ method: 'GET', path: '/memory-panel/workspaces', headers: { origin: 'https://evil.example' } });
  check('routes: /workspaces is still closed to a foreign Origin', wsForeign.status === 403);

  // ── 6. field/mode validation at the capture-policy route ────────────────
  writeFileSync(join(vault, '.deepseek', 'capture-policy.md'), '---\nidea: off\n' + 'fact: off\n' + 'preference: off\n' + 'aXc: keep\n---\n', 'utf8');
  const badField = await call({ method: 'POST', path: '/memory-panel/capture-policy', body: { root: vault, field: 'a.c', mode: 'ask' } });
  check('routes: a regex-metachar field is refused (400)', badField.status === 400);
  const badField2 = await call({ method: 'POST', path: '/memory-panel/capture-policy', body: { root: vault, field: 'idea\nfact', mode: 'ask' } });
  check('routes: a newline-bearing field is refused (400)', badField2.status === 400);
  const badMode = await call({ method: 'POST', path: '/memory-panel/capture-policy', body: { root: vault, field: 'fact', mode: 'yes please' } });
  check('routes: a non-token mode is refused (400)', badMode.status === 400);
  const policyBefore = readFileSync(join(vault, '.deepseek', 'capture-policy.md'), 'utf8');
  check('routes: the refused policy writes changed nothing', policyBefore.includes('aXc: keep') && policyBefore.includes('fact: off'));
  const goodField = await call({ method: 'POST', path: '/memory-panel/capture-policy', body: { root: vault, field: 'fact', mode: 'ask' } });
  const policyAfter = readFileSync(join(vault, '.deepseek', 'capture-policy.md'), 'utf8');
  check('routes: a valid field/mode still writes',
    goodField.status === 200 && policyAfter.includes('fact: ask') && policyAfter.includes('aXc: keep'));

  // ── 7. non-loopback peers (structural, unchanged but now asserted) ───────
  const far = await call({ method: 'GET', path: '/memory-panel/state', peer: '192.168.1.50' });
  check('routes: a non-loopback peer is refused', far.status === 403 && /loopback/.test(far.body));

  // ── 8. an unknown route is a 404, not a crash ───────────────────────────
  const unknown = await call({ method: 'GET', path: '/memory-panel/nope' });
  check('routes: an unknown path answers 404', unknown.status === 404 && unknown.json?.ok === false);

  // ── 9. an unconfigured instance still MUTATES a registered workspace ────
  // Deliberately last: this is the only check that legitimately creates the
  // archive directory, and section 2 asserts a refused archive leaves none
  // behind. Together with 2b it pins both halves — refuse the unanchored,
  // keep serving the anchored.
  setEnv(undefined, undefined);
  registry.items = [{ id: 'w1', path: vault, title: 'vault' }];
  const mutatingViaRegistry = await call({
    method: 'POST', path: '/memory-panel/archive',
    body: { root: vault, rel: '.deepseek/memory/records/unanchored.md' }
  });
  check('routes: unconfigured + registered workspace still archives (the panel keeps working)',
    mutatingViaRegistry.status === 200 && !existsSync(unanchoredPath),
    JSON.stringify({ status: mutatingViaRegistry.status }));
  // ── 10. the four routes that had NO coverage until now ──────────────────
  // The 2026-09-11 review found the suite drove 4 of 8 routes. `/feedback` is
  // the one that matters most: it is the only route that writes INSIDE a card
  // using a caller-supplied `rel` — the same "write endpoint trusting caller
  // input" shape as the P0-0 root bug, and it had no positive case at all.
  setEnv(undefined, vault);
  registry.items = [{ id: 'w1', path: 'D:/notes', title: 'notes' }];

  const fbMissing = await call({ method: 'POST', path: '/memory-panel/feedback', body: { root: vault, rel: '.deepseek/memory/records/card.md' } });
  check('routes: /feedback requires BOTH rel and action (400)',
    fbMissing.status === 400, JSON.stringify({ status: fbMissing.status }));
  const fbEscape = await call({
    method: 'POST', path: '/memory-panel/feedback',
    body: { root: vault, rel: '../' + basename(other) + '/NOT-MINE.md', action: 'confirm' }
  });
  check('routes: /feedback cannot write through a `..` escape (403, file intact)',
    fbEscape.status === 403 && readFileSync(join(other, 'NOT-MINE.md'), 'utf8') === '# other\n',
    JSON.stringify({ status: fbEscape.status }));

  const fbCard = join(vault, '.deepseek', 'memory', 'records', 'feedback-target.md');
  writeFileSync(fbCard, '---\ntitle: fb\n---\nbody\n', 'utf8');
  const fbBefore = readFileSync(fbCard, 'utf8');
  const fbOk = await call({
    method: 'POST', path: '/memory-panel/feedback',
    body: { root: vault, rel: '.deepseek/memory/records/feedback-target.md', action: 'confirm' }
  });
  check('routes: /feedback really applies to a card inside the root (the positive case)',
    fbOk.status === 200 && readFileSync(fbCard, 'utf8') !== fbBefore,
    JSON.stringify({ status: fbOk.status }));

  const toggleBad = await call({ method: 'POST', path: '/memory-panel/session-capture-toggle', body: { root: vault, enabled: 'yes' } });
  check('routes: /session-capture-toggle requires a boolean (400)',
    toggleBad.status === 400, JSON.stringify({ status: toggleBad.status }));
  const toggleOn = await call({ method: 'POST', path: '/memory-panel/session-capture-toggle', body: { root: vault, enabled: true } });
  const afterOn = await call({ method: 'GET', path: '/memory-panel/session-capture' });
  check('routes: /session-capture-toggle round-trips through config.md',
    toggleOn.status === 200 && toggleOn.json?.enabled === true && afterOn.json?.enabled === true,
    JSON.stringify({ toggle: toggleOn.json, read: afterOn.json }));
  const toggleOff = await call({ method: 'POST', path: '/memory-panel/session-capture-toggle', body: { root: vault, enabled: false } });
  const afterOff = await call({ method: 'GET', path: '/memory-panel/session-capture' });
  check('routes: /session-capture-toggle can turn it back off',
    toggleOff.status === 200 && afterOff.json?.enabled === false, JSON.stringify(afterOff.json));

  const captureRun = await call({ method: 'POST', path: '/memory-panel/session-capture', body: { root: vault } });
  // `captured` here is the ARRAY of sessions just written (the GET route reports
  // the numeric `count`); no session logs exist in this fixtures vault, so it is
  // empty — asserting the list shape pins the contract the panel reads.
  check('routes: POST /session-capture runs and returns the captured list',
    captureRun.status === 200 && captureRun.json?.ok === true && Array.isArray(captureRun.json.captured),
    JSON.stringify({ status: captureRun.status, captured: captureRun.json?.captured }));

  // `archiveOldEpisodes` ages by file MTIME (not by the date in the name), so the
  // fixture is back-dated explicitly: a fresh file would never be "older than 90
  // days", and asserting moved===1 against the wall clock would rot.
  const oldEpisode = join(vault, '.deepseek', 'memory', 'episodes', '2026-01-01-old.md');
  writeFileSync(oldEpisode, '# 旧事件\n', 'utf8');
  const longAgo = new Date(Date.now() - 200 * 86400000);
  utimesSync(oldEpisode, longAgo, longAgo);
  const freshEpisode = join(vault, '.deepseek', 'memory', 'episodes', '2026-09-10-new.md');
  writeFileSync(freshEpisode, '# 新事件\n', 'utf8');
  const archEp = await call({ method: 'POST', path: '/memory-panel/archive-episodes', body: { root: vault, maxDays: 90 } });
  check('routes: /archive-episodes moves the aged episode and keeps the fresh one',
    archEp.status === 200 && archEp.json?.moved === 1
    && !existsSync(oldEpisode) && existsSync(freshEpisode)
    && existsSync(join(vault, '.deepseek', 'memory', 'episodes', 'archive', '2026-01-01-old.md')),
    JSON.stringify({ status: archEp.status, moved: archEp.json?.moved }));
  const archEpDefault = await call({ method: 'POST', path: '/memory-panel/archive-episodes', body: { root: vault } });
  check('routes: /archive-episodes falls back to 90 days when maxDays is not a number',
    archEpDefault.status === 200 && archEpDefault.json?.moved === 0 && existsSync(freshEpisode),
    JSON.stringify({ moved: archEpDefault.json?.moved }));
  // ── 5. the panel's own CLIENT half: dropdown data source + who carries the token ──
  //
  // 2026-09-26 real-machine failure: inside the sidebar (the proxied dsh web frontend)
  // every /memory-panel/* call from the client half answered 403 `forbidden: bad or missing
  // token`, because that half is a browser module and never sends the token (it cannot:
  // the token is minted per plugin load and injected into the dsh process env). The
  // proxy sits in the middle and holds it, so the proxy stamps `x-dsh-token`.
  //
  // The second, quieter consequence of the same 403 is why the "笔记 vault" field was a
  // free-text box: /memory-panel/workspaces answered 403, so the client's workspace list
  // stayed empty and its dropdown branch never rendered. Both are asserted here — the
  // data source behaviourally, the proxy stamping at the artifact level (the proxy lives
  // in the generated main.js and cannot be imported by a test).
  setEnv('s3cret-token', vault);
  const wsList = await call({ method: 'GET', path: '/memory-panel/workspaces', headers: { 'x-dsh-token': 's3cret-token' } });
  check('routes: /workspaces answers the workspace list (the vault dropdown\'s data source)',
    wsList.status === 200 && wsList.json?.ok === true && Array.isArray(wsList.json?.workspaces) && wsList.json.workspaces.length > 0,
    JSON.stringify({ status: wsList.status, workspaces: wsList.json?.workspaces?.length }));
  const wsListNoToken = await call({ method: 'GET', path: '/memory-panel/workspaces' });
  check('routes: /workspaces is behind the same token wall (so the proxy stamp is what makes the dropdown work)',
    wsListNoToken.status === 403);

  // ── D2: the settings page's WRITES go through the same guarded routes ──────
  //
  // Until 2026-09-26 the Obsidian settings page wrote these IN PROCESS — two write paths, two trust
  // boundaries, and only one of them had tests. They now go over HTTP like everything else the panel
  // does, so the token wall, the Origin check and the SERVER-anchored root (AGENTS.md §6 trap 1) all
  // apply, and the field allowlist is asserted here because that name reaches a RegExp inside
  // `setTopField`.
  const auth = { 'x-dsh-token': 's3cret-token' };
  const configPath = join(vault, '.deepseek', 'config.md');
  const flag = await call({ method: 'POST', path: '/memory-panel/config-flag', headers: auth, body: { field: 'enabled', enabled: false } });
  check('routes: /config-flag flips an allowlisted flag',
    flag.status === 200 && flag.json?.ok === true && /^enabled:\s*false$/m.test(readFileSync(configPath, 'utf8')),
    JSON.stringify({ status: flag.status, body: flag.json }));
  const flagBad = await call({ method: 'POST', path: '/memory-panel/config-flag', headers: auth, body: { field: 'enabled2: x\nfoo', enabled: true } });
  check('routes: /config-flag REFUSES a field outside the allowlist (400, never interpolated)',
    flagBad.status === 400);
  const spoofRoot = await call({ method: 'POST', path: '/memory-panel/config-flag', headers: auth, body: { root: other, field: 'enabled', enabled: true } });
  check('routes: /config-flag ignores a caller-chosen root (writes the CONFIGURED vault only)',
    spoofRoot.status !== 500 && !existsSync(join(other, '.deepseek', 'config.md')),
    JSON.stringify({ status: spoofRoot.status, spoofed: existsSync(join(other, '.deepseek', 'config.md')) }));
  const tier = await call({ method: 'POST', path: '/memory-panel/injection-budget', headers: auth, body: { tier: 'compact' } });
  check('routes: /injection-budget accepts a known tier',
    tier.status === 200 && /^budget:\s*compact$/m.test(readFileSync(configPath, 'utf8')));
  const tierBad = await call({ method: 'POST', path: '/memory-panel/injection-budget', headers: auth, body: { tier: 'huge' } });
  check('routes: /injection-budget rejects an unknown tier', tierBad.status === 400);
  // AGENTS.md §6 asks for the "not configured" branch to be tested. What this actually pins (measured
  // 2026-09-26): with no root in the ENVIRONMENT the server still anchors to its CONFIGURED workspace,
  // so the write lands in that vault and never in a caller-chosen one. The earlier version of this
  // assertion was green for the WRONG reason — the write itself failed with ENOENT (turned into HTTP
  // 400 by the catch), which looked exactly like a refusal; once the writers create `.deepseek/`, the
  // truth surfaced as a 200.
  setEnv('s3cret-token', undefined);
  registry.items = [{ id: 'w1', path: vault, title: 'vault' }];
  const beforeNoRoot = readFileSync(configPath, 'utf8');
  const flagNoRoot = await call({ method: 'POST', path: '/memory-panel/config-flag', headers: auth, body: { field: 'enabled', enabled: true } });
  check('routes: /config-flag with no env root still resolves a SERVER-side root, never a caller-chosen one',
    flagNoRoot.status === 200 && !existsSync(join(other, '.deepseek', 'config.md')),
    JSON.stringify({
      status: flagNoRoot.status,
      // NOTE: this is false by design — with no env root the server anchors to its configured
      // workspace registry, which need not be the env vault. What the client must never be able to do
      // is CHOOSE the root, and that is what this assertion (plus the spoof case above) pins.
      envVaultChanged: readFileSync(configPath, 'utf8') !== beforeNoRoot,
      otherTouched: existsSync(join(other, '.deepseek', 'config.md'))
    }));
  setEnv('s3cret-token', vault);

  // Whole-line `//` comments are dropped first: otherwise "comment out the injection"
  // (the most likely way this regresses) would still satisfy the regexes below — the
  // same trap `check-plugin-unload.mjs` had to fix on 2026-09-26.
  const codeOnly = (text) => text.split('\n').filter((line) => !/^\s*\/\//.test(line)).join('\n');
  const built = codeOnly(readFileSync(new URL('../main.js', import.meta.url), 'utf8'));
  const clientSource = codeOnly(readFileSync(new URL('../dsh/client-panel/src/index.jsx', import.meta.url), 'utf8'));
  check('artifact: the memory-panel path matcher exists and covers the bare prefix',
    /function isMemoryPanelPath\(url\)[\s\S]{0,220}path === '\/memory-panel' \|\| path\.startsWith\('\/memory-panel\/'\)/.test(built));
  check('artifact: the path matcher ignores the query string (the token is never read from the URL)',
    /function isMemoryPanelPath\(url\)[\s\S]{0,140}split\('\?'\)\[0\]/.test(built));
  check('artifact: the proxy stamps x-dsh-token from the plugin\'s link-server token',
    /headers\['x-dsh-token'\] = panelToken/.test(built)
    && /const panelToken = this\.plugin\?\.linkServer\?\.token \?\? ''/.test(built)
    && /isMemoryPanelPath\(req\.url\)/.test(built));
  check('artifact: the client half ships a dropdown branch fed by /memory-panel/workspaces',
    /workspaces\.length > 0 \?/.test(clientSource) && /"\/memory-panel\/workspaces"/.test(clientSource));
  // D2 (2026-09-26): the settings tab's memory writes used to run IN PROCESS (`MEMORY_ADMIN.*`) — a
  // second write path with no token wall and no Origin check. These assertions are at the artifact
  // level because that block lives in the generated `main.js` and cannot be imported by a test.
  //
  // 2026-10-15: the four paths are no longer literals in the plugin — they are looked up in the
  // build-time-injected contract (`panelRoute('config-flag')`). Pinning the literals is what let this
  // copy drift (it was compared against itself); now we pin the LOOKUP NAMES, and the values come
  // from `PANEL_ROUTES` — which `check-profile-contract.mjs` holds equal to the panel's route table.
  const derivedRoutes = [...built.matchAll(/panelRoute\('([a-z-]+)'\)/g)].map((m) => m[1]);
  check('artifact: the settings page writes through the guarded routes, named from the contract',
    ['config-flag', 'capture-policy', 'session-capture-toggle', 'injection-budget']
      .every((name) => derivedRoutes.includes(name)), derivedRoutes.join(', ') || '(none derived)');
  // The negative assertion must look at the CLIENT block only: `main.js` also embeds the contract
  // module's own source (`PANEL_ROUTES = [...]`), where those same strings legitimately live.
  //
  // The anchor follows the 2026-10-15 extraction: `panelWrite` is now a one-line delegate to the
  // module-scope `panelRequest` (the panel's card buttons share it), so it is no longer an `async`
  // arrow with a body. Anchoring on the exact old text made this assertion measure an empty string —
  // i.e. it "passed" by looking at nothing. Same failure shape as the `appendedHelper` marker.
  const settingsBlock = (() => {
    const from = built.search(/const panelWrite = \(?path, body\)? =>/);
    const to = built.indexOf('const addFlagSetting');
    return from >= 0 && to > from ? built.slice(from, to) : '';
  })();
  check('artifact: the settings write path is the one under test (block located)',
    settingsBlock.length > 0, `${settingsBlock.length} chars`);
  check('artifact: the settings page no longer hand-writes route paths',
    settingsBlock.length > 0
    && !settingsBlock.includes("'/memory-panel/config-flag'") && !settingsBlock.includes("'/memory-panel/capture-policy'")
    && !settingsBlock.includes("'/memory-panel/session-capture-toggle'") && !settingsBlock.includes("'/memory-panel/injection-budget'"));
  check('artifact: an unknown route name throws instead of posting to a path nobody serves',
    /契约里没有路由/.test(built) && /PROFILE_CONTRACT\.panelRoutes/.test(built));
  // J1=B first slice (2026-10-15): the memory panel's DATA now comes from `/memory-panel/state` over the
  // proxied loopback instead of a synchronous in-process scan of the vault through the embedded engine.
  // Pinned here because the old shape was invisible in the artifact: `renderBody` looked the same
  // whether its `state` came from the loader or from the server.
  check('artifact: the panel reads its state over the guarded route, not from the embedded engine',
    /async renderBody\(body\)/.test(built)
    && /await fetchPanelState\.call\(this, this\.vaultPath\(\), this\.filter\)/.test(built)
    && !/const state = collectMemoryState\(/.test(built));
  // …and it must re-read when the VAULT changes: the audit and the agent rewrite cards behind the
  // panel's back, and nothing re-rendered before this (assessment §C6.5).
  check('artifact: the panel subscribes to vault changes (debounced) so the audit\'s writes show up',
    /vault\.on\('modify', this\.vaultChangeHandler\)/.test(built)
    && /vaultChangeTimer = setTimeout/.test(built)
    && /clearTimeout\(this\.vaultChangeTimer\)/.test(built));
  // The panel's own card buttons (✅/❌/忘掉) were the LAST in-process write path (2026-10-15): they
  // edited the card directly, with no token wall, no Origin check and no server-anchored root — the
  // exact shape D2 removed from the settings tab. They now POST the same guarded routes.
  check('artifact: the panel\'s card buttons write through the guarded routes (not in process)',
    /async feedback\(rel, action\)/.test(built)
    && /panelRoute\('archive'\) : panelRoute\('feedback'\)/.test(built)
    && /await panelRequestWithReceipt\(this\.plugin, path, body/.test(built));
  check('artifact: no in-process MEMORY_ADMIN write wrapper is left in the plugin',
    !/MEMORY_ADMIN\.setCapturePolicyMode\(/.test(built)
    && !/MEMORY_ADMIN\.setSessionCapture\(/.test(built)
    && !/MEMORY_ADMIN\.setMemoryBudget\(/.test(built)
    && !/MEMORY_ADMIN\.setMemoryConfigFlag\(/.test(built));
  // §4 P5b, the last mile: the audit computes `found` (before-writes vs after-writes) but for a while
  // only the TESTS read it — a user opening the panel saw `auditHuman`, which describes the post-write
  // vault, so "this pass archived these cards" was invisible where it mattered. Pinned as an artifact
  // because the data path cannot be seen from the report: `state.audit` carries `found` transparently
  // (`normalizeAuditForPanel` spreads the report), so only the RENDER step can go missing.
  check('artifact: the panel renders what the audit CHANGED (reads audit.found, not just the post-state)',
    /foundChangeSummary\(audit\)/.test(built)
    && /audit\.found/.test(built)
    && /found\.archivedByThisPass/.test(built)
    && /dsh-memory-audit-changes/.test(built));
  check('artifact: that write path posts to loopback with the panel token',
    built.includes('http://127.0.0.1:${port}${path}') && built.includes("'x-dsh-token': token"));
} finally {
  if (savedEnv.token === undefined) delete process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN; else process.env.DSH_OBSIDIAN_FEEDBACK_TOKEN = savedEnv.token;
  if (savedEnv.newToken === undefined) delete process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN; else process.env.DSH_MATH_MEMORY_FEEDBACK_TOKEN = savedEnv.newToken;
  if (savedEnv.vaultEnv === undefined) delete process.env.DSH_OBSIDIAN_VAULT; else process.env.DSH_OBSIDIAN_VAULT = savedEnv.vaultEnv;
  if (savedEnv.wsEnv === undefined) delete process.env.DSH_WORKSPACE_ROOT; else process.env.DSH_WORKSPACE_ROOT = savedEnv.wsEnv;
  rmSync(vault, { recursive: true, force: true });
  rmSync(other, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok).length;
console.log(`__CHECKS__ ${results.length - failed}/${results.length}`);
console.log(`\npanel-routes: ${results.length - failed}/${results.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);
