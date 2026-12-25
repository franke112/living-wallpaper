"""The pictures that somebody has chosen for the wallpaper: which they are, whose turn it is, and what the menu says about them. ui/Egna.qml draws them.

Kept in pictures.json: files and folders, how often the picture changes, and what stands on top of it. Only the names are kept, the pictures are read where they lie and go nowhere.
Every screen has a picture of its own. The order is shuffled once and stays the same when pictures come to a folder, and whose turn it is follows the clock: after a restart it goes on where it was.
The disk is only read on a thread, for a folder may lie on a slow disk or in a cloud.
"""
import hashlib, json, math, os, sys, threading, time
from PySide6.QtCore import Property, QObject, QStandardPaths, QTimer, QUrl, Signal, Slot
from PySide6.QtGui import QImageReader
from PySide6.QtWidgets import QFileDialog
if sys.platform == "win32": import heic

HEIC = heic.KINDS if sys.platform == "win32" else ()      # those of an iPhone: Windows reads them (heic.py)
KINDS = (".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", *HEIC)
EVERY = (300, 1800, 3600, 86400)
SHOWN = ("allt", "klocka", "inget")
MOST = 20000                                              # pictures; more than anybody sees, and quick to go through
QImageReader.setAllocationLimit(1024)                     # MB: a panorama of 200 million points is read too, and then made smaller


def find(paths):
    """The pictures among these files and in these folders and the folders in them"""
    out = []
    for p in paths:
        if os.path.isdir(p):
            for d, inner, files in os.walk(p):
                inner[:] = [i for i in inner if i[:1] not in ".$"]
                out += [os.path.join(d, f) for f in files if f.lower().endswith(KINDS) and f[:1] != "."]
                if len(out) >= MOST: break
        elif p.lower().endswith(KINDS) and os.path.isfile(p): out.append(p)
    return list(dict.fromkeys(out))[:MOST]


