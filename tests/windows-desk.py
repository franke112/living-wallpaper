#!/usr/bin/env python3
"""windows/skrivbord.py against a made-up Windows: which calls it makes and in what order, for the desktop up to 11 23H2 and from 24H2. It finds slips of the pen and wrong logic, not what the real Windows does."""
import ctypes, os, sys
from pathlib import Path
from ctypes import wintypes as W

wins, state = {}, {"raised": True, "locked": False, "ready": True}


def win(h, cls, parent=0, ex=0, rect=(0, 0, 100, 100), pid=7, visible=True, iconic=False, cloaked=0, alpha=None):
    wins[h] = dict(cls=cls, parent=parent, ex=ex, style=0x80000000, rect=rect, pid=pid, visible=visible, iconic=iconic, cloaked=cloaked, alpha=alpha)


class U:
    def FindWindowW(s, c, t): return next((h for h, w in wins.items() if w["cls"] == c and not w["parent"]), 0)
    def FindWindowExW(s, parent, after, c, t):
        l = [h for h, w in wins.items() if w["parent"] == (parent or 0)]
        if after: l = l[l.index(after) + 1:]
        return next((h for h in l if wins[h]["cls"] == c), 0)
    def EnumWindows(s, fn, l):
        for h in [h for h, w in wins.items() if not w["parent"]]: fn(h, l)
        return 1
    def SendMessageTimeoutW(s, h, m, w, l, f, t, r):
        assert m == 0x052C and wins[h]["cls"] == "Progman"
        if not state["raised"] and 30 not in wins: win(30, "WorkerW")      # it is made after the window with the icons
        return 1
    def GetWindowLongPtrW(s, h, i): return wins[h]["style" if i == -16 else "ex"]
    def SetWindowLongPtrW(s, h, i, v): wins[h]["style" if i == -16 else "ex"] = v; return 1
    def SetLayeredWindowAttributes(s, h, k, a, f): assert wins[h]["ex"] & 0x80000; wins[h]["alpha"] = a; return 1
    def GetLayeredWindowAttributes(s, h, k, a, f):
        if wins[h]["alpha"] is None: return 0
        a._obj.value, f._obj.value = wins[h]["alpha"], 2; return 1
    def SetParent(s, h, p):
        assert wins[h]["style"] & 0x40000000 and not wins[h]["style"] & 0x80000000
        if state["raised"]: assert wins[h]["alpha"] == 255, "layered before SetParent"
        wins[h]["parent"] = p; return 1
    def GetAncestor(s, h, f): return wins[h]["parent"] if h in wins else 0
    def GetWindow(s, h, what):
        assert what == 3; l = [a for a, w in wins.items() if w["parent"] == wins[h]["parent"]]; i = l.index(h); return l[i - 1] if i else 0
    def IsWindow(s, h): return h in wins
    def IsWindowVisible(s, h): return wins[h]["visible"]
    def GetForegroundWindow(s): return state.get("front", 0)
    def IsZoomed(s, h): return wins[h].get("zoomed", False)
    def MonitorFromWindow(s, h, f): return 1
    def IsIconic(s, h): return wins[h]["iconic"]
    def SetWindowPos(s, h, after, x, y, w, k, f):
        if not f & 4:                                                      # under "after"
            v = wins.pop(h); keep = list(wins.items()); i = len(keep) if after == 1 else [a for a, _ in keep].index(after); wins.clear();      # 1: last of all
            wins.update(keep[:i + 1] + [(h, v)] + keep[i + 1:])
        if not f & 1: wins[h]["at"] = (x, y, w, k)
        return 1
    def MapWindowPoints(s, a, b, p, n): p._obj.x += 1920; return 0         # a second screen to the left of the first
    def GetClassNameW(s, h, b, n): b.value = wins[h]["cls"]; return 1
    def GetWindowThreadProcessId(s, h, p): p._obj.value = wins[h]["pid"]; return 1
    def MonitorFromPoint(s, p, f): return 1 if 0 <= p.x < 3840 else 0
    def GetMonitorInfoW(s, m, i): i._obj.all.right, i._obj.all.bottom, i._obj.work.right, i._obj.work.bottom = 3840, 2160, 3840, 2076; return 1
    def EnumDisplayDevicesW(s, n, i, d, f): d._obj.id = "a plug"; return 1
    def OpenInputDesktop(s, a, b, c): return 0 if state["locked"] else 5
    def CloseDesktop(s, d): return 1
    def DwmGetWindowAttribute(s, h, what, p, n):
        if what == 14: p._obj.value = wins[h]["cloaked"]
        else: p._obj.left, p._obj.top, p._obj.right, p._obj.bottom = wins[h]["rect"]
        return 0


class Fn:                                                                  # as a ctypes function: takes restype and argtypes, and the arguments have to fit them
    def __init__(s, f): s.f = f
    def __call__(s, *a): assert len(a) == len(s.argtypes), s.f.__name__; return s.f(*a)


class Dll:
    def __init__(s, *a, **k): s.made = {}
    def __getattr__(s, n): return s.__dict__["made"].setdefault(n, Fn(getattr(U(), n)))


ctypes.WinDLL, ctypes.WINFUNCTYPE, ctypes.get_last_error = Dll, ctypes.CFUNCTYPE, lambda: 0
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "windows"))
import skrivbord as d

