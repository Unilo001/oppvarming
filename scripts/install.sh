#!/usr/bin/env bash
set -euo pipefail

# Idempotent symlink installer for Oppvarming (project-warmup, scope, truth-check).
# Never deletes an existing non-symlink directory/file unless --force is passed.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
SRC_BASE="$REPO_ROOT/skills"
SKILLS=(project-warmup scope truth-check)

TARGET_REL_DIRS=(
  ".agents/skills"
  ".claude/skills"
  ".codex/skills"
  ".gemini/config/skills"
  ".gemini/skills"
  ".gemini/antigravity-cli/skills"
)

FORCE=0
DRY_RUN=0
TARGET_HOME="${HOME}"

usage() {
  cat <<'EOF'
Usage: ./scripts/install.sh [options]

Symlinks the 3 Oppvarming skills (project-warmup, scope, truth-check) into
every existing local agent skills directory under $HOME.

Options:
  --force         Replace an existing non-symlink directory/file
  --dry-run       Show what would happen without modifying the filesystem
  --home <dir>    Override target home directory (default: $HOME)
  -h, --help      Show this help text
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --force)
      FORCE=1
      shift
      ;;
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --home)
      if [[ $# -lt 2 ]]; then
        echo "[ERROR] --home requires a directory path." >&2
        exit 1
      fi
      TARGET_HOME="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "[ERROR] Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

# Sanity check source skill directories first (fail fast).
for skill in "${SKILLS[@]}"; do
  src="$SRC_BASE/$skill"
  if [[ ! -d "$src" || ! -f "$src/SKILL.md" ]]; then
    echo "[ERROR] Missing valid source skill: $src" >&2
    exit 1
  fi
done

linked=0
ok_existing=0
updated=0
forced=0
skipped_roots=0
conflicts=0

for rel_dir in "${TARGET_REL_DIRS[@]}"; do
  target_dir="$TARGET_HOME/$rel_dir"
  parent_root="$(dirname "$target_dir")"

  if [[ ! -d "$parent_root" ]]; then
    echo "[SKIP]   $target_dir (parent root $parent_root does not exist)"
    skipped_roots=$((skipped_roots + 1))
    continue
  fi

  if [[ ! -d "$target_dir" ]]; then
    if [[ "$DRY_RUN" -eq 1 ]]; then
      echo "[DRY-RUN] mkdir -p $target_dir"
    else
      mkdir -p "$target_dir"
    fi
  fi

  for skill in "${SKILLS[@]}"; do
    src="$SRC_BASE/$skill"
    dest="$target_dir/$skill"

    if [[ -L "$dest" ]]; then
      current="$(readlink "$dest")"
      if [[ "$current" == "$src" ]]; then
        echo "[OK]     $dest -> $src"
        ok_existing=$((ok_existing + 1))
      else
        if [[ "$DRY_RUN" -eq 1 ]]; then
          echo "[DRY-RUN] Update symlink $dest -> $src (was: $current)"
        else
          ln -sfn "$src" "$dest"
          echo "[UPDATE] $dest -> $src (was: $current)"
        fi
        updated=$((updated + 1))
      fi
    elif [[ -e "$dest" ]]; then
      if [[ "$FORCE" -eq 1 ]]; then
        if [[ "$DRY_RUN" -eq 1 ]]; then
          echo "[DRY-RUN] Replace existing dir/file with --force: $dest -> $src"
        else
          rm -rf "$dest"
          ln -s "$src" "$dest"
          echo "[FORCE]  $dest -> $src"
        fi
        forced=$((forced + 1))
      else
        echo "[REFUSE] $dest already exists as a non-symlink dir/file. Pass --force to replace." >&2
        conflicts=$((conflicts + 1))
      fi
    else
      if [[ "$DRY_RUN" -eq 1 ]]; then
        echo "[DRY-RUN] ln -s $src $dest"
      else
        ln -s "$src" "$dest"
        echo "[LINK]   $dest -> $src"
      fi
      linked=$((linked + 1))
    fi
  done
done

echo ""
echo "Summary: linked=$linked, ok=$ok_existing, updated=$updated, forced=$forced, skipped_roots=$skipped_roots, conflicts=$conflicts"

if [[ "$conflicts" -gt 0 ]]; then
  echo "[FAIL] Installation stopped on $conflicts conflict(s) to protect existing directories." >&2
  exit 1
fi

exit 0
