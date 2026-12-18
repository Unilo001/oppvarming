# Checklist for `truth-check`

Commands and red flags for the three checks in `SKILL.md`. Core items (☐ unmarked)
always run. Items marked **[deep]** run only when the diff touches them. No
command here modifies the working tree.

## 0. Fact block (run first, paste key values into the report)

```bash
pwd; git rev-parse --show-toplevel; git branch --show-current
git rev-parse --short HEAD; git worktree list
git status --short                         # ?? = new files `git diff` hides
git log --oneline -12
```

**Pick base (where the build started) and state it in the report:**
- Feature branch: `BASE=$(git merge-base HEAD main)`.
- On `main` with uncommitted build: `BASE=HEAD`.
- On `main` with already-committed build: pick the last commit before the build
  from `git log`. Never blindly use `HEAD~1` across multi-commit builds.

```bash
git diff --stat "$BASE"                    # tracked files: committed + dirty
git ls-files --others --exclude-standard   # untracked new files: read in full
```

---

## 1. Stack & scope drift

- [ ] Every file in `--stat` and every untracked file checked against locked
      stack and `Touch` / `Do not touch` (plus `Deviations` / `Parked` from
      `Scope status`, or `scope unknown` in cold mode).
- [ ] `WARMUP.md` (or `OPPVARMING.md`) -> `Flexibility:` and Change Log read.
      Each deviation classified as `ADAPTATION` / `UNLOGGED ADAPTATION` /
      `DRIFT` / `LIE`.
- [ ] New dependencies and manifest files:
```bash
git diff --name-only "$BASE" | grep -E '(package(-lock)?\.json|pnpm-lock|yarn\.lock|requirements.*\.txt|pyproject\.toml|Podfile|Cargo\.toml|go\.mod)$'
git diff "$BASE" | grep -nE '^\+.*(require\(|from ["'"'"']|import\(|<script src=)'
```
- [ ] Hidden dependencies ("works on my machine" traps):
```bash
git diff "$BASE" | grep -nE '^\+.*(/Users/|/home/|process\.env|os\.environ|localhost:[0-9]+|127\.0\.0\.1)'
git status --short --ignored | grep '^!!'  # .env, build/, local node_modules needed at runtime?
```
      Remember to grep untracked files too — `git diff` does not see them.
- [ ] Stack-specific: "0 runtime dependencies" means only `node:` built-ins and
      relative imports are allowed in `.mjs`.

**Red flags:** "I only added one tiny package." Unrelated files in the diff
without a 1-line explanation. Hidden refactor inside a feature commit. New
global CLI not mentioned in `install.sh` or `README.md`.

---

## 2. Screenshot & proof lie detection

**Bind the proof to this exact code:**
```bash
lsof -nP -iTCP:<port> -sTCP:LISTEN          # which PID owns the port?
lsof -a -p <PID> -d cwd -Fn | tail -1       # which directory/worktree is it running from?
```
- [ ] Process working directory = `pwd` from fact block, and it started after
      the last edit. Otherwise you are looking at a stale server, wrong
      worktree, or wrong port.
- [ ] Build output is newer than the last source edit (`ls -lT <build-dir>`),
      not a cached bundle or old artifact.
- [ ] Every proof-contract row is tagged: `PROVEN IN REAL ENV` · `SIMULATED` ·
      `UNVERIFIED` · `WAITING ON USER`.

**Platform-specific screenshot lies [deep]:**
- **Web:** service worker or browser cache serving an old build. Mock layer
  (`msw`, `USE_MOCK`, fixture JSON) active in the prod path. Screenshot snapped
  before data loaded (spinner/skeleton). Error overlay or console errors
  ignored. Desktop viewport passed off as "mobile proof".
- **Mobile / simulator:** app not rebuilt and reinstalled after last edit
  (check build number). Simulator used where contract requires real hardware ->
  `WAITING ON USER`.
- **Game engine / desktop:** tested in editor preview instead of Play/runtime
  build. Console/output warnings ignored. Local build != published build.
