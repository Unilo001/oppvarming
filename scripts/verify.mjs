#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_SKILL_LINES = 150;

export const SKILLS = [
  { name: 'project-warmup', supportFile: 'template.md' },
  { name: 'scope', supportFile: 'template.md' },
  { name: 'truth-check', supportFile: 'checklist.md' },
];

export const INSTALL_TARGET_REL_DIRS = [
  '.agents/skills',
  '.claude/skills',
  '.codex/skills',
  '.gemini/config/skills',
  '.gemini/skills',
  '.gemini/antigravity-cli/skills',
];

export const PERSONAL_LEAK_RULES = [
  { id: 'hardcoded-users-home', label: 'hardcoded /Users/<name> path', pattern: /\/Users\/[A-Za-z0-9._-]+/ },
  { id: 'hardcoded-linux-home', label: 'hardcoded /home/<name> path', pattern: /\/home\/[A-Za-z0-9._-]+/ },
];

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

/**
 * Count logical lines in a text file (matching wc -l / editor line numbers).
 */
export function countLines(text) {
  if (typeof text !== 'string' || text.length === 0) return 0;
  const normalized = text.replace(/\r\n/g, '\n');
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  return trimmed.length === 0 ? 0 : trimmed.split('\n').length;
}

/**
 * Parse YAML frontmatter block (`---` ... `---`) at the top of a SKILL.md file.
 * Supports single-line values, quoted strings, and folded/literal blocks (`>`, `>-`, `|`, `|-`).
 */
export function parseFrontmatter(markdown) {
  const errors = [];
  if (typeof markdown !== 'string') {
    return { ok: false, frontmatter: null, body: '', errors: ['Input is not a string.'] };
  }

  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  if (lines[0]?.trim() !== '---') {
    return {
      ok: false,
      frontmatter: null,
      body: normalized,
      errors: ['Missing opening `---` delimiter on line 1 of YAML frontmatter.'],
    };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    return {
      ok: false,
      frontmatter: null,
      body: '',
      errors: ['Missing closing `---` delimiter in YAML frontmatter.'],
    };
  }

  const fmLines = lines.slice(1, endIdx);
  const body = lines.slice(endIdx + 1).join('\n');
  const frontmatter = {};

  for (let i = 0; i < fmLines.length; i += 1) {
    const rawLine = fmLines[i];
    if (rawLine.trim() === '' || rawLine.trim().startsWith('#')) {
      continue;
    }

    const match = rawLine.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) {
      errors.push(`Invalid frontmatter line ${i + 2}: "${rawLine}"`);
      continue;
    }

    const [, key, rawVal] = match;
    const trimmedVal = rawVal.trim();

    if (trimmedVal === '>' || trimmedVal === '>-' || trimmedVal === '|' || trimmedVal === '|-') {
      const isLiteral = trimmedVal.startsWith('|');
      const blockLines = [];
      let j = i + 1;
      while (j < fmLines.length) {
        const nextLine = fmLines[j];
        if (nextLine.trim() === '') {
          blockLines.push('');
          j += 1;
          continue;
        }
        if (/^[ \t]+/.test(nextLine)) {
          blockLines.push(nextLine.trim());
          j += 1;
          continue;
        }
        break;
      }
      while (blockLines.length > 0 && blockLines[blockLines.length - 1] === '') {
        blockLines.pop();
      }
      frontmatter[key] = isLiteral
        ? blockLines.join('\n').trim()
        : blockLines.join(' ').replace(/\s+/g, ' ').trim();
      i = j - 1;
    } else if (
      (trimmedVal.startsWith('"') && trimmedVal.endsWith('"') && trimmedVal.length >= 2) ||
      (trimmedVal.startsWith("'") && trimmedVal.endsWith("'") && trimmedVal.length >= 2)
    ) {
      frontmatter[key] = trimmedVal.slice(1, -1);
    } else {
      frontmatter[key] = trimmedVal;
    }
  }

  return {
    ok: errors.length === 0,
    frontmatter,
    body,
    errors,
  };
}

/**
 * Scan text content line-by-line for hardcoded local home paths.
 */
export function scanTextForPersonalLeaks(text, fileLabel = '<memory>') {
  const findings = [];
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of PERSONAL_LEAK_RULES) {
      if (rule.pattern.test(line)) {
        findings.push(`${fileLabel}:${i + 1}: leaked ${rule.label}`);
      }
    }
  }
  return findings;
}

function listFilesRecursive(dirPath) {
  const out = [];
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out.sort();
}

