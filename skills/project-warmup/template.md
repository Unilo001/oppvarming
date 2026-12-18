# WARMUP: <Project name> v1

> **Status:** `READY FOR APPROVAL` *(only the user locks -> `LOCKED` via "go" / "lock" / "approved")*
> **Flexibility:** `PRAGMATIC` *(`STRICT` / `PRAGMATIC` / `FREE` — governs deviations during build, see §8)*
> **Verdict:** `<BUILD | BUILD LESS | REUSE/BUY | KILL/PARK>`
> **Date:** YYYY-MM-DD · **Locked:** —
> **Project:** `<absolute path to repo>`
> **Goal:** <1–2 sentences: what v1 delivers for one named real user.>

> **To the build agent — read this first:**
> 1. Before `LOCKED`: zero application code. Only this file may be edited.
> 2. After `LOCKED`: build. This plan is a steering wheel, not a straitjacket — solve small deviations autonomously and log them (§8).
> 3. **No blind obedience:** if the plan hits a real technical wall (language, package, scaling), never force a bad workaround — challenge the plan (§8) while finishing all independent work.
> 4. "Done" = §7 passed in a real environment. Never "looks good".

---

## 1. 60-second Kill-or-Build filter

1. **Who has this problem, and when did it last happen?** <Named person/team + concrete recent incident. Not "someone probably needs this".>
2. **What happens today, and what does it cost?** <Current workflow + real cost in time, money, or quality.>
3. **Will we still care in 4 weeks, once the fun of building wears off?** <Honest yes/no + why. No -> `KILL/PARK`.>
4. **15-minute non-code reality check:** <Fastest check proving the need before days of code or hardware.>

---

## 2. Build vs. Buy check

*(At least 2 real alternatives, including >= 1 kill option that makes all or most of the build unnecessary. Never invent products.)*

| Alternative | Type | Price / license | Verified? | What it gives for free | Decision for v1 |
|---|---|---|---|---|---|
| `<Tool / library / off-the-shelf 1>` | <off-the-shelf / SaaS / library / manual> | <$ or MIT/Apache> | <URL / `unverified`> | <strength> | <use / drop + why> |
| `<Kill option: alternative that removes the build>` | <...> | <...> | <...> | <...> | <...> |

- **Strongest argument AGAINST building (`steelman`):** <One honest sentence.>
- **If money / hardware / > 1 day of infra:** <Estimated cost to build vs. cheapest validated off-the-shelf option.>
- **Explicitly NOT building in v1:** <Cut list — custom backend, DB, auth, native app, custom PCB...>
- **Actually building in v1:** <Smallest sharp core that delivers real value.>
- **Did the user override the recommendation?** <No / Yes: rationale in user's words.>

---

## 3. Locked technical stack (closes the 95% -> 2% gap)

*(Anything not listed here is unapproved by default. If the stack hits a genuine wall during build, use the duty to challenge in §8 instead of hacking around it.)*

- **Language & runtime (exact version):** `<e.g. Node 24 ESM / TypeScript 5.x strict / Python 3.12 / Rust 1.8x>`
- **Frameworks & packages (exact):** `<pkg@version, ... — or "0 runtime dependencies">`
- **Storage / state:** `<local files / SQLite / stateless — and where data lives>`
- **Runs where:** `<browser / local CLI / Cloudflare Worker / ESP32 / mobile>`
- **Forbidden shortcuts:** `<e.g. no ORM, no extra UI framework, no mock data in prod paths>`
- **Stack check (runnable, used by `truth-check`):** `<command that fails if stack is violated>`

---

## 4. Architecture, scaling, contracts & file map

*(Write in clear, plain language. Use at most 1–2 technical terms naturally in text — no glossary at the bottom.)*

```text
<repo-root>/
├── WARMUP.md
├── <module-1>/     # <Responsibility>
├── <module-2>/     # <Responsibility>
└── tests/          # <Verification>
```

- **Module boundaries (`separation of concerns`):** <What stays separate, and what leaks if mixed.>
- **Data contracts (`interface` / `schema`):** <Exact input/output across modules + invalid-input handling.>
- **Scaling & growth bounds:** <How the design handles 10x data/users/files (and what we deliberately do NOT overbuild in v1).>
- **Error handling:** <What must `fail fast` vs. degrade gracefully when env/data is missing.>
- **Build phases:**
  1. **Phase 1 — Skeleton & contract:** <What> · **Done when:** `<command/observation>`
  2. **Phase 2 — End-to-end real flow:** <What> · **Done when:** `<command/observation>`
  3. **Phase 3 — Hardening & proof:** <What> · **Done when:** §7 passes.

---

## 5. Subagent, model & delegation plan (deep & quota-smart)

- **Default mode — Orchestrator + deep specialist delegation (often, not always):**
  - **Orchestrator** (highest `coherency` model): owns plan, file boundaries, integration, and §7 — keeps its own context window clean.
  - **Delegate OFTEN** real work chunks (module builds, parallel research, performance optimization, independent cross-model `truth-check`) to the specialist worker/model best matched to the task and available quota (high-throughput builder for broad implementation, surgical frontier specialist for the hardest core/bugs, high-coherency model for performance/audit, dedicated unblocker only when stuck).
  - **NOT always:** handle small, tightly coupled 1–2 file edits directly when writing a brief costs more than making the edit.
