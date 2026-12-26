import QtQuick
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "../../settings/wonders.js" as Wo
import "light.js" as J
// Pass 1 and 3: the air's tables, the clear sky of the picture, the whole sky as a dome, its light on things, and a small soft sky for the water to mirror.
Item {
    id: s
    property var light
    property var mode
    property var clouds
    property var moonMap                                                               // drawn into a corner of the clear sky, for final.frag
    onMoonMapChanged: pC.scheduleUpdate()
    readonly property vector4d cam: Qt.vector4d(V.view.width/2/Math.tan(V.view.hfov*Math.PI/360), V.view.heading*Math.PI/180, V.view.horizon*V.view.height, V.view.z)
    readonly property vector4d part: Qt.vector4d(0, 0, 3840, 1476)                     // the piece of the picture that is sky
    readonly property real moonOn: light.moonDir.z > -.04 && light.sunHeight < 4 ? Math.min(1, (4 - light.sunHeight)/6) : 0
    readonly property alias airT: pT
    readonly property alias skyS: pS
    readonly property alias skyM: pM
    property var wonders                                                               // Wonders.qml: while something great happens the clear sky and the dome are those with it in
    readonly property bool grand: !!wonders && wonders.grand
    readonly property var clear: grand ? pW : pC
    readonly property var dome: grand ? pX : pD
    readonly property alias sh: pH
    readonly property alias low: pL
    readonly property real vis: Math.max(light.vis, K.look.air.skyVisMin)
    readonly property real rosy: { const o = K.look.air.ozone; return o.share*(1 - J.smooth(o.full, o.from, light.sunDir.z))*J.smooth(o.gone, o.until, light.sunDir.z); }     // how much of a low sun's sky is as film sees it
    readonly property vector3d ozone: { const o = K.look.air.ozone, m = i => J.mix(o.eye[i], o.film[i], rosy)*1e-6; return Qt.vector3d(m(0), m(1), m(2)); }
    property real visMade: 0
    property real rosyMade: 0
    property real wait: 0
    property real waitLow: 0
    property int turn: 0
    function all() { for (const p of [pT, pU, pS, pM, pC, pD]) p.scheduleUpdate(); if (grand) { slow = 0; wonder(); } pH.scheduleUpdate(); pL.scheduleUpdate(); visMade = light.vis; rosyMade = rosy; wait = 0; turn = 0; }
    function beat(dt) {                                                                 // one small table a time, in turn
        wait += dt; waitLow += dt*1000;
        if (wait > mode.skyEvery/8) {
            wait = 0; const i = turn; turn = (turn + 1) % 8;
            if (i === 0) { if (Math.abs(light.vis/Math.max(visMade, 1) - 1) > .01 || Math.abs(rosy - rosyMade) > .002) { visMade = light.vis; rosyMade = rosy; pT.scheduleUpdate(); pU.scheduleUpdate(); } }
            else if (i === 1) pS.scheduleUpdate(); else if (i === 2) { if (moonOn > 0) pM.scheduleUpdate(); } else if (i === 3) pC.scheduleUpdate(); else if (i === 5) pD.scheduleUpdate(); else if (i === 6) pH.scheduleUpdate();
        }
        if (waitLow > (grand ? Math.min(mode.reflectEvery, wonders.every) : mode.reflectEvery)) { waitLow = 0; if (grand) wonder(); pL.scheduleUpdate(); }
    }
    onGrandChanged: if (grand) wonder()
    property int slow: 0
    function wonder() {
        if (wonders.beams > .001 && slow % 4 === 0) pR.scheduleUpdate();
        if (wonders.aurora > .001) pA.scheduleUpdate(); pW.scheduleUpdate(); if (slow++ % 8 === 0 || wonders.sudden) { pX.scheduleUpdate(); pH.scheduleUpdate(); }
    }
    Fx { id: fT; width: 256; height: 64; name: "airtrans"; property real vis: s.vis; property vector3d ozone: s.ozone }
    Pass { id: pT; w: 256; h: 64; sourceItem: fT }
    Fx { id: fU; width: 128; height: 32; name: "airmulti"; property real vis: s.vis; property vector3d ozone: s.ozone; property var airT: pT }
    Pass { id: pU; w: 128; h: 32; sourceItem: fU }
    component Table: Fx { width: 256; height: 128; name: "airsky"; property real vis: s.vis; property vector3d ozone: s.ozone; property real lampZ; property vector3d lamp; property var airT; property var airM }
    Table { id: fS; airT: pT; airM: pU; lampZ: s.light.sunDir.z; lamp: s.light.sunTop.times(J.table(K.look.air.twilight.sunHeight, K.look.air.twilight.gain, s.light.sunHeight)) }
    Pass { id: pS; w: 256; h: 128; sourceItem: fS }
    Table { id: fM; airT: pT; airM: pU; lampZ: s.light.moonDir.z; lamp: s.light.moonTop.times(K.look.air.moonSky) }
    Pass { id: pM; w: 256; h: 128; sourceItem: fM }
    SkyFx { id: fC; width: 960; height: 738; name: "clearpic"; light: s.light; sky: s; clouds: s.clouds; property var moonT: s.moonMap }
    Pass { id: pC; w: 960; h: 738; sourceItem: fC }
    SkyFx { id: fD; width: 256; height: 128; name: "dome"; light: s.light; sky: s; clouds: s.clouds; dome: 1 }
    Pass { id: pD; w: 256; h: 128; sourceItem: fD; mipmap: true; wrapMode: ShaderEffectSource.RepeatHorizontally }
    Fx { id: fH; width: 4; height: 1; name: "skylight"; property var domeT: s.dome }
    Pass { id: pH; w: 4; h: 1; sourceItem: fH; smooth: false }
    component Grand: Fx {
        property var w: s.wonders; property real time: s.light.time; property vector4d cam: s.cam; property vector4d part: s.part; property vector4d kinds: w ? w.kinds : Qt.vector4d(0, 0, 0, 0); property vector4d strike: w ? w.strike : Qt.vector4d(0, 0, 0, 1); property vector4d strike2: w ? w.strike2 : Qt.vector4d(0, 0, 0, 1)
        property vector4d moods: w ? w.moods : Qt.vector4d(0, 0, 0, 0); property vector3d sunDir: s.light.sunDir; property real bloom: w && w.glowing ? 1 : 0; property vector3d bowTo: w ? w.bowTo : Qt.vector3d(0, 0, -1); property real veil: s.light.cover; property vector3d beamCol: w ? w.beamCol : Qt.vector3d(0, 0, 0); property real fire: w ? w.fire : 1
        property var cnoise: s.clouds.noise; property var auroraT: pA; property vector2d gale: w && w.thunder ? Qt.vector2d(w.say.thunder.gale[0], w.say.thunder.gale[1]) : Qt.vector2d(1, 1)      // a thunderstorm's clouds: how dark, how light
    }
    Item { id: curtains; width: 960; height: 369
        Repeater { model: s.wonders && s.wonders.aurora > .001 ? Wo.wonders.aurora.curtains : []
            ShaderEffect { required property var modelData; anchors.fill: parent; blending: true; mesh: GridMesh { resolution: Qt.size(320, 4) } vertexShader: Qt.resolvedUrl("../../shaders/aurora.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/aurora.frag.qsb")
                readonly property var m: modelData; property real time: s.light.time; property vector4d cam: s.cam; property vector4d part: s.part; property vector4d size: Qt.vector4d(width, height, 0, 0); property vector4d line: Qt.vector4d(m.line[0], m.line[1], m.line[2], m.line[3]); property vector4d fold: Qt.vector4d(m.fold[0], m.fold[1], m.fold[2], m.fold[3]); property vector4d look: Qt.vector4d(m.look[0], m.look[1], m.look[2], m.look[3]); property var cnoise: s.clouds.noise }
        }
    }
    Pass { id: pA; w: 960; h: 369; sourceItem: curtains; mipmap: true }
    Grand { id: fW; width: 960; height: 738; name: "wonder"; property var clearT: pC; property var raysT: pR; readonly property var o: s.wonders; property vector4d smokeLight: o ? o.smokeLight : Qt.vector4d(0, 0, 0, 1); property vector4d lightAt: o ? Qt.vector4d(o.flashAt.x, o.flashAt.y, 0, 0) : Qt.vector4d(0, 0, 0, 0); property vector4d puff0: o ? o.puff(0) : Qt.vector4d(0, 0, 1, 0); property vector4d puff1: o ? o.puff(1) : puff0; property vector4d puff2: o ? o.puff(2) : puff0; property vector4d puff3: o ? o.puff(3) : puff0; property vector4d puff4: o ? o.puff(4) : puff0; property vector4d puff5: o ? o.puff(5) : puff0; property var glowT: s.wonders ? s.wonders.glow : pR }
    Pass { id: pW; w: s.grand ? 960 : 4; h: s.grand ? 738 : 4; sourceItem: fW }
    Grand { id: fX; width: 256; height: 128; name: "wonderdome"; property var domeT: pD }
    Pass { id: pX; w: s.grand ? 256 : 4; h: s.grand ? 128 : 4; sourceItem: fX; mipmap: true; wrapMode: ShaderEffectSource.RepeatHorizontally }
    Fx { id: fR; width: 480; height: 185; name: "beams"; property real time: s.light.time; property vector4d cam: s.cam; property vector4d part: s.part; property vector3d sunDir: s.light.sunDir; property vector4d kinds: fW.kinds; property vector4d moods: fW.moods; property vector3d bowTo: fW.bowTo; property var cnoise: s.clouds.noise; property var auroraT: pA }
    Pass { id: pR; w: 480; h: 185; sourceItem: fR }
    Low { id: fL; width: 960; height: 369; clearT: s.clear; glowT: fW.glowT; shine: fW.bloom*(s.wonders ? s.wonders.shine : 1) }
    component Low: Fx {
        name: "skylow"; property real shine: 0; property var glowT: pH; property vector4d skyPart: s.part; property vector4d cam: s.cam; property var clearT; property var cloudA: s.clouds.keyA; property var cloudB: s.clouds.keyB; property var cnoise: s.clouds.noise
        property vector4d slotA: s.clouds.slotA; property vector4d slotB: s.clouds.slotB; property vector4d slotK: s.clouds.slotK; property vector4d live: s.clouds.live
    }
    Pass { id: pL; w: 960; h: 369; sourceItem: fL; mipmap: true }
}
