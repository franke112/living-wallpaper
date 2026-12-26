import QtQuick
import "../../settings/motion.js" as MO
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "people.js" as P
import "light.js" as J
import "../../assets/hamnen/lights.js" as Lit

// A few people on the walk along the water, never more than `most` at a time. Who is out depends on the hour and the weather (settings/motion.js, people).
Item {
    id: pe
    required property var rum
    required property var light
    required property var town
    anchors.fill: parent
    readonly property var cfg: MO.motion.people
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property var walk: P.walk(cfg, V.view)
    readonly property var f: K.look.film
    readonly property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    readonly property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    readonly property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    readonly property vector3d lampLight: { const t = K.look.town, k = cfg.lampLight*light.exposure*light.street*t.lampGain, c = t.lampTint; return Qt.vector3d(c[0]*k, c[1]*k, c[2]*k); }
    property var groups: []
    Shown { id: want; name: "people"; rum: pe.rum; onChanged: { pe.started = false; pe.step(0); } }
    opacity: want.level
    property var people: []
    property bool started: false
    property real rest: 0
    function step(dt) {
        if ((" " + (rum.mode.off || "") + " ").includes(" people ") || want.off) { if (people.length) people = []; return; }
        const d = new Date(rum.nu()), forced = (rum.prov ?? ({})).folk, now = {hour: light.hour, free: J.free(d), temp: light.temp, rain: light.rain, snow: light.snow, storm: light.storm, wind: Math.max(light.wind, light.windNow)};
        if (forced !== undefined) now.hour = 14, now.rain = now.snow = now.storm = now.wind = 0, now.temp = 30;
        const first = !started || dt > 20; started = true;
        groups = P.step(cfg, walk, groups, now, Math.min(dt, 1), first, Math.random);
        if (want.on) P.fill(cfg, walk, groups, now, first, Math.random);
        const list = []; let i = 0;
        for (const g of groups) for (const p of g.list) {
            const q = P.at(walk, Math.max(-3, g.s - g.dir*p.back)), near = 1.5*p.side; let lamp = 0; for (const l of Lit.walk) { const r = (l[0] - q.e)*(l[0] - q.e) + (l[1] - q.n)*(l[1] - q.n); if (r < 2500) lamp += 1/(r + 8); }
            list.push({x: q.x, y: q.y + near*.25, m: q.m, d: q.d, tall: p.tall, phase: p.phase, go: g.go ?? 1, kind: g.kind, dir: g.dir*q.way, squeeze: .35 + .65*q.across, hat: p.hat, wide: p.wide, umbrella: p.umbrella, dog: p.dog, coat: p.coat, legs: p.legs, lamp: lamp});
        }
        people = list;
    }
    Connections { target: pe.light; function onJumped() { pe.started = false; } }            // the first weather came: nobody goes out in a storm because the scene began without one
    Connections { target: pe.rum; function onBild(dt) { pe.step(dt); } function onTvingad() { pe.started = false; pe.step(0); } }
    Repeater {
        model: pe.cfg.most
        ShaderEffect {
            required property int index
            readonly property var b: pe.people[index] ?? null
            readonly property real k: b ? b.m : 1
            readonly property vector2d box: Qt.vector2d(b && b.dog ? 3.6 : b && b.kind === 2 ? 2.2 : 1.8, 2.7)
            visible: b !== null
            width: box.x*k*(b ? b.squeeze : 1)*pe.zoom; height: box.y*k*pe.zoom
            x: b ? (b.x - 1920)*pe.zoom + pe.width/2 - width/2 : 0; y: b ? pe.height - (2160 - b.y)*pe.zoom - height + .25*k*pe.zoom : 0
            opacity: b ? Math.exp(-3.912/pe.light.vis*b.d) : 0
            property real phase: b ? b.phase : 0
            property real go: b ? b.go : 0
            property real kind: b ? b.kind : 0
            property vector2d size: box
            property real m: k*pe.zoom
            property real scale: b ? b.tall/1.75 : 1
            property vector4d body: b ? Qt.vector4d(b.hat, b.wide, b.umbrella, b.dog) : Qt.vector4d(0, 1, 0, 0)
            function v3(c, l) { return Qt.vector3d(c[0]*l, c[1]*l, c[2]*l); }
            property vector3d coat: b ? v3(b.coat, 1) : Qt.vector3d(0, 0, 0)
            property vector3d legs: b ? v3(b.legs, 1) : Qt.vector3d(0, 0, 0)
            property vector3d sky: pe.light.skyAmb
            property vector3d sun: pe.light.sunIll.times(pe.light.sunShare*pe.cfg.sun)
            property vector3d lamp: pe.lampLight.times(b ? b.lamp : 0)
            property vector3d balance: pe.balance
            property vector4d curve: pe.curve
            property vector4d colour: pe.colour
            property vector4d rTown: pe.town.rect
            property vector4d box4: Qt.vector4d(b ? b.x - width/2/pe.zoom : 0, b ? b.y - height/pe.zoom + .25*k : 0, width/pe.zoom, height/pe.zoom)
            property vector2d far: Qt.vector2d(b ? b.d : 0, b && b.dir < 0 ? -1 : 1)
            property var townS: pe.town.shape
            transform: Scale { origin.x: width/2; xScale: b && b.dir < 0 ? -1 : 1 }
            blending: true
            vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/person.frag.qsb")
        }
    }
}
