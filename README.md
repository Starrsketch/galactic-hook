# Galactic Hook Command Center

A framed, wall-mounted screen for Dessery, run by a Raspberry Pi 4.

## What is here

- `server/` is the small program that runs on the Pi. `defaults.json` is the starting layout.
- `web/` is the full-screen display page.
- `scripts/install.sh` sets the Pi up once. `scripts/update.sh` fetches new versions. `scripts/kiosk.sh` opens the screen full-screen at startup.

Her settings and photos are stored on the Pi in `~/galactic-hook-data`, not in this repository.

## First-time setup on the Pi

```
git clone https://github.com/Starrsketch/galactic-hook.git
bash galactic-hook/scripts/install.sh
sudo reboot
```

## Getting a new version

```
bash ~/galactic-hook/scripts/update.sh
```

## Leaving the full-screen view

With a keyboard plugged into the Pi, press Alt+F4.
