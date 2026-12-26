import QtQuick
import "light.js" as J
import "../../settings/wonders.js" as W
import "../../settings/view.js" as V

// The great moments: a burning sunset, sunbeams, a thunderstorm, the northern lights and a rainbow (one at a time: shows.sky), shooting stars and fireworks. By themselves when hour and weather suit them, or chosen in the menu: then with an hour and a weather of their own (`stage`, read by Light.qml).
// What fills the sky is drawn by Sky.qml (wonder.frag, wonderdome.frag, beams.frag) from `kinds`, `strike` ...; what burns in front of it, bolts, meteors and fireworks, is here, over the finished picture, and small once more in `glow`, for the sea to mirror and for the haze to shine in.
Item {
    id: wo
    required property var rum
    required property var light
    required property var sky
    required property var clouds
    required property var town
    required property var bridge
    required property var mode
    anchors.fill: parent
    readonly property var say: W.wonders
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property vector4d place: Qt.vector4d(zoom, width/2 - 1920*zoom, height - 2160*zoom, 0)
    function is(name, v) { return (rum.shows[name] ?? "auto") === v; }
    // ---- what is chosen
    property string mood: ""                                   // the stage that is shown, "" = hour and weather as they are
    readonly property var skies: rum.skies ?? say.skies       // those that belong to the place
    readonly property var stage: say.stages[mood] ? Object.assign({}, say.stages[mood], rum.stages?.[mood] ?? {}) : null
    signal change(string to)                                   // Hamnen.qml keeps the old picture, says turn(), and lets it fade
    function wish() {
        const s = rum.shows.sky ?? "auto"; if (skies.includes(s)) return s;
        const f = is("fireworks", "on"), m = is("meteors", "on"); if (!f && !m) return "";
        const now = Date.now() + rum.forskjut, h = J.heavens(now, rum.ort).sun.h, c = J.weather(rum.lab.vader ?? ({}), rum.prov ?? ({}), now).cover, more = mood === "night" ? 1 : 0;      // to look at, now: by day they bring a night of their own, and shooting stars a clear one
        return f && h > -6 - more || m && (h > -9 - more || c > .5 - .1*more) ? "night" : "";
    }
    function turn(to) { mood = to; for (const k of ["burning", "beams", "aurora", "bow"]) wo[k] = aims()[k]; next = 2.5; strokes = []; bolts = []; falling = []; shells = []; puffs = []; }
    function look() { const w = wish(); if (w !== mood) change(w); }
    Component.onCompleted: mood = wish()
    Connections { target: wo.rum; function onShowsChanged() { wo.look(); } function onTvingad() { wo.look(); } }
    function clock() { const d = new Date(Date.now() + rum.forskjut + rum.shift); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - rum.shift + stage.hour*36e5 + 12e5*Math.sin(Date.now()/144e5*2*Math.PI); }      // the hour of the stage, never quite still
    // ---- how much there is of each, 0..1
    property real burning: 0; property real beams: 0; property real aurora: 0; property real bow: 0
    readonly property bool thunder: mood === "thunder" || mood === "" && !is("sky", "off") && light.thunder > .5
    readonly property vector4d kinds: Qt.vector4d(burning, beams, aurora, bow)
    readonly property bool grand: burning + beams + aurora + bow > .001 || thunder || strike.z + strike2.z > .001 || glowing
    readonly property int every: glowing || strike.z + strike2.z > .001 ? 1 : aurora > .001 ? say.aurora.every : beams > .001 ? 250 : 500      // ms between two pictures of the sky
    property bool sudden: false                                // a flash: the light on everything is made anew at once
    readonly property real vivid: say.vivid*Math.max(burning, aurora, bow*.7, glowing ? .8 : 0)
    readonly property vector4d moods: Qt.vector4d(say.beams.dark, say.rainbow.dark, say.rainbow.gain, say.aurora.gain)
    readonly property vector3d beamCol: { const c = say.beams.light, g = say.beams.gain; return Qt.vector3d(c[0]*g, c[1]*g, c[2]*g); }
    readonly property real fire: say.burning.light
    readonly property vector3d bowTo: light.sunDir.times(-1)
    function seen() {                                          // is any of the rainbow in the picture
        const b = bowTo; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 4; j++) { const x = (i/12 - .5)*3840/sky.cam.x, y = j/4*1447/sky.cam.x, s = Math.sin(sky.cam.y), c = Math.cos(sky.cam.y), v = Qt.vector3d(s + c*x, c - s*x, y).normalized(), a = Math.acos(v.dotProduct(b))*57.2958; if (Math.abs(a - 41.5) < 3.2) return true; } return false;
    }
    function aims() {
        const o = {burning: mood === "sunset" ? 1 : 0, beams: mood === "rays" ? 1 : 0, aurora: mood === "aurora" ? 1 : 0, bow: mood === "rainbow" ? 1 : 0}; if (mood !== "" || is("sky", "off") || !light.now) return o;
        const l = light, c = l.cover, sh = l.sunHeight, d = new Date(rum.nu() + rum.shift), day = Math.floor((d.getTime() - d.getTimezoneOffset()*6e4)/864e5), hour = d.getHours() + d.getMinutes()/60, S = J.smooth, B = say.burning, lat = Math.abs(rum.ort ? rum.ort.lat : 55.6);
        const dry = (1 - S(.02, .3, l.rain))*(1 - S(0, .3, l.fog + l.snow)), az = Math.abs(((l.now.sun.az - V.view.heading) % 360 + 540) % 360 - 180);
        o.burning = J.luck(day + (hour < 12 ? .5 : 0), 3.1, B.chance)*S(.10, .30, c)*(1 - S(.74, .90, c))*dry*S(B.from, B.from - 2.5, sh)*S(B.to, B.to + 2.5, sh);
        o.beams = .8*J.luck(day*12 + Math.floor(hour/2), 7.7, say.beams.chance)*S(.45, .58, c)*(1 - S(.80, .88, c))*dry*S(5, 9, sh)*(1 - S(27, 36, sh))*(1 - S(28, 45, az));
        const n = hour < 12 ? day - 1 : day, h = hour < 12 ? hour + 24 : hour, mid = 20.5 + 5*J.noise(n*2.3 + 5.5);
        o.aurora = lat > 50 && skies.includes("aurora") ? J.luck(n, 11.3, say.aurora.chance)*S(-11, -14, sh)*(1 - S(.35, .70, c))*(1 - S(0, .2, l.fog))*S(mid - 1.2, mid - .7, h)*S(mid + 1.2, mid + .7, h) : 0;
        o.bow = S(1, 4, sh)*(1 - S(36, 41, sh))*S(.02, .10, Math.max(l.rain, l.wet > .7 && l.snow <= 0 ? .06 : 0))*(1 - S(.5, .75, l.rain))*(1 - S(.86, .95, c)); if (o.bow > 0 && !seen()) o.bow = 0;
        return o;
    }
    // ---- lightning. strike: azimuth from the middle of the picture, height, strength, width (radians)
    property vector4d strike: Qt.vector4d(0, .1, 0, .1)
    property vector4d strike2: Qt.vector4d(0, .1, 0, .1)
    property real next: 3
    property var strokes: []                                   // {t: s until it strikes, a: strength, n: which of the two}
    property real might: 1                                     // of this one: most are ordinary, now and then one turns night into day
    property var bolts: []                                     // {x, top, seed, on}
    function rnd(a, b) { return a + (b - a)*Math.random(); }
    function flashNow() {
        const two = Math.random() < .5, bolt = Math.random() < say.thunder.bolts, mighty = Math.random() < say.thunder.mighty; might = mighty ? rnd(1.7, 2.4) : rnd(.55, 1.25); const x = bolt ? rnd(-.16, .37) : rnd(-.40, .40), y = bolt ? rnd(.10, .17) : rnd(.08, .27); strike = Qt.vector4d(x, y, 0, rnd(.09, .19)); strike2 = Qt.vector4d(x + rnd(-.25, .25), rnd(.09, .27), 0, rnd(.07, .14));
        const n = Math.min(two ? 2 : 3, 1 + Math.floor(Math.random()*3 + .4)), list = []; let t = 0; for (let i = 0; i < n; i++) { list.push({t: t, a: (i ? .55 : 1)*rnd(.7, 1)*might, n: 0, b: bolt}); t += rnd(.34, .5); }      // never more than three flashes in a second
        if (two) list.push({t: n > 1 ? list[1].t : rnd(.0, .06), a: rnd(.3, .7)*might, n: 1, b: false}); strokes = list; const one = x => ({x: 1920 + Math.tan(x)*sky.cam.x, top: V.view.horizon*2160 - Math.tan(y*rnd(.9, 1.2))*sky.cam.x, seed: Math.random()*90, on: 0});
        bolts = bolt ? mighty && Math.random() < .6 ? [one(x), one(x + rnd(.06, .16)*(x > .1 ? -1 : 1))] : [one(x)] : [];
    }
    function lightning(dt) {
        if (thunder && strokes.length === 0) { next -= dt; if (next <= 0) { flashNow(); const E = mood === "thunder" ? say.thunder.every : say.thunder.own; next = E[0] + (E[1] - E[0])*Math.pow(Math.random(), 1.6); } }
        if (!strokes.length) { if (sudden) { sudden = false; strike.z = 0; strike2.z = 0; bolts = []; flash = Qt.vector4d(0, 0, 0, 0); } return; }
        let a = 0, b = 0, c = 0; for (const s of strokes) { s.t -= dt; if (s.t > 0) continue; const e = s.a*Math.exp(s.t/.085) + .22*s.a*Math.exp(s.t/.26); if (s.n) b += e; else a += e; if (s.b) c += s.a*Math.exp(s.t/.11); }
        strokes = strokes.filter(s => s.t > -.9); sudden = true; const T = say.thunder, k = T.cloud; strike = Qt.vector4d(strike.x, strike.y, a*k, strike.w); strike2 = Qt.vector4d(strike2.x, strike2.y, b*k, strike2.w);
        if (bolts.length) bolts = bolts.map((o, i) => Object.assign({}, o, {on: c/Math.max(1, might*.7)*(i ? .6 : 1)})); const f = (a + .7*b)*T.town*.01*(bolts.length ? 1.4 : 1); flash = Qt.vector4d(.80*f, .88*f, 1.22*f, 0); flashAt = Qt.vector2d(0, 0);
    }
    // ---- the light of a flash, or of the fireworks, on the houses: as much as falls on them (w: how far it reaches, pixels of the frame, 0 = everywhere), and from where
    property vector4d flash: Qt.vector4d(0, 0, 0, 0)
    property vector2d flashAt: Qt.vector2d(0, 0)
    // ---- shooting stars
    property var falling: []                                   // {x, y, dx, dy, t, life, big}
    property real wait: 3
    function meteor(dt) {
        const on = is("meteors", "on"), M = say.meteors, dark = light.sunHeight < -9 && light.cover < .75 && !is("meteors", "off");
        if (dark) { wait -= dt; if (wait <= 0) {
            const d = new Date(rum.nu() + rum.shift), r = M.rich.find(m => d.getMonth() + 1 === m[0] && d.getDate() >= m[1] && d.getDate() <= m[2]), E = on ? M.every : r ? [r[3], r[3]*4] : M.own; wait = E[0] + (E[1] - E[0])*Math.random()*Math.random();
            const a = rnd(-.45, .45) + (Math.random() < .5 ? Math.PI : 0), big = Math.pow(Math.random(), 3), L = rnd(300, 620) + 700*big, x = rnd(500, 3500), y = rnd(30, 620), dx = Math.cos(a)*L, dy = Math.abs(Math.sin(a))*L + rnd(40, 180); falling = falling.concat({x: x, y: y, dx: dx, dy: dy, t: 0, life: rnd(.45, .8) + .7*big, big: big}).slice(-3);
        } }
        if (falling.length) falling = falling.map(m => Object.assign({}, m, {t: m.t + dt})).filter(m => m.t < m.life + 1.2 + 2*m.big);
    }
    // ---- fireworks
    property var shells: []                                    // {t: s since it burst (below 0: on its way up), x, y, r, from, a, b: colours, ...}
    property real show: 0                                      // s into the show
    property real load: 0                                      // s until the next shell
    readonly property var hues: [[1, .16, .08], [.15, 1, .28], [.22, .38, 1], [1, .70, .22], [.95, .20, .80], [.25, .85, 1], [1, .95, .85], [.62, .26, 1], [1, .42, .08]]
    function festive() {                                       // 0..1: New Year's Eve, and the place's own days (places.js, feasts: month, day or 0 = the last Saturday, from and to, how much)
        if (is("fireworks", "on")) return 1; if (is("fireworks", "off") || light.sunHeight > -6) return 0; const d = new Date(rum.nu() + rum.shift), h = d.getHours() + d.getMinutes()/60, m = d.getMonth() + 1, n = d.getDate();
        for (const F of rum.place?.feasts ?? []) if (m === F[0] && (F[1] ? n === F[1] : d.getDay() === 6 && n > new Date(d.getFullYear(), m, 0).getDate() - 7) && h >= F[2] && h < F[3]) return F[4];
        if (m === 12 && n === 31) return h > 23.9 ? .8 : h > 17 ? .06 + .10*J.smooth(19, 23.8, h) : 0; if (m === 1 && n === 1) return h < .35 ? 1 : h < 1.5 ? .35*J.smooth(1.5, .35, h) : 0; return 0;
    }
    property var puffs: []                                     // the smoke they leave: {x, y, r, t, k}
    function pick(o) { let s = 0; for (const n in o) s += o[n]; let r = Math.random()*s; for (const n in o) { r -= o[n]; if (r <= 0) return Number(n); } return 0; }
    function shoot(big, only) {
        const F = say.fireworks, kind = only ?? pick(F.often), K = F.kinds[kind], far = kind !== 8 && kind !== 2 && Math.random() < .22, s = far ? .52 : 1, size = K.size*rnd(.80, 1.15)*(big ? 1.12 : 1)*s;
        const x = far ? rnd(1500, 3300) : Math.random() < .75 ? rnd(220, 1000) : rnd(1000, 1900), y = kind === 8 ? 1440 : far ? rnd(700, 1050) : rnd(Math.min(620, Math.max(330, size*.72)), 740);
        const h = hues, i = Math.floor(Math.random()*h.length), a = K.own ?? h[i], b = K.then ?? h[(i + 1 + Math.floor(Math.random()*(h.length - 2))) % h.length];
        shells = shells.concat({t: kind === 8 ? 0 : -rnd(1.15, 1.6), lift: 1.7, x: x, y: y, r: size, from: x + rnd(-110, 110), kind: kind, a: a, b: b, smoke: false, strobe: kind === 6, make: Qt.vector4d(K.tail, K.falls*s, K.life*rnd(.92, 1.08), K.drag), form: Qt.vector4d(K.width*(far ? .72 : 1), kind, K.glitter, 1 + Math.random()*50)}).slice(-F.shells);
    }
    function fireworks(dt) {
        const f = festive(), F = say.fireworks;
        if (f > 0) { show = (show + dt) % (F.show + F.rest); load -= dt; const end = show > F.show - 12 && show < F.show, rest = show >= F.show;
            if (load <= 0 && shells.length < F.shells) { if (end && Math.random() < .3) { const x = rnd(500, 1500); shoot(true, 8); } shoot(end, end && show > F.show - 2.5 ? 2 : undefined); if (!end && Math.random() < .3) shoot(false); load = (end ? rnd(.30, .75) : rest ? rnd(4, 7) : rnd(.8, 2.3))/f; } }
        if (puffs.length) { const v = (light.windTo.x*Math.cos(sky.cam.y) - light.windTo.y*Math.sin(sky.cam.y))*light.wind*3.3; puffs = puffs.map(p => Object.assign({}, p, {t: p.t + dt, x: p.x + v*dt, y: p.y + 5*dt})).filter(p => p.t < F.smoke); }
        if (!shells.length) { if (flash.w > 0) flash = Qt.vector4d(0, 0, 0, 0); return; }
        let r = 0, g = 0, b = 0, X = 0, Y = 0, W_ = 1e-6; shells = shells.map(s => Object.assign({}, s, {t: s.t + dt})).filter(s => s.t < s.make.z*1.2);
        for (const s of shells) if (s.t > 0) { if (!s.smoke) { s.smoke = true; puffs = puffs.concat({x: s.x, y: s.y, r: s.r, t: 0, k: s.kind === 8 ? .4 : 1, seed: Math.random()*9}).slice(-6); } const e = (s.strobe ? .55 + .9*Math.random() : 1)* (1.3*Math.exp(-s.t/.16) + .55*Math.max(0, 1 - s.t/s.make.z))*Math.pow(s.r/480, 1.6); r += s.a[0]*e; g += s.a[1]*e; b += s.a[2]*e; X += s.x*e; Y += s.y*e; W_ += e; }
        const q = F.town*.01; flash = Qt.vector4d(r*q, g*q, b*q, 1500); flashAt = Qt.vector2d(X/W_, Y/W_);
    }
    function puff(i) { const p = puffs[i]; return p ? Qt.vector4d(p.x, p.y, p.r*(.62 + .55*(1 - Math.exp(-p.t/2.2)) + .035*p.t), p.k*J.smooth(0, .5, p.t)*Math.pow(1 - p.t/say.fireworks.smoke, 1.5)) : Qt.vector4d(0, 0, 1, 0); }
    readonly property vector4d smokeLight: Qt.vector4d(flash.x*2.6 + .010, flash.y*2.6 + .0095, flash.z*2.6 + .0105, 700)
    // ----
    readonly property bool glowing: shells.length > 0 || puffs.length > 0 || falling.length > 0 || bolts.length > 0
    readonly property real shine: bolts.length > 0 ? .10 : 1   // what the sea mirrors of them: a bolt is a line, not a wall of light
    readonly property bool rush: shells.length + falling.length + bolts.length > 0                       // more pictures a second
    property alias glow: pG
    property real rest: 0
    property real check: 0
    function beat(dt) {
        rest += dt; if (rest >= .1) { const a = aims(), k = 1 - Math.exp(-rest/say.lap*2.5); rest = 0; for (const n of ["burning", "beams", "aurora", "bow"]) if (wo[n] !== a[n]) wo[n] = Math.abs(wo[n] - a[n]) < .003 ? a[n] : wo[n] + (a[n] - wo[n])*k; }
        check += dt; if (check > 20) { check = 0; look(); }
        lightning(dt); meteor(dt); fireworks(dt); if (glowing) pG.scheduleUpdate();
    }
    onGlowingChanged: pG.scheduleUpdate()
    Item { id: burns; anchors.fill: parent; visible: wo.glowing
        Repeater { model: 2
            Fx { id: bo; required property int index; readonly property var b: wo.bolts[index] ?? null; readonly property real half: 520; visible: !!b && b.on > .01; blending: true; name: "bolt"
                property vector4d box: b ? Qt.vector4d(b.x - half, b.top, 2*half, V.view.horizon*2160 + 3 - b.top) : Qt.vector4d(0, 0, 1, 1); x: box.x*wo.zoom + wo.place.y; y: box.y*wo.zoom + wo.place.z; width: box.z*wo.zoom; height: box.w*wo.zoom
                property real power: b ? b.on : 0; property real seed: b ? b.seed : 0; property vector4d rTown: wo.town.rect; property var townS: wo.town.shape; property vector4d rBridge: wo.bridge.rect; property var bridgeS: wo.bridge.shape }
        }
        Repeater { model: 3
            Fx { required property int index; readonly property var m: wo.falling[index] ?? null; readonly property real len: m ? Math.hypot(m.dx, m.dy) : 1; visible: !!m; blending: true; name: "meteor"
                width: (len + 80)*wo.zoom; height: 80*wo.zoom; transformOrigin: Item.Left; rotation: m ? Math.atan2(m.dy, m.dx)*57.29578 : 0; x: m ? m.x*wo.zoom + wo.place.y : 0; y: m ? (m.y - 40)*wo.zoom + wo.place.z : 0
                property vector4d path: m ? Qt.vector4d(m.x, m.y, m.dx/len, m.dy/len) : Qt.vector4d(0, 0, 1, 0); property vector4d at: m ? Qt.vector4d(len + 80, m.t/m.life, m.big, Math.max(0, m.t - m.life)) : Qt.vector4d(1, 0, 0, 0); property vector4d skyPart: wo.sky.part; property var lowT: wo.sky.low; property vector4d rTown: wo.town.rect; property var townS: wo.town.shape }
        }
        Repeater { model: wo.say.fireworks.shells
            ShaderEffect { required property int index; readonly property var s: wo.shells[index] ?? null; anchors.fill: parent; visible: !!s; blending: true; vertexShader: Qt.resolvedUrl("../../shaders/spark.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/spark.frag.qsb")
                mesh: GridMesh { resolution: Qt.size(4*wo.say.fireworks.stars - 1, 10) }
                property real n: wo.say.fireworks.stars; property real wind: (wo.light.windTo.x*Math.cos(wo.sky.cam.y) - wo.light.windTo.y*Math.sin(wo.sky.cam.y))*wo.light.wind*3.3*.8; property real open: .035; property vector4d place: wo.place; property vector4d at: s ? Qt.vector4d(s.x, s.y, s.r, s.t) : Qt.vector4d(0, 0, 0, 0); property vector4d make: s ? s.make : Qt.vector4d(0, 0, 1, 1); property vector4d form: s ? s.form : Qt.vector4d(0, 0, 0, 0)
                property vector4d colA: s ? Qt.vector4d(s.a[0], s.a[1], s.a[2], s.from) : Qt.vector4d(0, 0, 0, 0); property vector4d colB: s ? Qt.vector4d(s.b[0], s.b[1], s.b[2], s.lift) : Qt.vector4d(0, 0, 0, 1); property vector4d rTown: wo.town.rect; property var townS: wo.town.shape }
        }
    }
    ShaderEffectSource { id: pG; visible: false; width: 1; height: 1; sourceItem: burns; live: false; smooth: true; mipmap: true; format: ShaderEffectSource.RGBA16F; textureSize: wo.glowing ? Qt.size(960, 369) : Qt.size(4, 4); sourceRect: Qt.rect(wo.place.y, wo.place.z, 3840*wo.zoom, 1476*wo.zoom) }
}
