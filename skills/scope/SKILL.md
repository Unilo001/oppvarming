---
name: scope
description: >-
  Fast in-chat scope card before any new task, feature, bugfix, or refactor in
  an EXISTING repo. Trigger automatically when asked to add, change, fix,
  build, or refactor something ("add", "implement", "fix", "build", "refactor")
  or when asked to "scope" a task. Fast-path with no card for typos,
  copy/comment edits, local fixes of a few lines in one file, and pure
  questions/explanations with no file edits. Locks goal, Touch/Do-not-touch
  files, stack, real proof, and whether to run immediately or wait for "go".
  Not for brand-new projects (use project-warmup) or post-build audits (use
  truth-check).
---

# Scope — Bound the Task Before Editing

A tiny in-chat scope card before the first edit: locks goal, file boundaries,
stack, and real proof so tasks do not slide into `scope creep` or drift off
stack. Should take seconds, never minutes — and never freeze work unnecessarily.

## 1. Pick tier first (silently, without announcing it)

| Tier | When | Output |
|---|---|---|
| **Fast-path** | Question, explanation, or review with no file edits · typo, copy, comment · local 1-file fix <= ~3 lines with no new dependency or contract change · user says "skip scope" | No card. Do not mention `scope`. Just do the task. |
| **Mini** | 1–3 files in one module, none of B–E in §4 | 1 line: Goal · Touch · Proof + run line |
| **Full** | >= 4 files, multiple modules, UI/device/real env, new pattern, any of B–E, or user explicitly invokes `scope` | 4 blocks per [template.md](./template.md) |

- Doubt between two tiers -> pick the **lower** one. The stop rules in §4 catch
  risk regardless of tier, so the tier itself never needs to be "cautious".
- Brand-new project (empty repo, new idea, `BRIEF.md`) -> switch to
  `project-warmup`. An existing repo without `WARMUP.md` is *not* new.

## 2. Quick check (max ~5 file reads before the card)

1. **`WARMUP.md` (or `OPPVARMING.md`) exists:** read only `Status`, locked
   stack, `Flexibility`, and the real-proof contract. Do not re-read the whole
   document.
2. **No warmup file** (normal in older repos): do not stop, do not create one,
   do not run `project-warmup`. Infer the active stack from manifests and rules
   (`package.json`, `pyproject.toml`, `Cargo.toml`, `platformio.ini`,
   lockfiles, `AGENTS.md`/`CLAUDE.md`). Write `Stack: inferred from <file>` —
   what is in the manifest *today* is the lock. `Flexibility` = `PRAGMATIC`.
3. Read or search (`rg`) only the files the task touches — enough to list real
   paths in **Touch**. No codebase tour.

## 3. The card — in chat, never saved as a file

Write the card directly in chat (0 new repo files unless asked). Keep a Full
card under ~12 lines. **Plain language:** keep user-facing summaries short and
concrete (what happened, why it was a problem, what is being done). No jargon
walls, raw function names, or regex. Use at most 1–2 technical terms naturally
in text — no tacked-on glossary box at the end. Interpret voice-to-text
generously.

1. **Goal:** one sentence stating what is true when done. **Out of scope:** the
   1–2 most tempting "while we're here" additions.
2. **File contract:** **Touch:** exact paths (mark new files `(new)`). **Do not
   touch:** 1–3 nearby files you might *actually* be tempted to edit — not a
   random list. No real temptation -> `—`.
3. **Risk, stack & delegation:** what can concretely break · `Stack: OK` /
   violation · `Flexibility` · **Delegation:** do directly (Mini / 1–2 files)
   or delegate deeply to the right specialist subagent (often on Full: broad
   build, surgical hard core, parallel research, or perf grinding) with a
   **deep, self-contained brief** (goal, `Touch`/`Do not touch`, contracts,
   `edge cases`, runnable check). Never let two parallel workers share a file.
4. **Real proof:** command or real-env check + expected result (`node --test`
   -> `0 fail`; browser shows X after clicking Y). If no test covers the
   change, say so and add a `regression test` to Touch — or name the manual
   check the user must run. Never "looks good".

**Feature + refactor:** one card = one type of change. If a feature requires
`preparatory refactoring` first, split into two steps in the same card:
*Step 1 refactor* (proof: existing tests pass **unchanged**) -> *Step 2
feature*. Never mix both silently in one diff.

## 4. Run or wait — last line of the card is always one of two

- **`▶ Running now.`** — default. If none of A–F apply, start building in the
  same turn without asking.
- **`⏸ Waiting for "go": <letter> — <reason>`** — only when at least one hits:
  - **A Plan only:** user asked for a plan/scope/estimate ("don't code yet",
    "plan first"), or harness is in plan / read-only mode.
  - **B Stack violation:** new runtime dependency, framework, language, or
    external service outside the lock.
  - **C Irreversible or shared:** data model / `schema migration`,
    auth/secrets/payments, deploy/publish/push, deleting files or user data,
    external messages, money/hardware.
  - **D Genuine ambiguity:** two reasonable interpretations yield a *different
    Touch list*. Ask 1–3 questions, recommended answer first.
  - **E Too large:** > ~8 files or > 2 modules -> propose splitting.
  - **F `Flexibility: STRICT`.**
- Never `⏸` "just to be safe". If you cannot point to a letter, the answer is
  `▶`. Fast-path never overrides C.
- After "go": do not rewrite the card — just build.
- **As a subagent/delegate** (no human to wait on): the brief is approval. If
  A–F triggers: build everything else, skip that part, and return the card +
  question to the parent agent.

## 5. In flight — agile, not blind obedience

When you discover something new mid-build, sort it into one of three buckets:

1. **Necessary + small -> do it, log it.** Needed for the goal, stays inside
   the stack, no public contract change, and <= 1 new file + ~20 lines outside
   Touch (e.g. helper file, type/import tweak in neighbor, updated fixture).
   `PRAGMATIC`: keep going, note under "Deviations". `FREE`: same without the
   20-line cap. `STRICT`: one-line check-in first.
2. **Nice-to-have -> do not do it.** Cleanup, another bug, "while we're here"
   refactor -> record under "Parked" in the final reply. That is the release
   valve: you do not need to fix it to remember it.
3. **Necessary + large -> challenge the plan, do not hack around it.** If the
   plan or stack hits a real wall (B–E: new package, architecture limit, shared
   contract) or would require weakening/skipping a test: **never force a bad
   workaround just to obey the card.** Show `Scope-delta` from template.md
   (what broke + better proposal) and wait for "go" — under `FREE` (excluding
   C or weakened tests), solve it directly and log under Deviations.

A new request from the user mid-task = approved extension: one line
`Scope +: ...`, check A–F on the addition, continue.

## 6. Final reply

- **Mini and Full:** end with `Scope status` from template.md in plain language
  (what was done, proof *actually executed*, Deviations, and Parked — no jargon
  walls, raw function names, or tacked-on glossary box). Omit empty fields.
- **After Full:** add one final line: `Next: independent truth-check (ideally a
  cross-model subagent or fresh thread with Scope status).` The actual audit
  belongs there, not here.
