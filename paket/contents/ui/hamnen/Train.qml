import QtQuick
import "../../assets/hamnen/meta.js" as M
import "../../settings/motion.js" as MO
import "../../settings/view.js" as V

// The bridge's traffic: a train on the lower deck every 10-20 minutes (from the clock), and after dark the lights of a few cars on the motorway. Into Vessels' strip.
Item {
    id: tr
    required property var vs
    readonly property var cfg: MO.motion.train
    readonly property var cars: MO.motion.cars
    readonly property var light: vs.light
    readonly property var rum: vs.rum
    property bool there: false
    property double since: 0
    Shown { id: want; name: "bridge"; rum: tr.rum; onChanged: tr.since = tr.rum.nu() }
    opacity: want.level
    anchors.fill: parent
    // the deck as eight points: x, y in the frame, metres along the deck, metres from the camera
    function deck(list) {
        if (!list || list.length < 8) return null;
        const all = [];
        let s = 0, last = null;
        for (const p of list) {
            const a = V.view.heading*Math.PI/180 + Math.atan((p[0] - 1920)/vs.focal), e = p[2]*Math.sin(a), n = p[2]*Math.cos(a);
            if (last) s += Math.hypot(e - last[0], n - last[1]);
            last = [e, n]; all.push({x: p[0], y: p[1], s: s, d: p[2]});
        }
        const k = [];
        for (let i = 0; i < 8; i++) k.push(all[Math.round(i*(all.length - 1)/7)]);
        const v = f => [Qt.vector4d(f(k[0]), f(k[1]), f(k[2]), f(k[3])), Qt.vector4d(f(k[4]), f(k[5]), f(k[6]), f(k[7]))];
        return {x: v(p => p.x), y: v(p => p.y), s: v(p => p.s), d: v(p => p.d), length: s,
                top: Math.min(...all.map(p => p.y)), bottom: Math.max(...all.map(p => p.y)), left: all[0].x, right: all[all.length - 1].x};
    }
    readonly property var rails: deck(M.meta.track)
    readonly property var motorway: deck(M.meta.road)
    readonly property vector2d seen: { const t = M.meta.trackVisible ?? [0, 3840]; return Qt.vector2d(t[0], t[1]); }
    function hash(n) { const v = Math.sin(n*12.9898)*43758.5453; return v - Math.floor(v); }
    property vector2d train
    property bool going: false
    // the train on the deck now: one leaves an end about every cfg.every minutes, a little early or late
    function now() {
        if (!rails) return null;
        if ((rum.prov ?? ({})).tag !== undefined) return {head: rails.length*cfg.forcedAt, len: cfg.lengths[1], dir: 1};
        if (want.on) { const len = cfg.lengths[1], v = cfg.speed[0], s = (rails.length*cfg.forcedAt + v*Math.abs(rum.nu() - since)/1000) % (rails.length + len + 600); return {head: s, len: len, dir: 1}; }      // to look at: one after the other
        const ms = rum.nu(), every = cfg.every*60000, n = Math.floor(ms/every);
        for (let k = n - 1; k <= n + 1; k++) {
            const t = k*every + (hash(k) - .5)*cfg.spread*60000, h = new Date(t).getHours();
            if (h >= cfg.quiet[0] && h < cfg.quiet[1]) continue;
            const v = cfg.speed[0] + (cfg.speed[1] - cfg.speed[0])*hash(k + 7), len = cfg.lengths[hash(k + 13) < .6 ? 0 : 1], s = v*(ms - t)/1000;
            if (s > 0 && s < rails.length + len) { const dir = hash(k + 21) < .5 ? 1 : -1; return {head: dir > 0 ? s : rails.length - s, len: len, dir: dir}; }
        }
        return null;
    }
    property vector2d gone
    property real density: 0
    readonly property real dusk: vs.dusk
    function step(dt) {
        const t = now();
        going = t !== null;
        if (t) train = Qt.vector2d(Math.min(t.head, t.head - t.dir*t.len), Math.max(t.head, t.head - t.dir*t.len));
        const wrap = cars.spacing*256;
        gone = Qt.vector2d((gone.x + cars.speed*dt) % wrap, (gone.y + cars.speed*1.04*dt) % wrap);      // the shader takes them in the two directions
        density = cars.density[new Date(rum.nu()).getHours()];
        there = !vs.off("train") && !want.off && (going || (dusk > 0 && motorway !== null));
    }
    component Deck: ShaderEffect {
        property var line
        property real kind: 0
        property real vis: tr.light.visHaze
        property real foggy: tr.light.foggy
        property real horizonY: tr.vs.camZ + tr.vs.focal*Math.sqrt(2*V.view.z/7.43e6) + 40
        property real dark: tr.dusk
        property real lamp: tr.cfg.windowLight*tr.light.exposure
        property real focal: tr.vs.focal
        property real density: tr.density
        property real spacing: tr.cars.spacing
        property real exposure: tr.light.exposure
        property vector4d box: Qt.vector4d(x, y + tr.vs.rect.y, width, height)
        property vector4d xa: line ? line.x[0] : Qt.vector4d(0, 0, 0, 0)
        property vector4d xb: line ? line.x[1] : Qt.vector4d(0, 0, 0, 0)
        property vector4d ya: line ? line.y[0] : Qt.vector4d(0, 0, 0, 0)
        property vector4d yb: line ? line.y[1] : Qt.vector4d(0, 0, 0, 0)
        property vector4d sa: line ? line.s[0] : Qt.vector4d(0, 0, 0, 0)
        property vector4d sb: line ? line.s[1] : Qt.vector4d(0, 0, 0, 0)
        property vector4d da: line ? line.d[0] : Qt.vector4d(0, 0, 0, 0)
        property vector4d db: line ? line.d[1] : Qt.vector4d(0, 0, 0, 0)
        property vector4d lowPart: tr.vs.sky.part
        property vector2d train: tr.train
        property vector2d seen: tr.seen
        property vector2d gone: tr.gone
        property vector3d fogCol: tr.light.fogCol
        property vector3d tint: { const L = tr.light, s = tr.vs.cam(L.sunDir), a = tr.cfg.albedo; return L.skyAmb.times(a*.7).plus(L.sunIll.times(L.sunShare*Math.max(0, -s.y)*a/Math.PI)); }
        property var skyLow: tr.vs.sky.low
        property vector4d rFar: tr.vs.far.rect
        property var farS: tr.vs.far.shape
        blending: true
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/train.frag.qsb")
        x: line ? Math.floor(Math.max(0, line.left)) : 0; width: line ? Math.ceil(Math.min(3840, line.right) - x) : 0
        y: line ? Math.floor(line.top - 6 - tr.vs.rect.y) : 0; height: line ? Math.ceil(line.bottom - line.top + 10) : 0
    }
    Deck { line: tr.motorway; kind: 1; visible: tr.there && tr.dusk > 0 && line !== null }
    Deck { line: tr.rails; visible: tr.there && tr.going }
}
