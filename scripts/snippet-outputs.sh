#!/usr/bin/env sh
# Regenerate the real compiler output shown on the landing pages.
# Usage: LUMVAR=/path/to/lumvar scripts/snippet-outputs.sh
# Every snippet in src/snippets compiles except inbox_leak.lum, triage.lum and precision.lum,
# which are shown as deliberately rejected programs.
set -u
L="${LUMVAR:-lumvar}"
cd "$(dirname "$0")/../src/snippets" || exit 1
mkdir -p out
"$L" check triage.lum > out/triage.check.txt 2>&1
# The landing page shows L0400 in full and only the first line of the second error.
awk '
  /^error\[/ { n++ }
  n >= 2 && !/^error\[/ && !/^[0-9]+ error/ { if (NF) skipped++; next }
  /^[0-9]+ error/ { if (skipped) printf "   … %d more lines of this error trimmed for space\n\n", skipped }
  { print }
' out/triage.check.txt > out/triage.check.short.txt
# The home page shows the first error up to its first note, and counts the rest.
"$L" check inbox_leak.lum 2>&1 | awk '/^error\[/ { n++ } n == 1 && !done { print } /^    = note/ && n == 1 { done = 1 } END { print "" ; print "   … the rest of this error and a second one, L0402, trimmed for space" }' > out/inbox_leak.check.txt
(cd ../examples && "$L" check inbox_agent.lum) > out/inbox_agent.check.txt 2>&1 || exit 1
"$L" check inbox.lum > out/inbox.check.txt 2>&1 || exit 1
"$L" audit inbox.lum > out/inbox.audit.txt 2>&1 || exit 1
"$L" run inbox.lum --stats --mock-tools > out/inbox.run.txt 2>&1 || exit 1
"$L" check review.lum > /dev/null 2>&1 || exit 1
"$L" plan review.lum --entry review 2>&1 | sed '/context DAG/,$d' > out/review.plan.txt
"$L" check precision.lum > out/precision.check.txt 2>&1
"$L" check triage.lum --json > out/triage.check.json 2>/dev/null
echo "snippet outputs regenerated in src/snippets/out"
