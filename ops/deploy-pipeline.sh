#!/usr/bin/env bash
set -euo pipefail

BASE_REF="${1:-HEAD~1}"

echo "==> [1/3] Running SWE & Data Science test suites + production build..."
npm run test:all
npm run build

echo ""
echo "==> [2/3] Running SRE pre-deployment reliability gate (claude -p)..."
if git rev-parse --verify "$BASE_REF" >/dev/null 2>&1; then
  DIFF_INPUT="$(git diff "$BASE_REF"..HEAD)"
else
  DIFF_INPUT="$(git diff HEAD)"
fi

VERDICT="$(printf '%s\n' "$DIFF_INPUT" | claude -p \
  --allowedTools "Read,Grep,Glob" \
  --append-system-prompt "You are Acme Pay's SRE pre-deployment reliability gate. Read ops/sre-reliability-checklist.md and evaluate SRE-01 through SRE-05 against the provided diff and touched files in the repo. Report a concise 1-line status for each check (SRE-01..SRE-05) and end your final line with either VERDICT: PASS or VERDICT: BLOCK." \
  "Evaluate this release candidate against ops/sre-reliability-checklist.md.")"

printf '%s\n\n' "$VERDICT"

if printf '%s\n' "$VERDICT" | grep -q "VERDICT: BLOCK"; then
  echo "ERROR: Deployment blocked by SRE reliability gate." >&2
  exit 1
fi

echo "==> [3/3] All unit tests and SRE reliability checks passed. Ready to deploy."
