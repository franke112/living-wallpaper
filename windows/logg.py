"""What the program writes down about itself, so that a fault on somebody else's computer can be understood: log.txt in the folder with the choices, and the three before it.

Nothing is sent anywhere. The name of the user and where their pictures lie are left out (a crash is written by Python itself, with whole paths: the report takes them out). report() puts it all in one text file and opens it, to be read and sent by hand."""
import atexit, ctypes, faulthandler, os, re, sys, threading, time, traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent
MOST = 1_000_000                                          # characters in one log
ISSUES = "https://github.com/franke112/living-wallpaper/issues"
_home = os.path.expanduser("~"); _mine = ROOT.as_posix().lower()


def version():
    for f in (HERE / "version.txt", HERE / "package/version.txt"):
        if f.exists(): return f.read_text().strip()
    return "?"


def clean(s):
    """Without the name of the user, and without the names of their pictures"""
    def url(m): return m[0] if m[1].replace("\\", "/").lower().startswith(_mine) else "file:///~"
    s = re.sub(r"file:///(.+?)(?=: |:\d|\"|'|$)", url, s)
    for h in {_home, _home.replace("\\", "/"), _home.replace("\\", "\\\\")}: s = re.sub(re.escape(h), "~", s, flags=re.I)
    return re.sub(r"(?i)([a-z]:[\\/]+Users[\\/]+)[^\\/:*?\"<>|]+", r"\1~", s)


class Log:
    """Takes the place of sys.stderr, which a Windows program without a console does not have: the time before every line, the same line only once in a row"""
    encoding, errors = "utf-8", "replace"

    def __init__(self, folder):
        self.lock, self.part, self.last, self.times, self.size = threading.RLock(), "", None, 0, 0; name = lambda i: folder / (f"log-{i}.txt" if i else "log.txt")
        self.cut = name(0).exists() and "  ended" not in name(0).read_text(encoding="utf-8", errors="replace")[-200:]
        for i in (2, 1, 0):
            if name(i).exists(): os.replace(name(i), name(i + 1))
        self.f = open(name(0), "w", encoding="utf-8", errors="replace", buffering=1)

    def _put(self, l):
        if self.size > MOST: return
        self.size += len(l); self.f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')}  {l}\n")
        if self.size > MOST: self.f.write("the log is full\n")

    def line(self, l):
        l = clean(l.rstrip())
        if not l: return
        if l == self.last: self.times += 1; return
        self.again(); self.last = l; self._put(l)

    def again(self):
        if self.times: self._put(f"(the same {self.times} times more)")
        self.last, self.times = None, 0

    def write(self, s):
        with self.lock: *lines, self.part = (self.part + s).split("\n"); [self.line(l) for l in lines]
        return len(s)

    def flush(self): self.f.flush()
    def fileno(self): return self.f.fileno()
    def isatty(self): return False

    def end(self):
        with self.lock: self.line(self.part); self.part = ""; self.again(); self.f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')}  ended\n"); self.f.flush()


_seen = {}


def fault(kind, e, tb, where=""):
    """An error in the program: the whole of it the first time, then only how many times"""
    if kind is not None and issubclass(kind, KeyboardInterrupt): return
    text = "".join(traceback.format_exception(kind, e, tb)); n = _seen[text] = _seen.get(text, 0) + 1
    if n == 1: print("FAULT" + where + "\n" + text, file=sys.stderr, flush=True)
    elif n in (10, 100, 1000, 10000): print(f"FAULT, now {n} times: {kind.__name__}: {e}", file=sys.stderr, flush=True)


def start(folder):
    """From here on what goes wrong is kept. A crash inside Qt or the graphics driver too: then the last lines say where Python was"""
    try: log = Log(folder)
    except OSError: sys.stdout = sys.stderr = open(os.devnull, "w"); return              # somebody has it open: the wallpaper matters more
    sys.stdout = sys.stderr = log; atexit.register(log.end); faulthandler.enable(log.f)
    sys.excepthook = fault; threading.excepthook = lambda a: fault(a.exc_type, a.exc_value, a.exc_traceback, f" in the thread {a.thread.name if a.thread else '?'}")
    print(f"Living Wallpaper {version()}, started")
    if log.cut: print("the time before this one was cut off: the computer was switched off, or the program crashed (log-1.txt)")


