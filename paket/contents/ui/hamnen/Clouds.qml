import QtQuick
import "../../settings/look.js" as K
import "../../settings/skies.js" as P
// Pass 2: the clouds. Photographs of real skies (settings/skies.js) glide with the wind, and one turns into the next: its clouds shrink away while the other's grow. Two places, A and B: one is shown, the other loads and waits. Drawn by shaders/hamnen/photosky.glsl.
// Also the noise and the clouds' shadows on the ground, that sky.glsl's own clouds make (they light the dome too, not seen).
Item {
    id: c
    property var light
    property var mode
    property var sky
    readonly property alias noise: pN
    readonly property alias shade: pS
    readonly property alias keyA: iA
    readonly property alias keyB: iB
    property vector4d slotA: Qt.vector4d(0, 0, 1, 0)
    property vector4d slotB: Qt.vector4d(0, 0, 1, 0)
    property vector4d slotK: Qt.vector4d(0, 0, 0, 0)
    property vector4d live: Qt.vector4d(0, 0, 1, 1)
    property real age: 0                                                               // of the shadows and the dome
    property vector2d stamp
    property real wait: 0
    readonly property var pic: [iA, iB]
    property var now: [null, null]                                                     // per place: {s: line of the list, x, v (radians, per s), shear, dv, zoom, dz, flip, t}
    property int on: 0                                                                 // the place that is shown
    property real lap: -1                                                              // 0..1 while one turns into the other
    property real wrong: 0
    property real clock: 0
    property var used: []
    function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); }
    readonly property bool deck: light.stratus > .5 || light.storm > .5
    function off(s) {                                                                    // how badly a photograph suits this minute
        if (!!s.deck !== deck) return 9; if (s.deck) return Math.abs(s.rough - (light.storm > .5 ? .9 : light.rain > .1 ? .6 : .35))*.5;
        const h = light.sunHeight; return Math.abs(s.cover - Math.max(.15, light.cover)) + (h < s.from ? s.from - h : h > s.to ? h - s.to : 0)*.05;
    }
    function wind() {                                                                    // the drift at this moment: radians of azimuth, of shear and shares of size, per s
        const D = P.skies.drift, a = Math.atan2(light.windTo.x, light.windTo.y) + D.veer*Math.PI/180 - sky.cam.y, k = light.cloudSpeed*Math.tan(D.at*Math.PI/180)/light.cloudBase*D.gain, f = sky.cam.x;
        const side = Math.sin(a), px = Math.max(D.least, Math.min(D.most, Math.abs(k*side)*f)); return {x: (side < 0 ? -px : px)/f, zoom: -k*Math.cos(a)*.5};
    }
    function room(n) { return Math.max(.05, .955*n.zoom - Math.atan(1920/sky.cam.x) - P.skies.drift.shear*.18 - .02); }       // how far the middle of the photograph may be from ours
    function put(i) {                                                                    // choose a photograph for place i
        const L = P.skies.list.filter(s => !used.includes(s.file)).map(s => ({s: s, o: off(s) + Math.random()*.10})).sort((a, b) => a.o - b.o), s = L[0].s, w = wind(), D = P.skies.drift, dir = Math.sign(w.x);
        const side = Math.sin(Math.atan2(light.sunDir.x, light.sunDir.y) - sky.cam.y), flip = s.deck ? (Math.random() < .5 ? -1 : 1) : Math.sin(s.sun*Math.PI/180)*side < 0 ? -1 : 1;
        const n = {s: s, zoom: w.zoom > 0 ? 1 : 1 + D.zoom, dir: dir, flip: flip, t: 0, shear: 0, x: 0}; n.x = -dir*room(n)*(.80 + .18*Math.random()); used = used.concat(s.file).slice(-3);
        now[i] = n; pic[i].source = Qt.resolvedUrl("../../assets/hamnen/sky/" + s.file + ".jpg"); wrong = 0;
    }
    function all() {
        stamp = light.cloudDrift; age = light.cloudAge; wait = 0; pS.scheduleUpdate(); lap = -1; on = 0; iB.source = ""; now[1] = null; iA.asynchronous = false; iA.source = ""; put(0); iA.asynchronous = true;
        now[0].x *= .55; show();
    }
    function beat(dt) {
        const C = P.skies.change, w = wind(), D = P.skies.drift; clock = (clock + dt*P.skies.live.speed) % 1; wait += dt; if (wait > 40) { wait = 0; stamp = light.cloudDrift; age = light.cloudAge; pS.scheduleUpdate(); }
        for (const n of now) if (n) { n.t += dt; n.x += w.x*dt; n.zoom = Math.max(1 - .3*D.zoom, Math.min(1 + D.zoom, n.zoom*(1 + w.zoom*dt))); const r = room(n); n.shear = D.shear*Math.max(-1, Math.min(1, n.x/r)); n.over = n.x*Math.sign(w.x) - r; }
        const a = now[on], b = now[1 - on], lapT = C.lap + (C.lapStorm - C.lap)*light.storm; if (!a) return;
        if (lap < 0) {
            const best = Math.min(...P.skies.list.map(off)); wrong = off(a.s) - best > C.soon ? wrong + dt : 0;
            const left = -a.over/Math.abs(w.x) - lapT; if (!b && (left < 25 || a.t > C.longest || wrong > 8)) { put(1 - on); return; }
            if (b && pic[1 - on].status === Image.Ready && (left < 3 || a.t > C.longest || wrong > 0 || off(a.s) - best > C.soon)) lap = 0;
        } else { lap += dt/lapT; if (lap >= 1) { lap = -1; pic[on].source = ""; now[on] = null; on = 1 - on; } }
        show();
    }
    function show() {                                                                    // the numbers the shader takes
        const L = P.skies.live, k = [0, 0], a = now[on], b = now[1 - on], any = smooth(.03, .10, light.cover);
        const much = n => n.s.deck ? 1 : any*Math.max(.35, Math.min(1, 1 - (n.s.cover - light.cover)*.9)); if (a) k[on] = much(a);
        if (a && b && lap >= 0) { const both = a.s.deck || b.s.deck; k[on] *= 1 - smooth(both ? .45 : .1, 1, lap); k[1 - on] = much(b)*smooth(0, both ? .55 : .9, lap); }
        const v = n => n ? Qt.vector4d(n.x, n.shear, n.flip/n.zoom, n.s.deck ? .5*smooth(.97, .80, light.cover)*(1 - light.storm) : 0) : Qt.vector4d(0, 0, 1, 0); slotA = v(now[0]); slotB = v(now[1]);
        slotK = Qt.vector4d(pic[0].status === Image.Ready ? k[0] : 0, pic[1].status === Image.Ready ? k[1] : 0, now[0] && now[0].s.deck ? 1 : 0, now[1] && now[1].s.deck ? 1 : 0);
        live = Qt.vector4d(clock, L.bend*Math.PI/180, L.size, on === 0 ? 1 : 0);
    }
    component Photo: Image { visible: false; asynchronous: true; cache: false; smooth: true; mipmap: false; onStatusChanged: if (status === Image.Error) console.warn("no sky:", source) }
    Photo { id: iA }
    Photo { id: iB }
    Fx { id: fN; width: 1040; height: 1040; name: "cloudnoise" }
    Pass { id: pN; w: 1040; h: 1040; format: ShaderEffectSource.RGBA8; sourceItem: fN; Component.onCompleted: scheduleUpdate() }
    SkyFx { id: fS; width: 512; height: 512; name: "cloudshade"; light: c.light; sky: c.sky; clouds: c }
    Pass { id: pS; w: 512; h: 512; sourceItem: fS; mipmap: true; wrapMode: ShaderEffectSource.Repeat }
}
