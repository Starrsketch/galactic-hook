#!/usr/bin/env python3
"""Cosmo's ears: listens on the USB microphone for "Okay Cosmo", then sends
what was said to the command center's assistant.

Speech is turned into text here on the Pi (nothing is recorded to disk, and
no audio leaves the house). Only the text of a request that follows the wake
phrase is passed on.

  python listen.py          run forever (this is what the service does)
  python listen.py --test   listen for 12 seconds and print what was heard
"""
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

RATE = 16000
CHUNK = 4000  # bytes: an eighth of a second of 16-bit mono audio
DATA_DIR = Path(os.environ.get("GH_DATA_DIR", Path.home() / "galactic-hook-data"))
MODEL_DIR = DATA_DIR / "vosk-model"
SERVER = os.environ.get("GH_SERVER", "http://localhost:8080")
FOLLOW_UP_SECONDS = 8

# The basic recognizer does not know the word "Cosmo", so it writes what it sounds like.
# One-word spellings count on their own. Two-word mishearings such as "cause more" only
# count right after "okay" or "hey", so ordinary talk like "because my" does not wake it.
ONE_WORD = ["cosmo", "cosmos", "cozmo", "cosimo", "kosmo", "cosmic", "cuzco", "costco", "cosmopolitan"]
FIRST = ["cos", "cause", "coz", "cuz", "because", "cars", "cas", "kos", "cost", "costs", "caused", "calls", "cosy", "cozy", "kaz", "gauze", "goes"]
SECOND = ["mo", "more", "moe", "mow", "mole", "mode", "most", "mall", "ma", "mom", "mow", "no", "know", "though", "bow", "my", "me", "mill"]
HELLO = r"(?:okay|ok|o k|hey|oh kay|a k|oh k|k)"
WAKE = re.compile(
    r"\b(?:" + HELLO + r"\s+)?(?:" + "|".join(ONE_WORD) + r")\b[\s,.!?]*"
    r"|\b" + HELLO + r"\s+(?:" + "|".join(FIRST) + r")\s+(?:" + "|".join(SECOND) + r")\b[\s,.!?]*", re.I)


def log(*parts):
    print(time.strftime("%H:%M:%S"), *parts, flush=True)


def find_wake(text):
    """Return (found, words after the wake phrase)."""
    m = WAKE.search(text or "")
    if not m:
        return False, ""
    return True, text[m.end():].strip(" ,.!?")


def microphone():
    """The ALSA name of the first USB microphone, such as plughw:CARD=Microphone,DEV=0."""
    forced = os.environ.get("GH_MIC")
    if forced:
        return forced
    out = subprocess.run(["arecord", "-l"], capture_output=True, text=True).stdout
    m = re.search(r"card \d+: (\S+) \[", out)
    if not m:
        raise SystemExit("No microphone found. Plug it in and try again.")
    return f"plughw:CARD={m.group(1)},DEV=0"


