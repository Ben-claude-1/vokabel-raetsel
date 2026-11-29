"""Spricht die Sätze aus der Job-Datei mit Bens Stimmklon (XTTS v2) und schreibt
<dir>/<key>.mp3. Nur über build.mjs aufrufen — und mit dem venv des Klon-Projekts:

  ~/Projects/fasnacht-voice-clone/.venv/bin/python scripts/audio/synth_xtts.py job.json

Nur Hochdeutsch (Dialekt ist mit XTTS instabil). XTTS hängt gern Gemurmel hinter
den letzten Satz oder bricht bei Kurztexten aus: darum bis zu 4 Versuche pro Satz,
Länge gegen Textlänge geprüft, bester gültiger Versuch gewinnt. Sätze ohne gültigen
Versuch landen in <dir>/../xtts-failed.json und bekommen die Rückfallstimme.
"""
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

os.environ.setdefault("COQUI_TOS_AGREED", "1")
KLON = Path.home() / "Projects" / "fasnacht-voice-clone"
sys.path.insert(0, str(KLON))

import soundfile as sf  # noqa: E402
from TTS.api import TTS  # noqa: E402
from trim import endpunkt  # noqa: E402

REFERENZ = "/Users/ben/Projects/claudecodeui/Fasnacht/ben_referenz.wav"
VERSUCHE = 4
ZIEL_S_PRO_ZEICHEN = 0.085  # typische Sprechgeschwindigkeit des Klons


def gueltig(dauer: float, zeichen: int) -> bool:
    return (0.25 + 0.04 * zeichen) <= dauer <= (1.2 + 0.16 * zeichen)


def main():
    job = json.loads(Path(sys.argv[1]).read_text())
    out = Path(job["dir"])
    tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cpu")
    ok, failed = [], []
    t0 = time.time()
    tmp = Path(tempfile.mkdtemp(prefix="xtts-"))
    for n, it in enumerate(job["items"], 1):
        text = it["text"]
        best = None
        for _ in range(VERSUCHE):
            wav = tmp / "v.wav"
            tts.tts_to_file(text=text, speaker_wav=REFERENZ, language="de", file_path=str(wav))
            a, r = sf.read(wav)
            m = a if a.ndim == 1 else a.mean(axis=1)
            a = a[: endpunkt(m, r)]
            dauer = len(a) / r
            if gueltig(dauer, len(text)):
                score = abs(dauer / len(text) - ZIEL_S_PRO_ZEICHEN)
                if best is None or score < best[0]:
                    best = (score, a, r)
                if score < 0.03:
                    break
        if best is None:
            failed.append(it["key"])
            continue
        _, a, r = best
        sf.write(tmp / "ok.wav", a, r)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / "ok.wav"), "-ac", "1", "-ar", "24000",
             "-af", "loudnorm=I=-19:TP=-2", "-b:a", "56k", str(out / (it["key"] + ".mp3"))],
            check=True,
        )
        ok.append(it["key"])
        if n % 25 == 0:
            print(f"{n}/{len(job['items'])} ({int(time.time() - t0)} s)", flush=True)
            Path(job["result"]).write_text(json.dumps({"ok": ok, "failed": failed}))
    Path(job["result"]).write_text(json.dumps({"ok": ok, "failed": failed}))
    print(f"XTTS: {len(ok)} erzeugt, {len(failed)} ohne gültigen Versuch")


main()
