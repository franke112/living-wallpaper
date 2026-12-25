"""What only Windows knows: the place behind the icons, which windows are in front, locked, screen off, a game in full screen, battery, graphics card, start with the computer. Plain ctypes, nothing to install.

tests/windows-desk.py tries the logic against a made-up Windows, tests/windows-look.py what only looks against the real one.
Windows has no official way to put a window behind the icons. How it is done was described in https://github.com/lively-community/lively/issues/2074:
  up to 11 23H2   message 0x052C to Progman makes a WorkerW window behind the icons; ours becomes a child of it
  from 11 24H2    Progman holds the icons (SHELLDLL_DefView) and a WorkerW with the ordinary picture itself; ours goes between them, and has to be a layered window
"""
import ctypes, os, sys
from ctypes import wintypes as W

NAME = "Living wallpaper"
u, dwm = ctypes.WinDLL("user32", use_last_error=True), ctypes.WinDLL("dwmapi")
ENUM = ctypes.WINFUNCTYPE(W.BOOL, W.HWND, W.LPARAM)
LONG_PTR = ctypes.c_ssize_t
for f, res, args in (                                            # without these a 64-bit handle is cut to 32 bits
        ("FindWindowW", W.HWND, (W.LPCWSTR, W.LPCWSTR)), ("FindWindowExW", W.HWND, (W.HWND, W.HWND, W.LPCWSTR, W.LPCWSTR)), ("EnumWindows", W.BOOL, (ENUM, W.LPARAM)),
        ("SendMessageTimeoutW", LONG_PTR, (W.HWND, W.UINT, W.WPARAM, W.LPARAM, W.UINT, W.UINT, ctypes.POINTER(ctypes.c_size_t))),
        ("GetWindowLongPtrW", LONG_PTR, (W.HWND, ctypes.c_int)), ("SetWindowLongPtrW", LONG_PTR, (W.HWND, ctypes.c_int, LONG_PTR)),
        ("SetLayeredWindowAttributes", W.BOOL, (W.HWND, W.COLORREF, W.BYTE, W.DWORD)), ("GetLayeredWindowAttributes", W.BOOL, (W.HWND, ctypes.POINTER(W.COLORREF), ctypes.POINTER(W.BYTE), ctypes.POINTER(W.DWORD))),
        ("SetParent", W.HWND, (W.HWND, W.HWND)), ("GetAncestor", W.HWND, (W.HWND, W.UINT)), ("GetWindow", W.HWND, (W.HWND, W.UINT)), ("IsWindow", W.BOOL, (W.HWND,)), ("IsWindowVisible", W.BOOL, (W.HWND,)), ("IsIconic", W.BOOL, (W.HWND,)), ("IsZoomed", W.BOOL, (W.HWND,)), ("GetForegroundWindow", W.HWND, ()), ("MonitorFromWindow", W.HANDLE, (W.HWND, W.DWORD)),
        ("SetWindowPos", W.BOOL, (W.HWND, W.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, W.UINT)), ("MapWindowPoints", ctypes.c_int, (W.HWND, W.HWND, ctypes.POINTER(W.POINT), W.UINT)),
        ("GetClassNameW", ctypes.c_int, (W.HWND, W.LPWSTR, ctypes.c_int)), ("GetWindowThreadProcessId", W.DWORD, (W.HWND, ctypes.POINTER(W.DWORD))),
        ("MonitorFromPoint", W.HANDLE, (W.POINT, W.DWORD)), ("GetMonitorInfoW", W.BOOL, (W.HANDLE, ctypes.c_void_p)), ("EnumDisplayDevicesW", W.BOOL, (W.LPCWSTR, W.DWORD, ctypes.c_void_p, W.DWORD)),
        ("OpenInputDesktop", W.HANDLE, (W.DWORD, W.BOOL, W.DWORD)), ("CloseDesktop", W.BOOL, (W.HANDLE,))):
    fn = getattr(u, f); fn.restype, fn.argtypes = res, args
dwm.DwmGetWindowAttribute.restype, dwm.DwmGetWindowAttribute.argtypes = ctypes.c_long, (W.HWND, W.DWORD, ctypes.c_void_p, W.DWORD)