/**
 * Validate that public skill files (skills/**, README.md, LICENSE) contain zero hardcoded home paths.
 */
export function validateNoPersonalLeaks(repoRoot = DEFAULT_REPO_ROOT, { includeRootDocs = true } = {}) {
  const errors = [];
  const scannedFiles = [];
  const candidateFiles = listFilesRecursive(path.join(repoRoot, 'skills'));

  if (includeRootDocs) {
    for (const docName of ['README.md', 'LICENSE']) {
      const docPath = path.join(repoRoot, docName);
      if (fs.existsSync(docPath) && fs.statSync(docPath).isFile()) {
        candidateFiles.push(docPath);
      }
    }
  }

  for (const filePath of candidateFiles) {
    const rel = path.relative(repoRoot, filePath);
    const content = fs.readFileSync(filePath, 'utf8');
    scannedFiles.push(rel);
    errors.push(...scanTextForPersonalLeaks(content, rel));
  }

  return {
    ok: errors.length === 0,
    scannedFiles,
    errors,
  };
}

/**
 * Validate a single skill directory (SKILL.md frontmatter, line count, support file).
 */
export function validateSkillDir(skillDir, expectedName, supportFile, maxLines = MAX_SKILL_LINES) {
  const errors = [];
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  const supportPath = path.join(skillDir, supportFile);

  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    return {
      ok: false,
      name: expectedName,
      lineCount: 0,
      errors: [`Missing skill directory: ${skillDir}`],
    };
  }

  if (!fs.existsSync(skillMdPath) || !fs.statSync(skillMdPath).isFile()) {
    errors.push(`Missing SKILL.md in ${skillDir}`);
    return { ok: false, name: expectedName, lineCount: 0, errors };
  }

  const content = fs.readFileSync(skillMdPath, 'utf8');
  const lineCount = countLines(content);

  if (lineCount === 0) {
    errors.push(`${skillMdPath} is empty.`);
  }
  if (lineCount > maxLines) {
    errors.push(`${skillMdPath} has ${lineCount} lines (max ${maxLines} lines).`);
  }

  const parsed = parseFrontmatter(content);
  if (!parsed.ok) {
    errors.push(...parsed.errors.map((e) => `${expectedName}/SKILL.md: ${e}`));
  } else {
    const { name, description } = parsed.frontmatter;
    if (!name) {
      errors.push(`${expectedName}/SKILL.md: missing \`name\` in frontmatter.`);
    } else if (name !== expectedName) {
      errors.push(`${expectedName}/SKILL.md: frontmatter \`name\` is "${name}", expected "${expectedName}".`);
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      errors.push(`${expectedName}/SKILL.md: \`name\` must be lowercase kebab-case ("${name}").`);
    }

    if (!description || description.length < 20) {
      errors.push(`${expectedName}/SKILL.md: \`description\` is missing or too short (< 20 chars).`);
    } else {
      if (description.length > 1024) {
        errors.push(`${expectedName}/SKILL.md: \`description\` is ${description.length} chars (max 1024 for Codex).`);
      }
      if (/[<>]/.test(description)) {
        errors.push(`${expectedName}/SKILL.md: \`description\` cannot contain \`<\` or \`>\` (rejected by Codex).`);
      }
    }

    if (parsed.body.trim().length < 50) {
      errors.push(`${expectedName}/SKILL.md: body after frontmatter is too short.`);
    }

    if (!parsed.body.includes(supportFile)) {
      errors.push(`${expectedName}/SKILL.md: missing reference to \`${supportFile}\`.`);
    }
  }

  if (!fs.existsSync(supportPath) || !fs.statSync(supportPath).isFile()) {
    errors.push(`Missing support file: ${supportPath}`);
  } else {
    const supportContent = fs.readFileSync(supportPath, 'utf8').trim();
    if (supportContent.length < 30) {
      errors.push(`Support file ${supportPath} is empty or incomplete.`);
    }
  }

  return {
    ok: errors.length === 0,
    name: expectedName,
    lineCount,
    supportFile,
    errors,
  };
}

/**
 * Validate all 3 skills in the repository plus path-hygiene checks.
 */
export function validateRepoSkills(repoRoot = DEFAULT_REPO_ROOT) {
  const results = [];
  const errors = [];

  for (const { name, supportFile } of SKILLS) {
    const res = validateSkillDir(path.join(repoRoot, 'skills', name), name, supportFile);
    results.push({ ...res, packDir: 'skills' });
    errors.push(...res.errors);
  }

  const leakCheck = validateNoPersonalLeaks(repoRoot);
  errors.push(...leakCheck.errors);

  return {
    ok: errors.length === 0,
    results,
    leakCheck,
    errors,
  };
}

