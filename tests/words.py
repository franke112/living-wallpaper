#!/usr/bin/env python3
"""The words in the picture: every one that can be shown has an English one, and the Swedish ones are as they were. windows/.venv's python tests/words.py (needs PySide6 for its JavaScript); shows nothing."""
import re, sys
from pathlib import Path
from PySide6.QtCore import QCoreApplication
from PySide6.QtQml import QJSEngine
root = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(root / "weather")); ui = root / "paket/contents/ui"; app = QCoreApplication([]); js = QJSEngine(); wrong = []
import vader
js.evaluate((ui / "gemensamt/ord.js").read_text(encoding="utf-8").replace(".pragma library", ""))
def say(code):
    v = js.evaluate(code)
    if v.isError(): sys.exit(f"{code}: {v.toString()}")
    return v.toString()
def look(what, code, sv, en):
    for lang, want in (("sv", sv), ("en", en)):
        js.evaluate(f'sprak = "{lang}"'); got = say(code)
        if got != want: wrong.append(f"{what} in {lang}: {got!r}, not {want!r}")
source = (root / "weather/vader.py").read_text(encoding="utf-8"); space = (ui / "rymden/Rymden.qml").read_text(encoding="utf-8")
same = {"Betelgeuse", "TRAPPIST-1", "Kepler-16 b", "Venus", "Mars", "Jupiter", "Uranus", "Io", "Europa", "Callisto"}      # the same in both
words = [*vader.SYMBOL[1:], *re.findall(r'"([^"]+)"', re.search(r"namnen: \(\{(.*?)\}\)", space, re.S)[1])] + ["Merkurius", "Venus", "Jorden", "Månen", "Mars", "Jupiter", "Saturnus", "det är här vi är"]
js.evaluate('sprak = "en"')
for w in words:
    if say(f"pa({w!r})") == w and w not in same: wrong.append(f"no English for {w!r}")
moon = re.findall(r'"([^"]+)"', re.search(r"names = \[(.*?)\]", source)[1]) + ["Fullmåne i dag", "Fullmåne i morgon"] + ["Fullmåne på " + d for d in ("måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag")]
for w in moon:
    if say(f"mane({w!r})") == w.lower(): wrong.append(f"no English for {w!r}")
js.evaluate('sprak = "sv"')
for w in words + moon:
    if say(f"pa({w!r})") != w or say(f"mane({w!r})") != w.lower(): wrong.append(f"the Swedish {w!r} has changed")
look("date", "datum(new Date(2026, 11, 25))", "fredag 25 december  ·  vecka 52", "Friday 25 December  ·  week 52")
look("number", "tal(-5.62, 1)", "−5,6", "−5.6"); look("wind", "streck(225) + streck(45) + streck(270)", "SVNOV", "SWNEW")
look("far", "matt('1\u00a0388 miljoner km')", "1\u00a0388 miljoner km", "1,388 million km"); look("the Moon", "matt('384 000 km')", "384 000 km", "384,000 km"); look("near", "matt('55 miljoner km')", "55 miljoner km", "55 million km")
look("light", "matt('1,3 sekunder')", "1,3 sekunder", "1.3 seconds"); look("light", "matt('77 minuter')", "77 minuter", "77 minutes"); look("light", "matt('4 tim 2 min')", "4 tim 2 min", "4 h 2 min")
print("\n".join("WRONG " + w for w in wrong) or f"PASS words: {len(words) + len(moon)} words and lines in both languages"); sys.exit(bool(wrong))
