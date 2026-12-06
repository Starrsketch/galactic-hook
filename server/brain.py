"""The assistant behind "Tell the screen" and the microphone.

It sends what was said, plus a short description of the screen, to Claude,
and Claude answers with actions (tools) that this file carries out.
The API key lives on the Pi in ~/galactic-hook-data/secrets.env and is
never stored in this code.
"""
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

API_URL = "https://api.anthropic.com/v1/messages"
DEFAULT_MODEL = "claude-haiku-5-5"
WALL_LIST = "Wall list"

TOOLS = [
    {"name": "write_note", "description": "Replace the text on the screen's Note tile. Use for 'add a note', 'write', 'put up a message'.",
     "input_schema": {"type": "object", "properties": {
         "text": {"type": "string", "description": "The note text to show."},
         "heading": {"type": "string", "description": "Optional short heading above the note."}}, "required": ["text"]}},
    {"name": "set_countdown", "description": "Set the Countdown tile to count the days until a date.",
     "input_schema": {"type": "object", "properties": {
         "label": {"type": "string", "description": "What is being counted down to, such as 'Pattern launch'."},
         "date": {"type": "string", "description": "The target date as YYYY-MM-DD."}}, "required": ["label", "date"]}},
    {"name": "show_scene", "description": "Switch the whole screen to one of her saved scenes, by name.",
     "input_schema": {"type": "object", "properties": {"name": {"type": "string", "description": "The saved scene's name."}}, "required": ["name"]}},
    {"name": "show_pet_scene", "description": "Choose which pet animation the Pets tile shows.",
     "input_schema": {"type": "object", "properties": {
         "scene": {"type": "string", "description": "A pet scene id from the list given, or 'daily' for a different scene each day."}}, "required": ["scene"]}},
    {"name": "add_list_item", "description": "Add an item to the wall list, a to-do list that lives on the screen. Use for 'remind me', 'add to my list', 'don't let me forget'.",
     "input_schema": {"type": "object", "properties": {"text": {"type": "string", "description": "The item, phrased briefly."}}, "required": ["text"]}},
    {"name": "remove_list_item", "description": "Remove or check off an item from the wall list.",
     "input_schema": {"type": "object", "properties": {"text": {"type": "string", "description": "Words from the item to remove."}}, "required": ["text"]}},
    {"name": "clear_list", "description": "Remove every item from the wall list.", "input_schema": {"type": "object", "properties": {}}},
]


def load_secrets(data_dir):
    out = {}
    try:
        for line in (Path(data_dir) / "secrets.env").read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                out[k.strip()] = v.strip()
    except OSError:
        pass
    return out


def pet_scenes(web_dir):
    try:
        text = (Path(web_dir) / "pets.js").read_text(encoding="utf-8")
    except OSError:
        return {}
    return dict(re.findall(r'\{ id: "([a-z]+)", title: "([^"]+)"', text))


# ---------- helpers that change the screen
def overlaps(a, b):
    return a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"] and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]


def find_spot(cfg, sizes):
    for w, h in sizes:
        for y in range(1, 14 - h):
            for x in range(1, 14 - w):
                r = {"x": x, "y": y, "w": w, "h": h}
                if not any(overlaps(r, t) for t in cfg["tiles"]):
                    return r
    return None


def to_twelve_rows(cfg):
    grid = cfg.get("grid") or {}
    rows = grid.get("rows") or 6
    if rows != 12:
        k = 12 / rows
        for t in cfg["tiles"]:
            t["y"] = round((t["y"] - 1) * k) + 1
            t["h"] = max(1, round(t["h"] * k))
        cfg["grid"] = {"columns": 12, "rows": 12, "gap": grid.get("gap", 20)}


def tile(cfg, kind, match=None):
    for t in cfg["tiles"]:
        if t.get("type") == kind and (match is None or match(t)):
            return t
    return None


def ensure_tile(cfg, kind, settings, sizes, match=None):
    """Return the tile of this kind, adding one in open space if needed. None means no room."""
    t = tile(cfg, kind, match)
    if t:
        return t
    to_twelve_rows(cfg)
    spot = find_spot(cfg, sizes)
    if not spot:
        # Full screen: make room by taking four rows off the bottom of the biggest tile.
        big = max(cfg["tiles"], key=lambda t: t["w"] * t["h"], default=None)
        if not big or big["h"] < 7 or big["w"] < 3:
            return None
        big["h"] -= 4
        spot = {"x": big["x"], "y": big["y"] + big["h"], "w": big["w"], "h": 4}
    t = dict(spot, id=f"{kind}-{int(time.time() * 1000)}", type=kind, settings=settings)
    cfg["tiles"].append(t)
    cfg["layout"] = "custom"
    return t


