import QtQuick
import QtQuick.Window
import "../../settings/modes.js" as M

// What the three space scenes share: beats, the time, the clock and the weather. Nothing here knows about the network.
Item {
    id: rum
    property bool aktiv: true
    property bool stilla: false                                // the picture may stand still, but it is seen: the clock goes on
    property var kant: ({v: 0, u: 0, n: 0})                    // Windows: icons and taskbar lie over the left, upper and lower edge; so far in stand the words
    property bool showClock: true
    property bool showNames: true
    property var mode: M.modes.quiet                           // settings/modes.js
    property real fps: mode.fps                                // the wish; Takt.qml gives the nearest even rate
    property var lab: ({})
    property var ort: null                                     // {namn, lat, lon}: another town than Malmö is chosen, and its weather and light are shown (windows/ui/Meny.qml)
    property real tid: 0                                       // seconds shown, stands still while paused
    property real sekund: 0
    property double minut: Math.floor(Date.now()/60000)      // the clock on the wall: always the real one, whatever is looked at
    property double forskjut: 0                                // forced time: another moment than now, ms
    property double shift: 0                                   // the clock of the place that is shown minus ours, ms (settings/places.js)
    property var prov: ({})                                    // forced weather and extras (tests, tools/force.sh): moln, regn, sno, dimma, vind ...
    property int provn: 0
    property var shows: ({})                                   // chosen in the panel: {people: "off", boats: "on"}; what is not there is as it really is
    property var skies: null                                   // the great moments that belong to the place, and what is different in them there; null = as in wonders.js
    property var stages: null
    signal tvingad()                                           // time or weather was forced, or let go: work everything out again
    readonly property real enhet: Math.max(.6, Math.min(width/1920, height/1080))
    readonly property real dpr: Screen.devicePixelRatio
    property real dag: 0                                       // 1: bright behind the words, so they are written in white
    function ton(c) { return Qt.tint(c, Qt.rgba(1, 1, 1, dag*.92)); }
    readonly property string typsnitt: "Adwaita Sans"
    property alias klocka: vader
    signal bild(real dt)                                       // every frame
    default property alias innehall: plats.data
    clip: true
    function nu() { return Date.now() + forskjut; }
    function tvinga(f) {                                       // f: "force" in the collector's answer, null = real time and weather
        const n = f ? f.n : 0; if (n === provn) return; provn = n;
        forskjut = f ? f.offset : 0; prov = f ? f.prov : ({});
        tvingad(); if (f && f.scene) { if (rum.visa) rum.visa(f.scene); } else if (rum.slapp) rum.slapp();      // let go: back to what is chosen in the panel
    }
    function taEmot(d) {
        if (d.force !== undefined) tvinga(d.force);
        if (d.vader === undefined) return;
        const o = d.ort ?? null, ny = o?.lat !== ort?.lat || o?.lon !== ort?.lon; if (ny || o?.namn !== ort?.namn) ort = o;
        if (ny) { lab = d; tvingad(); return; }                // not the weather of one town under the name of another
        lab = d.vader.temp === undefined && lab.vader?.temp !== undefined ? Object.assign({}, d, {vader: lab.vader}) : d;      // the last known weather stays
    }
    Rectangle { anchors.fill: parent; color: "black" }
    Item { id: plats; anchors.fill: parent }
    Vader { id: vader; vy: rum; x: rum.kant.v; y: rum.kant.u; visible: rum.showClock; z: 100 }
    Takt { fps: rum.fps; running: rum.aktiv; onBeat: dt => { rum.tid += dt; rum.bild(dt); } }
    Timer { interval: 1000; repeat: true; running: rum.aktiv || rum.stilla; triggeredOnStart: true; onTriggered: { const n = Date.now(); if (rum.aktiv) rum.sekund = Math.floor(n/1000) % 60; rum.minut = Math.floor(n/60000); } }
}
