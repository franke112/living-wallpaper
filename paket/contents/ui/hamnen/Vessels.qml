import QtQuick
import "vessels.js" as P
import "../../settings/vessels.js" as C
import "../../settings/view.js" as V
import "../../assets/vessels/meta.js" as A

// The ships. vessels.js says who is where (from the clock), this draws them into one strip of the picture that lies on the water behind the town:
// linear light, premultiplied, like a town layer. It is redrawn every beat while something is in it, and not at all otherwise. docs/VESSELS.md.
Item {
    id: vs
    required property var rum
    required property var light
    required property var sky
    required property var far
    required property var bridge
    readonly property vector4d rect: Qt.vector4d(0, 1376, 3840, 200)
    readonly property var cfg: C.vessels
    readonly property var meta: A.meta
    readonly property real focal: V.view.width/2/Math.tan(V.view.hfov*Math.PI/360)
    readonly property string art: Qt.resolvedUrl("../../assets/vessels/")
    property var here: ({})                                    // id -> the ship at this beat
    property var ids: []                                       // the ships drawn now; the items follow this list
    property var calm: ({})                                    // id -> false: a yacht that did not go out in this wind
    property real wait: 1e9
    property double since: 0
    Shown { id: want; name: "boats"; rum: vs.rum; onChanged: { vs.since = vs.rum.nu(); vs.step(0); } }
    property var list: []
    readonly property bool something: ids.length > 0 || extra > 0
    property int extra: 0                                      // others that draw into the same strip (rotors, trains, cars)
    readonly property alias out_: pass
    readonly property alias sheet: sheet

    Item { id: sheet; width: vs.rect.z; height: vs.rect.w
        Rotors { id: rotors; vs: vs }                          // farthest first: the wind farm, the bridge's traffic, then the ships
        Train { id: traffic; vs: vs }
        Item { anchors.fill: parent; opacity: want.level; Repeater { id: ships; model: vs.ids; Ship {} } }
    }
    Pass { id: pass; w: vs.something ? vs.rect.z : 4; h: vs.something ? vs.rect.w : 4; sourceItem: sheet; hideSource: true }
    Binding { target: vs.rum; property: "vessels"; value: vs.something ? pass : null; restoreMode: Binding.RestoreNone }

    function off(name) { return (" " + (rum.mode.off || "") + " ").includes(" " + name + " "); }     // tests/passes.sh
    function who() {
        if (want.off) return []; if (want.on) return P.parade(cfg, V.view, Math.abs(rum.nu() - since)/1000);
        const now = P.active(cfg, rum.nu()), p = rum.prov ?? ({});
        if (p.bat !== undefined) {
            const t = Object.keys(meta.types)[Math.round(p.bat) % 8], big = meta.types[t].length > 50;
            now.push(P.forced(cfg, V.view, t, p.batx ?? 3000, big ? "flint" : t === "tug" ? "kust" : "sund", 1));
        }
        return now.filter(v => {
            if (v.type !== "yacht" || v.id === "forced") return true;
            if (calm[v.id] === undefined) calm[v.id] = light.wind >= cfg.yacht.wind[0] && light.wind <= cfg.yacht.wind[1];
            return calm[v.id];
        });
    }
    // where a place on the sea is in the frame: [x, y of the water there, distance, degrees from the middle]
    function sea(east, north) {
        const dx = east - V.view.x, dy = north - V.view.y, D = Math.hypot(dx, dy), az = Math.atan2(dx, dy)*180/Math.PI, h = (az - V.view.heading + 540) % 360 - 180;
        return {x: 1920 + focal*Math.tan(h*Math.PI/180), y: camZ + focal*(V.view.z + D*D/(2*7.43e6))/(D*Math.cos(h*Math.PI/180)), d: D, az: (az + 360) % 360, h: h};
    }
    readonly property real camZ: sky.cam.z
    function step(dt) {
        list = off("ships") ? [] : who();
        const m = {}, seen = [];
        for (const v of list) {
            const s = sea(v.east, v.north);
            if (Math.abs(s.h) < 30 && s.x > -250 && s.x < 4090) { m[v.id] = v; seen.push(v.id); }
        }
        here = m;
        seen.sort();
        if (seen.join() !== ids.join()) ids = seen;
        for (let i = 0; i < ships.count; i++) { const it = ships.itemAt(i); if (it) it.step(); }
        rotors.step(dt); traffic.step(dt);
        extra = (rotors.there ? 1 : 0) + (traffic.there ? 1 : 0);
        if (something) pass.scheduleUpdate();
    }
    property real t: 0
    Connections { target: vs.rum; function onBild(dt) { vs.t = vs.light.time; vs.step(dt); } }
    Connections { target: vs.rum; function onTvingad() { vs.calm = ({}); vs.step(0); } }

    // ---- the light of this moment, in the camera's own directions: x right, y away, z up
    readonly property vector2d fwd: { const a = V.view.heading*Math.PI/180; return Qt.vector2d(Math.sin(a), Math.cos(a)); }
    function cam(v) { return Qt.vector3d(v.x*fwd.y - v.y*fwd.x, v.x*fwd.x + v.y*fwd.y, v.z); }
    readonly property real dusk: Math.max(0, Math.min(1, (2 - light.sunHeight)/6))       // when the lanterns are lit

    component Body: ShaderEffect {
        property var s                                         // the Ship
        property real kind: 0
        property real dist: s.d
        property real mixAB: 0
        property real thin: 0
        property real time: vs.t
        property real ripple: 0
        property real fade: s.fade
        property real windows: vs.light.lampsOn*vs.dusk*vs.cfg.windowLight*vs.light.exposure > 0 ? 1 : 0
        property real lamps: vs.dusk
        property real foggy: vs.light.foggy
        property vector4d box: Qt.vector4d(x, y + vs.rect.y, width, height)
        property vector2d foot: s.foot
        property real horizonY: vs.camZ + vs.focal*Math.sqrt(2*V.view.z/7.43e6)/Math.cos(s.hdeg*Math.PI/180) + (s.d > 18900 ? 0 : 60)
        property real windowLight: vs.cfg.windowLight*vs.light.exposure
        property real deckLight: vs.meta.lampScale*vs.light.exposure
        property real vis: vs.light.visHaze
        property real reflection: vs.cfg.reflection
        property vector4d mapA
        property vector4d mapB
        property vector4d rBridge: vs.bridge.rect
        property vector4d rFar: vs.far.rect
        property vector4d lowPart: vs.sky.part
        property vector4d line
        property vector3d sun: vs.cam(vs.light.sunDir)
        property vector3d moon: vs.cam(vs.light.moonDir)
        property vector3d sunIll: vs.light.sunIll.times(vs.light.sunShare)
        property vector3d moonIll: vs.light.moonIll.times(vs.light.sunShare)
        property vector3d skyAmb: vs.light.skyAmb
        property vector3d fogCol: vs.light.fogCol
        property vector3d tint
        property var albA: none
        property var nrmA: none
        property var shpA: none
        property var lifA: none
        property var albB: none
        property var nrmB: none
        property var shpB: none
        property var lifB: none
        property var skyLow: vs.sky.low
        property var bridgeS: vs.bridge.shape
        property var farS: vs.far.shape
        blending: true
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/vessel.frag.qsb")
    }
    Item { id: none; width: 1; height: 1 }

    component Maps: Item {
        property string base
        property alias albedo: a
        property alias normal: n
        property alias shape: s
        property alias life: l
        Image { id: a; visible: false; mipmap: true; smooth: true; source: base ? base + "-albedo.png" : "" }
        Image { id: n; visible: false; mipmap: true; smooth: true; source: base ? base + "-normal.png" : "" }
        Image { id: s; visible: false; mipmap: true; smooth: true; source: base ? base + "-shape.png" : "" }
        Image { id: l; visible: false; mipmap: true; smooth: true; source: base ? base + "-life.png" : "" }
    }

    component Ship: Item {
        id: me
        required property string modelData
        readonly property var type: vs.meta.types[(vs.here[modelData] ?? {}).type ?? "coaster"]
        property string name: "coaster"
        property real d: 1e4
        property real hdeg: 0
        property real fade: 1
        property vector2d foot
        property var lamps: []                                  // {x, y, tint}
        Maps { id: ma }
        Maps { id: mb }
        Body { id: wake; s: me; kind: 1; reflection: vs.cfg.wakeLight }
        Body { id: body; s: me; thin: me.type.thin; albA: ma.albedo; nrmA: ma.normal; shpA: ma.shape; lifA: ma.life; albB: mb.albedo; nrmB: mb.normal; shpB: mb.shape; lifB: mb.life }
        Repeater { id: lights; model: me.type.lights.length
            Body { required property int index; s: me; kind: 2; visible: false } }
        function step() {
            const v = vs.here[modelData]; if (!v) return;
            name = v.type;
            const T = vs.meta.types[v.type], at = vs.sea(v.east, v.north), head = ((v.course - at.az + 540) % 360) - 180;
            const small = T.length < 40, bob = small ? Math.sin(vs.t*2.0944 + v.s*.01)*.12*Math.min(1, vs.light.windNow/8) : 0, k = vs.focal/at.d;
            d = at.d; hdeg = at.h; foot = Qt.vector2d(at.x, at.y - bob*k);
            fade = Math.min(1, Math.max(0, v.end/vs.cfg.fadeEnd[v.route]));
            // the two aspects on either side of this one; the other side of the ship is the mirror picture
            let lo = null, hi = null;
            T.sprites.forEach((p, i) => { for (const m of [1, -1]) { const a = ((p.heading*m - head + 540) % 360) - 180; if (a <= 0 && (!lo || a > lo.a)) lo = {a: a, i: i, m: m}; if (a > 0 && (!hi || a < hi.a)) hi = {a: a, i: i, m: m}; } });
            if (!lo) lo = hi; if (!hi) hi = lo;
            let w = lo === hi ? 0 : -lo.a/(hi.a - lo.a); w = w*w*(3 - 2*w); w = w*w*(3 - 2*w);       // mostly one of them: two half ships look like two ships
            ma.base = vs.art + v.type + "-" + lo.i; mb.base = vs.art + v.type + "-" + hi.i;
            const px = k/T.pxPerMetre;                          // frame px per sprite px
            let left = 0, right = 0, up = 0;
            const map = c => { const p = T.sprites[c.i], fx = c.m > 0 ? p.x : p.w - p.x; left = Math.max(left, fx*px); right = Math.max(right, (p.w - fx)*px); up = Math.max(up, p.y*px);
                return Qt.vector4d(p.x/p.w, p.y/p.h, c.m/(px*p.w), 1/(px*p.h)); };
            body.mapA = map(lo); body.mapB = map(hi); body.mixAB = w;
            body.ripple = (.4 + .12*Math.min(12, vs.light.windNow))*Math.max(.5, Math.min(1.6, k*3));
            body.x = Math.floor(foot.x - left - 4); body.y = Math.floor(foot.y - up - 2 - vs.rect.y);
            body.width = Math.ceil(left + right + 8); body.height = Math.ceil(up*2.3 + 5);
            // the wake, from the stern to some ship lengths behind it
            const c = v.course*Math.PI/180, back = m => vs.sea(v.east - Math.sin(c)*m, v.north - Math.cos(c)*m), a = back(T.length*.45), b = back(T.length*(.45 + vs.cfg.wake));
            wake.line = Qt.vector4d(a.x, a.y, b.x, b.y);
            wake.x = Math.floor(Math.min(a.x, b.x) - 5); wake.width = Math.ceil(Math.abs(a.x - b.x) + 10);
            wake.y = Math.floor(Math.min(a.y, b.y) - 4 - vs.rect.y); wake.height = Math.ceil(Math.abs(a.y - b.y) + 8);
            const L = vs.light, pale = L.skyAmb.times(1.25).plus(L.sunIll.times(L.sunShare*Math.max(0, L.sunDir.z)*.22));
            wake.tint = pale;
            // the lanterns: only those that can be seen from this side
            const bearing = ((180 - head + 540) % 360) - 180;
            for (let i = 0; i < lights.count; i++) {
                const e = lights.itemAt(i), l = T.lights[i]; if (!e) continue;
                const from = l.from, span = l.to - l.from, rel = ((bearing - from) % 360 + 360) % 360;
                const arc = span >= 360 ? 1 : Math.max(0, Math.min(1, (Math.min(rel, span - rel) + 1.5)/3, rel > span ? ((360 - rel) < 1.5 ? (1.5 - (360 - rel))/3 : 0) : 1));
                e.visible = vs.dusk > 0 && arc > 0;
                if (!e.visible) continue;
                const h = head*Math.PI/180, X = l.side*Math.cos(h) + l.ahead*Math.sin(h), x = foot.x + X*k, y = foot.y - l.up*k;
                // candela at this distance, spread over a few pixels of the picture; bright ones are held back
                const col = l.colour === "red" ? [1, .10, .06] : l.colour === "green" ? [.12, 1, .45] : [1, .88, .66];
                let s = l.cd/(d*d)*vs.focal*vs.focal/vs.cfg.lightPixels*L.exposure*vs.cfg.lightGain*Math.exp(-3.912/L.visHaze*d); s = s/(1 + s/2.5)*vs.dusk*arc;
                e.tint = Qt.vector3d(col[0]*s, col[1]*s, col[2]*s);
                e.foot = Qt.vector2d(x, y); e.line = Qt.vector4d(foot.y - y, 0, 0, 0);
                e.x = Math.floor(x - 7); e.width = 14; e.y = Math.floor(y - 7 - vs.rect.y); e.height = Math.ceil(foot.y - y + 7 + 22);
            }
        }
        Component.onCompleted: step()
    }
}
