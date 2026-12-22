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

*(At least 2 real alternatives, including >= 1 kill option that makes all or most of the build unnecessary, plus at least one active search for open-source projects/components we can reuse before building from scratch. Never invent products.)*

| Alternative | Type | Price / license | Verified? | What it gives for free | Decision for v1 |
|---|---|---|---|---|---|
| `<Tool / library / open source 1>` | <off-the-shelf / open source (reuse/fork/parts) / SaaS / library / manual> | <$ or MIT/Apache/GPL> | <URL / `unverified`> | <strength> | <use / borrow parts / drop + why> |
| `<Kill option: alternative that removes the build>` | <...> | <...> | <...> | <...> | <...> |

- **Strongest argument AGAINST building (`steelman`):** <One honest sentence.>
- **If money / hardware / > 1 day of infra:** <Estimated cost to build vs. cheapest validated off-the-shelf option.>
- **Open source we reuse / borrow parts from:** <Repo/package + license + maintenance status + which part we reuse, or "None suitable found (searched: <queries>)".>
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

*(Write in clear, plain language.)*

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
  1. **Phase 1 — Skeleton & contract:** <What> · **Parallel tracks:** <sequential / Track A (files) || Track B (files)> · **Done when:** `<command/observation>`
  2. **Phase 2 — End-to-end real flow:** <What> · **Parallel tracks:** <Track A (files) || Track B (files), or sequential> · **Done when:** `<command/observation>`
  3. **Phase 3 — Hardening & proof:** <What> · **Parallel tracks:** <sequential / parallel verification> · **Done when:** §7 passes.

### 4b. UI direction (only with a UI — otherwise write `UI: none`)

- **Style & references:** <named style> · <2–3 real apps/sites> · **Approved drafts:** <path/link>
- **Color, type & shape:** <base / ink / one accent, used only for ...> · <display / text font> · <corner radius>
- **Motion:** <duration> · <easing/spring> · reduced motion: <...>
- **Tap response:** visible within ~100 ms; success is shown only *after* the action is done. Shown before the server replies: <undoable actions only — never payment or deletion>
- **Waiting & return:** <skeleton / reserved space in the shape of the content, not a spinner> · back in the app: <where the user lands>
- **Mobile navigation:** <the platform's own tab bar with 3–5 tabs, working back swipe, main button above the keyboard / not mobile>
- **Forbidden:** <generic patterns and fonts this project avoids>

---

## 5. Subagent, model & delegation plan

- **Default mode:** the main agent owns the plan, file boundaries, integration, and §7, and builds tightly coupled work itself.
- **Delegate when** the work has 2+ independent tracks with no file overlap, and each track is big enough to earn its brief. Those run in parallel without waiting for the user to ask. A single unclear bug or a 1–2 file edit is not split up.
- **Model choice:** one model family builds, a different one runs the cold `truth-check`.
- **Every brief contains:**
  1. Goal + relevant excerpt of the locked stack and data contracts from §3–§4.
  2. File contract: exact `Touch` paths + `Do not touch`. **No two parallel subagents edit the same file.**
  3. Known `edge cases` and error handling to cover.
  4. The test command the subagent runs itself before replying.
  5. Stop rule: return questions instead of guessing. Reviews are prioritized `P0/P1/P2`.
- **Quota budget (checked during planning):** `<Live status from local quota/status tool (or "not measured") -> primary volume provider, surgical reserve, and fallback if a provider runs low.>`
- **Cost & cache hygiene:** never "save money" by running a weaker model on `max` reasoning (it burns more tokens and cost than a stronger model); write deterministic scripts instead of small-model loops for bulk work; keep local test suites fast (< 5 min `prompt cache TTL`).

| Role & recommended model | Task type / when | Owns only these files | Delivers | Done when |
|---|---|---|---|---|
| Main agent (`<model>`) | Plan, tightly coupled code, integration, final proof | `WARMUP.md`, `<files/dirs>` | Code + complete §7 | §7 passes |
| Track A (`<same model family>`) — *delete if there are no independent tracks* | `<independent module>` | `<exact files/dirs>` | Code + tests | `<test cmd>` |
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
| 6 | Chaos tests *(only with login, payments, user data, or public launch — otherwise delete)* | `<rows from truth-check's chaos list>` in a test environment with a test account | Agent |
| 7 | Hard cost cap *(only with public launch or usage-billed services — otherwise delete)* | `<cap or cut-off switch per paid service>` shown to actually stop usage, not just alert | <Agent / User> |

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
