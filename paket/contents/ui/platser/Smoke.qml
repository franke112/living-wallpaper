import QtQuick
import "../hamnen/light.js" as J
// Smoke from the cabin's chimney (smoke.frag), over the finished picture: thin on a cold day, a little more in the evening, bent by the wind. place.smoke = {x, y: the chimney's mouth in the 4K picture, metre: pixels of a metre there}
Item {
    id: s
    required property var rum
    required property var light
    readonly property var c: rum.place.smoke
    readonly property real zoom: rum.zoom
    readonly property real tall: 11
    Connections { target: s.rum; function onBild(dt) { puff.time = (puff.time + dt) % 3000; } }
    ShaderEffect {
        id: puff
        width: s.c.metre*s.tall*wide*s.zoom; height: s.c.metre*s.tall*s.zoom; x: s.width/2 + (s.c.x - 1920)*s.zoom - width/2; y: s.height + (s.c.y - 2160)*s.zoom - height
        property real time: 0; property real metres: s.tall; property real wide: 1.3
        property real lean: { const w = s.light.windTo, h = s.rum.cam.y; return Math.max(-1.5, Math.min(1.5, (w.x*Math.cos(h) - w.y*Math.sin(h))*s.light.wind*.30)); }      // to the right in the picture when the wind goes that way
        property real much: 1.6*Math.max(J.smooth(16, 4, s.light.temp ?? 8), .75*s.light.lampsOn)*(1 - .6*J.smooth(7, 15, s.light.wind))*(1 - .5*Math.min(1, s.light.rain))
        readonly property real day: J.smooth(-7, 6, s.light.sunHeight)
        property vector3d colour: Qt.vector3d(.17 + .58*day, .21 + .58*day, .29 + .54*day); property vector3d warm: Qt.vector3d(.10, .045, .0).times(1 - day)
        blending: true; vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/smoke.frag.qsb")
    }
}
