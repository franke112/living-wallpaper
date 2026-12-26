#!/usr/bin/env python3
"""The scenes drawn by Direct3D 11 without a window and without the graphics card: WARP, the Direct3D that Windows itself does in the processor. Shows whether Direct3D takes the shaders, the picture formats
and the order of the passes, while the computer is used for something else. Slow (seconds a frame), so it says nothing about speed; for that and for the window itself: windows/pictures.py.

  windows/.venv/Scripts/python tests/windows-warp.py OUT NAME [--card] [--load] [--film 12,.25,0,1500,2400,400] [--seconds 50] [--size 1280x720] [--shown 2.5] [--set "{'off': 'water clouds', 'waterScale': .5}"]       NAME: one of windows/pictures.py --list, or none to only see which graphics Direct3D has
"""
import argparse, ast, os, re, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("name", nargs="?"); ap.add_argument("--seconds", type=float, default=50); ap.add_argument("--size", default="1280x720"); ap.add_argument("--shown", type=float, default=2.5, help="seconds of its own time that the scene shall have shown")
ap.add_argument("--set", type=ast.literal_eval, default={}, help="other values than those of settings/modes.js; with off = passes that stand still the time tells what each costs"); ap.add_argument("--more", default="", help="options of windows/bakgrund.py instead of those of the picture")
ap.add_argument("--card", action="store_true", help="the real graphics card, still without a window: hundreds of times faster. Not while somebody plays"); ap.add_argument("--load", action="store_true", help="with --card: 20 frames a second, and how much of the card they take"); ap.add_argument("--sweep", help="N,MINUTES,DRIFT: a time-lapse of N pictures, so many minutes on for each and the clouds so many seconds. ffmpeg makes the film of them"); ap.add_argument("--film", help="N,SECONDS,X,Y,W,H: N pictures of a part (pixels of --size), so many seconds apart, as NAME-000.png ..., to see how things move"); ap.add_argument("--no-words", action="store_true", help="without the clock"); a = ap.parse_args(); film = [float(x) for x in a.film.split(",")] if a.film else None; filmed = 0
out = Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True)
sys.path[:0] = [str(ROOT / "windows")]
os.environ.update(QT_ENABLE_HIGHDPI_SCALING="0", QSG_RHI_BACKEND="d3d11", QSG_RHI_PREFER_SOFTWARE_RENDERER="0" if a.card else "1", QT_LOGGING_RULES="qt.rhi.general=true;qt.rhi.rub=false", QT_FORCE_STDERR_LOGGING="1")


def adapters():
    """The names of the graphics cards as DXGI counts them; WARP is called Microsoft Basic Render Driver"""
    import ctypes, uuid
    from ctypes import wintypes as W

    class Desc(ctypes.Structure):
        _fields_ = [("name", W.WCHAR*128), ("ids", W.UINT*4), ("mem", ctypes.c_size_t*3), ("luid", W.DWORD*2), ("flags", W.UINT)]
    fn = ctypes.WinDLL("dxgi").CreateDXGIFactory1; f = ctypes.c_void_p(); iid = (ctypes.c_byte*16).from_buffer_copy(uuid.UUID("770aae78-f26f-4dba-a829-253c83d1b387").bytes_le)
    if fn(ctypes.byref(iid), ctypes.byref(f)): return []
    call = lambda o, i, *t: ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *t)(ctypes.cast(o, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0][i]); names = []
    while True:
        one = ctypes.c_void_p()
        if call(f, 12, W.UINT, ctypes.POINTER(ctypes.c_void_p))(f, len(names), ctypes.byref(one)): return names           # EnumAdapters1
        d = Desc(); call(one, 10, ctypes.POINTER(Desc))(one, ctypes.byref(d)); names.append(d.name); call(one, 2)(one)       # GetDesc1, Release


cards = adapters(); print("graphics:", cards)
warp = [i for i, n in enumerate(cards) if n == "Microsoft Basic Render Driver"]
if not warp: sys.exit("no WARP here")
os.environ["QT_D3D_ADAPTER_INDEX"] = "0" if a.card else str(warp[0])
if not a.name: sys.exit(0)

import pictures
options = (a.more or pictures.PICTURES[a.name]).replace("--menu", "").split()
sys.argv = ["bakgrund.py", "--state", str(out / "state" / a.name), *options]
import bakgrund as b, skrivbord, threading
loads = []
from PySide6.QtCore import QObject, Qt, QTimer, QUrl
from PySide6.QtGui import QFontDatabase
from PySide6.QtWidgets import QApplication
from PySide6.QtQuickWidgets import QQuickWidget
said, used, card = [], [], ""


def message(kind, where, text):
    global card
    if re.search(r"Adapter \d+:", text): card = text.strip()
    if "using this adapter" in text:
        used.append(card)
        if "Basic Render" not in card and not a.card: print("STOP: it would use", card, flush=True); os._exit(2)      # never the real card: somebody may be playing on it
    if (where.category or "").startswith(("qt.rhi", "qt.scenegraph")): print("  qt:", text[:200], flush=True) if os.environ.get("WARP_LOG") else None; return
    said.append(text)


