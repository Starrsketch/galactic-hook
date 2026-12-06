"""Galactic Hook Command Center: the small server that runs on the Raspberry Pi.

It serves the full-screen display page and the data that page shows.
Her settings and photos live in ~/galactic-hook-data, outside this code
folder, so updating the code never touches them.
"""
import json
import os
import shutil
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, send_from_directory

CODE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = CODE_DIR / "web"
DEFAULTS = CODE_DIR / "server" / "defaults.json"
DATA_DIR = Path(os.environ.get("GH_DATA_DIR", Path.home() / "galactic-hook-data"))
PHOTO_DIR = DATA_DIR / "photos"
CONFIG = DATA_DIR / "config.json"
PHOTO_TYPES = {".jpg", ".jpeg", ".png", ".gif", ".webp"}

app = Flask(__name__, static_folder=None)


def ensure_data():
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    if not CONFIG.exists():
        shutil.copy(DEFAULTS, CONFIG)


def load_config():
    ensure_data()
    try:
        return json.loads(CONFIG.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        # A damaged settings file should never leave the wall blank.
        return json.loads(DEFAULTS.read_text(encoding="utf-8"))


def list_photos():
    ensure_data()
    names = sorted(p.name for p in PHOTO_DIR.iterdir()
                   if p.is_file() and p.suffix.lower() in PHOTO_TYPES)
    return ["/photos/" + n for n in names]


def code_version():
    try:
        return max(int(p.stat().st_mtime) for p in WEB_DIR.iterdir() if p.is_file())
    except ValueError:
        return 0


@app.get("/")
def home():
    return redirect("/display")


@app.get("/display")
def display():
    return send_from_directory(WEB_DIR, "display.html")


@app.get("/web/<path:name>")
def web_file(name):
    return send_from_directory(WEB_DIR, name)


@app.get("/photos/<path:name>")
def photo(name):
    if Path(name).suffix.lower() not in PHOTO_TYPES:
        abort(404)
    return send_from_directory(PHOTO_DIR, name)


@app.get("/api/state")
def state():
    resp = jsonify(config=load_config(), photos=list_photos(), version=code_version())
    resp.headers["Cache-Control"] = "no-store"
    return resp


if __name__ == "__main__":
    ensure_data()
    app.run(host="0.0.0.0", port=int(os.environ.get("GH_PORT", "8080")))
