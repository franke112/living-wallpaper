#!/usr/bin/env python3
"""Puts the program together in windows/build/Living wallpaper, a folder that runs on any 64-bit Windows 10 (1809) or 11 without anything installed; setup.iss makes setup.exe of it. In Windows, with the Python of windows/.venv:

  windows\\.venv\\Scripts\\python windows\\package\\build.py

Python is the official small one for embedding, Qt comes from windows/.venv: both are signed by their makers and are not changed. The program is started by Python's own pythonw.exe: a start file of our own would have
the right name in Task Manager, but it is unsigned and unknown to every computer, and Defender stopped it (2026-12-25).
Stops if a private name or address has come along (private.txt), or if a shader is not compiled for Direct3D.
"""
import compileall, hashlib, os, re, shutil, struct, subprocess, sys, urllib.request, zipfile
from pathlib import Path
from py_compile import PycInvalidationMode

HERE = Path(__file__).resolve().parent; WIN = HERE.parent; ROOT = WIN.parent; BUILD = WIN / "build"; OUT = BUILD / "Living wallpaper"; APP = OUT / "app"
VERSION = (HERE / "version.txt").read_text().strip()
PY = "3.14.11"; PY_ZIP = f"python-{PY}-embed-amd64.zip"; PY_SHA = "52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964"
PY_SKIP = {"python.exe", "python.cat", "_sqlite3.pyd", "sqlite3.dll", "winsound.pyd", "_remote_debugging.pyd", "_multiprocessing.pyd", "_asyncio.pyd", "_overlapped.pyd", "_zstd.pyd", "_elementtree.pyd", "pyexpat.pyd"}
QT = ["Core", "Gui", "Qml", "Quick", "Widgets", "Network", "OpenGL"]
QT_PLUGINS = ["platforms/qwindows.dll", "imageformats/qjpeg.dll", "imageformats/qwebp.dll", "styles/qmodernwindowsstyle.dll"]
QT_QML = ["QtQml", "QtQml/Models", "QtQml/WorkerScript", "QtQuick", "QtQuick/Window", "QtCore"]
WORDS = HERE / "private.txt"; PRIVATE = re.compile(WORDS.read_bytes().strip(), re.I) if WORDS.exists() else None      # names and addresses that may never leave the house. The file itself stays there too (tools/publish.py)


