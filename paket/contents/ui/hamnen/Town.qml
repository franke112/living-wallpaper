import QtQuick
import "light.js" as J
import "../../settings/look.js" as K
import "../../assets/hamnen/meta.js" as M
// Pass 4: one baked layer (town, bridge, far; with -m the picture the sea mirrors) in the light of now. Drawn again every `townEvery` s, or by refresh().
Item {
    id: t
    property var light
    property var mode
    property var sky
    property string picture: "town"
    property bool leaves: false                                                         // the set with leaves on the trees (assets/hamnen/leaves/); a file that is not there is the same in both
    readonly property bool mirrored: picture.endsWith("-m")
    readonly property var m: M.meta.layers[picture]
    readonly property vector4d rect: Qt.vector4d(m.x, m.y, m.w, m.h)
    readonly property alias out_: out
    readonly property alias shape: shapeI
    readonly property alias albedo: albedoI
    readonly property alias lamp: lampI
    readonly property alias life: lifeI
    readonly property int n: mirrored ? M.meta.mirrorSunAzimuths : M.meta.sunAzimuths              // baked sun azimuths; the two on either side of now are used
    readonly property real azimuth: (((light.now ? light.now.sun.az : 180) % 360) + 360) % 360
    readonly property real at: Math.max(0, Math.min(n - 1.001, (azimuth - M.meta.sunFirst)/(M.meta.sunLast - M.meta.sunFirst)*(n - 1)))
    readonly property int i0: Math.floor(at)
    readonly property var misc: miscI                                                   // what stands in each pixel (townmix.frag)
    readonly property bool ready: [albedoI, normalI, shapeI, shI, miscI, windowI, lifeI, lampI, sunAI, sunBI].every(i => i.status === Image.Ready)
    readonly property bool loading: [albedoI, normalI, shapeI, shI, miscI, windowI, lifeI, lampI, sunAI, sunBI].some(i => i.status === Image.Loading)
    property real wait: 0
    signal drawn()
    onReadyChanged: if (ready) Qt.callLater(refresh)
    function url(name, bare) { return Qt.resolvedUrl("../../assets/hamnen/" + (leaves && !bare ? "leaves/" : "") + picture + "-" + name + ".png"); }
    function sunFile(i) { const f = Math.floor(i/3); return "sun" + (f < 10 ? "0" : "") + f; }
    function chan(i) { const c = i % 3; return Qt.vector4d(c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0, 0); }
    function refresh() { if (ready) { wait = 0; out.scheduleUpdate(); drawn(); } }
    function beat(dt) { wait += dt; if (wait > (light.turning ? Math.min(.35, mode.townEvery) : mode.townEvery)) refresh(); }
    component Pic: Image { property bool bare: false; onStatusChanged: if (status === Image.Error) bare = true; visible: false; asynchronous: true; retainWhileLoading: true; cache: false; smooth: true }
    Pic { id: albedoI; source: t.url("albedo", bare) }
    Pic { id: normalI; source: t.url("normal", bare) }
    Pic { id: shapeI; source: t.url("shape", bare) }
    Pic { id: shI; source: t.url("sh", bare) }
    Pic { id: miscI; source: t.url("misc", bare) }
    Pic { id: windowI; source: t.url("window", bare); smooth: false }
    Pic { id: lifeI; source: t.url("life", bare) }
    Pic { id: lampI; source: t.url("lamp", bare) }
    Pic { id: sunAI; source: t.url(t.sunFile(t.i0), bare) }
    Pic { id: sunBI; source: t.url(t.sunFile(t.i0 + 1), bare) }
    Fx {
        id: fx; name: "town"; width: Math.max(1, shapeI.implicitWidth); height: Math.max(1, shapeI.implicitHeight)
        readonly property var k: K.look.town
        property var albedoT: albedoI
        property var normalT: normalI
        property var shapeT: shapeI
        property var shT: shI
        property var miscT: miscI
        property var windowT: windowI
        property var lifeT: lifeI
        property var lampT: lampI
        property var sunA: sunAI
        property var sunB: sunBI
        property var skySH: t.sky.sh
        property var domeT: t.sky.dome
        property var lowT: t.sky.low
        property real mirror: t.mirrored ? 1 : 0
        property real lampScale: t.m.lampScale
        property real exposure: t.light.lampExposure
        property vector4d rect: t.rect
        property vector4d cam: t.sky.cam
        property vector4d windowsOn: t.light.windowsOn
        property vector4d pick: t.chan(t.i0)
        property vector4d pickB: t.chan(t.i0 + 1)
        property vector3d sunDir: t.light.sunDir
        property real sunH: t.light.sunHeight
        property vector3d sunIll: t.light.sunSoft
        property real blur: t.light.sunBlur
        property real sunMix: t.at - t.i0
        property vector3d moonDir: t.light.moonDir
        property real shade: t.light.sunShare
        property vector3d moonIll: t.light.moonIll.times(t.light.sunShare)
        property real towerOn: t.light.towerOn
        property vector3d fogCol: t.light.fogCol
        property real foggy: t.light.foggy; property real fogUp: t.light.fogUp
        property real vis: t.mirrored ? t.light.vis*(1 - .55*t.light.mist) : t.light.visHaze                   // final.frag puts the banks over the town, not over its mirror picture
        property real hazeFrom: K.look.air.hazeFrom*J.smooth(9000, 30000, t.light.vis)                                     // m: in clear air the haze begins a bit away, as in a photo of a clear day
        property real mist: t.mirrored ? 0 : .8*t.light.mist*3.912/t.light.vis
        property real wet: t.light.wet
        property real snowOn: t.light.snowOnGround
        property real lampsOn: t.picture.startsWith("town") ? t.light.street : t.light.lampsOn
        property vector4d set1: Qt.vector4d(k.snowAlbedo, k.wetDark, k.groundBounce, k.windowLight*(1 + (k.windowDusk - 1)*(1 - light_.night)))
        property vector4d set2: Qt.vector4d(k.lampGain*light_.duskLift, k.saturation, light_.lampsOn, 0)      // in the last daylight the lamps need more to be seen
        function v3(c) { return Qt.vector3d(c[0], c[1], c[2]); }
        property vector3d lampTint: v3(t.picture.startsWith("bridge") ? k.floodTint : k.lampTint)
        property vector3d homeDeep: v3(k.homeDeep)
        property vector3d homePale: v3(k.homePale)
        property vector3d shopTint: v3(k.shopTint)
        property real lampMost: k.lampMost; property real windowMost: k.windowMost; property real clock: t.light.minutes
        readonly property real low: J.smooth(-7, -1, light_.sunHeight)*J.smooth(14, 4, light_.sunHeight)*(1 - .6*light_.cover)
        readonly property var light_: t.light
        readonly property real day: J.smooth(10, 26, light_.sunHeight)*(1 - light_.cover*light_.cover)
        property vector3d ambTint: { const c = k.coolShade, e = k.dayShade, up = J.smooth(-4, 4, light_.sunHeight), l = (1 + (k.nightLift - 1)*light_.night)*(1 + (k.greyLift - 1)*Math.pow(light_.cover, 3)*up)*(1 + (k.stormLift - 1)*light_.storm*up), m = i => J.mix(1, c[i], low)*J.mix(1, e[i], day)*l; return Qt.vector3d(m(0), m(1), m(2)); }      // the shade: cool in the evening, nearly neutral in the middle of a clear day
        property vector4d lowPart: t.sky.part
        property vector4d season: Qt.vector4d(t.light.season.x, t.light.season.y, t.light.season.z, t.light.sunLow)
        property vector4d leafLook: Qt.vector4d(k.leaf.fresh, k.leaf.turned, k.leaf.crown, k.leaf.through)
        property vector4d sunLook: Qt.vector4d(k.sun.blades, k.sun.paneLean, k.sun.paneSharp, k.sun.paneLight)
    }
    Pass { id: out; w: fx.width; h: fx.height; sourceItem: fx }
}
