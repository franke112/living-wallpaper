#!/usr/bin/env python3
"""The built program on the real desktop, for when nobody uses the computer: windows\\.venv\\Scripts\\python tests\\windows-real.py [<folder with photographs>]   About 50 s.

Starts windows/build/Living wallpaper, minimises all windows, presses things in the menu by their names as a screen reader does (no mouse, no keyboard), covers a screen, and measures. The choices are put back as they were, the windows too.
Sees: behind the icons on every screen, every scene, own pictures (with the folder given), a screen taken away and put back, nothing drawn when covered, a second start opens the menu, quit. It takes no pictures: look yourself.
"""
import ctypes, json, os, shutil, subprocess, sys, time
from ctypes import wintypes as W
from pathlib import Path
if sys.platform != "win32": sys.exit("only in Windows")
root = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(root / "windows")); u, k, pdh = ctypes.WinDLL("user32"), ctypes.WinDLL("kernel32"), ctypes.WinDLL("pdh"); u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
import skrivbord as d
base = root / "windows/build/Living wallpaper"; run = [str(base / "pythonw.exe"), str(base / "app/windows/bakgrund.py")]; state = Path(os.environ["LOCALAPPDATA"]) / "living-wallpaper"; QUIET = dict(creationflags=0x08000000); wrong = []
PRESS = r"""param([string]$name, [int]$nth)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$A = [System.Windows.Automation.AutomationElement]; $C = [System.Windows.Automation.PropertyCondition]
$w = $A::RootElement.FindFirst('Children', (New-Object $C($A::NameProperty, 'Living wallpaper'))); if (-not $w) { 'no menu'; exit 1 }
$e = $w.FindAll('Descendants', (New-Object $C($A::NameProperty, $name))); if ($e.Count -le $nth) { "no such button"; exit 1 }
$p = $null; if ($e[$nth].TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$p)) { $p.Toggle() } else { $e[$nth].GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke() }"""


def see(what, yes, more=""):
    print(("ok     " if yes else "WRONG  ") + what, more, flush=True)
    if not yes: wrong.append(what)

def until(fn, s=8.0):
    end = time.monotonic() + s
    while time.monotonic() < end:
        if fn(): return True
        time.sleep(.1)
    return False

def press(names, nth=0):                                         # in English or Swedish
    f = Path(os.environ["TEMP"]) / "lw-press.ps1"; f.write_text(PRESS, encoding="utf-8-sig")
    for n in names:
        if subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(f), "-name", n, "-nth", str(nth)], capture_output=True, **QUIET).returncode == 0: f.unlink(); return time.sleep(.6) or True
    f.unlink(); see(f"the button {names[0]}", False); return False

def order(pid):                                                  # what lies in Explorer's own window, from the front: the icons, ours, the ordinary picture
    prog, h, out = d.u.FindWindowW("Progman", None), None, []
    while h := d.u.FindWindowExW(prog, h, None, None):
        p = W.DWORD(); d.u.GetWindowThreadProcessId(h, ctypes.byref(p)); out.append("ours" if p.value == pid else d._class(h))
    return out

class Cost:                                                      # share of the graphics card and its memory, for one process, by Windows' own counters
    def __init__(self, pid):
        self.pid, self.q = pid, ctypes.c_void_p(); pdh.PdhOpenQueryW(None, 0, ctypes.byref(self.q)); self.c = []
        for n in (rf"\GPU Engine(pid_{pid}_*)\Utilization Percentage", rf"\GPU Process Memory(pid_{pid}_*)\Dedicated Usage"): h = ctypes.c_void_p(); pdh.PdhAddEnglishCounterW(self.q, n, 0, ctypes.byref(h)); self.c.append(h)
        pdh.PdhCollectQueryData(self.q)
    def read(self):
        class V(ctypes.Structure): _fields_ = [("s", W.DWORD), ("d", ctypes.c_double)]
        class I(ctypes.Structure): _fields_ = [("name", ctypes.c_wchar_p), ("v", V)]
        pdh.PdhCollectQueryData(self.q); out = []
        for h in self.c:
            size, count = W.DWORD(0), W.DWORD(0); pdh.PdhGetFormattedCounterArrayW(h, 0x200, ctypes.byref(size), ctypes.byref(count), None); b = ctypes.create_string_buffer(max(1, size.value))
            out.append(sum(i.v.d for i in ctypes.cast(b, ctypes.POINTER(I*count.value))[0]) if pdh.PdhGetFormattedCounterArrayW(h, 0x200, ctypes.byref(size), ctypes.byref(count), b) == 0 and count.value else 0)
        return out
    def over(self, what, most, seconds=4):
        self.read(); l = []
        for _ in range(seconds): time.sleep(1); l.append(self.read())
        n = sum(x[0] for x in l)/len(l); see(f"{what}: {n:.1f} % of the graphics card, {l[-1][1]/2**20:.0f} MB on it", n <= most)