/**
 * Validate all installed symlinks across local agent skill directories.
 */
export function validateInstall({
  repoRoot = DEFAULT_REPO_ROOT,
  homeDir = os.homedir(),
  requireAllTargets = false,
} = {}) {
  const errors = [];
  const checked = [];
  const skipped = [];

  for (const relDir of INSTALL_TARGET_REL_DIRS) {
    const targetDir = path.join(homeDir, relDir);
    const parentRoot = path.dirname(targetDir);

    if (!fs.existsSync(parentRoot)) {
      if (requireAllTargets) {
        errors.push(`Missing parent root: ${parentRoot}`);
      } else {
        skipped.push(targetDir);
      }
      continue;
    }

    for (const { name, supportFile } of SKILLS) {
      const expectedSrc = fs.realpathSync(path.join(repoRoot, 'skills', name));
      const dest = path.join(targetDir, name);

      let stat;
      try {
        stat = fs.lstatSync(dest);
      } catch {
        errors.push(`Missing symlink: ${dest}`);
        continue;
      }

      if (!stat.isSymbolicLink()) {
        errors.push(`Not a symlink: ${dest}`);
        continue;
      }

      let resolved;
      try {
        resolved = fs.realpathSync(dest);
      } catch {
        errors.push(`Broken symlink (dangling): ${dest}`);
        continue;
      }

      if (resolved !== expectedSrc) {
        errors.push(`Wrong symlink target for ${dest}: points to ${resolved}, expected ${expectedSrc}`);
        continue;
      }

      const linkedSkillMd = path.join(dest, 'SKILL.md');
      const linkedSupport = path.join(dest, supportFile);
      try {
        fs.accessSync(linkedSkillMd, fs.constants.R_OK);
        fs.accessSync(linkedSupport, fs.constants.R_OK);
      } catch {
        errors.push(`Cannot read SKILL.md / ${supportFile} through symlink ${dest}`);
        continue;
      }

      const skillCheck = validateSkillDir(dest, name, supportFile);
      if (!skillCheck.ok) {
        errors.push(...skillCheck.errors.map((e) => `[via ${dest}] ${e}`));
        continue;
      }

      checked.push({ dest, resolved, skill: name, lineCount: skillCheck.lineCount });
    }
  }

  if (checked.length === 0 && errors.length === 0) {
    errors.push(`No installed agent target directories found under ${homeDir}.`);
  }

  return {
    ok: errors.length === 0,
    checkedCount: checked.length,
    skippedRoots: skipped,
    checked,
    errors,
  };
}

const REQUIRED_WARMUP_SECTIONS = [
  {
    id: 'status',
    label: 'Status field (`LOCKED` / `READY FOR APPROVAL`)',
    test: (content) => /\*\*Status:\*\*\s*`?(LOCKED|READY FOR APPROVAL)`?/i.test(content),
  },
  {
    id: 'kill-or-build',
    label: '60-second Kill-or-Build filter',
    test: (content) => /^##\s+.*kill-or-build/im.test(content),
  },
  {
    id: 'build-vs-buy',
    label: 'Build vs. Buy check',
    test: (content) => /^##\s+.*build\s+vs\.?\s+buy/im.test(content),
  },
  {
    id: 'locked-stack',
    label: 'Locked technical stack',
    test: (content) => /^##\s+.*locked.*stack/im.test(content),
  },
  {
    id: 'architecture',
    label: 'Architecture, contracts & file map',
    test: (content) => /^##\s+.*architecture/im.test(content),
  },
  {
    id: 'subagent-and-hitl',
    label: 'Subagent plan & Human-in-the-loop gates',
    test: (content) => /subagent/i.test(content) && /human-in-the-loop/i.test(content),
  },
  {
    id: 'real-proof',
    label: 'Real-proof contract',
    test: (content) => /^##\s+.*real-proof/im.test(content),
  },
];

const UNFILLED_PLACEHOLDER_PATTERNS = [
  /<Project name>/,
  /<absolute path to repo>/,
  /<Tool \/ library \/ off-the-shelf 1>/,
];

/**
 * Validate a WARMUP.md document against the required contract sections.
 */