def open_mic():
    return subprocess.Popen(["arecord", "-q", "-D", microphone(), "-f", "S16_LE", "-r", str(RATE), "-c", "1", "-t", "raw"],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def post(path, payload):
    req = urllib.request.Request(SERVER + path, data=json.dumps(payload).encode("utf-8"),
                                 headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.load(resp) if "json" in resp.headers.get("Content-Type", "") else {}


class Whisper:
    """Optional better speech-to-text for the request itself. Used only if it is installed."""

    def __init__(self):
        self.model = None
        if os.environ.get("GH_WHISPER", "1") == "0":
            return
        try:
            from faster_whisper import WhisperModel
            self.model = WhisperModel(os.environ.get("GH_WHISPER_MODEL", "tiny.en"), device="cpu", compute_type="int8")
            log("Using Whisper for requests.")
        except Exception as err:  # not installed, or could not load
            log("Whisper not available, using the basic recognizer:", type(err).__name__)

    def text(self, pcm):
        if not self.model or not pcm:
            return None
        try:
            import numpy as np
            audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
            hint = "Okay Cosmo. Dessery, Olive, Demi, Josie, Blackie, Mousse, Galactic Hook, wall list, countdown, scene."
            segments, _ = self.model.transcribe(audio, language="en", beam_size=1, initial_prompt=hint)
            return " ".join(s.text.strip() for s in segments).strip()
        except Exception as err:
            log("Whisper failed on this request:", type(err).__name__)
            return None


def level(pcm):
    """Loudness of a chunk from 0 to 100, for the test mode."""
    import array
    a = array.array("h", pcm[: len(pcm) // 2 * 2])
    return min(100, int(max((abs(x) for x in a), default=0) / 327.68))


def handle(said, pcm, whisper):
    began = time.time()
    try:  # show right away that the request was caught
        post("/api/listening", {"heard": said, "reply": "Thinking…"})
    except Exception:
        pass
    better = whisper.text(pcm)
    heard_at = time.time()
    if better:
        found, rest = find_wake(better)
        said = rest if found and rest else (better if not found else said)
    said = said.strip()
    if len(said) < 3:
        return
    log("Request:", said)
    try:
        reply = post("/api/command", {"text": said}).get("reply", "")
        log("Cosmo:", reply, f"(speech {heard_at - began:.1f}s, thinking {time.time() - heard_at:.1f}s)")
    except Exception as err:
        log("Could not reach the command center:", err)


def main():
    test = "--test" in sys.argv
    try:
        from vosk import KaldiRecognizer, Model, SetLogLevel
    except ImportError:
        raise SystemExit("The speech software is not installed. Run scripts/install-voice.sh first.")
    if not MODEL_DIR.is_dir():
        raise SystemExit(f"The speech model is missing from {MODEL_DIR}. Run scripts/install-voice.sh first.")
    SetLogLevel(-1)
    rec = KaldiRecognizer(Model(str(MODEL_DIR)), RATE)
    whisper = Whisper() if not test else None
    mic = open_mic()
    log("Listening on", microphone(), "(test mode: say a few sentences)" if test else "for 'Okay Cosmo'")
    started, peak, buffer, waiting_until = time.time(), 0, bytearray(), 0
    while True:
        chunk = mic.stdout.read(CHUNK)
        if not chunk:
            err = mic.stderr.read().decode(errors="replace").strip()
            raise SystemExit("The microphone stopped: " + (err or "no audio"))
        buffer.extend(chunk)
        if len(buffer) > RATE * 2 * 20:      # never hold more than 20 seconds
            del buffer[: len(buffer) - RATE * 2 * 20]
        if test:
            peak = max(peak, level(chunk))
        final = rec.AcceptWaveform(chunk)
        if not final and len(buffer) > RATE:    # during silence keep only the last half second
            if not json.loads(rec.PartialResult()).get("partial"):
                del buffer[: len(buffer) - RATE]
        if final:                              # a pause: one utterance is complete
            text = json.loads(rec.Result()).get("text", "").strip()
            pcm, buffer = bytes(buffer), bytearray()
            if test:
                if text:
                    found, rest = find_wake(text)
                    log(f"Heard: {text!r}" + ("   <-- wake phrase found" if found else ""))
            elif text:
                found, rest = find_wake(text)
                if found and len(rest.split()) >= 2:
                    handle(rest, pcm, whisper)
                    waiting_until = 0
                elif found:
                    log("Wake phrase heard, waiting for the request.")
                    waiting_until = time.time() + FOLLOW_UP_SECONDS
                    try:
                        post("/api/listening", {})
                    except Exception:
                        pass
                elif time.time() < waiting_until:
                    handle(text, pcm, whisper)
                    waiting_until = 0
        if test and time.time() - started > 12:
            log(f"Done. Loudest level was {peak} out of 100." + (" That is very quiet: move closer or raise the mic volume." if peak < 8 else ""))
            mic.terminate()
            return


if __name__ == "__main__":
    main()
