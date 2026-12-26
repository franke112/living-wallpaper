#!/usr/bin/env python3
"""What windows/logg.py writes down: without the name of the user and of their pictures, the same line once, a crash with the place where it happened, the three before it, and the report. python tests/windows-log.py <empty folder>. Shows nothing."""
import os, subprocess, sys, types
from pathlib import Path
root = Path(__file__).resolve().parent.parent; d = Path(os.path.abspath(sys.argv[1])); sys.path.insert(0, str(root / "windows")); wrong = []
import logg, skrivbord
who = os.path.basename(os.path.expanduser("~")); home = os.path.expanduser("~"); all_ = "C:" + os.sep + "Users"
for s, want in ((rf"cannot open {home}\Pictures\x.jpg", r"cannot open ~\Pictures\x.jpg"), (rf'File "{all_}\Anna Karin\app\a.py", line 3', rf'File "{all_}\~\app\a.py", line 3'), (f"{all_}/Anna/x".replace("\\", "/"), f"{all_}/~/x".replace("\\", "/")), ("QML Image: Error decoding: file:///D:/family/på högkant 100%25.jpg: Unsupported image format", "QML Image: Error decoding: file:///~: Unsupported image format"),
                (f"{root.as_uri()}/windows/ui/Meny.qml:42:9: QML Image: no", None), ("nothing here", "nothing here")):
    got = logg.clean(s)
    if want and got != want or not want and ("Meny.qml:42:9" not in got): wrong.append(f"{s!r} became {got!r}")


def run(code): return subprocess.run([sys.executable, "-X", "utf8", "-c", f"import sys; sys.path.insert(0, {str(root / 'windows')!r}); from pathlib import Path; import logg, ctypes, os, threading; logg.start(Path({str(d)!r}))\n{code}"], capture_output=True, text=True, timeout=30)


d.mkdir(parents=True, exist_ok=True)                                              # as bakgrund.py does before it starts the log
log = lambda i=0: (d / (f"log-{i}.txt" if i else "log.txt")).read_text(encoding="utf-8")
run("for i in range(500): print('the same', file=sys.stderr)\nprint('part one, ', end='')\nprint('part two')\nthreading.Thread(target=lambda: 1/0).start()")
a = log()
if a.count("the same\n") != 1 or "(the same 499 times more)" not in a or "part one, part two" not in a or "ZeroDivisionError" not in a or not a.rstrip().endswith("ended") or "cut off" in a: wrong.append("an ordinary run: " + a)
r = run("import faulthandler\ndef deep(): faulthandler._sigsegv()\ndeep()"); b = log()
if r.returncode == 0 or "in deep" not in b or "atal" not in b or "ended" in b: wrong.append(f"a crash ({r.returncode}): " + b)
run("raise ValueError('at the start')"); c = log()
if "cut off" not in c or "ValueError: at the start" not in c or "in deep" not in log(1): wrong.append("the time after a crash: " + c)
run("for i in range(200000): print(i, 'x'*40)"); e = log()
if len(e) > 6_000_000 or "the log is full" not in e: wrong.append(f"a full log: {len(e)}")
run("pass")
if sorted(f.name for f in d.glob("log*")) != ["log-1.txt", "log-2.txt", "log-3.txt", "log.txt"]: wrong.append(f"files: {sorted(f.name for f in d.glob('*'))}")
f = logg.report(d, skrivbord, [], False); t = f.read_text(encoding="utf-8-sig"); print("\n".join(logg.about(skrivbord)))
if any(x not in t for x in ("Nothing has been sent", logg.ISSUES, "Windows 1", "graphics ", "processor ", "Direct3D", "---- log.txt", "---- log-3.txt")) or len(who) > 3 and who.lower() in t.lower() or len(t) > 100_000: wrong.append(f"the report ({len(t)}): " + t[:1500])
if (n := skrivbord.load(.5)) and n > 5: wrong.append(f"use of the graphics card by this program, which draws nothing: {n}")
print("\n".join("WRONG " + w for w in wrong) or "PASS windows-log: no names, a crash is kept with its place, four logs, the report"); sys.exit(bool(wrong))
