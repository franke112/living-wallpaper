import QtQuick
import "../../settings/motion.js" as MO
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "planes.js" as P
import "light.js" as J

// Aeroplanes to and from Kastrup (planes.js, settings/motion.js planes): a few at a time, small and slow; the tower and the bridge stand in front of them.
Item {
    id: pl
    required property var rum
    required property var light
    required property var town
    required property var bridge
    required property var sky
    required property var clouds
    anchors.fill: parent
    property var cfg: MO.motion.planes                                                    // another place has its own (settings/places.js planes)
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property var f: K.look.film
    readonly property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    readonly property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    readonly property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    readonly property real lampsOn: J.smooth(6, -4, light.sunHeight)
    property var list: []
    Shown { id: want; name: "planes"; rum: pl.rum; onChanged: { pl.list = []; pl.step(0); } }
    opacity: want.level
    property var planes: []
    property real skip: 0
    function step(dt) {
        if ((" " + (rum.mode.off || "") + " ").includes(" planes ") || want.off) { if (planes.length) planes = []; return; }
        const d = new Date(rum.nu()), force = (rum.prov ?? ({})).plan;
        if (force !== undefined) { if (!list.length) list = Object.keys(cfg.tracks).filter((n, i) => force >= 9 || i === Math.round(force)).map(n => Object.assign(P.start(cfg, n, () => .5), {u: cfg.tracks[n].show, age: 0})); for (const p of list) p.age += 0, p.beat += dt; }
        else if (want.on) { list = P.busy(cfg, list, Math.min(dt, 1), !list.length, Math.random); for (const p of list) p.beat += dt; }
        else if (dt > 20) list = []; else { list = P.step(cfg, list, {hour: light.hour, from: light.from}, Math.min(dt, 1), Math.random); for (const p of list) p.beat += dt; }
        if (!list.length) { if (planes.length) planes = []; return; }
        const now = {vis: Math.max(200, light.vis), base: light.cloudBase, fog: light.fog};
        planes = list.map(p => Object.assign(P.seen(cfg, V.view, p, now), {beat: p.beat, line: p.trail})).filter(s => s.x > -60 && s.x < 3900 && s.y > -40 && s.y < 1440 && s.air > .01);
    }
    Connections { target: pl.rum; function onBild(dt) { pl.step(dt); } function onTvingad() { pl.list = []; pl.step(0); } }
    Repeater {
        model: 8
        ShaderEffect {
            required property int index
            readonly property var b: pl.planes[index] ?? null
            // the white line: behind an aeroplane high up, `line` km long, only against a sky that is not covered, by day
            readonly property vector2d behind: { if (!b || b.height < 8000 || !b.line) return Qt.vector2d(0, 0); const n = Math.hypot(b.dir[0], b.dir[1]), k = b.line*1000; const a = V.view.heading*Math.PI/180, r = (b.dir[0]*Math.cos(a) - b.dir[1]*Math.sin(a))/n; return Qt.vector2d(-r*k*b.k, (b.y - 1447)*0 + b.tail[1]/Math.max(.01, Math.hypot(b.tail[0], b.tail[1]))*k*b.k*.25); }
            readonly property bool lined: behind.length() > 20
            readonly property real x0: b ? Math.min(b.x - 40, b.x + behind.x - 10) : 0
            readonly property real y0: b ? Math.min(b.y - 30, b.y + behind.y - 10) : 0
            visible: b !== null
            property vector4d box: b ? Qt.vector4d(x0, y0, Math.max(b.x + 40, b.x + behind.x + 10) - x0, Math.max(b.y + 30, b.y + behind.y + 10) - y0) : Qt.vector4d(0, 0, 1, 1)
            x: (box.x - 1920)*pl.zoom + pl.width/2; y: pl.height - (2160 - box.y)*pl.zoom; width: box.z*pl.zoom; height: box.w*pl.zoom
            property real above: b ? b.above : 0
            property real air: b ? b.air*(1 - pl.lampsOn*(1 - (pl.cfg.nightHull ?? 1))) : 0
            property real lampsOn: b ? pl.lampsOn*Math.pow(b.air, .35)*Math.min(1, 24000/b.far + .25) : 0
            property real beat: b ? b.beat : 0
            property vector4d hull: b ? Qt.vector4d(b.nose[0], b.nose[1], b.tail[0], b.tail[1]) : Qt.vector4d(0, 0, 0, 0)
            property vector4d wing: b ? Qt.vector4d(b.left[0], b.left[1], b.right[0], b.right[1]) : Qt.vector4d(0, 0, 0, 0)
            property vector4d finAt: b ? Qt.vector4d(b.fin[0], b.fin[1], b.x, b.y) : Qt.vector4d(0, 0, 0, 0)
            property vector4d trail: Qt.vector4d(behind.x, behind.y, lined ? .55*(1 - pl.lampsOn)*(1 - J.smooth(.7, .95, pl.light.cover)) : 0, b ? Math.max(.38, 2.0*(b.big ? 1.45 : 1)*b.k) : 1)
            property vector4d lamps: b ? Qt.vector4d(b.landing, b.port, b.astern, .85 + .25*b.landing) : Qt.vector4d(0, 0, 0, 1)
            property vector3d tint: pl.light.skyAmb
            property vector3d sun: pl.light.sunIll.times(pl.light.sunShare)
            property vector3d balance: pl.balance
            property vector4d curve: pl.curve
            property vector4d colour: pl.colour
            property vector4d rTown: pl.town.rect
            property vector4d rBridge: pl.bridge.rect
            property vector4d cam: pl.sky.cam
            property vector4d skyPart: pl.sky.part
            property vector4d slotA: pl.clouds.slotA; property vector4d slotB: pl.clouds.slotB; property vector4d slotK: pl.clouds.slotK; property vector4d live: pl.clouds.live
            property var clearT: pl.sky.clear
            property var cloudA: pl.clouds.keyA
            property var cloudB: pl.clouds.keyB
            property var cnoise: pl.clouds.noise
            property var townS: pl.town.shape
            property var bridgeS: pl.bridge.shape
            blending: true
            vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/plane.frag.qsb")
        }
    }
}
