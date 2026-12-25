import QtQuick
import "../../assets/hamnen/meta.js" as M
import "../../settings/motion.js" as MO
import "../../settings/view.js" as V

// The rotors of the wind farm beyond the bridge (the towers are baked), drawn into the strip on the water that Vessels keeps. Real speed, hub against the wind.
Item {
    id: r
    required property var vs                                   // Vessels
    readonly property var cfg: MO.motion.rotors
    readonly property var light: vs.light
    readonly property var list: M.meta.turbines ?? []
    property bool there: false
    property real rpm: 0
    property real turn: 0
    property bool first: true
    anchors.fill: parent
    function want(w) { return w < cfg.start || w > cfg.stop ? 0 : Math.min(cfg.rpmMost, w*cfg.rpmPerWind); }
    function step(dt) {
        const to = want(light.wind);
        rpm = first ? to : rpm + (to - rpm)*(1 - Math.exp(-dt/cfg.inertia)); first = false;
        turn = (turn + rpm/60*6.2831853*dt) % 6.2831853;
        there = !vs.off("rotors") && list.length > 0 && light.vis > cfg.leastVis && light.night < .97;
    }
    Connections { target: r.light; function onJumped() { r.first = true; } }
    Repeater {
        model: r.list
        ShaderEffect {
            id: e
            required property var modelData
            required property int index
            readonly property var at: modelData
            readonly property real az: V.view.heading + Math.atan((at.x - 1920)/r.vs.focal)*180/Math.PI
            visible: r.there
            x: Math.floor(at.x - at.radius - 3); y: Math.floor(at.y - at.radius - 3 - r.vs.rect.y); width: Math.ceil(2*at.radius + 6); height: width
            blending: true
            vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rotor.frag.qsb")
            property real turn: r.turn + index*2.399
            property real squash: Math.abs(Math.cos((r.light.from - az)*Math.PI/180))
            property real radius: at.radius
            property real dist: at.distance
            property real vis: r.light.visHaze
            property real foggy: r.light.foggy
            property real horizonY: r.vs.camZ + r.vs.focal*Math.sqrt(2*V.view.z/7.43e6) + 40
            property vector4d box: Qt.vector4d(x, y + r.vs.rect.y, width, height)
            property vector2d hub: Qt.vector2d(at.x, at.y)
            property vector4d lowPart: r.vs.sky.part
            property vector4d rBridge: r.vs.bridge.rect
            property vector3d fogCol: r.light.fogCol
            property vector3d tint: { const L = r.light, s = r.vs.cam(L.sunDir), k = L.sunShare*Math.max(0, -s.y*.7 + s.z*.3)*r.cfg.albedo/Math.PI; return L.skyAmb.times(r.cfg.albedo*.8).plus(L.sunIll.times(k)); }
            property var skyLow: r.vs.sky.low
            property var bridgeS: r.vs.bridge.shape
            property vector4d rFar: r.vs.far.rect
            property var farS: r.vs.far.shape
        }
    }
}
