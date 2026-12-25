"""Clicks through the menu of the Windows program with a real mouse event at every button, and sees that the choice arrives, is remembered and changes the scene. Run by tests/windows.sh menu; uses the program's own classes."""
import json, os, sys, time
from pathlib import Path
root = Path(__file__).resolve().parent.parent
state = os.path.abspath(sys.argv[1]); sys.argv = ["bakgrund.py", "--window", "--size", "960x540", "--menu", "--view", "hamnen", "--state", state]
sys.path.insert(0, str(root/"windows"))
if sys.platform == "win32":                                    # in Windows with imitated screens and no graphics: nothing is seen, so it can run beside anything (a path with C: cannot be given)
    os.chdir(root/"tests"); os.environ.update(QT_QPA_PLATFORM="offscreen", QSG_RHI_BACKEND="null")
import bakgrund as b
from PySide6.QtCore import QPoint, QPointF, QRectF, Qt
from PySide6.QtQuick import QQuickItem
from PySide6.QtTest import QTest

b.qInstallMessageHandler(b.message)
app = b.QApplication([]); app.setQuitOnLastWindowClosed(False)
p = b.Program(app); wall = p.walls[None]; menu = p.menu; got = {}
p.samlare.svar.connect(lambda s: got.update(json.loads(s)))
wrong = []


def wait(fn, s=8.0):
    end = time.monotonic() + s
    while time.monotonic() < end:
        app.processEvents(); time.sleep(.01)
        if fn(): return True
    return False


def items(i):
    yield i
    for c in i.childItems(): yield from items(c)


def button(name, nth=0):
    l = [i for i in items(menu.contentItem()) if i.isVisible() and i.metaObject().indexOfSignal("valj()") >= 0 and (i.property("namn") or i.property("text")) == name]
    return l[nth] if len(l) > nth else None


def click(what, i, ok):
    if not i: return wrong.append(what + ": no such button")
    wait(lambda: False, .15); menu.metaObject().invokeMethod(menu, "passa"); wait(lambda: False, .05)      # what has just come into sight has found its place
    q = i.mapToScene(QPointF(i.width()/2, i.height()/2)); QTest.mouseClick(menu, Qt.LeftButton, Qt.NoModifier, QPoint(int(q.x()), int(q.y())))
    if not wait(ok, 3): wrong.append(f"{what}: {got.get('vy')} {got.get('place')} {got.get('planet')} {got.get('mode')} {got.get('show')} {got.get('force')}")


