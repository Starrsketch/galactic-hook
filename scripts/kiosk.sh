#!/usr/bin/env bash
# Opens the command center full-screen. Started automatically when the Pi's desktop loads.
exec 9>"/tmp/galactic-hook-kiosk.lock"
flock -n 9 || exit 0   # already running

URL="http://localhost:8080/display"
BROWSER="$(command -v chromium || command -v chromium-browser || true)"
[ -z "$BROWSER" ] && exit 1

# Wait up to a minute for the server to answer.
for _ in $(seq 1 60); do
  curl -fs -o /dev/null "http://localhost:8080/api/state" && break
  sleep 1
done

# Stop Chromium offering to "restore pages" after a power cut.
PREFS="$HOME/.config/chromium/Default/Preferences"
if [ -f "$PREFS" ]; then
  sed -i 's/"exited_cleanly":false/"exited_cleanly":true/; s/"exit_type":"Crashed"/"exit_type":"Normal"/' "$PREFS" || true
fi

"$BROWSER" "$URL" --kiosk --noerrdialogs --disable-infobars --no-first-run \
  --disable-session-crashed-bubble --disable-features=Translate \
  --password-store=basic --check-for-update-interval=31536000 \
  --enable-features=OverlayScrollbar --start-maximized
