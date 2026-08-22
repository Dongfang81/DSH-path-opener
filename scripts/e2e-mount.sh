#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DSH_CMD="${DSH_CMD:-dsh}"
TARBALL="${TARBALL:-$(ls "$ROOT"/dsh-path-opener-*.tgz 2>/dev/null | head -1 || true)}"
[ -n "$TARBALL" ] && [ -f "$TARBALL" ] || { echo "pack dsh-path-opener first" >&2; exit 2; }
TARBALL="$(cd "$(dirname "$TARBALL")" && pwd)/$(basename "$TARBALL")"
command -v "$DSH_CMD" >/dev/null 2>&1 || { echo "dsh command not found" >&2; exit 127; }

SCRATCH="$(mktemp -d /tmp/dsh-path-opener-e2e.XXXXXX)"
export DSH_HOME="$SCRATCH/home"
PROFILE="$DSH_HOME/profiles/web"
WORKSPACE="$SCRATCH/workspace"
LOG="$SCRATCH/web.log"
mkdir -p "$PROFILE" "$WORKSPACE"
SERVER_PID=""
cleanup() {
  local code=$?
  if [ -n "$SERVER_PID" ] && kill -0 "$SERVER_PID" 2>/dev/null; then kill "$SERVER_PID" 2>/dev/null || true; wait "$SERVER_PID" 2>/dev/null || true; fi
  if [ -z "${KEEP_HOME:-}" ]; then rm -rf "$SCRATCH"; else echo "kept $SCRATCH"; fi
  exit "$code"
}
trap cleanup EXIT

cat > "$PROFILE/package.json" <<'JSON'
{
  "name": "dsh-path-opener-e2e",
  "private": true,
  "dependencies": {},
  "dsh": { "profile": { "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app"] } }
}
JSON
printf '[]\n' > "$PROFILE/cordis.patch.yml"
cat > "$PROFILE/pnpm-workspace.yaml" <<'YAML'
packages:
  - .
nodeLinker: hoisted
autoInstallPeers: false
allowBuilds:
  node-pty: true
  protobufjs: true
minimumReleaseAgeExclude:
  - dsh-better-sidebar
  - dsh-path-opener
YAML

"$DSH_CMD" plugin --profile web add dsh-better-sidebar@0.15.2
"$DSH_CMD" plugin --profile web add "file:$TARBALL"
node -e '
  const p = require(process.argv[1]); const b = p.dsh?.profile?.bundles ?? [];
  if (!b.includes("dsh-better-sidebar") || !b.includes("dsh-path-opener")) process.exit(1)
' "$PROFILE/package.json"

"$DSH_CMD" web --port 0 > "$LOG" 2>&1 &
SERVER_PID=$!
URL=""
for _ in $(seq 1 120); do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then tail -50 "$LOG" >&2; exit 1; fi
  URL="$(grep -oE 'dsh web: http://127\.0\.0\.1:[0-9]+' "$LOG" | head -1 | awk '{print $3}' || true)"
  [ -n "$URL" ] && break
  sleep 1
done
[ -n "$URL" ] || { tail -50 "$LOG" >&2; exit 1; }
DSH_E2E_URL="$URL" DSH_E2E_WORKSPACE="$WORKSPACE" pnpm exec playwright test
