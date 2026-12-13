#!/usr/bin/env bash
cd ~/orca/projects/app-quanlyduan || exit 1
snapshot() {
  orca worktree ps --json 2>/dev/null | python3 -c '
import json, sys
try: d = json.load(sys.stdin)
except Exception: sys.exit(0)
for w in d.get("result", {}).get("worktrees", []):
    if "/orca/workspaces/app-quanlyduan/" not in w.get("path", ""): continue
    for a in w.get("agents", []) or []:
        print("%s\t%s" % (w.get("displayName"), a.get("state")))
'
}
prev="$(snapshot)"
while true; do
  sleep 20
  cur="$(snapshot)"
  if [ "$cur" != "$prev" ]; then
    diff <(echo "$prev") <(echo "$cur") | grep '^>' | sed 's/^> //' | while IFS=$'\t' read -r n s; do echo "AGENT_STATE worktree=$n state=$s"; done
    prev="$cur"
  fi
done
