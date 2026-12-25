#!/usr/bin/env python3
"""Compiles the shaders for Direct3D 11 beforehand, so that nobody waits for it at the first start (110 s of work on this computer, longer on a small one). Only in Windows.

  python windows/compile-shaders.py            the shaders that tools/build-shaders.sh has made anew (those that still hold HLSL), in place in paket/contents/shaders
  python windows/compile-shaders.py --check    changes nothing; says which are not compiled, or not whole

tools/build-shaders.sh writes HLSL, the text, into each .qsb. Here Direct3D's own compiler (d3dcompiler_47.dll, a part of Windows) turns it into DXBC and puts that in its place, as `qsb -c` does with the big Windows SDK.
Linux never looks at that part of the file. A shader that is forgotten still works: Qt compiles it at the start, as before.
No window and no graphics card needed; it runs with idle priority.
"""
import argparse, ctypes, os, re, struct, sys, threading, time, zlib
from ctypes import wintypes as W
from pathlib import Path

SHADERS = Path(__file__).resolve().parent.parent / "paket/contents/shaders"
HLSL, DXBC, STAGE = 2, 3, {0: "vs_5_0", 4: "ps_5_0"}
# Shaders whose loops stay loops. Left alone the compiler writes every lap out: Orion took more than a minute instead of 9 s, and the code became two to five times as long, which the graphics driver then has to chew too.
# Not for those that draw every frame in the harbour: short loops over small tables are faster written out.
LOOPS = {"rymd", "rymd-orion", "rymd-orion-full", "rymd-orion-lager", "rymd-ros", "rymd-ros-full", "rymd-ros-stjarna", "rymd-ros-stoft", "rymd-sten", "planet", "sol", "dome"}


class Qsb:
    """A .qsb as QShader::serialized writes it (version 9): qCompress round a QDataStream. The description of the inputs is kept as it is, byte by byte."""
    def __init__(self, data):
        self.raw = zlib.decompress(data[4:]); self.version, self.stage = struct.unpack(">ii", self.raw[:8])
        for at in range(8, len(self.raw) - 4):                      # the description has no length: the shaders begin where the rest reads evenly to the very end
            if 1 <= int.from_bytes(self.raw[at:at + 4], "big") <= 16 and self._rest(at):
                self.head = self.raw[:at]; return
        raise ValueError("not a .qsb that this program can read")

    def _rest(self, at):
        raw = self.raw

        def num():
            nonlocal at
            if at + 4 > len(raw): raise ValueError
            at += 4; return struct.unpack(">i", raw[at - 4:at])[0]

        def data():
            nonlocal at
            n = max(0, num())
            if at + n > len(raw): raise ValueError
            at += n; return raw[at - n:at]

        def count():
            n = num()
            if not 0 <= n <= 256: raise ValueError
            return n

        def key():
            k = num(), num(), num(), num()
            if not (0 <= k[0] <= 9 and 0 <= k[1] <= 1000 and 0 <= k[2] <= 3 and 0 <= k[3] <= 9): raise ValueError
            return k
        try:
            self.shaders = {key(): (data(), data()) for _ in range(count())}
            self.bindings = {key(): [(num(), num(), num()) for _ in range(count())] for _ in range(count())}
            self.combined = {key(): [(data(), num(), num()) for _ in range(count())] for _ in range(count())}
            self.extra = {key(): (num(), [(num(), num()) for _ in range(count())]) for _ in range(count())}
            return at == len(raw)
        except ValueError:
            return False

    def data(self):
        i = lambda *n: struct.pack(f">{len(n)}i", *n); b = lambda d: i(len(d)) + d; o = [self.head, i(len(self.shaders))]
        for k, (code, entry) in sorted(self.shaders.items()): o += [i(*k), b(code), b(entry)]
        o.append(i(len(self.bindings)))
        for k, l in sorted(self.bindings.items()): o += [i(*k), i(len(l))] + [i(*x) for x in l]
        o.append(i(len(self.combined)))
        for k, l in sorted(self.combined.items()): o += [i(*k), i(len(l))] + [b(n) + i(t, s) for n, t, s in l]
        o.append(i(len(self.extra)))
        for k, (flags, l) in sorted(self.extra.items()): o += [i(*k), i(flags, len(l))] + [i(*x) for x in l]
        raw = b"".join(o); return struct.pack(">I", len(raw)) + zlib.compress(raw, 9)

    def put(self, old, code):                                       # HLSL out, DXBC in, and what belongs to it under the new name
        new = (DXBC, *old[1:]); entry = self.shaders.pop(old)[1]; self.shaders[new] = code, entry
        for m in (self.bindings, self.combined, self.extra):
            if old in m: m[new] = m.pop(old)


