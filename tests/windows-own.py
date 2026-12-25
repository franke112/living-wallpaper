"""The pictures somebody has chosen (windows/egna.py, windows/ui/Egna.qml), with photographs made here: python tests/windows-own.py <empty folder>. In Windows nothing is seen, so it can run beside anything; in Linux by tests/windows.sh own. About 15 s."""
import json, os, shutil, struct, sys, time
from pathlib import Path
root = Path(__file__).resolve().parent.parent; state = Path(os.path.abspath(sys.argv[1])); d = state / "photos"; (d / "inner åäö").mkdir(parents=True, exist_ok=True)
sys.argv = ["bakgrund.py", "--window", "--size", "960x540", "--menu", "--view", "hamnen", "--state", str(state)]; sys.path.insert(0, str(root / "windows"))
if sys.platform == "win32": os.chdir(root / "tests"); os.environ.update(QT_QPA_PLATFORM="offscreen", QSG_RHI_BACKEND="null")
(state / "pictures.json").write_text('{"paths": 5, "every": "x"', encoding="utf-8")      # a file that has been broken may not stop the program
import bakgrund as b
from PySide6.QtCore import QBuffer, QIODevice, QUrl
from PySide6.QtGui import QColor, QImage

b.qInstallMessageHandler(b.message); app = b.QApplication([]); app.setQuitOnLastWindowClosed(False); p = b.Program(app); e, wall, wrong = p.egna, p.walls[None], []
def flat(w, h, c): i = QImage(w, h, QImage.Format_RGB32); i.fill(QColor(c)); return i
def turned(w, h):                                                # as a telephone held on end keeps it: the points lie on their side, and EXIF says so
    q = QBuffer(); q.open(QIODevice.WriteOnly); flat(w, h, "teal").save(q, "JPG"); j = bytes(q.data()); x = b"Exif\0\0II*\0\x08\0\0\0" + struct.pack("<HHHIHHI", 1, 0x112, 3, 1, 6, 0, 0); return j[:2] + b"\xff\xe1" + struct.pack(">H", len(x) + 2) + x + j[2:]
flat(4000, 3000, "navy").save(str(d / "100% #1.jpg")); flat(1000, 3000, "maroon").save(str(d / "inner åäö/på högkant.png")); flat(6000, 1200, "olive").save(str(d / "wide.webp")); (d / "phone.jpg").write_bytes(turned(4000, 3000))
(d / "broken.jpg").write_bytes(b"no picture"); (d / "words.txt").write_text("no"); (d / ".hidden.jpg").write_bytes(b""); good = {"100% #1.jpg", "på högkant.png", "wide.webp", "phone.jpg"}


def wait(what, fn, s=8.0):
    end = time.monotonic() + s
    while time.monotonic() < end:
        app.processEvents(); time.sleep(.01)
        if fn(): return True
    wrong.append(what); return False
def move(a, b):                                                  # Windows says no while the program looks through the folder
    for i in range(80):
        try: return os.rename(a, b)
        except PermissionError: app.processEvents(); time.sleep(.05)
    os.rename(a, b)
name = lambda u: Path(QUrl(u).toLocalFile()).name
scene = lambda: next((c for c in wall.contentItem().childItems() for c in c.childItems() if c.metaObject().indexOfProperty("skarm") >= 0), None)
def of(prop): v = scene() and scene().property(prop); return v.toVariant() if hasattr(v, "toVariant") else v
def seen(): v = of("visar"); return name(v[0]) if v else ""