def copy(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(src, dst)


def python():
    z = BUILD / "cache" / PY_ZIP
    if not z.exists():
        z.parent.mkdir(parents=True, exist_ok=True); urllib.request.urlretrieve(f"https://www.python.org/ftp/python/{PY}/{PY_ZIP}", z)
    if hashlib.sha256(z.read_bytes()).hexdigest() != PY_SHA: sys.exit(f"{z} is not the file it should be")
    with zipfile.ZipFile(z) as f:
        for n in f.namelist():
            if n not in PY_SKIP and not n.endswith("._pth"): f.extract(n, OUT)
    dll = next(p.name for p in OUT.glob("python3??.dll")); (OUT / (dll[:-4] + "._pth")).write_text(f"{dll[:-4]}.zip\n.\nlib\napp/windows\n"); os.replace(OUT / "LICENSE.txt", OUT / "LICENSE-Python.txt")


def imports(file):
    """The names of the libraries that a .dll, .pyd or .exe asks for"""
    b = file.read_bytes(); pe = struct.unpack_from("<I", b, 60)[0]; n, opt = struct.unpack_from("<H", b, pe + 6)[0], struct.unpack_from("<H", b, pe + 20)[0]; at = pe + 24
    parts = [struct.unpack_from("<4I", b, at + opt + 40*i + 8) for i in range(n)]                # size in memory, address, size in the file, place in the file
    place = lambda a: next((a - v + r for s, v, z, r in parts if v <= a < v + max(s, z)), None); out = []
    for table, step, name in ((1, 20, 12), (13, 32, 4)):                                        # those needed at once, and those needed later on
        t = place(struct.unpack_from("<I", b, at + 112 + 8*table)[0])
        while t and (a := struct.unpack_from("<I", b, t + name)[0]):
            i = place(a); out.append(b[i:b.index(0, i)].decode()); t += step
    return out


def qt():
    src = Path(sys.prefix) / "Lib/site-packages"; dst = OUT / "lib"; p, q = src / "PySide6", dst / "PySide6"
    for f in (src / "shiboken6").iterdir():
        if f.suffix in (".py", ".pyd", ".dll"): copy(f, dst / "shiboken6" / f.name)
    for f in [p / "__init__.py", p / "_config.py", p / "_git_pyside_version.py", *p.glob("pyside6*.dll"), *p.glob("msvcp140*.dll"), *p.glob("vcruntime140*.dll"), *p.glob("concrt140.dll")]:
        if f.exists() and "designer" not in f.name.lower(): copy(f, q / f.name)
    for n in QT: copy(p / f"Qt{n}.pyd", q / f"Qt{n}.pyd")
    for n in QT_PLUGINS: copy(p / "plugins" / n, q / "plugins" / n)
    for n in QT_QML:
        for f in (p / "qml" / n).iterdir():
            if f.is_file() and f.suffix not in (".qmltypes", ".pdb"): copy(f, q / "qml" / n / f.name)
    todo = [f for f in dst.rglob("*") if f.suffix in (".dll", ".pyd")]                        # what these need in their turn, until nothing is missing
    while todo:
        for n in imports(todo.pop()):
            for d in (p, src / "shiboken6"):
                to = dst / d.name / n
                if (d / n).exists() and not to.exists(): copy(d / n, to); todo.append(to)


def program():
    for n in ("bakgrund.py", "skrivbord.py", "egna.py", "heic.py", "logg.py"): copy(WIN / n, APP / "windows" / n)
    copy(HERE / "version.txt", APP / "windows/version.txt")
    copy(ROOT / "weather/vader.py", APP / "weather/vader.py"); copy(ROOT / "CREDITS.txt", APP / "CREDITS.txt")
    for f in (HERE / "licenses").glob("*.txt"): copy(f, OUT / "licenses" / f.name)
    for d, keep in (("windows/ui", None), ("windows/font", None), ("panel/contents/bild", None), ("paket/contents", lambda r: not (r.parts[0] == "ui" and (r.parts[1] in ("labbet", "main.qml", "config.qml")) or r.parts[0] == "config" or r.name == "Kalla.qml"))):      # not what talks to Plasma
        for f in (ROOT / d).rglob("*"):
            if f.is_file() and (keep is None or keep(f.relative_to(ROOT / d))): copy(f, APP / d / f.relative_to(ROOT / d))
    copy(ROOT / "panel/contents/ui/vader.js", APP / "panel/contents/ui/vader.js")
    qml = b"".join(f.read_bytes() for d in ("windows/ui", "paket/contents/ui") for f in (APP / d).rglob("*.qml")); known = {m.decode() for m in re.findall(rb'"([a-z0-9-]+)"', qml)} | {m.decode() for m in re.findall(rb"([a-z0-9-]+)\.(?:frag|vert)\.qsb", qml)}
    for f in (APP / "paket/contents/shaders").glob("*.qsb"):                                 # those that no scene here asks for
        b = f.name.split(".")[0]
        if b not in known and b.split("-")[0] not in known and not any(k and b.startswith(k) for k in ("klot", "rymd", "stjarnor")): f.unlink(); print("  left out:", f.name)
    for d in (APP, OUT / "lib"): compileall.compile_dir(d, quiet=1, stripdir=str(OUT), invalidation_mode=PycInvalidationMode.UNCHECKED_HASH)      # else Python writes them itself in the installed folder, and they are left there when the program is removed
    (APP / "version.txt").write_text(VERSION + "\n")


def check():
    wrong = [str(f.relative_to(OUT)) + ": " + m[0].decode() for f in APP.rglob("*") if f.is_file() and f.suffix in (".py", ".pyc", ".qml", ".js", ".json", ".txt", ".qsb", "") for m in [PRIVATE and PRIVATE.search(f.read_bytes())] if m]
    if wrong: sys.exit("PRIVATE THINGS IN THE PACKAGE:\n" + "\n".join(wrong))
    if subprocess.run([sys.executable, str(WIN / "compile-shaders.py"), "--check"]).returncode: sys.exit("run windows/compile-shaders.py")


if __name__ == "__main__":
    if sys.platform != "win32": sys.exit("only in Windows")
    if OUT.exists(): shutil.rmtree(OUT)                                                      # made by this program and nothing else
    OUT.mkdir(parents=True); python(); qt(); program(); shutil.copy(WIN / "icon/living-wallpaper.ico", OUT); check()
    size = lambda d: sum(f.stat().st_size for f in d.rglob("*") if f.is_file())/1e6
    print(f"{OUT}: {size(OUT):.0f} MB, of that Qt {size(OUT / 'lib'):.0f}, pictures {size(APP / 'paket/contents/assets'):.0f}")