def _blob(blob, i, res):                                            # ID3DBlob: 2 Release, 3 GetBufferPointer, 4 GetBufferSize
    table = ctypes.cast(blob, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0]
    return ctypes.WINFUNCTYPE(res, ctypes.c_void_p)(table[i])(blob)


def _bytes(blob):
    if not blob: return b""
    d = ctypes.string_at(_blob(blob, 3, ctypes.c_void_p), _blob(blob, 4, ctypes.c_size_t)); _blob(blob, 2, ctypes.c_ulong); return d


def compile_(name, text, entry, stage, loops):
    """(DXBC or None, what the compiler says)"""
    fn = ctypes.WinDLL("d3dcompiler_47.dll").D3DCompile; fn.restype = ctypes.c_long
    fn.argtypes = ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_char_p, ctypes.c_char_p, W.UINT, W.UINT, ctypes.POINTER(ctypes.c_void_p), ctypes.POINTER(ctypes.c_void_p)
    if loops: text = re.sub(rb"(\n[ \t]*)for \(", rb"\1[loop] for (", text)
    code, err = ctypes.c_void_p(), ctypes.c_void_p()
    r = fn(text, len(text), name.encode(), None, None, entry or b"main", STAGE[stage].encode(), 0, 0, ctypes.byref(code), ctypes.byref(err)); code, words = _bytes(code), _bytes(err).decode(errors="replace").strip("\0\n ")
    return (code if r >= 0 else None), words


def low():
    k = ctypes.WinDLL("kernel32"); k.GetCurrentProcess.restype = W.HANDLE; k.SetPriorityClass.argtypes = W.HANDLE, W.DWORD; k.SetPriorityClass(k.GetCurrentProcess(), 0x40)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("names", nargs="*", help="only those with this in the name"); ap.add_argument("--check", action="store_true"); ap.add_argument("--threads", type=int, default=8); a = ap.parse_args(); low()
    jobs, wrong, done, lock, start = [], [], [], threading.Lock(), time.monotonic()
    files = [f for f in sorted(SHADERS.glob("*.qsb")) if not a.names or any(n in f.name for n in a.names)]
    for f in files:
        try: q = Qsb(f.read_bytes())
        except (ValueError, zlib.error, struct.error) as e: wrong.append(f"{f.name}: {e}"); continue
        text = [k for k in q.shaders if k[0] == HLSL]; code = [k for k in q.shaders if k[0] == DXBC]
        if a.check:
            if text: wrong.append(f"{f.name}: not compiled yet")
            elif not code: wrong.append(f"{f.name}: nothing for Direct3D inside")
            elif any(q.shaders[k][0][:4] != b"DXBC" or k not in q.bindings for k in code): wrong.append(f"{f.name}: broken")
        elif text: jobs.append((f, q, text))
    if a.check:
        print("\n".join("WRONG " + w for w in wrong) or f"PASS compile-shaders: {len(files)} shaders are compiled for Direct3D"); return bool(wrong)
    jobs.sort(key=lambda j: j[0].name.split(".")[0] in LOOPS); total = len(jobs)

    def work():
        while True:
            with lock:
                if not jobs: return
                f, q, text = jobs.pop()
            t, name = time.monotonic(), f.name.split(".")[0]; size = 0
            for k in text:
                code, words = compile_(f.name, *q.shaders[k], q.stage, name in LOOPS)
                if code is None:
                    with lock: wrong.append(f"{f.name}: " + "\n    ".join(l for l in words.splitlines() if "error" in l))
                    break
                q.put(k, code); size += len(code)
            else:
                new = f.with_suffix(".new"); new.write_bytes(q.data()); os.replace(new, f)
                with lock: done.append((time.monotonic() - t, size, f.name))
    threads = [threading.Thread(target=work) for _ in range(a.threads)]; [t.start() for t in threads]; [t.join() for t in threads]
    for t, size, n in sorted(done, reverse=True)[:6]: print(f"  {t:6.2f} s  {size/1024:5.0f} kB  {n}")
    for w in wrong: print("WRONG", w)
    print(f"{len(done)} of {total} compiled in {time.monotonic() - start:.1f} s"); return bool(wrong)


if __name__ == "__main__":
    if sys.platform != "win32": sys.exit("only in Windows: Direct3D's compiler is a part of it")
    sys.exit(main())
