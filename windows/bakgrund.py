#!/usr/bin/env python3
"""The living wallpaper as a program of its own, for Windows. In Linux it runs in an ordinary window, to build and test it (tests/windows.sh).

  python windows/bakgrund.py                  Windows: behind the icons on every screen, and an icon by the clock with the menu
  python windows/bakgrund.py --window         in an ordinary window; --size 1920x1080
  more: --view hamnen|rymden|fonster|egna   --pictures FOLDER (somebody's own, for the last one)   --planet mars   --place orion   --town '{"namn": "Oslo", "lat": 59.91, "lon": 10.75}'   --force "at=night,cover=.1,..." (weather/vader.py)   --mode quiet|full   --menu (opens the menu at once)
        --shot FILE [--after 8]        saves the picture (and FILE-menu with --menu) so many seconds after the scene is there and quits. --state FOLDER: where choices and weather are kept

The scenes are those of Linux, untouched (paket/contents). What talks to KDE there is here: Samlare (the weather and the choices, D-Bus in Linux), ui/Vagg.qml (main.qml), ui/Meny.qml (the button in the panel), skrivbord.py (Windows itself).
"""
import argparse, json, os, sys, threading, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
NAME = "Living wallpaper"
WIN = sys.platform == "win32"

ap = argparse.ArgumentParser()
for a in ("--view", "--planet", "--place", "--town", "--force", "--mode", "--show", "--shot", "--state", "--pictures"):
    ap.add_argument(a, default="")
ap.add_argument("--size", default="1600x900")
ap.add_argument("--after", type=float, default=8)
ap.add_argument("--window", action="store_true", default=not WIN)
ap.add_argument("--menu", action="store_true")
ap.add_argument("--quit", action="store_true", help="asks the one that runs to quit, and waits until it has: the installer does this")
arg = ap.parse_args()
sys.path[:0] = [str(HERE), str(ROOT / "weather")]
if WIN:
    import skrivbord
    if arg.quit: sys.exit(not skrivbord.quit_other())
    if __name__ == "__main__" and not arg.window and not arg.state and not skrivbord.first(): sys.exit(0)      # it runs already, and has been asked to open its menu. Before the log: that one belongs to the program that runs

state = Path(arg.state or (skrivbord.data_folder() if WIN else Path.home() / ".local/state/living-wallpaper"))
state.mkdir(parents=True, exist_ok=True)
os.environ["CACHE_DIRECTORY"] = os.environ["STATE_DIRECTORY"] = str(state)      # before vader is imported
import logg
if sys.stderr is None: logg.start(state)                                         # a Windows program without a console: what goes wrong is kept in a file

from PySide6.QtCore import Property, QEvent, QLockFile, QObject, QPoint, Qt, QTimer, QtMsgType, QLocale, QUrl, Signal, Slot, qInstallMessageHandler
from PySide6.QtGui import QAction, QCursor, QFontDatabase, QIcon
from PySide6.QtQml import QQmlComponent, QQmlEngine
from PySide6.QtQuick import QQuickWindow      # noqa: F401 - without it the windows from QML are plain QWindow here, with no grabWindow
from PySide6.QtWidgets import QApplication, QMenu, QSystemTrayIcon
import PySide6
import vader
from egna import Egna
if WIN: import heic; skrivbord.load_beside(os.path.dirname(PySide6.__file__), "Qt6*.dll")