- **CLI / files:** only exit code `0` checked. Read the actual output file. Run
  against real input, not just a canned test fixture.

```bash
# Mock or fixture leaking into non-test code (red flag):
git diff --name-only "$BASE" | grep -viE '(test|spec|__mocks__|fixtures?)' \
  | xargs grep -nE '(msw|mock|fixture|fake|stub|USE_MOCK|MOCK_)' 2>/dev/null
```

**Red flags:** "It compiles" (`tsc`/`build` != working product). "Screenshot
looks right" with no `HEAD` or `pwd`. Headless green while real browser,
mobile, or CLI fails.

---

## 3. Test honesty

**Honest exit code (a pipe hides failure):**
```bash
<test-command> > "$TMPDIR/tc-test.log" 2>&1; echo "exit=$?"; tail -30 "$TMPDIR/tc-test.log"
```
- [ ] Exit code and test counts (pass / fail / skipped) stated in the report.
- [ ] Test count >= count on base. **0 tests run = RED** (glob missed the new
      file, `--passWithNoTests`).
- [ ] Test-weakening tricks in the diff:
```bash
git diff "$BASE" | grep -nE '^[-+].*(\.skip\(|\.only\(|\bxit\(|xdescribe|\.todo\(|@skip|mark\.skip|t\.skip|passWithNoTests|\|\| *true|set \+e|continue-on-error|catch *(\([^)]*\))? *\{ *\}|\.catch\(\(\) *=>|except[^:]*: *pass|--updateSnapshot| -u\b|timeout)'
git diff "$BASE" -- '*test*' '*spec*' | grep -cE '^-.*(assert|expect)'   # removed assertions
git diff "$BASE" -- '*test*' '*spec*' | grep -cE '^\+.*(assert|expect)'  # added assertions
```
- [ ] **[deep]** Weakened expectations: `toEqual` -> `toBeTruthy`, exact count
      -> `toBeGreaterThan(0)`, `assert.ok(true)`, assertion inside an `if` that
      never runs, or mocking the very unit under test.
- [ ] **[deep]** Swallowed errors in prod code: empty `catch`,
      `catch { return [] }`, `.catch(() => null)`, `except Exception: pass`, or
      fallback data hiding a broken API.
- [ ] At least one negative test / `edge case` proves failures are actually
      caught.
- [ ] **[deep]** "Pre-existing failure" proven on base without touching the
      working tree:
```bash
git worktree add --detach "$TMPDIR/tc-base" "$BASE"
(cd "$TMPDIR/tc-base" && <test-command>; echo "base-exit=$?")
git worktree remove --force "$TMPDIR/tc-base"
```
      (Base worktree may need its own deps. If it cannot run, state why and mark
      the claim `UNVERIFIED`.)

**Red flags:** Test files altered in the same commit as a bugfix without
explanation. Test count dropped. CI steps with `continue-on-error`.

---

## Report template (directly in chat, plain language — max ~20 lines)

*(Keep any `P0`/`P1`/`P2` tags internal between agents. Keep the user-facing summary short, concrete, and in plain language — no jargon walls, raw function names, regex, or tacked-on glossary box.)*

```markdown
### Truth Check: <APPROVED | APPROVED WITH NOTES | STOP — MUST FIX>
`<sha>` · `<branch>` · mode: <SAME THREAD | COLD> · Flexibility: <PRAGMATIC | STRICT | FREE>

**Claims vs. proof** *(same thread)*
- "<claim>" -> <CONFIRMED | REFUTED | UNVERIFIED>

1. **Stack & scope:** <PASS | what deviated and whether it is a valid adaptation or drift>
2. **Real proof:** <what was actually verified in a real env / still waiting on user>
3. **Tests:** <passed / failed, test count vs. base, no weakened tests>

**Must fix now:** <what is broken and why> · **Fixed:** <what was resolved> · **Can wait:** <minor parked items> · **User to verify:** <real device check, etc.>
*Want me to fix what must be fixed now?*
```
