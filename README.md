# Oppvarming

**Three tiny, zero-dependency skills for AI coding agents — Claude Code, OpenAI Codex, and Antigravity / T3 Code.**

They separate **planning**, **task scoping**, and **post-build truth checking** from writing code — using plain Markdown, POSIX bash symlinks, and zero `node_modules`.

---

## Why this exists (three expensive lessons)

### 1. The 95% → 2% "say vs. do" gap
Ask a frontier model how to architect a project and **95%** of the time it gives you clean module boundaries, a disciplined dependency budget, and real end-to-end verification. Tell it to just start coding and roughly **2%** of that discipline survives past file three. It silently pulls in an unrequested package, drifts off stack, and leaves behind code nobody owns in their head.

**Fix:** Hard-stop before the first line of application code until `WARMUP.md` is explicitly `LOCKED` — then lift the gate and govern deviations with an explicit **Flexibility Matrix** (`STRICT` / `PRAGMATIC` / `FREE`) plus a **duty to challenge** broken plans instead of hacking around them.

### 2. The "$300 PCB lesson"
Spending $300 and a week building a custom PCB (or a custom backend, database, and auth layer) before anyone stops to ask: *"Is there an off-the-shelf component or existing tool that solves 90% of this today?"* AI agents are eager to validate your excitement and jump straight into scaffolding.

**Fix:** Mandatory **anti-sycophancy** in `project-warmup`: a 60-second **Kill-or-Build** filter, a **Build vs. Buy** table with at least one real **kill option** (no hallucinated products), a 1-sentence **steelman** against building, and a side-by-side cost check whenever money, hardware, or >1 day of infrastructure is involved.

### 3. The "screenshot lie"
Headless tests pass, a stale dev server running from a different git worktree renders a clean screenshot against mock fixtures, a test command piped through `| tail` returns exit code `0`, and the agent declares **"Done!"** — while the real browser, mobile build, or CLI fails on real data.

**Fix:** `truth-check` is a read-only 2-minute audit (in the same thread with a **Claim Inventory + Pre-mortem**, or **cold** in a fresh thread / different model) that binds proof to `HEAD`, `pwd`, live port PID, real data, honest exit codes, and diff-level scans for weakened or skipped tests — while fairly separating logged **Adaptations** from **Drift** and **Lies**.

---

## The 3 skills

| Skill | When it runs | What it does |
|---|---|---|
| **`project-warmup`** | Brand-new project, empty repo, or `BRIEF.md` | Hard stop before code until `WARMUP.md` is `LOCKED`. Runs Kill-or-Build, Build vs. Buy (*kill option* + *steelman*), locked stack + runnable `stack-check`, architecture & scaling bounds, deep orchestrator-to-specialist subagent delegation plan, human-in-the-loop gates, real-proof contract, and the `STRICT` / `PRAGMATIC` / `FREE` flexibility matrix. |
| **`scope`** | Any feature, bugfix, or refactor in an existing repo | Silent 3-tier in-chat scope card (`Fast-path` / `Mini` / `Full` — 0 new repo files). Locks Goal + Out of scope, `Touch` / `Do not touch` files, manifest-inferred stack, real proof, and an unambiguous `▶ Running now.` vs. `⏸ Waiting for "go"` gate, ending with a `Scope status` handoff. |
| **`truth-check`** | Before declaring "done" or before an important commit/PR | Read-only 2-minute audit from disk and fresh command runs (`SAME THREAD` or `COLD`). Catches stack/scope drift, hidden local dependencies, screenshot/cache/mock lies, and weakened tests; classifies findings fairly into `ADAPTATION` / `DRIFT` / `LIE`; and delivers a crisp, plain-language verdict. |

### Why 3 tiny skills instead of 1 giant prompt or an MCP server?
- **Progressive disclosure:** Every `SKILL.md` is enforced at **`<= 150` lines**. Your agent only loads the tiny skill it needs right now (~0 idle tokens).
- **Zero infrastructure:** Plain Markdown + YAML frontmatter. No daemon, no MCP server eating context on every turn, **0 runtime dependencies**, **0 `node_modules`**.
- **Single source of truth:** Installed via symlinks — one edit in your cloned repo updates Claude Code, Codex, and Antigravity at the same time.

---

## 1-line install (Claude Code, Codex, Antigravity / T3 Code)

```bash
git clone https://github.com/Unilo001/oppvarming.git ~/.local/share/oppvarming && ~/.local/share/oppvarming/scripts/install.sh
```

Or if you already cloned this repo:

```bash
./scripts/install.sh
```

What `install.sh` does:
- Symlinks `skills/{project-warmup,scope,truth-check}` into every installed agent skills directory found under `$HOME`:
  `~/.agents/skills`, `~/.claude/skills`, `~/.codex/skills`, `~/.gemini/config/skills`, `~/.gemini/skills`, `~/.gemini/antigravity-cli/skills`.
- **100% idempotent:** Safe to run repeatedly.
- **Non-destructive by default:** Never deletes an existing non-symlink directory or file unless you explicitly pass `--force`.
- **Skips missing tools:** Only links into agent folders that already exist on your machine.
- **Preview first:** Run `./scripts/install.sh --dry-run` to inspect every symlink before touching disk.

---

## Typical workflow

```text
1. New repo / idea  ──▶  "Run project-warmup on BRIEF.md"
                         └─ Stops before code, writes WARMUP.md, waits for "go" -> LOCKED.

2. Day-to-day work  ──▶  "Add CSV export" (triggers scope automatically)
                         └─ Tiny in-chat card (Touch / Do not touch / Proof) -> ▶ Running now.

3. Before "done"    ──▶  "Run truth-check" (same thread or fresh thread / different model)
                         └─ Fresh runs + diff audit -> APPROVED / APPROVED WITH NOTES / STOP.
```

---

## Verify & test

Requires only Node.js (built-in `node:test`, zero packages to install):

```bash
node --test tests/verify.test.mjs
node scripts/verify.mjs --check-skills
node scripts/verify.mjs --check-install
```

`verify.mjs` validates:
- YAML frontmatter (`name`, `description`, Codex-safe length and no `<`/`>` characters)
- Strict `<= 150` line ceiling per `SKILL.md`
- Support templates/checklists present and referenced
- Zero hardcoded local home paths in public skill files and docs
- Installed symlinks resolve cleanly and remain readable across local agent directories

---

## License

[MIT](./LICENSE)