ord_ = {"sv": ("Regn", "Kväll", "Vinter", "Nu", "Betelgeuse", "Mars", "Välj bilder …", "Välj en mapp …", "Varje dag", "Nästa bild", "Bara klockan"), "en": ("Rain", "Evening", "Winter", "Now", "Betelgeuse", "Mars", "Choose pictures …", "Choose a folder …", "Every day", "Next picture", "Only the clock")}["sv" if b.QLocale().name().startswith("sv") else "en"]
spec = lambda: (got.get("force") or {}).get("spec") or ""
if not wait(lambda: wall.property("visas") == "hamnen" and menu.isVisible()): wrong.append("the harbour did not come")
wait(lambda: False, 1)
click("rain", button(ord_[0]), lambda: "rain=" in spec()); click("evening", button(ord_[1]), lambda: "at=" in spec() or "sun=" in spec() or "T" in spec()); n = spec()
click("winter", button(ord_[2]), lambda: spec() != n)
for i in range(3): click(f"now {i}", button(ord_[3], i), lambda: True)
if not wait(lambda: not got.get("force"), 3): wrong.append("still forced: " + spec())
cards = [i for i in items(menu.contentItem()) if i.property("modelData") in ("hamnen", "rymden", "fonster", "egna") and i.width() > 150]
click("star systems", cards[1], lambda: got["vy"] == "rymden" and wall.property("visas") == "rymden"); click("Betelgeuse", button(ord_[4]), lambda: got["place"] == "betelgeuse")
click("window in space", cards[2], lambda: got["vy"] == "fonster" and wall.property("visas") == "fonster"); click("Mars", button(ord_[5]), lambda: got["planet"] == "mars")
e = p.egna; asked = []; e.ask = lambda folder: (asked.append(folder), e.take([str(root/"panel/contents/bild")] if folder else []))      # the pictures of the menu serve as somebody's own. The computer's window for choosing cannot be clicked here
click("my pictures, none yet", cards[3], lambda: menu.property("valjer"))
if got["vy"] != "fonster": wrong.append("the scene changed before a picture was chosen")
click("choose pictures, and change one's mind", button(ord_[6]), lambda: asked == [False] and menu.isVisible() and menu.property("valjer") and got["vy"] == "fonster")
click("choose a folder", button(ord_[7]), lambda: asked == [False, True] and got["vy"] == "egna" and wall.property("visas") == "egna" and e.antal > 5 and menu.isVisible())
click("every day", button(ord_[8]), lambda: e.ofta == 86400); n = e.bild(0); click("next picture", button(ord_[9]), lambda: e.bild(0) != n); click("only the clock", button(ord_[10]), lambda: e.visas == "klocka")
click("harbour", cards[0], lambda: got["vy"] == "hamnen" and wall.property("visas") == "hamnen"); click("my pictures, once more", cards[3], lambda: got["vy"] == "egna"); click("harbour again", cards[0], lambda: got["vy"] == "hamnen" and wall.property("visas") == "hamnen")
off = [i for i in items(menu.contentItem()) if i.metaObject().indexOfMethod("byt()") >= 0][0]
click("wallpaper off", off, lambda: not wall.isVisible()); click("wallpaper on", off, lambda: wall.isVisible())
# nothing may lie outside the menu, whatever the room, and the menu has to fit in it: 1366x768 at 125 % leaves about 550
def whole(room):
    menu.setProperty("hojdMax", room); menu.metaObject().invokeMethod(menu, "passa"); wait(lambda: False, .4); r = lambda i: i.mapRectToScene(QRectF(0, 0, i.width(), i.height())); out = []
    if menu.height() > max(room, 340): out.append(f"{menu.height()} high")
    for i in items(menu.contentItem()):
        if i.isVisible() and i.width() > 0 and i.metaObject().indexOfSignal("valj()") >= 0 or i.isVisible() and i.width() > 0 and i.metaObject().indexOfProperty("truncated") >= 0:
            q = r(i)
            if q.left() < 0 or q.top() < 0 or q.right() > menu.width() + 1 or q.bottom() > menu.height() + 1: out.append(f"{i.property('text') or i.property('namn')} outside")
            if i.metaObject().indexOfProperty("truncated") >= 0 and i.property("truncated"): out.append(f"{i.property('text')!r} is cut")
    if out: wrong.append(f"room {room}, {got.get('vy')}: " + ", ".join(out[:5]))
    return menu.height()
high = []
for n, c in zip(("hamnen", "rymden", "fonster", "egna", "hamnen"), (*cards, cards[0])): click("scene " + n, c, lambda: got["vy"] == n); high.append([whole(room) for room in (2000, 656, 550)])
print("height of the menu, with room for 2000, 656 and 550:", high[:4])
before = {k: got.get(k) for k in ("vy", "place", "planet", "mode")}
QTest.keyClick(menu, Qt.Key_Escape)
if not wait(lambda: not menu.isVisible(), 2): wrong.append("Escape does not close the menu")
again = b.Samlare._Vader(); d = json.loads(again.lugnt())
if {k: d.get(k) for k in before} != before: wrong.append(f"not remembered: {before} -> {d.get('vy')} {d.get('place')} {d.get('planet')}")
print("\n".join("WRONG " + w for w in wrong) or "PASS windows-menu: every choice arrives, changes the scene and is remembered", flush=True); os._exit(bool(wrong))
