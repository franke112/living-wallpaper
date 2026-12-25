import QtQuick
import "../../settings/motion.js" as R
import "../../settings/space.js" as S
import "../gemensamt"
import "../fonstret"

// Five real places far away, one a day (docs/SPACE.md). One hard light, deep black, and almost nothing moves: the camera drifts a pixel a second.
// The world in each place (a rock, a giant planet, a red supergiant) is drawn into a texture that is kept, and only drawn again when it has turned enough
// to be seen; every frame the last pass (rymd-slut.frag, rymd-orion.frag) puts it where the drift has taken it, over the stars.
// Positions on the screen are in device pixels, origin top left. Directions are in the camera's frame: x right, y up, z forward.
Rum {
    id: rum
    klocka.plain: true                                                  // only the words; nothing bright is ever behind them (space.js)
    fps: mode.fps >= 30 ? mode.fps : Math.min(mode.fps, R.motion.space.quietFps)
    property string vald: ""                                            // chosen in the panel; "" = the date picks ("Dagens")
    property string prov_: ""                                           // forced by a test
    readonly property var ordning: S.space.order
    readonly property var namnen: ({
        alfa: ["Alfa Centauri", "4,4 ljusår bort", "två solar som går runt varandra, ett varv på 80 år"],
        kepler16: ["Kepler-16 b", "245 ljusår bort", "en planet med två solar"],
        betelgeuse: ["Betelgeuse", "omkring 550 ljusår bort", "en röd superjätte: i vårt solsystem skulle den nå förbi asteroidbältet"],
        trappist: ["TRAPPIST-1", "40 ljusår bort", "sedd från planeten e, vars yta ingen ännu har sett"],
        orion: ["Oriontrapetset", "omkring 1 300 ljusår bort", "unga stjärnor som får Orionnebulosan att lysa"]
    })
    property int dag_: 0                                                // days since 1970, local time
    readonly property string mal: prov_ || (ordning.indexOf(vald) >= 0 ? vald : ordning[dag_ % ordning.length])
    property string plats: ""
    property real svart: 1                                              // the black in front: a change of place is one slow fade through it
    property bool forsta: true
    property real fas0: (Date.now()/1000) % 2635200                     // where the turning stands when the scene is made; 0 in the tests

    readonly property int bw: Math.round(width*dpr)
    readonly property int bh: Math.round(height*dpr)
    readonly property real foc: bw/2/Math.tan(S.space.fov*Math.PI/360)
    readonly property var p: S.space[plats] ?? S.space.alfa
    readonly property bool gas: plats === "kepler16"
    readonly property bool ros: plats === "betelgeuse"
    readonly property bool sten: plats === "alfa" || plats === "trappist"
    readonly property bool orionen: plats === "orion"
    readonly property bool rik: mode.fps >= 60                         // All out: more depth and detail, not only more frames
    readonly property real ss: ros ? 1 : plats === "alfa" ? (rik ? 1.75 : 1.5) : rik || plats === "trappist" ? 2 : 1       // the kept globe drawn larger than shown, for clean edges: free in Quiet where it is drawn once (e) or every few seconds (alfa)
    property real ritadVinkel: -1e9
    property real ritadTid: -1e9
    property string ritadNyckel: ""

    function visa(s) {                                                  // tests and tools/force.sh: "kepler16", "alfa@1200" (seconds into the scene)
        const m = String(s).split("@"); if (ordning.indexOf(m[0]) < 0) return;
        prov_ = m[0]; plats = m[0]; fas0 = 0; if (m[1] !== undefined) tid = Number(m[1]); ritadNyckel = ""; rita();
    }
    function slapp() { prov_ = ""; }                                   // force off: the panel's choice again, through the usual fade
    function raknaDag() { const n = nu(); dag_ = Math.floor((n - new Date(n).getTimezoneOffset()*60000)/86400000); }
    onMinutChanged: raknaDag()
    onTvingad: { raknaDag(); rita(); }

    // ---- directions
    function len(a) { return Math.hypot(a[0], a[1], a[2]); }
    function norm(a) { const l = len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }
    function kryss(a, b) { return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]; }
    function v3(a) { return Qt.vector3d(a[0], a[1], a[2]); }
    function riktning(x, y) { return norm([x*bw - bw/2, bh/2 - y*bh, foc]); }                  // x, y as shares of the screen
    function axlar(pol, a) {                                            // the body's three axes in the camera's frame, turned by a
        const z = norm(pol), e1 = norm(kryss([0, 0, 1], z)), e2 = kryss(z, e1), c = Math.cos(a), s = Math.sin(a);
        return [[c*e1[0] + s*e2[0], c*e1[1] + s*e2[1], c*e1[2] + s*e2[2]], [c*e2[0] - s*e1[0], c*e2[1] - s*e1[1], c*e2[2] - s*e1[2]], z];
    }
    function ruta(cdir, ang) {                                          // the part of the screen a globe can reach, with room for the drift
        const off = Math.acos(cdir[2]), m = 220*bw/3840, a = Math.tan(off - ang), b = Math.tan(Math.min(1.5, off + ang)), mid = (a + b)/2, r = (b - a)/2*foc*1.02 + 4, l = Math.hypot(cdir[0], cdir[1]) || 1;
        const cx = bw/2 + mid*foc*cdir[0]/l, cy = bh/2 - mid*foc*cdir[1]/l;
        const x0 = Math.floor(Math.max(-m, cx - r)), y0 = Math.floor(Math.max(-m, cy - r)), x1 = Math.ceil(Math.min(bw + m, cx + r)), y1 = Math.ceil(Math.min(bh + m, cy + r));
        return Qt.vector4d(x0, y0, Math.max(2, x1 - x0), Math.max(2, y1 - y0));
    }
    function drift(t) {                                                 // px of this screen
        const d = R.motion.space.drift, k = bw/3840; let x = 0, y = 0;
        for (let i = 0; i < 3; i++) { const w = 2*Math.PI*t/d.period[i]; x += d.amp[i]*Math.sin(w + [0.4, 2.0, 4.1][i]); y += .7*d.amp[i]*Math.sin(w + [2.7, 5.2, 1.1][i]); }
        return Qt.vector2d(x*k, y*k);
    }

    readonly property bool redo: {
        const ok = k => k.status === Image.Ready;
        if (plats === "alfa") return ok(kSten) && ok(kStenH);
        if (plats === "trappist") return ok(kIs) && ok(kIsH);
        if (plats === "kepler16") return ok(kGas);
        if (plats === "orion") return ok(kFar) && ok(kBar) && ok(kStoft);
        return plats !== "";
    }
    function laser() { return [kSten, kStenH, kIs, kIsH, kGas, kFar, kBar, kStoft].some(k => k.status === Image.Loading); }

    onBild: dt => {
        if (!plats) plats = mal;
        if (plats !== mal) { svart = Math.min(1, svart + dt/R.motion.space.fade); if (svart >= 1) { plats = mal; ritadNyckel = ""; } }
        else if (svart > 0 && redo && ritadNyckel !== "") { svart = Math.max(0, svart - dt/(forsta ? R.motion.space.firstFade : R.motion.space.fade)); if (svart === 0) forsta = false; }
        if (djup.item) djup.item.steg();
        rita();
    }
    onWidthChanged: rita()
    onHeightChanged: rita()
    onRedoChanged: rita()
    onModeChanged: rita()
    Component.onCompleted: { raknaDag(); plats = mal; }

    function rita() {
        if (!plats || bw < 2) return;
        const t = tid, d = drift(t), c = p, m = R.motion.space;
        if (orionen) { ritaOrion(t, d); return; }
        slut.tid = t; slut.drift = d; slut.korn = (slut.korn + .61803)%1;
        slut.stjarnor = Qt.vector4d(d.x*.12, d.y*.12, c.stars.share, c.stars.most);
        const tom = Qt.vector4d(0, 0, 0, 0), star = .3, plats_ = (s, extra) => Qt.vector2d(s.x*bw + d.x*extra, s.y*bh + d.y*extra);
        const skivan = (s, extra) => { const o = plats_(s, extra); return Qt.vector4d(o.x, o.y, Math.tan(s.deg*Math.PI/360)*foc, s.u); };
        const farg = s => Qt.vector4d(s.colour[0]*s.I, s.colour[1]*s.I, s.colour[2]*s.I, 0);
        const punkt = (s, extra) => { const o = plats_(s, extra); return Qt.vector4d(o.x, o.y, s.peak, s.sigma*Math.max(.6, bw/3840)); };
        let s0 = tom, s1 = tom, f0 = tom, f1 = tom, r0 = tom, p0 = tom, c0 = tom, prick = tom, h0 = tom, h1 = tom, blossa = 1, ljusAt = Qt.vector4d(0, 0, 0, 0);
        if (c.sun) { s0 = skivan(c.sun, star); f0 = farg(c.sun); r0 = Qt.vector4d(c.sun.halo, c.sun2 ? c.sun2.halo : 0, c.sun.grain, plats === "alfa" ? (rik ? 2 : 1) : 0); }
        if (c.sun2) { s1 = skivan(c.sun2, star); f1 = farg(c.sun2); }
        if (c.other) { p0 = punkt(c.other, star); c0 = Qt.vector4d(c.other.colour[0], c.other.colour[1], c.other.colour[2], c.other.glow); }
        if (plats === "trappist") {
            const fl = m.flare, ft = (t + fl.every - fl.first) % fl.every; if (ft < fl.lasts) blossa = 1 + fl.more*Math.sin(Math.PI*ft/fl.lasts);
            const u = (t/m.dot.crosses + c.dot.start) % (m.dot.every/m.dot.crosses), x = u*2 - 1;       // across the disc from limb to limb
            if (u < 1) prick = Qt.vector4d(s0.x + x*s0.z, s0.y + (c.dot.row + .06*x)*s0.z, c.dot.r*s0.z, 0);
            const liten = h => { const o = plats_(h, star); return Qt.vector4d(o.x, o.y, h.r*bw/3840, h.light); };
            h0 = liten(c.f); h1 = liten(c.g);
            const l = norm([c.sun.x*bw - c.f.x*bw, c.sun.y*bh - c.f.y*bh, 0]); ljusAt = Qt.vector4d(l[0], l[1], 0, 0);
        }
        slut.blossa = blossa; slut.skiva0 = s0; slut.skiva1 = s1; slut.farg0 = f0; slut.farg1 = f1; slut.rand0 = r0; slut.p0 = p0; slut.c0 = c0; slut.prick = prick; slut.halv0 = h0; slut.halv1 = h1; slut.halvljus = ljusAt;
        if (ros) ritaRos(t, d, c); else ritaKlot(t, d, c);
    }
    // is the kept texture still good? a = how far the world has turned (radians), r = its radius in pixels
    function behovs(a, r, nyckel) {
        if (!redo) return false;
        const n = plats + " " + bw + "x" + bh + " " + ss + " " + nyckel;
        if (n === ritadNyckel && Math.abs(a - ritadVinkel)*r < R.motion.space.drawStep) return false;
        ritadNyckel = n; ritadVinkel = a; return true;
    }
    function ritaKlot(t, d, c) {
        const b = c.body, cdir = riktning(b.x, b.y), ang = Math.atan(b.h*bh/foc), box = ruta(cdir, ang), turn = R.motion.space.turn[plats];
        const a = (b.lon ?? 0)*Math.PI/180 + 2*Math.PI*((fas0 + t) % turn)/turn;
        slut.rect = box;
        const sun = riktning(c.sun.x, c.sun.y);                         // so far away that the world sees it in the same direction as the camera
        if (gas) {                                                      // the bands drift past each other: a step when the middle has moved
            const w = (t % turn)*2*Math.PI/turn;
            if (!behovs(a + w*.2, b.h*bh, "")) return;
        } else if (!behovs(plats === "trappist" ? 0 : a, b.h*bh, "")) return;
        const k = gas ? jatten : klippan, A = axlar(b.pole, plats === "trappist" ? 0 : a);
        k.x = box.x/dpr; k.y = box.y/dpr; k.width = box.z/dpr; k.height = box.w/dpr;
        k.foc = foc; k.dist = 1/Math.sin(ang); k.ruta = box; k.mitt = Qt.vector2d(bw/2, bh/2); k.mot = v3(cdir);
        k.sol = v3(sun);
        const col = c.sun.colour; k.solf = Qt.vector3d(col[0]*b.light, col[1]*b.light, col[2]*b.light);
        if (gas) {
            const two = riktning(c.sun2.x, c.sun2.y), q = c.sun2.colour, l = b.light*b.second;
            k.bx = v3(A[0]); k.by = v3(A[1]); k.bz = v3(A[2]); k.rim = v3(two); k.rimf = Qt.vector3d(q[0]*l, q[1]*l, q[2]*l); k.t = t; k.dis = b.haze; k.fint = rik ? 1 : 0;
        } else {
            // under the star the sea (longitude 0 of the map): TRAPPIST-1 e always shows its star the same side
            let B = A;
            if (plats === "trappist") { const z = norm(b.pole), sz = sun[0]*z[0] + sun[1]*z[1] + sun[2]*z[2], x = norm([sun[0] - sz*z[0], sun[1] - sz*z[1], sun[2] - sz*z[2]]); B = [x, kryss(z, x), z]; }
            k.bx = v3(B[0]); k.by = v3(B[1]); k.bz = v3(B[2]);
            const other = c.other ? riktning(c.other.x, c.other.y) : [0, 0, 1], oc = c.other ? c.other.colour : [0, 0, 0];
            k.rim = v3(other); k.rimf = Qt.vector3d(oc[0]*b.rim, oc[1]*b.rim, oc[2]*b.rim); k.relief = b.relief; k.detalj = b.detail; k.hav = plats === "trappist" ? 1 : 0; k.dimma = b.haze ?? 0; k.fint = rik ? 1 : 0;
        }
        kept.scheduleUpdate();
    }
    function ritaRos(t, d, c) {
        const s = c.star, r = Math.tan(s.deg*Math.PI/360)*foc, m = 230*bw/3840;
        const box = Qt.vector4d(Math.floor(-m), Math.floor(Math.max(-m, s.y*bh - r*1.25 - m)), Math.ceil(Math.min(bw, s.x*bw + r*1.25) + 2*m), 0);
        box.w = Math.ceil(bh + m - box.y);
        slut.rect = box;
        // Quiet: the patches change over an hour, a few seconds between pictures is far below a pixel. All out: the cells live, a picture a second (1.5 px a step at most, on soft features)
        const step = Math.floor((fas0 + t)/(rik ? R.motion.space.cellEvery : R.motion.space.windEvery));
        if (!behovs(step, 1, rik ? "full" : "")) return;
        jattesol.x = box.x/dpr; jattesol.y = box.y/dpr; jattesol.width = box.z/dpr; jattesol.height = box.w/dpr; jattesol.ruta = box;
        jattesol.skiva = Qt.vector4d(s.x*bw, s.y*bh, r, s.u); jattesol.farg = Qt.vector4d(s.colour[0]*s.I, s.colour[1]*s.I, s.colour[2]*s.I, s.halo);
        jattesol.moln = Qt.vector4d(c.dust.x*bw, c.dust.y*bh, c.dust.w*bw, c.dust.h*bh);
        jattesol.t = (fas0 + t) % (R.motion.space.turn.betelgeuse*100);
        kept.scheduleUpdate();
        if (rik && stoft.item) stoft.item.rita(s, c);
    }
    function ritaOrion(t, d) {
        const c = S.space.orion, k = bw/3840;
        neb.korn = (neb.korn + .61803)%1; neb.drift = d; neb.halv = c.half*foc; neb.stjarnor = Qt.vector4d(d.x*.12, d.y*.12, c.stars.share, c.stars.most);
        for (let i = 0; i < 5; i++) { const s = c.stars5[i]; neb["p" + i] = Qt.vector4d(c.at[0]*bw + s[0]*k + d.x*.55, c.at[1]*bh + s[1]*k + d.y*.55, s[2], s[3]*Math.max(.6, k)); }
        neb.sken = Qt.vector4d(c.glow[0], c.glow[1]*bw, c.glow[2], 0); neb.farg = Qt.vector3d(c.colour[0], c.colour[1], c.colour[2]);
        ritadNyckel = !rik || (djup.item && djup.item.klar) ? "orion" : "";
    }

    // ---- maps: only those of the place that is shown (or coming) are in memory
    readonly property url maps: Qt.resolvedUrl("../../assets/rymden/")
    Karta { id: kSten; fil: rum.maps + "sten.jpg"; behovs: rum.plats === "alfa"; mipmap: true }
    Karta { id: kStenH; fil: rum.maps + "sten-h.jpg"; behovs: rum.plats === "alfa"; mipmap: true }
    Karta { id: kIs; fil: rum.maps + "is.jpg"; behovs: rum.plats === "trappist"; mipmap: true }
    Karta { id: kIsH; fil: rum.maps + "is-h.jpg"; behovs: rum.plats === "trappist"; mipmap: true }
    Karta { id: kGas; fil: rum.maps + "gas.jpg"; behovs: rum.plats === "kepler16"; mipmap: true }
    Karta { id: kFar; fil: rum.maps + "orion-far.jpg"; behovs: rum.orionen }
    Karta { id: kBar; fil: rum.maps + "orion-bar.jpg"; behovs: rum.orionen }
    Karta { id: kStoft; fil: rum.maps + "orion-dust.jpg"; behovs: rum.orionen }

    // ---- the worlds, drawn into the kept texture
    ShaderEffect {
        id: klippan
        property var karta: rum.plats === "trappist" ? kIs : kSten; property var hojd: rum.plats === "trappist" ? kIsH : kStenH
        property real foc: 1; property real dist: 4; property real relief: 1; property real hav: 0; property real detalj: 1; property real fint: 0; property vector4d ruta; property vector2d mitt
        property vector3d mot: Qt.vector3d(0, 0, 1); property vector3d bx: Qt.vector3d(1, 0, 0); property vector3d by: Qt.vector3d(0, 1, 0); property vector3d bz: Qt.vector3d(0, 0, 1)
        property vector3d sol: Qt.vector3d(1, 0, 0); property vector3d solf; property vector3d rim: Qt.vector3d(0, 1, 0); property vector3d rimf; property real dimma: 0
        visible: rum.sten && rum.redo; blending: false
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-sten.frag.qsb")
    }
    ShaderEffect {
        id: jatten
        property var karta: kGas
        property real foc: 1; property real dist: 4; property real t: 0; property real dis: .5; property real fint: 0; property vector4d ruta; property vector2d mitt
        property vector3d mot: Qt.vector3d(0, 0, 1); property vector3d bx: Qt.vector3d(1, 0, 0); property vector3d by: Qt.vector3d(0, 1, 0); property vector3d bz: Qt.vector3d(0, 0, 1)
        property vector3d sol: Qt.vector3d(1, 0, 0); property vector3d solf; property vector3d rim: Qt.vector3d(0, 1, 0); property vector3d rimf
        visible: rum.gas && rum.redo; blending: false
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-gas.frag.qsb")
    }
    ShaderEffect {
        id: jattesol
        property vector4d ruta; property vector4d skiva; property vector4d farg; property vector4d moln; property real t: 0
        visible: rum.ros; blending: false
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl(rum.rik ? "../../shaders/rymd-ros-stjarna.frag.qsb" : "../../shaders/rymd-ros.frag.qsb")
    }
    ShaderEffectSource {
        id: kept
        readonly property Item kalla: rum.gas ? jatten : rum.ros ? jattesol : klippan
        sourceItem: rum.orionen ? null : kalla
        live: false; hideSource: true; visible: false; smooth: true; format: ShaderEffectSource.RGBA16F
        textureSize: Qt.size(Math.max(2, Math.round(slut.rect.z*rum.ss)), Math.max(2, Math.round(slut.rect.w*rum.ss)))
    }

    // ---- the last pass, every frame
    ShaderEffect {
        id: slut
        anchors.fill: parent; z: 10; visible: !rum.orionen && !(rum.ros && rum.rik); blending: false
        property real tid: 0; property real korn: 0; property real blossa: 1; property vector2d duk: Qt.vector2d(rum.bw, rum.bh); property vector2d drift
        property vector4d film_: Qt.vector4d(S.space.film.toe, S.space.film.shoulder, S.space.film.white, S.space.film.saturation)
        property vector4d rect: Qt.vector4d(0, 0, 2, 2); property vector4d stjarnor; property var klot: kept
        property vector4d skiva0; property vector4d skiva1; property vector4d farg0; property vector4d farg1; property vector4d rand0
        property vector4d p0; property vector4d p1; property vector4d p2; property vector4d p3; property vector4d p4; property vector4d c0; property vector4d c1; property vector4d c2; property vector4d c3; property vector4d c4
        property vector4d prick; property vector4d halv0; property vector4d halv1; property vector4d halvljus
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-slut.frag.qsb")
    }
    ShaderEffect {
        id: neb
        anchors.fill: parent; z: 10; visible: rum.orionen && rum.redo && !(djup.item && djup.item.klar); blending: false
        property var far: kFar; property var bar: kBar; property var stoft: kStoft
        property real korn: 0; property real halv: 1; property vector2d duk: Qt.vector2d(rum.bw, rum.bh); property vector2d drift; property vector4d stjarnor
        property vector4d film_: slut.film_; property vector4d sken; property vector3d farg
        property vector4d p0; property vector4d p1; property vector4d p2; property vector4d p3; property vector4d p4
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-orion.frag.qsb")
    }
    // All out at Betelgeuse: the dust is a volume of its own, drawn once (at .6 of the size: it has no hard edges), and the last pass lays it over the star
    Loader {
        id: stoft; anchors.fill: parent; z: 11; active: rum.ros && rum.rik
        sourceComponent: Component {
            Item {
                property string gjord: ""
                function rita(s, c) {
                    const m = 230*rum.bw/3840, x = c.dust.x*rum.bw, y = c.dust.y*rum.bh, w = c.dust.w*rum.bw, h = c.dust.h*rum.bh, n = rum.bw + "x" + rum.bh;
                    if (n === gjord) return;
                    const x0 = Math.floor(Math.max(-m, x - 2.3*w)), y0 = Math.floor(Math.max(-m, y - 2.3*h)), x1 = Math.ceil(Math.min(rum.bw + m, x + 2.3*w)), y1 = Math.ceil(Math.min(rum.bh + m, y + 2.3*h));
                    moln.ruta = Qt.vector4d(x0, y0, x1 - x0, y1 - y0); moln.skiva = jattesol.skiva; moln.farg = jattesol.farg; moln.moln = jattesol.moln; kvar.scheduleUpdate(); gjord = n;
                }
                ShaderEffect {
                    id: moln; width: parent.width; height: parent.height; blending: false
                    property vector4d ruta: Qt.vector4d(0, 0, 2, 2); property vector4d skiva; property vector4d farg; property vector4d moln
                    vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-ros-stoft.frag.qsb")
                }
                ShaderEffectSource { id: kvar; sourceItem: moln; live: false; hideSource: true; visible: false; smooth: true; format: ShaderEffectSource.RGBA16F; textureSize: Qt.size(Math.max(2, Math.round(moln.ruta.z*.6)), Math.max(2, Math.round(moln.ruta.w*.6))) }
                ShaderEffect {
                    anchors.fill: parent; blending: false; visible: rum.redo
                    property real korn: slut.korn; property vector2d duk: slut.duk; property vector2d drift: slut.drift; property vector4d film_: slut.film_; property vector4d stjarnor: slut.stjarnor
                    property vector4d rect: slut.rect; property vector4d rect2: moln.ruta; property var klot: kept; property var stoft: kvar
                    vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-ros-full.frag.qsb")
                }
            }
        }
    }
    Loader {
        id: djup; anchors.fill: parent; z: 11; active: rum.orionen && rum.rik
        sourceComponent: Component { Djup { far: kFar; bar: kBar; stoft: kStoft; nu: neb; halv: neb.halv; redo: rum.redo } }
    }
    Skylt {
        vy: rum; z: 20; visible: rum.showNames && opacity > .01; opacity: 1 - rum.svart
        readonly property var n: rum.namnen[rum.plats] ?? ["", "", ""]
        namn: n[0]; rad1: n[1]; rad2: n[2]
    }
    Rectangle { anchors.fill: parent; z: 30; color: "black"; opacity: rum.svart; visible: opacity > 0 }
}