def act(name, args, cfg, sync, scenes):
    """Carry out one action. Returns a short sentence saying what happened."""
    small = [(4, 3), (3, 3), (3, 2), (2, 2)]
    if name == "write_note":
        t = ensure_tile(cfg, "sticky", {"title": "Note", "text": ""}, small)
        if not t:
            return "There's no room for a Note tile. Make space in the app first."
        t.setdefault("settings", {})["text"] = str(args.get("text", ""))[:600]
        if args.get("heading"):
            t["settings"]["title"] = str(args["heading"])[:40]
        return "Note updated."
    if name == "set_countdown":
        date = str(args.get("date", ""))
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
            return "I couldn't work out that date."
        t = ensure_tile(cfg, "countdown", {}, small)
        if not t:
            return "There's no room for a Countdown tile. Make space in the app first."
        t["settings"] = {"label": str(args.get("label", ""))[:60], "date": date}
        return f"Counting down to {t['settings']['label'] or date}."
    if name == "show_scene":
        want = str(args.get("name", "")).strip().lower()
        saved = cfg.get("scenes", [])
        hit = next((s for s in saved if s.get("name", "").lower() == want), None) or \
            next((s for s in saved if want and want in s.get("name", "").lower()), None)
        if not hit:
            return "I couldn't find a saved scene with that name."
        for key in ("tiles", "layout", "grid", "theme"):
            if key in hit:
                cfg[key] = json.loads(json.dumps(hit[key]))
        cfg["activeScene"] = hit.get("id")
        return f"Showing {hit['name']}."
    if name == "show_pet_scene":
        scene = str(args.get("scene", "")).strip().lower()
        if scene != "daily" and scene not in scenes:
            return "I don't know that pet scene."
        t = ensure_tile(cfg, "pets", {"names": True}, [(4, 4), (4, 3), (3, 3)])
        if not t:
            return "There's no room for a Pets tile. Make space in the app first."
        t.setdefault("settings", {})["scene"] = "" if scene == "daily" else scene
        return "Pets are back to a new scene each day." if scene == "daily" else f"Showing {scenes[scene]}."
    wall = sync.setdefault("reminders", {}).setdefault(WALL_LIST, {"items": [], "updated": 0})
    if name == "add_list_item":
        text = str(args.get("text", "")).strip()[:200]
        if not text:
            return "I didn't catch what to add."
        wall["items"].append({"title": text, "due": ""})
        wall["updated"] = int(time.time())
        shown = ensure_tile(cfg, "reminders", {"list": WALL_LIST}, [(4, 5), (4, 4), (4, 3), (3, 3)],
                            match=lambda t: (t.get("settings") or {}).get("list") == WALL_LIST)
        return f"Added to the wall list: {text}." + ("" if shown else " There's no room to show the list yet.")
    if name == "remove_list_item":
        want = str(args.get("text", "")).strip().lower()
        hit = next((i for i in wall["items"] if want and want in i["title"].lower()), None)
        if not hit:
            return "I couldn't find that on the wall list."
        wall["items"].remove(hit)
        wall["updated"] = int(time.time())
        return f"Removed: {hit['title']}."
    if name == "clear_list":
        wall["items"] = []
        wall["updated"] = int(time.time())
        return "Wall list cleared."
    return ""


def describe(cfg, sync, scenes):
    note = tile(cfg, "sticky")
    count = tile(cfg, "countdown")
    wall = (sync.get("reminders") or {}).get(WALL_LIST, {}).get("items", [])
    lines = [
        "Today is " + time.strftime("%A, %B %d, %Y") + ".",
        "Note tile: " + (json.dumps((note.get("settings") or {}).get("text", "")) if note else "none"),
        "Countdown tile: " + (json.dumps(count.get("settings") or {}) if count else "none"),
        "Saved scenes: " + (", ".join(s.get("name", "") for s in cfg.get("scenes", [])) or "none"),
        "Pet scenes (id: title): " + "; ".join(f"{k}: {v}" for k, v in scenes.items()),
        "Wall list items: " + (", ".join(i["title"] for i in wall) or "none"),
    ]
    return "\n".join(lines)


def run(text, cfg, sync, data_dir, web_dir):
    """Handle one spoken or typed request. Returns (reply, changed)."""
    secrets = load_secrets(data_dir)
    key = secrets.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        return "The assistant isn't set up yet. Run the set-key script on the Pi first.", False
    scenes = pet_scenes(web_dir)
    body = {
        "model": secrets.get("GH_AI_MODEL", DEFAULT_MODEL),
        "max_tokens": 500,
        "system": ("You control a wall-mounted display in Dessery's home, called the command center. "
                   "Carry out what she asks by calling the tools. You may call several tools. "
                   "You cannot change the Reminders app on her iPhone; for things to remember, use the wall list. "
                   "If she asks something the tools cannot do, say so in one short, friendly sentence. "
                   "Keep any reply under 20 words.\n\nCurrent screen:\n" + describe(cfg, sync, scenes)),
        "tools": TOOLS,
        "messages": [{"role": "user", "content": text[:1000]}],
    }
    req = urllib.request.Request(
        secrets.get("GH_AI_URL") or os.environ.get("GH_AI_URL") or API_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01"},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            answer = json.load(resp)
    except urllib.error.HTTPError as err:
        if err.code == 401:
            return "The API key was not accepted. Run the set-key script again.", False
        if err.code in (402, 403):
            return "The AI account refused the request. Check its credits and access.", False
        return f"The AI service returned an error ({err.code}). Try again in a moment.", False
    except Exception:
        return "I couldn't reach the AI service. Check the internet connection.", False
    done, said = [], []
    for block in answer.get("content", []):
        if block.get("type") == "tool_use":
            result = act(block.get("name"), block.get("input") or {}, cfg, sync, scenes)
            if result:
                done.append(result)
        elif block.get("type") == "text" and block.get("text", "").strip():
            said.append(block["text"].strip())
    if done:
        return " ".join(done), True
    return (" ".join(said) or "I'm not sure what to do with that.")[:240], False
