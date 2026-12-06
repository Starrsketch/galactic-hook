"""Galactic Hook Command Center: the small server that runs on the Raspberry Pi.

It serves the full-screen display page and the data that page shows.
Her settings and photos live in ~/galactic-hook-data, outside this code
folder, so updating the code never touches them.
"""
import json
import os
import shutil
import time
import uuid
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, request, send_from_directory

CODE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = CODE_DIR / "web"
DEFAULTS = CODE_DIR / "server" / "defaults.json"
DATA_DIR = Path(os.environ.get("GH_DATA_DIR", Path.home() / "galactic-hook-data"))
PHOTO_DIR = DATA_DIR / "photos"
CONFIG = DATA_DIR / "config.json"
BRAND_DIR = DATA_DIR / "brand"
PHOTO_TYPES = {".jpg", ".jpeg", ".png", ".gif", ".webp"}

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 60 * 1024 * 1024


def ensure_data():
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    BRAND_DIR.mkdir(parents=True, exist_ok=True)
    if not CONFIG.exists():
        shutil.copy(DEFAULTS, CONFIG)


def load_config():
    ensure_data()
    try:
        return json.loads(CONFIG.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        # A damaged settings file should never leave the wall blank.
        return json.loads(DEFAULTS.read_text(encoding="utf-8"))


def save_config(cfg):
    ensure_data()
    tmp = CONFIG.with_suffix(".tmp")
    tmp.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    os.replace(tmp, CONFIG)


def inside(folder, name):
    """Return the file path only if it sits directly in the folder."""
    path = folder / name
    if path.parent.resolve() != folder.resolve() or not path.is_file():
        abort(404)
    return path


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


@app.get("/app")
def phone_app():
    return send_from_directory(WEB_DIR, "app.html")


@app.put("/api/config")
def put_config():
    cfg = request.get_json(silent=True)
    if not isinstance(cfg, dict) or not isinstance(cfg.get("tiles"), list):
        abort(400)
    save_config(cfg)
    return jsonify(ok=True)


@app.post("/api/photos")
def add_photos():
    ensure_data()
    saved = []
    for f in request.files.getlist("photos"):
        ext = Path(f.filename or "").suffix.lower()
        if ext not in PHOTO_TYPES:
            continue
        name = f"{int(time.time() * 1000)}-{uuid.uuid4().hex[:6]}{ext}"
        f.save(PHOTO_DIR / name)
        saved.append("/photos/" + name)
    return jsonify(saved=saved)


@app.delete("/api/photos/<name>")
def delete_photo(name):
    inside(PHOTO_DIR, name).unlink()
    return jsonify(ok=True)


@app.post("/api/logo")
def set_logo():
    ensure_data()
    f = request.files.get("logo")
    ext = Path((f.filename if f else "") or "").suffix.lower()
    if not f or ext not in PHOTO_TYPES:
        abort(400)
    for old in BRAND_DIR.iterdir():
        old.unlink()
    name = f"logo-{int(time.time())}{ext}"
    f.save(BRAND_DIR / name)
    cfg = load_config()
    cfg["logo"] = "/brand/" + name
    save_config(cfg)
    return jsonify(logo=cfg["logo"])


@app.get("/brand/<name>")
def brand_file(name):
    return send_from_directory(BRAND_DIR, inside(BRAND_DIR, name).name)


if __name__ == "__main__":
    ensure_data()
    app.run(host="0.0.0.0", port=int(os.environ.get("GH_PORT", "8080")))