GWL_STYLE, GWL_EXSTYLE, GA_PARENT = -16, -20, 1
WS_CHILD, WS_POPUP, EX_TRANSPARENT, EX_LAYERED, EX_NOREDIRECTIONBITMAP = 0x40000000, 0x80000000, 0x20, 0x80000, 0x200000
NOSIZE, NOMOVE, NOZORDER, NOACTIVATE = 1, 2, 4, 16
HWND_BOTTOM, GW_HWNDPREV = 1, 3
LWA_ALPHA, SMTO_ABORTIFHUNG, EXTENDED_FRAME_BOUNDS, CLOAKED = 2, 2, 9, 14
BUSY, SAVER, SCREEN = (2, 3, 4), 1, "{6fe69556-704a-47a0-8f24-c28d936fda47}"                 # SHQueryUserNotificationState: full screen, game, presentation; SYSTEM_POWER_STATUS; GUID_CONSOLE_DISPLAY_STATE
SHELL = {"Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "XamlExplorerHostIslandWindow", "Windows.UI.Core.CoreWindow"}      # the last two: Alt+Tab, the Start menu and its kin


PTR = ctypes.c_void_p


def _iid(s):
    import uuid
    return (ctypes.c_byte*16).from_buffer_copy(uuid.UUID(s).bytes_le)


def _call(o, i, *args, types=()):
    """Method number i of a COM object"""
    r = ctypes.WINFUNCTYPE(ctypes.c_long, PTR, *types)(ctypes.cast(o, ctypes.POINTER(ctypes.POINTER(PTR)))[0][i])(o, *args)
    if r < 0: raise OSError(f"{r & 0xffffffff:08x}")


def _out(o, i, *args, types=(), kind=PTR):
    """The same, for a method whose last argument is where the answer goes"""
    v = kind(); _call(o, i, *args, ctypes.byref(v), types=(*types, ctypes.POINTER(kind))); return v


def _all():
    found = []
    u.EnumWindows(ENUM(lambda h, _: found.append(h) or True), 0)
    return found


def _place():
    """(parent, the window that ours goes under, the window that goes under ours) or None while Explorer is not ready"""
    prog = u.FindWindowW("Progman", None)
    if not prog:
        return None
    raised = bool(u.GetWindowLongPtrW(prog, GWL_EXSTYLE) & EX_NOREDIRECTIONBITMAP)            # 24H2 and later
    for w, l in ((0xD, 1), (0, 0)):
        answer = ctypes.c_size_t()
        u.SendMessageTimeoutW(prog, 0x052C, w, l, SMTO_ABORTIFHUNG, 1000, ctypes.byref(answer))
        if raised:
            icons = u.FindWindowExW(prog, None, "SHELLDLL_DefView", None)
            if icons:
                return prog, icons, u.FindWindowExW(prog, None, "WorkerW", None)
        else:
            for h in _all():                                                                  # the WorkerW wanted comes right after the window that holds the icons
                if u.FindWindowExW(h, None, "SHELLDLL_DefView", None):
                    work = u.FindWindowExW(None, h, "WorkerW", None)
                    if work:
                        return work, None, None
    return None


def behind(hwnd, rect):
    """Put the window behind the icons, over rect = (x, y, width, height) in real pixels. Can be called again at any time. False: not possible just now."""
    p = _place()
    if not p:
        return False
    parent, icons, picture = p
    if u.GetAncestor(hwnd, GA_PARENT) != parent:
        u.SetWindowLongPtrW(hwnd, GWL_STYLE, (u.GetWindowLongPtrW(hwnd, GWL_STYLE) & ~WS_POPUP) | WS_CHILD)
        if icons:                                                                             # layered first, or it stays black
            u.SetWindowLongPtrW(hwnd, GWL_EXSTYLE, u.GetWindowLongPtrW(hwnd, GWL_EXSTYLE) | EX_LAYERED)
            u.SetLayeredWindowAttributes(hwnd, 0, 255, LWA_ALPHA)
        u.SetParent(hwnd, parent)
        if u.GetAncestor(hwnd, GA_PARENT) != parent:
            print("SetParent failed:", ctypes.get_last_error(), file=sys.stderr)
            return False
    at = W.POINT(rect[0], rect[1])
    u.MapWindowPoints(None, parent, ctypes.byref(at), 1)                                      # the parent begins at the screen farthest up and to the left
    u.SetWindowPos(hwnd, icons, at.x, at.y, rect[2], rect[3], NOACTIVATE | (0 if icons else NOZORDER))
    if picture:
        u.SetWindowPos(picture, HWND_BOTTOM, 0, 0, 0, 0, NOMOVE | NOSIZE | NOACTIVATE)          # under all of ours, not under this one: with two screens it would cover the other (seen 2026-12-25)
    return True


def in_order(hwnd):
    """False when Windows has laid the ordinary picture over ours, or ours over the icons (it may when a new picture is chosen): behind() then puts it right"""
    if _class(u.GetAncestor(hwnd, GA_PARENT)) != "Progman":
        return True                                                                           # up to 23H2 ours lies alone in its WorkerW
    over, h = set(), u.GetWindow(hwnd, GW_HWNDPREV)
    while h and len(over) < 99:
        over.add((_class(h), h)); h = u.GetWindow(h, GW_HWNDPREV)
    names = {c for c, _ in over}
    return "SHELLDLL_DefView" in names and "WorkerW" not in names


def alive(hwnd):
    """False when Explorer has restarted and taken the window with it, or has let it go"""
    return bool(u.IsWindow(hwnd)) and _class(u.GetAncestor(hwnd, GA_PARENT)) in ("Progman", "WorkerW")


def icons():
    """[(left, top, right, bottom)] in real pixels of the icons on the desktop; [] when they are hidden, or when Explorer does not answer. Asks Explorer through its own interface for it (IFolderView): about 10 ms, on a thread of its own"""
    ole, w, seen = ctypes.WinDLL("ole32"), PTR(), []

    class Variant(ctypes.Structure):
        _fields_ = [("kind", ctypes.c_ushort), ("free", ctypes.c_ushort*3), ("value", ctypes.c_longlong), ("more", ctypes.c_longlong)]

    def got(p):
        seen.append(p); return p
    ole.CoTaskMemFree.argtypes, ole.CoTaskMemFree.restype = (PTR,), None
    ole.CoInitializeEx(None, 0)
    try:
        if ole.CoCreateInstance(_iid("9BA05972-F6A8-11CF-A442-00A0C90A8F39"), None, 5, _iid("85CB6900-4D95-11CF-960C-0080C7F4EE85"), ctypes.byref(w)) < 0:      # ShellWindows
            return []
        got(w); desk, none, h = Variant(3), Variant(0), ctypes.c_long()
        d = got(_out(w, 15, ctypes.byref(desk), ctypes.byref(none), 8, ctypes.byref(h), 1, types=(PTR, PTR, ctypes.c_int, PTR, ctypes.c_int)))                  # FindWindowSW: the desktop
        s = got(_out(d, 0, _iid("6d5140c1-7436-11ce-8034-00aa006009fa"), types=(PTR,)))                                                                        # IServiceProvider
        b = got(_out(s, 3, _iid("4C96BE40-915C-11CF-99D3-00AA004AE837"), _iid("000214E2-0000-0000-C000-000000000046"), types=(PTR, PTR)))                       # IShellBrowser
        v = got(_out(b, 15)); lst = next((l for h in _all() for l in [u.FindWindowExW(u.FindWindowExW(h, None, "SHELLDLL_DefView", None) or None, None, "SysListView32", None)] if l and _class(u.GetAncestor(l, GA_PARENT)) == "SHELLDLL_DefView"), None)      # QueryActiveShellView
        if not lst or not u.IsWindowVisible(lst):
            return []
        f = got(_out(v, 0, _iid("cde725b0-ccc9-4519-917e-325d72fab4ce"), types=(PTR,))); size = _out(f, 12, kind=W.POINT); out = []                             # IFolderView, GetSpacing
        zero = W.POINT(); u.MapWindowPoints(lst, None, ctypes.byref(zero), 1)
        for i in range(min(_out(f, 7, 2, types=(W.UINT,), kind=ctypes.c_int).value, 1000)):
            item = _out(f, 6, i, types=(ctypes.c_int,)); at = _out(f, 11, item, types=(PTR,), kind=W.POINT); ole.CoTaskMemFree(item)
            x, y = at.x + zero.x, at.y + zero.y; out.append((x, y, x + size.x, y + size.y))
        return out
    except OSError:
        return []
    finally:
        for p in reversed(seen):
            if p: ctypes.WINFUNCTYPE(W.ULONG, PTR)(ctypes.cast(p, ctypes.POINTER(ctypes.POINTER(PTR)))[0][2])(p)                                                  # Release
        ole.CoUninitialize()


def free(all_, work, taken, scale):
    """Where the words in the picture may stand on one screen: how far in from the left, down from the top and up from the bottom, in the units of the window. all_, work: from screen(); taken: from icons().
    The clock stands farthest up to the left and the names farthest down to the left, and that is where Windows puts the icons and the taskbar"""
    e = max(.6, min((all_[2] - all_[0])/scale/1920, (all_[3] - all_[1])/scale/1080))*scale                       # as "enhet" in Rum.qml, in real pixels
    left, top, low = work[0] - all_[0], work[1] - all_[1], all_[3] - work[3]
    clock, names = (all_[1] + top, all_[1] + top + 380*e), (all_[3] - low - 150*e, all_[3] - low)
    here = [r for r in taken if r[0] < all_[2] and r[2] > all_[0] and r[1] < all_[3] and r[3] > all_[1]]
    hit = lambda x, y: any(r[0] < x + 520*e and r[2] > x + 40*e and r[1] < y[1] and r[3] > y[0] for r in here)
    ways = sorted({left, *(r[2] - all_[0] for r in here if left < r[2] - all_[0] < (all_[2] - all_[0])*.6)})
    x = next((s for s in ways if not hit(all_[0] + s, clock) and not hit(all_[0] + s, names)), None)
    if x is None: x = next((s for s in ways if not hit(all_[0] + s, clock)), left)                                # full of icons: then at least the clock, else as if there were none
    return {"v": x/scale, "u": top/scale, "n": low/scale}


def _class(hwnd):
    b = ctypes.create_unicode_buffer(64)
    return b.value if hwnd and u.GetClassNameW(hwnd, b, 64) else ""


def nobody_there():
    """locked, or the question about administrator rights is up: the desktop that shows is not ours"""
    d = u.OpenInputDesktop(0, False, 0x0100)
    if d:
        u.CloseDesktop(d)
    return not d


class _Info(ctypes.Structure):
    _fields_ = [("size", W.DWORD), ("all", W.RECT), ("work", W.RECT), ("flags", W.DWORD)]


def screen(x, y):
    """(all of it, without the taskbar) of the screen with this pixel, each (left, top, right, bottom) in real pixels. Qt's own sizes are divided by the scale and rounded: at 225 % one pixel wrong, and then nothing ever covers the screen"""
    i = _Info(); i.size = ctypes.sizeof(i); m = u.MonitorFromPoint(W.POINT(x, y), 0)
    if not m or not u.GetMonitorInfoW(m, ctypes.byref(i)):
        return None
    return tuple((r.left, r.top, r.right, r.bottom) for r in (i.all, i.work))


def screen_id(x, y):
    """A name for the screen with this pixel that is the same after a restart: the kind of screen and the plug it sits in. (Two alike may have the same serial number, and Qt numbers them as they come.) "" if Windows does not say"""
    class Named(ctypes.Structure):
        _fields_ = [*_Info._fields_, ("device", W.WCHAR*32)]

    class Device(ctypes.Structure):
        _fields_ = [("size", W.DWORD), ("name", W.WCHAR*32), ("text", W.WCHAR*128), ("flags", W.DWORD), ("id", W.WCHAR*128), ("key", W.WCHAR*128)]
    i, d = Named(), Device(); i.size, d.size = ctypes.sizeof(i), ctypes.sizeof(d); m = u.MonitorFromPoint(W.POINT(x, y), 0)
    return d.id if m and u.GetMonitorInfoW(m, ctypes.byref(i)) and u.EnumDisplayDevicesW(i.device, 0, ctypes.byref(d), 1) else ""


class _Power(ctypes.Structure):
    _fields_ = [("ac", W.BYTE), ("flag", W.BYTE), ("percent", W.BYTE), ("saver", W.BYTE), ("left", W.DWORD), ("full", W.DWORD)]


def full_screen():
    """The window in use fills a whole screen, over the taskbar too. Windows itself only tells of some of them: not of one on the second screen (seen 2026-12-25)"""
    h = u.GetForegroundWindow()
    if not h or _class(h) in SHELL or u.IsZoomed(h):                                          # maximised is not full screen, also where the taskbar hides itself
        return False
    pid = W.DWORD(); u.GetWindowThreadProcessId(h, ctypes.byref(pid))
    r, i = W.RECT(), _Info(); i.size = ctypes.sizeof(i); m = u.MonitorFromWindow(h, 0)
    if pid.value == os.getpid() or not m or not u.GetMonitorInfoW(m, ctypes.byref(i)) or dwm.DwmGetWindowAttribute(h, EXTENDED_FRAME_BOUNDS, ctypes.byref(r), ctypes.sizeof(r)):
        return False
    return r.left <= i.all.left and r.top <= i.all.top and r.right >= i.all.right and r.bottom >= i.all.bottom


def resting():
    """Why the picture should stand still though somebody may see it: "game" (a game, a film or a presentation in full screen on any screen: the graphics card is theirs), "battery" (Windows is saving battery), or "" """
    s = ctypes.c_int()
    if ctypes.WinDLL("shell32").SHQueryUserNotificationState(ctypes.byref(s)) == 0 and s.value in BUSY or full_screen():
        return "game"
    p = _Power()
    return "battery" if ctypes.WinDLL("kernel32").GetSystemPowerStatus(ctypes.byref(p)) and p.saver == SAVER else ""


_dark, _keep = False, []


def watch_screen():
    """Windows tells when the screens go off by themselves, without the computer being locked"""
    import uuid

    class Setting(ctypes.Structure):
        _fields_ = [("guid", ctypes.c_byte*16), ("length", W.DWORD), ("data", W.DWORD)]

    class Subscribe(ctypes.Structure):
        _fields_ = [("callback", ctypes.c_void_p), ("context", ctypes.c_void_p)]

    @ctypes.WINFUNCTYPE(W.ULONG, ctypes.c_void_p, W.ULONG, ctypes.c_void_p)
    def told(_, kind, setting):                                                               # on a thread of Windows' own: only a note is made
        global _dark
        if kind == 0x8013 and setting:                                                        # PBT_POWERSETTINGCHANGE; 0 off, 1 on, 2 dimmed
            _dark = ctypes.cast(setting, ctypes.POINTER(Setting))[0].data == 0
        return 0
    guid = (ctypes.c_byte*16).from_buffer_copy(uuid.UUID(SCREEN).bytes_le); s = Subscribe(ctypes.cast(told, ctypes.c_void_p), None); h = ctypes.c_void_p()
    r = ctypes.WinDLL("powrprof").PowerSettingRegisterNotification(ctypes.byref(guid), 2, ctypes.byref(s), ctypes.byref(h))
    _keep.extend((told, s, guid, h))
    return r == 0


def dark():
    return _dark


def graphics():
    """[(name, own memory in MB, True if Windows only imitates a graphics card in the processor)], in the order Direct3D chooses them: the first is the one that is used"""
    import uuid

    class Desc(ctypes.Structure):
        _fields_ = [("name", W.WCHAR*128), ("ids", W.UINT*4), ("own", ctypes.c_size_t), ("system", ctypes.c_size_t), ("shared", ctypes.c_size_t), ("luid", W.DWORD*2), ("flags", W.UINT)]

    def call(o, i, *types):
        return ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *types)(ctypes.cast(o, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0][i])
    f, iid, out = ctypes.c_void_p(), (ctypes.c_byte*16).from_buffer_copy(uuid.UUID("770aae78-f26f-4dba-a829-253c83d1b387").bytes_le), []
    try:
        if ctypes.WinDLL("dxgi").CreateDXGIFactory1(ctypes.byref(iid), ctypes.byref(f)):
            return out
    except (OSError, AttributeError):
        return out
    while True:
        a, d = ctypes.c_void_p(), Desc()
        if call(f, 12, W.UINT, ctypes.POINTER(ctypes.c_void_p))(f, len(out), ctypes.byref(a)):       # EnumAdapters1
            call(f, 2)(f)
            return out
        call(a, 10, ctypes.POINTER(Desc))(a, ctypes.byref(d)); call(a, 2)(a)                       # GetDesc1, Release
        out.append((d.name, d.own >> 20, bool(d.flags & 2) or d.ids[0] == 0x1414))