def _reg(key, *names):
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, key) as k:
            def one(n):
                try: return winreg.QueryValueEx(k, n)[0]
                except OSError: return ""
            return [one(n) for n in names]
    except OSError: return [""]*len(names)


def about(skrivbord, screens=()):
    """What the computer is, in a few lines: everything that has ever been needed to understand why it looks wrong somewhere"""
    out = []

    def add(f):
        try: out.extend(f())
        except Exception as e: out.append(f"{f.__name__}: {e!r}")

    def program(): return [f"Living Wallpaper {version()}, " + ("from the Microsoft Store" if skrivbord.packaged() else "from setup.exe" if (ROOT.parent / "pythonw.exe").exists() else "from the code")]

    def windows():
        v = sys.getwindowsversion(); d, u = _reg(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion", "DisplayVersion", "UBR"); a, = _reg(r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment", "PROCESSOR_ARCHITECTURE")
        import locale; return [f"Windows {11 if v.build >= 22000 else 10} {d} ({v.major}.{v.minor}.{v.build}.{u}), {a}, {locale.getlocale()[0]}" + (", over Remote Desktop" if ctypes.WinDLL("user32").GetSystemMetrics(0x1000) else "")]

    def computer():
        class M(ctypes.Structure): _fields_ = [("n", ctypes.c_uint32), ("load", ctypes.c_uint32)] + [(x, ctypes.c_uint64) for x in "abcdefg"]
        m = M(); m.n = ctypes.sizeof(M); ctypes.WinDLL("kernel32").GlobalMemoryStatusEx(ctypes.byref(m)); p, = _reg(r"HARDWARE\DESCRIPTION\System\CentralProcessor\0", "ProcessorNameString")
        return [f"processor {p.strip()}, {os.cpu_count()} threads; memory {m.a/2**30:.0f} GB, {m.b/2**30:.0f} free"]

    def graphics():
        drivers = {}
        for i in range(12):
            n, v, d = _reg(rf"SYSTEM\CurrentControlSet\Control\Class\{{4d36e968-e325-11ce-bfc1-08002be10318}}\{i:04}", "DriverDesc", "DriverVersion", "DriverDate")
            if n: drivers[n] = f"driver {v} of {d}"
        l = skrivbord.level(); return [f"graphics {n}: {own} MB of its own, {'imitated in the processor' if soft else drivers.get(n, 'driver unknown')}" for n, own, soft in skrivbord.graphics()] + [f"Direct3D {l >> 12}.{l >> 8 & 15}" if l else "Direct3D: no answer"]

    def monitors(): return [f"screen {i}: {round(s.geometry().width()*s.devicePixelRatio())}x{round(s.geometry().height()*s.devicePixelRatio())}, {s.devicePixelRatio()*100:.0f} %, {s.refreshRate():.0f} Hz" for i, s in enumerate(screens, 1)]
    for f in (program, windows, computer, graphics, monitors): add(f)
    return out


def report(folder, skrivbord, screens, sv):
    """Everything in one file, opened to be read: the user sends it, or does not"""
    head = (["Living Wallpaper: felrapport", "", "Ingenting har skickats. Läs igenom filen, skriv vad som hände och skicka den själv om du vill:", ISSUES, "Har du inget konto där: använd kontakten på appens sida i Microsoft Store.", "", "Vad hände?", "", ""] if sv else
            ["Living Wallpaper: report of a problem", "", "Nothing has been sent. Read it, write what happened, and send it yourself if you want to:", ISSUES, "Without an account there: use the contact on the app's page in the Microsoft Store.", "", "What happened?", "", ""])
    if hasattr(sys.stderr, "flush"): sys.stderr.flush()
    text = head + ["-"*60] + about(skrivbord, screens)
    for n in ("log.txt", "log-1.txt", "log-2.txt", "log-3.txt"):
        try: l = [clean(x) for x in (folder / n).read_text(encoding="utf-8", errors="replace").splitlines()]
        except OSError: continue
        text += ["", f"---- {n}"] + (l if len(l) < 260 else l[:60] + [f"... {len(l) - 260} lines left out ..."] + l[-200:])
    f = folder / "report.txt"; f.write_text("\n".join(text) + "\n", encoding="utf-8-sig"); return f
