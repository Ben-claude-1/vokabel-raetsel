#!/usr/bin/env python3
"""Kontaktbogen der Henry-Bilder zum schnellen Durchsehen: /tmp/henry-kontakt.jpg"""
from pathlib import Path

from PIL import Image, ImageDraw

DIR = Path(__file__).resolve().parents[2] / "img/henry"
files = sorted(DIR.glob("*.jpg"))
S, COLS = 256, 6
rows = (len(files) + COLS - 1) // COLS
sheet = Image.new("RGB", (COLS * S, max(1, rows) * S), "white")
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((S, S))
    x, y = (i % COLS) * S, (i // COLS) * S
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + 34, y + 22], fill="black")
    d.text((x + 6, y + 5), f.stem, fill="white")
sheet.save("/tmp/henry-kontakt.jpg", quality=85)
print(len(files), "Bilder")
