#!/usr/bin/env bash
# One-time setup on the Raspberry Pi. Safe to run again.
set -euo pipefail

CODE_DIR="$(cd "$(dirname "$0")/.." && pwd)"
USER_NAME="$(id -un)"
DATA_DIR="$HOME/galactic-hook-data"

echo "==> Installing what the command center needs"
sudo apt-get update -y
sudo apt-get install -y python3-flask curl git
if ! command -v chromium >/dev/null && ! command -v chromium-browser >/dev/null; then
  echo "==> Installing the Chromium browser that shows the screen"
  sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser
fi

echo "==> Creating the folder for her settings and photos"
mkdir -p "$DATA_DIR/photos"
chmod +x "$CODE_DIR/scripts/"*.sh

echo "==> Setting the server to start whenever the Pi turns on"
sudo tee /etc/systemd/system/galactic-hook.service >/dev/null <<UNIT
[Unit]
Description=Galactic Hook Command Center
After=network.target

[Service]
User=$USER_NAME
WorkingDirectory=$CODE_DIR
Environment=GH_DATA_DIR=$DATA_DIR
ExecStart=/usr/bin/python3 $CODE_DIR/server/app.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable galactic-hook.service
sudo systemctl restart galactic-hook.service

echo "==> Setting the screen to open full-screen when the desktop loads"
LINE="$CODE_DIR/scripts/kiosk.sh &"
mkdir -p "$HOME/.config/labwc"
touch "$HOME/.config/labwc/autostart"
grep -qxF "$LINE" "$HOME/.config/labwc/autostart" || echo "$LINE" >> "$HOME/.config/labwc/autostart"

mkdir -p "$HOME/.config/autostart"
cat > "$HOME/.config/autostart/galactic-hook-kiosk.desktop" <<DESK
[Desktop Entry]
Type=Application
Name=Galactic Hook Command Center
Exec=$CODE_DIR/scripts/kiosk.sh
X-GNOME-Autostart-enabled=true
DESK

echo "==> Keeping the screen from going to sleep"
if command -v raspi-config >/dev/null; then
  sudo raspi-config nonint do_blanking 1 || true
fi

echo "==> Checking the server"
for _ in $(seq 1 20); do
  if curl -fs -o /dev/null http://localhost:8080/api/state; then
    echo
    echo "All set. Restart the Pi to see the command center:  sudo reboot"
    exit 0
  fi
  sleep 1
done
echo
echo "The server did not answer. Copy the lines below and send them to Claude:"
sudo systemctl status galactic-hook.service --no-pager | tail -n 20
exit 1
