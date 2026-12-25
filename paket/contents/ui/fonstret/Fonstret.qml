import QtQuick
import "../gemensamt/himlen.js" as H
import "../gemensamt/ord.js" as U
import "../gemensamt"

// The window in space: one huge planet, turning slowly. The tilt of its axis toward the sun is the real one of today; only the turning is sped up.
Rum {
    id: rum
    property var ordning: ["jupiter", "jorden", "saturnus", "mars", "manen", "venus", "merkurius"]      // Uranus and Neptune are left out: too bright to rest the eyes on (the user)
    property string vald: ""                                            // chosen in the panel, "" or an unknown name = Saturn. It never changes by itself
    function plats(n) { const i = ordning.indexOf(n); return i < 0 ? ordning.indexOf("saturnus") : i; }
    property int nr: plats("saturnus")
    readonly property string kropp: ordning[nr % ordning.length]
    property int nasta: 0                                               // where the change that is going on ends
    property int takt: 5000                                             // milliseconds to go dark, and to light up again
    // cx, cy = centre on the screen, r = radius in screen heights, D = distance in radii, fas = angle sun-planet-camera (minus: light from the left), lat = camera north/south, rull = the picture's tilt, varv = seconds a turn
    readonly property var bilder: ({
        jupiter:   {cx: .690, cy: .655, r: .800, D: 5.0, fas: -52, lat: -6,  rull: 8,   varv: 2400},
        jorden:    {cx: .665, cy: .930, r: .860, D: 3.4, fas: -78, lat: 24,  rull: -14, varv: 2400},
        saturnus:  {cx: .600, cy: .560, r: .262, D: 7.5, fas: -38, lat: -17, rull: 12,  varv: 1800},
        mars:      {cx: .680, cy: .640, r: .700, D: 4.2, fas: -58, lat: 6,   rull: -8,  varv: 2700},
        manen:     {cx: .670, cy: .620, r: .680, D: 4.0, fas: -72, lat: 4,   rull: 6,   varv: 4200},
        neptunus:  {cx: .660, cy: .590, r: .540, D: 5.0, fas: -48, lat: -18, rull: 16,  varv: 2700},
        venus:     {cx: .690, cy: .640, r: .680, D: 5.0, fas: -66, lat: 6,   rull: -10, varv: 3000},
        merkurius: {cx: .665, cy: .610, r: .620, D: 4.4, fas: -62, lat: 5,   rull: 8,   varv: 4200},
        uranus:    {cx: .650, cy: .590, r: .500, D: 5.0, fas: -44, lat: -10, rull: 0,   varv: 2700}
    })
    property var grund: null
    readonly property bool en: U.sprak === "en"
    property string fakta: ""
    property string titta: ""
    function visa(p) { const m = p.split(">"); nr = plats(m[0]); if (m[1]) ga(plats(m[1])); }      // tests: mars, mars>jorden = as when Earth is chosen in the panel
    function slapp() { ga(plats(vald)); }
    function till(i, ms) { nasta = i; takt = ms; ljusna.stop(); vaxla.restart(); }
    function ga(i) { if (morker.opacity === 1 && !vaxla.running) nr = i; else if (ordning[i] !== kropp || vaxla.running) till(i, 800); }
    onValdChanged: if (klar) ga(plats(vald))
    property bool klar: false
    function rakna() {                                                  // once an hour is plenty: the seasons are slow
        const d = H.dagar(nu()), A = H.axel(kropp, d), h = kropp === "manen" ? H.plus(H.ekv(H.helio("jorden", d)), H.geo("manen", d)) : H.ekv(H.helio(kropp, d)), S = H.norm(H.mul(h, -1)), sl = H.iram(S, A), lon = Math.atan2(sl[1], sl[0]);
        grund = {A: A, S: S, lon: lon};
        if (kropp === "jorden") { fakta = "det är här vi är"; titta = en ? "the Sun is " + U.matt(H.avstand(H.len(h))) + " away" : "solen är " + H.avstand(H.len(h)) + " bort"; }
        else { const g = H.len(H.geo(kropp, d)); fakta = U.matt(H.avstand(g)) + (en ? " away" : " bort"); titta = en ? "its light is " + U.matt(H.ljustid(g)) + " old" : "ljuset därifrån är " + H.ljustid(g) + " gammalt"; }
    }
    onKroppChanged: rakna()
    onTvingad: rakna()
    onBild: rita()
    onWidthChanged: rita()
    function rita() {
        if (!grund || !width) return;
        const b = bilder[kropp], t = tid, w = 2*Math.PI, R = H.R, L = grund.lon, fas = b.fas + 5*Math.sin(t*w/1500), lat = b.lat + 2.2*Math.sin(t*w/1100 + 1);
        const c = H.vek(L - fas*R, lat*R), A = grund.A, ut = H.plus(H.plus(H.mul(A.x, c[0]), H.mul(A.y, c[1])), H.mul(A.z, c[2])), D = b.D*(1 + .012*Math.sin(t*w/900));
        const K = H.rulla(H.kamera(H.mul(ut, -1), A.z), (b.rull + 1.5*Math.sin(t*w/1300))*R), pu = 1/Math.sqrt(b.D*b.D - 1)/(b.r*height);
        klot.t = t; klot.rita(H.mul(ut, D), K, grund.S, H.vridaxel(A, t/b.varv*w), pu, (b.cx + .004*Math.sin(t*w/700))*width, (b.cy + .004*Math.sin(t*w/860 + 2))*height, width, height, dpr);
        if (++himmel.steg % 4 === 1) himmel.rita(K, .62/height, width*.5, height*.5, dpr);
    }
    function laser() { return kartor.laser(); }
    Kartor { id: kartor; behov: { const u = H.UTSEENDE[rum.kropp]; return [u.karta, u.hojd ?? "", u.natt ?? "", "vintergatan"]; } }
    Item {
        id: duk; anchors.fill: parent
        Stjarnor { id: himmel; property int steg: 0; kartor: kartor; vg: .85; styrka: .9 }
        Klot { id: klot; kropp: rum.kropp; kartor: kartor }
    }
    Rectangle { id: morker; anchors.fill: parent; color: "black"; opacity: 1; visible: opacity > 0 }
    SequentialAnimation {
        id: vaxla
        NumberAnimation { target: morker; property: "opacity"; to: 1; duration: rum.takt; easing.type: Easing.InOutSine }
        ScriptAction { script: rum.nr = rum.nasta }
        onFinished: rum.ljus()
    }
    NumberAnimation { id: ljusna; target: morker; property: "opacity"; to: 0; duration: rum.takt; easing.type: Easing.InOutSine }
    readonly property bool redo: klot.redo
    onRedoChanged: ljus()
    function ljus() { if (redo && !vaxla.running && morker.opacity > 0) ljusna.restart(); }      // when it is dark and the new maps are there
    Skylt { vy: rum; visible: rum.showNames; namn: H.KROPP[rum.kropp].namn; rad1: rum.fakta; rad2: rum.titta; opacity: 1 - morker.opacity }
    Timer { interval: 600000; repeat: true; running: rum.aktiv; triggeredOnStart: true; onTriggered: rum.rakna() }
    Component.onCompleted: { nr = plats(vald); klar = true; rakna(); ljus(); }
}
