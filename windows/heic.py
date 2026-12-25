"""iPhone pictures (HEIC) for the wallpaper, read by Windows itself (WIC), since Qt cannot. Windows 11 has what it takes; where the extension is missing the menu says so (egna.py).
QML asks for image://heic/<the path as hexadecimal digits>, on the thread that reads pictures."""
import ctypes, sys, uuid
from ctypes import wintypes as W
from PySide6.QtCore import QSize, Qt
from PySide6.QtGui import QColorSpace, QImage, QTransform
from PySide6.QtQuick import QQuickImageProvider

KINDS = (".heic", ".heif")
missing = False                                           # Windows has said that it lacks the extension
P = ctypes.c_void_p
guid = lambda s: (ctypes.c_byte*16).from_buffer_copy(uuid.UUID(s).bytes_le)
FACTORY, IFACTORY, BGR = guid("cacaf262-9370-4615-a13b-9f5539da4c0a"), guid("ec5ec8a9-c395-4314-9c77-54d7a935ff70"), guid("6fddc324-4e03-4bfe-b185-3d77768dc90e")
LACKING = (0x88982F50, 0x88982F8B, 0x88982F07, 0xC00D5212, 0xC00D36B4, 0x80040154)      # no component for this kind of picture, or none for the film format (HEVC) that is inside it


class Prop(ctypes.Structure): _fields_ = [("vt", W.USHORT), ("pad", W.USHORT*3), ("val", ctypes.c_ulonglong), ("more", ctypes.c_ulonglong)]


def url(path): return "image://heic/" + path.encode("utf-8", "surrogatepass").hex()
def path(url): return bytes.fromhex(url.rsplit("/", 1)[1]).decode("utf-8", "surrogatepass")


def whole(file):                                          # it looks like a HEIC picture, so if Windows does not know what it is, it is Windows that lacks something
    try:
        with open(file, "rb") as f: head = f.read(64)
        return head[4:8] == b"ftyp" and any(k in head for k in (b"heic", b"heix", b"mif1", b"heim", b"heis"))
    except OSError: return False


def call(o, i, *args, types=()):                          # method number i of a COM object
    return ctypes.WINFUNCTYPE(ctypes.HRESULT, P, *types)(ctypes.cast(o, ctypes.POINTER(ctypes.POINTER(P)))[0][i])(o, *args)


def read(file, wish=QSize()):
    """The picture the right way up, no larger than the wish (a side of it that is not wished for follows the other); OSError if it cannot be read"""
    ole = ctypes.WinDLL("ole32"); mine = ole.CoInitializeEx(None, 0) >= 0; held = []; ref = ctypes.byref; PP = ctypes.POINTER(P)

    def make(o, i, *args, types=()): new = P(); call(o, i, *args, ref(new), types=(*types, PP)); held.append(new); return new
    try:
        f = P(); hr = ole.CoCreateInstance(FACTORY, None, 1, IFACTORY, ref(f))
        if hr: raise OSError(None, "no imaging in Windows", None, hr)
        held.append(f); dec = make(f, 3, file, None, 0x80000000, 0, types=(W.LPCWSTR, P, W.DWORD, ctypes.c_int)); frame = make(dec, 13, 0, types=(W.UINT,))
        turn, prop = 1, Prop()
        try:                                              # how the telephone was held
            q = make(frame, 8); call(q, 5, "System.Photo.Orientation", ref(prop), types=(W.LPCWSTR, P)); turn = prop.val & 0xffff if prop.vt == 18 else 1
        except OSError: pass
        w, h = W.UINT(), W.UINT(); call(frame, 3, ref(w), ref(h), types=(P, P)); w, h = w.value, h.value; want = wish if turn < 5 else wish.transposed(); k = min([1.0] + [a/b for a, b in ((want.width(), w), (want.height(), h)) if a > 0])
        conv = make(f, 10); call(conv, 8, frame, BGR, 0, None, 0.0, 0, types=(P, P, ctypes.c_int, P, ctypes.c_double, ctypes.c_int)); src = conv
        if k < 1: w, h = max(1, round(w*k)), max(1, round(h*k)); src = make(f, 11); call(src, 8, conv, w, h, 3, types=(P, W.UINT, W.UINT, ctypes.c_int))
        buf = bytearray(w*h*4); call(src, 7, None, w*4, len(buf), (ctypes.c_char*len(buf)).from_buffer(buf), types=(P, W.UINT, W.UINT, P)); img = QImage(buf, w, h, w*4, QImage.Format_RGB32).copy()
        try:                                              # the colours of the telephone (Display P3) as those of the screen
            c = make(f, 15); n = W.UINT(); call(frame, 9, 1, ref(c), ref(n), types=(W.UINT, PP, P)); call(c, 7, 0, None, ref(n), types=(W.UINT, P, P)); icc = (ctypes.c_char*n.value)(); call(c, 7, n, icc, ref(n), types=(W.UINT, P, P))
            space = QColorSpace.fromIccProfile(bytes(icc))
            if space.isValid() and space != QColorSpace(QColorSpace.SRgb): img.setColorSpace(space); img.convertToColorSpace(QColorSpace(QColorSpace.SRgb))
        except OSError: pass
        if turn in (2, 4, 5, 7): img = img.flipped(Qt.Horizontal if turn in (2, 5, 7) else Qt.Vertical)
        return img.transformed(QTransform().rotate({3: 180, 5: 270, 6: 90, 7: 90, 8: 270}[turn])) if turn in (3, 5, 6, 7, 8) else img
    finally:
        for o in reversed(held):
            if o: ctypes.WINFUNCTYPE(W.ULONG, P)(ctypes.cast(o, ctypes.POINTER(ctypes.POINTER(P)))[0][2])(o)
        if mine: ole.CoUninitialize()


class Provider(QQuickImageProvider):
    def __init__(self): super().__init__(QQuickImageProvider.Image)

    def requestImage(self, id, size, wish):
        global missing
        file = path("/" + id)
        try: img = read(file, wish)
        except Exception as e:                            # the picture is passed over (egna.py, dalig)
            code = (getattr(e, "winerror", None) or 0) & 0xffffffff; missing = missing or code in LACKING and whole(file); print(f"a HEIC picture cannot be read: {type(e).__name__} {code:#x}", file=sys.stderr); return QImage()
        size.setWidth(img.width()); size.setHeight(img.height()); return img
