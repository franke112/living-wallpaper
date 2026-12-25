#!/usr/bin/env python3
"""The parts of windows/skrivbord.py that only look, against the real Windows: python tests/windows-look.py. Changes nothing and shows nothing; may run beside a game."""
import ctypes, sys, time
from ctypes import wintypes as W
from pathlib import Path
if sys.platform != "win32": sys.exit("only in Windows")
ctypes.WinDLL("user32").SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))      # real pixels, as in the program
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "windows"))
import skrivbord as d

wrong = []
prog = d.u.FindWindowW("Progman", None); raised = bool(d.u.GetWindowLongPtrW(prog, d.GWL_EXSTYLE) & d.EX_NOREDIRECTIONBITMAP)
print("desktop:", "Windows 11 24H2 or later" if raised else "the older kind", "| icons in", d._class(d.u.GetAncestor(d.u.FindWindowExW(prog, None, "SHELLDLL_DefView", None), 1)) if raised else "a window of their own")
s = d.screen(0, 0); print("screen at 0, 0:", s, "| one to the right:", d.screen(s[0][2], 0) if s else None)
if not s or s[0][:2] != (0, 0) or s[1][3] > s[0][3]: wrong.append("screen")
print("graphics:", d.graphics())
if not d.graphics(): wrong.append("graphics")
t = time.perf_counter(); i = d.icons(); print(f"icons on the desktop: {len(i)}, {1000*(time.perf_counter() - t):.0f} ms", i[:1], "| the words go", d.free(*s, i, 1.75))
print("resting:", repr(d.resting()), "| nobody there:", d.nobody_there(), "| starts with Windows:", d.autostart())
if not d.watch_screen(): wrong.append("watch_screen")
time.sleep(.5); print("screens dark:", d.dark())
if d.dark(): wrong.append("dark, though somebody started this")
t = time.perf_counter()
for _ in range(50): d.covering(); d.resting(); d.nobody_there()
t = (time.perf_counter() - t)*20; print(f"one look, twice a second: {t:.2f} ms"); c = d.covering(); print("covering:", c)
if t > 5: wrong.append("slow")
print("WRONG " + ", ".join(wrong) if wrong else "PASS windows-look"); sys.exit(bool(wrong))
