#!/usr/bin/env bash
# Fetches the newest version of the command center. Her settings and photos are not touched.
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
chmod +x scripts/*.sh
sudo systemctl restart galactic-hook.service
echo "Updated. The screen refreshes itself within a few seconds."
