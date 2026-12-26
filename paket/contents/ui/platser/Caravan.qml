import QtQuick
import "../hamnen"
import "../hamnen/light.js" as J
import "../../settings/view.js" as V
// A caravan crossing the desert (settings/places.js caravan, shaders/platser/caravan.frag): every now and then, along a path of its own, at a walk; with lanterns in the dark. Follows the choice "people" of the menu.
Item {
    id: ca
    property var rum
    property var light
    property var look                                                                    // the last pass of the place: its film
    property var land
    readonly property var cfg: rum.place.caravan
    readonly property real focal: V.view.width/2/Math.tan(V.view.hfov*Math.PI/360)
    readonly property real zoom: Math.max(width/3840, height/2160)
    // the path: knots `gap` pixels apart, y in the frame and how far away; metres walked from its left end to each
    readonly property var path: { const c = cfg, n = c.y.length, M = [0]; for (let i = 1; i < n; i++) M.push(M[i - 1] + c.gap*(c.far[i] + c.far[i - 1])/2/focal); return {m: M, all: M[n - 1]}; }
    function spot(m) { const c = cfg, M = path.m; let i = 0; while (i < M.length - 2 && M[i + 1] < m) i++; const k = (m - M[i])/(M[i + 1] - M[i]), q = Math.max(0, Math.min(1, k)); return {x: (c.x ?? 0) + (i + k)*c.gap, y: c.y[i] + (c.y[i + 1] - c.y[i])*k, s: focal/(c.far[i] + (c.far[i + 1] - c.far[i])*q)}; }
    property var go: null                                                                // {m: metres the first has walked, way: 1 or -1, kinds, gaps, seed}
    property real pause: 0
    property real beat: 0
    property var at: []
    Shown { id: want; name: "people"; rum: ca.rum; onChanged: { ca.go = null; ca.pause = 0; ca.step(0); } }
    opacity: want.level
    function gather(share) {
        const c = cfg, n = c.count[0] + Math.floor(Math.random()*(c.count[1] - c.count[0] + 1)), k = [3.0], g = [0]; for (let i = 1; i < n; i++) { k.push(Math.random() < .36 ? 2 : 1); g.push(g[i - 1] + (i === 1 ? 3.3 : 4.3) + Math.random()*1.1); }
        const all = path.all + g[n - 1] + 8; return {m: share*all, way: Math.random() < .5 ? 1 : -1, kinds: k, gaps: g, off: k.map(() => Math.random()), all: all, seed: Math.floor(Math.random()*400)};
    }
    function step(dt) {
        if (want.off || light.storm > .5 || rum.blowing > .75 || (" " + (rum.mode.off || "") + " ").includes(" people ")) { if (go) go = null; if (at.length) at = []; return; }
        beat += Math.min(dt, 1);
        if (!go) { pause -= dt; if (pause > 0) return; go = gather(dt === 0 || pause > -1e-6 ? .30 + .35*Math.random() : 0); }
        go.m += Math.min(dt, 60)*(cfg.speed ?? 1.15); if (go.m > go.all) { go = null; at = []; pause = (want.on ? .15 : 1)*(cfg.every[0] + Math.random()*(cfg.every[1] - cfg.every[0])); return; }
        at = go.kinds.map((k, i) => { const m = go.m - go.gaps[i]; if (m < -5 || m > path.all + 5) return null; const p = spot(go.way > 0 ? m : path.all - m); return Qt.vector4d(p.x, p.y, p.s, k + .001 + .998*(((m/(k > 2.5 ? 1.35 : 1.52) + go.off[i]) % 1 + 1) % 1)); });
    }
    Connections { target: ca.rum; function onBild(dt) { ca.step(dt); } function onTvingad() { ca.go = null; ca.pause = 0; ca.step(0); } }
    readonly property bool moonlit: light.sunDir.z < -.045
    ShaderEffect {
        id: fx
        readonly property var seen: ca.at.filter(a => a && a.x > -200 && a.x < 4040)
        visible: seen.length > 0
        function a(i) { return ca.at[i] ?? Qt.vector4d(0, 0, 0, 0); }
        property vector4d box: { if (!seen.length) return Qt.vector4d(0, 0, 1, 1); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of seen) { x0 = Math.min(x0, p.x - 4*p.z); x1 = Math.max(x1, p.x + 4*p.z); y0 = Math.min(y0, p.y - 3.2*p.z); y1 = Math.max(y1, p.y + .7*p.z); } x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(3840, Math.ceil(x1)); return Qt.vector4d(x0, Math.floor(y0), Math.max(1, x1 - x0), Math.ceil(y1) - Math.floor(y0)); }
        x: (box.x - 1920)*ca.zoom + ca.width/2; y: ca.height - (2160 - box.y)*ca.zoom; width: box.z*ca.zoom; height: box.w*ca.zoom
        property real dir: ca.go ? ca.go.way : 1; property real focal: ca.focal; property real low: ca.cfg.low ?? 0; property real seed: ca.go ? ca.go.seed : 0; property real beat: ca.beat; property real level: 1
        property vector4d rLand: ca.land.rect; property vector4d curve: ca.look.curve; property vector4d colour: ca.look.colour; property vector3d balance: ca.look.balance
        property real lantern: ca.light.exposure*ca.light.street*(ca.cfg.lantern ?? 1)
        property vector3d amb: { const s = ca.rum.place.stars.light, l = ca.light, k = l.exposure*J.smooth(-7, -16, l.sunHeight)*(1 - l.cover*.85)*.5, m = l.skyAmb; return Qt.vector3d(m.x + s[0]*k, m.y + s[1]*k, m.z + s[2]*k); }
        property vector3d sun: ca.moonlit ? ca.light.moonIll : ca.light.sunIll.times(ca.light.sunShare)
        property vector3d toSun: { const d = ca.moonlit ? ca.light.moonDir : ca.light.sunDir, h = V.view.heading*Math.PI/180; return Qt.vector3d((d.x*Math.cos(h) - d.y*Math.sin(h))*dir, d.z, -(d.x*Math.sin(h) + d.y*Math.cos(h))); }
        property vector3d fogCol: ca.light.fogCol; property real air: ca.light.foggy > 0 ? Math.exp(-3.912/ca.light.vis*ca.cfg.far[Math.floor(ca.cfg.far.length/2)]) : 1
        property vector4d a0: a(0); property vector4d a1: a(1); property vector4d a2: a(2); property vector4d a3: a(3); property vector4d a4: a(4); property vector4d a5: a(5); property vector4d a6: a(6); property vector4d a7: a(7); property vector4d a8: a(8); property vector4d a9: a(9)
        property var farT: ca.land.far
        blending: true; vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/caravan.frag.qsb")
    }
}
