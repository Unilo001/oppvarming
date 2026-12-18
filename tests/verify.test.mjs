import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_REPO_ROOT,
  INSTALL_TARGET_REL_DIRS,
  MAX_SKILL_LINES,
  SKILLS,
  countLines,
  parseFrontmatter,
  scanTextForPersonalLeaks,
  validateInstall,
  validateNoPersonalLeaks,
  validateRepoSkills,
  validateSkillDir,
  validateWarmupDoc,
} from '../scripts/verify.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const INSTALL_SH = path.join(REPO_ROOT, 'scripts', 'install.sh');
const VERIFY_MJS = path.join(REPO_ROOT, 'scripts', 'verify.mjs');

function makeTempDir(prefix = 'oppvarming-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('parseFrontmatter: parses single-line and multiline folded YAML frontmatter', () => {
  const md = `---
name: scope
description: >-
  Fast in-chat scope card before any new task in an existing repo.
  Includes fast-path for tiny fixes.
---

# Scope
Content here.
`;
  const parsed = parseFrontmatter(md);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.frontmatter.name, 'scope');
  assert.equal(
    parsed.frontmatter.description,
    'Fast in-chat scope card before any new task in an existing repo. Includes fast-path for tiny fixes.'
  );
  assert.match(parsed.body, /# Scope/);
});

test('parseFrontmatter: fails on missing start or end delimiters', () => {
  const noStart = parseFrontmatter('# No frontmatter here\n');
  assert.equal(noStart.ok, false);
  assert.ok(noStart.errors.length > 0);

  const noEnd = parseFrontmatter('---\nname: scope\ndescription: missing closing delimiter\n');
  assert.equal(noEnd.ok, false);
  assert.ok(noEnd.errors.some((e) => e.includes('closing')));
});

