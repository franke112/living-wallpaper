"""The clock and the words over a sky of every brightness, drawn by Direct3D 11 in the processor (WARP), nothing is seen: can they be read, do they keep their colour while the sky wavers, and are they quick when it changes? windows/.venv/Scripts/python tests/windows-ink.py [PICTURE.png]"""
import os, sys, time
from pathlib import Path
root = Path(__file__).resolve().parent.parent
os.environ.update(QT_ENABLE_HIGHDPI_SCALING="0", QSG_RHI_BACKEND="d3d11", QSG_RHI_PREFER_SOFTWARE_RENDERER="1")
from PySide6.QtCore import Qt, QUrl
from PySide6.QtGui import QFontDatabase, QImage, QPainter
from PySide6.QtQml import QQmlComponent
from PySide6.QtWidgets import QApplication
from PySide6.QtQuickWidgets import QQuickWidget
QML = b'''import QtQuick
import "../paket/contents/ui/gemensamt"
Item { id: vy; width: 900; height: 506
    property real enhet: 1.4; property real tid: 0; property real dag: 0; property real sekund: 0; property double minut: 29690000; property string typsnitt: "Adwaita Sans"; property var ort: ({namn: "Kristianstad"}); property real g: .5
    property var lab: ({vader: {temp: -3.4, text: "Halvklart", vind: 4, byar: 9, fran: 200, vatten: null, timmar: [{h: "12", temp: 3}, {h: "15", temp: 2}]}, himmel: {upp: "08:31", ner: "15:39", mane: "Fullm\\u00e5ne i morgon"}})
    signal bild(real dt)
    function slag(n) { bild(.25); }
    Rectangle { id: sky; anchors.fill: parent; color: Qt.rgba(vy.g, vy.g, vy.g, 1) }
    ShaderEffectSource { id: pic; sourceItem: sky; visible: false; live: true }
    Vader { vy: vy; plain: true; behind: pic }
}'''
wrong, said = [], []
app = QApplication([]); [QFontDatabase.addApplicationFont(str(f)) for f in (root/"windows/font").glob("*.ttf")]
w = QQuickWidget(); w.resize(900, 506); w.setAttribute(Qt.WA_DontShowOnScreen); c = QQmlComponent(w.engine()); c.setData(QML, QUrl.fromLocalFile(str(root/"tests/ink.qml"))); o = c.create()
if not o: sys.exit(c.errorString())
w.setContent(QUrl(), c, o); w.show()


def beat(n):
    for _ in range(n): o.metaObject().invokeMethod(o, "slag", Qt.DirectConnection, __import__("PySide6.QtCore").QtCore.Q_ARG("QVariant", 1)); w.grabFramebuffer(); app.processEvents()
    return w.grabFramebuffer().convertToFormat(QImage.Format_Grayscale8)


lin = lambda v: ((v/255 + .055)/1.055)**2.4 if v > 10 else v/3294.6
def contrast(a, b): a, b = sorted((lin(a), lin(b))); return (b + .05)/(a + .05)
def look(img, box):                                          # the sky, the ink and the most of the edge in a part of the picture
    x0, y0, x1, y1 = box; px = [img.constScanLine(y)[x] for y in range(y0, y1) for x in range(x0, x1)]; bg = img.constScanLine(500)[890]; lo, hi = min(px), max(px); dark = bg - lo > hi - bg
    return bg, (lo if dark else hi), (hi if dark else lo), dark
BIG, SMALL = (60, 40, 420, 170), (70, 336, 400, 358)         # the clock, and the faintest line: the sun and the moon
if not beat(4).pixelColor(890, 500).isValid(): sys.exit("nothing is drawn")
strip = QImage(900*3, 506*3, QImage.Format_RGB32); q = QPainter(strip); table = []
def go(values, name):
    inks = []
    for g in values:
        o.setProperty("g", g); img = beat(12); bg, ink, edge, dark = look(img, BIG); _, sink, sedge, _ = look(img, SMALL); inks.append(dark); near = max(contrast(ink, bg), contrast(ink, edge)); small = max(contrast(sink, bg), contrast(sink, sedge)); table.append((name, round(g, 2), "dark" if dark else "light", round(contrast(ink, bg), 1), round(near, 1), round(small, 1)))
        if near < 4.5 or contrast(ink, bg) < 2.7 or small < 3: wrong.append(f"{name}, sky {g:.2f}: the clock {contrast(ink, bg):.1f}, with its edge {near:.1f}, the last line {small:.1f}")
    return inks
up = [k/100 for k in range(20, 91, 5)]; a = go(up, "brighter"); b = go(up[::-1], "darker")
for l in (a, b):
    if sum(x != y for x, y in zip(l, l[1:])) != 1: wrong.append(f"the ink changes more than once: {l}")
before = go([.62], "bright")[0]; stays = go([.52, .57, .51, .58, .53], "wavering"); wrong += ["a sky that wavers changes the ink"]*(not all(x == before for x in stays))
o.setProperty("g", .85); beat(12); o.setProperty("g", .2); n = next((n for n in range(1, 20) if not look(beat(1), BIG)[3]), 99); wrong += [f"slow: {n/4} s"]*(n > 6)
for k, g in enumerate((.2, .4, .5, .54, .58, .62, .7, .8, .9)): o.setProperty("g", g); beat(12); q.drawImage((k % 3)*900, (k//3)*506, w.grabFramebuffer())
q.end(); [strip.save(sys.argv[1]) for _ in sys.argv[1:2]]
for t in table[:len(up)*2]: print("%-9s sky %.2f  %-5s ink, against the sky %4.1f, with its edge %4.1f, the last line %4.1f" % t)
print(f"the ink changes within {n/4} s"); print("\n".join("WRONG " + x for x in wrong) or "PASS windows-ink", flush=True); os._exit(bool(wrong))
