#!/usr/bin/env python3
"""Adventskalender: 24 Bilder von Henry (schwarzer Zwergpudel) lokal erzeugen.

Läuft mit FLUX.1-schnell (4-Bit) über mflux aus ~/Projects/KI-Bilder — nichts
geht in die Cloud. Danach werden die PNGs auf 512 px verkleinert und als JPEG
nach img/henry/NN.jpg gelegt (die App lädt sie von dort).

  python3 scripts/advent/henry_bilder.py            # alle fehlenden Tage
  python3 scripts/advent/henry_bilder.py 3 17       # nur diese Tage neu
  python3 scripts/advent/henry_bilder.py 3 --seed 99
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KI = Path.home() / "Projects/KI-Bilder"
MFLUX = KI / ".venv/bin/mflux-generate"
RAW = KI / "ausgabe/henry-advent"
OUT = ROOT / "img/henry"

HENRY = (
    "cute children's book illustration of a small black toy poodle with tightly curled fluffy black fur, "
    "round fluffy head, long floppy curly ears, shiny dark brown eyes, black nose, "
    "thin black collar with a small silver tag"
)
STYLE = "soft warm christmas colors, adorable, cozy, digital watercolor, clean simple background, no text, no letters, no signature, no watermark"

# Tag -> Pose/Szene. Die Reihenfolge der Texte in der App steht in src/core/advent.js.
POSES = {
    1: "sitting proudly and wearing a red santa hat, fairy lights in the background",
    2: "curled up asleep in a basket with a red plaid blanket, a candle glowing nearby",
    3: "playing in fresh snow, jumping with snowflakes on its fur",
    4: "carrying a small wrapped present with a golden bow in its mouth",
    5: "wearing a cozy red and white knitted christmas sweater, sitting",
    6: "peeking out of a big red christmas boot filled with sweets and nuts, Saint Nicholas day",
    7: "lying on its back next to a decorated christmas tree, paws in the air, happy",
    8: "wearing a green elf hat with a bell, wagging its tail",
    9: "sitting in a snowy forest next to a little snowman with a carrot nose",
    10: "holding a candy cane in its mouth, playful",
    11: "wearing little reindeer antlers headband, sitting in the snow",
    12: "looking at gingerbread cookies on a kitchen table with big curious eyes",
    13: "tangled playfully in a string of christmas lights, funny",
    14: "sitting by a warm fireplace with stockings hanging above",
    15: "riding on a small wooden sled down a snowy hill, ears flying",
    16: "wearing a long striped red and white scarf, walking through snow",
    17: "sitting next to a mug of hot chocolate with marshmallows, cozy window with snow",
    18: "with a big red ribbon bow on its head like a present",
    19: "sitting in falling snow, looking up and catching a big snowflake on its nose, tongue out, happy, winter scenery",
    20: "sleeping under a christmas tree between wrapped presents",
    21: "sitting in a cardboard box with wrapping paper, looking innocent",
    22: "wearing a golden star on its head, sitting on a snowy rooftop at night with stars",
    23: "holding a wooden letter to santa in its mouth, red mailbox in the background",
    24: "sitting next to a beautifully decorated christmas tree with presents on christmas eve, wearing a santa hat, magical golden light",
}


def make(day: int, seed: int) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    png = RAW / f"{day:02d}.png"
    png.unlink(missing_ok=True)  # mflux überschreibt nicht, sondern legt sonst NN_1.png an
    prompt = f"{HENRY}, {POSES[day]}, {STYLE}"
    subprocess.run(
        [str(MFLUX), "--model", "madroid/flux.1-schnell-mflux-4bit", "--base-model", "schnell",
         "--steps", "4", "--width", "768", "--height", "768", "--seed", str(seed),
         "--output", str(png), "--prompt", prompt],
        check=True, cwd=KI, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    jpg = OUT / f"{day:02d}.jpg"
    subprocess.run(["sips", "-Z", "512", "-s", "format", "jpeg", "-s", "formatOptions", "78",
                    str(png), "--out", str(jpg)], check=True, stdout=subprocess.DEVNULL)
    print(f"Tag {day:2d} fertig ({jpg.stat().st_size // 1024} KB)", flush=True)


def main() -> None:
    args = sys.argv[1:]
    seed = None
    if "--seed" in args:
        i = args.index("--seed")
        seed = int(args[i + 1])
        del args[i:i + 2]
    days = [int(a) for a in args] or [d for d in POSES if not (OUT / f"{d:02d}.jpg").exists()]
    for d in days:
        make(d, seed if seed is not None else 1000 + d)


if __name__ == "__main__":
    main()
