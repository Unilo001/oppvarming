# Scope Templates (posted in chat — never saved as a file in the repo)

Omit empty fields. Keep a Full card under ~12 lines.

## Full card

**Scope: <task in 3–6 words>** · `<feature | bugfix | refactor>`
1. **Goal:** <true when done> — **Out of scope:** <temptation 1>, <temptation 2>
2. **Touch:** `<path/a>`, `<path/b>` (new) — **Do not touch:** `<nearby file/module>` | —
3. **Risk:** <what can break / callers> · **Stack:** OK | inferred from `<file>` | violation: <what> · **Flexibility:** PRAGMATIC · **Delegation:** direct | subagent (`<role/model>`): `<chunk + file boundary>`
4. **Proof:** `<command>` -> <expected> · <real-env check | manual for user: ...>
*(When feature + refactor:)* **Step 1** refactor — tests pass unchanged -> **Step 2** feature

▶ Running now.
⏸ Waiting for "go": <A–F> — <reason>  *(use one of these two lines)*

## Mini card

**Scope:** <goal> · **Touch:** `<path>` · **Proof:** `<command>` -> <expected>
▶ Running now.

## Scope-delta (mid-task stop / plan challenge)

⏸ **Scope-delta:** <what broke or is needed beyond the card> — <recommended better fix + letter B–E / test>.
Waiting for "go".

## Scope status (final reply)

- **Proof:** `<command>` -> <real result: exit code / counts> · real env: <confirmed | pending user check>
- **Deviations:** `<file>` — <what + why, 1 line>
- **Parked:** <found, intentionally not done>
