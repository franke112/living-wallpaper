"""The rules for the screens in windows/bakgrund.py on two hidden screens, with a made-up windows/skrivbord.py: one window on each, pause when covered or locked, back when Explorer has restarted, nothing asked when nobody sees it. Run by tests/windows.sh."""
import json, os, sys, time, types
from pathlib import Path
root = Path(__file__).resolve().parent.parent
state = os.path.abspath(sys.argv[1]); sys.argv = ["bakgrund.py", "--view", "rymden", "--state", state]
sys.path.insert(0, str(root/"windows"))
if sys.platform == "win32":                                    # in Windows with imitated screens and no graphics: nothing is seen, so it can run beside anything (a path with C: cannot be given)
    os.chdir(root/"tests"); os.environ.update(QT_QPA_PLATFORM="offscreen:configfile=windows-two-screens.json", QSG_RHI_BACKEND="null")
import bakgrund as b

desk = types.SimpleNamespace(rest="", black=False, menu="", ready=False, locked=False, cover=[], dead=set(), put=[])
desk.behind = lambda h, r: desk.ready and (desk.put.append((h, r)) or True)
desk.alive = lambda h: h not in desk.dead
desk.under = set(); desk.in_order = lambda h: h not in desk.under
desk.nobody_there = lambda: desk.locked
desk.covering = lambda: desk.cover
desk.screen = lambda x, y: None                                 # the program then goes by Qt's own sizes
desk.resting, desk.dark, desk.watch_screen, desk.autostart, desk.set_autostart = lambda: desk.rest, lambda: desk.black, lambda: True, lambda: False, lambda on: None
desk.icons = lambda: []
desk.screen_id = lambda x, y: f"plug at {x}"
desk.unfit = lambda: ""; desk.use = 5; desk.load = lambda: desk.use
def asked(): desk.menu, was = "", desk.menu; return was
desk.asked = asked
b.skrivbord, b.arg.window = desk, False
b.qInstallMessageHandler(b.message)
app = b.QApplication([]); app.setQuitOnLastWindowClosed(False); p = b.Program(app); wrong = []


def see(what, fn, s=6.0):
    end = time.monotonic() + s
    while time.monotonic() < end:
        app.processEvents(); time.sleep(.01)
        if fn(): return
    wrong.append(what)


w = lambda i: list(p.walls.values())[i]
on = lambda i: w(i).property("aktiv")
see("two screens", lambda: len(app.screens()) == 2, 2)
see("no window before Explorer is ready", lambda: not p.walls, 1)
desk.ready = True
see("one window on each screen", lambda: len(p.walls) == 2)
see("the scene on both", lambda: all(w(i).property("visas") == "rymden" and on(i) for i in (0, 1)))
if len({r for _, r in desk.put}) != 2: wrong.append(f"places: {desk.put}")
s = app.screens()[0]; x, y, k, h = p.native(s); first = list(p.walls).index(s.name())
desk.cover = [(x, y, x + k, y + h)]; see("covered: that screen stops, the other goes on", lambda: not on(first) and on(1 - first))
desk.cover = [(x, y, x + k//2, y + h)]; see("half covered goes on", lambda: on(first) and on(1 - first))
desk.locked = True; see("locked: both stop and nothing is asked", lambda: not on(0) and not on(1) and not p.samlare.tick.isActive())
desk.locked = False; desk.cover = []; see("unlocked: both go on and the weather is asked", lambda: on(0) and on(1) and p.samlare.tick.isActive())
desk.black = True; see("the screens went off: both stop", lambda: not on(0) and not on(1) and not p.samlare.tick.isActive()); desk.black = False; see("and on", lambda: on(0) and on(1))
time.sleep(.1); see("settled", lambda: False, 5.5); wrong.remove("settled")      # a new picture is drawn for five seconds before it may rest
desk.rest = "game"; see("a game in full screen: both stand still, but the clock and the weather go on", lambda: not on(0) and not on(1) and w(0).property("syns") and p.samlare.tick.isActive())
p.samlare.setPlace("orion"); see("a new choice is drawn all the same", lambda: on(0) and on(1), 3)
desk.rest = ""; see("the game is over", lambda: on(0) and on(1))
desk.menu = "menu"; see("started once more: the menu opens", lambda: p.menu.isVisible()); p.menu.hide()
n = len(desk.put); desk.under = {list(p.handle.values())[0]}; see("under the ordinary picture: put right again", lambda: len(desk.put) > n and desk.put[-1][0] in desk.under); desk.under = set()
old = dict(p.handle); desk.dead = set(old.values()); desk.ready = False; see("Explorer gone", lambda: not p.walls)
desk.ready = True; desk.dead = set(); see("new windows after Explorer", lambda: len(p.walls) == 2 and on(0) and on(1) and w(0).property("visas") == "rymden")
l = json.loads(p.skarmar); near, far = (next(s for s in app.screens() if p.id_(s) == i["id"]).name() for i in l)
if [i["on"] for i in l] != [True, True] or l[0]["x"] >= l[1]["x"]: wrong.append(f"screens for the menu: {l}")
p.valjSkarm(l[1]["id"], False); see("one screen taken away: only the other is left, and stays so", lambda: list(p.walls) == [near]); see("", lambda: False, 1.2); wrong.pop()
if list(p.walls) != [near] or json.loads(p.saved.read_text(encoding="utf-8")) != {"off": [l[1]["id"]]} or [i["on"] for i in json.loads(p.skarmar)] != [True, False]: wrong.append("the choice of screens")
p.valjSkarm(l[1]["id"], True); see("the screen is back", lambda: len(p.walls) == 2 and on(0) and on(1))
p.samlare.setShow("wall=off"); see("switched off: no window, nothing asked", lambda: not w(0).isVisible() and not w(1).isVisible() and not p.samlare.tick.isActive())
n = len(desk.put); p.samlare.setShow("wall=on"); see("on again, and put behind the icons again", lambda: on(0) and on(1) and len(desk.put) >= n + 2)
# a graphics card that cannot keep up
latt = lambda: [w(i).property("latt") for i in (0, 1)]; fps = lambda: w(0).property("lagen").toVariant()["fps"]; p.weigh.setInterval(100); see("a strong card draws all of it", lambda: p.told == 5 and latt() == [0, 0])
desk.use = 80; p.weigh.setInterval(100); see("a weak one gets a lighter picture", lambda: latt() == [2, 2]) or fps() == 6 or wrong.append(f"lighter: {fps()} a second")
desk.use = 30; see("which stays light", lambda: False, .5); wrong.pop(); latt() == [2, 2] or wrong.append("did not stay light")
p.samlare.setMode("full"); p.weigh.setInterval(100); see("another choice begins anew", lambda: latt() == [0, 0] and fps() == 80); desk.use = 80; p.weigh.setInterval(100); see("", lambda: False, .6); wrong.pop(); latt() == [0, 0] or wrong.append("all out may use most of the card")
print("\n".join("WRONG " + t for t in wrong) or "PASS windows-screens: two screens, covered, locked, dark, a game, Explorer restarted, switched off and on, one screen chosen away, lighter on a weak card", flush=True); os._exit(bool(wrong))
