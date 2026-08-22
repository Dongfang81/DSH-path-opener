#!/usr/bin/env bash
set -euo pipefail

PROFILE="${DSH_PROFILE:-web}"
TARBALL="${1:-}"
if [ -z "$TARBALL" ] || [ ! -f "$TARBALL" ]; then
  echo "usage: bash scripts/install.sh /absolute/path/dsh-path-opener-0.1.0.tgz" >&2
  exit 2
fi
case "$TARBALL" in
  /*) ;;
  *) TARBALL="$(cd "$(dirname "$TARBALL")" && pwd)/$(basename "$TARBALL")" ;;
esac
command -v dsh >/dev/null 2>&1 || { echo "dsh command not found" >&2; exit 127; }
dsh plugin --profile "$PROFILE" add "file:$TARBALL"
echo "Installed dsh-path-opener into profile $PROFILE. Restart DSH and hard-refresh the page."