class Samlare(QObject):
    """The weather and the choices for QML: every answer is the whole of it, as JSON."""
    svar, orter = Signal(str), Signal(str)                 # orter: the answer to sokOrt: {"fraga", "svar": [{"namn", "var", "lat", "lon"}], "fel"}

    class _Vader(vader.Vader):
        vyer = ("hamnen", *vader.VYER, "rymden", "fonster", "egna")

    def __init__(self):
        super().__init__()
        self.lab, self.ok, self.forced = self._Vader(), False, False
        self.lab.start()
        self.tick = QTimer(self, interval=1000)
        self.tick.timeout.connect(self._tick)
        self.next = 0.0

    def seen(self, yes):                                  # nobody sees the wallpaper: nothing is asked
        if yes and not self.tick.isActive():
            self.next = 0
            self.tick.start()
        elif not yes:
            self.tick.stop()

    def _tick(self):
        if self.forced and not self.lab.forced():         # the half hour is over
            self.next = 0
        if time.monotonic() >= self.next:
            self.fraga()

    @Slot()
    def fraga(self):
        s = self.lab.lugnt()
        self.ok, self.forced = '"ok": true' in s, bool(self.lab.forced())
        self.next = time.monotonic() + (30 if self.ok else 1)
        self.svar.emit(s)

    def _do(self, fn, v):
        print("chosen:", v)
        try:
            fn(v)
        except ValueError as e:
            print("bad choice:", e, file=sys.stderr)
        self.fraga()

    @Slot(str)
    def setView(self, v): self._do(self.lab.set_vy, v)
    @Slot(str)
    def setPlanet(self, v): self._do(self.lab.set_planet, v)
    @Slot(str)
    def setPlace(self, v): self._do(self.lab.set_place, v)
    @Slot(str)
    def setMode(self, v): self._do(self.lab.set_mode, v)
    @Slot(str)
    def setShow(self, v): self._do(self.lab.set_show, v)
    @Slot(str)
    def force(self, v): self._do(self.lab.set_force, v)

    @Slot(str)
    def setOrt(self, v):                                  # where somebody lives does not go into the log
        try: self.lab.set_ort(v); print("chosen: another town" if v else "chosen: the harbour's own weather")
        except (ValueError, OSError) as e: print("bad town:", type(e).__name__, file=sys.stderr)
        self.fraga()

    @Slot(str)
    def sokOrt(self, name):
        def ask():
            out = {"fraga": name, "svar": [], "fel": False}
            try: out["svar"] = vader.sok_ort(name.strip()[:80], "sv" if QLocale().name().startswith("sv") else "en")
            except Exception as e: out["fel"] = True; print("the search for a town:", type(e).__name__, file=sys.stderr)      # no network, or an answer that is none
            self.orter.emit(json.dumps(out, ensure_ascii=False))
        threading.Thread(target=ask, daemon=True).start()


