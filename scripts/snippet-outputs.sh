#!/usr/bin/env sh
# Regenerate the real compiler output shown on the landing pages.
# Usage: LUMVAR=/path/to/lumvar scripts/snippet-outputs.sh
# Every snippet in src/snippets compiles except triage.lum and precision.lum,
# which are shown as deliberately rejected programs.
set -u
L="${LUMVAR:-lumvar}"
cd "$(dirname "$0")/../src/snippets" || exit 1
mkdir -p out
"$L" check triage.lum > out/triage.check.txt 2>&1
"$L" check inbox.lum > out/inbox.check.txt 2>&1 || exit 1
"$L" audit inbox.lum > out/inbox.audit.txt 2>&1 || exit 1
"$L" run inbox.lum --stats > out/inbox.run.txt 2>&1 || exit 1
"$L" check review.lum > /dev/null 2>&1 || exit 1
"$L" plan review.lum --entry review 2>&1 | sed '/context DAG/,$d' > out/review.plan.txt
"$L" check precision.lum > out/precision.check.txt 2>&1
"$L" check triage.lum --json > out/triage.check.json 2>/dev/null
echo "snippet outputs regenerated in src/snippets/out"