export function validateWarmupDoc(docPath) {
  const errors = [];
  const absPath = path.resolve(docPath);

  if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
    return {
      ok: false,
      docPath: absPath,
      status: null,
      checkedSections: [],
      errors: [`Document not found: ${absPath}`],
    };
  }

  const content = fs.readFileSync(absPath, 'utf8');
  if (content.trim().length < 100) {
    errors.push('Document is empty or incomplete (< 100 chars).');
  }

  const statusMatch = content.match(/\*\*Status:\*\*\s*`?(LOCKED|READY FOR APPROVAL)`?/i);
  const status = statusMatch ? statusMatch[1].toUpperCase() : null;

  const checkedSections = [];
  for (const section of REQUIRED_WARMUP_SECTIONS) {
    const passed = section.test(content);
    checkedSections.push({ id: section.id, label: section.label, passed });
    if (!passed) {
      errors.push(`Missing required section/field: ${section.label}`);
    }
  }

  for (const pattern of UNFILLED_PLACEHOLDER_PATTERNS) {
    if (pattern.test(content)) {
      errors.push(`Contains unfilled template placeholder: ${pattern.source}`);
    }
  }

  return {
    ok: errors.length === 0,
    docPath: absPath,
    status,
    checkedSections,
    errors,
  };
}

function parseCliArgs(argv) {
  const opts = {
    checkSkills: false,
    checkInstall: false,
    checkDoc: null,
    homeDir: os.homedir(),
    repoRoot: DEFAULT_REPO_ROOT,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-skills') {
      opts.checkSkills = true;
    } else if (arg === '--check-install') {
      opts.checkInstall = true;
    } else if (arg === '--check-doc') {
      if (i + 1 >= argv.length) {
        throw new Error('--check-doc requires a file path.');
      }
      opts.checkDoc = argv[i + 1];
      i += 1;
    } else if (arg === '--home') {
      if (i + 1 >= argv.length) {
        throw new Error('--home requires a directory path.');
      }
      opts.homeDir = argv[i + 1];
      i += 1;
    } else if (arg === '--repo') {
      if (i + 1 >= argv.length) {
        throw new Error('--repo requires a directory path.');
      }
      opts.repoRoot = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!opts.checkSkills && !opts.checkInstall && !opts.checkDoc) {
    opts.checkSkills = true;
  }

  return opts;
}

function printHelp() {
  console.log(`Usage: node scripts/verify.mjs [options]

Options:
  --check-skills       Validate skills/ (frontmatter, <= 150 lines, support files, path hygiene)
  --check-install      Validate installed symlinks and readable files in local agent dirs
  --check-doc <path>   Validate a WARMUP.md file against required sections
  --home <dir>         Override $HOME for --check-install
  --repo <dir>         Override repo root (default: this repo)
  -h, --help           Show this help text`);
}

function runCli() {
  let opts;
  try {
    opts = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[FAIL] ${err.message}`);
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  let allOk = true;

  if (opts.checkSkills) {
    const res = validateRepoSkills(opts.repoRoot);
    if (res.ok) {
      for (const r of res.results) {
        console.log(`[PASS] ${r.packDir}/${r.name}: ${r.lineCount}/${MAX_SKILL_LINES} lines + ${r.supportFile}`);
      }
      if (res.leakCheck) {
        console.log(
          `[PASS] hygiene: ${res.leakCheck.scannedFiles.length} public files scanned — 0 leaked personal paths`
        );
      }
    } else {
      allOk = false;
      for (const err of res.errors) {
        console.error(`[FAIL] ${err}`);
      }
    }
  }

  if (opts.checkInstall) {
    const res = validateInstall({
      repoRoot: opts.repoRoot,
      homeDir: opts.homeDir,
    });
    if (res.ok) {
      console.log(
        `[PASS] install: ${res.checkedCount} symlinks verified and readable (skipped ${res.skippedRoots.length} missing roots)`
      );
    } else {
      allOk = false;
      for (const err of res.errors) {
        console.error(`[FAIL] ${err}`);
      }
    }
  }

  if (opts.checkDoc) {
    const res = validateWarmupDoc(opts.checkDoc);
    if (res.ok) {
      console.log(
        `[PASS] doc: ${res.docPath} (Status: ${res.status}, ${res.checkedSections.length}/${res.checkedSections.length} sections OK)`
      );
    } else {
      allOk = false;
      console.error(`[FAIL] doc: ${res.docPath}`);
      for (const err of res.errors) {
        console.error(`  - ${err}`);
      }
    }
  }

  process.exit(allOk ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runCli();
}