OUR = 99
order = lambda parent: [h for h, w in wins.items() if w["parent"] == parent]
# 24H2: Progman(10) holds the icons(11) and the ordinary picture(12)
win(10, "Progman", ex=0x200000); win(11, "SHELLDLL_DefView", 10); win(12, "WorkerW", 10); win(OUR, "Qt", pid=os.getpid())
assert not d.alive(OUR) and d.behind(OUR, (-1920, 0, 1920, 1080)) and order(10) == [11, OUR, 12] and wins[OUR]["at"] == (0, 0, 1920, 1080) and d.alive(OUR)
v = wins.pop(OUR); keep = dict(wins); wins.clear(); wins[OUR] = v; wins.update(keep)      # lifted above the icons: put back
assert not d.in_order(OUR) and d.behind(OUR, (0, 0, 1920, 1080)) and order(10) == [11, OUR, 12] and d.in_order(OUR)
# a second screen: the ordinary picture under both, whichever is put in place last
win(98, "Qt", pid=os.getpid()); assert d.behind(98, (0, 0, 10, 10)) and order(10) == [11, 98, OUR, 12] and d.behind(OUR, (0, 0, 10, 10)) and order(10) == [11, OUR, 98, 12] and d.in_order(OUR) and d.in_order(98)
v = wins.pop(98); wins[98] = v; assert order(10) == [11, OUR, 12, 98] and d.in_order(OUR) and not d.in_order(98) and d.behind(98, (0, 0, 10, 10)) and d.in_order(98) and d.in_order(OUR); wins.pop(98)
# Explorer restarts: everything under Progman goes, then it is not ready, then it is
for h in (10, 11, 12, OUR): wins.pop(h)
win(OUR, "Qt", pid=os.getpid()); assert not d.alive(OUR) and not d.behind(OUR, (0, 0, 10, 10))
win(10, "Progman", ex=0x200000); assert not d.behind(OUR, (0, 0, 10, 10))
win(11, "SHELLDLL_DefView", 10); assert d.behind(OUR, (0, 0, 10, 10)) and order(10) == [11, OUR]
# up to 23H2: the icons in a WorkerW(20), the one wanted(30) right after it
wins.clear(); state["raised"] = False
win(10, "Progman"); win(20, "WorkerW"); win(21, "SHELLDLL_DefView", 20); win(OUR, "Qt", pid=os.getpid())
assert d.behind(OUR, (0, 0, 10, 10)) and wins[OUR]["parent"] == 30 and d.alive(OUR) and d.in_order(OUR) and not wins[OUR]["ex"] & 0x80000
# what hides
wins.clear(); win(1, "Progman"); win(2, "Shell_TrayWnd"); win(3, "Game", rect=(0, 0, 1920, 1080)); win(4, "Min", iconic=True); win(5, "Cloaked", cloaked=2); win(6, "Overlay", ex=0x20); win(7, "Glass", ex=0x80000, alpha=200)
win(8, "Painted", ex=0x80000); win(9, "Solid", ex=0x80000, alpha=255, rect=(5, 5, 50, 50)); win(10, "Mine", pid=os.getpid()); win(11, "Hidden", visible=False); win(12, "Empty", rect=(0, 0, 0, 0))
assert d.covering() == [(0, 0, 1920, 1080), (5, 5, 50, 50)], d.covering()
# in full screen: the window in use, over the taskbar, not only maximised, not the desktop and not our own
wins.clear(); win(1, "Progman", rect=(0, 0, 3840, 2160)); win(2, "Film", rect=(0, 0, 3840, 2160)); win(3, "Editor", rect=(-8, -8, 3848, 2084)); win(4, "Autohide", rect=(0, 0, 3840, 2160)); wins[4]["zoomed"] = True; win(5, "Mine", rect=(0, 0, 3840, 2160), pid=os.getpid())
for h, yes in ((0, False), (1, False), (2, True), (3, False), (4, False), (5, False)): state["front"] = h; assert d.full_screen() == yes, h
assert not d.nobody_there(); state["locked"] = True; assert d.nobody_there()
assert d.screen(0, 0) == ((0, 0, 3840, 2160), (0, 0, 3840, 2076)) and d.screen(-5, 0) is None
# where the words may stand: beside the icons and above the taskbar. A laptop at 150 % with a taskbar of 72 pixels, icons of 112 x 146
L, T = (0, 0, 1920, 1080), (0, 0, 1920, 1008); col = lambda *n: [(x*112, y*146, x*112 + 112, y*146 + 146) for x in n for y in range(6)]
assert d.free(L, L, [], 1) == dict(v=0, u=0, n=0) and d.free(L, T, [], 1.5) == dict(v=0, u=0, n=48) and d.free(L, T, col(0), 1.5)["v"] == 112/1.5 and d.free(L, T, col(0, 1, 2), 1.5)["v"] == 336/1.5
assert d.free(L, T, col(16), 1.5)["v"] == 0 and d.free(L, T, col(*range(17)), 1.5)["v"] == 0 and d.free((1920, 0, 3840, 1080), (1920, 0, 3840, 1008), col(0), 1.5)["v"] == 0      # icons to the right, everywhere, on the other screen
assert d.free(L, (72, 0, 1920, 1080), [], 1.5) == dict(v=48, u=0, n=0) and d.free(L, (0, 72, 1920, 1080), [], 1.5) == dict(v=0, u=48, n=0)                                          # the taskbar to the left, or at the top
sys.argv = ["C:/x/Living wallpaper.exe"]; assert d._command().endswith('.exe"') and '" "' not in d._command()
print("PASS windows-desk: in place in 24H2 and 23H2, on two screens, back after Explorer, covered, locked, the words beside the icons")
