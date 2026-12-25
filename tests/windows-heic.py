"""iPhone pictures (HEIC) through Windows' own decoder: colours, sizes, every way a telephone can be held, and what is said when Windows lacks the extension. Nothing is seen, a few seconds: windows/.venv/Scripts/python tests/windows-heic.py
tests/pictures/four.heic: four colours, red green / blue yellow, 1200x800, written by Windows."""
import ctypes, os, struct, sys, tempfile, time
from pathlib import Path
root = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(root/"windows")); os.environ.update(QT_QPA_PLATFORM="offscreen", QSG_RHI_BACKEND="null")
from PySide6.QtCore import QSize, QUrl
from PySide6.QtQml import QQmlComponent, QQmlEngine
from PySide6.QtWidgets import QApplication
import egna, heic
wrong = []; tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True); T = Path(tmp.name); four = (root/"tests/pictures/four.heic").read_bytes()


def see(what, ok, more=""):
    if not ok: wrong.append(f"{what} {more}"); print(("::error::" if os.environ.get("GITHUB_ACTIONS") else "") + "WRONG", what, more, flush=True)


def boxes(b, i, j):
    while i < j: n = struct.unpack(">I", b[i:i + 4])[0]; yield bytes(b[i + 4:i + 8]), i, n; i += n


def turned(*more):
    """The same file with more properties for its picture, as a telephone writes them. The room is taken from the empty box behind them, so nothing else moves."""
    b = bytearray(four); find = lambda kind, i, j: next((i, n) for t, i, n in boxes(b, i, j) if t == kind)
    for kind, value in more:
        mi, mn = find(b"meta", 0, len(b)); fi, fn = find(b"free", 0, len(b)); pi, pn = find(b"iprp", mi + 12, mi + mn); ci, cn = find(b"ipco", pi + 8, pi + pn); ai, an = find(b"ipma", pi + 8, pi + pn); nr = len(list(boxes(b, ci + 8, ci + cn))) + 1
        size = lambda i, n: b.__setitem__(slice(i, i + 4), struct.pack(">I", n)); b[fi + 8:fi + 18] = b""; size(fi, fn - 10)
        b[ai + 18] += 1; b[ai + an:ai + an] = bytes([0x80 | nr]); size(ai, an + 1); b[ci + cn:ci + cn] = struct.pack(">I", 9) + kind + bytes([value]); size(ci, cn + 9); size(pi, pn + 10); size(mi, mn + 10)
    return bytes(b)


COLOURS = {"r": (208, 32, 32), "g": (32, 160, 32), "b": (32, 64, 208), "y": (224, 192, 32)}
def corners(i):                                             # round the picture from the upper left
    w, h = i.width(), i.height(); return "".join(min(COLOURS, key=lambda k: sum(abs(a - b) for a, b in zip(COLOURS[k], i.pixelColor(x, y).getRgb()))) for x, y in ((9, 9), (w - 9, 9), (w - 9, h - 9), (9, h - 9)))


def file(name, data): (T/name).write_bytes(data); return str(T/name)
app = QApplication([]); plain = file("plain.heic", four)
try: img = heic.read(plain)
except OSError as e:
    code = (e.winerror or 0) & 0xffffffff; see("an error that is known when the extension is missing", code in heic.LACKING, f"{code:#x}"); print("Windows has no HEIC here: only what is said about it is tested"); img = None
if img:
    see("as it is", (img.width(), img.height(), corners(img)) == (1200, 800, "rgyb"), (img.size(), corners(img))); see("the colours", all(abs(a - b) < 5 for a, b in zip(img.pixelColor(300, 200).getRgb(), COLOURS["r"])), img.pixelColor(300, 200).getRgb())
    for wish, want in ((QSize(300, 0), (300, 200)), (QSize(0, 400), (600, 400)), (QSize(96, -1), (96, 64)), (QSize(5000, 0), (1200, 800)), (QSize(300, 300), (300, 200))): i = heic.read(plain, wish); see(f"asked for {wish.width()}x{wish.height()}", (i.width(), i.height(), corners(i)) == (*want, "rgyb"), i.size())
    for name, more, want in (("a quarter turn against the clock", [(b"irot", 1)], (800, 1200, "gybr")), ("upside down", [(b"irot", 2)], (1200, 800, "ybrg")), ("a quarter turn by the clock", [(b"irot", 3)], (800, 1200, "brgy")), ("mirrored, left and right", [(b"imir", 1)], (1200, 800, "grby"))):
        p = file("turned.heic", turned(*more))
        for wish in (QSize(), QSize(200, 0)): i = heic.read(p, wish); got = (i.width(), i.height(), corners(i)); see(name, got == (want if wish.width() < 1 else (200, round(200*want[1]/want[0]), want[2])), got)
for name, data in (("cut off", four[:900]), ("not a picture", b"hello"*50), ("empty", b"")):
    try: heic.read(file("bad.heic", data)); see(name + " was accepted", False)
    except OSError: pass
try: heic.read(str(T/"gone.heic")); see("a file that is not there", False)
except OSError: pass

# through QML, as the wallpaper asks for them, and what the menu says
odd = T/"Åsa & Öland #1 100%.HEIC"; odd.write_bytes(four); e = egna.Egna(T, True); e.take([str(T)]); end = time.monotonic() + 10
while e.busy and time.monotonic() < end: app.processEvents(); time.sleep(.01)
names = {os.path.basename(p) for p in e.all}; see("found in the folder", {"plain.heic", odd.name} <= names, names); e.all = [str(odd)]; url = e.bild(0); see("the address and back", url.startswith("image://heic/") and heic.path(url) == str(odd), url)
eng = QQmlEngine(); eng.addImageProvider("heic", heic.Provider()); c = QQmlComponent(eng); c.setData(b"import QtQuick\nImage { asynchronous: true; sourceSize.width: 96; property int state_: status }", QUrl()); o = c.create()
def load(u):
    o.setProperty("source", u); end = time.monotonic() + 10
    while o.property("state_") == 2 and time.monotonic() < end: app.processEvents(); time.sleep(.01)
    return o.property("state_"), o.property("implicitWidth"), o.property("implicitHeight")
if img: see("in QML", load(url) == (1, 96, 64), load(url))
see("a broken one in QML is an error", load(heic.url(str(T/"bad.heic")))[0] == 3); see("a broken file is not taken for a missing extension", not heic.missing); (T/"half.heic").write_bytes(four[:300])
e.dalig(url); app.processEvents(); see("and is passed over", e.antal == 0)
heic.missing = True; see("the menu says what is missing", "HEIF" in e.ord and "Store" in e.ord, e.ord); heic.missing = False; see("and nothing about it otherwise", "HEIF" not in e.ord, e.ord)
print("\n".join(["FAILED"]*bool(wrong)) or "PASS windows-heic", flush=True); os._exit(bool(wrong))
