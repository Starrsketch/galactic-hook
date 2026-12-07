#!/usr/bin/env bash
# Sets up Cosmo's listening: speech software, the speech model, and a service that runs at startup.
# Safe to run again.
set -euo pipefail
CODE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="$HOME/galactic-hook-data"
VENV="$DATA_DIR/voice-venv"
USER_NAME="$(id -un)"

echo "==> Installing audio tools"
sudo apt-get update -y
sudo apt-get install -y python3-venv alsa-utils unzip curl
sudo usermod -aG audio "$USER_NAME" || true

echo "==> Installing the speech software (a few minutes)"
[ -d "$VENV" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install --quiet --upgrade pip
"$VENV/bin/pip" install --quiet vosk
echo "==> Trying the better speech recognizer (optional)"
if "$VENV/bin/pip" install --quiet faster-whisper numpy; then echo "    Installed."; else echo "    Not available on this Pi. Cosmo will use the basic recognizer."; fi

if [ ! -d "$DATA_DIR/vosk-model" ]; then
  echo "==> Downloading the speech model (about 40 MB)"
  TMP="$(mktemp -d)"
  curl -fL --retry 3 -o "$TMP/model.zip" https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip
  unzip -q "$TMP/model.zip" -d "$TMP"
  mv "$TMP"/vosk-model-small-en-us-0.15 "$DATA_DIR/vosk-model"
  rm -rf "$TMP"
fi

echo "==> Setting Cosmo to listen whenever the Pi is on"
sudo tee /etc/systemd/system/galactic-hook-voice.service >/dev/null <<UNIT
[Unit]
Description=Galactic Hook voice assistant (Cosmo)
After=galactic-hook.service sound.target

[Service]
User=$USER_NAME
SupplementaryGroups=audio
Environment=GH_DATA_DIR=$DATA_DIR
Environment=PYTHONUNBUFFERED=1
ExecStart=$VENV/bin/python $CODE_DIR/voice/listen.py
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable galactic-hook-voice.service
sudo systemctl stop galactic-hook-voice.service 2>/dev/null || true

echo
echo "==> Microphone test: speak into the mic for the next 12 seconds."
echo "    Say:  Okay Cosmo, add yarn to my list."
sg audio -c "GH_DATA_DIR=$DATA_DIR $VENV/bin/python $CODE_DIR/voice/listen.py --test" || "$VENV/bin/python" "$CODE_DIR/voice/listen.py" --test || true

sudo systemctl restart galactic-hook-voice.service
echo
echo "Cosmo is now listening. Copy everything from 'Microphone test' down and send it to Claude."
