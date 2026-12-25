import QtQuick
import "../../settings/motion.js" as MO
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "../../assets/hamnen/meta.js" as M
import "light.js" as J

// The cloth of the flags (the poles are baked): flies with the part of the wind that goes across the view, hangs when it is calm.
Item {
    id: fl
    required property var rum
    required property var light
    anchors.fill: parent
    readonly property var cfg: MO.motion.flags
    readonly property var list: M.meta.flags ?? []
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property real focal: 1920/Math.tan(V.view.hfov*Math.PI/360)
    // film curve and white balance as in the last pass
    readonly property var f: K.look.film
    readonly property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    readonly property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    readonly property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    readonly property vector3d tint: light.skyAmb.plus(light.sunIll.times(light.sunShare*cfg.sun))
    property real across: 0                                    // -1..1: to the left or the right
    property real fly: 0
    property real beat: 0
    function step(dt) {
        const a = (V.view.heading + 90)*Math.PI/180, w = light.windTo;
        across = w.x*Math.sin(a) + w.y*Math.cos(a);
        fly = Math.min(1, light.windNow/cfg.full);
        beat = (beat + dt*Math.min(cfg.fastest, 1.5 + light.windNow*.6)) % 6.2831853;
    }
    Connections { target: fl.rum; function onBild(dt) { if (fl.list.length) fl.step(dt); } function onTvingad() { fl.step(0); } }
    Component.onCompleted: step(0)
    Repeater {
        model: (" " + (fl.rum.mode.off || "") + " ").includes(" flags ") ? [] : fl.list
        ShaderEffect {
            required property var modelData
            required property int index
            readonly property var p: modelData
            readonly property real m: fl.cfg.size[0]*fl.focal/p.distance
            readonly property real reach: (fl.across < 0 ? -1 : 1)*m*Math.max(.18, Math.abs(fl.across)*(.25 + .75*fl.fly))
            readonly property real tall: fl.cfg.size[1]*fl.focal/p.distance
            x: (p.x - m - 2 - 1920)*fl.zoom + fl.width/2; y: fl.height - (2160 - p.y + 3)*fl.zoom
            width: size.x*fl.zoom; height: size.y*fl.zoom
            opacity: Math.exp(-3.912/fl.light.vis*p.distance)     // what the air between leaves of it
            property real kind: 0
            property real beat: fl.beat + index*2.1
            property real lift: 0
            property real fly: fl.fly
            property vector2d size: Qt.vector2d(2*m + 4, 3*tall + 6)
            property vector2d cloth: Qt.vector2d(reach, tall)
            property vector2d at: Qt.vector2d(m + 2, 3)
            property vector3d tint: fl.tint
            property vector3d balance: fl.balance
            property vector4d curve: fl.curve
            property vector4d colour: fl.colour
            blending: true
            vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/flag.frag.qsb")
        }
    }
}