class Egna(QObject):
    andrat, chosen, _found = Signal(), Signal(bool), Signal(int, object)      # something is different; somebody has chosen pictures (or, False, changed their mind)

    def __init__(self, state, sv):
        super().__init__()
        self.file, self.sv, self.screens = state / "pictures.json", sv, 1
        try: d = json.loads(self.file.read_text(encoding="utf-8"))
        except (OSError, ValueError): d = {}
        if not isinstance(d, dict): d = {}
        self.paths = [p for p in d.get("paths", []) if isinstance(p, str)] if isinstance(d.get("paths"), list) else []
        self.every = d["every"] if d.get("every") in EVERY else 1800
        self.step = d["step"] if isinstance(d.get("step"), int) else 0
        self.shown = d["shown"] if d.get("shown") in SHOWN else "allt"
        self.all, self.bad, self.turn, self.round, self.looked, self.busy = [], set(), None, 0, 0.0, False
        self._found.connect(self._take); self.look()

    def save(self):
        try:
            new = self.file.with_suffix(".new"); new.write_text(json.dumps(dict(paths=self.paths, every=self.every, step=self.step, shown=self.shown), ensure_ascii=False), encoding="utf-8"); os.replace(new, self.file)
        except OSError as e: print("the choice of pictures is not saved:", e, file=sys.stderr)

    # ---- which pictures there are
    def look(self):
        self.round += 1; self.looked = time.monotonic(); self.busy = bool(self.paths)
        if self.paths: threading.Thread(target=lambda n, p: self._found.emit(n, sorted(find(p), key=lambda f: hashlib.md5(f.encode("utf-8", "replace")).digest())), args=(self.round, list(self.paths)), daemon=True).start()
        else: self._take(self.round, [])

    def _take(self, n, found):
        if n != self.round: return                        # another choice was made meanwhile
        new = found != self.all or bool(self.bad); self.all, self.bad, self.busy = found, set(), False; self.turn = self.now()
        if new or not found: self.andrat.emit()

    def now(self):
        t = time.time(); return int((t + time.localtime(t).tm_gmtoff)//self.every) + self.step      # by the clock on the wall: "every day" is at midnight

    def tick(self):                                       # once a second while somebody sees the wallpaper
        if self.turn is not None and self.now() != self.turn: self.turn = self.now(); self.andrat.emit()
        if self.paths and time.monotonic() - self.looked > (600 if self.good() else 20): self.look()      # new pictures in the folder; or the disk has come back

    def good(self): return [p for p in self.all if p not in self.bad] if self.bad else self.all

    @Slot(int, result=str)
    def bild(self, screen):
        l = self.good()
        if not l: return ""
        t, k, n = self.turn or 0, max(1, self.screens), len(l); g = math.gcd(n, k)
        p = l[(t*k + screen + (t//(n//g) if g > 1 else 0)) % n]; return heic.url(p) if HEIC and p.lower().endswith(HEIC) else QUrl.fromLocalFile(p).toString(QUrl.FullyEncoded)      # when the same pictures would come back to the same screens it goes one step further, or two pictures on two screens would never change

    @Slot(str)
    def dalig(self, url):                                 # it cannot be read, or it is gone: the next one instead
        p = os.path.normpath(heic.path(url) if url.startswith("image://heic/") else QUrl(url).toLocalFile()); hit = [f for f in self.all if os.path.normpath(f) == p and f not in self.bad]
        if hit: print("cannot show a chosen picture", file=sys.stderr); self.bad.update(hit); QTimer.singleShot(0, self.andrat.emit)

    # ---- what the menu shows and asks for
    antal = Property(int, lambda self: len(self.good()), notify=andrat)
    prov = Property(str, lambda self: self.bild(0), notify=andrat)
    ofta = Property(int, lambda self: self.every, notify=andrat)
    visas = Property(str, lambda self: self.shown, notify=andrat)

    def _words(self):
        n = len(self.good()); names = [os.path.basename(os.path.normpath(p)) or p for p in self.paths if not p.lower().endswith(KINDS)]
        if not self.paths: return "Bilderna stannar på din dator." if self.sv else "Your pictures stay on your computer."
        if HEIC and heic.missing and any(p.lower().endswith(HEIC) for p in self.bad): return "iPhone-bilderna (HEIC) kan inte läsas: installera HEIF- och HEVC-tilläggen från Microsoft Store." if self.sv else "The iPhone pictures (HEIC) cannot be read: install the HEIF and HEVC extensions from Microsoft Store."
        if self.busy and not n: return "Letar efter bilder …" if self.sv else "Looking for pictures …"
        if not n: return "Hittar inga bilder där. JPG, HEIC, PNG, WebP och BMP går bra." if self.sv else "No pictures found there. JPG, HEIC, PNG, WebP and BMP will do."
        many = f"{n} {'bild' if n == 1 else 'bilder'}" if self.sv else f"{n} {'picture' if n == 1 else 'pictures'}"
        return many + (f" {'i' if self.sv else 'in'} {names[0] if len(names[0]) < 40 else names[0][:38] + '…'}" if names else "")
    ord = Property(str, _words, notify=andrat)

    @Slot(bool)
    def valj(self, folder): QTimer.singleShot(0, lambda: self.ask(folder))

    def ask(self, folder):                                # the ordinary window of the computer for choosing files
        at = QStandardPaths.writableLocation(QStandardPaths.PicturesLocation)
        for p in self.paths[:1]:
            if os.path.exists(p): at = p if os.path.isdir(p) else os.path.dirname(p)
        if folder: got = [QFileDialog.getExistingDirectory(None, "Välj en mapp med bilder" if self.sv else "Choose a folder with pictures", at)]
        else: got = QFileDialog.getOpenFileNames(None, "Välj bilder" if self.sv else "Choose pictures", at, ("Bilder" if self.sv else "Pictures") + " (" + " ".join("*" + k for k in KINDS) + ")")[0]
        self.take([os.path.normpath(p) for p in got if p])

    def take(self, paths):
        if paths: self.paths = paths; self.all, self.bad = [], set(); self.save(); self.look(); self.andrat.emit()
        self.chosen.emit(bool(paths))

    @Slot(int)
    def setOfta(self, s):
        if s in EVERY and s != self.every: was = self.now(); self.every = s; self.step = 0; self.step = was - self.now(); self.turn = self.now(); self.save(); self.andrat.emit()      # the same picture until it is time

    @Slot(str)
    def setVisas(self, v):
        if v in SHOWN and v != self.shown: self.shown = v; self.save(); self.andrat.emit()

    @Slot()
    def nasta(self): self.step += 1; self.turn = self.now(); self.save(); self.andrat.emit()
