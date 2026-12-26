import QtQuick
import "light.js" as J
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "../../assets/hamnen/lights.js" as Lit
// Pass 5 and 6: waves and sea. out_ = the sea below the horizon, `part` in pixels of the frame.
Item {
    id: w
    property var light
    property var mode
    property var sky
    property var clouds
    property var farM
    property real fine: 1                                                              // Hamnen.qml: this screen's points per point of the 4K picture
    readonly property real waterScale: fit(mode.waterScale)
    readonly property real mirrorScale: fit(mode.mirrorScale)
    function fit(s) { return Math.min(s, fine*Math.max(1, s)); }                        // never finer than the screen itself, but as many looks per point as the mode asks for
    property var bridgeM
    property var townM
    property var town
    property bool lampsThere: true                                                      // the lamps along Västra Hamnen's shore (another place has none of its own)
    readonly property alias out_: out
    readonly property alias waves: wa
    readonly property alias mir: mir1
    readonly property vector4d part: Qt.vector4d(0, 1452, 3840, 708)
    readonly property vector4d mirPart: Qt.vector4d(0, 1452, 3840, 708)
    readonly property var k: K.look.sea
    readonly property vector4d tiles: Qt.vector4d(311, 37, 9.7, mode.waveSize)
    readonly property real hs: { const U = Math.max(.5, light.wind); return .0016*Math.sqrt(9.81*light.fetch/(U*U))*U*U/9.81; }       // significant wave height, m
    // The waves at the stones (surf.glsl). In the open the sea follows the wind; at the shore every wave turns in towards it, less of it the more the wind blows off the land.
    readonly property vector4d shoreLine: { const at = p => { const c = w.sky.cam, h = Math.atan((p[0] - 1920)/c.x), t = (p[1] - c.z)*Math.cos(h)/c.x, d = c.w/t; return [V.view.x + d*Math.sin(c.y + h), V.view.y + d*Math.cos(c.y + h)]; }, a = at(w.k.shore[1]), b = at(w.k.shore[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return Qt.vector4d(a[0], a[1], (b[0] - a[0])/l, (b[1] - a[1])/l); }
    readonly property real onshore: light.windTo.x*shoreLine.w - light.windTo.y*shoreLine.z                 // 1: straight at the stones, -1: off the land
    readonly property real surfHs: Math.max(J.mix(k.surge.least[0], k.surge.least[1], J.smooth(1.5, 6, light.wind)), hs*(k.surge.lee + (1 - k.surge.lee)*J.smooth(-.9, .8, onshore)))
    readonly property real surfT: Math.max(k.surge.shortest, Math.min(6.5, .95*6.2832/(22*Math.pow(96.2/(Math.max(1, light.wind)*light.fetch), 1/3))))      // s between two waves
    readonly property real surfLen: surfT*Math.min(1.56*surfT, Math.sqrt(9.81*k.surge.depth))
    property real surfPhase: 0
    readonly property vector4d train: Qt.vector4d(surfPhase, 1/surfLen, .5*surfHs, k.surge.felt)
    readonly property real slant: k.surge.askew*(light.windTo.x*shoreLine.z + light.windTo.y*shoreLine.w)/surfLen
    readonly property alias shoreRows: strand
    readonly property alias net: lace
    readonly property alias shoreRun: coast
    readonly property alias stoneTops: stones
    property bool mirrorsWait: true
    property vector4d flash: Qt.vector4d(0, 0, 0, 0)
    function solids() { strand.scheduleUpdate(); coast.scheduleUpdate(); solid.scheduleUpdate(); stones.scheduleUpdate(); }
    function mirrors() { mirrorsWait = true; }
    function beat(dt) {
        const q = surfPhase*2*Math.PI/4096; surfPhase = (surfPhase + Math.min(dt, .5)/surfT*(1 + .26*Math.sin(q*389) + .20*Math.sin(q*1021 + 2))) % 4096;      // they never come like clockwork
        if (mirrorsWait) { mirrorsWait = false; for (const p of [mir0, mir1, mir2, mir3]) p.scheduleUpdate(); }
        const both = w.mode.foamEvery < 2 || !foaming || !foamKept, foams = both ? [foamA, foamB] : [foamTurn ? foamA : foamB];      // Quiet: one of the two maps in every other beat
        foamTurn = !foamTurn; foamDt = Math.min(.1, dt)*(both ? 1 : 2); if (!lace.made) { lace.made = true; lace.scheduleUpdate(); }
        for (const p of foaming || !foamGone ? [par, wa, wb, wc, ...foams, out] : [par, wa, wb, wc, out]) p.scheduleUpdate();
        if (foaming) foamKept = true; foamGone = !foaming;
    }
    // Foam: how much of the sea breaks at this moment (Monahan's law for the whole foam, and a share of it for the crests)
    readonly property real breaking: { const U = light.wind, s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); }; return 3.84e-6*Math.pow(U, 3.41)*k.crestAmount*s(k.crestWind, k.crestWind + 4.5, U)*(1 + k.foamLife.more*s(8, 11, U)*(1 - s(13, 21, U)))*k.foamLife.breaks; }
    readonly property bool foaming: breaking > 1e-5
    property real foamDt: .05
    property bool foamTurn: false
    property bool foamKept: false                              // the foam maps have been drawn at least once
    property bool foamGone: true                               // they are empty
    Fx {
        id: fP; width: 97; height: 3; name: "wavepar"; property real spread: w.mode.waveSpread; property real time: w.light.time; property real wind: w.light.wind; property real fetch: w.light.fetch; property vector2d windTo: w.light.windTo; property vector4d tiles: w.tiles
        property vector4d rmin: Qt.vector4d(1.5, 3.4, 3.7, 0); property vector4d rmax: Qt.vector4d(22, 18, 22, 0)
    }
    Pass { id: par; w: 97; h: 3; sourceItem: fP; format: ShaderEffectSource.RGBA32F; smooth: false }
    component Wave: Fx { height: width; name: "waves"; property real peaked: K.look.sea.crests.peaked; property real chop; property real tile; property real size; property var par }
    component WavePass: Pass { w: sourceItem.width; h: sourceItem.width; mipmap: true; wrapMode: ShaderEffectSource.Repeat }
    Wave { id: fa; width: w.mode.waveSizeBig; chop: w.mode.waveChop; tile: 0; size: w.tiles.x; par: par }
    WavePass { id: wa; sourceItem: fa }
    Wave { id: fb; width: w.mode.waveSizeBig; chop: w.mode.waveChop; tile: 1; size: w.tiles.y; par: par }
    WavePass { id: wb; sourceItem: fb }
    Wave { id: fc; width: w.mode.waveSize; chop: w.mode.waveChop; tile: 2; size: w.tiles.z; par: par }
    WavePass { id: wc; sourceItem: fc }
    // Foam: the pattern (drawn once), and where it lies on the two larger tiles
    Fx { id: fL; width: 1024; height: 1024; name: "foamtex" }
    Pass { id: lace; property bool made: false; w: 1024; h: 1024; sourceItem: fL; format: ShaderEffectSource.RGBA8; mipmap: true; wrapMode: ShaderEffectSource.Repeat }
    component Foam: Fx { height: width; name: "foammap"; property var sea; property real dt: sea.foamDt; property real tile; property real size; property real share: sea.breaking; property real time: sea.light.time; property real kept: sea.foamKept ? 1 : 0; property vector2d windTo: sea.light.windTo
        property vector4d fade: Qt.vector4d(sea.k.foamLife.fresh, sea.k.foamLife.old, sea.k.foamLife.stays, sea.k.foamLife.torn); property var waveT; property var par; property var last; property var lace }
    component FoamPass: Pass { w: sourceItem.width; h: sourceItem.width; recursive: true; mipmap: true; wrapMode: ShaderEffectSource.Repeat }
    Foam { id: fF; sea: w; width: w.mode.foamSize; tile: 0; size: w.tiles.x; waveT: wa; par: par; last: foamA; lace: lace }
    FoamPass { id: foamA; sourceItem: fF }
    Foam { id: fG; sea: w; width: w.mode.foamSize; tile: 1; size: w.tiles.y; waveT: wb; par: par; last: foamB; lace: lace }
    FoamPass { id: foamB; sourceItem: fG }
    Fx {
        id: fM; width: 3840*w.mirrorScale; height: 708*w.mirrorScale; name: "mirror"; property vector4d part: w.mirPart; property vector4d rFar: w.farM.rect; property vector4d rBridge: w.bridgeM.rect; property vector4d rTown: w.townM.rect
        property vector4d lights: Qt.vector4d(lightsI.status === Image.Ready ? Lit.lights.mirrorScale*w.light.lampExposure*w.light.duskLift*w.light.anyLamp*K.look.town.lightsMirror : 0, 3.912/w.light.vis, 28*w.sky.cam.x, w.sky.cam.z); property var lightT: lightsI; property vector2d lit: w.light.lit
        property var farT: w.farM.out_; property var bridgeT: w.bridgeM.out_; property var townT: w.townM.out_
    }
    Image { id: lightsI; visible: false; asynchronous: true; smooth: true; source: w.lampsThere && w.light.anyLamp > 0 ? Qt.resolvedUrl("../../assets/hamnen/lights-m.png") : ""; onStatusChanged: w.mirrors() }
    Pass { id: mir0; w: fM.width; h: fM.height; sourceItem: fM }
    component Smear: Fx { name: "smear"; property real sigma; property vector2d texel; property var src }
    Smear { id: s1; width: 1920; height: 177; sigma: 4; texel: Qt.vector2d(1/1920, 1/354); src: mir0 }                       // 8 rows of the frame
    Pass { id: mir1; w: 1920; h: 177; sourceItem: s1 }
    Smear { id: s2; width: 960; height: 89; sigma: 7.7; texel: Qt.vector2d(1/960, 1/177); src: mir1 }                        // 32
    Pass { id: mir2; w: 960; h: 89; sourceItem: s2 }
    Smear { id: s3; width: 640; height: 45; sigma: 15.5; texel: Qt.vector2d(1/480, 1/89); src: mir2 }                        // 128
    Pass { id: mir3; w: 640; h: 45; sourceItem: s3 }
    Fx { id: fR; width: 1920; height: 1; name: "strand"; property vector4d rTown: w.town.rect; property var townS: w.town.shape }
    Pass { id: strand; w: 1920; h: 1; format: ShaderEffectSource.RGBA32F; smooth: false; sourceItem: fR }
    Fx { id: fC; width: 121; height: 1; name: "coast"; property vector4d cam: w.sky.cam; property var strandT: strand }
    Pass { id: coast; w: 121; h: 1; format: ShaderEffectSource.RGBA32F; smooth: false; sourceItem: fC }
    readonly property vector4d stoneBox: Qt.vector4d(0, 1380, 2420, 420)                // the part of the frame where stones and spray are, pixels of 3840 x 2160
    Fx { id: fB; width: 2420; height: 420; name: "stones"; property vector4d box: w.stoneBox; property vector4d rTown: w.town.rect; property var albedoT: w.town.albedo; property var lampT: w.town.lamp }
    Pass { id: stones; w: 2420; h: 420; format: ShaderEffectSource.RGBA8; sourceItem: fB }
    Fx { id: fS; width: 480; height: 89; name: "solid"; property vector4d part: w.part; property vector4d rTown: w.town.rect; property var townS: w.town.shape; property vector4d cam: w.sky.cam; property var coastT: coast }
    Pass { id: solid; w: 480; h: 89; format: ShaderEffectSource.RGBA32F; smooth: false; sourceItem: fS }
    Fx {
        id: fx; name: w.mode.waterSamples > 4 ? "waterfull" : "water"; width: Math.round(3840*w.waterScale); height: Math.round(708*w.waterScale)
        property real time: w.light.time
        property real wind: w.light.wind
        property real gust: w.light.gust
        property vector4d part: w.part
        property vector4d cam: w.sky.cam
        property vector4d tiles: w.tiles
        property vector4d gustLen: Qt.vector4d(w.k.gustLengths[0], w.k.gustLengths[1], w.k.gustLengths[2], w.k.gustNarrow)
        property vector4d capil: Qt.vector4d(w.k.capillary, w.k.capillaryWind, w.k.steepen, 0)
        property vector4d lowPart: w.sky.part
        property vector4d mirPart: w.mirPart
        property vector4d pic: Qt.vector4d(1/w.waterScale, 0, 0, 0)
        property vector3d gustDrift: w.light.gustDrift
        property real vis: w.light.visHaze
        property vector3d sunDir: w.light.sunDir
        property real shareSun: 1
        property vector3d sunIll: w.light.sunIll.times(1 - w.light.fog)
        property vector3d moonDir: w.light.moonDir
        property real mirrorSoft: w.mode.mirrorSoft
        property vector3d moonIll: w.light.moonIll
        property real rain: w.light.rain
        property vector3d body: Qt.vector3d(w.k.body[0], w.k.body[1], w.k.body[2])
        property real foggy: w.light.foggy
        property vector3d fogCol: w.light.fogCol
        property vector2d foamDrift: w.light.foamDrift
        property real fogUp: w.light.fogUp
        readonly property real ripe: { const r = w.k.wrinkleWind, u = Math.max(0, Math.min(1, (w.light.wind - r[0])/(r[1] - r[0]))); return u*u*(3 - 2*u); }
        property real wrinkles: w.mode.wrinkles*ripe
        property real calmer: w.k.wrinkleCalm*(1 - ripe)
        property real cloudBase: w.light.cloudBase
        property vector3d foamCol: Qt.vector3d(w.k.foam[0], w.k.foam[1], w.k.foam[2])
        property real samples: w.mode.waterSamples
        property vector3d skyAmb: w.light.skyAmb
        property real hs: w.hs
        property vector2d windTo: w.light.windTo
        property vector2d drift: w.light.cloudDrift
        property vector2d camXY: Qt.vector2d(V.view.x, V.view.y)
        property real moonGlit: w.sky.moonOn
        property real lampLight: !w.lampsThere ? 0 : w.light.lampExposure*w.light.duskLift*w.light.street*K.look.town.lightsWater                       // the lamps along the shore, candela -> light on the screen
        property real snow: w.light.snow
        property vector4d glint: Qt.vector4d(w.k.glint.cell[0], w.k.glint.cell[1], w.k.glint.share, w.k.glint.most)
        property vector4d glint2: Qt.vector4d(w.k.glint.grow, w.k.glint.turns, w.k.glint.small, w.mode.relief)
        property vector4d foamy: Qt.vector4d(w.foaming || !w.foamGone ? 1 : 0, w.k.foamLook.fresh, w.k.foamLook.old, w.k.foamLook.soft)
        property vector4d foamLen: Qt.vector4d(w.k.stormBody, w.k.crests.stormSmall, w.k.glint.far, w.mode.crestFar)
        property vector4d shore: w.shoreLine
        property vector4d look: Qt.vector4d(w.k.crests.middleSteep, w.k.crests.smallSteep, w.k.crests.mirrors, w.k.crests.shade)
        property vector4d lacy: Qt.vector4d(w.k.foamLook.freshMost, w.k.foamLook.breaksMost, w.k.foamLook.oldMost, w.k.foamLook.oldSeen)
        property vector3d flashSea: Qt.vector3d(w.flash.x, w.flash.y, w.flash.z).times(.16)      // lightning on the houses the sea mirrors
        property vector3d seaTint: { const t = w.k.nightTint, d = w.k.dayTint, n = w.light.night, s = J.smooth(3, 20, w.light.sunHeight)*(1 - w.light.cover*w.light.cover), m = i => (1 + (t[i] - 1)*n)*(1 + (d[i] - 1)*s); return Qt.vector3d(m(0), m(1), m(2)); }      // by day the open sea is far darker than the sky over it
        property vector4d crests: Qt.vector4d(w.k.crests.middle, w.k.crests.small, w.k.crests.fades, w.k.crests.smallFades)
        property vector4d rTown: w.town.rect; property var townS: w.town.shape
        property vector2d sweep: Qt.vector2d(w.k.foamLook.along, w.k.foamLook.across)
        property vector4d surf: Qt.vector4d(w.k.surf.reach, w.k.surf.waves, w.k.surf.wet, w.k.surf.white)
        property vector4d train: w.train; property real slant: w.slant; property vector3d stirred: { const s = w.k.surge.stirred, a = J.smooth(.1, .9, w.surfHs); return Qt.vector3d(s[0]*a, s[1]*a, s[2]*a); }
        property vector2d lee: Qt.vector2d(w.k.shelterLength, w.k.shelter)
        property var solidT: solid
        property var w0: wa
        property var w1: wb
        property var w2: wc
        property var lowT: w.sky.low
        property var domeT: w.sky.dome
        property var mir0: mir0
        property var mir1: mir1
        property var mir2: mir2
        property var mir3: mir3
        property var shadeT: w.clouds.shade
        property var cnoise: w.clouds.noise
        property var foamA: foamA
        property var foamB: foamB
        property var foamT: lace
    }
    Pass { id: out; w: fx.width; h: fx.height; sourceItem: fx }
}