def level():
    """What the graphics card can do, as Direct3D counts it: 0xb000 is 11.0, which the shaders are made for. 0: no answer"""
    asked_, got = (W.UINT*5)(0xb100, 0xb000, 0xa100, 0xa000, 0x9300), W.UINT(0)
    try: r = ctypes.WinDLL("d3d11").D3D11CreateDevice(None, 1, None, 0, asked_, 5, 7, None, ctypes.byref(got), None)
    except (OSError, AttributeError): return 0
    return got.value if r >= 0 else 0


def unfit():
    """Why this computer cannot draw the wallpaper, or "" """
    if all(soft for _, _, soft in graphics() or [("", 0, False)]): return "only an imitated graphics card"      # a virtual or remote computer: Windows would draw all of it in the processor
    l = level()
    return f"the graphics card only knows Direct3D {l >> 12}.{l >> 8 & 15}" if 0 < l < 0xb000 else ""


def load(seconds=3, pid=None):
    """How much of the graphics card this program (or another one) has used during these seconds, in per cent, as the Task Manager counts it. None: Windows does not say. Waits, so not on the thread that draws"""
    import time

    class Value(ctypes.Structure):
        _fields_ = [("status", W.DWORD), ("number", ctypes.c_double)]

    class Item(ctypes.Structure):
        _fields_ = [("name", ctypes.c_wchar_p), ("value", Value)]
    try: p = ctypes.WinDLL("pdh")
    except OSError: return None
    q, c = PTR(), PTR()
    if p.PdhOpenQueryW(None, 0, ctypes.byref(q)): return None
    try:
        if p.PdhAddEnglishCounterW(q, f"\\GPU Engine(pid_{pid or os.getpid()}_*)\\Utilization Percentage", 0, ctypes.byref(c)): return None
        p.PdhCollectQueryData(q); time.sleep(seconds)
        if p.PdhCollectQueryData(q): return None
        size, n = W.DWORD(0), W.DWORD(0); p.PdhGetFormattedCounterArrayW(c, 0x200, ctypes.byref(size), ctypes.byref(n), None); b = ctypes.create_string_buffer(max(1, size.value))
        if p.PdhGetFormattedCounterArrayW(c, 0x200, ctypes.byref(size), ctypes.byref(n), b): return None
        return sum(i.value.number for i in ctypes.cast(b, ctypes.POINTER(Item*n.value))[0])
    finally: p.PdhCloseQuery(q)