- **Deep subagent brief contract (required for every delegation):**
  1. Exact goal + relevant excerpt of the locked stack and data contracts from §3–§4.
  2. File ownership: exact `Touch` paths + explicit `Do not touch`. **No two parallel subagents edit the same file.**
  3. Known `edge cases` and error-handling rules the worker must cover.
  4. Exact verification command the subagent must run and report fresh exit code from before replying.
  5. Stop rules (return questions instead of guessing) + **`P0/P1/P2` severity tags** on every review so highly `steerable` builders do not chase minor nitpicks.
- **Cost & cache hygiene:** never "save money" by running a weaker model on `max` reasoning (it burns more tokens and cost than a stronger model); write deterministic scripts instead of small-model loops for bulk work; keep local test suites fast (< 5 min `prompt cache TTL`).

| Role / specialist profile | When / task type | Owns only these files | Deep brief deliverable | Done when |
|---|---|---|---|---|
| Orchestrator (`<high-coherency model>`) | Planning, integration, final §7 | `WARMUP.md`, integration glue | Deep briefs + final §7 proof | §7 passes |
| Primary builder (`<high-throughput coder>`) | Broad features / multi-file modules | `<exact files/dirs>` | Production code + tests | `<test cmd>` |
| Hard-problem specialist (`<frontier coder>`) | Hardest core logic / tricky bugs | `<exact files>` | Precision implementation + edge tests | `<test cmd>` |
| Independent `truth-check` (`<cross-model>`) | Cold post-build audit | *(read-only — 0 file edits)* | Verdict + `P0/P1/P2` fix list | `APPROVED` |

---

## 6. Human-in-the-loop gates

- **Gate 1 — Lock the plan (now):** User reviews, adjusts, and says `go`.
- **Gate 2 — Mid-build (§8 stops only):** <Where human taste/judgment is required: UX feel, spend, external send, real device.>
- **Gate 3 — Real usage test:** <Concrete 5-minute test the user runs after build.>
- **Autonomous between gates:** <Everything else: coding, tests, in-stack refactors, Class A/B deviations per §8.>

---

## 7. Real-proof contract (never "looks good")

The build agent may not declare done until every row is executed and documented. Rows may only be weakened with explicit user approval.

| # | Proof | Command / environment | Run by |
|---|---|---|---|
| 1 | Automated tests pass | `<exact test command>` -> exit `0` + pass count | Agent |
| 2 | Real environment on active commit | `<real browser without mocks / simulator / real device / real files on disk>` + `git rev-parse --short HEAD` | <Agent / User> |
| 3 | Negative test (`edge case`) | `<invalid input that must be rejected>` | Agent |
| 4 | Stack held | Stack check from §3 -> PASS | Agent |
| 5 | Clean delivery | `git status` clean, Change Log updated | Agent |

---

## 8. Lock point, flexibility matrix & change log

**Lock (Gate 1):**
- [ ] User explicitly said `go` / `lock` / `approved` (not just "looks good").
- [ ] `Status` is `LOCKED` and `Locked:` date is set.
- [ ] Zero `<...>` placeholders left, and no open `ASSUMPTION:` affecting §3 or §7.

Stop here until the user replies. **The hard gate applies only until `LOCKED`** — afterward, build and handle deviations via:

**Reversibility test (determines class):** Can the deviation be undone via `git revert` with zero external impact, touching neither §3 nor §7? Yes -> Class A/B. No -> Class C/D.

| Class | Examples | `STRICT` | `PRAGMATIC` | `FREE` |
|---|---|---|---|---|
| **A. Micro / plan typo** | helper file, better filename, fixing wrong path/command/API in plan | Do + log | Do + log | Do + log |
| **B. Internal** | new internal module, split/merge modules, internal contract tweak, phase reorder | Ask | Do + log | Do + log |
| **C. Stack / scope / real wall** | any §3 change, language/library swap, scaling revision, new feature outside "building in v1", external contract change | Ask | Ask | Do + log |
| **D. Always stop** | money/purchases, external messages/publishing, irreversible deletion/user data, secrets/auth, weakening §7 | Ask | Ask | Ask |

- **"Ask" = park, don't freeze:** skip the deviating step, finish everything independent of the answer (a clearly marked `stub` is fine, never counts as proof), and batch questions at phase end: *"Plan said X. Problem: Y. Recommend Z (alt W). OK?"*
- **No blind obedience (duty to challenge):** if the plan or locked stack hits a real technical wall, **never force a bad workaround just to obey the plan.** Surface what broke + a better option (Class C — or fix + log directly under `FREE`), and update `WARMUP.md` once the new path is chosen.
- **As a subagent with no human:** "Ask" = finish the rest and return the question to the parent agent.
- **3-deviation rule:** 3 log entries in one area, or > 1/3 of the file map changed -> the plan is wrong. Propose a short revision of that section; user approves only that section.
- **Never:** use flexibility to skip §7, weaken/skip tests, or pretend the plan was followed. Unlogged deviations = `DRIFT` in `truth-check`.

### Build Change Log

*Format:* `- YYYY-MM-DD · <A|B|C|D> · Plan: <X> -> Done: <Y> · Because: <Z> · <autonomous | user-approved>`

- *(No deviations yet)*
