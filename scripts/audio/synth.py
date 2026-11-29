"""Spricht die Sätze aus der Job-Datei mit edge-tts und schreibt <dir>/<key>.mp3.
Aufruf nur über build.mjs (uv run --with edge-tts python synth.py job.json)."""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

job = json.loads(Path(sys.argv[1]).read_text())
out = Path(job["dir"])
voices = job["voices"]
sem = asyncio.Semaphore(6)
failed = []


async def one(it):
    v = voices[it["tag"]]
    target = out / (it["key"] + ".mp3")
    tmp = target.with_suffix(".part")
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(it["text"], v["voice"], rate=v["rate"], pitch=v["pitch"]).save(str(tmp))
                if tmp.stat().st_size > 500:
                    tmp.rename(target)
                    return
            except Exception as e:  # noqa: BLE001
                err = e
            await asyncio.sleep(1 + attempt)
        failed.append((it["text"], str(err) if "err" in dir() else "leer"))


async def main():
    await asyncio.gather(*(one(i) for i in job["items"]))


asyncio.run(main())
for t, e in failed:
    print("FEHLER:", t[:60], e)
print(f"{len(job['items']) - len(failed)} erzeugt, {len(failed)} fehlgeschlagen")
