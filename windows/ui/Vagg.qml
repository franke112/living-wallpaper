import QtQuick
import QtQuick.Window
import "../../paket/contents/settings/modes.js" as M
import "../../paket/contents/settings/motion.js" as R
import "../../paket/contents/ui/gemensamt/ord.js" as U
import "../../paket/contents/ui/fonstret"
import "../../paket/contents/ui/rymden"
import "../../paket/contents/ui/hamnen"
import "../../paket/contents/ui/platser"
import "../../paket/contents/settings/places.js" as Ps

// The wallpaper on one screen: the counterpart of paket/contents/ui/main.qml in Linux, and the same rules: one scene at a time in memory, changes go through black, nothing is drawn while nobody can see it,
// and after sleep, another size or a lost graphics context the scene is made again from nothing. bakgrund.py makes one for every screen and says when it is covered.
Window {
    id: root
    property int nr: 0                                          // which of the screens, for those with pictures of their own
    property bool iFonster: false                               // in an ordinary window, to test
    property bool framme: false                                 // it lies behind the icons now
    property bool tackt: false                                  // something is in front of all of it, or the computer is locked
    property string show
    readonly property var shows: { const o = {}; for (const t of show.split(" ")) if (t) o[t.split("=")[0]] = t.split("=")[1]; return o; }
    readonly property bool av: shows.wall === "off"             // switched off: the window goes away and the ordinary picture is there
    property var kant: ({v: 0, u: 0, n: 0})                     // where the words may stand: beside the icons, above the taskbar (skrivbord.py, free)
    property bool vila: false                                   // somebody plays or watches in full screen, or the battery is low: the picture stands still where it is, only the clock goes on
    readonly property bool syns: visible && !tackt
    readonly property bool aktiv: syns && (!vila || vaken.running)
    readonly property bool klar: scen.status === Loader.Ready && visas === vy && morker.opacity === 0      // the scene is there and the black is gone
    property string vy
    property string visas                                       // what is loaded; follows vy when the picture has gone dark
    property string mode: "quiet"
    property int latt: 0                                        // 1, 2: the graphics card has too much to do, so the picture is made simpler (bakgrund.py, lighter)
    readonly property var lagen: M.at(mode, latt)
    property string planet
    property string plats
    property var senast: null
    readonly property var scener: ({fonster: cFonster, rymden: cRymden, hamnen: cHamnen, egna: cEgna})
    flags: iFonster ? Qt.Window : Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput
    color: "black"
    visible: (iFonster || framme) && !av && vy !== ""

    Component.onCompleted: U.sprak = Qt.locale().name.startsWith("sv") ? "sv" : "en"      // the words in the picture, in the same language as the menu (texter.js)

    Component { id: cFonster; Fonstret { kant: root.kant; vald: root.planet; aktiv: root.aktiv; stilla: root.syns; mode: root.lagen } }
    Component { id: cRymden; Rymden { kant: root.kant; vald: root.plats; aktiv: root.aktiv; stilla: root.syns; mode: root.lagen } }
    Component { id: cHamnen; Hamnen { kant: root.kant; aktiv: root.aktiv; stilla: root.syns; shows: root.shows; mode: root.lagen } }
    Component { id: cPlats; Plats { var_: root.visas; kant: root.kant; aktiv: root.aktiv; stilla: root.syns; shows: root.shows; mode: root.lagen } }
    Component { id: cEgna; Egna { kant: root.kant; skarm: root.nr; far: root.aktiv; stilla: root.syns; mode: root.lagen } }
    Connections {
        target: samlare
        function onSvar(s) {
            const d = JSON.parse(s); root.senast = d; root.show = d.show; root.planet = d.planet; root.plats = d.place; root.mode = d.mode;
            if (root.vy !== d.vy) { root.vy = d.vy; root.till(); }
            if (scen.item) scen.item.taEmot(d);
        }
    }
    onSynsChanged: if (syns) { somnar.stop(); vaken.restart(); ljus(); } else somnar.restart()
    Timer { id: vaken; interval: 5000 }                         // a picture that shall stand still is drawn for this long first: after it came in sight again, and when it is a new one
    Timer { id: somnar; interval: R.motion.fadeAfterPauseMs; onTriggered: if (!root.syns) { ljusna.stop(); morker.opacity = 1; } }

    Loader { id: scen; anchors.fill: parent; asynchronous: true; sourceComponent: root.scener[root.visas] ?? (Ps.places[root.visas] ? cPlats : null); onLoaded: { vaken.restart(); if (root.senast) item.taEmot(root.senast); root.ljus(); } }
    Rectangle { id: morker; anchors.fill: parent; color: "black"; visible: opacity > 0; z: 1000 }
    NumberAnimation { id: ljusna; target: morker; property: "opacity"; to: 0; duration: R.motion.resumeFadeMs; easing.type: Easing.InOutSine }
    NumberAnimation { id: morkna; target: morker; property: "opacity"; to: 1; duration: R.motion.switchOutMs; easing.type: Easing.InOutSine; onFinished: root.lagg() }
    Timer { id: vantar; property int n: 0; interval: 100; onTriggered: root.lagg() }
    property bool om: false                                     // the same scene again, from nothing
    function ljus() { if (syns && scen.status === Loader.Ready && visas === vy && !om && !morkna.running && morker.opacity > 0) ljusna.restart(); }
    onPlanetChanged: vaken.restart()
    onPlatsChanged: vaken.restart()
    onModeChanged: vaken.restart()
    function lagg() {                                           // a scene is not thrown away while it reads its maps (Karta.qml). At most 5 s
        if (visas === vy && !om) ljus();
        else if ((scen.status === Loader.Loading || scen.item?.laser?.()) && ++vantar.n < 50) vantar.start();
        else { vantar.n = 0; if (om || Ps.places[visas] && Ps.places[vy]) { om = false; visas = ""; } Ps.use(vy); visas = vy; }
    }
    function stilla() { ljusna.stop(); morkna.stop(); vantar.stop(); vantar.n = 0; }
    function till() { stilla(); if (syns && visas) morkna.start(); else { morker.opacity = 1; lagg(); } }
    function bygg() { if (!visas) return; stilla(); morker.opacity = 1; om = true; lagg(); }

    property bool borta: false                                  // the graphics driver was reset: pictures that are drawn once are gone
    onSceneGraphInvalidated: borta = true
    onSceneGraphInitialized: if (borta) { borta = false; console.warn("the graphics were gone and are back: the picture is made again"); bygg(); }
    Timer {                                                     // the clock jumped: the computer has slept
        property double forra: Date.now()
        interval: 1000; repeat: true; running: root.visible; onRunningChanged: forra = Date.now()
        onTriggered: { const n = Date.now(); if (Math.abs(n - forra - interval) > R.motion.sleepJumpMs) root.bygg(); forra = n; }
    }
    readonly property string format_: width + "x" + height + "@" + Screen.devicePixelRatio
    property string forraFormat
    onFormat_Changed: bytt.restart()
    Timer { id: bytt; interval: 1000; onTriggered: { if (root.forraFormat && root.forraFormat !== root.format_) root.bygg(); root.forraFormat = root.format_; } }
}