if e.antal or e.paths: wrong.append("read a broken file")
e.ask = lambda folder: e.take([str(d)] if folder else []); e.valj(False); wait("a choice that was not made leaves the scene", lambda: False, .5); wrong.pop()
if json.loads(p.samlare.lab.lugnt())["vy"] != "hamnen": wrong.append("the scene changed though nothing was chosen")
e.valj(True); wait("the folder is read", lambda: e.antal >= 4); wait("the scene comes", lambda: wall.property("visas") == "egna" and seen() in good)
shown = set()
for i in range(12):
    want = name(e.bild(0)); wait(f"picture {i}: {want}", lambda: seen() in good and seen() == name(e.bild(0)), 6); shown.add(seen()); _, w, h, more = of("visar"); k = wall.devicePixelRatio()
    if w > 960*k + 1 and h > 540*k + 1: wrong.append(f"{seen()} is held larger than the screen: {w}x{h}")
    wait("the picture before is let go", lambda: not of("visar")[3], 1)
    if seen() == "phone.jpg" and w >= h: wrong.append(f"the picture from the telephone lies on its side: {w}x{h}")
    if len(shown) == 4 and e.antal == 4 and i >= 5: break
    e.nasta()
if shown != good: wrong.append(f"shown: {shown}")
if e.antal != 4: wrong.append(f"{e.antal} pictures, the broken one with them")
# whose turn it is
l = lambda: [e.bild(0), e.bild(1)]; e.screens = 2; pairs = []
for _ in range(4): pairs.append(l()); e.step += 1; e.turn = e.now()
if any(x == y for x, y in pairs) or any(a == b for x, y in zip(pairs, pairs[1:]) for a, b in zip(x, y)) or len({u for x in pairs for u in x}) != 4:      # whatever the time is: never the same on both, never the same twice running, and all four are seen
    wrong.append(f"two screens: {[[name(u) for u in x] for x in pairs]}")
keep, e.all = e.all, e.good()[:2]; a = l(); e.step += 1; e.turn = e.now()
if l() == a or len(set(l())) != 2: wrong.append("two pictures on two screens do not change places")
for e.screens in range(1, 5):                                   # any number of pictures on any number of screens, whatever the time is
    for n in range(1, 13):
        k = e.screens; e.all = [f"C:/{i}.jpg" for i in range(n)]; rounds = []
        for e.turn in range(9000, 9000 + 5*n): rounds.append([e.bild(s) for s in range(k)])
        if n >= k and any(len(set(r)) < k for r in rounds) or n > 1 and any(x == y for r, q in zip(rounds, rounds[1:]) for x, y in zip(r, q)) or any(len({r[s] for r in rounds}) < n for s in range(k)): wrong.append(f"{n} pictures on {k} screens")
e.all = keep; e.screens = 1; e.turn = e.now()
for s in (300, 86400, 3600, 1800):
    a = e.bild(0); e.setOfta(s)
    if e.bild(0) != a: wrong.append(f"another picture as soon as the time was set to {s}")
base = os.path.basename; order = [base(f) for f in e.good()]; flat(800, 600, "gold").save(str(d / "new.jpg")); e.look(); wait("a new picture in the folder is found", lambda: "new.jpg" in map(base, e.all))
if [x for x in map(base, e.all) if x not in ("new.jpg", "broken.jpg")] != order: wrong.append("the order changed when a picture came")
# what stands on top, and what is remembered
e.setVisas("klocka"); wait("only the clock", lambda: not of("lab"), 2); e.setVisas("inget"); wait("nothing on top", lambda: not scene().property("showClock"), 2); e.setVisas("allt")
f = b.Egna(state, True)
if (f.paths, f.every, f.shown, f.step) != (e.paths, e.every, e.shown, e.step): wrong.append("not remembered")
wait("words", lambda: f.antal == 6, 3)
if "bilder i photos" not in f.ord: wrong.append(f"words: {f.ord}")
# the disk is taken out, and comes back
move(d, state / "away"); e.look(); wait("the folder is gone: the clock on blue", lambda: e.antal == 0 and not of("visar")); move(state / "away", d); e.looked -= 100; e.tick(); wait("and comes back", lambda: e.antal >= 4 and seen() in good | {"new.jpg"})
print("\n".join("WRONG " + w for w in wrong) or "PASS windows-own: every kind of picture is shown, the right way up and no larger than the screen; broken ones are passed over; every screen has its own; all is remembered", flush=True); os._exit(bool(wrong))
