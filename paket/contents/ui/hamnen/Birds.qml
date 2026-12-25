import QtQuick
import "../../settings/motion.js" as MO
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "light.js" as J

// Now and then a few gulls cross the view: one group at a time, minutes apart, by day and dusk, not in hard rain or a gale. Nothing is drawn in between.
Item {
    id: bi
    required property var rum
    required property var light
    anchors.fill: parent
    readonly property var cfg: MO.motion.birds
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property real focal: 1920/Math.tan(V.view.hfov*Math.PI/360)
    readonly property real camZ: V.view.horizon*2160           // the row of the horizon, near enough for a bird
    readonly property var f: K.look.film
    readonly property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
    readonly property vector4d colour: Qt.vector4d(f.warmKnee, f.warmRoom, f.coolKnee, f.coolRoom)
    readonly property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = 1 - light.cover*light.cover, m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
    readonly property vector3d tint: light.skyAmb.plus(light.sunIll.times(light.sunShare*cfg.sun))
    property var flock: null
    Shown { id: want; name: "birds"; rum: bi.rum; onChanged: { bi.flock = null; bi.birds = []; bi.wait = -1; if (want.on) bi.start(.25); } }
    opacity: want.level
    property var birds: []                                     // {x, y, half, lift} in frame px
    property real wait: -1
    function rnd(a) { return a[0] + (a[1] - a[0])*Math.random(); }
    function fit() { return light.sunHeight > cfg.sunLowest && light.rain < cfg.rainMost && light.windNow < cfg.windMost; }
    function start(at) {
        const d = rnd(cfg.distance), k = focal/d, n = Math.round(rnd(cfg.count)), dir = Math.random() < .5 ? 1 : -1, list = [];
        for (let i = 0; i < n; i++) list.push({back: i ? i*rnd([2, 6])*k : 0, side: i ? rnd([-4, 4])*k : 0, phase: rnd([0, 6.28]), rate: rnd(cfg.beats), glide: rnd([0, 20])});
        const v = rnd(cfg.speed)*k, span = 3840 + 200 + Math.max(...list.map(b => b.back));
        flock = {dir: dir, v: v, k: k, y: camZ + k*(V.view.z - rnd(cfg.height)), s: at*span, span: span, list: list, t: 0};
    }
    function step(dt) {
        if ((" " + (rum.mode.off || "") + " ").includes(" birds ") || want.off) return;
        if ((rum.prov ?? ({})).flyg !== undefined) { if (!flock) start(.45); }
        else {
            if (wait < 0) wait = rnd(cfg.every);
            if (!flock) { wait -= dt; if (wait <= 0) { wait = rnd(want.on ? [3, 10] : cfg.every); if (want.on || fit()) start(0); } }
        }
        if (!flock) { if (birds.length) birds = []; return; }
        const F = flock; F.t += dt; F.s += F.v*dt;
        if (F.s > F.span) { flock = null; birds = []; return; }
        birds = F.list.map(b => {
            const x0 = F.s - 100 - b.back, gliding = Math.sin((F.t + b.glide)*.55) > .35;
            b.phase = (b.phase + dt*b.rate*6.2831853) % 6.2831853;
            b.amp = (b.amp ?? 1) + ((gliding ? 0 : 1) - (b.amp ?? 1))*(1 - Math.exp(-dt/.4));
            return {x: F.dir > 0 ? x0 : 3840 - x0, y: F.y + b.side + Math.sin(F.t*.5 + b.glide)*1.5*F.k, half: cfg.span/2*F.k, far: focal/F.k, lift: .06 + b.amp*(.34*Math.sin(b.phase) + .04)};
        });
    }
    Connections { target: bi.rum; function onBild(dt) { bi.step(dt); } function onTvingad() { bi.flock = null; bi.step(0); } }
    Repeater {
        model: bi.cfg.count[1]
        ShaderEffect {
            required property int index
            readonly property var b: bi.birds[index] ?? null
            visible: b !== null
            readonly property real half: b ? b.half : 1
            x: b ? (b.x - half - 2 - 1920)*bi.zoom + bi.width/2 : 0; y: b ? bi.height - (2160 - b.y + half + 2)*bi.zoom : 0
            width: size.x*bi.zoom; height: size.y*bi.zoom
            opacity: b ? Math.exp(-3.912/bi.light.vis*b.far) : 0
            property real kind: 1
            property real beat: 0
            property real lift: b ? b.lift : 0
            property real fly: 0
            property vector2d size: Qt.vector2d(2*half + 4, 2*half + 4)
            property vector2d cloth: Qt.vector2d(half, 0)
            property vector2d at: Qt.vector2d(half + 2, half + 2)
            property vector3d tint: bi.tint
            property vector3d balance: bi.balance
            property vector4d curve: bi.curve
            property vector4d colour: bi.colour
            blending: true
            vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/flag.frag.qsb")
        }
    }
}
