#!/usr/bin/env bash
# Saves the AI service key on this Pi so the assistant can work.
# The key is stored only here, in a file that only this user can read.
set -euo pipefail
DATA_DIR="$HOME/galactic-hook-data"
mkdir -p "$DATA_DIR"
echo "Paste your Anthropic API key, then press Enter."
echo "Nothing will appear on screen while you paste. That is normal."
read -r -s KEY
KEY="$(printf '%s' "$KEY" | tr -d '[:space:]')"
if [ -z "$KEY" ]; then echo "No key was entered. Nothing changed."; exit 1; fi
case "$KEY" in sk-ant-*) ;; *) echo "Warning: that does not look like an Anthropic key (they start with sk-ant-). Saving it anyway.";; esac
( umask 077; printf 'ANTHROPIC_API_KEY=%s\n' "$KEY" > "$DATA_DIR/secrets.env" )
chmod 600 "$DATA_DIR/secrets.env"
echo "Saved. Try typing a request into the Tell the screen box in the app."