b.qInstallMessageHandler(message)
app = QApplication(sys.argv[:1])
for f in (ROOT / "windows/font").glob("*.ttf"): QFontDatabase.addApplicationFont(str(f))
s = b.Samlare()
if b.arg.view: s.setView(b.arg.view)
if b.arg.planet: s.setPlanet(b.arg.planet)
if b.arg.place: s.setPlace(b.arg.place)
if b.arg.mode: s.setMode(b.arg.mode)
if b.arg.force: s.force(b.arg.force)
if b.arg.show: s.setShow(b.arg.show)
if b.arg.town or os.environ.get("TOWN"): s.setOrt(b.arg.town or os.environ["TOWN"])      # {"namn", "lat", "lon"}
w = QQuickWidget(); w.resize(*map(int, a.size.split("x"))); w.setResizeMode(QQuickWidget.SizeRootObjectToView); w.engine().rootContext().setContextProperty("samlare", s); w.rootContext().setContextProperty("extra", a.set)
w.setAttribute(Qt.WA_DontShowOnScreen); w.setAttribute(Qt.WA_ShowWithoutActivating); w.setWindowFlags(Qt.Tool | Qt.WindowDoesNotAcceptFocus)      # "shown", as Qt needs, but no window comes up and nothing loses the keyboard
w.setSource(QUrl.fromLocalFile(str(Path(__file__).with_suffix(".qml"))))
if w.errors(): sys.exit("\n".join(e.toString() for e in w.errors()))
w.show(); start, n, last, steady = time.monotonic(), 0, None, None


def sweep(i=0):                                                    # each picture is drawn three times after its step, as some passes build on others
    from PySide6.QtCore import QMetaObject, Q_ARG, Q_RETURN_ARG
    N, minutes, drift = (float(x) for x in a.sweep.split(","))
    if i >= N: print(f"{a.name}: {i} pictures, {time.monotonic() - start:.0f} s", flush=True); os._exit(0)
    if a.no_words: [o.setProperty("opacity", 0.) for o in w.rootObject().findChildren(QObject) if o.metaObject().className().startswith("Vader_")]
    QMetaObject.invokeMethod(w.rootObject(), "sweep", Qt.DirectConnection, Q_RETURN_ARG("QVariant"), Q_ARG("QVariant", minutes if i else 0.), Q_ARG("QVariant", drift))
    for _ in range(2): w.grabFramebuffer(); app.processEvents()
    w.grabFramebuffer().save(str(out / f"{i:04d}.png")); QTimer.singleShot(0, lambda: sweep(i + 1))


def frame():                                                       # never on the screen: every grab draws one frame
    global n, last, steady, filmed      # frames drawn, and the first with the scene
    if n == 0: s.fraga()
    img = w.grabFramebuffer(); n += 1; root = w.rootObject(); t = time.monotonic() - start
    if root.property("klar"): last = last or n
    if a.no_words: [o.setProperty("opacity", 0.) for o in root.findChildren(QObject) if o.metaObject().className().startswith("Vader_")]
    if film and last and filmed < film[0] and root.property("tid") >= a.shown + filmed*film[1]: img.copy(*map(int, film[2:])).save(str(out / f"{a.name}-{filmed:03d}.png")); filmed += 1
    if last and not steady and root.property("tid") >= .4*a.shown: steady = n, time.process_time()
    if a.sweep and last and root.property("tid") >= a.shown: return sweep()
    if a.load and steady and not loads: loads.append(None); threading.Thread(target=lambda: loads.append(skrivbord.load(max(2, .5*a.shown))), daemon=True).start()
    if (last and root.property("tid") >= a.shown and (not film or filmed >= film[0])) or t > a.seconds:
        img.save(str(out / f"{a.name}.png")); bad = [x for x in dict.fromkeys(said) if "hemmabild/bilder" not in x.replace("\\", "/") and "DpiAwareness" not in x]
        soft = bool(used)
        c = img.scaled(64, 36); g = [c.pixelColor(x, y).lightness() for x in range(64) for y in range(36)]
        print(f"{a.name}: {n} frames in {t:.0f} s, the scene was there at frame {last}, it has shown {root.property('tid'):.1f} s; light {min(g)}-{max(g)}, mean {sum(g)/len(g):.0f}; {'WARP' if soft else 'NOT CERTAIN WHICH GRAPHICS'}")
        if steady and n > steady[0]: print(f"  {(time.process_time() - steady[1])*1000/(n - steady[0]):.0f} ms of processor a frame, from {n - steady[0]} frames")
        if a.load: print(f"  {loads[-1] or 0:.1f} % of the graphics card at 20 frames a second")
        for o in root.findChildren(QObject):
            if o.property("waterScale") is not None: print(f"  the water is drawn at {o.property('waterScale'):.3f} of the 4K picture, its mirror at {o.property('mirrorScale'):.3f}")
        for x in bad[:12]: print("  said:", x[:400])
        sys.stdout.flush(); os._exit(0 if last and not bad and max(g) > 8 else 1)
    QTimer.singleShot(max(0, round(50*n - t*1000)) if a.load else 5, frame)


QTimer.singleShot(0, frame); app.exec()
