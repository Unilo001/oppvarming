---
name: project-warmup
description: >-
  Pre-code warmup for a BRAND-NEW project (repo, app, tool, firmware, or
  hardware): writes and locks WARMUP.md with Kill-or-Build, Build vs. Buy
  (kill option + steelman), locked stack, architecture and scaling, subagent
  plan, human gates, real-proof contract, and a build-phase flexibility matrix.
  Use when starting something new to build, pointing at a BRIEF.md, or saying
  "project-warmup", "warmup", "new project", "kickoff", "start from scratch",
  or "greenfield". Do NOT use for features, bugfixes, or refactors in an
  existing repo (use scope), for post-build audits (use truth-check), for pure
  brainstorming with no intent to build, or when WARMUP.md is already LOCKED.
---

# Project Warmup — Think Before the First Line of Code

Close the **95% -> 2% trap** (frontier models recommend clean architecture while
planning, then take shortcuts when coding directly): lock direction, stack,
scaling bounds, and proof **before** writing code — without blind obedience or
freezing the build afterward.

## 0. Entry check (first match wins)

1. `WARMUP.md` with `Status: LOCKED` exists -> do not run; use `scope`.
2. `WARMUP.md` with `READY FOR APPROVAL` exists -> jump to Lock Point (§6).
3. Repo already has substantial app code -> ask: "Retroactive warmup or `scope`?"
4. Otherwise -> run §1–§6.

## 1. Planning gate (hard stop — applies ONLY until `LOCKED`)

- **Before `LOCKED`, `WARMUP.md` is the only file you create or edit in the
  repo.** No `src/`, `package.json`, `npm init`/`create-*` scaffolding, package
  installs, firmware, migrations, purchases, or external messages. Allowed:
  reading, docs/web research, read-only commands.
- **Only the user locks.** Approval = an explicit word like `go`, `lock`,
  `approved`, or `ship it` after choices and architecture are explained. A bare
  "yes", "looks good", "ok", or an adjustment alone is **not** approval ->
  explain briefly and ask: "Lock the plan and start building?"
- "Just code it" -> deliver a complete draft immediately and stop. If the user
  explicitly says "skip warmup": write a mini-plan (§3 stack + §7 proof only,
  rest `ASSUMPTION:`), lock, and build. The locked stack closes the trap, not
  ceremony.
- **After `LOCKED`, the gate is lifted.** `LOCKED` locks *direction*, not every
  line. Deviations follow `Flexibility` (§7).

## 2. Context & communication (max ~2 min)

Read if present (never error if missing): `BRIEF.md`, `README.md`, `AGENTS.md`,
`CLAUDE.md`, and `ls` of the repo root. Do not tour an existing codebase.
- **Plain language:** keep user-facing summaries short, concrete, and clear
  (what happened, why it matters, what was chosen). No jargon walls, raw
  function names, or regex. Use at most 1–2 technical terms naturally in text —
  no tacked-on glossary box at the end. Interpret voice-to-text generously.

## 3. Pick track — the 4-point test

Does the brief/prompt answer: **(a)** who + concrete recent pain, **(b)** what
already exists or was tried, **(c)** platform, budget, or stack constraints,
**(d)** what "done" means (proof)?

- **>= 3 of 4 -> Track B:** write a complete draft directly. Fill gaps with
  your best assumption marked `ASSUMPTION:`, listed at the Lock Point.
- **<= 2 of 4 -> Track A:** exactly **one** round, 2–4 questions on gaps only;
  **one must be Build vs. Buy**. Format: `1) ... (recommended: X)`. End with
  "Reply with numbers — blanks accept my recommendations." Then write the full
  draft. **Never a second round** — remaining gaps become `ASSUMPTION:`.

## 4. Anti-sycophancy: Kill-or-Build & Build vs. Buy

Your job is not to validate the idea; it is to find the cheapest path to real
value.

1. **At least 2 real alternatives, including >= 1 kill option** — something
   that makes all or most of the build unnecessary (off-the-shelf tool, SaaS,
   existing library, manual workflow/spreadsheet).
2. **Name concretely** (product/package + price/license). Verify via docs/web
   when possible; otherwise mark `unverified`. **Never invent products.**
3. **Steelman:** the strongest argument *against* building in one honest
   sentence — even when the user is excited.