def windows(away): subprocess.run(["powershell", "-NoProfile", "-Command", "(New-Object -ComObject Shell.Application)." + ("MinimizeAll()" if away else "UndoMinimizeALL()")], **QUIET); time.sleep(1)
def quit_(): return subprocess.run([*run, "--quit"], cwd=base).returncode
def menu(): subprocess.run(run, cwd=base); time.sleep(1)
def chosen(): return json.loads((state / "vald").read_text()) if (state / "vald").read_text()[:1] == "{" else (state / "vald").read_text().split("\n")

quit_(); keep = state.with_name("living-wallpaper-kept"); own = sys.argv[1] if len(sys.argv) > 1 else ""
if keep.exists(): sys.exit(f"{keep} is left from a test that was broken off: it holds the user's choices. Look at it, and put it back as {state} first")
if state.exists(): shutil.copytree(state, keep)
for f in ("vald", "screens.json", "pictures.json"): (state / f).unlink(missing_ok=True)
if own: state.mkdir(exist_ok=True); (state / "pictures.json").write_text(json.dumps({"paths": [os.path.abspath(own)]}), encoding="utf-8")
try:
    windows(True); p = subprocess.Popen(run, cwd=base); n = u.GetSystemMetrics(80)
    see(f"behind the icons on {n} screens, in front of the ordinary picture", until(lambda: order(p.pid) == ["SHELLDLL_DefView", *["ours"]*n, "WorkerW"]), order(p.pid)); time.sleep(6); c = Cost(p.pid); c.over("the harbour, calm", 12)
    menu(); see("a second start: one program, its menu open", press(("Star systems", "Stjärnsystem")) and p.poll() is None); see("star systems", until(lambda: chosen()[0] == "rymden"))
    press(("Window in space", "Fönstret i rymden")); see("window in space", until(lambda: chosen()[0] == "fonster")); press(("Saturn", "Saturnus")); see("Saturn", until(lambda: chosen()[1] == "saturnus"))
    if n > 1: press(("Screen 1", "Skärm 1")); see("a screen taken away", until(lambda: order(p.pid).count("ours") == n - 1)); press(("Screen 1", "Skärm 1")); see("and put back", until(lambda: order(p.pid).count("ours") == n))
    if own: press(("My pictures", "Egna bilder")); see("own pictures", until(lambda: chosen()[0] == "egna")); press(("Next picture", "Nästa bild")); time.sleep(6); c.over("own pictures, calm", .5)
    press(("Västra Hamnen",)); see("the harbour again", until(lambda: chosen()[0] == "hamnen")); windows(False)
    cover = subprocess.Popen([sys.executable, "-c", "from PySide6.QtWidgets import QApplication, QWidget\nfrom PySide6.QtCore import QTimer\na = QApplication([]); l = []\nfor s in a.screens(): w = QWidget(); w.setStyleSheet('background:#123'); w.setScreen(s); w.setGeometry(s.geometry()); w.showFullScreen(); l.append(w)\nQTimer.singleShot(12000, a.quit); a.exec()"], **QUIET); time.sleep(6); c.over("everything covered", .3); cover.wait()
finally:
    see("quits when it is asked to", quit_() == 0 and until(lambda: p.poll() is not None)); see("and the ordinary picture is alone again", "ours" not in order(p.pid)); windows(False)
    for f in ("vald", "screens.json", "pictures.json"):
        (state / f).unlink(missing_ok=True)
        if (keep / f).exists(): shutil.copy(keep / f, state / f)
    if keep.exists(): shutil.rmtree(keep)
print("PASS windows-real" if not wrong else "WRONG " + ", ".join(wrong)); sys.exit(bool(wrong))
