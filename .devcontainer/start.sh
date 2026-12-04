#!/usr/bin/env bash
set -euo pipefail
cd /workspaces/ngo-platform
mkdir -p .data
if pgrep -f 'next dev' >/dev/null; then exit 0; fi
nohup npm run dev > .data/dev.log 2>&1 < /dev/null &
echo 'NGO demo server starting; open forwarded private port 3000. Logs: .data/dev.log'
