"""The poster of the Store listing (9:16 Poster art, 1440x2160): the cabin under northern lights, cut from a 3840x2160 picture, with the name in the sky. python windows/package/poster.py PICTURE.png -> windows/build/store-listing/poster-1440x2160.png"""
import os, sys
from pathlib import Path
os.environ["QT_QPA_PLATFORM"] = "offscreen"
from PySide6.QtCore import QPointF, Qt
from PySide6.QtGui import QColor, QFont, QFontDatabase, QFontMetricsF, QGuiApplication, QImage, QPainter, QPainterPath, QPen
app = QGuiApplication([]); fam = QFontDatabase.applicationFontFamilies(QFontDatabase.addApplicationFont("C:/Windows/Fonts/seguisb.ttf"))[0]
im = QImage(sys.argv[1]); assert (im.width(), im.height()) == (3840, 2160), "needs a picture of 3840x2160"
im = im.copy(2400, 0, 1440, 2160).convertToFormat(QImage.Format_RGB32); p = QPainter(im); p.setRenderHint(QPainter.Antialiasing)
p.setCompositionMode(QPainter.CompositionMode_ColorDodge); p.fillRect(im.rect(), QColor(60, 60, 60)); p.setCompositionMode(QPainter.CompositionMode_SourceOver)      # seen small: a little more light
f = QFont(fam); f.setPixelSize(236)
for y, s in ((420, "Living"), (680, "Wallpaper")):
    path = QPainterPath(); path.addText(QPointF((1440 - QFontMetricsF(f).horizontalAdvance(s))/2, y), f, s)
    for w, a in ((44, 18), (30, 26), (16, 45), (7, 80)): p.strokePath(path, QPen(QColor(0, 0, 0, a), w, Qt.SolidLine, Qt.RoundCap, Qt.RoundJoin))
    p.fillPath(path, QColor("white"))
p.end(); out = Path(__file__).resolve().parent.parent / "build/store-listing/poster-1440x2160.png"; print(out if im.save(str(out)) else "FAILED")