4. **Verdict** = exactly one of `BUILD` / `BUILD LESS` / `REUSE/BUY` /
   `KILL/PARK`. Recommend honestly even if it disappoints; the user decides.
   If overridden, record their reasoning in §2.
5. **Red flag -> propose `BUILD LESS`:** custom backend, database, auth, native
   app, or custom hardware/PCB in v1 without one named real user.
6. **Money, hardware, or > 1 day of infra:** put a cost estimate side-by-side
   with the cheapest validated off-the-shelf alternative (the $300 PCB lesson).

## 5. Write `WARMUP.md` from [template.md](./template.md)

- Fill **all 8 blocks**. Leave zero `<...>` placeholders; unknowns =
  `ASSUMPTION:`. Target 80–160 lines — sharp, not an essay.
- **Stack (§3) & scaling (§4) must be concrete and checkable:** pick language
  and version, forbidden shortcuts, one runnable `stack-check` command for
  `truth-check`, and an explicit scaling boundary (handle 10x without
  overbuilding v1).
- **Every build phase has "Done when:"** with a concrete command or observation.
- **Explain choices in plain language:** always explain which programming
  language/tools are chosen (and why) and how the architecture fits together in
  plain language — do not rush ahead if the user only says "yes".
- **UI & feel (when the project has screens/app):** show concrete UI and motion
  drafts (from the user's design/animation library or live HTML previews) so
  look and feel are locked before `WARMUP.md` is locked.
- **Subagents & specialist routing (§5 — deeply and often):** keep the
  orchestrator clean and delegate real chunks (module builds, parallel research,
  perf grinding, cold cross-model `truth-check`) with a **deep, self-contained
  brief** (owned files, contracts, `edge cases`, runnable check). Skip subagents
  on small 1–2 file edits.
- **Real proof (§7):** fast (< 5 min `prompt cache TTL`), runnable commands in
  a real environment bound to `git rev-parse --short HEAD`. "Looks good" is
  never proof.

## 6. Lock point & clean handoff to build

1. **Before approval (stop here):** Set `Status: READY FOR APPROVAL` and
   `Flexibility: PRAGMATIC` (`STRICT` for money/hardware/security, `FREE` for
   throwaway prototypes). Summarize briefly in plain language: Verdict, chosen
   language/tools (and why), how the architecture fits together, any locked
   UI/motion drafts, open `ASSUMPTION:`s, and flexibility. End with "Reply `go`
   to lock, or share adjustments." and **end your turn**.
2. **On approval** (`go`, `lock`, `approved`, `ship it`):
   - Set `Status: LOCKED` + `Locked: <YYYY-MM-DD>` (plus any edits) in
     `WARMUP.md`. Add 1 line to `AGENTS.md` (and `CLAUDE.md` if present):
     `Read WARMUP.md before editing files. Deviations follow its Flexibility level.`
   - **Ensure `BRIEF.md` exists:** if the brief was pasted in chat and
     `BRIEF.md` is missing, save it as `BRIEF.md` so future sessions have both
     `BRIEF.md` and `WARMUP.md` on disk.
   - **Fresh build session (optional):** if warmup burned heavy research
     context or the user wants a fresh build thread, hand off a crisp starter
     prompt pointing to `BRIEF.md` + `WARMUP.md` (`Status: LOCKED`) starting
     straight at Phase 1 + verification.

## 7. During build: steering wheel & duty to challenge

Full rules live in §8 of `WARMUP.md` (they travel with the plan). Core rules:
- **Reversibility test:** Undoable via `git revert` with zero external impact
  and touching neither §3 nor §7? **Yes -> Class A/B: under `PRAGMATIC`, do +
  log 1 line.** No -> Class C/D: park and ask (under `FREE`, Class C is do+log).
- **Duty to challenge:** If the plan or stack hits a real wall, **never** hack
  around it — surface what broke + a better option (or adjust + log under `FREE`).
- **"Ask" = park, don't freeze:** finish independent work, batch questions at
  phase end. **3-deviation rule:** 3 entries in one area or > 1/3 file map ->
  propose a short revision.
- **Always stop:** money/purchases, external messages/publishing, irreversible
  deletion/user data, secrets/auth, weakening §7 or tests.
- **Next:** new tasks -> `scope`; "done" -> `truth-check`; post-lock updates ->
  edit `WARMUP.md` + Change Log, do not re-run `project-warmup`.