_events = {}


def _kernel():
    k = ctypes.WinDLL("kernel32", use_last_error=True); k.CreateEventW.restype = k.OpenEventW.restype = W.HANDLE; k.CreateEventW.argtypes = (ctypes.c_void_p, W.BOOL, W.BOOL, W.LPCWSTR); k.OpenEventW.argtypes = (W.DWORD, W.BOOL, W.LPCWSTR)
    k.SetEvent.argtypes = k.CloseHandle.argtypes = (W.HANDLE,); k.WaitForSingleObject.argtypes = (W.HANDLE, W.DWORD); return k


def ask(word):
    """Asks the program that runs already for "menu" or "quit". False: none runs"""
    k = _kernel(); h = k.OpenEventW(2, False, f"Local\\{NAME} {word}")
    if not h:
        return False
    u.AllowSetForegroundWindow(W.DWORD(-1))                                                    # the one that was just started may come to the front, and gives that to the one that runs: else its menu would open behind
    k.SetEvent(h); k.CloseHandle(h)
    return True


def first():
    """True for the first program of the user. A second one only asks the first to open its menu: whoever starts it from the Start menu wants to see something"""
    if ask("menu"):
        return False
    k = _kernel()
    for word in ("quit", "menu"):
        ctypes.set_last_error(0); _events[word] = k.CreateEventW(None, False, False, f"Local\\{NAME} {word}")
        if ctypes.get_last_error() == 183:                         # started twice in the same moment: the other one was first by a hair
            _events.clear(); ask("menu"); return False
    return True


