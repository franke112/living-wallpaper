import QtQuick
import "../hamnen"
import "../hamnen/light.js" as J
import "../../settings/look.js" as K
// The land of a desert (tools/desert, shaders/platser/sand.frag) in the light of now: of the sun, or of the moon when the sun is down. Drawn again every `townEvery` s.
Item {
    id: t
    property var light
    property var mode
    property var sky
    property var place                                                                   // settings/places.js
    readonly property var r: place.land.rect
    readonly property vector4d rect: Qt.vector4d(r[0], r[1], r[2], r[3])
    readonly property alias out_: out
    readonly property alias shape: shapeI
    readonly property alias look: lookI
    readonly property alias plume: plumeI
    readonly property alias far: farI
    readonly property bool moonlit: light.sunDir.z < -.045
    readonly property vector3d dir: moonlit ? light.moonDir : light.sunDir
    readonly property vector3d ill: moonlit ? light.moonIll : light.sunSoft
    readonly property real azimuth: ((Math.atan2(dir.x, dir.y)*180/Math.PI % 360) + 360) % 360
    readonly property real at: Math.max(0, Math.min(61.999, (azimuth - 40)/280*62))
    readonly property int i0: Math.floor(at)
    readonly property bool ready: [normalI, shapeI, skyI, lookI, sunAI, sunBI].every(i => i.status === Image.Ready)
    readonly property bool loading: [normalI, shapeI, skyI, lookI, sunAI, sunBI, plumeI, farI].some(i => i.status === Image.Loading)
    property real wait: 0
    onReadyChanged: if (ready) Qt.callLater(refresh)
    function url(n) { return Qt.resolvedUrl("../../assets/" + place.land.folder + "/land-" + n); }
    function sunFile(i) { const f = Math.floor(i/3); return url("sun" + (f < 10 ? "0" : "") + f + ".jpg"); }
    function chan(i) { const c = i % 3; return Qt.vector4d(c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0, 0); }
    function refresh() { if (ready) { wait = 0; out.scheduleUpdate(); } }
    readonly property bool burning: !!place.desert.fire && light.lampsOn > .01
    function beat(dt) { wait += dt; if (wait > (burning ? Math.min(.12, mode.townEvery) : mode.townEvery)) refresh(); }
    component Pic: Image { visible: false; asynchronous: true; retainWhileLoading: true; cache: false; smooth: true }
    Pic { id: normalI; source: t.url("normal.jpg") }
    Pic { id: shapeI; source: t.url("shape.png") }
    Pic { id: skyI; source: t.url("sky.jpg") }
    Pic { id: lookI; source: t.url("look.jpg") }
    Pic { id: plumeI; source: t.url("plume.jpg") }
    Pic { id: farI; smooth: false; source: t.url("far.png") }
    Pic { id: sunAI; source: t.sunFile(t.i0) }
    Pic { id: sunBI; source: t.sunFile(t.i0 + 1) }
    Fx {
        id: fx; name: "sand"; width: Math.max(1, shapeI.implicitWidth); height: Math.max(1, shapeI.implicitHeight)
        readonly property var g: t.place.desert
        function v3(c) { return Qt.vector3d(c[0], c[1], c[2]); }
        property var normalT: normalI; property var shapeT: shapeI; property var skyT: skyI; property var lookT: lookI; property var sunA: sunAI; property var sunB: sunBI; property var skySH: t.sky.sh; property var lowT: t.sky.low
        property real sunH: Math.asin(Math.max(-1, Math.min(1, t.dir.z)))*180/Math.PI
        property real sunMix: t.at - t.i0
        property real blur: t.light.sunBlur
        property vector4d rect: t.rect; property vector4d cam: t.sky.cam; property vector4d pick: t.chan(t.i0); property vector4d pickB: t.chan(t.i0 + 1)
        property vector3d sunDir: t.dir; property real shade: t.light.sunShare; property vector3d sunIll: t.ill
        property real foggy: t.light.foggy; property vector3d fogCol: t.light.fogCol; property real fogUp: t.light.fogUp; property real vis: t.light.visHaze; property real hazeFrom: K.look.air.hazeFrom*.4*J.smooth(9000, 30000, t.light.vis)
        property vector3d sand: v3(g.sand); property vector3d stone: v3(g.stone); property vector3d casing: v3(g.casing); property real wet: t.light.wet; property real dust: g.dust*(.4 + J.smooth(4, 12, t.light.wind)*3)
        property vector4d lowPart: t.sky.part; property real burst: t.sky.wonders && t.sky.wonders.glowing ? 1 : 0
        property vector4d fire: { const f = g.fire, a = t.sky.cam.y; return f ? Qt.vector4d(f[0]*Math.sin(a) + f[1]*Math.cos(a), f[0]*Math.cos(a) - f[1]*Math.sin(a), f[2], t.burning ? t.light.lampsOn*f[3]*(.82 + .18*Math.sin(t.light.time*9.1)*Math.sin(t.light.time*5.3 + 1) + .1*Math.sin(t.light.time*23)) : 0) : Qt.vector4d(0, 0, 0, 0); }
        property vector3d fireCol: Qt.vector3d(1, .42, .10).times(t.light.exposure)
        property vector4d flood: { const f = g.flood; return f ? Qt.vector4d(f[0], f[1], f[2], f[3]*t.light.exposure*t.light.street) : Qt.vector4d(0, 0, 0, 0); }
        property vector4d town: { const f = g.town, k = t.light.exposure; return f ? Qt.vector4d(f[0]*k, f[0]*k, f[0]*k, f[1]*t.light.lampsOn) : Qt.vector4d(0, 0, 0, 0); }
        property vector2d fireAt2: Qt.vector2d(g.foot ?? 0, 0)
        property vector3d starAmb: { const s = t.place.stars.light, k = t.light.exposure*J.smooth(-7, -16, t.light.sunHeight)*(1 - t.light.cover*.85); return Qt.vector3d(s[0]*k, s[1]*k, s[2]*k); }
        property real moonlit: t.moonlit ? 1 : 0; property real seed: Math.floor(t.light.time)
    }
    Pass { id: out; w: fx.width; h: fx.height; sourceItem: fx }
}