class Program(QObject):
    icons_moved, changed, loaded = Signal(), Signal(), Signal(object)

    def __init__(self, app):
        super().__init__()
        self.latt, self.busy, self.drawn, self.told, self.why, self.measure = 0, 0, None, None, None, threading.Event()
        self.icons, self.look_now, self.menu_at, self.saved = [], threading.Event(), None, state / "screens.json"
        try: self.off = set(json.loads(self.saved.read_text(encoding="utf-8"))["off"])
        except (OSError, ValueError, KeyError, TypeError): self.off = set()                   # the screens without the wallpaper, by their lasting names
        self.app, self.samlare, self.blind = app, Samlare(), False
        for f in (HERE / "font").glob("*.ttf"):
            QFontDatabase.addApplicationFont(str(f))
        self.engine = QQmlEngine()
        self.engine.rootContext().setContextProperty("samlare", self.samlare); self.engine.rootContext().setContextProperty("program", self)
        self.egna = Egna(state, QLocale().name().startswith("sv")); self.engine.rootContext().setContextProperty("egna", self.egna); self.samlare.tick.timeout.connect(self.egna.tick); self.egna.chosen.connect(self.chosen)
        if WIN: self.engine.addImageProvider("heic", heic.Provider())
        self.engine.quit.connect(app.quit)
        self.cWall, self.cMenu, self.walls = self.load("Vagg.qml"), self.load("Meny.qml"), {}; self.handle, self.senast = {}, False      # a component that is let go takes its windows with it
        self.menu = self.cMenu.create(); self.menu.heightChanged.connect(lambda *_: self.put_menu())
        if arg.pictures: self.egna.take([os.path.abspath(arg.pictures)])
        if arg.view: self.samlare.setView(arg.view)
        if arg.planet: self.samlare.setPlanet(arg.planet)
        if arg.place: self.samlare.setPlace(arg.place)
        if arg.mode: self.samlare.setMode(arg.mode)
        if arg.show: self.samlare.setShow(arg.show)
        if arg.town: self.samlare.setOrt(arg.town)
        if arg.force: self.samlare.force(arg.force)
        if arg.window:
            w = self.cWall.createWithInitialProperties({"iFonster": True, "width": int(arg.size.split("x")[0]), "height": int(arg.size.split("x")[1])})
            w.setProperty("title", NAME)
            if arg.shot: w.setFlag(Qt.FramelessWindowHint)         # without a frame Windows gives it the whole size, also when that is the whole screen
            w.show(); self.walls[None] = w
            self.samlare.seen(True)
            if arg.menu: self.show_menu()
        elif WIN and (why := skrivbord.unfit()):
            QTimer.singleShot(1500, lambda: self.no_graphics(0, why)); self.blind = True; self.start_look()
        else:
            if WIN and not skrivbord.watch_screen(): print("Windows does not tell when the screens go off", file=sys.stderr)
            self.screens()
            app.screenAdded.connect(lambda s: QTimer.singleShot(1000, self.screens)); app.screenRemoved.connect(lambda s: self.screens())
            for signal in (app.screenAdded, app.screenRemoved): signal.connect(lambda s: QTimer.singleShot(1100, self.changed.emit))
            self.start_look()
        self.tray()
        self.samlare.fraga(); self.senast = True
        if arg.shot: self.born = time.monotonic(); QTimer.singleShot(200, self.wait)

    def load(self, name):
        c = QQmlComponent(self.engine, QUrl.fromLocalFile(str(HERE / "ui" / name)))
        if c.isError():
            raise SystemExit("\n".join(e.toString() for e in c.errors()))
        return c

    # ---- what the menu asks for beside the weather and the scene: which screens, start with Windows, quit
    def id_(self, s):
        g = s.geometry(); return skrivbord.screen_id(g.x(), g.y()) or s.name()

    def screens_json(self):
        if arg.window or not WIN: return "[]"
        out = []
        for s in self.app.screens(): x, y, w, h = self.native(s); i = self.id_(s); out.append(dict(id=i, namn=s.name(), x=x, y=y, w=w, h=h, on=i not in self.off, nr=self.walls[s.name()].property("nr") if s.name() in self.walls else 0))
        return json.dumps(sorted(out, key=lambda s: (s["x"], s["y"])))

    @Slot(str, bool)
    def valjSkarm(self, i, on):
        (self.off.discard if on else self.off.add)(i)
        try: self.saved.write_text(json.dumps({"off": sorted(self.off)}), encoding="utf-8")
        except OSError as e: print("the choice of screens is not saved:", e, file=sys.stderr)
        self.screens(); self.changed.emit()

    @Slot(bool)
    def setAuto(self, on): skrivbord.set_autostart(on); self.changed.emit()
    @Slot()
    def avsluta(self): self.app.quit()
    @Slot()
    def rapport(self):                                    # what the program knows about a fault, in a file that the user reads and sends, or does not
        try: os.startfile(logg.report(state, skrivbord, self.app.screens(), QLocale().name().startswith("sv")))
        except OSError as e: print("cannot show the report:", e, file=sys.stderr)
    @Slot()
    def kallor(self):                                     # a copy: other programs may not open files in the folder of a program from the Store
        try: (state / "CREDITS.txt").write_bytes((ROOT / "CREDITS.txt").read_bytes()); os.startfile(state / "CREDITS.txt")
        except OSError as e: print("cannot show CREDITS.txt:", e, file=sys.stderr)
    skarmar = Property(str, screens_json, notify=changed)
    auto = Property(bool, lambda self: WIN and skrivbord.autostart(), notify=changed)
    kanStarta = Property(bool, lambda self: WIN and not arg.window, constant=True)

    # ---- one window behind the icons on every screen that is chosen (Windows)
    def screens(self):
        now = {s.name(): s for s in self.app.screens() if self.id_(s) not in self.off}
        for n in [n for n in self.walls if n not in now]:
            self.drop(n)
        for n, s in now.items():
            if n not in self.walls:
                self.wall(n, s)
        self.count()

    def count(self):                                      # every screen has a picture of its own
        if self.egna.screens != max(1, len(self.walls)): self.egna.screens = max(1, len(self.walls)); self.egna.andrat.emit()

    def wall(self, n, s):
        w = self.cWall.createWithInitialProperties({"iFonster": False, "latt": self.latt, "nr": min({*range(len(self.walls) + 1)} - {v.property("nr") for v in self.walls.values()})})
        w.setScreen(s); w.setGeometry(s.geometry()); w.sceneGraphError.connect(self.no_graphics); w.create()
        h = int(w.winId())
        if not skrivbord.behind(h, self.native(s)):          # Explorer is not ready: look() tries again
            return w.deleteLater()
        self.walls[n], self.handle[n] = w, h; print("behind the icons:", *self.native(s))
        w.visibleChanged.connect(lambda yes: yes and skrivbord.behind(h, self.native(s)))      # when Qt shows a window it also lifts it
        s.geometryChanged.connect(lambda g: self.handle.get(n) == h and skrivbord.behind(h, self.native(s)))
        w.setProperty("framme", True)
        if self.senast: self.samlare.fraga()

    def drop(self, n):
        self.handle.pop(n, None); self.walls.pop(n).deleteLater()

    @staticmethod
    def native(s, work=False):                            # the screen (work: without the taskbar) in real pixels: x, y, width, height. Qt keeps the corner of a screen in real pixels
        g = s.geometry(); l, t, r, b = (skrivbord.screen(g.x(), g.y()) or ((g.x(), g.y(), g.x() + round(g.width()*s.devicePixelRatio()), g.y() + round(g.height()*s.devicePixelRatio())),)*2)[work]
        return l, t, r - l, b - t

    def no_graphics(self, _, text):                       # no graphics card that Direct3D 11 can use: the ordinary picture stays, and the program says why instead of dying
        print("no graphics:", text, file=sys.stderr)
        self.blind = True
        for n in list(self.walls): self.drop(n)
        self.samlare.seen(False)
        self.icon.showMessage(NAME, "Datorns grafik klarar inte bakgrunden. Den vanliga bilden får vara kvar." if QLocale().name().startswith("sv") else "The graphics of this computer cannot draw the wallpaper. Your ordinary picture stays.", QSystemTrayIcon.Warning)

    def start_look(self):
        self.watch = QTimer(self, interval=500); self.watch.timeout.connect(self.look); self.watch.start()
        self.icons_moved.connect(self.edges); threading.Thread(target=self.watch_icons, daemon=True).start()
        self.loaded.connect(self.lighter); self.weigh = QTimer(self, interval=15000); self.weigh.timeout.connect(lambda: any(w.property("aktiv") for w in self.walls.values()) and self.measure.set()); self.weigh.start(); threading.Thread(target=self.watch_load, daemon=True).start()

    def watch_load(self):                                 # on a thread of its own: it takes three seconds
        while True: self.measure.wait(); self.loaded.emit(skrivbord.load()); self.measure.clear()

    def lighter(self, share):                             # a graphics card that has too much to do gets a simpler picture, and fewer a second, by itself (modes.js). Not if something else is shown by now
        w = next(iter(self.walls.values()), None)
        if share is None or not w: return
        now = w.property("vy"), w.property("mode"), len(self.walls)
        if now != self.drawn: self.drawn, self.busy, self.told = now, 0, None; self.weigh.setInterval(15000); self.ease(0)
        self.busy = self.busy + 1 if share > (90 if now[1] == "full" else 50) else 0
        if self.told is None or abs(share - self.told) > 15: self.told = share; print(f"{now[0]}, {now[1]}, {now[2]} screens: {share:.0f} % of the graphics card" + (f", made lighter {self.latt}" if self.latt else ""))
        if self.busy >= 2 and self.latt < 2: self.busy, self.told = 0, None; self.ease(self.latt + 1)
        elif not self.busy: self.weigh.setInterval(min(300000, self.weigh.interval()*2))

    def ease(self, n):
        if n == self.latt: return
        self.latt = n; print(f"the picture is made lighter: {n}" if n else "the picture is whole again")
        for w in self.walls.values(): w.setProperty("latt", n)

    def watch_icons(self):                                # on a thread of its own: Explorer may take its time to answer
        while True:
            self.look_now.wait(); self.look_now.clear(); now = skrivbord.icons()
            if now != self.icons: self.icons = now; self.icons_moved.emit()
            time.sleep(10)

    def edges(self):                                      # the clock and the names stand beside the icons and above the taskbar
        for s in self.app.screens():
            g, w = s.geometry(), self.walls.get(s.name()); r = w and skrivbord.screen(g.x(), g.y())
            if r and (k := skrivbord.free(*r, self.icons, s.devicePixelRatio())) != w.property("kant"): w.setProperty("kant", k)

    def look(self):
        word = skrivbord.asked()
        if word == "quit": return self.app.quit()
        if word == "menu" and not self.menu.isVisible(): self.show_menu()
        if self.blind: return
        gone, still = skrivbord.nobody_there() or skrivbord.dark(), bool(skrivbord.resting())
        why = "nobody sees it" if gone else skrivbord.resting() or "goes on"
        if why != self.why: self.why = why; print("the picture:", why)
        cover = [] if gone else skrivbord.covering()
        for s in self.app.screens():
            n = s.name()
            if self.id_(s) in self.off: continue
            if n in self.walls and not skrivbord.alive(self.handle[n]): self.drop(n)
            if n not in self.walls: self.wall(n, s)
            elif not skrivbord.in_order(self.handle[n]): skrivbord.behind(self.handle[n], self.native(s))
            if n not in self.walls: continue
            x, y, b, h = self.native(s, True)                              # without the taskbar: a maximised window leaves that free
            self.walls[n].setProperty("vila", still)
            self.walls[n].setProperty("tackt", gone or any(l <= x and t <= y and r >= x + b and u >= y + h for l, t, r, u in cover))
        if any(w.property("syns") for w in self.walls.values()): self.look_now.set()
        self.count()
        self.edges()
        self.samlare.seen(any(w.property("syns") for w in self.walls.values()) or self.menu.isVisible())

    # ---- the icon by the clock and the menu
    def tray(self):
        if not QSystemTrayIcon.isSystemTrayAvailable() and not WIN: return
        r = QIcon()
        for f in (ROOT / "windows/ui/icon").glob("*.png"): r.addFile(str(f))                    # drawn by windows/icon/draw.py, one for each size
        self.icon = QSystemTrayIcon(r, self, toolTip=NAME)
        self.icon.activated.connect(lambda why: why in (QSystemTrayIcon.Trigger, QSystemTrayIcon.DoubleClick) and self.show_menu(True))
        sv = QLocale().name().startswith("sv")
        m = self.icon_menu = QMenu()
        m.addAction("Öppna menyn" if sv else "Open the menu", self.show_menu)
        if WIN:
            a = QAction("Starta med Windows" if sv else "Start with Windows", m, checkable=True, checked=skrivbord.autostart()); a.triggered.connect(self.setAuto); self.changed.connect(lambda: a.setChecked(skrivbord.autostart())); m.addAction(a)
            m.addAction("Bilder och källor" if sv else "Pictures and sources", self.kallor); m.addAction("Rapportera fel" if sv else "Report a problem", self.rapport)
        m.addSeparator(); m.addAction("Avsluta" if sv else "Quit", self.app.quit)
        self.icon.setContextMenu(m); self.icon.show()

    def show_menu(self, by_icon=False):
        if self.menu.isVisible():
            return self.menu.hide()
        at = QCursor.pos(); s = self.app.screenAt(at) or self.app.primaryScreen(); self.menu_at = s, at if by_icon else None; self.open_menu()

    def open_menu(self):
        s, _ = self.menu_at if self.menu_at and self.menu_at[0] in self.app.screens() else (self.app.primaryScreen(), None); self.menu_at = s, _
        self.menu.setProperty("hojdMax", s.availableGeometry().height() - 16); self.menu.setScreen(s); self.samlare.fraga(); self.changed.emit(); self.menu.metaObject().invokeMethod(self.menu, "passa"); self.put_menu()
        self.menu.show(); self.menu.raise_(); self.menu.requestActivate()

    def chosen(self, yes):                                # the window for choosing files took the place of the menu
        if yes: self.samlare.setView("egna")
        if self.menu_at and not self.menu.isVisible(): self.open_menu()

    def put_menu(self):                                   # beside the icon that was clicked, or in the corner by the clock; whole on the screen, also when another scene makes it higher
        if not self.menu_at: return
        s, at = self.menu_at; a = s.availableGeometry(); w, h = self.menu.width(), self.menu.height(); top = at is not None and at.y() < a.top() + a.height()//2      # a taskbar at the top
        self.menu.setPosition(QPoint(max(a.left() + 8, min(at.x() - w//2 if at else a.right(), a.right() - w - 8)), a.top() + 8 if top else max(a.top() + 8, a.bottom() - h - 8)))

    def wait(self):                                       # the first start on a computer compiles every shader, and that takes the time it takes
        t = time.monotonic() - self.born; w = next(iter(self.walls.values()), None)
        if not (w and w.property("klar")) and t < 300: return QTimer.singleShot(200, self.wait)
        print(f"shot: the scene was there after {t:.1f} s" if w and w.property("klar") else "shot: the scene never came", flush=True)
        QTimer.singleShot(int(arg.after*1000), self.shot)

    def shot(self):
        ok = False
        try:
            ok = next(iter(self.walls.values())).grabWindow().save(arg.shot)
            if arg.menu: p = Path(arg.shot); ok = self.menu.grabWindow().save(str(p.with_name(p.stem + "-menu" + p.suffix))) and ok
        except Exception as e: print("shot:", repr(e), file=sys.stderr)
        print("shot:", "ok" if ok else "FAILED", "with", str(next(iter(self.walls.values())).rendererInterface().graphicsApi()).split(".")[-1], flush=True); self.app.exit(0 if ok else 1)


def message(kind, where, text):
    if kind != QtMsgType.QtDebugMsg: print(text, file=sys.stderr, flush=True)


if __name__ == "__main__":
    qInstallMessageHandler(message)
    if WIN: skrivbord.name_us(); skrivbord.sharp()
    app = QApplication(sys.argv[:1]); app.setApplicationName(NAME); app.setQuitOnLastWindowClosed(arg.window)
    if isinstance(sys.stderr, logg.Log): print("\n".join(logg.about(skrivbord, app.screens())[1:]))
    if not WIN or arg.window or arg.state:                                                  # else skrivbord.first() has seen to it, with something that cannot be left behind
        lock = QLockFile(str(state / "running.lock")); lock.setStaleLockTime(0)
        if not lock.tryLock(100): sys.exit("it is already running")
    program = Program(app)
    code = app.exec()
    for w in (*program.walls.values(), program.menu): w.deleteLater()                       # before what they talk to
    app.sendPostedEvents(None, QEvent.DeferredDelete); sys.exit(code)
