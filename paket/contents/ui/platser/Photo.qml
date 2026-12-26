import QtQuick
import "../hamnen"
import "../hamnen/light.js" as J
import "../../settings/look.js" as K
// A city as it was photographed through one evening from one spot (tools/photo, shaders/platser/photo.frag). hour-0..5.jpg: day, low sun, sunset, dusk, blue hour, night. The same names outwards as City.qml.
Item {
    id: t
    property var light
    property var mode
    property var sky
    property var shows
    property var nothing
    property var place                                                                    // settings/places.js: photo.heights = the height of the sun each photograph stands for
    property var show                                                                     // place.frag's film: curve, colour, balance
    readonly property var c: place.city
    readonly property var r: place.land.rect
    readonly property vector4d rect: Qt.vector4d(r[0], r[1], r[2], r[3])
    readonly property alias out_: out
    readonly property alias shape: shapeI
    readonly property alias red: redI
    readonly property alias halo: haloP
    readonly property vector4d around: { const a = Math.max(0, r[1] - 320), b = Math.min(2160, r[1] + r[3] + 160); return Qt.vector4d(0, a, 3840, b - a); }
    readonly property vector3d dir: light.sunDir
    readonly property vector3d ill: light.sunSoft
    // which two photographs: the even one and the odd one, so that one of them can be changed while the other is seen alone
    readonly property var heights: c.heights
    readonly property real hour: { const h = heights, s = light.sunHeight; if (s >= h[0]) return 0; for (let i = 1; i < h.length; i++) if (s >= h[i]) return i - 1 + (h[i - 1] - s)/(h[i - 1] - h[i]); return h.length - 1; }
    readonly property int first: Math.min(heights.length - 2, Math.floor(hour))
    readonly property int even: first % 2 === 0 ? first : first + 1
    readonly property int odd: first % 2 === 0 ? first + 1 : first
    readonly property real share: { const k = c.quick && first === 0 ? J.smooth(.3, .7, hour) : first === heights.length - 2 ? J.smooth(.22, 1, hour - first) : hour - first;          // the night comes when the sky is dark, not before; quick: photograph 0 is from another day, so the two are not seen through each other for long
        return first % 2 === 0 ? k : 1 - k; }
    readonly property bool sides: c.side !== undefined && first <= (c.lake ? 1 : c.side)                 // photograph c.side has the sun on the houses: hour-side.jpg is the same hour with the sun behind clouds, or (c.behind) in front of us
    readonly property real side: { const h = place.view.heading*Math.PI/180, d = light.sunDir; return sides ? Math.max(J.smooth(.55, .9, light.cover), !c.behind ? 0 : J.smooth(-.15, .35, d.x*Math.sin(h) + d.y*Math.cos(h))) : 0; }
    readonly property real glow: { const s = light.sunHeight, gold = (first === 0 ? share : first === 1 ? share : 0)*(1 - side); return (c.glow ?? 0)*J.smooth(11, 4, s)*J.smooth(-5.5, -1.5, s)*(1 - light.cover*light.cover*light.cover)*(1 - gold); }      // the colour of a low sun's sky on houses that were not photographed under one
    readonly property real early: c.quick && first === 0 ? (1 - share)*(1 - side) : 0     // how much is seen of a photograph with an outline of its own (shape.b)
    readonly property var pics: [evenI, oddI, dayI, shapeI, winI, sideI, redI, unlitI]
    readonly property bool ready: pics.every(i => i.status === Image.Ready)
    readonly property bool loading: pics.some(i => i.status === Image.Loading)
    property real wait: 0
    onReadyChanged: if (ready) Qt.callLater(refresh)
    readonly property string season: { if (!c.seasons) return ""; const d = new Date(light.rum.nu() + light.rum.shift), k = (d.getMonth() + 1)*100 + d.getDate(), s = shows?.season ?? "auto"; return s === "winter" ? "w" : s === "autumn" ? "a" : s === "summer" ? "s" : k >= 1110 || k < 415 ? "w" : k >= 910 ? "a" : "s"; }      // settings/places.js, city.seasons: the photographs of summer, autumn and winter are called s0.jpg, a0.jpg, w0.jpg ...
    function url(n) { return Qt.resolvedUrl("../../assets/" + place.land.folder + "/hour-" + n); }
    function refresh() { if (!ready) return; wait = 0; out.scheduleUpdate(); haloP.scheduleUpdate(); }
    function beat(dt) { wait += dt; if (wait > (light.turning ? .1 : mode.townEvery)) refresh(); }
    component Pic: Image { visible: false; asynchronous: true; retainWhileLoading: true; cache: false; smooth: false }
    Pic { id: evenI; source: t.url(t.season + t.even + ".jpg") }
    Pic { id: oddI; source: t.url(t.season + t.odd + ".jpg") }
    Pic { id: dayI; smooth: true; sourceSize.width: 1920; source: t.url(t.season + t.c.unlit) }                      // the daylight photograph that lies exactly on the night's
    Pic { id: unlitI; smooth: true; source: t.url(t.season + "unlit.jpg") }
    Pic { id: shapeI; smooth: true; source: t.url("shape.png") }
    Pic { id: sideI; source: t.url(t.season + (t.sides ? "side.jpg" : "0.jpg")); sourceSize.width: t.sides ? 0 : 1920; smooth: true }
    Pic { id: redI; smooth: true; source: t.url("red.png") }
    Pic { id: winI; source: t.url("win.png") }
    Fx {
        id: fx; name: "photo"; width: Math.max(1, shapeI.implicitWidth); height: Math.max(1, shapeI.implicitHeight)
        property var evenT: evenI; property var oddT: oddI; property var dayT: dayI; property var shapeT: shapeI; property var winT: winI; property var sideT: sideI; property var unlitT: unlitI; property real side: t.side; property real first: t.c.lake ? Math.min(1, t.first) : t.c.side ?? 0; property real evening: t.c.lake ? .7 : 0; property real early: t.early; property var lowT: t.sky.low
        property real odd: t.share; property real burst: t.sky.wonders && t.sky.wonders.glowing ? 1 : 0; property vector4d rect: t.rect; property vector4d cam: t.sky.cam; property vector4d lowPart: t.sky.part
        property vector4d curve: t.show.curve; property vector4d colour: t.show.colour; property vector3d balance: t.show.balance
        property real foggy: t.light.foggy; property vector3d fogCol: t.light.fogCol; property real fogUp: t.light.fogUp; property real vis: t.light.vis; property real seen: t.c.seen; property real mist: 0; property real wet: t.light.wet; property real bounce: 0
        readonly property real high: J.smooth(-2, 8, t.light.sunHeight)
        // an overcast day is darker and greyer than the photographs; the sun of a clear one a little warmer
        property real grey: t.light.cover*t.light.cover*J.smooth(-7, -1, t.light.sunHeight)*(.26 - .10*high)
        property vector3d grade: { const v = t.light.cover*t.light.cover, a = 1 + high*(.10 - .30*v) - (1 - high)*.12*v*J.smooth(-8, -2, t.light.sunHeight), w = high*(1 - v), g = t.glow; return Qt.vector3d(a*(1 + .035*w)*(1 + .34*g), a*(1 - .02*g), a*(1 - .045*w)*(1 - .30*g)); }
        property real windows: t.shows?.homes === "off" ? -.02 : t.shows?.homes === "on" ? 1 : Math.min(1, t.c.awake + (1 - t.c.awake)*t.light.windowsOn.x*1.25)
        property vector3d dusk: { const k = 1 - J.smooth(.22, 1, t.hour - (t.heights.length - 2)), d = t.c.dusk ?? [0, 0, 0]; return Qt.vector3d(d[0]*k, d[1]*k, d[2]*k); }
        property real signs: t.shows?.lamps === "off" ? 0 : 1
        property real lit: t.c.lake ? J.smooth(.2, .9, t.hour) : late                       // from when the lamps are lit in the photographs
        property real late: J.smooth(1.6, 3.4, t.hour)                                       // by day there is nothing to put out
    }
    Pass { id: out; w: fx.width; h: fx.height; sourceItem: fx; mipmap: true }
    Fx { id: fH; name: "halo"; width: 480; height: Math.ceil(t.around.w/8); property var cityT: out; property vector4d rect: t.rect; property vector4d part: t.around }
    Pass { id: haloP; w: fH.width; h: fH.height; sourceItem: fH }
}