def asked():
    """"menu" or "quit", once for each time somebody asked; else "" """
    return next((w for w, h in _events.items() if h and _kernel().WaitForSingleObject(h, 0) == 0), "")


def _same_program():
    """Handles to the other processes that run from the same .exe as this one, to wait for"""
    k = _kernel(); k.OpenProcess.restype = W.HANDLE; k.OpenProcess.argtypes = (W.DWORD, W.BOOL, W.DWORD); k.QueryFullProcessImageNameW.argtypes = (W.HANDLE, W.DWORD, W.LPWSTR, ctypes.POINTER(W.DWORD))
    pids, got, out, mine = (W.DWORD*8192)(), W.DWORD(), [], None
    def exe(h):
        name, n = ctypes.create_unicode_buffer(1024), W.DWORD(1024); return name.value.lower() if k.QueryFullProcessImageNameW(h, 0, name, ctypes.byref(n)) else None
    mine = exe(W.HANDLE(-1)); k.K32EnumProcesses(pids, ctypes.sizeof(pids), ctypes.byref(got))
    for pid in pids[:got.value//4]:
        h = pid not in (0, os.getpid()) and k.OpenProcess(0x101000, False, pid)              # SYNCHRONIZE and QUERY_LIMITED_INFORMATION
        if h: out.append(h) if mine and exe(h) == mine else k.CloseHandle(h)
    return out


def quit_other(seconds=10):
    """Asks the program that runs to quit and waits until it is gone: before it is replaced or removed"""
    import time
    end = time.monotonic() + seconds; running = _same_program()
    if not ask("quit"):
        return True
    while time.monotonic() < end:
        time.sleep(.1); k = _kernel(); h = k.OpenEventW(2, False, f"Local\\{NAME} menu")
        if not h:                                                  # it is on its way out, but holds its files until the process itself is gone
            for p in running: k.WaitForSingleObject(p, max(0, int((end - time.monotonic())*1000)))
            return True
        k.CloseHandle(h)
    return False


def name_us():
    """Messages and the taskbar then say Living wallpaper, not Python (the Start menu's shortcut has the same id: setup.iss)"""
    if not packaged(): ctypes.WinDLL("shell32").SetCurrentProcessExplicitAppUserModelID(ctypes.c_wchar_p("LivingWallpaper"))


def sharp():
    """Real pixels on every screen, the way the desktop itself has it (per monitor, version 2). pythonw.exe asks for the older kind in its file, so it is set for the thread that makes the windows. Not in Windows 10 before 1703"""
    try: u.SetThreadDpiAwarenessContext.restype = PTR; return bool(u.SetThreadDpiAwarenessContext(PTR(-4)))
    except AttributeError: return False


def covering():
    """[(left, top, right, bottom)] in real pixels of the windows that hide what is behind them. Those one can see through or click through do not count: rather draw for nothing than stand still in sight"""
    out, me = [], os.getpid()
    for h in _all():
        if not u.IsWindowVisible(h) or u.IsIconic(h):
            continue
        hidden = W.DWORD()                                                                    # on another virtual desktop, or an app that sleeps
        if dwm.DwmGetWindowAttribute(h, CLOAKED, ctypes.byref(hidden), 4) == 0 and hidden.value:
            continue
        ex = u.GetWindowLongPtrW(h, GWL_EXSTYLE)
        if ex & EX_TRANSPARENT:
            continue
        if ex & EX_LAYERED:
            key, alpha, how = W.COLORREF(), W.BYTE(), W.DWORD()
            if not u.GetLayeredWindowAttributes(h, ctypes.byref(key), ctypes.byref(alpha), ctypes.byref(how)) or how.value != LWA_ALPHA or alpha.value != 255:
                continue
        pid = W.DWORD()
        u.GetWindowThreadProcessId(h, ctypes.byref(pid))
        if pid.value == me or _class(h) in SHELL:
            continue
        r = W.RECT()
        if dwm.DwmGetWindowAttribute(h, EXTENDED_FRAME_BOUNDS, ctypes.byref(r), ctypes.sizeof(r)) == 0 and r.right > r.left and r.bottom > r.top:
            out.append((r.left, r.top, r.right, r.bottom))
    return out


RUN = r"Software\Microsoft\Windows\CurrentVersion\Run"


def _command():
    exe = os.path.abspath(sys.argv[0])
    if exe.lower().endswith(".exe"):                                                          # the installed program
        return f'"{exe}"'
    pyw = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
    return f'"{pyw if os.path.exists(pyw) else sys.executable}" "{exe}"'


def packaged():
    """True when the program came from the Microsoft Store: then it has a name in Windows already, and the Run key is only its own copy"""
    n = W.UINT(0)
    return ctypes.WinDLL("kernel32").GetCurrentPackageFullName(ctypes.byref(n), None) != 15700


def data_folder():
    """Where choices and the last weather are kept. From the Store: the folder Windows gives the app, which goes away with it"""
    base = os.environ["LOCALAPPDATA"]
    if not packaged(): return os.path.join(base, "living-wallpaper")
    n = W.UINT(200); b = ctypes.create_unicode_buffer(n.value)
    return os.path.join(base, "Packages", b.value, "LocalState") if ctypes.WinDLL("kernel32").GetCurrentPackageFamilyName(ctypes.byref(n), b) == 0 else os.path.join(base, "living-wallpaper")


def load_beside(folder, pattern):
    """A program from the Store does not look for libraries in PATH, where PySide6 puts its folder: a part of QML that asks for Qt6QmlCore.dll does not find it. They are loaded beforehand, by their full names"""
    if packaged():
        import glob
        for f in glob.glob(os.path.join(folder, pattern)): ctypes.WinDLL(f)


def _startup_task(want=None):
    """Start with Windows for a program from the Store: the StartupTask "start" of its manifest (Windows.ApplicationModel.StartupTask). want: None only looks, else True or False. Gives True when it is on"""
    import time
    P, iid, call, out = PTR, _iid, _call, _out; c = ctypes.WinDLL("combase"); c.WindowsCreateString.argtypes = (W.LPCWSTR, W.UINT, ctypes.POINTER(P)); c.RoGetActivationFactory.argtypes = (P, P, ctypes.POINTER(P))

    def text(s):
        h = P(); c.WindowsCreateString(s, len(s), ctypes.byref(h)); return h

    def done(op, kind=P):                                          # waits for an IAsyncOperation, at most two seconds
        info, end = out(op, 0, iid("00000036-0000-0000-c000-000000000046"), types=(P,)), time.monotonic() + 2
        while (st := out(info, 7, kind=ctypes.c_int).value) == 0 and time.monotonic() < end: time.sleep(.01)
        if st != 1: raise OSError(f"startup task: status {st}")
        return out(op, 8, kind=kind)
    c.RoInitialize(0); f = P()
    if (r := c.RoGetActivationFactory(text("Windows.ApplicationModel.StartupTask"), iid("ee5b60bd-a148-41a7-b26e-e8b88a1e62f8"), ctypes.byref(f))) < 0: raise OSError(f"startup task: {r & 0xffffffff:08x}")
    task = done(out(f, 7, text("start"), types=(P,)))
    if want is True: done(out(task, 6), ctypes.c_int)              # changes nothing if the user has switched it off in Settings
    if want is False: call(task, 7)
    return out(task, 8, kind=ctypes.c_int).value in (2, 4)


def autostart():
    if packaged():
        try:
            return _startup_task()
        except OSError:
            return False
    import winreg
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN) as k:
            return bool(winreg.QueryValueEx(k, NAME)[0])
    except OSError:
        return False


def set_autostart(on):
    if packaged():
        import os
        try:
            if _startup_task(bool(on)) == bool(on): return
        except OSError:
            pass
        os.startfile("ms-settings:startupapps")                    # switched off there once: only the user can switch it on again, there
        return
    import winreg
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, RUN) as k:
        if on:
            winreg.SetValueEx(k, NAME, 0, winreg.REG_SZ, _command())
        else:
            try:
                winreg.DeleteValue(k, NAME)
            except FileNotFoundError:
                pass