test('validateSkillDir: enforces <= 150 lines ceiling and catches missing support file', () => {
  const tmp = makeTempDir();
  try {
    const skillDir = path.join(tmp, 'demo-skill');
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(path.join(skillDir, 'template.md'), '# Template\nContent with enough text for validation.\n');

    const header = [
      '---',
      'name: demo-skill',
      'description: A valid description with more than twenty characters.',
      '---',
      '# Demo',
      'Read [template.md](./template.md) before use.',
    ];
    const body150 = [...header, ...Array(150 - header.length).fill('Line of content.')].join('\n') + '\n';
    assert.equal(countLines(body150), 150);
    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), body150);

    const passRes = validateSkillDir(skillDir, 'demo-skill', 'template.md', MAX_SKILL_LINES);
    assert.equal(passRes.ok, true, `Expected PASS at 150 lines: ${passRes.errors.join('; ')}`);
    assert.equal(passRes.lineCount, 150);

    const body151 = body150 + 'One line too many.\n';
    assert.equal(countLines(body151), 151);
    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), body151);

    const failLines = validateSkillDir(skillDir, 'demo-skill', 'template.md', MAX_SKILL_LINES);
    assert.equal(failLines.ok, false);
    assert.ok(failLines.errors.some((e) => e.includes('151 lines')));

    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), body150);
    fs.unlinkSync(path.join(skillDir, 'template.md'));
    const failSupport = validateSkillDir(skillDir, 'demo-skill', 'template.md', MAX_SKILL_LINES);
    assert.equal(failSupport.ok, false);
    assert.ok(failSupport.errors.some((e) => e.includes('Missing support file')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validateSkillDir: catches invalid frontmatter name mismatch, short description, and angle brackets', () => {
  const tmp = makeTempDir();
  try {
    const skillDir = path.join(tmp, 'scope');
    fs.mkdirSync(skillDir, { recursive: true });
    fs.writeFileSync(path.join(skillDir, 'template.md'), '# Scope template with valid length here.\n');
    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      `---
name: wrong-name
description: short
---

# Scope
See template.md for details and practical instructions on how to use this skill.
`
    );

    const res = validateSkillDir(skillDir, 'scope', 'template.md');
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => e.includes('wrong-name')));
    assert.ok(res.errors.some((e) => e.includes('description')));

    fs.writeFileSync(
      path.join(skillDir, 'SKILL.md'),
      `---
name: scope
description: This description has forbidden <angle> brackets rejected by Codex.
---

# Scope
See template.md for details and practical instructions on how to use this skill.
`
    );
    const angleRes = validateSkillDir(skillDir, 'scope', 'template.md');
    assert.equal(angleRes.ok, false);
    assert.ok(angleRes.errors.some((e) => e.includes('Codex')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('validateRepoSkills: all 3 skills pass frontmatter, <= 150 lines, templates, and zero personal path leaks', () => {
  const res = validateRepoSkills(DEFAULT_REPO_ROOT);
  assert.equal(res.ok, true, `Repo skills failed:\n${res.errors.join('\n')}`);
  assert.equal(res.results.length, SKILLS.length);

  for (const r of res.results) {
    assert.ok(r.lineCount > 20 && r.lineCount <= MAX_SKILL_LINES, `${r.packDir}/${r.name}: ${r.lineCount} lines`);
  }

  assert.ok(res.leakCheck && res.leakCheck.ok);
  assert.ok(res.leakCheck.scannedFiles.length >= 8, 'Expected at least 6 skill files + README.md + LICENSE');
});

test('validateNoPersonalLeaks: catches hardcoded /Users/<name> and /home/<name> while allowing generic grep patterns', () => {
  const cleanRes = validateNoPersonalLeaks(DEFAULT_REPO_ROOT);
  assert.equal(cleanRes.ok, true, `Public files leaked local paths:\n${cleanRes.errors.join('\n')}`);

  const genericFindings = scanTextForPersonalLeaks("grep -nE '(/Users/|/home/)'", 'checklist.md');
  assert.equal(genericFindings.length, 0);

  const leakyText = [
    'macOS path: /Users/alice/secret',
    'Linux path: /home/bob/private',
  ].join('\n');

  const findings = scanTextForPersonalLeaks(leakyText, 'leaky.md');
  assert.ok(findings.some((f) => f.includes('/Users/<name>')));
  assert.ok(findings.some((f) => f.includes('/home/<name>')));
});

test('validateWarmupDoc: passes on filled WARMUP.md and fails on incomplete doc & unfilled template', () => {
  const templateRes = validateWarmupDoc(path.join(REPO_ROOT, 'skills', 'project-warmup', 'template.md'));
  assert.equal(templateRes.ok, false);
  assert.ok(templateRes.errors.some((e) => e.includes('unfilled template placeholder')));

  const tmp = makeTempDir();
  try {
    const badDoc = path.join(tmp, 'BAD_WARMUP.md');
    fs.writeFileSync(
      badDoc,
      `# WARMUP: Test\n\n> **Status:** \`READY FOR APPROVAL\`\n\nHalf-finished sketch without required sections.\n`
    );
    const badRes = validateWarmupDoc(badDoc);
    assert.equal(badRes.ok, false);
    assert.ok(badRes.errors.length >= 4);

    const goodDoc = path.join(tmp, 'GOOD_WARMUP.md');
    fs.writeFileSync(
      goodDoc,
      `# WARMUP: Demo Tool v1

> **Status:** \`LOCKED\`
> **Flexibility:** \`PRAGMATIC\`
> **Date:** 2026-12-17

## 1. 60-second Kill-or-Build filter
Real user with concrete recent failure and a 15-minute non-code test.

## 2. Build vs. Buy check
Checked existing CLI tools and libraries; building only a minimal wrapper.

## 3. Locked technical stack
Node 24 ESM with 0 runtime dependencies.

## 4. Architecture, scaling, contracts & file map
Clean separation of concerns between parser and reporter.

## 5. Subagent & parallelism plan
Primary agent builds v1 directly with 0 subagents.

## 6. Human-in-the-loop gates
User locks Gate 1 and runs the 5-minute real usage test at Gate 3.

## 7. Real-proof contract
Run against real sample files on disk and verify exact output + git SHA.

## 8. Lock point, flexibility matrix & change log
Locked and ready.
`
    );
    const goodRes = validateWarmupDoc(goodDoc);
    assert.equal(goodRes.ok, true, `Expected PASS on WARMUP.md: ${goodRes.errors.join('\n')}`);
    assert.equal(goodRes.status, 'LOCKED');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('install.sh integration: idempotent, protects non-symlink dirs, supports --force, skips missing roots', () => {
  const tmpHome = makeTempDir('oppvarming-home-');
  try {
    for (const rel of INSTALL_TARGET_REL_DIRS) {
      fs.mkdirSync(path.dirname(path.join(tmpHome, rel)), { recursive: true });
    }

    const proc1 = spawnSync('bash', [INSTALL_SH, '--home', tmpHome], { encoding: 'utf8' });
    assert.equal(proc1.status, 0, `install.sh run 1 failed:\n${proc1.stderr}\n${proc1.stdout}`);

    const proc2 = spawnSync('bash', [INSTALL_SH, '--home', tmpHome], { encoding: 'utf8' });
    assert.equal(proc2.status, 0, `install.sh run 2 failed:\n${proc2.stderr}\n${proc2.stdout}`);
    assert.match(proc2.stdout, /linked=0, ok=18/);

    const installRes = validateInstall({
      repoRoot: REPO_ROOT,
      homeDir: tmpHome,
      requireAllTargets: true,
    });
    assert.equal(installRes.ok, true, `validateInstall failed:\n${installRes.errors.join('\n')}`);
    assert.equal(installRes.checkedCount, SKILLS.length * INSTALL_TARGET_REL_DIRS.length);

    const conflictDir = path.join(tmpHome, '.claude', 'skills', 'scope');
    fs.unlinkSync(conflictDir);
    fs.mkdirSync(conflictDir, { recursive: true });
    const sentinel = path.join(conflictDir, 'KEEP_ME.txt');
    fs.writeFileSync(sentinel, 'do not delete');

    const refuseProc = spawnSync('bash', [INSTALL_SH, '--home', tmpHome], { encoding: 'utf8' });
    assert.notEqual(refuseProc.status, 0, 'install.sh should refuse overwriting real dir without --force');
    assert.equal(fs.existsSync(sentinel), true, 'Real directory/file was deleted without --force!');
    assert.match(refuseProc.stderr, /REFUSE/);

    const forceProc = spawnSync('bash', [INSTALL_SH, '--home', tmpHome, '--force'], { encoding: 'utf8' });
    assert.equal(forceProc.status, 0, `install.sh --force failed:\n${forceProc.stderr}`);
    const afterForce = validateInstall({ repoRoot: REPO_ROOT, homeDir: tmpHome, requireAllTargets: true });
    assert.equal(afterForce.ok, true);

    fs.rmSync(path.join(tmpHome, '.codex'), { recursive: true, force: true });
    const skipProc = spawnSync('bash', [INSTALL_SH, '--home', tmpHome], { encoding: 'utf8' });
    assert.equal(skipProc.status, 0, `install.sh failed with missing root:\n${skipProc.stderr}`);
    assert.equal(fs.existsSync(path.join(tmpHome, '.codex')), false, 'Should not create missing .codex root');
    assert.match(skipProc.stdout, /SKIP/);
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test('verify.mjs CLI: passes --check-skills and rejects incomplete doc', () => {
  const skillsOut = execFileSync(process.execPath, [VERIFY_MJS, '--check-skills'], { encoding: 'utf8' });
  assert.match(skillsOut, /skills\/project-warmup/);
  assert.match(skillsOut, /skills\/scope/);
  assert.match(skillsOut, /skills\/truth-check/);
  assert.match(skillsOut, /0 leaked personal paths/);

  const tmp = makeTempDir();
  try {
    const badPath = path.join(tmp, 'INCOMPLETE.md');
    fs.writeFileSync(badPath, '# Incomplete plan\nMissing almost everything.\n');
    const badProc = spawnSync(process.execPath, [VERIFY_MJS, '--check-doc', badPath], { encoding: 'utf8' });
    assert.equal(badProc.status, 1);
    assert.match(badProc.stderr, /\[FAIL\]/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
