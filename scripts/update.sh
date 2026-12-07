#!/usr/bin/env bash
# Fetches the newest version of the command center. Her settings and photos are not touched.
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
chmod +x scripts/*.sh
sudo systemctl restart galactic-hook.service
if systemctl list-unit-files galactic-hook-voice.service >/dev/null 2>&1 && systemctl is-enabled --quiet galactic-hook-voice.service 2>/dev/null; then
  sudo systemctl restart galactic-hook-voice.service
fi
echo "Updated. The screen refreshes itself within a few seconds."
