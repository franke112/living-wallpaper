import QtQuick
import "../../settings/motion.js" as MO
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "light.js" as J

// Rain, snow and the drops on the window glass, over the finished picture. Numbers: settings/motion.js (fall, drops). Nothing is drawn when it is dry.
// Every drop of the air is a quad of its own (fall.vert): the graphics card pays only for the pixels of the drops, one draw call for each depth.
Item {
    id: fall
    required property var rum
    required property var light
    required property var mode
    property var noise: null                                   // the clouds' noise (Clouds.qml), for the sheets of rain further off
    property vector4d flash: Qt.vector4d(0, 0, 0, 0)           // lightning: it lights every drop on its way
    property var behind: null                                  // the finished picture without rain (the last pass): what a drop on the glass shows
    anchors.fill: parent
    readonly property var cfg: MO.motion.fall
    readonly property var glass: MO.motion.drops
    readonly property bool full: mode.fps > 40
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property vector4d place: Qt.vector4d(zoom, width/2 - 1920*zoom, height - 2160*zoom, 0)
    readonly property real focal: 1920/Math.tan(V.view.hfov*Math.PI/360)
    readonly property vector2d camRight: { const a = (V.view.heading + 90)*Math.PI/180; return Qt.vector2d(Math.sin(a), Math.cos(a)); }
    // the film curve and white balance, as in the last pass
    readonly property var f: K.look.film
    readonly property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    readonly property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    readonly property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    property var near: null                                    // [r, g, b]: a town whose lamps light the drops near us more than they light its sky
    function radiance(c, close) { const a = light.skyAmb, g = close && near ? Qt.vector3d(near[0], near[1], near[2]).times(light.lampsOn*light.exposure) : light.glow; return Qt.vector3d(a.x*c.light + g.x*c.glow, a.y*c.light + g.y*c.glow, a.z*c.light + g.z*c.glow); }
    property real now: 0
    function off(name) { return (" " + (mode.off || "") + " ").includes(" " + name + " "); }     // tests/passes.sh

    component Sheet: ShaderEffect {
        id: s
        required property var depth
        required property var sort                             // cfg.rain or cfg.snow
        required property int index
        property bool hits: false                              // where the drops land
        required property real amount                          // light.rain or light.snow
        anchors.fill: parent
        visible: amount > .015 && (!depth.full || fall.full) && !fall.off("rain")
        blending: true
        vertexShader: Qt.resolvedUrl("../../shaders/fall.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/fall.frag.qsb")
        mesh: GridMesh { resolution: Qt.size(4*s.depth.count - 1, 1) }
        readonly property bool snowy: sort === fall.cfg.snow
        property real n: depth.count
        property real share: Math.min(1, .10 + .90*Math.pow(amount, 1.6))
        property real seed: index*7 + (snowy ? 100 : 1)
        property real kind: hits ? 2 : snowy ? 1 : 0
        property real time: fall.now
        property real horizon: V.view.horizon*2160
        property real skyShare: fall.cfg.skyShare
        property vector2d off
        property vector2d dir: Qt.vector2d(0, 1)
        property real curtainPhase: 0
        property vector4d size: Qt.vector4d(sort.speed*fall.focal/depth.distance*(snowy ? fall.cfg.shutter : sort.shutter), depth.width, depth.alpha*Math.min(1, amount/.15), fall.cfg.skyBand)
        property vector4d place: fall.place
        property vector4d wave: Qt.vector4d(snowy ? sort.sway*fall.focal/depth.distance : 0, sort.curtains, curtainPhase, sort.curtainLength)
        property vector3d tint: fall.radiance(sort, true)
        property vector3d flash: Qt.vector3d(fall.flash.x, fall.flash.y, fall.flash.z).times(fall.cfg.flash)
        property vector3d balance: fall.balance
        property vector4d curve: fall.curve
        property vector4d colour: fall.colour
        function step(dt) {
            const w = fall.light.windTo, across = (w.x*fall.camRight.x + w.y*fall.camRight.y)*fall.light.windNow*fall.cfg.windShare, k = fall.focal/depth.distance;
            const vx = across*k, vy = sort.speed*k, wrap = x => ((x % 16) + 16) % 16;
            off = Qt.vector2d(wrap(off.x + vx*dt/4140), wrap(off.y + vy*dt/2460));
            const d = Qt.vector2d(vx, vy).normalized(); dir = d;
            curtainPhase = (curtainPhase + (vx*dt)*6.2831853/sort.curtainLength) % 628.31853;
        }
        Component.onCompleted: step(Math.random()*30)
    }
    readonly property var veil: cfg.rain.veil
    Fx { id: fV; width: 640; height: 360; name: "veil"
        property real time: fall.light.time; property real much: J.smooth(veil_.from, veil_.to, fall.light.rain); property real lean: 0; property real horizon: V.view.horizon*2160; property vector3d tint: fall.radiance(fall.cfg.rain).times(veil_.light); property real sweep: 0; property vector3d flash: Qt.vector3d(fall.flash.x, fall.flash.y, fall.flash.z).times(fall.cfg.flash)
        property vector3d balance: fall.balance; property vector4d curve: fall.curve; property vector4d colour: fall.colour; readonly property var veil_: fall.veil; property vector4d look: Qt.vector4d(veil_.thick, veil_.spray, veil_.flash, 0); property var cnoise: fall.noise
        function step(dt) { const w = fall.light.windTo, across = (w.x*fall.camRight.x + w.y*fall.camRight.y)*fall.light.windNow*fall.cfg.windShare; lean = Math.max(-.9, Math.min(.9, across/fall.cfg.rain.speed)); sweep = (sweep + across*veil_.sweep*dt) % 1000; } }
    Pass { id: pV; w: 640; h: 360; format: ShaderEffectSource.RGBA8; sourceItem: fV; visible: fall.noise !== null && fV.much > .01 && !fall.off("rain"); x: fall.place.y; y: fall.place.z; width: 3840*fall.zoom; height: 2160*fall.zoom }
    Repeater { model: [cfg.rain.hits]; id: hitSheets; Sheet { required property var modelData; hits: true; depth: modelData; sort: fall.cfg.rain; amount: Math.max(0, fall.light.rain - .25) } }
    Repeater { id: rainSheets; model: fall.cfg.rain.layers; Sheet { required property var modelData; depth: modelData; sort: fall.cfg.rain; amount: fall.light.rain } }
    Repeater { id: snowSheets; model: fall.cfg.snow.layers; Sheet { required property var modelData; depth: modelData; sort: fall.cfg.snow; amount: fall.light.snow } }

    // ---- the glass
    property real wetGlass: 0                                  // 0..1: rises in the rain, gone 20 minutes after it
    property var runners: []
    function raining() { return light.rain > glass.rainFrom; }
    ShaderEffectSource { id: seen; sourceItem: drops.visible ? fall.behind : null; live: false; visible: false; smooth: true; mipmap: true; textureSize: Qt.size(960, 540); width: 1; height: 1 }
    property real seenAge: 1e9
    property bool seenLit: false                               // the drops still show a flash
    ShaderEffect {
        id: drops
        anchors.fill: parent
        visible: fall.behind !== null && fall.wetGlass > .01 && !fall.off("drops")
        blending: true
        vertexShader: Qt.resolvedUrl("../../shaders/drops.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/drops.frag.qsb")
        mesh: GridMesh { resolution: Qt.size(4*(fall.glass.count + 8) - 1, 1) }
        property real n: fall.glass.count + 8
        property real wet: fall.wetGlass
        property real seed: 11
        property vector2d area: Qt.vector2d(width, height)
        property vector2d radii: Qt.vector2d(fall.glass.radius[0], fall.glass.radius[1])
        property vector4d place: Qt.vector4d(fall.place.x, fall.place.y, fall.place.z, V.view.horizon)
        property vector4d run0; property vector4d run1; property vector4d run2; property vector4d run3
        property vector4d tail0; property vector4d tail1; property vector4d tail2; property vector4d tail3
        property var behind: seen
        onVisibleChanged: if (visible) fall.seenAge = 1e9
    }
    // a drop that has grown heavy runs a little, stops, runs on, and leaves a thin wet track
    function run(dt) {
        const G = glass, rnd = (a, b) => a + (b - a)*Math.random();
        for (let i = 0; i < G.runners; i++) {
            let r = runners[i];
            if (!r) r = runners[i] = {wait: rnd(1, G.runEvery[1]), life: 0};
            if (r.life <= 0) {
                if (raining() && wetGlass > .3) r.wait -= dt*(1 + 7*light.rain*light.rain);
                if (r.wait <= 0) Object.assign(r, {wait: rnd(G.runEvery[0], G.runEvery[1]), life: 1, x: rnd(.04, .96), y: rnd(.02, .7), top: 0, v: 0, to: rnd(G.runSpeed[0], G.runSpeed[1]), hold: 0, end: rnd(.12, .4), r: rnd(.75, 1.05)*G.radius[1]}), r.top = r.y, r.from = r.y;
            } else {
                if (r.y - r.from < r.end) {
                    r.hold -= dt; if (r.hold < -rnd(.6, 4)) { r.hold = rnd(.2, 2.5); r.to = rnd(G.runSpeed[0], G.runSpeed[1]); }
                    r.v += ((r.hold > 0 ? 0 : r.to) - r.v)*(1 - Math.exp(-dt/.25));
                    r.y += r.v*dt/2160; r.x += Math.sin(r.y*90 + i)*r.v*dt*.12/3840;
                    r.top = Math.max(r.top, r.y - .09);
                } else {                                       // it stays where it stopped; the track dries first
                    r.top += (r.y - r.top)*(1 - Math.exp(-dt/6)); r.life -= dt/40;
                }
            }
            const on = r.life > 0 ? Math.min(1, r.life*4) : 0;
            drops["run" + i] = on ? Qt.vector4d(r.x, r.y, r.r, on) : Qt.vector4d(0, 0, 0, 0);
            drops["tail" + i] = on ? Qt.vector4d(r.x, r.top, r.y - r.r*.8/2160, on*Math.min(1, (r.y - r.top)*60)) : Qt.vector4d(0, 0, 0, 0);
        }
    }
    function soak() { wetGlass = raining() ? 1 : 0; runners = []; seenAge = 1e9; }
    Component.onCompleted: soak()
    Connections { target: fall.light; function onJumped() { fall.soak(); } }
    Connections {
        target: fall.rum
        function onBild(dt) {
            fall.now = fall.light.time;
            for (const r of [rainSheets, snowSheets]) for (let i = 0; i < r.count; i++) { const s = r.itemAt(i); if (s && s.visible) s.step(dt); }
            if (pV.visible) { fV.step(dt); pV.scheduleUpdate(); }
            const G = fall.glass;
            if (fall.raining()) fall.wetGlass = Math.min(1, fall.wetGlass + dt/G.wetUp*Math.min(1, fall.light.rain*1.6));
            else if (fall.wetGlass > 0) fall.wetGlass = Math.max(0, fall.wetGlass - dt/G.dry);
            if (drops.visible) {
                fall.run(dt);
                fall.seenAge += dt; if (fall.seenAge > G.behindEvery || fall.flash.x > 0 || fall.seenLit) { fall.seenAge = 0; fall.seenLit = fall.flash.x > 0; seen.scheduleUpdate(); }
            }
        }
    }
}
