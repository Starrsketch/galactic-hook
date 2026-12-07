"""Galactic Hook Command Center: the small server that runs on the Raspberry Pi.

It serves the full-screen display page and the data that page shows.
Her settings and photos live in ~/galactic-hook-data, outside this code
folder, so updating the code never touches them.
"""
import json
import os
import copy
import shutil
import threading
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, request, send_from_directory

import brain

CODE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = CODE_DIR / "web"
DEFAULTS = CODE_DIR / "server" / "defaults.json"
DATA_DIR = Path(os.environ.get("GH_DATA_DIR", Path.home() / "galactic-hook-data"))
PHOTO_DIR = DATA_DIR / "photos"
CONFIG = DATA_DIR / "config.json"
BRAND_DIR = DATA_DIR / "brand"
SYNC = DATA_DIR / "sync.json"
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


def load_sync():
    try:
        data = json.loads(SYNC.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        data = {}
    data.setdefault("reminders", {})
    data.setdefault("notes", {})
    return data


def save_sync(data):
    ensure_data()
    tmp = SYNC.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
    os.replace(tmp, SYNC)


def incoming():
    """Read what the iPhone shortcut sent, whichever way it was packaged."""
    body = request.get_json(silent=True)
    if isinstance(body, dict):
        return body
    if request.form:
        return request.form.to_dict()
    return {"items": request.get_data(as_text=True)}


def as_lines(value):
    if isinstance(value, list):
        value = "\n".join(str(v) for v in value)
    lines = [ln.strip() for ln in str(value or "").replace("\r", "").split("\n")]
    return [ln for ln in lines if ln][:200]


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
    resp = jsonify(config=load_config(), photos=list_photos(), sync=load_sync(), version=code_version())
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


@app.post("/api/sync/reminders")
def sync_reminders():
    body = incoming()
    name = str(body.get("list") or "Reminders").strip()[:80]
    items = []
    for line in as_lines(body.get("items")):
        title, _, due = line.partition(" | ")
        items.append({"title": title.strip()[:300], "due": due.strip()[:60]})
    data = load_sync()
    data["reminders"][name] = {"items": items, "updated": int(time.time())}
    save_sync(data)
    count = len(items)
    return f"Sent {count} reminder{'' if count == 1 else 's'} to the command center."


@app.post("/api/sync/notes")
def sync_notes():
    body = incoming()
    name = str(body.get("name") or "Note").strip()[:80]
    text = str(body.get("text") or body.get("items") or "").replace("\r", "").strip()[:6000]
    data = load_sync()
    data["notes"][name] = {"text": text, "updated": int(time.time())}
    save_sync(data)
    return f"Sent the note \"{name}\" to the command center."


WEATHER_CACHE = {}


def fetch_weather(lat, lon):
    """Current conditions, the next hours and the next days, in Fahrenheit and mph."""
    sample = os.environ.get("GH_WEATHER_FILE")  # used only for testing without internet
    if sample:
        raw = json.loads(Path(sample).read_text(encoding="utf-8"))
    else:
        query = urllib.parse.urlencode({
            "latitude": lat, "longitude": lon, "timezone": "auto", "forecast_days": 7,
            "temperature_unit": "fahrenheit", "wind_speed_unit": "mph",
            "current": "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day",
            "hourly": "temperature_2m,weather_code,precipitation_probability,is_day",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        })
        with urllib.request.urlopen("https://api.open-meteo.com/v1/forecast?" + query, timeout=12) as resp:
            raw = json.load(resp)
    cur, hourly, daily = raw["current"], raw["hourly"], raw["daily"]
    this_hour = cur["time"][:13]
    start = next((i for i, t in enumerate(hourly["time"]) if t[:13] >= this_hour), 0)
    hours = [{"time": hourly["time"][i], "temp": hourly["temperature_2m"][i], "code": hourly["weather_code"][i],
              "pop": hourly["precipitation_probability"][i], "day": hourly["is_day"][i]}
             for i in range(start + 1, min(start + 13, len(hourly["time"])))]
    days = [{"date": daily["time"][i], "code": daily["weather_code"][i], "hi": daily["temperature_2m_max"][i],
             "lo": daily["temperature_2m_min"][i], "pop": daily["precipitation_probability_max"][i]}
            for i in range(len(daily["time"]))]
    return {"updated": int(time.time()), "hours": hours, "days": days,
            "current": {"temp": cur["temperature_2m"], "feels": cur["apparent_temperature"], "humidity": cur["relative_humidity_2m"],
                        "code": cur["weather_code"], "wind": cur["wind_speed_10m"], "day": cur.get("is_day", 1)}}


@app.get("/api/weather")
def weather():
    try:
        lat = round(float(request.args.get("lat", "")), 3)
        lon = round(float(request.args.get("lon", "")), 3)
    except ValueError:
        abort(400)
    key, hit = (lat, lon), WEATHER_CACHE.get((lat, lon))
    if hit and time.time() - hit[0] < 900:
        return jsonify(hit[1])
    try:
        data = fetch_weather(lat, lon)
    except Exception:  # no internet, or the weather service is down
        if hit:
            return jsonify(hit[1])
        return jsonify(error="unavailable"), 503
    WEATHER_CACHE[key] = (time.time(), data)
    return jsonify(data)


COMMAND_LOCK = threading.Lock()


@app.post("/api/command")
def command():
    """A typed or spoken request for the assistant."""
    text = str(incoming().get("text") or incoming().get("items") or "").strip()
    if not text:
        abort(400)
    with COMMAND_LOCK:
        cfg, sync = load_config(), load_sync()
        reply, changed = brain.run(text, cfg, sync, DATA_DIR, WEB_DIR)
        if changed:
            save_config(cfg)
        sync["voice"] = {"heard": text[:200], "reply": reply, "at": int(time.time())}
        save_sync(sync)
    return jsonify(reply=reply, changed=changed)


@app.post("/api/listening")
def listening():
    """The microphone heard the wake phrase and is waiting for the request."""
    body = incoming()
    sync = load_sync()
    sync["voice"] = {"heard": str(body.get("heard") or "Okay Cosmo")[:200], "reply": str(body.get("reply") or "Listening…")[:60],
                     "at": int(time.time())}
    save_sync(sync)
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


def apply_scene(cfg, scene):
    for key in ("tiles", "layout", "grid", "theme"):
        if key in scene:
            cfg[key] = copy.deepcopy(scene[key])
    cfg["activeScene"] = scene.get("id")


def scene_clock():
    """Switch to a saved scene when its daily time arrives."""
    last = None
    while True:
        try:
            now = time.strftime("%Y-%m-%d %H:%M")
            if now != last:
                last = now
                cfg = load_config()
                for scene in cfg.get("scenes", []):
                    if scene.get("at") == now[-5:]:
                        apply_scene(cfg, scene)
                        save_config(cfg)
                        break
        except Exception:  # never let a bad settings file stop the clock
            pass
        time.sleep(15)


if __name__ == "__main__":
    ensure_data()
    threading.Thread(target=scene_clock, daemon=True).start()
    app.run(host="0.0.0.0", port=int(os.environ.get("GH_PORT", "8080")))
