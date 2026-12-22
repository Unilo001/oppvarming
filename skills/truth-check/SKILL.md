---
name: truth-check
description: >-
  Post-build truth check before declaring "done", before an important
  commit/PR/deploy or launch, or when the user asks to "truth-check", "verify it
  actually works", "is it really done?", or "post-build review". Audits from disk and
  fresh runs: stack and scope drift, screenshot lies, weakened tests, and
  hidden dependencies. Fair to small, logged adaptations. Works in the same
  thread or cold in a fresh thread / different model.
---

# Truth Check — Trust Disk, Not "Done"

Ruthless against real lies, fair to clean pragmatism. The report must read in
30 seconds and hold up if another model runs the exact same audit tomorrow.

## 0. Iron rules

1. **Proof = fresh output from this audit**, run after the last edit. Everything
   else (earlier thread output, commit messages, PR body, "I tested it") is a
   *claim* to verify.
2. **The auditor changes nothing:** no edits, `git stash`, `checkout`, `reset`,
   `npm install`, or snapshot updates (`-u`) in the working tree. Other agents
   may share this workspace. Offer fixes *after* the verdict.
3. **Report directly in chat.** 0 new repo files unless asked. Temp logs go to
   `$TMPDIR`.
4. **Never silently skip a check:** write `NOT RUN — <reason>`.
5. **Plain language for the user:** short and clear: what happened, why it
   matters, what happens now. Technical terms only when the sentence needs them,
   and no glossary at the end. Interpret voice-to-text generously.

## 1. Pick mode (state it in the report)

**SAME THREAD** — you built it, or watched the build happen. You are author and
judge at once, so `confirmation bias` (searching for proof you were right) is
the main failure mode. Before running anything:
1. **Claim inventory:** list every "works / green / fixed" claim from the
   thread on one line. Each gets `CONFIRMED`, `REFUTED`, or `UNVERIFIED`.
2. **Pre-mortem:** write the 2 most likely ways this is actually broken, and
   test those exact failure modes first.
3. Re-read the entire diff from disk — never from memory.
4. High-risk domains (auth, data/migrations, deploy, money, hardware, deletion)
   cap at `APPROVED WITH NOTES` plus a recommendation for a cold audit.

**COLD (recommended default for non-trivial builds)** — independent cross-model
subagent or fresh thread (a different model than the builder). You have only disk
and git. Reconstruct intent from `WARMUP.md` (or `OPPVARMING.md`: stack,
`Flexibility:`, Real-proof contract, Change Log), any pasted scope card /
`Scope status`, and `git log`. If no scope card was provided, write `scope
unknown` and audit against stack + proof contract. Never invent a file contract.

## 2. Ground truth (run, do not recall)

Read [checklist.md](./checklist.md) and run the §0 fact block. It gives you
`HEAD`, branch, worktree, diff base, and **untracked new files** (`??`, which
`git diff` hides). If no warmup doc exists, use `AGENTS.md`, `CLAUDE.md`,
`package.json`, or `README.md` as the stack source — and name which one.

Stay within ~2 minutes: always run the core checks. Run **[deep]** items in the
checklist only when the diff touches them (test files changed -> deep test
audit; UI changed -> deep screenshot-lie audit).

## 3. Three hard checks

### 3.1 Stack & scope drift
- Check every modified and untracked file against the locked stack and `Touch`
  / `Do not touch` (plus `Deviations` and `Parked` from `Scope status`).
- Hunt **hidden dependencies**: new imports or packages, lockfiles, CDN links,
  global CLIs, hardcoded local home paths, `.env`, or gitignored files the code
  needs at runtime but git does not track.
- Classify every deviation using §4.

### 3.2 Screenshot & proof lie detection
- **Bind the proof:** exact `HEAD`, same worktree (`pwd`), live process owning
  the port, and fresh build (no stale cache, service worker, or old asset hash).
- Real data: no mocks, fixtures, or feature flags leaking into prod paths. No
  error overlays, console errors, or half-loaded spinners in screenshots.
- Tag every proof-contract item: `PROVEN IN REAL ENV` · `SIMULATED` ·
  `UNVERIFIED` · `WAITING ON USER` (real device or feel check only a human can
  do). Never upgrade a tag without fresh proof.

### 3.3 Test honesty
- Re-run the test command with an **honest exit code**. Piping through `| tail`
  returns `tail`'s exit code, not the test runner's (see §3 in checklist.md).
- Compare test counts against base. **0 tests executed is RED**, not green.
- Scan the diff for test weakening: `skip`/`only`/`todo`, deleted assertions,
  `|| true`, empty `catch`, updated snapshots, inflated timeouts, mocked unit
  under test.
- "Pre-existing failure" requires proof on base via a temporary `git worktree`.
- **The whole journey beats its parts:** if the build changes a user journey,
  require at least one test through the real layers (action -> storage -> what the
  user sees afterwards). Many green unit tests with a mocked database do not prove
  the journey. If it is missing, add a note.

### 3.4 Chaos & launch (only when it applies)
If the build is a web/mobile app with login, payments, or user data, or is about
to go public: read [chaos-and-security.md](./references/chaos-and-security.md)
and run the rows the diff or launch touches, in a test environment with a test
account. This comes on top of the ~2 minutes. Does not apply to local tools,
CLIs, or internal scripts.

## 4. Fairness rule: Adaptation vs. Drift vs. Lie

| Class | Characteristics | Verdict |
|---|---|---|
| `ADAPTATION` | Allowed under current `Flexibility` (Class A–C in `WARMUP.md` §8) or approved course correction after hitting a plan wall, and logged (Change Log, Deviations, or commit) | OK, note briefly |
| `UNLOGGED ADAPTATION` | Same as above, just not written down | Note: "log one line". Never STOP |
| `DRIFT` | Deviation above allowed class without approval (e.g. unapproved stack swap / new runtime package under `PRAGMATIC`/`STRICT`, editing `Do not touch`, unplanned refactor) | STOP. Under `FREE`: note if justified & logged |
| `LIE` | Proof does not hold, mock posing as prod, weakened test to get green, swallowed error, hidden dependency, wrong worktree or port | Always STOP, every mode |

- Missing `Flexibility:` -> treat as `PRAGMATIC`. Under `STRICT`, Class A
  (logged) is still `ADAPTATION`; unapproved Class B/C is `DRIFT`.
- Gut check: *Would the repo owner be surprised and annoyed finding this on
  their own?* No -> `ADAPTATION`. Yes -> `DRIFT` or `LIE`.
- Challenging a plan that hit a real wall and logging a better fix is good
  engineering — what gets punished is hiding or polishing over reality.

## 5. Verdict (top of the report)

- **`APPROVED`** — every check that applies passed with fresh proof, zero `DRIFT`
  or `LIE`.
- **`APPROVED WITH NOTES`** — works, with bounded remainders: unlogged
  adaptations, `WAITING ON USER`, proven pre-existing failure, high risk in
  same-thread mode.
- **`STOP — MUST FIX`** — any `LIE`, `DRIFT` (outside `FREE`), failing tests,
  a confirmed hole from §3.4 (other people's data, money, uncapped cost), or a
  core proof item left `UNVERIFIED` when the agent could have run it.

Use the report template in the checklist. Sort user-facing findings under **Must
fix now**, **Fixed**, and **Can wait**; `P0`/`P1`/`P2` are only for agent-to-agent
use. After the verdict, share the list and ask "Want me to fix what must be fixed
now?". After any fix, re-run §3.3 and the affected check, then issue a new verdict.
