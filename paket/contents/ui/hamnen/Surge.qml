import QtQuick
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "light.js" as J

// Waves against the stones in hard wind: what is thrown up, and what runs in over the stones to the walk (shaders/hamnen/surge.frag). The sea before the stones is Water.qml's; both follow its clock.
Fx {
    id: su
    required property var rum
    required property var light
    required property var water
    required property var sky
    readonly property var k: K.look.sea
    readonly property var f: K.look.film
    readonly property real zoom: Math.max(parent.width/3840, parent.height/2160)
    readonly property var frame: { const b = water.stoneBox; return [b.x, b.y, b.z, b.w]; }      // pixels of the 3840 x 2160 frame
    name: "surge"; blending: true
    visible: hs > .2 && !((" " + (rum.mode.off || "") + " ").includes(" water "))
    x: (frame[0] - 1920)*zoom + parent.width/2; y: parent.height - (2160 - frame[1])*zoom; width: frame[2]*zoom; height: frame[3]*zoom
    property vector4d box: Qt.vector4d(frame[0], frame[1], frame[2], frame[3])
    property vector4d cam: sky.cam
    property vector4d train: water.train
    property real slant: water.slant
    property real period: water.surfT
    property real hs: water.surfHs
    property real spray: k.surge.spray*J.smooth(.45, .9, hs)
    property vector2d windTo: light.windTo
    property real wind: light.windNow
    property vector3d lit: { const s = light.sunIll.times(light.sunShare*(1 - light.fog)), a = light.skyAmb, z = Math.max(0, light.sunDir.z)*.75 + .10, p = Math.PI, c = k.foam; return Qt.vector3d(c[0]*(s.x*z/p + a.x), c[1]*(s.y*z/p + a.y), c[2]*(s.z*z/p + a.z)); }
    property vector3d lamps: { const t = K.look.town, q = 4*k.foam[1]*water.town.lampScale*light.lampExposure*light.street*t.lampGain, c = t.lampTint; return Qt.vector3d(c[0]*q, c[1]*q, c[2]*q); }
    property real lampMost: K.look.town.lampMost
    property var strandT: water.shoreRows
    property var net: water.net
    property var coastT: water.shoreRun
    property var stoneT: water.stoneTops
    property vector3d glow: { const s = light.sunIll.times(light.sunShare*(1 - light.fog)), b = Math.max(0, -(light.sunDir.x*Math.sin(V.view.heading*Math.PI/180) + light.sunDir.y*Math.cos(V.view.heading*Math.PI/180))), q = .10*(1 - b); return Qt.vector3d(s.x*q, s.y*q, s.z*q); }
    property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), q = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*q; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    property real vis: light.vis
    property real most: 4
    property real pix: 1/(zoom*(rum.pixels || Screen.devicePixelRatio))
}
