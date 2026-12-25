#!/usr/bin/env python3
"""The icon of the program: a planet with a ring rises over the sea (the harbour and space in one picture). Drawn here, no photo and nobody else's building in it.

  windows/.venv/Scripts/python windows/icon/draw.py      writes windows/ui/icon/*.png (the icon by the clock), docs/pictures/icon.png (512) and windows/icon/living-wallpaper.ico

Up to 32 pixels it is a drawing of its own: fewer parts, thicker lines, edges on whole pixels. one(size) gives a picture of any size; windows/package/store.py takes its pictures from here.
"""
import struct, sys
from pathlib import Path
from PySide6.QtCore import QBuffer, QByteArray, QIODevice, QPointF, QRectF, Qt
from PySide6.QtGui import QBrush, QColor, QImage, QLinearGradient, QPainter, QPainterPath, QPen, QRadialGradient

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent


def fade(a, b, *stops):
    g = QLinearGradient(QPointF(*a), QPointF(*b))
    for at, c in stops: g.setColorAt(at, QColor(c))
    return QBrush(g)


def ring(p, box, colour, width, front):                            # half of an ellipse: the part behind the planet or the part in front of it
    p.setPen(QPen(colour, width, Qt.SolidLine, Qt.FlatCap)); p.setBrush(Qt.NoBrush); p.drawArc(box, *((179*16, 182*16) if front else (0, 180*16)))


def large(p, plate):                                               # drawn on 256 x 256
    p.fillRect(QRectF(0, 0, 256, 176), fade((0, 0), (0, 176), (0, "#0a1738"), (.5, "#2c3d80"), (.82, "#a85a86"), (1, "#f59a6c")))
    p.setPen(Qt.NoPen)
    for x, y, r, a in ((52, 50, 3.2, 1), (96, 30, 2, .8), (34, 104, 2, .7), (168, 28, 1.9, .7), (222, 44, 2.4, .85)): p.setBrush(QColor.fromRgbF(1, 1, 1, a)); p.drawEllipse(QPointF(x, y), r, r)
    above = QPainterPath(); above.addRect(0, 0, 256, 176); p.save(); p.setClipPath(plate.intersected(above))
    glow = QRadialGradient(QPointF(128, 122), 118); glow.setColorAt(.4, QColor(255, 196, 120, 110)); glow.setColorAt(1, QColor(255, 196, 120, 0)); p.setBrush(glow); p.drawEllipse(QPointF(128, 122), 118, 118)
    p.translate(128, 120); p.rotate(-18); box, white = QRectF(-106, -27, 212, 54), fade((-106, 0), (106, 0), (0, "#ffdfae"), (.6, "#ffffff"), (1, "#fff6e6"))
    ring(p, box, fade((-106, 0), (106, 0), (0, "#ffdfae"), (.12, "#b0ffe6c4"), (.88, "#b0ffffff"), (1, "#fff6e6")), 12, False)
    p.setPen(Qt.NoPen); p.setBrush(fade((-38, -50), (40, 52), (0, "#fff4d6"), (.45, "#ffcb77"), (1, "#ee7a3a"))); p.drawEllipse(QPointF(0, 0), 61, 61)
    ball = QPainterPath(); ball.addEllipse(QPointF(0, 0), 61, 61); p.save(); p.setClipPath(ball, Qt.IntersectClip)
    ring(p, box.translated(0, -28), QColor(255, 255, 255, 60), 9, True); ring(p, box.translated(0, -11), QColor(120, 50, 40, 75), 11, True); p.restore()
    ring(p, box, white, 12, True); p.restore()
    p.fillRect(QRectF(0, 176, 256, 80), fade((0, 176), (0, 256), (0, "#1f78a6"), (1, "#062043"))); p.fillRect(QRectF(0, 176, 256, 2), QColor(255, 220, 170, 190))
    for x, y, w, a in ((82, 191, 92, .95), (102, 207, 66, .8), (90, 223, 50, .6), (120, 238, 34, .42)): p.setPen(QPen(QColor.fromRgbF(1, .82, .54, a), 7.5, Qt.SolidLine, Qt.RoundCap)); p.drawLine(QPointF(x, y), QPointF(x + w, y))


def small(p, plate, s):                                            # drawn in the pixels themselves: s x s, 16 to 32
    k = s/32; sea = round(22*k); above = QPainterPath(); above.addRect(0, 0, s, sea)
    p.fillRect(QRectF(0, 0, s, sea), fade((0, 0), (0, sea), (0, "#14275a"), (.55, "#4b4a8c"), (1, "#e0806c"))); p.save(); p.setClipPath(plate.intersected(above))
    p.translate(16*k, 14.2*k); p.rotate(-18); p.setPen(Qt.NoPen); p.setBrush(QColor("#ffc562")); p.drawEllipse(QPointF(0, 0), 8.6*k, 8.6*k)
    box = QRectF(-14*k, -3.8*k, 28*k, 7.6*k); ball = QPainterPath(); ball.addEllipse(QPointF(0, 0), 8.6*k, 8.6*k); p.save(); p.setClipPath(ball, Qt.IntersectClip); ring(p, box.translated(0, -2.2*k), QColor(140, 60, 40, 110), 1.6*k, True) if s >= 24 else None; p.restore(); ring(p, box, QColor("white"), max(1.7, 2.5*k), True); p.restore()
    p.fillRect(QRectF(0, sea, s, s - sea), fade((0, sea), (0, s), (0, "#1c6f9f"), (1, "#0b3360"))); t = max(1, round(1.7*k)); w = round(12*k/2)*2; p.fillRect(QRectF((s - w)/2, sea + round(3*k), w, t), QColor("#ffd08a"))
    if s >= 24: p.fillRect(QRectF((s - w)/2 + 2, sea + round(3*k) + 2*t, w - 4, t), QColor(255, 208, 138, 130))


def one(s, share=1., corner=.22):
    """share: how much of the square it takes; corner: how round, 0 = a full square (the Store puts its own shape on that)"""
    i = QImage(s, s, QImage.Format_ARGB32_Premultiplied); i.fill(Qt.transparent); d = round(s*share); p = QPainter(i); p.setRenderHint(QPainter.Antialiasing); p.translate((s - d)//2, (s - d)//2)
    n = d if d <= 32 else 256; p.scale(d/n, d/n); plate = QPainterPath(); plate.addRoundedRect(QRectF(0, 0, n, n), n*corner, n*corner); p.setClipPath(plate); small(p, plate, d) if d <= 32 else large(p, plate); p.end(); return i


def ico(to):
    pics = []
    for s in (16, 20, 24, 32, 40, 48, 64, 128, 256): d = QByteArray(); f = QBuffer(d); f.open(QIODevice.WriteOnly); one(s).save(f, "PNG"); pics.append((s, bytes(d)))
    at, head, body = 6 + 16*len(pics), struct.pack("<3H", 0, 1, len(pics)), b""
    for s, d in pics: head += struct.pack("<4B2H2I", s % 256, s % 256, 0, 0, 1, 32, len(d), at + len(body)); body += d
    Path(to).write_bytes(head + body)


if __name__ == "__main__":
    from PySide6.QtGui import QGuiApplication
    app = QGuiApplication([sys.argv[0], "-platform", "offscreen"]); to = ROOT / "windows/ui/icon"; to.mkdir(exist_ok=True)
    for s in (16, 20, 24, 32, 40, 48, 64): one(s).save(str(to / f"{s}.png"))
    one(512).save(str(ROOT / "docs/pictures/icon.png")); ico(HERE / "living-wallpaper.ico"); print("drawn")
